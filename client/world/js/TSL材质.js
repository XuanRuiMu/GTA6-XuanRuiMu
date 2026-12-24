import * as THREE from 'three/webgpu';
import { 资源地址 } from '../../../shared/domain/资源地址.js';
import { 树冠色相抬升, 树冠色相跨度, 树冠参考亮度, 树冠亮度下限, 树冠亮度上限 } from '../../../shared/domain/树冠图谱.js';
import { 参考风速米每秒, 风速上限米每秒, 海滨风摆加成 } from '../../../shared/domain/植被图谱.js';
import { 广告文案, 橱窗招牌槽位 } from './广告文案.js';
import { 材质收敛根表 } from './材质收敛.js';
import {
  Fn,
  float,
  vec2,
  vec3,
  vec4,
  color,
  uniform,
  attribute,
  varying,
  positionGeometry,
  positionLocal,
  positionWorld,
  positionView,
  positionViewDirection,
  normalLocal,
  normalWorld,
  normalWorldGeometry,
  normalGeometry,
  normalView,
  normalViewGeometry,
  modelNormalMatrix,
  frontFacing,
  cameraPosition,
  cameraProjectionMatrix,
  cameraViewMatrix,
  screenSize,
  uv,
  time,
  sin,
  cos,
  abs,
  floor,
  fract,
  mod,
  min,
  max,
  clamp,
  mix,
  step,
  smoothstep,
  dot,
  length,
  normalize,
  reflect,
  pow,
  log2,
  exp2,
  sign,
  fwidth,
  atan,
  texture,
  rotateUV,
  mrt,
  If,
  sqrt,
  specularColor,
  specularColorBlended,
  specularF90,
  screenUV
} from 'three/tsl';
import {
  洛克里奇公园范围,
  岛屿边界,
  取岸线边界纵坐标,
  草河岸线轮廓,
  群岛北陆轮廓集
} from './城市配置.js';
import { 桑葚32随机 } from './随机.js';
import { 立面参数表, 首层窗台高, 夜光白天系数, 夜光夜间系数, 夜光夜间底数, 远景窗块启用距离, 远景窗块满额距离 } from '../../../shared/domain/立面规格.js';
import { 材质族表 } from '../../../shared/domain/材质族.js';
import {
  水面波表,
  水面常量,
  取波数,
  取波角频率,
  取波浪层数,
  取水面画质
} from '../../../shared/domain/水面.js';
import { 贴图案据, 贴图集据, 族有贴图, 图集取样内缩, 贴花深度偏移表, 掠射路面细节 } from '../../../shared/domain/材质族.js';
import { 取族贴图节点, 取图集节点 } from './材质库.js';


const 城市统一量 = {
  uSunColor: uniform(new THREE.Color(0xffca92)),
  uSkyTopColor: uniform(new THREE.Color(0x2c568c)),
  uSkyHorizonColor: uniform(new THREE.Color(0xebd1b5)),
  uSkySunDir: uniform(new THREE.Vector3(-0.66, 0.34, -0.67).normalize()),
  uInteriorGlow: uniform(0.78),
  uWindowLight: uniform(0.0),
  uRoadWetness: uniform(0.38),
  uCanyonBounce: uniform(0.52)
};

const 窗光增益 = Fn(() => {
  const 夜 = smoothstep(float(0.04), float(0.85), 城市统一量.uWindowLight);
  const 昼间 = 城市统一量.uInteriorGlow.mul(夜光白天系数);
  const 夜间 = 城市统一量.uWindowLight.mul(夜光夜间系数).add(夜光夜间底数);
  return mix(昼间, 夜间, 夜);
});

const 招牌夜光增益 = Fn(() => smoothstep(float(0.05), float(0.8), 城市统一量.uWindowLight).mul(0.9).add(0.1));


const hash2D = Fn(([p]) => {
  return hashWrapped(fract(vec2(p).mul(1.0 / 1024.0)).mul(1024.0));
}).setLayout({ name: 'hash2D', type: 'float', inputs: [{ name: 'p', type: 'vec2' }] });
const hashWrapped = (q) => fract(sin(dot(q, vec2(12.9898, 78.233))).mul(43758.5453));

const noise2D = Fn(([p]) => {
  const pv = vec2(p).toVar();
  const i = floor(pv).toVar();
  const f = fract(pv).toVar();
  const u = f.mul(f).mul(float(3.0).sub(f.mul(2.0))).toVar();
  const i0 = fract(i.mul(1.0 / 1024.0)).mul(1024.0).toVar();
  const i1 = i0.add(1.0).mul(step(i0, vec2(1022.5))).toVar();
  const a = hashWrapped(i0);
  const b = hashWrapped(vec2(i1.x, i0.y));
  const c = hashWrapped(vec2(i0.x, i1.y));
  const d = hashWrapped(i1);
  return mix(mix(a, b, u.x), mix(c, d, u.x), u.y);
}).setLayout({ name: 'noise2D', type: 'float', inputs: [{ name: 'p', type: 'vec2' }] });

const NOISE_TABLE = 256;
let _noiseTable = null;
function noiseTable() {
  if (_noiseTable) return _noiseTable;
  const data = new Uint8Array(NOISE_TABLE * NOISE_TABLE * 4);
  let seed = 0x2545f491;
  for (let i = 0; i < data.length; i++) {
    seed ^= seed << 13;
    seed ^= seed >>> 17;
    seed ^= seed << 5;
    data[i] = seed >>> 24;
  }
  _noiseTable = new THREE.DataTexture(data, NOISE_TABLE, NOISE_TABLE, THREE.RGBAFormat);
  _noiseTable.wrapS = _noiseTable.wrapT = THREE.RepeatWrapping;
  _noiseTable.magFilter = THREE.LinearFilter;
  _noiseTable.minFilter = THREE.LinearMipmapLinearFilter;
  _noiseTable.generateMipmaps = true;
  _noiseTable.anisotropy = 16;
  _noiseTable.needsUpdate = true;
  return _noiseTable;
}
const tableNoise = Fn(([p]) => {
  const pv = vec2(p).toVar();
  const i = floor(pv);
  const f = pv.sub(i);
  const u = f.mul(f).mul(float(3.0).sub(f.mul(2.0)));
  return texture(noiseTable(), fract(i.mul(1.0 / NOISE_TABLE)).add(u.add(0.5).mul(1.0 / NOISE_TABLE))).level(0);
});
const tableCell = (i) => texture(noiseTable(), fract(vec2(i).mul(1.0 / NOISE_TABLE)).add(0.5 / NOISE_TABLE)).level(0);
const tableNoiseFiltered = Fn(([p, gx, gy]) => {
  const pv = vec2(p).toVar();
  const i = floor(pv);
  const f = pv.sub(i);
  const u = f.mul(f).mul(float(3.0).sub(f.mul(2.0)));
  return texture(noiseTable(), fract(i.mul(1.0 / NOISE_TABLE)).add(u.add(0.5).mul(1.0 / NOISE_TABLE)))
    .grad(vec2(gx).mul(1.0 / NOISE_TABLE), vec2(gy).mul(1.0 / NOISE_TABLE));
});
const tableNoiseFine = Fn(([p]) => {
  const pv = vec2(p).toVar();
  const i = floor(pv).toVar();
  const f = pv.sub(i);
  const u = f.mul(f).mul(float(3.0).sub(f.mul(2.0))).toVar();
  const a = tableCell(i), b = tableCell(i.add(vec2(1.0, 0.0)));
  const c = tableCell(i.add(vec2(0.0, 1.0))), d = tableCell(i.add(vec2(1.0, 1.0)));
  return mix(mix(a, b, u.x), mix(c, d, u.x), u.y);
});

const bumpNormal = Fn(([height]) => {
  const h = float(height).toVar();
  const dpdx = positionView.dFdx();
  const dpdy = positionView.dFdy();
  const r1 = dpdy.cross(normalView);
  const r2 = normalView.cross(dpdx);
  const det = dpdx.dot(r1);
  const grad = det.sign().mul(h.dFdx().mul(r1).add(h.dFdy().mul(r2)));
  return det.abs().mul(normalView).sub(grad).normalize();
});

const 十六进制亮度 = (串) => {
  const 值 = 串.replace('#', '');
  const r = parseInt(值.slice(0, 2), 16) / 255, g = parseInt(值.slice(2, 4), 16) / 255, b = parseInt(值.slice(4, 6), 16) / 255;
  return Math.max(0.04, r * 0.2126 + g * 0.7152 + b * 0.0722);
};

const 族平铺米 = (族) => 贴图案据[族].平铺米;
const 墙面贴图坐标 = (族) => vec2(positionWorld.x.add(positionWorld.z), positionWorld.y).div(族平铺米(族));
const 地面贴图坐标 = (族) => positionWorld.xz.div(族平铺米(族));
const 盒贴图坐标 = (族) => mix(墙面贴图坐标(族), 地面贴图坐标(族), smoothstep(0.55, 0.85, abs(normalWorld.y)));

const 反照率调制 = (族, 坐标) => {
  if (!族有贴图(族, '反照率')) return vec3(1.0);
  const 采样 = 取族贴图节点(族, '反照率', 坐标);
  return 采样.rgb.mul(1.0 / 十六进制亮度(贴图案据[族].底色调)).clamp(0.45, 1.6);
};

const 贴图粗糙度 = (族, 坐标) => {
  const 据 = 贴图案据[族];
  if (!族有贴图(族, '粗糙度')) return float((据.粗糙度[0] + 据.粗糙度[1]) * 0.5);
  return 取族贴图节点(族, '粗糙度', 坐标).r.mul(据.粗糙度[1] - 据.粗糙度[0]).add(据.粗糙度[0]);
};

const 贴图金属度 = (族, 坐标) => {
  const 据 = 贴图案据[族];
  if (!族有贴图(族, '金属AO')) return float(据.金属度);
  return 取族贴图节点(族, '金属AO', 坐标).r.mul(float(1.0).sub(据.金属度)).add(据.金属度);
};

const 贴图遮蔽 = (族, 坐标) => {
  if (!族有贴图(族, '金属AO')) return float(1.0);
  return 取族贴图节点(族, '金属AO', 坐标).g;
};

const 贴图起伏 = (族, 坐标, 尺度) => {
  if (!族有贴图(族, '高度')) return float(0.0);
  return 取族贴图节点(族, '高度', 坐标).r.sub(0.5).mul(尺度);
};

export function 套贴图(mat, 族, 坐标, 选项 = {}) {
  const { 粗糙混合 = 0.45, 起伏尺度 = 贴图案据[族].起伏尺度, 法线混合 = 1.0 } = 选项;
  const 原色 = mat.colorNode;
  const 调制 = 反照率调制(族, 坐标);
  mat.colorNode = 原色 ? Fn(() => 原色.mul(调制))() : 调制.mul(color(贴图案据[族].底色调));
  if (族有贴图(族, '粗糙度')) {
    const 糙贴 = 贴图粗糙度(族, 坐标);
    const 原糙 = mat.roughnessNode;
    mat.roughnessNode = 原糙
      ? Fn(() => 原糙.mul(1.0 - 粗糙混合).add(糙贴.mul(粗糙混合)))()
      : 糙贴;
  }
  if (族有贴图(族, '高度')) {
    const 贴法 = bumpNormal(贴图起伏(族, 坐标, 起伏尺度));
    const 原法 = mat.normalNode;
    mat.normalNode = 原法
      ? Fn(() => 原法.add(贴法.sub(normalView).mul(法线混合)).normalize())()
      : 贴法;
  }
  if (贴图案据[族].金属度 > 0.1) {
    const 金属贴 = 贴图金属度(族, 坐标);
    mat.metalnessNode = 金属贴;
  }
  const 遮蔽 = 贴图遮蔽(族, 坐标);
  const 原遮蔽 = mat.aoNode;
  mat.aoNode = 原遮蔽 ? Fn(() => 原遮蔽.mul(遮蔽))() : 遮蔽;
  return mat;
}

const _贴图材质缓存 = new Map();

export function 创建贴图材质(族, 选项 = {}) {
  const { 底色 = null, 粗糙度 = null, 金属度 = null, 起伏尺度 = 贴图案据[族].起伏尺度, 名称 = null } = 选项;
  const 键 = `${族}_${底色}_${粗糙度}_${金属度}_${起伏尺度}`;
  const 已有 = _贴图材质缓存.get(键);
  if (已有) return 已有;
  const 据 = 贴图案据[族];
  const 糙 = 粗糙度 ?? (据.粗糙度[0] + 据.粗糙度[1]) * 0.5;
  const 金 = 金属度 ?? 据.金属度;
  const mat = new THREE.MeshStandardNodeMaterial({ metalness: 金, roughness: 糙 });
  mat.name = 名称 || `贴图-${族}`;
  const 坐标 = 盒贴图坐标(族);
  mat.colorNode = color(底色 ?? 据.底色调).mul(反照率调制(族, 坐标));
  mat.roughnessNode = 贴图粗糙度(族, 坐标);
  mat.normalNode = bumpNormal(贴图起伏(族, 坐标, 起伏尺度));
  if (金 > 0.1) mat.metalnessNode = 贴图金属度(族, 坐标);
  _贴图材质缓存.set(键, mat);
  return mat;
}

const lineAA = Fn(([coord, halfWidth]) => {
  const c = float(coord).toVar();
  const hw = float(halfWidth).toVar();
  const aa = fwidth(c).max(0.0001).toVar();
  const effHw = max(hw, aa.mul(0.5)).toVar();
  const cov = smoothstep(effHw.add(aa), effHw.sub(aa), abs(c));
  return cov.mul(min(float(1.0), hw.div(effHw)));
});

const gridLine = Fn(([coord, period, halfWidth]) => {
  const p = float(period).toVar();
  const g = float(coord).div(p).toVar();
  const d = float(0.5).sub(abs(fract(g).sub(0.5))).toVar();
  const aa = fwidth(g).max(0.0001).toVar();
  const hw = float(halfWidth).div(p).toVar();
  const effHw = max(hw, aa.mul(0.5)).toVar();
  const cov = smoothstep(effHw.add(aa), effHw.sub(aa), d);
  return cov.mul(min(float(1.0), hw.div(effHw)));
});

const 滤波器脉冲 = Fn(([x, a, b, w]) => {
  const p = float(x).toVar();
  const lo = float(a).toVar();
  const hi = float(b).toVar();
  const hw = max(float(w), 0.0001).mul(0.5).toVar();
  const integral = (t) => floor(t).mul(hi.sub(lo)).add(clamp(fract(t), lo, hi).sub(lo));
  return integral(p.add(hw)).sub(integral(p.sub(hw))).div(hw.mul(2.0));
}).setLayout({
  name: 'filteredPulse',
  type: 'float',
  inputs: [{ name: 'x', type: 'float' }, { name: 'a', type: 'float' }, { name: 'b', type: 'float' }, { name: 'w', type: 'float' }]
});

const boxCoverage = Fn(([x, a, b, s]) => {
  const xv = float(x).toVar();
  const sv = max(float(s), 0.001).toVar();
  return clamp(min(xv.add(sv), b).sub(max(xv.sub(sv), a)).div(sv.mul(2.0)), 0.0, 1.0);
}).setLayout({
  name: 'boxCoverage',
  type: 'float',
  inputs: [{ name: 'x', type: 'float' }, { name: 'a', type: 'float' }, { name: 'b', type: 'float' }, { name: 's', type: 'float' }]
});

const distantWindowLight = Fn(([grid, fw, probability, seed, lod]) => {
  const light = float(probability).toVar();
  If(城市统一量.uInteriorGlow.greaterThan(0.5).and(lod.greaterThan(0.0)), () => {
    const level = log2(max(max(fw.x, fw.y).mul(4.0), 2.0)).toVar();
    const scale = exp2(floor(level)).toVar();
    const cluster = (size) => {
      const p = grid.div(size).toVar();
      const width = fw.div(size).toVar();
      const lit = step(float(1.0).sub(probability), hash2D(floor(p).add(vec2(seed, 73.1))));
      const coverage = 滤波器脉冲(fract(p.x), 0.25, 0.75, width.x)
        .mul(滤波器脉冲(fract(p.y), 0.25, 0.75, width.y));
      return lit.mul(coverage).mul(4.0);
    };
    const clustered = mix(cluster(scale), cluster(scale.mul(2.0)), smoothstep(0.0, 1.0, fract(level)));
    light.assign(mix(probability, clustered, smoothstep(0.5, 1.2, 城市统一量.uInteriorGlow)));
  });
  return light;
});

const canyonSkyAONode = Fn(() => {
  const wp = positionWorld;
  const cp = 洛克里奇公园范围;
  const inParkX = smoothstep(cp.minX - 10.0, cp.minX + 20.0, wp.x).mul(float(1.0).sub(smoothstep(cp.maxX - 20.0, cp.maxX + 10.0, wp.x)));
  const inParkZ = smoothstep(cp.minZ - 10.0, cp.minZ + 30.0, wp.z).mul(float(1.0).sub(smoothstep(cp.maxZ - 30.0, cp.maxZ + 10.0, wp.z)));
  const inPark = inParkX.mul(inParkZ);

  const heightOpenness = smoothstep(0.0, 68.0, wp.y);
  const streetCrevice = smoothstep(0.0, 6.0, wp.y).mul(0.10).add(0.90);
  const canyonAO = mix(float(0.64), float(1.0), heightOpenness).mul(streetCrevice);
  return mix(canyonAO, float(1.0), inPark);
});

const _curtainWallCache = new Map();
const _preWarCache = new Map();

const _漫反射纹理缓存 = new Map();
let 各向异性上限 = 16;
function 取漫反射纹理(路径) {
  if (_漫反射纹理缓存.has(路径)) return _漫反射纹理缓存.get(路径);
  const 纹理 = new THREE.TextureLoader().load(路径);
  纹理.colorSpace = THREE.SRGBColorSpace;
  纹理.wrapS = 纹理.wrapT = THREE.RepeatWrapping;
  纹理.anisotropy = 各向异性上限;
  _漫反射纹理缓存.set(路径, 纹理);
  return 纹理;
}
export function 设置各向异性上限(上限) {
  各向异性上限 = Math.max(1, Math.floor(Number(上限) || 16));
  for (const 纹理 of _漫反射纹理缓存.values()) 纹理.anisotropy = 各向异性上限;
  if (_沥青贴图缓存) _沥青贴图缓存.anisotropy = 各向异性上限;
}

let 程序化贴图边长 = 512;
const 沥青贴图覆盖米 = 4.0;
const 铺装贴图覆盖米 = 2.6;
const 沥青贴图细频 = 128;
const 沥青贴图中频 = 32;
const 沥青贴图粗频 = 8;
const 沥青贴图大频 = 3;
const 沥青颗粒下限 = 0.34;
const 沥青颗粒增益 = 0.66;
let _沥青贴图缓存 = null;

function 平铺值噪声(边长, 频率, 种子) {
  const 网格 = new Float32Array(频率 * 频率);
  let 状态 = 种子 >>> 0;
  for (let i = 0; i < 网格.length; i++) {
    状态 ^= 状态 << 13; 状态 >>>= 0;
    状态 ^= 状态 >>> 17;
    状态 ^= 状态 << 5; 状态 >>>= 0;
    网格[i] = (状态 >>> 8) / 16777216;
  }
  const 输出 = new Float32Array(边长 * 边长);
  const 缩放 = 频率 / 边长;
  for (let y = 0; y < 边长; y++) {
    const fy = y * 缩放;
    const y0 = Math.floor(fy) % 频率;
    const y1 = (y0 + 1) % 频率;
    const ty = fy - Math.floor(fy);
    const sy = ty * ty * (3 - 2 * ty);
    for (let x = 0; x < 边长; x++) {
      const fx = x * 缩放;
      const x0 = Math.floor(fx) % 频率;
      const x1 = (x0 + 1) % 频率;
      const tx = fx - Math.floor(fx);
      const sx = tx * tx * (3 - 2 * tx);
      const a = 网格[y0 * 频率 + x0], b = 网格[y0 * 频率 + x1];
      const c = 网格[y1 * 频率 + x0], d = 网格[y1 * 频率 + x1];
      输出[y * 边长 + x] = (a + (b - a) * sx) * (1 - sy) + (c + (d - c) * sx) * sy;
    }
  }
  return 输出;
}

function 沥青程序化贴图() {
  if (_沥青贴图缓存) return _沥青贴图缓存;
  const 边长 = 程序化贴图边长;
  const 细 = 平铺值噪声(边长, 沥青贴图细频, 0x9e3779b9);
  const 中 = 平铺值噪声(边长, 沥青贴图中频, 0x85ebca6b);
  const 粗 = 平铺值噪声(边长, 沥青贴图粗频, 0xc2b2ae35);
  const 大 = 平铺值噪声(边长, 沥青贴图大频, 0x27d4eb2f);
  const 数据 = new Uint8Array(边长 * 边长 * 4);
  for (let i = 0; i < 边长 * 边长; i++) {
    const 颗粒 = 细[i] * 0.62 + 中[i] * 0.26 + 粗[i] * 0.12;
    const 斑驳 = 粗[i] * 0.45 + 大[i] * 0.55;
    数据[i * 4] = Math.round(Math.min(1, Math.max(0, 沥青颗粒下限 + 颗粒 * 沥青颗粒增益)) * 255);
    数据[i * 4 + 1] = Math.round(Math.min(1, Math.max(0, 细[i] * 0.55 + 中[i] * 0.45)) * 255);
    数据[i * 4 + 2] = Math.round(Math.min(1, Math.max(0, 斑驳 * 0.7 + 细[i] * 0.3)) * 255);
    数据[i * 4 + 3] = Math.round(Math.min(1, Math.max(0, 大[i])) * 255);
  }
  const 贴图 = new THREE.DataTexture(数据, 边长, 边长, THREE.RGBAFormat);
  贴图.wrapS = 贴图.wrapT = THREE.RepeatWrapping;
  贴图.magFilter = THREE.LinearFilter;
  贴图.minFilter = THREE.LinearMipmapLinearFilter;
  贴图.generateMipmaps = true;
  贴图.anisotropy = 各向异性上限;
  贴图.needsUpdate = true;
  _沥青贴图缓存 = 贴图;
  return 贴图;
}

const _程序化贴图采样节点 = [];

function 程序化贴图采样(uv节点) {
  const 节点 = texture(沥青程序化贴图(), uv节点);
  _程序化贴图采样节点.push(节点);
  return 节点;
}

export function 设置程序化贴图边长(边长) {
  const 目标 = Math.max(128, Math.min(2048, Math.floor(Number(边长) || 512)));
  if (目标 === 程序化贴图边长 && _沥青贴图缓存) return;
  程序化贴图边长 = 目标;
  if (!_沥青贴图缓存) return;
  const 旧贴图 = _沥青贴图缓存;
  _沥青贴图缓存 = null;
  const 新贴图 = 沥青程序化贴图();
  for (const 节点 of _程序化贴图采样节点) 节点.value = 新贴图;
  旧贴图.dispose?.();
}

export function 取程序化贴图边长() {
  return 程序化贴图边长;
}
const 树皮纹理 = () => 取漫反射纹理(资源地址('textures/bark-diffuse.jpg'));
const 抹灰纹理 = () => 取漫反射纹理(资源地址('textures/plaster-diffuse.jpg'));

const facadeNormalVertex = normalize(modelNormalMatrix.mul(normalLocal));
const facadeWorldNormal = varying(facadeNormalVertex, 'vFacadeWorldNormal').normalize();
const facadeAlongZ = varying(
  step(abs(facadeNormalVertex.z).sub(0.0001), abs(facadeNormalVertex.x)),
  'vFacadeAlongZ'
).setInterpolation(THREE.InterpolationSamplingType.FLAT, THREE.InterpolationSamplingMode.EITHER);

const evaluateApartmentInterior = Fn(([uCoord, vCoord, winUV, cellId, winWNode, floorHNode, seedNode, warmthNode, litProbNode, fwNode, drapeFwNode]) => {
  const u = float(uCoord).toVar();
  const v = float(vCoord).toVar();
  const wUV = vec2(winUV).toVar();
  const cid = vec2(cellId).toVar();
  const wW = float(winWNode).toVar();
  const fH = float(floorHNode).toVar();

  const floorIdx = floor(v.div(fH)).toVar();
  const fHash1 = fract(sin(floorIdx.mul(41.3).add(seedNode)).mul(43758.5453));
  const fHash2 = fract(sin(floorIdx.mul(73.7).add(seedNode.mul(1.7))).mul(43758.5453));
  const roomBays = mix(float(2.0), float(3.0), step(0.5, fHash1)).toVar();
  const roomPhase = floor(fHash2.mul(roomBays)).toVar();

  const gridU = u.div(wW);
  const roomU = gridU.add(roomPhase).div(roomBays).toVar();
  const roomIdx = floor(roomU).toVar();
  const roomId = vec2(roomIdx, floorIdx).toVar();

  const roomW = wW.mul(roomBays).toVar();
  const roomH = fH.mul(0.92).toVar();
  const setback = float(0.12);
  const depth = roomH.mul(1.55).toVar();

  const originX = fract(roomU).sub(0.5).mul(roomW).toVar();
  const originY = wUV.y.sub(0.46).mul(roomH.mul(0.62)).toVar();

  const rayWorld = normalize(positionWorld.sub(cameraPosition)).toVar();
  const tSign = mix(sign(facadeWorldNormal.z).negate(), sign(facadeWorldNormal.x), facadeAlongZ);
  const dirX = dot(rayWorld, vec3(facadeWorldNormal.z.negate(), 0.0, facadeWorldNormal.x).mul(tSign)).toVar();
  const dirY = rayWorld.y.toVar();
  const dirZ = max(abs(dot(rayWorld, facadeWorldNormal)), 0.05).toVar();

  const halfW = roomW.mul(0.5).toVar();
  const halfH = roomH.mul(0.5).toVar();
  const tFarX = halfW.sub(originX.mul(sign(dirX))).div(max(abs(dirX), 0.0001)).toVar();
  const tFarY = halfH.sub(originY.mul(sign(dirY))).div(max(abs(dirY), 0.0001)).toVar();
  const tFarZ = setback.add(depth).div(dirZ).toVar();
  const t = min(min(tFarX, tFarY), tFarZ).toVar();
  const hit = vec3(originX.add(dirX.mul(t)), originY.add(dirY.mul(t)), dirZ.mul(t)).toVar();

  const q = clamp(
    vec3(
      hit.x.div(roomW).add(0.5),
      hit.y.div(roomH).add(0.5),
      hit.z.sub(setback).div(depth)
    ),
    vec3(0.0),
    vec3(1.0)
  ).toVar();

  const onBack = step(tFarZ, tFarX).mul(step(tFarZ, tFarY)).toVar();
  const isYPlane = step(tFarY, tFarX).mul(step(tFarY, tFarZ)).toVar();
  const onCeil = isYPlane.mul(step(0.0, dirY)).toVar();
  const onFloor = isYPlane.mul(float(1.0).sub(step(0.0, dirY))).toVar();

  const seed1 = hash2D(roomId.add(vec2(seedNode, 19.4))).toVar();
  const seed2 = hash2D(roomId.add(vec2(seedNode.mul(1.9), 83.1))).toVar();
  const seed3 = hash2D(roomId.add(vec2(63.2, seedNode.mul(0.7)))).toVar();
  const lod = smoothstep(0.3, 0.8, max(fwNode.x, fwNode.y)).toVar();
  const litRoom = step(float(1.0).sub(litProbNode), seed3).toVar();
  const lit = mix(litRoom, 1.0, lod).toVar();

  const warmLight = mix(color(0xffb845), color(0xffe49c), seed1);
  const coolLight = mix(color(0xdfe8ff), color(0x9fb6ff), seed2);
  const lightCol = mix(coolLight, warmLight, step(float(1.0).sub(warmthNode), seed2)).toVar();

  const 抹灰 = texture(抹灰纹理(), vec2(q.z, q.y)).rgb;
  const wallBase = mix(mix(mix(color(0x9a8b73), color(0x6f7a82), seed1), color(0xb9ad97), seed2.mul(0.6)), 抹灰, float(1.0).sub(lod)).toVar();
  const wallCol = mix(wallBase, wallBase.mul(0.5), smoothstep(0.06, 0.04, q.y)).toVar();

  const seam = step(0.92, fract(q.x.mul(7.0)));
  const boards = mix(color(0x4a3320), color(0x6a4c30), seed1).mul(float(1.0).sub(seam.mul(0.3)));
  const rug = mix(color(0x7a3b32), color(0x3a5760), seed2);
  const inRug = step(abs(q.x.sub(0.5)), 0.28).mul(step(abs(q.z.sub(0.58)), 0.25));
  const floorCol = mix(boards, rug, inRug.mul(0.88)).toVar();

  const lamp = smoothstep(0.18, 0.11, length(vec2(q.x.sub(0.5), q.z.sub(0.5)))).mul(float(1.0).sub(lod));
  const ceilBase = mix(wallBase, color(0xe8e2d5), 0.28);
  const ceilCol = mix(ceilBase, lightCol.mul(mix(float(0.85), float(3.8), lit)), lamp).toVar();

  const doorX = mix(float(0.24), float(0.76), seed1);
  const doorCol = mix(color(0x5a4631), color(0x39383c), step(0.5, seed2));
  const inDoor = step(abs(q.x.sub(doorX)), 0.09).mul(step(abs(q.y.sub(0.34)), 0.34));
  const picX = mix(float(0.72), float(0.28), step(0.5, seed1));
  const inPicFrame = step(abs(q.x.sub(picX)), 0.085).mul(step(abs(q.y.sub(0.56)), 0.095));
  const inPicCanvas = step(abs(q.x.sub(picX)), 0.065).mul(step(abs(q.y.sub(0.56)), 0.075));
  const picCol = mix(color(0x2c3a4a), color(0x7a5a3a), fract(seed1.add(seed2)));
  const backWithDoor = mix(wallCol, doorCol, inDoor);
  const backWithFrame = mix(backWithDoor, color(0x141210), inPicFrame);
  const backCol = mix(backWithFrame, picCol, inPicCanvas).toVar();

  const shellCol = mix(mix(mix(wallCol, floorCol, onFloor), ceilCol, onCeil), backCol, onBack).toVar();

  const aoX = smoothstep(0.0, 0.16, q.x).mul(smoothstep(0.0, 0.16, float(1.0).sub(q.x))).toVar();
  const aoY = smoothstep(0.0, 0.16, q.y).mul(smoothstep(0.0, 0.16, float(1.0).sub(q.y))).toVar();
  const aoZ = smoothstep(0.0, 0.16, q.z).mul(smoothstep(0.0, 0.16, float(1.0).sub(q.z))).toVar();
  const edgeAO = mix(mix(aoY.mul(aoZ), aoX.mul(aoZ), isYPlane), aoX.mul(aoY), onBack);
  const shellAO = mix(float(0.66), float(1.0), edgeAO);
  const falloff = mix(float(1.0), float(0.42), q.z);
  const shadedRoom = shellCol.mul(shellAO).mul(falloff).toVar();

  const cUVx = clamp(wUV.x.add(dirX.div(dirZ).mul(0.06)), 0.0, 1.0).toVar();
  const wSeed1 = hash2D(cid.add(vec2(seedNode.mul(0.8), 41.2))).toVar();
  const wSeed2 = hash2D(cid.add(vec2(17.9, seedNode.mul(1.3)))).toVar();

  const sL = smoothstep(0.18, 1.0, wSeed1);
  const sR = smoothstep(0.18, 1.0, wSeed2);
  const lw = sL.mul(sL).mul(0.48); 
  const rw = sR.mul(sR).mul(0.48); 
  const cFw = float(drapeFwNode).toVar();
  const drapeAA = cFw.add(0.015).toVar();
  const inLeftDrape = smoothstep(lw.add(drapeAA), lw.sub(drapeAA), cUVx).mul(step(0.03, lw));
  const inRightDrape = smoothstep(float(1.0).sub(rw).sub(drapeAA), float(1.0).sub(rw).add(drapeAA), cUVx).mul(step(0.03, rw));
  const inDrape = mix(clamp(max(inLeftDrape, inRightDrape), 0.0, 1.0), 0.29, lod).toVar(); 

  const pick = fract(seed1.mul(5.7)).mul(5.0);
  const sw0 = mix(color(0xcabfa6), color(0xd8cdb8), seed2);
  const sw1 = mix(color(0x8a7a64), color(0x9b8c72), seed2);
  const sw2 = mix(color(0x5f7079), color(0x6f818b), seed2);
  const sw3 = mix(color(0x6c7558), color(0x79835f), seed2);
  const sw4 = mix(color(0x8c5a44), color(0x9a6a52), seed2);
  const fabric = mix(
    mix(mix(mix(sw0, sw1, step(1.0, pick)), sw2, step(2.0, pick)), sw3, step(3.0, pick)),
    sw4,
    step(4.0, pick)
  );
  const pleatWave = sin(cUVx.mul(48.0).add(wSeed1.mul(6.28))).mul(float(1.0).sub(smoothstep(0.6, 1.6, cFw.mul(48.0))));
  const pleat = pleatWave.mul(0.205).add(0.945);
  const drapeCol = fabric.mul(pleat).mul(0.92).toVar();

  const bestCol = mix(shadedRoom, drapeCol, inDrape);
  const bestEmit = mix(float(1.0), float(0.20), inDrape);
  const roomWarmth = mix(vec3(1.0), lightCol, lit.mul(0.85));
  const finalRoomCol = bestCol.mul(roomWarmth).mul(mix(float(0.85), float(1.35), lit));

  const distantLit = distantWindowLight(vec2(gridU, v.div(fH)), fwNode, litProbNode, seedNode, lod);
  return vec4(finalRoomCol, mix(litRoom, distantLit, lod).mul(bestEmit));
});

const interiorDrapeFootprint = Fn(([winUV]) => {
  const rayWorld = normalize(positionWorld.sub(cameraPosition));
  const tSign = mix(sign(facadeWorldNormal.z).negate(), sign(facadeWorldNormal.x), facadeAlongZ);
  const dirX = dot(rayWorld, vec3(facadeWorldNormal.z.negate(), 0.0, facadeWorldNormal.x).mul(tSign));
  const dirZ = max(abs(dot(rayWorld, facadeWorldNormal)), 0.05);
  return fwidth(clamp(vec2(winUV).x.add(dirX.div(dirZ).mul(0.06)), 0.0, 1.0));
});

function apartmentInteriorBehind(coverage, uCoord, vCoord, winUV, cellId, winW, floorH, seed, warmth, litProb, fw) {
  const drapeFootprint = interiorDrapeFootprint(winUV);
  return Fn(() => {
    const fwv = vec2(fw).toVar();
    const drapeFw = float(drapeFootprint).toVar();
    const room = vec4(0.0).toVar();
    If(coverage.greaterThan(0.0), () => {
      room.assign(evaluateApartmentInterior(uCoord, vCoord, winUV, cellId, winW, floorH, seed, warmth, litProb, fwv, drapeFw));
    });
    return room;
  })();
}

const 墙面种类表 = { shop: 0, front: 1, rear: 2, lotLine: 3 };

function facadeCell(windowWidth, floorHeight, boxLocal, cornerPier = 0, footprintLocal = false) {
  const nWall = boxLocal ? normalGeometry : facadeWorldNormal;
  const nW = abs(nWall);
  const isRoof = step(0.75, nW.y);
  const alongZ = boxLocal ? step(nW.z, nW.x) : facadeAlongZ;
  let uCoord = mix(positionWorld.x, positionWorld.z, alongZ);
  let bayWidth = float(windowWidth);
  let gridU = uCoord.div(bayWidth);
  let inPier = float(0.0);
  let kind = float(墙面种类表.front);
  let tone = float(0.5);
  let wallS = float(0.0);
  let wallW = float(1.0);
  let wallH = float(1.0);
  let exposedHeight = float(1.0);
  let fromTop = float(0.0);
  let boxSeed = float(0.0);

  if (boxLocal) {
    const box = attribute('box', 'vec4'); 
    const wall = footprintLocal ? attribute('facadeWall', 'vec3') : null;
    const wallWidth = footprintLocal ? box.x : mix(box.x, box.z, alongZ);
    if (footprintLocal) kind = wall.z;
    tone = fract(box.w).sub(0.1).div(0.8);
    boxSeed = floor(box.w);
    const wallSeed = floor(box.w.add(dot(nWall, vec3(17.0, 0.0, 37.0))));
    const along = footprintLocal ? wall.x : mix(positionGeometry.x, positionGeometry.z, alongZ).add(0.5); 
    wallW = wallWidth;
    const flip = mix(step(nWall.z, 0.0), step(0.0, nWall.x), alongZ);
    wallS = mix(along, float(1.0).sub(along), flip).mul(wallWidth);
    wallH = box.y;
    exposedHeight = footprintLocal ? box.z : box.y;
    fromTop = footprintLocal ? wall.y : float(0.5).sub(positionGeometry.y).mul(box.y);
    if (cornerPier > 0) {
      const pier = min(float(cornerPier), wallWidth.mul(0.2));
      const inner = wallWidth.sub(pier.mul(2.0));
      const bays = max(floor(inner.div(windowWidth).add(0.5)), 1.0);
      const s = along.mul(wallWidth); 
      bayWidth = inner.div(bays);
      gridU = s.sub(pier).div(bayWidth).add(wallSeed);
      inPier = float(1.0).sub(step(pier, s).mul(step(s, wallWidth.sub(pier))));
    } else {
      const bays = max(floor(wallWidth.div(windowWidth).add(0.5)), 1.0);
      bayWidth = wallWidth.div(bays);
      gridU = along.mul(bays).add(wallSeed);
    }
    uCoord = gridU.mul(bayWidth);
  }

  const vCoord = positionWorld.y;
  const gridV = vCoord.div(floorHeight);
  const cellId = vec2(floor(gridU), floor(gridV));
  const cellUV = vec2(fract(gridU), fract(gridV));
  const fw = vec2(fwidth(gridU), fwidth(gridV));

  const floor0 = step(0.0, gridV).mul(float(1.0).sub(step(1.0, gridV)));
  const wall = float(1.0).sub(isRoof);
  const isGroundFloor = floor0.mul(float(1.0).sub(step(墙面种类表.shop + 0.5, kind)));
  const blank = step(墙面种类表.lotLine - 0.5, kind).mul(wall);
  const back = step(墙面种类表.rear - 0.5, kind).mul(wall);
  const 台基 = float(1.0).sub(step(首层窗台高, vCoord));
  const baseWall = floor0.sub(isGroundFloor).mul(float(1.0).sub(back)).mul(wall).mul(台基);
  let partial = float(0.0);
  let coping = float(0.0);
  if (boxLocal) {
    const top = vCoord.add(fromTop);
    const floorBase = floor(gridV).mul(floorHeight);
    const belowTop = step(floorBase.add(floorHeight), top.add(0.05));
    const whole = footprintLocal ? belowTop : step(top.sub(wallH).sub(0.05), floorBase).mul(belowTop);
    partial = float(1.0).sub(whole).mul(wall);
    coping = float(1.0).sub(step(0.32, fromTop)).mul(wall);
  }
  const solid = max(max(inPier.mul(float(1.0).sub(isGroundFloor)), blank), max(partial, baseWall));
  return {
    isRoof, uCoord, vCoord, gridV, cellId, cellUV, fw, bayWidth, isGroundFloor, solid, back, blank, tone,
    wallS, wallW, wallH, exposedHeight, fromTop, boxSeed, partial, coping, kind
  };
}

let _storefrontSignTexture;

function getStorefrontSignTexture() {
  if (_storefrontSignTexture) return _storefrontSignTexture;
  const labels = 橱窗招牌槽位.map((槽位) => 广告文案(槽位));
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 512;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#fff';
  ctx.font = '600 32px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  labels.forEach((label, i) => ctx.fillText(label, 256, i * 64 + 32, 464));
  _storefrontSignTexture = new THREE.CanvasTexture(canvas);
  return _storefrontSignTexture;
}

function createStorefront(facade, seed, local) {
  const { wallS, wallW, boxSeed, uCoord, vCoord, isGroundFloor, isRoof, solid, coping } = facade;
  const width = local ? wallW.div(max(floor(wallW.div(7.5).add(0.5)), 1)) : float(7.5);
  const horizontal = local ? wallS : uCoord.mul(mix(sign(facadeWorldNormal.z), sign(facadeWorldNormal.x).negate(), facadeAlongZ));
  const grid = horizontal.div(width);
  const x = fract(grid).mul(width), y = vCoord;
  const fw = vec2(fwidth(grid).mul(width), fwidth(y)).toVar();
  const mask = isGroundFloor.mul(float(1).sub(max(max(solid, isRoof), coping))).mul(step(2.4, width));
  const 近处细节 = float(1).sub(smoothstep(0.06, 0.22, max(fw.x, fw.y)));
  const id = vec2(floor(grid), boxSeed.add(seed));
  const choice = hash2D(id.add(vec2(3.1, 17.2)));
  const lit = step(0.28, hash2D(id.add(vec2(37.1, 9.8))));
  const band = (p, a, b, w) => boxCoverage(p, a, b, w.mul(0.5));
  const doorX = mix(float(0.24), width.sub(1.36), step(0.5, choice));
  const door = band(x, doorX, doorX.add(1.12), fw.x);
  const doorPane = band(x, doorX.add(0.06), doorX.add(1.06), fw.x).mul(band(y, 0.32, 2.42, fw.y));
  const display = band(x, 0.18, width.sub(0.18), fw.x).mul(band(y, 0.58, 2.88, fw.y));
  const transom = band(y, 2.46, 2.52, fw.y);
  const glass = max(display.mul(float(1).sub(max(door, transom))), doorPane)
    .add(display.mul(door).mul(band(y, 2.52, 2.88, fw.y))).clamp(0, 1);
  const handle = band(x, doorX.add(0.85), doorX.add(0.89), fw.x).mul(band(y, 1.05, 1.46, fw.y));
  const kickplate = door.mul(band(y, 0.23, 0.32, fw.y));
  const metal = max(handle, kickplate);
  const glazing = glass.mul(float(1).sub(handle));
  const paint = mix(mix(color(0x263831), color(0x463b30), step(0.38, choice)), color(0x242a32), step(0.72, choice));
  const signWidth = min(width.mul(0.82), 5.5);
  const signU = x.sub(width.mul(0.5)).div(signWidth).add(0.5);
  const signUV = vec2(signU, y.sub(2.96).div(0.6));
  const signLod = log2(max(fw.x.mul(512).div(signWidth), fw.y.mul(64 / 0.6)));
  const signMask = band(signUV.x, 0, 1, fw.x.div(signWidth))
    .mul(band(signUV.y, 0, 1, fw.y.div(0.6))).mul(float(1).sub(smoothstep(4, 6, signLod)));
  const signInk = Fn(() => {
    const ink = float(0).toVar();
    If(mask.mul(signMask).greaterThan(0.001), () => {
      const atlasUV = vec2(signUV.x.clamp(0, 1), float(1).sub(floor(choice.mul(8)).add(float(1).sub(signUV.y.clamp(0, 1))).div(8)));
      ink.assign(texture(getStorefrontSignTexture(), atlasUV).level(signLod.clamp(0, 5)).a.mul(signMask));
    });
    return ink;
  })().toVar();
  const 招牌面板 = Fn(() => {
    const 列数 = 贴图集据.招牌.列, 行数 = 贴图集据.招牌.行, 总格 = 列数 * 行数;
    const 格号 = floor(choice.mul(总格)).min(总格 - 1);
    const 列号 = mod(格号, 列数);
    const 行号 = floor(格号.div(列数));
    const 局部 = vec2(signUV.x.clamp(0.0, 1.0), signUV.y.clamp(0.0, 1.0));
    const 面板UV = vec2(
      列号.div(列数).add(局部.x.div(列数)),
      float(1.0).sub(行号.add(1.0).sub(局部.y).div(行数))
    );
    return 取图集节点('招牌', 面板UV).rgb;
  })();
  const 招牌底漆 = mix(paint, 招牌面板, signMask.mul(0.62));
  const frame = mix(mix(招牌底漆, color(0x92958d), metal), color(0xe0d7bb), signInk);

  const interior = Fn(() => {
    const result = vec4(0).toVar();
    If(mask.greaterThan(0.001), () => {
      const light = mix(color(0xffd49a), color(0xe0edee), step(0.58, choice));
      const room = color(0x343330).toVar();
      const fixture = float(0).toVar();
      const detail = float(1).sub(smoothstep(0.06, 0.20, max(fw.x, fw.y)));
      If(detail.greaterThan(0.001).and(glazing.greaterThan(0.001)), () => {
        const ray = positionWorld.sub(cameraPosition);
        const normal = facadeWorldNormal;
        const inward = max(abs(dot(ray, normal)), 0.1);
        const dx = dot(ray, vec3(normal.z, 0, normal.x.negate())).div(inward);
        const dy = ray.y.div(inward);
        const ox = x.sub(width.mul(0.5)), oy = y.sub(1.55);
        const tx = width.mul(0.5).sub(ox.mul(sign(dx))).div(max(abs(dx), 0.001));
        const ty = float(1.55).sub(oy.mul(sign(dy))).div(max(abs(dy), 0.001));
        const depth = min(min(tx, ty), 3.6);
        const px = x.add(dx.mul(depth)), py = y.add(dy.mul(depth));
        const onSide = step(tx, min(ty, 3.6));
        const onHorizontal = step(ty, min(tx, 3.6));
        const ceiling = onHorizontal.mul(step(0, dy));
        const floorMask = onHorizontal.mul(float(1).sub(step(0, dy)));
        const back = float(1).sub(max(onSide, onHorizontal));
        const roomFw = fw.mul(float(1).add(float(3.6).div(inward)));
        const shelfY = py.div(0.55);
        const shelves = 滤波器脉冲(fract(shelfY), 0.05, 0.13, roomFw.y.div(0.55))
          .mul(band(py, 0.5, 2.3, roomFw.y)).mul(band(px, 0.3, width.sub(0.3), roomFw.x)).mul(back);
        const goodsX = px.div(0.28);
        const goodsSeed = hash2D(vec2(floor(goodsX), floor(shelfY)).add(choice.mul(31)));
        const goods = 滤波器脉冲(fract(goodsX), 0.12, 0.88, roomFw.x.div(0.28))
          .mul(滤波器脉冲(fract(shelfY), 0.14, goodsSeed.mul(0.28).add(0.5), roomFw.y.div(0.55)))
          .mul(band(py, 0.5, 2.3, roomFw.y)).mul(back).mul(step(0.3, choice));
        const wall = mix(color(0x716557), color(0x596462), choice);
        const shell = mix(mix(wall, color(0x33302b), floorMask), color(0x9b9689), ceiling);
        const stock = mix(color(0x88654a), color(0x617b80), goodsSeed);
        const stocked = mix(mix(shell, stock, goods), color(0x30251b), shelves);
        const displayX = x.add(dx.mul(1.3)), displayY = y.add(dy.mul(1.3));
        const counter = band(displayY, 0.65, 1.10, fw.y.mul(1.5))
          .mul(band(displayX, 0.2, width.sub(0.2), fw.x.mul(1.5))).mul(step(1.3, depth)).mul(float(1).sub(door));
        const furnished = mix(stocked, color(0x453a2d), counter.mul(0.82));
        const edgeShade = smoothstep(0, 0.5, min(px, width.sub(px))).mul(0.35).add(0.65);
        room.assign(mix(room, furnished.mul(edgeShade).mul(mix(0.58, 1, lit)), detail));
        const lamp = band(px, width.mul(0.18), width.mul(0.82), roomFw.x)
          .mul(band(depth, 0.65, 0.82, roomFw.y)).mul(ceiling);
        const backLight = band(py, 2.45, 2.52, roomFw.y).mul(back)
          .mul(band(px, 0.5, width.sub(0.5), roomFw.x));
        fixture.assign(max(lamp, backLight).mul(detail));
      });
      const view = normalize(cameraPosition.sub(positionWorld));
      const fresnel = pow(clamp(float(1).sub(abs(dot(view, facadeWorldNormal))), 0, 1), 2);
      const glassColorBase = room.mul(light).mul(mix(0.35, 0.95, lit));
      const 远景反射 = fresnel.mul(0.65).add(0.10).mul(mix(float(0.42), float(1.0), 近处细节));
      const 远处店面色 = mix(glassColorBase, frame.mul(0.78), float(1.0).sub(近处细节).mul(0.45));
      const glassColor = mix(远处店面色, 城市统一量.uSkyHorizonColor, 远景反射);
      result.assign(vec4(mix(glassColor, light, fixture.mul(lit)), lit.mul(float(0.55).add(fixture.mul(2.2))).mul(float(1).sub(fresnel.mul(0.8)))));
    });
    return result;
  })().toVar();

  return {
    mask,
    color: mix(frame, interior.rgb, glazing),
    emissive: interior.rgb.mul(interior.a).mul(glazing).add(color(0xe0d7bb).mul(signInk).mul(lit).mul(0.12)).mul(招牌夜光增益()),
    roughness: mix(float(0.58), float(0.14).add(float(1).sub(smoothstep(0.3, 0.9, y)).mul(0.16)), glazing),
    relief: float(1).sub(glazing).mul(0.008).add(handle.mul(0.004))
  };
}

function createBuildingEntrance(facade, trim, local, modern = false) {
  const { wallS, wallW, wallH, fromTop, boxSeed, uCoord, vCoord, back, isRoof, coping, kind } = facade;
  const width = local ? wallW.div(max(floor(wallW.div(28).add(0.5)), 1)) : float(28);
  const horizontal = local ? wallS : uCoord.mul(mix(sign(facadeWorldNormal.z), sign(facadeWorldNormal.x).negate(), facadeAlongZ));
  const grid = horizontal.div(width);
  const x = fract(grid).sub(0.5).mul(width), y = vCoord.sub(0.22);
  const fw = vec2(fwidth(horizontal), fwidth(vCoord)).toVar();
  const band = (p, a, b, w) => boxCoverage(p, a, b, w.mul(0.5));
  const doubleDoor = step(modern ? 5 : 18, width);
  const halfWidth = min(mix(0.56, 0.95, doubleDoor), width.mul(0.5).sub(0.28));
  const height = local ? min(2.48, vCoord.add(fromTop).sub(0.74)) : float(2.48);
  const grounded = local ? float(1).sub(step(0.35, vCoord.add(fromTop).sub(wallH))) : float(1);
  const mask = band(x, halfWidth.add(0.20).negate(), halfWidth.add(0.20), fw.x)
    .mul(band(y, 0, height.add(0.20), fw.y)).mul(grounded).mul(step(墙面种类表.shop + 0.5, kind))
    .mul(float(1).sub(max(max(back, isRoof), coping))).mul(step(1.3, width)).mul(step(1.7, height)).toVar();
  const recess = band(x, halfWidth.add(0.07).negate(), halfWidth.add(0.07), fw.x)
    .mul(band(y, 0.06, height.add(0.07), fw.y));
  const leaf = band(x, halfWidth.negate(), halfWidth, fw.x).mul(band(y, 0.10, height, fw.y));
  const leafX = mix(x, abs(x).sub(halfWidth.mul(0.5)), doubleDoor);
  const leafWidth = mix(halfWidth, halfWidth.mul(0.5), doubleDoor);
  const inset = band(leafX, leafWidth.sub(0.10).negate(), leafWidth.sub(0.10), fw.x);
  const glass = inset.mul(band(y, height.mul(0.48), height.sub(0.16), fw.y)).mul(leaf);
  const panel = inset.mul(band(y, 0.25, height.mul(0.40), fw.y)).mul(leaf);
  const handleX = mix(halfWidth.sub(0.13), float(0.12), doubleDoor);
  const handle = band(mix(x, abs(x), doubleDoor), handleX.sub(0.02), handleX.add(0.02), fw.x)
    .mul(band(y, 0.98, 1.34, fw.y)).mul(leaf);
  const seam = band(x, -0.018, 0.018, fw.x).mul(doubleDoor).mul(leaf);
  const glazing = glass.mul(float(1).sub(max(handle, seam)));
  const colorNode = Fn(() => {
    const result = vec3(0).toVar();
    If(mask.greaterThan(0.001), () => {
      const choice = hash2D(vec2(boxSeed, floor(grid)));
      const paint = modern ? color(0x282d32) : mix(color(0x49372a), color(0x263d33), step(0.5, choice));
      const door = mix(mix(paint, paint.mul(0.62), panel), color(0x14191c), seam);
      const view = normalize(cameraPosition.sub(positionWorld));
      const fresnel = pow(float(1).sub(abs(dot(view, facadeWorldNormal))).clamp(0, 1), 2);
      const glassColor = mix(color(0x23302c), 城市统一量.uSkyHorizonColor, fresnel.mul(0.5).add(0.10));
      const doorColor = mix(mix(door, glassColor, glazing), color(0xa6a69b), handle);
      result.assign(mix(mix(trim.mul(0.85), color(0x101515), recess), doorColor, leaf));
    });
    return result;
  })();
  return {
    mask,
    color: colorNode,
    emissive: color(0xffd6a0).mul(glazing).mul(0.09).mul(招牌夜光增益()),
    roughness: mix(mix(0.72, 0.43, leaf), 0.16, max(glazing, handle)),
    relief: recess.mul(-0.025).add(leaf.mul(0.009)).sub(panel.mul(0.004)).add(handle.mul(0.012))
  };
}

function 创建幕墙材质(opts = {}) {
  const {
    glassTint = 0x162c42,
    frameTint = 0x26323e,
    windowWidth = 立面参数表.幕墙.窗宽,
    floorHeight = 立面参数表.幕墙.层高,
    mullionThickness = 立面参数表.幕墙.窗框,
    spandrelRatio = 立面参数表.幕墙.楼板带,
    litProbability = 0.36,
    warmth = 0.62,
    reflectivity = 0.92,
    seed = 1.0,
    boxLocal = false,
    footprintLocal = false
  } = opts;

  const cacheKey = `${glassTint}_${frameTint}_${windowWidth}_${floorHeight}_${litProbability}_${warmth}_${reflectivity}_${seed}_${boxLocal}_${footprintLocal}`;
  if (_curtainWallCache.has(cacheKey)) {
    return _curtainWallCache.get(cacheKey);
  }

  const mat = new THREE.MeshStandardNodeMaterial({
    metalness: 0.72,
    roughness: 0.12
  });
  mat.name = '立面-幕墙';

  mat.userData.材质族 = { 族: '金属', 法线强度: 0.16, 粗糙度: 0.36, 金属度: 0.82 };
  mat.userData.立面风格 = '幕墙';

  const cGlass = uniform(new THREE.Color(glassTint));
  const cFrame = uniform(new THREE.Color(frameTint));
  const uWindowWidth = uniform(windowWidth);
  const uFloorHeight = uniform(floorHeight);
  const uLitProbability = uniform(litProbability);
  const uWarmth = uniform(warmth);
  const uReflectivity = uniform(reflectivity);
  const uSeed = uniform(seed);
  const cCanyonBounce = color(0xe89c68);

  mat.aoNode = canyonSkyAONode();

  const facade = facadeCell(uWindowWidth, uFloorHeight, boxLocal || footprintLocal, 0, footprintLocal);
  const { isRoof, uCoord, vCoord, gridV, cellId, cellUV, fw, bayWidth, solid, coping } = facade;
  const winUV = clamp(
    vec2(
      cellUV.x.sub(mullionThickness).div(max(0.01, 1.0 - 2.0 * mullionThickness)),
      cellUV.y.sub(spandrelRatio).div(max(0.01, 1.0 - spandrelRatio - mullionThickness))
    ),
    vec2(0.0),
    vec2(1.0)
  );
  const 距相机 = length(positionWorld.sub(cameraPosition)).toVar();
  const 远块尺度 = exp2(floor(log2(max(float(1.0), max(fw.x, fw.y).mul(9.0))).add(0.9999)));
  const 远块 = 滤波器脉冲(fract(cellUV.x.div(远块尺度)), 0.24, 0.76, fw.x.div(远块尺度))
    .mul(滤波器脉冲(fract(cellUV.y.div(远块尺度.mul(0.75))), 0.22, 0.78, fw.y.div(远块尺度.mul(0.75))));
  const 远化 = smoothstep(float(0.06), float(0.16), max(fw.x, fw.y))
    .mul(smoothstep(float(远景窗块启用距离), float(远景窗块满额距离), 距相机));
  const isGlassPane = mix(
    滤波器脉冲(cellUV.x, mullionThickness * 0.5, 1.0 - mullionThickness * 0.5, fw.x)
      .mul(滤波器脉冲(cellUV.y, spandrelRatio + 0.015, 1.0 - mullionThickness * 0.5, fw.y)),
    远块,
    远化
  ).mul(float(1.0).sub(isRoof)).mul(float(1.0).sub(solid)).mul(float(1.0).sub(coping));
  const aptRoom = apartmentInteriorBehind(isGlassPane, uCoord, vCoord, winUV, cellId, bayWidth, uFloorHeight, uSeed, uWarmth, uLitProbability.mul(0.65), fw);
  const storefront = createStorefront(facade, uSeed, boxLocal || footprintLocal);
  const entrance = createBuildingEntrance(facade, cFrame, boxLocal || footprintLocal, true);
  const floorIdx = floor(gridV);
  const isMechFloor = float(1.0).sub(step(1.0, mod(floorIdx.add(uSeed), 16.0))).mul(step(4.0, floorIdx));

  mat.colorNode = Fn(() => {
    const louverStripes = sin(vCoord.mul(22.0)).mul(0.5).add(0.5);

    const paneRandX = hash2D(cellId.add(vec2(uSeed, 3.7))).sub(0.5);
    const paneRandY = hash2D(cellId.add(vec2(11.3, uSeed))).sub(0.5);
    const pillowBowX = cellUV.x.sub(0.5).mul(0.11).add(paneRandX.mul(0.09));
    const pillowBowY = cellUV.y.sub(0.55).mul(0.11).add(paneRandY.mul(0.09));

    const sunDir = normalize(城市统一量.uSkySunDir);
    const viewDir = normalize(cameraPosition.sub(positionWorld));
    const nPane = normalize(normalWorldGeometry.add(vec3(pillowBowX, pillowBowY, pillowBowX.negate())));
    const reflectDir = reflect(viewDir.negate(), nPane);

    const fresnel = pow(clamp(float(1.0).sub(abs(dot(viewDir, nPane))), 0.0, 1.0), 3.2);
    const reflectElev = clamp(reflectDir.y.mul(0.65).add(0.38), 0.0, 1.0);

    const refAzimuth = uCoord.mul(0.045).add(reflectDir.x.mul(3.8)).add(reflectDir.z.mul(3.8));
    const neighborTowerH = hash2D(vec2(floor(refAzimuth.mul(2.4)), uSeed)).mul(0.46).add(0.16);
    const elevAA = fwidth(reflectElev).add(0.004);
    const inReflectedTower = smoothstep(neighborTowerH.add(elevAA), neighborTowerH.sub(elevAA), reflectElev);
    const refCols = refAzimuth.mul(15.0);
    const refRows = reflectElev.mul(30.0);
    const refWinGrid = 滤波器脉冲(fract(refCols), 0.32, 1.0, fwidth(refCols))
      .mul(滤波器脉冲(fract(refRows), 0.32, 1.0, fwidth(refRows)));
    const reflectedBuildingCol = mix(
      color(0x0c1420),
      color(0xffd494),
      refWinGrid.mul(0.42).mul(城市统一量.uInteriorGlow)
    );

    const skyReflect = mix(城市统一量.uSkyHorizonColor, 城市统一量.uSkyTopColor, clamp(reflectElev.mul(1.4), 0.0, 1.0));
    const envReflection = mix(skyReflect, reflectedBuildingCol, inReflectedTower.mul(0.62));
    const sunSpec = pow(max(dot(reflectDir, sunDir), 0.0), 48.0).mul(1.25);

    const pooledDirt = float(1.0).sub(smoothstep(spandrelRatio, spandrelRatio + 0.22, cellUV.y)).mul(0.32);
    const grime = float(0.56).add(pooledDirt).clamp(0.0, 0.92);
    const glazedBase = mix(aptRoom.xyz.mul(color(0xb6c6bf)), cGlass, grime);

    const 反射占比 = fresnel.mul(uReflectivity.mul(0.38)).add(0.05).clamp(0.0, 0.32);
    const glassColor = mix(glazedBase, envReflection, 反射占比)
      .add(城市统一量.uSunColor.mul(sunSpec));

    const spandrelDark = cFrame.mul(0.30);
    const 竖框带 = mix(
      滤波器脉冲(cellUV.x, mullionThickness * 0.5, 1.0 - mullionThickness * 0.5, fw.x),
      step(mullionThickness * 0.5, cellUV.x).mul(float(1.0).sub(step(1.0 - mullionThickness * 0.5, cellUV.x))),
      smoothstep(float(0.10), float(0.30), max(fw.x, fw.y)).mul(0.42)
    );
    const frameBase = mix(cFrame.mul(0.72), spandrelDark, 滤波器脉冲(cellUV.y, 0.0, spandrelRatio, fw.y)).mul(mix(float(0.78), float(1.0), 竖框带));

    const canyonBand = smoothstep(0.0, 14.0, vCoord).mul(float(1.0).sub(smoothstep(22.0, 75.0, vCoord)));
    const canyonGlow = cCanyonBounce.mul(canyonBand.mul(城市统一量.uCanyonBounce).mul(0.26));

    const roofNoise = noise2D(positionWorld.xz.mul(0.35));
    const roofColor = mix(color(0x202429), color(0x3b4149), roofNoise)
      .mul(反照率调制('屋顶沥青卷材', 地面贴图坐标('屋顶沥青卷材')));

    const facadeCol = mix(frameBase, glassColor, isGlassPane.mul(float(1.0).sub(isMechFloor))).add(canyonGlow);
    const 裙房带 = float(1.0).sub(smoothstep(3.7, 4.2, vCoord));
    const 裙房缝 = smoothstep(3.9, 4.0, vCoord).mul(float(1.0).sub(smoothstep(4.0, 4.08, vCoord)));
    const 裙房石 = mix(color(0x2b2c30), color(0x3c3e43), noise2D(vec2(uCoord.mul(0.7), vCoord.mul(2.2))))
      .mul(float(1.0).sub(裙房缝.mul(0.55)))
      .add(城市统一量.uSunColor.mul(float(0.02)));
    const 带裙房 = mix(facadeCol, 裙房石, 裙房带);
    const mechCol = mix(cFrame.mul(0.36), cFrame.mul(0.76), louverStripes);
    const finalWall = mix(带裙房, mechCol, isMechFloor.mul(float(1.0).sub(isRoof)));

    const withCap = mix(finalWall, mix(cFrame, color(0xc9ced3), 0.45), coping);

    const surface = mix(mix(withCap, roofColor, isRoof), storefront.color, storefront.mask);
    return mix(surface, entrance.color, entrance.mask);
  })();

  mat.roughnessNode = Fn(() => {
    const isFrame = float(1.0).sub(
      滤波器脉冲(cellUV.x, mullionThickness, 1.0 - mullionThickness, fw.x).mul(滤波器脉冲(cellUV.y, spandrelRatio, 1.0, fw.y))
    );
    const sillDirt = float(1.0).sub(smoothstep(spandrelRatio, spandrelRatio + 0.18, cellUV.y)).mul(0.18);
    const glassOrFrame = mix(float(0.05).add(sillDirt), float(0.54), max(max(isFrame, isRoof), solid));
    const surface = mix(mix(glassOrFrame, float(0.36), coping), storefront.roughness, storefront.mask);
    return mix(surface, entrance.roughness, entrance.mask);
  })();

  mat.normalNode = Fn(() => {
    const camDist = length(positionWorld.sub(cameraPosition));
    const detailFade = float(1.0).sub(smoothstep(18.0, 140.0, camDist)).mul(float(1.0).sub(isRoof))
      .mul(float(1.0).sub(smoothstep(0.03, 0.1, max(fw.x, fw.y))));

    const ramp = fw.mul(2.0).max(0.02);
    const inPane = 滤波器脉冲(cellUV.x, mullionThickness + 0.01, 0.99 - mullionThickness, ramp.x)
      .mul(滤波器脉冲(cellUV.y, spandrelRatio + 0.01, 0.99 - mullionThickness, ramp.y))
      .mul(float(1.0).sub(solid)).mul(float(1.0).sub(coping));
    const mullionRelief = float(1.0).sub(inPane).mul(0.014).add(coping.mul(0.01));

    const relief = mix(mullionRelief, storefront.relief, storefront.mask);
    return bumpNormal(mix(relief, entrance.relief, entrance.mask).mul(detailFade));
  })();

  mat.emissiveNode = Fn(() => {
    const inPane = 滤波器脉冲(cellUV.x, mullionThickness + 0.015, 1.0 - mullionThickness - 0.015, fw.x)
      .mul(滤波器脉冲(cellUV.y, spandrelRatio + 0.02, 1.0 - mullionThickness * 0.5, fw.y));
    const paneMask = inPane.mul(float(1.0).sub(isRoof)).mul(float(1.0).sub(isMechFloor))
      .mul(float(1.0).sub(solid)).mul(float(1.0).sub(coping));

    const viewDir = normalize(cameraPosition.sub(positionWorld));
    const fresnel = pow(clamp(float(1.0).sub(abs(dot(viewDir, normalWorldGeometry))), 0.0, 1.0), 2.0);
    const transmission = float(1.0).sub(fresnel.mul(0.75));

    const emission = aptRoom.xyz.mul(aptRoom.w)
      .mul(transmission)
      .mul(paneMask)
      .mul(窗光增益())
      .mul(0.72);
    const 夜 = smoothstep(float(0.15), float(0.85), 城市统一量.uWindowLight);
    const 墙夜光 = mix(cFrame.mul(0.13), cGlass.mul(0.08), isGlassPane)
      .mul(夜)
      .mul(float(1.0).sub(isRoof))
      .mul(float(1.0).sub(paneMask));
    return mix(mix(emission, storefront.emissive, storefront.mask), entrance.emissive, entrance.mask).add(墙夜光);
  })();

  套贴图(mat, '玻璃', 墙面贴图坐标('玻璃'), {粗糙混合: 0.4, });
  _curtainWallCache.set(cacheKey, mat);
  return mat;
}

function 创建战前建筑材质(opts = {}) {
  const {
    stoneColor = 0xd8ceb8,
    trimColor = 0x9e937f,
    windowGlassColor = 0x162432,
    windowWidth = 立面参数表.战前砖石.窗宽,
    floorHeight = 立面参数表.战前砖石.层高,
    windowRatioX = 立面参数表.战前砖石.窗宽比,
    windowRatioY = 立面参数表.战前砖石.窗高比,
    litProbability = 0.36,
    warmth = 0.82,
    crownGlowHeight = 9999.0,
    crownGlowColor = 0xffe0a3,
    seed = 42.0,
    boxLocal = false,
    footprintLocal = false,
    cornerPier = 立面参数表.战前砖石.角柱,
    贴图族 = '红砖'
  } = opts;

  const cacheKey = `${stoneColor}_${trimColor}_${windowWidth}_${floorHeight}_${litProbability}_${warmth}_${crownGlowHeight}_${seed}_${boxLocal}_${footprintLocal}_${cornerPier}_${贴图族}`;
  if (_preWarCache.has(cacheKey)) {
    return _preWarCache.get(cacheKey);
  }

  const mat = new THREE.MeshStandardNodeMaterial({
    metalness: 0.06,
    roughness: 0.76
  });
  mat.name = '立面-战前砖石';

  mat.userData.材质族 = { 族: '砖石', 法线强度: 0.45, 粗糙度: 0.76, 金属度: 0.06 };
  mat.userData.立面风格 = '战前砖石';

  const cStone = uniform(new THREE.Color(stoneColor));
  const cTrim = uniform(new THREE.Color(trimColor));
  const cGlass = uniform(new THREE.Color(windowGlassColor));
  const cCrown = uniform(new THREE.Color(crownGlowColor));
  const uWindowWidth = uniform(windowWidth);
  const uFloorHeight = uniform(floorHeight);
  const uLitProbability = uniform(litProbability);
  const uWarmth = uniform(warmth);
  const uCrownGlowHeight = uniform(crownGlowHeight);
  const uSeed = uniform(seed);
  const cSoot = color(0x4a4236);
  const cCanyonBounce = color(0xe89c68);
  const 墙贴图坐标 = 墙面贴图坐标(贴图族);

  const halfWinX = (1.0 - windowRatioX) * 0.5;
  const halfWinY = (1.0 - windowRatioY) * 0.5;

  mat.aoNode = canyonSkyAONode();

  const facade = facadeCell(uWindowWidth, uFloorHeight, boxLocal || footprintLocal, cornerPier, footprintLocal);
  const { isRoof, uCoord, vCoord, gridV, cellId, cellUV, fw, bayWidth, isGroundFloor, solid, back, blank, tone, coping } = facade;
  const { wallS, wallW, wallH, exposedHeight, fromTop, boxSeed } = facade;
  const open = float(1.0).sub(solid);
  const front = float(1.0).sub(back);
  const effHalfX = float(halfWinX);
  const effHalfY = float(halfWinY);
  const winUV = clamp(
    vec2(
      cellUV.x.sub(effHalfX).div(max(0.01, float(1.0).sub(effHalfX.mul(2.0)))),
      cellUV.y.sub(effHalfY).div(max(0.01, float(1.0).sub(effHalfY.mul(2.0))))
    ),
    vec2(0.0),
    vec2(1.0)
  );
  const 远块尺度 = max(float(1.0), max(fw.x, fw.y).mul(9.0));
  const 远块 = 滤波器脉冲(fract(cellUV.x.div(远块尺度)), 0.24, 0.76, fw.x.div(远块尺度))
    .mul(滤波器脉冲(fract(cellUV.y.div(远块尺度.mul(0.75))), 0.22, 0.78, fw.y.div(远块尺度.mul(0.75))));
  const 远化 = smoothstep(float(0.06), float(0.16), max(fw.x, fw.y));
  const windowOpening = mix(
    滤波器脉冲(cellUV.x, effHalfX, float(1.0).sub(effHalfX), fw.x)
      .mul(滤波器脉冲(cellUV.y, effHalfY, float(1.0).sub(effHalfY), fw.y)),
    远块,
    远化
  ).mul(open).mul(float(1.0).sub(isRoof));
  const aptRoom = apartmentInteriorBehind(windowOpening, uCoord, vCoord, winUV, cellId, bayWidth, uFloorHeight, uSeed, uWarmth, uLitProbability.mul(0.62), fw);
  const storefront = createStorefront(facade, uSeed, boxLocal || footprintLocal);
  const entrance = createBuildingEntrance(facade, cTrim, boxLocal || footprintLocal);
  const beltFloor = step(5.0, mod(floor(gridV), 6.0)).mul(front);
  const acRand = hash2D(cellId.add(vec2(uSeed.mul(1.3).add(7.1), 91.7)));
  const hasAC = step(0.88, acRand).mul(float(1.0).sub(isGroundFloor)).mul(float(1.0).sub(isRoof)).mul(open).mul(float(1.0).sub(beltFloor));

  mat.colorNode = Fn(() => {
    const oneMinusEffX = float(1.0).sub(effHalfX);
    const oneMinusEffY = float(1.0).sub(effHalfY);

    const 远距 = smoothstep(float(0.10), float(0.30), max(fw.x, fw.y));
    const 硬窗X = step(effHalfX, cellUV.x).mul(float(1.0).sub(step(oneMinusEffX, cellUV.x)));
    const 硬窗Y = step(effHalfY, cellUV.y).mul(float(1.0).sub(step(oneMinusEffY, cellUV.y)));
    const inX = mix(滤波器脉冲(cellUV.x, effHalfX, oneMinusEffX, fw.x), 硬窗X, 远距.mul(0.42)).mul(open);
    const inY = mix(滤波器脉冲(cellUV.y, effHalfY, oneMinusEffY, fw.y), 硬窗Y, 远距.mul(0.42));

    const cornicePhase = fract(gridV.div(6.0));
    const isCornice = max(
      滤波器脉冲(cornicePhase, 0.86, 1.0, fw.y.div(6.0)).mul(front),
      isGroundFloor.mul(滤波器脉冲(cellUV.y, 0.86, 1.0, fw.y))
    );

    const sashBarY = lineAA(cellUV.y.sub(0.52), 0.012).mul(float(1.0).sub(isGroundFloor));
    const sashBarX = lineAA(cellUV.x.sub(0.50), 0.009).mul(float(1.0).sub(isGroundFloor)).mul(0.55);
    const sashMask = max(sashBarY, sashBarX);

    const acMinX = float(0.31);
    const acMaxX = float(0.69);
    const acMinY = effHalfY;
    const acMaxY = effHalfY.add(0.22);
    const inACBox = 滤波器脉冲(cellUV.x, acMinX, acMaxX, fw.x)
      .mul(滤波器脉冲(cellUV.y, acMinY, acMaxY, fw.y))
      .mul(hasAC);
    const acUV = clamp(
      vec2(cellUV.x.sub(acMinX).div(0.38), cellUV.y.sub(acMinY).div(0.22)),
      vec2(0.0),
      vec2(1.0)
    );
    const acGrille = smoothstep(0.08, 0.16, acUV.x).mul(float(1.0).sub(smoothstep(0.84, 0.92, acUV.x)))
      .mul(smoothstep(0.14, 0.22, acUV.y)).mul(float(1.0).sub(smoothstep(0.84, 0.92, acUV.y)));
    const acSlats = fract(acUV.y.mul(6.0));
    const acPlastic = mix(color(0xf0eee8), color(0xcac6bc), fract(acRand.mul(7.3)));
    const acColor = acPlastic.mul(mix(float(1.0), mix(float(0.38), float(0.75), acSlats), acGrille));
    const acUnderShadow = 滤波器脉冲(cellUV.x, acMinX.sub(0.02), acMaxX.add(0.02), fw.x)
      .mul(滤波器脉冲(cellUV.y, effHalfY.sub(0.09), effHalfY, fw.y))
      .mul(hasAC).mul(0.42);

    const isWindowOpening = inX.mul(inY).mul(float(1.0).sub(isRoof)).mul(float(1.0).sub(isCornice));
    const isWindowGlass = isWindowOpening.mul(float(1.0).sub(sashMask)).mul(float(1.0).sub(inACBox));

    const brickH = 0.24;
    const brickL = 0.56;
    const rowCoord = vCoord.div(brickH);
    const courseRow = floor(rowCoord);
    const colCoord = uCoord.div(brickL).add(mod(courseRow, 2.0).mul(0.5));
    const backBrick = mix(
      mix(color(0x6c3d30), color(0x8a503e), fract(tone.mul(7.31))),
      mix(color(0x9a8669), color(0xb09a7a), fract(tone.mul(5.17))),
      step(0.58, tone)
    );
    const parged = float(0.0).toVar();
    If(blank.greaterThan(0.5), () => {
      const patch = smoothstep(0.6, 0.76, noise2D(vec2(uCoord.mul(0.11), vCoord.mul(0.07)).add(tone.mul(37.0))));
      parged.assign(max(step(0.74, fract(tone.mul(3.7))), patch.mul(0.85)));
    });
    const backTint = mix(backBrick, color(0x8a7e6a), parged);
    const mortarJoint = max(
      gridLine(colCoord.mul(brickL), brickL, 0.016),
      gridLine(vCoord, brickH, 0.016)
    ).mul(float(1.0).sub(isRoof)).mul(float(1.0).sub(parged)).mul(float(1.0).sub(coping));

    const uFw = fwidth(uCoord);
    const brickVar = float(1.0).sub(smoothstep(0.5, 1.0, max(uFw.div(brickL), fwidth(rowCoord))));
    const brickCell = vec2(floor(colCoord), courseRow);
    const brickRnd = hash2D(brickCell.add(vec2(uSeed, 5.3))).sub(0.5).mul(brickVar);
    const brickWarmShift = hash2D(brickCell.add(vec2(17.1, uSeed))).sub(0.5).mul(0.12).mul(brickVar);
    const brickShiftVec = vec3(float(1.0).add(brickWarmShift), float(1.0), float(1.0).sub(brickWarmShift));

    const streakNoise = mix(float(0.5), noise2D(vec2(uCoord.mul(1.4), vCoord.mul(0.05))), float(1.0).sub(smoothstep(0.5, 1.0, uFw.mul(1.4))));
    const sootDirt = smoothstep(0.25, 0.78, streakNoise).mul(float(1.0).sub(smoothstep(0.0, 180.0, vCoord))).mul(0.16);

    const lintelShadow = smoothstep(oneMinusEffY.sub(0.14), oneMinusEffY, cellUV.y).mul(0.58);
    const jambShadow = float(1.0).sub(smoothstep(effHalfX, effHalfX.add(0.08), cellUV.x)).mul(0.42);
    const sillSpan = 滤波器脉冲(cellUV.x, effHalfX.sub(0.045), oneMinusEffX.add(0.045), fw.x).mul(open).mul(float(1.0).sub(beltFloor));
    const isSillTop = 滤波器脉冲(cellUV.y, effHalfY.sub(0.032), effHalfY, fw.y).mul(sillSpan);
    const isSillUnderShadow = 滤波器脉冲(cellUV.y, effHalfY.sub(0.075), effHalfY.sub(0.032), fw.y).mul(sillSpan);

    const corniceShadow = smoothstep(0.76, 0.86, cornicePhase).mul(0.32).mul(front);

    const canyonBand = smoothstep(0.0, 14.0, vCoord).mul(float(1.0).sub(smoothstep(22.0, 75.0, vCoord)));
    const canyonGlow = cCanyonBounce.mul(canyonBand.mul(城市统一量.uCanyonBounce).mul(0.34));

    const signW = max(min(wallW.sub(3.0), 18.0), 0.1);
    const signH = max(min(min(min(wallH.mul(0.3), signW.mul(0.42)), 6.5), exposedHeight.sub(1.8)), 0.1);
    const hasSign = blank.mul(float(1.0).sub(step(0.74, fract(tone.mul(3.7)))))
      .mul(step(0.8, fract(tone.mul(13.7).add(boxSeed.mul(0.618)))))
      .mul(step(5.0, signW)).mul(step(2.6, signH));
    const su = wallS.sub(wallW.sub(signW).mul(0.5)).div(signW);
    const sv = fromTop.sub(1.2).div(signH);
    const signFw = vec2(fwidth(su), fwidth(sv));
    const panel = boxCoverage(su, 0.0, 1.0, signFw.x.mul(0.5)).mul(boxCoverage(sv, 0.0, 1.0, signFw.y.mul(0.5))).mul(hasSign);
    const signPaint = vec4(0.0).toVar();
    If(panel.greaterThan(0.001), () => {
      const pal = fract(tone.mul(29.3));
      const ground = mix(mix(color(0xd3c9ae), color(0x86392b), step(0.5, pal)), color(0x2b3340), step(0.8, pal));
      const ink = mix(mix(color(0x6b2a20), color(0xddd2b6), step(0.5, pal)), color(0xd5c086), step(0.8, pal));
      const border = float(1.0).sub(滤波器脉冲(su, 0.02, 0.98, signFw.x).mul(滤波器脉冲(sv, 0.045, 0.955, signFw.y)));
      const lettering = (v0, v1, line) => {
        const glyphW = signH.mul((v1 - v0) * 0.64);
        const n = floor(signW.mul(0.86).div(glyphW));
        const gx = su.mul(signW).sub(signW.sub(n.mul(glyphW)).mul(0.5)).div(glyphW);
        const fy = sv.sub(v0).div(v1 - v0);
        const wx = signFw.x.mul(signW).div(glyphW);
        const wy = signFw.y.div(v1 - v0);
        const fx = fract(gx);
        const h1 = hash2D(vec2(floor(gx).add(line * 31.0), tone.mul(91.0)));
        const h2 = hash2D(vec2(floor(gx).add(line * 31.0 + 7.0), tone.mul(53.0)));
        const verticals = max(
          max(滤波器脉冲(fx, 0.1, 0.28, wx).mul(step(0.22, h1)), 滤波器脉冲(fx, 0.41, 0.59, wx).mul(step(h1, 0.22))),
          滤波器脉冲(fx, 0.72, 0.9, wx).mul(step(0.45, h2))
        );
        const bars = max(
          max(滤波器脉冲(fy, 0.0, 0.17, wy).mul(step(0.35, fract(h1.mul(7.0)))), 滤波器脉冲(fy, 0.42, 0.58, wy).mul(step(0.5, fract(h2.mul(5.0))))),
          滤波器脉冲(fy, 0.83, 1.0, wy).mul(step(0.4, fract(h1.mul(3.0))))
        ).mul(滤波器脉冲(fx, 0.1, 0.9, wx));
        const inText = boxCoverage(gx, 0.0, n, wx.mul(0.5)).mul(boxCoverage(fy, 0.0, 1.0, wy.mul(0.5))).mul(step(0.1, fract(h2.mul(11.0))));
        return max(verticals, bars).mul(inText);
      };
      const letters = max(lettering(0.14, 0.56, 0), lettering(0.66, 0.86, 1));
      const flake = smoothstep(0.5, 0.74, noise2D(vec2(wallS.mul(0.7), fromTop.mul(1.1)).add(tone.mul(31.0))));
      const cover = mix(float(0.34), float(0.66), fract(tone.mul(7.7))).mul(float(1.0).sub(flake.mul(0.9))).mul(panel);
      signPaint.assign(vec4(mix(ground, ink, max(letters, border)), cover));
    });

    const wallTint = mix(mix(cStone, backTint, back), signPaint.xyz, signPaint.w);
    const trimMix = max(isCornice.mul(0.62).add(isGroundFloor.mul(0.28)), coping.mul(0.8));
    const masonryTint = mix(wallTint, cTrim, trimMix)
      .mul(brickRnd.mul(0.14).add(1.0))
      .mul(brickShiftVec);
    const masonryWithMortar = mix(masonryTint, masonryTint.mul(0.62), mortarJoint);
    const 层横带 = 滤波器脉冲(fract(gridV), 0.90, 1.0, fw.y).mul(front);
    const masonryWeathered = mix(masonryWithMortar, cSoot, sootDirt)
      .mul(float(1.0).sub(corniceShadow))
      .mul(float(1.0).sub(层横带.mul(0.18)))
      .mul(float(1.0).sub(isSillUnderShadow.mul(0.52)))
      .mul(float(1.0).sub(acUnderShadow))
      .add(城市统一量.uSunColor.mul(isSillTop.mul(0.24)))
      .add(cStone.mul(0.07))
      .add(canyonGlow);

    const pooledDirt = float(1.0).sub(smoothstep(0.0, 0.32, winUV.y)).mul(0.36);
    const upperGrime = float(0.40).add(sootDirt.mul(0.32)).add(pooledDirt).clamp(0.0, 0.82);

    const viewDir = normalize(cameraPosition.sub(positionWorld));
    const fresnel = pow(clamp(float(1.0).sub(abs(dot(viewDir, normalWorldGeometry))), 0.0, 1.0), 2.0);
    const recessShade = float(1.0).sub(max(lintelShadow, jambShadow));

    const upperGlassBase = mix(aptRoom.xyz.mul(color(0xb6c6bf)), cGlass, upperGrime);
    const 天空反射 = mix(城市统一量.uSkyHorizonColor, 城市统一量.uSkyTopColor, fresnel.mul(0.6)).mul(fresnel.mul(0.30).add(0.20));
    const glassCol = mix(upperGlassBase, 天空反射, fresnel.mul(0.30).add(0.24)).mul(recessShade);

    const frameCol = masonryTint.mul(0.46).mul(recessShade);
    const roofNoise = noise2D(positionWorld.xz.mul(0.35));
    const roofCol = mix(cTrim.mul(0.42), cTrim.mul(0.62), roofNoise);

    const wallOrRoof = mix(masonryWeathered, roofCol, isRoof);
    const withFrames = mix(wallOrRoof, frameCol, isWindowOpening.mul(sashMask));
    const withGlass = mix(withFrames, glassCol, isWindowGlass);
    const surface = mix(mix(withGlass, acColor, inACBox), storefront.color, storefront.mask);
    const 屋面 = color(贴图案据['屋顶沥青卷材'].底色调)
      .mul(mix(float(0.86), float(1.12), noise2D(positionWorld.xz.mul(0.4))))
      .mul(反照率调制('屋顶沥青卷材', 地面贴图坐标('屋顶沥青卷材')));
    return mix(mix(surface.mul(反照率调制(贴图族, 墙贴图坐标)), 屋面, isRoof), entrance.color, entrance.mask);
  })();

  mat.roughnessNode = Fn(() => {
    const belt = 滤波器脉冲(gridV.div(6.0), 0.86, 1.0, fw.y.div(6.0)).mul(front);
    const inX = 滤波器脉冲(cellUV.x, halfWinX, 1.0 - halfWinX, fw.x).mul(open).mul(float(1.0).sub(belt));
    const inY = 滤波器脉冲(cellUV.y, halfWinY, 1.0 - halfWinY, fw.y);
    const isWindow = inX.mul(inY).mul(float(1.0).sub(isRoof));

    const winY = clamp(cellUV.y.sub(halfWinY).div(max(0.01, 1.0 - 2.0 * halfWinY)), 0.0, 1.0);
    const pooledRough = float(1.0).sub(smoothstep(0.0, 0.32, winY)).mul(0.38);
    const glassRough = float(0.14).add(pooledRough);

    const stoneGrain = noise2D(vec2(uCoord.mul(8.0), vCoord.mul(8.0))).mul(0.12);
    const 墙糙 = 贴图粗糙度(贴图族, 墙贴图坐标).add(stoneGrain.mul(0.35));
    const surface = mix(mix(墙糙, glassRough, isWindow), storefront.roughness, storefront.mask);
    return mix(surface, entrance.roughness, entrance.mask);
  })();

  mat.normalNode = Fn(() => {
    const camDist = length(positionWorld.sub(cameraPosition));
    const detailFade = float(1.0).sub(smoothstep(16.0, 150.0, camDist)).mul(float(1.0).sub(isRoof))
      .mul(float(1.0).sub(smoothstep(0.03, 0.1, max(fw.x, fw.y))));
    const ramp = fw.mul(2.0);
    const footprint = max(fwidth(uCoord), fwidth(vCoord)); 

    const belt = 滤波器脉冲(gridV.div(6.0), 0.86, 1.0, ramp.y.div(6.0)).mul(front);
    const inX = 滤波器脉冲(cellUV.x, effHalfX, float(1.0).sub(effHalfX), ramp.x).mul(open).mul(float(1.0).sub(belt));
    const inY = 滤波器脉冲(cellUV.y, effHalfY, float(1.0).sub(effHalfY), ramp.y);
    const isWindow = inX.mul(inY);

    const brickH = 0.24;
    const brickL = 0.56;
    const rowCoord = vCoord.div(brickH);
    const courseRow = floor(rowCoord);
    const colCoord = uCoord.div(brickL).add(mod(courseRow, 2.0).mul(0.5));
    const distU = float(0.5).sub(abs(fract(colCoord).sub(0.5))).mul(brickL);
    const distV = float(0.5).sub(abs(fract(rowCoord).sub(0.5))).mul(brickH);
    const brickDome = smoothstep(0.0, 0.018, distU).mul(smoothstep(0.0, 0.018, distV)).mul(0.0045)
      .mul(float(1.0).sub(smoothstep(0.006, 0.012, footprint)));

    const sillLedge = 滤波器脉冲(cellUV.y, effHalfY.sub(0.032), effHalfY, ramp.y).mul(inX).mul(0.016);
    const corniceLedge = belt.mul(0.022);

    const inACBox = 滤波器脉冲(cellUV.x, 0.31, 0.69, ramp.x)
      .mul(滤波器脉冲(cellUV.y, effHalfY, effHalfY.add(0.22), ramp.y))
      .mul(hasAC);
    const acLouverHeight = fract(cellUV.y.sub(effHalfY).div(0.22).mul(6.0)).mul(0.012)
      .mul(float(1.0).sub(smoothstep(0.012, 0.025, footprint)));

    const wallHeight = brickDome.mul(float(1.0).sub(coping)).add(sillLedge).add(corniceLedge).add(coping.mul(0.024));
    const totalHeight = mix(wallHeight, acLouverHeight.mul(inACBox), isWindow);

    const relief = mix(totalHeight.add(贴图起伏(贴图族, 墙贴图坐标, 贴图案据[贴图族].起伏尺度)), storefront.relief, storefront.mask);
    return bumpNormal(mix(relief, entrance.relief, entrance.mask).mul(detailFade));
  })();

  mat.emissiveNode = Fn(() => {
    const glowHalfX = float(halfWinX + 0.015);
    const glowHalfY = float(halfWinY + 0.015);

    const inX = 滤波器脉冲(cellUV.x, glowHalfX, float(1.0).sub(glowHalfX), fw.x).mul(open);
    const inY = 滤波器脉冲(cellUV.y, glowHalfY, float(1.0).sub(glowHalfY), fw.y);
    const isCornice = max(
      滤波器脉冲(fract(gridV.div(6.0)), 0.86, 1.0, fw.y.div(6.0)).mul(front),
      isGroundFloor.mul(滤波器脉冲(cellUV.y, 0.86, 1.0, fw.y))
    );

    const sashBarY = lineAA(cellUV.y.sub(0.52), 0.014).mul(float(1.0).sub(isGroundFloor));
    const sashBarX = lineAA(cellUV.x.sub(0.50), 0.010).mul(float(1.0).sub(isGroundFloor)).mul(0.55);
    const sashMask = max(sashBarY, sashBarX);

    const inACBox = 滤波器脉冲(cellUV.x, 0.31, 0.69, fw.x)
      .mul(滤波器脉冲(cellUV.y, glowHalfY, glowHalfY.add(0.22), fw.y))
      .mul(hasAC);

    const isWindow = inX.mul(inY)
      .mul(float(1.0).sub(isRoof))
      .mul(float(1.0).sub(isCornice))
      .mul(float(1.0).sub(sashMask))
      .mul(float(1.0).sub(inACBox));

    const viewDir = normalize(cameraPosition.sub(positionWorld));
    const fresnel = pow(clamp(float(1.0).sub(abs(dot(viewDir, normalWorldGeometry))), 0.0, 1.0), 1.8);
    const transmission = float(1.0).sub(fresnel.mul(0.82));

    const winEmit = aptRoom.xyz.mul(aptRoom.w).mul(0.76)
      .mul(transmission)
      .mul(isWindow)
      .mul(窗光增益());

    const crownMask = smoothstep(uCrownGlowHeight, uCrownGlowHeight.add(26.0), vCoord).mul(float(1.0).sub(isRoof.mul(0.5)));
    const crownFlood = cCrown.mul(crownMask).mul(城市统一量.uWindowLight).mul(0.9);

    const 夜 = smoothstep(float(0.15), float(0.85), 城市统一量.uWindowLight);
    const 墙夜光 = mix(cStone.mul(0.010), cTrim.mul(0.030), sashMask)
      .mul(夜)
      .mul(float(1.0).sub(isWindow))
      .mul(float(1.0).sub(isRoof));
    const emission = mix(mix(winEmit, storefront.emissive, storefront.mask), entrance.emissive, entrance.mask);
    return emission.add(crownFlood).add(墙夜光);
  })();

  _preWarCache.set(cacheKey, mat);
  return mat;
}

function 创建立面砌块(material, boxes) {
  const geometry = new THREE.BoxGeometry(1, 1, 1);
  const box = new THREE.InstancedBufferAttribute(new Float32Array(boxes.length * 4), 4);
  geometry.setAttribute('box', box);

  const mesh = new THREE.InstancedMesh(geometry, material, boxes.length);
  const matrix = new THREE.Matrix4();
  boxes.forEach((b, i) => {
    mesh.setMatrixAt(i, matrix.makeScale(b.w, b.h, b.d).setPosition(b.x, b.y, b.z));
    box.setXYZW(i, b.w, b.h, b.d, ((i * 29) % 1000) + 0.5);
  });
  return mesh;
}

let _chryslerCrownMat = null;
const _carPaintCache = new Map();

function 创建克莱斯勒皇冠材质() {
  if (_chryslerCrownMat) return _chryslerCrownMat;
  const mat = new THREE.MeshStandardNodeMaterial({
    metalness: 0.86,
    roughness: 0.11
  });

  const cSteel = color(0xe4edf5);
  const cSeam = color(0x8e9ba8);
  const cWindowFrame = color(0x28323c);
  const cWindowGlass = color(0x162432);
  const cGoldGlow = color(0xffe094);

  const evaluateSunburstArch = Fn(() => {
    const p = uv();
    const isVertFace = float(1.0).sub(step(0.70, abs(normalWorldGeometry.y)));

    const bayCoord = p.x.mul(7.0);
    const bayIdx = floor(bayCoord);
    const bayUVx = fract(bayCoord);
    const bayCenterNorm = bayIdx.add(0.5).div(7.0).sub(0.5).mul(2.0); 
    const inInnerBays = step(abs(bayCenterNorm), 0.78); 

    const archProfile = float(1.0).sub(bayCenterNorm.mul(bayCenterNorm).mul(0.72));
    const vBase = float(0.14).add(archProfile.mul(0.10));
    const vApex = vBase.add(archProfile.mul(0.56));
    const tY = clamp(p.y.sub(vBase).div(max(0.04, vApex.sub(vBase))), 0.0, 1.0);

    const halfTriOuter = float(0.36).mul(float(1.0).sub(tY));
    const halfTriInner = float(0.28).mul(float(1.0).sub(tY.mul(1.06)));
    const distFromCenter = abs(bayUVx.sub(0.5));

    const inYOuter = step(vBase, p.y).mul(step(p.y, vApex));
    const inYInner = step(vBase.add(0.035), p.y).mul(step(p.y, vApex.sub(0.035)));

    const outerTri = step(distFromCenter, halfTriOuter).mul(inYOuter).mul(inInnerBays).mul(isVertFace);
    const innerGlass = step(distFromCenter, max(0.0, halfTriInner)).mul(inYInner).mul(inInnerBays).mul(isVertFace);

    const radialSeam = lineAA(fract(p.x.mul(14.0)).sub(0.5), 0.045).mul(isVertFace);
    return vec3(outerTri, innerGlass, radialSeam);
  });

  mat.colorNode = Fn(() => {
    const mask = evaluateSunburstArch();
    const outerTri = mask.x;
    const innerGlass = mask.y;
    const radialSeam = mask.z;

    const viewDir = normalize(cameraPosition.sub(positionWorld));
    const fresnel = pow(clamp(float(1.0).sub(abs(dot(viewDir, normalWorld))), 0.0, 1.0), 1.6);
    const skyReflect = mix(城市统一量.uSkyHorizonColor, color(0xffffff), 0.60);
    const steelSurface = mix(mix(cSteel, cSeam, radialSeam.mul(0.55)), skyReflect, fresnel.mul(0.68));

    const glowAmt = clamp(城市统一量.uInteriorGlow.mul(0.85).add(0.28), 0.28, 1.0);
    const glassCol = mix(cWindowGlass, cGoldGlow, glowAmt.mul(0.78));
    const withFrame = mix(steelSurface, cWindowFrame, outerTri);
    return mix(withFrame, glassCol, innerGlass);
  })();

  mat.roughnessNode = Fn(() => {
    const mask = evaluateSunburstArch();
    return mix(float(0.10).add(mask.z.mul(0.18)), float(0.05), mask.y);
  })();

  mat.metalnessNode = Fn(() => {
    const mask = evaluateSunburstArch();
    return mix(float(0.88), float(0.15), mask.x);
  })();

  mat.emissiveNode = Fn(() => {
    const mask = evaluateSunburstArch();
    const innerGlass = mask.y;
    const outerTri = mask.x;
    const glowFactor = max(float(0.42), 城市统一量.uInteriorGlow);
    return cGoldGlow.mul(innerGlass.mul(1.85).add(outerTri.mul(0.18)).add(0.08)).mul(glowFactor);
  })();

  _chryslerCrownMat = mat;
  return mat;
}

const 车漆法线强度 = 0.15;
const 车漆粗糙度 = 0.11;
const 车漆金属度 = 0.56;
const 车漆清漆 = 0.95;

function 创建车漆材质(baseHex = 0xffc218) {
  if (_carPaintCache.has(baseHex)) return _carPaintCache.get(baseHex);
  const mat = new THREE.MeshPhysicalNodeMaterial({
    metalness: 车漆金属度,
    roughness: 车漆粗糙度,
    clearcoat: 车漆清漆,
    clearcoatRoughness: 0.045
  });

  const cBase = color(baseHex);

  mat.colorNode = Fn(() => {
    const viewDir = normalize(cameraPosition.sub(positionWorld));
    const sunDir = normalize(城市统一量.uSkySunDir);
    const reflectDir = reflect(viewDir.negate(), normalWorld);
    const fresnel = pow(clamp(float(1.0).sub(abs(dot(viewDir, normalWorld))), 0.0, 1.0), 2.2);
    const envCol = mix(城市统一量.uSkyHorizonColor, color(0xffffff), clamp(reflectDir.y.mul(0.55).add(0.5), 0.0, 1.0));
    const 车漆反射 = mix(envCol, color(0x1b2430), float(0.34));
    const clearcoatSpec = pow(max(dot(reflectDir, sunDir), 0.0), 36.0).mul(0.55);
    return mix(cBase, 车漆反射, fresnel.mul(0.34)).add(城市统一量.uSunColor.mul(clearcoatSpec));
  })();

  mat.normalNode = Fn(() => {
    const 金属片 = tableNoiseFine(positionWorld.xz.mul(64.0)).x.sub(0.5)
      .add(tableNoiseFine(positionWorld.xz.mul(150.0).add(11.0)).y.sub(0.5).mul(0.6));
    return bumpNormal(金属片.mul(车漆法线强度 * 0.0032));
  })();

  mat.name = '车漆';
  mat.userData.材质族 = { 族: '车漆', 法线强度: 车漆法线强度, 粗糙度: 车漆粗糙度, 金属度: 车漆金属度, 清漆: 车漆清漆 };
  _carPaintCache.set(baseHex, mat);
  return mat;
}

const _carGlassCache = new Map();
const _混凝土缓存 = new Map();
const _金属缓存 = new Map();
const _木材缓存 = new Map();

function 族中值(区间) {
  return (区间[0] + 区间[1]) * 0.5;
}

function 创建车玻璃材质(底色 = 0x16202a) {
  if (_carGlassCache.has(底色)) return _carGlassCache.get(底色);
  const 族 = 材质族表.车玻璃;
  const 法线强度 = 族中值(族.法线强度);
  const 粗糙度 = 族中值(族.粗糙度);
  const 金属度 = 族中值(族.金属度);
  const 透光 = 族中值(族.透光);
  const 清漆 = 族中值(族.清漆);
  const cBase = new THREE.Color(底色);
  const mat = new THREE.MeshPhysicalNodeMaterial({
    metalness: 金属度,
    roughness: 粗糙度,
    clearcoat: 清漆,
    clearcoatRoughness: 0.02,
    transparent: true,
    side: THREE.DoubleSide,
    depthWrite: false
  });
  mat.name = '车玻璃';
  mat.userData.材质族 = { 族: '车玻璃', 法线强度, 粗糙度, 金属度, 清漆, 透光 };
  mat.colorNode = Fn(() => {
    const viewDir = normalize(cameraPosition.sub(positionWorld));
    const fresnel = pow(clamp(float(1.0).sub(abs(dot(viewDir, normalWorld))), 0.0, 1.0), 3.0);
    const 天光 = mix(城市统一量.uSkyHorizonColor, 城市统一量.uSkyTopColor, 0.58);
    return mix(color(cBase), 天光, fresnel.mul(0.84).add(0.05));
  })();
  mat.opacityNode = Fn(() => {
    const viewDir = normalize(cameraPosition.sub(positionWorld));
    const fresnel = pow(clamp(float(1.0).sub(abs(dot(viewDir, normalWorld))), 0.0, 1.0), 2.2);
    return clamp(float(透光).mul(float(1.0).sub(fresnel.mul(0.42))).add(fresnel.mul(0.34)), 0.0, 1.0);
  })();
  mat.normalNode = Fn(() => {
    const 波纹 = tableNoiseFine(vec2(positionWorld.x.mul(2.6), positionWorld.y.mul(2.2)).add(37.0)).x.sub(0.5);
    return bumpNormal(波纹.mul(法线强度 * 0.0006));
  })();
  _carGlassCache.set(底色, mat);
  return mat;
}

function 创建混凝土材质(opts = {}) {
  const { 基色 = 0x9c988f, 污渍 = 0.55, 板缝间距 = 0.62 } = opts;
  const 键 = 基色 + '_' + 污渍 + '_' + 板缝间距;
  if (_混凝土缓存.has(键)) return _混凝土缓存.get(键);
  const 族 = 材质族表.混凝土;
  const 法线强度 = 族中值(族.法线强度);
  const 粗糙度 = 族中值(族.粗糙度);
  const 金属度 = 族中值(族.金属度);
  const cBase = uniform(new THREE.Color(基色));
  const mat = new THREE.MeshStandardNodeMaterial({ metalness: 金属度, roughness: 粗糙度 });
  mat.name = '混凝土';
  mat.userData.材质族 = { 族: '混凝土', 法线强度, 粗糙度, 金属度 };
  mat.colorNode = Fn(() => {
    const p = positionWorld.xz;
    const 骨料 = tableNoise(p.mul(2.3)).x;
    const 砂眼 = tableNoiseFine(p.mul(11.0).add(13.0)).y;
    const 板缝 = gridLine(positionWorld.y, 板缝间距, 0.008).mul(0.55);
    const 拉杆孔 = gridLine(positionWorld.y, 1.86, 0.06).mul(gridLine(positionWorld.x.add(positionWorld.z).mul(0.5), 1.86, 0.06)).mul(0.4);
    const 雨痕 = smoothstep(0.58, 0.9, tableNoise(vec2(p.x.mul(0.09), positionWorld.y.mul(0.33)).add(5.0)).z).mul(污渍);
    const 斑驳 = mix(float(1.0), float(0.86), 雨痕).mul(float(0.9).add(骨料.mul(0.2))).mul(float(0.94).add(砂眼.mul(0.12)));
    const 灰化 = mix(mix(color(0x8f8b83), color(0xb5b1a6), 骨料), color(0x6f6c66), 雨痕);
    return mix(color(cBase), 灰化, 0.45).mul(斑驳).mul(float(1.0).sub(板缝)).mul(float(1.0).sub(拉杆孔));
  })();
  mat.roughnessNode = Fn(() => {
    const 斑 = tableNoise(positionWorld.xz.mul(0.9)).x;
    const 湿 = smoothstep(0.62, 0.92, tableNoise(vec2(positionWorld.x.mul(0.07), positionWorld.y.mul(0.21))).w).mul(0.14);
    return clamp(float(粗糙度).sub(斑.mul(0.05)).sub(湿), 族.粗糙度[0], 族.粗糙度[1]);
  })();
  mat.normalNode = Fn(() => {
    const p = positionWorld.xz;
    const 起伏 = tableNoise(p.mul(1.6)).x.sub(0.5).mul(0.55)
      .add(tableNoise(p.mul(6.4)).y.sub(0.5).mul(0.28))
      .add(tableNoiseFine(p.mul(13.0)).z.sub(0.5).mul(0.17));
    const 缝 = gridLine(positionWorld.y, 板缝间距, 0.008).mul(-0.9);
    return bumpNormal(起伏.add(缝).mul(法线强度 * 0.01));
  })();
  套贴图(mat, '混凝土', 盒贴图坐标('混凝土'), {粗糙混合: 0.5, });
  _混凝土缓存.set(键, mat);
  return mat;
}

const 金属平带 = Object.freeze({ 抛光度: 0.3, 风化度: 0.52 });

function 创建金属护栏材质(opts = {}) {
  const { 底 = 0x9aa3a1, 风化 = 0.5, 分隔高 = 1.1 } = opts;
  const 键 = 底 + '_' + 风化 + '_' + 分隔高;
  if (_金属缓存.has(键)) return _金属缓存.get(键);
  const 族 = 材质族表.金属;
  const 法线强度 = 族中值(族.法线强度);
  const 粗糙度 = 金属平带.抛光度 + (金属平带.风化度 - 金属平带.抛光度) * 风化;
  const 金属度 = 族中值(族.金属度);
  const cBase = uniform(new THREE.Color(底));
  const mat = new THREE.MeshStandardNodeMaterial({ metalness: 金属度, roughness: 粗糙度 });
  mat.name = '金属护栏';
  mat.userData.材质族 = { 族: '金属', 法线强度, 粗糙度, 金属度 };
  mat.colorNode = Fn(() => {
    const 竖向 = tableNoise(vec2(positionWorld.x.add(positionWorld.z).mul(2.2), positionWorld.y.mul(0.45))).x;
    const 锈迹 = smoothstep(0.72, 0.96, tableNoise(vec2(positionWorld.y.mul(0.7), positionWorld.x.add(positionWorld.z).mul(0.9))).z).mul(float(风化));
    const 锌花 = mix(color(0xc3cac6), color(0x7f8785), 竖向);
    return mix(mix(color(cBase), 锌花, 0.55), color(0x6b4a38), 锈迹.mul(0.7));
  })();
  mat.roughnessNode = Fn(() => {
    const 带 = step(0.5, fract(positionWorld.y.div(分隔高)));
    const 纹 = tableNoise(vec2(positionWorld.y.mul(3.1), positionWorld.x.add(positionWorld.z).mul(0.5))).y;
    return clamp(mix(金属平带.抛光度, 金属平带.风化度, max(带.mul(0.6), 纹.mul(0.7))).add(float(风化).mul(0.05)), 族.粗糙度[0], 族.粗糙度[1]);
  })();
  mat.normalNode = Fn(() => {
    const 凹 = tableNoise(vec2(positionWorld.x.add(positionWorld.z).mul(1.8), positionWorld.y.mul(2.4))).x.sub(0.5);
    return bumpNormal(凹.mul(法线强度 * 0.01));
  })();
  套贴图(mat, '深色金属', 盒贴图坐标('深色金属'), {粗糙混合: 0.5, });
  _金属缓存.set(键, mat);
  return mat;
}

function 创建木质家具材质(opts = {}) {
  const { 底色 = 0x8a5a34, 纹理密度 = 26.0 } = opts;
  const 键 = 底色 + '_' + 纹理密度;
  if (_木材缓存.has(键)) return _木材缓存.get(键);
  const 族 = 材质族表.木材;
  const 法线强度 = 族中值(族.法线强度);
  const 粗糙度 = 族中值(族.粗糙度);
  const 金属度 = 族中值(族.金属度);
  const cBase = uniform(new THREE.Color(底色));
  const mat = new THREE.MeshStandardNodeMaterial({ metalness: 金属度, roughness: 粗糙度 });
  mat.name = '木材';
  mat.userData.材质族 = { 族: '木材', 法线强度, 粗糙度, 金属度 };
  mat.colorNode = Fn(() => {
    const 纹 = tableNoise(vec2(positionWorld.x.add(positionWorld.z).mul(1.1), positionWorld.y.mul(纹理密度))).x;
    const 年轮 = sin(纹.mul(48.0)).mul(0.5).add(0.5);
    const 节疤 = smoothstep(0.86, 0.98, tableNoise(positionWorld.xz.mul(3.4)).z);
    return mix(color(cBase), color(0x5d3c22), 年轮.mul(0.35).add(节疤.mul(0.4)));
  })();
  mat.roughnessNode = Fn(() => {
    const 纹 = tableNoise(vec2(positionWorld.x.add(positionWorld.z).mul(1.1), positionWorld.y.mul(纹理密度))).y;
    return clamp(float(粗糙度).add(纹.sub(0.5).mul(0.12)), 族.粗糙度[0], 族.粗糙度[1]);
  })();
  mat.normalNode = Fn(() => {
    const 凹 = sin(tableNoise(vec2(positionWorld.y.mul(纹理密度), positionWorld.x.add(positionWorld.z))).x.mul(40.0)).mul(0.5);
    return bumpNormal(凹.mul(法线强度 * 0.006));
  })();
  套贴图(mat, '木材', 盒贴图坐标('木材'), {粗糙混合: 0.4, });
  _木材缓存.set(键, mat);
  return mat;
}

const 叶面镜面保留 = 0.35;

class FoliageLightingModel extends THREE.PhysicalLightingModel {
  direct(lightData, builder) {
    const { lightDirection, lightColor, reflectedLight } = lightData;
    const translucency = builder.material.translucencyNode;
    const 叶面权重 = attribute('aTree', 'vec4').x;
    const 镜面基线 = vec3(reflectedLight.directSpecular).toVar();
    if (translucency) {
      const scatter = normalize(lightDirection.add(normalView.mul(0.3)));
      const through = pow(clamp(dot(positionViewDirection, scatter.negate()), 0.0, 1.0), 3.0);
      reflectedLight.directDiffuse.addAssign(lightColor.mul(translucency).mul(through));
    }
    super.direct(lightData, builder);
    reflectedLight.directSpecular.assign(
      镜面基线.add(reflectedLight.directSpecular.sub(镜面基线).mul(mix(float(1.0), float(叶面镜面保留), 叶面权重)))
    );
  }
}

class TreeNodeMaterial extends THREE.MeshStandardNodeMaterial {
  static get type() {
    return 'TreeNodeMaterial';
  }

  constructor(parameters) {
    super(parameters);
    this.translucencyNode = null;
  }

  setupLightingModel() {
    return new FoliageLightingModel();
  }
}

const TREE_WIND = vec2(0.86, 0.51);

const 树木风摆振幅 = uniform(0);
const 海滨棕榈品种上限 = 1.5;
const 风速增益基准 = 1;

function 取树木风摆振幅(风速米每秒, 海滨棕榈 = false) {
  const 风速 = Number(风速米每秒);
  if (!Number.isFinite(风速) || 风速 <= 0) return 0;
  const 比 = Math.min(风速, 风速上限米每秒) / 参考风速米每秒;
  return 比 * 风速增益基准 * (海滨棕榈 ? 海滨风摆加成 : 1);
}

function 设置树木风摆(风速米每秒) {
  树木风摆振幅.value = 取树木风摆振幅(风速米每秒);
  return 树木风摆振幅.value;
}

function 创建树木材质(leafAtlas) {
  const mat = new TreeNodeMaterial({
    side: THREE.DoubleSide,
    alphaToCoverage: true,
    metalness: 0.0,
    roughness: 0.8
  });

  const aTree = attribute('aTree', 'vec4');
  const aData = attribute('aTreeData', 'vec4');
  const isLeaf = aTree.x;
  const crownAO = aTree.y;
  const rnd = fract(aData.w);
  const leaf = texture(leafAtlas, uv());

  mat.positionNode = Fn(() => {
    const p = positionLocal;
    const g = positionGeometry;
    const phase = rnd.mul(6.2832);
    const gust = sin(time.mul(0.5).sub(dot(p.xz, TREE_WIND).mul(0.045))).mul(0.5).add(0.5);
    const strength = gust.mul(gust).mul(0.7).add(0.3);
    const h = g.y.div(11.0);
    const bend = h.mul(h);
    const 品种号 = floor(aData.w);
    const 海滨棕榈 = step(品种号, 海滨棕榈品种上限);
    const 风摆增益 = 树木风摆振幅.mul(mix(1.0, 海滨风摆加成, 海滨棕榈));
    const lean = sin(time.mul(0.85).add(phase)).mul(0.45).add(0.55).mul(strength).mul(0.2).mul(风摆增益);
    const rock = sin(time.mul(0.67).add(phase.mul(1.7))).mul(0.06).mul(strength).mul(风摆增益);
    const sway = vec3(TREE_WIND.x.mul(lean).sub(TREE_WIND.y.mul(rock)), 0.0, TREE_WIND.y.mul(lean).add(TREE_WIND.x.mul(rock))).mul(bend);
    const bob = sin(time.mul(2.1).add(g.x.mul(0.9)).add(g.z.mul(0.7)).add(phase)).mul(0.05).mul(aTree.z).mul(strength).mul(风摆增益);
    const flutter = sin(time.mul(8.0).add(aTree.w.mul(37.0)).add(g.y.mul(2.0))).mul(0.03).mul(isLeaf).mul(aTree.z).mul(strength.add(0.25));
    return p.add(sway).add(vec3(0.0, bob, 0.0)).add(normalLocal.mul(flutter));
  })();

  const alpha = mix(float(frontFacing), leaf.a, isLeaf);
  mat.alphaTest = 0.5;

  mat.colorNode = Fn(() => {
    const rawTint = aData.xyz;
    const 峰 = max(max(rawTint.r, rawTint.g), max(rawTint.b, float(1e-4)));
    const 归一 = rawTint.div(峰);
    const 绿主导 = step(rawTint.r, rawTint.g).mul(step(rawTint.b, rawTint.g));
    const 色相 = mix(vec3(1.0), 归一, 绿主导).mul(树冠色相跨度).add(树冠色相抬升);
    const 亮度 = clamp(dot(rawTint, vec3(0.2126, 0.7152, 0.0722)).div(树冠参考亮度), 树冠亮度下限, 树冠亮度上限);
    const base = leaf.rgb.mul(vec3(0.33, 0.45, 0.24)).mul(色相).mul(亮度);
    const warm = smoothstep(0.6, 1.0, leaf.g).mul(0.34);
    const cool = smoothstep(0.4, 0.0, leaf.g).mul(0.32);
    const leafCol = mix(mix(base, base.mul(vec3(1.10, 1.06, 0.90)), warm), base.mul(vec3(0.74, 0.88, 1.06)), cool);
    const 斑驳 = fract(sin(dot(floor(uv().mul(26.0)), vec2(12.9898, 78.233))).mul(43758.5453));
    const foliage = mix(leafCol, color(0x3b2f22), leaf.b)
      .mul(crownAO.mul(0.72).add(0.30))
      .mul(斑驳.mul(0.42).add(0.62));

    const barkUV = uv().mul(vec2(1.0, 0.55));
    const bark = texture(树皮纹理(), barkUV).rgb.mul(crownAO.mul(0.4).add(0.6));

    return vec4(mix(bark, foliage, isLeaf), alpha);
  })();

  mat.roughnessNode = mix(float(0.93), float(0.72).sub(leaf.r.mul(0.1)), isLeaf);

  mat.normalNode = normalViewGeometry;

  mat.aoNode = canyonSkyAONode().mul(crownAO.mul(0.75).add(0.25));

  mat.translucencyNode = aData.xyz.mul(vec3(0.3, 0.4, 0.26)).mul(leaf.r.mul(0.62)).mul(crownAO.mul(0.8).add(0.2)).mul(isLeaf);

  return mat;
}

const hexCell = Fn(([p]) => {
  const pv = vec2(p).toVar();
  const r = vec2(1.0, 1.7320508);
  const h = vec2(0.5, 0.8660254);
  const a = mod(pv, r).sub(h).toVar();
  const b = mod(pv.sub(h), r).sub(h).toVar();
  const gv = mix(b, a, step(dot(a, a), dot(b, b))).toVar();
  const q = abs(gv);
  const edge = float(0.5).sub(max(dot(q, vec2(0.5, 0.8660254)), q.x));
  return vec3(edge, pv.sub(gv));
});

const pavingJoints = Fn(([style, wx, wz]) => {
  const hex = hexCell(vec2(wx, wz).div(0.21));
  const hexAA = fwidth(hex.x).max(0.0001);
  const hexJoint = smoothstep(hexAA.add(0.035), float(0.035).sub(hexAA), hex.x);
  const offG = mod(floor(wz.div(0.45)), 2.0).mul(0.45);
  const granJoint = max(gridLine(wx.add(offG), 0.9, 0.01), gridLine(wz, 0.45, 0.01));
  const blueJoint = max(gridLine(wx, 0.6, 0.012), gridLine(wz, 0.6, 0.012));
  const isGranite = step(0.5, style).mul(float(1.0).sub(step(1.5, style)));
  return mix(mix(hexJoint, granJoint, isGranite), blueJoint, step(1.5, style));
});

function 创建公园铺装材质() {
  const mat = new THREE.MeshStandardNodeMaterial({
    metalness: 0.0,
    roughness: 0.86
  });

  mat.aoNode = canyonSkyAONode();

  mat.colorNode = Fn(() => {
    const wx = positionWorld.x;
    const wz = positionWorld.z;
    const style = uv().x;
    const camDist = length(positionWorld.sub(cameraPosition));
    const detail = smoothstep(170.0, 12.0, camDist);
    const grime = noise2D(vec2(wx.mul(0.35), wz.mul(0.35)));
    const grit = noise2D(vec2(wx.mul(13.0), wz.mul(13.0))).sub(0.5).mul(0.06).mul(detail);
    const joints = pavingJoints(style, wx, wz).mul(detail);

    const hexTone = hash2D(hexCell(vec2(wx, wz).div(0.21)).yz);
    const hexCol = mix(color(0x41413e), color(0x5c5b57), hexTone);

    const rowG = floor(wz.div(0.45));
    const idG = vec2(floor(wx.add(mod(rowG, 2.0).mul(0.45)).div(0.9)), rowG);
    const granCol = mix(
      mix(color(0x9d9c95), color(0xbab9b1), hash2D(idG)),
      color(0x6a6964),
      step(0.85, hash2D(idG.add(vec2(17.3, 5.1))))
    );

    const blueCol = mix(color(0x62686d), color(0x878b8c), hash2D(floor(vec2(wx, wz).div(0.6))));

    const isGranite = step(0.5, style).mul(float(1.0).sub(step(1.5, style)));
    const base = mix(mix(hexCol, granCol, isGranite), blueCol, step(1.5, style));
    return base.mul(grime.mul(0.18).add(0.91)).add(grit).mul(float(1.0).sub(joints.mul(0.42)));
  })();

  mat.roughnessNode = Fn(() => {
    const style = uv().x;
    return mix(mix(float(0.9), float(0.72), step(0.5, style)), float(0.78), step(1.5, style));
  })();

  mat.normalNode = Fn(() => {
    const wx = positionWorld.x;
    const wz = positionWorld.z;
    const camDist = length(positionWorld.sub(cameraPosition));
    const detail = smoothstep(110.0, 10.0, camDist);
    const grain = noise2D(vec2(wx.mul(5.0), wz.mul(5.0))).sub(0.5).mul(0.0025);
    return bumpNormal(grain.sub(pavingJoints(uv().x, wx, wz).mul(0.006)).mul(detail));
  })();

  套贴图(mat, '花岗岩', 地面贴图坐标('花岗岩'), {粗糙混合: 0.4, });
  return mat;
}

function 创建公园围墙材质() {
  const mat = new THREE.MeshStandardNodeMaterial({
    metalness: 0.0,
    roughness: 0.9
  });

  mat.aoNode = canyonSkyAONode();

  const wallField = (wp, n) => {
    const u = wp.x.mul(abs(n.z)).add(wp.z.mul(abs(n.x)));
    const row = floor(wp.y.div(0.31));
    const off = hash2D(vec2(row, 3.7)).mul(1.3);
    const blockL = hash2D(vec2(row, 9.1)).mul(0.35).add(0.62);
    const id = hash2D(vec2(floor(u.add(off).div(blockL)), row));
    const mortar = max(gridLine(wp.y, 0.31, 0.016), gridLine(u.add(off), blockL, 0.018));
    return vec3(id, mortar, u);
  };

  mat.colorNode = Fn(() => {
    const wp = positionWorld;
    const n = normalWorldGeometry;
    const f = wallField(wp, n);
    const camDist = length(wp.sub(cameraPosition));
    const detail = smoothstep(160.0, 12.0, camDist);
    const rough = noise2D(vec2(f.z, wp.y).mul(5.0));
    const stone = mix(color(0x55524d), color(0x8a8378), f.x).mul(rough.mul(0.24).add(0.86));
    const wall = mix(stone, color(0x3a3833), f.y.mul(detail).mul(0.75));
    const coping = mix(color(0x8f8e88), color(0x75746d), noise2D(wp.xz.mul(0.7)));
    return mix(wall, coping, smoothstep(0.6, 0.9, n.y));
  })();

  mat.normalNode = Fn(() => {
    const wp = positionWorld;
    const n = normalWorldGeometry;
    const f = wallField(wp, n);
    const camDist = length(wp.sub(cameraPosition));
    const detail = smoothstep(90.0, 8.0, camDist).mul(float(1.0).sub(smoothstep(0.6, 0.9, n.y)));
    const relief = noise2D(vec2(f.z, wp.y).mul(3.0)).mul(0.012).sub(f.y.mul(0.012));
    return bumpNormal(relief.mul(detail));
  })();

  套贴图(mat, '洞石', 盒贴图坐标('洞石'), {粗糙混合: 0.4, });
  return mat;
}

function 创建铁栅栏材质() {
  const mat = new THREE.MeshStandardNodeMaterial({
    metalness: 0.55,
    roughness: 0.5,
    side: THREE.DoubleSide,
    alphaToCoverage: true
  });

  mat.colorNode = Fn(() => {
    const u = uv().x;
    const v = uv().y;
    const fw = fwidth(uv()).max(0.0001).toVar();
    const picketCoord = u.div(0.13);
    const postCoord = u.div(2.6).add(0.5);
    const picket = 滤波器脉冲(fract(picketCoord), 0.4, 0.6, fw.x.div(0.13))
      .mul(clamp(float(0.985).sub(v).div(fw.y).add(0.5), 0.0, 1.0));
    const post = 滤波器脉冲(fract(postCoord), 0.483, 0.517, fw.x.div(2.6));
    const rails = 滤波器脉冲(v, 0.872, 0.928, fw.y).add(滤波器脉冲(v, 0.098, 0.142, fw.y));
    const vertical = clamp(picket.add(post), 0.0, 1.0);
    const alpha = float(1.0).sub(float(1.0).sub(vertical).mul(float(1.0).sub(rails)));
    return vec4(color(0x171a17), alpha);
  })();

  return mat;
}

function 创建公园灯球材质() {
  const mat = new THREE.MeshStandardNodeMaterial({
    color: 0xece8dc,
    roughness: 0.35,
    metalness: 0.0
  });
  mat.emissiveNode = Fn(() => {
    const night = smoothstep(0.35, 1.3, 城市统一量.uInteriorGlow);
    return color(0xffd6a0).mul(night.mul(2.6).add(0.05));
  })();
  return mat;
}

function 创建公园灯光池材质() {
  const mat = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending });
  mat.colorNode = Fn(() => {
    const night = smoothstep(0.35, 1.3, 城市统一量.uInteriorGlow);
    const r = length(uv().sub(0.5)).mul(2.0);
    const falloff = pow(clamp(float(1.0).sub(r), 0.0, 1.0), 2.2);
    return color(0xffc890).mul(falloff.mul(night).mul(0.32));
  })();
  mat.opacityNode = float(1.0);
  mat.mrtNode = _transparentEffectMRT; 
  return mat;
}

function 创建隧道暗部材质() {
  const mat = new THREE.MeshBasicNodeMaterial({ color: 0x000000, transparent: true, depthWrite: false });
  mat.opacityNode = Fn(() => float(0.22).add(smoothstep(0.0, 1.0, uv().x).mul(0.76)))();
  mat.mrtNode = _transparentEffectMRT; 
  return mat;
}

function 创建售票亭台阶材质(baseY = 0.24, riserH = 0.18) {
  const mat = new THREE.MeshStandardNodeMaterial({
    color: 0xb3122a,
    roughness: 0.14,
    metalness: 0.08
  });
  const stepFract = () => fract(positionWorld.y.sub(baseY).div(riserH));
  mat.colorNode = Fn(() => {
    const n = normalWorldGeometry;
    const riser = abs(n.z).mul(float(1.0).sub(abs(n.y)));
    const scuff = noise2D(positionWorld.xz.mul(1.7)).mul(0.12);
    return mix(color(0xa30f24), color(0xd4182e), riser.mul(0.6)).mul(float(0.94).sub(scuff));
  })();
  mat.emissiveNode = Fn(() => {
    const n = normalWorldGeometry;
    const night = smoothstep(0.35, 1.3, 城市统一量.uInteriorGlow);
    const riser = abs(n.z).mul(float(1.0).sub(abs(n.y)));
    const nosing = smoothstep(0.82, 0.97, stepFract()).mul(riser);
    const glow = mix(float(0.16), float(1.35), night);
    return color(0xff1430).mul(glow.mul(riser.mul(0.55).add(0.45))).add(color(0xff5a66).mul(nosing.mul(mix(0.3, 2.2, night))));
  })();
  return mat;
}

function 创建大理石块材材质() {
  const mat = new THREE.MeshStandardNodeMaterial({ metalness: 0.0, roughness: 0.6 });
  mat.aoNode = canyonSkyAONode();
  mat.colorNode = Fn(() => {
    const wp = positionWorld;
    const n = normalWorldGeometry;
    const vertical = float(1.0).sub(abs(n.y));
    const u = wp.x.mul(abs(n.z)).add(wp.z.mul(abs(n.x)));
    const row = floor(wp.y.div(0.62));
    const off = hash2D(vec2(row, 5.3)).mul(1.4);
    const detail = smoothstep(240.0, 15.0, length(wp.sub(cameraPosition)));
    const joints = max(gridLine(wp.y, 0.62, 0.012), gridLine(u.add(off), 1.45, 0.012)).mul(vertical).mul(detail);
    const blockTone = hash2D(vec2(floor(u.add(off).div(1.45)), row));
    const vein = noise2D(vec2(u.mul(1.3).add(wp.y.mul(0.7)), wp.y.mul(2.1)));
    const base = mix(color(0xa9a293), color(0xc4bdae), blockTone.mul(0.55).add(vein.mul(0.45)));
    const streaks = smoothstep(0.55, 0.9, noise2D(vec2(u.mul(2.7), wp.y.mul(0.08)))).mul(0.14).mul(vertical);
    const grime = smoothstep(3.6, 0.2, wp.y).mul(0.24);
    return base.mul(float(1.0).sub(streaks).sub(grime)).mul(float(1.0).sub(joints.mul(0.4)));
  })();
  套贴图(mat, '花岗岩', 墙面贴图坐标('花岗岩'), {粗糙混合: 0.35, });
  return mat;
}

function 创建树池箅材质() {
  const mat = new THREE.MeshStandardNodeMaterial({
    metalness: 0.45,
    roughness: 0.68
  });

  mat.aoNode = canyonSkyAONode();

  mat.colorNode = Fn(() => {
    const r = length(positionLocal.xz);
    const concentricSlots = smoothstep(0.35, 0.52, fract(r.mul(11.0)));
    const radialRibs = smoothstep(0.25, 0.45, abs(sin(positionLocal.x.mul(14.0)).mul(cos(positionLocal.z.mul(14.0)))));
    return mix(color(0x141312), color(0x3b3936), max(concentricSlots, radialRibs));
  })();

  return mat;
}

function roadPuddleField(wx, wz) {
  const nMacro = tableNoise(vec2(wx.mul(0.095), wz.mul(0.075))).x;
  const nMid = tableNoise(vec2(wx.mul(0.25).add(19.4), wz.mul(0.22).add(11.8))).y;
  const nDetail = tableNoise(vec2(wx.mul(0.68).sub(7.3), wz.mul(0.68).add(29.1))).z;
  const spawnPool = smoothstep(4.2, 1.4, length(vec2(wx.sub(1.6), wz.sub(122.8)))).mul(0.10);
  return nMacro.mul(0.52).add(nMid.mul(0.34)).add(nDetail.mul(0.14)).add(spawnPool);
}

function roadWetMasks(field, drainage = 0.0) {
  const w = 城市统一量.uRoadWetness;
  const level = mix(float(0.86), float(0.56), clamp(w.sub(0.1).div(0.55), 0.0, 1.0)).add(drainage);
  const damp = smoothstep(level.sub(0.09), level.sub(0.015), field);
  const puddle = smoothstep(level, level.add(0.022), field).mul(smoothstep(0.1, 0.22, w));
  const film = smoothstep(0.2, 0.8, w);
  return vec3(damp, puddle, film);
}

function fadedDetail(active, flat, detail) {
  const out = float(flat).toVar();
  If(active, () => {
    out.assign(detail());
  });
  return out;
}

const patchCell = (wxz) => floor(wxz.div(11.0));
const roadWorn = (wxz) => smoothstep(0.5, 0.78, tableNoise(wxz.mul(0.045).add(71.0)).x);
const roadWear = Fn(([wxz, px, pa, pb, worn]) => {
  const pCell = patchCell(wxz);
  const hasPatch = step(0.5, pa.x);
  const trench = step(0.6, pa.y);
  const alongX = step(0.5, pa.z);
  const pCentre = pCell.add(0.5).add(vec2(pa.w, pb.x).sub(0.5).mul(mix(float(0.4), float(0.08), trench))).mul(11.0);
  const cutHalf = vec2(pb.y.mul(1.8).add(0.6), pb.z.mul(1.4).add(0.5));
  const trenchLong = pb.w.mul(2.0).add(2.4);
  const trenchNarrow = fract(pa.x.mul(7.31).add(pb.w.mul(3.17))).mul(0.25).add(0.3);
  const trenchHalf = mix(vec2(trenchNarrow, trenchLong), vec2(trenchLong, trenchNarrow), alongX);
  const pHalf = mix(cutHalf, trenchHalf, trench);
  const pq = abs(wxz.sub(pCentre)).sub(pHalf);
  const patchDist = max(pq.x, pq.y);

  const hCell = floor(wxz.div(7.0)).toVar();
  const ha = tableCell(hCell.add(vec2(53.0, 211.0))).toVar();
  const hCentre = hCell.add(ha.xy.mul(0.6).add(0.2)).mul(7.0);
  const pothole = float(0.0).toVar();
  If(ha.z.greaterThanEqual(float(0.975).sub(worn.mul(0.12))), () => {
    const hRadius = ha.w.mul(0.24).add(0.12);
    const hDist = length(wxz.sub(hCentre)).mul(tableNoise(wxz.mul(6.0)).w.sub(0.5).mul(0.5).add(1.0));
    pothole.assign(smoothstep(hRadius.add(px), hRadius.mul(0.35), hDist));
  });

  return vec3(patchDist, pothole, hasPatch);
});

function crackFamily(u, v, fu, fv, spacing, seed, sealedShare, runShare) {
  const band = floor(u.div(spacing)).toVar();
  const line = tableCell(vec2(band, seed)).toVar();
  const course = tableNoise(vec2(v.mul(0.22), band.mul(7.13).add(seed))).x.sub(0.5).mul(spacing * 0.1)
    .add(tableNoise(vec2(v.mul(3.1), band.mul(3.71).add(seed + 0.5))).y.sub(0.5).mul(0.04))
    .add(tableNoise(vec2(v.mul(17.0), band.mul(1.37).add(seed + 0.25))).z.sub(0.5).mul(0.012));
  const dist = abs(u.sub(band.add(line.x.mul(0.6).add(0.2)).mul(spacing)).sub(course));
  const run = smoothstep(0.5 - runShare * 0.5, 0.56 - runShare * 0.5, tableNoise(vec2(v.mul(0.14), band.mul(5.31).add(seed + 0.75))).w);
  const sealed = step(1.0 - sealedShare, line.y);
  const halfWidth = mix(line.z.mul(0.002).add(0.001), line.z.mul(0.015).add(0.015), sealed);
  const across = fu.add(fv.mul(0.3));
  const effWidth = max(halfWidth, across.mul(0.6));
  const cover = float(1.0).sub(smoothstep(effWidth, effWidth.add(across), dist)).mul(halfWidth.div(effWidth)).mul(run);
  return vec2(cover.mul(float(1.0).sub(sealed)), cover.mul(sealed));
}

const roadCracks = Fn(([wxz, foot, worn]) => {
  const out = vec2(0.0).toVar();
  If(min(foot.x, foot.y).lessThan(0.3), () => {
    const alongX = crackFamily(wxz.y, wxz.x, foot.y, foot.x, 6.5, 11.0, 0.55, 0.45);
    const alongZ = crackFamily(wxz.x, wxz.y, foot.x, foot.y, 7.5, 151.0, 0.55, 0.45);
    out.assign(max(alongX, alongZ));
    If(worn.greaterThan(0.001).and(min(foot.x, foot.y).lessThan(0.03)), () => {
      const blocksX = crackFamily(wxz.y, wxz.x, foot.y, foot.x, 1.3, 83.0, 0.0, 0.7);
      const blocksZ = crackFamily(wxz.x, wxz.y, foot.x, foot.y, 1.1, 197.0, 0.0, 0.7);
      out.x.assign(max(out.x, max(blocksX.x, blocksZ.x).mul(worn)));
    });
  });
  return out;
});

const ASPHALT_RELIEF = [
  { f: 8.5, a: 0.009, turn: 0.3 },
  { f: 19.0, a: 0.004, turn: 1.1 },
  { f: 36.0, a: 0.0028, turn: 2.3 },
  { f: 90.0, a: 0.005, turn: 0.7 },
  { f: 200.0, a: 0.0035, turn: 1.9 }
];
const 路面网格角 = 29.02 * Math.PI / 180;
const 车辙纵向频率 = 0.035;
const 车辙横向频率 = 2.2;
const 车辙阈值 = 0.62;
const 车辙过渡 = 0.22;
const 车辙暗化 = 0.3;
const 油带暗化 = 0.34;
const reliefCellsPerPixel = (i, extent) => extent.mul(ASPHALT_RELIEF[i].f);
const asphaltReliefResolved = (i, foot) => float(1.0).sub(smoothstep(0.2, 0.5, reliefCellsPerPixel(i, min(foot.x, foot.y))));
const asphaltReliefUnresolved = (i, foot) =>
  smoothstep(0.2, 0.5, reliefCellsPerPixel(i, foot.x)).add(smoothstep(0.2, 0.5, reliefCellsPerPixel(i, foot.y))).mul(0.5);
function asphaltReliefOctave(i, xz, gx, gy) {
  const { f, turn } = ASPHALT_RELIEF[i];
  const c = Math.cos(turn) * f, s = Math.sin(turn) * f;
  const turned = (v) => vec2(v.x.mul(c).sub(v.y.mul(s)), v.x.mul(s).add(v.y.mul(c)));
  return tableNoiseFiltered(turned(xz).add(13.7 * i), turned(gx), turned(gy)).x.sub(0.5).mul(ASPHALT_RELIEF[i].a);
}

function 创建路面材质() {
  const mat = new THREE.MeshPhysicalNodeMaterial({
    metalness: 0.0,
    roughness: 0.65
  });

  const cAsphaltDark = color(0x35373b);
  const cAsphaltLight = color(0x77797e);
  const cOldPatch = color(0x77787a);
  const cFreshPatch = color(0x3b3c3f);
  const cSealant = color(0x343537);
  const cIron = color(0x7a7875);
  const cGrime = color(0x3b3631);

  const pixelSize = length(fwidth(positionWorld.xz));
  const footprint = fwidth(positionWorld.xz);
  const pCell = patchCell(positionWorld.xz);
  const patchA = tableCell(pCell), patchB = tableCell(pCell.add(vec2(101.0, 37.0)));
  const worn = roadWorn(positionWorld.xz);
  const wear = roadWear(positionWorld.xz, pixelSize, patchA, patchB, worn);
  const patchDist = wear.x;
  const pothole = wear.y;
  const hasPatch = wear.z;
  const patchCover = smoothstep(pixelSize, pixelSize.negate(), patchDist).mul(hasPatch);
  const sealWidth = max(float(0.022), pixelSize.mul(0.75));
  const patchSeal = float(1.0).sub(smoothstep(sealWidth, sealWidth.add(pixelSize), abs(patchDist))).mul(float(0.022).div(sealWidth)).mul(hasPatch);
  const patchFresh = step(0.55, patchB.x);
  const cracks = roadCracks(positionWorld.xz, footprint, worn).mul(float(1.0).sub(patchCover));
  const crack = cracks.x;
  const tarSnake = cracks.y;
  const chipCell = 0.024;
  const chips = Fn(() => {
    const px = float(pixelSize).toVar();
    return fadedDetail(px.lessThan(0.012), 0.036, () => {
      const wxz = positionWorld.xz;
      const q = vec2(wxz.x.mul(0.8).sub(wxz.y.mul(0.6)), wxz.x.mul(0.6).add(wxz.y.mul(0.8))).div(chipCell);
      const cell = floor(q).toVar();
      const ca = tableCell(cell), cb = tableCell(cell.add(vec2(127.0, 61.0)));
      const v = fract(q).sub(ca.xy.mul(0.4).add(0.3)).toVar();
      const shape = ca.z.toVar();
      const heading = shape.mul(Math.PI * 7.0);
      const dir = vec2(cos(heading), sin(heading));
      const along = dot(v, dir);
      const across = dot(v, vec2(dir.y, dir.x.mul(-1.0)));
      const radius = ca.w.mul(0.13).add(0.17);
      const d = length(vec2(along, across.mul(shape.mul(0.6).add(1.0)))).sub(radius);
      const aa = px.div(chipCell);
      const stone = smoothstep(aa.mul(0.5), aa.mul(-0.5), d).mul(step(0.6, cb.x));
      const tone = cb.y.mul(0.6).add(0.4);
      return mix(float(0.036), stone.mul(tone), smoothstep(0.012, 0.006, px));
    });
  })();
  const oilDrip = Fn(() => {
    const px = float(pixelSize).toVar();
    const oilCell = floor(positionWorld.xz.div(2.5)).toVar();
    const oil = tableCell(oilCell.add(vec2(17.0, 233.0))).toVar();
    return fadedDetail(oil.x.greaterThanEqual(0.66), 0.0, () => {
      const oilCentre = oilCell.add(oil.yz.mul(0.6).add(0.2)).mul(2.5);
      const oilDist = length(positionWorld.xz.sub(oilCentre)).mul(tableNoise(positionWorld.xz.mul(5.0)).z.sub(0.5).mul(0.8).add(1.0));
      const oilRadius = oil.w.mul(0.25).add(0.1);
      return smoothstep(oilRadius.add(px), oilRadius.mul(0.3), oilDist).mul(fract(oil.x.mul(5.37)).mul(0.6).add(0.4));
    });
  })();

  const mhCell = floor(positionWorld.xz.div(14.0));
  const mh = tableCell(mhCell.add(vec2(71.0, 149.0)));
  const mhCentre = mhCell.add(mh.xy.mul(0.6).add(0.2)).mul(14.0);
  const mhOffset = positionWorld.xz.sub(mhCentre);
  const mhDist = length(mhOffset);
  const manhole = Fn(() => {
    const px = float(pixelSize).toVar();
    const r = float(mhDist).toVar();
    const out = vec3(0.0).toVar();
    If(mh.z.greaterThanEqual(0.66).and(r.lessThan(px.add(0.4))), () => {
      const aa = max(px, float(0.002));
      const inside = smoothstep(aa.mul(0.5).add(0.4), aa.mul(-0.5).add(0.4), r);
      const frame = smoothstep(0.33, aa.add(0.33), r);
      const rim = smoothstep(0.285, aa.add(0.285), r);
      const seam = float(1.0).sub(smoothstep(0.004, aa.add(0.004), abs(r.sub(0.33))));
      const turn = mh.w.mul(Math.PI * 2.0);
      const c = cos(turn), s = sin(turn);
      const q = vec2(mhOffset.x.mul(c).sub(mhOffset.y.mul(s)), mhOffset.x.mul(s).add(mhOffset.y.mul(c))).toVar();
      const edge = aa.div(0.05).mul(0.5);
      const boss = abs(fract(q.div(0.05)).sub(0.5));
      const waffle = smoothstep(edge.add(0.32), float(0.32).sub(edge), max(boss.x, boss.y));
      const ringEdge = aa.div(0.045).mul(0.5);
      const ring = smoothstep(ringEdge.add(0.28), float(0.28).sub(ringEdge), abs(fract(r.div(0.045)).sub(0.5)));
      const spokeAngle = fract(atan(q.y, q.x).mul(12.0 / (Math.PI * 2.0)));
      const spokeDist = float(0.5).sub(abs(spokeAngle.sub(0.5))).mul(r).mul(Math.PI * 2.0 / 12.0);
      const spoke = smoothstep(aa.mul(0.5).add(0.008), aa.mul(-0.5).add(0.008), spokeDist);
      const rings = max(ring, spoke.mul(step(0.06, r)));
      const pattern = mix(waffle, rings, step(0.5, fract(mh.w.mul(13.7))));
      const raised = mix(float(0.5), pattern, smoothstep(0.02, 0.008, px));
      const pick = float(1.0).sub(smoothstep(0.012, aa.add(0.012), min(length(q.sub(vec2(0.24, 0.0))), length(q.add(vec2(0.24, 0.0))))));
      const polished = max(raised, max(rim, frame.mul(0.85))).mul(float(1.0).sub(seam)).mul(float(1.0).sub(pick));
      const relief = polished.mul(0.004).sub(seam.mul(0.008)).sub(pick.mul(0.012));
      out.assign(vec3(inside, polished, relief));
    });
    return out;
  })();
  const isManhole = manhole.x;
  const mhPolish = manhole.y;

  const puddleField = roadPuddleField(positionWorld.x, positionWorld.z).add(pothole.mul(0.45));
  const wet = roadWetMasks(puddleField);
  const damp = wet.x;
  const puddle = wet.y;
  const film = wet.z;
  const viewDir = normalize(cameraPosition.sub(positionWorld));
  const waterFresnel = pow(float(1.0).sub(clamp(viewDir.y, 0.0, 1.0)), 5.0).mul(0.98).add(0.02);

  mat.aoNode = canyonSkyAONode();

  mat.colorNode = Fn(() => {
    const wx = positionWorld.x;
    const wz = positionWorld.z;
    const camDist = length(positionWorld.sub(cameraPosition)).toVar();
    const detail = smoothstep(240.0, 22.0, camDist).toVar();

    const gx = vec2(positionWorld.xz.dFdx()).toVar();
    const gy = vec2(positionWorld.xz.dFdy()).toVar();
    const grit = (v) => vec2(v.x.mul(0.8).sub(v.y.mul(0.6)), v.x.mul(0.6).add(v.y.mul(0.8))).mul(14.0);
    const fineGrit = (v) => vec2(v.x.mul(0.93).add(v.y.mul(0.37)), v.y.mul(0.93).sub(v.x.mul(0.37))).mul(33.0);
    const microAggregate = tableNoiseFiltered(grit(positionWorld.xz), grit(gx), grit(gy)).x
      .add(tableNoiseFiltered(fineGrit(positionWorld.xz).add(17.0), fineGrit(gx), fineGrit(gy)).z.sub(0.5));
    const fineGrain = tableNoiseFiltered(positionWorld.xz.mul(3.2), gx.mul(3.2), gy.mul(3.2)).y;
    const patchNoise = tableNoise(vec2(wx.mul(0.18), wz.mul(0.18))).z;
    const oilyStain = fadedDetail(camDist.lessThan(240.0), 0.0, () =>
      smoothstep(0.58, 0.84, tableNoise(vec2(wx.mul(0.42), wz.mul(0.42))).w).mul(detail));
    const mottle = tableNoise(vec2(wx.mul(0.9), wz.mul(0.9)).add(41.0)).x.mul(0.65).add(tableNoise(vec2(wx.mul(2.3), wz.mul(2.3)).add(7.0)).y.mul(0.35));

    const 沥青样 = 程序化贴图采样(positionWorld.xz.div(沥青贴图覆盖米));
    const 沥青颗粒 = 沥青样.r;
    const 沥青斑驳 = 沥青样.b;
    const 沥青大斑 = 沥青样.a;
    const 沿轴 = vec2(
      wx.mul(Math.cos(路面网格角)).add(wz.mul(Math.sin(路面网格角))),
      wz.mul(Math.cos(路面网格角)).sub(wx.mul(Math.sin(路面网格角)))
    );
    const 车辙 = max(
      smoothstep(车辙阈值, 车辙阈值 + 车辙过渡, tableNoise(vec2(沿轴.x.mul(车辙纵向频率), 沿轴.y.mul(车辙横向频率))).y),
      smoothstep(车辙阈值, 车辙阈值 + 车辙过渡, tableNoise(vec2(沿轴.y.mul(车辙纵向频率), 沿轴.x.mul(车辙横向频率))).x)
    );
    const 油带 = max(
      smoothstep(0.7, 0.92, tableNoise(vec2(沿轴.x.mul(0.02), 沿轴.y.mul(1.1)).add(53.0)).z),
      smoothstep(0.7, 0.92, tableNoise(vec2(沿轴.y.mul(0.02), 沿轴.x.mul(1.1)).add(91.0)).z)
    );
    const baseAsphalt = mix(
      cAsphaltDark,
      cAsphaltLight,
      沥青颗粒.sub(0.5).mul(0.62)
        .add(沥青斑驳.sub(0.5).mul(0.30))
        .add(沥青大斑.sub(0.5).mul(0.34))
        .add(smoothstep(0.3, 0.7, mottle).sub(0.5).mul(0.26))
        .add(microAggregate.sub(0.35).mul(0.16))
        .add(patchNoise.sub(0.5).mul(0.16))
        .add(fineGrain.sub(0.5).mul(0.10))
        .add(0.48)
    )
      .mul(float(1.0).sub(oilyStain.mul(0.18)))
      .mul(float(1.0).sub(车辙.mul(车辙暗化)))
      .mul(float(1.0).sub(油带.mul(油带暗化)));

    const patchCol = mix(mix(baseAsphalt, cOldPatch, 0.45).mul(1.08), cFreshPatch, patchFresh);
    const repaired = mix(baseAsphalt, patchCol, patchCover)
      .mul(float(1.0).sub(patchSeal.mul(0.5)))
      .add(chips.mul(0.065).mul(float(1.0).sub(patchCover.mul(patchFresh))).mul(float(1.0).sub(max(tarSnake, crack))))
      .mul(float(1.0).sub(oilDrip.mul(0.45)))
      .mul(float(1.0).sub(pothole.mul(0.4)));
    const sealedCracked = mix(repaired, cSealant, tarSnake).mul(float(1.0).sub(crack.mul(0.75)));

    const wetDarkening = mix(mix(float(1.0), float(0.72), damp), float(0.6), puddle).mul(mix(float(1.0), float(0.8), film));
    const 掠权重 = smoothstep(float(掠射路面细节.近景远米), float(掠射路面细节.近景近米), length(positionWorld.sub(cameraPosition)))
      .mul(smoothstep(float(掠射路面细节.掠射止角), float(掠射路面细节.掠射起角), abs(viewDir.y)));
    const 掠梯度x = vec2(positionWorld.xz.dFdx()).mul(vec2(2.2, 11.0));
    const 掠梯度y = vec2(positionWorld.xz.dFdy()).mul(vec2(2.2, 11.0));
    const 掠纹 = tableNoiseFiltered(vec2(wx.mul(2.2), wz.mul(11.0)).add(73.0), 掠梯度x, 掠梯度y).z.sub(0.5);
    const 掠反照 = 掠纹.mul(0.16).mul(掠权重).add(1.0);
    return mix(sealedCracked, mix(cGrime, cIron, mhPolish), isManhole).mul(wetDarkening).mul(掠反照);
  })();

  mat.roughnessNode = Fn(() => {
    const foot = vec2(footprint).toVar();
    let unresolved = float(0.0);
    for (let i = 0; i < ASPHALT_RELIEF.length; i++) {
      const slope = 0.384 * ASPHALT_RELIEF[i].a * ASPHALT_RELIEF[i].f;
      unresolved = unresolved.add(asphaltReliefUnresolved(i, foot).mul(2.0 * slope * slope));
    }
    const 沥青粗样 = 程序化贴图采样(positionWorld.xz.div(沥青贴图覆盖米)).b;
    const micro = float(0.58).add(worn.mul(0.06)).add(tableNoise(positionWorld.xz.mul(0.7).add(5.0)).w.sub(0.5).mul(0.1))
      .add(沥青粗样.sub(0.5).mul(0.22));
    const asphalt = sqrt(sqrt(pow(micro, 4.0).add(unresolved)));
    const dry = mix(asphalt, float(0.45), max(patchSeal, tarSnake))
      .sub(oilDrip.mul(0.15))
      .sub(patchCover.mul(patchFresh).mul(0.06))
      .add(pothole.mul(0.1))
      .add(crack.mul(0.1));
    const road = mix(dry, mix(float(0.88), float(0.56), mhPolish), isManhole);
    const filmed = mix(road, float(0.68), film.mul(0.7));
    const wetRough = mix(filmed, float(0.4), damp.mul(0.85));
    const 掠权重 = smoothstep(float(掠射路面细节.近景远米), float(掠射路面细节.近景近米), length(positionWorld.sub(cameraPosition)))
      .mul(smoothstep(float(掠射路面细节.掠射止角), float(掠射路面细节.掠射起角), abs(viewDir.y)));
    const 掠梯度x = vec2(positionWorld.xz.dFdx()).mul(vec2(1.7, 8.5));
    const 掠梯度y = vec2(positionWorld.xz.dFdy()).mul(vec2(1.7, 8.5));
    const 掠糙纹 = tableNoiseFiltered(vec2(positionWorld.x.mul(1.7), positionWorld.z.mul(8.5)).add(37.0), 掠梯度x, 掠梯度y).x.sub(0.5);
    const 掠糙 = 掠糙纹.mul(掠射路面细节.第二粗糙振幅).mul(掠权重);
    return clamp(mix(wetRough, float(0.1), puddle).add(掠糙), 0.0, 1.0);
  })();

  mat.anisotropyNode = vec2(Math.cos(掠射路面细节.各向异性转角), Math.sin(掠射路面细节.各向异性转角))
    .mul(float(掠射路面细节.各向异性强度).mul(smoothstep(float(掠射路面细节.近景远米), float(掠射路面细节.近景近米), length(positionWorld.sub(cameraPosition)))));

  const waterMetal = clamp(waterFresnel.mul(1.6), 0.0, 0.85).mul(max(puddle, max(damp.mul(0.35), film.mul(0.15))));
  mat.metalnessNode = mix(waterMetal, mhPolish, isManhole.mul(float(1.0).sub(puddle)));

  mat.diffuseRoughnessNode = float(0.4).mul(float(1.0).sub(tarSnake.mul(0.6)))
    .mul(float(1.0).sub(max(puddle, max(damp.mul(0.8), film.mul(0.5)))));

  mat.normalNode = Fn(() => {
    const wx = positionWorld.x;
    const wz = positionWorld.z;
    const px = float(pixelSize).toVar();
    const coarseFade = smoothstep(0.12, 0.035, px).toVar();
    const midFade = smoothstep(0.035, 0.012, px).toVar();
    const ramp = max(float(0.012), px.mul(2.0));
    const gx = vec2(positionWorld.xz.dFdx()).toVar();
    const gy = vec2(positionWorld.xz.dFdy()).toVar();

    const swell = tableNoiseFine(vec2(wx.mul(0.55), wz.mul(0.55)).add(23.0)).x.sub(0.5).mul(0.02)
      .add(tableNoiseFine(vec2(wx.mul(1.9), wz.mul(1.9))).y.sub(0.5).mul(0.005));
    const ripples = fadedDetail(px.lessThan(0.3), 0.0, () =>
      tableNoiseFine(vec2(wx.mul(3.6), wz.mul(3.6)).add(61.0)).z.sub(0.5).mul(0.004).mul(smoothstep(0.3, 0.1, px)));
    const foot = vec2(footprint).toVar();
    let relief = float(0.0);
    for (let i = 0; i < ASPHALT_RELIEF.length; i++) {
      relief = relief.add(asphaltReliefOctave(i, positionWorld.xz, gx, gy).mul(asphaltReliefResolved(i, foot)));
    }
    const chipRelief = chips.mul(0.0015).mul(midFade);
    const 沥青粒高 = 程序化贴图采样(positionWorld.xz.div(沥青贴图覆盖米)).g.sub(0.5).mul(0.0045);
    const snakeBead = tarSnake.mul(0.0018);
    const crackGroove = crack.mul(0.003).mul(smoothstep(0.03, 0.006, px));
    const patchStep = smoothstep(ramp, ramp.negate(), patchDist).mul(hasPatch).mul(0.004);
    const sealBead = float(1.0).sub(smoothstep(0.0, max(float(0.03), ramp), abs(patchDist))).mul(hasPatch).mul(0.0015);
    const bowl = pothole.mul(0.03);
    const manholeRelief = manhole.z.sub(0.004).mul(coarseFade);

    const 掠权重 = smoothstep(float(掠射路面细节.近景远米), float(掠射路面细节.近景近米), length(positionWorld.sub(cameraPosition)))
      .mul(smoothstep(float(掠射路面细节.掠射止角), float(掠射路面细节.掠射起角), abs(viewDir.y)));
    const 掠坐标 = vec2(wx.mul(2.2), wz.mul(11.0)).add(73.0);
    const 掠梯度x = vec2(positionWorld.xz.dFdx()).mul(vec2(2.2, 11.0));
    const 掠梯度y = vec2(positionWorld.xz.dFdy()).mul(vec2(2.2, 11.0));
    const 掠纹 = tableNoiseFiltered(掠坐标, 掠梯度x, 掠梯度y).z.sub(0.5)
      .add(tableNoiseFiltered(掠坐标.mul(3.1).add(19.0), 掠梯度x.mul(3.1), 掠梯度y.mul(3.1)).x.sub(0.5).mul(0.55));
    const 掠起伏 = 掠纹.mul(掠射路面细节.第二法线强度).mul(掠权重);

    const height = swell.add(ripples).add(relief.mul(float(1.0).sub(film.mul(0.5)))).add(沥青粒高).add(chipRelief).add(snakeBead)
      .sub(crackGroove).add(patchStep).add(sealBead).sub(bowl).add(掠起伏);
    return bumpNormal(mix(height, manholeRelief, isManhole).mul(float(1.0).sub(puddle)));
  })();

  mat.emissiveNode = Fn(() => {
    const wx = positionWorld.x;
    const wz = positionWorld.z;

    const roadFresnel = pow(clamp(float(1.0).sub(abs(viewDir.y)), 0.0, 1.0), 2.3);

    const skyMirror = mix(城市统一量.uSkyHorizonColor, 城市统一量.uSkyTopColor, 0.40).mul(0.10).toVar();

    const tsDist = clamp(float(1.0).sub(length(vec2(wx.add(212.0), wz.add(45.0))).div(145.0)), 0.0, 1.0).toVar();
    const reflectCol = vec3(skyMirror).toVar();
    If(tsDist.greaterThan(0.0), () => {
      const neonPatch = tableNoise(vec2(wx.mul(0.15), wz.mul(0.15))).x;
      const neonCol = mix(color(0xff2a85), color(0x2ad4ff), neonPatch).mul(0.32);
      reflectCol.assign(mix(skyMirror, neonCol, tsDist.mul(0.65)));
    });

    return reflectCol.mul(max(puddle, film.mul(0.35))).mul(roadFresnel).mul(城市统一量.uInteriorGlow).mul(0.07);
  })();

  套贴图(mat, '沥青', 地面贴图坐标('沥青'), {粗糙混合: 0.45, });
  mat.name = '路面';
  return mat;
}

let _roadPaintMaterial = null;

function 创建路面标线材质() {
  if (_roadPaintMaterial) return _roadPaintMaterial;
  const mat = new THREE.MeshStandardNodeMaterial({
    vertexColors: true,
    transparent: true,
    depthWrite: false,
    metalness: 0.0
  });
  mat.mrtNode = _transparentEffectMRT;
  mat.polygonOffset = true;
  mat.polygonOffsetFactor = 贴花深度偏移表.索引偏置;
  mat.polygonOffsetUnits = 贴花深度偏移表.索引偏置 * 2;

  const paint = attribute('paint', 'vec3');
  const 附加 = attribute('附加', 'vec4');
  const side = 附加.xy;
  const 图集格 = attribute('图集', 'vec4');
  const 贴花 = attribute('贴花', 'vec3');
  const 贴花框 = attribute('贴花框', 'vec4');
  const 贴花轴 = 附加.z;
  const 贴花种 = 附加.w;
  const sideOffset = vec3(side.x, 0.0, side.y);

  const widen = Fn(() => {
    const toClip = (p) => cameraProjectionMatrix.mul(cameraViewMatrix.mul(vec4(p, 1.0)));
    const edge = toClip(positionGeometry).toVar();
    const centre = toClip(positionGeometry.sub(sideOffset)).toVar();
    const halfWidthPx = length(edge.xy.div(edge.w).sub(centre.xy.div(centre.w)).mul(screenSize).mul(0.5));
    const inFront = step(0.05, min(edge.w, centre.w));
    return clamp(float(0.75).div(max(halfWidthPx, 0.001)), 1.0, 16.0).mul(inFront).max(1.0);
  })();
  mat.positionNode = positionGeometry.add(sideOffset.mul(widen.sub(1.0)));

  const 沿 = fract(贴花.x.div(max(贴花.z, 0.001)));
  const 横 = clamp(贴花.y, 0.0, 1.0);
  const 轴 = step(0.5, 贴花轴);
  const 局部u = mix(mix(贴花框.x, 贴花框.y, 沿), mix(贴花框.x, 贴花框.y, 横), 轴);
  const 局部v = mix(mix(贴花框.z, 贴花框.w, 横), mix(贴花框.z, 贴花框.w, 沿), 轴);
  const 图集UV = vec2(
    图集格.x.add(局部u.mul(图集格.z).mul(1.0 - 2.0 * 图集取样内缩)).add(图集格.z.mul(图集取样内缩)),
    图集格.y.add(局部v.mul(图集格.w).mul(1.0 - 2.0 * 图集取样内缩)).add(图集格.w.mul(图集取样内缩))
  );
  const 标线样 = 取图集节点('标线', 图集UV);

  const t = 贴花.x.div(max(paint.y, 0.001));
  const footprint = max(fwidth(t), 0.0001);
  const duty = paint.z;
  const onSoFar = (x) => floor(x).mul(duty).add(clamp(fract(x).sub(float(1.0).sub(duty).mul(0.5)), 0.0, duty));
  const dashes = onSoFar(t.add(footprint.mul(0.5))).sub(onSoFar(t.sub(footprint.mul(0.5)))).div(footprint);

  const xz = positionWorld.xz;
  const camDist = length(positionWorld.sub(cameraPosition));
  const detail = smoothstep(70.0, 15.0, camDist);
  const distFade = smoothstep(1650.0, 1300.0, camDist);
  const 种偏 = 贴花种.mul(0.37);
  const wear = Fn(() => {
    const w = float(0.5).toVar();
    If(detail.greaterThan(0.001), () => {
      w.assign(mix(float(0.5), noise2D(xz.mul(0.8).add(vec2(种偏))).mul(0.6).add(noise2D(xz.mul(2.3).add(vec2(种偏))).mul(0.4)), detail));
    });
    return w;
  })();
  const 磨损率 = smoothstep(0.1, 0.6, wear).mul(0.4).add(0.55);
  mat.opacityNode = 标线样.a.mul(dashes).mul(varying(float(1.0).div(widen))).mul(磨损率).mul(distFade);

  const puddle = Fn(() => {
    const p = float(0.0).toVar();
    If(城市统一量.uRoadWetness.greaterThan(0.1), () => {
      p.assign(roadWetMasks(roadPuddleField(positionWorld.x, positionWorld.z)).y);
    });
    return p;
  })();
  const film = smoothstep(0.2, 0.8, 城市统一量.uRoadWetness);
  const 漆色 = 标线样.rgb.mul(贴花种.mul(0.04).add(0.96));
  mat.colorNode = 漆色.mul(vec3(mix(float(1.0), float(0.72), puddle).mul(mix(float(1.0), float(0.86), film))));
  mat.roughnessNode = 标线样.a.mul(0.12).add(mix(mix(float(0.62), float(0.42), film), float(0.2), puddle));
  mat.aoNode = canyonSkyAONode();

  _roadPaintMaterial = mat;
  return mat;
}

function 创建人行道材质() {
  const mat = new THREE.MeshStandardNodeMaterial({
    metalness: 0.0,
    roughness: 0.88
  });

  const cConcreteA = color(0xa7a197);
  const cConcreteB = color(0x8e887e);
  const cGumOld = color(0x77756f);
  const cGumNew = color(0x34332f);

  const swField = noise2D(vec2(positionWorld.x.mul(0.14).add(7.4), positionWorld.z.mul(0.14).sub(13.1))).mul(0.65)
    .add(noise2D(vec2(positionWorld.x.mul(0.38), positionWorld.z.mul(0.38))).mul(0.35));
  const swWet = roadWetMasks(swField, 0.06);
  const swPuddle = swWet.y.mul(smoothstep(0.5, 0.9, normalWorldGeometry.y));
  const swFresnel = pow(float(1.0).sub(clamp(normalize(cameraPosition.sub(positionWorld)).y, 0.0, 1.0)), 5.0).mul(0.98).add(0.02);
  const pixelSize = length(fwidth(positionWorld.xz));
  const 足迹 = fwidth(positionWorld.xz);
  const 细节尺度 = min(足迹.x, 足迹.y);

  const FLAG = 1.524;
  const wxz = positionWorld.xz;
  const flagCoord = wxz.div(FLAG);
  const flagId = floor(flagCoord);
  const flagHash = hash2D(flagId);
  const flagLocal = fract(flagCoord).sub(0.5);
  const edgeDist = float(0.5).sub(max(abs(flagLocal.x), abs(flagLocal.y))).mul(FLAG);
  const replaced = step(0.86, flagHash);
  const gridBand = (halfWidth) => max(gridLine(positionWorld.x, FLAG, halfWidth), gridLine(positionWorld.z, FLAG, halfWidth));
  const joints = gridBand(0.003);
  const jointGrime = gridBand(0.018);
  const tooledBand = gridBand(0.045).sub(jointGrime).max(0.0);

  const gumCell = 0.32;
  const gumCoord = wxz.div(gumCell);
  const gumId = floor(gumCoord);
  const gum = Fn(() => {
    const px = float(pixelSize).toVar();
    const notReplaced = float(1.0).sub(replaced.mul(0.8)).toVar();
    const coord = vec2(gumCoord).toVar();
    const id = vec2(gumId).toVar();
    return fadedDetail(细节尺度.lessThan(0.04), 0.0, () => {
      const gumDensity = smoothstep(0.3, 0.8, noise2D(wxz.mul(0.07).add(5.3))).mul(0.4).add(0.12).mul(notReplaced);
      return fadedDetail(hash2D(id.add(vec2(7.7, 3.3))).greaterThanEqual(float(1.0).sub(gumDensity)), 0.0, () => {
        const gumCentre = vec2(hash2D(id.add(vec2(11.3, 2.9))), hash2D(id.add(vec2(23.9, 17.4)))).mul(0.6).add(0.2);
        const gumRadius = hash2D(id.add(vec2(4.1, 31.7))).mul(0.011).add(0.006);
        const gumWobble = noise2D(coord.mul(9.0)).sub(0.5).mul(0.35).add(1.0);
        const gumDist = length(fract(coord).sub(gumCentre)).mul(gumCell).mul(gumWobble);
        const gumAA = max(px, 0.001);
        return smoothstep(gumRadius.add(gumAA), gumRadius.sub(gumAA.mul(0.5)), gumDist).mul(smoothstep(0.04, 0.015, 细节尺度));
      });
    });
  })();
  const gumAge = hash2D(gumId.add(vec2(19.1, 0.7)));

  const crackAngle = hash2D(flagId.add(vec2(5.5, 1.3))).mul(Math.PI);
  const crackOffset = hash2D(flagId.add(vec2(8.8, 6.2))).sub(0.5).mul(0.6);
  const crackWander = noise2D(wxz.mul(7.0)).sub(0.5).mul(0.02).add(noise2D(wxz.mul(1.7).add(3.7)).sub(0.5).mul(0.07));
  const crackDist = dot(flagLocal, vec2(cos(crackAngle), sin(crackAngle))).sub(crackOffset).mul(FLAG).add(crackWander);
  const hasCrack = step(0.875, hash2D(flagId.add(vec2(41.7, 9.2)))).mul(float(1.0).sub(replaced));
  const crack = lineAA(crackDist, 0.0012).mul(hasCrack).mul(smoothstep(0.004, 0.02, edgeDist));

  mat.aoNode = canyonSkyAONode();

  mat.colorNode = Fn(() => {
    const wx = positionWorld.x;
    const wz = positionWorld.z;
    const camDist = length(positionWorld.sub(cameraPosition)).toVar();
    const detail = smoothstep(190.0, 16.0, camDist).toVar();

    const tone = noise2D(vec2(wx.mul(0.48), wz.mul(0.48)));
    const stainField = noise2D(vec2(wx.mul(0.8), wz.mul(0.8)).add(17.0)).mul(0.65).add(noise2D(vec2(wx.mul(2.6), wz.mul(2.6))).mul(0.35));
    const stain = smoothstep(0.52, 0.86, stainField).mul(mix(float(0.24), float(0.08), replaced));
    const grit = fadedDetail(细节尺度.lessThan(0.07).and(camDist.lessThan(190.0)), 0.0, () =>
      noise2D(vec2(wx.mul(14.0), wz.mul(14.0))).sub(0.5).mul(0.07).mul(detail).mul(smoothstep(0.07, 0.02, 细节尺度)));
    const mottle = fadedDetail(细节尺度.lessThan(0.15), 0.0, () =>
      noise2D(vec2(wx.mul(3.1), wz.mul(3.1)).add(41.0)).mul(0.6).add(noise2D(vec2(wx.mul(7.3), wz.mul(7.3))).mul(0.4))
        .sub(0.5).mul(0.12).mul(smoothstep(0.15, 0.05, 细节尺度)));
    const aggregate = fadedDetail(细节尺度.lessThan(0.02), 0.0, () =>
      noise2D(vec2(wx.mul(55.0), wz.mul(55.0))).sub(0.5).mul(0.08).mul(smoothstep(0.02, 0.006, 细节尺度)));

    const flagTone = flagHash.sub(0.5).mul(0.2).add(1.0).mul(mix(float(1.0), float(1.1), replaced));
    const 铺装颗粒 = 程序化贴图采样(positionWorld.xz.div(铺装贴图覆盖米));
    const concrete = mix(cConcreteB, cConcreteA, tone.mul(0.55).add(铺装颗粒.r.mul(0.45)))
      .mul(flagTone)
      .mul(float(1.0).sub(stain))
      .mul(mottle.add(1.0))
      .add(grit.add(aggregate).mul(0.6))
      .add(铺装颗粒.r.sub(0.5).mul(0.16))
      .mul(tooledBand.mul(0.08).add(1.0))
      .mul(float(1.0).sub(jointGrime.mul(0.18)));

    const withGum = mix(concrete, mix(cGumNew, cGumOld, gumAge), gum.mul(mix(float(0.9), float(0.45), gumAge)));
    const withJoints = withGum.mul(float(1.0).sub(joints.mul(0.85))).mul(float(1.0).sub(crack.mul(0.62))).mul(float(1.0).sub(jointGrime.mul(0.16)));

    return withJoints
      .mul(mix(float(1.0), float(0.72), max(swWet.x, swPuddle)))
      .mul(mix(float(1.0), float(0.8), swWet.z));
  })();

  mat.roughnessNode = Fn(() => {
    const dry = float(0.9).sub(flagHash.mul(0.06)).sub(tooledBand.mul(0.1)).sub(gum.mul(0.25));
    const wetRough = mix(dry, float(0.55), max(swWet.z, swWet.x.mul(0.7)));
    return mix(wetRough, float(0.2), swPuddle);
  })();

  mat.metalnessNode = clamp(swFresnel.mul(1.6), 0.0, 0.85).mul(max(swPuddle, swWet.z.mul(0.3)));

  mat.normalNode = Fn(() => {
    const wx = positionWorld.x;
    const wz = positionWorld.z;
    const px = float(pixelSize).toVar();
    const camDist = length(positionWorld.sub(cameraPosition)).toVar();
    const detail = smoothstep(140.0, 14.0, camDist);
    const rampPx = px.mul(2.0);

    const groove = float(1.0).sub(smoothstep(0.003, max(float(0.012), rampPx), edgeDist)).mul(0.006).mul(smoothstep(0.02, 0.006, 细节尺度));
    const tiltAngle = hash2D(flagId.add(vec2(2.3, 13.1))).mul(Math.PI * 2.0);
    const tiltSlope = hash2D(flagId.add(vec2(29.3, 3.7))).mul(0.012).mul(float(1.0).sub(replaced));
    const tilt = dot(flagLocal, vec2(cos(tiltAngle), sin(tiltAngle))).mul(FLAG).mul(tiltSlope)
      .mul(smoothstep(0.0, max(float(0.06), px.mul(3.0)), edgeDist));
    const grain = fadedDetail(camDist.lessThan(140.0), 0.0, () => noise2D(vec2(wx.mul(4.5), wz.mul(4.5))).sub(0.5).mul(0.003));
    const 铺装粒高 = 程序化贴图采样(positionWorld.xz.div(铺装贴图覆盖米)).g.sub(0.5).mul(0.0032);
    const pores = fadedDetail(细节尺度.lessThan(0.012), 0.0, () =>
      noise2D(vec2(wx.mul(38.0), wz.mul(38.0))).sub(0.5).mul(0.0008).mul(smoothstep(0.012, 0.004, px)));
    const height = grain.add(铺装粒高).add(pores).add(tilt).sub(groove).sub(crack.mul(0.0015)).add(gum.mul(0.0008))
      .mul(detail).mul(float(1.0).sub(swPuddle));
    return bumpNormal(height);
  })();

  套贴图(mat, '人行道板', 地面贴图坐标('人行道板'), {粗糙混合: 0.5, });
  mat.name = '人行道';
  return mat;
}

function 创建路缘石材质() {
  const mat = new THREE.MeshStandardNodeMaterial({
    metalness: 0.06,
    roughness: 0.72
  });

  mat.aoNode = canyonSkyAONode();

  mat.colorNode = Fn(() => {
    const wx = positionWorld.x;
    const wz = positionWorld.z;
    const camDist = length(positionWorld.sub(cameraPosition)).toVar();
    const detail = smoothstep(180.0, 16.0, camDist).toVar();

    const tone = noise2D(vec2(wx.mul(0.6), wz.mul(0.6)));
    const speckle = fadedDetail(camDist.lessThan(180.0), 0.0, () =>
      noise2D(vec2(wx.mul(18.0), wz.mul(18.0))).sub(0.5).mul(0.06).mul(detail));
    const stone = mix(color(0x4c4c45), color(0x63635a), tone).add(speckle);

    const joints = max(gridLine(wx, 1.5, 0.005), gridLine(wz, 1.5, 0.005)).mul(detail);
    const topFace = smoothstep(0.5, 0.85, normalWorldGeometry.y);
    const wetFilm = smoothstep(0.2, 0.8, 城市统一量.uRoadWetness); 
    return mix(stone.mul(0.68), stone, topFace).mul(float(1.0).sub(joints.mul(0.42))).mul(mix(float(1.0), float(0.78), wetFilm));
  })();

  mat.roughnessNode = mix(float(0.72), float(0.5), smoothstep(0.2, 0.8, 城市统一量.uRoadWetness));

  mat.normalNode = Fn(() => {
    const wx = positionWorld.x;
    const wz = positionWorld.z;
    const camDist = length(positionWorld.sub(cameraPosition)).toVar();
    const grain = fadedDetail(camDist.lessThan(120.0), 0.0, () =>
      noise2D(vec2(wx.mul(5.5), wz.mul(5.5))).sub(0.5).mul(0.0022).mul(smoothstep(120.0, 12.0, camDist)));
    return bumpNormal(grain);
  })();

  mat.name = '路缘石';
  return mat;
}

const _billboardCache = new Map();

function createBillboardCanvasTexture(themeKey) {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 256;
  const ctx = c.getContext('2d');

  if (themeKey === 0) {
    const grad = ctx.createLinearGradient(0, 0, 512, 256);
    grad.addColorStop(0, '#2a0412');
    grad.addColorStop(0.5, '#580a22');
    grad.addColorStop(1, '#1c030c');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 512, 256);

    ctx.strokeStyle = '#ffcf58';
    ctx.lineWidth = 6;
    ctx.strokeRect(10, 10, 492, 236);
    ctx.strokeStyle = '#ff9824';
    ctx.lineWidth = 2;
    ctx.strokeRect(18, 18, 476, 220);

    const rad = ctx.createRadialGradient(256, 118, 12, 256, 118, 185);
    rad.addColorStop(0, 'rgba(255, 214, 102, 0.55)');
    rad.addColorStop(1, 'rgba(40, 4, 18, 0.0)');
    ctx.fillStyle = rad;
    ctx.fillRect(18, 18, 476, 220);

    ctx.fillStyle = '#ffdf78';
    ctx.font = '800 18px Inter, Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(广告文案('剧院.眉标'), 256, 46);

    ctx.fillStyle = '#ffffff';
    ctx.font = '900 44px Inter, Arial, sans-serif';
    ctx.fillText(广告文案('剧院.剧名'), 256, 102);

    ctx.fillStyle = '#ffc845';
    ctx.font = '900 26px Inter, Arial, sans-serif';
    ctx.fillText(广告文案('剧院.副标题'), 256, 138);

    ctx.fillStyle = '#18040a';
    ctx.fillRect(36, 158, 440, 42);
    ctx.strokeStyle = '#ffcf58';
    ctx.lineWidth = 2;
    ctx.strokeRect(36, 158, 440, 42);

    ctx.fillStyle = '#fff3c4';
    ctx.font = '800 20px Inter, Arial, sans-serif';
    ctx.fillText(广告文案('剧院.剧评'), 256, 185);

    ctx.fillStyle = '#ffae42';
    ctx.font = '700 16px JetBrains Mono, monospace';
    ctx.fillText(广告文案('剧院.场次'), 256, 226);
  } else if (themeKey === 1) {
    const grad = ctx.createLinearGradient(0, 0, 0, 256);
    grad.addColorStop(0, '#04122c');
    grad.addColorStop(1, '#08264e');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 512, 256);

    ctx.strokeStyle = 'rgba(56, 189, 248, 0.18)';
    ctx.lineWidth = 1;
    for (let x = 32; x < 512; x += 32) {
      ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, 256); ctx.stroke();
    }
    for (let y = 32; y < 256; y += 32) {
      ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(512, y); ctx.stroke();
    }

    ctx.fillStyle = '#0052cc';
    ctx.fillRect(0, 0, 512, 46);
    ctx.fillStyle = '#ffffff';
    ctx.font = '900 24px Inter, Arial, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(广告文案('交易所.抬头'), 18, 31);
    ctx.fillStyle = '#00f5a0';
    ctx.textAlign = 'right';
    ctx.font = '800 20px JetBrains Mono, monospace';
    ctx.fillText(广告文案('交易所.涨幅'), 494, 31);

    const pts = [
      [24, 182], [75, 168], [125, 174], [175, 142], [225, 148],
      [280, 116], [335, 124], [390, 92], [445, 78], [492, 64]
    ];
    ctx.beginPath();
    ctx.moveTo(pts[0][0], 200);
    for (const [px, py] of pts) ctx.lineTo(px, py);
    ctx.lineTo(pts[pts.length - 1][0], 200);
    ctx.closePath();
    const areaGrad = ctx.createLinearGradient(0, 60, 0, 200);
    areaGrad.addColorStop(0, 'rgba(0, 245, 160, 0.50)');
    areaGrad.addColorStop(1, 'rgba(0, 245, 160, 0.02)');
    ctx.fillStyle = areaGrad;
    ctx.fill();

    ctx.beginPath();
    for (let i = 0; i < pts.length; i++) {
      if (i === 0) ctx.moveTo(pts[i][0], pts[i][1]);
      else ctx.lineTo(pts[i][0], pts[i][1]);
    }
    ctx.strokeStyle = '#00f5a0';
    ctx.lineWidth = 5;
    ctx.stroke();

    ctx.fillStyle = '#030b1a';
    ctx.fillRect(0, 206, 512, 50);
    ctx.fillStyle = '#38d8ff';
    ctx.font = '800 20px JetBrains Mono, monospace';
    ctx.textAlign = 'center';
    ctx.fillText(广告文案('交易所.指数'), 256, 238);
  } else if (themeKey === 2) {
    const grad = ctx.createLinearGradient(0, 0, 512, 256);
    grad.addColorStop(0, '#b8061e');
    grad.addColorStop(0.5, '#e6122e');
    grad.addColorStop(1, '#9e0418');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 512, 256);

    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.moveTo(0, 170);
    ctx.bezierCurveTo(160, 110, 340, 225, 512, 148);
    ctx.lineTo(512, 192);
    ctx.bezierCurveTo(340, 260, 160, 150, 0, 210);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#ffe082';
    ctx.font = '800 18px Inter, Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(广告文案('可乐.顶部'), 256, 48);

    ctx.fillStyle = '#ffffff';
    ctx.font = 'italic 900 54px Georgia, serif';
    ctx.fillText(广告文案('可乐.品牌'), 256, 108);

    ctx.fillStyle = '#fff5cc';
    ctx.font = '800 22px Inter, Arial, sans-serif';
    ctx.fillText(广告文案('可乐.标语'), 256, 148);

    ctx.fillStyle = '#ffffff';
    ctx.font = '700 17px JetBrains Mono, monospace';
    ctx.fillText(广告文案('可乐.底部'), 256, 236);
  } else if (themeKey === 3) {
    const grad = ctx.createRadialGradient(256, 128, 16, 256, 128, 260);
    grad.addColorStop(0, '#2c2218');
    grad.addColorStop(1, '#0c0908');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 512, 256);

    ctx.strokeStyle = '#d4af37';
    ctx.lineWidth = 4;
    ctx.strokeRect(12, 12, 488, 232);

    const cx = 118;
    const cy = 128;
    ctx.beginPath();
    ctx.arc(cx, cy, 74, 0, Math.PI * 2);
    ctx.fillStyle = '#14110e';
    ctx.fill();
    ctx.lineWidth = 6;
    ctx.strokeStyle = '#e5c158';
    ctx.stroke();

    for (let h = 0; h < 12; h++) {
      const a = (h * Math.PI) / 6;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(a) * 58, cy + Math.sin(a) * 58);
      ctx.lineTo(cx + Math.cos(a) * 67, cy + Math.sin(a) * 67);
      ctx.strokeStyle = '#f5d97e';
      ctx.lineWidth = h % 3 === 0 ? 4 : 2;
      ctx.stroke();
    }
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(cx - 26, cy - 34);
    ctx.moveTo(cx, cy);
    ctx.lineTo(cx + 44, cy - 22);
    ctx.strokeStyle = '#ffe89e';
    ctx.lineWidth = 4;
    ctx.stroke();

    ctx.fillStyle = '#f5d97e';
    ctx.textAlign = 'center';
    ctx.font = '800 16px Inter, Arial, sans-serif';
    ctx.fillText(广告文案('腕表.产地'), 345, 66);

    ctx.fillStyle = '#ffffff';
    ctx.font = '900 38px Georgia, serif';
    ctx.fillText(广告文案('腕表.品牌'), 345, 114);

    ctx.fillStyle = '#e5c158';
    ctx.font = '700 22px Inter, Arial, sans-serif';
    ctx.fillText(广告文案('腕表.门店'), 345, 154);

    ctx.fillStyle = '#c8b89a';
    ctx.font = '600 16px JetBrains Mono, monospace';
    ctx.fillText(广告文案('腕表.地址'), 345, 202);
  } else if (themeKey === 4) {
    const grad = ctx.createLinearGradient(0, 0, 512, 200);
    grad.addColorStop(0, '#0a2246');
    grad.addColorStop(1, '#1c569e');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 512, 256);

    ctx.fillStyle = '#07162e';
    ctx.fillRect(0, 0, 512, 48);
    ctx.fillStyle = '#38b6ff';
    ctx.font = '900 26px Inter, Arial, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(广告文案('新闻.台标'), 18, 33);

    ctx.fillStyle = '#ffd15c';
    ctx.textAlign = 'right';
    ctx.font = '800 22px JetBrains Mono, monospace';
    ctx.fillText(广告文案('新闻.气温'), 492, 33);

    ctx.fillStyle = '#ffffff';
    ctx.textAlign = 'center';
    ctx.font = '900 36px Inter, Arial, sans-serif';
    ctx.fillText(广告文案('新闻.头条'), 256, 104);
    ctx.fillStyle = '#a8dcff';
    ctx.font = '700 20px Inter, Arial, sans-serif';
    ctx.fillText(广告文案('新闻.天气'), 256, 138);

    ctx.fillStyle = '#e6192e';
    ctx.fillRect(20, 154, 178, 34);
    ctx.fillStyle = '#ffffff';
    ctx.font = '900 19px Inter, Arial, sans-serif';
    ctx.fillText(广告文案('新闻.快讯'), 109, 177);

    ctx.fillStyle = '#f4f7fb';
    ctx.fillRect(0, 188, 512, 68);
    ctx.fillStyle = '#0a192f';
    ctx.font = '900 24px Inter, Arial, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(广告文案('新闻.路况'), 20, 220);
    ctx.fillStyle = '#c8102e';
    ctx.font = '800 16px JetBrains Mono, monospace';
    ctx.fillText(广告文案('新闻.角标'), 20, 244);
  } else {
    const grad = ctx.createLinearGradient(0, 0, 512, 256);
    grad.addColorStop(0, '#1e0638');
    grad.addColorStop(0.5, '#6a0dad');
    grad.addColorStop(1, '#d81b60');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 512, 256);

    ctx.beginPath();
    ctx.arc(256, 118, 72, 0, Math.PI * 2);
    const sunGrad = ctx.createLinearGradient(256, 46, 256, 190);
    sunGrad.addColorStop(0, '#fff176');
    sunGrad.addColorStop(1, '#ff6f00');
    ctx.fillStyle = sunGrad;
    ctx.fill();

    ctx.fillStyle = '#160428';
    const bars = [
      [30, 60], [65, 85], [95, 55], [130, 110], [168, 75], [202, 138],
      [242, 156], [282, 125], [320, 88], [358, 118], [398, 70], [435, 95], [470, 65]
    ];
    for (const [bx, bh] of bars) {
      ctx.fillRect(bx, 198 - bh, 28, bh);
    }

    ctx.fillStyle = '#ffffff';
    ctx.textAlign = 'center';
    ctx.font = '900 42px Inter, Arial, sans-serif';
    ctx.fillText(广告文案('路口.大标'), 256, 62);

    ctx.fillStyle = '#ffea70';
    ctx.font = '800 22px Inter, Arial, sans-serif';
    ctx.fillText(广告文案('路口.副标'), 256, 94);

    ctx.fillStyle = '#120322';
    ctx.fillRect(0, 198, 512, 58);
    ctx.fillStyle = '#ff4081';
    ctx.font = '900 24px JetBrains Mono, monospace';
    ctx.fillText(广告文案('路口.票务'), 256, 234);
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function 创建广告牌材质(themeIndex = 0) {
  const key = ((themeIndex % 6) + 6) % 6;
  if (_billboardCache.has(key)) return _billboardCache.get(key);

  const mat = new THREE.MeshBasicNodeMaterial();
  const canvasTex = createBillboardCanvasTexture(key);

  mat.colorNode = Fn(() => {
    const p = uv();
    const t = time;

    const basePoster = texture(canvasTex, p).xyz;

    const ledScanX = sin(p.x.mul(360.0)).mul(0.035).add(0.965);
    const ledScanY = sin(p.y.mul(200.0)).mul(0.045).add(0.955);
    const borderMask = smoothstep(0.0, 0.018, p.x)
      .mul(smoothstep(0.0, 0.018, p.y))
      .mul(float(1.0).sub(smoothstep(0.982, 1.0, p.x)))
      .mul(float(1.0).sub(smoothstep(0.982, 1.0, p.y)));

    const sweepPos = sin(t.mul(1.15 + key * 0.18)).mul(0.38).add(0.5);
    const spotlightSweep = pow(clamp(float(1.0).sub(abs(p.x.sub(sweepPos)).mul(2.4)), 0.0, 1.0), 3.0).mul(0.28);
    const tickerBand = float(1.0).sub(step(0.20, p.y));
    const tickerPulse = smoothstep(0.2, 0.8, sin(p.x.mul(42.0).add(t.mul(5.2)))).mul(tickerBand).mul(0.22);

    const animatedCol = basePoster
      .mul(float(1.18).add(spotlightSweep))
      .add(basePoster.mul(tickerPulse));

    return animatedCol.mul(ledScanX).mul(ledScanY).mul(borderMask);
  })();

  _billboardCache.set(key, mat);
  return mat;
}

let _waterWaveTexture = null;

function fft2DInverse(re, im, n) {
  const ar = new Float64Array(n);
  const ai = new Float64Array(n);
  const fft1D = () => {
    for (let i = 1, j = 0; i < n; i++) {
      let bit = n >> 1;
      for (; j & bit; bit >>= 1) j ^= bit;
      j ^= bit;
      if (i < j) {
        let t = ar[i]; ar[i] = ar[j]; ar[j] = t;
        t = ai[i]; ai[i] = ai[j]; ai[j] = t;
      }
    }
    for (let len = 2; len <= n; len <<= 1) {
      const half = len >> 1;
      const wr = Math.cos((2 * Math.PI) / len);
      const wi = Math.sin((2 * Math.PI) / len);
      for (let i = 0; i < n; i += len) {
        let cr = 1;
        let ci = 0;
        for (let k = 0; k < half; k++) {
          const a = i + k;
          const b = a + half;
          const tr = ar[b] * cr - ai[b] * ci;
          const ti = ar[b] * ci + ai[b] * cr;
          ar[b] = ar[a] - tr; ai[b] = ai[a] - ti;
          ar[a] += tr; ai[a] += ti;
          const nr = cr * wr - ci * wi;
          ci = cr * wi + ci * wr;
          cr = nr;
        }
      }
    }
  };
  for (let pass = 0; pass < 2; pass++) { 
    for (let r = 0; r < n; r++) {
      for (let c = 0; c < n; c++) { const idx = pass === 0 ? r * n + c : c * n + r; ar[c] = re[idx]; ai[c] = im[idx]; }
      fft1D();
      for (let c = 0; c < n; c++) { const idx = pass === 0 ? r * n + c : c * n + r; re[idx] = ar[c]; im[idx] = ai[c]; }
    }
  }
}

function getWaterWaveTexture() {
  if (_waterWaveTexture) return _waterWaveTexture;
  const N = 256;
  const size = N * N;
  const rand = 桑葚32随机(0x2f6b9d1);
  const gRe = new Float64Array(size);
  const gIm = new Float64Array(size);
  for (let i = 0; i < size; i++) { 
    const r = Math.sqrt(-2 * Math.log(Math.max(rand(), 1e-9)));
    const a = 2 * Math.PI * rand();
    gRe[i] = r * Math.cos(a);
    gIm[i] = r * Math.sin(a);
  }

  const sRe = new Float64Array(size); 
  const sIm = new Float64Array(size);
  const hRe = new Float64Array(size); 
  const hIm = new Float64Array(size);
  const kPeak = 5.0; 
  const kCut = 56.0; 
  const windU = Math.cos(0.3);
  const windV = Math.sin(0.3);
  for (let y = 0; y < N; y++) {
    const ky = y < N / 2 ? y : y - N;
    for (let x = 0; x < N; x++) {
      const kx = x < N / 2 ? x : x - N;
      const k = Math.hypot(kx, ky);
      if (k < 1 || k > N / 2 - 2) continue;
      const c = (kx * windU + ky * windV) / k;
      const spread = 0.22 + c * c; 
      const amp = Math.sqrt(spread * Math.exp(-1.25 * (kPeak / k) ** 2 - (k / kCut) ** 2)) / (k * k);
      const i = y * N + x;
      const m = ((N - y) % N) * N + ((N - x) % N); 
      const aRe = (gRe[i] + gRe[m]) * amp;
      const aIm = (gIm[i] - gIm[m]) * amp;
      hRe[i] = aRe;
      hIm[i] = aIm;
      sRe[i] = -kx * aIm - ky * aRe; 
      sIm[i] = kx * aRe - ky * aIm;
    }
  }
  fft2DInverse(sRe, sIm, N);
  fft2DInverse(hRe, hIm, N);

  let s2 = 0;
  let h2 = 0;
  for (let i = 0; i < size; i++) {
    s2 += sRe[i] * sRe[i] + sIm[i] * sIm[i];
    h2 += hRe[i] * hRe[i];
  }
  const sNorm = 1 / Math.sqrt(s2 / size);
  const hNorm = 1 / Math.sqrt(h2 / size);

  let w = N;
  let level = new Float32Array(size * 4);
  for (let i = 0; i < size; i++) {
    const sx = sRe[i] * sNorm;
    const sy = sIm[i] * sNorm;
    level[i * 4] = sx;
    level[i * 4 + 1] = sy;
    level[i * 4 + 2] = sx * sx + sy * sy;
    level[i * 4 + 3] = hRe[i] * hNorm;
  }
  const toHalf = THREE.DataUtils.toHalfFloat;
  const mipmaps = [];
  for (;;) {
    const data = new Uint16Array(level.length);
    for (let i = 0; i < level.length; i++) data[i] = toHalf(level[i]);
    mipmaps.push({ data, width: w, height: w });
    if (w === 1) break;
    const h = w >> 1;
    const next = new Float32Array(h * h * 4);
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < h; x++) {
        for (let c = 0; c < 4; c++) {
          const a = (2 * y * w + 2 * x) * 4 + c;
          next[(y * h + x) * 4 + c] = 0.25 * (level[a] + level[a + 4] + level[a + w * 4] + level[a + w * 4 + 4]);
        }
      }
    }
    level = next;
    w = h;
  }

  const tex = new THREE.DataTexture(mipmaps[0].data, N, N, THREE.RGBAFormat, THREE.HalfFloatType);
  tex.mipmaps = mipmaps;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.magFilter = THREE.LinearFilter;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.generateMipmaps = false;
  tex.anisotropy = 8;
  tex.needsUpdate = true;
  _waterWaveTexture = tex;
  return tex;
}

function 创建水面材质() {
  const mat = new THREE.MeshStandardNodeMaterial({
    metalness: 0.0,
    roughness: 0.25
  });

  const waveTex = getWaterWaveTexture();
  const harbourY = 岛屿边界 ? 岛屿边界.waterLevel : -2.2;
  const pond = smoothstep(harbourY + 1.0, harbourY + 2.0, positionWorld.y);

  const LAYERS = [
    [61.0, 0.0, 0.052],
    [23.3, 1.93, 0.06],
    [8.7, 4.07, 0.064],
    [3.3, 2.71, 0.064]
  ];

  const waves = Fn(() => {
    const p = positionWorld.xz;
    const t = time;
    const q = p.mul(mix(float(1.0), float(2.6), pond)); 

    const gustA = noise2D(p.mul(0.0047).add(vec2(t.mul(0.011), t.mul(-0.007))));
    const gustB = noise2D(p.mul(0.0135).add(vec2(t.mul(-0.009), t.mul(0.013))).add(31.7));
    const gust = smoothstep(0.18, 0.82, gustA.mul(0.62).add(gustB.mul(0.38)));
    const energy = mix(float(0.45), float(1.3), gust).mul(mix(float(1.0), float(0.42), pond)).toVar();

    const slope = vec2(0.0, 0.0).toVar();
    const variance = energy.mul(energy).mul(0.0022).toVar(); 
    const crest = float(0.0).toVar();
    for (const [L, rot, sigma] of LAYERS) {
      const c = Math.cos(rot);
      const s = Math.sin(rot);
      const speed = (0.8 * Math.sqrt(L / 9)) / L; 
      const uv = vec2(q.x.mul(c).sub(q.y.mul(s)), q.x.mul(s).add(q.y.mul(c))).div(L)
        .add(vec2(Math.cos(0.3) * speed, Math.sin(0.3) * speed).mul(t));
      const smp = texture(waveTex, uv);
      const amp = energy.mul(sigma);
      slope.addAssign(vec2(smp.x.mul(c).add(smp.y.mul(s)), smp.y.mul(c).sub(smp.x.mul(s))).mul(amp));
      variance.addAssign(max(smp.z.sub(dot(smp.xy, smp.xy)), 0.0).mul(amp.mul(amp)));
      crest.addAssign(smp.w.mul(sigma));
    }
    return vec4(slope, variance, crest.mul(4.0));
  })();

  const slope = waves.xy;
  const variance = waves.z;
  const flatTop = smoothstep(0.5, 0.9, normalWorldGeometry.y);
  const waterNormal = normalize(mix(normalWorldGeometry, vec3(slope.x.negate(), 1.0, slope.y.negate()), flatTop));
  mat.normalNode = cameraViewMatrix.transformDirection(waterNormal);

  mat.roughnessNode = clamp(pow(variance, 0.25).add(pond.mul(0.05)), 0.08, 0.65);

  const viewDir = normalize(cameraPosition.sub(positionWorld));
  const fresnel = pow(float(1.0).sub(clamp(dot(waterNormal, viewDir), 0.0, 1.0)), 5.0).mul(0.98).add(0.02);
  mat.metalnessNode = clamp(fresnel.mul(1.6), 0.0, 0.9);

  mat.colorNode = Fn(() => {
    const silt = noise2D(positionWorld.xz.mul(0.0031).add(7.3));
    const body = mix(color(0x162d2c), color(0x2e3f36), smoothstep(0.25, 0.85, silt));
    const lake = mix(color(0x24321f), color(0x33402a), silt);
    const crestTint = smoothstep(0.6, 2.4, waves.w).mul(0.35).add(1.0);
    return mix(body, lake, pond).mul(crestTint);
  })();


  const IB = 岛屿边界;
  const MANHATTAN_BOXES = [];
  for (let z0 = IB.minZ; z0 < IB.maxZ - 1; z0 += 1140) {
    const z1 = Math.min(IB.maxZ, z0 + 1140);
    let x0 = -Infinity, x1 = Infinity;
    for (let z = z0; z <= z1 + 0.1; z += (z1 - z0) / 8) {
      const s = 取岸线边界纵坐标(z);
      x0 = Math.max(x0, s.westX + 40);
      x1 = Math.min(x1, s.eastX - 40);
    }
    if (x1 - x0 > 100) MANHATTAN_BOXES.push([Math.round(x0), Math.round(z0), Math.round(x1), Math.round(z1)]);
  }
  const crossings = (polys, z) => {
    const xs = [];
    for (const poly of polys) {
      for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
        const a = poly[i], b = poly[j];
        if ((a.z > z) !== (b.z > z)) xs.push(a.x + ((z - a.z) * (b.x - a.x)) / (b.z - a.z));
      }
    }
    return xs;
  };
  const westShore = [], eastShore = [];
  for (let z = IB.minZ - 900; z <= IB.maxZ + 900; z += 900) {
    const s = 取岸线边界纵坐标(Math.max(IB.minZ, Math.min(IB.maxZ, z)));
    const w = crossings([草河岸线轮廓], z).filter((x) => x < s.westX - 150);
    const e = crossings(群岛北陆轮廓集 || [], z).filter((x) => x > s.eastX + 100);
    westShore.push([z, w.length ? Math.max(...w) : s.westX - 1300]);
    eastShore.push([z, e.length ? Math.min(...e) : s.eastX + 900]);
  }
  const shoreAt = (pts, z) => {
    let terms = [];
    for (let i = 1; i < pts.length; i++) {
      const [za, xa] = pts[i - 1];
      const [zb, xb] = pts[i];
      const t = clamp(z.sub(za).div(zb - za), 0.0, 1.0);
      const before = float(1.0).sub(step(zb, z));
      const inSeg = i === 1 ? before : i === pts.length - 1 ? step(za, z) : step(za, z).mul(before);
      terms.push(inSeg.mul(mix(float(xa), float(xb), t)));
    }
    while (terms.length > 1) {
      const next = [];
      for (let i = 0; i < terms.length; i += 2) next.push(i + 1 < terms.length ? terms[i].add(terms[i + 1]) : terms[i]);
      terms = next;
    }
    return terms[0];
  };
  const CPB = 洛克里奇公园范围;
  const zSt = (n) => IB.maxZ - ((n - 1) / 79) * (IB.maxZ - IB.minZ);
  mat.emissiveNode = Fn(() => {
    const emit = vec3(0.0).toVar();
    const night = smoothstep(0.55, 1.35, 城市统一量.uInteriorGlow);
    If(night.greaterThan(0.0001), () => {
      const P = positionWorld.xz;
      const region = smoothstep(IB.minZ - 400.0, IB.minZ - 100.0, P.y)
        .mul(float(1.0).sub(smoothstep(IB.maxZ + 200.0, IB.maxZ + 600.0, P.y)));
      const weight = night.mul(region);

      const R = reflect(viewDir.negate(), waterNormal);
      const horiz = max(length(R.xz), 0.001);
      const dir = R.xz.div(horiz).toVar();
      const tanEl = R.y.div(horiz).toVar();
      const fwPSum = fwidth(P.x.add(P.y)).toVar();
      const fwDirSum = fwidth(dir.x.add(dir.y)).toVar();
      const fwTanEl = fwidth(tanEl).toVar();

      If(weight.greaterThan(0.0001), () => {
        const sgn = vec2(mix(float(-1.0), float(1.0), step(0.0, dir.x)), mix(float(-1.0), float(1.0), step(0.0, dir.y)));
        const inv = sgn.div(max(abs(dir), vec2(0.0001))).toVar();

        const tIsland = float(1e5).toVar();
        for (const [x0, z0, x1, z1] of MANHATTAN_BOXES) {
          const ta = vec2(x0, z0).sub(P).mul(inv);
          const tb = vec2(x1, z1).sub(P).mul(inv);
          const tn = max(min(ta.x, tb.x), min(ta.y, tb.y));
          const tf = min(max(ta.x, tb.x), max(ta.y, tb.y));
          tIsland.assign(min(tIsland, mix(float(1e5), tn, step(0.0, tn).mul(step(tn, tf)))));
        }
        const xWest = shoreAt(westShore, P.y).toVar();
        const xEast = shoreAt(eastShore, P.y).toVar();
        const tShoreRaw = mix(xWest, xEast, step(0.0, dir.x)).sub(P.x).mul(inv.x).toVar();
        const tShore = mix(float(8000.0), clamp(tShoreRaw, 60.0, 8000.0), step(0.0, tShoreRaw)).toVar();
        const onIsland = step(tIsland, tShore);
        const ca = vec2(CPB.minX, CPB.minZ).sub(P).mul(inv);
        const cb = vec2(CPB.maxX, CPB.maxZ).sub(P).mul(inv);
        const tPark = clamp(min(max(ca.x, cb.x), max(ca.y, cb.y)), 60.0, 4200.0);
        const lake = step(0.5, pond);

        const tHit = mix(min(tIsland, tShore), tPark, lake).toVar();
        const hit = P.add(dir.mul(tHit)).toVar();
        const hRefl = tHit.mul(tanEl); 
        const u = hit.x.add(hit.y); 

        const midtown = smoothstep(zSt(80), zSt(60), hit.y).mul(float(1.0).sub(smoothstep(zSt(28), zSt(14), hit.y)));
        const manhattanS = mix(float(70.0), float(215.0), max(midtown, smoothstep(4400.0, 4950.0, hit.y)));
        const jerseyCity = smoothstep(3300.0, 3900.0, hit.y).mul(float(1.0).sub(smoothstep(6100.0, 6500.0, hit.y))).mul(step(hit.x, 0.0));
        const lic = smoothstep(zSt(62), zSt(57), hit.y).mul(float(1.0).sub(smoothstep(zSt(30), zSt(25), hit.y))).mul(step(0.0, hit.x));
        const S = mix(mix(mix(float(30.0), float(120.0), max(jerseyCity, lic)), manhattanS, onIsland), float(120.0), lake);
        const brightness = mix(mix(float(0.6), float(1.0), onIsland), float(0.8), lake);

        const sigma2 = sqrt(variance).mul(2.0);
        const fwH = tHit.mul(fwTanEl).add(abs(tanEl).mul(fwPSum));
        const fwU = fwPSum.add(tHit.mul(fwDirSum));
        const sV = tHit.mul(sigma2).add(fwH).add(0.5).toVar();
        const sU = tHit.mul(sigma2).mul(max(viewDir.y, 0.05)).add(fwU).add(0.3).toVar();

        const lot = floor(u.div(24.0));
        const r1 = hash2D(vec2(lot, 5.1));
        const r2 = hash2D(vec2(lot, 9.7));
        const r3 = hash2D(vec2(lot, 13.3));
        const lotMix = smoothstep(5.0, 20.0, sU);
        const upper = mix(boxCoverage(hRefl, 4.5, S.mul(r1.mul(r1).add(0.3)), sV), boxCoverage(hRefl, 4.5, S.mul(0.63), sV), lotMix);
        const ground = boxCoverage(hRefl, 0.0, 4.5, sV);

        const dens = mix(float(0.2), float(0.6), r2);
        const bayF = u.div(3.2);
        const floorF = hRefl.div(3.6);
        const litWin = step(hash2D(floor(vec2(bayF, floorF)).add(lot.mul(0.731))), dens);
        const pane = 滤波器脉冲(fract(bayF), 0.16, 0.84, sU.div(3.2)).mul(滤波器脉冲(fract(floorF), 0.3, 0.88, sV.div(3.6)));
        const winDetail = float(1.0).sub(smoothstep(0.7, 1.8, max(sU.div(3.2), sV.div(3.6))));
        const windows = mix(mix(dens.mul(0.394), litWin.mul(pane), winDetail), float(0.4 * 0.394), lotMix);
        const tint = mix(mix(color(0xffc58a), color(0xdde6ff), step(0.62, r3)), color(0xf6d3aa), lotMix);
        const shopLit = mix(mix(float(0.1), float(1.0), step(0.35, r3)), float(0.7), lotMix);

        const lampDist = abs(fract(u.div(30.0)).sub(0.5)).mul(30.0);
        const lampU = mix(boxCoverage(lampDist, -0.45, 0.45, sU), float(0.9 / 30.0), smoothstep(5.0, 14.0, sU));
        const lamps = lampU.mul(boxCoverage(hRefl, 8.2, 8.8, sV)).mul(70.0);

        const city = tint.mul(windows.mul(upper).mul(0.95))
          .add(color(0xffcf9a).mul(ground.mul(shopLit).mul(0.4)))
          .add(color(0xffd9b0).mul(lamps));
        const treeline = mix(float(1.0), smoothstep(0.2, 0.42, tanEl), lake); 
        emit.assign(city.mul(brightness).mul(treeline).mul(fresnel).mul(weight));
      });
    });
    return emit;
  })();

  return mat;
}

function 创建公园草坪材质(isMeadow = false) {
  const mat = new THREE.MeshStandardNodeMaterial({
    metalness: 0.0,
    roughness: 0.86
  });

  const cGrassDeep = color(isMeadow ? 0x2c5c28 : 0x224c20);
  const cGrassMid = color(isMeadow ? 0x457d36 : 0x36682c);
  const cGrassSun = color(0x6b9c3e);

  mat.colorNode = Fn(() => {
    const wp = positionWorld.xz;
    const macroPatch = noise2D(wp.mul(0.06));
    const midClover = noise2D(wp.mul(0.35));
    const microBlade = noise2D(wp.mul(3.8));
    const mowStripe = sin(wp.x.mul(0.55).add(wp.y.mul(0.25))).mul(0.5).add(0.5);

    const baseLawn = mix(
      cGrassDeep,
      cGrassMid,
      macroPatch.mul(0.45).add(midClover.mul(0.35)).add(mowStripe.mul(0.20))
    );
    return mix(baseLawn, cGrassSun, microBlade.mul(0.38));
  })();

  mat.normalNode = Fn(() => {
    const wp = positionWorld.xz;
    const camDist = length(positionWorld.sub(cameraPosition));
    const detail = smoothstep(85.0, 10.0, camDist);
    const turf = noise2D(wp.mul(7.5)).sub(0.5).mul(0.008);
    return bumpNormal(turf.mul(detail));
  })();

  mat.setupSpecular = function () {
    specularColor.assign(vec3(0.025));
    specularColorBlended.assign(vec3(0.025));
    specularF90.assign(0.3);
  };

  return mat;
}

let _smokeCloudTexture = null;
function getSmokeCloudTexture() {
  if (_smokeCloudTexture) return _smokeCloudTexture;

  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  const imgData = ctx.createImageData(size, size);
  const data = imgData.data;

  const hashRows = [];
  const hash = (ix, iy) => {
    const row = hashRows[iy] || (hashRows[iy] = []);
    if (row[ix] !== undefined) return row[ix];
    const s = Math.sin(ix * 127.1 + iy * 311.7 + 19.19) * 43758.5453;
    return row[ix] = s - Math.floor(s);
  };
  const vnoise = (x, y) => {
    const ix = Math.floor(x);
    const iy = Math.floor(y);
    const fx = x - ix;
    const fy = y - iy;
    const ux = fx * fx * (3.0 - 2.0 * fx);
    const uy = fy * fy * (3.0 - 2.0 * fy);
    const a = hash(ix, iy);
    const b = hash(ix + 1, iy);
    const c = hash(ix, iy + 1);
    const d = hash(ix + 1, iy + 1);
    return a + (b - a) * ux + (c - a) * uy + (a - b - c + d) * ux * uy;
  };
  const fbm = (x, y) => {
    let v = 0.0;
    let amp = 0.52;
    let freq = 1.0;
    for (let o = 0; o < 5; o++) {
      v += vnoise(x * freq, y * freq) * amp;
      freq *= 2.05;
      amp *= 0.5;
    }
    return v;
  };

  for (let py = 0; py < size; py++) {
    const ny = (py / (size - 1)) * 2.0 - 1.0; 
    for (let px = 0; px < size; px++) {
      const nx = (px / (size - 1)) * 2.0 - 1.0;
      const r = Math.hypot(nx, ny);
      const idx = (py * size + px) * 4;

      if (r >= 0.98) {
        data[idx] = 255;
        data[idx + 1] = 255;
        data[idx + 2] = 255;
        data[idx + 3] = 0;
        continue;
      }

      const u = nx * 2.3 + 4.1;
      const v = ny * 2.3 + 7.3;
      const wx = fbm(u, v) - 0.5;
      const wy = fbm(u + 5.2, v + 1.3) - 0.5;
      const cloud = fbm(u + wx * 2.2, v + wy * 2.2);
      const fineWisp = fbm((u + wx) * 2.4 + 11.7, (v + wy) * 2.4 + 3.9);

      const angle = Math.atan2(ny, nx);
      const lobeRadius =
        0.78 +
        0.11 * Math.sin(angle * 3.0 + wx * 4.0) +
        0.07 * Math.cos(angle * 5.0 - wy * 4.0);
      const normR = r / Math.max(0.25, lobeRadius);
      const radialFalloff = Math.pow(Math.max(0.0, 1.0 - normR * normR), 1.95);

      const density = radialFalloff * Math.max(0.0, Math.min(1.0, (cloud * 0.72 + fineWisp * 0.38 - 0.14) * 1.45));

      const cloudUp = fbm(u + wx * 2.2, v - 0.18 + wy * 2.2);
      const cloudLeft = fbm(u - 0.18 + wx * 2.2, v + wy * 2.2);
      const dUp = (cloud - cloudUp) * 1.8 - ny * 0.45;
      const dLeft = (cloud - cloudLeft) * 1.8 - nx * 0.35;
      const sunLobe = Math.max(0.0, Math.min(1.0, 0.58 + dUp * 0.42 + dLeft * 0.28));
      const hemiGrad = Math.max(0.0, Math.min(1.0, (1.0 - ny) * 0.5 * 0.75 + cloud * 0.25));

      data[idx] = Math.round(sunLobe * 255);
      data[idx + 1] = Math.round(hemiGrad * 255);
      data[idx + 2] = Math.round(radialFalloff * 255);
      data[idx + 3] = Math.round(Math.min(1.0, density) * 255);
    }
  }

  ctx.putImageData(imgData, 0, 0);
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.needsUpdate = true;
  _smokeCloudTexture = tex;
  return tex;
}

const _transparentEffectMRT = mrt({
  normal: vec4(0.0, 0.0, 0.0, 0.0),
  metalRough: vec4(0.0, 0.0, 0.0, 0.0)
});

export function 取透明效果MRT() {
  return _transparentEffectMRT;
}

function 创建蒸汽材质() {
  const smokeMap = getSmokeCloudTexture();

  const mat = new THREE.SpriteNodeMaterial({
    transparent: true,
    depthWrite: false
  });
  mat.mrtNode = _transparentEffectMRT;

  const aOrigin = attribute('aSmokeOrigin', 'vec3');
  const aWind = attribute('aSmokeWind', 'vec3');
  const aParams = attribute('aSmokeParams', 'vec4'); 

  const life = fract(aParams.x.add(time.mul(0.16)));

  mat.positionNode = Fn(() => {
    const l = life.toVar();
    const lift = pow(l, 0.78).mul(aWind.y);
    const drift = pow(l, 1.68).mul(4.6);
    const curlAng = l.mul(5.4).add(aParams.z).add(time.mul(0.85));
    const curlAmp = pow(l, 1.15).mul(0.68);

    const px = aOrigin.x.add(aWind.x.mul(drift)).sub(aWind.z.mul(sin(curlAng)).mul(curlAmp));
    const py = aOrigin.y.add(lift).add(cos(curlAng.mul(1.3)).mul(l).mul(0.25));
    const pz = aOrigin.z.add(aWind.z.mul(drift)).add(aWind.x.mul(cos(curlAng)).mul(curlAmp));
    return vec3(px, py, pz);
  })();

  mat.scaleNode = Fn(() => {
    const l = life.toVar();
    const s = mix(float(0.88), float(4.35), pow(l, 0.72)).mul(aParams.w);
    return vec2(s, s);
  })();

  const rotAngle = aParams.z.add(time.mul(aParams.y));
  const texNode = texture(smokeMap, rotateUV(uv(), rotAngle));

  mat.colorNode = Fn(() => {
    const l = life.toVar();
    const tSample = texNode;
    const billowLight = tSample.r;
    const hemiLight = tSample.g;

    const cShadowVapor = mix(color(0x8e9baa), 城市统一量.uSkyTopColor, 0.22);
    const cMidVapor = mix(color(0xdbe2ea), 城市统一量.uSkyHorizonColor, 0.18);
    const cLitVapor = mix(color(0xffffff), 城市统一量.uSunColor, 0.22);

    const nozzleWhiteness = smoothstep(0.32, 0.0, l).mul(0.32);
    const shadeFactor = clamp(
      hemiLight.mul(0.52).add(billowLight.mul(0.48)).add(nozzleWhiteness),
      0.0,
      1.0
    );
    const baseVapor = mix(cShadowVapor, cMidVapor, smoothstep(0.0, 0.55, shadeFactor));
    return mix(baseVapor, cLitVapor, smoothstep(0.42, 0.96, shadeFactor));
  })();

  mat.opacityNode = Fn(() => {
    const l = life.toVar();
    const alphaTex = texNode.a;
    const fadeIn = smoothstep(0.0, 0.08, l);
    const fadeOut = pow(clamp(float(1.0).sub(l), 0.0, 1.0), 1.45);
    const nozzleCore = smoothstep(0.30, 0.02, l).mul(0.22).add(1.0);
    return clamp(alphaTex.mul(fadeIn).mul(fadeOut).mul(nozzleCore).mul(0.44), 0.0, 0.72);
  })();

  return mat;
}

function 创建神光材质() {
  const mat = new THREE.MeshBasicNodeMaterial({
    transparent: true,
    depthWrite: false,
    fog: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending
  });
  mat.mrtNode = _transparentEffectMRT;

  mat.colorNode = Fn(() => {
    return mix(城市统一量.uSunColor, 城市统一量.uSkyHorizonColor, 0.35);
  })();

  mat.opacityNode = Fn(() => {
    const p = uv();
    const radialDist = length(p.sub(vec2(0.5, 0.5)).mul(2.0));
    const radialMask = smoothstep(0.96, 0.18, radialDist);
    const rays = noise2D(vec2(p.x.mul(7.5).add(time.mul(0.06)), p.y.mul(1.8))).mul(0.45).add(0.55);
    const viewDir = normalize(cameraPosition.sub(positionWorld));
    const angleFade = smoothstep(0.15, 0.65, abs(dot(viewDir, normalWorld)));
    const sunActive = clamp(float(1.45).sub(城市统一量.uInteriorGlow.mul(0.95)), 0.08, 1.0);
    return radialMask.mul(rays).mul(angleFade).mul(sunActive).mul(0.065);
  })();

  return mat;
}

function 创建接触阴影材质() {
  const mat = new THREE.MeshBasicNodeMaterial({
    transparent: true,
    depthWrite: false,
    fog: false
  });

  const shadowOpacity = Fn(() => {
    const uvCentered = uv().sub(vec2(0.5, 0.5)).mul(2.0);
    const p = abs(uvCentered);
    const q = p.sub(vec2(0.64, 0.70));
    const d = length(max(q, vec2(0.0, 0.0))).add(min(max(q.x, q.y), 0.0));
    const chassisAO = smoothstep(0.30, -0.14, d);
    const coreAO = smoothstep(0.76, 0.12, p.x).mul(smoothstep(0.82, 0.16, p.y));
    const wheelPatch = smoothstep(0.22, 0.0, length(p.sub(vec2(0.68, 0.56)).mul(vec2(1.4, 1.0))));
    return clamp(chassisAO.mul(0.72).add(coreAO.mul(0.18)).add(wheelPatch.mul(0.18)), 0.0, 0.88);
  })();

  mat.colorNode = Fn(() => color(0x020305))();
  mat.opacityNode = shadowOpacity;
  mat.mrtNode = mrt({
    normal: vec4(0.0, 0.0, 0.0, 0.0),
    metalRough: vec4(0.0, 1.0, 0.0, shadowOpacity.mul(0.88))
  });

  return mat;
}

function 创建车灯光斑材质() {
  const mat = new THREE.SpriteNodeMaterial({
    transparent: true,
    depthWrite: false,
    fog: false,
    blending: THREE.AdditiveBlending
  });
  mat.mrtNode = _transparentEffectMRT;
  const p = attribute('flarePos', 'vec4');
  mat.positionNode = p.xyz;
  mat.scaleNode = vec2(p.w, p.w);
  mat.colorNode = Fn(() => {
    const night = smoothstep(0.35, 1.3, 城市统一量.uInteriorGlow);
    const r = length(uv().sub(0.5)).mul(2.0);
    const halo = pow(smoothstep(1.0, 0.0, r), 1.5);
    const core = smoothstep(0.5, 0.0, r);
    return attribute('flareCol', 'vec4').rgb.mul(halo.add(core.mul(2.0))).mul(night);
  })();
  mat.opacityNode = float(1.0);
  return mat;
}

function 水面岸线测距(点, 岸线) {
  let 项 = [];
  for (let 索引 = 1; 索引 < 岸线.length; 索引++) {
    const [甲纵, 甲横] = 岸线[索引 - 1];
    const [乙纵, 乙横] = 岸线[索引];
    const t = clamp(点.sub(甲纵).div(乙纵 - 甲纵), 0.0, 1.0);
    const 之前 = float(1.0).sub(step(乙纵, 点));
    const 段内 = 索引 === 1 ? 之前 : 索引 === 岸线.length - 1 ? step(甲纵, 点) : step(甲纵, 点).mul(之前);
    项.push(段内.mul(mix(float(甲横), float(乙横), t)));
  }
  while (项.length > 1) {
    const 下一轮 = [];
    for (let 索引 = 0; 索引 < 项.length; 索引 += 2) {
      下一轮.push(索引 + 1 < 项.length ? 项[索引].add(项[索引 + 1]) : 项[索引]);
    }
    项 = 下一轮;
  }
  return 项[0];
}

function 创建动态水面材质(选项 = {}) {
  const 预设 = 取水面画质(选项.画质档);
  const 波长列表 = 水面波表.slice(0, 取波浪层数(选项.画质档));
  const 岸线西 = 选项.岸线西 || [];
  const 岸线东 = 选项.岸线东 || [];

  const mat = new THREE.MeshStandardNodeMaterial({
    metalness: 0.0,
    roughness: 0.05,
    side: THREE.DoubleSide,
    fog: true
  });
  mat.name = '海面材质';

  const u时间 = uniform(0);
  const u潮位 = uniform(0);
  const u雨量 = uniform(0);
  const u水下深度 = uniform(0);

  const 造相位 = (横, 纵, 波) => {
    const 弧度 = (波.方向度 * Math.PI) / 180;
    const 波数 = 取波数(波.波长米);
    const 角频率 = 取波角频率(波.波长米);
    return 横.mul(Math.cos(弧度) * 波数).add(纵.mul(Math.sin(弧度) * 波数)).sub(u时间.mul(角频率)).add(波.相位);
  };

  const 取水深 = (横, 纵) => {
    const 西岸 = 水面岸线测距(纵, 岸线西);
    const 东岸 = 水面岸线测距(纵, 岸线东);
    const 距西 = 西岸.sub(横);
    const 距东 = 横.sub(东岸);
    const 离岸 = max(max(距西, 距东), 0.0);
    return clamp(离岸.mul(水面常量.近岸坡度), 0.0, 水面常量.最大水深米);
  };

  const 取浅水系数 = (横, 纵) => smoothstep(0.0, 水面常量.浅水衰减深度米, 取水深(横, 纵));

  const 波位移 = Fn(([横, 纵, 系数]) => {
    const 合计 = vec3(0.0).toVar();
    for (const 波 of 波长列表) {
      const 弧度 = (波.方向度 * Math.PI) / 180;
      const 相位 = 造相位(横, 纵, 波);
      const 振幅 = float(波.振幅米).mul(系数);
      const 横向 = float(波.陡度).mul(振幅).mul(Math.cos(弧度));
      const 纵向 = float(波.陡度).mul(振幅).mul(Math.sin(弧度));
      合计.x.addAssign(横向.mul(cos(相位)));
      合计.z.addAssign(纵向.mul(cos(相位)));
      合计.y.addAssign(振幅.mul(sin(相位)));
    }
    return 合计;
  });

  const 波高度 = Fn(([横, 纵, 系数]) => {
    const 合计 = float(0.0).toVar();
    for (const 波 of 波长列表) {
      合计.addAssign(float(波.振幅米).mul(系数).mul(sin(造相位(横, 纵, 波))));
    }
    return 合计;
  });

  const 波法线 = Fn(([横, 纵, 系数]) => {
    const 导XX = float(1.0).toVar();
    const 导XZ = float(0.0).toVar();
    const 导YX = float(0.0).toVar();
    const 导YZ = float(0.0).toVar();
    const 导ZZ = float(1.0).toVar();
    for (const 波 of 波长列表) {
      const 弧度 = (波.方向度 * Math.PI) / 180;
      const 余向 = Math.cos(弧度);
      const 正向 = Math.sin(弧度);
      const 波数 = 取波数(波.波长米);
      const 相位 = 造相位(横, 纵, 波);
      const 振幅 = float(波.振幅米).mul(系数);
      const 余相 = cos(相位);
      const 正相 = sin(相位);
      const 陡乘 = float(波.陡度).mul(振幅).mul(波数);
      导XX.subAssign(陡乘.mul(余向 * 余向).mul(正相));
      导XZ.subAssign(陡乘.mul(余向 * 正向).mul(正相));
      导YX.addAssign(振幅.mul(波数).mul(余向).mul(余相));
      导YZ.addAssign(振幅.mul(波数).mul(正向).mul(余相));
      导ZZ.subAssign(陡乘.mul(正向 * 正向).mul(正相));
    }
    return normalize(vec3(
      导YZ.mul(导XZ).sub(导ZZ.mul(导YX)),
      导ZZ.mul(导XX).sub(导XZ.mul(导XZ)),
      导XZ.mul(导YX).sub(导YZ.mul(导XX))
    ));
  });

  const 顶点浅水 = 取浅水系数(positionLocal.x, positionLocal.z);
  const 顶点位移 = 波位移(positionLocal.x, positionLocal.z, 顶点浅水);
  mat.positionNode = positionLocal.add(顶点位移).add(vec3(0.0, u潮位, 0.0));

  const 世界横 = positionWorld.x;
  const 世界纵 = positionWorld.z;
  const 片浅水 = 取浅水系数(世界横, 世界纵);
  const 片水深 = 取水深(世界横, 世界纵);
  const 片波高 = 波高度(世界横, 世界纵, 片浅水);
  const 总振幅 = 波长列表.reduce((合计, 波) => 合计 + 波.振幅米, 0);

  const 涟漪强度 = float(水面常量.涟漪雨量增益).mul(u雨量);
  const 涟漪层数 = Math.max(1, 预设.预算.雨涟漪层);
  const 涟漪斜率 = Fn(() => {
    const 斜率 = vec2(0.0, 0.0).toVar();
    for (let 层 = 0; 层 < 涟漪层数; 层++) {
      const 尺度 = 0.55 + 层 * 0.37;
      const 格点 = vec2(世界横, 世界纵).mul(尺度).add(层 * 7.3);
      const 格 = floor(格点);
      const 格内 = fract(格点).sub(0.5);
      const 距 = max(length(格内), 0.035);
      const 种子 = hash2D(格.add(层 * 11.7));
      const 环 = sin(距.mul(46.0 + 层 * 12.0).sub(u时间.mul(5.4 + 层)).add(种子.mul(6.2831)))
        .mul(exp2(距.mul(-5.0)));
      斜率.addAssign(格内.div(距).mul(环).mul(涟漪强度).mul(0.16 / 涟漪层数));
    }
    return 斜率;
  })();

  const 基础法线 = 波法线(世界横, 世界纵, 片浅水);
  const 水面法线 = normalize(vec3(
    基础法线.x.add(涟漪斜率.x),
    基础法线.y,
    基础法线.z.add(涟漪斜率.y)
  ));
  mat.normalNode = cameraViewMatrix.transformDirection(水面法线);

  const 视线 = normalize(cameraPosition.sub(positionWorld));
  const 入射余弦 = clamp(dot(水面法线, 视线), 0.0, 1.0);
  const 菲涅尔 = float(水面常量.菲涅尔反射率).add(float(1 - 水面常量.菲涅尔反射率).mul(pow(float(1.0).sub(入射余弦), 5.0)));
  const 反射向 = reflect(视线.negate(), 水面法线);
  const 太阳向 = normalize(城市统一量.uSkySunDir);
  const 天空反射 = mix(城市统一量.uSkyHorizonColor, 城市统一量.uSkyTopColor, clamp(反射向.y.mul(1.7), 0.0, 1.0));
  const 太阳高光 = pow(max(dot(反射向, 太阳向), 0.0), 260.0).mul(城市统一量.uSunColor).mul(9.0);
  const 夜间 = smoothstep(0.5, 1.3, 城市统一量.uInteriorGlow);
  const 霓虹反射 = 城市统一量.uSunColor.mul(夜间).mul(max(反射向.y, 0.0)).mul(0.35);

  const 水下厚度 = smoothstep(0.02, 32.0, u水下深度);
  let 体色 = mix(color(水面常量.浅水色), color(水面常量.深水色), clamp(片水深.div(水面常量.最大水深米), 0.0, 1.0));
  体色 = mix(体色, color(0x052330), 水下厚度);

  if (预设.折射 && 选项.场景颜色节点) {
    const 折射偏移 = vec2(水面法线.x, 水面法线.z).mul(0.02);
    const 折射采样 = 选项.场景颜色节点.sample(screenUV.add(折射偏移));
    体色 = mix(体色, 折射采样.rgb.mul(0.6), 片浅水.mul(0.45));
  }

  const 碎浪阈值 = 水面常量.泡沫波高阈值米;
  const 泡沫噪声 = noise2D(vec2(世界横, 世界纵).mul(0.17).add(vec2(u时间.mul(0.06), u时间.mul(-0.045))));
  const 浪尖泡沫 = smoothstep(碎浪阈值, 碎浪阈值 * 1.75, 片波高)
    .mul(smoothstep(水面常量.泡沫浅水深度米, 0.0, 片水深))
    .mul(mix(float(0.55), float(1.0), 泡沫噪声));
  const 近岸白沫 = smoothstep(22.0, 0.0, 片水深.div(max(水面常量.近岸坡度, 0.001)))
    .mul(smoothstep(0.02, 0.32, 泡沫噪声))
    .mul(0.8);
  const 泡沫 = 预设.泡沫 ? clamp(max(浪尖泡沫, 近岸白沫), 0.0, 1.0) : float(0.0);

  const 浪尖比例 = clamp(片波高.div(Math.max(0.001, 总振幅)), 0.0, 1.0);
  const 太阳高度 = max(太阳向.y, 0.0);
  const 透光 = 预设.次表面
    ? 浪尖比例.mul(浪尖比例).mul(float(0.35).add(太阳高度.mul(0.65))).mul(0.55)
    : float(0.0);

  const 焦散 = 预设.水下焦散
    ? sin(世界横.mul(0.9).add(u时间.mul(1.3))).mul(sin(世界纵.mul(0.83).sub(u时间.mul(1.1)))).mul(0.5).add(0.5)
    : float(0.0);

  const 水面粗糙度 = clamp(float(0.04).add(涟漪强度.mul(0.06)).add(泡沫.mul(0.4)), 0.02, 0.8);
  const 水面金属度 = clamp(菲涅尔.mul(0.85), 0.0, 0.9);
  const 屏幕空间遮罩 = 水面金属度
    .mul(smoothstep(0.75, 0.55, 水面粗糙度))
    .mul(smoothstep(360.0, 180.0, positionView.z.negate()));

  const 反射项 = 天空反射.mul(菲涅尔).mul(0.55).add(太阳高光.mul(菲涅尔)).add(霓虹反射.mul(夜间));
  let 发光 = 反射项.add(color(水面常量.浪尖散光色).mul(透光)).add(color(水面常量.泡沫色).mul(泡沫).mul(0.55));
  if (预设.反射 === '屏幕空间' && 选项.反射节点) {
    发光 = 发光.add(vec3(选项.反射节点.rgb).mul(菲涅尔).mul(0.5).mul(屏幕空间遮罩));
  }
  if (预设.水下焦散) {
    发光 = 发光.add(color(水面常量.浪尖散光色).mul(焦散).mul(水下厚度).mul(0.12));
  }
  mat.emissiveNode = 发光;
  mat.colorNode = 体色;
  mat.roughnessNode = 水面粗糙度;
  mat.metalnessNode = 水面金属度;

  mat.userData.水面 = { u时间, u潮位, u雨量, u水下深度 };
  mat.userData.档位 = 预设.档位;
  return mat;
}

function 创建沙滩材质(选项 = {}) {
  const 预设 = 取水面画质(选项.画质档);
  const mat = new THREE.MeshStandardNodeMaterial({
    metalness: 0.0,
    roughness: 0.88,
    color: 0xffffff,
    side: THREE.DoubleSide
  });
  mat.name = '沙滩材质';
  const u潮位 = uniform(0);
  const u时间 = uniform(0);
  const u浪强 = uniform(1);
  const 离岸 = varying(attribute('a离岸', 'float'));
  const 水线 = float((水面常量.沙滩岸顶高米 - 水面常量.海面基准高度) / 水面常量.沙滩坡度)
    .sub(u潮位.div(水面常量.沙滩坡度));
  const 湿带宽 = float(水面常量.湿沙带宽米).add(u潮位.add(水面常量.潮位振幅米).div(水面常量.沙滩坡度).mul(0.5));
  const 湿界 = 水线.sub(湿带宽);
  const 干色 = color(水面常量.干沙色);
  const 湿色 = color(水面常量.湿沙色);
  const 水下色 = color(水面常量.水下沙色);
  const 干湿 = smoothstep(湿界, 水线, 离岸);
  const 浸没 = smoothstep(水线, 水线.add(18.0), 离岸);
  const 体色 = mix(mix(干色, 湿色, 干湿), 水下色, 浸没);
  const 浪线扰动 = noise2D(vec2(positionWorld.z.mul(0.12), u时间.mul(0.18))).sub(0.5).mul(u浪强).mul(2.4);
  const 浪线距离 = abs(离岸.sub(水线).add(浪线扰动));
  const 浪线泡沫 = smoothstep(float(水面常量.浪线带基准宽米).add(0.7), 0.0, 浪线距离)
    .mul(smoothstep(0.25, 0.75, noise2D(vec2(positionWorld.z.mul(0.4).add(u时间.mul(0.3)), u时间.mul(0.2)))));
  mat.colorNode = 体色;
  mat.emissiveNode = color(水面常量.泡沫色).mul(预设.泡沫 ? 浪线泡沫 : float(0.0)).mul(0.75);
  mat.userData.沙滩 = { u潮位, u时间, u浪强 };
  mat.userData.档位 = 预设.档位;
  return mat;
}

const 顶点色归并节点槽 = Object.freeze([
  'colorNode', 'roughnessNode', 'metalnessNode', 'normalNode', 'emissiveNode', 'aoNode', 'opacityNode',
  'alphaTestNode', 'positionNode', 'displacementNode', 'envNode', 'clearcoatNode', 'clearcoatRoughnessNode',
  'transmissionNode', 'thicknessNode', 'sheenNode', 'sheenRoughnessNode', 'iridescenceNode',
  'specularColorNode', 'specularIntensityNode', 'anisotropyNode', 'attenuationColorNode',
  'attenuationDistanceNode', 'layerNode', 'depthNode', 'maskNode', 'outputNode', 'fragmentNode',
  'vertexNode', 'backdropNode', 'castShadowNode', 'receivedShadowNode', 'mrtNode'
]);

const 顶点色归并贴图槽 = Object.freeze([
  'map', 'normalMap', 'roughnessMap', 'metalnessMap', 'aoMap', 'emissiveMap', 'alphaMap', 'bumpMap',
  'displacementMap', 'lightMap', 'envMap', 'gradientMap', 'clearcoatMap', 'clearcoatNormalMap',
  'sheenColorMap', 'specularColorMap'
]);

const 顶点色归并类名 = new Set([
  'MeshStandardNodeMaterial',
  'MeshBasicNodeMaterial',
  'MeshLambertNodeMaterial',
  'MeshPhongNodeMaterial',
  'MeshPhysicalNodeMaterial',
  'MeshStandardMaterial',
  'MeshBasicMaterial',
  'MeshLambertMaterial',
  'MeshPhongMaterial',
  'MeshPhysicalMaterial'
]);

function 可顶点色归并(材质) {
  if (!材质 || Array.isArray(材质)) return false;
  if (材质.userData && 材质.userData.禁止材质合并) return false;
  if (!顶点色归并类名.has(材质.constructor?.name || '')) return false;
  if (材质.vertexColors === true || 材质.transparent === true) return false;
  if (Number(材质.opacity) !== 1 && 材质.opacity !== undefined) return false;
  if (Number(材质.alphaTest) > 0 || Number(材质.transmission) > 0) return false;
  if (材质.clippingPlanes && 材质.clippingPlanes.length) return false;
  for (const 槽 of 顶点色归并节点槽) if (材质[槽] !== undefined && 材质[槽] !== null) return false;
  for (const 槽 of 顶点色归并贴图槽) if (材质[槽]) return false;
  return true;
}

function 材质除色签名(材质) {
  return [
    材质.constructor?.name || 材质.type || '',
    Number(材质.roughness ?? -1).toFixed(4),
    Number(材质.metalness ?? -1).toFixed(4),
    Number(材质.side ?? -1),
    Number(材质.flatShading ? 1 : 0),
    Number(材质.fog === false ? 0 : 1),
    Number(材质.toneMapped === false ? 0 : 1),
    Number(材质.depthWrite === false ? 0 : 1),
    Number(材质.depthTest === false ? 0 : 1),
    Number(材质.blending ?? -1),
    Number(材质.wireframe ? 1 : 0),
    Number(材质.polygonOffset ? 1 : 0),
    Number(材质.polygonOffsetFactor ?? 0),
    Number(材质.polygonOffsetUnits ?? 0),
    材质.emissive?.getHexString ? 材质.emissive.getHexString() : '',
    Number(材质.emissiveIntensity ?? 1).toFixed(3)
  ].join('|');
}

function 归并顶点色材质(场景, 选项 = {}) {
  const 统计 = { 关闭: false, 候选网格: 0, 组: 0, 合并材质: 0, 影响网格: 0, 新增顶点: 0 };
  if (!场景) return 统计;
  const 根表 = 选项.根表 ?? 材质收敛根表;
  const 根集 = new Set();
  for (const 名 of 根表) {
    const 根 = typeof 名 === 'string' ? 场景.getObjectByName(名) : 名;
    if (根) 根集.add(根);
  }
  if (!根集.size) return 统计;
  const 在根内 = (对象) => {
    let 当前 = 对象;
    let 层 = 0;
    while (当前 && 层 < 64) {
      if (根集.has(当前)) return true;
      当前 = 当前.parent;
      层 += 1;
    }
    return false;
  };

  const 材质使用者 = new Map();
  const 几何使用者 = new Map();
  场景.traverse((对象) => {
    if (!对象.isMesh) return;
    const 材质们 = Array.isArray(对象.material) ? 对象.material : [对象.material];
    for (const 材质 of 材质们) {
      if (!材质) continue;
      const 表 = 材质使用者.get(材质);
      if (表) 表.push(对象);
      else 材质使用者.set(材质, [对象]);
    }
    if (对象.geometry) 几何使用者.set(对象.geometry, (几何使用者.get(对象.geometry) ?? 0) + 1);
  });

  const 候选 = [];
  for (const [材质, 网格们] of 材质使用者) {
    if (!可顶点色归并(材质)) continue;
    let 合资格 = true;
    for (const 网格 of 网格们) {
      if (网格.isInstancedMesh || 网格.isSkinnedMesh || !网格.geometry?.attributes?.position || !在根内(网格)) { 合资格 = false; break; }
    }
    if (!合资格) continue;
    候选.push({ 材质, 网格们 });
    统计.候选网格 += 网格们.length;
  }
  if (候选.length < 2) return 统计;

  const 分组 = new Map();
  for (const 项 of 候选) {
    const 键 = 材质除色签名(项.材质);
    const 组 = 分组.get(键);
    if (组) 组.push(项);
    else 分组.set(键, [项]);
  }

  for (const 组 of 分组.values()) {
    if (组.length < 2) continue;
    const 原色集 = new Set(组.map((项) => 项.材质.color?.getHexString?.() ?? ''));
    if (原色集.size < 2) continue;
    统计.组 += 1;
    const 代表 = 组[0].材质.clone();
    代表.name = `${组[0].材质.name || 组[0].材质.constructor?.name || '材质'}-顶点色并${组.length}`;
    代表.color.setRGB(1, 1, 1);
    代表.vertexColors = true;
    代表.userData = { ...组[0].材质.userData, 顶点色归并来源: 组.length, 禁止材质合并: true };
    for (const 项 of 组) {
      统计.合并材质 += 1;
      const 色 = 项.材质.color;
      const 红 = 色?.r ?? 1;
      const 绿 = 色?.g ?? 1;
      const 蓝 = 色?.b ?? 1;
      for (const 网格 of 项.网格们) {
        const 原几何 = 网格.geometry;
        if (原几何.attributes.color) continue;
        let 几何 = 原几何;
        if ((几何使用者.get(原几何) ?? 0) > 1) {
          几何 = 原几何.clone();
          几何使用者.set(几何, 1);
        }
        const 顶点数 = 几何.attributes.position.count;
        const 色数据 = new Float32Array(顶点数 * 3);
        for (let i = 0; i < 顶点数; i += 1) {
          色数据[i * 3] = 红;
          色数据[i * 3 + 1] = 绿;
          色数据[i * 3 + 2] = 蓝;
        }
        几何.setAttribute('color', new THREE.BufferAttribute(色数据, 3));
        几何使用者.set(几何, 1);
        统计.新增顶点 += 顶点数;
        网格.geometry = 几何;
        网格.material = 代表;
        统计.影响网格 += 1;
      }
    }
  }
  return 统计;
}

export {
  城市统一量,
  归并顶点色材质,
  墙面种类表,
  滤波器脉冲,
  创建幕墙材质,
  创建战前建筑材质,
  创建立面砌块,
  创建克莱斯勒皇冠材质,
  创建车漆材质,
  创建车玻璃材质,
  创建混凝土材质,
  创建金属护栏材质,
  创建木质家具材质,
  创建树木材质,
  取树木风摆振幅,
  设置树木风摆,
  树木风摆振幅,
  创建公园铺装材质,
  创建公园围墙材质,
  创建铁栅栏材质,
  创建公园灯球材质,
  创建公园灯光池材质,
  创建隧道暗部材质,
  创建售票亭台阶材质,
  创建大理石块材材质,
  创建树池箅材质,
  创建路面材质,
  创建路面标线材质,
  创建人行道材质,
  创建路缘石材质,
  创建广告牌材质,
  创建水面材质,
  创建动态水面材质,
  创建沙滩材质,
  创建公园草坪材质,
  创建蒸汽材质,
  创建神光材质,
  创建接触阴影材质,
  创建车灯光斑材质
};
