import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { 解码城市高度, 楼顶高度, 取格高度, 网格统计, 城市高度单位, 城市高度标记 } from '../../shared/domain/城市高度领域.js';

function 打包(列: number, 行: number, 格大小: number, 最小x: number, 最小z: number, 格们: number[]): Uint8Array {
  const 头 = new DataView(new ArrayBuffer(24));
  头.setUint32(0, 城市高度标记, true);
  头.setUint32(4, 列, true);
  头.setUint32(8, 行, true);
  头.setFloat32(12, 格大小, true);
  头.setFloat32(16, 最小x, true);
  头.setFloat32(20, 最小z, true);
  const 字节: number[] = [];
  const 写 = (值: number) => {
    let v = 值;
    while (v >= 128) {
      字节.push((v & 127) | 128);
      v = Math.floor(v / 128);
    }
    字节.push(v);
  };
  for (let j = 0; j < 行; j++) {
    let i = 0;
    while (i < 列) {
      let 空长 = 0;
      while (i + 空长 < 列 && 格们[j * 列 + i + 空长] === 0) 空长++;
      写(空长);
      i += 空长;
      let 实长 = 0;
      while (i + 实长 < 列 && 格们[j * 列 + i + 实长] !== 0) 实长++;
      写(实长);
      for (let k = 0; k < 实长; k++) 写(格们[j * 列 + i + k]);
      i += 实长;
    }
  }
  const 输出 = new Uint8Array(24 + 字节.length);
  输出.set(new Uint8Array(头.buffer), 0);
  输出.set(Uint8Array.from(字节), 24);
  return 输出;
}

const 十米 = Math.round(10 / 城市高度单位);

test('城市高度_编解码往返保住格高度与原点', () => {
  const 格们 = [0, 十米, 0, 0, 0, 0, 0, 0, 十米 * 4, 0, 0, 0];
  const 网格 = 解码城市高度(打包(4, 3, 8, -100, 200, 格们));
  assert.equal(网格.列, 4);
  assert.equal(网格.行, 3);
  assert.equal(网格.格大小, 8);
  assert.equal(网格.最小x, -100);
  assert.equal(网格.最小z, 200);
  assert.equal(取格高度(网格, 1, 0), 10);
  assert.equal(取格高度(网格, 0, 0), 0);
  assert.equal(取格高度(网格, 0, 2), 40);
  assert.deepEqual(网格统计(网格), { 非空格: 2, 最高米: 40 });
});

test('城市高度_坏数据直接报错而不是给半个网格', () => {
  assert.throws(() => 解码城市高度(new Uint8Array(4)));
  const 头 = new DataView(new ArrayBuffer(24));
  头.setUint32(0, 0xdeadbeef, true);
  assert.throws(() => 解码城市高度(new Uint8Array(头.buffer)));
});

test('城市高度_查所在格与八邻格都按半径算', () => {
  const 格们 = new Array(5 * 5).fill(0);
  格们[2 * 5 + 2] = 十米 * 2;
  const 网格 = 解码城市高度(打包(5, 5, 10, 0, 0, 格们));
  assert.equal(楼顶高度(网格, 25, 25, 0), 20, '格心');
  assert.equal(楼顶高度(网格, 35, 25, 0.6), 0, '隔一格的空地');
  assert.equal(楼顶高度(网格, 30.4, 25, 0.6), 20, '机身贴着邻居格边沿也算');
  assert.equal(楼顶高度(网格, 30.4, 25, 0.2), 0, '半径够不着就不算');
  assert.equal(楼顶高度(网格, 25, 25, 0), 20, '重复查询稳定');
  assert.equal(楼顶高度(网格, 1e6, 25, 0.6), 0, '城市外');
});

test('城市高度_真实数据集能载入且新世界楼顶高度合理', () => {
  const 体 = gunzipSync(readFileSync(new URL('../../shared/data/城市高度.bin.gz', import.meta.url)));
  const 网格 = 解码城市高度(new Uint8Array(体));
  assert.equal(网格.格大小, 8);
  assert.equal(网格.列, 1250);
  assert.equal(网格.行, 2125);
  assert.equal(网格.最小x, -5000);
  assert.equal(网格.最小z, -8500);
  const 统计 = 网格统计(网格);
  assert.equal(统计.非空格, 11458);
  assert.equal(统计.最高米, 159);
  let 命中 = 0;
  for (let 列号 = 0; 列号 < 网格.列 && 命中 < 1; 列号 += 3) {
    for (let 行号 = 0; 行号 < 网格.行 && 命中 < 1; 行号 += 3) {
      const 高 = 取格高度(网格, 列号, 行号);
      if (高 < 10) continue;
      命中++;
      const x: number = 网格.最小x + (列号 + 0.5) * 网格.格大小;
      const z: number = 网格.最小z + (行号 + 0.5) * 网格.格大小;
      assert.equal(高, 30);
      assert.equal(楼顶高度(网格, x, z, 0), 高);
      assert.ok(楼顶高度(网格, x, z, 0) >= 10);
    }
  }
  assert.equal(命中, 1);
});
