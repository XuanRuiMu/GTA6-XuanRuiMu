import * as THREE from 'three/webgpu';
import { 取街块 } from './城市配置.js';
import { 创建行人路线 } from './行人路线.js';
import { 行人群, 行人骨架, 俯卧起身时序, 仰卧起身时序, 起身混合比例, 断肢池, 断肢码, 肢体挂点, 采样手势姿态, 手势时长秒, 是行人手势 } from './行人.js';
import { 布娃娃, 布娃娃关节点, 受击冲量 } from './布娃娃.js';
import { 取受击反应, 倒地时序 } from '../../../shared/domain/动画过渡.js';
import { 载具撞人参数, 扫掠撞人, 计算撞人反应 } from '../../../shared/domain/载具撞人领域.js';
import { 伪随机 } from './随机.js';
import { 射线命中行人, 街面命中参数 } from '../../../shared/domain/街面命中领域.js';
import { 线段穿体比例 } from './建筑碰撞.js';
import { 判定命中部位, 可见断肢 } from '../../../shared/domain/战斗领域.js';
import { 读取出血设置 } from './射击反馈.js';
import { 按上下文选行为, 是否打伞, 行人环境默认 } from '../../../shared/domain/行人外观表.js';
import { 行人反应参数, 选择行人反应, 反应冷却秒, 反应名额, 反应图标, 需要停留, 会逼近, 取行人性格, 让行判定, 行为优先级判定 } from '../../../shared/domain/行人反应领域.js';
import { 车道投影, 推进路权秒, 路权等级判定, 绕行横移 } from '../../../shared/domain/街面路权领域.js';
import { 街面叙事参数 } from '../../../shared/domain/街面叙事参数.js';
import { 挑衅参数, 挑衅反应判定, 挑衅分值, 挑衅半径米, 记恨推进, 三态判定, 三态保持秒, 台词可出, 台词键, 应升格, 是挑衅动作 } from '../../../shared/domain/挑衅领域.js';
import { 取文本 } from '../../locales/index.js';
import { 世界飘字 } from './世界飘字.js';
import { 帧预算, 跳变重排上限 } from './分帧调度.js';
import { 记录静默异常 } from '../../../shared/domain/静默异常.js';

const 让行参数 = 街面叙事参数.路权.让行;
const 逼近份额 = [1, 0.6, 0.3];

const NUM_PEDS = 480; 
const PED_BASE = 340;
const PED_RADIUS = 320;
const NEAR_RADIUS = 350;
const PED_SPAWN_DISTANCE = 150;
const PED_AVOID_INTERVAL = 0.12;
const clamp = (x, lo, hi) => Math.max(lo, Math.min(hi, x));

const HOTSPOTS = [
  [-532, 0, -630, -402, 140, 3.2], 
  [-357, 556, -288, 726, 150, 2.2], 
  [-760, 700, -700, 860, 140, 1.9], 
  [311, -67, 311, -67, 200, 1.9], 
  [-310, 82, -83, 82, 140, 1.5], 
  [0, -560, 0, -1180, 90, 1.8], 
  [-300, -560, -130, -640, 140, 1.6], 
  [-860, -1375, -860, -1375, 160, 1.4], 
  [-1135, 0, 470, 0, 45, 1.3], 
  [-860, 641, 155, 641, 45, 1.3], 
  [180, 1990, 300, 2210, 170, 1.9], 
  [29, 1566, 29, 1566, 170, 1.3], 
  [-20, 2870, -20, 2870, 170, 1.4], 
  [345, 3300, 305, 3950, 90, 1.7], 
  [-100, 3550, 400, 3700, 220, 1.3], 
  [-100, 4080, 1050, 4225, 60, 1.4], 
  [650, 4250, 650, 4250, 220, 1.5], 
  [300, 5300, 300, 5300, 200, 1.3], 
  [-204, 5255, -204, 5255, 180, 1.3], 
  [265, 5753, 265, 5753, 220, 1.4], 
  [-900, -6723, 470, -6723, 50, 1.5] 
];
function crowdDensity(x, z) {
  let level = z < -5300 ? 0.7 : z < -1300 ? 0.75 : z > 750 ? 0.95 : 1.15; 
  if (x < -1250 || x > 900) level *= 0.85; 
  let boost = 0;
  for (const [x0, z0, x1, z1, reach, weight] of HOTSPOTS) {
    const sx = x1 - x0, sz = z1 - z0;
    const t = sx || sz ? clamp(((x - x0) * sx + (z - z0) * sz) / (sx * sx + sz * sz), 0, 1) : 0;
    const dx = x - x0 - sx * t, dz = z - z0 - sz * t;
    const u = 1 - (dx * dx + dz * dz) / (reach * reach);
    if (u > 0) boost = Math.max(boost, (weight - 1) * u * u);
  }
  return level * (1 + boost);
}
const roadBusyness = (e) => (e.axis === 'ave' || e.general ? 1.3 : e.half >= 7 ? 1.15 : 0.8);


export const 恐慌参数 = Object.freeze({
  触发半径: 15,
  传播半径: 9,
  传播跳数: 2,
  持续最短秒: 4,
  持续最长秒: 7,
  反应最短秒: 0.12,
  反应最长秒: 0.9,
  传播延迟最短秒: 0.25,
  传播延迟最长秒: 0.7,
  失控速度: 5.2,
  枪响冷却秒: 0.35,
  倒地半径: 12,
  折返冷却秒: 1.2
});

const 恐慌触发半径数 = Number(恐慌参数.触发半径);

export function 恐慌命中(事件X, 事件Z, 行人X, 行人Z, 半径 = 恐慌触发半径数) {
  const 距离 = Math.hypot(行人X - 事件X, 行人Z - 事件Z);
  return { 命中: 距离 <= 半径, 距离 };
}

export function 恐慌持续秒(种子, 距离, 半径 = 恐慌触发半径数) {
  const 近 = 1 - Math.min(1, Math.max(0, 距离 / Math.max(半径, 1e-3)));
  const 抖 = 伪随机(种子, 11);
  return 恐慌参数.持续最短秒 + (恐慌参数.持续最长秒 - 恐慌参数.持续最短秒) * (0.3 + 0.4 * 近 + 0.3 * 抖);
}

export function 恐慌逃离方向(ux, uz, 行人X, 行人Z, 事件X, 事件Z) {
  const 沿 = (行人X - 事件X) * ux + (行人Z - 事件Z) * uz;
  return 沿 >= 0 ? 1 : -1;
}

export function 恐慌阶段(现在, 起始, 结束) {
  if (!Number.isFinite(起始) || !Number.isFinite(结束) || !(结束 > 起始)) return '无';
  if (现在 < 起始) return '等待';
  if (现在 < 结束) return '恐慌';
  return '结束';
}

const 断肢命中有效期秒 = 0.25;
const 断肢尸上限 = 6;
const KNOCK_SPEED = 载具撞人参数.最低相对速度;
const LIE_MIN = 1.2, LIE_MAX = 6, LIE_LIMIT = 14;
const RAGDOLL_RANGE = 160;
const 射击受击参数 = Object.freeze({ 近距米: 25, 中距米: 60 });
const 受击部位映射 = Object.freeze({ 头: '头', 躯干: '胸', 腿: '腿', 手: '臂', 脚: '腿' });

function 射击力度(距离米) {
  const 距 = Number.isFinite(距离米) ? 距离米 : 0;
  if (距 <= 射击受击参数.近距米) return '重';
  if (距 <= 射击受击参数.中距米) return '中';
  return '轻';
}

function 创建行人系统(network, { player, nearEdges, nearSignals, mayCross, walkOn, visible, nearView, movers = [] }) {
  let clock = 0;
  let focusX = 0, focusZ = 140;
  let hasView = false;
  let pedRange = 0;
  let densityScale = 1;
  let pedCursor = 0;
  let mode = '';
  let frame = 0;
  let 寻路阶梯 = 帧预算.阶梯级('行人');

  for (const n of network.nodes) {
    n.walkers = []; 
    n.curb = []; 
  }

  const pedCrowd = new 行人群(NUM_PEDS);
  const 断肢池实例 = new 断肢池();
  const 断肢尸群 = new 行人群(断肢尸上限, { farDistance: Infinity });
  断肢尸群.meshes.forEach((网格, 序) => { 网格.name = `断肢尸群${序}`; });
  let 场景已挂 = false;
  let 事件编号 = 0;
  let 上次枪响 = Number.NEGATIVE_INFINITY;
  const peds = [];
  let 环境 = { ...行人环境默认 };
  for (let i = 0; i < NUM_PEDS; i++) {
    const female = 伪随机(i, 1) < 0.48;
    const hairRoll = 伪随机(i, 2);
    const 行为 = 按上下文选行为(环境.区域, 环境.时段, 环境.雨量, i);
    peds.push({
      placed: false,
      行为,
      打伞: 是否打伞({ 雨量: 环境.雨量 }),
      crossesStreets: i % 6 === 0, 
      x: 0,
      z: 0,
      ax: 0, 
      az: 0,
      ux: 0,
      uz: 1,
      len: 1,
      t: 0,
      dir: 1,
      node: null, 
      side: 0,
      coord: 0,
      line: 0, 
      waiting: false,
      walkDelay: 0.2 + 伪随机(i, 8) * 1.3,
      walkAt: -1,
      speed: 1.22 + (i % 5) * 0.1 + 伪随机(i, 3) * 0.08, 
      v: 0, 
      pause: 0,
      route: null,
      nextRoute: null,
      nextLeg: 0,
      goalX: 0,
      goalZ: 0,
      goalTime: 0,
      restTime: 0,
      socialTime: 0,
      conversation: null,
      avoidUntil: 0,
      avoidCheck: 0,
      avoidSpeed: 0,
      avoidT: 0,
      resumeDir: 0,
      让行: false,
      让行到: 0,
      让行秒: 0,
      让行绕行: false,
      让行横移: 0,
      让行横移目标: 0,
      让行横移上限: 0,
      注视偏航: 0,
      注视激活: false,
      shift: 0, 
      shiftTarget: 0,
      blocked: 0, 
      steerAt: 0, 
      steerRoom: Infinity, 
      steerCap: Infinity,
      busy: 1, 
      index: i,
      type: 'pedestrian',
      性格: 取行人性格(i),
      反应: null,
      反应冷却至: 0,
      反应中: false,
      三态: '正常',
      三态到: 0,
      挑衅分: 0,
      挑衅次数: 0,
      挑衅时刻: Number.NEGATIVE_INFINITY,
      台词数: 0,
      台词时刻: Number.NEGATIVE_INFINITY,
      挑衅走开到: Number.NEGATIVE_INFINITY,
      挑衅面向到: Number.NEGATIVE_INFINITY,
      手势: null,
      fall: null, 
      ragdoll: null,
      恐慌事件: 0,
      恐慌起始: 0,
      恐慌结束: 0,
      恐慌传播到: 0,
      恐慌激活: 0,
      恐慌X: 0,
      恐慌Z: 0,
      恐慌跳: 0,
      恐慌折返At: 0,
      断肢码: 0,
      最近命中: null,
      rig: new 行人骨架({
        seed: i * 1.6180339 + 0.13,
        female,
        scale: (female ? 0.91 : 0.97) + 伪随机(i, 4) * 0.1,
        girth: 0.9 + 伪随机(i, 5) * 0.24,
        hair: female ? (hairRoll < 0.68 ? 1 : 0.3 + hairRoll * 0.25) : hairRoll < 0.08 ? 1 : hairRoll * 0.35,
        armSwing: 0.75 + 伪随机(i, 6) * 0.5,
        stride: 0.94 + 伪随机(i, 7) * 0.12
      })
    });
  }

  const KERB = 1.6; 
  const pedRoutes = 创建行人路线(network, 取街块);
  const track = { ax: 0, az: 0, ux: 0, uz: 1, len: 1, node: null, side: 0, line: 0, route: null };

  function sidewalkTrack(e) {
    const choices = pedRoutes.along(e);
    if (!choices.length) return false;
    const route = choices[Math.floor(Math.random() * choices.length)];
    Object.assign(track, route, { route });
    return true;
  }

  function crosswalkTrack(n) {
    const choices = pedRoutes.across(n);
    if (!choices.length) return false;
    const route = choices[Math.floor(Math.random() * choices.length)];
    Object.assign(track, route, { route });
    return true;
  }

  const QUEUE_GAP = 0.62; 
  const curbNodes = [];
  const curbProgress = (p) => (p.dir > 0 ? p.t : p.len - p.t); 
  function nextCrossingLeg(p) {
    const route = p.nextRoute;
    if (!route) return null;
    for (let i = p.nextLeg; i < route.length; i++) {
      if (route[i].track.node) return route[i];
    }
    return null;
  }
  function atCurb(p) {
    const crossing = p.node ? null : nextCrossingLeg(p);
    const n = p.node || crossing?.track.node;
    if (!n || p.fall || (p.node && curbProgress(p) > KERB + 0.5) || p._curbNode === n) return;
    if (!n.curb.length) curbNodes.push(n);
    n.curb.push(p);
    p._curbNode = n;
  }
  function gatherCurbs() {
    for (const n of curbNodes) {
      for (let i = 0; i < n.curb.length; i++) n.curb[i]._curbNode = null;
      n.curb.length = 0;
    }
    curbNodes.length = 0;
    for (let i = 0; i < peds.length; i++) {
      const p = peds[i];
      if (p.placed) atCurb(p);
    }
  }

  const spawnWeights = [];
  const edgePeak = new Map();
  let spawnTotal = 0, spawnCount = -1, spawnFirst = null, spawnLast = null;
  let pedTarget = PED_BASE; 
  function refreshSpawnWeights() {
    if (nearEdges.length !== spawnCount || nearEdges[0] !== spawnFirst || nearEdges[nearEdges.length - 1] !== spawnLast) {
      spawnCount = nearEdges.length;
      spawnFirst = nearEdges[0];
      spawnLast = nearEdges[nearEdges.length - 1];
      spawnWeights.length = 0;
      spawnTotal = 0;
      let sidewalk = 0;
      for (const e of nearEdges) {
        const s = (focusX - e.sx) * e.dx + (focusZ - e.sz) * e.dz;
        const ox = e.sx + e.dx * s - focusX, oz = e.sz + e.dz * s - focusZ;
        const half = Math.sqrt(Math.max(0, NEAR_RADIUS * NEAR_RADIUS - ox * ox - oz * oz));
        const s0 = Math.max(0, s - half), s1 = Math.min(e.len, s + half);
        let peak = 0;
        const samples = Math.max(1, Math.ceil((s1 - s0) / 40));
        for (let k = 0; k <= samples; k++) {
          const sk = s0 + ((s1 - s0) * k) / samples;
          peak = Math.max(peak, crowdDensity(e.sx + e.dx * sk, e.sz + e.dz * sk));
        }
        edgePeak.set(e, peak);
        spawnTotal += Math.max(0, s1 - s0) * pedRoutes.share(e) * peak * roadBusyness(e);
        spawnWeights.push(spawnTotal);
        sidewalk += Math.max(0, s1 - s0) * pedRoutes.share(e);
      }
      pedTarget = Math.round(PED_BASE * densityScale * clamp(spawnTotal / Math.max(sidewalk, 1) / 1.2, 0.65, NUM_PEDS / PED_BASE));
    }
  }
  function spawnEdge() {
    refreshSpawnWeights();
    const r = Math.random() * spawnTotal;
    let lo = 0, hi = spawnWeights.length - 1;
    while (lo < hi) {
      const mid = (lo + hi) >> 1;
      if (spawnWeights[mid] < r) lo = mid + 1;
      else hi = mid;
    }
    return nearEdges[lo];
  }
  const densityAccepts = (e, x, z) => Math.random() * (edgePeak.get(e) || 1) <= crowdDensity(x, z);
  function crowdAt(x, z, r) {
    let count = 0;
    const cx = gridCol(x), cz = gridRow(z);
    for (let gz = Math.max(0, cz - 1); gz <= Math.min(GRID_N - 1, cz + 1); gz++) {
      for (let gx = Math.max(0, cx - 1); gx <= Math.min(GRID_N - 1, cx + 1); gx++) {
        for (let k = gridHead[gz * GRID_N + gx]; k >= 0; k = gridNext[k]) {
          const q = peds[k];
          if ((q.x - x) * (q.x - x) + (q.z - z) * (q.z - z) < r * r) count++;
        }
      }
    }
    return count;
  }

  function spawnPed(p, rMin, rMax, protectView) {
    const rMinSq = rMin * rMin, rMaxSq = rMax * rMax, gapSq = QUEUE_GAP * QUEUE_GAP;
    for (let attempt = 0; attempt < 10; attempt++) {
      const crosswalk = p.crossesStreets && nearSignals.length > 0 && attempt < 5;
      const edge = crosswalk || !nearEdges.length ? null : spawnEdge();
      const ok = crosswalk
        ? crosswalkTrack(nearSignals[Math.floor(Math.random() * nearSignals.length)])
        : !!edge && sidewalkTrack(edge);
      if (!ok) continue;
      const along = (focusX - track.ax) * track.ux + (focusZ - track.az) * track.uz;
      const minT = Math.max(0, along - rMax), maxT = Math.min(track.len, along + rMax);
      if (minT > maxT) continue;
      const t = crosswalk ? (Math.random() < 0.5 ? Math.random() * KERB : track.len - Math.random() * KERB) : minT + Math.random() * (maxT - minT);
      const x = track.ax + track.ux * t;
      const z = track.az + track.uz * t;
      const dx = x - focusX, dz = z - focusZ;
      const d2 = dx * dx + dz * dz;
      if (d2 < rMinSq || d2 > rMaxSq || (protectView && nearView(x, z, 2, PED_SPAWN_DISTANCE))) continue;
      if (player.active && (x - player.x) * (x - player.x) + (z - player.z) * (z - player.z) < 100) continue;
      if (!crosswalk && (!densityAccepts(edge, x, z) || crowdAt(x, z, 4) >= 2)) continue;
      if (crosswalk) {
        let crowded = false;
        const curb = track.node.curb;
        for (let i = 0; i < curb.length; i++) {
          const q = curb[i];
          if ((q.x - x) * (q.x - x) + (q.z - z) * (q.z - z) < gapSq) { crowded = true; break; }
        }
        if (crowded) continue;
      }
      if (p.conversation) endConversation(p.conversation);
      Object.assign(p, track);
      p.t = t;
      p.dir = t < track.len * 0.5 ? 1 : -1;
      p.x = x;
      p.z = z;
      p.v = crosswalk ? 0 : p.speed;
      p.pause = 0;
      p.waiting = false;
      p.walkAt = -1;
      p.avoidUntil = 0;
      p.resumeDir = 0;
      p.shift = p.shiftTarget = 0;
      p.blocked = 0;
      p.steerAt = 0;
      p.steerRoom = p.steerCap = Infinity;
      p.fall = null;
      p.avoidCheck = clock + Math.random() * PED_AVOID_INTERVAL;
      p.nextRoute = null;
      p.nextLeg = 0;
      p.goalTime = 0;
      p.busy = crowdDensity(x, z);
      p.restTime = clock + (25 + Math.random() * 45) / p.busy;
      p.socialTime = clock + 5 + Math.random() * 15;
      p._curbNode = null;
      p.rig.placed = false; 
      p.placed = true;
      gridAdd(p); 
      if (crosswalk) atCurb(p);
      return true;
    }
    return false;
  }


  function 计划恐慌(p, 编号, x, z, 跳数, 距离) {
    if (p.恐慌事件 === 编号) return false;
    p.恐慌事件 = 编号;
    p.恐慌X = x;
    p.恐慌Z = z;
    p.恐慌跳 = 跳数;
    p.恐慌起始 = clock + 恐慌参数.反应最短秒 + (恐慌参数.反应最长秒 - 恐慌参数.反应最短秒) * 伪随机(p.index, 编号);
    p.恐慌结束 = p.恐慌起始 + 恐慌持续秒(p.index + 编号 * 0.37, 距离);
    p.恐慌传播到 = p.恐慌起始 + 恐慌参数.传播延迟最短秒 + (恐慌参数.传播延迟最长秒 - 恐慌参数.传播延迟最短秒) * 伪随机(p.index, 编号 + 1);
    p.恐慌激活 = 0;
    return true;
  }

  function 让范围恐慌(x, z, 半径, 编号, 跳数) {
    let 数 = 0;
    for (let i = 0; i < NUM_PEDS; i++) {
      const p = peds[i];
      if (!p.placed || p.fall || p.恐慌事件 === 编号) continue;
      const 判定 = 恐慌命中(x, z, p.x, p.z, 半径);
      if (!判定.命中) continue;
      if (计划恐慌(p, 编号, x, z, 跳数, 判定.距离)) 数++;
    }
    return 数;
  }

  function 触发恐慌(x, z, 半径 = 恐慌参数.触发半径) {
    if (!Number.isFinite(x) || !Number.isFinite(z)) return 0;
    事件编号++;
    return 让范围恐慌(x, z, 半径, 事件编号, 0);
  }

  function 枪响(x, z) {
    if (!Number.isFinite(x) || !Number.isFinite(z)) return 0;
    if (clock - 上次枪响 < 恐慌参数.枪响冷却秒) return 0;
    上次枪响 = clock;
    return 触发反应(x, z, '枪响', 恐慌参数.触发半径);
  }

  function 恐慌推进(p) {
    if (p.恐慌事件 <= 0) return false;
    const 阶段 = 恐慌阶段(clock, p.恐慌起始, p.恐慌结束);
    if (阶段 === '结束') {
      p.恐慌事件 = 0;
      p.恐慌激活 = 0;
      p.恐慌传播到 = 0;
      return false;
    }
    if (阶段 !== '恐慌') return false;
    if (p.恐慌激活 !== p.恐慌事件) {
      p.恐慌激活 = p.恐慌事件;
      if (p.conversation) endConversation(p.conversation);
      const 方向 = 恐慌逃离方向(p.ux, p.uz, p.x, p.z, p.恐慌X, p.恐慌Z);
      if (方向 !== p.dir) turnPed(p, 方向);
      p.pause = 0;
      p.waiting = false;
      p.恐慌折返At = clock + 恐慌参数.折返冷却秒;
      p.restTime = Math.max(p.restTime, clock + 恐慌参数.传播延迟最长秒);
      p.socialTime = Math.max(p.socialTime, clock + 恐慌参数.传播延迟最长秒);
    }
    return true;
  }

  function 恐慌传播(p) {
    if (p.恐慌事件 <= 0 || p.恐慌传播到 <= 0 || clock < p.恐慌传播到) return;
    p.恐慌传播到 = 0;
    if (p.恐慌跳 >= 恐慌参数.传播跳数) return;
    让范围恐慌(p.x, p.z, 恐慌参数.传播半径, p.恐慌事件, p.恐慌跳 + 1);
  }

  const 反应队列 = [];
  const 反应计数 = { 事件数: 0, 评估次数: 0, 出手次数: 0, 逃: 0, 反抗: 0, 报警: 0, 拍摄: 0, 围观: 0 };
  const 反应耗时 = { 评估毫秒: 0, 图标毫秒: 0, 图标帧最大: 0 };
  const 图标采样 = new Float64Array(240);
  let 图标采样数 = 0;
  let 图标采样位 = 0;
  const 图标类型表 = Object.freeze(['电话', '相机', '警惕', '激怒']);
  const 图标池 = { 电话: [], 相机: [], 警惕: [], 激怒: [] };
  const 图标贴图集 = new Map();
  const 图标材质集 = new Map();
  let 图标组 = null;

  function 取通缉星() {
    const 自己 = globalThis.__leonidaWorld?.快照?.self;
    const 值 = Number(自己?.wantedLevel);
    return Number.isFinite(值) ? Math.max(0, Math.min(5, 值)) : 0;
  }

  function 玩家在车() {
    return mode === 'car' || mode === 'cyclist' || mode === 'boat' || mode === 'helicopter';
  }

  function 记录反应(p, 类型, 延迟秒, 持续秒, x, z, 事件 = null) {
    const 开始 = clock + 延迟秒;
    const 结束 = 开始 + 持续秒;
    p.反应 = { 类型, 事件, 开始, 结束, x, z, 出手At: 0, 转向At: 0 };
    p.反应冷却至 = 结束 + 反应冷却秒(类型);
    if (p.conversation) endConversation(p.conversation);
    if (需要停留(类型)) {
      p.pause = Math.max(p.pause, 延迟秒 + 持续秒);
      p.v = 0;
      p.waiting = false;
    }
    if (!p.反应中) {
      p.反应中 = true;
      反应队列.push(p);
    }
    反应计数[类型] += 1;
  }

  function 触发反应(x, z, 事件, 半径 = 行人反应参数.反应半径米) {
    if (!Number.isFinite(x) || !Number.isFinite(z)) return 0;
    事件编号++;
    const 编号 = 事件编号;
    const 起 = typeof performance !== 'undefined' && performance.now ? performance.now() : 0;
    const 持枪 = 当前武器编号() !== 'fists';
    const 在车 = 玩家在车();
    const 通缉星 = 取通缉星();
    const 名额 = { 逃: 0, 反抗: 0, 报警: 0, 拍摄: 0, 围观: 0 };
    let 数 = 0;
    for (let i = 0; i < NUM_PEDS; i++) {
      const p = peds[i];
      if (!p.placed || p.fall) continue;
      if (p.反应 && clock < p.反应.结束) continue;
      const 距离 = Math.hypot(p.x - x, p.z - z);
      if (距离 > 半径) continue;
      const 结论 = 选择行人反应({
        性格: p.性格,
        事件,
        距事件米: 距离,
        看见: true,
        玩家持枪: 持枪,
        玩家在车: 在车,
        通缉星,
        有同伴: crowdAt(p.x, p.z, 4) > 1,
        受威胁: 事件 === '斗殴' && 距离 <= 行人反应参数.反抗贴脸米 * 1.6,
        冷却中: clock < p.反应冷却至
      }, 伪随机(p.index, 编号));
      反应计数.评估次数 += 1;
      let 类型 = 结论.反应;
      if (类型 !== '无视' && 名额[类型] >= 反应名额(类型)) 类型 = '无视';
      if (类型 === '无视') {
        p.反应冷却至 = Math.max(p.反应冷却至, clock + 反应冷却秒('无视'));
        continue;
      }
      名额[类型] += 1;
      数 += 1;
      if (类型 === '逃') {
        if (计划恐慌(p, 编号, x, z, 0, 距离)) p.反应冷却至 = p.恐慌结束 + 反应冷却秒('逃');
      } else {
        记录反应(p, 类型, 结论.延迟秒, 结论.持续秒, x, z, 事件);
      }
    }
    反应计数.事件数 += 1;
    if (起) 反应耗时.评估毫秒 += performance.now() - 起;
    return 数;
  }

  function 标记报案观者(x, z, 毫秒) {
    if (!Number.isFinite(x) || !Number.isFinite(z)) return 0;
    const 秒 = Number.isFinite(Number(毫秒)) ? Number(毫秒) / 1000 : 3;
    const 持续 = Math.max(2, Math.min(5, 秒));
    const 候选 = [];
    for (let i = 0; i < NUM_PEDS; i++) {
      const p = peds[i];
      if (!p.placed || p.fall) continue;
      if (p.反应 && clock < p.反应.结束) continue;
      const 距离 = Math.hypot(p.x - x, p.z - z);
      if (距离 > 行人反应参数.报案观望半径米) continue;
      候选.push({ p, 距离 });
    }
    候选.sort((甲, 乙) => 甲.距离 - 乙.距离);
    let 数 = 0;
    for (const 项 of 候选) {
      if (数 >= 反应名额('报警')) break;
      记录反应(项.p, '报警', 0.15 + 数 * 0.15, 持续, x, z, '报案');
      数 += 1;
    }
    return 数;
  }

  const 挑衅计数 = { 次数: 0, 台词: 0, 警惕: 0, 激怒: 0, 回嘴: 0, 走开: 0, 报警: 0, 叫同伴: 0, 拒绝: 0, 错位: 0 };
  let 台词名额 = 0;
  let 台词名额时刻 = 0;

  function 取台词(分档, 性格, 序号) {
    return 取文本(台词键(分档, 性格, 序号));
  }

  function 说话(p, 分档, 序号, 时长毫秒 = 2200) {
    if (!台词可出(p.台词数, clock - p.台词时刻)) {
      挑衅计数.拒绝 += 1;
      return false;
    }
    if (clock - 台词名额时刻 > 0.6) {
      台词名额 = 0;
      台词名额时刻 = clock;
    }
    if (台词名额 >= 挑衅参数.行人.同时台词上限) {
      挑衅计数.拒绝 += 1;
      return false;
    }
    const 文本 = 取台词(分档, p.性格, 序号 + p.台词数);
    if (!文本) return false;
    台词名额 += 1;
    p.台词数 += 1;
    p.台词时刻 = clock;
    挑衅计数.台词 += 1;
    try {
      世界飘字(文本, { 世界点: { x: p.x, y: pedGround(p, p.x, p.z) + 2.05, z: p.z }, 时长毫秒 });
    } catch (错误) { 记录静默异常('行人', '飘字失败', 错误, { 频控: 120 }); }
    return true;
  }

  function 摆手势(p, 名, 时长秒) {
    if (!是行人手势(名)) return;
    const 秒 = 时长秒 > 0 ? 时长秒 : 手势时长秒(名);
    p.手势 = { 名, 开始: clock, 结束: clock + 秒 };
    p.v = 0;
    p.pause = Math.max(p.pause, 秒);
  }

  function 三态写入(p, 态) {
    if (p.三态 === 态) {
      p.三态到 = Math.max(p.三态到, clock + 三态保持秒(态));
      return;
    }
    p.三态 = 态;
    p.三态到 = clock + 三态保持秒(态);
    if (态 === '警惕') 挑衅计数.警惕 += 1;
    if (态 === '激怒') 挑衅计数.激怒 += 1;
  }

  function 挑衅同伴(p, x, z) {
    const 半径平方 = 挑衅参数.行人.同伴召唤米 * 挑衅参数.行人.同伴召唤米;
    let 数 = 0;
    for (let i = 0; i < NUM_PEDS && 数 < 2; i++) {
      const q = peds[i];
      if (q === p || !q.placed || q.fall) continue;
      const dx = q.x - p.x, dz = q.z - p.z;
      if (dx * dx + dz * dz > 半径平方) continue;
      if (q.三态 === '激怒') continue;
      三态写入(q, '激怒');
      q.挑衅分 = Math.max(q.挑衅分, 挑衅参数.行人.警惕阈值);
      q.挑衅面向到 = clock + 挑衅参数.行人.回嘴秒;
      q.注视激活 = true;
      q.注视偏航 = Math.atan2(x - q.x, z - q.z);
      摆手势(q, '叫同伴', 挑衅参数.行人.回嘴秒);
      说话(q, '重', 1, 1800);
      数 += 1;
    }
    return 数;
  }

  function 轻击挑衅(招式, 自称) {
    if (招式 !== '轻击' || 自称 !== true || !player.active) return 0;
    const 半径 = 挑衅参数.动作.轻击.半径米;
    let 最近 = null;
    let 最近平方 = 半径 * 半径;
    for (let i = 0; i < NUM_PEDS; i++) {
      const p = peds[i];
      if (!p.placed || p.fall) continue;
      const dx = p.x - player.x, dz = p.z - player.z;
      const 前方 = dx * player.fx + dz * player.fz;
      if (前方 < -0.3) continue;
      const 平方 = dx * dx + dz * dz;
      if (平方 > 最近平方) continue;
      最近 = p;
      最近平方 = 平方;
    }
    if (!最近) return 0;
    const 挑衅 = globalThis.__leonida挑衅;
    if (typeof 挑衅 === 'function') 挑衅('轻击');
    摆手势(最近, '回嘴', 0.45);
    最近.挑衅面向到 = clock + 0.6;
    return 1;
  }

  function 挑衅反应(载荷) {
    const 动作 = 载荷?.动作;
    if (!是挑衅动作(动作)) return 0;
    const 源X = Number(载荷?.x), 源Z = Number(载荷?.z);
    if (!Number.isFinite(源X) || !Number.isFinite(源Z)) return 0;
    const 等级 = 挑衅分值(动作);
    const 半径 = Math.max(0.5, Math.min(挑衅半径米(动作), Number(载荷?.半径米) || 挑衅半径米(动作)));
    const 半径平方 = 半径 * 半径;
    let 数 = 0;
    for (let i = 0; i < NUM_PEDS; i++) {
      const p = peds[i];
      if (!p.placed || p.fall) continue;
      if (p.恐慌事件 > 0) continue;
      const dx = p.x - 源X, dz = p.z - 源Z;
      const 距平方 = dx * dx + dz * dz;
      if (距平方 > 半径平方) continue;
      数 += 1;
      const 间隔 = clock - p.挑衅时刻;
      p.挑衅分 = 记恨推进(p.挑衅分, 动作, 间隔);
      const 升格 = 应升格(p.挑衅次数, 间隔);
      p.挑衅次数 += 1;
      p.挑衅时刻 = clock;
      const 态 = 升格 || 等级 >= 3 ? '激怒' : 三态判定(p.挑衅分, p.性格);
      三态写入(p, 态);
      const 有同伴 = crowdAt(p.x, p.z, 挑衅参数.行人.同伴召唤米) > 1;
      const 在走廊 = (dx * dx + dz * dz) <= 让行参数.走廊米 * 让行参数.走廊米;
      const 结论 = 挑衅反应判定({
        动作: 升格 ? '轻击' : 动作,
        性格: p.性格,
        三态: p.三态,
        有同伴,
        在走廊,
        距玩家米: Math.sqrt(距平方)
      });
      p.挑衅面向到 = 结论.面向玩家 ? clock + 结论.时长秒 : Number.NEGATIVE_INFINITY;
      if (结论.表现 === '侧目') {
        p.注视激活 = true;
        p.注视偏航 = Math.atan2(源X - p.x, 源Z - p.z);
        if (p.性格 === '强硬') 说话(p, '轻', 0);
      } else if (结论.表现 === '走开' || 结论.表现 === '绕行') {
        挑衅计数.走开 += 1;
        p.挑衅走开到 = clock + 结论.时长秒;
        p.注视激活 = true;
        p.注视偏航 = Math.atan2(源X - p.x, 源Z - p.z);
        if (p.让行) p.让行到 = 0;
        if (结论.表现 === '绕行') {
          const 侧 = ((源X - p.x) * p.uz - (源Z - p.z) * p.ux) >= 0 ? -1 : 1;
          p.让行横移目标 = 侧 * 让行参数.绕行间隙米;
          p.让行横移上限 = p.让行横移目标;
        }
        说话(p, '中', 1);
      } else {
        挑衅计数.回嘴 += 1;
        摆手势(p, 挑衅手势名(结论), 结论.时长秒);
        说话(p, 结论.分档, 0);
        if (结论.表现 === '叫同伴') {
          挑衅计数.叫同伴 += 1;
          挑衅同伴(p, 源X, 源Z);
        }
        if (结论.报警) {
          挑衅计数.报警 += 1;
          记录反应(p, '报警', 0.4, 3, 源X, 源Z, '挑衅');
        }
      }
    }
    if (数 > 0) 挑衅计数.次数 += 1;
    return 数;
  }

  function 挑衅手势名(结论) {
    if (结论.表现 === '叫同伴') return '叫同伴';
    if (结论.报警) return '竖中指';
    return '回嘴';
  }

  function 行人挑衅(p) {
    if (p.手势 && clock >= p.手势.结束) p.手势 = null;
    if (p.三态 !== '正常' && clock >= p.三态到) {
      p.三态 = '正常';
      p.挑衅分 = Math.max(0, p.挑衅分 - 挑衅参数.行人.警惕阈值);
    }
    if (clock < p.挑衅走开到) {
      p.让行 = false;
      p.让行绕行 = p.让行横移目标 !== 0;
      p.注视激活 = true;
    }
    if (p.三态 === '激怒' && clock < p.挑衅面向到) {
      p.注视激活 = true;
      p.注视偏航 = Math.atan2(player.x - p.x, player.z - p.z);
    }
    return p.三态 !== '正常';
  }

  function 派发出手(p) {
    反应计数.出手次数 += 1;
    if (typeof window === 'undefined' || typeof window.dispatchEvent !== 'function') return;
    window.dispatchEvent(new CustomEvent('leonida:ped-swing', { detail: { index: p.index, x: p.x, z: p.z, 类型: p.反应?.类型 ?? '反抗' } }));
  }

  function 推进反应(p) {
    const r = p.反应;
    if (!r) return;
    if (clock >= r.结束) {
      p.反应 = null;
      p.反应中 = false;
      return;
    }
    if (clock < r.开始) return;
    if (会逼近(r.类型)) {
      if (!player.active) {
        p.反应 = null;
        p.反应中 = false;
        return;
      }
      const 距 = Math.hypot(player.x - p.x, player.z - p.z);
      if (距 <= 行人反应参数.反抗贴脸米) {
        p.pause = Math.max(p.pause, 0.25);
        p.v = 0;
        if (clock >= r.出手At) {
          r.出手At = clock + 行人反应参数.反抗出手间隔秒;
          派发出手(p);
        }
      } else if (clock >= r.转向At) {
        const 投影 = (player.x - p.x) * p.ux + (player.z - p.z) * p.uz;
        if (Math.abs(投影) > 1.5) {
          r.转向At = clock + 0.7;
          turnPed(p, 投影 >= 0 ? 1 : -1);
        }
      }
      return;
    }
    if (需要停留(r.类型)) {
      p.pause = Math.max(p.pause, Math.min(0.5, r.结束 - clock));
      p.v = 0;
      p.waiting = false;
    }
  }

  function 画图标(类型) {
    if (typeof document === 'undefined' || typeof document.createElement !== 'function') return null;
    const 画布 = document.createElement('canvas');
    画布.width = 64;
    画布.height = 64;
    const 笔 = typeof 画布.getContext === 'function' ? 画布.getContext('2d') : null;
    if (!笔) return null;
    笔.clearRect(0, 0, 64, 64);
    笔.fillStyle = 'rgba(16,18,24,0.92)';
    笔.beginPath();
    笔.moveTo(26, 6);
    笔.lineTo(38, 6);
    笔.quadraticCurveTo(44, 6, 44, 12);
    笔.lineTo(44, 52);
    笔.quadraticCurveTo(44, 58, 38, 58);
    笔.lineTo(26, 58);
    笔.quadraticCurveTo(20, 58, 20, 52);
    笔.lineTo(20, 12);
    笔.quadraticCurveTo(20, 6, 26, 6);
    笔.closePath();
    笔.fill();
    if (类型 === '警惕' || 类型 === '激怒') {
      const 红 = 类型 === '激怒';
      笔.fillStyle = 红 ? 'rgba(255,86,72,0.98)' : 'rgba(236,244,255,0.96)';
      if (红) {
        笔.fillRect(29, 14, 6, 24);
        笔.beginPath();
        笔.arc(32, 47, 4, 0, Math.PI * 2);
        笔.fill();
      } else {
        笔.beginPath();
        笔.moveTo(23, 24);
        笔.quadraticCurveTo(23, 15, 32, 15);
        笔.quadraticCurveTo(41, 15, 41, 24);
        笔.quadraticCurveTo(41, 31, 32, 34);
        笔.lineTo(32, 38);
        笔.lineTo(27, 38);
        笔.lineTo(27, 32);
        笔.quadraticCurveTo(34, 30, 34, 24);
        笔.quadraticCurveTo(34, 21, 32, 21);
        笔.quadraticCurveTo(30, 21, 30, 24);
        笔.closePath();
        笔.fill();
        笔.beginPath();
        笔.arc(29.5, 47, 3.6, 0, Math.PI * 2);
        笔.fill();
      }
    } else if (类型 === '相机') {
      笔.fillStyle = 'rgba(58,196,255,0.95)';
      笔.fillRect(24, 14, 16, 34);
      笔.fillStyle = 'rgba(255,72,72,0.98)';
      笔.beginPath();
      笔.arc(32, 34, 5.5, 0, Math.PI * 2);
      笔.fill();
    } else {
      笔.fillStyle = 'rgba(96,232,140,0.95)';
      笔.fillRect(24, 14, 16, 34);
      笔.fillStyle = 'rgba(16,18,24,0.9)';
      笔.beginPath();
      笔.arc(32, 46, 2.4, 0, Math.PI * 2);
      笔.fill();
    }
    const 贴图 = new THREE.CanvasTexture(画布);
    贴图.colorSpace = THREE.SRGBColorSpace;
    return 贴图;
  }

  function 图标贴图(类型) {
    let 贴图 = 图标贴图集.get(类型);
    if (贴图 === undefined) {
      贴图 = 画图标(类型);
      图标贴图集.set(类型, 贴图);
    }
    return 贴图;
  }

  function 挂图标组() {
    if (图标组) return 图标组;
    const 场景 = globalThis.__game?.scene;
    if (!场景 || typeof 场景.add !== 'function') return null;
    图标组 = new THREE.Group();
    图标组.name = '行人反应图标';
    for (const 类型 of 图标类型表) {
      const 贴图 = 图标贴图(类型);
      let 材质 = 图标材质集.get(类型);
      if (!材质) {
        材质 = new THREE.SpriteMaterial({ map: 贴图 ?? null, transparent: true, depthWrite: false });
        图标材质集.set(类型, 材质);
      }
      for (let i = 0; i < 8; i++) {
        const 精灵 = new THREE.Sprite(材质);
        精灵.scale.set(0.66, 0.66, 1);
        精灵.visible = false;
        精灵.renderOrder = 6;
        图标组.add(精灵);
        图标池[类型].push(精灵);
      }
    }
    场景.add(图标组);
    return 图标组;
  }

  function 更新图标() {
    if (!图标组 && !挂图标组()) return;
    const 起 = typeof performance !== 'undefined' && performance.now ? performance.now() : 0;
    const 占用 = { 电话: 0, 相机: 0, 警惕: 0, 激怒: 0 };
    let 写 = 0;
    for (let i = 0; i < 反应队列.length; i++) {
      const p = 反应队列[i];
      const r = p.反应;
      if (!r) continue;
      反应队列[写++] = p;
      if (clock < r.开始) continue;
      const 图 = 反应图标(r.类型);
      if (!图) continue;
      const dx = p.x - focusX, dz = p.z - focusZ;
      if (dx * dx + dz * dz > 3600) continue;
      const 组 = 图标池[图];
      if (占用[图] >= 组.length) continue;
      const 精灵 = 组[占用[图]++];
      精灵.visible = true;
      精灵.position.set(p.x, pedGround(p, p.x, p.z) + 2.05, p.z);
      p.图标占用 = true;
    }
    反应队列.length = 写;
    let 态数 = 0;
    for (let i = 0; i < NUM_PEDS && 态数 < 挑衅参数.行人.同时台词上限 * 4; i++) {
      const p = peds[i];
      if (!p.placed || p.fall || p.三态 === '正常' || p.图标占用) continue;
      const dx = p.x - focusX, dz = p.z - focusZ;
      if (dx * dx + dz * dz > 3600) continue;
      const 组 = 图标池[p.三态 === '激怒' ? '激怒' : '警惕'];
      if (占用[p.三态 === '激怒' ? '激怒' : '警惕'] >= 组.length) continue;
      const 精灵 = 组[占用[p.三态 === '激怒' ? '激怒' : '警惕']++];
      精灵.visible = true;
      精灵.position.set(p.x, pedGround(p, p.x, p.z) + 2.05, p.z);
      态数 += 1;
    }
    for (let i = 0; i < NUM_PEDS; i++) peds[i].图标占用 = false;
    for (const 类型 of 图标类型表) {
      const 组 = 图标池[类型];
      for (let i = 占用[类型]; i < 组.length; i++) if (组[i].visible) 组[i].visible = false;
    }
    if (起) {
      const 毫秒 = performance.now() - 起;
      反应耗时.图标毫秒 += 毫秒;
      if (毫秒 > 反应耗时.图标帧最大) 反应耗时.图标帧最大 = 毫秒;
      图标采样[图标采样位] = 毫秒;
      图标采样位 = (图标采样位 + 1) % 图标采样.length;
      if (图标采样数 < 图标采样.length) 图标采样数 += 1;
    }
  }

  const 排序缓冲 = new Float64Array(240);
  function 图标分位(分位) {
    if (图标采样数 === 0) return 0;
    for (let i = 0; i < 图标采样数; i += 1) 排序缓冲[i] = 图标采样[i];
    const 切片 = 排序缓冲.subarray(0, 图标采样数);
    切片.sort();
    const 位 = Math.min(图标采样数 - 1, Math.max(0, Math.round((图标采样数 - 1) * 分位)));
    return 切片[位];
  }

  function 手势计数() {
    let 数 = 0;
    for (let i = 0; i < NUM_PEDS; i++) if (peds[i].手势) 数 += 1;
    return 数;
  }

  function 反应统计() {
    const 活动 = { 逃: 0, 反抗: 0, 报警: 0, 拍摄: 0, 围观: 0, 无视: 0 };
    for (let i = 0; i < 反应队列.length; i++) {
      const p = 反应队列[i];
      if (p.反应 && clock < p.反应.结束) 活动[p.反应.类型] += 1;
    }
    let 图标数 = 0;
    let 三态图标数 = 0;
    for (const 类型 of 图标类型表) {
      for (const 精灵 of 图标池[类型]) {
        if (!精灵.visible) continue;
        图标数 += 1;
        if (类型 === '警惕' || 类型 === '激怒') 三态图标数 += 1;
      }
    }
    let 警惕 = 0, 激怒 = 0;
    for (let i = 0; i < NUM_PEDS; i++) {
      if (!peds[i].placed) continue;
      if (peds[i].三态 === '警惕') 警惕 += 1;
      else if (peds[i].三态 === '激怒') 激怒 += 1;
    }
    let 行人 = 0;
    for (let i = 0; i < NUM_PEDS; i++) if (peds[i].placed) 行人 += 1;
    const 帧数 = Math.max(1, frame);
    return {
      行人,
      事件数: 反应计数.事件数,
      评估次数: 反应计数.评估次数,
      手势: 反应计数.出手次数,
      图标数,
      三态图标数,
      警惕,
      激怒,
      挑衅: { ...挑衅计数 },
      手势中: 手势计数(),
      活动,
      累计: { 逃: 反应计数.逃, 反抗: 反应计数.反抗, 报警: 反应计数.报警, 拍摄: 反应计数.拍摄, 围观: 反应计数.围观 },
      图标平均毫秒: 反应耗时.图标毫秒 / 帧数,
      图标最大毫秒: 反应耗时.图标帧最大,
      图标中位毫秒: 图标分位(0.5),
      图标p95毫秒: 图标分位(0.95),
      图标采样数,
      评估总毫秒: 反应耗时.评估毫秒,
      帧数
    };
  }

  function 挂钩场景() {
    if (场景已挂) return;
    const 场景 = globalThis.__game?.scene;
    if (!场景 || !场景.add) return;
    场景.add(断肢池实例.组);
    for (const 网格 of 断肢尸群.meshes) 场景.add(网格);
    场景已挂 = true;
  }

  function 当前武器编号() {
    const 编号 = globalThis.__leonidaWorld?.快照?.self?.weapon;
    return typeof 编号 === 'string' && 编号 ? 编号 : 'fists';
  }

  function 尝试断肢(p, 推力X, 推力Z) {
    const 命中 = p.最近命中;
    p.最近命中 = null;
    if (!命中 || p.断肢码 || clock - 命中.时刻 > 断肢命中有效期秒) return null;
    const 设置 = 读取出血设置();
    const 肢体 = 可见断肢({ 血腥度: 设置.等级, 断肢开关: 设置.断肢, 武器: 当前武器编号(), 部位: 命中.部位, 距离米: 命中.距离, 侧: 命中.侧 });
    if (!肢体) return null;
    const 码 = 断肢码[肢体];
    p.断肢码 = 码;
    p.rig.断肢(码);
    const 挂点 = 肢体挂点(肢体, p.x, p.z, p.rig.yaw, p.rig.s, pedGround(p, p.x, p.z));
    const 颜色 = p.rig.肢体颜色(肢体);
    断肢池实例.抛出(肢体, { 位置: 挂点, 推力X, 推力Z, 朝向: p.rig.yaw, 颜色, 缩放: p.rig.s });
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('leonida:ped-sever', { detail: { x: 挂点.x, y: 挂点.y, z: 挂点.z, 部位: 肢体, 命中部位: 命中.部位, 码 } }));
    }
    return 肢体;
  }

  if (typeof window !== 'undefined') {
    window.addEventListener('leonida:fire', () => {
      if (player.active) 枪响(player.x, player.z);
    });
    window.addEventListener('leonida:world-event', (事件) => {
      const 详情 = 事件?.detail;
      const 类型 = 详情?.type;
      const 点 = 详情?.payload ?? {};
      if (类型 === 'combat:shot') 枪响(Number(点.x), Number(点.z));
      else if (类型 === 'rob:started' || 类型 === 'shop:alerted') 触发反应(player.x, player.z, '抢劫');
      else if (类型 === 'combat:melee') {
        触发反应(player.x, player.z, '斗殴');
        const 自称 = globalThis.__leonidaWorld?.快照?.self?.id;
        const 本人 = typeof 自称 !== 'string' || 自称.length === 0 || 详情.actorId === 自称;
        轻击挑衅(点.招式, 本人);
      }
      else if (类型 === 'vehicle:ped-hit') 触发反应(Number(点.x), Number(点.z), '撞人');
      else if (类型 === 'vehicle:carjacked') 触发反应(Number(点.x), Number(点.z), '抢劫');
      else if (类型 === 'witness:reporting') 标记报案观者(Number(点.x), Number(点.z), Number(点.完成毫秒));
      else if (类型 === 'street:provoked') 挑衅反应(点);
    });
  }

  const PED_ACCEL = 1.3; 
  const PED_BRAKE = 1.6; 
  const TURN_TIME = 0.85; 
  const PED_ESCAPE_SPEED = 5;
  const PED_ESCAPE_ACCEL = 9;
  const PED_ESCAPE_BRAKE = 6;
  const PED_LOOKAHEAD = 1.5;

  function escapeRoom(p, dir) {
    let room = dir > 0 ? p.len - p.t : p.t;
    const s = dir > 0 ? p.t : p.len - p.t;
    if (p.node && s <= KERB + 1e-6 && !mayCross(p)) room = Math.min(room, Math.max(0, KERB - s));
    for (const q of peds) {
      if (q === p || !q.placed) continue;
      const dx = q.x - p.x, dz = q.z - p.z;
      const forward = (dx * p.ux + dz * p.uz) * dir;
      if (forward <= 0 || forward > Math.min(room + QUEUE_GAP, 6)) continue;
      const side = dx * p.uz - dz * p.ux;
      if (Math.abs(side) < QUEUE_GAP) room = Math.min(room, Math.max(0, forward - Math.sqrt(QUEUE_GAP * QUEUE_GAP - side * side)));
    }
    return room;
  }

  function playerContactTime(p, speed, room, emergency = true) {
    const dir = speed < 0 ? -1 : speed > 0 ? 1 : p.dir;
    let v = dir === p.dir ? p.v * p.dir : 0;
    let moved = 0;
    const dx = p.x - player.x, dz = p.z - player.z;
    let x = dx * player.fz - dz * player.fx, z = dx * player.fx + dz * player.fz;
    const ux = p.ux * player.fz - p.uz * player.fx, uz = p.ux * player.fx + p.uz * player.fz;
    const vx = player.vx * player.fz - player.vz * player.fx, vz = player.vx * player.fx + player.vz * player.fz;
    const halfW = player.halfW + 0.45;
    const halfL = player.halfL + 0.45;
    const acceleration = emergency ? PED_ESCAPE_ACCEL : PED_ACCEL;
    const braking = emergency ? PED_ESCAPE_BRAKE : 2 * PED_BRAKE;
    const step = 0.25;
    for (let time = 0; time < PED_LOOKAHEAD; time += step) {
      const rate = Math.abs(speed) > Math.abs(v) ? acceleration : braking;
      const nextV = v + clamp(speed - v, -rate * step, rate * step);
      const distance = Math.min(room - moved, Math.abs((v + nextV) * 0.5 * step));
      moved += distance;
      const sx = ux * dir * distance - vx * step;
      const sz = uz * dir * distance - vz * step;
      let enter = 0, exit = 1;
      for (let axis = 0; axis < 2; axis++) {
        const pos = axis ? z : x, delta = axis ? sz : sx;
        const extent = axis ? halfL : halfW;
        if (Math.abs(delta) < 1e-6) {
          if (Math.abs(pos) > extent) { exit = -1; break; }
        } else {
          const a = (-extent - pos) / delta, b = (extent - pos) / delta;
          enter = Math.max(enter, Math.min(a, b));
          exit = Math.min(exit, Math.max(a, b));
        }
      }
      if (enter <= exit) return time + enter * step;
      x += sx; z += sz; v = nextV;
    }
    return Infinity;
  }

  function turnPed(p, dir) {
    p.walkAt = -1;
    p.dir = dir;
    p.v = 0;
    p.nextRoute = null;
    p.nextLeg = 0;
    p.waiting = false;
  }

  const 让行走廊 = { 中心x: 0, 中心z: 0, 方向x: 0, 方向z: 1, 半宽米: 让行参数.走廊米, 半长米: 让行参数.走廊米 };
  const 让行输入 = { 路权等级: 0, 距玩家米: 0, 玩家在前方米: 0, 冷却中: false, 让行中: false };
  const 绕行输入 = { 玩家横向米: 0, 间隙米: 0, 当前横移米: 0, 步进米: 0 };
  const 让行近平方 = (让行参数.走廊米 * 3) * (让行参数.走廊米 * 3);
  const 让行远平方 = 让行参数.侧目米 * 让行参数.侧目米;
  const 无让行结论 = Object.freeze({ 让行: false, 绕行: false, 侧目: false, 注视: false, 原因: Object.freeze(['走廊外']) });
  function 让行横移可行(p, 目标) {
    const 当前 = p.让行横移;
    if (Math.abs(目标 - 当前) < 1e-6) return 当前;
    const 同向 = 目标 * (p.让行横移上限 || 目标) > 0;
    if (同向 && Math.abs(目标) <= Math.abs(p.让行横移上限)) return 目标;
    if (p.node || !取街块(p.x, p.z)) {
      p.让行横移上限 = 目标;
      return 目标;
    }
    probe.ax = p.ax; probe.az = p.az; probe.ux = p.ux; probe.uz = p.uz;
    probe.t = p.t; probe.x = p.x; probe.z = p.z;
    if (pedRoutes.canDodge(probe, p.shift + 目标)) {
      p.让行横移上限 = 目标;
      return 目标;
    }
    p.让行横移上限 = 当前;
    return 当前;
  }
  function 行人让行(p, dt) {
    if (!player.active || clock < p.恐慌结束) {
      p.让行 = false;
      p.注视激活 = false;
      p.注视偏航 = 0;
      return false;
    }
    if (p.反应 && clock < p.反应.结束) {
      p.让行 = false;
      p.注视激活 = false;
      p.注视偏航 = 0;
      return false;
    }
    const dx = player.x - p.x, dz = player.z - p.z;
    const 距平方 = dx * dx + dz * dz;
    let 结论 = 无让行结论;
    if (距平方 > 让行近平方 && !(p.让行秒 > 0 && 距平方 <= 让行远平方)) {
      p.让行秒 = 推进路权秒(p.让行秒, false, dt);
    } else {
      让行走廊.中心x = p.x;
      让行走廊.中心z = p.z;
      让行走廊.方向x = p.ux;
      让行走廊.方向z = p.uz;
      const 在廊 = 车道投影(让行走廊, player.x, player.z).在内;
      const 距玩家 = Math.sqrt(距平方);
      const 前方米 = dx * p.ux + dz * p.uz;
      const 保持中 = p.让行 === true && 前方米 > 0 && 距玩家 <= 让行参数.保持米;
      p.让行秒 = 推进路权秒(p.让行秒, 在廊 || 保持中, dt);
      让行输入.路权等级 = 路权等级判定(在廊, p.让行秒, false, false);
      让行输入.距玩家米 = 距玩家;
      让行输入.玩家在前方米 = 前方米;
      让行输入.让行中 = p.让行;
      结论 = 让行判定(让行输入);
    }
    const 优先级 = 行为优先级判定(p.反应?.事件 ?? null, 结论.让行);
    if (优先级 === '恐惧') {
      p.让行 = false;
      p.注视激活 = false;
      p.注视偏航 = 0;
      return false;
    }
    if (结论.让行) {
      p.让行 = true;
      p.让行到 = clock + 让行参数.冷却秒;
      p.注视激活 = 结论.注视;
      p.注视偏航 = 结论.注视 ? Math.atan2(dx, dz) : 0;
      if (结论.绕行) {
        绕行输入.玩家横向米 = (player.x - p.x) * p.uz - (player.z - p.z) * p.ux;
        绕行输入.间隙米 = 让行参数.绕行间隙米;
        绕行输入.当前横移米 = p.让行横移;
        绕行输入.步进米 = 让行参数.横移步进米 * dt;
        const 横移 = 绕行横移(绕行输入);
        const 可行 = 让行横移可行(p, 横移.横移米);
        p.让行横移 = 可行;
        p.让行横移目标 = 可行 === 横移.横移米 ? 横移.目标米 : 可行;
        p.让行绕行 = true;
      } else {
        p.让行绕行 = false;
        p.让行横移目标 = 0;
      }
      return true;
    }
    if (p.让行 && clock < p.让行到) return true;
    p.让行 = false;
    p.让行绕行 = false;
    p.让行横移目标 = 0;
    p.注视激活 = false;
    p.注视偏航 = 0;
    return false;
  }

  function avoidPlayer(p) {
    if (clock < p.恐慌结束) {
      p.avoidUntil = 0;
      p.resumeDir = 0;
      return;
    }
    if (p.resumeDir && (clock >= p.avoidUntil || !pedRange)) {
      if (p.dir !== p.resumeDir) {
        turnPed(p, p.resumeDir);
        p.pause = TURN_TIME;
      }
      p.resumeDir = 0;
      p.avoidCheck = 0;
    }
    if (!pedRange) { p.avoidUntil = 0; return; }
    const dx = p.x - player.x, dz = p.z - player.z;
    if (dx * dx + dz * dz > pedRange * pedRange || clock < p.avoidCheck) return;
    p.avoidCheck = clock + PED_AVOID_INTERVAL;
    const ahead = p.dir > 0 ? p.len - p.t : p.t;
    const normalSpeed = p.pause > 0 || p.conversation || p.waiting ? 0 : p.speed;
    const normalRoom = p.node && curbProgress(p) <= KERB + 1e-6 && !mayCross(p) ? Math.max(0, KERB - curbProgress(p)) : ahead;
    const avoiding = clock < p.avoidUntil;
    const escapeAhead = Math.max(0, Math.min(ahead, (p.avoidT - p.t) * p.dir));
    if (playerContactTime(p, p.dir * normalSpeed, normalRoom, false) === Infinity
      && (!avoiding || playerContactTime(p, p.dir * p.avoidSpeed, escapeAhead) === Infinity)) return;

    const forward = escapeRoom(p, p.dir);
    const stop = playerContactTime(p, 0, forward);
    const inRoad = p.node && p.t > 2 && p.t < p.len - 2;
    let dir = p.dir, speed = 0, room = forward;
    if ((inRoad && player.vx * player.vx + player.vz * player.vz > 1) || stop !== Infinity) {
      speed = PED_ESCAPE_SPEED;
      let best = playerContactTime(p, dir * speed, forward);
      if (p.node || p.route?.edge) {
        const back = escapeRoom(p, -dir);
        const retreat = playerContactTime(p, -dir * speed, back);
        if (retreat > best + (avoiding ? 0.2 : 0)
          || (!avoiding && retreat === Infinity && inRoad && ahead > p.len * 0.5)) {
          dir = -dir; room = back; best = retreat;
        }
      }
      if (stop > best) { dir = p.dir; speed = 0; room = forward; }
    }
    if (p.conversation) endConversation(p.conversation);
    if (!p.resumeDir) p.resumeDir = p.dir;
    if (dir !== p.dir) turnPed(p, dir);
    p.pause = 0;
    p.avoidSpeed = speed;
    p.avoidT = p.t + dir * room;
    p.avoidUntil = clock + 0.6;
    p.restTime = Math.max(p.restTime, clock + 5);
    p.socialTime = Math.max(p.socialTime, clock + 5);
  }

  const GRID = 5;
  const GRID_N = 150; 
  const gridHead = new Int32Array(GRID_N * GRID_N).fill(-1); 
  const gridNext = new Int32Array(NUM_PEDS); 
  let gridX0 = 0, gridZ0 = 0; 
  const gridCol = (x) => Math.floor((x - gridX0) / GRID);
  const gridRow = (z) => Math.floor((z - gridZ0) / GRID);
  function gridAdd(p) {
    const cx = gridCol(p.x), cz = gridRow(p.z);
    if (cx < 0 || cz < 0 || cx >= GRID_N || cz >= GRID_N) return;
    const c = cz * GRID_N + cx;
    gridNext[p.index] = gridHead[c];
    gridHead[c] = p.index;
  }
  function rebuildGrid() {
    gridX0 = focusX - GRID_N * GRID * 0.5;
    gridZ0 = focusZ - GRID_N * GRID * 0.5;
    gridHead.fill(-1);
    for (let i = 0; i < peds.length; i++) if (peds[i].placed) gridAdd(peds[i]);
  }

  const BODY = QUEUE_GAP; 
  const SHIFT_RATE = 0.75; 
  const LINE_SHIFT = 1.3; 
  const STRIPE_SHIFT = 0.8; 
  const ROUND_CAR = 3.8; 
  const SLOW_PLAYER = 1.5; 
  const BLOCKED_TURN = 3; 
  const MAX_NEAR = 48;
  const nearL0 = new Float64Array(MAX_NEAR), nearL1 = new Float64Array(MAX_NEAR);
  const nearF0 = new Float64Array(MAX_NEAR), nearF1 = new Float64Array(MAX_NEAR);
  let nearCount = 0;
  const probe = { ax: 0, az: 0, ux: 0, uz: 1, t: 0, x: 0, z: 0 };
  let steerRoom = Infinity, steerCap = Infinity;

  function laneFree(l, f0, f1, skip) {
    for (let k = 0; k < nearCount; k++) {
      if (k === skip || nearF1[k] < f0 || nearF0[k] > f1) continue;
      const lo = nearL0[k], hi = nearL1[k];
      if (l > lo && l < hi) return false;
      if (nearF0[k] < 0.8 && nearF1[k] > -0.6 && Math.min(0, l) < hi && Math.max(0, l) > lo) return false;
    }
    return true;
  }

  function shiftFits(p, shift, ahead, wide) {
    const limit = p.node ? (wide ? ROUND_CAR : STRIPE_SHIFT) : wide ? 2.6 : LINE_SHIFT;
    if (Math.abs(shift) > limit) return false;
    if (p.node) return true;
    probe.ax = p.ax; probe.az = p.az; probe.ux = p.ux; probe.uz = p.uz;
    probe.t = clamp(p.t + p.dir * ahead, 0, p.len);
    probe.x = p.ax + p.ux * probe.t + p.uz * p.shift;
    probe.z = p.az + p.uz * probe.t - p.ux * p.shift;
    return pedRoutes.canDodge(probe, shift);
  }

  function 让行线(p, room, line) {
    const side = (p.x - line.ax) * line.uz - (p.z - line.az) * line.ux;
    const toward = (p.ux * line.uz - p.uz * line.ux) * p.dir;
    if (side * toward >= 0) return room;
    return Math.min(room, Math.max(0, (Math.abs(side) - QUEUE_GAP - 0.01) / Math.abs(toward)));
  }

  function sameQueue(p, q) {
    if (!q._curbNode || q._curbNode !== p._curbNode) return false;
    const a = p.node ? null : nextCrossingLeg(p), b = q.node ? null : nextCrossingLeg(q);
    const ta = p.node ? p : a?.track, tb = q.node ? q : b?.track;
    return !!ta && !!tb && ta.side === tb.side && (p.node ? p.dir : a.dir) === (q.node ? q.dir : b.dir);
  }

  function steer(p, dt, ahead) {
    steerRoom = steerCap = Infinity;
    const fx = p.ux * p.dir, fz = p.uz * p.dir, rx = -fz, rz = fx;
    const look = Math.min(GRID, 3 + p.speed * 1.4); 
    nearCount = 0;
    let block = -1, blockF = Infinity, blockV = 0, blockKind = 0, blockFacing = false;
    const cx = gridCol(p.x), cz = gridRow(p.z);
    for (let gz = Math.max(0, cz - 1); gz <= Math.min(GRID_N - 1, cz + 1); gz++) {
      for (let gx = Math.max(0, cx - 1); gx <= Math.min(GRID_N - 1, cx + 1); gx++) {
        for (let k = gridHead[gz * GRID_N + gx]; k >= 0 && nearCount < MAX_NEAR; k = gridNext[k]) {
          const q = peds[k];
          if (q === p) continue;
          const ox = q.x - p.x, oz = q.z - p.z;
          const f = ox * fx + oz * fz;
          if (f < -1.2 || f > look) continue;
          const l = ox * rx + oz * rz;
          if (l > 2.8 || l < -2.8) continue;
          const i = nearCount++;
          nearL0[i] = l - BODY; nearL1[i] = l + BODY; nearF0[i] = f - 0.3; nearF1[i] = f + 0.3;
          if (f > 0 && l > -BODY && l < BODY && f < blockF) {
            block = i; blockF = f;
            const heading = q.dir * (q.ux * fx + q.uz * fz);
            blockV = q.v * heading;
            blockFacing = heading < -0.5 && !(q.pause > 0) && !q.conversation && !q.waiting;
            blockKind = q.v >= 0.3 ? 0 : sameQueue(p, q) ? 1 : q.waiting || (q.node && curbProgress(q) <= KERB + 0.5) ? 3 : 0;
          }
        }
      }
    }
    if (player.active && nearCount < MAX_NEAR && (mode === 'person' || player.vx * player.vx + player.vz * player.vz < SLOW_PLAYER * SLOW_PLAYER)) {
      const ox = player.x - p.x, oz = player.z - p.z;
      const f = ox * fx + oz * fz, l = ox * rx + oz * rz;
      const hfx = player.fx * player.halfL, hfz = player.fz * player.halfL;
      const hrx = -player.fz * player.halfW, hrz = player.fx * player.halfW;
      const ef = Math.abs(hfx * fx + hfz * fz) + Math.abs(hrx * fx + hrz * fz);
      const el = Math.abs(hfx * rx + hfz * rz) + Math.abs(hrx * rx + hrz * rz) + 0.35;
      if (f + ef > -1.2 && f - ef < look && Math.abs(l) < el + 2.8) {
        const i = nearCount++;
        nearL0[i] = l - el; nearL1[i] = l + el; nearF0[i] = f - ef - 0.3; nearF1[i] = f + ef + 0.3;
        const face = f - ef + 0.3; 
        if (f + ef > 0 && l > -el && l < el && face < blockF) {
          block = i; blockF = Math.max(0.3, face); blockKind = 2; blockFacing = false;
          blockV = player.vx * fx + player.vz * fz;
        }
      }
    }

    if (block < 0) {
      p.blocked = 0;
      if (p.shiftTarget !== 0 && (ahead < 2.5 || laneFree(p.shift * p.dir, -0.6, 2.5, -1))) p.shiftTarget = 0;
      return;
    }
    const oncoming = blockKind === 0 && (blockV < -0.3 || blockFacing);
    if (blockKind === 1 || (blockKind === 0 && blockV > p.speed * 0.8)) {
      p.blocked = 0;
      steerRoom = Math.max(0, blockF - QUEUE_GAP);
      if (blockKind === 0) steerCap = blockV;
      return;
    }
    const lo = nearL0[block], hi = nearL1[block], centre = (lo + hi) * 0.5;
    let target = (p.shiftTarget - p.shift) * -p.dir; 
    if (!((target <= lo || target >= hi) && laneFree(target, 0, blockF + 1.2, block))) {
      target = NaN;
      if (oncoming) {
        const want = centre < 0.05 ? (centre + BODY) * 0.5 + 0.05 : (centre - BODY) * 0.5 - 0.05;
        if (clock >= p.steerAt) {
          p.steerAt = clock + 0.4;
          let step = 0;
          for (let 份 = 0; 份 < 3; 份 += 1) {
            const 部件 = 逼近份额[份];
            if (shiftFits(p, p.shift - p.dir * want * 部件, Math.min(blockF, 2), false)) { step = want * 部件; break; }
          }
          p.shiftTarget = p.shift - p.dir * step;
        }
        p.blocked = 0;
        const clearIn = Math.max(0.05, (BODY - Math.abs(centre)) / (2 * SHIFT_RATE));
        steerCap = Math.max(p.speed * 0.3, (blockF - 0.3) / clearIn + blockV);
        return;
      }
      const right = hi + 0.05, left = lo - 0.05;
      if (clock >= p.steerAt) {
        p.steerAt = clock + 0.4;
        const wide = blockKind === 2 && mode !== 'person';
        for (let 侧 = 0; 侧 < 2; 侧 += 1) {
          const l = (right < -left - 0.3 ? 侧 === 0 : 侧 === 1) ? right : left;
          const shift = p.shift - p.dir * l;
          if (laneFree(l, 0, blockF + 1.2, block) && shiftFits(p, shift, Math.min(blockF, 2), wide)) {
            target = l;
            p.shiftTarget = shift;
            break;
          }
        }
      }
      if (target !== target && blockKind === 3) {
        const limit = p.node ? STRIPE_SHIFT : LINE_SHIFT * 0.5;
        p.shiftTarget = clamp(p.shift - p.dir * right, -limit, limit);
        steerCap = p.speed * 0.5;
        p.blocked = 0;
        return;
      }
    }
    if (target === target) {
      p.blocked = 0;
      const exit = target > 0 ? hi : -lo;
      const clearIn = exit / (oncoming ? 2 * SHIFT_RATE : SHIFT_RATE);
      steerCap = Math.max(0, (blockF - 0.45) / Math.max(clearIn, 0.05) + blockV);
      return;
    }
    steerRoom = Math.max(0, blockF - 0.75);
    if (blockV > 0.2) {
      p.blocked = 0;
      steerCap = blockV;
      return;
    }
    p.blocked += dt;
    const canTurn = !p.node ? !!p.route?.edge : curbProgress(p) <= KERB + 0.2;
    if (p.blocked > BLOCKED_TURN && canTurn) {
      p.blocked = 0;
      p.shiftTarget = 0;
      turnPed(p, -p.dir);
      p.pause = TURN_TIME;
      steerRoom = 0;
    }
  }

  function queuePenalty(path) {
    for (let i = 0; i < path.length; i++) {
      const track = path[i].track;
      if (!track.node) continue;
      let queued = 0;
      for (const q of track.node.curb) {
        const leg = q.node ? null : nextCrossingLeg(q);
        if (!q.node && !leg) continue;
        if ((q.node ? q.side : leg.track.side) === track.side && (q.node ? q.dir : leg.dir) === path[i].dir) queued++;
      }
      return queued > 4 ? (queued - 4) * 0.6 : 0;
    }
    return 0;
  }

  function playerComing(p) {
    if (!pedRange) return false;
    const vx = player.vx, vz = player.vz;
    if (vx * vx + vz * vz < 4) return false;
    const denom = vx * p.uz - vz * p.ux;
    if (Math.abs(denom) < 1e-6) return false;
    const ox = p.ax - player.x, oz = p.az - player.z;
    const time = (ox * p.uz - oz * p.ux) / denom; 
    const along = (ox * vz - vx * oz) / denom; 
    return time > -0.5 && time < 4 && along > -player.halfL - 1 && along < p.len + player.halfL + 1;
  }

  const walkedNodes = [];
  function walk(p, dt) {
    const 恐慌中 = 恐慌推进(p);
    const avoiding = clock < p.avoidUntil;
    const brake = avoiding || 恐慌中 ? PED_ESCAPE_BRAKE : PED_BRAKE;
    if (p.pause > 0) p.pause = Math.max(0, p.pause - dt);
    const ahead = p.dir > 0 ? p.len - p.t : p.t;
    const gdx = p.x - p.goalX, gdz = p.z - p.goalZ;
    if (clock >= p.goalTime || gdx * gdx + gdz * gdz < 625) {
      p.busy = crowdDensity(p.x, p.z);
      p.goalTime = clock + 120 + Math.random() * 180;
      let found = false;
      if (p.busy > 1.4 && Math.random() > 1.2 / p.busy) {
        for (let k = 0; k < 4 && !found; k++) {
          p.goalX = p.x + (Math.random() - 0.5) * 240;
          p.goalZ = p.z + (Math.random() - 0.5) * 240;
          found = Math.random() * p.busy <= crowdDensity(p.goalX, p.goalZ);
        }
      }
      const destination = found || !nearEdges.length ? null : spawnEdge();
      for (let k = 0; destination && k < 4; k++) {
        const s = Math.random() * destination.len;
        p.goalX = destination.sx + destination.dx * s;
        p.goalZ = destination.sz + destination.dz * s;
        if (densityAccepts(destination, p.goalX, p.goalZ)) break;
      }
      if (!found && !destination) { p.goalX = p.x; p.goalZ = p.z; }
    }
    if (!p.nextRoute && p.route && ahead < 4) {
      p.nextRoute = pedRoutes.next(p.route, p.dir, p.goalX, p.goalZ, queuePenalty);
      p.nextLeg = 0;
      if (!p.node && p.nextRoute) atCurb(p);
    }
    if (!恐慌中 && !p.node && p.route?.edge && p.t > 6 && p.t < p.len - 6 && clock >= p.restTime && p.shift === 0 && p.shiftTarget === 0
      && crowdAt(p.x, p.z, 1.2) <= 1) {
      p.busy = crowdDensity(p.x, p.z);
      p.pause = (1.5 + Math.random() * 3) * Math.sqrt(p.busy);
      p.restTime = clock + (35 + Math.random() * 55) / p.busy;
    }
    let vMax = 恐慌中 ? 恐慌参数.失控速度 : avoiding ? p.avoidSpeed : p.让行绕行 ? p.speed * 0.6 : p.让行 ? 0 : p.pause > 0 || p.conversation ? 0 : p.speed * clamp(1.12 - 0.1 * p.busy, 0.72, 1);
    if (!恐慌中 && clock < p.挑衅走开到) vMax = Math.max(vMax, p.speed * 挑衅参数.行人.走开加速);
    if (p.反应 && clock >= p.反应.开始 && 会逼近(p.反应.类型)) {
      const 到玩家 = player.active ? Math.hypot(player.x - p.x, player.z - p.z) : Infinity;
      if (到玩家 > 行人反应参数.反抗贴脸米) vMax = Math.max(vMax, 行人反应参数.反抗速度);
    }
    if (!p.nextRoute) vMax = Math.min(vMax, Math.sqrt(2 * brake * ahead));
    let room = Infinity;
    if (!p.node && p.nextRoute) {
      const crossing = nextCrossingLeg(p);
      if (crossing) {
        const entranceX = crossing.track.ax + (crossing.dir < 0 ? crossing.track.ux * crossing.track.len : 0);
        const entranceZ = crossing.track.az + (crossing.dir < 0 ? crossing.track.uz * crossing.track.len : 0);
        let leader = null, nearestSq = Infinity;
        for (const q of crossing.track.node.curb) {
          const next = q.node ? null : nextCrossingLeg(q);
          const queued = q.node ? q : next?.track;
          if (!queued || queued.node !== crossing.track.node || queued.side !== crossing.track.side || (q.node ? q.dir : next.dir) !== crossing.dir || Math.abs(queued.line - crossing.track.line) > 0.55) continue;
          const edx = q.x - entranceX, edz = q.z - entranceZ;
          const distSq = edx * edx + edz * edz;
          if (!q.node && distSq < nearestSq) { leader = q; nearestSq = distSq; }
          if (q === p) continue;
          const dx = q.x - p.x, dz = q.z - p.z;
          const forward = (dx * p.ux + dz * p.uz) * p.dir;
          const lateral2 = Math.max(0, dx * dx + dz * dz - forward * forward);
          if (forward >= 0 && lateral2 < QUEUE_GAP * QUEUE_GAP) {
            room = Math.min(room, Math.max(0, forward - Math.sqrt(QUEUE_GAP * QUEUE_GAP - lateral2)));
          }
        }
        if (leader && leader !== p) {
          room = 让行线(p, room, leader);
          for (let i = leader.nextLeg; i < leader.nextRoute.length; i++) {
            room = 让行线(p, room, leader.nextRoute[i].track);
            if (leader.nextRoute[i].track.node) break;
          }
        }
      }
    }
    let canCross = true;
    if (p.node) {
      const s = curbProgress(p);
      if (s <= KERB + 1e-6) {
        const walk = walkOn(p.side);
        if (!walk) p.walkAt = -1;
        else if (p.walkAt < 0) p.walkAt = clock + p.walkDelay;
        canCross = walk && (avoiding || clock >= p.walkAt) && mayCross(p) && !playerComing(p);
      }
      room = s <= KERB + 1e-6 && !canCross ? Math.max(0, KERB - s) : Infinity;
      if (恐慌中 && !canCross && room <= 0 && clock >= p.恐慌折返At) {
        turnPed(p, -p.dir);
        p.恐慌折返At = clock + 恐慌参数.折返冷却秒;
        p.v = 恐慌参数.失控速度 * 0.5;
        room = Infinity;
        canCross = false;
      }
      for (const q of p.node.curb) {
        if (q === p || q.node !== p.node || q.side !== p.side || q.dir !== p.dir || Math.abs(q.line - p.line) > 0.55) continue;
        const gap = curbProgress(q) - s;
        if (gap > 0) room = Math.min(room, Math.max(0, gap - QUEUE_GAP));
      }
    }
    if (avoiding) room = Math.min(room, Math.max(0, (p.avoidT - p.t) * p.dir));
    if (!avoiding && vMax > 0 && !(p.node && curbProgress(p) <= KERB + 0.5)) {
      const fdx = p.x - focusX, fdz = p.z - focusZ;
      if (fdx * fdx + fdz * fdz < 4900 || (frame + p.index) % 寻路阶梯.行人轮转 === 0) {
        steer(p, dt, ahead);
        p.steerRoom = steerRoom;
        p.steerCap = steerCap;
      } else {
        p.steerRoom = Math.max(0, p.steerRoom - p.v * dt);
      }
      room = Math.min(room, p.steerRoom);
      vMax = Math.min(vMax, p.steerCap);
    } else {
      p.steerRoom = p.steerCap = Infinity;
      if (vMax === 0) p.blocked = 0;
    }
    vMax = Math.min(vMax, Math.sqrt(2 * brake * room));
    p.v += clamp(vMax - p.v, -(avoiding || 恐慌中 ? brake : 2 * brake) * dt, (avoiding || 恐慌中 ? PED_ESCAPE_ACCEL : PED_ACCEL) * dt);
    const movement = Math.min(p.v * dt, room);
    if (p.v * dt > room) p.v = 0;
    let t = p.t + p.dir * movement;
    const reachesCurb = !!p.node && curbProgress(p) <= KERB + 1e-6 && (p.dir > 0 ? t : p.len - t) >= KERB - 1e-6;
    p.waiting = reachesCurb && !canCross;
    if (p.waiting) {
      t = p.dir > 0 ? Math.min(t, KERB) : Math.max(t, p.len - KERB);
      p.v = 0;
    }
    if (p.dir > 0 ? t >= p.len : t <= 0) {
      t = p.dir > 0 ? p.len : 0;
      if (p.nextRoute) {
        p.avoidUntil = 0;
        p.resumeDir = 0;
        p.avoidCheck = 0;
        const leg = p.nextRoute[p.nextLeg++];
        if (p.shift !== 0) {
          p.shift *= p.uz * leg.track.uz + p.ux * leg.track.ux;
          p.shiftTarget = p.shift;
        }
        Object.assign(p, leg.track);
        p.route = leg.track;
        p.walkAt = -1;
        p.dir = leg.dir;
        t = p.dir > 0 ? 0 : p.len;
        p.t = t;
        if (p.node) atCurb(p); 
        if (p.nextLeg === p.nextRoute.length) p.nextRoute = null;
      } else if (!avoiding) {
        p.dir = -p.dir;
        p.walkAt = -1;
        p.v = 恐慌中 ? p.v * 0.4 : 0;
        p.pause = 恐慌中 ? 0 : TURN_TIME;
        p.恐慌折返At = clock + 恐慌参数.折返冷却秒;
      }
    }
    p.t = t;
    const shiftStep = (p.v > 0.2 ? SHIFT_RATE : 0.4) * dt;
    p.shift += clamp(p.shiftTarget - p.shift, -shiftStep, shiftStep);
    if (!p.让行绕行) {
      const 回步 = 让行参数.横移步进米 * dt;
      p.让行横移 += clamp(p.让行横移目标 - p.让行横移, -回步, 回步);
    }
    p.x = p.ax + p.ux * t + p.uz * (p.shift + p.让行横移);
    p.z = p.az + p.uz * t - p.ux * (p.shift + p.让行横移);
    if (p.node && ((t > KERB && t < p.len - KERB) || (p.waiting && walkOn(p.side)))) {
      p.coord = p.side >= 2 ? p.x : p.z;
      if (!p.node.walkers.length) walkedNodes.push(p.node);
      p.node.walkers.push(p);
    }
  }

  function endConversation(conversation) {
    conversation.a.conversation = null;
    conversation.a.socialTime = clock + 30 + Math.random() * 60;
    conversation.b.conversation = null;
    conversation.b.socialTime = clock + 30 + Math.random() * 60;
    conversation.remaining = 0;
  }

  const meetingCells = new Map();
  const usedMeetingCells = [];
  const meetingCellPool = [];
  const meetingKey = (ix, iz) => ((ix + 16384) << 15) | ((iz + 16384) & 0x7fff);
  let nextMeeting = 0;
  function meet(dt) {
    for (let i = 0; i < peds.length; i++) {
      const p = peds[i];
      const conversation = p.conversation;
      if (!conversation || conversation.a !== p) continue;
      conversation.remaining -= dt;
      if (conversation.remaining <= 0) endConversation(conversation);
    }
    if (clock < nextMeeting) return;
    nextMeeting = clock + 1;
    for (let i = 0; i < usedMeetingCells.length; i++) {
      const list = usedMeetingCells[i];
      list.length = 0;
      meetingCellPool.push(list);
    }
    usedMeetingCells.length = 0;
    meetingCells.clear();
    for (let i = 0; i < peds.length; i++) {
      const p = peds[i];
      if (!p.placed || p.fall || p.node || !p.route?.edge || p.conversation || clock < p.socialTime || p.t < 6 || p.t > p.len - 6) continue;
      const ix = Math.floor(p.x * 0.5), iz = Math.floor(p.z * 0.5);
      let partner = null;
      for (let dx = -1; dx <= 1 && !partner; dx++) {
        for (let dz = -1; dz <= 1 && !partner; dz++) {
          const list = meetingCells.get(meetingKey(ix + dx, iz + dz));
          if (!list) continue;
          for (let k = 0; k < list.length; k++) {
            const q = list[k];
            if (q.conversation || p.route.block !== q.route.block) continue;
            const mdx = p.x - q.x, mdz = p.z - q.z;
            const distSq = mdx * mdx + mdz * mdz;
            if (distSq < 0.5625 || distSq > 4 || Math.random() > 0.15) continue;
            partner = q;
            break;
          }
        }
      }
      if (partner) {
        p.conversation = partner.conversation = { a: p, b: partner, remaining: 6 + Math.random() * 6 };
        p.v = partner.v = 0;
      } else {
        const key = meetingKey(ix, iz);
        let list = meetingCells.get(key);
        if (!list) {
          list = meetingCellPool.pop() || [];
          meetingCells.set(key, list);
          usedMeetingCells.push(list);
        }
        list.push(p);
      }
    }
  }

  const SIDEWALK_Y = 0.22;
  const CROSSWALK_Y = 0.012;
  function pedGround(p, x, z) {
    const 基 = world && typeof world.ground === 'function' ? world.ground(x, z) : 0;
    if (!p.node) return 基 + SIDEWALK_Y;
    const t = (x - p.ax) * p.ux + (z - p.az) * p.uz;
    return 基 + (t > 2 && t < p.len - 2 ? CROSSWALK_Y : SIDEWALK_Y);
  }

  function renderPed(p, dt) {
    const draw = !hasView || visible(p.x, p.z, 7);
    const dx = p.x - focusX, dz = p.z - focusZ;
    const distSq = dx * dx + dz * dz;
    if (!draw && distSq > 2500) {
      p.rig.placed = false;
      return;
    }
    const partner = p.conversation && (p.conversation.a === p ? p.conversation.b : p.conversation.a);
    let fx = p.ux * p.dir, fz = p.uz * p.dir;
    const ahead = p.dir > 0 ? p.len - p.t : p.t, leg = p.nextRoute?.[p.nextLeg];
    if (leg && ahead < 1 && p.v >= 0.3) {
      const nx = leg.track.ux * leg.dir, nz = leg.track.uz * leg.dir;
      if (fx * nx + fz * nz >= -0.9) {
        const w = 0.5 * (1 - ahead);
        fx += (nx - fx) * w;
        fz += (nz - fz) * w;
      }
    }
    const passing = p.shiftTarget - p.shift;
    if (p.v > 0.3 && Math.abs(passing) > 0.02) {
      const lateral = Math.sign(passing) * SHIFT_RATE / p.v;
      fx += p.uz * lateral;
      fz -= p.ux * lateral;
    }
    const 反应朝向 = p.反应 && clock >= p.反应.开始 ? p.反应 : null;
    const 反应目标X = 反应朝向 ? (会逼近(反应朝向.类型) && player.active ? player.x : 反应朝向.x) : 0;
    const 反应目标Z = 反应朝向 ? (会逼近(反应朝向.类型) && player.active ? player.z : 反应朝向.z) : 0;
    const 挑衅朝向 = !反应朝向 && clock < p.挑衅面向到 && player.active;
    const heading = 反应朝向 ? Math.atan2(反应目标X - p.x, 反应目标Z - p.z) : 挑衅朝向 ? Math.atan2(player.x - p.x, player.z - p.z) : partner ? Math.atan2(partner.x - p.x, partner.z - p.z) : Math.atan2(fx, fz);
    p.rig.注视激活 = p.注视激活 === true;
    p.rig.注视偏航 = p.注视激活 ? p.注视偏航 : 0;
    p.rig.update(dt, p.x, p.z, heading, pedGround, p, 0, draw);
    const 手势 = p.手势;
    if (手势) {
      const 相位 = Math.max(0, Math.min(1, (clock - 手势.开始) / Math.max(0.001, 手势.结束 - 手势.开始)));
      const 采样 = 采样手势姿态(手势.名, 相位);
      if (采样) p.rig.应用姿态采样(采样, { x: p.x, z: p.z, 朝向: heading }, 0, 手势.名, 相位);
      else p.手势 = null;
    }
    if (!draw) return;
    pedCrowd.add(p.rig, Math.sqrt(distSq));
  }

  function update(dt, elapsed, x, z, jump, view, activeMode) {
    寻路阶梯 = 帧预算.阶梯级('行人');
    clock = elapsed;
    focusX = x;
    focusZ = z;
    hasView = view;
    mode = activeMode;
    frame++;
    pedRange = player.active && player.entity.position.y > world.ground(player.entity.position.x, player.entity.position.z) - 1
      ? Math.sqrt(player.vx * player.vx + player.vz * player.vz) * PED_LOOKAHEAD + player.halfL + 6 : 0;
    rebuildGrid();

    for (const n of walkedNodes) n.walkers.length = 0;
    walkedNodes.length = 0;
    let pedBudget = jump ? 跳变重排上限.行人 : 6;
    const keepRadius = jump ? NEAR_RADIUS : PED_RADIUS;
    const keepRadiusSq = keepRadius * keepRadius;
    refreshSpawnWeights();
    const 重排预算毫秒 = 帧预算.配额('行人');
    const 重排起 = performance.now();
    for (let scanned = 0; scanned < NUM_PEDS && pedBudget > 0; scanned++) {
      if (performance.now() - 重排起 > 重排预算毫秒) break;
      const p = peds[pedCursor];
      pedCursor = (pedCursor + 1) % NUM_PEDS;
      if (p.index >= pedTarget) {
        if (p.placed) {
          const dx = p.x - focusX, dz = p.z - focusZ;
          if (jump || dx * dx + dz * dz > PED_SPAWN_DISTANCE * PED_SPAWN_DISTANCE || (hasView && !visible(p.x, p.z, 7))) {
            if (p.conversation) endConversation(p.conversation);
            p.placed = false;
            p.rig.placed = false;
          }
        }
        continue;
      }
      if (p.placed) {
        const dx = p.x - focusX, dz = p.z - focusZ;
        if (dx * dx + dz * dz <= keepRadiusSq) continue;
      }
      pedBudget--;
      spawnPed(p, jump ? 0 : 60, jump ? NEAR_RADIUS : 280, !jump);
    }
    fallen.length = 0;
    for (let i = 0; i < NUM_PEDS; i++) {
      const p = peds[i];
      if (!p.placed) continue;
      if (p.fall) fallen.push(p);
      else {
        行人让行(p, dt);
        行人挑衅(p);
        if (!p.反应) avoidPlayer(p);
      }
    }
    for (let m = 0; m < movers.length; m++) movers[m].dt = dt;
    meet(dt);
    gatherCurbs();
    挂钩场景();
    断肢池实例.更新(dt, worldGround);
    断肢尸群.begin();
    pedCrowd.begin();
    for (let i = 0; i < NUM_PEDS; i++) {
      const p = peds[i];
      if (!p.placed) continue;
      if (p.fall) {
        updateFall(p, dt);
        continue;
      }
      推进反应(p);
      恐慌传播(p);
      walk(p, dt);
      const hit = movers.length ? struck(p) : null;
      if (hit) {
        knockDown(p, hit);
        updateFall(p, dt);
        continue;
      }
      renderPed(p, dt);
    }
    pedCrowd.end();
    断肢尸群.end();
    更新图标();
  }

  let world = {
    ground: (x, z) => (取街块(x, z) ? SIDEWALK_Y : 0),
    colliders: null,
    contact: () => false
  };
  const fallen = []; 
  const _points = new Float64Array(17 * 3);
  const _bind = new Float64Array(17 * 3);
  const worldGround = (owner, x, z) => world.ground(x, z);
  let onHit = null; 

  function struck(p) {
    const rig = p.rig;
    if (!rig.placed) return null;
    let posed = false;
    for (let m = 0; m < movers.length; m++) {
      const mv = movers[m];
      if (!mv.knocks) continue;
      const dx = p.x - mv.x, dz = p.z - mv.z, reach = mv.shape.reach + 0.6;
      if (dx * dx + dz * dz > reach * reach) continue;
      const dt = Number.isFinite(mv.dt) && mv.dt > 0 ? mv.dt : 1 / 60;
      const 半长 = Math.max(Math.abs(mv.shape.zFront), Math.abs(mv.shape.zRear), 1);
      const 车体 = { x: mv.x, z: mv.z, prevX: mv.x - mv.vx * dt, prevZ: mv.z - mv.vz * dt,
        heading: mv.heading, halfW: mv.shape.xHalf, halfL: 半长, vx: mv.vx, vz: mv.vz };
      const 人体 = { x: p.x, z: p.z, prevX: p.x - rig.vx * dt, prevZ: p.z - rig.vz * dt,
        radius: 载具撞人参数.人半径, vx: rig.vx, vz: rig.vz };
      const 结果 = 扫掠撞人(车体, 人体, dt, 载具撞人参数);
      if (!结果 || 结果.车速 < KNOCK_SPEED) continue;
      if (!posed) {
        if (hasView && !visible(p.x, p.z, 7)) {
          if (p.fall) return null;
          rig.solve();
        }
        rig.ragdollPoints(_points);
        posed = true;
      }
      return { mover: mv, 结果 };
    }
    return null;
  }

  function knockDown(p, hit) {
    if (p.conversation) endConversation(p.conversation);
    const rig = p.rig;
    const ragdoll = p.ragdoll || (p.ragdoll = new 布娃娃());
    const mover = hit.mover;
    const 反应 = 计算撞人反应(hit.结果, 载具撞人参数);
    if (!p.fall || p.fall.mode !== 'tumble') {
      rig.ragdollPoints(_points);
      const vx = p.fall ? 0 : rig.vx, vz = p.fall ? 0 : rig.vz;
      ragdoll.start(_points, rig.ragdollBind(_bind), rig.s, vx, 0, vz);
      ragdoll.kick(反应.推力X, 反应.推力Z, Math.hypot(反应.推力X, 反应.推力Z));
    }
    ragdoll.wake();
    const f = p.fall || (p.fall = p.fallState || (p.fallState = { mode: '', time: 0, lie: 0, start: 0, x: 0, z: 0, yaw: 0, ground: 0, rise: null, pose: null }));
    f.mode = 'tumble';
    f.time = 0;
    f.lie = 0;
    f.时序 = null;
    p.v = 0;
    p.pause = 0;
    p.waiting = false;
    p.walkAt = -1;
    p.shift = p.shiftTarget = 0;
    p.最近命中 = null;
    触发恐慌(p.x, p.z, 恐慌参数.倒地半径);
    if (onHit) onHit(p, mover);
  }

  function 射击命中(起点, 方向, 最远 = 120) {
    let 最近 = null;
    for (const p of peds) {
      if (!p.rig.placed || p.fall) continue;
      const 命中 = 射线命中行人(起点, 方向, { x: p.x, z: p.z }, 最远);
      if (!命中) continue;
      if (最近 && 命中.距离 >= 最近.距离) continue;
      const 横向 = (命中.x - p.x) * Math.cos(p.rig.yaw) - (命中.z - p.z) * Math.sin(p.rig.yaw);
      const 高度比 = (命中.y - 街面命中参数.行人最低高) / (街面命中参数.行人最高高 - 街面命中参数.行人最低高);
      const 部位 = 判定命中部位(高度比, Math.abs(横向) / 街面命中参数.行人半径);
      最近 = { 行人: p, 距离: 命中.距离, x: 命中.x, y: 命中.y, z: 命中.z, 部位, 侧: 横向 };
    }
    if (最近) 最近.行人.最近命中 = { 部位: 最近.部位, 距离: 最近.距离, 侧: 最近.侧, 时刻: clock };
    return 最近;
  }

  function 视线遮挡距离(起点, 方向, 最远) {
    const 查询 = world.colliders;
    if (!查询 || !起点 || !方向) return Infinity;
    const 终点X = 起点.x + 方向.x * 最远;
    const 终点Z = 起点.z + 方向.z * 最远;
    const 终点Y = 起点.y + 方向.y * 最远;
    const 半径 = Math.hypot(终点X - 起点.x, 终点Z - 起点.z) / 2 + 2;
    let 最近 = Infinity;
    for (const 体 of 查询((起点.x + 终点X) / 2, (起点.z + 终点Z) / 2, 半径)) {
      if ((体.maxY ?? 0) < 1.5) continue;
      const 比例 = 线段穿体比例(体, 起点.x, 起点.y, 起点.z, 终点X, 终点Y, 终点Z);
      if (比例 === null || 比例 <= 0.001) continue;
      const 距离 = 比例 * 最远;
      if (距离 < 最近) 最近 = 距离;
    }
    return 最近;
  }

  function 射击倒下(p, 推力X, 推力Z) {
    if (!p || !p.rig.placed) return false;
    if (p.conversation) endConversation(p.conversation);
    const rig = p.rig;
    const ragdoll = p.ragdoll || (p.ragdoll = new 布娃娃());
    const 最近 = p.最近命中;
    const 部位 = 受击部位映射[最近?.部位] ?? '胸';
    const 力度 = 射击力度(最近?.距离);
    const 反应 = 取受击反应(部位, 力度);
    const 冲量 = 受击冲量(推力X, 推力Z, 部位, 力度);
    if (!p.fall || p.fall.mode !== 'tumble') {
      rig.ragdollPoints(_points);
      const vx = p.fall ? 0 : rig.vx, vz = p.fall ? 0 : rig.vz;
      ragdoll.start(_points, rig.ragdollBind(_bind), rig.s, vx, 0, vz);
      ragdoll.kick(冲量.推力X, 冲量.推力Z, 冲量.速度);
    }
    ragdoll.wake();
    const f = p.fall || (p.fall = p.fallState || (p.fallState = { mode: '', time: 0, lie: 0, start: 0, x: 0, z: 0, yaw: 0, ground: 0, rise: null, pose: null }));
    f.mode = 'tumble';
    f.time = 0;
    f.lie = 0;
    f.时序 = 反应.布娃娃 ? new 倒地时序(反应) : null;
    p.v = 0;
    p.pause = 0;
    p.waiting = false;
    p.walkAt = -1;
    p.shift = p.shiftTarget = 0;
    尝试断肢(p, 推力X, 推力Z);
    触发恐慌(p.x, p.z, 恐慌参数.倒地半径);
    return true;
  }

  function updateFall(p, dt) {
    if (p.恐慌事件) {
      p.恐慌事件 = 0;
      p.恐慌激活 = 0;
      p.恐慌传播到 = 0;
    }
    if (p.fall.mode !== 'tumble' && movers.length) {
      const hit = struck(p);
      if (hit) knockDown(p, hit);
    }
    const f = p.fall, rig = p.rig, ragdoll = p.ragdoll;
    const dx = p.x - focusX, dz = p.z - focusZ;
    const distSq = dx * dx + dz * dz;
    const draw = !hasView || visible(p.x, p.z, 7);
    f.time += dt;
    if (f.mode === 'tumble') {
      if (distSq < RAGDOLL_RANGE * RAGDOLL_RANGE) ragdoll.step(dt, world, movers);
      p.x = ragdoll.pelvisX;
      p.z = ragdoll.pelvisZ;
      if (draw) rig.fromRagdoll(ragdoll.x);
      f.lie = ragdoll.asleep ? f.lie + dt : 0;
      if (f.时序) {
        const 结果 = f.时序.推进(dt, ragdoll.静止);
        if (结果.阶段 === '起身' && !p.断肢码 && !ragdoll.contact.includes(2) && !ragdoll.covered(movers)) startRise(p);
      } else {
        const wait = Math.min(LIE_MAX, LIE_MIN + ragdoll.impact * 0.22);
        if (!p.断肢码 && (f.lie > wait || f.time > LIE_LIMIT) && !ragdoll.contact.includes(2) && !ragdoll.covered(movers)) startRise(p);
      }
    } else if (f.mode === 'rise') {
      const t = clock - f.start;
      const rise = f.rise;
      if (t >= rise.duration) {
        const ahead = rise.forward * rig.s;
        p.x = f.x + Math.sin(f.yaw) * ahead;
        p.z = f.z + Math.cos(f.yaw) * ahead;
        f.mode = 'return';
        f.time = 0;
        rig.update(dt, p.x, p.z, f.yaw, worldGround, p, 0, draw);
      } else {
        rig.rise(t, f.x, f.z, f.yaw, f.ground, rise);
        if (t < 起身混合比例) rig.blendPose(f.pose, 1 - smoothstep(t / 起身混合比例));
      }
    } else {
      const t = clamp((p.x - p.ax) * p.ux + (p.z - p.az) * p.uz, 0, p.len);
      const tx = p.ax + p.ux * t, tz = p.az + p.uz * t;
      const ox = tx - p.x, oz = tz - p.z;
      const d = Math.sqrt(ox * ox + oz * oz);
      const step = Math.min(d, p.speed * 0.8 * Math.min(1, f.time / 0.6) * dt);
      if (d < 0.05 || f.time > 20) {
        p.x = tx;
        p.z = tz;
        p.t = t;
        p.fall = null;
        p.v = 0;
        p.pause = 0.4;
        p.avoidUntil = 0;
        p.resumeDir = 0;
        p.blocked = 0;
      } else {
        p.x += (ox / d) * step;
        p.z += (oz / d) * step;
      }
      rig.update(dt, p.x, p.z, d > 0.05 ? Math.atan2(ox, oz) : Math.atan2(p.ux * p.dir, p.uz * p.dir), p.fall ? worldGround : pedGround, p, 0, draw);
    }
    if (draw) pedCrowd.add(rig, Math.sqrt(distSq));
    if (p.断肢码) 断肢尸群.add(rig, 0);
  }

  function startRise(p) {
    const f = p.fall, rig = p.rig, ragdoll = p.ragdoll;
    rig.fromRagdoll(ragdoll.x);
    f.pose = f.pose || new Float32Array(rig.pose.length);
    f.pose.set(rig.pose);
    const prone = ragdoll.prone;
    const n = 布娃娃关节点.NECK * 3;
    f.x = ragdoll.pelvisX;
    f.z = ragdoll.pelvisZ;
    const hx = ragdoll.x[n] - f.x, hz = ragdoll.x[n + 2] - f.z;
    f.yaw = prone ? Math.atan2(hx, hz) : Math.atan2(-hx, -hz);
    f.ground = world.ground(f.x, f.z);
    f.rise = prone ? 俯卧起身时序 : 仰卧起身时序;
    f.mode = 'rise';
    f.start = clock;
    f.time = 0;
  }

  const smoothstep = (t) => (t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t));

  if (typeof globalThis === 'object') {
    globalThis.__leonida行人反应 = { 触发: 触发反应, 统计: 反应统计, 报案观者: 标记报案观者, 挑衅: 挑衅反应, 行人挑衅, 说话 };
  }

  return {
    peds, meshes: pedCrowd.meshes, update, fallen,
    恐慌: 触发恐慌,
    触发反应,
    标记报案观者,
    反应统计,
    挑衅反应,
    行人挑衅,
    轻击挑衅,
    枪响,
    断肢池: 断肢池实例,
    setWorld(w) { world = w; },
    setDensity(value) { densityScale = Math.max(0.1, Math.min(2, Number(value) || 1)); },
    setHitListener(listener) { onHit = listener; },
    设置行人环境(输入) {
      if (!输入) return { ...环境 };
      if (输入.区域) 环境.区域 = 输入.区域;
      if (输入.时段) 环境.时段 = 输入.时段;
      if (Number.isFinite(输入.雨量)) 环境.雨量 = 输入.雨量;
      for (const p of peds) {
        p.行为 = 按上下文选行为(环境.区域, 环境.时段, 环境.雨量, p.index);
        p.打伞 = 是否打伞({ 雨量: 环境.雨量 });
      }
      return { ...环境 };
    },
    射击命中,
    射击倒下,
    视线遮挡距离
  };
}

export { 创建行人系统 };
