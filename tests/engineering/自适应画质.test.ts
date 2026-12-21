import { test } from 'node:test';
import assert from 'node:assert/strict';
import { 创建自适应画质, 安装性能诊断 } from '../../client/world/js/自适应画质.js';
import { 自适应参数, 帧预算表, 子系统配额表, 升档阈值帧时间, 降档阈值帧时间, 档位目标帧时间 } from '../../shared/domain/性能预算.js';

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

test('自适应画质_持续掉帧先阴影再后处理远景再分辨率最后降档位', () => {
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

test('自适应画质_绘制预算超额强制降档', () => {
  const 事件: string[] = [];
  const 控制器 = 创建自适应画质({
    初始档位: 'medium',
    应用档位: (_状态: unknown, 原因: string) => 事件.push(原因),
    取渲染统计: () => ({ calls: Math.ceil(帧预算表.medium.drawCall上限 * 自适应参数.预算容差倍率) + 1, triangles: 1000 })
  });
  喂窗(控制器, 档位目标帧时间('medium'), 4);
  assert.equal(控制器.诊断().超预算, true);
  assert.ok(事件.includes('降载'));
  assert.deepEqual(事件.filter((项) => 项 !== '初始'), ['降载', '降载']);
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
  assert.equal(控制器.渲染缩放, 0.85);
  const 首帧 = 控制器.推进渲染缩放(0.016);
  const 上限 = 自适应参数.缩放平滑速率 * 0.016;
  assert.ok(首帧 < 1 && 首帧 >= 1 - 上限 - 1e-9);
  for (let i = 0; i < 400; i++) 控制器.推进渲染缩放(0.016);
  assert.ok(Math.abs(控制器.诊断().当前渲染缩放 - 0.85) < 1e-9);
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
  for (const 字段 of ['平均帧时间', 'p95帧时间', '当前档位', '当前降载级别', '自适应触发次数', '升档次数', 'drawCall', '可见三角形', '渲染缩放', '当前渲染缩放', '帧预算', '子系统配额', '后处理', '锁定', '手动', '采样窗口毫秒', '判定次数', '变更记录']) {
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
