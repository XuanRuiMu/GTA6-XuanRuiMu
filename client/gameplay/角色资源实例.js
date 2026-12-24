import * as THREE from 'three/webgpu';
import { 读取人物资源, 准备人物模型, 近景档 } from '../world/js/人物资源.js';
import { 追加程序化动作, 片段基名, 程序化循环, 座位坐姿片段 } from '../world/js/程序化动作.js';
import { 当前动作播放, 清洗动作 } from '../../shared/domain/角色动作.js';
import { 规范化座位 } from '../../shared/domain/载具锚点.js';
import { 默认站立髋高米 } from '../../shared/domain/载具锚点.js';
import {
  状态表, 动作名转状态, 是动作状态, 是步态状态, 取过渡, 默认过渡, 速度取步态, 步态切换相位,
  取受击反应, 取动画更新频率, 累加动画步长, 混合器池参数
} from '../../shared/domain/动画过渡.js';

const 池化容量 = 混合器池参数.每字符容量;
const 默认频率 = 取动画更新频率(0);
const 无池 = null;

const 模型池 = new Map();

export function 取池化条目(字符) {
  const 列表 = 模型池.get(字符);
  if (!列表 || 列表.length === 0) return 无池;
  return 列表.pop() ?? 无池;
}

export function 归还池化条目(字符, 条目) {
  if (!条目) return false;
  const 列表 = 模型池.get(字符) ?? [];
  if (列表.length >= 池化容量) return false;
  列表.push(条目);
  模型池.set(字符, 列表);
  return true;
}

export function 清空模型池() {
  for (const 列表 of 模型池.values()) for (const 条目 of 列表) 条目.mixer?.stopAllAction();
  模型池.clear();
}

export function 模型池规模(字符) {
  return (模型池.get(字符) ?? []).length;
}

const 步态回退顺序 = Object.freeze({
  sprint: Object.freeze(['run', 'walk', 'idle']),
  run: Object.freeze(['sprint', 'walk', 'idle']),
  walk: Object.freeze(['run', 'sprint', 'idle'])
});
const 瞄准回退顺序 = Object.freeze(['aim', 'idle']);
const 默认回退顺序 = Object.freeze(['idle']);

function 决定回退(期望, 动作表) {
  if (动作表.has(期望)) return 期望;
  const 顺序 = 步态回退顺序[期望] ?? (期望 === 'aim' || 期望 === 'fire' ? 瞄准回退顺序 : 默认回退顺序);
  const 命中 = 顺序.find(名称 => 动作表.has(名称));
  return 命中 ?? 动作表.keys().next().value ?? '';
}

export class 角色资源实例 {
  constructor() {
    this.root = new THREE.Group();
    this.root.name = '真实人物模型';
    this.root.visible = false;
    this.mixer = null;
    this.actions = new Map();
    this.current = '';
    this.character = '';
    this.waveUntil = 0;
    this.waveArm = null;
    this.waveForearm = null;
    this.追加的 = [];
    this.兜底动画 = '';
    this.状态 = '待机';
    this.条目 = 无池;
    this.更新频率 = 默认频率;
    this.待更新秒 = 0;
    this.已更新过 = false;
    this.档 = 近景档;
    this.站立髋高 = 默认站立髋高米;
  }

  装载条目(type, 条目) {
    this.条目 = 条目;
    this.档 = 条目.档 ?? this.档;
    this.站立髋高 = 条目.站立髋高 ?? 默认站立髋高米;
    this.root.clear();
    this.root.add(条目.模型);
    this.mixer = 条目.mixer;
    this.actions = 条目.动作表;
    this.追加的 = 条目.追加的;
    this.waveArm = 条目.waveArm;
    this.waveForearm = 条目.waveForearm;
    this.root.visible = true;
    this.current = '';
    this.兜底动画 = '';
    this.状态 = '待机';
    this.待更新秒 = 0;
    this.已更新过 = false;
    this.播放('idle');
  }

  释放条目() {
    if (!this.条目) return;
    this.条目.mixer?.stopAllAction();
    归还池化条目(this.character, this.条目);
    this.root.clear();
    this.条目 = 无池;
    this.mixer = null;
    this.actions = new Map();
    this.追加的 = [];
    this.waveArm = null;
    this.waveForearm = null;
    this.current = '';
  }

  async 设置(character, 档 = 近景档) {
    const type = character === 'jason' ? 'jason' : 'lucia';
    if (this.character === type && this.mixer) return;
    this.释放条目();
    this.character = type;
    const 池化 = 取池化条目(type);
    if (池化) {
      this.装载条目(type, 池化);
      return;
    }
    const { gltf, 档: 实档 } = await 读取人物资源(type, 档);
    if (this.character !== type) return;
    this.档 = 实档;
    const 模型 = 准备人物模型(gltf.scene);
    const mixer = new THREE.AnimationMixer(模型);
    const 动作表 = new Map();
    for (const clip of gltf.animations) 动作表.set(clip.name.toLowerCase(), mixer.clipAction(clip));
    const 追加的 = 追加程序化动作(动作表, 模型, 片段 => mixer.clipAction(片段));
    const 条目 = { 模型, mixer, 动作表, 追加的, 档: 实档, 站立髋高: 模型.userData?.站立髋高 ?? 默认站立髋高米, waveArm: 模型.getObjectByName('UpperArm_R'), waveForearm: 模型.getObjectByName('LowerArm_R') };
    this.装载条目(type, 条目);
  }

  /**
   * @param {string} name
   * @param {number} [相位]
   */
  播放(name, 相位, 座位 = 'driver') {
    if (!this.mixer) return;
    const 基准 = 是动作状态(name) ? 状态表[name].片段 : 当前动作播放(清洗动作(name));
    const 座位键 = 座位 === undefined ? 'driver' : 规范化座位(座位);
    const 座位片段 = 座位键 === 'driver' ? null : 座位坐姿片段.get(座位键);
    const 期望 = 座位片段 && this.actions.has(座位片段(基准)) ? 座位片段(基准) : 基准;
    const 播放名 = 决定回退(期望, this.actions);
    const 状态 = 动作名转状态(片段基名(播放名));
    if (this.current === 播放名) {
      this.状态 = 状态;
      return;
    }
    const next = this.actions.get(播放名);
    if (!next) return;
    const previous = this.actions.get(this.current);
    const 过渡 = 取过渡(this.状态, 状态) ?? 默认过渡;
    const 时长 = 过渡.秒;
    if (previous && previous !== next) {
      if (是步态状态(this.状态) && 是步态状态(状态) && typeof next.getClip === 'function') {
        const 旧片段 = typeof previous.getClip === 'function' ? previous.getClip() : null;
        const 新片段 = next.getClip();
        const 旧时长 = 旧片段 && 旧片段.duration > 0 ? 旧片段.duration : 0;
        const 新时长 = 新片段 && 新片段.duration > 0 ? 新片段.duration : 0;
        if (旧时长 > 0 && 新时长 > 0) next.time = 步态切换相位(this.状态, 状态, ((previous.time ?? 0) % 旧时长) / 旧时长) * 新时长;
      }
      previous.fadeOut(时长);
    }
    next.reset().setEffectiveTimeScale(1).setEffectiveWeight(1).fadeIn(时长).play();
    if (Number.isFinite(相位) && typeof next.getClip === 'function') {
      const 片段 = next.getClip();
      const 片段时长 = 片段 && Number.isFinite(片段.duration) ? 片段.duration : 0;
      if (片段时长 > 0) next.time = Math.max(0, Math.min(1, 相位)) * 片段时长;
    }
    const 定义 = 状态表[状态];
    const 循环 = 定义 ? 定义.循环 : 程序化循环(播放名);
    next.setLoop(循环 ? THREE.LoopRepeat : THREE.LoopOnce, 循环 ? Infinity : 1);
    next.clampWhenFinished = !循环;
    this.current = 播放名;
    this.状态 = 状态;
  }

  挥手() {
    if (!this.waveArm) return;
    this.waveUntil = performance.now() + 1050;
  }

  受击(部位, 力度) {
    const 反应 = 取受击反应(部位, 力度);
    this.播放(状态表[反应.状态].片段);
    return 反应;
  }

  设置距离(距离) {
    this.更新频率 = 取动画更新频率(距离);
  }

  应用挥手(waving) {
    if (!waving || !this.waveArm) return;
    const t = performance.now() * 0.012;
    this.waveArm.rotation.z = -1.22 + Math.sin(t) * 0.18;
    if (this.waveForearm) this.waveForearm.rotation.z = -0.42;
  }

  更新(dt, speed = 0, action = '', 距离 = 0, 相位, 座位 = 'driver') {
    if (距离 > 0) this.设置距离(距离);
    const waving = this.waveUntil > performance.now();
    const 期望 = action || (waving ? 'idle' : 速度取步态(speed));
    this.兜底动画 = 期望;
    this.播放(期望, 相位, 座位);
    const 步 = Math.max(0, Math.min(dt, 0.1));
    const 结果 = 累加动画步长(this.待更新秒, 步, this.更新频率);
    if (!this.已更新过 && 结果.应用步长 <= 0) {
      this.mixer?.update(步);
      this.已更新过 = true;
      this.待更新秒 = 0;
      this.应用挥手(waving);
      return;
    }
    this.待更新秒 = 结果.剩余;
    if (结果.应用步长 > 0) {
      this.mixer?.update(结果.应用步长);
      this.已更新过 = true;
    }
    this.应用挥手(waving);
  }
}
