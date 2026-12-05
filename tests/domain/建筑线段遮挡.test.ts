import { test } from 'node:test';
import assert from 'node:assert/strict';
import { 线段穿体比例 } from '../../client/world/js/建筑碰撞.js';

const 体 = { minX: 10, maxX: 14, minZ: -2, maxZ: 2, minY: 0, maxY: 12 };

test('线段遮挡_正前方墙体给出进入比例', () => {
  const 比例 = 线段穿体比例(体, 0, 1.5, 0, 30, 1.5, 0);
  assert.ok(比例 !== null && Math.abs(比例 - 10 / 30) < 1e-6, `实测 ${比例}`);
});

test('线段遮挡_目标在墙前不遮挡', () => {
  assert.equal(线段穿体比例(体, 0, 1.5, 0, 8, 1.5, 0), null);
});

test('线段遮挡_完全错开或在墙上方都不遮挡', () => {
  assert.equal(线段穿体比例(体, 0, 1.5, 8, 30, 1.5, 8), null);
  assert.equal(线段穿体比例(体, 0, 20, 0, 30, 20, 0), null);
});

test('线段遮挡_低矮物体不算建筑遮挡', () => {
  const 矮 = { minX: 10, maxX: 14, minZ: -2, maxZ: 2, minY: 0, maxY: 0.8 };
  assert.equal(线段穿体比例(矮, 0, 1.5, 0, 30, 1.5, 0), null);
});

test('线段遮挡_带洞多边形穿入院落仍按外环遮挡', () => {
  const 外环 = [{ x: 10, z: -6 }, { x: 20, z: -6 }, { x: 20, z: 6 }, { x: 10, z: 6 }];
  const 洞 = [{ x: 12, z: -1 }, { x: 18, z: -1 }, { x: 18, z: 1 }, { x: 12, z: 1 }];
  const 带洞 = { minX: 10, maxX: 20, minZ: -6, maxZ: 6, minY: 0, maxY: 12, polygon: { outer: 外环, holes: [洞] } };
  assert.ok(Math.abs((线段穿体比例(带洞, 0, 1.5, 0, 30, 1.5, 0) ?? 0) - 10 / 30) < 1e-6);
  assert.ok(Math.abs((线段穿体比例(带洞, 0, 1.5, 4, 30, 1.5, 4) ?? 0) - 10 / 30) < 1e-6);
});

test('线段遮挡_旋转盒体按朝向判定', () => {
  const 旋转 = { minX: -3, maxX: 3, minZ: -0.5, maxZ: 0.5, minY: 0, maxY: 12, obb: { cx: 10, cz: 0, cs: 0, sn: 1, hx: 3, hz: 0.5 } };
  assert.ok(线段穿体比例(旋转, 0, 1.5, 0, 20, 1.5, 0) !== null);
  assert.equal(线段穿体比例(旋转, 0, 1.5, 4, 20, 1.5, 4), null);
});
