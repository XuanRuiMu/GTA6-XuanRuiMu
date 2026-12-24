import * as THREE from 'three/webgpu';
import { 取街车驾驶座, 默认驾驶座, 概念车锚点 } from '../../../shared/domain/载具锚点.js';
import { 上下车进度 } from '../../../shared/domain/动画过渡.js';
import { 构建路网 } from './路网.js';
import { 创建行人系统 } from './行人系统.js';
import { 帧预算, 跳变重排上限 } from './分帧调度.js';
import { 行人群, 行人骨架, 行人站姿骨盆高, 程序化时长秒, 登记司机姿态, 司机姿态数, 清理过期司机姿态 } from './行人.js';
import { 街面叙事参数 } from '../../../shared/domain/街面叙事参数.js';
import { 日志实例 } from '../../../shared/domain/日志.js';
import { 世界飘字 } from './世界飘字.js';
import { 推进拦路秒, 应下车, 推进行走, 理论站位 } from '../../../shared/domain/街面叙事领域.js';
import { 近景人物池 } from './真实行人.js';
import { 车辆接触, 解算车辆接触, 扫掠车辆接触 } from './车辆物理.js';
import { 施加损伤, 判定部位, 应爆炸, 空车况 } from './车辆损伤.js';
import { 创建移动体, 车辆外形 } from './布娃娃.js';
import { 信号灯相位, 行人过街信号, 黄灯剩余秒 } from './城市配置.js';
import { 取文本 } from '../../locales/index.js';
import * as 意图 from '../../input/意图.js';
import { 是否在输入框打字 } from './城市配置.js';
import { 挑衅参数, 挑衅分值, 动作提示键, 是挑衅动作 } from '../../../shared/domain/挑衅领域.js';
import { 预约权重系数 as 预约加权, 预约到位, 清预约, 预约找路径, 预约就近边, 预约沿边投影, 预约点到边距离 } from '../../../shared/domain/预约车领域.js';
import {
  跟车参数表,
  跟车交互加速度,
  自由加速度,
  曲率限速,
  速度环境系数,
  事故围观速度系数,
  黄灯决策,
  该打转向灯,
  决策间隔帧,
  车道转向许可,
  初始公交停靠,
  推进公交停靠,
  停靠参数表,
  道路参数表
} from '../../../shared/domain/交通规则.js';
import { 城市统一量, 创建接触阴影材质, 创建车灯光斑材质 } from './TSL材质.js';
import { 射线命中车体, 街面命中参数, 归一化方向 } from '../../../shared/domain/街面命中领域.js';
import { 路面行人警戒, 街面行人警戒参数, 停止距离米 } from '../../../shared/domain/街面行人警戒.js';
import { 车道投影, 推进路权秒, 推进占道秒, 路权评估, 路权等级判定, 路权阶段名, 绕行决策 } from '../../../shared/domain/街面路权领域.js';
import {
  前照灯配置,
  布置车辆前照灯,
  创建车灯光池,
  停放前照灯,
  前照灯光束缩放,
  前照灯距离,
  计算车辆灯光,
  取车辆光晕,
  按天气自动开灯
} from './车灯.js';
import { 取载具LOD几何体 } from './载具资源.js';
import { 取载具LOD档, 载具LOD距离阈值米, 车灯阈值 } from '../../../shared/domain/载具零件表.js';
import { 画质档序 } from '../../../shared/domain/画质档.js';
import { 最小标准随机 } from './随机.js';
import { 街面涂装表, 出租涂装, 波罗出租涂装, 警车涂装, 车队构成 } from '../../../shared/domain/载具涂装.js';
import {
  车身规格表,
  构建汽车几何体,
  构建汽车代理几何体,
  构建可转向轮几何体,
  创建汽车轮材质,
  创建汽车放样材质,
  汽车风格码,
  并入汽车种子,
  构建警灯条几何体,
  创建警灯条材质
} from './汽车.js';
import {
  公交规格,
  构建公交车放样车身几何体,
  构建公交站牌几何体,
  构建公交车轮几何体,
  创建公交车轮材质,
  创建公交车放样材质
} from './公交车.js';
import { 记录静默异常 } from '../../../shared/domain/静默异常.js';


const NUM_CARS = 200;
const NUM_BUSES = 12;

const 轿车参数 = 跟车参数表.轿车;
const 公交参数 = 跟车参数表.公交车;
const CAR_DRIVER = { a: 轿车参数.最大加速度, b: 轿车参数.舒适减速度, T: 轿车参数.期望时距, s0: 轿车参数.最小间距, aLat: 轿车参数.横向加速度上限, bMax: 轿车参数.最大制动, grip: 轿车参数.抓地, lock: 轿车参数.最大转向角, steerRate: 轿车参数.转向速率 };
const BUS_DRIVER = { a: 公交参数.最大加速度, b: 公交参数.舒适减速度, T: 公交参数.期望时距, s0: 公交参数.最小间距, aLat: 公交参数.横向加速度上限, bMax: 公交参数.最大制动, grip: 公交参数.抓地, lock: 公交参数.最大转向角, steerRate: 公交参数.转向速率 };
const LOOKAHEAD = 70; 
const AVOID_NOTICE = 2.2;
const AVOID_MARGIN = 0.5;
const AVOID_HOLD = 1.0;
const AVOID_STEP = 0.1;
const AVOID_REACH = 3.6;
const AVOID_SWITCH = 1.0;
const AVOID_TURN = 1.2;
const AVOID_BRAKE = 1.5; 
const CRASH_SPEED = 2;
const SLIDE_FRICTION = 7.5;
const SPIN_FRICTION = 6;
const SHOVE_REACH = 6;
const 鸣笛间隔 = 2.4; 
const 街面撞人最低速度 = 2.2;
const 行人最大速度 = 8;
const 街面撞人车速上限 = 60;

export function 街面撞人车速(载具速度) {
  const 值 = Math.abs(Number(载具速度));
  return Number.isFinite(值) ? Math.min(街面撞人车速上限, 值) : 0;
}

export function 街面观察载荷(参数) {
  return {
    观察id: 参数.观察id,
    等级: 参数.等级,
    持续秒: Math.round(参数.持续秒),
    位置: { x: Math.round(参数.位置.x), y: 0, z: Math.round(参数.位置.z) },
    发生于: Math.round(参数.发生于),
    ...(参数.对象id ? { 对象id: 参数.对象id } : {})
  };
}
const 街面撞人上报冷却 = 1.6;
const 按有效距离 = (甲, 乙) => 甲._effDist - 乙._effDist;
const 事故持续秒 = 12;
const 街面撞人上报键 = 'traffic:struck';
const 无线警戒 = Object.freeze({ 级别: '无', 制动距离米: Infinity, 鸣笛: false });

const 驾驶上车秒 = Math.max(0.4, 程序化时长秒('enterVehicle') || 1.2);
const 驾驶座椅骨盆高米 = 默认驾驶座.pelvisY;
const 驾驶座椅侧向偏移米 = 默认驾驶座.x;
const 驾驶座椅前后偏移米 = 默认驾驶座.z;
function 驾驶座(车) {
  if (车?.概念车) return { x: 概念车锚点.座位.侧移米, z: 概念车锚点.座位.前后米, pelvisY: 概念车锚点.座位.骨盆高米 };
  return 取街车驾驶座(车?.bodyType) ?? { x: 驾驶座椅侧向偏移米, z: 驾驶座椅前后偏移米, pelvisY: 驾驶座椅骨盆高米 };
}
function 街车驾驶座位置(车) {
  const 座 = 驾驶座(车);
  const 车头x = Math.sin(车.yaw), 车头z = Math.cos(车.yaw);
  const 侧x = Math.cos(车.yaw), 侧z = -Math.sin(车.yaw);
  return { x: 车.x + 车头x * 座.z + 侧x * 座.x, z: 车.z + 车头z * 座.z + 侧z * 座.x };
}
const 拽司机落点偏移米 = 1.6;
const 被拽司机片段 = 'draggedOut';
const 角度趋近 = (从, 到, 比) => {
  let 差 = 到 - 从;
  差 -= Math.round(差 / (Math.PI * 2)) * Math.PI * 2;
  return 从 + 差 * 比;
};

export function 最近街车(车辆表, 点, 半径米 = 街面叙事参数.接管扫描半径米 * 2) {
  if (!Array.isArray(车辆表) || !点) return null;
  const x = Number(点.x);
  const z = Number(点.z);
  if (!Number.isFinite(x) || !Number.isFinite(z)) return null;
  let 最优 = null;
  let 最近 = 半径米;
  for (const 车 of 车辆表) {
    if (!车 || !车.edge) continue;
    const 距 = Math.hypot(车.x - x, 车.z - z);
    if (!(距 <= 最近)) continue;
    最近 = 距;
    最优 = 车;
  }
  return 最优;
}

export function 反推拽司机起点(落点, 玩家) {
  const 玩家x = Number(玩家?.x);
  const 玩家z = Number(玩家?.z);
  if (!Number.isFinite(玩家x) || !Number.isFinite(玩家z)) return { x: 落点.x, z: 落点.z };
  const dx = 落点.x - 玩家x;
  const dz = 落点.z - 玩家z;
  const 长 = Math.hypot(dx, dz);
  if (!(长 > 0.01)) return { x: 落点.x, z: 落点.z };
  return { x: 落点.x - (dx / 长) * 拽司机落点偏移米, z: 落点.z - (dz / 长) * 拽司机落点偏移米 };
}

export function 拽司机姿态请求(详情, { 车辆表 = null, 玩家 = null } = {}) {
  if (!详情 || typeof 详情 !== 'object' || 详情.动作状态 !== '被拽出') return null;
  const 目标id = typeof 详情.目标id === 'string' ? 详情.目标id : '';
  if (!目标id) return null;
  const 点 = 详情.世界点;
  const x = Number(点?.x);
  const z = Number(点?.z);
  if (!Number.isFinite(x) || !Number.isFinite(z)) return null;
  const 落点 = { x, z };
  const 车 = 最近街车(车辆表, 落点);
  const 车辆点 = 详情.车辆点;
  const 载荷起点 = 车辆点 && Number.isFinite(Number(车辆点.x)) && Number.isFinite(Number(车辆点.z)) ? { x: Number(车辆点.x), z: Number(车辆点.z) } : null;
  const 载荷座位 = 详情.座位点 && Number.isFinite(Number(详情.座位点.x)) && Number.isFinite(Number(详情.座位点.z)) ? { x: Number(详情.座位点.x), z: Number(详情.座位点.z) } : null;
  const 片段 = typeof 详情.片段 === 'string' && 详情.片段 ? 详情.片段 : 被拽司机片段;
  return {
    目标id,
    片段,
    起手毫秒: Number(详情.起手毫秒),
    时长毫秒: Number.isFinite(Number(详情.时长毫秒)) ? Number(详情.时长毫秒) : 程序化时长秒(片段) * 1000,
    起点: 车 ? 街车驾驶座位置(车) : 载荷座位 ?? 载荷起点 ?? 反推拽司机起点(落点, 玩家),
    落点
  };
}

const CAR_KINDS = {
  taxi: { half: 2.25, halfWidth: 0.86, axle: 1.38, halfL: 2.18, mass: 1600, engine: 'sedan' },
  sedan: { half: 2.25, halfWidth: 0.86, axle: 1.38, halfL: 2.18, mass: 1600, engine: 'sedan' },
  suv: { half: 2.3, halfWidth: 0.92, axle: 1.4, halfL: 2.22, mass: 2100, engine: 'suv' },
  minivan: { half: 2.6, halfWidth: 0.92, axle: 1.52, halfL: 2.52, mass: 2000, engine: 'sedan' },
  pickup: { half: 2.86, halfWidth: 0.96, axle: 1.92, halfL: 2.78, mass: 2400, engine: 'suv' },
  van: { half: 2.96, halfWidth: 0.95, axle: 1.8, halfL: 2.88, mass: 2700, engine: 'suv' }
};

const VEHICLE_RADIUS = 380;
const NEAR_RADIUS = 350;
const VEHICLE_SPAWN_DISTANCE = 250;
const LOD远景采样偏移米 = 1;
const 车灯光晕倍率上限 = 1.6;
const 车灯刹车判定速度 = 0.3;
const 夜间开灯系数阈值 = 0.5;

const 公交线路表 = Object.freeze([
  { 线路键: '交通.线路.ocean', 目的地键: '交通.目的地.oceanDrive', 徽章色: '#ff5aa5', 文字色: '#62e6e2' },
  { 线路键: '交通.线路.downtown', 目的地键: '交通.目的地.downtown', 徽章色: '#0058b8', 文字色: '#ff9d1c' },
  { 线路键: '交通.线路.keys', 目的地键: '交通.目的地.keys', 徽章色: '#009ad6', 文字色: '#46d8ff' },
  { 线路键: '交通.线路.habana', 目的地键: '交通.目的地.habana', 徽章色: '#0058b8', 文字色: '#ff9d1c' },
  { 线路键: '交通.线路.port', 目的地键: '交通.目的地.port', 徽章色: '#009ad6', 文字色: '#46d8ff' },
  { 线路键: '交通.线路.beach', 目的地键: '交通.目的地.beach', 徽章色: '#0058b8', 文字色: '#ff9d1c' },
  { 线路键: '交通.线路.grass', 目的地键: '交通.目的地.grass', 徽章色: '#009ad6', 文字色: '#46d8ff' },
  { 线路键: '交通.线路.palms', 目的地键: '交通.目的地.palms', 徽章色: '#0058b8', 文字色: '#ff9d1c' }
]);

function createBusDestinationTexture() {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#090b10';
  ctx.fillRect(0, 0, 512, 512);
  公交线路表.forEach(({ 线路键, 目的地键, 徽章色, 文字色 }, idx) => {
    const y0 = idx * 64;
    ctx.fillStyle = '#0b0e14';
    ctx.fillRect(6, y0 + 8, 500, 48);
    ctx.fillStyle = 徽章色;
    ctx.fillRect(12, y0 + 11, 126, 42);
    ctx.fillStyle = '#ffffff';
    ctx.font = '900 32px Inter, Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(取文本(线路键), 75, y0 + 33);
    ctx.fillStyle = 文字色;
    ctx.font = '800 25px JetBrains Mono, monospace';
    ctx.textAlign = 'left';
    ctx.fillText(取文本(目的地键), 152, y0 + 33);
  });
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 16;
  return tex;
}

const clamp = (x, lo, hi) => Math.max(lo, Math.min(hi, x));

function flagRange(attr, n) {
  attr.clearUpdateRanges();
  attr.addUpdateRange(0, n * attr.itemSize);
  attr.needsUpdate = true;
}

function createCarAttributes() {
  const dirtyPaint = new Set();
  const dirtyState = new Set();
  return {
    write(mesh, slot, paint, brake, left, right, style) {
      const attrs = mesh.geometry.attributes;
      const p = attrs.paintColor.array;
      const o3 = slot * 3;
      if (p[o3] !== paint[0] || p[o3 + 1] !== paint[1] || p[o3 + 2] !== paint[2]) {
        p[o3] = paint[0];
        p[o3 + 1] = paint[1];
        p[o3 + 2] = paint[2];
        dirtyPaint.add(mesh);
      }
      const s = attrs.carState.array;
      const o4 = slot * 4;
      if (s[o4] !== brake || s[o4 + 1] !== left || s[o4 + 2] !== right || s[o4 + 3] !== style) {
        s[o4] = brake;
        s[o4 + 1] = left;
        s[o4 + 2] = right;
        s[o4 + 3] = style;
        dirtyState.add(mesh);
      }
    },
    upload(mesh, n) {
      flagRange(mesh.instanceMatrix, n);
      if (dirtyPaint.has(mesh)) flagRange(mesh.geometry.attributes.paintColor, n);
      if (dirtyState.has(mesh)) flagRange(mesh.geometry.attributes.carState, n);
    },
    clear() {
      dirtyPaint.clear();
      dirtyState.clear();
    }
  };
}

function 创建交通系统(scene, sidewalks, obstacles, signalIntersections) {
  const group = new THREE.Group();
  group.name = '罪恶都市交通行人';
  let collisionListener = null;
  const collisionEvent = { a: null, b: null, kind: 'vehicle', x: 0, y: 0, z: 0, nx: 0, ny: 0, nz: 0, speed: 0 };

  function setCollisionListener(listener) {
    collisionListener = typeof listener === 'function' ? listener : null;
  }

  function reportCollision(a, b, x, y, z, nx, nz, speed, kind = 'vehicle') {
    if (!collisionListener || speed <= 0.5) return;
    collisionEvent.kind = kind;
    collisionEvent.a = a; collisionEvent.b = b;
    collisionEvent.x = x; collisionEvent.y = y; collisionEvent.z = z;
    collisionEvent.nx = nx; collisionEvent.nz = nz; collisionEvent.speed = speed;
    collisionListener(collisionEvent);
  }

  const dummy = new THREE.Object3D();
  const zero = new THREE.Matrix4().makeScale(0, 0, 0);
  const unitPlane = new THREE.PlaneGeometry(1, 1);
  unitPlane.rotateX(-Math.PI * 0.5);
  const contactShadowMat = 创建接触阴影材质();

  const network = 构建路网(sidewalks, obstacles, signalIntersections);
  const { nodes, edges, connector, curvePoint } = network;
  let 取地面高 = () => 0;

  const laneCoord = (e, i) => (e.sx + e.rx * e.lanes[i]) * e.clx + (e.sz + e.rz * e.lanes[i]) * e.clz;

  for (const n of nodes) {
    n.box = new Array(n.groupCount).fill(0); 
    n.crossing = new Array(n.sideCount).fill(0); 
    n.approach = new Array(n.sideCount).fill(null); 
    n.road = new Array(n.sideCount).fill(null); 
  }
  for (const e of edges) {
    e.occ = e.lanes.map(() => []); 
    e.to.approach[e.inSide] = e;
    e.to.road[e.inSide] = e.from.road[e.outSide] = e;
    e.through = 0; 
    e.lefts = 0; 
  }
  const boxBusy = (n, g) => {
    for (let k = 0; k < n.box.length; k++) if (k !== g && n.box[k] > 0) return true;
    return false;
  };

  function createVehicle(bus, half, halfWidth, axle, driver, v0) {
    return {
      bus, half, halfWidth, axle, driver, v0,
      edge: null, lane: 0, s: 0, speed: 0, acc: 0, gap: Infinity, leaderSpeed: 0,
      move: null, out: 0, conn: null, cs: 0, trail: null, commit: null, claimed: false, yielding: false, yieldAt: 0,
      wait: 0, laneTimer: Math.random() * 0.5,
      dl: 0, dlv: 0, blink: 0, blinkPhase: Math.random() * 0.8,
      evade: 0, evadeSide: 0, alarm: 0, panic: false, panicAcc: 0, lastDanger: -Infinity, warning: false, shaken: 0,
      reaction: 0.6 + Math.random() * 0.4,
      停靠: null, 停靠目标: 0, 停靠到站: false, 决策帧: 0,
      x: 0, z: 0, prevX: 0, prevZ: 0, tx: 0, tz: 1, nose: 0, yaw: 0, yawRate: 0, steer: 0, delta: 0,
      pitch: 0, roll: 0, pitchVel: 0, rollVel: 0, vx: 0, vz: 0, yawOffset: 0, yawVel: 0, impactTime: 0,
      pAhead: Infinity, pRight: 0, pSpeed: 0, wheelSpin: Math.random() * Math.PI * 2,
      路权秒: 0, 路权等级: 0, 路权绕行: false, 预约: null
    };
  }

  const carWheelLeftGeo = 构建可转向轮几何体(车身规格表.sedan, -1);
  const carWheelRightGeo = 构建可转向轮几何体(车身规格表.sedan, 1);
  const carWheelStyles = new THREE.InstancedBufferAttribute(new Float32Array(NUM_CARS * 2), 1);
  carWheelLeftGeo.setAttribute('wheelStyle', carWheelStyles);
  carWheelRightGeo.setAttribute('wheelStyle', carWheelStyles);
  const carWheelMat = 创建汽车轮材质({ instanced: true });

  const 涂装项 = (项) => ({ col: new THREE.Color(项.漆色), style: 汽车风格码({ livery: 项.涂装, metallic: 项.金属, trim: 项.饰条, wheel: 项.轮毂 }) });
  const fleetStyles = 街面涂装表;
  const taxiStyles = 出租涂装;
  const boroStyles = 波罗出租涂装;
  const policeStyles = 警车涂装;
  const FLEET_MIX = 车队构成;

  const cars = [];
  const counts = Object.fromEntries(Object.keys(CAR_KINDS).map((kind) => [kind, 0]));
  const policeCounts = { sedan: 0, suv: 0 };

  for (let i = 0; i < NUM_CARS; i++) {
    const isPolice = (i % 50) === 6 || (i % 100) === 56;
    const isBoroTaxi = !isPolice && (i % 25) === 3;
    let bodyType = FLEET_MIX[i % FLEET_MIX.length];
    if (isPolice) bodyType = (i % 100) === 56 ? 'suv' : 'sedan';
    else if (isBoroTaxi) bodyType = i % 2 === 0 ? 'suv' : 'sedan';

    let 项;
    if (bodyType === 'taxi') 项 = 涂装项(taxiStyles[counts.taxi % taxiStyles.length]);
    else if (isPolice) { 项 = 涂装项(policeStyles[0]); policeCounts[bodyType]++; }
    else if (isBoroTaxi) 项 = 涂装项(boroStyles[0]);
    else 项 = 涂装项(fleetStyles[bodyType][counts[bodyType] % fleetStyles[bodyType].length]);
    counts[bodyType]++;
    const col = 项.col;
    let style = 项.style;

    const kind = CAR_KINDS[bodyType];
    const car = createVehicle(false, kind.half, kind.halfWidth, kind.axle, CAR_DRIVER, 10 + (i % 5) * 0.9);
    const paint = [Math.fround(col.r), Math.fround(col.g), Math.fround(col.b)];
    style = 并入汽车种子(style, i * 97 + 13);
    Object.assign(car, { slot: i, isPolice, bodyType, paint, style, halfL: kind.halfL, mass: kind.mass, engine: kind.engine });
    cars.push(car);
  }

  const bodies = {};
  for (const kind of Object.keys(CAR_KINDS)) {
    const spec = 车身规格表[kind];
    const n = Math.max(1, counts[kind]);
    const mat = 创建汽车放样材质(spec);
    const lodMesh = (g) => {
      g.setAttribute('paintColor', new THREE.InstancedBufferAttribute(new Float32Array(n * 3), 3));
      g.setAttribute('carState', new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4));
      return new THREE.InstancedMesh(g, mat, n);
    };
    const halfWidth = Math.max(...spec.halfWidth.map((p) => p[1])) + spec.archFlare;
    bodies[kind] = {
      近景: lodMesh(取载具LOD几何体(spec, 载具LOD距离阈值米.近景)),
      中景: lodMesh(取载具LOD几何体(spec, 载具LOD距离阈值米.中景)),
      远景: lodMesh(取载具LOD几何体(spec, 载具LOD距离阈值米.中景 + LOD远景采样偏移米)),
      shadow: [2 * halfWidth + 0.33, spec.zFront - spec.zRear + 0.55, (spec.zFront + spec.zRear) / 2]
    };
  }
  const bodyMeshes = Object.values(bodies).flatMap((b) => [b.近景, b.中景, b.远景]);

  const carWheelLeftInst = new THREE.InstancedMesh(carWheelLeftGeo, carWheelMat, NUM_CARS * 2);
  const carWheelRightInst = new THREE.InstancedMesh(carWheelRightGeo, carWheelMat, NUM_CARS * 2);
  carWheelRightInst.userData.sharesPipelineWith = carWheelLeftInst;

  const MAX_SPARKS = 120;
  const sparkGeo = new THREE.BoxGeometry(0.038, 0.038, 0.26);
  const sparkMat = new THREE.MeshBasicNodeMaterial({ color: 0xffc438 });
  const sparkInst = new THREE.InstancedMesh(sparkGeo, sparkMat, MAX_SPARKS);
  const sparks = [];
  let sparkCursor = 0;
  for (let s = 0; s < MAX_SPARKS; s++) {
    sparks.push({ x: 0, y: -10, z: 0, vx: 0, vy: 0, vz: 0, life: 0, maxLife: 0.4 });
  }
  function spawnCollisionSparks(x, y, z, nx, nz, impactSpeed) {
    const count = Math.min(24, Math.max(8, Math.floor(impactSpeed * 1.4)));
    const tx = -nz;
    const tz = nx;
    for (let k = 0; k < count; k++) {
      const sp = sparks[sparkCursor];
      sparkCursor = (sparkCursor + 1) % MAX_SPARKS;
      const spread = (Math.random() - 0.5) * 2.2;
      const outBoost = (0.3 + Math.random() * 0.9) * Math.min(14.0, impactSpeed * 0.65);
      const tanBoost = spread * Math.min(12.0, impactSpeed * 0.55);
      sp.x = x + (Math.random() - 0.5) * 0.35;
      sp.y = y + (Math.random() - 0.5) * 0.18;
      sp.z = z + (Math.random() - 0.5) * 0.35;
      sp.vx = nx * outBoost + tx * tanBoost;
      sp.vy = 2.4 + Math.random() * 5.4;
      sp.vz = nz * outBoost + tz * tanBoost;
      sp.maxLife = 0.28 + Math.random() * 0.24;
      sp.life = sp.maxLife;
    }
  }

  const lightbarMat = 创建警灯条材质();
  const policeLightbars = {
    sedan: new THREE.InstancedMesh(构建警灯条几何体(车身规格表.sedan), lightbarMat, Math.max(1, policeCounts.sedan)),
    suv: new THREE.InstancedMesh(构建警灯条几何体(车身规格表.suv), lightbarMat, Math.max(1, policeCounts.suv))
  };
  const policeLightbarMeshes = [policeLightbars.sedan, policeLightbars.suv];
  const carShadowInst = new THREE.InstancedMesh(unitPlane, contactShadowMat, NUM_CARS);
  carShadowInst.renderOrder = 998;

  for (const m of bodyMeshes) m.castShadow = m.receiveShadow = true;
  for (const m of policeLightbarMeshes) m.castShadow = true;
  carWheelLeftInst.castShadow = carWheelLeftInst.receiveShadow = true;
  carWheelRightInst.castShadow = carWheelRightInst.receiveShadow = true;

  group.add(
    ...bodyMeshes,
    carWheelLeftInst,
    carWheelRightInst,
    sparkInst,
    ...policeLightbarMeshes
  );

  const busBodyGeo = 构建公交车放样车身几何体();
  const busStates = new THREE.InstancedBufferAttribute(new Float32Array(NUM_BUSES * 4), 4);
  busBodyGeo.setAttribute('busState', busStates);
  const busHeaderGeo = 构建公交站牌几何体();
  busHeaderGeo.setAttribute('busState', busStates);

  const busBodyMat = 创建公交车放样材质();
  const busDestTex = createBusDestinationTexture();
  const busDestMat = new THREE.MeshBasicNodeMaterial();
  {
    const { attribute, float, floor, max, mod, texture, uv, varying, vec2, vertexStage } = THREE.TSL;
    const state = attribute('busState', 'vec4');
    const vRow = varying(vertexStage(mod(floor(max(float(0.0), state.w.sub(1.0)).add(0.5)), 8.0)));
    const signUV = vec2(uv().x, uv().y.mul(0.095).add(0.015).add(float(7.0).sub(vRow).mul(0.125)));
    busDestMat.colorNode = texture(busDestTex, signUV).rgb.mul(1.25);
  }

  const busWheelMat = 创建公交车轮材质();
  const busBodyInst = new THREE.InstancedMesh(busBodyGeo, busBodyMat, NUM_BUSES);
  const busHeaderInst = new THREE.InstancedMesh(busHeaderGeo, busDestMat, NUM_BUSES);
  const busWheelLeftInst = new THREE.InstancedMesh(构建公交车轮几何体(-1), busWheelMat, NUM_BUSES * 2);
  const busWheelRightInst = new THREE.InstancedMesh(构建公交车轮几何体(1), busWheelMat, NUM_BUSES * 2);
  const busShadowInst = new THREE.InstancedMesh(unitPlane, contactShadowMat, NUM_BUSES);
  busShadowInst.renderOrder = 998;

  busBodyInst.castShadow = busBodyInst.receiveShadow = true;
  busWheelLeftInst.castShadow = busWheelLeftInst.receiveShadow = true;
  busWheelRightInst.castShadow = busWheelRightInst.receiveShadow = true;

  const buses = [];
  for (let i = 0; i < NUM_BUSES; i++) {
    const b = createVehicle(true, 6.1, 1.3, 3.6, BUS_DRIVER, 8 + (i % 3));
    Object.assign(b, { variant: i, halfL: 5.72, mass: 12000 });
    buses.push(b);
  }
  const vehicles = [...cars, ...buses];
  group.add(busBodyInst, busHeaderInst, busWheelLeftInst, busWheelRightInst);

  let 上次撞人上报 = -Infinity;
  const player = { active: false, entity: null, x: 0, z: 0, vx: 0, vz: 0, fx: 0, fz: 1, heading: 0, yawRate: 0,
    halfW: 0.86, halfL: 2.18 };
  const nearEdges = [];
  const nearSignals = [];
  const movers = [];
  const moverPool = [];
  const MOVER_RADIUS = 80;
  const shapes = {};
  function shapeOf(kind) {
    if (!shapes[kind]) {
      const bus = kind === 'bus';
      const spec = bus ? 公交规格 : 车身规格表[kind];
      const tyre = bus ? 0.16 : 0.12;
      shapes[kind] = 车辆外形(bus ? busBodyGeo : bodies[kind].近景.geometry, {
        wheels: [[spec.wheelX, spec.wheelZ, spec.wheelRadius, tyre], [spec.wheelX, -spec.wheelZ, spec.wheelRadius, tyre]]
      });
    }
    return shapes[kind];
  }
  let playerMover = null;
  function gatherMovers(dt, playerEntity, activeMode) {
    let n = 0;
    const take = () => {
      const m = moverPool[n] || (moverPool[n] = 创建移动体());
      n++;
      m.jx = m.jy = m.jz = 0;
      m.wheelHits = 0;
      m.dt = dt;
      return m;
    };
    playerMover = null;
    if (player.active && activeMode === 'car' && playerEntity.chassisPivot) {
      const m = playerMover = take();
      const chassis = playerEntity.chassisPivot;
      m.x = player.x; m.z = player.z; m.y = playerEntity.position.y + chassis.position.y;
      m.heading = playerEntity.heading || 0;
      m.vx = player.vx; m.vz = player.vz;
      m.yawRate = playerEntity.angularVel || 0;
      m.pitch = chassis.rotation.x; m.roll = chassis.rotation.z;
      m.shape = shapeOf('taxi');
      m.mass = 1700;
      m.ref = playerEntity;
      m.knocks = true;
    }
    for (const v of vehicles) {
      if (!v.edge || Math.abs(v.x - focusX) > MOVER_RADIUS || Math.abs(v.z - focusZ) > MOVER_RADIUS) continue;
      const m = take();
      const heading = v.yaw + v.yawOffset;
      m.x = v.x; m.z = v.z; m.y = 取地面高(v.x, v.z);
      m.heading = heading;
      m.vx = Math.sin(heading) * v.speed + v.vx;
      m.vz = Math.cos(heading) * v.speed + v.vz;
      m.yawRate = v.yawRate + v.yawVel;
      m.pitch = v.bus ? 0 : v.pitch; m.roll = v.bus ? 0 : v.roll;
      m.shape = shapeOf(v.bus ? 'bus' : v.bodyType);
      m.mass = v.mass ?? 1600;
      m.ref = v;
      m.knocks = v.speed > 3; 
    }
    movers.length = n;
    for (let i = 0; i < n; i++) movers[i] = moverPool[i];
  }

  function feelFallen(playerEntity) {
    const m = playerMover;
    if (!m || m.ref !== playerEntity) return;
    const sin = Math.sin(m.heading), cos = Math.cos(m.heading);
    const along = (m.jx * sin + m.jz * cos) / m.mass;
    const across = (m.jx * cos - m.jz * sin) / m.mass;
    if (along || across || m.jy) {
      playerEntity.speed += along;
      playerEntity.vx = (playerEntity.vx || 0) + cos * across;
      playerEntity.vz = (playerEntity.vz || 0) - sin * across;
      playerEntity.pitchVel = (playerEntity.pitchVel || 0) + clamp(along * 0.8, -1.2, 1.2);
      playerEntity.heaveVel = (playerEntity.heaveVel || 0) + clamp((m.jy / m.mass) * 2, -0.6, 0.6);
    }
    if (m.wheelHits) {
      const speed = Math.abs(playerEntity.speed || 0);
      playerEntity.heaveVel = (playerEntity.heaveVel || 0) + Math.min(0.5, 0.06 * speed) * (0.6 + Math.random() * 0.4);
      playerEntity.rollVel = (playerEntity.rollVel || 0) + (Math.random() - 0.5) * Math.min(0.6, 0.08 * speed);
    }
  }

  const pedestrianSystem = 创建行人系统(network, {
    player, nearEdges, nearSignals, mayCross, walkOn, visible, nearView, movers
  });
  pedestrianSystem.setHitListener((p, m) => {
    const speed = Math.hypot(m.vx, m.vz);
    const dx = p.x - m.x, dz = p.z - m.z, d = Math.hypot(dx, dz) || 1;
    reportCollision(m.ref, p, p.x, 0.9, p.z, dx / d, dz / d, speed, 'pedestrian');
    镜头撞击(speed);
    if (m.ref === player.entity && player.entity) player.entity.speed = (player.entity.speed || 0) * (1 - Math.min(0.18, speed * 0.004));
  });
  group.add(...pedestrianSystem.meshes);
  const realPedestrians = new 近景人物池(scene);

  let 玩家挑衅到 = Number.NEGATIVE_INFINITY;
  const 服务端挑衅 = { 动作: '', 分档: '', 分数: 0, 时刻: Number.NEGATIVE_INFINITY, x: 0, z: 0, 次数: 0 };
  const 挑衅冷却 = new Map();
  const 鸣笛按住 = { 起: 0, 已升格: false, 按住: false };
  const 毫秒 = () => (typeof performance !== 'undefined' && performance.now ? performance.now() : Date.now());
  let 上次观察上报 = Number.NEGATIVE_INFINITY;
  let 观察序号 = 0;
  let 玩家路权等级 = 0;
  let 玩家路权秒 = 0;
  let 玩家在车道 = false;
  let 玩家被撞到 = Number.NEGATIVE_INFINITY;
  const 街面计数 = { 鸣笛: 0, 下车: 0, 上车: 0, 被拽司机: 0 };
  const 服务端街面 = { 等级: 0, 阶段: '', 时刻: Number.NEGATIVE_INFINITY };
  const 零速度 = () => 0;

  function syncInst(inst, n, hideEmpty) {
    inst.visible = n > 0 || !hideEmpty;
    if (n === 0) {
      if (!hideEmpty) {
        inst.setMatrixAt(0, zero);
        inst.count = 1;
        flagRange(inst.instanceMatrix, 1);
      } else {
        inst.count = 0;
      }
      return;
    }
    inst.count = n;
    flagRange(inst.instanceMatrix, n);
  }
  const 司机群 = new 行人群(Math.max(1, 街面叙事参数.司机上限), { farDistance: 140 });
  group.add(...司机群.meshes);
  const 司机们 = [];

  function 建司机(车, 位置, 朝向) {
    const 骨架 = new 行人骨架({ seed: (车.slot ?? 0) * 1.7 + 0.31, female: false, scale: 1, girth: 1, hair: 0.2, armSwing: 1, stride: 1 });
    骨架.reset(位置.x, 位置.z, 朝向, 零速度, null);
    return { 车, 骨架, x: 位置.x, z: 位置.z, 朝向, 阶段: '走向', 计时: 0, 目标: { ...位置 }, 车位: { ...位置 }, 座位: { x: 位置.x, z: 位置.z } };
  }

  function 移除司机(序号) {
    司机们.splice(序号, 1);
  }

  function 播放司机音效(种类, 点) {
    const 音频 = globalThis.__game?.audioSystem;
    if (!音频 || typeof 音频.单次 !== 'function') return;
    try { 音频.单次(种类, { x: 点.x, y: 1, z: 点.z }, { intensity: 0.8 }); } catch (错误) { 记录静默异常('交通', '司机上下车音效失败', 错误, { 频控: 120 }); }
  }

  function 司机下车(车) {
    if (!车 || !车.edge || 车.已下车 || 司机们.length >= 街面叙事参数.司机上限) return false;
    const 车门 = 门外位置(车);
    const 目标 = 理论站位({ x: player.x, z: player.z }, 车门);
    const 座位 = 驾驶座位置(车);
    const 司机 = 建司机(车, 座位, 车.yaw);
    司机.阶段 = '下车';
    司机.计时 = 0;
    司机.目标 = 目标;
    司机.车位 = 车门;
    司机.座位 = 座位;
    司机们.push(司机);
    车.已下车 = true;
    车.拦路秒 = 0;
    街面计数.下车 += 1;
    if (typeof window !== 'undefined' && typeof window.dispatchEvent === 'function') {
      window.dispatchEvent(new CustomEvent('leonida:street-driver-exit', { detail: { 车: 车.slot ?? -1, x: 车门.x, z: 车门.z, 朝向: 车.yaw, 拽: false } }));
    }
    播放司机音效('exitVehicle', 车门);
    日志实例().信息('交通', '司机下车', { 车: 车.slot, 到玩家米: Number(Math.hypot(player.x - 车门.x, player.z - 车门.z).toFixed(2)), 人数: 司机们.length });
    return true;
  }

  function 驾驶座位置(车) {
    return 街车驾驶座位置(车);
  }

  function 门外侧距(车) {
    return Math.max(1.45, (车.halfWidth ?? 0.86) + 0.55);
  }

  function 门外位置(车) {
    const 侧距 = 门外侧距(车);
    return { x: 车.x + Math.cos(车.yaw) * 侧距, z: 车.z - Math.sin(车.yaw) * 侧距 };
  }

  function 街车锚点(车) {
    const 座 = 驾驶座(车);
    return {
      ...概念车锚点,
      门外: { 侧移米: 门外侧距(车), 前后米: 0 },
      座位: { ...概念车锚点.座位, 侧移米: 座.x, 前后米: 座.z, 骨盆高米: 座.pelvisY, 坐垫高米: 座.pelvisY - 0.1 }
    };
  }

  function 街车路径点(车, 进度) {
    const 前 = Math.sin(车.yaw), 右 = Math.cos(车.yaw);
    return { x: 车.x + 右 * 进度.侧移米 + 前 * 进度.前后米, z: 车.z - 前 * 进度.侧移米 + 右 * 进度.前后米 };
  }

  function 开始上车(司机) {
    司机.阶段 = '上车';
    司机.计时 = 0;
    司机.座位 = 驾驶座位置(司机.车);
    司机.朝向 = 司机.车.yaw;
  }

  function 推进司机们(dt) {
    清理过期司机姿态();
    if (司机们.length === 0) return;
    司机群.begin();
    for (let 序 = 司机们.length - 1; 序 >= 0; 序 -= 1) {
      const 司机 = 司机们[序];
      司机.计时 += dt;
      if (司机.阶段 === '理论') {
        if (player.active) 司机.朝向 = Math.atan2(player.x - 司机.x, player.z - 司机.z);
        if (司机.计时 >= 街面叙事参数.理论秒) { 司机.阶段 = '回车'; 司机.计时 = 0; }
      } else if (司机.阶段 === '下车') {
        const 相位 = Math.min(1, 司机.计时 / 驾驶上车秒);
        const 进度 = 上下车进度('下车', 司机.计时 * 1000, { 锚点: 街车锚点(司机.车), 站立髋高米: 行人站姿骨盆高 });
        const 点 = 街车路径点(司机.车, 进度);
        司机.x = 点.x;
        司机.z = 点.z;
        const 目标朝向 = Math.atan2(司机.目标.x - 司机.车位.x, 司机.目标.z - 司机.车位.z);
        司机.朝向 = 角度趋近(司机.车.yaw, 目标朝向, 进度.总进度);
        司机.骨架.摆姿('exitVehicle', 相位, { x: 司机.x, z: 司机.z, 朝向: 司机.朝向 }, 进度.高度米 + 行人站姿骨盆高);
        if (相位 >= 1) {
          司机.阶段 = '走向';
          司机.计时 = 0;
          司机.x = 司机.车位.x;
          司机.z = 司机.车位.z;
          司机.朝向 = 目标朝向;
        }
        司机群.add(司机.骨架, 0);
        continue;
      } else if (司机.阶段 === '上车') {
        const 相位 = Math.min(1, 司机.计时 / 驾驶上车秒);
        const 进度 = 上下车进度('上车', 司机.计时 * 1000, { 锚点: 街车锚点(司机.车), 站立髋高米: 行人站姿骨盆高 });
        const 点 = 街车路径点(司机.车, 进度);
        司机.x = 点.x;
        司机.z = 点.z;
        司机.朝向 = 司机.车.yaw;
        司机.骨架.摆姿('enterVehicle', 相位, { x: 司机.x, z: 司机.z, 朝向: 司机.朝向 }, 进度.高度米 + 行人站姿骨盆高);
        if (相位 >= 1) {
          司机.车.已下车 = false;
          街面计数.上车 += 1;
          司机.阶段 = '在座';
          司机.计时 = 0;
          司机.x = 司机.座位.x;
          司机.z = 司机.座位.z;
          司机.骨架.摆姿('vehicleDrive', 0, { x: 司机.x, z: 司机.z, 朝向: 司机.朝向 }, 驾驶座(司机.车).pelvisY);
          司机群.add(司机.骨架, 0);
          continue;
        }
        司机群.add(司机.骨架, 0);
        continue;
      } else if (司机.阶段 === '在座') {
        if (!司机.车.edge) { 移除司机(序); continue; }
        const 座位 = 驾驶座位置(司机.车);
        司机.x = 座位.x;
        司机.z = 座位.z;
        司机.座位 = 座位;
        司机.朝向 = 司机.车.yaw;
        司机.骨架.摆姿('vehicleDrive', (司机.计时 % 2) / 2, { x: 司机.x, z: 司机.z, 朝向: 司机.朝向 }, 驾驶座(司机.车).pelvisY);
        司机群.add(司机.骨架, 0);
        continue;
      } else {
        const 目标 = 司机.阶段 === '回车' ? 司机.车位 : 司机.目标;
        const 步进 = 推进行走({ x: 司机.x, z: 司机.z }, 目标, dt);
        司机.x = 步进.x;
        司机.z = 步进.z;
        司机.朝向 = 步进.朝向;
        if (步进.到达) {
          if (司机.阶段 === '走向') { 司机.阶段 = '理论'; 司机.计时 = 0; }
          else if (司机.阶段 === '回车') {
            if (!司机.车.edge) { 移除司机(序); continue; }
            开始上车(司机);
          } else { 移除司机(序); continue; }
        }
      }
      司机.骨架.update(dt, 司机.x, 司机.z, 司机.朝向, 零速度, null, 0, true);
      司机群.add(司机.骨架, 0);
    }
    司机群.end();
  }

  const 车道采样点 = { x: 0, z: 0, dx: 0, dz: 0 };
  const 车道视图 = { 中心x: 0, 中心z: 0, 方向x: 0, 方向z: 0, 半宽米: 0, 半长米: 0 };
  const 路权目标 = { x: 0, z: 0, 速度米每秒: 0 };
  const 路权输入 = { 目标: 路权目标, 车道: 车道视图, 持续秒: 0, 挑衅: false };
  function 车道路权(车, dt) {
    if (!player.active || !车.edge) {
      车.路权秒 = 0;
      车.路权等级 = 0;
      return null;
    }
    lanePoint(车.edge, 车.lane, 车.s, 车道采样点);
    const 车道 = 车道视图;
    车道.中心x = 车道采样点.x;
    车道.中心z = 车道采样点.z;
    车道.方向x = 车道采样点.dx;
    车道.方向z = 车道采样点.dz;
    车道.半宽米 = 街面叙事参数.路权.车道半宽米;
    车道.半长米 = 车.edge.len;
    const 投影 = 车道投影(车道, player.x, player.z);
    if (投影.在内) 玩家在车道 = true;
    const 横向偏移 = Math.abs(车.dl + 车.pRight);
    const 走廊 = 横向偏移 <= 街面叙事参数.路权.车道半宽米 + 街面叙事参数.路权.走廊余量米;
    const 阻挡 = 投影.在内 && 走廊 && 车.pAhead > 0 && 车.pAhead <= 街面行人警戒参数.留意前方米;
    车.路权秒 = 推进路权秒(车.路权秒, 阻挡, dt);
    路权目标.x = player.x;
    路权目标.z = player.z;
    路权目标.速度米每秒 = Math.hypot(player.vx, player.vz);
    路权输入.目标 = 路权目标;
    路权输入.车道 = 车道;
    路权输入.持续秒 = 车.路权秒;
    路权输入.挑衅 = 挑衅成立();
    const 结论 = 路权评估(路权输入);
    车.路权等级 = 结论.等级;
    return 结论;
  }

  function 服务端挑衅有效() {
    return clock - 服务端挑衅.时刻 <= 挑衅参数.行人.记恨保持秒;
  }

  function 发送挑衅(动作) {
    if (!是挑衅动作(动作)) return false;
    const 上次 = 挑衅冷却.get(动作) ?? Number.NEGATIVE_INFINITY;
    if (clock - 上次 < 挑衅参数.动作[动作].冷却秒) return false;
    const 世界 = globalThis.__leonidaWorld;
    if (!世界 || typeof 世界.发送 !== 'function') return false;
    挑衅冷却.set(动作, clock);
    try {
      世界.发送('street:provoke', { 动作, 发生于: Date.now() });
    } catch {
      return false;
    }
    if (动作 === '嘴炮' || 动作 === '竖中指') 世界飘字(取文本(动作提示键(动作)), { 时长毫秒: 1400 });
    return true;
  }

  function 在载具中() {
    if (!player.active) return false;
    const 模式 = globalThis.__game?.controllerManager?.activeMode;
    return typeof 模式 === 'string' && 模式 !== 'person';
  }

  function 鸣笛音(强度) {
    const 音频 = globalThis.__game?.audioSystem;
    if (!音频 || typeof 音频.honk !== 'function') return;
    try { 音频.honk(controllerEntity(), { 强度 }); } catch (错误) { 记录静默异常('交通', '鸣笛失败', 错误, { 频控: 120 }); }
  }

  function controllerEntity() {
    const 管理器 = globalThis.__game?.controllerManager;
    if (管理器 && typeof 管理器.getActiveEntity === 'function') return 管理器.getActiveEntity();
    return { id: 'local', x: player.x, y: 0.7, z: player.z, heading: player.heading ?? 0 };
  }

  function 鸣笛按下() {
    if (鸣笛按住.按住) return;
    鸣笛按住.按住 = true;
    鸣笛按住.起 = 毫秒();
    鸣笛按住.已升格 = false;
    if (在载具中()) 鸣笛音(0.7);
  }

  function 鸣笛松开() {
    if (!鸣笛按住.按住) return;
    鸣笛按住.按住 = false;
    const 按住秒 = (毫秒() - 鸣笛按住.起) / 1000;
    if (鸣笛按住.已升格) return;
    if (在载具中()) 发送挑衅('鸣笛短');
    else if (按住秒 < 挑衅参数.长按秒) 发送挑衅('嘴炮');
    else 发送挑衅('竖中指');
  }

  function 推进鸣笛按住() {
    if (!鸣笛按住.按住 || 鸣笛按住.已升格) return;
    if ((毫秒() - 鸣笛按住.起) / 1000 < 挑衅参数.长按秒) return;
    鸣笛按住.已升格 = true;
    if (在载具中()) {
      鸣笛音(1);
      发送挑衅('鸣笛长');
      return;
    }
    发送挑衅('竖中指');
  }

  function 安装挑衅输入() {
    if (typeof globalThis === 'object') globalThis.__leonida挑衅 = 发送挑衅;
    if (typeof window === 'undefined' || typeof window.addEventListener !== 'function') return;
    window.addEventListener('keydown', (事件) => {
      if (事件.repeat || 事件.ctrlKey || 事件.metaKey || 事件.altKey) return;
      if (是否在输入框打字(事件)) return;
      const 动作 = 意图.命中动作(事件);
      if (动作 === '喇叭') {
        鸣笛按下();
        事件.preventDefault();
      }
    });
    window.addEventListener('keyup', (事件) => {
      if (意图.命中动作(事件) !== '喇叭') return;
      鸣笛松开();
    });
    window.addEventListener('blur', () => { 鸣笛按住.按住 = false; });
  }

  function 挑衅成立() {
    if (服务端挑衅有效() && 挑衅分值(服务端挑衅.动作) >= 2) return true;
    if (clock < 玩家挑衅到) return true;
    return false;
  }

  function 放弃绕行(车) {
    if (车.路权绕行) {
      车.evade = 0;
      车.evadeSide = 0;
    }
    车.路权绕行 = false;
    return false;
  }

  function 车道绕行(车, 路权) {
    if (路权 === null || 路权.等级 < 2) return 放弃绕行(车);
    if (车.speed <= 0.8 || 车.pAhead <= 0 || 车.pAhead > 街面叙事参数.路权.绕行决策米) return 放弃绕行(车);
    const 玩家横向 = 车.dl + 车.pRight;
    if (Math.abs(玩家横向) > 街面叙事参数.路权.车道半宽米 + 街面叙事参数.路权.走廊余量米) return 放弃绕行(车);
    const 需要 = player.halfW + 车.halfWidth + AVOID_MARGIN;
    const 时距 = Math.max(0.5, 车.pAhead / Math.max(车.speed, 1));
    const 基 = 车.edge.lanes[车.lane];
    const 可用 = 绕行可用;
    可用.length = 0;
    for (let 邻 = -1; 邻 <= 1; 邻 += 2) {
      const 序 = 车.lane + 邻;
      if (序 < 0 || 序 >= 车.edge.lanes.length) continue;
      const 车道偏移 = 车.edge.lanes[序];
      if (基 * 车道偏移 < 0) continue;
      const 目标 = 车道偏移 - 基;
      if (!clearTo(车, 目标, 时距)) continue;
      可用.push(目标);
    }
    绕行输入.玩家横向米 = 玩家横向;
    绕行输入.需要横向米 = 需要;
    绕行输入.当前偏移米 = 车.dl;
    绕行输入.可用偏移米 = 可用;
    绕行输入.最大偏移米 = 街面叙事参数.路权.绕行最大偏移米;
    const 决策 = 绕行决策(绕行输入);
    if (!决策.绕行) return 放弃绕行(车);
    车.evade = 决策.目标偏移米;
    车.evadeSide = Math.sign(决策.目标偏移米 - 车.dl) || 1;
    车.路权绕行 = true;
    车.panicAcc = -AVOID_BRAKE;
    return true;
  }

  function 街面状态() {
    let 减速车 = 0, 排队车 = 0, 绕行车 = 0, 最近车距 = Infinity;
    for (const v of vehicles) {
      if (!v.edge) continue;
      if (v.路权等级 >= 1) 减速车 += 1;
      if (v.路权等级 >= 2 && !v.路权绕行) 排队车 += 1;
      if (v.路权绕行) 绕行车 += 1;
      const 距 = Math.hypot(v.x - player.x, v.z - player.z);
      if (v.pAhead > 0 && v.pAhead <= 街面行人警戒参数.留意前方米 && 距 < 最近车距) 最近车距 = 距;
    }
    return {
      等级: 玩家路权等级,
      阶段: 路权阶段名(玩家路权等级),
      持续秒: Number(玩家路权秒.toFixed(2)),
      在车道: 玩家在车道,
      服务端等级: 服务端确认等级(),
      服务端阶段: 服务端街面.阶段,
      司机数: 司机们.length,
      被拽司机: 司机姿态数(),
      被拽次数: 街面计数.被拽司机,
      下车次数: 街面计数.下车,
      上车次数: 街面计数.上车,
      鸣笛次数: 街面计数.鸣笛,
      挑衅次数: 服务端挑衅.次数,
      挑衅动作: 服务端挑衅.动作,
      挑衅分档: 服务端挑衅.分档,
      挑衅有效: 服务端挑衅有效(),
      减速车,
      排队车,
      绕行车,
      最近车距: Number.isFinite(最近车距) ? Number(最近车距.toFixed(2)) : null
    };
  }

  function 上报街面观察(等级, 持续秒) {
    if (等级 < 2) return;
    if (clock - 上次观察上报 < 街面叙事参数.路权.观察上报间隔秒) return;
    const 世界 = globalThis.__leonidaWorld;
    if (!世界 || typeof 世界.发送 !== 'function') return;
    上次观察上报 = clock;
    观察序号 = Math.min(1e9, 观察序号 + 1);
    try {
      世界.发送('street:observe', 街面观察载荷({
        观察id: `街面-${观察序号}`,
        等级,
        持续秒,
        位置: { x: player.x, z: player.z },
        发生于: clock * 1000
      }));
    } catch (错误) { 记录静默异常('交通', '街面观察上报失败', 错误, { 频控: 20 }); }
  }

  function 推进玩家路权(dt) {
    const 挑衅 = 挑衅成立();
    const 碰撞 = clock - 玩家被撞到 <= 街面叙事参数.路权.挑衅持续秒;
    玩家路权秒 = 推进占道秒(玩家路权秒, 玩家在车道, Math.hypot(player.vx, player.vz), dt);
    玩家路权等级 = 路权等级判定(玩家在车道, 玩家路权秒, 挑衅, 碰撞);
  }

  function 服务端确认等级() {
    if (clock - 服务端街面.时刻 > 街面叙事参数.路权.观察上报有效期秒 * 2) return 0;
    return 服务端街面.等级;
  }

  function 处理街面路权事件(event) {
    const 消息 = event?.detail;
    if (!消息 || 消息.type !== 'street:right-of-way') return;
    const 载荷 = 消息.payload ?? {};
    const 自称 = globalThis.__leonidaWorld?.快照?.self?.id;
    if (typeof 自称 === 'string' && 自称.length > 0 && 消息.actorId && 消息.actorId !== 自称) return;
    const 等级 = Math.max(0, Math.min(4, Math.floor(Number(载荷.等级) || 0)));
    服务端街面.等级 = 等级;
    服务端街面.阶段 = typeof 载荷.阶段 === 'string' && 载荷.阶段 ? 载荷.阶段 : 路权阶段名(等级);
    服务端街面.时刻 = clock;
  }

  function 有效警戒级别(车, 警戒) {
    if (警戒.级别 === '刹不住') return '刹不住';
    if (警戒.级别 === '刹停') return '刹停';
    return 车.路权等级 >= 2 ? '刹停' : 警戒.级别;
  }

  function 看拦路(车, 警戒, dt) {
    const 拦 = 警戒.级别 !== '无' && 警戒.走廊内 && player.active && 车.pAhead > 0 && 车.pAhead < 街面叙事参数.最远理论距离米;
    const 停在你后面 = 车.路权等级 >= 2 && !车.路权绕行 && player.active
      && 车.pAhead > 0 && 车.pAhead < 街面叙事参数.最远理论距离米 && 车.speed <= 街面叙事参数.停车速度阈值;
    车.拦路秒 = 推进拦路秒(车.拦路秒 ?? 0, 拦 || 停在你后面, dt);
    if (玩家路权等级 < 3 && 服务端确认等级() < 3) return;
    if (!应下车({
      拦路秒: Math.max(车.拦路秒, 玩家路权秒),
      车速: 车.speed,
      警戒级别: 停在你后面 ? '刹停' : 有效警戒级别(车, 警戒),
      玩家前方米: 车.pAhead,
      已下车: 车.已下车 === true,
      距上次下车秒: clock - (车.上次下车 ?? Number.NEGATIVE_INFINITY),
      在场司机数: 司机们.length
    })) return;
    车.上次下车 = clock;
    司机下车(车);
  }

  function 取可接管车辆(点) {
    if (!点 || !Number.isFinite(点.x) || !Number.isFinite(点.z)) return [];
    const 结果 = [];
    for (const v of vehicles) {
      if (!v.edge) continue;
      const 有司机 = !v.已下车;
      const 行驶中 = v.speed > 街面叙事参数.可接管最慢速度;
      if (行驶中 && !有司机) continue;
      const 距离 = Math.hypot(v.x - 点.x, v.z - 点.z);
      if (距离 > 街面叙事参数.接管扫描半径米) continue;
      结果.push({ id: `traffic:${v.slot}`, x: v.x, z: v.z, 有司机, 行驶中, 朝向: v.yaw + (v.yawOffset || 0), 型号: v.bodyType || 'sedan', 槽: v.slot, 距离 });
    }
    结果.sort((甲, 乙) => 甲.距离 - 乙.距离);
    return 结果.slice(0, 4);
  }

  function 处理接管事件(event) {
    const 消息 = event?.detail;
    if (!消息 || 消息.type !== 'traffic:takeover') return;
    const 槽 = Number(消息.payload?.槽);
    if (!Number.isInteger(槽)) return;
    const v = vehicles.find(项 => 项.slot === 槽);
    if (!v || !v.edge) return;
    清预约(v);
    移除街车(v, false);
    日志实例().信息('交通', '街面车被接管', { 槽, 载具: 消息.payload?.vehicleId, 拽: 消息.payload?.拽 === true });
  }

  function 处理司机姿态(event) {
    const 请求 = 拽司机姿态请求(event?.detail, { 车辆表: vehicles, 玩家: { x: player.x, z: player.z } });
    if (!请求) return null;
    const 条目 = 登记司机姿态(请求);
    if (!条目) return null;
    街面计数.被拽司机 += 1;
    移除已登记抢车街车(请求);
    日志实例().信息('交通', '司机被拽出姿态', { 目标: 请求.目标id, 起点米: Number(Math.hypot(请求.起点.x - 请求.落点.x, 请求.起点.z - 请求.落点.z).toFixed(2)), 姿态条目: 司机姿态数() });
    return 条目;
  }
  const 待移除抢车槽 = new Set();
  function 隐藏街车(v) {
    if (!v || !v.edge) return;
    v.抢车隐藏 = true;
    v.抢车隐藏到 = clock + 8;
  }
  function 移除已登记抢车街车(请求) {
    if (待移除抢车槽.size === 0 || !请求) return;
    for (const 槽 of [...待移除抢车槽]) {
      const 车 = vehicles.find(项 => 项.slot === 槽);
      if (!车 || !车.edge) { 待移除抢车槽.delete(槽); continue; }
      const 起点 = 请求.起点;
      if (起点 && Math.hypot(车.x - 起点.x, 车.z - 起点.z) > 街面叙事参数.接管扫描半径米 * 2) continue;
      移除街车(车, false);
      待移除抢车槽.delete(槽);
    }
  }
  function 处理抢车QTE事件(event) {
    const 消息 = event?.detail;
    if (!消息 || 消息.type !== 'traffic:qte') return;
    const 阶段 = 消息.payload?.阶段;
    if (阶段 !== '开始' && 阶段 !== '失败' && 阶段 !== '成功') return;
    const 槽 = Number(消息.payload?.槽);
    if (!Number.isInteger(槽)) return;
    const v = vehicles.find(项 => 项.slot === 槽);
    if (!v || !v.edge) return;
    if (阶段 === '开始') {
      隐藏街车(v);
      日志实例().信息('交通', '街面车抢车QTE开始', { 槽 });
      return;
    }
    if (阶段 === '成功') {
      待移除抢车槽.add(槽);
      日志实例().信息('交通', '街面车抢车QTE成功', { 槽 });
      return;
    }
    待移除抢车槽.delete(槽);
    移除街车(v, false);
    日志实例().信息('交通', '街面车抢车QTE结束', { 槽, 阶段, 原因: 消息.payload?.失败原因 ?? '' });
  }
  if (typeof window !== 'undefined' && typeof window.addEventListener === 'function') window.addEventListener('leonida:world-event', 处理接管事件);
  if (typeof window !== 'undefined' && typeof window.addEventListener === 'function') window.addEventListener('leonida:npc-action', 处理司机姿态);
  function 处理挑衅事件(event) {
    const 消息 = event?.detail;
    if (!消息 || 消息.type !== 'street:provoked') return;
    const 载荷 = 消息.payload ?? {};
    const 动作 = 载荷.动作;
    if (!是挑衅动作(动作)) return;
    const x = Number(载荷.x), z = Number(载荷.z);
    if (!Number.isFinite(x) || !Number.isFinite(z)) return;
    const 自称 = globalThis.__leonidaWorld?.快照?.self?.id;
    const 本人 = typeof 自称 !== 'string' || 自称.length === 0 || 消息.actorId === 自称;
    服务端挑衅.动作 = 动作;
    服务端挑衅.分档 = typeof 载荷.分档 === 'string' ? 载荷.分档 : '';
    服务端挑衅.分数 = 挑衅分值(动作);
    服务端挑衅.时刻 = clock;
    服务端挑衅.x = x;
    服务端挑衅.z = z;
    if (本人) {
      服务端挑衅.次数 += 1;
      玩家挑衅到 = clock + 街面叙事参数.路权.挑衅持续秒;
    }
  }
  if (typeof window !== 'undefined' && typeof window.addEventListener === 'function') window.addEventListener('leonida:world-event', 处理抢车QTE事件);
  if (typeof window !== 'undefined' && typeof window.addEventListener === 'function') window.addEventListener('leonida:world-event', 处理挑衅事件);
  if (typeof window !== 'undefined' && typeof window.addEventListener === 'function') window.addEventListener('leonida:world-event', 处理街面路权事件);
  安装挑衅输入();

  group.add(carShadowInst, busShadowInst);

  const HEADLIGHT_POOL_SIZE = 96;
  const POLICE_LIGHT_POOL_SIZE = 6;
  const MAX_LIGHT_DIST = 115;
  const MAX_LIGHT_DIST_SQ = MAX_LIGHT_DIST * MAX_LIGHT_DIST;

  const trafficLightsGroup = new THREE.Group();
  trafficLightsGroup.name = 'TrafficClusteredLights';
  group.add(trafficLightsGroup);

  const headlightPool = 创建车灯光池(trafficLightsGroup, HEADLIGHT_POOL_SIZE);

  const policeLightPool = [];
  for (let i = 0; i < POLICE_LIGHT_POOL_SIZE; i++) {
    const pt = new THREE.PointLight(0xff1828, 0, 12.0, 1.25);
    pt.position.set(0, -1000, 0);
    trafficLightsGroup.add(pt);
    policeLightPool.push(pt);
  }

  const carInstances = [...bodyMeshes, carWheelLeftInst, carWheelRightInst, ...policeLightbarMeshes, carShadowInst];
  const busInstances = [busBodyInst, busHeaderInst, busWheelLeftInst, busWheelRightInst, busShadowInst];
  for (const inst of [...carInstances, ...busInstances, sparkInst]) {
    inst.frustumCulled = false;
    for (let i = 0; i < inst.count; i++) inst.setMatrixAt(i, zero);
  }

  scene.add(group);

  let clock = 0;
  let avePhase = 'green';
  let stPhase = 'red';
  let aveWalk = true;
  let stWalk = false;
  const phaseOf = (e) => (e.axisIndex === 0 ? avePhase : stPhase);
  let focusX = 0;
  let focusZ = 140;

  const pool = [];
  let poolUsed = 0;
  const filled = [];
  function occupy(list, v, s) {
    let o = pool[poolUsed++];
    if (!o) pool.push((o = { v: null, s: 0 }));
    o.v = v;
    o.s = s;
    if (!list.length) filled.push(list);
    list.push(o);
    for (let k = list.length - 1; k > 0 && list[k - 1].s > s; k--) {
      list[k] = list[k - 1];
      list[k - 1] = o;
    }
  }

  function straddle(v) {
    if (v.conn) return 0;
    if (v.dl > 0.5 && v.lane + 1 < v.edge.lanes.length) return 1;
    if (v.dl < -0.5 && v.lane > 0) return -1;
    return 0;
  }

  const touchedNodes = [];
  const touchedEdges = [];
  const touchNode = (n) => {
    if (!n.touched) {
      n.touched = true;
      touchedNodes.push(n);
    }
    return n;
  };
  const touchEdge = (e) => {
    if (!e.touched) {
      e.touched = true;
      touchedEdges.push(e);
    }
    return e;
  };
  function claim(v) {
    if (!v.move) return;
    if (v.claimed) return;
    v.claimed = true;
    const e = v.edge;
    const f = v.move.to;
    touchNode(e.to).box[e.axisIndex]++;
    if (!v.conn || v.cs < v.half + 2.5) e.to.crossing[e.inSide]++; 
    if (v.move.turn !== 'L') touchEdge(e).through++;
    if (!v.yielding) cross(v);
    occupy(f.occ[v.out], v, v.conn ? v.cs - v.conn.len : v.s - e.len - connector(e, v.lane, f, v.out).len);
  }

  function cross(v) {
    if (!v.move) return;
    const e = v.edge;
    if (v.move.turn === 'L') touchEdge(e).lefts++;
    touchNode(e.to).crossing[v.move.to.outSide]++;
    v.yielding = false;
  }

  function buildOccupancy() {
    for (const list of filled) list.length = 0;
    filled.length = 0;
    poolUsed = 0;
    for (const n of touchedNodes) {
      n.box.fill(0);
      n.crossing.fill(0);
      n.touched = false;
    }
    touchedNodes.length = 0;
    for (const e of touchedEdges) {
      e.through = e.lefts = 0;
      e.touched = false;
    }
    touchedEdges.length = 0;
    for (const v of vehicles) v.claimed = false;
    for (const v of vehicles) {
      const e = v.edge;
      if (!e || v.抢车隐藏) continue;
      if (!v.conn) {
        occupy(e.occ[v.lane], v, v.s);
        const side = straddle(v);
        if (side) occupy(e.occ[v.lane + side], v, v.s);
        if (v.commit === e.to) claim(v);
        if (v.s < v.half) touchNode(e.from).crossing[e.outSide]++; 
      } else {
        claim(v);
        occupy(e.occ[v.lane], v, e.len + v.cs); 
      }
    }
  }

  const frustum = new THREE.Frustum();
  const viewProjection = new THREE.Matrix4();
  let hasView = false;
  let camX = 0;
  let camY = 10;
  let camZ = 140;
  let camFwdX = 0;
  let camFwdZ = 1;
  function updateView(camera) {
    hasView = !!camera;
    if (!camera) return;
    camera.updateMatrixWorld();
    camX = camera.position.x;
    camY = camera.position.y;
    camZ = camera.position.z;
    const me = camera.matrixWorld.elements;
    camFwdX = -me[8];
    camFwdZ = -me[10];
    viewProjection.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
    frustum.setFromProjectionMatrix(viewProjection);
  }
  function visible(x, z, r) {
    if (!hasView) return false;
    for (let k = 0; k < 4; k++) {
      const { normal, constant } = frustum.planes[k];
      if (normal.x * x + normal.y + normal.z * z + constant < -r) return false;
    }
    return true;
  }

  function nearView(x, z, radius, distance) {
    return hasView && Math.hypot(x - camX, camY, z - camZ) < distance && visible(x, z, radius);
  }

  let nearX = Infinity;
  let nearZ = Infinity;
  function refreshNear() {
    if (Math.hypot(focusX - nearX, focusZ - nearZ) < 40) return;
    nearX = focusX;
    nearZ = focusZ;
    nearEdges.length = 0;
    nearSignals.length = 0;
    for (const e of edges) {
      const s = clamp((focusX - e.sx) * e.dx + (focusZ - e.sz) * e.dz, 0, e.len);
      const dx = e.sx + e.dx * s - focusX, dz = e.sz + e.dz * s - focusZ;
      if (dx * dx + dz * dz < NEAR_RADIUS * NEAR_RADIUS) nearEdges.push(e);
    }
    for (const n of nodes) {
      const dx = n.x - focusX, dz = n.z - focusZ;
      if (n.signal && dx * dx + dz * dz < NEAR_RADIUS * NEAR_RADIUS) nearSignals.push(n);
    }
  }

  function relateToPlayer(v) {
    v.pAhead = Infinity;
    if (!player.active) return;
    const dx = player.x - v.x;
    const dz = player.z - v.z;
    if (Math.abs(dx) > LOOKAHEAD + 10 || Math.abs(dz) > LOOKAHEAD + 10) return;
    const fx = Math.sin(v.yaw);
    const fz = Math.cos(v.yaw);
    v.pAhead = dx * fx + dz * fz;
    v.pRight = dz * fx - dx * fz;
    v.pSpeed = Math.max(0, player.vx * fx + player.vz * fz);
  }

  function fallenGap(v) {
    const list = pedestrianSystem.fallen;
    let gap = Infinity;
    if (!list.length) return gap;
    const fx = Math.sin(v.yaw), fz = Math.cos(v.yaw);
    for (let i = 0; i < list.length; i++) {
      const dx = list[i].x - v.x, dz = list[i].z - v.z;
      const ahead = dx * fx + dz * fz;
      if (ahead < 0 || ahead > LOOKAHEAD) continue;
      if (Math.abs(dz * fx - dx * fz) > v.halfWidth + 1.1) continue;
      gap = Math.min(gap, ahead - v.half - 1.1);
    }
    return gap;
  }

  function playerGap(v, off) {
    if (v.pAhead < 0 || v.pAhead > LOOKAHEAD) return Infinity;
    if (Math.abs(v.pRight - off) > v.halfWidth + player.halfW + 0.4) return Infinity;
    return v.pAhead - v.half - player.halfL;
  }

  function nearestLane(m, lane) {
    let best = -1;
    for (let i = 0; i < m.out.length; i++) {
      if (m.out[i] >= 0 && (best < 0 || Math.abs(i - lane) < Math.abs(best - lane))) best = i;
    }
    return best;
  }

  function ahead(list, s, v) {
    for (const o of list) if (o.s > s && o.v !== v) return o;
    return null;
  }

  function leadOf(list) {
    for (let k = list.length - 1; k >= 0; k--) if (!list[k].v.conn || list[k].s < 0) return list[k];
    return null;
  }

  const freeAcc = (v) => 自由加速度(v.speed, v.v0 * 环境系数, v.driver.a);
  function brake(v, gap, speed, s0 = v.driver.s0, T = v.driver.T) {
    return 跟车交互加速度(v.speed, speed, gap, v.driver.a, v.driver.b, T, s0);
  }
  const stopAt = (v, d, s0 = 1) => brake(v, d, 0, s0, 0);

  function follow(v, list, s) {
    const o = ahead(list, s, v);
    if (!o) return 0;
    const gap = o.s - o.v.half - s - v.half;
    if (gap > LOOKAHEAD) return 0;
    if (gap < v.gap) {
      v.gap = gap;
      v.leaderSpeed = o.v.speed;
    }
    return brake(v, gap, o.v.speed);
  }

  const canStopBefore = (v, d) => freeAcc(v) + stopAt(v, d) > -v.driver.b;

  function 黄灯剩余(e) {
    return 黄灯剩余秒(e.axisIndex, clock);
  }

  function signalAhead(v, f, d) {
    if (v.isPolice || !f.to.signal || d > LOOKAHEAD) return 0;
    const phase = phaseOf(f);
    if (phase === 'green') return 0;
    if (phase === 'amber' && 黄灯决策(v.speed, d, 黄灯剩余(f), v.driver.bMax) !== '急停') return 0;
    return stopAt(v, d);
  }

  const weights = [];
  const 转向名 = (turn) => (turn === 'L' ? '左转' : turn === 'R' ? '右转' : '直行');
  function chooseMove(v, fromLane) {
    const e = v.edge;
    const 预约 = v.预约 && v.预约.阶段 === '前往' ? v.预约 : null;
    if (预约 && Array.isArray(预约.路线) && 预约.路线.length) {
      const 沿路 = e.moves.find((m) => m.to === 预约.路线[0]);
      if (沿路 && 沿路.out[v.lane] >= 0) return 沿路;
      if (!沿路) 预约.路线 = null;
    }
    let total = 0;
    for (let k = 0; k < e.moves.length; k++) {
      const m = e.moves[k];
      let w = m.turn === 'S' ? (v.bus ? 8 : 3) : 1;
      if (预约) {
        const t = m.to;
        const ex = t.x0 + t.dx * t.len * 0.5;
        const ez = t.z0 + t.dz * t.len * 0.5;
        w *= 预约加权(v.x, v.z, ex, ez, 预约.目标.x, 预约.目标.z);
      }
      if (v.bus && m.turn !== 'S' && m.to.lanes.length < 2) w *= 0.05;
      if (!车道转向许可(e.lanes.length, m.to.lanes.length, 转向名(m.turn))) w *= 0.02;
      if (fromLane) {
        if (m.out[v.lane] < 0) w = 0;
      } else if (Math.abs(nearestLane(m, v.lane) - v.lane) * 22 > e.len - v.s) {
        w *= 0.02; 
      }
      weights[k] = w;
      total += w;
    }
    let r = Math.random() * total;
    let pick = null;
    for (let k = 0; k < e.moves.length; k++) {
      if (weights[k] <= 0) continue;
      pick = e.moves[k];
      r -= weights[k];
      if (r < 0) break;
    }
    if (!pick && fromLane) return chooseMove(v, false);
    return pick || e.moves[0] || null;
  }

  function canStop(o, a, impatient) {
    const sp = o.v.speed;
    if (sp < 0.5) return true;
    const d = a.len - o.s - o.v.half;
    return impatient ? canStopBefore(o.v, d) : d > (sp * sp) / 5 + sp + 3;
  }

  function yieldOncoming(o, impatient, v = null) {
    if (!o) return false;
    if (o.through > 0) return true;
    const red = o.to.signal && phaseOf(o) === 'red';
    for (const list of o.occ) {
      const lead = leadOf(list);
      if (!lead || (lead.v.edge === o && lead.v.move.turn === 'L')) continue;
      if (red && !lead.v.isPolice) continue;
      if (!canStop(lead, o, impatient)) return true;
      const u = lead.v;
      const j = u.edge === o ? u.move.out[u.lane] : -1;
      if (v && v.wait > 0 && u.wait > v.wait && j >= 0 && o.len - lead.s - u.half < 2 && room(u.move.to, j, u)) return true;
    }
    return false;
  }

  const corner = { x: 0, z: 0, dx: 0, dz: 1 };
  function yieldPoint(v, c, e) {
    let cs = 0;
    for (; cs < c.len; cs += 0.5) {
      curvePoint(c, cs + v.half, corner);
      const x = corner.x + corner.dz * v.halfWidth;
      const z = corner.z - corner.dx * v.halfWidth;
      if ((x - e.x0) * e.rx + (z - e.z0) * e.rz < 0.3) break;
    }
    return cs - 0.5;
  }

  function yieldToCrossTraffic(v, n) {
    for (const a of n.in) {
      if (n.signal ? a.axisIndex === v.edge.axisIndex : a.axisIndex !== 0) continue;
      for (const list of a.occ) {
        const lead = leadOf(list);
        if (lead && !canStop(lead, a, !n.signal && v.wait > 8)) return true;
      }
    }
    return false;
  }

  const timeTo = (v, dist) => dist / Math.max(v.speed, Math.sqrt((v.driver.a * dist) / 2), 0.1);

  function walkOn(side) {
    return side >= 2 ? stWalk : aveWalk;
  }

  function mayCross(p) {
    const n = p.node;
    if (!walkOn(p.side) || n.crossing[p.side] > 0) return false;
    const e = n.approach[p.side];
    if (!e) return true;
    for (const list of e.occ) {
      const lead = leadOf(list);
      if (lead && !canStop(lead, e, true)) return false;
    }
    return true;
  }

  function pedestrianOn(n, side, coord, t0, t1, onIt = false) {
    for (const p of n.walkers) {
      if (p.side !== side || (onIt && p.waiting)) continue;
      const toGo = (coord - p.coord) * p.dir; 
      const avoiding = clock < p.avoidUntil;
      const fast = Math.max(p.speed, p.v, avoiding ? p.avoidSpeed : 0);
      const slow = Math.max(0.1, avoiding ? Math.min(p.speed, p.v, p.avoidSpeed) : p.speed);
      if (p.waiting || ((toGo + 2.6) / slow > t0 && (toGo - 2.6) / fast < t1)) return true;
    }
    return false;
  }

  const pedsOut = (v, d) => d > 0 && pedestrianOn(v.edge.to, v.move.to.outSide, laneCoord(v.move.to, v.out), timeTo(v, d), timeTo(v, d + 3 + 2 * v.half), !v.yielding);

  const holdsOn = (v, peds) => peds || (v.move.turn === 'L' && yieldOncoming(v.edge.opposite, false));

  const precedence = (u, s) => s + u.half;

  function room(f, j, v) {
    let free = f.len - 1;
    for (const o of f.occ[j]) if (o.v !== v && o.s - o.v.half < f.len) free -= 2 * o.v.half + o.v.driver.s0;
    for (const a of f.from.in) {
      for (const list of a.occ) {
        const o = leadOf(list);
        if (!o || o.v.claimed || !o.v.move || o.v.move.to !== f || o.v.move.out[o.v.lane] !== j) continue;
        if (a === v.edge ? precedence(o.v, o.s) > precedence(v, v.s) : o.v.wait > v.wait) free -= 2 * o.v.half + o.v.driver.s0;
      }
    }
    return free >= Math.min(2 * v.half + 0.5, f.len - 1);
  }

  function alongside(f, j, v, vs, turn) {
    for (let k = Math.max(0, j - 1); k <= Math.min(f.lanes.length - 1, j + 1); k++) {
      for (const o of f.occ[k]) {
        const swing = turn && (v.bus || o.v.bus);
        if (o.v === v || (k !== j && !swing)) continue;
        let lo = o.s - vs; 
        let hi = lo;
        if (swing && o.v.edge === v.edge) {
          const atLine = (o.v.conn ? v.edge.len + o.v.cs : o.v.s) - v.s;
          lo = Math.min(lo, atLine);
          hi = Math.max(hi, atLine);
        }
        const closing = hi < 0 ? o.v.speed - v.speed : lo > 0 && k !== j ? v.speed - o.v.speed : 0;
        const w = o.v.half + v.half + 1 + 2 * Math.max(0, closing);
        if (lo < w && hi > -w) return true;
      }
    }
    return false;
  }

  function besideTail(v) {
    const e = v.edge;
    const k = v.lane + (v.move.turn === 'R' ? -1 : 1);
    const o = v.move.turn !== 'S' && k >= 0 && k < e.lanes.length ? leadOf(e.occ[k]) : null;
    return !!o && o.v.bus && o.v !== v && e.len - o.s - o.v.half < 2;
  }

  const merger = { v: null, s: 0 };
  function mergingAhead(v, f, j) {
    const e = v.edge;
    merger.v = null;
    for (let i = 0; i < e.lanes.length; i++) {
      const o = i === v.lane ? null : leadOf(e.occ[i]);
      if (!o || o.v === v || o.v.claimed || o.v.move.to !== f || precedence(o.v, o.s) <= precedence(v, v.s)) continue;
      if (o.v.bus && besideTail(o.v)) continue; 
      const oj = o.v.move.out[o.v.lane];
      if (oj < 0 || (oj !== j && !(Math.abs(oj - j) === 1 && v.move.turn !== 'S' && (v.bus || o.v.bus)))) continue;
      const s = o.s - e.len - connector(e, o.v.lane, f, oj).len;
      if (!merger.v || s < merger.s) {
        merger.v = o.v;
        merger.s = s;
      }
    }
    return merger.v ? merger : null;
  }

  function mayEnter(v, d) {
    if (!v.move) return false;
    const e = v.edge;
    const n = e.to;
    const phase = n.signal ? phaseOf(e) : 'green';
    const stoppable = canStopBefore(v, d) || (phase !== 'green' && v.speed * v.speed < 2 * v.driver.b * d);
    if (stoppable) v.commit = null; 
    if (v.commit === n) return true;
    if (v.move.out[v.lane] < 0) {
      if (d > 12) return false;
      v.move = chooseMove(v, true);
    }
    const m = v.move;
    if (!m) return false;
    const f = m.to;
    const j = m.out[v.lane];
    if (!(j >= 0 && j < f.lanes.length)) {
      if (!mayEnter.warned) {
        mayEnter.warned = true;
        console.warn('[traffic] lane leads nowhere', { lane: v.lane, lanes: e.lanes.length, out: m.out.slice(), moves: e.moves.length, x: Math.round(v.x), z: Math.round(v.z) });
      }
      return false;
    }
    if (!v.isPolice && (phase === 'red' || (phase === 'amber' && stoppable))) return false;
    if (boxBusy(n, e.axisIndex)) return false; 
    const lead = ahead(e.occ[v.lane], v.s, v);
    if (lead && lead.v.yielding) return false; 
    if (v.bus && besideTail(v)) return false; 
    const c = connector(e, v.lane, f, j);
    const first = n.signal && (!v.isPolice || phase === 'green') && m.turn !== 'S' && !lead;
    const across = m.turn === 'L' && !!e.opposite;
    const wait = first ? (across ? yieldPoint(v, c, e) : c.len - 3 - v.half) : -1; 
    if (m.turn === 'L' ? across && wait < 0 && yieldOncoming(e.opposite, v.wait > 8, v) : e.opposite && e.opposite.lefts > 0) return false;
    if ((n.signal ? v.isPolice && phase !== 'green' : e.axisIndex !== 0) && yieldToCrossTraffic(v, n)) return false;
    if (pedestrianOn(n, e.inSide, laneCoord(e, v.lane), 0, timeTo(v, d + 2.5 + 2 * v.half))) return false;
    if (wait < 0 && pedestrianOn(n, f.outSide, laneCoord(f, j), timeTo(v, d + c.len - 3), timeTo(v, d + c.len + 2 * v.half))) return false;
    const vs = v.s - e.len - c.len; 
    if (!room(f, j, v) || alongside(f, j, v, vs, m.turn !== 'S') || mergingAhead(v, f, j)) return false;
    v.out = j;
    v.yielding = wait >= 0;
    v.yieldAt = wait;
    if (!stoppable) {
      v.commit = n;
      claim(v); 
    }
    return true;
  }

  function changeLanes(v) {
    const e = v.edge;
    if (v.conn || v.commit || v.panic) return;
    if (Math.abs(v.dl) > 0.5 || v.s < v.half || e.len - v.s - v.half < 12) return;
    let target = -1;
    if (v.move.out[v.lane] < 0) {
      const t = v.lane + Math.sign(nearestLane(v.move, v.lane) - v.lane);
      if (laneSafe(v, t, -4)) target = t;
    } else if (v.speed > 2) {
      let best = laneAcc(v, v.lane) + 0.6;
      for (let t = v.lane - 1; t <= v.lane + 1; t += 2) {
        if (t < 0 || t >= e.lanes.length || v.move.out[t] < 0 || !laneSafe(v, t, -3)) continue;
        const acc = laneAcc(v, t);
        if (acc > best) {
          best = acc;
          target = t;
        }
      }
    }
    if (target < 0) return;
    v.dl += e.lanes[v.lane] - e.lanes[target]; 
    v.lane = target;
    v.trail = null;
  }

  function laneSafe(v, t, bSafe) {
    let lead = null;
    let back = null;
    for (const o of v.edge.occ[t]) {
      if (o.v === v) continue;
      if (o.s > v.s) {
        lead = o;
        break;
      }
      back = o;
    }
    if (lead) {
      const gap = lead.s - lead.v.half - v.s - v.half;
      if (gap < 1.5 || freeAcc(v) + brake(v, gap, lead.v.speed) < bSafe) return false;
    }
    if (back) {
      const f = back.v;
      const gap = v.s - v.half - back.s - f.half;
      if (gap < 1.5 || freeAcc(f) + brake(f, gap, v.speed) < bSafe) return false;
    }
    const off = v.edge.lanes[t] - v.edge.lanes[v.lane] - v.dl;
    const reach = v.half + player.halfL + 6;
    return !(Math.abs(v.pRight - off) < v.halfWidth + player.halfW + 0.4 && v.pAhead > -reach && v.pAhead < reach);
  }

  function laneAcc(v, t) {
    const o = ahead(v.edge.occ[t], v.s, v);
    let worst = o ? brake(v, o.s - o.v.half - v.s - v.half, o.v.speed) : 0;
    const pg = playerGap(v, v.edge.lanes[t] - v.edge.lanes[v.lane] - v.dl);
    if (pg < LOOKAHEAD) worst = Math.min(worst, brake(v, pg, v.pSpeed));
    return freeAcc(v) + worst;
  }

  const bendSpeed = (v, c) => 曲率限速(c.curv, v.driver.aLat);

  function accelerate(v) {
    if (v.预约 && v.预约.阶段 === '停车') { v.acc = -v.driver.bMax; v.gap = Infinity; return; }
    if (v.预约 && v.预约.阶段 === '前往') {
      const 剩 = Math.hypot(v.x - v.预约.目标.x, v.z - v.预约.目标.z);
      if (剩 < 40) { v.acc = Math.min(freeAcc(v), stopAt(v, Math.max(0, 剩 - 5))); v.gap = Infinity; return; }
    }
    if (v.已下车) { v.acc = -v.driver.bMax; return; }
    const e = v.edge;
    let worst = 0;
    let cap = Infinity;
    v.gap = Infinity;
    if (v.bus && v.停靠) {
      if (v.停靠.阶段 === '接近') {
        if (!v.conn) {
          const 距站 = v.停靠目标 - v.s - v.half;
          if (距站 < LOOKAHEAD) {
            worst = Math.min(worst, stopAt(v, Math.max(0, 距站)));
            if (v.speed < 0.4 && 距站 <= 1.5) v.停靠到站 = true;
          }
        }
      } else if (v.停靠.阶段 !== '起步') {
        worst = Math.min(worst, -v.driver.b);
      }
    }
    if (!v.conn) {
      worst = follow(v, e.occ[v.lane], v.s);
      const side = straddle(v);
      if (side) worst = Math.min(worst, follow(v, e.occ[v.lane + side], v.s));
      const d = e.len - v.s - v.half;
      if (d < LOOKAHEAD) {
        const go = mayEnter(v, d);
        const f = v.move.to;
        const j = v.move.out[v.lane];
        const c = j < 0 ? null : connector(e, v.lane, f, j);
        const vs = c ? v.s - e.len - c.len : 0; 
        if (!go) {
          worst = Math.min(worst, stopAt(v, d));
        } else {
          worst = Math.min(worst, follow(v, f.occ[j], vs), signalAhead(v, f, f.len - vs - v.half));
          if (v.yielding && holdsOn(v, pedsOut(v, d + c.len - 3))) worst = Math.min(worst, stopAt(v, d + v.half + v.yieldAt, 0.5));
        }
        const o = c && !v.claimed && mergingAhead(v, f, j);
        if (o) worst = Math.min(worst, Math.max(-v.driver.b, brake(v, o.s - o.v.half - vs - v.half, o.v.speed)));
        let vt = c ? bendSpeed(v, c) : Infinity;
        const cautious = e.to.signal ? v.isPolice && phaseOf(e) !== 'green' : e.axisIndex !== 0;
        if (cautious) vt = Math.min(vt, 5);
        cap = Math.sqrt(vt * vt + 5 * Math.max(0, d));
      }
    } else {
      const f = v.move.to;
      const vs = v.cs - v.conn.len;
      worst = Math.min(follow(v, f.occ[v.out], vs), follow(v, e.occ[v.lane], e.len + v.cs), signalAhead(v, f, f.len - vs - v.half));
      const d = v.conn.len - 3 - v.cs - v.half;
      const peds = pedsOut(v, d);
      if (v.yielding && v.cs < v.yieldAt && holdsOn(v, peds)) {
        worst = Math.min(worst, stopAt(v, v.yieldAt - v.cs, 0.5)); 
      } else {
        if (v.yielding) cross(v);
        if (peds) worst = Math.min(worst, stopAt(v, d, 0.5));
      }
      cap = bendSpeed(v, v.conn);
    }
    const 警戒 = 路面警示(v);
    const 刹不住 = 警戒.级别 === '刹不住';
    const pg = 刹不住 || (v.panic && v.evadeSide) ? Infinity : playerGap(v, 0);
    if (pg > 0 && pg < LOOKAHEAD) {
      worst = Math.min(worst, brake(v, pg, v.pSpeed));
      if (pg < v.gap) {
        v.gap = pg;
        v.leaderSpeed = v.pSpeed;
      }
    }
    const 排队 = v.路权等级 >= 2 && 警戒.级别 !== '无' && 警戒.级别 !== '刹不住' && !v.路权绕行;
    if (!v.路权绕行 && (警戒.级别 === '刹停' || 排队)) {
      worst = Math.min(worst, brake(v, 警戒.制动距离米, 0));
      if (警戒.制动距离米 < v.gap) {
        v.gap = 警戒.制动距离米;
        v.leaderSpeed = 0;
      }
    } else if (警戒.级别 === '放缓' && v.speed > 街面行人警戒参数.放缓目标速度) {
      worst = Math.min(worst, Math.min(0, (街面行人警戒参数.放缓目标速度 - v.speed) * 0.9));
    }
    const fg = fallenGap(v);
    if (fg < LOOKAHEAD) {
      worst = Math.min(worst, brake(v, Math.max(0, fg), 0));
      if (fg < v.gap) {
        v.gap = Math.max(0, fg);
        v.leaderSpeed = 0;
      }
    }
    let 限速 = v.v0 * 环境系数;
    if (v.路权绕行) 限速 = Math.min(限速, 街面叙事参数.路权.绕行巡航速度);
    if (事故点 && 事故剩余秒 > 0) 限速 *= 事故围观速度系数(Math.hypot(v.x - 事故点.x, v.z - 事故点.z));
    const acc = Math.min(freeAcc(v) + worst, (cap - v.speed) * 2, Math.max(-v.driver.bMax, (限速 - v.speed) * 2));
    v.acc = clamp(acc, -9, v.driver.a);
    if (v.panic && v.panicAcc < 0) v.acc = Math.min(v.acc, v.panicAcc);
    else if (v.panic && v.panicAcc > 0 && v.acc > -v.driver.b && v.speed < 1.5 * v.v0) v.acc = Math.max(v.acc, v.panicAcc);
  }

  function 路面警示(v) {
    if (!player.active) return 无线警戒;
    return 路面行人警戒(v.pAhead, v.pRight, v.halfWidth, v.half, player.halfL, v.speed);
  }

  function react(v, dt) {
    if (!player.active || v.impactTime > 0 || clock < v.shaken) {
      calm(v);
      return;
    }
    const d = assess(v);
    const 警戒 = 路面警示(v);
    const 路权 = 车道路权(v, dt);
    看拦路(v, 警戒, dt);
    车道绕行(v, 路权);
    if (路权 !== null) {
      if (路权.等级 > 玩家路权等级) 玩家路权等级 = 路权.等级;
      if (路权.持续秒 > 玩家路权秒) 玩家路权秒 = 路权.持续秒;
    }
    const 危险 = d.time < AVOID_NOTICE || 警戒.级别 !== '无' || (路权 !== null && 路权.等级 >= 2);
    if (危险) v.lastDanger = clock;
    if (警戒.鸣笛 && 路权 !== null && 路权.等级 >= 2 && clock >= (v.nextHonk ?? 0)) 街面鸣笛(v);
    if (!v.panic) {
      if (!危险) {
        v.alarm = 0;
        return;
      }
      v.alarm += dt;
      if (v.alarm < v.reaction) return;
      v.panic = true;
      v.warning = true;
    } else if (clock - v.lastDanger > AVOID_HOLD) {
      calm(v);
      return;
    }
    if (d.time < AVOID_NOTICE && v.speed > 0.8 && 警戒.级别 !== '刹不住' && d.time * Math.max(1, v.speed) > 停止距离米(v.speed)) dodge(v, d);
    if (路权 !== null && 路权.等级 >= 3 && v.speed > 0.8 && 警戒.级别 !== '刹不住') dodge(v, d);
    if (v.路权绕行) 车道绕行(v, 路权);
  }

  function calm(v) {
    v.panic = v.warning = false;
    v.evade = v.evadeSide = v.panicAcc = v.alarm = 0;
  }

  const course = { x: 0, z: 0, fx: 0, fz: 1 };
  function predictPlayer(t, out) {
    const w = clamp(player.yawRate, -AVOID_TURN, AVOID_TURN);
    const a = w * t;
    if (Math.abs(a) < 1e-4) {
      out.x = player.x + player.vx * t;
      out.z = player.z + player.vz * t;
    } else {
      const sin = Math.sin(a), cos = Math.cos(a);
      out.x = player.x + (player.vx * sin + player.vz * (1 - cos)) / w;
      out.z = player.z + (player.vx * (cos - 1) + player.vz * sin) / w;
    }
    const sin = Math.sin(a), cos = Math.cos(a);
    out.fx = player.fx * cos + player.fz * sin;
    out.fz = player.fz * cos - player.fx * sin;
    return out;
  }

  const AVOID_FRACTIONS = [1, 0.75, 0.5, 0.25];
  const 绕行可用 = [];
  const 绕行输入 = { 玩家横向米: 0, 需要横向米: 0, 当前偏移米: 0, 可用偏移米: 绕行可用, 最大偏移米: 0 };
  const danger = { time: Infinity, front: true, crossing: false, lo: 0, hi: 0 };
  function assess(v) {
    danger.time = Infinity;
    if (!player.active || Math.abs(player.x - v.x) > 90 || Math.abs(player.z - v.z) > 90) return danger;
    const ox = v.x + v.tz * v.dl, oz = v.z - v.tx * v.dl;
    let lo = Infinity, hi = -Infinity;
    for (let k = 0; k * AVOID_STEP <= AVOID_NOTICE + 1e-6; k++) {
      const t = k * AVOID_STEP;
      predictPlayer(t, course);
      const rx = course.x - ox, rz = course.z - oz;
      const along = rx * v.tx + rz * v.tz - v.speed * t;
      const across = rz * v.tx - rx * v.tz;
      const c = Math.abs(course.fx * v.tx + course.fz * v.tz), s = Math.abs(course.fz * v.tx - course.fx * v.tz);
      if (Math.abs(along) > v.half + player.halfL * c + player.halfW * s + AVOID_MARGIN) continue;
      const half = player.halfL * s + player.halfW * c;
      lo = Math.min(lo, across - half);
      hi = Math.max(hi, across + half);
      if (danger.time === Infinity && Math.abs(across - v.dl) < half + spread(v) + AVOID_MARGIN) {
        danger.time = t;
        danger.front = player.vx * v.tx + player.vz * v.tz < v.speed;
        danger.crossing = Math.abs(player.vz * v.tx - player.vx * v.tz) > Math.abs(player.vx * v.tx + player.vz * v.tz);
      }
    }
    danger.lo = lo;
    danger.hi = hi;
    return danger;
  }

  function spread(v) {
    return v.halfWidth * Math.cos(v.nose) + v.half * Math.abs(Math.sin(v.nose));
  }

  function dodge(v, d) {
    const need = v.halfWidth + AVOID_MARGIN;
    const right = d.hi + need, left = d.lo - need;
    const t = Math.max(d.time, 0.5);
    const steering = Math.max(0, t - 0.3);
    const reach = Math.min(0.35 * v.driver.grip * steering * steering, 0.45 * v.speed * steering);
    const middle = (d.lo + d.hi) / 2;
    let side = 0, move = 0, room = 0, best = Infinity;
    for (let 侧 = 0; 侧 < 2; 侧 += 1) {
      const s = 侧 === 0 ? 1 : -1;
      const m = s > 0 ? Math.max(0, right - v.dl) : Math.max(0, v.dl - left);
      if ((middle - v.dl) * s > 0.4 && m >= reach) continue; 
      let r = 0;
      for (let 份 = 0; 份 < 4; 份 += 1) {
        const f = AVOID_FRACTIONS[份];
        if (m * f < AVOID_REACH && clearTo(v, v.dl + s * m * f, t)) {
          r = m * f;
          break;
        }
      }
      if (r === 0 && m > 0) continue;
      const bias = v.evadeSide === s ? AVOID_SWITCH : !v.evadeSide && s > 0 ? 0.5 : 0;
      const cost = 3 * (m - r) + m + Math.max(0, m - reach) - bias;
      if (cost < best) {
        best = cost;
        side = s;
        move = m;
        room = r;
      }
    }
    v.evadeSide = side;
    const clear = side !== 0 && room >= move;
    if (!clear) {
      v.evade = v.dl + side * room;
    } else {
      const goal = side > 0 ? right : left;
      const further = goal + side * AVOID_MARGIN;
      const aim = Math.abs(further - v.dl) < AVOID_REACH && clearTo(v, further, t) ? further : goal;
      v.evade = side > 0 ? Math.max(v.dl, aim) : Math.min(v.dl, aim);
    }
    if (!d.front) v.panicAcc = 1.5 * v.driver.a;
    else v.panicAcc = clear && !d.crossing ? -AVOID_BRAKE : -v.driver.bMax;
  }

  function clearTo(v, target, t) {
    const ox = v.x + v.tz * v.dl, oz = v.z - v.tx * v.dl;
    const outer = target + Math.sign(target - v.dl || 1) * (v.halfWidth + 0.4);
    for (let 点 = 0; 点 < 3; 点 += 1) {
      const a = 点 === 0 ? 0 : 点 === 1 ? v.half : v.half + v.speed * t;
      if (!network.isRoadClear(ox + v.tx * a - v.tz * outer, oz + v.tz * a + v.tx * outer, 0.2)) return false;
    }
    for (const o of vehicles) {
      if (o === v || !o.edge) continue;
      const rx = o.x - ox, rz = o.z - oz;
      if (Math.abs(rx) > 60 || Math.abs(rz) > 60) continue;
      const heading = o.yaw + o.yawOffset;
      const fx = Math.sin(heading), fz = Math.cos(heading);
      const c = Math.abs(fx * v.tx + fz * v.tz), s = Math.abs(fz * v.tx - fx * v.tz);
      for (let 点 = 0; 点 < 3; 点 += 1) {
        const tt = 点 === 0 ? 0 : 点 === 1 ? t * 0.5 : t;
        const x = rx + (fx * o.speed + o.vx) * tt, z = rz + (fz * o.speed + o.vz) * tt;
        const along = x * v.tx + z * v.tz - v.speed * tt;
        const across = z * v.tx - x * v.tz;
        if (Math.abs(along) < v.half + o.half * c + o.halfWidth * s
          && Math.abs(across - target) < v.halfWidth + o.halfWidth * c + o.half * s + 0.3) return false;
      }
    }
    return true;
  }

  function enter(v) {
    const e = v.edge;
    if (!mayEnter(v, 0)) {
      const j = v.move.out[v.lane];
      if (v.speed < 4 || j < 0) {
        v.s = e.len - v.half;
        v.speed = 0;
        return;
      }
      v.out = j;
      v.yielding = false;
    }
    v.cs = v.s - e.len;
    v.conn = connector(e, v.lane, v.move.to, v.out);
    claim(v); 
  }

  function leave(v) {
    v.s = v.cs - v.conn.len;
    v.edge = v.move.to;
    if (v.预约 && Array.isArray(v.预约.路线) && v.预约.路线.length) {
      if (v.预约.路线[0] === v.edge) v.预约.路线.shift();
      else v.预约.路线 = null;
    }
    v.lane = v.out;
    v.trail = v.conn; 
    v.conn = null;
    v.commit = null;
    v.move = chooseMove(v, false);
  }

  function drive(v, dt, 决策 = true) {
    v.laneTimer -= dt;
    if (决策 && v.laneTimer <= 0) {
      v.laneTimer = 0.4 + Math.random() * 0.3;
      changeLanes(v);
    }
    if (决策) accelerate(v);
    if (v.bus && v.停靠) {
      v.停靠 = 推进公交停靠(v.停靠, dt, { 到站: v.停靠到站, 候车人数: (v.variant ?? 0) % 5 });
      if (v.停靠.阶段 !== '停靠') v.停靠到站 = false;
      if (v.停靠.阶段 === '接近' && v.停靠目标 < v.s + v.half + 1) v.停靠目标 = v.s + 停靠参数表.站距米;
    }
    v.impactTime = Math.max(0, v.impactTime - dt);
    if (v.impactTime > 0) v.acc = Math.min(0, v.acc);
    if (clock < v.shaken) v.acc = Math.min(v.acc, -0.75 * v.driver.bMax);
    const speed = v.speed;
    v.speed = Math.max(0, v.speed + v.acc * dt);
    let ds = v.speed * Math.cos(v.nose) * dt; 
    if (v.impactTime === 0 && ds > v.gap - 0.3) {
      ds = Math.max(0, v.gap - 0.3);
      v.speed = Math.min(v.speed, v.leaderSpeed);
    }
    v.acc = Math.max(-9, (v.speed - speed) / dt); 
    v.wait = v.speed < 0.5 ? v.wait + dt : 0;
    if (!v.conn) {
      v.s += ds;
      if (v.s + v.half >= v.edge.len) enter(v);
    } else {
      v.cs += ds;
      if (v.cs >= v.conn.len) leave(v);
    }
    steer(v, dt);
  }

  const bendA = { x: 0, z: 0, dx: 0, dz: 1 };
  const bendB = { x: 0, z: 0, dx: 0, dz: 1 };
  function steer(v, dt) {
    const panic = !!v.evade;
    const wheelbase = 2 * v.axle;
    const c = v.conn ? v.cs : v.s;
    const ahead = v.axle + 0.5 * v.speed;
    previewPoint(v, c + ahead, bendA);
    previewPoint(v, c + ahead + 2, bendB);
    let bend = Math.atan2(bendB.dx, bendB.dz) - Math.atan2(bendA.dx, bendA.dz);
    bend -= Math.round(bend / (Math.PI * 2)) * Math.PI * 2;
    const off = v.dl - (v.evade || 0);
    const want = Math.atan((wheelbase * bend) / 2) + v.nose + Math.atan(((panic ? 3 : 1.2) * off) / (1 + v.speed));
    const lateral = panic ? v.driver.grip : 1.3 * v.driver.aLat; 
    const most = Math.min(v.driver.lock, Math.atan((lateral * wheelbase) / Math.max(v.speed * v.speed, 1e-3)));
    const rate = v.driver.steerRate * (panic ? 3.5 : clamp(8 / Math.max(v.speed, 1), 1, 3)) * dt;
    v.delta += clamp(clamp(want, -most, most) - v.delta, -rate, rate);
    const slide = v.driver.grip / Math.max(v.speed, 0.1);
    v.yawRate = clamp((v.speed * Math.tan(v.delta)) / wheelbase, -slide, slide);
    v.yaw += (v.yawRate + v.yawVel) * dt;
    v.yaw -= Math.round(v.yaw / (Math.PI * 2)) * Math.PI * 2;
    v.yawVel -= Math.sign(v.yawVel) * Math.min(Math.abs(v.yawVel), SPIN_FRICTION * dt); 
    let nose = Math.atan2(v.tx, v.tz) - v.yaw;
    nose -= Math.round(nose / (Math.PI * 2)) * Math.PI * 2;
    v.dlv = v.speed * Math.sin(nose);
    v.dl += v.dlv * dt;
  }

  function previewPoint(v, c, out) {
    const e = v.edge;
    const j = v.conn || c <= e.len ? -1 : v.move.out[v.lane];
    if (!(j >= 0)) return pathPoint(v, c, out);
    const k = connector(e, v.lane, v.move.to, j);
    if (c - e.len <= k.len) return curvePoint(k, c - e.len, out);
    return lanePoint(v.move.to, j, c - e.len - k.len, out);
  }

  function lanePoint(e, i, s, out) {
    out.x = e.sx + e.dx * s + e.rx * e.lanes[i];
    out.z = e.sz + e.dz * s + e.rz * e.lanes[i];
    out.dx = e.dx;
    out.dz = e.dz;
    return out;
  }
  function pathPoint(v, c, out) {
    const e = v.edge;
    if (v.conn) {
      if (c < 0) return lanePoint(e, v.lane, e.len + c, out);
      if (c > v.conn.len) return lanePoint(v.move.to, v.out, c - v.conn.len, out);
      return curvePoint(v.conn, c, out);
    }
    if (c < 0 && v.trail) return curvePoint(v.trail, v.trail.len + c, out);
    return lanePoint(e, v.lane, c, out);
  }

  const at = { x: 0, z: 0, dx: 0, dz: 0 };
  function locate(v) {
    pathPoint(v, v.conn ? v.cs : v.s, at);
    v.tx = at.dx;
    v.tz = at.dz;
    v.x = at.x - at.dz * v.dl;
    v.z = at.z + at.dx * v.dl;
    const nose = Math.atan2(at.dx, at.dz) - v.yaw;
    v.nose = nose - Math.round(nose / (Math.PI * 2)) * Math.PI * 2;
  }

  function shove(v, dx, dz) {
    const along = dx * v.tx + dz * v.tz;
    if (v.conn) v.cs = clamp(v.cs + along, -v.half, v.conn.len - 0.01);
    else v.s = clamp(v.s + along, 0, v.edge.len - v.half);
    const to = clamp(v.dl + dz * v.tx - dx * v.tz, -SHOVE_REACH, SHOVE_REACH);
    let blocked = false;
    if (to !== v.dl && !sideOnRoad(v, to)) {
      let lo = 0, hi = 1;
      for (let k = 0; k < 6; k++) {
        const mid = (lo + hi) / 2;
        if (sideOnRoad(v, v.dl + (to - v.dl) * mid)) lo = mid;
        else hi = mid;
      }
      v.dl += (to - v.dl) * lo;
      blocked = true;
    } else {
      v.dl = to;
    }
    locate(v);
    return blocked;
  }

  const sidePoint = { x: 0, z: 0, dx: 0, dz: 0 };
  function sideOnRoad(v, dl) {
    pathPoint(v, v.conn ? v.cs : v.s, sidePoint);
    const outer = dl + Math.sign(dl - v.dl) * v.halfWidth;
    for (const a of [-0.8 * v.half, 0.8 * v.half]) {
      const x = sidePoint.x + sidePoint.dx * a - sidePoint.dz * outer;
      const z = sidePoint.z + sidePoint.dz * a + sidePoint.dx * outer;
      if (!network.isRoadClear(x, z, 0.05)) return false;
    }
    return true;
  }

  function pose(v, dt) {
    v.steer = v.delta;

    const turn = v.move ? v.move.turn : 'S';
    if (v.evade) v.blink = 0; 
    else if (Math.abs(v.dl) > 0.3 && Math.abs(v.dlv) > 0.05) v.blink = v.dl > 0 ? -1 : 1;
    else if (turn !== 'S' && (v.conn || 该打转向灯(v.edge.len - v.s, v.speed, 0))) v.blink = turn === 'R' ? 1 : -1;
    else v.blink = 0;

    v.pitchVel += ((-0.008 * v.acc - v.pitch) * 68.0 - v.pitchVel * 10.8) * dt;
    v.pitch = clamp(v.pitch + v.pitchVel * dt, -0.22, 0.22);
    v.rollVel += ((0.01 * v.speed * v.yawRate - v.roll) * 68.0 - v.rollVel * 10.8) * dt;
    v.roll = clamp(v.roll + v.rollVel * dt, -0.26, 0.26);
  }

  function knock(v, dt) {
    if (v.vx === 0 && v.vz === 0) return;
    if (shove(v, v.vx * dt, v.vz * dt)) {
      const across = v.vz * v.tx - v.vx * v.tz;
      v.vx += v.tz * across;
      v.vz -= v.tx * across;
    }
    const k = Math.hypot(v.vx, v.vz);
    const keep = Math.max(0, k - SLIDE_FRICTION * dt) / (k || 1);
    v.vx *= keep;
    v.vz *= keep;
  }

  const contactA = {}, contactB = {}, vehicleHit = {};
  const impacted = [];
  let collisionStep = 0;

  function readTrafficBody(v, body) {
    const heading = v.yaw + v.yawOffset;
    body.x = v.x; body.z = v.z;
    body.prevX = v.prevX; body.prevZ = v.prevZ;
    body.sin = Math.sin(heading); body.cos = Math.cos(heading);
    body.halfW = v.halfWidth;
    body.halfL = v.halfL ?? 2.18;
    body.mass = v.mass ?? 1600;
    body.vx = body.sin * v.speed + v.vx;
    body.vz = body.cos * v.speed + v.vz;
    body.angularVel = v.yawRate + v.yawVel;
  }

  function writeTrafficVelocity(v, body) {
    const hx = Math.sin(v.yaw + v.yawOffset);
    const hz = Math.cos(v.yaw + v.yawOffset);
    v.speed = Math.max(0, body.vx * hx + body.vz * hz);
    v.vx = body.vx - hx * v.speed;
    v.vz = body.vz - hz * v.speed;
    v.yawVel = body.angularVel - v.yawRate;
  }

  function impact(v, nx, nz, dv) {
    const along = nx * v.tx + nz * v.tz;
    const across = nx * v.tz - nz * v.tx;
    const kick = Math.min(10, dv);
    v.pitchVel += along * kick * 0.12;
    v.rollVel -= across * kick * 0.16;
    v.impactTime = Math.max(v.impactTime, 0.8);
    if (dv > CRASH_SPEED) v.shaken = Math.max(v.shaken, clock + 4 + Math.min(3, (dv - CRASH_SPEED) * 0.5));
  }

  function touch(a, b) {
    if (!扫掠车辆接触(a, b, vehicleHit) && !车辆接触(a, b, vehicleHit)) return -1;
    return 解算车辆接触(a, b, vehicleHit);
  }

  function crunch(a, b, y, speed) {
    const hit = vehicleHit;
    reportCollision(a, b, hit.x, y, hit.z, hit.nx, hit.nz, speed);
    if (speed > 2.2) spawnCollisionSparks(hit.x, y, hit.z, hit.nx, hit.nz, speed);
    if (speed <= CRASH_SPEED) return;
    if (a === player.entity) 街车损伤(b, hit.nx, hit.nz, speed);
    else if (b === player.entity) 街车损伤(a, hit.nx, hit.nz, speed);
  }

  function 街车损伤(v, nx, nz, speed) {
    if (!v || !v.edge || v.bus || typeof v.yaw !== 'number') return;
    const 朝向 = v.yaw + (v.yawOffset || 0);
    const 前向 = nx * Math.sin(朝向) + nz * Math.cos(朝向);
    const 侧向 = nx * Math.cos(朝向) - nz * Math.sin(朝向);
    v.车况 = 施加损伤(v.车况 ?? 空车况, 判定部位(前向, 侧向, false), speed);
    if (!应爆炸(v.车况)) return;
    移除街车(v, true);
  }

  function 移除街车(v, 爆炸) {
    if (!v || !v.edge) return;
    const x = v.x, z = v.z;
    v.edge = null;
    v.抢车隐藏 = false;
    v.speed = 0;
    v.vx = 0;
    v.vz = 0;
    v.impactTime = 0;
    v.车况 = 空车况;
    if (!爆炸) return;
    window.dispatchEvent(new CustomEvent('leonida:traffic-explosion', { detail: { x, y: 0.6, z } }));
  }

  function 街面射击(起点, 方向, 最远 = 街面命中参数.射程, 冲击 = 街面命中参数.枪击冲击) {
    if (!起点 || !方向) return null;
    const 单位 = 归一化方向(方向);
    if (!单位) return null;
    const 人命中 = pedestrianSystem.射击命中(起点, 单位, 最远);
    let 车命中 = null;
    for (const v of cars) {
      if (!v.edge || v.bus) continue;
      const 命中 = 射线命中车体(起点, 单位, { x: v.x, z: v.z, yaw: v.yaw + (v.yawOffset || 0) }, 最远);
      if (!命中) continue;
      if (车命中 && 命中.距离 >= 车命中.距离) continue;
      车命中 = { 车: v, ...命中 };
    }
    if (人命中 && (!车命中 || 人命中.距离 <= 车命中.距离)) {
      const 遮挡 = pedestrianSystem.视线遮挡距离(起点, 单位, 人命中.距离);
      if (遮挡 < 人命中.距离) return 墙体命中(起点, 单位, 遮挡);
      pedestrianSystem.射击倒下(人命中.行人, 单位.x * 2.4, 单位.z * 2.4);
      return { 类型: '行人', 距离: 人命中.距离, x: 人命中.x, y: 人命中.y, z: 人命中.z, 部位: 人命中.部位 };
    }
    if (!车命中) return null;
    const v = 车命中.车;
    const 车遮挡 = pedestrianSystem.视线遮挡距离(起点, 单位, 车命中.距离);
    if (车遮挡 < 车命中.距离) return 墙体命中(起点, 单位, 车遮挡);
    v.车况 = 施加损伤(v.车况 ?? 空车况, 判定部位(车命中.法向前, 车命中.法向侧, false), 冲击);
    if (应爆炸(v.车况)) 移除街车(v, true);
    return { 类型: '街车', 距离: 车命中.距离, x: 车命中.x, y: 车命中.y, z: 车命中.z, 部位: '躯干' };
  }

  function 墙体命中(起点, 方向, 距离) {
    if (!Number.isFinite(距离)) return null;
    return { 类型: '掩体', 距离, x: 起点.x + 方向.x * 距离, y: 起点.y + 方向.y * 距离, z: 起点.z + 方向.z * 距离, 部位: '躯干' };
  }

  function 街面鸣笛(v) {
    const 音频 = globalThis.__game?.audioSystem;
    if (!音频 || typeof 音频.honk !== 'function') return;
    v.nextHonk = clock + 鸣笛间隔;
    街面计数.鸣笛 += 1;
    const 强度 = v.路权等级 >= 3 ? 1 : 0.7;
    try { 音频.honk({ type: 'car', id: '街面车流', position: { x: v.x, y: 取地面高(v.x, v.z) + 0.7, z: v.z }, heading: v.yaw + (v.yawOffset || 0) }, { 强度 }); } catch (错误) { 记录静默异常('交通', '街面车流鸣笛失败', 错误, { 频控: 120 }); }
  }

  function 镜头撞击(speed) {
    const 相机 = globalThis.__game?.cameraSystem;
    if (!相机 || typeof 相机.震动分级 !== 'function') return;
    try { 相机.震动分级(speed >= 14 ? '碰撞' : '擦碰', Math.min(1, Math.max(0.12, speed / 28))); } catch (错误) { 记录静默异常('交通', '撞击震动失败', 错误, { 频控: 120 }); }
  }

  function collideWithPlayer(v, 步长秒) {
    const pe = player.entity;
    const reach = v.half + player.halfL + player.halfW;
    const prevX = pe.prevX ?? pe.position.x, prevZ = pe.prevZ ?? pe.position.z;
    const dx = pe.position.x - prevX - v.x + v.prevX;
    const dz = pe.position.z - prevZ - v.z + v.prevZ;
    if (Math.abs(pe.position.x - v.x) > reach + Math.abs(dx)
      || Math.abs(pe.position.z - v.z) > reach + Math.abs(dz)) return;
    const a = contactA, b = contactB, hit = vehicleHit;
    const heading = pe.heading || 0;
    a.x = pe.position.x; a.z = pe.position.z;
    a.prevX = prevX; a.prevZ = prevZ;
    a.sin = Math.sin(heading); a.cos = Math.cos(heading);
    a.halfW = player.halfW; a.halfL = player.halfL;
    a.mass = pe.type === 'car' ? 1700 : pe.type === 'cyclist' ? 95 : 80;
    if (pe.type === 'person') {
      const 步长 = Math.max(Number(步长秒) || 0, 1e-3);
      const 夹步 = (值) => Math.max(-行人最大速度, Math.min(行人最大速度, 值));
      a.vx = 夹步((pe.position.x - prevX) / 步长);
      a.vz = 夹步((pe.position.z - prevZ) / 步长);
    } else {
      a.vx = a.sin * (pe.speed || 0) + (pe.vx || 0);
      a.vz = a.cos * (pe.speed || 0) + (pe.vz || 0);
    }
    a.angularVel = pe.type === 'car' ? pe.angularVel || 0 : 0;
    readTrafficBody(v, b);
    const speed = touch(a, b);
    if (speed < 0) return;
    if (pe.type === 'person' && pe.受撞中 === true) {
      shove(v, hit.bx - v.x, hit.bz - v.z);
      impact(v, -hit.nx, -hit.nz, hit.impulse / b.mass);
      return;
    }
    const pShare = b.mass / (a.mass + b.mass);
    pe.position.x = hit.ax + hit.nx * hit.depth * pShare;
    pe.position.z = hit.az + hit.nz * hit.depth * pShare;
    shove(v, hit.bx - v.x - hit.nx * hit.depth * (1 - pShare), hit.bz - v.z - hit.nz * hit.depth * (1 - pShare));
    const remainder = Math.max(0, hit.depth * (1 - pShare) + (v.x - hit.bx) * hit.nx + (v.z - hit.bz) * hit.nz);
    pe.position.x += hit.nx * remainder;
    pe.position.z += hit.nz * remainder;
    if (pe.mesh) pe.mesh.position.copy(pe.position);
    if (speed <= 0) return;

    writeTrafficVelocity(v, b);
    pe.speed = a.vx * a.sin + a.vz * a.cos;
    if (pe.type === 'car') {
      pe.vx = a.vx - a.sin * pe.speed;
      pe.vz = a.vz - a.cos * pe.speed;
      pe.angularVel = a.angularVel;
      const kick = Math.min(12, hit.impulse / a.mass);
      pe.pitchVel += (hit.nx * a.sin + hit.nz * a.cos) * kick * 0.16;
      pe.rollVel -= (hit.nx * a.cos - hit.nz * a.sin) * kick * 0.2;
      pe.heaveVel += Math.min(0.7, kick * 0.06);
    }
    impact(v, -hit.nx, -hit.nz, hit.impulse / b.mass);
    if (pe.type !== 'person') crunch(pe, v, 0.58, speed);
    else {
      镜头撞击(speed);
      玩家被撞到 = clock;
      reportCollision(v, pe, hit.bx, 0.9, hit.bz, hit.nx, hit.nz, speed, 'pedestrian');
      if (speed >= 街面撞人最低速度 && clock - 上次撞人上报 >= 街面撞人上报冷却) {
        const 上报车速 = 街面撞人车速(v.speed);
        if (上报车速 >= 街面撞人最低速度) {
          上次撞人上报 = clock;
          const 服务端位置 = globalThis.__leonidaWorld?.快照?.self?.position;
          const 上报X = Number.isFinite(Number(服务端位置?.x)) ? Number(服务端位置.x) : pe.position.x;
          const 上报Z = Number.isFinite(Number(服务端位置?.z)) ? Number(服务端位置.z) : pe.position.z;
          globalThis.__leonidaWorld?.发送?.(街面撞人上报键, { x: Number(上报X.toFixed(2)), z: Number(上报Z.toFixed(2)), speed: Number(上报车速.toFixed(2)) });
        }
      }
    }
  }

  function collideTraffic() {
    collisionStep++;
    impacted.length = 0;
    for (const v of vehicles) {
      if (v.edge && (v.impactTime > 0 || Math.abs(v.yawVel) > 0.05 || v.vx * v.vx + v.vz * v.vz > 0.04)) {
        v.contactStep = collisionStep;
        impacted.push(v);
      }
    }
    for (let i = 0; i < impacted.length; i++) {
      const v = impacted[i];
      for (const o of vehicles) {
        if (o === v || !o.edge || o.contactDone === collisionStep) continue;
        const reach = v.half + o.half + 0.5;
        const dx = v.x - o.x, dz = v.z - o.z;
        if (Math.abs(dx) > reach + Math.abs(dx - v.prevX + o.prevX)
          || Math.abs(dz) > reach + Math.abs(dz - v.prevZ + o.prevZ)) continue;
        readTrafficBody(v, contactA);
        readTrafficBody(o, contactB);
        const speed = touch(contactA, contactB);
        if (speed < 0) continue;
        const hit = vehicleHit;
        const share = contactB.mass / (contactA.mass + contactB.mass);
        shove(v, hit.ax - v.x + hit.nx * hit.depth * share, hit.az - v.z + hit.nz * hit.depth * share);
        shove(o, hit.bx - o.x - hit.nx * hit.depth * (1 - share), hit.bz - o.z - hit.nz * hit.depth * (1 - share));
        if (speed <= 0) continue;
        writeTrafficVelocity(v, contactA);
        writeTrafficVelocity(o, contactB);
        impact(v, hit.nx, hit.nz, hit.impulse / contactA.mass);
        impact(o, -hit.nx, -hit.nz, hit.impulse / contactB.mass);
        crunch(v, o, 0.56, speed);
        if (o.contactStep !== collisionStep) {
          o.contactStep = collisionStep;
          impacted.push(o);
        }
      }
      v.contactDone = collisionStep;
    }
  }

  function laneClear(list, s, margin) {
    for (const o of list) if (Math.abs(o.s - s) < o.v.half + margin + (o.s < s ? 2 * o.v.speed : 0)) return false;
    return true;
  }

  function place(v, e, lane, s) {
    v.edge = e;
    清预约(v);
    v.lane = lane;
    v.s = s;
    v.conn = null;
    v.trail = null;
    v.commit = null;
    v.yielding = false;
    v.wait = 0;
    const 等级限速 = e.axis === 'ave' ? 道路参数表.主干道.限速米每秒 : 道路参数表.次干道.限速米每秒;
    if (v.v0 > 等级限速) v.v0 = 等级限速;
    if (v.bus) {
      v.停靠 = 初始公交停靠((v.variant ?? 0) % 9);
      v.停靠目标 = Math.min(e.len - v.half - 5, Math.max(v.s + 停靠参数表.站距米 * 0.5, e.len * 0.5));
      v.停靠到站 = false;
    }
    v.speed = v.v0 * 0.5;
    v.acc = 0;
    v.impactTime = 0;
    v.dl = v.dlv = 0;
    v.车况 = 空车况;
    calm(v);
    v.shaken = 0;
    v.vx = v.vz = v.yawOffset = v.yawVel = v.pitch = v.pitchVel = v.roll = v.rollVel = 0;
    locate(v);
    v.prevX = v.x;
    v.prevZ = v.z;
    v.yaw = Math.atan2(v.tx, v.tz); 
    v.nose = v.yawRate = v.steer = v.delta = 0;
    v.move = chooseMove(v, false);
    occupy(e.occ[lane], v, s);
  }

  function spawnVehicle(v, rMin, rMax, protectView) {
    for (let attempt = 0; attempt < 12; attempt++) {
      const e = nearEdges[Math.floor(Math.random() * nearEdges.length)];
      if (!e || !e.moves || !e.moves.length || (v.bus && e.axis !== 'ave') || e.len < 2 * v.half + 10) continue;
      const lane = Math.floor(Math.random() * e.lanes.length);
      const along = (focusX - e.sx) * e.dx + (focusZ - e.sz) * e.dz;
      const minS = Math.max(v.half + 5, along - rMax);
      const maxS = Math.min(e.len - v.half - 5, along + rMax);
      if (minS > maxS) continue;
      const s = minS + Math.random() * (maxS - minS);
      const x = e.sx + e.dx * s + e.rx * e.lanes[lane];
      const z = e.sz + e.dz * s + e.rz * e.lanes[lane];
      const d = Math.hypot(x - focusX, z - focusZ);
      if (d < rMin || d > rMax || (protectView && nearView(x, z, v.half + 4, VEHICLE_SPAWN_DISTANCE))) continue;
      if (player.active && Math.hypot(x - player.x, z - player.z) < 25) continue;
      if (!laneClear(e.occ[lane], s, v.half + 8)) continue;
      place(v, e, lane, s);
      return true;
    }
    return false;
  }

  function 派车落位(v) {
    const 目标 = v.预约.目标;
    const 候补边 = edges
      .map(边 => ({ 边, 距: 预约点到边距离(边, 目标.x, 目标.z) }))
      .filter(项 => Number.isFinite(项.边.len) && 项.边.len >= 2 * v.half + 10 && 项.边.moves?.length)
      .sort((a, b) => a.距 - b.距)
      .slice(0, 8);
    for (let 轮 = 0; 轮 < 2; 轮++) {
      for (const 偏 of [16, 12, 20, 26, 45, 60, 80]) {
        for (const { 边: 目标边 } of 候补边) {
          if (!(目标边.len > 1e-6) || !Number.isFinite(目标边.sx) || !Number.isFinite(目标边.sz)) continue;
          const 投影s = 预约沿边投影({ x0: 目标边.sx, z0: 目标边.sz, dx: 目标边.dx, dz: 目标边.dz, len: 目标边.len }, 目标.x, 目标.z);
          const s = Math.min(Math.max(投影s - 偏, v.half + 5), 目标边.len - v.half - 5);
          if (Math.abs(s - 投影s) > 90) continue;
          for (let 车道位 = 0; 车道位 < 目标边.lanes.length; 车道位++) {
            const x = 目标边.sx + 目标边.dx * s + 目标边.rx * 目标边.lanes[车道位];
            const z = 目标边.sz + 目标边.dz * s + 目标边.rz * 目标边.lanes[车道位];
            if (player.active && Math.hypot(x - player.x, z - player.z) < 20) continue;
            if (!目标边.occ[车道位] || !laneClear(目标边.occ[车道位], s, v.half + 8)) continue;
            if (轮 === 0 && nearView(x, z, v.half + 4, VEHICLE_SPAWN_DISTANCE)) continue;
            const 记 = { 目标: v.预约.目标, 建立毫秒: v.预约.建立毫秒 };
            place(v, 目标边, 车道位, s);
            v.预约 = { ...记, 阶段: '前往', 调度毫秒: Date.now() };
            日志实例().信息('交通', '预约车调度落位', { 槽: v.slot, 距目标米: Math.round(Math.hypot(x - 目标.x, z - 目标.z)) });
            return true;
          }
        }
      }
    }
    return false;
  }

  const carAttributes = createCarAttributes();
  let dirtyWheelStyles = false;
  const litVehicles = [];
  let litVehicleCount = 0;
  let wheelCars = 0;
  let visibleCars = 0;
  const policeDrawn = { sedan: 0, suv: 0 };
  let visibleBuses = 0;
  let updates = 0;

  function spinWheels(v, sinY, cosY, radius) {
    const forwardDist = (v.x - v.prevX) * sinY + (v.z - v.prevZ) * cosY;
    const rawStep = forwardDist / radius;
    v.wheelSpin = (v.wheelSpin + Math.sign(rawStep) * Math.min(Math.abs(rawStep), 0.48)) % (Math.PI * 2);
  }

  function placeWheels(v, i, rotY, roll, radius, halfTrack, halfBase, leftInst, rightInst, baseRadius = 0.35, 地面y = 0) {
    const sinY = Math.sin(rotY);
    const cosY = Math.cos(rotY);
    const scale = radius / baseRadius;
    dummy.scale.set(scale, scale, scale);
    for (let w = 0; w < 2; w++) {
      const wz = w === 0 ? halfBase : -halfBase;
      dummy.rotation.set(v.wheelSpin + w * 0.55, rotY + (w === 0 ? v.steer : 0), roll, 'YXZ');
      dummy.position.set(v.x - halfTrack * cosY + wz * sinY, 地面y + radius, v.z + halfTrack * sinY + wz * cosY);
      dummy.updateMatrix();
      leftInst.setMatrixAt(i * 2 + w, dummy.matrix);

      dummy.position.set(v.x + halfTrack * cosY + wz * sinY, 地面y + radius, v.z - halfTrack * sinY + wz * cosY);
      dummy.updateMatrix();
      rightInst.setMatrixAt(i * 2 + w, dummy.matrix);
    }
  }

  const lamps = [0, 0, 0];
  function lampState(v) {
    const hazard = clock < v.shaken;
    const 状态 = 计算车辆灯光({
      夜间或雨天: 环境.开灯,
      时刻秒: clock,
      转向: v.blink,
      双闪: hazard,
      减速度: v.speed < 车灯刹车判定速度 ? 车灯阈值.刹车触发减速度 : -v.acc
    });
    lamps[0] = 状态.刹车灯 ? 1 : 0;
    lamps[1] = 状态.左转灯 ? 1 : 0;
    lamps[2] = 状态.右转灯 ? 1 : 0;
    return lamps;
  }

  function considerLit(v, sinY, cosY) {
    const dxCam = v.x - camX;
    const dzCam = v.z - camZ;
    const distSq = dxCam * dxCam + dzCam * dzCam + camY * camY;
    if (distSq >= MAX_LIGHT_DIST_SQ) return;
    const effDist = 前照灯距离(Math.sqrt(distSq), dxCam * camFwdX + dzCam * camFwdZ);
    if (effDist >= MAX_LIGHT_DIST) return;
    v._effDist = effDist;
    v._sinY = sinY;
    v._cosY = cosY;
    litVehicles[litVehicleCount++] = v;
  }

  function renderCar(c) {
    const rotY = c.yaw + c.yawOffset;
    const sinY = Math.sin(rotY);
    const cosY = Math.cos(rotY);
    const spec = 车身规格表[c.bodyType];
    spinWheels(c, sinY, cosY, spec.wheelRadius);
    if (hasView && !visible(c.x, c.z, 18)) return;

    const 距焦 = Math.hypot(c.x - focusX, c.z - focusZ);
    const near = 距焦 < 载具LOD距离阈值米.近景;
    const bodyInst = bodies[c.bodyType][取载具LOD档(距焦)];
    const slot = bodyInst.count++;
    const 车高 = 取地面高(c.x, c.z);

    dummy.position.set(c.x, 车高, c.z);
    dummy.rotation.set(c.pitch, rotY, c.roll, 'YXZ');
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    bodyInst.setMatrixAt(slot, dummy.matrix);
    if (c.isPolice) {
      const lb = policeLightbars[c.bodyType];
      if (lb) lb.setMatrixAt(policeDrawn[c.bodyType]++, dummy.matrix);
    }

    const L = lampState(c);
    carAttributes.write(bodyInst, slot, c.paint, L[0], L[1], L[2], c.style);

    const visIdx = visibleCars++;
    const [shadowW, shadowL, shadowZ] = bodies[c.bodyType].shadow;
    dummy.rotation.set(0, rotY, 0, 'YXZ');
    dummy.position.set(c.x + sinY * shadowZ, 车高 + 0.018, c.z + cosY * shadowZ);
    dummy.scale.set(shadowW, 1.0, shadowL);
    dummy.updateMatrix();
    carShadowInst.setMatrixAt(visIdx, dummy.matrix);
    considerLit(c, sinY, cosY);

    if (near) {
      const wi = wheelCars * 2;
      const ws = carWheelStyles.array;
      if (ws[wi] !== c.style || ws[wi + 1] !== c.style) {
        ws[wi] = ws[wi + 1] = c.style;
        dirtyWheelStyles = true;
      }
      placeWheels(c, wheelCars++, rotY, c.roll, spec.wheelRadius, spec.wheelX, spec.wheelZ, carWheelLeftInst, carWheelRightInst, 0.35, 车高);
    }
  }

  function renderBus(b) {
    const rotY = b.yaw + b.yawOffset;
    const sinY = Math.sin(rotY);
    const cosY = Math.cos(rotY);
    spinWheels(b, sinY, cosY, 公交规格.wheelRadius);
    if (hasView && !visible(b.x, b.z, 22)) return;

    const i = visibleBuses++;
    const 车高 = 取地面高(b.x, b.z);
    dummy.position.set(b.x, 车高 + 0.018, b.z);
    dummy.rotation.set(0, rotY, 0, 'YXZ');
    dummy.scale.set(2.92, 1.0, 12.4);
    dummy.updateMatrix();
    busShadowInst.setMatrixAt(i, dummy.matrix);

    dummy.position.set(b.x, 车高, b.z);
    dummy.rotation.set(b.pitch, rotY, b.roll, 'YXZ');
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    busBodyInst.setMatrixAt(i, dummy.matrix);
    busHeaderInst.setMatrixAt(i, dummy.matrix);
    busStates.array.set(lampState(b), i * 4);
    busStates.array[i * 4 + 3] = (b.variant ?? i) + 1;
    considerLit(b, sinY, cosY);

    placeWheels(b, i, rotY, 0, 公交规格.wheelRadius, 公交规格.wheelX, 公交规格.wheelZ, busWheelLeftInst, busWheelRightInst, 公交规格.wheelRadius, 车高);
  }

  function smoothDistFade(d, start, end) {
    const t = clamp((end - d) / (end - start), 0, 1);
    return t * t * (3 - 2 * t);
  }

  function updateTrafficLights() {
    litVehicles.length = litVehicleCount;
    if (litVehicleCount > 1) {
      litVehicles.sort(按有效距离);
    }

    const glow = 城市统一量 && 城市统一量.uInteriorGlow ? 城市统一量.uInteriorGlow.value : 0.48;
    const 灯态 = 计算车辆灯光({ 夜间或雨天: 环境.开灯, 时刻秒: clock });
    const 光晕倍率 = 1 + 取车辆光晕(环境.档位) * 车灯光晕倍率上限;
    const beamScale = 灯态.近光
      ? Math.min(1, Math.max(灯态.发光强度, 前照灯光束缩放(glow))) * 光晕倍率
      : 前照灯光束缩放(glow);
    const tailScale = clamp(0.18 + glow * 0.66, 0.24, 1.22);

    const maxDualVehicles = HEADLIGHT_POOL_SIZE >> 1;
    const vehCutoff = litVehicleCount > maxDualVehicles
      ? Math.min(MAX_LIGHT_DIST, litVehicles[maxDualVehicles]._effDist)
      : MAX_LIGHT_DIST;
    let spotUsed = 0;
    if (beamScale > 0.001) {
      for (let i = 0; i < litVehicleCount && spotUsed + 2 <= HEADLIGHT_POOL_SIZE; i++) {
        const v = litVehicles[i];
        const fade = smoothDistFade(v._effDist, vehCutoff * 0.62, vehCutoff);
        if (fade <= 0.001) continue;
        const spec = v.bus ? 公交规格 : 车身规格表[v.bodyType];
        const fullReach = 前照灯配置.distance;
        let maxReach = fullReach;
        if (player.active && v.pAhead > 0 && v.pAhead < 30) {
          const latWeight = smoothDistFade(Math.abs(v.pRight), 2.2, 5.5);
          const clampedReach = Math.max(4.5, v.pAhead - player.halfL - 1.5);
          maxReach = fullReach + (clampedReach - fullReach) * latWeight;
        }

        const baseInt = (v.bus ? 前照灯配置.busIntensity : 前照灯配置.intensity) * beamScale * fade;
        dummy.position.set(v.x, 取地面高(v.x, v.z), v.z);
        dummy.rotation.set(v.pitch, v.yaw + v.yawOffset, v.roll, 'YXZ');
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();
        for (let side = -1; side <= 1; side += 2) {
          const spot = headlightPool[spotUsed++];
          布置车辆前照灯(spot, spec, side, dummy.matrix);
          spot.distance = maxReach;
          spot.intensity = baseInt;
        }
      }
    }
    停放前照灯(headlightPool, spotUsed);

    let policeLightsUsed = 0;
    for (let i = 0; i < litVehicleCount && policeLightsUsed < POLICE_LIGHT_POOL_SIZE; i++) {
      const v = litVehicles[i];
      if (!v.isPolice || v._effDist >= 88) continue;
      const fade = smoothDistFade(v._effDist, 52, 88);
      if (fade <= 0.001) continue;
      const wave = Math.sin((clock + v.blinkPhase) * Math.PI * 6.0);
      const redPhase = wave >= 0;
      const pulse = 0.35 + 0.65 * Math.abs(wave);
      const side = redPhase ? -0.36 : 0.36;
      const pt = policeLightPool[policeLightsUsed++];
      pt.color.setHex(redPhase ? 0xff1828 : 0x1868ff);
      pt.position.set(v.x + side * v._cosY - 0.25 * v._sinY, 取地面高(v.x, v.z) + (v.bodyType === 'suv' ? 2.05 : 1.85), v.z - side * v._sinY - 0.25 * v._cosY);
      pt.distance = 12.0;
      pt.intensity = 42.0 * tailScale * fade * pulse;
    }
    for (let i = policeLightsUsed; i < POLICE_LIGHT_POOL_SIZE; i++) {
      const pt = policeLightPool[i];
      pt.intensity = 0;
      pt.position.set(0, -1000, 0);
    }
  }

  function updateSparks(dt) {
    let count = 0;
    for (let s = 0; s < MAX_SPARKS; s++) {
      const sp = sparks[s];
      if (sp.life > 0) {
        sp.life -= dt;
        sp.vy -= 22.0 * dt;
        sp.x += sp.vx * dt;
        sp.y += sp.vy * dt;
        sp.z += sp.vz * dt;
        if (sp.y < 0.03) {
          sp.y = 0.03;
          sp.vy = Math.abs(sp.vy) * 0.45;
          sp.vx *= 0.78;
          sp.vz *= 0.78;
        }
        const tLife = Math.max(0, sp.life / sp.maxLife);
        const spdXZ = Math.hypot(sp.vx, sp.vz) || 0.001;
        const yawSp = Math.atan2(sp.vx, sp.vz);
        const pitchSp = -Math.atan2(sp.vy, spdXZ);
        dummy.position.set(sp.x, sp.y, sp.z);
        dummy.rotation.set(pitchSp, yawSp, 0, 'YXZ');
        dummy.scale.set(tLife, tLife, Math.max(0.4, Math.min(2.2, spdXZ * 0.16)) * tLife);
        dummy.updateMatrix();
        sparkInst.setMatrixAt(count++, dummy.matrix);
      }
    }
    sparkInst.visible = count > 0 || updates <= 2;
    if (count === 0 && updates <= 2) sparkInst.setMatrixAt(count++, zero);
    sparkInst.count = count;
    if (count > 0) flagRange(sparkInst.instanceMatrix, count);
  }

  let lastFocusX = Infinity;
  let lastFocusZ = Infinity;
  let vehicleCursor = 0;
  let trafficDensity = 1;
  let 环境系数 = 1;
  const 环境 = { 雨量: 0, 夜间系数: 0, 时段: '白天', 区域: '住宅区', 档位: 'medium', 开灯: false };
  let 行人环境区域 = null;
  let 行人环境时段 = null;
  let 行人环境雨量千分 = -1;
  let 事故点 = null;
  let 事故剩余秒 = 0;

  function update(dt, elapsed, focusPos = null, playerEntity = null, activeMode = 'car', camera = null) {
    const 交通起 = performance.now();
    const 车流阶梯 = 帧预算.阶梯级('车流');
    clock = elapsed;
    if (事故剩余秒 > 0) {
      事故剩余秒 -= dt;
      if (事故剩余秒 <= 0) 事故点 = null;
    }
    avePhase = 信号灯相位(elapsed, true);
    stPhase = 信号灯相位(elapsed, false);
    aveWalk = 行人过街信号(elapsed, true);
    stWalk = 行人过街信号(elapsed, false);
    focusX = focusPos ? focusPos.x : 0;
    focusZ = focusPos ? focusPos.z : 140;
    const jump = Math.hypot(focusX - lastFocusX, focusZ - lastFocusZ) > 140;
    lastFocusX = focusX;
    lastFocusZ = focusZ;
    refreshNear();
    updateView(camera);

    player.active = Boolean(playerEntity && activeMode !== 'helicopter' && Number.isFinite(playerEntity.position.y) && playerEntity.position.y - 取地面高(playerEntity.position.x, playerEntity.position.z) < 2.6);
    if (playerEntity) {
      const heading = playerEntity.heading || 0;
      const speed = playerEntity.speed || 0;
      player.entity = playerEntity;
      player.x = playerEntity.position.x;
      player.z = playerEntity.position.z;
      player.fx = Math.sin(heading);
      player.fz = Math.cos(heading);
      let turned = heading - player.heading;
      turned -= Math.round(turned / (Math.PI * 2)) * Math.PI * 2;
      player.yawRate = playerEntity.angularVel ?? (dt > 0 ? turned / dt : 0);
      player.heading = heading;
      player.vx = player.fx * speed + (playerEntity.vx || 0);
      player.vz = player.fz * speed + (playerEntity.vz || 0);
    }
    player.halfW = activeMode === 'cyclist' ? 0.35 : activeMode === 'person' ? 0.32 : 0.86;
    player.halfL = activeMode === 'cyclist' ? 0.85 : activeMode === 'person' ? 0.32 : 2.18;

    let budget = jump ? 跳变重排上限.车辆 : Math.max(1, 4 - 车流阶梯.级 * 2);
    const 重排预算毫秒 = 帧预算.配额('车流');
    const 重排起 = performance.now();
    for (let scanned = 0; scanned < vehicles.length && budget > 0; scanned++) {
      if (performance.now() - 重排起 > 重排预算毫秒) break;
      const v = vehicles[vehicleCursor];
      vehicleCursor = (vehicleCursor + 1) % vehicles.length;
      const d = v.edge ? Math.hypot(v.x - focusX, v.z - focusZ) : Infinity;
      if (v.edge && !v.预约 && v.slot >= Math.floor(vehicles.length * trafficDensity)) { v.edge = null; continue; }
      if (d <= (jump ? NEAR_RADIUS : VEHICLE_RADIUS)) continue;
      budget--;
      spawnVehicle(v, jump ? 0 : 100, NEAR_RADIUS, !jump);
    }
    buildOccupancy();
    玩家在车道 = false;
    for (const m of bodyMeshes) m.count = 0;
    dirtyWheelStyles = false;
    litVehicleCount = 0;
    wheelCars = 0;
    visibleCars = 0;
    policeDrawn.sedan = 0;
    policeDrawn.suv = 0;
    visibleBuses = 0;
    for (let i = 0; i < vehicles.length; i++) {
      const v = vehicles[i];
      if (!v.edge) continue;
      if (!v.move) { v.edge = null; continue; }
      if (v.抢车隐藏) {
        if (clock > v.抢车隐藏到) 移除街车(v, false);
        continue;
      }

      v.prevX = v.x;
      v.prevZ = v.z;
      relateToPlayer(v);
      if (v.预约 && v.预约.阶段 === '前往') {
        if (!v.预约.建立毫秒) v.预约.建立毫秒 = Date.now();
        else if (Date.now() - v.预约.建立毫秒 > 90000) { 清预约(v); continue; }
        v.预约停等 = v.speed < 1 && !(v.gap < 60);
        if (!v.预约.调度毫秒) {
          v.预约.调度毫秒 = Date.now();
          try { 派车落位(v); } catch (调度错误) { console.error('GTA6_RIDE_PLACE_FAILED', 调度错误 && 调度错误.stack ? 调度错误.stack : 调度错误); }
        }
        if (!v.预约.路线 && v.edge) {
          const 目标边 = 预约就近边(edges, v.预约.目标.x, v.预约.目标.z);
          if (目标边) v.预约.路线 = 预约找路径(v.edge, 目标边, (e) => e.moves.map((m) => m.to));
        }
      }
      if (v.预约 && v.预约.阶段 === '前往' && 预约到位(v, v.预约.目标)) v.预约 = { ...v.预约, 阶段: '停车' };
      const 距焦 = Math.hypot(v.x - focusX, v.z - focusZ);
      if (车流阶梯.级 < 2 || 距焦 < 420) react(v, dt);
      const 基间隔 = 决策间隔帧(距焦);
      const 间隔 = 基间隔 <= 1 ? 1 : Math.min(64, 基间隔 * (基间隔 <= 4 ? 车流阶梯.中距倍率 : 车流阶梯.远距倍率));
      v.决策帧 = (v.决策帧 + 1) % 间隔;
      drive(v, dt, jump || v.决策帧 === 0);
      locate(v);
      knock(v, dt);
      pose(v, dt);
    }
    if (player.active) {
      for (const v of vehicles) if (v.edge && !v.抢车隐藏) collideWithPlayer(v, dt);
    }
    collideTraffic();
    推进鸣笛按住();
    推进玩家路权(dt);
    上报街面观察(玩家路权等级, 玩家路权秒);
    for (const v of vehicles) {
      if (!v.edge || v.抢车隐藏) continue;
      if (v.bus) renderBus(v);
      else renderCar(v);
    }
    const hideEmpty = ++updates > 2;
    for (const m of bodyMeshes) {
      const n = m.count;
      m.visible = n > 0 || !hideEmpty;
      if (n === 0) {
        if (!hideEmpty) {
          m.setMatrixAt(0, zero);
          m.count = 1;
          flagRange(m.instanceMatrix, 1);
        }
        continue;
      }
      carAttributes.upload(m, n);
    }
    carAttributes.clear();
    syncInst(carWheelLeftInst, wheelCars * 2, hideEmpty);
    syncInst(carWheelRightInst, wheelCars * 2, hideEmpty);
    if (dirtyWheelStyles && wheelCars > 0) flagRange(carWheelStyles, wheelCars * 2);
    syncInst(policeLightbars.sedan, policeDrawn.sedan, hideEmpty);
    syncInst(policeLightbars.suv, policeDrawn.suv, hideEmpty);
    syncInst(carShadowInst, visibleCars, hideEmpty);
    syncInst(busBodyInst, visibleBuses, hideEmpty);
    syncInst(busHeaderInst, visibleBuses, hideEmpty);
    syncInst(busWheelLeftInst, visibleBuses * 2, hideEmpty);
    syncInst(busWheelRightInst, visibleBuses * 2, hideEmpty);
    syncInst(busShadowInst, visibleBuses, hideEmpty);
    if (visibleBuses > 0) flagRange(busStates, visibleBuses);
    updateTrafficLights();

    gatherMovers(dt, playerEntity, activeMode);
    const 雨量千分 = Math.round(环境.雨量 * 1000);
    if (环境.区域 !== 行人环境区域 || 环境.时段 !== 行人环境时段 || 雨量千分 !== 行人环境雨量千分) {
      行人环境区域 = 环境.区域;
      行人环境时段 = 环境.时段;
      行人环境雨量千分 = 雨量千分;
      pedestrianSystem.设置行人环境({ 区域: 环境.区域, 时段: 环境.时段, 雨量: 环境.雨量 });
    }
    帧预算.记账('车流', performance.now() - 交通起, true);
    const 行人起 = performance.now();
    pedestrianSystem.update(dt, elapsed, focusX, focusZ, jump, hasView, activeMode);
    帧预算.记账('行人', performance.now() - 行人起, true);
    for (const mesh of pedestrianSystem.meshes) mesh.visible = false;
    const 外观起 = performance.now();
    realPedestrians.更新(pedestrianSystem.peds, camera, dt, 帧预算.阶梯级('行人外观').外观远槽);
    帧预算.记账('行人外观', performance.now() - 外观起, true);
    feelFallen(playerEntity);

    if (playerEntity && playerEntity.lastCollisionSpark) {
      const bs = playerEntity.lastCollisionSpark;
      spawnCollisionSparks(bs.x, bs.y, bs.z, bs.nx, bs.nz, bs.speed);
      playerEntity.lastCollisionSpark = null;
    }
    updateSparks(dt);
    推进司机们(dt);
  }

  return {
    group,
    update,
    setCollisionListener,
    setEnvironment(雨量, 夜间系数, 环境输入 = {}) {
      const 雨 = Number(雨量) || 0;
      const 夜 = Number(夜间系数) || 0;
      环境系数 = 速度环境系数(雨, 夜);
      环境.雨量 = Math.max(0, Math.min(1, 雨));
      环境.夜间系数 = Math.max(0, Math.min(1, 夜));
      if (typeof 环境输入.时段 === 'string' && 环境输入.时段) 环境.时段 = 环境输入.时段;
      if (typeof 环境输入.区域 === 'string' && 环境输入.区域) 环境.区域 = 环境输入.区域;
      if (画质档序.includes(环境输入.档位)) 环境.档位 = 环境输入.档位;
      环境.开灯 = 按天气自动开灯(环境.时段, 环境.雨量) || 环境.夜间系数 >= 夜间开灯系数阈值;
    },
    报告事故(x, z) {
      const 横 = Number(x), 纵 = Number(z);
      if (!Number.isFinite(横) || !Number.isFinite(纵)) return;
      事故点 = { x: 横, z: 纵 };
      事故剩余秒 = 事故持续秒;
    },
    setDensity(value, 行人密度) {
      trafficDensity = Math.max(0.05, Math.min(1, Number(value) || 1));
      const 指定 = Number(行人密度);
      const 行人目标 = Number.isFinite(指定) ? 指定 : trafficDensity * 1.6;
      pedestrianSystem.setDensity(Math.max(0.1, Math.min(2, 行人目标)));
    },
    cars,
    buses,
    peds: pedestrianSystem.peds,
    fallen: pedestrianSystem.fallen,
    setWorld(w) {
      if (w && typeof w.ground === 'function') 取地面高 = w.ground;
      pedestrianSystem.setWorld(w);
    },
    行人外观统计: () => ({ 槽: realPedestrians.槽.length, 可见: realPedestrians.可见槽 }),
    network,
    街面射击,
    取可接管车辆,
    街面状态
  };
}

const HWY_DRIVER = { a: 1.6, b: 2.8, T: 1.3, s0: 3.0 };
const HWY_CAR_LEN = 4.6;
const HWY_NEAR_LOD = 170;
const HWY_MID_LOD = 450;
const HWY_FAR_CULL = 1600;
const HWY_RAMP = 32; 
const HWY_BOX_RUN = 16; 

function 创建高速车流(scene, lanes) {
  const group = new THREE.Group();
  group.name = 'HighwayTraffic';
  let 取地面高 = () => 0;
  scene.add(group);
  const KINDS = Object.keys(CAR_KINDS);
  const 高速涂装项 = (项) => ({ hex: 项.漆色, style: 汽车风格码({ livery: 项.涂装, metallic: 项.金属, trim: 项.饰条, wheel: 项.轮毂 }) });
  const PALETTES = Object.fromEntries([
    ...Object.entries(街面涂装表).map(([族, 表]) => [族, 表.map(高速涂装项)]),
    ['taxi', 出租涂装.map(高速涂装项)]
  ]);
  const rand = 最小标准随机(20240917);
  let highwayDensity = 1;

  const cars = [];
  const counts = Object.fromEntries(KINDS.map((kind) => [kind, 0]));
  for (const lane of lanes) {
    const P = lane.pts.map((p) => (p.isVector3 ? p : new THREE.Vector3(p.x, p.y ?? 0, p.z)));
    lane.pts = P;
    lane.cum = [0];
    for (let i = 1; i < P.length; i++) lane.cum.push(lane.cum[i - 1] + P[i].distanceTo(P[i - 1]));
    lane.len = lane.cum[P.length - 1];
    lane.yaw = P.map((p, i) => {
      const a = P[Math.max(0, i - 1)];
      const b = P[Math.min(P.length - 1, i + 1)];
      return Math.atan2(b.x - a.x, b.z - a.z);
    });
    lane.box = [];
    for (let s = 0; s + 1 < P.length; s += HWY_BOX_RUN) {
      const run = P.slice(s, Math.min(P.length, s + HWY_BOX_RUN + 1));
      lane.box.push(Math.min(...run.map((p) => p.x)), Math.max(...run.map((p) => p.x)), Math.min(...run.map((p) => p.z)), Math.max(...run.map((p) => p.z)));
    }
    lane.cars = [];
    for (let u = rand() * 30; u < lane.len - 12; u += 24 + rand() * 50) {
      const h = rand();
      const kind = h < 0.2 ? 'taxi' : h < 0.56 ? 'sedan' : h < 0.82 ? 'suv' : h < 0.89 ? 'minivan' : h < 0.95 ? 'pickup' : 'van';
      const entry = PALETTES[kind][Math.floor(rand() * PALETTES[kind].length)];
      const col = new THREE.Color(entry.hex);
      const spec = 车身规格表[kind];
      const car = {
        lane, kind, u, slot: cars.length, v: lane.speed, acc: 0, seg: 0,
        placed: false, x: 0, y: -1000, z: 0, yaw: 0,
        len: spec.zFront - spec.zRear, engine: CAR_KINDS[kind].engine,
        col: [Math.fround(col.r), Math.fround(col.g), Math.fround(col.b)],
        style: 并入汽车种子(entry.style, cars.length * 97 + 29)
      };
      lane.cars.push(car);
      cars.push(car);
      counts[kind]++;
    }
  }

  const meshes = {};
  for (const kind of KINDS) {
    const spec = 车身规格表[kind];
    const n = Math.max(1, counts[kind]);
    meshes[kind] = [0, 1, 2].map((lod) => {
      const geo = lod === 2 ? 构建汽车代理几何体(spec) : 构建汽车几何体(spec, lod === 0);
      geo.setAttribute('paintColor', new THREE.InstancedBufferAttribute(new Float32Array(n * 3), 3));
      geo.setAttribute('carState', new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4));
      const mesh = new THREE.InstancedMesh(geo, 创建汽车放样材质(spec), n);
      mesh.count = 0;
      mesh.frustumCulled = false;
      mesh.castShadow = lod === 0;
      mesh.receiveShadow = true;
      group.add(mesh);
      return mesh;
    });
  }

  const flarePos = new Float32Array(cars.length * 4 * 4); 
  const flareCol = new Float32Array(cars.length * 4 * 4); 
  const flareGeo = new THREE.PlaneGeometry(1, 1);
  flareGeo.setAttribute('flarePos', new THREE.InstancedBufferAttribute(flarePos, 4));
  flareGeo.setAttribute('flareCol', new THREE.InstancedBufferAttribute(flareCol, 4));
  const flares = new THREE.Mesh(flareGeo, 创建车灯光斑材质());
  flares.name = 'HighwayLampFlares';
  flares.frustumCulled = false;
  flares.visible = false;
  flares.renderOrder = 2;
  group.add(flares);
  let flareCount = 0;

  const HWY_SPOT_POOL = 28;
  const HWY_LIGHT_DIST = 105;
  const HWY_LIGHT_DIST_SQ = HWY_LIGHT_DIST * HWY_LIGHT_DIST;
  const hwyLightsGroup = new THREE.Group();
  hwyLightsGroup.name = 'HighwayClusteredLights';
  group.add(hwyLightsGroup);

  const hwySpotPool = 创建车灯光池(hwyLightsGroup, HWY_SPOT_POOL);
  const hwyLitCars = [];
  let hwyLitCount = 0;
  function addFlare(px, py, pz, size, r, g, b) {
    const o = flareCount * 4;
    flarePos[o] = px;
    flarePos[o + 1] = py;
    flarePos[o + 2] = pz;
    flarePos[o + 3] = size;
    const k = flareCount * 4;
    flareCol[k] = r;
    flareCol[k + 1] = g;
    flareCol[k + 2] = b;
    flareCount++;
  }
  const flareFacing = (f) => { const t = Math.min(1, Math.max(0, (f + 0.3) / 0.9)); return t * t * (3 - 2 * t); };

  const D = HWY_DRIVER;
  const brakeTerm = 2 * Math.sqrt(D.a * D.b);
  const ease = (x) => { const t = Math.min(1, Math.max(0, x / HWY_RAMP)); return t * t * (3 - 2 * t); };
  const easeSlope = (x) => { if (x <= 0 || x >= HWY_RAMP) return 0; const t = x / HWY_RAMP; return (6 * t * (1 - t)) / HWY_RAMP; };
  const m4 = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const euler = new THREE.Euler(0, 0, 0, 'YXZ');
  const pos = new THREE.Vector3();
  const ONE = new THREE.Vector3(1, 1, 1);
  const fwd = new THREE.Vector3();
  const carAttributes = createCarAttributes();
  let updates = 0;

  function playerInLane(lane, pl) {
    const B = lane.box;
    const P = lane.pts;
    for (let r = 0; r < B.length; r += 4) {
      if (pl.x < B[r] - 3 || pl.x > B[r + 1] + 3 || pl.z < B[r + 2] - 3 || pl.z > B[r + 3] + 3) continue;
      const end = Math.min(P.length - 1, (r / 4 + 1) * HWY_BOX_RUN);
      for (let i = (r / 4) * HWY_BOX_RUN; i < end; i++) {
        if (P[i].y < -1 && P[i + 1].y < -1) continue;
        const ax = P[i].x, az = P[i].z;
        const sx = P[i + 1].x - ax, sz = P[i + 1].z - az;
        const horizontalLengthSq = sx * sx + sz * sz;
        if (horizontalLengthSq === 0) continue;
        const L = lane.cum[i + 1] - lane.cum[i];
        const t = ((pl.x - ax) * sx + (pl.z - az) * sz) / horizontalLengthSq;
        if (t < 0 || t > 1) continue;
        const y = P[i].y + (P[i + 1].y - P[i].y) * t + 取地面高(ax, az);
        if (Math.abs(pl.y - y) >= 2.6) continue;
        if (Math.abs((pl.z - az) * sx - (pl.x - ax) * sz) / Math.sqrt(horizontalLengthSq) < 2.0) {
          return { u: lane.cum[i] + t * L, v: Math.max(0, ((pl.vx * sx + pl.vz * sz) / horizontalLengthSq) * L) };
        }
      }
    }
    return null;
  }

  function update(dt, camera, entity, mode) {
    const pl = entity && mode !== 'helicopter' ? {
      x: entity.position.x, y: entity.position.y, z: entity.position.z,
      vx: Math.sin(entity.heading || 0) * (entity.speed || 0) + (entity.vx || 0),
      vz: Math.cos(entity.heading || 0) * (entity.speed || 0) + (entity.vz || 0)
    } : null;
    for (const lane of lanes) {
      const list = lane.cars;
      const n = list.length;
      const pIn = pl ? playerInLane(lane, pl) : null;
      for (let k = 0; k < n; k++) {
        const c = list[k];
        let gap = Infinity;
        let dv = 0;
        if (n > 1) {
          const lead = list[(k + 1) % n];
          gap = lead.u - c.u;
          if (gap < 0) gap += lane.len;
          gap -= (c.len + lead.len) / 2;
          dv = c.v - lead.v;
        }
        if (pIn && pIn.u > c.u) {
          const playerGap = pIn.u - c.u - (c.len + HWY_CAR_LEN) / 2;
          if (playerGap < gap) {
            gap = playerGap;
            dv = c.v - pIn.v;
          }
        }
        const sStar = D.s0 + Math.max(0, c.v * D.T + (c.v * dv) / brakeTerm);
        c.acc = Math.max(-9, D.a * (1 - (c.v / lane.speed) ** 4 - (sStar / Math.max(gap, 0.1)) ** 2));
      }
      for (const c of list) {
        c.v = Math.max(0, c.v + c.acc * dt);
        c.u += c.v * dt;
        if (c.u >= lane.len) {
          c.u -= lane.len;
          c.seg = 0;
        }
      }
    }

    const cam = camera.position;
    camera.getWorldDirection(fwd);
    for (const kind of KINDS) for (const mesh of meshes[kind]) mesh.count = 0;
    const flaresOn = 城市统一量.uInteriorGlow.value > 0.65;
    const pxAt1m = (2 * Math.tan(((camera.fov || 55) * Math.PI) / 360)) / Math.max(360, window.innerHeight || 800);
    flareCount = 0;
    hwyLitCount = 0;
    for (const c of cars) {
      if (c.slot >= Math.floor(cars.length * highwayDensity)) { c.placed = false; continue; }
      const lane = c.lane;
      const cum = lane.cum;
      while (c.seg < cum.length - 2 && cum[c.seg + 1] < c.u) c.seg++;
      const i = c.seg;
      const segLen = cum[i + 1] - cum[i];
      const t = Math.min(1, Math.max(0, (c.u - cum[i]) / segLen));
      const a = lane.pts[i];
      const b = lane.pts[i + 1];
      const x = a.x + (b.x - a.x) * t;
      const z = a.z + (b.z - a.z) * t;
      const toEnd = lane.len - c.u;
      const dip = lane.地表 === true ? Infinity : c.u < toEnd ? c.u : toEnd;
      const y = a.y + (b.y - a.y) * t - 2.4 * (1 - ease(dip)) + 取地面高(x, z);
      let dYaw = lane.yaw[i + 1] - lane.yaw[i];
      if (dYaw > Math.PI) dYaw -= Math.PI * 2;
      else if (dYaw < -Math.PI) dYaw += Math.PI * 2;
      const yaw = lane.yaw[i] + dYaw * t;
      c.x = x;
      c.y = y;
      c.z = z;
      c.yaw = yaw;
      c.placed = true;
      const dx = x - cam.x;
      const dz = z - cam.z;
      const dy = y - cam.y;
      const d2 = dx * dx + dy * dy + dz * dz;
      if (d2 > HWY_FAR_CULL * HWY_FAR_CULL) continue;
      const lod = d2 < HWY_NEAR_LOD * HWY_NEAR_LOD ? 0 : d2 < HWY_MID_LOD * HWY_MID_LOD ? 1 : 2;
      if (lod > 0 && dx * fwd.x + dz * fwd.z < -40) continue;
      if (y < -3.6) continue; 
      const slope = (b.y - a.y) / segLen + 2.4 * easeSlope(dip) * (c.u < toEnd ? 1 : -1);
      euler.set(-Math.atan(slope), yaw, 0);
      q.setFromEuler(euler);
      m4.compose(pos.set(x, y, z), q, ONE);
      const mesh = meshes[c.kind][lod];
      const slot = mesh.count++;
      m4.toArray(mesh.instanceMatrix.array, slot * 16);
      carAttributes.write(mesh, slot, c.col, c.acc < -1.2 ? 1 : 0, 0, 0, c.style);

      if (d2 < HWY_LIGHT_DIST_SQ && dip > 1) {
        const effDist = 前照灯距离(Math.sqrt(d2), dx * fwd.x + dz * fwd.z);
        if (effDist < HWY_LIGHT_DIST) {
          c._effDist = effDist;
          c._mesh = mesh;
          c._slot = slot;
          hwyLitCars[hwyLitCount++] = c;
        }
      }

      if (!flaresOn || d2 < 1600 || dip < 1) continue;
      const d = Math.sqrt(d2);
      const sy = Math.sin(yaw);
      const cy = Math.cos(yaw);
      const facing = -(dx * sy + dz * cy) / d;
      const k = (Math.min(1, (d - 40) / 80) / (1 + (d / 2000) ** 2)) * ease(dip);
      const size = Math.max(0.6, d * pxAt1m * 3);
      const spec = 车身规格表[c.kind];
      for (let e = 0; e < 2; e++) {
        const front = e === 0;
        const w = k * (0.3 + 0.7 * flareFacing(front ? facing : -facing));
        const lz = front ? spec.zFront + 0.3 : spec.zRear - 0.3;
        const ly = y + (front ? spec.lamps[0] : spec.lamps[1]);
        for (let s = -1; s <= 1; s += 2) {
          const lx = s * spec.lampX[front ? 0 : 1];
          if (front) addFlare(x + lx * cy + lz * sy, ly, z - lx * sy + lz * cy, size, 4.4 * w, 4.1 * w, 3.6 * w);
          else addFlare(x + lx * cy + lz * sy, ly, z - lx * sy + lz * cy, size, 3.4 * w, 0.16 * w, 0.1 * w);
        }
      }
    }
    const hideEmpty = ++updates > 2;
    for (const kind of KINDS) {
      for (const mesh of meshes[kind]) {
        const n = mesh.count;
        mesh.visible = n > 0 || !hideEmpty;
        if (n > 0) carAttributes.upload(mesh, n);
      }
    }
    carAttributes.clear();
    flares.visible = flareCount > 0;
    flares.count = flareCount;
    if (flareCount > 0) {
      flagRange(flareGeo.attributes.flarePos, flareCount);
      flagRange(flareGeo.attributes.flareCol, flareCount);
    }

    hwyLitCars.length = hwyLitCount;
    if (hwyLitCount > 1) {
      hwyLitCars.sort(按有效距离);
    }
    const glow = 城市统一量 && 城市统一量.uInteriorGlow ? 城市统一量.uInteriorGlow.value : 0.48;
    const beamScale = 前照灯光束缩放(glow);
    const maxHwyVeh = HWY_SPOT_POOL >> 1;
    const hwyCutoff = hwyLitCount > maxHwyVeh
      ? Math.min(HWY_LIGHT_DIST, hwyLitCars[maxHwyVeh]._effDist)
      : HWY_LIGHT_DIST;
    let spotUsed = 0;
    if (beamScale > 0.001) {
      for (let i = 0; i < hwyLitCount && spotUsed + 2 <= HWY_SPOT_POOL; i++) {
        const c = hwyLitCars[i];
        const t = clamp((hwyCutoff - c._effDist) / Math.max(1, hwyCutoff * 0.38), 0, 1);
        const fade = (t * t * (3 - 2 * t)) * ease(Math.min(c.u, c.lane.len - c.u));
        if (fade <= 0.001) continue;
        const spec = 车身规格表[c.kind];
        const baseInt = 前照灯配置.intensity * beamScale * fade;
        c._mesh.getMatrixAt(c._slot, m4);
        for (let side = -1; side <= 1; side += 2) {
          const spot = hwySpotPool[spotUsed++];
          布置车辆前照灯(spot, spec, side, m4);
          spot.intensity = baseInt;
        }
      }
    }
    停放前照灯(hwySpotPool, spotUsed);
  }

  return { group, update, setGround(fn) { if (typeof fn === 'function') 取地面高 = fn; }, setDensity(value) { highwayDensity = Math.max(0.05, Math.min(1, Number(value) || 1)); }, cars, lanes };
}

export { 创建交通系统, 创建高速车流 };
