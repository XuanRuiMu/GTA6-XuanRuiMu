import { test } from 'node:test';
import assert from 'node:assert/strict';
import { 世界房间 } from '../../server/world/世界房间.js';
import { 解析客户端消息 } from '../../shared/protocol/消息协议.js';
import { 初始玩家存档, 最大现金, 最大筹码, type 玩家存档 } from '../../shared/domain/玩家状态.js';
import { 初始载具点位 } from '../../shared/domain/世界锚点派生.js';

test('房间_动作白名单_控制金钱任务与动物', () => {
  const room = new 世界房间();
  const player = room.加入('a', '甲', null);
  room.玩家.get('a')!.position = { x: 4, y: 0, z: 480 };
  player.position = { x: -1851, y: 0, z: -2980 };
  assert.equal(room.动作('a', 'shop:buy', 'food'), true);
  assert.equal(player.cash, 475);
  assert.equal(room.动作('a', 'shop:buy', 'pistol'), false);
  room.动作('a', 'mission:accept', 'welcome-vice-city');
  assert.equal(player.missionProgress['welcome-vice-city'], 1);
  assert.equal(room.动作('a', 'casino:buy', 100), false);
  room.动作('a', 'casino:cashout', 0);
  room.动作('a', 'shop:buy', 'food');
  assert.equal(player.cash, 450);
  assert.equal(room.动作('a', 'animal:interact', 'cat-1'), false);
  assert.equal(room.动作('a', 'room:invite', 'b'), false);
});

test('房间_重连保留位置与释放车辆锁', () => {
  const 模拟钟 = 1_700_000_000_000;
  const room = new 世界房间('leonida-1', () => 模拟钟);
  room.加入('a', '甲', null);
  room.加入('b', '乙', null);
  for (const player of room.玩家.values()) player.position = { x: 初始载具点位['car-1'].x, y: 0, z: 初始载具点位['car-1'].z };
  room.动作('a', 'enter', 'car-1');
  assert.equal(room.玩家.get('a')?.vehicleId, null, '上车编排期间不得提前提交 vehicleId');
  for (let 序 = 0; 序 < 24; 序 += 1) room.推进(0.05);
  assert.equal(room.玩家.get('a')?.vehicleId, 'car-1', '上车编排结束才坐进载具');
  room.提交输入('a', { sequence: 1, clientTime: 1, moveY: 0, moveX: 0, lookX: 0, lookY: 0, actions: [] });
  room.动作('a', 'move', 'forward');
  room.推进(0.1);
  const before = room.快照('a').self?.position;
  const events = room.取出事件();
  assert.equal(events.some(event => event.type === 'session:resume'), false);
  assert.equal(before?.z, 初始载具点位['car-1'].z + 0.6);
  assert.equal(room.动作('b', 'enter', 'car-1', 0), false, '驾驶座被占时第二人不能抢驾驶座');
  room.离开('a');
  assert.equal(room.动作('b', 'enter', 'car-1'), true, '司机离开后车辆锁释放，第二人可上车');
});

test('房间_任务完成按定义奖励一次_放弃后可重接', () => {
  const room = new 世界房间();
  const player = room.加入('a', '甲', null);
  room.玩家.get('a')!.position = { x: 4, y: 0, z: 480 };
  assert.equal(room.动作('a', 'mission:accept', 'welcome-vice-city'), true);
  assert.equal(room.动作('a', 'mission:complete'), false);
  assert.equal(player.missionProgress['welcome-vice-city'], 1);
  assert.equal(player.cash, 500);
  player.position = { x: -1858.3, y: 0, z: -2986.6 };
  assert.equal(room.动作('a', 'mission:complete'), true);
  assert.equal(player.missionProgress['welcome-vice-city'], 1);
  player.position = { x: -1853, y: 0, z: -2991 };
  assert.equal(room.动作('a', 'mission:complete'), true);
  assert.equal(room.动作('a', 'mission:complete'), false);
  assert.equal(player.missionProgress['welcome-vice-city'], 2);
  assert.equal(player.cash + player.bank, 1250);
  assert.ok(player.cash <= 最大现金, '奖励入账后现金不得越过上限');
  assert.equal(room.动作('a', 'mission:complete'), false);
  assert.equal(player.cash + player.bank, 1250);
  assert.equal(room.动作('a', 'mission:accept', 'welcome-vice-city'), false);

  const second = new 世界房间();
  const other = second.加入('b', '乙', null);
  assert.equal(second.动作('b', 'mission:accept', 'welcome-vice-city'), true);
  assert.equal(second.动作('b', 'mission:abort'), true);
  assert.equal(second.快照('b').legacyMissions?.some(item => item.id === 'welcome-vice-city'), false);
  assert.equal(second.动作('b', 'mission:accept', 'welcome-vice-city'), true);
  assert.equal(other.cash, 500);
});

test('房间_筹码购买兑换持久化_资产达到上限时拒绝', () => {
  const room = new 世界房间();
  const save = 初始玩家存档();
  save.cash = 1000;
  const player = room.加入('a', '甲', save);
  room.玩家.get('a')!.position = { x: 4, y: 0, z: 480 };
  assert.equal(room.动作('a', 'casino:buy', 600), true);
  assert.equal(player.cash, 400);
  assert.equal(room.存档('a')?.casinoChips, 600);
  assert.equal(room.动作('a', 'casino:cashout', 200), true);
  assert.equal(player.cash, 600);
  assert.equal(room.存档('a')?.casinoChips, 400);

  const maxed = new 世界房间();
  const rich = 初始玩家存档();
  rich.cash = 最大现金;
  rich.casinoChips = 最大筹码;
  const maxPlayer = maxed.加入('b', '乙', rich);
  assert.equal(maxed.动作('b', 'casino:buy', 1), false);
  assert.equal(maxed.动作('b', 'casino:cashout', 1), false);
  assert.equal(maxPlayer.cash, 最大现金);
  assert.equal(maxPlayer.casinoChips, 最大筹码);
});

test('房间_快照最小化_事件仅发送给相关玩家', () => {
  const room = new 世界房间();
  const player = room.加入('a', '甲', null);
  room.玩家.get('a')!.position = { x: 4, y: 0, z: 480 };
  room.加入('b', '乙', null);
  for (const player of room.玩家.values()) player.position = { x: 0, y: 0, z: 0 };
  room.玩家.get('a')!.position = { x: -1851, y: 0, z: -2980 };
  room.动作('a', 'shop:buy', 'food');
  const self = room.快照('a').self;
  assert.ok(self);
  for (const key of ['lastInputSequence', 'lastFireAt', 'reloadUntil']) assert.equal(Object.hasOwn(self, key), false);
  assert.equal(self.casinoChips, 0);
  assert.equal(self.focus, 0);
  const events = room.取出事件('b');
  assert.equal(events.some(event => event.type === 'economy:cashChanged'), false);
  assert.equal(player.cash, 475);
});

test('房间_邀请五分钟限频_超过上限拒绝', () => {
  const room = new 世界房间();
  room.加入('a', '甲', null);
  for (let index = 0; index < 20; index++) room.加入(`b${index}`, `乙${index}`, null);
  assert.equal(room.动作('a', 'invite', 'b0'), true);
  assert.equal(room.动作('a', 'invite', 'b1'), false);
  for (let tick = 0; tick < 100; tick++) room.推进(0.05);
  for (let index = 1; index < 20; index++) {
    for (let tick = 0; tick < 100; tick++) room.推进(0.05);
    assert.equal(room.动作('a', 'invite', `b${index}`), true);
  }
  assert.equal(room.动作('a', 'invite', 'b19'), false);
  assert.equal(room.快照('a').room?.invites instanceof Array, true);
});
test('玩家互动_近距离挥手组队_远距拒绝与事件分口', () => {
  const room = new 世界房间();
  const 甲 = room.加入('a', '甲', null);
  const 乙 = room.加入('b', '乙', null);
  甲.position = { x: 0, y: 0, z: 0 };
  乙.position = { x: 0, y: 0, z: 0 };
  room.动作('b', 'move', 'right');
  assert.equal(room.动作('a', 'player:interact', 'b', 'wave'), true);
  assert.equal(room.取出事件('a').some(event => event.type === 'player:wave'), true);
  assert.equal(room.取出事件('b').some(event => event.type === 'player:wave'), true);
  assert.equal(room.动作('a', 'player:interact', 'b', 'team:invite'), false);
  assert.equal(room.动作('b', 'player:interact', 'a', 'team:accept'), false);
  for (let i = 0; i < 4; i++) room.推进(0.25);
  assert.equal(room.动作('a', 'player:interact', 'b', 'team:invite'), true);
  assert.equal(room.动作('b', 'player:interact', 'a', 'team:accept'), true);
  assert.equal(room.动作('b', 'player:interact', 'a', 'team:accept'), false);
  甲.position.x = 12;
  乙.position.x = -12;
  assert.equal(room.动作('a', 'player:interact', 'b', 'wave'), false);
  const 消息 = 解析客户端消息(JSON.stringify({ type: 'player:interact', targetId: 'b', action: 'team:invite' }));
  assert.equal(消息?.type, 'player:interact');
  if (消息?.type === 'player:interact') assert.equal(消息.action, 'team:invite');
  assert.equal(解析客户端消息(JSON.stringify({ type: 'player:interact', targetId: 'b', action: 'hack' })), null);
});
test('组队任务_参与者各得一次奖励_离队与重复完成安全', () => {
  const room = new 世界房间();
  const 甲 = room.加入('a', '甲', null);
  const 乙 = room.加入('b', '乙', null);
  const 初始现金 = { 甲: 甲.cash, 乙: 乙.cash };
  甲.position = { x: -1900, y: 0, z: -2991 };
  乙.position = { x: -1900, y: 0, z: -2991 };
  assert.equal(room.动作('a', 'mission:accept', 'welcome-vice-city'), true);
  room.动作('a', 'player:interact', 'b', 'team:invite');
  for (let i = 0; i < 4; i++) room.推进(0.25);
  assert.equal(room.动作('b', 'player:interact', 'a', 'team:accept'), true);
  assert.equal(甲.missionProgress['welcome-vice-city'], 1);
  assert.equal(乙.missionProgress['welcome-vice-city'], 1);
  assert.equal(room.动作('b', 'mission:complete'), false);
  甲.position = { x: -1858.3, y: 0, z: -2986.6 };
  乙.position = { x: -1858.3, y: 0, z: -2986.6 };
  assert.equal(room.动作('b', 'mission:complete'), true);
  甲.position = { x: -1853, y: 0, z: -2991 };
  乙.position = { x: -1853, y: 0, z: -2991 };
  assert.equal(room.动作('b', 'mission:complete'), true);
  assert.equal(room.动作('b', 'mission:complete'), false);
  assert.equal(甲.cash + 甲.bank, 初始现金.甲 + 750);
  assert.equal(乙.cash + 乙.bank, 初始现金.乙 + 750);
  assert.equal(room.动作('a', 'mission:complete'), false);
  assert.equal(room.动作('b', 'mission:complete'), false);
  room.离开('b');
  assert.equal(room.动作('a', 'player:interact', 'b', 'wave'), false);
  assert.equal(room.任务目录快照().length, 103);
  assert.equal(room.快照('a').legacyMissions?.length, 8);
  assert.equal((room.快照('a').self?.cash ?? 0) + (room.快照('a').self?.bank ?? 0), 初始现金.甲 + 750);
});

test('组队任务_自动推进同步_离队不丢步骤', () => {
  const room = new 世界房间();
  const 甲 = room.加入('a', '甲', null);
  const 乙 = room.加入('b', '乙', null);
  甲.position = { x: -1900, y: 0, z: -2991 };
  乙.position = { x: -1900, y: 0, z: -2991 };
  assert.equal(room.动作('a', 'mission:accept', 'welcome-vice-city'), true);
  assert.equal(room.动作('a', 'player:interact', 'b', 'team:invite'), true);
  for (let index = 0; index < 4; index++) room.推进(0.25);
  assert.equal(room.动作('b', 'player:interact', 'a', 'team:accept'), true);
  room.推进(0.25);
  assert.equal(甲.missionProgress['welcome-vice-city'], 1);
  assert.equal(乙.missionProgress['welcome-vice-city'], 1);
  甲.position = { x: -1858.3, y: 0, z: -2986.6 };
  乙.position = { x: -1858.3, y: 0, z: -2986.6 };
  room.推进(0.25);
  room.推进(0.25);
  assert.equal(甲.missionProgress['welcome-vice-city'], 2);
  assert.equal(乙.missionProgress['welcome-vice-city'], 2);
  assert.equal(room.快照('b').legacyMissions?.find(item => item.id === 'welcome-vice-city')?.status, 'completed');
  room.离开('b');
  assert.equal(room.快照('a').legacyMissions?.find(item => item.id === 'welcome-vice-city')?.status, 'completed');
  assert.equal(甲.missionProgress['welcome-vice-city'], 2);
});

test('组队任务_单边放弃后双方状态一致且可重新接取', () => {
  const room = new 世界房间();
  const 甲 = room.加入('a', '甲', null);
  const 乙 = room.加入('b', '乙', null);
  甲.position = { x: -1900, y: 0, z: -2991 };
  乙.position = { x: -1900, y: 0, z: -2991 };
  assert.equal(room.动作('a', 'mission:accept', 'welcome-vice-city'), true);
  assert.equal(room.动作('a', 'player:interact', 'b', 'team:invite'), true);
  for (let index = 0; index < 4; index++) room.推进(0.25);
  assert.equal(room.动作('b', 'player:interact', 'a', 'team:accept'), true);
  assert.equal(room.动作('a', 'mission:abort'), true);
  assert.equal(room.快照('b').legacyMissions?.find(item => item.id === 'welcome-vice-city')?.status, 'aborted');
  assert.equal(room.动作('b', 'mission:accept', 'welcome-vice-city'), true);
});

test('组队任务_先组队后接任务_双方共享同一实例', () => {
  const room = new 世界房间();
  const 甲 = room.加入('a', '甲', null);
  const 乙 = room.加入('b', '乙', null);
  甲.position = { x: 0, y: 0, z: 0 };
  乙.position = { x: 0, y: 0, z: 0 };
  assert.equal(room.动作('a', 'player:interact', 'b', 'team:invite'), true);
  for (let index = 0; index < 4; index++) room.推进(0.25);
  assert.equal(room.动作('b', 'player:interact', 'a', 'team:accept'), true);
  assert.equal(room.动作('a', 'mission:accept', 'welcome-vice-city'), true);
  assert.equal(room.快照('b').legacyMissions?.find(item => item.id === 'welcome-vice-city')?.status, 'active');
  room.离开('b');
  甲.position = { x: -1858.3, y: 0, z: -2986.6 };
  assert.equal(room.动作('a', 'mission:complete'), true);
  甲.position = { x: -1853, y: 0, z: -2991 };
  assert.equal(room.动作('a', 'mission:complete'), true);
  assert.equal(甲.cash + 甲.bank, 1250);
});

test('组队任务_离队成员重进后恢复共享完成状态', () => {
  const room = new 世界房间();
  const 甲 = room.加入('a', '甲', null);
  const 乙 = room.加入('b', '乙', null);
  甲.position = { x: -1900, y: 0, z: -2991 };
  乙.position = { x: -1900, y: 0, z: -2991 };
  assert.equal(room.动作('a', 'mission:accept', 'welcome-vice-city'), true);
  assert.equal(room.动作('a', 'player:interact', 'b', 'team:invite'), true);
  for (let index = 0; index < 4; index++) room.推进(0.25);
  assert.equal(room.动作('b', 'player:interact', 'a', 'team:accept'), true);
  const 乙存档 = room.存档('b');
  room.离开('b');
  甲.position = { x: -1858.3, y: 0, z: -2986.6 };
  room.推进(0.25);
  room.推进(0.25);
  assert.equal(甲.missionProgress['welcome-vice-city'], 2);
  const 重进 = room.加入('b', '乙', 乙存档);
  assert.equal(重进.cash + 重进.bank, 1250);
  assert.equal(room.快照('b').legacyMissions?.some(item => item.id === 'welcome-vice-city'), false);
  const 二次档 = room.存档('b');
  room.离开('b');
  const 再次重进 = room.加入('b', '乙', 二次档);
  assert.equal(再次重进.cash + 再次重进.bank, 1250);
  assert.equal(再次重进.missionProgress['welcome-vice-city'], 2);
});

test('组队任务_离队奖励保存到持久化桥且现金不超过上限', () => {
  const room = new 世界房间();
  const 保存 = { version: 1 as const, cash: 最大现金 - 750, casinoChips: 0, bank: 0, health: 100, armor: 0, wantedLevel: 0, wantedHeat: 0, weapons: {}, currentWeapon: 'fists' as const, missionProgress: {}, character: 'lucia' as const };
  const 甲 = room.加入('a', '甲', null);
  const 乙 = room.加入('b', '乙', 保存);
  甲.position = { x: -1900, y: 0, z: -2991 };
  乙.position = { x: -1900, y: 0, z: -2991 };
  assert.equal(room.动作('a', 'mission:accept', 'welcome-vice-city'), true);
  assert.equal(room.动作('a', 'player:interact', 'b', 'team:invite'), true);
  for (let index = 0; index < 4; index++) room.推进(0.25);
  assert.equal(room.动作('b', 'player:interact', 'a', 'team:accept'), true);
  const 已落盘: 玩家存档[] = [];
  room.离线存档保存 = (_id, value) => { 已落盘.push(value); };
  room.离开('b');
  甲.position = { x: -1858.3, y: 0, z: -2986.6 };
  const 甲前 = 甲.cash + 甲.bank;
  room.推进(0.25);
  room.推进(0.25);
  const 增量 = 已落盘.at(-1);
  assert.equal(已落盘.length, 1, '同一任务不得给离线队员重复落奖励');
  assert.equal((增量?.cash ?? 0) + (增量?.bank ?? 0), 甲.cash + 甲.bank - 甲前, '离线队员落库的是奖励增量');
  assert.equal(增量?.missionProgress['welcome-vice-city'], 2, '离队奖励必须随落库存档带出任务进度');
  assert.equal(甲.cash + 甲.bank, 甲前 + 750, '在线队员按任务奖励入账一次');
});

test('重连_内存权威存档不被较旧外部现金覆盖', () => {
  const room = new 世界房间();
  const 玩家 = room.加入('a', '甲', null);
  玩家.cash = 100;
  const 重连 = room.加入('a', '甲', { cash: 999, missionProgress: { unknown: 1 } });
  assert.equal(重连.cash, 100, '在线玩家不得被较旧外部存档覆盖');
  const 落库档 = room.存档('a');
  room.离开('a');
  const 再进 = room.加入('a', '甲', 落库档);
  assert.equal(再进.cash, 100, '断线落库的存档接回来仍是房间权威值');
  assert.deepEqual(再进.missionProgress, {});
});

test('移动同步_服务端限速推进并拒绝非法模式', () => {
  const room = new 世界房间();
  const player = room.加入('a', '甲', null);
  room.玩家.get('a')!.position = { x: 4, y: 0, z: 480 };
  player.position = { x: 10, y: 0, z: 10 };
  const input = { sequence: 1, clientTime: 1, moveX: 1, moveY: 1, lookX: 0, lookY: 0, actions: [], speed: 2, vehicleMode: 'person' as const };
  assert.equal(room.提交输入('a', input), true);
  assert.equal(player.移动速度, 1.5);
  room.推进(0.05);
  assert.ok(Math.abs(player.position.x - 10.053033008588992) < 1e-9);
  assert.ok(Math.abs(player.position.z - 10.053033008588992) < 1e-9);
  assert.equal(room.提交输入('a', { ...input, sequence: 2, speed: 5 }), true);
  assert.equal(player.移动速度, 4);
  room.推进(0.05);
  assert.ok(Math.abs(player.position.x - 10.194454364826302) < 1e-9);
  assert.equal(room.提交输入('a', { ...input, sequence: 3, speed: 999 }), true);
  assert.equal(player.移动速度, 6);
  room.推进(0.05);
  assert.ok(Math.abs(player.position.x - 10.406586399182266) < 1e-9);
  assert.equal(room.提交输入('a', { ...input, sequence: 3, speed: 999 }), false);
  assert.equal(解析客户端消息(JSON.stringify({ ...input, vehicleMode: 'invalid' })), null);
});

test('协议_玩法消息_校验类型长度和范围', () => {
  assert.equal(解析客户端消息(JSON.stringify({ type: 'room:invite', targetId: '11111111-1111-4111-8111-111111111111' }))?.type, 'room:invite');
  assert.equal(解析客户端消息(JSON.stringify({ type: 'casino:buy', amount: 100 }))?.type, 'casino:buy');
  assert.equal(解析客户端消息(JSON.stringify({ type: 'casino:buy', amount: -1 })), null);
  assert.equal(解析客户端消息(JSON.stringify({ type: 'mission:accept', missionId: 'm1'.repeat(33) })), null);
  assert.equal(解析客户端消息(JSON.stringify({ type: 'animal:interact', animalId: 'cat-1', interaction: 'pet' }))?.type, 'animal:interact');
});
