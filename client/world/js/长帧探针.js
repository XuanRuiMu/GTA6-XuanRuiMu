import { 长帧探针默认 } from '../../../shared/domain/性能预算.js';

const 段池下限 = 32;
const 比较数值 = (甲, 乙) => 甲 - 乙;

function 取调用栈(层数) {
  const 原文 = new Error().stack;
  if (typeof 原文 !== 'string') return [];
  return 原文.split('\n')
    .slice(1)
    .map((行) => 行.trim())
    .filter((行) => 行 && !/取调用栈|记录段/.test(行))
    .slice(0, 层数);
}

function 建条目(段上限) {
  const 段表 = [];
  for (let i = 0; i < 段上限; i += 1) 段表.push({ 名: '', 毫秒: 0 });
  return {
    序号: 0,
    时刻: 0,
    毫秒: 0,
    段: 段表,
    段数: 0,
    段合计: 0,
    冷: false,
    栈: null
  };
}

export function 建长帧探针(配置 = {}) {
  const 设 = Object.freeze({ ...长帧探针默认, ...配置 });
  const 统计窗口 = Math.max(1, Math.floor(设.统计窗口));
  const 容量 = Math.max(1, Math.floor(设.容量));
  const 段上限 = Math.max(1, Math.floor(设.段上限));
  const 段容量 = Math.max(段池下限, 段上限 * 4);
  const 段池 = [];
  for (let i = 0; i < 段容量; i += 1) 段池.push({ 名: '', 毫秒: 0 });
  const 段序表 = [];
  const 帧时长 = new Float64Array(统计窗口);
  const 长帧环 = [];
  for (let i = 0; i < 容量; i += 1) 长帧环.push(建条目(段上限));
  const 帧记录 = { 起: 0, 段数: 0, 段合计: 0, 栈: null };
  const 比较段 = (甲, 乙) => 段池[乙].毫秒 - 段池[甲].毫秒;
  let 长帧写 = 0;
  let 长帧计数 = 0;
  let 帧写 = 0;
  let 帧样本 = 0;
  let 帧数 = 0;
  let 已开始 = false;

  function 重置帧记录() {
    帧记录.段数 = 0;
    帧记录.段合计 = 0;
    帧记录.栈 = null;
    已开始 = false;
  }

  function 开始帧(时刻 = performance.now()) {
    帧记录.起 = 时刻;
    帧记录.段数 = 0;
    帧记录.段合计 = 0;
    帧记录.栈 = null;
    已开始 = true;
    return 时刻;
  }

  function 记录段(名, 毫秒) {
    if (!已开始) return 毫秒;
    const 耗 = Number.isFinite(毫秒) ? Math.max(0, 毫秒) : 0;
    帧记录.段合计 += 耗;
    if (帧记录.段数 < 段容量) {
      const 段 = 段池[帧记录.段数];
      段.名 = 名;
      段.毫秒 = 耗;
      帧记录.段数 += 1;
    }
    if (!帧记录.栈 && 耗 >= 设.段栈阈值毫秒) {
      帧记录.栈 = 取调用栈(设.栈层);
    }
    return 耗;
  }

  function 填条目(条目, 毫秒) {
    条目.序号 = 帧数;
    条目.时刻 = Number(帧记录.起.toFixed(2));
    条目.毫秒 = Number(毫秒.toFixed(2));
    条目.段合计 = Number(帧记录.段合计.toFixed(2));
    条目.冷 = 毫秒 - 帧记录.段合计 > 毫秒 * 设.冷帧占比;
    条目.栈 = 帧记录.栈;
    const 数量 = 帧记录.段数;
    段序表.length = 数量;
    for (let i = 0; i < 数量; i += 1) 段序表[i] = i;
    段序表.sort(比较段);
    const 取数 = Math.min(段上限, 数量);
    for (let i = 0; i < 取数; i += 1) {
      const 源 = 段池[段序表[i]];
      条目.段[i].名 = 源.名;
      条目.段[i].毫秒 = Number(源.毫秒.toFixed(2));
    }
    条目.段数 = 取数;
  }

  function 结束帧(时刻 = performance.now()) {
    if (!已开始) return null;
    const 毫秒 = Math.max(0, 时刻 - 帧记录.起);
    帧数 += 1;
    帧时长[帧写] = 毫秒;
    帧写 = (帧写 + 1) % 统计窗口;
    if (帧样本 < 统计窗口) 帧样本 += 1;
    let 条目 = null;
    if (毫秒 >= 设.长帧毫秒) {
      条目 = 长帧环[长帧写];
      长帧写 = (长帧写 + 1) % 容量;
      长帧计数 += 1;
      if (!帧记录.栈) 帧记录.栈 = 取调用栈(设.栈层);
      填条目(条目, 毫秒);
    }
    重置帧记录();
    return 条目;
  }

  function 长帧表() {
    const 数量 = Math.min(长帧计数, 容量);
    const 表 = [];
    for (let i = 0; i < 数量; i += 1) {
      const 序 = ((长帧写 - 数量 + i) % 容量 + 容量) % 容量;
      表.push(长帧环[序]);
    }
    return 表;
  }

  function 统计() {
    const 超阈次数 = Math.min(长帧计数, 容量);
    if (!帧样本) return { 帧数, 最长毫秒: 0, p99毫秒: 0, 平均毫秒: 0, 超阈次数 };
    const 排序 = [];
    for (let i = 0; i < 帧样本; i += 1) {
      排序.push(帧时长[(帧写 - 帧样本 + i + 统计窗口 * 2) % 统计窗口]);
    }
    排序.sort(比较数值);
    const 位 = Math.min(排序.length - 1, Math.max(0, Math.ceil(0.99 * 排序.length) - 1));
    const 和 = 排序.reduce((累计, 值) => 累计 + 值, 0);
    return {
      帧数,
      最长毫秒: Number(排序[排序.length - 1].toFixed(2)),
      p99毫秒: Number(排序[位].toFixed(2)),
      平均毫秒: Number((和 / 排序.length).toFixed(2)),
      超阈次数
    };
  }

  function 重置() {
    长帧环.length = 0;
    for (let i = 0; i < 容量; i += 1) 长帧环.push(建条目(段上限));
    长帧写 = 0;
    长帧计数 = 0;
    帧写 = 0;
    帧样本 = 0;
    帧数 = 0;
    重置帧记录();
  }

  return {
    开始帧,
    记录段,
    结束帧,
    统计,
    长帧表,
    帧时长容量: () => 统计窗口,
    样本数: () => 帧样本,
    配置: 设,
    重置
  };
}
