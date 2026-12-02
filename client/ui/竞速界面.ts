import { 建全部赛道, type 竞速快照, type 赛道定义, type 竞速成绩档 } from '../../shared/domain/竞速领域.js';
import { 东西道路X, 东西道路Z } from '../../shared/domain/罪恶都市世界.js';
import { 取文本 } from '../locales/index.js';
import { 建元素, 建统计行, 确保玩法样式, 格式化毫秒 } from './玩法样式.js';

export const 小地图边距 = 0.1;

let 赛道缓存: 赛道定义[] | null = null;

export function 全部赛道(): readonly 赛道定义[] {
  赛道缓存 ??= 建全部赛道({ 大道X: 东西道路X, 街道Z: 东西道路Z });
  return 赛道缓存;
}

export function 取赛道(id: unknown): 赛道定义 | null {
  if (typeof id !== 'string') return null;
  return 全部赛道().find(赛道 => 赛道.id === id) ?? null;
}

export type 竞速视图 = { 缩放: number; 偏移X: number; 偏移Y: number };

export type 检查点标记 = { 序号: number; 屏幕X: number; 屏幕Y: number; 状态: '已过' | '当前' | '未到' };

export type 竞速图元 = {
  折线: Array<{ 屏幕X: number; 屏幕Y: number }>;
  起点: { 屏幕X: number; 屏幕Y: number };
  检查点: 检查点标记[];
  幽灵: Array<{ 屏幕X: number; 屏幕Y: number; 玩家id: string }>;
};

export function 赛道投影(赛道: 赛道定义, 画布宽: number, 画布高: number): 竞速视图 {
  let 最小X = Number.POSITIVE_INFINITY;
  let 最大X = Number.NEGATIVE_INFINITY;
  let 最小Z = Number.POSITIVE_INFINITY;
  let 最大Z = Number.NEGATIVE_INFINITY;
  for (const 点 of 赛道.折线) {
    最小X = Math.min(最小X, 点.x);
    最大X = Math.max(最大X, 点.x);
    最小Z = Math.min(最小Z, 点.z);
    最大Z = Math.max(最大Z, 点.z);
  }
  const 宽 = Math.max(1, 最大X - 最小X);
  const 高 = Math.max(1, 最大Z - 最小Z);
  const 可用宽 = Math.max(1, Number.isFinite(画布宽) ? 画布宽 : 1) * (1 - 2 * 小地图边距);
  const 可用高 = Math.max(1, Number.isFinite(画布高) ? 画布高 : 1) * (1 - 2 * 小地图边距);
  const 缩放 = Math.min(可用宽 / 宽, 可用高 / 高);
  return { 缩放, 偏移X: ((Number.isFinite(画布宽) ? 画布宽 : 1) - 宽 * 缩放) / 2 - 最小X * 缩放, 偏移Y: ((Number.isFinite(画布高) ? 画布高 : 1) - 高 * 缩放) / 2 - 最小Z * 缩放 };
}

export function 赛道转屏幕(视图: 竞速视图, x: number, z: number): { 屏幕X: number; 屏幕Y: number } {
  return { 屏幕X: 视图.偏移X + x * 视图.缩放, 屏幕Y: 视图.偏移Y + z * 视图.缩放 };
}

export function 检查点状态(快照: 竞速快照 | null, 检查点总数: number): { 已过: number; 下一个: number; 到终点: boolean; 总数: number } {
  const 总数 = Math.max(0, Math.floor(检查点总数));
  if (!快照) return { 已过: 0, 下一个: 1, 到终点: false, 总数 };
  const 当前 = Math.max(1, Math.floor(快照.检查点));
  if (当前 > 总数) return { 已过: 总数, 下一个: 总数, 到终点: true, 总数 };
  return { 已过: 当前 - 1, 下一个: 当前, 到终点: false, 总数 };
}

export function 竞速图元(赛道: 赛道定义, 快照: 竞速快照 | null, 视图: 竞速视图): 竞速图元 {
  const 折线 = 赛道.折线.map(点 => 赛道转屏幕(视图, 点.x, 点.z));
  const 起点 = 赛道转屏幕(视图, 赛道.起点.x, 赛道.起点.z);
  const 状态 = 检查点状态(快照, 赛道.检查点.length);
  const 检查点 = 赛道.检查点.map(点 => {
    const 位置 = 赛道转屏幕(视图, 点.x, 点.z);
    const 已过 = 点.序号 <= 状态.已过;
    const 当前 = !已过 && 点.序号 === 状态.下一个 && !状态.到终点;
    return { 序号: 点.序号, 屏幕X: 位置.屏幕X, 屏幕Y: 位置.屏幕Y, 状态: (已过 ? '已过' : 当前 ? '当前' : '未到') as 检查点标记['状态'] };
  });
  const 幽灵 = (快照?.幽灵 ?? []).map(项 => {
    const 位置 = 赛道转屏幕(视图, 项.x, 项.z);
    return { 屏幕X: 位置.屏幕X, 屏幕Y: 位置.屏幕Y, 玩家id: 项.玩家id };
  });
  return { 折线, 起点: { 屏幕X: 起点.屏幕X, 屏幕Y: 起点.屏幕Y }, 检查点, 幽灵 };
}

export function 倒计时文本(毫秒: number): string {
  const 值 = Number.isFinite(毫秒) ? Math.max(0, 毫秒) : 0;
  if (值 <= 0) return 取文本('竞速.倒计时.开始');
  return String(Math.ceil(值 / 1000));
}

export function 圈速文本(毫秒: number | null): string {
  if (毫秒 === null || !Number.isFinite(毫秒) || 毫秒 <= 0) return '--:--.---';
  return 格式化毫秒(毫秒);
}

export function 成绩档文本键(档: 竞速成绩档 | null): string {
  if (档 === '金牌') return '竞速.成绩档.金牌';
  if (档 === '银牌') return '竞速.成绩档.银牌';
  if (档 === '铜牌') return '竞速.成绩档.铜牌';
  if (档 === '完赛') return '竞速.成绩档.完赛';
  return '竞速.成绩档.未完成';
}

export function 进度文本(快照: 竞速快照 | null, 检查点总数: number): string {
  if (!快照) return '';
  const 状态 = 检查点状态(快照, 检查点总数);
  if (状态.到终点) return 取文本('竞速.进度.回终点');
  return 取文本('竞速.进度').replace('{下一个}', String(状态.下一个)).replace('{总数}', String(状态.总数));
}

export function 状态提示键(快照: 竞速快照 | null): string {
  if (!快照) return '竞速.提示.等待';
  if (快照.状态 === '倒计时') return 快照.抢跑 ? '竞速.提示.抢跑' : '竞速.提示.倒计时';
  if (快照.状态 === '已结束') return 快照.成绩档 ? 成绩档文本键(快照.成绩档) : '竞速.提示.结束';
  if (快照.违规) return '竞速.提示.违规';
  return '竞速.提示.进行中';
}

export class 竞速界面 {
  private 根: HTMLElement | null = null;
  private 画布: HTMLCanvasElement | null = null;
  private 面板: HTMLElement | null = null;
  private 横幅: HTMLElement | null = null;
  private 赛道: 赛道定义 | null = null;
  private 快照: 竞速快照 | null = null;

  打开(容器: HTMLElement): void {
    确保玩法样式();
    this.关闭();
    const 根 = 建元素('div', 'play-stage');
    const 主区 = 建元素('div', 'play-stage__main');
    const 画布 = document.createElement('canvas');
    画布.className = 'play-stage__canvas';
    画布.width = 900;
    画布.height = 900;
    const 横幅 = 建元素('div', 'play-stage__banner hidden');
    主区.append(画布, 横幅);
    const 侧栏 = 建元素('aside', 'play-stage__side');
    根.append(主区, 侧栏);
    容器.appendChild(根);
    this.根 = 根;
    this.画布 = 画布;
    this.面板 = 侧栏;
    this.横幅 = 横幅;
  }

  关闭(): void {
    this.根?.remove();
    this.根 = null;
    this.画布 = null;
    this.面板 = null;
    this.横幅 = null;
    this.赛道 = null;
    this.快照 = null;
  }

  可见(): boolean {
    return Boolean(this.根);
  }

  更新(快照: 竞速快照 | null): void {
    if (!快照) return;
    this.快照 = 快照;
    if (this.赛道?.id !== 快照.赛道id) this.赛道 = 取赛道(快照.赛道id);
    this.渲染();
  }

  当前赛道(): 赛道定义 | null {
    return this.赛道;
  }

  取画布(): HTMLCanvasElement | null {
    return this.画布;
  }

  渲染(): void {
    this.绘制画布();
    this.绘制面板();
  }

  private 绘制画布(): void {
    const 画布 = this.画布;
    if (!画布) return;
    const 上下文 = 画布.getContext('2d');
    if (!上下文) return;
    上下文.clearRect(0, 0, 画布.width, 画布.height);
    上下文.fillStyle = '#080f14';
    上下文.fillRect(0, 0, 画布.width, 画布.height);
    if (!this.赛道) return;
    const 视图 = 赛道投影(this.赛道, 画布.width, 画布.height);
    const 图元 = 竞速图元(this.赛道, this.快照, 视图);
    上下文.strokeStyle = 'rgba(98, 230, 226, .22)';
    上下文.lineWidth = 26;
    上下文.lineJoin = 'round';
    上下文.beginPath();
    图元.折线.forEach((点, 序号) => (序号 === 0 ? 上下文.moveTo(点.屏幕X, 点.屏幕Y) : 上下文.lineTo(点.屏幕X, 点.屏幕Y)));
    上下文.stroke();
    上下文.strokeStyle = 'rgba(244, 247, 250, .55)';
    上下文.lineWidth = 2;
    上下文.setLineDash([12, 10]);
    上下文.beginPath();
    图元.折线.forEach((点, 序号) => (序号 === 0 ? 上下文.moveTo(点.屏幕X, 点.屏幕Y) : 上下文.lineTo(点.屏幕X, 点.屏幕Y)));
    上下文.stroke();
    上下文.setLineDash([]);
    上下文.fillStyle = 'rgba(255, 255, 255, .9)';
    上下文.fillRect(图元.起点.屏幕X - 8, 图元.起点.屏幕Y - 8, 16, 16);
    for (const 点 of 图元.检查点) {
      上下文.beginPath();
      上下文.arc(点.屏幕X, 点.屏幕Y, 点.状态 === '当前' ? 13 : 9, 0, Math.PI * 2);
      上下文.fillStyle = 点.状态 === '当前' ? 'rgba(255, 200, 87, .95)' : 点.状态 === '已过' ? 'rgba(94, 224, 143, .55)' : 'rgba(244, 247, 250, .18)';
      上下文.fill();
      上下文.fillStyle = 点.状态 === '当前' ? '#17140a' : 'rgba(244, 247, 250, .85)';
      上下文.font = '700 13px "Barlow Condensed", Impact, sans-serif';
      上下文.textAlign = 'center';
      上下文.textBaseline = 'middle';
      上下文.fillText(String(点.序号), 点.屏幕X, 点.屏幕Y + 0.5);
    }
    for (const 点 of 图元.幽灵) {
      上下文.fillStyle = 'rgba(255, 255, 255, .85)';
      上下文.beginPath();
      上下文.arc(点.屏幕X, 点.屏幕Y, 6, 0, Math.PI * 2);
      上下文.fill();
    }
  }

  private 绘制面板(): void {
    const 面板 = this.面板;
    if (!面板) return;
    const 快照 = this.快照;
    面板.replaceChildren();
    const 头 = 建元素('div', 'play-stage__head');
    头.append(建元素('div', 'play-stage__title', 取文本('玩法.竞速')), 建元素('div', 'play-stage__venue', this.赛道 ? this.赛道.名称 : ''));
    面板.appendChild(头);
    if (快照 && this.赛道) {
      const 状态 = 检查点状态(快照, this.赛道.检查点.length);
      面板.appendChild(建统计行(取文本('竞速.圈数'), `${快照.圈} / ${快照.总圈}`));
      面板.appendChild(建统计行(取文本('竞速.检查点'), 进度文本(快照, this.赛道.检查点.length), 状态.到终点 ? 'is-warn' : ''));
      面板.appendChild(建统计行(取文本('竞速.当前圈速'), 圈速文本(快照.当前圈毫秒)));
      面板.appendChild(建统计行(取文本('竞速.上次圈速'), 圈速文本(快照.上次圈毫秒)));
      面板.appendChild(建统计行(取文本('竞速.最佳圈速'), 圈速文本(快照.最佳圈毫秒), 快照.最佳圈毫秒 !== null ? 'is-ok' : ''));
      面板.appendChild(建统计行(取文本('竞速.金牌圈速'), 圈速文本(this.赛道.金牌圈毫秒)));
      if (快照.成绩档) 面板.appendChild(建统计行(取文本('竞速.成绩档'), 取文本(成绩档文本键(快照.成绩档)), 'is-ok'));
      if (快照.幽灵.length) 面板.appendChild(建统计行(取文本('竞速.幽灵'), String(快照.幽灵.length)));
    }
    const 提示 = 建元素('div', 'play-stage__block');
    提示.appendChild(建元素('div', 'play-stage__label', 取文本('竞速.操作')));
    const 列表 = 建元素('div', 'play-stage__hint');
    列表.append(
      建键提示('W A S D', 取文本('竞速.操作.驾驶')),
      建键提示('Q', 取文本('竞速.操作.中止'))
    );
    提示.appendChild(列表);
    面板.appendChild(提示);
    if (this.横幅) {
      const 键 = 状态提示键(快照);
      const 倒计时 = 快照?.状态 === '倒计时';
      this.横幅.textContent = 倒计时 ? 倒计时文本(快照?.倒计时毫秒 ?? 0) : 取文本(键);
      this.横幅.className = 'play-stage__banner';
      if (快照?.抢跑) this.横幅.classList.add('is-bad');
      else if (快照?.状态 === '已结束') this.横幅.classList.add(快照?.成绩档 === '未完成' ? 'is-bad' : 'is-ok');
      else if (快照?.违规) this.横幅.classList.add('is-warn');
      else if (!倒计时 && 快照?.状态 === '进行中') this.横幅.classList.add('hidden');
      else this.横幅.classList.add('is-wait');
    }
  }
}

function 建键提示(键: string, 说明: string): HTMLElement {
  const 行 = 建元素('div', '');
  const 键位 = document.createElement('kbd');
  键位.textContent = 键;
  行.append(键位, document.createTextNode(说明));
  return 行;
}
