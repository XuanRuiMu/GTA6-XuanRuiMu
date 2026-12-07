import type { 材质族名 } from './材质族.js';
import type { 画质档位 } from './画质档.js';

export type 街面道具名 =
  | '垃圾桶'
  | '消防栓'
  | '邮筒'
  | '邮箱'
  | '报刊箱'
  | '报刊亭'
  | '长椅'
  | '路牌'
  | '交通锥'
  | '路障'
  | '施工路障'
  | '水马'
  | '临时围栏'
  | '停车计时器'
  | '立牌'
  | '花箱'
  | '花摊'
  | '鱼市摊'
  | '热狗摊'
  | '冰淇淋车'
  | '遮阳篷'
  | '遮阳伞'
  | '沙滩椅'
  | '冲浪板架'
  | '霓虹招牌'
  | '广告牌'
  | 'LED屏'
  | '井盖'
  | '地贴'
  | '围挡'
  | '交通标志牌'
  | '路灯'
  | '自动售货机'
  | '公用电话'
  | '自行车架'
  | '护栏'
  | '集装箱堆'
  | '吊机'
  | '救生员塔'
  | '屋顶水箱'
  | '天线'
  | '空调机'
  | '晾衣绳'
  | '鸽笼';

export interface 碰撞体规格 {
  半径: number;
  高: number;
  可穿过: boolean;
}

export interface 街面道具规格 {
  族: 材质族名;
  宽: number;
  高: number;
  深: number;
  抬升: number;
  容量: number;
  底面: boolean;
  碰撞: 碰撞体规格;
}

function 规格(族: 材质族名, 宽: number, 高: number, 深: number, 抬升: number, 容量: number, 底面: boolean, 碰撞半径: number, 可穿过 = false): 街面道具规格 {
  return Object.freeze({
    族,
    宽,
    高,
    深,
    抬升,
    容量,
    底面,
    碰撞: Object.freeze({ 半径: 碰撞半径, 高: 抬升 * 2, 可穿过 })
  });
}

export const 街面道具表: Readonly<Record<街面道具名, 街面道具规格>> = Object.freeze({
  垃圾桶: 规格('金属', 0.42, 0.96, 0.42, 0.48, 260, false, 0.26),
  消防栓: 规格('金属', 0.28, 0.78, 0.28, 0.39, 200, false, 0.2),
  邮筒: 规格('金属', 0.34, 1.06, 0.32, 0.53, 90, false, 0.22),
  邮箱: 规格('金属', 0.46, 1.12, 0.36, 0.56, 90, false, 0.3),
  报刊箱: 规格('金属', 0.5, 0.94, 0.4, 0.47, 200, false, 0.3),
  报刊亭: 规格('木材', 2.2, 2.4, 1.6, 1.2, 24, true, 1.4),
  长椅: 规格('木材', 1.8, 0.46, 0.56, 0.23, 200, false, 0.9),
  路牌: 规格('金属', 0.1, 2.1, 0.1, 1.05, 240, false, 0.12),
  交通锥: 规格('金属', 0.34, 0.64, 0.34, 0.32, 120, false, 0.2),
  路障: 规格('混凝土', 1.9, 0.82, 0.46, 0.41, 120, false, 1),
  施工路障: 规格('塑料', 1.8, 1.05, 0.5, 0.53, 90, false, 0.95),
  水马: 规格('塑料', 1.4, 0.72, 0.45, 0.36, 90, false, 0.8),
  临时围栏: 规格('金属', 2.4, 1.5, 0.08, 0.75, 120, false, 1.25),
  停车计时器: 规格('金属', 0.14, 1.24, 0.14, 0.62, 200, false, 0.12),
  立牌: 规格('木材', 0.74, 1.08, 0.12, 0.54, 160, false, 0.4),
  花箱: 规格('木材', 1.05, 0.52, 0.52, 0.26, 200, false, 0.6),
  花摊: 规格('木材', 1.8, 1.5, 1.1, 0.75, 16, true, 1.1),
  鱼市摊: 规格('木材', 2.6, 1.4, 1.2, 0.7, 12, true, 1.5),
  热狗摊: 规格('金属', 1.9, 1.5, 1.2, 0.75, 16, true, 1.15),
  冰淇淋车: 规格('金属', 2.2, 2.1, 4.2, 0, 8, true, 1.6),
  遮阳篷: 规格('木材', 2.4, 0.14, 1.1, 0, 200, false, 1.3, true),
  遮阳伞: 规格('木材', 2.2, 2.3, 2.2, 1.15, 60, false, 0.3),
  沙滩椅: 规格('塑料', 0.68, 0.72, 0.78, 0.36, 160, false, 0.45),
  冲浪板架: 规格('木材', 1.6, 1.5, 0.5, 0.75, 24, false, 0.9),
  霓虹招牌: 规格('金属', 2.2, 0.8, 0.1, 0, 160, false, 1.1, true),
  广告牌: 规格('金属', 4.2, 3.2, 0.4, 0, 12, true, 2.2, true),
  LED屏: 规格('金属', 2.8, 1.8, 0.3, 2.6, 16, false, 1.4, true),
  井盖: 规格('金属', 0.56, 0.05, 0.56, 0.025, 300, false, 0.28, true),
  地贴: 规格('混凝土', 1.5, 0.03, 1.5, 0.015, 140, false, 0.7, true),
  围挡: 规格('木材', 1.8, 1.1, 0.12, 0.55, 100, false, 0.95),
  交通标志牌: 规格('金属', 0.62, 2.3, 0.1, 1.15, 180, false, 0.4),
  路灯: 规格('金属', 0.3, 6.2, 0.3, 3.1, 220, false, 0.2),
  自动售货机: 规格('金属', 0.9, 1.9, 0.7, 0.95, 40, false, 0.55),
  公用电话: 规格('金属', 0.4, 1.6, 0.4, 0.8, 30, false, 0.3),
  自行车架: 规格('金属', 1.8, 0.85, 0.5, 0.42, 60, false, 0.95),
  护栏: 规格('金属', 2.4, 1.05, 0.1, 0.52, 220, false, 1.25),
  集装箱堆: 规格('金属', 6.1, 5.2, 2.4, 2.6, 24, false, 3.4),
  吊机: 规格('金属', 6.5, 12, 6.5, 6, 4, false, 3.6),
  救生员塔: 规格('木材', 2.6, 3.2, 2.6, 1.6, 8, false, 1.5),
  屋顶水箱: 规格('木材', 2.4, 3.4, 2.4, 1.7, 24, false, 1.4),
  天线: 规格('金属', 0.6, 8.5, 0.6, 4.2, 40, false, 0.3),
  空调机: 规格('金属', 0.9, 0.6, 0.7, 0.3, 220, false, 0.5, true),
  晾衣绳: 规格('金属', 2.0, 1.9, 1.0, 0.95, 30, false, 1.0, true),
  鸽笼: 规格('木材', 0.9, 2.0, 0.9, 1.0, 20, false, 0.5)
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

export function 取街面规格(名: unknown): 街面道具规格 | null {
  if (typeof 名 !== 'string') return null;
  if (!Object.hasOwn(街面道具表, 名)) return null;
  return 街面道具表[名 as 街面道具名];
}

export function 取碰撞体(名: unknown): 碰撞体规格 | null {
  const 规格表 = 取街面规格(名);
  return 规格表 ? 规格表.碰撞 : null;
}

export function 规格合法(名: 街面道具名): boolean {
  const 项 = 街面道具表[名];
  if (!项) return false;
  const 正 = (值: number) => Number.isFinite(值) && 值 > 0;
  if (!正(项.宽) || !正(项.高) || !正(项.深)) return false;
  if (!Number.isFinite(项.抬升) || 项.抬升 < 0) return false;
  if (!正(项.容量)) return false;
  if (!正(项.碰撞.半径) || !Number.isFinite(项.碰撞.高)) return false;
  if (项.碰撞.半径 > Math.max(项.宽, 项.深) * 1.6 + 0.5) return false;
  return true;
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
