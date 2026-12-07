import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { 构建轮盘视图, 页签文案 } from '../../client/ui/武器轮盘.js';
import { 近战状态视图 } from '../../client/ui/双持HUD.js';
import { 解析客户端消息 } from '../../shared/protocol/消息协议.js';
import { 安装近战键鼠输入, 闪避方向自按键, 近战按键表 } from '../../client/ui/战斗输入.js';
import { 轮盘参数, 槽位角度 } from '../../shared/domain/轮盘几何.js';

const 读 = (相对: string) => readFileSync(new URL(`../../${相对}`, import.meta.url), 'utf8');

test('轮盘视图_武器页八格且未拥有置灰', () => {
  const 视图 = 构建轮盘视图({ 页签: '武器', 拥有表: { fists: true, pistol: true }, 武器数据: { pistol: { magazine: 12, reserve: 24 } }, 当前武器: 'pistol', 选中索引: 1 });
  assert.equal(视图.页签, '武器');
  assert.equal(视图.槽位.length, 轮盘参数.槽位数);
  assert.equal(视图.槽位[0].武器, 'fists');
  assert.equal(视图.槽位[0].拥有, true);
  assert.equal(视图.槽位[1].拥有, true);
  assert.equal(视图.槽位[1].选中, true);
  assert.equal(视图.槽位[2].拥有, false);
  assert.ok(视图.槽位[1].名称.length > 0);
  assert.equal(视图.槽位[1].弹匣, '12');
  assert.equal(视图.槽位[1].备弹, '/ 24');
  assert.equal(视图.中心弹匣, '12 / 24');
  assert.ok(视图.提示.length > 0);
  assert.deepEqual(视图.槽位.map(项 => 项.索引), [0, 1, 2, 3, 4, 5, 6, 7]);
});

test('轮盘视图_投掷物页签放在第一格且中心跟随当前武器', () => {
  const 视图 = 构建轮盘视图({ 页签: '投掷物', 拥有表: { fists: true, grenade: true }, 武器数据: { grenade: { magazine: 1, reserve: 2 } }, 当前武器: 'grenade', 选中索引: 0 });
  assert.equal(视图.页签, '投掷物');
  assert.equal(视图.页签序, 1);
  assert.equal(视图.槽位[0].武器, 'grenade');
  assert.equal(视图.槽位[0].拥有, true);
  assert.equal(视图.槽位[0].选中, true);
  assert.ok(视图.中心名称.length > 0);
  assert.equal(视图.中心弹匣, '1 / 2');
  assert.equal(页签文案('武器'), 页签文案('武器'));
  assert.notEqual(页签文案('武器'), 页签文案('投掷物'));
});

test('轮盘视图_八个方位角度与几何表同源', () => {
  const 视图 = 构建轮盘视图({ 页签: '武器', 拥有表: { fists: true }, 当前武器: 'fists', 选中索引: 0 });
  for (const 槽 of 视图.槽位) {
    const 弧度 = 槽位角度(槽.索引) * Math.PI / 180 - Math.PI / 2;
    assert.ok(Math.abs(槽.方位.横 - Math.cos(弧度)) < 1e-9);
    assert.ok(Math.abs(槽.方位.纵 - Math.sin(弧度)) < 1e-9);
  }
  assert.equal(视图.槽位[6].武器, null);
  assert.equal(视图.槽位[6].名称, '');
});

test('协议_格挡闪避擒拿处决意图都可解析且旧报文兼容', () => {
  assert.deepEqual(解析客户端消息(JSON.stringify({ type: 'combat:guard', 按住: true })), { type: 'combat:guard', 按住: true });
  assert.deepEqual(解析客户端消息(JSON.stringify({ type: 'combat:dodge', 方向: '左' })), { type: 'combat:dodge', 方向: '左' });
  assert.deepEqual(解析客户端消息(JSON.stringify({ type: 'combat:grab' })), { type: 'combat:grab' });
  assert.deepEqual(解析客户端消息(JSON.stringify({ type: 'combat:grab', 目标: 'b' })), { type: 'combat:grab', 目标: 'b' });
  assert.deepEqual(解析客户端消息(JSON.stringify({ type: 'combat:execute' })), { type: 'combat:execute' });
  assert.deepEqual(解析客户端消息(JSON.stringify({ type: 'combat:escape' })), { type: 'combat:escape' });
  assert.deepEqual(解析客户端消息(JSON.stringify({ type: 'combat:release' })), { type: 'combat:release' });
  assert.deepEqual(解析客户端消息(JSON.stringify({ type: 'combat:melee', 招式: '轻击' })), { type: 'combat:melee', 招式: '轻击' });
  assert.deepEqual(解析客户端消息(JSON.stringify({ type: 'combat:melee', 招式: '重击', 目标: 'b' })), { type: 'combat:melee', 招式: '重击', 目标: 'b' });
  assert.equal(解析客户端消息(JSON.stringify({ type: 'combat:melee', 招式: '擒拿' })), null);
  assert.equal(解析客户端消息(JSON.stringify({ type: 'combat:dodge', 方向: '上天' })), null);
  assert.equal(解析客户端消息(JSON.stringify({ type: 'combat:guard' })), null);
});

test('近战输入_闪避方向按键与键位表', () => {
  assert.equal(近战按键表.格挡, 'KeyQ');
  assert.equal(近战按键表.闪避, 'KeyB');
  assert.equal(闪避方向自按键({ KeyW: true }), '前');
  assert.equal(闪避方向自按键({ KeyA: true }), '左');
  assert.equal(闪避方向自按键({ KeyD: true }), '右');
  assert.equal(闪避方向自按键({ KeyS: true }), '后');
  assert.equal(闪避方向自按键({}), '后');
  assert.equal(typeof 安装近战键鼠输入({ 派发: () => {} }).销毁, 'function');
});

test('近战HUD视图_按快照阶段给出标签与处决提示', () => {
  const 待机 = 近战状态视图({ 体力: 100, 近战: { 阶段: '待机', 倒地: false, 被擒: false, 可反击: false } });
  assert.equal(待机.显示, false);
  const 格挡 = 近战状态视图({ 体力: 50, 近战: { 阶段: '格挡' } });
  assert.equal(格挡.显示, true);
  assert.ok(格挡.标签.length > 0);
  assert.ok(Math.abs(格挡.体力比例 - 0.5) < 1e-9);
  const 倒地 = 近战状态视图({ 体力: 80, 近战: { 阶段: '倒地', 倒地: true } });
  assert.equal(倒地.可处决, false);
  assert.ok(倒地.提示.length > 0);
  const 可处决 = 近战状态视图({ 体力: 80, 近战: { 阶段: '待机' } }, true);
  assert.equal(可处决.可处决, true);
  assert.ok(可处决.提示.length > 0);
  const 反击 = 近战状态视图({ 体力: 80, 近战: { 阶段: '待机', 可反击: true } });
  assert.equal(反击.显示, true);
});

test('轮盘源码_只吃主题令牌不塞魔法色且走真实径向布局', () => {
  const 源码 = 读('client/ui/武器轮盘.ts');
  assert.ok(源码.includes('radial-gradient'), '必须是环形径向布局');
  assert.ok(源码.includes('border-radius:50%'));
  assert.ok(源码.includes("var(--外观-"));
  assert.equal(/#[0-9a-fA-F]{6}/.test(源码), false, '轮盘不得写死十六进制颜色');
  assert.ok(源码.includes('requestAnimationFrame'), '手柄必须逐帧轮询');
  assert.ok(源码.includes('leonida:time-scale'), '打开轮盘必须发出时间减速事件');
  assert.ok(源码.includes("根.id = 轮盘容器id"), '必须复用既有 weapon-wheel 容器以维持面板放行语义');
});

test('接线_世界客户端接轮盘与近战意图并派发打击钩子', () => {
  const 源码 = 读('client/gameplay/世界客户端.ts');
  assert.ok(源码.includes('new 武器轮盘('));
  assert.ok(源码.includes("this.发送('weapon:equip', { weaponId: 武器 })"));
  assert.ok(源码.includes("this.发送('combat:guard', { 按住: 事件.按住 })"));
  assert.ok(源码.includes("this.发送('combat:dodge', { 方向: 事件.方向 })"));
  assert.ok(源码.includes("this.发送('combat:grab', {})"));
  assert.ok(源码.includes("this.发送('combat:execute'"));
  assert.ok(源码.includes("this.发送('combat:escape')"));
  assert.ok(源码.includes('安装近战键鼠输入'));
  for (const 钩子 of ['leonida:melee-hit', 'leonida:melee-blocked', 'leonida:melee-perfect', 'leonida:melee-dodge', 'leonida:melee-grab', 'leonida:melee-execute', 'leonida:melee-downed', 'leonida:melee-counter', 'leonida:melee-anim']) {
    assert.ok(源码.includes(钩子), `缺少音频/打击感钩子 ${钩子}`);
  }
  assert.ok(源码.includes('this.近战HUD.更新(近战状态视图('));
});

test('接线_设置与引导继续放行轮盘Tab且Esc关闭时通知轮盘复位', () => {
  const 源码 = 读('client/ui/设置与引导.ts');
  assert.ok(源码.includes('应放行武器轮盘Tab'));
  assert.ok(源码.includes("window.dispatchEvent(new Event('leonida:weapon-wheel-closed'))"));
  assert.ok(源码.indexOf("编号 === 'weapon-wheel'") > 0);
});

test('轮盘源码_槽位带 data-weapon 与 data-owned 供验收断言', () => {
  const 源码 = 读('client/ui/武器轮盘.ts');
  assert.match(源码, /节点\.根\.dataset\.weapon = 槽\.武器 \?\? ''/);
  assert.match(源码, /节点\.根\.dataset\.owned = 槽\.拥有 \? '1' : '0'/);
});
