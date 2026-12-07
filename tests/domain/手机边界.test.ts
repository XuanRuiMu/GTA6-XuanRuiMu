import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  判定数据状态, 状态文案键, 状态可重试, 截断预览, 应用网格列数, 手机应用注册表, 手机页面栈, 资讯条目
} from '../../client/gameplay/手机应用.js';

test('手机状态_未连接一律显示加载中', () => {
  assert.equal(判定数据状态({ 已连接: false, 数量: 0 }), '加载中');
  assert.equal(判定数据状态({ 已连接: false, 数量: 12 }), '加载中');
});

test('手机状态_请求失败优先于连接状态', () => {
  assert.equal(判定数据状态({ 已连接: true, 数量: 5, 失败: true }), '失败');
  assert.equal(判定数据状态({ 已连接: false, 数量: 0, 失败: true }), '失败');
});

test('手机状态_已连接且空列表判为空', () => {
  assert.equal(判定数据状态({ 已连接: true, 数量: 0 }), '空');
  assert.equal(判定数据状态({ 已连接: true, 数量: 1 }), '就绪');
});

test('手机状态_每种状态都有文案键_就绪不占文案', () => {
  assert.equal(状态文案键('加载中', '好友.暂无'), '手机.加载中');
  assert.equal(状态文案键('失败', '好友.暂无'), '手机.加载失败');
  assert.equal(状态文案键('空', '好友.暂无'), '好友.暂无');
  assert.equal(状态文案键('就绪', '好友.暂无'), '');
});

test('手机状态_加载中与失败都可重试', () => {
  assert.equal(状态可重试('失败'), true);
  assert.equal(状态可重试('加载中'), true);
  assert.equal(状态可重试('空'), false);
  assert.equal(状态可重试('就绪'), false);
});

test('手机截断_短文本原样返回', () => {
  assert.equal(截断预览('短消息', 10), '短消息');
  assert.equal(截断预览(' 前后空白 ', 10), '前后空白');
});

test('手机截断_超长文本截断并加省略号', () => {
  const 结果 = 截断预览('一二三四五六七八九十', 4);
  assert.equal(结果, '一二三四…');
  assert.equal(截断预览('abcde', 5), 'abcde');
});

test('手机截断_非字符串与非法字数有兜底', () => {
  assert.equal(截断预览(undefined), '');
  assert.equal(截断预览(42), '');
  assert.equal(截断预览('abcdef', 0), 'a…');
});

test('手机网格_窄屏至少一列_宽度越大列越多', () => {
  assert.equal(应用网格列数(0), 1);
  assert.equal(应用网格列数(-100), 1);
  assert.equal(应用网格列数(292), 2);
  assert.equal(应用网格列数(390), 3);
  assert.equal(应用网格列数(Number.NaN), 1);
});

test('手机应用表_十三个应用编号唯一', () => {
  const 列表 = new 手机应用注册表().列表();
  assert.equal(列表.length, 13);
  const 编号 = 列表.map(应用 => 应用.编号);
  assert.equal(new Set(编号).size, 13);
});

test('手机应用表_每个应用都有标题与摘要键', () => {
  for (const 应用 of new 手机应用注册表().列表()) {
    assert.ok(应用.标题键.length > 0, 应用.编号);
    assert.ok(应用.摘要键.length > 0, 应用.编号);
    assert.ok(应用.标题键.includes('.') || 应用.标题键 === '好友' || 应用.标题键 === '银行', 应用.编号);
  }
});

test('手机新闻_条目都有标题与正文键', () => {
  assert.ok(资讯条目.length >= 2);
  for (const 条目 of 资讯条目) {
    assert.ok(条目.标题键.length > 0, 条目.编号);
    assert.ok(条目.正文键.length > 0, 条目.编号);
  }
});

test('手机页面栈_Esc返回逐层退栈', () => {
  const 栈 = new 手机页面栈();
  栈.打开('news');
  栈.打开('news', 资讯条目[0].编号);
  assert.equal(栈.当前().应用, 'news');
  assert.equal(栈.当前().参数, 资讯条目[0].编号);
  assert.equal(栈.返回(), true);
  assert.equal(栈.当前().参数, undefined);
  assert.equal(栈.返回(), true);
  assert.equal(栈.当前().应用, 'home');
  assert.equal(栈.返回(), false);
});

test('手机页面栈_未命中新闻参数有兜底路径', () => {
  const 栈 = new 手机页面栈();
  栈.打开('news', '不存在的条目');
  assert.equal(栈.当前().应用, 'news');
  assert.equal(栈.当前().参数, '不存在的条目');
});

test('手机页面栈_重复打开同一新闻不叠页', () => {
  const 栈 = new 手机页面栈();
  栈.打开('news', 资讯条目[0].编号);
  const 层数 = 栈.历史().length;
  栈.打开('news', 资讯条目[0].编号);
  assert.equal(栈.历史().length, 层数);
});

test('手机页面栈_打开首页会重置到根', () => {
  const 栈 = new 手机页面栈();
  栈.打开('missions');
  栈.打开('home');
  assert.equal(栈.历史().length, 1);
  assert.equal(栈.当前().应用, 'home');
});
