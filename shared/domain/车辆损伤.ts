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

export const 载具部件表: readonly 载具部件[] = Object.freeze(['车身', '轮胎', '发动机', '玻璃']);

export type 载具部件 = '车身' | '轮胎' | '发动机' | '玻璃';

export type 部件损伤 = Record<载具部件, number>;

export const 部件阈值 = Object.freeze({
  玻璃: 16,
  车身: 34,
  轮胎: 46,
  发动机: 66,
  报废: 70
});

export function 空部件损伤(): 部件损伤 {
  return { 车身: 0, 轮胎: 0, 发动机: 0, 玻璃: 0 };
}

export function 是载具部件(值: unknown): 值 is 载具部件 {
  return typeof 值 === 'string' && (载具部件表 as readonly string[]).includes(值);
}

function 百分(值: number): number {
  if (!Number.isFinite(值)) return 0;
  return Math.max(0, Math.min(100, Math.round(值 * 10) / 10));
}

export function 百分区(损伤: 部位损伤): 部位损伤 {
  const 结果 = 空损伤();
  for (const 区域 of 车损区域表) 结果[区域] = 百分(夹取(损伤?.[区域] ?? 0) * 100);
  return 结果;
}

export function 由百分区推导部件(区: 部位损伤): 部件损伤 {
  if (!区 || typeof 区 !== 'object') return 空部件损伤();
  const 前 = 百分(区.前 ?? 0);
  const 后 = 百分(区.后 ?? 0);
  const 左 = 百分(区.左 ?? 0);
  const 右 = 百分(区.右 ?? 0);
  const 顶 = 百分(区.顶 ?? 0);
  return {
    车身: 百分((前 + 后 + 左 + 右 + 顶) / 车损区域表.length),
    轮胎: 百分(左 + 右),
    发动机: 百分(Math.max(前, 顶)),
    玻璃: 百分(Math.max(前, 左, 右, 顶))
  };
}

export function 由区域推导部件(损伤: 部位损伤): 部件损伤 {
  return 由百分区推导部件(百分区(损伤));
}

export function 规范化部件损伤(原始: unknown): 部件损伤 {
  const 源 = 原始 && typeof 原始 === 'object' ? 原始 as Record<string, unknown> : {};
  const 区 = 空损伤();
  let 有区 = false;
  let 有部件 = false;
  let 最大 = 0;
  for (const 区域 of 车损区域表) {
    const 数 = Number(源[区域]);
    if (!Number.isFinite(数) || 数 <= 0) continue;
    区[区域] = 数;
    有区 = true;
    最大 = Math.max(最大, 数);
  }
  const 部件 = 空部件损伤();
  for (const 名 of 载具部件表) {
    const 数 = Number(源[名]);
    if (!Number.isFinite(数) || 数 <= 0) continue;
    部件[名] = 数;
    有部件 = true;
    最大 = Math.max(最大, 数);
  }
  if (!有区 && !有部件) return 空部件损伤();
  const 比例制 = 最大 <= 1;
  const 倍率 = 比例制 ? 100 : 1;
  if (有区) return 由百分区推导部件({ 前: 区.前 * 倍率, 后: 区.后 * 倍率, 左: 区.左 * 倍率, 右: 区.右 * 倍率, 顶: 区.顶 * 倍率 });
  for (const 名 of 载具部件表) 部件[名] = 百分(部件[名] * 倍率);
  return 部件;
}

export function 部件损伤等级(值: number): 损伤等级 {
  const 数 = 百分(值);
  if (数 <= 0) return '完好';
  if (数 < 部件阈值.车身) return '轻损';
  if (数 < 部件阈值.报废) return '重损';
  return '报废';
}

export function 部件汇总(部件: 部件损伤): number {
  return 百分(载具部件表.reduce((和, 名) => 和 + 百分(部件?.[名] ?? 0), 0) / 载具部件表.length);
}

export type 部件操控 = {
  速度上限比例: number;
  加速度比例: number;
  抓地比例: number;
  制动比例: number;
  偏航: number;
  转向比例: number;
};

export function 部件操控修正(部件: 部件损伤, 区: 部位损伤 = 空损伤()): 部件操控 {
  const 车身 = 百分(部件?.车身 ?? 0);
  const 轮胎 = 百分(部件?.轮胎 ?? 0);
  const 发动机 = 百分(部件?.发动机 ?? 0);
  const 左 = 百分(区?.左 ?? 0);
  const 右 = 百分(区?.右 ?? 0);
  const 爆胎 = 轮胎 >= 部件阈值.轮胎;
  const 偏航 = 爆胎 ? (左 >= 右 ? -1 : 1) * (0.18 + Math.min(0.22, 轮胎 / 420)) : 0;
  const 发动机比例 = 发动机 >= 部件阈值.发动机 ? 0.55 : 发动机 >= 30 ? 0.85 : 1 - 发动机 / 400;
  const 车体比例 = 1 - Math.min(0.18, 车身 / 100 * 0.18);
  const 加速比例 = 发动机 >= 部件阈值.发动机 ? 0.6 : 发动机 >= 30 ? 0.88 : 1;
  const 抓地比例 = Math.max(0.42, 1 - 轮胎 / 100 * 0.62);
  const 制动比例 = Math.max(0.6, 1 - 车身 / 100 * 0.22 - (爆胎 ? 0.12 : 0));
  const 速度上限比例 = Math.max(0.35, 发动机比例 * 车体比例);
  return {
    速度上限比例: Math.round(速度上限比例 * 1000) / 1000,
    加速度比例: Math.round(加速比例 * 1000) / 1000,
    抓地比例: Math.round(抓地比例 * 1000) / 1000,
    制动比例: Math.round(制动比例 * 1000) / 1000,
    偏航: Math.round(偏航 * 1000) / 1000,
    转向比例: Math.round((1 - Math.min(0.3, 轮胎 / 100 * 0.3)) * 1000) / 1000
  };
}

export type 部件音效 = { 发动机闷度: number; 风噪: number; 胎噪: number; 玻璃碎: boolean; 爆胎: boolean };

export function 部件音效档(部件: 部件损伤): 部件音效 {
  const 发动机 = 百分(部件?.发动机 ?? 0);
  const 玻璃 = 百分(部件?.玻璃 ?? 0);
  const 轮胎 = 百分(部件?.轮胎 ?? 0);
  return {
    发动机闷度: Math.round(Math.min(1, 发动机 / 100) * 1000) / 1000,
    风噪: Math.round(Math.min(1, 玻璃 / 100) * 1000) / 1000,
    胎噪: Math.round(Math.min(1, 轮胎 / 100) * 1000) / 1000,
    玻璃碎: 玻璃 >= 部件阈值.玻璃,
    爆胎: 轮胎 >= 部件阈值.轮胎
  };
}
