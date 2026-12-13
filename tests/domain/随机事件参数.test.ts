import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  默认随机事件参数,
  解析随机事件参数,
  事件可见半径米,
  生成间隔毫秒,
  保底间隔毫秒
} from '../../shared/domain/随机事件参数.js';
import { 装配事件表, 全部随机事件定义表, 随机事件定义表 } from '../../shared/domain/随机事件.js';

const 合法原始 = {
  id: 'probe-event',
  类别: '街头斗殴',
  城区: ['市区'],
  时段: [0, 24],
  权重: 1,
  持续毫秒: 60_000,
  观察半径米: 8,
  介入半径米: 8,
  落点距离米: 20,
  介入: ['报警'],
  单位: { 数量: 0, 生命: 0 },
  赃物: null,
  奖励: { 参与: { 专注: 0, 通缉犯罪: null }, 报警: { 专注: 0, 通缉犯罪: null } },
  制止专注: 0
};

test('随机事件参数_默认值是唯一真源且可见半径为正', () => {
  assert.equal(默认随机事件参数.事件可见半径米, 事件可见半径米);
  assert.ok(事件可见半径米 > 0);
  assert.equal(默认随机事件参数.生成间隔毫秒, 生成间隔毫秒);
  assert.ok(保底间隔毫秒 >= 生成间隔毫秒);
  assert.ok(Object.isFrozen(默认随机事件参数));
});

test('随机事件参数_非法输入回落默认值并告警', () => {
  const 非对象 = 解析随机事件参数('不是配置');
  assert.equal(非对象.参数.生成概率, 默认随机事件参数.生成概率);
  assert.ok(非对象.告警.some(文本 => 文本.includes('不是对象')));

  const 越界 = 解析随机事件参数({ 生成概率: 2, 事件上限: 0, 生成间隔毫秒: Number.NaN });
  assert.equal(越界.参数.生成概率, 默认随机事件参数.生成概率);
  assert.equal(越界.参数.事件上限, 默认随机事件参数.事件上限);
  assert.equal(越界.参数.生成间隔毫秒, 默认随机事件参数.生成间隔毫秒);
  assert.equal(越界.告警.length, 3);

  const 空 = 解析随机事件参数(undefined);
  assert.deepEqual(空.告警, []);
  assert.equal(空.参数.事件上限, 默认随机事件参数.事件上限);
});

test('随机事件参数_保底间隔小于生成间隔视为非法', () => {
  const 结果 = 解析随机事件参数({ 生成间隔毫秒: 30_000, 保底间隔毫秒: 10_000 });
  assert.equal(结果.参数.保底间隔毫秒, 默认随机事件参数.保底间隔毫秒);
  assert.ok(结果.告警.some(文本 => 文本.includes('保底间隔毫秒')));
});

test('随机事件表_空表回落内置默认表并告警', () => {
  for (const 空 of [[], null, undefined, {}, 0, '']) {
    const 结果 = 装配事件表(空);
    assert.equal(结果.表.length, 全部随机事件定义表.length);
    assert.ok(结果.告警.some(文本 => 文本.includes('为空')), `空输入 ${String(空)} 必须告警`);
  }
});

test('随机事件表_冷却缺失或类型错回落默认值并告警', () => {
  const 缺失 = { ...合法原始 };
  const 无冷却 = 装配事件表([缺失]);
  assert.equal(无冷却.表[0]!.冷却毫秒, 默认随机事件参数.默认冷却毫秒);
  assert.ok(无冷却.告警.some(文本 => 文本.includes('冷却毫秒')));

  const 类型错 = 装配事件表([{ ...合法原始, 冷却毫秒: 'abc' }]);
  assert.equal(类型错.表[0]!.冷却毫秒, 默认随机事件参数.默认冷却毫秒);
  assert.ok(类型错.告警.some(文本 => 文本.includes('冷却毫秒')));

  const 零 = 装配事件表([{ ...合法原始, 冷却毫秒: 0 }]);
  assert.equal(零.表[0]!.冷却毫秒, 默认随机事件参数.默认冷却毫秒);
});

test('随机事件表_缺字段与类型错逐条降级且不静默', () => {
  const 结果 = 装配事件表([
    null,
    1,
    '事件',
    {},
    { id: 'no-category' },
    { ...合法原始, id: 'bad-city', 城区: '市区' },
    { ...合法原始, id: 'bad-time', 时段: [20, 3] },
    { ...合法原始, id: 'bad-unit', 单位: { 数量: 'x', 生命: null } },
    { ...合法原始, id: 'bad-reward', 奖励: 7 },
    { ...合法原始, id: 'ok' }
  ]);
  assert.deepEqual(结果.表.map(定义 => 定义.id), ['bad-time', 'bad-unit', 'bad-reward', 'ok']);
  const 时段降级 = 结果.表.find(定义 => 定义.id === 'bad-time')!;
  assert.deepEqual([...时段降级.时段], [0, 24], '非法时段回落 [0,24]');
  const 单位降级 = 结果.表.find(定义 => 定义.id === 'bad-unit')!;
  assert.equal(单位降级.单位.数量, 0);
  assert.equal(单位降级.单位.生命, 0);
  const 奖励降级 = 结果.表.find(定义 => 定义.id === 'bad-reward')!;
  assert.equal(奖励降级.奖励.参与.专注, 0);
  assert.ok(结果.告警.length >= 8, `降级必须逐条告警，实测 ${结果.告警.length}`);
});

test('随机事件表_内置表本身无告警', () => {
  const 结果 = 装配事件表(随机事件定义表);
  assert.deepEqual(结果.告警, []);
  assert.equal(结果.表.length, 随机事件定义表.length);
});

test('随机事件表_重复id丢弃并告警', () => {
  const 结果 = 装配事件表([合法原始, { ...合法原始 }]);
  assert.equal(结果.表.length, 1);
  assert.ok(结果.告警.some(文本 => 文本.includes('重复')));
});
