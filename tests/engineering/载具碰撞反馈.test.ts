import { test } from 'node:test';
import assert from 'node:assert/strict';
import { 载具冲击速度 } from '../../client/world/js/vehicle-physics.js';

test('载具冲击速度_正撞墙_取前进速度', () => {
  const entity = { heading: 0, speed: 20, vx: 0, vz: 0 };
  assert.equal(载具冲击速度(entity, 0, -1), 20);
});

test('载具冲击速度_侧滑贴墙_法向速度为零', () => {
  const entity = { heading: 0, speed: 18, vx: 0, vz: 0 };
  assert.ok(Math.abs(载具冲击速度(entity, 1, 0)) < 1e-9);
});

test('载具冲击速度_静止_为零', () => {
  const entity = { heading: Math.PI / 3, speed: 0, vx: 0, vz: 0 };
  assert.ok(Math.abs(载具冲击速度(entity, 0.5, 0.5)) < 1e-9);
});

test('载具冲击速度_倒车撞墙_取负向速度', () => {
  const entity = { heading: 0, speed: -8, vx: 0, vz: 0 };
  assert.equal(载具冲击速度(entity, 0, 1), 8);
});
