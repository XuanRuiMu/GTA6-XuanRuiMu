import * as THREE from 'three/webgpu';
import { 取战斗姿态 } from './战斗姿态.js';
import { 分层权重 as 规划分层权重, 权重平滑 } from './持枪姿态.js';
import {
  轨道层, 是覆盖动作, 是循环动作, 上层动作, 下层动作, 覆盖保持秒数, 默认循环动作
} from '../../../shared/domain/动画分层.js';

const 淡入 = 0.14;
const 单次动作 = new Set(['fire', 'reload', 'hit', 'death', 'jump', 'climb', 'enterVehicle', 'exitVehicle']);

export function 拆分片段表(片段表) {
  const 上半身 = new Map();
  const 下半身 = new Map();
  for (const [名, 片段] of 片段表) {
    const 上轨道 = 片段.tracks.filter(轨道 => 轨道层(轨道.name) === '上半身');
    const 下轨道 = 片段.tracks.filter(轨道 => 轨道层(轨道.name) === '下半身');
    if (上轨道.length) 上半身.set(名, new THREE.AnimationClip(`${片段.name}:上层`, 片段.duration, 上轨道));
    if (下轨道.length) 下半身.set(名, new THREE.AnimationClip(`${片段.name}:下层`, 片段.duration, 下轨道));
  }
  return { 上半身, 下半身 };
}

class 分层播放器 {
  constructor(mixer, 上半身片段, 下半身片段) {
    this.mixer = mixer;
    this.片段 = { 上半身: 上半身片段, 下半身: 下半身片段 };
    this.动作 = new Map();
    this.当前 = { 上半身: '', 下半身: '' };
    this.期望 = 默认循环动作;
    this.保持名 = '';
    this.保持截止 = 0;
    this.时钟 = 0;
    this.上半身权重 = 1;
    this.战斗信息 = { 动作: '', 权重: 1, 抢占全身: false };
  }

  应用战斗姿态(战斗姿态, 运动状态, dt = 0) {
    const 权重 = 规划分层权重(战斗姿态, 运动状态, true);
    this.上半身权重 = 权重平滑(this.上半身权重, 权重.上半身, dt);
    this.战斗信息 = { 动作: 权重.上半身动作, 权重: Number(this.上半身权重.toFixed(3)), 抢占全身: 权重.抢占全身 };
    return 权重;
  }

  可用(层, 名) {
    return this.片段[层].has(名);
  }

  取动作(层, 名) {
    const 键 = `${层}:${名}`;
    const 缓存 = this.动作.get(键);
    if (缓存) return 缓存;
    const 片段 = this.片段[层].get(名);
    if (!片段) return null;
    const 动作 = this.mixer.clipAction(片段);
    if (单次动作.has(名) || !是循环动作(名)) {
      动作.setLoop(THREE.LoopOnce, 1);
      动作.clampWhenFinished = true;
    } else {
      动作.setLoop(THREE.LoopRepeat, Infinity);
    }
    this.动作.set(键, 动作);
    return 动作;
  }

  解析下层(名) {
    const 候选 = [名, 下层动作(名, this.当前.下半身), 默认循环动作, 'walk', 'run'];
    for (const 项 of 候选) if (项 && this.可用('下半身', 项)) return 项;
    return this.片段.下半身.keys().next().value ?? '';
  }

  解析上层(名) {
    const 候选 = [名, 上层动作(名, this.当前.下半身), 默认循环动作, 'walk'];
    for (const 项 of 候选) if (项 && this.可用('上半身', 项)) return 项;
    return this.片段.上半身.keys().next().value ?? '';
  }

  播放(名称) {
    this.期望 = typeof 名称 === 'string' && 名称 ? 名称 : 默认循环动作;
    if (是覆盖动作(this.期望)) {
      const 片段 = this.片段.上半身.get(this.期望) ?? this.片段.下半身.get(this.期望);
      const 时长 = 片段 ? 片段.duration : 0.4;
      const 保持 = 覆盖保持秒数(this.期望, 时长);
      if (保持 > 0) {
        this.保持名 = this.期望;
        this.保持截止 = this.时钟 + 保持;
      }
    }
  }

  切换(层, 名, 现在) {
    if (!名 || this.当前[层] === 名) return;
    const 旧 = this.当前[层] ? this.取动作(层, this.当前[层]) : null;
    const 新 = this.取动作(层, 名);
    if (!新) return;
    if (旧 && 旧 !== 新) 旧.fadeOut(淡入);
    新.reset().setEffectiveTimeScale(1).setEffectiveWeight(1).fadeIn(淡入).play();
    if (层 === '上半身' && 名 === this.当前.下半身) {
      const 下 = this.取动作('下半身', this.当前.下半身);
      if (下) 新.time = 下.time;
    }
    this.当前[层] = 名;
    this.最近切换 = { 层, 名, 现在 };
  }

  更新(dt, 现在 = this.时钟, 上下文 = null) {
    this.时钟 = Math.max(this.时钟, 现在);
    const 下层目标 = this.解析下层(this.期望);
    let 战斗上层 = '';
    if (上下文 && typeof 上下文 === 'object') {
      const 战斗姿态 = 上下文.战斗姿态 ?? 取战斗姿态(上下文.战斗输入 ?? {});
      const 运动状态 = 上下文.运动状态 ?? 下层目标;
      const 权重 = this.应用战斗姿态(战斗姿态, 运动状态, dt);
      if (!权重.抢占全身) 战斗上层 = 权重.上半身动作;
    }
    const 覆盖中 = 是覆盖动作(this.期望) || (this.保持名 && this.时钟 < this.保持截止);
    const 上层源 = 战斗上层 || (覆盖中 ? (是覆盖动作(this.期望) ? this.期望 : this.保持名) : 下层目标);
    const 上层目标 = this.解析上层(上层源);
    this.切换('下半身', 下层目标, this.时钟);
    this.切换('上半身', 上层目标, this.时钟);
    if (!覆盖中) this.保持名 = '';
  }

  取权重() {
    const 读 = (层) => {
      const 名 = this.当前[层];
      if (!名) return 0;
      const 动作 = this.取动作(层, 名);
      return 动作 ? Number(动作.getEffectiveWeight().toFixed(3)) : 0;
    };
    return { 上半身: { 名称: this.当前.上半身, 权重: 读('上半身'), 分层权重: this.战斗信息.权重 }, 下半身: { 名称: this.当前.下半身, 权重: 读('下半身') }, 战斗: this.战斗信息 };
  }
}

export { 分层播放器 };
