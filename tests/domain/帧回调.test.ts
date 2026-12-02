import test from 'node:test';
import assert from 'node:assert/strict';
import { 注册每帧回调, 派发每帧, 回调数量, 清空每帧回调 } from '../../client/world/js/帧回调.js';

test('帧回调_按注册顺序同步调用', () => {
  清空每帧回调();
  const 顺序: string[] = [];
  注册每帧回调(() => { 顺序.push('甲'); });
  注册每帧回调(() => { 顺序.push('乙'); });
  派发每帧(0.016, 1);
  assert.deepEqual(顺序, ['甲', '乙']);
  清空每帧回调();
});

test('帧回调_第一个抛错不影响第二个且记警告', () => {
  清空每帧回调();
  let 第二次 = 0;
  const 警告: unknown[] = [];
  const 原警告 = console.warn;
  console.warn = (...参数: unknown[]) => { 警告.push(参数); };
  try {
    注册每帧回调(() => { throw new Error('炸了'); });
    注册每帧回调(() => { 第二次 += 1; });
    assert.doesNotThrow(() => 派发每帧(0.016, 2));
  } finally {
    console.warn = 原警告;
  }
  assert.equal(第二次, 1);
  assert.equal(警告.length, 1);
  清空每帧回调();
});

test('帧回调_派发次数与循环帧数一致', () => {
  清空每帧回调();
  let 次数 = 0;
  let 收到的dt = 0;
  注册每帧回调((dt: number) => { 次数 += 1; 收到的dt += dt; });
  for (let 帧 = 0; 帧 < 120; 帧 += 1) 派发每帧(1 / 60, 帧);
  assert.equal(次数, 120);
  assert.ok(Math.abs(收到的dt - 2) < 1e-9);
  清空每帧回调();
});

test('帧回调_注销后不再被调用且可重复注销', () => {
  清空每帧回调();
  let 次数 = 0;
  const 注销 = 注册每帧回调(() => { 次数 += 1; });
  assert.equal(回调数量(), 1);
  派发每帧(0.016, 3);
  注销();
  注销();
  assert.equal(回调数量(), 0);
  派发每帧(0.016, 4);
  assert.equal(次数, 1);
});

test('帧回调_回调里再注册不会在本帧执行且不崩', () => {
  清空每帧回调();
  let 内层 = 0;
  注册每帧回调(() => { 注册每帧回调(() => { 内层 += 1; }); });
  派发每帧(0.016, 5);
  assert.equal(内层, 0);
  派发每帧(0.016, 6);
  assert.equal(内层, 1);
  清空每帧回调();
});

test('帧回调_非函数注册被忽略', () => {
  清空每帧回调();
  注册每帧回调(null);
  assert.equal(回调数量(), 0);
});
