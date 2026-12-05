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
  updateButton: (按钮: unknown, 动作: string) => void;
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

test('触屏攻击键_武器未知按开火事件处理且不派发挥拳', () => {
  for (const 武器 of [null, undefined]) {
    const 结果 = 造触屏(武器);
    assert.deepEqual(结果.map(项 => 项.类型), ['leonida:fire'], `武器 ${String(武器)} 应派发 leonida:fire，实测 ${JSON.stringify(结果)}`);
  }
});
