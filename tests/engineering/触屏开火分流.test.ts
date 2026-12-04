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

const { TouchControls } = await import('../../client/world/js/touch-controls.js');

const 造触屏 = (武器: unknown) => {
  (globalThis as unknown as { __leonidaWorld?: unknown }).__leonidaWorld = { 快照: { self: { weapon: 武器 } } };
  const 控件 = new TouchControls({}) as unknown as { buttonPointers: Map<number, unknown>; updateButton: (按钮: unknown, 动作: string) => void };
  控件.buttonPointers.set(1, { button: 攻击键, action: 'attack' });
  派发.length = 0;
  控件.updateButton(攻击键, 'attack');
  return [...派发];
};

test('触屏攻击键_拳头走挥拳事件不做开枪', () => {
  const 结果 = 造触屏('fists');
  assert.deepEqual(结果.map(项 => 项.类型), ['leonida:punch'], `拳头状态只应派发 leonida:punch，实测 ${JSON.stringify(结果)}`);
  assert.deepEqual(结果[0]?.detail, { held: true });
});

test('触屏攻击键_枪械走开火事件', () => {
  for (const 武器 of ['pistol', 'smg', 'sniper']) {
    const 结果 = 造触屏(武器);
    assert.deepEqual(结果.map(项 => 项.类型), ['leonida:fire'], `${武器} 应派发 leonida:fire，实测 ${JSON.stringify(结果)}`);
  }
});

test('触屏攻击键_武器未知按开火事件处理且不派发挥拳', () => {
  for (const 武器 of [null, undefined]) {
    const 结果 = 造触屏(武器);
    assert.deepEqual(结果.map(项 => 项.类型), ['leonida:fire'], `武器 ${String(武器)} 应派发 leonida:fire，实测 ${JSON.stringify(结果)}`);
  }
});
