import * as THREE from 'three/webgpu';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { 广告文案 } from './广告文案.js';
import { 创建消防梯, 远景相机位置 } from './消防梯.js';
import { 剔除统计, 取楼体分块可见表 } from './场景剔除.js';
import { 添加建筑细节, 屋顶物件贴图族 } from './建筑细节.js';
import {
  Fn,
  float,
  vec2,
  color,
  uv,
  attribute,
  positionLocal,
  normalWorldGeometry,
  abs,
  fract,
  step,
  smoothstep,
  fwidth,
  max,
  min,
  mix,
  length
} from 'three/tsl';
import { 水塔远景剔除, 取远景全显平方, 取远景全隐平方, 是否剔除细节, 取细节剔除米, 取楼体分块键, 取分块可见, 需要重填细节, 取细节距离档, 细节实例保留 } from '../../../shared/domain/远景剔除.js';
import {
  全部大道表,
  中央公园范围,
  岛屿边界,
  地标位置表,
  取街道纵坐标,
  取大道横坐标
} from './城市配置.js';
import {
  创建战前建筑材质,
  创建幕墙材质,
  创建广告牌材质,
  创建贴图材质,
  滤波器脉冲,
  城市统一量
} from './TSL材质.js';
import { 纽约地理 } from './纽约地理数据.js';
import { 实景建筑 } from './建筑地理数据.js';
import { 创建建筑占地 } from './建筑占地.js';
import { 规划屋顶广告块数, 广告离顶高, 水塔底部高度, 屋顶物件落地 } from '../../../shared/domain/屋顶物件.js';
import { 多边形包含点, 多边形与盒相交 } from './建筑碰撞.js';
import { 铺装广场矩形, 公园树位, 人行道街块 } from './城市网格.js';
import { 立面贴图族 } from '../../../shared/domain/立面规格.js';
import { 桑葚32随机 } from './随机.js';
import { 应用可步入门洞, 房内碰撞体 } from '../../../shared/domain/可步入楼栋.js';
import { 室内场所表 } from '../../../shared/domain/室内场所.js';



class Quadtree {
  constructor(bounds, capacity = 6, maxDepth = 6, depth = 0) {
    this.bounds = bounds; 
    this.capacity = capacity;
    this.maxDepth = maxDepth;
    this.depth = depth;
    this.items = [];
    this.divided = false;
    this.nw = null;
    this.ne = null;
    this.sw = null;
    this.se = null;
  }

  containsPoint(x, z) {
    const b = this.bounds;
    return x >= b.minX && x <= b.maxX && z >= b.minZ && z <= b.maxZ;
  }

  intersectsCircle(cx, cz, radius) {
    const b = this.bounds;
    const closestX = Math.max(b.minX, Math.min(cx, b.maxX));
    const closestZ = Math.max(b.minZ, Math.min(cz, b.maxZ));
    const dx = cx - closestX;
    const dz = cz - closestZ;
    return (dx * dx + dz * dz) <= (radius * radius);
  }

  subdivide() {
    const b = this.bounds;
    const midX = (b.minX + b.maxX) * 0.5;
    const midZ = (b.minZ + b.maxZ) * 0.5;
    const nextDepth = this.depth + 1;

    this.nw = new Quadtree({ minX: b.minX, maxX: midX, minZ: b.minZ, maxZ: midZ }, this.capacity, this.maxDepth, nextDepth);
    this.ne = new Quadtree({ minX: midX, maxX: b.maxX, minZ: b.minZ, maxZ: midZ }, this.capacity, this.maxDepth, nextDepth);
    this.sw = new Quadtree({ minX: b.minX, maxX: midX, minZ: midZ, maxZ: b.maxZ }, this.capacity, this.maxDepth, nextDepth);
    this.se = new Quadtree({ minX: midX, maxX: b.maxX, minZ: midZ, maxZ: b.maxZ }, this.capacity, this.maxDepth, nextDepth);
    this.divided = true;

    for (const item of this.items) {
      this._insertIntoChildren(item);
    }
    this.items.length = 0;
  }

  _insertIntoChildren(item) {
    if (this.nw.containsPoint(item.cx, item.cz)) return this.nw.insert(item);
    if (this.ne.containsPoint(item.cx, item.cz)) return this.ne.insert(item);
    if (this.sw.containsPoint(item.cx, item.cz)) return this.sw.insert(item);
    if (this.se.containsPoint(item.cx, item.cz)) return this.se.insert(item);
    return false;
  }

  insert(item) {
    if (!this.containsPoint(item.cx, item.cz)) return false;

    if (!this.divided) {
      if (this.items.length < this.capacity || this.depth >= this.maxDepth) {
        this.items.push(item);
        return true;
      }
      this.subdivide();
    }
    return this._insertIntoChildren(item);
  }

  queryRange(cx, cz, radius, found = []) {
    if (!this.intersectsCircle(cx, cz, radius)) return found;

    const rSq = radius * radius;
    if (!this.divided) {
      for (let i = 0; i < this.items.length; i++) {
        const item = this.items[i];
        const dx = item.cx - cx;
        const dz = item.cz - cz;
        if (dx * dx + dz * dz <= rSq) {
          found.push(item);
        }
      }
      return found;
    }

    this.nw.queryRange(cx, cz, radius, found);
    this.ne.queryRange(cx, cz, radius, found);
    this.sw.queryRange(cx, cz, radius, found);
    this.se.queryRange(cx, cz, radius, found);
    return found;
  }
}

function 构建城市街块(scene, landmarkColliders = []) {
  const group = new THREE.Group();
  group.name = 'ManhattanCityBlocks';
  const colliders = [];

  const quadtree = new Quadtree({
    minX: 岛屿边界.minX - 50,
    maxX: 岛屿边界.maxX + 50,
    minZ: 岛屿边界.minZ - 50,
    maxZ: 岛屿边界.maxZ + 50
  }, 6, 9);
  const allBlocks = [];

  const facades = [
    [创建战前建筑材质, {
      贴图族: 立面贴图族.住宅砖楼,
      stoneColor: 0xc2b7a1,
      trimColor: 0x9e937f,
      windowGlassColor: 0x1a2836,
      windowWidth: 2.6,
      floorHeight: 3.7,
      litProbability: 0.54,
      warmth: 0.80,
      seed: 12.4
    }],
    [创建战前建筑材质, {
      贴图族: 立面贴图族.战前砖石,
      stoneColor: 0xa45a45,
      trimColor: 0xcab9a0,
      windowGlassColor: 0x16222e,
      windowWidth: 2.4,
      floorHeight: 3.5,
      litProbability: 0.56,
      warmth: 0.86,
      seed: 27.8
    }],
    [创建幕墙材质, {
      glassTint: 0x1a3a52,
      frameTint: 0x3b4c5b,
      windowWidth: 2.7,
      floorHeight: 3.9,
      litProbability: 0.60,
      warmth: 0.52,
      reflectivity: 0.92,
      seed: 63.5
    }],
    [创建幕墙材质, {
      glassTint: 0x242220,
      frameTint: 0x3c3631,
      windowWidth: 2.5,
      floorHeight: 3.8,
      litProbability: 0.64,
      warmth: 0.72,
      reflectivity: 0.88,
      seed: 81.9
    }],
    [创建幕墙材质, {
      glassTint: 0x264664,
      frameTint: 0xb0bcc8,
      windowWidth: 2.9,
      floorHeight: 4.1,
      litProbability: 0.58,
      warmth: 0.48,
      reflectivity: 0.95,
      seed: 94.3
    }]
  ];
  const materials = facades.map(([create, opts]) => create({ ...opts, footprintLocal: true }));
  group.userData.楼体材质集 = new Set(materials);
  const storeys = facades.map(([, opts]) => opts.floorHeight);

  const broadwayBillboards = [];

  const TS = (() => {
    const def = (纽约地理.plazas || []).find((d) => d.name === 'Times Square');
    const ave7 = 全部大道表.find((a) => a.id === '7');
    if (!def || !ave7) return null;
    const [ax, az] = def.a;
    const [bx, bz] = def.b;
    return {
      zN: 取街道纵坐标(47) - 6,
      zS: 取街道纵坐标(42) + 6,
      x7: ave7.x,
      half7: ave7.width * 0.5 + 1,
      halfB: def.w * 0.5 + 1,
      xAt: (z) => ax + ((z - az) / (bz - az)) * (bx - ax)
    };
  })();
  const inBowtie = (x, z) => !!TS && z > TS.zN && z < TS.zS && (Math.abs(x - TS.xAt(z)) < TS.halfB || Math.abs(x - TS.x7) < TS.half7);

  const LANDMARK_RESERVE = [
    ['Empire State Building'], ['Chrysler Building'], ['One Vanderbilt'], ['Grand Central Terminal'], ['MetLife Building'],
    ['Stephen A. Schwarzman Building'], ['One Times Square'], ['30 Rockefeller Plaza'], ['Citigroup Center'],
    ['Seagram Building', { x0: 取大道横坐标('park') + 20 }], ['Flatiron Building'], ['One World Trade Center'], ['New York Stock Exchange']
  ].map(([name, o]) => {
    const t = 地标位置表[name];
    if (!t) return null;
    return { height: Infinity, x: t.x, z: t.z, x0: t.x - t.w / 2 - 3, x1: t.x + t.w / 2 + 3, z0: t.z - t.d / 2 - 3, z1: t.z + t.d / 2 + 3, ...(o || {}) };
  }).filter(Boolean);
  应用可步入门洞(实景建筑, 室内场所表);
  const surveyedBuildings = 实景建筑.filter((b) => Boolean(b.可步入) || (!LANDMARK_RESERVE.some((h) =>
    b.polygons.some((p) => 多边形包含点({ outer: p.outer, holes: [] }, h.x, h.z)))
    && !landmarkColliders.some((c) => b.minX < c.maxX && b.maxX > c.minX && b.minZ < c.maxZ && b.maxZ > c.minZ
      && b.polygons.some((p) => 多边形与盒相交(p, (c.minX + c.maxX) / 2, (c.minZ + c.maxZ) / 2,
        (c.maxX - c.minX) / 2, (c.maxZ - c.minZ) / 2)))));
  const landmarkReserves = [...LANDMARK_RESERVE, ...landmarkColliders.map((c) =>
    ({ x0: c.minX, x1: c.maxX, z0: c.minZ, z1: c.maxZ, height: c.maxY ?? Infinity }))];
  const hitR = (a, x0, x1, z0, z1) => a.x0 < x1 && a.x1 > x0 && a.z0 < z1 && a.z1 > z0;
  const buildingReserves = [];
  const reserveCells = new Map();
  function addReserve(r) {
    const index = buildingReserves.length;
    buildingReserves.push(r);
    for (let ix = Math.floor(r.x0 / 128); ix <= Math.floor(r.x1 / 128); ix++) {
      for (let iz = Math.floor(r.z0 / 128); iz <= Math.floor(r.z1 / 128); iz++) {
        const key = ix + ',' + iz;
        if (!reserveCells.has(key)) reserveCells.set(key, []);
        reserveCells.get(key).push(index);
      }
    }
  }
  for (const b of surveyedBuildings) addReserve({
    x0: b.minX, x1: b.maxX, z0: b.minZ, z1: b.maxZ, height: b.height + 0.22, polygons: b.polygons
  });
  function nearbyReserves(b, padding = 0) {
    const minX = b.minX - padding, maxX = b.maxX + padding;
    const minZ = b.minZ - padding, maxZ = b.maxZ + padding;
    const found = new Set();
    for (let ix = Math.floor(minX / 128); ix <= Math.floor(maxX / 128); ix++) {
      for (let iz = Math.floor(minZ / 128); iz <= Math.floor(maxZ / 128); iz++) {
        for (const index of reserveCells.get(ix + ',' + iz) || []) {
          if (hitR(buildingReserves[index], minX, maxX, minZ, maxZ)) found.add(index);
        }
      }
    }
    return Array.from(found, (index) => buildingReserves[index]);
  }
  function overlapsParkOrLandmark(minX, maxX, minZ, maxZ) {
    const cp = 中央公园范围;
    if (maxX > cp.minX && minX < cp.maxX && maxZ > cp.minZ && minZ < cp.maxZ) return true;
    return LANDMARK_RESERVE.some((h) => hitR(h, minX, maxX, minZ, maxZ));
  }

  for (const r of landmarkReserves) {
    addReserve({ ...r, polygons: [{ outer: [
      { x: r.x0, z: r.z0 }, { x: r.x1, z: r.z0 }, { x: r.x1, z: r.z1 }, { x: r.x0, z: r.z1 }
    ], holes: [] }] });
  }
  function reserveFireEscape(fe) {
    const cs = Math.cos(fe.facing), sn = Math.sin(fe.facing);
    const outer = [[-1.7, -0.55], [1.7, -0.55], [1.7, 0.57], [-1.7, 0.57]].map(([x, z]) =>
      ({ x: fe.x + x * cs + z * sn, z: fe.z - x * sn + z * cs }));
    const xs = outer.map((p) => p.x), zs = outer.map((p) => p.z);
    const r = { x0: Math.min(...xs), x1: Math.max(...xs), z0: Math.min(...zs), z1: Math.max(...zs),
      height: 0, polygons: [{ outer, holes: [] }] };
    addReserve(r);
    return r;
  }

  function addSurveyedFireEscapes(b, detail, storey, neighbours) {
    if (!b.year || b.year >= 1945 || b.height > 30) return;
    const floors = Math.floor((b.height + 0.22) / storey);
    if (floors < 3) return;
    const landings = Math.min(floors - 1, 7), h = (landings - 1) * storey + 1;
    for (const polygon of b.polygons) {
      for (const ring of [polygon.outer, ...polygon.holes]) {
        for (let i = 0; i < ring.length; i++) {
          const a = ring[i], c = ring[(i + 1) % ring.length];
          const dx = c.x - a.x, dz = c.z - a.z, length = Math.hypot(dx, dz);
          if (length < 4.6) continue;
          const nx = dz / length, nz = -dx / length;
          const count = length >= 15 ? 2 : 1;
          for (let k = 0; k < count; k++) {
            const t = (k + 0.5) / count, x = a.x + dx * t, z = a.z + dz * t;
            if (neighbours.some((r) => r.polygons.some((p) =>
              多边形与盒相交(p, x + nx * 0.75, z + nz * 0.75, 1.9, 0.65, nz, nx)))) continue;
            const fe = {
              x: x + nx * 0.55, y: storey + 0.1, z: z + nz * 0.55, h, storey, landings,
              facing: Math.atan2(nx, nz)
            };
            detail.fireEscapes.push(fe);
            neighbours.push(reserveFireEscape(fe));
            if (detail.fireEscapes.length === 4) return;
          }
        }
      }
    }
  }

  const surveyedBuckets = materials.map(() => []);
  const detailsToPlace = [];
  for (const b of surveyedBuildings) {
    const seed = Math.round(b.cx * 31 + b.cz * 17);
    const rand = 桑葚32随机(seed);
    const tone = rand();
    const mat = b.year && b.year < 1945 ? (tone < 0.8 ? 0 : 1)
      : b.year && b.year < 1980 ? (tone < 0.55 ? 0 : 3)
        : tone < 0.6 ? 2 : 4;
    const storefronts = b.height >= 6 && 桑葚32随机(seed ^ 0x53544f52)() < 0.55;
    const record = { ...b, tone, storefronts };
    surveyedBuckets[mat].push(record);
    const detail = {
      cx: b.cx, cz: b.cz, minX: b.minX, maxX: b.maxX, minZ: b.minZ, maxZ: b.maxZ,
      cornices: [], waterTowers: [], hvacUnits: [], fireEscapes: [], awnings: [], scaffoldSheds: [], footprints: []
    };
    const top = b.height + 0.22;
    for (const polygon of b.polygons) {
      const xs = polygon.outer.map((p) => p.x), zs = polygon.outer.map((p) => p.z);
      const minX = Math.min(...xs), maxX = Math.max(...xs), minZ = Math.min(...zs), maxZ = Math.max(...zs);
      colliders.push({ minX, maxX, minZ, maxZ, minY: 0, maxY: top, polygon, 细节: detail, 立面: mat, ...(b.可步入 ? { 可步入: b.可步入 } : {}) });
      if (b.可步入) {
        const 场所 = 室内场所表[b.可步入];
        if (场所) {
          for (const 墙 of 房内碰撞体(场所)) {
            colliders.push({
              minX: 墙.最小X, maxX: 墙.最大X, minZ: 墙.最小Z, maxZ: 墙.最大Z,
              minY: 墙.最小Y, maxY: 墙.最大Y,
              polygon: { outer: 墙.多边形, holes: [] },
              房间墙: b.可步入
            });
          }
        }
      }
      detail.footprints.push({ h: top, pts: polygon.outer, holes: polygon.holes });
    }
    const neighbours = nearbyReserves(b, 6);
    addSurveyedFireEscapes(b, detail, storeys[mat], neighbours);
    detailsToPlace.push({ b: record, detail, masonry: mat < 2, rand });
    allBlocks.push(detail);
  }
  for (const { b, detail, masonry, rand } of detailsToPlace) {
    const neighbours = nearbyReserves(b, 6);
    for (const reserve of 添加建筑细节(b, detail, { masonry, rand, neighbours })) addReserve(reserve);
    quadtree.insert(detail);
  }
  surveyedBuckets.forEach((items, i) => {
    if (!items.length) return;
    group.add(创建建筑占地(materials[i], items, i < 2 ? b => nearbyReserves(b, 2) : undefined));
  });

  {
    const plazas = 铺装广场矩形 || [];
    const sites = 公园树位;
    const hit = (r, x0, x1, z0, z1) => r.minX < x1 && r.maxX > x0 && r.minZ < z1 && r.maxZ > z0;
    for (const s of (sites && 人行道街块) || []) {
      const x0 = s.cx - s.w / 2;
      const x1 = s.cx + s.w / 2;
      const z0 = s.cz - s.d / 2;
      const z1 = s.cz + s.d / 2;
      if (s.cover || (s.block && (s.block.median || s.block.park > 0.6))) continue;
      const narrow = Math.min(s.w, s.d);
      if (narrow < 8 || narrow > 26 || Math.max(s.w, s.d) < 20) continue;
      if (allBlocks.some((b) => hit(b, x0 + 2, x1 - 2, z0 + 2, z1 - 2)) || plazas.some((r) => hit(r, x0, x1, z0, z1))) continue;
      if (overlapsParkOrLandmark(x0, x1, z0, z1)) continue;
      const alongX = s.w > s.d;
      const len = alongX ? s.w : s.d;
      const n = Math.max(1, Math.floor((len - 6) / 8));
      const lanes = narrow >= 15 ? [-narrow / 4, narrow / 4] : [0];
      for (let i = 0; i < n; i++) {
        const t = (i + 0.5) / n - 0.5;
        for (const [j, o] of lanes.entries()) {
          const u = (len - 6) * t + (j % 2) * 2;
          const x = alongX ? s.cx + u : s.cx + o;
          const z = alongX ? s.cz + o : s.cz + u;
          const h = Math.abs(Math.sin(x * 12.9898 + z * 78.233) * 43758.5453) % 1;
          sites.push({ x, y: 0.22, z, scale: 0.8 + h * 0.3, species: h < 0.55 ? 1 : 0, tier: 1 });
        }
      }
    }
  }

  if (TS) {
    const hash = (a, b) => Math.abs(Math.sin(a * 12.9898 + b * 78.233) * 43758.5453) % 1;
    for (const b of surveyedBuildings) {
      if (b.maxZ < TS.zN - 40 || b.minZ > TS.zS + 40 || Math.abs(b.cx - TS.x7) > 280) continue;
      const 屋顶y = b.height + 0.22;
      if (屋顶y < 9) continue;
      for (const { outer } of b.polygons) {
        for (let i = 0; i < outer.length; i++) {
          const a = outer[i], c = outer[(i + 1) % outer.length];
          const dx = c.x - a.x, dz = c.z - a.z, length = Math.hypot(dx, dz);
          if (length < 8) continue;
          const nx = dz / length, nz = -dx / length;
          const ax = -nz, az = nx;
          const cx = (a.x + c.x) / 2, cz = (a.z + c.z) / 2;
          const seen = [0.2, 0.5, 0.8].some((t) => [6, 12, 20, 30].some((d) => {
            const u = (t - 0.5) * length;
            return inBowtie(cx + nx * d + ax * u, cz + nz * d + az * u);
          }));
          if (!seen) continue;
          for (const 块 of 规划屋顶广告块数(length, 屋顶y, hash(cx, cz))) {
            const u = -length * 0.5 + 块.横向中心 * length;
            broadwayBillboards.push({
              x: cx - nx * 块.内缩 + ax * u,
              y: 屋顶y + 块.底距 + 块.高 * 0.5,
              z: cz - nz * 块.内缩 + az * u,
              w: 块.宽,
              h: 块.高,
              rotY: Math.atan2(nx, nz),
              variant: Math.floor(hash(cx + i, cz + 块.序号) * 6),
              屋顶y,
              底距: 块.底距,
              内缩: 块.内缩
            });
          }
        }
      }
    }
  }

  const unitBox = new THREE.BoxGeometry(1, 1, 1);
  const dummy = new THREE.Object3D();

  {
    const byVariantCell = new Map();
    const m = new THREE.Matrix4();
    const q = new THREE.Quaternion();
    const up = new THREE.Vector3(0, 1, 0);
    for (const bb of broadwayBillboards) {
      const g = new THREE.PlaneGeometry(bb.w, bb.h);
      g.applyMatrix4(m.compose(new THREE.Vector3(bb.x, bb.y, bb.z), q.setFromAxisAngle(up, bb.rotY), new THREE.Vector3(1, 1, 1)));
      const 键 = 取楼体分块键({ x: bb.x, z: bb.z });
      const 组键 = `${bb.variant}|${键}`;
      if (!byVariantCell.has(组键)) byVariantCell.set(组键, { variant: bb.variant, 键, geos: [] });
      byVariantCell.get(组键).geos.push(g);
    }
    for (const { variant, 键, geos } of byVariantCell.values()) {
      const mesh = new THREE.Mesh(mergeGeometries(geos), 创建广告牌材质(variant));
      mesh.name = `TimesSquareBillboards_${variant}_${键}`;
      mesh.userData.跟随分块键 = 键;
      group.add(mesh);
      for (const g of geos) g.dispose();
    }
    if (broadwayBillboards.length) {
      const baseMat = new THREE.MeshStandardNodeMaterial({ color: 0x2a2f34, roughness: 0.62, metalness: 0.45 });
      const 按格 = new Map();
      for (const bb of broadwayBillboards) {
        const 键 = 取楼体分块键({ x: bb.x, z: bb.z });
        if (!按格.has(键)) 按格.set(键, []);
        按格.get(键).push(bb);
      }
      for (const [键, 列表] of 按格) {
        const geos = 列表.map((bb, i) => {
          const 底 = bb.屋顶y;
          const 底距 = Number.isFinite(bb.底距) ? bb.底距 : 广告离顶高;
          if (!屋顶物件落地(底, bb.屋顶y)) console.warn('屋顶广告离顶', i, 底, bb.屋顶y);
          const g = new THREE.BoxGeometry(bb.w * 0.94, 0.5, 0.75);
          g.applyMatrix4(m.compose(new THREE.Vector3(bb.x, 底 + 底距 * 0.5 + 0.25, bb.z), q.setFromAxisAngle(up, bb.rotY), new THREE.Vector3(1, 1, 1)));
          return g;
        });
        const baseMesh = new THREE.Mesh(mergeGeometries(geos), baseMat);
        baseMesh.name = `TimesSquareBillboardBases_${键}`;
        baseMesh.castShadow = true;
        baseMesh.receiveShadow = true;
        baseMesh.userData.跟随分块键 = 键;
        group.add(baseMesh);
        for (const g of geos) g.dispose();
      }
    }
  }

  const MAX_CORNICES = 7000;
  const MAX_WATER_TOWERS = 1400;
  const MAX_HVAC = 1600;
  const MAX_AWNINGS = 1800;
  const MAX_SHEDS = 300;

  const corniceMat = 创建贴图材质(屋顶物件贴图族.檐口, { 底色: 0xc8bca6, 粗糙度: 0.78, 金属度: 0.08, 名称: '檐口-洞石' });
  const corniceInst = new THREE.InstancedMesh(unitBox, corniceMat, MAX_CORNICES);
  corniceInst.castShadow = true;
  corniceInst.receiveShadow = true;
  corniceInst.frustumCulled = false;
  group.add(corniceInst);

  const woodMat = 创建贴图材质(屋顶物件贴图族.水塔桶身, { 粗糙度: 0.78, 名称: '水塔桶身-木材' });
  woodMat.colorNode = Fn(() => {
    const u = uv();
    const staveCoord = u.x.mul(28.0);
    const staveSeam = 滤波器脉冲(fract(staveCoord), 0.46, 0.54, fwidth(staveCoord));
    const staveTone = mix(color(0x8e6343), color(0x5c3e26), staveSeam.mul(0.55));
    const bandCoord = u.y.mul(5.0);
    const isHoop = 滤波器脉冲(fract(bandCoord), 0.42, 0.58, fwidth(bandCoord));
    return mix(staveTone, color(0x1f2328), isHoop);
  })();
  const roofCapMat = 创建贴图材质(屋顶物件贴图族.水塔顶盖, { 底色: 0x3b4045, 粗糙度: 0.65, 金属度: 0.3, 名称: '水塔顶盖-金属' });
  const legMat = 创建贴图材质(屋顶物件贴图族.水塔支架, { 底色: 0x262b30, 粗糙度: 0.45, 金属度: 0.68, 名称: '水塔支架-金属' });

  const 水塔全显平方 = 取远景全显平方(水塔远景剔除);
  const 水塔全隐平方 = 取远景全隐平方(水塔远景剔除);
  const 水塔远景位置 = () => {
    const 起点 = attribute('waterOrigin', 'vec3');
    const 偏移 = 起点.sub(远景相机位置);
    const 系数 = float(1).sub(smoothstep(float(水塔全显平方), float(水塔全隐平方), 偏移.dot(偏移)));
    return mix(起点, positionLocal, 系数);
  };
  for (const 材质 of [woodMat, roofCapMat, legMat]) 材质.positionNode = 水塔远景位置();
  const barrelGeo = new THREE.CylinderGeometry(1.65, 1.75, 3.6, 12);
  const coneGeo = new THREE.ConeGeometry(1.9, 1.5, 12);

  const trestleParts = [];
  const legPostGeo = new THREE.BoxGeometry(0.24, 2.75, 0.24);
  const legPositions = [
    [-1.05, 0, -1.05],
    [1.05, 0, -1.05],
    [-1.05, 0, 1.05],
    [1.05, 0, 1.05],
  ];
  for (const [lx, ly, lz] of legPositions) {
    const g = legPostGeo.clone();
    g.rotateZ(lx > 0 ? 0.08 : -0.08);
    g.rotateX(lz > 0 ? -0.08 : 0.08);
    g.translate(lx, ly, lz);
    trestleParts.push(g);
  }
  const deckRingGeo = new THREE.CylinderGeometry(1.88, 1.88, 0.22, 12);
  deckRingGeo.translate(0, 1.22, 0);
  trestleParts.push(deckRingGeo);
  const braceX1 = new THREE.BoxGeometry(2.15, 0.14, 0.14);
  braceX1.translate(0, 0.2, -1.02);
  trestleParts.push(braceX1);
  const braceX2 = new THREE.BoxGeometry(2.15, 0.14, 0.14);
  braceX2.translate(0, 0.2, 1.02);
  trestleParts.push(braceX2);
  const braceZ1 = new THREE.BoxGeometry(0.14, 0.14, 2.15);
  braceZ1.translate(-1.02, -0.45, 0);
  trestleParts.push(braceZ1);
  const braceZ2 = new THREE.BoxGeometry(0.14, 0.14, 2.15);
  braceZ2.translate(1.02, -0.45, 0);
  trestleParts.push(braceZ2);
  const riserPipe = new THREE.CylinderGeometry(0.24, 0.24, 2.6, 8);
  trestleParts.push(riserPipe);
  const legsGeo = mergeGeometries(trestleParts, false);

  const barrelInst = new THREE.InstancedMesh(barrelGeo, woodMat, MAX_WATER_TOWERS);
  const coneInst = new THREE.InstancedMesh(coneGeo, roofCapMat, MAX_WATER_TOWERS);
  const legsInst = new THREE.InstancedMesh(legsGeo, legMat, MAX_WATER_TOWERS);
  barrelInst.name = 'WaterTowerBarrel';
  coneInst.name = 'WaterTowerCone';
  legsInst.name = 'WaterTowerLegs';
  barrelInst.castShadow = barrelInst.receiveShadow = true;
  coneInst.castShadow = coneInst.receiveShadow = true;
  legsInst.castShadow = legsInst.receiveShadow = true;
  barrelInst.frustumCulled = coneInst.frustumCulled = legsInst.frustumCulled = false;
  const 水塔原点 = new Map();
  for (const 部件 of [barrelInst, coneInst, legsInst]) {
    const 原点 = new THREE.InstancedBufferAttribute(new Float32Array(MAX_WATER_TOWERS * 3), 3);
    原点.setUsage(THREE.DynamicDrawUsage);
    部件.geometry.setAttribute('waterOrigin', 原点);
    水塔原点.set(部件, 原点);
  }
  group.add(legsInst, barrelInst, coneInst);

  const hvacMat = new THREE.MeshStandardNodeMaterial({ roughness: 0.52, metalness: 0.45 });
  hvacMat.colorNode = Fn(() => {
    const u = uv();
    const isTop = step(0.7, normalWorldGeometry.y);
    const fan1 = length(u.sub(vec2(0.3, 0.5)));
    const fan2 = length(u.sub(vec2(0.7, 0.5)));
    const fanDist = min(fan1, fan2);
    const inFanWell = smoothstep(0.19, 0.17, fanDist);
    const fanCoord = fanDist.mul(16.0);
    const fanRing = 滤波器脉冲(fract(fanCoord), 0.4835, 0.5165, fwidth(fanCoord)).mul(inFanWell);
    const topCol = mix(color(0x889098), color(0x1b2026), inFanWell.mul(0.82).sub(fanRing.mul(0.45)));

    const inLouverBox = step(0.12, u.x).mul(step(u.x, 0.88)).mul(step(0.18, u.y)).mul(step(u.y, 0.82));
    const slatCoord = u.y.mul(14.0);
    const louverSlat = 滤波器脉冲(fract(slatCoord), 0.45, 1.0, fwidth(slatCoord)).mul(inLouverBox);
    const panelSeam = smoothstep(0.03, 0.0, abs(fract(u.x.mul(3.0)).sub(0.5)));
    const sideCol = mix(color(0x7c848c), color(0x282e36), max(louverSlat.mul(0.72), panelSeam.mul(0.35)));
    return mix(sideCol, topCol, isTop);
  })();
  const hvacInst = new THREE.InstancedMesh(unitBox, hvacMat, MAX_HVAC);
  hvacInst.castShadow = hvacInst.receiveShadow = true;
  hvacInst.frustumCulled = false;
  group.add(hvacInst);

  const fireEscapeSystem = 创建消防梯(group);

  const awningMat = new THREE.MeshStandardNodeMaterial({ color: 0xffffff, roughness: 0.65 });
  const awningPalette = [
    new THREE.Color(0x9e222e),
    new THREE.Color(0x1f593b),
    new THREE.Color(0x213d68),
    new THREE.Color(0xd9912b),
    new THREE.Color(0x2d2d32)
  ];
  const awningInst = new THREE.InstancedMesh(unitBox, awningMat, MAX_AWNINGS);
  awningInst.castShadow = awningInst.receiveShadow = true;
  awningInst.frustumCulled = false;
  for (let i = 0; i < MAX_AWNINGS; i++) {
    awningInst.setColorAt(i, awningPalette[i % awningPalette.length]);
  }
  group.add(awningInst);

  const signThemes = [
    { bg: '#161210', border: '#c89d54', text: 广告文案('店面.小馆'), color: '#ffe4a8' },
    { bg: '#0c2244', border: '#38b6ff', text: 广告文案('店面.药房'), color: '#ffffff' },
    { bg: '#142b20', border: '#d4af37', text: 广告文案('店面.书店'), color: '#fff2cc' },
    { bg: '#280a10', border: '#ff5252', text: 广告文案('店面.熟食'), color: '#ffd180' },
    { bg: '#101318', border: '#e0e6ed', text: 广告文案('店面.钟表'), color: '#f5f9ff' }
  ];
  const MAX_SIGNS_PER_THEME = Math.ceil(MAX_AWNINGS / signThemes.length) + 32;
  const signInsts = signThemes.map((st) => {
    const c = document.createElement('canvas');
    c.width = 512;
    c.height = 96;
    const ctx = c.getContext('2d');
    ctx.fillStyle = st.bg;
    ctx.fillRect(0, 0, 512, 96);
    ctx.strokeStyle = st.border;
    ctx.lineWidth = 6;
    ctx.strokeRect(6, 6, 500, 84);
    ctx.fillStyle = st.color;
    ctx.font = '800 26px Inter, Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(st.text, 256, 50);

    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    const sMat = new THREE.MeshBasicNodeMaterial({ map: tex });
    const sInst = new THREE.InstancedMesh(unitBox, sMat, MAX_SIGNS_PER_THEME);
    sInst.frustumCulled = false;
    group.add(sInst);
    return sInst;
  });

  const shedMat = 创建贴图材质(屋顶物件贴图族.棚架, { 底色: 0x214f37, 粗糙度: 0.6, 金属度: 0.25, 名称: '棚架-涂装钢' });
  const shedInst = new THREE.InstancedMesh(unitBox, shedMat, MAX_SHEDS);
  shedInst.castShadow = shedInst.receiveShadow = true;
  shedInst.frustumCulled = false;
  group.add(shedInst);

  const 细节部件 = [corniceInst, barrelInst, coneInst, legsInst, hvacInst, awningInst, shedInst, ...signInsts];
  let 楼体剔除米 = 0;

  function 取楼体剔除米() {
    if (楼体剔除米 > 0) return 楼体剔除米;
    let 值 = 0;
    group.traverse((o) => {
      if (值 > 0 || o.name !== 'SurveyedBuildingChunk') return;
      const 米 = Number(o.userData?.cullDistance);
      if (Number.isFinite(米) && 米 > 0) 值 = 米;
    });
    if (值 <= 0) return 0;
    楼体剔除米 = 值;
    for (const 部件 of 细节部件) 部件.userData.cullDistance = 值;
    return 值;
  }

  function 取当前细节剔除米() {
    return 取细节剔除米(取楼体剔除米(), 剔除统计().剔除距离?.远景米);
  }

  const 剔除相机 = new THREE.Vector3();
  let 填充相机X = Infinity;
  let 填充相机Y = Infinity;
  let 填充相机Z = Infinity;
  const 剔除重填距平方 = 324;

  function 取分块快照() {
    return 取楼体分块可见表(group);
  }

  let 分块签名 = 0;
  let 可见重填冷却 = 0;
  let 上次可见数 = -1;

  function 取楼体屋顶高(blk) {
    return blk.footprints.length ? blk.footprints[0].h : 0;
  }

  function 细节保留(x, y, z, 序号) {
    const dx = x - 剔除相机.x;
    const dy = y - 剔除相机.y;
    const dz = z - 剔除相机.z;
    return 细节实例保留(取细节距离档(dx * dx + dy * dy + dz * dz), 序号);
  }

  function 更新细节剔除(camera) {
    if (!camera) return;
    const p = camera.position;
    剔除相机.copy(p);
    const dx = p.x - 填充相机X;
    const dy = p.y - 填充相机Y;
    const dz = p.z - 填充相机Z;
    const 距平方 = dx * dx + dy * dy + dz * dz;
    const 快照 = 取分块快照();
    const 签名变 = 快照.签名 !== 分块签名;
    const 剧变 = 上次可见数 >= 0 && Math.abs(快照.可见数 - 上次可见数) >= Math.max(2, Math.ceil(快照.源数 * 0.25));
    if (!需要重填细节(签名变, 剧变, 距平方, 可见重填冷却, 剔除重填距平方)) {
      if (签名变 && 距平方 < 16) 可见重填冷却 = Math.max(0, 可见重填冷却 - 1);
      return;
    }
    分块签名 = 快照.签名;
    上次可见数 = 快照.可见数;
    可见重填冷却 = 签名变 ? 8 : 0;
    update(p.x, p.z, true);
  }

  const storeLightGroup = new THREE.Group();
  storeLightGroup.name = 'StoreClusteredLights';
  scene.add(storeLightGroup);

  const storeThemeColors = [
    new THREE.Color(0xffd896), 
    new THREE.Color(0xd8eeff), 
    new THREE.Color(0xffe4ad), 
    new THREE.Color(0xffbe88), 
    new THREE.Color(0xfff2d6)  
  ];

  const STORE_SPOT_POOL = 28;
  const STORE_SPOT_INTENSITY = 46 * ((0.85 - 0.15) / 0.90);
  const storeSpotPool = [];
  for (let i = 0; i < STORE_SPOT_POOL; i++) {
    const spot = new THREE.SpotLight(0xffd896, 0, 12.0, 0.84, 0.80, 1.30);
    spot.castShadow = false;
    spot.position.set(0, -1000, 0);
    spot.target.position.set(0, -1001, 0);
    storeLightGroup.add(spot);
    storeLightGroup.add(spot.target);
    storeSpotPool.push(spot);
  }

  const activeAwnings = [];
  const spotCandidates = [];

  let lastStreamX = Infinity;
  let lastStreamZ = Infinity;
  const STREAM_RADIUS = 560; 

  function flagRange(attribute, count) {
    if (count === 0) return;
    attribute.clearUpdateRanges();
    attribute.addUpdateRange(0, count * attribute.itemSize);
    attribute.needsUpdate = true;
  }

  function update(focusX, focusZ, force = false) {
    const dx = focusX - lastStreamX;
    const dz = focusZ - lastStreamZ;
    if (!force && (dx * dx + dz * dz) < 324) {
      return;
    }
    lastStreamX = focusX;
    lastStreamZ = focusZ;
    填充相机X = 剔除相机.x;
    填充相机Y = 剔除相机.y;
    填充相机Z = 剔除相机.z;

    const 剔除米 = 取当前细节剔除米();
    const 分块可见 = 取分块快照().表;
    const nearbyBlocks = quadtree.queryRange(focusX, focusZ, STREAM_RADIUS);
    nearbyBlocks.sort((a, b) => {
      const da = (a.cx - focusX) * (a.cx - focusX) + (a.cz - focusZ) * (a.cz - focusZ);
      const db = (b.cx - focusX) * (b.cx - focusX) + (b.cz - focusZ) * (b.cz - focusZ);
      return da - db;
    });
    activeAwnings.length = 0;

    let corniceCount = 0;
    let wtCount = 0;
    let hvacCount = 0;
    fireEscapeSystem.begin(focusX, focusZ);
    let awningCount = 0;
    let awningBlocks = 0;
    let shedCount = 0;
    const signCounts = signInsts.map(() => 0);

    for (const blk of nearbyBlocks) {
      if (取分块可见(分块可见, 取楼体分块键({ x: blk.cx, z: blk.cz })) === false) continue;
      if (剔除米 > 0 && 是否剔除细节(剔除相机, { x: blk.cx, y: 取楼体屋顶高(blk), z: blk.cz },
        { 剔除米, 楼体中心: { x: blk.cx, y: 0, z: blk.cz } })) continue;
      const collectNearLights = blk.awnings.length > 0 && awningBlocks++ < 20;

      for (let i = 0; i < blk.cornices.length && corniceCount < MAX_CORNICES; i++) {
        const c = blk.cornices[i];
        if (!细节保留(c.x, c.y - c.h * 0.6, c.z, corniceCount)) continue;
        dummy.rotation.set(0, c.ry || 0, 0);
        dummy.position.set(c.x, c.y - c.h * 0.6, c.z);
        dummy.scale.set(c.w, c.h, c.d);
        dummy.updateMatrix();
        corniceInst.setMatrixAt(corniceCount++, dummy.matrix);
      }

      for (let i = 0; i < blk.waterTowers.length && wtCount < MAX_WATER_TOWERS; i++) {
        const wt = blk.waterTowers[i];
        if (!细节保留(wt.x, wt.y + 4.2, wt.z, wtCount)) continue;
        if (!屋顶物件落地(水塔底部高度(wt.y), wt.y)) console.warn('屋顶水塔离顶', wtCount, wt.x, wt.z, wt.y);
        dummy.rotation.set(0, wt.ry || 0, 0);
        dummy.scale.set(1, 1, 1);

        dummy.position.set(wt.x, wt.y + 1.3, wt.z);
        dummy.updateMatrix();
        legsInst.setMatrixAt(wtCount, dummy.matrix);
        水塔原点.get(legsInst).setXYZ(wtCount, wt.x, wt.y + 1.3, wt.z);

        dummy.position.set(wt.x, wt.y + 4.2, wt.z);
        dummy.updateMatrix();
        barrelInst.setMatrixAt(wtCount, dummy.matrix);
        水塔原点.get(barrelInst).setXYZ(wtCount, wt.x, wt.y + 4.2, wt.z);

        dummy.position.set(wt.x, wt.y + 6.7, wt.z);
        dummy.updateMatrix();
        coneInst.setMatrixAt(wtCount, dummy.matrix);
        水塔原点.get(coneInst).setXYZ(wtCount, wt.x, wt.y + 6.7, wt.z);
        wtCount++;
      }

      for (let i = 0; i < blk.hvacUnits.length && hvacCount < MAX_HVAC; i++) {
        const u = blk.hvacUnits[i];
        if (!细节保留(u.x, u.y + u.h * 0.5, u.z, hvacCount)) continue;
        dummy.rotation.set(0, u.ry || 0, 0);
        dummy.position.set(u.x, u.y + u.h * 0.5, u.z);
        dummy.scale.set(u.w, u.h, u.d);
        dummy.updateMatrix();
        hvacInst.setMatrixAt(hvacCount++, dummy.matrix);
      }

      for (const fe of blk.fireEscapes) fireEscapeSystem.add(fe);

      for (let i = 0; i < blk.awnings.length && awningCount < MAX_AWNINGS; i++) {
        const a = blk.awnings[i];
        if (!细节保留(a.x, a.y, a.z, awningCount)) continue;
        dummy.rotation.set(0, a.ry || 0, 0);
        dummy.position.set(a.x, a.y, a.z);
        dummy.scale.set(a.w, 0.75, a.d);
        dummy.updateMatrix();
        awningInst.setMatrixAt(awningCount, dummy.matrix);
        awningInst.setColorAt(awningCount, awningPalette[a.colorIdx % awningPalette.length]);

        const themeIdx = a.colorIdx % signInsts.length;
        if (signCounts[themeIdx] < MAX_SIGNS_PER_THEME) {
          dummy.position.set(a.x, a.y + 0.88, a.z);
          dummy.scale.set(0.28, 0.86, a.d * 0.92);
          dummy.updateMatrix();
          signInsts[themeIdx].setMatrixAt(signCounts[themeIdx]++, dummy.matrix);
        }
        if (collectNearLights) {
          activeAwnings.push({ a, themeIdx, ry: a.ry || 0 });
        }
        awningCount++;
      }

      for (let i = 0; i < blk.scaffoldSheds.length && shedCount < MAX_SHEDS; i++) {
        const s = blk.scaffoldSheds[i];
        if (!细节保留(s.x, s.y + 3.6, s.z, shedCount)) continue;
        dummy.rotation.set(0, s.ry || 0, 0);
        dummy.position.set(s.x, s.y + 3.6, s.z);
        dummy.scale.set(s.w, 0.85, s.d);
        dummy.updateMatrix();
        shedInst.setMatrixAt(shedCount++, dummy.matrix);
      }
    }
    dummy.rotation.set(0, 0, 0);

    corniceInst.count = corniceCount;
    flagRange(corniceInst.instanceMatrix, corniceCount);

    legsInst.count = wtCount;
    barrelInst.count = wtCount;
    coneInst.count = wtCount;
    flagRange(legsInst.instanceMatrix, wtCount);
    flagRange(barrelInst.instanceMatrix, wtCount);
    flagRange(coneInst.instanceMatrix, wtCount);
    for (const 部件 of [barrelInst, coneInst, legsInst]) flagRange(水塔原点.get(部件), wtCount);

    hvacInst.count = hvacCount;
    flagRange(hvacInst.instanceMatrix, hvacCount);

    fireEscapeSystem.end();

    awningInst.count = awningCount;
    flagRange(awningInst.instanceMatrix, awningCount);
    if (awningInst.instanceColor) flagRange(awningInst.instanceColor, awningCount);

    signInsts.forEach((sInst, idx) => {
      sInst.count = signCounts[idx];
      flagRange(sInst.instanceMatrix, signCounts[idx]);
    });

    shedInst.count = shedCount;
    flagRange(shedInst.instanceMatrix, shedCount);
  }

  function 店招夜光系数() {
    const 窗光 = Number(城市统一量.uWindowLight && 城市统一量.uWindowLight.value) || 0;
    const 夜 = Math.min(1, Math.max(0, (窗光 - 0.05) / 0.75));
    return 0.16 + 0.84 * (夜 * 夜 * (3 - 2 * 夜));
  }

  function smoothFade(d, start, end) {
    const t = Math.min(1, Math.max(0, (end - d) / (end - start)));
    return t * t * (3 - 2 * t);
  }

  function 同步远景相机(camera) {
    if (camera) 远景相机位置.value.copy(camera.position);
  }

  function updateLights(camera) {
    同步远景相机(camera);
    更新细节剔除(camera);
    if (!camera) {
      for (let i = 0; i < STORE_SPOT_POOL; i++) {
        storeSpotPool[i].intensity = 0;
        storeSpotPool[i].position.set(0, -1000, 0);
      }
      return;
    }

    const camX = camera.position.x;
    const camY = camera.position.y;
    const camZ = camera.position.z;
    const e = camera.matrixWorld.elements;
    const fwdLen = Math.hypot(e[8], e[10]) || 1;
    const fwdX = -e[8] / fwdLen;
    const fwdZ = -e[10] / fwdLen;
    const STORE_MAX_DIST = 115;

    spotCandidates.length = 0;
    for (let i = 0; i < activeAwnings.length; i++) {
      const item = activeAwnings[i];
      const a = item.a;
      const dx = a.x - camX;
      const dy = a.y - camY;
      const dz = a.z - camZ;
      const d2 = dx * dx + dz * dz + dy * dy;
      if (d2 > STORE_MAX_DIST * STORE_MAX_DIST) continue;
      const d = Math.sqrt(d2);
      const forwardDot = dx * fwdX + dz * fwdZ;
      const effDist = d + Math.max(0, 6.0 - forwardDot) * 2.8;
      if (effDist >= STORE_MAX_DIST) continue;
      spotCandidates.push({ item, effDist });
    }
    spotCandidates.sort((a, b) => a.effDist - b.effDist);

    const storeCutoff = spotCandidates.length > STORE_SPOT_POOL
      ? Math.min(STORE_MAX_DIST, spotCandidates[STORE_SPOT_POOL].effDist)
      : STORE_MAX_DIST;
    const activeSpots = Math.min(STORE_SPOT_POOL, spotCandidates.length);
    for (let i = 0; i < STORE_SPOT_POOL; i++) {
      const spot = storeSpotPool[i];
      if (i < activeSpots) {
        const cand = spotCandidates[i];
        const { a, themeIdx, ry } = cand.item;
        const fade = smoothFade(cand.effDist, storeCutoff * 0.62, storeCutoff);
        const outX = Math.cos(ry);
        const outZ = -Math.sin(ry);
        spot.position.set(a.x + outX * 0.45, a.y + 0.55, a.z + outZ * 0.45);
        spot.target.position.set(a.x + outX * 1.85, a.y - 3.8, a.z + outZ * 1.85);
        spot.target.updateMatrixWorld();
        spot.color.copy(storeThemeColors[themeIdx % storeThemeColors.length]);
        spot.intensity = STORE_SPOT_INTENSITY * fade * 店招夜光系数();
      } else {
        spot.intensity = 0;
        spot.position.set(0, -1000, 0);
      }
    }
  }

  update(0, 62, true);

  scene.add(group);
  return {
    group,
    colliders,
    allBlocks,
    update,
    updateLights
  };
}

export { 构建城市街块 };
