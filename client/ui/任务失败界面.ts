import * as 意图 from '../input/意图.js';
import { 取文本 } from '../locales/index.js';
import { 记录静默异常, 写本地, 删本地 } from '../../shared/domain/静默异常.js';

export const 失败选项表 = Object.freeze([
  Object.freeze({ 编号: '重试任务', 文本键: '失败.重试检查点' }),
  Object.freeze({ 编号: '跳过检查点', 文本键: '失败.跳过检查点', 需要可跳过: true }),
  Object.freeze({ 编号: '退出任务', 文本键: '失败.退出任务' })
] as const);

export type 失败选项编号 = (typeof 失败选项表)[number]['编号'];

export const 死亡选项表 = Object.freeze([
  Object.freeze({ 编号: '重试任务', 文本键: '失败.重试检查点', 需要任务: true }),
  Object.freeze({ 编号: '跳过检查点', 文本键: '失败.跳过检查点', 需要任务: true, 需要可跳过: true }),
  Object.freeze({ 编号: '复活', 文本键: '战斗.复活', 需要任务: false })
] as const);

export const 失败冻结毫秒 = 1200;
export const 重建窗口毫秒 = 5 * 60 * 1000;
export const 覆盖层存储键 = 'leonida.overlayState';

export function 环绕索引(当前: unknown, 偏移: unknown, 总数: unknown): number {
  const 总数有效 = Math.max(1, Math.floor(Number(总数) || 1));
  const 步 = Number.isFinite(Number(偏移)) ? Math.trunc(Number(偏移)) : 0;
  const 起点 = Number.isFinite(Number(当前)) ? Math.trunc(Number(当前)) : 0;
  return ((起点 + 步) % 总数有效 + 总数有效) % 总数有效;
}

export function 失败方向偏移(键码: unknown): number {
  if (键码 === 'ArrowDown' || 键码 === 'ArrowRight') return 1;
  if (键码 === 'ArrowUp' || 键码 === 'ArrowLeft') return -1;
  return 0;
}

export function 失败原因键(原因: unknown): string {
  const 值 = String(原因 ?? '').toLowerCase();
  if (值 === '死亡' || 值 === 'death' || 值 === 'dead') return '失败.原因.死亡';
  if (值 === '超时' || 值 === 'timeout') return '失败.原因.超时';
  return '失败.原因.条件';
}

export function 检查点进度文本(详情: 任务失败详情 | null | undefined): string {
  const 检查点 = Math.max(0, Math.floor(Number(详情?.检查点) || 0));
  const 次数 = Math.max(0, Math.floor(Number(详情?.失败次数) || 0));
  return 取文本('失败.检查点进度').replace('{检查点}', String(检查点 + 1)).replace('{次数}', String(次数));
}

export type 死亡选项编号 = (typeof 死亡选项表)[number]['编号'];

export function 可见死亡选项(详情: 任务失败详情 | null | undefined): 死亡选项编号[] {
  const 有任务 = typeof 详情?.任务id === 'string' && 详情.任务id.length > 0;
  return 死亡选项表
    .filter(项 => (!('需要任务' in 项) || !项.需要任务 || 有任务) && (!('需要可跳过' in 项) || 详情?.可跳过 === true))
    .map(项 => 项.编号);
}

export type 任务失败详情 = { 任务名?: string; 任务id?: string; 原因?: string; 可跳过?: boolean; 失败次数?: number; 检查点?: number; 奖励折扣?: number };

export type 覆盖层种类 = '失败' | '死亡';
export type 覆盖层状态 = { 种类: 覆盖层种类; 详情: 任务失败详情; 时间: number };

export type 存储接口 = { getItem(键: string): string | null; setItem(键: string, 值: string): void; removeItem(键: string): void };

export function 覆盖层仍有效(状态: 覆盖层状态 | null, 现在: number): boolean {
  if (!状态) return false;
  if (状态.种类 !== '失败' && 状态.种类 !== '死亡') return false;
  if (!状态.详情 || typeof 状态.详情 !== 'object') return false;
  const 时间 = Number(状态.时间);
  if (!Number.isFinite(时间)) return false;
  const 间隔 = Number(现在) - 时间;
  return 间隔 >= 0 && 间隔 <= 重建窗口毫秒;
}

export function 读覆盖层(存储: 存储接口 | null, 现在: number): 覆盖层状态 | null {
  if (!存储) return null;
  try {
    const 原始 = 存储.getItem(覆盖层存储键);
    if (!原始) return null;
    const 解析 = JSON.parse(原始) as unknown;
    if (!解析 || typeof 解析 !== 'object') return null;
    const 状态 = 解析 as 覆盖层状态;
    if (!覆盖层仍有效(状态, 现在)) return null;
    const 详情 = 状态.详情 as Record<string, unknown>;
    return {
      种类: 状态.种类,
      详情: {
        任务id: typeof 详情.任务id === 'string' ? 详情.任务id : '',
        任务名: typeof 详情.任务名 === 'string' ? 详情.任务名 : '',
        原因: typeof 详情.原因 === 'string' ? 详情.原因 : '',
        可跳过: 详情.可跳过 === true,
        失败次数: Math.max(0, Math.floor(Number(详情.失败次数) || 0)),
        检查点: Math.max(0, Math.floor(Number(详情.检查点) || 0))
      },
      时间: Number(状态.时间)
    };
  } catch {
    return null;
  }
}

export function 写覆盖层(存储: 存储接口 | null, 状态: 覆盖层状态): void {
  if (!存储) return;
  写本地(覆盖层存储键, JSON.stringify(状态), 存储);
}

export function 清覆盖层(存储: 存储接口 | null): void {
  if (!存储) return;
  删本地(覆盖层存储键, 存储);
}

const 会话存储 = (): 存储接口 | null => {
  const 存储 = (globalThis as unknown as { sessionStorage?: 存储接口 }).sessionStorage;
  return 存储 && typeof 存储.getItem === 'function' ? 存储 : null;
};

export class 任务失败界面 {
  private readonly 层 = document.getElementById('mission-failed');
  private readonly 任务节点 = document.getElementById('mission-failed-mission');
  private readonly 原因节点 = document.getElementById('mission-failed-reason');
  private readonly 进度节点 = document.getElementById('mission-failed-progress');
  private readonly 选项容器 = document.getElementById('mission-failed-actions');
  private readonly 死亡层 = document.getElementById('death-screen');
  private readonly 死亡原因节点 = document.getElementById('death-reason');
  private readonly 死亡重试 = document.getElementById('death-retry') as HTMLButtonElement | null;
  private readonly 死亡跳过 = document.getElementById('death-skip') as HTMLButtonElement | null;
  private readonly 复活按钮 = document.getElementById('respawn-button') as HTMLButtonElement | null;
  private readonly 按钮表: HTMLButtonElement[] = [];
  private 选中 = 0;
  private 就绪 = false;
  private 详情: 任务失败详情 = {};
  private 任务名称表 = new Map<string, string>();
  private 冻结计时 = 0;
  private 待显示: 任务失败详情 | null = null;
  private 最近失败: 任务失败详情 | null = null;
  private readonly 世界事件 = (event: Event) => {
    const 事件 = (event as CustomEvent<{ type?: string; payload?: Record<string, unknown> }>).detail;
    if (事件?.type === 'player:respawned') {
      this.清除覆盖层();
      if (this.待显示) {
        const 待显示 = this.待显示;
        this.待显示 = null;
        this.显示(待显示);
      }
      return;
    }
    if (事件?.type === 'player:died') {
      const 原因 = typeof 事件.payload?.reason === 'string' ? 事件.payload.reason : '';
      this.死亡显示({ 原因, ...(this.最近失败 ?? {}) });
      return;
    }
    if (事件?.type === 'mission:started') {
      this.清除覆盖层();
      this.待显示 = null;
      return;
    }
    if (事件?.type !== 'mission:failed') return;
    const 任务id = typeof 事件.payload?.missionId === 'string' ? 事件.payload.missionId : '';
    const 原因 = typeof 事件.payload?.reason === 'string' ? 事件.payload.reason : '';
    const 可跳过 = 事件.payload?.可跳过 === true;
    const 失败次数 = typeof 事件.payload?.失败次数 === 'number' ? 事件.payload.失败次数 : 0;
    const 检查点 = typeof 事件.payload?.检查点 === 'number' ? 事件.payload.检查点 : 0;
    const 详情 = { 任务id, 任务名: this.任务名称表.get(任务id) ?? '', 原因, 可跳过, 失败次数, 检查点 };
    this.最近失败 = 详情;
    if (this.死亡可见()) { this.待显示 = 详情; this.刷新死亡选项(详情); return; }
    this.显示(详情);
  };
  private readonly 任务更新 = (event: Event) => {
    const 列表 = (event as CustomEvent<unknown>).detail;
    if (!Array.isArray(列表)) return;
    this.任务名称表 = new Map(列表.flatMap((项: unknown) => {
      const 任务 = 项 as { id?: unknown; 名称?: unknown };
      return typeof 任务?.id === 'string' && typeof 任务?.名称 === 'string' ? [[任务.id, 任务.名称] as [string, string]] : [];
    }));
  };
  private readonly 按键 = (event: KeyboardEvent) => {
    const 层 = this.层;
    if (!层 || 层.classList.contains('hidden')) return;
    if (event.code === 'Escape') {
      event.preventDefault();
      event.stopImmediatePropagation();
      this.隐藏();
      window.dispatchEvent(new CustomEvent('leonida:pause-request', { detail: true }));
      return;
    }
    if (!this.就绪) return;
    const 偏移 = 失败方向偏移(event.code);
    if (偏移) {
      event.preventDefault();
      event.stopImmediatePropagation();
      const 可用 = this.可用按钮();
      const 位置 = 可用.indexOf(this.按钮表[this.选中] as HTMLButtonElement);
      const 下一个 = 可用[环绕索引(位置 < 0 ? 0 : 位置, 偏移, 可用.length)];
      this.选择(this.按钮表.indexOf(下一个));
      return;
    }
    if (意图.是按下(event, '确认')) {
      event.preventDefault();
      event.stopImmediatePropagation();
      this.按钮表[this.选中]?.click();
    }
  };
  private readonly 选项点击 = (event: Event) => {
    const 按钮 = event.currentTarget instanceof HTMLElement ? event.currentTarget : null;
    const 编号 = 按钮?.getAttribute('data-失败选项');
    if (!编号) return;
    this.提交(编号 as 失败选项编号);
  };
  private readonly 死亡点击 = (event: Event) => {
    const 按钮 = event.currentTarget instanceof HTMLElement ? event.currentTarget : null;
    const 编号 = 按钮?.getAttribute('data-死亡选项');
    if (!编号) return;
    this.死亡提交(编号);
  };
  private readonly 复活点击 = () => {
    复活玩家();
  };

  启动(): void {
    if (this.选项容器 && this.按钮表.length === 0) {
      for (const 定义 of 失败选项表) {
        const 按钮 = document.createElement('button');
        按钮.type = 'button';
        按钮.className = 'mission-failed-option';
        按钮.dataset.失败选项 = 定义.编号;
        按钮.textContent = 取文本(定义.文本键);
        按钮.addEventListener('click', this.选项点击);
        this.按钮表.push(按钮);
        this.选项容器.appendChild(按钮);
      }
    }
    for (const 按钮 of [this.死亡重试, this.死亡跳过]) {
      if (!按钮) continue;
      按钮.addEventListener('click', this.死亡点击);
    }
    this.复活按钮?.addEventListener('click', this.复活点击);
    this.刷新死亡选项(null);
    window.addEventListener('leonida:world-event', this.世界事件);
    window.addEventListener('leonida:missions', this.任务更新);
    window.addEventListener('keydown', this.按键, true);
    this.尝试重建();
  }

  停止(): void {
    this.待显示 = null;
    for (const 按钮 of this.按钮表) 按钮.removeEventListener('click', this.选项点击);
    for (const 按钮 of [this.死亡重试, this.死亡跳过]) 按钮?.removeEventListener('click', this.死亡点击);
    this.复活按钮?.removeEventListener('click', this.复活点击);
    window.removeEventListener('leonida:world-event', this.世界事件);
    window.removeEventListener('leonida:missions', this.任务更新);
    window.removeEventListener('keydown', this.按键, true);
    window.clearTimeout(this.冻结计时);
  }

  尝试重建(): void {
    const 状态 = 读覆盖层(会话存储(), Date.now());
    if (!状态) return;
    if (状态.种类 === '死亡') this.死亡显示(状态.详情);
    else this.显示(状态.详情);
  }

  显示(详情: 任务失败详情): void {
    if (!this.层) return;
    this.详情 = 详情;
    this.最近失败 = 详情;
    this.层.classList.remove('hidden');
    this.层.classList.remove('mission-failed-ready');
    this.就绪 = false;
    for (const 按钮 of this.按钮表) {
      按钮.disabled = true;
      按钮.setAttribute('aria-disabled', 'true');
    }
    this.按钮表.forEach((按钮, 序号) => {
      const 定义 = 失败选项表[序号];
      const 显示 = !('需要可跳过' in 定义) || 详情.可跳过 === true;
      按钮.classList.toggle('hidden', !显示);
      按钮.hidden = !显示;
    });
    if (!详情.可跳过 && this.选中 >= this.可用按钮().length) this.选中 = 0;
    if (this.任务节点) this.任务节点.textContent = 详情.任务名 ?? '';
    if (this.原因节点) this.原因节点.textContent = 取文本(失败原因键(详情.原因));
    if (this.进度节点) this.进度节点.textContent = 检查点进度文本(详情);
    写覆盖层(会话存储(), { 种类: '失败', 详情, 时间: Date.now() });
    this.选择(0);
    window.clearTimeout(this.冻结计时);
    this.冻结计时 = window.setTimeout(() => this.解冻(), 失败冻结毫秒);
  }

  死亡显示(详情: 任务失败详情): void {
    if (!this.死亡层) return;
    this.详情 = 详情;
    if (详情.任务id) this.待显示 = 详情;
    this.层?.classList.add('hidden');
    this.层?.classList.remove('mission-failed-ready');
    this.就绪 = false;
    window.clearTimeout(this.冻结计时);
    this.死亡层.classList.remove('hidden');
    if (this.死亡原因节点) this.死亡原因节点.textContent = 详情.原因 === 'police' ? 取文本('战斗.被捕') : '';
    this.刷新死亡选项(详情);
    写覆盖层(会话存储(), { 种类: '死亡', 详情, 时间: Date.now() });
  }

  刷新死亡选项(详情: 任务失败详情 | null): void {
    const 有效 = 详情 ?? this.最近失败 ?? this.详情;
    const 可见 = 可见死亡选项(有效);
    const 有任务 = 可见.includes('重试任务');
    const 可跳过 = 可见.includes('跳过检查点');
    if (this.死亡重试) {
      this.死亡重试.hidden = !有任务;
      this.死亡重试.classList.toggle('hidden', !有任务);
      this.死亡重试.textContent = 取文本('失败.重试检查点');
    }
    if (this.死亡跳过) {
      const 显示 = 有任务 && 可跳过;
      this.死亡跳过.hidden = !显示;
      this.死亡跳过.classList.toggle('hidden', !显示);
      this.死亡跳过.textContent = 取文本('失败.跳过检查点');
    }
  }

  死亡可见(): boolean {
    return Boolean(this.死亡层) && this.死亡层?.classList.contains('hidden') === false;
  }

  隐藏(): void {
    window.clearTimeout(this.冻结计时);
    this.层?.classList.add('hidden');
    this.层?.classList.remove('mission-failed-ready');
    this.就绪 = false;
    清覆盖层(会话存储());
  }

  可见(): boolean {
    return Boolean(this.层) && this.层?.classList.contains('hidden') === false;
  }

  可用按钮(): HTMLButtonElement[] {
    return this.按钮表.filter(按钮 => !按钮.hidden);
  }

  private 清除覆盖层(): void {
    this.最近失败 = null;
    清覆盖层(会话存储());
  }

  private 解冻(): void {
    if (!this.层 || this.层.classList.contains('hidden')) return;
    this.就绪 = true;
    this.层.classList.add('mission-failed-ready');
    for (const 按钮 of this.按钮表) {
      按钮.disabled = false;
      按钮.removeAttribute('aria-disabled');
    }
    this.按钮表[this.选中]?.focus({ preventScroll: true });
  }

  private 选择(索引: number): void {
    this.选中 = 环绕索引(索引, 0, this.按钮表.length);
    if (this.按钮表[this.选中]?.hidden) {
      const 可用 = this.可用按钮();
      const 首个 = 可用[0] ? this.按钮表.indexOf(可用[0]) : 0;
      this.选中 = 首个;
    }
    this.按钮表.forEach((按钮, 序号) => {
      按钮.classList.toggle('active', 序号 === this.选中);
      按钮.setAttribute('aria-selected', String(序号 === this.选中));
    });
    if (this.就绪) this.按钮表[this.选中]?.focus({ preventScroll: true });
  }

  private 提交(编号: 失败选项编号): void {
    const 详情 = this.详情;
    this.隐藏();
    window.dispatchEvent(new CustomEvent('leonida:mission-failure-action', { detail: { 编号, ...详情 } }));
  }

  private 死亡提交(编号: string): void {
    const 详情 = this.详情;
    if (编号 === '复活') {
      this.死亡层?.classList.add('hidden');
      清覆盖层(会话存储());
      复活玩家();
      return;
    }
    this.死亡层?.classList.add('hidden');
    清覆盖层(会话存储());
    this.待显示 = null;
    复活玩家();
    window.dispatchEvent(new CustomEvent('leonida:mission-failure-action', { detail: { 编号, ...详情 } }));
  }
}

export function 复活玩家(): void {
  const 世界 = (globalThis as unknown as { __leonidaWorld?: { 发送动作?: (动作: string, 参数?: Record<string, unknown>) => void } }).__leonidaWorld;
  if (typeof 世界?.发送动作 !== 'function') return;
  try { 世界.发送动作('player:respawn'); } catch (错误) { 记录静默异常('界面', '重生动作发送失败', 错误, { 频控: 1 }); }
}
