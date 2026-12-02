import { test } from 'node:test';
import assert from 'node:assert/strict';
import { 判定状态, 解析指标, 汇总, 渲染总表, 截取摘要, 状态列表 } from '../../scripts/门禁归类.mjs';

test('门禁归类_通过_退出码零就是通过', () => {
  assert.equal(判定状态({ 退出码: 0 }), '通过');
  assert.equal(状态列表.includes('通过'), true);
});

test('门禁归类_失败_退出码非零就是失败', () => {
  assert.equal(判定状态({ 退出码: 1 }), '失败');
  assert.equal(判定状态({ 退出码: 124 }), '失败');
});

test('门禁归类_环境缺失_优先于退出码', () => {
  assert.equal(判定状态({ 退出码: 1, 环境缺失: true }), '环境缺失');
  assert.equal(判定状态({ 退出码: 0, 环境缺失: true }), '环境缺失');
});

test('门禁归类_跳过_优先于其它状态', () => {
  assert.equal(判定状态({ 跳过: true, 退出码: 1, 环境缺失: true }), '跳过');
});

test('门禁归类_汇总把一次环境缺失与一次失败分开计', () => {
  const 汇 = 汇总([
    { 编号: 1, 状态: '通过' },
    { 编号: 2, 状态: '失败' },
    { 编号: 6, 状态: '环境缺失' },
    { 编号: 4, 状态: '跳过' }
  ]);
  assert.equal(汇.通过, 1);
  assert.equal(汇.失败, 1);
  assert.equal(汇.环境缺失, 1);
  assert.equal(汇.跳过, 1);
  assert.equal(汇.总数, 4);
  assert.equal(汇.总结论, '失败');
});

test('门禁归类_只有环境缺失时结论不是失败', () => {
  const 汇 = 汇总([
    { 编号: 1, 状态: '通过' },
    { 编号: 6, 状态: '环境缺失' }
  ]);
  assert.equal(汇.总结论, '部分通过');
});

test('门禁归类_全绿才是通过', () => {
  assert.equal(汇总([{ 编号: 1, 状态: '通过' }, { 编号: 2, 状态: '通过' }]).总结论, '通过');
});

test('门禁归类_测试条数与构建体积从输出里解析', () => {
  assert.deepEqual(解析指标(2, 'ℹ pass 1430\nℹ fail 0'), { 测试条数: 1430, 失败条数: 0 });
  assert.deepEqual(解析指标(2, '没有输出'), {});
  assert.deepEqual(解析指标(7, 'dist/client/assets/index-9E9azrYh.js   2,968.77 kB'), { 构建体积: '2968.77 kB' });
  const 构建输出 = [
    'dist/client/assets/random-FAIshbJ-.js   0.67 kB',
    'dist/client/assets/index-9E9azrYh.js   2,968.77 kB',
    'dist/client/assets/three-DVW.js   1.15 MB'
  ].join('\n');
  assert.deepEqual(解析指标(7, 构建输出), { 构建体积: '2968.77 kB' });
  assert.deepEqual(解析指标(1, 'anything'), {});
});

test('门禁归类_总表渲染出七行与结论', () => {
  const 表 = 渲染总表([
    { 编号: 1, 名称: '类型检查', 状态: '通过', 耗时秒: 5.5, 指标: {} },
    { 编号: 2, 名称: '单元测试', 状态: '失败', 耗时秒: 12.25, 指标: { 测试条数: 10 } }
  ]);
  assert.ok(表.includes('| 1 | 类型检查 | 通过 | 5.5 |'));
  assert.ok(表.includes('| 2 | 单元测试 | 失败 | 12.3 |'));
  assert.ok(表.includes('结论：失败'));
});

test('门禁归类_错误摘要最多四十行', () => {
  const 长输出 = Array.from({ length: 60 }, (_, 序) => `第 ${序 + 1} 行`).join('\n');
  const 摘要 = 截取摘要(长输出);
  assert.equal(摘要.split('\n').length, 41);
  assert.ok(摘要.includes('还有 20 行'));
  assert.equal(截取摘要('单行').split('\n').length, 1);
});
