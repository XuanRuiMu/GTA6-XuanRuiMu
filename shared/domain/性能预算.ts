import type { 画质档位 } from './画质档.js';
import { 画质档序 } from './画质档.js';
import { 取水面画质, 取水面网格顶点数 } from './水面.js';

export type 预算档位 = 画质档位;

export const 帧目标帧率 = 60;
export const 升档滞回毫秒 = 1.5;

export type 预编译配置 = {
  首屏半径米: number;
  预取半径米: number;
  首屏并发: number;
  后台每帧上限: number;
  空闲帧倍率: number;
  拥堵帧倍率: number;
  拥堵暂缓毫秒: number;
  距离刷新帧: number;
  后台间隔毫秒: number;
  启动宽限毫秒: number;
  清单版本: number;
  清单键前缀: string;
};

export const 预编译预算: Readonly<预编译配置> = Object.freeze({
  首屏半径米: 200,
  预取半径米: 420,
  首屏并发: 8,
  后台每帧上限: 1,
  空闲帧倍率: 1.15,
  拥堵帧倍率: 1.4,
  拥堵暂缓毫秒: 400,
  距离刷新帧: 30,
  后台间隔毫秒: 120,
  启动宽限毫秒: 2000,
  清单版本: 2,
  清单键前缀: 'leonida.预编译清单'
});

export type 分帧预算配置 = {
  每帧毫秒: number;
  批次上限: number;
  空闲帧倍率: number;
  拥堵帧倍率: number;
  拥堵暂缓毫秒: number;
};

export const 分帧预算: Readonly<分帧预算配置> = Object.freeze({
  每帧毫秒: 4,
  批次上限: 2,
  空闲帧倍率: 1.15,
  拥堵帧倍率: 1.4,
  拥堵暂缓毫秒: 1500
});

export type 分帧任务输入 = { 可见?: boolean; 距离米?: number };

export function 取分帧优先级(输入: 分帧任务输入): number {
  const 距离 = Number.isFinite(输入?.距离米) ? Number(输入.距离米) : Infinity;
  if (输入?.可见) return 0;
  if (距离 <= 180) return 1;
  return 2;
}

export function 取分帧预算(帧时间毫秒: number, 目标帧时间毫秒: number, 配置: 分帧预算配置 = 分帧预算): number {
  const 帧时间 = Number.isFinite(帧时间毫秒) ? 帧时间毫秒 : 0;
  const 目标 = Number.isFinite(目标帧时间毫秒) && 目标帧时间毫秒 > 0 ? 目标帧时间毫秒 : 16.7;
  if (帧时间 > 目标 * 配置.拥堵帧倍率) return 0;
  const 余量 = Math.max(0, 目标 - 帧时间);
  if (余量 <= 0) return 0;
  return Math.min(配置.每帧毫秒, 余量);
}

export const 缩放写入预算: Readonly<{ 最小间隔毫秒: number; 最小变化: number; 帧倍率: number; 超时毫秒: number; 稳定帧数: number }> = Object.freeze({
  最小间隔毫秒: 1200,
  最小变化: 0.03,
  帧倍率: 1,
  超时毫秒: 5000,
  稳定帧数: 120
});

export type 长帧探针配置 = {
  容量: number;
  长帧毫秒: number;
  段栈阈值毫秒: number;
  栈层: number;
  段上限: number;
  冷帧占比: number;
};

export const 长帧探针默认: Readonly<长帧探针配置 & { 统计窗口: number }> = Object.freeze({
  容量: 32,
  长帧毫秒: 65,
  段栈阈值毫秒: 24,
  栈层: 6,
  段上限: 8,
  冷帧占比: 0.5,
  统计窗口: 240
});

export const 地图刷新预算: Readonly<{ 最小间隔毫秒: number; 帧倍率: number }> = Object.freeze({
  最小间隔毫秒: 33,
  帧倍率: 1.15
});

export type 预编译任务输入 = { 可见: boolean; 距离米: number; 动态: boolean };

export const 档位目标帧率: Readonly<Record<预算档位, number>> = Object.freeze({
  low: 60,
  medium: 60,
  high: 45
});

export type 帧时间硬指标 = {
  p50毫秒: number;
  p95毫秒: number;
  p99毫秒: number;
  长帧毫秒: number;
  长帧占比上限: number;
  最差中位比上限: number;
  观察秒数: number;
  严重长帧毫秒: number;
  渲染提交毫秒上限: number;
  堆斜率MB每十秒上限: number;
};

export const 帧时间硬指标表: Readonly<帧时间硬指标> = Object.freeze({
  p50毫秒: 10,
  p95毫秒: 16.7,
  p99毫秒: 25,
  长帧毫秒: 50,
  长帧占比上限: 0.005,
  最差中位比上限: 2.5,
  观察秒数: 60,
  严重长帧毫秒: 80,
  渲染提交毫秒上限: 8,
  堆斜率MB每十秒上限: 1
});

export type 帧时间评估 = {
  样本数: number;
  p50: number;
  p95: number;
  p99: number;
  最差: number;
  最差中位比: number;
  长帧数: number;
  长帧占比: number;
  严重长帧数: number;
  观察秒数: number;
  达标: boolean;
  未达标项: string[];
};

function 取分位(排序样本: readonly number[], 分位: number): number {
  if (!排序样本.length) return 0;
  const 位置 = Math.min(排序样本.length - 1, Math.max(0, Math.ceil(分位 * 排序样本.length) - 1));
  return 排序样本[位置];
}

export function 评估帧时间(样本: readonly number[], 指标: 帧时间硬指标 = 帧时间硬指标表, 观察秒数: number = 0): 帧时间评估 {
  const 有效: number[] = [];
  for (const 值 of 样本) {
    const 数 = Number(值);
    if (Number.isFinite(数) && 数 > 0) 有效.push(数);
  }
  有效.sort((甲, 乙) => 甲 - 乙);
  const 数 = 有效.length;
  const p50 = 取分位(有效, 0.5);
  const p95 = 取分位(有效, 0.95);
  const p99 = 取分位(有效, 0.99);
  const 最差 = 数 ? 有效[数 - 1] : 0;
  const 最差中位比 = p50 > 0 ? 最差 / p50 : 0;
  let 长帧数 = 0;
  let 严重长帧数 = 0;
  for (const 值 of 有效) {
    if (值 > 指标.长帧毫秒) 长帧数 += 1;
    if (值 > 指标.严重长帧毫秒) 严重长帧数 += 1;
  }
  const 长帧占比 = 数 ? 长帧数 / 数 : 0;
  const 观察 = Number(观察秒数);
  const 观察时长 = Number.isFinite(观察) && 观察 > 0 ? 观察 : 0;
  const 未达标项: string[] = [];
  if (数 === 0) 未达标项.push('样本不足');
  if (观察时长 < 指标.观察秒数) 未达标项.push('观察时长');
  if (p50 > 指标.p50毫秒) 未达标项.push('p50');
  if (p95 > 指标.p95毫秒) 未达标项.push('p95');
  if (p99 > 指标.p99毫秒) 未达标项.push('p99');
  if (长帧占比 >= 指标.长帧占比上限) 未达标项.push('长帧占比');
  if (最差中位比 > 指标.最差中位比上限) 未达标项.push('最差中位比');
  if (严重长帧数 > 0) 未达标项.push('严重长帧');
  return {
    样本数: 数,
    p50,
    p95,
    p99,
    最差,
    最差中位比,
    长帧数,
    长帧占比,
    严重长帧数,
    观察秒数: 观察时长,
    达标: 未达标项.length === 0,
    未达标项
  };
}

export const 分辨率缩放范围: Readonly<{ 最小: number; 最大: number }> = Object.freeze({ 最小: 0.5, 最大: 1 });

export type 阴影分摊配置 = {
  每帧预算毫秒: number;
  最长间隔帧数: number;
  预估成本毫秒: number;
};

export const 阴影分摊表: Readonly<Record<预算档位, 阴影分摊配置>> = Object.freeze({
  low: Object.freeze({ 每帧预算毫秒: 2, 最长间隔帧数: 12, 预估成本毫秒: 10 }),
  medium: Object.freeze({ 每帧预算毫秒: 3, 最长间隔帧数: 10, 预估成本毫秒: 12 }),
  high: Object.freeze({ 每帧预算毫秒: 4, 最长间隔帧数: 8, 预估成本毫秒: 14 })
});

export type 阴影调度状态 = {
  余量毫秒: number;
  距刷新帧数: number;
  实测成本毫秒: number;
  顺延帧数: number;
  刷新次数: number;
};

export type 阴影调度输入 = {
  帧时间毫秒: number;
  目标帧时间毫秒: number;
  最小间隔帧数: number;
  配置: 阴影分摊配置;
};

export function 建阴影调度状态(): 阴影调度状态 {
  return { 余量毫秒: 0, 距刷新帧数: 0, 实测成本毫秒: 0, 顺延帧数: 0, 刷新次数: 0 };
}

export function 阴影刷新成本(状态: 阴影调度状态, 配置: 阴影分摊配置): number {
  return 状态.实测成本毫秒 > 0 ? 状态.实测成本毫秒 : Math.max(0, 配置.预估成本毫秒);
}

export function 推进阴影调度(状态: 阴影调度状态, 输入: 阴影调度输入): boolean {
  const 配置 = 输入.配置;
  const 成本 = 阴影刷新成本(状态, 配置);
  const 余量上限 = Math.max(配置.每帧预算毫秒 * 配置.最长间隔帧数, 成本);
  状态.余量毫秒 = Math.min(状态.余量毫秒 + 配置.每帧预算毫秒, 余量上限);
  状态.距刷新帧数 += 1;
  const 帧时间 = Number(输入.帧时间毫秒);
  const 目标 = Number(输入.目标帧时间毫秒);
  const 超预算 = Number.isFinite(帧时间) && Number.isFinite(目标) && 目标 > 0 && 帧时间 > 目标;
  const 强制 = 状态.刷新次数 === 0 || 状态.距刷新帧数 >= 配置.最长间隔帧数;
  const 就绪 = 状态.距刷新帧数 >= Math.max(1, Math.floor(输入.最小间隔帧数)) && 状态.余量毫秒 >= 成本;
  const 刷新 = 强制 || (就绪 && !超预算);
  if (刷新) {
    状态.余量毫秒 = Math.max(0, 状态.余量毫秒 - 成本);
    状态.距刷新帧数 = 0;
    状态.顺延帧数 = 0;
    状态.刷新次数 += 1;
  } else if (超预算) {
    状态.顺延帧数 += 1;
  }
  return 刷新;
}

export function 记录阴影刷新成本(状态: 阴影调度状态, 毫秒: number): void {
  const 值 = Number(毫秒);
  if (Number.isFinite(值) && 值 > 0) 状态.实测成本毫秒 = 值;
}

export type 运动模糊参数 = {
  径向速度阈值: number;
  径向强度每米秒: number;
  径向强度上限: number;
  旋转强度上限: number;
  焦点系数: number;
  曝光秒: number;
};

export const 运动模糊采样数 = 6;

export const 运动模糊参数表: Readonly<Record<预算档位, 运动模糊参数>> = Object.freeze({
  low: Object.freeze({ 径向速度阈值: 18, 径向强度每米秒: 0, 径向强度上限: 0, 旋转强度上限: 0.006, 焦点系数: 0.9, 曝光秒: 0.012 }),
  medium: Object.freeze({ 径向速度阈值: 12, 径向强度每米秒: 0.024, 径向强度上限: 0.004, 旋转强度上限: 0.01, 焦点系数: 1, 曝光秒: 0.0167 }),
  high: Object.freeze({ 径向速度阈值: 8, 径向强度每米秒: 0.036, 径向强度上限: 0.006, 旋转强度上限: 0.014, 焦点系数: 1, 曝光秒: 0.02 })
});

export type 帧预算 = {
  档位: 预算档位;
  目标帧率: number;
  GPU毫秒: number;
  drawCall上限: number;
  可见三角形上限: number;
  材质数上限: number;
  纹理内存MB上限: number;
  渲染提交毫秒上限: number;
  粒子上限: number;
};

export const 帧预算表: Readonly<Record<预算档位, 帧预算>> = Object.freeze({
  low: Object.freeze({ 档位: 'low', 目标帧率: 档位目标帧率.low, GPU毫秒: 8, drawCall上限: 520, 可见三角形上限: 2200000, 材质数上限: 60, 纹理内存MB上限: 360, 渲染提交毫秒上限: 帧时间硬指标表.渲染提交毫秒上限, 粒子上限: 900 }),
  medium: Object.freeze({ 档位: 'medium', 目标帧率: 档位目标帧率.medium, GPU毫秒: 11, drawCall上限: 760, 可见三角形上限: 3000000, 材质数上限: 110, 纹理内存MB上限: 420, 渲染提交毫秒上限: 帧时间硬指标表.渲染提交毫秒上限, 粒子上限: 2600 }),
  high: Object.freeze({ 档位: 'high', 目标帧率: 档位目标帧率.high, GPU毫秒: 14, drawCall上限: 1000, 可见三角形上限: 3800000, 材质数上限: 180, 纹理内存MB上限: 512, 渲染提交毫秒上限: 帧时间硬指标表.渲染提交毫秒上限, 粒子上限: 5200 })
});

export type 车流配额 = { 车辆数: number; drawCall: number; 每帧毫秒: number };
export type 行人配额 = { 人数: number; drawCall: number; 每帧毫秒: number };
export type 植被配额 = { 实例数: number; drawCall: number; 每帧毫秒: number };
export type 云配额 = { 层数: number; drawCall: number; 每帧毫秒: number };
export type 雨配额 = { 粒子数: number; drawCall: number; 每帧毫秒: number };
export type 水面配额 = { 顶点数: number; drawCall: number; 每帧毫秒: number };
export type 贴花配额 = { 实例数: number; drawCall: number; 每帧毫秒: number };
export type 室内配额 = { 并发数: number; drawCall: number; 每帧毫秒: number };

export type 子系统配额 = {
  车流: 车流配额;
  行人: 行人配额;
  植被: 植被配额;
  云: 云配额;
  雨: 雨配额;
  水面: 水面配额;
  贴花: 贴花配额;
  室内: 室内配额;
};

export const 子系统配额表: Readonly<Record<预算档位, 子系统配额>> = Object.freeze({
  low: Object.freeze({
    车流: Object.freeze({ 车辆数: 64, drawCall: 90, 每帧毫秒: 1.4 }),
    行人: Object.freeze({ 人数: 120, drawCall: 70, 每帧毫秒: 1.6 }),
    植被: Object.freeze({ 实例数: 1200, drawCall: 60, 每帧毫秒: 0.9 }),
    云: Object.freeze({ 层数: 1, drawCall: 6, 每帧毫秒: 0.8 }),
    雨: Object.freeze({ 粒子数: 900, drawCall: 4, 每帧毫秒: 0.5 }),
    水面: Object.freeze({ 顶点数: 取水面网格顶点数('low'), drawCall: 取水面画质('low').预算.绘制调用, 每帧毫秒: 取水面画质('low').预算.每帧毫秒 }),
    贴花: Object.freeze({ 实例数: 400, drawCall: 24, 每帧毫秒: 0.5 }),
    室内: Object.freeze({ 并发数: 2, drawCall: 40, 每帧毫秒: 0.3 })
  }),
  medium: Object.freeze({
    车流: Object.freeze({ 车辆数: 100, drawCall: 130, 每帧毫秒: 2.2 }),
    行人: Object.freeze({ 人数: 200, drawCall: 100, 每帧毫秒: 2.4 }),
    植被: Object.freeze({ 实例数: 2200, drawCall: 90, 每帧毫秒: 1.5 }),
    云: Object.freeze({ 层数: 2, drawCall: 10, 每帧毫秒: 1.2 }),
    雨: Object.freeze({ 粒子数: 2600, drawCall: 6, 每帧毫秒: 0.9 }),
    水面: Object.freeze({ 顶点数: 取水面网格顶点数('medium'), drawCall: 取水面画质('medium').预算.绘制调用, 每帧毫秒: 取水面画质('medium').预算.每帧毫秒 }),
    贴花: Object.freeze({ 实例数: 900, drawCall: 40, 每帧毫秒: 0.8 }),
    室内: Object.freeze({ 并发数: 3, drawCall: 60, 每帧毫秒: 0.5 })
  }),
  high: Object.freeze({
    车流: Object.freeze({ 车辆数: 150, drawCall: 180, 每帧毫秒: 3 }),
    行人: Object.freeze({ 人数: 280, drawCall: 140, 每帧毫秒: 3 }),
    植被: Object.freeze({ 实例数: 3600, drawCall: 120, 每帧毫秒: 2 }),
    云: Object.freeze({ 层数: 3, drawCall: 14, 每帧毫秒: 1.4 }),
    雨: Object.freeze({ 粒子数: 5200, drawCall: 8, 每帧毫秒: 1.2 }),
    水面: Object.freeze({ 顶点数: 取水面网格顶点数('high'), drawCall: 取水面画质('high').预算.绘制调用, 每帧毫秒: 取水面画质('high').预算.每帧毫秒 }),
    贴花: Object.freeze({ 实例数: 1600, drawCall: 60, 每帧毫秒: 1 }),
    室内: Object.freeze({ 并发数: 5, drawCall: 80, 每帧毫秒: 0.6 })
  })
});

export type 自适应参数表 = {
  采样窗口帧数: number;
  采样窗口毫秒: number;
  滑动窗口容量: number;
  判定窗口数: number;
  升档额外窗口数: number;
  升档滞回毫秒: number;
  预算容差倍率: number;
  目标帧率: number;
  降档冷却毫秒: number;
  升档冷却毫秒: number;
  最多连续降档次数: number;
  最多降档档数: number;
  最小渲染缩放: number;
  最高渲染缩放: number;
  缩放平滑速率: number;
  分位桶宽毫秒: number;
  分位桶上限毫秒: number;
  每帧成本毫秒上限: number;
};

export const 自适应参数: Readonly<自适应参数表> = Object.freeze({
  采样窗口帧数: 20,
  采样窗口毫秒: 800,
  滑动窗口容量: 120,
  判定窗口数: 2,
  升档额外窗口数: 1,
  升档滞回毫秒,
  预算容差倍率: 1.1,
  目标帧率: 帧目标帧率,
  降档冷却毫秒: 1500,
  升档冷却毫秒: 8000,
  最多连续降档次数: 3,
  最多降档档数: 2,
  最小渲染缩放: 0.55,
  最高渲染缩放: 1,
  缩放平滑速率: 0.2,
  分位桶宽毫秒: 0.5,
  分位桶上限毫秒: 500,
  每帧成本毫秒上限: 0.05
});

export type 降载级别 = 0 | 1 | 2 | 3;

export type 降载步 = {
  级别: 1 | 2 | 3;
  名称: string;
  作用: readonly string[];
  粒子倍率: number;
  远景物距倍率: number;
  阴影刷新加: number;
  云层减: number;
  后处理裁剪级: number;
  渲染缩放倍率: number;
};

export const 降载阶梯: readonly 降载步[] = Object.freeze([
  Object.freeze({
    级别: 1,
    名称: '阴影分摊',
    作用: Object.freeze(['阴影']),
    粒子倍率: 1,
    远景物距倍率: 1,
    阴影刷新加: 1,
    云层减: 0,
    后处理裁剪级: 0,
    渲染缩放倍率: 1
  }),
  Object.freeze({
    级别: 2,
    名称: '后处理与远景',
    作用: Object.freeze(['后处理', '远景', '粒子']),
    粒子倍率: 0.55,
    远景物距倍率: 0.82,
    阴影刷新加: 0,
    云层减: 1,
    后处理裁剪级: 1,
    渲染缩放倍率: 1
  }),
  Object.freeze({
    级别: 3,
    名称: '减对象',
    作用: Object.freeze(['远景', '对象', '粒子']),
    粒子倍率: 0.5,
    远景物距倍率: 0.75,
    阴影刷新加: 0,
    云层减: 1,
    后处理裁剪级: 1,
    渲染缩放倍率: 1
  })
]);

export type 降载结果 = {
  粒子倍率: number;
  远景物距倍率: number;
  阴影刷新加: number;
  云层减: number;
  后处理裁剪级: number;
  渲染缩放倍率: number;
};

export const 降载下限 = Object.freeze({ 粒子倍率: 0.2, 远景物距倍率: 0.4, 渲染缩放倍率: 0.5 });

export function 归一降载级别(级别: unknown): 降载级别 {
  const 值 = Math.floor(Number(级别));
  if (!Number.isFinite(值) || 值 <= 0) return 0;
  return Math.min(3, 值) as 降载级别;
}

export function 累加降载(级别: unknown): 降载结果 {
  const 上限 = 归一降载级别(级别);
  let 粒子倍率 = 1;
  let 远景物距倍率 = 1;
  let 阴影刷新加 = 0;
  let 云层减 = 0;
  let 后处理裁剪级 = 0;
  let 渲染缩放倍率 = 1;
  for (const 步 of 降载阶梯) {
    if (步.级别 > 上限) break;
    粒子倍率 *= 步.粒子倍率;
    远景物距倍率 *= 步.远景物距倍率;
    阴影刷新加 += 步.阴影刷新加;
    云层减 += 步.云层减;
    后处理裁剪级 = Math.max(后处理裁剪级, 步.后处理裁剪级);
    渲染缩放倍率 *= 步.渲染缩放倍率;
  }
  return {
    粒子倍率: Math.max(降载下限.粒子倍率, 粒子倍率),
    远景物距倍率: Math.max(降载下限.远景物距倍率, 远景物距倍率),
    阴影刷新加,
    云层减,
    后处理裁剪级,
    渲染缩放倍率: Math.max(降载下限.渲染缩放倍率, 渲染缩放倍率)
  };
}

export function 后处理裁剪级(降载级别: unknown): number {
  return 累加降载(降载级别).后处理裁剪级;
}

export type 后处理通道 = 'SSR' | 'SSAO' | '景深' | '泛光' | '颗粒' | '抗锯齿';

export type 后处理预算 = {
  SSR: boolean;
  SSAO: boolean;
  景深: boolean;
  泛光: boolean;
  颗粒: boolean;
  抗锯齿采样: number;
};

export const 后处理预算表: Readonly<Record<预算档位, 后处理预算>> = Object.freeze({
  low: Object.freeze({ SSR: false, SSAO: false, 景深: false, 泛光: false, 颗粒: false, 抗锯齿采样: 0 }),
  medium: Object.freeze({ SSR: true, SSAO: true, 景深: false, 泛光: true, 颗粒: true, 抗锯齿采样: 0 }),
  high: Object.freeze({ SSR: true, SSAO: true, 景深: true, 泛光: true, 颗粒: true, 抗锯齿采样: 2 })
});

export const 后处理降载顺序: readonly 后处理通道[] = Object.freeze(['景深', 'SSAO', 'SSR'] as const);

export const 后处理通道毫秒: Readonly<Record<后处理通道, number>> = Object.freeze({
  SSR: 1.1,
  SSAO: 0.9,
  景深: 0.6,
  泛光: 0.5,
  颗粒: 0.05,
  抗锯齿: 0.8
});

export type 后处理裁剪 = {
  档位: 预算档位;
  启用: 后处理通道[];
  关闭: 后处理通道[];
  毫秒: number;
  抗锯齿采样: number;
  标志: 后处理预算;
};

function 解析预算档位(档位: unknown): 预算档位 {
  return 画质档序.includes(档位 as 预算档位) ? (档位 as 预算档位) : 'medium';
}

export function 取帧预算(档位: unknown): 帧预算 {
  return 帧预算表[解析预算档位(档位)];
}

export function 档位目标帧时间(档位: unknown): number {
  return 1000 / 取帧预算(档位).目标帧率;
}

export function 升档阈值帧时间(档位: unknown, 滞回毫秒 = 升档滞回毫秒): number {
  return Math.max(1, 档位目标帧时间(档位) - Math.max(0, Number(滞回毫秒) || 0));
}

export function 降档阈值帧时间(档位: unknown, 滞回毫秒 = 升档滞回毫秒): number {
  return 档位目标帧时间(档位) + Math.max(0, Number(滞回毫秒) || 0);
}

export function 取预编译优先级(输入: 预编译任务输入, 配置: 预编译配置 = 预编译预算): number {
  const 距离 = Number.isFinite(输入.距离米) ? 输入.距离米 : Infinity;
  if (输入.动态) return 0;
  if (距离 <= 配置.首屏半径米) return 1;
  if (输入.可见 || 距离 <= 配置.预取半径米) return 2;
  return 3;
}

export function 取每帧编译数(帧时间毫秒: number, 目标帧时间毫秒: number, 配置: 预编译配置 = 预编译预算): number {
  const 帧时间 = Number.isFinite(帧时间毫秒) ? 帧时间毫秒 : 0;
  const 目标 = Number.isFinite(目标帧时间毫秒) && 目标帧时间毫秒 > 0 ? 目标帧时间毫秒 : 16.7;
  if (帧时间 > 目标 * 配置.拥堵帧倍率) return 0;
  return 帧时间 > 目标 * 配置.空闲帧倍率 ? 0 : 配置.后台每帧上限;
}

export function 取子系统配额(档位: unknown): 子系统配额 {
  return 子系统配额表[解析预算档位(档位)];
}

export function 裁剪后处理(档位: unknown, 裁剪级: unknown = 0): 后处理裁剪 {
  const 归一档位 = 解析预算档位(档位);
  const 源 = 后处理预算表[归一档位];
  const 级别 = Math.max(0, Math.min(后处理降载顺序.length, Math.floor(Number(裁剪级) || 0)));
  const 标志: 后处理预算 = { ...源 };
  for (let i = 0; i < 级别 && i < 后处理降载顺序.length; i++) {
    const 通道 = 后处理降载顺序[i];
    if (通道 === '抗锯齿') 标志.抗锯齿采样 = 0;
    else 标志[通道] = false;
  }
  const 启用: 后处理通道[] = [];
  const 关闭: 后处理通道[] = [];
  for (const 通道 of ['SSR', 'SSAO', '景深', '泛光', '颗粒'] as const) {
    if (标志[通道]) 启用.push(通道);
    else 关闭.push(通道);
  }
  if (标志.抗锯齿采样 > 0) 启用.push('抗锯齿');
  else 关闭.push('抗锯齿');
  const 毫秒 = 启用.reduce((和, 通道) => 和 + 后处理通道毫秒[通道], 0);
  return { 档位: 归一档位, 启用, 关闭, 毫秒, 抗锯齿采样: 标志.抗锯齿采样, 标志 };
}

export const 剔除分级倍率 = Object.freeze({ 近景: 0.25, 中景: 0.55, 远景: 1 });

export const 剔除档位倍率: Readonly<Record<预算档位, number>> = Object.freeze({ low: 0.9, medium: 0.95, high: 1 });

export const 屏幕占比下限表: Readonly<Record<预算档位, number>> = Object.freeze({
  low: 0.0045,
  medium: 0.0036,
  high: 0.003
});

export type 剔除距离 = { 近景米: number; 中景米: number; 远景米: number };

export function 剔除距离表(档位: unknown, 视距米: number): 剔除距离 {
  const 视距 = (Number.isFinite(视距米) && 视距米 > 0 ? 视距米 : 0) * 剔除档位倍率[解析预算档位(档位)];
  return {
    近景米: Math.round(视距 * 剔除分级倍率.近景),
    中景米: Math.round(视距 * 剔除分级倍率.中景),
    远景米: Math.round(视距 * 剔除分级倍率.远景)
  };
}

export type 剔除候选 = { 距离: number; 屏幕占比: number; 三角形: number };

export type 剔除结果 = {
  保留: number[];
  距离淘汰: number;
  屏幕淘汰: number;
  预算淘汰: number;
  保留三角形: number;
  屏幕占比下限: number;
};

export function 划分剔除(候选: readonly 剔除候选[], 档位: unknown, 视距米: number): 剔除结果 {
  const 距离 = 剔除距离表(档位, 视距米);
  const 下限 = 屏幕占比下限表[解析预算档位(档位)];
  const 预算 = 取帧预算(档位).可见三角形上限;
  const 通过: number[] = [];
  let 距离淘汰 = 0;
  let 屏幕淘汰 = 0;
  for (let i = 0; i < 候选.length; i++) {
    const 项 = 候选[i];
    if (!Number.isFinite(项.距离) || !Number.isFinite(项.屏幕占比)) continue;
    if (项.距离 > 距离.远景米) {
      距离淘汰++;
      continue;
    }
    if (项.距离 > 距离.近景米 && 项.屏幕占比 < 下限) {
      屏幕淘汰++;
      continue;
    }
    通过.push(i);
  }
  通过.sort((甲, 乙) => {
    const 项甲 = 候选[甲];
    const 项乙 = 候选[乙];
    const 分甲 = 项甲.屏幕占比 / Math.max(项甲.距离, 1);
    const 分乙 = 项乙.屏幕占比 / Math.max(项乙.距离, 1);
    return 分乙 - 分甲 || 甲 - 乙;
  });
  const 保留: number[] = [];
  let 保留三角形 = 0;
  let 预算淘汰 = 0;
  for (const 索引 of 通过) {
    const 三角 = Math.max(0, Number(候选[索引].三角形) || 0);
    if (保留三角形 + 三角 > 预算 && 保留.length > 0) {
      预算淘汰++;
      continue;
    }
    保留三角形 += 三角;
    保留.push(索引);
  }
  return { 保留, 距离淘汰, 屏幕淘汰, 预算淘汰, 保留三角形, 屏幕占比下限: 下限 };
}

export type 合批组输入 = { 材质键: string; 图集键?: string; 网格数: number; 三角形: number };

export type 合批分组 = {
  键: string;
  材质键: string;
  图集键: string;
  网格数: number;
  三角形: number;
  绘制数: number;
  已合并: boolean;
};

export type 合批统计 = {
  原绘制: number;
  合批后绘制: number;
  合并组数: number;
  合批率: number;
  分组: 合批分组[];
};

export function 合批键(材质键: string, 图集键 = ''): string {
  return `${材质键}|${图集键}`;
}

export function 计算合批(输入: readonly 合批组输入[]): 合批统计 {
  const 组表 = new Map<string, 合批分组>();
  let 原绘制 = 0;
  for (const 项 of 输入) {
    const 网格数 = Math.max(0, Math.floor(Number(项.网格数) || 0));
    if (网格数 === 0) continue;
    const 材质键 = String(项.材质键 ?? '');
    const 图集键 = String(项.图集键 ?? '');
    const 键 = 合批键(材质键, 图集键);
    let 组 = 组表.get(键);
    if (!组) 组表.set(键, (组 = { 键, 材质键, 图集键, 网格数: 0, 三角形: 0, 绘制数: 0, 已合并: false }));
    组.网格数 += 网格数;
    组.三角形 += Math.max(0, Number(项.三角形) || 0);
    原绘制 += 网格数;
  }
  let 合批后绘制 = 0;
  let 合并组数 = 0;
  for (const 组 of 组表.values()) {
    组.已合并 = 组.网格数 > 1;
    组.绘制数 = 组.已合并 ? 1 : 组.网格数;
    if (组.已合并) 合并组数++;
    合批后绘制 += 组.绘制数;
  }
  const 合批率 = 原绘制 > 0 ? (原绘制 - 合批后绘制) / 原绘制 : 0;
  return { 原绘制, 合批后绘制, 合并组数, 合批率, 分组: [...组表.values()] };
}

export type 帧统计 = {
  记录: (毫秒: number) => void;
  重置: () => void;
  平均: () => number;
  p95: () => number;
  样本数: () => number;
  容量: () => number;
};

export function 建帧统计(容量: number = 自适应参数.滑动窗口容量, 桶宽: number = 自适应参数.分位桶宽毫秒): 帧统计 {
  const 区数 = Math.max(1, Math.floor(容量));
  const 宽 = Number.isFinite(桶宽) && 桶宽 > 0 ? 桶宽 : 自适应参数.分位桶宽毫秒;
  const 样本 = new Float64Array(区数);
  const 桶数 = Math.max(2, Math.ceil(自适应参数.分位桶上限毫秒 / 宽));
  const 直方 = new Uint32Array(桶数);
  let 位置 = 0;
  let 数量 = 0;
  let 累计 = 0;
  const 记录 = (毫秒: number): void => {
    const 值 = Number(毫秒);
    if (!Number.isFinite(值) || 值 <= 0) return;
    if (数量 === 区数) {
      const 旧 = 样本[位置];
      累计 -= 旧;
      const 旧桶 = Math.min(桶数 - 1, Math.max(0, Math.floor(旧 / 宽)));
      if (直方[旧桶] > 0) 直方[旧桶]--;
    } else {
      数量++;
    }
    样本[位置] = 值;
    累计 += 值;
    const 桶 = Math.min(桶数 - 1, Math.max(0, Math.floor(值 / 宽)));
    直方[桶]++;
    位置 = (位置 + 1) % 区数;
  };
  const 重置 = (): void => {
    样本.fill(0);
    直方.fill(0);
    位置 = 0;
    数量 = 0;
    累计 = 0;
  };
  const 平均 = (): number => (数量 > 0 ? 累计 / 数量 : 0);
  const p95 = (): number => {
    if (数量 === 0) return 0;
    const 目标 = Math.ceil(数量 * 0.95);
    let 累计数 = 0;
    for (let 桶 = 0; 桶 < 桶数; 桶++) {
      累计数 += 直方[桶];
      if (累计数 >= 目标) return (桶 + 1) * 宽;
    }
    return 桶数 * 宽;
  };
  return { 记录, 重置, 平均, p95, 样本数: () => 数量, 容量: () => 区数 };
}

export function 帧时间到帧率(毫秒: number): number {
  const 值 = Number(毫秒);
  return Number.isFinite(值) && 值 > 0 ? 1000 / 值 : 0;
}
