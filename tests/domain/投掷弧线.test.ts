import test from 'node:test';
import assert from 'node:assert/strict';

const 模块 = await import('../../client/world/js/投掷弧线.js');
const { 采样弹道, 取落点, 投掷速度, 投掷重力, 投掷初速 } = 模块;

test('弹道_落点在地面且单调下落', () => {
  const 点列 = 采样弹道({ 起点: { x: 0, y: 1.35, z: 0 }, 速度: { x: 6, y: 8, z: 0 }, 地面Y: 0 });
  assert.ok(点列.length > 10);
  const 落点 = 取落点(点列);
  assert.equal(落点.y, 0);
  assert.ok(落点.x > 0);
  const 最高 = Math.max(...点列.map(点 => 点.y));
  assert.ok(最高 > 1.35);
  assert.ok(点列[点列.length - 1].y <= 点列[0].y + 1e-9);
});

test('弹道_重力越大落点越近', () => {
  const 轻 = 采样弹道({ 起点: { x: 0, y: 1.35, z: 0 }, 速度: { x: 8, y: 8, z: 0 }, 重力: 4, 地面Y: 0 });
  const 重 = 采样弹道({ 起点: { x: 0, y: 1.35, z: 0 }, 速度: { x: 8, y: 8, z: 0 }, 重力: 投掷重力, 地面Y: 0 });
  assert.ok(取落点(轻).x > 取落点(重).x);
});

test('弹道_落点按插值贴在精确地面上', () => {
  const 点列 = 采样弹道({ 起点: { x: 0, y: 2, z: 0 }, 速度: { x: 0, y: 0, z: 0 }, 地面Y: 1 });
  const 落点 = 取落点(点列);
  assert.equal(落点.y, 1);
  assert.equal(落点.x, 0);
  assert.equal(落点.z, 0);
});

test('弹道_空参数返回空数组', () => {
  assert.deepEqual(采样弹道(null), []);
  assert.deepEqual(采样弹道({}), []);
  assert.equal(取落点([]), null);
  assert.equal(取落点(null), null);
});

test('投掷速度_朝向决定水平方向俯仰抬升初速', () => {
  const 正前 = 投掷速度(0, 0);
  assert.ok(Math.abs(正前.z - Math.cos(0) * 投掷初速) < 1e-9);
  assert.ok(Math.abs(正前.x) < 1e-9);
  const 向右 = 投掷速度(Math.PI / 2, 0);
  assert.ok(Math.abs(向右.x - 投掷初速) < 1e-9);
  const 抬高 = 投掷速度(0, 0.5);
  assert.ok(抬高.y > 正前.y);
  const 压低 = 投掷速度(0, -0.4);
  assert.ok(压低.y < 正前.y);
});

test('投掷速度_俯仰被夹在上下限且非法输入不炸', () => {
  const 超高 = 投掷速度(0, 9);
  const 上限 = 投掷速度(0, 0.9);
  assert.equal(超高.y, 上限.y);
  const 超低 = 投掷速度(0, -9);
  const 下限 = 投掷速度(0, -0.6);
  assert.equal(超低.y, 下限.y);
  const 容错 = 投掷速度(Number.NaN, Number.NaN);
  assert.ok(Number.isFinite(容错.x) && Number.isFinite(容错.y) && Number.isFinite(容错.z));
});

test('弹道_采样点数不超过上限', () => {
  const 点列 = 采样弹道({ 起点: { x: 0, y: 0.5, z: 0 }, 速度: { x: 300, y: 400, z: 0 }, 最大步: 40, 地面Y: 0 });
  assert.ok(点列.length <= 40);
});
