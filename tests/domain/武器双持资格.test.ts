import { test } from 'node:test';
import assert from 'node:assert/strict';
import { 双持武器表, 武器领域 } from '../../shared/domain/武器领域.js';
import { 武器顺序, 武器携行类别表, type 武器编号 } from '../../shared/domain/武器定义.js';
import { 双持可用武器 } from '../../client/ui/双持HUD.js';
import type { 玩家状态 } from '../../shared/domain/玩家状态.js';

test('双持资格_服务端与HUD同源于携行类别', () => {
  const 期望 = 武器顺序.filter(编号 => 武器携行类别表[编号] === '手枪');
  assert.deepEqual([...双持武器表], [...期望]);
  assert.deepEqual([...双持可用武器], [...期望]);
  assert.deepEqual([...双持武器表], ['pistol', 'smg']);
  assert.ok((双持武器表 as readonly 武器编号[]).every(编号 => 武器携行类别表[编号] === '手枪'));
});

test('双持资格_长枪不可装备副手而手枪可以', () => {
  const 领域 = new 武器领域();
  const 玩家 = {
    weapon: 'rifle',
    weapons: { fists: { magazine: 0, reserve: 0 }, pistol: { magazine: 12, reserve: 48 }, rifle: { magazine: 30, reserve: 90 } },
    副手: null,
    本次用手: '主'
  } as unknown as 玩家状态;
  assert.equal(领域.装备副手(玩家, 'rifle', []), false);
  玩家.weapon = 'pistol';
  assert.equal(领域.装备副手(玩家, 'pistol', []), true);
  assert.equal(玩家.副手?.武器id, 'pistol');
  assert.equal(玩家.本次用手, '副');
});
