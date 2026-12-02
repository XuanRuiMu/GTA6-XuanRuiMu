import { test } from 'node:test';
import assert from 'node:assert/strict';
import { 世界房间 } from '../../server/world/世界房间.js';
import { 初始玩家存档 } from '../../shared/domain/玩家状态.js';
import { 玩法定义表 } from '../../shared/domain/玩法领域.js';
import { 无人机环数, 无人机时限毫秒 } from '../../shared/domain/无人机领域.js';
import type { 玩家输入 } from '../../shared/domain/玩家状态.js';

const 停机坪 = 玩法定义表.无人机.场地[0];

function 建房() {
  let 现在 = 5_000_000;
  const 房间 = new 世界房间('无人机测试房', () => 现在, () => 0.5);
  房间.加入('p1', '甲', { ...初始玩家存档() });
  房间.玩家.get('p1')!.position = { x: 停机坪.x, y: 0, z: 停机坪.z };
  return { 房间, 推进时间(毫秒: number) { 现在 += 毫秒; } };
}

let 序号 = 0;
function 输入(移动: { moveX?: number; moveY?: number; vertical?: number }): 玩家输入 {
  序号 += 1;
  return {
    sequence: 序号, clientTime: 1,
    moveX: 移动.moveX ?? 0, moveY: 移动.moveY ?? 0,
    lookX: 0, lookY: 0, actions: [],
    ...(移动.vertical === undefined ? {} : { vertical: 移动.vertical })
  };
}

test('无人机_时机窗提交拿不到环数', () => {
  const { 房间 } = 建房();
  assert.equal(房间.动作('p1', 'play:start', `无人机|${停机坪.id}`), true);
  for (let 次 = 0; 次 < 5; 次++) assert.equal(房间.动作('p1', 'play:act', 1), false);
  const 快照 = 房间.快照('p1').self?.玩法 as Record<string, unknown> | null;
  assert.equal(快照?.环数, 0);
  assert.equal(快照?.类型, '无人机');
});

test('无人机_客户端伪造已穿环数不生效', () => {
  const { 房间 } = 建房();
  assert.equal(房间.动作('p1', 'play:start', `无人机|${停机坪.id}`), true);
  const 伪造 = 房间.动作('p1', 'play:act', { 环数: 5, 已穿: [0, 1, 2, 3, 4] } as unknown as number);
  assert.equal(伪造, false);
  const 快照 = 房间.快照('p1').self?.玩法 as Record<string, unknown> | null;
  assert.deepEqual(快照?.已穿, []);
});

test('无人机_输入推着飞机走但玩家自己不动', () => {
  const { 房间 } = 建房();
  assert.equal(房间.动作('p1', 'play:start', `无人机|${停机坪.id}`), true);
  const 玩家 = 房间.玩家.get('p1')!;
  const 起点 = { ...玩家.position };
  assert.equal(房间.提交输入('p1', 输入({ moveY: 1 })), true);
  for (let 帧 = 0; 帧 < 40; 帧++) 房间.推进(0.05);
  const 快照 = 房间.快照('p1').self?.玩法 as Record<string, unknown> | null;
  const 飞机 = 快照?.无人机 as { x: number; y: number; z: number };
  assert.ok(Math.hypot(飞机.x - 起点.x, 飞机.z - 起点.z) > 1, '无人机自己飞走了');
  assert.deepEqual(玩家.position, 起点, '玩家角色原地不动');
});

test('无人机_超时自动结算并进入冷却', () => {
  const { 房间, 推进时间 } = 建房();
  assert.equal(房间.动作('p1', 'play:start', `无人机|${停机坪.id}`), true);
  推进时间(无人机时限毫秒 + 1000);
  房间.推进(0.05);
  assert.equal(房间.快照('p1').self?.玩法, null);
  const 事件 = 房间.取出事件().filter(项 => 项.type === 'play:finished');
  assert.equal(事件.length, 1);
  assert.equal(事件[0]?.payload?.玩法id, '无人机');
  assert.equal(事件[0]?.payload?.得分, 0);
  assert.equal(房间.动作('p1', 'play:start', `无人机|${停机坪.id}`), false, '冷却内不能再开');
});

test('无人机_放弃后进入一分钟冷却且清会话', () => {
  const { 房间, 推进时间 } = 建房();
  assert.equal(房间.动作('p1', 'play:start', `无人机|${停机坪.id}`), true);
  assert.equal(房间.动作('p1', 'play:abort'), true);
  assert.equal(房间.快照('p1').self?.玩法, null);
  assert.equal(房间.动作('p1', 'play:start', `无人机|${停机坪.id}`), false);
  推进时间(61_000);
  assert.equal(房间.动作('p1', 'play:start', `无人机|${停机坪.id}`), true);
});

test('无人机_飞到场地外按失控结算且不给金牌', () => {
  const { 房间 } = 建房();
  assert.equal(房间.动作('p1', 'play:start', `无人机|${停机坪.id}`), true);
  房间.提交输入('p1', 输入({ moveY: 1 }));
  for (let 帧 = 0; 帧 < 400; 帧++) 房间.推进(0.05);
  const 事件 = 房间.取出事件().filter(项 => 项.type === 'play:finished');
  assert.equal(事件.length, 1);
  assert.equal(事件[0]?.payload?.失控, '飞出场地');
  assert.equal(事件[0]?.payload?.得分, 0);
  const 玩家 = 房间.玩家.get('p1')!;
  assert.equal(玩家.挑战状态.金牌.includes('无人机'), false);
});

test('无人机_进玩法后不能上车也不能传送', () => {
  const { 房间 } = 建房();
  assert.equal(房间.动作('p1', 'play:start', `无人机|${停机坪.id}`), true);
  assert.equal(房间.动作('p1', 'enter', 'car-1'), false);
  assert.equal(房间.动作('p1', 'world:teleport', 'haibin'), false);
});

test('无人机_快照给出环表与下一个环', () => {
  const { 房间 } = 建房();
  assert.equal(房间.动作('p1', 'play:start', `无人机|${停机坪.id}`), true);
  const 快照 = 房间.快照('p1').self?.玩法 as Record<string, unknown> | null;
  assert.equal((快照?.环表 as unknown[]).length, 无人机环数);
  assert.equal((快照?.下一个环 as { 序号: number }).序号, 0);
  assert.equal(快照?.总环数, 无人机环数);
});
