import { 取文本 } from '../locales/index.js';
import { 商店表, 商店顺序, 店内距离, type 商店定义 } from '../../shared/domain/商店实体.js';
import { 经济界面, 在赌场门口, 买价文本, 车库界面, 改装界面, type 车库界面数据, type 车库界面动作, type 改装界面数据, type 改装界面动作 } from '../ui/经济界面.js';
import { 最近车库点位, 车库参数, type 车库点位, type 车种 } from '../../shared/domain/车库领域.js';
import { 世界交互按键 } from '../world/js/按键配置.js';
import { 赌场锚点 } from '../../shared/domain/赌场领域.js';
import { 背包界面, type 背包面板动作, type 背包面板数据 } from '../ui/背包界面.js';
import { 掉落物呈现 } from './掉落物呈现.js';
import { 物品栏参数 } from '../../shared/domain/物品栏.js';
import * as 意图 from '../input/意图.js';

const 经济提示来源 = '商店';
const 商店提示优先级 = 30;
const 动物提示优先级 = 28;

export const 商店交互余量 = 8;
export const 动物交互半径 = 4;

export type 动物目标 = { id: string; x: number; z: number; 可抚摸: boolean; 名称键: string };

type 世界接口 = {
  现金?: () => number;
  筹码?: () => number;
  拥有武器?: () => string[];
  背包物品?: () => string[];
  购买物品?: (物品id: string) => void;
  卖出物品?: (物品id: string) => void;
  买入筹码?: (金额: number) => void;
  兑换筹码?: (金额: number) => void;
  开始赌桌?: (游戏id: string, 下注: number) => void;
  动物列表?: () => 动物目标[];
  商店货架?: (商店id: string) => Array<{ id: string; 剩余: number; 限购: number | null; 已购: number }>;
  动物互动?: (动物id: string, 互动: string) => void;
  商店状态?: () => Record<string, unknown>;
  发送动作?: (动作: string, 参数?: Record<string, unknown>) => void;
  背包快照?: () => 背包面板数据;
  掉落物列表?: () => Array<{ id: string; 物品id: string; 数量: number; x: number; z: number; 到期: number }>;
  使用物品?: (物品id: string, 槽位: number) => boolean;
  丢弃物品?: (物品id: string, 槽位: number, 数量: number) => boolean;
  拆分物品?: (物品id: string, 槽位: number, 数量: number) => boolean;
  合并物品?: (物品id: string, 槽位: number) => boolean;
  拾取物品?: (掉落id: string) => boolean;
  车库快照?: () => 车库界面数据 | null;
  存车库?: (载具id: string) => void;
  取车库?: (载具id: string) => void;
  召唤载具?: (载具id: string) => void;
  卖车?: (载具id: string) => void;
  投保载具?: (载具id: string) => void;
  登记载具?: (载具id: string) => void;
  找回车?: (载具id: string) => void;
  改装状态?: (载具id: string) => Record<string, number>;
  安装改装?: (载具id: string, 类别: string) => void;
  拆除改装?: (载具id: string, 类别: string) => void;
  打开载具储物?: (载具id: string) => void;
  关闭载具储物?: () => void;
  载具储物快照?: () => { 载具id: string; 标题: string; 容量文本: string; 槽: Array<{ 物品id: string; 数量: number }> } | null;
  存入载具?: (载具id: string, 物品id: string, 数量: number) => void;
  取出载具?: (载具id: string, 物品id: string, 数量: number) => void;
};

type 窗口扩展 = { __leonidaWorld?: 世界接口; __game?: { controllerManager?: { getActiveEntity?: () => { position?: { x?: number; y?: number; z?: number } } | null; activeMode?: string } } };

export type 经济入口 = { 类型: '商店'; 商店: 商店定义 } | { 类型: '赌场' } | { 类型: '动物'; 动物: 动物目标 } | { 类型: '车库'; 车库: 车库点位 } | null;

export function 最近可交易商店(位置: { x: number; z: number } | null): { 商店: 商店定义; 距离: number } | null {
  if (!位置) return null;
  let 最近: { 商店: 商店定义; 距离: number } | null = null;
  for (const 编号 of 商店顺序) {
    const 商店 = 商店表[编号];
    const 距离 = 店内距离(商店, 位置);
    if (距离 > 商店.radius + 商店交互余量) continue;
    if (!最近 || 距离 < 最近.距离) 最近 = { 商店, 距离 };
  }
  return 最近;
}

export function 最近可互动动物(位置: { x: number; z: number } | null, 动物: readonly 动物目标[]): 动物目标 | null {
  if (!位置) return null;
  let 最近: { 动物: 动物目标; 距离: number } | null = null;
  for (const 项 of 动物) {
    const 距离 = Math.hypot(位置.x - 项.x, 位置.z - 项.z);
    if (距离 > 动物交互半径) continue;
    if (!最近 || 距离 < 最近.距离) 最近 = { 动物: 项, 距离 };
  }
  return 最近?.动物 ?? null;
}

export function 入口提示文本(入口: 经济入口, 商店名 = ''): string {
  if (!入口) return '';
  if (入口.类型 === '商店') return 取文本('经济.提示.商店').replace('{名称}', 商店名 || 入口.商店.id);
  if (入口.类型 === '赌场') return 取文本('经济.提示.赌场');
  if (入口.类型 === '车库') return 取文本('车库.提示');
  return 取文本('经济.提示.动物').replace('{动作}', 取文本(入口.动物.可抚摸 ? '经济.抚摸' : '经济.表扬'));
}

export function 赌场距离(位置: { x: number; z: number } | null): number {
  if (!位置) return Number.POSITIVE_INFINITY;
  return Math.hypot(位置.x - 赌场锚点.x, 位置.z - 赌场锚点.z);
}

export function 动物距离(位置: { x: number; z: number } | null, 动物: 动物目标 | null): number {
  if (!位置 || !动物) return Number.POSITIVE_INFINITY;
  return Math.hypot(位置.x - 动物.x, 位置.z - 动物.z);
}

export function 动物互动动作(动物: 动物目标): 'pet' | 'praise' {
  return 动物.可抚摸 ? 'pet' : 'praise';
}

export function 拒绝原因键(动作: unknown): string {
  const 码 = typeof 动作 === 'string' ? 动作 : '';
  if (码 === 'shop:buy' || 码 === 'store:buy') return '经济.原因.交易被拒';
  if (码 === 'shop:sell' || 码 === 'store:sell') return '经济.原因.卖出被拒';
  if (码 === 'casino:buy' || 码 === 'casino:cashout') return '经济.原因.兑换被拒';
  if (码 === 'casino:play') return '经济.原因.赌桌被拒';
  if (码 === 'animal:interact') return '经济.动物.失败';
  if (码.startsWith('garage:') || 码.startsWith('mod:')) return '车库.原因.操作被拒';
  if (码.startsWith('storage:')) return '载具.拒绝.操作被拒';
  return '经济.原因.操作被拒';
}

export class 经济交互 {
  private readonly 界面 = new 经济界面();
  private readonly 背包 = new 背包界面();
  private readonly 车库界面 = new 车库界面();
  private readonly 改装界面 = new 改装界面();
  private 改装载具: { 载具id: string; 车型名: string; 车种: 车种 } | null = null;
  private 储物载具: string | null = null;
  private readonly 掉落物 = new 掉落物呈现({ 拾取: (掉落id) => { this.世界()?.拾取物品?.(掉落id); }, 取玩家位置: () => this.读取位置() });
  private 入口: 经济入口 = null;
  private 位置: { x: number; z: number } | null = null;
  private 定时器 = 0;
  private 上次刷新 = '';
  private 线上 = false;
  private readonly 按键 = (event: KeyboardEvent) => {
    if (event.code === 'Escape' && this.改装界面.可见()) {
      event.preventDefault();
      event.stopImmediatePropagation();
      this.改装界面.关闭();
      return;
    }
    if (event.code === 'Escape' && this.车库界面.可见()) {
      event.preventDefault();
      event.stopImmediatePropagation();
      this.车库界面.关闭();
      return;
    }
    if (event.code === 'Escape' && this.界面.可见()) {
      event.preventDefault();
      event.stopImmediatePropagation();
      this.关闭();
      return;
    }
    if (event.repeat) return;
    if (!意图.是按下(event, '背包')) return;
    event.preventDefault();
    event.stopImmediatePropagation();
    if (this.背包.可见()) { this.背包.关闭(); return; }
    if (意图.有打开面板() || this.界面.可见()) return;
    this.打开背包();
  };
  private readonly 世界动作 = (event: Event) => {
    if ((event as CustomEvent<{ 来源?: unknown }>).detail?.来源 !== 经济提示来源) return;
    if (this.界面.可见() || this.车库界面.可见() || this.改装界面.可见() || !this.可用入口()) return;
    this.打开();
  };

  private readonly 载具储物监听 = (event: Event) => {
    const 详情 = (event as CustomEvent<{ 载具id?: unknown; 关闭?: unknown }>).detail;
    if (详情?.关闭 === true) { this.关闭载具储物(); return; }
    if (typeof 详情?.载具id === 'string' && 详情.载具id.length > 0) this.打开载具储物(详情.载具id);
  };

  打开载具储物(载具id: string): void {
    if (this.背包.可见()) return;
    this.储物载具 = 载具id;
    this.世界()?.打开载具储物?.(载具id);
    this.背包.打开(this.背包数据(), this.背包动作());
    window.dispatchEvent(new Event('leonida:menu-open'));
  }

  关闭载具储物(): void {
    if (!this.背包.可见() || !this.储物载具) return;
    this.储物载具 = null;
    this.世界()?.关闭载具储物?.();
    this.背包.关闭();
    window.dispatchEvent(new Event('leonida:menu-close'));
  }

  车库可见(): boolean {
    return this.车库界面.可见();
  }
  private readonly 拒绝监听 = (event: Event) => {
    const 详情 = (event as CustomEvent<{ action?: unknown; messageKey?: unknown }>).detail;
    const 动作 = typeof 详情?.action === 'string' ? 详情.action : '';
    const 直出 = typeof 详情?.messageKey === 'string' && 详情.messageKey.length > 0 ? 详情.messageKey : '';
    const 键 = 直出 || 拒绝原因键(动作);
    this.界面.提示(取文本(键));
    if (this.车库界面.可见()) this.车库界面.刷新(this.车库数据(), this.车库动作());
    if (this.改装界面.可见()) this.改装界面.刷新(this.改装数据(), this.改装动作());
  };
  private readonly 快照监听 = () => {
    if (this.界面.可见()) this.刷新面板();
  };
  private readonly 世界事件 = (event: Event) => {
    const 事件 = (event as CustomEvent<{ type?: string; payload?: Record<string, unknown> }>).detail;
    const 类型 = 事件?.type;
    if (!类型) return;
    if (类型 === 'economy:cashChanged' || 类型 === 'economy:bankChanged') {
      if (this.界面.可见()) this.刷新面板();
      return;
    }
    if (类型 === 'casino:result') {
      const 数据 = 事件.payload ?? {};
      const 结果键 = 数据.won === true ? '经济.结果.赢' : '经济.结果.输';
      this.界面.提示(`${取文本(结果键)} ${买价文本(Math.abs(Number(数据.delta) || 0))}`);
      this.刷新面板();
      return;
    }
    if (类型 === 'casino:error') {
      this.界面.提示(取文本('经济.原因.赌桌被拒'));
      return;
    }
    if (类型 === 'animal:interacted') {
      this.界面.提示(取文本('经济.动物.成功').replace('{专注}', String(Math.max(0, Math.floor(Number(事件.payload?.focusReward) || 0)))));
      return;
    }
    if (类型 === 'animal:interaction:failed') this.界面.提示(取文本('经济.动物.失败'));
    if (类型 === 'garage:stored' || 类型 === 'garage:taken' || 类型 === 'garage:summoned' || 类型 === 'garage:sold' || 类型 === 'garage:insured' || 类型 === 'garage:registered') {
      if (this.车库界面.可见()) this.车库界面.刷新(this.车库数据(), this.车库动作());
      return;
    }
    if (类型 === 'mod:installed' || 类型 === 'mod:removed') {
      if (this.改装界面.可见()) this.改装界面.刷新(this.改装数据(), this.改装动作());
      return;
    }
    if (类型 === 'storage:closed') {
      if (this.储物载具) { this.储物载具 = null; this.背包.关闭(); }
      return;
    }
    if (类型 === 'storage:stored' || 类型 === 'storage:taken' || 类型 === 'storage:rejected') {
      if (this.背包.可见()) this.背包.刷新(this.背包数据());
      return;
    }
  };

  打开背包(): void {
    if (this.背包.可见()) return;
    this.背包.打开(this.背包数据(), this.背包动作());
  }

  背包可见(): boolean {
    return this.背包.可见();
  }

  启动(): void {
    this.界面.启动();
    window.addEventListener('keydown', this.按键, true);
    window.addEventListener('leonida:world-action', this.世界动作);
    window.addEventListener('leonida:world-snapshot', this.快照监听);
    window.addEventListener('leonida:world-event', this.世界事件);
    window.addEventListener('leonida:action-rejected', this.拒绝监听);
    window.addEventListener('leonida:vehicle-storage', this.载具储物监听);
    this.定时器 = window.setInterval(() => this.刷新入口(), 200);
    this.刷新入口();
  }

  销毁(): void {
    window.clearInterval(this.定时器);
    window.removeEventListener('keydown', this.按键, true);
    window.removeEventListener('leonida:world-action', this.世界动作);
    window.removeEventListener('leonida:world-snapshot', this.快照监听);
    window.removeEventListener('leonida:world-event', this.世界事件);
    window.removeEventListener('leonida:action-rejected', this.拒绝监听);
    window.removeEventListener('leonida:vehicle-storage', this.载具储物监听);
  }

  当前入口(): 经济入口 {
    return this.入口;
  }

  界面可见(): boolean {
    return this.界面.可见();
  }

  打开(): void {
    const 入口 = this.入口;
    if (!入口) return;
    if (入口.类型 === '商店') {
      this.界面.打开商店({ 店名: 取文本(入口.商店.titleKey), 现金: this.现金(), 已持有: this.已持有(), 背包物品: this.背包物品(), 货架: this.货架(入口.商店.id) }, this.商店动作());
    } else if (入口.类型 === '赌场') {
      this.界面.打开赌场({ 现金: this.现金(), 筹码: this.筹码() }, this.赌场动作());
    } else if (入口.类型 === '车库') {
      this.打开车库();
    } else {
      const 动作 = 动物互动动作(入口.动物);
      this.世界()?.动物互动?.(入口.动物.id, 动作);
      return;
    }
    window.dispatchEvent(new Event('leonida:menu-open'));
  }

  打开线上商店(): void {
    this.线上 = true;
    this.界面.打开商店({ 店名: 取文本('主菜单.商店'), 现金: this.现金(), 已持有: this.已持有(), 背包物品: this.背包物品() }, this.线上动作());
    this.清理商店说明();
    window.dispatchEvent(new Event('leonida:menu-open'));
  }

  关闭(): void {
    if (!this.界面.可见()) return;
    this.线上 = false;
    this.界面.关闭();
    window.dispatchEvent(new Event('leonida:menu-close'));
  }

  刷新入口(): void {
    const 位置 = this.读取位置();
    this.位置 = 位置;
    const 商店 = 最近可交易商店(位置);
    const 动物 = 最近可互动动物(位置, this.动物列表());
    let 候选: Array<{ 距离: number; 入口: 经济入口 }> = [];
    if (商店) 候选.push({ 距离: 商店.距离, 入口: { 类型: '商店', 商店: 商店.商店 } });
    if (位置 && 在赌场门口(位置)) 候选.push({ 距离: 赌场距离(位置), 入口: { 类型: '赌场' } });
    if (动物) 候选.push({ 距离: 动物距离(位置, 动物), 入口: { 类型: '动物', 动物 } });
    const 车库 = 位置 ? 最近车库点位(位置.x, 位置.z, 车库参数.存取半径) : null;
    if (车库) 候选.push({ 距离: Math.hypot(位置!.x - 车库.x, 位置!.z - 车库.z), 入口: { 类型: '车库', 车库 } });
    if (商店) 候选 = 候选.filter(项 => 项.入口?.类型 !== '赌场');
    候选.sort((左, 右) => 左.距离 - 右.距离);
    this.入口 = 候选[0]?.入口 ?? null;
    this.掉落物.更新(this.世界()?.掉落物列表?.() ?? []);
    if (this.背包.可见()) this.背包.刷新(this.背包数据());
    if (this.车库界面.可见()) this.车库界面.刷新(this.车库数据(), this.车库动作());
    if (this.改装界面.可见()) this.改装界面.刷新(this.改装数据(), this.改装动作());
    const 文本 = this.入口 && !this.界面.可见() ? 入口提示文本(this.入口, 商店 ? 取文本(商店.商店.titleKey) : '') : '';
    const 节点 = document.getElementById('economy-hint');
    if (节点 && !节点.classList.contains('hidden')) { 节点.textContent = ''; 节点.classList.add('hidden'); }
    if (文本 === this.上次刷新) return;
    this.上次刷新 = 文本;
    const 优先级 = this.入口?.类型 === '动物' ? 动物提示优先级 : 商店提示优先级;
    const 距离 = 候选[0]?.距离;
    window.dispatchEvent(new CustomEvent('leonida:world-hint', { detail: { 来源: 经济提示来源, 提示: 文本 ? { 文本, 按键: 世界交互按键.交互, 优先级, 距离 } : null } }));
  }

  private 可用入口(): 经济入口 {
    if (document.body.classList.contains('game-paused') || document.body.classList.contains('phone-open')) return null;
    for (const 编号 of ['entry-screen', 'auth-screen']) {
      const 节点 = document.getElementById(编号);
      if (节点 && !节点.classList.contains('hidden')) return null;
    }
    for (const 编号 of ['phone-system', 'fullmap-modal', 'settings-panel', 'tutorial-panel', 'social-panel', 'pause-panel', 'death-screen', 'mission-failed']) {
      const 节点 = document.getElementById(编号);
      if (节点 && !节点.classList.contains('hidden')) return null;
    }
    return this.入口;
  }

  private 刷新面板(): void {
    if (this.线上) {
      if (!this.界面.可见()) return;
      this.界面.刷新商店({ 店名: 取文本('主菜单.商店'), 现金: this.现金(), 已持有: this.已持有(), 背包物品: this.背包物品() }, this.线上动作());
      this.清理商店说明();
      return;
    }
    const 入口 = this.入口;
    if (!入口) return;
    if (入口.类型 === '商店') this.界面.刷新商店({ 店名: 取文本(入口.商店.titleKey), 现金: this.现金(), 已持有: this.已持有(), 背包物品: this.背包物品(), 货架: this.货架(入口.商店.id) }, this.商店动作());
    else if (入口.类型 === '赌场') this.界面.刷新赌场({ 现金: this.现金(), 筹码: this.筹码() }, this.赌场动作());
  }

  private 线上动作() {
    return {
      买入: (物品id: string) => {
        this.世界()?.发送动作?.('store:buy', { itemId: 物品id });
        window.setTimeout(() => this.刷新面板(), 200);
      },
      卖出: (物品id: string) => {
        this.世界()?.发送动作?.('store:sell', { itemId: 物品id });
        window.setTimeout(() => this.刷新面板(), 200);
      },
      关闭: () => this.关闭()
    };
  }

  private 清理商店说明(): void {
    document.querySelector('#economy-card .economy-note')?.remove();
  }

  private 商店动作() {
    return {
      买入: (物品id: string) => {
        const 世界 = this.世界();
        if (!世界?.购买物品) return;
        世界.购买物品(物品id);
        window.setTimeout(() => this.刷新面板(), 180);
      },
      卖出: (物品id: string) => {
        const 世界 = this.世界();
        if (!世界?.卖出物品) return;
        世界.卖出物品(物品id);
        window.setTimeout(() => this.刷新面板(), 180);
      },
      关闭: () => this.关闭()
    };
  }

  private 赌场动作() {
    return {
      买入筹码: (金额: number) => {
        const 世界 = this.世界();
        if (!世界?.买入筹码) return;
        世界.买入筹码(金额);
        window.setTimeout(() => this.刷新面板(), 180);
      },
      兑换筹码: (金额: number) => {
        const 世界 = this.世界();
        if (!世界?.兑换筹码) return;
        世界.兑换筹码(金额);
        window.setTimeout(() => this.刷新面板(), 180);
      },
      开局: (游戏id: string, 下注: number) => {
        const 世界 = this.世界();
        if (!世界?.开始赌桌) return;
        世界.开始赌桌(游戏id, 下注);
        window.setTimeout(() => this.刷新面板(), 240);
      },
      关闭: () => this.关闭()
    };
  }

  private 世界(): 世界接口 | null {
    return (window as unknown as 窗口扩展).__leonidaWorld ?? null;
  }

  private 现金(): number {
    return Math.max(0, Math.floor(Number(this.世界()?.现金?.()) || 0));
  }

  private 筹码(): number {
    return Math.max(0, Math.floor(Number(this.世界()?.筹码?.()) || 0));
  }

  private 已持有(): string[] {
    const 列表 = this.世界()?.拥有武器?.();
    return Array.isArray(列表) ? 列表 : [];
  }

  private 背包物品(): string[] {
    const 列表 = this.世界()?.背包物品?.();
    return Array.isArray(列表) ? 列表 : [];
  }

  private 背包数据(): 背包面板数据 {
    const 数据 = this.世界()?.背包快照?.();
    const 基础 = 数据 && Array.isArray(数据.槽) ? 数据 : { 槽: [], 格子上限: 物品栏参数.格子上限, 单格上限: 物品栏参数.单格件数上限, 总件数: 0 };
    const 储物 = this.储物载具 ? this.世界()?.载具储物快照?.() : null;
    return 储物 ? { ...基础, 储物 } : 基础;
  }

  打开车库(): void {
    const 数据 = this.车库数据();
    this.车库界面.打开(数据, this.车库动作());
    window.dispatchEvent(new Event('leonida:menu-open'));
  }

  打开改装(载具id: string, 车型名: string, 车种: 车种): void {
    this.改装载具 = { 载具id, 车型名, 车种 };
    this.改装界面.打开(this.改装数据(), this.改装动作());
    window.dispatchEvent(new Event('leonida:menu-open'));
  }

  private 车库数据(): 车库界面数据 {
    const 数据 = this.世界()?.车库快照?.();
    return 数据 ?? { 现金: this.现金(), 上限: 0, 车位: [] };
  }

  private 改装数据(): 改装界面数据 {
    const 载具 = this.改装载具;
    if (!载具) return { 载具id: '', 车型名: '', 车种: '轿车', 现金: this.现金(), 改装: {} };
    return { ...载具, 现金: this.现金(), 改装: this.世界()?.改装状态?.(载具.载具id) ?? {} };
  }

  private 车库动作(): 车库界面动作 {
    const 世界 = () => this.世界();
    return {
      存车: (载具id) => 世界()?.存车库?.(载具id),
      取车: (载具id) => 世界()?.取车库?.(载具id),
      召唤: (载具id) => 世界()?.召唤载具?.(载具id),
      卖车: (载具id) => 世界()?.卖车?.(载具id),
      投保: (载具id) => 世界()?.投保载具?.(载具id),
      登记: (载具id) => 世界()?.登记载具?.(载具id),
      找回: (载具id) => 世界()?.找回车?.(载具id),
      改装: (载具id, 车型名, 车种) => this.打开改装(载具id, 车型名, 车种),
      关闭: () => { this.车库界面.关闭(); window.dispatchEvent(new Event('leonida:menu-close')); }
    };
  }

  private 改装动作(): 改装界面动作 {
    const 世界 = () => this.世界();
    return {
      安装: (载具id, 类别) => 世界()?.安装改装?.(载具id, 类别),
      拆除: (载具id, 类别) => 世界()?.拆除改装?.(载具id, 类别),
      关闭: () => { this.改装界面.关闭(); window.dispatchEvent(new Event('leonida:menu-close')); }
    };
  }

  private 背包动作(): 背包面板动作 {
    const 世界 = () => this.世界();
    const 项 = (槽位: number) => this.背包数据().槽[槽位];
    const 储物动作 = {
      放入: (载具id: string, 物品id: string, 数量: number) => 世界()?.存入载具?.(载具id, 物品id, 数量),
      取出: (载具id: string, 物品id: string, 数量: number) => 世界()?.取出载具?.(载具id, 物品id, 数量)
    };
    return {
      使用: (槽位: number) => {
        const 选中 = 项(槽位);
        if (选中) 世界()?.使用物品?.(选中.物品id, 槽位);
      },
      丢弃: (槽位: number, 数量: number) => {
        const 选中 = 项(槽位);
        if (选中) 世界()?.丢弃物品?.(选中.物品id, 槽位, 数量);
      },
      拆分: (槽位: number, 数量: number) => {
        const 选中 = 项(槽位);
        if (选中) 世界()?.拆分物品?.(选中.物品id, 槽位, 数量);
      },
      合并: (源槽位: number, _目标槽位: number) => {
        const 选中 = 项(源槽位);
        if (选中) 世界()?.合并物品?.(选中.物品id, 源槽位);
      },
      关闭: () => { if (this.储物载具) this.关闭载具储物(); else this.背包.关闭(); },
      储物: 储物动作
    };
  }

  private 货架(商店id: string): Array<{ id: string; 剩余: number; 限购: number | null; 已购: number }> {
    const 列表 = this.世界()?.商店货架?.(商店id);
    return Array.isArray(列表) ? 列表 : [];
  }

  private 动物列表(): 动物目标[] {
    const 列表 = this.世界()?.动物列表?.();
    return Array.isArray(列表) ? 列表 : [];
  }

  private 读取位置(): { x: number; z: number } | null {
    const 实体 = (window as unknown as 窗口扩展).__game?.controllerManager?.getActiveEntity?.();
    const 位置 = 实体?.position;
    if (!位置 || !Number.isFinite(位置.x) || !Number.isFinite(位置.z)) return this.位置;
    return { x: Number(位置.x), z: Number(位置.z) };
  }
}
