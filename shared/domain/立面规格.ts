import type { 贴图族名 } from './材质族.js';

export type 立面风格名 = '幕墙' | '战前砖石' | '住宅砖楼';

export const 立面贴图族: Readonly<Record<立面风格名, 贴图族名>> = Object.freeze({
  幕墙: '玻璃',
  战前砖石: '红砖',
  住宅砖楼: '白色灰泥'
});

export const 立面材质族: Readonly<Record<立面风格名, '金属' | '砖石'>> = Object.freeze({
  幕墙: '金属',
  战前砖石: '砖石',
  住宅砖楼: '砖石'
});

export interface 立面参数 {
  窗宽: number;
  层高: number;
  窗宽比: number;
  窗高比: number;
  角柱: number;
  窗框: number;
  楼板带: number;
}

export const 立面参数表: Record<立面风格名, 立面参数> = {
  幕墙: { 窗宽: 2.8, 层高: 3.9, 窗宽比: 0.9, 窗高比: 0.76, 角柱: 0, 窗框: 0.07, 楼板带: 0.2 },
  战前砖石: { 窗宽: 2.6, 层高: 3.7, 窗宽比: 0.54, 窗高比: 0.64, 角柱: 1.2, 窗框: 0.1, 楼板带: 0.26 },
  住宅砖楼: { 窗宽: 2.4, 层高: 3.5, 窗宽比: 0.52, 窗高比: 0.6, 角柱: 1.15, 窗框: 0.09, 楼板带: 0.24 }
};

export const 首层窗台高 = 0.95;
export const 女儿墙高 = 0.32;
export const 屋顶容差 = 0.3;
export const 夜光白天系数 = 0.16;
export const 夜光夜间系数 = 1.85;
export const 夜光夜间底数 = 0.45;

export interface 立面网格 {
  跨数: number;
  跨宽: number;
  内宽: number;
  角柱: number;
}

export function 计算立面网格(墙宽: number, 参数: 立面参数): 立面网格 {
  const 宽 = Math.max(0.4, Number(墙宽) || 0);
  const 角柱 = 参数.角柱 > 0 ? Math.min(参数.角柱, 宽 * 0.2) : 0;
  const 内宽 = Math.max(0.4, 宽 - 角柱 * 2);
  const 跨数 = Math.max(1, Math.floor(内宽 / 参数.窗宽 + 0.5));
  return { 跨数, 跨宽: 内宽 / 跨数, 内宽, 角柱 };
}

export function 楼层数(墙高: number, 层高: number): number {
  const 净高 = Math.max(0, (Number(墙高) || 0) - 0.22);
  return Math.max(0, Math.floor(净高 / Math.max(0.5, 层高)));
}

export function 满跨层数(墙高: number, 层高: number): number {
  const 净高 = Math.max(0, (Number(墙高) || 0) - 0.22 - 女儿墙高);
  return Math.max(0, Math.floor(净高 / Math.max(0.5, 层高)) - 1);
}

export function 开窗覆盖率(墙宽: number, 墙高: number, 参数: 立面参数): number {
  const 网格 = 计算立面网格(墙宽, 参数);
  const 净宽比 = 网格.内宽 / Math.max(0.4, 墙宽);
  const 层 = Math.max(1, 满跨层数(墙高, 参数.层高));
  const 层内比 = Math.min(1, 层 * 参数.层高 / Math.max(0.5, 墙高 - 0.22));
  return 净宽比 * 参数.窗宽比 * 参数.窗高比 * 层内比;
}

export function 屋顶物件落地(物件底y: number, 屋顶y: number, 容差 = 屋顶容差): boolean {
  if (!Number.isFinite(物件底y) || !Number.isFinite(屋顶y)) return false;
  return Math.abs(物件底y - 屋顶y) <= 容差;
}

export function 夜窗发光增益(室内光: number, 窗光: number): number {
  const 室内 = Math.max(0, Number(室内光) || 0);
  const 窗 = Math.min(1, Math.max(0, Number(窗光) || 0));
  const 夜 = 平滑阈值(0.04, 0.85, 窗);
  return 室内 * 夜光白天系数 * (1 - 夜) + (窗 * 夜光夜间系数 + 夜光夜间底数) * 夜;
}

export function 平滑阈值(下界: number, 上界: number, 值: number): number {
  const t = Math.min(1, Math.max(0, (值 - 下界) / Math.max(1e-6, 上界 - 下界)));
  return t * t * (3 - 2 * t);
}

export const 水平视场角 = 1.2217;
export const 画面像素宽 = 1280;
export const 远块像素 = 9;

export function 窗格像素宽(窗宽: number, 距离: number, 视场角 = 水平视场角, 像素宽 = 画面像素宽): number {
  const 距 = Math.max(0.1, Number(距离) || 0.1);
  const 角 = 2 * Math.atan(窗宽 / (2 * 距));
  return (角 / 视场角) * 像素宽;
}

export function 窗格导数(窗宽: number, 距离: number, 视场角 = 水平视场角, 像素宽 = 画面像素宽): number {
  return 1 / Math.max(0.0001, 窗格像素宽(窗宽, 距离, 视场角, 像素宽));
}

export const 远景窗块启用距离 = 150;
export const 远景窗块满额距离 = 220;

export function 远景窗块程度(窗宽: number, 距离: number): number {
  return 平滑阈值(0.06, 0.16, 窗格导数(窗宽, 距离));
}

export function 远景窗块启用(距离: number): number {
  return 平滑阈值(远景窗块启用距离, 远景窗块满额距离, Math.max(0, Number(距离) || 0));
}

export function 远景窗块像素(窗宽: number, 距离: number): number {
  const 导数 = 窗格导数(窗宽, 距离);
  return Math.max(1, 导数 * 远块像素) * 窗格像素宽(窗宽, 距离);
}
