import { 创建种子随机, type 随机源 } from './随机.js';

export type 噪声色 = '白' | '粉' | '棕';

const 粉系数 = Object.freeze({
  一: 0.99886,
  二: 0.99332,
  三: 0.969,
  四: 0.8665,
  五: 0.55,
  六: -0.7616,
  七: 0.115926,
  归一: 0.11
});

const 棕系数 = Object.freeze({
  泄漏: 0.02,
  归一: 3.5
});

export function 白噪声(长度: number, 随机: 随机源): Float32Array {
  const 结果 = new Float32Array(Math.max(0, Math.floor(长度)));
  for (let 索引 = 0; 索引 < 结果.length; 索引 += 1) {
    结果[索引] = 随机.下一个() * 2 - 1;
  }
  return 结果;
}

export function 粉噪声(长度: number, 随机: 随机源): Float32Array {
  const 结果 = new Float32Array(Math.max(0, Math.floor(长度)));
  let 一 = 0;
  let 二 = 0;
  let 三 = 0;
  let 四 = 0;
  let 五 = 0;
  let 六 = 0;
  let 七 = 0;
  for (let 索引 = 0; 索引 < 结果.length; 索引 += 1) {
    const 白 = 随机.下一个() * 2 - 1;
    一 = 粉系数.一 * 一 + 白 * 0.0555179;
    二 = 粉系数.二 * 二 + 白 * 0.0750759;
    三 = 粉系数.三 * 三 + 白 * 0.153852;
    四 = 粉系数.四 * 四 + 白 * 0.3104856;
    五 = 粉系数.五 * 五 + 白 * 0.5329522;
    六 = 粉系数.六 * 六 - 白 * 0.016898;
    结果[索引] = (一 + 二 + 三 + 四 + 五 + 六 + 七 + 白 * 0.5362) * 粉系数.归一;
    七 = 白 * 粉系数.七;
  }
  return 结果;
}

export function 棕噪声(长度: number, 随机: 随机源): Float32Array {
  const 结果 = new Float32Array(Math.max(0, Math.floor(长度)));
  let 状态 = 0;
  for (let 索引 = 0; 索引 < 结果.length; 索引 += 1) {
    const 白 = 随机.下一个() * 2 - 1;
    状态 = (状态 + 棕系数.泄漏 * 白) / (1 + 棕系数.泄漏);
    结果[索引] = 状态 * 棕系数.归一;
  }
  return 结果;
}

export function 生成噪声(长度: number, 色: 噪声色, 种子: number): Float32Array {
  const 随机 = 创建种子随机(种子);
  if (色 === '粉') return 粉噪声(长度, 随机);
  if (色 === '棕') return 棕噪声(长度, 随机);
  return 白噪声(长度, 随机);
}

export function 归一化(样本: Float32Array, 峰值 = 1): Float32Array {
  let 最大 = 0;
  for (let 索引 = 0; 索引 < 样本.length; 索引 += 1) {
    const 值 = Math.abs(样本[索引]);
    if (值 > 最大) 最大 = 值;
  }
  if (最大 <= 0) return 样本;
  const 倍率 = 峰值 / 最大;
  for (let 索引 = 0; 索引 < 样本.length; 索引 += 1) {
    样本[索引] *= 倍率;
  }
  return 样本;
}

export function 混合(基底: Float32Array, 叠加: Float32Array, 增益: number): Float32Array {
  const 长度 = Math.min(基底.length, 叠加.length);
  for (let 索引 = 0; 索引 < 长度; 索引 += 1) {
    基底[索引] += 叠加[索引] * 增益;
  }
  return 基底;
}
