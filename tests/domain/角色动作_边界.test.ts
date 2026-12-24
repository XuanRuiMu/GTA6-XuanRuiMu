import { test } from 'node:test';
import assert from 'node:assert/strict';
import { 解析角色动作输入, 角色动作状态机, 创建动作状态, 求解角色动作 } from '../../shared/domain/角色动作.js';

test('空对象_回退默认值', () => {
  const 输入 = 解析角色动作输入({});
  assert.equal(输入.moveX, 0);
  assert.equal(输入.moveY, 0);
  assert.equal(输入.character, 'lucia');
  const 机 = new 角色动作状态机('lucia');
  机.推进(输入, 16);
  assert.equal(机.当前状态().动作, 'idle');
});

test('缺少 moveX/moveY_使用 0', () => {
  const 输入 = 解析角色动作输入({ character: 'jason' });
  assert.equal(输入.moveX, 0);
  assert.equal(输入.moveY, 0);
});

test('非法 move 值_强制 0', () => {
  const 输入 = 解析角色动作输入({ 移动: 'maybe', character: 'lucia' });
  assert.equal(输入.moveX, 0);
});

test('冲刺标志非布尔_视为非冲刺', () => {
  const 输入 = 解析角色动作输入({ 移动: true, 冲刺: 'yes', character: 'lucia' });
  assert.equal(输入.speed, 0); // 非冲刺路径
});

test('speed 超出范围_强制 0', () => {
  const 输入 = 解析角色动作输入({ speed: 999, character: 'lucia' });
  assert.equal(输入.speed, 0);
});

test('speed 为负_强制 0', () => {
  const 输入 = 解析角色动作输入({ speed: -5, character: 'lucia' });
  assert.equal(输入.speed, 0);
});

test('speed 超上限 52_强制 0', () => {
  const 输入 = 解析角色动作输入({ speed: 100, character: 'lucia' });
  assert.equal(输入.speed, 0);
});

test('未知角色_回退为 lucia', () => {
  const 输入 = 解析角色动作输入({ character: 'unknown' });
  assert.equal(输入.character, 'lucia');
  const 机 = new 角色动作状态机('unknown');
  assert.equal(机.当前状态().角色, 'lucia');
});

test('动作状态机_移动后切回 idle', () => {
  const 机 = new 角色动作状态机('jason');
  机.推进(解析角色动作输入({ 移动: true }), 16);
  assert.equal(机.当前状态().动作, 'walk');
  机.推进(解析角色动作输入({}), 16);
  assert.equal(机.当前状态().动作, 'idle');
});

test('非法近战动作_不入白名单且回退为idle', () => {
  const 输入 = 解析角色动作输入({ actions: ['meleeFly'] });
  assert.deepEqual(输入.actions, []);
  const 机 = new 角色动作状态机('lucia');
  机.推进(输入, 16);
  assert.equal(机.当前状态().动作, 'idle');
});

test('近战动作_合法名进入解析结果', () => {
  const 输入 = 解析角色动作输入({ actions: ['meleeKick'] });
  assert.deepEqual(输入.actions, ['meleeKick']);
});

test('动作状态机_冲刺优先', () => {
  const 机 = new 角色动作状态机('lucia');
  机.推进(解析角色动作输入({ 移动: true, 冲刺: true, speed: 8 }), 16);
  assert.equal(机.当前状态().动作, 'sprint');
  机.推进(解析角色动作输入({ 移动: true, 冲刺: false }), 16);
  assert.equal(机.当前状态().动作, 'walk');
});

test('速度档边界_二点二走四跑六冲刺', () => {
  const 状态 = 创建动作状态();
  const 求 = (speed: number) => 求解角色动作({ ...解析角色动作输入({ 移动: true, speed }), speed }, 状态, 0).动作;
  assert.equal(求(2.19), 'walk');
  assert.equal(求(3.99), 'walk');
  assert.equal(求(4), 'run');
  assert.equal(求(5.99), 'run');
  assert.equal(求(6), 'sprint');
});
