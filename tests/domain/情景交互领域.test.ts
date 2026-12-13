import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import {
  选取锁定目标,
  生成选项,
  结算情景,
  目标权重,
  默认锁定参数,
  选项名称键,
  身份键表,
  原因键,
  type 情景目标
} from '../../shared/domain/情景交互领域.js';

const 项目根 = fileURLToPath(new URL('../../', import.meta.url));
const 文案表 = new Map(
  readFileSync(`${项目根}临时文件/XHGC-GTA6还原/新增文案/I-21.md`, 'utf8')
    .split('\n')
    .map(行 => 行.trim())
    .filter(行 => 行.includes('|'))
    .map(行 => [行.split('|')[0].trim(), 行.split('|')[1].trim()])
);

const 路人 = (x: number, z: number, 恐慌 = false): 情景目标 => ({ id: `ped:${x}:${z}`, 类别: '路人', 名称键: '情境.名称.路人', 位置: { x, z }, 恐慌中: 恐慌 });
const 店员 = (店面id = 'BianLiDian'): 情景目标 => ({ id: `shop:${店面id}`, 类别: '店员', 名称键: '商店.便利店', 位置: { x: 0, z: 2 }, 店面id });
const 动物 = (可抚摸 = true): 情景目标 => ({ id: 'animal:dog-1', 服务id: 'dog-1', 类别: '动物', 名称键: '经济.动物.狗', 位置: { x: 1, z: 1 }, 可抚摸 });
const 玩家目标 = (): 情景目标 => ({ id: 'player:p2', 服务id: 'p2', 类别: '同伴', 名称键: '情境.名称.同伴', 位置: { x: 1, z: 0 } });
const 载具 = (): 情景目标 => ({ id: 'vehicle:car-1', 类别: '载具', 名称键: '情境.名称.载具', 位置: { x: 0, z: 4 } });
const 警察 = (): 情景目标 => ({ id: 'police:0', 类别: '警察', 名称键: '情境.名称.警察', 位置: { x: 0, z: 3 } });

test('情景交互_锁定距离越界与身后目标被排除', () => {
  const 自己 = { x: 0, z: 0, 朝向: 0 };
  const 近 = 路人(0, 5);
  const 远 = 路人(0, 40);
  const 身后 = 路人(0, -5);
  assert.equal(目标权重(远, 自己), Number.NEGATIVE_INFINITY);
  assert.equal(目标权重(身后, 自己), Number.NEGATIVE_INFINITY);
  assert.ok(目标权重(近, 自己) > 0);
  assert.equal(选取锁定目标([远, 身后], 自己), null);
});

test('情景交互_锁定同一朝向选最近的且朝向内有加分', () => {
  const 自己 = { x: 0, z: 0, 朝向: 0 };
  const 正前 = 路人(0, 6);
  const 斜前 = 路人(4, 6);
  const 选中 = 选取锁定目标([斜前, 正前], 自己);
  assert.ok(选中);
  assert.equal(选中?.id, 正前.id);
  assert.ok(目标权重(正前, 自己) > 目标权重(斜前, 自己));
  const 无朝向 = 选取锁定目标([斜前, 正前], { x: 0, z: 0 });
  assert.equal(无朝向?.id, 正前.id);
});

test('情景交互_贴脸目标不受朝向限制而远处身后目标仍被排除', () => {
  const 自己 = { x: 0, z: 0, 朝向: 0 };
  const 贴脸 = 路人(0.4, 0);
  const 身后远 = 路人(0, -6);
  assert.ok(Number.isFinite(目标权重(贴脸, 自己)));
  assert.equal(目标权重(身后远, 自己), Number.NEGATIVE_INFINITY);
  assert.equal(选取锁定目标([贴脸, 身后远], 自己)?.id, 贴脸.id);
  assert.equal(选取锁定目标([身后远], 自己), null);
});

test('情景交互_类别优先级与恐慌加权进入权重', () => {
  const 自己 = { x: 0, z: 0, 朝向: 0 };
  const 同等路人 = 路人(0, 5);
  const 同等店员 = 店员();
  assert.ok(目标权重(同等店员, 自己) > 目标权重(同等路人, 自己));
  const 平静路人 = 路人(1, 5, false);
  const 恐慌路人 = 路人(1, 5, true);
  assert.ok(目标权重(恐慌路人, 自己) > 目标权重(平静路人, 自己));
  assert.equal(默认锁定参数.类别优先.同伴 > 默认锁定参数.类别优先.警察, true);
});

test('情景交互_选项恒为平静敌对额外三键且按目标类别给出动作', () => {
  for (const 目标 of [路人(0, 4), 店员(), 动物(), 玩家目标(), 载具(), 警察(), null]) {
    const 选项表 = 生成选项(目标, { 持械: true, 已组队: true });
    assert.deepEqual(选项表.map(项 => 项.槽), ['平静', '敌对', '额外']);
    assert.ok(选项表.every(项 => 项.原因键 === null || typeof 项.原因键 === 'string'));
  }
  const 路选项 = 生成选项(路人(0, 4), { 持械: false, 已组队: false });
  assert.deepEqual(路选项.map(项 => 项.动作), ['安抚', '威胁', '挑衅']);
  assert.ok(路选项.every(项 => 项.可用));
  const 店员无枪 = 生成选项(店员(), { 持械: false, 已组队: false });
  const 店员有枪 = 生成选项(店员(), { 持械: true, 已组队: false });
  assert.equal(店员无枪[2].可用, false);
  assert.equal(店员无枪[2].原因键, 原因键.需要武器);
  assert.equal(店员有枪[2].可用, true);
  assert.equal(店员有枪[2].动作, '抢劫');
  const 动物选项 = 生成选项(动物(), { 持械: false, 已组队: false });
  assert.equal(动物选项[0].动作, '抚摸');
  assert.equal(动物选项[0].可用, true);
  const 同伴未组队 = 生成选项(玩家目标(), { 持械: false, 已组队: false });
  const 同伴已组队 = 生成选项(玩家目标(), { 持械: false, 已组队: true });
  assert.equal(同伴未组队[0].可用, true);
  assert.equal(同伴未组队[0].动作, '同伴招募');
  assert.equal(同伴未组队[2].可用, false);
  assert.equal(同伴已组队[2].可用, true);
  assert.equal(同伴已组队[2].动作, '同伴遣散');
  assert.ok(生成选项(警察(), { 持械: true, 已组队: true }).every(项 => !项.可用));
});

test('情景交互_六类交互各自结算出实际效果', () => {
  const 威胁 = 结算情景('威胁', 路人(0, 3));
  assert.equal(威胁.效果, '恐慌');
  assert.ok(威胁.半径 >= 6);
  assert.ok(威胁.持续秒 >= 5);
  assert.equal(威胁.服务端动作, null);

  const 载具威胁 = 结算情景('威胁', 载具());
  assert.equal(载具威胁.效果, '恐慌');
  assert.ok(载具威胁.半径 > 0);

  const 安抚 = 结算情景('安抚', 路人(0, 3, true));
  assert.equal(安抚.效果, '平静');
  assert.ok(安抚.半径 > 0);

  const 回骂 = 结算情景('挑衅', 路人(0, 3), { 随机值: 0.1 });
  assert.equal(回骂.效果, '回骂');
  assert.ok(回骂.持续秒 > 0);
  const 恼跑 = 结算情景('挑衅', 路人(0, 3), { 随机值: 0.9 });
  assert.equal(恼跑.效果, '恐慌');
  assert.ok(恼跑.持续秒 > 回骂.持续秒);

  const 抢劫 = 结算情景('抢劫', 店员('DangPu'));
  assert.equal(抢劫.效果, '抢劫');
  assert.deepEqual(抢劫.服务端动作, { 类型: 'rob:start', 载荷: { 商店id: 'DangPu' } });
  assert.equal(结算情景('抢劫', 路人(0, 3)).效果, '无效');

  const 抚摸 = 结算情景('抚摸', 动物(true));
  assert.equal(抚摸.效果, '抚摸');
  assert.deepEqual(抚摸.服务端动作, { 类型: 'animal:interact', 载荷: { 动物id: 'dog-1', 互动: 'pet' } });
  assert.equal(结算情景('抚摸', 动物(false)).服务端动作?.载荷.互动, 'praise');
  assert.equal(结算情景('抚摸', 路人(0, 3)).效果, '无效');

  const 招募 = 结算情景('同伴招募', 玩家目标());
  assert.equal(招募.效果, '招募');
  assert.deepEqual(招募.服务端动作, { 类型: 'player:interact', 载荷: { 目标: 'p2', 动作: 'team:invite' } });
  const 遣散 = 结算情景('同伴遣散', 玩家目标());
  assert.equal(遣散.效果, '遣散');
  assert.equal(遣散.服务端动作?.类型, 'room:leave');
});

test('情景交互_空目标结算为无效且不产生服务端动作', () => {
  for (const 动作 of ['威胁', '安抚', '挑衅', '抢劫', '抚摸', '同伴招募', '同伴遣散'] as const) {
    const 结算 = 结算情景(动作, null);
    assert.equal(结算.效果, '无效');
    assert.equal(结算.服务端动作, null);
  }
  assert.equal(结算情景('安抚', 动物()).效果, '无效');
  assert.equal(结算情景('威胁', 警察()).效果, '无效');
});

test('情景交互_所有文案键都在新增文案清单里', () => {
  const 键们 = new Set<string>([
    ...Object.values(选项名称键),
    ...Object.values(身份键表),
    ...Object.values(原因键)
  ]);
  const 目标们 = [路人(0, 3), 店员(), 动物(), 玩家目标(), 载具(), 警察(), null];
  for (const 动作 of ['威胁', '安抚', '挑衅', '抢劫', '抚摸', '同伴招募', '同伴遣散'] as const) {
    for (const 目标 of 目标们) {
      键们.add(结算情景(动作, 目标, { 随机值: 0.1 }).提示键);
      键们.add(结算情景(动作, 目标, { 随机值: 0.9 }).提示键);
    }
  }
  for (const 目标 of 目标们) for (const 选项 of 生成选项(目标, { 持械: true, 已组队: true })) {
    键们.add(选项.名称键);
    if (选项.原因键) 键们.add(选项.原因键);
  }
  键们.add('情境.距离');
  键们.add('情境.提示.锁定无目标');
  键们.add('情境.设置.键位');
  for (const 键 of 键们) assert.ok(文案表.has(键), `新增文案缺 ${键}`);
});
