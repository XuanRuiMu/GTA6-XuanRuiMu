import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  球桌投影, 台面转屏幕, 屏幕转台面, 球外观, 厨房区内, 台面内, 需要放置白球, 瞄准向量, 反射终点, 台球图元, 击球提示键, 目标球文本, 花色文本, 开球线, 球桌长, 球桌宽
} from '../../client/ui/台球界面.js';
import {
  球洞投影, 球洞转屏幕, 地形颜色, 杆种序号, 切换杆种, 推荐力度, 推荐杆种, 杆差文本键, 风文本, 球洞图元, 球位文本键, 杆种顺序
} from '../../client/ui/高尔夫界面.js';
import { 取赛道, 全部赛道, 赛道投影, 检查点状态, 倒计时文本, 圈速文本, 成绩档文本键, 进度文本, 竞速图元 } from '../../client/ui/竞速界面.js';
import { 汇总, 构建挑战清单, 构建金牌清单, 构建篮筐行, 挑战比例, 奖励文本, 达标文本, 门槛文本 } from '../../client/ui/挑战面板.js';
import { 建球场, 建高尔夫局面, 高尔夫快照, 加入高尔夫 } from '../../shared/domain/高尔夫领域.js';
import { 挑战注册表, 金牌规则表, type 挑战定义, type 金牌规则 } from '../../shared/domain/挑战领域.js';
import { 计算篮筐进度 } from '../../shared/domain/篮筐点位.js';
import { 取文本 } from '../../client/locales/index.js';
import { 结果文案, 玩法界面类型 } from '../../client/world/js/玩法交互.js';
import type { 台球快照 } from '../../shared/domain/台球领域.js';

function 造台球快照(覆盖: Partial<台球快照> = {}): 台球快照 {
  return {
    球: [
      { 号: 0, x: -0.635, z: 0 },
      { 号: 1, x: 0.4, z: 0 },
      { 号: 8, x: 0.5, z: 0.1 },
      { 号: 9, x: 0.6, z: -0.1 }
    ],
    我方花色: '开放',
    对手花色: '开放',
    当前手: '我',
    自由球: false,
    可击球: true,
    开球: false,
    下次可击球毫秒: 0,
    我方犯规: 0,
    对手犯规: 0,
    我方进球: 0,
    对手进球: 0,
    杆数: 0,
    击球序号: 1,
    对手编号: '机器人',
    胜负: null,
    上一杆: null,
    逐杆: [],
    ...覆盖
  };
}

test('台球投影_台面中心映射到画布中心且长宽比一致', () => {
  const 视图 = 球桌投影(1280, 720);
  const 中心 = 台面转屏幕(视图, 0, 0);
  assert.equal(Math.round(中心.屏幕X), 640);
  assert.equal(Math.round(中心.屏幕Y), 360);
  const 左 = 台面转屏幕(视图, -球桌长 / 2, 0);
  const 右 = 台面转屏幕(视图, 球桌长 / 2, 0);
  assert.ok(左.屏幕X < 640 && 右.屏幕X > 640);
  const 长像素 = 右.屏幕X - 左.屏幕X;
  const 宽像素 = 台面转屏幕(视图, 0, 球桌宽 / 2).屏幕Y - 台面转屏幕(视图, 0, -球桌宽 / 2).屏幕Y;
  assert.ok(Math.abs(长像素 / 宽像素 - 球桌长 / 球桌宽) < 0.01);
});

test('台球投影_屏幕换回台面互为逆运算', () => {
  const 视图 = 球桌投影(900, 600);
  const 屏幕 = 台面转屏幕(视图, 0.37, -0.21);
  const 台面 = 屏幕转台面(视图, 屏幕.屏幕X, 屏幕.屏幕Y);
  assert.ok(Math.abs(台面.x - 0.37) < 1e-9);
  assert.ok(Math.abs(台面.z + 0.21) < 1e-9);
});

test('台球外观_全色条纹八号与白球各自区分', () => {
  assert.equal(球外观(0).填充, '#f7f5ef');
  assert.equal(球外观(8).填充, '#14161a');
  assert.equal(球外观(3).条纹, false);
  assert.equal(球外观(11).条纹, true);
  assert.equal(球外观(1).填充, 球外观(9).填充);
});

test('台球厨房区_开球线左侧合法右侧越界', () => {
  assert.equal(厨房区内(开球线 - 0.2, 0), true);
  assert.equal(厨房区内(开球线 + 0.2, 0), false);
  assert.equal(厨房区内(0, 0), false);
  assert.equal(厨房区内(开球线 - 0.2, 球桌宽), false);
  assert.equal(台面内(0, 0), true);
  assert.equal(台面内(球桌长, 0), false);
});

test('台球需要放置白球_自由球或白球不在台面', () => {
  assert.equal(需要放置白球(造台球快照()), false);
  assert.equal(需要放置白球(造台球快照({ 自由球: true })), true);
  assert.equal(需要放置白球(造台球快照({ 球: [{ 号: 1, x: 0.4, z: 0 }] })), true);
  assert.equal(需要放置白球(造台球快照({ 自由球: true, 胜负: '我方胜' })), false);
});

test('台球瞄准向量_力度决定长度且角度决定方向', () => {
  assert.equal(瞄准向量(0, 0).长度, 0);
  assert.ok(Math.abs(瞄准向量(0, 1).长度 - 球桌长 / 2) < 1e-9);
  assert.ok(Math.abs(瞄准向量(0, 1).x - 1) < 1e-9);
  assert.ok(Math.abs(瞄准向量(Math.PI / 2, 1).z - 1) < 1e-9);
  assert.equal(瞄准向量(0, 2).长度, 球桌长 / 2);
});

test('台球反射终点_撞库后折回台面内', () => {
  const 终点 = 反射终点(-1.0, 0.3, 1, 0.2, 3);
  assert.ok(Math.abs(终点.x) <= 球桌长 / 2);
  assert.ok(Math.abs(终点.z) <= 球桌宽 / 2);
  const 直线 = 反射终点(-0.5, 0, 1, 0, 0.2);
  assert.ok(Math.abs(直线.x - (-0.3)) < 1e-6);
});

test('台球图元_球袋口与瞄准线数量正确', () => {
  const 视图 = 球桌投影(1000, 600);
  const 图元 = 台球图元(造台球快照(), 视图, 0.5, 0.6, true);
  const 球 = 图元.filter(元 => 元.类型 === '球');
  const 袋 = 图元.filter(元 => 元.类型 === '袋口');
  const 瞄准 = 图元.filter(元 => 元.类型 === '瞄准');
  assert.equal(球.length, 4);
  assert.equal(袋.length, 6);
  assert.equal(瞄准.length, 1);
  const 无瞄准 = 台球图元(造台球快照(), 视图, 0.5, 0.6, false);
  assert.equal(无瞄准.filter(元 => 元.类型 === '瞄准').length, 0);
});

test('台球提示_开球放置对手回合与可击球各有文案键', () => {
  assert.equal(击球提示键(造台球快照({ 自由球: true, 开球: true, 击球序号: 0 })), '台球.提示.开球放置');
  assert.equal(击球提示键(造台球快照({ 自由球: true })), '台球.提示.自由球');
  assert.equal(击球提示键(造台球快照({ 当前手: '对手' })), '台球.提示.对手回合');
  assert.equal(击球提示键(造台球快照()), '台球.提示.可击球');
  assert.equal(击球提示键(造台球快照({ 可击球: false })), '台球.提示.冷却');
});

test('台球目标_定组后按剩余球切换提示', () => {
  assert.equal(花色文本('开放'), 取文本('台球.花色.开放'));
  assert.equal(目标球文本(造台球快照()).includes('{'), false);
  const 全色 = 目标球文本(造台球快照({ 我方花色: '全色' }));
  assert.ok(全色.includes('1'));
  const 清台 = 目标球文本(造台球快照({ 我方花色: '全色', 球: [{ 号: 0, x: 0, z: 0 }, { 号: 8, x: 0.5, z: 0 }] }));
  assert.ok(清台.length > 0);
});

test('高尔夫投影_发球点与洞位都落在画布内', () => {
  const 球场 = 建球场('国王鳄');
  const 洞 = 球场.洞[0];
  const 视图 = 球洞投影(洞, 1200, 700);
  const 发球 = 球洞转屏幕(视图, 洞.发球点.x, 洞.发球点.z);
  const 洞位 = 球洞转屏幕(视图, 洞.洞位.x, 洞.洞位.z);
  for (const 点 of [发球, 洞位]) {
    assert.ok(点.屏幕X > 0 && 点.屏幕X < 1200);
    assert.ok(点.屏幕Y > 0 && 点.屏幕Y < 700);
  }
});

test('高尔夫地形色_沙坑果岭水域各自不同', () => {
  assert.notEqual(地形颜色('沙坑'), 地形颜色('果岭'));
  assert.notEqual(地形颜色('水域'), 地形颜色('球道'));
  assert.equal(地形颜色('界外'), '#1a1c1f');
});

test('高尔夫杆种_四档循环切换序号正确', () => {
  assert.equal(杆种顺序.length, 4);
  assert.equal(杆种序号('木杆'), 0);
  assert.equal(切换杆种('木杆', 1), '铁杆');
  assert.equal(切换杆种('推杆', 1), '木杆');
  assert.equal(切换杆种('木杆', -1), '推杆');
  assert.equal(推荐杆种('果岭'), '推杆');
  assert.equal(推荐杆种('沙坑'), '挖起杆');
  assert.equal(推荐杆种('球道'), '铁杆');
});

test('高尔夫推荐力度_距离超过满力时封顶', () => {
  const 近 = 推荐力度('果岭', '推杆', 2, '国王鳄');
  assert.ok(近 > 0 && 近 <= 1);
  const 远 = 推荐力度('球道', '木杆', 9999, '叶链');
  assert.equal(远, 1);
  assert.equal(推荐力度('球道', '木杆', 0, '叶链'), 0);
});

test('高尔夫杆差与风_文本键按杆差分级', () => {
  assert.equal(杆差文本键(-2), '高尔夫.杆差.老鹰');
  assert.equal(杆差文本键(-1), '高尔夫.杆差.小鸟');
  assert.equal(杆差文本键(0), '高尔夫.杆差.标准杆');
  assert.equal(杆差文本键(1), '高尔夫.杆差.柏忌');
  assert.equal(杆差文本键(4), '高尔夫.杆差.双柏忌');
  assert.equal(风文本(null).length > 0, true);
  assert.notEqual(风文本(null), 风文本({ x: 3, z: 0 }));
  assert.equal(球位文本键('果岭'), '高尔夫.球位.果岭');
});

test('高尔夫图元_区域与球洞旗都在图内', () => {
  const 球场 = 建球场('叶链');
  const 洞 = 球场.洞[2];
  const 视图 = 球洞投影(洞, 900, 900);
  const 快照 = 造高尔夫快照('叶链', 2);
  const 图元 = 球洞图元(快照, 洞, 视图, 0.2, 0.7, true);
  assert.ok(图元.filter(元 => 元.类型 === '区域').length >= 3);
  assert.equal(图元.filter(元 => 元.类型 === '球').length, 1);
  assert.equal(图元.filter(元 => 元.类型 === '洞').length, 1);
  assert.equal(图元.filter(元 => 元.类型 === '瞄准').length, 1);
});

function 造高尔夫快照(球场: string, 洞序: number): 高尔夫快照 {
  const 局面 = 建高尔夫局面(球场, '甲', 1_700_000_000_000, 7);
  加入高尔夫(局面, '甲', 1_700_000_000_000 + 2000);
  局面.洞序 = 洞序;
  return 高尔夫快照(局面, '甲');
}

test('竞速赛道_取真实赛道且未知编号返回空', () => {
  assert.ok(全部赛道().length >= 1);
  const 赛道 = 取赛道('环城');
  assert.ok(赛道);
  assert.equal(赛道!.总圈数, 3);
  assert.ok(赛道!.检查点.length >= 3);
  assert.equal(取赛道('不存在'), null);
  assert.equal(取赛道(null), null);
});

test('竞速投影_整条赛道落在小地图内', () => {
  const 赛道 = 取赛道('环城')!;
  const 视图 = 赛道投影(赛道, 600, 600);
  for (const 点 of 赛道.折线) {
    const 屏幕 = { 屏幕X: 视图.偏移X + 点.x * 视图.缩放, 屏幕Y: 视图.偏移Y + 点.z * 视图.缩放 };
    assert.ok(屏幕.屏幕X >= 0 && 屏幕.屏幕X <= 600);
    assert.ok(屏幕.屏幕Y >= 0 && 屏幕.屏幕Y <= 600);
  }
});

test('竞速检查点_初始为第一个且过完后退回终点', () => {
  const 初始 = 检查点状态({ 检查点: 1 } as unknown as Parameters<typeof 检查点状态>[0], 9);
  assert.equal(初始.下一个, 1);
  assert.equal(初始.已过, 0);
  assert.equal(初始.到终点, false);
  const 过完 = 检查点状态({ 检查点: 10 } as unknown as Parameters<typeof 检查点状态>[0], 9);
  assert.equal(过完.到终点, true);
  assert.equal(过完.已过, 9);
  assert.equal(检查点状态(null, 5).总数, 5);
});

test('竞速文本_倒计时圈速与成绩档格式化', () => {
  assert.equal(倒计时文本(2999), '3');
  assert.equal(倒计时文本(1), '1');
  assert.ok(倒计时文本(0).length > 0);
  assert.equal(圈速文本(null), '--:--.---');
  assert.equal(圈速文本(54958), '00:54.958');
  assert.equal(成绩档文本键('金牌'), '竞速.成绩档.金牌');
  assert.equal(成绩档文本键(null), '竞速.成绩档.未完成');
});

test('竞速图元_检查点按进度区分已过与当前', () => {
  const 赛道 = 取赛道('环城')!;
  const 视图 = 赛道投影(赛道, 500, 500);
  const 快照 = { 赛道id: 赛道.id, 圈: 1, 总圈: 3, 完成圈数: 0, 检查点: 3, 检查点总数: 赛道.检查点.length, 当前圈毫秒: 12000, 上次圈毫秒: null, 最佳圈毫秒: null, 违规: false, 抢跑: false, 倒计时毫秒: 0, 状态: '进行中', 幽灵: [{ 玩家id: '乙', x: 0, z: 0 }], 成绩档: null } as unknown as Parameters<typeof 竞速图元>[1];
  const 图元 = 竞速图元(赛道, 快照, 视图);
  assert.equal(图元.检查点.length, 赛道.检查点.length);
  assert.equal(图元.检查点.filter(点 => 点.状态 === '已过').length, 2);
  assert.equal(图元.检查点.filter(点 => 点.状态 === '当前').length, 1);
  assert.equal(图元.幽灵.length, 1);
  assert.equal(图元.折线.length, 赛道.折线.length);
});

test('竞速进度文本_回终点提示与检查点计数', () => {
  const 赛道 = 取赛道('环城')!;
  const 进行中 = { 检查点: 2 } as unknown as Parameters<typeof 进度文本>[0];
  assert.equal(进度文本(进行中, 赛道.检查点.length).includes(String(赛道.检查点.length)), true);
  const 收尾 = { 检查点: 赛道.检查点.length + 1 } as unknown as Parameters<typeof 进度文本>[0];
  assert.ok(进度文本(收尾, 赛道.检查点.length).length > 0);
});

test('挑战汇总_总数由注册表推导而不是写死', () => {
  const 少 = 挑战注册表.slice(0, 3);
  const 少牌 = 金牌规则表.slice(0, 2);
  const 结果 = 汇总(null, 少, 少牌);
  assert.equal(结果.挑战总数, 3);
  assert.equal(结果.金牌总数, 2);
  assert.equal(结果.挑战完成, 0);
  const 全 = 汇总(null);
  assert.equal(全.挑战总数, 挑战注册表.length);
  assert.equal(全.金牌总数, 金牌规则表.length);
  const 已 = 汇总({ 挑战完成: [挑战注册表[0].id], 金牌: [金牌规则表[0].玩法id], 奖励已发: [] });
  assert.equal(已.挑战完成, 1);
  assert.equal(已.金牌完成, 1);
  assert.ok(已.挑战比例 > 0 && 已.挑战比例 < 1);
});

test('挑战清单_完成状态与分母进度一致', () => {
  const 定义: 挑战定义 = { ...挑战注册表[0], 进度分母: 4 };
  const 未完成 = 构建挑战清单({ 挑战完成: [], 金牌: [], 奖励已发: [] }, [定义]);
  assert.equal(未完成[0].已完成, false);
  assert.equal(未完成[0].比例, 0);
  assert.equal(未完成[0].分母, 4);
  const 完成 = 构建挑战清单({ 挑战完成: [定义.id], 金牌: [], 奖励已发: [] }, [定义]);
  assert.equal(完成[0].已完成, true);
  assert.equal(完成[0].比例, 1);
  assert.equal(挑战比例(2, 4), 0.5);
  assert.equal(挑战比例(9, null), 0);
});

test('金牌清单_条目来自规则表且门槛文本可读', () => {
  const 清单 = 构建金牌清单({ 挑战完成: [], 金牌: [金牌规则表[1].玩法id], 奖励已发: [] });
  assert.equal(清单.length, 金牌规则表.length);
  assert.equal(清单.filter(行 => 行.已获得).length, 1);
  const 规则: 金牌规则 = 金牌规则表.find(项 => 项.玩法id === '竞速')!;
  assert.ok(门槛文本(规则).includes('s'));
  assert.ok(清单.every(行 => 行.门槛.length > 0));
});

test('挑战奖励文本_现金与专注拼接', () => {
  assert.ok(奖励文本({ 现金: 500, 专注: 2 }).includes('500'));
  assert.ok(奖励文本({ 现金: 0, 专注: 1 }).length > 0);
  assert.ok(奖励文本({ 现金: 0, 专注: 0 }).length > 0);
});

test('篮筐行_进度来自计算篮筐进度并给出达标状态', () => {
  const 空 = 计算篮筐进度([]);
  const 行 = 构建篮筐行(空);
  assert.equal(行.已进, 0);
  assert.equal(行.比例, 0);
  assert.equal(行.是否达标, false);
  assert.ok(行.文本.includes(String(行.总数)));
  assert.equal('备注' in 行, false);
  assert.ok(达标文本(行).length > 0);
});

test('玩法界面类型_只认三个引擎快照', () => {
  assert.equal(玩法界面类型({ 类型: '台球' }), '台球');
  assert.equal(玩法界面类型({ 类型: '高尔夫' }), '高尔夫');
  assert.equal(玩法界面类型({ 类型: '竞速' }), '竞速');
  assert.equal(玩法界面类型({ 类型: '回合命中' }), null);
  assert.equal(玩法界面类型(null), null);
  assert.equal(玩法界面类型({ 玩法id: '钓鱼' }), null);
});

test('结果文案_三个玩法各自给出标题与明细', () => {
  const 台球 = 结果文案({ 玩法id: '台球', 得分: 3, 胜利: true, 现金: 20 });
  assert.ok(台球);
  assert.equal(台球!.标题, 取文本('玩法.胜利'));
  assert.ok(台球!.行.some(行 => 行.includes('3')));
  const 失败 = 结果文案({ 玩法id: '台球', 得分: 1, 胜利: false, 现金: 0 });
  assert.equal(失败!.标题, 取文本('玩法.失败'));
  const 高尔夫 = 结果文案({ 玩法id: '迷你高尔夫', 杆数: 42, 杆差: -3, 胜利: true, 用时毫秒: 125000 });
  assert.ok(高尔夫!.行.some(行 => 行.includes('42')));
  assert.ok(高尔夫!.行.some(行 => 行.includes('-3')));
  const 竞速 = 结果文案({ 玩法id: '竞速', 完成圈数: 3, 总圈: 3, 完赛: true, 最佳圈毫秒: 54958, 总毫秒: 170000, 成绩档: '金牌' });
  assert.ok(竞速!.行.some(行 => 行.includes('54.958')));
  assert.ok(竞速!.行.some(行 => 行.includes('02:50.000')));
  assert.equal(结果文案({ 玩法id: '钓鱼' }), null);
  assert.equal(结果文案(null), null);
});
