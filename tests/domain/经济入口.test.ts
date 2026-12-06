import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  买价文本, 物品名称, 弹药武器, 购买判定, 卖出判定,
  筹码买入上限, 筹码兑换上限, 筹码买入判定, 筹码兑换判定, 赌桌判定, 在赌场门口, 最大筹码
} from '../../client/ui/经济界面.js';
import { 最近可交易商店, 最近可互动动物, 动物互动动作, 入口提示文本, 商店交互余量, 动物交互半径, 赌场距离, 动物距离 } from '../../client/gameplay/经济交互.js';
import { 商店表 } from '../../shared/domain/商店实体.js';
import { 商店目录, 收购目录 } from '../../shared/domain/经济领域.js';
import { 随机事件定义表 } from '../../shared/domain/随机事件.js';
import { 赌场锚点, 赌桌限额 } from '../../shared/domain/赌场领域.js';
import { 取物品定义 } from '../../shared/domain/物品定义.js';

const 便利店 = 商店表['BianLiDian'];
const 当铺距离 = (位置: { x: number; z: number }) => Math.hypot(位置.x - 商店表['DangPu'].x, 位置.z - 商店表['DangPu'].z);
const 当铺 = Object.values(商店表).find(商店 => 商店.type === '当铺')!;

test('经济_价格文本按千分位显示', () => {
  assert.equal(买价文本(1800), '$1,800');
  assert.equal(买价文本(0), '$0');
  assert.equal(买价文本('坏值'), '$0');
});

test('经济_物品名称走文案表_未知编号原样回显', () => {
  assert.notEqual(物品名称('pistol'), 'pistol');
  assert.equal(物品名称('不存在的商品'), '不存在的商品');
});

test('经济_弹药编号拆出对应武器', () => {
  assert.equal(弹药武器('pistolAmmo'), 'pistol');
  assert.equal(弹药武器('pistol'), null);
});

test('经济_购买判定_现金足够可买', () => {
  assert.equal(购买判定(500, 'pistol', []).可做, true);
});

test('经济_购买判定_现金不足给出原因键', () => {
  const 判定 = 购买判定(100, 'pistol', []);
  assert.equal(判定.可做, false);
  assert.equal(判定.原因键, '经济.原因.现金不足');
});

test('经济_购买判定_已持有武器拒绝', () => {
  const 判定 = 购买判定(5000, 'pistol', ['pistol']);
  assert.equal(判定.可做, false);
  assert.equal(判定.原因键, '经济.原因.已持有');
});

test('经济_购买判定_弹药必须先有枪', () => {
  const 判定 = 购买判定(5000, 'pistolAmmo', []);
  assert.equal(判定.可做, false);
  assert.equal(判定.原因键, '经济.原因.需先持枪');
  assert.equal(购买判定(5000, 'pistolAmmo', ['pistol']).可做, true);
});

test('经济_购买判定_目录外商品判为无此商品', () => {
  assert.equal(购买判定(5000, 'rpg', []).原因键, '经济.原因.无此商品');
});

test('经济_卖出判定_未持有与已持有', () => {
  assert.equal(卖出判定(0, 'pistol', []).原因键, '经济.原因.未持有');
  assert.equal(卖出判定(0, 'pistol', ['pistol']).可做, true);
});

test('经济_筹码上限取现金与筹码总量的较小值', () => {
  assert.equal(筹码买入上限(1000, 0), 1000);
  assert.equal(筹码买入上限(1000, 400), 1000);
  assert.equal(筹码买入上限(2000000, 最大筹码 - 700), 700);
  assert.equal(筹码买入上限(0, 400), 0);
  assert.equal(筹码兑换上限(320), 320);
});

test('经济_筹码买入判定拦非法金额与超限金额', () => {
  assert.equal(筹码买入判定(0, 1000, 0).原因键, '经济.原因.金额无效');
  assert.equal(筹码买入判定(1200, 1000, 0).原因键, '经济.原因.金额超限');
  assert.equal(筹码买入判定(500, 1000, 0).可做, true);
});

test('经济_筹码兑换判定不能超过持有筹码', () => {
  assert.equal(筹码兑换判定(500, 300).原因键, '经济.原因.金额超限');
  assert.equal(筹码兑换判定(300, 300).可做, true);
});

test('经济_赌桌判定覆盖最低最高与筹码不足', () => {
  const 下限 = 赌桌限额.blackjack.minimum;
  const 上限 = 赌桌限额.blackjack.maximum;
  assert.equal(赌桌判定('blackjack', 下限 - 1, 99999).原因键, '经济.原因.低于最低下注');
  assert.equal(赌桌判定('blackjack', 上限 + 1, 999999).原因键, '经济.原因.高于最高下注');
  assert.equal(赌桌判定('blackjack', 下限, 下限 - 1).原因键, '经济.原因.筹码不足');
  assert.equal(赌桌判定('blackjack', 下限, 上限).可做, true);
});

test('经济_幸运转盘服务端不支持_判定为未开放', () => {
  assert.equal(赌桌判定('wheel', 100, 1000).可做, false);
  assert.equal(赌桌判定('wheel', 100, 1000).原因键, '经济.原因.未开放');
});

test('经济_赌场门口按共享锚点与半径判定', () => {
  assert.equal(在赌场门口({ x: 赌场锚点.x, z: 赌场锚点.z }), true);
  assert.equal(在赌场门口({ x: 赌场锚点.x + 赌场锚点.半径 - 1, z: 赌场锚点.z }), true);
  assert.equal(在赌场门口({ x: 赌场锚点.x + 赌场锚点.半径 + 5, z: 赌场锚点.z }), false);
  assert.equal(在赌场门口(null), false);
  assert.equal(在赌场门口({ x: Number.NaN, z: 0 }), false);
});

test('经济_商店入口按半径加余量找最近店', () => {
  const 门口 = 最近可交易商店({ x: 便利店.x, z: 便利店.z });
  assert.equal(门口?.商店.id, 'BianLiDian');
  assert.equal(门口?.距离, 0);
  const 边缘 = 最近可交易商店({ x: 便利店.x + 便利店.radius + 商店交互余量 - 1, z: 便利店.z });
  assert.equal(边缘?.商店.id, 'BianLiDian');
  assert.equal(最近可交易商店({ x: 便利店.x + 便利店.radius + 商店交互余量 + 40, z: 便利店.z + 400 }), null);
  assert.equal(最近可交易商店(null), null);
});

test('经济_动物入口只在半径内命中', () => {
  const 猫 = { id: 'cat-1', x: 4, z: 4, 可抚摸: false, 名称键: '经济.动物.猫' };
  assert.equal(最近可互动动物({ x: 4, z: 5 }, [猫])?.id, 'cat-1');
  assert.equal(最近可互动动物({ x: 4 + 动物交互半径 + 1, z: 4 }, [猫]), null);
  assert.equal(最近可互动动物({ x: 4, z: 4 }, []), null);
});

test('经济_赌场与动物距离用于入口优先级', () => {
  assert.equal(赌场距离({ x: 赌场锚点.x, z: 赌场锚点.z }), 0);
  assert.equal(赌场距离(null), Number.POSITIVE_INFINITY);
  assert.equal(动物距离({ x: 4, z: 4 }, { id: 'cat-1', x: 4, z: 4, 可抚摸: false, 名称键: '' }), 0);
  assert.equal(动物距离({ x: 4, z: 4 }, null), Number.POSITIVE_INFINITY);
});

test('经济_市中心赌场距离大于当铺距离_门口优先商店', () => {
  const 当铺 = 商店表['DangPu'];
  const 市中心 = { x: 赌场锚点.x, z: 赌场锚点.z };
  assert.ok(在赌场门口(市中心));
  assert.ok(当铺距离(市中心) > 赌场距离(市中心));
  const 铺前 = { x: 当铺.x, z: 当铺.z };
  assert.ok(当铺距离(铺前) < 赌场距离(铺前));
});

test('经济_动物互动按可抚摸状态选择抚摸或表扬', () => {
  assert.equal(动物互动动作({ id: 'a', x: 0, z: 0, 可抚摸: true, 名称键: '' }), 'pet');
  assert.equal(动物互动动作({ id: 'a', x: 0, z: 0, 可抚摸: false, 名称键: '' }), 'praise');
});

test('经济_入口提示文案替换店名与动作', () => {
  const 文本 = 入口提示文本({ 类型: '商店', 商店: 便利店 }, '便利店');
  assert.ok(文本.includes('便利店'));
  assert.ok(文本.includes('Y'));
  assert.ok(入口提示文本({ 类型: '赌场' }).includes('Y'));
  const 动物 = 入口提示文本({ 类型: '动物', 动物: { id: 'cat-1', x: 0, z: 0, 可抚摸: false, 名称键: '' } });
  assert.ok(!动物.includes('{动作}'));
  assert.equal(入口提示文本(null), '');
});

test('经济_买入卖出目录与收购目录对得上_没有买不到的死商品', () => {
  const 赃物 = new Set(随机事件定义表.flatMap(定义 => 定义.赃物 ? [定义.赃物.物品id] : []));
  for (const id of Object.keys(收购目录)) {
    assert.ok(Object.hasOwn(商店目录, id) || 赃物.has(id) || 取物品定义(id)?.类别 === '鱼', `收购目录多出 ${id}：既买不到也不是随机事件赃物或鱼`);
  }
  for (const id of 赃物) assert.ok(Object.hasOwn(收购目录, id), `赃物 ${id} 必须能销赃`);
  assert.ok(当铺, '商店表里必须有当铺才能卖出');
});
