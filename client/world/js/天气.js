import * as THREE from 'three/webgpu';
import { attribute, float, min } from 'three/tsl';
import { 注册每帧回调 } from './帧回调.js';
import { 刷新间隔毫秒, 建节拍闸 } from './分帧调度.js';
import {
  插值天气参数,
  过渡时长秒,
  取雨粒子数,
  取雨滴下落速度,
  取闪电强度,
  取预设时段,
  是夜间时段,
  取天气参数曝光倍率,
  取天气参数饱和倍率,
  天气参数表,
  天气类型序,
  创建随机数
} from '../../../shared/domain/天气.js';
import { 区域表 } from '../../../shared/domain/区域表.js';
import {
  区域天气引擎,
  解析区域天气快照,
  区域权重,
  区域天气参数,
  取季节日程,
  标准季节日程,
  水洼显示阈值,
  区域天气混合半径米
} from '../../../shared/domain/区域天气.js';

const 世界种子 = 91357;
const 雨滴生成半径米 = 30;
const 雨滴生成高度米 = 22;
const 雨滴几何尺寸 = [0.018, 0.66, 0.018];
const 雨滴池容量 = 6000;
const 闪光衰减 = 7.5;
const 闪光最小间隔秒 = 2.2;
const 闪光最大间隔秒 = 9.5;
const 闪电环境增益 = 1.9;
const 水洼池容量 = 48;
const 水洼布放半径米 = 42;
const 水洼重布半径米 = 6;
const 水洼重布间隔秒 = 1.6;
const 权威静默上限秒 = 2.5;
const 权重平滑秒 = 0.7;
const 水洼平滑秒 = 1.2;
const 飓风平滑秒 = 4;
const 雨量门限 = 0.03;
const 雨区边界混合米 = 6;
const 水洼边界混合米 = 12;
const 相机雨量采样米 = 24;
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

function 取季节参数(快照) {
  const 日程 = 取季节日程(快照?.季节日程);
  return 日程.季节表.find(项 => 项.季节 === 快照?.季节) ?? 日程.季节表[0];
}

class 天气系统 {
  constructor({ 场景, 光照, 云层 = null, 预设 = null } = {}) {
    this.场景 = 场景;
    this.光照 = 光照;
    this.云层 = 云层;
    this.画质预设 = 预设;
    this.后处理 = null;
    this.种子 = 世界种子;
    this.本地引擎 = new 区域天气引擎({ 种子: 世界种子, 游戏分钟: 初始游戏分钟() });
    this.权威 = null;
    this.权威源 = null;
    this.权威静默 = Number.POSITIVE_INFINITY;
    this.数据 = null;
    this.季节 = 标准季节日程.季节表[0];
    this.显示表 = new Map(区域表.map((区域, 序) => [区域.id, this.建显示记录(区域.id, 序)]));
    this.权重表 = [{ 区域id: 区域表[0].id, 权重: 1 }];
    this.参数 = { ...天气参数表.晴 };
    this.闪光计时 = 闪光最小间隔秒;
    this.闪光包络 = 0;
    this.主区域 = null;
    this.主区域天气 = null;
    this.相机雨量 = 0;
    this.雨游标 = 0;
    this.雨滴池 = [];
    this.雨矩阵 = new THREE.Matrix4();
    this.雨缩放 = new THREE.Vector3(1, 1, 1);
    this.雨朝向 = new THREE.Quaternion();
    this.雨位置 = new THREE.Vector3();
    this.活动雨滴 = 0;
    this.雨网格 = this.创建雨滴();
    this.水洼组 = new THREE.Group();
    this.水洼组.name = '水洼';
    this.水洼表 = [];
    this.水洼计时 = 0;
    this.水洼锚点 = { x: Number.NaN, z: Number.NaN };
    this.建水洼();
    this.场景.add(this.水洼组);
    this.随机 = 创建随机数(this.种子);
    this.天气节拍 = 建节拍闸(刷新间隔毫秒.天气);
    this.天气累计秒 = 0;
    this.取消回调 = 注册每帧回调((dt) => this.每帧(dt));
  }

  建显示记录(区域id, 序) {
    const 初始 = 天气参数表[序 % 2 === 0 ? '晴' : '少云'];
    return {
      区域id,
      天气: 序 % 2 === 0 ? '晴' : '少云',
      目标天气: 序 % 2 === 0 ? '晴' : '少云',
      参数: { ...初始 },
      起始参数: { ...初始 },
      目标参数: { ...初始 },
      过渡已过: 1,
      过渡时长: 1,
      水洼: 0,
      目标水洼: 0,
      飓风: 0,
      目标飓风: 0
    };
  }

  创建雨滴() {
    const 几何 = new THREE.BoxGeometry(雨滴几何尺寸[0], 雨滴几何尺寸[1], 雨滴几何尺寸[2]);
    const 材质 = new THREE.MeshBasicNodeMaterial({
      color: 0xb9cfe0,
      transparent: true,
      opacity: 0.5,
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

  建水洼() {
    const 几何 = new THREE.CircleGeometry(1, 14);
    几何.rotateX(-Math.PI / 2);
    this.水洼湿度 = new THREE.InstancedBufferAttribute(new Float32Array(水洼池容量), 1);
    this.水洼湿度.setUsage(THREE.DynamicDrawUsage);
    几何.setAttribute('水洼湿度', this.水洼湿度);
    const 材质 = new THREE.MeshStandardNodeMaterial({
      color: 0x1d2a33,
      roughness: 0.08,
      metalness: 0.35,
      transparent: true,
      opacity: 0,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2
    });
    const 湿度 = attribute('水洼湿度', 'float');
    材质.opacityNode = min(float(0.62), 湿度.mul(0.5).add(0.12));
    const 网格 = new THREE.InstancedMesh(几何, 材质, 水洼池容量);
    网格.name = '水洼';
    网格.count = 0;
    网格.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    网格.frustumCulled = false;
    this.水洼网格 = 网格;
    this.水洼矩阵 = new THREE.Matrix4();
    this.水洼四元 = new THREE.Quaternion();
    this.水洼位置 = new THREE.Vector3();
    this.水洼尺度 = new THREE.Vector3();
    this.水洼轴 = new THREE.Vector3(0, 1, 0);
    this.水洼可见数 = 0;
    this.水洼组.add(网格);
    for (let i = 0; i < 水洼池容量; i++) this.水洼表.push({ 水洼: 0, 可见: false, x: 0, y: -50, z: 0, 旋转: 0, 缩X: 0, 缩Z: 0 });
  }

  写水洼实例(序) {
    const 项 = this.水洼表[序];
    this.水洼四元.setFromAxisAngle(this.水洼轴, 项.旋转);
    this.水洼位置.set(项.x, 项.y, 项.z);
    this.水洼尺度.set(项.可见 ? 项.缩X : 0, 1, 项.可见 ? 项.缩Z : 0);
    this.水洼矩阵.compose(this.水洼位置, this.水洼四元, this.水洼尺度);
    this.水洼网格.setMatrixAt(序, this.水洼矩阵);
    this.水洼湿度.array[序] = 项.可见 ? 项.水洼 : 0;
  }

  重设雨滴(滴, 位置, 飓风强度) {
    const 随机 = this.随机;
    const 角度 = 随机() * Math.PI * 2;
    const 半径 = Math.sqrt(随机()) * 雨滴生成半径米;
    滴.x = 位置.x + Math.cos(角度) * 半径;
    滴.z = 位置.z + Math.sin(角度) * 半径;
    滴.y = 位置.y + 随机() * 雨滴生成高度米;
    滴.速度 = 8 + 随机() * 8;
    const 点雨 = this.点雨量(滴.x, 滴.z);
    const 门限 = 雨量门限 + 飓风强度 * 0.02;
    滴.活跃 = 点雨 >= 门限;
    return 滴.活跃;
  }

  点雨量(x, z, 半径 = 雨区边界混合米) {
    const 权重 = 区域权重(x, z, 半径);
    let 雨量 = 0;
    for (const 项 of 权重) {
      const 记录 = this.显示表.get(项.区域id);
      if (记录) 雨量 += 记录.参数.雨量 * 项.权重;
    }
    return 雨量;
  }

  显示参数(区域id) {
    const 记录 = this.显示表.get(区域id);
    return 记录 ? 记录.参数 : 天气参数表.晴;
  }

  更新雨滴(dt, 位置, 飓风强度) {
    const 相机雨量 = this.相机雨量;
    const 数量 = Math.min(雨滴池容量, 取雨粒子数(相机雨量, this.画质预设 ? this.画质预设.雨粒子上限 : 2600));
    const 风x = Math.cos((this.参数.风向度 * Math.PI) / 180) * this.参数.风速 * 0.35;
    const 风z = Math.sin((this.参数.风向度 * Math.PI) / 180) * this.参数.风速 * 0.35;
    const 下落 = 取雨滴下落速度(this.参数.雨量);
    const 矩阵 = this.雨矩阵;
    const 缩放 = this.雨缩放.set(1 + 飓风强度 * 0.6, 1 + 飓风强度 * 1.6, 1 + 飓风强度 * 0.6);
    const 四元数 = this.雨朝向;
    const 位置向量 = this.雨位置;
    let 活动 = 0;
    for (let i = 0; i < 雨滴池容量; i++) {
      const 滴 = this.雨滴池[i];
      if (!滴.活跃) continue;
      滴.y -= (下落 + 滴.速度 * 0.25) * dt;
      滴.x += 风x * dt;
      滴.z += 风z * dt;
      const 距x = 滴.x - 位置.x;
      const 距z = 滴.z - 位置.z;
      if (滴.y < -2 || 距x * 距x + 距z * 距z > 雨滴生成半径米 * 雨滴生成半径米 * 1.96) 滴.活跃 = false;
      else 活动 += 1;
    }
    if (数量 > 活动) {
      const 尝试上限 = Math.min(雨滴池容量, (数量 - 活动) * 6 + 32);
      let 尝试 = 0;
      while (活动 < 数量 && 尝试 < 尝试上限) {
        const 滴 = this.雨滴池[this.雨游标];
        this.雨游标 = (this.雨游标 + 1) % 雨滴池容量;
        尝试 += 1;
        if (滴.活跃) continue;
        if (this.重设雨滴(滴, 位置, 飓风强度)) 活动 += 1;
      }
    }
    let 写入 = 0;
    for (let i = 0; i < 雨滴池容量; i++) {
      const 滴 = this.雨滴池[i];
      if (!滴.活跃) continue;
      位置向量.set(滴.x, 滴.y, 滴.z);
      矩阵.compose(位置向量, 四元数, 缩放);
      this.雨网格.setMatrixAt(写入++, 矩阵);
    }
    this.雨网格.count = 写入;
    this.雨网格.instanceMatrix.needsUpdate = true;
    this.活动雨滴 = 写入;
  }

  更新水洼(dt, 位置) {
    this.水洼计时 -= dt;
    const 移动 = !Number.isFinite(this.水洼锚点.x) || Math.hypot(位置.x - this.水洼锚点.x, 位置.z - this.水洼锚点.z) > 水洼重布半径米;
    if (this.水洼计时 > 0 && !移动) {
      let 变 = false;
      for (let i = 0; i < this.水洼表.length; i++) {
        const 项 = this.水洼表[i];
        if (!项.可见) continue;
        this.水洼湿度.array[i] = 项.水洼;
        变 = true;
      }
      if (变) this.水洼湿度.needsUpdate = true;
      return;
    }
    this.水洼计时 = 水洼重布间隔秒;
    this.水洼锚点 = { x: 位置.x, z: 位置.z };
    const 地面Y = 取地面高度(位置);
    const 随机 = this.随机;
    let 可见数 = 0;
    for (let i = 0; i < this.水洼表.length; i++) {
      const 项 = this.水洼表[i];
      const 角度 = 随机() * Math.PI * 2;
      const 半径 = Math.sqrt(随机()) * 水洼布放半径米;
      const x = 位置.x + Math.cos(角度) * 半径;
      const z = 位置.z + Math.sin(角度) * 半径;
      项.水洼 = this.点水洼(x, z);
      项.可见 = 项.水洼 >= 水洼显示阈值;
      if (项.可见) {
        可见数 += 1;
        项.x = x;
        项.z = z;
        项.y = 地面Y + 0.012 + 随机() * 0.004;
        项.旋转 = 随机() * Math.PI;
        项.缩X = 0.8 + 随机() * 2.6;
        项.缩Z = 0.5 + 随机() * 1.7;
      }
      this.写水洼实例(i);
    }
    this.水洼可见数 = 可见数;
    this.水洼网格.count = this.水洼表.length;
    this.水洼网格.instanceMatrix.needsUpdate = true;
    this.水洼湿度.needsUpdate = true;
    this.水洼网格.visible = 可见数 > 0;
  }

  点水洼(x, z) {
    const 权重 = 区域权重(x, z, 水洼边界混合米);
    let 水洼 = 0;
    for (const 项 of 权重) {
      const 记录 = this.显示表.get(项.区域id);
      水洼 += (记录 ? 记录.水洼 : 0) * 项.权重;
    }
    return 水洼;
  }

  每帧(dt) {
    const 步长 = Math.max(0, Math.min(0.5, Number(dt) || 0));
    if (步长 <= 0) return;
    this.天气累计秒 += 步长;
    if (!this.天气节拍.就绪()) return;
    const 节拍步长 = Math.min(0.5, this.天气累计秒);
    this.天气累计秒 = 0;
    return this.推进天气(节拍步长);
  }

  推进天气(步长) {
    this.读取权威(步长);
    const 位置 = this.取位置();
    this.更新区域目标();
    this.推进显示(步长);
    this.更新权重(步长, 位置);
    this.参数 = this.混合显示();
    const 时段名 = 取预设时段(this.光照?.activePresetId ?? 'golden');
    this.相机雨量 = this.取相机雨量(位置);
    this.更新闪光(步长, 时段名);
    const 飓风强度 = this.取相机飓风();
    if (this.光照?.应用天气参数) this.光照.应用天气参数(this.参数, 时段名);
    if (this.云层?.每帧 && 位置) this.云层.每帧(步长, 位置, this.参数);
    if (位置) {
      this.更新雨滴(步长, 位置, 飓风强度);
      this.更新水洼(步长, 位置);
    }
    const 后处理 = this.后处理 ?? 后处理登记表.values().next().value ?? null;
    if (后处理?.设置天气调整) {
      后处理.设置天气调整({
        曝光倍率: 取天气参数曝光倍率(this.参数),
        饱和度倍率: 取天气参数饱和倍率(this.参数)
      });
    }
    this.通报(位置, 飓风强度);
  }

  读取权威(dt) {
    const 源 = globalThis.__leonidaWorld?.快照?.room?.区域天气;
    if (源 && 源 !== this.权威源) {
      const 解析 = 解析区域天气快照(源);
      if (解析) {
        this.权威 = 解析;
        this.权威源 = 源;
        this.权威静默 = 0;
      }
    }
    this.权威静默 += dt;
    if (this.权威) {
      this.数据 = this.权威;
    } else {
      this.本地引擎.推进(dt);
      this.数据 = this.本地引擎.快照();
    }
    this.季节 = 取季节参数(this.数据);
  }

  更新区域目标() {
    const 数据 = this.数据;
    if (!数据) return;
    const 季节 = this.季节;
    for (const 状态 of 数据.区域表) {
      const 记录 = this.显示表.get(状态.区域id);
      if (!记录) continue;
      const 目标参数 = 区域天气参数({ ...状态, 飓风: 状态.飓风 }, 季节);
      if (状态.天气 !== 记录.目标天气 || (状态.飓风 && 记录.目标飓风 < 0.3) || (!状态.飓风 && 记录.目标飓风 > 0.3)) {
        记录.起始参数 = { ...记录.参数 };
        记录.过渡已过 = 0;
        记录.过渡时长 = Math.max(0.5, 过渡时长秒(记录.天气, 状态.天气));
        记录.天气 = 状态.天气;
        记录.目标天气 = 状态.天气;
      }
      记录.目标参数 = 目标参数;
      记录.目标水洼 = 状态.水洼;
      记录.目标飓风 = 状态.飓风 ? Math.max(0.3, 数据.飓风.强度) : 0;
    }
  }

  推进显示(dt) {
    for (const 记录 of this.显示表.values()) {
      记录.过渡已过 = Math.min(记录.过渡时长, 记录.过渡已过 + dt);
      记录.参数 = 插值天气参数(记录.起始参数, 记录.目标参数, 缓动(记录.过渡已过 / 记录.过渡时长));
      记录.水洼 += (记录.目标水洼 - 记录.水洼) * Math.min(1, dt / 水洼平滑秒);
      记录.飓风 += (记录.目标飓风 - 记录.飓风) * Math.min(1, dt / 飓风平滑秒);
    }
  }

  更新权重(dt, 位置) {
    const 原始 = 区域权重(位置 ? 位置.x : 0, 位置 ? 位置.z : 0, 区域天气混合半径米);
    const 表 = new Map(this.权重表.map(项 => [项.区域id, 项.权重]));
    const 目标 = new Map(原始.map(项 => [项.区域id, 项.权重]));
    const 混合 = Math.min(1, dt / 权重平滑秒);
    const 结果 = [];
    for (const 区域 of 区域表) {
      const 当前 = 表.get(区域.id) ?? 0;
      const 去 = 目标.get(区域.id) ?? 0;
      const 值 = 当前 + (去 - 当前) * 混合;
      if (值 > 0.001) 结果.push({ 区域id: 区域.id, 权重: 值 });
    }
    const 总和 = 结果.reduce((累加, 项) => 累加 + 项.权重, 0);
    this.权重表 = 总和 > 0 ? 结果.map(项 => ({ 区域id: 项.区域id, 权重: 项.权重 / 总和 })) : [{ 区域id: 区域表[0].id, 权重: 1 }];
  }

  混合显示() {
    const 权重表 = this.权重表;
    if (权重表.length === 0) return { ...天气参数表.晴 };
    let 累加 = { ...this.显示参数(权重表[0].区域id) };
    let 已计 = 权重表[0].权重;
    for (let i = 1; i < 权重表.length; i++) {
      const 项 = 权重表[i];
      const 合 = 已计 + 项.权重;
      累加 = 插值天气参数(累加, this.显示参数(项.区域id), 项.权重 / Math.max(1e-6, 合));
      已计 = 合;
    }
    return 累加;
  }

  取相机雨量(位置) {
    if (!位置) return 0;
    let 最大 = this.点雨量(位置.x, 位置.z, 相机雨量采样米);
    for (const [dx, dz] of [[24, 0], [-24, 0], [0, 24], [0, -24], [17, 17], [-17, 17], [17, -17], [-17, -17]]) {
      const 值 = this.点雨量(位置.x + dx, 位置.z + dz, 相机雨量采样米);
      if (值 > 最大) 最大 = 值;
    }
    return 最大;
  }

  取相机飓风() {
    let 最大 = 0;
    for (const 项 of this.权重表) {
      const 记录 = this.显示表.get(项.区域id);
      if (记录 && 记录.飓风 * 项.权重 > 最大) 最大 = 记录.飓风 * 项.权重;
    }
    return 最大;
  }

  主导区域(位置) {
    if (!位置) return null;
    const 权重 = 区域权重(位置.x, 位置.z, 60);
    const 排序 = [...权重].sort((甲, 乙) => 乙.权重 - 甲.权重);
    return 排序[0]?.区域id ?? null;
  }

  通报(位置, 飓风强度) {
    const 区域 = this.主导区域(位置);
    const 记录 = 区域 ? this.显示表.get(区域) : null;
    const 天气 = 记录 ? 记录.天气 : '晴';
    if (区域 !== this.主区域 || 天气 !== this.主区域天气) {
      this.主区域 = 区域;
      this.主区域天气 = 天气;
      this.派发('变更', { 区域, 新天气: 天气, 当前天气: 天气, 参数: this.参数, 飓风: 飓风强度 > 0.3 });
    }
    if (typeof globalThis !== 'undefined' && globalThis.__game) {
      globalThis.__game.区域天气 = {
        权威: this.权威静默 <= 权威静默上限秒 && Boolean(this.权威),
        相机区域: 区域,
        权重: this.权重表.map(项 => ({ 区域id: 项.区域id, 权重: Number(项.权重.toFixed(3)) })),
        区域: [...this.显示表.values()].map(项 => ({
          区域id: 项.区域id,
          天气: 项.天气,
          雨量: Number(项.参数.雨量.toFixed(3)),
          风速: Number(项.参数.风速.toFixed(2)),
          水洼: Number(项.水洼.toFixed(3)),
          飓风: Number(项.飓风.toFixed(3))
        })),
        季节: { 季节: this.季节.季节, 日照小时: this.季节.日照小时, 植被色: [...this.季节.植被色], 降水倍率: this.季节.降水倍率 },
        飓风: { 活跃: Boolean(this.数据?.飓风?.活跃), 强度: Number((this.数据?.飓风?.强度 ?? 0).toFixed(3)), 区域: this.数据?.飓风?.区域 ?? null },
        相机雨量: Number(this.相机雨量.toFixed(3)),
        云量: Number(this.参数.云量.toFixed(3)),
        光照压暗: Number(this.参数.光照压暗.toFixed(3)),
        能见度米: Math.round(this.参数.能见度米),
        玩家雨滴: this.活动雨滴,
        水洼网格: this.取水洼数()
      };
    }
  }

  派发(阶段, 细节) {
    if (typeof window === 'undefined' || typeof window.dispatchEvent !== 'function') return;
    const 事件 = new CustomEvent(事件名, { detail: { 阶段, ...细节 } });
    window.dispatchEvent(事件);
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

  应用权威快照(快照) {
    const 解析 = 解析区域天气快照(快照);
    if (!解析) return false;
    this.权威 = 解析;
    this.权威源 = 快照;
    this.权威静默 = 0;
    return true;
  }

  设定区域天气(区域id, 天气) {
    if (!天气类型序.includes(天气)) return false;
    return this.本地引擎.设定区域天气(区域id, 天气);
  }

  取当前天气() {
    return this.主区域天气 ?? '晴';
  }

  取显示天气() {
    return this.主区域天气 ?? '晴';
  }

  取参数() {
    return this.参数;
  }

  取雨滴活动数() {
    return this.活动雨滴;
  }

  取季节() {
    return this.季节;
  }

  取水洼数() {
    return this.水洼可见数 ?? 0;
  }

  释放() {
    if (typeof this.取消回调 === 'function') this.取消回调();
    if (this.雨网格) {
      this.场景.remove(this.雨网格);
      this.雨网格.geometry.dispose();
      this.雨网格.material.dispose();
    }
    this.场景.remove(this.水洼组);
    if (this.水洼网格) {
      this.水洼组.remove(this.水洼网格);
      this.水洼网格.geometry?.dispose?.();
      this.水洼网格.material?.dispose?.();
      this.水洼网格.dispose?.();
      this.水洼网格 = null;
    }
    this.水洼表 = [];
  }
}

function 初始游戏分钟() {
  const 值 = Number(globalThis.__leonidaGameMinute);
  return Number.isFinite(值) ? 值 : 0;
}

function 取地面高度(位置) {
  const 实体 = globalThis.__game?.controllerManager?.getActiveEntity?.();
  const y = 实体?.position?.y;
  if (Number.isFinite(y)) return y;
  return Number.isFinite(位置?.y) ? 位置.y - 1.6 : 0;
}

export { 天气系统, 事件名, 缓动, 天气参数表, 天气类型序 };
