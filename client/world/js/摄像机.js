import * as THREE from 'three/webgpu';
import { 取地标 } from '../../../shared/domain/世界骨架.js';
import { 多边形包含点 } from './建筑碰撞.js';
import { 相机距离, 相机视野, 抖动偏移, 遮挡距离 } from '../../../shared/domain/手感参数.js';
import { 演出偏移 } from '../../../shared/domain/动画分层.js';
import { 安装鼠标输入 } from '../../input/设备/鼠标.js';
import * as 意图 from '../../input/意图.js';
import { 读取鼠标参数, 镜头距离默认倍率, 手柄缩放系数, 夹镜头倍率, 推进镜头倍率, 跟随镜头参数默认 } from '../../input/输入参数.js';
import { 灵敏度倍率, 夹俯仰 } from '../../input/灵敏度.js';
import { 视角键位偏航速率, 视角默认俯仰, 视角回中默认, 归一化镜头设置 } from '../../../shared/domain/视角参数.js';
import { 归一化角, 推进偏航 } from './移动朝向.js';
import {
  瞄准过渡, 瞄准视野, 瞄准距离缩放, 肩位幅度, 肩位横移量, 切换肩位,
  跟随速率, 高度跟随, 贴地相机高度, 扇面遮挡比例, 遮挡逼近, 遮挡参数默认,
  分级震动, 震动叠加, 回中权重, 回中逼近, 回中参数默认,
  弹簧轴, 三维弹簧, 速度滤波参数默认, 取前瞻偏移, 取转弯横移, 取车身偏移,
  取翻覆目标, 翻覆逼近, 翻覆参数默认, 扶正回正参数默认, 扶正回正步, 遮挡采样间隔, 读取镜头设置,
  弹簧角频率, 速度前馈秒数, 前馈参数默认
} from './镜头手感.js';
import { 记录静默异常 } from '../../../shared/domain/静默异常.js';
import { 概念车锚点, 取座位锚点, 规范化座位 } from '../../../shared/domain/载具锚点.js';


const 镜头预设 = [
  { id: 'chase',       name: '第三人称跟随',            category: 'follow', fov: 56 },
  { id: 'action',      name: '低角度动作',              category: 'follow', fov: 60 },
  { id: 'pov',         name: '第一人称或驾驶舱',        category: 'follow', fov: 68 },
  { id: 'greenbelt',   name: '绿洲公园',                category: 'scenic', fov: 52 },
  { id: 'towerRoad',   name: '塔楼大道',                category: 'scenic', fov: 48 },
  { id: 'lumina',      name: '光明广场',                category: 'scenic', fov: 58 },
  { id: 'central',     name: '中央车站区',              category: 'scenic', fov: 50 },
  { id: 'observatory', name: '塔楼观景台',              category: 'scenic', fov: 52 },
  { id: 'beachPark',   name: ' Vice 海滩公园',          category: 'scenic', fov: 52 },
  { id: 'waterfront',  name: '海湾天际线',              category: 'scenic', fov: 46 },
  { id: 'drone',       name: '自动导演航拍',            category: 'scenic', fov: 50 }
];

const 遮挡最小距离 = 1.2;
const 遮挡进阈值 = 0.12;
const 遮挡退阈值 = 0.04;
const 遮挡进速 = 10;
const 遮挡退速 = 5;
const 遮挡载具半宽米 = 1.0;
const 遮挡载具半长米 = 2.4;
const 遮挡载具高米 = 1.6;
const 遮挡人物半径米 = 0.3;
const 遮挡人物高米 = 1.75;
const 视野逼近速率 = 7;
const 视野更新阈值 = 0.02;
const 锚点容量 = 40;
const 视线跟随占比 = 1.15;

function 默认取瞄准() {
  try {
    const 总线 = globalThis.__game?.战斗输入;
    if (总线 && typeof 总线.取状态 === 'function') return 总线.取状态()?.瞄准 === true;
  } catch (错误) { 记录静默异常('摄像机', '瞄准状态读取失败', 错误, { 频控: 300 }); }
  try {
    return globalThis.__leonidaWorld?.正在瞄准?.() === true;
  } catch (错误) { 记录静默异常('摄像机', '世界瞄准读取失败', 错误, { 频控: 300 }); }
  return false;
}

class 摄像机系统 {
  constructor(domElement, controllerManager, 选项 = {}) {
    this.domElement = domElement;
    this.controllerManager = controllerManager;
    this.取瞄准 = typeof 选项?.取瞄准 === 'function' ? 选项.取瞄准 : 默认取瞄准;

    this.camera = new THREE.PerspectiveCamera(
      56,
      window.innerWidth / window.innerHeight,
      0.5,
      20000
    );

    this.activePresetId = 'chase';
    this.相机偏航 = null;
    this._偏航参照 = 0;
    this._视角空闲秒 = 跟随镜头参数默认.让路秒;
    this.orbitPitchOffset = 视角默认俯仰;
    this.zoomMultiplier = 镜头距离默认倍率;
    this.目标镜距倍率 = 镜头距离默认倍率;
    this.isDragging = false;
    this.userOrbitTimer = 0;
    this.肩位 = '右';
    this.瞄准进度 = 0;
    this.转向率 = 0;
    this.静止秒 = 0;
    this._上一朝向 = null;

    this.currentPos = new THREE.Vector3(0, 10, 380);
    this.外部追随 = null;
    this.currentLookAt = new THREE.Vector3(0, 8, 440);
    this.initialized = false;

    this.followEntity = null;
    this.smoothedSpeed = 0;
    this.遮挡 = 0;
    this.时钟 = 0;
    this.震动参数 = null;
    this.缩放冲击 = null;
    this.演出参数 = null;
    this.演出起始 = 0;
    this._desiredPos = new THREE.Vector3();
    this._desiredLook = new THREE.Vector3();
    this._遮挡起点 = new THREE.Vector3();

    this.镜头设置 = 归一化镜头设置(选项?.镜头设置 ?? 读取镜头设置());
    this.速度弹簧 = new 弹簧轴(0);
    this.纵向加速度 = 0;
    this.横摆 = 0;
    this.翻覆进度 = 0;
    this._上帧翻覆进度 = 0;
    this._扶正回正剩余 = 0;
    this.前瞻偏移 = 0;
    this.遮挡采样次数 = 0;
    this.遮挡跳过次数 = 0;
    this.视野重建次数 = 0;
    this.视野连续 = 56;
    this._已投影视野 = 56;
    this._遮挡等待 = 0;
    this._遮挡目标 = 0;
    this._弹簧位 = new 三维弹簧();
    this._弹簧视线 = new 三维弹簧();
    this._锚点环 = Array.from({ length: 锚点容量 }, () => ({ t: 0, x: 0, y: 0, z: 0 }));
    this._锚点写 = 0;
    this._锚点数 = 0;
    this._锚点 = { t: 0, x: 0, y: 0, z: 0 };
    this._锚点Y = 0;
    this._车辆感 = { 速度: 0, 纵向: 0, 侧向: 0, 横摆: 0 };
    this._车身偏移 = { 前: 0, 右: 0 };
    this._速度向量 = { x: 0, z: 0 };
    this._上帧速度 = 0;
    this._设置监听 = () => { this.镜头设置 = 归一化镜头设置(读取镜头设置()); };
    try { window.addEventListener('leonida:镜头设置变更', this._设置监听); } catch (错误) { 记录静默异常('摄像机', '镜头设置订阅失败', 错误, { 频控: 1 }); }

    this.pointerLocked = false;
    this.回中启用 = 选项?.回中启用 ?? 视角回中默认.启用;
    this.鼠标 = 安装鼠标输入({ 画布: domElement, 设锁定: (锁定) => { this.pointerLocked = 锁定; } });
    this.bindShoulderSwitch();
    this.bindCollisionShake();
  }

  get orbitYawOffset() {
    if (!Number.isFinite(this.相机偏航)) return 0;
    return 归一化角(this.相机偏航 - this._偏航参照);
  }

  set orbitYawOffset(值) {
    const 偏移 = Number.isFinite(Number(值)) ? Number(值) : 0;
    this.相机偏航 = 归一化角((Number.isFinite(this._偏航参照) ? this._偏航参照 : 0) + 偏移);
  }

  取视角偏航() {
    if (Number.isFinite(this.相机偏航)) return this.相机偏航;
    return Number.isFinite(this._偏航参照) ? this._偏航参照 : 0;
  }

  取水平朝向(实体朝向 = 0) {
    if (Number.isFinite(this.相机偏航)) return this.相机偏航;
    if (Number.isFinite(this._偏航参照)) return this._偏航参照;
    return Number.isFinite(实体朝向) ? Number(实体朝向) : 0;
  }

  有移动输入() {
    return 意图.按下('前进') || 意图.按下('后退') || 意图.按下('左移') || 意图.按下('右移');
  }

  有前进输入() {
    return 意图.取('前进') > 0.5;
  }

  跟随镜头可用(entity) {
    if (!entity) return false;
    if (this.刚性跟随可用(entity)) return false;
    if (this.activePresetId !== 'chase' && this.activePresetId !== 'action') return false;
    if (this.isDragging) return false;
    if (this._视角空闲秒 < 跟随镜头参数默认.让路秒) return false;
    if (this.瞄准进度 > 0.01) return false;
    if (!this.有移动输入() || !this.有前进输入()) return false;
    const 差 = 归一化角((Number.isFinite(entity.heading) ? entity.heading : 0) - this.取视角偏航());
    return Math.abs(差) <= 跟随镜头参数默认.接入角;
  }

  推进跟随镜头(dt, entity) {
    if (!(dt > 0)) return;
    this._视角空闲秒 += dt;
    if (!this.跟随镜头可用(entity)) return;
    const 朝向 = Number.isFinite(entity.heading) ? entity.heading : 0;
    this.相机偏航 = 推进偏航(this.取视角偏航(), 朝向, dt, 跟随镜头参数默认.转向速率);
  }

  同步指针状态() {
    if (!this.鼠标) return;
    this.isDragging = this.鼠标.已拖拽();
  }

  取指针锁定() {
    return Boolean(this.鼠标 && this.鼠标.已锁定());
  }

  取指针降级() {
    return Boolean(this.鼠标 && this.鼠标.已降级());
  }

  消耗视角增量() {
    const 增量 = 意图.取视角增量();
    if (增量.源) 意图.设活跃源(增量.源);
    if (增量.偏航 !== 0 || 增量.俯仰 !== 0) {
      const 基准 = Number.isFinite(this.相机偏航) ? this.相机偏航 : this._偏航参照;
      this.相机偏航 = 归一化角((Number.isFinite(基准) ? 基准 : 0) + 增量.偏航);
      this.orbitPitchOffset = 夹俯仰(this.orbitPitchOffset + 增量.俯仰);
      this.userOrbitTimer = 4.0;
      this._视角空闲秒 = 0;
    }
    if (增量.缩放 !== 0 && this.支持镜距调节()) {
      this.目标镜距倍率 = 夹镜头倍率(this.目标镜距倍率 + 增量.缩放);
      this.userOrbitTimer = 4.0;
    }
  }

  切换肩位() {
    this.肩位 = 切换肩位(this.肩位);
    return this.肩位;
  }

  bindShoulderSwitch() {
    const 处理 = (事件) => {
      if (!意图.是按下(事件, '切肩位')) return;
      const 目标 = 事件.target;
      if (目标 && (目标.tagName === 'INPUT' || 目标.tagName === 'TEXTAREA' || 目标.isContentEditable)) return;
      事件.preventDefault?.();
      this.切换肩位();
    };
    window.addEventListener('keydown', 处理);
    this.domElement?.addEventListener('pointerdown', (事件) => {
      if (事件.button !== 1) return;
      事件.preventDefault?.();
      this.切换肩位();
    });
  }

  消耗角色转向(dt, 朝向, entity) {
    if (!(dt > 0)) return;
    if (this.controllerManager?.activeMode !== 'person') return;
    const 转向 = 意图.取('右转') - 意图.取('左转');
    if (转向 === 0) return;
    const 步长 = 视角键位偏航速率 * 转向 * dt;
    this.相机偏航 = 归一化角((Number.isFinite(this.相机偏航) ? this.相机偏航 : 朝向) + 步长);
    if (Number.isFinite(entity?.heading)) entity.heading = 归一化角(entity.heading + 步长);
  }

  bindCollisionShake() {
    const 控制 = this.controllerManager;
    if (typeof 控制?.reportCollision !== 'function' || 控制.__镜头碰撞包裹) return;
    const 原 = 控制.reportCollision.bind(控制);
    控制.reportCollision = (...参数) => {
      try { 原(...参数); } catch (错误) { 记录静默异常('摄像机', '碰撞上报失败', 错误, { 频控: 60 }); }
      try {
        const 实体 = 控制.getActiveEntity?.();
        if (!实体 || 参数[0] !== 实体) return;
        const 速 = Number(参数[9]) || 0;
        if (速 < 3) return;
        this.震动分级(速 >= 14 ? '碰撞' : '擦碰', Math.min(1, 速 / 22));
      } catch (错误) { 记录静默异常('摄像机', '碰撞震动失败', 错误, { 频控: 60 }); }
    };
    控制.__镜头碰撞包裹 = true;
  }

  setCameraPreset(presetId, snapImmediately = false) {
    const preset = 镜头预设.find((p) => p.id === presetId);
    if (!preset) return;
    this.activePresetId = preset.id;
    this.camera.fov = preset.fov;
    this.camera.updateProjectionMatrix();
    this.视野连续 = preset.fov;
    this._已投影视野 = preset.fov;
    if (snapImmediately) {
      this.initialized = false;
    }
  }

  applyGamepadInput(lookX, lookY, zoom, dt) {
    if (!(dt > 0) || !Number.isFinite(dt)) return;
    if (this.activePresetId !== 'chase' && this.activePresetId !== 'pov') return;
    if (this.activePresetId !== 'chase') zoom = 0;
    if (!lookX && !lookY && !zoom) return;
    const 倍率 = 灵敏度倍率(读取鼠标参数().鼠标灵敏度);
    意图.视角累加(意图.输入源.手柄, -lookX * 2.0 * dt * 倍率, lookY * 1.25 * dt * 倍率, zoom * 手柄缩放系数 * dt * 倍率);
  }

  resetOrbit() {
    const 实体 = this.controllerManager?.getActiveEntity?.();
    if (实体 && Number.isFinite(实体.heading)) this._偏航参照 = 实体.heading;
    this.orbitYawOffset = 0;
    this.orbitPitchOffset = 视角默认俯仰;
    this.zoomMultiplier = 镜头距离默认倍率;
    this.目标镜距倍率 = 镜头距离默认倍率;
    this.userOrbitTimer = 0;
  }

  演出(参数) {
    if (!参数) return;
    this.演出参数 = 参数;
    this.演出起始 = this.时钟;
  }

  震动(峰值, 时长) {
    if (!Number.isFinite(峰值) || !Number.isFinite(时长) || 峰值 <= 0 || 时长 <= 0) return;
    const 剩余 = this.震动参数 ? 抖动强度(this.震动参数, this.时钟) : 0;
    this.震动参数 = { 峰值: 震动叠加(剩余, 峰值), 起始: this.时钟, 时长 };
  }

  震动分级(种类, 强度 = 1) {
    const 参数 = 分级震动(种类, 强度);
    if (参数.峰值 <= 0) return;
    this.震动(参数.峰值, 参数.时长);
  }

  轻冲击(震动强度 = 0, 缩放 = 0) {
    if (Number.isFinite(震动强度) && 震动强度 > 0) this.震动分级('碰撞', Math.min(1, 震动强度));
    if (Number.isFinite(缩放) && 缩放 > 0) this.缩放冲击 = { 幅度: Math.min(0.12, 缩放), 起始: this.时钟, 时长: 0.3 };
  }

  刚性跟随可用(entity) {
    return entity?.type !== 'person';
  }

  静止回中可用() {
    if (this.回中启用 !== true) return false;
    return !this.isDragging && !this.pointerLocked && this.userOrbitTimer <= 0
      && this.瞄准进度 <= 0.01 && this.静止秒 > 0
      && (this.activePresetId === 'chase' || this.activePresetId === 'action');
  }

  取地面高度(x, z, 类型) {
    const 取 = this.controllerManager?.getGroundHeight;
    if (typeof 取 !== 'function') return 0;
    try { return Number(取.call(this.controllerManager, x, z, 类型 === 'car' ? 'car' : 'person')) || 0; }
    catch { return 0; }
  }

  附近载具遮挡(起点, 终点) {
    const 快照 = globalThis.__leonidaWorld?.快照;
    const 实体们 = Array.isArray(快照?.entities) ? 快照.entities : [];
    const 自己车 = typeof 快照?.self?.vehicleId === 'string' ? 快照.self.vehicleId : '';
    const 跨度 = Math.hypot(终点.x - 起点.x, 终点.z - 起点.z);
    const 结果 = [];
    for (const 实体 of 实体们) {
      if (实体?.kind !== 'vehicle' || !实体.position) continue;
      if (自己车 && 实体.id === 自己车) continue;
      const x = Number(实体.position.x), z = Number(实体.position.z);
      if (!Number.isFinite(x) || !Number.isFinite(z)) continue;
      if (Math.hypot(x - 起点.x, z - 起点.z) > 跨度 + 8) continue;
      结果.push({ x, z, heading: Number(实体.heading) || 0 });
    }
    return 结果;
  }

  附近人物遮挡(起点, 终点) {
    const 玩家们 = globalThis.__leonidaLatestPlayers;
    if (!Array.isArray(玩家们)) return [];
    const 自己 = globalThis.__leonidaSelfId;
    const 跨度 = Math.hypot(终点.x - 起点.x, 终点.z - 起点.z);
    const 结果 = [];
    for (const 玩家 of 玩家们) {
      if (!玩家 || 玩家.id === 自己 || !玩家.position) continue;
      const x = Number(玩家.position.x), z = Number(玩家.position.z);
      if (!Number.isFinite(x) || !Number.isFinite(z)) continue;
      if (Math.hypot(x - 起点.x, z - 起点.z) > 跨度 + 4) continue;
      结果.push({ x, y: Number(玩家.position.y) || 0, z });
    }
    return 结果;
  }

  遮挡比例(起点, 终点) {
    const 跨度 = Math.hypot(终点.x - 起点.x, 终点.z - 起点.z);
    const 近处 = this.controllerManager.nearColliders((起点.x + 终点.x) * 0.5, (起点.z + 终点.z) * 0.5, 跨度 * 0.5 + 6);
    const 车们 = this.附近载具遮挡(起点, 终点);
    const 人 = this.附近人物遮挡(起点, 终点);
    if (!近处.length && !车们.length && !人.length) return 0;
    return 扇面遮挡比例(起点, 终点, (x, y, z) => 被碰撞体挡住(近处, x, y, z) || 被载具挡住(车们, x, y, z) || 被人挡住(人, x, y, z), {
      采样数: 遮挡参数默认.采样数,
      余量: 遮挡参数默认.余量,
      侧向偏移: [0, 遮挡参数默认.侧向, -遮挡参数默认.侧向]
    });
  }

  取姿态(entity) {
    const 旋转 = entity?.mesh?.rotation;
    const 横滚 = Number(旋转?.z);
    const 俯仰 = Number(旋转?.x);
    return { 横滚: Number.isFinite(横滚) ? 横滚 : 0, 俯仰: Number.isFinite(俯仰) ? 俯仰 : 0 };
  }

  取车辆感(entity, dt) {
    const 感 = this._车辆感;
    const 遥测 = entity?.车辆遥测;
    if (遥测 && Number.isFinite(Number(遥测.速度))) {
      感.速度 = Math.abs(Number(遥测.速度));
      感.纵向 = Number(遥测.纵向加速度) || 0;
      感.侧向 = Number(遥测.侧向加速度) || 0;
      感.横摆 = Number(遥测.横摆角速度) || 0;
      this._上帧速度 = 感.速度;
      return 感;
    }
    感.速度 = Math.abs(Number(entity?.speed) || 0);
    感.侧向 = 0;
    感.横摆 = this.转向率;
    if (dt > 0) {
      const 估 = (感.速度 - this._上帧速度) / dt;
      感.纵向 += (估 - 感.纵向) * (1 - Math.exp(-dt * 速度滤波参数默认.纵向滤波角频率));
    }
    this._上帧速度 = 感.速度;
    return 感;
  }

  取速度向量(entity) {
    const 向量 = this._速度向量;
    const 遥测 = entity?.车辆遥测;
    const 速度 = 遥测 && Number.isFinite(Number(遥测.速度)) ? Number(遥测.速度) : Number(entity?.speed) || 0;
    const 朝向 = Number.isFinite(entity?.heading) ? entity.heading : 0;
    向量.x = Math.sin(朝向) * 速度;
    向量.z = Math.cos(朝向) * 速度;
    return 向量;
  }

  取跟随位置(entity) {
    const 网格 = entity?.mesh?.position;
    if (网格 && Number.isFinite(网格.x) && Number.isFinite(网格.y) && Number.isFinite(网格.z)) return 网格;
    return entity?.position;
  }

  取延迟锚点(位置, dt) {
    const 锚 = this._锚点;
    if (!(dt > 0)) {
      锚.x = 位置.x; 锚.y = 位置.y; 锚.z = 位置.z; 锚.t = this.时钟;
      return 锚;
    }
    const 样 = this._锚点环[this._锚点写];
    样.t = this.时钟;
    样.x = 位置.x;
    样.y = 位置.y;
    样.z = 位置.z;
    this._锚点写 = (this._锚点写 + 1) % 锚点容量;
    if (this._锚点数 < 锚点容量) this._锚点数 += 1;
    const 延迟 = Math.max(0, Number(this.镜头设置.跟随延迟) || 0);
    if (延迟 <= 0 || this._锚点数 < 2) {
      锚.x = 位置.x; 锚.y = 位置.y; 锚.z = 位置.z; 锚.t = this.时钟;
      return 锚;
    }
    const 目标 = this.时钟 - 延迟;
    let 新 = null;
    let 旧 = null;
    for (let 序 = 0; 序 < this._锚点数; 序 += 1) {
      const 项 = this._锚点环[(this._锚点写 - 1 - 序 + 锚点容量 * 2) % 锚点容量];
      if (项.t <= 目标) { 旧 = 项; break; }
      新 = 项;
    }
    if (!旧) {
      旧 = this._锚点环[(this._锚点写 - this._锚点数 + 锚点容量 * 2) % 锚点容量];
      锚.x = 旧.x; 锚.y = 旧.y; 锚.z = 旧.z; 锚.t = 旧.t;
      return 锚;
    }
    if (!新) {
      锚.x = 旧.x; 锚.y = 旧.y; 锚.z = 旧.z; 锚.t = 旧.t;
      return 锚;
    }
    const 跨 = 新.t - 旧.t;
    const 比 = 跨 > 1e-6 ? (目标 - 旧.t) / 跨 : 1;
    const t = Math.max(0, Math.min(1, 比));
    锚.x = 旧.x + (新.x - 旧.x) * t;
    锚.y = 旧.y + (新.y - 旧.y) * t;
    锚.z = 旧.z + (新.z - 旧.z) * t;
    锚.t = 目标;
    return 锚;
  }

  resetForTeleport() {
    this.鼠标?.清空指针?.();
    this.isDragging = false;
    this.resetOrbit();
    this.smoothedSpeed = 0;
    this.速度弹簧.设定(0);
    this.纵向加速度 = 0;
    this.横摆 = 0;
    this.followEntity = null;
    this.初始弹簧();
    this.遮挡 = 0;
    this._遮挡目标 = 0;
    this._遮挡等待 = 0;
    this.瞄准进度 = 0;
    this.转向率 = 0;
    this.静止秒 = 0;
    this.翻覆进度 = 0;
    this._上帧翻覆进度 = 0;
    this._扶正回正剩余 = 0;
    this.前瞻偏移 = 0;
    this._上一朝向 = null;
    this.震动参数 = null;
    this.setCameraPreset('chase', true);
  }

  初始弹簧() {
    this._弹簧位.设定(0, 0, 0);
    this._弹簧视线.设定(0, 0, 0);
    this._锚点写 = 0;
    this._锚点数 = 0;
    this._锚点Y = 0;
  }

  支持镜距调节() {
    return this.activePresetId === 'chase';
  }

  getActivePreset() {
    return 镜头预设.find((p) => p.id === this.activePresetId) || 镜头预设[0];
  }

  onResize(width, height) {
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
    this._已投影视野 = this.camera.fov;
  }

  设置外部追随(目标) {
    this.外部追随 = 目标 && Number.isFinite(目标.x) && Number.isFinite(目标.y) && Number.isFinite(目标.z) ? 目标 : null;
    if (!this.外部追随) this.followEntity = null;
  }

  update(dt, elapsed) {
    const entity = this.controllerManager.getActiveEntity();
    if (this.外部追随) {
      const 目标 = this.外部追随;
      const 距离 = 9;
      const 高 = 3.6;
      this.camera.position.set(目标.x - Math.sin(目标.朝向) * 距离, 目标.y + 高, 目标.z - Math.cos(目标.朝向) * 距离);
      this.camera.lookAt(目标.x, 目标.y, 目标.z);
      this.currentPos.copy(this.camera.position);
      return;
    }
    this.时钟 += dt;
    this.同步指针状态();
    const desiredPos = this._desiredPos;
    const desiredLook = this._desiredLook;
    const 安全dt = Number.isFinite(dt) && dt > 0 ? dt : 0;
    const 朝向 = Number.isFinite(entity.heading) ? entity.heading : 0;
    const 位置 = this.取跟随位置(entity) ?? entity.position;
    this._偏航参照 = 朝向;
    if (!Number.isFinite(this.相机偏航)) this.相机偏航 = 朝向;
    this.消耗角色转向(安全dt, 朝向, entity);
    this.消耗视角增量();
    this.zoomMultiplier = 推进镜头倍率(this.zoomMultiplier, this.目标镜距倍率, 安全dt);

    if (this._上一朝向 !== null && 安全dt > 0) {
      const 差 = Math.atan2(Math.sin(朝向 - this._上一朝向), Math.cos(朝向 - this._上一朝向));
      this.转向率 += (Math.abs(差) / 安全dt - this.转向率) * (1 - Math.exp(-安全dt * 6));
    }
    this._上一朝向 = 朝向;
    this.静止秒 = Math.abs(entity.speed) < 0.5 ? this.静止秒 + 安全dt : 0;
    this.瞄准进度 = 瞄准过渡(this.瞄准进度, this.取瞄准(), 安全dt);

    if (this.userOrbitTimer > 0 && !this.isDragging) {
      this.userOrbitTimer = Math.max(0, this.userOrbitTimer - dt);
    }

    this.推进跟随镜头(安全dt, entity);

    const 车辆感 = this.取车辆感(entity, 安全dt);
    this.smoothedSpeed = this.速度弹簧.步进(车辆感.速度, 安全dt, 速度滤波参数默认.角频率).位置;
    this.纵向加速度 += (车辆感.纵向 - this.纵向加速度) * (1 - Math.exp(-安全dt * 速度滤波参数默认.纵向滤波角频率));
    this.横摆 = 车辆感.横摆;
    const 姿态 = this.取姿态(entity);
    this.翻覆进度 = 翻覆逼近(this.翻覆进度, 取翻覆目标(姿态.横滚, 姿态.俯仰), 安全dt);
    if (this._上帧翻覆进度 >= 翻覆参数默认.锁定阈值 && this.翻覆进度 < 翻覆参数默认.锁定阈值) {
      this._扶正回正剩余 = 扶正回正参数默认.时长;
    } else if (this._扶正回正剩余 > 0) {
      this._扶正回正剩余 = Math.max(0, this._扶正回正剩余 - 安全dt);
    }
    this._上帧翻覆进度 = this.翻覆进度;

    if (this.刚性跟随可用(entity)) {
      if (this.翻覆进度 < 翻覆参数默认.锁定阈值) {
        let 偏移 = 归一化角(this.取视角偏航() - 朝向);
        if (this._扶正回正剩余 > 0 && !this.isDragging) {
          偏移 = 扶正回正步(偏移, 安全dt);
        } else if (!this.isDragging && this.userOrbitTimer <= 0 && this.smoothedSpeed > 0.5) {
          偏移 *= 1 - Math.exp(-dt * 2.2);
        }
        this.相机偏航 = 归一化角(朝向 + 偏移);
      }
    } else if (this.静止回中可用()) {
      const 速率 = 回中参数默认.回中速率 * 回中权重(this.静止秒);
      this.orbitYawOffset = 回中逼近(this.orbitYawOffset, 回中参数默认.偏航目标, 安全dt, 速率);
      this.orbitPitchOffset = 回中逼近(this.orbitPitchOffset, 回中参数默认.俯仰目标, 安全dt, 速率);
    }

    const preset = this.getActivePreset();
    const 跟随预设 = this.activePresetId === 'chase' || this.activePresetId === 'action' || this.activePresetId === 'pov';
    const 速度视野 = this.activePresetId === 'chase' || this.activePresetId === 'action'
      ? 相机视野(preset.fov, this.smoothedSpeed) : preset.fov;
    const 目标视野 = 跟随预设 ? 瞄准视野(速度视野, this.瞄准进度) : 速度视野;
    this.视野连续 += (目标视野 - this.视野连续) * (1 - Math.exp(-安全dt * 视野逼近速率));
    if (!Number.isFinite(this.视野连续)) this.视野连续 = 目标视野;
    if (this.camera.fov !== this.视野连续) this.camera.fov = this.视野连续;
    if (Math.abs(this.camera.fov - this._已投影视野) >= 视野更新阈值) {
      this.camera.updateProjectionMatrix();
      this._已投影视野 = this.camera.fov;
      this.视野重建次数 += 1;
    }

    const totalYaw = this.取视角偏航();
    const 前瞻 = 取前瞻偏移(this.smoothedSpeed, this.横摆);
    this.前瞻偏移 = 前瞻;
    const 转弯横移 = this.刚性跟随可用(entity) ? 取转弯横移(this.横摆) : 0;
    const 翻覆 = this.翻覆进度;

    switch (this.activePresetId) {
      case 'chase': {
        const 肩量 = 肩位横移量(this.肩位, 肩位幅度(this.瞄准进度));
        const 俯仰 = this.orbitPitchOffset;
        const 抬升 = 翻覆参数默认.抬升 * 翻覆;
        const 摆位 = (距离) => {
          const 高 = entity.chaseHeight * this.镜头设置.相机高度 * this.zoomMultiplier + Math.sin(俯仰) * 距离 * 0.85 + 抬升;
          const 横 = Math.cos(俯仰) * 距离;
          desiredPos.set(
            位置.x - Math.sin(totalYaw) * 横 + Math.cos(totalYaw) * 肩量,
            Math.max(0.65, 位置.y + 高),
            位置.z - Math.cos(totalYaw) * 横 - Math.sin(totalYaw) * 肩量
          );
        };
        let dist = 相机距离(entity.chaseDistance, this.smoothedSpeed) * this.zoomMultiplier * 瞄准距离缩放(this.瞄准进度) * (1 + 翻覆参数默认.后退 * 翻覆);
        摆位(dist);

        if (this.缩放冲击) {
          const 过 = this.时钟 - this.缩放冲击.起始;
          if (过 >= this.缩放冲击.时长) this.缩放冲击 = null;
          else {
            dist *= 1 - this.缩放冲击.幅度 * (1 - 过 / this.缩放冲击.时长);
            摆位(dist);
          }
        }

        if (this.演出参数) {
          const 偏移 = 演出偏移(this.演出参数, this.时钟 - this.演出起始);
          if (偏移 === 0) this.演出参数 = null;
          else {
            dist = Math.max(1.6, dist + 偏移);
            摆位(dist);
          }
        }
        this._遮挡起点.set(位置.x, 位置.y + entity.cameraTargetOffset.y + 0.35, 位置.z);
        this._遮挡等待 -= 安全dt;
        if (this._遮挡等待 <= 0) {
          const 新遮挡 = this.遮挡比例(this._遮挡起点, desiredPos);
          this._遮挡等待 = 遮挡采样间隔(this._遮挡目标, 新遮挡, this.smoothedSpeed);
          this._遮挡目标 = 新遮挡 > 遮挡进阈值 ? 新遮挡 : 新遮挡 < 遮挡退阈值 ? 0 : this._遮挡目标;
          this.遮挡采样次数 += 1;
        } else {
          this.遮挡跳过次数 += 1;
        }
        this.遮挡 = 遮挡逼近(this.遮挡, this._遮挡目标, 安全dt, 遮挡进速, 遮挡退速);
        if (this.遮挡 > 0.01) {
          dist = 遮挡距离(dist, 遮挡最小距离, this.遮挡);
          摆位(dist);
        }
        const 车身 = this._车身偏移;
        if (entity.type === 'car') 取车身偏移(this.纵向加速度, this.横摆, 车身);
        else { 车身.前 = 0; 车身.右 = 0; }
        if (车身.前 !== 0 || 车身.右 !== 0) {
          desiredPos.x += Math.sin(totalYaw) * 车身.前 + Math.cos(totalYaw) * 车身.右;
          desiredPos.z += Math.cos(totalYaw) * 车身.前 - Math.sin(totalYaw) * 车身.右;
        }

        const 视线俯角 = Math.sin(俯仰);
        const 视线水平 = Math.cos(俯仰) * 前瞻;
        desiredLook.set(
          位置.x + Math.sin(totalYaw) * 视线水平 + Math.cos(totalYaw) * 转弯横移,
          位置.y + entity.cameraTargetOffset.y - 视线俯角 * 前瞻 + 翻覆参数默认.注视抬升 * 翻覆,
          位置.z + Math.cos(totalYaw) * 视线水平 - Math.sin(totalYaw) * 转弯横移
        );
        break;
      }

      case 'action': {
        const sideOffset = entity.type === 'car' ? 2.65 : (entity.type === 'helicopter' ? 4.2 : entity.type === 'boat' ? 2.4 : 0.95);
        const backDist = entity.type === 'car' ? 3.6 : (entity.type === 'helicopter' ? 8.5 : entity.type === 'boat' ? 9.5 : 2.8);
        const lowY = entity.type === 'helicopter' ? 位置.y + 1.2 : 位置.y + (entity.type === 'boat' ? 1.4 : 0.92);
        const 俯仰 = this.orbitPitchOffset;
        const 水平 = Math.cos(俯仰) * backDist;

        desiredPos.set(
          位置.x - Math.sin(totalYaw) * 水平 + Math.cos(totalYaw) * sideOffset,
          Math.max(0.55, lowY + Math.sin(俯仰) * backDist + 翻覆参数默认.抬升 * 翻覆),
          位置.z - Math.cos(totalYaw) * 水平 - Math.sin(totalYaw) * sideOffset
        );
        desiredLook.set(
          位置.x + Math.sin(totalYaw) * Math.cos(俯仰) * 前瞻 + Math.cos(totalYaw) * 转弯横移,
          位置.y + 1.05 - Math.sin(俯仰) * 前瞻 + 翻覆参数默认.注视抬升 * 翻覆,
          位置.z + Math.cos(totalYaw) * Math.cos(俯仰) * 前瞻 - Math.sin(totalYaw) * 转弯横移
        );
        break;
      }

      case 'pov': {
        let fwdOffset = 0.35;
        let eyeY = 1.68;
        let sideOffset = 0;
        if (entity.type === 'car') {
          const 座 = 取座位锚点(概念车锚点, 规范化座位(globalThis.__leonidaWorld?.快照?.self?.vehicleSeat));
          fwdOffset = 座.前后米 + 座.眼前后偏移米;
          eyeY = 座.骨盆高米 + 座.眼高偏移米;
          sideOffset = 座.侧移米;
        } else if (entity.type === 'cyclist') {
          fwdOffset = 0.35;
          eyeY = 1.55;
        } else if (entity.type === 'helicopter') {
          fwdOffset = 1.65;
          eyeY = 1.65;
        }

        desiredPos.set(
          位置.x + Math.sin(entity.heading) * fwdOffset + Math.cos(entity.heading) * sideOffset,
          位置.y + eyeY,
          位置.z + Math.cos(entity.heading) * fwdOffset - Math.sin(entity.heading) * sideOffset
        );
        desiredLook.set(
          位置.x + Math.sin(totalYaw) * 40.0,
          位置.y + eyeY + Math.sin(-this.orbitPitchOffset) * 18.0 + 1.5,
          位置.z + Math.cos(totalYaw) * 40.0
        );
        break;
      }

      case 'greenbelt': {
        const sway = Math.sin(elapsed * 0.22) * 3.5;
        desiredPos.set(-70.0 + sway, 26.0, -1425.0);
        desiredLook.set(-250.0, 6.5, -1690.0);
        break;
      }

      case 'towerRoad': {
        const sway = Math.sin(elapsed * 0.25) * 1.8;
        desiredPos.set(0.0 + sway, 6.5, -20.0);
        desiredLook.set(-60.0, 150.0, 686.0);
        break;
      }

      case 'lumina': {
        const sway = Math.sin(elapsed * 0.3) * 3.0;
        desiredPos.set(-603.0 + sway, 5.5, -290.0);
        desiredLook.set(-566.0, 40.0, -40.0);
        break;
      }

      case 'central': {
        const sway = Math.cos(elapsed * 0.22) * 2.5;
        desiredPos.set(300.0 + sway, 9.5, 95.0);
        desiredLook.set(470.0, 120.0, -50.0);
        break;
      }

      case 'observatory': {
        const 码头 = 取地标('vice-marina') ?? { x: 3850, z: 7200 };
        const pan = Math.sin(elapsed * 0.18) * 80.0;
        desiredPos.set(码头.x + 40.0, 78.0, 码头.z + 90.0);
        desiredLook.set(码头.x - 700.0 + pan, 60.0, 码头.z - 520.0);
        break;
      }

      case 'beachPark': {
        const 海滨 = 取地标('vice-beach') ?? { x: 2400, z: 7200 };
        const sway = Math.sin(elapsed * 0.25) * 1.5;
        desiredPos.set(海滨.x - 36.0, 7.4, 海滨.z + 26.0 + sway);
        desiredLook.set(海滨.x + 320.0, 46.0, 海滨.z - 220.0);
        break;
      }

      case 'waterfront': {
        const 滨岸 = 取地标('ocean-beach') ?? { x: 3500, z: 7600 };
        const drift = Math.sin(elapsed * 0.15) * 40.0;
        desiredPos.set(滨岸.x + 320.0, 58.0, 滨岸.z + 210.0 + drift);
        desiredLook.set(滨岸.x - 1400.0, 140.0, 滨岸.z - 760.0);
        break;
      }

      case 'drone': {
        const angle = elapsed * 0.07 + 0.65;
        const radius = 720.0 + Math.sin(elapsed * 0.23) * 140.0;
        const alt = 330.0 + Math.cos(elapsed * 0.19) * 90.0;
        desiredPos.set(
          Math.cos(angle) * radius + 60.0,
          alt,
          Math.sin(angle) * radius + 250.0
        );
        desiredLook.set(60.0, 160.0, 250.0);
        break;
      }
    }

    if (!this.initialized || this.activePresetId === 'pov') {
      this.currentPos.copy(desiredPos);
      this.currentLookAt.copy(desiredLook);
      this.初始弹簧();
      this._锚点Y = 位置.y;
      this._弹簧位.设定(desiredPos.x, desiredPos.y, desiredPos.z);
      this._弹簧视线.设定(desiredLook.x, desiredLook.y, desiredLook.z);
      this.initialized = true;
      this.followEntity = null;
    } else if (this.activePresetId === 'chase' || this.activePresetId === 'action') {
      if (this.followEntity !== entity) {
        this.followEntity = entity;
        this._锚点Y = 位置.y;
        this._锚点写 = 0;
        this._锚点数 = 0;
        this._弹簧位.设定(this.currentPos.x, this.currentPos.y, this.currentPos.z);
        this._弹簧视线.设定(this.currentLookAt.x, this.currentLookAt.y, this.currentLookAt.z);
      }
      const 锚 = this.取延迟锚点(位置, 安全dt);
      this._锚点Y = 高度跟随(Number.isFinite(this._锚点Y) ? this._锚点Y : 锚.y, 锚.y, 安全dt);
      锚.y = this._锚点Y;
      const 角频率 = 弹簧角频率(跟随速率(this.smoothedSpeed, this.转向率), this.镜头设置.跟随速度);
      const 速度向量 = this.取速度向量(entity);
      const 前馈秒 = 速度前馈秒数(角频率, this.横摆);
      const 速度前馈 = 前馈秒 * 前馈参数默认.视线占比;
      this._弹簧位.步进(
        锚.x + (desiredPos.x - 位置.x) + 速度向量.x * 前馈秒,
        锚.y + (desiredPos.y - 位置.y),
        锚.z + (desiredPos.z - 位置.z) + 速度向量.z * 前馈秒,
        安全dt,
        角频率
      );
      this.currentPos.set(this._弹簧位.x.位置, this._弹簧位.y.位置, this._弹簧位.z.位置);
      this._弹簧视线.步进(
        desiredLook.x + 速度向量.x * 速度前馈,
        desiredLook.y,
        desiredLook.z + 速度向量.z * 速度前馈,
        安全dt,
        角频率 * 视线跟随占比
      );
      this.currentLookAt.set(this._弹簧视线.x.位置, this._弹簧视线.y.位置, this._弹簧视线.z.位置);
      this.currentPos.y = 贴地相机高度(this.currentPos.y, this.取地面高度(this.currentPos.x, this.currentPos.z, entity.type));
    } else {
      this.followEntity = null;
      const k = 1 - Math.exp(-dt * 8.5);
      this.currentPos.lerp(desiredPos, k);
      this.currentLookAt.lerp(desiredLook, k);
    }

    this.camera.position.copy(this.currentPos);
    this.camera.lookAt(this.currentLookAt);
    if (this.震动参数) {
      const 峰 = 抖动强度(this.震动参数, this.时钟) * this.镜头设置.抖动倍率;
      if (峰 <= 0) this.震动参数 = null;
      else {
        const 过 = this.时钟 - this.震动参数.起始;
        const 时长 = this.震动参数.时长;
        this.camera.position.x += 抖动偏移(峰, 过, 时长, 17, 0);
        this.camera.position.y += 抖动偏移(峰, 过, 时长, 23, 1.7);
        this.camera.position.z += 抖动偏移(峰 * 0.6, 过, 时长, 19, 3.1);
        this.camera.rotateZ(抖动偏移(峰 * 0.35, 过, 时长, 13, 0.6));
      }
    }
  }
}

function 被碰撞体挡住(近处, x, y, z) {
  for (const c of 近处) {
    if (y < (c.minY ?? 0) || y > (c.maxY ?? Infinity)) continue;
    if (x < c.minX || x > c.maxX || z < c.minZ || z > c.maxZ) continue;
    if (c.polygon && !多边形包含点(c.polygon, x, z)) continue;
    return true;
  }
  return false;
}

function 被载具挡住(车们, x, y, z) {
  if (y < 0 || y > 遮挡载具高米) return false;
  for (const c of 车们) {
    const dx = x - c.x, dz = z - c.z;
    const 前 = dx * Math.sin(c.heading) + dz * Math.cos(c.heading);
    const 右 = dx * Math.cos(c.heading) - dz * Math.sin(c.heading);
    if (Math.abs(右) <= 遮挡载具半宽米 && Math.abs(前) <= 遮挡载具半长米) return true;
  }
  return false;
}

function 被人挡住(人, x, y, z) {
  for (const p of 人) {
    if (y < p.y || y > p.y + 遮挡人物高米) continue;
    if (Math.hypot(x - p.x, z - p.z) <= 遮挡人物半径米) return true;
  }
  return false;
}

function 抖动强度(参数, 时钟) {
  const 过 = Math.max(0, 时钟 - 参数.起始);
  if (过 >= 参数.时长) return 0;
  const 剩余 = 1 - 过 / 参数.时长;
  return 参数.峰值 * 剩余 * 剩余 * 剩余;
}

export { 镜头预设, 摄像机系统 };
