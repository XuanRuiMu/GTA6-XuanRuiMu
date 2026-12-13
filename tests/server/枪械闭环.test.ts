import { test } from 'node:test';
import assert from 'node:assert/strict';
import { 世界房间 } from '../../server/world/世界房间.js';
import { 解析客户端消息, 编码视角, 解码视角 } from '../../shared/protocol/消息协议.js';
import { 解算弹道, 受击硬直毫秒, 受击击退距离, 枪口高度米, 武器射击间隔秒 } from '../../shared/domain/武器领域.js';
import { 武器表 } from '../../shared/domain/武器定义.js';
import { 掩体表 } from '../../shared/domain/战斗领域.js';
import { 初始玩家存档 } from '../../shared/domain/玩家状态.js';

const 现在起 = 1_700_000_000_000;
const 定心抽样 = () => 0;
const 点射闸门毫秒 = Math.ceil(武器射击间隔秒(武器表.pistol, '点射') * 1000);

function 持枪(武器 = 'pistol', 弹匣 = 12) {
  return { ...初始玩家存档(), weapons: { fists: { magazine: 0, reserve: 0 }, [武器]: { magazine: 弹匣, reserve: 弹匣 } }, currentWeapon: 武器 };
}

function 输入(序号: number, 偏航: number, 俯仰 = 0, 速度 = 0, 前后 = 0) {
  const 视角 = 编码视角(偏航, 俯仰);
  return { sequence: 序号, clientTime: 序号, moveX: 0, moveY: 前后, lookX: 视角.lookX, lookY: 视角.lookY, actions: [] as string[], speed: 速度, vehicleMode: 'person' as const };
}

function 取出(room: 世界房间, id: string) {
  return room.取出事件(id);
}

test('弹道_方向由偏航与俯仰合成且俯仰超限被夹住', () => {
  const 平射 = 解算弹道({ 起点: { x: 0, y: 1.55, z: 0 }, 朝向: 0, 俯仰: 0, 射程: 50 });
  assert.equal(平射.命中, null);
  assert.ok(Math.abs(平射.落点.z - 50) < 1e-9);
  const 仰射 = 解算弹道({ 起点: { x: 0, y: 1.55, z: 0 }, 朝向: 0, 俯仰: 9, 射程: 50 });
  assert.ok(仰射.落点.y > 平射.落点.y);
  assert.equal(解码视角(编码视角(1.2, -0.7).lookX, 编码视角(1.2, -0.7).lookY).偏航.toFixed(6), '1.200000');
});

test('弹道_柱体与盒体按最近命中结算', () => {
  const 柱体 = [{ id: 'p', 类别: '玩家' as const, x: 0, y: 0, z: 10, 半径: 0.45, 身高: 1.8 }];
  const 盒体 = [{ id: 'c', 类别: '掩体' as const, x: 0, y: 0, z: 5, 朝向: Math.PI / 2, 半长: 3, 半宽: 0.3, 高: 2.1 }];
  const 挡后 = 解算弹道({ 起点: { x: 0, y: 枪口高度米.站, z: 0 }, 朝向: 0, 俯仰: 0, 射程: 60, 柱体, 盒体 });
  assert.equal(挡后.命中?.类别, '掩体');
  const 只打人 = 解算弹道({ 起点: { x: 0, y: 枪口高度米.站, z: 0 }, 朝向: 0, 俯仰: 0, 射程: 60, 柱体, 盒体: [] });
  assert.equal(只打人.命中?.id, 'p');
  const 偏头 = 解算弹道({ 起点: { x: 0, y: 4.2, z: 0 }, 朝向: 0, 俯仰: 0, 射程: 60, 柱体, 盒体: [] });
  assert.equal(偏头.命中, null);
});

test('命中_玩家掉血掉弹且回执到达攻击者受击者与八十米内旁观', () => {
  let 现在 = 现在起;
  const room = new 世界房间('枪械房一', () => 现在, 定心抽样);
  const 甲 = room.加入('a', '甲', 持枪());
  const 乙 = room.加入('b', '乙', null);
  const 丙 = room.加入('c', '丙', null);
  const 丁 = room.加入('d', '丁', null);
  甲.position = { x: 0, y: 0, z: 0 };
  乙.position = { x: 0, y: 0, z: 10 };
  丙.position = { x: 30, y: 0, z: 0 };
  丁.position = { x: 600, y: 0, z: 0 };
  甲.heading = 0;
  assert.equal(room.动作('a', 'combat:shoot'), true);
  assert.equal(乙.health, 75);
  assert.equal(甲.weapons.pistol?.magazine, 11);
  const 甲全部 = 取出(room, 'a');
  const 甲收条 = 甲全部.filter(项 => 项.type === 'combat:hit');
  assert.equal(甲全部.filter(项 => 项.type === 'combat:shot').length, 1);
  assert.equal(甲收条.length, 1);
  assert.equal(甲收条[0]?.actorId, 'a');
  assert.equal(甲收条[0]?.targetId, 'b');
  assert.equal(甲收条[0]?.payload?.伤害, 25);
  assert.equal(甲收条[0]?.payload?.health, 75);
  assert.equal(甲收条[0]?.payload?.weaponId, 'pistol');
  assert.ok(Number.isFinite(甲收条[0]?.payload?.x));
  const 乙收条 = 取出(room, 'b').filter(项 => 项.type === 'combat:hit');
  assert.equal(乙收条.length, 1);
  assert.equal(乙收条[0]?.targetId, 'b');
  assert.equal(取出(room, 'c').filter(项 => 项.type === 'combat:hit').length, 1);
  assert.equal(取出(room, 'd').filter(项 => 项.type === 'combat:hit').length, 0);
  assert.deepEqual(room.取出事件('c'), [], '旁观者不重复收同一次命中');
  现在 += 400;
  assert.equal(room.动作('a', 'combat:shoot'), true);
  assert.equal(乙.health, 50);
});

test('命中_射程外只落空不回执伤害', () => {
  const 现在 = 现在起;
  const room = new 世界房间('枪械房二', () => 现在, 定心抽样);
  const 甲 = room.加入('a', '甲', 持枪());
  const 乙 = room.加入('b', '乙', null);
  甲.position = { x: 0, y: 0, z: 0 };
  乙.position = { x: 0, y: 0, z: 200 };
  甲.heading = 0;
  assert.equal(room.动作('a', 'combat:shoot'), false);
  assert.equal(乙.health, 100);
  const 全部 = 取出(room, 'a');
  const 钢 = 全部.filter(项 => 项.type === 'combat:shot');
  assert.equal(钢.length, 1);
  assert.equal(钢[0]?.payload?.命中, '空');
  assert.equal(全部.filter(项 => 项.type === 'combat:hit').length, 0);
});

test('命中_朝向偏出锥度打不到', () => {
  const 现在 = 现在起;
  const room = new 世界房间('枪械房三', () => 现在, 定心抽样);
  const 甲 = room.加入('a', '甲', 持枪());
  const 乙 = room.加入('b', '乙', null);
  甲.position = { x: 0, y: 0, z: 0 };
  乙.position = { x: 0, y: 0, z: 10 };
  甲.heading = Math.PI / 2;
  assert.equal(room.动作('a', 'combat:shoot'), false);
  assert.equal(乙.health, 100);
});

test('命中_掩体挡枪不扣血且带拒绝原因', () => {
  const 现在 = 现在起;
  const room = new 世界房间('枪械房四', () => 现在, 定心抽样);
  const 甲 = room.加入('a', '甲', 持枪('rifle', 30));
  const 乙 = room.加入('b', '乙', null);
  const 掩体 = 掩体表[0];
  甲.position = { x: 掩体.x - 12, y: 0, z: 掩体.z };
  乙.position = { x: 掩体.x + 8, y: 0, z: 掩体.z };
  甲.heading = Math.atan2(乙.position.x - 甲.position.x, 乙.position.z - 甲.position.z);
  assert.equal(room.动作('a', 'combat:shoot'), false);
  assert.equal(乙.health, 100);
  const 全部 = 取出(room, 'a');
  const 挡 = 全部.filter(项 => 项.type === 'combat:blocked');
  assert.equal(挡.length, 1);
  assert.equal(挡[0]?.payload?.coverId, 掩体.id);
  assert.equal(全部.filter(项 => 项.type === 'combat:hit').length, 0);
});

test('命中_空手与无弹都不产生枪械回执', () => {
  let 现在 = 现在起;
  const room = new 世界房间('枪械房五', () => 现在, 定心抽样);
  const 甲 = room.加入('a', '甲', null);
  const 乙 = room.加入('b', '乙', null);
  甲.position = { x: 0, y: 0, z: 0 };
  乙.position = { x: 0, y: 0, z: 4 };
  甲.heading = 0;
  assert.equal(room.动作('a', 'combat:shoot'), false);
  assert.equal(乙.health, 100);
  assert.equal(取出(room, 'a').filter(项 => 项.type === 'combat:shot').length, 0);
  现在 += 800;
  甲.weapons.pistol = { magazine: 0, reserve: 0 };
  甲.weapon = 'pistol';
  甲.切换完毕At = 0;
  assert.equal(room.动作('a', 'combat:shoot'), false);
  assert.equal(乙.health, 100);
  assert.equal(取出(room, 'a').filter(项 => 项.type === 'combat:shot').length, 0);
  assert.equal(甲.weapons.pistol?.magazine, 0);
});

test('命中_冷却中第二发不结算也不扣弹', () => {
  let 现在 = 现在起;
  const room = new 世界房间('枪械房六', () => 现在, 定心抽样);
  const 甲 = room.加入('a', '甲', 持枪());
  const 乙 = room.加入('b', '乙', null);
  甲.position = { x: 0, y: 0, z: 0 };
  乙.position = { x: 0, y: 0, z: 10 };
  甲.heading = 0;
  assert.equal(room.动作('a', 'combat:shoot'), true);
  assert.equal(room.动作('a', 'combat:shoot'), false);
  assert.equal(甲.weapons.pistol?.magazine, 11);
  assert.equal(乙.health, 75);
  现在 += 点射闸门毫秒 - 1;
  assert.equal(room.动作('a', 'combat:shoot'), false, '点射射速闸门未放开前不许结算第二发');
  现在 += 1;
  assert.equal(room.动作('a', 'combat:shoot'), true);
  assert.equal(甲.weapons.pistol?.magazine, 10);
});

test('命中_客户端不能指定受害人也报不出越界朝向', () => {
  assert.equal(解析客户端消息(JSON.stringify({ type: 'combat:shoot', targetId: 'b' })), null);
  assert.deepEqual(解析客户端消息(JSON.stringify({ type: 'combat:shoot' })), { type: 'combat:shoot' });
  assert.deepEqual(解析客户端消息(JSON.stringify({ type: 'combat:shoot', held: true })), { type: 'combat:shoot', held: true });
  assert.equal(解析客户端消息(JSON.stringify({ type: 'input', sequence: 1, clientTime: 1, moveX: 0, moveY: 0, lookX: 5, lookY: 0, actions: [] })), null);
  assert.equal(解析客户端消息(JSON.stringify({ type: 'input', sequence: 1, clientTime: 1, moveX: 0, moveY: 0, lookX: 0, lookY: -3, actions: [] })), null);
});

test('命中_服务端以自己的坐标与上报朝向算弹道', () => {
  let 现在 = 现在起;
  const room = new 世界房间('枪械房七', () => 现在, 定心抽样);
  const 甲 = room.加入('a', '甲', 持枪());
  const 乙 = room.加入('b', '乙', null);
  甲.position = { x: 0, y: 0, z: 0 };
  乙.position = { x: 0, y: 0, z: 10 };
  assert.equal(room.提交输入('a', 输入(1, Math.PI / 2)), true);
  assert.equal(甲.heading, Math.PI / 2);
  assert.equal(room.动作('a', 'combat:shoot'), false, '客户端把视角拧到别处就打不到');
  assert.equal(乙.health, 100);
  现在 += 400;
  assert.equal(room.提交输入('a', 输入(2, 0)), true);
  assert.equal(room.动作('a', 'combat:shoot'), true);
  assert.equal(乙.health, 75);
  assert.equal(乙.position.x, 0, '客户端不上报坐标，受击位置只由服务端决定');
  assert.ok(乙.position.z > 10.3, '击退方向由服务端弹道决定');
});

test('受击_硬直不超过三百二十毫秒且击退过半米', () => {
  let 现在 = 现在起;
  const room = new 世界房间('枪械房八', () => 现在, 定心抽样);
  const 甲 = room.加入('a', '甲', 持枪());
  const 乙 = room.加入('b', '乙', null);
  甲.position = { x: 0, y: 0, z: 0 };
  乙.position = { x: 0, y: 0, z: 10 };
  甲.heading = 0;
  assert.equal(room.动作('a', 'combat:shoot'), true);
  const 位移 = Math.hypot(乙.position.x, 乙.position.z - 10);
  assert.ok(位移 >= 0.3, `击退 ${位移}`);
  assert.ok(位移 <= 受击击退距离(25) + 1e-9);
  const 乙快照 = (room.快照('b').players as Array<{ id: string; action?: string }>).find(项 => 项.id === 'b');
  assert.equal(乙快照?.action, 'hit');
  assert.equal(room.提交输入('b', 输入(1, 0, 0, 4, 1)), true);
  const 硬直前 = { ...乙.position };
  room.推进(0.1);
  assert.ok(Math.hypot(乙.position.x - 硬直前.x, 乙.position.z - 硬直前.z) < 1e-9, '硬直期间移动输入不生效');
  现在 += 受击硬直毫秒 + 80;
  assert.equal(room.提交输入('b', 输入(2, 0, 0, 4, 1)), true);
  room.推进(0.1);
  assert.ok(Math.hypot(乙.position.x - 硬直前.x, 乙.position.z - 硬直前.z) >= 0.19, '硬直结束后恢复移动');
  assert.notEqual((room.快照('b').players as Array<{ id: string; action?: string }>).find(项 => 项.id === 'b')?.action, 'hit');
});

test('命中_警察掉血倒下并走通缉与回执', () => {
  let 现在 = 现在起;
  const room = new 世界房间('枪械房九', () => 现在, 定心抽样);
  const 甲 = room.加入('a', '甲', 持枪('pistol', 200));
  甲.wantedLevel = 1;
  room.推进(0.05);
  const 警组 = (room as unknown as { 警察: Map<string, Map<number, { position: { x: number; y: number; z: number }; 生命: number }>> }).警察.get('a');
  assert.ok(警组 && 警组.size >= 1);
  for (const [编号, 警] of 警组) 警.position = { x: 甲.position.x + (编号 === 0 ? 6 : -6), y: 0, z: 甲.position.z };
  const 第一 = 警组.get(0)!;
  甲.heading = Math.atan2(第一.position.x - 甲.position.x, 第一.position.z - 甲.position.z);
  let 击杀 = 0;
  for (let 次 = 0; 次 < 8 && 击杀 === 0; 次++) {
    现在 += 220;
    甲.heading = Math.atan2(第一.position.x - 甲.position.x, 第一.position.z - 甲.position.z);
    if (!room.动作('a', 'combat:shoot')) continue;
    if (!警组.has(0)) 击杀 += 1;
  }
  assert.equal(击杀, 1);
  assert.ok((甲.crimeRecord.kill_cop ?? 0) >= 1);
  const 全部 = 取出(room, 'a');
  const 回执 = 全部.filter(项 => 项.type === 'combat:hit' && 项.targetId === 'police:0');
  assert.ok(回执.length >= 1);
  assert.equal(回执[0]?.payload?.目标类型, '警察');
  assert.equal(全部.filter(项 => 项.type === 'police:down').length, 1);
});

test('命中_任务敌人按弹道掉血且四枪倒地', () => {
  let 现在 = 现在起;
  const room = new 世界房间('枪械房十', () => 现在, 定心抽样);
  const 甲 = room.加入('a', '甲', 持枪());
  甲.missionProgress['gearUp'] = 2;
  assert.equal(room.动作('a', 'mission:accept', 'labFees'), true);
  for (let 轮次 = 0; 轮次 < 10; 轮次++) {
    const 目标 = (room.快照('a').objectives ?? []).find(项 => 项 && typeof (项 as { x?: unknown }).x === 'number') as { x: number; z: number; 原型?: string } | undefined;
    if (!目标 || 目标.原型 === '清场') break;
    甲.position = { x: Number(目标.x), y: 0, z: Number(目标.z) };
    room.动作('a', 'mission:interact');
    现在 += 500;
    room.推进(0.5);
  }
  const 敌人 = (room.快照('a').missionEntities ?? []).filter(项 => 项.kind === 'enemy' && 项.存活);
  assert.ok(敌人.length >= 1);
  const 目标敌 = 敌人[0];
  甲.position = { x: 目标敌.x, y: 0, z: 目标敌.z - 6 };
  甲.heading = Math.atan2(目标敌.x - 甲.position.x, 目标敌.z - 甲.position.z);
  assert.equal(room.动作('a', 'combat:shoot'), true);
  const 全部 = 取出(room, 'a');
  const 回执 = 全部.filter(项 => 项.type === 'combat:hit' && 项.targetId === 目标敌.id);
  assert.equal(回执.length, 1);
  assert.equal(回执[0]?.payload?.目标类型, '敌人');
  assert.equal(回执[0]?.payload?.health, 75);
  for (let 次 = 0; 次 < 6; 次++) {
    现在 += 220;
    room.动作('a', 'combat:shoot');
  }
  const 余下 = (room.快照('a').missionEntities ?? []).filter(项 => 项.id === 目标敌.id && 项.存活);
  assert.equal(余下.length, 0);
});

test('命中_枪打载具走车辆损伤并广播 vehicle:damaged', () => {
  const 现在 = 现在起;
  const room = new 世界房间('枪械房十一', () => 现在, 定心抽样);
  const 甲 = room.加入('a', '甲', 持枪('rifle', 30));
  const 车辆表 = (room as unknown as { 车辆: Map<string, { id: string; kind: string; position: { x: number; y: number; z: number }; heading: number; variant: string; seats: number; 损伤?: Record<string, number> }> }).车辆;
  车辆表.set('car-1', { id: 'car-1', kind: 'vehicle', position: { x: 0, y: 0, z: 8 }, heading: 0, variant: 'sedan', seats: 2 });
  甲.position = { x: 0, y: 0, z: 0 };
  甲.heading = 0;
  assert.equal(room.动作('a', 'combat:shoot'), true);
  const 全部 = 取出(room, 'a');
  const 损伤事件 = 全部.filter(项 => 项.type === 'vehicle:damaged');
  assert.equal(损伤事件.length, 1);
  assert.equal(损伤事件[0]?.payload?.vehicleId, 'car-1');
  assert.ok(Number(损伤事件[0]?.payload?.损坏度) > 0);
  assert.ok(全部.some(项 => 项.type === 'combat:hit' && 项.targetId === 'car-1' && 项.payload?.目标类型 === '载具'));
  const 损伤 = room.载具损伤('car-1');
  assert.ok(损伤 && ['轻损', '重损', '报废'].includes(损伤.等级));
});

test('命中_打墙留落点且服务端记账', () => {
  const 现在 = 现在起;
  const room = new 世界房间('枪械房十二', () => 现在, 定心抽样);
  const 甲 = room.加入('a', '甲', 持枪());
  甲.position = { x: 0, y: 0, z: 0 };
  甲.heading = 0;
  assert.equal(room.动作('a', 'combat:shoot'), false);
  const 全部 = 取出(room, 'a');
  const 落 = 全部.filter(项 => 项.type === 'combat:shot');
  assert.equal(落.length, 1);
  assert.equal(落[0]?.payload?.命中, '空');
  assert.ok(Math.abs(Number(落[0]?.payload?.z) - 60) < 1e-6, '手枪射程六十米处记账');
  assert.ok(Math.abs(Number(落[0]?.payload?.y) - 枪口高度米.站) < 1e-6);
  assert.equal(全部.filter(项 => 项.type === 'combat:hit').length, 0);
});

test('命中_离开房间后视角与硬直状态被清理', () => {
  const 现在 = 现在起;
  const room = new 世界房间('枪械房十三', () => 现在, 定心抽样);
  const 甲 = room.加入('a', '甲', 持枪());
  const 乙 = room.加入('b', '乙', null);
  甲.position = { x: 0, y: 0, z: 0 };
  乙.position = { x: 0, y: 0, z: 8 };
  room.提交输入('a', 输入(1, 0));
  assert.equal(room.动作('a', 'combat:shoot'), true);
  room.离开('b');
  assert.equal((room as unknown as { 受击硬直到: Map<string, number> }).受击硬直到.has('b'), false);
  room.离开('a');
  assert.equal((room as unknown as { 视角: Map<string, unknown> }).视角.has('a'), false);
});

test('触屏_半自动武器只认 held=false 的单击', () => {
  for (const 武器 of ['pistol', 'shotgun', 'sniper'] as const) {
    let 现在 = 现在起;
    const 长按房 = new 世界房间(`触屏长按-${武器}`, () => 现在, 定心抽样);
    const 长按甲 = 长按房.加入('a', '甲', 持枪(武器, 12));
    长按甲.position = { x: 0, y: 0, z: 0 };
    长按甲.heading = 0;
    assert.equal(长按房.动作('a', 'combat:shoot', true), false, `${武器} 长按必须被服务端拒绝`);
    assert.equal(长按甲.weapons[武器]!.magazine, 12, `${武器} 长按不许扣弹`);
    现在 += 500;
    const 单击房 = new 世界房间(`触屏单击-${武器}`, () => 现在, 定心抽样);
    const 单击甲 = 单击房.加入('a', '甲', 持枪(武器, 12));
    单击甲.position = { x: 0, y: 0, z: 0 };
    单击甲.heading = 0;
    单击房.动作('a', 'combat:shoot', false);
    assert.equal(单击甲.weapons[武器]!.magazine, 11, `${武器} 单击必须扣弹`);
  }
});

test('触屏_自动武器单击首发与长按连发都被服务端接受', () => {
  let 现在 = 现在起;
  const room = new 世界房间('触屏自动', () => 现在, 定心抽样);
  const 甲 = room.加入('a', '甲', 持枪('rifle', 30));
  甲.position = { x: 0, y: 0, z: 0 };
  甲.heading = 0;
  room.动作('a', 'combat:shoot', false);
  assert.equal(甲.weapons.rifle!.magazine, 29, '自动武器单击首发必须扣弹');
  现在 += 200;
  room.动作('a', 'combat:shoot', true);
  assert.equal(甲.weapons.rifle!.magazine, 28, '自动武器长按必须继续扣弹');
});

test('命中_载具弹道盒按车头朝向解算长短轴', () => {
  const 盒 = { id: 'car', 类别: '载具' as const, x: 0, y: 0, z: 0, 朝向: 0, 半长: 2.18, 半宽: 0.86, 高: 1.65 };
  const 正前 = 解算弹道({ 起点: { x: 0, y: 枪口高度米.站, z: -20 }, 朝向: 0, 俯仰: 0, 射程: 60, 盒体: [盒] });
  assert.ok(Math.abs(正前.距离 - (20 - 2.18)) < 1e-6, `车头正前命中距离 ${正前.距离.toFixed(2)} 应等于 20-2.18`);
  const 正侧 = 解算弹道({ 起点: { x: -20, y: 枪口高度米.站, z: 0 }, 朝向: Math.PI / 2, 俯仰: 0, 射程: 60, 盒体: [盒] });
  assert.ok(Math.abs(正侧.距离 - (20 - 0.86)) < 1e-6, `车身正侧命中距离 ${正侧.距离.toFixed(2)} 应等于 20-0.86`);
  const 侧向窄盒 = { ...盒, 朝向: Math.PI / 2 };
  const 车头朝东正前 = 解算弹道({ 起点: { x: -20, y: 枪口高度米.站, z: 0 }, 朝向: Math.PI / 2, 俯仰: 0, 射程: 60, 盒体: [侧向窄盒] });
  assert.ok(Math.abs(车头朝东正前.距离 - (20 - 2.18)) < 1e-6, '车头朝东时正前命中距离仍由半长决定');
});

test('命中_载具侧射与车头方向都被车体挡下', () => {
  let 现在 = 现在起;
  const room = new 世界房间('枪械房十四', () => 现在, 定心抽样);
  const 甲 = room.加入('a', '甲', 持枪('pistol', 12));
  const 车辆表 = (room as unknown as { 车辆: Map<string, { id: string; kind: string; position: { x: number; y: number; z: number }; heading: number; variant: string; seats: number; 损伤?: Record<string, number> }> }).车辆;
  车辆表.set('car-1', { id: 'car-1', kind: 'vehicle', position: { x: 6, y: 0, z: 0 }, heading: 0, variant: 'sedan', seats: 2 });
  甲.position = { x: 0, y: 0, z: 0 };
  甲.heading = Math.PI / 2;
  room.动作('a', 'combat:shoot');
  assert.ok(取出(room, 'a').some(项 => 项.type === 'vehicle:damaged' && 项.payload?.vehicleId === 'car-1'), '打车身侧面必须命中载具');
  现在 += 500;
  车辆表.set('car-2', { id: 'car-2', kind: 'vehicle', position: { x: 0, y: 0, z: -6 }, heading: Math.PI / 2, variant: 'sedan', seats: 2 });
  甲.heading = Math.PI;
  room.动作('a', 'combat:shoot');
  assert.ok(取出(room, 'a').some(项 => 项.type === 'vehicle:damaged' && 项.payload?.vehicleId === 'car-2'), '车头朝东时沿车侧轴射击同样命中');
});

test('命中_拳头按近战射程结算伤害', () => {
  const 现在 = 现在起;
  const room = new 世界房间('枪械房十五', () => 现在, 定心抽样);
  const 甲 = room.加入('a', '甲', null);
  const 乙 = room.加入('b', '乙', null);
  甲.position = { x: 0, y: 0, z: 0 };
  甲.heading = 0;
  乙.position = { x: 0, y: 0, z: 1.2 };
  assert.equal(room.动作('a', 'combat:shoot', false), true);
  const 回执 = 取出(room, 'a').filter(项 => 项.type === 'combat:hit' && 项.targetId === 'b');
  assert.equal(回执.length, 1, '拳头必须打出一记命中回执');
  assert.equal(回执[0]?.payload?.伤害, 15);
  assert.equal(回执[0]?.payload?.health, 85);
  assert.equal(取出(room, 'a').filter(项 => 项.type === 'combat:shot').length, 0, '拳头不发枪声广播');
});
