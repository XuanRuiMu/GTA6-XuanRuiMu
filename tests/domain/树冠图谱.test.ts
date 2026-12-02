import { test } from 'node:test';
import assert from 'node:assert/strict';
import { 格子边长, 格子中心透明度, 空格子列表, 格子覆盖率, 格子最低覆盖率, 取像素透明度, 膨胀颜色, 透明像素平均色 } from '../../shared/domain/树冠图谱.js';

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

test('一格中心落在叶片空隙不算空格：判据看整格覆盖率而不是单点', () => {
  const 数据 = 造图(64, 2, () => true);
  const 中心x = 16, 中心y = 16;
  数据[(中心y * 64 + 中心x) * 4 + 3] = 0;
  assert.equal(取像素透明度(数据, 64, 中心x, 中心y), 0, '中心确实是透明的');
  assert.equal(格子中心透明度(数据, 64, 2, 0), 0);
  assert.ok(格子覆盖率(数据, 64, 2, 0) > 0.99, '整格覆盖率仍然接近满格');
  assert.deepEqual(空格子列表(数据, 64, 2), [], '不得因此报空格子');
});

test('整格不透明像素不足三成时才算空格子', () => {
  const 数据 = 造图(64, 2, () => true);
  let 清 = 0;
  for (let y = 0; y < 32; y++) {
    for (let x = 0; x < 32; x++) {
      数据[(y * 64 + x) * 4 + 3] = 0;
      清++;
    }
  }
  assert.ok(清 > 0);
  assert.equal(格子覆盖率(数据, 64, 2, 0), 0, '整格清空后覆盖率必须为 0');
  assert.deepEqual(空格子列表(数据, 64, 2), [0]);
});

test('覆盖率阈值是百分之三', () => {
  assert.equal(格子最低覆盖率, 0.03);
});

test('膨胀把透明像素的 RGB 换成相邻不透明像素的颜色，alpha 一律不动', () => {
  const 数据 = 造图(32, 1, () => true);
  for (let i = 0; i < 32 * 32; i++) {
    const 透明 = i >= 8 && i < 16;
    数据[i * 4 + 3] = 透明 ? 0 : 255;
    数据[i * 4] = 透明 ? 170 : 40;
    数据[i * 4 + 1] = 透明 ? 128 : 120;
    数据[i * 4 + 2] = 透明 ? 0 : 30;
  }
  const 前 = 透明像素平均色(数据, 32);
  const 轮 = 膨胀颜色(数据, 32, 32);
  const 后 = 透明像素平均色(数据, 32);
  assert.ok(轮 > 0);
  assert.ok(前[0] > 160, '膨胀前透明区应是暖黄底色，实际 ' + 前.join(','));
  assert.deepEqual(后, [40, 120, 30], '膨胀后透明区 RGB 必须等于相邻叶片的绿色');
  for (let i = 0; i < 32 * 32; i++) {
    if (i >= 8 && i < 16) assert.equal(数据[i * 4 + 3], 0, '第 ' + i + ' 个像素的 alpha 必须保持 0');
  }
});

test('底色从暖黄换成中性绿后，透明区不再偏暖', () => {
  const 数据 = new Uint8Array(16 * 16 * 4);
  for (let i = 0; i < 16 * 16; i++) {
    数据[i * 4] = 64;
    数据[i * 4 + 1] = 88;
    数据[i * 4 + 2] = 44;
    数据[i * 4 + 3] = 0;
  }
  const 均 = 透明像素平均色(数据, 16);
  assert.ok(均[0] < 100 && 均[1] > 均[0], '透明区平均色应为绿色系，实际 ' + 均.join(','));
  assert.ok(!(均[0] > 140 && 均[1] > 100), '不应触发暖色告警');
});
