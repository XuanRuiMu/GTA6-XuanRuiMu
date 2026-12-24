import { test } from 'node:test';
import assert from 'node:assert/strict';
import { 世界房间 } from '../../server/world/世界房间.js';
import { 初始玩家存档 } from '../../shared/domain/玩家状态.js';
import { 商店表, 商店顺序, 商店库存领域 } from '../../shared/domain/商店实体.js';
import { 动物领域 } from '../../shared/domain/动物领域.js';
import { 自拟任务定义表 } from '../../shared/domain/任务领域.js';
import { 按类型取锚点 } from '../../shared/domain/地点注册表.js';

test('商店_五家店改成驼峰编号且顺序稳定', () => {
  assert.deepEqual([...商店顺序], ['BianLiDian', 'DangPu', 'ZhuBaoDian', 'XiaoYinHang', 'DaJinKu']);
  for (const id of 商店顺序) assert.ok(商店表[id], `缺少商店 ${id}`);
  assert.equal(商店顺序.some(id => id.includes('-')), false);
});

test('商店_便利店与当铺货架不同', () => {
  const 便利店 = 商店表['BianLiDian'];
  const 当铺 = 商店表['DangPu'];
  assert.ok(便利店.货架.商品.includes('food'));
  assert.equal(便利店.货架.商品.includes('pistol'), false);
  assert.ok(当铺.货架.商品.includes('pistol'));
  assert.equal(当铺.货架.商品.includes('food'), false);
});

test('商店_库存初始值来自货架定义', () => {
  const 库存 = new 商店库存领域();
  const 条目 = 库存.条目('BianLiDian', '甲');
  assert.deepEqual(条目.map(项 => 项.id).sort(), ['armor', 'food', 'pistolAmmo']);
  const 食物 = 条目.find(项 => 项.id === 'food')!;
  assert.equal(食物.剩余, 12);
  assert.equal(食物.限购, 3);
  assert.equal(食物.已购, 0);
  assert.equal(食物.可购买, true);
});

test('商店_不在货架与缺货与超限都有原因', () => {
  const 库存 = new 商店库存领域();
  assert.equal(库存.可购买('BianLiDian', '甲', 'shotgun').reason, '不在货架');
  assert.equal(库存.可购买('DaJinKu', '甲', 'food').reason, '不在货架');
  for (let 次 = 0; 次 < 3; 次++) assert.equal(库存.结算('BianLiDian', '甲', 'food'), true);
  assert.equal(库存.可购买('BianLiDian', '甲', 'food').reason, '超过限购');
  assert.equal(库存.结算('BianLiDian', '甲', 'food'), false);
});

test('商店_限购按玩家分别计算', () => {
  const 库存 = new 商店库存领域();
  for (let 次 = 0; 次 < 3; 次++) assert.equal(库存.结算('BianLiDian', '甲', 'food'), true);
  assert.equal(库存.可购买('BianLiDian', '乙', 'food').ok, true);
  assert.equal(库存.结算('BianLiDian', '乙', 'food'), true);
  const 乙条目 = 库存.条目('BianLiDian', '乙').find(项 => 项.id === 'food')!;
  assert.equal(乙条目.已购, 1);
  assert.equal(乙条目.剩余, 8);
});

function 新房间() {
  const 房间 = new 世界房间('库存房', () => 1_700_000_000_000);
  const 甲 = 房间.加入('a', '甲', { ...初始玩家存档(), cash: 5000 });
  return { 房间, 甲 };
}

test('房间_便利店买食物扣库存与限购', () => {
  const { 房间, 甲 } = 新房间();
  甲.position = { x: 商店表['BianLiDian'].x, y: 0, z: 商店表['BianLiDian'].z };
  assert.equal(房间.动作('a', 'shop:buy', 'food'), true);
  const 条目 = 房间.快照('a').room?.商店库存 as Record<string, Array<{ id: string; 剩余: number; 已购: number }>>;
  assert.equal(条目.BianLiDian.find(项 => 项.id === 'food')?.剩余, 11);
  assert.equal(条目.BianLiDian.find(项 => 项.id === 'food')?.已购, 1);
  assert.equal(甲.cash, 4975);
});

test('房间_便利店不卖枪_当铺卖枪', () => {
  const { 房间, 甲 } = 新房间();
  甲.position = { x: 商店表['BianLiDian'].x, y: 0, z: 商店表['BianLiDian'].z };
  assert.equal(房间.动作('a', 'shop:buy', 'shotgun'), false);
  assert.equal(甲.cash, 5000);
  甲.position = { x: 商店表['DangPu'].x, y: 0, z: 商店表['DangPu'].z };
  assert.equal(房间.动作('a', 'shop:buy', 'shotgun'), true);
  assert.equal(甲.weapons.shotgun !== undefined, true);
  assert.equal(甲.cash, 3200);
});

test('房间_限购到顶后拒绝且不扣钱', () => {
  const { 房间, 甲 } = 新房间();
  甲.position = { x: 商店表['DangPu'].x, y: 0, z: 商店表['DangPu'].z };
  assert.equal(商店表['DangPu'].货架.限购['armor'], 1);
  assert.equal(房间.动作('a', 'shop:buy', 'armor'), true);
  assert.equal(房间.动作('a', 'shop:buy', 'armor'), false, '护甲每人限购 1');
  assert.equal(甲.cash, 4300);
  assert.equal(房间.动作('a', 'shop:buy', 'shotgun'), true);
  assert.equal(房间.动作('a', 'shop:buy', 'shotgun'), false, '已持有霰弹枪');
});

test('房间_库存耗尽后买不到', () => {
  const { 房间, 甲 } = 新房间();
  甲.position = { x: 商店表['DangPu'].x, y: 0, z: 商店表['DangPu'].z };
  const 库存 = (房间 as unknown as { 商店库存: 商店库存领域 }).商店库存;
  const 架 = 库存.条目('DangPu', 'a').find(项 => 项.id === 'pistolAmmo')!;
  assert.equal(架.剩余, 10);
  for (let 次 = 0; 次 < 10; 次++) {
    甲.weapons.pistol = { magazine: 12, reserve: 12 };
    assert.equal(房间.动作('a', 'shop:buy', 'pistolAmmo'), true);
  }
  甲.weapons.pistol = { magazine: 12, reserve: 12 };
  assert.equal(房间.动作('a', 'shop:buy', 'pistolAmmo'), false);
  assert.equal(库存.可购买('DangPu', 'a', 'pistolAmmo').reason, '缺货');
});

test('快照_只下发有货商店的库存条目', () => {
  const { 房间 } = 新房间();
  const 库存 = 房间.快照('a').room?.商店库存 as Record<string, unknown>;
  assert.deepEqual(Object.keys(库存).sort(), ['BianLiDian', 'CanTing01', 'DangPu', 'ErShouDian01', 'JiaYouZhan01', 'JiuLeiDian01']);
  assert.equal(Object.hasOwn(库存, 'DaJinKu'), false);
});

test('动物_房间快照含两只猫一只狗', () => {
  const { 房间 } = 新房间();
  const 列表 = 房间.快照('a').room?.动物 as Array<{ id: string; 类型: string; 名称键: string; position: { x: number; z: number }; 可抚摸: boolean }>;
  assert.equal(列表.length, 3);
  assert.deepEqual(列表.map(项 => 项.id).sort(), ['cat-1', 'cat-ghost', 'dog-1']);
  const 狗 = 列表.find(项 => 项.id === 'dog-1')!;
  assert.equal(狗.类型, '狗');
  assert.equal(狗.名称键, '经济.动物.狗');
  assert.equal(狗.可抚摸, true);
  assert.ok(Number.isFinite(狗.position.x) && Number.isFinite(狗.position.z));
});

test('动物_狗可以抚摸并给专注', () => {
  const { 房间, 甲 } = 新房间();
  const 狗 = (房间.快照('a').room?.动物 as Array<{ id: string; position: { x: number; z: number } }>).find(项 => 项.id === 'dog-1');
  assert.ok(狗);
  甲.position = { x: 狗.position.x, y: 0, z: 狗.position.z };
  assert.equal(房间.动作('a', 'animal:interact', 'dog-1'), true);
  assert.ok(甲.专注值 > 0);
  const 事件 = 房间.取出事件('a').filter(项 => 项.type === 'animal:interacted');
  assert.equal(事件.length, 1);
  assert.equal(事件[0]?.payload?.focusReward, 10);
});

test('动物_距离过远与冷却拒绝互动', () => {
  const { 房间, 甲 } = 新房间();
  const 狗 = (房间.快照('a').room?.动物 as Array<{ id: string; position: { x: number; z: number } }>).find(项 => 项.id === 'dog-1');
  assert.ok(狗);
  甲.position = { x: 0, y: 0, z: 0 };
  assert.equal(房间.动作('a', 'animal:interact', 'dog-1'), false);
  甲.position = { x: 狗.position.x, y: 0, z: 狗.position.z };
  assert.equal(房间.动作('a', 'animal:interact', 'dog-1'), true);
  assert.equal(房间.动作('a', 'animal:interact', 'dog-1'), false, '冷却中');
});

test('动物_枪声让范围内猫狗受惊', () => {
  const 领域 = new 动物领域();
  领域.创建('cat-1', { x: 0, y: 0, z: 0 });
  领域.创建('dog-1', { x: 10, y: 0, z: 0 }, { 类型: '狗', 友好: true });
  const 受影响 = 领域.枪声({ x: 0, y: 0, z: 0 }, 20);
  assert.deepEqual(受影响.sort(), ['cat-1', 'dog-1']);
  const 快照 = 领域.快照();
  assert.ok(快照.every(项 => 项.当前 === 'flee'));
});

test('动物_安抚后状态随时间恢复', () => {
  const 领域 = new 动物领域();
  领域.创建('dog-1', { x: 0, y: 0, z: 0 }, { 类型: '狗', 友好: true });
  assert.equal(领域.互动('dog-1', 'pet').ok, true);
  assert.equal(领域.快照()[0]?.当前, 'petted');
  领域.推进(4);
  assert.equal(领域.快照()[0]?.当前, 'idle');
});

test('任务_抢劫任务的商店编号全部存在', () => {
  for (const 任务 of Object.values(自拟任务定义表)) {
    for (const 目标 of 任务.objectives) {
      if (目标.type !== '抢劫') continue;
      assert.ok(商店表[目标.shopId], `${任务.id} 引用了不存在的商店 ${目标.shopId}`);
    }
  }
});

test('地点_按类型取锚点用新商店编号', () => {
  const 便利店 = 按类型取锚点('便利店');
  assert.ok(便利店.length > 0);
  assert.equal(便利店[0]?.来源注册表, '商店表:BianLiDian');
  assert.equal(按类型取锚点('珠宝店')[0]?.来源注册表, '商店表:ZhuBaoDian');
});
