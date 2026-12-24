import { test } from 'node:test';
import assert from 'node:assert/strict';
import { 世界房间 } from '../../server/world/世界房间.js';
import { 车库点位表 } from '../../shared/domain/车库领域.js';

type 载具条目 = { id: string; position: { x: number; y: number; z: number }; heading: number; variant: string; 损伤?: Record<string, number> };

function 新建房间() {
  let 现在 = 5_000_000;
  const 房间 = new 世界房间('载具生态测试房', () => 现在, () => 0.5);
  return { 房间, 推进时间(毫秒: number) { 现在 += 毫秒; } };
}

function 内部载具(房间: 世界房间, id: string): 载具条目 {
  return (房间 as unknown as { 车辆: Map<string, 载具条目> }).车辆.get(id)!;
}

function 就位(房间: 世界房间, id: string, 点: { x: number; z: number }) {
  const 玩家 = 房间.玩家.get(id);
  assert.ok(玩家);
  玩家.position = { x: 点.x, y: 0, z: 点.z };
}

test('储物_摩托一格装不下第二种物品且给明确码', () => {
  const { 房间 } = 新建房间();
  const 玩家 = 房间.加入('p1', '甲', null);
  玩家.物品栏 = { 槽: [{ 物品id: 'food', 数量: 4 }, { 物品id: 'armor', 数量: 2 }], 修订: 1 };
  const 摩托 = 内部载具(房间, 'bike-1');
  就位(房间, 'p1', 摩托.position);
  assert.equal(房间.动作('p1', 'storage:open', 'bike-1'), true);
  assert.equal(房间.动作('p1', 'storage:put', 'food', 2), true);
  assert.equal(房间.动作('p1', 'storage:put', 'armor', 1), false);
  assert.equal(房间.动作拒绝信息('p1')?.码, 'STORAGE_FULL_GRID');
});

test('储物_放入未拥有与超重被拒且不吞物品', () => {
  const { 房间 } = 新建房间();
  const 玩家 = 房间.加入('p1', '甲', null);
  玩家.物品栏 = { 槽: [{ 物品id: 'food', 数量: 1 }], 修订: 1 };
  const 车 = 内部载具(房间, 'car-1');
  就位(房间, 'p1', 车.position);
  房间.动作('p1', 'storage:open', 'car-1');
  assert.equal(房间.动作('p1', 'storage:put', 'food', 3), false);
  assert.equal(房间.动作拒绝信息('p1')?.码, 'STORAGE_NOT_OWNED');
  assert.equal(房间.储物状态('p1')?.总件数, 0);
  const 船 = 内部载具(房间, 'boat-1');
  assert.equal(房间.动作('p1', 'storage:open', 'boat-1'), false);
  assert.equal(房间.动作拒绝信息('p1')?.码, 'STORAGE_TOO_FAR');
  assert.equal(船.id, 'boat-1');
});

test('储物_背包满时取不出来', () => {
  const { 房间 } = 新建房间();
  const 玩家 = 房间.加入('p1', '甲', null);
  玩家.物品栏 = { 槽: [{ 物品id: 'food', 数量: 3 }], 修订: 1 };
  const 车 = 内部载具(房间, 'car-1');
  就位(房间, 'p1', 车.position);
  房间.动作('p1', 'storage:open', 'car-1');
  assert.equal(房间.动作('p1', 'storage:put', 'food', 3), true);
  玩家.物品栏 = { 槽: ['a1', 'a2', 'a3', 'a4', 'a5', 'a6'].map(物品id => ({ 物品id, 数量: 1 })), 修订: 2 };
  assert.equal(房间.动作('p1', 'storage:take', 'food', 1), false);
  assert.equal(房间.动作拒绝信息('p1')?.码, 'STORAGE_BACKPACK_FULL');
  assert.equal(房间.储物状态('p1')?.总件数, 3);
});

test('储物_他人占用载具时不能打开', () => {
  const { 房间 } = 新建房间();
  const 甲 = 房间.加入('p1', '甲', null);
  房间.加入('p2', '乙', null);
  const 车 = 内部载具(房间, 'car-1');
  就位(房间, 'p1', 车.position);
  就位(房间, 'p2', 车.position);
  assert.equal(房间.动作('p1', 'enter', 'car-1'), true);
  assert.equal(甲.vehicleId, null, '上车编排期间不得提前提交 vehicleId');
  for (let 序 = 0; 序 < 24; 序 += 1) 房间.推进(0.05);
  assert.equal(甲.vehicleId, 'car-1', '上车编排结束才坐进载具');
  甲.物品栏 = { 槽: [{ 物品id: 'food', 数量: 3 }], 修订: 1 };
  assert.equal(房间.动作('p2', 'storage:open', 'car-1'), false);
  assert.equal(房间.动作拒绝信息('p2')?.码, 'STORAGE_OCCUPIED');
});

test('储物_往返多件后数值守恒', () => {
  const { 房间 } = 新建房间();
  const 玩家 = 房间.加入('p1', '甲', null);
  玩家.物品栏 = { 槽: [{ 物品id: 'food', 数量: 9 }], 修订: 1 };
  const 车 = 内部载具(房间, 'car-1');
  就位(房间, 'p1', 车.position);
  房间.动作('p1', 'storage:open', 'car-1');
  assert.equal(房间.动作('p1', 'storage:put', 'food', 7), true);
  assert.equal(房间.储物状态('p1')?.总件数, 7);
  assert.equal(房间.动作('p1', 'storage:take', 'food', 3), true);
  assert.equal(房间.动作('p1', 'storage:take', 'food', 4), true);
  assert.equal(房间.储物状态('p1')?.总件数, 0);
  assert.equal(玩家.物品栏.槽.reduce((和, 槽) => 和 + 槽.数量, 0), 9);
});

test('储物_载具摧毁时未被查看的余货掉到地面', () => {
  const { 房间, 推进时间 } = 新建房间();
  const 玩家 = 房间.加入('p1', '甲', null);
  玩家.物品栏 = { 槽: [{ 物品id: 'food', 数量: 15 }], 修订: 1 };
  const 车 = 内部载具(房间, 'car-1');
  就位(房间, 'p1', 车.position);
  房间.动作('p1', 'enter', 'car-1');
  assert.equal(玩家.vehicleId, null, '上车编排期间不得提前提交 vehicleId');
  for (let 序 = 0; 序 < 24; 序 += 1) 房间.推进(0.05);
  assert.equal(玩家.vehicleId, 'car-1', '上车编排结束才坐进载具');
  房间.动作('p1', 'storage:open', 'car-1');
  assert.equal(房间.动作('p1', 'storage:put', 'food', 5), true);
  玩家.物品栏 = { 槽: [{ 物品id: 'food', 数量: 10 }], 修订: 2 };
  房间.动作('p1', 'storage:close');
  for (const 区域 of ['前', '后', '左', '右', '顶', '前', '后']) {
    推进时间(300);
    房间.动作('p1', 'vehicle:damage', 区域, 0.9);
  }
  assert.equal(房间.载具损伤('car-1')?.等级, '报废');
  assert.equal(玩家.物品栏.槽.reduce((和, 槽) => 和 + 槽.数量, 0), 12);
  const 掉落 = 房间.掉落物快照(玩家).filter(项 => 项.物品id === 'food');
  assert.equal(掉落.reduce((和, 项) => 和 + 项.数量, 0), 3);
});

test('车库_存车后从世界消失_取车回到车库旁', () => {
  const { 房间 } = 新建房间();
  房间.加入('p1', '甲', null);
  const 点 = 车库点位表[0];
  就位(房间, 'p1', 点);
  assert.equal(房间.动作('p1', 'garage:store', 'car-1'), true);
  const 快照 = 房间.车库快照('p1');
  assert.equal(快照.车位.length, 1);
  assert.equal(快照.车位[0].状态, '停放');
  assert.equal(房间.快照('p1').entities.some(项 => 项.id === 'car-1'), false);
  assert.equal(房间.动作('p1', 'garage:take', 'car-1'), true);
  assert.equal(房间.车库快照('p1').车位[0].状态, '世界');
  const 载具 = 内部载具(房间, 'car-1');
  assert.ok(Math.hypot(载具.position.x - 点.x, 载具.position.z - 点.z) < 30);
});

test('车库_召唤扣费且落在道路网格上', () => {
  const { 房间 } = 新建房间();
  const 玩家 = 房间.加入('p1', '甲', null);
  玩家.cash = 5000;
  const 点 = 车库点位表[0];
  就位(房间, 'p1', 点);
  房间.动作('p1', 'garage:store', 'car-1');
  const 现金前 = 玩家.cash;
  assert.equal(房间.动作('p1', 'garage:summon', 'car-1'), true);
  assert.equal(玩家.cash, 现金前 - 250);
  const 载具 = 内部载具(房间, 'car-1');
  assert.ok(Number.isFinite(载具.position.x) && Number.isFinite(载具.position.z));
  assert.equal(房间.车库快照('p1').车位[0].状态, '世界');
});

test('车库_卖车加钱且载具离场', () => {
  const { 房间 } = 新建房间();
  const 玩家 = 房间.加入('p1', '甲', null);
  const 点 = 车库点位表[0];
  就位(房间, 'p1', 点);
  房间.动作('p1', 'garage:store', 'car-1');
  const 现金前 = 玩家.cash;
  assert.equal(房间.动作('p1', 'garage:sell', 'car-1'), true);
  assert.ok(玩家.cash > 现金前);
  assert.equal(房间.车库快照('p1').车位[0].状态, '已售');
  assert.equal((房间 as unknown as { 车辆: Map<string, 载具条目> }).车辆.has('car-1'), false);
});

test('车库_非本人不能出售别人的车', () => {
  const { 房间 } = 新建房间();
  房间.加入('p1', '甲', null);
  const 乙 = 房间.加入('p2', '乙', null);
  const 点 = 车库点位表[0];
  就位(房间, 'p1', 点);
  房间.动作('p1', 'garage:store', 'car-1');
  就位(房间, 'p2', 点);
  assert.equal(乙.alive, true);
  assert.equal(房间.动作('p2', 'garage:sell', 'car-1'), false);
  assert.equal(房间.动作拒绝信息('p2')?.码, 'GARAGE_NO_VEHICLE');
});

test('改装_扣款装上并随快照下发_拆除退款', () => {
  const { 房间 } = 新建房间();
  const 玩家 = 房间.加入('p1', '甲', null);
  玩家.cash = 3000;
  const 车 = 内部载具(房间, 'car-1');
  就位(房间, 'p1', 车.position);
  const 改装前总额 = 玩家.cash + 玩家.bank;
  assert.equal(房间.动作('p1', 'mod:install', 'car-1', '轮胎'), true);
  assert.equal(玩家.cash + 玩家.bank, 改装前总额 - 400);
  assert.equal(房间.载具改装('car-1').轮胎, 1);
  const 快照 = 房间.快照('p1').room as { 载具改装?: Record<string, { 改装摘要: string }> };
  assert.ok(快照.载具改装?.['car-1']?.改装摘要.includes('轮胎1'));
  assert.equal(房间.动作('p1', 'mod:remove', 'car-1', '轮胎'), true);
  assert.equal(玩家.cash + 玩家.bank, 改装前总额 - 400 + 200);
  assert.equal(房间.载具改装('car-1').轮胎, undefined);
});

test('改装_不兼容与现金不足被拒', () => {
  const { 房间 } = 新建房间();
  const 玩家 = 房间.加入('p1', '甲', null);
  玩家.cash = 100;
  assert.equal(房间.动作('p1', 'mod:install', 'car-1', '引擎'), false);
  assert.equal(房间.动作拒绝信息('p1')?.码, 'MOD_NOT_ENOUGH_CASH');
  玩家.cash = 5000;
  assert.equal(房间.动作('p1', 'mod:install', 'bike-1', '涡轮'), false);
  assert.equal(房间.动作拒绝信息('p1')?.码, 'MOD_INCOMPATIBLE');
});

test('改装_他人车辆不可改装', () => {
  const { 房间 } = 新建房间();
  const 甲 = 房间.加入('p1', '甲', null);
  const 乙 = 房间.加入('p2', '乙', null);
  甲.cash = 20000;
  乙.cash = 20000;
  const 点 = 车库点位表[0];
  就位(房间, 'p1', 点);
  房间.动作('p1', 'garage:store', 'car-1');
  assert.equal(房间.动作('p2', 'mod:install', 'car-1', '引擎'), false);
  assert.equal(房间.动作拒绝信息('p2')?.码, 'MOD_NOT_OWNER');
});

test('保险_投保扣费_报废按免赔与上限赔付', () => {
  const { 房间 } = 新建房间();
  const 玩家 = 房间.加入('p1', '甲', null);
  玩家.cash = 5000;
  const 车 = 内部载具(房间, 'car-2');
  就位(房间, 'p1', 车.position);
  assert.equal(房间.投保载具(玩家, 'car-2'), true);
  assert.equal(玩家.cash, 5000 - Math.round(28000 * 0.04));
  车.损伤 = { 前: 1, 后: 1, 左: 1, 右: 1, 顶: 1 };
  const 赔 = 房间.车险赔付('car-2');
  assert.ok(赔 > 0);
  assert.ok(赔 <= Math.round(28000 * 0.8));
});

test('车库_存档带上车库与改装字段并能恢复', () => {
  const { 房间 } = 新建房间();
  const 玩家 = 房间.加入('p1', '甲', null);
  玩家.cash = 3000;
  const 点 = 车库点位表[0];
  就位(房间, 'p1', 点);
  房间.动作('p1', 'mod:install', 'car-1', '轮胎');
  房间.动作('p1', 'garage:store', 'car-1');
  const 存档 = 房间.存档('p1') as unknown as { 车库?: { 车位: Array<{ 载具id: string; 改装: Record<string, number> }> } };
  assert.ok(存档.车库);
  assert.equal(存档.车库?.车位[0].载具id, 'car-1');
  assert.equal(存档.车库?.车位[0].改装.轮胎, 1);
});

test('车库_登记按登记费扣款并装追踪器_重复登记被拒', () => {
  const { 房间 } = 新建房间();
  const 玩家 = 房间.加入('p1', '甲', null);
  玩家.cash = 5000;
  const 点 = 车库点位表[0];
  就位(房间, 'p1', 点);
  assert.equal(房间.动作('p1', 'garage:store', 'car-1'), true);
  const 车位 = 房间.车库快照('p1').车位[0];
  assert.equal(车位.已装追踪器, false);
  assert.ok(车位.登记费 >= 100, '登记费不低于最低值');
  assert.ok(车位.售价 > 车位.登记费, '售价应高于登记费');
  const 现金前 = 玩家.cash;
  assert.equal(房间.动作('p1', 'garage:register', 'car-1'), true);
  assert.equal(玩家.cash, 现金前 - 车位.登记费, '登记费从现金扣除');
  assert.equal(房间.车库快照('p1').车位[0].已装追踪器, true);
  assert.equal(房间.动作('p1', 'garage:register', 'car-1'), false, '重复登记必须拒绝');
});
