import { 取文本, 当前语言, 订阅语言变更 } from '../locales/index.js';
import { 创建点击节流 } from './设置与引导.js';
import { 存档界面 } from './存档界面.js';
import { 安装自动存档, 安装存档缓存, 建本地存储, 建世界适配器, type 自动存档句柄 } from '../gameplay/存档.js';
import { 渲染任务列表, 渲染任务详情, 渲染任务简报, type 任务日志动作 } from './任务日志界面.js';
import type { 完成度明细, 任务快照项 } from '../gameplay/世界客户端.js';
import { 非零犯罪记录 } from '../../shared/domain/犯罪记录.js';
import { 体型标题键, type 主角编号, type 主角页快照 } from '../../shared/domain/玩家状态.js';

export const 暂停标签定义 = Object.freeze([
  Object.freeze({ 编号: '主角', 按钮id: 'pause-profile', 页面id: 'pause-page-主角', 标题键: '暂停.主角' }),
  Object.freeze({ 编号: '地图', 按钮id: 'pause-map', 页面id: 'pause-page-地图', 标题键: '暂停.地图' }),
  Object.freeze({ 编号: '简报', 按钮id: 'pause-brief', 页面id: 'pause-page-简报', 标题键: '暂停.简报' }),
  Object.freeze({ 编号: '进度', 按钮id: 'pause-progress', 页面id: 'pause-page-进度', 标题键: '暂停.进度' })
] as const);

export type 暂停标签编号 = (typeof 暂停标签定义)[number]['编号'];

export type 工具页编号 = '游戏' | '联机';

export type 主菜单动作 = '页签' | '工具' | '商店' | '设置' | '帮助' | '摄影棚' | '重试检查点' | '重启任务' | '禁用';

export const 主菜单项定义 = Object.freeze([
  Object.freeze({ 编号: '地图', 按钮id: 'pause-menu-map', 标题键: '主菜单.地图', 动作: '页签' as 主菜单动作, 目标: '地图' as 暂停标签编号 }),
  Object.freeze({ 编号: '游戏', 按钮id: 'pause-menu-game', 标题键: '主菜单.游戏', 动作: '工具' as 主菜单动作, 目标: '游戏' as 工具页编号 }),
  Object.freeze({ 编号: '商店', 按钮id: 'pause-menu-store', 标题键: '主菜单.商店', 动作: '商店' as 主菜单动作, 目标: '' }),
  Object.freeze({ 编号: '帮助', 按钮id: 'pause-menu-help', 标题键: '主菜单.帮助', 动作: '帮助' as 主菜单动作, 目标: '' }),
  Object.freeze({ 编号: '摄影棚', 按钮id: 'pause-menu-photo', 标题键: '主菜单.摄影棚', 动作: '摄影棚' as 主菜单动作, 目标: '' }),
  Object.freeze({ 编号: '设置', 按钮id: 'pause-menu-settings', 标题键: '设置', 动作: '设置' as 主菜单动作, 目标: '' }),
  Object.freeze({ 编号: '重试检查点', 按钮id: 'pause-menu-retry', 标题键: '主菜单.重试检查点', 动作: '重试检查点' as 主菜单动作, 目标: '' }),
  Object.freeze({ 编号: '重启任务', 按钮id: 'pause-menu-restart', 标题键: '主菜单.重启任务', 动作: '重启任务' as 主菜单动作, 目标: '' })
] as const);

export const 扩展菜单项定义 = Object.freeze([
  Object.freeze({ 编号: '联机', 按钮id: 'pause-menu-online', 标题键: '暂停.联机' })
] as const);

export type 重开可用状态 = { 重试检查点: boolean; 重启任务: boolean };

export function 重开可用项(任务列表: ReadonlyArray<{ status?: unknown }> | null | undefined): 重开可用状态 {
  const 列表 = Array.isArray(任务列表) ? 任务列表 : [];
  return {
    重试检查点: 列表.some(任务 => 任务?.status === 'failed'),
    重启任务: 列表.some(任务 => 任务?.status === 'active')
  };
}


export function 下一个暂停标签(编号: unknown, 偏移: unknown): 暂停标签编号 {
  const 总数 = 暂停标签定义.length;
  const 序号 = 暂停标签定义.findIndex(定义 => 定义.编号 === String(编号));
  const 步 = Number.isFinite(Number(偏移)) ? Math.trunc(Number(偏移)) : 0;
  const 起点 = 序号 >= 0 ? 序号 : 0;
  return 暂停标签定义[((起点 + 步) % 总数 + 总数) % 总数].编号;
}

export function 暂停方向偏移(键码: unknown): number {
  if (键码 === 'ArrowRight' || 键码 === 'ArrowDown') return 1;
  if (键码 === 'ArrowLeft' || 键码 === 'ArrowUp') return -1;
  return 0;
}

export function 暂停状态键(状态: unknown): string {
  if (状态 === 'active') return '任务.进行中';
  if (状态 === 'completed') return '任务.已完成';
  return '任务.接取';
}

type 世界接口 = {
  任务列表?: () => 任务快照项[];
  完成度?: () => 完成度明细 | null;
  接受任务?: (任务id: string) => void;
  发送动作?: (动作: string, 参数?: Record<string, unknown>) => void;
  加载好友?: () => Promise<void>;
  停止?: () => void;
  启动?: () => void;
  组队状态?: 'none' | 'invited' | 'formed';
};

type 窗口扩展 = {
  __leonidaWorld?: 世界接口;
  __leonidaLatestPlayers?: unknown[];
  __leonidaSelfCash?: number;
  __leonidaSelfAssets?: { cash?: number; bank?: number };
  __经济入口?: { 打开线上商店?: () => void };
  __leonidaWaypoint?: { x: number; z: number; name?: string } | null;
};

const 取窗口 = (): 窗口扩展 => window as unknown as 窗口扩展;
const 取世界 = (): 世界接口 | null => 取窗口().__leonidaWorld ?? null;

const 统计项: ReadonlyArray<{ 键: keyof 完成度明细; 标题键: string }> = [
  { 键: '主线', 标题键: '统计.主线' },
  { 键: '可选', 标题键: '统计.可选' },
  { 键: '收藏', 标题键: '统计.收藏' },
  { 键: '发现', 标题键: '统计.发现' },
  { 键: '挑战', 标题键: '统计.挑战' },
  { 键: '金牌', 标题键: '统计.金牌' },
  { 键: '总', 标题键: '统计.总' }
];

function 建元素(标签: string, 类名 = '', 文字 = ''): HTMLElement {
  const 节点 = document.createElement(标签);
  if (类名) 节点.className = 类名;
  if (文字) 节点.textContent = 文字;
  return 节点;
}

function 建空状态(键: string, 提示键 = ''): HTMLElement {
  const 节点 = 建元素('div', 'pause-empty', 取文本(键));
  if (提示键) {
    const 提示 = 建元素('span', 'pause-empty-hint', 取文本(提示键));
    节点.appendChild(提示);
  }
  return 节点;
}

function 金额文本(值: unknown): string {
  return `$${Math.max(0, Math.floor(Number(值) || 0)).toLocaleString('en-US')}`;
}

function 百分比文本(值: unknown): string | null {
  if (值 === undefined || 值 === null || !Number.isFinite(Number(值))) return null;
  return `${Math.round(Math.max(0, Math.min(100, Number(值))))}%`;
}

function 星级文本(值: unknown): string | null {
  if (值 === undefined || 值 === null || !Number.isFinite(Number(值))) return null;
  const 星数 = Math.max(0, Math.min(6, Math.floor(Number(值))));
  return 星数 === 0 ? 取文本('暂停.无通缉') : '★'.repeat(星数);
}

function 体型文本(编号: unknown): string | null {
  const 键 = 体型标题键(编号);
  return 键 ? 取文本(键) : null;
}

function 卡路里文本(值: unknown): string | null {
  if (值 === undefined || 值 === null || !Number.isFinite(Number(值))) return null;
  return `${Math.round(Math.max(0, Number(值)))} ${取文本('暂停.卡路里单位')}`;
}

function 设置统计项(节点: HTMLElement, 文本: string | null): void {
  const 行 = 节点.parentElement ?? 节点;
  行.hidden = 文本 === null;
  节点.textContent = 文本 ?? '';
}

function 百分比数值(值: unknown): number {
  return Math.max(0, Math.min(100, Math.round((Number(值) || 0) * 100)));
}

export class 暂停菜单 {
  private 面板: HTMLElement | null = null;
  private readonly 按钮表 = new Map<暂停标签编号, HTMLButtonElement>();
  private readonly 页面表 = new Map<暂停标签编号, HTMLElement>();
  private readonly 工具页表 = new Map<工具页编号, HTMLElement>();
  private readonly 主菜单按钮表 = new Map<string, HTMLButtonElement>();
  private 当前标签: 暂停标签编号 = '主角';
  private 工具页: 工具页编号 | null = null;
  private 自身快照: Record<string, unknown> | null = null;
  private 选中任务id = '';
  private 存档页: 存档界面 | null = null;
  private 离开待确认 = false;
  private 自动存档: 自动存档句柄 | null = null;
  private 取消语言订阅: (() => void) | null = null;
  private readonly 重启节流 = 创建点击节流(300);
  private readonly 点击标签 = (event: Event) => {
    const 按钮 = event.currentTarget instanceof HTMLElement ? event.currentTarget : null;
    const 编号 = 按钮?.getAttribute('data-暂停标签');
    if (编号) this.选择标签(编号 as 暂停标签编号, false);
  };
  private readonly 点击主菜单 = (event: Event) => {
    const 按钮 = event.currentTarget instanceof HTMLElement ? event.currentTarget : null;
    const 编号 = 按钮?.getAttribute('data-主菜单项');
    if (编号) this.执行主菜单项(编号);
  };
  private readonly 世界快照 = (event: Event) => {
    const 详情 = (event as CustomEvent<{ self?: Record<string, unknown> }>).detail;
    const self = 详情?.self;
    this.自身快照 = self && typeof self === 'object' ? self : null;
    if (this.当前标签 === '主角' && this.工具页 === null) this.渲染主角页();
  };
  private readonly 按键 = (event: KeyboardEvent) => {
    const 面板 = this.面板;
    if (!面板 || 面板.classList.contains('hidden')) return;
    const 目标 = event.target instanceof Element ? event.target : null;
    if (!目标 || !面板.contains(目标)) return;
    const 标签 = 目标.closest<HTMLElement>('[role="tab"][data-暂停标签]');
    if (event.code === 'Tab' && 标签) {
      const 页面 = this.当前页面();
      if (!页面) return;
      const 候选 = [...页面.querySelectorAll<HTMLElement>('button:not(:disabled), [href], input:not(:disabled), select:not(:disabled), textarea:not(:disabled), [tabindex]:not([tabindex="-1"])')];
      if (!候选.length) return;
      event.stopImmediatePropagation();
      event.preventDefault();
      (event.shiftKey ? 候选[候选.length - 1] : 候选[0]).focus({ preventScroll: true });
      return;
    }
    if (!标签) return;
    const 编号 = 标签.getAttribute('data-暂停标签');
    if (!编号) return;
    if (event.code === 'Home' || event.code === 'End') {
      const 目标标签 = event.code === 'Home' ? 暂停标签定义[0].编号 : 暂停标签定义[暂停标签定义.length - 1].编号;
      event.preventDefault();
      event.stopImmediatePropagation();
      this.选择标签(目标标签, true);
      return;
    }
    const 偏移 = 暂停方向偏移(event.code);
    if (!偏移) return;
    event.preventDefault();
    event.stopImmediatePropagation();
    this.选择标签(下一个暂停标签(编号, 偏移), true);
  };
  private readonly 暂停显示监听 = (event: Event) => {
    if (!(event as CustomEvent<boolean>).detail) return;
    this.渲染头部();
    this.渲染主菜单();
    this.选择标签(this.当前标签, false);
    const 聚焦 = (次: number) => {
      const 面板 = this.面板;
      if (!面板 || 面板.classList.contains('hidden')) return;
      const 按钮 = 面板.querySelector<HTMLElement>('[role="tab"][aria-selected="true"]');
      if (!按钮) return;
      按钮.focus({ preventScroll: true });
      if (面板.contains(document.activeElement)) return;
      if (次 > 0) setTimeout(() => 聚焦(次 - 1), 60);
    };
    聚焦(6);
  };
  private readonly 任务更新 = () => {
    if (this.当前标签 === '简报') this.刷新任务页();
    if (this.当前标签 === '进度') this.渲染统计();
    this.渲染主菜单();
  };
  private readonly 航点更新 = () => {
    if (this.当前标签 === '地图') this.渲染地图();
  };
  private readonly 手柄导航 = (event: Event) => {
    const 方向 = (event as CustomEvent<{ 方向?: string }>).detail?.方向;
    const 偏移 = 方向 === '左' || 方向 === '上' ? -1 : 方向 === '右' || 方向 === '下' ? 1 : 0;
    if (!偏移) return;
    if (this.面板?.classList.contains('hidden') !== false) return;
    if (this.工具页 !== null) {
      if (this.工具页 === '游戏' && this.存档页?.移动焦点(方向 ?? '') === true) return;
      this.选择标签(this.当前标签, true);
      return;
    }
    this.选择标签(下一个暂停标签(this.当前标签, 偏移), true);
  };
  private readonly 手柄确认 = () => {
    if (this.面板?.classList.contains('hidden') !== false) return;
    const 焦点 = document.activeElement;
    if (焦点 instanceof HTMLElement && this.面板?.contains(焦点)) { 焦点.click(); return; }
    this.按钮表.get(this.当前标签)?.click();
  };

  启动(): void {
    this.面板 = document.getElementById('pause-panel');
    this.确保存档页();
    for (const 定义 of 暂停标签定义) {
      const 按钮 = document.getElementById(定义.按钮id) as HTMLButtonElement | null;
      const 页面 = document.getElementById(定义.页面id) as HTMLElement | null;
      if (按钮) {
        按钮.addEventListener('click', this.点击标签);
        this.按钮表.set(定义.编号, 按钮);
      }
      if (页面) this.页面表.set(定义.编号, 页面);
    }
    for (const 编号 of ['游戏', '联机'] as const) {
      const 页面 = document.getElementById(`pause-page-${编号}`);
      if (页面) this.工具页表.set(编号, 页面);
    }
    for (const 定义 of [...主菜单项定义, ...扩展菜单项定义]) {
      const 按钮 = document.getElementById(定义.按钮id) as HTMLButtonElement | null;
      if (!按钮) continue;
      按钮.addEventListener('click', this.点击主菜单);
      this.主菜单按钮表.set(定义.编号, 按钮);
    }
    this.绑定按钮();
    this.注入主角样式();
    this.渲染主菜单();
    this.选择标签('主角', false);
    this.渲染头部();
    window.addEventListener('keydown', this.按键, true);
    window.addEventListener('leonida:pause-shown', this.暂停显示监听 as EventListener);
    window.addEventListener('leonida:missions', this.任务更新);
    window.addEventListener('leonida:waypoint', this.航点更新);
    window.addEventListener('leonida:pause-nav', this.手柄导航 as EventListener);
    window.addEventListener('leonida:pause-confirm', this.手柄确认);
    window.addEventListener('leonida:world-snapshot', this.世界快照 as EventListener);
    this.取消语言订阅 = 订阅语言变更(() => {
      this.存档页?.刷新();
      this.刷新离开按钮();
    });
    try {
      安装存档缓存();
      this.自动存档 = 安装自动存档({ 存储: 建本地存储(), 世界: 建世界适配器() });
    } catch {
      this.自动存档 = null;
    }
  }

  停止(): void {
    for (const 定义 of 暂停标签定义) this.按钮表.get(定义.编号)?.removeEventListener('click', this.点击标签);
    this.按钮表.clear();
    this.页面表.clear();
    window.removeEventListener('keydown', this.按键, true);
    window.removeEventListener('leonida:pause-shown', this.暂停显示监听 as EventListener);
    window.removeEventListener('leonida:missions', this.任务更新);
    window.removeEventListener('leonida:waypoint', this.航点更新);
    window.removeEventListener('leonida:pause-nav', this.手柄导航 as EventListener);
    window.removeEventListener('leonida:pause-confirm', this.手柄确认);
    window.removeEventListener('leonida:world-snapshot', this.世界快照 as EventListener);
    this.取消语言订阅?.();
    this.取消语言订阅 = null;
    this.自动存档?.停止();
    this.自动存档 = null;
  }

  选择标签(编号: 暂停标签编号, 聚焦: boolean): void {
    const 有效 = 暂停标签定义.some(定义 => 定义.编号 === 编号) ? 编号 : '主角';
    this.当前标签 = 有效;
    this.工具页 = null;
    for (const 定义 of 暂停标签定义) {
      const 按钮 = this.按钮表.get(定义.编号);
      const 页面 = this.页面表.get(定义.编号);
      const 激活 = 定义.编号 === 有效;
      if (按钮) {
        按钮.setAttribute('aria-selected', String(激活));
        按钮.tabIndex = 激活 ? 0 : -1;
      }
      if (页面) 页面.hidden = !激活;
    }
    for (const 页面 of this.工具页表.values()) 页面.hidden = true;
    this.填充页面(有效);
    if (聚焦) this.按钮表.get(有效)?.focus({ preventScroll: true });
  }

  打开工具页(编号: 工具页编号, 聚焦 = true): void {
    const 页面 = this.工具页表.get(编号);
    if (!页面) return;
    this.工具页 = 编号;
    for (const 定义 of 暂停标签定义) {
      this.按钮表.get(定义.编号)?.setAttribute('aria-selected', 'false');
      const 标签页 = this.页面表.get(定义.编号);
      if (标签页) 标签页.hidden = true;
    }
    for (const [工具编号, 工具节点] of this.工具页表) 工具节点.hidden = 工具编号 !== 编号;
    if (编号 === '游戏') {
      this.渲染头部();
      if (this.存档页) this.存档页.刷新();
      else this.挂载存档界面();
      this.刷新离开按钮();
    } else {
      this.渲染联机();
      void this.刷新好友();
    }
    if (聚焦) 页面.focus({ preventScroll: true });
  }

  private 当前页面(): HTMLElement | undefined {
    return this.工具页 !== null ? this.工具页表.get(this.工具页) : this.页面表.get(this.当前标签);
  }

  private 填充页面(编号: 暂停标签编号): void {
    if (编号 === '主角') { this.渲染主角页(); return; }
    if (编号 === '地图') { this.渲染地图(); return; }
    if (编号 === '简报') { this.刷新任务页(); return; }
    if (编号 === '进度') this.渲染统计();
  }

  执行主菜单项(编号: string): void {
    if (编号 === '联机') { this.打开工具页('联机'); return; }
    const 定义 = 主菜单项定义.find(项 => 项.编号 === 编号);
    if (!定义) return;
    switch (定义.动作) {
      case '页签':
        this.选择标签(定义.目标 as 暂停标签编号, true);
        return;
      case '工具':
        this.打开工具页(定义.目标 as 工具页编号);
        return;
      case '商店':
        this.打开商店();
        return;
      case '摄影棚':
        this.打开摄影棚();
        return;
      case '设置':
        window.dispatchEvent(new CustomEvent('leonida:settings', { detail: 'settings' }));
        return;
      case '帮助':
        document.getElementById('pause-guide')?.click();
        return;
      case '重试检查点':
        this.重试检查点();
        return;
      case '重启任务':
        this.重启任务();
        return;
      case '禁用':
        return;
    }
  }

  private 打开商店(): void {
    const 入口 = 取窗口().__经济入口;
    if (!入口?.打开线上商店) return;
    window.dispatchEvent(new CustomEvent('leonida:pause-request', { detail: false }));
    入口.打开线上商店();
  }

  private 打开摄影棚(): void {
    window.dispatchEvent(new CustomEvent('leonida:pause-request', { detail: false }));
    window.dispatchEvent(new Event('leonida:photo-mode'));
  }

  private 重试检查点(): void {
    const 失败 = this.取任务列表().find(任务 => 任务.status === 'failed');
    if (!失败) return;
    window.dispatchEvent(new CustomEvent('leonida:mission-failure-action', { detail: { 编号: '重试任务', 任务id: 失败.id } }));
    window.dispatchEvent(new CustomEvent('leonida:pause-request', { detail: false }));
  }

  private 重启任务(): void {
    const 进行中 = this.取任务列表().find(任务 => 任务.status === 'active');
    if (!进行中) return;
    const 世界 = 取世界();
    世界?.发送动作?.('mission:abort');
    世界?.接受任务?.(进行中.id);
    window.dispatchEvent(new CustomEvent('leonida:pause-request', { detail: false }));
  }

  取任务列表(): 任务快照项[] {
    return 取世界()?.任务列表?.() ?? [];
  }

  渲染主菜单(): void {
    const 可用 = 重开可用项(this.取任务列表());
    for (const 定义 of 主菜单项定义) {
      const 按钮 = this.主菜单按钮表.get(定义.编号);
      if (!按钮) continue;
      if (定义.动作 !== '重试检查点' && 定义.动作 !== '重启任务' && 定义.动作 !== '禁用') {
        按钮.disabled = false;
        按钮.setAttribute('aria-disabled', 'false');
        continue;
      }
      const 可点 = 定义.动作 === '禁用' ? false : 定义.动作 === '重试检查点' ? 可用.重试检查点 : 可用.重启任务;
      按钮.disabled = !可点;
      按钮.setAttribute('aria-disabled', String(!可点));
    }
  }

  private 确保存档页(): void {
    if (!this.面板) return;
    this.注入存档样式();
    this.挂载存档界面();
    this.确保离开按钮(this.面板);
  }

  private 挂载存档界面(): void {
    const 容器 = document.getElementById('pause-save-slots');
    if (!容器 || this.存档页) return;
    this.存档页 = new 存档界面();
    this.存档页.挂载(容器);
  }

  private 确保离开按钮(面板: HTMLElement): void {
    const 页 = 面板.querySelector<HTMLElement>('#pause-page-游戏');
    if (!页 || 页.querySelector('#pause-exit')) return;
    const 按钮 = document.createElement('button');
    按钮.id = 'pause-exit';
    按钮.type = 'button';
    按钮.addEventListener('click', () => {
      if (!this.离开待确认) {
        this.离开待确认 = true;
        this.刷新离开按钮();
        return;
      }
      this.离开待确认 = false;
      this.刷新离开按钮();
      const 登出 = document.getElementById('pause-logout');
      登出?.click();
    });
    const 登出 = 页.querySelector('#pause-logout');
    if (登出) 登出.insertAdjacentElement('beforebegin', 按钮);
    else 页.appendChild(按钮);
    this.刷新离开按钮();
  }

  刷新离开按钮(): void {
    const 按钮 = document.getElementById('pause-exit');
    if (!按钮) return;
    const 键 = this.离开待确认 ? '暂停.离开确认' : '暂停.离开';
    按钮.dataset.i18n = 键;
    按钮.textContent = 取文本(键);
    按钮.classList.toggle('pause-danger', this.离开待确认);
  }

  private 注入主角样式(): void {
    if (document.getElementById('pause-actor-style')) return;
    const 样式 = document.createElement('style');
    样式.id = 'pause-actor-style';
    样式.textContent = `
      .pause-actor { display: grid; gap: 10px; align-content: start; }
      .pause-actor-crime { display: grid; gap: 4px; margin-top: 2px; }
      .pause-actor-crime .pause-crime-row { display: flex; justify-content: space-between; gap: 12px; font-size: 13px; }
      .pause-crime-empty { color: var(--外观-字-45); font-size: 12.5px; letter-spacing: .04em; }
    `;
    document.head?.appendChild?.(样式);
  }

  private 注入存档样式(): void {
    if (document.getElementById('pause-save-style')) return;
    const 样式 = document.createElement('style');
    样式.id = 'pause-save-style';
    样式.textContent = `
      .save-panel { display: grid; gap: 12px; }
      .save-slot { display: grid; gap: 8px; padding: 14px 16px; border-radius: 12px; border: 1px solid rgba(255, 255, 255, .14); background: rgba(255, 255, 255, .05); }
      .save-slot header { display: flex; justify-content: space-between; gap: 12px; align-items: baseline; }
      .save-slot header strong { color: #ffffff; font-size: 16px; letter-spacing: .04em; }
      .save-slot header span { color: #b9c8d6; font-size: 12px; }
      .save-summary { margin: 0; color: #e6eef5; font-size: 14px; line-height: 1.4; }
      .save-summary.save-empty { color: #b9c8d6; font-style: italic; }
      .save-actions { display: flex; flex-wrap: wrap; gap: 8px; }
      .save-btn { min-height: 44px; min-width: 108px; padding: 0 16px; border: 1px solid rgba(255, 255, 255, .22); border-radius: 10px; background: rgba(255, 255, 255, .1); color: #ffffff; font: 700 14px/1 'Barlow Condensed', Impact, sans-serif; letter-spacing: .06em; cursor: pointer; }
      .save-btn:hover:not(:disabled) { background: rgba(255, 255, 255, .18); }
      .save-btn:focus-visible { outline: 3px solid #62e6e2; outline-offset: 2px; }
      .save-btn:disabled { opacity: .4; cursor: not-allowed; }
      .save-btn-save { background: #a81f63; border-color: #c81e55; }
      .save-btn-danger { background: rgba(255, 90, 120, .18); border-color: rgba(255, 120, 140, .5); }
      .save-feedback { margin: 0; min-height: 22px; color: #b8ffd9; font-size: 13px; }
      .pause-danger { background: rgba(200, 30, 85, .28); border-color: rgba(255, 120, 140, .6); }
    `;
    document.head?.appendChild?.(样式);
  }

  private 绑定按钮(): void {
    document.getElementById('pause-open-map')?.addEventListener('click', () => {
      window.dispatchEvent(new CustomEvent('leonida:pause-request', { detail: false }));
      window.dispatchEvent(new Event('leonida:map-request'));
    });
    document.getElementById('pause-restart')?.addEventListener('click', () => {
      if (!this.重启节流()) return;
      const 世界 = 取世界();
      世界?.停止?.();
      世界?.启动?.();
    });
    document.getElementById('pause-refresh-friends')?.addEventListener('click', () => { void this.刷新好友(); });
    document.getElementById('pause-invite')?.addEventListener('click', () => this.邀请附近玩家());
  }

  private 邀请附近玩家(): void {
    const 世界 = 取世界();
    const 动作 = 世界?.组队状态 === 'invited' ? 'team:accept' : 'team:invite';
    window.dispatchEvent(new CustomEvent('leonida:player-action', { detail: 动作 }));
  }

  渲染头部(): void {
    const 角色 = document.getElementById('pause-character');
    if (角色) {
      let 名称 = 'LUCIA';
      try { if (localStorage.getItem('leonida.character') === 'jason') 名称 = 'JASON'; } catch {}
      角色.textContent = 名称;
    }
    const 时钟 = document.getElementById('pause-clock');
    if (时钟) {
      const 现在 = new Date();
      const 区域 = 当前语言() === 'en-US' ? 'en-US' : 'zh-CN';
      const 星期 = new Intl.DateTimeFormat(区域, { weekday: 'long' }).format(现在);
      时钟.textContent = 取文本('暂停.今日')
        .replace('{星期}', 星期)
        .replace('{时}', String(现在.getHours()).padStart(2, '0'))
        .replace('{分}', String(现在.getMinutes()).padStart(2, '0'));
    }
    const 现金 = document.getElementById('pause-cash');
    if (现金) 现金.textContent = 金额文本(取窗口().__leonidaSelfCash);
  }

  渲染主角页(): void {
    const 自身 = this.自身快照;
    const 主角 = (自身?.主角 && typeof 自身.主角 === 'object' ? 自身.主角 : null) as 主角页快照 | null;
    const 当前: 主角编号 = 主角?.当前 ?? (自身?.character === 'jason' ? 'jason' : 'lucia');
    const 资产 = 取窗口().__leonidaSelfAssets;
    for (const 卡 of document.querySelectorAll<HTMLElement>('#pause-page-主角 .pause-actor')) {
      const 编号: 主角编号 = 卡.dataset.主角 === 'jason' ? 'jason' : 'lucia';
      const 是当前 = 编号 === 当前;
      卡.classList.toggle('pause-actor-current', 是当前);
      const 标记 = 卡.querySelector<HTMLElement>('.pause-actor-tag');
      if (标记) 标记.hidden = !是当前;
      const 档案 = 主角?.档案?.[编号] ?? null;
      const 值表: Record<string, string | null> = {
        现金: 是当前 ? 金额文本(自身?.cash ?? 资产?.cash ?? 取窗口().__leonidaSelfCash) : null,
        银行: 是当前 ? 金额文本(自身?.bank ?? 资产?.bank) : null,
        健康: 是当前 ? 百分比文本(自身?.health) : null,
        耐力: 百分比文本(档案 ? 档案.体力 : 是当前 ? 自身?.体力 : null),
        专注: 是当前 ? 百分比文本(自身?.focus) : null,
        通缉: 是当前 ? 星级文本(自身?.wantedLevel) : null,
        体型: 档案 ? 体型文本(档案.体型) : null,
        卡路里: 档案 ? 卡路里文本(档案.卡路里) : null
      };
      for (const 项 of 卡.querySelectorAll<HTMLElement>('dd[data-字段]')) {
        设置统计项(项, 值表[项.dataset.字段 ?? ''] ?? null);
      }
      this.渲染角色犯罪(卡, 档案?.犯罪统计);
    }
    document.getElementById('pause-crime-heading')?.toggleAttribute('hidden', true);
    document.getElementById('pause-crime-list')?.toggleAttribute('hidden', true);
  }

  private 渲染角色犯罪(卡: HTMLElement, 统计: unknown): void {
    const 容器 = 卡.querySelector<HTMLElement>('.pause-actor-crime') ?? document.createElement('div');
    容器.className = 'pause-actor-crime';
    const 行 = 非零犯罪记录(统计);
    if (!行.length) {
      容器.replaceChildren(建元素('span', 'pause-crime-empty', 取文本('暂停.犯罪空')));
    } else {
      容器.replaceChildren(...行.map(项 => {
        const 行节点 = 建元素('div', 'pause-crime-row');
        行节点.append(建元素('span', '', 取文本(项.标题键)), 建元素('strong', '', String(项.次数)));
        return 行节点;
      }));
    }
    if (!容器.isConnected) 卡.appendChild(容器);
  }

  渲染地图(): void {
    const 节点 = document.getElementById('pause-waypoint');
    if (!节点) return;
    const 航点 = 取窗口().__leonidaWaypoint ?? null;
    const 有效 = Boolean(航点) && Number.isFinite(Number(航点?.x)) && Number.isFinite(Number(航点?.z));
    if (!有效 || !航点) { 节点.textContent = 取文本('暂停.无导航'); return; }
    const 名称 = typeof 航点.name === 'string' && 航点.name.trim() ? 航点.name.trim() : `${Number(航点.x).toFixed(0)}, ${Number(航点.z).toFixed(0)}`;
    节点.textContent = 取文本('暂停.当前导航').replace('{目标}', 名称);
  }

  任务日志动作(): 任务日志动作 {
    return {
      选择: (任务id) => {
        this.选中任务id = 任务id;
        this.渲染任务日志();
      },
      查看简报: (任务id) => {
        this.选中任务id = 任务id;
        this.选择标签('简报', true);
      },
      开始: (任务id) => {
        const 世界 = 取世界();
        if (!世界?.接受任务) return;
        世界.接受任务(任务id);
        window.dispatchEvent(new CustomEvent('leonida:pause-request', { detail: false }));
      }
    };
  }

  刷新任务页(): void {
    if (this.当前标签 === '简报') this.渲染简报页();
  }

  选中任务(): 任务快照项 | null {
    const 列表 = 取世界()?.任务列表?.() ?? [];
    if (列表.length === 0) { this.选中任务id = ''; return null; }
    const 已有 = 列表.find(任务 => 任务.id === this.选中任务id);
    if (已有) return 已有;
    const 默认 = 列表.find(任务 => 任务.status === 'active') ?? 列表[0];
    this.选中任务id = 默认.id;
    return 默认;
  }

  渲染任务日志(): void {
    const 容器 = document.getElementById('pause-mission-log-list');
    const 详情 = document.getElementById('pause-mission-log-detail');
    if (!容器 || !详情) return;
    const 列表 = 取世界()?.任务列表?.() ?? [];
    const 任务 = this.选中任务();
    渲染任务列表(容器, 列表, this.选中任务id, this.任务日志动作());
    渲染任务详情(详情, 任务, this.任务日志动作());
  }

  渲染简报页(): void {
    const 容器 = document.getElementById('pause-brief-sheet');
    if (容器) 渲染任务简报(容器, this.选中任务(), this.任务日志动作());
    this.渲染任务日志();
  }

  渲染统计(): void {
    const 容器 = document.getElementById('pause-stats-grid');
    if (!容器) return;
    const 明细 = 取世界()?.完成度?.() ?? null;
    if (!明细) { 容器.replaceChildren(建空状态('暂停.统计空')); return; }
    容器.replaceChildren(...统计项.map(项 => {
      const 卡 = 建元素('div', 'pause-stat');
      const 数值 = 百分比数值(明细[项.键]);
      卡.append(建元素('span', '', 取文本(项.标题键)), 建元素('strong', '', `${数值}%`));
      const 轨道 = 建元素('div', 'pause-stat-track');
      const 填充 = document.createElement('i');
      填充.style.width = `${数值}%`;
      轨道.appendChild(填充);
      卡.appendChild(轨道);
      return 卡;
    }));
  }

  渲染联机(): void {
    const 在线 = 取窗口().__leonidaLatestPlayers;
    const 玩家 = document.getElementById('pause-players');
    if (玩家) 玩家.textContent = String(Array.isArray(在线) ? 在线.length : 0);
    const 队伍 = document.getElementById('pause-crew');
    if (队伍) {
      const 状态 = 取世界()?.组队状态;
      队伍.textContent = 取文本(状态 === 'invited' ? '暂停.队伍.邀请' : 状态 === 'formed' ? '暂停.队伍.已组队' : '暂停.队伍.无');
    }
    this.镜像好友();
  }

  镜像好友(): void {
    const 容器 = document.getElementById('pause-friend-list');
    if (!容器) return;
    const 源 = document.getElementById('friend-list');
    const 行 = 源 ? [...源.querySelectorAll<HTMLElement>('.friend-row')].map(按钮 => {
      const 片段 = [...按钮.querySelectorAll('span')];
      const 名称 = 片段[0]?.textContent || '';
      const 状态 = 片段[1]?.textContent || '';
      const 行节点 = 建元素('div', 'pause-friend');
      行节点.append(建元素('span', '', 名称), 建元素('small', '', 状态));
      return 行节点;
    }) : [];
    if (!行.length) { 容器.replaceChildren(建空状态('暂停.好友空')); return; }
    容器.replaceChildren(...行);
  }

  async 刷新好友(): Promise<void> {
    try { await 取世界()?.加载好友?.(); } catch {}
    this.镜像好友();
  }
}
