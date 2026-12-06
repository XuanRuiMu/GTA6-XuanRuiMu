export type 商店物品 = { id: string; price: number; titleKey: string; kind: 'weapon' | 'ammo' | 'armor' | 'food' };
export const 商店目录: Readonly<Record<string, 商店物品>> = {
  pistol: { id: 'pistol', price: 500, titleKey: '商店.手枪', kind: 'weapon' },
  pistolAmmo: { id: 'pistolAmmo', price: 60, titleKey: '商店.手枪弹药', kind: 'ammo' },
  shotgun: { id: 'shotgun', price: 1800, titleKey: '商店.霰弹枪', kind: 'weapon' },
  rifle: { id: 'rifle', price: 3000, titleKey: '商店.突击步枪', kind: 'weapon' },
  grenade: { id: 'grenade', price: 800, titleKey: '商店.手雷', kind: 'weapon' },
  armor: { id: 'armor', price: 700, titleKey: '商店.护甲', kind: 'armor' },
  food: { id: 'food', price: 25, titleKey: '商店.食物', kind: 'food' }
};

export type 收购物品 = { id: string; 回收价: number; titleKey: string; kind: 'weapon' | 'ammo' | '赃物' };
export const 收购目录: Readonly<Record<string, 收购物品>> = {
  pistol: { id: 'pistol', 回收价: 250, titleKey: '商店.手枪', kind: 'weapon' },
  pistolAmmo: { id: 'pistolAmmo', 回收价: 30, titleKey: '商店.手枪弹药', kind: 'ammo' },
  shotgun: { id: 'shotgun', 回收价: 900, titleKey: '商店.霰弹枪', kind: 'weapon' },
  rifle: { id: 'rifle', 回收价: 1500, titleKey: '商店.突击步枪', kind: 'weapon' },
  grenade: { id: 'grenade', 回收价: 400, titleKey: '商店.手雷', kind: 'weapon' },
  赃物袋: { id: '赃物袋', 回收价: 120, titleKey: '商店.赃物袋', kind: '赃物' },
  现金袋: { id: '现金袋', 回收价: 600, titleKey: '商店.现金袋', kind: '赃物' },
  散落货袋: { id: '散落货袋', 回收价: 90, titleKey: '商店.散落货袋', kind: '赃物' }
};

export type 购买结果 = { ok: boolean; reason?: 'UNKNOWN_ITEM' | 'INSUFFICIENT_FUNDS' | 'ALREADY_OWNED' | 'INVALID_BUYER'; cash: number; item?: 商店物品 };
export type 卖出结果 = { ok: boolean; reason?: 'UNKNOWN_ITEM' | 'NOT_OWNED' | 'INVALID_SELLER' | 'OVERFLOW'; cash: number; item?: 收购物品 };

export const 存取参数 = Object.freeze({
  单笔上限: 100000,
  窗口毫秒: 60000,
  窗口金额上限: 250000
});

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
