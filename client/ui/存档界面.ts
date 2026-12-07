import { 取文本 } from '../locales/index.js';
import {
  槽位清单, 自动存档槽位, 摘要, 错误文案键, type 存档内容, type 存档错误
} from '../../shared/domain/存档.js';
import {
  写档, 读档, 删档, 列出槽位, 建本地存储, 采集状态, 恢复状态, 请求服务端恢复, 请求服务端保存,
  解析恢复事件, 应用权威快照, 校验可恢复, 回收拒原因键, 建世界适配器,
  type 存储接口, type 存档世界, type 槽位状态, type 恢复通知
} from '../gameplay/存档.js';

function 建按钮(类名: string, 文案键: string, 属性: Record<string, string> = {}): HTMLButtonElement {
  const 按钮 = document.createElement('button');
  按钮.type = 'button';
  按钮.className = 类名;
  按钮.textContent = 取文本(文案键);
  for (const [键, 值] of Object.entries(属性)) 按钮.setAttribute(键, 值);
  return 按钮;
}

export function 槽位显示(项: 槽位状态): { 摘要文本: string; 空: boolean; 损坏: boolean } {
  if (项.存档) {
    const 值 = 摘要(项.存档.内容);
    return { 摘要文本: `${值.角色} · ${值.游戏时间} · ${值.游玩时长} · ${值.进度} · ${值.地名}`, 空: false, 损坏: false };
  }
  if (项.损坏原因) {
    return { 摘要文本: `${取文本('存档.损坏')}：${取文本(错误文案键(项.损坏原因))}`, 空: false, 损坏: true };
  }
  return { 摘要文本: 取文本('存档.空位'), 空: true, 损坏: false };
}

export type 存档界面选项 = {
  存储?: 存储接口;
  世界?: 存档世界;
  现在?: () => number;
  确认删除?: boolean;
};

export class 存档界面 {
  private readonly 存储: 存储接口;
  private readonly 世界: 存档世界;
  private readonly 取现在: () => number;
  private 容器: HTMLElement | null = null;
  private 反馈: HTMLElement | null = null;
  private 待确认删除 = '';
  private 焦点槽位 = '1';
  private readonly 状态 = new Map<string, 槽位状态>();

  constructor(选项: 存档界面选项 = {}) {
    this.存储 = 选项.存储 ?? 建本地存储();
    this.世界 = 选项.世界 ?? 建世界适配器();
    this.取现在 = 选项.现在 ?? (() => Date.now());
  }

  挂载(容器: HTMLElement): void {
    this.容器 = 容器;
    容器.classList.add('save-panel');
    容器.addEventListener('keydown', (事件) => {
      if (事件.code === 'Escape' && this.待确认删除) {
        事件.stopPropagation();
        this.取消删除();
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
    this.刷新();
  }

  刷新(): void {
    const 容器 = this.容器;
    if (!容器) return;
    const 焦点 = document.activeElement instanceof HTMLElement && 容器.contains(document.activeElement) ? document.activeElement : null;
    const 焦点槽位 = 焦点?.getAttribute('data-槽位') ?? '';
    const 焦点动作 = 焦点?.getAttribute('data-存档动作') ?? '';
    const 槽位状态表 = 列出槽位(this.存储);
    this.状态.clear();
    for (const 项 of 槽位状态表) this.状态.set(项.槽位, 项);
    容器.replaceChildren(...槽位状态表.map((项) => this.建槽位卡(项)), this.建反馈区());
    if (焦点槽位) {
      const 候选 = 容器.querySelectorAll<HTMLButtonElement>(`button[data-槽位="${焦点槽位}"]`);
      const 目标 = [...候选].find((按钮) => 按钮.getAttribute('data-存档动作') === 焦点动作 && !按钮.disabled) ?? [...候选].find((按钮) => !按钮.disabled);
      目标?.focus({ preventScroll: true });
    }
  }

  private 建反馈区(): HTMLElement {
    const 节点 = document.createElement('p');
    节点.className = 'save-feedback';
    节点.setAttribute('role', 'status');
    节点.id = 'save-feedback';
    this.反馈 = 节点;
    return 节点;
  }

  private 建槽位卡(项: 槽位状态): HTMLElement {
    const 卡 = document.createElement('article');
    卡.className = 'save-slot';
    卡.dataset.槽位 = 项.槽位;
    卡.setAttribute('aria-label', this.槽位标题(项.槽位));

    const 头 = document.createElement('header');
    const 标题 = document.createElement('strong');
    标题.textContent = this.槽位标题(项.槽位);
    头.appendChild(标题);
    if (项.存档) {
      const 时间 = document.createElement('span');
      时间.textContent = new Date(项.存档.保存时间).toLocaleString('zh-CN', { hour12: false });
      头.appendChild(时间);
    }
    卡.appendChild(头);

    const 正文 = document.createElement('p');
    正文.className = 'save-summary';
    const 显示 = 槽位显示(项);
    正文.textContent = 显示.摘要文本;
    if (显示.空) 正文.classList.add('save-empty');
    卡.appendChild(正文);

    const 操作 = document.createElement('div');
    操作.className = 'save-actions';

    if (项.槽位 !== 自动存档槽位) {
      const 存 = 建按钮('save-btn save-btn-save', '存档.存档', { 'data-存档动作': '存档', 'data-槽位': 项.槽位 });
      存.addEventListener('click', () => this.保存(项.槽位, Boolean(项.存档)));
      操作.appendChild(存);
    }

    const 读 = 建按钮('save-btn save-btn-load', '存档.读档', { 'data-存档动作': '读档', 'data-槽位': 项.槽位 });
    读.disabled = !项.存档;
    读.addEventListener('click', () => this.读取(项.槽位));
    操作.appendChild(读);

    if (this.待确认删除 === 项.槽位 && 项.存档) {
      const 确认 = 建按钮('save-btn save-btn-danger', '存档.确认删除', { 'data-存档动作': '确认删除', 'data-槽位': 项.槽位 });
      确认.addEventListener('click', () => this.删除(项.槽位));
      const 取消 = 建按钮('save-btn', '存档.取消', { 'data-存档动作': '取消删除', 'data-槽位': 项.槽位 });
      取消.addEventListener('click', () => { this.待确认删除 = ''; this.刷新(); });
      操作.append(确认, 取消);
    } else {
      const 删 = 建按钮('save-btn save-btn-danger', '存档.删除', { 'data-存档动作': '删除', 'data-槽位': 项.槽位 });
      删.disabled = !项.存档;
      删.addEventListener('click', () => this.请求删除(项.槽位));
      操作.appendChild(删);
    }

    卡.appendChild(操作);
    return 卡;
  }

  槽位标题(槽位: string): string {
    return 槽位 === 自动存档槽位 ? 取文本('存档.槽位.自动') : 取文本('存档.槽位.编号').replace('{编号}', 槽位);
  }

  保存(槽位: string, 覆盖: boolean): void {
    const 内容 = 采集状态(this.世界);
    if (!内容) { this.提示(取文本('存档.保存失败').replace('{原因}', 取文本('存档.错误.无位置'))); return; }
    const 结果 = 写档(this.存储, 槽位, 内容, { 允许覆盖: 覆盖, 现在: this.取现在() });
    this.待确认删除 = '';
    if (结果.成功) {
      const 已提交 = 请求服务端保存(槽位, this.世界);
      this.刷新();
      this.提示(取文本(已提交 ? '存档.已提交' : '存档.已保存').replace('{槽位}', this.槽位标题(槽位)));
    } else {
      this.刷新();
      this.提示(取文本('存档.保存失败').replace('{原因}', this.失败文案(结果.原因)));
    }
  }

  读取(槽位: string): void {
    const 结果 = 读档(this.存储, 槽位);
    if (!结果.成功) {
      this.刷新();
      this.提示(取文本('存档.读档失败').replace('{原因}', 结果.原因 === '空位' ? 取文本('存档.空位') : this.失败文案(结果.原因)));
      return;
    }
    const 拒绝 = 校验可恢复(结果.存档.内容);
    if (拒绝) {
      this.刷新();
      this.提示(取文本('存档.读档失败').replace('{原因}', 取文本(回收拒原因键(拒绝))));
      return;
    }
    const 报告 = 恢复状态(结果.存档.内容, this.世界);
    this.刷新();
    const 成功部分 = 取文本('存档.已读档').replace('{槽位}', this.槽位标题(槽位)).replace('{字段}', 报告.已恢复.join('、') || '—');
    this.提示(报告.未恢复.length
      ? `${成功部分} ${取文本('存档.待服务端').replace('{字段}', 报告.未恢复.map((项) => 项.字段).join('、'))}`
      : 成功部分);
    if (请求服务端恢复(槽位)) this.等待回执(槽位);
  }

  等待回执(槽位: string): void {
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
      if (通知.种类 === '成功') 应用权威快照(通知, this.世界);
      this.提示(this.回执文案(通知, 槽位));
    };
    超时 = setTimeout(收尾, 4000) as unknown as number;
    目标.addEventListener('leonida:world-event', 处理);
    目标.addEventListener('leonida:action-rejected', 处理);
  }

  回执文案(通知: 恢复通知, 槽位: string): string {
    if (通知.种类 === '拒绝') {
      return 取文本('存档.读档失败').replace('{原因}', 通知.说明 || 取文本(回收拒原因键(通知.代码)));
    }
    const 已恢复 = 通知.回执.恢复.join('、') || '—';
    const 基础 = 取文本('存档.回执.已恢复').replace('{槽位}', this.槽位标题(槽位)).replace('{字段}', 已恢复);
    const 降级 = 通知.回执.降级.length ? ` ${取文本('存档.回执.降级').replace('{原因}', 通知.回执.降级.join('、'))}` : '';
    const 拒绝 = 通知.回执.拒绝.length ? ` ${取文本('存档.回执.越权').replace('{字段}', 通知.回执.拒绝.join('、'))}` : '';
    return `${基础}${降级}${拒绝}`;
  }

  请求删除(槽位: string): void {
    this.待确认删除 = 槽位;
    this.刷新();
    this.提示(取文本('存档.删除确认').replace('{槽位}', this.槽位标题(槽位)));
  }

  取消删除(): void {
    this.待确认删除 = '';
    this.刷新();
  }

  删除(槽位: string): void {
    const 成功 = 删档(this.存储, 槽位);
    this.待确认删除 = '';
    this.刷新();
    this.提示(取文本(成功 ? '存档.已删除' : '存档.删除失败').replace('{槽位}', this.槽位标题(槽位)));
  }

  失败文案(原因: string): string {
    const 键 = 原因 === '槽位不存在' ? '存档.错误.无槽位'
      : 原因 === '需覆盖确认' ? '存档.错误.需覆盖'
      : 原因 === '存储不可用' || 原因 === '写入未生效' || 原因 === '提交失败' ? '存档.错误.存储'
      : 错误文案键(原因 as 存档错误);
    return 取文本(键);
  }

  提示(文字: string): void {
    if (!this.反馈) {
      const 节点 = document.getElementById('save-feedback');
      if (节点) this.反馈 = 节点;
    }
    if (this.反馈) this.反馈.textContent = 文字;
  }

  当前状态(): 槽位状态[] {
    return 槽位清单.map((槽位) => this.状态.get(槽位)).filter((项): 项 is 槽位状态 => Boolean(项));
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

export type { 存档内容 };
