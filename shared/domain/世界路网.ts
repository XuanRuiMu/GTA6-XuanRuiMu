import { 世界边界 } from './区域表.js';
import { 是骨架陆地 } from './世界骨架.js';
import type { 世界点 } from './世界几何.js';

export const 东西道路X: readonly number[] = Object.freeze([-4200, -3400, -2600, -1800, -1000, -400, 12, 700, 1400, 2200, 3000, 3800]);
export const 东西道路Z: readonly number[] = Object.freeze([-7800, -7000, -6200, -5400, -4600, -3800, -3000, -2200, -1400, -600, 8, 800, 1800, 2800, 3800, 4800, 5800, 6800, 7800]);

const 大道名称: readonly string[] = Object.freeze(['西岸大道', '群岛公路', '草河干线', '盖尔霍恩港道', '甘蔗路', '卡拉加山道', '罪恶大道', '棕榈大道', '海滨大道', '珊瑚大道', '海洋大道', '东岸大道']);
const 街道名称: readonly string[] = Object.freeze(['北岭街', '山湖街', '防火塔街', '林道街', '山口街', '湖岸街', '甘蔗田街', '糖厂街', '港区街', '小镇街', '草河街', '湿地街', '哈姆雷特街', '群岛北街', '礁盘街', 'Key Lento 街', '老城街', '灯塔街', 'Mile Zero 街']);

const 采样步长 = 10;

function 陆地段(固定轴: 'x' | 'z', 固定值: number, 最小: number, 最大: number): Array<[number, number]> {
  const 段: Array<[number, number]> = [];
  let 起: number | null = null;
  for (let 值 = 最小; 值 <= 最大; 值 += 采样步长) {
    const x = 固定轴 === 'x' ? 固定值 : 值;
    const z = 固定轴 === 'x' ? 值 : 固定值;
    const 陆 = 是骨架陆地(x, z);
    if (陆 && 起 === null) 起 = 值;
    if (!陆 && 起 !== null) {
      段.push([起, 值 - 采样步长]);
      起 = null;
    }
  }
  if (起 !== null) 段.push([起, 最大]);
  return 段.filter(([甲, 乙]) => 乙 - 甲 >= 40);
}

export type 大道段 = { z0: number; z1: number; dir: number; w: number; lanes: number };
export type 大道条目 = {
  id: string;
  x: number;
  name: string;
  short: string;
  dir: number;
  width: number;
  sidewalk: number;
  lanes: number;
  minZ: number;
  maxZ: number;
  segs: 大道段[];
  hasMedian: boolean;
  isSecondary: boolean;
  splitByCentralPark: boolean;
  isHighway: boolean;
};

export const 全部大道表: readonly 大道条目[] = Object.freeze(东西道路X.map((x, 序) => {
  const 段们 = 陆地段('x', x, 世界边界.最小Z, 世界边界.最大Z);
  const segs: 大道段[] = 段们.map(([z0, z1]) => ({ z0, z1, dir: 0, w: 28, lanes: 4 }));
  return Object.freeze({
    id: `x${序}`,
    x,
    name: 大道名称[序] ?? `大道${序}`,
    short: 大道名称[序] ?? `大道${序}`,
    dir: 0,
    width: 28,
    sidewalk: 5.2,
    lanes: 4,
    minZ: segs.length ? Math.min(...segs.map(段 => 段.z0)) : 0,
    maxZ: segs.length ? Math.max(...segs.map(段 => 段.z1)) : 0,
    segs,
    hasMedian: false,
    isSecondary: false,
    splitByCentralPark: false,
    isHighway: 序 === 0 || 序 === 11
  });
}));

export type 街道条目 = {
  number: number;
  name: string;
  short: string;
  z: number;
  isMajor: boolean;
  isTransverse: boolean;
  dir: number;
  width: number;
  westX: number;
  eastX: number;
  runs: Array<[number, number, number, number]>;
  splitByCentralPark: boolean;
};

export const 全部街道表: readonly 街道条目[] = Object.freeze(东西道路Z.map((z, 序) => {
  const 段们 = 陆地段('z', z, 世界边界.最小X, 世界边界.最大X);
  const runs: Array<[number, number, number, number]> = 段们.map(([x0, x1]) => [x0, x1, 1, 22]);
  return Object.freeze({
    number: 序 + 1,
    name: 街道名称[序] ?? `街道${序}`,
    short: 街道名称[序] ?? `街道${序}`,
    z,
    isMajor: 序 % 3 === 0,
    isTransverse: false,
    dir: 1,
    width: 22,
    westX: runs.length ? Math.min(...runs.map(段 => 段[0])) : 0,
    eastX: runs.length ? Math.max(...runs.map(段 => 段[1])) : 0,
    runs,
    splitByCentralPark: false
  });
}));

const 主大道序 = [4, 5, 6, 7, 8, 9, 10];
export const 主大道表 = Object.freeze(主大道序.map(序 => {
  const 道 = 全部大道表[序];
  return Object.freeze({ x: 道.x, name: 道.name, dir: 道.dir, width: 道.width, sidewalk: 道.sidewalk, isTimesSquare: 序 === 6, hasMedian: false });
}));

const 主横街序 = [6, 7, 8, 9, 10, 11, 12, 13, 14];
export const 主横街表 = Object.freeze(主横街序.map(序 => {
  const 街 = 全部街道表[序];
  return Object.freeze({ z: 街.z, name: 街.name, dir: 街.dir, width: 街.width, sidewalk: 4.6, number: 街.number, isMajor: 序 % 3 === 0 });
}));

export type 道路条目 = { name: string; raw: string; w: number; dir: number; lanes: number; highway: boolean; pts: 世界点[] };

const 线转道路 = (名: string, 宽: number, 方向: number, 车道: number, 高速: boolean, pts: 世界点[]): 道路条目 => Object.freeze({ name: 名, raw: 名, w: 宽, dir: 方向, lanes: 车道, highway: 高速, pts: pts.map(点 => ({ ...点 })) });

export const 道路表: readonly 道路条目[] = Object.freeze([
  ...全部大道表.map(道 => 线转道路(道.name, 道.width, 0, 道.lanes, 道.isHighway, [{ x: 道.x, z: 世界边界.最小Z }, { x: 道.x, z: 世界边界.最大Z }])),
  ...全部街道表.map(街 => 线转道路(街.name, 街.width, 1, 2, false, [{ x: 世界边界.最小X, z: 街.z }, { x: 世界边界.最大X, z: 街.z }]))
]);

const 道路网格 = new Map<string, Array<{ 道路: 道路条目; ax: number; az: number; bx: number; bz: number }>>();
const 网格格 = 256;
for (const 道路 of 道路表) {
  for (let i = 0; i + 1 < 道路.pts.length; i++) {
    const 甲 = 道路.pts[i];
    const 乙 = 道路.pts[i + 1];
    const 段 = { 道路, ax: 甲.x, az: 甲.z, bx: 乙.x, bz: 乙.z };
    const ix0 = Math.floor(Math.min(甲.x, 乙.x) / 网格格);
    const ix1 = Math.floor(Math.max(甲.x, 乙.x) / 网格格);
    const iz0 = Math.floor(Math.min(甲.z, 乙.z) / 网格格);
    const iz1 = Math.floor(Math.max(甲.z, 乙.z) / 网格格);
    for (let ix = ix0; ix <= ix1; ix++) {
      for (let iz = iz0; iz <= iz1; iz++) {
        const 键 = `${ix},${iz}`;
        const 列表 = 道路网格.get(键);
        if (列表) 列表.push(段);
        else 道路网格.set(键, [段]);
      }
    }
  }
}

export function 最近道路(x: number, z: number, 半径 = 60): Array<{ road: 道路条目; dist: number; horizontal: boolean }> {
  const 最优 = new Map<string, { road: 道路条目; dist: number; horizontal: boolean }>();
  const ix0 = Math.floor((x - 半径) / 网格格);
  const ix1 = Math.floor((x + 半径) / 网格格);
  const iz0 = Math.floor((z - 半径) / 网格格);
  const iz1 = Math.floor((z + 半径) / 网格格);
  for (let ix = ix0; ix <= ix1; ix++) {
    for (let iz = iz0; iz <= iz1; iz++) {
      const 列表 = 道路网格.get(`${ix},${iz}`);
      if (!列表) continue;
      for (const 段 of 列表) {
        const dx = 段.bx - 段.ax;
        const dz = 段.bz - 段.az;
        const 长2 = dx * dx + dz * dz || 1e-9;
        const t = Math.max(0, Math.min(1, ((x - 段.ax) * dx + (z - 段.az) * dz) / 长2));
        const 距离 = Math.hypot(段.ax + t * dx - x, 段.az + t * dz - z);
        if (距离 > 半径) continue;
        const 已有 = 最优.get(段.道路.name);
        if (!已有 || 距离 < 已有.dist) 最优.set(段.道路.name, { road: 段.道路, dist: 距离, horizontal: Math.abs(dx) > Math.abs(dz) });
      }
    }
  }
  return [...最优.values()].sort((甲, 乙) => 甲.dist - 乙.dist);
}

export function 取大道横坐标(id: unknown): number {
  const 文本 = String(id);
  const 序 = 文本.startsWith('x') ? Number(文本.slice(1)) : Number(文本);
  const 值 = Number.isInteger(序) ? 东西道路X[序] : undefined;
  return 值 ?? 东西道路X[6];
}

export function 取街道纵坐标(n: number): number {
  const 序 = Math.round(n) - 1;
  if (Number.isInteger(序) && 序 >= 0 && 序 < 东西道路Z.length) return 东西道路Z[序];
  const 夹 = Math.max(0, Math.min(东西道路Z.length - 1, 序));
  return 东西道路Z[夹];
}

export type 命名节点 = { 大道: string; 街道: string };

export const 命名节点表: readonly 命名节点[] = Object.freeze([
  Object.freeze({ 大道: '罪恶大道', 街道: '草河街' }),
  Object.freeze({ 大道: '棕榈大道', 街道: '草河街' }),
  Object.freeze({ 大道: '海滨大道', 街道: '草河街' }),
  Object.freeze({ 大道: '珊瑚大道', 街道: '草河街' }),
  Object.freeze({ 大道: '海洋大道', 街道: '草河街' }),
  Object.freeze({ 大道: '东岸大道', 街道: '草河街' }),
  Object.freeze({ 大道: '罪恶大道', 街道: '湿地街' }),
  Object.freeze({ 大道: '棕榈大道', 街道: '湿地街' }),
  Object.freeze({ 大道: '海滨大道', 街道: '湿地街' }),
  Object.freeze({ 大道: '珊瑚大道', 街道: '湿地街' }),
  Object.freeze({ 大道: '海洋大道', 街道: '湿地街' }),
  Object.freeze({ 大道: '东岸大道', 街道: '湿地街' }),
  Object.freeze({ 大道: '罪恶大道', 街道: '哈姆雷特街' }),
  Object.freeze({ 大道: '棕榈大道', 街道: '哈姆雷特街' }),
  Object.freeze({ 大道: '海滨大道', 街道: '哈姆雷特街' }),
  Object.freeze({ 大道: '珊瑚大道', 街道: '哈姆雷特街' }),
  Object.freeze({ 大道: '海洋大道', 街道: '哈姆雷特街' }),
  Object.freeze({ 大道: '东岸大道', 街道: '哈姆雷特街' }),
  Object.freeze({ 大道: '罪恶大道', 街道: '群岛北街' }),
  Object.freeze({ 大道: '棕榈大道', 街道: '群岛北街' }),
  Object.freeze({ 大道: '海滨大道', 街道: '群岛北街' }),
  Object.freeze({ 大道: '珊瑚大道', 街道: '群岛北街' }),
  Object.freeze({ 大道: '海洋大道', 街道: '群岛北街' }),
  Object.freeze({ 大道: '东岸大道', 街道: '群岛北街' }),
  Object.freeze({ 大道: '罪恶大道', 街道: '礁盘街' }),
  Object.freeze({ 大道: '棕榈大道', 街道: '礁盘街' }),
  Object.freeze({ 大道: '海滨大道', 街道: '礁盘街' }),
  Object.freeze({ 大道: '珊瑚大道', 街道: '礁盘街' }),
  Object.freeze({ 大道: '海洋大道', 街道: '礁盘街' }),
  Object.freeze({ 大道: '东岸大道', 街道: '礁盘街' }),
  Object.freeze({ 大道: '罪恶大道', 街道: 'Key Lento 街' }),
  Object.freeze({ 大道: '棕榈大道', 街道: 'Key Lento 街' }),
  Object.freeze({ 大道: '海滨大道', 街道: 'Key Lento 街' }),
  Object.freeze({ 大道: '珊瑚大道', 街道: 'Key Lento 街' }),
  Object.freeze({ 大道: '海洋大道', 街道: 'Key Lento 街' }),
  Object.freeze({ 大道: '东岸大道', 街道: 'Key Lento 街' }),
  Object.freeze({ 大道: '罪恶大道', 街道: '老城街' }),
  Object.freeze({ 大道: '棕榈大道', 街道: '老城街' }),
  Object.freeze({ 大道: '海滨大道', 街道: '老城街' }),
  Object.freeze({ 大道: '珊瑚大道', 街道: '老城街' }),
  Object.freeze({ 大道: '海洋大道', 街道: '老城街' }),
  Object.freeze({ 大道: '东岸大道', 街道: '老城街' }),
  Object.freeze({ 大道: '罪恶大道', 街道: '灯塔街' }),
  Object.freeze({ 大道: '棕榈大道', 街道: '灯塔街' }),
  Object.freeze({ 大道: '海滨大道', 街道: '灯塔街' }),
  Object.freeze({ 大道: '珊瑚大道', 街道: '灯塔街' }),
  Object.freeze({ 大道: '海洋大道', 街道: '灯塔街' }),
  Object.freeze({ 大道: '东岸大道', 街道: '灯塔街' }),
  Object.freeze({ 大道: '罪恶大道', 街道: 'Mile Zero 街' }),
  Object.freeze({ 大道: '棕榈大道', 街道: 'Mile Zero 街' }),
  Object.freeze({ 大道: '海滨大道', 街道: 'Mile Zero 街' }),
  Object.freeze({ 大道: '珊瑚大道', 街道: 'Mile Zero 街' }),
  Object.freeze({ 大道: '海洋大道', 街道: 'Mile Zero 街' }),
  Object.freeze({ 大道: '东岸大道', 街道: 'Mile Zero 街' })
]);

export function 解析命名节点(节点: 命名节点): 世界点 {
  const 道 = 全部大道表.find(项 => 项.name === 节点.大道);
  const 街 = 全部街道表.find(项 => 项.name === 节点.街道);
  if (!道 || !街) throw new Error(`未知命名节点：${节点.大道} & ${节点.街道}`);
  return { x: 道.x, z: 街.z };
}

export type 桥梁条目 = { id: string; 名称: string; 起: 世界点; 止: 世界点; 宽: number; 类型: '公路' | '铁路' | '人行' };

export const 世界桥梁表: readonly 桥梁条目[] = Object.freeze([
  Object.freeze({ id: 'keys-bridge-1', 名称: '群岛公路北桥', 起: { x: -1800, z: 3250 }, 止: { x: -1800, z: 4300 }, 宽: 24, 类型: '公路' }),
  Object.freeze({ id: 'keys-bridge-2', 名称: '群岛公路中桥', 起: { x: -1800, z: 4900 }, 止: { x: -1800, z: 5900 }, 宽: 24, 类型: '公路' }),
  Object.freeze({ id: 'keys-bridge-3', 名称: 'Key Lento 北桥', 起: { x: -2400, z: 5700 }, 止: { x: -2400, z: 5900 }, 宽: 24, 类型: '公路' }),
  Object.freeze({ id: 'keys-bridge-4', 名称: 'Key Lento 南桥', 起: { x: -2400, z: 6900 }, 止: { x: -2400, z: 7200 }, 宽: 24, 类型: '公路' }),
  Object.freeze({ id: 'keys-bridge-5', 名称: 'Capri 桥', 起: { x: -3500, z: 4750 }, 止: { x: -2900, z: 4750 }, 宽: 20, 类型: '公路' }),
  Object.freeze({ id: 'keys-bridge-6', 名称: 'Corsair 桥', 起: { x: -4000, z: 6100 }, 止: { x: -3100, z: 6100 }, 宽: 20, 类型: '公路' }),
  Object.freeze({ id: 'keys-bridge-7', 名称: 'Goose Key 桥', 起: { x: -3800, z: 7800 }, 止: { x: -2900, z: 7800 }, 宽: 20, 类型: '公路' }),
  Object.freeze({ id: 'vice-bridge-1', 名称: 'Starfish 桥', 起: { x: 3500, z: 4850 }, 止: { x: 3650, z: 4850 }, 宽: 18, 类型: '公路' }),
  Object.freeze({ id: 'vice-bridge-2', 名称: 'Vespucci 桥', 起: { x: 3500, z: 5250 }, 止: { x: 3650, z: 5250 }, 宽: 18, 类型: '公路' }),
  Object.freeze({ id: 'vice-bridge-3', 名称: 'Washington 桥', 起: { x: 3950, z: 4950 }, 止: { x: 4050, z: 4950 }, 宽: 18, 类型: '公路' }),
  Object.freeze({ id: 'west-bridge', 名称: '西桥', 起: { x: 1400, z: 1200 }, 止: { x: 1000, z: 1200 }, 宽: 28, 类型: '公路' }),
  Object.freeze({ id: 'rail-bridge-1', 名称: '铁路桥一', 起: { x: 1000, z: 1800 }, 止: { x: 1000, z: 2200 }, 宽: 12, 类型: '铁路' }),
  Object.freeze({ id: 'rail-bridge-2', 名称: '铁路桥二', 起: { x: -1000, z: -1400 }, 止: { x: -1000, z: -1600 }, 宽: 12, 类型: '铁路' })
]);

export type 街面人行道矩形 = {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
  路缘侧: 'minX' | 'maxX' | 'minZ' | 'maxZ';
};

export type 街面块障碍 = { minX: number; maxX: number; minZ: number; maxZ: number };
export type 街面信号路口 = { x: number; z: number };
export type 街面高速点 = { x: number; y: number; z: number };
export type 街面高速车道 = { pts: 街面高速点[]; speed: number; 地表: true; 方向: number };

export type 街面路网配置 = {
  主路宽米: number;
  默认人行道宽米: number;
  分段上限米?: number;
  高速点距米?: number;
};

export type 街面路网数据 = {
  sidewalks: 街面人行道矩形[];
  footprints: 街面块障碍[];
  highwayLanes: 街面高速车道[];
  signalIntersections: 街面信号路口[];
};

const 街面分段上限米 = 100;
const 街面高速点距米 = 30;
const 高速车道表: ReadonlyArray<readonly [number, number, number]> = [
  [-10.5, 1, 16],
  [-7, 1, 18],
  [7, -1, 18],
  [10.5, -1, 16]
];

const 街人行道宽表 = new Map<string, number>(主横街表.map((街) => [街.name, 街.sidewalk]));

function 取大道人行道宽(道: 大道条目, 默认: number): number {
  return Number.isFinite(道.sidewalk) && 道.sidewalk > 0.2 ? 道.sidewalk : 默认;
}

function 取街道人行道宽(街: 街道条目, 默认: number): number {
  const 值 = 街人行道宽表.get(街.name);
  return 值 !== undefined && Number.isFinite(值) && 值 > 0.2 ? 值 : 默认;
}

function 切分人行道(
  minX: number,
  maxX: number,
  minZ: number,
  maxZ: number,
  路缘侧: 街面人行道矩形['路缘侧'],
  上限: number,
  结果: 街面人行道矩形[]
): void {
  const 宽 = maxX - minX;
  const 深 = maxZ - minZ;
  if (!(宽 > 0.05) || !(深 > 0.05)) return;
  if (宽 >= 深 && 宽 > 上限) {
    const 段数 = Math.ceil(宽 / 上限);
    for (let i = 0; i < 段数; i++) {
      const 起 = minX + (宽 * i) / 段数;
      const 止 = i === 段数 - 1 ? maxX : minX + (宽 * (i + 1)) / 段数;
      结果.push({ minX: 起, maxX: 止, minZ, maxZ, 路缘侧 });
    }
    return;
  }
  if (深 > 宽 && 深 > 上限) {
    const 段数 = Math.ceil(深 / 上限);
    for (let i = 0; i < 段数; i++) {
      const 起 = minZ + (深 * i) / 段数;
      const 止 = i === 段数 - 1 ? maxZ : minZ + (深 * (i + 1)) / 段数;
      结果.push({ minX, maxX, minZ: 起, maxZ: 止, 路缘侧 });
    }
    return;
  }
  结果.push({ minX, maxX, minZ, maxZ, 路缘侧 });
}

export function 生成街面路网(配置: 街面路网配置): 街面路网数据 {
  const 主路宽 = Number(配置.主路宽米);
  const 默认人行道宽 = Math.max(0, Number(配置.默认人行道宽米));
  if (!Number.isFinite(主路宽) || 主路宽 <= 0 || !Number.isFinite(默认人行道宽)) throw new Error('街面路网配置无效');
  const 分段上限 = Number.isFinite(配置.分段上限米) && (配置.分段上限米 ?? 0) > 4 ? 配置.分段上限米! : 街面分段上限米;
  const 高速点距 = Number.isFinite(配置.高速点距米) && (配置.高速点距米 ?? 0) > 1 ? 配置.高速点距米! : 街面高速点距米;
  const sidewalks: 街面人行道矩形[] = [];
  const signalIntersections: 街面信号路口[] = [];
  const 大道交叉表 = new Map<大道条目, Array<{ 街: 街道条目; z: number }>>();
  const 街道交叉表 = new Map<街道条目, Array<{ 道: 大道条目; x: number }>>();
  const 交叉表: Array<{ 道: 大道条目; 街: 街道条目 }> = [];
  for (const 道 of 全部大道表) {
    for (const 街 of 全部街道表) {
      if (!道.segs.some((段) => 街.z >= 段.z0 && 街.z <= 段.z1)) continue;
      if (!街.runs.some((段) => 道.x >= 段[0] && 道.x <= 段[1])) continue;
      交叉表.push({ 道, 街 });
      const 道列 = 大道交叉表.get(道);
      if (道列) 道列.push({ 街, z: 街.z });
      else 大道交叉表.set(道, [{ 街, z: 街.z }]);
      const 街列 = 街道交叉表.get(街);
      if (街列) 街列.push({ 道, x: 道.x });
      else 街道交叉表.set(街, [{ 道, x: 道.x }]);
      signalIntersections.push({ x: 道.x, z: 街.z });
    }
  }
  for (const 道 of 全部大道表) {
    const 半道 = Math.max(道.width, 主路宽) / 2;
    const 道人行道宽 = 取大道人行道宽(道, 默认人行道宽);
    if (!(道人行道宽 > 0.05)) continue;
    const 交叉 = [...(大道交叉表.get(道) ?? [])].sort((甲, 乙) => 甲.z - 乙.z);
    for (const 段 of 道.segs) {
      let 起 = 段.z0;
      for (const 项 of 交叉) {
        if (项.z < 段.z0 - 1e-6 || 项.z > 段.z1 + 1e-6) continue;
        const 半街 = Math.max(项.街.width, 主路宽) / 2;
        const 扣 = 半街 + 取街道人行道宽(项.街, 默认人行道宽);
        const 止 = 项.z - 扣;
        if (止 - 起 > 1) {
          切分人行道(道.x - 半道 - 道人行道宽, 道.x - 半道, 起, 止, 'maxX', 分段上限, sidewalks);
          切分人行道(道.x + 半道, 道.x + 半道 + 道人行道宽, 起, 止, 'minX', 分段上限, sidewalks);
        }
        起 = Math.max(起, 项.z + 扣);
      }
      if (段.z1 - 起 > 1) {
        切分人行道(道.x - 半道 - 道人行道宽, 道.x - 半道, 起, 段.z1, 'maxX', 分段上限, sidewalks);
        切分人行道(道.x + 半道, 道.x + 半道 + 道人行道宽, 起, 段.z1, 'minX', 分段上限, sidewalks);
      }
    }
  }
  for (const 街 of 全部街道表) {
    const 半街 = Math.max(街.width, 主路宽) / 2;
    const 街人行道宽 = 取街道人行道宽(街, 默认人行道宽);
    if (!(街人行道宽 > 0.05)) continue;
    const 交叉 = [...(街道交叉表.get(街) ?? [])].sort((甲, 乙) => 甲.x - 乙.x);
    for (const 段 of 街.runs) {
      let 起 = 段[0];
      for (const 项 of 交叉) {
        if (项.x < 段[0] || 项.x > 段[1]) continue;
        const 半道 = Math.max(项.道.width, 主路宽) / 2;
        const 扣 = 半道 + 取大道人行道宽(项.道, 默认人行道宽);
        const 止 = 项.x - 扣;
        if (止 - 起 > 1) {
          切分人行道(起, 止, 街.z - 半街 - 街人行道宽, 街.z - 半街, 'maxZ', 分段上限, sidewalks);
          切分人行道(起, 止, 街.z + 半街, 街.z + 半街 + 街人行道宽, 'minZ', 分段上限, sidewalks);
        }
        起 = Math.max(起, 项.x + 扣);
      }
      if (段[1] - 起 > 1) {
        切分人行道(起, 段[1], 街.z - 半街 - 街人行道宽, 街.z - 半街, 'maxZ', 分段上限, sidewalks);
        切分人行道(起, 段[1], 街.z + 半街, 街.z + 半街 + 街人行道宽, 'minZ', 分段上限, sidewalks);
      }
    }
  }
  for (const 项 of 交叉表) {
    const 半道 = Math.max(项.道.width, 主路宽) / 2;
    const 道人行道宽 = 取大道人行道宽(项.道, 默认人行道宽);
    const 半街 = Math.max(项.街.width, 主路宽) / 2;
    const 街人行道宽 = 取街道人行道宽(项.街, 默认人行道宽);
    if (!(道人行道宽 > 0.05) || !(街人行道宽 > 0.05)) continue;
    const x区: Array<[number, number, 街面人行道矩形['路缘侧']]> = [
      [项.道.x - 半道 - 道人行道宽, 项.道.x - 半道, 'maxX'],
      [项.道.x + 半道, 项.道.x + 半道 + 道人行道宽, 'minX']
    ];
    const z区: Array<[number, number, 街面人行道矩形['路缘侧']]> = [
      [项.街.z - 半街 - 街人行道宽, 项.街.z - 半街, 'maxZ'],
      [项.街.z + 半街, 项.街.z + 半街 + 街人行道宽, 'minZ']
    ];
    for (const [x0, x1, x侧] of x区) {
      for (const [z0, z1, z侧] of z区) {
        const 临路侧 = 道人行道宽 >= 街人行道宽 ? x侧 : z侧;
        切分人行道(x0, x1, z0, z1, 临路侧, 分段上限, sidewalks);
      }
    }
  }
  const footprints: 街面块障碍[] = [];
  const 大道序 = [...全部大道表].sort((甲, 乙) => 甲.x - 乙.x);
  const 街道序 = [...全部街道表].sort((甲, 乙) => 甲.z - 乙.z);
  for (let i = 0; i + 1 < 大道序.length; i++) {
    const 西 = 大道序[i];
    const 东 = 大道序[i + 1];
    const minX = 西.x + Math.max(西.width, 主路宽) / 2 + 取大道人行道宽(西, 默认人行道宽);
    const maxX = 东.x - Math.max(东.width, 主路宽) / 2 - 取大道人行道宽(东, 默认人行道宽);
    if (maxX - minX < 4) continue;
    for (let j = 0; j + 1 < 街道序.length; j++) {
      const 北 = 街道序[j];
      const 南 = 街道序[j + 1];
      const minZ = 北.z + Math.max(北.width, 主路宽) / 2 + 取街道人行道宽(北, 默认人行道宽);
      const maxZ = 南.z - Math.max(南.width, 主路宽) / 2 - 取街道人行道宽(南, 默认人行道宽);
      if (maxZ - minZ < 4) continue;
      if (!是骨架陆地((minX + maxX) / 2, (minZ + maxZ) / 2)) continue;
      footprints.push({ minX, maxX, minZ, maxZ });
    }
  }
  const highwayLanes: 街面高速车道[] = [];
  for (const 道 of 全部大道表) {
    if (!道.isHighway) continue;
    const 半道 = Math.max(道.width, 主路宽) / 2;
    for (const 段 of 道.segs) {
      if (段.z1 - 段.z0 < 60) continue;
      for (const [偏移, 方向, 速度] of 高速车道表) {
        if (Math.abs(偏移) > 半道 - 1.5) continue;
        const pts: 街面高速点[] = [];
        const 起 = 方向 > 0 ? 段.z0 : 段.z1;
        const 止 = 方向 > 0 ? 段.z1 : 段.z0;
        for (let z = 起; 方向 > 0 ? z < 止 : z > 止; z += 方向 * 高速点距) {
          pts.push({ x: 道.x + 偏移, y: 0, z });
        }
        pts.push({ x: 道.x + 偏移, y: 0, z: 止 });
        if (pts.length >= 2) highwayLanes.push({ pts, speed: 速度, 地表: true, 方向 });
      }
    }
  }
  return { sidewalks, footprints, highwayLanes, signalIntersections };
}

export const 世界路网 = Object.freeze({
  东西道路X,
  东西道路Z,
  全部大道表,
  全部街道表,
  主大道表,
  主横街表,
  道路表,
  命名节点表,
  桥梁表: 世界桥梁表,
  生成街面路网
});
