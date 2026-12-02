import { test } from 'node:test';
import assert from 'node:assert/strict';
import { 经济领域, 存取参数 } from '../../shared/domain/经济领域.js';

test('经济_当铺卖出_未拥有或未知物品拒绝', () => {
  const 未知 = 经济领域.卖出(500, 'rpg', ['pistol']);
  assert.equal(未知.ok, false);
  assert.equal(未知.reason, 'UNKNOWN_ITEM');
  const 未拥有 = 经济领域.卖出(500, 'pistol', []);
  assert.equal(未拥有.ok, false);
  assert.equal(未拥有.reason, 'NOT_OWNED');
});

test('经济_当铺卖出_按回收价入账', () => {
  const 结果 = 经济领域.卖出(500, 'pistol', ['pistol']);
  assert.ok(结果.ok);
  assert.equal(结果.cash, 750);
  const 霰弹 = 经济领域.卖出(0, 'shotgun', ['shotgun']);
  assert.ok(霰弹.ok);
  assert.equal(霰弹.cash, 900);
});

test('经济_当铺卖出_不突破现金上限', () => {
  const 结果 = 经济领域.卖出(1000000000 - 100, 'pistol', ['pistol']);
  assert.equal(结果.ok, false);
  assert.equal(结果.reason, 'OVERFLOW');
});

test('经济_银行转换_非法金额拒绝', () => {
  assert.equal(经济领域.检查转换([], 0, 1000).ok, false);
  assert.equal(经济领域.检查转换([], -5, 1000).ok, false);
  assert.equal(经济领域.检查转换([], 1.5, 1000).ok, false);
  assert.equal(经济领域.检查转换([], NaN, 1000).ok, false);
});

test('经济_银行转换_单笔上限', () => {
  const 结果 = 经济领域.检查转换([], 存取参数.单笔上限 + 1, 1000);
  assert.equal(结果.ok, false);
  if (!结果.ok) assert.equal(结果.reason, '单笔超限');
});

test('经济_银行转换_窗口金额上限', () => {
  const 第一笔 = 经济领域.检查转换([], 100000, 1000);
  assert.ok(第一笔.ok);
  if (!第一笔.ok) return;
  const 第二笔 = 经济领域.检查转换(第一笔.记录, 100000, 2000);
  assert.ok(第二笔.ok);
  if (!第二笔.ok) return;
  const 第三笔 = 经济领域.检查转换(第二笔.记录, 60000, 3000);
  assert.equal(第三笔.ok, false);
  if (!第三笔.ok) assert.equal(第三笔.reason, '窗口超限');
});

test('经济_银行转换_窗口到期重置', () => {
  const 第一笔 = 经济领域.检查转换([], 100000, 1000);
  assert.ok(第一笔.ok);
  if (!第一笔.ok) return;
  const 第二笔 = 经济领域.检查转换(第一笔.记录, 100000, 2000);
  assert.ok(第二笔.ok);
  if (!第二笔.ok) return;
  const 第三笔 = 经济领域.检查转换(第二笔.记录, 50000, 3000);
  assert.ok(第三笔.ok);
  if (!第三笔.ok) return;
  const 窗口内 = 经济领域.检查转换(第三笔.记录, 1, 存取参数.窗口毫秒 - 1);
  assert.equal(窗口内.ok, false);
  const 窗口后 = 经济领域.检查转换(第三笔.记录, 1, 3000 + 存取参数.窗口毫秒);
  assert.ok(窗口后.ok);
});

test('经济_银行转换_过滤非法历史记录', () => {
  const 脏数据 = [{ 时间: '坏' as unknown as number, 金额: 1 }, { 时间: 1000, 金额: -1 }, { 时间: 0, 金额: 100 }];
  const 结果 = 经济领域.检查转换(脏数据, 1000, 1000);
  assert.ok(结果.ok);
});
