import { test } from 'node:test';
import assert from 'node:assert/strict';
import { 创建战斗输入总线, 合并战斗输入, 扳机判定开火, 武器可连发, 武器连发间隔毫秒, 开火事件名, 战斗视角灵敏度, 开火扳机阈值, 瞄准续命毫秒, type 战斗派发事件 } from '../../client/ui/战斗输入.js';
import { 默认手柄参数 } from '../../client/ui/手柄参数.js';

function 建总线(武器 = 'smg', 事件: 战斗派发事件[] = []) {
  let 时刻 = 0;
  const 总线 = 创建战斗输入总线({
    派发: (事: 战斗派发事件) => 事件.push(事),
    现在: () => 时刻,
    取武器: () => 武器
  });
  return { 总线, 事件, 走: (毫秒: number) => { 时刻 += 毫秒; return 时刻; } };
}

test('战斗输入_手柄扳机过阈值触发开火', () => {
  const { 总线, 事件 } = 建总线('smg');
  总线.设置手柄({ 扳机量: 开火扳机阈值 - 0.05 });
  assert.equal(事件.length, 0);
  总线.设置手柄({ 扳机量: 0.6 });
  assert.equal(事件.length, 1);
  assert.deepEqual(事件[0], { 类型: '开火', 来源: '手柄', held: true });
  assert.equal(总线.取状态().射击, true);
});

test('战斗输入_扳机阈值判据单独成立', () => {
  assert.equal(扳机判定开火(0.34), false);
  assert.equal(扳机判定开火(0.35), true);
  assert.equal(扳机判定开火(1.8), true);
  assert.equal(扳机判定开火(-1), false);
  assert.equal(扳机判定开火('0.5'), true);
  assert.equal(扳机判定开火(NaN), false);
});

test('战斗输入_手柄瞄准键进瞄准并切低档灵敏度', () => {
  const { 总线, 事件 } = 建总线('pistol');
  总线.设置手柄({ 瞄准: true });
  assert.equal(总线.取状态().瞄准, true);
  assert.deepEqual(事件[0], { 类型: '瞄准', 来源: '手柄' });
  assert.equal(战斗视角灵敏度(默认手柄参数, 总线.取状态()), 默认手柄参数.瞄准灵敏度);
  assert.equal(战斗视角灵敏度(默认手柄参数, { 射击: false, 瞄准: false, 扳机量: 0 }), 默认手柄参数.视角灵敏度);
});

test('战斗输入_键鼠与手柄同时按下只开一枪', () => {
  const { 总线, 事件 } = 建总线('pistol');
  总线.设置键鼠({ 射击: true });
  总线.设置手柄({ 扳机量: 0.9 });
  const 开火 = 事件.filter(事 => 事.类型 === '开火');
  assert.equal(开火.length, 1);
  assert.equal(开火[0].来源, '键鼠');
  assert.equal(总线.取状态().射击, true);
});

test('战斗输入_两个来源的换弹在冷却内只触发一次', () => {
  const { 总线, 事件 } = 建总线('pistol');
  assert.equal(总线.换弹('键鼠'), true);
  assert.equal(总线.换弹('手柄'), false);
  assert.equal(事件.filter(事 => 事.类型 === '换弹').length, 1);
});

test('战斗输入_松开后状态归位并能再次开火', () => {
  const { 总线, 事件 } = 建总线('pistol');
  总线.设置键鼠({ 射击: true, 瞄准: true });
  总线.设置手柄({ 扳机量: 0.7 });
  总线.设置键鼠({ 射击: false, 瞄准: false });
  总线.设置手柄({ 扳机量: 0, 瞄准: false });
  assert.deepEqual(总线.取状态(), { 射击: false, 瞄准: false, 扳机量: 0 });
  总线.设置键鼠({ 射击: true });
  assert.equal(事件.filter(事 => 事.类型 === '开火').length, 2);
});

test('战斗输入_非连发武器按住只打一发', () => {
  const { 总线, 事件, 走 } = 建总线('pistol');
  总线.设置键鼠({ 射击: true });
  for (let 次 = 0; 次 < 20; 次++) { 走(16); 总线.每帧(); }
  assert.equal(事件.filter(事 => 事.类型 === '开火').length, 1);
});

test('战斗输入_连发武器按住按射速补发', () => {
  const { 总线, 事件, 走 } = 建总线('rifle');
  assert.equal(武器连发间隔毫秒('rifle'), 100);
  总线.设置手柄({ 扳机量: 1 });
  for (let 次 = 0; 次 < 50; 次++) { 走(10); 总线.每帧(); }
  const 开火 = 事件.filter(事 => 事.类型 === '开火');
  assert.ok(开火.length >= 4 && 开火.length <= 6, `射速补发次数 ${开火.length} 不在 4-6`);
  assert.ok(开火.every(事 => 事.held === true));
});

test('战斗输入_非连发武器首枪带 held 假', () => {
  const { 总线, 事件 } = 建总线('pistol');
  总线.设置手柄({ 扳机量: 1 });
  const 首条 = 事件[0];
  assert.equal(首条.类型, '开火');
  assert.equal(首条.类型 === '开火' ? 首条.held : null, false);
  assert.equal(武器可连发('pistol'), false);
  assert.equal(武器可连发('smg'), true);
  assert.equal(武器可连发('不存在的枪'), false);
});

test('战斗输入_瞄准按住只按续命间隔续期', () => {
  const { 总线, 事件, 走 } = 建总线('pistol');
  总线.设置手柄({ 瞄准: true });
  for (let 次 = 0; 次 < 10; 次++) { 走(10); 总线.每帧(); }
  const 瞄准 = 事件.filter(事 => 事.类型 === '瞄准');
  assert.equal(瞄准.length, Math.floor(100 / 瞄准续命毫秒) + 1);
});

test('战斗输入_合并取并集与扳机最大值', () => {
  assert.deepEqual(
    合并战斗输入({ 射击: false, 瞄准: false, 扳机量: 0.2 }, { 射击: true, 瞄准: true, 扳机量: 0.8 }),
    { 射击: true, 瞄准: true, 扳机量: 0.8 }
  );
  assert.deepEqual(合并战斗输入({ 射击: true, 瞄准: true, 扳机量: 2 }, { 射击: false, 瞄准: false, 扳机量: -3 }), { 射击: true, 瞄准: true, 扳机量: 1 });
});

test('战斗输入_销毁后不再派发', () => {
  const { 总线, 事件 } = 建总线('smg');
  总线.设置键鼠({ 射击: true });
  总线.销毁();
  总线.设置键鼠({ 射击: true });
  总线.每帧(1000);
  assert.equal(事件.filter(事 => 事.类型 === '开火').length, 1);
});

test('战斗输入_空手开火走挥拳事件，持械才发枪声事件', () => {
  assert.equal(开火事件名('fists'), 'leonida:punch');
  assert.equal(开火事件名('pistol'), 'leonida:fire');
  assert.equal(开火事件名('smg'), 'leonida:fire');
  assert.equal(开火事件名('grenade'), 'leonida:fire');
  assert.equal(开火事件名(undefined), 'leonida:fire');
  assert.equal(开火事件名(null), 'leonida:fire');
});
