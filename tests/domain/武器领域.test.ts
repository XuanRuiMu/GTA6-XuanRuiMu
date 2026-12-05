import { test } from 'node:test';
import assert from 'node:assert/strict';
import { 初始玩家存档, 从存档创建玩家, 导出玩家存档 } from '../../shared/domain/玩家状态.js';
import { 武器领域 } from '../../shared/domain/武器领域.js';
import type { 领域事件 } from '../../shared/domain/玩家状态.js';

test('存档_非法数据_保持默认值', () => {
  const player = 从存档创建玩家('a', 'name', { cash: -5, bank: 'x', health: 0, weapons: { pistol: { magazine: 99999, reserve: -5 } } });
  assert.equal(player.cash, 0);
  assert.equal(player.bank, 0);
  assert.equal(player.health, 1);
  assert.equal(player.weapons.pistol?.magazine, 1000);
});

test('武器_开火消耗弹药_射速和装填正确', () => {
  const player = 从存档创建玩家('a', 'name', 初始玩家存档());
  const domain = new 武器领域();
  const events: 领域事件[] = [];
  domain.给予(player, 'pistol', 20);
  assert.equal(player.weapons.pistol?.magazine, 12);
  assert.equal(player.weapons.pistol?.reserve, 8);
  domain.切换(player, 'pistol', events, 0);
  assert.equal(domain.开火(player, 300, false, events), true);
  assert.equal(domain.开火(player, 310, false, events), false);
  assert.equal(player.weapons.pistol?.magazine, 11);
  assert.equal(domain.装填(player, 400, events), true);
  assert.equal(domain.开火(player, 500, false, events), false);
  assert.equal(domain.完成装填(player, 2000, events), true);
  assert.equal(player.weapons.pistol?.magazine, 12);
  assert.equal(player.weapons.pistol?.reserve, 7);
  const exported = 导出玩家存档(player);
  assert.equal(exported.currentWeapon, 'pistol');
  assert.equal(exported.weapons.pistol?.magazine, 12);
});

test('犯罪档案_只记录已发生犯罪且存档恢复', () => {
  const player = 从存档创建玩家('a', 'name', 初始玩家存档());
  const domain = new 武器领域();
  const events: 领域事件[] = [];
  domain.给予(player, 'pistol', 20);
  domain.切换(player, 'pistol', events, 0);
  assert.equal(domain.开火(player, 300, false, events), true);
  assert.equal(player.crimeRecord.shot_fired, 0);
  assert.equal(player.crimeRecord.kill_cop, 0);
  assert.deepEqual(导出玩家存档(player).crimeRecord, player.crimeRecord);
});

test('武器_空手与空弹匣的拒绝原因分得开', () => {
  const player = 从存档创建玩家('a', 'name', 初始玩家存档());
  const domain = new 武器领域();
  const events: 领域事件[] = [];
  delete (player.weapons as Record<string, unknown>).fists;
  assert.equal(domain.开火原因(player, 0, false), '无武器');
  domain.给予(player, 'pistol', 1);
  domain.切换(player, 'pistol', events, 0);
  assert.equal(domain.开火原因(player, 1000, false), null);
  assert.equal(domain.开火(player, 1000, false, events), true);
  assert.equal(domain.开火原因(player, 1400, false), '弹匣为空');
  assert.equal(domain.开火(player, 1400, false, events), false);
  assert.equal(events.filter(项 => 项.type === 'combat:shot').length, 0, '开火域不得自行广播枪口事件');
});
