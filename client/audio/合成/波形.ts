export type 波形 = '正弦' | '锯齿' | '方波' | '三角' | '脉冲';

const 双派 = Math.PI * 2;

export function 正弦(相位: number): number {
  return Math.sin(双派 * 相位);
}

export function 锯齿(相位: number): number {
  return 2 * (相位 - Math.floor(相位)) - 1;
}

export function 方波(相位: number): number {
  return Math.floor(相位 * 2) % 2 === 0 ? 1 : -1;
}

export function 三角(相位: number): number {
  const 归一 = 相位 - Math.floor(相位);
  return 4 * Math.abs(归一 - 0.5) - 1;
}

export function 脉冲(相位: number, 占空比: number): number {
  return 相位 - Math.floor(相位) < 占空比 ? 1 : -1;
}

export function 取波形(种类: 波形, 相位: number, 占空比 = 0.5): number {
  if (种类 === '锯齿') return 锯齿(相位);
  if (种类 === '方波') return 方波(相位);
  if (种类 === '三角') return 三角(相位);
  if (种类 === '脉冲') return 脉冲(相位, 占空比);
  return 正弦(相位);
}

export function 生成振荡(长度: number, 采样率: number, 频率: number, 种类: 波形, 起始相位 = 0, 占空比 = 0.5): Float32Array {
  const 结果 = new Float32Array(Math.max(0, Math.floor(长度)));
  let 相位 = 起始相位;
  const 步进 = 频率 / 采样率;
  for (let 索引 = 0; 索引 < 结果.length; 索引 += 1) {
    结果[索引] = 取波形(种类, 相位, 占空比);
    相位 += 步进;
    if (相位 >= 1) 相位 -= Math.floor(相位);
  }
  return 结果;
}

export function 生成扫频(长度: number, 采样率: number, 起频: number, 终频: number, 种类: 波形, 指数 = true): Float32Array {
  const 结果 = new Float32Array(Math.max(0, Math.floor(长度)));
  let 相位 = 0;
  const 分母 = Math.max(1, 结果.length - 1);
  for (let 索引 = 0; 索引 < 结果.length; 索引 += 1) {
    const 比例 = 索引 / 分母;
    const 频率 = 指数
      ? 起频 * Math.pow(Math.max(终频, 0.001) / Math.max(起频, 0.001), 比例)
      : 起频 + (终频 - 起频) * 比例;
    结果[索引] = 取波形(种类, 相位);
    相位 += 频率 / 采样率;
    if (相位 >= 1) 相位 -= Math.floor(相位);
  }
  return 结果;
}

export function 生成调频(长度: number, 采样率: number, 载波: number, 调制: number, 调制指数: number, 种类: 波形 = '正弦'): Float32Array {
  const 结果 = new Float32Array(Math.max(0, Math.floor(长度)));
  let 相位 = 0;
  let 调制相位 = 0;
  for (let 索引 = 0; 索引 < 结果.length; 索引 += 1) {
    const 偏移 = 调制指数 * 正弦(调制相位);
    结果[索引] = 取波形(种类, 相位 + 偏移);
    相位 += 载波 / 采样率;
    调制相位 += 调制 / 采样率;
    if (相位 >= 1) 相位 -= Math.floor(相位);
    if (调制相位 >= 1) 调制相位 -= Math.floor(调制相位);
  }
  return 结果;
}

export function 生成谐波(长度: number, 采样率: number, 基频: number, 谐波增益: readonly number[]): Float32Array {
  const 结果 = new Float32Array(Math.max(0, Math.floor(长度)));
  for (let 序号 = 0; 序号 < 谐波增益.length; 序号 += 1) {
    const 增益 = 谐波增益[序号];
    if (增益 === 0) continue;
    const 振荡 = 生成振荡(结果.length, 采样率, 基频 * (序号 + 1), '正弦');
    for (let 索引 = 0; 索引 < 结果.length; 索引 += 1) {
      结果[索引] += 振荡[索引] * 增益;
    }
  }
  return 结果;
}

export function 频率到音分(频率: number, 基准: number): number {
  return 1200 * Math.log2(Math.max(频率, 0.001) / Math.max(基准, 0.001));
}

export function 半音频率(根音: number, 半音数: number): number {
  return 根音 * Math.pow(2, 半音数 / 12);
}
