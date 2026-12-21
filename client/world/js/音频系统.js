import { 创建合成音频资源, 创建引擎声部, 设置控制速率 } from './音频合成.js';
import { 创建事件音频资源, 播放事件音, 创建风声部 } from './音频事件.js';
import { 城市声源 } from './音频声源.js';
import { 城市声学 } from './音频声学.js';
import { 取岛屿边界纵坐标, 最近道路, 取街块 } from './城市配置.js';
import {
  判定地面材质, 事件分组, 分组增益, 脚步参数
} from '../../../shared/domain/手感参数.js';
import { 部件音效档 } from '../../../shared/domain/车辆损伤.js';
import { 惊呼概率, 闲聊间隔 } from '../../../shared/domain/动画分层.js';
import { 日志实例 } from '../../../shared/domain/日志.js';
import { 命中故障, 容错执行 } from './资产容错.js';
import { 写本地, 读本地, 记录静默异常 } from '../../../shared/domain/静默异常.js';

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const smooth = (param, value, now, time = 0.035, immediate = false) => {
  param.cancelScheduledValues(now);
  if (immediate) param.setValueAtTime(value, now);
  else param.setTargetAtTime(value, now, time);
};

const 音效分组 = new Set(['环境', '事件', '引擎']);

const 空间事件 = new Set(['footstep', 'talk', 'chatter', 'horn', 'signal', 'crash', 'gunshot', 'punch', 'reload', 'shell', 'door', 'enterVehicle', 'exitVehicle', 'brake', 'sirenNear', 'sirenFar']);

class SpatialEmitter {
  constructor(context, dry, reflections, acoustics, refDistance, height = 0, directional = false, wet = 1) {
    this.height = height;
    this.acoustics = acoustics;
    this.nextObstruction = 0;
    this.obstruction = 0;
    this.input = context.createGain();
    this.input.gain.value = 0;
    this.filter = context.createBiquadFilter();
    设置控制速率(this.filter.frequency, this.filter.detune, this.filter.Q, this.filter.gain);
    this.filter.type = 'lowpass';
    this.filter.Q.value = 0.5;
    this.panner = context.createPanner();
    设置控制速率(
      this.panner.positionX, this.panner.positionY, this.panner.positionZ,
      this.panner.orientationX, this.panner.orientationY, this.panner.orientationZ
    );
    this.panner.panningModel = 'HRTF';
    this.panner.distanceModel = 'inverse';
    this.panner.refDistance = refDistance;
    this.panner.rolloffFactor = 1.15;
    this.panner.maxDistance = 500;
    if (directional) {
      this.panner.coneInnerAngle = 120;
      this.panner.coneOuterAngle = 260;
      this.panner.coneOuterGain = 0.6;
    }
    this.direct = context.createGain();
    this.wet = context.createGain();
    this.wet.gain.value = wet;
    this.input.connect(this.filter).connect(this.panner);
    this.panner.connect(this.direct).connect(dry);
    this.panner.connect(this.wet).connect(reflections);
  }

  update(source, listener, now, range = 160, snap = false, immediate = false) {
    const y = source.y + this.height;
    const distance = Math.hypot(source.x - listener.x, y - listener.y, source.z - listener.z);
    smooth(this.panner.positionX, source.x, now, 0.035, snap);
    smooth(this.panner.positionY, y, now, 0.035, snap);
    smooth(this.panner.positionZ, source.z, now, 0.035, snap);
    if (this.panner.coneOuterAngle < 360 && Number.isFinite(source.heading)) {
      smooth(this.panner.orientationX, Math.sin(source.heading), now);
      smooth(this.panner.orientationZ, Math.cos(source.heading), now);
    }
    if (snap || now >= this.nextObstruction) {
      this.obstruction = this.acoustics.obstruction(source, listener, this.height);
      this.nextObstruction = now + 0.28 + (Math.abs(source.seed || 0) % 1) * 0.12;
    }
    const fade = clamp((range - distance) / (range * 0.3), 0, 1);
    smooth(this.input.gain, (source.gain ?? 1) * fade * fade * (3 - 2 * fade), now, 0.035, immediate);
    smooth(this.direct.gain, 1 - this.obstruction * 0.78, now, 0.12, immediate);
    const airCutoff = 1800 + 14000 * Math.exp(-distance / 70);
    smooth(this.filter.frequency, airCutoff * Math.pow(0.065, this.obstruction), now, 0.12, immediate);
    return distance;
  }

  dispose() {
    this.input.disconnect();
    this.filter.disconnect();
    this.panner.disconnect();
    this.direct.disconnect();
    this.wet.disconnect();
  }
}

const 事件空间 = {
  footstep: { 参考: 1.8, 距离: 22, 湿: 0.7 },
  talk: { 参考: 2, 距离: 30, 湿: 1 },
  chatter: { 参考: 2, 距离: 26, 湿: 1 },
  horn: { 参考: 8, 距离: 140, 湿: 1 },
  signal: { 参考: 1.8, 距离: 35, 湿: 0.6 },
  crash: { 参考: 6, 距离: 120, 湿: 0.9 },
  gunshot: { 参考: 3.5, 距离: 90, 湿: 0.8 },
  punch: { 参考: 1.6, 距离: 22, 湿: 0.55 },
  reload: { 参考: 1.6, 距离: 24, 湿: 0.6 },
  shell: { 参考: 1.2, 距离: 18, 湿: 0.5 },
  door: { 参考: 2.2, 距离: 32, 湿: 1.1 },
  enterVehicle: { 参考: 2.4, 距离: 34, 湿: 1 },
  exitVehicle: { 参考: 2.4, 距离: 34, 湿: 1 },
  brake: { 参考: 4, 距离: 70, 湿: 0.7 },
  sirenNear: { 参考: 9, 距离: 180, 湿: 1.2 },
  sirenFar: { 参考: 9, 距离: 220, 湿: 1.5 },
  mission: { 参考: 1, 距离: 40, 湿: 0.4 },
  pickup: { 参考: 1, 距离: 30, 湿: 0.4 }
};

const 细节音表 = {
  转向灯: { 距离: 12, 时长: 0.06, 频率: 1750, 类型: 'square', 音量: 0.16 },
  车窗: { 距离: 18, 时长: 0.6, 频率: 720, 类型: 'noise', 音量: 0.22 },
  爆胎: { 距离: 45, 时长: 0.38, 频率: 160, 类型: 'noise', 音量: 0.5 },
  玻璃碎: { 距离: 32, 时长: 0.5, 频率: 3600, 类型: 'noise', 音量: 0.34 },
  部件闷响: { 距离: 26, 时长: 0.3, 频率: 240, 类型: 'triangle', 音量: 0.34 }
};

class 城市音频系统 {
  constructor(simulation, { onStateChange = () => {} } = {}) {
    this.sources = new 城市声源(simulation);
    this.acoustics = new 城市声学(simulation.controllerManager);
    this.onStateChange = onStateChange;
    this.context = null;
    this.ready = false;
    this.disposed = false;
    this.supported = !!(globalThis.AudioContext || globalThis.webkitAudioContext);
    this.enabled = true;
    this.enabled = 读本地('nyc-sound') !== 'off';
    this.音效开 = true;
    this.音效开 = 读本地('leonida.sound') !== '0';
    const smallDevice = navigator.hardwareConcurrency <= 4 || matchMedia('(pointer: coarse)').matches;
    this.limits = smallDevice ? { motors: 6, sirens: 1, events: 5 } : { motors: 8, sirens: 2, events: 8 };
    this.motors = new Map();
    this.sirens = new Map();
    this.events = [];
    this.states = new WeakMap();
    this.conversations = new WeakMap();
    this.listener = { x: 0, y: 0, z: 0 };
    this.haveListener = false;
    this.accumulator = 0;
    if (this.室内环境部) {
      try { this.室内环境部.噪声.stop(); } catch (错误) { 记录静默异常('音频', '室内噪声停止失败', 错误, { 频控: 100 }); }
      this.室内环境部 = null;
    }
    this.混响设定 = null;
    this.室内环境 = null;
    this.lastHorn = -Infinity;
    this.collisionPairs = new WeakMap();
    this.collisionSequence = 0;
    this.collisionSystems = [simulation.controllerManager, simulation.trafficSystem];
    this.onCollision = (impact) => this.crash(impact);
    for (const system of this.collisionSystems) system.setCollisionListener?.(this.onCollision);
    this.motorParams = { speed: 0, load: 0, verticalSpeed: 0, doppler: 1, seed: 0 };
    this.windParams = { speed: 0, altitude: 0, night: 0, traffic: 0, enclosure: 0 };
    this.音量 = { ambient: 1, events: 1, vehicles: 1, people: 1, music: 0.7 };
    this.buses = {};
    this.室内 = false;
    this.时段 = 'golden';
    this.地面缓存 = new WeakMap();
    this.地面计数 = 0;
    this.警笛近 = false;
    this.统计 = { 闲聊: 0, 惊呼: 0, 惊呼尝试: 0, 任务提示: 0 };
    this.刹车时间 = -Infinity;
    this.闲聊时间 = -Infinity;
    this.应用设置 = (settings) => {
      if (!settings || typeof settings !== 'object') return;
      for (const key of ['ambient', 'events', 'vehicles', 'people', 'music']) {
        if (typeof settings[key] === 'number' && Number.isFinite(settings[key])) this.音量[key] = clamp(settings[key], 0, 1);
      }
      this.刷新分组增益();
    };
    try { this.应用设置(JSON.parse(读本地('leonida.audio') || '{}')); } catch (错误) { 记录静默异常('音频', '本地设置解析失败', 错误); }
    globalThis.addEventListener('leonida:audio-settings', event => this.应用设置(event.detail));
    globalThis.addEventListener('leonida:sound-set', event => {
      this.音效开 = event.detail !== false;
      写本地('leonida.sound', this.音效开 ? '1' : '0');
      this.刷新分组增益();
    });
    this.footPosition = { x: 0, y: 0, z: 0, seed: 0 };
    this.onGesture = (event) => {
      if (event.type === 'keydown' && (event.repeat || event.metaKey || event.ctrlKey || /INPUT|TEXTAREA|SELECT/.test(event.target?.tagName))) return;
      if (this.enabled) this.unlock();
    };
    this.onVisibility = () => {
      this.reset();
      if (document.hidden) this.suspend();
      else if (this.enabled && this.context) this.unlock();
    };
    document.addEventListener('pointerdown', this.onGesture, { passive: true });
    document.addEventListener('keydown', this.onGesture);
    document.addEventListener('visibilitychange', this.onVisibility);
  }

  刷新分组增益() {
    if (!this.context) return;
    const now = this.context.currentTime;
    const 用户 = { 环境: this.音量.ambient, 事件: this.音量.events, 引擎: this.音量.vehicles, 音乐: this.音量.music, 对白: this.音量.people };
    for (const 组 of Object.keys(this.buses)) {
      const 基础 = this.音效开 || !音效分组.has(组) ? 分组增益(组, 用户[组]) : 0;
      const 目标 = 组 === '引擎' ? 基础 * (1 - 0.3 * clamp(this.车况闷度 ?? 0, 0, 1)) : 基础;
      smooth(this.buses[组].gain, 目标, now, 0.08);
    }
  }

  分组(组) {
    return this.buses[组] ?? this.mix;
  }

  unlock() {
    if (!this.supported || !this.enabled || this.disposed || document.hidden) return;
    try {
      if (!this.context) this.initialize();
      if (this.context.state !== 'running') {
        this.context.resume().then(() => {
          if (!this.enabled || document.hidden || this.disposed) return this.suspend();
          this.onStateChange();
        }).catch((错误) => { 记录静默异常('音频', '恢复上下文失败', 错误, { 频控: 200 }); });
      }
    } catch (error) {
      记录静默异常('音频', '初始化失败', error);
      this.supported = false;
      this.context?.close().catch((错误) => { 记录静默异常('音频', '关闭上下文失败', 错误, { 频控: 200 }); });
      this.onStateChange();
    }
  }

  initialize() {
    const Context = globalThis.AudioContext || globalThis.webkitAudioContext;
    const context = this.context = new Context({ latencyHint: 'interactive' });
    const listener = context.listener;
    设置控制速率(
      listener.positionX, listener.positionY, listener.positionZ,
      listener.forwardX, listener.forwardY, listener.forwardZ,
      listener.upX, listener.upY, listener.upZ
    );
    this.resources = 创建事件音频资源(context, 创建合成音频资源(context));
    this.mix = context.createGain();
    this.compressor = context.createDynamicsCompressor();
    this.compressor.threshold.value = -16;
    this.compressor.knee.value = 12;
    this.compressor.ratio.value = 6;
    this.compressor.attack.value = 0.005;
    this.compressor.release.value = 0.22;
    this.master = context.createGain();
    this.master.gain.value = 0;
    this.mix.connect(this.compressor).connect(this.master).connect(context.destination);
    this.buses = {};
    for (const 组 of ['环境', '事件', '引擎', '音乐', '对白']) {
      const 总线 = context.createGain();
      总线.gain.value = 0;
      总线.connect(this.mix);
      this.buses[组] = 总线;
    }
    this.车况滤波 = context.createBiquadFilter();
    this.车况滤波.type = 'lowpass';
    this.车况滤波.frequency.value = 18000;
    this.车况滤波.Q.value = 0.7;
    this.buses['引擎'].disconnect();
    this.buses['引擎'].connect(this.车况滤波).connect(this.mix);
    this.车况风噪部 = context.createGain();
    this.车况风噪部.gain.value = 0;
    const 风噪源 = context.createBufferSource();
    风噪源.buffer = this.噪声缓冲();
    风噪源.loop = true;
    const 风噪滤波 = context.createBiquadFilter();
    风噪滤波.type = 'highpass';
    风噪滤波.frequency.value = 900;
    风噪源.connect(风噪滤波).connect(this.车况风噪部).connect(this.分组('事件'));
    try { 风噪源.start(); } catch (错误) { 记录静默异常('音频', '风噪启动失败', 错误, { 频控: 100 }); }
    this.风噪源 = 风噪源;
    this.reflections = context.createGain();
    this.reflections.gain.value = 0.02;
    this.reverb = context.createConvolver();
    this.reverb.normalize = false;
    this.reverb.buffer = this.resources.impulse;
    this.reflectionFilter = context.createBiquadFilter();
    设置控制速率(this.reflectionFilter.frequency, this.reflectionFilter.detune, this.reflectionFilter.Q, this.reflectionFilter.gain);
    this.reflectionFilter.type = 'lowpass';
    this.reflectionFilter.frequency.value = 2400;
    this.reflectionFilter.Q.value = 0.5;
    this.reflections.connect(this.reverb).connect(this.reflectionFilter).connect(this.分组('环境'));
    this.wind = 创建风声部(context, this.resources, this.分组('环境'));
    this.室内环境 = null;
    this.刷新分组增益();
    context.onstatechange = () => this.onStateChange();
  }

  setEnabled(enabled) {
    this.enabled = !!enabled;
    写本地('nyc-sound', this.enabled ? 'on' : 'off');
    if (this.enabled) this.unlock();
    else {
      this.reset();
      this.suspend();
    }
    this.onStateChange();
  }

  suspend() {
    if (!this.context || this.context.state === 'closed') return;
    return this.context.suspend().then(() => {
      if (this.enabled && !document.hidden && !this.disposed) this.unlock();
    }).catch((错误) => { 记录静默异常('音频', '挂起上下文失败', 错误, { 频控: 200 }); });
  }

  reset() {
    for (const pool of [this.motors, this.sirens]) {
      for (const slot of pool.values()) { slot.voice.dispose(); slot.emitter.dispose(); }
      pool.clear();
    }
    for (const event of this.events) { event.voice.dispose(true); event.emitter.dispose(); }
    this.events.length = 0;
    this.conversations = new WeakMap();
    this.states = new WeakMap();
    this.collisionPairs = new WeakMap();
    this.haveListener = false;
    this.accumulator = 0;
    this.车况闷度 = 0;
    this.车况风噪 = 0;
    if (this.车况风噪部) {
      try { this.车况风噪部.gain.cancelScheduledValues(this.context.currentTime); this.车况风噪部.gain.setValueAtTime(0, this.context.currentTime); } catch (错误) { 记录静默异常('音频', '车况风噪复位失败', 错误, { 频控: 100 }); }
    }
    if (this.master) {
      this.master.gain.cancelScheduledValues(this.context.currentTime);
      this.master.gain.setValueAtTime(0, this.context.currentTime);
    }
  }

  state(source, now) {
    let state = this.states.get(source.id);
    if (!state) {
      const hash = Math.sin(source.seed * 127.1 + 311.7) * 43758.5453;
      const variation = hash - Math.floor(hash);
      state = { variation, phase: source.phase, grounded: source.grounded, x: source.x, z: source.z,
        signal: now + variation, horn: now + 8 + variation * 13, stopped: 0, stepSequence: 0, warning: false, warned: -Infinity,
        近层: false, 近层时间: -Infinity, 远层时间: now + variation * 2 };
      this.states.set(source.id, state);
    }
    return state;
  }

  地面材质(位置) {
    if (this.室内) return '室内地板';
    const 岸 = 取岛屿边界纵坐标(位置.z);
    const 在水面 = !(位置.x > 岸.westX && 位置.x < 岸.eastX) || 位置.y < -0.4;
    const 海岸距离 = Math.min(位置.x - 岸.westX, 岸.eastX - 位置.x);
    const 最近 = 最近道路(位置.x, 位置.z, 30)[0];
    const 街区 = 取街块(位置.x, 位置.z);
    return 判定地面材质({
      在水面, 在室内: false, 公园: !!(街区 && 街区.park),
      路面距离: 最近 ? 最近.dist : Infinity,
      路面半宽: 最近 ? 最近.road.width * 0.5 : 0,
      人行道宽: 最近 ? (最近.road.sidewalk ?? 5) : 0,
      海岸距离: Number.isFinite(海岸距离) ? 海岸距离 : Infinity
    });
  }

  更新室内环境音(now) {
    if (!this.context || !this.resources?.noise) return;
    const 种类 = this.室内环境;
    const 目标 = 种类 ? (种类 === '酒吧' ? 0.05 : 种类 === '夜店' ? 0.062 : 种类 === '拳馆' ? 0.045 : 种类 === '温室' ? 0.036 : 0.03) : 0;
    if (!this.室内环境部) {
      if (目标 <= 0) return;
      const 噪声 = this.context.createBufferSource();
      噪声.buffer = this.resources.noise;
      噪声.loop = true;
      const 滤波 = this.context.createBiquadFilter();
      滤波.type = 种类 === '夜店' || 种类 === '酒吧' ? 'lowpass' : 'bandpass';
      滤波.frequency.value = 种类 === '夜店' ? 240 : 种类 === '酒吧' ? 520 : 种类 === '温室' ? 1800 : 900;
      滤波.Q.value = 0.7;
      const 增益 = this.context.createGain();
      增益.gain.value = 0;
      噪声.connect(滤波).connect(增益).connect(this.分组('环境'));
      噪声.start(now);
      this.室内环境部 = { 噪声, 滤波, 增益 };
    }
    smooth(this.室内环境部.增益.gain, 目标, now, 0.6);
  }

  取材质(源, now) {
    const 键 = 源.id;
    if (!键 || (typeof 键 !== 'object' && typeof 键 !== 'function')) return '水泥';
    let 条目 = this.地面缓存.get(键);
    if (!条目 || now >= 条目.到期) {
      if (!条目 && ++this.地面计数 > 96) this.地面计数 = 0;
      条目 = { 材质: this.地面材质({ x: 源.x, y: 源.y, z: 源.z }), 到期: now + 0.32 };
      this.地面缓存.set(键, 条目);
    }
    return 条目.材质;
  }

  设置室内(在室内) {
    const 值 = !!在室内;
    if (值 !== this.室内 && this.ready) this.emit('door', { id: this.listener, x: this.listener.x, y: this.listener.y, z: this.listener.z, seed: ++this.collisionSequence }, { 开: 值, intensity: 0.9, priority: true });
    this.室内 = 值;
  }

  设置混响环境(环境, 体积立方米) {
    const 体 = Number.isFinite(体积立方米) && 体积立方米 > 0 ? 体积立方米 : 0;
    const 基准 = 环境 === '隧道' ? 0.34 : 环境 === '室内' ? 0.2 : 环境 === '窄巷' ? 0.12 : 环境 === '水下' ? 0.42 : 0;
    const 体积增益 = 环境 === '街面' || 环境 === '窄巷' || 环境 === '水下' ? 0 : Math.min(0.14, Math.max(0, (体 - 120) / 2200));
    this.混响设定 = { 增益: 基准 + 体积增益, 低通: 环境 === '水下' ? 780 : 环境 === '隧道' ? 2300 : Math.max(1800, 3400 - 体 * 0.16) };
  }

  设置室内环境(种类) {
    if (种类 === this.室内环境) return;
    this.室内环境 = 种类;
  }

  设置时段(时段) {
    if (typeof 时段 === 'string' && 时段 !== this.时段) {
      this.时段 = 时段;
    }
  }

  updateConversations(people, now) {
    for (const source of people) {
      const pair = source.conversation;
      if (!pair || pair.a !== source.id || pair.a.conversation !== pair || pair.b.conversation !== pair) continue;
      const partner = people.find(person => person.id === pair.b && person.conversation === pair);
      if (!partner || source.speed > 0.15 || partner.speed > 0.15) continue;
      let state = this.conversations.get(pair);
      if (!state) {
        state = { reply: false, sequence: 0, next: now + 0.3 };
        this.conversations.set(pair, state);
      }
      if (now < state.next) continue;
      const speaker = state.reply ? partner : source;
      if (this.emit('talk', speaker, { intensity: 0.3, seed: speaker.seed + state.sequence, voiceSeed: speaker.seed })) {
        const voice = this.events[this.events.length - 1].voice;
        const pause = 0.35 + (Math.sin(speaker.seed * 53 + state.sequence * 17.13) * 0.5 + 0.5) * 0.75;
        state.next = voice.endTime + pause;
        state.reply = !state.reply;
        state.sequence++;
      } else {
        state.next = now + 0.5;
      }
    }
  }

  updatePool(pool, candidates, limit, now, dt, siren = false) {
    for (const slot of pool.values()) slot.selected = false;
    let count = 0;
    for (const source of candidates) {
      if (++count > limit) break;
      let slot = pool.get(source.id);
      if (!slot) {
        if (pool.size >= limit) continue;
        const emitter = new SpatialEmitter(this.context, this.分组(siren ? '环境' : '引擎'), this.reflections, this.acoustics,
          siren ? 9 : source.kind === 'helicopter' ? 12 : 4, siren ? 0.9 : 0, siren, siren ? 1.4 : 1);
        let voice = null;
        try {
          voice = 创建引擎声部(this.context, this.resources, siren ? 'siren' : source.kind, emitter.input);
        } catch (错误) {
          记录静默异常('音频', '引擎音源不可用', 错误, { 字段: { 类型: source.kind } });
        }
        if (!voice) continue;
        slot = { emitter, voice, distance: 0, x: source.x, y: source.y, z: source.z, fresh: true, 上一速度: 0 };
        pool.set(source.id, slot);
      }
      slot.selected = true;
      slot.retire = 0;
      const jumped = Math.hypot(source.x - slot.x, source.y - slot.y, source.z - slot.z) > 35;
      const range = source.range;
      const distance = slot.emitter.update({ ...source, 音量: 1 }, this.listener, now, range, slot.fresh || jumped);
      const radial = slot.fresh || jumped ? 0 : clamp((distance - slot.distance) / dt, -60, 60);
      const params = this.motorParams;
      params.speed = source.speed;
      params.load = source.load;
      params.verticalSpeed = source.verticalSpeed;
      params.seed = source.seed;
      params.doppler = clamp(343 / (343 + radial), 0.85, 1.18);
      slot.voice.update(params, now);
      if (!siren && source.player) this.检测刹车(source, slot, dt, now);
      slot.distance = distance;
      slot.x = source.x; slot.y = source.y; slot.z = source.z;
      slot.fresh = false;
    }
    for (const [id, slot] of pool) {
      if (slot.selected) continue;
      if (!slot.retire) {
        smooth(slot.emitter.input.gain, 0, now, 0.025);
        slot.retire = now + 0.12;
      } else if (now >= slot.retire) {
        slot.voice.dispose(); slot.emitter.dispose(); pool.delete(id);
      }
    }
  }

  检测刹车(source, slot, dt, now) {
    const 速度 = Math.abs(source.speed);
    const 减速度 = (slot.上一速度 - 速度) / Math.max(dt, 0.001);
    slot.上一速度 = 速度;
    if (速度 < 7 || 减速度 < 12 || now - this.刹车时间 < 0.55) return;
    this.刹车时间 = now;
    this.emit('brake', { id: source.id, x: source.x, y: source.y, z: source.z, seed: ++this.collisionSequence }, { intensity: clamp(减速度 / 26, 0.35, 1), speed: 速度 });
  }

  更新警笛分层(candidates, now) {
    const 近层数 = this.limits.sirens;
    for (let i = 0; i < candidates.length; i++) {
      const source = candidates[i];
      const 距 = Math.hypot(source.x - this.listener.x, source.y - this.listener.y, source.z - this.listener.z);
      const state = this.state(source, now);
      if (i < 近层数) {
        if (!state.近层 && 距 < 88 && now - state.近层时间 > 4) {
          state.近层时间 = now;
          this.emit('sirenNear', source, { intensity: 0.85, priority: true });
        }
        state.近层 = true;
        continue;
      }
      state.近层 = false;
      if (距 < 90 || 距 > 220) continue;
      if (now < state.远层时间) continue;
      state.远层时间 = now + 1.9 + state.variation * 0.9;
      this.emit('sirenFar', source, { intensity: clamp((220 - 距) / 130, 0.25, 1) });
    }
  }

  更新闲聊(people, now) {
    if (now < this.闲聊时间) return;
    const 候选 = people.filter(人 => 人.id !== this.玩家标识 && !人.conversation && Math.hypot(人.x - this.listener.x, 人.z - this.listener.z) < 14);
    if (候选.length < 1) return;
    const 说者 = 候选[Math.floor(Math.abs(Math.sin(now * 3.7 + 候选[0].seed)) * 候选.length) % 候选.length];
    if (!说者) return;
    const 距离 = Math.hypot(说者.x - this.listener.x, 说者.z - this.listener.z);
    const 音高 = this.警笛近 ? Math.min(0.999, Math.abs(Math.sin(说者.seed * 7.1)) * 0.5 + 0.5) : Math.abs(Math.sin(说者.seed * 7.1));
    if (this.emit('chatter', 说者, { intensity: 0.8, seed: 说者.seed + Math.floor(now), tier: 音高 })) {
      this.统计.闲聊 += 1;
      this.闲聊时间 = now + 闲聊间隔(距离, this.警笛近);
    } else {
      this.闲聊时间 = now + 0.9;
    }
  }

  惊动附近行人(位置, 强度 = 1) {
    if (!this.ready || !this.context || this.context.state !== 'running' || !this.haveListener) return;
    const 现刻 = this.context.currentTime;
    const 人 = this.sources.people.items;
    let 发出 = 0;
    for (let i = 0; i < 人.length; i++) {
      const 人项 = 人[i];
      if (!人项?.id || 人项.id === this.玩家标识) continue;
      const 距离 = Math.hypot(人项.x - 位置.x, 人项.z - 位置.z);
      const 概率 = 惊呼概率(距离);
      if (概率 <= 0) continue;
      this.统计.惊呼尝试 += 1;
      if (Math.abs(Math.sin((人项.seed || 0) * 91.7 + 现刻 * 13.3)) > 概率 * 1.9) continue;
      if (this.emit('chatter', { ...人项, seed: (人项.seed || 0) + 17 }, { intensity: 0.55 + 0.45 * 强度, seed: (人项.seed || 0) + Math.floor(现刻), tier: 0.86 + Math.random() * 0.14 })) {
        this.统计.惊呼 += 1;
        发出 += 1;
        if (发出 >= 3) break;
      }
    }
  }

  removeEvent(index) {
    const event = this.events[index];
    event.voice.dispose(true);
    event.emitter.dispose();
    this.events.splice(index, 1);
  }

  emit(kind, source, options = {}) {
    if (!this.context || !this.ready || this.context.state !== 'running') return false;
    const now = this.context.currentTime;
    const crash = kind === 'crash';
    const severity = clamp(options.severity ?? options.intensity ?? 1, 0, 1);
    const 空间 = 事件空间[kind] ?? 事件空间.footstep;
    const ref = crash ? 4 + severity * 8 : 空间.参考;
    const range = crash ? 50 + severity * 110 : 空间.距离;
    if (Math.hypot(source.x - this.listener.x, source.y - this.listener.y, source.z - this.listener.z) > range) return false;
    if (crash || options.priority) {
      for (let i = this.events.length - 1; i >= 0; i--) {
        if (now >= this.events[i].voice.endTime) this.removeEvent(i);
      }
      let crashes = 0, weakest = -1;
      for (let i = 0; i < this.events.length; i++) {
        const event = this.events[i];
        if (event.kind !== 'crash') continue;
        crashes++;
        if (weakest < 0 || event.severity < this.events[weakest].severity) weakest = i;
      }
      if (crash && crashes >= Math.min(3, this.limits.events)) {
        if (severity <= this.events[weakest].severity) return false;
        this.removeEvent(weakest);
      }
      if (this.events.length >= this.limits.events) {
        let background = this.events.findIndex(event => event.kind !== 'crash' && event.kind !== 'horn');
        if (background < 0 && options.priority) background = 0;
        if (background < 0) return false;
        this.removeEvent(background);
      }
    }
    if (this.events.length >= this.limits.events) return false;
    const 总线名 = 空间事件.has(kind) ? 事件分组(kind) : '事件';
    const emitter = new SpatialEmitter(this.context, this.分组(总线名), this.reflections, this.acoustics,
      ref, kind === 'talk' ? 1.5 : 0, kind === 'horn', 空间.湿);
    emitter.update({ ...source, 音量: 1 }, this.listener, now, range, true, crash);
    const 注入失败 = 命中故障('音频');
    const voice = 容错执行({
      名称: kind,
      模块: '音频',
      执行: () => {
        if (注入失败) throw new Error('音源解码失败');
        return 播放事件音(this.context, this.resources, kind, emitter.input, { seed: source.seed, ...options });
      }
    });
    if (!voice) {
      emitter.dispose();
      if (注入失败) 日志实例().警告('音频', '音源解码失败已跳过', { 音源: kind });
      return false;
    }
    this.统计[kind] = (this.统计[kind] ?? 0) + 1;
    this.events.push({ kind, voice, emitter, id: source.id, range, severity, position: { ...source }, follow: kind === 'talk' || kind === 'horn' || kind === 'chatter' });
    return true;
  }

  单次(kind, 位置, options = {}) {
    if (!this.context || !this.ready || this.context.state !== 'running' || !this.haveListener) return false;
    const 点 = 位置 && Number.isFinite(位置.x) && Number.isFinite(位置.z) ? 位置 : this.listener;
    return this.emit(kind, { id: 位置?.id ?? null, x: 点.x, y: 点.y ?? this.listener.y, z: 点.z, seed: ++this.collisionSequence }, { intensity: options.intensity ?? 1, ...options });
  }

  换弹(实体) {
    if (!实体?.position) return false;
    return this.单次('reload', { x: 实体.position.x, y: 实体.position.y + 1.2, z: 实体.position.z, id: 实体 }, { priority: true });
  }

  噪声缓冲() {
    if (this.细节噪声) return this.细节噪声;
    const 长 = Math.floor(this.context.sampleRate * 0.5);
    const 缓冲 = this.context.createBuffer(1, 长, this.context.sampleRate);
    const 数据 = 缓冲.getChannelData(0);
    for (let 序 = 0; 序 < 长; 序++) 数据[序] = Math.random() * 2 - 1;
    this.细节噪声 = 缓冲;
    return 缓冲;
  }

  细节音(类型, 位置, 选项 = {}) {
    const 参数 = 细节音表[类型];
    if (!参数) return false;
    if (!this.context || !this.ready || !this.enabled || this.context.state !== 'running') return false;
    const now = this.context.currentTime;
    const 强度 = clamp(Number(选项?.强度) || 1, 0.05, 1);
    const 增益 = this.context.createGain();
    const 滤波 = this.context.createBiquadFilter();
    const 点 = 位置 && Number.isFinite(位置.x) && Number.isFinite(位置.z) ? 位置 : null;
    const 输出 = 增益;
    let 音源 = null;
    滤波.type = 参数.类型 === 'noise' ? 'bandpass' : 'lowpass';
    滤波.frequency.setValueAtTime(参数.频率, now);
    滤波.Q.value = 参数.类型 === 'noise' ? 1.1 : 0.7;
    增益.gain.setValueAtTime(0, now);
    增益.gain.linearRampToValueAtTime(参数.音量 * 强度, now + 0.008);
    增益.gain.exponentialRampToValueAtTime(0.0001, now + 参数.时长);
    if (参数.类型 === 'noise') {
      const 缓冲源 = this.context.createBufferSource();
      缓冲源.buffer = this.噪声缓冲();
      缓冲源.playbackRate.value = 0.8 + Math.random() * 0.4;
      滤波.frequency.exponentialRampToValueAtTime(Math.max(120, 参数.频率 * 0.35), now + 参数.时长);
      音源 = 缓冲源;
    } else {
      const 振荡 = this.context.createOscillator();
      振荡.type = 参数.类型;
      振荡.frequency.setValueAtTime(参数.频率, now);
      振荡.frequency.exponentialRampToValueAtTime(Math.max(90, 参数.频率 * 0.62), now + 参数.时长);
      音源 = 振荡;
    }
    音源.connect(滤波).connect(增益);
    if (点) {
      const 声像 = this.context.createPanner();
      声像.panningModel = 'HRTF';
      声像.distanceModel = 'inverse';
      声像.refDistance = 2.4;
      声像.rolloffFactor = 1.2;
      声像.maxDistance = 200;
      if (Number.isFinite(声像.positionX?.value)) {
        声像.positionX.value = 点.x;
        声像.positionY.value = Number.isFinite(点.y) ? 点.y : 1;
        声像.positionZ.value = 点.z;
      } else if (typeof 声像.setPosition === 'function') {
        声像.setPosition(点.x, Number.isFinite(点.y) ? 点.y : 1, 点.z);
      }
      输出.connect(声像).connect(this.分组('事件'));
    } else {
      输出.connect(this.分组('事件'));
    }
    音源.onended = () => {
      try { 增益.disconnect(); } catch (错误) { 记录静默异常('音频', '音源断开失败', 错误, { 频控: 200 }); }
      try { 滤波.disconnect(); } catch (错误) { 记录静默异常('音频', '音源断开失败', 错误, { 频控: 200 }); }
    };
    音源.start(now);
    音源.stop(now + 参数.时长 + 0.02);
    this.统计.细节音 = (this.统计.细节音 ?? 0) + 1;
    return true;
  }

  部件损毁(部件, 位置) {
    const 类型 = 部件 === '轮胎' ? '爆胎' : 部件 === '玻璃' ? '玻璃碎' : 部件 === '引擎' ? '部件闷响' : '部件闷响';
    return this.细节音(类型, 位置 ?? null, { 强度: 0.9 });
  }

  设置本车车况(车况) {
    const 音效 = 部件音效档(车况?.部件 ?? 车况 ?? {});
    this.车况闷度 = 音效.发动机闷度;
    this.车况风噪 = 音效.风噪;
    if (!this.context || this.context.state !== 'running') return;
    const now = this.context.currentTime;
    if (this.车况滤波) {
      smooth(this.车况滤波.frequency, 18000 - 音效.发动机闷度 * 13500, now, 0.12);
      smooth(this.车况滤波.Q, 0.7 + 音效.发动机闷度 * 2.4, now, 0.12);
    }
    if (this.车况风噪部) smooth(this.车况风噪部.gain, 音效.风噪 * 0.09, now, 0.2);
    this.刷新分组增益();
  }

  弹壳(位置) {
    return this.单次('shell', { x: 位置.x, y: 位置.y, z: 位置.z }, { intensity: 0.9 });
  }

  开门(开, 位置) {
    return this.单次('door', { x: 位置.x, y: 位置.y, z: 位置.z }, { 开, intensity: 0.9, priority: true });
  }

  载具切换(离开, 进入) {
    const 两轮 = ['cyclist', 'bicycle'];
    const 有车 = 模式 => 模式 === 'car' || 模式 === 'helicopter' || 模式 === 'boat' || 两轮.includes(模式);
    if (有车(离开) && !有车(进入)) return this.单次('exitVehicle', this.listener, { intensity: 0.9, priority: true });
    if (!有车(离开) && 有车(进入)) return this.单次('enterVehicle', this.listener, { intensity: 0.9, priority: true });
    return false;
  }

  任务完成() {
    return this.单次('mission', this.listener, { intensity: 1 });
  }

  拾取(位置) {
    return this.单次('pickup', 位置 ?? this.listener, { intensity: 1 });
  }

  crash(impact) {
    if (!this.ready || !this.enabled || !this.haveListener || this.context?.state !== 'running' || document.hidden) return false;
    const { a, b, x, y, z, speed } = impact;
    if (!a || !b || typeof a !== 'object' || typeof b !== 'object' || a === b
      || !Number.isFinite(x) || !Number.isFinite(y) || !Number.isFinite(z) || !Number.isFinite(speed) || speed <= 0.5) return false;
    if (Math.hypot(x - this.listener.x, y - this.listener.y, z - this.listener.z) > 160) return false;
    const now = this.context.currentTime;
    let contacts = this.collisionPairs.get(a);
    if (!contacts) this.collisionPairs.set(a, contacts = new WeakMap());
    let contact = contacts.get(b);
    if (!contact) {
      contact = { last: -Infinity, played: -Infinity, horn: -Infinity, speed: 0 };
      contacts.set(b, contact);
      let reverse = this.collisionPairs.get(b);
      if (!reverse) this.collisionPairs.set(b, reverse = new WeakMap());
      reverse.set(a, contact);
    }
    const separated = now - contact.last > 0.3;
    contact.last = now;
    const player = this.sources.controllers.getActiveEntity();
    const vehicle = impact.kind === 'vehicle' ? a === player ? b : b === player ? a : null : null;
    let honked = false;
    if (vehicle && separated && now - contact.horn > 1.5) {
      honked = this.emit('horn', { id: vehicle, x: vehicle.x, y: 0.7, z: vehicle.z,
        heading: vehicle.yaw + vehicle.yawOffset, seed: ++this.collisionSequence },
      { intensity: 0.8, when: now + 0.12, priority: true });
      if (honked) contact.horn = this.lastHorn = now;
    }
    if (speed < 0.8 || now - contact.played < 0.18
      || (!separated && contact.speed > 0 && speed <= Math.max(4, contact.speed * 1.8))) return honked;
    const light = a.type === 'cyclist' || b.type === 'cyclist';
    const soft = impact.kind === 'pedestrian';
    const severity = clamp((speed - 0.8) / 22, 0, 1) * (soft ? 0.3 : light ? 0.65 : 1);
    const intensity = (0.12 + 0.88 * Math.sqrt(severity)) * (soft ? 0.85 : light ? 0.7 : 1);
    if (!this.emit('crash', { id: a, x, y, z, seed: ++this.collisionSequence }, { severity, intensity })) return honked;
    contact.played = now;
    contact.speed = speed;
    return true;
  }

  honk(entity, 选项 = {}) {
    if (!this.ready || !this.enabled || this.context?.state !== 'running' || entity?.type !== 'car') return;
    const now = this.context.currentTime;
    if (now - this.lastHorn < 0.8) return;
    const 强度值 = Number(选项?.强度);
    const 强度 = Number.isFinite(强度值) ? Math.max(0.1, Math.min(1, 强度值)) : 0.7;
    if (this.emit('horn', { id: entity, ...entity.position, heading: entity.heading, seed: 4 }, { intensity: 强度 })) this.lastHorn = now;
  }

  拳头(entity) {
    if (!this.ready || !this.enabled || this.context?.state !== 'running' || !entity?.position) return;
    const position = entity.position;
    if (![position.x, position.y, position.z].every(Number.isFinite)) return;
    this.emit('punch', { id: entity, x: position.x, y: position.y + 1.2, z: position.z, seed: ++this.collisionSequence }, { intensity: 0.7 });
  }

  gunshot(entity) {
    if (!this.ready || !this.enabled || this.context?.state !== 'running' || !entity?.position) return;
    const position = entity.position;
    if (![position.x, position.y, position.z].every(Number.isFinite)) return;
    this.emit('gunshot', { id: entity, x: position.x, y: position.y + 1.3, z: position.z, seed: ++this.collisionSequence }, { intensity: 0.9, priority: true });
    this.惊动附近行人(position, 1);
  }

  update(dt, elapsed, camera, night = false, environment = {}) {
    if (!this.ready || !this.enabled || this.context?.state !== 'running' || document.hidden) return;
    this.accumulator += dt;
    if (this.accumulator < 0.1) return;
    dt = Math.min(this.accumulator, 0.25);
    this.accumulator %= 0.1;
    const now = this.context.currentTime;
    const position = camera.position;
    if (this.haveListener && Math.hypot(position.x - this.listener.x, position.y - this.listener.y, position.z - this.listener.z) > 60) this.reset();
    this.listener.x = position.x; this.listener.y = position.y; this.listener.z = position.z;
    camera.updateMatrixWorld();
    const m = camera.matrixWorld.elements;
    const listener = this.context.listener;
    if (listener.positionX) {
      const values = [position.x, position.y, position.z, -m[8], -m[9], -m[10], m[4], m[5], m[6]];
      const params = [listener.positionX, listener.positionY, listener.positionZ, listener.forwardX, listener.forwardY,
        listener.forwardZ, listener.upX, listener.upY, listener.upZ];
      for (let i = 0; i < params.length; i++) {
        if (this.haveListener) smooth(params[i], values[i], now, 0.025);
        else params[i].setValueAtTime(values[i], now);
      }
    } else {
      listener.setPosition(position.x, position.y, position.z);
      listener.setOrientation(-m[8], -m[9], -m[10], m[4], m[5], m[6]);
    }
    this.haveListener = true;
    this.acoustics.update(this.listener, now);
    const enclosure = this.acoustics.enclosure;
    const 混响 = this.混响设定;
    const 混响增益 = Math.max(enclosure * 0.22, 混响 ? 混响.增益 : 0);
    const 混响低通 = 混响 ? Math.min(2400 + enclosure * 3400, Math.max(760, 混响.低通)) : 2400 + enclosure * 3400;
    smooth(this.reflections.gain, 0.02 + 混响增益, now, 0.4);
    smooth(this.reflectionFilter.frequency, 混响低通, now, 0.4);
    this.更新室内环境音(now);
    smooth(this.master.gain, 0.8, now, 0.12);
    const sources = this.sources.collect(this.listener, elapsed);
    this.玩家标识 = this.sources.controllers.getActiveEntity();
    for (let i = this.events.length - 1; i >= 0; i--) {
      const event = this.events[i];
      if (now >= event.voice.endTime) {
        this.removeEvent(i);
      } else {
        const pair = event.position.conversation;
        if (pair && (pair.a.conversation !== pair || pair.b.conversation !== pair)) {
          event.voice.dispose();
          event.follow = false;
        }
        const source = event.follow && (sources.motors.find(s => s.id === event.id) || sources.people.find(s => s.id === event.id));
        if (source) Object.assign(event.position, source);
        else if (event.kind === 'horn' && event.id.edge) {
          event.position.x = event.id.x;
          event.position.z = event.id.z;
          event.position.heading = event.id.yaw + event.id.yawOffset;
        }
        event.emitter.update({ ...event.position, 音量: 1 }, this.listener, now, event.range);
      }
    }
    this.updatePool(this.motors, sources.motors, this.limits.motors, now, dt);
    this.updatePool(this.sirens, sources.sirens, this.limits.sirens, now, dt, true);
    this.更新警笛分层(sources.sirens, now);
    this.警笛近 = sources.sirens.some(源 => Math.hypot(源.x - this.listener.x, 源.z - this.listener.z) < 80);
    for (const source of sources.people) {
      const state = this.state(source, now);
      const moved = Math.hypot(source.x - state.x, source.z - state.z);
      if (source.grounded && moved < 3 && Number.isFinite(state.phase)) {
        const 材质 = this.取材质(source, now);
        const 参数 = 脚步参数(材质);
        for (let foot = 0; foot < 2; foot++) {
          const offset = foot * 0.5;
          const planted = (source.phase + offset) % 1 < (state.phase + offset) % 1;
          if ((planted && source.speed > 0.2) || (!state.grounded && foot === 0)) {
            const position = this.footPosition;
            position.x = foot ? source.rightX : source.leftX;
            position.y = foot ? source.rightY : source.leftY;
            position.z = foot ? source.rightZ : source.leftZ;
            position.seed = source.seed;
            this.emit('footstep', position, { intensity: (source.speed > 3 ? 0.65 : 0.4) * 参数.音量, 材质,
              seed: source.seed + state.stepSequence++, speed: source.speed });
          }
        }
      }
      state.phase = source.phase; state.grounded = source.grounded;
      state.x = source.x; state.z = source.z;
    }
    this.updateConversations(sources.people, now);
    this.更新闲聊(sources.people, now);
    for (const source of sources.signals) {
      const state = this.state(source, now);
      if (state.walk !== source.walk) {
        if (state.walk !== undefined) {
          for (let i = this.events.length - 1; i >= 0; i--) {
            const event = this.events[i];
            if (event.kind !== 'signal' || event.id !== source.id) continue;
            this.removeEvent(i);
          }
        }
        state.walk = source.walk;
        state.signal = now;
      }
      if (now + 0.12 >= state.signal) {
        const when = Math.max(now, state.signal);
        this.emit('signal', source, { walk: source.walk, intensity: 0.28, when });
        state.signal = when + (source.walk ? 0.5 : 1);
      }
    }
    for (const source of sources.motors) {
      if (source.player || source.kind === 'helicopter' || source.kind === 'cyclist') continue;
      const state = this.state(source, now);
      if (source.warning && !state.warning && now - state.warned > 2) {
        if (this.emit('horn', source, { intensity: 0.8, priority: true })) state.warned = this.lastHorn = now;
      }
      state.warning = source.warning;
      state.stopped = source.blocked ? state.stopped + dt : 0;
      if (state.stopped > 4 && now > state.horn && now - this.lastHorn > 3) {
        if (this.emit('horn', source, { intensity: 0.55 })) {
          state.horn = now + 18 + state.variation * 15;
          this.lastHorn = now;
        }
      }
    }
    Object.assign(this.windParams, { speed: Math.min(sources.motion, 50), altitude: position.y, traffic: sources.traffic, night: night ? 1 : 0, enclosure, weather: environment.weather ?? 0, coastal: environment.coastal ?? 0 });
    this.wind.update(this.windParams, now);
  }

  dispose() {
    this.disposed = true;
    for (const system of this.collisionSystems) system.setCollisionListener?.(null);
    document.removeEventListener('pointerdown', this.onGesture);
    document.removeEventListener('keydown', this.onGesture);
    document.removeEventListener('visibilitychange', this.onVisibility);
    this.reset();
    this.wind?.dispose(true);
    for (const node of [this.mix, this.compressor, this.master, this.reflections, this.reverb, this.reflectionFilter, ...Object.values(this.buses)]) node?.disconnect();
    if (this.context) {
      this.context.onstatechange = null;
      this.context.close().catch((错误) => { 记录静默异常('音频', '销毁上下文失败', 错误, { 频控: 200 }); });
    }
  }
}

export { 城市音频系统 };
