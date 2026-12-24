import assert from 'node:assert/strict';

type 运行器 = { test: (名称: string, 体: () => void | Promise<void>) => void };
const 运行器: 运行器 = process.env.VITEST
  ? ((await import('vitest')) as unknown as 运行器)
  : ((await import('node:test')) as unknown as 运行器);
const test = 运行器.test;

import {
  区域天气引擎,
  解析天气覆盖,
  解析区域天气快照,
  区域权重,
  混合区域天气,
  点雨量,
  推进水洼,
  应用季节修正,
  叠加飓风,
  季节日照窗口,
  按游戏分钟取季节,
  取季节日程,
  标准季节日程,
  亚热带季节日程,
  水洼消退秒,
  水洼显示阈值,
  区域天气混合半径米,
  飓风风速
} from '../../shared/domain/区域天气.js';
import { 区域表 } from '../../shared/domain/区域表.js';
import { 天气参数表 } from '../../shared/domain/天气.js';
import { 一天游戏分钟 } from '../../shared/domain/世界时钟.js';

const 冬首日 = 标准季节日程.季节表.find(项 => 项.季节 === '冬')!.起始日;
const 夏日 = 标准季节日程.季节表.find(项 => 项.季节 === '夏')!.起始日 + 10;

test('区域天气_六区域各持独立状态', () => {
  const 引擎 = new 区域天气引擎({ 种子: 4242, 游戏分钟: 0 });
  const 快照 = 引擎.快照();
  assert.equal(快照.区域表.length, 区域表.length);
  assert.equal(new Set(快照.区域表.map(项 => 项.区域id)).size, 区域表.length);
  引擎.设定区域天气('盖尔霍恩港', '大雨');
  assert.equal(引擎.取区域状态('盖尔霍恩港')!.天气, '大雨');
  const 其余 = 区域表.filter(区域 => 区域.id !== '盖尔霍恩港').map(区域 => 引擎.取区域状态(区域.id)!);
  assert.ok(其余.every(项 => 项.天气 !== '大雨' || 项.区域id === '盖尔霍恩港'));
  const 快照后 = 引擎.快照();
  快照后.区域表[0].天气 = '雷雨';
  assert.notEqual(引擎.快照().区域表[0].天气, '雷雨');
});

test('区域天气_同刻两区域可一雨一晴且雨量按区域', () => {
  const 引擎 = new 区域天气引擎({ 种子: 77, 游戏分钟: 夏日 * 一天游戏分钟 });
  引擎.设定区域天气('盖尔霍恩港', '大雨');
  引擎.设定区域天气('罪恶都市', '晴');
  const 快照 = 引擎.快照();
  assert.equal(快照.区域表.find(项 => 项.区域id === '盖尔霍恩港')!.天气, '大雨');
  assert.equal(快照.区域表.find(项 => 项.区域id === '罪恶都市')!.天气, '晴');
  const 季节 = 引擎.当前季节;
  assert.equal(点雨量(快照.区域表, 季节, -1900, -3200), Math.min(1, 天气参数表.大雨.雨量 * 季节.雨量倍率));
  assert.equal(点雨量(快照.区域表, 季节, 2000, 4800), 0);
  const 权重 = 区域权重(-1000, -3000);
  assert.equal(权重.length, 2);
  assert.ok(权重.every(项 => 项.权重 > 0 && 项.权重 < 1));
  assert.ok(Math.abs(权重.reduce((和, 项) => 和 + 项.权重, 0) - 1) < 1e-9);
  const 混合 = 混合区域天气(快照.区域表, 权重, 季节);
  assert.ok(混合.雨量 > 0 && 混合.雨量 < 天气参数表.大雨.雨量);
});

test('区域天气_区域外取最近区域，边界内为单区域', () => {
  assert.deepEqual(区域权重(2000, 4800), [{ 区域id: '罪恶都市', 权重: 1 }]);
  const 远海 = 区域权重(6000, 6000);
  assert.equal(远海.length, 1);
  assert.equal(远海[0].权重, 1);
});

test('水洼_大雨停后 30 s 仍有水洼，两分钟内退净', () => {
  let 水洼 = 天气参数表.大雨.地面积水;
  for (let 秒 = 0; 秒 < 30; 秒++) 水洼 = 推进水洼(水洼, 0, 1);
  assert.ok(水洼 > 0.35, `30 s 后水洼 ${水洼}`);
  assert.ok(水洼 > 水洼显示阈值);
  for (let 秒 = 0; 秒 < 150; 秒++) 水洼 = 推进水洼(水洼, 0, 1);
  assert.ok(水洼 < 0.08, `150 s 后水洼 ${水洼}`);
  const 上涨 = 推进水洼(0, 1, 10);
  assert.ok(上涨 > 0.5 && 上涨 <= 1);
  assert.equal(水洼消退秒, 60);
});

test('四季_日程可切换且日照植被降水各不相同', () => {
  const 甲 = 取季节日程('标准');
  const 乙 = 取季节日程('亚热带');
  assert.notEqual(甲.id, 乙.id);
  const 日 = 夏日 * 一天游戏分钟;
  const 夏甲 = 按游戏分钟取季节(甲, 日);
  const 乙夏日 = 乙.季节表.find(项 => 项.季节 === '夏')!.起始日 + 10;
  const 夏乙 = 按游戏分钟取季节(乙, 乙夏日 * 一天游戏分钟);
  assert.equal(夏甲.季节, '夏');
  assert.equal(夏乙.季节, '夏');
  assert.notEqual(夏甲.日照小时, 夏乙.日照小时);
  assert.notEqual(夏甲.降水倍率, 夏乙.降水倍率);
  const 窗口 = 季节日照窗口(夏甲);
  assert.ok(窗口.日落 - 窗口.日出 > 10);
  const 冬 = 按游戏分钟取季节(甲, 冬首日 * 一天游戏分钟);
  const 夏 = 按游戏分钟取季节(甲, 夏日 * 一天游戏分钟);
  assert.ok(夏.日照小时 > 冬.日照小时);
  assert.notDeepEqual(夏.植被色, 冬.植被色);
  assert.equal(冬.风暴期, true);
  assert.equal(夏.风暴期, false);
  const 修正夏 = 应用季节修正(天气参数表.小雨, 夏);
  const 修正冬 = 应用季节修正(天气参数表.小雨, 冬);
  assert.notEqual(修正夏.雨量, 修正冬.雨量);
  assert.notEqual(修正夏.云量, 修正冬.云量);
});

test('飓风_只在冬季风暴期出现且可复现', () => {
  const 引擎 = new 区域天气引擎({ 种子: 91357, 游戏分钟: 0 });
  const 飓风日: number[] = [];
  const 每步 = 360;
  const 总步 = Math.ceil((一天游戏分钟 * 400) / 60);
  for (let i = 0; i < 总步; i++) {
    引擎.推进(每步);
    const 快照 = 引擎.快照();
    if (快照.飓风.活跃) {
      const 日 = Math.floor(快照.游戏分钟 / 一天游戏分钟);
      if (飓风日[飓风日.length - 1] !== 日) 飓风日.push(日);
      assert.equal(快照.风暴期, true, `第 ${日} 日非风暴期却出现飓风`);
      assert.ok(区域表.find(区域 => 区域.id === 快照.飓风.区域)?.滨海);
      const 季节 = 按游戏分钟取季节(标准季节日程, 快照.游戏分钟);
      assert.equal(季节.季节, '冬');
    }
  }
  assert.ok(飓风日.length > 0, '一年内冬季风暴期应至少出现一次飓风');
  const 引擎乙 = new 区域天气引擎({ 种子: 91357, 游戏分钟: 0 });
  const 飓风日乙: number[] = [];
  for (let i = 0; i < 总步; i++) {
    引擎乙.推进(每步);
    const 快照 = 引擎乙.快照();
    if (快照.飓风.活跃 && 飓风日乙[飓风日乙.length - 1] !== Math.floor(快照.游戏分钟 / 一天游戏分钟)) 飓风日乙.push(Math.floor(快照.游戏分钟 / 一天游戏分钟));
  }
  assert.deepEqual(飓风日, 飓风日乙);
});

test('飓风_参数压过雷雨且风力可见', () => {
  const 引擎 = new 区域天气引擎({ 种子: 5, 游戏分钟: 冬首日 * 一天游戏分钟 });
  引擎.设定区域天气('罪恶都市', '雷雨');
  引擎.启用飓风('罪恶都市', 1);
  const 参数 = 引擎.有效参数('罪恶都市');
  assert.equal(参数.风速, 飓风风速);
  assert.equal(参数.雨量, 1);
  assert.ok(参数.能见度米 <= 天气参数表.雷雨.能见度米);
  assert.ok(参数.光照压暗 >= 天气参数表.雷雨.光照压暗);
  const 半强度 = 叠加飓风(天气参数表.晴, 0.5);
  assert.ok(半强度.风速 > 天气参数表.晴.风速 && 半强度.风速 < 飓风风速);
});

test('覆盖_解析文本并强制区域天气与飓风', () => {
  const 覆盖 = 解析天气覆盖('盖尔霍恩港=大雨;罪恶都市=晴;季节=冬;飓风=盖尔霍恩港');
  assert.equal(覆盖.区域['盖尔霍恩港'], '大雨');
  assert.equal(覆盖.区域['罪恶都市'], '晴');
  assert.equal(覆盖.季节, '冬');
  assert.equal(覆盖.飓风, '盖尔霍恩港');
  const 脏 = 解析天气覆盖('不存在=冰雹;季节=旱;飓风=火星');
  assert.deepEqual(脏, { 区域: {} });
  const 引擎 = new 区域天气引擎({ 种子: 9, 游戏分钟: 夏日 * 一天游戏分钟 });
  引擎.设置覆盖(覆盖);
  const 快照 = 引擎.快照();
  assert.equal(快照.季节, '冬');
  assert.equal(快照.区域表.find(项 => 项.区域id === '罪恶都市')!.天气, '晴');
  assert.equal(快照.飓风.活跃, true);
  assert.equal(快照.飓风.区域, '盖尔霍恩港');
});

test('快照_序列化往返并拒绝非法输入', () => {
  const 引擎 = new 区域天气引擎({ 种子: 31337, 游戏分钟: 夏日 * 一天游戏分钟 });
  引擎.推进(120);
  const 原快照 = 引擎.快照();
  const 解析 = 解析区域天气快照(JSON.parse(JSON.stringify(原快照)));
  assert.ok(解析);
  assert.equal(解析!.区域表.length, 原快照.区域表.length);
  assert.equal(解析!.季节, 原快照.季节);
  assert.deepEqual(解析!.飓风, 原快照.飓风);
  assert.equal(解析区域天气快照(null), null);
  assert.equal(解析区域天气快照({ 区域表: [] }), null);
  assert.equal(解析区域天气快照({ 区域表: [{ 区域id: '不存在的区域', 天气: '晴' }] }), null);
  const 混合非法 = 解析区域天气快照({ 区域表: [{ 区域id: '罪恶都市', 天气: '冰雹' }] });
  assert.equal(混合非法, null);
});

test('覆盖_强制天气在长时推进中不被换天覆盖', () => {
  const 引擎 = new 区域天气引擎({ 种子: 12, 游戏分钟: 夏日 * 一天游戏分钟 });
  引擎.设置覆盖(解析天气覆盖('草河=大雨;罪恶都市=晴'));
  for (let i = 0; i < 120; i++) 引擎.推进(600);
  const 快照 = 引擎.快照();
  assert.equal(快照.区域表.find(项 => 项.区域id === '草河')!.天气, '大雨');
  assert.equal(快照.区域表.find(项 => 项.区域id === '罪恶都市')!.天气, '晴');
  assert.ok(快照.区域表.find(项 => 项.区域id === '草河')!.水洼 > 0.9);
});

test('运行时设定区域天气后长时推进不被换天覆盖', () => {
  const 引擎 = new 区域天气引擎({ 种子: 21, 游戏分钟: 夏日 * 一天游戏分钟 });
  引擎.设置覆盖(解析天气覆盖('罪恶都市=晴'));
  引擎.设定区域天气('罪恶都市', '大雨');
  for (let i = 0; i < 60; i++) 引擎.推进(10);
  const 状态 = 引擎.快照().区域表.find(项 => 项.区域id === '罪恶都市')!;
  assert.equal(状态.天气, '大雨');
  assert.ok(状态.水洼 > 0.9);
});

test('区域天气_推进 30 分钟后各区域天气不恒定且状态有限', () => {
  const 引擎 = new 区域天气引擎({ 种子: 91357, 游戏分钟: 夏日 * 一天游戏分钟 });
  const 初始 = 引擎.快照().区域表.map(项 => 项.天气);
  for (let i = 0; i < 180; i++) 引擎.推进(10);
  const 后来 = 引擎.快照().区域表.map(项 => 项.天气);
  assert.ok(初始.some((天气, 序) => 天气 !== 后来[序]), '三十分钟内至少一个区域换过天气');
  for (const 项 of 引擎.快照().区域表) {
    assert.ok(项.水洼 >= 0 && 项.水洼 <= 1);
    assert.ok(项.已持续秒 >= 0);
  }
  assert.equal(区域天气混合半径米, 20);
  void 亚热带季节日程;
});
