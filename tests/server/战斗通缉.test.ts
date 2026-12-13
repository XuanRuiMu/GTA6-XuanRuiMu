import { test } from 'node:test';
import assert from 'node:assert/strict';
import { 护甲吸收 } from '../../shared/domain/武器领域.js';
import { 世界房间 } from '../../server/world/世界房间.js';
import { 初始玩家存档 } from '../../shared/domain/玩家状态.js';

function 持枪存档(武器: 'pistol' | 'grenade' | 'rifle' = 'pistol', 现金 = 500) {
  return { ...初始玩家存档(), cash: 现金, weapons: { fists: { magazine: 0, reserve: 0 }, [武器]: { magazine: 武器 === 'grenade' ? 1 : 12, reserve: 武器 === 'grenade' ? 0 : 12 } }, currentWeapon: 武器 };
}

test('战斗_护甲吸收曲线随护甲量变化', () => {
  const 满甲 = 护甲吸收(100, 100);
  assert.equal(Math.round(满甲.甲损), 80);
  assert.equal(Math.round(满甲.血损), 20);
  const 半甲 = 护甲吸收(100, 50);
  assert.equal(Math.round(半甲.甲损), 50);
  const 空甲 = 护甲吸收(100, 0);
  assert.equal(空甲.甲损, 0);
  assert.equal(空甲.血损, 100);
  const 破甲 = 护甲吸收(100, 20);
  assert.equal(Math.round(破甲.甲损), 20);
  assert.equal(Math.round(破甲.血损), 80);
  assert.deepEqual(护甲吸收(-5, 50), { 甲损: 0, 血损: 0 });
  assert.deepEqual(护甲吸收(NaN, 50), { 甲损: 0, 血损: 0 });
});

test('战斗_射击伤害走护甲曲线且甲破后直伤', () => {
  let 现在 = 1_700_000_000_000;
  const 房间 = new 世界房间('leonida-1', () => 现在, () => 0.5);
  const 甲 = 房间.加入('a', '甲', 持枪存档('pistol'));
  const 乙 = 房间.加入('b', '乙', null);
  甲.position = { x: 0, y: 0, z: 0 };
  乙.position = { x: 0, y: 0, z: 10 };
  甲.heading = 0;
  乙.armor = 100;
  assert.equal(房间.射击('a'), true);
  assert.equal(Math.round(乙.armor), 80);
  assert.equal(Math.round(乙.health), 95);
  乙.armor = 0;
  现在 += 1000;
  assert.equal(房间.射击('a'), true);
  assert.equal(乙.health, 70);
});

test('战斗_近战需贴近目标且造成拳击伤害', () => {
  let 现在 = 1_700_000_000_000;
  const 房间 = new 世界房间('战斗房近战', () => 现在);
  const 甲 = 房间.加入('a', '甲', null);
  const 乙 = 房间.加入('b', '乙', null);
  甲.position = { x: 0, y: 0, z: 0 };
  乙.position = { x: 0, y: 0, z: 10 };
  甲.heading = 0;
  assert.equal(房间.射击('a'), false);
  乙.position = { x: 0, y: 0, z: 1.2 };
  现在 += 700;
  assert.equal(房间.射击('a'), true);
  assert.equal(Math.round(乙.health), 85);
});

test('战斗_手雷范围伤害按距离衰减并触发爆炸通缉', () => {
  const 房间 = new 世界房间();
  const 甲 = 房间.加入('a', '甲', 持枪存档('grenade'));
  const 乙 = 房间.加入('b', '乙', null);
  const 丙 = 房间.加入('c', '丙', null);
  甲.position = { x: 0, y: 0, z: 0 };
  乙.position = { x: 0, y: 0, z: 6 };
  丙.position = { x: 0, y: 0, z: 200 };
  assert.equal(房间.动作('a', 'fire', false), true);
  assert.ok(乙.health < 100);
  assert.equal(丙.health, 100);
  assert.ok(甲.wantedLevel >= 2);
  const 事件 = 房间.取出事件();
  assert.ok(事件.some(条目 => 条目.type === 'explosion'));
});

test('战斗_死亡后不再受击且复活恢复', () => {
  const 房间 = new 世界房间();
  const 甲 = 房间.加入('a', '甲', 持枪存档('pistol'));
  const 乙 = 房间.加入('b', '乙', null);
  甲.position = { x: 0, y: 0, z: 0 };
  乙.position = { x: 0, y: 0, z: 8 };
  甲.heading = 0;
  乙.health = 10;
  乙.armor = 0;
  assert.equal(房间.射击('a'), true);
  assert.equal(乙.alive, false);
  assert.equal(房间.射击('a'), false);
  assert.equal(房间.动作('b', 'respawn'), true);
  assert.equal(乙.alive, true);
  assert.equal(乙.health, 100);
});
