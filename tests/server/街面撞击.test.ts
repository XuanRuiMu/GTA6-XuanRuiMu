import { test } from 'node:test';
import assert from 'node:assert/strict';
import { 世界房间 } from '../../server/world/世界房间.js';
import { 东西道路Z } from '../../shared/domain/罪恶都市世界.js';

function 建房间(起时钟 = 1000) {
  let 现在 = 起时钟;
  const 房间 = new 世界房间('测试-街面撞击', () => 现在);
  const 玩家 = 房间.加入('a', '甲', null);
  return { 房间, 玩家, 走: (毫秒: number) => { 现在 += 毫秒; }, 取现在: () => 现在 };
}

const 道路Z = 东西道路Z[0];

test('街面撞击_道路上的步行玩家被撞扣血倒地并广播 vehicle:hit', () => {
  const { 房间, 玩家 } = 建房间();
  玩家.position = { x: 100, y: 0, z: 道路Z };
  assert.equal(房间.街面撞击('a', 100.4, 道路Z, 18), true);
  assert.ok(玩家.health < 100, `被撞必须扣血，实测 ${玩家.health}`);
  assert.ok(玩家.撞击.状态 === '硬直' || 玩家.撞击.状态 === '倒地' || 玩家.撞击.状态 === '死亡', `应进入撞击状态机，实测 ${玩家.撞击.状态}`);
  assert.equal(玩家.wantedLevel, 0, '被撞不是玩家犯罪，不得涨通缉');
  const 事件 = 房间.取出事件().filter(项 => 项.type === 'vehicle:hit');
  assert.equal(事件.length, 1);
  assert.equal(事件[0]!.payload!.vehicleId, 'street');
  assert.ok(Number(事件[0]!.payload!.伤害) > 0);
});

test('街面撞击_两秒冷却内只算一次', () => {
  const { 房间, 玩家, 走 } = 建房间();
  玩家.position = { x: 100, y: 0, z: 道路Z };
  assert.equal(房间.街面撞击('a', 100, 道路Z, 16), true);
  const 首血 = 玩家.health;
  assert.equal(房间.街面撞击('a', 100, 道路Z, 16), false, '冷却期内必须拒绝');
  assert.equal(玩家.health, 首血);
  走(2100);
  assert.equal(房间.街面撞击('a', 100, 道路Z, 16), true, '冷却结束后允许再次被撞');
  assert.ok(玩家.health < 首血);
});

test('街面撞击_非道路位置与超远上报与低速都拒绝', () => {
  const { 房间, 玩家 } = 建房间();
  玩家.position = { x: 1500, y: 0, z: 1500 };
  assert.equal(房间.街面撞击('a', 1500, 1500, 18), false, '不在道路上不得判定被撞');
  玩家.position = { x: 100, y: 0, z: 道路Z };
  assert.equal(房间.街面撞击('a', 300, 道路Z, 18), false, '上报点超出半径不得判定');
  assert.equal(房间.街面撞击('a', 100, 道路Z, 1), false, '低速不得判定撞击');
  assert.equal(房间.街面撞击('a', Number.NaN, 道路Z, 18), false, '非法坐标必须拒绝');
  assert.equal(房间.街面撞击('missing', 100, 道路Z, 18), false, '不存在的玩家必须拒绝');
});

test('街面撞击_车速超上限按上限结算且上车后不再判定', () => {
  const 尚未撞 = 建房间();
  尚未撞.玩家.position = { x: 100, y: 0, z: 道路Z };
  assert.equal(尚未撞.房间.街面撞击('a', 100, 道路Z, 999), true);
  const 慢撞 = 建房间();
  慢撞.玩家.position = { x: 100, y: 0, z: 道路Z };
  assert.equal(慢撞.房间.街面撞击('a', 100, 道路Z, 26), true);
  assert.ok(Math.abs(尚未撞.玩家.health - 慢撞.玩家.health) <= 4, '超限车速要夹到上限结算，不得直接秒杀');
  const 驾车 = 建房间();
  驾车.玩家.position = { x: 100, y: 0, z: 道路Z };
  驾车.玩家.vehicleId = 'car-1';
  assert.equal(驾车.房间.街面撞击('a', 100, 道路Z, 18), false, '在车里不适用步行被撞');
});
