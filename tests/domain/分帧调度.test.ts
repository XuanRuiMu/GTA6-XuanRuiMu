import { test } from 'node:test';
import assert from 'node:assert/strict';
import { 建节拍闸, 刷新间隔毫秒, 跳变重排上限 } from '../../client/world/js/分帧调度.js';
import { 地图刷新预算 } from '../../shared/domain/性能预算.js';

test('分帧调度_节拍闸按最小间隔放行', () => {
  let 时刻 = 0;
  const 闸 = 建节拍闸(66, () => 时刻);
  assert.equal(闸.就绪(), true, '首次调用必须放行');
  时刻 = 30;
  assert.equal(闸.就绪(), false, '未到间隔不得放行');
  时刻 = 65;
  assert.equal(闸.就绪(), false, '差 1ms 仍不得放行');
  时刻 = 66;
  assert.equal(闸.就绪(), true, '到达间隔必须放行');
  时刻 = 70;
  assert.equal(闸.就绪(true), true, '强制放行必须绕过间隔');
});

test('分帧调度_节拍闸记录上次放行时刻', () => {
  let 时刻 = 100;
  const 闸 = 建节拍闸(34, () => 时刻);
  闸.就绪();
  assert.equal(闸.上次(), 100);
  时刻 = 200;
  闸.就绪();
  assert.equal(闸.上次(), 200);
});

test('分帧调度_节拍闸间隔非法值收敛到 1ms', () => {
  let 时刻 = 0;
  const 闸 = 建节拍闸(Number.NaN, () => 时刻);
  assert.equal(闸.就绪(), true);
  时刻 = 1;
  assert.equal(闸.就绪(), true, '非法间隔必须退回 1ms 而不是永不放行');
});

test('分帧调度_降频与拆帧上限常量冻结在合理区间', () => {
  assert.equal(Object.isFrozen(刷新间隔毫秒), true);
  assert.equal(刷新间隔毫秒.小地图, 地图刷新预算.最小间隔毫秒 * 2, '小地图节拍必须由地图刷新预算单点派生，不得写第二个真源');
  assert.ok(刷新间隔毫秒.小地图 >= 66 && 刷新间隔毫秒.小地图 <= 100, `小地图刷新间隔 ${刷新间隔毫秒.小地图} 必须落在 66–100ms`);
  assert.ok(刷新间隔毫秒.天气 >= 30 && 刷新间隔毫秒.天气 < 刷新间隔毫秒.小地图, '天气降频不得慢于小地图');
  assert.ok(刷新间隔毫秒.立面近景 >= 30, '立面近景分块刷新不得逐帧');
  assert.equal('街道家具' in 刷新间隔毫秒, false, '无消费者的降频槽不得保留');
  assert.equal('跳变重排帧' in 刷新间隔毫秒, false, '未接线的降频槽不得保留');
  assert.equal(Object.isFrozen(跳变重排上限), true);
  assert.ok(跳变重排上限.车辆 >= 1 && 跳变重排上限.车辆 <= 12, `跳变车辆重排每帧上限 ${跳变重排上限.车辆} 失控`);
  assert.ok(跳变重排上限.行人 >= 1 && 跳变重排上限.行人 <= 16, `跳变行人重排每帧上限 ${跳变重排上限.行人} 失控`);
});
