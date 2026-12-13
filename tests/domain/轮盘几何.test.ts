import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  轮盘参数, 轮盘页签表, 轮盘槽位类别表, 槽位角度, 角度弧度, 角度转槽位, 槽位类别, 类别槽位,
  指针角度度, 方向转槽位, 应取消选择, 触屏越过阈值, 固定槽位, 页签槽位, 规范页签,
  武器弹药显示, 槽位方位坐标, 弹簧缩放
} from '../../shared/domain/轮盘几何.js';
import {
  武器顺序, 计算携行, 规范携行, 校验携行, 携行武器, 是否携行, 携行容量, 携行类别顺序, 取携行类别
} from '../../shared/domain/武器定义.js';
import { 取动作元数据 } from '../../shared/domain/输入方案.js';

const 近似 = (实际: number, 期望: number, 容差 = 1e-9) => assert.ok(Math.abs(实际 - 期望) <= 容差, `${实际} 应接近 ${期望}`);

const 全拥有 = Object.fromEntries(武器顺序.map(编号 => [编号, true])) as Record<string, boolean>;

test('轮盘_固定八槽顺序是空手手枪二长枪二近战爆炸物装备', () => {
  assert.equal(轮盘参数.槽位数, 8);
  assert.deepEqual([...轮盘槽位类别表], ['空手', '手枪', '手枪', '长枪', '长枪', '近战', '爆炸物', '装备']);
  assert.deepEqual([...轮盘页签表], ['武器']);
  assert.equal(规范页签('投掷物'), '武器');
  assert.equal(规范页签(undefined), '武器');
  for (let 索引 = 0; 索引 < 8; 索引++) assert.equal(槽位角度(索引), 索引 * 45);
  assert.equal(槽位角度(8), 0);
  assert.equal(槽位角度(-1), 315);
  近似(角度弧度(0), -Math.PI / 2);
  近似(角度弧度(2), 0);
  近似(角度弧度(4), Math.PI / 2);
  assert.equal(槽位类别(0), '空手');
  assert.equal(槽位类别(1), '手枪');
  assert.equal(槽位类别(4), '长枪');
  assert.equal(槽位类别(5), '近战');
  assert.equal(槽位类别(6), '爆炸物');
  assert.equal(槽位类别(7), '装备');
  assert.equal(槽位类别(8), '空手');
  assert.equal(槽位类别(-1), null);
  assert.equal(槽位类别(Number.NaN), null);
  assert.deepEqual(类别槽位('手枪'), [1, 2]);
  assert.deepEqual(类别槽位('长枪'), [3, 4]);
  assert.deepEqual(类别槽位('近战'), [5]);
  for (const 类别 of 携行类别顺序) {
    assert.equal(轮盘槽位类别表.filter(值 => 值 === 类别).length, 携行容量[类别], `${类别}的槽数与携行容量必须同源`);
  }
});

test('携行_默认两把手枪与两把长枪且当前武器排同类第一', () => {
  const 无当前 = 计算携行(全拥有);
  assert.deepEqual(无当前.手枪, ['pistol', 'smg']);
  assert.deepEqual(无当前.长枪, ['shotgun', 'rifle']);
  assert.deepEqual(无当前.爆炸物, ['grenade']);
  assert.deepEqual(无当前.空手, ['fists']);
  assert.equal(全部数量(无当前), 6);
  const 步枪 = 计算携行(全拥有, 'rifle');
  assert.deepEqual(步枪.长枪, ['rifle', 'shotgun']);
  const 狙击 = 计算携行(全拥有, 'sniper');
  assert.deepEqual(狙击.长枪, ['sniper', 'shotgun']);
  assert.equal(携行武器(狙击).includes('rifle'), false);
  for (const 类别 of ['手枪', '长枪'] as const) assert.equal(狙击[类别]?.length, 携行容量[类别]);
  assert.equal(是否携行(狙击, 'sniper'), true);
  assert.equal(是否携行(狙击, 'rifle'), false);
  assert.equal(是否携行(狙击, 'nope'), false);
});

test('携行_只算真实拥有且空手永远在', () => {
  assert.deepEqual(计算携行({}).空手, ['fists']);
  assert.deepEqual(计算携行({}).手枪, []);
  assert.deepEqual(计算携行({ fists: true, pistol: true }).手枪, ['pistol']);
  assert.deepEqual(计算携行({ pistol: 'yes', rifle: 1 }).手枪, []);
  assert.deepEqual(计算携行(null).长枪, []);
  assert.deepEqual(计算携行(undefined, null).长枪, []);
  assert.deepEqual(计算携行({ sniper: true }, 'sniper').长枪, ['sniper']);
});

test('携行_显式配置按容量截断并过滤非拥有与错类', () => {
  const 配置 = {
    空手: ['fists'],
    手枪: ['smg', 'pistol', 'pistol'],
    长枪: ['rifle', 'pistol', 'nope', 'sniper', 'shotgun'],
    爆炸物: ['grenade']
  };
  const 规范 = 规范携行(全拥有, 配置);
  assert.deepEqual(规范.手枪, ['smg', 'pistol']);
  assert.deepEqual(规范.长枪, ['rifle', 'sniper']);
  assert.deepEqual(规范.爆炸物, ['grenade']);
  assert.deepEqual(规范.空手, ['fists']);
  assert.deepEqual(规范.近战, []);
  const 无空手 = 规范携行(全拥有, { 手枪: ['pistol'] });
  assert.deepEqual(无空手.空手, ['fists']);
  const 未拥有 = 规范携行({ fists: true }, { 长枪: ['rifle'] });
  assert.deepEqual(未拥有.长枪, []);
  const 非数组 = 规范携行(全拥有, { 手枪: 'pistol' });
  assert.deepEqual(非数组.手枪, ['pistol', 'smg']);
});

test('携行_校验区分超限未拥有类别不符未知重复与格式', () => {
  assert.equal(校验携行(全拥有, 计算携行(全拥有)).合法, true);
  const 超限 = 校验携行(全拥有, { 长枪: ['shotgun', 'rifle', 'sniper'] });
  assert.equal(超限.合法, false);
  assert.ok(超限.异常.some(项 => 项.武器 === 'sniper' && 项.原因 === '超限'));
  const 未拥有 = 校验携行({ fists: true }, { 长枪: ['rifle'] });
  assert.ok(未拥有.异常.some(项 => 项.武器 === 'rifle' && 项.原因 === '未拥有'));
  const 类别不符 = 校验携行(全拥有, { 手枪: ['rifle'] });
  assert.ok(类别不符.异常.some(项 => 项.武器 === 'rifle' && 项.原因 === '类别不符'));
  const 未知 = 校验携行(全拥有, { 手枪: ['nope'] });
  assert.ok(未知.异常.some(项 => 项.武器 === 'nope' && 项.原因 === '未知武器'));
  const 重复 = 校验携行(全拥有, { 手枪: ['pistol', 'pistol'] });
  assert.ok(重复.异常.some(项 => 项.武器 === 'pistol' && 项.原因 === '重复'));
  const 格式 = 校验携行(全拥有, null);
  assert.equal(格式.合法, false);
  assert.equal(格式.异常[0]?.原因, '格式');
  assert.equal(取携行类别('pistol'), '手枪');
  assert.equal(取携行类别('rifle'), '长枪');
  assert.equal(取携行类别('nope'), null);
});

test('轮盘槽位_固定表把携行武器放进对应类别格', () => {
  const 携行 = 计算携行(全拥有, 'rifle');
  const 槽位 = 固定槽位(携行);
  assert.equal(槽位.length, 8);
  assert.deepEqual(槽位.map(项 => 项.类别), ['空手', '手枪', '手枪', '长枪', '长枪', '近战', '爆炸物', '装备']);
  assert.deepEqual(槽位.map(项 => 项.武器), ['fists', 'pistol', 'smg', 'rifle', 'shotgun', null, 'grenade', null]);
  assert.deepEqual(槽位.map(项 => 项.角度度), [0, 45, 90, 135, 180, 225, 270, 315]);
  assert.deepEqual(固定槽位(携行).map(项 => 项.索引), [0, 1, 2, 3, 4, 5, 6, 7]);
  const 兼容槽 = 页签槽位('投掷物');
  assert.equal(兼容槽.length, 8);
  assert.ok(兼容槽.every(项 => 项.武器 === null));
  assert.deepEqual(兼容槽.map(项 => 项.类别), [...轮盘槽位类别表]);
  assert.deepEqual(页签槽位('武器', 携行).map(项 => 项.武器), ['fists', 'pistol', 'smg', 'rifle', 'shotgun', null, 'grenade', null]);
  assert.equal(页签槽位('武器', 携行).find(项 => 项.武器 === 'rifle')?.索引, 3, '兼容层带携行后才能找到当前武器槽');
});

test('轮盘槽位_空槽没有武器而携行格有武器', () => {
  const 拥有 = { fists: true, pistol: true, smg: true, grenade: true };
  const 槽位 = 固定槽位(计算携行(拥有));
  assert.deepEqual(槽位.map(项 => 项.武器), ['fists', 'pistol', 'smg', null, null, null, 'grenade', null]);
  assert.equal(槽位[3].武器, null);
  assert.equal(槽位[5].武器, null);
  assert.equal(槽位[7].武器, null);
  const 显式 = 固定槽位(规范携行({ ...拥有, sniper: true }, { 手枪: ['smg'], 长枪: ['sniper'] }));
  assert.deepEqual(显式.map(项 => 项.武器), ['fists', 'smg', null, 'sniper', null, null, 'grenade', null]);
});

test('轮盘弹药_按武器给弹匣与备弹并对退化输入隐藏', () => {
  const 数据 = { pistol: { magazine: 5, reserve: 30 }, fists: {}, grenade: { magazine: 1, reserve: 2 } };
  assert.deepEqual(武器弹药显示('pistol', 数据), { 主: '5', 副: '/ 30', 显示: true });
  assert.deepEqual(武器弹药显示('grenade', 数据), { 主: '1', 副: '/ 2', 显示: true });
  assert.equal(武器弹药显示('fists', 数据).显示, false);
  assert.equal(武器弹药显示('rifle', 数据).显示, false);
  assert.equal(武器弹药显示('nope', 数据).显示, false);
  assert.equal(武器弹药显示(null, 数据).显示, false);
  assert.deepEqual(武器弹药显示('pistol', { pistol: { magazine: -3, reserve: 7 } }), { 主: '0', 副: '/ 7', 显示: true });
  assert.equal(武器弹药显示('pistol', { pistol: { magazine: null, reserve: null } }).显示, false);
  assert.deepEqual(武器弹药显示('pistol', { pistol: { magazine: '12', reserve: 24 } }), { 主: '0', 副: '/ 24', 显示: true });
  assert.deepEqual(武器弹药显示('pistol', { pistol: { magazine: 5, reserve: 'x' } }), { 主: '5', 副: '', 显示: true });
  assert.deepEqual(武器弹药显示('pistol', { pistol: { magazine: 1e21, reserve: 1e21 } }), { 主: '999999', 副: '/ 999999', 显示: true });
  assert.equal(武器弹药显示('pistol', { pistol: { magazine: 0, reserve: 0 } }).显示, true);
  assert.equal(武器弹药显示('pistol', null as unknown as Record<string, { magazine?: unknown; reserve?: unknown }>).显示, false);
});

test('轮盘指针_角度死区取消与触屏阈值', () => {
  for (let 索引 = 0; 索引 < 8; 索引++) assert.equal(角度转槽位(索引 * 45), 索引);
  assert.equal(角度转槽位(0.1), 0);
  assert.equal(角度转槽位(359.9), 0);
  assert.equal(角度转槽位(22.6), 1);
  assert.equal(角度转槽位(-0.1), 0);
  assert.equal(角度转槽位(Number.NaN), -1);
  assert.equal(方向转槽位({ 横: 0, 纵: -0.6 }, 1), 0);
  assert.equal(方向转槽位({ 横: 0.6, 纵: 0 }, 1), 2);
  assert.equal(方向转槽位({ 横: -0.6, 纵: 0.6 }, 1), 5);
  assert.equal(方向转槽位({ 横: 0.1, 纵: 0.05 }, 1), null);
  assert.equal(方向转槽位({ 横: 0.19, 纵: 0 }, 1), 2);
  assert.equal(方向转槽位({ 横: 0.5, 纵: 0 }, 0), null);
  近似(指针角度度({ 横: 0, 纵: -1 }), 0);
  近似(指针角度度({ 横: 1, 纵: 0 }), 90);
  近似(指针角度度({ 横: 0, 纵: 1 }), 180);
  近似(指针角度度({ 横: -1, 纵: 0 }), 270);
  assert.equal(触屏越过阈值({ 横: 0.1, 纵: 0 }, 1), false);
  assert.equal(触屏越过阈值({ 横: 0.25, 纵: 0 }, 1), true);
  assert.equal(应取消选择({ 横: 1.0, 纵: 0 }, 1), false);
  assert.equal(应取消选择({ 横: 1.2, 纵: 0 }, 1), true);
  assert.equal(应取消选择({ 横: 1.2, 纵: 0 }, 0), false);
});

test('轮盘方位_坐标与弹簧曲线落在预期区间', () => {
  const 上 = 槽位方位坐标(0, 100);
  近似(上.横, 0);
  近似(上.纵, -100);
  const 右 = 槽位方位坐标(2, 100);
  近似(右.横, 100);
  近似(右.纵, 0);
  近似(弹簧缩放(0), 0.88);
  近似(弹簧缩放(1), 1);
  assert.ok(弹簧缩放(0.5) > 0.88);
  assert.equal(弹簧缩放(Number.NaN), 1);
});

test('输入方案_武器轮盘在步行与载具上下文都能打开', () => {
  assert.deepEqual(取动作元数据('武器轮盘')?.上下文, ['世界', '载具']);
  assert.deepEqual(取动作元数据('武器轮盘')?.类别, '边沿');
});

function 全部数量(携行: Record<string, readonly string[] | undefined>): number {
  return Object.values(携行).reduce((总, 列表) => 总 + (列表?.length ?? 0), 0);
}
