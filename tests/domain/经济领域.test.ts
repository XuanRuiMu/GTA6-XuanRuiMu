import test from 'node:test';
import assert from 'node:assert/strict';
import {
  口袋现金上限, 存取参数, 规范账户, 入账, 扣款, 存入银行, 取出到口袋,
  口袋可收, 口袋取款上限, 死亡掉落, 被抢, 计算重玩奖励, 经济领域
} from '../../shared/domain/经济领域.js';
import { 买价文本 } from '../../client/ui/经济界面.js';

test('经济领域_口袋上限是9999且玩家可见金额带千分位', () => {
  assert.equal(口袋现金上限, 9999);
  assert.equal(买价文本(口袋现金上限), '$9,999');
});

test('经济领域_彩蛋奖励四档金额都能全额进袋不再被上限截断', () => {
  for (const 奖励 of [1200, 35, 5000, 6250]) {
    assert.deepEqual(入账({ 现金: 0, 银行: 0 }, 奖励), { 现金: 奖励, 银行: 0 });
  }
});

test('经济领域_恰好9999可入账而10000把溢出部分自动计入BuckMe', () => {
  assert.deepEqual(入账({ 现金: 0, 银行: 0 }, 9999), { 现金: 9999, 银行: 0 });
  const 超出 = 入账({ 现金: 0, 银行: 0 }, 10000);
  assert.deepEqual(超出, { 现金: 9999, 银行: 1 });
  assert.equal(超出.现金 + 超出.银行, 10000);
});

test('经济领域_取现恰好9999成功而10000超出口袋被拒', () => {
  assert.deepEqual(取出到口袋({ 现金: 0, 银行: 20000 }, 9999), { 现金: 9999, 银行: 10001 });
  assert.equal(取出到口袋({ 现金: 0, 银行: 20000 }, 10000), null);
  assert.equal(取出到口袋({ 现金: 9999, 银行: 20000 }, 1), null);
});

test('经济领域_口袋可收与取款上限随上限抬到9999', () => {
  assert.equal(口袋可收({ 现金: 0, 银行: 0 }), 9999);
  assert.equal(口袋可收({ 现金: 5000, 银行: 0 }), 4999);
  assert.equal(口袋取款上限({ 现金: 0, 银行: 20000 }), 9999);
  assert.equal(口袋取款上限({ 现金: 0, 银行: 500 }), 500);
  assert.equal(口袋取款上限({ 现金: 9000, 银行: 20000 }), 999);
});

test('经济领域_规范账户把超上限现金截断并把溢出计入银行', () => {
  const 账户 = 规范账户(15000, 200);
  assert.deepEqual(账户, { 现金: 9999, 银行: 5201 });
  assert.equal(账户.现金 + 账户.银行, 15200);
  assert.deepEqual(规范账户(1500, 200), { 现金: 1500, 银行: 200 });
});

test('经济领域_扣款与存现只认口袋与BuckMe里的真实余额', () => {
  assert.deepEqual(扣款({ 现金: 9999, 银行: 0 }, 9999), { 现金: 0, 银行: 0 });
  assert.equal(扣款({ 现金: 9999, 银行: 0 }, 10000), null);
  assert.deepEqual(存入银行({ 现金: 9999, 银行: 0 }, 9999), { 现金: 0, 银行: 9999 });
  assert.equal(存入银行({ 现金: 0, 银行: 0 }, 1), null);
});

test('经济领域_死亡掉落与被抢只动口袋现金', () => {
  const 死亡 = 死亡掉落({ 现金: 9999, 银行: 5000 });
  assert.equal(死亡.掉落, 1000);
  assert.deepEqual(死亡.账户, { 现金: 8999, 银行: 5000 });
  assert.deepEqual(被抢({ 现金: 9999, 银行: 5000 }, 20000), { 账户: { 现金: 0, 银行: 5000 }, 被抢: 9999 });
});

test('经济领域_存取款单笔与窗口上限独立于口袋上限', () => {
  assert.equal(经济领域.检查转换([], 9999, 1000).ok, true);
  assert.equal(经济领域.检查转换([], 存取参数.单笔上限 + 1, 1000).ok, false);
  assert.equal(存取参数.窗口金额上限, 250000);
});

test('经济领域_购买与卖出按目录价结算', () => {
  const 购买 = 经济领域.购买(500, 'pistol');
  assert.equal(购买.ok, true);
  assert.equal(购买.cash, 0);
  const 缺钱 = 经济领域.购买(499, 'pistol');
  assert.equal(缺钱.ok, false);
  assert.equal(缺钱.reason, 'INSUFFICIENT_FUNDS');
  const 卖出 = 经济领域.卖出(0, 'pistol', ['pistol']);
  assert.equal(卖出.ok, true);
  assert.equal(卖出.cash, 250);
});

test('经济领域_重玩奖励按四分之一发放', () => {
  assert.equal(计算重玩奖励(5000), 1250);
  assert.equal(计算重玩奖励(0), 0);
});
