import { 夹取 } from './随机.js';

const 双派 = Math.PI * 2;
const 最低赫兹 = 20;

class 双二阶 {
  private b0 = 1;
  private b1 = 0;
  private b2 = 0;
  private a1 = 0;
  private a2 = 0;
  private x1 = 0;
  private x2 = 0;
  private y1 = 0;
  private y2 = 0;

  设置(种类: '低通' | '高通' | '带通', 频率: number, 品质因数: number, 采样率: number): void {
    const 归一 = 夹取(频率 / 采样率, 最低赫兹 / 采样率, 0.45);
    const w0 = 双派 * 归一;
    const cos = Math.cos(w0);
    const sin = Math.sin(w0);
    const alpha = sin / (2 * Math.max(0.35, 品质因数));
    const a0 = 1 + alpha;
    if (种类 === '低通') {
      this.b0 = (1 - cos) / 2 / a0;
      this.b1 = (1 - cos) / a0;
      this.b2 = this.b0;
    } else if (种类 === '高通') {
      this.b0 = (1 + cos) / 2 / a0;
      this.b1 = -(1 + cos) / a0;
      this.b2 = this.b0;
    } else {
      this.b0 = alpha / a0;
      this.b1 = 0;
      this.b2 = -alpha / a0;
    }
    this.a1 = (-2 * cos) / a0;
    this.a2 = (1 - alpha) / a0;
  }

  处理(输入: number): number {
    const 输出 = this.b0 * 输入 + this.b1 * this.x1 + this.b2 * this.x2 - this.a1 * this.y1 - this.a2 * this.y2;
    this.x2 = this.x1;
    this.x1 = 输入;
    this.y2 = this.y1;
    this.y1 = 输出;
    return 输出;
  }

  重置(): void {
    this.x1 = 0;
    this.x2 = 0;
    this.y1 = 0;
    this.y2 = 0;
  }
}

export class 一阶低通 {
  private 系数 = 0;
  private 状态 = 0;

  constructor(截止赫兹: number, 采样率: number) {
    this.设置(截止赫兹, 采样率);
  }

  设置(截止赫兹: number, 采样率: number): void {
    const 归一 = 夹取(截止赫兹 / 采样率, 0.0001, 0.49);
    this.系数 = 1 - Math.exp(-双派 * 归一);
  }

  处理(输入: number): number {
    this.状态 += this.系数 * (输入 - this.状态);
    return this.状态;
  }

  重置(): void {
    this.状态 = 0;
  }
}

export class 一阶高通 {
  private 系数 = 0;
  private 输出 = 0;
  private 上次输入 = 0;

  constructor(截止赫兹: number, 采样率: number) {
    this.设置(截止赫兹, 采样率);
  }

  设置(截止赫兹: number, 采样率: number): void {
    const 归一 = 夹取(截止赫兹 / 采样率, 0.0001, 0.49);
    this.系数 = 1 - Math.exp(-双派 * 归一);
  }

  处理(输入: number): number {
    this.输出 = this.系数 * (this.输出 + 输入 - this.上次输入);
    this.上次输入 = 输入;
    return this.输出;
  }

  重置(): void {
    this.输出 = 0;
    this.上次输入 = 0;
  }
}

export class 状态变量滤波 {
  private 低通级 = new 双二阶();
  private 带通级 = new 双二阶();
  private 高通级 = new 双二阶();

  constructor(截止赫兹: number, 品质因数: number, 采样率: number) {
    this.设置(截止赫兹, 品质因数, 采样率);
  }

  设置(截止赫兹: number, 品质因数: number, 采样率: number): void {
    this.低通级.设置('低通', 截止赫兹, 品质因数, 采样率);
    this.带通级.设置('带通', 截止赫兹, 品质因数, 采样率);
    this.高通级.设置('高通', 截止赫兹, 品质因数, 采样率);
  }

  处理(输入: number): { 低通: number; 带通: number; 高通: number } {
    return {
      低通: this.低通级.处理(输入),
      带通: this.带通级.处理(输入),
      高通: this.高通级.处理(输入)
    };
  }

  重置(): void {
    this.低通级.重置();
    this.带通级.重置();
    this.高通级.重置();
  }
}

export class 谐振器 {
  private 级 = new 双二阶();
  private 增益 = 1;

  constructor(频率: number, 品质因数: number, 采样率: number) {
    this.设置(频率, 品质因数, 采样率);
  }

  设置(频率: number, 品质因数: number, 采样率: number): void {
    this.级.设置('带通', 频率, 品质因数, 采样率);
    this.增益 = Math.max(1, Math.sqrt(Math.max(0.35, 品质因数)));
  }

  处理(输入: number): number {
    return this.级.处理(输入) * this.增益;
  }

  重置(): void {
    this.级.重置();
  }
}

export function 应用低通(样本: Float32Array, 截止赫兹: number, 采样率: number, 品质因数 = 0.707): Float32Array {
  const 滤波 = new 状态变量滤波(截止赫兹, 品质因数, 采样率);
  const 结果 = new Float32Array(样本.length);
  for (let 索引 = 0; 索引 < 样本.length; 索引 += 1) {
    结果[索引] = 滤波.处理(样本[索引]).低通;
  }
  return 结果;
}

export function 应用高通(样本: Float32Array, 截止赫兹: number, 采样率: number, 品质因数 = 0.707): Float32Array {
  const 滤波 = new 状态变量滤波(截止赫兹, 品质因数, 采样率);
  const 结果 = new Float32Array(样本.length);
  for (let 索引 = 0; 索引 < 样本.length; 索引 += 1) {
    结果[索引] = 滤波.处理(样本[索引]).高通;
  }
  return 结果;
}

export function 应用带通(样本: Float32Array, 中心赫兹: number, 品质因数: number, 采样率: number): Float32Array {
  const 滤波 = new 状态变量滤波(中心赫兹, 品质因数, 采样率);
  const 结果 = new Float32Array(样本.length);
  for (let 索引 = 0; 索引 < 样本.length; 索引 += 1) {
    结果[索引] = 滤波.处理(样本[索引]).带通;
  }
  return 结果;
}

export function 应用软削波(样本: Float32Array, 增益: number): Float32Array {
  const 结果 = new Float32Array(样本.length);
  const 归一 = Math.tanh(增益);
  for (let 索引 = 0; 索引 < 样本.length; 索引 += 1) {
    结果[索引] = Math.tanh(样本[索引] * 增益) / 归一;
  }
  return 结果;
}

export function 均方根(样本: Float32Array): number {
  if (样本.length === 0) return 0;
  let 累计 = 0;
  for (let 索引 = 0; 索引 < 样本.length; 索引 += 1) {
    累计 += 样本[索引] * 样本[索引];
  }
  return Math.sqrt(累计 / 样本.length);
}

export function 频带能量(样本: Float32Array, 中心赫兹: number, 品质因数: number, 采样率: number): number {
  return 均方根(应用带通(样本, 中心赫兹, 品质因数, 采样率));
}

const 谱带 = Object.freeze([120, 320, 700, 1500, 2800, 5000, 8000]);

export function 谱质心(样本: Float32Array, 采样率: number): number {
  let 能量和 = 0;
  let 加权和 = 0;
  for (const 中心 of 谱带) {
    const 能量 = 频带能量(样本, 中心, 1.2, 采样率);
    const 平方 = 能量 * 能量;
    能量和 += 平方;
    加权和 += 平方 * 中心;
  }
  return 能量和 > 0 ? 加权和 / 能量和 : 0;
}
