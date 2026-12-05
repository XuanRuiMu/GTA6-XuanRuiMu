import { test } from 'node:test';
import assert from 'node:assert/strict';
import { 在任务交互提示范围内, 任务交互提示半径 } from '../../shared/domain/任务交互提示.js';

test('任务交互提示_五米内可达', () => {
  assert.equal(任务交互提示半径, 5);
  assert.equal(在任务交互提示范围内({ x: 0, z: 0 }, { x: 3, z: 4 }), true);
  assert.equal(在任务交互提示范围内({ x: 100, z: -40 }, { x: 100, z: -36.5 }), true);
});

test('任务交互提示_五米外不可达', () => {
  assert.equal(在任务交互提示范围内({ x: 0, z: 0 }, { x: 3.2, z: 4 }), false);
  assert.equal(在任务交互提示范围内({ x: 0, z: 0 }, { x: 600, z: 0 }), false);
});

test('任务交互提示_缺目标或玩家坐标时不发布', () => {
  assert.equal(在任务交互提示范围内({ x: 0, z: 0 }, null), false);
  assert.equal(在任务交互提示范围内({ x: 0, z: 0 }, undefined), false);
  assert.equal(在任务交互提示范围内(null, { x: 0, z: 0 }), false);
  assert.equal(在任务交互提示范围内({ x: 0, z: 0 }, {}), false);
  assert.equal(在任务交互提示范围内({ x: Number.NaN, z: 0 }, { x: 0, z: 0 }), false);
});

test('任务交互提示_半径可覆写且非法半径回落到默认', () => {
  assert.equal(在任务交互提示范围内({ x: 0, z: 0 }, { x: 8, z: 0 }, 10), true);
  assert.equal(在任务交互提示范围内({ x: 0, z: 0 }, { x: 8, z: 0 }), false);
  assert.equal(在任务交互提示范围内({ x: 0, z: 0 }, { x: 4, z: 0 }, Number.NaN), true);
});
