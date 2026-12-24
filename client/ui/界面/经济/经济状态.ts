export type 经济模式 = '关闭' | '商店' | '赌场';
export type 商店标签 = '买入' | '卖出';

export type 货架项 = { id: string; 剩余: number; 限购: number | null; 已购: number };
export type 商店界面数据 = { 店名: string; 现金: number; 已持有: readonly string[]; 背包物品?: readonly string[]; 货架?: readonly 货架项[] };
export type 赌场界面数据 = { 现金: number; 筹码: number };
export type 商店动作 = { 买入: (物品id: string) => void; 卖出: (物品id: string) => void; 关闭: () => void };
export type 赌场动作 = { 买入筹码: (金额: number) => void; 兑换筹码: (金额: number) => void; 开局: (游戏id: string, 下注: number) => void; 关闭: () => void };

export const 经济状态 = {
  模式: '关闭' as 经济模式,
  首次打开已挂载: false,
  内层已挂载: false,
  商店标签: '买入' as 商店标签,
  商店数据: null as 商店界面数据 | null,
  商店动作: null as 商店动作 | null,
  赌场数据: null as 赌场界面数据 | null,
  赌场动作: null as 赌场动作 | null,
  提示文字: '',
  商店说明可见: true
};

const 订阅者 = new Set<() => void>();
let 提示计时 = 0;

function 清提示计时(): void {
  if (typeof window !== 'undefined') window.clearTimeout(提示计时);
  提示计时 = 0;
}

export function 订阅经济状态(回调: () => void): () => void {
  订阅者.add(回调);
  return () => { 订阅者.delete(回调); };
}

export function 通知经济状态(): void {
  for (const 回调 of 订阅者) 回调();
}

export function 标记经济首次打开已挂载(): void {
  if (经济状态.首次打开已挂载) return;
  经济状态.首次打开已挂载 = true;
  通知经济状态();
}

export function 标记经济内层已挂载(): void {
  if (经济状态.内层已挂载) return;
  经济状态.内层已挂载 = true;
  通知经济状态();
}

export function 设置经济商店标签(标签: 商店标签): void {
  if (经济状态.商店标签 === 标签) return;
  经济状态.商店标签 = 标签;
  通知经济状态();
}

export function 设置经济提示(文字: string): void {
  清提示计时();
  if (经济状态.提示文字 !== 文字) {
    经济状态.提示文字 = 文字;
    通知经济状态();
  }
  if (文字 && typeof window !== 'undefined') {
    提示计时 = window.setTimeout(() => {
      提示计时 = 0;
      if (经济状态.提示文字 === '') return;
      经济状态.提示文字 = '';
      通知经济状态();
    }, 2800);
  }
}

export function 设置经济商店说明(可见: boolean): void {
  if (经济状态.商店说明可见 === 可见) return;
  经济状态.商店说明可见 = 可见;
  通知经济状态();
}

export function 打开商店状态(数据: 商店界面数据, 动作: 商店动作): void {
  清提示计时();
  经济状态.模式 = '商店';
  经济状态.商店标签 = '买入';
  经济状态.商店数据 = 数据;
  经济状态.商店动作 = 动作;
  经济状态.赌场数据 = null;
  经济状态.赌场动作 = null;
  经济状态.提示文字 = '';
  经济状态.商店说明可见 = true;
  经济状态.首次打开已挂载 = true;
  通知经济状态();
}

export function 打开赌场状态(数据: 赌场界面数据, 动作: 赌场动作): void {
  清提示计时();
  经济状态.模式 = '赌场';
  经济状态.商店数据 = null;
  经济状态.商店动作 = null;
  经济状态.赌场数据 = 数据;
  经济状态.赌场动作 = 动作;
  经济状态.提示文字 = '';
  经济状态.首次打开已挂载 = true;
  通知经济状态();
}

export function 刷新商店状态(数据: 商店界面数据, 动作: 商店动作): boolean {
  if (经济状态.模式 !== '商店') return false;
  经济状态.商店数据 = 数据;
  经济状态.商店动作 = 动作;
  通知经济状态();
  return true;
}

export function 刷新赌场状态(数据: 赌场界面数据, 动作: 赌场动作): boolean {
  if (经济状态.模式 !== '赌场') return false;
  经济状态.赌场数据 = 数据;
  经济状态.赌场动作 = 动作;
  通知经济状态();
  return true;
}

export function 关闭经济状态(): void {
  if (经济状态.模式 === '关闭' && !经济状态.提示文字) return;
  清提示计时();
  经济状态.模式 = '关闭';
  经济状态.商店数据 = null;
  经济状态.商店动作 = null;
  经济状态.赌场数据 = null;
  经济状态.赌场动作 = null;
  经济状态.提示文字 = '';
  通知经济状态();
}
