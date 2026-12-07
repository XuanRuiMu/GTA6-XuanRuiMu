import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  车库参数, 载具规格表, 取车种, 取载具规格, 空储物栏, 放入储物, 取出储物, 储物总件数, 储物总重量,
  储物格数, 规范化储物栏, 最近道路点, 车库点位表, 在车库范围内, 建车库, 登记载具, 存车, 取车, 召唤,
  登记被盗, 找回, 卖车, 裁决取用, 注册载具, 取登记费, 取售价
} from '../../shared/domain/车库领域.js';
import { 东西道路X, 东西道路Z } from '../../shared/domain/罪恶都市世界.js';

test('车库_车种规格与仓储容量按车型区分', () => {
  assert.equal(取车种('bicycle'), '摩托');
  assert.equal(取车种('boat'), '快艇');
  assert.equal(取车种('pickup'), '卡车');
  assert.ok(载具规格表.卡车.格数上限 > 载具规格表.轿车.格数上限);
  assert.ok(载具规格表.摩托.件数上限 < 载具规格表.快艇.件数上限);
  assert.equal(取载具规格('race').车种, '跑车');
});

test('储物_摩托只有一格_轿车可放多格', () => {
  const 摩托 = 载具规格表.摩托;
  const 一 = 放入储物(空储物栏(), 'food', 1, 摩托, 10);
  assert.ok(一.ok);
  const 二 = 放入储物(一.栏, 'armor', 1, 摩托, 10);
  assert.equal(二.ok, false);
  assert.equal(二.ok ? '' : 二.码, 'STORAGE_FULL_GRID');
  const 轿车 = 载具规格表.轿车;
  let 栏 = 空储物栏();
  for (const 物品 of ['food', 'armor', 'pistolAmmo']) {
    const 结果 = 放入储物(栏, 物品, 2, 轿车, 10);
    assert.ok(结果.ok);
    if (结果.ok) 栏 = 结果.栏;
  }
  assert.equal(储物格数(栏), 3);
  assert.equal(储物总件数(栏), 6);
});

test('储物_超件数与超重都被拒且给明确码', () => {
  const 轿 = 载具规格表.轿车;
  const 栏 = 空储物栏();
  const 超重 = 放入储物(栏, 'rifle', 61, 轿, 999);
  assert.equal(超重.ok, false);
  assert.equal(超重.ok ? '' : 超重.码, 'STORAGE_OVER_WEIGHT');
  const 摩托 = 载具规格表.摩托;
  const 超件 = 放入储物(栏, 'food', 摩托.件数上限 + 1, 摩托, 999);
  assert.equal(超件.ok, false);
  assert.equal(超件.ok ? '' : 超件.码, 'STORAGE_FULL_COUNT');
});

test('储物_未拥有的件数一律拒绝', () => {
  const 轿车 = 载具规格表.轿车;
  const 结果 = 放入储物(空储物栏(), 'food', 3, 轿车, 2);
  assert.equal(结果.ok, false);
  assert.equal(结果.ok ? '' : 结果.码, 'STORAGE_NOT_OWNED');
  const 零 = 放入储物(空储物栏(), 'food', 0, 轿车, 5);
  assert.equal(零.ok ? '' : 零.码, 'STORAGE_INVALID_COUNT');
});

test('储物_取出超过数量被拒_往返件数守恒', () => {
  const 轿车 = 载具规格表.轿车;
  const 存 = 放入储物(空储物栏(), 'food', 5, 轿车, 5);
  assert.ok(存.ok);
  if (!存.ok) return;
  const 超取 = 取出储物(存.栏, 'food', 6);
  assert.equal(超取.ok ? '' : 超取.码, 'STORAGE_NOT_ENOUGH');
  let 当前 = 存.栏;
  for (let 次 = 0; 次 < 5; 次 += 1) {
    const 取 = 取出储物(当前, 'food', 1);
    assert.ok(取.ok);
    if (取.ok) 当前 = 取.栏;
  }
  assert.equal(储物总件数(当前), 0);
  assert.equal(储物总重量(当前), 0);
});

test('储物_规范化按格数与载重截断', () => {
  const 摩托 = 载具规格表.摩托;
  const 栏 = 规范化储物栏({ 槽: [{ 物品id: 'food', 数量: 999 }, { 物品id: 'armor', 数量: 5 }] }, 摩托);
  assert.equal(储物格数(栏), 1);
  assert.ok(储物总件数(栏) <= 摩托.件数上限);
  assert.ok(储物总重量(栏) <= 摩托.载重上限);
});

test('车库_点位来自地点注册表锚点', () => {
  assert.ok(车库点位表.length > 0);
  const 首 = 车库点位表[0];
  assert.ok(Number.isFinite(首.x) && Number.isFinite(首.z));
  assert.equal(在车库范围内({ x: 首.x, z: 首.z }), true);
  assert.equal(在车库范围内({ x: 首.x + 1000, z: 首.z }), false);
  assert.equal(在车库范围内(null), false);
});

test('车库_召唤只能落在道路网格上且收费与冷却', () => {
  const 点 = 最近道路点(0, 0);
  assert.ok(点);
  assert.ok(东西道路X.includes(点!.x));
  assert.ok(东西道路Z.includes(点!.z));
  assert.equal(最近道路点(0, 0, 1), null);
  let 车库 = 建车库('甲');
  const 登记 = 登记载具(车库, 'car-1', 'taxi');
  assert.ok(登记.ok);
  车库 = 登记.车库;
  const 穷 = 召唤(车库, 'car-1', { x: 0, z: 0 }, 0, 1000);
  assert.equal(穷.ok ? '' : 穷.码, 'GARAGE_NOT_ENOUGH_CASH');
  const 成 = 召唤(车库, 'car-1', { x: 0, z: 0 }, 500, 1000);
  assert.ok(成.ok);
  if (成.ok) {
    assert.equal(成.车库.上次召唤At, 1000);
    assert.equal(成.数据.费用, 车库参数.召唤费);
  }
  const 冷却 = 召唤(成.ok ? 成.车库 : 车库, 'car-1', { x: 0, z: 0 }, 500, 1001);
  assert.equal(冷却.ok ? '' : 冷却.码, 'GARAGE_COOLDOWN');
});

test('车库_存车取车状态机与车位上限', () => {
  const 点 = 车库点位表[0];
  const 位置 = { x: 点.x, z: 点.z };
  let 车库 = 建车库('甲');
  const 登记 = 登记载具(车库, 'car-1', 'taxi');
  assert.ok(登记.ok);
  车库 = 登记.车库;
  const 取未存 = 取车(车库, 'car-1', 位置);
  assert.equal(取未存.ok ? '' : 取未存.码, 'GARAGE_NOT_STORED');
  const 存 = 存车(车库, 'car-1', 位置);
  assert.ok(存.ok);
  车库 = 存.车库;
  assert.equal(车库.车位[0].状态, '停放');
  const 再存 = 存车(车库, 'car-1', 位置);
  assert.equal(再存.ok ? '' : 再存.码, 'GARAGE_ALREADY_STORED');
  const 取 = 取车(车库, 'car-1', 位置);
  assert.ok(取.ok);
  if (取.ok) assert.equal(取.车库.车位[0].状态, '世界');
  const 远处 = 存车(取.ok ? 取.车库 : 车库, 'car-1', { x: 9999, z: 9999 });
  assert.equal(远处.ok ? '' : 远处.码, 'GARAGE_TOO_FAR');
  let 满库 = 建车库('乙');
  for (let 序 = 0; 序 < 车库参数.每玩家车位数; 序 += 1) {
    const 项 = 登记载具(满库, `车-${序}`, 'sedan');
    assert.ok(项.ok);
    满库 = 项.车库;
  }
  const 超 = 登记载具(满库, '多余', 'sedan');
  assert.equal(超.ok ? '' : 超.码, 'GARAGE_FULL');
});

test('车库_被盗登记与付费找回', () => {
  const 点 = 车库点位表[0];
  const 位置 = { x: 点.x, z: 点.z };
  let 车库 = 建车库('甲');
  const 登记 = 登记载具(车库, 'car-1', 'taxi');
  assert.ok(登记.ok);
  车库 = 登记.车库;
  const 盗 = 登记被盗(车库, 'car-1');
  assert.ok(盗.ok);
  车库 = 盗.车库;
  assert.equal(车库.车位[0].状态, '被盗');
  const 无钱 = 找回(车库, 'car-1', 位置, 0);
  assert.equal(无钱.ok ? '' : 无钱.码, 'GARAGE_NOT_ENOUGH_CASH');
  const 回 = 找回(车库, 'car-1', 位置, 5000);
  assert.ok(回.ok);
  if (回.ok) {
    assert.equal(回.车库.车位[0].状态, '停放');
    assert.equal(回.数据.费用, 车库参数.找回费);
  }
});

test('车库_卖车按折旧给钱', () => {
  let 车库 = 建车库('甲');
  const 登记 = 登记载具(车库, 'car-1', 'coupe');
  assert.ok(登记.ok);
  车库 = 登记.车库;
  const 卖 = 卖车(车库, 'car-1');
  assert.ok(卖.ok);
  if (卖.ok) {
    assert.equal(卖.数据.金额, Math.floor(载具规格表.跑车.车价 * 车库参数.卖车折旧比例));
    assert.equal(卖.车库.车位[0].状态, '已售');
  }
});

test('车库_多人同抢一辆车裁决确定', () => {
  const 甲 = 裁决取用([
    { 玩家id: 'b', 载具id: 'car-1', 时间: 100 },
    { 玩家id: 'a', 载具id: 'car-1', 时间: 100 },
    { 玩家id: 'c', 载具id: 'car-2', 时间: 50 }
  ]);
  assert.deepEqual(甲, [{ 载具id: 'car-1', 玩家id: 'a' }, { 载具id: 'car-2', 玩家id: 'c' }]);
  const 乙 = 裁决取用([
    { 玩家id: 'c', 载具id: 'car-2', 时间: 50 },
    { 玩家id: 'a', 载具id: 'car-1', 时间: 100 },
    { 玩家id: 'b', 载具id: 'car-1', 时间: 100 }
  ]);
  assert.deepEqual(乙, 甲);
});

test('车库_登记按车价收费并装追踪器且给出售价', () => {
  const 初 = 登记载具(建车库('p1'), 'car-1', 'coupe');
  assert.ok(初.ok);
  const 车库 = 初.ok ? 初.车库 : 建车库('p1');
  const 规格 = 取载具规格('coupe');
  const 费用 = 取登记费(规格);
  const 售价 = 取售价(规格);
  assert.ok(费用 >= 车库参数.最低登记费);
  assert.ok(费用 < 售价);
  assert.equal(注册载具(车库, 'car-1', 费用 - 1).ok, false, '现金不足应拒绝');
  const 成功 = 注册载具(车库, 'car-1', 费用);
  assert.ok(成功.ok);
  if (成功.ok) {
    assert.equal(成功.数据.费用, 费用);
    assert.equal(成功.数据.追踪器, true);
    assert.equal(成功.数据.售价, 售价);
    assert.equal(成功.车库.车位.find(车 => 车.载具id === 'car-1')?.追踪器, true);
  }
  assert.equal(注册载具(成功.ok ? 成功.车库 : 车库, 'car-1', 1e9).ok, false, '重复登记应拒绝');
  assert.equal(注册载具(建车库('p2'), 'car-1', 1e9).ok, false, '非本车库载具应拒绝');
});
