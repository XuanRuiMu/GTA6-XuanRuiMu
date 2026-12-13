import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  推断射击档位,
  推进连发记录,
  连发记录空,
  射击节奏参数,
  血迹参数,
  新建血迹池,
  投放血迹,
  活跃血迹数,
  血迹落点高度,
  可见断肢,
  命中部位伤害,
  射击命中伤害,
  单发伤害上限
} from '../../shared/domain/战斗领域.js';

test('档位推断_瞄准优先于按住_连发中开镜必须进精准', () => {
  assert.equal(推断射击档位({ 瞄准: true, 按住: true }), '精准', 'ADS 连发时必须能进精准档');
  assert.equal(推断射击档位({ 瞄准: true }), '精准');
  assert.equal(推断射击档位({ 按住: true }), '连发');
  assert.equal(推断射击档位({}), '点射');
  assert.equal(推断射击档位({ 瞄准: 'yes', 按住: 1 }), '点射', '非布尔真值不算');
});

test('连发记录_换枪立刻从第一发重新计', () => {
  const 首 = 推进连发记录(连发记录空, { 武器: 'smg', 现在毫秒: 0, 间隔毫秒: 75 });
  assert.deepEqual({ 序号: 首.序号, 重置: 首.重置 }, { 序号: 0, 重置: true });
  let 记 = 首.记录;
  for (let 序 = 1; 序 <= 5; 序++) 记 = 推进连发记录(记, { 武器: 'smg', 现在毫秒: 序 * 75, 间隔毫秒: 75 }).记录;
  const 同枪 = 推进连发记录(记, { 武器: 'smg', 现在毫秒: 6 * 75, 间隔毫秒: 75 });
  assert.equal(同枪.序号, 6);
  assert.equal(同枪.重置, false);
  const 换枪 = 推进连发记录(记, { 武器: 'sniper', 现在毫秒: 6 * 75 + 10, 间隔毫秒: 1500 / 60 * 1000 / 1500 });
  assert.equal(换枪.序号, 0, '换枪首发必须是第 0 发');
  assert.equal(换枪.重置, true);
  assert.equal(换枪.记录.武器, 'sniper');
});

test('连发记录_停火超时与非法输入都重置且序号封顶', () => {
  const 记 = { 武器: 'rifle', 序号: 4, 毫秒: 1000 };
  assert.equal(推进连发记录(记, { 武器: 'rifle', 现在毫秒: 1000 + 120 * 2 + 1, 间隔毫秒: 120 }).序号, 0);
  assert.equal(推进连发记录(记, { 武器: 'rifle', 现在毫秒: 1000 + 240, 间隔毫秒: 120 }).序号, 5, '恰好两倍间隔仍在连发');
  assert.equal(推进连发记录({ 武器: 'rifle', 序号: 99, 毫秒: 0 }, { 武器: 'rifle', 现在毫秒: 10, 间隔毫秒: 120 }).序号, 射击节奏参数.连发序号上限);
  assert.equal(推进连发记录(记, { 武器: '', 现在毫秒: 1000 }).序号, 0);
  assert.equal(推进连发记录(记, { 武器: 'rifle', 现在毫秒: Number.NaN }).序号, 0);
  assert.equal(推进连发记录(记, { 武器: 'rifle', 现在毫秒: 1010, 计入: false }).序号, 0, '非连发档必须清零');
});

test('血迹落点_街面命中按真实地面_屋顶与悬空一律不画', () => {
  const 街面 = 血迹落点高度({ 命中Y: 1.4, 地面高度: 0.22 });
  assert.equal(街面, 0.22, '街面命中必须落在真实地面高度');
  const 高台 = 血迹落点高度({ 命中Y: 3.4, 地面高度: 2.2 });
  assert.equal(高台, 2.2, '高架/台阶命中按该处地面');
  assert.equal(血迹落点高度({ 命中Y: 20, 地面高度: 0.22 }), null, '屋顶命中不得压到街面');
  assert.equal(血迹落点高度({ 命中Y: 1.4, 地面高度: Number.NaN }), null, '拿不到地面高度宁可不画');
  assert.equal(血迹落点高度({ 命中Y: Number.NaN, 地面高度: 0.22 }), null);
  assert.equal(血迹落点高度({ 命中Y: -118.6, 地面高度: 0.22 }), null, '室内高度不得落到街面');
  assert.equal(血迹落点高度({ 命中Y: 1.4, 地面高度: 0.22, 容差米: 0.1 }), null, '容差收紧后必须拒绝');
});

test('血迹池_请求量级不合法时钳到上限且游标永不错位', () => {
  const 大池 = 新建血迹池(1e10, -5);
  assert.ok(大池.地面.length <= 血迹参数.最大槽数);
  assert.equal(大池.墙面.length, 0);
  const 池 = 新建血迹池(4, 2);
  池.地面游标 = 2 ** 53;
  const 位1 = 投放血迹(池, '地面', 1, 0).槽位;
  const 位2 = 投放血迹(池, '地面', 1.1, 0).槽位;
  assert.notEqual(位1, 位2, '游标越过 2^53 后仍必须换槽，不许永远覆盖同一格');
  assert.deepEqual(活跃血迹数(池).地面, 2);
});

test('断肢门控_开关必须是严格布尔_血腥度走夹取', () => {
  const 基础 = { 武器: 'shotgun', 部位: '头' as const, 距离米: 2 };
  assert.equal(可见断肢({ ...基础, 血腥度: 3, 断肢开关: true }), '头');
  for (const 关 of [0, '0', null, undefined, false]) assert.equal(可见断肢({ ...基础, 血腥度: 3, 断肢开关: 关 }), null);
  assert.equal(可见断肢({ ...基础, 血腥度: 2.6, 断肢开关: true }), '头', '2.6 四舍五入到 3 档');
  assert.equal(可见断肢({ ...基础, 血腥度: 2.4, 断肢开关: true }), null);
  assert.equal(可见断肢({ ...基础, 血腥度: 'x', 断肢开关: true }), null);
});

test('伤害上限_脏值不得乘出 Infinity', () => {
  assert.equal(命中部位伤害(1e308, '头'), 单发伤害上限);
  assert.equal(命中部位伤害(Number.POSITIVE_INFINITY, '躯干'), 0);
  assert.equal(命中部位伤害(-5, '头'), 0);
  assert.equal(射击命中伤害({ 基础伤害: 1e308, 部位: '头', 武器: 'rifle', 档位: '精准' }), 单发伤害上限);
  assert.equal(射击命中伤害({ 基础伤害: Number.NaN, 部位: '躯干', 武器: 'pistol', 档位: '点射' }), 0);
  assert.ok(单发伤害上限 >= 200 * 8 * 4, '上限不得低于霰弹近距头部满伤');
});

test('渲染层_地面血迹必须查真实地面高度且室内不画', () => {
  const 源码 = readFileSync(new URL('../../client/world/js/射击反馈.js', import.meta.url), 'utf8');
  assert.ok(源码.includes('血迹落点高度({ 命中Y: 位置.y, 地面高度: this.取地面高度(位置.x, 位置.z) })'));
  assert.ok(源码.includes("import { 取街道地面高度 } from './城市网格.js';"));
  assert.ok(源码.includes('if (this.在室内()) return false;'));
  assert.ok(!源码.includes('Math.max(0.02, Math.min(0.12, 位置.y - 1.6))'), '不得把血迹 y 硬夹到街面');
});
