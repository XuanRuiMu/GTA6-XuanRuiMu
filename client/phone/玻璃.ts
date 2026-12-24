import type { 玻璃模式 } from './壳逻辑.js';
import { 记录静默异常 } from '../../shared/domain/静默异常.js';

export type 玻璃预设名 = 'dock' | 'widget' | 'tile' | 'button' | 'card' | 'panel' | 'bar' | 'module';

type 玻璃预设 = {
  名: string;
  斜边: number;
  折射: number;
  色散: number;
  边缘: number;
  可读: number;
  模糊: number;
  饱和: number;
  高光: number;
  阴影: number;
  对边: number;
};

const 预设表: Record<玻璃预设名, 玻璃预设> = {
  dock: { 名: 'dock', 斜边: 14, 折射: 40, 色散: 0.08, 边缘: 0.30, 可读: 0, 模糊: 1.5, 饱和: 180, 高光: 0.8, 阴影: 0.2, 对边: 0.45 },
  widget: { 名: 'widget', 斜边: 12, 折射: 32, 色散: 0.08, 边缘: 0.25, 可读: 0.28, 模糊: 8, 饱和: 165, 高光: 0.7, 阴影: 0.18, 对边: 0.45 },
  tile: { 名: 'tile', 斜边: 5, 折射: 16, 色散: 0.10, 边缘: 0, 可读: 0, 模糊: 1, 饱和: 170, 高光: 0.75, 阴影: 0.08, 对边: 0.75 },
  module: { 名: 'module', 斜边: 6, 折射: 18, 色散: 0, 边缘: 0, 可读: 0, 模糊: 1, 饱和: 170, 高光: 0.7, 阴影: 0.08, 对边: 0.7 },
  button: { 名: 'button', 斜边: 9, 折射: 22, 色散: 0.10, 边缘: 0.30, 可读: 0, 模糊: 2, 饱和: 175, 高光: 0.75, 阴影: 0.15, 对边: 0.55 },
  card: { 名: 'card', 斜边: 10, 折射: 26, 色散: 0.08, 边缘: 0.20, 可读: 0.30, 模糊: 12, 饱和: 170, 高光: 0.65, 阴影: 0.15, 对边: 0.45 },
  panel: { 名: 'panel', 斜边: 14, 折射: 40, 色散: 0.08, 边缘: 0.25, 可读: 0.18, 模糊: 5, 饱和: 170, 高光: 0.7, 阴影: 0.18, 对边: 0.45 },
  bar: { 名: 'bar', 斜边: 11, 折射: 28, 色散: 0.08, 边缘: 0.25, 可读: 0.22, 模糊: 6, 饱和: 185, 高光: 0.7, 阴影: 0.15, 对边: 0.5 }
};

type 烘焙场 = { 宽: number; 高: number; 位移: ImageData; 高光: ImageData; 阴影: ImageData };
type 纹理组 = { 位移: string; 高光: string; 阴影: string };

const 命名空间 = 'http://www.w3.org/2000/svg';
const 光源角 = 118;
const 过滤器上限 = 48;
const 条目上限 = 400;

function 夹(值: number, 下限: number, 上限: number): number { return 值 < 下限 ? 下限 : 值 > 上限 ? 上限 : 值; }
function 字节(值: number): number { return 值 < 0 ? 0 : 值 > 255 ? 255 : 值 | 0; }
function 角距离(横距离: number, 纵距离: number, 阶数: number): number {
  if (横距离 <= 0) return 纵距离 <= 0 ? 0 : 纵距离;
  if (纵距离 <= 0) return 横距离;
  if (阶数 === 2) return Math.sqrt(横距离 * 横距离 + 纵距离 * 纵距离);
  return Math.pow(Math.pow(横距离, 阶数) + Math.pow(纵距离, 阶数), 1 / 阶数);
}
function 距离场(横坐标: number, 纵坐标: number, 半宽: number, 半高: number, 半径: number, 阶数: number): number {
  const 横偏移 = Math.abs(横坐标) - (半宽 - 半径);
  const 纵偏移 = Math.abs(纵坐标) - (半高 - 半径);
  return 角距离(横偏移, 纵偏移, 阶数) + Math.min(Math.max(横偏移, 纵偏移), 0) - 半径;
}
function 幂46(值: number): number { const 甲 = 值 * 值; const 乙 = 甲 * 甲; const 丙 = 乙 * 乙; const 丁 = 丙 * 丙; const 戊 = 丁 * 丁; return 戊 * 丙 * 乙 * 甲; }
function 幂26(值: number): number { const 甲 = 值 * 值; const 乙 = 甲 * 甲; const 丙 = 乙 * 乙; const 丁 = 丙 * 丙; return 丁 * 丙 * 甲; }

function 矩形场(宽: number, 高: number, 半径: number, 阶数: number): Float32Array {
  const 距离数组 = new Float32Array(宽 * 高);
  const 半宽 = 宽 / 2;
  const 半高 = 高 / 2;
  for (let y = 0; y < 高; y++) {
    for (let x = 0; x < 宽; x++) 距离数组[y * 宽 + x] = 距离场(x + 0.5 - 半宽, y + 0.5 - 半高, 半宽, 半高, 半径, 阶数);
  }
  return 距离数组;
}

function 烘焙场次(宽: number, 高: number, 距离数组: Float32Array, 斜边: number, 像素比: number, 对边: number): 烘焙场 {
  const 斜边像素 = Math.max(2, 斜边 * 像素比);
  const 高度场 = new Float32Array(宽 * 高);
  const 过渡场 = new Float32Array(宽 * 高);
  const 覆盖场 = new Float32Array(宽 * 高);
  const 深左 = new Int32Array(高);
  const 深右 = new Int32Array(高);
  for (let y = 0; y < 高; y++) {
    let 左界 = -1;
    let 右界 = -2;
    for (let x = 0; x < 宽; x++) {
      const 索引 = y * 宽 + x;
      const 距离 = 距离数组[索引];
      const 过渡 = 夹(-距离 / 斜边像素, 0, 1);
      过渡场[索引] = 过渡;
      高度场[索引] = 过渡 >= 1 ? 1 : (过渡 <= 0 ? 0 : Math.sqrt(2 * 过渡 - 过渡 * 过渡));
      覆盖场[索引] = 夹(-距离 / 像素比 + 0.5, 0, 1);
      if (过渡 >= 1) { if (左界 < 0) 左界 = x; 右界 = x; }
    }
    深左[y] = 左界;
    深右[y] = 右界;
  }
  const 光源弧度 = 光源角 * Math.PI / 180;
  const 光横原始 = Math.cos(光源弧度);
  const 光纵原始 = -Math.sin(光源弧度);
  const 光深原始 = 0.60;
  const 光长 = Math.sqrt(光横原始 * 光横原始 + 光纵原始 * 光纵原始 + 光深原始 * 光深原始);
  const 光单位横 = 光横原始 / 光长;
  const 光单位纵 = 光纵原始 / 光长;
  const 光单位深 = 光深原始 / 光长;
  const 半程长 = Math.sqrt(光单位横 * 光单位横 + 光单位纵 * 光单位纵 + (光单位深 + 1) * (光单位深 + 1));
  const 半程横 = 光单位横 / 半程长;
  const 半程纵 = 光单位纵 / 半程长;
  const 半程深 = (光单位深 + 1) / 半程长;
  const 反光横 = -光单位横;
  const 反光纵 = -光单位纵;
  const 反光深 = 光单位深;
  const 反光长 = Math.sqrt(反光横 * 反光横 + 反光纵 * 反光纵 + (反光深 + 1) * (反光深 + 1));
  const 反光单位横 = 反光横 / 反光长;
  const 反光单位纵 = 反光纵 / 反光长;
  const 反光单位深 = (反光深 + 1) / 反光长;
  const 位移 = new ImageData(宽, 高);
  const 高光 = new ImageData(宽, 高);
  const 阴影 = new ImageData(宽, 高);
  const 位移像素 = 位移.data;
  const 高光像素 = 高光.data;
  const 阴影像素 = 阴影.data;
  const 斜率 = 0.34;
  const 法线强度 = 1.35;
  const 边缘 = 夹(2.2 * 像素比 / 斜边像素, 0.03, 0.45);
  const 平线 = Math.exp(-(1 / 边缘) * Math.sqrt(1 / 边缘) * 2.4);
  const 平高光 = 字节(夹(幂46(Math.max(半程深, 0)) * 1.55 + 幂26(Math.max(反光单位深, 0)) * 0.40 + 平线 * (0.24 + 0.66 * 夹(光单位深, 0, 1) + 对边 * 夹(反光深, 0, 1)), 0, 1) * 255);
  const 平阴影 = 字节(夹(平线 * Math.max(-光单位深, 0) * 0.55, 0, 1) * 255);
  for (let y = 0; y < 高; y++) {
    const 上邻行 = y > 0 ? y - 1 : 0;
    const 下邻行 = y < 高 - 1 ? y + 1 : 高 - 1;
    let 平左 = -1;
    let 平右 = -2;
    if (深左[y] >= 0 && 深左[上邻行] >= 0 && 深左[下邻行] >= 0) {
      平左 = Math.max(深左[y], 深左[上邻行], 深左[下邻行]) + 1;
      平右 = Math.min(深右[y], 深右[上邻行], 深右[下邻行]) - 1;
    }
    for (let x = 0; x < 宽; x++) {
      if (x >= 平左 && x <= 平右) {
        for (; x <= 平右; x++) {
          const 索引 = (y * 宽 + x) * 4;
          位移像素[索引] = 128; 位移像素[索引 + 1] = 128; 位移像素[索引 + 2] = 0; 位移像素[索引 + 3] = 255;
          高光像素[索引] = 高光像素[索引 + 1] = 高光像素[索引 + 2] = 255; 高光像素[索引 + 3] = 平高光;
          阴影像素[索引] = 阴影像素[索引 + 1] = 阴影像素[索引 + 2] = 0; 阴影像素[索引 + 3] = 平阴影;
        }
        x--;
        continue;
      }
      const 左邻 = 高度场[y * 宽 + (x > 0 ? x - 1 : 0)];
      const 右邻 = 高度场[y * 宽 + (x < 宽 - 1 ? x + 1 : 宽 - 1)];
      const 上邻 = 高度场[上邻行 * 宽 + x];
      const 下邻 = 高度场[下邻行 * 宽 + x];
      const 梯度横 = (右邻 - 左邻) * 0.5 * 斜边像素;
      const 梯度纵 = (下邻 - 上邻) * 0.5 * 斜边像素;
      const 索引 = (y * 宽 + x) * 4;
      位移像素[索引] = 字节(128 + 127 * Math.tanh(梯度横 * 斜率));
      位移像素[索引 + 1] = 字节(128 + 127 * Math.tanh(梯度纵 * 斜率));
      位移像素[索引 + 3] = 255;
      const 法线横 = -梯度横 * 法线强度;
      const 法线纵 = -梯度纵 * 法线强度;
      const 法线长 = Math.sqrt(法线横 * 法线横 + 法线纵 * 法线纵 + 1);
      const 法线单位横 = 法线横 / 法线长;
      const 法线单位纵 = 法线纵 / 法线长;
      const 法线单位深 = 1 / 法线长;
      const 半程点积 = 法线单位横 * 半程横 + 法线单位纵 * 半程纵 + 法线单位深 * 半程深;
      const 光点积 = 法线单位横 * 光单位横 + 法线单位纵 * 光单位纵 + 法线单位深 * 光单位深;
      const 反光点积 = 法线单位横 * 反光单位横 + 法线单位纵 * 反光单位纵 + 法线单位深 * 反光单位深;
      const 反向点积 = 法线单位横 * 反光横 + 法线单位纵 * 反光纵 + 法线单位深 * 反光深;
      const 菲涅尔 = Math.pow(1 - 法线单位深, 2.6);
      const 场索引 = y * 宽 + x;
      const 覆盖 = 覆盖场[场索引];
      const 边缘比 = 过渡场[场索引] / 边缘;
      const 边线 = Math.exp(-边缘比 * Math.sqrt(边缘比) * 2.4);
      const 高光值 = 夹(幂46(Math.max(半程点积, 0)) * 1.55 + 幂26(Math.max(反光点积, 0)) * 0.40 + 边线 * (0.24 + 0.66 * 夹(光点积, 0, 1) + 对边 * 夹(反向点积, 0, 1)) + 菲涅尔 * 0.09, 0, 1) * 覆盖;
      const 阴影值 = 夹(边线 * Math.max(-光点积, 0) * 0.55 + 菲涅尔 * 0.12, 0, 1) * 覆盖;
      高光像素[索引] = 高光像素[索引 + 1] = 高光像素[索引 + 2] = 255; 高光像素[索引 + 3] = 字节(高光值 * 255);
      阴影像素[索引] = 阴影像素[索引 + 1] = 阴影像素[索引 + 2] = 0; 阴影像素[索引 + 3] = 字节(阴影值 * 255);
      位移像素[索引 + 2] = 字节(夹(菲涅尔 * 1.7, 0, 1) * 覆盖 * 255);
    }
  }
  return { 宽, 高, 位移, 高光, 阴影 };
}

function 编码图像(图像: ImageData, 系数?: number): string {
  if (系数 !== undefined && 系数 !== 1) {
    const 数据 = 图像.data;
    for (let 索引 = 3; 索引 < 数据.length; 索引 += 4) 数据[索引] = Math.round(数据[索引] * 系数);
  }
  const 画布 = document.createElement('canvas');
  画布.width = 图像.width;
  画布.height = 图像.height;
  const 上下文 = 画布.getContext('2d');
  if (!上下文) return '';
  上下文.putImageData(图像, 0, 0);
  return 画布.toDataURL();
}

const 只红 = '1 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 1 0';
const 只绿 = '0 0 0 0 0  0 1 0 0 0  0 0 0 0 0  0 0 0 1 0';
const 只蓝 = '0 0 0 0 0  0 0 0 0 0  0 0 1 0 0  0 0 0 1 0';
const 可读输入 = [0.00, 0.20, 0.40, 0.60, 0.80, 1.00];
const 可读输出 = [0.10, 0.26, 0.42, 0.56, 0.68, 0.78];
const 可读表 = (强度: number): number[] => 可读输入.map((值, 索引) => 值 + (可读输出[索引] - 值) * 强度);

function 过滤标记(编号: string, 位移: string, 宽: number, 高: number, 预设: 玻璃预设): string {
  const 缩放 = -预设.折射;
  const 色散 = 预设.色散;
  const 选择 = 'xChannelSelector="R" yChannelSelector="G"';
  let 内容 = `<feImage href="${位移}" x="0" y="0" width="${宽}" height="${高}" preserveAspectRatio="none" result="map"/>`;
  if (!色散) {
    内容 += `<feDisplacementMap in="SourceGraphic" in2="map" scale="${缩放.toFixed(2)}" ${选择} result="ref"/>`;
  } else {
    内容 += `<feDisplacementMap in="SourceGraphic" in2="map" scale="${(缩放 * (1 + 色散)).toFixed(2)}" ${选择} result="dR"/>`
      + `<feColorMatrix in="dR" type="matrix" values="${只红}" result="cR"/>`
      + `<feDisplacementMap in="SourceGraphic" in2="map" scale="${缩放.toFixed(2)}" ${选择} result="dG"/>`
      + `<feColorMatrix in="dG" type="matrix" values="${只绿}" result="cG"/>`
      + `<feDisplacementMap in="SourceGraphic" in2="map" scale="${(缩放 * (1 - 色散)).toFixed(2)}" ${选择} result="dB"/>`
      + `<feColorMatrix in="dB" type="matrix" values="${只蓝}" result="cB"/>`
      + '<feComposite in="cR" in2="cG" operator="arithmetic" k1="0" k2="1" k3="1" k4="0" result="cRG"/>'
      + '<feComposite in="cRG" in2="cB" operator="arithmetic" k1="0" k2="1" k3="1" k4="0" result="ref"/>';
  }
  let 当前 = 'ref';
  if (预设.可读 > 0) {
    const 函数 = `type="table" tableValues="${可读表(预设.可读).map(值 => 值.toFixed(4)).join(' ')}"`;
    内容 += `<feComponentTransfer in="ref" result="calm"><feFuncR ${函数}/><feFuncG ${函数}/><feFuncB ${函数}/></feComponentTransfer>`;
    当前 = 'calm';
  }
  if (预设.边缘 > 0) {
    内容 += '<feColorMatrix in="map" type="matrix" result="ring" values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  0 0 1 0 0"/>'
      + `<feColorMatrix in="${当前}" type="saturate" values="${(1 + 预设.边缘 * 2.4).toFixed(2)}" result="vivid"/>`
      + '<feComposite in="vivid" in2="ring" operator="in" result="glow"/>'
      + `<feComposite in="glow" in2="${当前}" operator="arithmetic" k1="0" k2="${(预设.边缘 * 0.7).toFixed(2)}" k3="1" k4="0" result="lit"/>`;
  }
  const 留边 = Math.ceil(预设.折射 * (1 + 预设.色散) / 2 + 预设.模糊 * 3 + 3);
  return `<filter id="${编号}" filterUnits="userSpaceOnUse" x="${-留边}" y="${-留边}" width="${宽 + 留边 * 2}" height="${高 + 留边 * 2}" color-interpolation-filters="sRGB">${内容}</filter>`;
}

export function 支持折射玻璃(): boolean {
  if (typeof document === 'undefined' || typeof window === 'undefined') return false;
  if (typeof CSS === 'undefined' || typeof CSS.supports !== 'function') return false;
  try {
    if (!CSS.supports('backdrop-filter', 'url(#lg)')) return false;
  } catch (错误) { 记录静默异常('手机玻璃', '滤镜支持检测失败', 错误, { 频控: 60 }); return false; }
  const 代理串 = typeof navigator !== 'undefined' && typeof navigator.userAgent === 'string' ? navigator.userAgent : '';
  if (/^((?!chrome|chromium|android).)*safari/i.test(代理串)) return false;
  return typeof DOMParser === 'function' && typeof ImageData === 'function' && typeof document.createElementNS === 'function';
}

export function 支持减少动效(): boolean {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return false;
  try { return window.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (错误) { 记录静默异常('手机玻璃', '减少动效检测失败', 错误, { 频控: 60 }); return false; }
}

type 条目状态 = { 预设: 玻璃预设; 键: string; 已应用: 模式串; 过滤: string };
type 模式串 = '' | 'full' | 'lite';

export class 玻璃引擎 {
  private 模式值: 玻璃模式 = 'lite';
  private readonly 条目 = new Map<HTMLElement, 条目状态>();
  private readonly 纹理 = new Map<string, 纹理组>();
  private readonly 过滤器 = new Map<string, string>();
  private 定义: Element | null = null;
  private 序号 = 0;
  private 定时 = 0;
  private 待烘 = new Set<HTMLElement>();
  private 可用 = false;

  constructor() {
    this.可用 = 支持折射玻璃();
  }

  get 模式(): 玻璃模式 { return this.模式值; }

  get 可全量(): boolean { return this.可用; }

  get 条目数(): number { return this.条目.size; }

  登记(元素: HTMLElement | null | undefined, 预设: 玻璃预设名): void {
    if (!元素 || this.条目.has(元素)) return;
    this.限制条目();
    元素.classList.add('phone-lg');
    元素.dataset.lg = 预设;
    this.条目.set(元素, { 预设: 预设表[预设] ?? 预设表.card, 键: '', 已应用: '', 过滤: '' });
  }

  注销(元素: HTMLElement | null | undefined): void {
    if (!元素) return;
    const 状态 = this.条目.get(元素);
    if (!状态) return;
    if (状态.已应用 !== '') 恢复轻玻璃(元素, 状态.预设);
    this.待烘.delete(元素);
    this.条目.delete(元素);
  }

  设置模式(模式: 玻璃模式): void {
    if (模式 === this.模式值) return;
    this.模式值 = 模式;
    this.清理断开();
    for (const [元素, 状态] of this.条目) {
      if (状态.已应用 !== '') {
        if (模式 === 'lite') 恢复轻玻璃(元素, 状态.预设);
        状态.键 = '';
        状态.已应用 = '';
      }
      if (模式 === 'full') this.同步(元素);
    }
    if (模式 === 'full') this.排程();
  }

  更新(): void {
    this.清理断开();
    for (const [元素, 状态] of this.条目) {
      if (this.模式值 === 'full') this.同步(元素);
      else 恢复轻玻璃(元素, 状态.预设);
    }
    if (this.模式值 === 'full') this.排程();
  }

  释放(): void {
    if (this.定时) { clearTimeout(this.定时); this.定时 = 0; }
    this.待烘.clear();
    this.清理断开();
  }

  private 限制条目(): void {
    if (this.条目.size < 条目上限) return;
    this.清理断开();
    while (this.条目.size >= 条目上限) {
      const 首项 = this.条目.entries().next();
      if (首项.done) break;
      const [旧元素, 旧状态] = 首项.value;
      if (旧状态.已应用 === 'full') 恢复轻玻璃(旧元素, 旧状态.预设);
      this.待烘.delete(旧元素);
      this.条目.delete(旧元素);
    }
  }

  private 清理断开(): void {
    for (const 元素 of [...this.条目.keys()]) {
      if (元素.isConnected) continue;
      this.待烘.delete(元素);
      this.条目.delete(元素);
    }
  }

  private 同步(元素: HTMLElement): void {
    const 状态 = this.条目.get(元素);
    if (!状态) return;
    if (this.模式值 !== 'full') { 恢复轻玻璃(元素, 状态.预设); 状态.已应用 = 'lite'; return; }
    const 宽 = 元素.offsetWidth;
    const 高 = 元素.offsetHeight;
    if (!宽 || !高) return;
    let 半径 = 0;
    try {
      const 样式 = typeof getComputedStyle === 'function' ? getComputedStyle(元素) : null;
      const 原 = 样式?.borderTopLeftRadius ?? '0';
      半径 = 原.endsWith('%') ? parseFloat(原) / 100 * Math.min(宽, 高) : (parseFloat(原) || 0);
    } catch (错误) { 半径 = 0; 记录静默异常('手机玻璃', '圆角读取失败', 错误, { 频控: 60 }); }
    半径 = Math.min(半径, Math.min(宽, 高) / 2);
    const 斜边 = Math.min(状态.预设.斜边, Math.min(宽, 高) / 2.2);
    const 像素比 = typeof window !== 'undefined' && Number.isFinite(window.devicePixelRatio) ? Math.min(2, window.devicePixelRatio || 1) : 1;
    const 键 = [宽, 高, 半径.toFixed(1), 斜边.toFixed(1), 像素比, 状态.预设.名].join(':');
    if (键 === 状态.键 && 状态.已应用 === 'full') return;
    状态.键 = 键;
    const 已有 = this.纹理.get(键);
    if (已有) { this.应用(元素, 状态, 已有, 宽, 高); return; }
    this.待烘.add(元素);
  }

  private 排程(): void {
    if (this.定时 || !this.待烘.size) return;
    const 窗口对象 = typeof window !== 'undefined' ? window : undefined;
    const 空闲回调 = 窗口对象 && typeof (窗口对象 as unknown as { requestIdleCallback?: (回调: () => void, 选项?: { timeout: number }) => number }).requestIdleCallback === 'function'
      ? (窗口对象 as unknown as { requestIdleCallback: (回调: () => void, 选项?: { timeout: number }) => number }).requestIdleCallback
      : null;
    if (空闲回调) {
      this.定时 = 空闲回调(() => this.烘焙下一步(), { timeout: 160 }) as unknown as number;
    } else if (窗口对象 && typeof 窗口对象.setTimeout === 'function') {
      this.定时 = 窗口对象.setTimeout(() => this.烘焙下一步(), 24) as unknown as number;
    }
  }

  private 烘焙下一步(): void {
    this.定时 = 0;
    if (this.模式值 !== 'full') { this.待烘.clear(); return; }
    let 做过 = false;
    for (const 元素 of [...this.待烘]) {
      this.待烘.delete(元素);
      const 状态 = this.条目.get(元素);
      if (!状态 || !元素.isConnected) continue;
      const 宽 = 元素.offsetWidth;
      const 高 = 元素.offsetHeight;
      if (!宽 || !高) continue;
      if (!this.纹理.has(状态.键)) {
        if (做过) break;
        const 片段 = 状态.键.split(':');
        const 半径 = Number(片段[2]);
        const 斜边 = Number(片段[3]);
        const 像素比 = Number(片段[4]) || 1;
        const 纹理 = this.烘形状(宽, 高, 半径, 斜边, 像素比, 状态.预设);
        if (!纹理) continue;
        if (this.纹理.size > 80) this.纹理.clear();
        this.纹理.set(状态.键, 纹理);
        做过 = true;
      }
      const 纹理 = this.纹理.get(状态.键);
      if (纹理) this.应用(元素, 状态, 纹理, 宽, 高);
    }
    if (this.待烘.size) this.排程();
  }

  private 烘形状(宽: number, 高: number, 半径: number, 斜边: number, 像素比: number, 预设: 玻璃预设): 纹理组 | null {
    try {
      let 比例 = 像素比;
      if (宽 * 高 * 比例 * 比例 > 4e5) 比例 = Math.sqrt(4e5 / (宽 * 高));
      const 画宽 = Math.max(4, Math.round(宽 * 比例));
      const 画高 = Math.max(4, Math.round(高 * 比例));
      const 场 = 烘焙场次(画宽, 画高, 矩形场(画宽, 画高, Math.min(半径, Math.min(宽, 高) / 2) * 比例, 2), 斜边, 比例, 预设.对边);
      const 位移 = 编码图像(场.位移);
      const 高光 = 编码图像(场.高光, 预设.高光);
      const 阴影 = 编码图像(场.阴影, 预设.阴影);
      if (!位移 || !高光 || !阴影) return null;
      return { 位移, 高光, 阴影 };
    } catch (错误) { 记录静默异常('手机玻璃', '纹理烘焙失败', 错误, { 频控: 60 }); return null; }
  }

  private 确保定义(): Element | null {
    if (this.定义) return this.定义;
    if (typeof document === 'undefined' || !document.body || typeof document.createElementNS !== 'function') return null;
    try {
      const 容器 = document.createElementNS(命名空间, 'svg');
      容器.setAttribute('aria-hidden', 'true');
      容器.setAttribute('class', 'phone-lg-defs');
      容器.setAttribute('width', '0');
      容器.setAttribute('height', '0');
      const 定义 = document.createElementNS(命名空间, 'defs');
      容器.appendChild(定义);
      document.body.appendChild(容器);
      this.定义 = 定义;
      return 定义;
    } catch (错误) { 记录静默异常('手机玻璃', '滤镜定义创建失败', 错误, { 频控: 60 }); return null; }
  }

  private 取过滤器(键: string, 预设: 玻璃预设, 纹理: 纹理组, 宽: number, 高: number): string {
    const 已有 = this.过滤器.get(键);
    if (已有 && typeof document !== 'undefined' && document.getElementById(已有)) return 已有;
    const 定义 = this.确保定义();
    if (!定义 || typeof DOMParser !== 'function') return '';
    if (this.过滤器.size >= 过滤器上限) this.清理过滤器();
    const 编号 = `phone-lgf${this.序号++}`;
    try {
      const 文档 = new DOMParser().parseFromString(`<svg xmlns="${命名空间}">${过滤标记(编号, 纹理.位移, 宽, 高, 预设)}</svg>`, 'image/svg+xml');
      const 节点 = 文档.querySelector('filter');
      if (!节点) return '';
      定义.appendChild(document.importNode(节点, true));
      this.过滤器.set(键, 编号);
      return 编号;
    } catch (错误) { 记录静默异常('手机玻璃', '折射滤镜创建失败', 错误, { 频控: 60 }); return ''; }
  }

  private 清理过滤器(): void {
    const 使用 = new Set<string>();
    for (const 状态 of this.条目.values()) if (状态.过滤) 使用.add(状态.过滤);
    for (const [键, 编号] of [...this.过滤器]) {
      if (使用.has(编号)) continue;
      const 节点 = typeof document !== 'undefined' ? document.getElementById(编号) : null;
      节点?.remove();
      this.过滤器.delete(键);
    }
  }

  private 应用(元素: HTMLElement, 状态: 条目状态, 纹理: 纹理组, 宽: number, 高: number): void {
    const 编号 = this.取过滤器(状态.键, 状态.预设, 纹理, 宽, 高);
    if (!编号) { this.降级(元素, 状态); return; }
    状态.过滤 = 编号;
    try {
      元素.style.setProperty('--lg-spec', `url("${纹理.高光}")`);
      元素.style.setProperty('--lg-shade', `url("${纹理.阴影}")`);
      元素.style.setProperty('backdrop-filter', `blur(${状态.预设.模糊}px) saturate(${状态.预设.饱和}%) url(#${编号})`);
      元素.style.setProperty('-webkit-backdrop-filter', `blur(${状态.预设.模糊}px) saturate(${状态.预设.饱和}%) url(#${编号})`);
    } catch (错误) { 记录静默异常('手机玻璃', '折射滤镜应用失败', 错误, { 频控: 60 }); this.降级(元素, 状态); return; }
    状态.已应用 = 'full';
    元素.dataset.lgf = 编号;
  }

  private 降级(元素: HTMLElement, 状态: 条目状态): void {
    恢复轻玻璃(元素, 状态.预设);
    状态.已应用 = 'lite';
  }
}

function 恢复轻玻璃(元素: HTMLElement, 预设: 玻璃预设): void {
  try {
    元素.style.setProperty('backdrop-filter', `blur(${Math.max(8, 预设.模糊 + 6)}px) saturate(${预设.饱和}%)`);
    元素.style.setProperty('-webkit-backdrop-filter', `blur(${Math.max(8, 预设.模糊 + 6)}px) saturate(${预设.饱和}%)`);
    if (typeof 元素.style.removeProperty === 'function') {
      元素.style.removeProperty('--lg-spec');
      元素.style.removeProperty('--lg-shade');
    }
  } catch (错误) { 记录静默异常('手机玻璃', '恢复轻玻璃失败', 错误, { 频控: 60 }); }
  delete 元素.dataset.lgf;
}
