export type 辅助项 = 'ABS' | '牵引力控制' | '车身稳定' | '自动回正' | '刹车漂移' | '摩托平衡' | '坡道保持';

export type 辅助档 = Readonly<{ 开关: boolean; 强度: number }>;

export type 辅助设置 = Readonly<Record<辅助项, 辅助档>>;

export const 辅助项清单: readonly 辅助项[] = Object.freeze([
  'ABS', '牵引力控制', '车身稳定', '自动回正', '刹车漂移', '摩托平衡', '坡道保持'
] as const);

export const 辅助设置键: Readonly<Record<辅助项, Readonly<{ 开关: string; 强度: string }>>> = Object.freeze({
  ABS: Object.freeze({ 开关: '设置.驾驶辅助.ABS.开关', 强度: '设置.驾驶辅助.ABS.强度' }),
  牵引力控制: Object.freeze({ 开关: '设置.驾驶辅助.牵引力控制.开关', 强度: '设置.驾驶辅助.牵引力控制.强度' }),
  车身稳定: Object.freeze({ 开关: '设置.驾驶辅助.车身稳定.开关', 强度: '设置.驾驶辅助.车身稳定.强度' }),
  自动回正: Object.freeze({ 开关: '设置.驾驶辅助.自动回正.开关', 强度: '设置.驾驶辅助.自动回正.强度' }),
  刹车漂移: Object.freeze({ 开关: '设置.驾驶辅助.刹车漂移.开关', 强度: '设置.驾驶辅助.刹车漂移.强度' }),
  摩托平衡: Object.freeze({ 开关: '设置.驾驶辅助.摩托平衡.开关', 强度: '设置.驾驶辅助.摩托平衡.强度' }),
  坡道保持: Object.freeze({ 开关: '设置.驾驶辅助.坡道保持.开关', 强度: '设置.驾驶辅助.坡道保持.强度' })
});

export const 辅助强度范围: Readonly<{ 最小: number; 最大: number }> = Object.freeze({ 最小: 0, 最大: 1 });

export const 默认峰值滑移率 = 0.12;

export const 辅助默认: 辅助设置 = Object.freeze({
  ABS: Object.freeze({ 开关: true, 强度: 0.85 }),
  牵引力控制: Object.freeze({ 开关: true, 强度: 0.7 }),
  车身稳定: Object.freeze({ 开关: true, 强度: 0.65 }),
  自动回正: Object.freeze({ 开关: true, 强度: 0.8 }),
  刹车漂移: Object.freeze({ 开关: true, 强度: 0.5 }),
  摩托平衡: Object.freeze({ 开关: true, 强度: 0.9 }),
  坡道保持: Object.freeze({ 开关: true, 强度: 0.6 })
});

export const 辅助关闭: 辅助设置 = Object.freeze({
  ABS: Object.freeze({ 开关: false, 强度: 0 }),
  牵引力控制: Object.freeze({ 开关: false, 强度: 0 }),
  车身稳定: Object.freeze({ 开关: false, 强度: 0 }),
  自动回正: Object.freeze({ 开关: false, 强度: 0 }),
  刹车漂移: Object.freeze({ 开关: false, 强度: 0 }),
  摩托平衡: Object.freeze({ 开关: false, 强度: 0 }),
  坡道保持: Object.freeze({ 开关: false, 强度: 0 })
});

export const ABS常量 = Object.freeze({
  介入阈值: 1.15,
  深度锁死: 1.6,
  最小输出比例: 0.08,
  深度释放比例: 0.06,
  浅度释放比例: 0.42
});

export const 牵引常量 = Object.freeze({
  介入阈值: 1.2,
  最大削减: 0.85,
  最小保留: 0.15
});

export const 稳定常量 = Object.freeze({
  最大力矩比: 0.35,
  偏差增益: 1.6,
  低速截止: 3,
  参考速度: 20,
  介入阈值: 0.12,
  介入缓升: 0.12,
  滑移起点: 0.85,
  滑移满值: 1.35
});

export const 回正常量 = Object.freeze({
  横摆衰减每秒: 2.4,
  转向回中每秒: 6,
  触发阈值: 0.05,
  转向死区: 0.08
});

export const 漂移常量 = Object.freeze({
  基础阈值: 0.14,
  最低速度: 7,
  强度阈值收缩: 0.55,
  后轴松脱: 0.28,
  最小后轴抓地: 0.62
});

export const 摩托常量 = Object.freeze({
  平衡阈值: 0.55,
  修正刚度: 9,
  修正阻尼: 2.6,
  常规阻尼: 0.5,
  最低速度: 2
});

export const 坡道常量 = Object.freeze({
  最大坡度: 0.6,
  保持上限比: 0.9
});

const 有限数 = (值: unknown, 回退: number): number => {
  const 数 = Number(值);
  return Number.isFinite(数) ? 数 : 回退;
};

export function 夹辅助强度(值: unknown, 回退: number): number {
  const 数 = 有限数(值, 回退);
  return Math.max(辅助强度范围.最小, Math.min(辅助强度范围.最大, 数));
}

function 夹零一(值: number): number {
  return Math.max(辅助强度范围.最小, Math.min(辅助强度范围.最大, 值));
}

export function 规范化辅助档(源: unknown, 回退: 辅助档 = 辅助默认.ABS): 辅助档 {
  const 表 = 源 && typeof 源 === 'object' ? 源 as Record<string, unknown> : {};
  const 开关 = typeof 表.开关 === 'boolean' ? 表.开关 : 回退.开关;
  return Object.freeze({ 开关, 强度: 夹辅助强度(表.强度, 回退.强度) });
}

export function 规范化辅助设置(源?: Partial<Record<辅助项, Partial<辅助档>>> | null): 辅助设置 {
  const 表 = 源 && typeof 源 === 'object' ? 源 as Record<string, unknown> : {};
  const 结果 = {} as Record<辅助项, 辅助档>;
  for (const 项 of 辅助项清单) 结果[项] = 规范化辅助档(表[项], 辅助默认[项]);
  return Object.freeze(结果);
}

export type 制动力调制 = Readonly<{ 介入: boolean; 输出比例: number }>;

export function 调制制动力(需求比例: number, 滑移率: number, 峰值滑移率: number, 档: 辅助档 = 辅助默认.ABS): 制动力调制 {
  const 需 = 夹零一(有限数(需求比例, 0));
  const 峰 = Math.max(Number.MIN_VALUE, Math.abs(有限数(峰值滑移率, 默认峰值滑移率)));
  const 强度 = 夹辅助强度(档.强度, 0);
  if (!档.开关 || 强度 <= 0 || 需 <= 0) return Object.freeze({ 介入: false, 输出比例: 需 });
  const 比值 = Math.abs(有限数(滑移率, 0)) / 峰;
  if (比值 <= ABS常量.介入阈值) return Object.freeze({ 介入: false, 输出比例: 需 });
  const 深 = 比值 >= ABS常量.深度锁死;
  const 释放 = 深 ? ABS常量.深度释放比例 : ABS常量.浅度释放比例;
  const 比例 = Math.max(ABS常量.最小输出比例, 1 - 强度 * (1 - 释放));
  return Object.freeze({ 介入: true, 输出比例: 需 * 比例 });
}

export function ABS介入(滑移率: number, 峰值滑移率: number, 档: 辅助档 = 辅助默认.ABS): boolean {
  return 调制制动力(1, 滑移率, 峰值滑移率, 档).介入;
}

export type 牵引调制 = Readonly<{ 介入: boolean; 输出比例: number }>;

export function 限制牵引力(需求: number, 滑移率: number, 峰值滑移率: number, 档: 辅助档 = 辅助默认.牵引力控制): 牵引调制 {
  const 需 = Math.max(0, 有限数(需求, 0));
  const 峰 = Math.max(Number.MIN_VALUE, Math.abs(有限数(峰值滑移率, 默认峰值滑移率)));
  const 强度 = 夹辅助强度(档.强度, 0);
  if (!档.开关 || 强度 <= 0 || 需 <= 0) return Object.freeze({ 介入: false, 输出比例: 1 });
  const 比值 = Math.abs(有限数(滑移率, 0)) / 峰;
  if (比值 <= 牵引常量.介入阈值) return Object.freeze({ 介入: false, 输出比例: 1 });
  const 超出 = (比值 - 牵引常量.介入阈值) / 牵引常量.介入阈值;
  const 比例 = Math.max(牵引常量.最小保留, 1 - 强度 * 牵引常量.最大削减 * Math.min(1, 超出));
  return Object.freeze({ 介入: true, 输出比例: 比例 });
}

export function 稳定介入量(偏差横摆: number, 档: 辅助档 = 辅助默认.车身稳定): number {
  const 强度 = 夹辅助强度(档.强度, 0);
  if (!档.开关 || 强度 <= 0) return 0;
  const 偏差 = 有限数(偏差横摆, 0);
  const 超 = Math.abs(偏差) - 稳定常量.介入阈值;
  if (超 <= 0) return 0;
  const 缓升 = Math.min(1, 超 / Math.max(1e-3, 稳定常量.介入缓升));
  return Math.sign(偏差) * 超 * 缓升;
}

export function 稳定适用度(后侧偏角: number, 峰值滑移角: number, 档: 辅助档 = 辅助默认.车身稳定): number {
  if (!档.开关 || 夹辅助强度(档.强度, 0) <= 0) return 0;
  const 峰 = Math.max(1e-3, Math.abs(有限数(峰值滑移角, 默认峰值滑移率)));
  const 比 = Math.abs(有限数(后侧偏角, 0)) / 峰;
  const 起点 = 稳定常量.滑移起点;
  const 满值 = Math.max(起点 + 1e-3, 稳定常量.滑移满值);
  return Math.max(0, Math.min(1, (比 - 起点) / (满值 - 起点)));
}

export function 稳定修正系数(偏差横摆: number, 速度: number, 档: 辅助档 = 辅助默认.车身稳定): number {
  const 强度 = 夹辅助强度(档.强度, 0);
  const 速 = Math.abs(有限数(速度, 0));
  if (!档.开关 || 强度 <= 0 || 速 < 稳定常量.低速截止) return 0;
  const 偏差 = 有限数(偏差横摆, 0);
  const 速比 = Math.min(1, 速 / 稳定常量.参考速度);
  const 系数 = -偏差 * 强度 * 稳定常量.偏差增益 * 速比;
  return Math.max(-稳定常量.最大力矩比, Math.min(稳定常量.最大力矩比, 系数));
}

export type 回正修正量 = Readonly<{ 横摆衰减: number; 转向回中: number }>;

export function 回正修正(前轮角: number, 横摆角速度: number, 档: 辅助档 = 辅助默认.自动回正): 回正修正量 {
  const 强度 = 夹辅助强度(档.强度, 0);
  if (!档.开关 || 强度 <= 0) return Object.freeze({ 横摆衰减: 0, 转向回中: 0 });
  const 角 = 有限数(前轮角, 0);
  const 回中 = Math.abs(角) <= 回正常量.触发阈值 ? 0 : -角 * 强度 * 回正常量.转向回中每秒;
  return Object.freeze({
    横摆衰减: -有限数(横摆角速度, 0) * 强度 * 回正常量.横摆衰减每秒,
    转向回中: 回中
  });
}

export function 回正可介入(转向输入: number, 档: 辅助档 = 辅助默认.自动回正): boolean {
  if (!档.开关 || 夹辅助强度(档.强度, 0) <= 0) return false;
  return Math.abs(有限数(转向输入, 0)) <= 回正常量.转向死区;
}

export function 漂移阈值(档: 辅助档 = 辅助默认.刹车漂移): number {
  const 强度 = 夹辅助强度(档.强度, 0);
  return 漂移常量.基础阈值 * (1 - 漂移常量.强度阈值收缩 * 强度);
}

export function 判定漂移(侧偏角: number, 速度: number, 档: 辅助档 = 辅助默认.刹车漂移): boolean {
  if (!档.开关) return false;
  const 速 = Math.abs(有限数(速度, 0));
  if (速 < 漂移常量.最低速度) return false;
  return Math.abs(有限数(侧偏角, 0)) >= 漂移阈值(档);
}

export function 漂移后轴系数(档: 辅助档 = 辅助默认.刹车漂移): number {
  const 强度 = 夹辅助强度(档.强度, 0);
  if (!档.开关 || 强度 <= 0) return 1;
  return Math.max(漂移常量.最小后轴抓地, 1 - 漂移常量.后轴松脱 * 强度);
}

export function 摩托平衡修正(倾角: number, 倾角速度: number, 速度: number, 档: 辅助档 = 辅助默认.摩托平衡): number {
  const 强度 = 夹辅助强度(档.强度, 0);
  const 速 = Math.abs(有限数(速度, 0));
  if (!档.开关 || 强度 <= 0 || 速 < 摩托常量.最低速度) return 0;
  const 角 = 有限数(倾角, 0);
  const 速角 = 有限数(倾角速度, 0);
  const 超出 = Math.max(0, Math.abs(角) - 摩托常量.平衡阈值);
  if (超出 <= 0) return -速角 * 摩托常量.常规阻尼 * 强度;
  return -Math.sign(角) * 超出 * 摩托常量.修正刚度 * 强度 - 速角 * 摩托常量.修正阻尼 * 强度;
}

export function 坡道保持力(坡度角: number, 正压力: number, 档: 辅助档 = 辅助默认.坡道保持): number {
  const 强度 = 夹辅助强度(档.强度, 0);
  if (!档.开关 || 强度 <= 0) return 0;
  const 坡 = Math.min(坡道常量.最大坡度, Math.abs(有限数(坡度角, 0)));
  const 压 = Math.max(0, 有限数(正压力, 0));
  return 压 * Math.sin(坡) * 强度 * 坡道常量.保持上限比;
}
