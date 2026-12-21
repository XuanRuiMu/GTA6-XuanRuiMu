import { test } from 'node:test';
import assert from 'node:assert/strict';

type 派发记录 = { 类型: string; detail?: unknown };
const 派发: 派发记录[] = [];

function 造元素(额外: Record<string, unknown> = {}) {
  return {
    hidden: false,
    dataset: {},
    style: { setProperty() {}, removeProperty() {}, getPropertyValue() { return ''; } },
    classList: { contains: () => false, add() {}, remove() {}, toggle() {} },
    setAttribute() {},
    getAttribute: () => null,
    addEventListener() {},
    removeEventListener() {},
    querySelector: () => null,
    querySelectorAll: () => [],
    getBoundingClientRect: () => ({ left: 0, top: 0, width: 100, height: 100 }),
    ...额外
  };
}

const 攻击键 = 造元素({ getAttribute: (名: string) => (名 === 'data-touch-action' ? 'attack' : null) });
const 摇杆 = 造元素();
const 旋钮 = 造元素();
const 根 = 造元素({ querySelectorAll: (选择器: string) => (选择器.includes('[data-touch-action]') ? [攻击键] : []) });

const 全局 = globalThis as unknown as Record<string, unknown>;
全局.document = {
  getElementById: (编号: string) => (编号 === 'touch-controls' ? 根 : 编号 === 'touch-stick' ? 摇杆 : 编号 === 'touch-stick-knob' ? 旋钮 : null),
  querySelector: () => null,
  addEventListener() {},
  removeEventListener() {},
  createElement: () => 造元素(),
  body: { classList: { contains: () => false, add() {}, remove() {}, toggle() {} } },
  documentElement: 造元素()
};
全局.window = globalThis;
全局.addEventListener = () => {};
全局.removeEventListener = () => {};
全局.matchMedia = () => ({ matches: false, addEventListener() {}, removeEventListener() {} });
全局.localStorage = { getItem: () => null, setItem() {} };
(globalThis as unknown as { dispatchEvent: (事件: { type: string; detail?: unknown }) => boolean }).dispatchEvent = (事件) => {
  派发.push({ 类型: 事件.type, detail: 事件.detail });
  return true;
};

const { 触屏控制 } = await import('../../client/world/js/触屏控制.js');

type 触屏句柄 = {
  buttonPointers: Map<number, unknown>;
  updateButton: (按钮: unknown, 动作: string, 长按?: unknown) => void;
  设置战斗输入: (总线: unknown) => void;
};

const 造控件 = (武器: unknown) => {
  (globalThis as unknown as { __leonidaWorld?: unknown }).__leonidaWorld = { 快照: { self: { weapon: 武器 } } };
  const 控件 = new 触屏控制({}) as unknown as 触屏句柄;
  控件.buttonPointers.set(1, { button: 攻击键, action: 'attack' });
  return 控件;
};

const 造触屏 = (武器: unknown) => {
  const 控件 = 造控件(武器);
  派发.length = 0;
  控件.updateButton(攻击键, 'attack');
  return [...派发];
};

test('触屏攻击键_拳头走挥拳事件且以单击语义发出', () => {
  const 结果 = 造触屏('fists');
  assert.deepEqual(结果.map(项 => 项.类型), ['leonida:punch'], `拳头状态只应派发 leonida:punch，实测 ${JSON.stringify(结果)}`);
  assert.deepEqual(结果[0]?.detail, { held: false }, '拳头不是连发武器，必须发单击语义');
});

test('触屏攻击键_枪械走开火事件', () => {
  for (const 武器 of ['pistol', 'smg', 'sniper']) {
    const 结果 = 造触屏(武器);
    assert.deepEqual(结果.map(项 => 项.类型), ['leonida:fire'], `${武器} 应派发 leonida:fire，实测 ${JSON.stringify(结果)}`);
  }
});

test('触屏攻击键_半自动武器发单击_自动武器发连发语义', () => {
  for (const 武器 of ['pistol', 'shotgun', 'sniper']) {
    const 结果 = 造触屏(武器);
    assert.equal(结果.length, 1, `${武器} 按下只发一次`);
    assert.deepEqual(结果[0]?.detail, { held: false }, `${武器} 非自动武器必须以 held=false 发出，否则服务端直接拒绝`);
  }
  for (const 武器 of ['smg', 'rifle']) {
    const 结果 = 造触屏(武器);
    assert.equal(结果.length, 1, `${武器} 按下只发一次`);
    assert.deepEqual(结果[0]?.detail, { held: true }, `${武器} 自动武器走连发语义`);
  }
});

test('触屏攻击键_接了战斗输入总线后按下松开走总线', () => {
  const 记录: Array<{ 射击?: boolean }> = [];
  const 控件 = 造控件('pistol');
  控件.设置战斗输入({ 设置键鼠: (部分: { 射击?: boolean }) => 记录.push(部分), 取状态: () => ({ 射击: false, 瞄准: false, 扳机量: 0 }), 设置手柄() {}, 换弹: () => false, 每帧() {}, 销毁() {} });
  派发.length = 0;
  控件.updateButton(攻击键, 'attack');
  assert.deepEqual(派发, [], '接上总线后不再自己派发事件');
  assert.deepEqual(记录, [{ 射击: true }]);
  控件.buttonPointers.delete(1);
  控件.updateButton(攻击键, 'attack');
  assert.deepEqual(记录, [{ 射击: true }, { 射击: false }]);
});

test('触屏攻击键_武器未知时不派发任何开火事件', () => {
  for (const 武器 of [null, undefined, 'rocket']) {
    const 结果 = 造触屏(武器);
    assert.deepEqual(结果, [], `武器 ${String(武器)} 不是武器编号，不得派发枪声或挥拳，实测 ${JSON.stringify(结果)}`);
  }
});

type 触屏句柄二 = 触屏句柄 & {
  瞄准中: boolean;
  长按: unknown;
  开始瞄准手势: (事件: { pointerId: number; clientX?: number; clientY?: number }) => void;
  结束瞄准手势: (指针id: number) => unknown;
  开始长按判定: (事件: { pointerId: number; clientX: number; clientY: number }) => void;
  有世界交互: boolean;
  设置瞄准: (开: boolean) => boolean;
};

const 触屏参数键 = 'leonida.input.touch';
const 全局存储 = (globalThis as unknown as { localStorage: { getItem: (键: string) => string | null; setItem: () => void } }).localStorage;
let 当前触屏参数: Record<string, unknown> = {};
全局存储.getItem = (键: string) => (键 === 触屏参数键 ? JSON.stringify(当前触屏参数) : null);

type 键鼠记录 = { 射击?: boolean; 瞄准?: boolean };

const 造瞄准控件 = (武器: unknown, 记录: 键鼠记录[]) => {
  (globalThis as unknown as { __leonidaWorld?: unknown }).__leonidaWorld = { 快照: { self: { weapon: 武器 } } };
  const 控件 = new 触屏控制({}) as unknown as 触屏句柄二;
  控件.buttonPointers.set(1, { button: 攻击键, action: 'attack' });
  控件.设置战斗输入({
    设置键鼠: (部分: 键鼠记录) => 记录.push(部分),
    取状态: () => ({ 射击: false, 瞄准: false, 扳机量: 0 }),
    设置手柄() {},
    换弹: () => false,
    每帧() {},
    销毁() {}
  });
  return 控件;
};

test('触屏瞄准键_点击切换语义轻点即进瞄准再点解除', () => {
  当前触屏参数 = { 瞄准按钮语义: '点击切换' };
  const 记录: 键鼠记录[] = [];
  const 控件 = 造瞄准控件('pistol', 记录);
  控件.开始瞄准手势({ pointerId: 11 });
  控件.结束瞄准手势(11);
  assert.equal(控件.瞄准中, true, '点击切换：轻点一次进入瞄准');
  assert.deepEqual(记录, [{ 瞄准: true }]);
  控件.开始瞄准手势({ pointerId: 12 });
  控件.结束瞄准手势(12);
  assert.equal(控件.瞄准中, false, '点击切换：再点一次解除');
  assert.deepEqual(记录, [{ 瞄准: true }, { 瞄准: false }]);
});

test('触屏瞄准键_长按按住语义按下开镜松手收镜', () => {
  当前触屏参数 = { 瞄准按钮语义: '长按按住' };
  const 记录: 键鼠记录[] = [];
  const 控件 = 造瞄准控件('pistol', 记录);
  控件.开始瞄准手势({ pointerId: 11 });
  assert.equal(控件.瞄准中, true, '长按按住：按下即开镜');
  控件.结束瞄准手势(11);
  assert.equal(控件.瞄准中, false, '长按按住：松手收镜');
  assert.deepEqual(记录, [{ 瞄准: true }, { 瞄准: false }]);
});

test('触屏瞄准键_混合语义短按走点击切换', () => {
  当前触屏参数 = { 瞄准按钮语义: '混合' };
  const 记录: 键鼠记录[] = [];
  const 控件 = 造瞄准控件('pistol', 记录);
  控件.开始瞄准手势({ pointerId: 13 });
  控件.结束瞄准手势(13);
  assert.equal(控件.瞄准中, true, '混合：短按走点击切换');
  控件.开始瞄准手势({ pointerId: 14 });
  控件.结束瞄准手势(14);
  assert.equal(控件.瞄准中, false, '混合：再短按一次收起');
  assert.deepEqual(记录, [{ 瞄准: true }, { 瞄准: false }]);
});

test('触屏瞄准键_混合语义长按按住松手收镜且永不触发交互', async () => {
  当前触屏参数 = { 瞄准按钮语义: '混合', 瞄准长按毫秒: 120 };
  const 记录: 键鼠记录[] = [];
  const 控件 = 造瞄准控件('rifle', 记录);
  派发.length = 0;
  控件.开始瞄准手势({ pointerId: 21 });
  assert.equal(控件.瞄准中, false, '混合：未到长按阈值前不改变瞄准态');
  await new Promise((完成) => setTimeout(完成, 220));
  assert.equal(控件.瞄准中, true, '混合：长按到阈值进入按住瞄准');
  控件.结束瞄准手势(21);
  assert.equal(控件.瞄准中, false, '混合：举手收镜');
  assert.deepEqual(记录, [{ 瞄准: true }, { 瞄准: false }]);
  assert.deepEqual(派发.map((项) => 项.类型), [], '瞄准键长按不得派发交互事件');
});

test('触屏开火键_无交互候选时直接进入持续连发而不进待定', () => {
  当前触屏参数 = {};
  const 记录: 键鼠记录[] = [];
  const 控件 = 造瞄准控件('smg', 记录);
  控件.有世界交互 = false;
  控件.开始长按判定({ pointerId: 1, clientX: 0, clientY: 0 });
  assert.equal(控件.长按, null, '无交互候选时不得进入长按待定');
  控件.updateButton(攻击键, 'attack');
  assert.deepEqual(记录, [{ 射击: true }], '自动武器按住立即连发');
  控件.buttonPointers.delete(1);
  控件.updateButton(攻击键, 'attack');
  assert.deepEqual(记录, [{ 射击: true }, { 射击: false }]);
});

test('触屏开火键_有交互候选时长按仍只走交互不开火', () => {
  当前触屏参数 = { 长按阈值毫秒: 120 };
  const 记录: 键鼠记录[] = [];
  const 控件 = 造瞄准控件('smg', 记录);
  控件.有世界交互 = true;
  控件.开始长按判定({ pointerId: 1, clientX: 0, clientY: 0 });
  assert.ok(控件.长按, '有交互候选时必须进入长按待定');
  控件.updateButton(攻击键, 'attack', 控件.长按);
  assert.deepEqual(记录, [], '待定期间不得开火');
});

test('触屏开火键_一键开镜开火按住同时开镜且空手不开镜', () => {
  当前触屏参数 = { 一键开镜开火: true };
  const 记录: 键鼠记录[] = [];
  const 控件 = 造瞄准控件('rifle', 记录);
  控件.updateButton(攻击键, 'attack');
  assert.deepEqual(记录, [{ 瞄准: true }, { 射击: true }], '一键开镜开火：按住先开镜再开火');
  控件.buttonPointers.delete(1);
  控件.updateButton(攻击键, 'attack');
  assert.deepEqual(记录, [{ 瞄准: true }, { 射击: true }, { 瞄准: false }, { 射击: false }], '抬手同时收镜');

  当前触屏参数 = { 一键开镜开火: true };
  const 空手记录: 键鼠记录[] = [];
  const 空手控件 = 造瞄准控件('fists', 空手记录);
  空手控件.updateButton(攻击键, 'attack');
  assert.deepEqual(空手记录.map((项) => Object.keys(项)), [['射击']], '空手不得一键开镜');
});

test('触屏瞄准键_位置在开火键左上四十五度且尺寸为零点八五倍', async () => {
  const { 计算瞄准键几何 } = await import('../../client/world/js/触屏控制.js');
  const 开火 = { left: 300, top: 200, width: 80, height: 80 };
  const 几何 = 计算瞄准键几何(开火, { left: 240, top: 120 });
  assert.ok(几何);
  assert.equal(几何.尺寸, 68, '瞄准键尺寸为开火键的 0.85 倍');
  const 开火中心 = { x: 60 + 40, y: 80 + 40 };
  const 瞄准中心 = { x: 几何.左 + 几何.尺寸 / 2, y: 几何.上 + 几何.尺寸 / 2 };
  const 横差 = 瞄准中心.x - 开火中心.x;
  const 纵差 = 瞄准中心.y - 开火中心.y;
  assert.ok(横差 < 0 && 纵差 < 0, '瞄准键必须在开火键左上方');
  assert.ok(Math.abs(横差 - 纵差) < 1.5, `左右与上下偏移必须相等（45°），实测 ${横差} / ${纵差}`);
  assert.ok(Math.abs(Math.hypot(横差, 纵差) - 80 * 1.2) < 1.5, '中心距必须约为一点二个按钮直径');
  assert.equal(计算瞄准键几何({ left: 0, top: 0, width: 0, height: 0 }), null);
});
