import { 区域索引, 取区域, 取子区 } from '../../../shared/domain/区域表.js';
import { 取区块元, 区块边界, 区块列行, 区块坐标 } from '../../../shared/domain/世界骨架.js';
import { 世界种子 } from '../../../shared/domain/世界骨架数据.js';
import { 全局材质族, 立面风格表 } from '../../../shared/domain/世界材质族.js';
import { 街区表 } from './世界配置.js';
import { 取区块生成器 } from './街区生成器/生成器注册.js';
import { 生成地形网格, 取地形高, 取区块避让盒, 全部锚点楼栋 } from './街区生成器/区块生成基类.js';
import { 室内场所表, 室内场所序列 } from '../../../shared/domain/室内场所.js';

export const 区块数据版本 = 2;

export { 全部锚点楼栋 };

function 包围盒(多边形) {
  let minX = Infinity, maxX = -Infinity, minZ = Infinity, maxZ = -Infinity;
  for (const 点 of 多边形) {
    minX = Math.min(minX, 点.x);
    maxX = Math.max(maxX, 点.x);
    minZ = Math.min(minZ, 点.z);
    maxZ = Math.max(maxZ, 点.z);
  }
  return { minX, maxX, minZ, maxZ };
}

function 取区块元按索引(ix, iz) {
  const { 列, 行 } = 区块列行();
  if (!Number.isInteger(ix) || !Number.isInteger(iz) || ix < 0 || iz < 0 || ix >= 列 || iz >= 行) return null;
  const 边界 = 区块边界(ix, iz);
  const 中心x = (边界.minX + 边界.maxX) / 2;
  const 中心z = (边界.minZ + 边界.maxZ) / 2;
  const 区域 = 取区域(中心x, 中心z);
  if (!区域) return null;
  const 子区 = 取子区(中心x, 中心z);
  const 元 = 取区块元(中心x, 中心z);
  return 元 ?? { x: ix, z: iz, 区域id: 区域.id, 子区id: 子区?.id ?? '', 类型: '水域', bounds: 边界 };
}

const 地形缓存 = new Map();

export function 取区块地形(ix, iz) {
  const 键 = `${ix},${iz}`;
  const 已有 = 地形缓存.get(键);
  if (已有) return 已有;
  const 元 = 取区块元按索引(ix, iz);
  if (!元) return null;
  const 地形 = 生成地形网格(元.区域id, 元.bounds);
  地形缓存.set(键, 地形);
  return 地形;
}

export function 取区块地形高(x, z) {
  const 坐标 = 区块坐标(x, z);
  if (!坐标) return 0;
  const 地形 = 取区块地形(坐标.ix, 坐标.iz);
  if (!地形) return 0;
  return 取地形高(地形, 区块边界(坐标.ix, 坐标.iz), x, z);
}

export function 取区块数据(ix, iz) {
  const 元 = 取区块元按索引(ix, iz);
  if (!元) return null;
  const 生成器 = 取区块生成器(元.区域id);
  const 避让盒 = 取区块避让盒(元.bounds);
  return 生成器.生成区块({
    区域id: 元.区域id,
    子区id: 元.子区id,
    类型: 元.类型,
    bounds: 元.bounds,
    种子: 世界种子,
    ix,
    iz,
    避让盒
  });
}

const 锚点模板表 = new Map(全部锚点楼栋().map(楼 => [楼.场所, 楼]));

export function 取区块锚点(ix, iz) {
  const 元 = 取区块元按索引(ix, iz);
  if (!元) return [];
  const 锚点 = [];
  for (const 编号 of 室内场所序列) {
    const 门 = 室内场所表[编号].门;
    if (门.x < 元.bounds.minX || 门.x >= 元.bounds.maxX || 门.z < 元.bounds.minZ || 门.z >= 元.bounds.maxZ) continue;
    const 模板 = 锚点模板表.get(编号);
    if (模板) 锚点.push({ ...模板, polygons: 模板.polygons.map(多边形 => ({ outer: 多边形.outer.map(点 => ({ ...点 })), holes: [] })) });
  }
  return 锚点;
}

export function 取区块建筑(ix, iz) {
  const 元 = 取区块元按索引(ix, iz);
  if (!元) return [];
  const 数据 = 取区块数据(ix, iz);
  const 生成 = (数据?.建筑 ?? []).map(楼 => {
    const 盒 = 包围盒(楼.占地);
    return {
      id: 楼.id,
      height: 楼.高度,
      风格: 楼.风格,
      minX: 盒.minX,
      maxX: 盒.maxX,
      minZ: 盒.minZ,
      maxZ: 盒.maxZ,
      polygons: [{ outer: 楼.占地.map(点 => ({ ...点 })), holes: [] }]
    };
  });
  return [...生成, ...取区块锚点(ix, iz)];
}

export function 校验区块数据(数据) {
  if (!数据 || typeof 数据 !== 'object') throw new Error('区块数据不是对象');
  if (数据.版本 !== 区块数据版本) throw new Error(`区块数据版本不符：${数据.版本}`);
  if (!区域索引.has(数据.区域id)) throw new Error(`区块区域未知：${数据.区域id}`);
  if (!Number.isInteger(数据.区块坐标?.x) || !Number.isInteger(数据.区块坐标?.z)) throw new Error('区块坐标无效');
  if (!Array.isArray(数据.地形?.高程网格) || 数据.地形.高程网格.length !== 17) throw new Error('高程网格不是 17×17');
  if (!Array.isArray(数据.地形?.陆地掩码) || 数据.地形.陆地掩码.length !== 17) throw new Error('陆地掩码不是 17×17');
  if (!Array.isArray(数据.地形?.水面高度网格) || 数据.地形.水面高度网格.length !== 17) throw new Error('水面高度网格不是 17×17');
  for (let i = 0; i < 17; i++) {
    for (let j = 0; j < 17; j++) {
      if (!数据.地形.陆地掩码[i][j] && 数据.地形.高程网格[i][j] !== 数据.地形.水面高度网格[i][j]) throw new Error(`水面高程与水面高度网格不一致：${i},${j}`);
    }
  }
  if (!Array.isArray(数据.材质族)) throw new Error('材质族不是数组');
  for (const 族 of 数据.材质族) if (!全局材质族.includes(族)) throw new Error(`材质族不在全局表：${族}`);
  if (!Array.isArray(数据.路网?.主干道) || !Array.isArray(数据.路网?.次干道) || !Array.isArray(数据.路网?.土路)) throw new Error('路网结构无效');
  for (const 线 of [...数据.路网.主干道, ...数据.路网.次干道, ...数据.路网.土路]) {
    if (!Array.isArray(线) || 线.length < 2) throw new Error('路段折线少于两点');
    for (const 点 of 线) if (!Number.isFinite(点.x) || !Number.isFinite(点.z)) throw new Error('路段折线含非有限坐标');
  }
  if (!Array.isArray(数据.街区)) throw new Error('街区不是数组');
  for (const 街 of 数据.街区) {
    if (!Array.isArray(街.多边形) || 街.多边形.length < 3) throw new Error(`街区轮廓无效：${街.id}`);
    let 面积 = 0;
    for (let i = 0, j = 街.多边形.length - 1; i < 街.多边形.length; j = i++) {
      const 甲 = 街.多边形[j];
      const 乙 = 街.多边形[i];
      if (!Number.isFinite(甲.x) || !Number.isFinite(甲.z) || !Number.isFinite(乙.x) || !Number.isFinite(乙.z)) throw new Error(`街区轮廓含非有限坐标：${街.id}`);
      面积 += 甲.x * 乙.z - 乙.x * 甲.z;
    }
    if (!(Math.abs(面积) > 1e-6)) throw new Error(`街区面积为零：${街.id}`);
  }
  if (!Array.isArray(数据.建筑)) throw new Error('建筑不是数组');
  if (!Array.isArray(数据.植被)) throw new Error('植被不是数组');
  if (!Array.isArray(数据.街道家具)) throw new Error('街道家具不是数组');
  if (!Array.isArray(数据.桥梁)) throw new Error('桥梁不是数组');
  for (const 桥 of 数据.桥梁) {
    if (!Number.isFinite(桥.起?.x) || !Number.isFinite(桥.起?.z) || !Number.isFinite(桥.止?.x) || !Number.isFinite(桥.止?.z)) throw new Error('桥梁起止点无效');
    if (!(桥.宽 > 0)) throw new Error('桥梁宽度无效');
  }
  for (const 楼 of 数据.建筑) {
    if (!Array.isArray(楼.占地) || 楼.占地.length < 3) throw new Error(`建筑占地无效：${楼.id}`);
    if (!(楼.高度 > 0)) throw new Error(`建筑高度无效：${楼.id}`);
    if (!Object.hasOwn(立面风格表, 楼.风格)) throw new Error(`建筑风格不在 12 风格表：${楼.风格}`);
  }
  for (const 盒 of 数据.碰撞?.建筑盒 ?? []) {
    if (!(盒.minX < 盒.maxX) || !(盒.minZ < 盒.maxZ)) throw new Error('碰撞盒平面无效');
    if (!Number.isFinite(盒.minY) || !Number.isFinite(盒.maxY) || !(盒.maxY > 盒.minY)) throw new Error('碰撞盒高度无效');
  }
  const 统计 = 数据.统计 ?? {};
  if (统计.建筑数 !== 数据.建筑.length) throw new Error('统计建筑数不一致');
  if (统计.碰撞盒数 !== 数据.碰撞?.建筑盒?.length) throw new Error('统计碰撞盒数不一致');
  if (统计.材质族数 !== 数据.材质族.length) throw new Error('统计材质族数不一致');
  if (统计.路网段 !== 数据.路网.主干道.length + 数据.路网.次干道.length + 数据.路网.土路.length) throw new Error('统计路网段不一致');
  const 三角形估算 = 数据.建筑.length * 12 + 数据.植被.length * 24 + 数据.街道家具.length * 4 + 数据.桥梁.length * 8 + 统计.路网段 * 2;
  if (统计.三角形估算 !== 三角形估算) throw new Error(`统计三角形估算不一致：${统计.三角形估算} ≠ ${三角形估算}`);
  if (统计.街区数 !== 数据.街区.length) throw new Error('统计街区数不一致');
  if (统计.植被数 !== 数据.植被.length) throw new Error('统计植被数不一致');
  if (统计.家具数 !== 数据.街道家具.length) throw new Error('统计家具数不一致');
  if (统计.桥梁数 !== 数据.桥梁.length) throw new Error('统计桥梁数不一致');
  return true;
}

export const 世界树木 = (() => {
  const 点 = [];
  for (const 块 of 街区表) {
    const 环 = 块.poly;
    for (let i = 0; i < 环.length; i++) {
      const 甲 = 环[i];
      const 乙 = 环[(i + 1) % 环.length];
      const 长 = Math.hypot(乙.x - 甲.x, 乙.z - 甲.z);
      const 段数 = Math.max(1, Math.floor(长 / 14));
      for (let k = 0; k < 段数; k++) {
        const t = (k + 0.5) / 段数;
        点.push(甲.x + (乙.x - 甲.x) * t, 甲.z + (乙.z - 甲.z) * t);
      }
    }
  }
  return 点;
})();
