import { 取文本 } from '../locales/index.js';
import { 建元素, 建统计行, 确保玩法样式, 格式化毫秒 } from './玩法样式.js';
import { 记录静默异常 } from '../../shared/domain/静默异常.js';

export type 街机快照视图 = {
  场地id?: unknown;
  玩家x?: unknown;
  命?: unknown;
  分数?: unknown;
  击落数?: unknown;
  波次?: unknown;
  总波数?: unknown;
  本波剩余?: unknown;
  敌机?: unknown;
  子弹?: unknown;
  阶段?: unknown;
  结果?: unknown;
  无敌?: unknown;
  剩余毫秒?: unknown;
  最高分?: unknown;
};

export type 街机图元 = {
  玩家: { 屏幕X: number; 屏幕Y: number; 半径: number; 无敌: boolean };
  敌机: Array<{ 屏幕X: number; 屏幕Y: number; 半径: number; 精英: boolean }>;
  子弹: Array<{ 屏幕X: number; 屏幕Y: number; 半径: number; 敌弹: boolean }>;
  进度: number;
};

export const 街机场地宽 = 100;
export const 街机场地高 = 150;
export const 街机玩家半径 = 4;
export const 街机敌机半径 = 4;
export const 街机玩家起始y = 12;
export const 街机画布宽 = 640;
export const 街机画布高 = 960;
export const 街机输入间隔毫秒 = 90;

const 数 = (值: unknown, 回退 = 0) => typeof 值 === 'number' && Number.isFinite(值) ? 值 : 回退;
const 文本 = (值: unknown, 回退 = '') => typeof 值 === 'string' ? 值 : 回退;

export function 街机投影(画布宽 = 街机画布宽, 画布高 = 街机画布高): { 缩放: number; 偏移Y: number } {
  const 宽 = Math.max(1, 数(画布宽, 街机画布宽));
  const 高 = Math.max(1, 数(画布高, 街机画布高));
  const 缩放 = Math.min(宽 / 街机场地宽, 高 / 街机场地高);
  return { 缩放, 偏移Y: 高 - 街机场地高 * 缩放 };
}

export function 街机图元(快照: 街机快照视图 | null, 缩放: number, 偏移Y: number): 街机图元 {
  const 玩家x = 数(快照?.玩家x, 街机场地宽 / 2);
  const 敌机原始 = Array.isArray(快照?.敌机) ? 快照.敌机 : [];
  const 子弹原始 = Array.isArray(快照?.子弹) ? 快照.子弹 : [];
  return {
    玩家: { 屏幕X: 玩家x * 缩放, 屏幕Y: 偏移Y + (街机场地高 - 街机玩家起始y) * 缩放, 半径: 街机玩家半径 * 缩放, 无敌: 快照?.无敌 === true },
    敌机: 敌机原始.map(项 => {
      const 记录 = 项 && typeof 项 === 'object' ? 项 as Record<string, unknown> : {};
      return { 屏幕X: 数(记录.x) * 缩放, 屏幕Y: 偏移Y + (街机场地高 - 数(记录.y)) * 缩放, 半径: 街机敌机半径 * 缩放, 精英: 记录.类型 === '精英' };
    }),
    子弹: 子弹原始.map(项 => {
      const 记录 = 项 && typeof 项 === 'object' ? 项 as Record<string, unknown> : {};
      return { 屏幕X: 数(记录.x) * 缩放, 屏幕Y: 偏移Y + (街机场地高 - 数(记录.y)) * 缩放, 半径: (记录.敌弹 === true ? 3.4 : 2.6) * 缩放, 敌弹: 记录.敌弹 === true };
    }),
    进度: Math.max(0, Math.min(1, 数(快照?.剩余毫秒) / (5 * 60 * 1000)))
  };
}

export type 电子游戏界面动作 = { 输入?: (移动: number, 开火: boolean) => void; 结算?: () => void; 放弃?: () => void };

export class 电子游戏界面 {
  private 根: HTMLElement | null = null;
  private 画布: HTMLCanvasElement | null = null;
  private 面板: HTMLElement | null = null;
  private 横幅: HTMLElement | null = null;
  private 动作: 电子游戏界面动作 = {};
  private 快照: 街机快照视图 | null = null;
  private 左 = false;
  private 右 = false;
  private 开火 = false;
  private 输入定时器 = 0;

  打开(容器: HTMLElement, 动作: 电子游戏界面动作 = {}): void {
    确保玩法样式();
    this.关闭();
    this.动作 = 动作;
    const 根 = 建元素('div', 'play-stage');
    根.id = 'play-stage';
    const 主区 = 建元素('div', 'play-stage__main');
    const 画布 = document.createElement('canvas');
    画布.className = 'play-stage__canvas';
    画布.width = 街机画布宽;
    画布.height = 街机画布高;
    const 横幅 = 建元素('div', 'play-stage__banner hidden');
    主区.append(画布, 横幅);
    const 侧栏 = 建元素('aside', 'play-stage__side');
    根.append(主区, 侧栏);
    容器.appendChild(根);
    this.根 = 根;
    this.画布 = 画布;
    this.面板 = 侧栏;
    this.横幅 = 横幅;
    画布.addEventListener('pointerdown', 事件 => this.处理指针按下(事件));
    for (const 类型 of ['pointerup', 'pointercancel', 'pointerleave']) 画布.addEventListener(类型, () => this.处理指针松开());
    this.输入定时器 = window.setInterval(() => this.发送输入(), 街机输入间隔毫秒);
     this.绘制面板();
  }

  关闭(): void {
    window.clearInterval(this.输入定时器);
    this.输入定时器 = 0;
    this.根?.remove();
    this.根 = null;
    this.画布 = null;
    this.面板 = null;
    this.横幅 = null;
    this.快照 = null;
    this.左 = false;
    this.右 = false;
    this.开火 = false;
  }

  可见(): boolean {
    return Boolean(this.根);
  }

  更新(快照: 街机快照视图 | null): void {
    if (!快照) return;
    this.快照 = 快照;
    if (this.快照.阶段 === '结束') {
      this.左 = false;
      this.右 = false;
      this.开火 = false;
    }
    this.绘制();
    this.绘制面板();
  }

  按键按下(键: string, 左键们: readonly string[], 右键们: readonly string[], 开火键们: readonly string[]): boolean {
    if (左键们.includes(键)) { this.左 = true; return true; }
    if (右键们.includes(键)) { this.右 = true; return true; }
    if (开火键们.includes(键)) { this.开火 = true; return true; }
    return false;
  }

  按键松开(键: string, 左键们: readonly string[], 右键们: readonly string[], 开火键们: readonly string[]): boolean {
    if (左键们.includes(键)) { this.左 = false; return true; }
    if (右键们.includes(键)) { this.右 = false; return true; }
    if (开火键们.includes(键)) { this.开火 = false; return true; }
    return false;
  }

  当前移动(): number {
    return (this.右 ? 1 : 0) - (this.左 ? 1 : 0);
  }

  发送输入(): void {
    if (!this.可见() || this.快照?.阶段 === '结束') return;
    this.动作.输入?.(this.当前移动(), this.开火);
  }

  private 处理指针按下(事件: PointerEvent): void {
    const 目标 = this.画布;
    if (!目标) return;
    const 边界 = 目标.getBoundingClientRect();
    const 相对 = (事件.clientX - 边界.left) / Math.max(1, 边界.width);
    this.左 = 相对 < 0.45;
    this.右 = 相对 > 0.55;
    try { 目标.setPointerCapture(事件.pointerId); } catch (错误) { 记录静默异常('界面', '指针捕获失败', 错误, { 频控: 300 }); }
  }

  private 处理指针松开(): void {
    this.左 = false;
    this.右 = false;
  }

  private 绘制(): void {
    const 画布 = this.画布;
    if (!画布) return;
    const 上下文 = 画布.getContext('2d');
    if (!上下文) return;
    const { 缩放, 偏移Y } = 街机投影(画布.width, 画布.height);
    const 图元 = 街机图元(this.快照, 缩放, 偏移Y);
    上下文.fillStyle = '#070b10';
    上下文.fillRect(0, 0, 画布.width, 画布.height);
    上下文.strokeStyle = 'rgba(98, 230, 226, .16)';
    上下文.lineWidth = 2;
    for (let 列 = 0; 列 <= 街机场地宽; 列 += 20) {
      const x = 列 * 缩放;
      上下文.beginPath();
      上下文.moveTo(x, 偏移Y);
      上下文.lineTo(x, 画布.height);
      上下文.stroke();
    }
    const 扫线 = (画布.height - 偏移Y) * (1 - 图元.进度);
    上下文.strokeStyle = 'rgba(255, 200, 87, .18)';
    上下文.beginPath();
    上下文.moveTo(0, 偏移Y + 扫线);
    上下文.lineTo(画布.width, 偏移Y + 扫线);
    上下文.stroke();
    for (const 弹 of 图元.子弹) {
      上下文.fillStyle = 弹.敌弹 ? 'rgba(255, 122, 96, .95)' : 'rgba(158, 240, 255, .95)';
      上下文.beginPath();
      上下文.arc(弹.屏幕X, 弹.屏幕Y, 弹.半径, 0, Math.PI * 2);
      上下文.fill();
    }
    for (const 机 of 图元.敌机) {
      上下文.fillStyle = 机.精英 ? 'rgba(255, 200, 87, .92)' : 'rgba(226, 96, 122, .9)';
      上下文.beginPath();
      上下文.moveTo(机.屏幕X, 机.屏幕Y + 机.半径);
      上下文.lineTo(机.屏幕X - 机.半径, 机.屏幕Y - 机.半径);
      上下文.lineTo(机.屏幕X + 机.半径, 机.屏幕Y - 机.半径);
      上下文.closePath();
      上下文.fill();
    }
    const 玩家 = 图元.玩家;
    上下文.fillStyle = 玩家.无敌 ? 'rgba(158, 240, 255, .35)' : 'rgba(244, 247, 250, .95)';
    上下文.beginPath();
    上下文.moveTo(玩家.屏幕X, 玩家.屏幕Y - 玩家.半径 * 1.4);
    上下文.lineTo(玩家.屏幕X - 玩家.半径, 玩家.屏幕Y + 玩家.半径);
    上下文.lineTo(玩家.屏幕X + 玩家.半径, 玩家.屏幕Y + 玩家.半径);
    上下文.closePath();
    上下文.fill();
  }

  private 绘制面板(): void {
    const 面板 = this.面板;
    if (!面板) return;
    const 快照 = this.快照;
    面板.replaceChildren();
    const 头 = 建元素('div', 'play-stage__head');
    头.append(建元素('div', 'play-stage__title', 取文本('玩法.电子游戏')));
    const 场地名 = 文本(快照?.场地id);
    if (场地名) 头.append(建元素('div', 'play-stage__venue', 场地名));
    面板.appendChild(头);
    if (快照) {
      面板.appendChild(建统计行(取文本('玩法状态.街机.分数'), String(Math.max(0, Math.floor(数(快照.分数)))), 'is-ok'));
      面板.appendChild(建统计行(取文本('玩法状态.街机.击落'), String(Math.max(0, Math.floor(数(快照.击落数))))));
      面板.appendChild(建统计行(取文本('玩法状态.街机.波次'), 取文本('玩法状态.街机.波次值').replace('{n}', String(Math.max(0, Math.floor(数(快照.波次, 1))))).replace('{总数}', String(Math.max(1, Math.floor(数(快照.总波数, 3)))))));
      面板.appendChild(建统计行(取文本('玩法状态.街机.命'), String(Math.max(0, Math.floor(数(快照.命))))));
      const 剩余 = 数(快照.剩余毫秒);
      if (剩余 > 0) 面板.appendChild(建统计行(取文本('玩法状态.街机.限时'), 格式化毫秒(剩余)));
      if (typeof 快照.最高分 === 'number' && 快照.最高分 > 0) 面板.appendChild(建统计行(取文本('玩法状态.街机.最高分'), String(Math.floor(快照.最高分))));
    }
    const 提示 = 建元素('div', 'play-stage__block');
    提示.appendChild(建元素('div', 'play-stage__label', 取文本('玩法状态.街机.操作')));
    const 列表 = 建元素('div', 'play-stage__hint');
    列表.append(键提示('A D / ← →', 取文本('玩法状态.街机.操作.移动')), 键提示('SPACE', 取文本('玩法状态.街机.操作.开火')), 键提示('F', 取文本('玩法状态.街机.操作.结算')), 键提示('Q', 取文本('玩法状态.街机.操作.放弃')));
    提示.appendChild(列表);
    面板.appendChild(提示);
    if (this.横幅) {
      const 阶段 = 文本(快照?.阶段, '进行中');
      const 结果 = 文本(快照?.结果);
      this.横幅.textContent = 阶段 === '结束'
        ? 取文本(结果 === '通关' ? '玩法状态.街机.通关' : 结果 === '超时' ? '玩法状态.街机.超时' : '玩法状态.街机.失败')
        : 取文本('玩法状态.街机.进行中');
      this.横幅.className = 'play-stage__banner';
      if (阶段 === '结束') this.横幅.classList.add(结果 === '通关' ? 'is-ok' : 'is-bad');
      else this.横幅.classList.add('hidden');
    }
  }
}

function 键提示(键: string, 说明: string): HTMLElement {
  const 行 = 建元素('div', '');
  const 键位 = document.createElement('kbd');
  键位.textContent = 键;
  行.append(键位, document.createTextNode(说明));
  return 行;
}
