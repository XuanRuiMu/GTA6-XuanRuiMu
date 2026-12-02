import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createFireEscapes, 取消防梯键 } from '../../client/world/js/fire-escapes.js';

const 一架 = { x: 12.5, y: 3, z: -40.25, ry: 0.4, facing: 0, storey: 5, h: 12 };

function 建系统() {
  return createFireEscapes({ add() {} } as unknown as Parameters<typeof createFireEscapes>[0]);
}

test('消防梯去重_键把位置与朝向都算进去', () => {
  assert.equal(取消防梯键(一架), 取消防梯键({ ...一架 }));
  assert.notEqual(取消防梯键(一架), 取消防梯键({ ...一架, x: 12.6 }));
  assert.notEqual(取消防梯键(一架), 取消防梯键({ ...一架, facing: 1.6 }));
});

test('消防梯去重_同一架梯子一次更新里只放一次', () => {
  const 系统 = 建系统();
  系统.begin(0, 0);
  系统.add(一架);
  系统.add(一架);
  系统.add({ ...一架 });
  系统.end();
  assert.equal(系统.meshes[0].count, 1);
});

test('消防梯去重_位置不同的梯子都要保留', () => {
  const 系统 = 建系统();
  系统.begin(0, 0);
  系统.add(一架);
  系统.add({ ...一架, x: 18.5 });
  系统.end();
  assert.equal(系统.meshes[0].count, 2);
});

test('消防梯去重_新一次更新会重新计数', () => {
  const 系统 = 建系统();
  系统.begin(0, 0);
  系统.add(一架);
  系统.end();
  系统.begin(0, 0);
  系统.add(一架);
  系统.end();
  assert.equal(系统.meshes[0].count, 1);
});
