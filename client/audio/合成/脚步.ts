import { 脚步材质表, 脚步力度表, 脚步随机, 落地参数表, type 脚步材质, type 脚步力度, type 落地种类 } from '../合成参数.js';
import { 创建种子随机, 取范围, 哈希种子, 夹取 } from './随机.js';
import { 白噪声 } from './噪声.js';
import { 应用带通, 应用高通, 一阶低通, 均方根 } from './滤波.js';
import { 生成振荡 } from './波形.js';

export type 地面情境 = Readonly<{
  地面: '水泥' | '柏油' | '草地' | '沙地' | '水面' | '室内地板';
  在室内: boolean;
  室内地面?: '木材' | '瓷砖';
  人行道?: boolean;
  雪?: boolean;
  碎石?: boolean;
  金属栅格?: boolean;
}>;

export function 选择脚步材质(情境: 地面情境): 脚步材质 {
  if (情境.雪) return '雪';
  if (情境.碎石) return '碎石';
  if (情境.金属栅格) return '金属栅格';
  if (情境.在室内) {
    if (情境.室内地面 === '木材') return '室内木地板';
    if (情境.地面 === '柏油') return '沥青';
    return '瓷砖';
  }
  if (情境.地面 === '柏油') return '沥青';
  if (情境.地面 === '水面') return '水';
  if (情境.地面 === '草地') return '草地';
  if (情境.地面 === '沙地') return '沙';
  if (情境.地面 === '室内地板') return 情境.室内地面 === '木材' ? '室内木地板' : '瓷砖';
  return 情境.人行道 ? '人行道板' : '混凝土';
}

function 峰值(样本: Float32Array): number {
  let 最大 = 0;
  for (let 索引 = 0; 索引 < 样本.length; 索引 += 1) 最大 = Math.max(最大, Math.abs(样本[索引]));
  return 最大;
}

function 缩放(样本: Float32Array, 增益: number): Float32Array {
  for (let 索引 = 0; 索引 < 样本.length; 索引 += 1) 样本[索引] *= 增益;
  return 样本;
}

function 叠加(基底: Float32Array, 叠加项: Float32Array, 增益: number): void {
  const 长度 = Math.min(基底.length, 叠加项.length);
  for (let 索引 = 0; 索引 < 长度; 索引 += 1) 基底[索引] += 叠加项[索引] * 增益;
}

function 噪声击点(长度: number, 采样率: number, 中心: number, 品质: number, 衰减: number, 种子: number): Float32Array {
  const 原始 = 白噪声(长度, 创建种子随机(种子));
  const 带 = 应用带通(原始, 中心, 品质, 采样率);
  const 包络常数 = Math.max(衰减, 0.0005) * 采样率;
  for (let 索引 = 0; 索引 < 带.length; 索引 += 1) {
    带[索引] *= Math.exp(-索引 / 包络常数);
  }
  return 带;
}

function 颗粒层(长度: number, 采样率: number, 颗粒: number, 种子: number): Float32Array {
  const 结果 = new Float32Array(长度);
  const 随机 = 创建种子随机(哈希种子(种子, '颗粒'));
  const 数量 = Math.max(1, Math.round(颗粒 * 9));
  for (let 序号 = 0; 序号 < 数量; 序号 += 1) {
    const 起点 = Math.floor(取范围(随机, 0, 长度 * 0.4));
    const 宽度 = Math.max(2, Math.round(取范围(随机, 0.0006, 0.004) * 采样率));
    const 强度 = 取范围(随机, 0.25, 1) * (序号 === 0 ? 1 : 0.6);
    for (let 索引 = 0; 索引 < 宽度 && 起点 + 索引 < 长度; 索引 += 1) {
      结果[起点 + 索引] += (随机.下一个() * 2 - 1) * (1 - 索引 / 宽度) * 强度;
    }
  }
  return 应用高通(结果, 1200, 采样率);
}

export function 生成脚步(材质: 脚步材质, 力度: 脚步力度, 种子: number, 采样率: number): Float32Array {
  const 材质参数 = 脚步材质表[材质];
  const 力度参数 = 脚步力度表[力度];
  const 随机 = 创建种子随机(哈希种子(材质, 力度, 种子));
  const 时长 = 材质参数.衰减秒 * 4 + 0.03;
  const 长度 = Math.max(8, Math.round(时长 * 采样率));
  const 结果 = new Float32Array(长度);
  const 种子基数 = Math.floor(随机.下一个() * 0xffffff);
  const 噪声 = 噪声击点(长度, 采样率, 材质参数.中频, 0.9, 材质参数.衰减秒, 种子基数);
  const 高频 = 噪声击点(长度, 采样率, 材质参数.高频 * 力度参数.高频倍率, 0.7, 材质参数.衰减秒 * 0.6, 种子基数 + 11);
  const 低频 = 生成振荡(长度, 采样率, 材质参数.低频, '正弦');
  const 共振 = 生成振荡(长度, 采样率, 材质参数.共振赫兹, '正弦');
  const 低频包络 = 材质参数.衰减秒 * 0.7 * 采样率;
  const 共振包络 = Math.max(材质参数.共振衰减秒, 0.01) * 采样率;
  for (let 索引 = 0; 索引 < 长度; 索引 += 1) {
    结果[索引] += 噪声[索引] * 材质参数.噪声占比;
    结果[索引] += 高频[索引] * (1 - 材质参数.噪声占比) * 0.8;
    结果[索引] += 低频[索引] * Math.exp(-索引 / 低频包络) * (0.65 - 材质参数.噪声占比 * 0.35);
    结果[索引] += 共振[索引] * Math.exp(-索引 / 共振包络) * 材质参数.颗粒 * 0.35;
  }
  if (材质参数.颗粒 > 0) {
    叠加(结果, 颗粒层(长度, 采样率, 材质参数.颗粒, 种子基数 + 23), 材质参数.颗粒 * 0.5);
  }
  if (材质 === '水') {
    const 气泡 = 生成振荡(长度, 采样率, 320, '正弦');
    const 包络 = 0.09 * 采样率;
    for (let 索引 = 0; 索引 < 长度; 索引 += 1) 结果[索引] += 气泡[索引] * Math.exp(-索引 / 包络) * 0.18;
  }
  const 起音 = Math.max(1, Math.round(0.0015 * 采样率));
  for (let 索引 = 0; 索引 < Math.min(起音, 长度); 索引 += 1) 结果[索引] *= 索引 / 起音;
  const 抖动 = 1 + 取范围(随机, -脚步随机.音量浮动, 脚步随机.音量浮动);
  const 目标 = 0.75 * 材质参数.音量 * 力度参数.音量 * 抖动;
  const 当前 = 峰值(结果);
  return 缩放(结果, 当前 > 0 ? 目标 / 当前 : 1);
}

export function 生成落地(种类: 落地种类, 种子: number, 采样率: number): Float32Array {
  const 参数 = 落地参数表[种类];
  const 随机 = 创建种子随机(哈希种子(种类, 种子));
  const 长度 = Math.max(8, Math.round((参数.衰减秒 * 4 + 0.02) * 采样率));
  const 结果 = new Float32Array(长度);
  const 噪声 = 噪声击点(长度, 采样率, 900, 0.8, 参数.衰减秒, Math.floor(随机.下一个() * 0xffffff));
  const 低频 = 生成振荡(长度, 采样率, 参数.低频, '正弦');
  const 包络 = 参数.衰减秒 * 0.8 * 采样率;
  for (let 索引 = 0; 索引 < 长度; 索引 += 1) {
    结果[索引] += 噪声[索引] * 参数.噪声;
    结果[索引] += 低频[索引] * Math.exp(-索引 / 包络) * 0.9;
  }
  const 起音 = Math.max(1, Math.round(0.002 * 采样率));
  for (let 索引 = 0; 索引 < Math.min(起音, 长度); 索引 += 1) 结果[索引] *= 索引 / 起音;
  const 目标 = 0.8 * 参数.音量 * (1 + 取范围(随机, -0.1, 0.1));
  const 当前 = 峰值(结果);
  return 缩放(结果, 当前 > 0 ? 目标 / 当前 : 1);
}

export function 脚步能量(样本: Float32Array): number {
  return 均方根(样本);
}

export function 脚步音高倍率(材质: 脚步材质, 种子: number): number {
  const 随机 = 创建种子随机(哈希种子(材质, 种子, '音高'));
  return 1 + 取范围(随机, -脚步随机.音调浮动, 脚步随机.音调浮动);
}

export function 脚步间隔(力度: 脚步力度, 种子: number): number {
  const 随机 = 创建种子随机(哈希种子(力度, 种子, '时序'));
  const 基础 = 1 / 脚步力度表[力度].步频;
  return 夹取(基础 * (1 + 取范围(随机, -脚步随机.时序浮动, 脚步随机.时序浮动)), 0.08, 1.4);
}

export function 低通衰减(样本: Float32Array, 截止: number, 采样率: number): Float32Array {
  const 滤波 = new 一阶低通(截止, 采样率);
  for (let 索引 = 0; 索引 < 样本.length; 索引 += 1) 样本[索引] = 滤波.处理(样本[索引]);
  return 样本;
}
