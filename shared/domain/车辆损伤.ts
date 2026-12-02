export const 车损区域表: readonly 车损区域[] = Object.freeze(['前', '后', '左', '右', '顶']);

export type 车损区域 = '前' | '后' | '左' | '右' | '顶';

export type 部位损伤 = Record<车损区域, number>;

export type 损伤等级 = '完好' | '轻损' | '重损' | '报废';

const 相邻区域: Readonly<Record<车损区域, readonly 车损区域[]>> = Object.freeze({
  前: ['左', '右'],
  后: ['左', '右'],
  左: ['前', '后'],
  右: ['前', '后'],
  顶: []
});

export const 传导系数 = 0.25;

export function 空损伤(): 部位损伤 {
  return { 前: 0, 后: 0, 左: 0, 右: 0, 顶: 0 };
}

export function 是车损区域(值: unknown): 值 is 车损区域 {
  return typeof 值 === 'string' && (车损区域表 as readonly string[]).includes(值);
}

function 夹取(值: number): number {
  if (!Number.isFinite(值)) return 0;
  return Math.max(0, Math.min(1, Math.round(值 * 1000) / 1000));
}

export function 应用撞击(损伤: 部位损伤, 区域: 车损区域, 强度: number): 部位损伤 {
  const 结果: 部位损伤 = { ...损伤 };
  const 值 = 夹取(强度);
  if (!是车损区域(区域) || 值 <= 0) return 结果;
  结果[区域] = 夹取((结果[区域] ?? 0) + 值);
  for (const 邻 of 相邻区域[区域]) 结果[邻] = 夹取((结果[邻] ?? 0) + 值 * 传导系数);
  return 结果;
}

export function 汇总损伤(损伤: 部位损伤): number {
  const 合计 = 车损区域表.reduce((和, 区域) => 和 + 夹取(损伤?.[区域] ?? 0), 0);
  return Math.round((合计 / 车损区域表.length) * 1000) / 1000;
}

export function 损伤等级(损伤: 部位损伤): 损伤等级 {
  const 值 = 汇总损伤(损伤);
  if (值 <= 0) return '完好';
  if (值 < 0.34) return '轻损';
  if (值 < 0.7) return '重损';
  return '报废';
}

export function 规范化损伤(原始: unknown): 部位损伤 {
  const 源 = 原始 && typeof 原始 === 'object' ? 原始 as Record<string, unknown> : {};
  const 结果 = 空损伤();
  for (const 区域 of 车损区域表) 结果[区域] = 夹取(Number(源[区域] ?? 0));
  return 结果;
}
