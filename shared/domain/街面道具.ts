import type { 材质族名 } from './材质族.js';
import type { 画质档位 } from './画质档.js';

export type 街面道具名 =
  | '垃圾桶'
  | '消防栓'
  | '邮筒'
  | '报刊箱'
  | '长椅'
  | '路牌'
  | '交通锥'
  | '路障'
  | '停车计时器'
  | '立牌'
  | '花箱'
  | '遮阳篷'
  | '霓虹招牌'
  | '井盖'
  | '地贴'
  | '围挡'
  | '交通标志牌';

export interface 街面道具规格 {
  族: 材质族名;
  宽: number;
  高: number;
  深: number;
  抬升: number;
  容量: number;
  底面: boolean;
}

export const 街面道具表: Readonly<Record<街面道具名, 街面道具规格>> = Object.freeze({
  垃圾桶: Object.freeze({ 族: '金属', 宽: 0.42, 高: 0.96, 深: 0.42, 抬升: 0.48, 容量: 260, 底面: false }),
  消防栓: Object.freeze({ 族: '金属', 宽: 0.28, 高: 0.78, 深: 0.28, 抬升: 0.39, 容量: 200, 底面: false }),
  邮筒: Object.freeze({ 族: '金属', 宽: 0.34, 高: 1.06, 深: 0.32, 抬升: 0.53, 容量: 90, 底面: false }),
  报刊箱: Object.freeze({ 族: '金属', 宽: 0.5, 高: 0.94, 深: 0.4, 抬升: 0.47, 容量: 200, 底面: false }),
  长椅: Object.freeze({ 族: '木材', 宽: 1.8, 高: 0.46, 深: 0.56, 抬升: 0.23, 容量: 200, 底面: false }),
  路牌: Object.freeze({ 族: '金属', 宽: 0.1, 高: 2.1, 深: 0.1, 抬升: 1.05, 容量: 240, 底面: false }),
  交通锥: Object.freeze({ 族: '金属', 宽: 0.34, 高: 0.64, 深: 0.34, 抬升: 0.32, 容量: 120, 底面: false }),
  路障: Object.freeze({ 族: '混凝土', 宽: 1.9, 高: 0.82, 深: 0.46, 抬升: 0.41, 容量: 120, 底面: false }),
  停车计时器: Object.freeze({ 族: '金属', 宽: 0.14, 高: 1.24, 深: 0.14, 抬升: 0.62, 容量: 200, 底面: false }),
  立牌: Object.freeze({ 族: '木材', 宽: 0.74, 高: 1.08, 深: 0.12, 抬升: 0.54, 容量: 160, 底面: false }),
  花箱: Object.freeze({ 族: '木材', 宽: 1.05, 高: 0.52, 深: 0.52, 抬升: 0.26, 容量: 200, 底面: false }),
  遮阳篷: Object.freeze({ 族: '木材', 宽: 2.4, 高: 0.14, 深: 1.1, 抬升: 0, 容量: 200, 底面: false }),
  霓虹招牌: Object.freeze({ 族: '金属', 宽: 2.2, 高: 0.8, 深: 0.1, 抬升: 0, 容量: 160, 底面: false }),
  井盖: Object.freeze({ 族: '金属', 宽: 0.56, 高: 0.05, 深: 0.56, 抬升: 0.025, 容量: 300, 底面: false }),
  地贴: Object.freeze({ 族: '混凝土', 宽: 1.5, 高: 0.03, 深: 1.5, 抬升: 0.015, 容量: 140, 底面: false }),
  围挡: Object.freeze({ 族: '木材', 宽: 1.8, 高: 1.1, 深: 0.12, 抬升: 0.55, 容量: 100, 底面: false }),
  交通标志牌: Object.freeze({ 族: '金属', 宽: 0.62, 高: 2.3, 深: 0.1, 抬升: 1.15, 容量: 180, 底面: false })
});

export const 街面密度倍率表: Readonly<Record<画质档位, number>> = Object.freeze({
  low: 0.4,
  medium: 0.72,
  high: 1
});

export const 街面基准密度 = 1.0;
export const 街面道具半径米 = 40;
export const 街面道具下限 = Object.freeze({ 每百平米: 0.55 });

export function 取街面密度(档位: 画质档位): number {
  return 街面密度倍率表[档位] ?? 街面密度倍率表.medium;
}

export function 由倍率判档(倍率: number): 画质档位 {
  const 值 = Number(倍率);
  if (!Number.isFinite(值)) return 'medium';
  if (值 <= 0.56) return 'low';
  if (值 <= 0.74) return 'medium';
  return 'high';
}

export interface 街面道具项 {
  类型: string;
  x: number;
  z: number;
}

export interface 街面道具计数结果 {
  总数: number;
  种类: string[];
  每百平米: number;
}

export function 统计街面道具(明细: readonly 街面道具项[], 中心: { x: number; z: number }, 半径 = 街面道具半径米, 面积 = 半径 * 2 * 半径 * 2): 街面道具计数结果 {
  const 命中 = 明细.filter((项) => Number.isFinite(项.x) && Number.isFinite(项.z) && Math.hypot(项.x - 中心.x, 项.z - 中心.z) <= 半径);
  const 面积百平 = Math.max(1, 面积) / 100;
  return { 总数: 命中.length, 种类: [...new Set(命中.map((项) => 项.类型))], 每百平米: 命中.length / 面积百平 };
}

export const 立面细节种类表: readonly string[] = Object.freeze([
  '窗格', '窗框竖梃', '窗台', '楼层线', '檐口', '遮阳篷', '店面雨棚', '招牌', '防火梯', '壁挂空调', '落水管', '屋顶水塔'
]);

export const 近景细节下限 = 8;

export function 近景细节达标(种类: readonly string[]): boolean {
  return new Set(种类).size >= 近景细节下限;
}
