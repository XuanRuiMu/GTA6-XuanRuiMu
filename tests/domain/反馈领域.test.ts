import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  反馈列表上限,
  反馈回复最长,
  反馈显示状态,
  生成反馈列表,
  生成反馈视图,
  统计未读,
  判定撤回,
  是反馈编号,
  生成反馈编号,
  解析反馈列表结果,
  解析反馈撤回结果,
  解析反馈已读结果
} from '../../shared/domain/反馈领域.js';

const 甲编号 = 'fk_1767225600000_1';

function 原始记录(覆盖: Record<string, unknown> = {}): Record<string, unknown> {
  return {
    编号: 甲编号,
    用户id: '11111111-1111-4111-8111-111111111111',
    类别: '建议',
    正文: '夜里想看到霓虹雨',
    联系: 'qq:123456',
    画面: null,
    客户端时间: 1000,
    服务器时间: 1767225600000,
    状态: '已收到',
    管理员回复: null,
    回复时间: null,
    玩家已读时间: null,
    玩家撤回时间: null,
    ...覆盖
  };
}

test('反馈编号_只接受服务端生成的格式', () => {
  assert.equal(是反馈编号(甲编号), true);
  assert.equal(是反馈编号(生成反馈编号(1767225600000, 9)), true);
  assert.equal(是反馈编号('fk_17672256000001_1000000000'), true);
  for (const 值 of [
    '',
    'fk_',
    'fk_1',
    'fk__1',
    'fk_1_',
    'fk_1_2_3',
    'FK_1_1',
    'fk_1a_2',
    "fk_1_2' OR '1'='1",
    'fk_1_2; DROP TABLE "GTA6玩家反馈"',
    'fk_1_2\n',
    'fk_' + '9'.repeat(30) + '_1',
    1,
    null,
    undefined,
    {},
    ['fk_1_1']
  ]) {
    assert.equal(是反馈编号(值), false, `不该接受：${String(值)}`);
  }
});

test('反馈显示状态_撤回优先于回复_回复优先于处理中', () => {
  assert.equal(反馈显示状态({ 状态: '已收到', 管理员回复: null, 玩家撤回时间: null }), '已收到');
  assert.equal(反馈显示状态({ 状态: '处理中', 管理员回复: null, 玩家撤回时间: null }), '处理中');
  assert.equal(反馈显示状态({ 状态: '已收到', 管理员回复: '已经修了', 玩家撤回时间: null }), '已回复');
  assert.equal(反馈显示状态({ 状态: '已收到', 管理员回复: '已修', 玩家撤回时间: 5 }), '已撤回');
  assert.equal(反馈显示状态({ 状态: '已收到', 管理员回复: '   ', 玩家撤回时间: null }), '已收到');
  assert.equal(反馈显示状态({ 状态: '已回复', 管理员回复: null, 玩家撤回时间: null }), '已收到');
  assert.equal(反馈显示状态({ 状态: '已关闭', 管理员回复: null, 玩家撤回时间: null }), '已关闭');
  assert.equal(反馈显示状态({ 状态: '已关闭', 管理员回复: null, 玩家撤回时间: 7 }), '已撤回');
});

test('反馈视图_回复清洗控制字符但保留正文原文', () => {
  const 视图 = 生成反馈视图(原始记录({ 管理员回复: '收到\u0000，下个版本\u202e修', 回复时间: 1767225700000, 状态: '已回复' }));
  assert.notEqual(视图, null);
  assert.equal(视图!.状态, '已回复');
  assert.equal(视图!.回复, '收到，下个版本修');
  assert.equal(视图!.回复时间, 1767225700000);
  assert.equal(视图!.正文, '夜里想看到霓虹雨');
  assert.equal(视图!.联系, 'qq:123456');
  assert.equal(视图!.未读, true);
});

test('反馈视图_回复里的尖括号原样保留_由渲染层当文本处理', () => {
  const 视图 = 生成反馈视图(原始记录({ 管理员回复: '<img src=x onerror=alert(1)>', 状态: '已回复' }));
  assert.equal(视图!.回复, '<img src=x onerror=alert(1)>');
});

test('反馈视图_已读与撤回都不再算未读', () => {
  const 已读 = 生成反馈视图(原始记录({ 管理员回复: '处理了', 回复时间: 10, 玩家已读时间: 20 }));
  assert.equal(已读!.未读, false);
  const 撤回 = 生成反馈视图(原始记录({ 管理员回复: '处理了', 玩家撤回时间: 30, 玩家已读时间: null }));
  assert.equal(撤回!.状态, '已撤回');
  assert.equal(撤回!.未读, false);
});

test('反馈视图_回复超长截断到上限且不抛异常', () => {
  const 视图 = 生成反馈视图(原始记录({ 管理员回复: '字'.repeat(反馈回复最长 + 100), 状态: '已回复' }));
  assert.equal([...视图!.回复!].length, 反馈回复最长);
});

test('反馈视图_坏记录直接丢弃', () => {
  assert.equal(生成反馈视图(null), null);
  assert.equal(生成反馈视图([]), null);
  assert.equal(生成反馈视图(原始记录({ 编号: 'bad' })), null);
  assert.equal(生成反馈视图(原始记录({ 类别: '广告' })), null);
  assert.equal(生成反馈视图(原始记录({ 正文: '   ' })), null);
  assert.equal(生成反馈视图(原始记录({ 服务器时间: -1 })), null);
  assert.equal(生成反馈视图(原始记录({ 服务器时间: '不是时间' })), null);
});

test('反馈视图_数据库bigint字符串被转成数字', () => {
  const 视图 = 生成反馈视图(原始记录({ 服务器时间: '1767225600000', 管理员回复: '好了', 回复时间: new Date(1767225700000), 状态: '已回复' }));
  assert.equal(视图!.服务器时间, 1767225600000);
  assert.equal(视图!.回复时间, 1767225700000);
});

test('反馈列表_最多五十条且保留数据库顺序', () => {
  const 记录们 = Array.from({ length: 60 }, (_, 序号) => 原始记录({ 编号: `fk_${1000 + 序号}_1`, 服务器时间: 1000 + 序号 }));
  const 列表 = 生成反馈列表(记录们);
  assert.equal(列表.length, 反馈列表上限);
  assert.equal(列表[0]!.编号, 'fk_1000_1');
  assert.equal(列表[反馈列表上限 - 1]!.编号, `fk_${1000 + 反馈列表上限 - 1}_1`);
  assert.deepEqual(生成反馈列表(null), []);
  assert.deepEqual(生成反馈列表('不是数组'), []);
});

test('反馈未读_只统计已回复且未读', () => {
  const 列表 = 生成反馈列表([
    原始记录({ 编号: 'fk_1_1', 管理员回复: 'a', 状态: '已回复' }),
    原始记录({ 编号: 'fk_1_2', 管理员回复: 'b', 状态: '已回复', 玩家已读时间: 5 }),
    原始记录({ 编号: 'fk_1_3' }),
    原始记录({ 编号: 'fk_1_4', 管理员回复: 'c', 状态: '已回复', 玩家撤回时间: 9 })
  ]);
  assert.equal(统计未读(列表), 1);
});

test('反馈撤回判定_未处理可撤_处理中与已回复与已关闭都拒绝', () => {
  assert.equal(判定撤回(null), '不存在');
  assert.equal(判定撤回(undefined), '不存在');
  assert.equal(判定撤回({ 状态: '已收到', 管理员回复: null, 玩家撤回时间: null }), '可撤回');
  assert.equal(判定撤回({ 状态: '待处理', 管理员回复: null, 玩家撤回时间: null }), '可撤回');
  assert.equal(判定撤回({ 状态: '已收到', 管理员回复: '处理了', 玩家撤回时间: null }), '已处理');
  assert.equal(判定撤回({ 状态: '处理中', 管理员回复: null, 玩家撤回时间: null }), '已处理');
  assert.equal(判定撤回({ 状态: '已回复', 管理员回复: null, 玩家撤回时间: null }), '已处理');
  assert.equal(判定撤回({ 状态: '已关闭', 管理员回复: null, 玩家撤回时间: null }), '已处理');
  assert.equal(判定撤回({ 状态: '已收到', 管理员回复: null, 玩家撤回时间: 0 }), '已撤回');
  assert.equal(判定撤回({ 状态: '已收到', 管理员回复: '处理了', 玩家撤回时间: 5 }), '已撤回');
});

test('反馈列表结果解析_拒绝越界与坏项', () => {
  const 有效 = 解析反馈列表结果({ type: '反馈:列表结果', 记录: [原始记录()], 未读: 999, 时间: 1 });
  assert.equal(有效!.记录.length, 1);
  assert.equal(有效!.未读, 0);
  assert.equal(解析反馈列表结果(null), null);
  assert.equal(解析反馈列表结果({ 记录: '不是数组' }), null);
  assert.equal(解析反馈列表结果({ 记录: Array.from({ length: 反馈列表上限 + 1 }, () => 原始记录()) }), null);
  const 混坏 = 解析反馈列表结果({ 记录: [原始记录(), { 编号: 'bad' }, 'x', null] });
  assert.equal(混坏!.记录.length, 1);
});

test('反馈撤回结果解析_只认已撤回', () => {
  assert.deepEqual(解析反馈撤回结果({ 编号: 甲编号, 状态: '已撤回' }), { 编号: 甲编号, 状态: '已撤回' });
  assert.equal(解析反馈撤回结果({ 编号: 甲编号, 状态: '已收到' }), null);
  assert.equal(解析反馈撤回结果({ 编号: 'bad', 状态: '已撤回' }), null);
  assert.equal(解析反馈撤回结果(null), null);
});

test('反馈已读结果解析_非负整数且不超上限', () => {
  assert.deepEqual(解析反馈已读结果({ 已读: 3 }), { 已读: 3 });
  assert.deepEqual(解析反馈已读结果({ 已读: 0 }), { 已读: 0 });
  assert.equal(解析反馈已读结果({ 已读: -1 }), null);
  assert.equal(解析反馈已读结果({ 已读: 1.5 }), null);
  assert.equal(解析反馈已读结果({ 已读: 反馈列表上限 + 1 }), null);
  assert.equal(解析反馈已读结果({}), null);
});
