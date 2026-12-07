import type { 画质档位 } from './画质档.js';

export type 植被区域 = '海滨' | '公园' | '住宅' | '商业' | '码头' | '郊区';

export const 植被区域序: readonly 植被区域[] = Object.freeze(['海滨', '公园', '住宅', '商业', '码头', '郊区'] as const);

export type 植被品种名 = '椰枣棕榈' | '王棕' | '榕树' | '木兰' | '木棉' | '松' | '垂柳' | '灌木丛' | '藤蔓' | '花坛';

export const 植被品种序: readonly 植被品种名[] = Object.freeze([
  '椰枣棕榈',
  '王棕',
  '榕树',
  '木兰',
  '木棉',
  '松',
  '垂柳',
  '灌木丛',
  '藤蔓',
  '花坛'
] as const);

export type 叶片形状 = '羽状' | '掌状' | '阔叶' | '椭圆' | '针叶' | '垂枝' | '细碎' | '藤叶' | '花簇';

export interface 树干规则 {
  半径米: number;
  弯曲率: number;
  分叉层: number;
  分叉角: readonly [number, number];
  主干高度比: number;
}

export interface 枝叶规则 {
  密度: number;
  叶簇尺寸米: number;
  下垂: number;
  树冠半径比: number;
}

export interface 风摆规则 {
  系数: number;
  频率: number;
}

export interface 地景规则 {
  树坑: boolean;
  阴影斑: boolean;
  落叶堆: number;
  湿树皮: boolean;
  椰子数: number;
  可倒伏: boolean;
}

export interface 植被品种 {
  名: 植被品种名;
  图集格: number;
  叶片: 叶片形状;
  高度米: readonly [number, number];
  区域权重: Readonly<Record<植被区域, number>>;
  树干: 树干规则;
  枝叶: 枝叶规则;
  风摆: 风摆规则;
  地景: 地景规则;
  季相: readonly [number, number, number];
  阴影密度: number;
}

const 全零 = Object.freeze({ 海滨: 0, 公园: 0, 住宅: 0, 商业: 0, 码头: 0, 郊区: 0 });

function 权重(海滨: number, 公园: number, 住宅: number, 商业: number, 码头: number, 郊区: number): Readonly<Record<植被区域, number>> {
  return Object.freeze({ ...全零, 海滨, 公园, 住宅, 商业, 码头, 郊区 });
}

function 品种(源: Omit<植被品种, '区域权重'> & { 区域权重: Readonly<Record<植被区域, number>> }): 植被品种 {
  return Object.freeze({
    ...源,
    区域权重: 源.区域权重
  });
}

export const 植被品种表: Readonly<Record<植被品种名, 植被品种>> = Object.freeze({
  椰枣棕榈: 品种({
    名: '椰枣棕榈',
    图集格: 0,
    叶片: '羽状',
    高度米: Object.freeze([8, 12.5] as const),
    区域权重: 权重(1, 0.22, 0.26, 0.16, 0.6, 0),
    树干: Object.freeze({ 半径米: 0.29, 弯曲率: 0.16, 分叉层: 0, 分叉角: Object.freeze([0, 0] as const), 主干高度比: 1 }),
    枝叶: Object.freeze({ 密度: 0.55, 叶簇尺寸米: 3.1, 下垂: 0.05, 树冠半径比: 0.52 }),
    风摆: Object.freeze({ 系数: 1.6, 频率: 0.82 }),
    地景: Object.freeze({ 树坑: true, 阴影斑: true, 落叶堆: 1, 湿树皮: true, 椰子数: 6, 可倒伏: true }),
    季相: Object.freeze([0x8a9a4a, 0x7f9040, 0x6d7d38] as const),
    阴影密度: 0.45
  }),
  王棕: 品种({
    名: '王棕',
    图集格: 0,
    叶片: '羽状',
    高度米: Object.freeze([13, 20]),
    区域权重: 权重(0.85, 0.5, 0.35, 0.3, 0.4, 0),
    树干: Object.freeze({ 半径米: 0.24, 弯曲率: 0.05, 分叉层: 0, 分叉角: Object.freeze([0, 0] as const), 主干高度比: 1 }),
    枝叶: Object.freeze({ 密度: 0.5, 叶簇尺寸米: 3.6, 下垂: 0.03, 树冠半径比: 0.42 }),
    风摆: Object.freeze({ 系数: 1.75, 频率: 0.76 }),
    地景: Object.freeze({ 树坑: true, 阴影斑: true, 落叶堆: 1, 湿树皮: false, 椰子数: 2, 可倒伏: false }),
    季相: Object.freeze([0x7f9048, 0x74863f, 0x637437]),
    阴影密度: 0.38
  }),
  榕树: 品种({
    名: '榕树',
    图集格: 1,
    叶片: '阔叶',
    高度米: Object.freeze([8.5, 15]),
    区域权重: 权重(0.42, 1, 0.82, 0.52, 0.3, 0.45),
    树干: Object.freeze({ 半径米: 0.52, 弯曲率: 0.09, 分叉层: 3, 分叉角: Object.freeze([0.6, 1.05] as const), 主干高度比: 0.34 }),
    枝叶: Object.freeze({ 密度: 0.95, 叶簇尺寸米: 3.4, 下垂: 0.1, 树冠半径比: 1.15 }),
    风摆: Object.freeze({ 系数: 0.6, 频率: 0.5 }),
    地景: Object.freeze({ 树坑: true, 阴影斑: true, 落叶堆: 3, 湿树皮: true, 椰子数: 0, 可倒伏: false }),
    季相: Object.freeze([0x3f5f28, 0x4a6b2c, 0x345022]),
    阴影密度: 0.95
  }),
  木兰: 品种({
    名: '木兰',
    图集格: 2,
    叶片: '椭圆',
    高度米: Object.freeze([5.5, 9]),
    区域权重: 权重(0.2, 0.85, 1, 0.6, 0.14, 0.3),
    树干: Object.freeze({ 半径米: 0.24, 弯曲率: 0.07, 分叉层: 2, 分叉角: Object.freeze([0.5, 0.9] as const), 主干高度比: 0.4 }),
    枝叶: Object.freeze({ 密度: 0.8, 叶簇尺寸米: 2.2, 下垂: 0.02, 树冠半径比: 0.85 }),
    风摆: Object.freeze({ 系数: 0.75, 频率: 0.62 }),
    地景: Object.freeze({ 树坑: true, 阴影斑: true, 落叶堆: 2, 湿树皮: false, 椰子数: 0, 可倒伏: false }),
    季相: Object.freeze([0x557a34, 0x62853c, 0x476a2c]),
    阴影密度: 0.6
  }),
  木棉: 品种({
    名: '木棉',
    图集格: 1,
    叶片: '掌状',
    高度米: Object.freeze([12, 18]),
    区域权重: 权重(0.5, 0.7, 0.55, 0.65, 0.2, 0.5),
    树干: Object.freeze({ 半径米: 0.45, 弯曲率: 0.06, 分叉层: 2, 分叉角: Object.freeze([0.55, 0.95] as const), 主干高度比: 0.5 }),
    枝叶: Object.freeze({ 密度: 0.7, 叶簇尺寸米: 2.7, 下垂: 0.04, 树冠半径比: 0.75 }),
    风摆: Object.freeze({ 系数: 0.7, 频率: 0.55 }),
    地景: Object.freeze({ 树坑: true, 阴影斑: true, 落叶堆: 3, 湿树皮: false, 椰子数: 0, 可倒伏: false }),
    季相: Object.freeze([0x646f2f, 0x717b36, 0x555f28]),
    阴影密度: 0.7
  }),
  松: 品种({
    名: '松',
    图集格: 3,
    叶片: '针叶',
    高度米: Object.freeze([7, 14.5]),
    区域权重: 权重(0, 0.75, 0.3, 0, 0, 0.9),
    树干: Object.freeze({ 半径米: 0.26, 弯曲率: 0.05, 分叉层: 3, 分叉角: Object.freeze([0.7, 1.15] as const), 主干高度比: 0.7 }),
    枝叶: Object.freeze({ 密度: 0.65, 叶簇尺寸米: 1.9, 下垂: 0.0, 树冠半径比: 0.6 }),
    风摆: Object.freeze({ 系数: 0.55, 频率: 0.48 }),
    地景: Object.freeze({ 树坑: false, 阴影斑: true, 落叶堆: 2, 湿树皮: true, 椰子数: 0, 可倒伏: false }),
    季相: Object.freeze([0x2f4d2b, 0x395a33, 0x264123]),
    阴影密度: 0.75
  }),
  垂柳: 品种({
    名: '垂柳',
    图集格: 3,
    叶片: '垂枝',
    高度米: Object.freeze([7.5, 12]),
    区域权重: 权重(0.35, 0.95, 0.45, 0, 0.45, 0.4),
    树干: Object.freeze({ 半径米: 0.33, 弯曲率: 0.12, 分叉层: 2, 分叉角: Object.freeze([0.45, 0.8] as const), 主干高度比: 0.45 }),
    枝叶: Object.freeze({ 密度: 0.85, 叶簇尺寸米: 2.4, 下垂: 0.55, 树冠半径比: 0.9 }),
    风摆: Object.freeze({ 系数: 1.1, 频率: 0.66 }),
    地景: Object.freeze({ 树坑: true, 阴影斑: true, 落叶堆: 4, 湿树皮: true, 椰子数: 0, 可倒伏: false }),
    季相: Object.freeze([0x6b8a35, 0x76943c, 0x5c7c2e]),
    阴影密度: 0.55
  }),
  灌木丛: 品种({
    名: '灌木丛',
    图集格: 2,
    叶片: '细碎',
    高度米: Object.freeze([0.8, 1.9]),
    区域权重: 权重(0.6, 0.95, 0.8, 0.5, 0.35, 0.75),
    树干: Object.freeze({ 半径米: 0.06, 弯曲率: 0.22, 分叉层: 1, 分叉角: Object.freeze([0.4, 0.9] as const), 主干高度比: 0.15 }),
    枝叶: Object.freeze({ 密度: 1, 叶簇尺寸米: 0.9, 下垂: 0.02, 树冠半径比: 0.7 }),
    风摆: Object.freeze({ 系数: 0.9, 频率: 1.1 }),
    地景: Object.freeze({ 树坑: false, 阴影斑: true, 落叶堆: 1, 湿树皮: false, 椰子数: 0, 可倒伏: false }),
    季相: Object.freeze([0x41652c, 0x4d7032, 0x375825]),
    阴影密度: 0.4
  }),
  藤蔓: 品种({
    名: '藤蔓',
    图集格: 3,
    叶片: '藤叶',
    高度米: Object.freeze([1.4, 3.4]),
    区域权重: 权重(0.5, 0.6, 0.55, 0.35, 0.6, 0.5),
    树干: Object.freeze({ 半径米: 0.05, 弯曲率: 0.3, 分叉层: 1, 分叉角: Object.freeze([0.5, 1.1] as const), 主干高度比: 0.2 }),
    枝叶: Object.freeze({ 密度: 0.9, 叶簇尺寸米: 0.7, 下垂: 0.18, 树冠半径比: 0.4 }),
    风摆: Object.freeze({ 系数: 1.25, 频率: 1.0 }),
    地景: Object.freeze({ 树坑: false, 阴影斑: false, 落叶堆: 1, 湿树皮: true, 椰子数: 0, 可倒伏: false }),
    季相: Object.freeze([0x3c6a2c, 0x477535, 0x315a25]),
    阴影密度: 0.25
  }),
  花坛: 品种({
    名: '花坛',
    图集格: 2,
    叶片: '花簇',
    高度米: Object.freeze([0.3, 0.7]),
    区域权重: 权重(0.55, 0.9, 0.75, 0.85, 0.25, 0.35),
    树干: Object.freeze({ 半径米: 0.04, 弯曲率: 0.1, 分叉层: 0, 分叉角: Object.freeze([0, 0] as const), 主干高度比: 0.1 }),
    枝叶: Object.freeze({ 密度: 1, 叶簇尺寸米: 0.55, 下垂: 0, 树冠半径比: 0.9 }),
    风摆: Object.freeze({ 系数: 0.45, 频率: 1.4 }),
    地景: Object.freeze({ 树坑: false, 阴影斑: false, 落叶堆: 0, 湿树皮: false, 椰子数: 0, 可倒伏: false }),
    季相: Object.freeze([0x7a7f36, 0x8a8d3f, 0x6a6f2f]),
    阴影密度: 0.15
  })
});

export const 个体维度数 = 6;
export const 高度下限比 = 0.82;
export const 倾角上限弧度 = 0.085;
export const 弯曲下限 = 0.1;
export const 树冠半径下限比 = 0.72;
export const 树冠半径上限比 = 1.28;
export const 稀疏度下限 = 0.12;
export const 稀疏度上限 = 0.88;

export const 相位黄金比 = 0.6180339887498949;
export const 相位白银比 = 0.4142135623730951;
export const 相位最小错开 = 0.22;
export const 相位参考间距米 = 0.9;

export const 参考风速米每秒 = 6;
export const 风速下限米每秒 = 0.5;
export const 风速上限米每秒 = 14;
export const 海滨风摆加成 = 1.42;
export const 风摆增益下限 = 0.2;
export const 风摆增益上限 = 2.4;

export const 季相亮度 = Object.freeze([0.94, 1, 0.82] as const);
export const 夜间叶色压暗 = 0.55;
export const 雨天叶色增益 = 1.12;
export const 光照系数下限 = 0.35;
export const 光照系数上限 = 1.15;

export const 植被散列基数 = 0x9e3779b9;

export function 取植被品种(名: unknown): 植被品种 | null {
  if (typeof 名 !== 'string') return null;
  if (!Object.hasOwn(植被品种表, 名)) return null;
  return 植被品种表[名 as 植被品种名];
}

export function 植被散列(种子: number, 维: number, 槽 = 0): number {
  let h = Math.imul((种子 | 0) ^ Math.imul((维 | 0) + 1, 0x27d4eb2d), 0x85ebca6b);
  h ^= Math.imul((槽 | 0) + 0x165667b1, 0xc2b2ae35);
  h ^= h >>> 15;
  h = Math.imul(h, 0x2545f491);
  h ^= h >>> 13;
  return (h >>> 0) / 4294967296;
}

export function 位置种子(x: number, z: number): number {
  const 整X = Math.round((Number.isFinite(x) ? x : 0) * 1000);
  const 整Z = Math.round((Number.isFinite(z) ? z : 0) * 1000);
  let h = Math.imul(整X, 0x27d4eb2d) ^ Math.imul(整Z, 0x165667b1) ^ 植被散列基数;
  h ^= h >>> 16;
  h = Math.imul(h, 0x7feb352d);
  h ^= h >>> 15;
  return h >>> 0;
}

export function 风摆相位(x: number, z: number): number {
  const 横 = (Number.isFinite(x) ? x : 0) * 相位黄金比;
  const 纵 = (Number.isFinite(z) ? z : 0) * 相位白银比;
  const 值 = 横 + 纵;
  return 值 - Math.floor(值);
}

export function 相位间隔(甲: number, 乙: number): number {
  const 差 = Math.abs(甲 - 乙) % 1;
  return Math.min(差, 1 - 差);
}

export function 增益输入(风速米每秒: number): number {
  const 风 = Number.isFinite(风速米每秒) ? 风速米每秒 : 参考风速米每秒;
  return Math.min(风速上限米每秒, Math.max(风速下限米每秒, 风)) / 参考风速米每秒;
}

export function 取风摆增益(品种名: 植被品种名, 风速米每秒: number, 区域: 植被区域 = '郊区'): number {
  const 品种 = 取植被品种(品种名);
  if (!品种) return 风摆增益下限;
  const 加成 = 区域 === '海滨' ? 海滨风摆加成 : 1;
  const 值 = 品种.风摆.系数 * 增益输入(风速米每秒) * 加成;
  return Math.min(风摆增益上限, Math.max(风摆增益下限, 值));
}

export interface 个体形态 {
  品种: 植被品种名;
  高度米: number;
  倾角弧度: number;
  弯曲: number;
  树冠半径比: number;
  树冠朝向: number;
  稀疏度: number;
  风摆相位: number;
}

export function 取个体形态(品种名: 植被品种名, 种子: number, x = 0, z = 0): 个体形态 {
  const 品种 = 取植被品种(品种名) ?? 植被品种表.榕树;
  const [矮, 高] = 品种.高度米;
  const 高度比 = 高度下限比 + (1 - 高度下限比) * 植被散列(种子, 0);
  return Object.freeze({
    品种: 品种.名,
    高度米: 矮 + (高 - 矮) * 高度比,
    倾角弧度: (植被散列(种子, 1) - 0.5) * 2 * 倾角上限弧度,
    弯曲: 弯曲下限 + (1 - 弯曲下限) * 植被散列(种子, 2),
    树冠半径比: 树冠半径下限比 + (树冠半径上限比 - 树冠半径下限比) * 植被散列(种子, 3),
    树冠朝向: 植被散列(种子, 4) * Math.PI * 2,
    稀疏度: 稀疏度下限 + (稀疏度上限 - 稀疏度下限) * 植被散列(种子, 5),
    风摆相位: 风摆相位(x, z)
  });
}

export function 区域权重和(区域: 植被区域): number {
  let 和 = 0;
  for (const 名 of 植被品种序) 和 += Math.max(0, 植被品种表[名].区域权重[区域] ?? 0);
  return 和;
}

export function 品种区域权重(品种名: 植被品种名, 区域: 植被区域): number {
  const 品种 = 取植被品种(品种名);
  if (!品种) return 0;
  return Math.max(0, 品种.区域权重[区域] ?? 0);
}

export function 品种适用(品种名: 植被品种名, 区域: 植被区域): boolean {
  return 品种区域权重(品种名, 区域) > 0;
}

export function 选品种(区域: 植被区域, 掷点: number): 植被品种名 {
  const 总 = 区域权重和(区域);
  if (!(总 > 0)) return 植被品种序[0];
  let 落点 = Math.min(0.999999, Math.max(0, Number(掷点) || 0)) * 总;
  for (const 名 of 植被品种序) {
    落点 -= 品种区域权重(名, 区域);
    if (落点 < 0) return 名;
  }
  return 植被品种序[植被品种序.length - 1];
}

export function 季相序号(季: number): 0 | 1 | 2 {
  const 值 = Number.isFinite(季) ? Math.floor(季) : 1;
  if (值 <= 0) return 0;
  if (值 >= 2) return 2;
  return 值 as 0 | 1 | 2;
}

export function 取叶片色(品种名: 植被品种名, 季: number, 光照 = 1): [number, number, number] {
  const 品种 = 取植被品种(品种名) ?? 植被品种表.榕树;
  const 序 = 季相序号(季);
  const 亮 = Math.min(光照系数上限, Math.max(光照系数下限, Number.isFinite(光照) ? 光照 : 1));
  const 十六 = 品种.季相[序];
  const 红 = ((十六 >> 16) & 255) / 255;
  const 绿 = ((十六 >> 8) & 255) / 255;
  const 蓝 = (十六 & 255) / 255;
  const 系数 = 季相亮度[序] * 亮;
  return [红 * 系数, 绿 * 系数, 蓝 * 系数];
}

export function 取阴影强度(品种名: 植被品种名, 光照 = 1, 季 = 1): number {
  const 品种 = 取植被品种(品种名);
  if (!品种) return 0;
  const 亮 = Math.min(光照系数上限, Math.max(光照系数下限, Number.isFinite(光照) ? 光照 : 1));
  const 季影 = 季相序号(季) === 2 ? 0.82 : 1;
  return Math.min(1, Math.max(0, 品种.阴影密度 * 亮 * 季影));
}

export interface LOD预算 {
  近景米: number;
  中景米: number;
  远景米: number;
  近景变体: number;
  中景变体: number;
  远景变体: number;
}

export const LOD预算表: Readonly<Record<画质档位, LOD预算>> = Object.freeze({
  low: Object.freeze({ 近景米: 70, 中景米: 260, 远景米: 620, 近景变体: 1, 中景变体: 1, 远景变体: 1 }),
  medium: Object.freeze({ 近景米: 105, 中景米: 420, 远景米: 1100, 近景变体: 2, 中景变体: 1, 远景变体: 1 }),
  high: Object.freeze({ 近景米: 135, 中景米: 560, 远景米: 1600, 近景变体: 2, 中景变体: 2, 远景变体: 1 })
});

export function 取LOD预算(档位: 画质档位): LOD预算 {
  return LOD预算表[档位] ?? LOD预算表.medium;
}

export interface 地景点缀 {
  树坑: boolean;
  阴影斑: boolean;
  落叶堆: number;
  湿树皮: boolean;
  椰子数: number;
  倒伏: boolean;
}

export function 取地景点缀(品种名: 植被品种名, 区域: 植被区域, 湿润 = false): 地景点缀 {
  const 品种 = 取植被品种(品种名);
  if (!品种) return Object.freeze({ 树坑: false, 阴影斑: false, 落叶堆: 0, 湿树皮: false, 椰子数: 0, 倒伏: false });
  const 规则 = 品种.地景;
  const 排水差 = 区域 === '海滨' || 区域 === '码头';
  return Object.freeze({
    树坑: 规则.树坑 && 区域 !== '公园',
    阴影斑: 规则.阴影斑,
    落叶堆: 规则.落叶堆 + (湿润 ? (排水差 ? 2 : 1) : 0),
    湿树皮: 规则.湿树皮 && 湿润,
    椰子数: 湿润 ? Math.ceil(规则.椰子数 * 1.5) : 规则.椰子数,
    倒伏: 规则.可倒伏 && (区域 === '海滨' || 区域 === '码头')
  });
}

export interface 植被预算 {
  品种数: number;
  区域覆盖: number;
  近景顶点预算: number;
  中景顶点预算: number;
  远景顶点预算: number;
}

export const 单树近景顶点 = 2600;
export const 单树中景顶点 = 700;
export const 单树远景顶点 = 300;

export function 取植被预算(档位: 画质档位): 植被预算 {
  const 预算 = 取LOD预算(档位);
  return Object.freeze({
    品种数: 植被品种序.length,
    区域覆盖: 植被区域序.length,
    近景顶点预算: 单树近景顶点 * 预算.近景变体,
    中景顶点预算: 单树中景顶点 * 预算.中景变体,
    远景顶点预算: 单树远景顶点 * 预算.远景变体
  });
}
