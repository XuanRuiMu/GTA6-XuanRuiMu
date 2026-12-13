export type 远景剔除档 = {
  全显米: number;
  全隐米: number;
};

export const 消防梯远景剔除: Readonly<远景剔除档> = Object.freeze({ 全显米: 50, 全隐米: 64 });
export const 水塔远景剔除: Readonly<远景剔除档> = Object.freeze({ 全显米: 165, 全隐米: 235 });

function 取米(值: unknown): number | null {
  const 数 = Number(值);
  return Number.isFinite(数) && 数 > 0 ? 数 : null;
}

export type 远景剔除配置 = 远景剔除档 | null | undefined;

function 取距平方(档: 远景剔除配置): { 起: number; 止: number } | null {
  const 全显 = 取米(档?.全显米);
  const 全隐 = 取米(档?.全隐米);
  if (全显 === null || 全隐 === null) return null;
  return { 起: Math.min(全显, 全隐) ** 2, 止: Math.max(全显, 全隐) ** 2 };
}

export function 取远景全显平方(档: 远景剔除配置): number {
  const 区间 = 取距平方(档);
  return 区间 ? 区间.起 : 0;
}

export function 取远景全隐平方(档: 远景剔除配置): number {
  const 区间 = 取距平方(档);
  return 区间 ? 区间.止 : 0;
}

export function 远景显示系数(距平方: number, 档: 远景剔除配置): number {
  const 区间 = 取距平方(档);
  const 距 = Number(距平方);
  if (!区间 || !Number.isFinite(距) || 距 <= 0) return 1;
  if (距 <= 区间.起) return 1;
  if (距 >= 区间.止) return 0;
  const 比 = (距 - 区间.起) / (区间.止 - 区间.起);
  return 1 - 比 * 比 * (3 - 2 * 比);
}
