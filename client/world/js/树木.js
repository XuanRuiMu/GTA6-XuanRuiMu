import * as THREE from 'three/webgpu';
import { 处理叶簇图集像素, 树冠基色合规 } from '../../../shared/domain/树冠图谱.js';
import {
  植被品种表,
  植被品种序,
  取个体形态,
  位置种子,
  取LOD预算,
  取叶片色
} from '../../../shared/domain/植被图谱.js';
import { 创建树木材质, 设置树木风摆 } from './TSL材质.js';
import { 天气参数表 } from '../../../shared/domain/天气.js';
import { 多边形与盒相交 } from './建筑碰撞.js';
import { 桑葚32随机 } from './随机.js';


const V3 = THREE.Vector3;


const lerp = (a, b, t) => a + (b - a) * t;
const smooth = (e0, e1, x) => {
  const t = Math.min(1, Math.max(0, (x - e0) / (e1 - e0)));
  return t * t * (3 - 2 * t);
};

const ATLAS_SIZE = 1024;
const 叶簇图集格数 = 2;
const TILE = ATLAS_SIZE / 2;
const GUTTER = 8; 
const TILE_FAR = 3;
const tileOrigin = (k) => [(k % 2) * TILE, (k >> 1) * TILE];

function buildSprays(rng) {
  const R = (a, b) => a + (b - a) * rng();

  const twig = (x, y, a, len, curl, segs = 12) => {
    const pts = [[x, y]];
    let ang = a;
    for (let i = 1; i <= segs; i++) {
      ang += curl / segs + R(-0.035, 0.035);
      const p = pts[i - 1];
      pts.push([p[0] + Math.sin(ang) * len / segs, p[1] + Math.cos(ang) * len / segs]);
    }
    return pts;
  };
  const at = (pts, t) => {
    const f = Math.min(pts.length - 1.001, t * (pts.length - 1));
    const i = Math.floor(f);
    const k = f - i;
    const a = pts[i];
    const b = pts[i + 1];
    return { p: [lerp(a[0], b[0], k), lerp(a[1], b[1], k)], a: Math.atan2(b[0] - a[0], b[1] - a[1]) };
  };

  const sprays = [];

  {
    const prims = [];
    const n = 5;
    for (let i = 0; i < n; i++) {
      const f = (i + 0.5) / n - 0.5;
      const pts = twig(f * 0.08, 0, f * 1.55 + R(-0.1, 0.1), R(0.62, 0.8) * (1 - Math.abs(f) * 0.32), f * 0.6);
      prims.push({ type: 'twig', pts, w0: 0.016, w1: 0.006 });
      let side = rng() < 0.5 ? 1 : -1;
      for (let t = R(0.18, 0.26); t < 0.97; t += R(0.15, 0.19)) {
        const { p, a } = at(pts, t);
        side = -side;
        const la = a + side * R(0.55, 1.05);
        const len = R(0.17, 0.23) * (1 - t * 0.25);
        const stalk = len * 0.32;
        const q = [p[0] + Math.sin(la) * stalk, p[1] + Math.cos(la) * stalk];
        prims.push({ type: 'stalk', a: p, b: q, w: 0.006 });
        prims.push({ type: 'palmate', p: q, a: la + R(-0.25, 0.25), len, t });
      }
      const tip = at(pts, 1);
      prims.push({ type: 'palmate', p: tip.p, a: tip.a + R(-0.2, 0.2), len: R(0.15, 0.19), t: 1 });
    }
    sprays.push(prims);
  }

  {
    const prims = [];
    const n = 3;
    for (let i = 0; i < n; i++) {
      const f = (i + 0.5) / n - 0.5;
      const pts = twig(0, 0, f * 1.3 + R(-0.1, 0.1), R(0.5, 0.62), f * 0.5);
      prims.push({ type: 'twig', pts, w0: 0.012, w1: 0.005 });
      let side = rng() < 0.5 ? 1 : -1;
      for (let t = R(0.12, 0.2); t <= 1.0; t += R(0.2, 0.26)) {
        const { p, a } = at(pts, Math.min(t, 1));
        side = -side;
        const fa = a + side * R(0.35, 0.8);
        const flen = R(0.26, 0.36);
        const rachis = twig(p[0], p[1], fa, flen, side * R(-0.3, 0.1), 8);
        prims.push({ type: 'stalk', pts: rachis, w: 0.004 });
        for (let s = 0.12; s < 0.98; s += 0.07) {
          const r = at(rachis, s);
          for (const sd of [-1, 1]) {
            prims.push({ type: 'oval', p: r.p, a: r.a + sd * R(1.0, 1.35), len: R(0.032, 0.042), wid: 0.38, t: Math.min(1, t + s * 0.3) });
          }
        }
        const end = at(rachis, 1);
        prims.push({ type: 'oval', p: end.p, a: end.a, len: 0.036, wid: 0.38, t: 1 });
      }
    }
    sprays.push(prims);
  }

  {
    const prims = [];
    const n = 5;
    for (let i = 0; i < n; i++) {
      const f = (i + 0.5) / n - 0.5;
      const pts = twig(f * 0.06, 0, f * 1.6 + R(-0.1, 0.1), R(0.5, 0.66) * (1 - Math.abs(f) * 0.25), f * 0.9, 14);
      prims.push({ type: 'twig', pts, w0: 0.012, w1: 0.004 });
      let side = rng() < 0.5 ? 1 : -1;
      for (let t = R(0.1, 0.16); t < 0.97; t += R(0.085, 0.11)) {
        const { p, a } = at(pts, t);
        side = -side;
        prims.push({ type: 'oval', p, a: a + side * R(0.6, 1.0), len: R(0.1, 0.13) * (1 - t * 0.2), wid: 0.5, skew: side * 0.12, t });
      }
      const tip = at(pts, 1);
      prims.push({ type: 'oval', p: tip.p, a: tip.a, len: 0.09, wid: 0.48, t: 1 });
    }
    sprays.push(prims);
  }

  {
    const prims = [];
    const lobes = Array.from({ length: 7 }, () => ({ a: R(0, Math.PI * 2), r: R(0.75, 1.0), w: R(0.5, 0.9) }));
    const edge = (ang) => 1.25 * lobes.reduce((m, l) => Math.max(m, l.r * Math.cos(Math.min(Math.PI / 2, Math.abs(((ang - l.a + Math.PI * 3) % (Math.PI * 2)) - Math.PI) / l.w))), 0.6);
    for (let k = 0; k < 520; k++) {
      const ang = R(0, Math.PI * 2);
      const rr = Math.sqrt(rng()) * edge(ang);
      const p = [Math.cos(ang) * rr, 1.3 + Math.sin(ang) * rr];
      prims.push({ type: 'oval', p, a: R(-Math.PI, Math.PI), len: R(0.16, 0.22), wid: 0.55, t: Math.min(1, Math.max(0, (p[1] - 0.2) / 2.2)) });
    }
    sprays.push(prims);
  }
  return sprays;
}

function sprayBounds(prims) {
  let minX = Infinity;
  let maxX = -Infinity;
  let minY = Infinity;
  let maxY = -Infinity;
  const add = (x, y, r = 0) => {
    minX = Math.min(minX, x - r);
    maxX = Math.max(maxX, x + r);
    minY = Math.min(minY, y - r);
    maxY = Math.max(maxY, y + r);
  };
  for (const q of prims) {
    if (q.type === 'twig' || (q.type === 'stalk' && q.pts)) for (const p of q.pts) add(p[0], p[1]);
    else if (q.type === 'stalk') {
      add(q.a[0], q.a[1]);
      add(q.b[0], q.b[1]);
    } else {
      add(q.p[0] + Math.sin(q.a) * q.len * 0.5, q.p[1] + Math.cos(q.a) * q.len * 0.5, q.len * 0.62);
    }
  }
  return { minX, maxX, minY, maxY };
}

function 绘制叶簇图集像素() {
  const ctx2d = () => {
    const c = document.createElement('canvas');
    c.width = c.height = ATLAS_SIZE;
    return c.getContext('2d', { willReadFrequently: true });
  };
  const col = ctx2d(); 
  const cov = ctx2d(); 
  col.fillStyle = 'rgb(64, 88, 44)';
  col.fillRect(0, 0, ATLAS_SIZE, ATLAS_SIZE);
  for (const c of [col, cov]) {
    c.lineCap = 'round';
    c.lineJoin = 'round';
  }
  const rng = 桑葚32随机(20261015);
  const R = (a, b) => a + (b - a) * rng();
  const sprays = buildSprays(rng);
  const tileMeters = [];

  sprays.forEach((prims, k) => {
    const b = sprayBounds(prims);
    const [ox, oy] = tileOrigin(k);
    const room = TILE - 2 * GUTTER;
    let s;
    let cx;
    let by;
    if (k === TILE_FAR) {
      s = room / Math.max(b.maxX - b.minX, b.maxY - b.minY);
      cx = ox + TILE / 2 - ((b.minX + b.maxX) / 2) * s;
      by = oy + TILE / 2 + ((b.minY + b.maxY) / 2) * s;
    } else {
      s = Math.min((room / 2) / Math.max(-b.minX, b.maxX), room / Math.max(b.maxY, 0.01));
      cx = ox + TILE / 2;
      by = oy + TILE - GUTTER;
    }
    tileMeters[k] = room / s;
    const X = (p) => cx + p[0] * s;
    const Y = (p) => by - p[1] * s;
    const frame = (P, a, L, W) => {
      const d = [Math.sin(a), -Math.cos(a)];
      const x0 = X(P);
      const y0 = Y(P);
      return (u, v) => [x0 + d[0] * u * L * s - d[1] * v * W * s, y0 + d[1] * u * L * s + d[0] * v * W * s];
    };
    const ovalPath = (c, f, skew = 0) => {
      c.moveTo(...f(0, 0));
      c.bezierCurveTo(...f(0.05, 0.6 + skew), ...f(0.6, 0.62), ...f(1, 0));
      c.bezierCurveTo(...f(0.6, -0.62), ...f(0.05, -0.6 + skew), ...f(0, 0));
    };
    const halfPath = (c, f, skew = 0) => {
      c.moveTo(...f(0, 0));
      c.bezierCurveTo(...f(0.05, 0.6 + skew), ...f(0.6, 0.62), ...f(1, 0));
      c.closePath();
    };
    const fill = (path, rgb) => {
      for (const [c, style] of [[col, rgb], [cov, '#fff']]) {
        c.beginPath();
        path(c);
        c.fillStyle = style;
        c.fill();
      }
    };
    const stroke = (pts, w0, w1, rgb) => {
      for (let i = 0; i < pts.length - 1; i++) {
        const w = Math.max(0.8, lerp(w0, w1, i / (pts.length - 1)) * s);
        for (const [c, style] of [[col, rgb], [cov, '#fff']]) {
          c.beginPath();
          c.moveTo(X(pts[i]), Y(pts[i]));
          c.lineTo(X(pts[i + 1]), Y(pts[i + 1]));
          c.lineWidth = w;
          c.strokeStyle = style;
          c.stroke();
        }
      }
    };
    const leafRGB = (t) => {
      const 亮 = 0.82 + 0.3 * t;
      const 夹 = (v) => Math.max(0, Math.min(255, Math.round(v)));
      return [夹((44 + R(-7, 7)) * 亮), 夹((106 + R(-11, 11)) * 亮), 夹((36 + R(-6, 6)) * 亮)];
    };
    const rgb = (r, g, bl = 0) => `rgb(${r}, ${g}, ${bl})`;

    for (const q of prims) {
      if (q.type === 'twig') stroke(q.pts, q.w0, q.w1, rgb(110, 128, 255));
      else if (q.type === 'stalk') stroke(q.pts || [q.a, q.b], q.w, q.w * 0.7, rgb(120, 128, 150));
      else if (q.type === 'oval') {
        const [r, g, bl] = leafRGB(q.t);
        const f = frame(q.p, q.a, q.len, q.len * q.wid);
        fill((c) => ovalPath(c, f, q.skew || 0), rgb(r, g, bl));
        if (q.len * s > 9) {
          col.beginPath();
          halfPath(col, f, q.skew || 0);
          col.fillStyle = rgb(Math.round(r * 0.84), g, bl);
          col.fill();
        }
      } else if (q.type === 'palmate') {
        const [r, g, bl] = leafRGB(q.t);
        const L = q.len;
        const cP = [q.p[0] + Math.sin(q.a) * L * 0.22, q.p[1] + Math.cos(q.a) * L * 0.22];
        const lobes = [[0, 0.78, 0.36], [0.85, 0.62, 0.34], [-0.85, 0.62, 0.34], [1.65, 0.34, 0.36], [-1.65, 0.34, 0.36]];
        lobes.forEach(([da, ll, ww], li) => {
          const f = frame(cP, q.a + da + R(-0.08, 0.08), L * ll, L * ll * ww);
          const shade = li === 0 ? 1 : (da > 0 ? 0.88 : 0.95);
          fill((c) => ovalPath(c, f), rgb(Math.round(r * shade), g, Math.round(bl * shade)));
        });
        fill((c) => c.arc(X(cP), Y(cP), L * 0.24 * s, 0, Math.PI * 2), rgb(Math.round(r * 0.96), g, bl));
      }
    }
  });

  const data = col.getImageData(0, 0, ATLAS_SIZE, ATLAS_SIZE).data;
  const mask = cov.getImageData(0, 0, ATLAS_SIZE, ATLAS_SIZE).data;
  const 像素 = new Uint8Array(ATLAS_SIZE * ATLAS_SIZE * 4);
  for (let i = 0; i < 像素.length; i += 4) {
    像素[i] = data[i];
    像素[i + 1] = data[i + 1];
    像素[i + 2] = data[i + 2];
    像素[i + 3] = mask[i + 3];
  }
  return { 像素, 瓦片米: tileMeters };
}

function 就地处理叶簇图集像素(绘制) {
  const 处理 = 处理叶簇图集像素(绘制.像素, ATLAS_SIZE, 2);
  return { ...处理, 瓦片米: 绘制.瓦片米 };
}

function 创建叶簇图集(预计算 = null) {
  const 图集 = 预计算 ?? 就地处理叶簇图集像素(绘制叶簇图集像素());
  if (图集.暖色告警) {
    console.error('[树冠图谱] 透明区域仍偏暖色，远景 mip 会糊成暖白团', 图集.空均色.join(','));
  }
  if (图集.空格子 && 图集.空格子.length) {
    console.error('[树冠图谱] 有格子几乎没有不透明像素，卡片会采到空贴图', 图集.空格子.join(','), '四格覆盖率', 图集.覆盖率.join('/'));
  }
  const level0 = 图集.像素;
  const tex = new THREE.DataTexture(level0, ATLAS_SIZE, ATLAS_SIZE, THREE.RGBAFormat, THREE.UnsignedByteType);
  tex.mipmaps = coverageMips(level0, ATLAS_SIZE, 2);
  tex.generateMipmaps = false;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = 4;
  tex.colorSpace = THREE.NoColorSpace;
  tex.needsUpdate = true;
  tex.name = 'TreeLeafAtlas';
  return { texture: tex, tileMeters: 图集.瓦片米, 空格子: 图集.空格子, 空均色: 图集.空均色, 覆盖率: 图集.覆盖率 };
}

function coverageMips(level0, size, tiles, cutoff = 128) {
  const levels = [{ data: level0, width: size, height: size }];
  const target = [];
  const tilePx = size / tiles;
  for (let ty = 0; ty < tiles; ty++) {
    for (let tx = 0; tx < tiles; tx++) {
      let n = 0;
      for (let y = ty * tilePx; y < (ty + 1) * tilePx; y++) {
        for (let x = tx * tilePx; x < (tx + 1) * tilePx; x++) if (level0[(y * size + x) * 4 + 3] >= cutoff) n++;
      }
      target.push(n / (tilePx * tilePx));
    }
  }
  const meanTarget = target.reduce((a, b) => a + b, 0) / target.length;
  let src = level0;
  let w = size;
  const hist = new Uint32Array(256);
  while (w > 1) {
    const h = w >> 1;
    const dst = new Uint8Array(h * h * 4);
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < h; x++) {
        const i0 = ((2 * y) * w + 2 * x) * 4;
        const i1 = i0 + w * 4;
        const o = (y * h + x) * 4;
        for (let c = 0; c < 4; c++) dst[o + c] = (src[i0 + c] + src[i0 + 4 + c] + src[i1 + c] + src[i1 + 4 + c] + 2) >> 2;
      }
    }
    const nt = h >= tiles ? tiles : 1;
    const tp = h / nt;
    for (let ty = 0; ty < nt; ty++) {
      for (let tx = 0; tx < nt; tx++) {
        const want = (nt === tiles ? target[ty * tiles + tx] : meanTarget) * tp * tp;
        hist.fill(0);
        for (let y = ty * tp; y < (ty + 1) * tp; y++) for (let x = tx * tp; x < (tx + 1) * tp; x++) hist[dst[(y * h + x) * 4 + 3]]++;
        let acc = 0;
        let aStar = 255;
        for (let a = 255; a >= 1; a--) {
          acc += hist[a];
          if (acc >= want) {
            aStar = a;
            break;
          }
        }
        const scale = cutoff / Math.max(aStar, 1);
        if (Math.abs(scale - 1) < 0.01) continue;
        for (let y = ty * tp; y < (ty + 1) * tp; y++) {
          for (let x = tx * tp; x < (tx + 1) * tp; x++) {
            const i = (y * h + x) * 4 + 3;
            dst[i] = Math.min(255, Math.round(dst[i] * scale));
          }
        }
      }
    }
    levels.push({ data: dst, width: h, height: h });
    src = dst;
    w = h;
  }
  return levels;
}

const 街道树种表 = Object.freeze(['榕树', '木兰', '松', '木棉', '垂柳', '椰枣棕榈', '王棕', '灌木丛']);

const 默认树木风速 = 天气参数表.晴.风速;
let 树木风速源 = null;

function 设置树木风速源(源) {
  树木风速源 = typeof 源 === 'function' ? 源 : null;
}

function 取树木风速() {
  const 值 = Number(树木风速源?.());
  return Number.isFinite(值) && 值 >= 0 ? 值 : 默认树木风速;
}

const 品种源 = [
  { name: 'datepalm', 品种: '椰枣棕榈', tints: [0x8a9a4a, 0x7f9040, 0x6d7d38] },
  { name: 'royalpalm', 品种: '王棕', tints: [0x7f9048, 0x74863f, 0x637437] },
  { name: 'banyan', 品种: '榕树', tints: [0x3f5f28, 0x4a6b2c, 0x345022] },
  { name: 'magnolia', 品种: '木兰', tints: [0x557a34, 0x62853c, 0x476a2c] },
  { name: 'kapok', 品种: '木棉', tints: [0x646f2f, 0x717b36, 0x555f28] },
  { name: 'pine', 品种: '松', tints: [0x2f4d2b, 0x395a33, 0x264123] },
  { name: 'willow', 品种: '垂柳', tints: [0x6b8a35, 0x76943c, 0x5c7c2e] },
  { name: 'shrub', 品种: '灌木丛', tints: [0x41652c, 0x4d7032, 0x375825] },
  { name: 'vine', 品种: '藤蔓', tints: [0x3c6a2c, 0x477535, 0x315a25] },
  { name: 'flowerbed', 品种: '花坛', tints: [0x7a7f36, 0x8a8d3f, 0x6a6f2f] }
];

function 派生品种(源) {
  const 名 = 源.品种;
  const 品种 = 植被品种表[名];
  const [矮, 高] = 品种.高度米;
  const 干高 = 高 * 品种.树干.主干高度比;
  const 冠比 = 品种.枝叶.树冠半径比;
  const 分叉 = 品种.树干.分叉层;
  const 密度 = 品种.枝叶.密度;
  const 叶簇 = 品种.枝叶.叶簇尺寸米;
  const 低角 = Math.max(0.18, 品种.树干.分叉角[0]);
  const 高角 = Math.max(低角, 品种.树干.分叉角[1]);
  return {
    name: 源.name,
    品种: 名,
    矮,
    高,
    tile: 品种.图集格,
    index: 植被品种序.indexOf(名),
    trunk: { r: 品种.树干.半径米, top: 干高, lean: 品种.树干.弯曲率, segs: 8 },
    limbs: {
      n: Math.max(2, Math.round(2 + 分叉 * 1.2 + 密度 * 2)),
      y: [干高 * 0.34, 干高 * 0.96],
      tilt: [高角, 低角],
      len: [高 * 0.46 * 冠比, 高 * 0.3 * 冠比],
      r: 0.62,
      up: 0.07,
      out: 0,
      droop: 品种.树干.弯曲率 * 0.4,
      jitter: 0.07,
      segs: 6
    },
    branches: {
      n: 3 + Math.round(密度 * 2),
      t: [0.3, 0.98],
      angle: [0.55, 0.95],
      len: [0.62, 0.42],
      up: 0.06,
      out: 0.02,
      droop: 0,
      jitter: 0.1,
      segs: 4
    },
    twigs: {
      n: 2 + Math.round(密度 * 2),
      t: [0.3, 1],
      angle: [0.6, 1.05],
      len: [叶簇 * 0.36, 叶簇 * 0.24],
      up: 0.02,
      out: 0,
      droop: 品种.枝叶.下垂,
      jitter: 0.12,
      segs: 2
    },
    cards: { perTwig: 密度 >= 0.8 ? 2 : 1, scale: [0.85, 1.1], droop: 品种.枝叶.下垂 },
    tints: [品种.季相[0], 品种.季相[1], 品种.季相[2]]
  };
}

const 品种色一致 = 品种源.every((项) => {
  const 季 = 植被品种表[项.品种].季相;
  return 季[0] === 项.tints[0] && 季[1] === 项.tints[1] && 季[2] === 项.tints[2];
});
if (!品种色一致) console.error('[植被] 品种色缓存与植被图谱不一致，请以植被图谱为准');

const SPECIES = 品种源.map(派生品种);


function deflect(dir, angle, azimuth) {
  const ref = Math.abs(dir.y) < 0.95 ? new V3(0, 1, 0) : new V3(1, 0, 0);
  const u = new V3().crossVectors(dir, ref).normalize();
  const w = new V3().crossVectors(dir, u);
  return dir.clone().multiplyScalar(Math.cos(angle))
    .addScaledVector(u, Math.sin(angle) * Math.cos(azimuth))
    .addScaledVector(w, Math.sin(angle) * Math.sin(azimuth))
    .normalize();
}

function growBranch(p0, dir, len, r0, r1, segs, bend, rng, level, schedule = null) {
  const ts = schedule || Array.from({ length: segs + 1 }, (_, i) => i / segs);
  const pts = [p0.clone()];
  const rad = [r0];
  const d = dir.clone();
  const p = p0.clone();
  const out = new V3();
  for (let i = 1; i < ts.length; i++) {
    const t = ts[i];
    const step = (t - ts[i - 1]) * len;
    out.set(p.x, 0, p.z);
    if (out.lengthSq() > 1e-6) out.normalize();
    d.x += out.x * bend.out * step + (rng() - 0.5) * bend.jitter;
    d.y += (bend.up - bend.droop * t * 2.0) * step + (rng() - 0.5) * bend.jitter * 0.6;
    d.z += out.z * bend.out * step + (rng() - 0.5) * bend.jitter;
    d.normalize();
    p.addScaledVector(d, step);
    pts.push(p.clone());
    rad.push(r0 + (r1 - r0) * Math.pow(t, 0.8));
  }
  return { pts, rad, len, level, ts };
}

function along(b, t) {
  const ts = b.ts;
  let i = 0;
  while (i < ts.length - 2 && ts[i + 1] < t) i++;
  const k = Math.min(1, Math.max(0, (t - ts[i]) / (ts[i + 1] - ts[i])));
  return {
    p: b.pts[i].clone().lerp(b.pts[i + 1], k),
    d: b.pts[i + 1].clone().sub(b.pts[i]).normalize(),
    r: lerp(b.rad[i], b.rad[i + 1], k)
  };
}

function growTree(sp, seed) {
  const rng = 桑葚32随机(seed);
  const R = (a, b) => a + (b - a) * rng();
  const branches = [];
  const still = { up: 0, out: 0, droop: 0, jitter: 0.025 };

  const T = sp.trunk;
  const lean = R(0, Math.PI * 2);
  const trunkDir = new V3(Math.cos(lean) * T.lean, 1, Math.sin(lean) * T.lean).normalize();
  const schedule = [0, 0.03, 0.08];
  for (let i = 1; i <= T.segs; i++) schedule.push(0.08 + (0.92 * i) / T.segs);
  const trunk = growBranch(new V3(0, 0, 0), trunkDir, T.top, T.r, T.r * 0.3, T.segs, still, rng, 0, schedule);
  trunk.rad = trunk.rad.map((r, i) => r * (1 + 0.75 * Math.exp(-(trunk.ts[i] * T.top) / 0.28)));
  branches.push(trunk);

  const L = sp.limbs;
  const B = sp.branches;
  const W = sp.twigs;
  let az = R(0, Math.PI * 2);
  for (let i = 0; i < L.n; i++) {
    const f = L.n > 1 ? i / (L.n - 1) : 0;
    const y = lerp(L.y[0], L.y[1], f) + R(-0.25, 0.25);
    const base = along(trunk, Math.min(0.98, y / T.top));
    az += 2.39996 + R(-0.35, 0.35);
    const tilt = lerp(L.tilt[0], L.tilt[1], f) + R(-0.08, 0.08);
    const dir = new V3(Math.sin(tilt) * Math.cos(az), Math.cos(tilt), Math.sin(tilt) * Math.sin(az));
    const len = lerp(L.len[0], L.len[1], f) * R(0.88, 1.1);
    const limb = growBranch(base.p, dir, len, base.r * L.r, 0.035, L.segs, L, rng, 1);
    branches.push(limb);

    const nb = B.n + (rng() < 0.5 ? 1 : 0);
    let baz = R(0, Math.PI * 2);
    for (let j = 0; j < nb; j++) {
      const bt = lerp(B.t[0], B.t[1], (j + R(0.15, 0.85)) / nb);
      const a = along(limb, bt);
      baz += 2.39996 + R(-0.4, 0.4);
      const bdir = deflect(a.d, R(B.angle[0], B.angle[1]), baz);
      const outw = new V3(a.p.x, 0, a.p.z).normalize();
      if (bdir.dot(outw) < -0.15) bdir.addScaledVector(outw, 0.7).normalize(); 
      const blen = len * lerp(B.len[0], B.len[1], bt) * R(0.85, 1.12);
      const br = growBranch(a.p, bdir, blen, Math.max(0.022, a.r * 0.62), 0.014, B.segs, B, rng, 2);
      br.parentT = bt;
      branches.push(br);

      const nw = W.n + (rng() < 0.4 ? 1 : 0);
      let taz = R(0, Math.PI * 2);
      for (let k = 0; k < nw; k++) {
        const tt = lerp(W.t[0], W.t[1], (k + R(0.2, 0.8)) / nw);
        const ta = along(br, tt);
        taz += 2.39996 + R(-0.5, 0.5);
        const tdir = deflect(ta.d, R(W.angle[0], W.angle[1]), taz);
        const tw = growBranch(ta.p, tdir, lerp(W.len[0], W.len[1], tt) * R(0.8, 1.2), Math.max(0.012, ta.r * 0.7), 0.006, W.segs, W, rng, 3);
        tw.parentT = tt;
        branches.push(tw);
      }
    }
  }
  return branches;
}

class TreeGeometryBuilder {
  constructor() {
    this.pos = [];
    this.nrm = [];
    this.uv = [];
    this.attr = [];
    this.idx = [];
  }

  vertex(p, n, u, v, leaf, ao, sway, rnd) {
    this.pos.push(p.x, p.y, p.z);
    this.nrm.push(n.x, n.y, n.z);
    this.uv.push(u, v);
    this.attr.push(leaf, ao, sway, rnd);
    return this.pos.length / 3 - 1;
  }

  build() {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(this.nrm, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(this.uv, 2));
    g.setAttribute('aTree', new THREE.Float32BufferAttribute(this.attr, 4));
    const vCount = this.pos.length / 3;
    g.setIndex(vCount > 65535 ? new THREE.Uint32BufferAttribute(this.idx, 1) : new THREE.Uint16BufferAttribute(this.idx, 1));
    g.computeBoundingSphere();
    g.computeBoundingBox();
    return g;
  }
}

function addTube(gb, b, radial, stride, aoAt, swayAt) {
  const n = b.pts.length;
  const keep = [];
  for (let i = 0; i < n; i += stride) keep.push(i);
  if (keep[keep.length - 1] !== n - 1) keep.push(n - 1);
  const tangent = (i) => {
    const a = b.pts[Math.max(0, i - 1)];
    const c = b.pts[Math.min(n - 1, i + 1)];
    return c.clone().sub(a).normalize();
  };
  let T = tangent(keep[0]);
  let N = Math.abs(T.y) < 0.9 ? new V3(0, 1, 0).cross(T).normalize() : new V3(1, 0, 0).cross(T).normalize();
  const q = new THREE.Quaternion();
  const around = 2 * Math.PI * Math.max(b.rad[0], 0.02);
  let vLen = 0;
  const base = gb.pos.length / 3;
  const dir = new V3();
  const p = new V3();
  keep.forEach((i, ki) => {
    if (ki > 0) {
      const T2 = tangent(i);
      q.setFromUnitVectors(T, T2);
      N.applyQuaternion(q).normalize();
      T = T2;
      vLen += b.pts[i].distanceTo(b.pts[keep[ki - 1]]);
    }
    const Bn = new V3().crossVectors(T, N);
    const t = b.ts[i];
    const ao = aoAt(b.pts[i]);
    const sway = swayAt(b, t);
    for (let j = 0; j <= radial; j++) {
      const ang = (j / radial) * Math.PI * 2;
      dir.copy(N).multiplyScalar(Math.cos(ang)).addScaledVector(Bn, Math.sin(ang));
      p.copy(b.pts[i]).addScaledVector(dir, b.rad[i]);
      gb.vertex(p, dir, (j / radial) * around, vLen, 0, ao, sway, 0);
    }
  });
  for (let k = 0; k < keep.length - 1; k++) {
    for (let j = 0; j < radial; j++) {
      const a = base + k * (radial + 1) + j;
      const c = a + radial + 1;
      gb.idx.push(a, a + 1, c, a + 1, c + 1, c);
    }
  }
}

function addCard(gb, at, up, face, size, tile, mirror, rnd, crown) {
  const side = new V3().crossVectors(up, face).normalize();
  const nrm = new V3().crossVectors(side, up).normalize();
  const [ox, oy] = tileOrigin(tile);
  let u0 = (ox + GUTTER) / ATLAS_SIZE;
  let u1 = (ox + TILE - GUTTER) / ATLAS_SIZE;
  if (mirror) [u0, u1] = [u1, u0];
  const vTop = (oy + GUTTER) / ATLAS_SIZE;
  const vBot = (oy + TILE - GUTTER) / ATLAS_SIZE;
  const corners = [
    [-0.5, 0, u0, vBot],
    [0.5, 0, u1, vBot],
    [0.5, 1, u1, vTop],
    [-0.5, 1, u0, vTop]
  ];
  const base = gb.pos.length / 3;
  const p = new V3();
  for (const [sx, sy, u, v] of corners) {
    p.copy(at).addScaledVector(side, sx * size).addScaledVector(up, sy * size);
    const { n, ao } = crown.shade(p, nrm);
    gb.vertex(p, n, u, v, 1, ao, lerp(0.8, 1.0, sy), rnd);
  }
  gb.idx.push(base, base + 1, base + 2, base, base + 2, base + 3);
}

function makeCrown(points) {
  const box = new THREE.Box3().setFromPoints(points);
  const C = box.getCenter(new V3());
  const Rr = box.getSize(new V3()).multiplyScalar(0.5).max(new V3(0.5, 0.5, 0.5));
  const tmp = new V3();
  const sn = new V3();
  return {
    C,
    R: Rr,
    bottom: box.min.y,
    shade(p, face) {
      tmp.copy(p).sub(C).divide(Rr);
      const e = tmp.length();
      sn.copy(tmp).normalize();
      sn.y += 0.22;
      sn.normalize();
      const f = face.dot(sn) < 0 ? face.clone().negate() : face.clone();
      const n = sn.clone().multiplyScalar(0.72).addScaledVector(f, 0.28).normalize();
      const top = Math.min(1, Math.max(-1, (p.y - C.y) / Rr.y));
      const ao = (0.22 + 0.78 * smooth(0.15, 1.0, e)) * (0.86 + 0.14 * top);
      return { n, ao };
    },
    barkAO(p) {
      if (p.y < box.min.y) return 0.9;
      tmp.copy(p).sub(C).divide(Rr);
      return lerp(0.32, 0.8, smooth(0.2, 1.0, tmp.length()));
    }
  };
}

function swayWeight(b, t) {
  switch (b.level) {
    case 0: return 0;
    case 1: return 0.18 * t;
    case 2: return 0.18 + 0.4 * t;
    default: return 0.58 + 0.4 * t;
  }
}

function placeCards(sp, branches, lod, tileMeters, rng, crown) {
  const R = (a, b) => a + (b - a) * rng();
  const cards = [];
  const outward = (p) => new V3(p.x - crown.C.x, (p.y - crown.C.y) * 0.6, p.z - crown.C.z).normalize();
  const orient = (p, d, droop) => {
    const o = outward(p);
    const up = d.clone().multiplyScalar(0.55).addScaledVector(o, 0.45)
      .add(new V3(R(-0.3, 0.3), R(-0.2, 0.3), R(-0.3, 0.3)));
    up.y -= droop;
    up.normalize();
    let face = o.clone().add(new V3(R(-0.9, 0.9), R(-0.6, 0.9), R(-0.9, 0.9))).normalize();
    face.addScaledVector(up, -face.dot(up));
    if (face.lengthSq() < 1e-4) face = new V3(0, 1, 0).cross(up);
    return { up, face: face.normalize() };
  };
  const size = tileMeters[sp.tile];
  if (lod === 0) {
    for (const b of branches) {
      if (b.level !== 3) continue;
      const n = sp.cards.perTwig;
      for (let k = 0; k < n; k++) {
        const t = lerp(0.4, 1.0, (k + R(0.3, 0.9)) / n);
        const a = along(b, t);
        const { up, face } = orient(a.p, a.d, sp.cards.droop);
        cards.push({ at: a.p, up, face, size: size * R(sp.cards.scale[0], sp.cards.scale[1]), tile: sp.tile });
      }
    }
    for (const b of branches) {
      if (b.level !== 2) continue;
      const a = along(b, 1);
      const { up, face } = orient(a.p, a.d, sp.cards.droop);
      cards.push({ at: a.p, up, face, size: size * R(0.9, 1.1), tile: sp.tile });
    }
  } else if (lod === 1) {
    for (const b of branches) {
      if (b.level !== 2) continue;
      for (const t of [0.42, 0.72, 1.0]) {
        const a = along(b, Math.min(1, t + R(-0.06, 0.04)));
        const { up, face } = orient(a.p, a.d, sp.cards.droop);
        const at = a.p.clone().addScaledVector(outward(a.p), 0.35);
        cards.push({ at, up, face, size: size * R(1.35, 1.6), tile: sp.tile });
      }
    }
  } else {
    const n = 18;
    const meanR = (crown.R.x + crown.R.y + crown.R.z) / 3;
    const s = Math.max(meanR * 1.25, 2.4);
    for (let i = 0; i < n; i++) {
      const y = 1 - (i + 0.5) / n * 1.55; 
      const r = Math.sqrt(Math.max(0, 1 - y * y));
      const ph = i * 2.39996 + R(-0.2, 0.2);
      const dir = new V3(Math.cos(ph) * r, y, Math.sin(ph) * r);
      const center = crown.C.clone().add(dir.clone().multiply(crown.R).multiplyScalar(0.58));
      const face = dir.clone().add(new V3(R(-0.25, 0.25), R(-0.25, 0.25), R(-0.25, 0.25))).normalize();
      let up = new V3(0, 1, 0).addScaledVector(face, -face.y);
      if (up.lengthSq() < 1e-3) up = new V3(1, 0, 0);
      up.normalize().applyAxisAngle(face, R(-0.5, 0.5));
      const at = center.clone().addScaledVector(up, -s * 0.5);
      cards.push({ at, up, face, size: s, tile: TILE_FAR });
    }
  }
  return cards;
}

function 创建树木几何体(speciesIndex, variant, tileMeters) {
  const sp = SPECIES[speciesIndex];
  const seed = 7919 * (speciesIndex + 1) + 104729 * (variant + 1);
  const branches = growTree(sp, seed);

  const rngC = 桑葚32随机(seed ^ 0x5bd1e995);
  const tips = [];
  for (const b of branches) if (b.level === 3) tips.push(b.pts[b.pts.length - 1]);
  const roughCrown = makeCrown(tips);
  const cards0 = placeCards(sp, branches, 0, tileMeters, rngC, roughCrown);
  const pts = [];
  for (const c of cards0) {
    pts.push(c.at.clone().addScaledVector(c.up, c.size * 0.5));
    pts.push(c.at.clone().addScaledVector(c.up, c.size));
  }
  const crown = makeCrown(pts);

  const canopyRng = 桑葚32随机(seed + 2 * 31337);
  const canopyCards = placeCards(sp, branches, 2, tileMeters, canopyRng, crown)
    .map((c) => ({ ...c, mirror: canopyRng() < 0.5, random: canopyRng() }));

  const geos = [];
  for (let lod = 0; lod < 3; lod++) {
    const gb = new TreeGeometryBuilder();
    const rng = 桑葚32随机(seed + lod * 31337);
    const aoAt = (p) => crown.barkAO(p);
    for (const b of branches) {
      if (lod === 0 && b.level <= 2) {
        addTube(gb, b, [5, 3, 3][b.level], [2, 3, 4][b.level], aoAt, swayWeight);
      } else if (lod === 1 && b.level <= 1) {
        addTube(gb, b, 3, b.level === 0 ? 4 : 8, aoAt, swayWeight);
      } else if (lod === 2 && b.level <= 1) {
        addTube(gb, b, 3, b.pts.length - 1, aoAt, swayWeight);
      }
    }
    const cards = (lod === 0 ? cards0 : lod === 1 ? placeCards(sp, branches, lod, tileMeters, rng, crown) : [])
      .map((c) => ({ ...c, mirror: rng() < 0.5, random: rng() }))
      .filter((_, i) => i % 2 === 0);
    for (const c of cards) addCard(gb, c.at, c.up, c.face, c.size, c.tile, c.mirror, c.random, crown);
    for (const c of canopyCards) addCard(gb, c.at, c.up, c.face, c.size, c.tile, c.mirror, c.random, crown);
    const g = gb.build();
    g.userData = { species: sp.name, variant, lod, cards: cards.length + canopyCards.length, triangles: gb.idx.length / 3 };
    geos[lod] = g;
  }
  return geos;
}

const TREE_CELL_SIZE = 600;
const LOD_HYSTERESIS = 6;
const 远景层次比 = Object.freeze([1, 0.55, 0.32]);
const 低空裁剪比 = 0.62;
const 默认画质档 = 'high';

function createTreeClearance(colliders) {
  const cellSize = 64;
  const cells = new Map();
  for (const c of colliders) {
    for (let x = Math.floor(c.minX / cellSize); x <= Math.floor(c.maxX / cellSize); x++) {
      for (let z = Math.floor(c.minZ / cellSize); z <= Math.floor(c.maxZ / cellSize); z++) {
        const key = `${x},${z}`;
        if (!cells.has(key)) cells.set(key, []);
        cells.get(key).push(c);
      }
    }
  }
  return (bounds) => {
    const { min, max } = bounds;
    for (let x = Math.floor(min.x / cellSize); x <= Math.floor(max.x / cellSize); x++) {
      for (let z = Math.floor(min.z / cellSize); z <= Math.floor(max.z / cellSize); z++) {
        for (const c of cells.get(`${x},${z}`) || []) {
          if (min.y >= c.maxY || max.y <= (c.minY ?? 0)
            || min.x >= c.maxX || max.x <= c.minX || min.z >= c.maxZ || max.z <= c.minZ) continue;
          if (c.polygon && !多边形与盒相交(c.polygon, (min.x + max.x) / 2, (min.z + max.z) / 2,
            (max.x - min.x) / 2, (max.z - min.z) / 2)) continue;
          if (c.obb) {
            const o = c.obb;
            const dx = (min.x + max.x) * 0.5 - o.cx, dz = (min.z + max.z) * 0.5 - o.cz;
            const hx = (max.x - min.x) * 0.5, hz = (max.z - min.z) * 0.5;
            if (Math.abs(dx * o.cs - dz * o.sn) >= o.hx + hx * Math.abs(o.cs) + hz * Math.abs(o.sn)
              || Math.abs(dx * o.sn + dz * o.cs) >= o.hz + hx * Math.abs(o.sn) + hz * Math.abs(o.cs)) continue;
          }
          return false;
        }
      }
    }
    return true;
  };
}

function 创建树阵(_scene, sites, colliders = [], 预计算图集 = null) {
  const group = new THREE.Group();
  group.name = 'Trees';
  const atlas = 创建叶簇图集(预计算图集);
  const material = 创建树木材质(atlas.texture);

  const geos = SPECIES.map((_, s) => [0, 1].map((v) => 创建树木几何体(s, v, atlas.tileMeters)));
  const clearOfBuildings = createTreeClearance(colliders);
  const treeBounds = geos.map((variants) => variants.map((levels) => {
    const bounds = new THREE.Box3();
    for (const g of levels) bounds.union(g.boundingBox);
    const height = Math.max(Math.abs(bounds.min.y), Math.abs(bounds.max.y));
    const margin = Math.hypot(0.2, 0.06) * Math.hypot(0.86, 0.51) * (height / 11) ** 2 + 0.5;
    return { bounds, margin };
  }));
  const worldBounds = new THREE.Box3();
  const plantedSites = new Set();

  const capacity = sites.length;
  let N = 0;
  const mats = new Float32Array(capacity * 16);
  const data = new Float32Array(capacity * 4);
  const px = new Float32Array(capacity);
  const py = new Float32Array(capacity);
  const pz = new Float32Array(capacity);
  const meshOf = new Int32Array(capacity * 3); 
  const tier = new Uint8Array(capacity);
  const lod = new Uint8Array(capacity).fill(255);

  const 品种序表 = new Map(植被品种序.map((名, 序) => [名, 序]));
  const types = [];
  const makeType = (geo, name) => {
    const height = Math.max(Math.abs(geo.boundingBox.min.y), Math.abs(geo.boundingBox.max.y));
    const windPadding = Math.hypot(0.2, 0.06) * Math.hypot(0.86, 0.51) * (height / 11) ** 2 + 2;
    const type = { geo, name, windPadding, meshes: [] };
    types.push(type);
    return type;
  };
  const meshIndex = SPECIES.map((sp, s) => ({
    l0: [0, 1].map((v) => makeType(geos[s][v][0], `Trees_${sp.name}_v${v}_lod0`)),
    l1: [0, 1].map((v) => makeType(geos[s][v][1], `Trees_${sp.name}_v${v}_lod1`)),
    l2: [0, 1].map((v) => makeType(geos[s][v][2], `Trees_${sp.name}_v${v}_lod2`))
  }));
  const cells = new Map();
  const meshes = [];
  const counts = [];

  let LOD_NEAR = 0;
  let LOD_MID = 0;
  let MAX_DIST = [0, 0, 0];
  let LOW_CUTOFF = 0;
  let NEAR_SQ = 0, NEAR_LO_SQ = 0, NEAR_HI_SQ = 0;
  let MID_SQ = 0, MID_LO_SQ = 0, MID_HI_SQ = 0;
  let MAX_SQ_ALOFT = [0, 0, 0], MAX_LO_SQ_ALOFT = [0, 0, 0], MAX_HI_SQ_ALOFT = [0, 0, 0];
  let MAX_SQ_LOW = [0, 0, 0], MAX_LO_SQ_LOW = [0, 0, 0], MAX_HI_SQ_LOW = [0, 0, 0];
  let 当前画质档 = 默认画质档;

  const dummy = new THREE.Object3D();
  const tint = new THREE.Color();
  sites.forEach((t) => {
    const 品名 = typeof t.species === 'string'
      ? t.species
      : 街道树种表[Math.max(0, Math.min(街道树种表.length - 1, t.species || 0))];
    const sp = 品种序表.get(品名) ?? 0;
    const 品种 = SPECIES[sp];
    const 种子 = 位置种子(t.x, t.z);
    const 形态 = 取个体形态(品名, 种子, t.x, t.z);
    const 高度比 = 形态.高度米 / 品种.高;
    const variant = 形态.弯曲 < 0.5 ? 0 : 1;
    const s = t.scale * 高度比;
    const 冠幅 = s * 形态.树冠半径比;
    dummy.position.set(t.x, t.y || 0, t.z);
    dummy.rotation.set(形态.倾角弧度, t.yaw ?? 形态.树冠朝向, 形态.倾角弧度 * 0.6);
    dummy.scale.set(冠幅 * (t.sx || 1), s, 冠幅 * (t.sz || 1));
    dummy.updateMatrix();
    const tree = treeBounds[sp][variant];
    worldBounds.copy(tree.bounds).applyMatrix4(dummy.matrix).expandByScalar(tree.margin);
    if (!clearOfBuildings(worldBounds)) return;
    const i = N++;
    plantedSites.add(t);
    dummy.matrix.toArray(mats, i * 16);
    const 基色索引 = 形态.稀疏度 < 0.34 ? 2 : 形态.稀疏度 < 0.67 ? 0 : 1;
    const 叶色 = 取叶片色(品名, 基色索引, 0.82 + 形态.稀疏度 * 0.3);
    tint.setRGB(叶色[0], 叶色[1], 叶色[2]);
    if (!树冠基色合规([tint.r, tint.g, tint.b])) {
      console.error('[树冠] 实例色未落绿区，回退品种基色', 品种.name, 基色索引, tint.r, tint.g, tint.b);
      tint.setHex(品种.tints[0]).multiplyScalar(0.9);
    }
    data.set([tint.r, tint.g, tint.b, sp + 形态.风摆相位], i * 4);
    px[i] = t.x;
    py[i] = (t.y || 0) + 6 * s;
    pz[i] = t.z;
    tier[i] = Math.min(2, t.tier || 0);
    const cellX = Math.floor(t.x / TREE_CELL_SIZE);
    const cellZ = Math.floor(t.z / TREE_CELL_SIZE);
    const cellKey = (cellX + 32768) * 65536 + (cellZ + 32768);
    let cell = cells.get(cellKey);
    if (!cell) {
      const label = `${cellX},${cellZ}`;
      const cellGroup = new THREE.Group();
      cellGroup.name = `TreeCell_${label}`;
      cellGroup.visible = false;
      group.add(cellGroup);
      cell = { group: cellGroup, label, trees: [], meshes: new Map() };
      cells.set(cellKey, cell);
    }
    cell.trees.push(i);
    const mi = meshIndex[sp];
    const treeTypes = [mi.l0[variant], mi.l1[variant], mi.l2[variant]];
    for (let l = 0; l < 3; l++) {
      const type = treeTypes[l];
      let index = cell.meshes.get(type);
      if (index === undefined) {
        index = meshes.length;
        meshes.push({ type, cell, name: `${type.name}_${cell.label}`, capacity: 0 });
        cell.meshes.set(type, index);
      }
      meshOf[i * 3 + l] = index;
      meshes[index].capacity++;
    }
  });

  const cellList = Array.from(cells.values(), (cell) => {
    const trees = Int32Array.from(cell.trees);
    let minX = Infinity, minY = Infinity, minZ = Infinity;
    let maxX = -Infinity, maxY = -Infinity, maxZ = -Infinity;
    let maxCutoffAloft = 0;
    let minCutoffAloft = Infinity;
    for (let k = 0; k < trees.length; k++) {
      const i = trees[k];
      const x = px[i], y = py[i], z = pz[i];
      if (x < minX) minX = x;
      if (x > maxX) maxX = x;
      if (y < minY) minY = y;
      if (y > maxY) maxY = y;
      if (z < minZ) minZ = z;
      if (z > maxZ) maxZ = z;
      const td = MAX_DIST[tier[i]];
      if (td > maxCutoffAloft) maxCutoffAloft = td;
      if (td < minCutoffAloft) minCutoffAloft = td;
    }
    const cx = (minX + maxX) * 0.5;
    const cy = (minY + maxY) * 0.5;
    const cz = (minZ + maxZ) * 0.5;
    let maxR2 = 0;
    for (let k = 0; k < trees.length; k++) {
      const i = trees[k];
      const dx = px[i] - cx, dy = py[i] - cy, dz = pz[i] - cz;
      const r2 = dx * dx + dy * dy + dz * dz;
      if (r2 > maxR2) maxR2 = r2;
    }
    cell.trees = trees;
    cell.meshIndices = Int32Array.from(cell.meshes.values());
    cell.cx = cx;
    cell.cy = cy;
    cell.cz = cz;
    cell.radius = Math.sqrt(maxR2) + 1e-3;
    cell.maxCutoffAloft = maxCutoffAloft;
    cell.maxCutoffLow = Math.min(maxCutoffAloft, LOW_CUTOFF);
    cell.minCutoffAloft = minCutoffAloft;
    cell.minCutoffLow = Math.min(minCutoffAloft, LOW_CUTOFF);
    cell.uniformLod = 255;
    return cell;
  });

  const instanced = meshes.map((m) => {
    const geo = new THREE.BufferGeometry();
    for (const name of Object.keys(m.type.geo.attributes)) geo.setAttribute(name, m.type.geo.attributes[name]);
    geo.setIndex(m.type.geo.index);
    geo.boundingSphere = m.type.geo.boundingSphere;
    geo.boundingBox = m.type.geo.boundingBox;
    const cap = m.capacity;
    const treeData = new THREE.InstancedBufferAttribute(new Float32Array(cap * 4), 4);
    geo.setAttribute('aTreeData', treeData);
    const mesh = new THREE.InstancedMesh(geo, material, cap);
    mesh.name = m.name;
    mesh.count = 0;
    mesh.visible = false;
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    mesh.userData.免切块 = true;
    m.cell.group.add(mesh);
    m.type.meshes.push(mesh);
    counts.push(0);
    return mesh;
  });

  const dirtyCells = new Set();
  function rebuild() {
    for (const cell of dirtyCells) {
      const mIndices = cell.meshIndices;
      if (cell.uniformLod === 255) {
        for (let m = 0; m < mIndices.length; m++) {
          const mi = mIndices[m];
          counts[mi] = 0;
          const mesh = instanced[mi];
          mesh.count = 0;
          mesh.visible = false;
        }
        cell.group.visible = false;
        continue;
      }
      for (let m = 0; m < mIndices.length; m++) counts[mIndices[m]] = 0;
      const trees = cell.trees;
      for (let k = 0; k < trees.length; k++) {
        const i = trees[k];
        const l = lod[i];
        if (l === 255) continue;
        const mi = meshOf[i * 3 + l];
        const mesh = instanced[mi];
        const c = counts[mi]++;
        const dstM = mesh.instanceMatrix.array;
        const srcM = i * 16;
        const dstMOff = c * 16;
        for (let j = 0; j < 16; j++) dstM[dstMOff + j] = mats[srcM + j];
        const dstD = mesh.geometry.attributes.aTreeData.array;
        const srcD = i * 4;
        const dstDOff = c * 4;
        dstD[dstDOff] = data[srcD];
        dstD[dstDOff + 1] = data[srcD + 1];
        dstD[dstDOff + 2] = data[srcD + 2];
        dstD[dstDOff + 3] = data[srcD + 3];
      }
      let visible = false;
      for (let m = 0; m < mIndices.length; m++) {
        const mi = mIndices[m];
        const mesh = instanced[mi];
        const n = counts[mi];
        mesh.count = n;
        mesh.visible = n > 0;
        if (n > 0) {
          visible = true;
          for (const attr of [mesh.instanceMatrix, mesh.geometry.attributes.aTreeData]) {
            attr.clearUpdateRanges();
            attr.addUpdateRange(0, n * attr.itemSize);
            attr.needsUpdate = true;
          }
          mesh.computeBoundingSphere();
          mesh.boundingSphere.radius += meshes[mi].type.windPadding;
        }
      }
      cell.group.visible = visible;
    }
    dirtyCells.clear();
  }

  function 应用距离(近米, 中米, 远米) {
    LOD_NEAR = 近米;
    LOD_MID = 中米;
    MAX_DIST = 远景层次比.map((比) => 远米 * 比);
    LOW_CUTOFF = 远米 * 低空裁剪比;
    NEAR_SQ = LOD_NEAR * LOD_NEAR;
    NEAR_LO_SQ = (LOD_NEAR - LOD_HYSTERESIS) * (LOD_NEAR - LOD_HYSTERESIS);
    NEAR_HI_SQ = (LOD_NEAR + LOD_HYSTERESIS) * (LOD_NEAR + LOD_HYSTERESIS);
    MID_SQ = LOD_MID * LOD_MID;
    MID_LO_SQ = (LOD_MID - LOD_HYSTERESIS) * (LOD_MID - LOD_HYSTERESIS);
    MID_HI_SQ = (LOD_MID + LOD_HYSTERESIS) * (LOD_MID + LOD_HYSTERESIS);
    const 低 = MAX_DIST.map((d) => Math.min(d, LOW_CUTOFF));
    MAX_SQ_ALOFT = MAX_DIST.map((d) => d * d);
    MAX_LO_SQ_ALOFT = MAX_DIST.map((d) => (d - LOD_HYSTERESIS) * (d - LOD_HYSTERESIS));
    MAX_HI_SQ_ALOFT = MAX_DIST.map((d) => (d + LOD_HYSTERESIS) * (d + LOD_HYSTERESIS));
    MAX_SQ_LOW = 低.map((d) => d * d);
    MAX_LO_SQ_LOW = 低.map((d) => (d - LOD_HYSTERESIS) * (d - LOD_HYSTERESIS));
    MAX_HI_SQ_LOW = 低.map((d) => (d + LOD_HYSTERESIS) * (d + LOD_HYSTERESIS));
  }

  function 应用画质(档) {
    const 预算 = 取LOD预算(档);
    当前画质档 = 档;
    应用距离(预算.近景米, 预算.中景米, 预算.远景米);
    for (const cell of cellList) {
      let 远顶 = 0;
      let 远底 = Infinity;
      for (let k = 0; k < cell.trees.length; k++) {
        const td = MAX_DIST[tier[cell.trees[k]]];
        if (td > 远顶) 远顶 = td;
        if (td < 远底) 远底 = td;
      }
      cell.maxCutoffAloft = 远顶;
      cell.maxCutoffLow = Math.min(远顶, LOW_CUTOFF);
      cell.minCutoffAloft = 远底;
      cell.minCutoffLow = Math.min(远底, LOW_CUTOFF);
    }
    for (let i = 0; i < N; i++) lod[i] = 255;
    last.set(Infinity, Infinity, Infinity);
  }

  const 初始档 = globalThis.__game?.quality?.档位 ?? 默认画质档;

  function setCellUniformLod(cell, target) {
    if (cell.uniformLod === target) return false;
    const trees = cell.trees;
    let cellChanged = false;
    for (let k = 0; k < trees.length; k++) {
      const i = trees[k];
      if (lod[i] !== target) {
        lod[i] = target;
        cellChanged = true;
      }
    }
    cell.uniformLod = target;
    if (cellChanged) dirtyCells.add(cell);
    return cellChanged;
  }

  const last = new V3(Infinity, Infinity, Infinity);
  const cam = new V3();
  function update(position) {
    设置树木风摆(取树木风速());
    cam.copy(position);
    if (cam.distanceToSquared(last) < 16) return false;
    last.copy(cam);
    const camX = cam.x, camY = cam.y, camZ = cam.z;
    const low = camY < 40;
    const maxSq = low ? MAX_SQ_LOW : MAX_SQ_ALOFT;
    const maxLoSq = low ? MAX_LO_SQ_LOW : MAX_LO_SQ_ALOFT;
    const maxHiSq = low ? MAX_HI_SQ_LOW : MAX_HI_SQ_ALOFT;
    let changed = false;

    for (let ci = 0; ci < cellList.length; ci++) {
      const cell = cellList[ci];
      const cdx = cell.cx - camX;
      const cdy = cell.cy - camY;
      const cdz = cell.cz - camZ;
      const centerDist = Math.sqrt(cdx * cdx + cdy * cdy + cdz * cdz);
      const minD = centerDist - cell.radius;
      const maxDCell = centerDist + cell.radius;
      const cellMaxCutoff = low ? cell.maxCutoffLow : cell.maxCutoffAloft;

      if (minD >= cellMaxCutoff + LOD_HYSTERESIS) {
        if (setCellUniformLod(cell, 255)) changed = true;
        continue;
      }
      if (maxDCell < LOD_NEAR - LOD_HYSTERESIS) {
        if (setCellUniformLod(cell, 0)) changed = true;
        continue;
      }
      if (minD >= LOD_NEAR + LOD_HYSTERESIS && maxDCell < LOD_MID - LOD_HYSTERESIS) {
        if (setCellUniformLod(cell, 1)) changed = true;
        continue;
      }
      const cellMinCutoff = low ? cell.minCutoffLow : cell.minCutoffAloft;
      if (minD >= LOD_MID + LOD_HYSTERESIS && maxDCell < cellMinCutoff - LOD_HYSTERESIS) {
        if (setCellUniformLod(cell, 2)) changed = true;
        continue;
      }

      const trees = cell.trees;
      let cellChanged = false;
      let firstLod = 0;
      let allSame = true;
      for (let k = 0; k < trees.length; k++) {
        const i = trees[k];
        const dx = px[i] - camX;
        const dy = py[i] - camY;
        const dz = pz[i] - camZ;
        const d2 = dx * dx + dy * dy + dz * dz;
        const t = tier[i];
        const cur = lod[i];
        const curL = cur === 255 ? 3 : cur;
        let nextL = d2 < NEAR_SQ ? 0 : d2 < MID_SQ ? 1 : d2 < maxSq[t] ? 2 : 3;
        if (nextL - curL === 1) {
          const hiSq = curL === 0 ? NEAR_HI_SQ : curL === 1 ? MID_HI_SQ : maxHiSq[t];
          if (d2 < hiSq) nextL = curL;
        } else if (curL - nextL === 1) {
          const loSq = nextL === 0 ? NEAR_LO_SQ : nextL === 1 ? MID_LO_SQ : maxLoSq[t];
          if (d2 > loSq) nextL = curL;
        }
        const next = nextL === 3 ? 255 : nextL;
        if (next !== cur) {
          lod[i] = next;
          cellChanged = true;
        }
        if (k === 0) firstLod = next;
        else if (next !== firstLod) allSame = false;
      }
      cell.uniformLod = allSame ? firstLod : -1;
      if (cellChanged) {
        dirtyCells.add(cell);
        changed = true;
      }
    }

    if (changed) rebuild();
    return changed;
  }

  应用画质(初始档);
  update(new V3(0, 10, 140));

  for (const type of types) {
    const representative = type.meshes.find((mesh) => mesh.visible) || type.meshes[0];
    for (const mesh of type.meshes) if (mesh !== representative) mesh.userData.sharesPipelineWith = representative;
  }

  group.traverse((object) => {
    object.matrixAutoUpdate = false;
    object.matrixWorldAutoUpdate = false;
  });

  const stats = {
    trees: N,
    triangles: geos.map((v) => v.map((l) => l.map((g) => g && g.userData.triangles))),
    cards: geos.map((v) => v.map((l) => l.map((g) => g && g.userData.cards)))
  };
  return { group, material, atlas, update, meshes: instanced, stats, sites: plantedSites, 设置风速源: 设置树木风速源, 风速: 取树木风速, 设置画质: (档) => { if (档 === 当前画质档) return; 应用画质(档); }, 画质: () => 当前画质档 };
}

export { 创建树阵, 创建叶簇图集, 绘制叶簇图集像素, 创建树木几何体, 设置树木风速源, SPECIES as 树木品种表, ATLAS_SIZE as 叶簇图集尺寸, 叶簇图集格数 };
