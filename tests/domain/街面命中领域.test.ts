import { test } from 'node:test';
import assert from 'node:assert/strict';
import { 街面命中参数, 归一化方向, 射线命中行人, 射线命中车体 } from '../../shared/domain/街面命中领域.js';

const 前 = { x: 0, y: 0, z: 1 };

test('街面命中_归一化方向拒绝零向量与非法值', () => {
  assert.equal(归一化方向({ x: 0, y: 0, z: 0 }), null);
  assert.equal(归一化方向(null), null);
  assert.equal(归一化方向({ x: Number.NaN, y: 0, z: 1 }), null);
  const 单位 = 归一化方向({ x: 0, y: 0, z: 10 });
  assert.ok(单位);
  assert.ok(Math.abs(单位!.z - 1) < 1e-12);
});

test('街面命中_行人正前方命中并给出血点', () => {
  const 命中 = 射线命中行人({ x: 0, y: 1.2, z: 0 }, 前, { x: 0, z: 10 }, 50);
  assert.ok(命中);
  assert.ok(Math.abs(命中!.距离 - 10) < 1e-9);
  assert.ok(Math.abs(命中!.z - 10) < 1e-9);
  assert.ok(Math.abs(命中!.y - 1.2) < 1e-9);
});

test('街面命中_行人偏出半径或超射程不命中', () => {
  assert.equal(射线命中行人({ x: 0, y: 1.2, z: 0 }, 前, { x: 街面命中参数.行人半径 + 0.05, z: 10 }, 50), null);
  assert.equal(射线命中行人({ x: 0, y: 1.2, z: 0 }, 前, { x: 0, z: 10 }, 9), null);
  assert.equal(射线命中行人({ x: 0, y: 1.2, z: 0 }, 前, { x: 0, z: -10 }, 50), null);
});

test('街面命中_行人低于脚踝或高于头顶不命中', () => {
  assert.equal(射线命中行人({ x: 0, y: 0.1, z: 0 }, 前, { x: 0, z: 10 }, 50), null);
  assert.equal(射线命中行人({ x: 0, y: 2.1, z: 0 }, 前, { x: 0, z: 10 }, 50), null);
  const 命中 = 射线命中行人({ x: 0, y: 1.7, z: 0 }, 前, { x: 0, z: 10 }, 50);
  assert.ok(命中, '身高范围内 1.7 米应可命中');
});

test('街面命中_车体正前方命中并给出面法线', () => {
  const 命中 = 射线命中车体({ x: 0, y: 1, z: 0 }, 前, { x: 0, z: 10, yaw: 0 }, 50);
  assert.ok(命中);
  assert.ok(Math.abs(命中!.距离 - (10 - 街面命中参数.车长半)) < 1e-9);
  assert.ok(命中!.法向前 < 0, '迎面命中时法线朝向来车方向');
});

test('街面命中_车体宽度外与车顶上方不命中', () => {
  assert.equal(射线命中车体({ x: 街面命中参数.车宽半 + 0.2, y: 1, z: 0 }, 前, { x: 0, z: 10, yaw: 0 }, 50), null);
  assert.equal(射线命中车体({ x: 0, y: 3, z: 0 }, 前, { x: 0, z: 10, yaw: 0 }, 50), null);
  assert.equal(射线命中车体({ x: 0, y: 1, z: 0 }, 前, { x: 0, z: 10, yaw: 0 }, 5), null);
});

test('街面命中_车体随朝向旋转', () => {
  const 命中 = 射线命中车体({ x: 0, y: 1, z: 0 }, 前, { x: 0, z: 10, yaw: Math.PI / 2 }, 50);
  assert.ok(命中, '车横过来时正面仍应命中车侧');
  assert.ok(Math.abs(命中!.距离 - (10 - 街面命中参数.车宽半)) < 1e-9);
  const 竖车远处 = 射线命中车体({ x: 0, y: 1, z: 0 }, 前, { x: 12, z: 10, yaw: Math.PI / 2 }, 50);
  assert.equal(竖车远处, null, '横向车身不再覆盖原射线');
});
