import test from 'node:test';
import assert from 'node:assert/strict';
import { 通缉梯队, 初始化警察行为, 推进警察行为, 观察判定, 视线受阻, 听见声响, 警察行为参数_待校准 } from '../../shared/domain/通缉领域.js';

function 步进(单位: ReturnType<typeof 初始化警察行为>, 感知: { 视线: boolean; 距离: number; 听觉: boolean }, 星级: number, 秒: number) {
  const 梯队 = 通缉梯队(星级);
  let 最后 = 推进警察行为(单位, 感知, 梯队, 0);
  for (let 累计 = 0; 累计 < 秒; 累计 += 0.1) 最后 = 推进警察行为(单位, 感知, 梯队, 0.1);
  return 最后;
}

test('行为_一星发现后只追逐不射击并近身逮捕', () => {
  const 单位 = 初始化警察行为(0);
  const 感知 = { 视线: true, 距离: 30, 听觉: false };
  步进(单位, 感知, 1, 0.2);
  assert.equal(单位.状态, '发现');
  const 追逐 = 步进(单位, 感知, 1, 1);
  assert.equal(追逐.状态, '追逐');
  assert.equal(追逐.开火, false);
  const 近身 = 步进(单位, { 视线: true, 距离: 1.2, 听觉: false }, 1, 0.2);
  assert.equal(近身.开火, false);
  assert.equal(近身.逮捕, true);
});

test('行为_三星视线内进入射击并开火', () => {
  const 单位 = 初始化警察行为(0);
  const 感知 = { 视线: true, 距离: 20, 听觉: false };
  步进(单位, 感知, 3, 0.2);
  assert.equal(单位.状态, '发现');
  步进(单位, 感知, 3, 1);
  assert.ok(['追逐', '射击'].includes(单位.状态));
  步进(单位, 感知, 3, 0.1);
  assert.equal(单位.状态, '射击');
  const 射击 = 步进(单位, 感知, 3, 0.1);
  assert.equal(射击.开火, true);
  assert.equal(射击.追击, true);
});

test('行为_两星拔枪但用非致命的电击', () => {
  const 单位 = 初始化警察行为(0);
  const 感知 = { 视线: true, 距离: 5, 听觉: false };
  步进(单位, 感知, 2, 1.2);
  const 指令 = 步进(单位, 感知, 2, 0.2);
  assert.equal(指令.状态, '射击');
  assert.equal(指令.开火, false);
  assert.equal(指令.电击, true);
});

test('行为_丢失视线后转入搜索再放弃', () => {
  const 单位 = 初始化警察行为(0);
  步进(单位, { 视线: true, 距离: 20, 听觉: false }, 3, 1.5);
  assert.ok(单位.状态 === '追逐' || 单位.状态 === '射击');
  步进(单位, { 视线: false, 距离: 40, 听觉: false }, 3, 警察行为参数_待校准.失线秒 + 0.2);
  assert.equal(单位.状态, '搜索');
  步进(单位, { 视线: false, 距离: 200, 听觉: false }, 3, 通缉梯队(3).搜索秒 + 0.2);
  assert.equal(单位.状态, '放弃');
  const 结束 = 步进(单位, { 视线: false, 距离: 200, 听觉: false }, 3, 警察行为参数_待校准.放弃秒 + 0.2);
  assert.equal(结束.放弃, true);
});

test('行为_搜索中重新看见目标立刻回到追逐', () => {
  const 单位 = 初始化警察行为(0);
  步进(单位, { 视线: true, 距离: 20, 听觉: false }, 3, 1.5);
  步进(单位, { 视线: false, 距离: 40, 听觉: false }, 3, 警察行为参数_待校准.失线秒 + 0.2);
  assert.equal(单位.状态, '搜索');
  步进(单位, { 视线: true, 距离: 15, 听觉: false }, 3, 0.1);
  const 回追状态: string = 单位.状态;
  assert.ok(['追逐', '射击'].includes(回追状态));
});

test('行为_只有听觉也能从巡逻升到发现', () => {
  const 单位 = 初始化警察行为(0);
  assert.equal(单位.状态, '巡逻');
  步进(单位, { 视线: false, 距离: 30, 听觉: true }, 3, 0.1);
  assert.equal(单位.状态, '发现');
});

test('视线_高掩体阻挡两点之间的直射', () => {
  assert.equal(视线受阻({ x: -595, y: 0, z: -1196 }, { x: -581, y: 0, z: -1196 }), true);
  assert.equal(视线受阻({ x: -595, y: 0, z: -1250 }, { x: -581, y: 0, z: -1250 }), false);
});

test('感知_视距内且无遮挡才算看见_噪声半径内算听见', () => {
  const 从 = { x: 0, y: 0, z: 0 };
  const 近 = 观察判定({ 视距米: 50, 听力米: 20 }, 从, { x: 0, y: 0, z: 30 });
  assert.equal(近.视线, true);
  assert.equal(近.距离, 30);
  const 远 = 观察判定({ 视距米: 50, 听力米: 20 }, 从, { x: 0, y: 0, z: 120 });
  assert.equal(远.视线, false);
  assert.equal(远.听觉, false);
  const 室内 = 观察判定({ 视距米: 50, 听力米: 20, 室内: true }, 从, { x: 0, y: 0, z: 10 });
  assert.equal(室内.视线, false);
  const 枪声 = 观察判定({ 视距米: 50, 听力米: 20 }, 从, { x: 0, y: 0, z: 120 }, 200);
  assert.equal(枪声.听觉, true);
  assert.equal(听见声响(10, 12), true);
  assert.equal(听见声响(30, 12), false);
});

test('行为_非法时间步不推进也不炸', () => {
  const 单位 = 初始化警察行为(0);
  const 指令 = 推进警察行为(单位, { 视线: false, 距离: Number.NaN, 听觉: false }, 通缉梯队(3), Number.NaN);
  assert.equal(指令.状态, '巡逻');
  assert.equal(单位.计时, 0);
});
