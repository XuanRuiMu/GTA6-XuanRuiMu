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

test('玩法会话_台球对赌走真实引擎_扣费放球击球与放弃清会话', () => {
  const { 房间 } = 新建房间();
  const 玩家 = 房间.加入('p1', '甲', { ...初始玩家存档(), cash: 500 });
  房间.玩家.get('p1')!.position = { x: 台球赌场.x, y: 0, z: 台球赌场.z };
  assert.equal(房间.动作('p1', 'play:start', `台球|${台球赌场.id}`), true);
  assert.equal(玩家.cash, 480);
  const 开局快照 = 房间.快照('p1').self?.玩法 as Record<string, unknown> | null;
  assert.equal(开局快照?.类型, '台球');
  assert.equal((开局快照?.球 as unknown[]).length, 16);
  assert.equal(开局快照?.自由球, true);
  assert.equal(房间.动作('p1', 'play:shot', 0, 0.5), false, '开球前必须先放白球');
  assert.equal(房间.动作('p1', 'play:place', 0.5, 0), false, '开球白球必须放在厨房区内');
  assert.equal(房间.动作('p1', 'play:place', -0.8, 0), true);
  assert.equal(房间.动作('p1', 'play:shot', 0, 0.6), true);
  const 击球事件 = 房间.取出事件().filter(条目 => 条目.type === 'play:shot');
  assert.equal(击球事件.length, 1);
  assert.equal(typeof 击球事件[0]?.payload?.击球序号, 'number');
  assert.equal(房间.动作('p1', 'play:abort'), true);
  assert.equal(房间.快照('p1').self?.玩法, null);
  assert.equal(玩家.玩法场次['台球'] ?? 0, 0, '放弃不计场次');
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

test('玩法会话_射击靶真实打靶拿金牌并写进挑战与场次', () => {
  const { 房间, 推进时间 } = 新建房间();
  const 玩家 = 房间.加入('p1', '甲', { ...初始玩家存档(), weapons: { sniper: { magazine: 5, reserve: 15 } }, currentWeapon: 'sniper' });
  房间.玩家.get('p1')!.position = { x: 靶场.x, y: 0, z: 靶场.z };
  assert.equal(房间.动作('p1', 'play:start', `射击靶|${靶场.id}`), true);
  const 俯仰 = Math.atan2(1.4 - 1.6, 20);
  for (let 发 = 1; 发 <= 15; 发++) {
    推进时间(1600);
    if (发 > 1 && (发 - 1) % 5 === 0) {
      推进时间(100);
      assert.equal(房间.动作('p1', 'reload'), true);
      推进时间(2600);
      房间.推进(0.05);
    }
    assert.equal(房间.动作('p1', 'play:fire', 俯仰), true, `第 ${发} 发`);
  }
  const 快照 = 房间.快照('p1').self?.玩法 as Record<string, unknown> | null;
  assert.equal(快照, null, '十五发打完自动结算');
  assert.equal(玩家.玩法金牌['射击靶'], 1);
  assert.deepEqual(玩家.挑战状态.挑战完成, ['靶场-全中']);
  const 完成度 = 房间.快照('p1').room?.完成度 as Record<string, number> | undefined;
  assert.ok(完成度);
  assert.equal(完成度!.挑战, 1 / 14);
  assert.equal(完成度!.金牌, 1 / 8);
  assert.equal(房间.动作('p1', 'play:start', `射击靶|${靶场.id}`), false, '冷却十分钟内不能再开');
});

test('玩法会话_离开房间清理会话与冷却', () => {
  const { 房间 } = 新建房间();
  房间.加入('p1', '甲', { weapons: { pistol: { magazine: 12, reserve: 24 } }, currentWeapon: 'pistol' });
  房间.玩家.get('p1')!.position = { x: 靶场.x, y: 0, z: 靶场.z };
  assert.equal(房间.动作('p1', 'play:start', `射击靶|${靶场.id}`), true);
  房间.加入('p2', '乙', null);
  房间.离开('p1');
  assert.equal(房间.快照('p2').self?.玩法, null);
});

test('玩法会话_放弃后可再次开始并进入一分钟冷却', () => {
  const { 房间, 推进时间 } = 新建房间();
  房间.加入('p1', '甲', { weapons: { pistol: { magazine: 12, reserve: 24 } }, currentWeapon: 'pistol' });
  房间.玩家.get('p1')!.position = { x: 靶场.x, y: 0, z: 靶场.z };
  assert.equal(房间.动作('p1', 'play:start', `射击靶|${靶场.id}`), true);
  assert.equal(房间.动作('p1', 'play:abort'), true);
  assert.equal(房间.动作('p1', 'play:start', `射击靶|${靶场.id}`), false);
  推进时间(61 * 1000);
  assert.equal(房间.动作('p1', 'play:start', `射击靶|${靶场.id}`), true);
});

test('玩法会话_重连后冷却与收藏状态不残留', () => {
  const { 房间 } = 新建房间();
  房间.加入('p1', '甲', { weapons: { pistol: { magazine: 12, reserve: 24 } }, currentWeapon: 'pistol' });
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
