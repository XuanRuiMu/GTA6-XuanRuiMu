import { 载具声音表, 载具混音, type 载具声型 } from '../合成参数.js';
import { 创建种子随机, 哈希种子, 取范围, 夹取 } from './随机.js';
import { 白噪声, 粉噪声 } from './噪声.js';
import { 状态变量滤波, 一阶低通, 一阶高通 } from './滤波.js';
import { 生成振荡, 生成扫频 } from './波形.js';

export type 转速层 = '怠速' | '中速' | '高速';

const 层比例: Readonly<Record<转速层, number>> = Object.freeze({ 怠速: 0, 中速: 0.45, 高速: 1 });
const 谐波增益 = Object.freeze([1, 0.52, 0.34, 0.2, 0.12, 0.07]);

function 循环平滑(样本: Float32Array, 采样率: number): Float32Array {
  const 交叉 = Math.max(1, Math.round(0.04 * 采样率));
  for (let 索引 = 0; 索引 < 交叉; 索引 += 1) {
    const 权重 = 索引 / 交叉;
    样本[索引] = 样本[索引] * 权重 + 样本[样本.length - 交叉 + 索引] * (1 - 权重);
  }
  return 样本;
}

export function 生成引擎环路(声型: 载具声型, 层: 转速层, 采样率: number, 种子 = 1): Float32Array {
  const 参数 = 载具声音表[声型] ?? 载具声音表.轿车;
  const 比例 = 层比例[层];
  const 基频 = 参数.怠速赫兹 + (参数.上限赫兹 - 参数.怠速赫兹) * 比例;
  const 长度 = Math.round(载具混音.引擎环路秒 * 采样率);
  const 结果 = new Float32Array(长度);
  const 随机 = 创建种子随机(哈希种子('引擎', 声型, 层, 种子));
  for (let 序号 = 0; 序号 < 谐波增益.length; 序号 += 1) {
    const 频率 = 基频 * (序号 + 1) * (1 + 取范围(随机, -0.004, 0.004));
    const 振荡 = 生成振荡(长度, 采样率, 频率, 序号 % 2 === 0 ? '锯齿' : '方波');
    const 增益 = 谐波增益[序号] * (1 - 比例 * 0.18);
    for (let 索引 = 0; 索引 < 长度; 索引 += 1) 结果[索引] += 振荡[索引] * 增益;
  }
  const 排气 = 粉噪声(长度, 创建种子随机(Math.floor(随机.下一个() * 0xffffff)));
  const 排气滤波 = new 状态变量滤波(基频 * 7, 0.8, 采样率);
  const 调制 = 生成振荡(长度, 采样率, 基频 * 0.5, '正弦');
  for (let 索引 = 0; 索引 < 长度; 索引 += 1) {
    const 脉冲 = 0.55 + 0.45 * Math.abs(调制[索引]);
    结果[索引] += 排气滤波.处理(排气[索引]).低通 * 参数.排气量 * 0.55 * 脉冲;
  }
  const 削波 = 1 + 比例 * 0.6;
  let 最大 = 0;
  for (let 索引 = 0; 索引 < 长度; 索引 += 1) {
    结果[索引] = Math.tanh(结果[索引] * 削波) / 削波;
    最大 = Math.max(最大, Math.abs(结果[索引]));
  }
  const 目标 = 0.55 + 比例 * 0.35;
  if (最大 > 0) {
    const 倍率 = 目标 / 最大;
    for (let 索引 = 0; 索引 < 长度; 索引 += 1) 结果[索引] *= 倍率;
  }
  return 循环平滑(结果, 采样率);
}

export function 生成轮胎摩擦(种子: number, 采样率: number): Float32Array {
  const 随机 = 创建种子随机(哈希种子('轮胎', 种子));
  const 长度 = Math.round(0.9 * 采样率);
  const 原始 = 白噪声(长度, 随机);
  const 带 = new 状态变量滤波(1500, 1.8, 采样率);
  const 结果 = new Float32Array(长度);
  for (let 索引 = 0; 索引 < 长度; 索引 += 1) {
    const 时间 = 索引 / 采样率;
    const 包络 = Math.min(1, 时间 / 0.08) * (1 - 时间 / 0.9);
    const 颤动 = 0.7 + 0.3 * Math.sin(时间 * Math.PI * 2 * 11);
    结果[索引] = 带.处理(原始[索引]).带通 * 包络 * 颤动;
  }
  return 归一(结果, 0.5);
}

export function 生成鸣笛(音高: number, 种子: number, 采样率: number): Float32Array {
  const 随机 = 创建种子随机(哈希种子('鸣笛', 种子));
  const 长度 = Math.round(载具混音.喇叭秒 * 采样率);
  const 基 = 夹取(音高, 260, 620);
  const 低 = 生成振荡(长度, 采样率, 基, '方波');
  const 高 = 生成振荡(长度, 采样率, 基 * 1.26, '方波');
  const 低通 = new 一阶低通(2600 + 随机.下一个() * 600, 采样率);
  const 结果 = new Float32Array(长度);
  for (let 索引 = 0; 索引 < 长度; 索引 += 1) {
    const 时间 = 索引 / 采样率;
    const 包络 = Math.min(1, 时间 / 0.015) * Math.min(1, (载具混音.喇叭秒 - 时间) / 0.05);
    结果[索引] = 低通.处理((低[索引] * 0.6 + 高[索引] * 0.5)) * 包络;
  }
  return 归一(结果, 0.5);
}

export function 生成碰撞(强度: number, 种子: number, 采样率: number): Float32Array {
  const 随机 = 创建种子随机(哈希种子('碰撞', 种子));
  const 力度 = 夹取(强度, 0, 1);
  const 长度 = Math.round((0.35 + 力度 * 0.5) * 采样率);
  const 原始 = 白噪声(长度, 随机);
  const 低通 = new 一阶低通(900 + 力度 * 2600, 采样率);
  const 低频 = 生成扫频(长度, 采样率, 120 + 力度 * 60, 48, '正弦', false);
  const 结果 = new Float32Array(长度);
  const 包络常数 = (0.06 + 力度 * 0.12) * 采样率;
  for (let 索引 = 0; 索引 < 长度; 索引 += 1) {
    const 包络 = Math.exp(-索引 / 包络常数);
    结果[索引] = (低通.处理(原始[索引]) * 1.1 + 低频[索引] * 0.9) * 包络;
  }
  金属余韵(结果, 采样率, 力度, 随机.下一个());
  return 归一(结果, 0.65 + 力度 * 0.3);
}

function 金属余韵(样本: Float32Array, 采样率: number, 力度: number, 种子: number): void {
  if (力度 < 0.35) return;
  const 随机 = 创建种子随机(哈希种子('余韵', 种子));
  for (let 序号 = 0; 序号 < 3; 序号 += 1) {
    const 频率 = 取范围(随机, 700, 2600);
    const 振荡 = 生成振荡(样本.length, 采样率, 频率, '正弦');
    const 常数 = (0.1 + 随机.下一个() * 0.2) * 采样率;
    for (let 索引 = 0; 索引 < 样本.length; 索引 += 1) {
      样本[索引] += 振荡[索引] * Math.exp(-索引 / 常数) * 0.12 * 力度;
    }
  }
}

export function 生成刹车(种子: number, 采样率: number): Float32Array {
  const 随机 = 创建种子随机(哈希种子('刹车', 种子));
  const 长度 = Math.round(载具混音.刹车秒 * 采样率);
  const 原始 = 白噪声(长度, 随机);
  const 带 = new 状态变量滤波(2400, 2.2, 采样率);
  const 结果 = new Float32Array(长度);
  for (let 索引 = 0; 索引 < 长度; 索引 += 1) {
    const 时间 = 索引 / 采样率;
    const 包络 = Math.min(1, 时间 / 0.05) * Math.min(1, (载具混音.刹车秒 - 时间) / 0.12);
    结果[索引] = 带.处理(原始[索引]).带通 * 包络 * (0.8 + Math.sin(时间 * 90) * 0.2);
  }
  return 归一(结果, 0.4);
}

export function 生成水花(种子: number, 采样率: number): Float32Array {
  const 随机 = 创建种子随机(哈希种子('水花', 种子));
  const 长度 = Math.round(0.7 * 采样率);
  const 原始 = 白噪声(长度, 随机);
  const 带 = new 状态变量滤波(1200, 0.8, 采样率);
  const 结果 = new Float32Array(长度);
  for (let 索引 = 0; 索引 < 长度; 索引 += 1) {
    const 时间 = 索引 / 采样率;
    const 包络 = Math.min(1, 时间 / 0.02) * Math.pow(1 - 时间 / 0.7, 2);
    结果[索引] = 带.处理(原始[索引]).带通 * 包络;
  }
  for (let 序号 = 0; 序号 < 5; 序号 += 1) {
    const 起点 = Math.floor(取范围(随机, 0.02, 0.4) * 采样率);
    const 泡 = 生成扫频(Math.round(0.06 * 采样率), 采样率, 取范围(随机, 300, 700), 900, '正弦');
    for (let 索引 = 0; 索引 < 泡.length && 起点 + 索引 < 长度; 索引 += 1) {
      结果[起点 + 索引] += 泡[索引] * 0.15 * (1 - 索引 / 泡.length);
    }
  }
  return 归一(结果, 0.5);
}

function 归一(样本: Float32Array, 目标: number): Float32Array {
  let 最大 = 0;
  for (let 索引 = 0; 索引 < 样本.length; 索引 += 1) 最大 = Math.max(最大, Math.abs(样本[索引]));
  if (最大 <= 0) return 样本;
  const 倍率 = 目标 / 最大;
  for (let 索引 = 0; 索引 < 样本.length; 索引 += 1) 样本[索引] *= 倍率;
  return 样本;
}

export function 转速到层(转速比例: number, 重叠: number): Readonly<Record<转速层, number>> {
  const 比例 = 夹取(转速比例, 0, 1);
  const 宽 = Math.max(0.01, 重叠);
  const 怠速 = 夹取(1 - 比例 / (0.45 + 宽), 0, 1);
  const 高速 = 夹取((比例 - 0.45 + 宽) / (0.55 + 宽), 0, 1);
  const 中速 = 夹取(1 - 怠速 - 高速, 0, 1);
  return { 怠速, 中速, 高速 };
}

export function 生成警笛(三音: boolean, 采样率: number): Float32Array {
  const 长度 = Math.round(2.5 * 采样率);
  const 结果 = new Float32Array(长度);
  const 低频 = 三音 ? 640 : 720;
  const 中频 = 三音 ? 880 : 960;
  const 高频 = 三音 ? 1120 : 0;
  const 低 = 生成振荡(长度, 采样率, 低频, '锯齿');
  const 中 = 生成振荡(长度, 采样率, 中频, '锯齿');
  const 高 = 高频 > 0 ? 生成振荡(长度, 采样率, 高频, '锯齿') : null;
  const 低通 = new 一阶低通(2600, 采样率);
  const 调制 = 生成振荡(长度, 采样率, 0.55, '三角');
  for (let 索引 = 0; 索引 < 长度; 索引 += 1) {
    const 门 = 0.5 + 0.5 * 调制[索引];
    const 值 = 低[索引] * 0.5 + 中[索引] * (0.3 + 0.3 * 门) + (高 ? 高[索引] * 0.2 * 门 : 0);
    结果[索引] = 低通.处理(值) * (0.35 + 0.65 * 门);
  }
  return 归一(结果, 0.5);
}

export function 生成船浪(种子: number, 采样率: number): Float32Array {
  const 随机 = 创建种子随机(哈希种子('船浪', 种子));
  const 长度 = Math.round(1.6 * 采样率);
  const 原始 = 白噪声(长度, 随机);
  const 低通 = new 一阶低通(700, 采样率);
  const 高通 = new 一阶高通(90, 采样率);
  const 结果 = new Float32Array(长度);
  for (let 索引 = 0; 索引 < 长度; 索引 += 1) {
    const 时间 = 索引 / 采样率;
    结果[索引] = 高通.处理(低通.处理(原始[索引])) * Math.sin(Math.PI * Math.min(1, 时间 / 1.6));
  }
  return 归一(结果, 0.35);
}
