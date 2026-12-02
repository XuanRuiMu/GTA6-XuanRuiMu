import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  规范化战斗姿态, 是否抢占全身, 上半身动作, 分层权重, 权重平滑, 转身重心偏移, 脚部贴地偏移, 过渡动作, 空战斗姿态
} from '../../client/world/js/持枪姿态.js';

test('战斗姿态_非法字段回落到默认且数值夹紧', () => {
  const 结果 = 规范化战斗姿态({ 正在瞄准: 'yes', 掩体高度类型: '超高', 持枪类型: '火箭筒', 瞄准俯仰角: 9, 当前武器后坐力进度: -3 });
  assert.equal(结果.正在瞄准, false);
  assert.equal(结果.掩体高度类型, '无');
  assert.equal(结果.持枪类型, '无');
  assert.equal(结果.瞄准俯仰角, 1);
  assert.equal(结果.当前武器后坐力进度, 0);
  assert.deepEqual(规范化战斗姿态(null), { ...空战斗姿态 });
});

test('上半身动作_换弹优先于开枪_开枪优先于瞄准', () => {
  const 持枪 = { 持枪类型: '步枪', 正在瞄准: true, 正在开枪: true, 正在换弹: true };
  assert.equal(上半身动作(持枪, '奔跑'), 'reload');
  assert.equal(上半身动作({ ...持枪, 正在换弹: false }, '奔跑'), 'fire');
  assert.equal(上半身动作({ ...持枪, 正在换弹: false, 正在开枪: false }, '奔跑'), 'aim');
});

test('上半身动作_空手不持枪时不开上层动作', () => {
  assert.equal(上半身动作({ 持枪类型: '无', 正在瞄准: true }, '奔跑'), '');
  assert.equal(上半身动作({ 持枪类型: '无' }, '蹲伏'), 'crouch');
});

test('分层权重_行进中持枪上层权重降低但保持可见', () => {
  const 行进 = 分层权重({ 持枪类型: '手枪', 正在瞄准: false }, '奔跑', true);
  const 站立 = 分层权重({ 持枪类型: '手枪', 正在瞄准: false }, '站立', false);
  assert.equal(行进.上半身动作, 'idle');
  assert.equal(站立.上半身动作, 'idle');
  assert.ok(行进.上半身 < 站立.上半身);
  assert.ok(行进.上半身 >= 0.4);
  assert.equal(行进.下半身, 1);
});

test('分层权重_蹲伏低掩体上半身仍可瞄准且不归零', () => {
  const 权重 = 分层权重({ 持枪类型: '霰弹枪', 正在瞄准: true, 在掩体: true, 掩体高度类型: '低' }, '蹲伏', false);
  assert.equal(权重.上半身动作, 'aim');
  assert.ok(权重.上半身 > 0.4);
  assert.equal(权重.抢占全身, false);
});

test('分层权重_受伤倒地载具抢占全身轨道', () => {
  for (const 状态 of ['受伤', '倒地', '载具']) {
    const 权重 = 分层权重({ 持枪类型: '步枪', 正在瞄准: true }, 状态);
    assert.equal(权重.抢占全身, true);
    assert.equal(权重.上半身动作, '');
  }
  assert.equal(是否抢占全身('奔跑'), false);
});

test('权重平滑_逐帧逼近不跳变且有上限速度', () => {
  let 值 = 0;
  for (let 帧 = 0; 帧 < 30; 帧++) 值 = 权重平滑(值, 0.78, 1 / 60);
  assert.ok(值 > 0.7 && 值 <= 0.78);
  const 一帧 = 权重平滑(0, 1, 1 / 60);
  assert.ok(一帧 < 0.2);
  assert.equal(权重平滑(0.5, 0.5, 1 / 60), 0.5);
  assert.equal(权重平滑(Number.NaN, 0.4, 0), 0);
});

test('转身重心_急转产生侧倾且随速度增大', () => {
  const 慢 = 转身重心偏移(3, 2);
  const 快 = 转身重心偏移(3, 8);
  assert.ok(Math.abs(快.侧倾) > Math.abs(慢.侧倾));
  assert.ok(Math.abs(快.侧倾) <= 0.22);
  assert.ok(Math.abs(转身重心偏移(0, 8).侧倾) < 1e-12);
  assert.ok(Math.abs(转身重心偏移(3, 0).前后) < 1e-12);
});

test('脚部贴地_给出抬脚与陷入量与坡度', () => {
  const 上坡 = 脚部贴地偏移(0.2, 0.05, 0.1);
  assert.ok(上坡.抬脚 > 0);
  assert.equal(上坡.抬脚 <= 0.35, true);
  const 下坡 = 脚部贴地偏移(-0.3, 0.1, 0.1);
  assert.equal(下坡.抬脚, 0);
  assert.ok(下坡.坡度 < 0);
  assert.deepEqual(脚部贴地偏移(0, 0, 0), { 抬脚: 0, 陷入: 0, 坡度: 0 });
});

test('过渡时长_跑走站之间各自不同且同状态为零', () => {
  assert.equal(过渡动作('run', 'run'), 0);
  assert.ok(过渡动作('run', 'walk') > 0);
  assert.ok(过渡动作('run', 'idle') > 过渡动作('walk', 'idle'));
  assert.ok(过渡动作('未知', '未知二') > 0);
});
