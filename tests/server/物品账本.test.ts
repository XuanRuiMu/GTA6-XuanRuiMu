import { test } from 'node:test';
import assert from 'node:assert/strict';
import { 世界房间 } from '../../server/world/世界房间.js';
import { 初始玩家存档, 导出玩家存档 } from '../../shared/domain/玩家状态.js';
import { 建规范快照, 还原玩家存档 } from '../../server/persistence/存档库.js';
import { 已用格, 取数量, 总件数, 规范化物品栏 } from '../../shared/domain/物品栏.js';
import { 商店表 } from '../../shared/domain/商店实体.js';
import { 收购目录 } from '../../shared/domain/经济领域.js';
import { 日志实例 } from '../../shared/domain/日志.js';

const 便利店 = 商店表['BianLiDian'];
const 当铺 = 商店表['DangPu'];

function 新建房间() {
  const 房间 = new 世界房间('物品账本房', () => 4_000_000, () => 0.5, () => {});
  const 玩家 = 房间.加入('p1', '甲', { ...初始玩家存档(), cash: 20000 });
  return { 房间, 玩家 };
}

function 到店(玩家: { position: { x: number; y: number; z: number } }, 店: { x: number; z: number }) {
  玩家.position = { x: 店.x, y: 0, z: 店.z };
}

test('双记账_一次采购后背包只剩护甲与食物且卖枪不留幽灵格', () => {
  const { 房间, 玩家 } = 新建房间();
  到店(玩家, 便利店);
  assert.equal(房间.动作('p1', 'shop:buy', 'food'), true);
  assert.equal(房间.动作('p1', 'shop:buy', 'armor'), true);
  assert.equal(已用格(玩家.物品栏), 2, '食物与护甲各占一格');
  const 采购前 = 已用格(玩家.物品栏);
  到店(玩家, 当铺);
  assert.equal(房间.动作('p1', 'shop:buy', 'pistol'), true);
  assert.equal(房间.动作('p1', 'shop:buy', 'pistolAmmo'), true);
  assert.equal(房间.动作('p1', 'shop:buy', 'smg'), true);
  assert.equal(已用格(玩家.物品栏), 采购前, '枪与弹药不占背包格');
  assert.equal(取数量(玩家.物品栏, 'pistol'), 0);
  assert.equal(取数量(玩家.物品栏, 'pistolAmmo'), 0);
  assert.equal(取数量(玩家.物品栏, 'smg'), 0);
  assert.ok(玩家.weapons.pistol);
  assert.ok(玩家.weapons.smg);
  assert.equal(玩家.weapons.pistol?.reserve, 12);
  assert.equal(房间.动作('p1', 'shop:sell', 'pistol'), true);
  assert.equal(玩家.weapons.pistol, undefined);
  assert.equal(已用格(玩家.物品栏), 采购前, '卖枪后背包仍无幽灵格');
  assert.equal(取数量(玩家.物品栏, 'armor'), 1);
  assert.equal(取数量(玩家.物品栏, 'food'), 1);
});

test('双记账_背包六格占满仍能买枪与弹药', () => {
  const { 房间, 玩家 } = 新建房间();
  玩家.物品栏 = 规范化物品栏({ 槽: Array.from({ length: 6 }, (_, 序) => ({ 物品id: `占用格${序}`, 数量: 12 })) });
  assert.equal(已用格(玩家.物品栏), 6);
  到店(玩家, 当铺);
  assert.equal(房间.动作('p1', 'shop:buy', 'pistol'), true);
  assert.equal(房间.动作('p1', 'shop:buy', 'pistolAmmo'), true);
  assert.equal(已用格(玩家.物品栏), 6, '枪与弹药不额外占格');
  assert.ok(玩家.weapons.pistol);
  assert.equal(玩家.weapons.pistol?.reserve, 12);
});

test('双记账_弹药只记备弹且可以从备弹卖出', () => {
  const { 房间, 玩家 } = 新建房间();
  到店(玩家, 当铺);
  assert.equal(房间.动作('p1', 'shop:buy', 'pistol'), true);
  const 原总额 = 玩家.cash + 玩家.bank;
  assert.equal(房间.动作('p1', 'shop:buy', 'pistolAmmo'), true);
  assert.equal(玩家.weapons.pistol?.reserve, 12);
  assert.equal(取数量(玩家.物品栏, 'pistolAmmo'), 0);
  assert.equal(房间.动作('p1', 'shop:sell', 'pistolAmmo'), true);
  assert.equal(玩家.weapons.pistol?.reserve, 11);
  assert.equal(玩家.cash + 玩家.bank, 原总额 - 60 + (收购目录['pistolAmmo']?.回收价 ?? 0));
});

test('双记账_卖护甲食物与鱼都能清格入账', () => {
  const { 房间, 玩家 } = 新建房间();
  到店(玩家, 便利店);
  assert.equal(房间.动作('p1', 'shop:buy', 'armor'), true);
  assert.equal(房间.动作('p1', 'shop:buy', 'food'), true);
  玩家.物品栏 = { 槽: [...玩家.物品栏.槽, { 物品id: '旗鱼', 数量: 1 }], 修订: 玩家.物品栏.修订 + 1 };
  到店(玩家, 当铺);
  const 原总额 = 玩家.cash + 玩家.bank;
  assert.equal(房间.动作('p1', 'shop:sell', 'armor'), true);
  assert.equal(房间.动作('p1', 'shop:sell', 'food'), true);
  assert.equal(房间.动作('p1', 'shop:sell', '旗鱼'), true);
  assert.equal(已用格(玩家.物品栏), 0);
  assert.equal(玩家.cash + 玩家.bank, 原总额 + 200 + 10 + 600);
});

test('双记账_旧存档幽灵格在载入时按定义表清洗', () => {
  const 房间 = new 世界房间('幽灵格房', () => 4_000_000, () => 0.5, () => {});
  const 玩家 = 房间.加入('p9', '乙', {
    ...初始玩家存档(),
    物品栏: { 槽: [{ 物品id: 'pistol', 数量: 1 }, { 物品id: 'food', 数量: 2 }, { 物品id: 'pistolAmmo', 数量: 3 }] }
  });
  assert.equal(取数量(玩家.物品栏, 'pistol'), 0);
  assert.equal(取数量(玩家.物品栏, 'pistolAmmo'), 0);
  assert.equal(取数量(玩家.物品栏, 'food'), 2);
  assert.equal(已用格(玩家.物品栏), 1);
  const 清洗日志 = 日志实例().条目({ 模块: '背包' }).filter(项 => 项.事件 === '存档幽灵格清洗');
  assert.ok(清洗日志.length > 0);
});

test('读档_权威槽位快照不含物品栏且只读回执不动背包与现金', () => {
  const { 房间, 玩家 } = 新建房间();
  到店(玩家, 便利店);
  assert.equal(房间.动作('p1', 'shop:buy', 'food'), true);
  assert.equal(房间.动作('p1', 'shop:buy', 'food'), true);
  assert.equal(总件数(玩家.物品栏), 2);
  const 现金前 = 玩家.cash;
  const 槽位快照 = 建规范快照('p1', { ...导出玩家存档(玩家), cash: 900, 物品栏: { 槽: [] } }, 0, 4_000_000);
  assert.deepEqual(槽位快照.物品栏.槽, [], '槽位快照按服务端存档取值');
  const 结果 = 房间.查看存档槽位('p1', '1', 还原玩家存档(槽位快照));
  assert.equal(结果.ok, true);
  if (!结果.ok) return;
  assert.equal(结果.回执.权威, '服务端');
  assert.equal(结果.回执.物品栏, 0);
  assert.deepEqual(结果.回执.恢复, ['槽位快照']);
  assert.equal(总件数(玩家.物品栏), 2, '只读读档不得清空买来的货');
  assert.equal(玩家.cash, 现金前, '只读读档不得回退现金');
});

test('商店_smg与sniper能买能卖_鱼可卖', () => {
  const { 房间, 玩家 } = 新建房间();
  到店(玩家, 当铺);
  assert.equal(房间.动作('p1', 'shop:buy', 'smg'), true);
  assert.equal(房间.动作('p1', 'shop:buy', 'sniper'), true);
  assert.ok(玩家.weapons.smg);
  assert.ok(玩家.weapons.sniper);
  const 买后总额 = 玩家.cash + 玩家.bank;
  assert.equal(房间.动作('p1', 'shop:sell', 'smg'), true);
  assert.equal(房间.动作('p1', 'shop:sell', 'sniper'), true);
  assert.equal(玩家.weapons.smg, undefined);
  assert.equal(玩家.weapons.sniper, undefined);
  assert.equal(玩家.cash + 玩家.bank, 买后总额 + 1100 + 2800);
  assert.equal(Object.hasOwn(收购目录, 'smg'), true);
  assert.equal(Object.hasOwn(收购目录, 'sniper'), true);
});
