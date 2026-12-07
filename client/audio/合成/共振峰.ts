import { 共振峰元音表, 共振峰合成, type 元音键 } from '../合成参数.js';
import { 创建种子随机, 哈希种子, 取范围, type 随机源 } from './随机.js';
import { 谐振器 } from './滤波.js';
import { 锯齿, 正弦 } from './波形.js';

const 元音序列: readonly 元音键[] = Object.freeze(['a', 'e', 'i', 'o', 'u', 'm'] as const);

export function 元音共振频率(元音: 元音键, 序号: 1 | 2 | 3): number {
  const 项 = 共振峰元音表[元音];
  if (序号 === 1) return 项.第一;
  if (序号 === 2) return 项.第二;
  return 项.第三;
}

export function 生成元音(时长秒: number, 采样率: number, 基频: number, 元音: 元音键, 种子: number, 气声 = 共振峰合成.气声): Float32Array {
  const 长度 = Math.max(1, Math.round(时长秒 * 采样率));
  const 结果 = new Float32Array(长度);
  const 参数 = 共振峰元音表[元音];
  const 共振一 = new 谐振器(参数.第一, 参数.第一 / 参数.第一带宽, 采样率);
  const 共振二 = new 谐振器(参数.第二, 参数.第二 / 参数.第二带宽, 采样率);
  const 共振三 = new 谐振器(参数.第三, 参数.第三 / 参数.第三带宽, 采样率);
  const 随机 = 创建种子随机(哈希种子(种子, 元音));
  let 相位 = 随机.下一个();
  for (let 索引 = 0; 索引 < 长度; 索引 += 1) {
    const 时间 = 索引 / 采样率;
    const 颤动 = 1 + Math.sin(时间 * Math.PI * 2 * 共振峰合成.颤动赫兹) * 共振峰合成.颤动深度;
    const 当前基频 = 基频 * 颤动;
    相位 += 当前基频 / 采样率;
    if (相位 >= 1) 相位 -= Math.floor(相位);
    const 声门 = 锯齿(相位) * 0.7 + 正弦(相位) * 0.3;
    const 气息 = (随机.下一个() * 2 - 1) * 气声;
    const 源 = 声门 + 气息;
    const 输出 = 共振一.处理(源) * 0.6 + 共振二.处理(源) * 0.3 + 共振三.处理(源) * 0.14;
    结果[索引] = 输出 * 共振峰合成.共振增益;
  }
  const 起音采样 = Math.max(1, Math.round(共振峰合成.音素最短秒 * 0.25 * 采样率));
  for (let 索引 = 0; 索引 < Math.min(起音采样, 长度); 索引 += 1) {
    结果[索引] *= 索引 / 起音采样;
  }
  return 结果;
}

function 平滑拼接(基底: Float32Array, 段: Float32Array, 起点: number, 交叠: number): void {
  const 上限 = Math.min(段.length, 基底.length - 起点);
  for (let 索引 = 0; 索引 < 上限; 索引 += 1) {
    const 权重 = 索引 < 交叠 ? 索引 / 交叠 : 1;
    基底[起点 + 索引] += 段[索引] * 权重;
  }
}

export function 生成说话(时长秒: number, 采样率: number, 种子: number, 基频: number, 音量 = 1): Float32Array {
  const 随机: 随机源 = 创建种子随机(种子);
  const 长度 = Math.max(1, Math.round(时长秒 * 采样率));
  const 结果 = new Float32Array(长度);
  const 交叠 = Math.max(1, Math.round(共振峰合成.音素最短秒 * 0.3 * 采样率));
  let 位置 = 0;
  let 音高 = 基频 * 取范围(随机, 0.92, 1.12);
  while (位置 < 长度) {
    const 元音 = 元音序列[Math.floor(随机.下一个() * 元音序列.length)] ?? 'a';
    const 时长 = 取范围(随机, 共振峰合成.音素最短秒, 共振峰合成.音素最长秒);
    const 段 = 生成元音(时长, 采样率, 音高, 元音, Math.floor(随机.下一个() * 0xffffff), 共振峰合成.气声);
    let 峰值 = 0;
    for (let 索引 = 0; 索引 < 段.length; 索引 += 1) 峰值 = Math.max(峰值, Math.abs(段[索引]));
    if (峰值 > 0) {
      const 倍率 = (0.35 + 随机.下一个() * 0.55) / 峰值;
      for (let 索引 = 0; 索引 < 段.length; 索引 += 1) 段[索引] *= 倍率;
    }
    平滑拼接(结果, 段, 位置, 交叠);
    位置 += Math.max(1, 段.length - 交叠);
    if (随机.下一个() < 0.18) 位置 += Math.round(取范围(随机, 0.02, 0.09) * 采样率);
    音高 = 基频 * 取范围(随机, 0.88, 1.16);
  }
  const 淡出采样 = Math.max(1, Math.round(0.04 * 采样率));
  for (let 索引 = 0; 索引 < Math.min(淡出采样, 长度); 索引 += 1) {
    结果[长度 - 1 - 索引] *= 索引 / 淡出采样;
  }
  for (let 索引 = 0; 索引 < 长度; 索引 += 1) 结果[索引] *= 音量;
  return 结果;
}

export function 生成人群嘟囔(时长秒: number, 采样率: number, 种子: number, 同时声部: number): Float32Array {
  const 长度 = Math.max(1, Math.round(时长秒 * 采样率));
  const 结果 = new Float32Array(长度);
  const 随机 = 创建种子随机(种子);
  for (let 序号 = 0; 序号 < 同时声部; 序号 += 1) {
    const 声 = 生成说话(时长秒, 采样率, Math.floor(随机.下一个() * 0xffffff), 取范围(随机, 95, 190), 0.22);
    const 偏移 = Math.floor(随机.下一个() * 长度);
    for (let 索引 = 0; 索引 < 长度; 索引 += 1) {
      结果[(索引 + 偏移) % 长度] += 声[索引];
    }
  }
  return 结果;
}
