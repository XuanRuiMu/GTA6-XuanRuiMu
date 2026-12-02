import { 取文本, 当前语言 } from '../locales/index.js';
import { 创建点击节流 } from './设置与引导.js';
import type { 完成度明细, 任务快照项 } from '../gameplay/世界客户端.js';

export const 暂停标签定义 = Object.freeze([
  Object.freeze({ 编号: '地图', 按钮id: 'pause-map', 页面id: 'pause-page-地图', 标题键: '暂停.地图' }),
  Object.freeze({ 编号: '简报', 按钮id: 'pause-brief', 页面id: 'pause-page-简报', 标题键: '暂停.简报' }),
  Object.freeze({ 编号: '统计', 按钮id: 'pause-stats', 页面id: 'pause-page-统计', 标题键: '暂停.统计' }),
  Object.freeze({ 编号: '设置', 按钮id: 'pause-settings', 页面id: 'pause-page-设置', 标题键: '设置' }),
  Object.freeze({ 编号: '游戏', 按钮id: 'pause-game', 页面id: 'pause-page-游戏', 标题键: '暂停.游戏' }),
  Object.freeze({ 编号: '联机', 按钮id: 'pause-online', 页面id: 'pause-page-联机', 标题键: '暂停.联机' })
] as const);

export type 暂停标签编号 = (typeof 暂停标签定义)[number]['编号'];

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

const 状态顺序: Record<string, number> = { active: 0, available: 1, completed: 2, aborted: 3 };

type 世界接口 = {
  任务列表?: () => 任务快照项[];
  完成度?: () => 完成度明细 | null;
  加载好友?: () => Promise<void>;
  停止?: () => void;
  启动?: () => void;
  组队状态?: 'none' | 'invited' | 'formed';
};

type 窗口扩展 = {
  __leonidaWorld?: 世界接口;
  __leonidaLatestPlayers?: unknown[];
  __leonidaSelfCash?: number;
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

function 百分比数值(值: unknown): number {
  return Math.max(0, Math.min(100, Math.round((Number(值) || 0) * 100)));
}

export class 暂停菜单 {
  private 面板: HTMLElement | null = null;
  private readonly 按钮表 = new Map<暂停标签编号, HTMLButtonElement>();
  private readonly 页面表 = new Map<暂停标签编号, HTMLElement>();
  private 当前标签: 暂停标签编号 = '地图';
  private readonly 重启节流 = 创建点击节流(300);
  private readonly 点击标签 = (event: Event) => {
    const 按钮 = event.currentTarget instanceof HTMLElement ? event.currentTarget : null;
    const 编号 = 按钮?.getAttribute('data-暂停标签');
    if (编号) this.选择标签(编号 as 暂停标签编号, false);
  };
  private readonly 按键 = (event: KeyboardEvent) => {
    const 面板 = this.面板;
    if (!面板 || 面板.classList.contains('hidden')) return;
    const 目标 = event.target instanceof Element ? event.target : null;
    if (!目标 || !面板.contains(目标)) return;
    const 标签 = 目标.closest<HTMLElement>('[role="tab"][data-暂停标签]');
    if (event.code === 'Tab') {
      event.stopImmediatePropagation();
      if (!标签) return;
      const 起点 = 标签.getAttribute('data-暂停标签') || this.当前标签;
      this.选择标签(下一个暂停标签(起点, event.shiftKey ? -1 : 1), true);
      event.preventDefault();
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
    this.选择标签(this.当前标签, false);
    this.按钮表.get(this.当前标签)?.focus({ preventScroll: true });
  };
  private readonly 任务更新 = () => {
    if (this.当前标签 === '简报') this.渲染简报();
    if (this.当前标签 === '统计') this.渲染统计();
  };
  private readonly 航点更新 = () => {
    if (this.当前标签 === '地图') this.渲染地图();
  };
  private readonly 手柄导航 = (event: Event) => {
    const 方向 = (event as CustomEvent<{ 方向?: string }>).detail?.方向;
    const 偏移 = 方向 === '左' || 方向 === '上' ? -1 : 方向 === '右' || 方向 === '下' ? 1 : 0;
    if (!偏移) return;
    if (this.面板?.classList.contains('hidden') !== false) return;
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
    for (const 定义 of 暂停标签定义) {
      const 按钮 = document.getElementById(定义.按钮id) as HTMLButtonElement | null;
      const 页面 = document.getElementById(定义.页面id) as HTMLElement | null;
      if (按钮) {
        按钮.addEventListener('click', this.点击标签);
        this.按钮表.set(定义.编号, 按钮);
      }
      if (页面) this.页面表.set(定义.编号, 页面);
    }
    this.绑定按钮();
    this.选择标签('地图', false);
    this.渲染头部();
    window.addEventListener('keydown', this.按键, true);
    window.addEventListener('leonida:pause-shown', this.暂停显示监听 as EventListener);
    window.addEventListener('leonida:missions', this.任务更新);
    window.addEventListener('leonida:waypoint', this.航点更新);
    window.addEventListener('leonida:pause-nav', this.手柄导航 as EventListener);
    window.addEventListener('leonida:pause-confirm', this.手柄确认);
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
  }

  选择标签(编号: 暂停标签编号, 聚焦: boolean): void {
    const 有效 = 暂停标签定义.some(定义 => 定义.编号 === 编号) ? 编号 : '地图';
    this.当前标签 = 有效;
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
    this.填充页面(有效);
    if (聚焦) this.按钮表.get(有效)?.focus({ preventScroll: true });
  }

  private 填充页面(编号: 暂停标签编号): void {
    if (编号 === '地图') { this.渲染地图(); return; }
    if (编号 === '简报') { this.渲染简报(); return; }
    if (编号 === '统计') { this.渲染统计(); return; }
    if (编号 === '联机') {
      this.渲染联机();
      void this.刷新好友();
    }
  }

  private 绑定按钮(): void {
    document.getElementById('pause-open-map')?.addEventListener('click', () => {
      window.dispatchEvent(new CustomEvent('leonida:pause-request', { detail: false }));
      window.dispatchEvent(new Event('leonida:map-request'));
    });
    document.getElementById('pause-open-settings')?.addEventListener('click', () => {
      window.dispatchEvent(new CustomEvent('leonida:settings', { detail: 'settings' }));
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
    if (现金) 现金.textContent = `$${Math.max(0, Math.floor(Number(取窗口().__leonidaSelfCash) || 0)).toLocaleString('en-US')}`;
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

  渲染简报(): void {
    const 容器 = document.getElementById('pause-mission-list');
    if (!容器) return;
    const 列表 = 取世界()?.任务列表?.() ?? [];
    if (!列表.length) { 容器.replaceChildren(建空状态('暂停.简报空', '暂停.简报提示')); return; }
    const 排序 = [...列表].sort((甲, 乙) => (状态顺序[甲.status] ?? 9) - (状态顺序[乙.status] ?? 9)).slice(0, 8);
    容器.replaceChildren(...排序.map(任务 => this.建任务卡片(任务)));
  }

  private 建任务卡片(任务: 任务快照项): HTMLElement {
    const 卡片 = 建元素('article', 'pause-card');
    const 头 = 建元素('div', 'pause-card-head');
    头.append(建元素('strong', '', 取文本(任务.titleKey)));
    const 徽章 = 建元素('span', `pause-card-badge ${任务.status === 'active' ? 'active' : 任务.status === 'completed' ? 'completed' : ''}`.trim(), 取文本(暂停状态键(任务.status)));
    头.append(徽章);
    const 描述 = 建元素('p', '', 取文本(任务.descriptionKey));
    const 总步数 = Math.max(0, 任务.steps.length);
    const 当前步 = Math.max(0, Math.min(总步数, Math.trunc(Number(任务.step) || 0)));
    const 步骤键 = 任务.steps[当前步];
    const 目标 = 建元素('p', 'pause-objective');
    const 进度 = 取文本('任务.目标进度').replace('{当前}', String(当前步)).replace('{总数}', String(总步数));
    目标.textContent = `${取文本('任务.当前目标')}：${步骤键 ? 取文本(`任务.步骤.${步骤键}`) : 进度}`;
    const 底 = 建元素('div', 'pause-card-meta');
    const 章节 = Math.max(0, Math.trunc(Number(任务.章节) || 0));
    const 左 = 建元素('span', '', 章节 > 0 ? `${取文本('任务.章节').replace('{章节}', String(章节))} · ${进度}` : 进度);
    const 右 = 建元素('span', '', 取文本('暂停.奖励').replace('{金额}', Math.max(0, Math.trunc(Number(任务.reward) || 0)).toLocaleString('en-US')));
    底.append(左, 右);
    卡片.append(头, 描述, 目标, 底);
    return 卡片;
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
