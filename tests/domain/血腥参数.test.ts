import { test } from 'node:test';
import assert from 'node:assert/strict';
import { 出血设置存储键, 血腥度存储键, 断肢设置存储键, 血腥度上限, 夹血腥度 } from '../../shared/domain/血腥参数.js';

test('血腥参数_存储键与上限唯一', () => {
  assert.equal(出血设置存储键, 'leonida.gore');
  assert.equal(血腥度存储键, 'leonida.goreLevel');
  assert.equal(断肢设置存储键, 'leonida.dismemberment');
  assert.equal(血腥度上限, 3);
});

test('血腥参数_夹血腥度取整并夹住边界', () => {
  assert.equal(夹血腥度(2.4), 2);
  assert.equal(夹血腥度(-5), 0);
  assert.equal(夹血腥度(99), 3);
  assert.equal(夹血腥度('2'), 2);
  assert.equal(夹血腥度(undefined), 3);
  assert.equal(夹血腥度(Number.NaN), 3);
});
