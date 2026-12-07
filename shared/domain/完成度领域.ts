import { 任务定义表 } from './任务领域.js';
import { 挑战注册表, 金牌规则表 } from './挑战领域.js';
import { 收藏注册表 } from './收藏领域.js';
import { 全部随机事件定义表 } from './随机事件.js';
import { 成就注册表 } from './成就领域.js';
import { 室内场所表 } from './室内场所.js';
import { 载具规格表 } from './车库领域.js';
import { 目的地注册表 } from './罪恶都市世界.js';

export type 完成度分项 = '任务' | '挑战' | '收藏' | '随机事件' | '成就' | '室内探索' | '载具收集' | '地名探索';

export const 完成度分项表: readonly 完成度分项[] = Object.freeze([
  '任务', '挑战', '收藏', '随机事件', '成就', '室内探索', '载具收集', '地名探索'
] as const);

export const 分项标题键: Readonly<Record<完成度分项, string>> = Object.freeze({
  任务: '完成度.分项.任务',
  挑战: '完成度.分项.挑战',
  收藏: '完成度.分项.收藏',
  随机事件: '完成度.分项.随机事件',
  成就: '完成度.分项.成就',
  室内探索: '完成度.分项.室内探索',
  载具收集: '完成度.分项.载具收集',
  地名探索: '完成度.分项.地名探索'
});

export const 完成度权重表: Readonly<Record<完成度分项, number>> = Object.freeze({
  任务: 0.2,
  挑战: 0.15,
  收藏: 0.1,
  随机事件: 0.1,
  成就: 0.2,
  室内探索: 0.1,
  载具收集: 0.075,
  地名探索: 0.075
});

export const 完成度总数表: Readonly<Record<完成度分项, number>> = Object.freeze({
  任务: Object.keys(任务定义表).length,
  挑战: 挑战注册表.length + 金牌规则表.length,
  收藏: 收藏注册表.length,
  随机事件: 全部随机事件定义表.length,
  成就: 成就注册表.length,
  室内探索: Object.keys(室内场所表).length,
  载具收集: Object.keys(载具规格表).length,
  地名探索: 目的地注册表.length
});

export interface 完成度奖励 {
  现金: number;
  称号: string;
  涂装: string;
  载具: string;
}

export interface 完成度里程碑定义 {
  百分比: number;
  标题键: string;
  奖励: 完成度奖励;
}

export const 完成度里程碑表: readonly 完成度里程碑定义[] = Object.freeze([
  { 百分比: 25, 标题键: '完成度.里程碑.25', 奖励: Object.freeze({ 现金: 5000, 称号: '称号-海滨新星', 涂装: '', 载具: '' }) },
  { 百分比: 50, 标题键: '完成度.里程碑.50', 奖励: Object.freeze({ 现金: 25000, 称号: '', 涂装: '涂装-落日橙', 载具: '' }) },
  { 百分比: 75, 标题键: '完成度.里程碑.75', 奖励: Object.freeze({ 现金: 60000, 称号: '', 涂装: '', 载具: '跑车' }) },
  { 百分比: 100, 标题键: '完成度.里程碑.100', 奖励: Object.freeze({ 现金: 200000, 称号: '称号-罪恶之城传奇', 涂装: '涂装-鎏金', 载具: '直升机' }) }
] as const);

export const 完成度里程碑容差 = 1e-9;
export const 完成度最近条数上限 = 8;
export const 完成度存档版本 = 1;
export const 完成度百分比精度 = 1;

export interface 完成度输入 {
  任务完成: number;
  挑战完成: number;
  金牌完成: number;
  收藏: number;
  随机事件: number;
  成就: number;
  室内: number;
  载具: number;
  地名: number;
}

export interface 最近获得项 {
  分项: 完成度分项;
  标签键: string;
  时刻: number;
}

export interface 分项完成度 {
  分项: 完成度分项;
  标题键: string;
  已: number;
  总: number;
  比例: number;
  权重: number;
  贡献: number;
}

export interface 剩余完成项 {
  分项: 完成度分项;
  标题键: string;
  剩余: number;
  权重: number;
  缺口: number;
}

export interface 里程碑状态 {
  百分比: number;
  标题键: string;
  奖励: 完成度奖励;
  已达成: boolean;
  已领取: boolean;
}

export interface 完成度快照 {
  总比例: number;
  百分比: number;
  分项: readonly 分项完成度[];
  剩余清单: readonly 剩余完成项[];
  里程碑: readonly 里程碑状态[];
  最近获得: readonly 最近获得项[];
}

export interface 完成度存档 {
  版本: number;
  最近获得: 最近获得项[];
  里程碑已领: number[];
}

export const 空完成度输入: 完成度输入 = Object.freeze({
  任务完成: 0, 挑战完成: 0, 金牌完成: 0, 收藏: 0, 随机事件: 0, 成就: 0, 室内: 0, 载具: 0, 地名: 0
});

function 取整数(值: unknown): number {
  const 数 = Number(值);
  if (!Number.isFinite(数) || 数 <= 0) return 0;
  return Math.floor(数);
}

function 夹取(值: number, 最小: number, 最大: number): number {
  return Math.min(最大, Math.max(最小, 值));
}

export function 分项已完成(输入: 完成度输入, 分项: 完成度分项): number {
  if (分项 === '任务') return 取整数(输入.任务完成);
  if (分项 === '挑战') return 取整数(输入.挑战完成) + 取整数(输入.金牌完成);
  if (分项 === '收藏') return 取整数(输入.收藏);
  if (分项 === '随机事件') return 取整数(输入.随机事件);
  if (分项 === '成就') return 取整数(输入.成就);
  if (分项 === '室内探索') return 取整数(输入.室内);
  if (分项 === '载具收集') return 取整数(输入.载具);
  return 取整数(输入.地名);
}

export function 分项比例(输入: 完成度输入, 分项: 完成度分项, 总数表: Readonly<Record<完成度分项, number>> = 完成度总数表): number {
  const 总 = 取整数(总数表[分项]);
  if (总 <= 0) return 0;
  return 夹取(分项已完成(输入, 分项) / 总, 0, 1);
}

export function 总完成比例(输入: 完成度输入, 权重表: Readonly<Record<完成度分项, number>> = 完成度权重表, 总数表: Readonly<Record<完成度分项, number>> = 完成度总数表): number {
  let 和 = 0;
  for (const 分项 of 完成度分项表) 和 += 权重表[分项] * 分项比例(输入, 分项, 总数表);
  return 夹取(和, 0, 1);
}

export function 百分比文本数值(比例: number): number {
  if (!Number.isFinite(比例)) return 0;
  const 缩放 = 10 ** 完成度百分比精度;
  return Math.round(夹取(比例, 0, 1) * 100 * 缩放) / 缩放;
}

export function 里程碑达成(比例: number, 里程碑: 完成度里程碑定义): boolean {
  return 比例 + 完成度里程碑容差 >= 里程碑.百分比 / 100;
}

export function 新达成里程碑(比例: number, 已领: readonly number[], 里程碑表: readonly 完成度里程碑定义[] = 完成度里程碑表): 完成度里程碑定义[] {
  return 里程碑表.filter(项 => 里程碑达成(比例, 项) && !已领.includes(项.百分比));
}

export function 计算完成度(
  输入: 完成度输入,
  最近获得: readonly 最近获得项[] = [],
  已领里程碑: readonly number[] = [],
  权重表: Readonly<Record<完成度分项, number>> = 完成度权重表,
  总数表: Readonly<Record<完成度分项, number>> = 完成度总数表
): 完成度快照 {
  const 分项: 分项完成度[] = [];
  const 剩余清单: 剩余完成项[] = [];
  for (const 分项名 of 完成度分项表) {
    const 总 = 取整数(总数表[分项名]);
    const 已 = Math.min(总, 分项已完成(输入, 分项名));
    const 比例 = 总 > 0 ? 已 / 总 : 0;
    const 权重 = 权重表[分项名];
    分项.push({ 分项: 分项名, 标题键: 分项标题键[分项名], 已, 总, 比例, 权重, 贡献: 权重 * 比例 });
    if (总 - 已 > 0) 剩余清单.push({ 分项: 分项名, 标题键: 分项标题键[分项名], 剩余: 总 - 已, 权重, 缺口: 权重 * (1 - 比例) });
  }
  剩余清单.sort((甲, 乙) => 乙.缺口 - 甲.缺口);
  const 总比例 = 总完成比例(输入, 权重表, 总数表);
  return {
    总比例,
    百分比: 百分比文本数值(总比例),
    分项,
    剩余清单,
    里程碑: 完成度里程碑表.map(项 => ({
      百分比: 项.百分比,
      标题键: 项.标题键,
      奖励: 项.奖励,
      已达成: 里程碑达成(总比例, 项),
      已领取: 已领里程碑.includes(项.百分比)
    })),
    最近获得: 最近获得.slice(0, 完成度最近条数上限)
  };
}

export type 里程碑领取拒绝 = '未达成' | '已领取' | '里程碑不存在';

export interface 里程碑领取结果 {
  ok: boolean;
  拒绝: 里程碑领取拒绝 | null;
  奖励: 完成度奖励 | null;
}

export class 完成度领域 {
  private 最近: 最近获得项[] = [];
  private 已领: number[] = [];

  记录获得(分项: 完成度分项, 标签键: string, 时刻: number): 最近获得项 {
    const 项: 最近获得项 = { 分项, 标签键, 时刻: Number.isFinite(时刻) ? Math.max(0, Math.floor(时刻)) : 0 };
    this.最近.unshift(项);
    if (this.最近.length > 完成度最近条数上限) this.最近.length = 完成度最近条数上限;
    return 项;
  }

  最近获得(): readonly 最近获得项[] {
    return Object.freeze([...this.最近]);
  }

  快照(输入: 完成度输入): 完成度快照 {
    return 计算完成度(输入, this.最近, this.已领);
  }

  领取里程碑(比例: number, 百分比: number, 里程碑表: readonly 完成度里程碑定义[] = 完成度里程碑表): 里程碑领取结果 {
    const 定义 = 里程碑表.find(项 => 项.百分比 === 百分比) ?? null;
    if (!定义) return { ok: false, 拒绝: '里程碑不存在', 奖励: null };
    if (!里程碑达成(比例, 定义)) return { ok: false, 拒绝: '未达成', 奖励: null };
    if (this.已领.includes(百分比)) return { ok: false, 拒绝: '已领取', 奖励: null };
    this.已领.push(百分比);
    return { ok: true, 拒绝: null, 奖励: 定义.奖励 };
  }

  待领里程碑(比例: number): 完成度里程碑定义[] {
    return 新达成里程碑(比例, this.已领);
  }

  存档(): 完成度存档 {
    return { 版本: 完成度存档版本, 最近获得: this.最近.map(项 => ({ ...项 })), 里程碑已领: [...this.已领] };
  }

  恢复(原始: unknown): number {
    const 源 = 原始 && typeof 原始 === 'object' ? 原始 as Partial<完成度存档> : null;
    this.最近 = [];
    this.已领 = [];
    if (!源) return 0;
    if (Array.isArray(源.最近获得)) {
      for (const 项 of 源.最近获得.slice(0, 完成度最近条数上限)) {
        if (!项 || typeof 项 !== 'object') continue;
        const 分项 = 项.分项;
        if (typeof 分项 !== 'string' || !(完成度分项表 as readonly string[]).includes(分项)) continue;
        const 标签键 = typeof 项.标签键 === 'string' ? 项.标签键.slice(0, 96) : '';
        const 时刻 = Number(项.时刻);
        this.最近.push({ 分项: 分项 as 完成度分项, 标签键, 时刻: Number.isFinite(时刻) ? Math.max(0, Math.floor(时刻)) : 0 });
      }
    }
    if (Array.isArray(源.里程碑已领)) {
      for (const 值 of 源.里程碑已领) {
        const 数 = Number(值);
        if (!Number.isFinite(数) || !完成度里程碑表.some(项 => 项.百分比 === 数) || this.已领.includes(数)) continue;
        this.已领.push(数);
      }
    }
    return this.已领.length;
  }
}
