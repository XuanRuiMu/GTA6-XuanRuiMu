import { 建球场, 击球距离, type 球洞定义, type 球位类型, type 杆种, type 高尔夫快照 } from '../../shared/domain/高尔夫领域.js';
import { 取文本 } from '../locales/index.js';
import { 建元素, 建统计行, 夹取, 确保玩法样式, 格式化距离 } from './玩法样式.js';

export const 杆种顺序: readonly 杆种[] = Object.freeze(['木杆', '铁杆', '挖起杆', '推杆']);
export const 球洞边距 = 0.06;

export type 高尔夫动作 = { 放置?: (x: number, z: number) => void; 击球?: (角度: number, 力度: number, 杆种: string) => void };

export type 高尔夫视图 = { 缩放: number; 偏移X: number; 偏移Y: number; 最小X: number; 最大X: number; 最小Z: number; 最大Z: number };

export type 高尔夫图元 =
  | { 类型: '区域'; 类别: 球位类型; 点: Array<{ 屏幕X: number; 屏幕Y: number }> }
  | { 类型: '墙体'; 起X: number; 起Y: number; 止X: number; 止Y: number }
  | { 类型: '球'; 屏幕X: number; 屏幕Y: number }
  | { 类型: '洞'; 屏幕X: number; 屏幕Y: number; 半径: number }
  | { 类型: '发球台'; 屏幕X: number; 屏幕Y: number }
  | { 类型: '瞄准'; 起X: number; 起Y: number; 止X: number; 止Y: number };

const 地形色: Readonly<Record<球位类型, string>> = Object.freeze({
  发球台: '#2f6b4a',
  球道: '#2f8f57',
  长草: '#1f5c3c',
  沙坑: '#c9b17c',
  果岭: '#4fc07a',
  水域: '#1b4a6d',
  界外: '#1a1c1f'
});

export function 地形颜色(球位: 球位类型): string {
  return 地形色[球位] ?? '#2f8f57';
}

export function 球洞范围(洞: 球洞定义): { 最小X: number; 最大X: number; 最小Z: number; 最大Z: number; 宽: number; 高: number } {
  let 最小X = Number.POSITIVE_INFINITY;
  let 最大X = Number.NEGATIVE_INFINITY;
  let 最小Z = Number.POSITIVE_INFINITY;
  let 最大Z = Number.NEGATIVE_INFINITY;
  const 收集 = (x: number, z: number): void => {
    if (!Number.isFinite(x) || !Number.isFinite(z)) return;
    最小X = Math.min(最小X, x);
    最大X = Math.max(最大X, x);
    最小Z = Math.min(最小Z, z);
    最大Z = Math.max(最大Z, z);
  };
  收集(洞.发球点.x, 洞.发球点.z);
  收集(洞.洞位.x, 洞.洞位.z);
  for (const 区 of 洞.区域) for (const 点 of 区.点) 收集(点.x, 点.z);
  if (!Number.isFinite(最小X)) return { 最小X: 0, 最大X: 1, 最小Z: 0, 最大Z: 1, 宽: 1, 高: 1 };
  const 宽 = Math.max(1, 最大X - 最小X);
  const 高 = Math.max(1, 最大Z - 最小Z);
  return { 最小X, 最大X, 最小Z, 最大Z, 宽, 高 };
}

export function 球洞投影(洞: 球洞定义, 画布宽: number, 画布高: number): 高尔夫视图 {
  const 范围 = 球洞范围(洞);
  const 宽 = Math.max(1, Number.isFinite(画布宽) ? 画布宽 : 1);
  const 高 = Math.max(1, Number.isFinite(画布高) ? 画布高 : 1);
  const 缩放 = Math.min((宽 * (1 - 2 * 球洞边距)) / 范围.宽, (高 * (1 - 2 * 球洞边距)) / 范围.高);
  return {
    缩放,
    偏移X: (宽 - 范围.宽 * 缩放) / 2 - 范围.最小X * 缩放,
    偏移Y: (高 - 范围.高 * 缩放) / 2 - 范围.最小Z * 缩放,
    最小X: 范围.最小X,
    最大X: 范围.最大X,
    最小Z: 范围.最小Z,
    最大Z: 范围.最大Z
  };
}

export function 球洞转屏幕(视图: 高尔夫视图, x: number, z: number): { 屏幕X: number; 屏幕Y: number } {
  return { 屏幕X: 视图.偏移X + x * 视图.缩放, 屏幕Y: 视图.偏移Y + z * 视图.缩放 };
}

export function 屏幕转球洞(视图: 高尔夫视图, 屏幕X: number, 屏幕Y: number): { x: number; z: number } {
  return { x: (屏幕X - 视图.偏移X) / 视图.缩放, z: (屏幕Y - 视图.偏移Y) / 视图.缩放 };
}

export function 球位文本键(球位: 球位类型): string {
  return `高尔夫.球位.${球位}`;
}

export function 杆种文本(杆: 杆种): string {
  return 取文本(`高尔夫.杆种.${杆}`);
}

export function 杆种序号(杆: 杆种): number {
  const 序号 = 杆种顺序.indexOf(杆);
  return 序号 < 0 ? 0 : 序号;
}

export function 切换杆种(当前: 杆种, 方向: 1 | -1): 杆种 {
  const 序号 = 杆种序号(当前);
  return 杆种顺序[(序号 + 方向 + 杆种顺序.length) % 杆种顺序.length];
}

export function 推荐力度(球位: 球位类型, 杆: 杆种, 距离米: number, 球场id: string): number {
  if (!Number.isFinite(距离米) || 距离米 <= 0) return 0;
  const 球场 = 建球场(球场id);
  const 满力距离 = 击球距离(球位, 杆, 1, 球场.参数);
  if (!Number.isFinite(满力距离) || 满力距离 <= 0) return 1;
  return 夹取(距离米 / 满力距离, 0.02, 1);
}

export function 杆差文本键(杆差: number): string {
  const 值 = Number.isFinite(杆差) ? Math.trunc(杆差) : 0;
  if (值 <= -3) return '高尔夫.杆差.老鹰';
  if (值 === -2) return '高尔夫.杆差.老鹰';
  if (值 === -1) return '高尔夫.杆差.小鸟';
  if (值 === 0) return '高尔夫.杆差.标准杆';
  if (值 === 1) return '高尔夫.杆差.柏忌';
  return '高尔夫.杆差.双柏忌';
}

export function 风文本(风: { x: number; z: number } | null): string {
  if (!风) return 取文本('高尔夫.风.无风');
  const 速 = Math.hypot(风.x, 风.z);
  if (!Number.isFinite(速) || 速 < 0.01) return 取文本('高尔夫.风.无风');
  const 度 = (Math.atan2(风.z, 风.x) * 180) / Math.PI;
  const 方位 = ['东', '东南', '南', '西南', '西', '西北', '北', '东北'][Math.round(((度 + 360) % 360) / 45) % 8];
  return 取文本('高尔夫.风.有风').replace('{方位}', 方位).replace('{速}', 速.toFixed(1));
}

export function 轮次文本(快照: 高尔夫快照 | null): string {
  if (!快照) return '';
  return 快照.轮到 ? 取文本('高尔夫.轮到.我方') : 取文本('高尔夫.轮到.对手');
}

export function 对手文本(快照: 高尔夫快照 | null): string {
  if (!快照 || !快照.对手.length) return 取文本('高尔夫.对手.单人');
  return 快照.对手.map(项 => `${项.玩家id}: ${项.总杆数}`).join(' · ');
}

export function 球洞图元(快照: 高尔夫快照 | null, 洞: 球洞定义, 视图: 高尔夫视图, 角度: number, 力度: number, 显示瞄准: boolean): 高尔夫图元[] {
  const 图元: 高尔夫图元[] = [];
  for (const 区 of 洞.区域) {
    const 点 = 区.点.map(座 => 球洞转屏幕(视图, 座.x, 座.z));
    if (点.length >= 3) 图元.push({ 类型: '区域', 类别: 区.类型, 点 });
  }
  for (const 墙 of 洞.墙体) {
    const 甲 = 球洞转屏幕(视图, 墙.x1, 墙.z1);
    const 乙 = 球洞转屏幕(视图, 墙.x2, 墙.z2);
    图元.push({ 类型: '墙体', 起X: 甲.屏幕X, 起Y: 甲.屏幕Y, 止X: 乙.屏幕X, 止Y: 乙.屏幕Y });
  }
  const 发球 = 球洞转屏幕(视图, 洞.发球点.x, 洞.发球点.z);
  图元.push({ 类型: '发球台', 屏幕X: 发球.屏幕X, 屏幕Y: 发球.屏幕Y });
  const 洞点 = 球洞转屏幕(视图, 洞.洞位.x, 洞.洞位.z);
  图元.push({ 类型: '洞', 屏幕X: 洞点.屏幕X, 屏幕Y: 洞点.屏幕Y, 半径: Math.max(3, 洞.果岭半径 * 视图.缩放 * 0.24) });
  if (!快照) return 图元;
  const 球 = 球洞转屏幕(视图, 快照.球.x, 快照.球.z);
  图元.push({ 类型: '球', 屏幕X: 球.屏幕X, 屏幕Y: 球.屏幕Y });
  if (显示瞄准 && 快照.轮到) {
    const 长度 = 40 * 力度;
    const 止 = 球洞转屏幕(视图, 快照.球.x + Math.cos(角度) * 长度, 快照.球.z + Math.sin(角度) * 长度);
    图元.push({ 类型: '瞄准', 起X: 球.屏幕X, 起Y: 球.屏幕Y, 止X: 止.屏幕X, 止Y: 止.屏幕Y });
  }
  return 图元;
}

export class 高尔夫界面 {
  readonly 动作: 高尔夫动作;
  private 根: HTMLElement | null = null;
  private 画布: HTMLCanvasElement | null = null;
  private 面板: HTMLElement | null = null;
  private 横幅: HTMLElement | null = null;
  private 副横幅: HTMLElement | null = null;
  private 快照: 高尔夫快照 | null = null;
  private 洞: 球洞定义 | null = null;
  private 角度 = 0;
  private 力度 = 0;
  private 蓄力中 = false;
  private 蓄力方向 = 1;
  private 杆: 杆种 = '铁杆';

  constructor(动作: 高尔夫动作 = {}) {
    this.动作 = 动作;
  }

  打开(容器: HTMLElement): void {
    确保玩法样式();
    this.关闭();
    const 根 = 建元素('div', 'play-stage');
    const 主区 = 建元素('div', 'play-stage__main');
    const 画布 = document.createElement('canvas');
    画布.className = 'play-stage__canvas';
    画布.width = 1280;
    画布.height = 720;
    const 横幅 = 建元素('div', 'play-stage__banner hidden');
    const 副横幅 = 建元素('div', 'play-stage__banner is-bad hidden');
    副横幅.style.top = '20%';
    主区.append(画布, 横幅, 副横幅);
    const 侧栏 = 建元素('aside', 'play-stage__side');
    根.append(主区, 侧栏);
    if (容器.id === 'play-stage') 根.id = 'play-stage';
    容器.appendChild(根);
    this.根 = 根;
    this.画布 = 画布;
    this.面板 = 侧栏;
    this.横幅 = 横幅;
    this.副横幅 = 副横幅;
    this.画布.addEventListener('pointermove', 事件 => this.处理指针(事件));
  }

  关闭(): void {
    this.根?.remove();
    this.根 = null;
    this.画布 = null;
    this.面板 = null;
    this.横幅 = null;
    this.副横幅 = null;
    this.快照 = null;
    this.洞 = null;
    this.蓄力中 = false;
  }

  可见(): boolean {
    return Boolean(this.根);
  }

  更新(快照: 高尔夫快照 | null): void {
    if (!快照) return;
    const 换洞 = this.快照?.洞序号 !== 快照.洞序号 || this.快照?.球场id !== 快照.球场id;
    this.快照 = 快照;
    if (换洞 || !this.洞) {
      const 球场 = 建球场(快照.球场id);
      this.洞 = 球场.洞[Math.max(0, Math.min(球场.洞.length - 1, 快照.洞序号 - 1))] ?? null;
      this.力度 = 0;
      this.蓄力中 = false;
      this.杆 = 快照.球位 === '果岭' ? '推杆' : 推荐杆种(快照.球位);
      this.角度 = this.洞 ? Math.atan2(this.洞.洞位.z - 快照.球.z, this.洞.洞位.x - 快照.球.x) : 0;
    }
    this.渲染();
  }

  设杆(杆: 杆种): void {
    this.杆 = 杆;
    this.渲染();
  }

  当前杆(): 杆种 {
    return this.杆;
  }

  调整杆(方向: 1 | -1): void {
    this.杆 = 切换杆种(this.杆, 方向);
    this.渲染();
  }

  调整角度(增量: number): void {
    this.角度 += 增量;
    this.渲染();
  }

  当前角度(): number {
    return this.角度;
  }

  当前力度(): number {
    return this.力度;
  }

  建议力度(): number {
    if (!this.快照 || !this.洞) return 0;
    const 距离 = Math.hypot(this.洞.洞位.x - this.快照.球.x, this.洞.洞位.z - this.快照.球.z);
    return 推荐力度(this.快照.球位, this.杆, 距离, this.快照.球场id);
  }

  开始蓄力(): void {
    if (!this.快照 || !this.快照.轮到 || this.快照.状态 !== '进行中') return;
    if (this.蓄力中) return;
    this.蓄力中 = true;
    this.力度 = 0;
    this.蓄力方向 = 1;
  }

  蓄力推进(毫秒: number): void {
    if (!this.蓄力中) return;
    const 增量 = 夹取(毫秒, 0, 120) / 1600;
    this.力度 += this.蓄力方向 * 增量;
    if (this.力度 >= 1) { this.力度 = 1; this.蓄力方向 = -1; }
    if (this.力度 <= 0) { this.力度 = 0; this.蓄力方向 = 1; }
    this.渲染();
  }

  松开蓄力(): { 角度: number; 力度: number; 杆: string } | null {
    if (!this.蓄力中) return null;
    this.蓄力中 = false;
    const 结果 = { 角度: this.角度, 力度: Math.max(0.04, this.力度), 杆: this.杆 };
    this.力度 = 0;
    this.渲染();
    return 结果;
  }

  是否蓄力中(): boolean {
    return this.蓄力中;
  }

  取画布(): HTMLCanvasElement | null {
    return this.画布;
  }

  处理指针(事件: PointerEvent): void {
    if (!this.画布 || !this.快照 || this.蓄力中) return;
    const 矩形 = this.画布.getBoundingClientRect();
    if (!矩形.width || !矩形.height) return;
    const 视图 = this.视图();
    if (!视图) return;
    const 点 = 屏幕转球洞(视图, (事件.clientX - 矩形.left) * (this.画布.width / 矩形.width), (事件.clientY - 矩形.top) * (this.画布.height / 矩形.height));
    const dx = 点.x - this.快照.球.x;
    const dz = 点.z - this.快照.球.z;
    if (Math.hypot(dx, dz) < 0.2) return;
    this.角度 = Math.atan2(dz, dx);
    this.渲染();
  }

  视图(): 高尔夫视图 | null {
    if (!this.画布 || !this.洞) return null;
    return 球洞投影(this.洞, this.画布.width, this.画布.height);
  }

  渲染(): void {
    this.绘制画布();
    this.绘制面板();
  }

  private 绘制画布(): void {
    const 画布 = this.画布;
    const 视图 = this.视图();
    if (!画布) return;
    const 上下文 = 画布.getContext('2d');
    if (!上下文) return;
    上下文.clearRect(0, 0, 画布.width, 画布.height);
    上下文.fillStyle = '#0a1410';
    上下文.fillRect(0, 0, 画布.width, 画布.height);
    if (!视图 || !this.洞) return;
    const 图元 = 球洞图元(this.快照, this.洞, 视图, this.角度, this.力度, !this.蓄力中);
    for (const 元 of 图元) {
      if (元.类型 !== '区域') continue;
      上下文.beginPath();
      元.点.forEach((点, 序号) => (序号 === 0 ? 上下文.moveTo(点.屏幕X, 点.屏幕Y) : 上下文.lineTo(点.屏幕X, 点.屏幕Y)));
      上下文.closePath();
      上下文.fillStyle = 地形颜色(元.类别);
      上下文.globalAlpha = 元.类别 === '长草' ? 0.55 : 0.9;
      上下文.fill();
      上下文.globalAlpha = 1;
    }
    for (const 元 of 图元) {
      if (元.类型 !== '墙体') continue;
      上下文.strokeStyle = 'rgba(240, 244, 248, .8)';
      上下文.lineWidth = 2;
      上下文.beginPath();
      上下文.moveTo(元.起X, 元.起Y);
      上下文.lineTo(元.止X, 元.止Y);
      上下文.stroke();
    }
    for (const 元 of 图元) {
      if (元.类型 === '洞') {
        上下文.strokeStyle = '#f7f5ef';
        上下文.fillStyle = '#08090b';
        上下文.lineWidth = 2;
        上下文.beginPath();
        上下文.arc(元.屏幕X, 元.屏幕Y, 元.半径, 0, Math.PI * 2);
        上下文.fill();
        上下文.stroke();
        const 旗杆高 = Math.max(28, 元.半径 * 6);
        上下文.strokeStyle = '#e6e2d8';
        上下文.beginPath();
        上下文.moveTo(元.屏幕X, 元.屏幕Y);
        上下文.lineTo(元.屏幕X, 元.屏幕Y - 旗杆高);
        上下文.stroke();
        上下文.fillStyle = '#ff5f57';
        上下文.beginPath();
        上下文.moveTo(元.屏幕X, 元.屏幕Y - 旗杆高);
        上下文.lineTo(元.屏幕X + 18, 元.屏幕Y - 旗杆高 + 7);
        上下文.lineTo(元.屏幕X, 元.屏幕Y - 旗杆高 + 14);
        上下文.closePath();
        上下文.fill();
      } else if (元.类型 === '发球台') {
        上下文.strokeStyle = 'rgba(255, 255, 255, .35)';
        上下文.setLineDash([3, 4]);
        上下文.beginPath();
        上下文.arc(元.屏幕X, 元.屏幕Y, 9, 0, Math.PI * 2);
        上下文.stroke();
        上下文.setLineDash([]);
      }
    }
    for (const 元 of 图元) {
      if (元.类型 === '瞄准') {
        上下文.strokeStyle = 'rgba(255, 255, 255, .85)';
        上下文.setLineDash([8, 6]);
        上下文.lineWidth = 2;
        上下文.beginPath();
        上下文.moveTo(元.起X, 元.起Y);
        上下文.lineTo(元.止X, 元.止Y);
        上下文.stroke();
        上下文.setLineDash([]);
      } else if (元.类型 === '球') {
        上下文.fillStyle = '#ffffff';
        上下文.beginPath();
        上下文.arc(元.屏幕X, 元.屏幕Y, 4.5, 0, Math.PI * 2);
        上下文.fill();
        上下文.strokeStyle = 'rgba(0, 0, 0, .55)';
        上下文.lineWidth = 1;
        上下文.stroke();
      }
    }
  }

  private 绘制面板(): void {
    const 面板 = this.面板;
    if (!面板) return;
    const 快照 = this.快照;
    面板.replaceChildren();
    const 头 = 建元素('div', 'play-stage__head');
    头.append(建元素('div', 'play-stage__title', 取文本('玩法.高尔夫')), 建元素('div', 'play-stage__venue', 快照 ? 快照.球场id : ''));
    面板.appendChild(头);
    if (快照) {
      面板.appendChild(建统计行(取文本('高尔夫.球洞'), `${快照.洞序号} / ${快照.洞数}`));
      面板.appendChild(建统计行(取文本('高尔夫.标准杆'), String(快照.标准杆)));
      面板.appendChild(建统计行(取文本('高尔夫.本洞杆数'), `${快照.本洞杆数} / ${快照.本洞杆数 + 快照.剩余杆数}`, 快照.剩余杆数 <= 1 ? 'is-warn' : ''));
      面板.appendChild(建统计行(取文本('高尔夫.总杆数'), String(快照.总杆数)));
      const 杆差 = 杆差文本键(快照.杆差);
      面板.appendChild(建统计行(取文本('高尔夫.杆差'), 取文本(杆差), 快照.杆差 < 0 ? 'is-ok' : 快照.杆差 > 0 ? 'is-warn' : ''));
      面板.appendChild(建统计行(取文本('高尔夫.球位'), 取文本(球位文本键(快照.球位))));
      面板.appendChild(建统计行(取文本('高尔夫.轮到'), 轮次文本(快照), 快照.轮到 ? 'is-ok' : ''));
      if (this.洞) 面板.appendChild(建统计行(取文本('高尔夫.洞长'), 格式化距离(this.洞.洞长)));
    }
    const 杆块 = 建元素('div', 'play-stage__block');
    杆块.appendChild(建元素('div', 'play-stage__label', 取文本('高尔夫.选择球杆')));
    const 筹码 = 建元素('div', 'play-stage__chips');
    for (const 杆 of 杆种顺序) {
      const 按钮 = document.createElement('button');
      按钮.type = 'button';
      按钮.className = `play-stage__chip${杆 === this.杆 ? ' is-active' : ''}`;
      按钮.textContent = 杆种文本(杆);
      按钮.addEventListener('click', () => this.设杆(杆));
      筹码.appendChild(按钮);
    }
    杆块.appendChild(筹码);
    面板.appendChild(杆块);
    const 力度块 = 建元素('div', 'play-stage__block');
    力度块.appendChild(建元素('div', 'play-stage__label', 取文本('高尔夫.力度')));
    const 计量 = 建元素('div', 'play-stage__meter');
    const 填充 = 建元素('span', 'play-stage__meter-fill');
    填充.style.width = `${Math.round(this.力度 * 100)}%`;
    const 刻度 = 建元素('span', 'play-stage__meter-tick');
    刻度.style.left = `${Math.round(this.建议力度() * 100)}%`;
    刻度.title = 取文本('高尔夫.建议力度');
    计量.append(填充, 刻度);
    力度块.appendChild(计量);
    const 提示 = 建元素('div', 'play-stage__hint');
    提示.append(
      建提示行('A / D', 取文本('高尔夫.操作.瞄准')),
      建提示行('1 - 4', 取文本('高尔夫.操作.换杆')),
      建提示行('SPACE', 取文本('高尔夫.操作.蓄力')),
      建提示行('Q', 取文本('高尔夫.操作.放弃'))
    );
    力度块.appendChild(提示);
    面板.appendChild(力度块);
    const 风块 = 建元素('div', 'play-stage__block');
    风块.appendChild(建元素('div', 'play-stage__label', 取文本('高尔夫.风')));
    风块.appendChild(建元素('div', 'play-stage__hint', 风文本(null)));
    风块.appendChild(建元素('div', 'play-stage__hint', 取文本('高尔夫.风.说明')));
    面板.appendChild(风块);
    if (快照) {
      const 对手块 = 建元素('div', 'play-stage__block');
      对手块.appendChild(建元素('div', 'play-stage__label', 取文本('高尔夫.对手')));
      对手块.appendChild(建元素('div', 'play-stage__hint', 对手文本(快照)));
      面板.appendChild(对手块);
    }
    if (this.横幅) {
      const 结束 = 快照?.状态 === '已结束';
      this.横幅.textContent = 结束 ? 取文本(快照?.胜负 === '我方胜' ? '高尔夫.结果.胜' : 快照?.胜负 === '我方负' ? '高尔夫.结果.负' : '高尔夫.结果.平') : 取文本(快照?.轮到 ? '高尔夫.提示.可击球' : '高尔夫.提示.等待');
      this.横幅.className = 'play-stage__banner';
      if (结束) this.横幅.classList.add(快照?.胜负 === '我方胜' ? 'is-ok' : 快照?.胜负 === '我方负' ? 'is-bad' : '');
      else if (!快照?.轮到) this.横幅.classList.add('is-wait');
      else this.横幅.classList.add('hidden');
    }
    if (this.副横幅) {
      const 入水 = Boolean(快照 && 快照.球位 === '水域');
      this.副横幅.classList.toggle('hidden', !入水);
      if (入水) this.副横幅.textContent = 取文本('高尔夫.提示.入水');
    }
  }

}

export function 推荐杆种(球位: 球位类型): 杆种 {
  if (球位 === '果岭') return '推杆';
  if (球位 === '沙坑' || 球位 === '长草') return '挖起杆';
  return '铁杆';
}

function 建提示行(键: string, 说明: string): HTMLElement {
  const 行 = 建元素('div', '');
  const 键位 = document.createElement('kbd');
  键位.textContent = 键;
  行.append(键位, document.createTextNode(说明));
  return 行;
}
