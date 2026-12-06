import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { 剔除判定, 投影剔除半径 } from '../../shared/domain/距离剔除.js';

const 剔除源码 = readFileSync(new URL('../../client/world/js/场景剔除.js', import.meta.url), 'utf8');

test('实例化投影物按实例包围球建表', () => {
  assert.match(剔除源码, /if \(object\.isInstancedMesh\) \{/);
  assert.match(剔除源码, /球 = object\.boundingSphere/);
  assert.match(剔除源码, /const 球 = 取包围球\(o\);/);
});

test('切片判定时刷实例包围球', () => {
  assert.match(剔除源码, /项\.实例球 && 项\.mesh\.boundingSphere/);
  assert.match(剔除源码, /项\.mesh\.matrixWorld\.elements\[12\]/);
});

test('实例球标记在投影列表条目上', () => {
  assert.match(剔除源码, /实例球: Boolean\(o\.isInstancedMesh && o\.boundingSphere\)/);
});

test('几何球落在原点时城市树被误剔除', () => {
  const 投影半径 = 投影剔除半径(220, 1.25);
  assert.equal(投影半径, 275);
  const 几何球判距 = Math.min(投影半径, 140) + 7.4;
  assert.equal(剔除判定(2013.8 * 2013.8, 几何球判距 * 几何球判距, true), false);
});

test('实例球读数下同一片树保留投影', () => {
  const 投影半径 = 投影剔除半径(220, 1.25);
  const 实例球判距 = 投影半径 + 35.1;
  assert.equal(剔除判定(57.7 * 57.7, 实例球判距 * 实例球判距, false), true);
  assert.equal(剔除判定(57.7 * 57.7, 实例球判距 * 实例球判距, true), null);
});

test('远处的树仍然被剔除', () => {
  const 投影半径 = 投影剔除半径(220, 1.25);
  const 实例球判距 = 投影半径 + 79.4;
  assert.equal(剔除判定(1500 * 1500, 实例球判距 * 实例球判距, true), false);
});
