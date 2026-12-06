import test from 'node:test';
import assert from 'node:assert/strict';
import { 船只手感_待校准, 推进船只速度, 滑行船只速度, 推算滑行距离 } from '../../shared/domain/船只手感.js';

test('船只手感_参数有限且上限为正', () => {
  for (const 键 of ['最高速度', '加速每秒', '阻力每秒', '最小速度', '输入步长秒', '滑行起始毫秒', '滑行距离米', '倒车速度比'] as const) {
    assert.ok(Number.isFinite(船只手感_待校准[键]) && 船只手感_待校准[键] > 0, 键);
  }
  assert.ok(船只手感_待校准.最小速度 < 船只手感_待校准.最高速度);
});

test('推进船只速度_有油门到上限不再增长', () => {
  let 速 = 0;
  for (let 次 = 0; 次 < 400; 次++) 速 = 推进船只速度(速, true, 船只手感_待校准.输入步长秒);
  assert.equal(速, 船只手感_待校准.最高速度);
});

test('推进船只速度_松油门当帧即开始衰减', () => {
  const 满速 = 船只手感_待校准.最高速度;
  const 一帧 = 推进船只速度(满速, false, 船只手感_待校准.输入步长秒);
  assert.ok(一帧 < 满速, `松手当帧必须掉速，实测 ${一帧}`);
  assert.ok(一帧 > 满速 * 0.98, `单帧衰减应在阻力尺度内，实测 ${一帧}`);
  let 速 = 满速;
  const 轨迹 = [];
  for (let 次 = 0; 次 < 1600; 次++) { 速 = 推进船只速度(速, false, 船只手感_待校准.输入步长秒); 轨迹.push(速); }
  for (let i = 1; i < 轨迹.length; i++) assert.ok(轨迹[i] <= 轨迹[i - 1]);
  assert.equal(速, 0);
});

test('滑行船只速度_满速松手滑行距离落在二十五到三十五米', () => {
  const 距 = 推算滑行距离(船只手感_待校准.最高速度);
  assert.ok(距 >= 25 && 距 <= 35, `滑行距离 ${距.toFixed(2)} 米`);
  assert.ok(Math.abs(距 - 船只手感_待校准.滑行距离米) <= 5, '滑行距离应由滑行距离米常量定义');
});

test('滑行船只速度_非法输入回零不抛错', () => {
  assert.equal(滑行船只速度(Number.NaN, 0.025), 0);
  assert.equal(滑行船只速度(-5, 0.025), 0);
  assert.equal(推进船只速度(Number.NaN, false, Number.NaN), 0);
});
