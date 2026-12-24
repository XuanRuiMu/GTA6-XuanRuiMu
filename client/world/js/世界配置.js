import { 点是否在多边形内 } from './多边形.js';
import { 取文本 } from '../../locales/index.js';
import { 区域表, 取区域 as 取区域定义, 取区域参数 as 取生态参数, 取子区, 世界边界 } from '../../../shared/domain/区域表.js';
import { 全部地标, 取区域骨架, 是骨架陆地 } from '../../../shared/domain/世界骨架.js';
import { 点在多边形内, 多边形面积, 点到线段距离 } from '../../../shared/domain/世界几何.js';
import {
  全部大道表 as 路网全部大道表,
  全部街道表 as 路网全部街道表,
  主大道表 as 路网主大道表,
  主横街表 as 路网主横街表,
  道路表 as 路网道路表,
  世界桥梁表,
  生成街面路网,
  最近道路,
  取大道横坐标,
  取街道纵坐标
} from '../../../shared/domain/世界路网.js';
import { 世界路名 } from '../../../shared/domain/世界地名.js';

const 罪恶都市定义 = 区域表.find(区域 => 区域.id === '罪恶都市');
const 罪恶都市剖切纵坐标 = 罪恶都市定义.bounds.minZ;

const 区域陆地 = (id) => 取区域骨架(id).陆地轮廓;
const 罪恶都市陆地 = 区域陆地('罪恶都市');
const 罪恶都市主陆地 = 罪恶都市陆地.filter(多边形 => 多边形面积(多边形) > 500000);
const 罪恶都市岛屿 = 罪恶都市陆地.filter(多边形 => 多边形面积(多边形) <= 500000);
const 群岛陆地 = 区域陆地('雷奥尼达群岛');
const 草河陆地 = 区域陆地('草河');
const 盖尔霍恩陆地 = 区域陆地('盖尔霍恩港');
const 安布罗西亚陆地 = 区域陆地('安布罗西亚');
const 卡拉加山陆地 = 区域陆地('卡拉加山');
const 全部陆地 = 区域表.flatMap(区域 => 区域陆地(区域.id));
const 全部岸线多边形 = 区域表.flatMap(区域 => {
  const 骨架 = 取区域骨架(区域.id);
  return [...骨架.陆地轮廓, ...骨架.水域孔洞];
});

function 矩形并集轮廓(多边形表) {
  const xs = [...new Set(多边形表.flatMap(多边形 => 多边形.map(点 => 点.x)))].sort((甲, 乙) => 甲 - 乙);
  const zs = [...new Set(多边形表.flatMap(多边形 => 多边形.map(点 => 点.z)))].sort((甲, 乙) => 甲 - 乙);
  const 列数 = xs.length - 1;
  const 行数 = zs.length - 1;
  const 是内 = (列, 行) => {
    if (列 < 0 || 行 < 0 || 列 >= 列数 || 行 >= 行数) return false;
    const x = (xs[列] + xs[列 + 1]) / 2;
    const z = (zs[行] + zs[行 + 1]) / 2;
    return 多边形表.some(多边形 => 点在多边形内(多边形, x, z));
  };
  const 边表 = new Map();
  const 加边 = (x0, z0, x1, z1) => {
    const 键 = `${x0},${z0}`;
    const 列 = 边表.get(键);
    if (列) 列.push([x1, z1]);
    else 边表.set(键, [[x1, z1]]);
  };
  for (let 列 = 0; 列 < 列数; 列++) {
    for (let 行 = 0; 行 < 行数; 行++) {
      if (!是内(列, 行)) continue;
      if (!是内(列, 行 - 1)) 加边(xs[列], zs[行], xs[列 + 1], zs[行]);
      if (!是内(列 + 1, 行)) 加边(xs[列 + 1], zs[行], xs[列 + 1], zs[行 + 1]);
      if (!是内(列, 行 + 1)) 加边(xs[列 + 1], zs[行 + 1], xs[列], zs[行 + 1]);
      if (!是内(列 - 1, 行)) 加边(xs[列], zs[行 + 1], xs[列], zs[行]);
    }
  }
  const 环们 = [];
  while (边表.size) {
    const 起键 = 边表.keys().next().value;
    const [起x, 起z] = 起键.split(',').map(Number);
    const 环 = [[起x, 起z]];
    let 当前 = 起键;
    while (true) {
      const 列 = 边表.get(当前);
      if (!列 || !列.length) break;
      const [下x, 下z] = 列.pop();
      if (!列.length) 边表.delete(当前);
      if (下x === 起x && 下z === 起z) break;
      环.push([下x, 下z]);
      当前 = `${下x},${下z}`;
    }
    if (环.length >= 4) 环们.push(环);
  }
  return 环们;
}

function 简化环(环) {
  const 结果 = [];
  const 数 = 环.length;
  for (let i = 0; i < 数; i++) {
    const 前 = 环[(i - 1 + 数) % 数];
    const 当 = 环[i];
    const 后 = 环[(i + 1) % 数];
    const 叉 = (当[0] - 前[0]) * (后[1] - 当[1]) - (当[1] - 前[1]) * (后[0] - 当[0]);
    if (Math.abs(叉) > 1e-9) 结果.push({ x: 当[0], z: 当[1] });
  }
  return 结果;
}

const 罪恶都市岸线 = 简化环(矩形并集轮廓(罪恶都市主陆地)[0]);

const SHORE = (() => {
  const step = 2;
  const z0 = 世界边界.最小Z;
  const z1 = 世界边界.最大Z;
  const n = Math.floor((z1 - z0) / step) + 1;
  const west = new Float32Array(n).fill(NaN);
  const east = new Float32Array(n).fill(NaN);
  const 区间表 = new Array(n).fill(null);
  for (let k = 0; k < n; k++) {
    const z = z0 + k * step + 1e-3;
    let 外西 = Infinity;
    let 外东 = -Infinity;
    for (const 多边形 of 全部陆地) {
      for (let i = 0, j = 多边形.length - 1; i < 多边形.length; j = i++) {
        const 甲 = 多边形[j];
        const 乙 = 多边形[i];
        if ((甲.z > z) === (乙.z > z)) continue;
        const x = 甲.x + ((z - 甲.z) * (乙.x - 甲.x)) / (乙.z - 甲.z);
        if (x < 外西) 外西 = x;
        if (x > 外东) 外东 = x;
      }
    }
    if (外西 <= 外东) {
      west[k] = 外西;
      east[k] = 外东;
    }
    const 交点 = [];
    for (const 多边形 of 全部岸线多边形) {
      for (let i = 0, j = 多边形.length - 1; i < 多边形.length; j = i++) {
        const 甲 = 多边形[j];
        const 乙 = 多边形[i];
        if ((甲.z > z) === (乙.z > z)) continue;
        交点.push(甲.x + ((z - 甲.z) * (乙.x - 甲.x)) / (乙.z - 甲.z));
      }
    }
    交点.sort((甲, 乙) => 甲 - 乙);
    const 区间 = [];
    for (let i = 0; i + 1 < 交点.length; i += 2) {
      if (交点[i + 1] - 交点[i] > 0.5) 区间.push(Object.freeze({ westX: 交点[i], eastX: 交点[i + 1] }));
    }
    if (区间.length) 区间表[k] = Object.freeze(区间);
  }
  for (let k = 1; k < n; k++) {
    if (Number.isNaN(west[k])) {
      west[k] = west[k - 1];
      east[k] = east[k - 1];
    }
    if (!区间表[k]) 区间表[k] = 区间表[k - 1];
  }
  for (let k = n - 2; k >= 0; k--) {
    if (Number.isNaN(west[k])) {
      west[k] = west[k + 1];
      east[k] = east[k + 1];
    }
    if (!区间表[k]) 区间表[k] = 区间表[k + 1];
  }
  for (let k = 0; k < n; k++) {
    if (Number.isNaN(west[k])) {
      west[k] = 世界边界.最小X;
      east[k] = 世界边界.最大X;
    }
    if (!区间表[k]) 区间表[k] = Object.freeze([Object.freeze({ westX: west[k], eastX: east[k] })]);
  }
  return { z0, step, n, west, east, 区间表, z1 };
})();

function 取岸线区间(z) {
  const f = (z - SHORE.z0) / SHORE.step;
  const k = Math.max(0, Math.min(SHORE.n - 1, Math.round(f)));
  return SHORE.区间表[k];
}

function 取岸线边界纵坐标(z) {
  const f = (z - SHORE.z0) / SHORE.step;
  const k = Math.max(0, Math.min(SHORE.n - 2, Math.floor(f)));
  const t = Math.max(0, Math.min(1, f - k));
  return {
    westX: SHORE.west[k] + (SHORE.west[k + 1] - SHORE.west[k]) * t,
    eastX: SHORE.east[k] + (SHORE.east[k + 1] - SHORE.east[k]) * t
  };
}

function 是岸线内(x, z, 余量 = 0) {
  for (const 项 of 取岸线区间(z)) {
    if (x > 项.westX + 余量 && x < 项.eastX - 余量) return true;
  }
  return false;
}

function 离岸距离米(x, z) {
  let 最小 = Infinity;
  for (const 项 of 取岸线区间(z)) {
    const 距 = Math.min(Math.abs(x - 项.westX), Math.abs(x - 项.eastX));
    if (距 < 最小) 最小 = 距;
  }
  return 最小;
}

function 取最近岸线(x, z) {
  let 最近 = null;
  let 最短 = Infinity;
  for (const 项 of 取岸线区间(z)) {
    const 距 = x < 项.westX ? 项.westX - x : x > 项.eastX ? x - 项.eastX : 0;
    if (距 < 最短) {
      最短 = 距;
      最近 = 项;
    }
  }
  return 最近 ?? { westX: x, eastX: x };
}

const 矩形轮廓 = (minX, maxX, minZ, maxZ) => [
  { x: minX, z: minZ }, { x: maxX, z: minZ }, { x: maxX, z: maxZ }, { x: minX, z: maxZ }
];

function 派生码头(地标) {
  let 最近 = null;
  for (const 多边形 of 全部岸线多边形) {
    for (let i = 0; i < 多边形.length; i++) {
      const 甲 = 多边形[i];
      const 乙 = 多边形[(i + 1) % 多边形.length];
      const dx = 乙.x - 甲.x;
      const dz = 乙.z - 甲.z;
      const 段长 = Math.hypot(dx, dz) || 1;
      const nx = -dz / 段长;
      const nz = dx / 段长;
      const 中x = (甲.x + 乙.x) / 2;
      const 中z = (甲.z + 乙.z) / 2;
      const 甲陆 = 是骨架陆地(中x + nx * 3, 中z + nz * 3);
      const 乙陆 = 是骨架陆地(中x - nx * 3, 中z - nz * 3);
      if (甲陆 === 乙陆) continue;
      const 距 = 点到线段距离(地标.x, 地标.z, 甲, 乙);
      if (!最近 || 距 < 最近.距) 最近 = { 距, 甲, 乙 };
    }
  }
  const dx = 最近.乙.x - 最近.甲.x;
  const dz = 最近.乙.z - 最近.甲.z;
  const 长2 = dx * dx + dz * dz || 1e-9;
  const t = Math.max(0, Math.min(1, ((地标.x - 最近.甲.x) * dx + (地标.z - 最近.甲.z) * dz) / 长2));
  const 岸点 = { x: 最近.甲.x + dx * t, z: 最近.甲.z + dz * t };
  const 段长 = Math.hypot(dx, dz) || 1;
  let nx = -dz / 段长;
  let nz = dx / 段长;
  if (是骨架陆地(岸点.x + nx * 12, 岸点.z + nz * 12)) {
    nx = -nx;
    nz = -nz;
  }
  const 长 = 地标.类型 === '港口' ? 120 : 90;
  const 宽 = 地标.类型 === '港口' ? 24 : 18;
  const 止 = { x: 岸点.x + nx * 长, z: 岸点.z + nz * 长 };
  const 横x = -nz;
  const 横z = nx;
  const 半 = 宽 / 2;
  const ring = [
    { x: 岸点.x + 横x * 半, z: 岸点.z + 横z * 半 },
    { x: 止.x + 横x * 半, z: 止.z + 横z * 半 },
    { x: 止.x - 横x * 半, z: 止.z - 横z * 半 },
    { x: 岸点.x - 横x * 半, z: 岸点.z - 横z * 半 }
  ];
  return Object.freeze({
    side: nx < 0 ? 'west' : 'east',
    name: 地标.名称,
    kind: 地标.类型 === '港口' ? 'cruise' : 'ferryPier',
    cx: (岸点.x + 止.x) / 2,
    cz: (岸点.z + 止.z) / 2,
    z: 岸点.z,
    length: 长,
    width: 宽,
    angle: Math.atan2(nz, nx),
    ring
  });
}

const 滨水码头表 = Object.freeze(全部地标().filter(地标 => 地标.类型 === '码头' || 地标.类型 === '港口').map(派生码头));

const 罪恶都市离岛一轮廓 = 罪恶都市岛屿[0];
const 罪恶都市离岛二轮廓 = 罪恶都市岛屿[1];
const 罪恶都市离岛三轮廓 = 罪恶都市岛屿[2];
const 罪恶都市离岛四轮廓 = 罪恶都市岛屿[3];
const 罪恶都市离岛五轮廓 = 罪恶都市岛屿[4];
const 群岛离岛一轮廓 = 群岛陆地[0];
const 罪恶都市离岛四中心 = Object.freeze({
  x: 罪恶都市离岛四轮廓.reduce((和, 点) => 和 + 点.x, 0) / 罪恶都市离岛四轮廓.length,
  z: 罪恶都市离岛四轮廓.reduce((和, 点) => 和 + 点.z, 0) / 罪恶都市离岛四轮廓.length
});
const 草河岸线轮廓 = 草河陆地[0];
const 群岛北陆轮廓集 = [群岛陆地[0], 群岛陆地[1]];
const 群岛中陆轮廓集 = [群岛陆地[2]];
const 群岛南陆轮廓集 = [群岛陆地[3]];
const 群岛远陆轮廓 = 群岛陆地[4];
const 罪恶都市主陆地轮廓 = 罪恶都市主陆地[0];
const 卡拉加山陆地轮廓 = 卡拉加山陆地[0];
const 卡拉加山轮廓集 = [卡拉加山陆地[0]];
const 盖尔霍恩陆地轮廓 = 盖尔霍恩陆地[0];
const 安布罗西亚陆地轮廓 = 安布罗西亚陆地[0];

function 桥(id, name, short, type, a, b, towers, extra) {
  return { id, name: 世界路名(name), short: 世界路名(short), type, a, b, towers, ...extra };
}

const 罪恶都市桥梁 = Object.freeze(世界桥梁表.filter(桥梁 => 桥梁.id.startsWith('vice-bridge')).map(桥梁 => 桥(
  桥梁.id,
  桥梁.名称,
  桥梁.名称,
  'suspension',
  { ...桥梁.起 },
  { ...桥梁.止 },
  [0.3, 0.7],
  { deckY: 12, towerH: 26, width: 桥梁.宽, sideSpan: 40, anchorage: [10, 6] }
)));

const 外围桥梁 = Object.freeze(世界桥梁表.filter(桥梁 => !桥梁.id.startsWith('vice-bridge')).map(桥梁 => {
  const 是西桥 = 桥梁.id === 'west-bridge';
  const 长 = Math.hypot(桥梁.止.x - 桥梁.起.x, 桥梁.止.z - 桥梁.起.z);
  const 跨度 = Math.max(40, Math.round(长 * 0.3));
  return 桥(
    是西桥 ? 'gwb' : 桥梁.id,
    桥梁.名称,
    桥梁.名称,
    是西桥 ? 'gwb' : 'verrazzano',
    { ...桥梁.起 },
    { ...桥梁.止 },
    [0.25, 0.75],
    {
      deckY: 是西桥 ? 42 : 46,
      towerH: 是西桥 ? 96 : 110,
      width: 桥梁.宽,
      sideSpan: [跨度, 跨度],
      anchorage: [30, 10]
    }
  );
}));

const 全部大道表 = 路网全部大道表;
const 全部街道表 = 路网全部街道表;
const 主大道表 = 路网主大道表;
const 主横街表 = 路网主横街表;
const 道路表 = 路网道路表;

const 公园地标 = 全部地标().find(地标 => 地标.id === 'rockridge-park');
const 洛克里奇公园范围 = Object.freeze({
  minX: 公园地标.x - 200,
  maxX: 公园地标.x + 200,
  minZ: 公园地标.z - 200,
  maxZ: 公园地标.z + 200
});

const 取词条或 = (键, 备用) => {
  const 值 = 取文本(键);
  return 值 && 值 !== 键 ? 值 : 备用;
};

const 取路名 = (名称) => 取词条或(`路名.${名称}`, 名称);

const 世界地标表 = 全部地标().map(地标 => Object.freeze({
  id: 地标.id,
  name: 地标.名称,
  short: 地标.名称,
  名称键: `地标.${地标.id}`,
  x: 地标.x,
  z: 地标.z,
  district: 地标.子区,
  类型: 地标.类型,
  高度米: 地标.高度米
}));

const 取地标名 = (地标) => 取词条或(地标.名称键, 地标.name);

const 地标位置表 = Object.fromEntries(世界地标表.flatMap(地标 => [[地标.name, { x: 地标.x, z: 地标.z, r: 30 }], [地标.id, { x: 地标.x, z: 地标.z, r: 30 }]]));

const 传送点表 = Object.fromEntries(世界地标表.map(地标 => [地标.id, { x: 地标.x, z: 地标.z, heading: 0 }]));

const 岛屿边界 = Object.freeze({
  minX: 世界边界.最小X,
  maxX: 世界边界.最大X,
  minZ: 世界边界.最小Z,
  maxZ: 世界边界.最大Z,
  sidewalkHeight: 0.22,
  waterLevel: -2.2
});

const 街区表 = [];
for (let col = 0; col + 1 < 主大道表.length; col++) {
  for (let row = 0; row + 1 < 主横街表.length; row++) {
    const 西 = 主大道表[col];
    const 东 = 主大道表[col + 1];
    const 北 = 主横街表[row];
    const 南 = 主横街表[row + 1];
    const minX = 西.x + 西.width * 0.5 + 西.sidewalk;
    const maxX = 东.x - 东.width * 0.5 - 东.sidewalk;
    const minZ = 北.z + 北.width * 0.5 + 北.sidewalk;
    const maxZ = 南.z - 南.width * 0.5 - 南.sidewalk;
    if (maxX <= minX || maxZ <= minZ) continue;
    const poly = 矩形轮廓(minX, maxX, minZ, maxZ);
    const cx = (minX + maxX) / 2;
    const cz = (minZ + maxZ) / 2;
    街区表.push({
      id: col * 100 + row,
      poly,
      rects: [],
      frames: null,
      park: false,
      parkName: '',
      rect: true,
      area: (maxX - minX) * (maxZ - minZ),
      minX, maxX, minZ, maxZ,
      cx, cz,
      median: false,
      district: 取分区(cx, cz)
    });
  }
}

const BLOCK_CELL = 256;
const BLOCK_GRID = new Map();
for (const b of 街区表) {
  for (let ix = Math.floor(b.minX / BLOCK_CELL); ix <= Math.floor(b.maxX / BLOCK_CELL); ix++) {
    for (let iz = Math.floor(b.minZ / BLOCK_CELL); iz <= Math.floor(b.maxZ / BLOCK_CELL); iz++) {
      const k = ix * 100000 + iz;
      if (!BLOCK_GRID.has(k)) BLOCK_GRID.set(k, []);
      BLOCK_GRID.get(k).push(b);
    }
  }
}
function 取街块(x, z) {
  const list = BLOCK_GRID.get(Math.floor(x / BLOCK_CELL) * 100000 + Math.floor(z / BLOCK_CELL));
  if (!list) return null;
  for (const b of list) {
    if (x < b.minX || x > b.maxX || z < b.minZ || z > b.maxZ) continue;
    if (b.rect || 点是否在多边形内(b.poly, x, z)) return b;
  }
  return null;
}

function 取分区(x, z) {
  return 取子区(x, z)?.id ?? '';
}

function 取街块边界(col, row) {
  const 西 = 主大道表[Math.max(0, Math.min(主大道表.length - 2, col))];
  const 东 = 主大道表[Math.max(1, Math.min(主大道表.length - 1, col + 1))];
  const 北 = 主横街表[Math.max(0, Math.min(主横街表.length - 2, row))];
  const 南 = 主横街表[Math.max(1, Math.min(主横街表.length - 1, row + 1))];
  const minX = 西.x + 西.width * 0.5 + 西.sidewalk;
  const maxX = 东.x - 东.width * 0.5 - 东.sidewalk;
  const minZ = 北.z + 北.width * 0.5 + 北.sidewalk;
  const maxZ = 南.z - 南.width * 0.5 - 南.sidewalk;
  return {
    col, row, minX, maxX, minZ, maxZ,
    cx: (minX + maxX) * 0.5,
    cz: (minZ + maxZ) * 0.5,
    width: maxX - minX,
    depth: maxZ - minZ,
    sidewalkMinX: 西.x + 西.width * 0.5,
    sidewalkMaxX: 东.x - 东.width * 0.5,
    sidewalkMinZ: 北.z + 北.width * 0.5,
    sidewalkMaxZ: 南.z - 南.width * 0.5
  };
}

function 取地点标签(x, z) {
  for (const lm of 世界地标表) {
    if (Math.hypot(x - lm.x, z - lm.z) < 80) {
      const near = 最近道路(x, z, 120);
      const ave = near.find((r) => !r.horizontal);
      const st = near.find((r) => r.horizontal);
      return `${取地标名(lm)}${ave && st ? ` · ${取路名(ave.road.name)} & ${取路名(st.road.name)}` : ''}`;
    }
  }
  const cp = 洛克里奇公园范围;
  if (x > cp.minX && x < cp.maxX && z > cp.minZ && z < cp.maxZ) {
    const st = 全部街道表.reduce((a, s) => (Math.abs(s.z - z) < Math.abs(a.z - z) ? s : a), 全部街道表[0]);
    return `${取文本('位置.公园')} · ${取文本('位置.附近')} ${取路名(st.short)}`;
  }
  const 区域 = 取区域(x, z);
  const near = 最近道路(x, z, 160);
  const ave = near.find((r) => !r.horizontal);
  const st = near.find((r) => r.horizontal);
  if (区域 && 是骨架陆地(x, z) && 离岸距离米(x, z) < 30) {
    const 区名 = 取文本(区域.地名键);
    return `${区名} ${取文本('位置.滨水')}${st ? ` · ${取文本('位置.附近')} ${取路名(st.road.name)}` : ''}`;
  }
  if (ave && st) return `${取路名(ave.road.name)} & ${取路名(st.road.name)}`;
  if (near.length) return 取路名(near[0].road.name);
  if (!是岸线内(x, z)) return 取文本('位置.外海');
  if (区域) return 取文本(区域.地名键);
  return 取文本('位置.外海');
}

function 世界坐标换算(x, z) {
  return { x, z };
}

const 取区域 = (x, z) => 取区域定义(x, z);
const 区域参数 = (x, z) => 取生态参数(取区域(x, z)?.id);

function 是否在输入框打字(e) {
  return e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'SELECT');
}

const 信号灯时序 = { cycle: 60, avenueAmber: 26, avenueRed: 30, streetAmber: 56, walk: 7 };

function 信号灯相位(time, isAvenue) {
  const { cycle, avenueAmber, avenueRed, streetAmber } = 信号灯时序;
  const t = ((time % cycle) + cycle) % cycle;
  if (isAvenue) return t < avenueAmber ? 'green' : t < avenueRed ? 'amber' : 'red';
  return t < avenueRed ? 'red' : t < streetAmber ? 'green' : 'amber';
}

function 黄灯剩余秒(轴序号, 时间秒) {
  const { cycle, avenueAmber, avenueRed, streetAmber } = 信号灯时序;
  const t = ((时间秒 % cycle) + cycle) % cycle;
  if (轴序号 === 0) return t >= avenueAmber && t < avenueRed ? avenueRed - t : 0;
  return t >= streetAmber && t < cycle ? cycle - t : 0;
}

function 行人过街信号(time, isAvenue) {
  const { cycle, avenueRed, walk } = 信号灯时序;
  const t = (((time - (isAvenue ? 0 : avenueRed)) % cycle) + cycle) % cycle;
  return t < walk;
}

export {
  主大道表,
  全部大道表,
  洛克里奇公园范围,
  取岸线边界纵坐标,
  取岸线区间,
  取最近岸线,
  是岸线内,
  离岸距离米,
  罪恶都市岸线,
  滨水码头表,
  罪恶都市离岛一轮廓,
  罪恶都市离岛二轮廓,
  草河岸线轮廓,
  群岛北陆轮廓集,
  群岛中陆轮廓集,
  群岛南陆轮廓集,
  卡拉加山轮廓集,
  盖尔霍恩陆地轮廓,
  安布罗西亚陆地轮廓,
  罪恶都市主陆地轮廓,
  卡拉加山陆地轮廓,
  群岛远陆轮廓,
  罪恶都市离岛三轮廓,
  罪恶都市离岛四轮廓,
  罪恶都市离岛四中心,
  罪恶都市离岛五轮廓,
  群岛离岛一轮廓,
  罪恶都市桥梁,
  外围桥梁,
  主横街表,
  全部街道表,
  道路表,
  生成街面路网,
  世界地标表,
  地标位置表,
  传送点表,
  岛屿边界,
  街区表,
  罪恶都市剖切纵坐标,
  信号灯时序,
  取街道纵坐标,
  取大道横坐标,
  取分区,
  取街块,
  最近道路,
  取街块边界,
  取地点标签,
  取路名,
  取地标名,
  世界坐标换算,
  是否在输入框打字,
  区域表,
  取区域,
  区域参数,
  信号灯相位,
  黄灯剩余秒,
  行人过街信号
};
