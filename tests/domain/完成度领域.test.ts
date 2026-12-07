import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  完成度分项表,
  完成度权重表,
  完成度总数表,
  完成度里程碑表,
  完成度领域,
  计算完成度,
  总完成比例,
  分项比例,
  分项已完成,
  百分比文本数值,
  里程碑达成,
  新达成里程碑,
  空完成度输入,
  type 完成度分项,
  type 完成度输入
} from '../../shared/domain/完成度领域.js';

function 权重定制(覆盖: Partial<Record<完成度分项, number>>): Record<完成度分项, number> {
  const 表 = Object.fromEntries(完成度分项表.map(分项 => [分项, 0])) as Record<完成度分项, number>;
  for (const [分项, 值] of Object.entries(覆盖)) 表[分项 as 完成度分项] = 值 as number;
  return 表;
}

function 总数定制(覆盖: Partial<Record<完成度分项, number>>): Record<完成度分项, number> {
  const 表 = Object.fromEntries(完成度分项表.map(分项 => [分项, 100])) as Record<完成度分项, number>;
  for (const [分项, 值] of Object.entries(覆盖)) 表[分项 as 完成度分项] = 值 as number;
  return 表;
}

test('完成度_权重和为1且覆盖全部分项', () => {
  assert.equal(完成度分项表.length, 8);
  const 和 = 完成度分项表.reduce((累计, 分项) => 累计 + 完成度权重表[分项], 0);
  assert.ok(Math.abs(和 - 1) < 1e-9, `权重和 ${和}`);
  for (const 分项 of 完成度分项表) assert.ok(完成度权重表[分项] > 0 && 完成度权重表[分项] < 1);
});

test('完成度_分项总数来自注册表', () => {
  for (const 分项 of 完成度分项表) assert.ok(Number.isInteger(完成度总数表[分项]) && 完成度总数表[分项] > 0);
  assert.equal(完成度总数表.任务, 8);
  assert.equal(完成度总数表.挑战, 22);
  assert.equal(完成度总数表.收藏, 12);
  assert.equal(完成度总数表.随机事件, 15);
  assert.equal(完成度总数表.载具收集, 7);
  assert.equal(完成度总数表.地名探索, 7);
});

test('完成度_全零输入为零且剩余清单按权重排序', () => {
  const 快照 = 计算完成度(空完成度输入);
  assert.equal(快照.总比例, 0);
  assert.equal(快照.百分比, 0);
  assert.equal(快照.分项.length, 8);
  assert.ok(快照.分项.every(项 => 项.已 === 0 && 项.比例 === 0));
  assert.equal(快照.剩余清单.length, 8);
  assert.deepEqual(快照.剩余清单[0].分项, '任务');
  for (let 序号 = 1; 序号 < 快照.剩余清单.length; 序号++) {
    assert.ok(快照.剩余清单[序号 - 1].缺口 >= 快照.剩余清单[序号].缺口);
  }
});

test('完成度_加权计算与手算一致', () => {
  const 输入: 完成度输入 = { 任务完成: 8, 挑战完成: 11, 金牌完成: 0, 收藏: 14, 随机事件: 15, 成就: 0, 室内: 0, 载具: 0, 地名: 0 };
  assert.equal(分项比例(输入, '任务'), 1);
  assert.equal(分项比例(输入, '挑战'), 0.5);
  assert.equal(分项比例(输入, '收藏'), 1);
  const 比例 = 总完成比例(输入);
  assert.ok(Math.abs(比例 - 0.475) < 1e-9, `实际 ${比例}`);
  const 快照 = 计算完成度(输入);
  assert.ok(Math.abs(快照.总比例 - 0.475) < 1e-9);
  assert.equal(快照.百分比, 47.5);
  const 任务项 = 快照.分项.find(项 => 项.分项 === '任务');
  assert.deepEqual({ 已: 任务项?.已, 总: 任务项?.总, 贡献: 任务项?.贡献 }, { 已: 8, 总: 8, 贡献: 0.2 });
  const 挑战项 = 快照.分项.find(项 => 项.分项 === '挑战');
  assert.equal(挑战项?.总, 22);
  assert.equal(挑战项?.已, 11);
  assert.ok(Math.abs((挑战项?.贡献 ?? 0) - 0.075) < 1e-12);
});

test('完成度_超出总数的输入被裁剪', () => {
  const 输入: 完成度输入 = { ...空完成度输入, 任务完成: 999, 收藏: 20 };
  assert.equal(分项已完成(输入, '任务'), 999);
  assert.equal(分项比例(输入, '任务'), 1);
  assert.equal(分项比例(输入, '收藏'), 1);
  const 快照 = 计算完成度(输入);
  assert.equal(快照.分项.find(项 => 项.分项 === '任务')?.已, 8);
  assert.equal(快照.剩余清单.some(项 => 项.分项 === '任务'), false);
});

test('完成度_里程碑边界249不触发250触发', () => {
  const 权重 = 权重定制({ 任务: 1 });
  const 总数 = 总数定制({ 任务: 1000 });
  const 低 = 总完成比例({ ...空完成度输入, 任务完成: 249 }, 权重, 总数);
  assert.ok(Math.abs(低 - 0.249) < 1e-12);
  assert.equal(里程碑达成(低, 完成度里程碑表[0]), false);
  assert.equal(新达成里程碑(低, []).length, 0);
  const 高 = 总完成比例({ ...空完成度输入, 任务完成: 250 }, 权重, 总数);
  assert.ok(Math.abs(高 - 0.25) < 1e-12);
  assert.equal(里程碑达成(高, 完成度里程碑表[0]), true);
  assert.deepEqual(新达成里程碑(高, []).map(项 => 项.百分比), [25]);
  assert.deepEqual(新达成里程碑(高, [25]).length, 0);
});

test('完成度_里程碑全达成与奖励表', () => {
  assert.deepEqual(完成度里程碑表.map(项 => 项.百分比), [25, 50, 75, 100]);
  const 快照 = 计算完成度({ 任务完成: 8, 挑战完成: 14, 金牌完成: 8, 收藏: 14, 随机事件: 15, 成就: 完成度总数表.成就, 室内: 57, 载具: 7, 地名: 7 });
  assert.ok(Math.abs(快照.总比例 - 1) < 1e-9);
  assert.equal(快照.百分比, 100);
  assert.ok(快照.里程碑.every(项 => 项.已达成));
  assert.deepEqual(新达成里程碑(1, [], 完成度里程碑表).map(项 => 项.百分比), [25, 50, 75, 100]);
});

test('完成度_百分比保留一位小数', () => {
  assert.equal(百分比文本数值(0.474999), 47.5);
  assert.equal(百分比文本数值(0.47491), 47.5);
  assert.equal(百分比文本数值(1.2), 100);
  assert.equal(百分比文本数值(Number.NaN), 0);
});

test('完成度_里程碑领取一次性且未达成被拒', () => {
  const 领域 = new 完成度领域();
  assert.equal(领域.领取里程碑(0.1, 25).拒绝, '未达成');
  assert.equal(领域.领取里程碑(0.9, 33).拒绝, '里程碑不存在');
  const 首次 = 领域.领取里程碑(0.3, 25);
  assert.equal(首次.ok, true);
  assert.ok(首次.奖励 && 首次.奖励.现金 > 0);
  assert.equal(领域.领取里程碑(0.3, 25).拒绝, '已领取');
  assert.deepEqual(领域.待领里程碑(0.8).map(项 => 项.百分比), [50, 75]);
  const 快照 = 领域.快照({ ...空完成度输入 });
  assert.equal(快照.里程碑.find(项 => 项.百分比 === 25)?.已领取, true);
});

test('完成度_最近获得倒序且上限八条', () => {
  const 领域 = new 完成度领域();
  for (let 次 = 0; 次 < 10; 次++) 领域.记录获得('成就', `成就.测试${次}.标题`, 1000 + 次);
  const 最近 = 领域.最近获得();
  assert.equal(最近.length, 8);
  assert.equal(最近[0].标签键, '成就.测试9.标题');
  assert.equal(最近[7].标签键, '成就.测试2.标题');
  const 快照 = 领域.快照(空完成度输入);
  assert.equal(快照.最近获得.length, 8);
});

test('完成度_存档恢复只认同源里程碑与合法分项', () => {
  const 领域 = new 完成度领域();
  领域.记录获得('收藏', '收藏.收藏卡01', 5000);
  领域.领取里程碑(0.5, 50);
  const 存档 = 领域.存档();
  assert.equal(存档.版本, 1);
  const 新领域 = new 完成度领域();
  assert.equal(新领域.恢复(存档), 1);
  assert.deepEqual(新领域.最近获得().map(项 => 项.分项), ['收藏']);
  const 伪造 = new 完成度领域();
  伪造.恢复({ 版本: 1, 最近获得: [{ 分项: '伪造分项', 标签键: 'x', 时刻: 1 }, { 分项: '任务', 标签键: '任务.欢迎来到罪恶都市.标题', 时刻: 2 }], 里程碑已领: [25, 33, 100, 100] });
  assert.deepEqual(伪造.最近获得().map(项 => 项.分项), ['任务']);
  assert.deepEqual(伪造.存档().里程碑已领, [25, 100]);
  assert.equal(伪造.领取里程碑(1, 25).拒绝, '已领取');
  assert.equal(新完成度实例恢复空().最近获得().length, 0);
});

function 新完成度实例恢复空(): 完成度领域 {
  const 领域 = new 完成度领域();
  领域.恢复(null);
  return 领域;
}
