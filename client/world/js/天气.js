import * as THREE from 'three/webgpu';
import { 注册每帧回调 } from './帧回调.js';
import {
  取天气参数,
  插值天气参数,
  选择下一天气,
  取保持秒数,
  过渡时长秒,
  创建随机数,
  取雨粒子数,
  取雨滴下落速度,
  取闪电强度,
  天气类型序,
  取预设时段,
  是夜间时段,
  天气参数表,
  取天气参数曝光倍率,
  取天气参数饱和倍率
} from '../../../shared/domain/天气.js';

const 世界种子 = 91357;
const 雨滴生成半径米 = 30;
const 雨滴生成高度米 = 22;
const 雨滴几何尺寸 = [0.014, 0.62, 0.014];
const 雨滴池容量 = 6000;
const 闪光衰减 = 7.5;
const 闪光最小间隔秒 = 2.2;
const 闪光最大间隔秒 = 9.5;
const 闪电环境增益 = 1.9;
const 事件名 = '天气:变更';
export const 后处理登记表 = new Set();

export function 登记后处理(处理器) {
  if (处理器 && typeof 处理器.设置天气调整 === 'function') 后处理登记表.add(处理器);
  return 处理器;
}

function 缓动(t) {
  const 夹 = Math.max(0, Math.min(1, t));
  return 夹 * 夹 * (3 - 2 * 夹);
}

class 天气系统 {
  constructor({ 场景, 光照, 云层 = null, 预设 = null } = {}) {
    this.场景 = 场景;
    this.光照 = 光照;
    this.云层 = 云层;
    this.当前天气 = '晴';
    this.显示天气 = '晴';
    this.过渡 = null;
    this.过渡序号 = 0;
    this.种子 = 世界种子;
    this.保持倒计时 = 取保持秒数('晴', this.种子);
    this.随机 = 创建随机数(this.种子);
    this.闪光计时 = 闪光最小间隔秒;
    this.闪光包络 = 0;
    this.参数 = 取天气参数('晴');
    this.画质预设 = 预设;
    this.后处理 = null;
    this.雨滴池 = [];
    this.雨矩阵 = new THREE.Matrix4();
    this.雨缩放 = new THREE.Vector3(1, 1, 1);
    this.雨朝向 = new THREE.Quaternion();
    this.雨位置 = new THREE.Vector3();
    this.活动雨滴 = 0;
    this.雨网格 = this.创建雨滴();
    this.取消回调 = 注册每帧回调((dt) => this.每帧(dt));
  }

  创建雨滴() {
    const 几何 = new THREE.BoxGeometry(雨滴几何尺寸[0], 雨滴几何尺寸[1], 雨滴几何尺寸[2]);
    const 材质 = new THREE.MeshBasicNodeMaterial({
      color: 0xb9cfe0,
      transparent: true,
      opacity: 0.42,
      depthWrite: false,
      fog: true
    });
    const 网格 = new THREE.InstancedMesh(几何, 材质, 雨滴池容量);
    网格.frustumCulled = false;
    网格.count = 0;
    网格.name = '雨滴粒子';
    for (let i = 0; i < 雨滴池容量; i++) this.雨滴池.push({ x: 0, y: -50, z: 0, 速度: 0, 活跃: false });
    this.场景.add(网格);
    return 网格;
  }

  重设雨滴(滴, 位置) {
    const 随机 = this.随机;
    滴.x = 位置.x + (随机() * 2 - 1) * 雨滴生成半径米;
    滴.z = 位置.z + (随机() * 2 - 1) * 雨滴生成半径米;
    滴.y = 位置.y + 随机() * 雨滴生成高度米;
    滴.速度 = 8 + 随机() * 8;
    滴.活跃 = true;
  }

  更新雨滴(dt, 位置, 参数) {
    const 数量 = Math.min(雨滴池容量, 取雨粒子数(参数.雨量, this.画质预设 ? this.画质预设.雨粒子上限 : 2600));
    const 风x = Math.cos((参数.风向度 * Math.PI) / 180) * 参数.风速 * 0.35;
    const 风z = Math.sin((参数.风向度 * Math.PI) / 180) * 参数.风速 * 0.35;
    const 下落 = 取雨滴下落速度(参数.雨量);
    const 矩阵 = this.雨矩阵;
    const 缩放 = this.雨缩放;
    const 四元数 = this.雨朝向;
    const 位置向量 = this.雨位置;
    const 活动 = [];
    for (let i = 0; i < 雨滴池容量; i++) {
      const 滴 = this.雨滴池[i];
      if (!滴.活跃) continue;
      滴.y -= (下落 + 滴.速度 * 0.25) * dt;
      滴.x += 风x * dt;
      滴.z += 风z * dt;
      const 距x = 滴.x - 位置.x;
      const 距z = 滴.z - 位置.z;
      if (滴.y < -2 || 距x * 距x + 距z * 距z > 雨滴生成半径米 * 雨滴生成半径米 * 1.96) 滴.活跃 = false;
    }
    for (let i = 0; i < 雨滴池容量 && 活动.length < 数量; i++) {
      const 滴 = this.雨滴池[i];
      if (!滴.活跃) this.重设雨滴(滴, 位置);
      活动.push(滴);
    }
    for (let i = 0; i < 活动.length; i++) {
      const 滴 = 活动[i];
      位置向量.set(滴.x, 滴.y, 滴.z);
      矩阵.compose(位置向量, 四元数, 缩放);
      this.雨网格.setMatrixAt(i, 矩阵);
    }
    this.雨网格.count = 活动.length;
    this.雨网格.instanceMatrix.needsUpdate = true;
    this.活动雨滴 = 活动.length;
  }

  开始过渡(目标, 时长 = null) {
    if (目标 === this.显示天气) return false;
    const 起始参数 = this.取当前参数();
    const 时长秒 = 时长 ?? 过渡时长秒(this.显示天气, 目标);
    this.过渡 = {
      从: this.显示天气,
      到: 目标,
      目标: 目标,
      起始参数,
      目标参数: 取天气参数(目标),
      时长: Math.max(0.1, 时长秒),
      已过: 0
    };
    this.显示天气 = 目标;
    this.过渡序号++;
    this.派发('开始', { 原天气: this.过渡.从, 新天气: 目标, 时长秒: 时长秒, 参数: this.过渡.目标参数 });
    return true;
  }

  派发(阶段, 细节) {
    if (typeof window === 'undefined' || typeof window.dispatchEvent !== 'function') return;
    const 事件 = new CustomEvent(事件名, { detail: { 阶段, ...细节 } });
    window.dispatchEvent(事件);
  }

  取当前参数() {
    const 基础 = 取天气参数(this.当前天气);
    if (!this.过渡) return this.参数 ?? 基础;
    return this.参数;
  }

  每帧(dt) {
    const 步长 = Math.max(0, Math.min(0.5, Number(dt) || 0));
    if (步长 <= 0) return;
    this.推进状态机(步长);
    this.参数 = this.混合参数();
    const 位置 = this.取位置();
    const 时段名 = 取预设时段(this.光照?.activePresetId ?? 'golden');
    this.更新闪光(步长, 时段名);
    if (this.光照?.应用天气参数) this.光照.应用天气参数(this.参数, 时段名);
    if (this.云层?.每帧 && 位置) this.云层.每帧(步长, 位置, this.参数);
    if (位置) this.更新雨滴(步长, 位置, this.参数);
    const 后处理 = this.后处理 ?? 后处理登记表.values().next().value ?? null;
    if (后处理?.设置天气调整) {
      后处理.设置天气调整({
        曝光倍率: 取天气参数曝光倍率(this.参数),
        饱和度倍率: 取天气参数饱和倍率(this.参数)
      });
    }
  }

  推进状态机(dt) {
    if (this.过渡) {
      this.过渡.已过 += dt;
      if (this.过渡.已过 >= this.过渡.时长) {
        this.当前天气 = this.过渡.到;
        this.参数 = this.过渡.目标参数;
        const 结束 = this.过渡;
        this.过渡 = null;
        this.保持倒计时 = 取保持秒数(this.当前天气, this.种子 + this.过渡序号 * 7919);
        this.派发('完成', { 原天气: 结束.从, 新天气: 结束.到, 时长秒: 结束.时长, 参数: 结束.目标参数 });
      }
      return;
    }
    this.保持倒计时 -= dt;
    if (this.保持倒计时 > 0) return;
    const 时段名 = 取预设时段(this.光照?.activePresetId ?? 'golden');
    const 目标 = 选择下一天气(this.当前天气, this.种子 + this.过渡序号 * 7919, 时段名);
    this.开始过渡(目标);
  }

  混合参数() {
    if (!this.过渡) return 取天气参数(this.当前天气);
    const t = 缓动(this.过渡.已过 / this.过渡.时长);
    return 插值天气参数(this.过渡.起始参数, this.过渡.目标参数, t);
  }

  更新闪光(dt, 时段名) {
    const 夜间 = 是夜间时段(时段名) ? 1 : 0.35;
    this.闪光包络 = Math.max(0, this.闪光包络 * Math.exp(-闪光衰减 * dt));
    this.闪光计时 -= dt;
    if (this.参数.闪电频率 > 0 && this.闪光计时 <= 0) {
      this.闪光包络 = Math.max(this.闪光包络, 0.65 + this.随机() * 0.35);
      const 间隔 = 闪光最小间隔秒 + this.随机() * (闪光最大间隔秒 - 闪光最小间隔秒);
      this.闪光计时 = 间隔 / Math.max(0.2, this.参数.闪电频率);
    }
    const 强度 = 取闪电强度(this.参数.闪电强度, this.闪光包络) * 夜间;
    if (this.光照?.设置闪光增益) this.光照.设置闪光增益(强度 * 闪电环境增益);
  }

  取位置() {
    const 游戏 = globalThis.__game;
    const 相机系统 = 游戏?.相机系统;
    const 相机 = 相机系统?.currentPos ?? 相机系统?.camera?.position;
    if (相机 && Number.isFinite(相机.x)) return 相机;
    const 实体 = 游戏?.控制器管理?.getActiveEntity?.();
    if (实体?.position && Number.isFinite(实体.position.x)) return 实体.position;
    return null;
  }

  设置画质(预设) {
    this.画质预设 = 预设;
    if (this.云层?.设置画质) this.云层.设置画质(预设);
  }

  接线后处理(后处理) {
    this.后处理 = 后处理 ?? null;
  }

  取当前天气() {
    return this.当前天气;
  }

  取显示天气() {
    return this.显示天气;
  }

  取参数() {
    return this.参数;
  }

  取雨滴活动数() {
    return this.活动雨滴;
  }

  释放() {
    if (typeof this.取消回调 === 'function') this.取消回调();
    if (this.雨网格) {
      this.场景.remove(this.雨网格);
      this.雨网格.geometry.dispose();
      this.雨网格.material.dispose();
    }
  }
}

export { 天气系统, 事件名, 缓动, 天气参数表, 天气类型序 };
