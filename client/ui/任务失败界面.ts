import { 取文本 } from '../locales/index.js';

export const 失败选项表 = Object.freeze([
  Object.freeze({ 编号: '重试任务', 文本键: '失败.重试任务' }),
  Object.freeze({ 编号: '跳过检查点', 文本键: '失败.跳过检查点', 需要可跳过: true }),
  Object.freeze({ 编号: '退出任务', 文本键: '失败.退出任务' })
] as const);

export type 失败选项编号 = (typeof 失败选项表)[number]['编号'];

export const 失败冻结毫秒 = 1200;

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
  if (原因 === '死亡') return '失败.原因.死亡';
  if (原因 === '超时') return '失败.原因.超时';
  return '失败.原因.条件';
}

export type 任务失败详情 = { 任务名?: string; 任务id?: string; 原因?: string; 可跳过?: boolean; 失败次数?: number; 检查点?: number; 奖励折扣?: number };

export class 任务失败界面 {
  private readonly 层 = document.getElementById('mission-failed');
  private readonly 任务节点 = document.getElementById('mission-failed-mission');
  private readonly 原因节点 = document.getElementById('mission-failed-reason');
  private readonly 选项容器 = document.getElementById('mission-failed-actions');
  private readonly 按钮表: HTMLButtonElement[] = [];
  private 选中 = 0;
  private 就绪 = false;
  private 详情: 任务失败详情 = {};
  private 任务名称表 = new Map<string, string>();
  private 冻结计时 = 0;
  private 待显示: 任务失败详情 | null = null;
  private readonly 世界事件 = (event: Event) => {
    const 事件 = (event as CustomEvent<{ type?: string; payload?: Record<string, unknown> }>).detail;
    if (事件?.type === 'player:respawned') {
      const 待显示 = this.待显示;
      this.待显示 = null;
      if (待显示) this.显示(待显示);
      return;
    }
    if (事件?.type !== 'mission:failed') return;
    const 任务id = typeof 事件.payload?.missionId === 'string' ? 事件.payload.missionId : '';
    const 原因 = typeof 事件.payload?.reason === 'string' ? 事件.payload.reason : '';
    const 可跳过 = 事件.payload?.可跳过 === true;
    const 失败次数 = typeof 事件.payload?.失败次数 === 'number' ? 事件.payload.失败次数 : 0;
    const 详情 = { 任务id, 任务名: this.任务名称表.get(任务id) ?? '', 原因, 可跳过, 失败次数 };
    if (!document.getElementById('death-screen')?.classList.contains('hidden')) { this.待显示 = 详情; return; }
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
    if (event.code === 'Enter' || event.code === 'NumpadEnter' || event.code === 'Space') {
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
    window.addEventListener('leonida:world-event', this.世界事件);
    window.addEventListener('leonida:missions', this.任务更新);
    window.addEventListener('keydown', this.按键, true);
  }

  停止(): void {
    this.待显示 = null;
    for (const 按钮 of this.按钮表) 按钮.removeEventListener('click', this.选项点击);
    window.removeEventListener('leonida:world-event', this.世界事件);
    window.removeEventListener('leonida:missions', this.任务更新);
    window.removeEventListener('keydown', this.按键, true);
    window.clearTimeout(this.冻结计时);
  }

  显示(详情: 任务失败详情): void {
    if (!this.层) return;
    this.详情 = 详情;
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
    this.选择(0);
    window.clearTimeout(this.冻结计时);
    this.冻结计时 = window.setTimeout(() => this.解冻(), 失败冻结毫秒);
  }

  隐藏(): void {
    window.clearTimeout(this.冻结计时);
    this.层?.classList.add('hidden');
    this.层?.classList.remove('mission-failed-ready');
    this.就绪 = false;
  }

  可见(): boolean {
    return Boolean(this.层) && this.层?.classList.contains('hidden') === false;
  }

  可用按钮(): HTMLButtonElement[] {
    return this.按钮表.filter(按钮 => !按钮.hidden);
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
}
