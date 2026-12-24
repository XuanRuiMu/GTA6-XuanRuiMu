import { 区域表, 区域索引, 取区域, 取子区, 世界边界, type 区域id, type 生态参数 } from './区域表.js';
import { 点在多边形集合内, 多边形集合面积, 多边形包围盒, 线段交点, type 世界多边形, type 世界点 } from './世界几何.js';
import { 区域骨架数据表, 世界种子, 区块尺寸, type 骨架地标, type 路网骨架 } from './世界骨架数据.js';
import { 道路表, 东西道路X, 东西道路Z, 世界桥梁表 } from './世界路网.js';

export type { 骨架地标, 路网骨架 } from './世界骨架数据.js';
export { 世界种子, 区块尺寸 } from './世界骨架数据.js';

export type 区块类型 = '陆地' | '海岸' | '水域' | '混合';

export type 区块元 = {
  x: number;
  z: number;
  区域id: 区域id;
  子区id: string;
  类型: 区块类型;
  bounds: { minX: number; maxX: number; minZ: number; maxZ: number };
};

export type 区域骨架 = {
  id: 区域id;
  子区序列: Array<ReturnType<typeof 取子区>>;
  陆地轮廓: readonly 世界多边形[];
  水域孔洞: readonly 世界多边形[];
  沙滩带: readonly 世界多边形[];
  高程控制点: ReadonlyArray<{ x: number; z: number; 高度米: number }>;
  路网骨架: 路网骨架;
  运河: ReadonlyArray<readonly 世界点[]>;
  地标序列: readonly 骨架地标[];
  生态: 生态参数;
  密度倍率: number;
};

export type 世界骨架 = {
  版本: 2;
  种子: number;
  世界边界: typeof 世界边界;
  区块尺寸: number;
  区域序列: 区域骨架[];
  区块表: 区块元[];
};

const 区块列数 = Math.ceil((世界边界.最大X - 世界边界.最小X) / 区块尺寸);
const 区块行数 = Math.ceil((世界边界.最大Z - 世界边界.最小Z) / 区块尺寸);

export function 区块坐标(x: number, z: number): { ix: number; iz: number } | null {
  if (!Number.isFinite(x) || !Number.isFinite(z)) return null;
  const ix = Math.floor((x - 世界边界.最小X) / 区块尺寸);
  const iz = Math.floor((z - 世界边界.最小Z) / 区块尺寸);
  if (ix < 0 || iz < 0 || ix >= 区块列数 || iz >= 区块行数) return null;
  return { ix, iz };
}

export function 区块边界(ix: number, iz: number): { minX: number; maxX: number; minZ: number; maxZ: number } {
  const minX = 世界边界.最小X + ix * 区块尺寸;
  const minZ = 世界边界.最小Z + iz * 区块尺寸;
  return {
    minX,
    maxX: Math.min(minX + 区块尺寸, 世界边界.最大X),
    minZ,
    maxZ: Math.min(minZ + 区块尺寸, 世界边界.最大Z)
  };
}

function 区域陆地(区域id: 区域id): { 陆地: readonly 世界多边形[]; 孔洞: readonly 世界多边形[] } {
  const 数据 = 区域骨架数据表[区域id];
  return { 陆地: 数据.陆地轮廓, 孔洞: 数据.水域孔洞 };
}

export function 是骨架陆地(x: number, z: number): boolean {
  const 区域 = 取区域(x, z);
  if (!区域) return false;
  const { 陆地, 孔洞 } = 区域陆地(区域.id);
  return 点在多边形集合内(陆地, x, z) && !点在多边形集合内(孔洞, x, z);
}

export function 是骨架水域(x: number, z: number): boolean {
  if (!Number.isFinite(x) || !Number.isFinite(z)) return false;
  if (x < 世界边界.最小X || x > 世界边界.最大X || z < 世界边界.最小Z || z > 世界边界.最大Z) return false;
  return !是骨架陆地(x, z);
}

function 区块类型(区域id: 区域id, bounds: { minX: number; maxX: number; minZ: number; maxZ: number }): 区块类型 {
  const { 陆地, 孔洞 } = 区域陆地(区域id);
  let 陆 = 0;
  let 总 = 0;
  for (let i = 0; i < 5; i++) {
    for (let j = 0; j < 5; j++) {
      const x = bounds.minX + ((i + 0.5) / 5) * (bounds.maxX - bounds.minX);
      const z = bounds.minZ + ((j + 0.5) / 5) * (bounds.maxZ - bounds.minZ);
      const 是陆 = 点在多边形集合内(陆地, x, z) && !点在多边形集合内(孔洞, x, z);
      if (是陆) 陆 += 1;
      总 += 1;
    }
  }
  if (陆 === 0) return '水域';
  if (陆 === 总) return '陆地';
  return 陆 / 总 >= 0.2 ? '海岸' : '混合';
}

function 建区块表(): 区块元[] {
  const 表: 区块元[] = [];
  for (let iz = 0; iz < 区块行数; iz++) {
    for (let ix = 0; ix < 区块列数; ix++) {
      const bounds = 区块边界(ix, iz);
      const cx = (bounds.minX + bounds.maxX) / 2;
      const cz = (bounds.minZ + bounds.maxZ) / 2;
      const 区域 = 取区域(cx, cz);
      if (!区域) continue;
      const 子区 = 取子区(cx, cz);
      表.push(Object.freeze({
        x: ix,
        z: iz,
        区域id: 区域.id,
        子区id: 子区?.id ?? '',
        类型: 区块类型(区域.id, bounds),
        bounds: Object.freeze(bounds)
      }));
    }
  }
  return 表;
}

const 区块表缓存 = 建区块表();
const 区块索引 = new Map(区块表缓存.map(块 => [`${块.x},${块.z}`, 块]));

export function 取区块元(x: number, z: number): 区块元 | null {
  const 坐标 = 区块坐标(x, z);
  if (!坐标) return null;
  return 区块索引.get(`${坐标.ix},${坐标.iz}`) ?? null;
}

export function 取区块元按索引(ix: number, iz: number): 区块元 | null {
  return 区块索引.get(`${ix},${iz}`) ?? null;
}

export function 全部区块(): readonly 区块元[] {
  return 区块表缓存;
}

export function 区块列行(): { 列: number; 行: number } {
  return { 列: 区块列数, 行: 区块行数 };
}

type 区域矩形 = { minX: number; maxX: number; minZ: number; maxZ: number };

function 点在矩形内(矩形: 区域矩形, x: number, z: number): boolean {
  return x >= 矩形.minX && x <= 矩形.maxX && z >= 矩形.minZ && z <= 矩形.maxZ;
}

function 线段交矩形(甲: 世界点, 乙: 世界点, 矩形: 区域矩形): boolean {
  if (点在矩形内(矩形, 甲.x, 甲.z) || 点在矩形内(矩形, 乙.x, 乙.z)) return true;
  const 边们: Array<[世界点, 世界点]> = [
    [{ x: 矩形.minX, z: 矩形.minZ }, { x: 矩形.maxX, z: 矩形.minZ }],
    [{ x: 矩形.maxX, z: 矩形.minZ }, { x: 矩形.maxX, z: 矩形.maxZ }],
    [{ x: 矩形.maxX, z: 矩形.maxZ }, { x: 矩形.minX, z: 矩形.maxZ }],
    [{ x: 矩形.minX, z: 矩形.maxZ }, { x: 矩形.minX, z: 矩形.minZ }]
  ];
  return 边们.some(([丙, 丁]) => 线段交点(甲, 乙, 丙, 丁) !== null);
}

type 路网派生 = {
  次干道: ReadonlyArray<readonly 世界点[]>;
  土路: ReadonlyArray<readonly 世界点[]>;
  隧道: ReadonlyArray<readonly 世界点[]>;
  赛道: ReadonlyArray<readonly 世界点[]>;
};

let 路网派生缓存: 路网派生 | null = null;

function 取路网派生(): 路网派生 {
  if (路网派生缓存) return 路网派生缓存;
  const 次干道线: ReadonlyArray<readonly 世界点[]> = Object.freeze([
    ...东西道路X.slice(0, -1).map((x, i) => Object.freeze([{ x: (x + 东西道路X[i + 1]) / 2, z: 世界边界.最小Z }, { x: (x + 东西道路X[i + 1]) / 2, z: 世界边界.最大Z }])),
    ...东西道路Z.slice(0, -1).map((z, i) => Object.freeze([{ x: 世界边界.最小X, z: (z + 东西道路Z[i + 1]) / 2 }, { x: 世界边界.最大X, z: (z + 东西道路Z[i + 1]) / 2 }]))
  ]);
  const 土路路面 = new Set(['土路', '砂石']);
  const 土路线: ReadonlyArray<readonly 世界点[]> = Object.freeze(次干道线.filter(线 => {
    const 中x = (线[0].x + 线[1].x) / 2;
    const 中z = (线[0].z + 线[1].z) / 2;
    const 区域 = 取区域(中x, 中z);
    return 区域 !== null && 土路路面.has(区域.生态参数.路面);
  }));
  const 隧道线: Array<readonly 世界点[]> = [];
  const 孔洞们 = 区域表.flatMap(区域 => 区域骨架数据表[区域.id].水域孔洞);
  for (const 道 of 东西道路X) {
    for (const 孔 of 孔洞们) {
      const 盒 = 多边形包围盒(孔);
      if (道 > 盒.minX && 道 < 盒.maxX) 隧道线.push(Object.freeze([{ x: 道, z: 盒.minZ }, { x: 道, z: 盒.maxZ }]));
    }
  }
  for (const 街 of 东西道路Z) {
    for (const 孔 of 孔洞们) {
      const 盒 = 多边形包围盒(孔);
      if (街 > 盒.minZ && 街 < 盒.maxZ) 隧道线.push(Object.freeze([{ x: 盒.minX, z: 街 }, { x: 盒.maxX, z: 街 }]));
    }
  }
  const 赛道环 = (x0: number, x1: number, z0: number, z1: number): readonly 世界点[] => Object.freeze([
    { x: x0, z: z0 }, { x: x1, z: z0 }, { x: x1, z: z1 }, { x: x0, z: z1 }, { x: x0, z: z0 }
  ]);
  const 赛道线: ReadonlyArray<readonly 世界点[]> = Object.freeze([
    赛道环(东西道路X[9], 东西道路X[10], 东西道路Z[13], 东西道路Z[14]),
    赛道环(东西道路X[10], 东西道路X[11], 东西道路Z[17], 东西道路Z[18]),
    赛道环(东西道路X[9], 东西道路X[10], 东西道路Z[8], 东西道路Z[9]),
    Object.freeze([{ x: -1800, z: -3300 }, { x: -1400, z: -3300 }, { x: -1400, z: -3100 }, { x: -1800, z: -3100 }, { x: -1800, z: -3300 }])
  ]);
  路网派生缓存 = { 次干道: 次干道线, 土路: 土路线, 隧道: Object.freeze(隧道线), 赛道: 赛道线 };
  return 路网派生缓存;
}

function 建路网骨架(区域id: 区域id): 路网骨架 {
  const bounds = 区域索引.get(区域id)!.bounds;
  const 派生 = 取路网派生();
  const 取线 = (线们: ReadonlyArray<readonly 世界点[]>): ReadonlyArray<readonly 世界点[]> => 线们
    .filter(线 => 线.some((点, 序) => 序 + 1 < 线.length && 线段交矩形(点, 线[序 + 1], bounds)))
    .map(线 => Object.freeze(线.map(点 => Object.freeze({ ...点 }))));
  return {
    主干道: 取线(道路表.map(道路 => 道路.pts)),
    次干道: 取线(派生.次干道),
    土路: 取线(派生.土路),
    赛道: 取线(派生.赛道),
    桥: 世界桥梁表.filter(桥 => 线段交矩形(桥.起, 桥.止, bounds)).map(桥 => Object.freeze({ id: 桥.id, 起: Object.freeze({ ...桥.起 }), 止: Object.freeze({ ...桥.止 }), 宽: 桥.宽, 类型: 桥.类型 })),
    隧道: 取线(派生.隧道)
  };
}

export function 取区域骨架(区域id: 区域id): 区域骨架 {
  const 数据 = 区域骨架数据表[区域id];
  const 区域 = 区域索引.get(区域id)!;
  return {
    id: 区域id,
    子区序列: 区域.子区序列.map(子区 => 取子区((子区.矩形.minX + 子区.矩形.maxX) / 2, (子区.矩形.minZ + 子区.矩形.maxZ) / 2)),
    陆地轮廓: 数据.陆地轮廓,
    水域孔洞: 数据.水域孔洞,
    沙滩带: 数据.沙滩带,
    高程控制点: 数据.高程控制点,
    路网骨架: 建路网骨架(区域id),
    运河: 数据.运河,
    地标序列: 数据.地标序列,
    生态: 数据.生态,
    密度倍率: 数据.密度倍率
  };
}

export function 生成骨架(): 世界骨架 {
  return {
    版本: 2,
    种子: 世界种子,
    世界边界: { ...世界边界 },
    区块尺寸,
    区域序列: 区域表.map(区域 => 取区域骨架(区域.id)),
    区块表: 区块表缓存.map(块 => ({ ...块, bounds: { ...块.bounds } }))
  };
}

export function 全部地标(): readonly 骨架地标[] {
  return 区域表.flatMap(区域 => 区域骨架数据表[区域.id].地标序列);
}

const 地标索引 = new Map(全部地标().map(地标 => [地标.id, 地标]));

export function 取地标(id: unknown): 骨架地标 | null {
  return typeof id === 'string' ? 地标索引.get(id) ?? null : null;
}

export function 区域陆地面积(区域id: 区域id): number {
  const 数据 = 区域骨架数据表[区域id];
  return 多边形集合面积(数据.陆地轮廓, 数据.水域孔洞);
}

export function 世界陆地面积(): number {
  return 区域表.reduce((和, 区域) => 和 + 区域陆地面积(区域.id), 0);
}

export function 骨架序列化(): string {
  return JSON.stringify(生成骨架());
}
