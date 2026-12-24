import * as THREE from 'three/webgpu';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { 日志实例 } from '../../../shared/domain/日志.js';
import { 取文本 } from '../../locales/index.js';
import { 世界交互按键 } from './按键配置.js';
import { 当前按键占位符 } from '../../input/绑定.js';
import {
  室内场所表,
  室内场所序列,
  在门口,
  世界位置转局部,
  局部位置转世界,
  房间门宽,
  房间门高,
  场所陈设,
  场所阻挡,
  门口判定距离
} from '../../../shared/domain/室内场所.js';
import { 陈设交互点 } from '../../../shared/domain/室内交互.js';
import { 服装存储键, 规范化服装存档, 默认服装存档 } from '../../../shared/domain/服装领域.js';
import { 构件收集器, 创建招牌图集 } from './室内陈设.js';
import { 创建室内, 一体地面高度 } from './室内场景.js';
import {
  可步入场所序列,
  一体加载半径,
  一体卸载半径,
  在一体内,
  解算一体移动,
  室内相机档,
  墨镜位姿
} from '../../../shared/domain/可步入楼栋.js';

const 阻碍界面 = ['phone-system', 'fullmap-modal', 'pause-panel', 'settings-panel', 'tutorial-panel', 'social-panel'];
const 提示来源 = '室内';
const 提示优先级 = 35;
const 刷新间隔 = 0.16;
const 巡检间隔 = 0.1;
const 交互点判定距离 = 2.2;
const 灯池容量 = 4;
const 室内环境强度 = 2.4;
const 墨镜配饰 = '配饰.墨镜';
const 墨镜过渡秒 = 0.42;
const 室内对齐容差 = 2.2;

const 夜店类布局 = new Set(['夜店后台', '夜店舞池', '码头酒吧', '赌场大厅', '赌场VIP']);

function 室内环境音类(规格) {
  if (夜店类布局.has(规格.布局)) return '酒吧';
  if (规格.布局 === '拳馆' || 规格.布局 === '健身房' || 规格.布局 === '靶道') return '拳馆';
  if (规格.布局 === '温室') return '温室';
  return '室内';
}

function 界面可交互() {
  if (!document.body || document.body.classList.contains('game-paused')) return false;
  for (const 编号 of ['entry-screen', 'auth-screen']) {
    const 节点 = document.getElementById(编号);
    if (节点 && !节点.classList.contains('hidden')) return false;
  }
  for (const 编号 of 阻碍界面) {
    const 节点 = document.getElementById(编号);
    if (节点 && !节点.classList.contains('hidden')) return false;
  }
  return true;
}

function 读出配饰() {
  try {
    const 原文 = localStorage.getItem(服装存储键);
    const 档 = 原文 ? 规范化服装存档(JSON.parse(原文)) : 默认服装存档();
    return 档?.当前?.配饰 ?? 默认服装存档().当前.配饰;
  } catch {
    return 默认服装存档().当前.配饰;
  }
}

function 找头骨(根) {
  if (!根) return null;
  let 命中 = null;
  根.traverse((节点) => {
    if (命中 || !节点.isBone) return;
    if (/^head$/i.test(节点.name) || /mixamorig.?head$/i.test(节点.name)) 命中 = 节点;
  });
  return 命中;
}

function 建墨镜() {
  const 组 = new THREE.Group();
  组.name = '墨镜';
  const 镜片材质 = new THREE.MeshStandardMaterial({ color: 0x0b0f14, roughness: 0.18, metalness: 0.35 });
  const 框材质 = new THREE.MeshStandardMaterial({ color: 0x1d2026, roughness: 0.5, metalness: 0.6 });
  for (const 侧 of [-1, 1]) {
    const 镜片 = new THREE.Mesh(new THREE.BoxGeometry(0.052, 0.026, 0.004), 镜片材质);
    镜片.position.set(侧 * 0.028, 0, 0);
    组.add(镜片);
  }
  const 桥 = new THREE.Mesh(new THREE.BoxGeometry(0.014, 0.005, 0.004), 框材质);
  桥.position.set(0, 0.004, 0);
  组.add(桥);
  for (const 侧 of [-1, 1]) {
    const 腿 = new THREE.Mesh(new THREE.BoxGeometry(0.0035, 0.0035, 0.062), 框材质);
    腿.position.set(侧 * 0.054, 0.004, -0.031);
    组.add(腿);
  }
  组.traverse((节点) => { if (节点.isMesh) { 节点.castShadow = false; 节点.receiveShadow = false; } });
  return 组;
}

export class 室内入口 {
  constructor({ 场景, 控制器, 相机 }) {
    this.场景 = 场景;
    this.控制器 = 控制器;
    this.相机 = 相机;
    this.当前室内 = null;
    this.刷新计时 = 0;
    this.巡检计时 = 0;
    this.已销毁 = false;
    this.提示动作 = null;
    this.上次提示文本 = '';
    this.最近目标 = null;
    this.一体建筑 = new Map();
    this.一体空间 = new Map();
    this.交互缓存 = new Map();
    this.坐姿 = null;
    this.墨镜 = null;
    this.墨镜进度 = 0;
    this.墨镜目标 = 0;
    this.墨镜根 = null;
    this.相机档 = null;
    this.相机档原 = null;
    this.本机配饰 = 读出配饰();
    for (const 体 of this.控制器?.colliders ?? []) {
      if (typeof 体?.可步入 === 'string') this.一体建筑.set(体.可步入, 体);
    }
    this.门组 = this.创建门面(场景);
    this.灯池 = this.建立灯池(场景);
    this.触屏处理 = (event) => this.处理触屏(event);
    this.卸载处理 = () => this.销毁();
    window.addEventListener('leonida:world-action', this.触屏处理);
    window.addEventListener('pagehide', this.卸载处理, { once: true });
  }

  创建门面(场景) {
    const 组 = new THREE.Group();
    组.name = '室内入口门面';
    const 收集器 = new 构件收集器();
    const 文案表 = 室内场所序列.map((编号) => 取文本(室内场所表[编号].名称键));
    const 招牌图集 = 创建招牌图集(文案表, { 底色: '#161a20', 字色: '#ffe6a8' });
    const 招牌几何们 = [];
    const 变换 = new THREE.Matrix4();
    const 朝向 = new THREE.Quaternion();
    const 单位 = new THREE.Vector3(1, 1, 1);
    const 轴 = new THREE.Vector3(0, 1, 0);
    const 中心 = new THREE.Vector3();
    for (const 编号 of 室内场所序列) {
      const 场所 = 室内场所表[编号];
      const 角 = 场所.门.朝向;
      const 余 = Math.cos(角);
      const 正 = Math.sin(角);
      const 局部转世界 = (lx, lz) => ({ x: 场所.门.x + lx * 余 + lz * 正, z: 场所.门.z - lx * 正 + lz * 余 });
      this.加盒(收集器, '金属', 0.16, 房间门高 + 0.2, 0.34, 局部转世界(-房间门宽 / 2 - 0.08, 0.1), 房间门高 / 2 + 0.1, 角);
      this.加盒(收集器, '金属', 0.16, 房间门高 + 0.2, 0.34, 局部转世界(房间门宽 / 2 + 0.08, 0.1), 房间门高 / 2 + 0.1, 角);
      this.加盒(收集器, '金属', 房间门宽 + 0.32, 0.24, 0.34, 局部转世界(0, 0.1), 房间门高 + 0.22, 角);
      this.加盒(收集器, '暖光', 0.24, 0.1, 0.42, 局部转世界(-房间门宽 / 2 - 0.08, 0.1), 房间门高 + 0.4, 角);
      this.加盒(收集器, '暖光', 0.24, 0.1, 0.42, 局部转世界(房间门宽 / 2 + 0.08, 0.1), 房间门高 + 0.4, 角);
      const 招牌位置 = 局部转世界(0, 0.12);
      变换.compose(中心.set(招牌位置.x, 房间门高 + 0.62, 招牌位置.z), 朝向.setFromAxisAngle(轴, 角), 单位);
      const 几何 = 招牌图集.取几何(取文本(场所.名称键), 2.6, 0.68);
      几何.applyMatrix4(变换);
      招牌几何们.push(几何);
    }
    const 合并招牌 = mergeGeometries(招牌几何们, false);
    for (const 几何 of 招牌几何们) 几何.dispose();
    if (合并招牌) {
      合并招牌.computeBoundingSphere();
      const 招牌网格 = new THREE.Mesh(合并招牌, 招牌图集.材质);
      招牌网格.name = '室内招牌';
      招牌网格.castShadow = false;
      招牌网格.receiveShadow = false;
      组.add(招牌网格);
      this.门牌 = [招牌网格];
    } else {
      this.门牌 = [];
    }
    const 材质表 = {
      金属: new THREE.MeshStandardMaterial({ color: 0x8f979f, roughness: 0.42, metalness: 0.72 }),
      暖光: new THREE.MeshStandardMaterial({ color: 0xffe3b0, emissive: 0xffbf6a, emissiveIntensity: 1.5, roughness: 0.6 }),
      招牌: 招牌图集.材质
    };
    this.门材质 = 材质表;
    const { 组: 构件组 } = 收集器.完成(材质表);
    组.add(构件组);
    组.updateMatrixWorld(true);
    场景.add(组);
    this.招牌图集 = 招牌图集;
    return { 组, 材质表, 招牌图集 };
  }

  加盒(收集器, 材质, 宽, 高, 深, 位置, y, 旋转) {
    收集器.盒(材质, 宽, 高, 深, 位置.x, y, 位置.z, 旋转);
  }

  世界客户端() {
    return globalThis.__leonidaWorld ?? null;
  }

  在室内() {
    return Boolean(this.当前室内);
  }

  取位置() {
    const 实体 = this.控制器?.getActiveEntity?.();
    const 位置 = 实体?.position;
    if (!位置 || !Number.isFinite(位置.x) || !Number.isFinite(位置.z)) return null;
    return { x: Number(位置.x), y: Number(位置.y) || 0, z: Number(位置.z) };
  }

  处理触屏(event) {
    const 来源 = event.detail?.来源;
    if (来源 !== 提示来源 || !this.提示动作) return;
    this.提示动作();
  }

  建立灯池(场景) {
    const 池 = [];
    for (let i = 0; i < 灯池容量; i++) {
      const 灯 = new THREE.PointLight(0xfff2d6, 0, 14, 2);
      灯.castShadow = false;
      灯.position.set(0, -1000, 0);
      灯.matrixAutoUpdate = false;
      灯.updateMatrix();
      场景.add(灯);
      池.push(灯);
    }
    return 池;
  }

  点亮灯(规格, 室内) {
    const 光源 = 室内.光源 ?? [];
    this.灯基强度 = [];
    this.预算 = 室内.预算 ?? null;
    this.呼吸秒 = 0;
    for (let i = 0; i < this.灯池.length; i++) {
      const 灯 = this.灯池[i];
      const 源 = 光源[i];
      if (!源) {
        this.灯基强度.push(0);
        灯.intensity = 0;
        灯.position.set(0, -1000, 0);
        灯.updateMatrix();
        continue;
      }
      const 世界 = 局部位置转世界(规格, 源.x, 源.z);
      灯.position.set(世界.x, 室内.地面Y + 源.y, 世界.z);
      灯.color.setHex(源.色);
      灯.distance = 源.距离;
      this.灯基强度.push(源.强度);
      灯.intensity = 源.强度;
      灯.updateMatrix();
    }
  }

  呼吸灯(dt) {
    const 预算 = this.预算;
    if (!预算 || !(预算.呼吸幅度 > 0) || !this.灯基强度) return;
    this.呼吸秒 = (this.呼吸秒 ?? 0) + Math.max(0, Math.min(0.2, dt));
    const 周期 = Math.max(1, 预算.呼吸周期秒);
    const 系数 = 1 + 预算.呼吸幅度 * Math.sin((this.呼吸秒 / 周期) * Math.PI * 2);
    for (let i = 0; i < this.灯池.length; i++) {
      const 基 = this.灯基强度[i] ?? 0;
      if (基 <= 0) continue;
      this.灯池[i].intensity = 基 * 系数;
    }
  }

  提升环境光() {
    const 场景 = this.场景;
    if (!场景) return;
    if (this.原环境强度 === undefined) this.原环境强度 = 场景.environmentIntensity ?? 1;
    const 目标 = this.预算?.环境强度 ?? 室内环境强度;
    场景.environmentIntensity = Math.max(this.原环境强度, 目标);
  }

  恢复环境光() {
    if (this.原环境强度 === undefined) return;
    if (this.场景) this.场景.environmentIntensity = this.原环境强度;
    this.原环境强度 = undefined;
  }

  熄灭灯() {
    this.灯基强度 = null;
    this.预算 = null;
    for (const 灯 of this.灯池) {
      灯.intensity = 0;
      灯.position.set(0, -1000, 0);
      灯.updateMatrix();
    }
  }

  规格来自场所(场所) {
    return {
      id: 场所.id,
      名称键: 场所.名称键,
      门: 场所.门,
      房间: 场所.房间,
      布局: 场所.布局,
      用途: 场所.用途,
      陈设: 场所陈设(场所),
      障碍: 场所阻挡(场所),
      交互点: 场所.交互点,
      台词: 场所.台词,
      混响环境: 场所.混响环境,
      手工: true
    };
  }

  应用混响(规格) {
    const 音频 = globalThis.__game?.audioSystem;
    if (!音频) return;
    音频.设置室内?.(true);
    const 体积 = 规格.房间.宽 * 规格.房间.深 * 规格.房间.层高;
    音频.设置混响环境?.(规格.混响环境 ?? '室内', 体积);
    音频.设置室内环境?.(室内环境音类(规格));
  }

  恢复混响() {
    const 音频 = globalThis.__game?.audioSystem;
    if (!音频) return;
    音频.设置混响环境?.('街面');
    音频.设置室内环境?.(null);
    音频.设置室内?.(false);
  }

  规格交互点(规格) {
    if (this.交互缓存.has(规格.id)) return this.交互缓存.get(规格.id);
    const 场所 = 室内场所表[规格.id] ?? null;
    const 家具 = 场所 ? 陈设交互点(场所) : [];
    const 旧点 = (规格.交互点 ?? []).map((点) => ({
      种类: 点.种类,
      标签键: 点.标签键,
      提示键: 点.台词键,
      台词键: 点.台词键,
      x: 点.x,
      z: 点.z,
      朝: null,
      坐高: 1.62,
      旧: true
    }));
    const 全部 = [...家具, ...旧点];
    this.交互缓存.set(规格.id, 全部);
    return 全部;
  }

  最近交互点(规格, 位置) {
    if (!位置) return null;
    const 点表 = this.规格交互点(规格);
    if (!点表.length) return null;
    const 局部 = 世界位置转局部(规格, 位置.x, 位置.z);
    let 最近 = null;
    let 最近距 = 交互点判定距离;
    for (const 点 of 点表) {
      const 距离 = Math.hypot(局部.x - 点.x, 局部.z - 点.z);
      if (距离 < 最近距) {
        最近 = 点;
        最近距 = 距离;
      }
    }
    return 最近;
  }

  交谈(点) {
    if (!点) return;
    this.世界客户端()?.提示?.(取文本(点.台词键 ?? 点.提示键));
  }

  执行交互(点, 规格) {
    if (!点) return;
    if (点.种类 === '座位' || 点.种类 === '床') {
      this.坐下(点, 规格);
      return;
    }
    if (点.种类 === '衣柜') {
      window.dispatchEvent(new CustomEvent('leonida:衣柜'));
      this.世界客户端()?.提示?.(取文本('室内.衣物'));
      return;
    }
    if (点.种类 === '电视') {
      const 室内 = this.当前室内?.室内;
      const 开着 = 室内?.切换电视?.() ?? false;
      this.世界客户端()?.提示?.(取文本(开着 ? '交互点.电视.关' : '交互点.电视'));
      return;
    }
    if (点.种类 === '收音机') {
      const 音频 = globalThis.__game?.audioSystem;
      const 信息 = 音频?.电台信息?.();
      if (信息?.开启) {
        音频.关闭电台?.();
        this.世界客户端()?.提示?.(取文本('室内.收音机.关'));
      } else {
        音频?.切换电台?.(1);
        const 台 = 音频?.电台信息?.()?.台标 ?? '';
        this.世界客户端()?.提示?.(取文本('室内.收音机.开').replace('{台}', 台));
      }
      return;
    }
    this.交谈(点);
  }

  坐下(点, 规格) {
    if (this.坐姿) {
      this.坐姿 = null;
      return;
    }
    const 世界 = 局部位置转世界(规格, 点.x, 点.z);
    this.控制器.teleportActiveTo(世界.x, 世界.z, Number.isFinite(点.朝) ? 点.朝 : 规格.门.朝向 + Math.PI);
    this.坐姿 = { 规格id: 规格.id, x: 世界.x, z: 世界.z, 高: 点.坐高 ?? 0.72 };
  }

  检查坐姿(位置) {
    if (!this.坐姿) return;
    if (!位置 || Math.hypot(位置.x - this.坐姿.x, 位置.z - this.坐姿.z) > 0.8) this.坐姿 = null;
  }

  每帧(dt) {
    if (this.已销毁) return;
    const 位置 = this.取位置();
     this.推进墨镜(dt);
    this.推进相机档(dt);
    this.推进门扇(dt, 位置);
    if (this.当前室内) {
      this.维持一体(dt, 位置);
      return;
    }
    if (位置) this.巡检一体(位置, dt);
    this.刷新计时 += dt;
    if (this.刷新计时 < 刷新间隔) return;
    this.刷新计时 = 0;
    if (!位置) return;
    this.最近目标 = 界面可交互() ? this.找门口(位置) : null;
    if (this.最近目标) {
      const 名称 = 取文本(this.最近目标.名称键);
      const 提示文本 = 取文本('室内.进入', 当前按键占位符()).trimEnd();
      this.设置提示({ 文本: `${提示文本} ${名称}`, 按键: 世界交互按键.交互, 优先级: 提示优先级 });
      this.提示动作 = () => this.尝试步入(this.最近目标, 位置);
    } else {
      this.设置提示(null);
      this.提示动作 = null;
    }
  }

  找门口(位置) {
    let 最近 = null;
    let 最近距 = 门口判定距离;
    for (const 编号 of 可步入场所序列) {
      if (!this.一体建筑.has(编号)) continue;
      const 场所 = 室内场所表[编号];
      if (!场所) continue;
      const 距 = Math.hypot(位置.x - 场所.门.x, 位置.z - 场所.门.z);
      if (距 < 最近距 && 在门口(场所, 位置.x, 位置.z)) {
        最近 = 场所;
        最近距 = 距;
      }
    }
    return 最近;
  }

  尝试步入(场所, 位置) {
    this.加载一体空间(场所);
    if (在一体内(场所, 位置.x, 位置.z)) this.进入一体(场所);
  }

  巡检一体(位置, dt) {
    this.巡检计时 += dt;
    if (this.巡检计时 < 巡检间隔) return;
    this.巡检计时 = 0;
    let 待载 = null;
    let 待载距 = Infinity;
    for (const 编号 of 可步入场所序列) {
      if (!this.一体建筑.has(编号)) continue;
      const 场所 = 室内场所表[编号];
      if (!场所) continue;
      const 距 = Math.hypot(位置.x - 场所.门.x, 位置.z - 场所.门.z);
      if (在一体内(场所, 位置.x, 位置.z)) {
        this.加载一体空间(场所);
        this.进入一体(场所);
        return;
      }
      if (距 > 一体卸载半径) {
        this.卸载一体空间(编号);
      } else if (距 < 一体加载半径 && !this.一体空间.has(编号) && 距 < 待载距) {
        待载 = 场所;
        待载距 = 距;
      }
    }
    if (待载) this.加载一体空间(待载);
  }

  推进门扇(dt, 位置) {
    for (const 项 of this.一体空间.values()) 项.室内.更新?.(dt, 位置);
  }

  加载一体空间(场所) {
    if (this.一体空间.has(场所.id) || this.已销毁) return null;
    try {
      const 规格 = this.规格来自场所(场所);
      const 室内 = 创建室内(this.场景, 规格);
      this.一体空间.set(场所.id, { 规格, 室内, 场所, 灯光: false });
      return 室内;
    } catch (错误) {
      日志实例().错误('室内', '室内空间创建失败', { 场所: 场所.id, 原因: 错误 instanceof Error ? 错误.message : String(错误) });
      return null;
    }
  }

  卸载一体空间(编号) {
    const 项 = this.一体空间.get(编号);
    if (!项) return;
    if (this.当前室内?.规格.id === 编号) return;
    项.室内.销毁();
    this.一体空间.delete(编号);
  }

  进入一体(场所) {
    if (this.当前室内 || this.已销毁) return false;
    if (this.控制器?.activeMode !== 'person') return false;
    this.加载一体空间(场所);
    const 项 = this.一体空间.get(场所.id);
    if (!项) return false;
    const 规格 = 项.规格;
    this.当前室内 = { 规格, 室内: 项.室内, 一体: true, 场所 };
    this.控制器.设置室内碰撞?.({
      地面Y: 一体地面高度,
      限制: (x, z, 半径) => {
        const 实体 = this.控制器?.getActiveEntity?.();
        const 上次 = 实体 && Number.isFinite(实体.prevX) && Number.isFinite(实体.prevZ) ? { x: Number(实体.prevX), z: Number(实体.prevZ) } : null;
        return 解算一体移动(规格, x, z, 半径, 规格.障碍, 上次);
      },
      让位楼体: this.一体建筑.get(场所.id),
      让位高度: 规格.房间.层高
    });
    this.点亮灯(规格, 项.室内);
    项.灯光 = true;
    this.提升环境光();
    this.应用混响(规格);
    this.世界客户端()?.设置室内?.(场所);
    this.最近目标 = null;
    this.设置提示(null);
    this.提示动作 = null;
    this.墨镜目标 = 1;
    this.切换相机档(场所);
    日志实例().信息('室内', '步入室内', { 场所: 场所.id, 网格: 项.室内.网格数 });
    return true;
  }

  服务器位置() {
    const 自己 = this.世界客户端()?.快照?.self;
    const 位置 = 自己?.position;
    if (!位置 || !Number.isFinite(位置.x) || !Number.isFinite(位置.z)) return null;
    return { x: Number(位置.x), y: Number(位置.y) || 0, z: Number(位置.z) };
  }

  对齐服务端(位置) {
    const 服务端 = this.服务器位置();
    if (!位置 || !服务端) return false;
    const 距 = Math.hypot(服务端.x - 位置.x, 服务端.z - 位置.z);
    if (距 <= 室内对齐容差) return false;
    const 实体 = this.控制器?.getActiveEntity?.();
    this.控制器.teleportActiveTo(服务端.x, 服务端.z, 实体?.heading);
    const 场所 = this.当前室内?.场所 ?? null;
    if (!场所 || !在一体内(场所, 服务端.x, 服务端.z)) return true;
    return false;
  }

  维持一体(dt, 位置) {
    const 当前 = this.当前室内;
    if (!当前 || !位置) return;
    this.对齐服务端(位置);
    const 场所 = 当前.场所 ?? 室内场所表[当前.规格.id] ?? null;
    this.呼吸灯(dt);
    当前.室内.更新?.(dt, 位置);
    if (!场所 || !在一体内(场所, 位置.x, 位置.z)) {
      this.离开一体();
      return;
    }
    this.刷新计时 += dt;
    if (this.刷新计时 < 刷新间隔) return;
    this.刷新计时 = 0;
    if (!界面可交互()) {
      this.设置提示(null);
      return;
    }
    this.检查坐姿(位置);
    const 点 = this.最近交互点(当前.规格, 位置);
    if (this.坐姿) {
      this.设置提示({ 文本: 取文本('室内.站起'), 按键: 世界交互按键.交互, 优先级: 提示优先级 });
      this.提示动作 = () => { this.坐姿 = null; };
      this.最近目标 = null;
    } else if (点) {
      this.设置提示({ 文本: 取文本(点.标签键), 按键: 世界交互按键.交互, 优先级: 提示优先级 });
      this.提示动作 = () => this.执行交互(点, 当前.规格);
      this.最近目标 = 点;
    } else {
      this.设置提示(null);
      this.提示动作 = null;
      this.最近目标 = null;
    }
  }

  离开一体() {
    const 当前 = this.当前室内;
    if (!当前?.一体) return false;
    this.坐姿 = null;
    this.当前室内 = null;
    this.熄灭灯();
    this.恢复环境光();
    this.恢复混响();
    this.控制器.清除室内碰撞?.();
    this.世界客户端()?.设置室内?.(null);
    this.设置提示(null);
    this.最近目标 = null;
    this.提示动作 = null;
    this.墨镜目标 = 0;
    this.切换相机档(null);
    日志实例().信息('室内', '走出室内', { 场所: 当前.规格.id });
    return true;
  }

  切换相机档(场所) {
    const 实体 = this.控制器?.getActiveEntity?.();
    if (!实体) return;
    if (场所) {
      if (!this.相机档原) this.相机档原 = { 距离: Number(实体.chaseDistance) || 4.3, 高度: Number(实体.chaseHeight) || 1.95 };
      this.相机档 = 室内相机档(场所);
      return;
    }
    this.相机档 = this.相机档原 ?? null;
    this.相机档原 = null;
  }

  推进相机档(dt) {
    const 档 = this.相机档;
    const 实体 = this.控制器?.getActiveEntity?.();
    if (!档 || !实体 || this.控制器?.activeMode !== 'person') return;
    const 步 = Math.max(0, Math.min(1, Math.abs(dt) / 0.35));
    const 逼近 = (当前, 目标) => {
      const 旧 = Number(当前);
      if (!Number.isFinite(旧)) return 目标;
      const 差 = 目标 - 旧;
      return Math.abs(差) < 0.005 ? 目标 : 旧 + 差 * 步;
    };
    实体.chaseDistance = 逼近(实体.chaseDistance, 档.距离);
    实体.chaseHeight = 逼近(实体.chaseHeight, 档.高度);
  }

  头骨() {
    const 根 = this.控制器?.entities?.person?.真实人物?.容器 ?? null;
    if (!根) return null;
    if (this.墨镜根 !== 根) {
      this.墨镜根 = 根;
      this.缓存头骨 = 找头骨(根);
    }
    return this.缓存头骨 ?? null;
  }

  推进墨镜(dt) {
    this.配饰计时 = (this.配饰计时 ?? 0) + Math.max(0, Math.min(0.2, dt));
    if (this.配饰计时 >= 0.5) {
      this.配饰计时 = 0;
      this.本机配饰 = 读出配饰();
    }
    if (this.本机配饰 !== 墨镜配饰) {
      if (this.墨镜) this.墨镜.visible = false;
      return;
    }
    const 头 = this.头骨();
    if (!头) {
      if (this.墨镜) this.墨镜.visible = false;
      return;
    }
    if (!this.墨镜) {
      this.墨镜 = 建墨镜();
      头.add(this.墨镜);
    } else if (this.墨镜.parent !== 头) {
      this.墨镜.parent?.remove(this.墨镜);
      头.add(this.墨镜);
    }
    this.墨镜.visible = true;
    const 步 = Math.max(0, Math.min(1, Math.abs(dt) / 墨镜过渡秒));
    const 差 = this.墨镜目标 - this.墨镜进度;
    if (Math.abs(差) > 1e-4) this.墨镜进度 += Math.sign(差) * Math.min(Math.abs(差), 步);
    else this.墨镜进度 = this.墨镜目标;
    const 位姿 = 墨镜位姿(this.墨镜进度);
    this.墨镜.position.set(0, 位姿.y, 位姿.z);
    this.墨镜.rotation.x = 位姿.俯仰;
  }

  设置提示(提示) {
    const 文本 = 提示 ? 提示.文本 : '';
    if (文本 === this.上次提示文本) return;
    this.上次提示文本 = 文本;
    window.dispatchEvent(new CustomEvent('leonida:world-hint', { detail: { 来源: 提示来源, 提示 } }));
  }

  销毁() {
    if (this.已销毁) return;
    this.已销毁 = true;
    window.removeEventListener('leonida:world-action', this.触屏处理);
    window.removeEventListener('pagehide', this.卸载处理);
    if (this.当前室内) {
      this.当前室内.室内.销毁();
      this.当前室内 = null;
    }
    for (const 项 of this.一体空间.values()) 项.室内.销毁();
    this.一体空间.clear();
    this.熄灭灯();
    this.恢复环境光();
    this.控制器?.清除室内碰撞?.();
    if (this.墨镜) {
      this.墨镜.parent?.remove(this.墨镜);
      this.墨镜 = null;
      this.墨镜根 = null;
    }
    this.设置提示(null);
    if (this.门组) {
      this.场景.remove(this.门组.组);
      this.门组.组.traverse((对象) => {
        if (对象.isMesh) {
          对象.geometry?.dispose?.();
          对象.material?.map?.dispose?.();
          对象.material?.dispose?.();
        }
      });
      for (const 材质 of Object.values(this.门组.材质表)) 材质.dispose();
      this.门组 = null;
    }
  }
}
