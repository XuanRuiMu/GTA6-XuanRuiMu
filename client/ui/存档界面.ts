import { 取文本 } from '../locales/index.js';
import { 槽位清单, 自动存档槽位 } from '../../shared/domain/存档.js';
import {
  请求服务端恢复, 请求服务端保存, 解析恢复事件, 回收拒原因键, 应用权威快照, type 恢复通知
} from '../gameplay/存档.js';
import { 最近完成任务, 任务完成度百分比 } from '../../shared/domain/暂停菜单结构.js';

function 建按钮(类名: string, 文案键: string, 属性: Record<string, string> = {}): HTMLButtonElement {
  const 按钮 = document.createElement('button');
  按钮.type = 'button';
  按钮.className = 类名;
  按钮.textContent = 取文本(文案键);
  for (const [键, 值] of Object.entries(属性)) 按钮.setAttribute(键, 值);
  return 按钮;
}

export type 槽位状态 = { 槽位: string; 摘要文本: string; 空: boolean };

export function 槽位显示(项: 槽位状态): { 摘要文本: string; 空: boolean } {
  return { 摘要文本: 项.摘要文本, 空: 项.空 };
}

export type 槽位档案 = { 名称: string; 完成度: number | null; 空: boolean; 已读取: boolean };

export type 进度源 = () => { 任务列表: unknown; 任务进度: unknown } | null;

export type 存档动作 = '保存' | '读取';

export type 存档界面选项 = {
  回执等待毫秒?: number;
  进度源?: 进度源;
  取闸门原因?: () => string | null;
};

export const 默认回执等待毫秒 = 4000;
export const 探测超时毫秒 = 6000;

function 空档案(): 槽位档案 {
  return { 名称: '', 完成度: null, 空: false, 已读取: false };
}

const 有效百分比 = (值: unknown): number | null => {
  const 数 = Number(值);
  if (!Number.isFinite(数)) return null;
  return Math.max(0, Math.min(100, Math.round(数)));
};

export function 槽位命名文本(任务名: string, 完成度: number | null): string {
  const 百分比 = 完成度 === null ? 取文本('存档.完成度未知') : `${完成度}%`;
  if (!任务名) return 取文本('存档.槽位命名无任务').replace('{完成度}', 百分比);
  return 取文本('存档.槽位命名').replace('{任务}', 任务名).replace('{完成度}', 百分比);
}

export function 槽位摘要文本(项: 槽位档案): string {
  if (!项.已读取) return 取文本('存档.槽位待读取');
  if (项.空) return 取文本('存档.空位');
  return 槽位命名文本(项.名称, 项.完成度);
}

export class 存档界面 {
  private 容器: HTMLElement | null = null;
  private 反馈: HTMLElement | null = null;
  private 焦点槽位 = '1';
  private readonly 槽位档案表 = new Map<string, 槽位档案>();
  private readonly 探测中 = new Map<string, number>();
  private readonly 回执等待毫秒: number;
  private readonly 进度源: 进度源;
  private readonly 取闸门原因: () => string | null;
  private 闸门原因键: string | null = null;

  constructor(选项: 存档界面选项 = {}) {
    this.回执等待毫秒 = Math.max(0, 选项.回执等待毫秒 ?? 默认回执等待毫秒);
    this.进度源 = 选项.进度源 ?? (() => null);
    this.取闸门原因 = 选项.取闸门原因 ?? (() => null);
  }

  挂载(容器: HTMLElement): void {
    this.容器 = 容器;
    容器.classList.add('save-panel');
    容器.addEventListener('keydown', (事件) => {
      if (事件.code === 'Escape') {
        事件.stopPropagation();
        return;
      }
      if (事件.code === 'ArrowDown' || 事件.code === 'ArrowUp') {
        if (this.移动焦点(事件.code === 'ArrowDown' ? '下' : '上')) {
          事件.preventDefault();
          事件.stopPropagation();
        }
        return;
      }
      if (事件.code === 'ArrowLeft' || 事件.code === 'ArrowRight') {
        if (this.移动焦点(事件.code === 'ArrowRight' ? '右' : '左')) {
          事件.preventDefault();
          事件.stopPropagation();
        }
      }
    });
    const 目标 = (globalThis as unknown as { window?: EventTarget }).window;
    目标?.addEventListener?.('leonida:world-event', this.槽位回执 as EventListener);
    this.重置闸门();
    this.刷新();
    this.探测槽位();
  }

  销毁(): void {
    const 目标 = (globalThis as unknown as { window?: EventTarget }).window;
    目标?.removeEventListener?.('leonida:world-event', this.槽位回执 as EventListener);
    this.探测中.clear();
  }

  设置闸门原因(原因键: string | null): void {
    if (this.闸门原因键 === 原因键) return;
    this.闸门原因键 = 原因键;
    this.刷新();
  }

  刷新(): void {
    const 容器 = this.容器;
    if (!容器) return;
    const 焦点 = document.activeElement instanceof HTMLElement && 容器.contains(document.activeElement) ? document.activeElement : null;
    const 焦点槽位 = 焦点?.getAttribute('data-槽位') ?? '';
    const 焦点动作 = 焦点?.getAttribute('data-存档动作') ?? '';
    this.闸门原因键 = this.取闸门原因() ?? this.闸门原因键;
    const 槽位状态表 = this.当前状态();
    容器.replaceChildren(this.建提示行(), ...槽位状态表.map((项) => this.建槽位卡(项, this.槽位档案表.get(项.槽位) ?? 空档案())), this.建反馈区());
    if (焦点槽位) {
      const 候选 = 容器.querySelectorAll<HTMLButtonElement>(`button[data-槽位="${焦点槽位}"]`);
      const 目标 = [...候选].find((按钮) => 按钮.getAttribute('data-存档动作') === 焦点动作 && !按钮.disabled) ?? [...候选].find((按钮) => !按钮.disabled);
      目标?.focus({ preventScroll: true });
    }
  }

  探测槽位(): void {
    const 连接 = (globalThis as unknown as { __leonidaWorld?: { socket?: { readyState?: number } } }).__leonidaWorld?.socket;
    if (连接?.readyState !== 1) return;
    const 现在 = Date.now();
    for (const 槽位 of 槽位清单) {
      if (this.槽位档案(槽位).已读取) continue;
      const 起探 = this.探测中.get(槽位);
      if (起探 !== undefined && 现在 - 起探 < 探测超时毫秒) continue;
      if (!请求服务端恢复(槽位)) return;
      this.探测中.set(槽位, 现在);
    }
  }

  槽位档案(槽位: string): 槽位档案 {
    return this.槽位档案表.get(槽位) ?? 空档案();
  }

  private readonly 槽位回执 = (事件: unknown) => {
    const 详情 = (事件 as { detail?: Record<string, unknown> } | null)?.detail;
    if (!详情 || 详情.type !== 'save:loaded') return;
    const 载荷 = (详情.payload ?? {}) as Record<string, unknown>;
    const 槽位 = typeof 载荷.槽位 === 'string' ? 载荷.槽位 : '';
    if (!槽位 || !槽位清单.includes(槽位)) return;
    this.探测中.delete(槽位);
    const 空 = 载荷.权威 === '空槽位';
    const 快照 = 载荷.快照 && typeof 载荷.快照 === 'object' ? 载荷.快照 as Record<string, unknown> : null;
    this.槽位档案表.set(槽位, 空 ? { 名称: '', 完成度: null, 空: true, 已读取: true } : this.从快照取名(快照));
    this.刷新();
  };

  private 从快照取名(快照: Record<string, unknown> | null): 槽位档案 {
    const 进度源 = this.进度源();
    const 任务列表 = 进度源?.任务列表 ?? null;
    const 任务进度 = 快照?.missionProgress ?? 快照?.任务进度 ?? null;
    const 最近 = 最近完成任务(任务列表, 任务进度);
    const 完成度 = 任务完成度百分比(任务列表, 任务进度);
    return { 名称: 最近?.名称 ?? '', 完成度: 有效百分比(完成度), 空: false, 已读取: true };
  }

  private 重置闸门(): void {
    this.闸门原因键 = null;
    this.槽位档案表.clear();
    this.探测中.clear();
  }

  private 建提示行(): HTMLElement {
    const 节点 = document.createElement('p');
    节点.className = 'save-notice';
    节点.setAttribute('role', 'status');
    const 键 = this.闸门原因键;
    if (键) {
      节点.textContent = 取文本(键);
      节点.classList.add('save-notice-blocked');
    } else {
      节点.textContent = '';
      节点.classList.remove('save-notice-blocked');
    }
    节点.hidden = !键;
    return 节点;
  }

  private 建反馈区(): HTMLElement {
    const 节点 = document.createElement('p');
    节点.className = 'save-feedback';
    节点.setAttribute('role', 'status');
    节点.id = 'save-feedback';
    this.反馈 = 节点;
    return 节点;
  }

  private 建槽位卡(项: 槽位状态, 档案: 槽位档案): HTMLElement {
    const 卡 = document.createElement('article');
    卡.className = 'save-slot';
    卡.dataset.槽位 = 项.槽位;
    const 摘要 = 槽位摘要文本(档案);
    卡.setAttribute('aria-label', `${this.槽位标题(项.槽位)} ${摘要}`);
    if (档案.已读取 && 档案.空) 卡.classList.add('save-slot-empty');

    const 头 = document.createElement('header');
    const 序号 = document.createElement('span');
    序号.className = 'save-slot-index';
    序号.textContent = this.槽位标题(项.槽位);
    const 名称 = document.createElement('strong');
    名称.className = 'save-summary save-slot-name';
    名称.textContent = 摘要;
    if (!档案.已读取) 名称.classList.add('save-slot-unknown');
    else if (档案.空) 名称.classList.add('save-slot-blank');
    头.append(序号, 名称);
    卡.appendChild(头);

    const 提示键 = !档案.已读取 ? '存档.槽位待读取提示' : 档案.空 ? '存档.空位提示' : 档案.完成度 === null ? '存档.槽位命名提示' : '';
    if (提示键) {
      const 提示 = document.createElement('p');
      提示.className = 'save-slot-hint';
      提示.textContent = 取文本(提示键).replace('{命名}', 取文本('存档.命名规则'));
      卡.appendChild(提示);
    }

    const 操作 = document.createElement('div');
    操作.className = 'save-actions';

    if (项.槽位 !== 自动存档槽位) {
      const 存 = 建按钮('save-btn save-btn-save', '存档.存档', { 'data-存档动作': '存档', 'data-槽位': 项.槽位 });
      const 禁止键 = this.闸门原因键;
      if (禁止键) {
        存.disabled = true;
        存.setAttribute('aria-disabled', 'true');
        存.title = 取文本(禁止键);
      }
      存.addEventListener('click', () => this.保存(项.槽位));
      操作.appendChild(存);
    }

    const 读 = 建按钮('save-btn save-btn-load', '存档.读档', { 'data-存档动作': '读档', 'data-槽位': 项.槽位 });
    读.disabled = 档案.已读取 && 档案.空;
    读.setAttribute('aria-disabled', String(读.disabled));
    if (读.disabled) 读.title = 取文本('存档.空位');
    读.addEventListener('click', () => this.读取(项.槽位));
    操作.appendChild(读);

    卡.appendChild(操作);
    return 卡;
  }

  槽位标题(槽位: string): string {
    return 槽位 === 自动存档槽位 ? 取文本('存档.槽位.自动') : 取文本('存档.槽位.编号').replace('{编号}', 槽位);
  }

  保存(槽位: string): void {
    const 禁止键 = this.闸门原因键;
    if (禁止键) {
      this.提示(取文本(禁止键));
      return;
    }
    if (!请求服务端保存(槽位)) {
      this.提示(取文本('操作失败'));
      return;
    }
    this.提示(取文本('存档.等待回执'));
    this.等待回执(槽位, '保存');
  }

  读取(槽位: string): void {
    if (!请求服务端恢复(槽位)) {
      this.提示(取文本('操作失败'));
      return;
    }
    this.提示(取文本('存档.等待回执'));
    this.等待回执(槽位, '读取');
  }

  private 当前命名档案(): 槽位档案 {
    const 进度源 = this.进度源();
    if (!进度源) return { 名称: '', 完成度: null, 空: false, 已读取: true };
    const 最近 = 最近完成任务(进度源.任务列表, 进度源.任务进度);
    const 完成度 = 任务完成度百分比(进度源.任务列表, 进度源.任务进度);
    return { 名称: 最近?.名称 ?? '', 完成度: 有效百分比(完成度), 空: false, 已读取: true };
  }

  等待回执(槽位: string, 动作: 存档动作): void {
    const 目标 = (globalThis as unknown as { window?: EventTarget }).window;
    if (!目标 || typeof 目标.addEventListener !== 'function') return;
    let 已收 = false;
    let 超时 = 0;
    const 收尾 = () => {
      目标.removeEventListener?.('leonida:world-event', 处理);
      目标.removeEventListener?.('leonida:action-rejected', 处理);
      clearTimeout(超时);
    };
    const 处理 = (事件: unknown) => {
      const 通知 = 解析恢复事件(事件);
      if (!通知 || 已收) return;
      已收 = true;
      收尾();
      if (通知.种类 === '成功') {
        应用权威快照(通知);
        if (动作 === '保存') this.槽位档案表.set(槽位, this.当前命名档案());
        this.刷新();
      }
      const 文案 = this.回执文案(通知, 槽位, 动作);
      this.提示(文案);
    };
    超时 = setTimeout(() => {
      if (已收) return;
      已收 = true;
      收尾();
      this.提示(取文本('存档.回执超时'));
    }, this.回执等待毫秒) as unknown as number;
    目标.addEventListener('leonida:world-event', 处理);
    目标.addEventListener('leonida:action-rejected', 处理);
  }

  回执文案(通知: 恢复通知, 槽位: string, 动作: 存档动作 = '读取'): string {
    if (通知.种类 === '拒绝') {
      const 失败键 = 动作 === '保存' ? '存档.保存失败' : '存档.读档失败';
      return 取文本(失败键).replace('{原因}', 通知.说明 || 取文本(回收拒原因键(通知.代码)));
    }
    const 空槽位 = 动作 === '读取' && 通知.回执.权威 !== '服务端';
    const 基础 = 空槽位
      ? 取文本('存档.空槽位')
      : 动作 === '保存'
        ? 取文本('存档.已提交').replace('{槽位}', 槽位命名文本(this.槽位档案(槽位).名称, this.槽位档案(槽位).完成度))
        : 取文本('存档.回执.已恢复').replace('{槽位}', this.槽位标题(槽位)).replace('{字段}', 通知.回执.恢复.join('、') || '—');
    const 降级 = 通知.回执.降级.length ? ` ${取文本('存档.回执.降级').replace('{原因}', 通知.回执.降级.join('、'))}` : '';
    const 拒绝 = 通知.回执.拒绝.length ? ` ${取文本('存档.回执.越权').replace('{字段}', 通知.回执.拒绝.join('、'))}` : '';
    return `${基础}${降级}${拒绝}`;
  }

  提示(文字: string): void {
    if (!this.反馈) {
      const 节点 = document.getElementById('save-feedback');
      if (节点) this.反馈 = 节点;
    }
    if (this.反馈) this.反馈.textContent = 文字;
  }

  当前状态(): 槽位状态[] {
    return 槽位清单.map((槽位) => {
      const 档案 = this.槽位档案(槽位);
      return { 槽位, 摘要文本: 槽位摘要文本(档案), 空: 档案.空 || !档案.已读取 };
    });
  }

  移动焦点(方向: string): boolean {
    const 容器 = this.容器;
    if (!容器) return false;
    const 按钮 = [...容器.querySelectorAll<HTMLButtonElement>('button[data-存档动作]:not(:disabled)')];
    if (!按钮.length) return false;
    const 当前 = document.activeElement instanceof HTMLButtonElement ? 按钮.indexOf(document.activeElement) : -1;
    const 步 = 方向 === '左' || 方向 === '上' ? -1 : 方向 === '右' || 方向 === '下' ? 1 : 0;
    if (!步) return false;
    const 下一个 = 当前 < 0 ? 0 : (当前 + 步 + 按钮.length) % 按钮.length;
    按钮[下一个].focus({ preventScroll: true });
    return true;
  }

  焦点所在槽位(): string {
    const 焦点 = document.activeElement;
    return 焦点 instanceof HTMLElement ? 焦点.getAttribute('data-槽位') ?? this.焦点槽位 : this.焦点槽位;
  }
}

export function 建存档界面(选项: 存档界面选项 = {}): 存档界面 {
  return new 存档界面(选项);
}
