import test from 'node:test';
import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';
import { 状态条可见, 罗盘应显示, 弹药分段, 弹药应显示, 弹药文本, 武器显示条件, 交互提示文本, 游戏状态模式 } from '../../client/ui/游戏HUD.js';
import { 文本 as 中文 } from '../../client/locales/zh-CN.js';

test('交互提示_步行态只认当前帧的载具编号', () => {
  assert.equal(交互提示文本({ vehicleId: null }).文本, 中文['交互.进入载具']);
  assert.equal(交互提示文本({}).文本, 中文['交互.进入载具']);
  assert.equal(交互提示文本({ vehicleId: '' }).文本, 中文['交互.进入载具']);
  assert.deepEqual(交互提示文本({ vehicleId: null }), { 文本: 中文['交互.进入载具'], 按键: 'E' });
  assert.equal(交互提示文本({ vehicleId: 'heli-1' }).文本, 中文['交互.离开载具']);
  assert.equal(交互提示文本({ vehicleId: 'heli-1', 最近玩家: 'p-2' }).文本, 中文['交互.靠近玩家']);
  assert.deepEqual(交互提示文本({ vehicleId: 'heli-1', 最近玩家: 'p-2' }), { 文本: 中文['交互.靠近玩家'], 按键: '' });
});

test('交互提示_上一帧的下车文案不会压过当前帧步行态', () => {
  const 上一帧 = { vehicleId: 'car-1' };
  const 当前帧 = { ...上一帧, vehicleId: null };
  assert.equal(交互提示文本(上一帧).文本, 中文['交互.离开载具']);
  assert.equal(交互提示文本(当前帧).文本, 中文['交互.进入载具']);
  const 世界文件 = readFileSync(new URL('../../client/gameplay/世界客户端.ts', import.meta.url), 'utf8');
  const 界面文件 = readFileSync(new URL('../../client/ui/游戏HUD.ts', import.meta.url), 'utf8');
  assert.ok(!/interaction:\s*this\.最近玩家/.test(世界文件), '世界客户端不应再把提示文案预先烘进状态');
  assert.ok(!/状态\.interaction/.test(界面文件), 'HUD 取文案必须按当前帧 vehicleId 现算');
});

test('游戏状态模式_篮球会话由服务端可达状态决定', () => {
  assert.equal(游戏状态模式({ 篮球进行中: true }, 'person'), 'basketball');
  assert.equal(游戏状态模式({ 篮球进行中: true, wantedLevel: 3 }, 'person'), 'basketball');
  assert.equal(游戏状态模式({ 篮球进行中: false }, 'person'), 'explore');
  assert.equal(游戏状态模式({ 篮球进行中: false, vehicleId: 'car-1' }, 'person'), 'driving');
  assert.equal(游戏状态模式({}, 'basketball'), 'basketball');
});

test('状态条_满血满甲满专注时三条都在', () => {
  assert.deepEqual(状态条可见(false, 100, 100, 100), { 生命: true, 护甲: true, 专注: true });
});

test('状态条_战斗态只留生命与护甲两条', () => {
  assert.deepEqual(状态条可见(true, 100, 100, 100), { 生命: true, 护甲: true, 专注: false });
  assert.deepEqual(状态条可见(true, 60, 0, 80), { 生命: true, 护甲: false, 专注: false });
});

test('状态条_无甲无专注且满血时整块状态区隐藏', () => {
  assert.deepEqual(状态条可见(false, 100, 0, 0), { 生命: false, 护甲: false, 专注: false });
  assert.deepEqual(状态条可见(false, 99, 0, 0), { 生命: true, 护甲: false, 专注: false });
});

test('状态条_越界数值按 0 到 100 夹住', () => {
  assert.deepEqual(状态条可见(false, -20, 300, Number.NaN), { 生命: true, 护甲: true, 专注: false });
  assert.deepEqual(状态条可见(false, 0, 0, 0), { 生命: true, 护甲: false, 专注: false });
});

test('罗盘应显示_驾驶飞行与通缉常驻步行不显示', () => {
  assert.equal(罗盘应显示('driving', 0), true);
  assert.equal(罗盘应显示('flying', 0), true);
  assert.equal(罗盘应显示('wanted', 2), true);
  assert.equal(罗盘应显示('explore', 0), false);
  assert.equal(罗盘应显示('diving', 0), false);
  assert.equal(罗盘应显示('basketball', 0), false);
});

test('弹药分段_弹匣与备弹分开给界面大小号', () => {
  assert.deepEqual(弹药分段({ magazine: 8, reserve: 83 }), { 弹匣: 8, 备弹: 83 });
  assert.deepEqual(弹药分段(undefined), { 弹匣: 0, 备弹: 0 });
  assert.deepEqual(弹药分段({ magazine: -3, reserve: 12.9 }), { 弹匣: 0, 备弹: 12 });
  const 视图 = 武器显示条件({ weapon: 'pistol', weapons: { pistol: { magazine: 8, reserve: 83 } } });
  assert.equal(视图.弹匣, 8);
  assert.equal(视图.备弹, 83);
  assert.equal(视图.弹药, 弹药文本({ magazine: 8, reserve: 83 }));
  const 空手 = 武器显示条件({ weapon: 'fists' });
  assert.equal(空手.弹匣, 0);
  assert.equal(空手.备弹, 0);
});

test('单槽弹药_双持开启隐藏收起恢复', () => {
  assert.equal(弹药应显示(true, false), true);
  assert.equal(弹药应显示(true, true), false);
  assert.equal(弹药应显示(false, false), false);
  assert.equal(弹药应显示(false, true), false);
});
