import { test } from 'node:test';
import assert from 'node:assert/strict';
import { 世界房间 } from '../../server/world/世界房间.js';
import { 初始玩家存档 } from '../../shared/domain/玩家状态.js';
import { 空物品栏, 加入物品, 取出物品, 总件数, 已用格, 取数量, 物品栏参数, 规范化物品栏, 物品栏快照 } from '../../shared/domain/物品栏.js';
import { 商店表 } from '../../shared/domain/商店实体.js';
import { 收购目录 } from '../../shared/domain/经济领域.js';

type 载具条目 = { id: string; position: { x: number; y: number; z: number }; variant: string };

function 新建房间() {
  let 现在 = 4_000_000;
  const 房间 = new 世界房间('物品栏测试房', () => 现在, () => 0.5);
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

test('物品栏_同种物品合并堆叠', () => {
  const 一 = 加入物品(空物品栏(), 'food', 3);
  assert.ok(一.ok);
  const 二 = 加入物品(一.栏, 'food', 4);
  assert.ok(二.ok);
  assert.equal(取数量(二.栏, 'food'), 7);
  assert.equal(已用格(二.栏), 1);
  assert.equal(总件数(二.栏), 7);
  assert.equal(二.栏.修订, 2);
});

test('物品栏_单格上限十二件超出即拒', () => {
  const 满 = 加入物品(空物品栏(), 'food', 12);
  assert.ok(满.ok);
  const 超 = 加入物品(满.栏, 'food', 1);
  assert.equal(超.ok, false);
  assert.equal(超.ok ? '' : 超.原因, '超出单格');
});

test('物品栏_六格占满后新物品被拒并给原因', () => {
  let 栏 = 空物品栏();
  for (const id of ['a1', 'a2', 'a3', 'a4', 'a5', 'a6']) {
    const 结果 = 加入物品(栏, id, 1);
    assert.ok(结果.ok);
    栏 = 结果.栏;
  }
  assert.equal(已用格(栏), 物品栏参数.格子上限);
  const 第七格 = 加入物品(栏, 'a7', 1);
  assert.equal(第七格.ok, false);
  assert.equal(第七格.ok ? '' : 第七格.原因, '格数已满');
  const 仍可堆叠 = 加入物品(栏, 'a1', 2);
  assert.ok(仍可堆叠.ok);
});

test('物品栏_总数上限七十二件', () => {
  let 栏 = 空物品栏();
  for (const id of ['b1', 'b2', 'b3', 'b4', 'b5', 'b6']) {
    const 结果 = 加入物品(栏, id, 12);
    assert.ok(结果.ok);
    栏 = 结果.栏;
  }
  assert.equal(总件数(栏), 物品栏参数.件数上限);
  const 再来 = 加入物品(栏, 'b1', 1);
  assert.equal(再来.ok, false);
});

test('物品栏_取出减少数量并清空空槽', () => {
  const 初 = 加入物品(空物品栏(), 'food', 5);
  assert.ok(初.ok);
  const 取 = 取出物品(初.栏, 'food', 2);
  assert.ok(取.ok);
  assert.equal(取数量(取.栏, 'food'), 3);
  const 全取 = 取出物品(取.栏, 'food', 3);
  assert.ok(全取.ok);
  assert.equal(已用格(全取.栏), 0);
  const 超额 = 取出物品(全取.栏, 'food', 1);
  assert.equal(超额.ok, false);
});

test('物品栏_非法物品与非法数量被拒', () => {
  assert.equal(加入物品(空物品栏(), '', 1).ok, false);
  assert.equal(加入物品(空物品栏(), 'x'.repeat(64), 1).ok, false);
  assert.equal(加入物品(空物品栏(), 'food', 0).ok, false);
  assert.equal(加入物品(空物品栏(), 'food', -3).ok, false);
  assert.equal(加入物品(空物品栏(), 'food', Number.NaN).ok, false);
});

test('物品栏_存档规范化会合并重复项并夹取上限', () => {
  const 栏 = 规范化物品栏({ 槽: [{ 物品id: 'food', 数量: 8 }, { 物品id: 'food', 数量: 9 }, { 物品id: '', 数量: 2 }] });
  assert.equal(已用格(栏), 1);
  assert.equal(取数量(栏, 'food'), 12);
});

test('物品栏_房间购买进背包并写快照变化', () => {
  const { 房间 } = 新建房间();
  const 玩家 = 房间.加入('p1', '甲', { ...初始玩家存档(), cash: 5000 });
  玩家.position = { x: -1851, y: 0, z: -2980 };
  assert.equal(房间.动作('p1', 'shop:buy', 'food'), true);
  const 自己 = 房间.快照('p1').self as { 物品栏?: { 总件数: number; 变化: Array<{ 物品id: string; 数量: number }> } };
  assert.equal(自己.物品栏?.总件数, 1);
  assert.equal(自己.物品栏?.变化[0]?.物品id, 'food');
  const 再读 = 房间.快照('p1').self as { 物品栏?: { 变化: unknown[] } };
  assert.deepEqual(再读.物品栏?.变化, [], '变化只在改变的下一帧下发');
  assert.equal(房间.物品栏状态('p1')?.总件数, 1);
});

test('物品栏_背包满时购买被拒且不扣钱', () => {
  const { 房间 } = 新建房间();
  const 玩家 = 房间.加入('p1', '甲', { ...初始玩家存档(), cash: 5000 });
  玩家.position = { x: -1851, y: 0, z: -2980 };
  玩家.物品栏 = { 槽: ['c1', 'c2', 'c3', 'c4', 'c5', 'c6'].map(物品id => ({ 物品id, 数量: 1 })), 修订: 1 };
  const 现金前 = 玩家.cash;
  assert.equal(房间.动作('p1', 'shop:buy', 'food'), false);
  assert.equal(玩家.cash, 现金前);
  const 拒绝 = 房间.取出事件('p1').filter(项 => 项.type === 'inventory:rejected');
  assert.equal(拒绝.length, 1);
});

test('储物_放进去再取回来且件数守恒', () => {
  const { 房间 } = 新建房间();
  const 玩家 = 房间.加入('p1', '甲', null);
  玩家.物品栏 = { 槽: [{ 物品id: 'food', 数量: 5 }], 修订: 1 };
  const 车 = 内部载具(房间, 'car-1');
  就位(房间, 'p1', 车.position);
  assert.equal(房间.动作('p1', 'storage:open', 'car-1'), true);
  assert.equal(房间.动作('p1', 'storage:put', 'food', 3), true);
  assert.equal(取数量(玩家.物品栏, 'food'), 2);
  assert.equal(房间.储物状态('p1')?.总件数, 3);
  assert.equal(房间.动作('p1', 'storage:take', 'food', 2), true);
  assert.equal(取数量(玩家.物品栏, 'food'), 4);
  assert.equal(房间.储物状态('p1')?.总件数, 1);
});

test('储物_距离太远或没打开不能取放', () => {
  const { 房间 } = 新建房间();
  const 玩家 = 房间.加入('p1', '甲', null);
  玩家.物品栏 = { 槽: [{ 物品id: 'food', 数量: 5 }], 修订: 1 };
  const 车 = 内部载具(房间, 'car-1');
  玩家.position = { x: 车.position.x + 40, y: 0, z: 车.position.z };
  assert.equal(房间.动作('p1', 'storage:open', 'car-1'), false);
  assert.equal(房间.动作('p1', 'storage:put', 'food', 1), false);
  assert.equal(取数量(玩家.物品栏, 'food'), 5);
});

test('储物_只有打开的那个人在快照里看到内容', () => {
  const { 房间 } = 新建房间();
  房间.加入('p1', '甲', null);
  房间.加入('p2', '乙', null);
  const 车 = 内部载具(房间, 'car-1');
  就位(房间, 'p1', 车.position);
  就位(房间, 'p2', 车.position);
  const 甲 = 房间.玩家.get('p1')!;
  甲.物品栏 = { 槽: [{ 物品id: 'food', 数量: 4 }], 修订: 1 };
  房间.动作('p1', 'storage:open', 'car-1');
  房间.动作('p1', 'storage:put', 'food', 2);
  const 甲视角 = 房间.快照('p1').entities.find(项 => 项.id === 'car-1');
  const 乙视角 = 房间.快照('p2').entities.find(项 => 项.id === 'car-1');
  assert.equal(甲视角?.储物?.总件数, 2);
  assert.equal(乙视角?.储物, undefined);
});

test('储物_离开载具后内容仍在', () => {
  const { 房间 } = 新建房间();
  const 玩家 = 房间.加入('p1', '甲', null);
  玩家.物品栏 = { 槽: [{ 物品id: 'food', 数量: 6 }], 修订: 1 };
  const 车 = 内部载具(房间, 'car-1');
  就位(房间, 'p1', 车.position);
  房间.动作('p1', 'enter', 'car-1');
  assert.equal(房间.玩家.get('p1')?.vehicleId, null, '上车编排期间不得提前提交 vehicleId');
  for (let 序 = 0; 序 < 24; 序 += 1) 房间.推进(0.05);
  assert.equal(房间.玩家.get('p1')?.vehicleId, 'car-1', '上车编排结束才坐进载具');
  房间.动作('p1', 'storage:open', 'car-1');
  房间.动作('p1', 'storage:put', 'food', 4);
  房间.动作('p1', 'storage:close');
  房间.动作('p1', 'exit');
  assert.equal(房间.玩家.get('p1')?.vehicleId, 'car-1', '下车编排期间仍留在车上');
  for (let 序 = 0; 序 < 24; 序 += 1) 房间.推进(0.05);
  assert.equal(房间.玩家.get('p1')?.vehicleId, null, '下车编排结束才提交 vehicleId=null');
  就位(房间, 'p1', 内部载具(房间, 'car-1').position);
  房间.动作('p1', 'storage:open', 'car-1');
  assert.equal(房间.储物状态('p1')?.总件数, 4);
});

test('储物_载具报废把货物转到玩家背包_装不下留在车里', () => {
  const { 房间, 推进时间 } = 新建房间();
  const 玩家 = 房间.加入('p1', '甲', null);
  玩家.物品栏 = { 槽: [{ 物品id: 'food', 数量: 10 }], 修订: 1 };
  const 车 = 内部载具(房间, 'car-1');
  就位(房间, 'p1', 车.position);
  房间.动作('p1', 'enter', 'car-1');
  assert.equal(房间.玩家.get('p1')?.vehicleId, null, '上车编排期间不得提前提交 vehicleId');
  for (let 序 = 0; 序 < 24; 序 += 1) 房间.推进(0.05);
  assert.equal(房间.玩家.get('p1')?.vehicleId, 'car-1', '上车编排结束才坐进载具');
  房间.动作('p1', 'storage:open', 'car-1');
  房间.动作('p1', 'storage:put', 'food', 5);
  玩家.物品栏 = { 槽: [{ 物品id: 'food', 数量: 10 }], 修订: 5 };
  for (const 区域 of ['前', '后', '左', '右', '顶', '前', '后']) {
    推进时间(300);
    房间.动作('p1', 'vehicle:damage', 区域, 0.9);
  }
  assert.equal(房间.载具损伤('car-1')?.等级, '报废');
  assert.equal(取数量(玩家.物品栏, 'food'), 12, '背包单格上限十二件');
  assert.equal(房间.储物状态('p1')?.总件数, 3, '装不下的留在车斗里');
});

test('双持_只有手枪与冲锋枪可装备副手', () => {
  const { 房间 } = 新建房间();
  const 玩家 = 房间.加入('p1', '甲', null);
  玩家.weapons.pistol = { magazine: 12, reserve: 48 };
  玩家.weapons.rifle = { magazine: 30, reserve: 90 };
  玩家.weapon = 'pistol';
  assert.equal(房间.动作('p1', 'offhand:equip', 'pistol'), true);
  assert.equal(玩家.副手?.武器id, 'pistol');
  玩家.weapon = 'rifle';
  assert.equal(房间.动作('p1', 'offhand:equip', 'rifle'), false);
  const 快照 = 房间.快照('p1').self as { 副手?: { 武器id: string; magazine: number } | null };
  assert.equal(快照.副手?.武器id, 'pistol', '换主武器后副手槽仍在，只是不再交替');
});

test('双持_开火交替使用两把且各自扣弹', () => {
  const { 房间, 推进时间 } = 新建房间();
  const 玩家 = 房间.加入('p1', '甲', null);
  玩家.weapons.pistol = { magazine: 12, reserve: 48 };
  玩家.weapon = 'pistol';
  房间.动作('p1', 'offhand:equip', 'pistol');
  const 副手弹匣起 = 玩家.副手!.magazine;
  const 主弹匣起 = 玩家.weapons.pistol!.magazine;
  推进时间(400);
  assert.equal(房间.动作('p1', 'fire'), true);
  const 第一枪 = { 主: 玩家.weapons.pistol!.magazine, 副: 玩家.副手!.magazine };
  推进时间(400);
  assert.equal(房间.动作('p1', 'fire'), true);
  const 第二枪 = { 主: 玩家.weapons.pistol!.magazine, 副: 玩家.副手!.magazine };
  assert.ok(第一枪.主 !== 第二枪.主 || 第一枪.副 !== 第二枪.副);
  assert.equal(主弹匣起 + 副手弹匣起 - (第二枪.主 + 第二枪.副), 2);
});

test('双持_副手弹药耗尽后自动回到主手并留事件', () => {
  const { 房间, 推进时间 } = 新建房间();
  const 玩家 = 房间.加入('p1', '甲', null);
  玩家.weapons.pistol = { magazine: 60, reserve: 60 };
  玩家.weapon = 'pistol';
  房间.动作('p1', 'offhand:equip', 'pistol');
  玩家.副手!.magazine = 1;
  for (let 次 = 0; 次 < 6 && (玩家.副手?.magazine ?? 0) > 0; 次++) {
    推进时间(400);
    房间.动作('p1', 'fire');
  }
  assert.equal(玩家.副手?.magazine, 0);
  const 事件 = 房间.取出事件('p1').filter(项 => 项.type === 'weapon:offhandEmptied');
  assert.equal(事件.length, 1);
});

test('双持_换手与丢弃副手都有事件', () => {
  const { 房间 } = 新建房间();
  const 玩家 = 房间.加入('p1', '甲', null);
  玩家.weapons.pistol = { magazine: 12, reserve: 48 };
  玩家.weapon = 'pistol';
  房间.动作('p1', 'offhand:equip', 'pistol');
  房间.取出事件('p1');
  assert.equal(房间.动作('p1', 'offhand:swap'), true);
  assert.equal(房间.动作('p1', 'offhand:drop'), true);
  assert.equal(玩家.副手, null);
  const 事件 = 房间.取出事件('p1').filter(项 => 项.type === 'weapon:offhandSwapped' || 项.type === 'weapon:offhandDropped');
  assert.equal(事件.length, 2);
});

test('双持_副手弹药进存档且重连后还在', () => {
  const { 房间 } = 新建房间();
  const 玩家 = 房间.加入('p1', '甲', null);
  玩家.weapons.pistol = { magazine: 12, reserve: 48 };
  玩家.weapon = 'pistol';
  房间.动作('p1', 'offhand:equip', 'pistol');
  玩家.副手!.magazine = 7;
  const 存档 = 房间.存档('p1')!;
  assert.equal(存档.副手?.magazine, 7);
  房间.离开('p1');
  const 回来 = 房间.加入('p1', '甲', 存档);
  assert.equal(回来.副手?.武器id, 'pistol');
  assert.equal(回来.副手?.magazine, 7);
});

test('双持_物品栏与副手都不撑大快照', () => {
  const 空 = 物品栏快照(空物品栏());
  const 满栏 = 规范化物品栏({ 槽: Array.from({ length: 6 }, (_, 序) => ({ 物品id: `物品${序}`, 数量: 12 })) });
  const 满快照 = 物品栏快照(满栏, [{ 物品id: '物品0', 数量: 1, 种类: '增' }]);
  const 空字节 = Buffer.byteLength(JSON.stringify(空), 'utf8');
  const 满字节 = Buffer.byteLength(JSON.stringify(满快照), 'utf8');
  assert.ok(满字节 - 空字节 < 160);
  assert.ok(满字节 < 320);
  assert.equal(满快照.总件数, 72);
});

test('储物_没打开时关闭返回失败', () => {
  const { 房间 } = 新建房间();
  房间.加入('p1', '甲', null);
  const 车 = 内部载具(房间, 'car-1');
  就位(房间, 'p1', 车.position);
  assert.equal(房间.动作('p1', 'storage:close'), false);
  房间.动作('p1', 'storage:open', 'car-1');
  assert.equal(房间.动作('p1', 'storage:close'), true);
  assert.equal(房间.储物状态('p1'), null);
});

test('储物_背包没有那么多件就放不进去', () => {
  const { 房间 } = 新建房间();
  const 玩家 = 房间.加入('p1', '甲', null);
  玩家.物品栏 = { 槽: [{ 物品id: 'food', 数量: 2 }], 修订: 1 };
  const 车 = 内部载具(房间, 'car-1');
  就位(房间, 'p1', 车.position);
  房间.动作('p1', 'storage:open', 'car-1');
  assert.equal(房间.动作('p1', 'storage:put', 'food', 3), false);
  assert.equal(房间.动作('p1', 'storage:put', 'food', 0), false);
  assert.equal(房间.动作('p1', 'storage:put', 'food', '多'), false);
  assert.equal(取数量(玩家.物品栏, 'food'), 2);
});

test('储物_车斗装满六格后拒绝并记事件', () => {
  const { 房间 } = 新建房间();
  const 玩家 = 房间.加入('p1', '甲', null);
  玩家.物品栏 = { 槽: ['s1', 's2', 's3', 's4', 's5', 's6', 's7'].map(物品id => ({ 物品id, 数量: 1 })), 修订: 1 };
  const 车 = 内部载具(房间, 'car-1');
  就位(房间, 'p1', 车.position);
  房间.动作('p1', 'storage:open', 'car-1');
  for (const 物品 of ['s1', 's2', 's3', 's4', 's5', 's6']) assert.equal(房间.动作('p1', 'storage:put', 物品, 1), true);
  assert.equal(房间.动作('p1', 'storage:put', 's7', 1), false);
  const 拒绝 = 房间.取出事件('p1').filter(项 => 项.type === 'storage:rejected');
  assert.equal(拒绝.length, 1);
});

test('双持_没有副手时换手与丢弃被拒', () => {
  const { 房间 } = 新建房间();
  房间.加入('p1', '甲', null);
  assert.equal(房间.动作('p1', 'offhand:swap'), false);
  assert.equal(房间.动作('p1', 'offhand:drop'), false);
});

test('双持_副手装填从自己备弹里补', () => {
  const { 房间, 推进时间 } = 新建房间();
  const 玩家 = 房间.加入('p1', '甲', null);
  玩家.weapons.pistol = { magazine: 12, reserve: 48 };
  玩家.weapon = 'pistol';
  房间.动作('p1', 'offhand:equip', 'pistol');
  玩家.副手!.magazine = 3;
  玩家.副手!.reserve = 10;
  推进时间(400);
  const 用了 = (房间 as unknown as { 武器: { 副手装填(a: unknown, b: number, c: unknown[]): boolean } }).武器.副手装填(玩家, 400_400, []);
  assert.equal(用了, true);
  assert.equal(玩家.副手?.magazine, 12);
  assert.equal(玩家.副手?.reserve, 1);
});

test('双持_没备弹时副手装填失败', () => {
  const { 房间 } = 新建房间();
  const 玩家 = 房间.加入('p1', '甲', null);
  玩家.weapons.pistol = { magazine: 12, reserve: 48 };
  玩家.weapon = 'pistol';
  房间.动作('p1', 'offhand:equip', 'pistol');
  玩家.副手!.magazine = 2;
  玩家.副手!.reserve = 0;
  assert.equal((房间 as unknown as { 武器: { 副手装填(a: unknown, b: number, c: unknown[]): boolean } }).武器.副手装填(玩家, 9_999_999, []), false);
});

test('双持_丢弃后再装备可以重新拿起', () => {
  const { 房间 } = 新建房间();
  const 玩家 = 房间.加入('p1', '甲', null);
  玩家.weapons.pistol = { magazine: 12, reserve: 48 };
  玩家.weapon = 'pistol';
  房间.动作('p1', 'offhand:equip', 'pistol');
  房间.动作('p1', 'offhand:drop');
  玩家.weapons.pistol.magazine = 12;
  assert.equal(房间.动作('p1', 'offhand:equip', 'pistol'), true);
  assert.equal(玩家.副手?.武器id, 'pistol');
});

test('双持_没有主武器时装备副手被拒', () => {
  const { 房间 } = 新建房间();
  const 玩家 = 房间.加入('p1', '甲', null);
  玩家.weapons.smg = { magazine: 30, reserve: 60 };
  玩家.weapon = 'fists';
  assert.equal(房间.动作('p1', 'offhand:equip', 'smg'), false);
  玩家.weapon = 'smg';
  assert.equal(房间.动作('p1', 'offhand:equip', 'smg'), true);
});

test('双持_物品栏与副手字段在快照里都是可选且体积小', () => {
  const { 房间 } = 新建房间();
  const 玩家 = 房间.加入('p1', '甲', null);
  玩家.weapons.pistol = { magazine: 12, reserve: 48 };
  玩家.weapon = 'pistol';
  房间.动作('p1', 'offhand:equip', 'pistol');
  const 自己 = 房间.快照('p1').self as { 物品栏?: unknown; 副手?: unknown };
  assert.ok(自己.物品栏 !== undefined);
  assert.ok(自己.副手 !== undefined);
  const 无副手 = 房间.加入('p2', '乙', null);
  无副手.weapon = 'fists';
  const 乙自己 = 房间.快照('p2').self as { 副手?: unknown };
  assert.equal(乙自己.副手, null);
});

test('当铺卖出_背包里的赃物袋能真成交并清格', () => {
  const { 房间 } = 新建房间();
  const 甲 = 房间.加入('a', '甲', null);
  const 当铺 = 商店表.DangPu;
  assert.ok(当铺);
  甲.position = { x: 当铺.x, y: 0, z: 当铺.z };
  甲.cash = 40;
  甲.物品栏 = 规范化物品栏({ 槽: [{ 物品id: '赃物袋', 数量: 1 }] });
  assert.equal(房间.动作('a', 'shop:sell', '赃物袋'), true, '当铺必须能收赃物袋');
  assert.equal(甲.cash, 40 + (收购目录['赃物袋']?.回收价 ?? 0));
  assert.equal(取数量(甲.物品栏, '赃物袋'), 0, '卖出后背包不留赃物');
  const 现金 = 房间.取出事件('a').find(项 => 项.type === 'economy:cashChanged');
  assert.equal(现金?.payload?.delta, 收购目录['赃物袋']?.回收价);
});

test('当铺卖出_背包没有的赃物袋仍被拒', () => {
  const { 房间 } = 新建房间();
  const 甲 = 房间.加入('a', '甲', null);
  const 当铺 = 商店表.DangPu;
  甲.position = { x: 当铺.x, y: 0, z: 当铺.z };
  const 原现金 = 甲.cash;
  assert.equal(房间.动作('a', 'shop:sell', '赃物袋'), false);
  assert.equal(甲.cash, 原现金, '卖不出去就不能加钱');
});
