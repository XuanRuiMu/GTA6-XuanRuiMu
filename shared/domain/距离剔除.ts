import { 剔除距离表, 屏幕占比下限表, 取帧预算, type 剔除距离 } from './性能预算.js';

export function 预算剔除距离(档位: unknown, 视距米: number): 剔除距离 {
  return 剔除距离表(档位, 视距米);
}

export function 预算屏幕占比下限(档位: unknown): number {
  return 屏幕占比下限表[(取帧预算(档位).档位)];
}

export function 投影剔除半径(阴影远平面: number, 放大系数: number): number {
  const 基准 = Number.isFinite(阴影远平面) && 阴影远平面 > 0 ? 阴影远平面 : 220;
  const 倍数 = Number.isFinite(放大系数) && 放大系数 > 1 ? 放大系数 : 1;
  return Math.round(基准 * 倍数);
}

export function 分块剔除半径(视距: number, 最小视距: number): number {
  const 目标 = Number.isFinite(视距) && 视距 > 0 ? 视距 : 0;
  const 下限 = Number.isFinite(最小视距) && 最小视距 > 0 ? 最小视距 : 0;
  return Math.round(Math.max(目标, 下限));
}

export function 切片区间(总数: number, 每帧上限: number, 起点: number): { 起点: number; 终点: number; 下一帧起点: number } {
  const 总 = Math.max(0, Math.floor(总数));
  if (总 === 0) return { 起点: 0, 终点: 0, 下一帧起点: 0 };
  const 上限 = Math.max(1, Math.floor(每帧上限));
  const 起始 = ((Math.floor(起点) % 总) + 总) % 总;
  const 终点 = Math.min(总, 起始 + 上限);
  return { 起点: 起始, 终点, 下一帧起点: 终点 >= 总 ? 0 : 终点 };
}

export const 扫掠帧数阶梯: readonly number[] = Object.freeze([30, 45, 60]);

export function 扫掠帧数(降级级: unknown): number {
  const 级 = Math.min(扫掠帧数阶梯.length - 1, Math.max(0, Math.floor(Number(降级级) || 0)));
  return 扫掠帧数阶梯[级];
}

export function 扫掠切片上限(总数: unknown, 降级级: unknown): number {
  const 总 = Math.max(0, Math.floor(Number(总数) || 0));
  if (总 === 0) return 0;
  return Math.max(1, Math.ceil(总 / 扫掠帧数(降级级)));
}

export function 剔除判定(距平方: number, 半径平方: number, 当前在范围内: boolean): boolean | null {
  if (!Number.isFinite(距平方) || !Number.isFinite(半径平方)) return null;
  const 命中 = 距平方 < 半径平方;
  return 命中 === 当前在范围内 ? null : 命中;
}
