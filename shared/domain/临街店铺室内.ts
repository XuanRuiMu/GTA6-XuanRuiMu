import { 房间门宽, 门洞深度, 门洞高度 } from './室内场所.js';
import type { 陈设块, 室内布局, 房间尺寸 } from './室内场所.js';

export const 同时激活上限 = 1;
export const 门面标记上限 = 24;
export const 门面重建距离 = 28;
export const 临街判定距离 = 42;
export const 门外净空 = 1.7;
export const 最短门面边长 = 5;
export const 最低可进高度 = 4.5;
export const 最小占地 = 40;
export const 最大房间宽 = 14;
export const 最大房间深 = 16;
export const 最小房间宽 = 6;
export const 最小房间深 = 7;
export const 临街路距上限 = 10;
export const 门前路距取样 = 2.5;

export interface 门洞规格 {
  宽: number;
  深: number;
  高: number;
}

export function 程序化门洞规格(): 门洞规格 {
  return { 宽: 房间门宽, 深: 门洞深度, 高: 门洞高度 };
}

export interface 建筑视图 {
  高: number;
  最小X: number;
  最大X: number;
  最小Z: number;
  最大Z: number;
  中心X: number;
  中心Z: number;
  轮廓: readonly (readonly { x: number; z: number }[])[];
}

export interface 占用查询 {
  (x: number, z: number, 半径: number): boolean;
}

export interface 道路距离查询 {
  (x: number, z: number): number;
}

export interface 临街面 {
  x: number;
  z: number;
  朝向: number;
  边长: number;
}

export interface 程序化店铺规划 {
  门: { x: number; z: number; 朝向: number };
  房间: 房间尺寸;
  布局: 室内布局;
  种子: number;
  边长: number;
}

const 程序化布局表: readonly 室内布局[] = Object.freeze(['便利店', '当铺', '珠宝店', '小银行', '公寓', '汽车旅馆']);

const 布局层高: Readonly<Record<室内布局, number>> = Object.freeze({
  便利店: 3.3,
  当铺: 3.2,
  珠宝店: 3.5,
  小银行: 3.9,
  大金库: 4.3,
  公寓: 3.0,
  独栋: 3.1,
  汽车旅馆: 2.9,
  仓库: 4.2,
  办公室: 3.6,
  酒店: 2.9
});

export function 种子计算(x: number, z: number): number {
  const 量化 = (值: number) => Math.round(值 * 4) | 0;
  let 种子 = (量化(x) * 73856093) ^ (量化(z) * 19349663);
  种子 ^= 种子 >>> 15;
  种子 = Math.imul(种子 ^ (种子 >>> 13), 2246822494);
  return ((种子 ^ (种子 >>> 16)) >>> 0) % 2147483647;
}

export function 造随机(种子: number): () => number {
  let 状态 = (种子 >>> 0) || 1;
  return () => {
    状态 = (状态 + 1831565813) | 0;
    let 值 = 状态;
    值 = Math.imul(值 ^ (值 >>> 15), 值 | 1);
    值 ^= 值 + Math.imul(值 ^ (值 >>> 7), 值 | 61);
    return ((值 ^ (值 >>> 14)) >>> 0) / 4294967296;
  };
}

export function 找临街面(建筑: 建筑视图, 占用: 占用查询, 道路距离?: 道路距离查询): 临街面 | null {
  if (!(建筑.高 >= 最低可进高度)) return null;
  const 占地 = Math.abs((建筑.最大X - 建筑.最小X) * (建筑.最大Z - 建筑.最小Z));
  if (占地 < 最小占地) return null;
  const 候选: { 面: 临街面; 分: number }[] = [];
  for (const 环 of 建筑.轮廓) {
    for (let i = 0, j = 环.length - 1; i < 环.length; j = i++) {
      const a = 环[j];
      const b = 环[i];
      const dx = b.x - a.x;
      const dz = b.z - a.z;
      const 长 = Math.hypot(dx, dz);
      if (长 < 最短门面边长) continue;
      const 余量 = Math.min(2.2, 长 * 0.25);
      let nx = dz / 长;
      let nz = -dx / 长;
      const 中x = (a.x + b.x) / 2;
      const 中z = (a.z + b.z) / 2;
      if (nx * (建筑.中心X - 中x) + nz * (建筑.中心Z - 中z) > 0) {
        nx = -nx;
        nz = -nz;
      }
      const 起点x = a.x + (dx / 长) * 余量 + nx * 0.18;
      const 起点z = a.z + (dz / 长) * 余量 + nz * 0.18;
      let 净空 = 0;
      for (let d = 0.8; d <= 7.2; d += 0.4) {
        if (占用(起点x + nx * d, 起点z + nz * d, 0.3)) break;
        净空 = d;
      }
      if (净空 < 门外净空 + 1.2) continue;
      const 沿 = { x: dx / 长, z: dz / 长 };
      let 面净 = true;
      for (const s of [-2.4, -1.2, 1.2, 2.4]) {
        if (占用(起点x + 沿.x * s + nx * 1.4, 起点z + 沿.z * s + nz * 1.4, 0.3)) {
          面净 = false;
          break;
        }
      }
      if (!面净) continue;
      const 分 = Math.min(长, 24) + 净空 * 2 - Math.hypot(中x - 建筑.中心X, 中z - 建筑.中心Z) * 0.05;
      候选.push({ 面: { x: 起点x, z: 起点z, 朝向: Math.atan2(nx, nz), 边长: 长 }, 分 });
    }
  }
  if (!候选.length) return null;
  候选.sort((a, b) => b.分 - a.分);
  if (!道路距离) return 候选[0].面;
  for (const 项 of 候选) {
    const 外x = Math.sin(项.面.朝向);
    const 外z = Math.cos(项.面.朝向);
    if (道路距离(项.面.x + 外x * 门前路距取样, 项.面.z + 外z * 门前路距取样) <= 临街路距上限) return 项.面;
  }
  return null;
}

export function 规划程序化店铺(建筑: 建筑视图, 占用: 占用查询, 道路距离?: 道路距离查询): 程序化店铺规划 | null {
  const 临街 = 找临街面(建筑, 占用, 道路距离);
  if (!临街) return null;
  const 种子 = 种子计算(建筑.中心X, 建筑.中心Z);
  const 随机 = 造随机(种子);
  const 宽 = Math.min(最大房间宽, Math.max(最小房间宽, 建筑.最大X - 建筑.最小X - 1.2));
  const 深 = Math.min(最大房间深, Math.max(最小房间深, 建筑.最大Z - 建筑.最小Z - 1.2));
  const 布局 = 程序化布局表[Math.floor(随机() * 程序化布局表.length) % 程序化布局表.length];
  return {
    门: { x: 临街.x, z: 临街.z, 朝向: 临街.朝向 },
    房间: { 宽: Math.round(宽 * 100) / 100, 深: Math.round(深 * 100) / 100, 层高: 布局层高[布局] },
    布局,
    种子,
    边长: 临街.边长
  };
}

function 块(材质: 陈设块['材质'], x: number, z: number, 宽: number, 深: number, 高: number, 底 = 0, 阻挡 = true): 陈设块 {
  return { 材质, x, z, 宽, 深, 高, 底, 旋转: 0, 阻挡 };
}

export function 生成店铺陈设(布局: 室内布局, 房间: 房间尺寸, 种子: number): readonly 陈设块[] {
  const 半宽 = 房间.宽 / 2 - 0.12;
  const 半深 = 房间.深 / 2 - 0.12;
  const 随机 = 造随机(种子 ^ 0x5f3a91);
  const 陈设: 陈设块[] = [];
  const 商品材质: 陈设块['材质'][] = ['商品甲', '商品乙', '商品丙'];
  const 货架行数 = Math.max(1, Math.min(布局 === '公寓' || 布局 === '汽车旅馆' ? 2 : 3, Math.floor((半宽 - 2.2) / 1.7)));
  const 货架深 = Math.max(2.6, Math.min(5.6, 房间.深 - 5.4));
  for (let i = 0; i < 货架行数; i++) {
    const x = -半宽 + 1.0 + i * 2.4;
    const z = 1.0;
    if (x + 0.5 > 半宽 - 1.2) continue;
    陈设.push(块('金属', x, z, 0.85, 货架深, 1.9));
    陈设.push(块('金属', x, z, 0.91, 货架深 + 0.06, 0.08, 1.86, false));
    const 列 = Math.max(3, Math.floor(货架深 / 0.55));
    for (let 层 = 0; 层 < 3; 层++) {
      for (let 列号 = 0; 列号 < 列; 列号++) {
        const 材质 = 商品材质[Math.floor(随机() * 3) % 3];
        const zz = z - 货架深 / 2 + 0.35 + (列号 * (货架深 - 0.7)) / Math.max(1, 列 - 1);
        陈设.push(块(材质, x, zz, 0.42, 0.2, 0.22, 0.42 + 层 * 0.5, false));
      }
    }
  }
  const 收银z = -半深 + 1.9;
  陈设.push(块('深木', 半宽 - 1.5, 收银z, 1.1, 2.6, 1.05));
  陈设.push(块('黑', 半宽 - 1.5, 收银z, 0.55, 0.55, 0.42, 1.05, false));
  陈设.push(块('发光', 半宽 - 1.5, 收银z + 0.9, 0.5, 0.8, 0.06, 1.12, false));
  const 柜z = 半深 - 1.6;
  const 柜宽 = Math.min(4.2, 半宽 * 1.4);
  陈设.push(块('木', 0, 柜z, 柜宽, 0.95, 0.92));
  陈设.push(块('玻璃', 0, 柜z - 0.3, 柜宽 - 0.4, 0.1, 0.9, 0.92, false));
  const 道具数 = 2 + Math.floor(随机() * 3);
  for (let i = 0; i < 道具数; i++) {
    const 角 = 随机();
    const x = (随机() < 0.5 ? -1 : 1) * (半宽 - 0.9);
    const z = -半深 + 3.2 + 角 * (房间.深 - 5.2);
    if (Math.abs(x - (半宽 - 1.5)) < 1.6 && Math.abs(z - 收银z) < 1.8) continue;
    陈设.push(块(i % 2 === 0 ? '纸箱' : '植物', x, z, 0.7, 0.7, 0.6 + 随机() * 0.5));
  }
  const 灯数 = 房间.宽 >= 11 ? 3 : 2;
  for (let i = 0; i < 灯数; i++) {
    const x = 灯数 === 2 ? (i === 0 ? -半宽 * 0.45 : 半宽 * 0.45) : (i - 1) * 半宽 * 0.5;
    陈设.push(块('发光', x, 房间.深 * 0.12, 1.1, 0.24, 0.12, 房间.层高 - 0.16, false));
  }
  return Object.freeze(陈设);
}


export function 生成店铺阻挡(陈设: readonly 陈设块[]): readonly { x0: number; x1: number; z0: number; z1: number }[] {
  const 结果: { x0: number; x1: number; z0: number; z1: number }[] = [];
  for (const 项 of 陈设) {
    if (!项.阻挡 || 项.底 > 0.35 || 项.旋转 !== 0) continue;
    结果.push({ x0: 项.x - 项.宽 / 2, x1: 项.x + 项.宽 / 2, z0: 项.z - 项.深 / 2, z1: 项.z + 项.深 / 2 });
  }
  return 结果;
}
