import { test } from 'node:test';
import assert from 'node:assert/strict';
import { 任务领域, 任务定义表, type 任务定义 } from '../../shared/domain/任务领域.js';

function 定义(覆盖: Partial<任务定义> = {}): 任务定义 {
  return {
    id: '测试任务',
    titleKey: '任务.测试',
    descriptionKey: '任务.测试.描述',
    steps: ['第一步', '第二步'],
    objectives: [{ type: 'interact', targetId: '测试目标' }, { type: 'reach', x: 1, z: 2, radius: 3 }],
    reward: 100,
    minimumLevel: 1,
    类型: '主线',
    章节: 0,
    前置: [],
    ...覆盖,
  };
}

test('任务定义_零步骤_拒绝创建', () => {
  assert.throws(() => new 任务领域({ 测试任务: 定义({ steps: [] }) }));
});

test('任务定义_目标与步骤数量不一致_拒绝创建', () => {
  assert.throws(() => new 任务领域({ 测试任务: 定义({ objectives: [{ type: 'reach', x: 0, z: 0 }] }) }));
});

test('任务定义_包含空目标_拒绝创建', () => {
  assert.throws(() => new 任务领域({ 测试任务: 定义({ objectives: [{ type: 'reach', x: 0, z: 0 }, undefined as never] }) }));
});

test('任务定义_内置赌场开业目标_真实类型可执行', () => {
  const casino = 任务定义表['casino-opening'];
  assert.equal(casino.steps.length, casino.objectives.length);
  assert.ok(casino.objectives.every(目标 => 目标 !== undefined));
  assert.equal(casino.objectives[1]?.type, 'interact');
  assert.equal(casino.objectives[1]?.targetId, 'casino-table');
});

test('任务列表_完成过任务后开始其他任务_历史完成状态保留', () => {
  const missions = new 任务领域();
  assert.ok(missions.接取('a', 'welcome-vice-city'));
  assert.equal(missions.推进('a').completed, false);
  assert.equal(missions.推进('a').completed, true);
  assert.ok(missions.接取('a', 'ocean-drive-run'));
  const history = missions.列表('a').find(item => item.id === 'welcome-vice-city');
  assert.equal(history?.status, 'completed');
  assert.equal(history?.step, 2);
});

test('任务列表_队员完成共享任务_其他成员显示已完成', () => {
  const missions = new 任务领域();
  assert.ok(missions.接取('a', 'welcome-vice-city', 'party-1'));
  assert.ok(missions.接取('b', 'welcome-vice-city', 'party-1'));
  assert.equal(missions.推进('a').completed, false);
  assert.equal(missions.推进('b').completed, true);
  assert.equal(missions.列表('a').find(item => item.id === 'welcome-vice-city')?.status, 'completed');
  assert.equal(missions.列表('b').find(item => item.id === 'welcome-vice-city')?.status, 'completed');
  assert.ok(missions.接取('a', 'ocean-drive-run'));
  assert.equal(missions.列表('a').find(item => item.id === 'welcome-vice-city')?.status, 'completed');
});

test('任务恢复_已保存第一步_精确恢复第一步', () => {
  const missions = new 任务领域();
  const instance = missions.接取('a', 'welcome-vice-city');
  assert.ok(instance);
  const restored = new 任务领域();
  assert.equal(restored.恢复进度('a', instance.id, 1, 'active'), true);
  assert.equal(restored.当前('a')?.step, 1);
  assert.equal(restored.推进('a').completed, true);
});

test('任务恢复_完成步骤_保持完成状态', () => {
  const missions = new 任务领域();
  const instance = missions.接取('a', 'welcome-vice-city');
  assert.ok(instance);
  const restored = new 任务领域();
  assert.equal(restored.恢复进度('a', instance.id, 2, 'completed'), true);
  assert.equal(restored.当前('a')?.status, 'completed');
  assert.equal(restored.当前('a')?.step, 2);
});

test('任务放弃_组队共享实例_所有参与者状态一致', () => {
  const missions = new 任务领域();
  const first = missions.接取('a', 'welcome-vice-city', 'party-1');
  assert.ok(first);
  const second = missions.接取('b', 'welcome-vice-city', 'party-1');
  assert.ok(second);
  assert.equal(missions.放弃('b'), true);
  assert.equal(missions.当前('a')?.id, first.id);
  assert.equal(missions.当前('b')?.id, first.id);
  assert.equal(missions.快照('a')?.status, 'aborted');
  assert.equal(missions.快照('b')?.status, 'aborted');
});

test('任务放弃_共享实例被放弃后_队友不能继续推进', () => {
  const missions = new 任务领域();
  assert.ok(missions.接取('a', 'welcome-vice-city', 'party-1'));
  assert.ok(missions.接取('b', 'welcome-vice-city', 'party-1'));
  assert.equal(missions.放弃('a'), true);
  assert.deepEqual(missions.推进('b'), { completed: false, reward: 0 });
  assert.equal(missions.当前('a')?.status, 'aborted');
  assert.equal(missions.当前('b')?.status, 'aborted');
});
