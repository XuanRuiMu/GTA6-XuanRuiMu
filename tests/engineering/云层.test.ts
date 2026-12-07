import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';

type 运行器 = { test: (名称: string, 体: () => void | Promise<void>) => void };
const 运行器: 运行器 = process.env.VITEST
  ? ((await import('vitest')) as unknown as 运行器)
  : ((await import('node:test')) as unknown as 运行器);
const test = 运行器.test;

import {
  云层规格表,
  取启用云层,
  计算图层覆盖,
  计算图层偏移,
  计算云影偏移,
  取云影覆盖,
  云影平面尺寸,
  云层平面尺寸
} from '../../client/world/js/云层.js';
import {
  云层烘焙表,
  烘焙云纹理,
  烘焙全部云贴图,
  平铺值噪声,
  平铺分形噪声,
  编码PNG,
  纹理边长
} from '../../scripts/烘焙云噪声.mjs';
import { 画质预设表 } from '../../shared/domain/画质档.js';
import { 取天气参数 } from '../../shared/domain/天气.js';

const 靠近 = (实际: number, 期望: number, 精度 = 6) => {
  const 容差 = 0.5 * 10 ** -精度;
  assert.ok(Math.abs(实际 - 期望) <= 容差, `${实际} 与 ${期望} 不接近`);
};

test('云层_烘焙同种子输出完全一致', () => {
  const 甲 = 烘焙全部云贴图(96);
  const 乙 = 烘焙全部云贴图(96);
  assert.equal(甲.length, 3);
  for (let i = 0; i < 甲.length; i++) {
    assert.equal(甲[i].摘要, 乙[i].摘要);
    assert.equal(甲[i].名称, 乙[i].名称);
    assert.equal(createHash('sha256').update(甲[i].png).digest('hex'), 甲[i].摘要);
  }
  assert.deepEqual(甲.map((项) => 项.名称), ['卷云', '层积云', '积雨云']);
});

test('云层_烘焙贴图四通道均在字节范围且有变化', () => {
  for (const 名 of Object.keys(云层烘焙表)) {
    const 像素 = 烘焙云纹理(名, 64);
    assert.equal(像素.length, 64 * 64 * 4);
    const 统计 = [new Set<number>(), new Set<number>(), new Set<number>(), new Set<number>()];
    for (let i = 0; i < 像素.length; i += 4) {
      for (let c = 0; c < 4; c++) {
        assert.ok(像素[i + c] >= 0 && 像素[i + c] <= 255);
        统计[c].add(像素[i + c]);
      }
    }
    for (const 通道 of 统计) assert.ok(通道.size > 8, `${名} 通道无变化`);
  }
});

test('云层_噪声在贴图边界可平铺', () => {
  const 周期 = 8;
  for (let y = 0; y < 8; y++) {
    for (let x = 0; x < 8; x++) {
      靠近(平铺值噪声(x + 周期, y, 周期, 77), 平铺值噪声(x, y, 周期, 77), 12);
      靠近(平铺值噪声(x, y + 周期, 周期, 77), 平铺值噪声(x, y, 周期, 77), 12);
      靠近(平铺分形噪声((x + 周期) / 周期, y / 周期, 4, 4, 99), 平铺分形噪声(x / 周期, y / 周期, 4, 4, 99), 10);
    }
  }
  const 像素 = 烘焙云纹理('层积云', 64);
  const 左列 = (y: number) => 像素[y * 64 * 4];
  const 右列 = (y: number) => 像素[(y * 64 + 63) * 4];
  let 边界差 = 0;
  let 内部差 = 0;
  for (let y = 0; y < 64; y++) {
    边界差 += Math.abs(左列(y) - 右列(y));
    内部差 += Math.abs(左列(y) - 像素[(y * 64 + 1) * 4]);
  }
  assert.ok(边界差 / 64 > 0);
  assert.ok(Math.abs(边界差 - 内部差) / Math.max(1, 内部差) < 2.2);
});

test('云层_PNG 头部与编码确定性', () => {
  const 像素 = 烘焙云纹理('卷云', 32);
  const 甲 = 编码PNG(像素, 32, 32);
  const 乙 = 编码PNG(像素, 32, 32);
  assert.ok(甲.equals(乙));
  assert.deepEqual(甲.subarray(0, 8), Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]));
  assert.equal(纹理边长, 512);
});

test('云层_画质档决定启用层数与云影', () => {
  assert.deepEqual(取启用云层(画质预设表.low).map((层) => 层.名称), ['积雨云']);
  assert.equal(取启用云层(画质预设表.medium).length, 2);
  assert.equal(取启用云层(画质预设表.high).length, 3);
  assert.equal(取启用云层(null, 1).length, 1);
  assert.deepEqual(云层规格表.map((层) => 层.高度米), [1500, 3400, 9200]);
  for (let i = 1; i < 云层规格表.length; i++) {
    assert.ok(云层规格表[i].世界尺度米 > 云层规格表[i - 1].世界尺度米);
    assert.ok(云层规格表[i].漂移系数 < 云层规格表[i - 1].漂移系数);
  }
});

test('云层_覆盖随云量单调且低云量关闭', () => {
  const 层 = 云层规格表[1];
  assert.equal(计算图层覆盖(0, 层), 0);
  assert.equal(计算图层覆盖(层.覆盖起点, 层), 0);
  let 前 = 0;
  for (let 云量 = 0; 云量 <= 1.0001; 云量 += 0.1) {
    const 覆盖 = 计算图层覆盖(云量, 层);
    assert.ok(覆盖 >= 前 - 1e-9);
    assert.ok(覆盖 <= 1);
    前 = 覆盖;
  }
  assert.equal(计算图层覆盖(1, 层), 1);
  assert.equal(计算图层覆盖(1.4, 层), 1);
});

test('云层_图层偏移随高度产生视差且顺风', () => {
  const 积雨 = 计算图层偏移(云层规格表[0], 60, 90, 6);
  const 层积 = 计算图层偏移(云层规格表[1], 60, 90, 6);
  const 卷云 = 计算图层偏移(云层规格表[2], 60, 90, 6);
  assert.ok(Math.hypot(卷云.x, 卷云.z) < Math.hypot(层积.x, 层积.z));
  assert.ok(Math.hypot(层积.x, 层积.z) < Math.hypot(积雨.x, 积雨.z));
  const 东风 = 计算图层偏移(云层规格表[0], 30, 0, 5);
  assert.ok(东风.x > 0);
  靠近(东风.z, 0, 8);
  const 无风 = 计算图层偏移(云层规格表[0], 99, 45, 0);
  assert.equal(无风.x, 0);
  assert.equal(无风.z, 0);
});

test('云层_云影方向与太阳一致且高度抬高偏移', () => {
  const 太阳 = { x: 0.6, y: 0.5, z: 0 };
  const 影 = 计算云影偏移(太阳, 1500);
  assert.ok(影.x < 0);
  靠近(影.x, -0.6 * (1500 / 0.5), 8);
  靠近(影.z, 0, 8);
  const 低影 = 计算云影偏移(太阳, 1000);
  const 高影 = 计算云影偏移(太阳, 3000);
  assert.ok(Math.abs(高影.x) > Math.abs(低影.x));
  const 夜影 = 计算云影偏移({ x: 0, y: -0.4, z: 0.5 }, 1500);
  assert.ok(夜影.z > 0);
  assert.ok(Number.isFinite(夜影.x));
});

test('云层_云影覆盖随天气与平面尺度有界', () => {
  assert.ok(取云影覆盖(取天气参数('晴')) < 取云影覆盖(取天气参数('阴')));
  assert.ok(取云影覆盖(取天气参数('雷雨')) <= 1);
  assert.ok(取云影覆盖(取天气参数('晴')) >= 0);
  assert.ok(云层平面尺寸 > 云影平面尺寸 * 10);
});
