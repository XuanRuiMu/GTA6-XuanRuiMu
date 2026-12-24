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

test('手机应用表_十七个应用编号唯一', () => {
  const 列表 = new 手机应用注册表().列表();
  assert.equal(列表.length, 17);
  const 编号 = 列表.map(应用 => 应用.编号);
  assert.equal(new Set(编号).size, 17);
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

import {
  壁纸列表, 默认手机壳设置, 规整手机壳设置, 计算亮度值, 计算音量值, 亮度遮罩透明度,
  判定玻璃模式, 判定手势, 最近应用更新, 最近应用移除, 判定灵动岛, 锁屏时间文本, 锁屏日期文本, 主题解析,
  手机壳存储键
} from '../../client/phone/壳逻辑.js';
import { 文本 as 中文壳文案 } from '../../client/locales/zh-CN.js';
import { 文本 as 英文壳文案 } from '../../client/locales/en-US.js';
import { 取壁纸调色, 壁纸亮底 } from '../../client/phone/壁纸.js';

test('壳设置_默认锁屏开启且规整非法值回落默认', () => {
  assert.equal(手机壳存储键, 'leonida.phone.shell');
  assert.equal(默认手机壳设置.锁屏, true);
  assert.equal(默认手机壳设置.壁纸, 'liquid');
  assert.equal(默认手机壳设置.主题, '自动');
  assert.equal(默认手机壳设置.少玻璃, false);
  assert.equal(默认手机壳设置.亮度, 100);
  assert.equal(默认手机壳设置.音量, 0.5);
  assert.equal(默认手机壳设置.手电筒, false);
  assert.deepEqual(规整手机壳设置(null), 默认手机壳设置);
  assert.deepEqual(规整手机壳设置({ 锁屏: 'yes', 壁纸: '不存在', 主题: '花哨', 少玻璃: 1, 亮度: 'x', 音量: 9, 手电筒: 'on' }), 默认手机壳设置);
  const 合法 = 规整手机壳设置({ 锁屏: false, 壁纸: 'sunset', 主题: '浅色', 少玻璃: true, 亮度: 55, 音量: 0.8, 手电筒: true });
  assert.deepEqual(合法, { 锁屏: false, 壁纸: 'sunset', 主题: '浅色', 少玻璃: true, 亮度: 55, 音量: 0.8, 手电筒: true });
});

test('壳设置_亮度音量夹紧且遮罩随亮度变淡', () => {
  assert.equal(计算亮度值(undefined), 100);
  assert.equal(计算亮度值(10), 30);
  assert.equal(计算亮度值(250), 100);
  assert.equal(计算亮度值(62.6), 63);
  assert.equal(计算音量值(-1), 0);
  assert.equal(计算音量值(2), 1);
  assert.equal(计算音量值(Number.NaN), 0.5);
  assert.equal(亮度遮罩透明度(100), 0);
  assert.ok(亮度遮罩透明度(30) > 亮度遮罩透明度(70));
  assert.ok(亮度遮罩透明度(30) <= 0.7);
});

test('玻璃模式_仅高画质非减少动效不少玻璃且支持滤镜才全量', () => {
  assert.equal(判定玻璃模式({ 画质: 'high', 减少动效: false, 少玻璃: false, 支持滤镜: true }), 'full');
  assert.equal(判定玻璃模式({ 画质: 'medium', 减少动效: false, 少玻璃: false, 支持滤镜: true }), 'lite');
  assert.equal(判定玻璃模式({ 画质: 'low', 减少动效: false, 少玻璃: false, 支持滤镜: true }), 'lite');
  assert.equal(判定玻璃模式({ 画质: 'high', 减少动效: true, 少玻璃: false, 支持滤镜: true }), 'lite');
  assert.equal(判定玻璃模式({ 画质: 'high', 减少动效: false, 少玻璃: true, 支持滤镜: true }), 'lite');
  assert.equal(判定玻璃模式({ 画质: 'high', 减少动效: false, 少玻璃: false, 支持滤镜: false }), 'lite');
  assert.equal(判定玻璃模式({}), 'lite');
});

test('手势_锁屏上滑解锁_浮层下滑关闭', () => {
  const 基 = { dx: 0, dy: 0, 起点X: 200, 起点Y: 500, 宽: 393, 高: 852, 锁屏: true, 浮层: '无' as const, 在应用: false };
  assert.equal(判定手势({ ...基, dy: -80 }), '解锁');
  assert.equal(判定手势({ ...基, dy: 80 }), '无');
  assert.equal(判定手势({ ...基, 锁屏: false, 浮层: '控制中心', dy: 90 }), '关闭浮层');
  assert.equal(判定手势({ ...基, 锁屏: false, 浮层: '通知中心', dy: 90 }), '关闭浮层');
  assert.equal(判定手势({ ...基, 锁屏: false, 浮层: '控制中心', dy: -90 }), '无');
});

test('手势_顶部左右下拉_底部上滑回主屏_边缘右滑返回', () => {
  const 基 = { dx: 0, dy: 0, 起点X: 200, 起点Y: 400, 宽: 393, 高: 852, 锁屏: false, 浮层: '无' as const, 在应用: false };
  assert.equal(判定手势({ ...基, 起点X: 80, 起点Y: 20, dy: 90 }), '打开通知中心');
  assert.equal(判定手势({ ...基, 起点X: 320, 起点Y: 20, dy: 90 }), '打开控制中心');
  assert.equal(判定手势({ ...基, 起点Y: 820, dy: -90, 在应用: true }), '回主屏');
  assert.equal(判定手势({ ...基, 起点Y: 820, dy: -90, 在应用: false }), '切换器');
  assert.equal(判定手势({ ...基, 起点X: 10, 起点Y: 420, dx: 90, 在应用: true }), '返回');
  assert.equal(判定手势({ ...基, 起点X: 10, 起点Y: 420, dx: 90, 在应用: false }), '无');
  assert.equal(判定手势({ ...基, 起点Y: 400, dy: -90 }), '无');
});

test('最近应用_去重置顶并限制上限', () => {
  assert.deepEqual(最近应用更新([], 'bank'), ['bank']);
  assert.deepEqual(最近应用更新(['bank', 'map'], 'map'), ['map', 'bank']);
  assert.deepEqual(最近应用更新(['a', 'b', 'c'], 'd', 3), ['d', 'a', 'b']);
  assert.deepEqual(最近应用移除(['a', 'b'], 'a'), ['b']);
  assert.deepEqual(最近应用移除(['a', 'b'], 'x'), ['a', 'b']);
});

test('灵动岛_来电优先于音量电台与通知', () => {
  assert.equal(判定灵动岛({}).种类, '空闲');
  assert.equal(判定灵动岛({ 通知数: 3 }).种类, '通知');
  assert.equal(判定灵动岛({ 通知数: 3, 电台: { 台标: 'Vice FM', 曲目: 'Neon' } }).种类, '电台');
  assert.equal(判定灵动岛({ 电台: { 台标: 'Vice FM', 曲目: 'Neon' }, 音量调节: 0.6 }).种类, '音量');
  const 来电 = 判定灵动岛({ 来电: { 名称: '卡尔', 状态: '来电' }, 电台: { 台标: 'Vice FM', 曲目: 'Neon' } });
  assert.equal(来电.种类, '来电');
  assert.equal(来电.主文本, '卡尔');
  const 电台 = 判定灵动岛({ 电台: { 台标: 'Vice FM', 曲目: 'Neon' } });
  assert.equal(电台.主文本, 'Vice FM');
  assert.equal(电台.副文本, 'Neon');
  assert.equal(判定灵动岛({ 音量调节: 0.6 }).主文本, '60');
});

test('壁纸_六套唯一且都有中英名称键', () => {
  assert.equal(壁纸列表.length, 6);
  assert.equal(new Set(壁纸列表.map(项 => 项.编号)).size, 6);
  const 中文表 = 中文壳文案 as Record<string, string>;
  const 英文表 = 英文壳文案 as Record<string, string>;
  for (const 项 of 壁纸列表) {
    assert.ok(项.名称键.startsWith('手机.壳.壁纸.'));
    assert.ok(中文表[项.名称键] && 英文表[项.名称键], 项.名称键);
  }
});

test('锁屏时间_跟随游戏时钟且非法值回落零点', () => {
  assert.equal(锁屏时间文本(0), '00:00');
  assert.equal(锁屏时间文本(8 * 60 + 5), '08:05');
  assert.equal(锁屏时间文本(undefined), '00:00');
  assert.equal(锁屏时间文本(Number.NaN), '00:00');
});

test('锁屏日期_中英文本都包含日期', () => {
  const 日期 = new Date(2026, 11, 22, 10, 30);
  const 中 = 锁屏日期文本(日期, 'zh-CN');
  const 英 = 锁屏日期文本(日期, 'en-US');
  assert.ok(中.includes('22') && 中.includes('12'));
  assert.ok(英.includes('22') && 英.includes('December'));
});

test('主题解析_自动跟随游戏主题_显式覆盖', () => {
  assert.equal(主题解析('深色', 'light'), 'dark');
  assert.equal(主题解析('浅色', 'dark'), 'light');
  assert.equal(主题解析('自动', 'light'), 'light');
  assert.equal(主题解析('自动', 'dark'), 'dark');
  assert.equal(主题解析('自动', undefined, true), 'dark');
  assert.equal(主题解析('自动', undefined, false), 'light');
});

test('壁纸_明暗变体覆盖全部组合且亮底判定跟随壁纸', () => {
  for (const 项 of 壁纸列表) {
    const 暗 = 取壁纸调色(项.编号, 'dark');
    const 亮 = 取壁纸调色(项.编号, 'light');
    if (项.编号 === 'pearl') {
      assert.equal(壁纸亮底(项.编号, 'dark'), true, '深色主题下珍珠仍是亮墙');
      assert.equal(壁纸亮底(项.编号, 'light'), true);
      assert.equal(亮, 暗, '珍珠只有浅色版');
    } else {
      assert.equal(壁纸亮底(项.编号, 'dark'), false, `深色主题下 ${项.编号} 应是暗墙`);
      assert.equal(壁纸亮底(项.编号, 'light'), true, `浅色主题下 ${项.编号} 应是亮墙`);
      assert.notEqual(亮, 暗, `${项.编号} 必须有浅色版`);
      assert.notEqual(亮.底[0], 暗.底[0], `${项.编号} 浅色版底色必须不同`);
    }
  }
  assert.equal(壁纸亮底('liquid', 'dark'), false);
  assert.equal(壁纸亮底('liquid', 'light'), true);
  assert.equal(壁纸亮底('pearl', 'dark'), true);
});
