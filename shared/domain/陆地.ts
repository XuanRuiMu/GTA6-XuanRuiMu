export type 顶点 = { x: number; z: number };
export type 多边形 = ReadonlyArray<顶点>;
export type 岸线 = { westX: number; eastX: number };

export function 点在多边形内(多边形: 多边形, x: number, z: number): boolean {
  let 内 = false;
  for (let i = 0, j = 多边形.length - 1; i < 多边形.length; j = i++) {
    const a = 多边形[i];
    const b = 多边形[j];
    if ((a.z > z) !== (b.z > z) && x < ((b.x - a.x) * (z - a.z)) / (b.z - a.z) + a.x) 内 = !内;
  }
  return 内;
}

export function 在陆地内(x: number, z: number, 岸线: 岸线, 外围陆地: ReadonlyArray<多边形>, 岸线余量 = 8): boolean {
  if (x > 岸线.westX + 岸线余量 && x < 岸线.eastX - 岸线余量) return true;
  for (const 多边形 of 外围陆地) if (多边形.length > 2 && 点在多边形内(多边形, x, z)) return true;
  return false;
}

export type 岸线夹持 = { x: number; 命中岸边: boolean };

export function 岸线夹持(x: number, z: number, 岸线: 岸线, 外围陆地: ReadonlyArray<多边形>, 岸线余量 = 8): 岸线夹持 {
  if (在陆地内(x, z, 岸线, 外围陆地, 岸线余量)) return { x, 命中岸边: false };
  const 西界 = 岸线.westX + 岸线余量;
  const 东界 = 岸线.eastX - 岸线余量;
  if (x < 西界) return { x: 西界, 命中岸边: true };
  if (x > 东界) return { x: 东界, 命中岸边: true };
  return { x, 命中岸边: false };
}
