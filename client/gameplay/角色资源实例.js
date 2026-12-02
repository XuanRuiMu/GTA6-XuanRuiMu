import * as THREE from 'three/webgpu';
import { 读取人物资源, 准备人物模型 } from '../world/js/character-assets.js';
import { 追加程序化动作, 程序化循环 } from '../world/js/程序化动作.js';
import { 当前动作播放, 清洗动作 } from '../../shared/domain/角色动作.js';

const 回退顺序 = ['sprint', 'run', 'walk'];

function 决定回退(期望, 动作表) {
  if (动作表.has(期望)) return 期望;
  const 顺序 = ['aim', 'fire'].includes(期望) ? ['aim', 'idle'] : ['jump', 'hit'].includes(期望) ? ['idle'] : 回退顺序;
  const 命中 = 顺序.find(名称 => 动作表.has(名称));
  return 命中 ?? 动作表.keys().next().value ?? '';
}

function 置零手臂(实例) {
  if (!实例.waveArm) return;
  实例.waveArm.rotation.z = 0;
  if (实例.waveForearm) 实例.waveForearm.rotation.z = 0;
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
    this.requested = '';
    this.追加的 = [];
    this.兜底动画 = '';
  }

  async 设置(character) {
    const type = character === 'jason' ? 'jason' : 'lucia';
    if (this.character === type && this.mixer) return;
    this.character = type;
    this.root.clear();
    this.root.visible = false;
    this.actions.clear();
    this.mixer = null;
    const { gltf } = await 读取人物资源(type);
    if (this.character !== type) return;
    const model = 准备人物模型(gltf.scene);
    this.root.add(model);
    this.mixer = new THREE.AnimationMixer(model);
    this.waveArm = model.getObjectByName('UpperArm_R');
    this.waveForearm = model.getObjectByName('LowerArm_R');
    for (const clip of gltf.animations) this.actions.set(clip.name.toLowerCase(), this.mixer.clipAction(clip));
    this.追加的 = 追加程序化动作(this.actions, model, 片段 => this.mixer.clipAction(片段));
    this.root.visible = true;
    this.current = '';
    this.requested = '';
    this.兜底动画 = '';
    置零手臂(this);
    this.播放('idle');
  }

  播放(name) {
    if (!this.mixer) return;
    const 期望 = 当前动作播放(清洗动作(name));
    const 播放名 = 决定回退(期望, this.actions);
    if (this.requested === 播放名 && this.current === 播放名) return;
    this.requested = 播放名;
    const next = this.actions.get(播放名);
    if (!next) { this.requested = ''; return; }
    const previous = this.actions.get(this.current);
    if (previous && previous !== next) previous.fadeOut(0.16);
    next.reset().setEffectiveTimeScale(1).setEffectiveWeight(1).fadeIn(0.16).play();
    if (程序化循环(播放名)) next.setLoop(THREE.LoopRepeat, Infinity);
    else next.setLoop(THREE.LoopOnce, 1);
    next.clampWhenFinished = true;
    this.current = 播放名;
    this.requested = '';
  }

  挥手() {
    if (!this.waveArm) return;
    this.waveUntil = performance.now() + 1050;
  }

  更新(dt, speed = 0, action = '') {
    const waving = this.waveUntil > performance.now();
    if (waving && this.waveArm) {
      const t = performance.now() * 0.012;
      this.waveArm.rotation.z = -1.22 + Math.sin(t) * 0.18;
      if (this.waveForearm) this.waveForearm.rotation.z = -0.42;
    } else if (this.兜底动画) 置零手臂(this);
    const 期望 = action || (waving ? 'idle' : speed > 6 ? 'sprint' : speed > 1.5 ? 'run' : speed > 0.03 ? 'walk' : 'idle');
    this.兜底动画 = 期望;
    this.播放(期望);
    this.mixer?.update(Math.max(0, Math.min(dt, 0.1)));
  }
}
