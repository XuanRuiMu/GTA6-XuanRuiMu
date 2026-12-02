import { test } from 'node:test';
import assert from 'node:assert/strict';
import { 世界房间 } from '../../server/world/世界房间.js';
import { 初始玩家存档 } from '../../shared/domain/玩家状态.js';
import { 玩法定义表 } from '../../shared/domain/玩法领域.js';

const 台球赌场 = 玩法定义表.台球.场地.find(场地 => 场地.价格 > 0)!;
const 靶场 = 玩法定义表.射击靶.场地[0];

function 新建房间() {
  let 现在 = 2000000;
  const 房间 = new 世界房间('玩法测试房', () => 现在, () => 0.5);
  return { 房间, 推进时间(毫秒: number) { 现在 += 毫秒; } };
}

test('玩法会话_台球对赌扣场地费_胜利给现金与专注', () => {
  const { 房间, 推进时间 } = 新建房间();
  const 玩家 = 房间.加入('p1', '甲', { ...初始玩家存档(), cash: 500 });
  房间.玩家.get('p1')!.position = { x: 台球赌场.x, y: 0, z: 台球赌场.z };
  assert.equal(房间.动作('p1', 'play:start', `台球|${台球赌场.id}`), true);
  assert.equal(玩家.cash, 480);
  for (let 索引 = 0; 索引 < 3; 索引++) {
    推进时间(300);
    assert.equal(房间.动作('p1', 'play:act', 0.5), true);
  }
  assert.equal(房间.动作('p1', 'play:finish'), true);
  assert.ok(玩家.cash >= 480 + 20);
  assert.ok(玩家.专注值 > 0);
  assert.equal(玩家.玩法场次['台球'], 1);
  assert.equal(玩家.玩法最高分['台球'], 3);
  const 事件 = 房间.取出事件();
  assert.ok(事件.some(条目 => 条目.type === 'play:started'));
  assert.ok(事件.some(条目 => 条目.type === 'play:finished'));
});

test('玩法会话_现金不足无法开始对赌', () => {
  const { 房间 } = 新建房间();
  const 玩家 = 房间.加入('p1', '甲', { ...初始玩家存档(), cash: 10 });
  房间.玩家.get('p1')!.position = { x: 台球赌场.x, y: 0, z: 台球赌场.z };
  assert.equal(房间.动作('p1', 'play:start', `台球|${台球赌场.id}`), false);
  assert.equal(玩家.cash, 10);
  assert.equal(房间.快照('p1').self?.玩法, null);
});

test('玩法会话_未到场或参数非法被拒绝', () => {
  const { 房间 } = 新建房间();
  房间.加入('p1', '甲', null);
  房间.玩家.get('p1')!.position = { x: 0, y: 0, z: 0 };
  assert.equal(房间.动作('p1', 'play:start', `台球|${台球赌场.id}`), false);
  assert.equal(房间.动作('p1', 'play:act', 0.5), false);
  assert.equal(房间.动作('p1', 'play:finish'), false);
  assert.equal(房间.动作('p1', 'play:start', '台球'), false);
});

test('玩法会话_射击靶金牌与场次统计进快照', () => {
  const { 房间, 推进时间 } = 新建房间();
  const 玩家 = 房间.加入('p1', '甲', null);
  房间.玩家.get('p1')!.position = { x: 靶场.x, y: 0, z: 靶场.z };
  assert.equal(房间.动作('p1', 'play:start', `射击靶|${靶场.id}`), true);
  for (let 索引 = 0; 索引 < 6; 索引++) {
    推进时间(300);
    assert.equal(房间.动作('p1', 'play:act', 0.5), true);
  }
  assert.equal(房间.动作('p1', 'play:finish'), true);
  assert.equal(玩家.玩法金牌['射击靶'], 1);
  const 完成度 = 房间.快照('p1').room?.完成度 as Record<string, number> | undefined;
  assert.ok(完成度);
  assert.ok(完成度!.挑战 > 0);
  assert.ok(完成度!.金牌 > 0);
  推进时间(60 * 1000);
  assert.equal(房间.动作('p1', 'play:start', `射击靶|${靶场.id}`), false);
});

test('玩法会话_离开房间清理会话与冷却', () => {
  const { 房间 } = 新建房间();
  房间.加入('p1', '甲', null);
  房间.玩家.get('p1')!.position = { x: 靶场.x, y: 0, z: 靶场.z };
  assert.equal(房间.动作('p1', 'play:start', `射击靶|${靶场.id}`), true);
  房间.加入('p2', '乙', null);
  房间.离开('p1');
  assert.equal(房间.快照('p2').self?.玩法, null);
});

test('玩法会话_放弃后可再次开始并进入一分钟冷却', () => {
  const { 房间, 推进时间 } = 新建房间();
  房间.加入('p1', '甲', null);
  房间.玩家.get('p1')!.position = { x: 靶场.x, y: 0, z: 靶场.z };
  assert.equal(房间.动作('p1', 'play:start', `射击靶|${靶场.id}`), true);
  assert.equal(房间.动作('p1', 'play:abort'), true);
  assert.equal(房间.动作('p1', 'play:start', `射击靶|${靶场.id}`), false);
  推进时间(61 * 1000);
  assert.equal(房间.动作('p1', 'play:start', `射击靶|${靶场.id}`), true);
});

test('玩法会话_重连后冷却与收藏状态不残留', () => {
  const { 房间 } = 新建房间();
  房间.加入('p1', '甲', null);
  房间.玩家.get('p1')!.position = { x: 靶场.x, y: 0, z: 靶场.z };
  assert.equal(房间.动作('p1', 'play:start', `射击靶|${靶场.id}`), true);
  assert.equal(房间.动作('p1', 'play:finish'), true);
  const 存档 = 房间.存档('p1');
  房间.离开('p1');
  const 下次 = new 世界房间('二次房');
  下次.加入('p1', '甲', 存档);
  下次.玩家.get('p1')!.position = { x: 靶场.x, y: 0, z: 靶场.z };
  assert.equal(下次.动作('p1', 'play:start', `射击靶|${靶场.id}`), true);
});
