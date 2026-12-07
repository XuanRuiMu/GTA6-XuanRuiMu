import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  部件目录, 部件类别顺序, 性能上限, 性能增量, 检查安装, 安装, 检查拆除, 拆除, 已花价格, 可退价格,
  兼容车种, 规范化改装, 手感参数, 极速倍率, 制动距离, 修车费, 保险费, 保险赔付, 保险免赔, 保险参数,
  改装摘要, 当前等级, 退款比例
} from '../../shared/domain/载具改装.js';
import { 载具规格表 } from '../../shared/domain/车库领域.js';
import { 抓地参数表 } from '../../shared/domain/手感参数.js';

function 满级(类别: keyof typeof 部件目录): Record<string, number> {
  return { [类别]: 部件目录[类别].最高等级 };
}

test('改装_每个部件性能增量随等级单调且总数封顶', () => {
  for (const 类别 of 部件类别顺序) {
    let 前: Readonly<Record<string, number>> = 性能增量({});
    for (let 等级 = 1; 等级 <= 部件目录[类别].最高等级; 等级 += 1) {
      const 后 = 性能增量({ [类别]: 等级 });
      for (const 键 of Object.keys(后) as Array<keyof typeof 后>) {
        assert.ok(后[键] >= 前[键], `${类别}${等级} ${键} 不能回退`);
        assert.ok(后[键] <= 性能上限[键] + 1e-9, `${类别}${等级} ${键} 不能超上限`);
      }
      前 = 后;
    }
  }
  const 全满 = 规范化改装(Object.fromEntries(部件类别顺序.map(类别 => [类别, 部件目录[类别].最高等级])));
  const 总 = 性能增量(全满);
  for (const 键 of Object.keys(性能上限) as Array<keyof typeof 性能上限>) assert.ok(总[键] <= 性能上限[键] + 1e-9);
  assert.ok(总.抓地 > 0 && 总.加速度 > 0 && 总.耐久 > 0);
});

test('改装_价格合计与退款比例正确', () => {
  const 改装 = { 引擎: 2, 轮胎: 1 };
  const 合计 = 部件目录.引擎.等级[0].价格 + 部件目录.引擎.等级[1].价格 + 部件目录.轮胎.等级[0].价格;
  assert.equal(已花价格(改装), 合计);
  assert.equal(可退价格(改装), Math.floor(部件目录.引擎.等级[0].价格 * 退款比例) + Math.floor(部件目录.引擎.等级[1].价格 * 退款比例) + Math.floor(部件目录.轮胎.等级[0].价格 * 退款比例));
});

test('改装_兼容性矩阵区分车型', () => {
  assert.equal(兼容车种('涡轮', '摩托'), false);
  assert.equal(兼容车种('涡轮', '快艇'), false);
  assert.equal(兼容车种('涡轮', '跑车'), true);
  assert.equal(兼容车种('装甲', '摩托'), false);
  assert.equal(兼容车种('装甲', '快艇'), true);
  assert.equal(兼容车种('轮毂', '直升机'), false);
  assert.equal(兼容车种('喇叭', '直升机'), false);
  const 拒 = 检查安装({}, '涡轮', '摩托', 999999);
  assert.equal(拒.ok ? '' : 拒.码, 'MOD_INCOMPATIBLE');
});

test('改装_安装逐级加价_满级拒_现金不足拒', () => {
  let 改装: Record<string, number> = {};
  let 现金 = 5000;
  const 一 = 安装(改装, '引擎', '轿车', 现金);
  assert.ok(一.ok);
  if (!一.ok) return;
  assert.equal(一.花费, 部件目录.引擎.等级[0].价格);
  改装 = 一.改装;
  现金 -= 一.花费;
  const 二 = 安装(改装, '引擎', '轿车', 现金);
  assert.ok(二.ok);
  if (二.ok) {
    改装 = 二.改装;
    assert.equal(当前等级(改装, '引擎'), 2);
  }
  const 穷 = 安装(改装, '引擎', '轿车', 0);
  assert.equal(穷.ok ? '' : 穷.码, 'MOD_NOT_ENOUGH_CASH');
  const 满 = 安装({ 引擎: 5 }, '引擎', '轿车', 999999);
  assert.equal(满.ok ? '' : 满.码, 'MOD_MAX_LEVEL');
});

test('改装_拆除退款并回退等级', () => {
  const 改 = { 刹车: 2 };
  const 检查 = 检查拆除(改, '刹车', '轿车');
  assert.ok(检查.ok);
  const 拆 = 拆除(改, '刹车', '轿车');
  assert.ok(拆.ok);
  if (拆.ok) {
    assert.equal(拆.退款, Math.floor(部件目录.刹车.等级[1].价格 * 退款比例));
    assert.equal(拆.改装.刹车, 1);
  }
  const 空 = 检查拆除({}, '刹车', '轿车');
  assert.equal(空.ok ? '' : 空.码, 'MOD_NOTHING_TO_REMOVE');
});

test('改装_真的改变手感参数方向正确', () => {
  const 基 = 抓地参数表.轿车;
  const 改后 = 手感参数('轿车', 满级('轮胎'));
  assert.ok(改后.横向加速度上限 > 基.横向加速度上限, '抓地上限必须变大');
  assert.ok(改后.推头掉速 < 基.推头掉速, '推头掉速必须变小');
  assert.ok(改后.滑移系数 < 基.滑移系数);
  const 悬挂后 = 手感参数('轿车', 满级('悬挂'));
  assert.ok(悬挂后.横向加速度上限 > 基.横向加速度上限);
  assert.ok(悬挂后.推头掉速 < 基.推头掉速);
  assert.ok(极速倍率(满级('变速箱')) > 1);
  assert.ok(制动距离(100, 满级('刹车')) < 100);
});

test('改装_修车与保险金额计算', () => {
  const 规格 = 载具规格表.跑车;
  assert.equal(修车费(0, 规格), 0);
  assert.ok(修车费(1, 规格) > 修车费(0.5, 规格));
  assert.ok(修车费(1, 规格) <= 规格.车价);
  const 保费 = 保险费(规格);
  assert.equal(保费, Math.round(规格.车价 * 保险参数.基础费率));
  assert.ok(保险费(规格, '全面') > 保险费(规格, '基础'));
  assert.equal(保险赔付(规格, 1, false), 0);
  const 赔 = 保险赔付(规格, 1, true);
  assert.ok(赔 > 0);
  assert.ok(赔 <= Math.round(规格.车价 * 保险参数.赔付上限比例));
  assert.ok(赔 <= Math.max(0, 修车费(1, 规格) - 保险免赔(规格)));
});

test('改装_规范化丢弃非法等级与摘要', () => {
  const 规范 = 规范化改装({ 引擎: 99, 轮胎: -3, 未知: 5, 刹车: 1 });
  assert.equal(规范.引擎, 部件目录.引擎.最高等级);
  assert.equal(规范.刹车, 1);
  assert.equal(Object.hasOwn(规范, '轮胎'), false);
  assert.ok(改装摘要({ 引擎: 2, 轮胎: 1 }).includes('引擎2'));
});
