import { 物品定义表, type 物品类别, type 物品定义 } from './物品定义.js';

export type 商店种类 = 'weapon' | 'ammo' | 'armor' | 'food';
export type 收购种类 = 商店种类 | '鱼' | '赃物';
export type 商店物品 = { id: string; price: number; titleKey: string; kind: 商店种类 };
export type 收购物品 = { id: string; 回收价: number; titleKey: string; kind: 收购种类 };

function 商店种类(类别: 物品类别): 商店种类 {
  if (类别 === '武器') return 'weapon';
  if (类别 === '弹药') return 'ammo';
  if (类别 === '护甲') return 'armor';
  return 'food';
}

function 收购种类(类别: 物品类别): 收购种类 {
  return 类别 === '鱼' || 类别 === '赃物' ? 类别 : 商店种类(类别);
}

const 可买入 = (定义: 物品定义): boolean => 定义.可买入 && 定义.买价 !== null;
const 可卖出 = (定义: 物品定义): boolean => 定义.可卖出 && 定义.卖价 !== null;

export const 商店目录: Readonly<Record<string, 商店物品>> = Object.freeze(Object.fromEntries(
  Object.values(物品定义表).filter(可买入).map(定义 => [定义.id, Object.freeze({ id: 定义.id, price: 定义.买价 as number, titleKey: 定义.名称键, kind: 商店种类(定义.类别) })])
)) as Readonly<Record<string, 商店物品>>;

export const 收购目录: Readonly<Record<string, 收购物品>> = Object.freeze(Object.fromEntries(
  Object.values(物品定义表).filter(可卖出).map(定义 => [定义.id, Object.freeze({ id: 定义.id, 回收价: 定义.卖价 as number, titleKey: 定义.名称键, kind: 收购种类(定义.类别) })])
)) as Readonly<Record<string, 收购物品>>;

export type 购买结果 = { ok: boolean; reason?: 'UNKNOWN_ITEM' | 'INSUFFICIENT_FUNDS' | 'ALREADY_OWNED' | 'INVALID_BUYER'; cash: number; item?: 商店物品 };
export type 卖出结果 = { ok: boolean; reason?: 'UNKNOWN_ITEM' | 'NOT_OWNED' | 'INVALID_SELLER' | 'OVERFLOW'; cash: number; item?: 收购物品 };

export const 存取参数 = Object.freeze({
  单笔上限: 100000,
  窗口毫秒: 60000,
  窗口金额上限: 250000
});

export const 任务重玩参数 = Object.freeze({
  奖励系数: 0.25,
  奖励下限: 0
});

export function 计算重玩奖励(首次现金: number | null | undefined): number {
  if (typeof 首次现金 !== 'number' || !Number.isSafeInteger(首次现金) || 首次现金 <= 0) return 任务重玩参数.奖励下限;
  return Math.max(任务重玩参数.奖励下限, Math.round(首次现金 * 任务重玩参数.奖励系数));
}

export type 转换记录 = { 时间: number; 金额: number };

export type 转换检查 =
  | { ok: true; 记录: 转换记录[] }
  | { ok: false; reason: 'INVALID_AMOUNT' | '单笔超限' | '窗口超限' };

import { 日志实例 } from './日志.js';

export class 经济领域 {
  static 购买(cash: number, itemId: string, owned: readonly string[] = []): 购买结果 {
    if (!Number.isSafeInteger(cash) || cash < 0 || typeof itemId !== 'string') return { ok: false, reason: 'INVALID_BUYER', cash: Number.isSafeInteger(cash) && cash >= 0 ? cash : 0 };
    if (!Object.hasOwn(商店目录, itemId)) {
      日志实例().警告('经济', '购买被拒', { 物品: itemId, 原因: 'UNKNOWN_ITEM', 现金: cash });
      return { ok: false, reason: 'UNKNOWN_ITEM', cash };
    }
    const item = 商店目录[itemId];
    if (!item) return { ok: false, reason: 'UNKNOWN_ITEM', cash };
    if (!Number.isSafeInteger(item.price) || item.price < 0) return { ok: false, reason: 'UNKNOWN_ITEM', cash };
    if (item.kind === 'weapon' && owned.includes(item.id)) return { ok: false, reason: 'ALREADY_OWNED', cash };
    if (cash < item.price) {
      日志实例().信息('经济', '购买被拒', { 物品: itemId, 原因: 'INSUFFICIENT_FUNDS', 现金: cash, 价格: item.price });
      return { ok: false, reason: 'INSUFFICIENT_FUNDS', cash };
    }
    日志实例().信息('经济', '购买成交', { 物品: itemId, 价格: item.price, 余额: cash - item.price });
    return { ok: true, cash: cash - item.price, item };
  }

  static 卖出(cash: number, itemId: string, owned: readonly string[]): 卖出结果 {
    if (!Number.isSafeInteger(cash) || cash < 0) return { ok: false, reason: 'INVALID_SELLER', cash: 0 };
    if (!Object.hasOwn(收购目录, itemId)) return { ok: false, reason: 'UNKNOWN_ITEM', cash };
    const item = 收购目录[itemId];
    if (!item || !owned.includes(itemId)) {
      日志实例().信息('经济', '出售被拒', { 物品: itemId, 原因: 'NOT_OWNED', 现金: cash });
      return { ok: false, reason: 'NOT_OWNED', cash };
    }
    if (!Number.isSafeInteger(item.回收价) || item.回收价 < 0 || cash + item.回收价 > 1000000000) return { ok: false, reason: 'OVERFLOW', cash };
    日志实例().信息('经济', '出售成交', { 物品: itemId, 回收价: item.回收价, 余额: cash + item.回收价 });
    return { ok: true, cash: cash + item.回收价, item };
  }

  static 检查转换(记录: readonly 转换记录[], 金额: number, 现在: number): 转换检查 {
    if (!Number.isSafeInteger(金额) || 金额 <= 0) return { ok: false, reason: 'INVALID_AMOUNT' };
    if (金额 > 存取参数.单笔上限) return { ok: false, reason: '单笔超限' };
    const 窗口内 = 记录.filter(条目 => Number.isSafeInteger(条目.时间) && 条目.时间 > 0 && 现在 - 条目.时间 < 存取参数.窗口毫秒 && Number.isSafeInteger(条目.金额) && 条目.金额 > 0);
    const 已用金额 = 窗口内.reduce((合计, 条目) => 合计 + 条目.金额, 0);
    if (已用金额 + 金额 > 存取参数.窗口金额上限) return { ok: false, reason: '窗口超限' };
    return { ok: true, 记录: [...窗口内, { 时间: 现在, 金额 }] };
  }

  static 奖励(cash: number, reward: number): number | null {
    if (!Number.isSafeInteger(cash) || cash < 0 || !Number.isSafeInteger(reward) || reward < 0 || cash + reward > 1000000000) {
      日志实例().警告('经济', '奖励发放被拒', { 现金: cash, 奖励: reward });
      return null;
    }
    日志实例().追踪('经济', '奖励发放', { 奖励: reward, 余额: cash + reward });
    return cash + reward;
  }

  static 扣款(cash: number, amount: number): number | null {
    if (!Number.isSafeInteger(cash) || cash < 0 || !Number.isSafeInteger(amount) || amount < 0 || amount > cash) return null;
    return cash - amount;
  }
}
