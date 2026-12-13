import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { 构建轮盘视图, 武器轮盘, 轮盘容器id, 轮盘时间缩放事件 } from '../../client/ui/武器轮盘.js';
import { 取文本 } from '../../client/locales/index.js';
import { 双持HUD, 双持HUD容器id, 双持视图 } from '../../client/ui/双持HUD.js';
import { 武器顺序 } from '../../shared/domain/武器定义.js';
import { 轮盘参数, 轮盘槽位类别表, 槽位角度 } from '../../shared/domain/轮盘几何.js';

const 读 = (相对: string) => readFileSync(new URL(`../../${相对}`, import.meta.url), 'utf8');
const 全拥有 = Object.fromEntries(武器顺序.map(编号 => [编号, true])) as Record<string, unknown>;

test('轮盘视图_固定八槽一次显示且长枪只有两把', () => {
  const 视图 = 构建轮盘视图({
    页签: '投掷物',
    拥有表: 全拥有,
    武器数据: { pistol: { magazine: 12, reserve: 24 }, rifle: { magazine: 30, reserve: 90 }, grenade: { magazine: 1, reserve: 3 } },
    当前武器: 'rifle'
  });
  assert.equal(视图.页签, '武器');
  assert.deepEqual([...视图.页签列表], ['武器']);
  assert.equal(视图.槽位.length, 轮盘参数.槽位数);
  assert.deepEqual(视图.槽位.map(项 => 项.类别), [...轮盘槽位类别表]);
  assert.deepEqual(视图.槽位.map(项 => 项.武器), ['fists', 'pistol', 'smg', 'rifle', 'shotgun', null, 'grenade', null]);
  assert.equal(视图.选中, 3);
  assert.equal(视图.槽位[3].选中, true);
  assert.equal(视图.槽位[3].拥有, true);
  assert.equal(视图.槽位[3].弹匣, '30');
  assert.equal(视图.槽位[3].备弹, '/ 90');
  assert.equal(视图.槽位[5].拥有, false);
  assert.equal(视图.槽位[5].名称, '');
  assert.equal(视图.槽位[7].武器, null);
  assert.deepEqual(视图.携行.长枪, ['rifle', 'shotgun']);
  assert.equal(视图.中心弹匣, '30 / 90');
  assert.deepEqual(视图.长枪, [{ 武器: 'rifle', 位置: '手持' }, { 武器: 'shotgun', 位置: '背带' }]);
});

test('轮盘视图_当前狙击枪时也只带两把长枪', () => {
  const 视图 = 构建轮盘视图({ 页签: '武器', 拥有表: 全拥有, 当前武器: 'sniper' });
  assert.deepEqual(视图.携行.长枪, ['sniper', 'shotgun']);
  assert.equal(视图.槽位[3].武器, 'sniper');
  assert.equal(视图.槽位[4].武器, 'shotgun');
  assert.equal(视图.槽位.some(项 => 项.武器 === 'rifle'), false);
  assert.equal(视图.选中, 3);
});

test('轮盘视图_只有空手时其余七格全空且选中空手', () => {
  const 视图 = 构建轮盘视图({ 拥有表: { fists: true }, 当前武器: 'fists' });
  assert.equal(视图.槽位[0].武器, 'fists');
  assert.equal(视图.槽位[0].拥有, true);
  assert.ok(视图.槽位[0].名称.length > 0);
  for (let 索引 = 1; 索引 < 8; 索引++) {
    assert.equal(视图.槽位[索引].武器, null);
    assert.equal(视图.槽位[索引].拥有, false);
    assert.equal(视图.槽位[索引].名称, '');
    assert.equal(视图.槽位[索引].弹匣, '');
  }
  assert.equal(视图.选中, 0);
  assert.equal(视图.中心弹匣, '');
  assert.deepEqual(视图.长枪, []);
});

test('轮盘视图_显式携行配置接管槽位且非法值退化为默认', () => {
  const 视图 = 构建轮盘视图({
    拥有表: 全拥有,
    当前武器: 'smg',
    携行: { 空手: ['fists'], 手枪: ['smg'], 长枪: ['sniper'], 近战: ['rifle'], 爆炸物: [], 装备: ['pistol'] }
  });
  assert.deepEqual(视图.槽位.map(项 => 项.武器), ['fists', 'smg', null, 'sniper', null, null, null, null]);
  assert.equal(视图.选中, 1);
  assert.equal(视图.携行.长枪?.length, 1);
  const 退化 = 构建轮盘视图({ 拥有表: 全拥有, 携行: '坏配置', 当前武器: 'nope', 选中索引: Number.NaN });
  assert.deepEqual(退化.槽位.map(项 => 项.武器).slice(0, 5), ['fists', 'pistol', 'smg', 'shotgun', 'rifle']);
  assert.equal(退化.选中, 0, '当前武器不在携行里时自动选中第一把已携行武器');
  const 陈旧 = 构建轮盘视图({ 拥有表: { fists: true, pistol: true }, 当前武器: 'pistol', 选中索引: 3 });
  assert.equal(陈旧.选中, 1, '选到已空掉的槽位时回退到当前武器');
  const 全空 = 构建轮盘视图({ 拥有表: {}, 当前武器: 'pistol', 选中索引: 5 });
  assert.equal(全空.选中, 0, '只剩空手时也要有选中');
});

test('轮盘视图_八个方位与几何表同源', () => {
  const 视图 = 构建轮盘视图({ 拥有表: 全拥有, 当前武器: 'fists', 选中索引: 0 });
  for (const 槽 of 视图.槽位) {
    const 弧度 = 槽位角度(槽.索引) * Math.PI / 180 - Math.PI / 2;
    assert.ok(Math.abs(槽.方位.横 - Math.cos(弧度)) < 1e-9);
    assert.ok(Math.abs(槽.方位.纵 - Math.sin(弧度)) < 1e-9);
  }
});

test('轮盘源码_只吃主题令牌且用矩形卡片径向布局', () => {
  const 源码 = 读('client/ui/武器轮盘.ts');
  assert.ok(源码.includes('radial-gradient'), '必须是环形径向布局');
  assert.ok(源码.includes('border-radius:50%'));
  assert.ok(源码.includes('border-radius:12px'), '格子必须是圆角矩形而不是圆形');
  assert.ok(源码.includes('var(--外观-'));
  assert.equal(/#[0-9a-fA-F]{6}/.test(源码), false, '轮盘不得写死十六进制颜色');
  assert.ok(源码.includes('requestAnimationFrame'), '手柄必须逐帧轮询');
  assert.ok(源码.includes('leonida:time-scale'), '打开轮盘必须发出时间减速事件');
  assert.ok(源码.includes('根.id = 轮盘容器id'), '必须复用既有 weapon-wheel 容器以维持面板放行语义');
  assert.equal(/leonida-wheel-tabs|页签文案|切页签/.test(源码), false, '不得保留两页签残骸');
});

test('轮盘接线_世界客户端仍用旧入口且服务端装备消息不变', () => {
  const 源码 = 读('client/gameplay/世界客户端.ts');
  assert.ok(源码.includes('new 武器轮盘('));
  assert.ok(源码.includes("this.发送('weapon:equip', { weaponId: 武器 })"));
  assert.ok(源码.includes('this.轮盘.打开(this.轮盘数据())'));
});

test('轮盘DOM_真实挂载八格且键盘确认取消发事件', () => {
  const 环境 = 装假环境();
  try {
    const 选择: string[] = [];
    const 可见性: Array<readonly { 武器: string; 位置: string }[]> = [];
    let 取消次数 = 0;
    const 轮盘 = new 武器轮盘({ 选择: 武器 => 选择.push(武器), 取消: () => { 取消次数 += 1; }, 可见性: 值 => 可见性.push(值) });
    轮盘.打开({
      拥有表: 全拥有,
      武器数据: { rifle: { magazine: 30, reserve: 90 } },
      当前武器: 'rifle'
    });
    assert.equal(轮盘.可见(), true);
    const 根 = 按id找(轮盘容器id);
    assert.ok(根, '容器必须挂到 body');
    assert.equal(根?.hidden, false);
    assert.equal(根?.style.display, 'grid');
    const 槽们 = 全找(根!, 子 => 子.dataset.slot !== undefined);
    assert.equal(槽们.length, 8);
    assert.deepEqual(槽们.map(项 => 项.dataset.category), [...轮盘槽位类别表]);
    assert.deepEqual(槽们.map(项 => 项.dataset.weapon), ['fists', 'pistol', 'smg', 'rifle', 'shotgun', '', 'grenade', '']);
    assert.deepEqual(槽们.map(项 => 项.dataset.owned), ['1', '1', '1', '1', '1', '0', '1', '0']);
    assert.deepEqual(槽们.map(项 => 项.dataset.empty), ['0', '0', '0', '0', '0', '1', '0', '1']);
    assert.equal(槽们[3].getAttribute('aria-disabled'), 'false');
    assert.equal(槽们[5].getAttribute('aria-disabled'), 'true');
    assert.equal(槽们[5].getAttribute('title'), 取文本('战斗.轮盘.未拥有'));
    assert.equal(槽们[5].style.borderStyle, 'dashed', '空槽必须有明确虚线样式');
    assert.equal(槽们[3].style.borderStyle, 'solid');
    const 步枪格 = 槽们[3];
    assert.equal(步枪格.dataset.active, '1');
    assert.equal(全找(步枪格, 子 => 子.dataset.wheelBackup !== undefined)[0]?.textContent, '+1');
    assert.equal(全找(槽们[5], 子 => 子.dataset.wheelBackup !== undefined)[0]?.textContent, '');
    assert.equal(全找(步枪格, 子 => 子.dataset.wheelName !== undefined)[0]?.textContent, 取文本('武器.突击步枪'));
    assert.equal(全找(步枪格, 子 => 子.dataset.wheelSlotAmmo !== undefined)[0]?.textContent, '30 / 90');
    assert.equal(全找(根!, 子 => 子.dataset.wheelCenter !== undefined)[0]?.textContent, 取文本('武器.突击步枪'));
    assert.equal(全找(根!, 子 => 子.className.includes('leonida-wheel-tabs')).length, 0);
    assert.deepEqual(可见性[0], [{ 武器: 'rifle', 位置: '手持' }, { 武器: 'shotgun', 位置: '背带' }]);
    轮盘.按键({ code: 'ArrowRight', preventDefault() {} } as unknown as KeyboardEvent);
    assert.equal(轮盘.当前选中(), 4);
    轮盘.确认();
    assert.deepEqual(选择, ['shotgun']);
    assert.equal(轮盘.可见(), false);
    assert.equal(根?.style.display, 'none');
    assert.ok(根?.classList.contains('hidden'));
    assert.deepEqual(可见性[可见性.length - 1], [], '关闭轮盘必须把长枪可见性回调复位');

    轮盘.打开({ 拥有表: 全拥有, 当前武器: 'rifle' });
    轮盘.按键({ code: 'Tab', preventDefault() {} } as unknown as KeyboardEvent);
    assert.equal(轮盘.可见(), true, '按住 Tab 的重复键不能提前关闭轮盘');
    轮盘.按键({ code: 'Escape', preventDefault() {} } as unknown as KeyboardEvent);
    assert.equal(轮盘.可见(), false);
    assert.equal(取消次数, 1);
    assert.deepEqual(环境.派发事件.filter(项 => 项.type === 轮盘时间缩放事件).map(项 => 项.detail?.值), [0.25, 1, 0.25, 1]);
    轮盘.销毁();
    assert.deepEqual(可见性[可见性.length - 1], []);
    assert.equal(按id找(轮盘容器id), null);
  } finally {
    卸假环境();
  }
});

test('轮盘键盘_跳过空槽并可用R换入后备长枪', () => {
  装假环境();
  try {
    const 选择: string[] = [];
    const 轮盘 = new 武器轮盘({ 选择: 武器 => 选择.push(武器) });
    轮盘.打开({ 拥有表: 全拥有, 武器数据: { rifle: { magazine: 30, reserve: 90 }, sniper: { magazine: 5, reserve: 15 } }, 当前武器: 'rifle' });
    assert.equal(轮盘.当前选中(), 3);
    轮盘.按键({ code: 'KeyR', preventDefault() {} } as unknown as KeyboardEvent);
    assert.equal(轮盘.当前选中(), 3);
    const 根 = 按id找(轮盘容器id)!;
    const 槽们 = 全找(根, 子 => 子.dataset.slot !== undefined);
    assert.equal(槽们[3].dataset.weapon, 'sniper');
    assert.equal(槽们[4].dataset.weapon, 'shotgun');
    assert.equal(全找(槽们[4], 子 => 子.dataset.wheelBackup !== undefined)[0]?.textContent, '+1');
    轮盘.确认();
    assert.deepEqual(选择, ['sniper']);

    轮盘.打开({ 拥有表: { fists: true, pistol: true }, 当前武器: 'pistol' });
    assert.equal(轮盘.当前选中(), 1);
    轮盘.按键({ code: 'ArrowRight', preventDefault() {} } as unknown as KeyboardEvent);
    assert.equal(轮盘.当前选中(), 0, '键盘必须跳过所有空槽');
    轮盘.按键({ code: 'ArrowLeft', preventDefault() {} } as unknown as KeyboardEvent);
    assert.equal(轮盘.当前选中(), 1, '反向也必须跳过空槽');
    轮盘.销毁();
  } finally {
    卸假环境();
  }
});

test('轮盘生命周期_回调抛错与窗口失焦都关闭并恢复时间', () => {
  const 环境 = 装假环境();
  try {
    const 轮盘 = new 武器轮盘({ 选择: () => { throw new Error('发送炸了'); } });
    轮盘.打开({ 拥有表: 全拥有, 当前武器: 'rifle' });
    assert.throws(() => 轮盘.确认(), /发送炸了/);
    assert.equal(轮盘.可见(), false);
    assert.deepEqual(环境.派发事件.filter(项 => 项.type === 轮盘时间缩放事件).map(项 => 项.detail?.值), [0.25, 1]);

    轮盘.打开({ 拥有表: 全拥有, 当前武器: 'rifle' });
    环境.派发('blur');
    assert.equal(轮盘.可见(), false);
    assert.deepEqual(环境.派发事件.filter(项 => 项.type === 轮盘时间缩放事件).map(项 => 项.detail?.值), [0.25, 1, 0.25, 1]);
    轮盘.销毁();
  } finally {
    卸假环境();
  }
});

test('轮盘指针_空槽不可选中且拖到空槽保持原选中', () => {
  装假环境();
  try {
    const 轮盘 = new 武器轮盘({});
    轮盘.打开({ 拥有表: 全拥有, 当前武器: 'rifle' });
    const 方向 = (索引: number) => {
      const 弧度 = 索引 * 45 * Math.PI / 180;
      return { x: Math.sin(弧度) * 240, y: -Math.cos(弧度) * 240 };
    };
    assert.equal(轮盘.当前选中(), 3);
    轮盘.应用方向(方向(4));
    assert.equal(轮盘.当前选中(), 4);
    轮盘.应用方向(方向(5));
    assert.equal(轮盘.当前选中(), 4, '指针不能停在近战空槽');
    轮盘.应用方向(方向(7));
    assert.equal(轮盘.当前选中(), 4, '指针不能停在装备空槽');
    轮盘.应用方向(方向(6));
    assert.equal(轮盘.当前选中(), 6);
    轮盘.销毁();
  } finally {
    卸假环境();
  }
});

test('轮盘换装_有回调时只发请求不本地改携行且选择带出携行', () => {
  装假环境();
  try {
    const 请求: Array<{ 类别: string; 旧武器: string | null; 新武器: string }> = [];
    const 选择: Array<{ 武器: string; 携行?: { 长枪?: readonly string[] } }> = [];
    const 轮盘 = new 武器轮盘({ 换装: 值 => 请求.push(值), 选择: (武器, 携行) => 选择.push({ 武器, 携行 }) });
    轮盘.打开({ 拥有表: 全拥有, 当前武器: 'rifle' });
    轮盘.按键({ code: 'KeyR', preventDefault() {} } as unknown as KeyboardEvent);
    assert.deepEqual(请求, [{ 类别: '长枪', 旧武器: 'rifle', 新武器: 'sniper' }]);
    const 根 = 按id找(轮盘容器id)!;
    const 槽们 = 全找(根, 子 => 子.dataset.slot !== undefined);
    assert.equal(槽们[3].dataset.weapon, 'rifle', '请求式换装不得在本地伪造携行');
    轮盘.确认();
    assert.equal(选择[0]?.武器, 'rifle');
    assert.deepEqual(选择[0]?.携行?.长枪, ['rifle', 'shotgun']);

    const 本地 = new 武器轮盘({ 选择: (武器, 携行) => 选择.push({ 武器, 携行 }) });
    本地.打开({ 拥有表: 全拥有, 当前武器: 'rifle' });
    本地.按键({ code: 'KeyR', preventDefault() {} } as unknown as KeyboardEvent);
    本地.确认();
    assert.equal(选择[1]?.武器, 'sniper');
    assert.deepEqual(选择[1]?.携行?.长枪, ['sniper', 'shotgun']);
    轮盘.销毁();
    本地.销毁();
  } finally {
    卸假环境();
  }
});

test('双持HUD_独立副手时隐藏共用弹池文案', () => {
  装假环境();
  try {
    const HUD = new 双持HUD();
    HUD.更新(双持视图({
      weapon: 'pistol',
      weapons: { pistol: { magazine: 12, reserve: 48 } },
      双持: true,
      主动手: '右',
      副手: { 武器id: 'pistol', magazine: 5, reserve: 7 }
    }));
    const 根 = 按id找(双持HUD容器id);
    assert.ok(根);
    const 共用 = 全找(根!, 子 => 子.className === 'dual-shared')[0];
    assert.ok(共用);
    assert.equal(共用?.style.display, 'none');
    HUD.更新(双持视图({ weapon: 'pistol', weapons: { pistol: { magazine: 12, reserve: 48 } }, 双持: true, 主动手: '右' }));
    assert.equal(共用?.style.display, 'block');
    HUD.销毁();
    assert.equal(按id找(双持HUD容器id), null);
  } finally {
    卸假环境();
  }
});

class 假类表 {
  集 = new Set<string>();
  add(名: string) { this.集.add(名); }
  remove(名: string) { this.集.delete(名); }
  contains(名: string) { return this.集.has(名); }
}

class 假元素 {}

class 假节点 extends 假元素 {
  tagName: string;
  style: Record<string, unknown> = {};
  dataset: Record<string, string> = {};
  className = '';
  id = '';
  hidden = false;
  textContent = '';
  innerHTML = '';
  classList = new 假类表();
  children: 假节点[] = [];
  parent: 假节点 | null = null;
  属性 = new Map<string, string>();
  constructor(标签: string) {
    super();
    this.tagName = 标签;
  }
  appendChild<T extends 假节点>(子: T): T {
    子.parent = this;
    this.children.push(子);
    return 子;
  }
  append(...子们: 假节点[]) {
    for (const 子 of 子们) this.appendChild(子);
  }
  replaceChildren(...子们: 假节点[]) {
    for (const 子 of this.children) 子.parent = null;
    this.children = [];
    this.append(...子们);
  }
  remove() {
    if (this.parent) this.parent.children = this.parent.children.filter(项 => 项 !== this);
    this.parent = null;
  }
  setAttribute(键: string, 值: string) { this.属性.set(键, 值); }
  getAttribute(键: string) { return this.属性.get(键) ?? null; }
  removeAttribute(键: string) { this.属性.delete(键); }
  addEventListener() {}
  removeEventListener() {}
  getBoundingClientRect() { return { left: 0, top: 0, width: 560, height: 560 }; }
  get isConnected(): boolean {
    let 游: 假节点 | null = this.parent;
    while (游 && 游.parent) 游 = 游.parent;
    return (游 ?? this) === 文档体;
  }
}

let 文档体: 假节点;

function 装假环境() {
  Object.defineProperty(globalThis, 'HTMLElement', { configurable: true, value: 假元素 });
  文档体 = new 假节点('body');
  const 节点表 = new Map<string, 假节点>();
  const 文档 = {
    body: 文档体,
    head: new 假节点('head'),
    readyState: 'complete',
    createElement: (标签: string) => new 假节点(标签),
    getElementById: (id: string) => 节点表.get(id) ?? null,
    addEventListener() {}
  };
  Object.defineProperty(globalThis, 'document', { configurable: true, value: 文档 });
  const 派发事件: Array<{ type: string; detail?: { 值?: number } }> = [];
  const 监听 = new Map<string, Set<(事件: Event) => void>>();
  const 窗口 = {
    addEventListener(类型: string, 回调: (事件: Event) => void) {
      const 集 = 监听.get(类型) ?? new Set();
      集.add(回调);
      监听.set(类型, 集);
    },
    removeEventListener(类型: string, 回调: (事件: Event) => void) {
      监听.get(类型)?.delete(回调);
    },
    dispatchEvent(事件: Event) {
      派发事件.push(事件 as unknown as { type: string; detail?: { 值?: number } });
      for (const 回调 of 监听.get(事件.type) ?? []) 回调(事件);
      return true;
    },
    requestAnimationFrame: () => 1,
    cancelAnimationFrame: () => {},
    setTimeout: () => 0,
    clearTimeout: () => {}
  };
  Object.defineProperty(globalThis, 'window', { configurable: true, value: 窗口 });
  return { 派发事件, 派发: (类型: string) => 窗口.dispatchEvent({ type: 类型 } as Event) };
}

function 卸假环境() {
  Reflect.deleteProperty(globalThis, 'document');
  Reflect.deleteProperty(globalThis, 'window');
  Reflect.deleteProperty(globalThis, 'HTMLElement');
}

function 按id找(id: string): 假节点 | null {
  return 全找(文档体, 子 => 子.id === id)[0] ?? null;
}

function 全找(节点: 假节点, 判据: (子: 假节点) => boolean): 假节点[] {
  const 结果: 假节点[] = [];
  for (const 子 of 节点.children) {
    if (判据(子)) 结果.push(子);
    结果.push(...全找(子, 判据));
  }
  return 结果;
}
