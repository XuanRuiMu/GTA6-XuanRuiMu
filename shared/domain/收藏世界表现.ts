import { 收藏注册表, 收藏总数, type 收藏类型, type 收藏条目, type 随机事件类型 } from './收藏领域.js';

export type 收藏外观形状 = '卡片' | '书本' | '蛋' | '石台' | '观察牌' | '火烈鸟';

export interface 收藏外观 {
  形状: 收藏外观形状;
  颜色: number;
  尺寸: readonly [number, number, number];
  悬浮米: number;
  自转速度: number;
  光环半径: number;
}

export const 收藏外观表: Readonly<Record<收藏类型, 收藏外观>> = Object.freeze({
  收藏卡: Object.freeze({ 形状: '卡片', 颜色: 0x8fd7ff, 尺寸: [0.42, 0.26, 0.03] as const, 悬浮米: 1.05, 自转速度: 1.2, 光环半径: 0.72 }),
  杂志: Object.freeze({ 形状: '卡片', 颜色: 0xffd27a, 尺寸: [0.5, 0.34, 0.04] as const, 悬浮米: 1.05, 自转速度: 1.1, 光环半径: 0.78 }),
  书籍: Object.freeze({ 形状: '书本', 颜色: 0xc9a3ff, 尺寸: [0.34, 0.42, 0.1] as const, 悬浮米: 1.0, 自转速度: 0.9, 光环半径: 0.74 }),
  漫画: Object.freeze({ 形状: '书本', 颜色: 0xff8fb1, 尺寸: [0.36, 0.46, 0.05] as const, 悬浮米: 1.0, 自转速度: 1.0, 光环半径: 0.78 }),
  彩蛋: Object.freeze({ 形状: '蛋', 颜色: 0xffe066, 尺寸: [0.34, 0.46, 0.34] as const, 悬浮米: 1.15, 自转速度: 0.7, 光环半径: 0.82 }),
  冥想点: Object.freeze({ 形状: '石台', 颜色: 0x9fe3d0, 尺寸: [1.6, 0.28, 1.6] as const, 悬浮米: 0.42, 自转速度: 0.35, 光环半径: 1.45 }),
  动物观察: Object.freeze({ 形状: '观察牌', 颜色: 0x8ad3a0, 尺寸: [0.9, 1.2, 0.14] as const, 悬浮米: 1.5, 自转速度: 0.5, 光环半径: 1.0 }),
  违禁品: Object.freeze({ 形状: '火烈鸟', 颜色: 0xff9ec4, 尺寸: [0.7, 1.25, 0.5] as const, 悬浮米: 0.18, 自转速度: 0.8, 光环半径: 1.05 })
});

export function 取收藏外观(条目: 收藏条目 | null | undefined): 收藏外观 {
  const 类型 = 条目 && typeof 条目 === 'object' ? 条目.类型 : null;
  if (类型 && Object.hasOwn(收藏外观表, 类型)) return 收藏外观表[类型];
  return 收藏外观表.收藏卡;
}

export interface 事件世界表现 {
  标志: '救护车' | '警车' | '斗殴' | '飞行器' | '受困动物';
  时长毫秒: number;
  观察半径米: number;
  落点距离米: number;
  名称键: string;
  观察键: string;
}

export const 随机事件表现表: Readonly<Record<随机事件类型, 事件世界表现>> = Object.freeze({
  救护车: Object.freeze({ 标志: '救护车', 时长毫秒: 14000, 观察半径米: 7, 落点距离米: 6, 名称键: '随机事件.救护车', 观察键: '随机事件.救护车观察' }),
  警车追逐: Object.freeze({ 标志: '警车', 时长毫秒: 12000, 观察半径米: 16, 落点距离米: 14, 名称键: '随机事件.警车追逐', 观察键: '随机事件.警车追逐观察' }),
  街头抢劫: Object.freeze({ 标志: '斗殴', 时长毫秒: 16000, 观察半径米: 8, 落点距离米: 6, 名称键: '随机事件.街头抢劫', 观察键: '随机事件.街头抢劫观察' }),
  'UFO 目击': Object.freeze({ 标志: '飞行器', 时长毫秒: 15000, 观察半径米: 32, 落点距离米: 18, 名称键: '随机事件.UFO 目击', 观察键: '随机事件.UFO目击观察' }),
  动物救助: Object.freeze({ 标志: '受困动物', 时长毫秒: 18000, 观察半径米: 5, 落点距离米: 4, 名称键: '随机事件.动物救助', 观察键: '随机事件.动物救助观察' })
});

export const 随机事件表现数 = Object.keys(随机事件表现表).length;

export function 取事件表现(事件: unknown): 事件世界表现 | null {
  if (typeof 事件 !== 'string') return null;
  if (!Object.hasOwn(随机事件表现表, 事件)) return null;
  return 随机事件表现表[事件 as 随机事件类型];
}

export interface 收藏进度 {
  已收集: number;
  总数: number;
  完成: boolean;
}

export function 计算收藏进度(已收集: readonly string[] | null | undefined): 收藏进度 {
  const 集合 = new Set<string>();
  if (Array.isArray(已收集)) {
    for (const 编号 of 已收集) if (typeof 编号 === 'string' && 收藏注册表.some(条目 => 条目.id === 编号)) 集合.add(编号);
  }
  return { 已收集: 集合.size, 总数: 收藏总数, 完成: 集合.size >= 收藏总数 };
}
