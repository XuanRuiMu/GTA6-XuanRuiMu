import test from 'node:test';
import assert from 'node:assert/strict';
import { 状态条可见, 罗盘应显示, 弹药分段, 弹药应显示, 弹药文本, 武器显示条件 } from '../../client/ui/游戏HUD.js';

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
