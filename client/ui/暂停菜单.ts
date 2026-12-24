import { 取文本, 当前语言, 订阅语言变更 } from '../locales/index.js';
import { 创建点击节流 } from './框架/节流.js';
export { 创建点击节流 } from './框架/节流.js';
import { 挂载退出确认 } from './退出游戏.js';
import { 报告会话失效 } from './会话失效.js';
import { 存档界面 } from './存档界面.js';
import { 清理旧本地存档 } from '../gameplay/存档.js';
import { 渲染任务列表, 渲染任务详情, 渲染任务简报, type 任务日志动作 } from './任务日志界面.js';
import type { 资产窗口 } from '../gameplay/资产桥.js';
import type { 完成度明细, 任务快照项 } from '../gameplay/世界客户端.js';
import { 非零犯罪记录 } from '../../shared/domain/犯罪记录.js';
import { 体型标题键, type 主角编号, type 主角页快照 } from '../../shared/domain/玩家状态.js';
import { 游戏时钟时分 } from '../../shared/domain/世界时钟.js';
import { 地图兴趣点列表 } from '../world/js/地图兴趣点.js';
import { 距离文本 } from './游戏HUD.js';
import {
  暂停页签定义, 下一个暂停页签, 游戏存档项定义, 游戏任务项定义, 重开可用项,
  不可存档原因键, 规范闸门状态, type 暂停页签编号, type 存档项编号, type 任务操作编号
} from '../../shared/domain/暂停菜单结构.js';
import { 记录静默异常 } from '../../shared/domain/静默异常.js';

export type 主菜单动作 = 存档项编号 | 任务操作编号;

export { 重开可用项 } from '../../shared/domain/暂停菜单结构.js';
export type { 重开可用状态 } from '../../shared/domain/暂停菜单结构.js';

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
};

type 窗口扩展 = 资产窗口 & {
  __leonidaWorld?: 世界接口;
  __leonidaLatestPlayers?: unknown[];
  __经济入口?: { 打开线上商店?: () => void };
  __leonidaWaypoint?: { x: number; z: number; name?: string } | null;
  __game?: { controllerManager?: { getActiveEntity?: () => { speed?: number } | null } };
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

type 地图兴趣点项 = { 类别: string; id: string; x: number; z: number; 名称键: string };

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
  private readonly 按钮表 = new Map<暂停页签编号, HTMLButtonElement>();
  private readonly 页面表 = new Map<暂停页签编号, HTMLElement>();
  private 当前标签: 暂停页签编号 = '地图';
  private 自身快照: Record<string, unknown> | null = null;
  private 自身位置: { x: number; z: number } | null = null;
  private 上次目的地签名 = '';
  private 选定航点: { x: number; z: number; name: string } | null = null;
  private readonly 兴趣点: 地图兴趣点项[] = 地图兴趣点列表() as 地图兴趣点项[];
  private 选中任务id = '';
  private 存档页: 存档界面 | null = null;
  private 取消退出绑定: (() => void) | null = null;
  private 系统按钮绑定: Array<[string, () => void]> = [];
  private 新游戏待确认 = false;
  private 新游戏计时 = 0;

  private 取消语言订阅: (() => void) | null = null;
  private readonly 重启节流 = 创建点击节流(300);
  private readonly 点击标签 = (event: Event) => {
    const 按钮 = event.currentTarget instanceof HTMLElement ? event.currentTarget : null;
    const 编号 = 按钮?.getAttribute('data-暂停标签');
    if (编号) this.选择标签(编号 as 暂停页签编号, false);
  };
  private readonly 点击存档项 = (event: Event) => {
    const 按钮 = event.currentTarget instanceof HTMLElement ? event.currentTarget : null;
    const 编号 = 按钮?.getAttribute('data-存档项');
    if (编号) this.执行存档项(编号 as 存档项编号);
  };
  private readonly 点击任务项 = (event: Event) => {
    const 按钮 = event.currentTarget instanceof HTMLElement ? event.currentTarget : null;
    const 编号 = 按钮?.getAttribute('data-任务项');
    if (编号) this.执行任务项(编号 as 任务操作编号);
  };
  private readonly 世界快照 = (event: Event) => {
    const 详情 = (event as CustomEvent<{ self?: Record<string, unknown> }>).detail;
    const self = 详情?.self;
    this.自身快照 = self && typeof self === 'object' ? self : null;
    const 位置 = self && typeof self.position === 'object' && self.position ? self.position as { x?: unknown; z?: unknown } : null;
    const 横 = Number(位置?.x);
    const 纵 = Number(位置?.z);
    this.自身位置 = Number.isFinite(横) && Number.isFinite(纵) ? { x: 横, z: 纵 } : null;
    if (this.面板?.classList.contains('hidden') !== false) return;
    if (this.当前标签 === '地图') this.渲染地图页();
    else if (this.当前标签 === '游戏') this.渲染游戏页();
  };
  private readonly 按键 = (event: KeyboardEvent) => {
    const 面板 = this.面板;
    if (!面板 || 面板.classList.contains('hidden')) return;
    const 目标 = event.target instanceof Element ? event.target : null;
    if (!目标 || !面板.contains(目标)) return;
    const 标签 = 目标.closest<HTMLElement>('[role="tab"][data-暂停标签]');
    if (event.code === 'Tab' && 标签) {
      const 页面 = this.页面表.get(this.当前标签);
      if (!页面) return;
      const 候选 = [...页面.querySelectorAll<HTMLElement>('button:not(:disabled), a[href], input:not(:disabled), select:not(:disabled), textarea:not(:disabled), [tabindex]:not([tabindex="-1"])')];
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
      const 目标标签 = event.code === 'Home' ? 暂停页签定义[0].编号 : 暂停页签定义[暂停页签定义.length - 1].编号;
      event.preventDefault();
      event.stopImmediatePropagation();
      this.选择标签(目标标签, true);
      return;
    }
    const 偏移 = 暂停方向偏移(event.code);
    if (!偏移) return;
    event.preventDefault();
    event.stopImmediatePropagation();
    this.选择标签(下一个暂停页签(编号, 偏移), true);
  };
  private readonly 暂停显示监听 = (event: Event) => {
    if (!(event as CustomEvent<boolean>).detail) return;
    this.渲染头部();
    this.渲染游戏页();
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
    if (this.当前标签 === '地图') this.渲染任务日志();
    this.渲染游戏页();
  };
  private readonly 航点更新 = () => {
    if (this.当前标签 === '地图') this.渲染地图页();
  };
  private readonly 手柄导航 = (event: Event) => {
    const 方向 = (event as CustomEvent<{ 方向?: string }>).detail?.方向;
    const 偏移 = 方向 === '左' || 方向 === '上' ? -1 : 方向 === '右' || 方向 === '下' ? 1 : 0;
    if (!偏移) return;
    if (this.面板?.classList.contains('hidden') !== false) return;
    if (this.当前标签 === '游戏' && this.存档页?.移动焦点(方向 ?? '') === true) return;
    this.选择标签(下一个暂停页签(this.当前标签, 偏移), true);
  };
  private readonly 手柄确认 = () => {
    if (this.面板?.classList.contains('hidden') !== false) return;
    const 焦点 = document.activeElement;
    if (焦点 instanceof HTMLElement && this.面板?.contains(焦点)) { 焦点.click(); return; }
    this.按钮表.get(this.当前标签)?.click();
  };

  启动(): void {
    try { 清理旧本地存档(); } catch (错误) { 记录静默异常('暂停菜单', '旧存档清理失败', 错误, { 频控: 1 }); }
    this.面板 = document.getElementById('pause-panel');
    this.挂载退出确认();
    for (const 定义 of 暂停页签定义) {
      const 按钮 = document.getElementById(定义.按钮id) as HTMLButtonElement | null;
      const 页面 = document.getElementById(定义.页面id) as HTMLElement | null;
      if (按钮) {
        按钮.dataset.暂停标签 = 定义.编号;
        按钮.addEventListener('click', this.点击标签);
        this.按钮表.set(定义.编号, 按钮);
      }
      if (页面) this.页面表.set(定义.编号, 页面);
    }
    for (const 定义 of 游戏存档项定义) {
      const 按钮 = document.getElementById(定义.按钮id) as HTMLButtonElement | null;
      if (!按钮) continue;
      按钮.dataset.存档项 = 定义.编号;
      按钮.addEventListener('click', this.点击存档项);
    }
    for (const 定义 of 游戏任务项定义) {
      const 按钮 = document.getElementById(定义.按钮id) as HTMLButtonElement | null;
      if (!按钮) continue;
      按钮.dataset.任务项 = 定义.编号;
      按钮.addEventListener('click', this.点击任务项);
    }
    this.挂载存档页();
    this.绑定系统按钮();
    this.注入样式();
    this.渲染头部();
    this.渲染游戏页();
    this.选择标签(暂停页签定义[0].编号, false);
    window.addEventListener('keydown', this.按键, true);
    window.addEventListener('leonida:pause-shown', this.暂停显示监听 as EventListener);
    window.addEventListener('leonida:missions', this.任务更新);
    window.addEventListener('leonida:waypoint', this.航点更新);
    window.addEventListener('leonida:pause-nav', this.手柄导航 as EventListener);
    window.addEventListener('leonida:pause-confirm', this.手柄确认);
    window.addEventListener('leonida:world-snapshot', this.世界快照 as EventListener);
    this.取消语言订阅 = 订阅语言变更(() => {
      this.渲染头部();
      this.渲染游戏页();
      this.存档页?.刷新();
      this.选择标签(this.当前标签, false);
    });
  }

  停止(): void {
    for (const 定义 of 暂停页签定义) this.按钮表.get(定义.编号)?.removeEventListener('click', this.点击标签);
    for (const 定义 of 游戏存档项定义) document.getElementById(定义.按钮id)?.removeEventListener('click', this.点击存档项);
    for (const 定义 of 游戏任务项定义) document.getElementById(定义.按钮id)?.removeEventListener('click', this.点击任务项);
    this.按钮表.clear();
    this.页面表.clear();
    this.存档页?.销毁();
    window.clearTimeout(this.新游戏计时);
    window.removeEventListener('keydown', this.按键, true);
    window.removeEventListener('leonida:pause-shown', this.暂停显示监听 as EventListener);
    window.removeEventListener('leonida:missions', this.任务更新);
    window.removeEventListener('leonida:waypoint', this.航点更新);
    window.removeEventListener('leonida:pause-nav', this.手柄导航 as EventListener);
    window.removeEventListener('leonida:pause-confirm', this.手柄确认);
    window.removeEventListener('leonida:world-snapshot', this.世界快照 as EventListener);
    this.取消语言订阅?.();
    this.取消语言订阅 = null;
    this.取消退出绑定?.();
    this.取消退出绑定 = null;
    this.解绑系统按钮();
  }

  选择标签(编号: 暂停页签编号, 聚焦: boolean): void {
    const 有效 = 暂停页签定义.some(定义 => 定义.编号 === 编号) ? 编号 : 暂停页签定义[0].编号;
    this.当前标签 = 有效;
    for (const 定义 of 暂停页签定义) {
      const 按钮 = this.按钮表.get(定义.编号);
      const 页面 = this.页面表.get(定义.编号);
      const 激活 = 定义.编号 === 有效;
      if (按钮) {
        按钮.setAttribute('aria-selected', String(激活));
        按钮.tabIndex = 激活 ? 0 : -1;
      }
      if (页面) 页面.hidden = !激活;
    }
    this.填充页面(有效);
    if (聚焦) this.按钮表.get(有效)?.focus({ preventScroll: true });
  }

  private 填充页面(编号: 暂停页签编号): void {
    if (编号 === '地图') { this.渲染地图页(); return; }
    if (编号 === '游戏') { this.渲染游戏页(); this.存档页?.探测槽位(); return; }
    if (编号 === '帮助') { this.渲染简报页(); return; }
  }

  执行存档项(编号: 存档项编号): void {
    if (编号 === '新游戏') { this.新游戏(); return; }
    const 动作 = 编号 === '保存游戏' ? '存档' : '读档';
    const 页面 = this.页面表.get('游戏');
    if (!页面) return;
    const 目标 = [...页面.querySelectorAll<HTMLButtonElement>(`button[data-存档动作="${动作}"]:not(:disabled)`)][0];
    if (!目标) {
      this.渲染闸门提示(编号 === '保存游戏' ? this.存档不可用原因() : '存档.全部空位');
      return;
    }
    目标.focus({ preventScroll: true });
    目标.scrollIntoView({ block: 'nearest' });
  }

  执行任务项(编号: 任务操作编号): void {
    if (编号 === '重试检查点') { this.重试检查点(); return; }
    if (编号 === '重启任务') { this.重启任务(); return; }
    if (编号 === '放弃任务') { this.放弃任务(); return; }
  }

  private 新游戏(): void {
    const 按钮 = document.getElementById('pause-new-game') as HTMLButtonElement | null;
    if (!this.新游戏待确认) {
      this.新游戏待确认 = true;
      if (按钮) {
        按钮.classList.add('is-待确认');
        按钮.textContent = 取文本('暂停.新游戏确认');
      }
      window.clearTimeout(this.新游戏计时);
      this.新游戏计时 = window.setTimeout(() => this.复位新游戏(), 4000);
      return;
    }
    this.复位新游戏();
    window.dispatchEvent(new CustomEvent('leonida:pause-request', { detail: false }));
    const 世界 = 取世界();
    世界?.停止?.();
    世界?.启动?.();
  }

  private 复位新游戏(): void {
    window.clearTimeout(this.新游戏计时);
    this.新游戏待确认 = false;
    const 按钮 = document.getElementById('pause-new-game') as HTMLButtonElement | null;
    if (!按钮) return;
    按钮.classList.remove('is-待确认');
    按钮.textContent = 取文本('暂停.新游戏');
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

  private 放弃任务(): void {
    if (!this.取任务列表().some(任务 => 任务.status === 'active' || 任务.status === 'failed')) return;
    取世界()?.发送动作?.('mission:abort');
    window.dispatchEvent(new CustomEvent('leonida:pause-request', { detail: false }));
  }

  取任务列表(): 任务快照项[] {
    return 取世界()?.任务列表?.() ?? [];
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

  private 打开设置(): void {
    window.dispatchEvent(new CustomEvent('leonida:pause-request', { detail: false }));
    window.dispatchEvent(new CustomEvent('leonida:settings', { detail: 'open-settings' }));
  }

  存档闸门状态(): ReturnType<typeof 规范闸门状态> {
    const 自身 = this.自身快照;
    const 姿态 = 自身?.姿态 && typeof 自身.姿态 === 'object' ? 自身.姿态 as { 瞄准?: unknown } : null;
    const 载具 = typeof 自身?.vehicleId === 'string' && 自身.vehicleId.length > 0;
    const 速度 = Number(取窗口().__game?.controllerManager?.getActiveEntity?.()?.speed) || 0;
    return 规范闸门状态({
      通缉等级: Math.max(0, Math.floor(Number(自身?.wantedLevel) || 0)),
      追捕中: String(自身?.通缉状态 ?? 'none') !== 'none',
      任务进行中: this.取任务列表().some(任务 => 任务.status === 'active'),
      战斗中: 姿态?.瞄准 === true || Boolean(自身?.抢劫),
      移动中: 载具 && 速度 > 1,
      作弊: false
    });
  }

  存档不可用原因(): string | null {
    return 不可存档原因键(this.存档闸门状态());
  }

  渲染闸门提示(键: string | null): void {
    const 节点 = document.getElementById('pause-save-gate');
    if (!节点) return;
    节点.textContent = 键 ? 取文本(键) : 取文本('存档.可存档');
    节点.classList.toggle('pause-gate-blocked', Boolean(键));
  }

  渲染游戏页(): void {
    this.渲染任务区();
    this.渲染存档项();
    this.渲染闸门提示(this.存档不可用原因());
    this.存档页?.设置闸门原因(this.存档不可用原因());
    if (this.当前标签 === '游戏') this.存档页?.探测槽位();
  }

  private 渲染存档项(): void {
    for (const 定义 of 游戏存档项定义) {
      const 按钮 = document.getElementById(定义.按钮id) as HTMLButtonElement | null;
      if (!按钮) continue;
      按钮.textContent = 取文本(定义.标题键);
      const 说明 = 按钮.parentElement?.querySelector<HTMLElement>('[data-存档说明]');
      if (说明) 说明.textContent = 取文本(定义.说明键);
      if (定义.编号 !== '保存游戏') { 按钮.disabled = false; continue; }
      const 键 = this.存档不可用原因();
      按钮.disabled = Boolean(键);
      按钮.setAttribute('aria-disabled', String(Boolean(键)));
      按钮.title = 键 ? 取文本(键) : '';
    }
  }

  private 渲染任务区(): void {
    const 块 = document.getElementById('pause-mission-block');
    if (!块) return;
    const 可用 = 重开可用项(this.取任务列表());
    for (const 定义 of 游戏任务项定义) {
      const 按钮 = document.getElementById(定义.按钮id) as HTMLButtonElement | null;
      if (!按钮) continue;
      按钮.textContent = 取文本(定义.标题键);
      const 可点 = 定义.编号 === '重试检查点' ? 可用.重试检查点 : 定义.编号 === '重启任务' ? 可用.重启任务 : 可用.放弃任务;
      按钮.disabled = !可点;
      按钮.setAttribute('aria-disabled', String(!可点));
    }
    const 标题 = document.getElementById('pause-mission-title');
    const 任务 = this.取任务列表().find(项 => 项.status === 'active') ?? this.取任务列表().find(项 => 项.status === 'failed') ?? null;
    块.hidden = !任务;
    if (标题) 标题.textContent = 任务 ? this.任务标题文本(任务) : '';
  }

  任务标题文本(任务: 任务快照项): string {
    const 章节 = Number(任务.章节);
    const 章节文本 = Number.isFinite(章节) && 章节 > 0 ? 取文本('任务.章节').replace('{章节}', String(Math.trunc(章节))) : '';
    const 名称 = 任务.名称 || 任务.id;
    return 章节文本 ? `${章节文本} · ${名称}` : 名称;
  }

  private 挂载退出确认(): void {
    const 按钮 = document.getElementById('pause-exit') as HTMLButtonElement | null;
    if (!按钮 || this.取消退出绑定) return;
    this.取消退出绑定 = 挂载退出确认(按钮);
  }

  private 挂载存档页(): void {
    const 容器 = document.getElementById('pause-save-slots');
    if (!容器 || this.存档页) return;
    this.存档页 = new 存档界面({
      进度源: () => {
        const 自身 = this.自身快照;
        const 任务进度 = 自身?.missionProgress && typeof 自身.missionProgress === 'object' ? 自身.missionProgress : null;
        return { 任务列表: this.取任务列表(), 任务进度 };
      },
      取闸门原因: () => this.存档不可用原因()
    });
    this.存档页.挂载(容器);
  }

  private 绑定系统按钮(): void {
    this.解绑系统按钮();
    const 绑定 = (id: string, 处理: () => void): void => {
      const 节点 = document.getElementById(id);
      if (!节点) return;
      节点.addEventListener('click', 处理);
      this.系统按钮绑定.push([id, 处理]);
    };
    绑定('pause-open-map', () => {
      window.dispatchEvent(new CustomEvent('leonida:pause-request', { detail: false }));
      window.dispatchEvent(new Event('leonida:map-request'));
    });
    绑定('pause-store-open', () => this.打开商店());
    绑定('pause-photo-open', () => this.打开摄影棚());
    绑定('pause-settings-open', () => this.打开设置());
    绑定('pause-resume', () => {
      window.dispatchEvent(new CustomEvent('leonida:pause-request', { detail: false }));
    });
    绑定('pause-logout', () => { 报告会话失效(); });
    绑定('pause-friends', () => {
      document.getElementById('pause-panel')?.classList.add('hidden');
      document.getElementById('social-panel')?.classList.remove('hidden');
      window.dispatchEvent(new Event('leonida:map-open'));
      void 取世界()?.加载好友?.();
    });
    绑定('pause-restart', () => {
      if (!this.重启节流()) return;
      const 世界 = 取世界();
      世界?.停止?.();
      世界?.启动?.();
    });
  }

  private 解绑系统按钮(): void {
    for (const [id, 处理] of this.系统按钮绑定) document.getElementById(id)?.removeEventListener('click', 处理);
    this.系统按钮绑定 = [];
  }

  private 注入样式(): void {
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

  渲染头部(): void {
    const 角色 = document.getElementById('pause-character');
    if (角色) {
      let 名称 = 'LUCIA';
      if (this.自身快照?.character === 'jason') 名称 = 'JASON';
      角色.textContent = 名称;
    }
    const 时钟 = document.getElementById('pause-clock');
    if (时钟) {
      const 区域 = 当前语言() === 'en-US' ? 'en-US' : 'zh-CN';
      const 星期 = new Intl.DateTimeFormat(区域, { weekday: 'long' }).format(new Date());
      const 分钟 = Number((globalThis as { __leonidaGameMinute?: number }).__leonidaGameMinute);
      const { 时, 分 } = 游戏时钟时分(Number.isFinite(分钟) ? 分钟 : 0);
      时钟.textContent = 取文本('暂停.今日')
        .replace('{星期}', 星期)
        .replace('{时}', String(时).padStart(2, '0'))
        .replace('{分}', String(分).padStart(2, '0'));
    }
    const 现金 = document.getElementById('pause-cash');
    if (现金) 现金.textContent = 金额文本(取窗口().__leonidaSelfCash);
  }

  private 渲染地图页(): void {
    this.渲染地图();
    this.渲染主角页();
    this.渲染统计();
    this.渲染任务日志();
  }

  渲染主角页(): void {
    const 自身 = this.自身快照;
    const 主角 = (自身?.主角 && typeof 自身.主角 === 'object' ? 自身.主角 : null) as 主角页快照 | null;
    const 当前: 主角编号 = 主角?.当前 ?? (自身?.character === 'jason' ? 'jason' : 'lucia');
    const 资产 = 取窗口().__leonidaSelfAssets;
    for (const 卡 of document.querySelectorAll<HTMLElement>('.pause-actor')) {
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
    const 当前犯罪 = 主角?.档案?.[当前]?.犯罪统计 ?? null;
    const 列表 = document.getElementById('pause-crime-list');
    if (列表) {
      const 行 = 非零犯罪记录(当前犯罪);
      列表.replaceChildren(...(行.length
        ? 行.map(项 => {
          const 节点 = 建元素('div', 'pause-crime-row');
          节点.append(建元素('span', '', 取文本(项.标题键)), 建元素('strong', '', String(项.次数)));
          return 节点;
        })
        : [建元素('span', 'pause-crime-empty', 取文本('暂停.犯罪空'))]));
    }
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
    if (节点) {
      const 航点 = 取窗口().__leonidaWaypoint ?? this.选定航点;
      const 有效 = Boolean(航点) && Number.isFinite(Number(航点?.x)) && Number.isFinite(Number(航点?.z));
      if (!有效 || !航点) { 节点.textContent = 取文本('暂停.无导航'); }
      else {
        const 名称 = typeof 航点.name === 'string' && 航点.name.trim() ? 航点.name.trim() : `${Number(航点.x).toFixed(0)}, ${Number(航点.z).toFixed(0)}`;
        节点.textContent = 取文本('暂停.当前导航').replace('{目标}', 名称);
      }
    }
    this.渲染目的地();
  }

  private 渲染目的地(): void {
    const 页面 = this.页面表.get('地图');
    if (!页面 || !this.自身位置) return;
    let 容器 = 页面.querySelector<HTMLElement>('#pause-destinations');
    if (!容器) {
      容器 = 建元素('div', 'pause-destinations');
      容器.id = 'pause-destinations';
      页面.querySelector('#pause-open-map')?.before(容器);
    }
    const 位置 = this.自身位置;
    const 已见 = new Set<string>();
    const 最近 = this.兴趣点
      .filter(点 => 点.名称键 && Number.isFinite(点.x) && Number.isFinite(点.z))
      .map(点 => ({ 点, 距离: Math.hypot(点.x - 位置.x, 点.z - 位置.z) }))
      .sort((甲, 乙) => 甲.距离 - 乙.距离)
      .filter(({ 点 }) => {
        if (已见.has(点.名称键)) return false;
        已见.add(点.名称键);
        return true;
      })
      .slice(0, 4);
    const 签名 = 最近.map(项 => `${项.点.id}|${Math.round(项.距离 / 25)}`).join(';');
    if (签名 === this.上次目的地签名) return;
    this.上次目的地签名 = 签名;
    if (!最近.length) { 容器.replaceChildren(); 容器.hidden = true; return; }
    容器.hidden = false;
    const 标题 = 建元素('h4', 'pause-destinations-title', 取文本('地图.地标'));
    const 列表 = 建元素('div', 'pause-destination-list');
    for (const { 点, 距离 } of 最近) {
      const 名称 = 取文本(点.名称键);
      const 按钮 = document.createElement('button');
      按钮.type = 'button';
      按钮.className = 'pause-destination';
      按钮.append(建元素('span', 'pause-destination-name', 名称), 建元素('small', 'pause-destination-distance', 距离文本(距离)));
      按钮.setAttribute('aria-label', `${名称} ${取文本('手机.地图.设为航点')}`);
      按钮.addEventListener('click', () => {
        this.选定航点 = { x: 点.x, z: 点.z, name: 名称 };
        window.dispatchEvent(new CustomEvent('leonida:waypoint', { detail: this.选定航点 }));
        this.上次目的地签名 = '';
        this.渲染地图();
      });
      列表.appendChild(按钮);
    }
    容器.replaceChildren(标题, 列表, 建元素('p', 'pause-note', 取文本('地图.筛选说明')));
  }

  任务日志动作(): 任务日志动作 {
    return {
      选择: (任务id) => {
        this.选中任务id = 任务id;
        this.渲染任务日志();
      },
      查看简报: (任务id) => {
        this.选中任务id = 任务id;
        this.选择标签('帮助', true);
        this.渲染简报页();
      },
      开始: (任务id) => {
        const 世界 = 取世界();
        if (!世界?.接受任务) return;
        世界.接受任务(任务id);
        window.dispatchEvent(new CustomEvent('leonida:pause-request', { detail: false }));
      }
    };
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
}
