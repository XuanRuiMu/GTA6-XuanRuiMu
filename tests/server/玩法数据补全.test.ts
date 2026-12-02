import { test } from 'node:test';
import assert from 'node:assert/strict';
import { 世界房间 } from '../../server/world/世界房间.js';
import { 初始玩家存档 } from '../../shared/domain/玩家状态.js';
import { 玩法定义表 } from '../../shared/domain/玩法领域.js';
import { 建全部赛道, 建竞速局面, 竞速进度米, 竞速快照, 单人排位 } from '../../shared/domain/竞速领域.js';
import { 建高尔夫局面, 建球场, 洞内风 } from '../../shared/domain/高尔夫领域.js';
import { 建台球局面, 放置白球, 击球, 台球快照 } from '../../shared/domain/台球领域.js';
import { 东西道路X, 东西道路Z } from '../../shared/domain/罪恶都市世界.js';

const 台球对赌场 = 玩法定义表.台球.场地.find(场地 => 场地.价格 > 0)!;
const 传统球场 = 玩法定义表.传统高尔夫.场地[0];
const 环城 = 建全部赛道({ 大道X: 东西道路X, 街道Z: 东西道路Z }).find(赛道 => 赛道.id === '环城')!;

type 房间内部 = { 竞速会话: Map<string, { 局面: ReturnType<typeof 建竞速局面>; 赛道: typeof 环城 }> };

function 新建房间() {
  let 现在 = 2000000;
  const 房间 = new 世界房间('玩法数据测试房', () => 现在, () => 0.5);
  return { 房间, 推进时间(毫秒: number) { 现在 += 毫秒; }, 内部: 房间 as unknown as 房间内部 };
}

function 就位(房间: 世界房间, id: string, 点: { x: number; z: number }) {
  const 玩家 = 房间.玩家.get(id);
  assert.ok(玩家);
  玩家.position = { x: 点.x, y: 0, z: 点.z };
}

test('高尔夫风_同洞稳定且在最大风力以内', () => {
  const 局面 = 建高尔夫局面('国王鳄', 'p1', 1000);
  const 甲 = 洞内风(局面);
  const 乙 = 洞内风(局面);
  assert.equal(甲.风向弧度, 乙.风向弧度);
  assert.equal(甲.风力, 乙.风力);
  assert.ok(甲.风向弧度 >= 0 && 甲.风向弧度 < Math.PI * 2);
  assert.ok(甲.风力 >= 0 && 甲.风力 <= 建球场('国王鳄').参数.最大风力);
  assert.ok(Math.abs(Math.hypot(甲.向量.x, 甲.向量.z) - 甲.风力 * 建球场('国王鳄').参数.风阻系数) < 1e-9);
});

test('高尔夫风_逐洞换风且传统球场风力上限高于迷你', () => {
  const 局面 = 建高尔夫局面('海尔山', 'p1', 2000);
  const 风向 = new Set(Array.from({ length: 6 }, (_, 序) => 洞内风({ ...局面, 洞序: 序 }).风向弧度.toFixed(4)));
  assert.ok(风向.size > 1);
  assert.ok(建球场('海尔山').参数.最大风力 > 建球场('国王鳄').参数.最大风力);
});

test('高尔夫风_房间快照下发风向与风力', () => {
  const { 房间 } = 新建房间();
  房间.加入('p1', '甲', { ...初始玩家存档(), cash: 500 });
  就位(房间, 'p1', 传统球场);
  assert.equal(房间.动作('p1', 'play:start', `传统高尔夫|${传统球场.id}`), true);
  const 快照 = 房间.快照('p1').self?.玩法 as Record<string, unknown>;
  const 风向 = Number(快照.风向弧度);
  const 风力 = Number(快照.风力);
  assert.ok(Number.isFinite(风向) && 风向 >= 0 && 风向 < Math.PI * 2);
  assert.ok(Number.isFinite(风力) && 风力 >= 0);
  assert.ok(风力 <= 建球场(String(快照.球场id)).参数.最大风力);
  const 再取 = 房间.快照('p1').self?.玩法 as Record<string, unknown>;
  assert.equal(再取.风力, 快照.风力);
});

test('竞速进度_通过检查点后进度变长且不跨圈回退', () => {
  const 局面 = 建竞速局面(环城, 1000);
  const 起点进度 = 竞速进度米(局面, 环城);
  const 全检查点 = { ...局面, 检查点: 环城.检查点.length + 1, 上次位置: { x: 环城.起点.x, z: 环城.起点.z } };
  assert.ok(竞速进度米(全检查点, 环城) > 起点进度);
  assert.ok(竞速进度米(全检查点, 环城) <= 环城.单圈长度 + 1e-6);
  const 两圈 = { ...全检查点, 圈: 2 };
  assert.ok(竞速进度米(两圈, 环城) > 竞速进度米(全检查点, 环城));
});

test('竞速快照_单人默认一名参赛且没有对手差距', () => {
  const 快照 = 竞速快照(建竞速局面(环城, 1000), 环城, 1200);
  assert.equal(快照.参赛人数, 1);
  assert.equal(快照.名次, 1);
  assert.equal(快照.前车差距米, null);
  assert.equal(快照.后车差距米, null);
  assert.deepEqual(单人排位, { 参赛人数: 1, 名次: 1, 前车差距米: null, 后车差距米: null });
});

test('竞速快照_排位参数落到快照字段', () => {
  const 快照 = 竞速快照(建竞速局面(环城, 1000), 环城, 1200, { 参赛人数: 4, 名次: 2, 前车差距米: 12.5, 后车差距米: 3.4 });
  assert.equal(快照.参赛人数, 4);
  assert.equal(快照.名次, 2);
  assert.equal(快照.前车差距米, 12.5);
  assert.equal(快照.后车差距米, 3.4);
});

test('竞速名次_同赛道两人按进度排名次并给出前后车差距', () => {
  const { 房间, 内部 } = 新建房间();
  房间.加入('p1', '甲', null);
  就位(房间, 'p1', 环城.起点);
  assert.equal(房间.动作('p1', 'play:start', '竞速|竞速-环城'), true);
  const 我 = 内部.竞速会话.get('p1');
  assert.ok(我);
  内部.竞速会话.set('p2', { 局面: { ...建竞速局面(环城, 2000), 检查点: 3, 上次位置: { x: 环城.检查点[2].x, z: 环城.检查点[2].z } }, 赛道: 环城 });
  const 快照 = 房间.快照('p1').self?.玩法 as Record<string, unknown>;
  assert.equal(快照.参赛人数, 2);
  assert.equal(快照.名次, 2);
  assert.ok(Number(快照.前车差距米) > 0);
  assert.equal(快照.后车差距米, null);
});

test('台球逐杆_每次击球都在快照留下进袋空杆与犯规', () => {
  const { 房间 } = 新建房间();
  房间.加入('p1', '甲', { ...初始玩家存档(), cash: 500 });
  就位(房间, 'p1', 台球对赌场);
  assert.equal(房间.动作('p1', 'play:start', `台球|${台球对赌场.id}`), true);
  const 开局 = 房间.快照('p1').self?.玩法 as Record<string, unknown>;
  assert.equal(开局.上一杆, null);
  assert.deepEqual(开局.逐杆, []);
  assert.equal(房间.动作('p1', 'play:place', -0.8, 0), true);
  assert.equal(房间.动作('p1', 'play:shot', 0, 0.6), true);
  const 一杆后 = 房间.快照('p1').self?.玩法 as Record<string, unknown>;
  const 上一杆 = 一杆后.上一杆 as Record<string, unknown> | null;
  assert.ok(上一杆);
  assert.equal(上一杆.击球序号, 1);
  assert.equal(上一杆.手, '我');
  assert.ok(Array.isArray(上一杆.进袋));
  assert.equal(typeof 上一杆.空杆, 'boolean');
  assert.ok(Array.isArray(上一杆.犯规));
  assert.equal((一杆后.逐杆 as unknown[]).length, 1);
  for (const 项 of 上一杆.进袋 as Array<Record<string, unknown>>) {
    assert.ok(['全色', '花色', '8号', '白球'].includes(String(项.球型)));
    assert.ok(typeof 项.号 === 'number' && typeof 项.袋 === 'string');
  }
});

test('台球逐杆_空杆与首碰都记录在明细里', () => {
  const 局面 = 建台球局面('练习', '电脑', 0);
  assert.equal(放置白球(局面, -0.8, 0), true);
  const 结果 = 击球(局面, Math.PI / 2, 0.05, 10);
  assert.ok(结果);
  const 快照 = 台球快照(局面, 10);
  assert.equal(快照.上一杆?.击球序号, 1);
  assert.equal(快照.上一杆?.首碰, 结果.首碰);
  assert.deepEqual(快照.上一杆?.犯规, 结果.违例);
  assert.equal(快照.上一杆?.换手, 结果.换手);
});
