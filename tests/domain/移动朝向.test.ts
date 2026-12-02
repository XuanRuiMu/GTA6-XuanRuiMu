import { test } from 'node:test';
import assert from 'node:assert/strict';
import { 按键到移动方向, 相机水平前向, 朝向跟随移动, 归一化角, 点积 } from '../../client/world/js/移动朝向.js';

test('移动朝向_按 W 的移动方向与相机水平前向点积为一', () => {
  for (const 偏航 of [0, Math.PI / 4, Math.PI / 2, Math.PI, -Math.PI / 3, Math.PI * 1.5]) {
    const 前向 = 相机水平前向(偏航);
    const 移动 = 按键到移动方向(偏航, 1);
    assert.ok(Math.abs(点积(移动, 前向) - 1) < 1e-9, `偏航 ${偏航} 时点积应为 1`);
    assert.ok(Math.abs(Math.hypot(移动.x, 移动.z) - 1) < 1e-9);
  }
});

test('移动朝向_相机转九十度后按 W 的移动方向跟着转九十度', () => {
  const 原 = 按键到移动方向(0, 1);
  const 转 = 按键到移动方向(Math.PI / 2, 1);
  assert.ok(Math.abs(原.x) < 1e-9 && Math.abs(原.z - 1) < 1e-9);
  assert.ok(Math.abs(转.x - 1) < 1e-9 && Math.abs(转.z) < 1e-9);
  assert.ok(Math.abs(点积(原, 转)) < 1e-9);
});

test('移动朝向_实体朝向随后跟上相机给出的移动方向', () => {
  const 移动 = 按键到移动方向(Math.PI / 3, 1);
  assert.ok(Math.abs(朝向跟随移动(移动) - Math.PI / 3) < 1e-9);
  assert.equal(朝向跟随移动({ x: 0, z: 0 }, 1.25), 1.25);
});

test('移动朝向_按 S 的移动方向与相机后向点积为一', () => {
  const 偏航 = Math.PI / 5;
  const 后向 = { x: -Math.sin(偏航), z: -Math.cos(偏航) };
  const 移动 = 按键到移动方向(偏航, -1);
  assert.ok(Math.abs(点积(移动, 后向) - 1) < 1e-9);
});

test('移动朝向_贴墙时按 S 的位移方向仍是相机后向', () => {
  const 偏航 = Math.PI * 0.75;
  const 移动 = 按键到移动方向(偏航, -1);
  const 后向 = { x: -Math.sin(偏航), z: -Math.cos(偏航) };
  assert.ok(点积(移动, 后向) > 0.99);
  assert.ok(Math.abs(点积(移动, 相机水平前向(偏航))) > 0.99);
});

test('移动朝向_角度归一化到正负派之间', () => {
  assert.ok(Math.abs(归一化角(Math.PI * 3) - Math.PI) < 1e-9 || Math.abs(归一化角(Math.PI * 3) + Math.PI) < 1e-9);
  assert.ok(Math.abs(归一化角(-Math.PI * 1.5) - Math.PI / 2) < 1e-9);
  assert.equal(归一化角(Number.NaN), 0);
});
