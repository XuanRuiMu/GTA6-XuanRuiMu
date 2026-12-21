export type 预约阶段 = '前往' | '停车';

export type 预约状态 = Readonly<{ 目标: Readonly<{ x: number; z: number }>; 阶段: 预约阶段 }>;

export const 预约到达米 = 10;
export const 预约超时秒 = 40;

export function 预约权重系数(车x: number, 车z: number, 出口x: number, 出口z: number, 目标x: number, 目标z: number): number {
  const dx = 目标x - 车x;
  const dz = 目标z - 车z;
  const tx = 出口x - 车x;
  const tz = 出口z - 车z;
  const dot = (dx * tx + dz * tz) / (Math.hypot(dx, dz) * Math.hypot(tx, tz) + 1e-6);
  return dot > 0.25 ? 6 : dot > -0.25 ? 1 : 0.02;
}

export function 预约到位(车: { x: number; z: number }, 目标: { x: number; z: number }): boolean {
  return Math.hypot(Number(车.x) - Number(目标.x), Number(车.z) - Number(目标.z)) <= 预约到达米;
}

export function 预约超时(已过秒: number): boolean {
  return Number(已过秒) >= 预约超时秒;
}

export function 清预约(车: { 预约?: 预约状态 | null } | null | undefined): void {
  if (车) 车.预约 = null;
}
