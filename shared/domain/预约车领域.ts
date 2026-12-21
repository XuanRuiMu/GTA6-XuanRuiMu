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

export type 预约边几何 = Readonly<{ x0: number; z0: number; dx: number; dz: number; len?: number }>;

function 边向与全长(边: 预约边几何): { 单位x: number; 单位z: number; 全长: number } | null {
  const 向x = Number(边.dx);
  const 向z = Number(边.dz);
  const 模 = Math.hypot(向x, 向z);
  if (!(模 > 1e-6)) return null;
  const 声明长 = Number((边 as { len?: number }).len);
  const 全长 = Number.isFinite(声明长) && 声明长 > 0 ? 声明长 : 模;
  return { 单位x: 向x / 模, 单位z: 向z / 模, 全长 };
}

export function 预约沿边投影(边: 预约边几何, x: number, z: number): number {
  const 向 = 边向与全长(边);
  if (!向) return 0;
  const 沿 = (Number(x) - Number(边.x0)) * 向.单位x + (Number(z) - Number(边.z0)) * 向.单位z;
  return Math.max(0, Math.min(向.全长, 沿));
}

export function 预约点到边距离(边: 预约边几何, x: number, z: number): number {
  const 起x = Number(边.x0);
  const 起z = Number(边.z0);
  const 向 = 边向与全长(边);
  if (!向) return Math.hypot(起x - Number(x), 起z - Number(z));
  const s = 预约沿边投影(边, x, z);
  return Math.hypot(起x + 向.单位x * s - Number(x), 起z + 向.单位z * s - Number(z));
}

export function 预约就近边<边 extends 预约边几何>(边们: readonly 边[], x: number, z: number): 边 | null {
  let 最佳: 边 | null = null;
  let 最佳距 = Infinity;
  for (const 边 of 边们) {
    const 距 = 预约点到边距离(边, x, z);
    if (距 < 最佳距) {
      最佳距 = 距;
      最佳 = 边;
    }
  }
  return 最佳;
}

export function 预约找路径<边>(起: 边, 终: 边, 后继: (边: 边) => readonly 边[]): 边[] | null {
  if (起 === 终) return [];
  const 来路 = new Map<边, 边 | null>([[起, null]]);
  const 队列: 边[] = [起];
  while (队列.length > 0 && 来路.size < 4096) {
    const 当前 = 队列.shift() as 边;
    for (const 下一 of 后继(当前)) {
      if (来路.has(下一)) continue;
      来路.set(下一, 当前);
      if (下一 === 终) {
        const 路径: 边[] = [];
        let 游标: 边 | null = 下一;
        while (游标 && 游标 !== 起) {
          路径.unshift(游标);
          游标 = 来路.get(游标) ?? null;
        }
        return 路径;
      }
      队列.push(下一);
    }
  }
  return null;
}
