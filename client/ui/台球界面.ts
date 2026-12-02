import { 台球桌参数, 台球袋口表, 球组, type 台球快照, type 台球花色 } from '../../shared/domain/台球领域.js';
import { 取文本 } from '../locales/index.js';
import { 建元素, 建统计行, 夹取, 确保玩法样式 } from './玩法样式.js';

export const 球桌长 = 台球桌参数.长;
export const 球桌宽 = 台球桌参数.宽;
export const 开球线 = -台球桌参数.长 / 4;
export const 球桌边距 = 0.08;

export type 台球视图 = { 缩放: number; 偏移X: number; 偏移Y: number; 宽: number; 高: number };

export type 台球动作 = { 放置?: (x: number, z: number) => void; 击球?: (角度: number, 力度: number) => void };

export type 台球图元 =
  | { 类型: '球'; 屏幕X: number; 屏幕Y: number; 半径: number; 号: number; 填充: string; 条纹: boolean }
  | { 类型: '袋口'; 屏幕X: number; 屏幕Y: number; 半径: number }
  | { 类型: '瞄准'; 起X: number; 起Y: number; 止X: number; 止Y: number }
  | { 类型: '反弹'; 起X: number; 起Y: number; 止X: number; 止Y: number }
  | { 类型: '开球线'; 起X: number; 起Y: number; 止X: number; 止Y: number }
  | { 类型: '厨房'; 屏幕X: number; 屏幕Y: number; 宽: number; 高: number };

const 球色表: Readonly<Record<number, string>> = Object.freeze({
  1: '#f2c744',
  2: '#2a6fd6',
  3: '#d2362f',
  4: '#7b3fa0',
  5: '#e07b1b',
  6: '#1f7a4a',
  7: '#7d2b2b',
  8: '#14161a',
  9: '#f2c744',
  10: '#2a6fd6',
  11: '#d2362f',
  12: '#7b3fa0',
  13: '#e07b1b',
  14: '#1f7a4a',
  15: '#7d2b2b'
});

export function 球桌投影(画布宽: number, 画布高: number): 台球视图 {
  const 宽 = Math.max(1, Number.isFinite(画布宽) ? 画布宽 : 1);
  const 高 = Math.max(1, Number.isFinite(画布高) ? 画布高 : 1);
  const 可用宽 = 宽 * (1 - 2 * 球桌边距);
  const 可用高 = 高 * (1 - 2 * 球桌边距);
  const 缩放 = Math.min(可用宽 / 球桌长, 可用高 / 球桌宽);
  return { 缩放, 偏移X: 宽 / 2, 偏移Y: 高 / 2, 宽, 高 };
}

export function 台面转屏幕(视图: 台球视图, x: number, z: number): { 屏幕X: number; 屏幕Y: number } {
  return { 屏幕X: 视图.偏移X + x * 视图.缩放, 屏幕Y: 视图.偏移Y + z * 视图.缩放 };
}

export function 屏幕转台面(视图: 台球视图, 屏幕X: number, 屏幕Y: number): { x: number; z: number } {
  return { x: (屏幕X - 视图.偏移X) / 视图.缩放, z: (屏幕Y - 视图.偏移Y) / 视图.缩放 };
}

export function 球外观(号: number): { 填充: string; 条纹: boolean } {
  if (号 === 0) return { 填充: '#f7f5ef', 条纹: false };
  return { 填充: 球色表[号] ?? '#6d7078', 条纹: 号 >= 9 && 号 <= 15 };
}

export function 厨房区内(x: number, z: number): boolean {
  if (!Number.isFinite(x) || !Number.isFinite(z)) return false;
  if (x > 开球线) return false;
  return Math.abs(x) <= 球桌长 / 2 && Math.abs(z) <= 球桌宽 / 2;
}

export function 台面内(x: number, z: number): boolean {
  if (!Number.isFinite(x) || !Number.isFinite(z)) return false;
  return Math.abs(x) <= 球桌长 / 2 && Math.abs(z) <= 球桌宽 / 2;
}

export function 需要放置白球(快照: 台球快照 | null): boolean {
  if (!快照) return false;
  if (快照.胜负 !== null) return false;
  return 快照.自由球 || !快照.球.some(球 => 球.号 === 0);
}

export function 瞄准向量(角度: number, 力度: number): { x: number; z: number; 长度: number } {
  const 有效角度 = Number.isFinite(角度) ? 角度 : 0;
  const 有效力度 = 夹取(力度, 0, 1);
  const 长度 = (球桌长 / 2) * 有效力度;
  return { x: Math.cos(有效角度), z: Math.sin(有效角度), 长度 };
}

export function 反射终点(起X: number, 起Z: number, 方向X: number, 方向Z: number, 长度: number): { x: number; z: number } {
  let x = 起X;
  let z = 起Z;
  let 余量 = 长度;
  let vx = 方向X;
  let vz = 方向Z;
  const 半长 = 球桌长 / 2 - 台球桌参数.球半径;
  const 半宽 = 球桌宽 / 2 - 台球桌参数.球半径;
  while (余量 > 0.0001) {
    const 到X = vx > 0 ? (半长 - x) / vx : vx < 0 ? (-半长 - x) / vx : Number.POSITIVE_INFINITY;
    const 到Z = vz > 0 ? (半宽 - z) / vz : vz < 0 ? (-半宽 - z) / vz : Number.POSITIVE_INFINITY;
    const 步长 = Math.min(余量, 到X, 到Z);
    x += vx * 步长;
    z += vz * 步长;
    余量 -= 步长;
    if (步长 >= 到X - 1e-9) vx = -vx;
    else if (步长 >= 到Z - 1e-9) vz = -vz;
    else break;
  }
  return { x, z };
}

export function 花色文本(花色: 台球花色): string {
  if (花色 === '全色') return 取文本('台球.花色.全色');
  if (花色 === '花色') return 取文本('台球.花色.花色');
  return 取文本('台球.花色.开放');
}

export function 轮次文本(快照: 台球快照 | null): string {
  if (!快照) return '';
  return 快照.当前手 === '我' ? 取文本('台球.轮次.我方') : 取文本('台球.轮次.对手');
}

export function 击球提示键(快照: 台球快照 | null): string {
  if (!快照) return '台球.提示.等待';
  if (快照.胜负 !== null) return 快照.胜负 === '我方胜' ? '台球.结果.胜' : '台球.结果.负';
  if (需要放置白球(快照)) return 快照.开球 && 快照.击球序号 === 0 ? '台球.提示.开球放置' : '台球.提示.自由球';
  if (快照.当前手 === '对手') return '台球.提示.对手回合';
  return 快照.可击球 ? '台球.提示.可击球' : '台球.提示.冷却';
}

export function 目标球文本(快照: 台球快照 | null): string {
  if (!快照) return '';
  if (快照.我方花色 === '开放') return 取文本('台球.目标.开放');
  if (快照.我方花色 === '全色') {
    const 剩余 = 快照.球.filter(球 => 球.号 >= 1 && 球.号 <= 7).length;
    return 剩余 === 0 ? 取文本('台球.目标.八号') : 取文本('台球.目标.全色').replace('{剩余}', String(剩余));
  }
  const 剩余 = 快照.球.filter(球 => 球.号 >= 9 && 球.号 <= 15).length;
  return 剩余 === 0 ? 取文本('台球.目标.八号') : 取文本('台球.目标.花色').replace('{剩余}', String(剩余));
}

export function 犯规汇总(快照: 台球快照 | null): { 我方: number; 对手: number; 差: number } {
  if (!快照) return { 我方: 0, 对手: 0, 差: 0 };
  const 我方 = Math.max(0, Math.floor(快照.我方犯规));
  const 对手 = Math.max(0, Math.floor(快照.对手犯规));
  return { 我方, 对手, 差: 我方 - 对手 };
}

export function 台球图元(快照: 台球快照 | null, 视图: 台球视图, 角度: number, 力度: number, 显示瞄准: boolean): 台球图元[] {
  const 图元: 台球图元[] = [];
  const 右下 = 台面转屏幕(视图, 球桌长 / 2, 球桌宽 / 2);
  const 厨房角 = 台面转屏幕(视图, -球桌长 / 2, -球桌宽 / 2);
  const 厨房线 = 台面转屏幕(视图, 开球线, 0);
  图元.push({ 类型: '厨房', 屏幕X: 厨房角.屏幕X, 屏幕Y: 厨房角.屏幕Y, 宽: Math.max(0, 厨房线.屏幕X - 厨房角.屏幕X), 高: Math.max(0, 右下.屏幕Y - 厨房角.屏幕Y) });
  const 线顶 = 台面转屏幕(视图, 开球线, -球桌宽 / 2);
  const 线底 = 台面转屏幕(视图, 开球线, 球桌宽 / 2);
  图元.push({ 类型: '开球线', 起X: 线顶.屏幕X, 起Y: 线顶.屏幕Y, 止X: 线底.屏幕X, 止Y: 线底.屏幕Y });
  for (const 袋 of 台球袋口表) {
    const 点 = 台面转屏幕(视图, 袋.x, 袋.z);
    图元.push({ 类型: '袋口', 屏幕X: 点.屏幕X, 屏幕Y: 点.屏幕Y, 半径: Math.max(4, 袋.判定 * 视图.缩放 * 0.92) });
  }
  if (!快照) return 图元;
  for (const 球 of 快照.球) {
    if (!Number.isFinite(球.x) || !Number.isFinite(球.z)) continue;
    const 点 = 台面转屏幕(视图, 球.x, 球.z);
    const 外观 = 球外观(球.号);
    图元.push({ 类型: '球', 屏幕X: 点.屏幕X, 屏幕Y: 点.屏幕Y, 半径: Math.max(3, 台球桌参数.球半径 * 视图.缩放), 号: 球.号, 填充: 外观.填充, 条纹: 外观.条纹 });
  }
  const 白球 = 快照.球.find(球 => 球.号 === 0);
  if (显示瞄准 && 白球) {
    const 方向 = 瞄准向量(角度, 力度);
    const 终点 = 反射终点(白球.x, 白球.z, 方向.x, 方向.z, Math.max(0.05, 方向.长度));
    const 起 = 台面转屏幕(视图, 白球.x, 白球.z);
    const 止 = 台面转屏幕(视图, 终点.x, 终点.z);
    图元.push({ 类型: '瞄准', 起X: 起.屏幕X, 起Y: 起.屏幕Y, 止X: 止.屏幕X, 止Y: 止.屏幕Y });
  }
  return 图元;
}

export class 台球界面 {
  readonly 动作: 台球动作;

  constructor(动作: 台球动作 = {}) {
    this.动作 = 动作;
  }

  private 根: HTMLElement | null = null;
  private 画布: HTMLCanvasElement | null = null;
  private 面板: HTMLElement | null = null;
  private 横幅: HTMLElement | null = null;
  private 副横幅: HTMLElement | null = null;
  private 提示区: HTMLElement | null = null;
  private 快照: 台球快照 | null = null;
  private 角度 = 0;
  private 力度 = 0;
  private 蓄力中 = false;
  private 蓄力方向 = 1;
  private 放置模式 = false;
  private 预览白球: { x: number; z: number } | null = null;

  打开(容器: HTMLElement): void {
    确保玩法样式();
    this.关闭();
    const 根 = 建元素('div', 'play-stage');
    根.id = 'play-stage';
    const 主区 = 建元素('div', 'play-stage__main');
    const 画布 = document.createElement('canvas');
    画布.className = 'play-stage__canvas';
    画布.width = 1280;
    画布.height = 720;
    const 横幅 = 建元素('div', 'play-stage__banner hidden');
    const 副横幅 = 建元素('div', 'play-stage__banner is-wait hidden');
    副横幅.style.top = '18%';
    主区.append(画布, 横幅, 副横幅);
    const 侧栏 = 建元素('aside', 'play-stage__side');
    根.append(主区, 侧栏);
    容器.appendChild(根);
    this.根 = 根;
    this.画布 = 画布;
    this.面板 = 侧栏;
    this.横幅 = 横幅;
    this.副横幅 = 副横幅;
    this.画布.addEventListener('pointermove', 事件 => this.处理指针(事件));
    this.画布.addEventListener('pointerdown', () => this.处理点击());
  }

  关闭(): void {
    this.根?.remove();
    this.根 = null;
    this.画布 = null;
    this.面板 = null;
    this.横幅 = null;
    this.副横幅 = null;
    this.提示区 = null;
    this.快照 = null;
    this.蓄力中 = false;
  }

  可见(): boolean {
    return Boolean(this.根);
  }

  更新(快照: 台球快照 | null): void {
    if (!快照) return;
    const 之前放置 = this.放置模式;
    this.快照 = 快照;
    this.放置模式 = 需要放置白球(快照);
    if (之前放置 && !this.放置模式) this.力度 = 0;
    this.渲染();
  }

  开始蓄力(): void {
    if (!this.快照 || this.放置模式 || this.快照.当前手 !== '我' || !this.快照.可击球) return;
    if (this.蓄力中) return;
    this.蓄力中 = true;
    this.力度 = 0;
    this.蓄力方向 = 1;
  }

  蓄力推进(毫秒: number): void {
    if (!this.蓄力中) return;
    const 增量 = 夹取(毫秒, 0, 120) / 1400;
    this.力度 += this.蓄力方向 * 增量;
    if (this.力度 >= 1) { this.力度 = 1; this.蓄力方向 = -1; }
    if (this.力度 <= 0) { this.力度 = 0; this.蓄力方向 = 1; }
    this.渲染();
  }

  松开蓄力(): { 角度: number; 力度: number } | null {
    if (!this.蓄力中) return null;
    this.蓄力中 = false;
    const 结果 = { 角度: this.角度, 力度: Math.max(0.06, this.力度) };
    this.力度 = 0;
    this.渲染();
    return 结果;
  }

  调整角度(增量: number): void {
    this.角度 += 增量;
    while (this.角度 > Math.PI) this.角度 -= Math.PI * 2;
    while (this.角度 < -Math.PI) this.角度 += Math.PI * 2;
    this.渲染();
  }

  当前角度(): number {
    return this.角度;
  }

  当前力度(): number {
    return this.力度;
  }

  是否放置模式(): boolean {
    return this.放置模式;
  }

  是否蓄力中(): boolean {
    return this.蓄力中;
  }

  取画布(): HTMLCanvasElement | null {
    return this.画布;
  }

  视图(): 台球视图 | null {
    if (!this.画布) return null;
    return 球桌投影(this.画布.width, this.画布.height);
  }

  处理指针(事件: PointerEvent): void {
    if (!this.画布 || this.蓄力中) return;
    const 矩形 = this.画布.getBoundingClientRect();
    if (!矩形.width || !矩形.height) return;
    const 比例X = this.画布.width / 矩形.width;
    const 比例Y = this.画布.height / 矩形.height;
    const 视图 = 球桌投影(this.画布.width, this.画布.height);
    const 点 = 屏幕转台面(视图, (事件.clientX - 矩形.left) * 比例X, (事件.clientY - 矩形.top) * 比例Y);
    if (this.放置模式) {
      this.预览白球 = { x: 点.x, z: 点.z };
      this.渲染();
      return;
    }
    const 白球 = this.快照?.球.find(球 => 球.号 === 0);
    if (!白球) return;
    const dx = 点.x - 白球.x;
    const dz = 点.z - 白球.z;
    if (Math.hypot(dx, dz) < 0.02) return;
    this.角度 = Math.atan2(dz, dx);
    this.渲染();
  }

  处理点击(): void {
    if (!this.放置模式) return;
    const 位置 = this.预览白球 ?? this.默认放置点();
    if (!位置) return;
    this.预览白球 = null;
    this.动作.放置?.(位置.x, 位置.z);
  }

  默认放置点(): { x: number; z: number } | null {
    const 白球 = this.快照?.球.find(球 => 球.号 === 0);
    if (白球) return { x: 白球.x, z: 白球.z };
    if (this.快照?.开球) return { x: 开球线 - 0.25, z: 0 };
    return null;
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
    const { width: 宽, height: 高 } = 画布;
    上下文.clearRect(0, 0, 宽, 高);
    const 视图 = 球桌投影(宽, 高);
    const 左上 = 台面转屏幕(视图, -球桌长 / 2, -球桌宽 / 2);
    const 右下 = 台面转屏幕(视图, 球桌长 / 2, 球桌宽 / 2);
    const 木边 = 上下文.createLinearGradient(左上.屏幕X, 左上.屏幕Y, 右下.屏幕X, 右下.屏幕Y);
    木边.addColorStop(0, '#2b1d15');
    木边.addColorStop(0.5, '#3d2a1d');
    木边.addColorStop(1, '#241812');
    上下文.fillStyle = 木边;
    上下文.fillRect(左上.屏幕X - 26, 左上.屏幕Y - 26, 右下.屏幕X - 左上.屏幕X + 52, 右下.屏幕Y - 左上.屏幕Y + 52);
    const 台面 = 上下文.createRadialGradient(宽 / 2, 高 / 2, 40, 宽 / 2, 高 / 2, Math.max(宽, 高) * 0.7);
    台面.addColorStop(0, '#12604a');
    台面.addColorStop(1, '#0a3b2e');
    上下文.fillStyle = 台面;
    上下文.fillRect(左上.屏幕X, 左上.屏幕Y, 右下.屏幕X - 左上.屏幕X, 右下.屏幕Y - 左上.屏幕Y);
    const 图元 = 台球图元(this.快照, 视图, this.角度, this.力度, !this.放置模式);
    for (const 元 of 图元) {
      if (元.类型 === '厨房') {
        上下文.fillStyle = 'rgba(255, 255, 255, .035)';
        上下文.fillRect(元.屏幕X, 元.屏幕Y, 元.宽, 元.高);
      } else if (元.类型 === '开球线') {
        上下文.strokeStyle = 'rgba(255, 255, 255, .28)';
        上下文.setLineDash([6, 6]);
        上下文.beginPath();
        上下文.moveTo(元.起X, 元.起Y);
        上下文.lineTo(元.止X, 元.止Y);
        上下文.stroke();
        上下文.setLineDash([]);
      } else if (元.类型 === '袋口') {
        上下文.fillStyle = '#050607';
        上下文.beginPath();
        上下文.arc(元.屏幕X, 元.屏幕Y, 元.半径, 0, Math.PI * 2);
        上下文.fill();
      }
    }
    if (this.放置模式 && this.预览白球) {
      const 点 = 台面转屏幕(视图, this.预览白球.x, this.预览白球.z);
      const 合法 = 厨房区内(this.预览白球.x, this.预览白球.z) || !(this.快照?.开球 && this.快照?.击球序号 === 0);
      上下文.strokeStyle = 合法 ? 'rgba(94, 224, 143, .9)' : 'rgba(255, 122, 107, .9)';
      上下文.lineWidth = 2;
      上下文.beginPath();
      上下文.arc(点.屏幕X, 点.屏幕Y, 台球桌参数.球半径 * 视图.缩放, 0, Math.PI * 2);
      上下文.stroke();
      上下文.setLineDash([4, 4]);
      上下文.beginPath();
      上下文.moveTo(点.屏幕X, 点.屏幕Y);
      上下文.lineTo(点.屏幕X + 40, 点.屏幕Y - 24);
      上下文.stroke();
      上下文.setLineDash([]);
    }
    for (const 元 of 图元) {
      if (元.类型 === '瞄准') {
        上下文.strokeStyle = 'rgba(255, 255, 255, .82)';
        上下文.lineWidth = 2;
        上下文.beginPath();
        上下文.moveTo(元.起X, 元.起Y);
        上下文.lineTo(元.止X, 元.止Y);
        上下文.stroke();
        上下文.fillStyle = 'rgba(255, 255, 255, .9)';
        上下文.beginPath();
        上下文.arc(元.止X, 元.止Y, 4, 0, Math.PI * 2);
        上下文.fill();
      }
    }
    for (const 元 of 图元) {
      if (元.类型 !== '球') continue;
      const 渐变 = 上下文.createRadialGradient(元.屏幕X - 元.半径 * 0.35, 元.屏幕Y - 元.半径 * 0.4, 元.半径 * 0.15, 元.屏幕X, 元.屏幕Y, 元.半径);
      渐变.addColorStop(0, '#ffffff');
      渐变.addColorStop(0.28, 元.填充);
      渐变.addColorStop(1, '#0b0c0e');
      上下文.fillStyle = 渐变;
      上下文.beginPath();
      上下文.arc(元.屏幕X, 元.屏幕Y, 元.半径, 0, Math.PI * 2);
      上下文.fill();
      if (元.条纹) {
        上下文.fillStyle = '#f7f5ef';
        上下文.beginPath();
        上下文.arc(元.屏幕X, 元.屏幕Y, 元.半径 * 0.94, 0, Math.PI * 2);
        上下文.fill();
        上下文.fillStyle = 元.填充;
        上下文.beginPath();
        上下文.rect(元.屏幕X - 元.半径, 元.屏幕Y - 元.半径 * 0.46, 元.半径 * 2, 元.半径 * 0.92);
        上下文.fill();
      }
      if (元.号 > 0) {
        上下文.fillStyle = '#f7f5ef';
        上下文.beginPath();
        上下文.arc(元.屏幕X, 元.屏幕Y, 元.半径 * 0.52, 0, Math.PI * 2);
        上下文.fill();
        上下文.fillStyle = '#14161a';
        上下文.font = `700 ${Math.max(6, Math.round(元.半径 * 0.78))}px 'Barlow Condensed', Impact, sans-serif`;
        上下文.textAlign = 'center';
        上下文.textBaseline = 'middle';
        上下文.fillText(String(元.号), 元.屏幕X, 元.屏幕Y + 0.5);
      }
    }
  }

  private 绘制面板(): void {
    const 面板 = this.面板;
    if (!面板) return;
    const 快照 = this.快照;
    面板.replaceChildren();
    const 头 = 建元素('div', 'play-stage__head');
    头.append(建元素('div', 'play-stage__title', 取文本('玩法.台球')), 建元素('div', 'play-stage__venue', 取文本('台球.台面')));
    面板.appendChild(头);
    if (快照) {
      面板.appendChild(建统计行(取文本('台球.轮次'), 轮次文本(快照), 快照.当前手 === '我' ? 'is-ok' : ''));
      面板.appendChild(建统计行(取文本('台球.我方花色'), 花色文本(快照.我方花色)));
      面板.appendChild(建统计行(取文本('台球.对手花色'), 花色文本(快照.对手花色)));
      面板.appendChild(建统计行(取文本('台球.进球'), `${快照.我方进球} : ${快照.对手进球}`));
      面板.appendChild(建统计行(取文本('台球.杆数'), String(快照.杆数)));
      const 犯规 = 犯规汇总(快照);
      面板.appendChild(建统计行(取文本('台球.犯规'), `${犯规.我方} : ${犯规.对手}`, 犯规.我方 > 犯规.对手 ? 'is-warn' : 犯规.我方 === 犯规.对手 ? '' : 'is-ok'));
      面板.appendChild(建统计行(取文本('台球.目标'), 目标球文本(快照)));
    }
    const 力度块 = 建元素('div', 'play-stage__block');
    力度块.appendChild(建元素('div', 'play-stage__label', 取文本('台球.力度')));
    const 计量 = 建元素('div', 'play-stage__meter');
    const 填充 = 建元素('span', 'play-stage__meter-fill');
    填充.style.width = `${Math.round(this.力度 * 100)}%`;
    const 刻度 = 建元素('span', 'play-stage__meter-tick');
    刻度.style.left = '70%';
    计量.append(填充, 刻度);
    力度块.appendChild(计量);
    this.提示区 = 建元素('div', 'play-stage__hint');
    this.提示区.append(
      建键提示('A / D', 取文本('台球.操作.瞄准')),
      建键提示('SPACE', 取文本('台球.操作.蓄力')),
      建键提示('Q', 取文本('台球.操作.放弃'))
    );
    力度块.appendChild(this.提示区);
    面板.appendChild(力度块);
    if (this.横幅) {
      const 键 = 击球提示键(快照);
      this.横幅.textContent = 取文本(键);
      this.横幅.className = 'play-stage__banner';
      const 类别 = 快照?.胜负 === '我方胜' ? 'is-ok' : 快照?.胜负 === '我方负' ? 'is-bad' : 快照?.当前手 === '对手' ? 'is-wait' : '';
      if (类别) this.横幅.classList.add(类别);
      if ((键 === '台球.提示.可击球' || 键 === '台球.提示.开球放置' || 键 === '台球.提示.自由球') && !this.蓄力中) this.横幅.classList.add('hidden');
    }
    if (this.副横幅) {
      const 需要放置 = Boolean(快照 && 需要放置白球(快照));
      this.副横幅.classList.toggle('hidden', !需要放置);
      if (需要放置 && 快照) this.副横幅.textContent = 取文本(快照.开球 && 快照.击球序号 === 0 ? '台球.提示.开球放置' : '台球.提示.自由球');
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

export function 球组文本(号: number): string {
  return 花色文本(球组(号));
}
