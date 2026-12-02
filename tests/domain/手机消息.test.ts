import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  归一化短信, 归并短信, 未读总数, 标记联系人已读, 应当推送, 会话预览, 初始短信, 生成邮件, 未读邮件数, 推送间隔毫秒, 时间日期,
  type 短信条目
} from '../../client/gameplay/手机消息.js';

const 现在 = 1_800_000_000_000;

function 造(编号: string, 联系人键: string, 时间: number, 已读 = false): 短信条目 {
  return { 编号, 联系人键, 正文键: '手机.短信.卡尔.开场', 参数: {}, 时间, 已读 };
}

test('短信归并_按联系人分组且未读计数正确', () => {
  const 列表 = [造('a', '手机.短信.联系人.卡尔', 10), 造('b', '手机.短信.联系人.卡尔', 20, true), 造('c', '手机.短信.联系人.曼迪', 30)];
  const 会话 = 归并短信(列表);
  assert.equal(会话.length, 2);
  assert.equal(会话[0].联系人键, '手机.短信.联系人.曼迪');
  assert.equal(会话[1].未读, 1);
  assert.equal(会话[1].条目.length, 2);
  assert.equal(未读总数(列表), 2);
});

test('短信归并_会话按最后时间倒序且同刻稳定', () => {
  const 列表 = [造('a', '甲', 5), 造('b', '乙', 9), 造('c', '丙', 9)];
  const 顺序 = 归并短信(列表).map(会话 => 会话.联系人键);
  assert.deepEqual(顺序, ['乙', '丙', '甲']);
});

test('短信已读_只清除指定联系人且不修改原数组', () => {
  const 列表 = [造('a', '甲', 10), 造('b', '乙', 11)];
  const 结果 = 标记联系人已读(列表, '甲');
  assert.equal(结果.find(条目 => 条目.编号 === 'a')?.已读, true);
  assert.equal(结果.find(条目 => 条目.编号 === 'b')?.已读, false);
  assert.equal(列表[0].已读, false);
  assert.equal(未读总数(结果), 1);
});

test('短信推送_同一事件五分钟内不重复', () => {
  assert.equal(应当推送(undefined, 现在), true);
  assert.equal(应当推送(现在 - 推送间隔毫秒 + 1, 现在), false);
  assert.equal(应当推送(现在 - 推送间隔毫秒, 现在), true);
  assert.equal(应当推送(0, 现在), true);
  assert.equal(应当推送(现在, 现在, 0), true);
});

test('短信推送_非数字时间一律允许一次', () => {
  assert.equal(应当推送(undefined, NaN), false);
  assert.equal(应当推送(Number.NaN, 现在), true);
});

test('短信归一化_拒绝残缺记录并按时间排序', () => {
  const 原始 = [
    { 编号: 'b', 联系人键: '甲', 正文键: '键', 时间: 20 },
    { 编号: 'a', 联系人键: '甲', 正文键: '键', 时间: 10, 已读: true, 参数: { 任务: '测试' } },
    { 编号: '', 联系人键: '甲', 正文键: '键', 时间: 10 },
    { 编号: 'c', 联系人键: '', 正文键: '键', 时间: 10 },
    { 编号: 'd', 联系人键: '甲', 正文键: '键', 时间: -1 },
    '不是对象'
  ];
  const 结果 = 归一化短信(原始);
  assert.deepEqual(结果.map(条目 => 条目.编号), ['a', 'b']);
  assert.equal(结果[0].参数.任务, '测试');
  assert.equal(归一化短信(null).length, 0);
});

test('短信会话预览_取任务参数并截断', () => {
  assert.equal(会话预览({ ...造('a', '甲', 1), 参数: { 任务: '一段比较长的任务名称需要被截断显示' } }, 6), '一段比较长的…');
  assert.equal(会话预览(undefined), '');
});

test('短信初始种子_包含三个固定联系人与未读', () => {
  const 种子 = 初始短信(现在);
  const 联系人 = new Set(种子.map(条目 => 条目.联系人键));
  assert.equal(联系人.size, 3);
  assert.ok(种子.every(条目 => 条目.时间 < 现在));
  assert.ok(未读总数(种子) >= 1);
  assert.equal(归并短信(种子).length, 3);
});

test('短信时间_显示月日与时分', () => {
  const 文本 = 时间日期(Date.UTC(2026, 11, 2, 4, 5));
  assert.match(文本, /^\d{1,2}\/\d{1,2} \d{2}:\d{2}$/);
  assert.equal(时间日期(0), '');
});

test('邮件生成_数量参数落到占位符且未读可统计', () => {
  const 邮件 = 生成邮件(14, 3, 6, 120, 10);
  assert.equal(邮件.length, 4);
  assert.equal(邮件[0].参数.总数, '14');
  assert.equal(邮件[0].参数.类型, '3');
  assert.equal(邮件[1].参数.场地, '6');
  assert.equal(邮件[1].参数.价格, '120');
  assert.equal(邮件[2].参数.玩法, '10');
  assert.equal(未读邮件数(邮件), 2);
});

test('邮件生成_非法数值夹到零且不产生负数文案', () => {
  const 邮件 = 生成邮件(-5, Number.NaN, -1, -30, -2);
  assert.equal(邮件[0].参数.总数, '0');
  assert.equal(邮件[0].参数.类型, '0');
  assert.equal(邮件[1].参数.场地, '0');
  assert.equal(邮件[1].参数.价格, '0');
  assert.equal(邮件[2].参数.玩法, '0');
});
