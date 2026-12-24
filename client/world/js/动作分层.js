import * as THREE from 'three/webgpu';
import { 取战斗姿态 } from './战斗姿态.js';
import { 分层权重 as 规划分层权重, 权重平滑 } from './持枪姿态.js';
import { 轨道层, 覆盖保持秒数 } from '../../../shared/domain/动画分层.js';
import {
  状态表, 默认过渡, 是动作状态, 动作名转状态, 是步态状态, 是全身状态, 是上半身覆盖状态,
  取过渡, 缓动插值, 速度取步态, 步态切换相位, 播放速率, 分层权重, 事件跨越, 权重趋近速率, 终结状态清单
} from '../../../shared/domain/动画过渡.js';

const 淡入默认秒 = 默认过渡.秒;
const 全身语义 = Object.freeze({ 游泳: '游泳', 漂浮: '游泳', 攀爬: '攀爬', 翻越: '攀爬', 上车: '载具', 下车: '载具', 被拽出: '载具', 驾驶: '载具', 乘车: '载具', 倒地: '倒地', 起身: '倒地', 死亡布娃娃: '倒地', 受击轻: '受伤', 受击中: '受伤', 受击重: '受伤' });
const 无相位 = null;
const 隐藏权重 = 0;
const 完整权重 = 1;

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

class 淡入槽 {
  constructor(名称, 动作, 时长, 缓动) {
    this.名称 = 名称;
    this.动作 = 动作;
    this.时长 = Math.max(0.001, 时长);
    this.缓动 = 缓动;
    this.已过 = 0;
    this.起始 = 隐藏权重;
    this.目标 = 完整权重;
    this.当前 = 隐藏权重;
  }

  推进(dt) {
    this.已过 = Math.min(this.时长, this.已过 + Math.max(0, dt));
    const 比 = 缓动插值(this.缓动, this.已过 / this.时长);
    this.当前 = this.起始 + (this.目标 - this.起始) * 比;
    return this.当前;
  }

  get 结束() {
    return this.已过 >= this.时长;
  }
}

class 淡入通道 {
  constructor(播放器, 层) {
    this.播放器 = 播放器;
    this.层 = 层;
    this.槽 = [];
    this.状态名 = '';
    this.通道权重 = 完整权重;
  }

  活动槽() {
    for (let i = this.槽.length - 1; i >= 0; i--) {
      if (this.槽[i].目标 > 0) return this.槽[i];
    }
    return this.槽[this.槽.length - 1] ?? null;
  }

  当前片段() {
    const 槽 = this.活动槽();
    return 槽 ? 槽.名称 : '';
  }

  权重合计() {
    let 和 = 0;
    for (const 槽 of this.槽) 和 += 槽.当前;
    return 和;
  }

  取相位() {
    const 槽 = this.活动槽();
    if (!槽 || !槽.动作) return 无相位;
    const 片段 = 槽.动作.getClip ? 槽.动作.getClip() : null;
    const 时长 = 片段 && Number.isFinite(片段.duration) && 片段.duration > 0 ? 片段.duration : 0;
    if (!(时长 > 0)) return 无相位;
    return { 状态: this.状态名, 值: ((槽.动作.time ?? 0) % 时长) / 时长 };
  }

  切换(状态名, 片段名, 状态定义, 时长, 缓动, 起始相位 = 无相位, 速度 = 0) {
    if (this.状态名 === 状态名 && this.当前片段() === 片段名) {
      this.设置速率(状态定义, 速度);
      return false;
    }
    const 动作 = this.播放器.取动作(this.层, 片段名, 状态定义);
    if (!动作) return false;
    for (const 槽 of this.槽) {
      槽.起始 = 槽.当前;
      槽.目标 = 隐藏权重;
      槽.时长 = Math.max(0.001, 时长);
      槽.缓动 = 缓动;
      槽.已过 = 0;
    }
    const 新槽 = new 淡入槽(片段名, 动作, 时长, 缓动);
    动作.reset();
    动作.setEffectiveWeight(隐藏权重);
    动作.setLoop(状态定义.循环 ? THREE.LoopRepeat : THREE.LoopOnce, 状态定义.循环 ? Infinity : 1);
    动作.clampWhenFinished = !状态定义.循环;
    动作.play();
    if (起始相位 !== 无相位) {
      const 片段 = 动作.getClip ? 动作.getClip() : null;
      const 片段时长 = 片段 && Number.isFinite(片段.duration) ? 片段.duration : 0;
      动作.time = Math.max(0, Math.min(1, 起始相位)) * 片段时长;
    }
    this.槽.push(新槽);
    this.状态名 = 状态名;
    this.设置速率(状态定义, 速度);
    return true;
  }

  设置速率(状态定义, 速度) {
    const 槽 = this.活动槽();
    if (!槽 || !槽.动作) return;
    const 速率 = 播放速率(状态定义.速率, 速度);
    槽.动作.setEffectiveTimeScale(Number.isFinite(速率) && 速率 !== 0 ? 速率 : 1);
  }

  推进(dt) {
    for (let i = this.槽.length - 1; i >= 0; i--) {
      const 槽 = this.槽[i];
      槽.推进(dt);
      const 生效 = 槽.当前 * this.通道权重;
      槽.动作.setEffectiveWeight(Math.max(0, Math.min(1, 生效)));
      if (槽.结束 && 槽.目标 === 隐藏权重) {
        槽.动作.stop();
        this.槽.splice(i, 1);
      }
    }
  }
}

export class 分层播放器 {
  constructor(mixer, 上半身片段, 下半身片段) {
    this.mixer = mixer;
    this.片段 = { 上半身: 上半身片段, 下半身: 下半身片段 };
    this.动作 = new Map();
    this.时钟 = 0;
    this.请求状态 = '待机';
    this.基础状态 = '待机';
    this.覆盖状态 = '';
    this.保持名 = '';
    this.保持截止 = 0;
    this.速度 = 0;
    this.层权重 = 分层权重('待机');
    this.战斗信息 = { 动作: '', 权重: 1, 抢占全身: false };
    this.最近事件 = { 脚步: false, 命中: false, 破门: false };
    this.事件回调 = null;
    this.上次相位 = 无相位;
    this.待相位 = 无相位;
    this.待相位状态 = '';
    this.通道 = {
      下层: new 淡入通道(this, '下半身'),
      上层基础: new 淡入通道(this, '上半身'),
      上层覆盖: new 淡入通道(this, '上半身')
    };
  }

  可用(层, 名) {
    return this.片段[层].has(名);
  }

  解析片段(状态名) {
    const 定义 = 状态表[状态名];
    if (!定义) return null;
    for (const 候选 of [定义.片段, ...定义.备选]) {
      if (this.可用('下半身', 候选) || this.可用('上半身', 候选)) return 候选;
    }
    return null;
  }

  取动作(层, 片段名, 状态定义) {
    const 键 = `${层}:${片段名}`;
    const 缓存 = this.动作.get(键);
    if (缓存) return 缓存;
    const 片段 = this.片段[层].get(片段名);
    if (!片段) return null;
    const 动作 = this.mixer.clipAction(片段);
    动作.setLoop(状态定义?.循环 ? THREE.LoopRepeat : THREE.LoopOnce, 状态定义?.循环 ? Infinity : 1);
    this.动作.set(键, 动作);
    return 动作;
  }

  应用战斗姿态(战斗姿态, 运动状态, dt = 0) {
    const 权重 = 规划分层权重(战斗姿态, 运动状态, true);
    const 平滑权重 = 权重平滑(this.战斗信息.权重, 权重.上半身, dt, 权重趋近速率);
    this.战斗信息 = { 动作: 权重.上半身动作, 权重: Number(平滑权重.toFixed(3)), 抢占全身: 权重.抢占全身 };
    return 权重;
  }

  /**
   * @param {string} 名称
   * @param {number} [起始相位] 事件时刻对应的片段归一化相位，缺省时按过渡表切换
   */
  播放(名称, 起始相位) {
    const 状态 = 动作名转状态(名称);
    if (!是动作状态(状态)) return;
    this.请求状态 = 状态;
    this.待相位 = Number.isFinite(起始相位) ? Math.max(0, Math.min(1, 起始相位)) : 无相位;
    this.待相位状态 = this.待相位 === 无相位 ? '' : 状态;
    if (是上半身覆盖状态(状态)) {
      const 定义 = 状态表[状态];
      const 片段 = this.片段.上半身.get(定义.片段) ?? this.片段.下半身.get(定义.片段);
      const 时长 = 片段 ? 片段.duration : 淡入默认秒;
      const 保持 = 覆盖保持秒数(定义.片段, 时长);
      if (保持 > 0) {
        this.保持名 = 状态;
        this.保持截止 = this.时钟 + 保持;
      }
    }
  }

  取请求状态(上下文) {
    let 请求 = this.请求状态;
    if (this.保持名 && this.时钟 < this.保持截止) 请求 = this.保持名;
    if (上下文 && 是动作状态(上下文.状态)) 请求 = 上下文.状态;
    const 速度可选 = 上下文 && typeof 上下文.速度 === 'number' && Number.isFinite(上下文.速度);
    if (速度可选 && (是步态状态(请求) || 请求 === '待机')) {
      请求 = 速度取步态(上下文.速度, { 后退: 上下文.后退 === true, 侧移: 上下文.侧移 === true, 蹲伏: 上下文.蹲伏 === true || 请求 === '蹲行' });
    }
    return 请求;
  }

  取运动状态(上下文, 基础状态) {
    if (上下文 && typeof 上下文.运动状态 === 'string' && 上下文.运动状态) return 上下文.运动状态;
    return 全身语义[基础状态] ?? 基础状态;
  }

  取覆盖状态(上下文, 基础状态, dt = 0) {
    if (上下文 && typeof 上下文 === 'object' && (上下文.战斗姿态 || 上下文.战斗输入 || 上下文.快照)) {
      const 战斗姿态 = 上下文.战斗姿态 ?? 取战斗姿态(上下文.战斗输入 ?? 上下文);
      const 权重 = this.应用战斗姿态(战斗姿态, this.取运动状态(上下文, 基础状态), dt);
      if (权重.抢占全身 || 是全身状态(基础状态)) return '';
      const 映射 = 动作名转状态(权重.上半身动作);
      return 是上半身覆盖状态(映射) ? 映射 : '';
    }
    if (是全身状态(基础状态)) return '';
    if (是上半身覆盖状态(this.请求状态)) return this.请求状态;
    return '';
  }

  切换基础(目标, 上下文) {
    if (目标 === this.基础状态 && this.通道.下层.槽.length > 0) return;
    const 过渡 = 取过渡(this.基础状态, 目标) ?? (终结状态清单.includes(this.基础状态) ? null : 默认过渡);
    if (!过渡) return;
    const 定义 = 状态表[目标];
    const 片段名 = this.解析片段(目标);
    if (!片段名) return;
    const 旧相位 = this.通道.下层.取相位();
    let 起始相位 = this.取待相位(目标);
    if (起始相位 === 无相位 && 旧相位 && 是步态状态(旧相位.状态) && 是步态状态(目标)) {
      起始相位 = 步态切换相位(旧相位.状态, 目标, 旧相位.值);
    }
    const 速度 = 上下文 && Number.isFinite(上下文.速度) ? 上下文.速度 : this.速度;
    this.通道.下层.切换(目标, 片段名, 定义, 过渡.秒, 过渡.缓动, 起始相位, 速度);
    this.通道.上层基础.切换(目标, 片段名, 定义, 过渡.秒, 过渡.缓动, 起始相位, 速度);
    this.基础状态 = 目标;
  }

  切换覆盖(目标) {
    if (目标 === this.覆盖状态) {
      const 定义 = 状态表[目标];
      if (定义) this.通道.上层覆盖.设置速率(定义, this.速度);
      return;
    }
    const 从 = this.覆盖状态 || this.基础状态;
    const 过渡 = 取过渡(从, 目标 || this.基础状态) ?? 默认过渡;
    if (!目标) {
      this.通道.上层覆盖.通道权重 = 隐藏权重;
      for (const 槽 of this.通道.上层覆盖.槽) { 槽.起始 = 槽.当前; 槽.目标 = 隐藏权重; 槽.时长 = 过渡.秒; 槽.已过 = 0; 槽.缓动 = 过渡.缓动; }
      this.覆盖状态 = '';
      return;
    }
    const 定义 = 状态表[目标];
    const 片段名 = this.解析片段(目标);
    if (!定义 || !片段名) return;
    this.通道.上层覆盖.通道权重 = 完整权重;
    this.通道.上层覆盖.切换(目标, 片段名, 定义, 过渡.秒, 过渡.缓动, this.取待相位(目标), this.速度);
    this.覆盖状态 = 目标;
  }

  取待相位(目标) {
    if (this.待相位 === 无相位 || this.待相位状态 !== 目标) return 无相位;
    const 相位 = this.待相位;
    this.待相位 = 无相位;
    this.待相位状态 = '';
    return 相位;
  }

  推进层权重(dt) {
    const 目标 = 分层权重(this.覆盖状态 || this.基础状态);
    this.层权重 = Object.freeze({
      上半身覆盖: 权重平滑(this.层权重.上半身覆盖, 目标.上半身覆盖, dt, 权重趋近速率),
      上半身基础: 权重平滑(this.层权重.上半身基础, 目标.上半身基础, dt, 权重趋近速率),
      下半身: 完整权重
    });
    this.通道.上层覆盖.通道权重 = this.层权重.上半身覆盖;
    this.通道.上层基础.通道权重 = 是全身状态(this.基础状态) ? 完整权重 : this.层权重.上半身基础;
    this.通道.下层.通道权重 = 完整权重;
  }

  推进事件() {
    const 相位 = this.通道.下层.取相位();
    if (!相位) {
      this.最近事件 = { 脚步: false, 命中: false, 破门: false };
      this.上次相位 = 无相位;
      return;
    }
    if (!this.上次相位 || this.上次相位.状态 !== 相位.状态) {
      this.上次相位 = 相位;
      this.最近事件 = { 脚步: false, 命中: false, 破门: false };
      return;
    }
    const 判定 = 事件跨越(this.基础状态, this.上次相位.值, 相位.值);
    this.最近事件 = 判定;
    this.上次相位 = 相位;
    if (this.事件回调 && (判定.脚步 || 判定.命中 || 判定.破门)) this.事件回调({ ...判定, 状态: this.基础状态 });
  }

  更新(dt, 现在 = this.时钟, 上下文 = null) {
    const 步 = Math.max(0, Math.min(0.1, Number.isFinite(dt) ? dt : 0));
    this.时钟 = Math.max(this.时钟, 现在);
    if (上下文 && Number.isFinite(上下文.速度)) this.速度 = 上下文.速度;
    const 请求 = this.取请求状态(上下文);
    const 覆盖 = this.取覆盖状态(上下文, 请求, 步);
    let 基础 = 请求;
    if (是上半身覆盖状态(请求)) 基础 = this.基础状态;
    if (是上半身覆盖状态(基础)) 基础 = '待机';
    this.切换基础(基础, 上下文);
    this.切换覆盖(是全身状态(this.基础状态) ? '' : 覆盖);
    this.推进层权重(步);
    this.通道.下层.推进(步);
    this.通道.上层基础.推进(步);
    this.通道.上层覆盖.推进(步);
    this.推进事件();
    if (!this.保持名 || this.时钟 >= this.保持截止) this.保持名 = '';
    return this.取权重();
  }

  取权重() {
    return {
      状态: this.基础状态,
      覆盖状态: this.覆盖状态,
      上半身: { 名称: this.通道.上层基础.当前片段() || this.通道.上层覆盖.当前片段(), 权重: Number(this.通道.上层基础.权重合计().toFixed(3)), 分层权重: Number(this.层权重.上半身覆盖.toFixed(3)) },
      下半身: { 名称: this.通道.下层.当前片段(), 权重: Number(this.通道.下层.权重合计().toFixed(3)) },
      战斗: this.战斗信息,
      事件: this.最近事件
    };
  }

  当前状态() {
    return { 状态: this.基础状态, 覆盖状态: this.覆盖状态 };
  }
}
