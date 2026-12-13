import { test } from 'node:test';
import assert from 'node:assert/strict';
import { 解析客户端消息 } from '../../shared/protocol/消息协议.js';
import { 世界房间 } from '../../server/world/世界房间.js';

const 解析 = (值: unknown) => 解析客户端消息(JSON.stringify(值));

test('武器协议_换装与副手四类消息可解析且非法值被拒', () => {
  assert.deepEqual(解析({ type: 'weapon:swap', 旧武器: 'rifle', 新武器: 'sniper' }), { type: 'weapon:swap', 旧武器: 'rifle', 新武器: 'sniper' });
  assert.deepEqual(解析({ type: 'weapon:swap', 新武器: 'sniper' }), { type: 'weapon:swap', 新武器: 'sniper' });
  assert.equal(解析({ type: 'weapon:swap' }), null);
  assert.equal(解析({ type: 'weapon:swap', 新武器: 'sniper', 旧武器: 3 }), null);
  assert.equal(解析({ type: 'weapon:swap', 新武器: '' }), null);
  assert.deepEqual(解析({ type: 'offhand:equip', weaponId: 'pistol' }), { type: 'offhand:equip', weaponId: 'pistol' });
  assert.equal(解析({ type: 'offhand:equip' }), null);
  assert.deepEqual(解析({ type: 'offhand:swap' }), { type: 'offhand:swap' });
  assert.deepEqual(解析({ type: 'offhand:drop' }), { type: 'offhand:drop' });
});

function 建房间(名称: string) {
  const 时钟 = { 现在: 1_700_000_000_000 };
  const room = new 世界房间(名称, () => 时钟.现在);
  const 玩家 = room.加入('a', '甲', {
    weapons: {
      fists: { magazine: 0, reserve: 0 },
      pistol: { magazine: 12, reserve: 12 },
      smg: { magazine: 30, reserve: 30 },
      rifle: { magazine: 30, reserve: 30 },
      shotgun: { magazine: 8, reserve: 8 },
      sniper: { magazine: 5, reserve: 5 }
    },
    currentWeapon: 'rifle'
  });
  return { room, 玩家 };
}

test('武器协议_换装把第三把长枪换进携行并切到手上', () => {
  const { room, 玩家 } = 建房间('换装-轮盘');
  assert.equal(room.动作('a', 'equip', 'sniper'), false, '未携行的狙击不能直接装备');
  assert.equal(room.动作('a', 'weapon:swap', 'shotgun', 'sniper'), true, '手里不是被换的那把也能换装');
  assert.ok((玩家.携行.长枪 as readonly string[]).includes('sniper'));
  assert.equal((玩家.携行.长枪 as readonly string[]).includes('shotgun'), false);
  assert.equal(玩家.weapon, 'rifle');
  assert.equal(room.动作('a', 'weapon:swap', 'rifle', 'sniper'), false, '已携行不能重复换上');
  assert.equal(room.动作('a', 'weapon:swap', 'fists', 'sniper'), false, '空手槽不可交换');
  assert.equal(room.动作('a', 'equip', 'sniper'), true, '换进携行后可以上手');
  assert.equal(玩家.weapon, 'sniper');
});

test('武器协议_副手装备换手丢弃走权威动作并进快照', () => {
  const { room, 玩家 } = 建房间('副手-权威');
  assert.equal(room.动作('a', 'equip', 'pistol'), true);
  assert.equal(room.动作('a', 'offhand:equip', 'pistol'), true);
  assert.ok(玩家.副手);
  assert.equal(玩家.副手!.武器id, 'pistol');
  assert.equal(玩家.本次用手, '副');
  const 快照副手 = (room.快照('a').self as Record<string, unknown> | undefined)?.副手 as { 武器id?: string } | null | undefined;
  assert.equal(快照副手?.武器id, 'pistol', '快照必须下发副手');
  assert.equal(room.动作('a', 'offhand:swap'), true);
  assert.equal(玩家.本次用手, '主');
  assert.equal(room.动作('a', 'offhand:drop'), true);
  assert.equal(玩家.副手, null);
  assert.equal(room.动作('a', 'offhand:equip', 'rifle'), false, '长枪不能当副手');
});
