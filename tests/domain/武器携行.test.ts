import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  武器顺序,
  计算携行,
  规范携行,
  校验携行,
  携行武器,
  是否携行,
  卸下携行,
  装上携行,
  替换携行,
  储物武器,
  携行余量,
  长枪可见性,
  长枪可见
} from '../../shared/domain/武器定义.js';
import { 双持视图 } from '../../client/ui/双持HUD.js';

const 全拥有 = Object.fromEntries(武器顺序.map(编号 => [编号, true])) as Record<string, boolean>;

test('储物_卸下与装上长枪受二加二容量约束', () => {
  const 默认 = 计算携行(全拥有);
  assert.deepEqual(默认.长枪, ['shotgun', 'rifle']);
  assert.deepEqual(储物武器(全拥有, 默认), ['sniper']);
  assert.equal(携行余量(默认, '长枪'), 0);
  assert.equal(携行余量(默认, '手枪'), 0);

  const 卸步枪 = 卸下携行(全拥有, 默认, 'rifle');
  assert.equal(卸步枪.ok, true);
  assert.deepEqual(卸步枪.携行.长枪, ['shotgun']);
  assert.deepEqual(储物武器(全拥有, 卸步枪.携行), ['rifle', 'sniper']);
  assert.equal(携行余量(卸步枪.携行, '长枪'), 1);
  assert.equal(校验携行(全拥有, 卸步枪.携行).合法, true);

  const 装狙击 = 装上携行(全拥有, 卸步枪.携行, 'sniper');
  assert.equal(装狙击.ok, true);
  assert.deepEqual(装狙击.携行.长枪, ['shotgun', 'sniper']);
  assert.deepEqual(储物武器(全拥有, 装狙击.携行), ['rifle']);

  const 再装 = 装上携行(全拥有, 装狙击.携行, 'rifle');
  assert.equal(再装.ok, false);
  assert.equal(再装.原因, '携行已满');
  assert.deepEqual(再装.携行.长枪, ['shotgun', 'sniper']);
});

test('储物_拒绝非法存取并保留原携行', () => {
  const 默认 = 计算携行(全拥有);
  assert.equal(卸下携行(全拥有, 默认, 'sniper').原因, '未携行');
  assert.equal(卸下携行(全拥有, 默认, 'fists').原因, '空手不可存取');
  assert.equal(卸下携行(全拥有, 默认, 'nope').原因, '未知武器');
  assert.equal(装上携行(全拥有, 默认, 'nope').原因, '未知武器');
  assert.equal(装上携行(全拥有, 默认, 'fists').原因, '空手不可存取');
  assert.equal(装上携行({ fists: true }, 计算携行({ fists: true }), 'rifle').原因, '未拥有');
  assert.equal(装上携行(全拥有, 默认, 'pistol').原因, '已携行');
  const 缺手 = 卸下携行({ fists: true, pistol: true }, { 空手: ['fists'], 手枪: ['pistol'] }, 'pistol');
  assert.equal(缺手.ok, true);
  assert.deepEqual(缺手.携行.手枪, []);
  assert.deepEqual(缺手.携行.空手, ['fists']);
});

test('长枪可见性_背带与手持随当前武器切换', () => {
  const 携行 = 计算携行(全拥有, 'fists');
  assert.deepEqual(长枪可见性(携行, 'rifle'), [
    { 武器: 'shotgun', 位置: '背带' },
    { 武器: 'rifle', 位置: '手持' }
  ]);
  assert.deepEqual(长枪可见性(携行, 'fists'), [
    { 武器: 'shotgun', 位置: '背带' },
    { 武器: 'rifle', 位置: '背带' }
  ]);
  assert.deepEqual(长枪可见性(携行, 'shotgun'), [
    { 武器: 'shotgun', 位置: '手持' },
    { 武器: 'rifle', 位置: '背带' }
  ]);
  const 单长枪 = 计算携行({ fists: true, rifle: true });
  assert.deepEqual(长枪可见性(单长枪, 'fists'), [{ 武器: 'rifle', 位置: '背带' }]);
  assert.deepEqual(长枪可见性(单长枪, 'rifle'), [{ 武器: 'rifle', 位置: '手持' }]);
  assert.deepEqual(长枪可见性(计算携行({ fists: true, pistol: true }), 'pistol'), []);
  assert.equal(长枪可见(携行, 'fists'), true);
  assert.equal(长枪可见(计算携行({ fists: true }), 'fists'), false);
});

test('双持_副手数据独立时左右弹药各自结算', () => {
  const 独立 = 双持视图({
    weapon: 'pistol',
    weapons: { pistol: { magazine: 12, reserve: 48 } },
    主动手: '右',
    副手: { 武器id: 'pistol', magazine: 5, reserve: 7 }
  });
  assert.equal(独立.显示, true);
  assert.deepEqual(独立.块.map(块 => [块.手, 块.弹匣, 块.备弹, 块.活动, 块.共用弹池]), [
    ['左', 5, 7, false, false],
    ['右', 12, 48, true, false]
  ]);
  const 左手 = 双持视图({
    weapon: 'pistol',
    weapons: { pistol: { magazine: 12, reserve: 48 } },
    主动手: '左',
    副手: { 武器id: 'pistol', magazine: 5, reserve: 7 }
  });
  assert.deepEqual(左手.块.map(块 => [块.手, 块.弹匣, 块.备弹, 块.活动]), [
    ['左', 12, 48, true],
    ['右', 5, 7, false]
  ]);
  const 不匹配 = 双持视图({
    weapon: 'pistol',
    weapons: { pistol: { magazine: 12, reserve: 48 } },
    主动手: '右',
    副手: { 武器id: 'smg', magazine: 5, reserve: 7 }
  });
  assert.deepEqual(不匹配.块.map(块 => [块.弹匣, 块.备弹, 块.共用弹池]), [[12, 48, true], [12, 48, true]]);
  const 无副手 = 双持视图({
    weapon: 'smg',
    weapons: { smg: { magazine: 30, reserve: 60 } },
    主动手: '左'
  });
  assert.deepEqual(无副手.块.map(块 => [块.弹匣, 块.备弹, 块.共用弹池]), [[30, 60, true], [30, 60, true]]);
  assert.equal(无副手.显示, false);
  assert.equal(双持视图({ weapon: 'pistol', weapons: { pistol: {} }, 副手: { 武器id: 'pistol', magazine: 1 } }).显示, true);
  assert.equal(双持视图({ weapon: 'pistol', weapons: { pistol: {} }, 副手: null }).显示, false);
});

test('拥有表_兼容布尔表与玩家武器对象表且拒绝原型链', () => {
  const 对象表 = {
    fists: { magazine: 0, reserve: 0 },
    pistol: { magazine: 12, reserve: 48 },
    rifle: { magazine: 30, reserve: 90 },
    sniper: { magazine: 5, reserve: 15 }
  };
  const 携行 = 计算携行(对象表);
  assert.deepEqual(携行.手枪, ['pistol']);
  assert.deepEqual(携行.长枪, ['rifle', 'sniper']);
  assert.equal(校验携行(对象表, 携行).合法, true);
  assert.equal(装上携行(对象表, 携行, 'shotgun').原因, '未拥有');
  assert.deepEqual(计算携行({ fists: false, pistol: {}, rifle: [] }).手枪, ['pistol']);
  assert.deepEqual(计算携行({ fists: false, pistol: {}, rifle: [] }).长枪, []);
  const 原型拥有 = Object.create({ sniper: true, grenade: true });
  assert.deepEqual(计算携行(原型拥有).长枪, []);
  assert.deepEqual(计算携行(原型拥有).爆炸物, []);
});

test('规范_缺类回退到默认携行而显式空数组仍清空', () => {
  const 部分 = 规范携行(全拥有, { 手枪: ['pistol'] });
  assert.deepEqual(部分.手枪, ['pistol']);
  assert.deepEqual(部分.长枪, ['shotgun', 'rifle']);
  assert.deepEqual(部分.爆炸物, ['grenade']);
  assert.equal(校验携行(全拥有, { 手枪: ['pistol'] }).合法, true);
  const 空长枪 = 规范携行(全拥有, { 长枪: [] });
  assert.deepEqual(空长枪.长枪, []);
  assert.deepEqual(空长枪.手枪, ['pistol', 'smg']);
  const 坏类型 = 规范携行(全拥有, { 手枪: 'pistol' });
  assert.deepEqual(坏类型.手枪, ['pistol', 'smg']);
  assert.equal(校验携行(全拥有, { 手枪: 'pistol' }).异常.some(项 => 项.原因 === '格式'), true);
});

test('校验_按已收下的项数算容量且非法项不占格', () => {
  const 含未知 = 校验携行(全拥有, { 长枪: ['nope', 'rifle', 'sniper'] });
  assert.equal(含未知.合法, false);
  assert.deepEqual(含未知.异常.map(项 => [项.武器, 项.原因]), [['nope', '未知武器']]);
  const 含重复 = 校验携行(全拥有, { 长枪: ['rifle', 'rifle', 'sniper'] });
  assert.deepEqual(含重复.异常.map(项 => [项.武器, 项.原因]), [['rifle', '重复']]);
  const 含错类 = 校验携行(全拥有, { 长枪: ['pistol', 'rifle', 'sniper'] });
  assert.deepEqual(含错类.异常.map(项 => [项.武器, 项.原因]), [['pistol', '类别不符']]);
  assert.equal(校验携行(全拥有, { 长枪: ['rifle', 'sniper'] }).合法, true);
  const 超限 = 校验携行(全拥有, { 长枪: ['shotgun', 'rifle', 'sniper'] });
  assert.deepEqual(超限.异常.map(项 => [项.武器, 项.原因]), [['sniper', '超限']]);
});

test('校验_不可序列化项与未知类别都不崩', () => {
  const 毒项 = Object.create(null);
  assert.doesNotThrow(() => 校验携行(全拥有, { 手枪: [毒项] }));
  const 毒结果 = 校验携行(全拥有, { 手枪: [毒项] });
  assert.equal(毒结果.异常[0]?.原因, '未知武器');
  const 未知类别 = 校验携行(全拥有, { 冷兵器: ['knife'] });
  assert.ok(未知类别.异常.some(项 => 项.原因 === '未知类别'));
  const 原型配置 = Object.create({ 手枪: ['pistol'] });
  const 规范 = 规范携行(全拥有, 原型配置);
  assert.deepEqual(规范.手枪, ['pistol', 'smg']);
});

test('读函数_先归一类别容量再去重且余量按携行算', () => {
  assert.deepEqual(携行武器({ 手枪: ['rifle'], 长枪: ['shotgun', 'rifle', 'sniper'] }), ['shotgun', 'rifle']);
  assert.equal(是否携行({ 长枪: ['shotgun', 'rifle', 'sniper'] }, 'sniper'), false);
  assert.deepEqual(长枪可见性({ 长枪: ['shotgun', 'rifle', 'sniper'] }, 'fists').map(项 => 项.武器), ['shotgun', 'rifle']);
  assert.equal(携行余量({ 长枪: ['rifle', 'rifle', 'nope'] }, '长枪'), 1);
  assert.equal(携行余量({ 手枪: ['pistol', 'smg'] }, '手枪'), 0);
});

test('替换_同类别原位换枪且拒绝错类与重复', () => {
  const 默认 = 计算携行(全拥有, 'rifle');
  assert.deepEqual(默认.长枪, ['rifle', 'shotgun']);
  const 换 = 替换携行(全拥有, 默认, 'rifle', 'sniper');
  assert.equal(换.ok, true);
  assert.deepEqual(换.携行.长枪, ['sniper', 'shotgun']);
  assert.equal(替换携行(全拥有, 默认, 'pistol', 'rifle').原因, '类别不符');
  assert.equal(替换携行(全拥有, 默认, 'rifle', 'shotgun').原因, '已携行');
  assert.equal(替换携行(全拥有, 默认, 'sniper', 'rifle').原因, '未携行');
  assert.equal(替换携行(全拥有, 默认, 'rifle', 'nope').原因, '未知武器');
  assert.equal(替换携行(全拥有, 默认, 'rifle', 'fists').原因, '空手不可存取');
});
