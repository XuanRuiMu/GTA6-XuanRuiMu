import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { 默认方案, 检测方案冲突, 动作元数据表, 可改键动作列表 } from '../../shared/domain/输入方案.js';
import { 提示视图, type 提示状态 } from '../../client/ui/情境交互提示.js';
import { 生成选项, 结算情景, 身份键表, 原因键 } from '../../shared/domain/情景交互领域.js';

const 项目根 = fileURLToPath(new URL('../../', import.meta.url));
const 读 = (路径: string): string => readFileSync(`${项目根}${路径}`, 'utf8');
const 提示源码 = 读('client/ui/情境交互提示.ts');
const 接线源码 = 读('client/world/js/情景交互.js');
const 主入口源码 = 读('client/world/js/主入口.js');
const 设置源码 = 读('client/ui/设置与引导.ts');

const 反查 = (键: string): string => `〈${键}〉`;

test('情景交互_输入方案新增四键且默认绑定无冲突可改键', () => {
  const 方案 = 默认方案();
  assert.deepEqual(方案['情境锁定'], ['Semicolon']);
  assert.deepEqual(方案['情境平静'], ['Comma']);
  assert.deepEqual(方案['情境敌对'], ['Period']);
  assert.deepEqual(方案['情境额外'], ['Slash']);
  assert.equal(检测方案冲突(方案).length, 0);
  for (const 动作 of ['情境锁定', '情境平静', '情境敌对', '情境额外']) {
    assert.ok(可改键动作列表.includes(动作), `${动作} 不在可改键列表`);
    assert.ok(动作元数据表.some(项 => 项.动作 === 动作 && typeof 项.名称键 === 'string' && 项.名称键.startsWith('设置.动作.')));
  }
});

test('情景交互_提示视图的文案全部来自取文案函数', () => {
  const 选项 = 生成选项({ id: 'ped:1', 类别: '路人', 名称键: '情境.名称.路人', 位置: { x: 0, z: 4 } }, { 持械: false, 已组队: false });
  const 状态: 提示状态 = {
    目标: { id: 'ped:1', 类别: '路人', 名称键: '情境.名称.路人', 位置: { x: 0, z: 4 } },
    距离米: 4.4,
    选项,
    键帽: { 平静: ',', 敌对: '.', 额外: '/' }
  };
  const 视图 = 提示视图(状态, 反查);
  assert.equal(视图.名称, '〈情境.名称.路人〉');
  assert.equal(视图.身份, `〈${身份键表.路人}〉`);
  assert.equal(视图.行.length, 3);
  assert.deepEqual(视图.行.map(行 => 行.键), [',', '.', '/']);
  for (const 行 of 视图.行) {
    assert.ok(行.名称.startsWith('〈'), `选项名没走取文案：${行.名称}`);
    assert.ok(行.原因 === '' || 行.原因.startsWith('〈'), `原因没走取文案：${行.原因}`);
  }
  const 禁用 = 提示视图({ ...状态, 目标: { id: 'police:0', 类别: '警察', 名称键: '情境.名称.警察', 位置: { x: 0, z: 4 } }, 选项: 生成选项({ id: 'police:0', 类别: '警察', 名称键: '情境.名称.警察', 位置: { x: 0, z: 4 } }, { 持械: true, 已组队: true }) }, 反查);
  assert.ok(禁用.行.every(行 => !行.可用 && 行.原因 === `〈${原因键.需服务端}〉`));
  assert.ok(提示源码.includes('取文案(状态.目标.名称键)') && 提示源码.includes('取文案(身份键表['));
});

test('情景交互_UI提示只做表现且距离带单位占位符', () => {
  const 视图 = 提示视图({ 目标: { id: 'ped:1', 类别: '动物', 名称键: '经济.动物.狗', 显示名: '流浪狗', 位置: { x: 0, z: 9 } }, 距离米: 9.2, 选项: 生成选项({ id: 'ped:1', 类别: '动物', 名称键: '经济.动物.狗', 位置: { x: 0, z: 9 } }, { 持械: false, 已组队: false }), 键帽: { 平静: ',', 敌对: '.', 额外: '/' } }, 键 => (键 === '情境.距离' ? '{距离} 米' : 键));
  assert.equal(视图.名称, '流浪狗');
  assert.equal(视图.距离, '9 米');
  assert.ok(!提示源码.includes('结算情景'), '提示层不许做结算');
  assert.ok(!提示源码.includes('开始抢劫'), '提示层不许发服务端动作');
});

test('情景交互_接线读动态键位并调用既有系统结算', () => {
  assert.ok(接线源码.includes("import { 动作键, 按键显示名 } from '../../input/绑定.js';"));
  assert.ok(接线源码.includes('动作键(\'情境锁定\')'));
  assert.ok(接线源码.includes('选取锁定目标(') && 接线源码.includes('生成选项(') && 接线源码.includes('结算情景('));
  assert.ok(接线源码.includes('世界.开始抢劫?.(动作.载荷.商店id)'));
  assert.ok(接线源码.includes('世界.动物互动?.(动作.载荷.动物id, 动作.载荷.互动)'));
  assert.ok(接线源码.includes("世界.发送动作?.('player:interact'"));
  assert.ok(接线源码.includes("世界.发送动作?.('room:leave')"));
  assert.ok(接线源码.includes('p.恐慌事件 = 编号'));
  assert.ok(接线源码.includes('if (目标们.length > 0) return 目标们;'), '有人际目标时不应被街面载具抢走锁定');
  assert.ok(接线源码.includes('p.恐慌结束 = 0'));
  assert.ok(接线源码.includes('addEventListener(\'keydown\', this.按键按下, true)'));
  assert.ok(!接线源码.includes('//'), '接线不许写注释');
});

test('情景交互_主入口实例化并在 pagehide 销毁且设置页有键位说明', () => {
  assert.ok(主入口源码.includes("import { 情景交互 } from './情景交互.js';"));
  assert.ok(主入口源码.includes('const 情景交互系统 = new 情景交互(controllerManager);'));
  assert.ok(主入口源码.includes('情景: 情景交互系统'));
  assert.ok(主入口源码.includes('情景交互系统.销毁();'));
  assert.ok(设置源码.includes("当前键显示 } from '../world/js/按键配置.js'"));
  assert.ok(设置源码.includes("取文本('情境.设置.键位')"));
  assert.ok(设置源码.includes("this.创建提示表(键位提示), this.创建情境键位说明()"));
  const 说明 = 设置源码.slice(设置源码.indexOf('private 创建情境键位说明'));
  for (const 键 of ['情境锁定', '情境平静', '情境敌对', '情境额外']) assert.ok(说明.includes(`键帽('${键}')`), `设置说明缺 ${键}`);
});

test('情景交互_结算结果覆盖六类实际效果', () => {
  const 路人 = { id: 'ped:1', 类别: '路人' as const, 名称键: '情境.名称.路人', 位置: { x: 0, z: 2 } };
  const 店 = { id: 'shop:BianLiDian', 类别: '店员' as const, 名称键: '商店.便利店', 位置: { x: 0, z: 2 }, 店面id: 'BianLiDian' };
  const 狗 = { id: 'animal:dog-1', 类别: '动物' as const, 名称键: '经济.动物.狗', 位置: { x: 1, z: 1 }, 可抚摸: true };
  const 同伴 = { id: 'player:p2', 类别: '同伴' as const, 名称键: '情境.名称.同伴', 位置: { x: 1, z: 0 } };
  const 结果表 = {
    威胁: 结算情景('威胁', 路人),
    抢劫: 结算情景('抢劫', 店),
    安抚: 结算情景('安抚', 路人),
    挑衅: 结算情景('挑衅', 路人, { 随机值: 0.1 }),
    抚摸: 结算情景('抚摸', 狗),
    同伴招募: 结算情景('同伴招募', 同伴),
    同伴遣散: 结算情景('同伴遣散', 同伴)
  };
  assert.equal(结果表.威胁.效果, '恐慌');
  assert.equal(结果表.抢劫.效果, '抢劫');
  assert.equal(结果表.安抚.效果, '平静');
  assert.equal(结果表.挑衅.效果, '回骂');
  assert.equal(结果表.抚摸.效果, '抚摸');
  assert.equal(结果表.同伴招募.效果, '招募');
  assert.equal(结果表.同伴遣散.效果, '遣散');
  assert.ok(Object.values(结果表).every(项 => 项.效果 !== '无效'));
});
