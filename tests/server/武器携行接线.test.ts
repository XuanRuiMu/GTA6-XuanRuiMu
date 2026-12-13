import { test } from 'node:test';
import assert from 'node:assert/strict';
import { 世界房间 } from '../../server/world/世界房间.js';
import { 加入物品 } from '../../shared/domain/物品栏.js';
import { 携行武器, 携行容量 } from '../../shared/domain/武器定义.js';

function 建房间(名称: string) {
  const 时钟 = { 现在: 1_700_000_000_000 };
  const room = new 世界房间(名称, () => 时钟.现在);
  const 玩家 = room.加入('a', '甲', {
    weapons: {
      fists: { magazine: 0, reserve: 0 },
      pistol: { magazine: 12, reserve: 12 },
      rifle: { magazine: 30, reserve: 30 },
      shotgun: { magazine: 8, reserve: 8 },
      sniper: { magazine: 5, reserve: 5 }
    },
    currentWeapon: 'rifle'
  });
  return { room, 玩家 };
}

test('携行接线_默认二加二_未携行武器不能装备_轮盘只切携行', () => {
  const { room, 玩家 } = 建房间('携行-默认');
  const 列表 = 携行武器(玩家.携行);
  assert.deepEqual([...列表].sort(), ['fists', 'pistol', 'rifle', 'shotgun'].sort());
  assert.equal(列表.filter(编号 => 编号 === 'rifle' || 编号 === 'shotgun' || 编号 === 'sniper').length, 携行容量.长枪);
  assert.equal(room.动作('a', 'equip', 'sniper'), false, '未携行的长枪不能装备');
  assert.equal(room.动作('a', 'equip', 'shotgun'), true);
  assert.equal(玩家.weapon, 'shotgun');
  assert.equal(room.动作('a', 'weapon:cycle', 1), true);
  assert.ok(携行武器(玩家.携行).includes(玩家.weapon), '轮盘只能切到携行内武器');
  const 快照 = room.快照('a').self as Record<string, unknown> | undefined;
  assert.ok(快照?.携行 && typeof 快照.携行 === 'object', '快照必须下发携行');
});

test('携行接线_车斗存取走卸下与装上_满时返回携行已满', () => {
  const { room, 玩家 } = 建房间('携行-车斗');
  const 载具 = (room as unknown as { 车辆: Map<string, { position: { x: number; y: number; z: number } }> }).车辆.get('car-1')!;
  玩家.position = { ...载具.position, y: 0 };
  assert.equal(room.动作('a', 'storage:open', 'car-1'), true);
  const 加狙击 = 加入物品(玩家.物品栏, 'sniper', 1);
  assert.equal(加狙击.ok, true);
  if (加狙击.ok) 玩家.物品栏 = 加狙击.栏;
  const 加霰弹 = 加入物品(玩家.物品栏, 'shotgun', 1);
  assert.equal(加霰弹.ok, true);
  if (加霰弹.ok) 玩家.物品栏 = 加霰弹.栏;
  assert.equal(room.动作('a', 'storage:put', 'sniper', 1), true, '未携行武器可以放进车斗');
  assert.equal(携行武器(玩家.携行).includes('sniper'), false);
  assert.equal(room.动作('a', 'storage:take', 'sniper', 1), false, '两把长枪已携行时取第三把必须拒绝');
  assert.equal(room.储物拒绝('a')?.码, 'STORAGE_CARRY_FULL');
  assert.equal(room.动作('a', 'storage:put', 'shotgun', 1), true, '携行长枪可以卸下车斗');
  assert.equal(携行武器(玩家.携行).includes('shotgun'), false);
  assert.equal(room.动作('a', 'storage:take', 'sniper', 1), true, '腾出槽位后可以装上携行');
  assert.ok(携行武器(玩家.携行).includes('sniper'));
  assert.equal(携行武器(玩家.携行).filter(编号 => 编号 === 'rifle' || 编号 === 'shotgun' || 编号 === 'sniper').length, 携行容量.长枪);
});
