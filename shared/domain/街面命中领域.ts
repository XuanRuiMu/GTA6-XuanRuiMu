export const 街面命中参数 = Object.freeze({
  行人半径: 0.5,
  行人最低高: 0.2,
  行人最高高: 1.8,
  车长半: 2.2,
  车宽半: 0.95,
  车顶高: 1.7,
  枪击冲击: 12,
  射程: 140
});

export const 街面击杀上报冷却毫秒 = 600;

export type 三维点 = { x?: unknown; y?: unknown; z?: unknown } | null | undefined;
export type 单位方向 = { x: number; y: number; z: number };

export type 街面命中 = { 距离: number; x: number; y: number; z: number };

export function 归一化方向(方向: 三维点): 单位方向 | null {
  if (!方向) return null;
  const x = Number(方向.x);
  const y = Number(方向.y);
  const z = Number(方向.z);
  if (!Number.isFinite(x) || !Number.isFinite(y) || !Number.isFinite(z)) return null;
  const 长 = Math.hypot(x, y, z);
  if (!(长 > 1e-6)) return null;
  return { x: x / 长, y: y / 长, z: z / 长 };
}

export function 射线命中行人(起点: 三维点, 方向: 三维点, 行人: { x?: unknown; z?: unknown } | null | undefined, 最远 = Infinity): 街面命中 | null {
  if (!起点 || !行人) return null;
  const 单位 = 归一化方向(方向);
  if (!单位) return null;
  const ox = Number(起点.x);
  const oy = Number(起点.y);
  const oz = Number(起点.z);
  const px = Number(行人.x);
  const pz = Number(行人.z);
  if (!Number.isFinite(ox) || !Number.isFinite(oy) || !Number.isFinite(oz) || !Number.isFinite(px) || !Number.isFinite(pz)) return null;
  const 横向平方 = 单位.x * 单位.x + 单位.z * 单位.z;
  if (横向平方 < 1e-8) return null;
  const 距离 = ((px - ox) * 单位.x + (pz - oz) * 单位.z) / 横向平方;
  if (!(距离 > 0) || 距离 > 最远) return null;
  const 横距 = Math.hypot(ox + 单位.x * 距离 - px, oz + 单位.z * 距离 - pz);
  if (横距 > 街面命中参数.行人半径) return null;
  const y = oy + 单位.y * 距离;
  if (y < 街面命中参数.行人最低高 || y > 街面命中参数.行人最高高) return null;
  return { 距离, x: ox + 单位.x * 距离, y, z: oz + 单位.z * 距离 };
}

export function 射线命中车体(起点: 三维点, 方向: 三维点, 车: { x?: unknown; z?: unknown; yaw?: unknown } | null | undefined, 最远 = Infinity): (街面命中 & { 法向前: number; 法向侧: number }) | null {
  if (!起点 || !车) return null;
  const 单位 = 归一化方向(方向);
  if (!单位) return null;
  const ox = Number(起点.x);
  const oy = Number(起点.y);
  const oz = Number(起点.z);
  const cx = Number(车.x);
  const cz = Number(车.z);
  const yaw = Number(车.yaw);
  if (!Number.isFinite(ox) || !Number.isFinite(oy) || !Number.isFinite(oz) || !Number.isFinite(cx) || !Number.isFinite(cz)) return null;
  const 角 = Number.isFinite(yaw) ? yaw : 0;
  const sin = Math.sin(角);
  const cos = Math.cos(角);
  const 起点前 = (ox - cx) * sin + (oz - cz) * cos;
  const 起点侧 = (ox - cx) * cos - (oz - cz) * sin;
  const 方向前 = 单位.x * sin + 单位.z * cos;
  const 方向侧 = 单位.x * cos - 单位.z * sin;
  let 近 = 0;
  let 远 = 最远;
  for (const [原点, 分量, 半径] of [[起点前, 方向前, 街面命中参数.车长半], [起点侧, 方向侧, 街面命中参数.车宽半]] as const) {
    if (Math.abs(分量) < 1e-9) {
      if (Math.abs(原点) > 半径) return null;
      continue;
    }
    const 甲 = (-半径 - 原点) / 分量;
    const 乙 = (半径 - 原点) / 分量;
    近 = Math.max(近, Math.min(甲, 乙));
    远 = Math.min(远, Math.max(甲, 乙));
    if (近 > 远) return null;
  }
  if (!(近 > 0) || 近 > 最远) return null;
  const y = oy + 单位.y * 近;
  if (y < 0 || y > 街面命中参数.车顶高) return null;
  return { 距离: 近, x: ox + 单位.x * 近, y, z: oz + 单位.z * 近, 法向前: -方向前, 法向侧: -方向侧 };
}
