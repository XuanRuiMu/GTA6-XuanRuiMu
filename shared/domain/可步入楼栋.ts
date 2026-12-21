import {
  房间内净半宽,
  房间内净半深,
  房间旋转,
  世界位置转局部,
  局部位置转世界,
  场所门宽,
  场所门半宽,
  门内判定,
  门平面深,
  门洞深度,
  门洞高度,
  建房间盒,
  场所碰撞,
  type 室内场所定义,
  type 场所布局 as 空间布局,
  type 阻挡矩形,
  type 房间盒
} from './室内场所.js';
import { 室内场所序列, 室内场所表, 房间中心 } from './室内场所.js';

export interface 平面点 {
  x: number;
  z: number;
}

export const 可步入场所序列: readonly string[] = Object.freeze([...室内场所序列]);

export const 一体加载半径 = 26;
export const 一体卸载半径 = 46;
export const 门洞最小边长余量 = 0.2;
export const 门洞贴合容差 = 0.35;
export const 进出门槛 = 0.12;

export function 多边形含点(环: readonly 平面点[], x: number, z: number): boolean {
  let 内 = false;
  for (let i = 0, j = 环.length - 1; i < 环.length; j = i++) {
    const a = 环[i];
    const b = 环[j];
    if ((a.z > z) !== (b.z > z) && x < a.x + ((b.x - a.x) * (z - a.z)) / (b.z - a.z)) 内 = !内;
  }
  return 内;
}

function 面积符号(环: readonly 平面点[]): number {
  let 面积 = 0;
  for (let i = 0, j = 环.length - 1; i < 环.length; j = i++) {
    面积 += (环[j].x - 环[i].x) * (环[j].z + 环[i].z);
  }
  return 面积;
}

export function 切门洞环(环: readonly 平面点[], 场所: 室内场所定义): 平面点[] | null {
  if (环.length < 3) return null;
  const 门 = 场所.门;
  const 宽 = 场所门宽(场所);
  const 半宽 = 宽 / 2;
  let 最佳: { 序: number; 长: number; 沿: number; 距: number } | null = null;
  for (let i = 0; i < 环.length; i++) {
    const a = 环[i];
    const c = 环[(i + 1) % 环.length];
    const dx = c.x - a.x;
    const dz = c.z - a.z;
    const 长 = Math.hypot(dx, dz);
    if (长 < 宽 + 2 * 门洞最小边长余量) continue;
    const t = ((门.x - a.x) * dx + (门.z - a.z) * dz) / (长 * 长);
    if (!(t >= 0 && t <= 1)) continue;
    const 距 = Math.hypot(门.x - (a.x + dx * t), 门.z - (a.z + dz * t));
    if (!最佳 || 距 < 最佳.距) 最佳 = { 序: i, 长, 沿: t * 长, 距 };
  }
  if (!最佳 || 最佳.距 > 门洞贴合容差) return null;
  if (最佳.沿 - 半宽 < 门洞最小边长余量 || 最佳.沿 + 半宽 > 最佳.长 - 门洞最小边长余量) return null;
  const 反向 = 面积符号(环) < 0;
  const 正向 = 反向 ? [...环].reverse() : [...环];
  const 基准 = 反向 ? 环.length - 2 - 最佳.序 : 最佳.序;
  const a = 正向[基准];
  const c = 正向[(基准 + 1) % 正向.length];
  const 长 = Math.hypot(c.x - a.x, c.z - a.z);
  if (长 <= 0) return null;
  const ex = (c.x - a.x) / 长;
  const ez = (c.z - a.z) / 长;
  const 沿 = (门.x - a.x) * ex + (门.z - a.z) * ez;
  if (沿 - 半宽 < 门洞最小边长余量 || 沿 + 半宽 > 长 - 门洞最小边长余量) return null;
  let nx = -ez;
  let nz = ex;
  const 探针 = { x: a.x + ex * 沿 + nx * 0.4, z: a.z + ez * 沿 + nz * 0.4 };
  if (!多边形含点(正向, 探针.x, 探针.z)) {
    nx = -nx;
    nz = -nz;
  }
  const A = { x: a.x + ex * (沿 - 半宽), z: a.z + ez * (沿 - 半宽) };
  const D = { x: a.x + ex * (沿 + 半宽), z: a.z + ez * (沿 + 半宽) };
  const B = { x: A.x + nx * 门洞深度, z: A.z + nz * 门洞深度 };
  const C = { x: D.x + nx * 门洞深度, z: D.z + nz * 门洞深度 };
  if (!多边形含点(正向, B.x, B.z) || !多边形含点(正向, C.x, C.z)) return null;
  const 结果: 平面点[] = [];
  for (let i = 0; i <= 基准; i++) 结果.push(正向[i]);
  结果.push(A, B, C, D);
  for (let i = 基准 + 1; i < 正向.length; i++) 结果.push(正向[i]);
  return 结果;
}

export const 房间碰撞墙厚 = 0.44;
export const 房间碰撞内缩 = 0.2;
export const 天花碰撞厚度 = 0.6;

export interface 房间碰撞盒 {
  最小X: number;
  最大X: number;
  最小Z: number;
  最大Z: number;
  最小Y: number;
  最大Y: number;
  多边形: 平面点[];
}

function 局部盒转碰撞盒(场所: 室内场所定义, x0: number, x1: number, z0: number, z1: number, 底: number, 顶: number): 房间碰撞盒 {
  const 角点 = [
    局部位置转世界(场所, x0, z0),
    局部位置转世界(场所, x1, z0),
    局部位置转世界(场所, x1, z1),
    局部位置转世界(场所, x0, z1)
  ];
  const xs = 角点.map((点) => 点.x);
  const zs = 角点.map((点) => 点.z);
  return {
    最小X: Math.min(...xs),
    最大X: Math.max(...xs),
    最小Z: Math.min(...zs),
    最大Z: Math.max(...zs),
    最小Y: 底,
    最大Y: 顶,
    多边形: 角点
  };
}

export function 房内碰撞体(场所: 室内场所定义): readonly 房间碰撞盒[] {
  const 半宽 = 房间内净半宽(场所.房间);
  const 半深 = 房间内净半深(场所.房间);
  const 层高 = 场所.房间.层高;
  const 半门宽 = 场所门宽(场所) / 2;
  const 门心 = -(场所.房间偏移 ?? 0);
  const 门高 = 门洞高度;
  const 内 = 房间碰撞内缩;
  const 外 = 房间碰撞墙厚 - 房间碰撞内缩;
  const 左 = -半宽 - 外;
  const 右 = 半宽 + 外;
  const 前 = -半深 - 外;
  const 后 = 半深 + 外;
  return Object.freeze([
    局部盒转碰撞盒(场所, 左, -半宽 + 内, 前, 后, 0, 层高),
    局部盒转碰撞盒(场所, 半宽 - 内, 右, 前, 后, 0, 层高),
    局部盒转碰撞盒(场所, 左, 右, 半深 - 内, 后, 0, 层高),
    局部盒转碰撞盒(场所, 左, 门心 - 半门宽, -半深 - 外, -半深 + 内, 0, 门高),
    局部盒转碰撞盒(场所, 门心 + 半门宽, 右, -半深 - 外, -半深 + 内, 0, 门高),
    局部盒转碰撞盒(场所, 门心 - 半门宽, 门心 + 半门宽, -半深 - 外, -半深 + 内, 门高, 层高),
    局部盒转碰撞盒(场所, 左, 右, 前, 后, 层高, 层高 + 天花碰撞厚度)
  ]);
}

export interface 门洞开口 {
  场所: string;
  x: number;
  z: number;
  朝向: number;
  宽: number;
  深: number;
  高: number;
}

export interface 楼体层 {
  底: number;
  顶: number;
  多边形: { outer: 平面点[]; holes: 平面点[][] }[];
}

export interface 楼栋记录 {
  height: number;
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
  polygons: { outer: 平面点[]; holes: 平面点[][] }[];
  可步入?: string;
  门洞?: 门洞开口;
  房间盒?: 房间盒;
  层?: readonly 楼体层[];
}

export function 楼体层表(建筑: 楼栋记录): readonly 楼体层[] {
  return 建筑.层 ?? Object.freeze([{ 底: 0, 顶: 建筑.height, 多边形: 建筑.polygons }]);
}

export function 应用可步入门洞(建筑列表: readonly 楼栋记录[], 场所表: Readonly<Record<string, 室内场所定义>>): string[] {
  const 已切: string[] = [];
  for (const 编号 of 可步入场所序列) {
    const 场所 = 场所表[编号];
    if (!场所) continue;
    const 候选: { 建筑: 楼栋记录; 含锚点: boolean }[] = [];
    for (const 建筑 of 建筑列表) {
      if (建筑.可步入 || 建筑.height <= 0) continue;
      if (场所.楼高 != null && Math.abs(建筑.height - 场所.楼高) > 0.6) continue;
      const 门 = 场所.门;
      if (门.x < 建筑.minX - 1 || 门.x > 建筑.maxX + 1 || 门.z < 建筑.minZ - 1 || 门.z > 建筑.maxZ + 1) continue;
      候选.push({ 建筑, 含锚点: 建筑.polygons.some((多边形) => 多边形含点(多边形.outer, 场所.锚点.x, 场所.锚点.z)) });
    }
    候选.sort((a, b) => Number(b.含锚点) - Number(a.含锚点));
    for (const { 建筑 } of 候选) {
      const 实心 = 建筑.polygons.map((多边形) => ({ outer: 多边形.outer.map((点) => ({ x: 点.x, z: 点.z })), holes: 多边形.holes }));
      for (const 多边形 of 建筑.polygons) {
        const 新环 = 切门洞环(多边形.outer, 场所);
        if (!新环) continue;
        多边形.outer = 新环;
        建筑.可步入 = 编号;
        建筑.门洞 = Object.freeze({
          场所: 编号,
          x: 场所.门.x,
          z: 场所.门.z,
          朝向: 场所.门.朝向,
          宽: 场所门宽(场所),
          深: 门洞深度,
          高: 门洞高度
        });
        建筑.房间盒 = 建房间盒(场所);
        建筑.层 = Object.freeze([
          Object.freeze({ 底: 0, 顶: 门洞高度, 多边形: 建筑.polygons }),
          Object.freeze({ 底: 门洞高度, 顶: 建筑.height, 多边形: 实心 })
        ]);
        已切.push(编号);
        break;
      }
      if (建筑.可步入) break;
    }
  }
  return 已切;
}

export interface 墨镜位姿 {
  y: number;
  z: number;
  俯仰: number;
}

export const 墨镜戴高位姿: 墨镜位姿 = Object.freeze({ y: 0.078, z: 0.088, 俯仰: 0 });
export const 墨镜推头顶姿: 墨镜位姿 = Object.freeze({ y: 0.133, z: 0.06, 俯仰: -0.34 });

export function 墨镜位姿(推进: number): 墨镜位姿 {
  const t = Number.isFinite(推进) ? Math.max(0, Math.min(1, 推进)) : 0;
  const 缓 = t * t * (3 - 2 * t);
  return {
    y: 墨镜戴高位姿.y + (墨镜推头顶姿.y - 墨镜戴高位姿.y) * 缓,
    z: 墨镜戴高位姿.z + (墨镜推头顶姿.z - 墨镜戴高位姿.z) * 缓,
    俯仰: 墨镜戴高位姿.俯仰 + (墨镜推头顶姿.俯仰 - 墨镜戴高位姿.俯仰) * 缓
  };
}

const 大空间布局 = new Set<空间布局>([
  '商场中庭', '商场二层', '营业厅', '金库前厅', '大金库', '地下停车场', '地铁站厅', '地铁站台',
  '候机厅', '开放办公层', '美术馆', '音乐厅', '图书馆', '教堂', '健身房', '赌场大厅', '赌场VIP',
  '夜店舞池', '餐厅', '酒店大堂', '急诊室', '病房', '警局大厅', '拘留区', '仓库', '船坞', '码头棚',
  '改车行', '汽车展厅', '台球厅', '拳馆', '录音棚', '温室', '消防站', '拖车场', '靶道', '办公室'
]);
const 住宅布局 = new Set<空间布局>(['公寓', '公寓开间', '公寓两居', '公寓顶层', '独栋', '汽车旅馆', '酒店', '酒店走廊']);

export interface 室内相机档 {
  距离: number;
  高度: number;
}

export function 室内相机档(场所: 室内场所定义): 室内相机档 {
  const 半宽 = 房间内净半宽(场所.房间);
  const 半深 = 房间内净半深(场所.房间);
  const 最小边 = Math.max(1.2, Math.min(半宽, 半深));
  const 基 = 大空间布局.has(场所.布局)
    ? { 距离: 3.9, 高度: 2.12 }
    : 住宅布局.has(场所.布局)
      ? { 距离: 3.1, 高度: 1.9 }
      : { 距离: 2.7, 高度: 1.76 };
  return {
    距离: Number(Math.max(1.55, Math.min(基.距离, 最小边 * 1.5)).toFixed(3)),
    高度: Number(Math.max(1.45, Math.min(基.高度, 场所.房间.层高 - 0.42, 1.62 + 最小边 * 0.06)).toFixed(3))
  };
}

export const 室内视线前瞻 = 2.6;

export function 室内视线偏移(偏航: number, 俯仰: number, 前瞻 = 室内视线前瞻): { x: number; y: number; z: number } {
  const 水平 = Math.cos(俯仰) * 前瞻;
  return { x: Math.sin(偏航) * 水平, y: -Math.sin(俯仰) * 前瞻, z: Math.cos(偏航) * 水平 };
}

export function 在一体内(场所: 室内场所定义, x: number, z: number): boolean {
  const 局部 = 世界位置转局部(场所, x, z);
  const 半宽 = 房间内净半宽(场所.房间);
  const 半深 = 房间内净半深(场所.房间);
  if (Math.abs(局部.x) > 半宽) return false;
  if (局部.z >= -半深) return 局部.z <= 半深 + 进出门槛;
  return 门内判定(场所, 局部.x) && 局部.z >= 门平面深(场所) - 进出门槛;
}

const 场所格宽 = 24;
let 场所格: Map<number, string[]> | null = null;

function 场所格键(ix: number, iz: number): number {
  return (ix + 4096) * 8192 + (iz + 4096);
}

function 建场所格(): Map<number, string[]> {
  const 格 = new Map<number, string[]>();
  for (const 编号 of 可步入场所序列) {
    const 场所 = 室内场所表[编号];
    if (!场所) continue;
    const 半宽 = 房间内净半宽(场所.房间) + 门洞深度;
    const 半深 = 房间内净半深(场所.房间) + 门洞深度;
    const 中心 = 房间中心(场所);
    for (let ix = Math.floor((中心.x - 半宽) / 场所格宽); ix <= Math.floor((中心.x + 半宽) / 场所格宽); ix++) {
      for (let iz = Math.floor((中心.z - 半深) / 场所格宽); iz <= Math.floor((中心.z + 半深) / 场所格宽); iz++) {
        const 键 = 场所格键(ix, iz);
        let 列表 = 格.get(键);
        if (!列表) 格.set(键, (列表 = []));
        列表.push(编号);
      }
    }
  }
  return 格;
}

export function 取所在室内场所(x: number, z: number): 室内场所定义 | null {
  if (!Number.isFinite(x) || !Number.isFinite(z)) return null;
  if (!场所格) 场所格 = 建场所格();
  const 列表 = 场所格.get(场所格键(Math.floor(x / 场所格宽), Math.floor(z / 场所格宽)));
  if (!列表) return null;
  for (const 编号 of 列表) {
    const 场所 = 室内场所表[编号];
    if (场所 && 在一体内(场所, x, z)) return 场所;
  }
  return null;
}

export function 门洞内法线(场所: 室内场所定义): 平面点 {
  const 角 = 房间旋转(场所);
  return { x: Math.sin(角), z: Math.cos(角) };
}

export function 解算一体移动(场所: 室内场所定义, x: number, z: number, 半径 = 0.48, 障碍?: readonly 阻挡矩形[], 上次?: { x: number; z: number } | null): { x: number; z: number } {
  const 解 = 解算一体站位(场所, x, z, 半径, 障碍);
  if (!上次 || Math.hypot(解.x - x, 解.z - z) <= 0.02) return 解;
  const 步x = x - 上次.x;
  const 步z = z - 上次.z;
  if (Math.hypot(步x, 步z) < 1e-6) return 解;
  const 仅x = 解算一体站位(场所, x, 上次.z, 半径, 障碍);
  const 仅z = 解算一体站位(场所, 上次.x, z, 半径, 障碍);
  const 横向可走 = Math.abs(仅x.x - x) <= 0.02;
  const 纵向可走 = Math.abs(仅z.z - z) <= 0.02;
  if (横向可走 && 纵向可走) return 解;
  if (横向可走 && (Math.abs(步x) >= Math.abs(步z) || !纵向可走)) return { x, z: 上次.z };
  if (纵向可走) return { x: 上次.x, z };
  return 解;
}

function 解算一体站位(场所: 室内场所定义, x: number, z: number, 半径 = 0.48, 障碍?: readonly 阻挡矩形[]): { x: number; z: number } {
  const 局部 = 世界位置转局部(场所, x, z);
  const 半宽 = Math.max(0.1, 房间内净半宽(场所.房间) - 半径);
  const 半深 = Math.max(0.1, 房间内净半深(场所.房间) - 半径);
  const 门半宽 = 场所门半宽(场所, 半径);
  let lx = Math.max(-半宽, Math.min(半宽, 局部.x));
  let lz = Math.min(半深, 局部.z);
  const 门内 = 门内判定(场所, 局部.x, 半径);
  if (!门内) lz = Math.max(-半深, lz);
  if (门内 && lz < -半深) return 局部位置转世界(场所, lx, lz);
  const 矩形表 = (障碍 ?? 场所碰撞(场所))
    .map((矩形) => ({ x0: 矩形.x0 - 半径, x1: 矩形.x1 + 半径, z0: 矩形.z0 - 半径, z1: 矩形.z1 + 半径 }))
    .filter((矩形) => 矩形.x1 > 矩形.x0 && 矩形.z1 > 矩形.z0);
  for (let 轮 = 0; 轮 < 6; 轮++) {
    const 命中 = 矩形表.find((矩形) => lx > 矩形.x0 && lx < 矩形.x1 && lz > 矩形.z0 && lz < 矩形.z1);
    if (!命中) break;
    const 余量 = 0.002;
    const 候选 = [
      { x: 命中.x0 - 余量, z: lz, 距离: lx - 命中.x0 },
      { x: 命中.x1 + 余量, z: lz, 距离: 命中.x1 - lx },
      { x: lx, z: 命中.z0 - 余量, 距离: lz - 命中.z0 },
      { x: lx, z: 命中.z1 + 余量, 距离: 命中.z1 - lz }
    ].filter((项) => Math.abs(项.x) <= 半宽 && 项.z <= 半深 && (项.z >= -半深 || (门内 && Math.abs(项.x) <= 门半宽)));
    候选.sort((a, b) => a.距离 - b.距离);
    if (!候选.length) break;
    lx = 候选[0].x;
    lz = 候选[0].z;
  }
  return 局部位置转世界(场所, lx, lz);
}
