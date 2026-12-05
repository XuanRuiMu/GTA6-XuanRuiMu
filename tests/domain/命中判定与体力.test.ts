import { test } from 'node:test';
import assert from 'node:assert/strict';
import { 判定命中部位, 命中部位伤害, 判定命中档位, 允许断肢, 命中部位伤害倍率_待补充, 命中部位分界_待校准, 断肢霰弹距离米_待补充 } from '../../shared/domain/战斗领域.js';
import { 体力参数, 体力上限, 冲刺判定速度 } from '../../shared/domain/玩家状态.js';
import { 近战招式表, 是近战招式 } from '../../shared/domain/武器定义.js';
import { 创建战斗输入总线, 近战长按阈值毫秒, type 战斗派发事件 } from '../../client/ui/战斗输入.js';

test('命中部位_顶部头部_底部腿脚_中段躯干', () => {
  assert.equal(判定命中部位(0.95), '头');
  assert.equal(判定命中部位(命中部位分界_待校准.头下限), '头');
  assert.equal(判定命中部位(0.6), '躯干');
  assert.equal(判定命中部位(0.2), '腿');
  assert.equal(判定命中部位(0.05), '脚');
  assert.equal(判定命中部位(Number.NaN), '躯干');
  assert.equal(判定命中部位(2), '头');
});

test('命中部位_横向偏移出内侧才判手', () => {
  assert.equal(判定命中部位(0.6, 0.1), '躯干');
  assert.equal(判定命中部位(0.6, 命中部位分界_待校准.手横向下限), '手');
  assert.equal(判定命中部位(0.95, 0.9), '头');
});

test('命中部位倍率_头部一枪手枪满血致死_四肢低于躯干', () => {
  assert.equal(命中部位伤害(25, '头'), 100);
  assert.equal(命中部位伤害(25, '躯干'), 25);
  assert.ok(命中部位伤害倍率_待补充.头 > 命中部位伤害倍率_待补充.躯干);
  assert.ok(命中部位伤害倍率_待补充.手 < 命中部位伤害倍率_待补充.躯干);
  assert.ok(命中部位伤害倍率_待补充.脚 < 命中部位伤害倍率_待补充.腿);
  assert.equal(命中部位伤害(-5, '头'), 0);
});

test('命中档位_白受伤_黄失能_红击杀', () => {
  assert.equal(判定命中档位('躯干', 60), '白');
  assert.equal(判定命中档位('头', 60), '白');
  assert.equal(判定命中档位('腿', 20), '黄');
  assert.equal(判定命中档位('脚', 5), '黄');
  assert.equal(判定命中档位('躯干', 20), '白');
  assert.equal(判定命中档位('腿', 0), '红');
  assert.equal(判定命中档位('头', -1), '红');
});

test('断肢_只有近距离霰弹爆头成立', () => {
  assert.equal(允许断肢('shotgun', '头', 断肢霰弹距离米_待补充), true);
  assert.equal(允许断肢('shotgun', '头', 断肢霰弹距离米_待补充 + 0.5), false);
  assert.equal(允许断肢('pistol', '头', 3), false);
  assert.equal(允许断肢('shotgun', '躯干', 3), false);
  assert.equal(允许断肢('shotgun', '头', Number.NaN), false);
});

test('近战招式_轻重两档只有轻击与重击', () => {
  assert.equal(是近战招式('轻击'), true);
  assert.equal(是近战招式('重击'), true);
  assert.equal(是近战招式('格挡'), false);
  assert.ok(近战招式表.重击.伤害 > 近战招式表.轻击.伤害);
  assert.ok(近战招式表.重击.冷却毫秒 > 近战招式表.轻击.冷却毫秒);
});

test('体力_常量取正且冲刺门槛高于步行', () => {
  assert.equal(体力参数.上限, 体力上限);
  assert.ok(体力参数.冲刺每秒消耗_待校准 > 0);
  assert.ok(体力参数.恢复每秒_待校准 > 0);
  assert.ok(冲刺判定速度 > 4);
  assert.ok(体力参数.冲刺判定速度 >= 4);
});

test('近战输入_短按派发轻击_长按只派发一次重击', () => {
  const 事件: 战斗派发事件[] = [];
  let 时刻 = 0;
  const 总线 = 创建战斗输入总线({ 派发: (事: 战斗派发事件) => 事件.push(事), 现在: () => 时刻, 取武器: () => 'fists' });
  总线.设置键鼠({ 射击: true });
  assert.equal(事件.length, 0, '按下瞬间不得立刻出拳');
  时刻 += 50;
  总线.每帧(时刻);
  总线.设置键鼠({ 射击: false });
  assert.deepEqual(事件.map(项 => 项.类型), ['近战']);
  assert.deepEqual(事件[0], { 类型: '近战', 来源: '键鼠', 招式: '轻击' });
  事件.length = 0;
  总线.设置键鼠({ 射击: true });
  时刻 += 近战长按阈值毫秒;
  总线.每帧(时刻);
  时刻 += 200;
  总线.每帧(时刻);
  总线.设置键鼠({ 射击: false });
  assert.deepEqual(事件.map(项 => 项.类型), ['近战']);
  assert.equal(事件[0]?.类型 === '近战' ? 事件[0].招式 : '', '重击');
});

test('近战输入_持枪时按键仍走开火', () => {
  const 事件: 战斗派发事件[] = [];
  const 总线 = 创建战斗输入总线({ 派发: (事: 战斗派发事件) => 事件.push(事), 现在: () => 0, 取武器: () => 'pistol' });
  总线.设置键鼠({ 射击: true });
  assert.deepEqual(事件.map(项 => 项.类型), ['开火']);
  事件.length = 0;
  总线.设置键鼠({ 射击: false });
  assert.equal(事件.length, 0, '松手不得补发近战');
});
