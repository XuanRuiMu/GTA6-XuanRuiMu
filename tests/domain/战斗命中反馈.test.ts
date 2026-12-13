import { test } from 'node:test';
import assert from 'node:assert/strict';
import { 世界房间 } from '../../server/world/世界房间.js';
import { 解析客户端消息 } from '../../shared/protocol/消息协议.js';
import { 初始玩家存档 } from '../../shared/domain/玩家状态.js';
import { 由服务端损伤, 触发项, 应爆炸, 空车况, 损伤阈值 } from '../../client/world/js/车辆损伤.js';

const 现在起 = 1_700_000_000_000;

function 持枪(武器 = 'rifle', 弹匣 = 30) {
  return { ...初始玩家存档(), weapons: { fists: { magazine: 0, reserve: 0 }, [武器]: { magazine: 弹匣, reserve: 0 } }, currentWeapon: 武器 };
}

function 放车(room: 世界房间, id: string, x: number, z: number) {
  const 车辆表 = (room as unknown as { 车辆: Map<string, Record<string, unknown>> }).车辆;
  车辆表.set(id, { id, kind: 'vehicle', position: { x, y: 0, z }, heading: 0, variant: 'sedan', seats: 2 });
}

function 取出(room: 世界房间, id: string) {
  return room.取出事件(id);
}

test('损伤阈值_服务端零点五损伤换算成五十并触发玻璃与轮胎', () => {
  const 车况 = 由服务端损伤({ 前: 0.5, 后: 0, 左: 0.5, 右: 0, 顶: 0 });
  assert.equal(车况.前, 50);
  assert.equal(车况.左, 50);
  assert.equal(车况.轮胎爆, true);
  const 触发 = 触发项(车况);
  assert.ok(触发.includes('玻璃'));
  assert.ok(触发.includes('轮胎'));
  assert.ok(!触发.includes('引擎'));
});

test('损伤阈值_非法与越界损伤被夹在零到一百', () => {
  const 车况 = 由服务端损伤({ 前: 3, 后: -2, 左: 'x', 右: null });
  assert.equal(车况.前, 100);
  assert.equal(车况.后, 0);
  assert.equal(车况.左, 0);
  assert.equal(车况.右, 0);
  assert.equal(应爆炸(空车况), false);
});

test('损伤阈值_单区击穿或平均达报废都判爆炸', () => {
  assert.equal(应爆炸({ 前: 100, 后: 0, 左: 0, 右: 0, 顶: 0, 轮胎爆: false, 引擎受损: true }), true);
  const 平均 = 损伤阈值.报废;
  assert.equal(应爆炸({ 前: 平均, 后: 平均, 左: 平均, 右: 平均, 顶: 平均, 轮胎爆: false, 引擎受损: true }), true);
  assert.equal(应爆炸({ 前: 60, 后: 0, 左: 0, 右: 0, 顶: 0, 轮胎爆: true, 引擎受损: false }), false);
});

test('拒绝路径_空弹匣给出弹匣为空原因且不发枪口事件', () => {
  let 现在 = 现在起;
  const room = new 世界房间('空弹房', () => 现在);
  const 甲 = room.加入('a', '甲', 持枪('rifle', 1));
  甲.position = { x: 0, y: 0, z: 0 };
  room.动作('a', 'combat:shoot', true);
  assert.equal(甲.weapons.rifle?.magazine, 0, '第一发必须真的消耗掉唯一一发');
  现在 += 150;
  assert.equal(room.射击拒绝('a'), '弹匣为空');
  assert.equal(room.动作('a', 'combat:shoot'), false);
  const 全部 = 取出(room, 'a');
  assert.equal(全部.filter(项 => 项.type === 'combat:shot').length, 1, '被拒的那一发不得广播枪口事件');
  assert.equal(全部.filter(项 => 项.type === 'combat:hit').length, 0);
});

test('拒绝路径_未知玩家不报原因且空手不发枪口事件', () => {
  const room = new 世界房间('空手房', () => 现在起);
  assert.equal(room.射击拒绝('无此人'), null);
  const 甲 = room.加入('a', '甲', null);
  甲.position = { x: 0, y: 0, z: 0 };
  room.动作('a', 'combat:shoot', true);
  assert.equal(取出(room, 'a').filter(项 => 项.type === 'combat:shot').length, 0, '空手近战不得广播枪口事件');
});

test('载具爆炸_单区打穿后爆炸一次并结成爆炸通缉', () => {
  let 现在 = 现在起;
  const room = new 世界房间('爆车房', () => 现在, () => 0);
  const 甲 = room.加入('a', '甲', 持枪('rifle', 30));
  放车(room, 'car-1', 0, 8);
  甲.position = { x: 0, y: 0, z: 0 };
  甲.heading = 0;
  for (let 次 = 0; 次 < 12; 次++) {
    现在 += 120;
    room.动作('a', 'combat:shoot', true);
  }
  const 全部 = 取出(room, 'a');
  const 爆炸 = 全部.filter(项 => 项.type === 'vehicle:exploded');
  assert.equal(爆炸.length, 1, `打穿车体只许爆炸一次，实测 ${爆炸.length}`);
  assert.equal(爆炸[0]?.payload?.vehicleId, 'car-1');
  assert.ok(全部.some(项 => 项.type === 'explosion'), '爆炸必须复用范围伤害的 explosion 事件');
  assert.ok(甲.wantedLevel >= 1, '爆炸必须触发通缉');
});

test('载具爆炸_爆过的载具留下残骸且不再二次爆炸', () => {
  let 现在 = 现在起;
  const room = new 世界房间('爆车房二', () => 现在, () => 0);
  const 甲 = room.加入('a', '甲', 持枪('rifle', 30));
  放车(room, 'moto-1', 0, 8);
  甲.position = { x: 0, y: 0, z: 0 };
  甲.heading = 0;
  for (let 次 = 0; 次 < 20; 次++) {
    现在 += 120;
    room.动作('a', 'combat:shoot', true);
  }
  取出(room, 'a');
  assert.equal(room.载具损伤('moto-1')?.等级, '报废', '残骸保留在世界里');
  const 车辆表 = (room as unknown as { 车辆: Map<string, { id: string }> }).车辆;
  const 再来 = room.载具爆炸(车辆表.get('moto-1') as never, 甲);
  assert.equal(再来, false, '已爆载具不得再次爆炸');
});

test('街面爆炸_距离校验与冷却挡住伪造上报', () => {
  let 现在 = 现在起;
  const room = new 世界房间('街面房', () => 现在);
  const 甲 = room.加入('a', '甲', 持枪());
  甲.position = { x: 0, y: 0, z: 0 };
  assert.equal(room.动作('a', 'traffic:explosion', 500, 0), false, '超出六十米的坐标不得采信');
  assert.equal(room.动作('a', 'traffic:explosion', Number.NaN, 0), false);
  assert.equal(room.动作('a', 'traffic:explosion', 12, 3), true);
  const 事件 = 取出(room, 'a');
  assert.ok(事件.some(项 => 项.type === 'traffic:explosion' && 项.payload?.x === 12 && 项.payload?.z === 3));
  assert.ok(甲.wantedLevel >= 1, '街面载具爆炸同样要涨通缉');
  assert.equal(room.动作('a', 'traffic:explosion', 12, 3), false, '冷却内重复上报必须拒绝');
  现在 += 世界房间.街面爆炸冷却毫秒 + 1;
  assert.equal(room.动作('a', 'traffic:explosion', 12, 3), true);
});

test('协议_街面爆炸消息必须是有限坐标且在合法范围', () => {
  assert.deepEqual(解析客户端消息(JSON.stringify({ type: 'traffic:explosion', x: 1, z: -2 })), { type: 'traffic:explosion', x: 1, z: -2 });
  assert.equal(解析客户端消息(JSON.stringify({ type: 'traffic:explosion', x: '1', z: 2 })), null);
  assert.equal(解析客户端消息(JSON.stringify({ type: 'traffic:explosion', x: 1 })), null);
  assert.equal(解析客户端消息(JSON.stringify({ type: 'traffic:explosion', x: 99999, z: 0 })), null);
});
