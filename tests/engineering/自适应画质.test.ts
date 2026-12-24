import { test } from 'node:test';
import assert from 'node:assert/strict';
import { 创建自适应画质, 安装性能诊断 } from '../../client/world/js/自适应画质.js';
import { 自适应参数, 帧预算表, 子系统配额表, 预编译预算, 升档阈值帧时间, 降档阈值帧时间, 档位目标帧时间 } from '../../shared/domain/性能预算.js';
import { 取画质预设 } from '../../shared/domain/画质档.js';
import * as THREE from 'three/webgpu';
import { 安装绘制计数器, 取最近帧统计 } from '../../client/world/js/绘制计数器.js';
import { 创建预编译调度, 取编译签名 } from '../../client/world/js/预编译调度.js';
import { 建首帧预热 } from '../../client/world/js/首帧预热.js';

type 可诊断控制器 = { 记录帧: (毫秒: number) => void; 诊断: () => { 判定次数: number } };

function 喂窗(控制器: 可诊断控制器, 毫秒: number, 窗数 = 1): number {
  const 目标 = 控制器.诊断().判定次数 + 窗数;
  let 已喂 = 0;
  while (控制器.诊断().判定次数 < 目标 && 已喂 < 50000) {
    控制器.记录帧(毫秒);
    已喂 += 1;
  }
  return 已喂 * 毫秒;
}

function 喂时长(控制器: { 记录帧: (毫秒: number) => void }, 毫秒: number, 总毫秒: number): number {
  const 次数 = Math.max(0, Math.round(总毫秒 / 毫秒));
  for (let i = 0; i < 次数; i++) 控制器.记录帧(毫秒);
  return 总毫秒;
}

test('自适应画质_初始状态取自档位预算', () => {
  const 控制器 = 创建自适应画质({ 初始档位: 'high' });
  const 状态 = 控制器.取状态();
  assert.equal(状态.档位, 'high');
  assert.equal(状态.降载级别, 0);
  assert.equal(状态.渲染缩放, 1);
  assert.equal(状态.粒子倍率, 1);
  assert.equal(状态.后处理.标志.SSR, true);
  assert.deepEqual(状态.帧预算, 帧预算表.high);
  assert.equal(状态.子系统.车流.车辆数, 子系统配额表.high.车流.车辆数);
  assert.equal(控制器.诊断().当前档位, 'high');
});

test('自适应画质_持续掉帧先阴影再后处理远景再减对象最后降档位', () => {
  const 事件: { 原因: string; 档位: string; 降载: number }[] = [];
  const 控制器 = 创建自适应画质({
    初始档位: 'high',
    应用档位: (状态: { 档位: string; 降载级别: number }, 原因: string) => 事件.push({ 原因, 档位: 状态.档位, 降载: 状态.降载级别 })
  });
  喂窗(控制器, 40, 16);
  const 触发 = 事件.filter((项) => 项.原因 !== '初始');
  assert.deepEqual(触发.map((项) => 项.原因), ['降载', '降载', '降载', '降档', '降载', '降载', '降载', '降档']);
  assert.deepEqual(触发.slice(0, 3).map((项) => 项.降载), [1, 2, 3]);
  assert.equal(触发[3].档位, 'medium');
  assert.equal(触发[3].降载, 0);
  assert.equal(触发[7].档位, 'low');
  assert.equal(控制器.诊断().自适应触发次数, 8);
  喂窗(控制器, 40, 6);
  assert.equal(控制器.诊断().自适应触发次数, 11, '低档三阶降载填满后不再继续降');
  assert.equal(控制器.降载级别, 3);
  喂窗(控制器, 40, 10);
  assert.equal(控制器.诊断().自适应触发次数, 11, '降到底后不再动作');
});

test('自适应画质_低帧率下首次降载时间与帧率无关', () => {
  for (const 帧时间 of [50, 40, 30, 25]) {
    const 控制器 = 创建自适应画质({ 初始档位: 'high' });
    let 已喂毫秒 = 0;
    let 触发毫秒 = 0;
    while (已喂毫秒 < 8000 && 触发毫秒 === 0) {
      控制器.记录帧(帧时间);
      已喂毫秒 += 帧时间;
      if (控制器.诊断().自适应触发次数 > 0) 触发毫秒 = 已喂毫秒;
    }
    const 设计上限 = 自适应参数.判定窗口数 * Math.max(自适应参数.采样窗口毫秒, 自适应参数.采样窗口帧数 * 帧时间) + 200;
    assert.ok(触发毫秒 > 0, 帧时间 + 'ms 帧必须触发降载');
    assert.ok(触发毫秒 <= 设计上限, 帧时间 + 'ms 帧首次降载 ' + 触发毫秒 + 'ms 超过设计上限 ' + 设计上限 + 'ms');
    assert.ok(触发毫秒 <= 2500, 帧时间 + 'ms 帧首次降载 ' + 触发毫秒 + 'ms 超过 2.5 秒硬上限');
    assert.ok(触发毫秒 <= (180 * 帧时间) / 1.5, 帧时间 + 'ms 帧首次降载 ' + 触发毫秒 + 'ms 未比旧帧数窗口快一半以上');
  }
});

test('自适应画质_降档冷却期内不连续下台阶', () => {
  const 控制器 = 创建自适应画质({ 初始档位: 'high' });
  喂窗(控制器, 40, 2);
  assert.equal(控制器.降载级别, 1);
  喂时长(控制器, 40, 自适应参数.降档冷却毫秒 - 200);
  assert.equal(控制器.降载级别, 1, '冷却期内不得再次降载');
  喂窗(控制器, 40, 2);
  assert.equal(控制器.降载级别, 2);
});

test('自适应画质_阈值附近滞回不切换', () => {
  const 控制器 = 创建自适应画质({ 初始档位: 'medium' });
  喂窗(控制器, 档位目标帧时间('medium'), 20);
  assert.equal(控制器.档位, 'medium');
  assert.equal(控制器.降载级别, 0);
  assert.equal(控制器.诊断().自适应触发次数, 0);
  assert.ok(升档阈值帧时间('medium') < 降档阈值帧时间('medium'));
});

test('自适应画质_掉帧抖动不反复切换', () => {
  const 控制器 = 创建自适应画质({ 初始档位: 'medium' });
  const 快 = 升档阈值帧时间('medium') - 0.5;
  const 慢 = 降档阈值帧时间('medium') + 0.5;
  for (let i = 0; i < 12; i++) 喂窗(控制器, i % 2 === 0 ? 慢 : 快, 1);
  assert.equal(控制器.档位, 'medium');
  assert.equal(控制器.降载级别, 0);
  assert.equal(控制器.诊断().自适应触发次数, 0);
});

test('自适应画质_达标帧率按档位目标自动升档', () => {
  const 事件: string[] = [];
  const 控制器 = 创建自适应画质({
    初始档位: 'low',
    应用档位: (_状态: unknown, 原因: string) => 事件.push(原因),
    取渲染统计: () => ({ calls: 320, triangles: 900000 })
  });
  喂窗(控制器, 升档阈值帧时间('low') - 0.5, 3);
  assert.equal(控制器.档位, 'medium');
  assert.deepEqual(事件.filter((项) => 项 !== '初始'), ['升档']);
  喂窗(控制器, 10, 8);
  assert.equal(控制器.档位, 'high');
  assert.equal(控制器.诊断().升档次数, 2);
});

test('自适应画质_绘制预算超额只降载不降档不降分辨率', () => {
  const 事件: string[] = [];
  const 控制器 = 创建自适应画质({
    初始档位: 'medium',
    应用档位: (_状态: unknown, 原因: string) => 事件.push(原因),
    取渲染统计: () => ({ calls: Math.ceil(帧预算表.medium.drawCall上限 * 自适应参数.预算容差倍率) + 1, triangles: 1000 })
  });
  喂窗(控制器, 档位目标帧时间('medium'), 4);
  assert.equal(控制器.诊断().超预算, true);
  assert.ok(控制器.诊断().超预算项.includes('drawCall'));
  assert.deepEqual(事件.filter((项) => 项 !== '初始'), ['降载', '降载']);
  assert.equal(控制器.档位, 'medium', '超预算不得降档');
  assert.equal(控制器.降载级别, 2);
  assert.equal(控制器.渲染缩放, 0.8, '超预算不得降分辨率');
});

test('自适应画质_绘制预算不足时拒绝升档', () => {
  const 控制器 = 创建自适应画质({
    初始档位: 'low',
    取渲染统计: () => ({ calls: 帧预算表.low.drawCall上限 + 100, triangles: 5000 })
  });
  喂窗(控制器, 10, 20);
  assert.equal(控制器.档位, 'low');
  assert.equal(控制器.诊断().升档次数, 0);
});

test('自适应画质_渲染统计兼容calls与triangles字段名', () => {
  const 控制器 = 创建自适应画质({
    初始档位: 'medium',
    取渲染统计: () => ({ calls: 900, triangles: 3456789 })
  });
  喂窗(控制器, 档位目标帧时间('medium'), 1);
  const 诊断 = 控制器.诊断();
  assert.equal(诊断.drawCall, 900);
  assert.equal(诊断.可见三角形, 3456789);
  assert.equal(诊断.超预算, true);
});

test('自适应画质_升档比降档更严格且先回升降载级', () => {
  const 事件: string[] = [];
  const 控制器 = 创建自适应画质({
    初始档位: 'low',
    初始降载级: 3,
    应用档位: (_状态: unknown, 原因: string) => 事件.push(原因)
  });
  喂窗(控制器, 10, 2);
  assert.deepEqual(事件.filter((项) => 项 !== '初始'), [], '两个窗口不足以上升');
  喂窗(控制器, 10, 1);
  assert.deepEqual(事件.filter((项) => 项 !== '初始'), ['回升']);
  assert.equal(控制器.降载级别, 2);
  喂窗(控制器, 10, 2);
  assert.deepEqual(事件.filter((项) => 项 !== '初始'), ['回升'], '升档冷却内不再回升');
  喂窗(控制器, 10, 3);
  assert.deepEqual(事件.filter((项) => 项 !== '初始'), ['回升', '回升']);
  assert.equal(控制器.降载级别, 1);
});

test('自适应画质_降档次数封顶后不再动作', () => {
  const 控制器 = 创建自适应画质({ 初始档位: 'low', 初始降载级: 3 });
  喂窗(控制器, 60, 20);
  assert.equal(控制器.档位, 'low');
  assert.equal(控制器.降载级别, 3);
  assert.equal(控制器.诊断().自适应触发次数, 0);
});

test('自适应画质_锁定开关阻止自动调节', () => {
  const 控制器 = 创建自适应画质({ 初始档位: 'high' });
  喂窗(控制器, 40, 2);
  assert.equal(控制器.降载级别, 1);
  控制器.设置锁定(true);
  喂窗(控制器, 40, 10);
  assert.equal(控制器.降载级别, 1);
  assert.equal(控制器.诊断().自适应触发次数, 1);
  控制器.设置锁定(false);
  喂窗(控制器, 40, 2);
  assert.equal(控制器.降载级别, 2);
});

test('自适应画质_手动覆盖后冷却期内不被自动改写', () => {
  const 控制器 = 创建自适应画质({ 初始档位: 'high' });
  assert.equal(控制器.设置档位('low'), true);
  assert.equal(控制器.档位, 'low');
  assert.equal(控制器.降载级别, 0);
  assert.equal(控制器.诊断().手动, true);
  喂时长(控制器, 10, 自适应参数.升档冷却毫秒 - 200);
  assert.equal(控制器.档位, 'low', '手动覆盖后的升档冷却仍生效');
  喂窗(控制器, 10, 3);
  assert.equal(控制器.档位, 'medium');
  assert.equal(控制器.设置档位('离谱'), false);
  控制器.设置降载级别(2);
  assert.equal(控制器.降载级别, 2);
});

test('自适应画质_渲染缩放平滑推进不跳变', () => {
  const 控制器 = 创建自适应画质({ 初始档位: 'high' });
  控制器.设置降载级别(3);
  assert.equal(控制器.渲染缩放, 1, '降载不降分辨率');
  assert.equal(控制器.诊断().当前渲染缩放, 1);
  控制器.设置档位('low');
  assert.equal(控制器.渲染缩放, 0.65);
  const 首帧 = 控制器.推进渲染缩放(0.016);
  const 上限 = 自适应参数.缩放平滑速率 * 0.016;
  assert.ok(首帧 < 1 && 首帧 >= 1 - 上限 - 1e-9);
  for (let i = 0; i < 400; i++) 控制器.推进渲染缩放(0.016);
  assert.ok(Math.abs(控制器.诊断().当前渲染缩放 - 0.65) < 1e-9);
  assert.equal(控制器.推进渲染缩放(0), 控制器.诊断().当前渲染缩放);
});

test('自适应画质_每帧记录不增长且忽略非法值', () => {
  const 控制器 = 创建自适应画质({ 初始档位: 'high' });
  const 统计 = 控制器.取统计();
  const 容量 = 统计.容量();
  for (let i = 0; i < 20000; i++) 控制器.记录帧(16 + (i % 3));
  assert.equal(统计.容量(), 容量);
  assert.ok(统计.样本数() <= 容量);
  控制器.记录帧(Number.NaN);
  控制器.记录帧(-5);
  assert.ok(统计.样本数() <= 容量);
  assert.ok(自适应参数.每帧成本毫秒上限 <= 0.05);
});

test('自适应画质_降档升档都留下可观测记录', () => {
  const 控制器 = 创建自适应画质({ 初始档位: 'high' });
  喂窗(控制器, 40, 4);
  const 记录 = 控制器.诊断().变更记录 as { 方向: string; 档位: string }[];
  assert.ok(记录.length >= 1, '降档必须留下记录');
  assert.equal(记录[0].方向, '降载');
  assert.equal(记录[0].档位, 'high');
  const 控制器二 = 创建自适应画质({ 初始档位: 'low', 取渲染统计: () => ({ calls: 10, triangles: 10 }) });
  喂窗(控制器二, 10, 3);
  const 记录二 = 控制器二.诊断().变更记录 as { 方向: string; 档位: string }[];
  assert.ok(记录二.some((项) => 项.方向 === '升档'), '升档必须留下记录');
});

test('自适应画质_诊断对象字段完备且只读', () => {
  const 控制器 = 创建自适应画质({
    初始档位: 'medium',
    取渲染统计: () => ({ drawCall: 321, 可见三角形: 123456 })
  });
  const 诊断 = 安装性能诊断(控制器) as Record<string, unknown> & { drawCall: number; 可见三角形: number; 当前档位: string };
  assert.ok(诊断);
  assert.equal((globalThis as unknown as Record<string, unknown>).__GTA6性能诊断, 诊断);
  喂窗(控制器, 16, 1);
  for (const 字段 of ['平均帧时间', 'p95帧时间', '当前档位', '当前降载级别', '自适应触发次数', '升档次数', 'drawCall', '可见三角形', '材质数', '纹理内存MB', '渲染提交毫秒', '平均渲染提交毫秒', '超预算项', '渲染缩放', '当前渲染缩放', '帧预算', '子系统配额', '后处理', '锁定', '手动', '采样窗口毫秒', '判定次数', '变更记录']) {
    assert.ok(字段 in 诊断, '诊断缺字段 ' + 字段);
  }
  assert.equal(诊断.drawCall, 321);
  assert.equal(诊断.可见三角形, 123456);
  assert.equal(诊断.当前档位, 'medium');
  assert.ok(Object.isFrozen(诊断));
  const 描述 = Object.getOwnPropertyDescriptor(诊断, '当前档位');
  assert.ok(描述);
  assert.equal(描述.set, undefined, '诊断字段不得可写');
  assert.throws(() => {
    诊断.当前档位 = 'low';
  }, TypeError);
  assert.throws(() => {
    delete (诊断 as unknown as Record<string, unknown>).p95帧时间;
  }, TypeError);
  assert.equal(诊断.当前档位, 'medium');
});

test('自适应画质_三角形超预算即使drawCall正常也判超预算并降载', () => {
  const 事件: string[] = [];
  const 控制器 = 创建自适应画质({
    初始档位: 'medium',
    应用档位: (_状态: unknown, 原因: string) => 事件.push(原因),
    取渲染统计: () => ({ calls: 200, triangles: Math.ceil(帧预算表.medium.可见三角形上限 * 自适应参数.预算容差倍率) + 1000 })
  });
  喂窗(控制器, 档位目标帧时间('medium'), 4);
  assert.equal(控制器.诊断().超预算, true, '可见三角形超预算必须判超预算');
  assert.ok(事件.includes('降载'), '三角形超预算必须触发降载');
});

test('自适应画质_三角形未读到时不误判超预算', () => {
  const 控制器 = 创建自适应画质({
    初始档位: 'low',
    取渲染统计: () => ({ calls: 100, triangles: 0 })
  });
  喂窗(控制器, 档位目标帧时间('low'), 4);
  assert.equal(控制器.诊断().超预算, false, '读不到三角形时不得当成超预算');
  assert.equal(控制器.诊断().可见三角形, 0);
});

test('自适应画质_三角形超预算时拒绝升档', () => {
  const 控制器 = 创建自适应画质({
    初始档位: 'low',
    取渲染统计: () => ({ calls: 200, triangles: 帧预算表.high.可见三角形上限 * 2 })
  });
  喂窗(控制器, 10, 20);
  assert.equal(控制器.档位, 'low', '三角形连高档预算都顶穿时不得升档');
  assert.equal(控制器.诊断().升档次数, 0);
});

test('自适应画质_材质数超预算只降载不降档不降分辨率', () => {
  const 事件: string[] = [];
  const 材质数 = Math.ceil(帧预算表.medium.材质数上限 * 自适应参数.预算容差倍率) + 1;
  const 控制器 = 创建自适应画质({
    初始档位: 'medium',
    应用档位: (_状态: unknown, 原因: string) => 事件.push(原因),
    取渲染统计: () => ({ drawCall: 100, 可见三角形: 1000, 材质数 })
  });
  喂窗(控制器, 档位目标帧时间('medium'), 4);
  const 诊断 = 控制器.诊断();
  assert.equal(诊断.超预算, true);
  assert.ok(诊断.超预算项.includes('材质数'));
  assert.equal(诊断.材质数, 材质数);
  assert.deepEqual(事件.filter((项) => 项 !== '初始'), ['降载', '降载']);
  assert.equal(控制器.档位, 'medium', '材质超预算不得降档');
  assert.equal(控制器.渲染缩放, 0.8, '材质超预算不得降分辨率');
});

test('自适应画质_纹理内存超预算只降载', () => {
  const 事件: string[] = [];
  const 纹理内存MB = Math.ceil(帧预算表.medium.纹理内存MB上限 * 自适应参数.预算容差倍率) + 1;
  const 控制器 = 创建自适应画质({
    初始档位: 'medium',
    应用档位: (_状态: unknown, 原因: string) => 事件.push(原因),
    取渲染统计: () => ({ drawCall: 100, 可见三角形: 1000, 纹理内存MB })
  });
  喂窗(控制器, 档位目标帧时间('medium'), 2);
  const 诊断 = 控制器.诊断();
  assert.equal(诊断.超预算, true);
  assert.ok(诊断.超预算项.includes('纹理内存'));
  assert.equal(诊断.纹理内存MB, 纹理内存MB);
  assert.deepEqual(事件.filter((项) => 项 !== '初始'), ['降载']);
  assert.equal(控制器.档位, 'medium');
  assert.equal(控制器.渲染缩放, 0.8);
});

test('自适应画质_渲染提交超预算只降载', () => {
  const 事件: string[] = [];
  const 渲染提交毫秒 = Math.ceil(帧预算表.medium.渲染提交毫秒上限 * 自适应参数.预算容差倍率) + 1;
  const 控制器 = 创建自适应画质({
    初始档位: 'medium',
    应用档位: (_状态: unknown, 原因: string) => 事件.push(原因),
    取渲染统计: () => ({ drawCall: 100, 可见三角形: 1000, 渲染提交毫秒 })
  });
  喂窗(控制器, 档位目标帧时间('medium'), 2);
  const 诊断 = 控制器.诊断();
  assert.equal(诊断.超预算, true);
  assert.ok(诊断.超预算项.includes('渲染提交'));
  assert.equal(诊断.渲染提交毫秒, 渲染提交毫秒);
  assert.ok(Math.abs(诊断.平均渲染提交毫秒 - 渲染提交毫秒) < 1e-6);
  assert.deepEqual(事件.filter((项) => 项 !== '初始'), ['降载']);
  assert.equal(控制器.档位, 'medium');
  assert.equal(控制器.渲染缩放, 0.8);
});

test('自适应画质_渲染提交按窗口平均不因单帧尖刺判超预算', () => {
  let 提交 = 1;
  const 控制器 = 创建自适应画质({
    初始档位: 'medium',
    取渲染统计: () => ({ drawCall: 100, 可见三角形: 1000, 渲染提交毫秒: 提交 })
  });
  for (let i = 0; i < 119; i++) 控制器.记录帧(6);
  提交 = 100;
  控制器.记录帧(6);
  const 诊断 = 控制器.诊断();
  assert.equal(诊断.判定次数, 1);
  assert.equal(诊断.超预算, false, '单帧 100ms 提交尖刺不得把整窗判超预算');
  assert.ok(诊断.平均渲染提交毫秒 < 2, '平均提交应接近 1ms：' + 诊断.平均渲染提交毫秒);
});

test('自适应画质_场景三角形优先于含阴影后处理的总三角形', () => {
  const 控制器 = 创建自适应画质({
    初始档位: 'medium',
    取渲染统计: () => ({ drawCall: 100, 可见三角形: 帧预算表.medium.可见三角形上限 * 2, 场景三角形: 1000 })
  });
  喂窗(控制器, 档位目标帧时间('medium'), 2);
  assert.equal(控制器.诊断().可见三角形, 1000);
  assert.equal(控制器.诊断().超预算, false, '场景三角形在预算内时不得被总三角形顶成超预算');
  const 控制器二 = 创建自适应画质({
    初始档位: 'medium',
    取渲染统计: () => ({ drawCall: 100, 可见三角形: 1000, 场景三角形: Math.ceil(帧预算表.medium.可见三角形上限 * 自适应参数.预算容差倍率) + 1 })
  });
  喂窗(控制器二, 档位目标帧时间('medium'), 2);
  assert.equal(控制器二.诊断().超预算, true);
  assert.ok(控制器二.诊断().超预算项.includes('可见三角形'));
});

test('自适应画质_超预算只降载封顶不降档不降分辨率', () => {
  const 事件: string[] = [];
  const 控制器 = 创建自适应画质({
    初始档位: 'medium',
    应用档位: (_状态: unknown, 原因: string) => 事件.push(原因),
    取渲染统计: () => ({ calls: 帧预算表.medium.drawCall上限 * 2, triangles: 1000 })
  });
  喂窗(控制器, 档位目标帧时间('medium'), 20);
  assert.equal(控制器.诊断().超预算, true);
  assert.equal(控制器.诊断().自适应触发次数, 3, '超预算最多三级降载');
  assert.equal(控制器.降载级别, 3);
  assert.equal(控制器.档位, 'medium', '超预算不得降档');
  assert.equal(控制器.渲染缩放, 0.8, '超预算不得降分辨率');
  assert.deepEqual(事件.filter((项) => 项 !== '初始'), ['降载', '降载', '降载']);
});

test('自适应画质_降载折进预设视距与云层且不降分辨率', () => {
  const 控制器 = 创建自适应画质({ 初始档位: 'high' });
  const 初始 = 控制器.取状态();
  assert.equal(初始.预设.视距米, 取画质预设('high').视距米);
  assert.equal(初始.预设.云层数, 取画质预设('high').云层数);
  控制器.设置降载级别(3);
  const 状态 = 控制器.取状态();
  assert.equal(状态.渲染缩放, 1, '降载不降分辨率');
  assert.ok(状态.预设.视距米 < 初始.预设.视距米, '降载必须缩短视距减对象');
  assert.ok(状态.预设.云层数 < 初始.预设.云层数, '降载必须减云层');
  assert.equal(状态.预设.视距米, Math.round(取画质预设('high').视距米 * 状态.远景物距倍率));
  assert.equal(状态.预设.云层数, Math.max(0, 取画质预设('high').云层数 - 状态.云层减));
});

function 造预编译存储() {
  const 表 = new Map<string, string>();
  return { getItem: (键: string) => 表.get(键) ?? null, setItem: (键: string, 值: string) => { 表.set(键, 值); }, removeItem: (键: string) => { 表.delete(键); } };
}

function 造预编译相机() {
  const 相机 = new THREE.PerspectiveCamera(60, 16 / 9, 0.1, 2000);
  相机.position.set(0, 2, 0);
  相机.lookAt(0, 2, -10);
  相机.updateMatrixWorld(true);
  return 相机;
}

function 造预编译场景(距离表: number[], 材质表?: THREE.Material[]) {
  const 场景 = new THREE.Scene();
  const 几何 = new THREE.BoxGeometry(1, 1, 1);
  const 默认材质 = new THREE.MeshBasicNodeMaterial();
  距离表.forEach((距离, 序) => {
    const 网格 = new THREE.Mesh(几何, 材质表?.[序] ?? 默认材质);
    网格.name = `块${序}`;
    网格.position.set(0, 0, -距离);
    场景.add(网格);
  });
  场景.updateMatrixWorld(true);
  return 场景;
}

test('自适应画质_读取绘制计数器场景分组与材质纹理提交', () => {
  const 场景 = new THREE.Scene();
  const 材质甲 = new THREE.MeshBasicNodeMaterial();
  材质甲.name = '甲';
  const 材质乙 = new THREE.MeshBasicNodeMaterial();
  材质乙.name = '乙';
  const 几何 = new THREE.BoxGeometry(1, 1, 1);
  const 网格甲 = new THREE.Mesh(几何, 材质甲);
  网格甲.name = '甲';
  const 网格乙 = new THREE.Mesh(几何, 材质乙);
  网格乙.name = '乙';
  const 网格丙 = new THREE.Mesh(几何, 材质甲);
  网格丙.name = '丙';
  场景.add(网格甲, 网格乙, 网格丙);
  场景.updateMatrixWorld(true);
  let 虚拟时刻 = 0;
  const 渲染器 = {
    _currentRenderTarget: null as null | { texture?: { isDepthTexture?: boolean } },
    info: { memory: { texturesSize: 128 * 1048576 } },
    backend: { draw(_对象?: unknown) {} },
    render(目标: { isScene?: boolean }) {
      if (目标?.isScene) {
        虚拟时刻 += 2;
        this.backend.draw({ object: { geometry: { index: { count: 36 } } } });
        return;
      }
      虚拟时刻 += 5;
      this.render(场景);
      this.backend.draw({ object: { geometry: { index: { count: 6 } } } });
    }
  };
  const 队列: Array<() => void> = [];
  const 驱动 = {
    环境: {
      requestAnimationFrame(函数: () => void) { 队列.push(函数); return 队列.length; },
      cancelAnimationFrame() {}
    },
    推进一步() { const 下 = 队列.shift(); 下?.(); }
  };
  let 最近 = { 绘制: 0, 三角形: 0 };
  const 计数器 = 安装绘制计数器(渲染器, {
    环境: 驱动.环境,
    时钟: () => 虚拟时刻,
    每帧: (统计) => { 最近 = { 绘制: 统计.绘制, 三角形: 统计.三角形 }; }
  });
  assert.ok(计数器);
  try {
    渲染器.render({ isScene: false });
    驱动.推进一步();
    const 快照 = 取最近帧统计();
    assert.ok(快照);
    assert.equal(快照!.分组.场景.三角形, 12, '场景 pass 三角形只含场景 draw');
    assert.equal(快照!.分组.后期.三角形, 2, '嵌套场景渲染返回后阶段必须恢复为后期');
    assert.equal(快照!.分组.阴影.三角形, 0);
    assert.equal(快照!.材质数, 2, '同材质多网格只计一个材质');
    assert.equal(快照!.纹理内存MB, 128);
    assert.equal(快照!.渲染提交毫秒, 7, '外层 render 耗时含嵌套场景 pass');
    const 控制器 = 创建自适应画质({
      初始档位: 'medium',
      取渲染统计: () => ({ drawCall: 最近.绘制, 可见三角形: 最近.三角形 })
    });
    喂窗(控制器, 档位目标帧时间('medium'), 1);
    const 诊断 = 控制器.诊断();
    assert.equal(诊断.drawCall, 2);
    assert.equal(诊断.可见三角形, 12, '自适应必须取场景 pass 三角形而不是含阴影后处理的总数');
    assert.equal(诊断.材质数, 2);
    assert.equal(诊断.纹理内存MB, 128);
    assert.equal(诊断.渲染提交毫秒, 7);
    assert.ok(Math.abs(诊断.平均渲染提交毫秒 - 7) < 1e-6);
    assert.equal(诊断.超预算, false);
  } finally {
    计数器!.停止();
  }
  assert.equal(取最近帧统计(), null, '停止后不得残留旧快照');
});

test('预编译调度_同材质签名去重只留最优代表', () => {
  const 场景 = new THREE.Scene();
  const 几何 = new THREE.BoxGeometry(1, 1, 1);
  const 材质甲 = new THREE.MeshBasicNodeMaterial();
  const 材质乙 = new THREE.MeshBasicNodeMaterial();
  材质乙.side = THREE.DoubleSide;
  const 近 = new THREE.Mesh(几何, 材质甲);
  近.name = '近';
  近.position.set(0, 0, -30);
  const 远 = new THREE.Mesh(几何, 材质甲);
  远.name = '远';
  远.position.set(0, 0, -900);
  const 另一 = new THREE.Mesh(几何, 材质乙);
  另一.name = '另一';
  另一.position.set(0, 0, -60);
  场景.add(近, 远, 另一);
  场景.updateMatrixWorld(true);
  const 调度 = 创建预编译调度({
    渲染器: { render() {} } as never,
    场景,
    相机: 造预编译相机(),
    档位: 'medium',
    存储: 造预编译存储() as never,
    签名: '测试'
  });
  调度.收集();
  assert.equal(调度.统计.总数, 2, '同材质同几何只保留一个代表');
  assert.deepEqual(调度.任务表().map((项) => 项.对象.name).sort(), ['另一', '近']);
  assert.equal(调度.剩余().length, 2);
  assert.equal(取编译签名(近), 取编译签名(远), '同材质同几何签名必须一致');
  assert.notEqual(取编译签名(近), 取编译签名(另一), '不同材质签名必须不同');
  const 投影 = new THREE.Mesh(几何, 材质甲);
  投影.castShadow = true;
  assert.notEqual(取编译签名(近), 取编译签名(投影), '投影标志不同的管线签名必须不同');
});

test('预编译调度_拥堵冷却降到亚秒级', () => {
  const 侧表 = [THREE.FrontSide, THREE.BackSide, THREE.DoubleSide];
  const 材质表 = 侧表.map((侧) => {
    const 材质 = new THREE.MeshBasicNodeMaterial();
    材质.side = 侧;
    return 材质;
  });
  const 场景 = 造预编译场景([120, 200, 300], 材质表);
  let 次数 = 0;
  const 渲染器 = { render: () => { 次数++; } };
  const 调度 = 创建预编译调度({ 渲染器: 渲染器 as never, 场景, 相机: 造预编译相机(), 档位: 'medium', 存储: 造预编译存储() as never, 签名: '测试' });
  const 原时刻 = performance.now;
  let 虚拟 = 0;
  (performance as unknown as { now: () => number }).now = () => 虚拟;
  try {
    调度.收集();
    虚拟 += 预编译预算.启动宽限毫秒 + 10;
    调度.每帧(5, 20);
    assert.equal(次数, 1);
    虚拟 += 预编译预算.后台间隔毫秒 + 1;
    调度.每帧(5, 20);
    assert.equal(次数, 2);
    虚拟 += 预编译预算.后台间隔毫秒 + 1;
    调度.每帧(60, 20);
    assert.equal(次数, 2, '拥堵帧不得继续编译');
    assert.ok(预编译预算.拥堵暂缓毫秒 <= 500, '拥堵暂缓必须降到 300–500ms：' + 预编译预算.拥堵暂缓毫秒);
    虚拟 += 预编译预算.拥堵暂缓毫秒 + 1;
    调度.每帧(5, 20);
    assert.equal(次数, 3, '拥堵暂缓结束后必须恢复后台编译');
  } finally {
    (performance as unknown as { now: () => number }).now = 原时刻;
  }
});

test('预编译调度_清单命中完整预热走预热渲染且不重复默认渲染', async () => {
  const 存储 = 造预编译存储();
  const 侧表 = [THREE.FrontSide, THREE.BackSide, THREE.DoubleSide];
  const 材质表 = 侧表.map((侧) => {
    const 材质 = new THREE.MeshBasicNodeMaterial();
    材质.side = 侧;
    return 材质;
  });
  const 场景 = 造预编译场景([30, 60, 120], 材质表);
  const 相机 = 造预编译相机();
  let 默认渲染 = 0;
  const 渲染器 = { render: () => { 默认渲染++; } };
  const 动态根表 = [场景.getObjectByName('块0')!];
  const 首 = 创建预编译调度({ 渲染器: 渲染器 as never, 场景, 相机, 档位: 'medium', 存储: 存储 as never, 签名: '测试', 动态根表 });
  首.收集();
  assert.equal(首.统计.缓存命中, false);
  const 事件: string[] = [];
  const 调度 = 创建预编译调度({
    渲染器: 渲染器 as never,
    场景,
    相机,
    档位: 'medium',
    存储: 存储 as never,
    签名: '测试',
    动态根表,
    预热渲染: () => { 事件.push('管线'); }
  });
  调度.收集();
  assert.equal(调度.统计.缓存命中, true, '二次收集必须命中清单');
  const 渲染前 = 默认渲染;
  await 调度.编译首屏();
  assert.deepEqual(事件, ['管线'], '缓存命中必须调用预热渲染覆盖真实管线');
  assert.equal(默认渲染 - 渲染前, 1, '只有首屏键编译批走默认渲染，完整预热由预热渲染接管');
  assert.ok(调度.统计.完整预热毫秒 >= 0);
});

test('首帧预热_首屏编译后完整渲染并提交快照', async () => {
  const 事件: string[] = [];
  const 快照 = { 提交: () => { 事件.push('快照'); return true; } };
  const 原游戏 = (globalThis as unknown as { __game?: unknown }).__game;
  (globalThis as unknown as { __game?: unknown }).__game = { 水面折射快照: 快照, 水面反射快照: 快照 };
  const 场景 = new THREE.Scene();
  const 几何 = new THREE.BoxGeometry(1, 1, 1);
  const 材质 = new THREE.MeshBasicNodeMaterial();
  const 甲 = new THREE.Mesh(几何, 材质);
  甲.name = '甲';
  const 乙 = new THREE.Mesh(几何, 材质);
  乙.name = '乙';
  场景.add(甲, 乙);
  场景.updateMatrixWorld(true);
  const 渲染器 = {
    compileAsync: async (场景参数: THREE.Scene) => {
      const 可见: string[] = [];
      场景参数.traverseVisible((对象) => { if ((对象 as THREE.Mesh).isMesh) 可见.push(对象.name); });
      事件.push('编译:' + 可见.join(','));
    },
    render: (场景参数: THREE.Scene) => {
      const 可见: string[] = [];
      场景参数.traverseVisible((对象) => { if ((对象 as THREE.Mesh).isMesh) 可见.push(对象.name); });
      事件.push('渲染:' + 可见.join(','));
    }
  };
  try {
    const 预热 = 建首帧预热({
      渲染器: 渲染器 as never,
      场景,
      相机: 造预编译相机(),
      准备: () => 事件.push('准备'),
      恢复: () => 事件.push('恢复'),
      记录: { info() {}, warn() {} } as unknown as Console
    });
    await 预热.首屏编译();
    assert.equal(事件.filter((项) => 项 === '准备').length, 2, 'compileAsync 与完整渲染各一次准备');
    assert.equal(事件.filter((项) => 项 === '恢复').length, 2, 'compileAsync 与完整渲染各一次恢复');
    const 编译事件 = 事件.find((项) => 项.startsWith('编译:'));
    assert.ok(编译事件, '必须执行 compileAsync');
    const 编译名单 = 编译事件!.slice(3).split(',').filter(Boolean);
    assert.equal(编译名单.length, 1, 'compileAsync 只编译代表网格');
    assert.ok(编译名单.every((名) => 名 === '甲' || 名 === '乙'));
    const 渲染事件 = 事件.find((项) => 项.startsWith('渲染:'));
    assert.ok(渲染事件, '必须执行完整场景渲染');
    assert.ok(渲染事件!.includes('甲') && 渲染事件!.includes('乙'), '完整渲染必须恢复全部可见网格覆盖阴影与漏编材质');
    assert.equal(事件.filter((项) => 项 === '快照').length, 2, '两个快照各提交一次');
    assert.ok(预热.统计.预热毫秒 >= 0);
    assert.ok(预热.统计.步骤 >= 3);
    assert.equal(甲.visible, true);
    assert.equal(乙.visible, true);
  } finally {
    (globalThis as unknown as { __game?: unknown }).__game = 原游戏;
  }
});

test('首帧预热_提供预热渲染时直接调用完整管线', async () => {
  const 事件: string[] = [];
  const 场景 = 造预编译场景([30]);
  const 预热 = 建首帧预热({
    渲染器: { compileAsync: async () => { 事件.push('编译'); }, render: () => { 事件.push('默认渲染'); } } as never,
    场景,
    相机: 造预编译相机(),
    准备: () => 事件.push('准备'),
    恢复: () => 事件.push('恢复'),
    预热渲染: () => { 事件.push('管线'); },
    记录: null
  });
  await 预热.首屏编译();
  assert.ok(事件.includes('管线'));
  assert.ok(!事件.includes('默认渲染'));
  assert.equal(事件.filter((项) => 项 === '准备').length, 1);
  assert.equal(事件.filter((项) => 项 === '恢复').length, 1);
});
