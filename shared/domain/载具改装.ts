import { 抓地参数表, 夹取抓地参数, 抓地默认, type 抓地型号, type 抓地参数 } from './手感参数.js';
import type { 车种, 载具规格 } from './车库领域.js';
import { 载具规格表 } from './车库领域.js';

export type 性能键 = '加速度' | '极速' | '抓地' | '制动' | '耐久' | '噪音';

export type 部件类别 = '引擎' | '变速箱' | '悬挂' | '轮胎' | '刹车' | '涡轮' | '装甲' | '车窗色' | '喇叭' | '轮毂' | '涂装';

export const 部件类别顺序: readonly 部件类别[] = Object.freeze([
  '引擎', '变速箱', '悬挂', '轮胎', '刹车', '涡轮', '装甲', '车窗色', '喇叭', '轮毂', '涂装'
] as const);

export type 性能增量 = Partial<Record<性能键, number>>;

export type 部件等级 = Readonly<{ 价格: number; 增量: 性能增量 }>;

export type 部件定义 = Readonly<{
  类别: 部件类别;
  名称键: string;
  最高等级: number;
  车种: readonly 车种[];
  等级: readonly 部件等级[];
}>;

export const 性能上限: Readonly<Record<性能键, number>> = Object.freeze({
  加速度: 0.5,
  极速: 0.3,
  抓地: 0.25,
  制动: 0.4,
  耐久: 0.5,
  噪音: 0.5
});

export const 退款比例 = 0.5;

const 全车种: readonly 车种[] = Object.freeze(['轿车', '跑车', '卡车', '巴士', '摩托', '快艇', '直升机'] as const);

export const 部件目录: Readonly<Record<部件类别, 部件定义>> = Object.freeze({
  引擎: Object.freeze({
    类别: '引擎' as const, 名称键: '改装.部件.引擎', 最高等级: 5, 车种: 全车种,
    等级: Object.freeze([
      Object.freeze({ 价格: 900, 增量: Object.freeze({ 加速度: 0.05 }) }),
      Object.freeze({ 价格: 1800, 增量: Object.freeze({ 加速度: 0.05, 极速: 0.005 }) }),
      Object.freeze({ 价格: 3600, 增量: Object.freeze({ 加速度: 0.05, 极速: 0.005 }) }),
      Object.freeze({ 价格: 7200, 增量: Object.freeze({ 加速度: 0.05, 极速: 0.005 }) }),
      Object.freeze({ 价格: 14400, 增量: Object.freeze({ 加速度: 0.05, 极速: 0.005 }) })
    ])
  }),
  变速箱: Object.freeze({
    类别: '变速箱' as const, 名称键: '改装.部件.变速箱', 最高等级: 4, 车种: 全车种,
    等级: Object.freeze([
      Object.freeze({ 价格: 700, 增量: Object.freeze({ 极速: 0.03 }) }),
      Object.freeze({ 价格: 1500, 增量: Object.freeze({ 极速: 0.03, 加速度: 0.01 }) }),
      Object.freeze({ 价格: 3200, 增量: Object.freeze({ 极速: 0.03, 加速度: 0.01 }) }),
      Object.freeze({ 价格: 6800, 增量: Object.freeze({ 极速: 0.03, 加速度: 0.01 }) })
    ])
  }),
  悬挂: Object.freeze({
    类别: '悬挂' as const, 名称键: '改装.部件.悬挂', 最高等级: 4, 车种: 全车种,
    等级: Object.freeze([
      Object.freeze({ 价格: 600, 增量: Object.freeze({ 抓地: 0.035 }) }),
      Object.freeze({ 价格: 1200, 增量: Object.freeze({ 抓地: 0.035, 制动: 0.02 }) }),
      Object.freeze({ 价格: 2600, 增量: Object.freeze({ 抓地: 0.035, 制动: 0.02 }) }),
      Object.freeze({ 价格: 5400, 增量: Object.freeze({ 抓地: 0.035, 制动: 0.02 }) })
    ])
  }),
  轮胎: Object.freeze({
    类别: '轮胎' as const, 名称键: '改装.部件.轮胎', 最高等级: 5, 车种: 全车种,
    等级: Object.freeze([
      Object.freeze({ 价格: 400, 增量: Object.freeze({ 抓地: 0.03 }) }),
      Object.freeze({ 价格: 800, 增量: Object.freeze({ 抓地: 0.03, 制动: 0.015 }) }),
      Object.freeze({ 价格: 1600, 增量: Object.freeze({ 抓地: 0.03, 制动: 0.015 }) }),
      Object.freeze({ 价格: 3200, 增量: Object.freeze({ 抓地: 0.03, 制动: 0.015 }) }),
      Object.freeze({ 价格: 6400, 增量: Object.freeze({ 抓地: 0.03, 制动: 0.015 }) })
    ])
  }),
  刹车: Object.freeze({
    类别: '刹车' as const, 名称键: '改装.部件.刹车', 最高等级: 3, 车种: 全车种,
    等级: Object.freeze([
      Object.freeze({ 价格: 500, 增量: Object.freeze({ 制动: 0.06 }) }),
      Object.freeze({ 价格: 1000, 增量: Object.freeze({ 制动: 0.06 }) }),
      Object.freeze({ 价格: 2200, 增量: Object.freeze({ 制动: 0.06 }) })
    ])
  }),
  涡轮: Object.freeze({
    类别: '涡轮' as const, 名称键: '改装.部件.涡轮', 最高等级: 3, 车种: Object.freeze(['轿车', '跑车', '卡车', '巴士', '直升机'] as const),
    等级: Object.freeze([
      Object.freeze({ 价格: 1500, 增量: Object.freeze({ 加速度: 0.06, 噪音: 0.04 }) }),
      Object.freeze({ 价格: 3200, 增量: Object.freeze({ 加速度: 0.06, 极速: 0.03, 噪音: 0.04 }) }),
      Object.freeze({ 价格: 6800, 增量: Object.freeze({ 加速度: 0.06, 极速: 0.03, 噪音: 0.04 }) })
    ])
  }),
  装甲: Object.freeze({
    类别: '装甲' as const, 名称键: '改装.部件.装甲', 最高等级: 4, 车种: Object.freeze(['轿车', '跑车', '卡车', '巴士', '快艇', '直升机'] as const),
    等级: Object.freeze([
      Object.freeze({ 价格: 1200, 增量: Object.freeze({ 耐久: 0.12 }) }),
      Object.freeze({ 价格: 2600, 增量: Object.freeze({ 耐久: 0.12 }) }),
      Object.freeze({ 价格: 5400, 增量: Object.freeze({ 耐久: 0.12 }) }),
      Object.freeze({ 价格: 11000, 增量: Object.freeze({ 耐久: 0.12 }) })
    ])
  }),
  车窗色: Object.freeze({
    类别: '车窗色' as const, 名称键: '改装.部件.车窗色', 最高等级: 3, 车种: 全车种,
    等级: Object.freeze([
      Object.freeze({ 价格: 300, 增量: Object.freeze({}) }),
      Object.freeze({ 价格: 600, 增量: Object.freeze({}) }),
      Object.freeze({ 价格: 900, 增量: Object.freeze({}) })
    ])
  }),
  喇叭: Object.freeze({
    类别: '喇叭' as const, 名称键: '改装.部件.喇叭', 最高等级: 3, 车种: Object.freeze(['轿车', '跑车', '卡车', '巴士', '摩托', '快艇'] as const),
    等级: Object.freeze([
      Object.freeze({ 价格: 200, 增量: Object.freeze({ 噪音: 0.04 }) }),
      Object.freeze({ 价格: 400, 增量: Object.freeze({ 噪音: 0.04 }) }),
      Object.freeze({ 价格: 800, 增量: Object.freeze({ 噪音: 0.04 }) })
    ])
  }),
  轮毂: Object.freeze({
    类别: '轮毂' as const, 名称键: '改装.部件.轮毂', 最高等级: 3, 车种: Object.freeze(['轿车', '跑车', '卡车', '巴士', '摩托'] as const),
    等级: Object.freeze([
      Object.freeze({ 价格: 500, 增量: Object.freeze({ 抓地: 0.005 }) }),
      Object.freeze({ 价格: 1000, 增量: Object.freeze({ 抓地: 0.005 }) }),
      Object.freeze({ 价格: 2000, 增量: Object.freeze({ 抓地: 0.005 }) })
    ])
  }),
  涂装: Object.freeze({
    类别: '涂装' as const, 名称键: '改装.部件.涂装', 最高等级: 5, 车种: 全车种,
    等级: Object.freeze([
      Object.freeze({ 价格: 800, 增量: Object.freeze({}) }),
      Object.freeze({ 价格: 1600, 增量: Object.freeze({}) }),
      Object.freeze({ 价格: 2400, 增量: Object.freeze({}) }),
      Object.freeze({ 价格: 4000, 增量: Object.freeze({}) }),
      Object.freeze({ 价格: 8000, 增量: Object.freeze({}) })
    ])
  })
});

export type 改装等级 = Record<string, number>;

export type 改装拒绝码 =
  | 'MOD_UNKNOWN_PART'
  | 'MOD_INCOMPATIBLE'
  | 'MOD_MAX_LEVEL'
  | 'MOD_NOT_ENOUGH_CASH'
  | 'MOD_NOTHING_TO_REMOVE'
  | 'MOD_NOT_OWNER';

export const 保险参数 = Object.freeze({
  基础费率: 0.04,
  免赔比例: 0.1,
  赔付上限比例: 0.8,
  等级费率: Object.freeze({ 基础: 0.8, 标准: 1, 全面: 1.3 }),
  修车费率: 0.6
});

export type 保险档位 = keyof typeof 保险参数.等级费率;

export function 是部件类别(value: unknown): value is 部件类别 {
  return typeof value === 'string' && Object.hasOwn(部件目录, value);
}

export function 兼容车种(类别: 部件类别, 车种: 车种): boolean {
  return 部件目录[类别].车种.includes(车种);
}

export function 当前等级(改装: Readonly<Record<string, unknown>>, 类别: 部件类别): number {
  const 值 = Math.floor(Number(改装[类别]));
  if (!Number.isFinite(值) || 值 <= 0) return 0;
  return Math.min(值, 部件目录[类别].最高等级);
}

export function 规范化改装(原始: unknown): 改装等级 {
  const 源 = 原始 && typeof 原始 === 'object' ? 原始 as Record<string, unknown> : {};
  const 结果: 改装等级 = {};
  for (const 类别 of 部件类别顺序) {
    const 等级 = 当前等级(源, 类别);
    if (等级 > 0) 结果[类别] = 等级;
  }
  return 结果;
}

export type 安装检查 = { ok: true; 目标等级: number; 价格: number } | { ok: false; 码: 改装拒绝码 };

export function 检查安装(改装: 改装等级, 类别: 部件类别, 车种: 车种, 现金: number): 安装检查 {
  if (!是部件类别(类别)) return { ok: false, 码: 'MOD_UNKNOWN_PART' };
  const 定义 = 部件目录[类别];
  if (!兼容车种(类别, 车种)) return { ok: false, 码: 'MOD_INCOMPATIBLE' };
  const 现等级 = 当前等级(改装, 类别);
  if (现等级 >= 定义.最高等级) return { ok: false, 码: 'MOD_MAX_LEVEL' };
  const 价格 = 定义.等级[现等级].价格;
  if (!Number.isSafeInteger(现金) || 现金 < 价格) return { ok: false, 码: 'MOD_NOT_ENOUGH_CASH' };
  return { ok: true, 目标等级: 现等级 + 1, 价格 };
}

export function 安装(改装: 改装等级, 类别: 部件类别, 车种: 车种, 现金: number): { ok: true; 改装: 改装等级; 花费: number } | { ok: false; 码: 改装拒绝码 } {
  const 检查 = 检查安装(改装, 类别, 车种, 现金);
  if (!检查.ok) return 检查;
  return { ok: true, 改装: { ...规范化改装(改装), [类别]: 检查.目标等级 }, 花费: 检查.价格 };
}

export function 检查拆除(改装: 改装等级, 类别: 部件类别, 车种: 车种): { ok: true; 退款: number } | { ok: false; 码: 改装拒绝码 } {
  if (!是部件类别(类别)) return { ok: false, 码: 'MOD_UNKNOWN_PART' };
  if (!兼容车种(类别, 车种)) return { ok: false, 码: 'MOD_INCOMPATIBLE' };
  const 现等级 = 当前等级(改装, 类别);
  if (现等级 <= 0) return { ok: false, 码: 'MOD_NOTHING_TO_REMOVE' };
  return { ok: true, 退款: Math.floor(部件目录[类别].等级[现等级 - 1].价格 * 退款比例) };
}

export function 拆除(改装: 改装等级, 类别: 部件类别, 车种: 车种): { ok: true; 改装: 改装等级; 退款: number } | { ok: false; 码: 改装拒绝码 } {
  const 检查 = 检查拆除(改装, 类别, 车种);
  if (!检查.ok) return 检查;
  const 副本 = 规范化改装(改装);
  const 现等级 = 当前等级(副本, 类别);
  if (现等级 <= 1) delete 副本[类别];
  else 副本[类别] = 现等级 - 1;
  return { ok: true, 改装: 副本, 退款: 检查.退款 };
}

export function 已花价格(改装: 改装等级): number {
  let 合计 = 0;
  for (const 类别 of 部件类别顺序) {
    const 等级 = 当前等级(改装, 类别);
    for (let 序 = 0; 序 < 等级; 序 += 1) 合计 += 部件目录[类别].等级[序].价格;
  }
  return 合计;
}

export function 可退价格(改装: 改装等级): number {
  let 合计 = 0;
  for (const 类别 of 部件类别顺序) {
    const 等级 = 当前等级(改装, 类别);
    for (let 序 = 0; 序 < 等级; 序 += 1) 合计 += Math.floor(部件目录[类别].等级[序].价格 * 退款比例);
  }
  return 合计;
}

export function 改装摘要(改装: 改装等级): string {
  const 列: string[] = [];
  for (const 类别 of 部件类别顺序) {
    const 等级 = 当前等级(改装, 类别);
    if (等级 > 0) 列.push(`${类别}${等级}`);
  }
  return 列.join(' ');
}

export function 性能增量(改装: 改装等级): Readonly<Record<性能键, number>> {
  const 合计: Record<性能键, number> = { 加速度: 0, 极速: 0, 抓地: 0, 制动: 0, 耐久: 0, 噪音: 0 };
  for (const 类别 of 部件类别顺序) {
    const 等级 = 当前等级(改装, 类别);
    for (let 序 = 0; 序 < 等级; 序 += 1) {
      const 增量 = 部件目录[类别].等级[序].增量;
      for (const 键 of Object.keys(增量) as 性能键[]) 合计[键] += 增量[键] ?? 0;
    }
  }
  for (const 键 of Object.keys(合计) as 性能键[]) 合计[键] = Math.min(性能上限[键], Math.max(0, 合计[键]));
  return 合计;
}

export function 极速倍率(改装: 改装等级): number {
  return 1 + 性能增量(改装).极速;
}

export function 加速度倍率(改装: 改装等级): number {
  return 1 + 性能增量(改装).加速度;
}

export function 耐久倍率(改装: 改装等级): number {
  return 1 + 性能增量(改装).耐久;
}

export function 噪音倍率(改装: 改装等级): number {
  return 1 + 性能增量(改装).噪音;
}

export function 制动距离(基础距离: number, 改装: 改装等级): number {
  const 基础 = Number.isFinite(基础距离) ? Math.max(0, 基础距离) : 0;
  return Math.max(0, 基础 * (1 - 性能增量(改装).制动));
}

export function 手感参数(型号: 抓地型号, 改装: 改装等级): 抓地参数 {
  const 基 = 抓地参数表[型号] ?? 抓地默认;
  const 增 = 性能增量(改装);
  return 夹取抓地参数({
    型号,
    横向加速度上限: 基.横向加速度上限 * (1 + 增.抓地),
    推头掉速: 基.推头掉速 * (1 - 增.抓地 * 0.6),
    滑移系数: 基.滑移系数 * (1 - 增.抓地 * 0.4),
    操控横滚上限: 基.操控横滚上限 * (1 + 增.抓地 * 0.5),
    撞击横滚系数: 基.撞击横滚系数,
    落地横滚系数: 基.落地横滚系数,
    撞击翻覆速度: 基.撞击翻覆速度 * 耐久倍率(改装),
    落地翻覆速度: 基.落地翻覆速度,
    冲击窗口秒: 基.冲击窗口秒
  });
}

export function 修车费(损坏度: number, 规格: 载具规格): number {
  const 度 = Number.isFinite(损坏度) ? Math.max(0, Math.min(1, 损坏度)) : 0;
  return Math.round(限价(规格.车价 * 保险参数.修车费率 * 度));
}

function 限价(值: number): number {
  return Math.max(0, Math.min(1000000000, 值));
}

export function 保险费(规格: 载具规格, 档位: 保险档位 = '标准'): number {
  const 系数 = 保险参数.等级费率[档位] ?? 保险参数.等级费率.标准;
  return Math.round(规格.车价 * 保险参数.基础费率 * 系数);
}

export function 保险免赔(规格: 载具规格): number {
  return Math.round(规格.车价 * 保险参数.免赔比例);
}

export function 保险赔付(规格: 载具规格, 损坏度: number, 已投保: boolean): number {
  if (!已投保) return 0;
  const 上限 = Math.round(规格.车价 * 保险参数.赔付上限比例);
  const 应修 = 修车费(损坏度, 规格);
  return Math.max(0, Math.min(上限, 应修 - 保险免赔(规格)));
}

export function 判车种规格(车种: 车种): 载具规格 {
  return 载具规格表[车种];
}

export const 抓地型号阶梯: readonly 抓地型号[] = Object.freeze(['巴士', '卡车', '出租车', '轿车', '跑车'] as const);

export function 提升抓地型号(型号: 抓地型号, 改装: 改装等级): 抓地型号 {
  const 增 = 性能增量(改装).抓地;
  const 阶梯 = 抓地型号阶梯.indexOf(型号);
  if (阶梯 < 0) return 型号;
  const 提升 = 增 >= 0.15 ? 2 : 增 >= 0.06 ? 1 : 0;
  return 抓地型号阶梯[Math.min(抓地型号阶梯.length - 1, 阶梯 + 提升)];
}
