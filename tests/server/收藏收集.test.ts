import { test } from 'node:test';
import assert from 'node:assert/strict';
import { 世界房间 } from '../../server/world/世界房间.js';
import { 收藏注册表 } from '../../shared/domain/收藏领域.js';
import { 初始载具点位 } from '../../shared/domain/世界锚点派生.js';

function 新建房间() {
  let 现在 = 3000000;
  const 房间 = new 世界房间('收藏测试房', () => 现在, () => 0.5);
  return { 房间, 推进时间(毫秒: number) { 现在 += 毫秒; } };
}

test('收藏_收集结算专注与现金并同步存档', () => {
  const { 房间 } = 新建房间();
  const 条目 = 收藏注册表[0];
  const 玩家 = 房间.加入('p1', '甲', null);
  房间.玩家.get('p1')!.position = { x: 条目.x, y: 0, z: 条目.z };
  assert.equal(房间.动作('p1', 'collect:take', 条目.id), true);
  assert.ok(玩家.收藏条目.includes(条目.id));
  assert.ok(玩家.专注值 > 0);
  const 事件 = 房间.取出事件();
  assert.ok(事件.some(条目 => 条目.type === 'collection:found'));
  const 存档 = 房间.存档('p1');
  assert.ok(存档?.收藏条目?.includes(条目.id));
});

test('收藏_距离过远与重复收集被拒', () => {
  const { 房间 } = 新建房间();
  const 条目 = 收藏注册表[0];
  房间.加入('p1', '甲', null);
  房间.玩家.get('p1')!.position = { x: 条目.x + 200, y: 0, z: 条目.z };
  assert.equal(房间.动作('p1', 'collect:take', 条目.id), false);
  房间.玩家.get('p1')!.position = { x: 条目.x, y: 0, z: 条目.z };
  assert.equal(房间.动作('p1', 'collect:take', 条目.id), true);
  assert.equal(房间.动作('p1', 'collect:take', 条目.id), false);
  assert.equal(房间.动作('p1', 'collect:take', '伪造条目'), false);
});

test('收藏_重连恢复收集状态', () => {
  const { 房间 } = 新建房间();
  const 条目 = 收藏注册表[0];
  房间.加入('p1', '甲', null);
  房间.玩家.get('p1')!.position = { x: 条目.x, y: 0, z: 条目.z };
  assert.equal(房间.动作('p1', 'collect:take', 条目.id), true);
  const 存档 = 房间.存档('p1');
  房间.离开('p1');
  const 恢复 = new 世界房间('恢复房').加入('p1', '甲', 存档);
  assert.deepEqual(恢复.收藏条目, [条目.id]);
});

test('收藏_动物互动把focusReward结算进专注值', () => {
  const { 房间 } = 新建房间();
  const 玩家 = 房间.加入('p1', '甲', null);
  房间.玩家.get('p1')!.position = { x: 初始载具点位['cat-1'].x, y: 0, z: 初始载具点位['cat-1'].z };
  assert.equal(房间.动作('p1', 'animal:interact', 'cat-1', 1), true);
  assert.ok(玩家.专注值 > 0);
  assert.equal(房间.动作('p1', 'animal:interact', 'cat-1', 1), false);
});

test('收藏_旧 event:trigger 直接发钱入口已下线', () => {
  const { 房间 } = 新建房间();
  const 玩家 = 房间.加入('p1', '甲', null);
  const 专注前 = 玩家.专注值;
  const 现金前 = 玩家.cash;
  assert.equal(房间.动作('p1', 'event:trigger'), false);
  assert.equal(玩家.专注值, 专注前);
  assert.equal(玩家.cash, 现金前);
  assert.equal(房间.取出事件().some(条目 => 条目.type === 'random:event'), false);
});
