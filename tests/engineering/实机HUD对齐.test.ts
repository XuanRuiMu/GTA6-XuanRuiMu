import test from 'node:test';
import assert from 'node:assert/strict';
import { 生命护甲分段, 罗盘应显示, 弹药分段, 弹药文本, 武器显示条件 } from '../../client/ui/游戏HUD.js';

test('生命护甲分段_满血满甲各占一半且合起来填满', () => {
  const 满 = 生命护甲分段(100, 100);
  assert.equal(满.生命宽, 50);
  assert.equal(满.护甲宽, 50);
  assert.equal(满.生命宽 + 满.护甲宽, 100);
});

test('生命护甲分段_无甲时生命独占总条', () => {
  const 无甲 = 生命护甲分段(100, 0);
  assert.equal(无甲.生命宽, 100);
  assert.equal(无甲.护甲宽, 0);
  const 半血 = 生命护甲分段(50, 0);
  assert.equal(半血.生命宽, 50);
  assert.equal(半血.护甲宽, 0);
});

test('生命护甲分段_带甲时两段按当前值比例分配', () => {
  const 受损 = 生命护甲分段(50, 100);
  assert.ok(Math.abs(受损.生命宽 - 100 / 3) < 1e-9);
  assert.ok(Math.abs(受损.护甲宽 - 200 / 3) < 1e-9);
  assert.ok(Math.abs(受损.生命宽 + 受损.护甲宽 - 100) < 1e-9);
});

test('生命护甲分段_血量掉光后空缺留在条尾', () => {
  const 血尽 = 生命护甲分段(30, 0);
  assert.equal(血尽.生命宽, 30);
  assert.equal(血尽.护甲宽, 0);
  assert.ok(血尽.生命宽 + 血尽.护甲宽 < 100);
});

test('生命护甲分段_越界数值被夹住', () => {
  assert.deepEqual(生命护甲分段(-20, 300), { 生命宽: 0, 护甲宽: 100 });
  assert.deepEqual(生命护甲分段(Number.NaN, undefined), { 生命宽: 0, 护甲宽: 0 });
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
