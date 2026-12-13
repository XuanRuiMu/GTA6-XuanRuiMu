import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  应用品牌表, 取应用品牌, 默认应用顺序, 钱包分层, 待领成就现金, 应用未读通知数, type 通知条目
} from '../../client/gameplay/手机数据.js';
import { 手机应用注册表 } from '../../client/gameplay/手机应用.js';
import type { 成就定义, 成就状态 } from '../../shared/domain/成就领域.js';

test('应用品牌_十三个应用一一映射且顺序与原版网格一致', () => {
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
    music: '手机.应用.品牌.WAiNK',
    travel: '手机.应用.品牌.ScooterBros',
    missions: '手机.应用.品牌.Gigs',
    map: '手机.应用.品牌.ViceAtlas',
    mail: '手机.应用.品牌.Postmark'
  };
  for (const [编号, 品牌键] of Object.entries(映射)) assert.equal(取应用品牌(编号)?.品牌键, 品牌键);
  assert.deepEqual([...默认应用顺序], ['messages', 'friends', 'camera', 'photos', 'shorts', 'news', 'ringtones', 'bank', 'music', 'travel', 'missions', 'map', 'mail']);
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
