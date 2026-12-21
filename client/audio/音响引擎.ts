import {
  音频采样率, 默认主音量, 总线默认增益, 总线表, 设置字段映射, 压缩器参数, 限幅器参数, 空间参数,
  脚步材质表, 脚步力度表, 脚步随机, 武器声音表, 命中声音表, 环境时段表, 环境合成, 人群合成,
  警笛参数表, 警笛混音, 载具声型映射, 载具默认声型, 电台混音, 载具混音,
  声部上限表, 声部优先级表, 脚步步幅米, 脚步最小速度, 混响交叉秒, 环境交叉秒, 环境底噪增益,
  人群底噪增益, 脚步混响发送, 枪声混响发送, 人声混响发送, 载具混响发送, 警笛混响发送,
  混响表, 参数平滑秒, 停止淡出秒, 音频声道数, 水下滤波赫兹, 空气滤波赫兹,
  type 混响环境, type 脚步材质, type 脚步力度, type 落地种类, type 命中表面, type 时段,
  type 载具声型, type 总线名
} from './合成参数.js';
import { 生成脉冲响应, 混响湿声增益, type 脉冲响应 } from './合成/混响.js';
import {
  生成脚步, 生成落地, 选择脚步材质, 脚步音高倍率, type 地面情境
} from './合成/脚步.js';
import { 生成枪声, 生成命中 } from './合成/枪声.js';
import { 生成引擎环路, 生成轮胎摩擦, 生成鸣笛, 生成碰撞, 生成刹车, 生成警笛, 生成水花, 转速到层, type 转速层 } from './合成/载具.js';
import { 生成城市底噪, 生成室内底噪, 生成人群环境, type 天气 } from './合成/环境.js';
import { 生成说话 } from './合成/共振峰.js';
import { 生成切台噪声 } from './合成/音乐.js';
import { 声部池 } from './声部池.js';
import { 空间增益, 多普勒倍率 } from './空间.js';
import { 生成电台节目, 取电台定义, 循环电台, 电台编号, type 电台节目 } from './电台.js';
import { 判定地面材质, type 地面材质 } from '../../shared/domain/手感参数.js';
import { 夹取 } from './合成/随机.js';
import { 记录静默异常, 读本地 } from '../../shared/domain/静默异常.js';

export type 三维 = { x: number; y: number; z: number };

export type 道路信息 = Readonly<{
  路面距离: number;
  路面半宽: number;
  人行道宽: number;
  公园: boolean;
  在水面: boolean;
  海岸距离: number;
}>;

export type 实体源 = {
  position?: 三维;
  speed?: number;
  heading?: number;
  type?: string;
  车辆型号?: string;
  jumping?: boolean;
  y?: number;
};

export type 控制器源 = {
  getActiveEntity?(): 实体源 | null;
  activeMode?: string;
  keys?: Record<string, number>;
};

export type 相机源 = {
  position?: 三维;
  matrixWorld?: { elements: ArrayLike<number> };
};

export type 音响依赖 = Readonly<{
  控制器?: 控制器源 | null;
  交通?: unknown;
  道路信息?: ((x: number, z: number) => 道路信息 | null) | null;
}>;

type 一次性声部 = Readonly<{
  源: AudioBufferSourceNode;
  增益: GainNode;
  声像: PannerNode;
  湿声: GainNode;
  键: string;
  类别: string;
}>;

type 载具声部 = {
  键: string;
  声型: 载具声型;
  层源: Record<转速层, AudioBufferSourceNode>;
  层增益: Record<转速层, GainNode>;
  轮胎源: AudioBufferSourceNode;
  轮胎增益: GainNode;
  声像: PannerNode;
  湿声: GainNode;
  增益: GainNode;
  x: number;
  z: number;
  y: number;
  上一x: number;
  上一z: number;
  上一时刻: number;
};

type 警笛声部 = {
  源: AudioBufferSourceNode;
  滤波: BiquadFilterNode;
  增益: GainNode;
  声像: PannerNode;
  湿声: GainNode;
  角度: number;
  半径: number;
  相位: number;
};

const 天气事件名 = '天气:变更';

const 载具声部键 = '载具:主动';

const 天气映射表: Readonly<Record<string, 天气>> = Object.freeze({
  晴: '晴',
  少云: '晴',
  多云: '晴',
  阴: '晴',
  雾: '晴',
  小雨: '雨',
  大雨: '雨',
  雷雨: '雨',
  夜雨: '雨',
  雪: '雪',
  小雪: '雪',
  大雪: '雪'
});

export function 天气映射(名称: unknown): 天气 {
  return typeof 名称 === 'string' ? 天气映射表[名称] ?? '晴' : '晴';
}

function 读取位置(源: { position?: 三维; x?: number; y?: number; z?: number } | null | undefined): 三维 | null {
  if (!源) return null;
  const 候选 = 源.position ?? (源 as 三维);
  if (!候选) return null;
  const x = Number(候选.x);
  const y = Number(候选.y ?? 0);
  const z = Number(候选.z);
  if (!Number.isFinite(x) || !Number.isFinite(z)) return null;
  return { x, y: Number.isFinite(y) ? y : 0, z };
}

export class 音响引擎 {
  readonly 可用: boolean;
  readonly 声部池: 声部池;
  context: AudioContext | null = null;
  就绪 = false;
  private readonly 控制器: 控制器源 | null;
  private readonly 道路信息: ((x: number, z: number) => 道路信息 | null) | null;
  private readonly 声音对象 = globalThis as unknown as {
    AudioContext?: typeof AudioContext;
    webkitAudioContext?: typeof AudioContext;
  };
  private 上下文: AudioContext | null = null;
  private 已解锁 = false;
  private 静音状态 = false;
  private 挂起中 = false;
  private 已销毁 = false;
  private 总线增益: Record<总线名, number>;
  private 总线节点: Partial<Record<总线名, GainNode>> = {};
  private 主输出: GainNode | null = null;
  private 压缩器: DynamicsCompressorNode | null = null;
  private 限幅器: WaveShaperNode | null = null;
  private 水声滤波: BiquadFilterNode | null = null;
  private 混响发送: GainNode | null = null;
  private 卷积一: ConvolverNode | null = null;
  private 卷积二: ConvolverNode | null = null;
  private 湿声一: GainNode | null = null;
  private 湿声二: GainNode | null = null;
  private 活动卷积 = 0;
  private 当前混响: 混响环境 = '街面';
  private 脉冲缓存 = new Map<混响环境, 脉冲响应>();
  private 缓冲缓存 = new Map<string, AudioBuffer>();
  private 缓冲上限 = 96;
  private 活动声部 = new Map<string, () => void>();
  private 声部序号 = 0;
  private 监听者: 三维 = { x: 0, y: 0, z: 0 };
  private 空间参考: number = 空间参数.参考距离;
  private 空间最大: number = 空间参数.最大距离;
  private 空间滚动: number = 空间参数.滚动衰减;
  private 监听前向 = { x: 0, y: 0, z: -1 };
  private 环境源: { 城市: AudioBufferSourceNode | null; 室内: AudioBufferSourceNode | null; 人群: AudioBufferSourceNode | null } = { 城市: null, 室内: null, 人群: null };
  private 环境增益: { 城市: GainNode | null; 室内: GainNode | null; 人群: GainNode | null } = { 城市: null, 室内: null, 人群: null };
  private 环境键 = '';
  private 在室内状态 = false;
  private 水下状态 = false;
  private 当前时段: 时段 = 'golden';
  private 当前天气: 天气 = '晴';
  private 夜间 = false;
  private 载具: 载具声部 | null = null;
  private 警笛声部: 警笛声部[] = [];
  private 上次水花时刻 = -Infinity;
  private 通缉星级 = 0;
  private 警笛时刻 = 0;
  private 电台节目: 电台节目 | null = null;
  private 电台播放源: AudioBufferSourceNode | null = null;
  private 电台编号值 = -1;
  private 电台曲序 = 0;
  private 电台开启 = false;
  private 电台节点: AudioBufferSourceNode[] = [];
  private 脚步累积 = 0;
  private 上一步数 = 0;
  private 上一位置: 三维 | null = null;
  private 上一跳跃 = false;
  private 地面缓存 = new Map<string, { 情境: 地面情境; 到期: number }>();
  private 统计 = {
    脚步: 0, 枪声: 0, 命中: 0, 载具: 0, 警笛: 0, 环境: 0, 人声: 0, 电台: 0, 事件: 0, 丢弃: 0, 生成毫秒: 0
  };
  private 临时情境: 地面情境 = { 地面: '水泥', 在室内: false };
  private 上方向量 = { x: 0, y: 1, z: 0 };

  constructor(依赖: 音响依赖 = {}) {
    this.控制器 = 依赖.控制器 ?? null;
    this.道路信息 = 依赖.道路信息 ?? null;
    this.可用 = typeof this.声音对象.AudioContext === 'function' || typeof this.声音对象.webkitAudioContext === 'function';
    this.声部池 = new 声部池(声部上限表);
    this.总线增益 = { ...总线默认增益, 主输出: 默认主音量 };
    this.安装监听();
  }

  get 已静音(): boolean {
    return this.静音状态;
  }

  get enabled(): boolean {
    return !this.静音状态 && !this.已销毁;
  }

  get 启用(): boolean {
    return this.enabled;
  }

  get ready(): boolean {
    return this.就绪;
  }

  set ready(值: boolean) {
    this.就绪 = !!值;
  }

  get 总线(): readonly 总线名[] {
    return 总线表;
  }

  有效增益(名: 总线名): number {
    return this.静音状态 ? 0 : this.总线增益[名] ?? 0;
  }

  统计快照(): Readonly<typeof this.统计> {
    return { ...this.统计 };
  }

  声部数量(): number {
    return this.声部池.全部数量();
  }

  private 安装监听(): void {
    const 窗口 = typeof window !== 'undefined' ? window : null;
    if (!窗口) return;
    const 解锁 = () => this.解锁();
    窗口.addEventListener('pointerdown', 解锁, { passive: true });
    窗口.addEventListener('keydown', 解锁);
    窗口.addEventListener('touchstart', 解锁, { passive: true });
    窗口.addEventListener('leonida:audio-settings', (事件) => this.应用设置((事件 as CustomEvent).detail));
    窗口.addEventListener('leonida:sound-set', (事件) => this.设置静音((事件 as CustomEvent).detail === false));
    窗口.addEventListener('leonida:vault', (事件) => {
      const 详情 = (事件 as CustomEvent).detail;
      this.播放落地('翻越', 读取位置(详情));
    });
    窗口.addEventListener('leonida:radio-step', (事件) => this.切换电台(Number((事件 as CustomEvent).detail) || 1));
    窗口.addEventListener('leonida:radio-set', (事件) => this.打开电台(Number((事件 as CustomEvent).detail) || 0));
    窗口.addEventListener('leonida:radio-off', () => this.关闭电台());
    窗口.addEventListener(天气事件名, (事件) => {
      const 详情 = (事件 as CustomEvent).detail;
      this.设置天气(天气映射(详情?.新天气 ?? 详情?.天气 ?? 详情?.当前天气));
    });
    窗口.addEventListener('leonida:bullet-impact', (事件) => {
      const 详情 = (事件 as CustomEvent).detail;
      const 表面 = 详情?.表面;
      if (typeof 表面 === 'string' && Object.hasOwn(命中声音表, 表面)) this.子弹命中(读取位置(详情), 表面 as 命中表面);
    });
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'hidden') this.挂起();
      else if (this.已解锁) this.恢复();
    });
    窗口.addEventListener('blur', () => this.挂起());
    窗口.addEventListener('focus', () => { if (this.已解锁) this.恢复(); });
    const 已存 = 读本地('leonida.sound');
    if (已存 === '0') this.静音状态 = true;
  }

  设置静音(静音: boolean): void {
    this.静音状态 = !!静音;
    if (this.主输出) this.主输出.gain.setTargetAtTime(this.静音状态 ? 0 : this.总线增益.主输出, this.上下文?.currentTime ?? 0, 参数平滑秒);
  }

  应用设置(设置: unknown): void {
    let 值 = 设置;
    if (!值 || typeof 值 !== 'object') {
      try { 值 = JSON.parse(读本地('leonida.audio') || '{}'); } catch (错误) { 记录静默异常('音响', '本地设置解析失败', 错误); return; }
    }
    if (!值 || typeof 值 !== 'object') return;
    const 表 = 值 as Record<string, unknown>;
    for (const [字段, 总线] of Object.entries(设置字段映射)) {
      const 值 = 表[字段];
      if (typeof 值 === 'number' && Number.isFinite(值)) this.设置总线音量(总线, 值);
    }
  }

  设置空间化(参考米: number, 最大米: number, 滚动: number = this.空间滚动): void {
    this.空间参考 = 夹取(Number(参考米) || 空间参数.参考距离, 0.5, 50);
    this.空间最大 = 夹取(Number(最大米) || 空间参数.最大距离, 10, 2000);
    this.空间滚动 = 夹取(Number(滚动) || 空间参数.滚动衰减, 0.2, 4);
  }

  设置总线音量(名: 总线名, 值: number): void {
    const 增益 = 夹取(Number.isFinite(值) ? 值 : 0, 0, 1);
    this.总线增益[名] = 增益;
    if (名 === '主输出') {
      if (this.主输出) this.主输出.gain.setTargetAtTime(this.静音状态 ? 0 : 增益, this.上下文?.currentTime ?? 0, 参数平滑秒);
      return;
    }
    const 节点 = this.总线节点[名];
    if (节点) 节点.gain.setTargetAtTime(增益, this.上下文?.currentTime ?? 0, 参数平滑秒);
  }

  解锁(): boolean {
    if (!this.可用 || this.已销毁) return false;
    if (this.已解锁 && this.上下文) {
      if (this.上下文.state !== 'running') void this.上下文.resume();
      return true;
    }
    const 构造器 = this.声音对象.AudioContext ?? this.声音对象.webkitAudioContext;
    if (!构造器) return false;
    try {
      const 上下文 = new 构造器({ latencyHint: 'interactive' });
      this.上下文 = 上下文;
      this.context = 上下文;
      this.建立总线(上下文);
      this.建立混响(上下文, this.当前混响);
      this.已解锁 = true;
      if (this.上下文.state !== 'running') void this.上下文.resume();
      this.预热();
      this.启动环境声();
      return true;
    } catch {
      this.上下文 = null;
      this.context = null;
      return false;
    }
  }

  private 预热(): void {
    for (const 材质 of ['沥青', '混凝土', '人行道板', '瓷砖'] as const) {
      for (const 力度 of ['行走', '奔跑'] as const) {
        for (let 种子 = 0; 种子 < 2; 种子 += 1) {
          this.取缓冲(`脚步:${材质}:${力度}:${种子}`, () => 生成脚步(材质, 力度, 种子, 音频采样率));
        }
      }
    }
  }

  private 建立总线(上下文: AudioContext): void {
    this.主输出 = 上下文.createGain();
    this.主输出.gain.value = this.静音状态 ? 0 : this.总线增益.主输出;
    this.限幅器 = 上下文.createWaveShaper();
    this.限幅器.curve = 生成限幅曲线(限幅器参数.阈值, 限幅器参数.曲线段数) as Float32Array<ArrayBuffer>;
    this.限幅器.oversample = '2x';
    this.压缩器 = 上下文.createDynamicsCompressor();
    this.压缩器.threshold.value = 压缩器参数.阈值;
    this.压缩器.knee.value = 压缩器参数.拐点;
    this.压缩器.ratio.value = 压缩器参数.比率;
    this.压缩器.attack.value = 压缩器参数.起音;
    this.压缩器.release.value = 压缩器参数.释放;
    this.水声滤波 = 上下文.createBiquadFilter();
    this.水声滤波.type = 'lowpass';
    this.水声滤波.frequency.value = 空气滤波赫兹;
    this.主输出.connect(this.压缩器).connect(this.限幅器).connect(this.水声滤波).connect(上下文.destination);
    for (const 名 of 总线表) {
      const 节点 = 上下文.createGain();
      节点.gain.value = this.总线增益[名];
      节点.connect(this.主输出);
      this.总线节点[名] = 节点;
    }
    this.混响发送 = 上下文.createGain();
    this.混响发送.gain.value = 1;
  }

  private 建立混响(上下文: AudioContext, 环境: 混响环境): void {
    const 生成 = this.取脉冲(环境, 上下文.sampleRate);
    this.卷积一 = 上下文.createConvolver();
    this.卷积二 = 上下文.createConvolver();
    this.卷积一.buffer = 转音频缓冲(上下文, 生成);
    this.卷积二.buffer = this.卷积一.buffer;
    this.湿声一 = 上下文.createGain();
    this.湿声二 = 上下文.createGain();
    this.湿声一.gain.value = 混响湿声增益(环境);
    this.湿声二.gain.value = 0;
    this.卷积一.connect(this.湿声一).connect(this.主输出!);
    this.卷积二.connect(this.湿声二).connect(this.主输出!);
    this.混响发送!.connect(this.卷积一);
    this.混响发送!.connect(this.卷积二);
    this.活动卷积 = 0;
  }

  private 取脉冲(环境: 混响环境, 采样率: number): 脉冲响应 {
    const 已有 = this.脉冲缓存.get(环境);
    if (已有 && 已有.采样率 === 采样率) return 已有;
    const 开始 = now毫秒();
    const 脉冲 = 生成脉冲响应(环境, 采样率);
    this.统计.生成毫秒 += now毫秒() - 开始;
    this.脉冲缓存.set(环境, 脉冲);
    return 脉冲;
  }

  设置混响环境(环境: 混响环境): void {
    if (!混响表.includes(环境) || 环境 === this.当前混响) return;
    this.当前混响 = 环境;
    if (!this.上下文 || !this.卷积一 || !this.卷积二 || !this.湿声一 || !this.湿声二) return;
    const 上下文 = this.上下文;
    const 备用 = this.活动卷积 === 0 ? this.卷积二 : this.卷积一;
    const 备用湿声 = 备用 === this.卷积一 ? this.湿声一 : this.湿声二;
    const 当前湿声 = 备用 === this.卷积一 ? this.湿声二 : this.湿声一;
    const 脉冲 = this.取脉冲(环境, 上下文.sampleRate);
    备用.buffer = 转音频缓冲(上下文, 脉冲);
    const 时刻 = 上下文.currentTime;
    当前湿声.gain.cancelScheduledValues(时刻);
    当前湿声.gain.setTargetAtTime(0, 时刻, 混响交叉秒 * 0.3);
    备用湿声.gain.cancelScheduledValues(时刻);
    备用湿声.gain.setTargetAtTime(混响湿声增益(环境), 时刻, 混响交叉秒 * 0.3);
    this.活动卷积 = 备用 === this.卷积一 ? 0 : 1;
  }

  private 取缓冲(键: string, 生成: () => Float32Array): AudioBuffer | null {
    const 上下文 = this.上下文;
    if (!上下文) return null;
    const 已有 = this.缓冲缓存.get(键);
    if (已有) {
      this.缓冲缓存.delete(键);
      this.缓冲缓存.set(键, 已有);
      return 已有;
    }
    const 开始 = now毫秒();
    const 样本 = 生成();
    this.统计.生成毫秒 += now毫秒() - 开始;
    if (样本.length === 0) return null;
    const 缓冲 = 上下文.createBuffer(音频声道数, 样本.length, 音频采样率);
    缓冲.copyToChannel(样本 as Float32Array<ArrayBuffer>, 0);
    if (this.缓冲缓存.size >= this.缓冲上限) {
      const 最早 = this.缓冲缓存.keys().next();
      if (!最早.done) this.缓冲缓存.delete(最早.value);
    }
    this.缓冲缓存.set(键, 缓冲);
    return 缓冲;
  }

  private 总线节点取(名: 总线名): AudioNode | null {
    return this.总线节点[名] ?? null;
  }

  private 播放一次性(类别: string, 键: string, 缓冲: AudioBuffer | null, 位置: 三维 | null, 音量: number, 优先: number, 湿量: number, 播放率 = 1): boolean {
    const 上下文 = this.上下文;
    if (!上下文 || !缓冲 || this.已销毁) return false;
    if (this.静音状态) return false;
    const 时刻 = 上下文.currentTime;
    const 结果 = this.声部池.占用(类别, 键, 优先, 时刻);
    if (!结果.允许) {
      this.统计.丢弃 += 1;
      return false;
    }
    if (结果.抢占) {
      const 停 = this.活动声部.get(结果.抢占);
      if (停) 停();
    }
    const 目标总线 = this.总线节点取(类别 === '人声' ? '人声' : 类别 === '脚步' || 类别 === '枪声' || 类别 === '命中' || 类别 === '事件' ? '音效' : 类别 === '警笛' ? '载具' : '音效');
    if (!目标总线) {
      this.声部池.释放(类别, 键);
      return false;
    }
    const 源 = 上下文.createBufferSource();
    源.buffer = 缓冲;
    源.playbackRate.value = 夹取(播放率, 0.5, 2.2);
    const 增益 = 上下文.createGain();
    增益.gain.value = 0.0001;
    增益.gain.setValueAtTime(0.0001, 时刻);
    增益.gain.exponentialRampToValueAtTime(Math.max(0.0002, 音量), 时刻 + 0.006);
    const 声像 = 上下文.createPanner();
    配置声像(声像, this.空间参考, this.空间最大, this.空间滚动);
    const 点 = 位置 ?? this.监听者;
    设置声像位置(声像, 点, 时刻);
    const 湿声 = 上下文.createGain();
    湿声.gain.value = 湿量;
    源.connect(增益).connect(声像).connect(目标总线);
    if (this.混响发送) 声像.connect(湿声).connect(this.混响发送);
    源.start(时刻);
    const 声部: 一次性声部 = { 源, 增益, 声像, 湿声, 键, 类别 };
    源.onended = () => {
      释放节点(声部);
      this.活动声部.delete(键);
      this.声部池.释放(类别, 键);
    };
    this.活动声部.set(键, () => {
      try {
        const 停时刻 = 上下文.currentTime;
        增益.gain.cancelScheduledValues(停时刻);
        增益.gain.setTargetAtTime(0.0001, 停时刻, 停止淡出秒);
        源.stop(停时刻 + 停止淡出秒 * 3);
      } catch (错误) { 记录静默异常('音响', '停止淡出失败', 错误, { 频控: 200 }); }
    });
    return true;
  }

  播放脚步(材质: 脚步材质, 力度: 脚步力度, 位置: 三维 | null, 种子 = 1): boolean {
    const 键 = `脚步:${材质}:${力度}:${种子 % 脚步随机.变异样本数}`;
    const 缓冲 = this.取缓冲(键, () => 生成脚步(材质, 力度, 种子, 音频采样率));
    const 参数 = 脚步材质表[材质];
    const 强度 = 脚步力度表[力度].音量;
    const 音高 = 脚步音高倍率(材质, 种子);
    const 成功 = this.播放一次性('脚步', `脚步:${this.声部序号++}`, 缓冲, 位置, 参数.音量 * 强度, 声部优先级表.脚步, 脚步混响发送 * 参数.混响湿, 音高);
    if (成功) this.统计.脚步 += 1;
    return 成功;
  }

  播放落地(种类: 落地种类, 位置: 三维 | null): boolean {
    const 键 = `落地:${种类}`;
    const 缓冲 = this.取缓冲(键, () => 生成落地(种类, 种类.length * 37, 音频采样率));
    const 成功 = this.播放一次性('事件', `落地:${this.声部序号++}`, 缓冲, 位置, 0.9, 声部优先级表.事件, 脚步混响发送, 1);
    if (成功) this.统计.事件 += 1;
    return 成功;
  }

  播放枪声(武器: string, 位置: 三维 | null, 距离?: number): boolean {
    const 参数 = 武器声音表[武器] ?? 武器声音表.pistol;
    const 实际距离 = Number.isFinite(距离) ? Number(距离) : 位置 ? Math.hypot(位置.x - this.监听者.x, 位置.z - this.监听者.z) : 0;
    const 档 = Math.min(8, Math.round(实际距离 / 6));
    const 键 = `枪声:${武器}:${档}:${this.在室内状态 ? 1 : 0}`;
    const 缓冲 = this.取缓冲(键, () => 生成枪声(武器, 档 * 6, this.在室内状态, 武器.length * 131, 音频采样率));
    const 成功 = this.播放一次性('枪声', `枪声:${this.声部序号++}`, 缓冲, 位置, 参数.音量, 声部优先级表.枪声, 枪声混响发送, 1);
    if (成功) this.统计.枪声 += 1;
    return 成功;
  }

  子弹命中(位置: 三维 | null, 表面: 命中表面): boolean {
    const 键 = `命中:${表面}`;
    const 缓冲 = this.取缓冲(键, () => 生成命中(表面, 表面.length * 17, 音频采样率));
    const 成功 = this.播放一次性('命中', `命中:${this.声部序号++}`, 缓冲, 位置, 命中声音表[表面].音量, 声部优先级表.命中, 枪声混响发送, 1);
    if (成功) this.统计.命中 += 1;
    return 成功;
  }

  弹壳(位置: 三维 | null): boolean {
    const 缓冲 = this.取缓冲('弹壳', () => 生成命中('金属', 91, 音频采样率));
    const 成功 = this.播放一次性('命中', `弹壳:${this.声部序号++}`, 缓冲, 位置, 0.28, 声部优先级表.命中, 0.25, 1.6);
    if (成功) this.统计.命中 += 1;
    return 成功;
  }

  枪声(实体: 实体源 | null): boolean {
    const 位置 = 读取位置(实体);
    const 武器 = 读取当前武器();
    return this.播放枪声(武器, 位置);
  }

  gunshot(实体: 实体源 | null): boolean {
    return this.枪声(实体);
  }

  拳头(实体: 实体源 | null): boolean {
    return this.子弹命中(读取位置(实体), '肉体');
  }

  开门(开: boolean, 位置: 三维 | null): boolean {
    const 缓冲 = this.取缓冲('开门', () => 生成命中('木头', 53, 音频采样率));
    return this.播放一次性('事件', `开门:${this.声部序号++}`, 缓冲, 位置, 开 ? 0.6 : 0.5, 声部优先级表.事件, 0.8, 开 ? 0.9 : 0.75);
  }

  鸣笛(实体: 实体源 | null): boolean {
    return this.honk(实体);
  }

  honk(实体: 实体源 | null): boolean {
    const 位置 = 读取位置(实体);
    const 缓冲 = this.取缓冲('鸣笛', () => 生成鸣笛(392, 7, 音频采样率));
    const 成功 = this.播放一次性('事件', `鸣笛:${this.声部序号++}`, 缓冲, 位置, 0.5, 声部优先级表.事件, 0.9, 1);
    if (成功) this.统计.事件 += 1;
    return 成功;
  }

  碰撞(影响: { x?: number; y?: number; z?: number; speed?: number } | null): boolean {
    return this.crash(影响);
  }

  crash(影响: { x?: number; y?: number; z?: number; speed?: number } | null): boolean {
    if (!影响) return false;
    const 速度 = Number(影响.speed) || 0;
    if (速度 < 载具混音.碰撞阈值) return false;
    const 强度 = 夹取(速度 / 30, 0.1, 1);
    const 位置 = 读取位置({ x: 影响.x, y: 影响.y, z: 影响.z });
    const 缓冲 = this.取缓冲(`碰撞:${Math.round(强度 * 4)}`, () => 生成碰撞(强度, 23, 音频采样率));
    const 成功 = this.播放一次性('事件', `碰撞:${this.声部序号++}`, 缓冲, 位置, 0.7 * 强度 + 0.2, 优先级(55), 0.7, 1);
    if (成功) this.统计.事件 += 1;
    return 成功;
  }

  载具切换(离开: string, 进入: string): void {
    const 实体 = this.控制器?.getActiveEntity?.() ?? null;
    const 位置 = 读取位置(实体) ?? this.监听者;
    if (离开 === 'person' && 进入 !== 'person') this.播放落地('上车', 位置);
    else if (进入 === 'person' && 离开 !== 'person') this.播放落地('下车', 位置);
    this.关闭载具声部();
    if (进入 !== 'person') this.确保载具声部(进入, 实体);
  }

  任务完成(): boolean {
    return this.子弹命中(this.监听者, '金属');
  }

  拾取(位置: 三维 | null = null): boolean {
    return this.子弹命中(位置, '玻璃');
  }

  换弹(实体: 实体源 | null): boolean {
    const 位置 = 读取位置(实体);
    const 缓冲 = this.取缓冲('换弹', () => 生成命中('金属', 61, 音频采样率));
    const 成功 = this.播放一次性('事件', `换弹:${this.声部序号++}`, 缓冲, 位置, 0.4, 声部优先级表.事件, 0.35, 1.35);
    if (成功) this.统计.事件 += 1;
    return 成功;
  }

  单次(种类: string, 位置: 三维 | null, 选项: { intensity?: number; seed?: number; voiceSeed?: number } = {}): boolean {
    const 强度 = Number(选项.intensity);
    if (种类 === 'talk' || 种类 === 'chatter') {
      return this.播放人声(读取位置(位置), Number.isFinite(强度) ? 强度 : 0.5, 选项.voiceSeed ?? 选项.seed ?? 1);
    }
    if (种类 === 'missionStart') return this.播放提示(1.2, 1.1);
    if (种类 === 'missionFailed') return this.播放提示(0.7, 0.65);
    return this.子弹命中(读取位置(位置), '金属');
  }

  private 播放提示(音高: number, 音量: number): boolean {
    const 缓冲 = this.取缓冲(`提示:${音高}`, () => 生成鸣笛(320 * 音高, 3, 音频采样率));
    return this.播放一次性('事件', `提示:${this.声部序号++}`, 缓冲, this.监听者, 0.3 * 音量, 声部优先级表.事件, 0.4, 1);
  }

  private 播放人声(位置: 三维 | null, 强度: number, 种子: number): boolean {
    const 时长 = 0.5 + (种子 % 5) * 0.12;
    const 键 = `人声:${种子 % 12}`;
    const 缓冲 = this.取缓冲(键, () => 生成说话(时长, 音频采样率, 种子 * 977 + 13, 100 + (种子 % 7) * 12, 0.5));
    const 成功 = this.播放一次性('人声', `人声:${this.声部序号++}`, 缓冲, 位置, 0.55 * 夹取(强度, 0, 1), 声部优先级表.人声, 人声混响发送, 1);
    if (成功) this.统计.人声 += 1;
    return 成功;
  }

  emit(种类: string, 源: 实体源 | { position?: 三维; x?: number; y?: number; z?: number; seed?: number } | null, 选项: { intensity?: number; seed?: number; voiceSeed?: number; priority?: boolean } = {}): boolean {
    const 位置 = 读取位置(源);
    if (种类 === 'footstep') {
      const 材质 = this.读取脚步材质(位置 ?? this.监听者);
      const 力度: 脚步力度 = (选项.intensity ?? 1) < 0.4 ? '潜行' : (选项.intensity ?? 1) > 0.75 ? '奔跑' : '行走';
      return this.播放脚步(材质, 力度, 位置, 选项.seed ?? 1);
    }
    if (种类 === 'talk' || 种类 === 'chatter') return this.单次(种类, 位置, 选项);
    if (种类 === 'horn') return this.honk(源 as 实体源);
    if (种类 === 'gunshot') return this.播放枪声(读取当前武器(), 位置, 选项.intensity !== undefined ? 999 : undefined);
    if (种类 === 'crash') return this.crash({ x: 位置?.x, y: 位置?.y, z: 位置?.z, speed: 24 * (选项.intensity ?? 1) });
    if (种类 === 'punch') return this.子弹命中(位置, '肉体');
    if (种类 === 'shell') return this.弹壳(位置);
    if (种类 === 'brake') return this.播放刹车(位置);
    if (种类 === 'enterVehicle') return this.播放落地('上车', 位置);
    if (种类 === 'exitVehicle') return this.播放落地('下车', 位置);
    if (种类 === 'door') return this.开门(true, 位置);
    if (种类 === 'signal') return this.播放提示(1.5, 0.8);
    if (种类 === 'sirenNear' || 种类 === 'sirenFar') return false;
    return this.子弹命中(位置, '金属');
  }

  播放刹车(位置: 三维 | null): boolean {
    const 缓冲 = this.取缓冲('刹车', () => 生成刹车(11, 音频采样率));
    return this.播放一次性('事件', `刹车:${this.声部序号++}`, 缓冲, 位置, 0.5, 声部优先级表.事件, 0.6, 1);
  }

  设置室内(在室内: boolean): void {
    if (在室内 === this.在室内状态) return;
    this.在室内状态 = !!在室内;
    if (!this.水下状态) this.设置混响环境(在室内 ? '室内' : '街面');
    if (this.上下文) this.重启环境声();
  }

  设置水下(在水下: boolean): void {
    if (在水下 === this.水下状态) return;
    this.水下状态 = !!在水下;
    this.设置混响环境(在水下 ? '水下' : this.在室内状态 ? '室内' : '街面');
    if (this.水声滤波 && this.上下文) {
      this.水声滤波.frequency.setTargetAtTime(在水下 ? 水下滤波赫兹 : 空气滤波赫兹, this.上下文.currentTime, 0.25);
    }
    if (this.上下文) this.重启环境声();
  }

  setEnabled(启用: boolean): void {
    this.设置启用(启用);
  }

  设置启用(启用: boolean): void {
    this.设置静音(启用 === false);
    if (启用 === false) this.挂起();
    else if (this.已解锁) this.恢复();
  }

  设置时段(时段标识: string): void {
    const 映射: Readonly<Record<string, 时段>> = { midday: 'midday', golden: 'golden', twilight: 'twilight', midnight: 'midnight' };
    const 新时段 = 映射[时段标识] ?? (时段标识 as 时段);
    if (!(新时段 in 环境时段表) || 新时段 === this.当前时段) return;
    this.当前时段 = 新时段;
    this.夜间 = 新时段 === 'midnight';
    if (this.上下文) this.重启环境声();
  }

  设置天气(天气: 天气): void {
    if (天气 === this.当前天气) return;
    this.当前天气 = 天气;
    if (this.上下文) this.重启环境声();
  }

  设置通缉等级(星级: number): void {
    this.通缉星级 = 夹取(Math.round(Number(星级) || 0), 0, 警笛混音.星级上限);
  }

  读取通缉等级(): number {
    const 全局 = globalThis as unknown as { __leonidaWorld?: { 快照?: { self?: { 通缉?: unknown; 通缉星级?: unknown; wanted?: unknown } } } };
    const 通缉 = 全局.__leonidaWorld?.快照?.self?.通缉;
    const 候选 = typeof 通缉 === 'number' ? 通缉 : (通缉 as { 等级?: number; 星级?: number } | undefined)?.等级 ?? (通缉 as { 星级?: number } | undefined)?.星级;
    const 备用 = 全局.__leonidaWorld?.快照?.self?.通缉星级 ?? 全局.__leonidaWorld?.快照?.self?.wanted;
    const 值 = Number(候选 ?? 备用 ?? 0);
    return 夹取(Number.isFinite(值) ? 值 : 0, 0, 警笛混音.星级上限);
  }

  更新(dt: number, _时刻: number, 相机: 相机源 | null, 夜间 = false, 环境: { weather?: number; coastal?: number } = {}): void {
    if (this.已销毁) return;
    this.夜间 = !!夜间;
    void 环境;
    this.更新监听者(相机);
    if (!this.上下文 || !this.已解锁 || this.挂起中 || this.静音状态) return;
    const 上下文 = this.上下文;
    const 当前 = 上下文.currentTime;
    this.更新脚步(dt, 当前);
    this.更新载具(dt, 当前);
    this.更新警笛(dt, 当前);
    this.更新环境增益(当前);
    this.更新通缉();
  }

  private 更新监听者(相机: 相机源 | null): void {
    const 位置 = 读取位置(相机);
    if (位置) {
      this.监听者.x = 位置.x;
      this.监听者.y = 位置.y;
      this.监听者.z = 位置.z;
    }
    const 矩阵 = 相机?.matrixWorld?.elements;
    if (矩阵 && 矩阵.length >= 11) {
      this.监听前向.x = -Number(矩阵[8]);
      this.监听前向.y = -Number(矩阵[9]);
      this.监听前向.z = -Number(矩阵[10]);
      this.上方向量.x = Number(矩阵[4]);
      this.上方向量.y = Number(矩阵[5]);
      this.上方向量.z = Number(矩阵[6]);
    }
    if (!this.上下文) return;
    const 听者 = this.上下文.listener;
    const 时刻 = this.上下文.currentTime;
    if (听者.positionX) {
      听者.positionX.setTargetAtTime(this.监听者.x, 时刻, 参数平滑秒);
      听者.positionY.setTargetAtTime(this.监听者.y, 时刻, 参数平滑秒);
      听者.positionZ.setTargetAtTime(this.监听者.z, 时刻, 参数平滑秒);
      听者.forwardX.setTargetAtTime(this.监听前向.x, 时刻, 参数平滑秒);
      听者.forwardY.setTargetAtTime(this.监听前向.y, 时刻, 参数平滑秒);
      听者.forwardZ.setTargetAtTime(this.监听前向.z, 时刻, 参数平滑秒);
      听者.upX.setTargetAtTime(this.上方向量.x, 时刻, 参数平滑秒);
      听者.upY.setTargetAtTime(this.上方向量.y, 时刻, 参数平滑秒);
      听者.upZ.setTargetAtTime(this.上方向量.z, 时刻, 参数平滑秒);
    } else {
      听者.setPosition(this.监听者.x, this.监听者.y, this.监听者.z);
      听者.setOrientation(this.监听前向.x, this.监听前向.y, this.监听前向.z, this.上方向量.x, this.上方向量.y, this.上方向量.z);
    }
  }

  private 更新脚步(dt: number, 当前: number): void {
    const 控制器 = this.控制器;
    const 实体 = 控制器?.getActiveEntity?.() ?? null;
    if (!实体 || 控制器?.activeMode !== 'person') {
      this.上一位置 = null;
      this.脚步累积 = 0;
      this.上一跳跃 = false;
      return;
    }
    const 位置 = 读取位置(实体);
    if (!位置) return;
    const 速度 = Math.abs(Number(实体.speed) || 0);
    const 跳跃 = !!实体.jumping;
    if (跳跃 && !this.上一跳跃) this.播放落地('跳跃', 位置);
    if (!跳跃 && this.上一跳跃) this.播放落地('落地', 位置);
    this.上一跳跃 = 跳跃;
    if (速度 < 脚步最小速度) {
      this.脚步累积 = 0;
      this.上一位置 = { x: 位置.x, y: 位置.y, z: 位置.z };
      return;
    }
    if (this.上一位置) {
      this.脚步累积 += Math.hypot(位置.x - this.上一位置.x, 位置.z - this.上一位置.z);
    } else {
      this.脚步累积 = 脚步步幅米 * 0.5;
    }
    this.上一位置 = { x: 位置.x, y: 位置.y, z: 位置.z };
    const 跑 = Number(控制器?.keys?.sprint) > 0;
    const 潜 = Number(控制器?.keys?.crouch) > 0;
    const 力度: 脚步力度 = 潜 ? '潜行' : 跑 ? '奔跑' : '行走';
    const 步幅 = 脚步步幅米 * (跑 ? 1.35 : 潜 ? 0.8 : 1);
    if (this.脚步累积 < 步幅) return;
    this.脚步累积 = 0;
    const 材质 = this.读取脚步材质(位置);
    const 种子 = (this.上一步数 += 1) + Math.floor(当前 * 1000) % 97;
    this.播放脚步(材质, 力度, 位置, 种子);
    void dt;
  }

  private 读取脚步材质(位置: 三维): 脚步材质 {
    const x = Math.round(位置.x * 0.25) * 4;
    const z = Math.round(位置.z * 0.25) * 4;
    const 键 = `${x}:${z}`;
    const 现在 = now毫秒();
    const 条目 = this.地面缓存.get(键);
    if (条目 && 现在 < 条目.到期) return 选择脚步材质(条目.情境);
    const 情境 = this.计算地面情境(x, z);
    this.地面缓存.set(键, { 情境, 到期: 现在 + 400 });
    if (this.地面缓存.size > 128) {
      const 最早 = this.地面缓存.keys().next();
      if (!最早.done) this.地面缓存.delete(最早.value);
    }
    return 选择脚步材质(情境);
  }

  private 计算地面情境(x: number, z: number): 地面情境 {
    const 信息 = this.道路信息?.(x, z) ?? null;
    const 地面: 地面材质 = 判定地面材质({
      在水面: 信息?.在水面 ?? false,
      在室内: this.在室内状态,
      公园: 信息?.公园 ?? false,
      路面距离: 信息?.路面距离 ?? Infinity,
      路面半宽: 信息?.路面半宽 ?? 0,
      人行道宽: 信息?.人行道宽 ?? 0,
      海岸距离: 信息?.海岸距离 ?? Infinity
    });
    const 在人行道 = !!信息 && 信息.路面距离 > 信息.路面半宽 && 信息.路面距离 <= 信息.路面半宽 + 信息.人行道宽;
    this.临时情境 = { 地面, 在室内: this.在室内状态, 人行道: 在人行道, 雪: this.当前天气 === '雪', 室内地面: this.在室内状态 ? '瓷砖' : undefined };
    return this.临时情境;
  }

  private 更新载具(dt: number, 当前: number): void {
    const 模式 = this.控制器?.activeMode ?? 'person';
    const 实体 = this.控制器?.getActiveEntity?.() ?? null;
    if (模式 === 'person' || !实体) {
      this.关闭载具声部();
      return;
    }
    if (!this.载具) this.确保载具声部(模式, 实体);
    const 声部 = this.载具;
    if (!声部) return;
    const 位置 = 读取位置(实体);
    if (位置) {
      声部.x = 位置.x;
      声部.y = 位置.y;
      声部.z = 位置.z;
    }
    const 速度 = Math.abs(Number(实体.speed) || 0);
    const 上限 = 声部.声型 === '直升机' ? 55 : 声部.声型 === '船' ? 22 : 声部.声型 === '摩托' ? 40 : 38;
    const 比例 = 夹取(速度 / 上限, 0, 1);
    const 层 = 转速到层(比例, 0.28);
    const 时刻 = 当前;
    for (const 名 of ['怠速', '中速', '高速'] as const) {
      声部.层增益[名].gain.setTargetAtTime(层[名] * 0.9, 时刻, 0.08);
      声部.层源[名].playbackRate.setTargetAtTime(0.82 + 比例 * 0.42, 时刻, 0.1);
    }
    const 轮胎量 = 声部.声型 === '船' ? 0 : Math.max(0, 比例 - 载具混音.轮胎阈值) * 1.4;
    声部.轮胎增益.gain.setTargetAtTime(轮胎量, 时刻, 0.08);
    if (声部.声型 === '船' && 比例 > 载具混音.水花阈值 && 当前 - this.上次水花时刻 > 1.1) {
      this.上次水花时刻 = 当前;
      const 水花 = this.取缓冲('水花', () => 生成水花(29, 音频采样率));
      this.播放一次性('事件', `水花:${this.声部序号++}`, 水花, 位置 ?? this.监听者, 0.35 + 比例 * 0.35, 声部优先级表.事件, 0.5, 1);
    }
    设置声像位置(声部.声像, 位置 ?? this.监听者, 时刻);
    if (位置) {
      声部.上一x = 位置.x;
      声部.上一z = 位置.z;
    }
    声部.上一时刻 = 当前;
    void dt;
  }

  private 确保载具声部(模式: string, 实体: 实体源 | null): void {
    if (!this.上下文) return;
    const 声型 = this.载具声型(模式, 实体);
    const 上下文 = this.上下文;
    const 结果 = this.声部池.占用('载具', 载具声部键, 声部优先级表.载具, 上下文.currentTime);
    if (!结果.允许) return;
    if (结果.抢占) {
      const 停 = this.活动声部.get(结果.抢占);
      if (停) 停();
    }
    const 位置 = 读取位置(实体) ?? this.监听者;
    const 声像 = 上下文.createPanner();
    配置声像(声像, this.空间参考, this.空间最大, this.空间滚动);
    声像.maxDistance = 40;
    设置声像位置(声像, 位置, 上下文.currentTime);
    const 增益 = 上下文.createGain();
    增益.gain.value = 0.55;
    const 湿声 = 上下文.createGain();
    湿声.gain.value = 载具混响发送;
    声像.connect(增益).connect(this.总线节点取('载具') ?? this.主输出!);
    if (this.混响发送) 声像.connect(湿声).connect(this.混响发送);
    const 层源 = {} as Record<转速层, AudioBufferSourceNode>;
    const 层增益 = {} as Record<转速层, GainNode>;
    for (const 名 of ['怠速', '中速', '高速'] as const) {
      const 缓冲 = this.取缓冲(`引擎:${声型}:${名}`, () => 生成引擎环路(声型, 名, 音频采样率));
      if (!缓冲) continue;
      const 源 = 上下文.createBufferSource();
      源.buffer = 缓冲;
      源.loop = true;
      const 节点 = 上下文.createGain();
      节点.gain.value = 名 === '怠速' ? 0.9 : 0;
      源.connect(节点).connect(声像);
      源.start();
      层源[名] = 源;
      层增益[名] = 节点;
    }
    if (!层源.怠速) return;
    const 轮胎源 = 上下文.createBufferSource();
    轮胎源.buffer = this.取缓冲('轮胎', () => 生成轮胎摩擦(19, 音频采样率));
    if (!轮胎源.buffer) return;
    轮胎源.loop = true;
    const 轮胎增益 = 上下文.createGain();
    轮胎增益.gain.value = 0;
    轮胎源.connect(轮胎增益).connect(声像);
    轮胎源.start();
    this.载具 = {
      键: 载具声部键, 声型, 层源, 层增益, 轮胎源, 轮胎增益, 声像, 湿声, 增益,
      x: 位置.x, z: 位置.z, y: 位置.y, 上一x: 位置.x, 上一z: 位置.z, 上一时刻: 上下文.currentTime
    };
    this.活动声部.set(载具声部键, () => this.关闭载具声部());
  }

  private 载具声型(模式: string, 实体: 实体源 | null): 载具声型 {
    if (模式 === 'boat') return '船';
    if (模式 === 'helicopter') return '直升机';
    if (模式 === 'cyclist') return '摩托';
    const 型号 = String(实体?.车辆型号 ?? '');
    return 载具声型映射[型号] ?? 载具默认声型;
  }

  private 关闭载具声部(): void {
    if (!this.载具) return;
    try {
      for (const 名 of ['怠速', '中速', '高速'] as const) {
        this.载具.层源[名]?.stop();
        this.载具.层源[名]?.disconnect();
        this.载具.层增益[名]?.disconnect();
      }
      this.载具.轮胎源.stop();
      this.载具.轮胎源.disconnect();
      this.载具.轮胎增益.disconnect();
      this.载具.声像.disconnect();
      this.载具.湿声.disconnect();
      this.载具.增益.disconnect();
    } catch (错误) { 记录静默异常('音响', '释放载具声部失败', 错误, { 频控: 200 }); }
    this.载具 = null;
    this.声部池.释放('载具', 载具声部键);
    this.活动声部.delete(载具声部键);
  }

  private 更新警笛(dt: number, 当前: number): void {
    const 星级 = Math.min(this.读取通缉等级(), 3);
    const 目标数量 = 星级;
    while (this.警笛声部.length > 目标数量) {
      const 声部 = this.警笛声部.pop();
      if (!声部) break;
      try { 声部.源.stop(); 声部.源.disconnect(); 声部.滤波.disconnect(); 声部.增益.disconnect(); 声部.声像.disconnect(); 声部.湿声.disconnect(); } catch (错误) { 记录静默异常('音响', '释放警笛声部失败', 错误, { 频控: 200 }); }
    }
    if (!this.上下文) return;
    while (this.警笛声部.length < 目标数量) {
      const 序号 = this.警笛声部.length;
      const 缓冲 = this.取缓冲(`警笛:${星级 > 1 ? 1 : 0}`, () => 生成警笛(星级 > 1, 音频采样率));
      if (!缓冲) break;
      const 源 = this.上下文.createBufferSource();
      源.buffer = 缓冲;
      源.loop = true;
      const 滤波 = this.上下文.createBiquadFilter();
      滤波.type = 'lowpass';
      滤波.frequency.value = 警笛混音.距离滤波上限赫兹;
      const 增益 = this.上下文.createGain();
      增益.gain.value = 0.0001;
      const 声像 = this.上下文.createPanner();
      配置声像(声像, this.空间参考, this.空间最大, this.空间滚动);
      声像.maxDistance = 警笛参数表.三音.距离米;
      const 湿声 = this.上下文.createGain();
      湿声.gain.value = 警笛混响发送;
      源.connect(滤波).connect(增益).connect(声像).connect(this.总线节点取('载具') ?? this.主输出!);
      if (this.混响发送) 声像.connect(湿声).connect(this.混响发送);
      源.start();
      this.警笛声部.push({ 源, 滤波, 增益, 声像, 湿声, 角度: 序号 * 2.1, 半径: 60 + 序号 * 18, 相位: 序号 * 0.7 });
    }
    if (目标数量 === 0) return;
    this.警笛时刻 += dt;
    const 参数 = 警笛参数表[目标数量 > 1 ? '三音' : '双音'];
    for (const 声部 of this.警笛声部) {
      声部.角度 += dt * 0.22 * (1 + 声部.相位 * 0.2);
      const x = this.监听者.x + Math.cos(声部.角度) * 声部.半径;
      const z = this.监听者.z + Math.sin(声部.角度) * 声部.半径;
      const 位置 = { x, y: 1.5, z };
      设置声像位置(声部.声像, 位置, 当前);
      const 距离 = Math.hypot(x - this.监听者.x, z - this.监听者.z);
      const 径向 = Math.cos(声部.角度) * 声部.半径 * 0.22;
      const 多普勒 = 多普勒倍率(径向);
      声部.源.playbackRate.setTargetAtTime(多普勒, 当前, 0.1);
      const 音量 = 警笛混音.基础音量 + 警笛混音.每星音量 * 星级;
      const 空间 = 空间增益(距离, 警笛混音.参考米, 参数.距离米, 警笛混音.滚动衰减, 警笛混音.距离指数);
      const 截止 = 警笛混音.距离滤波上限赫兹 - (警笛混音.距离滤波上限赫兹 - 警笛混音.距离滤波下限赫兹) * 夹取(距离 / 参数.距离米, 0, 1);
      声部.滤波.frequency.setTargetAtTime(截止, 当前, 0.2);
      声部.增益.gain.setTargetAtTime(Math.max(0.0001, 音量 * 空间), 当前, 0.12);
    }
  }

  private 更新通缉(): void {
    const 星级 = this.读取通缉等级();
    if (星级 !== this.通缉星级) this.设置通缉等级(星级);
  }

  private 启动环境声(): void {
    if (!this.上下文 || !this.已解锁) return;
    this.重启环境声();
  }

  private 重启环境声(): void {
    const 上下文 = this.上下文;
    if (!上下文) return;
    const 键 = `${this.在室内状态 ? '室内' : '室外'}:${this.当前时段}:${this.当前天气}`;
    if (键 === this.环境键) return;
    this.环境键 = 键;
    const 时刻 = 上下文.currentTime;
    for (const 名 of ['城市', '室内', '人群'] as const) {
      const 源 = this.环境源[名];
      const 增益 = this.环境增益[名];
      if (源 && 增益) {
        try {
          增益.gain.setTargetAtTime(0, 时刻, 环境交叉秒 * 0.25);
          源.stop(时刻 + 环境交叉秒);
        } catch (错误) { 记录静默异常('音响', '环境源停止失败', 错误, { 频控: 200 }); }
      }
      this.环境源[名] = null;
      this.环境增益[名] = null;
    }
    const 建 = (名: '城市' | '室内' | '人群', 缓冲键: string, 生成: () => Float32Array, 目标总线: 总线名, 音量: number) => {
      const 缓冲 = this.取缓冲(缓冲键, 生成);
      const 总线 = this.总线节点取(目标总线);
      if (!缓冲 || !总线) return;
      const 源 = 上下文.createBufferSource();
      源.buffer = 缓冲;
      源.loop = true;
      const 增益 = 上下文.createGain();
      增益.gain.value = 0.0001;
      增益.gain.setTargetAtTime(音量, 时刻, 环境交叉秒 * 0.3);
      源.connect(增益).connect(总线);
      源.start(时刻);
      this.环境源[名] = 源;
      this.环境增益[名] = 增益;
    };
    const 参数 = 环境时段表[this.当前时段] ?? 环境时段表.golden;
    if (this.在室内状态) {
      建('室内', `室内:${this.当前时段}`, () => 生成室内底噪(环境合成.循环秒, 音频采样率, 7, this.当前时段), '环境', 环境底噪增益);
    } else {
      建('城市', `城市:${this.当前时段}:${this.当前天气}`, () => 生成城市底噪(环境合成.循环秒, 音频采样率, 11, this.当前时段, this.当前天气), '环境', 环境底噪增益 * Math.max(0.35, 参数.车流));
    }
    建('人群', `人群:${this.当前时段}`, () => 生成人群环境(人群合成.循环秒, 音频采样率, 13), '人声', 人群底噪增益 * (this.夜间 ? 0.4 : 1));
    this.统计.环境 = 1;
  }

  private 更新环境增益(当前: number): void {
    const 增益 = this.环境增益.人群;
    if (增益) 增益.gain.setTargetAtTime(人群底噪增益 * (this.夜间 ? 0.35 : 1), 当前, 0.4);
  }

  打开电台(编号?: number): void {
    if (!this.可用) return;
    if (!this.已解锁) this.解锁();
    const 上下文 = this.上下文;
    if (!上下文) return;
    this.开始电台(电台编号(编号 ?? 0));
  }

  切换电台(步: number): void {
    if (!this.可用) return;
    if (!this.已解锁) this.解锁();
    this.开始电台(循环电台(this.电台编号值, 步));
  }

  电台信息(): Readonly<{ 开启: boolean; 编号: number; 台标: string; 曲目: string; 流派: string }> | null {
    if (!this.电台开启 || !this.电台节目) return null;
    return Object.freeze({ 开启: true, 编号: this.电台编号值, 台标: this.电台节目.台标, 曲目: this.电台节目.曲目名, 流派: this.电台节目.定义.流派 });
  }

  关闭电台(): void {
    this.电台开启 = false;
    this.电台编号值 = -1;
    const 上下文 = this.上下文;
    const 源 = this.电台播放源;
    this.电台播放源 = null;
    if (上下文 && 源) {
      try {
        const 时刻 = 上下文.currentTime;
        const 增益 = 源.context;
        void 增益;
        源.stop(时刻 + 0.2);
      } catch (错误) { 记录静默异常('音响', '关闭电台源失败', 错误, { 频控: 60 }); }
    }
    for (const 节点 of this.电台节点) {
      try { 节点.stop(); 节点.disconnect(); } catch (错误) { 记录静默异常('音响', '释放电台节点失败', 错误, { 频控: 200 }); }
    }
    this.电台节点 = [];
    const 窗口 = typeof window !== 'undefined' ? window : null;
    窗口?.dispatchEvent?.(new CustomEvent('leonida:radio', { detail: null }));
  }

  private 开始电台(编号: number): void {
    const 上下文 = this.上下文;
    if (!上下文) return;
    const 定义 = 取电台定义(编号);
    const 曲序 = 编号 === this.电台编号值 ? this.电台曲序 + 1 : 0;
    const 节目 = 生成电台节目(定义, 曲序, 音频采样率);
    this.电台编号值 = 编号;
    this.电台曲序 = 曲序;
    this.电台节目 = 节目;
    this.电台开启 = true;
    this.关闭电台源();
    for (const 节点 of this.电台节点) {
      try { 节点.stop(); 节点.disconnect(); } catch (错误) { 记录静默异常('音响', '释放电台节点失败', 错误, { 频控: 200 }); }
    }
    this.电台节点 = [];
    const 时刻 = 上下文.currentTime;
    const 总线 = this.总线节点取('音乐');
    if (!总线) return;
    const 噪声 = this.取缓冲('切台', () => 生成切台噪声(13, 音频采样率));
    if (噪声) {
      const 源 = 上下文.createBufferSource();
      源.buffer = 噪声;
      源.connect(总线);
      源.start(时刻);
      this.电台节点.push(源);
    }
    const 台标缓冲 = this.取缓冲(`台标:${定义.id}`, () => 节目.台标句);
    if (台标缓冲) {
      const 源 = 上下文.createBufferSource();
      源.buffer = 台标缓冲;
      const 增益 = 上下文.createGain();
      增益.gain.value = 0.5;
      源.connect(增益).connect(总线);
      源.start(时刻 + 电台混音.切换静音秒 + 电台混音.切换噪声秒);
      this.电台节点.push(源);
    }
    const 曲目缓冲 = this.取缓冲(`曲目:${定义.id}:${曲序 % 定义.曲目键.length}`, () => 节目.曲目.样本);
    if (曲目缓冲) {
      const 源 = 上下文.createBufferSource();
      源.buffer = 曲目缓冲;
      源.loop = true;
      const 增益 = 上下文.createGain();
      增益.gain.value = 0.0001;
      const 起点 = 时刻 + 电台混音.切换静音秒 + 电台混音.切换噪声秒 + 电台混音.dj句秒;
      增益.gain.setTargetAtTime(电台混音.音量, 起点, 电台混音.淡入秒 * 0.3);
      源.connect(增益).connect(总线);
      源.start(起点);
      this.电台播放源 = 源;
      this.电台节点.push(源);
    }
    this.统计.电台 += 1;
    const 窗口 = typeof window !== 'undefined' ? window : null;
    窗口?.dispatchEvent?.(new CustomEvent('leonida:radio', { detail: this.电台信息() }));
  }

  private 关闭电台源(): void {
    const 源 = this.电台播放源;
    this.电台播放源 = null;
    if (源) {
      try { 源.stop(); 源.disconnect(); } catch (错误) { 记录静默异常('音响', '释放播放源失败', 错误, { 频控: 200 }); }
    }
  }

  挂起(): void {
    if (!this.上下文 || this.挂起中) return;
    this.挂起中 = true;
    try { void this.上下文.suspend(); } catch (错误) { 记录静默异常('音响', '挂起上下文失败', 错误, { 频控: 60 }); }
  }

  恢复(): void {
    if (!this.上下文) return;
    this.挂起中 = false;
    try { void this.上下文.resume(); } catch (错误) { 记录静默异常('音响', '恢复上下文失败', 错误, { 频控: 60 }); }
  }

  dispose(): void {
    this.销毁();
  }

  销毁(): void {
    this.已销毁 = true;
    this.关闭电台();
    this.关闭载具声部();
    for (const 声部 of this.警笛声部) {
      try { 声部.源.stop(); 声部.源.disconnect(); } catch (错误) { 记录静默异常('音响', '释放警笛声部失败', 错误, { 频控: 200 }); }
    }
    this.警笛声部 = [];
    for (const 停 of this.活动声部.values()) {
      try { 停(); } catch (错误) { 记录静默异常('音响', '停止活动声部失败', 错误, { 频控: 200 }); }
    }
    this.活动声部.clear();
    this.声部池.清空();
    for (const 名 of ['城市', '室内', '人群'] as const) {
      try { this.环境源[名]?.stop(); this.环境源[名]?.disconnect(); } catch (错误) { 记录静默异常('音响', '释放环境源失败', 错误, { 频控: 200 }); }
    }
    const 上下文 = this.上下文;
    if (上下文) {
      try { void 上下文.close(); } catch (错误) { 记录静默异常('音响', '关闭上下文失败', 错误, { 频控: 20 }); }
    }
    this.上下文 = null;
    this.context = null;
    this.已解锁 = false;
  }
}

function 优先级(值: number): number {
  return 值;
}

function now毫秒(): number {
  return typeof performance !== 'undefined' ? performance.now() : Date.now();
}

function 转音频缓冲(上下文: AudioContext, 脉冲: 脉冲响应): AudioBuffer {
  const 缓冲 = 上下文.createBuffer(2, 脉冲.左.length, 脉冲.采样率);
  缓冲.copyToChannel(脉冲.左 as Float32Array<ArrayBuffer>, 0);
  缓冲.copyToChannel(脉冲.右 as Float32Array<ArrayBuffer>, 1);
  return 缓冲;
}

function 配置声像(声像: PannerNode, 参考米: number, 最大米: number, 滚动: number): void {
  声像.panningModel = 'HRTF';
  声像.distanceModel = 'inverse';
  声像.refDistance = 参考米;
  声像.maxDistance = 最大米;
  声像.rolloffFactor = 滚动 * 0.6;
  声像.coneInnerAngle = 360;
  声像.coneOuterAngle = 360;
  声像.coneOuterGain = 1;
}

function 设置声像位置(声像: PannerNode, 位置: 三维, 时刻: number): void {
  if (声像.positionX) {
    声像.positionX.setValueAtTime(位置.x, 时刻);
    声像.positionY.setValueAtTime(位置.y, 时刻);
    声像.positionZ.setValueAtTime(位置.z, 时刻);
  } else {
    声像.setPosition(位置.x, 位置.y, 位置.z);
  }
}

function 释放节点(声部: 一次性声部): void {
  try {
    声部.源.disconnect();
    声部.增益.disconnect();
    声部.声像.disconnect();
    声部.湿声.disconnect();
  } catch (错误) { 记录静默异常('音响', '清理声部链失败', 错误, { 频控: 200 }); }
}

function 读取当前武器(): string {
  const 全局 = globalThis as unknown as { __leonidaWorld?: { 快照?: { self?: { weapon?: string } } } };
  const 武器 = 全局.__leonidaWorld?.快照?.self?.weapon;
  return typeof 武器 === 'string' && 武器.length > 0 ? 武器 : 'pistol';
}

function 生成限幅曲线(阈值: number, 段数: number): Float32Array {
  const 曲线 = new Float32Array(段数);
  for (let 索引 = 0; 索引 < 段数; 索引 += 1) {
    const x = (索引 / (段数 - 1)) * 2 - 1;
    const 绝对 = Math.abs(x);
    const 压缩 = 绝对 <= 阈值 ? 绝对 : 阈值 + (1 - 阈值) * Math.tanh((绝对 - 阈值) / Math.max(0.001, 1 - 阈值));
    曲线[索引] = Math.sign(x) * 压缩;
  }
  return 曲线;
}
