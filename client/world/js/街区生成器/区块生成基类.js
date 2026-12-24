import { 区域表, 区域索引, 取区域, 取子区 } from '../../../../shared/domain/区域表.js';
import { 区块坐标, 取区块元按索引, 是骨架陆地, 取区域骨架 } from '../../../../shared/domain/世界骨架.js';
import { 区域骨架数据表 } from '../../../../shared/domain/世界骨架数据.js';
import { 点在多边形集合内 } from '../../../../shared/domain/世界几何.js';
import { 世界桥梁表 } from '../../../../shared/domain/世界路网.js';
import { 区域材质族, 通用材质族, 立面风格表, 区域立面风格表 } from '../../../../shared/domain/世界材质族.js';
import { 植被图谱表, 取区域树种, 取共享品种 } from '../植被图谱.js';
import { 建生成结果, 推导区块表 } from './街区生成器.js';
import {
  室内场所表,
  室内场所序列,
  房间内净半宽,
  房间内净半深,
  场所门宽,
  世界位置转局部,
  局部位置转世界
} from '../../../../shared/domain/室内场所.js';

const 区块生成基类版本 = 2;
const 区块水面高度 = -2.2;
const 卡拉加山海岸坡度 = 0.53;
const 区域海岸衰减米 = Object.freeze({ 罪恶都市: 200, 雷奥尼达群岛: 150, 草河: 150, 盖尔霍恩港: 200, 安布罗西亚: 250 });
export const 路网宽度表 = Object.freeze({ 主干道: 28, 次干道: 16, 土路: 10, 赛道: 14 });

export function 散列文本(文本) {
  let 值 = 2166136261;
  for (let i = 0; i < 文本.length; i++) {
    值 ^= 文本.charCodeAt(i);
    值 = Math.imul(值, 16777619);
  }
  return 值 >>> 0;
}

export function 区块随机(区域id, 种子, ix, iz, 盐 = '') {
  let 状态 = 散列文本(`${区域id}|${种子}|${ix}|${iz}|${盐}`) || 1;
  return () => {
    状态 ^= 状态 << 13;
    状态 >>>= 0;
    状态 ^= 状态 >>> 17;
    状态 ^= 状态 << 5;
    状态 >>>= 0;
    return 状态 / 4294967296;
  };
}

function 在区域陆地轮廓内(区域id, x, z) {
  return 点在多边形集合内(区域骨架数据表[区域id]?.陆地轮廓 ?? [], x, z);
}

export function 水面高程(区域id, x, z) {
  if (区域id === '草河') return -0.5;
  if (区域id === '卡拉加山' && Number.isFinite(x) && Number.isFinite(z)) {
    const 区域 = 区域索引.get('卡拉加山');
    if (区域 && 在区域陆地轮廓内('卡拉加山', x, z)) return 算卡拉加山高程(区域, x, z);
  }
  return 区块水面高度;
}

const 控制点缓存 = new Map();

function 取控制点(区域id) {
  let 点们 = 控制点缓存.get(区域id);
  if (!点们) {
    点们 = 区域骨架数据表[区域id]?.高程控制点 ?? [];
    控制点缓存.set(区域id, 点们);
  }
  return 点们;
}

const 矩形缓存 = new Map();

function 转矩形(多边形) {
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

function 取区域矩形(区域id) {
  let 缓存 = 矩形缓存.get(区域id);
  if (!缓存) {
    const 数据 = 区域骨架数据表[区域id];
    缓存 = {
      陆: (数据?.陆地轮廓 ?? []).map(转矩形),
      孔: (数据?.水域孔洞 ?? []).map(转矩形)
    };
    矩形缓存.set(区域id, 缓存);
  }
  return 缓存;
}

function 在矩形内(矩形, x, z) {
  return x >= 矩形.minX && x <= 矩形.maxX && z >= 矩形.minZ && z <= 矩形.maxZ;
}

function 是区域陆地(矩形表, x, z) {
  let 陆 = false;
  for (const 矩形 of 矩形表.陆) {
    if (在矩形内(矩形, x, z)) {
      陆 = true;
      break;
    }
  }
  if (!陆) return false;
  for (const 矩形 of 矩形表.孔) if (在矩形内(矩形, x, z)) return false;
  return true;
}

function 到水域距离(区域id, x, z) {
  const 矩形表 = 取区域矩形(区域id);
  let 最小 = Infinity;
  for (const 矩形 of 矩形表.陆) {
    if (!在矩形内(矩形, x, z)) continue;
    const 夹z = Math.max(矩形.minZ, Math.min(矩形.maxZ, z));
    const 夹x = Math.max(矩形.minX, Math.min(矩形.maxX, x));
    const 边们 = [
      [矩形.minX, 夹z, 矩形.minX - 1, 夹z],
      [矩形.maxX, 夹z, 矩形.maxX + 1, 夹z],
      [夹x, 矩形.minZ, 夹x, 矩形.minZ - 1],
      [夹x, 矩形.maxZ, 夹x, 矩形.maxZ + 1]
    ];
    for (const [边x, 边z, 外x, 外z] of 边们) {
      if (是区域陆地(矩形表, 外x, 外z)) continue;
      const 距 = Math.hypot(x - 边x, z - 边z);
      if (距 < 最小) 最小 = 距;
    }
  }
  for (const 矩形 of 矩形表.孔) {
    const dx = Math.max(矩形.minX - x, 0, x - 矩形.maxX);
    const dz = Math.max(矩形.minZ - z, 0, z - 矩形.maxZ);
    const 距 = Math.hypot(dx, dz);
    if (距 < 最小) 最小 = 距;
  }
  return Number.isFinite(最小) ? 最小 : 0;
}

function 到外陆边界距离(区域id, x, z) {
  const 矩形表 = 取区域矩形(区域id);
  let 最小 = Infinity;
  for (const 矩形 of 矩形表.陆) {
    if (!在矩形内(矩形, x, z)) continue;
    const 距 = Math.min(x - 矩形.minX, 矩形.maxX - x, z - 矩形.minZ, 矩形.maxZ - z);
    if (距 < 最小) 最小 = 距;
  }
  return Number.isFinite(最小) ? 最小 : 0;
}

function 平滑噪声(区域id, x, z) {
  const 格 = 200;
  const gx = Math.floor(x / 格);
  const gz = Math.floor(z / 格);
  const tx = x / 格 - gx;
  const tz = z / 格 - gz;
  const sx = tx * tx * (3 - 2 * tx);
  const sz = tz * tz * (3 - 2 * tz);
  const 取 = (ix, iz) => 散列文本(`${区域id}|${ix}|${iz}`) / 4294967296;
  const a = 取(gx, gz);
  const b = 取(gx + 1, gz);
  const c = 取(gx, gz + 1);
  const d = 取(gx + 1, gz + 1);
  return (a * (1 - sx) + b * sx) * (1 - sz) + (c * (1 - sx) + d * sx) * sz;
}

function 算基础高程(区域, x, z) {
  const [最低, 最高] = 区域.海拔范围米;
  const 点们 = 取控制点(区域.id);
  let 权和 = 0;
  let 高和 = 0;
  for (const 点 of 点们) {
    const dx = x - 点.x;
    const dz = z - 点.z;
    const 权 = 1 / (dx * dx + dz * dz + 1);
    权和 += 权;
    高和 += 权 * 点.高度米;
  }
  const 基础 = 权和 > 0 ? 高和 / 权和 : 最低;
  const 噪声 = 平滑噪声(区域.id, x, z);
  const 起伏 = (最高 - 最低) * 0.02 * (噪声 - 0.5);
  return Math.max(最低, Math.min(最高, 基础 + 起伏));
}

function 算卡拉加山高程(区域, x, z) {
  const 基础 = 算基础高程(区域, x, z);
  const 距 = 到外陆边界距离('卡拉加山', x, z);
  const 升 = Math.min(基础 - 区块水面高度, 卡拉加山海岸坡度 * 距);
  return Number((区块水面高度 + 升).toFixed(2));
}

function 算陆地高程(区域, x, z) {
  if (区域.id === '卡拉加山') return 算卡拉加山高程(区域, x, z);
  const 水高 = 水面高程(区域.id);
  const 基础 = 算基础高程(区域, x, z);
  const 距 = 到水域距离(区域.id, x, z);
  const 衰减 = 区域海岸衰减米[区域.id] ?? 200;
  const 比 = Math.max(0, Math.min(1, 距 / 衰减));
  return Number((水高 + (基础 - 水高) * 比).toFixed(2));
}

export function 区块高程(区域id, x, z) {
  const 区域 = 取区域(x, z) ?? 区域索引.get(区域id);
  if (!区域) return 0;
  if (区域.id === '卡拉加山') {
    if (!在区域陆地轮廓内('卡拉加山', x, z)) return 区块水面高度;
    return 算卡拉加山高程(区域, x, z);
  }
  if (!是骨架陆地(x, z)) return 水面高程(区域.id);
  return 算陆地高程(区域, x, z);
}

export function 生成地形网格(区域id, bounds) {
  const 高程网格 = [];
  const 陆地掩码 = [];
  const 水面高度网格 = [];
  const 水高 = 水面高程(区域id);
  for (let i = 0; i < 17; i++) {
    const 行高 = [];
    const 行陆 = [];
    const 行水 = [];
    const x = bounds.minX + (i / 16) * (bounds.maxX - bounds.minX);
    for (let j = 0; j < 17; j++) {
      const z = bounds.minZ + (j / 16) * (bounds.maxZ - bounds.minZ);
      const 点区域 = 取区域(x, z) ?? 区域索引.get(区域id);
      const 陆 = 是骨架陆地(x, z);
      const 点水高 = 水面高程(点区域?.id ?? 区域id, x, z);
      行陆.push(陆);
      行高.push(陆 && 点区域 ? 算陆地高程(点区域, x, z) : 点水高);
      行水.push(点水高);
    }
    高程网格.push(行高);
    陆地掩码.push(行陆);
    水面高度网格.push(行水);
  }
  return { 高程网格, 陆地掩码, 水面高度: 水高, 水面高度网格 };
}

export function 取地形高(地形, bounds, x, z) {
  const 高 = 地形?.高程网格;
  if (!Array.isArray(高) || 高.length !== 17) return 0;
  const 宽 = bounds.maxX - bounds.minX;
  const 深 = bounds.maxZ - bounds.minZ;
  const fx = 宽 > 0 ? Math.max(0, Math.min(16, ((x - bounds.minX) / 宽) * 16)) : 0;
  const fz = 深 > 0 ? Math.max(0, Math.min(16, ((z - bounds.minZ) / 深) * 16)) : 0;
  const i0 = Math.floor(fx);
  const j0 = Math.floor(fz);
  const i1 = Math.min(16, i0 + 1);
  const j1 = Math.min(16, j0 + 1);
  const tx = fx - i0;
  const tz = fz - j0;
  const h00 = 高[i0][j0];
  const h10 = 高[i1][j0];
  const h01 = 高[i0][j1];
  const h11 = 高[i1][j1];
  if (tx + tz <= 1) return h00 + (h01 - h00) * tz + (h10 - h00) * tx;
  return h11 + (h01 - h11) * (1 - tx) + (h10 - h11) * (1 - tz);
}

function 取建筑基高(地形, bounds, 盒) {
  const 中心x = (盒.minX + 盒.maxX) / 2;
  const 中心z = (盒.minZ + 盒.maxZ) / 2;
  return Math.min(
    取地形高(地形, bounds, 中心x, 中心z),
    取地形高(地形, bounds, 盒.minX, 盒.minZ),
    取地形高(地形, bounds, 盒.maxX, 盒.minZ),
    取地形高(地形, bounds, 盒.maxX, 盒.maxZ),
    取地形高(地形, bounds, 盒.minX, 盒.maxZ)
  );
}

function 矩形四角(中心x, 中心z, 半宽, 半深) {
  return [
    { x: 中心x - 半宽, z: 中心z - 半深 },
    { x: 中心x + 半宽, z: 中心z - 半深 },
    { x: 中心x + 半宽, z: 中心z + 半深 },
    { x: 中心x - 半宽, z: 中心z + 半深 }
  ];
}

export function 包围盒(多边形) {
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

function 盒相交(甲, 乙, 余量 = 0) {
  return 甲.minX - 余量 < 乙.maxX && 甲.maxX + 余量 > 乙.minX && 甲.minZ - 余量 < 乙.maxZ && 甲.maxZ + 余量 > 乙.minZ;
}

function 点在矩形内(矩形, x, z) {
  return x >= 矩形.minX && x <= 矩形.maxX && z >= 矩形.minZ && z <= 矩形.maxZ;
}

function 裁剪线段(甲, 乙, 矩形) {
  let t0 = 0;
  let t1 = 1;
  const dx = 乙.x - 甲.x;
  const dz = 乙.z - 甲.z;
  const p = [-dx, dx, -dz, dz];
  const q = [甲.x - 矩形.minX, 矩形.maxX - 甲.x, 甲.z - 矩形.minZ, 矩形.maxZ - 甲.z];
  for (let i = 0; i < 4; i++) {
    if (p[i] === 0) {
      if (q[i] < 0) return null;
      continue;
    }
    const r = q[i] / p[i];
    if (p[i] < 0) {
      if (r > t1) return null;
      if (r > t0) t0 = r;
    } else {
      if (r < t0) return null;
      if (r < t1) t1 = r;
    }
  }
  const 起 = { x: 甲.x + t0 * dx, z: 甲.z + t0 * dz };
  const 止 = { x: 甲.x + t1 * dx, z: 甲.z + t1 * dz };
  if (Math.hypot(止.x - 起.x, 止.z - 起.z) < 0.001) return null;
  return [起, 止];
}

function 裁剪折线(线, 矩形) {
  const 段们 = [];
  for (let i = 0; i + 1 < 线.length; i++) {
    const 段 = 裁剪线段(线[i], 线[i + 1], 矩形);
    if (段) 段们.push(段);
  }
  return 段们;
}

function 线段交矩形(甲, 乙, 矩形) {
  if (点在矩形内(矩形, 甲.x, 甲.z) || 点在矩形内(矩形, 乙.x, 乙.z)) return true;
  return 裁剪线段(甲, 乙, 矩形) !== null;
}

function 点到线段距离(x, z, 甲, 乙) {
  const dx = 乙.x - 甲.x;
  const dz = 乙.z - 甲.z;
  const 长2 = dx * dx + dz * dz;
  const t = 长2 > 0 ? Math.max(0, Math.min(1, ((x - 甲.x) * dx + (z - 甲.z) * dz) / 长2)) : 0;
  return Math.hypot(x - 甲.x - dx * t, z - 甲.z - dz * t);
}

function 运河孔(中心线, 宽米) {
  const 半 = 宽米 / 2;
  const 盒 = 包围盒(中心线);
  return [
    { x: 盒.minX - 半, z: 盒.minZ - 半 },
    { x: 盒.maxX + 半, z: 盒.minZ - 半 },
    { x: 盒.maxX + 半, z: 盒.maxZ + 半 },
    { x: 盒.minX - 半, z: 盒.maxZ + 半 }
  ];
}

const 骨架缓存 = new Map();

function 取缓存骨架(区域id) {
  let 骨架 = 骨架缓存.get(区域id);
  if (!骨架) {
    骨架 = 取区域骨架(区域id);
    骨架缓存.set(区域id, 骨架);
  }
  return 骨架;
}

function 裁剪到陆地(线, 区域id, 步长 = 8) {
  const 结果 = [];
  for (let i = 0; i + 1 < 线.length; i++) {
    const 甲 = 线[i];
    const 乙 = 线[i + 1];
    const 长 = Math.hypot(乙.x - 甲.x, 乙.z - 甲.z);
    if (长 < 1) continue;
    const 段数 = Math.max(1, Math.ceil(长 / 步长));
    let 起 = null;
    let 前 = null;
    for (let k = 0; k <= 段数; k++) {
      const t = k / 段数;
      const 点 = { x: 甲.x + (乙.x - 甲.x) * t, z: 甲.z + (乙.z - 甲.z) * t };
      const 陆 = 是骨架陆地(点.x, 点.z);
      if (陆 && 起 === null) 起 = 点;
      if (!陆 && 起 !== null) {
        if (前 && Math.hypot(前.x - 起.x, 前.z - 起.z) >= 8) 结果.push([起, 前]);
        起 = null;
      }
      前 = 点;
    }
    if (起 !== null && 前 && Math.hypot(前.x - 起.x, 前.z - 起.z) >= 8) 结果.push([起, 前]);
  }
  return 结果;
}

function 找陆地横段(区域id, bounds) {
  const 中z = (bounds.minZ + bounds.maxZ) / 2;
  const 中x = (bounds.minX + bounds.maxX) / 2;
  const 扫 = (固定轴, 固定值, 起, 止) => {
    let 最好 = null;
    let 段起 = null;
    let 前 = null;
    for (let 值 = 起; 值 <= 止; 值 += 8) {
      const x = 固定轴 === 'z' ? 值 : 固定值;
      const z = 固定轴 === 'z' ? 固定值 : 值;
      const 陆 = 是骨架陆地(x, z);
      const 点 = { x, z };
      if (陆 && 段起 === null) 段起 = 点;
      if (!陆 && 段起 !== null) {
        if (前 && Math.hypot(前.x - 段起.x, 前.z - 段起.z) >= 16 && (!最好 || Math.hypot(前.x - 段起.x, 前.z - 段起.z) > Math.hypot(最好[1].x - 最好[0].x, 最好[1].z - 最好[0].z))) 最好 = [段起, 前];
        段起 = null;
      }
      前 = 点;
    }
    if (段起 !== null && 前 && Math.hypot(前.x - 段起.x, 前.z - 段起.z) >= 16 && (!最好 || Math.hypot(前.x - 段起.x, 前.z - 段起.z) > Math.hypot(最好[1].x - 最好[0].x, 最好[1].z - 最好[0].z))) 最好 = [段起, 前];
    return 最好;
  };
  return 扫('z', 中z, bounds.minX + 8, bounds.maxX - 8) ?? 扫('x', 中x, bounds.minZ + 8, bounds.maxZ - 8);
}

function 裁到陆地(线们, bounds, 区域id) {
  return (线们 ?? []).flatMap(线 => 裁剪折线(线, bounds)).flatMap(线 => 裁剪到陆地(线, 区域id));
}

const 陆地路网区域缓存 = new Map();
const 陆地路网分块缓存 = new Map();

function 建陆地路网缓存(区域id) {
  let 分块 = 陆地路网分块缓存.get(区域id);
  if (分块) return 分块;
  const 骨架 = 取缓存骨架(区域id).路网骨架;
  const 边界 = 区域索引.get(区域id).bounds;
  const 裁 = (线们) => 线们.flatMap(线 => 裁剪折线(线, 边界)).flatMap(线 => 裁剪到陆地(线, 区域id, 8));
  const 区域路 = {
    主干道: 裁(骨架.主干道),
    次干道: 裁(骨架.次干道),
    土路: [...裁(骨架.土路), ...裁(骨架.赛道)]
  };
  陆地路网区域缓存.set(区域id, 区域路);
  分块 = new Map();
  const 放 = (类别, 段) => {
    const 起 = 段[0];
    const 止 = 段[1];
    const 起坐标 = 区块坐标(Math.min(起.x, 止.x), Math.min(起.z, 止.z));
    const 止坐标 = 区块坐标(Math.max(起.x, 止.x), Math.max(起.z, 止.z));
    if (!起坐标 || !止坐标) return;
    for (let ix = 起坐标.ix; ix <= 止坐标.ix; ix++) {
      for (let iz = 起坐标.iz; iz <= 止坐标.iz; iz++) {
        const 键 = `${ix},${iz}`;
        let 桶 = 分块.get(键);
        if (!桶) {
          桶 = { 主干道: [], 次干道: [], 土路: [] };
          分块.set(键, 桶);
        }
        桶[类别].push(段);
      }
    }
  };
  for (const 段 of 区域路.主干道) 放('主干道', 段);
  for (const 段 of 区域路.次干道) 放('次干道', 段);
  for (const 段 of 区域路.土路) 放('土路', 段);
  陆地路网分块缓存.set(区域id, 分块);
  return 分块;
}

function 生成区块路网(区域id, bounds, 配置, 类型) {
  if (类型 === '水域') return { 主干道: [], 次干道: [], 土路: [] };
  const 分块 = 建陆地路网缓存(区域id);
  const 坐标 = 区块坐标(bounds.minX, bounds.minZ);
  const 桶 = 坐标 ? 分块.get(`${坐标.ix},${坐标.iz}`) : null;
  const 额外 = 配置.额外路网 ?? { 主干道: [], 次干道: [], 土路: [] };
  const 主干道 = (桶?.主干道 ?? []).flatMap(段 => 裁剪折线(段, bounds));
  const 次干道 = [
    ...(桶?.次干道 ?? []).flatMap(段 => 裁剪折线(段, bounds)),
    ...裁到陆地(额外.次干道, bounds, 区域id)
  ];
  const 土路 = [
    ...(桶?.土路 ?? []).flatMap(段 => 裁剪折线(段, bounds)),
    ...裁到陆地(额外.土路, bounds, 区域id)
  ];
  if (!主干道.length && !次干道.length && !土路.length) {
    const 段 = 找陆地横段(区域id, bounds);
    if (段) 土路.push(段);
  }
  return { 主干道, 次干道, 土路 };
}

function 路网线们(路网) {
  return [
    ...路网.主干道.map(线 => ({ 线, 宽: 路网宽度表.主干道 })),
    ...路网.次干道.map(线 => ({ 线, 宽: 路网宽度表.次干道 })),
    ...路网.土路.map(线 => ({ 线, 宽: 路网宽度表.土路 }))
  ];
}

function 到路网净距(路网, x, z) {
  let 最小 = Infinity;
  for (const { 线, 宽 } of 路网线们(路网)) {
    for (let i = 0; i + 1 < 线.length; i++) {
      const 距 = 点到线段距离(x, z, 线[i], 线[i + 1]) - 宽 / 2;
      if (距 < 最小) 最小 = 距;
    }
  }
  return 最小;
}

function 生成区块街区(区域id, bounds, 路网, 子区, 类型) {
  if (类型 === '水域') return [];
  const 用途 = 子区?.标签?.[0] ?? '混合';
  const xs = new Set([bounds.minX, bounds.maxX]);
  const zs = new Set([bounds.minZ, bounds.maxZ]);
  for (const { 线 } of 路网线们(路网)) {
    for (let i = 0; i + 1 < 线.length; i++) {
      const 甲 = 线[i];
      const 乙 = 线[i + 1];
      if (Math.abs(甲.x - 乙.x) < 0.001 && 甲.x > bounds.minX + 1 && 甲.x < bounds.maxX - 1) xs.add(甲.x);
      if (Math.abs(甲.z - 乙.z) < 0.001 && 甲.z > bounds.minZ + 1 && 甲.z < bounds.maxZ - 1) zs.add(甲.z);
    }
  }
  const 横 = [...xs].sort((甲, 乙) => 甲 - 乙);
  const 纵 = [...zs].sort((甲, 乙) => 甲 - 乙);
  const 街区们 = [];
  let 序 = 0;
  for (let i = 0; i + 1 < 横.length; i++) {
    for (let j = 0; j + 1 < 纵.length; j++) {
      const 中心x = (横[i] + 横[i + 1]) / 2;
      const 中心z = (纵[j] + 纵[j + 1]) / 2;
      if (!是骨架陆地(中心x, 中心z)) continue;
      街区们.push({
        id: `街区-${bounds.minX}-${bounds.minZ}-${序++}`,
        用途,
        类型: 用途,
        多边形: 矩形四角(中心x, 中心z, (横[i + 1] - 横[i]) / 2, (纵[j + 1] - 纵[j]) / 2)
      });
    }
  }
  if (街区们.length) return 街区们;
  for (const 格数 of [4, 8]) {
    const 格宽 = (bounds.maxX - bounds.minX) / 格数;
    const 格深 = (bounds.maxZ - bounds.minZ) / 格数;
    for (let i = 0; i < 格数; i++) {
      for (let j = 0; j < 格数; j++) {
        const 中心x = bounds.minX + (i + 0.5) * 格宽;
        const 中心z = bounds.minZ + (j + 0.5) * 格深;
        if (!是骨架陆地(中心x, 中心z)) continue;
        街区们.push({
          id: `街区-${bounds.minX}-${bounds.minZ}-${序++}`,
          用途,
          类型: 用途,
          多边形: 矩形四角(中心x, 中心z, 格宽 / 2, 格深 / 2)
        });
      }
    }
    if (街区们.length) return 街区们;
  }
  return 街区们;
}

function 取建筑规格(区域, 子区, 随机, 配置) {
  if (typeof 配置.建筑规格 === 'function') return 配置.建筑规格(区域, 子区, 随机);
  const 风格表 = 区域立面风格表[区域.id] ?? ['迈阿密装饰艺术'];
  const 风格 = 风格表[Math.floor(随机() * 风格表.length) % 风格表.length];
  const 天际线 = 区域.生态参数.天际线;
  const 高度 = Math.max(4, Math.min(天际线.最高高度米, 天际线.最低高度米 + 随机() * Math.max(2, 天际线.平均高度米 - 天际线.最低高度米)));
  return { 高度, 风格, 可步入: false };
}

function 取建筑尺寸(区域, 子区, 随机, 配置) {
  if (typeof 配置.建筑尺寸 === 'function') return 配置.建筑尺寸(区域, 子区, 随机);
  return { 半宽: 8 + 随机() * 6, 半深: 8 + 随机() * 6 };
}

function 可放置建筑(中心x, 中心z, 半宽, 半深, 路网, 避让盒, 已占盒) {
  const 角们 = 矩形四角(中心x, 中心z, 半宽, 半深);
  if (!是骨架陆地(中心x, 中心z)) return false;
  for (const 角 of 角们) if (!是骨架陆地(角.x, 角.z)) return false;
  const 盒 = { minX: 中心x - 半宽, maxX: 中心x + 半宽, minZ: 中心z - 半深, maxZ: 中心z + 半深 };
  for (const 避 of 避让盒) if (盒相交(盒, 避, 2)) return false;
  for (const 占 of 已占盒) if (盒相交(盒, 占, 1.5)) return false;
  if (到路网净距(路网, 中心x, 中心z) <= Math.max(半宽, 半深) + 2) return false;
  return true;
}

function 建楼(区域, 子区, 中心x, 中心z, 半宽, 半深, 规格, 序号, 选项) {
  const 风格 = 立面风格表[规格.风格] ? 规格.风格 : (区域立面风格表[区域.id]?.[0] ?? '迈阿密装饰艺术');
  const 最高 = 区域.生态参数.天际线.最高高度米;
  const 高度 = Number(Math.max(3, Math.min(最高, 规格.高度)).toFixed(1));
  const 层数 = Math.max(1, Math.round(高度 / 立面风格表[风格].层高));
  return {
    id: `区块-${选项.ix}-${选项.iz}-${序号}`,
    占地: 矩形四角(中心x, 中心z, 半宽, 半深),
    高度,
    层数,
    风格,
    可步入: Boolean(规格.可步入),
    门点: { x: 中心x, z: 中心z + 半深 },
    门向: 0,
    基面米: 0
  };
}

function 生成区块建筑(区域id, bounds, 路网, 子区, 随机, 配置, 选项) {
  if (选项.类型 === '水域') return [];
  const 区域 = 区域索引.get(区域id);
  if (!区域) return [];
  const 避让盒 = 选项.避让盒 ?? [];
  const 建筑 = [];
  const 已占盒 = [];
  const 密度 = 区域.密度倍率 * (子区?.建筑密度倍率 ?? 1) * (配置.建筑密度系数 ?? 1);
  const 概率 = 配置.建筑概率 ?? 0.6;
  const 格数 = 配置.建筑格数 ?? 4;
  const 格宽 = (bounds.maxX - bounds.minX) / 格数;
  const 格深 = (bounds.maxZ - bounds.minZ) / 格数;
  for (let i = 0; i < 格数; i++) {
    for (let j = 0; j < 格数; j++) {
      if (随机() > 密度 * 概率) continue;
      const 尺寸 = 取建筑尺寸(区域, 子区, 随机, 配置);
      const 半宽 = Math.min(尺寸.半宽, 格宽 / 2 - 1);
      const 半深 = Math.min(尺寸.半深, 格深 / 2 - 1);
      if (半宽 < 3 || 半深 < 3) continue;
      const 中心x = bounds.minX + (i + 0.5) * 格宽 + (随机() - 0.5) * Math.max(0, 格宽 - 半宽 * 2 - 4);
      const 中心z = bounds.minZ + (j + 0.5) * 格深 + (随机() - 0.5) * Math.max(0, 格深 - 半深 * 2 - 4);
      if (!可放置建筑(中心x, 中心z, 半宽, 半深, 路网, 避让盒, 已占盒)) continue;
      const 规格 = 取建筑规格(区域, 子区, 随机, 配置);
      const 楼 = 建楼(区域, 子区, 中心x, 中心z, 半宽, 半深, 规格, 建筑.length, 选项);
      建筑.push(楼);
      已占盒.push(包围盒(楼.占地));
    }
  }
  if (typeof 配置.特殊建筑 === 'function') {
    for (const 特 of 配置.特殊建筑(区域, 子区, bounds, 随机, 选项) ?? []) {
      if (!可放置建筑(特.中心x, 特.中心z, 特.半宽, 特.半深, 路网, 避让盒, 已占盒)) continue;
      const 楼 = 建楼(区域, 子区, 特.中心x, 特.中心z, 特.半宽, 特.半深, 特, 建筑.length, 选项);
      建筑.push(楼);
      已占盒.push(包围盒(楼.占地));
    }
  }
  if (!建筑.length) {
    for (let i = 0; i < 16 && !建筑.length; i++) {
      for (let j = 0; j < 16 && !建筑.length; j++) {
        const 中心x = bounds.minX + ((i + 0.5) / 16) * (bounds.maxX - bounds.minX);
        const 中心z = bounds.minZ + ((j + 0.5) / 16) * (bounds.maxZ - bounds.minZ);
        const 半宽 = 5;
        const 半深 = 5;
        if (!可放置建筑(中心x, 中心z, 半宽, 半深, 路网, 避让盒, 已占盒)) continue;
        const 规格 = typeof 配置.默认建筑 === 'function' ? 配置.默认建筑(区域, 子区, 随机) : 取建筑规格(区域, 子区, 随机, 配置);
        const 楼 = 建楼(区域, 子区, 中心x, 中心z, 半宽, 半深, 规格, 建筑.length, 选项);
        建筑.push(楼);
        已占盒.push(包围盒(楼.占地));
      }
    }
  }
  return 建筑;
}

function 在建筑内(建筑, x, z, 余量 = 1) {
  for (const 楼 of 建筑) {
    const 盒 = 包围盒(楼.占地);
    if (x >= 盒.minX - 余量 && x <= 盒.maxX + 余量 && z >= 盒.minZ - 余量 && z <= 盒.maxZ + 余量) return true;
  }
  return false;
}

function 生成区块植被(区域id, bounds, 建筑, 路网, 随机, 配置, 子区, 类型) {
  if (类型 === '水域') return [];
  const 区域 = 区域索引.get(区域id);
  if (!区域) return [];
  const 数量配置 = typeof 配置.植被数量 === 'function' ? 配置.植被数量(区域, 子区) : (配置.植被数量 ?? 12);
  const 数量 = Math.max(0, Math.round(数量配置 * (0.6 + 区域.密度倍率 * 0.8)));
  const 植被 = [];
  for (let i = 0; i < 数量 * 2 && 植被.length < 数量; i++) {
    const x = bounds.minX + 随机() * (bounds.maxX - bounds.minX);
    const z = bounds.minZ + 随机() * (bounds.maxZ - bounds.minZ);
    if (!是骨架陆地(x, z)) continue;
    if (在建筑内(建筑, x, z, 1)) continue;
    if (到路网净距(路网, x, z) < 1.5) continue;
    const 名 = 取区域树种(区域id, 随机());
    const 品种 = 植被图谱表[名];
    if (!品种) continue;
    const 高 = 品种.高度米[0] + 随机() * (品种.高度米[1] - 品种.高度米[0]);
    const 冠幅 = 品种.冠幅米[0] + 随机() * (品种.冠幅米[1] - 品种.冠幅米[0]);
    植被.push({ 类型: 名, 点: { x: Number(x.toFixed(2)), z: Number(z.toFixed(2)) }, 高: Number(高.toFixed(1)), 冠幅: Number(冠幅.toFixed(1)) });
  }
  if (!植被.length) {
    for (let i = 0; i < 16 && !植被.length; i++) {
      for (let j = 0; j < 16 && !植被.length; j++) {
        const x = bounds.minX + ((i + 0.5) / 16) * (bounds.maxX - bounds.minX);
        const z = bounds.minZ + ((j + 0.5) / 16) * (bounds.maxZ - bounds.minZ);
        if (!是骨架陆地(x, z) || 在建筑内(建筑, x, z, 1) || 到路网净距(路网, x, z) < 1.5) continue;
        const 名 = 取区域树种(区域id, 随机());
        const 品种 = 植被图谱表[名];
        if (!品种) continue;
        植被.push({ 类型: 名, 点: { x: Number(x.toFixed(2)), z: Number(z.toFixed(2)) }, 高: Number(((品种.高度米[0] + 品种.高度米[1]) / 2).toFixed(1)), 冠幅: Number(((品种.冠幅米[0] + 品种.冠幅米[1]) / 2).toFixed(1)) });
      }
    }
  }
  return 植被;
}

function 生成区块家具(区域id, bounds, 路网, 建筑, 随机, 配置, 子区, 类型) {
  if (类型 === '水域') return [];
  const 家具 = [];
  const 上限 = 配置.家具上限 ?? 36;
  const 海滨 = Boolean(子区?.标签?.some(标签 => 标签.includes('海滨') || 标签.includes('海湾') || 标签.includes('湖岸')));
  for (const { 线, 宽 } of 路网线们(路网)) {
    for (let i = 0; i + 1 < 线.length && 家具.length < 上限; i++) {
      const 甲 = 线[i];
      const 乙 = 线[i + 1];
      const dx = 乙.x - 甲.x;
      const dz = 乙.z - 甲.z;
      const 长 = Math.hypot(dx, dz);
      if (长 < 12) continue;
      const nx = -dz / 长;
      const nz = dx / 长;
      const 步长 = 30;
      const 数 = Math.max(1, Math.floor(长 / 步长));
      for (let k = 0; k <= 数 && 家具.length < 上限; k++) {
        const t = (k + 0.5) / (数 + 1);
        const 侧 = k % 2 === 0 ? 1 : -1;
        const 偏移 = 宽 / 2 + 2;
        const x = 甲.x + dx * t + nx * 偏移 * 侧;
        const z = 甲.z + dz * t + nz * 偏移 * 侧;
        if (!是骨架陆地(x, z) || 在建筑内(建筑, x, z, 1.5)) continue;
        const 朝向 = Math.atan2(dz, dx);
        const 点 = { x: Number(x.toFixed(2)), z: Number(z.toFixed(2)) };
        家具.push({ 类型: '路灯', 点, 朝向 });
        const 掷 = 随机();
        if (掷 < 0.35) 家具.push({ 类型: '长椅', 点: { x: Number((x + nx * 1.2 * 侧).toFixed(2)), z: Number((z + nz * 1.2 * 侧).toFixed(2)) }, 朝向 });
        else if (掷 < 0.55) 家具.push({ 类型: '垃圾桶', 点: { x: Number((x + nx * 1.1 * 侧).toFixed(2)), z: Number((z + nz * 1.1 * 侧).toFixed(2)) }, 朝向 });
        else if (掷 < 0.68) 家具.push({ 类型: '消防栓', 点: { x: Number((x + nx * 1.3 * 侧).toFixed(2)), z: Number((z + nz * 1.3 * 侧).toFixed(2)) }, 朝向 });
        else if (掷 < 0.78) 家具.push({ 类型: '报刊箱', 点: { x: Number((x + nx * 1.2 * 侧).toFixed(2)), z: Number((z + nz * 1.2 * 侧).toFixed(2)) }, 朝向 });
        else if (掷 < 0.86) 家具.push({ 类型: '路障', 点: { x: Number((x + nx * 1.4 * 侧).toFixed(2)), z: Number((z + nz * 1.4 * 侧).toFixed(2)) }, 朝向 });
        else if (掷 < 0.93) 家具.push({ 类型: '交通标志牌', 点: { x: Number((x + nx * 1.5 * 侧).toFixed(2)), z: Number((z + nz * 1.5 * 侧).toFixed(2)) }, 朝向 });
        if (海滨 && 随机() < 0.4) 家具.push({ 类型: '遮阳伞', 点: { x: Number((x + nx * 2.2 * 侧).toFixed(2)), z: Number((z + nz * 2.2 * 侧).toFixed(2)) }, 朝向 });
      }
    }
  }
  if (!家具.length) {
    for (const { 线 } of 路网线们(路网)) {
      if (!线.length) continue;
      const 甲 = 线[0];
      const 乙 = 线[线.length - 1];
      const x = (甲.x + 乙.x) / 2;
      const z = (甲.z + 乙.z) / 2;
      if (是骨架陆地(x, z) && !在建筑内(建筑, x, z, 1.5)) {
        家具.push({ 类型: '路灯', 点: { x: Number(x.toFixed(2)), z: Number(z.toFixed(2)) }, 朝向: 0 });
        break;
      }
    }
  }
  return 家具;
}

function 生成区块桥梁(区域id, bounds, 配置) {
  const 桥们 = [...世界桥梁表, ...(配置.区域桥梁 ?? [])];
  return 桥们
    .filter(桥 => 线段交矩形(桥.起, 桥.止, bounds))
    .map(桥 => ({ id: 桥.id, 名称: 桥.名称, 起: { ...桥.起 }, 止: { ...桥.止 }, 宽: 桥.宽, 类型: 桥.类型 }));
}

function 生成区块材质族(区域id) {
  return [...new Set([...(区域材质族[区域id] ?? []), ...通用材质族])];
}

function 锚点楼栋(编号) {
  const 场所 = 室内场所表[编号];
  if (!场所) return null;
  const 半宽 = 房间内净半宽(场所.房间);
  const 半深 = 房间内净半深(场所.房间);
  const 门宽 = 场所门宽(场所);
  const 门局部 = 世界位置转局部(场所, 场所.门.x, 场所.门.z);
  const 偏移 = 场所.房间偏移 ?? 0;
  const 左 = Math.min(-半宽, 门局部.x - 门宽 / 2, -偏移 - 半宽) - 2;
  const 右 = Math.max(半宽, 门局部.x + 门宽 / 2, -偏移 + 半宽) + 2;
  const 前 = 门局部.z;
  const 后 = Math.max(半深, 门局部.z + 场所.房间.深) + 2;
  const 多边形 = [
    局部位置转世界(场所, 左, 前),
    局部位置转世界(场所, 右, 前),
    局部位置转世界(场所, 右, 后),
    局部位置转世界(场所, 左, 后)
  ];
  const 盒 = 包围盒(多边形);
  const 区域 = 取区域(场所.门.x, 场所.门.z);
  const 风格表 = 区域立面风格表[区域?.id] ?? ['迈阿密装饰艺术'];
  const 风格 = 风格表[散列文本(`锚点-${编号}`) % 风格表.length];
  return {
    id: `锚点-${编号}`,
    场所: 编号,
    height: 场所.楼高,
    风格,
    minX: 盒.minX,
    maxX: 盒.maxX,
    minZ: 盒.minZ,
    maxZ: 盒.maxZ,
    polygons: [{ outer: 多边形, holes: [] }],
    可步入: undefined,
    门洞: undefined,
    房间盒: undefined,
    层: undefined
  };
}

const 锚点楼栋缓存 = new Map(室内场所序列.map(编号 => [编号, 锚点楼栋(编号)]));

export function 全部锚点楼栋() {
  return 室内场所序列.map(编号 => {
    const 模板 = 锚点楼栋缓存.get(编号);
    return {
      ...模板,
      polygons: 模板.polygons.map(多边形 => ({ outer: 多边形.outer.map(点 => ({ ...点 })), holes: [] }))
    };
  });
}

const 锚点盒表 = 室内场所序列.map(编号 => {
  const 楼 = 锚点楼栋缓存.get(编号);
  return { 编号, 盒: { minX: 楼.minX, maxX: 楼.maxX, minZ: 楼.minZ, maxZ: 楼.maxZ }, 门: 室内场所表[编号].门 };
});

export function 取区块避让盒(bounds) {
  const 盒们 = [];
  for (const 项 of 锚点盒表) {
    if (项.盒.maxX < bounds.minX - 60 || 项.盒.minX > bounds.maxX + 60 || 项.盒.maxZ < bounds.minZ - 60 || 项.盒.minZ > bounds.maxZ + 60) continue;
    盒们.push(项.盒);
    盒们.push({ minX: 项.门.x - 9, maxX: 项.门.x + 9, minZ: 项.门.z - 9, maxZ: 项.门.z + 9 });
  }
  return 盒们;
}

export function 生成区块数据(配置, 选项) {
  const { 区域id, 子区id, 类型, bounds, 种子, ix, iz } = 选项;
  const 区域 = 区域索引.get(区域id);
  if (!区域) throw new Error(`未知区域：${区域id}`);
  const 子区 = 区域.子区序列.find(项 => 项.id === 子区id) ?? 取子区((bounds.minX + bounds.maxX) / 2, (bounds.minZ + bounds.maxZ) / 2);
  const 随机 = 区块随机(区域id, 种子, ix, iz, '区块');
  const 地形 = 生成地形网格(区域id, bounds);
  const 路网 = 生成区块路网(区域id, bounds, 配置, 类型);
  const 街区 = 生成区块街区(区域id, bounds, 路网, 子区, 类型);
  const 建筑 = 生成区块建筑(区域id, bounds, 路网, 子区, 随机, 配置, 选项);
  const 植被 = 生成区块植被(区域id, bounds, 建筑, 路网, 随机, 配置, 子区, 类型);
  const 街道家具 = 生成区块家具(区域id, bounds, 路网, 建筑, 随机, 配置, 子区, 类型);
  const 桥梁 = 生成区块桥梁(区域id, bounds, 配置);
  const 材质族 = 生成区块材质族(区域id);
  const 碰撞盒 = 建筑.map(楼 => {
    const 盒 = 包围盒(楼.占地);
    const 基 = 取建筑基高(地形, bounds, 盒);
    return { minX: 盒.minX, maxX: 盒.maxX, minZ: 盒.minZ, maxZ: 盒.maxZ, minY: 基 - 0.5, maxY: 基 + 楼.高度 };
  });
  const 路网段 = 路网.主干道.length + 路网.次干道.length + 路网.土路.length;
  const 三角形估算 = 建筑.length * 12 + 植被.length * 24 + 街道家具.length * 4 + 桥梁.length * 8 + 路网段 * 2;
  return {
    版本: 区块生成基类版本,
    区域id,
    子区id: 子区?.id ?? 子区id,
    区块坐标: { x: ix, z: iz },
    种子,
    边界: { ...bounds },
    地形,
    路网,
    街区,
    建筑,
    植被,
    街道家具,
    桥梁,
    碰撞: { 建筑盒: 碰撞盒, 地面: 地形.高程网格, 水域: 地形.陆地掩码.map(行 => 行.map(陆 => !陆)) },
    材质族,
    统计: {
      建筑数: 建筑.length,
      三角形估算,
      碰撞盒数: 碰撞盒.length,
      材质族数: 材质族.length,
      路网段,
      街区数: 街区.length,
      植被数: 植被.length,
      家具数: 街道家具.length,
      桥梁数: 桥梁.length
    }
  };
}

function 在界内(边界, 点, 容差 = 0.5) {
  return 点.x >= 边界.minX - 容差 && 点.x <= 边界.maxX + 容差 && 点.z >= 边界.minZ - 容差 && 点.z <= 边界.maxZ + 容差;
}

function 多边形在界内(边界, 多边形) {
  return 多边形.every(点 => 在界内(边界, 点));
}

function 生成区域路网(区域id, 边界, 配置) {
  建陆地路网缓存(区域id);
  const 区域路 = 陆地路网区域缓存.get(区域id);
  const 额外 = 配置.额外路网 ?? { 主干道: [], 次干道: [], 土路: [] };
  const 段们 = [];
  let 序 = 0;
  const 加线 = (线们, 类别, 宽米, 人行道宽米) => {
    for (const 线 of 线们) {
      for (let i = 0; i + 1 < 线.length; i++) {
        const 段 = 裁剪线段(线[i], 线[i + 1], 边界);
        if (!段) continue;
        段们.push({ id: `${类别}-${序++}`, 名称: `${类别}${序}`, 类别, 起: 段[0], 止: 段[1], 宽米, 人行道宽米, 桥: false });
      }
    }
  };
  加线(区域路.主干道, '主干道', 路网宽度表.主干道, 5.2);
  加线([
    ...区域路.次干道,
    ...裁到陆地(额外.次干道, 边界, 区域id)
  ], '次干道', 路网宽度表.次干道, 4);
  加线([
    ...区域路.土路,
    ...裁到陆地(额外.土路, 边界, 区域id)
  ], '土路', 路网宽度表.土路, 1);
  const 桥们 = [...世界桥梁表, ...(配置.区域桥梁 ?? [])].filter(桥 => 线段交矩形(桥.起, 桥.止, 边界));
  for (const 桥 of 桥们) {
    const 段 = 裁剪线段(桥.起, 桥.止, 边界);
    if (!段) continue;
    段们.push({ id: `桥-${桥.id}`, 名称: 桥.名称, 类别: '桥', 起: 段[0], 止: 段[1], 宽米: 桥.宽, 人行道宽米: 2, 桥: true });
  }
  return 段们;
}

export function 生成区域结果(配置, { 区域, bounds, 种子 = 1, 生成器名 = '区块生成基类', 避让盒 = [] }) {
  const 边界 = bounds ?? 区域.bounds;
  const 区块表 = 推导区块表(边界);
  const 建筑 = [];
  const 街区 = [];
  const 树木 = [];
  const 街道家具 = [];
  const 起 = 区块坐标(边界.minX, 边界.minZ);
  const 止 = 区块坐标(边界.maxX - 1e-6, 边界.maxZ - 1e-6);
  if (起 && 止) {
    for (let ix = 起.ix; ix <= 止.ix; ix++) {
      for (let iz = 起.iz; iz <= 止.iz; iz++) {
        const 元 = 取区块元按索引(ix, iz);
        if (!元 || 元.区域id !== 区域.id) continue;
        const 块避让盒 = [...避让盒, ...取区块避让盒(元.bounds)];
        const 数据 = 生成区块数据(配置, { 区域id: 元.区域id, 子区id: 元.子区id, 类型: 元.类型, bounds: 元.bounds, 种子, ix, iz, 避让盒: 块避让盒 });
        for (const 楼 of 数据.建筑) {
          if (!多边形在界内(边界, 楼.占地)) continue;
          建筑.push({
            id: 楼.id,
            多边形: 楼.占地,
            高度米: 楼.高度,
            基面米: 楼.基面米,
            层数: 楼.层数,
            风格: { 名: 楼.风格 },
            可步入: 楼.可步入,
            门点: 楼.门点,
            门向: 楼.门向
          });
        }
        for (const 块 of 数据.街区) if (多边形在界内(边界, 块.多边形)) 街区.push(块);
        for (const 植 of 数据.植被) if (在界内(边界, 植.点)) 树木.push({ x: 植.点.x, z: 植.点.z, 品种: 取共享品种(植.类型), 高度米: 植.高 });
        for (const 件 of 数据.街道家具) if (在界内(边界, 件.点)) 街道家具.push({ x: 件.点.x, z: 件.点.z, 种类: 件.类型, 朝向: 件.朝向 });
      }
    }
  }
  const 骨架数据 = 区域骨架数据表[区域.id];
  const 运河宽 = 配置.运河宽度米 ?? 16;
  const 运河 = (骨架数据.运河 ?? []).flatMap((线, 序) => {
    const 段们 = 裁剪折线(线, 边界);
    return 段们.map((段, 子序) => ({
      id: `运河-${序}-${子序}`,
      名称: `运河${序 + 1}`,
      中心线: 段,
      宽度米: 运河宽,
      孔: 运河孔(段, 运河宽)
    }));
  });
  const 桥梁 = [...世界桥梁表, ...(配置.区域桥梁 ?? [])]
    .filter(桥 => 线段交矩形(桥.起, 桥.止, 边界))
    .map(桥 => ({ id: 桥.id, 名称: 桥.名称, 起: { ...桥.起 }, 止: { ...桥.止 }, 宽: 桥.宽, 类型: 桥.类型 }));
  const 水域多边形 = [...骨架数据.水域孔洞, ...运河.map(河 => 河.孔)];
  const 子区序列 = (区域.子区序列 ?? []).filter(子区 => 子区.矩形.minX < 边界.maxX && 子区.矩形.maxX > 边界.minX && 子区.矩形.minZ < 边界.maxZ && 子区.矩形.maxZ > 边界.minZ);
  const 地标落点 = (骨架数据.地标序列 ?? []).filter(地标 => 地标.x >= 边界.minX && 地标.x <= 边界.maxX && 地标.z >= 边界.minZ && 地标.z <= 边界.maxZ);
  const 沙滩 = 区域.滨海 && 骨架数据.沙滩带.length
    ? { 多边形: 骨架数据.沙滩带[0], 宽度米: 区域.生态参数.沙滩宽米 }
    : null;
  return 建生成结果({
    区域,
    边界,
    种子,
    生成器: 生成器名,
    子区序列,
    地标落点,
    材质族: 生成区块材质族(区域.id),
    岸线: null,
    沙滩,
    运河,
    路网: 生成区域路网(区域.id, 边界, 配置),
    街区,
    建筑,
    树木,
    街道家具,
    区块表,
    桥梁,
    水域多边形,
    地形高度: { 最低米: 区域.海拔范围米[0], 最高米: 区域.海拔范围米[1] }
  });
}

for (const 区域 of 区域表) 建陆地路网缓存(区域.id);
