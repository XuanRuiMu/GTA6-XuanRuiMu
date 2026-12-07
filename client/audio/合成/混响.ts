import { 混响参数表, 混响生成, type 混响环境, type 混响参数 } from '../合成参数.js';
import { 创建种子随机, 哈希种子 } from './随机.js';
import { 一阶低通 } from './滤波.js';

export type 脉冲响应 = Readonly<{ 左: Float32Array; 右: Float32Array; 采样率: number; 时长秒: number }>;

const 衰减常数 = 6.907755;
const 尾部起点比例 = 0.15;
const 低频通道赫兹 = 180;

function 生成单声道(参数: 混响参数, 采样率: number, 种子: number): Float32Array {
  const 预延迟采样 = Math.max(0, Math.round(参数.预延迟秒 * 采样率));
  const 尾采样 = Math.max(1, Math.round(参数.衰减秒 * 采样率));
  const 长度 = 预延迟采样 + 尾采样;
  const 结果 = new Float32Array(长度);
  const 随机 = 创建种子随机(种子);
  const 低通 = new 一阶低通(参数.阻尼赫兹, 采样率);
  const 时间常数 = 参数.衰减秒 / 衰减常数;
  for (let 索引 = 0; 索引 < 尾采样; 索引 += 1) {
    const 时间 = 索引 / 采样率;
    const 包络 = Math.exp(-时间 / 时间常数);
    const 噪声 = 随机.下一个() * 2 - 1;
    结果[预延迟采样 + 索引] += 低通.处理(噪声) * 包络;
  }
  const 低频 = new 一阶低通(低频通道赫兹, 采样率);
  const 低频量 = 参数.低频增益 - 1;
  if (低频量 > 0) {
    for (let 索引 = 0; 索引 < 尾采样; 索引 += 1) {
      结果[预延迟采样 + 索引] += 低频.处理(结果[预延迟采样 + 索引]) * 低频量;
    }
  }
  const 反射随机 = 创建种子随机(哈希种子(种子, '早期'));
  for (let 序号 = 0; 序号 < 参数.早期反射数; 序号 += 1) {
    const 比例 = (序号 + 1) / (参数.早期反射数 + 1);
    const 抖动 = 反射随机.下一个() * 参数.早期反射衰减秒 * 尾部起点比例;
    const 时刻 = 预延迟采样 + Math.round((比例 * 参数.早期反射衰减秒 + 抖动) * 采样率);
    if (时刻 >= 结果.length) continue;
    const 强度 = Math.pow(1 - 比例, 1.6) * (反射随机.下一个() < 0.5 ? -1 : 1);
    结果[时刻] += 强度;
  }
  return 结果;
}

function 归一化双声道(左: Float32Array, 右: Float32Array, 峰值: number): void {
  let 最大 = 0;
  for (let 索引 = 0; 索引 < 左.length; 索引 += 1) {
    const 值 = Math.max(Math.abs(左[索引]), Math.abs(右[索引]));
    if (值 > 最大) 最大 = 值;
  }
  if (最大 <= 0) return;
  const 倍率 = 峰值 / 最大;
  for (let 索引 = 0; 索引 < 左.length; 索引 += 1) {
    左[索引] *= 倍率;
    右[索引] *= 倍率;
  }
}

export function 生成脉冲响应(环境: 混响环境, 采样率: number): 脉冲响应 {
  const 参数 = 混响参数表[环境];
  const 种子 = 哈希种子('混响', 环境);
  const 左 = 生成单声道(参数, 采样率, 种子);
  const 右 = 生成单声道(参数, 采样率, 种子 + 混响生成.立体声种子偏移);
  const 扩散 = 参数.立体扩散;
  for (let 索引 = 0; 索引 < 左.length; 索引 += 1) {
    const 左值 = 左[索引];
    const 右值 = 右[索引];
    左[索引] = 左值 * (1 - 扩散) + 右值 * 扩散;
    右[索引] = 右值 * (1 - 扩散) + 左值 * 扩散;
  }
  归一化双声道(左, 右, 混响生成.归一化峰值);
  return Object.freeze({ 左, 右, 采样率, 时长秒: 左.length / 采样率 });
}

export function 能量包络(样本: Float32Array, 采样率: number, 窗口秒: number): number[] {
  const 窗口 = Math.max(1, Math.round(窗口秒 * 采样率));
  const 结果: number[] = [];
  for (let 起点 = 0; 起点 + 窗口 <= 样本.length; 起点 += 窗口) {
    let 累计 = 0;
    for (let 索引 = 起点; 索引 < 起点 + 窗口; 索引 += 1) {
      累计 += 样本[索引] * 样本[索引];
    }
    结果.push(累计 / 窗口);
  }
  return 结果;
}

export function 尾部能量(样本: Float32Array, 起始秒: number, 采样率: number): number {
  const 起点 = Math.min(样本.length, Math.max(0, Math.round(起始秒 * 采样率)));
  let 累计 = 0;
  for (let 索引 = 起点; 索引 < 样本.length; 索引 += 1) {
    累计 += 样本[索引] * 样本[索引];
  }
  return 累计;
}

export function 混响湿声增益(环境: 混响环境): number {
  return 混响参数表[环境].湿声增益;
}

export function 混响下探阻尼(环境: 混响环境): number {
  return 混响参数表[环境].阻尼赫兹;
}
