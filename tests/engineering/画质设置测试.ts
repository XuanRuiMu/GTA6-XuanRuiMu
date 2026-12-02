import { test } from 'node:test';
import assert from 'node:assert/strict';

const 存储 = new Map<string, string>();
Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: { getItem: (key: string) => 存储.get(key) ?? null, setItem: (key: string, value: string) => 存储.set(key, value), clear: () => 存储.clear() } });
const { 画质输入, 应用画质输入, 默认画质档位, 计算画质设置 } = await import('../../client/ui/画质设置.js');

test('画质_默认移动端使用均衡档', () => {
  Object.defineProperty(globalThis, 'matchMedia', { configurable: true, value: () => ({ matches: true }) });
  Object.defineProperty(globalThis, 'navigator', { configurable: true, value: { hardwareConcurrency: 4 } });
  assert.equal(默认画质档位(), 'medium');
  assert.equal(计算画质设置('low', 0, { shadows: true, reflections: false, ao: false, bloom: true }).settings.renderScale, 0.6);
  const settings = 计算画质设置('medium', 0, { shadows: true, reflections: false, ao: true, bloom: true });
  assert.equal(settings.settings.renderScale, 0.85);
  assert.equal(计算画质设置('high', 0, { shadows: true, reflections: true, ao: true, bloom: true }).settings.renderScale, 1);
  assert.equal(计算画质设置('ultra', 0, { shadows: true, reflections: true, ao: true, bloom: true }).settings.renderScale, 1);
  assert.equal(settings.settings.ssr, false);
  assert.equal(计算画质设置('medium', 0, { shadows: true, reflections: true, ao: true, bloom: true }).settings.ssr, true);
  assert.equal(settings.settings.ao, true);
  assert.equal(settings.settings.bloom, 0.2);
});

test('画质_帧率间隔与效果开关计算正确', () => {
  const settings = 计算画质设置('high', 30, { shadows: false, reflections: false, ao: false, bloom: false });
  assert.equal(settings.frameInterval, 1000 / 30);
  assert.equal(settings.settings.shadows, false);
  assert.equal(settings.settings.ssr, false);
  assert.equal(settings.settings.ao, false);
  assert.equal(settings.settings.bloom, 0);
});

test('画质_应用输入_非法值拒绝并写库派发事件', () => {
  let 事件次数 = 0;
  Object.defineProperty(globalThis, 'window', { configurable: true, value: { addEventListener() {}, dispatchEvent() { 事件次数++; } } });
  Object.defineProperty(globalThis, '__game', { configurable: true, value: undefined });
  应用画质输入({ 档位: 'ultra', 帧率: 120, 开关: { shadows: false, reflections: true, ao: true, bloom: false } });
  const 输入 = 画质输入();
  assert.equal(输入.档位, 'ultra');
  assert.equal(输入.帧率, 120);
  assert.equal(输入.开关.shadows, false);
  assert.equal(输入.开关.bloom, false);
  assert.equal(存储.get('leonida.quality'), 'ultra');
  assert.equal(存储.get('leonida.fps'), '120');
  assert.ok(事件次数 > 0);
  应用画质输入({ 档位: '离谱', 帧率: 77, 开关: { shadows: true, reflections: true, ao: true, bloom: true } });
  assert.equal(画质输入().档位, 'ultra');
  assert.equal(画质输入().帧率, 120);
});
