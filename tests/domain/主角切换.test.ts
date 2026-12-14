import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  判定主角切换, 执行主角切换, 另一主角, 主角名称键, 切换拒绝提示键, 规范主角档案,
  是主角代号, 主角代号列表, 主角切换冷却毫秒,
  type 主角档案, type 切换条件, type 主角档案表
} from '../../shared/domain/主角切换领域.js';
import { 检测方案冲突, 默认方案, 默认键鼠绑定 } from '../../shared/domain/输入方案.js';

const 露西亚档案: 主角档案 = Object.freeze({
  位置: Object.freeze({ x: 1, y: 2, z: 3 }),
  生命: 77,
  通缉: Object.freeze({ 等级: 0, 热度: 0 }),
  携行: Object.freeze({ 手枪: Object.freeze(['手枪']) }),
  现金: 1234
});

const 杰森档案: 主角档案 = Object.freeze({
  位置: Object.freeze({ x: -10, y: 0.5, z: 44 }),
  生命: 52,
  通缉: Object.freeze({ 等级: 2, 热度: 30 }),
  携行: Object.freeze({ 长枪: Object.freeze(['步枪']), 手枪: Object.freeze([]) }),
  现金: 88
});

const 杰森档案表: 主角档案表 = Object.freeze({ lucia: 露西亚档案, jason: 杰森档案 });

function 条件(改: Partial<切换条件> = {}): 切换条件 {
  return { 当前: 'lucia', 目标: 'jason', 现在: 1000, 冷却截止: 0, 通缉等级: 0, 任务中: false, 车内: false, 存活: true, 档案表: 杰森档案表, ...改 };
}

test('拒绝_五种场景各返回明确原因码且不改动档案', () => {
  const 场景: Array<readonly [string, Partial<切换条件>, string]> = [
    ['通缉中', { 通缉等级: 2 }, '通缉中'],
    ['任务中', { 任务中: true }, '任务中'],
    ['车内', { 车内: true }, '车内'],
    ['冷却中', { 现在: 999, 冷却截止: 1000 }, '冷却中'],
    ['目标主角不存在', { 目标: 'michael' }, '目标不存在']
  ];
  for (const [名称, 改写, 期望码] of 场景) {
    const 判定 = 判定主角切换(条件(改写));
    assert.equal(判定.可切换, false, 名称);
    assert.equal(判定.拒绝码, 期望码, 名称);
    const 结果 = 执行主角切换(条件(改写));
    assert.equal(结果.成功, false, 名称);
    assert.equal(结果.拒绝码, 期望码, 名称);
    assert.equal(结果.当前主角, 'lucia', 名称);
    assert.equal(结果.生效档案, null, 名称);
    assert.equal(结果.冷却截止, 条件(改写).冷却截止, 名称);
    assert.deepEqual(结果.档案表, 杰森档案表, 名称);
    assert.equal(切换拒绝提示键(期望码 as never), `双主角.拒绝.${期望码}`, 名称);
  }
  assert.equal(判定主角切换(条件({ 现在: 1000, 冷却截止: 1000 })).可切换, true);
});

test('拒绝_档案缺目标与已是当前主角给出独立原因码', () => {
  const 缺目标 = 判定主角切换(条件({ 档案表: { lucia: 露西亚档案 } }));
  assert.equal(缺目标.可切换, false);
  assert.equal(缺目标.拒绝码, '目标不存在');
  const 同主角 = 判定主角切换(条件({ 目标: 'lucia' }));
  assert.equal(同主角.可切换, false);
  assert.equal(同主角.拒绝码, '已是当前');
  const 倒地 = 判定主角切换(条件({ 存活: false }));
  assert.equal(倒地.可切换, false);
  assert.equal(倒地.拒绝码, '死亡中');
});

test('归并_切换后旧主角五个字段完整保留新主角完整加载', () => {
  const 露西亚实时: 主角档案 = {
    位置: { x: 4.25, y: 0, z: -8.5 },
    生命: 61,
    通缉: { 等级: 0, 热度: 0 },
    携行: { 手枪: ['手枪', '棒球棍'], 长枪: [] },
    现金: 5000
  };
  const 输入 = 条件({ 当前状态: 露西亚实时 });
  const 结果 = 执行主角切换(输入);
  assert.equal(结果.成功, true);
  assert.equal(结果.拒绝码, null);
  assert.equal(结果.当前主角, 'jason');
  assert.equal(结果.冷却截止, 1000 + 主角切换冷却毫秒);
  assert.deepEqual(结果.生效档案, 杰森档案);
  assert.deepEqual(结果.档案表.jason, 杰森档案);
  const 留下 = 结果.档案表.lucia;
  assert.ok(留下);
  assert.deepEqual(留下.位置, { x: 4.25, y: 0, z: -8.5 });
  assert.equal(留下.生命, 61);
  assert.deepEqual(留下.通缉, { 等级: 0, 热度: 0 });
  assert.deepEqual(留下.携行, { 手枪: ['手枪', '棒球棍'], 长枪: [] });
  assert.equal(留下.现金, 5000);
  assert.deepEqual(输入.档案表, 杰森档案表);

  const 切回时机 = 结果.冷却截止 + 1;
  const 切回 = 执行主角切换(条件({ 当前: 'jason', 目标: 'lucia', 现在: 切回时机, 冷却截止: 结果.冷却截止, 档案表: 结果.档案表, 当前状态: 结果.生效档案 }));
  assert.equal(切回.成功, true);
  assert.equal(切回.当前主角, 'lucia');
  assert.deepEqual(切回.生效档案, 露西亚实时);
  assert.deepEqual(切回.档案表.jason, 杰森档案);
  assert.equal(切回.冷却截止, 切回时机 + 主角切换冷却毫秒);
});

test('冷却_连按五次只生效一次', () => {
  let 当前主角: string = 'lucia';
  let 冷却截止 = 0;
  let 档案表: 主角档案表 = 杰森档案表;
  let 成功次数 = 0;
  for (let 次数 = 0; 次数 < 5; 次数 += 1) {
    const 目标 = 是主角代号(当前主角) ? 另一主角(当前主角) : 'jason';
    const 结果 = 执行主角切换(条件({ 当前: 当前主角, 目标, 现在: 1000 + 次数 * 50, 冷却截止, 档案表 }));
    if (结果.成功) {
      成功次数 += 1;
      当前主角 = 结果.当前主角;
      冷却截止 = 结果.冷却截止;
      档案表 = 结果.档案表;
    } else {
      assert.equal(结果.拒绝码, '冷却中');
      assert.equal(结果.当前主角, 当前主角);
    }
  }
  assert.equal(成功次数, 1);
  assert.equal(当前主角, 'jason');
  assert.equal(冷却截止, 1000 + 主角切换冷却毫秒);
});

test('键位_切换主角动作存在且默认方案零冲突', () => {
  assert.deepEqual([...(默认键鼠绑定['切换主角'] ?? [])], ['Minus']);
  assert.ok((默认方案()['切换主角'] ?? []).length > 0);
  assert.deepEqual(检测方案冲突(默认方案()), []);
  assert.deepEqual(检测方案冲突(默认方案()).filter(项 => 项.动作 === '切换主角' || 项.冲突动作 === '切换主角'), []);
});

test('辅助_代号名称键提示键与档案规范化', () => {
  assert.deepEqual([...主角代号列表], ['lucia', 'jason']);
  assert.equal(是主角代号('jason'), true);
  assert.equal(是主角代号('JASON'), false);
  assert.equal(是主角代号(undefined), false);
  assert.equal(另一主角('lucia'), 'jason');
  assert.equal(另一主角('jason'), 'lucia');
  assert.equal(主角名称键('jason'), '双主角.名称.jason');
  assert.equal(切换拒绝提示键('目标不存在'), '双主角.拒绝.目标不存在');

  assert.equal(规范主角档案(null), null);
  assert.equal(规范主角档案({ 生命: 50 }), null);
  const 脏 = 规范主角档案({ 位置: { x: 'a', y: 2, z: 3 }, 生命: 240, 通缉: { 等级: 9, 热度: -4 }, 携行: { 手枪: ['手枪', 7, '手枪'], 空: 'x' }, 现金: -20 });
  assert.ok(脏);
  assert.deepEqual(脏.位置, { x: 0, y: 2, z: 3 });
  assert.equal(脏.生命, 100);
  assert.deepEqual(脏.通缉, { 等级: 6, 热度: 0 });
  assert.deepEqual(脏.携行, { 手枪: ['手枪'] });
  assert.equal(脏.现金, 0);
});

test('接线_世界客户端按键走意图解析并落到领域判定', () => {
  const 源码 = readFileSync(new URL('../../client/gameplay/世界客户端.ts', import.meta.url), 'utf8');
  assert.match(源码, /意图\.是\(event, '切换主角'\)/);
  assert.match(源码, /执行主角切换\(\{/);
  assert.match(源码, /window\.addEventListener\('keydown', this\.处理主角切换键\)/);
  assert.match(源码, /window\.removeEventListener\('keydown', this\.处理主角切换键\)/);
  assert.match(源码, /取文本\(切换拒绝提示键\(/);
  assert.match(源码, /取文本\(主角名称键\(/);
  assert.doesNotMatch(源码, /闪烁提示\('(?:通缉中|任务中|车内|冷却中|目标不存在|已是当前|死亡中)/);
});

test('文案_新增键全部登记在新增文案文件', () => {
  const 文案源 = readFileSync(new URL('../../临时文件/XHGC-GTA6还原/新增文案/双主角.md', import.meta.url), 'utf8');
  const 键集 = new Set(文案源.split('\n').map(行 => 行.split('|')[0].trim()).filter(Boolean));
  const 必需 = [
    '双主角.切换成功', '设置.动作.切换主角',
    ...主角代号列表.map(代号 => 主角名称键(代号)),
    ...(['通缉中', '任务中', '车内', '冷却中', '目标不存在', '已是当前', '死亡中'] as const).map(码 => 切换拒绝提示键(码))
  ];
  for (const 键 of 必需) assert.ok(键集.has(键), `缺文案键 ${键}`);
  for (const 行 of 文案源.split('\n').filter(Boolean)) assert.equal(行.split('|').length, 3, `格式应为 键 | 中文 | English：${行}`);
});
