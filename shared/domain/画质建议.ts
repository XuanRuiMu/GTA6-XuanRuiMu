import { 画质档序, 解析画质档位, type 画质档位 } from './画质档.js';
import { 档位目标帧时间 } from './性能预算.js';

export const 画质建议参数 = Object.freeze({
  持续毫秒: 5000,
  预算倍率: 1.5,
  窗口容量: 900,
  评估间隔毫秒: 250
});

export type 画质建议快照 = {
  档位: 画质档位;
  建议档位: 画质档位 | null;
  偏低: boolean;
  p50毫秒: number;
  预算毫秒: number;
  阈值毫秒: number;
  窗口毫秒: number;
  样本数: number;
};

export type 画质建议选项 = {
  档位?: unknown;
  持续毫秒?: number;
  预算倍率?: number;
  窗口容量?: number;
  评估间隔毫秒?: number;
  变化?: (快照: 画质建议快照) => void;
};

export function 取建议档位(档位: unknown): 画质档位 | null {
  const 归一 = 解析画质档位(档位);
  if (!归一) return null;
  const 索引 = 画质档序.indexOf(归一);
  return 索引 > 0 ? 画质档序[索引 - 1] : null;
}

function 取正数(值: unknown, 回退: number): number {
  const 数 = Number(值);
  return Number.isFinite(数) && 数 > 0 ? 数 : 回退;
}

function 取分位(排序样本: Float64Array, 数量: number, 分位: number): number {
  if (数量 <= 0) return 0;
  const 位置 = Math.min(数量 - 1, Math.max(0, Math.ceil(分位 * 数量) - 1));
  return 排序样本[位置];
}

export function 创建画质建议(选项: 画质建议选项 = {}) {
  const 持续毫秒 = 取正数(选项.持续毫秒, 画质建议参数.持续毫秒);
  const 预算倍率 = 取正数(选项.预算倍率, 画质建议参数.预算倍率);
  const 评估间隔毫秒 = 取正数(选项.评估间隔毫秒, 画质建议参数.评估间隔毫秒);
  const 容量 = Math.max(2, Math.floor(取正数(选项.窗口容量, 画质建议参数.窗口容量)));
  const 变化 = typeof 选项.变化 === 'function' ? 选项.变化 : null;

  let 档位: 画质档位 = 解析画质档位(选项.档位) ?? 'medium';
  const 帧时间 = new Float64Array(容量);
  const 结束时间 = new Float64Array(容量);
  const 排序缓冲 = new Float64Array(容量);
  let 位置 = 0;
  let 数量 = 0;
  let 累计毫秒 = 0;
  let 上次评估累计 = Number.NEGATIVE_INFINITY;
  let 快照 = 评估();

  function 窗口起点(): number {
    return 累计毫秒 - 持续毫秒;
  }

  function 收集窗口(): { 个数: number; p50: number } {
    const 起点 = 窗口起点();
    let 个数 = 0;
    for (let i = 0; i < 数量; i++) {
      const 索引 = (位置 - 1 - i + 容量 * 2) % 容量;
      if (结束时间[索引] < 起点) break;
      排序缓冲[个数] = 帧时间[索引];
      个数 += 1;
    }
    排序缓冲.subarray(0, 个数).sort();
    return { 个数, p50: 取分位(排序缓冲, 个数, 0.5) };
  }

  function 评估(): 画质建议快照 {
    const 预算毫秒 = 档位目标帧时间(档位);
    const 阈值毫秒 = 预算毫秒 * 预算倍率;
    const { 个数, p50 } = 数量 > 0 ? 收集窗口() : { 个数: 0, p50: 0 };
    const 窗口毫秒 = Math.min(持续毫秒, Math.max(0, 累计毫秒));
    const 建议档位 = 取建议档位(档位);
    const 偏低 = 个数 > 0 && 窗口毫秒 >= 持续毫秒 && 建议档位 !== null && p50 > 阈值毫秒;
    return { 档位, 建议档位, 偏低, p50毫秒: p50, 预算毫秒, 阈值毫秒, 窗口毫秒, 样本数: 个数 };
  }

  function 提交(): void {
    const 旧值 = 快照;
    const 新值 = 评估();
    const p50变化够大 = Math.abs(新值.p50毫秒 - 旧值.p50毫秒) >= 1;
    快照 = 新值;
    if (变化 && (新值.偏低 !== 旧值.偏低 || 新值.建议档位 !== 旧值.建议档位 || (新值.偏低 && p50变化够大))) 变化(快照);
  }

  const 记录帧 = (毫秒: number): 画质建议快照 => {
    const 值 = Number(毫秒);
    if (!Number.isFinite(值) || 值 <= 0) return 快照;
    累计毫秒 += 值;
    帧时间[位置] = 值;
    结束时间[位置] = 累计毫秒;
    位置 = (位置 + 1) % 容量;
    if (数量 < 容量) 数量 += 1;
    if (累计毫秒 - 上次评估累计 >= 评估间隔毫秒) {
      上次评估累计 = 累计毫秒;
      提交();
    }
    return 快照;
  };

  const 设置档位 = (值: unknown): void => {
    const 归一 = 解析画质档位(值);
    if (!归一 || 归一 === 档位) return;
    档位 = 归一;
    重置();
  };

  function 重置(): void {
    数量 = 0;
    位置 = 0;
    累计毫秒 = 0;
    上次评估累计 = Number.NEGATIVE_INFINITY;
    快照 = 评估();
    if (变化) 变化(快照);
  }

  return {
    记录帧,
    设置档位,
    重置,
    取建议: (): 画质建议快照 => 快照,
    参数: 画质建议参数
  };
}
