export type 随机源 = {
  下一个(): number;
};

const 无符号 = 0xffffffff;
const 乘子 = 0x6d2b79f5;
const 位移一 = 15;
const 位移二 = 7;
const 位移三 = 14;
const 归一 = 4294967296;

export function 创建种子随机(种子: number): 随机源 {
  let 状态 = (Number.isFinite(种子) ? Math.trunc(种子) : 1) >>> 0;
  if (状态 === 0) 状态 = 1;
  return {
    下一个() {
      状态 = (状态 + 乘子) >>> 0;
      let 值 = 状态;
      值 = Math.imul(值 ^ (值 >>> 位移一), 值 | 1);
      值 ^= 值 + Math.imul(值 ^ (值 >>> 位移二), 值 | 61);
      return ((值 ^ (值 >>> 位移三)) >>> 0) / 归一;
    }
  };
}

export function 哈希种子(...值: readonly (string | number)[]): number {
  let 哈希 = 2166136261 >>> 0;
  for (const 项 of 值) {
    const 文本 = String(项);
    for (let 索引 = 0; 索引 < 文本.length; 索引 += 1) {
      哈希 ^= 文本.charCodeAt(索引);
      哈希 = Math.imul(哈希, 16777619) >>> 0;
    }
  }
  return 哈希 === 0 ? 1 : 哈希 >>> 0;
}

export function 取范围(随机: 随机源, 最小: number, 最大: number): number {
  return 最小 + (最大 - 最小) * 随机.下一个();
}

export function 取整数(随机: 随机源, 最小: number, 最大: number): number {
  return Math.min(最大, Math.floor(取范围(随机, 最小, 最大 + 1)));
}

export function 取符号(随机: 随机源): number {
  return 随机.下一个() < 0.5 ? -1 : 1;
}

export function 有限值(值: number, 回退: number): number {
  return Number.isFinite(值) ? 值 : 回退;
}

export function 夹取(值: number, 下限: number, 上限: number): number {
  return 值 < 下限 ? 下限 : 值 > 上限 ? 上限 : 值;
}

export { 无符号 };
