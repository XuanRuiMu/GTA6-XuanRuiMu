export type 平面位置 = { x: number; z: number };

export function 安全平面位置(位: Partial<{ x: number; y: number; z: number }> | null | undefined): 平面位置 | null {
  if (!位) return null;
  const x = Number(位.x), z = Number(位.z);
  if (!Number.isFinite(x) || !Number.isFinite(z)) return null;
  return { x, z };
}
