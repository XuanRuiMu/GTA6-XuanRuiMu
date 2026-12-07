import { test } from 'node:test';
import assert from 'node:assert/strict';
import { 分帧预算, 取分帧预算, 取分帧优先级, 缩放写入预算 } from '../../shared/domain/性能预算.js';
import { 排序分帧任务, 建分帧调度, 建节流闸 } from '../../client/world/js/分帧调度.js';
import { 建长帧探针 } from '../../client/world/js/长帧探针.js';

const 目标 = 1000 / 42;

test('分帧预算_拥堵归零_空闲取上限_余量不足取余量', () => {
  assert.equal(取分帧预算(目标 * 1.5, 目标), 0);
  assert.equal(取分帧预算(目标 * 1.2, 目标), 0);
  assert.equal(取分帧预算(2, 目标), 分帧预算.每帧毫秒);
  assert.equal(取分帧预算(目标 - 1.5, 目标), 1.5);
  assert.equal(取分帧预算(Number.NaN, Number.NaN), 分帧预算.每帧毫秒);
});

test('分帧优先级_可见近距远距分级', () => {
  assert.equal(取分帧优先级({ 可见: true, 距离米: 900 }), 0);
  assert.equal(取分帧优先级({ 可见: false, 距离米: 120 }), 1);
  assert.equal(取分帧优先级({ 可见: false, 距离米: 400 }), 2);
  assert.equal(取分帧优先级({}), 2);
});

test('分帧队列_先优先级后距离且不改入参', () => {
  const 原表 = [
    { 键: '远', 距离米: 900 },
    { 键: '近-可见', 可见: true, 距离米: 800 },
    { 键: '近', 距离米: 60 },
    { 键: '中', 距离米: 200 }
  ];
  const 快照 = 原表.map((项) => ({ ...项 }));
  const 排序 = 排序分帧任务(原表);
  assert.deepEqual(排序.map((项) => 项.键), ['近-可见', '近', '中', '远']);
  assert.deepEqual(原表, 快照);
});

test('分帧调度_每帧批次上限与毫秒预算', () => {
  const 时刻 = { 值: 0 };
  const 调度 = 建分帧调度({ 取时: () => 时刻.值 });
  const 执行表: number[] = [];
  for (let 序 = 0; 序 < 5; 序++) 调度.提交({ 键: `任务${序}`, 优先级: 0, 执行: () => 执行表.push(序) });
  const 批 = 调度.每帧(1, 目标);
  assert.equal(批, 分帧预算.批次上限);
  assert.deepEqual(执行表, [0, 1]);
  assert.equal(调度.剩余(), 3);
  时刻.值 += 100;
  调度.每帧(1, 目标);
  assert.equal(执行表.length, 4);

  const 慢调度 = 建分帧调度({ 取时: () => 时刻.值 });
  const 慢表: string[] = [];
  慢调度.提交({ 键: '慢', 执行: () => { 时刻.值 += 分帧预算.每帧毫秒; 慢表.push('慢'); } });
  慢调度.提交({ 键: '后', 执行: () => 慢表.push('后') });
  慢调度.每帧(1, 目标);
  assert.deepEqual(慢表, ['慢']);
  assert.equal(慢调度.剩余(), 1);
});

test('分帧调度_空闲期不抢占并在拥堵后冷却', () => {
  const 时刻 = { 值: 0 };
  const 调度 = 建分帧调度({ 取时: () => 时刻.值 });
  let 执行次数 = 0;
  调度.提交({ 键: '甲', 执行: () => { 执行次数++; } });
  assert.equal(调度.每帧(目标 * 2, 目标), 0);
  assert.equal(执行次数, 0);
  时刻.值 += 100;
  assert.equal(调度.每帧(目标, 目标), 0);
  assert.equal(执行次数, 0);
  时刻.值 = 分帧预算.拥堵暂缓毫秒 - 1;
  assert.equal(调度.每帧(1, 目标), 0);
  时刻.值 += 2;
  assert.equal(调度.每帧(1, 目标), 1);
  assert.equal(执行次数, 1);
});

test('分帧调度_失败回退不中断队列且可按次数重试', () => {
  const 时刻 = { 值: 0 };
  const 调度 = 建分帧调度({ 取时: () => 时刻.值 });
  const 记录: string[] = [];
  let 失败次数 = 0;
  调度.提交({
    键: '会失败',
    优先级: 0,
    重试: 1,
    执行: () => { if (失败次数 < 1) { 失败次数++; throw new Error('上传失败'); } 记录.push('重试成功'); },
    失败: (错: Error) => 记录.push(`回退:${错.message}`)
  });
  调度.提交({ 键: '后续', 优先级: 0, 执行: () => 记录.push('后续') });
  调度.每帧(1, 目标);
  assert.equal(调度.统计.失败, 1);
  assert.equal(调度.统计.执行, 1);
  assert.deepEqual(记录, ['回退:上传失败', '后续']);
  assert.equal(调度.剩余(), 1);
  时刻.值 += 100;
  调度.每帧(1, 目标);
  assert.deepEqual(记录, ['回退:上传失败', '后续', '重试成功']);
});

test('分帧调度_同键任务合并为最新一次', () => {
  const 调度 = 建分帧调度({ 取时: () => 0 });
  const 记录: string[] = [];
  调度.提交({ 键: '缩放', 执行: () => 记录.push('旧') });
  调度.提交({ 键: '缩放', 执行: () => 记录.push('新') });
  assert.equal(调度.剩余(), 1);
  assert.equal(调度.统计.合并, 1);
  调度.每帧(1, 目标);
  assert.deepEqual(记录, ['新']);
});

test('长帧探针_统计正确且只记录超阈帧', () => {
  const 探针 = 建长帧探针({ 长帧毫秒: 65, 段栈阈值毫秒: 1000 });
  const 帧表 = [10, 20, 30, 70];
  for (const 毫秒 of 帧表) {
    探针.开始帧(0);
    探针.记录段('渲染', 毫秒 * 0.8);
    探针.记录段('交通', 毫秒 * 0.1);
    const 条目 = 探针.结束帧(毫秒);
    if (毫秒 >= 65) {
      assert.ok(条目);
      assert.equal(条目.段[0].名, '渲染');
      assert.equal(条目.冷, false);
    } else {
      assert.equal(条目, null);
    }
  }
  const 统计 = 探针.统计();
  assert.equal(统计.帧数, 4);
  assert.equal(统计.最长毫秒, 70);
  assert.equal(统计.p99毫秒, 70);
  assert.equal(统计.超阈次数, 1);
  assert.equal(探针.长帧表().length, 1);
});

test('长帧探针_冷帧标记未覆盖时段并保留环形容量', () => {
  const 探针 = 建长帧探针({ 容量: 2, 长帧毫秒: 65, 段栈阈值毫秒: 1000 });
  for (let 序 = 0; 序 < 3; 序++) {
    探针.开始帧(0);
    探针.记录段('渲染', 1);
    探针.结束帧(200 + 序);
  }
  const 表 = 探针.长帧表();
  assert.equal(表.length, 2);
  assert.equal(表[1].序号, 3);
  assert.equal(表[1].冷, true);
  assert.equal(表[1].毫秒, 202);
});

test('节流闸_间隔与变化阈值与帧余量三重门限', () => {
  const 时刻 = { 值: 1000 };
  const 闸 = 建节流闸({ ...缩放写入预算, 稳定帧数: 0, 初始值: 0.8 }, () => 时刻.值);
  const 写入: number[] = [];
  闸.请求(0.79);
  assert.equal(闸.冲刷(10, 目标, (值) => 写入.push(值)), false);
  闸.请求(0.75);
  assert.equal(闸.冲刷(目标 * 1.2, 目标, (值) => 写入.push(值)), false);
  时刻.值 += 缩放写入预算.最小间隔毫秒 + 1;
  assert.equal(闸.冲刷(目标 * 1.2, 目标, (值) => 写入.push(值)), false);
  assert.equal(闸.冲刷(10, 目标, (值) => 写入.push(值)), true);
  assert.deepEqual(写入, [0.75]);
  时刻.值 += 缩放写入预算.最小间隔毫秒 + 1;
  闸.请求(0.76);
  assert.equal(闸.冲刷(10, 目标, (值) => 写入.push(值)), false);
  assert.deepEqual(写入, [0.75]);
});

test('节流闸_长帧超时后允许写入', () => {
  const 时刻 = { 值: 0 };
  const 闸 = 建节流闸({ ...缩放写入预算, 稳定帧数: 0, 初始值: 1 }, () => 时刻.值);
  const 写入: number[] = [];
  闸.请求(0.9);
  时刻.值 = 缩放写入预算.超时毫秒 - 1;
  assert.equal(闸.冲刷(目标 * 3, 目标, (值) => 写入.push(值)), false);
  时刻.值 = 缩放写入预算.超时毫秒 + 缩放写入预算.最小间隔毫秒;
  assert.equal(闸.冲刷(目标 * 3, 目标, (值) => 写入.push(值)), true);
  assert.deepEqual(写入, [0.9]);
});

test('节流闸_进世界抖动期不写缩放直到连续达标', () => {
  const 时刻 = { 值: 0 };
  const 闸 = 建节流闸({ ...缩放写入预算, 稳定帧数: 3, 初始值: 1 }, () => 时刻.值);
  const 写入: number[] = [];
  闸.请求(0.8);
  for (let 序 = 0; 序 < 2; 序++) {
    时刻.值 += 缩放写入预算.最小间隔毫秒;
    assert.equal(闸.冲刷(10, 目标, (值) => 写入.push(值)), false);
  }
  时刻.值 += 缩放写入预算.最小间隔毫秒;
  assert.equal(闸.冲刷(10, 目标, (值) => 写入.push(值)), true);
  assert.deepEqual(写入, [0.8]);

  const 抖动闸 = 建节流闸({ ...缩放写入预算, 稳定帧数: 3, 初始值: 1 }, () => 时刻.值);
  const 抖动写入: number[] = [];
  抖动闸.请求(0.7);
  时刻.值 += 缩放写入预算.最小间隔毫秒;
  抖动闸.冲刷(目标 * 2, 目标, (值) => 抖动写入.push(值));
  时刻.值 += 缩放写入预算.最小间隔毫秒;
  抖动闸.冲刷(10, 目标, (值) => 抖动写入.push(值));
  assert.equal(抖动闸.连续达标(), 1);
  assert.deepEqual(抖动写入, []);
});
