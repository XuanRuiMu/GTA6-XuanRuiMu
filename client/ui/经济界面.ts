import { 取文本 } from '../locales/index.js';
import { 商店目录, 收购目录, 经济领域 } from '../../shared/domain/经济领域.js';
import { 是武器编号 } from '../../shared/domain/武器定义.js';
import { 赌桌限额, 赌场锚点, type 赌场游戏 } from '../../shared/domain/赌场领域.js';
import type { 车种 } from '../../shared/domain/车库领域.js';
import { 部件目录, 部件类别顺序, 性能上限, 性能增量, 当前等级, 检查安装, 检查拆除, 兼容车种 } from '../../shared/domain/载具改装.js';
import {
  经济状态,
  打开商店状态,
  打开赌场状态,
  刷新商店状态,
  刷新赌场状态,
  关闭经济状态,
  设置经济提示,
  type 商店界面数据,
  type 商店动作,
  type 赌场界面数据,
  type 赌场动作
} from './界面/经济/经济状态.js';

export type { 货架项, 商店界面数据, 商店动作, 赌场界面数据, 赌场动作 } from './界面/经济/经济状态.js';

export const 最大筹码 = 1000000;

export type 判定 = { 可做: boolean; 原因键: string };

const 通过: 判定 = { 可做: true, 原因键: '' };

function 失败(原因键: string): 判定 {
  return { 可做: false, 原因键 };
}

export function 买价文本(价格: unknown): string {
  return `$${Math.max(0, Math.floor(Number(价格) || 0)).toLocaleString('en-US')}`;
}

export function 物品名称(物品id: string): string {
  const 物品 = 商店目录[物品id] ?? 收购目录[物品id];
  return 物品 ? 取文本(物品.titleKey) : 物品id;
}

export function 弹药武器(物品id: string): string | null {
  return 物品id.endsWith('Ammo') ? 物品id.slice(0, -4) : null;
}

export function 购买判定(现金: unknown, 物品id: string, 已持有: readonly string[]): 判定 {
  const 数量 = Math.max(0, Math.floor(Number(现金) || 0));
  const 弹药 = 弹药武器(物品id);
  if (弹药 && (!是武器编号(弹药) || !已持有.includes(弹药))) return 失败('经济.原因.需先持枪');
  const 结果 = 经济领域.购买(数量, 物品id, 已持有);
  if (结果.ok) return 通过;
  if (结果.reason === 'INSUFFICIENT_FUNDS') return 失败('经济.原因.现金不足');
  if (结果.reason === 'ALREADY_OWNED') return 失败('经济.原因.已持有');
  return 失败('经济.原因.无此商品');
}

export function 卖出判定(现金: unknown, 物品id: string, 已持有: readonly string[]): 判定 {
  const 结果 = 经济领域.卖出(Math.max(0, Math.floor(Number(现金) || 0)), 物品id, 已持有);
  if (结果.ok) return 通过;
  if (结果.reason === 'NOT_OWNED') return 失败('经济.原因.未持有');
  if (结果.reason === 'OVERFLOW') return 失败('经济.原因.现金上限');
  return 失败('经济.原因.无此商品');
}

export function 筹码买入上限(现金: unknown, 现有筹码: unknown): number {
  const 现金值 = Math.max(0, Math.floor(Number(现金) || 0));
  const 余额 = Math.max(0, Math.floor(Number(现有筹码) || 0));
  return Math.max(0, Math.min(现金值, 最大筹码 - 余额));
}

export function 筹码兑换上限(现有筹码: unknown): number {
  return Math.max(0, Math.floor(Number(现有筹码) || 0));
}

export function 筹码买入判定(金额: unknown, 现金: unknown, 现有筹码: unknown): 判定 {
  const 数值 = Math.floor(Number(金额));
  if (!Number.isSafeInteger(数值) || 数值 <= 0) return 失败('经济.原因.金额无效');
  if (数值 > 筹码买入上限(现金, 现有筹码)) return 失败('经济.原因.金额超限');
  return 通过;
}

export function 筹码兑换判定(金额: unknown, 现有筹码: unknown): 判定 {
  const 数值 = Math.floor(Number(金额));
  if (!Number.isSafeInteger(数值) || 数值 <= 0) return 失败('经济.原因.金额无效');
  if (数值 > 筹码兑换上限(现有筹码)) return 失败('经济.原因.金额超限');
  return 通过;
}

export function 赌桌判定(游戏id: string, 下注: unknown, 现有筹码: unknown): 判定 {
  const 限额 = 赌桌限额[游戏id as 赌场游戏];
  if (!限额) return 失败('经济.原因.未开放');
  const 数值 = Math.floor(Number(下注));
  if (!Number.isSafeInteger(数值)) return 失败('经济.原因.金额无效');
  if (数值 < 限额.minimum) return 失败('经济.原因.低于最低下注');
  if (数值 > 限额.maximum) return 失败('经济.原因.高于最高下注');
  if (数值 > Math.max(0, Math.floor(Number(现有筹码) || 0))) return 失败('经济.原因.筹码不足');
  return 通过;
}

export function 在赌场门口(位置: { x: number; z: number } | null | undefined): boolean {
  if (!位置 || !Number.isFinite(位置.x) || !Number.isFinite(位置.z)) return false;
  return Math.hypot(位置.x - 赌场锚点.x, 位置.z - 赌场锚点.z) <= 赌场锚点.半径;
}

function 建按钮(类名: string, 文字: string, 点击: () => void): HTMLButtonElement {
  const 按钮 = document.createElement('button');
  按钮.type = 'button';
  按钮.className = 类名;
  按钮.textContent = 文字;
  按钮.addEventListener('click', 点击);
  return 按钮;
}

export class 经济界面 {
  private 层: HTMLElement | null = null;
  private 卡片: HTMLElement | null = null;

  启动(): void {
    this.层 = document.getElementById('economy-panel');
    this.卡片 = document.getElementById('economy-card');
  }

  可见(): boolean {
    return Boolean(this.层) && this.层?.classList.contains('hidden') === false;
  }

  关闭(): void {
    this.层?.classList.add('hidden');
    关闭经济状态();
  }

  打开商店(数据: 商店界面数据, 动作: 商店动作): void {
    this.关闭();
    if (!this.层 || !this.卡片) return;
    打开商店状态(数据, 动作);
    this.层.classList.remove('hidden');
  }

  打开赌场(数据: 赌场界面数据, 动作: 赌场动作): void {
    this.关闭();
    if (!this.层 || !this.卡片) return;
    打开赌场状态(数据, 动作);
    this.层.classList.remove('hidden');
  }

  刷新商店(数据: 商店界面数据, 动作: 商店动作): void {
    if (!this.可见() || 经济状态.模式 !== '商店') return;
    刷新商店状态(数据, 动作);
  }

  刷新赌场(数据: 赌场界面数据, 动作: 赌场动作): void {
    if (!this.可见() || 经济状态.模式 !== '赌场') return;
    刷新赌场状态(数据, 动作);
  }

  提示(文字: string): void {
    设置经济提示(文字);
  }
}


export type 车库车位视图 = {
  载具id: string;
  车型名: string;
  车种: 车种;
  状态: '世界' | '停放' | '被盗' | '已售';
  状态文本: string;
  改装摘要: string;
  已投保: boolean;
  已装追踪器: boolean;
  售价: number;
  登记费: number;
};

export type 车库界面数据 = { 现金: number; 上限: number; 车位: readonly 车库车位视图[] };
export type 车库界面动作 = {
  存车(载具id: string): void;
  取车(载具id: string): void;
  召唤(载具id: string): void;
  卖车(载具id: string): void;
  投保(载具id: string): void;
  登记(载具id: string): void;
  找回(载具id: string): void;
  改装(载具id: string, 车型名: string, 车种: 车种): void;
  关闭(): void;
};

export type 改装界面数据 = { 载具id: string; 车型名: string; 车种: 车种; 现金: number; 改装: Record<string, number> };
export type 改装界面动作 = { 安装(载具id: string, 类别: string): void; 拆除(载具id: string, 类别: string): void; 关闭(): void };

const 车库状态键: Readonly<Record<车库车位视图['状态'], string>> = Object.freeze({
  世界: '车库.状态.世界',
  停放: '车库.状态.停放',
  被盗: '车库.状态.被盗',
  已售: '车库.状态.已售'
});

export function 车库状态文本(状态: 车库车位视图['状态']): string {
  return 取文本(车库状态键[状态] ?? '车库.状态.世界');
}

function 建浮层(标题键: string, 面板名: string): { 层: HTMLElement; 卡片: HTMLElement; 标题: HTMLElement } {
  const 层 = document.createElement('section');
  层.className = 'inventory-panel hidden';
  层.id = 面板名;
  层.dataset.面板 = 面板名;
  const 卡片 = document.createElement('div');
  卡片.className = 'inventory-card';
  const 头 = document.createElement('header');
  头.className = 'inventory-header';
  const 标题 = document.createElement('h2');
  标题.className = 'inventory-title';
  标题.textContent = 取文本(标题键);
  头.appendChild(标题);
  卡片.appendChild(头);
  层.appendChild(卡片);
  层.addEventListener('pointerdown', (事件) => { if (事件.target === 层) 层.classList.add('hidden'); });
  if (typeof document !== 'undefined' && document.body) document.body.appendChild(层);
  return { 层, 卡片, 标题 };
}

export class 车库界面 {
  private 件: ReturnType<typeof 建浮层> | null = null;

  可见(): boolean {
    return Boolean(this.件) && this.件!.层.classList.contains('hidden') === false;
  }

  打开(数据: 车库界面数据, 动作: 车库界面动作): void {
    if (!this.件) this.件 = 建浮层('车库.标题', 'garage-panel');
    this.渲染(数据, 动作);
    this.件.层.classList.remove('hidden');
  }

  刷新(数据: 车库界面数据, 动作: 车库界面动作): void {
    if (!this.可见()) return;
    this.渲染(数据, 动作);
  }

  关闭(): void {
    this.件?.层.classList.add('hidden');
  }

  private 渲染(数据: 车库界面数据, 动作: 车库界面动作): void {
    if (!this.件) return;
    const 卡片 = this.件.卡片;
    const 头 = document.createElement('div');
    头.className = 'inventory-capacity';
    头.textContent = 取文本('车库.容量').replace('{现}', String(数据.车位.length)).replace('{上限}', String(数据.上限)).replace('{现金}', 买价文本(数据.现金));
    const 列表 = document.createElement('div');
    列表.className = 'garage-list';
    Object.assign(列表.style, { display: 'flex', flexDirection: 'column', gap: '6px', margin: '8px 0' });
    if (数据.车位.length === 0) {
      const 空 = document.createElement('p');
      空.className = 'economy-note';
      空.textContent = 取文本('车库.空');
      列表.appendChild(空);
    }
    for (const 车位 of 数据.车位) {
      const 行 = document.createElement('div');
      行.className = 'garage-row';
      行.dataset.vehicle = 车位.载具id;
      Object.assign(行.style, { border: '1px solid color-mix(in srgb, var(--外观-字-44) 12%, transparent)', borderRadius: '8px', padding: '6px 8px', display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '6px' });
      const 信息 = document.createElement('div');
      Object.assign(信息.style, { flex: '1 1 150px', fontSize: '13px', lineHeight: '1.5' });
      const 名 = document.createElement('div');
      名.textContent = `${车位.车型名} · ${车位.状态文本}`;
      信息.appendChild(名);
      const 附 = document.createElement('div');
      Object.assign(附.style, { fontSize: '11px', color: 'color-mix(in srgb, var(--外观-字-45) 70%, transparent)' });
      附.textContent = [
        车位.改装摘要 || 取文本('改装.无'),
        车位.已投保 ? 取文本('车库.已投保') : '',
        车位.已装追踪器 ? 取文本('车库.已装追踪器') : 取文本('车库.未装追踪器'),
        `${取文本('车库.售价')} ${买价文本(车位.售价)}`
      ].filter(Boolean).join(' · ');
      信息.appendChild(附);
      行.appendChild(信息);
      const 加按钮 = (文字: string, 点击: () => void, 禁用 = false) => {
        const 按钮 = 建按钮('economy-action', 文字, 点击);
        按钮.disabled = 禁用;
        行.appendChild(按钮);
      };
      if (车位.状态 === '停放') 加按钮(取文本('车库.取车'), () => 动作.取车(车位.载具id));
      else if (车位.状态 === '被盗') 加按钮(取文本('车库.找回'), () => 动作.找回(车位.载具id));
      else 加按钮(取文本('车库.存车'), () => 动作.存车(车位.载具id), 车位.状态 === '已售');
      加按钮(取文本('车库.召唤'), () => 动作.召唤(车位.载具id), 车位.状态 === '已售');
      加按钮(取文本('改装.标题'), () => 动作.改装(车位.载具id, 车位.车型名, 车位.车种), 车位.状态 === '已售');
      加按钮(取文本('车库.投保'), () => 动作.投保(车位.载具id), 车位.已投保 || 车位.状态 === '已售');
      加按钮(`${取文本('车库.登记')} ${买价文本(车位.登记费)}`, () => 动作.登记(车位.载具id), 车位.已装追踪器 || 车位.状态 === '已售');
      加按钮(取文本('车库.卖车'), () => 动作.卖车(车位.载具id), 车位.状态 === '已售');
      列表.appendChild(行);
    }
    const 尾 = document.createElement('div');
    尾.className = 'economy-actions';
    尾.appendChild(建按钮('economy-action', 取文本('经济.关闭'), () => 动作.关闭()));
    卡片.replaceChildren(卡片.querySelector('header') ?? document.createElement('header'), 头, 列表, 尾);
  }
}

export class 改装界面 {
  private 件: ReturnType<typeof 建浮层> | null = null;

  可见(): boolean {
    return Boolean(this.件) && this.件!.层.classList.contains('hidden') === false;
  }

  打开(数据: 改装界面数据, 动作: 改装界面动作): void {
    if (!this.件) this.件 = 建浮层('改装.标题', 'mod-panel');
    this.渲染(数据, 动作);
    this.件.层.classList.remove('hidden');
  }

  刷新(数据: 改装界面数据, 动作: 改装界面动作): void {
    if (!this.可见()) return;
    this.渲染(数据, 动作);
  }

  关闭(): void {
    this.件?.层.classList.add('hidden');
  }

  private 渲染(数据: 改装界面数据, 动作: 改装界面动作): void {
    if (!this.件) return;
    const 卡片 = this.件.卡片;
    const 头 = document.createElement('div');
    头.className = 'inventory-capacity';
    头.textContent = `${数据.车型名} · ${取文本('改装.现金')} ${买价文本(数据.现金)}`;
    const 性能块 = document.createElement('div');
    性能块.className = 'mod-performance';
    const 增 = 性能增量(数据.改装);
    for (const 键 of Object.keys(性能上限) as Array<keyof typeof 性能上限>) {
      const 行 = document.createElement('div');
      Object.assign(行.style, { display: 'flex', alignItems: 'center', gap: '6px', fontSize: '11px', margin: '2px 0' });
      const 名 = document.createElement('span');
      名.textContent = 取文本(`改装.性能.${键}`);
      Object.assign(名.style, { width: '52px', color: 'color-mix(in srgb, var(--外观-字-45) 70%, transparent)' });
      const 轨道 = document.createElement('span');
      Object.assign(轨道.style, { flex: '1', height: '6px', background: 'color-mix(in srgb, var(--外观-字-44) 12%, transparent)', borderRadius: '3px', overflow: 'hidden' });
      const 填充 = document.createElement('span');
      const 比例 = Math.max(0, Math.min(1, 增[键] / 性能上限[键]));
      Object.assign(填充.style, { display: 'block', width: `${Math.round(比例 * 100)}%`, height: '100%', background: 'linear-gradient(90deg, var(--外观-青), var(--外观-字-69))' });
      轨道.appendChild(填充);
      行.append(名, 轨道);
      性能块.appendChild(行);
    }
    const 列表 = document.createElement('div');
    列表.className = 'mod-list';
    Object.assign(列表.style, { display: 'flex', flexDirection: 'column', gap: '4px', margin: '8px 0' });
    for (const 类别 of 部件类别顺序) {
      const 定义 = 部件目录[类别];
      const 等级 = 当前等级(数据.改装, 类别);
      const 兼容 = 兼容车种(类别, 数据.车种);
      const 行 = document.createElement('div');
      行.className = 'mod-row';
      行.dataset.part = 类别;
      Object.assign(行.style, { display: 'flex', alignItems: 'center', gap: '8px', fontSize: '12px', borderBottom: '1px solid color-mix(in srgb, var(--外观-字-44) 8%, transparent)', padding: '3px 0' });
      const 名 = document.createElement('span');
      名.textContent = `${取文本(定义.名称键)} ${等级}/${定义.最高等级}`;
      Object.assign(名.style, { flex: '1' });
      行.appendChild(名);
      if (!兼容) {
        const 提示 = document.createElement('span');
        提示.textContent = 取文本('改装.不兼容');
        Object.assign(提示.style, { color: 'var(--外观-粉)', fontSize: '11px' });
        行.appendChild(提示);
      } else {
        const 检查 = 检查安装(数据.改装, 类别, 数据.车种, 数据.现金);
        const 买 = 建按钮('economy-action', 检查.ok ? `${取文本('改装.安装')} ${买价文本(检查.价格)}` : 取文本('改装.已满级'), () => 动作.安装(数据.载具id, 类别));
        买.disabled = !检查.ok;
        行.appendChild(买);
        const 拆检查 = 检查拆除(数据.改装, 类别, 数据.车种);
        const 拆 = 建按钮('economy-action', 拆检查.ok ? `${取文本('改装.拆除')} ${买价文本(拆检查.退款)}` : 取文本('改装.无可拆'), () => 动作.拆除(数据.载具id, 类别));
        拆.disabled = !拆检查.ok;
        行.appendChild(拆);
      }
      列表.appendChild(行);
    }
    const 尾 = document.createElement('div');
    尾.className = 'economy-actions';
    尾.appendChild(建按钮('economy-action', 取文本('经济.关闭'), () => 动作.关闭()));
    卡片.replaceChildren(卡片.querySelector('header') ?? document.createElement('header'), 头, 性能块, 列表, 尾);
  }
}
