import { test } from 'node:test';
import assert from 'node:assert/strict';
import { 世界房间 } from '../../server/world/世界房间.js';
import { 初始玩家存档, 体力上限 } from '../../shared/domain/玩家状态.js';

const 现在起 = 1_700_000_000_000;

function 持枪(武器 = 'pistol', 弹匣 = 12) {
  return { ...初始玩家存档(), weapons: { fists: { magazine: 0, reserve: 0 }, [武器]: { magazine: 弹匣, reserve: 弹匣 } }, currentWeapon: 武器 };
}

function 瞄向(room: 世界房间, id: string, 俯仰: number) {
  (room as unknown as { 视角: Map<string, { 偏航: number; 俯仰: number }> }).视角.set(id, { 偏航: 0, 俯仰 });
}

function 输入(序号: number, 速度: number, 前后: number) {
  return { sequence: 序号, clientTime: 序号, moveX: 0, moveY: 前后, lookX: 0, lookY: 0, actions: [] as string[], speed: 速度, vehicleMode: 'person' as const };
}

function 命中回执(room: 世界房间, id: string) {
  return room.取出事件(id).filter(项 => 项.type === 'combat:hit');
}

function 推进到命中帧(room: 世界房间, 毫秒: number): void {
  const 次数 = Math.max(1, Math.ceil(毫秒 / 50));
  for (let 序 = 0; 序 < 次数; 序 += 1) room.推进(0.05);
}

test('命中回执_躯干命中给白档与躯干部位', () => {
  const room = new 世界房间('命中档位房', () => 现在起, () => 0);
  const 甲 = room.加入('a', '甲', 持枪());
  const 乙 = room.加入('b', '乙', null);
  甲.position = { x: 0, y: 0, z: 0 };
  乙.position = { x: 0, y: 0, z: 10 };
  瞄向(room, 'a', 0);
  assert.equal(room.动作('a', 'combat:shoot'), true);
  const 回执 = 命中回执(room, 'a');
  assert.equal(回执.length, 1);
  assert.equal(回执[0]?.payload?.部位, '躯干');
  assert.equal(回执[0]?.payload?.档位, '白');
  assert.equal(回执[0]?.payload?.伤害, 25);
  assert.equal(乙.health, 75);
});

test('命中回执_爆头一枪手枪致死并给红档', () => {
  const room = new 世界房间('爆头房', () => 现在起, () => 0);
  const 甲 = room.加入('a', '甲', 持枪());
  const 乙 = room.加入('b', '乙', null);
  甲.position = { x: 0, y: 0, z: 0 };
  乙.position = { x: 0, y: 0, z: 10 };
  瞄向(room, 'a', 0.02);
  assert.equal(room.动作('a', 'combat:shoot'), true);
  const 回执 = 命中回执(room, 'a');
  assert.equal(回执[0]?.payload?.部位, '头');
  assert.equal(回执[0]?.payload?.档位, '红');
  assert.equal(回执[0]?.payload?.伤害, 100);
  assert.equal(乙.health, 0);
  assert.equal(乙.alive, false);
  assert.equal(回执[0]?.payload?.可断肢, false, '手枪爆头不许断肢');
});

test('命中回执_近距离霰弹爆头才允许断肢', () => {
  const room = new 世界房间('断肢房', () => 现在起, () => 0);
  const 甲 = room.加入('a', '甲', 持枪('shotgun', 8));
  const 乙 = room.加入('b', '乙', null);
  甲.position = { x: 0, y: 0, z: 0 };
  乙.position = { x: 0, y: 0, z: 4 };
  瞄向(room, 'a', 0.05);
  assert.equal(room.动作('a', 'combat:shoot'), true);
  const 回执 = 命中回执(room, 'a');
  assert.equal(回执[0]?.payload?.部位, '头');
  assert.equal(回执[0]?.payload?.可断肢, true);
  assert.equal(乙.alive, false);
  const 远房 = new 世界房间('远断肢房', () => 现在起, () => 0);
  const 丙 = 远房.加入('a', '甲', 持枪('shotgun', 8));
  const 丁 = 远房.加入('b', '乙', null);
  丙.position = { x: 0, y: 0, z: 0 };
  丁.position = { x: 0, y: 0, z: 12 };
  瞄向(远房, 'a', 0.015);
  assert.equal(远房.动作('a', 'combat:shoot'), true);
  const 远回执 = 命中回执(远房, 'a');
  assert.equal(远回执[0]?.payload?.部位, '头');
  assert.equal(远回执[0]?.payload?.可断肢, false, '超出近距离不许断肢');
});

test('命中回执_四肢打残给黄档', () => {
  const room = new 世界房间('致残房', () => 现在起, () => 0);
  const 甲 = room.加入('a', '甲', 持枪());
  const 乙 = room.加入('b', '乙', null);
  甲.position = { x: 0, y: 0, z: 0 };
  乙.position = { x: 0, y: 1.2, z: 10 };
  乙.health = 30;
  瞄向(room, 'a', 0);
  assert.equal(room.动作('a', 'combat:shoot'), true);
  const 回执 = 命中回执(room, 'a');
  assert.equal(回执[0]?.payload?.部位, '腿');
  assert.equal(回执[0]?.payload?.档位, '黄');
  assert.equal(乙.alive, true);
  assert.ok(乙.health > 0);
});

test('体力_冲刺下降_停下回升_并写进快照', () => {
  const room = new 世界房间('体力房', () => 现在起, () => 0);
  const 甲 = room.加入('a', '甲', null);
  甲.position = { x: 0, y: 0, z: 0 };
  assert.equal(room.快照('a').self?.体力, 体力上限);
  for (let 次 = 1; 次 <= 20; 次++) {
    assert.equal(room.提交输入('a', 输入(次, 6, 1)), true);
    room.推进(0.1);
  }
  const 冲刺后 = room.快照('a').self?.体力 ?? -1;
  assert.ok(冲刺后 < 体力上限, `冲刺两秒必须掉体力，实测 ${冲刺后}`);
  for (let 次 = 21; 次 <= 40; 次++) {
    assert.equal(room.提交输入('a', 输入(次, 0, 0)), true);
    room.推进(0.1);
  }
  const 恢复后 = room.快照('a').self?.体力 ?? -1;
  assert.ok(恢复后 > 冲刺后, `静止必须回升体力，实测 ${冲刺后} → ${恢复后}`);
  assert.ok(恢复后 <= 体力上限);
});

test('体力_行走不扣体力', () => {
  const room = new 世界房间('走房', () => 现在起, () => 0);
  const 甲 = room.加入('a', '甲', null);
  甲.position = { x: 0, y: 0, z: 0 };
  for (let 次 = 1; 次 <= 20; 次++) {
    assert.equal(room.提交输入('a', 输入(次, 4, 1)), true);
    room.推进(0.1);
  }
  assert.equal(room.快照('a').self?.体力, 体力上限);
});

test('通缉状态_犯罪后下发 responding 并在快照里可读', () => {
  const room = new 世界房间('通缉状态房', () => 现在起, () => 0);
  const 甲 = room.加入('a', '甲', null);
  甲.position = { x: 0, y: 0, z: 0 };
  assert.equal(room.快照('a').self?.通缉状态, 'none');
  assert.equal(room.动作('a', 'traffic:explosion', 5, 5), true);
  assert.equal(room.快照('a').self?.通缉状态, 'responding');
});

test('近战_拳头走独立事件并结算伤害与档位', () => {
  const room = new 世界房间('近战房', () => 现在起, () => 0);
  const 甲 = room.加入('a', '甲', null);
  const 乙 = room.加入('b', '乙', null);
  甲.position = { x: 0, y: 0, z: 0 };
  乙.position = { x: 0, y: 0, z: 1.2 };
  甲.heading = 0;
  assert.equal(room.动作('a', 'combat:melee', '轻击'), true);
  assert.equal(room.取出事件('a').filter(项 => 项.type === 'combat:melee').length, 0, '起手帧只起编排，挥拳在命中帧落地');
  assert.equal(乙.health, 100, '起手帧不得扣血');
  推进到命中帧(room, 200);
  const 事件 = room.取出事件('a');
  const 挥拳 = 事件.filter(项 => 项.type === 'combat:melee');
  assert.equal(挥拳.length, 1);
  assert.equal(挥拳[0]?.payload?.招式, '轻击');
  assert.equal(挥拳[0]?.payload?.命中, '玩家');
  assert.equal(事件.filter(项 => 项.type === 'combat:shot').length, 0, '拳头不得发枪口事件');
  assert.equal(乙.health, 85);
  const 回执 = 事件.filter(项 => 项.type === 'combat:hit');
  assert.equal(回执.length, 1);
  assert.equal(回执[0]?.payload?.档位, '白');
  assert.equal(回执[0]?.payload?.部位, '躯干');
});

test('近战_重击更疼且冷却更长_持枪不能近战', () => {
  const room = new 世界房间('近战房二', () => 现在起, () => 0);
  const 甲 = room.加入('a', '甲', null);
  const 乙 = room.加入('b', '乙', null);
  甲.position = { x: 0, y: 0, z: 0 };
  乙.position = { x: 0, y: 0, z: 1.2 };
  甲.heading = 0;
  assert.equal(room.动作('a', 'combat:melee', '重击'), true);
  assert.equal(乙.health, 100, '起手帧不得扣血，重击伤害在命中帧结算');
  assert.equal(room.动作('a', 'combat:melee', '重击'), false, '冷却内不得连打');
  推进到命中帧(room, 300);
  assert.equal(乙.health, 73);
  甲.weapons.pistol = { magazine: 12, reserve: 12 };
  甲.weapon = 'pistol';
  assert.equal(room.动作('a', 'combat:melee', '轻击'), false, '持枪不得走拳头判定');
});

test('近战_背后目标不在扇形内', () => {
  const room = new 世界房间('近战房三', () => 现在起, () => 0);
  const 甲 = room.加入('a', '甲', null);
  const 乙 = room.加入('b', '乙', null);
  甲.position = { x: 0, y: 0, z: 0 };
  乙.position = { x: 0, y: 0, z: -1.2 };
  甲.heading = 0;
  assert.equal(room.动作('a', 'combat:melee', '轻击'), false);
  assert.equal(乙.health, 100);
  assert.equal(room.取出事件('a').filter(项 => 项.type === 'combat:melee').length, 1, '挥空也要播挥拳事件');
});
