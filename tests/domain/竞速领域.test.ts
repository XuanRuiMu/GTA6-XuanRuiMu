import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  竞速参数,
  赛道规格表,
  建赛道,
  建全部赛道,
  可开始竞速,
  建竞速局面,
  加入幽灵,
  更新幽灵,
  推进竞速,
  竞速快照,
  竞速结算,
  竞速成绩档,
  竞速存档,
  读竞速存档,
  回放竞速,
  校验竞速回放,
  中止竞速,
  type 路网,
  type 赛道定义,
  type 竞速局面,
  type 竞速回放输入,
  type 竞速推进事件
} from '../../shared/domain/竞速领域.js';

const 路网: 路网 = {
  大道X: [-4200, -3400, -2600, -1800, -1000, -400, 12, 700, 1400, 2200, 3000, 3800],
  街道Z: [-7800, -7000, -6200, -5400, -4600, -3800, -3000, -2200, -1400, -600, 8, 800, 1800, 2800, 3800, 4800, 5800, 6800, 7800]
};

const 赛道表 = 建全部赛道(路网);
const 环城 = 赛道表.find(项 => 项.id === '环城')!;
const 西岸 = 赛道表.find(项 => 项.id === '西岸')!;
const 北环 = 赛道表.find(项 => 项.id === '北环')!;

function 开跑(赛道: 赛道定义, 抽样?: () => number): { 局面: 竞速局面; 开始事件: 竞速推进事件 | null } {
  const 局面 = 建竞速局面(赛道, 0, 抽样);
  const 倒计时 = 推进竞速(局面, 赛道, 0, { x: 赛道.起点.x, z: 赛道.起点.z });
  assert.ok(倒计时);
  assert.equal(倒计时.类型, '倒计时');
  const 开始事件 = 推进竞速(局面, 赛道, 竞速参数.倒计时毫秒, { x: 赛道.起点.x, z: 赛道.起点.z });
  assert.ok(开始事件);
  assert.equal(开始事件.类型, '开始');
  return { 局面, 开始事件 };
}

function 圈输入(赛道: 赛道定义, 圈开始毫秒: number, 圈速毫秒: number): 竞速回放输入[] {
  const 输入: 竞速回放输入[] = [];
  let 累计 = 0;
  for (const 检查点 of 赛道.检查点) {
    const 前 = 赛道.折线[检查点.序号 - 1];
    const 后 = 赛道.折线[检查点.序号];
    累计 += Math.hypot(后.x - 前.x, 后.z - 前.z);
    输入.push({ 现在: 圈开始毫秒 + Math.round((圈速毫秒 * 累计) / 赛道.单圈长度), x: 检查点.x, z: 检查点.z });
  }
  输入.push({ 现在: 圈开始毫秒 + 圈速毫秒, x: 赛道.起点.x, z: 赛道.起点.z });
  return 输入;
}

function 跑圈局面(赛道: 赛道定义, 圈速毫秒: number, 圈数: number, 抽样?: () => number): 竞速局面 {
  const { 局面 } = 开跑(赛道, 抽样);
  let 圈开始 = 局面.圈开始毫秒;
  for (let 圈 = 0; 圈 < 圈数; 圈++) {
    for (const 项 of 圈输入(赛道, 圈开始, 圈速毫秒)) {
      const 事件 = 推进竞速(局面, 赛道, 项.现在, { x: 项.x, z: 项.z });
      assert.ok(事件);
    }
    圈开始 = 局面.圈开始毫秒;
  }
  return 局面;
}

function 到达检查点(局面: 竞速局面, 赛道: 赛道定义, 序号: number, 现在: number): 竞速推进事件 | null {
  const 检查点 = 赛道.检查点[序号 - 1];
  return 推进竞速(局面, 赛道, 现在, { x: 检查点.x, z: 检查点.z });
}

function 到达起点(局面: 竞速局面, 赛道: 赛道定义, 现在: number): 竞速推进事件 | null {
  return 推进竞速(局面, 赛道, 现在, { x: 赛道.起点.x, z: 赛道.起点.z });
}

test('竞速_四条赛道由现有路网派生且长度弯道不同', () => {
  assert.equal(赛道表.length, 4);
  assert.deepEqual(赛道表.map(项 => 项.id), ['环城', '西岸', '北环', '泥地赛']);
  assert.equal(环城.检查点.length, 8);
  assert.equal(西岸.检查点.length, 9);
  assert.equal(北环.检查点.length, 13);
  assert.ok(Math.abs(环城.单圈长度 - 8280.62) < 0.1);
  assert.ok(Math.abs(西岸.单圈长度 - 8800) < 0.1);
  assert.ok(Math.abs(北环.单圈长度 - 11600) < 0.1);
  assert.equal(环城.折线.length, 10);
  assert.deepEqual(环城.折线[0], { x: 2200, z: 2800 });
  assert.deepEqual(环城.折线[1], { x: 3000, z: 2800 });
  assert.deepEqual(环城.折线[3], { x: 3800, z: 3800 });
  assert.deepEqual(环城.折线[4], { x: 3800, z: 4800 });
  assert.deepEqual(环城.折线[8], { x: 3000, z: 3800 });
  assert.deepEqual(环城.折线[9], { x: 2200, z: 2800 });
  assert.equal(环城.检查点[0].半径, 15);
  assert.equal(环城.起点.半径, 15);
  assert.equal(环城.走廊容差, 25);
  assert.equal(环城.最少圈毫秒, 235112);
  assert.equal(环城.金牌圈毫秒, 240000);
  for (const 赛道 of 赛道表) {
    assert.ok(赛道.最少圈毫秒 < 赛道.金牌圈毫秒, `${赛道.id} 最少圈应小于金牌`);
    assert.ok(赛道.金牌圈毫秒 < 赛道.最大圈毫秒, `${赛道.id} 金牌应小于最大圈`);
  }
  assert.equal(北环.金牌圈毫秒, 340000);
  assert.equal(北环.最大圈毫秒, 360000);
  const 泥地 = 赛道表.find(项 => 项.id === '泥地赛')!;
  assert.equal(泥地.场地id, '竞速-泥地');
  assert.equal(泥地.检查点.length, 3);
  assert.equal(泥地.总圈数, 2);
  assert.ok(Math.abs(泥地.单圈长度 - 3200) < 0.1);
  assert.equal(泥地.最少圈毫秒, 91103);
  assert.equal(泥地.金牌圈毫秒, 112676);
  assert.equal(泥地.最大圈毫秒, 300000);
  assert.deepEqual(泥地.起点, { x: -1800, z: -3000, 半径: 14, 朝向: Math.PI });
  assert.notEqual(泥地.场地id, 环城.场地id);
});

test('竞速_赛道坐标来自命名节点而非旧下标路网', () => {
  const 改后: 路网 = { 大道X: [10.4], 街道Z: [0] };
  const 改后环城 = 建全部赛道(改后).find(项 => 项.id === '环城')!;
  assert.equal(改后环城.起点.x, 2200);
  assert.equal(改后环城.起点.z, 2800);
  assert.equal(环城.起点.x, 2200);
});

test('竞速_未知命名节点报错', () => {
  const 规格 = 赛道规格表[0];
  assert.throws(() => 建赛道(路网, {
    ...规格,
    点序: [{ 大道: '不存在的道', 街道: '群岛北街' }, ...规格.点序.slice(1)]
  }));
});

test('竞速_检查点必须按序通过', () => {
  const { 局面 } = 开跑(环城);
  const 跳过 = 到达检查点(局面, 环城, 2, 5000);
  assert.ok(跳过);
  assert.equal(跳过.类型, '拒绝');
  assert.equal(局面.检查点, 1);
  const 正过 = 到达检查点(局面, 环城, 1, 25000);
  assert.ok(正过);
  assert.equal(正过.类型, '检查点');
  assert.equal(局面.检查点, 2);
});

test('竞速_倒序过点不推进', () => {
  const { 局面 } = 开跑(环城);
  局面.上次位置 = { x: 环城.检查点[1].x, z: 环城.检查点[1].z };
  局面.上次位置毫秒 = 3000;
  const 倒序 = 到达检查点(局面, 环城, 2, 4000);
  assert.equal(倒序, null);
  assert.equal(局面.检查点, 1);
  const 正序 = 到达检查点(局面, 环城, 1, 25000);
  assert.ok(正序);
  assert.equal(正序.类型, '检查点');
  assert.equal(局面.检查点, 2);
});

test('竞速_抄近道跳点不推进且走廊违规', () => {
  const { 局面 } = 开跑(环城);
  局面.上次位置 = { x: 环城.检查点[2].x, z: 环城.检查点[2].z };
  局面.上次位置毫秒 = 2900;
  const 第一次 = 到达检查点(局面, 环城, 3, 3000);
  assert.equal(第一次, null);
  assert.equal(局面.检查点, 1);
  const 违规 = 到达检查点(局面, 环城, 3, 4100);
  assert.ok(违规);
  assert.equal(违规.类型, '违规');
  assert.equal(局面.违规, true);
  assert.equal(局面.检查点, 1);
});

test('竞速_倒计时结束才开始计时', () => {
  const 局面 = 建竞速局面(环城, 0);
  const 一秒 = 推进竞速(局面, 环城, 1000, { x: 环城.起点.x, z: 环城.起点.z });
  assert.ok(一秒);
  assert.equal(一秒.类型, '倒计时');
  assert.equal(局面.状态, '倒计时');
  assert.equal(竞速快照(局面, 环城, 1000).当前圈毫秒, 0);
  const 开始 = 推进竞速(局面, 环城, 3000, { x: 环城.起点.x, z: 环城.起点.z });
  assert.ok(开始);
  assert.equal(开始.类型, '开始');
  assert.equal(局面.状态, '进行中');
  assert.equal(局面.圈开始毫秒, 3000);
  assert.equal(竞速快照(局面, 环城, 4000).当前圈毫秒, 1000);
});

test('竞速_抢跑判罚并计入首圈', () => {
  const 局面 = 建竞速局面(环城, 0);
  const 抢跑 = 推进竞速(局面, 环城, 1000, { x: 环城.起点.x + 3, z: 环城.起点.z });
  assert.ok(抢跑);
  assert.equal(抢跑.类型, '抢跑');
  assert.equal(抢跑.罚时毫秒, 3000);
  assert.equal(局面.抢跑, true);
  const 开始 = 推进竞速(局面, 环城, 3000, { x: 环城.起点.x + 3, z: 环城.起点.z });
  assert.ok(开始);
  assert.equal(开始.类型, '开始');
  assert.equal(开始.抢跑, true);
  assert.equal(局面.圈开始毫秒, 6000);
});

test('竞速_全部检查点后过线才计圈', () => {
  const { 局面 } = 开跑(环城);
  const 输入 = 圈输入(环城, 局面.圈开始毫秒, 240000);
  for (const 项 of 输入.slice(0, 7)) {
    const 事件 = 推进竞速(局面, 环城, 项.现在, { x: 项.x, z: 项.z });
    assert.ok(事件);
  }
  const 过线 = 推进竞速(局面, 环城, 输入[输入.length - 1].现在, { x: 输入[输入.length - 1].x, z: 输入[输入.length - 1].z });
  assert.equal(过线, null);
  assert.equal(局面.圈, 0);
  assert.equal(局面.圈速列表.length, 0);
  assert.equal(局面.检查点, 8);
});

test('竞速_圈速与最佳圈速更新', () => {
  const { 局面 } = 开跑(环城);
  for (const 项 of 圈输入(环城, 局面.圈开始毫秒, 240000)) {
    const 事件 = 推进竞速(局面, 环城, 项.现在, { x: 项.x, z: 项.z });
    assert.ok(事件);
  }
  assert.equal(局面.圈, 1);
  assert.equal(局面.上次圈毫秒, 240000);
  assert.equal(局面.最佳圈毫秒, 240000);
  for (const 项 of 圈输入(环城, 局面.圈开始毫秒, 236000)) {
    const 事件 = 推进竞速(局面, 环城, 项.现在, { x: 项.x, z: 项.z });
    assert.ok(事件);
  }
  assert.equal(局面.圈, 2);
  assert.equal(局面.上次圈毫秒, 236000);
  assert.equal(局面.最佳圈毫秒, 236000);
  assert.deepEqual(局面.圈速列表, [240000, 236000]);
});

test('竞速_低于最少圈毫秒判无效', () => {
  const { 局面 } = 开跑(环城);
  局面.检查点 = 环城.检查点.length + 1;
  局面.圈开始毫秒 = 4000 - 40000;
  局面.上次位置 = { x: 环城.起点.x, z: 环城.起点.z };
  局面.上次位置毫秒 = 3900;
  const 过线 = 到达起点(局面, 环城, 4000);
  assert.ok(过线);
  assert.equal(过线.类型, '完成一圈');
  if (过线.类型 === '完成一圈') {
    assert.equal(过线.有效, false);
    assert.equal(过线.原因, '最少圈');
  }
  assert.equal(局面.圈, 0);
  assert.equal(局面.圈速列表.length, 0);
});

test('竞速_超过最大圈毫秒判无效', () => {
  const { 局面 } = 开跑(环城);
  局面.检查点 = 环城.检查点.length + 1;
  局面.圈开始毫秒 = 4000 - 竞速参数.最大圈毫秒 - 1;
  局面.上次位置 = { x: 环城.起点.x, z: 环城.起点.z };
  局面.上次位置毫秒 = 3900;
  const 过线 = 到达起点(局面, 环城, 4000);
  assert.ok(过线);
  assert.equal(过线.类型, '完成一圈');
  if (过线.类型 === '完成一圈') {
    assert.equal(过线.有效, false);
    assert.equal(过线.原因, '最大圈');
  }
  assert.equal(局面.圈, 0);
});

test('竞速_走廊偏离一秒判违规且该圈无效', () => {
  const { 局面 } = 开跑(环城);
  for (let 步 = 1; 步 <= 9; 步++) {
    const 事件 = 推进竞速(局面, 环城, 3000 + 步 * 100, { x: 环城.起点.x, z: 环城.起点.z + 步 * 3 });
    assert.equal(事件, null);
  }
  const 违规 = 推进竞速(局面, 环城, 5100, { x: 环城.起点.x, z: 环城.起点.z + 27 });
  assert.ok(违规);
  assert.equal(违规.类型, '违规');
  assert.equal(局面.违规, true);
  局面.检查点 = 环城.检查点.length + 1;
  局面.圈开始毫秒 = 5000 - 240000;
  局面.上次位置 = { x: 环城.起点.x, z: 环城.起点.z };
  局面.上次位置毫秒 = 4900;
  const 过线 = 到达起点(局面, 环城, 5000);
  assert.ok(过线);
  assert.equal(过线.类型, '完成一圈');
  if (过线.类型 === '完成一圈') {
    assert.equal(过线.有效, false);
    assert.equal(过线.原因, '违规');
  }
  assert.equal(局面.圈, 0);
});

test('竞速_位置跳变被拒', () => {
  const { 局面 } = 开跑(环城);
  const 拒绝 = 推进竞速(局面, 环城, 3100, { x: 环城.起点.x + 100, z: 环城.起点.z });
  assert.ok(拒绝);
  assert.equal(拒绝.类型, '拒绝');
  assert.equal(拒绝.原因, '位置跳变');
  assert.deepEqual(局面.上次位置, { x: 环城.起点.x, z: 环城.起点.z });
  assert.equal(局面.检查点, 1);
});

test('竞速_超速被拒', () => {
  const { 局面 } = 开跑(环城);
  const 拒绝 = 推进竞速(局面, 环城, 3100, { x: 环城.起点.x, z: 环城.起点.z }, 100);
  assert.ok(拒绝);
  assert.equal(拒绝.类型, '拒绝');
  assert.equal(拒绝.原因, '超速');
  assert.equal(局面.上次位置毫秒, 3000);
});

test('竞速_检查点间隔异常被拒', () => {
  const { 局面 } = 开跑(环城);
  const 过快 = 到达检查点(局面, 环城, 1, 3000 + 21000);
  assert.ok(过快);
  assert.equal(过快.类型, '拒绝');
  assert.equal(过快.原因, '检查点间隔异常');
  assert.equal(局面.检查点, 1);
  const 正常 = 到达检查点(局面, 环城, 1, 3000 + 22000);
  assert.ok(正常);
  assert.equal(正常.类型, '检查点');
  assert.equal(局面.检查点, 2);
});

test('竞速_时钟异常与位置非法被拒', () => {
  const { 局面 } = 开跑(环城);
  const 时钟 = 推进竞速(局面, 环城, 3000, { x: 环城.起点.x, z: 环城.起点.z });
  assert.ok(时钟);
  assert.equal(时钟.类型, '拒绝');
  assert.equal(时钟.原因, '时钟异常');
  const 非法 = 推进竞速(局面, 环城, 4000, { x: Number.NaN, z: 0 });
  assert.ok(非法);
  assert.equal(非法.类型, '拒绝');
  assert.equal(非法.原因, '位置非法');
});

test('竞速_三圈完赛结算与金牌', () => {
  const 局面 = 跑圈局面(环城, 240000, 3);
  assert.equal(局面.状态, '已结束');
  assert.equal(局面.圈, 3);
  assert.deepEqual(局面.圈速列表, [240000, 240000, 240000]);
  assert.equal(局面.最佳圈毫秒, 240000);
  const 结算 = 竞速结算(局面, 环城, 竞速参数.倒计时毫秒 + 720000);
  assert.equal(结算.完赛, true);
  assert.equal(结算.完成圈数, 3);
  assert.equal(结算.最佳圈毫秒, 240000);
  assert.equal(结算.总毫秒, 720000);
  assert.equal(结算.成绩档, '金牌');
  assert.equal(竞速成绩档(局面, 环城), '金牌');
});

test('竞速_成绩档按最佳圈速分级', () => {
  const 银 = 跑圈局面(环城, 250000, 3);
  const 铜 = 跑圈局面(环城, 280000, 3);
  assert.equal(竞速结算(银, 环城, 3000 + 750000).成绩档, '银牌');
  assert.equal(竞速结算(铜, 环城, 3000 + 840000).成绩档, '铜牌');
  assert.equal(竞速成绩档(银, 环城), '银牌');
  assert.equal(竞速成绩档(铜, 环城), '铜牌');
});

test('竞速_超时失败', () => {
  const { 局面 } = 开跑(环城);
  const 超时 = 推进竞速(局面, 环城, 竞速参数.会话毫秒 + 1, { x: 环城.起点.x, z: 环城.起点.z });
  assert.ok(超时);
  assert.equal(超时.类型, '超时');
  assert.equal(局面.状态, '已结束');
  assert.equal(局面.失败原因, '超时');
  const 结算 = 竞速结算(局面, 环城, 竞速参数.会话毫秒 + 1);
  assert.equal(结算.完赛, false);
  assert.equal(结算.成绩档, '未完成');
  assert.equal(结算.失败原因, '超时');
});

test('竞速_中止无成绩', () => {
  const { 局面 } = 开跑(环城);
  const 结算 = 中止竞速(局面, 环城, 4000);
  assert.equal(局面.状态, '已结束');
  assert.equal(结算.完赛, false);
  assert.equal(结算.失败原因, '中止');
  assert.equal(结算.成绩档, '未完成');
});

test('竞速_可开始竞速要求步行或驾驶竞速车且在二十米内', () => {
  assert.equal(可开始竞速(环城, { x: 环城.起点.x, z: 环城.起点.z }, '步行').ok, true);
  assert.equal(可开始竞速(环城, { x: 环城.起点.x, z: 环城.起点.z }, '驾驶竞速车').ok, true);
  const 其他车 = 可开始竞速(环城, { x: 环城.起点.x, z: 环城.起点.z }, '驾驶其他车');
  assert.equal(其他车.ok, false);
  assert.equal(其他车.原因, '未驾驶竞速车');
  const 太远 = 可开始竞速(环城, { x: 环城.起点.x + 21, z: 环城.起点.z }, '步行');
  assert.equal(太远.ok, false);
  assert.equal(太远.原因, '太远');
});

test('竞速_幽灵车不判碰撞且偏移确定', () => {
  const 局面 = 建竞速局面(环城, 0, () => 0.37);
  assert.equal(加入幽灵(局面, '乙', { x: 100, z: 477 }), true);
  assert.equal(加入幽灵(局面, '乙', { x: 100, z: 477 }), false);
  const 偏移 = 局面.幽灵[0].偏移;
  assert.ok(Math.abs(偏移) <= 竞速参数.幽灵偏移);
  const 快照 = 竞速快照(局面, 环城, 0);
  assert.equal(快照.幽灵.length, 1);
  assert.equal(快照.幽灵[0].x, 100 + 偏移);
  assert.equal(更新幽灵(局面, '乙', { x: 200, z: 477 }), true);
  assert.equal(竞速快照(局面, 环城, 0).幽灵[0].x, 200 + 偏移);
  const 另一局 = 建竞速局面(环城, 0, () => 0.37);
  加入幽灵(另一局, '乙', { x: 100, z: 477 });
  assert.equal(另一局.幽灵[0].偏移, 偏移);
  const 开始 = 推进竞速(局面, 环城, 0, { x: 环城.起点.x, z: 环城.起点.z });
  assert.ok(开始);
  assert.equal(局面.检查点, 1);
});

test('竞速_回放重算一致且篡改被拒', () => {
  const 输入: 竞速回放输入[] = [
    { 现在: 0, x: 环城.起点.x, z: 环城.起点.z },
    { 现在: 竞速参数.倒计时毫秒, x: 环城.起点.x, z: 环城.起点.z },
    ...圈输入(环城, 竞速参数.倒计时毫秒, 240000)
  ];
  const 回放 = 回放竞速(环城, 输入, 12345);
  assert.ok(回放);
  assert.equal(回放.结算.完成圈数, 1);
  assert.equal(校验竞速回放(环城, 输入, 回放.校验和, 12345), true);
  const 篡改 = 输入.map((项, 序) => (序 === 3 ? { ...项, x: 项.x + 1 } : 项));
  assert.equal(校验竞速回放(环城, 篡改, 回放.校验和, 12345), false);
});

test('竞速_存档往返保留局面', () => {
  const { 局面 } = 开跑(环城);
  for (const 项 of 圈输入(环城, 局面.圈开始毫秒, 240000)) {
    const 事件 = 推进竞速(局面, 环城, 项.现在, { x: 项.x, z: 项.z });
    assert.ok(事件);
  }
  const 存档 = 竞速存档(局面);
  const 读回 = 读竞速存档(存档, 环城);
  assert.ok(读回);
  assert.deepEqual(读回, 局面);
  assert.equal(读竞速存档({ ...存档, 版本: 2 }, 环城), null);
  assert.equal(读竞速存档(存档, 西岸), null);
  assert.equal(读竞速存档({ ...存档, 局面: { ...存档.局面, 检查点: 99 } }, 环城), null);
});

test('竞速_同输入两次推进一致', () => {
  const 甲 = 跑圈局面(环城, 240000, 1, () => 0.37);
  const 乙 = 跑圈局面(环城, 240000, 1, () => 0.37);
  assert.deepEqual(甲, 乙);
  assert.equal(甲.校验和, 乙.校验和);
  assert.equal(甲.圈, 1);
});

test('竞速_快照给出圈检查点与倒计时', () => {
  const 局面 = 建竞速局面(环城, 0);
  const 快照 = 竞速快照(局面, 环城, 1000);
  assert.equal(快照.圈, 1);
  assert.equal(快照.总圈, 3);
  assert.equal(快照.完成圈数, 0);
  assert.equal(快照.检查点, 1);
  assert.equal(快照.检查点总数, 8);
  assert.equal(快照.倒计时毫秒, 2000);
  assert.equal(快照.状态, '倒计时');
  assert.equal(快照.成绩档, null);
  const { 局面: 开赛后 } = 开跑(环城);
  const 进行 = 竞速快照(开赛后, 环城, 4000);
  assert.equal(进行.状态, '进行中');
  assert.equal(进行.倒计时毫秒, 0);
  assert.equal(进行.当前圈毫秒, 1000);
});

test('竞速_重复过点不重复计数', () => {
  const { 局面 } = 开跑(环城);
  const 第一次 = 到达检查点(局面, 环城, 1, 25000);
  assert.ok(第一次);
  assert.equal(局面.检查点, 2);
  const 重复 = 到达检查点(局面, 环城, 1, 26000);
  assert.equal(重复, null);
  assert.equal(局面.检查点, 2);
  assert.equal(局面.圈, 0);
});
