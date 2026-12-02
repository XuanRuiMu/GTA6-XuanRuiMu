import { test } from 'node:test';
import assert from 'node:assert/strict';
import { 世界房间 } from '../../server/world/世界房间.js';
import { 初始玩家存档 } from '../../shared/domain/玩家状态.js';
import { 玩法定义表 } from '../../shared/domain/玩法领域.js';
import { 解析客户端消息 } from '../../shared/protocol/消息协议.js';
import { 靶距, 靶心高度 } from '../../shared/domain/射击靶领域.js';

const 靶场 = 玩法定义表.射击靶.场地[0];
const 命中俯仰 = Math.atan2(靶心高度 - 1.6, 靶距);

function 建房(武器: Record<string, { magazine: number; reserve: number }> = { pistol: { magazine: 12, reserve: 24 } }) {
  let 现在 = 3_000_000;
  const 房间 = new 世界房间('靶场测试房', () => 现在, () => 0.5);
  const 玩家 = 房间.加入('p1', '甲', { ...初始玩家存档(), weapons: 武器, currentWeapon: Object.keys(武器)[0] ?? 'fists' });
  房间.玩家.get('p1')!.position = { x: 靶场.x, y: 0, z: 靶场.z };
  return { 房间, 玩家, 推进时间(毫秒: number) { 现在 += 毫秒; } };
}

test('射击靶_伪造环数提交拿不到分_时机动作一律被拒', () => {
  const { 房间, 玩家, 推进时间 } = 建房();
  assert.equal(房间.动作('p1', 'play:start', `射击靶|${靶场.id}`), true);
  for (let 次 = 0; 次 < 6; 次++) {
    推进时间(400);
    assert.equal(房间.动作('p1', 'play:act', 1), false, '时机窗提交不再被接受');
    assert.equal(房间.动作('p1', 'play:act', { 环数: 10 } as unknown as number), false, '带环数的提交同样被拒');
  }
  const 快照 = 房间.快照('p1').self?.玩法 as Record<string, unknown> | null;
  assert.equal(快照?.得分, 0);
  assert.equal(快照?.发射数, 0);
  assert.equal(玩家.玩法场次['射击靶'] ?? 0, 0);
});

test('射击靶_协议只接受俯仰角_客户端塞环数会被丢掉', () => {
  const 解析 = 解析客户端消息(JSON.stringify({ type: 'play:fire', pitch: 0.02, 环数: 10, 靶纸id: 'x' }));
  assert.deepEqual(解析, { type: 'play:fire', pitch: 0.02 });
  assert.equal(解析 && '环数' in 解析, false);
  assert.equal(解析客户端消息(JSON.stringify({ type: 'play:fire', pitch: 9 })), null);
  assert.equal(解析客户端消息(JSON.stringify({ type: 'play:fire' })), null);
});

test('射击靶_没有枪械不能开靶场', () => {
  const { 房间 } = 建房({});
  assert.equal(房间.动作('p1', 'play:start', `射击靶|${靶场.id}`), false);
  assert.equal(房间.快照('p1').self?.玩法, null);
});

test('射击靶_离开靶场后开火被拒且不记账', () => {
  const { 房间, 推进时间 } = 建房();
  assert.equal(房间.动作('p1', 'play:start', `射击靶|${靶场.id}`), true);
  推进时间(400);
  assert.equal(房间.动作('p1', 'play:fire', 命中俯仰), true);
  房间.玩家.get('p1')!.position = { x: 靶场.x + 200, y: 0, z: 靶场.z };
  推进时间(400);
  assert.equal(房间.动作('p1', 'play:fire', 命中俯仰), false);
  const 快照 = 房间.快照('p1').self?.玩法 as Record<string, unknown> | null;
  assert.equal(快照?.发射数, 1);
  assert.ok((快照?.得分 as number) > 0);
});

test('射击靶_连点快过射速不记发数', () => {
  const { 房间, 推进时间 } = 建房();
  assert.equal(房间.动作('p1', 'play:start', `射击靶|${靶场.id}`), true);
  推进时间(400);
  assert.equal(房间.动作('p1', 'play:fire', 命中俯仰), true);
  assert.equal(房间.动作('p1', 'play:fire', 命中俯仰), false);
  推进时间(50);
  assert.equal(房间.动作('p1', 'play:fire', 命中俯仰), false);
  const 快照 = 房间.快照('p1').self?.玩法 as Record<string, unknown> | null;
  assert.equal(快照?.发射数, 1);
});

test('射击靶_脱靶记零环不涨分', () => {
  const { 房间, 推进时间 } = 建房();
  assert.equal(房间.动作('p1', 'play:start', `射击靶|${靶场.id}`), true);
  推进时间(400);
  assert.equal(房间.动作('p1', 'play:fire', 0.9), true);
  const 快照 = 房间.快照('p1').self?.玩法 as Record<string, unknown> | null;
  assert.equal(快照?.得分, 0);
  assert.equal(快照?.命中数, 0);
  assert.equal(快照?.发射数, 1);
  const 事件 = 房间.取出事件().filter(项 => 项.type === 'play:shot');
  assert.equal(事件.length, 1);
  assert.equal(事件[0]?.payload?.环数, 0);
  assert.equal(事件[0]?.payload?.靶纸id, null);
});

test('射击靶_对靶场开火不涨通缉', () => {
  const { 房间, 推进时间 } = 建房();
  assert.equal(房间.动作('p1', 'play:start', `射击靶|${靶场.id}`), true);
  推进时间(400);
  assert.equal(房间.动作('p1', 'play:fire', 命中俯仰), true);
  assert.equal(房间.快照('p1').self?.wantedLevel, 0);
});

test('射击靶_弹药打空之后不能再开火', () => {
  const { 房间, 推进时间 } = 建房({ pistol: { magazine: 2, reserve: 0 } });
  assert.equal(房间.动作('p1', 'play:start', `射击靶|${靶场.id}`), true);
  for (let 次 = 0; 次 < 2; 次++) {
    推进时间(400);
    assert.equal(房间.动作('p1', 'play:fire', 命中俯仰), true);
  }
  推进时间(400);
  assert.equal(房间.动作('p1', 'play:fire', 命中俯仰), false);
  const 快照 = 房间.快照('p1').self?.玩法 as Record<string, unknown> | null;
  assert.equal(快照?.发射数, 2);
});
