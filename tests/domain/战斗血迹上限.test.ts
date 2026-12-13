import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  血迹参数,
  新建血迹池,
  投放血迹,
  清扫血迹,
  活跃血迹数,
  清空血迹,
  血迹寿命秒,
  血迹寿命倍率
} from '../../shared/domain/战斗领域.js';

test('血迹参数_地面多于墙面且墙面更短命', () => {
  assert.ok(血迹参数.地面上限 >= 32 && 血迹参数.地面上限 <= 256, `地面上限 ${血迹参数.地面上限} 超出预算`);
  assert.ok(血迹参数.墙面上限 > 0 && 血迹参数.墙面上限 <= 血迹参数.地面上限);
  assert.ok(血迹参数.地面存留秒 > 血迹参数.墙面存留秒);
  assert.ok(血迹参数.投放冷却毫秒 > 0);
  assert.ok(血迹参数.墙面最低高度米 > 0.5);
  assert.deepEqual([...血迹参数.血腥度寿命倍率].length, 4);
});

test('新建池_按上限预分配且全为空槽', () => {
  const 池 = 新建血迹池();
  assert.equal(池.地面.length, 血迹参数.地面上限);
  assert.equal(池.墙面.length, 血迹参数.墙面上限);
  assert.equal(池.地面.every(时 => 时 === -1), true);
  assert.equal(池.墙面.every(时 => 时 === -1), true);
  assert.deepEqual(活跃血迹数(池), { 地面: 0, 墙面: 0, 总: 0 });
  assert.equal(池.地面游标, 0);
  assert.equal(池.墙面游标, 0);
});

test('上限与淘汰_超出上限按环形覆盖最旧且活跃数恒定', () => {
  const 池 = 新建血迹池(4, 2);
  const 覆盖序: number[] = [];
  const 槽位序: number[] = [];
  for (let 序 = 0; 序 < 6; 序++) {
    const 结果 = 投放血迹(池, '地面', 序, 0);
    assert.equal(结果.投放, true, `第 ${序} 次投放应成功`);
    槽位序.push(结果.槽位);
    覆盖序.push(结果.覆盖);
  }
  assert.deepEqual(槽位序, [0, 1, 2, 3, 0, 1], '槽位必须按 0..上限-1 循环');
  assert.deepEqual(覆盖序, [-1, -1, -1, -1, 0, 1], '第 5、6 次必须覆盖最早的两槽');
  assert.deepEqual(池.地面, [4, 5, 2, 3], '最旧被覆盖后剩最新四份');
  assert.deepEqual(活跃血迹数(池), { 地面: 4, 墙面: 0, 总: 4 });
});

test('上限_两百次投放后活跃数不超过上限且不新建数组', () => {
  const 池 = 新建血迹池();
  const 首数组 = 池.地面;
  for (let 序 = 0; 序 < 200; 序++) {
    投放血迹(池, '地面', 序 * 0.2, 0);
    const 活跃 = 活跃血迹数(池).地面;
    assert.ok(活跃 <= 血迹参数.地面上限, `第 ${序} 次后活跃 ${活跃} 超上限`);
  }
  assert.equal(池.地面.length, 血迹参数.地面上限);
  assert.equal(池.地面, 首数组, '环形池不得换数组，避免每帧分配');
  assert.equal(活跃血迹数(池).地面, 血迹参数.地面上限);
});

test('投放冷却_默认九十毫秒内同类别拒绝_不同类别各自计时', () => {
  const 池 = 新建血迹池(8, 8);
  assert.equal(投放血迹(池, '地面', 1).投放, true);
  assert.equal(投放血迹(池, '地面', 1.05).投放, false, '冷却内同类别必须拒绝');
  assert.equal(投放血迹(池, '地面', 1.089).投放, false, '冷却边界前必须拒绝');
  assert.equal(投放血迹(池, '地面', 1.1).投放, true, '冷却过后必须放行');
  assert.equal(投放血迹(池, '墙面', 1.1).投放, true, '墙面有独立冷却');
  assert.equal(投放血迹(池, '墙面', 1.1).投放, false);
  assert.deepEqual(活跃血迹数(池), { 地面: 2, 墙面: 1, 总: 3 });
});

test('寿命_按血腥度缩放且到期先清扫再归零', () => {
  assert.equal(血迹寿命倍率(0), 0.45);
  assert.equal(血迹寿命倍率(3), 1.25);
  assert.equal(血迹寿命倍率(99), 1.25, '越界按上限');
  assert.equal(血迹寿命倍率(Number.NaN), 1.25, '非法值按上限');
  assert.equal(血迹寿命秒('地面', 3), 血迹参数.地面存留秒 * 1.25);
  assert.equal(血迹寿命秒('墙面', 3), 血迹参数.墙面存留秒 * 1.25);
  assert.ok(血迹寿命秒('地面', 0) < 血迹寿命秒('地面', 3));
  const 池 = 新建血迹池(4, 4);
  投放血迹(池, '地面', 0);
  const 低档寿命 = 血迹寿命秒('地面', 0);
  assert.equal(清扫血迹(池, 低档寿命 - 0.01, 0), 0, '未到期不得清');
  assert.equal(活跃血迹数(池).地面, 1);
  assert.equal(清扫血迹(池, 低档寿命, 0), 1, '到期必须清');
  assert.equal(活跃血迹数(池).地面, 0);
  投放血迹(池, '墙面', 100);
  assert.equal(清扫血迹(池, 100 + 血迹寿命秒('墙面', 3), 3), 1);
  assert.equal(活跃血迹数(池).总, 0);
});

test('清空_关闭血腥度立刻归零且游标与计时器复位', () => {
  const 池 = 新建血迹池(4, 4);
  投放血迹(池, '地面', 5);
  投放血迹(池, '墙面', 5);
  assert.equal(活跃血迹数(池).总, 2);
  清空血迹(池);
  assert.deepEqual(活跃血迹数(池), { 地面: 0, 墙面: 0, 总: 0 });
  assert.equal(池.地面游标, 0);
  assert.equal(池.墙面游标, 0);
  assert.equal(投放血迹(池, '地面', 5).投放, true, '清空后同一时刻必须能再投放');
});

test('反例_空池与非法输入一律拒绝且不改状态', () => {
  const 空池 = 新建血迹池(0, 0);
  assert.deepEqual(投放血迹(空池, '地面', 1), { 投放: false, 槽位: -1, 覆盖: -1 });
  const 池 = 新建血迹池(4, 4);
  assert.equal(投放血迹(池, '地面', Number.NaN).投放, false);
  assert.equal(投放血迹(池, '地面', Number.POSITIVE_INFINITY).投放, false);
  assert.equal(投放血迹(null as unknown as ReturnType<typeof 新建血迹池>, '地面', 1).投放, false);
  assert.equal(清扫血迹(null as unknown as ReturnType<typeof 新建血迹池>, 1, 3), 0);
  assert.equal(清扫血迹(池, Number.NaN, 3), 0);
  assert.deepEqual(活跃血迹数(null as unknown as ReturnType<typeof 新建血迹池>), { 地面: 0, 墙面: 0, 总: 0 });
  assert.equal(活跃血迹数(池).总, 0);
});

test('渲染层_血迹用实例化网格且上限只读领域常量', () => {
  const 源码 = readFileSync(new URL('../../client/world/js/射击反馈.js', import.meta.url), 'utf8');
  assert.ok(源码.includes('new THREE.InstancedMesh(几何, 材质, Math.max(1, 容量))'), '血迹必须实例化，避免逐条 draw call');
  assert.ok(源码.includes("建血迹层(血迹贴图, 血迹参数.地面上限, '地面')"), '地面上限必须取自领域常量');
  assert.ok(源码.includes("建血迹层(血迹贴图, 血迹参数.墙面上限, '墙面')"), '墙面上限必须取自领域常量');
  assert.ok(!源码.includes('血迹寿命 = 26'), '不得保留第二套寿命常量');
  assert.ok(源码.includes('this.刷新血迹(this.地面血迹层, this.地面血迹槽, this.血迹池.地面'), '每帧必须刷新地面槽');
  assert.ok(源码.includes('this.刷新血迹(this.墙面血迹层, this.墙面血迹槽, this.血迹池.墙面'), '每帧必须刷新墙面槽');
});
