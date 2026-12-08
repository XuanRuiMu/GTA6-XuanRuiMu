import type { 室内场所定义, 阻挡矩形 } from './室内场所.js';
import {
  房间内净半宽,
  房间内净半深,
  房间门宽,
  房间旋转,
  世界位置转局部,
  局部位置转世界
} from './室内场所.js';

export interface 平面点 {
  x: number;
  z: number;
}

export const 可步入场所序列: readonly string[] = Object.freeze([
  'zhu-zhai-gong-yu-liang-ju',
  'zhu-zhai-gong-yu-ding-ceng',
  'shang-ye-xi-yi-dian',
  'shang-ye-jie-bian-xiao-shi-tan',
  'yu-le-quan-guan',
  'shang-dian-zhubao',
  'gong-gong-jing-cha-ju-ju-liu-qu',
  'yu-le-ye-dian-hou-tai',
  'yu-le-ba-dao',
  'gong-ye-gai-che-hang',
  'yu-le-du-chang-vip',
  'wen-hua-mei-shu-guan',
  'yu-le-lu-yin-peng',
  'shang-ye-ma-tou-jiu-ba',
  'gong-ye-wen-shi',
  'shang-dian-DangPu',
  'ren-wu-lvsuo',
  'ren-wu-jiudian',
  'shang-ye-shang-chang-zhong-ting',
  'shang-ye-li-fa-dian',
  'shang-ye-fu-zhuang-dian',
  'yu-le-jian-shen-fang',
  'jiao-tong-di-tie-zhan-tai',
  'gong-ye-tuo-che-chang',
  'shang-dian-jinku',
  'shang-ye-can-ting',
  'zhu-zhai-gongyu'
]);

export const 一体加载半径 = 26;
export const 一体卸载半径 = 46;
export const 门洞最小边长余量 = 0.2;
export const 门洞贴合容差 = 0.8;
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
  const 宽 = 场所.房间.宽;
  const 深 = 场所.房间.深;
  const 门 = 场所.门;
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
  const 半宽 = 宽 / 2;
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
  const B = { x: A.x + nx * 深, z: A.z + nz * 深 };
  const C = { x: D.x + nx * 深, z: D.z + nz * 深 };
  if (!多边形含点(正向, B.x, B.z) || !多边形含点(正向, C.x, C.z)) return null;
  const 结果: 平面点[] = [];
  for (let i = 0; i <= 基准; i++) 结果.push(正向[i]);
  结果.push(A, B, C, D);
  for (let i = 基准 + 1; i < 正向.length; i++) 结果.push(正向[i]);
  return 结果;
}

export interface 楼栋记录 {
  height: number;
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
  polygons: { outer: 平面点[]; holes: 平面点[][] }[];
  可步入?: string;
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
      for (const 多边形 of 建筑.polygons) {
        const 新环 = 切门洞环(多边形.outer, 场所);
        if (!新环) continue;
        多边形.outer = 新环;
        建筑.可步入 = 编号;
        已切.push(编号);
        break;
      }
      if (建筑.可步入) break;
    }
  }
  return 已切;
}

export const 室内视线前瞻 = 2.6;

export function 室内视线偏移(偏航: number, 俯仰: number, 前瞻 = 室内视线前瞻): { x: number; y: number; z: number } {
  const 水平 = Math.cos(俯仰) * 前瞻;
  return { x: Math.sin(偏航) * 水平, y: -Math.sin(俯仰) * 前瞻, z: Math.cos(偏航) * 水平 };
}

export function 在一体内(场所: 室内场所定义, x: number, z: number): boolean {
  const 局部 = 世界位置转局部(场所, x, z);
  return Math.abs(局部.x) <= 房间内净半宽(场所.房间) + 0.05
    && 局部.z >= -房间内净半深(场所.房间) - 进出门槛
    && 局部.z <= 房间内净半深(场所.房间) + 0.05;
}

export function 门洞内法线(场所: 室内场所定义): 平面点 {
  const 角 = 房间旋转(场所);
  return { x: Math.sin(角), z: Math.cos(角) };
}

export function 解算一体移动(场所: 室内场所定义, x: number, z: number, 半径 = 0.48, 障碍?: readonly 阻挡矩形[]): { x: number; z: number } {
  const 局部 = 世界位置转局部(场所, x, z);
  const 半宽 = Math.max(0.1, 房间内净半宽(场所.房间) - 半径);
  const 半深 = Math.max(0.1, 房间内净半深(场所.房间) - 半径);
  const 门半宽 = Math.max(0.1, 房间门宽 / 2 - Math.min(半径, 0.2));
  let lx = Math.max(-半宽, Math.min(半宽, 局部.x));
  let lz = Math.min(半深, 局部.z);
  const 门内 = Math.abs(lx) <= 门半宽;
  if (!门内) lz = Math.max(-半深, lz);
  if (门内 && lz < -半深) return 局部位置转世界(场所, lx, lz);
  const 矩形表 = (障碍 ?? [])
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
