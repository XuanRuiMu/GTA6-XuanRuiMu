import * as THREE from 'three/webgpu';
import * as 意图 from '../../input/意图.js';
import { 推进移动 } from './移动朝向.js';
import {
  岛屿边界,
  中央公园范围,
  取岛屿边界纵坐标,
  取街块,
  取街道纵坐标,
  罗斯福岛轮廓,
  总督岛轮廓,
  兰德尔岛轮廓,
  自由岛轮廓,
  埃利斯岛轮廓,
  磨石岛轮廓
} from './城市配置.js';
import { 在陆地内, 岸线夹持 } from '../../../shared/domain/陆地.js';
import { 创建车漆材质, 创建接触阴影材质 } from './TSL材质.js';
import { 台地高度 } from '../../../shared/domain/地面过渡.js';
import { 船只驱动步进, 船只驱动参数 } from '../../../shared/domain/船只手感.js';
import { 初始车辆状态, 步进车辆状态, 同步车辆状态, 取车辆参数按车型, 估算极速, 模拟加速到速度, 驱动常量 as 车辆驱动常量 } from '../../../shared/domain/车辆驱动模型.js';
import { 规范化辅助设置 } from '../../../shared/domain/驾驶辅助.js';
import { 取改装倍率 } from './车辆手感.js';
import { 取载具改装 } from './载具.js';
import { 取抓地参数, 转向几何, 过弯需求, 车型抓地型号 } from '../../../shared/domain/手感参数.js';
import {
  车身规格表,
  构建汽车几何体,
  构建车门侧补片,
  构建可转向轮几何体,
  取车头纵坐标,
  创建汽车轮材质,
  创建汽车放样材质
} from './汽车.js';
import {
  构建直升机机身几何体,
  构建直升机主旋翼几何体,
  构建直升机尾桨几何体,
  创建直升机放样材质
} from './直升机.js';
import { 行人群, 行人骨架 } from './行人.js';
import { 前照灯配置, 创建车辆前照灯, 布置车辆前照灯, 计算车辆灯光, 取车辆光晕, 按天气自动开灯 } from './车灯.js';
import { 取减速度 } from './车辆姿态.js';

const 玩家车灯参数 = Object.freeze({
  转向灯阈值: 0.18,
  转向符号: -1,
  倒车速度阈值: -0.2,
  远光倍率: 1.55,
  默认画质档: 'medium',
  前灯片倍率: 3.2,
  刹车片倍率: 2.2,
  转向片倍率: 1.8,
  倒车片倍率: 1.7,
  灯片尺寸: Object.freeze([0.2, 0.09, 0.04]),
  环境时段: 'golden',
  环境雨量: 0
});

function 取玩家车灯环境() {
  const 状态 = globalThis.__game?.环境状态;
  return {
    时段: typeof 状态?.时段 === 'string' ? 状态.时段 : 玩家车灯参数.环境时段,
    雨量: Number.isFinite(状态?.雨量) ? 状态.雨量 : 玩家车灯参数.环境雨量
  };
}

function 取玩家车灯档位() {
  const 档 = globalThis.__game?.quality?.档位;
  return 档 === 'low' || 档 === 'high' || 档 === 'medium' ? 档 : 玩家车灯参数.默认画质档;
}
import { 布莱恩特公园草坪 } from './地标.js';
import { 多边形接触 } from './建筑碰撞.js';
import { 读取人物资源, 准备人物模型 } from './人物资源.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { 拆分片段表, 分层播放器 } from './动作分层.js';
import { 取战斗姿态 } from './战斗姿态.js';
import { 动作名转状态 } from '../../../shared/domain/动画过渡.js';
import { 角度差, 转身滞后, 坡地倾角, 落地冲击强度, 缓冲衰减, 落地缓冲下降 } from '../../../shared/domain/动画分层.js';
import { 取动画步长 } from './程序化动作.js';
import { 追加程序化动作 } from './程序化动作.js';
import { 读取车辆模型 } from './载具资源.js';
import { 当前动作播放, 清洗动作 } from '../../../shared/domain/角色动作.js';
import { 载具冲击速度 } from './车辆物理.js';

const 外围陆地 = [罗斯福岛轮廓, 总督岛轮廓, 兰德尔岛轮廓, 自由岛轮廓, 埃利斯岛轮廓, 磨石岛轮廓].filter(poly => poly.length > 2);


const SPAWN_Z = 取街道纵坐标(37);
const groundCollider = { type: 'ground' };

const 玩家车辆型号 = 车型抓地型号('taxi');
const 玩家车辆参数 = 取车辆参数按车型(玩家车辆型号);
const 车辆驱动参数表 = Object.freeze({
  侧向上限系数: 1.2,
  侧倾系数: 0.012,
  侧倾上限: 0.09,
  俯仰系数: 0.026,
  俯仰上限: 0.22,
  横滚上限: 0.26,
  地面碰撞半径: 1.35,
  轮周米: 0.35,
  车轮最大步: 0.48,
  名次速度上限: 52,
  服务器步长秒: 0.05,
  倒车啮合余量: 0.01,
  船只吃水高度: -2.2,
  船只浮沉振幅: 0.06,
  船只浮沉频率: 0.002
});
const 玩家车辆加速度参考 = Math.max(车辆驱动参数表.俯仰上限, 10 / Math.max(0.1, 模拟加速到速度(玩家车辆参数, 10).秒));
const CAR_DRIVE = Object.freeze({
  speed: 估算极速(玩家车辆参数),
  acceleration: 玩家车辆加速度参考,
  wheelbase: 转向几何.轴距,
  cornering: 转向几何.过弯系数
});
const BICYCLE_DRIVE = {
  speed: 19, reverseSpeed: 4.5, acceleration: 6.5,
  powerSpeed: 10.5, 
  rolling: 0.1, drag: 0.004, coast: 0.45, brake: 10.5
};

function driveSpeed(speed, throttle, dt, drive) {
  if (speed * throttle < 0 && Math.abs(speed) < 0.05) speed = 0;
  const braking = speed * throttle < 0;
  const magnitude = Math.abs(speed);
  const deceleration = drive.rolling + (!throttle ? drive.coast : braking ? Math.abs(throttle) * drive.brake : 0);
  const coasting = Math.max(0, magnitude - deceleration * dt) / (1 + drive.drag * magnitude * dt);
  if (!throttle || braking) return Math.sign(speed) * coasting;

  const limit = throttle < 0 ? drive.reverseSpeed : drive.speed;
  let acceleration = drive.acceleration;
  if (drive.powerSpeed) acceleration *= drive.powerSpeed / Math.max(drive.powerSpeed, magnitude);
  return Math.sign(throttle) * Math.min(Math.max(limit, coasting), coasting + Math.abs(throttle) * acceleration * dt);
}

export function 取驾驶辅助设置() {
  const 游戏 = globalThis.__game;
  return 规范化辅助设置(游戏 && 游戏.设置 ? 游戏.设置.驾驶辅助 : null);
}

export function 取实体改装倍率(实体) {
  return 取改装倍率(取载具改装(实体));
}

export function 组装车辆输入(按键, 车速) {
  const 键 = 按键 || {};
  const 前进 = 键.forward ? 1 : 0;
  const 后退 = 键.backward ? 1 : 0;
  const 转向 = (键.left ? 1 : 0) - (键.right ? 1 : 0);
  const 速 = Number.isFinite(车速) ? 车速 : 0;
  let 油门 = 0;
  let 刹车 = 0;
  if (前进 > 0 && 后退 > 0) {
    刹车 = 1;
  } else if (前进 > 0) {
    if (速 < -车辆驱动常量.倒挡切换速度) 刹车 = 1;
    else 油门 = 1;
  } else if (后退 > 0) {
    if (速 > 车辆驱动常量.倒挡切换速度) 刹车 = 1;
    else 油门 = 1;
  }
  return { 油门, 刹车, 转向, 手刹: 键.up === true, 倒车: 后退 > 0 && 前进 === 0 && 速 <= 车辆驱动常量.倒挡切换速度 };
}

export function 步进玩家车辆(前状态, 输入, 车型, 间隔秒, 辅助, 倍率) {
  const 源 = 输入 || {};
  let 状态 = 前状态;
  if (源.倒车 === true) {
    const 啮合速度 = 车辆驱动常量.倒挡切换速度 + 车辆驱动参数表.倒车啮合余量;
    状态 = 前状态.纵向速度 > -啮合速度 || 前状态.挡位 !== -1
      ? Object.freeze({ ...前状态, 挡位: -1, 纵向速度: Math.min(前状态.纵向速度, -啮合速度) })
      : 前状态;
  }
  const 步 = Math.max(0, Math.min(车辆驱动常量.最大步长秒, Number(间隔秒) || 0));
  return 步进车辆状态(
    状态,
    { 油门: 源.油门 || 0, 刹车: 源.刹车 || 0, 转向: 源.转向 || 0, 手刹: 源.手刹 === true },
    取车辆参数按车型(车型),
    辅助,
    步,
    倍率
  );
}

const personGround = (controllers, x, z) => controllers.getGroundHeight(x, z, 'person');

const 步行速度 = 4;
const 冲刺速度 = 6;
const 潜行速度 = 1.5;
const 移动加速度 = 40;
const 移动摩擦 = 40;
const 转身速率 = 2.6;

const 控制器键映射 = Object.freeze({
  forward: '前进',
  backward: '后退',
  left: '左移',
  right: '右移',
  up: '跳跃',
  down: '下降',
  diveUp: '上浮',
  diveDown: '下潜',
  sprint: '冲刺',
  crouch: '潜行'
});

function collisionBody(mode, radius, heading, margin = 0) {
  const car = mode === 'car';
  const sin = Math.sin(heading), cos = Math.cos(heading);
  const hx = 0.86 + margin, hz = 2.18 + margin;
  return {
    car, sin, cos, hx, hz, radius: radius + margin,
    extX: car ? Math.abs(cos) * hx + Math.abs(sin) * hz : radius + margin,
    extZ: car ? Math.abs(sin) * hx + Math.abs(cos) * hz : radius + margin,
    bottom: mode === 'helicopter' ? -0.25 : 0,
    top: mode === 'helicopter' ? 3.2 : car ? 1.8 : 1.9
  };
}

function buildingContact(c, x, y, z, body, contact) {
  if (y + body.bottom >= c.maxY || y + body.top <= (c.minY ?? 0)) return false;
  if (x + body.extX <= c.minX || x - body.extX >= c.maxX || z + body.extZ <= c.minZ || z - body.extZ >= c.maxZ) return false;
  if (c.polygon) return 多边形接触(c.polygon, x, z, body, contact);
  const o = c.obb;
  const cs = o ? o.cs : 1, sn = o ? o.sn : 0;
  const hx = o ? o.hx : (c.maxX - c.minX) * 0.5;
  const hz = o ? o.hz : (c.maxZ - c.minZ) * 0.5;
  const dx = x - (o ? o.cx : (c.minX + c.maxX) * 0.5);
  const dz = z - (o ? o.cz : (c.minZ + c.maxZ) * 0.5);
  const lx = dx * cs - dz * sn, lz = dx * sn + dz * cs;
  let nx = 0, nz = 0, depth = Infinity;
  if (body.car) {
    const ls = body.sin * cs - body.cos * sn, lc = body.sin * sn + body.cos * cs;
    for (let axis = 0; axis < 4; axis++) {
      const ax = axis === 0 ? 1 : axis === 1 ? 0 : axis === 2 ? lc : ls;
      const az = axis === 0 ? 0 : axis === 1 ? 1 : axis === 2 ? -ls : lc;
      const distance = lx * ax + lz * az;
      const overlap = hx * Math.abs(ax) + hz * Math.abs(az)
        + body.hx * Math.abs(ax * lc - az * ls) + body.hz * Math.abs(ax * ls + az * lc) - Math.abs(distance);
      if (overlap <= 0) return false;
      if (overlap < depth) {
        depth = overlap;
        const sign = distance <= 0 ? -1 : 1;
        nx = ax * sign; nz = az * sign;
      }
    }
  } else {
    const qx = lx - Math.max(-hx, Math.min(hx, lx));
    const qz = lz - Math.max(-hz, Math.min(hz, lz));
    const distance = Math.hypot(qx, qz);
    if (distance >= body.radius) return false;
    if (distance > 0) {
      nx = qx / distance; nz = qz / distance;
      depth = body.radius - distance;
    } else if (hx - Math.abs(lx) <= hz - Math.abs(lz)) {
      nx = lx <= 0 ? -1 : 1;
      depth = hx - Math.abs(lx) + body.radius;
    } else {
      nz = lz <= 0 ? -1 : 1;
      depth = hz - Math.abs(lz) + body.radius;
    }
  }
  if (contact) {
    contact.nx = nx * cs + nz * sn;
    contact.nz = -nx * sn + nz * cs;
    contact.depth = depth;
  }
  return true;
}

function createTaxiDoorDecalTexture() {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 128;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#ffbe14';
  ctx.fillRect(0, 0, 256, 128);
  ctx.fillStyle = '#111317';
  ctx.beginPath();
  ctx.arc(58, 64, 42, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffbe14';
  ctx.font = '900 32px Inter, Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('T', 58, 66);
  ctx.fillStyle = '#111317';
  ctx.textAlign = 'left';
  ctx.font = '900 26px Inter, Arial, sans-serif';
  ctx.fillText('VICE CITY TAXI', 112, 42);
  ctx.font = '700 15px JetBrains Mono, monospace';
  ctx.fillText('7Y48 · MEDALLION', 112, 68);
  ctx.font = '600 13px Inter, Arial, sans-serif';
  ctx.fillText('$3.00 INITIAL FARE', 112, 90);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 16;
  return tex;
}

function createNYLicensePlateTexture() {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 128;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#ffb81c';
  ctx.fillRect(0, 0, 256, 128);
  ctx.fillStyle = '#0d2244';
  ctx.fillRect(6, 6, 244, 24);
  ctx.fillStyle = '#ffb81c';
  ctx.font = '800 15px Inter, Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('LEONIDA', 128, 23);
  ctx.fillStyle = '#0d2244';
  ctx.font = '900 48px JetBrains Mono, monospace';
  ctx.fillText('7Y48', 128, 82); 
  ctx.font = '700 13px Inter, Arial, sans-serif';
  ctx.fillText('VCC TAXI', 128, 114);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 16;
  return tex;
}

export const 主角合批参数 = Object.freeze({
  图集格边: 1024,
  图集留白: 4,
  图集合并列数: 4,
  默认粗糙度: 1,
  默认金属度: 0,
  合并命名前缀: '主角合并',
  顶点色白: 0xffffff
});

export function 是主角武器节点(节点, 根) {
  for (let 当前 = 节点; 当前 && 当前 !== 根; 当前 = 当前.parent) {
    if (/weapon/i.test(当前.name || '')) return true;
  }
  return false;
}

export function 取主角部件(模型) {
  const 件们 = [];
  if (!模型 || typeof 模型.traverse !== 'function') return 件们;
  模型.traverse((节点) => {
    if (!节点.isMesh || !节点.geometry) return;
    const 材质 = Array.isArray(节点.material) ? 节点.material[0] : 节点.material;
    if (!材质) return;
    if (是主角武器节点(节点, 模型) || /weapon/i.test(材质.name || '')) return;
    件们.push({ 网格: 节点, 材质 });
  });
  return 件们;
}

export function 图集格位置(序号, 列数, 格边) {
  const 列 = Math.max(1, Math.floor(列数) || 1);
  const 序 = Math.max(0, Math.floor(序号) || 0);
  return { x: (序 % 列) * 格边, y: Math.floor(序 / 列) * 格边 };
}

export function 规划主角图集(项们) {
  const 格边 = 主角合批参数.图集格边;
  const 留白 = 主角合批参数.图集留白;
  const 唯一 = [];
  const 见过 = new Set();
  for (const 项 of 项们 ?? []) {
    if (!项 || typeof 项.键 !== 'string' || !项.键 || 见过.has(项.键)) continue;
    见过.add(项.键);
    唯一.push(项);
  }
  const 列数 = Math.max(1, Math.ceil(Math.sqrt(唯一.length || 1)));
  const 边长 = 格边 * 列数;
  const 格 = new Map();
  唯一.forEach((项, 序) => {
    const 位 = 图集格位置(序, 列数, 格边);
    const 宽 = Math.max(1, Math.min(Math.round(Number(项.宽)) || 格边, 格边 - 留白 * 2));
    const 高 = Math.max(1, Math.min(Math.round(Number(项.高)) || 格边, 格边 - 留白 * 2));
    格.set(项.键, {
      列: 序 % 列数,
      行: Math.floor(序 / 列数),
      x: 位.x + 留白,
      y: 位.y + 留白,
      宽,
      高,
      u0: (位.x + 留白) / 边长,
      v0: (位.y + 留白) / 边长,
      u宽: 宽 / 边长,
      v高: 高 / 边长
    });
  });
  return { 边长, 列数, 格边, 行数: Math.ceil(唯一.length / 列数), 格 };
}

export function 转写图集坐标(uv属性, 格) {
  const 数 = Number(uv属性?.count) || 0;
  const 结果 = new Float32Array(数 * 2);
  if (!格 || !数) return 结果;
  for (let i = 0; i < 数; i++) {
    const u = Math.min(1, Math.max(0, uv属性.getX(i)));
    const v = Math.min(1, Math.max(0, uv属性.getY(i)));
    结果[i * 2] = 格.u0 + u * 格.u宽;
    结果[i * 2 + 1] = 格.v0 + v * 格.v高;
  }
  return 结果;
}

export function 规整主角几何(几何, 选项 = {}) {
  const 位置 = 几何?.getAttribute?.('position');
  if (!位置 || !位置.count) return null;
  const 数 = 位置.count;
  const 结果 = new THREE.BufferGeometry();
  const 位置数组 = new Float32Array(数 * 3);
  for (let i = 0; i < 数; i++) {
    位置数组[i * 3] = 位置.getX(i);
    位置数组[i * 3 + 1] = 位置.getY(i);
    位置数组[i * 3 + 2] = 位置.getZ(i);
  }
  结果.setAttribute('position', new THREE.BufferAttribute(位置数组, 3));
  const 法线 = 几何.getAttribute('normal');
  const 法线数组 = new Float32Array(数 * 3);
  if (法线) {
    for (let i = 0; i < 数; i++) {
      法线数组[i * 3] = 法线.getX(i);
      法线数组[i * 3 + 1] = 法线.getY(i);
      法线数组[i * 3 + 2] = 法线.getZ(i);
    }
  }
  结果.setAttribute('normal', new THREE.BufferAttribute(法线数组, 3));
  const uv源 = 几何.getAttribute('uv');
  结果.setAttribute('uv', new THREE.BufferAttribute(选项.图集格 ? 转写图集坐标(uv源, 选项.图集格) : new Float32Array(数 * 2), 2));
  const 骨索引源 = 几何.getAttribute('skinIndex');
  const 骨索引 = new Float32Array(数 * 4);
  if (骨索引源) {
    for (let i = 0; i < 数; i++) {
      骨索引[i * 4] = 骨索引源.getX(i);
      骨索引[i * 4 + 1] = 骨索引源.getY(i);
      骨索引[i * 4 + 2] = 骨索引源.getZ(i);
      骨索引[i * 4 + 3] = 骨索引源.getW(i);
    }
  }
  结果.setAttribute('skinIndex', new THREE.BufferAttribute(骨索引, 4));
  const 骨权重源 = 几何.getAttribute('skinWeight');
  const 骨权重 = new Float32Array(数 * 4);
  if (骨权重源) {
    for (let i = 0; i < 数; i++) {
      骨权重[i * 4] = 骨权重源.getX(i);
      骨权重[i * 4 + 1] = 骨权重源.getY(i);
      骨权重[i * 4 + 2] = 骨权重源.getZ(i);
      骨权重[i * 4 + 3] = 骨权重源.getW(i);
    }
  }
  结果.setAttribute('skinWeight', new THREE.BufferAttribute(骨权重, 4));
  if (选项.顶点色) {
    const 色 = 选项.顶点色;
    const 颜色数组 = new Float32Array(数 * 3);
    for (let i = 0; i < 数; i++) {
      颜色数组[i * 3] = Number.isFinite(色.r) ? 色.r : 1;
      颜色数组[i * 3 + 1] = Number.isFinite(色.g) ? 色.g : 1;
      颜色数组[i * 3 + 2] = Number.isFinite(色.b) ? 色.b : 1;
    }
    结果.setAttribute('color', new THREE.BufferAttribute(颜色数组, 3));
  }
  const 索引源 = 几何.getIndex();
  if (索引源 && 索引源.count) {
    const 索引数组 = new Uint32Array(索引源.count);
    for (let i = 0; i < 索引源.count; i++) 索引数组[i] = 索引源.getX(i);
    结果.setIndex(new THREE.BufferAttribute(索引数组, 1));
  }
  return 结果;
}

export function 合并主角几何(几何们) {
  const 有效 = (几何们 ?? []).filter((几何) => 几何 && 几何.getAttribute('position'));
  if (!有效.length) return null;
  if (有效.length === 1) return 有效[0];
  const 合并 = mergeGeometries(有效, false);
  return 合并 && 合并.getAttribute('position') ? 合并 : null;
}

export function 主角部件分组(件们) {
  const 贴图件 = [];
  const 纯色件 = [];
  for (const 件 of 件们 ?? []) {
    if (件?.材质?.map?.image) 贴图件.push(件);
    else if (件) 纯色件.push(件);
  }
  return { 贴图件, 纯色件 };
}

function 建主角材质(参数, 名称) {
  const 材质 = new THREE.MeshStandardMaterial({
    color: 主角合批参数.顶点色白,
    roughness: 主角合批参数.默认粗糙度,
    metalness: 主角合批参数.默认金属度,
    side: THREE.DoubleSide,
    ...参数
  });
  材质.name = 名称;
  return 材质;
}

function 取贴图图像(贴图) {
  const 图像 = 贴图?.image;
  if (!图像) return null;
  const 宽 = Number(图像.width);
  const 高 = Number(图像.height);
  if (!Number.isFinite(宽) || !Number.isFinite(高) || 宽 <= 0 || 高 <= 0) return null;
  return { 图像, 宽, 高 };
}

function 建画布(宽, 高) {
  if (typeof OffscreenCanvas === 'function') return new OffscreenCanvas(宽, 高);
  if (typeof document === 'undefined' || typeof document.createElement !== 'function') return null;
  const 画布 = document.createElement('canvas');
  画布.width = 宽;
  画布.height = 高;
  return 画布;
}

function 补图集边(笔, 图像项, 格, 留白) {
  const { 图像, 宽, 高 } = 图像项;
  笔.drawImage(图像, 0, 0, 宽, 1, 格.x, 格.y - 留白, 格.宽, 留白);
  笔.drawImage(图像, 0, 高 - 1, 宽, 1, 格.x, 格.y + 格.高, 格.宽, 留白);
  笔.drawImage(图像, 0, 0, 1, 高, 格.x - 留白, 格.y, 留白, 格.高);
  笔.drawImage(图像, 宽 - 1, 0, 1, 高, 格.x + 格.宽, 格.y, 留白, 格.高);
}

export function 烤主角图集(贴图项们, 规划) {
  const 画布 = 建画布(规划.边长, 规划.边长);
  if (!画布) return null;
  const 笔 = typeof 画布.getContext === 'function' ? 画布.getContext('2d') : null;
  if (!笔) return null;
  const 留白 = 主角合批参数.图集留白;
  for (const 项 of 贴图项们) {
    const 格 = 规划.格.get(项.键);
    const 图像项 = 取贴图图像(项.贴图);
    if (!格 || !图像项) return null;
    try {
      笔.drawImage(图像项.图像, 0, 0, 图像项.宽, 图像项.高, 格.x, 格.y, 格.宽, 格.高);
      补图集边(笔, 图像项, 格, 留白);
    } catch {
      return null;
    }
  }
  const 纹理 = new THREE.CanvasTexture(画布);
  纹理.colorSpace = THREE.SRGBColorSpace;
  纹理.flipY = false;
  纹理.wrapS = THREE.ClampToEdgeWrapping;
  纹理.wrapT = THREE.ClampToEdgeWrapping;
  纹理.anisotropy = 4;
  纹理.needsUpdate = true;
  return 纹理;
}

function 按材质收集零件(件们) {
  const 组 = new Map();
  for (const 件 of 件们) {
    const 材质 = 件.材质;
    if (!组.has(材质)) 组.set(材质, []);
    组.get(材质).push(件);
  }
  return 组;
}

function 添加入批网格(父, 模板, 几何, 材质, 名称) {
  if (!父 || !几何) return null;
  几何.computeBoundingSphere();
  const 网格 = new THREE.SkinnedMesh(几何, 材质);
  网格.name = `${主角合批参数.合并命名前缀}:${名称}`;
  网格.castShadow = true;
  网格.receiveShadow = true;
  网格.frustumCulled = false;
  网格.bind(模板.skeleton, 模板.bindMatrix.clone());
  父.add(网格);
  return 网格;
}

export function 合批主角模型(模型) {
  const 件们 = 取主角部件(模型);
  if (件们.length < 2) return null;
  const 父 = 件们[0].网格.parent;
  if (!父) return null;
  const 模板 = 件们[0].网格;
  const { 贴图件, 纯色件 } = 主角部件分组(件们);
  const 批表 = [];
  if (贴图件.length) {
    const 去重 = new Map();
    for (const 件 of 贴图件) {
      if (去重.has(件.材质.map.uuid)) continue;
      去重.set(件.材质.map.uuid, 件.材质.map);
    }
    const 项们 = [...去重.values()].map((贴图) => {
      const 图像项 = 取贴图图像(贴图);
      return { 键: 贴图.uuid, 贴图, 宽: 图像项?.宽 ?? 主角合批参数.图集格边, 高: 图像项?.高 ?? 主角合批参数.图集格边 };
    });
    const 规划 = 规划主角图集(项们);
    const 纹理 = 烤主角图集(项们, 规划);
    if (纹理) {
      const 材质 = 建主角材质({ map: 纹理 }, '主角图集');
      const 几何 = 合并主角几何(贴图件.map((件) => 规整主角几何(件.网格.geometry, { 图集格: 规划.格.get(件.材质.map.uuid) })));
      const 网格 = 添加入批网格(父, 模板, 几何, 材质, '图集');
      if (网格) 批表.push({ 网格, 材质, 规划, 纹理 });
    } else {
      for (const [材质, 组件] of 按材质收集零件(贴图件)) {
        const 几何 = 合并主角几何(组件.map((件) => 规整主角几何(件.网格.geometry)));
        const 网格 = 添加入批网格(父, 模板, 几何, 材质, 材质.name || '贴图');
        if (网格) 批表.push({ 网格, 材质 });
      }
    }
  }
  if (纯色件.length) {
    const 材质 = 建主角材质({ vertexColors: true }, '主角纯色');
    const 几何 = 合并主角几何(纯色件.map((件) => 规整主角几何(件.网格.geometry, { 顶点色: 件.材质.color })));
    const 网格 = 添加入批网格(父, 模板, 几何, 材质, '纯色');
    if (网格) 批表.push({ 网格, 材质 });
  }
  if (!批表.length) return null;
  for (const 件 of 件们) if (件.网格.parent) 件.网格.parent.remove(件.网格);
  return { 网格们: 批表.map((批) => 批.网格), 材质们: 批表.map((批) => 批.材质), 批数: 批表.length, 图集: 批表[0]?.纹理 ?? null, 规划: 批表[0]?.规划 ?? null };
}

class 第三人称控制器管理 {
  constructor(scene, colliders = []) {
    this.scene = scene;
    this.colliders = colliders;
    this.室内碰撞 = null;
    this._colliderCells = null; 
    this.activeMode = 'person'; 

    this.keys = {
      forward: 0,
      backward: 0,
      left: 0,
      right: 0,
      up: 0,
      down: 0,
      diveUp: 0,
      diveDown: 0,
      sprint: 0,
      crouch: 0
    };

    this.entities = {
      person: this.createPersonEntity(),
      car: this.createCarEntity(),
      cyclist: this.createCyclistEntity(),
      helicopter: this.createHelicopterEntity(),
      boat: this.createBoatEntity()
    };

    Object.values(this.entities).forEach((ent) => {
      if (ent.mesh) {
        ent.mesh.traverse((child) => {
          if (
            child.isMesh &&
            !child.material?.isMeshBasicNodeMaterial &&
            child.material?.type !== 'MeshBasicNodeMaterial' &&
            !child.material?.transparent
          ) {
            child.castShadow = true;
            child.receiveShadow = true;
          }
        });
      }
    });

  }

  setCollisionListener(listener) {
    this._collisionListener = typeof listener === 'function' ? listener : null;
    this._collisionEvent ??= { a: null, b: null, kind: '', x: 0, y: 0, z: 0, nx: 0, ny: 0, nz: 0, speed: 0 };
  }

  reportCollision(a, b, kind, x, y, z, nx, ny, nz, speed) {
    if (!this._collisionListener || speed <= 0.5) return;
    const event = this._collisionEvent;
    event.a = a; event.b = b; event.kind = kind;
    event.x = x; event.y = y; event.z = z;
    event.nx = nx; event.ny = ny; event.nz = nz; event.speed = speed;
    this._collisionListener(event);
  }

  同步意图() {
    for (const [键名, 动作] of Object.entries(控制器键映射)) this.keys[键名] = 意图.取(动作);
  }

  setTouchInput(action, value) {
    意图.设(意图.输入源.触屏, 控制器键映射[action] ?? action, value);
    this.同步意图();
  }

  setGamepadInput(action, value) {
    意图.设(意图.输入源.手柄, 控制器键映射[action] ?? action, value);
    this.同步意图();
  }

  clearTouchInput() {
    意图.清源(意图.输入源.触屏);
    this.同步意图();
  }

  clearGamepadInput() {
    意图.清源(意图.输入源.手柄);
    this.同步意图();
  }

  resetInput() {
    意图.重置();
    this.同步意图();
  }

  设置室内碰撞(参数) {
    this.室内碰撞 = 参数 && typeof 参数.限制 === 'function' && Number.isFinite(参数.地面Y) ? 参数 : null;
  }

  清除室内碰撞() {
    this.室内碰撞 = null;
  }

  setMode(mode) {
    if (!this.entities[mode]) return;
    this.activeMode = mode;
    const active = this.entities[mode];
    if (active.mesh) active.mesh.visible = true;
    if (active.helmet) active.helmet.visible = true;
    if (mode === 'person') active._charHidden = false;
    else if (mode === 'cyclist') {
      active._riderHidden = false;
      active._posedX = NaN;
    }
    const car = this.entities.car;
    if (car) car.mesh.visible = mode === 'car';
    const cyclist = this.entities.cyclist;
    if (cyclist) cyclist.mesh.visible = mode === 'cyclist';
    const helicopter = this.entities.helicopter;
    if (helicopter) helicopter.mesh.visible = mode === 'helicopter';
    const boat = this.entities.boat;
    if (boat) boat.mesh.visible = mode === 'boat' || mode === 'person' && !!this.serverVehicleId;
    const person = this.entities.person;
    if (person) {
      person.mesh.visible = mode === 'person';
      for (const mesh of person.crowd.meshes) mesh.visible = mode === 'person' && !person.真实人物;
      if (person.真实人物) person.真实人物.容器.visible = mode === 'person';
    }
    if (car?.carState) car.carState.value.x = car.carState.value.w = 0;
  }

 设置服务器载具(vehicleId, seat = 'driver', mode = 'car', 型号 = null) {
    const allowed = seat === 'driver' && this.entities[mode] ? mode : 'person';
    const ent = this.entities[allowed];
    if (!ent) return;
    if (allowed === 'car' && 型号) ent.车辆型号 = 车型抓地型号(型号);
    if (this.activeMode !== allowed) this.resetInput();
    const 模式改变 = this.activeMode !== allowed || this.serverVehicleId !== (vehicleId || null);
    this.activeMode = allowed;
    this.serverVehicleId = vehicleId || null;
    this.serverSeat = seat;
    this.serverSwimming = false;
    if (!模式改变) return;
    if (allowed === 'person') {
      ent._charHidden = false;
      if (ent.真实人物) ent.真实人物.容器.visible = true;
    }
    this.setMode(allowed);
  }

  设置服务器游泳(游泳) {
    if (this.serverSwimming === 游泳) return;
    this.serverSwimming = 游泳;
    if (游泳) {
      this.serverVehicleId = null;
      this.activeMode = 'person';
      this.setMode('person');
      this.entities.person.position.y = -1.2;
    }
  }

  设置服务器跳伞(跳伞) {
    if (this.serverParachuting === 跳伞) return;
    this.serverParachuting = 跳伞;
    if (!跳伞) return;
    this.serverVehicleId = null;
    this.activeMode = 'person';
    this.setMode('person');
    this.entities.person.position.y = Math.max(0, this.entities.person.position.y);
  }

  设置服务器潜水(潜水) {
    if (this.serverDiving === 潜水) return;
    this.serverDiving = 潜水;
    if (!潜水) return;
    this.serverVehicleId = null;
    this.serverParachuting = false;
    this.serverSwimming = false;
    this.activeMode = 'person';
    this.setMode('person');
    this.entities.person.position.y = Math.min(this.entities.person.position.y, -4.8);
  }

  同步服务器高度(y) {
    if (!Number.isFinite(y)) return;
    const ent = this.getActiveEntity();
    if (!ent) return;
    ent.position.y = y;
    if (ent.mesh) ent.mesh.position.y = y;
  }

  同步服务器位置(position, heading = 0) {
    if (!position || !Number.isFinite(position.x) || !Number.isFinite(position.z)) return;
    const ent = this.getActiveEntity();
    if (!ent) return;
    const 朝向 = Number.isFinite(heading) ? heading : ent.heading;
    if (this.serverVehicleId) {
      ent.position.x = Number(position.x);
      ent.position.z = Number(position.z);
      const 服务器高度 = Number(position.y);
      ent.position.y = this.activeMode === 'helicopter' || this.activeMode === 'boat' || this.activeMode === 'person'
        ? (Number.isFinite(服务器高度) ? 服务器高度 : ent.position.y)
        : this.getGroundHeight(ent.position.x, ent.position.z, this.activeMode);
      if (this.activeMode !== 'boat') ent.heading = 朝向;
      if (ent.mesh) {
        ent.mesh.position.copy(ent.position);
        ent.mesh.rotation.y = ent.heading;
      }
      return;
    }
    const horizontal = Math.hypot(ent.position.x - position.x, ent.position.z - position.z);
    if (horizontal < 1.2) return;
    ent.position.x = Number(position.x);
    ent.position.z = Number(position.z);
    const 服务器高度 = Number(position.y);
    if (Number.isFinite(服务器高度)) ent.position.y = 服务器高度;
    ent.heading = 朝向;
    if (ent.mesh) {
      ent.mesh.position.copy(ent.position);
      ent.mesh.rotation.y = 朝向;
    }
  }

  getActiveEntity() {
    return this.entities[this.activeMode];
  }

  teleportActiveTo(x, z, heading = Math.PI, savedAltitude = null) {
    const ent = this.getActiveEntity();
    if (!Number.isFinite(heading)) heading = ent.heading;
    const heli = this.activeMode === 'helicopter';
    const altitude = heli ? Math.max(0.25, Math.min(380, savedAltitude ?? Math.max(92, ent.position.y))) : 0;
    const destination = this.findTeleportPosition(x, z, heading, altitude);
    if (!destination) return null;
    this.resetInput();
    ent.position.x = destination.x;
    ent.position.z = destination.z;
    ent.heading = heading;
    ent.position.y = heli ? altitude : this.getGroundHeight(destination.x, destination.z, this.activeMode);
    ent.speed = 0;
    if (this.activeMode === 'person') {
      ent.verticalVel = 0;
      ent.jumping = false;
      ent.jumpPrep = 0;
      ent.prevX = ent.position.x;
      ent.prevZ = ent.position.z;
      if (ent.shadow) {
        ent.shadow.position.y = 0.02;
        ent.shadow.scale.set(1, 1, 1);
      }
      ent._charHidden = false;
      if (ent.mesh) ent.mesh.visible = true;
      ent.rig.reset(ent.position.x, ent.position.z, ent.heading, personGround, this);
      ent.crowd.begin();
      ent.crowd.add(ent.rig, 0);
      ent.crowd.end();
    } else if (this.activeMode === 'car') {
      ent.prevX = ent.position.x;
      ent.prevZ = ent.position.z;
      ent.vx = ent.vz = ent.angularVel = ent.steerAngle = 0;
      ent.pitchVel = ent.rollVel = ent.heaveY = ent.heaveVel = 0;
      ent.chassisPivot.rotation.x = ent.chassisPivot.rotation.z = 0;
      ent.chassisPivot.position.y = 0;
      ent.lastCollisionSpark = null;
      for (const wheel of ent.wheels) if (wheel.isFront) wheel.steerPivot.rotation.y = 0;
      if (ent.carState) ent.carState.value.x = ent.carState.value.w = 0;
    } else if (this.activeMode === 'cyclist') {
      ent.leanAngle = ent.leanPivot.rotation.z = 0;
      ent._brakeHold = 0;
      ent._riderHidden = false;
      ent._posedX = NaN;
      if (ent.helmet) ent.helmet.visible = true;
    } else if (heli) {
      ent.verticalSpeed = ent.pitchAngle = ent.rollAngle = 0;
      ent.tiltPivot.rotation.x = ent.tiltPivot.rotation.z = 0;
      ent.tiltPivot.position.y = 0;
    }
    ent.mesh.position.copy(ent.position);
    ent.mesh.rotation.y = ent.heading;
    return { x: ent.position.x, z: ent.position.z };
  }

  修正落点(x, z) {
    if (!Number.isFinite(x) || !Number.isFinite(z)) return;
    const ent = this.getActiveEntity();
    if (!ent) return;
    ent.position.x = x;
    ent.position.z = z;
    ent.prevX = x;
    ent.prevZ = z;
    if (ent.mesh) {
      ent.mesh.position.x = x;
      ent.mesh.position.z = z;
    }
  }

  findTeleportPosition(x, z, heading, altitude) {
    if (!Number.isFinite(x) || !Number.isFinite(z)) return null;
    if (this.室内碰撞) return this.室内碰撞.限制(x, z, 0.48);
    const heli = this.activeMode === 'helicopter';
    const radius = heli ? 4.5 : this.activeMode === 'person' ? 0.48 : 0.65;
    const sinH = Math.sin(heading), cosH = Math.cos(heading);
    const shape = collisionBody(this.activeMode, radius, heading, 0.1);
    const reach = Math.max(shape.extX, shape.extZ);
    const margin = heli ? 6000 : 0;
    const entity = this.getActiveEntity();
    const body = { person: [0.48, 1.9], car: [2.4, 1.9], cyclist: [1.0, 1.9], helicopter: [6.2, 3.2], boat: [1.3, 1.6] };
    const others = Object.values(this.entities).filter(e => e !== entity && body[e.type]).map(e => ({
      x: e.position.x, z: e.position.z, radius: body[e.type][0],
      bottom: e.position.y - (e.type === 'helicopter' ? 0.7 : 0), top: e.position.y + body[e.type][1]
    }));
    const cameraBack = Math.cos(0.09) * entity.chaseDistance;
    const cameraUp = entity.chaseHeight + Math.sin(0.09) * entity.chaseDistance * 0.85;
    const clampPoint = (px, pz) => {
      pz = Math.max(岛屿边界.minZ + (heli ? -6000 : 30), Math.min(岛屿边界.maxZ + margin, pz));
      px = Math.max(岛屿边界.minX - margin, Math.min(岛屿边界.maxX + margin, px));
      if (!heli && 取岛屿边界纵坐标 && !在陆地内(px, pz, 取岛屿边界纵坐标(pz), 外围陆地)) {
        const shore = 取岛屿边界纵坐标(pz);
        const west = shore.westX + 8, east = shore.eastX - 8;
        if (west > east) return null;
        px = Math.max(west, Math.min(east, px));
      }
      return { x: px, z: pz };
    };
    const clear = (p) => {
      if (!p) return false;
      const baseY = heli ? altitude : this.getGroundHeight(p.x, p.z, this.activeMode);
      const viewTop = baseY + Math.max(body[entity.type][1], cameraUp);
      for (const other of others) {
        if (other.bottom > viewTop + 0.3 || other.top < baseY - (heli ? 0.7 : 0) - 0.3) continue;
        const dx = other.x - p.x, dz = other.z - p.z;
        const back = Math.max(0, Math.min(cameraBack, -dx * sinH - dz * cosH));
        if (Math.hypot(dx + sinH * back, dz + cosH * back) < other.radius + Math.max(body[entity.type][0], 0.5) + 0.1) return false;
      }
      for (const c of this.nearColliders(p.x, p.z, reach)) {
        if (buildingContact(c, p.x, baseY, p.z, shape)) return false;
      }
      return true;
    };
    const origin = clampPoint(x, z);
    if (clear(origin)) return origin;
    const cx = origin ? origin.x : Math.max(岛屿边界.minX, Math.min(岛屿边界.maxX, x));
    const cz = origin ? origin.z : Math.max(岛屿边界.minZ + 30, Math.min(岛屿边界.maxZ, z));
    for (let distance = 4; distance <= 256; distance += 4) {
      for (let i = 0; i < 32; i++) {
        const angle = i * Math.PI / 16;
        const p = clampPoint(cx + Math.cos(angle) * distance, cz + Math.sin(angle) * distance);
        if (clear(p)) return p;
      }
    }
    return null;
  }

  createPersonEntity() {
    const root = new THREE.Group();
    root.name = 'PlayerPerson';
    const crowd = new 行人群(1, { farDistance: Infinity });
    crowd.meshes.forEach((m) => this.scene.add(m));
    const rig = new 行人骨架({ seed: 4.2, scale: 1.0, girth: 1.02, hair: 0.18, armSwing: 1.0 });
    const 人物容器 = new THREE.Group();
    人物容器.name = '本地真实人物';
    人物容器.visible = false;
    root.add(人物容器);
    const 人物类型 = localStorage.getItem('leonida.character') === 'jason' ? 'jason' : 'lucia';
    const shadowGeo = new THREE.PlaneGeometry(0.95, 0.95);
    shadowGeo.rotateX(-Math.PI * 0.5);
    const pedShadow = new THREE.Mesh(shadowGeo, 创建接触阴影材质());
    pedShadow.position.y = 0.02;
    pedShadow.renderOrder = 998;
    root.add(pedShadow);
    this.scene.add(root);
    const 实体 = {
      type: 'person',
      label: 'Pedestrian',
      mesh: root,
      shadow: pedShadow,
      crowd,
      rig,
      真实人物: null,
      人物就绪: null,
      position: new THREE.Vector3(-11.6, 岛屿边界.sidewalkHeight, SPAWN_Z + 12),
      prevX: -11.6,
      prevZ: SPAWN_Z + 12,
      heading: 0,
      speed: 0,
      verticalVel: 0,
      jumping: false,
      jumpPrep: 0,
      cameraTargetOffset: new THREE.Vector3(0, 1.55, 0),
      chaseDistance: 4.3,
      chaseHeight: 1.95
    };
    实体.人物就绪 = 读取人物资源(人物类型).then(({ gltf }) => {
      const 模型 = 准备人物模型(gltf.scene);
      const 合并 = (() => {
        try {
          return 合批主角模型(模型);
        } catch (错误) {
          console.warn('[人物] 主角合批失败，保留逐网格绘制', 错误);
          return null;
        }
      })();
      人物容器.add(模型);
      const mixer = new THREE.AnimationMixer(模型);
      const 动作表 = new Map();
      for (const clip of gltf.animations) 动作表.set(clip.name.toLowerCase(), mixer.clipAction(clip));
      追加程序化动作(动作表, 模型, 片段 => mixer.clipAction(片段));
       const 原始片段 = new Map();
      for (const [名, 动作] of 动作表) 原始片段.set(名, 动作.getClip());
      const 分层片段 = 拆分片段表(原始片段);
      const 分层 = new 分层播放器(new THREE.AnimationMixer(模型), 分层片段.上半身, 分层片段.下半身);
       const 状态 = { 容器: 人物容器, mixer, 动作表, 当前: '', 分层, 手臂: 模型.getObjectByName('UpperArm_R'), 前臂: 模型.getObjectByName('LowerArm_R'), 挥手截止: 0, 合批: 合并 };
       状态.播放 = (名称) => 分层.播放(当前动作播放(清洗动作(名称)));
      实体.真实人物 = 状态;
      人物容器.visible = this.activeMode === 'person';
      for (const mesh of crowd.meshes) mesh.visible = false;
      状态.播放('idle');
      状态.贴图数 = 0;
      状态.网格数 = 0;
      模型.traverse(节点 => {
        if (!节点.isMesh) return;
        状态.网格数++;
        const 材质列表 = Array.isArray(节点.material) ? 节点.material : [节点.material];
        for (const 材质 of 材质列表) {
          if (!材质) continue;
          if (材质.map) 状态.贴图数++;
          if (!材质.metalnessMap) 材质.metalness = 0;
        }
      });
      if (!状态.贴图数) console.warn('[人物] 主角模型没有贴图', 状态.网格数);
      globalThis.dispatchEvent(new CustomEvent('leonida:local-character-ready', { detail: { character: 人物类型 } }));
      return 状态;
    }).catch(error => {
      for (const mesh of crowd.meshes) mesh.visible = false;
      人物容器.visible = false;
      console.error('[人物] 主角资源不可用', error);
      throw error;
    });
    return 实体;
  }

  createCarEntity() {
    const root = new THREE.Group();
    root.name = 'PlayerTaxiCar';

    const chassisPivot = new THREE.Group();
    root.add(chassisPivot);

    const spec = 车身规格表.taxi;
    const taxiLoftMat = 创建汽车放样材质(spec, 0xffbe14);

    const carBodyGeo = 构建汽车几何体(spec, false);
    const carBodyMesh = new THREE.Mesh(carBodyGeo, taxiLoftMat);
    carBodyMesh.castShadow = true;
    carBodyMesh.receiveShadow = true;
    chassisPivot.add(carBodyMesh);

    const doorDecalTex = createTaxiDoorDecalTexture();
    const doorDecalMat = new THREE.MeshStandardNodeMaterial({
      map: doorDecalTex,
      roughness: 0.24,
      metalness: 0.34,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2
    });
    const doorMid = (spec.doors[0] + spec.doors[1]) / 2;
    for (const side of [-1, 1]) {
      const decal = new THREE.Mesh(构建车门侧补片(spec, side, doorMid - 0.36, doorMid + 0.36, 0.53, 0.81, 0.003), doorDecalMat);
      chassisPivot.add(decal);
    }

    const nyPlateTex = createNYLicensePlateTexture();
    const nyPlateMat = new THREE.MeshStandardNodeMaterial({ map: nyPlateTex, roughness: 0.28 });
    for (const front of [true, false]) {
      const y = spec.plates[front ? 0 : 1];
      const plate = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.14, 0.008), nyPlateMat);
      plate.position.set(0, y, 取车头纵坐标(spec, y, front) + (front ? 0.003 : -0.003));
      plate.rotation.x = Math.atan((取车头纵坐标(spec, y + 0.07, front) - 取车头纵坐标(spec, y - 0.07, front)) / 0.14);
      chassisPivot.add(plate);
    }

    const carState = taxiLoftMat.userData.carState;

    const leftWheelGeo = 构建可转向轮几何体(spec, -1);
    const rightWheelGeo = 构建可转向轮几何体(spec, 1);
    const taxiWheelMat = 创建汽车轮材质({ wheelRadius: spec.wheelRadius });

    const wheels = [];
    let 真实车辆 = null;
    let 车辆请求 = 0;
    const wheelCoords = [
      { side: -1, z: spec.wheelZ, isFront: true },
      { side: 1, z: spec.wheelZ, isFront: true },
      { side: -1, z: -spec.wheelZ, isFront: false },
      { side: 1, z: -spec.wheelZ, isFront: false }
    ];
    for (const wc of wheelCoords) {
      const steerPivot = new THREE.Group();
      steerPivot.position.set(wc.side * spec.wheelX, spec.wheelRadius, wc.z);
      const tire = new THREE.Mesh(wc.side < 0 ? leftWheelGeo : rightWheelGeo, taxiWheelMat);
      tire.castShadow = true;
      tire.receiveShadow = true;
      steerPivot.add(tire);
      root.add(steerPivot);
      wheels.push({ steerPivot, tire, isFront: wc.isFront });
    }

    const carShadowGeo = new THREE.PlaneGeometry(2.22, 5.05);
    carShadowGeo.rotateX(-Math.PI * 0.5);
    const carShadow = new THREE.Mesh(carShadowGeo, 创建接触阴影材质());
    carShadow.position.set(0, 0.02, 0.0);
    carShadow.renderOrder = 998;
    root.add(carShadow);

    const headLights = [];
    for (const side of [-1, 1]) {
      const spot = 创建车辆前照灯();
      布置车辆前照灯(spot, spec, side);
      chassisPivot.add(spot, spot.target);
      headLights.push(spot);
    }

    const 灯片材质 = {
      前灯: new THREE.MeshStandardNodeMaterial({ color: 0x14141a, emissive: 0xfff2d0, emissiveIntensity: 0, roughness: 0.3 }),
      尾灯: new THREE.MeshStandardNodeMaterial({ color: 0x1a0505, emissive: 0xff1a08, emissiveIntensity: 0.2, roughness: 0.3 }),
      转向: new THREE.MeshStandardNodeMaterial({ color: 0x1a1000, emissive: 0xffa010, emissiveIntensity: 0.12, roughness: 0.3 }),
      倒车: new THREE.MeshStandardNodeMaterial({ color: 0x101014, emissive: 0xf4f4ff, emissiveIntensity: 0.08, roughness: 0.3 })
    };
    const 造灯片 = (名字, 材质, x, y, z) => {
      const 片 = new THREE.Mesh(new THREE.BoxGeometry(...玩家车灯参数.灯片尺寸), 材质);
      片.name = `PlayerCarLamp:${名字}`;
      片.position.set(x, y, z);
      chassisPivot.add(片);
      return 片;
    };
    const 灯x = spec.headlight[0];
    const 灯y = spec.lamps?.[1] ?? spec.headlight[1];
    const 灯组 = {
      尾左: 造灯片('尾左', 灯片材质.尾灯, -灯x, 灯y, spec.zRear - 0.02),
      尾右: 造灯片('尾右', 灯片材质.尾灯, 灯x, 灯y, spec.zRear - 0.02),
      转左: 造灯片('转左', 灯片材质.转向, -灯x * 0.82, 灯y, spec.zRear - 0.01),
      转右: 造灯片('转右', 灯片材质.转向, 灯x * 0.82, 灯y, spec.zRear - 0.01),
      倒左: 造灯片('倒左', 灯片材质.倒车, -灯x * 0.5, 灯y - 0.12, spec.zRear - 0.02),
      倒右: 造灯片('倒右', 灯片材质.倒车, 灯x * 0.5, 灯y - 0.12, spec.zRear - 0.02),
      前左: 造灯片('前左', 灯片材质.前灯, -灯x, spec.headlight[1], spec.zFront + 0.02),
      前右: 造灯片('前右', 灯片材质.前灯, 灯x, spec.headlight[1], spec.zFront + 0.02),
      材质: 灯片材质
    };

    this.scene.add(root);
    const 请求 = ++车辆请求;

    const 实体 = {
      type: 'car',
      label: 'Vice City Sports',
      mesh: root,
      chassisPivot,
      carState,
      headLights,
      灯组,
      wheels,
      真实车辆,
      position: new THREE.Vector3(3.6, 0.0, SPAWN_Z + 12),
      prevX: 3.6,
      prevZ: SPAWN_Z + 12,
      heading: 0,
      speed: 0,
      vx: 0,
      vz: 0,
      angularVel: 0,
      pitchVel: 0,
      rollVel: 0,
      heaveY: 0,
      heaveVel: 0,
      lastCollisionSpark: null,
      steerAngle: 0,
      wheelSpin: 0,
      服务器步长: { x: 0, z: 0 },
      _预测位置: { x: 0, z: 0 },
      车辆型号: 车型抓地型号('taxi'),
      cameraTargetOffset: new THREE.Vector3(0, 0.96, 0),
      chaseDistance: 5.5,
      chaseHeight: 2.12
    };
    读取车辆模型().then(资源 => {
      if (请求 !== 车辆请求) return;
      实体.真实车辆 = 资源;
      实体.chassisPivot.add(资源.容器);
      for (const child of 实体.chassisPivot.children) if (child.isMesh) child.visible = false;
      for (const wheel of wheels) wheel.tire.visible = false;
    }).catch(() => {});
    return 实体;
  }

  createCyclistEntity() {
    const root = new THREE.Group();
    root.name = 'PlayerCyclist';

    const leanPivot = new THREE.Group();
    root.add(leanPivot);

    const frameMat = 创建车漆材质(0x0078e8);
    const tireMat = new THREE.MeshStandardNodeMaterial({
      color: 0x181a1e,
      roughness: 0.60
    });
    const chromeMat = new THREE.MeshStandardNodeMaterial({
      color: 0xe0e8f0,
      roughness: 0.16,
      metalness: 0.78
    });
    const shortsMat = new THREE.MeshStandardNodeMaterial({
      color: 0x1c2028,
      roughness: 0.55
    });
    const helmetMat = new THREE.MeshStandardNodeMaterial({
      color: 0xf4f7fb,
      emissive: 0x181c22,
      roughness: 0.22,
      metalness: 0.25
    });

    const wheelTorusGeo = new THREE.TorusGeometry(0.35, 0.038, 12, 24);
    wheelTorusGeo.rotateY(Math.PI * 0.5);
    const rimTorusGeo = new THREE.TorusGeometry(0.31, 0.018, 8, 24);
    rimTorusGeo.rotateY(Math.PI * 0.5);

    const frontWheel = new THREE.Mesh(wheelTorusGeo, tireMat);
    frontWheel.add(new THREE.Mesh(rimTorusGeo, chromeMat));
    frontWheel.position.set(0, 0.38, 0.58);
    leanPivot.add(frontWheel);

    const rearWheel = new THREE.Mesh(wheelTorusGeo, tireMat);
    rearWheel.add(new THREE.Mesh(rimTorusGeo, chromeMat));
    rearWheel.position.set(0, 0.38, -0.58);
    leanPivot.add(rearWheel);

    const tailLed = new THREE.Mesh(
      new THREE.SphereGeometry(0.032, 8, 8),
      new THREE.MeshBasicNodeMaterial({ color: 0xff1e26 })
    );
    tailLed.position.set(0, 0.86, -0.32);
    leanPivot.add(tailLed);

    const topTube = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.72, 10), frameMat);
    topTube.rotation.x = Math.PI * 0.46;
    topTube.position.set(0, 0.78, 0.04);
    leanPivot.add(topTube);

    const downTube = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.026, 0.78, 10), frameMat);
    downTube.rotation.x = Math.PI * 0.28;
    downTube.position.set(0, 0.58, 0.16);
    leanPivot.add(downTube);

    const seatTube = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.64, 10), frameMat);
    seatTube.rotation.x = -0.22;
    seatTube.position.set(0, 0.66, -0.22);
    leanPivot.add(seatTube);

    const saddle = new THREE.Mesh(new THREE.CapsuleGeometry(0.045, 0.16, 8, 10), shortsMat);
    saddle.rotation.x = Math.PI * 0.5;
    saddle.scale.set(1.15, 1.0, 0.55);
    saddle.position.set(0, 0.96, -0.28);
    leanPivot.add(saddle);

    const fork = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.016, 0.68, 10), chromeMat);
    fork.rotation.x = -0.24;
    fork.position.set(0, 0.68, 0.48);
    leanPivot.add(fork);

    const handlebar = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.48, 10), chromeMat);
    handlebar.rotation.z = Math.PI * 0.5;
    handlebar.position.set(0, 0.98, 0.40);
    leanPivot.add(handlebar);

    const bikeFrame = {
      seat: new THREE.Vector3(0, 0.98, -0.28),
      bars: new THREE.Vector3(0, 0.98, 0.4),
      gripHalf: 0.22,
      bracket: new THREE.Vector3(0, 0.34, -0.145),
      crankLength: 0.17
    };
    const crankPivot = new THREE.Group();
    crankPivot.position.copy(bikeFrame.bracket);
    const crankGeo = new THREE.BoxGeometry(0.016, bikeFrame.crankLength, 0.03).translate(0, -bikeFrame.crankLength / 2, 0);
    const pedalGeo = new THREE.BoxGeometry(0.09, 0.018, 0.07);
    const pedals = [];
    for (const side of [1, -1]) {
      const arm = new THREE.Group();
      arm.rotation.x = side > 0 ? 0 : Math.PI;
      const crank = new THREE.Mesh(crankGeo, chromeMat);
      crank.position.x = side * 0.065;
      const pedal = new THREE.Mesh(pedalGeo, tireMat);
      pedal.position.set(side * 0.1, -bikeFrame.crankLength, 0);
      arm.add(crank, pedal);
      crankPivot.add(arm);
      pedals.push(pedal);
    }
    leanPivot.add(crankPivot);

    const riderCrowd = new 行人群(1, { farDistance: Infinity });
    riderCrowd.meshes.forEach((m) => this.scene.add(m));
    const riderRig = new 行人骨架({ seed: 12.8, scale: 1.0, girth: 0.97, hair: 0.1 });
    const helmet = new THREE.Mesh(new THREE.SphereGeometry(0.125, 14, 12), helmetMat);
    helmet.scale.set(0.95, 0.68, 1.28);
    this.scene.add(helmet);

    const bikeShadowGeo = new THREE.PlaneGeometry(0.85, 2.25);
    bikeShadowGeo.rotateX(-Math.PI * 0.5);
    const bikeShadow = new THREE.Mesh(bikeShadowGeo, 创建接触阴影材质());
    bikeShadow.position.set(0, 0.02, 0.0);
    bikeShadow.renderOrder = 998;
    root.add(bikeShadow);

    const headLight = new THREE.SpotLight(0xf2f7ff, 0, 20, 0.34, 0.76, 1.25);
    headLight.position.set(0, 1.32, 0.62);
    headLight.target.position.set(0, 0.0, 7.6);
    leanPivot.add(headLight, headLight.target);

    this.scene.add(root);

    return {
      type: 'cyclist',
      label: 'Vice City Bike Lane Cyclist',
      mesh: root,
      leanPivot,
      frontWheel,
      rearWheel,
      crankPivot,
      pedals,
      bikeFrame,
      riderCrowd,
      riderRig,
      helmet,
      headLight,
      position: new THREE.Vector3(5.2, 0.0, SPAWN_Z - 8),
      heading: 0,
      speed: 0,
      leanAngle: 0,
      pedalPhase: 0,
      cameraTargetOffset: new THREE.Vector3(0, 1.35, 0),
      chaseDistance: 4.8,
      chaseHeight: 2.05
    };
  }

  createHelicopterEntity() {
    const root = new THREE.Group();
    root.name = 'PlayerHelicopter';

    const tiltPivot = new THREE.Group();
    root.add(tiltPivot);

    const heliLoftMat = 创建直升机放样材质();
    const blurDiscMat = new THREE.MeshBasicNodeMaterial({
      color: 0xc8d8e8,
      transparent: true,
      opacity: 0.13,
      side: THREE.DoubleSide,
      depthWrite: false
    });

    const heliBodyGeo = 构建直升机机身几何体();
    const heliBodyMesh = new THREE.Mesh(heliBodyGeo, heliLoftMat);
    heliBodyMesh.castShadow = true;
    heliBodyMesh.receiveShadow = true;
    tiltPivot.add(heliBodyMesh);

    const mainRotorPivot = new THREE.Group();
    mainRotorPivot.position.set(0, 2.66, -0.35);
    const mainRotorGeo = 构建直升机主旋翼几何体();
    const mainRotorMesh = new THREE.Mesh(mainRotorGeo, heliLoftMat);
    mainRotorMesh.castShadow = true;
    mainRotorPivot.add(mainRotorMesh);

    const blurDisc = new THREE.Mesh(new THREE.CylinderGeometry(4.85, 4.85, 0.015, 32), blurDiscMat);
    mainRotorPivot.add(blurDisc);
    tiltPivot.add(mainRotorPivot);

    const tailRotorPivot = new THREE.Group();
    tailRotorPivot.position.set(0.18, 2.02, -5.62);
    const tailRotorGeo = 构建直升机尾桨几何体();
    const tailRotorMesh = new THREE.Mesh(tailRotorGeo, heliLoftMat);
    tailRotorPivot.add(tailRotorMesh);
    tiltPivot.add(tailRotorPivot);

    const navRed = new THREE.Mesh(
      new THREE.SphereGeometry(0.036, 8, 8),
      new THREE.MeshBasicNodeMaterial({ color: 0xff2b2b })
    );
    navRed.position.set(-1.09, 1.54, -4.35);
    const navGreen = new THREE.Mesh(
      new THREE.SphereGeometry(0.036, 8, 8),
      new THREE.MeshBasicNodeMaterial({ color: 0x22ff66 })
    );
    navGreen.position.set(1.09, 1.54, -4.35);
    const navTail = new THREE.Mesh(
      new THREE.SphereGeometry(0.042, 8, 8),
      new THREE.MeshBasicNodeMaterial({ color: 0xff3b2b })
    );
    navTail.position.set(0, 2.84, -6.04);
    tiltPivot.add(navRed, navGreen, navTail);

    this.scene.add(root);

    return {
      type: 'helicopter',
      label: 'Sightseeing Helicopter',
      mesh: root,
      tiltPivot,
      mainRotorPivot,
      tailRotorPivot,
      position: new THREE.Vector3(-110, 96, SPAWN_Z - 60),
      heading: 0.62,
      speed: 0,
      verticalSpeed: 0,
      pitchAngle: 0,
      rollAngle: 0,
      cameraTargetOffset: new THREE.Vector3(0, 1.55, 0),
      chaseDistance: 11.4,
      chaseHeight: 3.3
    };
  }

  createBoatEntity() {
    const root = new THREE.Group();
    root.name = 'PlayerBoat';
    const 船体材质 = new THREE.MeshStandardNodeMaterial({ color: 0xf3eee2, roughness: 0.32, metalness: 0.12 });
    const 船体 = new THREE.Mesh(new THREE.CapsuleGeometry(1.25, 4.6, 4, 10).rotateX(Math.PI / 2), 船体材质);
    船体.scale.set(1, 0.55, 1);
    船体.position.y = 0.15;
    const 甲板 = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.16, 3.2), new THREE.MeshStandardNodeMaterial({ color: 0x8b5e3c, roughness: 0.7 }));
    甲板.position.set(0, 0.68, -0.2);
    const 驾驶座 = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.8, 0.7), new THREE.MeshStandardNodeMaterial({ color: 0x26394a, roughness: 0.6 }));
    驾驶座.position.set(0, 1.05, -0.8);
    const 挡风 = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.65, 0.08), new THREE.MeshStandardNodeMaterial({ color: 0x9fdbef, transparent: true, opacity: 0.55, roughness: 0.1 }));
    挡风.position.set(0, 1.4, -0.35);
    挡风.rotation.x = -0.25;
    root.add(船体, 甲板, 驾驶座, 挡风);
    root.position.set(-2110, -2.2, -5600);
    root.visible = false;
    this.scene.add(root);
    return { type: 'boat', label: 'Speedboat', mesh: root, position: root.position.clone(), heading: 0, speed: 0, cameraTargetOffset: new THREE.Vector3(0, 1.2, 0), chaseDistance: 9.5, chaseHeight: 4.1 };
  }

  updateBoat(dt) {
    const boat = this.entities.boat;
    const 油门 = Number(this.keys.forward) - Number(this.keys.backward);
    const 转向 = Number(this.keys.left) - Number(this.keys.right);
    const 状态表 = this._船只驱动状态 || (this._船只驱动状态 = new WeakMap());
    let 状态 = 状态表.get(boat) || 初始车辆状态(船只驱动参数, boat.heading);
    状态 = 同步车辆状态(状态, boat.position, boat.heading, boat.speed);
    if (油门 < 0 && 状态.挡位 !== -1) 状态 = Object.freeze({ ...状态, 挡位: -1 });
    if (油门 >= 0 && 状态.挡位 === -1) 状态 = Object.freeze({ ...状态, 挡位: 1 });
    const 结果 = 船只驱动步进(状态, { 油门: Math.abs(油门), 转向 }, Math.min(车辆驱动常量.最大步长秒, dt), 取驾驶辅助设置());
    状态 = 结果.状态;
    状态表.set(boat, 状态);
    boat.speed = 状态.纵向速度;
    boat.heading = 状态.朝向;
    boat.position.x = 状态.x;
    boat.position.z = 状态.z;
    boat.position.y = 车辆驱动参数表.船只吃水高度 + Math.sin(performance.now() * 车辆驱动参数表.船只浮沉频率) * 车辆驱动参数表.船只浮沉振幅;
  }

   isPointOnSidewalk(x, z) {
    const b = 取街块(x, z);
    return !!b && !(b.park > 0.6 && !b.median);
  }

  getGroundHeight(x, z, mode = 'person') {
    if (this.室内碰撞 && mode === 'person') return this.室内碰撞.地面Y;
    const 中央公园高 = 台地高度(x, z, 中央公园范围, 1.24);
    if (中央公园高 !== null) return 中央公园高;
    const 草坪高 = 台地高度(x, z, 布莱恩特公园草坪, 布莱恩特公园草坪 ? 布莱恩特公园草坪.top : 0);
    if (草坪高 !== null) return 草坪高;
    if (mode === 'person') {
      return this.isPointOnSidewalk(x, z) ? 岛屿边界.sidewalkHeight : 0.0;
    }
    return 0.0;
  }

  nearColliders(x, z, r) {
    const CELL = 48;
    const key = (ix, iz) => (ix + 4096) * 8192 + (iz + 4096);
    if (!this._colliderCells) {
      this._colliderCells = new Map();
      this.colliders.forEach((c, i) => {
        c._order = i;
        for (let ix = Math.floor(c.minX / CELL); ix <= Math.floor(c.maxX / CELL); ix++) {
          for (let iz = Math.floor(c.minZ / CELL); iz <= Math.floor(c.maxZ / CELL); iz++) {
            const k = key(ix, iz);
            let list = this._colliderCells.get(k);
            if (!list) this._colliderCells.set(k, (list = []));
            list.push(c);
          }
        }
      });
      this._nearList = [];
      this._nearStamp = 0;
    }
    const out = this._nearList;
    out.length = 0;
    const stamp = ++this._nearStamp;
    for (let ix = Math.floor((x - r) / CELL); ix <= Math.floor((x + r) / CELL); ix++) {
      for (let iz = Math.floor((z - r) / CELL); iz <= Math.floor((z + r) / CELL); iz++) {
        const list = this._colliderCells.get(key(ix, iz));
        if (!list) continue;
        for (const c of list) {
          if (c._seen === stamp) continue;
          c._seen = stamp;
          out.push(c);
        }
      }
    }
    if (out.length > 1) out.sort((a, b) => a._order - b._order);
    return out;
  }

  sphereContact(c, x, y, z, r, out) {
    const body = this._sphereBody ??= { car: false, sin: 0, cos: 1, hx: 0, hz: 0, radius: 0, extX: 0, extZ: 0, bottom: 0, top: 0 };
    body.radius = body.extX = body.extZ = body.top = r;
    body.bottom = -r;
    return buildingContact(c, x, y, z, body, out);
  }

  resolveHorizontalCollision(pos, radius, carEntity = null, entity = carEntity) {
    if (this.室内碰撞) {
      const 结果 = this.室内碰撞.限制(pos.x, pos.z, radius);
      pos.x = 结果.x;
      pos.z = 结果.z;
      return;
    }
    const mode = entity?.type || this.activeMode;
    const heli = mode === 'helicopter';
    const m = heli ? 6000 : 0;
    pos.x = Math.max(岛屿边界.minX - m, Math.min(岛屿边界.maxX + m, pos.x));
    pos.z = Math.max(岛屿边界.minZ + (heli ? -6000 : 30), Math.min(岛屿边界.maxZ + m, pos.z));
    if (!heli && 取岛屿边界纵坐标) {
      const 夹持 = 岸线夹持(pos.x, pos.z, 取岛屿边界纵坐标(pos.z), 外围陆地);
      if (夹持.命中岸边) {
        pos.x = 夹持.x;
        if (carEntity && carEntity.speed) carEntity.speed *= 0.4;
      }
    }

    const body = collisionBody(mode, radius, carEntity ? carEntity.heading : 0);
    const { sin: sinH, cos: cosH, extX, extZ } = body;
    const contact = this._buildingContact ??= { nx: 0, nz: 0, depth: 0 };

    const reach = Math.max(extX, extZ) + 6;
    let gx = pos.x;
    let gz = pos.z;
    let near = this.nearColliders(gx, gz, reach);
    for (let i = 0; i < near.length; i++) {
      const c = near[i];
      if (buildingContact(c, pos.x, pos.y, pos.z, body, contact)) {
        const { nx, nz, depth } = contact;
        pos.x += nx * depth;
        pos.z += nz * depth;

        if (this._collisionListener && entity && entity.type !== 'person') {
          const sin = Math.sin(entity.heading || 0);
          const cos = Math.cos(entity.heading || 0);
          const approachSpeed = 载具冲击速度(entity, nx, nz);
          const support = carEntity ? Math.abs(nx * cos - nz * sin) * 0.86 + Math.abs(nx * sin + nz * cos) * 2.18 : radius;
          this.reportCollision(entity, c, 'building', pos.x - nx * support, pos.y + (heli ? 1.1 : 0.56), pos.z - nz * support,
            nx, 0, nz, approachSpeed);
        }

        if (carEntity) {
          const totalVx = sinH * carEntity.speed + (carEntity.vx || 0);
          const totalVz = cosH * carEntity.speed + (carEntity.vz || 0);
          const vn = -(totalVx * nx + totalVz * nz);
          if (vn > 0.5) {
            const headOn = Math.abs(sinH * nx + cosH * nz);
            const sideDot = cosH * nx - sinH * nz;
            carEntity.vx = (carEntity.vx || 0) + nx * vn * 0.42;
            carEntity.vz = (carEntity.vz || 0) + nz * vn * 0.42;
            if (headOn > 0.72) {
              carEntity.speed = -carEntity.speed * 0.25;
            } else {
              carEntity.speed *= (1.0 - 0.62 * headOn);
              carEntity.angularVel = (carEntity.angularVel || 0) + sideDot * (sinH * nx + cosH * nz >= 0 ? -1 : 1) * Math.min(3.2, vn * 0.22);
            }
            carEntity.pitchVel = (carEntity.pitchVel || 0) + (sinH * nx + cosH * nz) * Math.min(14.0, vn) * 0.16;
            carEntity.rollVel = (carEntity.rollVel || 0) - sideDot * Math.min(14.0, vn) * 0.22;
            carEntity.heaveVel = (carEntity.heaveVel || 0) + Math.min(1.4, vn * 0.11);
            if (vn > 2.2) {
              carEntity.lastCollisionSpark = {
                x: pos.x - nx * extX * 0.92,
                y: 0.56,
                z: pos.z - nz * extZ * 0.92,
                nx,
                nz,
                speed: vn
              };
            }
          }
        }

        if (Math.abs(pos.x - gx) > 5 || Math.abs(pos.z - gz) > 5) {
          gx = pos.x;
          gz = pos.z;
          const order = c._order;
          near = this.nearColliders(gx, gz, reach);
          i = -1;
          while (i + 1 < near.length && near[i + 1]._order <= order) i++;
        }
      }
    }
  }

  应用人物姿态(p, dt) {
    const 状态 = p.真实人物;
    if (!状态?.容器) return;
    const 容器 = 状态.容器;
    const 增量 = 角度差(p.heading, p._上一朝向 ?? p.heading);
    p._上一朝向 = p.heading;
    p._转向偏移 = 转身滞后(p._转向偏移 ?? 0, 增量, dt);
    const 采样 = 0.8;
    const 前高 = this.getGroundHeight(p.position.x + Math.sin(p.heading) * 采样, p.position.z + Math.cos(p.heading) * 采样, 'person');
    const 后高 = this.getGroundHeight(p.position.x - Math.sin(p.heading) * 采样, p.position.z - Math.cos(p.heading) * 采样, 'person');
    const 目标倾角 = 坡地倾角(前高, 后高, 采样);
    p._倾角 = (p._倾角 ?? 0) + (目标倾角 - (p._倾角 ?? 0)) * (1 - Math.exp(-dt * 9));
    const 地面 = this.getGroundHeight(p.position.x, p.position.z, 'person');
    const 离地 = Math.max(0, p.position.y - 地面);
    const 落地帧 = p._离地 !== undefined && p._离地 > 0.06 && 离地 <= 0.06;
    const 腾空高度 = p._腾空最高 ?? 0;
    p._腾空最高 = 离地 > 0.06 ? Math.max(腾空高度, 离地) : 0;
    if (落地帧) p._落地 = Math.max(p._落地 ?? 0, 落地冲击强度(Math.sqrt(2 * 9.8 * Math.max(0.15, 腾空高度))));
    p._离地 = 离地;
    p._落地 = 缓冲衰减(p._落地 ?? 0, dt);
    容器.rotation.set(p._倾角, p._转向偏移 ?? 0, 0);
    容器.position.y = -落地缓冲下降(p._落地);
  }

  播放上半身(名称) {
    const p = this.entities.person;
    if (p?.真实人物?.播放) p.真实人物.播放(名称);
  }

  poseCharacters(dt, focusPos = null) {
    const 现在 = performance.now();
    const 动画步长 = 取动画步长(现在, this.动画时刻);
    this.动画时刻 = 现在;
    const focus = focusPos || this.getActiveEntity()?.position;
    const maxDistSq = 320 * 320;

    const p = this.entities.person;
    if (p) {
      const dx = focus ? p.position.x - focus.x : 0;
      const dz = focus ? p.position.z - focus.z : 0;
      if (this.activeMode === 'person' || dx * dx + dz * dz <= maxDistSq) {
        p._charHidden = false;
        if (p.mesh) p.mesh.visible = this.activeMode === 'person';
        for (const mesh of p.crowd.meshes) mesh.visible = this.activeMode === 'person' && !p.真实人物;
        if (p.真实人物) {
          p.真实人物.容器.visible = this.activeMode === 'person';
          const 服务端动作 = globalThis.__leonidaLatestPlayers?.find(player => player.id === globalThis.__leonidaSelfId)?.action;
          const 分层动作 = typeof 服务端动作 === 'string' && 服务端动作 ? 服务端动作 : p.jumping || p.verticalVel > 0.1 ? 'jump' : Math.abs(p.speed) > 6 ? 'sprint' : Math.abs(p.speed) > 1.5 ? 'run' : Math.abs(p.speed) > 0.05 ? 'walk' : 'idle';
          p.真实人物.播放(分层动作);
          const 战斗状态 = globalThis.__game?.战斗输入?.取状态?.() ?? null;
          const 分层上下文 = {
            速度: Math.abs(p.speed),
            运动状态: 动作名转状态(分层动作),
            战斗姿态: 取战斗姿态({ 快照: globalThis.__leonidaWorld?.快照, 开枪中: 战斗状态?.射击 === true })
          };
          p.真实人物.分层.更新(dt, p.真实人物.分层.时钟 + dt, 分层上下文);
          p.真实人物.分层.mixer.update(动画步长);
          this.应用人物姿态(p, dt);
          if (p.真实人物.挥手截止 > performance.now()) {
            const t = performance.now() * 0.012;
            if (p.真实人物.手臂) p.真实人物.手臂.rotation.z = -1.22 + Math.sin(t) * 0.18;
            if (p.真实人物.前臂) p.真实人物.前臂.rotation.z = -0.42;
          }
        }
        const groundY = this.getGroundHeight(p.position.x, p.position.z, 'person');
        const air = p.position.y - groundY;
        const jumpAir = p.jumping ? Math.max(0.006, air) : p.jumpPrep > 0 ? -(1 - p.jumpPrep / 0.085) : air > 0.3 ? air : 0;
        if (p.shadow) {
          p.shadow.position.y = groundY - p.position.y + 0.02;
          const sScale = Math.max(0.45, 1 - Math.max(0, jumpAir) * 0.35);
          p.shadow.scale.set(sScale, sScale, 1);
        }
        p.rig.update(动画步长, p.position.x, p.position.z, p.heading, personGround, this, jumpAir);
        p.crowd.begin();
        p.crowd.add(p.rig, 0);
        p.crowd.end();
        for (const mesh of p.crowd.meshes) mesh.visible = this.activeMode === 'person' && !p.真实人物;
      } else if (!p._charHidden) {
        p.rig.placed = false;
        p.crowd.begin();
        p.crowd.end();
        if (p.crowd.updates > 2) {
          if (p.mesh) p.mesh.visible = false;
          p._charHidden = true;
        }
      }
    }

    const b = this.entities.cyclist;
    if (b) {
      const dx = focus ? b.position.x - focus.x : 0;
      const dz = focus ? b.position.z - focus.z : 0;
      if (this.activeMode === 'cyclist' || dx * dx + dz * dz <= maxDistSq) {
        if (b.helmet) b.helmet.visible = true;
        const moved =
          this.activeMode === 'cyclist' ||
          b._riderHidden ||
          b._posedX !== b.position.x ||
          b._posedY !== b.position.y ||
          b._posedZ !== b.position.z ||
          b._posedH !== b.heading ||
          b._posedLean !== b.leanAngle ||
          b._posedPedal !== b.pedalPhase;
        b._riderHidden = false;
        if (moved) {
          b.riderRig.ride(b.leanPivot, b.pedalPhase, b.bikeFrame);
          b.riderCrowd.begin();
          b.riderCrowd.add(b.riderRig, 0);
          b.riderCrowd.end();
          b.helmet.quaternion.copy(b.riderRig.headQuaternion);
          b.helmet.position.set(0, 0.175, -0.012).applyQuaternion(b.helmet.quaternion).add(b.riderRig.headPosition);
          b._posedX = b.position.x;
          b._posedY = b.position.y;
          b._posedZ = b.position.z;
          b._posedH = b.heading;
          b._posedLean = b.leanAngle;
          b._posedPedal = b.pedalPhase;
        }
      } else if (!b._riderHidden) {
        b.riderCrowd.begin();
        b.riderCrowd.end();
        if (b.riderCrowd.updates > 2) {
          if (b.helmet) b.helmet.visible = false;
          b._riderHidden = true;
          b._posedX = NaN;
        }
      }
    }
  }

  update(dt, elapsed, focusPos = null) {
    this.同步意图();
    const heli = this.entities.helicopter;
    heli.mainRotorPivot.rotation.y += dt * 24.0;
    heli.tailRotorPivot.rotation.x += dt * 32.0;

    if (this.activeMode === 'person' && !this.serverVehicleId && !this.serverSwimming && !this.serverDiving) {
      this.updatePerson(dt, elapsed);
    } else if (this.serverParachuting) {
      const p = this.entities.person;
      p.verticalVel = Math.max(-12, p.verticalVel - 9.8 * dt);
      p.position.y += p.verticalVel * dt;
      p.position.x += (Number(this.keys.right) - Number(this.keys.left)) * 3 * dt;
      p.position.z += (Number(this.keys.forward) - Number(this.keys.backward)) * 3 * dt;
      if (p.position.y <= 0) { p.position.y = 0; p.verticalVel = 0; }
    } else if (this.serverDiving) {
      const p = this.entities.person;
      const 长度 = Math.hypot(Number(this.keys.right) - Number(this.keys.left), Number(this.keys.forward) - Number(this.keys.backward));
      if (长度 > 0) {
        const x = Number(this.keys.right) - Number(this.keys.left);
        const z = Number(this.keys.forward) - Number(this.keys.backward);
        p.position.x += x / 长度 * 4 * dt;
        p.position.z += z / 长度 * 4 * dt;
        p.heading = Math.atan2(x, z);
      }
    } else if (this.serverSwimming) {
      const p = this.entities.person;
      const 长度 = Math.hypot(Number(this.keys.left) - Number(this.keys.right), Number(this.keys.forward) - Number(this.keys.backward));
      if (长度 > 0) {
        const x = Number(this.keys.right) - Number(this.keys.left);
        const z = Number(this.keys.forward) - Number(this.keys.backward);
        p.position.x += x / 长度 * 1.5 * dt;
        p.position.z += z / 长度 * 1.5 * dt;
        p.heading = Math.atan2(x, z);
      }
      p.position.y = -1.2;
    } else if (this.serverVehicleId && this.activeMode === 'person') {
      const p = this.entities.person;
      if (this.serverSeat === 'passenger') {
        p.speed = 0;
        p.verticalVel = 0;
      } else {
      const walkSpeed = 1.48;
      p.prevX = p.position.x;
      p.prevZ = p.position.z;
      p.speed = walkSpeed;
      p.jumping = false;
      p.jumpPrep = 0;
      p.verticalVel = 0;
      p.position.x += Math.sin(p.heading) * walkSpeed * dt;
      p.position.z += Math.cos(p.heading) * walkSpeed * dt;
      this.resolveHorizontalCollision(p.position, 0.48, null, p);
      p.position.y = this.getGroundHeight(p.position.x, p.position.z, 'person');
      }
      if (p.position.z < -340) p.heading = 0;
      else if (p.position.z > 340) p.heading = Math.PI;
    }

    if (this.activeMode === 'car') {
      if (this.serverVehicleId) this.updateServerCar(dt);
      else this.updateCar(dt);
    } else if (this.activeMode === 'cyclist' && !this.serverVehicleId) {
      this.updateCyclist(dt, elapsed);
    } else if (this.activeMode === 'helicopter' && !this.serverVehicleId) {
      this.updateHelicopter(dt, elapsed);
    } else if (this.activeMode === 'boat' && !this.serverVehicleId) {
      this.updateBoat(dt);
    }

    for (const key of Object.keys(this.entities)) {
      const e = this.entities[key];
      e.mesh.position.copy(e.position);
      e.mesh.rotation.y = e.heading;
    }

    const car = this.entities.car;
    const 灯环境 = 取玩家车灯环境();
    const 转向读数 = Number(car.steerAngle) || 0;
    const 灯光 = 计算车辆灯光({
      夜间或雨天: 按天气自动开灯(灯环境.时段, 灯环境.雨量),
      远光请求: false,
      转向: 转向读数 > 玩家车灯参数.转向灯阈值 ? 玩家车灯参数.转向符号 : 转向读数 < -玩家车灯参数.转向灯阈值 ? -玩家车灯参数.转向符号 : 0,
      减速度: 取减速度(car._前速度 ?? car.speed, car.speed, dt),
      倒车: car.speed < 玩家车灯参数.倒车速度阈值,
      双闪: false,
      警灯: false,
      时刻秒: elapsed,
      总开关: true
    });
    car._前速度 = car.speed;
    car.灯状态 = 灯光;
    const 光晕 = 取车辆光晕(取玩家车灯档位());
    const 光束倍率 = 灯光.远光 ? 玩家车灯参数.远光倍率 : 灯光.近光 ? 1 : 0;
    for (const spot of car.headLights ?? []) spot.intensity = 前照灯配置.intensity * 光晕 * 玩家车灯参数.前灯片倍率 * 光束倍率;
    const 灯组 = car.灯组;
    if (灯组) {
      灯组.材质.前灯.emissiveIntensity = 光晕 * 玩家车灯参数.前灯片倍率 * 光束倍率;
      灯组.材质.尾灯.emissiveIntensity = 灯光.刹车灯 ? 光晕 * 玩家车灯参数.刹车片倍率 : 0.2;
      灯组.材质.转向.emissiveIntensity = 灯光.左转灯 || 灯光.右转灯 ? 光晕 * 玩家车灯参数.转向片倍率 : 0.12;
      灯组.材质.倒车.emissiveIntensity = 灯光.倒车灯 ? 光晕 * 玩家车灯参数.倒车片倍率 : 0.08;
      灯组.转左.visible = 灯光.左转灯;
      灯组.转右.visible = 灯光.右转灯;
      灯组.倒左.visible = 灯光.倒车灯;
      灯组.倒右.visible = 灯光.倒车灯;
      灯组.尾左.visible = true;
      灯组.尾右.visible = true;
    }
    const bike = this.entities.cyclist;
    if (bike.headLight) {
      const bikeActive = this.activeMode === 'cyclist';
      const 车灯亮 = 按天气自动开灯(灯环境.时段, 灯环境.雨量) || 灯光.近光 || 灯光.远光;
      bike.headLight.intensity = bikeActive && 车灯亮 ? 115 * 光晕 * 玩家车灯参数.前灯片倍率 : 0;
    }

    this.poseCharacters(dt, focusPos);
  }

  updatePerson(dt) {
    if (dt <= 0) return;
    const p = this.entities.person;
    this.同步意图();
    const 前进 = Math.min(1, Math.max(0, Number(this.keys.forward) || 0));
    const 后退 = Math.min(1, Math.max(0, Number(this.keys.backward) || 0));
    const 左移 = Math.min(1, Math.max(0, Number(this.keys.left) || 0));
    const 右移 = Math.min(1, Math.max(0, Number(this.keys.right) || 0));
    const 潜行 = Number(this.keys.crouch) > 0;
    const 冲刺 = Number(this.keys.sprint) > 0 && !潜行;
    const 速度上限 = 潜行 ? 潜行速度 : 冲刺 ? 冲刺速度 : 步行速度;
    const 相机偏航 = this.取移动基准偏航(p.heading);

    const 推进 = 推进移动({
      速度: { x: p.velX ?? 0, z: p.velZ ?? 0 },
      朝向: p.heading,
      输入: { 前进, 后退, 左移, 右移 },
      相机偏航,
      dt,
      速度上限,
      加速度: 移动加速度,
      摩擦: 移动摩擦,
      转身速率: 转身速率
    });

    const prevX = p.position.x;
    const prevZ = p.position.z;
    p.prevX = prevX;
    p.prevZ = prevZ;
    p.heading = 推进.朝向;
    p.position.x = prevX + 推进.速度x * dt;
    p.position.z = prevZ + 推进.速度z * dt;
    this.resolveHorizontalCollision(p.position, 0.48, null, p);

    if (dt > 0) {
      p.velX = (p.position.x - prevX) / dt;
      p.velZ = (p.position.z - prevZ) / dt;
    }
    p.speed = p.velX * Math.sin(p.heading) + p.velZ * Math.cos(p.heading);

    const groundY = this.getGroundHeight(p.position.x, p.position.z, 'person');
    const JumpLeadTime = 0.085;
    if (this.keys.up && p.position.y <= groundY + 0.02 && !p.jumping && !(p.jumpPrep > 0)) {
      p.jumpPrep = JumpLeadTime;
    }
    if (p.jumpPrep > 0) {
      p.jumpPrep = Math.max(0, p.jumpPrep - dt);
      p.position.y += (groundY - p.position.y) * (1 - Math.exp(-dt * 18));
      if (Math.abs(groundY - p.position.y) < 1e-3) p.position.y = groundY;
      if (p.jumpPrep === 0) {
        p.verticalVel = 5.2;
        p.jumping = true;
      }
    }
    if (p.jumping || p.position.y > groundY + 0.3) {
      if (p.position.y > groundY + 0.3) {
        p.jumping = true;
        p.jumpPrep = 0;
      }
      p.verticalVel -= 14.5 * dt;
      p.position.y += p.verticalVel * dt;
      if (p.position.y <= groundY) {
        p.position.y = groundY;
        p.verticalVel = 0;
        p.jumping = false;
      }
    } else if (!(p.jumpPrep > 0)) {
      p.position.y += (groundY - p.position.y) * (1 - Math.exp(-dt * 18));
      if (Math.abs(groundY - p.position.y) < 1e-3) p.position.y = groundY;
      p.verticalVel = 0;
      p.jumping = false;
    }
  }

  取移动基准偏航(实体朝向) {
    const 相机 = globalThis.__game?.cameraSystem;
    if (相机 && typeof 相机.取水平朝向 === 'function') {
      const 值 = Number(相机.取水平朝向(实体朝向));
      if (Number.isFinite(值)) return 值;
    }
    return Number.isFinite(实体朝向) ? 实体朝向 : 0;
  }

  updateServerCar(dt) {
    if (dt <= 0) return;
    this._服务器载具累积 = Math.min(0.2, (this._服务器载具累积 ?? 0) + dt);
    let 步数 = 0;
    while (this._服务器载具累积 >= 0.05 && 步数 < 4) {
      this.updateCar(0.05, true);
      this._服务器载具累积 -= 0.05;
      步数 += 1;
    }
    const c = this.entities.car;
    c.position.y = this.getGroundHeight(c.position.x, c.position.z, 'car');
  }

  车辆过弯需求() {
    const c = this.entities.car;
    if (!c || this.activeMode !== 'car') return 0;
    return 过弯需求(Math.abs(Number(c.speed) || 0), Math.abs(Number(c.steerAngle) || 0));
  }

  服务器载具移动输入() {
    const c = this.entities.car;
    if (this.activeMode !== 'car' || !this.serverVehicleId || this.serverSeat === 'passenger') return null;
    const 长度 = Math.hypot(c.服务器步长.x, c.服务器步长.z);
    if (长度 < 0.001) return { 横: 0, 纵: 0, 速度: 0 };
    return { 横: c.服务器步长.x / 长度, 纵: c.服务器步长.z / 长度, 速度: Math.min(52, 长度 / 0.05) };
  }

  updateCar(dt, 仅预测 = false) {
    if (dt <= 0) return;
    const c = this.entities.car;
    const 抓地上限 = 取抓地参数(c.车辆型号).横向加速度上限;
    const 起X = c.position.x;
    const 起Z = c.position.z;
    let 虚拟X = 起X;
    let 虚拟Z = 起Z;
    const 辅助 = 取驾驶辅助设置();
    const 倍率 = 取实体改装倍率(c);
    const 状态表 = this._车辆驱动状态 || (this._车辆驱动状态 = new WeakMap());
    let 状态 = 状态表.get(c) || 初始车辆状态(取车辆参数按车型(c.车辆型号), c.heading);
    状态 = 同步车辆状态(状态, c.position, c.heading, c.speed, c.vx * Math.cos(c.heading) - c.vz * Math.sin(c.heading));
    const prevX = c.position.x;
    const prevZ = c.position.z;
    c.prevX = prevX;
    c.prevZ = prevZ;
    const steps = Math.ceil(dt * 120);
    const step = dt / steps;
    let 制动中 = false;
    for (let i = 0; i < steps; i++) {
      const 输入 = 组装车辆输入(this.keys, 状态.纵向速度);
      if (输入.刹车 > 0) 制动中 = true;
      const 步前X = 仅预测 ? 虚拟X : c.position.x;
      const 步前Z = 仅预测 ? 虚拟Z : c.position.z;
      const 结果 = 步进玩家车辆(状态, 输入, c.车辆型号, step, 辅助, 倍率);
      状态 = 结果.状态;
      c.speed = 状态.纵向速度;
      c.heading = 状态.朝向;
      c.steerAngle = 状态.前轮角;
      const 侧向上限 = 抓地上限 * 车辆驱动参数表.侧向上限系数;
      const 侧向 = Math.max(-侧向上限, Math.min(侧向上限, 状态.侧向速度));
      c.vx = Math.cos(c.heading) * 侧向;
      c.vz = -Math.sin(c.heading) * 侧向;
      const 步X = 状态.x - 步前X;
      const 步Z = 状态.z - 步前Z;
      if (仅预测) {
        虚拟X += 步X;
        虚拟Z += 步Z;
        const 预测 = c._预测位置;
        预测.x = 虚拟X;
        预测.z = 虚拟Z;
        预测.y = c.position.y;
        this.resolveHorizontalCollision(预测, 车辆驱动参数表.地面碰撞半径, c);
        虚拟X = 预测.x;
        虚拟Z = 预测.z;
      } else {
        c.position.x += 步X;
        c.position.z += 步Z;
        this.resolveHorizontalCollision(c.position, 车辆驱动参数表.地面碰撞半径, c);
      }
      const 校正X = 仅预测 ? 虚拟X : c.position.x;
      const 校正Z = 仅预测 ? 虚拟Z : c.position.z;
      if (校正X !== 状态.x || 校正Z !== 状态.z) 状态 = Object.freeze({ ...状态, x: 校正X, z: 校正Z });
      const targetPitch = -Math.max(-1, Math.min(1, 状态.纵向加速度 / CAR_DRIVE.acceleration)) * 车辆驱动参数表.俯仰系数;
      const targetRoll = Math.max(-车辆驱动参数表.侧倾上限, Math.min(车辆驱动参数表.侧倾上限, 结果.遥测.侧向加速度 * 车辆驱动参数表.侧倾系数));
      c.pitchVel += ((targetPitch - c.chassisPivot.rotation.x) * 68 - c.pitchVel * 11.2) * step;
      c.rollVel += ((targetRoll - c.chassisPivot.rotation.z) * 68 - c.rollVel * 11.2) * step;
      c.chassisPivot.rotation.x = Math.max(-车辆驱动参数表.俯仰上限, Math.min(车辆驱动参数表.俯仰上限, c.chassisPivot.rotation.x + c.pitchVel * step));
      c.chassisPivot.rotation.z = Math.max(-车辆驱动参数表.横滚上限, Math.min(车辆驱动参数表.横滚上限, c.chassisPivot.rotation.z + c.rollVel * step));
      c.heaveVel += (-c.heaveY * 85 - c.heaveVel * 12) * step;
      c.heaveY = Math.max(-0.08, Math.min(0.14, c.heaveY + c.heaveVel * step));
    }
    状态表.set(c, 状态);
    c.position.y = this.getGroundHeight(c.position.x, c.position.z, 'car');
    c.chassisPivot.position.y = c.heaveY;
    if (仅预测) {
      c.服务器步长.x = 虚拟X - 起X;
      c.服务器步长.z = 虚拟Z - 起Z;
    }

    if (c.carState) {
      c.carState.value.x = 制动中 ? 1 : 0;
      c.carState.value.w = c.speed < -0.2 ? 1 : 0;
    }

    const 末X = 仅预测 ? 虚拟X : c.position.x;
    const 末Z = 仅预测 ? 虚拟Z : c.position.z;
    const forwardDist = (末X - prevX) * Math.sin(c.heading) + (末Z - prevZ) * Math.cos(c.heading);
    const rawWheelStep = forwardDist / 车辆驱动参数表.轮周米;
    const wheelStep = Math.sign(rawWheelStep) * Math.min(Math.abs(rawWheelStep), 车辆驱动参数表.车轮最大步);
    c.wheelSpin = (c.wheelSpin + wheelStep) % (Math.PI * 2);
    for (const w of c.wheels) {
      w.tire.rotation.x = c.wheelSpin + (w.isFront ? 0.0 : 0.55);
      if (w.isFront) w.steerPivot.rotation.y = c.steerAngle;
    }
    if (c.真实车辆) {
      for (const w of c.真实车辆.轮组) {
        w.节点.rotation.x = c.wheelSpin;
        if (w.前轮) w.节点.rotation.y = c.steerAngle;
      }
    }
  }

  updateCyclist(dt) {
    if (dt <= 0) return;
    const b = this.entities.cyclist;

    const handbrake = b.speed > 0 ? +this.keys.up : 0;
    let throttle = 0;
    if (handbrake) throttle = -handbrake;
    else if (this.keys.forward) throttle = +this.keys.forward;
    else if (this.keys.backward) throttle = b.speed > 0 ? -this.keys.backward : -0.6 * this.keys.backward;

    if (b.speed > 0 && throttle < 0) {
      b.speed = driveSpeed(b.speed, throttle, dt, BICYCLE_DRIVE);
      if (b.speed < 0.05) {
        b.speed = 0;
        if (!handbrake) b._brakeHold = 0.25;
      }
    } else if (!handbrake && b._brakeHold > 0 && throttle < 0) {
      b._brakeHold = Math.max(0, b._brakeHold - dt);
      b.speed = 0;
    } else {
      b._brakeHold = 0;
      b.speed = driveSpeed(b.speed, throttle, dt, BICYCLE_DRIVE);
    }

    let turnInput = 0;
    if (this.keys.left) turnInput = this.keys.left;
    if (this.keys.right) turnInput = -this.keys.right;

    if (Math.abs(b.speed) > 0.15) {
      const dirSign = b.speed >= 0 ? 1 : -1;
      b.heading += turnInput * 2.15 * dirSign * dt;
    }

    const prevX = b.position.x;
    const prevZ = b.position.z;
    const sinH = Math.sin(b.heading);
    const cosH = Math.cos(b.heading);
    const nextX = prevX + sinH * b.speed * dt;
    const nextZ = prevZ + cosH * b.speed * dt;
    b.position.x = nextX;
    b.position.z = nextZ;
    this.resolveHorizontalCollision(b.position, 0.65, null, b);

    if (Math.abs(b.position.x - nextX) > 1e-6 || Math.abs(b.position.z - nextZ) > 1e-6) {
      const actualFwd = ((b.position.x - prevX) * sinH + (b.position.z - prevZ) * cosH) / dt;
      if (b.speed > 0 && actualFwd < b.speed) b.speed = Math.max(0, actualFwd);
      else if (b.speed < 0 && actualFwd > b.speed) b.speed = Math.min(0, actualFwd);
    }
    b.position.y = this.getGroundHeight(b.position.x, b.position.z, 'cyclist');

    const targetLean = -turnInput * Math.min(1.0, Math.abs(b.speed) / 9.0) * 0.34;
    b.leanAngle += (targetLean - b.leanAngle) * Math.min(1, dt * 9);
    b.leanPivot.rotation.z = b.leanAngle;

    const wheelDelta = (b.speed / 0.35) * dt;
    b.frontWheel.rotation.x += wheelDelta;
    b.rearWheel.rotation.x += wheelDelta;

    if (throttle > 0 && wheelDelta > 0) b.pedalPhase += wheelDelta / 3.2;
    b.crankPivot.rotation.x = b.pedalPhase;
    for (const pedal of b.pedals) pedal.rotation.x = -b.pedalPhase;
  }

  updateHelicopter(dt, elapsed) {
    const h = this.entities.helicopter;
    const maxHorizSpeed = 52.0;
    const maxVertSpeed = 16.0;

    let fwdInput = 0;
    if (this.keys.forward) fwdInput = this.keys.forward;
    else if (this.keys.backward) fwdInput = -this.keys.backward;

    let yawInput = 0;
    if (this.keys.left) yawInput = this.keys.left;
    if (this.keys.right) yawInput = -this.keys.right;

    let vertInput = 0;
    if (this.keys.up) vertInput = this.keys.up;
    else if (this.keys.down) vertInput = -this.keys.down;

    if (fwdInput !== 0) {
      h.speed += fwdInput * 24.0 * dt;
      h.speed = Math.max(-maxHorizSpeed * 0.6, Math.min(maxHorizSpeed, h.speed));
    } else {
      h.speed *= Math.max(0, 1 - dt * 1.8);
    }

    if (vertInput !== 0) {
      h.verticalSpeed += vertInput * 22.0 * dt;
      h.verticalSpeed = Math.max(-maxVertSpeed, Math.min(maxVertSpeed, h.verticalSpeed));
    } else {
      h.verticalSpeed *= Math.max(0, 1 - dt * 3.5);
    }

    h.heading += yawInput * 1.45 * dt;

    h.position.x += Math.sin(h.heading) * h.speed * dt;
    h.position.z += Math.cos(h.heading) * h.speed * dt;
    h.position.y += h.verticalSpeed * dt;

    if (h.position.y < 0.25) {
      this.reportCollision(h, groundCollider, 'ground', h.position.x, 0.25, h.position.z, 0, 1, 0, -h.verticalSpeed);
    }
    h.position.y = Math.max(0.25, Math.min(380, h.position.y));
    this.resolveHorizontalCollision(h.position, 4.5, null, h);

    const targetPitch = (h.speed / maxHorizSpeed) * 0.24;
    const targetRoll = -yawInput * 0.28;
    h.pitchAngle += (targetPitch - h.pitchAngle) * Math.min(1, dt * 5);
    h.rollAngle += (targetRoll - h.rollAngle) * Math.min(1, dt * 5);

    h.tiltPivot.rotation.x = h.pitchAngle;
    h.tiltPivot.rotation.z = h.rollAngle;
    h.tiltPivot.position.y = Math.sin(elapsed * 2.6) * 0.18;
  }
}

export { 第三人称控制器管理 };
