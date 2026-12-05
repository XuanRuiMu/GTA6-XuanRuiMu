import { test } from 'node:test';
import assert from 'node:assert/strict';
import { 世界房间 } from '../../server/world/世界房间.js';
import { 东西道路Z } from '../../shared/domain/罪恶都市世界.js';

function 建房间(起时钟 = 1000) {
  let 现在 = 起时钟;
  const 房间 = new 世界房间('测试-街面击杀', () => 现在);
  const 玩家 = 房间.加入('a', '甲', null);
  return { 房间, 玩家, 走: (毫秒: number) => { 现在 += 毫秒; } };
}

const 道路Z = 东西道路Z[0];

test('街面击杀_道路上击杀路人涨通缉并记 kill_ped', () => {
  const { 房间, 玩家 } = 建房间();
  玩家.position = { x: 100, y: 0, z: 道路Z };
  assert.equal(房间.街面击杀('a', 108, 道路Z + 1), true);
  assert.equal(玩家.wantedLevel, 1);
  assert.equal(玩家.crimeRecord.kill_ped, 1);
  const 通缉事件 = 房间.取出事件().filter(项 => 项.type === 'wanted:changed');
  assert.equal(通缉事件.length, 1);
  assert.equal(通缉事件[0]!.payload!.crime, 'kill_ped');
});

test('街面击杀_冷却内只算一次', () => {
  const { 房间, 玩家, 走 } = 建房间();
  玩家.position = { x: 100, y: 0, z: 道路Z };
  assert.equal(房间.街面击杀('a', 104, 道路Z), true);
  assert.equal(房间.街面击杀('a', 104, 道路Z), false);
  assert.equal(玩家.crimeRecord.kill_ped, 1);
  走(700);
  assert.equal(房间.街面击杀('a', 104, 道路Z), true);
  assert.equal(玩家.crimeRecord.kill_ped, 2);
});

test('街面击杀_超射程与非法坐标拒绝', () => {
  const { 房间, 玩家 } = 建房间();
  玩家.position = { x: 100, y: 0, z: 道路Z };
  assert.equal(房间.街面击杀('a', 400, 道路Z), false);
  assert.equal(房间.街面击杀('a', Number.NaN, 道路Z), false);
  assert.equal(房间.街面击杀('a', 100, '坏值'), false);
  assert.equal(玩家.wantedLevel, 0);
});

test('街面击杀_远离道路与载具内都不算', () => {
  const { 房间, 玩家 } = 建房间();
  玩家.position = { x: 100, y: 0, z: 道路Z + 200 };
  assert.equal(房间.街面击杀('a', 100, 道路Z + 200), false);
  玩家.position = { x: 100, y: 0, z: 道路Z };
  玩家.vehicleId = 'car-1';
  assert.equal(房间.街面击杀('a', 100, 道路Z), false);
  玩家.vehicleId = null;
  玩家.alive = false;
  assert.equal(房间.街面击杀('a', 100, 道路Z), false);
  assert.equal(玩家.wantedLevel, 0);
});

test('街面击杀_离开后冷却记录不残留', () => {
  const { 房间, 玩家, 走 } = 建房间();
  玩家.position = { x: 100, y: 0, z: 道路Z };
  assert.equal(房间.街面击杀('a', 104, 道路Z), true);
  房间.离开('a');
  房间.加入('a', '甲', null);
  const 重进 = 房间.玩家.get('a')!;
  重进.position = { x: 100, y: 0, z: 道路Z };
  走(10);
  assert.equal(房间.街面击杀('a', 104, 道路Z), true);
});
