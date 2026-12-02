import { test } from 'node:test';
import assert from 'node:assert/strict';
import { 格子边长, 格子中心透明度, 空格子列表, 取像素透明度 } from '../../shared/domain/树冠图谱.js';

const 造图 = (尺寸: number, 格数: number, 画格: (格: number) => boolean): Uint8Array => {
  const 数据 = new Uint8Array(尺寸 * 尺寸 * 4);
  const 边长 = 尺寸 / 格数;
  for (let 格 = 0; 格 < 格数 * 格数; 格++) {
    if (!画格(格)) continue;
    const 列起 = Math.floor((格 % 2) * 边长);
    const 行起 = Math.floor(Math.floor(格 / 2) * 边长);
    for (let y = 行起; y < 行起 + 边长; y++) {
      for (let x = 列起; x < 列起 + 边长; x++) {
        const i = (y * 尺寸 + x) * 4;
        数据[i] = 170;
        数据[i + 1] = 128;
        数据[i + 2] = 0;
        数据[i + 3] = 255;
      }
    }
  }
  return 数据;
};

test('格子边长按尺寸与格数整除', () => {
  assert.equal(格子边长(1024, 2), 512);
  assert.equal(格子边长(1024, 4), 256);
});

test('四格全画时没有空格子', () => {
  const 数据 = 造图(64, 2, () => true);
  assert.deepEqual(空格子列表(数据, 64, 2), []);
  for (let 格 = 0; 格 < 4; 格++) assert.equal(格子中心透明度(数据, 64, 2, 格), 255);
});

test('少画一格时能精确指出是哪一格', () => {
  const 数据 = 造图(64, 2, (格) => 格 !== 3);
  assert.deepEqual(空格子列表(数据, 64, 2), [3]);
  assert.equal(格子中心透明度(数据, 64, 2, 3), 0);
});

test('全空图谱会列出全部四格', () => {
  const 数据 = 造图(64, 2, () => false);
  assert.deepEqual(空格子列表(数据, 64, 2), [0, 1, 2, 3]);
});

test('越界取像素被钳到边界，不返回 undefined', () => {
  const 数据 = 造图(64, 2, () => true);
  assert.equal(取像素透明度(数据, 64, -50, -50), 255);
  assert.equal(取像素透明度(数据, 64, 9999, 9999), 255);
});

test('叶片之间的空隙是透明，属正常情况，不算空格子', () => {
  const 数据 = 造图(64, 2, () => true);
  const 中心x = 8, 中心y = 8;
  数据[(中心y * 64 + 中心x) * 4 + 3] = 0;
  assert.equal(取像素透明度(数据, 64, 中心x, 中心y), 0);
  assert.deepEqual(空格子列表(数据, 64, 2), []);
});
