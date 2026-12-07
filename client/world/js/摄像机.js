import * as THREE from 'three/webgpu';
import { 布莱恩特公园草坪 } from './地标.js';
import { 多边形包含点 } from './建筑碰撞.js';
import { 相机距离, 相机视野, 抖动偏移, 遮挡距离 } from '../../../shared/domain/手感参数.js';
import { 演出偏移 } from '../../../shared/domain/动画分层.js';
import { 安装鼠标输入 } from '../../input/设备/鼠标.js';
import * as 意图 from '../../input/意图.js';
import { 读取鼠标参数, 镜头距离默认倍率, 手柄缩放系数, 夹镜头倍率, 推进镜头倍率, 跟随镜头参数默认 } from '../../input/输入参数.js';
import { 灵敏度倍率, 夹俯仰 } from '../../input/灵敏度.js';
import { 动作键 } from '../../input/绑定.js';
import { 视角键位偏航速率, 视角注视前瞻, 视角默认俯仰, 视角回中默认 } from '../../../shared/domain/视角参数.js';
import { 归一化角, 推进偏航 } from './移动朝向.js';
import {
  瞄准过渡, 瞄准视野, 瞄准距离缩放, 肩位幅度, 肩位横移量, 切换肩位,
  跟随速率, 高度跟随, 贴地相机高度, 扇面遮挡比例, 遮挡逼近, 遮挡参数默认,
  分级震动, 震动叠加, 回中权重, 回中逼近, 回中参数默认
} from './镜头手感.js';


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

const 遮挡最小距离 = 遮挡参数默认.最小距离;

function 默认取瞄准() {
  try {
    const 总线 = globalThis.__game?.战斗输入;
    if (总线 && typeof 总线.取状态 === 'function') return 总线.取状态()?.瞄准 === true;
  } catch {}
  try {
    return globalThis.__leonidaWorld?.正在瞄准?.() === true;
  } catch {}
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
      0.35,
      60000 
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
    this.followOffset = new THREE.Vector3();
    this.followLookOffset = new THREE.Vector3();
    this.followBaseY = 0;
    this.smoothedSpeed = 0;
    this.遮挡 = 0;
    this.时钟 = 0;
    this.震动参数 = null;
    this.演出参数 = null;
    this.演出起始 = 0;
    this._desiredPos = new THREE.Vector3();
    this._desiredLook = new THREE.Vector3();
    this._遮挡起点 = new THREE.Vector3();

    this.pointerLocked = false;
    this.回中启用 = 选项?.回中启用 ?? 视角回中默认.启用;
    this.视角键 = new Set();
    this.鼠标 = 安装鼠标输入({ 画布: domElement, 设锁定: (锁定) => { this.pointerLocked = 锁定; } });
    this.bindShoulderSwitch();
    this.绑定键位转向();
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

  消耗室内视角(dt) {
    const 安全dt = Number.isFinite(dt) && dt > 0 ? dt : 0;
    const 实体 = this.controllerManager?.getActiveEntity?.();
    const 朝向 = Number.isFinite(实体?.heading) ? 实体.heading : 0;
    this._偏航参照 = 朝向;
    if (!Number.isFinite(this.相机偏航)) this.相机偏航 = 朝向;
    this.同步指针状态();
    const 键位转向 = this.取键位转向();
    const 步长 = 视角键位偏航速率 * 安全dt;
    if (键位转向.左) 意图.键位视角累加(步长, 0);
    if (键位转向.右) 意图.键位视角累加(-步长, 0, true);
    this.消耗视角增量();
    this.zoomMultiplier = 推进镜头倍率(this.zoomMultiplier, this.目标镜距倍率, 安全dt);
    if (this.userOrbitTimer > 0 && !this.isDragging) this.userOrbitTimer = Math.max(0, this.userOrbitTimer - 安全dt);
    return { 偏航: this.取视角偏航(), 俯仰: this.orbitPitchOffset, 距离倍率: this.zoomMultiplier };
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

  绑定键位转向() {
    const 视线键 = () => [...动作键('视角左转'), ...动作键('视角右转')];
    const 记录 = (事件, 按下) => {
      const 目标 = 事件?.target;
      if (目标 && (目标.tagName === 'INPUT' || 目标.tagName === 'TEXTAREA' || 目标.isContentEditable)) return;
      if (按下 && 意图.有打开面板()) return;
      const 码 = typeof 事件?.code === 'string' ? 事件.code : '';
      if (!码 || !视线键().includes(码)) return;
      if (按下) this.视角键.add(码);
      else this.视角键.delete(码);
    };
    const 按下 = (事件) => 记录(事件, true);
    const 松开 = (事件) => 记录(事件, false);
    const 清空 = () => this.视角键.clear();
    window.addEventListener('keydown', 按下);
    window.addEventListener('keyup', 松开);
    window.addEventListener('blur', 清空);
    this._视角键绑定 = { 按下, 松开, 清空 };
  }

  取键位转向() {
    return {
      左: 动作键('视角左转').some((码) => this.视角键.has(码)),
      右: 动作键('视角右转').some((码) => this.视角键.has(码))
    };
  }

  bindCollisionShake() {
    const 控制 = this.controllerManager;
    if (typeof 控制?.reportCollision !== 'function' || 控制.__镜头碰撞包裹) return;
    const 原 = 控制.reportCollision.bind(控制);
    控制.reportCollision = (...参数) => {
      try { 原(...参数); } catch {}
      try {
        const 实体 = 控制.getActiveEntity?.();
        if (!实体 || 参数[0] !== 实体) return;
        const 速 = Number(参数[9]) || 0;
        if (速 < 3) return;
        this.震动分级(速 >= 14 ? '碰撞' : '擦碰', Math.min(1, 速 / 22));
      } catch {}
    };
    控制.__镜头碰撞包裹 = true;
  }

  setCameraPreset(presetId, snapImmediately = false) {
    const preset = 镜头预设.find((p) => p.id === presetId);
    if (!preset) return;
    this.activePresetId = preset.id;
    this.camera.fov = preset.fov;
    this.camera.updateProjectionMatrix();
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

  遮挡比例(起点, 终点) {
    const 跨度 = Math.hypot(终点.x - 起点.x, 终点.z - 起点.z);
    const 近处 = this.controllerManager.nearColliders((起点.x + 终点.x) * 0.5, (起点.z + 终点.z) * 0.5, 跨度 * 0.5 + 6);
    if (!近处.length) return 0;
    return 扇面遮挡比例(起点, 终点, (x, y, z) => 被碰撞体挡住(近处, x, y, z), {
      采样数: 遮挡参数默认.采样数,
      余量: 遮挡参数默认.余量,
      侧向偏移: [0, 遮挡参数默认.侧向, -遮挡参数默认.侧向]
    });
  }

  resetForTeleport() {
    this.鼠标?.清空指针?.();
    this.isDragging = false;
    this.resetOrbit();
    this.smoothedSpeed = 0;
    this.followEntity = null;
    this.followOffset.set(0, 0, 0);
    this.followLookOffset.set(0, 0, 0);
    this.followBaseY = 0;
    this.遮挡 = 0;
    this.瞄准进度 = 0;
    this.转向率 = 0;
    this.静止秒 = 0;
    this._上一朝向 = null;
    this.震动参数 = null;
    this.setCameraPreset('chase', true);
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
  }

  设置外部追随(目标) {
    this.外部追随 = 目标 && Number.isFinite(目标.x) && Number.isFinite(目标.y) && Number.isFinite(目标.z) ? 目标 : null;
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
    this._偏航参照 = 朝向;
    if (!Number.isFinite(this.相机偏航)) this.相机偏航 = 朝向;
    const 键位转向 = this.取键位转向();
    const 键位步长 = 视角键位偏航速率 * 安全dt;
    if (键位转向.左) 意图.键位视角累加(键位步长, 0);
    if (键位转向.右) 意图.键位视角累加(-键位步长, 0, true);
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

    if (this.刚性跟随可用(entity)) {
      let 偏移 = 归一化角(this.取视角偏航() - 朝向);
      if (!this.isDragging && this.userOrbitTimer <= 0 && Math.abs(entity.speed) > 0.5) {
        偏移 *= 1 - Math.exp(-dt * 2.2);
      }
      this.相机偏航 = 归一化角(朝向 + 偏移);
    } else if (this.静止回中可用()) {
      const 速率 = 回中参数默认.回中速率 * 回中权重(this.静止秒);
      this.orbitYawOffset = 回中逼近(this.orbitYawOffset, 回中参数默认.偏航目标, 安全dt, 速率);
      this.orbitPitchOffset = 回中逼近(this.orbitPitchOffset, 回中参数默认.俯仰目标, 安全dt, 速率);
    }

    this.smoothedSpeed += (Math.abs(entity.speed) - this.smoothedSpeed) * (1 - Math.exp(-dt * 3.0));
    const preset = this.getActivePreset();
    const 跟随预设 = this.activePresetId === 'chase' || this.activePresetId === 'action' || this.activePresetId === 'pov';
    const 速度视野 = this.activePresetId === 'chase' || this.activePresetId === 'action'
      ? 相机视野(preset.fov, this.smoothedSpeed) : preset.fov;
    const 目标视野 = 跟随预设 ? 瞄准视野(速度视野, this.瞄准进度) : 速度视野;
    if (Math.abs(this.camera.fov - 目标视野) > 0.02) {
      this.camera.fov = 目标视野;
      this.camera.updateProjectionMatrix();
    }

    const totalYaw = this.取视角偏航();

    switch (this.activePresetId) {
      case 'chase': {
        const 肩量 = 肩位横移量(this.肩位, 肩位幅度(this.瞄准进度));
        const 俯仰 = this.orbitPitchOffset;
        const 摆位 = (距离) => {
          const 高 = entity.chaseHeight * this.zoomMultiplier + Math.sin(俯仰) * 距离 * 0.85;
          const 横 = Math.cos(俯仰) * 距离;
          desiredPos.set(
            entity.position.x - Math.sin(totalYaw) * 横 + Math.cos(totalYaw) * 肩量,
            Math.max(0.65, entity.position.y + 高),
            entity.position.z - Math.cos(totalYaw) * 横 - Math.sin(totalYaw) * 肩量
          );
        };

        let dist = 相机距离(entity.chaseDistance, this.smoothedSpeed) * this.zoomMultiplier * 瞄准距离缩放(this.瞄准进度);
        摆位(dist);

        if (this.演出参数) {
          const 偏移 = 演出偏移(this.演出参数, this.时钟 - this.演出起始);
          if (偏移 === 0) this.演出参数 = null;
          else {
            dist = Math.max(1.6, dist + 偏移);
            摆位(dist);
          }
        }
        this._遮挡起点.set(entity.position.x, entity.position.y + entity.cameraTargetOffset.y + 0.35, entity.position.z);
        this.遮挡 = 遮挡逼近(this.遮挡, this.遮挡比例(this._遮挡起点, desiredPos), 安全dt);
        if (this.遮挡 > 0.01) {
          dist = 遮挡距离(dist, 遮挡最小距离, this.遮挡);
          摆位(dist);
        }

        const 视线俯角 = Math.sin(俯仰);
        const 视线水平 = Math.cos(俯仰) * 视角注视前瞻;
        desiredLook.set(
          entity.position.x + Math.sin(totalYaw) * 视线水平,
          entity.position.y + entity.cameraTargetOffset.y - 视线俯角 * 视角注视前瞻,
          entity.position.z + Math.cos(totalYaw) * 视线水平
        );
        break;
      }

      case 'action': {
        const sideOffset = entity.type === 'car' ? 2.65 : (entity.type === 'helicopter' ? 4.2 : entity.type === 'boat' ? 2.4 : 0.95);
        const backDist = entity.type === 'car' ? 3.6 : (entity.type === 'helicopter' ? 8.5 : entity.type === 'boat' ? 9.5 : 2.8);
        const lowY = entity.type === 'helicopter' ? entity.position.y + 1.2 : entity.position.y + (entity.type === 'boat' ? 1.4 : 0.92);
        const 俯仰 = this.orbitPitchOffset;
        const 水平 = Math.cos(俯仰) * backDist;

        desiredPos.set(
          entity.position.x - Math.sin(totalYaw) * 水平 + Math.cos(totalYaw) * sideOffset,
          Math.max(0.55, lowY + Math.sin(俯仰) * backDist),
          entity.position.z - Math.cos(totalYaw) * 水平 - Math.sin(totalYaw) * sideOffset
        );
        desiredLook.set(
          entity.position.x + Math.sin(totalYaw) * Math.cos(俯仰) * 视角注视前瞻,
          entity.position.y + 1.05 - Math.sin(俯仰) * 视角注视前瞻,
          entity.position.z + Math.cos(totalYaw) * Math.cos(俯仰) * 视角注视前瞻
        );
        break;
      }

      case 'pov': {
        let fwdOffset = 0.35;
        let eyeY = 1.68;
        if (entity.type === 'car') {
          fwdOffset = 0.55;
          eyeY = 1.52;
        } else if (entity.type === 'cyclist') {
          fwdOffset = 0.35;
          eyeY = 1.55;
        } else if (entity.type === 'helicopter') {
          fwdOffset = 1.65;
          eyeY = 1.65;
        }

        desiredPos.set(
          entity.position.x + Math.sin(entity.heading) * fwdOffset,
          entity.position.y + eyeY,
          entity.position.z + Math.cos(entity.heading) * fwdOffset
        );
        desiredLook.set(
          entity.position.x + Math.sin(totalYaw) * 40.0,
          entity.position.y + eyeY + Math.sin(-this.orbitPitchOffset) * 18.0 + 1.5,
          entity.position.z + Math.cos(totalYaw) * 40.0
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
        const pan = Math.sin(elapsed * 0.18) * 80.0;
        desiredPos.set(-58.0, 322.0, 660.0);
        desiredLook.set(420.0 + pan, 150.0, -200.0);
        break;
      }

      case 'beachPark': {
        const sway = Math.sin(elapsed * 0.25) * 1.5;
        const lawn = 布莱恩特公园草坪 || { minX: -260, maxX: -150, minZ: 40, maxZ: 120, top: 1.3 };
        const lz = (lawn.minZ + lawn.maxZ) * 0.5;
        desiredPos.set(lawn.minX + 18.0, lawn.top + 1.7, lz + sway);
        desiredLook.set(lawn.maxX + 260.0, 70.0, lz - 60.0);
        break;
      }

      case 'waterfront': {
        const drift = Math.sin(elapsed * 0.15) * 40.0;
        desiredPos.set(1640.0, 60.0, 60.0 + drift);
        desiredLook.set(150.0, 150.0, -150.0);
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
      this.initialized = true;
      this.followEntity = null; 
    } else if (this.activePresetId === 'chase' || this.activePresetId === 'action') {
      if (this.followEntity !== entity) {
        this.followEntity = entity;
        this.followBaseY = entity.position.y;
        this.followOffset.subVectors(this.currentPos, entity.position);
        this.followLookOffset.subVectors(this.currentLookAt, entity.position);
      }
      const k = 1 - Math.exp(-安全dt * 跟随速率(this.smoothedSpeed, this.转向率));
      this.followBaseY = 高度跟随(this.followBaseY, entity.position.y, 安全dt);
      this.followOffset.lerp(desiredPos.sub(entity.position), k);
      this.followLookOffset.lerp(desiredLook.sub(entity.position), k);
      this.currentPos.set(entity.position.x, this.followBaseY, entity.position.z).add(this.followOffset);
      this.currentLookAt.set(entity.position.x, this.followBaseY, entity.position.z).add(this.followLookOffset);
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
      const 峰 = 抖动强度(this.震动参数, this.时钟);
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

function 抖动强度(参数, 时钟) {
  const 过 = Math.max(0, 时钟 - 参数.起始);
  if (过 >= 参数.时长) return 0;
  const 剩余 = 1 - 过 / 参数.时长;
  return 参数.峰值 * 剩余 * 剩余 * 剩余;
}

export { 镜头预设, 摄像机系统 };
