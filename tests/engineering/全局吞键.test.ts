import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const 存储 = new Map<string, string>();
Object.defineProperty(globalThis, 'localStorage', {
  configurable: true,
  value: {
    getItem: (键: string) => 存储.get(键) ?? null,
    setItem: (键: string, 值: string) => { 存储.set(键, 值); },
    removeItem: (键: string) => { 存储.delete(键); },
    clear: () => 存储.clear()
  }
});
Object.defineProperty(globalThis, 'sessionStorage', { configurable: true, value: { getItem: () => null, setItem() {}, removeItem() {}, clear() {} } });
Object.defineProperty(globalThis, 'window', { configurable: true, value: { addEventListener() {}, removeEventListener() {}, dispatchEvent() {} } });
Object.defineProperty(globalThis, 'matchMedia', { configurable: true, value: () => ({ matches: false, addEventListener() {} }) });
Object.defineProperty(globalThis, 'navigator', { configurable: true, value: { hardwareConcurrency: 8, getGamepads: () => [] } });

const { 判定设置按键, 应吞面板按键 } = await import('../../client/ui/设置与引导.js');
const 项目根 = fileURLToPath(new URL('../../', import.meta.url));
const 读 = (路径: string): string => readFileSync(`${项目根}${路径}`, 'utf8');

test('全局吞键_认证层与入口层可见时设置模块不吞键', () => {
  for (const 码 of ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Home', 'End', 'PageUp', 'PageDown', 'Tab', 'Enter', 'Space', 'KeyW', 'Escape']) {
    assert.equal(判定设置按键({ 'auth-screen': true }, 码), 码 === 'Escape' ? '关闭层' : '放行', `认证层可见时 ${码} 被设置模块吞掉`);
    assert.equal(判定设置按键({ 'entry-screen': true }, 码), 码 === 'Escape' ? '关闭层' : '放行', `入口层可见时 ${码} 被设置模块吞掉`);
  }
  assert.equal(应吞面板按键({ 'auth-screen': true }), false);
  assert.equal(应吞面板按键({ 'entry-screen': true }), false);
  assert.equal(应吞面板按键({}), false);
});

test('全局吞键_自家面板可见时吞键', () => {
  for (const 码 of ['KeyW', 'Digit1', 'F1', 'F2', 'F3', 'F4', 'Space', 'ArrowUp', 'Enter']) {
    assert.equal(判定设置按键({ 'settings-panel': true }, 码), '拦截', `设置面板打开时 ${码} 必须被拦`);
    assert.equal(判定设置按键({ 'tutorial-panel': true }, 码), '拦截', `引导面板打开时 ${码} 必须被拦`);
  }
  assert.equal(应吞面板按键({ 'settings-panel': true }), true);
  assert.equal(应吞面板按键({ 'tutorial-panel': true }), true);
  assert.equal(判定设置按键({ 'settings-panel': true, 'auth-screen': true }, 'KeyW'), '拦截', '自家面板与认证层同时可见时以自家面板为准');
});

test('全局吞键_自家面板打开时玩家热键被拦而认证层打开时不被拦', () => {
  const 模式切换键 = ['F1', 'F2', 'F3', 'F4'];
  const 快捷栏键 = ['Digit1', 'Digit2', 'Digit9'];
  for (const 码 of [...模式切换键, ...快捷栏键]) {
    assert.equal(判定设置按键({ 'settings-panel': true }, 码), '拦截', `设置面板打开时玩家热键 ${码} 漏进游戏`);
    assert.equal(判定设置按键({ 'auth-screen': true }, 码), '放行', `认证层可见时玩家热键 ${码} 不应由设置模块决定`);
  }
});

test('全局吞键_武器轮盘打开时Tab按既有语义放行', () => {
  assert.equal(判定设置按键({ 'weapon-wheel': true }, 'Tab'), '放行');
  assert.equal(判定设置按键({ 'weapon-wheel': true }, 'KeyW'), '拦截');
  assert.equal(判定设置按键({ 'phone-system': true }, 'Tab'), '拦截');
});

test('全局吞键_认证层可见时ESC不打开暂停面板', () => {
  const 源码 = 读('client/ui/设置入口.ts');
  assert.ok(源码.includes("const 认证层编号们 = ['entry-screen', 'auth-screen'];"));
  assert.ok(源码.includes('export function 认证层敞开(): boolean'));
  const 按键段 = 源码.slice(源码.indexOf("意图.是按下(事件, '暂停')"));
  assert.ok(按键段.includes('if (有面板开() || 认证层敞开()) return;'), 'ESC/暂停键必须在认证层与入口层前面让路');
  assert.ok(按键段.includes('打开暂停面板();'), '无面板时 ESC 打开暂停面板');
});

test('全局吞键_设置模块只按自家与游戏面板表判断', () => {
  const 源码 = 读('client/ui/设置与引导.ts');
  const 接管段 = 源码.slice(源码.indexOf('const 键盘接管面板'), 源码.indexOf('export function 应吞面板按键'));
  assert.ok(接管段.includes('const 键盘接管面板 = 关闭面板顺序;'));
  assert.ok(!/监控面板/.test(接管段), '吞键判定不得把 entry-screen/auth-screen 的监控表当接管表');
  assert.ok(源码.includes('const 监控面板 = [...关闭面板顺序, \'entry-screen\', \'auth-screen\'] as const;'));
});
