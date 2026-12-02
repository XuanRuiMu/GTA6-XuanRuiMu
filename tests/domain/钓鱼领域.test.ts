import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  鱼种表, 场地水域, 时段, 可选鱼种, 抽鱼种, 抽体重, 建钓鱼会话, 钓鱼脉冲, 钓鱼推进, 钓鱼结算, 钓鱼快照,
  咬钩窗口毫秒, 咬钩等待下限毫秒, 咬钩等待上限毫秒, 脉冲最小间隔毫秒, 钓鱼时限毫秒, 初始距离, 断线张力, 松线脱钩毫秒
} from '../../shared/domain/钓鱼领域.js';

const 固定 = (值: number) => () => 值;

function 造会话(抽样 = 固定(0)) {
  return 建钓鱼会话('p1', '钓鱼-海滨栈桥', 1_000_000, 抽样);
}

function 拉进收线(会话: ReturnType<typeof 造会话>, 现在: number): number {
  钓鱼脉冲(会话, 0.5, 现在, 固定(0.5));
  钓鱼推进(会话, 会话.咬钩毫秒);
  assert.equal(会话.阶段, '咬钩窗口');
  const 拉 = 钓鱼脉冲(会话, 0.75, 会话.咬钩毫秒 + 400, 固定(0.5));
  assert.ok(拉.ok);
  assert.equal(会话.阶段, '收线');
  return 会话.咬钩毫秒 + 400;
}

test('钓鱼领域_鱼种表字段合法且只有一种有一手来源', () => {
  const 编号 = new Set<string>();
  for (const 种 of 鱼种表) {
    assert.ok(种.id.length > 0);
    assert.ok(!编号.has(种.id), `重复鱼种 ${种.id}`);
    编号.add(种.id);
    assert.ok(种.名称key.startsWith('鱼.'), `${种.id} 名称走 locale`);
    assert.ok(种.水域.length > 0 && 种.时段.length > 0);
    assert.ok(种.体重下限克 > 0 && 种.体重上限克 > 种.体重下限克);
    assert.ok(种.拉力 > 0 && 种.拉力 < 1);
    assert.ok(种.权重 > 0);
    assert.ok(种.来源.length > 0);
  }
  assert.equal(鱼种表.length, 7);
  assert.deepEqual(鱼种表.filter(种 => 种.来源.startsWith('一手来源')).map(种 => 种.id), ['Stoplight Parrotfish']);
});

test('钓鱼领域_水域与时段按场地和钟点切换', () => {
  assert.equal(场地水域('钓鱼-海滨栈桥'), '近海');
  assert.equal(场地水域('钓鱼-北岸'), '北岸');
  const 六点 = new Date(2026, 0, 1, 6, 0, 0).getTime();
  const 十七点 = new Date(2026, 0, 1, 17, 0, 0).getTime();
  const 二十点 = new Date(2026, 0, 1, 20, 0, 0).getTime();
  const 五点 = new Date(2026, 0, 1, 5, 59, 0).getTime();
  assert.equal(时段(六点), '白天');
  assert.equal(时段(十七点), '黄昏');
  assert.equal(时段(二十点), '夜间');
  assert.equal(时段(五点), '夜间');
  assert.deepEqual(可选鱼种('近海', '夜间').map(种 => 种.id).sort(), ['夜行鳗', '许愿鱼', '银鲹'].sort());
  assert.deepEqual(可选鱼种('北岸', '白天').map(种 => 种.id).sort(), ['Stoplight Parrotfish', '许愿鱼', '银鲹'].sort());
});

test('钓鱼领域_抽鱼种只出候选且覆盖权重两端', () => {
  const 候选 = 可选鱼种('近海', '白天');
  for (let 抽样 = 0; 抽样 < 1; 抽样 += 0.05) {
    const 种 = 抽鱼种('近海', '白天', 抽样);
    assert.ok(种);
    assert.ok(候选.includes(种));
  }
  assert.equal(抽鱼种('近海', '白天', 0)?.id, 'Stoplight Parrotfish');
  assert.equal(抽鱼种('近海', '白天', 0.999999)?.id, '许愿鱼');
  assert.ok(抽鱼种('北岸', '夜间', 0.5));
});

test('钓鱼领域_体重落在鱼种区间内且小抽样偏轻', () => {
  const 旗鱼 = 鱼种表.find(种 => 种.id === '旗鱼')!;
  for (let 抽样 = 0; 抽样 < 1; 抽样 += 0.1) {
    const 克 = 抽体重(旗鱼, 抽样);
    assert.ok(克 >= 旗鱼.体重下限克 && 克 <= 旗鱼.体重上限克, `${抽样} 出界`);
  }
  assert.equal(抽体重(旗鱼, 0), 旗鱼.体重下限克);
  assert.ok(抽体重(旗鱼, 0.5) < (旗鱼.体重下限克 + 旗鱼.体重上限克) / 2);
});

test('钓鱼领域_抛竿进入等咬钩且等待落在一到四秒', () => {
  const 会话 = 造会话();
  assert.equal(会话.阶段, '待抛竿');
  assert.equal(会话.鱼种?.id, 'Stoplight Parrotfish');
  assert.ok(会话.咬钩毫秒 - 1_000_000 >= 咬钩等待下限毫秒);
  assert.ok(会话.咬钩毫秒 - 1_000_000 < 咬钩等待上限毫秒);
  const 结果 = 钓鱼脉冲(会话, 0.5, 1_000_100, 固定(0.5));
  assert.ok(结果.ok);
  assert.equal(会话.阶段, '等咬钩');
});

test('钓鱼领域_咬钩窗口里不拉竿就脱钩', () => {
  const 会话 = 造会话();
  钓鱼脉冲(会话, 0.5, 1_000_100, 固定(0.5));
  钓鱼推进(会话, 1_000_000 + 咬钩等待下限毫秒);
  assert.equal(会话.阶段, '咬钩窗口');
  钓鱼推进(会话, 1_000_000 + 咬钩等待下限毫秒 + 咬钩窗口毫秒 + 1);
  assert.equal(会话.阶段, '结束');
  assert.equal(会话.结果, '脱钩');
  const 结算 = 钓鱼结算(会话, 1_000_000 + 咬钩等待下限毫秒 + 咬钩窗口毫秒 + 2);
  assert.equal(结算.结果, '脱钩');
  assert.equal(结算.鱼种, null);
  assert.equal(结算.体重克, 0);
});

test('钓鱼领域_窗口里拉竿进收线并按体重记录鱼获', () => {
  const 会话 = 造会话();
  const 起点 = 拉进收线(会话, 1_000_000);
  assert.equal(会话.阶段, '收线');
  assert.equal(会话.体重克 > 0, true);
  assert.equal(会话.距离, 初始距离);
  assert.equal(会话.上次推进, 起点);
  const 拉 = 钓鱼脉冲(会话, 0.75, 起点 + 500, 固定(0.5));
  assert.ok(拉.ok);
  assert.equal(会话.距离 < 初始距离, true);
});

test('钓鱼领域_脉冲太密被判节奏太快', () => {
  const 会话 = 造会话();
  钓鱼脉冲(会话, 0.5, 1_000_000, 固定(0.5));
  const 快 = 钓鱼脉冲(会话, 0.5, 1_000_000 + 脉冲最小间隔毫秒 - 1, 固定(0.5));
  assert.equal(快.ok, false);
  assert.equal(快.ok === false && 快.原因, '节奏太快');
  const 正常 = 钓鱼脉冲(会话, 0.5, 1_000_000 + 脉冲最小间隔毫秒, 固定(0.5));
  assert.ok(正常.ok);
});

test('钓鱼领域_参数非法一律拒绝', () => {
  const 会话 = 造会话();
  for (const 力度 of [Number.NaN, -0.1, 1.1, Infinity]) {
    const 结果 = 钓鱼脉冲(会话, 力度, 1_000_000, 固定(0.5));
    assert.equal(结果.ok, false);
    assert.equal(结果.ok === false && 结果.原因, '参数非法');
  }
});

test('钓鱼领域_收线节奏稳能钓上来_连续猛拉会断线', () => {
  const 稳 = 造会话();
  let 现在 = 拉进收线(稳, 1_000_000);
  for (let 次 = 0; 次 < 60 && 稳.阶段 === '收线'; 次++) {
    现在 += 900;
    钓鱼推进(稳, 现在);
    if (稳.阶段 !== '收线') break;
    钓鱼脉冲(稳, 0.6, 现在, 固定(0.5));
  }
  assert.equal(稳.阶段, '结束');
  assert.equal(稳.结果, '钓获');
  const 结算 = 钓鱼结算(稳, 现在);
  assert.equal(结算.鱼种?.id, 'Stoplight Parrotfish');
  assert.ok(结算.体重克 > 0);
  assert.ok(结算.用时毫秒 > 0);

  const 猛 = 造会话();
  let 猛时 = 拉进收线(猛, 1_000_000);
  for (let 次 = 0; 次 < 20 && 猛.阶段 === '收线'; 次++) {
    猛时 += 400;
    钓鱼脉冲(猛, 1, 猛时, 固定(0.5));
  }
  assert.equal(猛.阶段, '结束');
  assert.equal(猛.结果, '断线');
  assert.ok(猛.张力 >= 断线张力);
  assert.equal(钓鱼结算(猛, 猛时).鱼种, null);
});

test('钓鱼领域_松线超过两秒鱼脱钩', () => {
  const 会话 = 造会话();
  const 起点 = 拉进收线(会话, 1_000_000);
  钓鱼推进(会话, 起点 + 松线脱钩毫秒 + 10);
  assert.equal(会话.阶段, '结束');
  assert.equal(会话.结果, '脱钩');
  assert.equal(钓鱼结算(会话, 起点 + 松线脱钩毫秒 + 10).体重克, 0);
});

test('钓鱼领域_超过五分钟时限拒绝动作', () => {
  const 会话 = 造会话();
  const 结果 = 钓鱼脉冲(会话, 0.5, 1_000_000 + 钓鱼时限毫秒 + 1, 固定(0.5));
  assert.equal(结果.ok, false);
  assert.equal(结果.ok === false && 结果.原因, '已超时');
});

test('钓鱼领域_快照带类型阶段与剩余时限', () => {
  const 会话 = 造会话();
  const 快照 = 钓鱼快照(会话, 1_000_000 + 60_000);
  assert.equal(快照.类型, '钓鱼');
  assert.equal(快照.玩法id, '钓鱼');
  assert.equal(快照.阶段, '待抛竿');
  assert.equal(快照.剩余毫秒, 钓鱼时限毫秒 - 60_000);
  assert.equal(快照.鱼种, null);
  assert.equal(快照.结果, null);
});
