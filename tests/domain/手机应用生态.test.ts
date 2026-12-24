import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  应用品牌表, 取应用品牌, 默认应用顺序, 钱包分层, 待领成就现金, 应用未读通知数, type 通知条目,
  解析天气快照, 天气展示, 次日天气,
  规整社交联系人, 追加社交联系人, 社交动态表, 社交动态列表,
  公告类别表, 公告表, 筛选公告,
  杂志期号表, 取杂志期号,
  扫车结果表, 扫描海报, 海报扫描点表,
  出行服务表, 取出行服务, 计算服务车费, 规整拉黑, 剩余拉黑毫秒
} from '../../client/gameplay/手机数据.js';
import { 文本 as 中文文案 } from '../../client/locales/zh-CN.js';
import { 预约权重系数, 预约到位, 预约超时, 清预约 } from '../../shared/domain/预约车领域.js';
import { 文本 as 英文文案 } from '../../client/locales/en-US.js';
const 取文本中文 = (键: string): string | undefined => (中文文案 as Record<string, string>)[键];
const 取文本英文 = (键: string): string | undefined => (英文文案 as Record<string, string>)[键];
import { 手机应用注册表 } from '../../client/gameplay/手机应用.js';
import type { 成就定义, 成就状态 } from '../../shared/domain/成就领域.js';

test('应用品牌_十七应用一一映射且顺序与原版网格一致', () => {
  const 注册表 = new 手机应用注册表();
  assert.equal(应用品牌表.length, 注册表.列表().length);
  assert.deepEqual([...默认应用顺序], 应用品牌表.map(项 => 项.编号));
  assert.equal(new Set(应用品牌表.map(项 => 项.编号)).size, 应用品牌表.length);
  assert.deepEqual(new Set(应用品牌表.map(项 => 项.编号)), new Set(注册表.列表().map(项 => 项.编号)));
});

test('应用品牌_名称与说明唯一且品牌可查', () => {
  assert.equal(new Set(应用品牌表.map(项 => 项.品牌键)).size, 应用品牌表.length);
  assert.equal(new Set(应用品牌表.map(项 => 项.说明键)).size, 应用品牌表.length);
  for (const 项 of 应用品牌表) {
    assert.ok(项.品牌键.startsWith('手机.应用.品牌.'));
    assert.ok(项.说明键.startsWith('手机.应用.'));
    assert.equal(取应用品牌(项.编号)?.品牌键, 项.品牌键);
    assert.ok(项.图标.路径.length + 项.图标.圆.length > 0);
  }
  assert.equal(取应用品牌('不存在'), undefined);
});

test('应用品牌_图标形态同时包含剪影与线框', () => {
  const 形态 = new Set(应用品牌表.map(项 => 项.图标.形态));
  assert.deepEqual(形态, new Set(['剪影', '线框']));
  for (const 项 of 应用品牌表) assert.ok(项.图标.路径.every(路径 => 路径.length > 0));
});

test('应用品牌_逐项口径映射现有功能', () => {
  const 映射: Record<string, string> = {
    messages: '手机.应用.品牌.WhatUp',
    friends: '手机.应用.品牌.Contacts',
    camera: '手机.应用.品牌.Camera',
    photos: '手机.应用.品牌.Gallery',
    shorts: '手机.应用.品牌.Snapmatic',
    news: '手机.应用.品牌.News',
    ringtones: '手机.应用.品牌.Settings',
    bank: '手机.应用.品牌.BuckMe',
    music: '手机.应用.品牌.电台',
    travel: '手机.应用.品牌.ScooterBros',
    missions: '手机.应用.品牌.Gigs',
    map: '手机.应用.品牌.ViceAtlas',
    mail: '手机.应用.品牌.Postmark',
    weather: '手机.应用.品牌.Weather',
    bulletin: '手机.应用.品牌.公告栏',
    magazine: '手机.应用.品牌.杂志',
    waink: '手机.应用.品牌.WAiNK'
  };
  for (const [编号, 品牌键] of Object.entries(映射)) assert.equal(取应用品牌(编号)?.品牌键, 品牌键);
  assert.deepEqual([...默认应用顺序], ['messages', 'friends', 'camera', 'photos', 'shorts', 'news', 'ringtones', 'bank', 'music', 'travel', 'missions', 'map', 'mail', 'weather', 'bulletin', 'magazine', 'waink']);
});

test('钱包分层_现金银行待领取求和恒等且非法值归零', () => {
  assert.deepEqual({ ...钱包分层(900, 5000, 1250) }, { 现金: 900, 银行: 5000, 待领取: 1250, 总资产: 7150 });
  for (const [现金, 银行, 待领取] of [[0, 0, 0], [999, 1_000_000, 0], [120.9, 33.2, 1.9], [-1, Number.NaN, 'x'], [Number.POSITIVE_INFINITY, 10, 20]] as const) {
    const 钱包 = 钱包分层(现金, 银行, 待领取);
    assert.equal(钱包.现金 + 钱包.银行 + 钱包.待领取, 钱包.总资产);
    assert.ok(钱包.现金 >= 0 && 钱包.银行 >= 0 && 钱包.待领取 >= 0);
    assert.ok(Number.isSafeInteger(钱包.总资产));
  }
  const 大额 = 钱包分层(10, 2_000_000_000, 30);
  assert.equal(大额.银行, 1_000_000_000);
  assert.equal(大额.总资产, 大额.现金 + 大额.银行 + 大额.待领取);
});

test('钱包待领取_仅统计已解锁未领取的现金奖励', () => {
  const 注册表: readonly 成就定义[] = [
    { id: 'a', 分类: '剧情', 标题键: '成就.a', 描述键: '成就.a.描述', 隐藏: false, 条件: [], 组合: '全部', 奖励: { 现金: 750, 称号: '', 涂装: '', 载具: '' } },
    { id: 'b', 分类: '战斗', 标题键: '成就.b', 描述键: '成就.b.描述', 隐藏: false, 条件: [], 组合: '全部', 奖励: { 现金: 250, 称号: '', 涂装: '', 载具: '' } },
    { id: 'c', 分类: '探索', 标题键: '成就.c', 描述键: '成就.c.描述', 隐藏: false, 条件: [], 组合: '全部', 奖励: { 现金: 500, 称号: '', 涂装: '', 载具: '' } },
    { id: 'd', 分类: '经济', 标题键: '成就.d', 描述键: '成就.d.描述', 隐藏: false, 条件: [], 组合: '全部', 奖励: { 现金: 0, 称号: '', 涂装: '', 载具: '跑车' } }
  ];
  const 状态: 成就状态 = { 进度: {}, 去重: {}, 已解锁: ['a', 'b', 'd'], 已领取: ['b'] };
  const 待领 = 待领成就现金(状态, 注册表);
  assert.equal(待领.现金, 750);
  assert.deepEqual([...待领.编号], ['a']);
  assert.equal(待领成就现金(null, 注册表).现金, 0);
  assert.equal(待领成就现金({ 已解锁: ['a'], 已领取: [] }, 注册表).现金, 750);
});

test('通知角标_只数指定应用的真实未读条目', () => {
  const 通知: 通知条目[] = [
    { 编号: 'n1', 类别: '新闻', 标题: '一', 正文: '', 应用: 'news', 已读: false },
    { 编号: 'n2', 类别: '新闻', 标题: '二', 正文: '', 应用: 'news', 已读: true },
    { 编号: 'n3', 类别: '新闻', 标题: '三', 正文: '', 应用: 'news', 已读: false },
    { 编号: 'n4', 类别: '短信', 标题: '四', 正文: '', 应用: 'messages', 已读: false }
  ];
  assert.equal(应用未读通知数(通知, 'news'), 2);
  assert.equal(应用未读通知数(通知, 'messages'), 1);
  assert.equal(应用未读通知数(通知, 'mail'), 0);
  assert.equal(应用未读通知数([], 'news'), 0);
});

test('天气_权威快照解析与次日预报可复现', () => {
  const 快照 = {
    种子: 91357,
    游戏分钟: 1500,
    季节: '夏',
    季节日程: '亚热带',
    区域表: [
      { 区域id: '罪恶都市', 天气: '小雨', 已持续秒: 100, 保持秒: 200, 飓风: false },
      { 区域id: '雷奥尼达群岛', 天气: '晴', 已持续秒: 50, 保持秒: 300, 飓风: false }
    ]
  };
  const 视图 = 解析天气快照(快照);
  assert.ok(视图);
  assert.equal(视图?.区域表.length, 2);
  const 展示 = 天气展示(视图, { x: 2000, z: 3000 });
  assert.ok(展示);
  assert.equal(展示?.当前天气, '小雨');
  assert.ok((展示?.最高温 ?? 0) >= (展示?.最低温 ?? 0));
  assert.ok((展示?.降水概率 ?? 0) >= 40);
  assert.deepEqual(天气展示(视图, { x: 2000, z: 3000 }), 展示);
  assert.equal(天气展示(null, { x: 0, z: 0 }), null);
  assert.equal(解析天气快照(null), null);
  assert.equal(解析天气快照({ 区域表: [] }), null);
});

test('天气_次日预报随游戏日变化且引用同一转移表', () => {
  const 今日 = 次日天气('晴', 91357, 0, 10);
  assert.equal(今日, 次日天气('晴', 91357, 0, 10));
  assert.ok(['少云', '多云', '雾'].includes(今日));
  const 集合 = new Set(Array.from({ length: 30 }, (_, 日) => 次日天气('晴', 91357, 0, 日)));
  assert.ok(集合.size >= 2, '不同游戏日应给出不同预报');
});

test('社交_联系人去重且情报动态键齐全', () => {
  const 联系人 = { 编号: 'social-a', 名称键: '手机.社交.联系人.手柄党', 句柄: '@a', 时间: 1 };
  const 列表 = 追加社交联系人([], 联系人);
  assert.equal(列表.length, 1);
  assert.equal(追加社交联系人(列表, 联系人).length, 1);
  assert.equal(规整社交联系人(null).length, 0);
  assert.equal(规整社交联系人([{ 编号: '', 名称键: 'x' }]).length, 0);
  const 动态 = 社交动态列表(1_000_000);
  assert.equal(动态.length, 社交动态表.length);
  assert.ok(动态.every((项, 序) => 序 === 0 || 动态[序 - 1].时间 >= 项.时间));
  for (const 项 of 社交动态表) {
    assert.ok(取文本中文(项.正文键) !== 项.正文键, `缺少正文：${项.正文键}`);
    assert.ok(取文本英文(项.正文键) !== 项.正文键, `缺少英文正文：${项.正文键}`);
  }
});

test('公告_筛选与真实文案键', () => {
  assert.equal(筛选公告(公告表, '全部').length, 公告表.length);
  const 交通 = 筛选公告(公告表, '交通');
  assert.ok(交通.length >= 2);
  assert.ok(交通.every(项 => 项.类别 === '交通'));
  assert.equal(筛选公告(公告表, '治安').length, 3 - 1);
  for (const 项 of 公告表) {
    assert.notEqual(取文本中文(项.标题键), undefined);
    assert.notEqual(取文本英文(项.正文键), undefined);
  }
  assert.deepEqual(公告类别表.map(项 => 项.类别), ['交通', '商业', '文化', '治安']);
});

test('杂志_期号目录与情报', () => {
  assert.equal(杂志期号表.length, 2);
  const 期 = 取杂志期号('issue-city');
  assert.ok(期);
  assert.equal(期?.目录.length, 3);
  assert.equal(取杂志期号('不存在'), undefined);
  const 情报 = 杂志期号表.flatMap(项 => 项.目录).filter(项 => 项.情报);
  assert.ok(情报.length >= 2);
  for (const 项 of 情报) {
    assert.ok(Boolean(项.情报?.地点id) !== Boolean(项.情报?.电台id), '情报要么落地点要么落电台');
  }
});

test('WAiNK_扫车结果映射规格与售价登记费', () => {
  const 结果 = 扫车结果表([
    { id: 'traffic:1', x: 0, z: 0, 有司机: true, 行驶中: true, 型号: 'taxi', 距离: 12 },
    { id: 'traffic:2', x: 1, z: 1, 有司机: false, 行驶中: false, 型号: 'coupe', 距离: 30 }
  ], new Set(['traffic:2']));
  assert.equal(结果.length, 2);
  assert.equal(结果[0].编号, 'traffic:1');
  assert.equal(结果[0].锁, '已锁');
  assert.equal(结果[0].追踪器, false);
  assert.equal(结果[1].追踪器, true);
  assert.ok(结果[1].售价 > 0 && 结果[1].登记费 >= 100);
  assert.equal(扫车结果表([]).length, 0);
});

test('WAiNK_海报扫描去重且未知编号失败', () => {
  const 首次 = 扫描海报([], 'waink-poster-downtown');
  assert.equal(首次.ok, true);
  assert.equal(首次.已扫描.length, 1);
  assert.equal(首次.电台id, 'langchao');
  assert.equal(扫描海报(首次.已扫描, 'waink-poster-downtown').已扫描.length, 1);
  assert.equal(扫描海报([], '不存在').ok, false);
  assert.equal(海报扫描点表.length, 3);
});

test('出行服务_固定价与距离价及拉黑剩余', () => {
  const 公交 = 取出行服务('bus');
  assert.equal(公交.计价, '固定');
  assert.equal(计算服务车费(公交, { 距离米: 9999, 分钟: 9, 车费: 9999 }), 15);
  const 出租 = 取出行服务('taxi');
  assert.ok(计算服务车费(出租, { 距离米: 3000, 分钟: 10, 车费: 0 }) > 0);
  assert.ok(取出行服务('不存在').编号 === 'taxi');
  assert.equal(出行服务表.length, 4);
  const 拉黑 = 规整拉黑({ 到: 5000, 原因键: '手机.出行.拉黑.抢车' });
  assert.equal(剩余拉黑毫秒(拉黑, 4000), 1000);
  assert.equal(剩余拉黑毫秒(拉黑, 6000), 0);
  assert.equal(规整拉黑(null), null);
});

test('预约车_朝目标出口权重主导并可收敛到位', () => {
  assert.equal(预约权重系数(0, 0, 10, 0, 100, 0), 6);
  assert.equal(预约权重系数(0, 0, 0, 10, 100, 0), 1);
  assert.equal(预约权重系数(0, 0, -10, 0, 100, 0), 0.02);
  let 车 = { x: 0, z: 0 };
  const 目标 = { x: 120, z: 0 };
  let 步 = 0;
  for (; 步 < 40 && !预约到位(车, 目标); 步++) {
    const 出口 = [{ x: 车.x + 10, z: 车.z }, { x: 车.x, z: 车.z + 10 }, { x: 车.x, z: 车.z - 10 }];
    let 最佳 = 出口[0];
    let 最佳权 = -1;
    for (const 点 of 出口) {
      const 权 = 预约权重系数(车.x, 车.z, 点.x, 点.z, 目标.x, 目标.z);
      if (权 > 最佳权) { 最佳权 = 权; 最佳 = 点; }
    }
    车 = 最佳;
  }
  assert.ok(步 < 40, '应能在 40 步内收敛');
  assert.equal(预约到位(车, 目标), true);
  assert.equal(预约到位({ x: 0, z: 0 }, { x: 10.5, z: 0 }), false);
  assert.equal(预约超时(39.9), false);
  assert.equal(预约超时(40), true);
  const 带预约: { 预约: { 目标: { x: number; z: number }; 阶段: '前往' } | null } = { 预约: { 目标, 阶段: '前往' } };
  清预约(带预约);
  assert.equal(带预约.预约, null);
});
