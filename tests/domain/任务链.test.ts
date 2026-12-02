import { test } from 'node:test';
import assert from 'node:assert/strict';
import { 任务领域, 任务定义表 } from '../../shared/domain/任务领域.js';

test('任务链_抢劫任务需要前置完成才能接取', () => {
  const 任务 = new 任务领域();
  assert.equal(任务.接取('p1', 'heist-shop'), null);
  assert.ok(任务.接取('p1', 'welcome-vice-city'));
  任务.推进('p1');
  任务.推进('p1');
  assert.equal(任务.状态查询('p1', 'welcome-vice-city'), 'completed');
  assert.ok(任务.接取('p1', 'heist-shop'));
  assert.equal(任务.接取('p1', 'heist-pawn'), null);
});

test('任务链_五段抢劫任务定义完整且前置串成一条链', () => {
  const 链 = ['heist-shop', 'heist-pawn', 'heist-jewel', 'heist-bank', 'heist-vault'];
  for (let index = 0; index < 链.length; index++) {
    const 定义 = 任务定义表[链[index]];
    assert.ok(定义);
    assert.equal(定义.类型, '抢劫');
    assert.equal(定义.章节, index + 1);
    assert.equal(定义.steps.length, 定义.objectives.length);
    if (index === 0) assert.deepEqual(定义.前置, ['welcome-vice-city']);
    else assert.deepEqual(定义.前置, [链[index - 1]]);
    assert.ok(定义.objectives.every(目标 => 目标 !== undefined));
  }
});

test('任务链_抢劫目标与通缉清零目标可被识别', () => {
  const 定义 = 任务定义表['heist-bank'];
  const 抢劫目标 = 定义.objectives.filter(目标 => 目标.type === '抢劫');
  assert.equal(抢劫目标.length, 3);
  assert.ok(抢劫目标.every(目标 => 目标.type === '抢劫' && 目标.shopId === 'xiaoyinhang'));
  const 通缉清零 = 定义.objectives.filter(目标 => 目标.type === '通缉清零');
  assert.equal(通缉清零.length, 1);
});

test('任务链_前置不满足时列表标记前置未满足', () => {
  const 任务 = new 任务领域();
  const 列表 = 任务.列表('p1');
  const 抢劫项 = 列表.find(item => item.id === 'heist-shop');
  assert.ok(抢劫项);
  assert.equal(抢劫项.前置满足, false);
  assert.ok(任务.接取('p1', 'welcome-vice-city'));
  任务.推进('p1');
  任务.推进('p1');
  const 更新后 = 任务.列表('p1').find(item => item.id === 'heist-shop');
  assert.equal(更新后?.前置满足, true);
});

test('任务链_任务列表带类型章节与实际步骤数', () => {
  const 任务 = new 任务领域();
  const 项 = 任务.列表('p1').find(item => item.id === 'heist-vault');
  assert.ok(项);
  assert.equal(项.类型, '抢劫');
  assert.equal(项.章节, 5);
  assert.equal((项.steps as string[]).length, 5);
  assert.equal(项.reward, 80000);
});
