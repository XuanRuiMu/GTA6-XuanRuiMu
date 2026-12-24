import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { 经济界面 } from '../../client/ui/经济界面.js';
import {
  经济状态,
  订阅经济状态,
  打开商店状态,
  打开赌场状态,
  刷新商店状态,
  刷新赌场状态,
  关闭经济状态,
  设置经济提示,
  设置经济商店标签,
  设置经济商店说明,
  标记经济首次打开已挂载,
  标记经济内层已挂载
} from '../../client/ui/界面/经济/经济状态.js';

const 项目根 = fileURLToPath(new URL('../../', import.meta.url));
const 读 = (相对: string): string => readFileSync(`${项目根}${相对}`, 'utf8').replace(/\r\n/g, '\n');

type 假壳 = {
  层: { classList: { add(名: string): void; remove(名: string): void; contains(名: string): boolean } };
  卡片: { dataset: Record<string, string>; 子节点: unknown[]; replaceChildren(...子: unknown[]): void; querySelector(): null };
  类: Set<string>;
  卡片子节点: unknown[];
};

function 建假壳(): 假壳 {
  const 类 = new Set<string>(['economy-panel', 'hidden']);
  const 卡片子节点: unknown[] = [];
  const 层 = {
    classList: {
      add: (名: string) => { 类.add(名); },
      remove: (名: string) => { 类.delete(名); },
      contains: (名: string) => 类.has(名)
    }
  };
  const 卡片 = {
    dataset: {} as Record<string, string>,
    子节点: 卡片子节点,
    replaceChildren: (...子: unknown[]) => { 卡片子节点.length = 0; 卡片子节点.push(...子); },
    querySelector: () => null
  };
  return { 层, 卡片, 类, 卡片子节点 };
}

function 安装环境(壳: 假壳): { 还原(): void; 定时器: Map<number, () => void> } {
  const 原文档 = (globalThis as { document?: unknown }).document;
  const 原窗口 = (globalThis as { window?: unknown }).window;
  const 定时器 = new Map<number, () => void>();
  let 序号 = 0;
  (globalThis as { document?: unknown }).document = {
    getElementById: (编号: string) => 编号 === 'economy-panel' ? 壳.层 : 编号 === 'economy-card' ? 壳.卡片 : null
  };
  (globalThis as { window?: unknown }).window = {
    setTimeout: (回调: () => void) => {
      序号 += 1;
      const 编号 = 序号;
      定时器.set(编号, () => { 定时器.delete(编号); 回调(); });
      return 编号;
    },
    clearTimeout: (编号: number) => { 定时器.delete(编号); }
  };
  return {
    定时器,
    还原: () => {
      if (原文档 === undefined) delete (globalThis as { document?: unknown }).document;
      else (globalThis as { document?: unknown }).document = 原文档;
      if (原窗口 === undefined) delete (globalThis as { window?: unknown }).window;
      else (globalThis as { window?: unknown }).window = 原窗口;
    }
  };
}

const 商店数据 = { 店名: '便利店', 现金: 1200, 已持有: ['pistol'], 背包物品: ['apple'], 货架: [{ id: 'pistolAmmo', 剩余: 3, 限购: 2, 已购: 0 }] };
const 商店动作 = { 买入: () => {}, 卖出: () => {}, 关闭: () => {} };
const 赌场数据 = { 现金: 800, 筹码: 200 };
const 赌场动作 = { 买入筹码: () => {}, 兑换筹码: () => {}, 开局: () => {}, 关闭: () => {} };

test('经济界面_关闭只写store与hidden且不清空卡片', () => {
  const 源 = 读('client/ui/经济界面.ts');
  const 起 = 源.indexOf('  关闭(): void {');
  assert.ok(起 >= 0, '找不到 关闭()');
  const 止 = 源.indexOf('\n  }', 起);
  const 段 = 源.slice(起, 止 + 4);
  assert.equal(段.includes('replaceChildren'), false, '关闭() 不得调用 replaceChildren');
  assert.equal(段.includes('innerHTML'), false, '关闭() 不得写 innerHTML');
  assert.ok(段.includes('关闭经济状态()'), '关闭() 必须写 store 关闭状态');
  assert.ok(段.includes("classList.add('hidden')"), '关闭() 必须隐藏壳');
  assert.equal(源.includes('渲染商店节点'), false, '商店节点由 Vue 内层渲染');
  assert.equal(源.includes('渲染赌场节点'), false, '赌场节点由 Vue 内层渲染');
  assert.equal(源.includes('dataset.界面'), false, '刷新不得读 卡片.dataset.界面');
  assert.equal(源.includes('建消息节点'), false, '消息节点由 Vue 内层渲染');
});

test('经济界面_打开关闭再打开卡片内容恢复且内层不销毁', () => {
  const 壳 = 建假壳();
  const 环境 = 安装环境(壳);
  try {
    经济状态.首次打开已挂载 = false;
    经济状态.模式 = '关闭';
    经济状态.商店数据 = null;
    经济状态.商店动作 = null;
    经济状态.赌场数据 = null;
    经济状态.赌场动作 = null;
    经济状态.提示文字 = '';
    const 界面 = new 经济界面();
    界面.启动();
    assert.equal(界面.可见(), false);
    界面.打开商店(商店数据, 商店动作);
    assert.equal(界面.可见(), true);
    assert.equal(经济状态.模式, '商店');
    assert.equal(经济状态.商店数据, 商店数据);
    assert.equal(经济状态.商店动作, 商店动作);
    assert.equal(经济状态.商店标签, '买入');
    assert.equal(经济状态.首次打开已挂载, true);
    壳.卡片子节点.push('商店内容');
    界面.关闭();
    assert.equal(界面.可见(), false);
    assert.equal(经济状态.模式, '关闭');
    assert.equal(经济状态.商店数据, null);
    assert.equal(经济状态.首次打开已挂载, true, '关闭不得销毁异步内层门控');
    assert.deepEqual(壳.卡片子节点, ['商店内容'], '关闭不得清空 #economy-card 子节点');
    const 新数据 = { ...商店数据, 现金: 900 };
    界面.打开商店(新数据, 商店动作);
    assert.equal(界面.可见(), true);
    assert.equal(经济状态.模式, '商店');
    assert.equal(经济状态.商店数据, 新数据);
    assert.equal(经济状态.商店标签, '买入');
    assert.deepEqual(壳.卡片子节点, ['商店内容'], '再打开不得重建或销毁内层');
  } finally {
    环境.还原();
  }
});

test('经济界面_刷新按store模式分流且不读卡片dataset', () => {
  const 壳 = 建假壳();
  const 环境 = 安装环境(壳);
  try {
    const 界面 = new 经济界面();
    界面.启动();
    界面.打开商店(商店数据, 商店动作);
    const 新商店 = { ...商店数据, 现金: 500 };
    界面.刷新商店(新商店, 商店动作);
    assert.equal(经济状态.商店数据, 新商店);
    界面.刷新赌场(赌场数据, 赌场动作);
    assert.equal(经济状态.模式, '商店', '商店模式不得被刷新赌场改掉');
    assert.equal(经济状态.赌场数据, null);
    界面.打开赌场(赌场数据, 赌场动作);
    assert.equal(经济状态.模式, '赌场');
    assert.equal(经济状态.商店数据, null);
    assert.equal(经济状态.赌场数据, 赌场数据);
    const 新赌场 = { 现金: 300, 筹码: 100 };
    界面.刷新赌场(新赌场, 赌场动作);
    assert.equal(经济状态.赌场数据, 新赌场);
    界面.刷新商店(新商店, 商店动作);
    assert.equal(经济状态.模式, '赌场', '赌场模式不得被刷新商店改掉');
    assert.equal(经济状态.商店数据, null);
  } finally {
    环境.还原();
  }
});

test('经济状态_提示写store并2.8秒自动清除', () => {
  const 壳 = 建假壳();
  const 环境 = 安装环境(壳);
  try {
    const 界面 = new 经济界面();
    界面.启动();
    界面.打开赌场(赌场数据, 赌场动作);
    设置经济提示('筹码不足');
    assert.equal(经济状态.提示文字, '筹码不足');
    assert.equal(环境.定时器.size, 1, '设置提示必须挂 2800ms 定时器');
    for (const 回调 of [...环境.定时器.values()]) 回调();
    assert.equal(经济状态.提示文字, '', '2.8 秒后提示必须自动清空');
    assert.equal(环境.定时器.size, 0);
    设置经济提示('金额无效');
    assert.equal(经济状态.提示文字, '金额无效');
    设置经济提示('现金不足');
    assert.equal(环境.定时器.size, 1, '新提示必须重置旧定时器');
    for (const 回调 of [...环境.定时器.values()]) 回调();
    assert.equal(经济状态.提示文字, '');
    设置经济提示('赢 $100');
    assert.equal(环境.定时器.size, 1);
    界面.关闭();
    assert.equal(经济状态.提示文字, '');
    assert.equal(环境.定时器.size, 0, '关闭必须清掉提示计时器');
    const 界面源 = 读('client/ui/经济界面.ts');
    assert.equal(界面源.includes('提示计时'), false, '经济界面不得再持有提示计时器');
    const 提示段 = 界面源.slice(界面源.indexOf('  提示(文字: string): void {'), 界面源.indexOf('\n  }', 界面源.indexOf('  提示(文字: string): void {')) + 4);
    assert.equal(提示段.includes('setTimeout'), false, '经济界面.提示 不得再自建定时器');
    assert.ok(提示段.includes('设置经济提示(文字)'), '经济界面.提示 必须委托 store');
    const 状态源 = 读('client/ui/界面/经济/经济状态.ts');
    const 设置段 = 状态源.slice(状态源.indexOf('export function 设置经济提示('), 状态源.indexOf('export function 设置经济商店说明('));
    assert.ok(设置段.includes('window.setTimeout'), 'store 设置经济提示 必须自建定时器');
    assert.ok(设置段.includes('2800'), 'store 提示定时必须为 2800ms');
    assert.ok(设置段.includes('清提示计时()'), 'store 设置经济提示 必须先清旧定时器');
  } finally {
    环境.还原();
  }
});

test('经济状态_store通知与首次打开门控', () => {
  let 次数 = 0;
  const 取消 = 订阅经济状态(() => { 次数 += 1; });
  try {
    经济状态.首次打开已挂载 = false;
    经济状态.模式 = '关闭';
    经济状态.商店数据 = null;
    经济状态.商店动作 = null;
    经济状态.赌场数据 = null;
    经济状态.赌场动作 = null;
    经济状态.提示文字 = '';
    经济状态.商店说明可见 = true;
    经济状态.商店标签 = '买入';
    标记经济首次打开已挂载();
    assert.equal(经济状态.首次打开已挂载, true);
    assert.equal(次数, 1);
    标记经济首次打开已挂载();
    assert.equal(次数, 1, '重复标记不得重复通知');
    设置经济商店标签('卖出');
    assert.equal(经济状态.商店标签, '卖出');
    设置经济商店标签('卖出');
    assert.equal(次数, 2, '同值设置不得重复通知');
    设置经济提示('现金不足');
    assert.equal(经济状态.提示文字, '现金不足');
    设置经济提示('现金不足');
    assert.equal(次数, 3);
    设置经济商店说明(false);
    assert.equal(经济状态.商店说明可见, false);
    打开商店状态(商店数据, 商店动作);
    assert.equal(经济状态.模式, '商店');
    assert.equal(经济状态.商店标签, '买入');
    assert.equal(经济状态.商店说明可见, true);
    assert.equal(刷新商店状态(商店数据, 商店动作), true);
    assert.equal(刷新赌场状态(赌场数据, 赌场动作), false);
    打开赌场状态(赌场数据, 赌场动作);
    assert.equal(经济状态.模式, '赌场');
    assert.equal(刷新赌场状态(赌场数据, 赌场动作), true);
    assert.equal(刷新商店状态(商店数据, 商店动作), false);
    关闭经济状态();
    assert.equal(经济状态.模式, '关闭');
    assert.equal(经济状态.首次打开已挂载, true, '关闭后内层门控保持已挂载');
  } finally {
    取消();
  }
});

test('经济状态_不依赖vue且异步内层按store渲染', () => {
  const 状态源 = 读('client/ui/界面/经济/经济状态.ts');
  assert.equal(状态源.includes('vue'), false, '经济状态不得 import vue');
  const 面板 = 读('client/ui/界面/经济/界面经济面板.vue');
  assert.ok(面板.includes("import 商店 from './商店.vue';"));
  assert.ok(面板.includes("import 赌场 from './赌场.vue';"));
  assert.ok(面板.includes('StorePanel'));
  assert.ok(面板.includes('CasinoPanel'));
  assert.ok(面板.includes('economy-message'));
  assert.ok(面板.includes('经济状态.模式'));
  assert.ok(面板.includes('经济状态.提示文字'));
  const 商店 = 读('client/ui/界面/经济/商店.vue');
  for (const 标记 of ['economy-head', 'economy-title', 'economy-cash', 'economy-close', 'economy-tabs', 'role="tablist"', 'aria-selected', 'economy-list', 'economy-row', 'economy-name', 'economy-tag', 'economy-price', 'economy-action', 'economy-note', '经济.商店说明', '经济.售罄', '经济.已达限购', '经济.持有中', '经济.未持有']) {
    assert.ok(商店.includes(标记), `商店.vue 缺 ${标记}`);
  }
  assert.ok(商店.includes('设置经济商店标签'));
  assert.ok(商店.includes('经济状态.商店说明可见'));
  const 赌场 = 读('client/ui/界面/经济/赌场.vue');
  for (const 标记 of ['economy-head', 'economy-cash', 'economy-chips', 'economy-close', 'economy-exchange', 'economy-chip-buy', 'economy-chip-cashout', 'economy-chip-buy-action', 'economy-chip-cashout-action', 'economy-tables', 'data-game', 'data-赌桌下注', 'economy-play', 'economy-note', '经济.赌场说明', '经济.未开放', '经济.开始']) {
    assert.ok(赌场.includes(标记), `赌场.vue 缺 ${标记}`);
  }
  assert.ok(赌场.includes('设置经济提示'));
  assert.ok(赌场.includes('筹码买入判定'));
  assert.ok(赌场.includes('筹码兑换判定'));
  assert.ok(赌场.includes('赌桌判定'));
});

test('经济界面_界面根同步壳与异步内层门控', () => {
  const 根 = 读('client/ui/界面/界面根.vue');
  assert.equal((根.match(/id="economy-panel"/g) ?? []).length, 1, '#economy-panel 必须唯一');
  assert.equal((根.match(/id="economy-card"/g) ?? []).length, 1, '#economy-card 必须唯一');
  assert.ok(根.includes("defineAsyncComponent(() => import('./经济/界面经济面板.vue'))"), '经济内层必须异步加载');
  assert.ok(根.includes('v-if="经济首次打开已挂载"'), '经济内层必须由首次打开门控');
  assert.equal(根.includes("from './经济/界面经济面板.vue'"), false, '界面根不得静态 import 经济内层');
  assert.ok(根.includes("from './经济/经济状态.js'"));
  assert.ok(根.includes('订阅经济状态'));
  assert.ok(根.includes('经济内层已挂载'), '界面根必须跟踪内层挂载态');
  assert.ok(根.includes(':aria-busy="经济首次打开已挂载 && !经济内层已挂载 ? \'true\' : undefined"'), '首次打开加载中必须标 aria-busy');
  assert.ok(根.includes('class="economy-skeleton"'), '首次打开加载中必须显示骨架');
  assert.ok(根.includes('v-if="经济首次打开已挂载 && !经济内层已挂载"'), '骨架必须在内层挂载后移除');
  const 面板 = 读('client/ui/界面/经济/界面经济面板.vue');
  assert.ok(面板.includes('onMounted'), '异步内层必须在挂载后回报');
  assert.ok(面板.includes('标记经济内层已挂载()'), '异步内层必须调用 标记经济内层已挂载');
  const 玩法 = 读('client/ui/gameplay.css');
  assert.ok(玩法.includes('.economy-skeleton {'), 'gameplay.css 必须提供骨架样式');
  assert.ok(玩法.includes('.economy-skeleton span {'), 'gameplay.css 必须提供骨架条样式');
  assert.equal(根.includes('reka-ui'), false, '界面根不得引入 reka-ui');
  assert.equal(根.includes('@animate-ui/vue'), false, '界面根不得引入 @animate-ui/vue');
});

test('经济状态_内层挂载标记只通知一次', () => {
  let 次数 = 0;
  const 取消 = 订阅经济状态(() => { 次数 += 1; });
  try {
    经济状态.内层已挂载 = false;
    标记经济内层已挂载();
    assert.equal(经济状态.内层已挂载, true);
    assert.equal(次数, 1);
    标记经济内层已挂载();
    assert.equal(次数, 1, '重复标记不得重复通知');
  } finally {
    取消();
  }
});

test('经济界面_样式令牌化与四十四像素命中区', () => {
  const 玩法 = 读('client/ui/gameplay.css');
  const 面板起 = 玩法.indexOf('.economy-panel {');
  assert.ok(面板起 >= 0, 'gameplay.css 缺 .economy-panel');
  const 面板 = 玩法.slice(面板起, 玩法.indexOf('}', 面板起) + 1);
  assert.ok(面板.includes('pointer-events: auto'), '.economy-panel 必须恢复 pointer-events');
  for (const 选择器 of ['.economy-close {', '.economy-tab {', '.economy-action {', '.economy-amount {']) {
    const 起 = 玩法.indexOf(选择器);
    assert.ok(起 >= 0, `gameplay.css 缺 ${选择器}`);
    const 块 = 玩法.slice(起, 玩法.indexOf('}', 起) + 1);
    const 高 = /min-height:\s*([\d.]+)px/.exec(块);
    assert.ok(高 && Number(高[1]) >= 44, `${选择器} min-height 不足 44px`);
  }
  const 背包 = 读('client/ui/背包界面.css');
  assert.equal(/#[0-9a-fA-F]{3,8}\b|rgba?\([^)]*\)/.test(背包), false, '背包界面.css 仍有裸色');
  assert.ok(背包.includes('var(--外观-'), '背包界面.css 未使用外观令牌');
  const 储物起 = 背包.indexOf('.inventory-storage-action {');
  assert.ok(储物起 >= 0, '背包界面.css 缺 .inventory-storage-action');
  const 储物 = 背包.slice(储物起, 背包.indexOf('}', 储物起) + 1);
  assert.ok(/min-height:\s*44px/.test(储物), '.inventory-storage-action 必须 44px');
});
