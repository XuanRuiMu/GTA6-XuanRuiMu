export type 世界点 = { x: number; z: number };
export type 世界多边形 = readonly 世界点[];
export type 世界包围盒 = { minX: number; maxX: number; minZ: number; maxZ: number };

export function 点在多边形内(多边形: 世界多边形, x: number, z: number): boolean {
  let 内 = false;
  for (let i = 0, j = 多边形.length - 1; i < 多边形.length; j = i++) {
    const 甲 = 多边形[i];
    const 乙 = 多边形[j];
    if ((甲.z > z) !== (乙.z > z) && x < ((乙.x - 甲.x) * (z - 甲.z)) / (乙.z - 甲.z) + 甲.x) 内 = !内;
  }
  return 内;
}

export function 点在多边形集合内(多边形表: readonly 世界多边形[], x: number, z: number): boolean {
  let 内 = false;
  for (const 多边形 of 多边形表) if (点在多边形内(多边形, x, z)) 内 = !内;
  return 内;
}

export function 多边形有向面积(多边形: 世界多边形): number {
  let 和 = 0;
  for (let i = 0, j = 多边形.length - 1; i < 多边形.length; j = i++) {
    const 甲 = 多边形[j];
    const 乙 = 多边形[i];
    和 += 甲.x * 乙.z - 乙.x * 甲.z;
  }
  return 和 / 2;
}

export function 多边形面积(多边形: 世界多边形): number {
  return Math.abs(多边形有向面积(多边形));
}

export function 多边形包围盒(多边形: 世界多边形): 世界包围盒 {
  let minX = Infinity;
  let maxX = -Infinity;
  let minZ = Infinity;
  let maxZ = -Infinity;
  for (const 点 of 多边形) {
    minX = Math.min(minX, 点.x);
    maxX = Math.max(maxX, 点.x);
    minZ = Math.min(minZ, 点.z);
    maxZ = Math.max(maxZ, 点.z);
  }
  return { minX, maxX, minZ, maxZ };
}

export function 多边形集合面积(陆地: readonly 世界多边形[], 孔洞: readonly 世界多边形[] = []): number {
  let 和 = 0;
  for (const 多边形 of 陆地) 和 += 多边形面积(多边形);
  for (const 多边形 of 孔洞) 和 -= 多边形面积(多边形);
  return 和;
}

export function 点到线段距离(x: number, z: number, 甲: 世界点, 乙: 世界点): number {
  const dx = 乙.x - 甲.x;
  const dz = 乙.z - 甲.z;
  const 长2 = dx * dx + dz * dz;
  const t = 长2 > 0 ? Math.max(0, Math.min(1, ((x - 甲.x) * dx + (z - 甲.z) * dz) / 长2)) : 0;
  return Math.hypot(x - 甲.x - dx * t, z - 甲.z - dz * t);
}

export function 矩形多边形(minX: number, maxX: number, minZ: number, maxZ: number): 世界多边形 {
  return Object.freeze([
    Object.freeze({ x: minX, z: minZ }),
    Object.freeze({ x: maxX, z: minZ }),
    Object.freeze({ x: maxX, z: maxZ }),
    Object.freeze({ x: minX, z: maxZ })
  ]);
}

export function 扫描线海岸线段(多边形表: readonly 世界多边形[], 步长米 = 20): number[][] {
  const 段: number[][] = [];
  for (const 多边形 of 多边形表) {
    for (let i = 0; i < 多边形.length; i++) {
      const 甲 = 多边形[i];
      const 乙 = 多边形[(i + 1) % 多边形.length];
      if (甲.z === 乙.z) continue;
      const 最小Z = Math.min(甲.z, 乙.z);
      const 最大Z = Math.max(甲.z, 乙.z);
      const 取X = (z: number): number => 甲.x + ((z - 甲.z) * (乙.x - 甲.x)) / (乙.z - 甲.z);
      const 首格 = Math.ceil(最小Z / 步长米) * 步长米;
      if (首格 > 最小Z) {
        const 止 = Math.min(首格, 最大Z);
        if (止 > 最小Z) 段.push([最小Z, 止, 取X(最小Z), 最小Z, 取X(止), 止]);
      }
      for (let z = Math.max(首格, 最小Z); z < 最大Z; z += 步长米) {
        const 止 = Math.min(z + 步长米, 最大Z);
        段.push([z, 止, 取X(z), z, 取X(止), 止]);
      }
    }
  }
  段.sort((甲, 乙) => 甲[0] - 乙[0] || 甲[2] - 乙[2] || 甲[1] - 乙[1]);
  return 段;
}

export function 线段交点(甲起: 世界点, 甲止: 世界点, 乙起: 世界点, 乙止: 世界点): 世界点 | null {
  const 甲x = 甲止.x - 甲起.x;
  const 甲z = 甲止.z - 甲起.z;
  const 乙x = 乙止.x - 乙起.x;
  const 乙z = 乙止.z - 乙起.z;
  const 分母 = 甲x * 乙z - 甲z * 乙x;
  if (Math.abs(分母) < 1e-12) return null;
  const t = ((乙起.x - 甲起.x) * 乙z - (乙起.z - 甲起.z) * 乙x) / 分母;
  const u = ((乙起.x - 甲起.x) * 甲z - (乙起.z - 甲起.z) * 甲x) / 分母;
  if (t < 0 || t > 1 || u < 0 || u > 1) return null;
  return { x: 甲起.x + 甲x * t, z: 甲起.z + 甲z * t };
}
