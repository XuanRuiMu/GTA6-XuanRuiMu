import { test } from 'node:test';
import assert from 'node:assert/strict';
import { 分帧预算, 取分帧预算, 取分帧优先级, 缩放写入预算 } from '../../shared/domain/性能预算.js';
import { 建帧预算, 帧预算份额, 降级阶梯, 建节流闸 } from '../../client/world/js/分帧调度.js';
import { 建长帧探针 } from '../../client/world/js/长帧探针.js';

const 目标 = 1000 / 42;
const 份额 = 帧预算份额 as Record<string, number>;

type 时钟态 = { 帧间隔秒: number; 步数: number };
type 预算配置 = NonNullable<Parameters<typeof 建帧预算>[0]>;

function 造预算(时钟: 时钟态) {
  return 建帧预算({ 取帧状态: () => 时钟, 取档位: () => 'medium' } as unknown as 预算配置);
}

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

test('分帧预算_份额按基金切分且分配总额不超预算', () => {
  const 时钟: 时钟态 = { 帧间隔秒: 1 / 60, 步数: 1 };
  const 预算 = 造预算(时钟);
  const 名额 = Object.keys(帧预算份额);
  const 份额和 = 名额.reduce((甲, 名) => 甲 + 份额[名], 0);
  assert.equal(份额和, 1, '份额必须正好切完每帧基金，不得超订');
  预算.评估();
  let 总额 = 0;
  for (const 名 of 名额) {
    assert.equal(预算.配额(名), 分帧预算.每帧毫秒 * 份额[名]);
    总额 += 预算.配额(名);
  }
  assert.ok(总额 <= 分帧预算.每帧毫秒 + 1e-9, `分配总额 ${总额} 超过每帧基金 ${分帧预算.每帧毫秒}`);

  const 帧 = 1000 / 60;
  时钟.帧间隔秒 = (帧 * 1.1) / 1000;
  assert.equal(预算.评估().压力, 1);
  assert.equal(预算.配额('车流'), 分帧预算.每帧毫秒 * 0.5 * 份额.车流, '压力 1 只给半份基金');

  时钟.帧间隔秒 = (帧 * 1.3) / 1000;
  assert.equal(预算.评估().压力, 2);
  assert.equal(预算.配额('车流'), 分帧预算.每帧毫秒 * 0.25 * 份额.车流, '压力 2 只给四分之一基金');

  时钟.帧间隔秒 = 0;
  assert.equal(预算.评估().压力, 0, '无帧时间读数按空闲处理');
});

test('分帧预算_拥堵压到四分之一且级随 EMA 超支升级并滞回', () => {
  const 时钟: 时钟态 = { 帧间隔秒: 1 / 60, 步数: 1 };
  const 预算 = 造预算(时钟);
  预算.评估();
  const 配额 = 预算.配额('车流');
  assert.ok(配额 > 0);
  assert.equal(预算.级('车流'), 0);

  for (let i = 0; i < 40; i++) 预算.记账('车流', 配额 * 1.2);
  assert.equal(预算.级('车流'), 1, 'EMA 超配额 1.15 倍应降到一级');
  assert.equal(预算.阶梯级('车流').扫掠帧数, 降级阶梯[1].扫掠帧数);

  for (let i = 0; i < 60; i++) 预算.记账('车流', 配额 * 2.5);
  assert.equal(预算.级('车流'), 2, 'EMA 超配额 2 倍应降到二级');

  for (let i = 0; i < 60; i++) 预算.记账('车流', 配额 * 0.9);
  assert.equal(预算.级('车流'), 2, '0.8–1.15 倍区间内滞回保持，不得来回跳级');

  for (let i = 0; i < 60; i++) 预算.记账('车流', 配额 * 0.5);
  assert.equal(预算.级('车流'), 0, 'EMA 回到配额 0.8 倍以下才升回全速');

  时钟.帧间隔秒 = (1000 / 60) * 1.3;
  预算.评估();
  assert.equal(预算.级('车流'), 2, '帧时间超过目标 1.25 倍时直接压到二级');
});

test('分帧预算_定级锁定诊断级并可按帧压力回落', () => {
  const 时钟: 时钟态 = { 帧间隔秒: 1 / 120, 步数: 1 };
  const 预算 = 造预算(时钟);
  assert.equal(预算.定级(1), 1);
  assert.equal(预算.级('车流'), 1);
  assert.equal(预算.定级(9), 降级阶梯.length - 1, '超范围钳到最高级');
  assert.equal(预算.定级(null), null);
  assert.equal(预算.级('车流'), 0, '解锁后回到闭环计算');
  时钟.帧间隔秒 = (1000 / 60) * 1.3;
  assert.equal(预算.级('车流'), 2, '解锁后按当前帧压力重新定级');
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

import { readFileSync } from 'node:fs';
import { 清单指纹 } from '../../client/world/js/预编译调度.js';

const 读 = (路径: URL) => readFileSync(路径, 'utf8').split(String.fromCharCode(13)).join('');
const 主入口源 = 读(new URL('../../client/world/js/主入口.js', import.meta.url));
const 预编译源 = 读(new URL('../../client/world/js/预编译调度.js', import.meta.url));

test('进世界卡顿_预编译清单签名不含不稳定量', () => {
  const 签名行 = 主入口源.split('\n').find((行) => 行.includes('签名:') && 行.includes('初始预设.档位'));
  assert.ok(签名行, '签名必须只取档位');
  assert.ok(!主入口源.includes('scene.children.length}`'), '签名不得再带 scene.children.length');
  assert.ok(!/签名: `[^`]*cameraSystem\.camera\.position/.test(主入口源), '签名不得带相机坐标');
  assert.ok(预编译源.includes('清单指纹'), '预编译调度必须自己算内容指纹');
  assert.ok(预编译源.includes('实际签名 = `${签名}|${清单指纹(任务表)}`'), '实际签名 = 调用方签名 + 内容指纹');
});

test('进世界卡顿_清单指纹只随内容变', () => {
  const 甲 = [{ 键: '钢|单体|灯杆' }, { 键: '玻璃|实例|窗' }];
  const 乙 = [{ 键: '玻璃|实例|窗' }, { 键: '钢|单体|灯杆' }];
  const 丙 = [{ 键: '钢|单体|灯杆' }];
  assert.equal(清单指纹(甲), 清单指纹(乙), '同一键集（顺序不同）必须给出同一指纹');
  assert.notEqual(清单指纹(甲), 清单指纹(丙), '键集变了指纹必须变');
  assert.equal(清单指纹([]), 清单指纹([]), '同输入必须同输出');
  const 带距离 = [{ 键: '钢|单体|灯杆', 距离米: 3 }, { 键: '玻璃|实例|窗', 距离米: 900 }];
  const 换距离 = [{ 键: '钢|单体|灯杆', 距离米: 1200 }, { 键: '玻璃|实例|窗', 距离米: 3 }];
  assert.equal(清单指纹(带距离), 清单指纹(换距离), '相机位移（距离米）不得进指纹');
});

test('进世界卡顿_清单命中后跳过全场景 compileAsync', () => {
  assert.ok(/if \(预编译\.统计\.缓存命中\)/.test(主入口源), '命中分支必须存在');
  assert.ok(主入口源.includes('首帧预热.设置首屏对象(预编译.首屏对象())'), '首屏对象集必须来自预编译调度');
  assert.ok(主入口源.includes('await 首帧预热.首屏编译((已, 总) => 首屏进度(已, 总))'), '首屏按清单或首屏半径代表网格异步编译');
  assert.ok(预编译源.includes('首屏对象()'), '首屏对象访问器必须存在');
  assert.ok(!主入口源.includes('编译首屏('), '启动链路不得再回退到同步编译批');
});

test('进世界卡顿_清单指纹不随对象名与数量变化', () => {
  const 甲 = [{ 键: '钢|单体|灯杆A' }, { 键: '钢|单体|灯杆B' }, { 键: '玻璃|实例|窗' }];
  const 乙 = [{ 键: '钢|单体|路灯C' }, { 键: '玻璃|实例|窗10' }];
  const 丙 = [{ 键: '钢|实例|灯杆A' }, { 键: '玻璃|实例|窗' }];
  assert.equal(清单指纹(甲), 清单指纹(乙), '材质集相同就必须同指纹：对象名、对象数量每跑一次都可能变');
  assert.notEqual(清单指纹(甲), 清单指纹(丙), '单体/实例化变了（管线不同）指纹必须变');
});
