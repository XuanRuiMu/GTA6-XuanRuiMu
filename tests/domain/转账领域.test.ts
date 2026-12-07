import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  转账参数,
  转账金额合法,
  转账请求编号合法,
  计算转账手续费,
  结算转账,
  追加转账流水,
  type 转账流水条目
} from '../../shared/domain/转账领域.js';

const 基础输入 = {
  付款人id: '甲',
  收款人id: '乙',
  金额: 10000,
  付款余额: 50000,
  收款余额: 20000,
  收款存在: true,
  请求id: '请求-1',
  时间: 1000
};

test('转账领域_手续费按比例计算并受上下限约束', () => {
  assert.equal(转账参数.手续费率, 0.02);
  assert.equal(计算转账手续费(10000), 200);
  assert.equal(计算转账手续费(100), 转账参数.手续费下限);
  assert.equal(计算转账手续费(转账参数.单笔上限), 转账参数.手续费上限);
  assert.equal(计算转账手续费(100000), 2000);
  assert.equal(计算转账手续费(0), 0);
});

test('转账领域_正常结算双方余额守恒且流水方向一致', () => {
  const 结果 = 结算转账(基础输入);
  assert.equal(结果.ok, true);
  if (!结果.ok) return;
  assert.equal(结果.手续费, 200);
  assert.equal(结果.付款余额, 50000 - 10000 - 200);
  assert.equal(结果.收款余额, 20000 + 10000);
  assert.equal(结果.付款流水.方向, '转出');
  assert.equal(结果.收款流水.方向, '转入');
  assert.equal(结果.付款流水.对手, '乙');
  assert.equal(结果.收款流水.对手, '甲');
  assert.equal(结果.付款流水.余额, 结果.付款余额);
  assert.equal(结果.收款流水.余额, 结果.收款余额);
  assert.equal(结果.付款流水.编号, 结果.收款流水.编号);
  assert.equal(结果.付款流水.金额 + 结果.手续费 + 结果.付款余额, 基础输入.付款余额);
});

test('转账领域_金额非法与超上限拒绝', () => {
  for (const 金额 of [-1, 0, 1.5, 转账参数.单笔上限 + 1, Number.NaN, Number.POSITIVE_INFINITY]) {
    const 结果 = 结算转账({ ...基础输入, 金额 });
    assert.equal(结果.ok, false);
    if (!结果.ok) assert.equal(结果.码, 'TRANSFER_INVALID_AMOUNT');
  }
  assert.equal(转账金额合法(1), true);
  assert.equal(转账金额合法(转账参数.单笔上限), true);
  assert.equal(转账金额合法(转账参数.单笔上限 + 1), false);
});

test('转账领域_余额不足拒绝', () => {
  const 结果 = 结算转账({ ...基础输入, 金额: 50000 });
  assert.equal(结果.ok, false);
  if (!结果.ok) assert.equal(结果.码, 'TRANSFER_INSUFFICIENT_FUNDS');
});

test('转账领域_不能给自己转账', () => {
  const 结果 = 结算转账({ ...基础输入, 收款人id: 基础输入.付款人id });
  assert.equal(结果.ok, false);
  if (!结果.ok) assert.equal(结果.码, 'TRANSFER_SELF');
});

test('转账领域_对方不存在拒绝', () => {
  const 结果 = 结算转账({ ...基础输入, 收款存在: false });
  assert.equal(结果.ok, false);
  if (!结果.ok) assert.equal(结果.码, 'TRANSFER_TARGET_MISSING');
});

test('转账领域_收款余额溢出上限拒绝', () => {
  const 结果 = 结算转账({ ...基础输入, 收款余额: 转账参数.余额上限 - 1 });
  assert.equal(结果.ok, false);
  if (!结果.ok) assert.equal(结果.码, 'TRANSFER_OVERFLOW');
});

test('转账领域_请求编号非法拒绝', () => {
  for (const 请求id of ['', 'x'.repeat(转账参数.请求编号长度上限 + 1), '带\n换行']) {
    const 结果 = 结算转账({ ...基础输入, 请求id });
    assert.equal(结果.ok, false);
    if (!结果.ok) assert.equal(结果.码, 'TRANSFER_INVALID_REQUEST');
  }
  assert.equal(转账请求编号合法('abc-123'), true);
});

test('转账领域_流水追加保持最新在前并截断', () => {
  const 条目 = (序号: number): 转账流水条目 => ({ 编号: String(序号), 时间: 序号, 方向: '转出', 对手: '乙', 金额: 序号, 手续费: 0, 余额: 0 });
  let 列表: 转账流水条目[] = [];
  for (let 序号 = 1; 序号 <= 转账参数.流水保留条数 + 5; 序号++) 列表 = 追加转账流水(列表, 条目(序号));
  assert.equal(列表.length, 转账参数.流水保留条数);
  assert.equal(列表[0].编号, String(转账参数.流水保留条数 + 5));
  assert.equal(列表.at(-1)?.编号, '6');
});

test('转账领域_同一请求在不同时间可复用编号但结算独立', () => {
  const 甲 = 结算转账({ ...基础输入, 时间: 1000 });
  const 乙 = 结算转账({ ...基础输入, 时间: 2000 });
  assert.equal(甲.ok, true);
  assert.equal(乙.ok, true);
  if (甲.ok && 乙.ok) assert.equal(甲.付款流水.编号, 乙.付款流水.编号);
});
