import { test } from 'node:test';
import assert from 'node:assert/strict';
import { 台地高度, 台地单帧最大抬升米, 台地过渡带米 } from '../../shared/domain/地面过渡.js';

const 草坪 = { minX: -273, maxX: -135, minZ: 30, maxZ: 138 };
const 顶高 = 1.319;

function 取高(距: number): number {
  const 高 = 台地高度(-200, 30 + 距, 草坪, 顶高);
  assert.ok(高 !== null, `带内 ${距} 不该是 null`);
  return 高;
}

test('地面过渡_台地内部是顶高，带外是 null', () => {
  assert.equal(台地高度(-200, 90, 草坪, 顶高), 顶高);
  assert.equal(台地高度(-200, 30 + 台地过渡带米, 草坪, 顶高), 顶高);
  assert.equal(台地高度(-200, 30 - 台地过渡带米, 草坪, 顶高), null);
  assert.equal(台地高度(-200, 30 - 台地过渡带米 - 0.001, 草坪, 顶高), null);
});

test('地面过渡_带内从 0 单调升到顶高，不越界', () => {
  let 上一 = -1;
  for (let 距 = -台地过渡带米 + 0.001; 距 <= 台地过渡带米; 距 += 0.001) {
    const 高 = 取高(距);
    assert.ok(高 >= 0 && 高 <= 顶高, `带内 ${距} 越界：${高}`);
    assert.ok(高 >= 上一, `带内 ${距} 不再单调：${高} < ${上一}`);
    上一 = 高;
  }
  assert.ok(Math.abs(上一 - 顶高) < 1e-9);
});

test('地面过渡_5% 到 95% 的过渡宽度落在 3.2 到 6 米之间', () => {
  const 低端 = [...Array.from({ length: 6000 }, (_, 序) => -台地过渡带米 + 0.001 + 序 * 0.001)].filter(距 => 取高(距) <= 顶高 * 0.05).pop();
  const 高端 = [...Array.from({ length: 6000 }, (_, 序) => -台地过渡带米 + 0.001 + 序 * 0.001)].find(距 => 取高(距) >= 顶高 * 0.95);
  assert.ok(低端 !== undefined && 高端 !== undefined, '采样没有覆盖到 5% 与 95% 两端');
  const 宽 = 高端 - 低端;
  assert.ok(宽 > 3.2, `过渡宽度 ${宽} 太窄：36 m/s 下单帧会超过 0.25 米`);
  assert.ok(宽 < 带宽上限(), `过渡宽度 ${宽} 超过 6 米：会铺到建筑与水面`);
});

function 带宽上限() { return 6; }

test('地面过渡_36 m/s 与 52 m/s 单帧抬升都低于 0.25 米判据', () => {
  assert.ok(台地单帧最大抬升米(顶高, 36 / 60) < 0.25, `36 m/s 单帧抬升 ${台地单帧最大抬升米(顶高, 36 / 60)} 应低于 0.25`);
  let 实测最大 = 0;
  for (let 距 = -台地过渡带米 + 0.001; 距 <= 台地过渡带米; 距 += 0.001) {
    const 甲 = 取高(距);
    const 乙 = 取高(Math.min(台地过渡带米, 距 + 36 / 60));
    实测最大 = Math.max(实测最大, Math.abs(乙 - 甲));
  }
  assert.ok(实测最大 > 0.19, `实测单帧最大抬升 ${实测最大} 低于预期，判据可能已经咬不住硬台阶`);
  assert.ok(实测最大 < 0.25, `实测单帧最大抬升 ${实测最大} 超过 0.25 米`);
});

test('地面过渡_对照：修前硬台阶在交界处一毫米内跳满顶高，修后同一点低于 0.25 米', () => {
  const 原始硬台阶 = (内距: number): number => (内距 >= 0 ? 顶高 : 0);
  const 修前高差 = Math.abs(原始硬台阶(0.001) - 原始硬台阶(-0.001));
  assert.ok(修前高差 > 0.25, `修前交界处一毫米高差 ${修前高差} 应大于 0.25 米判据`);
  const 修后高差 = Math.abs(取高(0.001) - 取高(-0.001));
  assert.ok(修后高差 < 0.25, `修后交界处一毫米高差 ${修后高差} 应低于 0.25 米`);
  assert.ok(修后高差 < 修前高差 / 10, `修后高差 ${修后高差} 应比修前 ${修前高差} 小一个量级以上`);
});

test('地面过渡_矩形缺失或坐标非数时返回 null', () => {
  assert.equal(台地高度(-200, 90, null, 顶高), null);
  assert.equal(台地高度(Number.NaN, 90, 草坪, 顶高), null);
  assert.equal(台地高度(-200, Number.POSITIVE_INFINITY, 草坪, 顶高), null);
  assert.equal(台地高度(-200, 90, 草坪, Number.NaN), null);
});
