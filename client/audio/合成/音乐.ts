import { 音乐合成, type 电台流派 } from '../合成参数.js';
import { 创建种子随机, 哈希种子, 取范围, 取整数, 夹取 } from './随机.js';
import { 白噪声 } from './噪声.js';
import { 生成扫频, 半音频率, 正弦, 取波形 } from './波形.js';
import { 状态变量滤波, 一阶低通, 应用软削波 } from './滤波.js';

export type 曲目信息 = Readonly<{
  样本: Float32Array;
  采样率: number;
  时长秒: number;
  速度: number;
  流派: 电台流派;
  小节数: number;
}>;

export type 鼓点 = '底鼓' | '军鼓' | '踩镲' | '吊镲';

const 音阶: Readonly<Record<'小调' | '大调' | '多利亚', readonly number[]>> = Object.freeze({
  小调: Object.freeze([0, 2, 3, 5, 7, 8, 10]),
  大调: Object.freeze([0, 2, 4, 5, 7, 9, 11]),
  多利亚: Object.freeze([0, 2, 3, 5, 7, 9, 10])
});

const 和弦音程: Readonly<Record<'小三' | '大三' | '属七' | '小七' | '大七', readonly number[]>> = Object.freeze({
  小三: Object.freeze([0, 3, 7]),
  大三: Object.freeze([0, 4, 7]),
  属七: Object.freeze([0, 4, 7, 10]),
  小七: Object.freeze([0, 3, 7, 10]),
  大七: Object.freeze([0, 4, 7, 11])
});

type 曲式 = Readonly<{
  音阶: '小调' | '大调' | '多利亚';
  和弦: readonly (readonly [number, '小三' | '大三' | '属七' | '小七' | '大七'])[];
  底鼓: readonly number[];
  军鼓: readonly number[];
  踩镲细分: number;
  摆感: number;
  贝斯型: '八分' | '走位' | '次低音' | '反拍';
  主旋律密度: number;
  主旋律波: '锯齿' | '方波' | '三角' | '正弦';
  和弦波: '锯齿' | '方波' | '三角' | '正弦';
  亮度: number;
}>;

const 曲式表: Readonly<Record<电台流派, 曲式>> = Object.freeze({
  合成波: Object.freeze({
    音阶: '小调',
    和弦: Object.freeze([[0, '小三'], [5, '大三'], [3, '大三'], [7, '小三']] as const),
    底鼓: Object.freeze([0, 1, 2, 3] as const),
    军鼓: Object.freeze([1, 3] as const),
    踩镲细分: 8,
    摆感: 0,
    贝斯型: '八分',
    主旋律密度: 0.55,
    主旋律波: '锯齿',
    和弦波: '锯齿',
    亮度: 0.9
  }),
  嘻哈: Object.freeze({
    音阶: '小调',
    和弦: Object.freeze([[0, '小七'], [8, '大七'], [5, '小七'], [3, '大七']] as const),
    底鼓: Object.freeze([0, 0.75, 2.5] as const),
    军鼓: Object.freeze([1, 3] as const),
    踩镲细分: 8,
    摆感: 0.16,
    贝斯型: '次低音',
    主旋律密度: 0.32,
    主旋律波: '三角',
    和弦波: '正弦',
    亮度: 0.62
  }),
  雷鬼: Object.freeze({
    音阶: '大调',
    和弦: Object.freeze([[0, '大三'], [5, '大三'], [9, '小三'], [7, '大三']] as const),
    底鼓: Object.freeze([0, 2.5] as const),
    军鼓: Object.freeze([1, 2, 3] as const),
    踩镲细分: 8,
    摆感: 0.04,
    贝斯型: '反拍',
    主旋律密度: 0.45,
    主旋律波: '方波',
    和弦波: '方波',
    亮度: 0.75
  }),
  摇滚: Object.freeze({
    音阶: '小调',
    和弦: Object.freeze([[0, '小三'], [7, '大三'], [5, '小三'], [3, '大三']] as const),
    底鼓: Object.freeze([0, 2, 3.5] as const),
    军鼓: Object.freeze([1, 3] as const),
    踩镲细分: 8,
    摆感: 0,
    贝斯型: '八分',
    主旋律密度: 0.7,
    主旋律波: '方波',
    和弦波: '锯齿',
    亮度: 1
  }),
  爵士: Object.freeze({
    音阶: '多利亚',
    和弦: Object.freeze([[0, '小七'], [5, '属七'], [2, '小七'], [7, '属七']] as const),
    底鼓: Object.freeze([0, 2] as const),
    军鼓: Object.freeze([1, 3] as const),
    踩镲细分: 4,
    摆感: 0.2,
    贝斯型: '走位',
    主旋律密度: 0.4,
    主旋律波: '正弦',
    和弦波: '三角',
    亮度: 0.42
  })
});

function 加音(输出: Float32Array, 采样率: number, 起始秒: number, 时长秒: number, 频率: number, 波: '锯齿' | '方波' | '三角' | '正弦', 音量: number, 起音秒: number, 衰减秒: number): void {
  const 起点 = Math.round(起始秒 * 采样率);
  const 长度 = Math.round(时长秒 * 采样率);
  if (起点 >= 输出.length) return;
  const 上限 = Math.min(长度, 输出.length - 起点);
  const 步进 = 频率 / 采样率;
  let 相位 = 0;
  const 起音采样 = Math.max(1, Math.round(起音秒 * 采样率));
  const 衰减常数 = Math.max(0.001, 衰减秒) * 采样率;
  for (let 索引 = 0; 索引 < 上限; 索引 += 1) {
    let 包络 = 索引 < 起音采样 ? 索引 / 起音采样 : Math.exp(-(索引 - 起音采样) / 衰减常数);
    包络 *= Math.min(1, (上限 - 索引) / 采样率 / 0.02);
    输出[起点 + 索引] += 取波形(波, 相位) * 包络 * 音量;
    相位 += 步进;
    if (相位 >= 1) 相位 -= Math.floor(相位);
  }
}

function 加鼓(输出: Float32Array, 采样率: number, 起始秒: number, 鼓: 鼓点, 音量: number, 种子: number): void {
  const 起点 = Math.round(起始秒 * 采样率);
  if (起点 >= 输出.length) return;
  const 随机 = 创建种子随机(种子);
  if (鼓 === '底鼓') {
    const 长度 = Math.min(输出.length - 起点, Math.round(0.22 * 采样率));
    const 扫 = 生成扫频(长度, 采样率, 132, 44, '正弦', true);
    for (let 索引 = 0; 索引 < 长度; 索引 += 1) {
      输出[起点 + 索引] += 扫[索引] * Math.exp(-索引 / (0.075 * 采样率)) * 音量;
    }
    return;
  }
  if (鼓 === '军鼓') {
    const 长度 = Math.min(输出.length - 起点, Math.round(0.2 * 采样率));
    const 原始 = 白噪声(长度, 随机);
    const 带 = new 状态变量滤波(1900, 0.9, 采样率);
    for (let 索引 = 0; 索引 < 长度; 索引 += 1) {
      const 包络 = Math.exp(-索引 / (0.055 * 采样率));
      输出[起点 + 索引] += (带.处理(原始[索引]).带通 * 0.8 + 正弦(索引 / 采样率 * 185) * 0.25) * 包络 * 音量;
    }
    return;
  }
  if (鼓 === '踩镲') {
    const 长度 = Math.min(输出.length - 起点, Math.round(0.06 * 采样率));
    const 原始 = 白噪声(长度, 随机);
    const 高通 = new 状态变量滤波(7000, 0.8, 采样率);
    for (let 索引 = 0; 索引 < 长度; 索引 += 1) {
      输出[起点 + 索引] += 高通.处理(原始[索引]).高通 * Math.exp(-索引 / (0.016 * 采样率)) * 音量;
    }
    return;
  }
  const 长度 = Math.min(输出.length - 起点, Math.round(0.9 * 采样率));
  const 原始 = 白噪声(长度, 随机);
  const 带 = new 状态变量滤波(3600, 1.6, 采样率);
  for (let 索引 = 0; 索引 < 长度; 索引 += 1) {
    输出[起点 + 索引] += 带.处理(原始[索引]).带通 * Math.exp(-索引 / (0.4 * 采样率)) * 音量 * 0.6;
  }
}

export function 生成电台曲目(流派: 电台流派, 速度: number, 根音: number, 种子: number, 目标时长秒: number, 采样率: number): 曲目信息 {
  const 曲式 = 曲式表[流派] ?? 曲式表.合成波;
  const 随机 = 创建种子随机(哈希种子('曲目', 流派, 种子));
  const 拍秒 = 60 / 夹取(速度, 50, 190);
  const 小节秒 = 拍秒 * 音乐合成.拍号;
  const 小节数 = Math.max(1, Math.floor(目标时长秒 / 小节秒));
  const 时长秒 = 小节数 * 小节秒;
  const 输出 = new Float32Array(Math.round(时长秒 * 采样率));
  const 音阶序列 = 音阶[曲式.音阶];
  for (let 小节 = 0; 小节 < 小节数; 小节 += 1) {
    const 小节起点 = 小节 * 小节秒;
    const [和弦根, 和弦型] = 曲式.和弦[小节 % 曲式.和弦.length];
    for (const 拍 of 曲式.底鼓) 加鼓(输出, 采样率, 小节起点 + 拍 * 拍秒, '底鼓', 音乐合成.鼓音量, Math.floor(随机.下一个() * 0xffffff));
    for (const 拍 of 曲式.军鼓) 加鼓(输出, 采样率, 小节起点 + 拍 * 拍秒, '军鼓', 音乐合成.鼓音量 * 0.8, Math.floor(随机.下一个() * 0xffffff));
    const 细分 = 曲式.踩镲细分;
    for (let 拍 = 0; 拍 < 音乐合成.拍号 * 细分; 拍 += 1) {
      const 摆 = 拍 % 2 === 1 ? 曲式.摆感 * 拍秒 * 0.5 : 0;
      加鼓(输出, 采样率, 小节起点 + 拍 / 细分 * 拍秒 + 摆, '踩镲', 音乐合成.鼓音量 * 0.32, Math.floor(随机.下一个() * 0xffffff));
    }
    const 和弦根频 = 半音频率(根音, 和弦根 + 12);
    for (const 音程 of 和弦音程[和弦型]) {
      if (曲式.贝斯型 === '八分') {
        for (let 拍 = 0; 拍 < 音乐合成.拍号; 拍 += 1) {
          const 频率 = 半音频率(根音, 和弦根 + (拍 % 2 === 1 ? 音程 : 0) - 12);
          加音(输出, 采样率, 小节起点 + 拍 * 拍秒, 拍秒 * 0.85, 频率, '锯齿', 音乐合成.贝斯音量 * 0.5, 0.006, 拍秒 * 0.6);
        }
      }
    }
    if (曲式.贝斯型 === '次低音' || 曲式.贝斯型 === '走位' || 曲式.贝斯型 === '反拍') {
      for (let 拍 = 0; 拍 < 音乐合成.拍号; 拍 += 1) {
        const 起 = 曲式.贝斯型 === '反拍' ? 拍 + 0.5 : 拍;
        const 音级 = 曲式.贝斯型 === '走位' ? 音阶序列[(小节 * 音乐合成.拍号 + 拍) % 音阶序列.length] : 0;
        const 频率 = 半音频率(根音, 和弦根 + 音级 - 12);
        加音(输出, 采样率, 小节起点 + 起 * 拍秒, 拍秒 * 0.9, 频率, '三角', 音乐合成.贝斯音量, 0.008, 拍秒 * 0.7);
      }
    }
    const 和弦时长 = 曲式.贝斯型 === '反拍' ? 拍秒 * 0.35 : 小节秒;
    for (const 音程 of 和弦音程[和弦型]) {
      加音(输出, 采样率, 小节起点, 和弦时长, 和弦根频 * Math.pow(2, 音程 / 12), 曲式.和弦波, 音乐合成.和弦音量, 0.02, 和弦时长 * 0.7);
    }
    const 主音数 = Math.round(音乐合成.拍号 * 2 * 曲式.主旋律密度);
    for (let 序号 = 0; 序号 < 主音数; 序号 += 1) {
      const 拍 = Math.floor(取范围(随机, 0, 音乐合成.拍号 * 2)) / 2;
      const 音级 = 音阶序列[取整数(随机, 0, 音阶序列.length - 1)];
      const 八度 = 随机.下一个() < 0.3 ? 24 : 12;
      const 频率 = 半音频率(根音, 和弦根 + 音级 + 八度);
      const 长度 = 拍秒 * 取范围(随机, 0.25, 0.6);
      加音(输出, 采样率, 小节起点 + 拍 * 拍秒 * 0.5, 长度, 频率, 曲式.主旋律波, 音乐合成.主旋律音量, 0.012, 长度 * 0.8);
    }
  }
  const 低通 = new 一阶低通(曲式.亮度 > 0.8 ? 9000 : 6200, 采样率);
  for (let 索引 = 0; 索引 < 输出.length; 索引 += 1) 输出[索引] = 低通.处理(输出[索引]);
  const 削波 = 应用软削波(输出, 音乐合成.软削波);
  let 最大 = 0;
  for (let 索引 = 0; 索引 < 削波.length; 索引 += 1) 最大 = Math.max(最大, Math.abs(削波[索引]));
  if (最大 > 0) {
    const 倍率 = 0.82 / 最大;
    for (let 索引 = 0; 索引 < 削波.length; 索引 += 1) 削波[索引] *= 倍率;
  }
  return Object.freeze({ 样本: 削波, 采样率, 时长秒, 速度, 流派, 小节数 });
}

export function 曲目校验和(样本: Float32Array): number {
  let 累计 = 0;
  for (let 索引 = 0; 索引 < 样本.length; 索引 += 16) {
    累计 = (累计 + Math.round(样本[索引] * 100000)) % 2147483647;
  }
  return 累计;
}

export function 曲目起音数(样本: Float32Array, 阈值: number): number {
  let 数量 = 0;
  for (let 索引 = 1; 索引 < 样本.length; 索引 += 1) {
    if (Math.abs(样本[索引]) > 阈值 && Math.abs(样本[索引 - 1]) <= 阈值) 数量 += 1;
  }
  return 数量;
}

export function 生成切台噪声(种子: number, 采样率: number): Float32Array {
  const 长度 = Math.round(0.45 * 采样率);
  const 随机 = 创建种子随机(哈希种子('切台', 种子));
  const 原始 = 白噪声(长度, 随机);
  const 结果 = new Float32Array(长度);
  const 带 = new 状态变量滤波(1800, 1.1, 采样率);
  for (let 索引 = 0; 索引 < 长度; 索引 += 1) {
    const 时间 = 索引 / 采样率;
    带.设置(600 + 5200 * Math.min(1, 时间 / 0.2), 1.1, 采样率);
    const 包络 = Math.min(1, 时间 / 0.02) * Math.min(1, (0.45 - 时间) / 0.12);
    结果[索引] = 带.处理(原始[索引]).带通 * 包络;
  }
  let 最大 = 0;
  for (let 索引 = 0; 索引 < 长度; 索引 += 1) 最大 = Math.max(最大, Math.abs(结果[索引]));
  if (最大 > 0) {
    for (let 索引 = 0; 索引 < 长度; 索引 += 1) 结果[索引] *= 0.5 / 最大;
  }
  return 结果;
}
