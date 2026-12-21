export type 操控系数 = Readonly<{
  速度上限比例: number;
  加速度比例: number;
  抓地比例: number;
  制动比例: number;
  偏航: number;
  转向比例: number;
}>;

export type 调校倍率值 = Readonly<{ 极速: number; 加速度: number; 制动距离: number; 抓地: number; 耐久: number }>;

export type 车辆输入值 = Readonly<{ 油门: number; 刹车: number; 转向: number; 手刹?: boolean; 倒车?: boolean }>;

export const 满操控: 操控系数 = Object.freeze({
  速度上限比例: 1,
  加速度比例: 1,
  抓地比例: 1,
  制动比例: 1,
  偏航: 0,
  转向比例: 1
});

export const 抓地损毁下限 = 0.5;
export const 制动能力下限 = 0.1;

function 限幅(值: number, 下限: number, 上限: number, 兜底: number): number {
  const 数 = Number(值);
  if (!Number.isFinite(数)) return 兜底;
  return Math.max(下限, Math.min(上限, 数));
}

export function 取操控系数(源: Partial<操控系数> | null | undefined): 操控系数 {
  const 表 = 源 && typeof 源 === 'object' ? 源 : {};
  return {
    速度上限比例: 限幅(表.速度上限比例 as number, 0.35, 1, 1),
    加速度比例: 限幅(表.加速度比例 as number, 0.5, 1, 1),
    抓地比例: 限幅(表.抓地比例 as number, 抓地损毁下限, 1, 1),
    制动比例: 限幅(表.制动比例 as number, 制动能力下限, 1, 1),
    偏航: Number.isFinite(Number(表.偏航)) ? Number(表.偏航) : 0,
    转向比例: 限幅(表.转向比例 as number, 0.5, 1, 1)
  };
}

export function 损伤抓地上限(上限: number, 操控: Partial<操控系数> | null | undefined): number {
  const 基 = Number.isFinite(Number(上限)) ? Math.max(0, Number(上限)) : 0;
  return 基 * Math.max(抓地损毁下限, 取操控系数(操控).抓地比例);
}

export function 组装损伤倍率(倍率基础: 调校倍率值, 操控: Partial<操控系数> | null | undefined): 调校倍率值 {
  const 系 = 取操控系数(操控);
  if (系.抓地比例 === 1 && 系.制动比例 === 1 && 系.加速度比例 === 1) return 倍率基础;
  const 基 = 倍率基础 && typeof 倍率基础 === 'object' ? 倍率基础 : { 极速: 1, 加速度: 1, 制动距离: 1, 抓地: 1, 耐久: 1 };
  return Object.freeze({
    极速: 基.极速,
    耐久: 基.耐久,
    加速度: 基.加速度 * 系.加速度比例,
    抓地: 基.抓地 * 系.抓地比例,
    制动距离: 基.制动距离 / Math.max(制动能力下限, 系.制动比例)
  });
}

export function 组装损伤输入<T extends 车辆输入值>(输入: T, 操控: Partial<操控系数> | null | undefined): T {
  const 系 = 取操控系数(操控);
  if (系.转向比例 >= 1 || !输入) return 输入;
  const 转向 = Number.isFinite(Number(输入.转向)) ? Number(输入.转向) * 系.转向比例 : 0;
  return Object.freeze({ ...输入, 转向 }) as T;
}
