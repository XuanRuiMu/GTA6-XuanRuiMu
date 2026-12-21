import { 建动作编排, 编排当前阶段, 编排目录表, type 动作编排, type 编排动作名, type 编排阶段名 } from '../../shared/domain/动作编排.js';
import { 连段窗口毫秒 } from '../../shared/domain/近战领域.js';
import { 取文本 } from '../locales/index.js';
import { 当前按键占位符 } from '../input/绑定.js';
import { 近战长按阈值毫秒, type 近战蓄力状态 } from './战斗输入.js';
import { 读取近战快照 } from '../../shared/protocol/消息协议.js';

export const 近战指引容器id = 'melee-guide';
export const 蓄力档阈值毫秒 = 近战长按阈值毫秒;
export const 连段点数 = 3;
export const 轻击段数 = 轻击段数上限();
export const 判定弧半幅度 = 90;
export const 蓄力环半径 = 30;
export const 判定弧半径 = 48;
export const 快照有效毫秒 = 120;

function 轻击段数上限(): number {
  return 编排目录表.轻击.分段?.length ?? 3;
}

function 数(值: unknown, 回退 = 0): number {
  const 结果 = Number(值);
  return Number.isFinite(结果) ? 结果 : 回退;
}

function 夹(值: number, 下限 = 0, 上限 = 1): number {
  return Math.max(下限, Math.min(上限, 值));
}

export type 蓄力档位状态 = Readonly<{ 档: 0 | 1; 比例: number }>;

export function 蓄力档位(按住毫秒: unknown): 蓄力档位状态 {
  const 毫秒 = Math.max(0, 数(按住毫秒));
  return Object.freeze({ 档: 毫秒 >= 蓄力档阈值毫秒 ? 1 : 0, 比例: 夹(毫秒 / 蓄力档阈值毫秒) });
}

export type 出招线索 = Readonly<{ 动作: '轻击' | '重击'; 段: number; 起手偏移毫秒: number }>;

export function 推断出招(近战: Record<string, unknown> | null | undefined): 出招线索 | null {
  if (!近战 || 近战.阶段 !== '挥招') return null;
  const 连段 = Math.max(0, Math.floor(数(近战.连段)));
  const 动作: '轻击' | '重击' = 连段 >= 1 ? '轻击' : '重击';
  const 出招毫秒 = 编排目录表[动作].出招预算毫秒;
  const 剩余 = Math.max(0, Math.min(出招毫秒, 数(近战.剩余毫秒)));
  return Object.freeze({
    动作,
    段: 连段 >= 1 ? Math.min(连段, 轻击段数) : 1,
    起手偏移毫秒: Math.max(0, 出招毫秒 - 剩余)
  });
}

export function 建挥招编排(线索: 出招线索 | null): 动作编排 | null {
  if (!线索) return null;
  const 结果 = 建动作编排({ 编排id: `快照:${线索.动作}:${线索.段}`, 动作: 线索.动作, 发起者: '自己', 段: 线索.段 });
  return '编排' in 结果 ? 结果.编排 : null;
}

export type 挥招阶段视图 = Readonly<{ 阶段: 编排阶段名; 进度: number; 命中帧毫秒: number | null }>;

export function 挥招阶段(编排: 动作编排 | null, 已过毫秒: unknown): 挥招阶段视图 | null {
  if (!编排) return null;
  const { 阶段, 进度 } = 编排当前阶段(编排, Math.max(0, 数(已过毫秒)));
  return Object.freeze({ 阶段, 进度, 命中帧毫秒: 编排.命中帧毫秒 });
}

export type 连段点视图 = Readonly<{ 已用: number; 下一段: number; 窗口内: boolean; 窗口比例: number }>;

export function 连段点(连段: unknown, 窗口剩余毫秒: unknown): 连段点视图 {
  const 已用 = Math.max(0, Math.min(连段点数, Math.floor(数(连段))));
  const 剩余 = Math.max(0, 数(窗口剩余毫秒));
  const 窗口内 = 已用 >= 1 && 已用 < 连段点数 && 剩余 > 0 && 剩余 <= 连段窗口毫秒;
  return Object.freeze({
    已用,
    下一段: 已用 >= 连段点数 ? 1 : 已用 + 1,
    窗口内,
    窗口比例: 窗口内 ? 夹(剩余 / 连段窗口毫秒) : 0
  });
}

export type 窗口符号类别 = '反击窗口' | '处决' | '被擒' | '倒地' | '格挡' | '擒拿';

export type 窗口符号 = Readonly<{ 类别: 窗口符号类别; 文案: string; 优先级: number }>;

export function 窗口符号集(近战: Record<string, unknown> | null | undefined, 可处决 = false): readonly 窗口符号[] {
  const 源 = 读取近战快照(近战);
  const 符号: 窗口符号[] = [];
  if (可处决) 符号.push(Object.freeze({ 类别: '处决', 文案: 取文本('战斗.处决.提示', 当前按键占位符()), 优先级: 5 }));
  if (源.可反击) 符号.push(Object.freeze({ 类别: '反击窗口', 文案: 取文本('战斗.近战.反击窗口'), 优先级: 4 }));
  if (源.被擒) 符号.push(Object.freeze({ 类别: '被擒', 文案: 取文本('战斗.近战.挣脱提示', 当前按键占位符()), 优先级: 6 }));
  else if (源.倒地) 符号.push(Object.freeze({ 类别: '倒地', 文案: 取文本('战斗.近战.倒地提示'), 优先级: 3 }));
  else if (源.阶段 === '格挡') 符号.push(Object.freeze({ 类别: '格挡', 文案: 取文本('战斗.近战.格挡中'), 优先级: 2 }));
  else if (源.阶段 === '擒拿' || 源.阶段 === '锁喉') 符号.push(Object.freeze({ 类别: '擒拿', 文案: 取文本('战斗.近战.擒拿中'), 优先级: 2 }));
  return Object.freeze(符号);
}

export function 推进毫秒(采样时刻: number, 现在: number, 上限: number = 快照有效毫秒): number {
  return Math.min(Math.max(0, 数(现在) - 数(采样时刻)), Math.max(0, 数(上限)));
}

export function 由快照取挥招(近战: Record<string, unknown> | null | undefined, 采样偏移毫秒: number): 挥招阶段视图 | null {
  const 线索 = 推断出招(近战);
  if (!线索) return null;
  return 挥招阶段(建挥招编排(线索), 线索.起手偏移毫秒 + Math.max(0, 数(采样偏移毫秒)));
}

export function 由快照取连段窗口剩余(近战: Record<string, unknown> | null | undefined, 采样偏移毫秒: number): number {
  const 源 = 读取近战快照(近战);
  return Math.max(0, 源.连段窗口剩余 - Math.max(0, 数(采样偏移毫秒)));
}

export type 编排启动载荷 = Readonly<{
  编排id: string;
  动作: 编排动作名;
  段?: number;
  命中帧毫秒?: number | null;
  前摇毫秒?: number;
  收招毫秒?: number;
  总毫秒?: number;
  可取消?: boolean;
}>;

export type 编排结算载荷 = Readonly<{ 编排id: string; 动作?: 编排动作名; 结果?: string }>;

type 挥招状态 = { 编排: 动作编排; 采样时刻: number; 起手偏移毫秒: number };

type 快照状态 = { 近战: Record<string, unknown>; 可处决: boolean; 采样时刻: number; 线索: 出招线索 | null };

type 蓄力状态 = { 按住: boolean; 采样毫秒: number; 采样时刻: number };

export type 近战指引接口 = {
  挂载(): HTMLElement | null;
  更新快照(近战: Record<string, unknown> | null | undefined, 可处决?: boolean, 现在?: number): void;
  更新蓄力(状态: 近战蓄力状态 | null, 现在?: number): void;
  应用编排启动(载荷: 编排启动载荷 | null | undefined, 现在?: number): void;
  应用编排结算(载荷: 编排结算载荷 | null | undefined): void;
  每帧(现在?: number): void;
  销毁(): void;
};

const 环周长 = (半径: number): number => 2 * Math.PI * 半径;

export class 近战指引 implements 近战指引接口 {
  private 容器: HTMLElement | null = null;
  private 蓄力填充: SVGCircleElement | null = null;
  private 判定弧组: SVGGElement | null = null;
  private 连段节点: HTMLElement[] = [];
  private 符号容器: HTMLElement | null = null;
  private 无障碍区: HTMLElement | null = null;
  private 快照: 快照状态 | null = null;
  private 事件挥招: 挥招状态 | null = null;
  private 蓄力: 蓄力状态 | null = null;
  private 符号签名 = '';
  private 循环中 = false;
  private 上次签名 = '';
  private readonly 启动监听 = (事件: Event): void => {
    const 详情 = (事件 as CustomEvent<{ payload?: 编排启动载荷 }>).detail;
    this.应用编排启动(详情?.payload);
  };
  private readonly 结算监听 = (事件: Event): void => {
    const 详情 = (事件 as CustomEvent<{ payload?: 编排结算载荷 }>).detail;
    this.应用编排结算(详情?.payload);
  };

  挂载(): HTMLElement | null {
    if (typeof document === 'undefined' || !document.body) return null;
    if (this.容器 && this.容器.isConnected) return this.容器;
    const 既有 = document.getElementById(近战指引容器id);
    if (既有) {
      this.接管(既有);
      return 既有;
    }
    const 容器 = document.createElement('div');
    容器.id = 近战指引容器id;
    容器.dataset.visible = '0';
    容器.setAttribute('aria-hidden', 'true');

    const 判定弧 = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    判定弧.setAttribute('viewBox', `0 0 ${判定弧半径 * 2 + 8} ${判定弧半径 * 2 + 8}`);
    判定弧.classList.add('mg-arc');
    判定弧.style.width = `${判定弧半径 * 2 + 8}px`;
    判定弧.style.height = `${判定弧半径 * 2 + 8}px`;
    判定弧.style.left = `${-(判定弧半径 + 4)}px`;
    判定弧.style.top = `${-(判定弧半径 + 4)}px`;
    const 弧组 = document.createElementNS('http://www.w3.org/2000/svg', 'g');
    弧组.setAttribute('class', 'mg-arc-sweep');
    const 弧线 = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
    弧线.setAttribute('cx', String(判定弧半径 + 4));
    弧线.setAttribute('cy', String(判定弧半径 + 4));
    弧线.setAttribute('r', String(判定弧半径));
    弧线.setAttribute('class', 'mg-arc-line');
    弧线.setAttribute('stroke-dasharray', `${环周长(判定弧半径) * 0.25} ${环周长(判定弧半径)}`);
    弧组.appendChild(弧线);
    判定弧.appendChild(弧组);

    const 蓄力环 = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    蓄力环.setAttribute('viewBox', `0 0 ${蓄力环半径 * 2 + 8} ${蓄力环半径 * 2 + 8}`);
    蓄力环.classList.add('mg-charge');
    蓄力环.style.width = `${蓄力环半径 * 2 + 8}px`;
    蓄力环.style.height = `${蓄力环半径 * 2 + 8}px`;
    蓄力环.style.left = `${-(蓄力环半径 + 4)}px`;
    蓄力环.style.top = `${-(蓄力环半径 + 4)}px`;
    const 底盘 = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
    底盘.setAttribute('cx', String(蓄力环半径 + 4));
    底盘.setAttribute('cy', String(蓄力环半径 + 4));
    底盘.setAttribute('r', String(蓄力环半径));
    底盘.setAttribute('class', 'mg-charge-track');
    const 填充 = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
    填充.setAttribute('cx', String(蓄力环半径 + 4));
    填充.setAttribute('cy', String(蓄力环半径 + 4));
    填充.setAttribute('r', String(蓄力环半径));
    填充.setAttribute('class', 'mg-charge-fill');
    填充.setAttribute('stroke-dasharray', `${环周长(蓄力环半径)}`);
    填充.setAttribute('stroke-dashoffset', `${环周长(蓄力环半径)}`);
    蓄力环.append(底盘, 填充);

    const 连段 = document.createElement('div');
    连段.className = 'mg-combo';
    连段.dataset.combo = '0';
    const 点们: HTMLElement[] = [];
    for (let 序 = 1; 序 <= 连段点数; 序++) {
      const 点 = document.createElement('i');
      点.className = 'mg-dot';
      点.dataset.dot = String(序);
      点.dataset.on = '0';
      点们.push(点);
      连段.appendChild(点);
    }
    this.连段节点 = 点们;

    const 符号 = document.createElement('div');
    符号.className = 'mg-windows';
    符号.dataset.window = '0';

    const 无障碍 = document.createElement('div');
    无障碍.className = 'mg-live visually-hidden';
    无障碍.setAttribute('role', 'status');
    无障碍.setAttribute('aria-live', 'polite');

    容器.append(判定弧, 蓄力环, 连段, 符号, 无障碍);
    document.body.appendChild(容器);
    this.容器 = 容器;
    this.蓄力填充 = 填充;
    this.判定弧组 = 弧组;
    this.符号容器 = 符号;
    this.无障碍区 = 无障碍;
    this.符号签名 = '';
    this.上次签名 = '';
    if (typeof window !== 'undefined') {
      window.addEventListener('leonida:action-started', this.启动监听);
      window.addEventListener('leonida:action-resolved', this.结算监听);
    }
    return 容器;
  }

  更新快照(近战: Record<string, unknown> | null | undefined, 可处决 = false, 现在?: number): void {
    const 时刻 = 数(现在, typeof performance === 'undefined' ? Date.now() : performance.now());
    const 源 = 近战 && typeof 近战 === 'object' ? 近战 : {};
    this.快照 = { 近战: 源, 可处决, 采样时刻: 时刻, 线索: 推断出招(源) };
    this.每帧(时刻);
  }

  更新蓄力(状态: 近战蓄力状态 | null, 现在?: number): void {
    const 时刻 = 数(现在, typeof performance === 'undefined' ? Date.now() : performance.now());
    if (!状态 || 状态.按住 !== true) {
      this.蓄力 = null;
    } else {
      this.蓄力 = { 按住: true, 采样毫秒: Math.max(0, 数(状态.按住毫秒)), 采样时刻: 时刻 };
    }
    this.每帧(时刻);
  }

  应用编排启动(载荷: 编排启动载荷 | null | undefined, 现在?: number): void {
    if (!载荷 || typeof 载荷.编排id !== 'string' || !载荷.编排id) return;
    if (!Object.hasOwn(编排目录表, 载荷.动作)) return;
    const 结果 = 建动作编排({ 编排id: 载荷.编排id, 动作: 载荷.动作, 发起者: '自己', 段: Number.isInteger(载荷.段) ? 载荷.段 : 1 });
    if (!('编排' in 结果)) return;
    const 时刻 = 数(现在, typeof performance === 'undefined' ? Date.now() : performance.now());
    this.事件挥招 = { 编排: 结果.编排, 采样时刻: 时刻, 起手偏移毫秒: 0 };
  }

  应用编排结算(载荷: 编排结算载荷 | null | undefined): void {
    if (!载荷 || !this.事件挥招) return;
    if (载荷.编排id === this.事件挥招.编排.编排id) this.事件挥招 = null;
  }

  每帧(现在?: number): void {
    if (typeof document === 'undefined') return;
    const 时刻 = 数(现在, typeof performance === 'undefined' ? Date.now() : performance.now());
    const 容器 = this.挂载();
    if (!容器) return;
    const 蓄力 = this.取蓄力(时刻);
    const 挥招 = this.取挥招(时刻);
    const 点 = 连段点(读取近战快照(this.快照?.近战).连段, this.当前连段窗口剩余(时刻));
    const 符号 = 窗口符号集(this.快照?.近战, this.快照?.可处决 === true);
    const 签名 = [
      蓄力 ? `充${蓄力.档}:${蓄力.比例.toFixed(2)}` : '充-',
      挥招 ? `${挥招.阶段}:${挥招.进度.toFixed(3)}` : '弧-',
      点.已用, 点.窗口内 ? 点.窗口比例.toFixed(2) : 0,
      符号.map(项 => 项.类别).join(',')
    ].join('|');
    if (签名 === this.上次签名) {
      if (this.需要动画(时刻)) this.启动循环();
      return;
    }
    this.上次签名 = 签名;
    const 可见 = Boolean(蓄力) || Boolean(挥招) || 点.已用 > 0 || 符号.length > 0;
    if (容器.dataset.visible !== (可见 ? '1' : '0')) 容器.dataset.visible = 可见 ? '1' : '0';
    const 充 = 蓄力 ? '1' : '0';
    if (容器.dataset.charge !== 充) 容器.dataset.charge = 充;
    if (this.蓄力填充) {
      const 偏移 = 环周长(蓄力环半径) * (1 - (蓄力?.比例 ?? 0));
      this.蓄力填充.setAttribute('stroke-dashoffset', 偏移.toFixed(2));
      this.蓄力填充.dataset.tier = String(蓄力?.档 ?? 0);
    }
    if (this.判定弧组) {
      const 进度 = 挥招?.阶段 === '前摇' ? 挥招.进度 : 挥招 ? 1 : 0;
      const 角 = -判定弧半幅度 + 进度 * 判定弧半幅度 * 2;
      this.判定弧组.setAttribute('transform', `rotate(${角.toFixed(1)} ${判定弧半径 + 4} ${判定弧半径 + 4})`);
      this.判定弧组.dataset.phase = 挥招?.阶段 ?? '无';
    }
    for (const 节 of this.连段节点) {
      const 序 = Number(节.dataset.dot);
      const 亮 = 序 <= 点.已用;
      const 下一 = 点.窗口内 && 序 === 点.下一段;
      节.dataset.on = 亮 ? '1' : '0';
      节.dataset.next = 下一 ? '1' : '0';
    }
    const 连段框 = 容器.querySelector<HTMLElement>('.mg-combo');
    if (连段框) {
      const 状态 = 点.窗口内 ? 'window' : 点.已用 > 0 ? 'used' : 'off';
      if (连段框.dataset.combo !== 状态) 连段框.dataset.combo = 状态;
      const 比例 = 点.窗口内 ? 点.窗口比例.toFixed(2) : '0';
      if (连段框.style.getPropertyValue('--mg-window') !== 比例) 连段框.style.setProperty('--mg-window', 比例);
    }
    this.渲染符号(符号);
    if (this.无障碍区) {
      const 文案 = 符号.map(项 => 项.文案).join(' · ');
      if (this.无障碍区.textContent !== 文案) this.无障碍区.textContent = 文案;
    }
    if (this.需要动画(时刻)) this.启动循环();
  }

  销毁(): void {
    if (typeof window !== 'undefined') {
      window.removeEventListener('leonida:action-started', this.启动监听);
      window.removeEventListener('leonida:action-resolved', this.结算监听);
    }
    this.容器?.remove();
    this.容器 = null;
    this.蓄力填充 = null;
    this.判定弧组 = null;
    this.符号容器 = null;
    this.无障碍区 = null;
    this.连段节点 = [];
    this.快照 = null;
    this.事件挥招 = null;
    this.蓄力 = null;
    this.符号签名 = '';
    this.上次签名 = '';
    this.循环中 = false;
  }

  private 取蓄力(时刻: number): 蓄力档位状态 | null {
    const 源 = this.蓄力 ?? this.读总线蓄力(时刻);
    if (!源?.按住) return null;
    const 档 = 蓄力档位(源.采样毫秒 + Math.max(0, 时刻 - 源.采样时刻));
    return 档;
  }

  private 读总线蓄力(时刻: number): 蓄力状态 | null {
    const 总线 = (globalThis as { __game?: { 战斗输入?: { 取近战蓄力?: () => 近战蓄力状态 } } }).__game?.战斗输入;
    if (!总线 || typeof 总线.取近战蓄力 !== 'function') return null;
    let 状态: 近战蓄力状态;
    try { 状态 = 总线.取近战蓄力(); } catch { return null; }
    if (!状态 || 状态.按住 !== true) return null;
    return { 按住: true, 采样毫秒: Math.max(0, 数(状态.按住毫秒)), 采样时刻: 时刻 };
  }

  private 取挥招(时刻: number): 挥招阶段视图 | null {
    const 事件源 = this.事件挥招;
    if (事件源) {
      const 已过 = 事件源.起手偏移毫秒 + Math.min(Math.max(0, 时刻 - 事件源.采样时刻), 事件源.编排.总毫秒);
      return 挥招阶段(事件源.编排, 已过);
    }
    const 快照 = this.快照;
    if (!快照) return null;
    return 由快照取挥招(快照.近战, 推进毫秒(快照.采样时刻, 时刻));
  }

  private 当前连段窗口剩余(时刻: number): number {
    const 快照 = this.快照;
    if (!快照) return 0;
    return 由快照取连段窗口剩余(快照.近战, 推进毫秒(快照.采样时刻, 时刻));
  }

  private 接管(容器: HTMLElement): void {
    this.容器 = 容器;
    this.蓄力填充 = 容器.querySelector<SVGCircleElement>('.mg-charge-fill');
    this.判定弧组 = 容器.querySelector<SVGGElement>('.mg-arc-sweep');
    this.连段节点 = [...容器.querySelectorAll<HTMLElement>('.mg-dot')];
    this.符号容器 = 容器.querySelector<HTMLElement>('.mg-windows');
    this.无障碍区 = 容器.querySelector<HTMLElement>('.mg-live');
    this.符号签名 = '';
    this.上次签名 = '';
  }

  private 需要动画(时刻: number): boolean {
    if (this.取蓄力(时刻)) return true;
    return Boolean(this.取挥招(时刻));
  }

  private 启动循环(): void {
    if (this.循环中 || typeof requestAnimationFrame !== 'function') return;
    this.循环中 = true;
    requestAnimationFrame(() => {
      this.循环中 = false;
      const 现在 = typeof performance === 'undefined' ? Date.now() : performance.now();
      this.每帧(现在);
    });
  }

  private 渲染符号(符号: readonly 窗口符号[]): void {
    const 容器 = this.符号容器;
    if (!容器) return;
    const 签名 = 符号.map(项 => 项.类别).join(',');
    if (签名 !== this.符号签名) {
      this.符号签名 = 签名;
      容器.replaceChildren(...符号.map(项 => {
        const 节点 = document.createElement('span');
        节点.className = 'mg-window';
        节点.dataset.window = 项.类别;
        节点.textContent = 项.文案;
        return 节点;
      }));
    }
    const 开 = 符号.length > 0 ? '1' : '0';
    if (容器.dataset.window !== 开) 容器.dataset.window = 开;
  }
}
