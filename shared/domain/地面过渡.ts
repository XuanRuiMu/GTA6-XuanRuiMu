export const 台地过渡带米 = 3.0;

export type 地面矩形 = { minX: number; maxX: number; minZ: number; maxZ: number } | null | undefined;

export function 台地高度(x: number, z: number, 矩形: 地面矩形, 顶高: number, 带 = 台地过渡带米): number | null {
  if (!矩形 || !Number.isFinite(x) || !Number.isFinite(z) || !Number.isFinite(顶高) || !(带 > 0)) return null;
  const 内距 = Math.min(x - 矩形.minX, 矩形.maxX - x, z - 矩形.minZ, 矩形.maxZ - z);
  if (!Number.isFinite(内距) || 内距 <= -带) return null;
  const 比 = Math.max(0, Math.min(1, (内距 + 带) / (带 * 2)));
  return 顶高 * 比 * 比 * (3 - 2 * 比);
}

export function 台地单帧最大抬升米(顶高: number, 每帧行程米: number, 带 = 台地过渡带米): number {
  if (!Number.isFinite(顶高) || !Number.isFinite(每帧行程米) || !(带 > 0)) return 0;
  return Math.abs(顶高) * 1.5 * Math.abs(每帧行程米) / (带 * 2);
}
