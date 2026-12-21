import { 纽约地理 } from './纽约地理数据.js';
import * as 意图 from '../../input/意图.js';
import { 罪恶都市地名, 罪恶都市路名 } from './罪恶都市地名.js';
import {
  道路表,
  街区表,
  纽约地标表,
  地标位置表,
  岛屿边界,
  曼哈顿岸线,
  滨水码头表,
  新泽西岸线轮廓,
  布鲁克林轮廓集,
  皇后区轮廓集,
  布朗克斯轮廓集,
  斯塔滕岛轮廓,
  上曼哈顿轮廓,
  韦斯特切斯特轮廓,
  拿骚轮廓,
  罗斯福岛轮廓,
  总督岛轮廓,
  兰德尔岛轮廓,
  自由岛轮廓,
  埃利斯岛轮廓,
  磨石岛轮廓,
  东河桥梁,
  外围桥梁,
  取地点标签,
  是否在输入框打字
} from './城市配置.js';
import { 取文本, 订阅语言变更 } from '../../locales/index.js';
import { 当前按键占位符 } from '../../input/绑定.js';
import { 雷达基础缩放, 雷达最小缩放, 雷达缩放基础高度米, 雷达缩放衰减米, 雷达缩放平滑系数, 雷达覆盖余量, 雷达边缘余量, 雷达缓存边 } from '../../../shared/domain/导航参数.js';
import { 约束世界坐标 } from '../../../shared/domain/罪恶都市世界.js';
import { 地图类别定义, 类别定义, 当前筛选, 应用筛选, 订阅筛选, 切换筛选, 设置全部筛选 } from './地图筛选.js';
import { 地图兴趣点列表, 可见兴趣点列表, 类别兴趣点计数, 已收集收藏集合, 兴趣点已收集 } from './地图兴趣点.js';
import { 警察标记形状 } from '../../gameplay/附近警察.js';
import { 区域边界线表 } from './街区生成器/街区生成器.js';


const FONT = 'Inter, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';

const 取文本或 = (键, 备用 = '') => {
  if (!键) return 备用;
  const 值 = 取文本(键);
  return 值 && 值 !== 键 ? 值 : 备用;
};
const MIN_ZOOM = 0.015; 
const MAX_ZOOM = 3.0; 
const GRID_BEARING = (纽约地理.frame && 纽约地理.frame.bearingDeg) || 29.02;

const MAP_DAY = {
  water: '#a9c2cc',
  land: '#a7b69a',
  landEdge: '#8fa090',
  islands: '#9db08f',
  islandsEdge: '#8ba188',
  piers: '#b6c2b4',
  streets: '#eef1e6',
  shore: '#d7dfd4',
  park: '#90b17c',
  parkEdge: '#7d9e6b',
  block: '#b3c0a8',
  blockEdge: '#9dab96',
  lawn: '#97b57f',
  drive: '#e6ebdc',
  transverse: '#dde4d2',
  pond: '#9dbec9',
  pondEdge: '#8fb2be',
  buildings: ['#c2cdbd', '#b6c2b3', '#aebbac'],
  buildingEdge: '#a2b09c',
  landmarkFill: 'rgba(255, 255, 255, 0.3)',
  landmarkEdge: 'rgba(74, 90, 74, 0.55)',
  mainRoads: '#f7f8f1',
  highway: '#e8b64c',
  bridge: '#d8a63f',
  route: '#17c9ba',
  route当前: '#ef5ba6',
  search: '#12a9bd',
  labelMajor: '#39493d',
  labelMinor: '#5c6e5f',
  halo: 'rgba(40, 54, 45, 0.9)'
};
const MAP_NIGHT = {
  water: '#0d1e26',
  land: '#142829',
  landEdge: '#1d3538',
  islands: '#122a26',
  islandsEdge: '#1c3a33',
  piers: '#22383a',
  streets: '#3f5a55',
  shore: '#2c4647',
  park: '#173226',
  parkEdge: '#1f4232',
  block: '#182f30',
  blockEdge: '#213c3d',
  lawn: '#1b3a2a',
  drive: '#33514a',
  transverse: '#27423c',
  pond: '#0f2833',
  pondEdge: '#1c3d4c',
  buildings: ['#203a3c', '#1b3234', '#254243'],
  buildingEdge: '#122628',
  landmarkFill: 'rgba(255, 255, 255, 0.08)',
  landmarkEdge: 'rgba(255, 255, 255, 0.45)',
  mainRoads: '#5a7a72',
  highway: '#c99a3f',
  bridge: '#b98d3d',
  route: '#25e0cf',
  route当前: '#ff77b8',
  search: '#48c8dc',
  labelMajor: '#d9e6e1',
  labelMinor: '#9db4ac',
  halo: 'rgba(4, 10, 11, 0.9)'
};
const MAP_ATLAS = {
  water: '#241f42',
  land: '#2e2a4e',
  landEdge: '#3a3464',
  islands: '#2b264c',
  islandsEdge: '#383262',
  piers: '#3a3562',
  streets: '#cbcde8',
  shore: '#4a4478',
  park: '#3b3660',
  parkEdge: '#454070',
  block: '#322e56',
  blockEdge: '#3c3766',
  lawn: '#3f3a68',
  drive: '#b9bcdf',
  transverse: '#a7aacf',
  pond: '#2a2549',
  pondEdge: '#3f3970',
  buildings: ['#3a3560', '#34305a', '#403a68'],
  buildingEdge: '#2a2549',
  landmarkFill: 'rgba(255, 255, 255, 0.14)',
  landmarkEdge: 'rgba(255, 255, 255, 0.6)',
  mainRoads: '#d9dbf2',
  highway: '#e0b64f',
  bridge: '#d3a94c',
  route: '#1fd2c0',
  route当前: '#f070b4',
  search: '#54d8ea',
  labelMajor: '#e9eaff',
  labelMinor: '#b9bce0',
  halo: 'rgba(10, 8, 24, 0.9)'
};
let MAP = MAP_DAY;

const MODELLED_LANDMARKS = [
  'Empire State Building', 'Chrysler Building', 'One Vanderbilt', 'Grand Central Terminal', 'MetLife Building',
  'Stephen A. Schwarzman Building', 'One Times Square', '30 Rockefeller Plaza', 'Citigroup Center', 'Seagram Building',
  'Flatiron Building', 'One World Trade Center', 'New York Stock Exchange'
];

const AREA_LABELS = [
  ['VICE CITY', 120, -1500, 0],
  ['VICE CITY BAY', -2680, -300, 1], ['VICE CITY BAY', -2650, -5600, 1], ['ATLANTIC OCEAN', 1700, 800, 1],
  ['LITTLE HAVANA', -320, -6750, 2], ['AMBROSIA', -1600, -6160, 2], ['DOWNTOWN EAST', 830, -5820, 2],
  ['NORTH VICE CITY', -1410, -3070, 2], ['VICE CITY GREENBELT', -430, -3280, 2], ['DOWNTOWN', 590, -2680, 2],
  ['LEONIDA KEYS', 1810, -2030, 2], ['LUMINA DISTRICT', -1350, -590, 2], ['DOWNTOWN', 100, -500, 2],
  ['VICE BEACH', 680, 330, 2], ['PORT GELLHORN', -1510, 770, 2], ['VICE BEACH', -1030, 1650, 2],
  ['VICE BEACH EXCHANGE', 330, 1660, 2], ['LITTLE HAVANA', -540, 2830, 2], ['OCEAN DRIVE', 1250, 2800, 2],
  ['DOWNTOWN', 200, 3560, 2], ['PORT GELLHORN', 1690, 3760, 2], ['VICE CITY BAY', -140, 4460, 2], ['LITTLE HAVANA', 850, 4420, 2],
  ['VICE BEACH', -370, 5540, 2], ['DOWNTOWN', 455, 5715, 2], ['LEONIDA KEYS', 2268, -6301, 2]
].map(([name, x, z, kind]) => [罪恶都市地名(name), x, z, kind]);

const LABEL_ALIAS = { 'East Coast Drive': 'East Coast Dr', 'Port Gellhorn Underpass': 'Gellhorn Pass' };


function accessor(pts) {
  const flat = typeof pts[0] === 'number';
  return {
    n: flat ? pts.length >> 1 : pts.length,
    X: flat ? (i) => pts[2 * i] : (i) => pts[i].x,
    Z: flat ? (i) => pts[2 * i + 1] : (i) => pts[i].z
  };
}

function boundsOf(pts) {
  const { n, X, Z } = accessor(pts);
  const b = { minX: Infinity, maxX: -Infinity, minZ: Infinity, maxZ: -Infinity };
  for (let i = 0; i < n; i++) {
    const x = X(i);
    const z = Z(i);
    if (x < b.minX) b.minX = x;
    if (x > b.maxX) b.maxX = x;
    if (z < b.minZ) b.minZ = z;
    if (z > b.maxZ) b.maxZ = z;
  }
  return b;
}

function addRing(path, pts, hole = false) {
  if (!pts || pts.length < 3) return;
  const { n, X, Z } = accessor(pts);
  if (n < 3) return;
  let a = 0;
  for (let i = 0, j = n - 1; i < n; j = i++) a += X(j) * Z(i) - X(i) * Z(j);
  if ((a >= 0) !== hole) {
    path.moveTo(X(0), Z(0));
    for (let i = 1; i < n; i++) path.lineTo(X(i), Z(i));
  } else {
    path.moveTo(X(n - 1), Z(n - 1));
    for (let i = n - 2; i >= 0; i--) path.lineTo(X(i), Z(i));
  }
  path.closePath();
}

function addLine(path, pts) {
  if (!pts || pts.length < 2) return;
  const { n, X, Z } = accessor(pts);
  path.moveTo(X(0), Z(0));
  for (let i = 1; i < n; i++) path.lineTo(X(i), Z(i));
}

class TiledLayer {
  constructor(size = 500) {
    this.size = size;
    this.tiles = new Map();
  }

  pathFor(b) {
    const ix = Math.floor((b.minX + b.maxX) * 0.5 / this.size);
    const iz = Math.floor((b.minZ + b.maxZ) * 0.5 / this.size);
    const key = `${ix},${iz}`;
    let t = this.tiles.get(key);
    if (!t) {
      t = { path: new Path2D(), minX: b.minX, maxX: b.maxX, minZ: b.minZ, maxZ: b.maxZ };
      this.tiles.set(key, t);
    } else {
      t.minX = Math.min(t.minX, b.minX);
      t.maxX = Math.max(t.maxX, b.maxX);
      t.minZ = Math.min(t.minZ, b.minZ);
      t.maxZ = Math.max(t.maxZ, b.maxZ);
    }
    return t.path;
  }

  ring(pts, holes = []) {
    if (!pts || pts.length < 3) return;
    const path = this.pathFor(boundsOf(pts));
    addRing(path, pts);
    for (const hole of holes) addRing(path, hole, true);
  }

  line(pts) {
    if (pts && pts.length > 1) addLine(this.pathFor(boundsOf(pts)), pts);
  }

  each(v, fn) {
    for (const t of this.tiles.values()) {
      if (t.maxX < v.minX || t.minX > v.maxX || t.maxZ < v.minZ || t.minZ > v.maxZ) continue;
      fn(t.path);
    }
  }
}

let LAYERS = null;
function mapLayers() {
  if (LAYERS) return LAYERS;
  const L = {};
  const rings = (list) => list.filter((p) => p && p.length > 2);

  L.land = new Path2D();
  for (const ring of rings([新泽西岸线轮廓, ...(布鲁克林轮廓集 || []), ...(皇后区轮廓集 || []), ...(布朗克斯轮廓集 || []),
    斯塔滕岛轮廓, 上曼哈顿轮廓])) addRing(L.land, ring);
  L.fillers = new Path2D();
  for (const ring of rings([韦斯特切斯特轮廓, 拿骚轮廓])) addRing(L.fillers, ring);
  L.islands = new Path2D();
  for (const ring of rings([兰德尔岛轮廓, 罗斯福岛轮廓, 总督岛轮廓, 自由岛轮廓,
    埃利斯岛轮廓, 磨石岛轮廓])) addRing(L.islands, ring);

  L.manhattan = new Path2D();
  addRing(L.manhattan, 曼哈顿岸线);
  L.piers = new Path2D();
  for (const p of 滨水码头表) if (p.ring) addRing(L.piers, p.ring);

  L.parkLand = new TiledLayer();
  for (const park of 纽约地理.parks || []) for (const ring of park.rings || []) L.parkLand.ring(ring);
  L.blocks = new TiledLayer();
  L.parkBlocks = new TiledLayer();
  for (const b of 街区表) (b.park > 0.6 && !b.median ? L.parkBlocks : L.blocks).ring(b.poly);

  const cp = 纽约地理.centralPark || {};
  L.cpBounds = cp.bounds || null;
  L.cpLawns = new Path2D();
  for (const l of cp.lawns || []) addRing(L.cpLawns, l.ring);
  L.cpWater = new Path2D();
  for (const w of cp.water || []) addRing(L.cpWater, w.ring);
  L.cpDrives = new Path2D();
  L.cpTransverses = new Path2D();
  for (const d of cp.drives || []) addLine(d.transverse ? L.cpTransverses : L.cpDrives, d.pts);

  L.mainRoads = new TiledLayer(1000);
  L.highways = new Path2D();
  for (const r of 道路表) {
    if (r.highway) {
      if (!/Underpass|Tunnel/.test(r.name)) addLine(L.highways, r.pts);
    } else if (r.w >= 15) L.mainRoads.line(r.pts);
  }

  L.landmarks = new Path2D();
  for (const name of MODELLED_LANDMARKS) {
    const s = 地标位置表[name];
    if (s && s.ring) addRing(L.landmarks, s.ring);
  }

  L.bridges = [...东河桥梁, ...外围桥梁].map((br) => {
    const path = new Path2D();
    path.moveTo(br.a.x, br.a.z);
    path.lineTo(br.b.x, br.b.z);
    return { path, width: br.width || 25 };
  });

  LAYERS = L;
  return L;
}

let FOOTPRINTS = null;
function footprintLayers(all) {
  if (!all || !all.length) return null;
  if (FOOTPRINTS && FOOTPRINTS.src === all && FOOTPRINTS.n === all.length) return FOOTPRINTS;
  const tones = [new TiledLayer(), new TiledLayer(), new TiledLayer()];
  for (const blk of all) {
    for (const f of blk.footprints || []) {
      const layer = tones[f.h > 95 ? 2 : f.h > 45 ? 1 : 0];
      layer.ring(f.pts, f.holes);
    }
  }
  FOOTPRINTS = { src: all, n: all.length, tones, version: FOOTPRINTS ? FOOTPRINTS.version + 1 : 1 };
  return FOOTPRINTS;
}

const ROAD_LABELS = [];
for (const r of 道路表) {
  const text = 罪恶都市路名(LABEL_ALIAS[r.name] || r.name);
  if (!text || /^Unnamed/.test(text)) continue;
  const anchors = [];
  const pts = r.pts;
  for (let i = 0; i + 1 < pts.length;) {
    const a = pts[i];
    const dir = Math.atan2(pts[i + 1].z - a.z, pts[i + 1].x - a.x);
    let j = i + 1;
    while (j + 1 < pts.length) {
      const d = Math.atan2(pts[j + 1].z - pts[j].z, pts[j + 1].x - pts[j].x);
      let turn = Math.abs(d - dir);
      if (turn > Math.PI) turn = 2 * Math.PI - turn;
      if (turn > 0.09) break;
      j++;
    }
    const c = pts[j];
    i = j;
    const len = Math.hypot(c.x - a.x, c.z - a.z);
    if (len < 20) continue;
    let ang = Math.atan2(c.z - a.z, c.x - a.x);
    if (ang >= Math.PI * 0.5 - 0.01) ang -= Math.PI;
    else if (ang < -Math.PI * 0.5 - 0.01) ang += Math.PI;
    const k = Math.max(1, Math.round(len / 260));
    for (let m = 0; m < k; m++) {
      const t = (m + 0.5) / k;
      anchors.push({ x: a.x + (c.x - a.x) * t, z: a.z + (c.z - a.z) * t, ang, len: len / k });
    }
  }
  if (!anchors.length) continue;
  ROAD_LABELS.push({
    text,
    lower: text.toLowerCase(),
    raw: r.name.toLowerCase(),
    road: r,
    major: r.highway || r.w >= 15,
    highway: r.highway,
    anchors,
    ...boundsOf(r.pts)
  });
}
class MapView {
  constructor(cx, cz, s, w, h, dpr = 1) {
    this.cx = cx;
    this.cz = cz;
    this.s = s;
    this.w = w;
    this.h = h;
    this.dpr = dpr;
    this.minX = cx - w / (2 * s);
    this.maxX = cx + w / (2 * s);
    this.minZ = cz - h / (2 * s);
    this.maxZ = cz + h / (2 * s);
  }

  world(ctx) {
    const { s, dpr } = this;
    ctx.setTransform(s * dpr, 0, 0, s * dpr, dpr * (this.w * 0.5 - this.cx * s), dpr * (this.h * 0.5 - this.cz * s));
  }

  screen(ctx) {
    ctx.setTransform(this.dpr, 0, 0, this.dpr, this.dpr * this.w * 0.5, this.dpr * this.h * 0.5);
  }

  toX(x) {
    return (x - this.cx) * this.s;
  }

  toY(z) {
    return (z - this.cz) * this.s;
  }

  sees(b) {
    return b && b.maxX >= this.minX && b.minX <= this.maxX && b.maxZ >= this.minZ && b.minZ <= this.maxZ;
  }
}

function drawPlayerMarker(ctx, radius) {
  ctx.beginPath();
  ctx.arc(0, 0, radius, 0, Math.PI * 2);
  ctx.fillStyle = '#f6f7f4';
  ctx.fill();
  ctx.lineWidth = 1.4;
  ctx.strokeStyle = 'rgba(35, 40, 48, .6)';
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(0, -radius * 0.62);
  ctx.lineTo(radius * 0.44, radius * 0.4);
  ctx.lineTo(0, radius * 0.12);
  ctx.lineTo(-radius * 0.44, radius * 0.4);
  ctx.closePath();
  ctx.lineJoin = 'round';
  ctx.fillStyle = '#232830';
  ctx.fill();
}

function 潜水空底() {
  const 卡 = globalThis.document?.getElementById?.('minimap-card');
  return 卡?.dataset?.雷达场景 === 'diving';
}

function drawRoute(ctx, x0, y0, x1, y1, width) {
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x0, y0);
  ctx.lineTo(x1, y0);
  ctx.lineTo(x1, y1);
  ctx.strokeStyle = MAP.halo;
  ctx.lineWidth = width + 3;
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(x0, y0);
  ctx.lineTo(x1, y0);
  ctx.strokeStyle = MAP.route当前 || MAP.route;
  ctx.lineWidth = width;
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(x1, y0);
  ctx.lineTo(x1, y1);
  ctx.strokeStyle = MAP.route;
  ctx.lineWidth = width;
  ctx.stroke();
}

function drawPoiBadge(ctx, x, y, 类别, 已收集, 半径 = 5.4) {
  const 定义 = 类别定义(类别);
  const 主色 = 已收集 ? 'rgba(120, 128, 140, 0.72)' : (定义?.颜色 || '#ff4d94');
  ctx.beginPath();
  ctx.arc(x, y, 半径 + 1.4, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(10, 12, 18, 0.72)';
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x, y, 半径, 0, Math.PI * 2);
  ctx.fillStyle = 主色;
  ctx.fill();
  ctx.lineWidth = 1.1;
  ctx.strokeStyle = 已收集 ? 'rgba(214, 220, 228, 0.75)' : 'rgba(255, 255, 255, 0.92)';
  ctx.stroke();
  ctx.fillStyle = 'rgba(255, 255, 255, 0.95)';
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.95)';
  ctx.lineWidth = 1.2;
  ctx.lineCap = 'round';
  const 小 = 半径 * 0.52;
  const 画袋 = () => {
    ctx.beginPath();
    ctx.moveTo(x - 小 * 0.8, y - 小 * 0.35);
    ctx.lineTo(x + 小 * 0.8, y - 小 * 0.35);
    ctx.lineTo(x + 小 * 0.62, y + 小 * 0.85);
    ctx.lineTo(x - 小 * 0.62, y + 小 * 0.85);
    ctx.closePath();
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(x, y - 小 * 0.35, 小 * 0.34, Math.PI, 0);
    ctx.stroke();
  };
  const 画盾 = () => {
    ctx.beginPath();
    ctx.moveTo(x, y - 小);
    ctx.lineTo(x + 小 * 0.8, y - 小 * 0.62);
    ctx.lineTo(x + 小 * 0.66, y + 小 * 0.24);
    ctx.lineTo(x, y + 小);
    ctx.lineTo(x - 小 * 0.66, y + 小 * 0.24);
    ctx.lineTo(x - 小 * 0.8, y - 小 * 0.62);
    ctx.closePath();
    ctx.stroke();
  };
  if (类别 === '任务') {
    ctx.beginPath();
    ctx.moveTo(x - 小 * 0.35, y + 小);
    ctx.lineTo(x - 小 * 0.35, y - 小);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(x - 小 * 0.35, y - 小);
    ctx.lineTo(x + 小 * 0.9, y - 小 * 0.35);
    ctx.lineTo(x - 小 * 0.35, y + 小 * 0.28);
    ctx.closePath();
    ctx.fill();
  } else if (类别 === '商店') {
    画袋();
  } else if (类别 === '住宅') {
    ctx.beginPath();
    ctx.moveTo(x - 小 * 0.9, y - 小 * 0.05);
    ctx.lineTo(x, y - 小);
    ctx.lineTo(x + 小 * 0.9, y - 小 * 0.05);
    ctx.stroke();
    ctx.beginPath();
    ctx.rect(x - 小 * 0.62, y - 小 * 0.05, 小 * 1.24, 小 * 0.95);
    ctx.stroke();
  } else if (类别 === '治安') {
    画盾();
  } else if (类别 === '医疗') {
    ctx.beginPath();
    ctx.moveTo(x - 小 * 0.28, y - 小 * 0.9);
    ctx.lineTo(x + 小 * 0.28, y - 小 * 0.9);
    ctx.lineTo(x + 小 * 0.28, y - 小 * 0.28);
    ctx.lineTo(x + 小 * 0.9, y - 小 * 0.28);
    ctx.lineTo(x + 小 * 0.9, y + 小 * 0.28);
    ctx.lineTo(x + 小 * 0.28, y + 小 * 0.28);
    ctx.lineTo(x + 小 * 0.28, y + 小 * 0.9);
    ctx.lineTo(x - 小 * 0.28, y + 小 * 0.9);
    ctx.lineTo(x - 小 * 0.28, y + 小 * 0.28);
    ctx.lineTo(x - 小 * 0.9, y + 小 * 0.28);
    ctx.lineTo(x - 小 * 0.9, y - 小 * 0.28);
    ctx.lineTo(x - 小 * 0.28, y - 小 * 0.28);
    ctx.closePath();
    ctx.fill();
  } else if (类别 === '金融') {
    ctx.beginPath();
    ctx.arc(x, y, 小 * 0.82, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(x, y - 小 * 0.42);
    ctx.lineTo(x, y + 小 * 0.42);
    ctx.stroke();
  } else if (类别 === '娱乐') {
    ctx.beginPath();
    ctx.arc(x - 小 * 0.52, y + 小 * 0.62, 小 * 0.34, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(x - 小 * 0.2, y + 小 * 0.6);
    ctx.lineTo(x - 小 * 0.2, y - 小 * 0.86);
    ctx.lineTo(x + 小 * 0.78, y - 小 * 0.5);
    ctx.stroke();
  } else if (类别 === '文化') {
    ctx.beginPath();
    ctx.moveTo(x - 小 * 0.86, y - 小 * 0.3);
    ctx.lineTo(x - 小 * 0.86, y + 小 * 0.9);
    ctx.moveTo(x + 小 * 0.86, y - 小 * 0.3);
    ctx.lineTo(x + 小 * 0.86, y + 小 * 0.9);
    ctx.moveTo(x - 小, y - 小 * 0.34);
    ctx.lineTo(x + 小, y - 小 * 0.34);
    ctx.moveTo(x - 小 * 0.9, y - 小 * 0.98);
    ctx.lineTo(x, y - 小 * 0.34);
    ctx.lineTo(x + 小 * 0.9, y - 小 * 0.98);
    ctx.stroke();
  } else if (类别 === '办公') {
    ctx.beginPath();
    ctx.rect(x - 小 * 0.9, y - 小 * 0.42, 小 * 1.8, 小 * 1.24);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(x - 小 * 0.34, y - 小 * 0.42);
    ctx.lineTo(x - 小 * 0.34, y - 小 * 0.84);
    ctx.lineTo(x + 小 * 0.34, y - 小 * 0.84);
    ctx.lineTo(x + 小 * 0.34, y - 小 * 0.42);
    ctx.stroke();
  } else if (类别 === '工业') {
    ctx.beginPath();
    ctx.rect(x - 小 * 0.9, y - 小 * 0.72, 小 * 1.8, 小 * 1.62);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(x - 小 * 0.9, y - 小 * 0.06);
    ctx.lineTo(x + 小 * 0.9, y - 小 * 0.06);
    ctx.stroke();
  } else if (类别 === '交通') {
    ctx.beginPath();
    ctx.arc(x, y, 小 * 0.86, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(x, y, 小 * 0.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(x, y - 小 * 0.86);
    ctx.lineTo(x, y - 小 * 0.4);
    ctx.moveTo(x, y + 小 * 0.86);
    ctx.lineTo(x, y + 小 * 0.4);
    ctx.stroke();
  } else if (类别 === '玩法') {
    ctx.beginPath();
    ctx.arc(x, y, 小 * 0.85, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 主色;
    ctx.beginPath();
    ctx.arc(x + 小 * 0.55, y - 小 * 0.55, 小 * 0.5, 0, Math.PI * 2);
    ctx.fill();
  } else if (类别 === '收藏') {
    ctx.beginPath();
    ctx.moveTo(x, y - 小);
    ctx.lineTo(x + 小 * 0.8, y);
    ctx.lineTo(x, y + 小);
    ctx.lineTo(x - 小 * 0.8, y);
    ctx.closePath();
    ctx.fill();
  } else {
    ctx.beginPath();
    ctx.arc(x, y, 小 * 0.72, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawPoliceMark(ctx, x, y, 形状, 半径, 填充, 描边) {
  ctx.beginPath();
  if (形状 === '菱形') {
    ctx.moveTo(x, y - 半径);
    ctx.lineTo(x + 半径, y);
    ctx.lineTo(x, y + 半径);
    ctx.lineTo(x - 半径, y);
    ctx.closePath();
  } else if (形状 === '三角') {
    ctx.moveTo(x, y - 半径);
    ctx.lineTo(x + 半径, y + 半径 * 0.7);
    ctx.lineTo(x - 半径, y + 半径 * 0.7);
    ctx.closePath();
  } else if (形状 === '方点') {
    ctx.rect(x - 半径, y - 半径, 半径 * 2, 半径 * 2);
  } else {
    ctx.arc(x, y, 半径, 0, Math.PI * 2);
  }
  ctx.fillStyle = 填充;
  ctx.fill();
  if (描边) {
    ctx.strokeStyle = 描边;
    ctx.lineWidth = 1.2;
    ctx.stroke();
  }
}

function drawHotZone(ctx, 热区, toX, toY, 每米像素) {
  const 半径 = Number(热区?.半径);
  if (!Number.isFinite(半径) || 半径 <= 0 || !(每米像素 > 0)) return;
  const x = toX(Number(热区.x) || 0);
  const y = toY(Number(热区.z) || 0);
  const 外 = Math.max(3, 半径 * 每米像素);
  ctx.save();
  ctx.beginPath();
  ctx.arc(x, y, 外, 0, Math.PI * 2);
  ctx.strokeStyle = 'rgba(198, 30, 42, .55)';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(x, y, 外 * 0.55, 0, Math.PI * 2);
  ctx.strokeStyle = 'rgba(150, 12, 24, .85)';
  ctx.lineWidth = 2.4;
  ctx.stroke();
  ctx.restore();
}

function drawPolice(ctx, 列表, toX, toY, w, h) {
  for (const 项 of 列表) {
    const x = toX(项.x);
    const y = toY(项.z);
    if (Math.abs(x) > w * 0.5 || Math.abs(y) > h * 0.5) continue;
    const 种类 = 项.种类 || (项.类型 === '拦截点' ? '路障' : '步行');
    const 形状 = 警察标记形状(种类);
    if (形状 === '圆点') {
      ctx.beginPath();
      ctx.fillStyle = 'rgba(20, 10, 14, .85)';
      ctx.arc(x, y, 4.4, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 种类 === '警犬' ? '#ffd166' : 种类 === '警船' ? '#5ad1ff' : '#ff2f45';
      ctx.beginPath();
      ctx.arc(x, y, 2.9, 0, Math.PI * 2);
      ctx.fill();
    } else if (形状 === '三角') {
      drawPoliceMark(ctx, x, y, 形状, 5.2, 种类 === '钉刺' ? '#ffb020' : '#ff2f45', 'rgba(255, 255, 255, .9)');
    } else {
      drawPoliceMark(ctx, x, y, 形状, 4.4, 种类 === '直升机' ? '#5ad1ff' : 种类 === '坦克' || 种类 === '军队' ? '#c0202f' : '#ff2f45', 'rgba(255, 255, 255, .85)');
    }
    if (项.状态 === '射击' || 项.状态 === '追逐') {
      ctx.beginPath();
      ctx.strokeStyle = 项.状态 === '射击' ? 'rgba(255, 80, 80, .95)' : 'rgba(255, 255, 255, .6)';
      ctx.lineWidth = 1.1;
      ctx.arc(x, y, 6.6, 0, Math.PI * 2);
      ctx.stroke();
    }
  }
}

function drawWaypoint(ctx, x, y, r) {
  ctx.save();
  ctx.translate(x, y);
  const pin = (scale, color) => {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(-r * 1.25 * scale, -r * 1.5 * scale, -r * 1.25 * scale, -r * 2.1 * scale);
    ctx.arc(0, -r * 2.1 * scale, r * 1.25 * scale, Math.PI, 0);
    ctx.quadraticCurveTo(r * 1.25 * scale, -r * 1.5 * scale, 0, 0);
    ctx.fill();
  };
  pin(1.25, MAP.halo);
  pin(1, MAP.route);
  ctx.fillStyle = MAP.halo;
  ctx.beginPath();
  ctx.arc(0, -r * 2.1, r * 0.45, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

const overlaps = (boxes, b) => boxes.some((o) => b[0] < o[2] && b[2] > o[0] && b[1] < o[3] && b[3] > o[1]);

const 区域线表 = 区域边界线表();

function 绘制区域(ctx, toX, toY, { 宽, 高, 旋转 = 0, 显示名 = true } = {}) {
  const 内 = (x, y) => Math.abs(x) < 宽 * 0.62 && Math.abs(y) < 高 * 0.62;
  ctx.save();
  ctx.setLineDash([7, 6]);
  ctx.lineWidth = 1.3;
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.5)';
  for (const 区域 of 区域线表) {
    let 可见 = false;
    ctx.beginPath();
    for (const [甲, 乙] of 区域.线) {
      const ax = toX(甲.x), ay = toY(甲.z), bx = toX(乙.x), by = toY(乙.z);
      if (内(ax, ay) || 内(bx, by)) 可见 = true;
      ctx.moveTo(ax, ay);
      ctx.lineTo(bx, by);
    }
    if (可见) ctx.stroke();
  }
  ctx.setLineDash([]);
  if (显示名) {
    for (const 区域 of 区域线表) {
      const x = toX(区域.中心.x);
      const y = toY(区域.中心.z);
      if (!内(x, y)) continue;
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(-旋转);
      ctx.font = `700 11px ${FONT}`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.lineWidth = 3;
      ctx.strokeStyle = 'rgba(12, 22, 26, 0.55)';
      ctx.strokeText(区域.名称.toUpperCase(), 0, 0);
      ctx.fillStyle = 'rgba(255, 255, 255, 0.86)';
      ctx.fillText(区域.名称.toUpperCase(), 0, 0);
      ctx.restore();
    }
  }
  ctx.restore();
}

class 纽约地图系统 {
  constructor({ controllerManager, cameraSystem, allBlocks = [], onTeleport, onToggle }) {
    this.controllerManager = controllerManager;
    this.cameraSystem = cameraSystem;
    this.allBlocks = allBlocks;
    this.onTeleport = onTeleport;
    this.onToggle = onToggle;

    this.miniCanvas = document.getElementById('minimap-canvas');
    this.miniCtx = this.miniCanvas ? this.miniCanvas.getContext('2d') : null;
    this.miniCardEl = document.getElementById('minimap-card');
    this.radarNight = false;
    window.addEventListener('leonida:time', (e) => {
      const night = e.detail === 'twilight' || e.detail === 'midnight';
      if (night === this.radarNight) return;
      this.radarNight = night;
      this.miniCache = null;
      this.miniDrawn = null;
    });
    this.elMiniStreet = document.getElementById('minimap-street-label');
    this.miniStreetText = '';
    this.miniScale = 雷达基础缩放;
    this.miniCache = null; 

    const needle = document.getElementById('map-compass-needle');
    if (needle) needle.setAttribute('transform', `rotate(${-GRID_BEARING} 22 22)`);

    this.modal = document.getElementById('fullmap-modal');
    this.fullCanvas = document.getElementById('fullmap-canvas');
    this.fullCanvasWrap = document.getElementById('fullmap-canvas-wrap');
    this.fullCtx = this.fullCanvas ? this.fullCanvas.getContext('2d') : null;
    this.fullDpr = 1;
    this.fullStatic = null; 
    this.fullStaticKey = '';
    this.elHoverInfo = document.getElementById('fullmap-hover-info');
    this.elPlayerInfo = document.getElementById('fullmap-player-info');
    this.elSearchInput = document.getElementById('fullmap-search');
    this.elPoiTip = document.getElementById('fullmap-poi-tip');
    this.上次悬停兴趣点 = null;

    this.isFullMapOpen = false;
    this.viewCenterX = 0;
    this.viewCenterZ = 0;
    this.viewZoom = 0.22;
    this.isPanning = false;
    this.panPointerId = null;
    this.panStart = { x: 0, y: 0, cx: 0, cz: 0 };
    this.dragMoved = false;

    this.searchHighlight = '';
    this.searchPath = null;
    this.textWidths = new Map();
    this._waypoint = null;
    this._服务端航点 = null;
    this.waypoint = null;
    this.地图筛选 = 当前筛选();
    this.兴趣点缓存 = 地图兴趣点列表();
    this.筛选按钮表 = new Map();
    this.筛选文字表 = new Map();
    this.小地图绘制兴趣点 = 0;
    this.全屏绘制兴趣点 = 0;
    this.初始化筛选();
    this.取消筛选订阅 = 订阅筛选(状态 => {
      this.地图筛选 = 状态;
      this.同步筛选外观();
      this.miniDrawn = null;
      this.renderMinimap();
      if (this.isFullMapOpen) this.renderFullMap();
    });

    if (document.fonts) {
      document.fonts.ready.then(() => {
        this.textWidths.clear();
        this.miniCache = null;
        this.fullStaticKey = '';
      });
    }

    this.initEvents();
  }

  get waypoint() { return this._waypoint; }

  应用服务端航点(航点) {
    const 服务端 = 航点 && typeof 航点.x === 'number' && typeof 航点.z === 'number'
      ? { x: 航点.x, z: 航点.z, name: typeof 航点.name === 'string' ? 航点.name : '' }
      : null;
    const 上次 = this._服务端航点;
    if (上次 && 服务端 && 上次.x === 服务端.x && 上次.z === 服务端.z) return;
    if (!服务端) {
      if (!上次) return;
      const 当前 = this._waypoint;
      if (!当前 || 当前.x !== 上次.x || 当前.z !== 上次.z) { this._服务端航点 = null; return; }
    }
    this._服务端航点 = 服务端;
    this.waypoint = 服务端;
  }

  set waypoint(value) {
    this._waypoint = value && typeof value.x === 'number' && typeof value.z === 'number'
      ? { x: value.x, z: value.z, name: typeof value.name === 'string' ? value.name : '' }
      : null;
    const detail = this._waypoint ? { x: this._waypoint.x, z: this._waypoint.z, name: this._waypoint.name } : null;
    globalThis.__leonidaWaypoint = detail;
    globalThis.dispatchEvent(new CustomEvent('leonida:waypoint', { detail }));
  }

  initEvents() {
    globalThis.addEventListener('leonida:waypoint', (event) => {
      const detail = event.detail;
      const 当前 = this._waypoint;
      if (!detail) {
        if (!当前) return;
        this._waypoint = null;
        globalThis.__leonidaWaypoint = null;
        this.renderFullMap();
        return;
      }
      const x = Number(detail.x);
      const z = Number(detail.z);
      if (!Number.isFinite(x) || !Number.isFinite(z)) return;
      if (当前 && 当前.x === x && 当前.z === z) return;
      this._waypoint = { x, z, name: typeof detail.name === 'string' ? detail.name : '' };
      globalThis.__leonidaWaypoint = this._waypoint;
      this.renderFullMap();
    });
    const closeBtn = document.getElementById('close-fullmap-btn');
    const miniCard = document.getElementById('minimap-card');
    const zoomInBtn = document.getElementById('map-zoom-in');
    const zoomOutBtn = document.getElementById('map-zoom-out');
    const centerPlayerBtn = document.getElementById('map-center-player');
    const fullIslandBtn = document.getElementById('map-view-all');
    const compassPanel = document.getElementById('map-compass');
    this.应用地图提示文案 = () => {
      if (miniCard) miniCard.title = 取文本('地图.打开全图');
      if (closeBtn) closeBtn.title = 取文本('地图.关闭提示', 当前按键占位符());
      if (compassPanel) compassPanel.title = 取文本('地图.指北提示');
      if (zoomInBtn) zoomInBtn.title = 取文本('地图.放大');
      if (zoomOutBtn) zoomOutBtn.title = 取文本('地图.缩小');
      if (centerPlayerBtn) centerPlayerBtn.title = 取文本('地图.回到玩家');
      if (fullIslandBtn) fullIslandBtn.title = 取文本('地图.全城视野');
    };
    this.应用地图提示文案();
    订阅语言变更(() => {
      this.应用地图提示文案();
      this.刷新筛选文案();
    });

    if (miniCard) {
      miniCard.addEventListener('click', () => this.toggleFullMap(true));
      const 退提示 = () => {
        this.miniHoverId = '';
        miniCard.title = 取文本('地图.打开全图');
        globalThis.dispatchEvent(new CustomEvent('leonida:map-poi-hover', { detail: null }));
      };
      miniCard.addEventListener('pointermove', (e) => {
        if (!this.miniCanvas) return;
        const rect = this.miniCanvas.getBoundingClientRect();
        if (!rect.width || !rect.height) return;
        const 命中 = this.兴趣点命中(e.clientX - rect.left, e.clientY - rect.top, rect.width, rect.height, 14, this.miniRotation || 0, this.miniView || null);
        if (!命中) {
          if (this.miniHoverId) 退提示();
          return;
        }
        if (this.miniHoverId === 命中.点.id) return;
        this.miniHoverId = 命中.点.id;
        miniCard.title = `${this.兴趣点名称(命中.点)} · ${this.兴趣点类别名称(命中.点)}`;
        globalThis.dispatchEvent(new CustomEvent('leonida:map-poi-hover', { detail: { id: 命中.点.id, 名称键: 命中.点.名称键, 类别: 命中.点.类别 } }));
      });
      miniCard.addEventListener('pointerleave', () => { if (this.miniHoverId) 退提示(); });
    }
    if (closeBtn) {
      closeBtn.addEventListener('click', () => this.toggleFullMap(false));
    }

    if (zoomInBtn) {
      zoomInBtn.addEventListener('click', () => {
        this.viewZoom = Math.min(MAX_ZOOM, this.viewZoom * 1.45);
        this.renderFullMap();
      });
    }
    if (zoomOutBtn) {
      zoomOutBtn.addEventListener('click', () => {
        this.viewZoom = Math.max(MIN_ZOOM, this.viewZoom / 1.45);
        this.renderFullMap();
      });
    }
    if (centerPlayerBtn) {
      centerPlayerBtn.addEventListener('click', () => {
        const ent = this.controllerManager.getActiveEntity();
        this.viewCenterX = ent.position.x;
        this.viewCenterZ = ent.position.z;
        this.viewZoom = 0.9; 
        this.renderFullMap();
      });
    }
    if (fullIslandBtn) {
      fullIslandBtn.addEventListener('click', () => {
        const b = 岛屿边界;
        const { w, h } = this.fullSize();
        this.viewCenterX = (b.minX + b.maxX) * 0.5;
        this.viewCenterZ = (b.minZ + b.maxZ) * 0.5;
        this.viewZoom = Math.max(MIN_ZOOM, Math.min(w / ((b.maxX - b.minX) * 1.15), h / ((b.maxZ - b.minZ) * 1.06)));
        this.renderFullMap();
      });
    }

    if (this.elSearchInput) {
      this.elSearchInput.addEventListener('input', () => this.search(this.elSearchInput.value));
    }

    window.addEventListener('keydown', (e) => {
      if (e.code === 'Escape' && this.isFullMapOpen) {
        this.toggleFullMap(false);
      } else if (意图.是按下(e, '地图') && !是否在输入框打字(e)) {
        this.toggleFullMap(!this.isFullMapOpen);
      }
    });

    if (this.fullCanvas) {
      this.fullCanvas.style.touchAction = 'none';
      this.fullCanvas.addEventListener('pointerdown', (e) => {
        if (e.button !== 0 || !this.isFullMapOpen || this.panPointerId !== null) return;
        e.preventDefault();
        this.panPointerId = e.pointerId;
        this.fullCanvas.setPointerCapture(e.pointerId);
        this.isPanning = true;
        this.dragMoved = false;
        this.panStart.x = e.clientX;
        this.panStart.y = e.clientY;
        this.panStart.cx = this.viewCenterX;
        this.panStart.cz = this.viewCenterZ;
        if (this.fullCanvasWrap) this.fullCanvasWrap.classList.add('is-panning');
      });

      this.fullCanvas.addEventListener('pointermove', (e) => {
        if (!this.isFullMapOpen || !this.fullCanvas) return;
        if (this.isPanning ? e.pointerId !== this.panPointerId : e.pointerType !== 'mouse') return;
        const rect = this.fullCanvas.getBoundingClientRect();
        const mx = e.clientX - rect.left;
        const my = e.clientY - rect.top;

        if (this.isPanning) {
          e.preventDefault();
          const dx = e.clientX - this.panStart.x;
          const dy = e.clientY - this.panStart.y;
          if (Math.hypot(dx, dy) > 5) this.dragMoved = true;
          this.viewCenterX = this.panStart.cx - dx / this.viewZoom;
          this.viewCenterZ = this.panStart.cz - dy / this.viewZoom;
          this.renderFullMap();
          return;
        }

        if (mx >= 0 && mx <= rect.width && my >= 0 && my <= rect.height) {
          const wPos = this.screenToWorld(mx, my, rect.width, rect.height);
          const coordinates = document.getElementById('map-coordinates');
          if (coordinates) coordinates.textContent = 取文本('坐标.鼠标').replace('{x}', wPos.x.toFixed(1)).replace('{z}', wPos.z.toFixed(1));
          globalThis.dispatchEvent(new CustomEvent('leonida:map-coordinate', { detail: { x: wPos.x, z: wPos.z, source: 'cursor' } }));
          const 悬停 = this.更新兴趣点提示(mx, my, rect.width, rect.height);
          if (this.elHoverInfo) {
            this.elHoverInfo.textContent = 悬停
              ? `${this.兴趣点名称(悬停)} · ${this.兴趣点类别名称(悬停)} · ${取文本('地图.场所提示')}`
              : `${取地点标签(wPos.x, wPos.z)} · ${取文本('地图.悬停传送')}`;
          }
        }
      });

      this.fullCanvas.addEventListener('pointerup', (e) => {
        if (e.pointerId !== this.panPointerId) return;
        const clicked = !this.dragMoved && Math.hypot(e.clientX - this.panStart.x, e.clientY - this.panStart.y) <= 5;
        this.cancelPan();
        if (clicked && this.isFullMapOpen && this.fullCanvas) {
          const rect = this.fullCanvas.getBoundingClientRect();
          const mx = e.clientX - rect.left;
          const my = e.clientY - rect.top;
          if (mx >= 0 && mx <= rect.width && my >= 0 && my <= rect.height) {
            const 命中 = this.兴趣点命中(mx, my, rect.width, rect.height);
            const wPos = 命中 ? { x: 命中.点.x, z: 命中.点.z } : this.clampToManhattan(this.screenToWorld(mx, my, rect.width, rect.height));
            const coordinates = document.getElementById('map-coordinates');
            if (coordinates) coordinates.textContent = 取文本('坐标.点击').replace('{x}', wPos.x.toFixed(1)).replace('{z}', wPos.z.toFixed(1));
            globalThis.dispatchEvent(new CustomEvent('leonida:map-coordinate', { detail: { x: wPos.x, z: wPos.z, source: 'click' } }));
            this.waypoint = {
              x: wPos.x,
              z: wPos.z,
              name: 命中 ? this.兴趣点名称(命中.点) : 取地点标签(wPos.x, wPos.z)
            };
            if (this.onTeleport) {
              this.onTeleport(wPos.x, wPos.z);
            }
            this.renderFullMap();
          }
        }
      });
      for (const type of ['pointercancel', 'lostpointercapture']) {
        this.fullCanvas.addEventListener(type, (e) => {
          if (e.pointerId === this.panPointerId) this.cancelPan();
        });
      }
      window.addEventListener('blur', () => this.cancelPan());
      document.addEventListener('visibilitychange', () => {
        if (document.hidden) this.cancelPan();
      });

      this.fullCanvas.addEventListener('wheel', (e) => {
        e.preventDefault();
        const rect = this.fullCanvas.getBoundingClientRect();
        const mx = e.clientX - rect.left;
        const my = e.clientY - rect.top;
        const before = this.screenToWorld(mx, my, rect.width, rect.height);
        const factor = e.deltaY < 0 ? 1.18 : 1 / 1.18;
        this.viewZoom = Math.max(MIN_ZOOM, Math.min(MAX_ZOOM, this.viewZoom * factor));
        this.viewCenterX = before.x - (mx - rect.width * 0.5) / this.viewZoom;
        this.viewCenterZ = before.z - (my - rect.height * 0.5) / this.viewZoom;
        this.renderFullMap();
      }, { passive: false });
    }
  }

  search(text) {
    const q = String(text || '').trim().toLowerCase();
    this.searchHighlight = q;
    this.searchPath = null;
    if (q.length > 0) {
      const lmMatch = 纽约地标表.find((l) => l.name.toLowerCase().includes(q) || l.short.toLowerCase().includes(q));
      const roads = ROAD_LABELS.filter((l) => l.lower.includes(q) || l.raw.includes(q));
      if (roads.length) {
        this.searchPath = new Path2D();
        const b = { minX: Infinity, maxX: -Infinity, minZ: Infinity, maxZ: -Infinity };
        for (const l of roads) {
          addLine(this.searchPath, l.road.pts);
          b.minX = Math.min(b.minX, l.minX);
          b.maxX = Math.max(b.maxX, l.maxX);
          b.minZ = Math.min(b.minZ, l.minZ);
          b.maxZ = Math.max(b.maxZ, l.maxZ);
        }
        this.searchBounds = b;
      }
      if (lmMatch) {
        this.viewCenterX = lmMatch.x;
        this.viewCenterZ = lmMatch.z;
        this.viewZoom = Math.max(this.viewZoom, 0.9);
      } else if (roads.length) {
        const b = this.searchBounds;
        const { w, h } = this.fullSize();
        this.viewCenterX = (b.minX + b.maxX) * 0.5;
        this.viewCenterZ = (b.minZ + b.maxZ) * 0.5;
        const fit = Math.min(w / ((b.maxX - b.minX) * 1.3 + 1), h / ((b.maxZ - b.minZ) * 1.3 + 1));
        this.viewZoom = Math.max(0.05, Math.min(1.2, fit));
      }
    }
    this.renderFullMap();
  }

  cancelPan() {
    const id = this.panPointerId;
    this.panPointerId = null;
    this.isPanning = false;
    if (this.fullCanvasWrap) this.fullCanvasWrap.classList.remove('is-panning');
    if (id !== null && this.fullCanvas && this.fullCanvas.hasPointerCapture(id)) this.fullCanvas.releasePointerCapture(id);
  }

  toggleFullMap(open) {
    this.isFullMapOpen = Boolean(open);
    if (!this.isFullMapOpen) {
      this.cancelPan();
      if (document.activeElement instanceof HTMLElement && this.modal?.contains(document.activeElement)) document.activeElement.blur();
    }
    if (this.onToggle) this.onToggle(this.isFullMapOpen);
    if (!this.modal) return;
    this.modal.classList.toggle('hidden', !this.isFullMapOpen);
    if (this.isFullMapOpen) {
      for (const pop of document.querySelectorAll('.popover[popover]')) {
        if (typeof pop.hidePopover === 'function' && pop.matches(':popover-open')) pop.hidePopover();
      }
      const ent = this.controllerManager.getActiveEntity();
      this.viewCenterX = ent.position.x;
      this.viewCenterZ = ent.position.z;
      this.resizeFullCanvas();
      this.renderFullMap();
    }
  }

  resizeFullCanvas() {
    if (!this.fullCanvas) return;
    const w = this.fullCanvas.clientWidth || window.innerWidth;
    const h = this.fullCanvas.clientHeight || window.innerHeight;
    const dpr = Math.min(window.devicePixelRatio || 1, 2, Math.sqrt(6e6 / Math.max(1, w * h)));
    this.fullDpr = dpr;
    this.fullCanvas.width = Math.max(1, Math.floor(w * dpr));
    this.fullCanvas.height = Math.max(1, Math.floor(h * dpr));
  }

  fullSize() {
    const dpr = this.fullDpr || 1;
    if (!this.fullCanvas) return { w: 1200, h: 800 };
    return { w: this.fullCanvas.width / dpr, h: this.fullCanvas.height / dpr };
  }

  screenToWorld(sx, sy, width, height) {
    return {
      x: this.viewCenterX + (sx - width * 0.5) / this.viewZoom,
      z: this.viewCenterZ + (sy - height * 0.5) / this.viewZoom
    };
  }

  clampToManhattan(p) {
    return 约束世界坐标({ x: p.x, y: 0, z: p.z });
  }

  textWidth(ctx, text) {
    const key = `${ctx.font}|${ctx.letterSpacing || ''}|${text}`;
    let w = this.textWidths.get(key);
    if (w === undefined) {
      w = ctx.measureText(text).width;
      this.textWidths.set(key, w);
    }
    return w;
  }

  drawWorld(ctx, v, isMinimap) {
    if (isMinimap && 潜水空底()) return;
    const L = mapLayers();
    const s = v.s;
    const px = (n) => n / s; 
    v.world(ctx);
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';

    ctx.fillStyle = MAP.land;
    ctx.fill(L.fillers);
    ctx.fill(L.land);
    ctx.fillStyle = MAP.islands;
    ctx.fill(L.islands);
    if (!isMinimap) {
      ctx.lineWidth = px(1.4);
      ctx.strokeStyle = MAP.landEdge;
      ctx.stroke(L.land);
      ctx.strokeStyle = MAP.islandsEdge;
      ctx.stroke(L.islands);
    }

    ctx.fillStyle = MAP.piers;
    ctx.fill(L.piers);
    ctx.fillStyle = MAP.streets;
    ctx.fill(L.manhattan);
    ctx.strokeStyle = MAP.shore;
    ctx.lineWidth = px(isMinimap ? 1.6 : 2.0);
    ctx.stroke(L.manhattan);

    ctx.fillStyle = MAP.park;
    L.parkLand.each(v, (p) => ctx.fill(p));
    ctx.fillStyle = MAP.block;
    L.blocks.each(v, (p) => ctx.fill(p));
    if (s >= 0.22) {
      ctx.strokeStyle = MAP.blockEdge;
      ctx.lineWidth = px(Math.min(1.2, 0.5 + s));
      L.blocks.each(v, (p) => ctx.stroke(p));
    }
    ctx.fillStyle = MAP.park;
    L.parkBlocks.each(v, (p) => ctx.fill(p));
    if (s >= 0.1) {
      ctx.strokeStyle = MAP.parkEdge;
      ctx.lineWidth = px(1);
      L.parkBlocks.each(v, (p) => ctx.stroke(p));
    }

    if (v.sees(L.cpBounds)) {
      ctx.fillStyle = MAP.lawn;
      ctx.fill(L.cpLawns);
      ctx.strokeStyle = MAP.drive;
      ctx.lineWidth = Math.max(px(1), 7);
      ctx.stroke(L.cpDrives);
      ctx.strokeStyle = MAP.transverse;
      ctx.lineWidth = Math.max(px(1), 10);
      ctx.stroke(L.cpTransverses);
      ctx.fillStyle = MAP.pond;
      ctx.fill(L.cpWater);
      ctx.strokeStyle = MAP.pondEdge;
      ctx.lineWidth = px(1);
      ctx.stroke(L.cpWater);
    }

    if (s >= 0.18) {
      const fp = footprintLayers(this.allBlocks);
      if (fp) {
        for (let i = 0; i < 3; i++) {
          ctx.fillStyle = MAP.buildings[i];
          fp.tones[i].each(v, (p) => ctx.fill(p));
        }
        if (s >= 0.6) {
          ctx.strokeStyle = MAP.buildingEdge;
          ctx.lineWidth = px(0.8);
          for (let i = 0; i < 3; i++) fp.tones[i].each(v, (p) => ctx.stroke(p));
        }
      }
    }

    if (s >= 0.05) {
      ctx.fillStyle = MAP.block;
      ctx.fill(L.landmarks);
      ctx.fillStyle = MAP.landmarkFill;
      ctx.fill(L.landmarks);
      ctx.strokeStyle = MAP.landmarkEdge;
      ctx.lineWidth = px(Math.max(0.9, Math.min(1.6, 1.4 * s)));
      ctx.stroke(L.landmarks);
    }

    if (s < 0.16) {
      ctx.strokeStyle = MAP.mainRoads;
      ctx.lineWidth = px(s < 0.05 ? 0.7 : 1.1);
      L.mainRoads.each(v, (p) => ctx.stroke(p));
    }

    ctx.strokeStyle = MAP.highway;
    ctx.lineWidth = Math.max(px(isMinimap ? 2.4 : 1.6), 14);
    ctx.stroke(L.highways);

    ctx.strokeStyle = MAP.bridge;
    ctx.lineCap = 'butt';
    for (const br of L.bridges) {
      ctx.lineWidth = Math.max(px(2), br.width);
      ctx.stroke(br.path);
    }
    ctx.lineCap = 'round';

    if (this.searchPath && !isMinimap) {
      ctx.strokeStyle = MAP.search;
      ctx.lineWidth = Math.max(px(3), 9);
      ctx.stroke(this.searchPath);
    }
  }

  drawRoadLabels(ctx, v, { fontPx = 10, maxLabels = 400, sameNameGap = 260, placed = [], majorOnly = false } = {}) {
    const s = v.s;
    const q = this.searchHighlight;
    ctx.font = `600 ${fontPx}px ${FONT}`;
    const inset = (fontPx * 2.5) / s;
    const minX = v.minX + inset;
    const maxX = v.maxX - inset;
    const minZ = v.minZ + inset;
    const maxZ = v.maxZ - inset;
    const cands = [];
    for (const l of ROAD_LABELS) {
      if (l.maxX < minX || l.minX > maxX || l.maxZ < minZ || l.minZ > maxZ) continue;
      const hit = q.length > 0 && (l.lower.includes(q) || l.raw.includes(q));
      if (majorOnly && !l.major && !hit) continue;
      const width = this.textWidth(ctx, l.text);
      const need = (width + 14) / s;
      for (const a of l.anchors) {
        if (a.len < need || a.x < minX || a.x > maxX || a.z < minZ || a.z > maxZ) continue;
        const d = Math.hypot(a.x - v.cx, a.z - v.cz) * s;
        cands.push({ l, a, width, hit, score: (hit ? 1e6 : 0) + (l.highway ? 3000 : 0) + (l.major ? 2000 : 0) + Math.min(a.len * s, 400) - d * 0.5 });
      }
    }
    cands.sort((a, b) => b.score - a.score);

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.lineJoin = 'round';
    ctx.lineWidth = 3;
    ctx.strokeStyle = MAP.halo;
    const byName = new Map();
    let n = 0;
    for (const c of cands) {
      if (n >= maxLabels) break;
      const X = v.toX(c.a.x);
      const Y = v.toY(c.a.z);
      const same = byName.get(c.l.text);
      if (same && same.some(([x, y]) => Math.hypot(x - X, y - Y) < sameNameGap)) continue;
      const hw = c.width * 0.5 + 3;
      const hh = fontPx * 0.5 + 2;
      const ca = Math.abs(Math.cos(c.a.ang));
      const sa = Math.abs(Math.sin(c.a.ang));
      const bx = hw * ca + hh * sa;
      const by = hw * sa + hh * ca;
      const box = [X - bx, Y - by, X + bx, Y + by];
      if (overlaps(placed, box)) continue;
      placed.push(box);
      if (same) same.push([X, Y]);
      else byName.set(c.l.text, [[X, Y]]);
      ctx.save();
      ctx.translate(X, Y);
      ctx.rotate(c.a.ang);
      ctx.fillStyle = c.hit ? MAP.search : c.l.highway ? MAP.highway : c.l.major ? MAP.labelMajor : MAP.labelMinor;
      ctx.strokeText(c.l.text, 0, 0);
      ctx.fillText(c.l.text, 0, 0);
      ctx.restore();
      n++;
    }
    ctx.textBaseline = 'alphabetic';
  }

  update() {
    if (this.isFullMapOpen) {
      this.renderFullMap();
    } else {
      this.renderMinimap();
    }
  }

  renderMinimap() {
    if (!this.miniCtx || !this.miniCanvas) return;
    const 可见列表 = this.可见兴趣点();
    this.小地图绘制兴趣点 = 可见列表.length;
    if (this.miniCardEl) this.miniCardEl.dataset.兴趣点 = String(可见列表.length);
    if (!this.miniCanvas.offsetParent || document.body.classList.contains('hud-minimized')) return;
    MAP = this.radarNight ? MAP_NIGHT : MAP_DAY;
    const ctx = this.miniCtx;
    const w = this.miniCanvas.clientWidth;
    const h = this.miniCanvas.clientHeight;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const bw = Math.round(w * dpr);
    const bh = Math.round(h * dpr);
    if (this.miniCanvas.width !== bw || this.miniCanvas.height !== bh) {
      this.miniCanvas.width = bw;
      this.miniCanvas.height = bh;
      this.miniCache = null;
    }

    const ent = this.controllerManager.getActiveEntity();
    const px = ent.position.x;
    const pz = ent.position.z;
    const target = Math.max(雷达最小缩放, 雷达基础缩放 / (1 + Math.max(0, ent.position.y - 雷达缩放基础高度米) / 雷达缩放衰减米));
    this.miniScale += (target - this.miniScale) * 雷达缩放平滑系数;
    const scale = this.miniScale;

    if (this.elMiniStreet) {
      const label = 取地点标签(px, pz);
      if (label !== this.miniStreetText) {
        this.miniStreetText = label;
        this.elMiniStreet.textContent = label;
      }
    }

    const fp = footprintLayers(this.allBlocks);
    const version = fp ? fp.version : 0;
    let c = this.miniCache;
    const look = this.cameraSystem.currentLookAt, eye = this.cameraSystem.currentPos;
    const camAngle = Math.atan2(look.x - eye.x, look.z - eye.z);
    const heading = ent.heading;
    const wp = this.waypoint;
    const 覆盖半径 = Math.hypot(w, h) / 2 + 雷达覆盖余量;
    const 缓存边 = 雷达缓存边(w, h);
    const 已收集 = 已收集收藏集合(globalThis.__leonidaWorld?.收藏列表?.());
    const 收藏签名 = 已收集.size;
    const 空底 = 潜水空底();
    if (!c || c.canvas.width !== Math.ceil(缓存边 * dpr) || c.version !== version || c.空底 !== 空底 || Math.abs(scale / c.s - 1) > 0.12 ||
      Math.abs(px - c.cx) > 缓存边 / (2 * c.s) - 覆盖半径 / scale - 8 / scale ||
      Math.abs(pz - c.cz) > 缓存边 / (2 * c.s) - 覆盖半径 / scale - 8 / scale) {
      this.miniDrawn = null;
      if (!c || c.canvas.width !== Math.ceil(缓存边 * dpr)) {
        c = this.miniCache = { canvas: document.createElement('canvas') };
        c.canvas.width = Math.ceil(缓存边 * dpr);
        c.canvas.height = Math.ceil(缓存边 * dpr);
        c.ctx = c.canvas.getContext('2d');
      }
      c.cx = px;
      c.cz = pz;
      c.s = scale;
      c.version = version;
      c.空底 = 空底;
      c.ctx.setTransform(1, 0, 0, 1, 0, 0);
      c.ctx.fillStyle = MAP.water;
      c.ctx.fillRect(0, 0, c.canvas.width, c.canvas.height);
      const cv = new MapView(px, pz, scale, 缓存边, 缓存边, dpr);
      this.drawWorld(c.ctx, cv, true);
    }

    const d = this.miniDrawn;
    if (d && d.bw === bw && d.bh === bh && d.wp === wp && (!wp || (d.wx === wp.x && d.wz === wp.z)) &&
      d.收藏 === 收藏签名 &&
      Math.abs(px - d.px) * scale < 0.05 && Math.abs(pz - d.pz) * scale < 0.05 && Math.abs(scale / d.scale - 1) < 1e-4 &&
      Math.abs(camAngle - d.camAngle) < 0.002 && Math.abs(heading - d.heading) < 0.002) return;
    this.miniDrawn = { bw, bh, wp, wx: wp && wp.x, wz: wp && wp.z, px, pz, scale, camAngle, heading, 收藏: 收藏签名 };

    const v = new MapView(px, pz, scale, w, h, dpr);
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = MAP.water;
    ctx.fillRect(0, 0, bw, bh);
    const rot = camAngle - Math.PI;
    this.miniRotation = rot;
    this.miniView = { 中心X: px, 中心Z: pz, 缩放: scale };
    if (this.miniCardEl) this.miniCardEl.style.setProperty('--north-angle', `${((rot * 180 / Math.PI) % 360 + 360) % 360}deg`);
    ctx.translate(bw / 2, bh / 2);
    ctx.rotate(rot);
    ctx.translate(-bw / 2, -bh / 2);
    const k = scale / c.s;
    ctx.drawImage(c.canvas, dpr * ((c.cx - 缓存边 / (2 * c.s) - px) * scale + w * 0.5), dpr * ((c.cz - 缓存边 / (2 * c.s) - pz) * scale + h * 0.5),
      dpr * 缓存边 * k, dpr * 缓存边 * k);

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.translate(w / 2, h / 2);
    ctx.rotate(rot);
    const toX = (wx) => v.toX(wx);
    const toY = (wz) => v.toY(wz);

    绘制区域(ctx, toX, toY, { 宽: w, 高: h, 旋转: rot });

    if (wp) {
      const wx = toX(wp.x);
      const wy = toY(wp.z);
      drawRoute(ctx, 0, 0, wx, wy, 3);
      const 缩放 = Math.max(Math.abs(wx) / (w / 2 - 雷达边缘余量), Math.abs(wy) / (h / 2 - 雷达边缘余量), 1);
      drawWaypoint(ctx, wx / 缩放, wy / 缩放, 4.5);
    }

    const 兴趣点 = 可见列表;
    if (兴趣点.length) {
      const 已收集 = 已收集收藏集合(globalThis.__leonidaWorld?.收藏列表?.());
      for (const 点 of 兴趣点) {
        const x = toX(点.x);
        const y = toY(点.z);
        if (Math.abs(x) > w * 0.47 || Math.abs(y) > h * 0.47) continue;
        drawPoiBadge(ctx, x, y, 点.类别, 兴趣点已收集(点, 已收集), 4.2);
      }
    }

    const 热区 = globalThis.__leonidaWorld?.快照?.self?.通缉热区;
    if (热区) drawHotZone(ctx, 热区, toX, toY, v.s);
    const 附近警察 = globalThis.__leonidaWorld?.附近警察?.();
    if (Array.isArray(附近警察) && 附近警察.length) drawPolice(ctx, 附近警察, toX, toY, w, h);

    for (const lm of 纽约地标表) {
      const lx = toX(lm.x);
      const ly = toY(lm.z);
      if (Math.abs(lx) < w * 0.48 && Math.abs(ly) < h * 0.48) {
        ctx.fillStyle = MAP.halo;
        ctx.beginPath();
        ctx.arc(lx, ly, 4.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(lx, ly, 2.8, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    ctx.save();
    ctx.rotate(-heading + Math.PI);
    drawPlayerMarker(ctx, 9);
    ctx.restore();

    ctx.restore();
  }

  初始化筛选() {
    const 列表 = document.getElementById('fullmap-filter-list');
    const 计数 = 类别兴趣点计数();
    if (列表) {
      列表.replaceChildren(...地图类别定义.map(类别 => {
        const 按钮 = document.createElement('button');
        按钮.type = 'button';
        按钮.className = 'fullmap-filter';
        按钮.dataset.筛选类别 = 类别.编号;
        const 图标 = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
        图标.setAttribute('class', 'icon');
        图标.setAttribute('aria-hidden', 'true');
        const 引用 = document.createElementNS('http://www.w3.org/2000/svg', 'use');
        引用.setAttribute('href', `#${类别.图标}`);
        图标.appendChild(引用);
        const 文字 = document.createElement('span');
        文字.className = 'filter-label';
        const 数量 = document.createElement('span');
        数量.className = 'filter-count';
        按钮.append(图标, 文字, 数量);
        按钮.addEventListener('click', () => this.切换类别(类别.编号));
        this.筛选按钮表.set(类别.编号, 按钮);
        this.筛选文字表.set(类别.编号, { 文字, 数量, 计数: 计数[类别.编号] || 0 });
        return 按钮;
      }));
    }
    this.建立图例();
    const 全部 = document.getElementById('fullmap-filter-all');
    if (全部) 全部.addEventListener('click', () => this.应用筛选状态(设置全部筛选(true)));
    const 清空 = document.getElementById('fullmap-filter-none');
    if (清空) 清空.addEventListener('click', () => this.应用筛选状态(设置全部筛选(false)));
    this.同步筛选外观();
  }

  建立图例() {
    const 图例 = document.querySelector('.fullmap-legend');
    if (!图例) return;
    this.图例文字表 = this.图例文字表 || new Map();
    for (const 类别 of 地图类别定义) {
      if (图例.querySelector(`[data-图例类别="${类别.编号}"]`)) continue;
      const 项 = document.createElement('span');
      项.className = 'legend-item';
      项.dataset.图例类别 = 类别.编号;
      const 色块 = document.createElement('span');
      色块.className = 'legend-swatch';
      色块.style.background = 类别.颜色;
      const 文字 = document.createElement('span');
      项.append(色块, 文字);
      图例.appendChild(项);
      this.图例文字表.set(类别.编号, 文字);
    }
  }

  切换类别(类别) {
    this.应用筛选状态(切换筛选(this.地图筛选, 类别));
  }

  应用筛选状态(状态, 持久化 = true) {
    应用筛选(状态, 持久化);
  }

  同步筛选外观() {
    for (const 类别 of 地图类别定义) {
      const 开启 = this.地图筛选[类别.编号] === true;
      const 按钮 = this.筛选按钮表.get(类别.编号);
      if (按钮) 按钮.setAttribute('aria-pressed', String(开启));
      for (const 图例 of document.querySelectorAll(`[data-图例类别="${类别.编号}"]`)) 图例.dataset.关闭 = String(!开启);
    }
    this.刷新筛选文案();
    this.elPoiTip?.classList.add('hidden');
    this.上次悬停兴趣点 = null;
    this.miniDrawn = null;
  }

  刷新筛选文案() {
    for (const [编号, 记录] of this.筛选文字表) {
      const 类别 = 地图类别定义.find(项 => 项.编号 === 编号);
      if (!类别) continue;
      const 名称 = 取文本(类别.标题键);
      记录.文字.textContent = 名称;
      记录.数量.textContent = 取文本('地图.数量').replace('{n}', String(记录.计数));
      const 图例文字 = this.图例文字表?.get(编号);
      if (图例文字) 图例文字.textContent = 名称;
      const 按钮 = this.筛选按钮表.get(编号);
      if (按钮) 按钮.setAttribute('aria-label', 取文本(this.地图筛选[编号] ? '地图.筛选开启' : '地图.筛选关闭').replace('{n}', 名称));
    }
    const 提示 = document.querySelector('.fullmap-filter-hint');
    if (提示) 提示.textContent = 取文本('地图.筛选说明');
  }

  可见兴趣点() {
    return 可见兴趣点列表(this.地图筛选);
  }

  兴趣点屏幕位置(点, 宽, 高, 旋转 = 0, 视图参数 = null) {
    const 中心X = 视图参数?.中心X ?? this.viewCenterX;
    const 中心Z = 视图参数?.中心Z ?? this.viewCenterZ;
    const 缩放 = 视图参数?.缩放 ?? this.viewZoom;
    const dx = (点.x - 中心X) * 缩放;
    const dz = (点.z - 中心Z) * 缩放;
    if (!旋转) return { x: 宽 / 2 + dx, y: 高 / 2 + dz };
    const 余弦 = Math.cos(旋转);
    const 正弦 = Math.sin(旋转);
    return { x: 宽 / 2 + dx * 余弦 - dz * 正弦, y: 高 / 2 + dx * 正弦 + dz * 余弦 };
  }

  兴趣点命中(mx, my, 宽, 高, 半径 = 12, 旋转 = 0, 视图参数 = null) {
    let 最近 = null;
    let 最近距离 = 半径;
    for (const 点 of this.可见兴趣点()) {
      const 屏幕 = this.兴趣点屏幕位置(点, 宽, 高, 旋转, 视图参数);
      const 距离 = Math.hypot(屏幕.x - mx, 屏幕.y - my);
      if (距离 <= 最近距离) {
        最近 = { 点, x: 屏幕.x, y: 屏幕.y };
        最近距离 = 距离;
      }
    }
    return 最近;
  }

  兴趣点名称(点) {
    return 取文本或(点?.名称键 ?? '', 点?.id ?? '');
  }

  兴趣点类别名称(点) {
    const 类别 = 类别定义(点?.类别);
    return 类别 ? 取文本(类别.标题键) : String(点?.类别 ?? '');
  }

  更新兴趣点提示(mx, my, 宽, 高) {
    const 提示 = this.elPoiTip;
    if (!提示) return null;
    const 命中 = this.兴趣点命中(mx, my, 宽, 高);
    const 点 = 命中?.点 ?? null;
    if (!点) {
      提示.classList.add('hidden');
      this.上次悬停兴趣点 = null;
      return null;
    }
    if (this.上次悬停兴趣点 !== 点.id) {
      this.上次悬停兴趣点 = 点.id;
      const 名称 = document.createElement('strong');
      名称.textContent = this.兴趣点名称(点);
      const 类型 = document.createElement('span');
      类型.textContent = this.兴趣点类别名称(点);
      const 动作 = document.createElement('span');
      动作.textContent = 取文本('地图.场所提示');
      提示.replaceChildren(名称, 类型, 动作);
    }
    提示.classList.remove('hidden');
    提示.style.left = `${命中.x}px`;
    提示.style.top = `${命中.y}px`;
    提示.dataset.兴趣点 = 点.id;
    return 点;
  }

  绘制兴趣点(ctx, v) {
    const 列表 = this.可见兴趣点();
    this.全屏绘制兴趣点 = 列表.length;
    if (this.fullCanvas) this.fullCanvas.dataset.兴趣点 = String(列表.length);
    if (!列表.length) return;
    const 已收集 = 已收集收藏集合(globalThis.__leonidaWorld?.收藏列表?.());
    const { w, h } = v;
    for (const 点 of 列表) {
      const x = v.toX(点.x);
      const y = v.toY(点.z);
      if (Math.abs(x) > w * 0.5 - 4 || Math.abs(y) > h * 0.5 - 4) continue;
      drawPoiBadge(ctx, x, y, 点.类别, 兴趣点已收集(点, 已收集));
    }
  }

  绘制底图到(ctx, { 中心X, 中心Z, 缩放, 宽, 高, 缓存 = null, 标签 = true, 像素比 = 1 } = {}) {
    if (!ctx || !(宽 > 0) || !(高 > 0) || !(缩放 > 0)) return false;
    MAP = MAP_ATLAS;
    const v = new MapView(Number(中心X) || 0, Number(中心Z) || 0, 缩放, 宽, 高, 1);
    const fp = footprintLayers(this.allBlocks);
    const 键 = `${v.cx.toFixed(2)}|${v.cz.toFixed(2)}|${v.s.toFixed(4)}|${宽}x${高}|${标签 ? 1 : 0}|${fp ? fp.version : 0}`;
    if (缓存) {
      if (!缓存.canvas || 缓存.键 !== 键) {
        const 画布 = 缓存.canvas || document.createElement('canvas');
        if (画布.width !== Math.round(宽) || 画布.height !== Math.round(高)) {
          画布.width = Math.max(1, Math.round(宽));
          画布.height = Math.max(1, Math.round(高));
        }
        const 上下文 = 画布.getContext('2d');
        if (!上下文) return false;
        上下文.setTransform(1, 0, 0, 1, 0, 0);
        上下文.fillStyle = MAP.water;
        上下文.fillRect(0, 0, 画布.width, 画布.height);
        this.drawWorld(上下文, v, false);
        if (标签) {
          v.screen(上下文);
          绘制区域(上下文, wx => v.toX(wx), wz => v.toY(wz), { 宽, 高 });
          if (缩放 >= 0.12) this.drawRoadLabels(上下文, v, { fontPx: 10, maxLabels: 60, sameNameGap: 240, majorOnly: 缩放 < 0.4 });
        }
        缓存.canvas = 画布;
        缓存.键 = 键;
      }
      ctx.save();
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.drawImage(缓存.canvas, 0, 0, Math.round(宽 * 像素比), Math.round(高 * 像素比));
      ctx.restore();
      return true;
    }
    const 直连 = new MapView(Number(中心X) || 0, Number(中心Z) || 0, 缩放, 宽, 高, 像素比);
    直连.world(ctx);
    ctx.fillStyle = MAP.water;
    ctx.fillRect(v.minX, v.minZ, 宽 / 缩放, 高 / 缩放);
    this.drawWorld(ctx, 直连, false);
    return true;
  }

  预热(边长 = 384) {
    if (this.预热完成) return false;
    const 尺寸 = Math.max(64, Math.floor(Number(边长) || 384));
    const 画布 = document.createElement('canvas');
    画布.width = 尺寸;
    画布.height = 尺寸;
    const 上下文 = 画布.getContext('2d');
    if (!上下文) return false;
    try {
      this.drawWorld(上下文, new MapView(0, 0, 1, 尺寸, 尺寸, 1), true);
      this.预热完成 = true;
      return true;
    } catch {
      return false;
    }
  }

  renderFullMap() {
    if (!this.fullCtx || !this.fullCanvas || !this.isFullMapOpen) return;
    MAP = MAP_ATLAS;
    const ctx = this.fullCtx;
    const dpr = this.fullDpr || 1;
    const { w, h } = this.fullSize();
    const v = new MapView(this.viewCenterX, this.viewCenterZ, this.viewZoom, w, h, dpr);

    const ent = this.controllerManager.getActiveEntity();
    if (this.elPlayerInfo) {
      const 角色名 = globalThis.__leonidaSelfCharacter === 'jason' ? 'JASON' : 'LUCIA';
      const text = `${角色名} · $${Number(globalThis.__leonidaSelfCash ?? 0).toLocaleString('en-US')} · ${取地点标签(ent.position.x, ent.position.z)}`;
      if (text !== this.playerInfoText) {
        this.playerInfoText = text;
        this.elPlayerInfo.textContent = text;
      }
    }

    const fp = footprintLayers(this.allBlocks);
    const key = `${v.cx}|${v.cz}|${v.s}|${this.fullCanvas.width}|${this.fullCanvas.height}|${this.searchHighlight}|${fp ? fp.version : 0}`;
    if (!this.fullStatic) this.fullStatic = document.createElement('canvas');
    if (key !== this.fullStaticKey) {
      this.fullStaticKey = key;
      const sc = this.fullStatic;
      if (sc.width !== this.fullCanvas.width || sc.height !== this.fullCanvas.height) {
        sc.width = this.fullCanvas.width;
        sc.height = this.fullCanvas.height;
      }
      this.renderFullMapStatic(sc.getContext('2d'), v);
    }

    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.drawImage(this.fullStatic, 0, 0);
    v.screen(ctx);
    const toX = (wx) => v.toX(wx);
    const toY = (wz) => v.toY(wz);

    绘制区域(ctx, toX, toY, { 宽: w, 高: h });

    this.绘制兴趣点(ctx, v);

    if (this.waypoint) {
      const wx = toX(this.waypoint.x);
      const wy = toY(this.waypoint.z);
      drawRoute(ctx, toX(ent.position.x), toY(ent.position.z), wx, wy, 4);
      drawWaypoint(ctx, wx, wy, 7);
    }

    const px = toX(ent.position.x);
    const py = toY(ent.position.z);

    ctx.save();
    ctx.translate(px, py);
    const pulse = (performance.now() % 1800) / 1800;
    ctx.fillStyle = `rgba(255, 255, 255, ${0.24 * (1 - pulse)})`;
    ctx.beginPath();
    ctx.arc(0, 0, 10 + pulse * 20, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255, 255, 255, 0.12)';
    ctx.beginPath();
    ctx.arc(0, 0, 13, 0, Math.PI * 2);
    ctx.fill();
    ctx.rotate(-ent.heading + Math.PI);
    drawPlayerMarker(ctx, 10);
    ctx.restore();

    ctx.restore();
  }

  renderFullMapStatic(ctx, v) {
    const { w, h, s } = v;
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = MAP.water;
    ctx.fillRect(0, 0, ctx.canvas.width, ctx.canvas.height);

    this.drawWorld(ctx, v, false);

    v.screen(ctx);
    const toX = (wx) => v.toX(wx);
    const toY = (wz) => v.toY(wz);

    ctx.font = `700 11px ${FONT}`;
    const placed = [];
    const pins = [];
    for (const lm of 纽约地标表) {
      const lx = toX(lm.x);
      const ly = toY(lm.z);
      if (Math.abs(lx) > w * 0.48 || Math.abs(ly) > h * 0.48) continue;
      const labelW = this.textWidth(ctx, lm.short) + 6;
      const box = [lx + 6, ly - 8, lx + 8 + labelW, ly + 7];
      const showLabel = !overlaps(placed, box);
      placed.push([lx - 6, ly - 6, lx + 6, ly + 6]);
      if (showLabel) placed.push(box);
      pins.push({ lm, lx, ly, showLabel });
    }

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const tracking = 'letterSpacing' in ctx;
    for (const [label, x, z, kind] of AREA_LABELS) {
      if (kind === 0 && s > 0.07) continue;
      if (kind === 2 && (s < 0.035 || s > 1.2)) continue;
      const dx = toX(x);
      const dy = toY(z);
      if (Math.abs(dx) > w * 0.47 || Math.abs(dy) > h * 0.47) continue;
      if (kind === 0) {
        ctx.font = `700 15px ${FONT}`;
        ctx.fillStyle = 'rgba(168, 178, 192, 0.5)';
        if (tracking) ctx.letterSpacing = '3px';
      } else if (kind === 1) {
        ctx.font = `italic 500 12px ${FONT}`;
        ctx.fillStyle = 'rgba(112, 168, 214, 0.55)';
        if (tracking) ctx.letterSpacing = '1.5px';
      } else {
        ctx.font = `700 10.5px ${FONT}`;
        ctx.fillStyle = 'rgba(168, 178, 192, 0.46)';
        if (tracking) ctx.letterSpacing = '1.8px';
      }
      const half = this.textWidth(ctx, label) * 0.5 + 4;
      const box = [dx - half, dy - 8, dx + half, dy + 8];
      if (overlaps(placed, box)) continue;
      placed.push(box);
      ctx.fillText(label, dx, dy);
    }
    if (tracking) ctx.letterSpacing = '0px';
    ctx.textBaseline = 'alphabetic';

    const fontPx = Math.max(9, Math.min(12, Math.round(9.5 * Math.sqrt(Math.max(s, 0.4)))));
    this.drawRoadLabels(ctx, v, { fontPx, maxLabels: 420, sameNameGap: 300, placed, majorOnly: s < 0.3 });

    ctx.font = `700 11px ${FONT}`;
    ctx.textAlign = 'left';
    for (const { lm, lx, ly, showLabel } of pins) {
      ctx.fillStyle = MAP.halo;
      ctx.beginPath();
      ctx.arc(lx, ly, 6.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(lx, ly, 4.2, 0, Math.PI * 2);
      ctx.fill();
      if (showLabel) {
        ctx.lineWidth = 3;
        ctx.strokeStyle = MAP.halo;
        ctx.strokeText(lm.short, lx + 9, ly + 4);
        ctx.fillStyle = '#ffffff';
        ctx.fillText(lm.short, lx + 9, ly + 4);
      }
    }

    this.drawScaleBar(ctx, v);
    ctx.restore();
  }

  drawScaleBar(ctx, v) {
    const target = 120 / v.s; 
    const pow = Math.pow(10, Math.floor(Math.log10(target)));
    const step = [1, 2, 5, 10].map((m) => m * pow).filter((m) => m <= target).pop() || pow;
    const len = step * v.s;
    const x0 = -v.w * 0.5 + 24;
    const y0 = v.h * 0.5 - 26;
    const label = step >= 1000 ? `${step / 1000} km` : `${step} m`;
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x0, y0 - 6);
    ctx.lineTo(x0, y0);
    ctx.lineTo(x0 + len, y0);
    ctx.lineTo(x0 + len, y0 - 6);
    ctx.strokeStyle = MAP.halo;
    ctx.lineWidth = 5;
    ctx.stroke();
    ctx.strokeStyle = 'rgba(236, 239, 244, 0.92)';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.font = `650 11px ${FONT}`;
    ctx.textAlign = 'left';
    ctx.lineWidth = 3;
    ctx.strokeStyle = MAP.halo;
    ctx.strokeText(label, x0 + len + 8, y0 + 3);
    ctx.fillStyle = 'rgba(236, 239, 244, 0.95)';
    ctx.fillText(label, x0 + len + 8, y0 + 3);
  }
}

export { 纽约地图系统 };
