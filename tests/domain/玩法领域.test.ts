import { test } from 'node:test';
import assert from 'node:assert/strict';
import { 判定金牌 } from '../../shared/domain/挑战领域.js';
import { 玩法领域, 玩法定义表, 计算完成度 } from '../../shared/domain/玩法领域.js';
import { 建全部赛道 } from '../../shared/domain/竞速领域.js';
import { 东西道路X, 东西道路Z } from '../../shared/domain/世界路网.js';
import { 查找最近玩法场地 } from '../../client/world/js/玩法交互.js';

const 台球场 = 玩法定义表.台球.场地[0];
const 台球赌场 = 玩法定义表.台球.场地.find(场地 => 场地.价格 > 0)!;
const 钓点 = 玩法定义表.钓鱼.场地[0];

function 建玩法() {
  let 现在 = 100000;
  const 玩法 = new 玩法领域(() => 0.5);
  return { 玩法, 推进(毫秒 = 250) { 现在 += 毫秒; return 现在; }, 现在: () => 现在 };
}

test('玩法_开始需要场地存在且到场', () => {
  const { 玩法 } = 建玩法();
  assert.equal(玩法.开始('p1', '不存在的玩法', 台球场.id, { x: 台球场.x, z: 台球场.z }, 1000).ok, false);
  assert.equal(玩法.开始('p1', '台球', '不存在的场地', { x: 台球场.x, z: 台球场.z }, 1000).ok, false);
  assert.equal(玩法.开始('p1', '台球', 台球场.id, { x: 0, z: 0 }, 1000).ok, false);
  const 结果 = 玩法.开始('p1', '台球', 台球场.id, { x: 台球场.x, z: 台球场.z }, 1000);
  assert.ok(结果.ok);
  if (结果.ok) assert.equal(结果.目标, 0.5);
  assert.equal(玩法.开始('p1', '台球', 台球场.id, { x: 台球场.x, z: 台球场.z }, 1000).ok, false);
});

test('玩法_回合命中窗口与得分', () => {
  const { 玩法, 推进 } = 建玩法();
  assert.ok(玩法.开始('p1', '台球', 台球场.id, { x: 台球场.x, z: 台球场.z }, 0).ok);
  const 命中 = 玩法.动作('p1', 0.5, 推进());
  assert.ok(命中.ok);
  if (命中.ok) {
    assert.equal(命中.回合结果, '命中');
    assert.equal(命中.得分, 1);
    assert.equal(命中.回合, 1);
  }
  const 未中 = 玩法.动作('p1', 0.95, 推进());
  assert.ok(未中.ok);
  if (未中.ok) assert.equal(未中.得分, 1);
  assert.equal(玩法.动作('p1', 1.5, 推进()).ok, false);
  assert.equal(玩法.动作('p1', -0.1, 推进()).ok, false);
});

test('玩法_动作节流拒绝高频提交', () => {
  const { 玩法 } = 建玩法();
  assert.ok(玩法.开始('p1', '台球', 台球场.id, { x: 台球场.x, z: 台球场.z }, 0).ok);
  assert.ok(玩法.动作('p1', 0.5, 5000).ok);
  assert.equal(玩法.动作('p1', 0.5, 5050).ok, false);
  assert.ok(玩法.动作('p1', 0.5, 5300).ok);
});

test('玩法_回合数用尽后动作被拒绝', () => {
  const { 玩法, 推进 } = 建玩法();
  assert.ok(玩法.开始('p1', '台球', 台球场.id, { x: 台球场.x, z: 台球场.z }, 0).ok);
  for (let 索引 = 0; 索引 < 3; 索引++) assert.ok(玩法.动作('p1', 0.5, 推进()).ok);
  assert.equal(玩法.动作('p1', 0.5, 推进()).ok, false);
});

test('玩法_台球对赌胜利给现金与专注_单人不给现金', () => {
  const 赌局 = 建玩法();
  assert.ok(赌局.玩法.开始('p1', '台球', 台球赌场.id, { x: 台球赌场.x, z: 台球赌场.z }, 0).ok);
  赌局.玩法.动作('p1', 0.5, 赌局.推进());
  赌局.玩法.动作('p1', 0.5, 赌局.推进());
  赌局.玩法.动作('p1', 0.5, 赌局.推进());
  const 结算 = 赌局.玩法.结算('p1', 100);
  assert.ok(结算.ok);
  if (结算.ok) {
    assert.equal(结算.胜利, true);
    assert.equal(结算.现金, 20);
    assert.equal(结算.专注, 3);
    assert.equal(结算.玩法id, '台球');
  }
  const 单人 = 建玩法();
  assert.ok(单人.玩法.开始('p2', '台球', 台球场.id, { x: 台球场.x, z: 台球场.z }, 0).ok);
  单人.玩法.动作('p2', 0.5, 单人.推进());
  单人.玩法.动作('p2', 0.5, 单人.推进());
  单人.玩法.动作('p2', 0.5, 单人.推进());
  const 单人结算 = 单人.玩法.结算('p2', 100);
  assert.ok(单人结算.ok);
  if (单人结算.ok) assert.equal(单人结算.现金, 0);
});

test('玩法_结算后进入冷却且时间到恢复', () => {
  const { 玩法 } = 建玩法();
  assert.ok(玩法.开始('p1', '台球', 台球场.id, { x: 台球场.x, z: 台球场.z }, 0).ok);
  玩法.结算('p1', 100);
  assert.equal(玩法.开始('p1', '台球', 台球场.id, { x: 台球场.x, z: 台球场.z }, 101).ok, false);
  const 冷却毫秒 = 玩法定义表.台球.冷却毫秒;
  assert.ok(玩法.开始('p1', '台球', 台球场.id, { x: 台球场.x, z: 台球场.z }, 100 + 冷却毫秒).ok);
});

test('玩法_钓鱼已经是真实钓鱼引擎_时机动作一律拒绝', () => {
  const { 玩法, 推进 } = 建玩法();
  assert.ok(玩法.开始('p1', '钓鱼', 钓点.id, { x: 钓点.x, z: 钓点.z }, 0).ok);
  const 结果 = 玩法.动作('p1', 0.9, 推进());
  assert.equal(结果.ok, false);
  assert.equal(结果.ok === false && 结果.原因, '参数非法');
  const 结算 = 玩法.结算('p1', 100);
  assert.ok(结算.ok);
  if (结算.ok) assert.equal(结算.得分, 0);
});

test('玩法_射击靶已经是真实打靶引擎_时机动作一律拒绝', () => {
  const { 玩法, 推进 } = 建玩法();
  const 靶场 = 玩法定义表.射击靶.场地[0];
  assert.ok(玩法.开始('p1', '射击靶', 靶场.id, { x: 靶场.x, z: 靶场.z }, 0).ok);
  const 结果 = 玩法.动作('p1', 0.5, 推进());
  assert.equal(结果.ok, false);
  assert.equal(结果.ok === false && 结果.原因, '参数非法');
});

test('玩法_电子游戏已经是真实街机引擎_时机动作一律拒绝_金牌门槛是分数', () => {
  const { 玩法, 推进 } = 建玩法();
  const 街机 = 玩法定义表.电子游戏.场地[0];
  assert.ok(玩法.开始('p1', '电子游戏', 街机.id, { x: 街机.x, z: 街机.z }, 0).ok);
  const 结果 = 玩法.动作('p1', 0.5, 推进());
  assert.equal(结果.ok, false);
  assert.equal(结果.ok === false && 结果.原因, '参数非法');
  const 结算 = 玩法.结算('p1', 100);
  assert.ok(结算.ok);
  if (结算.ok) {
    assert.equal(结算.得分, 0);
    assert.equal(结算.胜利, false);
  }
  assert.equal(判定金牌('电子游戏', 300), true);
});

test('玩法_会话超时后动作无效', () => {
  const { 玩法 } = 建玩法();
  assert.ok(玩法.开始('p1', '台球', 台球场.id, { x: 台球场.x, z: 台球场.z }, 0).ok);
  assert.equal(玩法.动作('p1', 0.5, 16 * 60 * 1000).ok, false);
  assert.equal(玩法.快照('p1', 16 * 60 * 1000), null);
});

test('玩法_快照只给近似提示不给精确目标', () => {
  const { 玩法 } = 建玩法();
  assert.ok(玩法.开始('p1', '台球', 台球场.id, { x: 台球场.x, z: 台球场.z }, 1000).ok);
  const 快照 = 玩法.快照('p1', 2000);
  assert.ok(快照);
  if (快照) {
    assert.equal(快照.玩法id, '台球');
    assert.equal(快照.回合, 0);
    assert.ok(快照.目标提示 >= 0 && 快照.目标提示 <= 1);
    assert.ok(Math.abs(快照.目标提示 - 0.5) <= 0.2);
    assert.equal(快照.剩余毫秒, 15 * 60 * 1000 - 1000);
  }
});

test('完成度_分类比例与总进度', () => {
  const 明细 = 计算完成度({ 主线完成: 3, 主线总数: 5, 可选完成: 1, 可选总数: 5, 收藏完成: 0, 收藏总数: 0, 发现完成: 11, 发现总数: 33, 挑战完成: 2, 挑战总数: 8, 金牌完成: 1, 金牌总数: 2 });
  assert.equal(明细.主线, 3 / 5);
  assert.equal(明细.可选, 1 / 5);
  assert.equal(明细.收藏, 0);
  assert.equal(明细.发现, 11 / 33);
  assert.equal(明细.挑战, 2 / 8);
  assert.equal(明细.金牌, 1 / 2);
  assert.ok(明细.总 > 0 && 明细.总 < 1);
});

test('完成度_超量输入被夹取且不产生负数', () => {
  const 明细 = 计算完成度({ 主线完成: 9, 主线总数: 5, 可选完成: -3, 可选总数: 5, 收藏完成: 0, 收藏总数: 0, 发现完成: 40, 发现总数: 33, 挑战完成: 0, 挑战总数: 8, 金牌完成: 0, 金牌总数: 2 });
  assert.equal(明细.主线, 1);
  assert.equal(明细.可选, 0);
  assert.equal(明细.发现, 1);
});

test('玩法_竞速场地对齐赛道起点', () => {
  const 赛道 = 建全部赛道({ 大道X: 东西道路X, 街道Z: 东西道路Z });
  const 场地们 = 玩法定义表.竞速.场地;
  assert.deepEqual(场地们.map(场地 => [场地.id, 场地.x, 场地.z]), [['竞速-环城', 2200, 2800], ['竞速-泥地', -1800, -3000]]);
  for (const 场地 of 场地们) {
    const 匹配 = 赛道.filter(项 => 项.场地id === 场地.id);
    assert.ok(匹配.length > 0, `${场地.id} 无匹配赛道`);
    assert.ok(匹配.some(项 => Math.hypot(项.起点.x - 场地.x, 项.起点.z - 场地.z) <= 20), `${场地.id} 无 20m 内可开赛赛道`);
  }
  for (const 项 of 赛道) {
    if (项.id === '西岸') continue;
    const 场地 = 场地们.find(场 => 场.id === 项.场地id);
    assert.ok(场地, `${项.id} 缺场地`);
    assert.ok(Math.hypot(项.起点.x - 场地.x, 项.起点.z - 场地.z) <= 20, `${项.id} 起点距场地超过 20m`);
  }
});

test('玩法_四十二场地两两不重合且各自命中自身', () => {
  const 场地们 = Object.values(玩法定义表).flatMap((定义) => 定义.场地);
  assert.equal(场地们.length, 42);
  for (let 甲 = 0; 甲 < 场地们.length; 甲++) {
    for (let 乙 = 甲 + 1; 乙 < 场地们.length; 乙++) {
      const 距离 = Math.hypot(场地们[甲].x - 场地们[乙].x, 场地们[甲].z - 场地们[乙].z);
      assert.ok(距离 >= 25, `${场地们[甲].id} 与 ${场地们[乙].id} 过近：${距离.toFixed(1)}m`);
    }
  }
  for (const 场地 of 场地们) {
    const 命中 = 查找最近玩法场地({ x: 场地.x, z: 场地.z });
    assert.ok(命中, `${场地.id} 处查不到玩法场地`);
    assert.equal(命中!.场地.id, 场地.id, `${场地.id} 被 ${命中!.场地.id} 遮挡`);
  }
});
