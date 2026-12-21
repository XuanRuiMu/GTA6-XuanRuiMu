import * as THREE from 'three/webgpu';
import { 注册每帧回调 } from './帧回调.js';
import { 是按下 } from '../../input/意图.js';
import {
  初始灯光细节,
  按转向,
  按双闪,
  推进灯光,
  灯光相位,
  初始迎宾灯,
  推进迎宾灯,
  迎宾灯强度,
  摇窗目标,
  摇窗保持,
  推进摇窗,
  转向灯参数
} from '../../../shared/domain/载具细节.js';
import { 触发项, 车况音效, 操控修正 } from './车辆损伤.js';
import { 记录静默异常 } from '../../../shared/domain/静默异常.js';

const 迎宾光束强度 = 380;
const 转向片亮 = 1.6;
const 转向片暗 = 0.12;
const 车窗槽数 = 12;
const 车窗扫描米 = 14;
const 车窗厚度 = 0.02;
const 车况同步间隔秒 = 0.4;

const 状态 = {
  灯光: 初始灯光细节(),
  迎宾: 初始迎宾灯(),
  时刻秒: 0,
  待用撞强度: 0,
  相位: { 左: false, 右: false, 双闪: false },
  车窗: [],
  帧统计: { 帧: 0, 更新车窗: 0, 同步车况: 0, 刷新远端灯光: 0, 玻璃数: 0 },
  窗片样例: [],
  已装: false
};

let 取消帧回调 = null;
let 车况计时 = 0;
let 已报部件 = new Set();
let 键盘已装 = false;
let 移位缓存 = null;

function 取游戏() {
  return globalThis.__game ?? null;
}

function 取控制() {
  return 取游戏()?.controllerManager ?? null;
}

function 取玩家车() {
  const 车 = 取控制()?.entities?.car;
  return 车 && 车.mesh ? 车 : null;
}

function 取玩家位置() {
  try {
    const 实体 = 取控制()?.getActiveEntity?.();
    if (实体 && 实体.position && Number.isFinite(实体.position.x)) return 实体.position;
  } catch (错误) { 记录静默异常('载具细节', '玩家位置读取失败', 错误, { 频控: 600 }); }
  return null;
}

function 在车内() {
  const 模式 = 取控制()?.activeMode;
  return typeof 模式 === 'string' && 模式 !== 'person';
}

function 取音频() {
  return 取游戏()?.audioSystem ?? null;
}

function 派发(名字, 明细) {
  try {
    globalThis.dispatchEvent?.(new CustomEvent(名字, { detail: 明细 }));
  } catch (错误) { 记录静默异常('载具细节', '明细事件派发失败', 错误, { 频控: 120 }); }
}

function 上报灯光() {
  try {
    const 世界 = globalThis.__leonidaWorld;
    if (世界 && typeof 世界.发送 === 'function') 世界.发送('vehicle:lights', { 转向: 状态.灯光.转向, 双闪: 状态.灯光.双闪剩余秒 > 0 });
  } catch (错误) { 记录静默异常('载具细节', '灯光上报失败', 错误, { 频控: 60 }); }
}

export function 切换转向(侧) {
  状态.灯光 = 按转向(状态.灯光, 侧);
  状态.时刻秒 = 0;
  派发('leonida:vehicle-lights', { 转向: 状态.灯光.转向, 双闪: 状态.灯光.双闪剩余秒 > 0 });
  上报灯光();
  return 状态.灯光.转向;
}

export function 切换双闪() {
  状态.灯光 = 按双闪(状态.灯光);
  派发('leonida:vehicle-lights', { 转向: 状态.灯光.转向, 双闪: 状态.灯光.双闪剩余秒 > 0 });
  上报灯光();
  return 状态.灯光.双闪剩余秒 > 0;
}

const 远端灯光表 = new Map();

function 取灯片(网格) {
  const 小记 = 远端灯光表.get(网格) ?? { 转向: '关', 双闪: false, 左: null, 右: null, 查过: false };
  if (!小记.查过) {
    小记.左 = 网格?.getObjectByName?.('PlayerCarLamp:转左') ?? null;
    小记.右 = 网格?.getObjectByName?.('PlayerCarLamp:转右') ?? null;
    小记.查过 = true;
    远端灯光表.set(网格, 小记);
  }
  return 小记;
}

export function 应用远端灯光(网格, 灯光) {
  if (!网格) return false;
  const 小记 = 取灯片(网格);
  小记.转向 = 灯光?.转向 === '左' || 灯光?.转向 === '右' ? 灯光.转向 : '关';
  小记.双闪 = 灯光?.双闪 === true;
  return true;
}

function 刷新远端灯光() {
  if (远端灯光表.size === 0) return;
  for (const 小记 of 远端灯光表.values()) {
    const 相位 = 灯光相位({ 转向: 小记.转向, 双闪剩余秒: 小记.双闪 ? 1 : 0, 已亮秒: 0, 上次读数: 0, 已打角: false }, 状态.时刻秒);
    if (小记.左) 小记.左.visible = 相位.左;
    if (小记.右) 小记.右.visible = 相位.右;
  }
}

export function 取车况() {
  try {
    return 取控制()?.车辆手感?.()?.状态?.()?.车况 ?? null;
  } catch {
    return null;
  }
}

function 灯光细节状态() {
  const 车况 = 取车况();
  return {
    转向: 状态.灯光.转向,
    双闪: 状态.灯光.双闪剩余秒 > 0,
    双闪剩余秒: Number(状态.灯光.双闪剩余秒.toFixed(2)),
    左亮: 状态.相位.左,
    右亮: 状态.相位.右,
    迎宾: Number(迎宾灯强度(状态.迎宾).toFixed(2)),
    车窗: 状态.车窗.map(项 => ({ 进度: Number(项.进度.toFixed(2)), 距离: Number(项.距离.toFixed(2)) })),
    车况: 车况 ? { 部件: 车况.部件, 轮胎爆: 车况.轮胎爆, 引擎受损: 车况.引擎受损 } : null,
    操控: 车况 ? 操控修正(车况) : null,
    触发: 车况 ? 触发项(车况) : []
  };
}

function 建车窗网格(场景) {
  const 组 = new THREE.Group();
  组.name = '载具细节车窗';
  const 玻璃 = new THREE.InstancedMesh(
    new THREE.PlaneGeometry(1.28, 0.34),
    new THREE.MeshBasicMaterial({ color: 0x1a2530, transparent: true, opacity: 0.62, side: THREE.DoubleSide, depthWrite: false }),
    车窗槽数
  );
  const 框条 = new THREE.InstancedMesh(
    new THREE.BoxGeometry(0.03, 0.045, 1.3),
    new THREE.MeshBasicMaterial({ color: 0x0d1116 }),
    车窗槽数
  );
  玻璃.name = '载具细节车窗玻璃';
  框条.name = '载具细节车窗框';
  玻璃.frustumCulled = false;
  框条.frustumCulled = false;
  玻璃.count = 0;
  框条.count = 0;
  组.add(玻璃, 框条);
  场景.add(组);
  return { 组, 玻璃, 框条 };
}

function 建车窗槽() {
  const 槽 = [];
  for (let 序 = 0; 序 < 车窗槽数; 序++) 槽.push({ 车: null, 进度: 0, 距离: 99, 侧: 1, 摇窗中: false });
  return 槽;
}

function 取街车() {
  const 交通 = 取游戏()?.trafficSystem;
  const 列表 = 交通?.cars;
  return Array.isArray(列表) ? 列表 : null;
}

function 更新车窗(dt, 玩家位置, 视锥网格) {
  const 街车 = 取街车();
  if (!街车 || !视锥网格) return;
  const 槽 = 状态.车窗;
  if (槽.length === 0) 状态.车窗.push(...建车窗槽());
  for (const 项 of 槽) {
    if (项.车) {
      const 在表内 = 街车.includes(项.车);
      if (!在表内) {
        项.车 = null;
        项.进度 = 0;
        项.距离 = 99;
      }
    }
  }
  if (玩家位置) {
    for (const 车 of 街车) {
      if (!车 || !Number.isFinite(车.x) || !Number.isFinite(车.z)) continue;
      const 距离 = Math.hypot(车.x - 玩家位置.x, 车.z - 玩家位置.z);
      if (距离 > 车窗扫描米) continue;
      let 已有 = null;
      for (const 项 of 槽) if (项.车 === 车) { 已有 = 项; break; }
      if (已有) { 已有.距离 = 距离; continue; }
      let 空槽 = null;
      for (const 项 of 槽) if (!项.车) { 空槽 = 项; break; }
      if (!空槽) {
        let 最远 = null;
        for (const 项 of 槽) if (!最远 || 项.距离 > 最远.距离) 最远 = 项;
        if (!最远 || 最远.距离 <= 距离) continue;
        空槽 = 最远;
        空槽.进度 = 0;
        空槽.摇窗中 = false;
      }
      空槽.车 = 车;
      空槽.距离 = 距离;
    }
  }
  移位缓存 ??= { 玻璃: new THREE.Matrix4(), 框: new THREE.Matrix4(), 四元: new THREE.Quaternion(), 缩放: new THREE.Vector3(1, 1, 1), 位置: new THREE.Vector3(), 轴: new THREE.Vector3(0, 1, 0) };
  const 玻璃矩阵 = 移位缓存;
  let 玻璃数 = 0;
  let 框数 = 0;
  const 样例 = [];
  const { 玻璃, 框条 } = 视锥网格;
  for (const 项 of 槽) {
    const 车 = 项.车;
    if (!车) continue;
    const 距离 = 项.距离;
    const 目标 = 摇窗目标(距离, 车.speed) || (项.进度 > 0 && 摇窗保持(距离, 车.speed));
    项.进度 = 推进摇窗(项.进度, 目标, dt);
    if (目标 !== 项.摇窗中) {
      项.摇窗中 = 目标;
      const 音频 = 取音频();
      if (音频 && typeof 音频.细节音 === 'function' && 距离 < 车窗扫描米) {
        音频.细节音('车窗', { x: 车.x, y: 1.1, z: 车.z }, { 强度: 0.5, 向: 目标 ? 1 : -1 });
      }
    }
    if (项.进度 <= 0.01) continue;
    const 偏航 = (Number(车.yaw) || 0) + (Number(车.yawOffset) || 0);
    const 右向x = Math.cos(偏航), 右向z = -Math.sin(偏航);
    const 前向x = Math.sin(偏航), 前向z = Math.cos(偏航);
    const 玩家偏 = 玩家位置 ? (玩家位置.x - 车.x) * 右向x + (玩家位置.z - 车.z) * 右向z : 1;
    if (Math.abs(玩家偏) > 0.25) 项.侧 = 玩家偏 >= 0 ? 1 : -1;
    const 半宽 = Number(车.halfWidth) > 0 ? Number(车.halfWidth) : 0.86;
    const 下落 = 项.进度 * 0.3;
    const cx = 车.x + 右向x * (半宽 + 车窗厚度) * 项.侧 - 前向x * 0.2;
    const cz = 车.z + 右向z * (半宽 + 车窗厚度) * 项.侧 - 前向z * 0.2;
    const cy = 1.16 - 下落;
    移位缓存.四元.setFromAxisAngle(移位缓存.轴, 偏航 + (项.侧 > 0 ? 0 : Math.PI));
    移位缓存.缩放.set(1, Math.max(0.04, 1 - 项.进度 * 0.96), 1);
    移位缓存.位置.set(cx, cy, cz);
    玻璃矩阵.玻璃.compose(移位缓存.位置, 移位缓存.四元, 移位缓存.缩放);
    玻璃.setMatrixAt(玻璃数, 玻璃矩阵.玻璃);
    if (样例.length < 3) 样例.push({ x: Number(cx.toFixed(2)), y: Number(cy.toFixed(2)), z: Number(cz.toFixed(2)), 进度: Number(项.进度.toFixed(2)) });
    玻璃数 += 1;
    移位缓存.位置.set(cx, cy - 0.17 * Math.max(0.1, 1 - 项.进度), cz);
    玻璃矩阵.框.compose(移位缓存.位置, 移位缓存.四元, 移位缓存.缩放);
    框条.setMatrixAt(框数, 玻璃矩阵.框);
    框数 += 1;
  }
  玻璃.count = 玻璃数;
  框条.count = 框数;
  if (玻璃数 > 0) {
    玻璃.instanceMatrix.needsUpdate = true;
    框条.instanceMatrix.needsUpdate = true;
  }
  状态.帧统计.更新车窗 += 1;
  状态.帧统计.玻璃数 = 玻璃数;
  if (样例.length > 0) 状态.窗片样例 = 样例;
  return 玻璃数;
}

function 应用玩家车灯光(车) {
  const 灯组 = 车?.灯组;
  const 相位 = 状态.相位;
  if (灯组) {
    if (灯组.转左) 灯组.转左.visible = 相位.左;
    if (灯组.转右) 灯组.转右.visible = 相位.右;
    const 转向材质 = 灯组.材质?.转向;
    if (转向材质) 转向材质.emissiveIntensity = 相位.左 || 相位.右 ? 转向片亮 : 转向片暗;
  }
  const 强度 = 迎宾灯强度(状态.迎宾);
  if (强度 > 0 && Array.isArray(车.headLights)) {
    for (const 灯 of 车.headLights) {
      if (!灯) continue;
      灯.intensity = Math.max(Number(灯.intensity) || 0, 迎宾光束强度 * 强度);
    }
    const 前灯材质 = 灯组?.材质?.前灯;
    if (前灯材质 && Number.isFinite(前灯材质.emissiveIntensity)) 前灯材质.emissiveIntensity = Math.max(前灯材质.emissiveIntensity, 0.9 * 强度);
  }
  return 强度;
}

function 同步车况(车, 手柄, dt) {
  车况计时 -= dt;
  if (车况计时 > 0) return;
  车况计时 = 车况同步间隔秒;
  let 车况 = null;
  try {
    车况 = 手柄?.状态?.()?.车况 ?? null;
  } catch {
    车况 = null;
  }
  if (!车况) return;
  const 音频 = 取音频();
  if (音频 && typeof 音频.设置本车车况 === 'function') 音频.设置本车车况(车况);
  for (const 项 of 触发项(车况)) {
    if (已报部件.has(项)) continue;
    已报部件.add(项);
    派发('leonida:vehicle-part-broken', { 部件: 项, 音效: 车况音效(车况) });
    if (音频 && typeof 音频.部件损毁 === 'function') 音频.部件损毁(项, 车?.position ?? null);
  }
}

function 步进(dt) {
  const 秒 = Number(dt);
  if (!Number.isFinite(秒) || 秒 <= 0) return;
  const 步 = Math.min(0.1, 秒);
  状态.时刻秒 += 步;
  状态.帧统计.帧 += 1;
  const 车 = 取玩家车();
  const 控制 = 取控制();
  const 读数 = Math.abs(Number(车?.steerAngle) || 0);
  状态.灯光 = 推进灯光(状态.灯光, { 秒: 步, 转向读数: 读数, 撞强度: 状态.待用撞强度 });
  状态.待用撞强度 = 0;
  状态.相位 = 灯光相位(状态.灯光, 状态.时刻秒);
  if (状态.相位.左 || 状态.相位.右) {
    const 半周期 = Math.floor(状态.时刻秒 / (转向灯参数.闪烁周期秒 * 0.5));
    if (半周期 !== 状态.上次滴答) {
      状态.上次滴答 = 半周期;
      const 音频 = 取音频();
      if (音频 && typeof 音频.细节音 === 'function') 音频.细节音('转向灯', null, { 强度: 0.4 });
    }
  }
  let 迎宾 = 0;
  const 玩家位置 = 取玩家位置();
  if (车 && 玩家位置) {
    const 距 = Math.hypot((车.position?.x ?? 0) - 玩家位置.x, (车.position?.z ?? 0) - 玩家位置.z);
    状态.迎宾 = 推进迎宾灯(状态.迎宾, { 距离: 距, 在车: 在车内(), 秒: 步 });
    迎宾 = 应用玩家车灯光(车);
  }
  const 场景 = 取游戏()?.scene;
  if (场景 && !状态.车窗网格) 状态.车窗网格 = 建车窗网格(场景);
  更新车窗(步, 玩家位置, 状态.车窗网格);
  if (车 && 控制?.车辆手感) {
    try {
      同步车况(车, 控制.车辆手感(), 步);
      状态.帧统计.同步车况 += 1;
    } catch (错误) { 记录静默异常('载具细节', '同步车况失败', 错误, { 频控: 60 }); }
  }
  if (迎宾 > 0.5) 状态.迎宾脉冲 = 状态.时刻秒;
  刷新远端灯光();
  状态.帧统计.刷新远端灯光 += 1;
}

function 装键盘() {
  if (键盘已装 || typeof globalThis.addEventListener !== 'function') return;
  键盘已装 = true;
  globalThis.addEventListener('keydown', 事件 => {
    if (!事件 || 事件.repeat === true) return;
    const 目标 = 事件.target;
    if (目标 && typeof 目标.tagName === 'string' && /INPUT|TEXTAREA|SELECT/.test(目标.tagName)) return;
    try {
      if (是按下(事件, '转向灯左')) 切换转向('左');
      else if (是按下(事件, '转向灯右')) 切换转向('右');
      else if (是按下(事件, '双闪')) 切换双闪();
      else return;
    } catch (错误) { 记录静默异常('载具细节', '灯光键处理失败', 错误, { 频控: 60 }); }
  });
  globalThis.addEventListener('leonida:world-event', 事件 => {
    const 详情 = 事件?.detail;
    if (详情?.type !== 'vehicle:lights') return;
    const 编号 = String(详情?.payload?.vehicleId ?? '');
    const 取网格 = globalThis.__服务器载具网格;
    const 网格 = 编号 && typeof 取网格 === 'function' ? 取网格(编号) : null;
    if (网格) 应用远端灯光(网格, { 转向: 详情.payload?.转向, 双闪: 详情.payload?.双闪 === true });
  });
  globalThis.addEventListener('leonida:vehicle-impact', 事件 => {
    const 速度 = Number(事件?.detail?.速度);
    if (!Number.isFinite(速度) || 速度 <= 0) return;
    if (速度 > 状态.待用撞强度) 状态.待用撞强度 = 速度;
  });
  globalThis.addEventListener('leonida:vehicle-flip', 事件 => {
    const 强度 = Number(事件?.detail?.冲击余量);
    if (!Number.isFinite(强度) || 强度 <= 0) return;
    if (状态.灯光.双闪剩余秒 <= 0) 切换双闪();
  });
}

export function 安装载具细节() {
  if (状态.已装) return 状态;
  状态.已装 = true;
  装键盘();
  取消帧回调 = 注册每帧回调((dt) => {
    try {
      步进(dt);
    } catch (错误) {
      记录静默异常('载具细节', '帧异常', 错误, { 频控: 60 });
    }
  });
  globalThis.__载具细节 = {
    状态: 灯光细节状态,
    帧健康: () => ({ ...状态.帧统计, 窗网格: 状态.车窗网格 ? 状态.车窗网格.玻璃.count : -1, 窗片样例: 状态.窗片样例 }),
    转向: 切换转向,
    双闪: 切换双闪,
    远端灯光: 应用远端灯光,
    重置: () => {
      状态.灯光 = 初始灯光细节();
      状态.迎宾 = 初始迎宾灯();
      状态.待用撞强度 = 0;
      已报部件 = new Set();
    }
  };
  return 状态;
}

export function 卸载载具细节() {
  if (取消帧回调) 取消帧回调();
  取消帧回调 = null;
  状态.已装 = false;
}
