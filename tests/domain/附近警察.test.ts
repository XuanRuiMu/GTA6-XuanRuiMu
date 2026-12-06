import test from 'node:test';
import assert from 'node:assert/strict';
import { 规范附近警察, 附近警察上限 } from '../../client/gameplay/附近警察.js';

test('附近警察_空与非法输入返回空数组', () => {
  assert.deepEqual(规范附近警察(undefined), []);
  assert.deepEqual(规范附近警察(null), []);
  assert.deepEqual(规范附近警察([]), []);
  assert.deepEqual(规范附近警察('x'), []);
  assert.deepEqual(规范附近警察([{ x: Number.NaN, z: 3, 类型: '步行' }]), []);
  assert.deepEqual(规范附近警察([{ x: 1, z: 2, 类型: '直升机' }]), []);
});

test('附近警察_坐标取一位小数且类型保留', () => {
  const 结果 = 规范附近警察([
    { x: 12.3456, z: -3.21, 类型: '步行' },
    { x: 40.04, z: 88.96, 类型: '拦截点' }
  ]);
  assert.deepEqual(结果, [
    { x: 12.3, z: -3.2, 类型: '步行', 种类: '步行', 状态: '巡逻' },
    { x: 40.0, z: 89.0, 类型: '拦截点', 种类: '路障', 状态: '巡逻' }
  ]);
});

test('附近警察_上限十二条第多余丢掉', () => {
  const 原 = Array.from({ length: 20 }, (_项, 号) => ({ x: 号, z: 号 * 2, 类型: '步行' }));
  const 结果 = 规范附近警察(原);
  assert.equal(结果.length, 附近警察上限);
  assert.equal(结果[0].x, 0);
  assert.equal(结果[11].x, 11);
});

test('附近警察_坏项不影响后面的好项', () => {
  const 结果 = 规范附近警察([
    null,
    { x: 'a', z: 1, 类型: '步行' },
    { x: 5, z: 6, 类型: '拦截点' }
  ]);
  assert.deepEqual(结果, [{ x: 5, z: 6, 类型: '拦截点', 种类: '路障', 状态: '巡逻' }]);
});
