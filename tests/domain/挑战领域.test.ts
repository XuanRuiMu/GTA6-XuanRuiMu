import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  挑战注册表,
  金牌规则表,
  判定台球连胜三店,
  判定台球三库,
  判定台球开球八号,
  判定迷你新秀,
  判定迷你高手,
  判定迷你连续一杆进洞,
  判定钓鱼鹦鹉鱼,
  判定传统叶链红字,
  判定传统海尔山红字,
  判定竞速完赛,
  判定竞速金牌圈,
  判定靶场全中,
  判定无人机全环,
  判定电子游戏通关,
  判定挑战,
  挑战总数,
  金牌总数,
  金牌门槛,
  判定金牌,
  结算金牌,
  结算挑战,
  挑战完成数,
  金牌完成数,
  计算挑战完成度,
  序列化挑战,
  反序列化挑战,
  迁移旧存档,
  type 挑战判定输入,
  type 挑战状态,
  type 挑战定义,
  type 金牌规则
} from '../../shared/domain/挑战领域.js';
import { 玩法定义表 } from '../../shared/domain/玩法领域.js';

function 造输入(覆盖: Partial<挑战判定输入> = {}): 挑战判定输入 {
  return {
    玩法id: '台球',
    场地id: '',
    胜利: false,
    得分: 0,
    杆数: 0,
    杆差: null,
    用时毫秒: 0,
    每洞杆数: [],
    最佳圈毫秒: null,
    圈数: 0,
    白球碰库次数: 0,
    本杆落袋数: 0,
    开球: false,
    八号落袋: false,
    台球当日场地: [],
    台球当日中断: false,
    高尔夫当日球场: [],
    钓鱼图鉴: [],
    ...覆盖
  };
}
const 造输入迷你 = (覆盖: Partial<挑战判定输入> = {}) => 造输入({ 玩法id: '迷你高尔夫', ...覆盖 });
const 造输入钓鱼 = (覆盖: Partial<挑战判定输入> = {}) => 造输入({ 玩法id: '钓鱼', ...覆盖 });
const 造输入竞速 = (覆盖: Partial<挑战判定输入> = {}) => 造输入({ 玩法id: '竞速', ...覆盖 });

function 空状态(): 挑战状态 {
  return { 挑战完成: [], 金牌: [], 奖励已发: [] };
}

function 十八洞(杆 = 4): number[] {
  return Array.from({ length: 18 }, () => 杆);
}

test('挑战_注册表十四条且每条字段完整', () => {
  assert.equal(挑战注册表.length, 14);
  assert.equal(new Set(挑战注册表.map(项 => 项.id)).size, 14);
  for (const 项 of 挑战注册表) {
    assert.ok(项.名称.length > 0);
    assert.ok(项.名称en.length > 0);
    assert.ok(项.描述.length > 0);
    assert.ok(项.描述en.length > 0);
    assert.ok(项.判定条件.length > 0);
    assert.ok(项.数据来源.length > 0);
    assert.ok(项.奖励.现金 >= 0 && 项.奖励.专注 >= 0);
    assert.ok(项.进度分母 === null || 项.进度分母 > 0);
  }
});

test('挑战_一手来源七条与自撰七条', () => {
  const 一手 = 挑战注册表.filter(项 => 项.有一手来源);
  const 自撰 = 挑战注册表.filter(项 => !项.有一手来源);
  assert.equal(一手.length, 7);
  assert.equal(自撰.length, 7);
});

test('挑战_玩法 id 全部在玩法定义表内且覆盖十种玩法', () => {
  const 玩法ids = Object.keys(玩法定义表);
  for (const 项 of 挑战注册表) {
    assert.ok(玩法ids.includes(项.玩法id), `挑战 ${项.id} 的玩法 ${项.玩法id} 不在玩法定义表`);
  }
  const 覆盖 = new Set(挑战注册表.map(项 => 项.玩法id));
  assert.equal(覆盖.size, 8);
});

test('挑战_总数与金牌总数由注册表推导', () => {
  assert.equal(挑战总数(), 14);
  assert.equal(金牌总数(), 8);
  assert.equal(挑战总数([]), 0);
  const 自定义挑战: 挑战定义[] = [...挑战注册表, { ...挑战注册表[0], id: '自定义-挑战' }];
  assert.equal(挑战总数(自定义挑战), 15);
  const 自定义金牌: 金牌规则[] = [...金牌规则表, { 玩法id: '台球', 门槛: 1, 单位: '对手数', 比较: '大于等于', 来源: '测试' }];
  assert.equal(金牌总数(自定义金牌), 9);
  assert.equal(金牌总数(), 8);
});

test('挑战_金牌规则表八条且玩法不重复', () => {
  assert.equal(金牌规则表.length, 8);
  assert.equal(new Set(金牌规则表.map(项 => 项.玩法id)).size, 8);
  for (const 项 of 金牌规则表) {
    assert.ok(Number.isFinite(项.门槛));
    assert.ok(项.来源.length > 0);
    assert.ok(项.比较 === '大于等于' || 项.比较 === '小于等于');
  }
});

test('挑战_判定挑战固定返回十四条且分母与注册表一致', () => {
  const 判定 = 判定挑战(造输入());
  assert.equal(判定.length, 14);
  assert.deepEqual(判定.map(项 => 项.id), 挑战注册表.map(项 => 项.id));
  for (let 序号 = 0; 序号 < 判定.length; 序号 += 1) {
    assert.equal(判定[序号].分母, 挑战注册表[序号].进度分母);
    assert.deepEqual(判定[序号].奖励, 挑战注册表[序号].奖励);
    assert.equal(typeof 判定[序号].已达成, 'boolean');
    assert.ok(判定[序号].进度 >= 0);
  }
});

test('挑战_台球连胜三店同日三场地达成', () => {
  const 进度 = 判定台球连胜三店(造输入({ 台球当日场地: ['台球-酒吧', '台球-俱乐部', '台球-车库'] }));
  assert.equal(进度.已达成, true);
  assert.equal(进度.进度, 3);
  assert.equal(进度.分母, 3);
});

test('挑战_台球连胜三店两场地未达成且中断清零', () => {
  const 两场地 = 判定台球连胜三店(造输入({ 台球当日场地: ['台球-酒吧', '台球-俱乐部'] }));
  assert.equal(两场地.已达成, false);
  assert.equal(两场地.进度, 2);
  const 中断 = 判定台球连胜三店(造输入({ 台球当日场地: ['台球-酒吧', '台球-俱乐部', '台球-车库'], 台球当日中断: true }));
  assert.equal(中断.已达成, false);
  assert.equal(中断.进度, 0);
  const 重复场地 = 判定台球连胜三店(造输入({ 台球当日场地: ['台球-酒吧', '台球-酒吧', '台球-车库'] }));
  assert.equal(重复场地.已达成, false);
  assert.equal(重复场地.进度, 2);
});

test('挑战_台球三库进球需要碰库三次且有球落袋', () => {
  const 达成 = 判定台球三库(造输入({ 白球碰库次数: 3, 本杆落袋数: 1 }));
  assert.equal(达成.已达成, true);
  assert.equal(达成.进度, 3);
  const 少一库 = 判定台球三库(造输入({ 白球碰库次数: 2, 本杆落袋数: 1 }));
  assert.equal(少一库.已达成, false);
  assert.equal(少一库.进度, 2);
  const 未落袋 = 判定台球三库(造输入({ 白球碰库次数: 3, 本杆落袋数: 0 }));
  assert.equal(未落袋.已达成, false);
  assert.equal(未落袋.进度, 3);
  const 零库 = 判定台球三库(造输入({ 白球碰库次数: 0, 本杆落袋数: 2 }));
  assert.equal(零库.已达成, false);
  assert.equal(零库.进度, 0);
});

test('挑战_台球开球八号三项同时满足', () => {
  assert.equal(判定台球开球八号(造输入({ 开球: true, 八号落袋: true, 胜利: true })).已达成, true);
  assert.equal(判定台球开球八号(造输入({ 开球: false, 八号落袋: true, 胜利: true })).已达成, false);
  assert.equal(判定台球开球八号(造输入({ 开球: true, 八号落袋: false, 胜利: true })).已达成, false);
  assert.equal(判定台球开球八号(造输入({ 开球: true, 八号落袋: true, 胜利: false })).已达成, false);
});

test('挑战_迷你新秀三十分钟与负三杆边界', () => {
  const 基准 = {
    玩法id: '迷你高尔夫' as const,
    场地id: '迷你高尔夫-国王鳄',
    每洞杆数: 十八洞(4),
    用时毫秒: 30 * 60 * 1000,
    杆差: -3
  };
  assert.equal(判定迷你新秀(造输入(基准)).已达成, true);
  assert.equal(判定迷你新秀(造输入({ ...基准, 用时毫秒: 30 * 60 * 1000 + 1 })).已达成, false);
  assert.equal(判定迷你新秀(造输入({ ...基准, 杆差: -2 })).已达成, false);
  assert.equal(判定迷你新秀(造输入({ ...基准, 场地id: '迷你高尔夫-恐龙' })).已达成, false);
  assert.equal(判定迷你新秀(造输入({ ...基准, 每洞杆数: 十八洞(4).slice(1) })).已达成, false);
  assert.equal(判定迷你新秀(造输入({ ...基准, 玩法id: '传统高尔夫' })).已达成, false);
});

test('挑战_迷你高手同日两球场', () => {
  const 两场 = 判定迷你高手(造输入迷你({ 高尔夫当日球场: ['迷你高尔夫-国王鳄', '迷你高尔夫-边疆'] }));
  assert.equal(两场.已达成, true);
  assert.equal(两场.进度, 2);
  const 一场 = 判定迷你高手(造输入迷你({ 高尔夫当日球场: ['迷你高尔夫-国王鳄'] }));
  assert.equal(一场.已达成, false);
  assert.equal(一场.进度, 1);
  const 空 = 判定迷你高手(造输入迷你());
  assert.equal(空.已达成, false);
  assert.equal(空.进度, 0);
  const 重复 = 判定迷你高手(造输入迷你({ 高尔夫当日球场: ['迷你高尔夫-边疆', '迷你高尔夫-边疆'] }));
  assert.equal(重复.已达成, false);
  assert.equal(重复.进度, 1);
});

test('挑战_迷你连续一杆进洞', () => {
  const 连续 = 判定迷你连续一杆进洞(造输入迷你({ 每洞杆数: [1, 1, 4, 5] }));
  assert.equal(连续.已达成, true);
  assert.equal(连续.进度, 2);
  const 隔断 = 判定迷你连续一杆进洞(造输入迷你({ 每洞杆数: [1, 2, 1] }));
  assert.equal(隔断.已达成, false);
  assert.equal(隔断.进度, 1);
  const 前缀 = 判定迷你连续一杆进洞(造输入迷你({ 每洞杆数: [2, 1, 1] }));
  assert.equal(前缀.已达成, true);
  const 三连 = 判定迷你连续一杆进洞(造输入迷你({ 每洞杆数: [1, 1, 1] }));
  assert.equal(三连.已达成, true);
  assert.equal(三连.进度, 2);
  const 空 = 判定迷你连续一杆进洞(造输入迷你());
  assert.equal(空.已达成, false);
  assert.equal(空.进度, 0);
});

test('挑战_钓鱼鹦鹉鱼只看图鉴', () => {
  assert.equal(判定钓鱼鹦鹉鱼(造输入钓鱼({ 钓鱼图鉴: ['Stoplight Parrotfish'] })).已达成, true);
  assert.equal(判定钓鱼鹦鹉鱼(造输入钓鱼({ 钓鱼图鉴: ['未知鱼'] })).已达成, false);
  assert.equal(判定钓鱼鹦鹉鱼(造输入钓鱼()).已达成, false);
});

test('挑战_传统叶链红字三十三杆边界', () => {
  const 基准 = { 玩法id: '传统高尔夫' as const, 场地id: '传统高尔夫-叶链', 杆数: 33 };
  assert.equal(判定传统叶链红字(造输入(基准)).已达成, true);
  assert.equal(判定传统叶链红字(造输入({ ...基准, 杆数: 34 })).已达成, false);
  assert.equal(判定传统叶链红字(造输入({ ...基准, 杆数: 0 })).已达成, false);
  assert.equal(判定传统叶链红字(造输入({ ...基准, 场地id: '传统高尔夫-海尔山' })).已达成, false);
  assert.equal(判定传统叶链红字(造输入({ ...基准, 玩法id: '迷你高尔夫' })).已达成, false);
});

test('挑战_传统海尔山红字六十八杆边界', () => {
  const 基准 = { 玩法id: '传统高尔夫' as const, 场地id: '传统高尔夫-海尔山', 杆数: 68 };
  assert.equal(判定传统海尔山红字(造输入(基准)).已达成, true);
  assert.equal(判定传统海尔山红字(造输入({ ...基准, 杆数: 69 })).已达成, false);
  assert.equal(判定传统海尔山红字(造输入({ ...基准, 杆数: 67 })).已达成, true);
  assert.equal(判定传统海尔山红字(造输入({ ...基准, 场地id: '传统高尔夫-叶链' })).已达成, false);
});

test('挑战_竞速完赛三圈边界与进度夹取', () => {
  const 三圈 = 判定竞速完赛(造输入竞速({ 圈数: 3 }));
  assert.equal(三圈.已达成, true);
  assert.equal(三圈.进度, 3);
  const 两圈 = 判定竞速完赛(造输入竞速({ 圈数: 2 }));
  assert.equal(两圈.已达成, false);
  assert.equal(两圈.进度, 2);
  const 五圈 = 判定竞速完赛(造输入竞速({ 圈数: 5 }));
  assert.equal(五圈.已达成, true);
  assert.equal(五圈.进度, 3);
  const 零圈 = 判定竞速完赛(造输入竞速({ 圈数: 0 }));
  assert.equal(零圈.已达成, false);
  assert.equal(零圈.进度, 0);
});

test('挑战_竞速金牌圈五十五秒边界', () => {
  assert.equal(判定竞速金牌圈(造输入竞速({ 最佳圈毫秒: 55000 })).已达成, true);
  assert.equal(判定竞速金牌圈(造输入竞速({ 最佳圈毫秒: 54999 })).已达成, true);
  assert.equal(判定竞速金牌圈(造输入竞速({ 最佳圈毫秒: 55001 })).已达成, false);
  assert.equal(判定竞速金牌圈(造输入竞速({ 最佳圈毫秒: null })).已达成, false);
  assert.equal(判定竞速金牌圈(造输入竞速({ 最佳圈毫秒: 0 })).已达成, false);
});

test('挑战_得分类挑战的边界与夹取', () => {
  const 靶场 = [
    [120, true, 120],
    [119, false, 119],
    [150, true, 120],
    [0, false, 0]
  ] as const;
  for (const [得分, 已达成, 进度] of 靶场) {
    const 结果 = 判定靶场全中(造输入({ 玩法id: '射击靶', 得分 }));
    assert.equal(结果.已达成, 已达成);
    assert.equal(结果.进度, 进度);
  }
  assert.equal(判定无人机全环(造输入({ 玩法id: '无人机', 得分: 5 })).已达成, true);
  assert.equal(判定无人机全环(造输入({ 玩法id: '无人机', 得分: 4 })).已达成, false);
  assert.equal(判定无人机全环(造输入({ 玩法id: '无人机', 得分: 9 })).进度, 5);
  assert.equal(判定电子游戏通关(造输入({ 玩法id: '电子游戏', 得分: 385, 胜利: true })).已达成, true);
  assert.equal(判定电子游戏通关(造输入({ 玩法id: '电子游戏', 得分: 385, 胜利: false })).已达成, false);
  assert.equal(判定电子游戏通关(造输入({ 玩法id: '电子游戏', 得分: 900, 胜利: false })).进度, 0);
  assert.equal(判定电子游戏通关(造输入({ 玩法id: '电子游戏', 得分: 385, 胜利: true })).进度, 4);
});

test('挑战_未达成不发奖励也不写入状态', () => {
  const 状态 = 空状态();
  const 结算 = 结算挑战(造输入({ 白球碰库次数: 2, 本杆落袋数: 1 }), 状态);
  assert.deepEqual(结算.新完成, []);
  assert.deepEqual(结算.奖励, { 现金: 0, 专注: 0 });
  assert.equal(结算.已发奖励, false);
  assert.deepEqual(状态, 空状态());
});

test('挑战_达成发放一次奖励并写入完成状态', () => {
  const 状态 = 空状态();
  const 结算 = 结算挑战(造输入({ 白球碰库次数: 3, 本杆落袋数: 1 }), 状态);
  assert.equal(结算.新完成.length, 1);
  assert.equal(结算.新完成[0].id, '台球-三库');
  assert.equal(结算.奖励.专注, 1);
  assert.equal(结算.奖励.现金, 0);
  assert.equal(结算.已发奖励, true);
  assert.deepEqual(状态.挑战完成, ['台球-三库']);
  assert.deepEqual(状态.奖励已发, ['台球-三库']);
});

test('挑战_重复达成不重复发奖', () => {
  const 状态 = 空状态();
  const 输入 = 造输入({ 白球碰库次数: 3, 本杆落袋数: 1 });
  const 第一次 = 结算挑战(输入, 状态);
  assert.equal(第一次.已发奖励, true);
  const 第二次 = 结算挑战(输入, 状态);
  assert.equal(第二次.已发奖励, false);
  assert.deepEqual(第二次.奖励, { 现金: 0, 专注: 0 });
  assert.deepEqual(第二次.新完成, []);
  assert.equal(状态.挑战完成.filter(id => id === '台球-三库').length, 1);
  assert.equal(状态.奖励已发.filter(id => id === '台球-三库').length, 1);
});

test('挑战_一次结算可同时完成多条台球挑战', () => {
  const 状态 = 空状态();
  const 输入 = 造输入({
    开球: true,
    八号落袋: true,
    胜利: true,
    白球碰库次数: 3,
    本杆落袋数: 1,
    台球当日场地: ['台球-酒吧', '台球-俱乐部', '台球-车库']
  });
  const 结算 = 结算挑战(输入, 状态);
  assert.equal(结算.新完成.length, 3);
  assert.deepEqual(结算.新完成.map(项 => 项.id).sort(), ['台球-三库', '台球-开球8号', '台球-连胜三店'].sort());
  assert.equal(结算.奖励.专注, 3);
  assert.equal(挑战完成数(状态), 3);
  const 第二次 = 结算挑战(输入, 状态);
  assert.equal(第二次.已发奖励, false);
  assert.equal(挑战完成数(状态), 3);
});

test('挑战_混合输入只发已达成项的奖励', () => {
  const 状态 = 空状态();
  const 输入 = 造输入({ 开球: true, 八号落袋: true, 胜利: true, 台球当日场地: ['台球-酒吧'] });
  const 结算 = 结算挑战(输入, 状态);
  assert.equal(结算.新完成.length, 1);
  assert.equal(结算.新完成[0].id, '台球-开球8号');
  assert.equal(结算.奖励.专注, 1);
});

test('挑战_旧存档迁移保留旧进度并给出提示数据', () => {
  const 旧 = {
    玩法场次: { 台球: 1, 迷你高尔夫: 2, 竞速: 1 },
    玩法金牌: { 台球: 2 }
  };
  const 副本 = structuredClone(旧);
  const 结果 = 迁移旧存档(旧);
  assert.deepEqual(旧, 副本);
  assert.equal(结果.旧挑战完成数, 3);
  assert.equal(结果.旧挑战总数, 8);
  assert.equal(结果.旧金牌次数, 2);
  assert.equal(结果.旧金牌完成数, 1);
  assert.deepEqual(结果.挑战完成, []);
  assert.deepEqual(结果.金牌, ['台球']);
  assert.equal(结果.提示.文案key, '挑战.迁移提示');
  assert.equal(结果.提示.新挑战总数, 14);
  assert.equal(结果.提示.旧金牌总数, 2);
  assert.equal(结果.提示.新金牌总数, 8);
  assert.equal(结果.提示.新金牌完成数, 1);
});

test('挑战_旧存档迁移同一玩法多次金牌只算一枚', () => {
  const 结果 = 迁移旧存档({ 玩法场次: { 台球: 1, 竞速: 1 }, 玩法金牌: { 台球: 2, 竞速: 1 } });
  assert.equal(结果.旧金牌次数, 3);
  assert.equal(结果.旧金牌完成数, 2);
  assert.equal(结果.金牌.length, 2);
  assert.deepEqual(结果.金牌.sort(), ['台球', '竞速'].sort());
  assert.equal(结果.提示.新金牌完成数, 2);
});

test('挑战_旧存档迁移保留新字段并过滤未知挑战', () => {
  const 结果 = 迁移旧存档({ 挑战完成: ['台球-三库', '未知挑战', '台球-三库'] });
  assert.deepEqual(结果.挑战完成, ['台球-三库']);
  assert.equal(结果.旧挑战完成数, 0);
  assert.equal(结果.旧金牌次数, 0);
});

test('挑战_旧存档迁移空对象给出零进度', () => {
  const 结果 = 迁移旧存档({});
  assert.equal(结果.旧挑战完成数, 0);
  assert.equal(结果.旧金牌次数, 0);
  assert.equal(结果.旧金牌完成数, 0);
  assert.deepEqual(结果.挑战完成, []);
  assert.deepEqual(结果.金牌, []);
  assert.equal(结果.提示.新挑战总数, 14);
  assert.equal(结果.提示.新金牌总数, 8);
});

test('挑战_序列化与反序列化往返一致', () => {
  const 状态: 挑战状态 = {
    挑战完成: ['台球-三库', '迷你-新秀', '竞速-完赛'],
    金牌: ['台球', '竞速'],
    奖励已发: ['台球-三库', '迷你-新秀', '竞速-完赛']
  };
  const 存档 = 序列化挑战(状态);
  assert.equal(存档.版本, 1);
  const 还原 = 反序列化挑战(存档);
  assert.deepEqual(还原, 状态);
});

test('挑战_反序列化过滤未知 id 重复项与非法类型', () => {
  const 存档 = {
    版本: 1,
    挑战完成: ['台球-三库', '台球-三库', '未知挑战', 42, null],
    金牌: ['台球', '台球', '赛马'],
    奖励已发: ['台球-三库', '未知挑战']
  } as unknown as Parameters<typeof 反序列化挑战>[0];
  const 状态 = 反序列化挑战(存档);
  assert.deepEqual(状态.挑战完成, ['台球-三库']);
  assert.deepEqual(状态.金牌, ['台球']);
  assert.deepEqual(状态.奖励已发, ['台球-三库']);
});

test('挑战_空存档与旧版本反序列化为空', () => {
  const 空 = 空状态();
  assert.deepEqual(反序列化挑战(undefined), 空);
  assert.deepEqual(反序列化挑战(null), 空);
  assert.deepEqual(反序列化挑战({ 版本: 2, 挑战完成: ['台球-三库'], 金牌: ['台球'], 奖励已发: [] }), 空);
  assert.deepEqual(反序列化挑战({ 挑战完成: ['台球-三库'] } as unknown as Parameters<typeof 反序列化挑战>[0]), 空);
});

test('挑战_完成度统计与比例', () => {
  const 状态: 挑战状态 = {
    挑战完成: ['台球-三库', '迷你-新秀', '竞速-完赛'],
    金牌: ['台球', '竞速'],
    奖励已发: []
  };
  const 完成度 = 计算挑战完成度(状态);
  assert.equal(完成度.挑战完成, 3);
  assert.equal(完成度.挑战总数, 14);
  assert.equal(完成度.金牌完成, 2);
  assert.equal(完成度.金牌总数, 8);
  assert.equal(完成度.挑战比例, 3 / 14);
  assert.equal(完成度.金牌比例, 2 / 8);
  const 空 = 计算挑战完成度(空状态());
  assert.deepEqual(空, { 挑战完成: 0, 挑战总数: 14, 金牌完成: 0, 金牌总数: 8, 挑战比例: 0, 金牌比例: 0 });
});

test('挑战_完成数忽略未知 id 与重复项', () => {
  const 状态: 挑战状态 = {
    挑战完成: ['台球-三库', '台球-三库', '未知挑战'],
    金牌: ['台球', '台球', '赛马'],
    奖励已发: []
  };
  assert.equal(挑战完成数(状态), 1);
  assert.equal(金牌完成数(状态), 1);
});

test('挑战_金牌结算同一玩法只加一次', () => {
  const 状态 = 空状态();
  const 第一次 = 结算金牌(状态, '台球', 7);
  assert.equal(第一次.新金牌, true);
  assert.equal(第一次.金牌完成, 1);
  const 第二次 = 结算金牌(状态, '台球', 7);
  assert.equal(第二次.新金牌, false);
  assert.equal(第二次.金牌完成, 1);
  const 未达标 = 结算金牌(状态, '台球', 6);
  assert.equal(未达标.新金牌, false);
  const 竞速 = 结算金牌(状态, '竞速', 55000);
  assert.equal(竞速.新金牌, true);
  assert.equal(竞速.金牌完成, 2);
  assert.deepEqual(状态.金牌, ['台球', '竞速']);
});

test('挑战_金牌判定按方向与边界比较', () => {
  assert.equal(判定金牌('台球', 7), true);
  assert.equal(判定金牌('台球', 6), false);
  assert.equal(判定金牌('迷你高尔夫', -3), true);
  assert.equal(判定金牌('迷你高尔夫', -2), false);
  assert.equal(判定金牌('传统高尔夫', 0), true);
  assert.equal(判定金牌('传统高尔夫', 1), false);
  assert.equal(判定金牌('竞速', 55000), true);
  assert.equal(判定金牌('竞速', 55001), false);
  assert.equal(判定金牌('钓鱼', 2), true);
  assert.equal(判定金牌('钓鱼', 1), false);
  assert.equal(判定金牌('射击靶', 120), true);
  assert.equal(判定金牌('射击靶', 119), false);
  assert.equal(判定金牌('无人机', 5), true);
  assert.equal(判定金牌('无人机', 4), false);
  assert.equal(判定金牌('电子游戏', 300), true);
  assert.equal(判定金牌('电子游戏', 299), false);
  assert.equal(判定金牌('台球', Number.NaN), false);
});

test('挑战_金牌门槛返回规则且未知玩法为空', () => {
  const 台球 = 金牌门槛('台球');
  assert.ok(台球);
  assert.equal(台球.门槛, 7);
  assert.equal(台球.单位, '对手数');
  assert.equal(金牌门槛('台球', []), null);
});
