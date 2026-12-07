import { 长帧探针默认 } from '../../../shared/domain/性能预算.js';

function 取调用栈(层数) {
  const 原文 = new Error().stack;
  if (typeof 原文 !== 'string') return [];
  return 原文.split('\n')
    .slice(1)
    .map((行) => 行.trim())
    .filter((行) => 行 && !/取调用栈|记录段/.test(行))
    .slice(0, 层数);
}

export function 建长帧探针(配置 = {}) {
  const 设 = Object.freeze({ ...长帧探针默认, ...配置 });
  const 长帧表 = [];
  const 帧时长 = [];
  let 当前 = null;
  let 帧数 = 0;

  function 开始帧(时刻 = performance.now()) {
    当前 = { 起: 时刻, 段: [], 栈: null };
    return 当前.起;
  }

  function 记录段(名, 毫秒) {
    if (!当前) return 毫秒;
    const 耗 = Number.isFinite(毫秒) ? Math.max(0, 毫秒) : 0;
    当前.段.push([名, 耗]);
    if (!当前.栈 && 耗 >= 设.段栈阈值毫秒) 当前.栈 = 取调用栈(设.栈层);
    return 耗;
  }

  function 结束帧(时刻 = performance.now()) {
    if (!当前) return null;
    const 帧 = 当前;
    当前 = null;
    帧数 += 1;
    const 毫秒 = Math.max(0, 时刻 - 帧.起);
    帧时长.push(毫秒);
    if (帧时长.length > 设.统计窗口) 帧时长.shift();
    if (毫秒 < 设.长帧毫秒) return null;
    const 段 = [...帧.段].sort((甲, 乙) => 乙[1] - 甲[1]).slice(0, 设.段上限)
      .map(([名, 耗]) => ({ 名, 毫秒: Number(耗.toFixed(2)) }));
    const 段合计 = 帧.段.reduce((和, [, 耗]) => 和 + 耗, 0);
    const 条目 = {
      序号: 帧数,
      时刻: Number(帧.起.toFixed(2)),
      毫秒: Number(毫秒.toFixed(2)),
      段,
      段合计: Number(段合计.toFixed(2)),
      冷: 毫秒 - 段合计 > 毫秒 * 设.冷帧占比,
      栈: 帧.栈
    };
    长帧表.push(条目);
    if (长帧表.length > 设.容量) 长帧表.shift();
    return 条目;
  }

  function 统计() {
    if (!帧时长.length) return { 帧数, 最长毫秒: 0, p99毫秒: 0, 平均毫秒: 0, 超阈次数: 长帧表.length };
    const 排序 = [...帧时长].sort((甲, 乙) => 甲 - 乙);
    const 位 = Math.min(排序.length - 1, Math.max(0, Math.ceil(0.99 * 排序.length) - 1));
    const 和 = 帧时长.reduce((累计, 值) => 累计 + 值, 0);
    return {
      帧数,
      最长毫秒: Number(排序[排序.length - 1].toFixed(2)),
      p99毫秒: Number(排序[位].toFixed(2)),
      平均毫秒: Number((和 / 帧时长.length).toFixed(2)),
      超阈次数: 长帧表.length
    };
  }

  return {
    开始帧,
    记录段,
    结束帧,
    统计,
    长帧表: () => 长帧表,
    配置: 设,
    重置: () => { 长帧表.length = 0; 帧时长.length = 0; 当前 = null; 帧数 = 0; }
  };
}
