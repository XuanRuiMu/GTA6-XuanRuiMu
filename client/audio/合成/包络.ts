export type 包络参数 = Readonly<{
  起音秒: number;
  衰减秒: number;
  峰值: number;
  时长秒: number;
}>;

export type 分段包络参数 = Readonly<{
  起音秒: number;
  衰减秒: number;
  持续电平: number;
  持续秒: number;
  释放秒: number;
  峰值: number;
}>;

export function 衰减包络值(时间: number, 参数: 包络参数): number {
  if (!(时间 > 0) || !(参数.时长秒 > 0)) return 0;
  if (时间 >= 参数.时长秒) return 0;
  const 起音 = Math.max(参数.起音秒, 1e-6);
  if (时间 < 起音) return 参数.峰值 * (时间 / 起音);
  if (参数.衰减秒 <= 0) return 参数.峰值;
  return 参数.峰值 * Math.exp(-(时间 - 起音) / 参数.衰减秒);
}

export function 分段包络值(时间: number, 参数: 分段包络参数): number {
  if (!(时间 > 0)) return 0;
  const 起音 = Math.max(参数.起音秒, 1e-6);
  const 衰减 = Math.max(参数.衰减秒, 1e-6);
  const 持有时长 = Math.max(参数.持续秒, 0);
  const 释放 = Math.max(参数.释放秒, 1e-6);
  if (时间 < 起音) return 参数.峰值 * (时间 / 起音);
  const 衰减期 = 时间 - 起音;
  if (衰减期 < 衰减) {
    const 比例 = 衰减期 / 衰减;
    return 参数.峰值 + (参数.持续电平 - 参数.峰值) * 比例;
  }
  const 持续期 = 衰减期 - 衰减;
  if (持续期 < 持有时长) return 参数.持续电平;
  const 释放期 = 持续期 - 持有时长;
  if (释放期 >= 释放) return 0;
  return 参数.持续电平 * (1 - 释放期 / 释放);
}

export function 生成包络(样本数: number, 采样率: number, 参数: 包络参数): Float32Array {
  const 结果 = new Float32Array(Math.max(0, Math.floor(样本数)));
  for (let 索引 = 0; 索引 < 结果.length; 索引 += 1) {
    结果[索引] = 衰减包络值(索引 / 采样率, 参数);
  }
  return 结果;
}

export function 应用起音平滑(样本: Float32Array, 采样率: number, 起音秒: number): Float32Array {
  const 采样数 = Math.max(1, Math.round(起音秒 * 采样率));
  const 上限 = Math.min(采样数, 样本.length);
  for (let 索引 = 0; 索引 < 上限; 索引 += 1) {
    样本[索引] *= 索引 / 采样数;
  }
  return 样本;
}

export function 应用淡出(样本: Float32Array, 采样率: number, 淡出秒: number): Float32Array {
  const 采样数 = Math.min(样本.length, Math.max(1, Math.round(淡出秒 * 采样率)));
  const 起点 = 样本.length - 采样数;
  for (let 索引 = 0; 索引 < 采样数; 索引 += 1) {
    样本[起点 + 索引] *= 1 - 索引 / 采样数;
  }
  return 样本;
}

export function 起音时刻(样本: Float32Array, 采样率: number, 阈值比例: number): number {
  let 峰值 = 0;
  for (let 索引 = 0; 索引 < 样本.length; 索引 += 1) {
    const 值 = Math.abs(样本[索引]);
    if (值 > 峰值) 峰值 = 值;
  }
  const 阈值 = 峰值 * 阈值比例;
  for (let 索引 = 0; 索引 < 样本.length; 索引 += 1) {
    if (Math.abs(样本[索引]) >= 阈值) return 索引 / 采样率;
  }
  return Infinity;
}
