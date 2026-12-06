import test from 'node:test';
import assert from 'node:assert/strict';
import { 通缉领域 } from '../../shared/domain/通缉领域.js';
import { 初始玩家存档, type 领域事件, type 玩家状态 } from '../../shared/domain/玩家状态.js';

function 新玩家(): 玩家状态 {
  return { ...初始玩家存档(), id: 'p1' } as unknown as 玩家状态;
}

function 推进秒(通缉: 通缉领域, 事件: 领域事件[], 秒: number, 位置 = { x: 500, y: 0, z: 500 }): void {
  for (let 累计 = 0; 累计 < 秒; 累计 += 0.05) 通缉.推进(0.05, 位置, false, 事件);
}

test('警告_首次一星犯罪是闪烁警告并可自行冷却', () => {
  const 玩家 = 新玩家();
  const 通缉 = new 通缉领域(玩家);
  const 事件: 领域事件[] = [];
  通缉.犯罪('shot_fired', { x: 0, y: 0, z: 0 }, true, 事件);
  assert.equal(玩家.wantedLevel, 1);
  assert.equal(通缉.state, 'responding');
  const 变化 = 事件.find(项 => 项.type === 'wanted:changed');
  assert.equal(变化?.payload?.警告, true);
  推进秒(通缉, 事件, 30);
  assert.equal(玩家.wantedLevel, 0);
  assert.equal(通缉.state, 'none');
});

test('警告_一星二次作案升到二星转实心', () => {
  const 玩家 = 新玩家();
  const 通缉 = new 通缉领域(玩家);
  const 事件: 领域事件[] = [];
  通缉.犯罪('shot_fired', { x: 0, y: 0, z: 0 }, true, 事件);
  通缉.推进(0.1, { x: 0, y: 0, z: 0 }, true, 事件);
  通缉.犯罪('kill_ped', { x: 0, y: 0, z: 0 }, true, 事件);
  assert.equal(玩家.wantedLevel, 2);
  assert.equal(通缉.state, 'active');
});

test('热区_五升六时下发全州与必逃不掉提示', () => {
  const 玩家 = 新玩家();
  const 通缉 = new 通缉领域(玩家);
  const 事件: 领域事件[] = [];
  for (let 次 = 0; 次 < 4; 次++) 通缉.犯罪('explosion', { x: 0, y: 0, z: 0 }, true, 事件);
  assert.equal(玩家.wantedLevel, 5);
  assert.ok(事件.some(项 => 项.type === 'wanted:inevitable'));
  通缉.犯罪('explosion', { x: 0, y: 0, z: 0 }, true, 事件);
  assert.equal(玩家.wantedLevel, 6);
  assert.ok(事件.some(项 => 项.type === 'wanted:statewide'));
  const 热区 = 通缉.热区();
  assert.equal(热区?.半径, 4000);
});

test('热区_六星不随时间衰减也不能按寻常方式清除', () => {
  const 玩家 = 新玩家();
  const 通缉 = new 通缉领域(玩家);
  const 事件: 领域事件[] = [];
  for (let 次 = 0; 次 < 6; 次++) 通缉.犯罪('explosion', { x: 0, y: 0, z: 0 }, true, 事件);
  推进秒(通缉, 事件, 600);
  assert.equal(玩家.wantedLevel, 6);
  assert.equal(玩家.wantedHeat > 0 || 玩家.wantedHeat === 0, true);
  assert.equal(通缉.清除('evaded', 事件), false);
  assert.equal(通缉.清除('respawn', 事件), false, '六星不能靠复活清零');
  assert.equal(玩家.wantedLevel, 6);
  assert.equal(通缉.清除('死亡', 事件), true);
  assert.equal(玩家.wantedLevel, 0);
});

test('冷却_清星后热区还在并随冷却收缩到消失', () => {
  const 玩家 = 新玩家();
  const 通缉 = new 通缉领域(玩家);
  const 事件: 领域事件[] = [];
  通缉.犯罪('explosion', { x: 0, y: 0, z: 0 }, true, 事件);
  推进秒(通缉, 事件, 5);
  assert.equal(通缉.清除('evaded', 事件), true);
  assert.equal(玩家.wantedLevel, 0);
  assert.equal(通缉.退出冷却中(), true);
  const 初始半径 = 通缉.热区()?.半径 ?? 0;
  assert.ok(初始半径 > 0);
  推进秒(通缉, 事件, 5);
  const 收缩后 = 通缉.热区()?.半径 ?? 0;
  assert.ok(收缩后 < 初始半径);
  推进秒(通缉, 事件, 60);
  assert.equal(通缉.退出冷却中(), false);
});

test('冷却_冷却期内升温会重新顶上热区', () => {
  const 玩家 = 新玩家();
  const 通缉 = new 通缉领域(玩家);
  const 事件: 领域事件[] = [];
  for (let 次 = 0; 次 < 2; 次++) 通缉.犯罪('explosion', { x: 0, y: 0, z: 0 }, true, 事件);
  通缉.清除('evaded', 事件);
  assert.equal(通缉.退出冷却中(), true);
  通缉.犯罪('kill_ped', { x: 4, y: 0, z: 4 }, true, 事件);
  assert.equal(玩家.wantedLevel >= 1, true);
  assert.equal(通缉.退出冷却中(), false);
  assert.equal(通缉.热区()?.x, 4);
});

test('降星_六星之下每星只降一级且保留搜索状态', () => {
  const 玩家 = 新玩家();
  const 通缉 = new 通缉领域(玩家);
  const 事件: 领域事件[] = [];
  for (let 次 = 0; 次 < 4; 次++) 通缉.犯罪('explosion', { x: 0, y: 0, z: 0 }, true, 事件);
  assert.equal(玩家.wantedLevel, 5);
  通缉.推进(0.1, { x: 0, y: 0, z: 0 }, false, 事件);
  通缉.降星(事件);
  assert.equal(玩家.wantedLevel, 4);
  assert.equal(通缉.state, 'searching');
});
