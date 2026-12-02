import { test } from 'node:test';
import assert from 'node:assert/strict';
import { 投影剔除半径, 分块剔除半径, 切片区间, 剔除判定 } from '../../shared/domain/距离剔除.js';

test('投影剔除半径按阴影远平面放大', () => {
  assert.equal(投影剔除半径(220, 1.25), 275);
  assert.equal(投影剔除半径(600, 1), 600);
});

test('投影剔除半径对非法输入回落到默认值', () => {
  assert.equal(投影剔除半径(Number.NaN, 1.25), 275);
  assert.equal(投影剔除半径(-10, 2), 440);
  assert.equal(投影剔除半径(220, Number.NaN), 220);
});

test('分块剔除半径取视距与下限的较大者', () => {
  assert.equal(分块剔除半径(600, 900), 900);
  assert.equal(分块剔除半径(1400, 900), 1400);
  assert.equal(分块剔除半径(0, 0), 0);
});

test('切片区间按上限推进且不越过总数', () => {
  assert.deepEqual(切片区间(5000, 2048, 0), { 起点: 0, 终点: 2048, 下一帧起点: 2048 });
  assert.deepEqual(切片区间(5000, 2048, 2048), { 起点: 2048, 终点: 4096, 下一帧起点: 4096 });
  assert.deepEqual(切片区间(5000, 2048, 4096), { 起点: 4096, 终点: 5000, 下一帧起点: 0 });
});

test('切片区间在末段回绕到零起点', () => {
  assert.equal(切片区间(100, 30, 90).下一帧起点, 0);
  assert.equal(切片区间(100, 30, 90).终点, 100);
});

test('切片区间对空列表与零上限安全', () => {
  assert.deepEqual(切片区间(0, 10, 5), { 起点: 0, 终点: 0, 下一帧起点: 0 });
  assert.deepEqual(切片区间(10, 0, 0), { 起点: 0, 终点: 1, 下一帧起点: 1 });
});

test('切片区间把越界起点折回列表内', () => {
  assert.deepEqual(切片区间(10, 3, 25), { 起点: 5, 终点: 8, 下一帧起点: 8 });
  assert.deepEqual(切片区间(10, 3, -2), { 起点: 8, 终点: 10, 下一帧起点: 0 });
});

test('剔除判定只在状态翻转时返回新状态', () => {
  assert.equal(剔除判定(100, 250, true), null);
  assert.equal(剔除判定(400, 250, true), false);
  assert.equal(剔除判定(400, 250, false), null);
  assert.equal(剔除判定(100, 250, false), true);
});

test('剔除判定遇到非有限值不做改动', () => {
  assert.equal(剔除判定(Number.NaN, 250, true), null);
  assert.equal(剔除判定(100, Number.POSITIVE_INFINITY, false), null);
});

test('剔除边界：恰好等于半径视为范围外', () => {
  assert.equal(剔除判定(250 * 250, 250 * 250, true), false);
  assert.equal(剔除判定(250 * 250 - 1, 250 * 250, true), null);
});
