import { test } from 'node:test';
import assert from 'node:assert/strict';
import { 世界房间 } from '../../server/world/世界房间.js';
import { 初始玩家存档, 卡路里参数 } from '../../shared/domain/玩家状态.js';
import { 商店表 } from '../../shared/domain/商店实体.js';

function 新房间(现金 = 5000) {
  const 房间 = new 世界房间('线上商店房', () => 1_700_000_000_000);
  const 玩家 = 房间.加入('a', '甲', { ...初始玩家存档(), cash: 现金 });
  玩家.position = { x: 0, y: 0, z: 0 };
  return { 房间, 玩家 };
}

function 远离所有商店(位置: { x: number; z: number }): void {
  for (const 商店 of Object.values(商店表)) {
    assert.ok(Math.hypot(位置.x - 商店.x, 位置.z - 商店.z) > 商店.radius + 10, `测试点不应靠近 ${商店.id}`);
  }
}

test('线上商店_远离店铺也能买入并扣钱', () => {
  const { 房间, 玩家 } = 新房间(900);
  远离所有商店(玩家.position);
  assert.equal(房间.动作('a', 'store:buy', 'pistol'), true);
  assert.equal(玩家.cash, 400);
  assert.ok(玩家.cash <= 999);
  assert.equal(玩家.weapons.pistol?.magazine, 12);
  const 现金事件 = 房间.快照('a');
  assert.ok(现金事件.self);
});

test('线上商店_现金不足与未知商品都被拒且不扣钱', () => {
  const { 房间, 玩家 } = 新房间(120);
  远离所有商店(玩家.position);
  assert.equal(房间.动作('a', 'store:buy', 'rifle'), false);
  assert.equal(玩家.cash, 120);
  assert.equal(房间.动作('a', 'store:buy', 'not-an-item'), false);
  assert.equal(玩家.cash, 120);
});

test('线上商店_弹药需先持有对应武器', () => {
  const { 房间, 玩家 } = 新房间(5000);
  远离所有商店(玩家.position);
  assert.equal(房间.动作('a', 'store:buy', 'pistolAmmo'), false);
  assert.equal(房间.动作('a', 'store:buy', 'pistol'), true);
  assert.equal(房间.动作('a', 'store:buy', 'pistolAmmo'), true);
  assert.equal(玩家.weapons.pistol?.reserve, 12);
});

test('线上商店_卖出回收半价且移除武器', () => {
  const { 房间, 玩家 } = 新房间(900);
  远离所有商店(玩家.position);
  assert.equal(房间.动作('a', 'store:buy', 'pistol'), true);
  assert.equal(玩家.cash, 400);
  assert.equal(房间.动作('a', 'store:sell', 'pistol'), true);
  assert.equal(玩家.cash, 650);
  assert.equal(玩家.weapons.pistol, undefined);
  assert.equal(房间.动作('a', 'store:sell', 'pistol'), false);
  assert.equal(玩家.cash, 650);
});

test('线上商店_买食物补卡路里与生命', () => {
  const { 房间, 玩家 } = 新房间(500);
  远离所有商店(玩家.position);
  玩家.health = 60;
  玩家.卡路里 = 2000;
  assert.equal(房间.动作('a', 'store:buy', 'food'), true);
  assert.equal(玩家.health, 85);
  assert.equal(玩家.卡路里, 2000 + 卡路里参数.食物补给);
  assert.equal(玩家.cash, 475);
});

test('卡路里_冲刺按秒消耗且不低于下限', () => {
  const { 房间, 玩家 } = 新房间();
  const 输入 = { sequence: 1, clientTime: 0, moveX: 0, moveY: 1, lookX: 0, lookY: 0, actions: ['sprint'], speed: 6 };
  assert.equal(房间.提交输入('a', 输入), true);
  房间.推进(1);
  assert.ok(Math.abs(玩家.卡路里 - (卡路里参数.初始 - 卡路里参数.冲刺每秒消耗)) < 0.01, `实际 ${玩家.卡路里}`);
  玩家.卡路里 = 卡路里参数.下限 + 0.5;
  房间.推进(2);
  assert.equal(玩家.卡路里, 卡路里参数.下限);
});

test('快照_主角页含双人犯罪统计与体型卡路里', () => {
  const { 房间, 玩家 } = 新房间();
  玩家.crimeRecord.kill_ped = 2;
  玩家.卡路里 = 3000;
  const 快照 = 房间.快照('a');
  const 主角 = 快照.self?.主角;
  assert.ok(主角);
  assert.equal(主角.当前, 'lucia');
  assert.equal(主角.档案.lucia.犯罪统计.kill_ped, 2);
  assert.equal(主角.档案.lucia.体型, '偏胖');
  assert.equal(主角.档案.lucia.体力, Math.round(玩家.体力));
  assert.equal(主角.档案.jason.犯罪统计.kill_ped, 0);
  assert.equal(主角.档案.jason.体型, '匀称');
});
