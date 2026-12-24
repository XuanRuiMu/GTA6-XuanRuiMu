import * as THREE from 'three/webgpu';
import { 区块坐标, 区块列行, 区块边界, 是骨架陆地 } from '../../../shared/domain/世界骨架.js';
import { 立面风格表, 材质族色 } from '../../../shared/domain/世界材质族.js';
import { 取区块数据, 校验区块数据, 取区块锚点, 取区块地形高 } from './世界区块构建.js';
import { 路网宽度表, 取地形高 } from './街区生成器/区块生成基类.js';
import { 取图谱材质族 } from './植被图谱.js';
import { 取区块材质 } from './材质库.js';

export const 区块档位表 = Object.freeze({
  low: Object.freeze({ 活跃区块: 12, 预取半径米: 520, LOD0半径米: 320 }),
  medium: Object.freeze({ 活跃区块: 16, 预取半径米: 720, LOD0半径米: 320 }),
  high: Object.freeze({ 活跃区块: 20, 预取半径米: 800, LOD0半径米: 320 })
});
export const 活跃区块上限 = Object.freeze({
  low: 区块档位表.low.活跃区块,
  medium: 区块档位表.medium.活跃区块,
  high: 区块档位表.high.活跃区块
});
export const 区块预取半径米 = Object.freeze({
  low: 区块档位表.low.预取半径米,
  medium: 区块档位表.medium.预取半径米,
  high: 区块档位表.high.预取半径米
});
export const 区块每帧上限 = 1;
export const 首屏预热区块数 = 9;
export const 释放每帧上限 = 2;
export const 区块网格桶数 = Object.freeze({ LOD0: 5, LOD1: 2 });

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

const 族色缓存 = new Map();

function 取族色(族) {
  let 色 = 族色缓存.get(族);
  if (!色) {
    色 = new THREE.Color(材质族色[族] ?? 材质族色.混凝土);
    族色缓存.set(族, 色);
  }
  return 色;
}

const 盒面表 = Object.freeze([
  { 法: [1, 0, 0], 角: [[1, -1, -1], [1, 1, -1], [1, 1, 1], [1, -1, 1]] },
  { 法: [-1, 0, 0], 角: [[-1, -1, 1], [-1, 1, 1], [-1, 1, -1], [-1, -1, -1]] },
  { 法: [0, 1, 0], 角: [[-1, 1, 1], [1, 1, 1], [1, 1, -1], [-1, 1, -1]] },
  { 法: [0, -1, 0], 角: [[-1, -1, -1], [1, -1, -1], [1, -1, 1], [-1, -1, 1]] },
  { 法: [0, 0, 1], 角: [[-1, -1, 1], [1, -1, 1], [1, 1, 1], [-1, 1, 1]] },
  { 法: [0, 0, -1], 角: [[-1, 1, -1], [1, 1, -1], [1, -1, -1], [-1, -1, -1]] }
]);

function 建桶组() {
  const 桶表 = new Map();
  const 取 = (名) => {
    let 桶 = 桶表.get(名);
    if (!桶) {
      桶 = { 位置: 建立缓冲(3072), 颜色: 建立缓冲(3072), 法线: 建立缓冲(3072), 索引: 建立索引缓冲(3072) };
      桶表.set(名, 桶);
    }
    return 桶;
  };
  const 顶点 = (桶, 色, x, y, z, 法x, 法y, 法z) => {
    const 序 = 桶.位置.取序();
    桶.位置.增(x, y, z);
    桶.颜色.增(色.r, 色.g, 色.b);
    桶.法线.增(法x, 法y, 法z);
    return 序;
  };
  const 盒 = (名, 宽, 高, 深, 中心x, 中心y, 中心z, 旋转, 族) => {
    const 桶 = 取(名);
    const 色 = 取族色(族);
    const 半宽 = 宽 * 0.5;
    const 半高 = 高 * 0.5;
    const 半深 = 深 * 0.5;
    const 余 = Math.cos(旋转 || 0);
    const 正 = Math.sin(旋转 || 0);
    for (const 面 of 盒面表) {
      const 序们 = [0, 0, 0, 0];
      for (let i = 0; i < 4; i++) {
        const 角 = 面.角[i];
        const 局部x = 角[0] * 半宽;
        const 局部y = 角[1] * 半高;
        const 局部z = 角[2] * 半深;
        序们[i] = 顶点(桶, 色, 中心x + 局部x * 余 + 局部z * 正, 中心y + 局部y, 中心z - 局部x * 正 + 局部z * 余,
          面.法[0] * 余 + 面.法[2] * 正, 面.法[1], -面.法[0] * 正 + 面.法[2] * 余);
      }
      桶.索引.增(序们[0], 序们[1], 序们[2]);
      桶.索引.增(序们[0], 序们[2], 序们[3]);
    }
  };
  const 柱 = (名, 半径, 高, x, 底y, z, 段, 族) => {
    const 桶 = 取(名);
    const 色 = 取族色(族);
    const 顶y = 底y + 高;
    const 顶心 = 顶点(桶, 色, x, 顶y, z, 0, 1, 0);
    for (let i = 0; i < 段; i++) {
      const 角0 = (Math.PI * 2 * i) / 段;
      const 角1 = (Math.PI * 2 * (i + 1)) / 段;
      const 法0x = Math.cos(角0);
      const 法0z = Math.sin(角0);
      const 法1x = Math.cos(角1);
      const 法1z = Math.sin(角1);
      const a = 顶点(桶, 色, x + 法0x * 半径, 底y, z + 法0z * 半径, 法0x, 0, 法0z);
      const b = 顶点(桶, 色, x + 法0x * 半径, 顶y, z + 法0z * 半径, 法0x, 0, 法0z);
      const c = 顶点(桶, 色, x + 法1x * 半径, 顶y, z + 法1z * 半径, 法1x, 0, 法1z);
      const d = 顶点(桶, 色, x + 法1x * 半径, 底y, z + 法1z * 半径, 法1x, 0, 法1z);
      桶.索引.增(a, b, c);
      桶.索引.增(a, c, d);
      桶.索引.增(顶心, c, b);
    }
  };
  const 锥 = (名, 半径, 高, x, 底y, z, 段, 族) => {
    const 桶 = 取(名);
    const 色 = 取族色(族);
    const 顶y = 底y + 高;
    const 底心 = 顶点(桶, 色, x, 底y, z, 0, -1, 0);
    const 斜 = Math.hypot(高, 半径) || 1;
    for (let i = 0; i < 段; i++) {
      const 角0 = (Math.PI * 2 * i) / 段;
      const 角1 = (Math.PI * 2 * (i + 1)) / 段;
      const 中 = (角0 + 角1) * 0.5;
      const 法x = (Math.cos(中) * 高) / 斜;
      const 法z = (Math.sin(中) * 高) / 斜;
      const 法y = 半径 / 斜;
      const a = 顶点(桶, 色, x + Math.cos(角0) * 半径, 底y, z + Math.sin(角0) * 半径, 法x, 法y, 法z);
      const b = 顶点(桶, 色, x + Math.cos(角1) * 半径, 底y, z + Math.sin(角1) * 半径, 法x, 法y, 法z);
      const c = 顶点(桶, 色, x, 顶y, z, 法x, 法y, 法z);
      桶.索引.增(a, c, b);
      桶.索引.增(底心, a, b);
    }
  };
  return { 取, 顶点, 盒, 柱, 锥, 桶表 };
}

function 取建筑基高(数据, 盒) {
  const 中心x = (盒.minX + 盒.maxX) / 2;
  const 中心z = (盒.minZ + 盒.maxZ) / 2;
  const 取 = (x, z) => 取地形高(数据.地形, 数据.边界, x, z);
  return Math.min(取(中心x, 中心z), 取(盒.minX, 盒.minZ), 取(盒.maxX, 盒.minZ), 取(盒.maxX, 盒.maxZ), 取(盒.minX, 盒.maxZ));
}

function 建立缓冲(初始值数) {
  let 数据 = new Float32Array(初始值数);
  let 长度 = 0;
  return {
    增(x, y, z) {
      if (长度 + 3 > 数据.length) {
        const 更大 = new Float32Array(Math.max(数据.length * 2, 长度 + 3));
        更大.set(数据);
        数据 = 更大;
      }
      数据[长度] = x;
      数据[长度 + 1] = y;
      数据[长度 + 2] = z;
      长度 += 3;
    },
    取序() {
      return 长度 / 3;
    },
    定格() {
      return 数据.slice(0, 长度);
    }
  };
}

function 建立索引缓冲(初始格数) {
  let 数据 = new Uint32Array(初始格数);
  let 长度 = 0;
  return {
    增(甲, 乙, 丙) {
      if (长度 + 3 > 数据.length) {
        const 更大 = new Uint32Array(Math.max(数据.length * 2, 长度 + 3));
        更大.set(数据);
        数据 = 更大;
      }
      数据[长度] = 甲;
      数据[长度 + 1] = 乙;
      数据[长度 + 2] = 丙;
      长度 += 3;
    },
    三角数() {
      return 长度 / 3;
    },
    定格() {
      return 数据.slice(0, 长度);
    }
  };
}

const 路面分段表 = Object.freeze({
  主干道: Object.freeze({ 横向数: 8, 步长米: 4, 余量米: 0.32 }),
  次干道: Object.freeze({ 横向数: 8, 步长米: 4, 余量米: 0.31 }),
  土路: Object.freeze({ 横向数: 12, 步长米: 2, 余量米: 0.3 })
});
export const 路面面层余量米 = 路面分段表.主干道.余量米;
const 路面裙深米 = 0.05;

function 写路面(桶组, 数据) {
  const 线键 = (线) => {
    const 正 = 线.map(点 => `${Math.round(点.x * 100)},${Math.round(点.z * 100)}`).join('|');
    const 反 = [...线].reverse().map(点 => `${Math.round(点.x * 100)},${Math.round(点.z * 100)}`).join('|');
    return 正 <= 反 ? 正 : 反;
  };
  const 土路键 = new Set(数据.路网.土路.map(线键));
  const 已画 = new Set();
  const 路族 = [
    [数据.路网.主干道, '沥青', 路网宽度表.主干道, 路面分段表.主干道],
    [数据.路网.次干道, '混凝土', 路网宽度表.次干道, 路面分段表.次干道],
    [数据.路网.土路, '土路', 路网宽度表.土路, 路面分段表.土路]
  ];
  const 桶 = 桶组.取('路面');
  const 索引 = 桶.索引;
  const 裙深 = 路面裙深米;
  let 色 = 取族色('沥青');
  const 顶面顶点 = (x, y, z) => 桶组.顶点(桶, 色, x, y, z, 0, 1, 0);
  const 裙顶点 = (x, y, z, nx, nz) => 桶组.顶点(桶, 色, x, y, z, nx, 0, nz);
  for (const [线们, 族, 宽, 分段] of 路族) {
    色 = 取族色(族);
    const 横向数 = 分段.横向数;
    const 步长 = 分段.步长米;
    const 余量 = 分段.余量米;
    const 行宽 = 横向数 + 1;
    for (const 线 of 线们) {
      const 键 = 线键(线);
      if (已画.has(键)) continue;
      if (族 === '混凝土' && 土路键.has(键)) continue;
      已画.add(键);
      for (let i = 0; i + 1 < 线.length; i++) {
        const 甲 = 线[i];
        const 乙 = 线[i + 1];
        const dx = 乙.x - 甲.x;
        const dz = 乙.z - 甲.z;
        const 长 = Math.hypot(dx, dz);
        if (长 < 1) continue;
        const nx = -dz / 长;
        const nz = dx / 长;
        const 段数 = Math.max(1, Math.ceil(长 / 步长));
        const 序表 = new Int32Array((段数 + 1) * 行宽);
        const 左表 = new Float64Array((段数 + 1) * 4);
        const 右表 = new Float64Array((段数 + 1) * 4);
        for (let k = 0; k <= 段数; k++) {
          const t = k / 段数;
          const x = 甲.x + dx * t;
          const z = 甲.z + dz * t;
          const 基 = k * 行宽;
          for (let j = 0; j < 行宽; j++) {
            const s = -0.5 + j / 横向数;
            const px = x + nx * 宽 * s;
            const pz = z + nz * 宽 * s;
            const h = 取地形高(数据.地形, 数据.边界, px, pz);
            序表[基 + j] = 顶面顶点(px, h + 余量, pz);
            if (j === 0) {
              const 游 = k * 4;
              右表[游] = px;
              右表[游 + 1] = pz;
              右表[游 + 2] = h + 余量;
              右表[游 + 3] = h - 裙深;
            } else if (j === 横向数) {
              const 游 = k * 4;
              左表[游] = px;
              左表[游 + 1] = pz;
              左表[游 + 2] = h + 余量;
              左表[游 + 3] = h - 裙深;
            }
          }
        }
        for (let k = 0; k < 段数; k++) {
          const 上 = k * 行宽;
          const 下 = 上 + 行宽;
          for (let j = 0; j < 横向数; j++) {
            const a = 序表[上 + j];
            const b = 序表[上 + j + 1];
            const c = 序表[下 + j];
            const d = 序表[下 + j + 1];
            索引.增(a, b, c);
            索引.增(c, b, d);
          }
          const 上缘 = k * 4;
          const 下缘 = 上缘 + 4;
          const 左0上 = 裙顶点(左表[上缘], 左表[上缘 + 2], 左表[上缘 + 1], nx, nz);
          const 左0下 = 裙顶点(左表[上缘], 左表[上缘 + 3], 左表[上缘 + 1], nx, nz);
          const 左1上 = 裙顶点(左表[下缘], 左表[下缘 + 2], 左表[下缘 + 1], nx, nz);
          const 左1下 = 裙顶点(左表[下缘], 左表[下缘 + 3], 左表[下缘 + 1], nx, nz);
          索引.增(左0上, 左0下, 左1上);
          索引.增(左1上, 左0下, 左1下);
          const 右0上 = 裙顶点(右表[上缘], 右表[上缘 + 2], 右表[上缘 + 1], -nx, -nz);
          const 右1上 = 裙顶点(右表[下缘], 右表[下缘 + 2], 右表[下缘 + 1], -nx, -nz);
          const 右0下 = 裙顶点(右表[上缘], 右表[上缘 + 3], 右表[上缘 + 1], -nx, -nz);
          const 右1下 = 裙顶点(右表[下缘], 右表[下缘 + 3], 右表[下缘 + 1], -nx, -nz);
          索引.增(右0上, 右1上, 右0下);
          索引.增(右1上, 右1下, 右0下);
        }
      }
    }
  }
}

function 建区块网格(数据, lod) {
  const 组 = new THREE.Group();
  组.name = `世界区块_${数据.区块坐标.x}_${数据.区块坐标.z}`;
  组.matrixAutoUpdate = false;
  组.matrixWorldAutoUpdate = false;
  const 桶组 = 建桶组();
  for (const 楼 of 数据.建筑) {
    const 盒 = 包围盒(楼.占地);
    const 宽 = Math.max(1, 盒.maxX - 盒.minX);
    const 深 = Math.max(1, 盒.maxZ - 盒.minZ);
    const 高 = Math.max(1, 楼.高度);
    const 族 = 立面风格表[楼.风格]?.材质族 ?? '混凝土';
    const 基 = 取建筑基高(数据, 盒);
    桶组.盒('建筑', 宽, 高, 深, (盒.minX + 盒.maxX) / 2, 基 + 高 / 2, (盒.minZ + 盒.maxZ) / 2, 0, 族);
  }
  if (lod === 0) {
    写路面(桶组, 数据);
    for (const 植 of 数据.植被) {
      const 高 = Math.max(0.6, 植.高);
      const 冠 = Math.max(0.4, 植.冠幅);
      const 族 = 取图谱材质族(植.类型);
      const 基 = 取地形高(数据.地形, 数据.边界, 植.点.x, 植.点.z);
      桶组.柱('植被', Math.min(0.35, 冠 * 0.08), 高 * 0.5, 植.点.x, 基, 植.点.z, 5, '木材');
      桶组.锥('植被', 冠 / 2, 高 * 0.6, 植.点.x, 基 + 高 * 0.4, 植.点.z, 6, 族);
    }
    for (const 件 of 数据.街道家具) {
      const x = 件.点.x;
      const z = 件.点.z;
      const 朝向 = 件.朝向 ?? 0;
      const 基 = 取地形高(数据.地形, 数据.边界, x, z);
      if (件.类型 === '路灯') {
        桶组.柱('家具', 0.08, 6, x, 基, z, 5, '金属');
        桶组.盒('家具', 0.9, 0.12, 0.24, x + Math.cos(朝向) * 0.45, 基 + 6, z + Math.sin(朝向) * 0.45, 朝向, '发光');
      } else if (件.类型 === '长椅') {
        桶组.盒('家具', 1.6, 0.45, 0.5, x, 基 + 0.225, z, 朝向, '木材');
      } else if (件.类型 === '垃圾桶') {
        桶组.柱('家具', 0.28, 0.9, x, 基, z, 6, '金属');
      } else if (件.类型 === '消防栓') {
        桶组.柱('家具', 0.16, 0.7, x, 基, z, 6, '锈迹金属');
      } else if (件.类型 === '报刊箱') {
        桶组.盒('家具', 0.5, 1.0, 0.45, x, 基 + 0.5, z, 朝向, '金属');
      } else if (件.类型 === '路障') {
        桶组.盒('家具', 1.4, 0.9, 0.3, x, 基 + 0.45, z, 朝向, '标线');
      } else if (件.类型 === '交通标志牌') {
        桶组.柱('家具', 0.05, 2.4, x, 基, z, 5, '金属');
        桶组.盒('家具', 0.7, 0.7, 0.06, x, 基 + 2.5, z, 朝向, '标线');
      } else if (件.类型 === '遮阳伞') {
        桶组.柱('家具', 0.05, 2.2, x, 基, z, 5, '金属');
        桶组.锥('家具', 1.2, 0.5, x, 基 + 2.2, z, 8, '涂鸦');
      } else if (件.类型 === '护栏') {
        桶组.盒('家具', 1.8, 0.9, 0.08, x, 基 + 0.45, z, 朝向, '金属');
      } else {
        桶组.盒('家具', 0.6, 0.8, 0.6, x, 基 + 0.4, z, 朝向, '金属');
      }
    }
  }
  for (const 桥 of 数据.桥梁) {
    const dx = 桥.止.x - 桥.起.x;
    const dz = 桥.止.z - 桥.起.z;
    const 长 = Math.hypot(dx, dz);
    if (长 < 1) continue;
    const 中x = (桥.起.x + 桥.止.x) / 2;
    const 中z = (桥.起.z + 桥.止.z) / 2;
    const ry = -Math.atan2(dz, dx);
    const nx = -dz / 长;
    const nz = dx / 长;
    const 宽 = Math.max(4, 桥.宽);
    const 起高 = 取地形高(数据.地形, 数据.边界, 桥.起.x, 桥.起.z);
    const 止高 = 取地形高(数据.地形, 数据.边界, 桥.止.x, 桥.止.z);
    const 桥面底 = Math.max(起高, 止高, 0) + 0.2;
    桶组.盒('桥', 长, 0.5, 宽, 中x, 桥面底 + 0.25, 中z, ry, '混凝土');
    for (const 侧 of [-1, 1]) {
      const 偏 = 宽 / 2 - 0.15;
      桶组.盒('桥', 长, 0.6, 0.2, 中x + nx * 偏 * 侧, 桥面底 + 0.8, 中z + nz * 偏 * 侧, ry, '金属');
    }
    for (const 比 of [0.25, 0.75]) {
      const px = 桥.起.x + dx * 比;
      const pz = 桥.起.z + dz * 比;
      const 底 = 取地形高(数据.地形, 数据.边界, px, pz);
      const 高 = Math.max(0.5, 桥面底 - 底);
      桶组.柱('桥', 0.9, 高, px, 底, pz, 6, '混凝土');
    }
  }
  const 几何们 = [];
  let 三角形数 = 0;
  let 顶点数 = 0;
  for (const [桶名, 桶] of 桶组.桶表) {
    if (!桶.索引.三角数()) continue;
    const 几何 = new THREE.BufferGeometry();
    几何.setAttribute('position', new THREE.BufferAttribute(桶.位置.定格(), 3));
    几何.setAttribute('color', new THREE.BufferAttribute(桶.颜色.定格(), 3));
    几何.setAttribute('normal', new THREE.BufferAttribute(桶.法线.定格(), 3));
    几何.setIndex(new THREE.BufferAttribute(桶.索引.定格(), 1));
    三角形数 += 桶.索引.三角数();
    顶点数 += 桶.位置.取序();
    const 网格 = new THREE.Mesh(几何, 取区块材质(桶名));
    网格.name = `世界区块网格_${数据.区块坐标.x}_${数据.区块坐标.z}_${桶名}`;
    网格.castShadow = lod === 0;
    网格.receiveShadow = true;
    网格.matrixAutoUpdate = false;
    网格.matrixWorldAutoUpdate = false;
    组.add(网格);
    几何们.push(几何);
  }
  return { 组, 几何们, 三角形数, 顶点数 };
}

export { 建区块网格 as 构建区块网格 };

function 建区块碰撞盒(数据, 键) {
  const 盒们 = [];
  for (const 盒 of 数据.碰撞?.建筑盒 ?? []) {
    盒们.push({ minX: 盒.minX, maxX: 盒.maxX, minZ: 盒.minZ, maxZ: 盒.maxZ, minY: 盒.minY, maxY: 盒.maxY, 区块: 键 });
  }
  for (const 锚 of 取区块锚点(数据.区块坐标.x, 数据.区块坐标.z)) {
    const 基 = 取建筑基高(数据, 锚);
    盒们.push({ minX: 锚.minX, maxX: 锚.maxX, minZ: 锚.minZ, maxZ: 锚.maxZ, minY: 基 - 0.5, maxY: 基 + Math.max(1, 锚.height), 区块: 键, 锚点: 锚.场所 });
  }
  return 盒们;
}

export function 创建世界区块流式({ 档位 = 'medium', 场景 = null } = {}) {
  const 状态 = { 档位, 活跃: new Map(), 中心: { x: 0, z: 0 }, 生成次数: 0, 卸载次数: 0, LOD切换次数: 0, 待建: 0, 候选数: 0, 保留数: 0, 碰撞盒表: [], 最大网格数: 0, 最大三角形数: 0, 最大顶点数: 0 };
  const 档 = 区块档位表[档位] ?? 区块档位表.medium;
  const 上限 = 档.活跃区块;
  const 半径 = 档.预取半径米;

  const 待释放 = [];

  function 释放排队(数量 = 释放每帧上限) {
    let 释放 = 0;
    while (待释放.length && 释放 < 数量) {
      待释放.shift().dispose();
      释放 += 1;
    }
  }

  function 卸载(键) {
    const 项 = 状态.活跃.get(键);
    if (!项) return;
    if (项.组 && 场景) 场景.remove(项.组);
    for (const 几何 of 项.几何们) 待释放.push(几何);
    for (const 盒 of 项.碰撞盒) {
      const 序 = 状态.碰撞盒表.indexOf(盒);
      if (序 >= 0) 状态.碰撞盒表.splice(序, 1);
    }
    状态.活跃.delete(键);
    状态.卸载次数 += 1;
  }

  function 更新(位置) {
    释放排队();
    if (!位置 || !Number.isFinite(位置.x) || !Number.isFinite(位置.z)) return 状态.活跃;
    const 中心 = 区块坐标(位置.x, 位置.z);
    if (!中心) return 状态.活跃;
    状态.中心 = { x: 位置.x, z: 位置.z };
    const { 列, 行 } = 区块列行();
    const 候选 = [];
    for (let dx = -3; dx <= 3; dx++) {
      for (let dz = -3; dz <= 3; dz++) {
        const ix = 中心.ix + dx;
        const iz = 中心.iz + dz;
        if (ix < 0 || iz < 0 || ix >= 列 || iz >= 行) continue;
        const 边界 = 区块边界(ix, iz);
        const 块心x = (边界.minX + 边界.maxX) / 2;
        const 块心z = (边界.minZ + 边界.maxZ) / 2;
        const 离x = Math.max(0, Math.abs(位置.x - 块心x) - (边界.maxX - 边界.minX) / 2);
        const 离z = Math.max(0, Math.abs(位置.z - 块心z) - (边界.maxZ - 边界.minZ) / 2);
        const 距离 = Math.hypot(离x, 离z);
        if (距离 > 半径) continue;
        候选.push({ ix, iz, 距离 });
      }
    }
    候选.sort((甲, 乙) => (甲.距离 - 乙.距离) || (甲.ix - 乙.ix) || (甲.iz - 乙.iz));
    const 保留 = new Map();
    for (const 项 of 候选) {
      if (保留.size >= 上限) break;
      保留.set(`${项.ix},${项.iz}`, 项);
    }
    for (const 键 of [...状态.活跃.keys()]) {
      if (!保留.has(键)) 卸载(键);
    }
    let 已建 = false;
    for (const [键, 项] of 保留) {
      if (状态.活跃.has(键)) continue;
      const 数据 = 取区块数据(项.ix, 项.iz);
      if (!数据) continue;
      校验区块数据(数据);
      const lod = 项.距离 <= 档.LOD0半径米 ? 0 : 1;
      const 网格 = 场景 ? 建区块网格(数据, lod) : null;
      if (网格) 场景.add(网格.组);
      const 碰撞盒 = 建区块碰撞盒(数据, 键);
      状态.碰撞盒表.push(...碰撞盒);
      if (网格) {
        状态.最大网格数 = Math.max(状态.最大网格数, 网格.组.children.length);
        状态.最大三角形数 = Math.max(状态.最大三角形数, 网格.三角形数);
        状态.最大顶点数 = Math.max(状态.最大顶点数, 网格.顶点数);
      }
      状态.活跃.set(键, { ix: 项.ix, iz: 项.iz, 数据, lod, 距离: 项.距离, 组: 网格?.组 ?? null, 几何们: 网格?.几何们 ?? [], 碰撞盒 });
      状态.生成次数 += 1;
      已建 = true;
      break;
    }
    if (!已建 && 场景) {
      for (const [键, 项] of 保留) {
        const 项态 = 状态.活跃.get(键);
        if (!项态) continue;
        const lod = 项.距离 <= 档.LOD0半径米 ? 0 : 1;
        if (项态.lod === lod) continue;
        if (项态.组) 场景.remove(项态.组);
        for (const 几何 of 项态.几何们) 几何.dispose();
        const 网格 = 建区块网格(项态.数据, lod);
        场景.add(网格.组);
        项态.lod = lod;
        项态.组 = 网格.组;
        项态.几何们 = 网格.几何们;
        状态.最大网格数 = Math.max(状态.最大网格数, 网格.组.children.length);
        状态.最大三角形数 = Math.max(状态.最大三角形数, 网格.三角形数);
        状态.最大顶点数 = Math.max(状态.最大顶点数, 网格.顶点数);
        状态.LOD切换次数 += 1;
        break;
      }
    }
    状态.候选数 = 候选.length;
    状态.保留数 = 保留.size;
    状态.待建 = 保留.size - 状态.活跃.size;
    return 状态.活跃;
  }

  function 释放() {
    for (const 键 of [...状态.活跃.keys()]) 卸载(键);
    状态.活跃.clear();
    状态.碰撞盒表.length = 0;
    释放排队(Infinity);
  }

  function 统计() {
    let lod0 = 0;
    let lod1 = 0;
    for (const 项 of 状态.活跃.values()) {
      if (项.lod === 0) lod0 += 1;
      else lod1 += 1;
    }
    return {
      档位,
      活跃: 状态.活跃.size,
      上限,
      半径,
      生成次数: 状态.生成次数,
      卸载次数: 状态.卸载次数,
      LOD切换次数: 状态.LOD切换次数,
      LOD0: lod0,
      LOD1: lod1,
      待建: 状态.待建,
      候选数: 状态.候选数,
      保留数: 状态.保留数,
      每帧上限: 区块每帧上限,
      场景: Boolean(场景),
      碰撞盒数: 状态.碰撞盒表.length,
      最大单块网格数: 状态.最大网格数,
      最大单块三角形: 状态.最大三角形数,
      最大单块顶点: 状态.最大顶点数
    };
  }

  function 预热(位置, 数量 = 2) {
    const 目标 = Math.max(1, Math.min(上限, Math.floor(Number(数量) || 1)));
    const 起 = performance.now();
    for (let i = 0; i < 目标; i += 1) {
      更新(位置);
      if (状态.待建 <= 0) break;
    }
    return { 活跃: 状态.活跃.size, 生成次数: 状态.生成次数, 毫秒: Math.round(performance.now() - 起) };
  }

  return {
    状态,
    更新,
    预热,
    释放,
    活跃区块数: () => 状态.活跃.size,
    是陆地: (x, z) => 是骨架陆地(x, z),
    地面高: (x, z) => 取区块地形高(x, z),
    统计
  };
}
