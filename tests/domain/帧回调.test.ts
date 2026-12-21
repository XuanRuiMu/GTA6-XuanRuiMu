import test from 'node:test';
import assert from 'node:assert/strict';
import { 注册每帧回调, 派发每帧, 回调数量, 清空每帧回调 } from '../../client/world/js/帧回调.js';
import { 建模拟时钟, 模拟时钟默认, 取帧推进秒 } from '../../client/world/js/模拟时钟.js';
import { 静默异常次数, 重置静默异常 } from '../../shared/domain/静默异常.js';

test('帧回调_按注册顺序同步调用', () => {
  清空每帧回调();
  const 顺序: string[] = [];
  注册每帧回调(() => { 顺序.push('甲'); });
  注册每帧回调(() => { 顺序.push('乙'); });
  派发每帧(0.016, 1);
  assert.deepEqual(顺序, ['甲', '乙']);
  清空每帧回调();
});

test('帧回调_第一个抛错不影响第二个且计入错误级计数', () => {
  清空每帧回调();
  重置静默异常();
  let 第二次 = 0;
  注册每帧回调(() => { throw new Error('炸了'); });
  注册每帧回调(() => { 第二次 += 1; });
  assert.doesNotThrow(() => 派发每帧(0.016, 2));
  assert.equal(第二次, 1);
  assert.equal(静默异常次数('帧回调', '回调异常'), 1, '帧回调抛错必须计入错误级计数，不许静默吞掉');
  清空每帧回调();
  重置静默异常();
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

test('帧回调_派发透传帧状态', () => {
  清空每帧回调();
  let 收到: unknown = null;
  let 次数 = 0;
  const 帧状态 = { 步数: 2, alpha: 0.5 };
  注册每帧回调((_dt: number, _现在: number, 状态: unknown) => { 次数 += 1; 收到 = 状态; });
  派发每帧(0.016, 1, 帧状态);
  assert.equal(次数, 1);
  assert.equal(收到, 帧状态);
  清空每帧回调();
});

test('帧回调_回调内注销自己不影响同帧其余回调', () => {
  清空每帧回调();
  const 顺序: string[] = [];
  const 注销 = 注册每帧回调(() => { 顺序.push('甲'); 注销(); });
  注册每帧回调(() => { 顺序.push('乙'); });
  派发每帧(0.016, 1);
  assert.deepEqual(顺序, ['甲', '乙']);
  assert.equal(回调数量(), 1);
  派发每帧(0.016, 2);
  assert.deepEqual(顺序, ['甲', '乙', '乙']);
  assert.equal(回调数量(), 1);
  清空每帧回调();
});

test('帧回调_长时间派发不增长回调表', () => {
  清空每帧回调();
  let 次数 = 0;
  const 注销 = 注册每帧回调(() => { 次数 += 1; });
  for (let 帧 = 0; 帧 < 50000; 帧 += 1) 派发每帧(1 / 60, 帧);
  assert.equal(次数, 50000);
  assert.equal(回调数量(), 1);
  注销();
  assert.equal(回调数量(), 0);
  清空每帧回调();
});

test('帧回调_步数为零的渲染帧仍派发一次且推进量为零', () => {
  清空每帧回调();
  const 时钟 = 建模拟时钟();
  const 帧 = 时钟.推进(模拟时钟默认.步长秒 / 4);
  assert.equal(帧.步数, 0, '本帧必须没有固定步');
  let 次数 = 0;
  let 收到 = -1;
  注册每帧回调((dt: number) => { 次数 += 1; 收到 = dt; });
  派发每帧(取帧推进秒(帧), 0, 帧);
  assert.equal(次数, 1, '步数为零的渲染帧仍必须派发恰好一次');
  assert.equal(收到, 0, '推进量必须等于本帧总推进量');
  清空每帧回调();
});

test('帧回调_帧推进量等于步数乘步长', () => {
  const 时钟 = 建模拟时钟();
  const 帧 = 时钟.推进(模拟时钟默认.步长秒 * 3);
  assert.equal(帧.步数, 3);
  assert.ok(Math.abs(取帧推进秒(帧) - 3 * 模拟时钟默认.步长秒) < 1e-12);
});

test('帧回调_每帧派发不产生分配', (t) => {
  const 清理 = (globalThis as { gc?: () => void }).gc;
  清空每帧回调();
  注册每帧回调(() => {});
  const 预热 = 20000;
  for (let 帧 = 0; 帧 < 预热; 帧 += 1) 派发每帧(1 / 60, 帧);
  if (typeof 清理 !== 'function') {
    t.diagnostic('未启用 --expose-gc，跳过堆采样');
    清空每帧回调();
    return;
  }
  清理();
  const 基线 = process.memoryUsage().heapUsed;
  const 帧数 = 200000;
  for (let 帧 = 0; 帧 < 帧数; 帧 += 1) 派发每帧(1 / 60, 帧);
  清理();
  const 增长 = process.memoryUsage().heapUsed - 基线;
  t.diagnostic(`帧回调堆增长 ${增长} 字节 / ${帧数} 帧（${(增长 / 帧数).toFixed(4)} 字节每帧）`);
  assert.ok(增长 < 4 * 1024 * 1024, `每帧派发产生堆增长 ${增长} 字节`);
  清空每帧回调();
});
