import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  成就注册表,
  成就分类表,
  成就领域,
  成就总数,
  领域事件清单,
  称号表,
  成就涂装表,
  成就载具表,
  空成就状态,
  推进条件,
  条件键,
  成就达成,
  成就比例,
  单一条件计数,
  领取奖励,
  计算成就汇总,
  构建成就面板数据,
  分类完成数,
  规范化成就状态,
  序列化成就,
  反序列化成就,
  隐藏成就标题键,
  type 成就条件,
  type 成就定义,
  type 成就状态
} from '../../shared/domain/成就领域.js';
import type { 领域事件 } from '../../shared/domain/玩家状态.js';

const 造事件 = (type: string, payload: Record<string, unknown> = {}): 领域事件 => ({ type, payload } as 领域事件);

function 造单条(条件: readonly 成就条件[], 组合: '全部' | '任一' = '全部'): 成就定义 {
  return {
    id: '测试-单条',
    分类: '战斗',
    标题键: '成就.测试-单条.标题',
    描述键: '成就.测试-单条.描述',
    隐藏: false,
    条件,
    组合,
    奖励: { 现金: 100, 称号: '', 涂装: '', 载具: '' }
  };
}

function 解锁全部(状态: 成就状态): 成就状态 {
  状态.已解锁 = 成就注册表.map(项 => 项.id);
  return 状态;
}

test('成就_注册表至少六十条且id唯一', () => {
  assert.ok(成就总数() >= 60, `成就数 ${成就总数()} 少于 60`);
  const 表 = new Set(成就注册表.map(项 => 项.id));
  assert.equal(表.size, 成就注册表.length);
  assert.equal(new Set(成就注册表.map(项 => 项.分类)).size, 成就分类表.length);
});

test('成就_每条字段完整', () => {
  for (const 项 of 成就注册表) {
    assert.ok(项.id.length > 0, 'id 为空');
    assert.ok((成就分类表 as readonly string[]).includes(项.分类), `${项.id} 分类非法`);
    assert.ok(项.标题键.startsWith(`成就.${项.id}.`), `${项.id} 标题键不合规`);
    assert.ok(项.描述键.startsWith(`成就.${项.id}.`), `${项.id} 描述键不合规`);
    assert.equal(typeof 项.隐藏, 'boolean');
    assert.ok(项.条件.length >= 1, `${项.id} 无条件`);
    for (const 条件 of 项.条件) {
      assert.ok(领域事件清单.includes(条件.事件), `${项.id} 事件 ${条件.事件} 不在清单`);
      assert.ok(Number.isFinite(条件.阈值) && 条件.阈值 > 0, `${项.id} 阈值非法`);
      assert.ok(['单次', '计数', '去重计数', '累计数值', '峰值'].includes(条件.形态), `${项.id} 形态非法`);
      if (条件.形态 === '去重计数' || 条件.形态 === '累计数值' || 条件.形态 === '峰值') assert.ok(Boolean(条件.字段), `${项.id} 缺字段`);
    }
    assert.ok(Number.isFinite(项.奖励.现金) && 项.奖励.现金 >= 0, `${项.id} 奖励现金非法`);
    if (项.奖励.称号) assert.ok(Object.hasOwn(称号表, 项.奖励.称号), `${项.id} 称号 ${项.奖励.称号} 不存在`);
    if (项.奖励.涂装) assert.ok(Object.hasOwn(成就涂装表, 项.奖励.涂装), `${项.id} 涂装不存在`);
    if (项.奖励.载具) assert.ok(成就载具表.includes(项.奖励.载具), `${项.id} 载具不存在`);
    assert.ok(项.奖励.现金 > 0 || 项.奖励.称号 || 项.奖励.涂装 || 项.奖励.载具, `${项.id} 无奖励`);
  }
  assert.ok(成就注册表.filter(项 => 项.隐藏).length >= 5, '隐藏成就少于 5 条');
});

test('成就_事件名全部是既有领域事件', () => {
  const 源 = readFileSync(new URL('../../server/world/世界房间.ts', import.meta.url), 'utf8');
  for (const 项 of 成就注册表) {
    for (const 条件 of 项.条件) {
      assert.ok(源.includes(`type: '${条件.事件}'`), `${项.id} 的事件 ${条件.事件} 在世界房间中不存在`);
    }
  }
});

test('成就_单次条件触发一次即解锁', () => {
  const 领域 = new 成就领域([造单条([{ 事件: 'collect:test', 形态: '单次', 阈值: 1 }])]);
  assert.equal(领域.推进(造事件('其他事件')).length, 0);
  const 新 = 领域.推进(造事件('collect:test'));
  assert.equal(新.length, 1);
  assert.equal(新[0].id, '测试-单条');
  assert.equal(领域.推进(造事件('collect:test')).length, 0);
});

test('成就_计数条件逐次推进并在阈值封顶', () => {
  const 状态 = 空成就状态();
  const 定义 = 造单条([{ 事件: 'combat:hit', 形态: '计数', 阈值: 3 }]);
  const 键 = 条件键(定义.id, 0);
  for (let 次 = 1; 次 <= 5; 次++) 推进条件(状态, 键, 定义.条件[0], 造事件('combat:hit'));
  assert.equal(状态.进度[键], 3);
  assert.equal(成就达成(定义, 状态), true);
  assert.deepEqual(单一条件计数(定义, 状态), { 当前: 3, 目标: 3 });
  assert.equal(成就比例(定义, 状态), 1);
});

test('成就_计数未达阈值不解锁', () => {
  const 领域 = new 成就领域([造单条([{ 事件: 'combat:hit', 形态: '计数', 阈值: 3 }])]);
  assert.equal(领域.推进(造事件('combat:hit')).length, 0);
  assert.equal(领域.推进(造事件('combat:hit')).length, 0);
  assert.equal(领域.汇总().已完成, 0);
  assert.equal(领域.推进(造事件('combat:hit')).length, 1);
});

test('成就_去重计数按字段去重', () => {
  const 状态 = 空成就状态();
  const 定义 = 造单条([{ 事件: 'dive:discovered', 形态: '去重计数', 阈值: 2, 字段: 'pointId' }]);
  const 键 = 条件键(定义.id, 0);
  推进条件(状态, 键, 定义.条件[0], 造事件('dive:discovered', { pointId: '甲' }));
  推进条件(状态, 键, 定义.条件[0], 造事件('dive:discovered', { pointId: '甲' }));
  assert.equal(状态.进度[键], 1);
  assert.equal(成就达成(定义, 状态), false);
  推进条件(状态, 键, 定义.条件[0], 造事件('dive:discovered', { pointId: '乙' }));
  assert.equal(状态.进度[键], 2);
  assert.equal(成就达成(定义, 状态), true);
  assert.deepEqual(状态.去重[键], ['甲', '乙']);
});

test('成就_累计数值与峰值形态', () => {
  const 状态 = 空成就状态();
  const 累计定义 = 造单条([{ 事件: 'collection:found', 形态: '累计数值', 阈值: 10, 字段: 'focus' }]);
  const 峰值定义 = { ...造单条([{ 事件: 'economy:cashChanged', 形态: '峰值', 阈值: 100, 字段: 'cash' }]), id: '测试-峰值' };
  推进条件(状态, 条件键(累计定义.id, 0), 累计定义.条件[0], 造事件('collection:found', { focus: 4 }));
  推进条件(状态, 条件键(累计定义.id, 0), 累计定义.条件[0], 造事件('collection:found', { focus: 6 }));
  assert.equal(成就达成(累计定义, 状态), true);
  推进条件(状态, 条件键(峰值定义.id, 0), 峰值定义.条件[0], 造事件('economy:cashChanged', { cash: 80 }));
  推进条件(状态, 条件键(峰值定义.id, 0), 峰值定义.条件[0], 造事件('economy:cashChanged', { cash: 30 }));
  assert.equal(状态.进度[条件键(峰值定义.id, 0)], 80);
  assert.equal(成就达成(峰值定义, 状态), false);
  推进条件(状态, 条件键(峰值定义.id, 0), 峰值定义.条件[0], 造事件('economy:cashChanged', { cash: 120 }));
  assert.equal(成就达成(峰值定义, 状态), true);
});

test('成就_组合全部需要每个条件满足', () => {
  const 条件: 成就条件[] = [
    { 事件: 'combat:execute', 形态: '计数', 阈值: 2 },
    { 事件: 'combat:grab', 形态: '单次', 阈值: 1 }
  ];
  const 领域 = new 成就领域([造单条(条件)]);
  领域.推进(造事件('combat:execute'));
  领域.推进(造事件('combat:execute'));
  assert.equal(领域.汇总().已完成, 0);
  assert.equal(领域.推进(造事件('combat:grab')).length, 1);
});

test('成就_组合任一任一满足即解锁', () => {
  const 条件: 成就条件[] = [
    { 事件: 'combat:downed', 形态: '计数', 阈值: 2 },
    { 事件: 'police:down', 形态: '计数', 阈值: 2 }
  ];
  const 领域 = new 成就领域([造单条(条件, '任一')]);
  领域.推进(造事件('combat:downed'));
  领域.推进(造事件('police:down'));
  assert.equal(领域.汇总().已完成, 0);
  assert.equal(领域.推进(造事件('police:down')).length, 1);
});

test('成就_匹配字段过滤事件', () => {
  const 领域 = new 成就领域([造单条([{ 事件: 'casino:result', 形态: '计数', 阈值: 2, 匹配: { won: true } }])]);
  assert.equal(领域.推进(造事件('casino:result', { won: false })).length, 0);
  assert.equal(领域.推进(造事件('casino:result', { won: true })).length, 0);
  assert.equal(领域.推进(造事件('casino:result', { won: true })).length, 1);
});

test('成就_隐藏成就在未达成时不泄露标题', () => {
  const 隐藏 = 成就注册表.find(项 => 项.隐藏);
  assert.ok(隐藏);
  const 状态 = 空成就状态();
  const 行 = 构建成就面板数据(状态).find(项 => 项.id === 隐藏.id);
  assert.ok(行);
  assert.equal(行.标题键, 隐藏成就标题键);
  assert.notEqual(行.标题键, 隐藏.标题键);
  assert.equal(行.当前计数, null);
  assert.equal(行.进度, 0);
  状态.已解锁.push(隐藏.id);
  const 解锁后 = 构建成就面板数据(状态).find(项 => 项.id === 隐藏.id);
  assert.equal(解锁后?.标题键, 隐藏.标题键);
});

test('成就_解锁通知含分类与奖励', () => {
  const 领域 = new 成就领域();
  let 通知 = [] as ReturnType<成就领域['推进']>;
  for (let 次 = 0; 次 < 10; 次++) 通知 = 通知.concat(领域.推进(造事件('combat:hit')));
  const 命中 = 通知.find(项 => 项.id === '战斗-初试身手');
  assert.ok(命中);
  assert.equal(命中.分类, '战斗');
  assert.ok(命中.标题键.startsWith('成就.'));
  assert.ok(命中.奖励.现金 > 0);
});

test('成就_奖励一次性领取且重复领取被拒', () => {
  const 状态 = 空成就状态();
  assert.equal(领取奖励(状态, '战斗-初试身手').拒绝, '未解锁');
  assert.equal(领取奖励(状态, '不存在').拒绝, '成就不存在');
  状态.已解锁.push('战斗-初试身手');
  const 首次 = 领取奖励(状态, '战斗-初试身手');
  assert.equal(首次.ok, true);
  assert.deepEqual(首次.奖励, 成就注册表.find(项 => 项.id === '战斗-初试身手')?.奖励);
  const 二次 = 领取奖励(状态, '战斗-初试身手');
  assert.equal(二次.ok, false);
  assert.equal(二次.拒绝, '已领取');
  assert.equal(状态.已领取.length, 1);
});

test('成就_汇总统计与分类完成数', () => {
  const 状态 = 空成就状态();
  const 空汇总 = 计算成就汇总(状态);
  assert.equal(空汇总.已完成, 0);
  assert.equal(空汇总.总数, 成就注册表.length);
  assert.equal(空汇总.比例, 0);
  解锁全部(状态);
  const 满汇总 = 计算成就汇总(状态);
  assert.equal(满汇总.已完成, 成就注册表.length);
  assert.equal(满汇总.比例, 1);
  assert.equal(满汇总.隐藏已完成, 满汇总.隐藏总数);
  assert.deepEqual(分类完成数(状态, '剧情'), { 已完成: 成就注册表.filter(项 => 项.分类 === '剧情').length, 总数: 成就注册表.filter(项 => 项.分类 === '剧情').length });
});

test('成就_面板数据每行含标题与进度', () => {
  const 行们 = 构建成就面板数据(空成就状态());
  assert.equal(行们.length, 成就注册表.length);
  for (const 行 of 行们) {
    assert.ok(行.标题键.length > 0);
    assert.ok(行.描述键.length > 0);
    assert.ok(Number.isFinite(行.进度) && 行.进度 >= 0 && 行.进度 <= 100);
    assert.equal(行.阈值, 100);
    assert.equal(typeof 行.已完成, 'boolean');
    assert.ok(Object.hasOwn(行, '奖励'));
  }
  const 战斗行 = 构建成就面板数据(空成就状态(), '战斗');
  assert.ok(战斗行.length > 0);
  assert.ok(战斗行.every(行 => 行.分类 === '战斗'));
});

test('成就_存档序列化与恢复只认白名单', () => {
  const 领域 = new 成就领域();
  for (let 次 = 0; 次 < 10; 次++) 领域.推进(造事件('combat:hit'));
  领域.领取('战斗-初试身手');
  const 存档 = 序列化成就(领域.快照());
  assert.equal(存档.版本, 1);
  const 恢复 = 反序列化成就(存档);
  assert.deepEqual(恢复.状态.已解锁, ['战斗-初试身手']);
  assert.deepEqual(恢复.状态.已领取, ['战斗-初试身手']);
  恢复.状态.进度[条件键('战斗-初试身手', 0)] = 10;
  assert.equal(成就达成(成就注册表.find(项 => 项.id === '战斗-初试身手')!, 恢复.状态), true);
  const 伪造 = 反序列化成就({ 版本: 1, 进度: { 恶意: 1 }, 去重: { 恶意: ['x'] }, 已解锁: ['伪造成就', '战斗-初试身手', '战斗-初试身手'], 已领取: ['伪造成就', '战斗-初试身手'] });
  assert.deepEqual(伪造.状态.已解锁, ['战斗-初试身手']);
  assert.deepEqual(伪造.状态.已领取, ['战斗-初试身手']);
  assert.equal(伪造.状态.进度.恶意, undefined);
  assert.equal(Object.keys(伪造.状态.去重).length, 0);
  assert.equal(规范化成就状态(null).已解锁.length, 0);
});

