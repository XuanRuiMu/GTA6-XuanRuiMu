import test from 'node:test';
import assert from 'node:assert/strict';
import { 口袋现金上限, 规范账户, 入账, 扣款, 存入银行, 取出到口袋, 口袋取款上限, 死亡掉落, 被抢, 支付 } from '../../shared/domain/经济领域.js';
import { 从存档创建玩家 } from '../../shared/domain/玩家状态.js';

test('现金分层_口袋超过上限时截断并把溢出计入银行', () => {
  const 账户 = 规范账户(15000, 200);
  assert.equal(账户.现金, 口袋现金上限);
  assert.equal(账户.银行, 200 + 5001);
  assert.equal(账户.现金 + 账户.银行, 15200);
});

test('现金分层_非法输入一律归零且不产生负数', () => {
  assert.deepEqual(规范账户(Number.NaN, -50), { 现金: 0, 银行: 0 });
  assert.deepEqual(规范账户(-10, '300'), { 现金: 0, 银行: 0 });
  assert.deepEqual(规范账户(12.7, 0.4), { 现金: 12, 银行: 0 });
});

test('现金分层_入账先填满口袋再自动进入BuckMe', () => {
  const 少 = 入账({ 现金: 500, 银行: 2000 }, 300);
  assert.deepEqual(少, { 现金: 800, 银行: 2000 });
  const 多 = 入账({ 现金: 500, 银行: 2000 }, 12000);
  assert.deepEqual(多, { 现金: 9999, 银行: 2000 + 2501 });
  const 满 = 入账({ 现金: 9999, 银行: 100 }, 500);
  assert.deepEqual(满, { 现金: 9999, 银行: 600 });
});

test('现金分层_收款不丢钱且总额守恒', () => {
  for (const 起始 of [{ 现金: 0, 银行: 0 }, { 现金: 9999, 银行: 0 }, { 现金: 640, 银行: 50000 }]) {
    for (const 金额 of [1, 99, 359, 1000, 99999]) {
      const 结果 = 入账(起始, 金额);
      assert.equal(结果.现金 + 结果.银行, 起始.现金 + 起始.银行 + 金额);
      assert.ok(结果.现金 <= 口袋现金上限);
    }
  }
});

test('现金分层_支付先扣随身现金再扣BuckMe', () => {
  assert.deepEqual(扣款({ 现金: 500, 银行: 5000 }, 200), { 现金: 300, 银行: 5000 });
  assert.deepEqual(扣款({ 现金: 500, 银行: 5000 }, 800), { 现金: 0, 银行: 4700 });
  assert.deepEqual(支付({ 现金: 999, 银行: 1 }, 1000), { 现金: 0, 银行: 0 });
  assert.equal(扣款({ 现金: 500, 银行: 5000 }, 5501), null);
  assert.equal(扣款({ 现金: 500, 银行: 5000 }, 0), null);
});

test('现金分层_取现受口袋上限约束', () => {
  assert.deepEqual(取出到口袋({ 现金: 200, 银行: 5000 }, 500), { 现金: 700, 银行: 4500 });
  assert.equal(取出到口袋({ 现金: 9900, 银行: 5000 }, 600), null);
  assert.equal(取出到口袋({ 现金: 9999, 银行: 5000 }, 1), null);
  assert.deepEqual(取出到口袋({ 现金: 500, 银行: 20000 }, 9499), { 现金: 9999, 银行: 10501 });
  assert.equal(取出到口袋({ 现金: 0, 银行: 100 }, 200), null);
  assert.equal(口袋取款上限({ 现金: 700, 银行: 20000 }), 9299);
  assert.equal(口袋取款上限({ 现金: 0, 银行: 120 }), 120);
});

test('现金分层_存现只能存口袋里的钱', () => {
  assert.deepEqual(存入银行({ 现金: 800, 银行: 200 }, 300), { 现金: 500, 银行: 500 });
  assert.equal(存入银行({ 现金: 300, 银行: 0 }, 400), null);
  assert.equal(存入银行({ 现金: 0, 银行: 0 }, 1), null);
});

test('现金分层_死亡掉落只扣随身现金并按比例留下余额', () => {
  const 结果 = 死亡掉落({ 现金: 800, 银行: 4000 });
  assert.equal(结果.掉落, 80);
  assert.deepEqual(结果.账户, { 现金: 720, 银行: 4000 });
  const 全损 = 死亡掉落({ 现金: 300, 银行: 0 }, 2);
  assert.equal(全损.掉落, 300);
  assert.equal(全损.账户.现金, 0);
  const 零比例 = 死亡掉落({ 现金: 300, 银行: 0 }, 0);
  assert.equal(零比例.掉落, 0);
  assert.equal(零比例.账户.现金, 300);
});

test('现金分层_被抢只抢随身现金不碰BuckMe', () => {
  assert.deepEqual(被抢({ 现金: 400, 银行: 9000 }, 250), { 账户: { 现金: 150, 银行: 9000 }, 被抢: 250 });
  assert.deepEqual(被抢({ 现金: 100, 银行: 9000 }, 500), { 账户: { 现金: 0, 银行: 9000 }, 被抢: 100 });
  assert.deepEqual(被抢({ 现金: 0, 银行: 9000 }, 500), { 账户: { 现金: 0, 银行: 9000 }, 被抢: 0 });
});

test('现金分层_服务端奖励与存档金额经规范账户后仍守恒', () => {
  const 存档 = { cash: 12000, bank: 500 };
  const 账户 = 规范账户(存档.cash, 存档.bank);
  assert.equal(账户.现金, 口袋现金上限);
  assert.equal(账户.银行, 500 + 12000 - 口袋现金上限);
  assert.equal(账户.现金 + 账户.银行, 存档.cash + 存档.bank);
  const 玩家 = 从存档创建玩家('p1', '测试', 存档);
  assert.equal(玩家.cash, 12000);
  assert.equal(玩家.bank, 500);
});

test('现金分层_缺少识别字段的旧存档仍能加载', () => {
  const 玩家 = 从存档创建玩家('p2', '测试', { cash: 10, bank: 0, health: 100, wantedLevel: 1, wantedHeat: 20, weapons: {}, currentWeapon: 'fists', missionProgress: {}, character: 'jason' });
  assert.deepEqual(玩家.通缉识别, { 外貌: 0, 车辆: 0, 武器: 0, 同伙: 0, 监控: 0, 云监控: 0 });
});
