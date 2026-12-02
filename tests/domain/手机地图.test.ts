import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  钳制缩放, 钳制视图, 世界转屏幕, 屏幕转世界, 拖动视图, 缩放视图, 命中标记, 屏幕外标记数量, 世界距离,
  最小缩放, 最大缩放, type 地图视图, type 地图标记
} from '../../client/gameplay/手机地图.js';
import { 城市边界 } from '../../shared/domain/罪恶都市世界.js';

const 视图: 地图视图 = { 中心X: 0, 中心Z: 0, 缩放: 0.5 };

test('地图缩放_夹在允许区间内', () => {
  assert.equal(钳制缩放(0), 最小缩放);
  assert.equal(钳制缩放(-3), 最小缩放);
  assert.equal(钳制缩放(99), 最大缩放);
  assert.equal(钳制缩放(0.5), 0.5);
  assert.equal(钳制缩放(Number.NaN), 0.25);
});

test('地图视图_中心夹在城市边界内', () => {
  const 结果 = 钳制视图({ 中心X: 99999, 中心Z: -99999, 缩放: 1 });
  assert.equal(结果.中心X, 城市边界.最大X);
  assert.equal(结果.中心Z, 城市边界.最小Z);
  const 越界 = 钳制视图({ 中心X: Number.NaN, 中心Z: Number.NaN, 缩放: 0.4 });
  assert.equal(越界.中心X, 0);
  assert.equal(越界.中心Z, 0);
});

test('地图坐标_屏幕与世界互转可逆', () => {
  const 屏幕 = 世界转屏幕(视图, 400, 300, 120, -80);
  const 世界 = 屏幕转世界(视图, 400, 300, 屏幕.x, 屏幕.y);
  assert.ok(Math.abs(世界.x - 120) < 1e-9);
  assert.ok(Math.abs(世界.z + 80) < 1e-9);
  assert.equal(世界转屏幕(视图, 400, 300, 0, 0).x, 200);
  assert.equal(世界转屏幕(视图, 400, 300, 0, 0).y, 150);
});

test('地图拖动_像素位移换算成世界中心位移', () => {
  const 结果 = 拖动视图(视图, 50, -25);
  assert.equal(结果.中心X, -100);
  assert.equal(结果.中心Z, 50);
  assert.equal(结果.缩放, 0.5);
});

test('地图缩放_围绕锚点保持该点画面不动', () => {
  const 锚点 = { x: 120, y: 90 };
  const 放大 = 缩放视图(视图, 2, 锚点, 400, 300);
  const 前后世界 = [
    屏幕转世界(视图, 400, 300, 锚点.x, 锚点.y),
    屏幕转世界(放大, 400, 300, 锚点.x, 锚点.y)
  ];
  assert.ok(Math.abs(前后世界[0].x - 前后世界[1].x) < 1e-6);
  assert.ok(Math.abs(前后世界[0].z - 前后世界[1].z) < 1e-6);
  assert.equal(放大.缩放, 1);
  const 放大过界 = 缩放视图({ ...视图, 缩放: 3 }, 4, null, 400, 300);
  assert.equal(放大过界.缩放, 最大缩放);
});

function 标记(编号: string, x: number, z: number): 地图标记 {
  return { 类别: '商店', 编号, 名称键: '商店.测试', 颜色: '#fff', x, z };
}

test('地图命中_取指针半径内最近标记', () => {
  const 标记表 = [标记('近', 0, 0), 标记('远', 40, 0)];
  const 近点 = 世界转屏幕(视图, 400, 300, 0, 0);
  assert.equal(命中标记(标记表, 视图, 400, 300, { x: 近点.x + 4, y: 近点.y + 4 })?.编号, '近');
  assert.equal(命中标记(标记表, 视图, 400, 300, { x: 5, y: 5 }), null);
});

test('地图命中_空列表与屏幕外标记不误判', () => {
  assert.equal(命中标记([], 视图, 400, 300, { x: 200, y: 150 }), null);
  const 远处 = 标记('远处', 5000, 5000);
  assert.equal(命中标记([远处], 视图, 400, 300, { x: 200, y: 150 }), null);
});

test('地图统计_屏幕外标记计数与视口一致', () => {
  const 标记表 = [标记('中', 0, 0), 标记('外', 4000, 4000)];
  assert.equal(屏幕外标记数量(标记表, 视图, 400, 300), 1);
  assert.equal(屏幕外标记数量([], 视图, 400, 300), 0);
});

test('地图距离_按世界坐标计算米数', () => {
  assert.equal(世界距离({ x: 0, z: 0 }, { x: 3, z: 4 }), 5);
  assert.equal(世界距离({ x: 10, z: 10 }, { x: 10, z: 10 }), 0);
});
