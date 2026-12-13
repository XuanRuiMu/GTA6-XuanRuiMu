import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  命中部位顺序,
  命中部位效果表,
  命中部位伤害倍率,
  命中部位效果,
  判定命中部位,
  命中部位伤害,
  判定命中档位,
  断肢武器表,
  归类武器重量,
  判定断肢部位,
  允许断肢,
  可见断肢,
  断肢肢体码,
  断肢等级下限,
  断肢霰弹距离米_待补充
} from '../../shared/domain/战斗领域.js';
import { 血腥度上限 } from '../../shared/domain/血腥参数.js';

test('部位表_五部位齐全且倍率与旧表一致', () => {
  assert.deepEqual([...命中部位顺序], ['头', '躯干', '手', '腿', '脚']);
  assert.deepEqual({ ...命中部位伤害倍率 }, { 头: 4, 躯干: 1, 手: 0.6, 腿: 0.7, 脚: 0.55 });
  for (const 部位 of 命中部位顺序) {
    const 参数 = 命中部位效果表[部位];
    assert.equal(参数.伤害倍率, 命中部位伤害倍率[部位]);
    assert.ok(参数.喷溅强度 > 0, `${部位} 喷溅强度必须为正`);
    assert.ok(['致命', '重伤', '失能', '轻创'].includes(参数.效果), `${部位} 效果非法`);
    assert.equal(参数.可断肢, 部位 === '头' || 部位 === '手' || 部位 === '腿');
  }
  assert.equal(命中部位效果表.头.效果, '致命');
  assert.equal(命中部位效果表.腿.效果, '失能');
  assert.equal(命中部位效果('脚').伤害倍率, 0.55);
  assert.deepEqual(命中部位效果('不存在' as never), 命中部位效果表.躯干, '非法部位回落到躯干');
});

test('部位判定与伤害_高度分档与倍率换算保持旧语义', () => {
  assert.equal(判定命中部位(0.95), '头');
  assert.equal(判定命中部位(0.6), '躯干');
  assert.equal(判定命中部位(0.6, 0.8), '手');
  assert.equal(判定命中部位(0.2), '腿');
  assert.equal(判定命中部位(0.05), '脚');
  assert.equal(命中部位伤害(25, '头'), 100);
  assert.equal(命中部位伤害(25, '躯干'), 25);
  assert.equal(命中部位伤害(25, '腿'), 18);
  assert.equal(命中部位伤害(25, '脚'), 14);
  assert.equal(命中部位伤害(0, '头'), 0);
  assert.equal(判定命中档位('腿', 20), '黄');
  assert.equal(判定命中档位('头', 20), '白');
  assert.equal(判定命中档位('躯干', 0), '红');
});

test('断肢重量_霰弹最重_狙击居中_其余为轻', () => {
  assert.equal(归类武器重量('shotgun'), '重');
  assert.equal(归类武器重量('sniper'), '中');
  assert.equal(归类武器重量('rifle'), '轻');
  assert.equal(归类武器重量('pistol'), '轻');
  assert.equal(归类武器重量('smg'), '轻');
  assert.equal(归类武器重量('fists'), '轻');
  assert.deepEqual(Object.keys(断肢武器表).sort(), ['shotgun', 'sniper']);
});

test('断肢矩阵_重武器按距离断头与四肢_中武器只断近距爆头_轻武器永不断肢', () => {
  assert.equal(判定断肢部位('shotgun', '头', 6), '头');
  assert.equal(判定断肢部位('shotgun', '头', 6.01), null);
  assert.equal(判定断肢部位('shotgun', '手', 0), '左臂');
  assert.equal(判定断肢部位('shotgun', '手', 6, -1), '右臂');
  assert.equal(判定断肢部位('shotgun', '腿', 6, 1), '左腿');
  assert.equal(判定断肢部位('shotgun', '腿', 6.01, -1), null);
  assert.equal(判定断肢部位('shotgun', '脚', 3), null);
  assert.equal(判定断肢部位('shotgun', '躯干', 1), null);
  assert.equal(判定断肢部位('sniper', '头', 5), '头');
  assert.equal(判定断肢部位('sniper', '头', 5.01), null);
  assert.equal(判定断肢部位('sniper', '手', 1), null, '狙击不许断四肢');
  assert.equal(判定断肢部位('rifle', '手', 1), null);
  assert.equal(判定断肢部位('pistol', '头', 1), null);
  assert.equal(判定断肢部位('shotgun', '头', Number.NaN), null);
  assert.equal(判定断肢部位('shotgun', '头', -1), null, '负距离必须拒绝');
  assert.equal(判定断肢部位('shotgun', '头', '3' as unknown as number), '头', '数字字符串按数处理');
  assert.equal(允许断肢('shotgun', '手', 2), true);
  assert.equal(允许断肢('shotgun', '躯干', 2), false);
  assert.equal(断肢霰弹距离米_待补充, 6);
});

test('断肢门控_三档与开关是两道门_缺一不喷发', () => {
  assert.equal(断肢等级下限, 血腥度上限);
  assert.equal(断肢等级下限, 3);
  const 基础 = { 武器: 'shotgun', 部位: '腿' as const, 距离米: 3, 侧: -1 };
  assert.equal(可见断肢({ ...基础, 血腥度: 2, 断肢开关: true }), null);
  assert.equal(可见断肢({ ...基础, 血腥度: 3, 断肢开关: false }), null);
  assert.equal(可见断肢({ ...基础, 血腥度: 3, 断肢开关: true }), '右腿');
  assert.equal(可见断肢({ ...基础, 血腥度: 3, 断肢开关: true, 武器: 'sniper' }), null);
  assert.equal(可见断肢({ ...基础, 血腥度: 3, 断肢开关: true, 武器: 'shotgun', 距离米: 9 }), null);
  assert.equal(可见断肢({ 武器: 'shotgun', 部位: '头', 距离米: 2, 血腥度: 3, 断肢开关: true }), '头');
  assert.deepEqual({ ...断肢肢体码 }, { 无: 0, 左臂: 1, 右臂: 2, 头: 3, 左腿: 4, 右腿: 5 });
});
