import { 武器声音表, 枪声距离, 命中声音表, type 命中表面 } from '../合成参数.js';
import { 创建种子随机, 哈希种子, 取范围 } from './随机.js';
import { 白噪声 } from './噪声.js';
import { 应用高通, 应用低通, 状态变量滤波, 均方根, 应用软削波 } from './滤波.js';
import { 生成扫频, 生成振荡 } from './波形.js';

function 峰值(样本: Float32Array): number {
  let 最大 = 0;
  for (let 索引 = 0; 索引 < 样本.length; 索引 += 1) 最大 = Math.max(最大, Math.abs(样本[索引]));
  return 最大;
}

function 缩放(样本: Float32Array, 增益: number): Float32Array {
  for (let 索引 = 0; 索引 < 样本.length; 索引 += 1) 样本[索引] *= 增益;
  return 样本;
}

function 叠加(基底: Float32Array, 项: Float32Array, 起点: number, 增益: number): void {
  for (let 索引 = 0; 索引 + 起点 < 基底.length && 索引 < 项.length; 索引 += 1) {
    基底[起点 + 索引] += 项[索引] * 增益;
  }
}

function 衰减噪声(长度: number, 采样率: number, 种子: number, 时间常数: number, 截止: number, 高通截止 = 0): Float32Array {
  const 原始 = 白噪声(长度, 创建种子随机(种子));
  const 滤波 = new 状态变量滤波(截止, 0.8, 采样率);
  const 高通 = 高通截止 > 0 ? new 状态变量滤波(高通截止, 0.7, 采样率) : null;
  const 常数 = Math.max(0.0004, 时间常数) * 采样率;
  const 结果 = new Float32Array(长度);
  for (let 索引 = 0; 索引 < 长度; 索引 += 1) {
    let 值 = 滤波.处理(原始[索引]).低通;
    if (高通) 值 = 高通.处理(值).高通;
    结果[索引] = 值 * Math.exp(-索引 / 常数);
  }
  return 结果;
}

export function 距离衰减(距离米: number, 参考米: number, 最大米: number, 指数: number): number {
  if (!(距离米 < 最大米)) return 0;
  const 距离 = Math.max(0, 距离米);
  return Math.pow(参考米 / (参考米 + 距离), 指数);
}

export function 生成枪声(武器编号: string, 距离米: number, 室内: boolean, 种子: number, 采样率: number): Float32Array {
  const 参数 = 武器声音表[武器编号] ?? 武器声音表.pistol;
  const 距因子 = 距离衰减(距离米, 枪声距离.近场米, 枪声距离.最大米, 枪声距离.距离衰减指数);
  if (距因子 <= 0) return new Float32Array(0);
  const 尾音倍率 = 室内 ? 枪声距离.室内尾音倍率 : 枪声距离.室外尾音倍率;
  const 总时长 = 参数.爆音秒 + 参数.尾音秒 * 尾音倍率 + 参数.回声数 * 参数.回声间隔秒 + 0.05;
  const 长度 = Math.max(8, Math.round(总时长 * 采样率));
  const 结果 = new Float32Array(长度);
  const 随机 = 创建种子随机(哈希种子('枪声', 武器编号, 种子));
  const 种子基数 = Math.floor(随机.下一个() * 0xffffff);
  const 近场 = 距离米 <= 枪声距离.近场米;
  const 低切 = 近场
    ? 枪声距离.近场低切赫兹
    : 枪声距离.近场低切赫兹 + (枪声距离.远场低切赫兹 - 枪声距离.近场低切赫兹) * Math.min(1, (距离米 - 枪声距离.近场米) / (枪声距离.中距米 - 枪声距离.近场米));
  const 爆音 = 衰减噪声(长度, 采样率, 种子基数, 参数.爆音秒 * 0.5, Math.max(参数.爆音赫兹 * 1.4, 800), 低切);
  const 尾音 = 衰减噪声(长度, 采样率, 种子基数 + 7, 参数.尾音秒 * 尾音倍率 * 0.38, Math.max(参数.尾音赫兹, 260), 低切 * 0.6);
  const 低频 = 生成扫频(长度, 采样率, 参数.低频 * 2.4, 参数.低频 * 0.72, '正弦', false);
  const 低频包络 = 0.075 * 采样率;
  const 爆音包络 = Math.max(参数.爆音秒, 0.001) * 1.6 * 采样率;
  for (let 索引 = 0; 索引 < 长度; 索引 += 1) {
    const 爆 = Math.exp(-索引 / 爆音包络);
    结果[索引] += 爆音[索引] * 爆 * 1.1;
    结果[索引] += 尾音[索引] * 0.55;
    结果[索引] += 低频[索引] * Math.exp(-索引 / 低频包络) * 0.85;
  }
  if (参数.回声数 > 0 && 参数.尾音秒 > 0) {
    for (let 序号 = 1; 序号 <= 参数.回声数; 序号 += 1) {
      const 起点 = Math.round((参数.爆音秒 + 参数.回声间隔秒 * 序号) * 采样率);
      if (起点 >= 长度) break;
      const 回声低通 = 应用低通(尾音, Math.max(2400 / 序号, 400), 采样率);
      叠加(结果, 回声低通, 起点, 0.38 / 序号);
    }
  }
  const 削波 = 应用软削波(结果, 1.25);
  const 目标 = 0.9 * 参数.音量 * 距因子;
  const 当前 = 峰值(削波);
  return 缩放(削波, 当前 > 0 ? 目标 / 当前 : 1);
}

export function 生成命中(表面: 命中表面, 种子: number, 采样率: number): Float32Array {
  const 参数 = 命中声音表[表面];
  const 随机 = 创建种子随机(哈希种子('命中', 表面, 种子));
  const 长度 = Math.max(8, Math.round((参数.衰减秒 * 4 + 0.02) * 采样率));
  const 结果 = new Float32Array(长度);
  const 噪声 = 衰减噪声(长度, 采样率, Math.floor(随机.下一个() * 0xffffff), 参数.衰减秒 * 0.4, 参数.噪声赫兹, 参数.基频 * 1.5);
  const 主体 = 生成振荡(长度, 采样率, 参数.基频, '正弦');
  const 包络 = 参数.衰减秒 * 0.8 * 采样率;
  for (let 索引 = 0; 索引 < 长度; 索引 += 1) {
    结果[索引] += 噪声[索引] * 0.75;
    结果[索引] += 主体[索引] * Math.exp(-索引 / 包络) * 0.9;
  }
  if (参数.颤音赫兹 > 0) {
    const 泛音 = 生成振荡(长度, 采样率, 参数.颤音赫兹, '正弦');
    const 泛音包络 = 参数.衰减秒 * 0.55 * 采样率;
    for (let 索引 = 0; 索引 < 长度; 索引 += 1) {
      结果[索引] += 泛音[索引] * Math.exp(-索引 / 泛音包络) * 0.35;
    }
  }
  if (表面 === '玻璃') {
    for (let 序号 = 0; 序号 < 4; 序号 += 1) {
      const 起点 = Math.floor(取范围(随机, 0.008, 0.09) * 采样率);
      const 碎 = 生成振荡(长度, 采样率, 取范围(随机, 2400, 6400), '正弦');
      const 常数 = 0.02 * 采样率;
      for (let 索引 = 起点; 索引 < 长度; 索引 += 1) {
        结果[索引] += 碎[索引 - 起点] * Math.exp(-(索引 - 起点) / 常数) * 0.18;
      }
    }
  }
  const 起音 = Math.max(1, Math.round(0.0008 * 采样率));
  for (let 索引 = 0; 索引 < Math.min(起音, 长度); 索引 += 1) 结果[索引] *= 索引 / 起音;
  const 当前 = 峰值(结果);
  return 缩放(结果, 当前 > 0 ? 参数.音量 / 当前 : 1);
}

export function 枪声均方根(样本: Float32Array): number {
  return 均方根(样本);
}

export function 枪声尾部(样本: Float32Array, 起秒: number, 采样率: number): number {
  const 起点 = Math.min(样本.length, Math.round(起秒 * 采样率));
  let 能量 = 0;
  for (let 索引 = 起点; 索引 < 样本.length; 索引 += 1) 能量 += 样本[索引] * 样本[索引];
  return 能量;
}

export function 枪声高频占比(样本: Float32Array, 采样率: number): number {
  const 高通 = 应用高通(样本, 2200, 采样率);
  const 全 = 均方根(样本);
  return 全 > 0 ? 均方根(高通) / 全 : 0;
}
