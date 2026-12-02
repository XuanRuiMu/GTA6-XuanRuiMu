import { test } from 'node:test';
import assert from 'node:assert/strict';
import { 世界房间 } from '../../server/world/世界房间.js';
import { 初始玩家存档 } from '../../shared/domain/玩家状态.js';
import { 玩法定义表 } from '../../shared/domain/玩法领域.js';
import { 咬钩等待下限毫秒, 脉冲最小间隔毫秒, 钓鱼时限毫秒 } from '../../shared/domain/钓鱼领域.js';

const 钓点 = 玩法定义表.钓鱼.场地[0];
const 早九点 = new Date(2026, 0, 1, 9, 0, 0).getTime();

function 建房() {
  let 现在 = 早九点;
  const 房间 = new 世界房间('钓鱼测试房', () => 现在, () => 0);
  房间.加入('p1', '甲', { ...初始玩家存档() });
  房间.玩家.get('p1')!.position = { x: 钓点.x, y: 0, z: 钓点.z };
  return {
    房间,
    设时(毫秒: number) { 现在 = 毫秒; },
    推进时间(毫秒: number) { 现在 += 毫秒; },
    跳帧(毫秒: number) { 现在 += 毫秒; 房间.推进(0.05); },
    取玩法() { return 房间.快照('p1').self?.玩法 as Record<string, unknown> | null; }
  };
}

function 开钓(房间: 世界房间): void {
  assert.equal(房间.动作('p1', 'play:start', `钓鱼|${钓点.id}`), true);
}

function 进收线(房间: 世界房间, 房: ReturnType<typeof 建房>): void {
  开钓(房间);
  assert.equal(房间.动作('p1', 'play:act', 0.5), true, '抛竿');
  房.跳帧(咬钩等待下限毫秒);
  assert.equal(房间.动作('p1', 'play:act', 0.75), true, '咬钩窗口里拉竿');
  const 快照 = 房.取玩法();
  assert.equal(快照?.阶段, '收线');
}

test('钓鱼服务端_时机窗提交拿不到鱼获', () => {
  const 房 = 建房();
  开钓(房.房间);
  for (let 次 = 0; 次 < 5; 次++) assert.equal(房.房间.动作('p1', 'play:act', 1), 次 === 0);
  const 玩家 = 房.房间.玩家.get('p1')!;
  assert.deepEqual(玩家.钓鱼图鉴, []);
  assert.equal(玩家.物品栏.槽.length, 0);
  assert.equal(房.取玩法()?.类型, '钓鱼');
});

test('钓鱼服务端_客户端伪造鱼获不生效', () => {
  const 房 = 建房();
  开钓(房.房间);
  const 伪造 = 房.房间.动作('p1', 'play:act', { 鱼: '旗鱼', 体重克: 40000, 结果: '钓获' } as unknown as number);
  assert.equal(伪造, false);
  assert.equal(房.房间.动作('p1', 'play:finish'), true);
  const 玩家 = 房.房间.玩家.get('p1')!;
  assert.deepEqual(玩家.钓鱼图鉴, []);
  assert.equal(玩家.物品栏.槽.length, 0);
  assert.equal(玩家.玩法场次['钓鱼'], 1);
  assert.equal(玩家.钓鱼图鉴.length, 0);
});

test('钓鱼服务端_绕过咬钩窗口一直拉竿只算脱钩', () => {
  const 房 = 建房();
  开钓(房.房间);
  assert.equal(房.房间.动作('p1', 'play:act', 0.9), true);
  for (let 次 = 0; 次 < 8; 次++) {
    房.跳帧(脉冲最小间隔毫秒);
    房.房间.动作('p1', 'play:act', 0.9);
  }
  房.跳帧(咬钩等待下限毫秒 + 咬钩等待下限毫秒);
  assert.equal(房.取玩法(), null, '会话已结束');
  const 玩家 = 房.房间.玩家.get('p1')!;
  assert.deepEqual(玩家.钓鱼图鉴, []);
  assert.equal(玩家.物品栏.槽.length, 0);
});

test('钓鱼服务端_超速脉冲被拒且不计回合', () => {
  const 房 = 建房();
  开钓(房.房间);
  assert.equal(房.房间.动作('p1', 'play:act', 0.5), true);
  assert.equal(房.房间.动作('p1', 'play:act', 0.5), false, '同毫秒第二次脉冲被拒');
  房.推进时间(脉冲最小间隔毫秒 - 1);
  assert.equal(房.房间.动作('p1', 'play:act', 0.5), false, '间隔不足被拒');
  assert.equal(房.取玩法()?.阶段, '等咬钩');
});

test('钓鱼服务端_钓获写进图鉴与物品并出事件', () => {
  const 房 = 建房();
  进收线(房.房间, 房);
  for (let 次 = 0; 次 < 40 && 房.取玩法()?.阶段 === '收线'; 次++) {
    房.跳帧(900);
    房.房间.动作('p1', 'play:act', 0.6);
  }
  assert.equal(房.取玩法(), null, '收线结束会话关闭');
  const 玩家 = 房.房间.玩家.get('p1')!;
  assert.equal(玩家.钓鱼图鉴.length, 1);
  assert.equal(玩家.物品栏.槽.length, 1);
  assert.equal(玩家.物品栏.槽[0].物品id, 玩家.钓鱼图鉴[0]);
  assert.equal(玩家.玩法场次['钓鱼'], 1);
  assert.equal(玩家.玩法最高分['钓鱼'], 1);
  const 结算事件 = 房.房间.取出事件('p1').filter(event => event.type === 'play:finished');
  assert.equal(结算事件.length, 1);
  const 载荷 = 结算事件[0].payload as Record<string, unknown>;
  assert.equal(载荷.玩法id, '钓鱼');
  assert.equal(载荷.得分, 1);
  const 鱼种 = 载荷.鱼种 as { id: string; 体重克: number };
  assert.equal(鱼种.id, 玩家.钓鱼图鉴[0]);
  assert.ok(鱼种.体重克 > 0);
  assert.equal(载荷.图鉴数, 1);
  assert.equal(房.房间.动作('p1', 'play:start', `钓鱼|${钓点.id}`), false, '冷却中不能再开');
});

test('钓鱼服务端_连续猛拉断线没有鱼获', () => {
  const 房 = 建房();
  进收线(房.房间, 房);
  for (let 次 = 0; 次 < 20 && 房.取玩法()?.阶段 === '收线'; 次++) {
    房.跳帧(400);
    房.房间.动作('p1', 'play:act', 1);
  }
  assert.equal(房.取玩法(), null);
  const 玩家 = 房.房间.玩家.get('p1')!;
  assert.deepEqual(玩家.钓鱼图鉴, []);
  assert.equal(玩家.物品栏.槽.length, 0);
  assert.equal(玩家.玩法最高分['钓鱼'], 0);
});

test('钓鱼服务端_松线两秒以上脱钩', () => {
  const 房 = 建房();
  进收线(房.房间, 房);
  房.跳帧(2400);
  assert.equal(房.取玩法(), null);
  const 玩家 = 房.房间.玩家.get('p1')!;
  assert.deepEqual(玩家.钓鱼图鉴, []);
});

test('钓鱼服务端_五分钟到点自动结算并进冷却', () => {
  const 房 = 建房();
  开钓(房.房间);
  assert.equal(房.房间.动作('p1', 'play:act', 0.5), true);
  房.跳帧(钓鱼时限毫秒 + 1);
  assert.equal(房.取玩法(), null);
  assert.equal(房.房间.动作('p1', 'play:start', `钓鱼|${钓点.id}`), false);
  const 玩家 = 房.房间.玩家.get('p1')!;
  assert.deepEqual(玩家.钓鱼图鉴, []);
  assert.equal(玩家.玩法场次['钓鱼'], 1);
});

test('钓鱼服务端_放弃不给鱼获且冷却一分钟', () => {
  const 房 = 建房();
  进收线(房.房间, 房);
  assert.equal(房.房间.动作('p1', 'play:abort'), true);
  const 玩家 = 房.房间.玩家.get('p1')!;
  assert.deepEqual(玩家.钓鱼图鉴, []);
  assert.equal(房.房间.动作('p1', 'play:start', `钓鱼|${钓点.id}`), false);
  房.跳帧(61 * 1000);
  assert.equal(房.房间.动作('p1', 'play:start', `钓鱼|${钓点.id}`), true);
});

test('钓鱼服务端_离场与断线清理会话', () => {
  const 房 = 建房();
  开钓(房.房间);
  assert.equal(房.房间.动作('p1', 'play:act', 0.5), true);
  房.房间.离开('p1');
  房.跳帧(2000);
  assert.equal(房.房间.快照('p1').self, undefined);
});
