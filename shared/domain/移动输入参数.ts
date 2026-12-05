export const 移动输入过期默认毫秒 = 800;

export const 移动输入过期范围 = Object.freeze({ 最小: 200, 最大: 5000, 步长: 50 });

export function 夹移动输入过期毫秒(值: unknown): number {
  const 数 = Number(值);
  if (!Number.isFinite(数)) return 移动输入过期默认毫秒;
  const { 最小, 最大, 步长 } = 移动输入过期范围;
  return Math.round(Math.max(最小, Math.min(最大, 数)) / 步长) * 步长;
}

export function 输入已过期(最近输入时刻: number, 现在: number, 过期毫秒 = 移动输入过期默认毫秒): boolean {
  const 上限 = 夹移动输入过期毫秒(过期毫秒);
  if (!Number.isFinite(最近输入时刻)) return 最近输入时刻 !== Number.POSITIVE_INFINITY;
  if (!Number.isFinite(现在)) return false;
  return 现在 - 最近输入时刻 > 上限;
}
