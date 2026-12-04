import { 取文本, 订阅语言变更 } from '../locales/index.js';
import * as 意图 from '../input/意图.js';

type 篮球发送 = (type: string, payload: Record<string, unknown>) => void;
type 提示回调 = (value: string) => void;
type 篮球状态 = { 篮球得分: number; 篮球剩余毫秒: number; 篮球投篮数: number; 篮球目标: number; 篮球进行中: boolean; 篮球冷却到: number };

const 蓄力周期 = 1400;

export class 篮球系统 {
  private 发送: 篮球发送;
  private 提示: 提示回调;
  private 状态: 篮球状态 = { 篮球得分: 0, 篮球剩余毫秒: 0, 篮球投篮数: 0, 篮球目标: 0.5, 篮球进行中: false, 篮球冷却到: 0 };
  private 激活 = false;
  private 退出上下文: (() => void) | null = null;
  private 蓄力中 = false;
  private 蓄力进度 = 0;
  private 蓄力方向 = 1;
  private 上次时间 = 0;
  private 帧循环 = 0;
  private 冷却计时 = 0;
  private 等待激活 = false;
  private 蓄力条: HTMLElement | null = null;
  private 目标环: HTMLElement | null = null;
  private 充能: HTMLElement | null = null;
  private 触屏按钮: HTMLElement | null = null;
  private readonly 键处理: (e: KeyboardEvent) => void;
  private readonly 触屏松开: (e: Event) => void;
  private readonly 帧: (now: number) => void;

  constructor(发送: 篮球发送, 提示: 提示回调) {
    this.发送 = 发送;
    this.提示 = 提示;
    this.蓄力条 = document.getElementById('shot-meter');
    this.目标环 = document.getElementById('shot-target');
    this.充能 = document.getElementById('shot-charge');
    this.键处理 = e => this.处理键(e);
    this.触屏松开 = () => this.结束蓄力();
    this.帧 = now => this.处理帧(now);
    this.触屏按钮 = this.创建触屏按钮();
    订阅语言变更(() => { if (this.触屏按钮) this.触屏按钮.textContent = 取文本('篮球.投篮'); });
  }

  private 创建触屏按钮(): HTMLElement | null {
    const 容器 = document.getElementById('touch-controls');
    if (!容器) return null;
    const 按钮 = document.createElement('button');
    按钮.type = 'button';
    按钮.className = 'touch-action shoot-btn';
    按钮.textContent = 取文本('篮球.投篮');
    按钮.hidden = true;
    容器.appendChild(按钮);
    按钮.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); this.开始蓄力(); });
    for (const 类型 of ['pointerup', 'pointercancel', 'lostpointercapture']) 按钮.addEventListener(类型, this.触屏松开);
    return 按钮;
  }

  激活模式(): void {
    if (this.激活 || this.等待激活) return;
    const 冷却剩余 = this.状态.篮球冷却到 - Date.now();
    if (冷却剩余 > 0) {
      this.等待激活 = true;
      this.提示(`${取文本('篮球.冷却中')} ${this.冷却文本(冷却剩余)}`);
      this.冷却计时 = window.setTimeout(() => {
        this.冷却计时 = 0;
        this.等待激活 = false;
        this.开始会话();
      }, 冷却剩余 + 20);
      return;
    }
    this.开始会话();
  }

  private 开始会话(): void {
    if (this.激活) return;
    this.激活 = true;
    this.蓄力中 = false;
    this.蓄力进度 = 0;
    this.蓄力方向 = 1;
    this.上次时间 = 0;
    document.body.dataset.basketball = 'on';
    this.退出上下文 = 意图.注册上下文(() => (this.激活 ? ['篮球'] : []));
    window.addEventListener('keydown', this.键处理);
    window.addEventListener('keyup', this.键处理);
    if (this.触屏按钮) this.触屏按钮.hidden = false;
    this.帧循环 = requestAnimationFrame(this.帧);
    this.发送('basketball:start', {});
  }

  退出模式(): void {
    if (this.冷却计时) window.clearTimeout(this.冷却计时);
    this.冷却计时 = 0;
    this.等待激活 = false;
    if (!this.激活) return;
    this.激活 = false;
    this.蓄力中 = false;
    if (this.帧循环) cancelAnimationFrame(this.帧循环);
    this.帧循环 = 0;
    delete document.body.dataset.basketball;
    this.退出上下文?.();
    this.退出上下文 = null;
    window.removeEventListener('keydown', this.键处理);
    window.removeEventListener('keyup', this.键处理);
    if (this.触屏按钮) this.触屏按钮.hidden = true;
    if (this.蓄力条) this.蓄力条.classList.add('hidden');
  }

  更新状态(状态: 篮球状态): void {
    this.状态 = 状态;
    if (this.目标环) this.目标环.style.left = `${状态.篮球目标 * 100}%`;
  }

  private 处理帧(now: number): void {
    if (!this.激活) return;
    if (!this.蓄力中) { this.上次时间 = now; this.帧循环 = requestAnimationFrame(this.帧); return; }
    if (!this.上次时间) this.上次时间 = now;
    const dt = now - this.上次时间;
    this.上次时间 = now;
    this.蓄力进度 += (this.蓄力方向 * dt) / 蓄力周期;
    if (this.蓄力进度 >= 1) { this.蓄力进度 = 1; this.蓄力方向 = -1; }
    if (this.蓄力进度 <= 0) { this.蓄力进度 = 0; this.蓄力方向 = 1; }
    if (this.充能) this.充能.style.width = `${this.蓄力进度 * 100}%`;
    if (this.蓄力条) this.蓄力条.setAttribute('aria-valuenow', String(Math.round(this.蓄力进度 * 100)));
    this.帧循环 = requestAnimationFrame(this.帧);
  }

  private 处理键(e: KeyboardEvent): void {
    if (!意图.是(e, '蓄力') || e.repeat) return;
    e.preventDefault();
    if (e.type === 'keydown') this.开始蓄力();
    else this.结束蓄力();
  }

  private 开始蓄力(): void {
    if (this.蓄力中 || !this.状态.篮球进行中) return;
    this.蓄力中 = true;
    this.蓄力进度 = 0;
    this.蓄力方向 = 1;
    this.上次时间 = 0;
    if (this.蓄力条) this.蓄力条.classList.remove('hidden');
  }

  private 结束蓄力(): void {
    if (!this.蓄力中) return;
    this.蓄力中 = false;
    const 释放值 = this.蓄力进度;
    this.蓄力进度 = 0;
    if (this.充能) this.充能.style.width = '0%';
    if (this.蓄力条) this.蓄力条.classList.add('hidden');
    if (this.状态.篮球进行中) this.发送('basketball:shoot', { release: 释放值 });
  }

  private 冷却文本(毫秒: number): string {
    const 总秒 = Math.max(0, Math.ceil(毫秒 / 1000));
    return `${Math.floor(总秒 / 60)}:${String(总秒 % 60).padStart(2, '0')}`;
  }
}
