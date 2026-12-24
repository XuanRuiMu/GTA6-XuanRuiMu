import 海岸数据 from './海岸线段.json' with { type: 'json' };
import { 东西道路X as 路网东西道路X, 东西道路Z as 路网东西道路Z } from './世界路网.js';

const 海岸线段: number[][] = 海岸数据;
const 海岸最小Z表: number[] = 海岸线段.map(段 => 段[0]);

export const 城市边界 = Object.freeze({ 最小X: -5000, 最大X: 5000, 最小Z: -8500, 最大Z: 8500, 最低高度: -200, 最高高度: 2500 });
export const 水面高度 = -2.2;
export const 游泳冲刺速度 = 3.5;
export const 最低潜水高度 = -92;
export const 潜水入水高度 = -4.8;
export type 世界坐标 = { x: number; y: number; z: number };
export type 目的地 = { id: string; x: number; z: number; heading: number; titleKey: string; 类别: '市区' | '海滨' | '公园' | '机场' | '码头' | '郊区' };
export const 东西道路X: readonly number[] = 路网东西道路X;
export const 东西道路Z: readonly number[] = 路网东西道路Z;
export const 目的地注册表: readonly 目的地[] = Object.freeze([
  { id: 'haibin', x: 3800, z: 7800, heading: Math.PI, titleKey: '地点.海滨', 类别: '海滨' },
  { id: 'shizhongxin', x: 3000, z: 3800, heading: Math.PI, titleKey: '地点.市中心', 类别: '市区' },
  { id: 'helipad', x: 3800, z: 3800, heading: Math.PI, titleKey: '地点.停机坪', 类别: '市区' },
  { id: 'gongyuan', x: 2300, z: 5800, heading: 0, titleKey: '地点.公园', 类别: '公园' },
  { id: 'matou', x: 2200, z: 800, heading: Math.PI, titleKey: '地点.码头', 类别: '码头' },
  { id: 'jiaowai', x: 2200, z: -1400, heading: 0, titleKey: '地点.郊区', 类别: '郊区' },
  { id: 'jichang', x: 3800, z: -1400, heading: Math.PI, titleKey: '地点.机场', 类别: '机场' }
]);
export const 区域目的地注册表: readonly 目的地[] = Object.freeze([
  { id: 'haibin-slice', x: 3500, z: 7800, heading: Math.PI, titleKey: '区域.罪恶都市海滩', 类别: '海滨' }
]);
const 目的地索引 = new Map([...目的地注册表, ...区域目的地注册表].map(目的地 => [目的地.id, 目的地]));
const 限幅 = (值: number, 最小: number, 最大: number) => Math.max(最小, Math.min(最大, 值));
const 数值 = (值: unknown, 回退: number) => typeof 值 === 'number' && Number.isFinite(值) ? 值 : 回退;
const 最低陆地Z = -8400;
const 最高陆地Z = 8490;
function 海岸区间(z: number): Array<{ 西侧: number; 东侧: number }> {
  const 交点: number[] = [];
  let 左 = 0;
  let 右 = 海岸最小Z表.length;
  while (左 < 右) {
    const 中 = (左 + 右) >> 1;
    if (海岸最小Z表[中] <= z) 左 = 中 + 1;
    else 右 = 中;
  }
  for (let i = 左 - 1; i >= 0 && 海岸最小Z表[i] > z - 20; i--) {
    const [最小Z, 最大Z, 甲X, 甲Z, 乙X, 乙Z] = 海岸线段[i];
    if (z < 最小Z || z >= 最大Z) continue;
    交点.push(甲X + (z - 甲Z) * (乙X - 甲X) / (乙Z - 甲Z));
  }
  交点.sort((甲, 乙) => 甲 - 乙);
  const 区间: Array<{ 西侧: number; 东侧: number }> = [];
  for (let index = 0; index + 1 < 交点.length; index += 2) {
    if (交点[index] < 交点[index + 1]) 区间.push({ 西侧: 交点[index], 东侧: 交点[index + 1] });
  }
  return 区间;
}
const 道路候选: readonly { x: number; z: number }[] = Object.freeze(
  东西道路Z.flatMap(z => 东西道路X.map(x => ({ x, z }))).filter(point => {
    if (point.z < 最低陆地Z || point.z > 最高陆地Z) return false;
    return 海岸区间(point.z).some(区间 => point.x >= 区间.西侧 + 8 && point.x <= 区间.东侧 - 8);
  })
);
export function 约束世界坐标(坐标: Partial<世界坐标> | null | undefined): 世界坐标 {
  const 基础 = { x: 限幅(数值(坐标?.x, 0), 城市边界.最小X, 城市边界.最大X), y: 限幅(数值(坐标?.y, 0), 城市边界.最低高度, 城市边界.最高高度), z: 限幅(数值(坐标?.z, 0), 城市边界.最小Z, 城市边界.最大Z) };
  if (基础.z < 最低陆地Z) return { x: 0, y: 基础.y, z: -8370 };
  if (基础.z > 最高陆地Z) {
    const 区间 = 海岸区间(8460).map(区间 => ({ 西侧: 区间.西侧 + 8, 东侧: 区间.东侧 - 8 })).filter(区间 => 区间.西侧 <= 区间.东侧);
    if (!区间.length) return { x: 0, y: 基础.y, z: 8460 };
    const 最近区间 = 区间.reduce((最近, 当前) => Math.abs(基础.x - (当前.西侧 + 当前.东侧) / 2) < Math.abs(基础.x - (最近.西侧 + 最近.东侧) / 2) ? 当前 : 最近);
    return { x: 限幅(基础.x, 最近区间.西侧, 最近区间.东侧), y: 基础.y, z: 8460 };
  }
  const 区间 = 海岸区间(基础.z).map(区间 => ({ 西侧: 区间.西侧 + 8, 东侧: 区间.东侧 - 8 })).filter(区间 => 区间.西侧 <= 区间.东侧);
  if (!区间.length) return { x: 0, y: 基础.y, z: 0 };
  const 所在区间 = 区间.find(区间 => 基础.x >= 区间.西侧 && 基础.x <= 区间.东侧);
  if (所在区间) return 基础;
  const 最近区间 = 区间.reduce((最近, 当前) => Math.abs(基础.x - (当前.西侧 + 当前.东侧) / 2) < Math.abs(基础.x - (最近.西侧 + 最近.东侧) / 2) ? 当前 : 最近);
  return { ...基础, x: 限幅(基础.x, 最近区间.西侧, 最近区间.东侧) };
}
export function 解析目的地(id: unknown): 目的地 | null { return typeof id === 'string' ? 目的地索引.get(id) ?? null : null; }
export function 是开阔水域(坐标: Partial<世界坐标> | null | undefined): boolean {
  const x = 坐标?.x;
  const z = 坐标?.z;
  if (typeof x !== 'number' || typeof z !== 'number' || !Number.isFinite(x) || !Number.isFinite(z)) return false;
  return !海岸区间(z).some(区间 => x >= 区间.西侧 && x <= 区间.东侧);
}

export function 是可行走陆地(坐标: Partial<世界坐标> | null | undefined): boolean {
  const x = 坐标?.x;
  const z = 坐标?.z;
  if (typeof x !== 'number' || typeof z !== 'number' || !Number.isFinite(x) || !Number.isFinite(z)) return false;
  if (z < 最低陆地Z || z > 最高陆地Z) return false;
  return 海岸区间(z).some(区间 => x >= 区间.西侧 + 8 && x <= 区间.东侧 - 8);
}

export function 步行入水点(起点: Partial<世界坐标> | null | undefined, 目标: Partial<世界坐标> | null | undefined): 世界坐标 | null {
  const 始x = 起点?.x;
  const 始z = 起点?.z;
  const 终x = 目标?.x;
  const 终z = 目标?.z;
  if (typeof 始x !== 'number' || typeof 始z !== 'number' || typeof 终x !== 'number' || typeof 终z !== 'number') return null;
  if (![始x, 始z, 终x, 终z].every(Number.isFinite)) return null;
  if (是可行走陆地({ x: 终x, z: 终z })) return null;
  const 水点 = 约束水域坐标({ x: 终x, y: 水面高度, z: 终z });
  if (!是水域坐标(水点)) return null;
  const 步x = 终x - 始x;
  const 步z = 终z - 始z;
  const 向x = 水点.x - 始x;
  const 向z = 水点.z - 始z;
  if (步x * 向x + 步z * 向z <= 0) return null;
  return { x: 水点.x, y: 水面高度, z: 水点.z };
}

export function 游泳上岸点(起点: Partial<世界坐标> | null | undefined, 目标: Partial<世界坐标> | null | undefined): 世界坐标 | null {
  const 始x = 起点?.x;
  const 始z = 起点?.z;
  const 终x = 目标?.x;
  const 终z = 目标?.z;
  if (typeof 始x !== 'number' || typeof 始z !== 'number' || typeof 终x !== 'number' || typeof 终z !== 'number') return null;
  if (![始x, 始z, 终x, 终z].every(Number.isFinite)) return null;
  if (是开阔水域({ x: 终x, z: 终z })) return null;
  const 陆点 = 约束世界坐标({ x: 终x, y: 0, z: 终z });
  if (!是可行走陆地(陆点)) return null;
  const 步x = 终x - 始x;
  const 步z = 终z - 始z;
  const 向x = 陆点.x - 始x;
  const 向z = 陆点.z - 始z;
  if (步x * 向x + 步z * 向z <= 0) return null;
  return { x: 陆点.x, y: 0, z: 陆点.z };
}

export function 约束水域坐标(坐标: Partial<世界坐标>): 世界坐标 {
  const 基础 = { x: 限幅(数值(坐标?.x, -4990), -4990, 4990), y: -2.2, z: 限幅(数值(坐标?.z, 0), -8500, 8500) };
  const 区间 = 海岸区间(基础.z);
  const 所在区间 = 区间.find(区间 => 基础.x >= 区间.西侧 && 基础.x <= 区间.东侧);
  if (!所在区间) return 基础;
  const 候选 = 区间.flatMap(区间 => [区间.西侧 - 10, 区间.东侧 + 10]).filter(x => !区间.some(区间 => x >= 区间.西侧 && x <= 区间.东侧));
  if (!候选.length) return 基础;
  return { ...基础, x: 候选.reduce((最近, 当前) => Math.abs(当前 - 基础.x) < Math.abs(最近 - 基础.x) ? 当前 : 最近) };
}
export function 是水域坐标(坐标: Partial<世界坐标> | null | undefined): 坐标 is 世界坐标 {
  if (!坐标 || 坐标.x === undefined || 坐标.y === undefined || 坐标.z === undefined) return false;
  if (![坐标.x, 坐标.y, 坐标.z].every(值 => typeof 值 === 'number' && Number.isFinite(值))) return false;
  const 约束点 = 约束水域坐标(坐标);
  return 约束点.x === 坐标.x && 约束点.z === 坐标.z && 坐标.y <= 水面高度 && 坐标.y >= 最低潜水高度;
}
export function 约束潜水坐标(坐标: Partial<世界坐标>): 世界坐标 {
  const 水面 = 约束水域坐标(坐标);
  return { ...水面, y: 限幅(数值(坐标?.y, 潜水入水高度), 最低潜水高度, 水面高度) };
}
export function 玩家出生坐标(id: string): 世界坐标 {
  let hash = 2166136261;
  for (const char of String(id)) { hash ^= char.charCodeAt(0); hash = Math.imul(hash, 16777619); }
  const 坐标 = 道路候选[(hash >>> 0) % 道路候选.length];
  return 约束世界坐标({ x: 坐标.x, y: 0, z: 坐标.z });
}
