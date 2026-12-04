import assert from 'node:assert/strict';
import test from 'node:test';

const {
  反馈类别表, 反馈正文最长, 反馈联系最长, 可提交反馈, 反馈字数, 规范化反馈正文, 规范化联系,
  画面合法, 生成反馈载荷, 失败文案键, 剩余秒数, 解析相册
} = await import('../../client/ui/意见反馈.js');
const { 设置标签定义 } = await import('../../client/ui/设置与引导.js');
const 中文模块 = await import('../../client/locales/zh-CN.js');
const 英文模块 = await import('../../client/locales/en-US.js');
const 中文表: Record<string, string> = 中文模块.文本;
const 英文表: Record<string, string> = 英文模块.文本;

test('反馈类别_三类齐全且两种语言都有文案', () => {
  assert.deepEqual(反馈类别表.map(项 => 项.值), ['缺陷', '建议', '其他']);
  for (const 项 of 反馈类别表) {
    assert.notEqual(中文表[项.标题键], undefined, `缺少中文：${项.标题键}`);
    assert.notEqual(英文表[项.标题键], undefined, `缺少英文：${项.标题键}`);
    assert.notEqual(中文表[项.标题键], 项.标题键);
    assert.notEqual(英文表[项.标题键], 项.标题键);
  }
});

test('反馈文案_中英键集合一致且没有落回键名', () => {
  const 中文键 = Object.keys(中文表).filter(键 => 键.startsWith('设置.反馈.'));
  const 英文键 = Object.keys(英文表).filter(键 => 键.startsWith('设置.反馈.'));
  assert.deepEqual([...中文键].sort(), [...英文键].sort());
  assert.ok(中文键.length >= 20, `反馈文案过少：${中文键.length}`);
  for (const 键 of 中文键) {
    assert.notEqual(中文表[键], 键);
    assert.notEqual(英文表[键], 键);
    assert.ok(String(中文表[键]).trim().length > 0);
    assert.ok(String(英文表[键]).trim().length > 0);
  }
});

test('反馈页签_排在账号之后关于之前且可翻译', () => {
  const 编号们 = 设置标签定义.map(定义 => 定义.编号);
  assert.deepEqual(编号们, ['显示', '画面', '音量', '控制', '游戏', '无障碍', '账号', '反馈', '关于']);
  const 定义 = 设置标签定义.find(项 => 项.编号 === '反馈');
  assert.ok(定义);
  assert.notEqual(中文表[定义!.标题键], undefined);
  assert.notEqual(英文表[定义!.标题键], undefined);
});

test('反馈正文_去掉控制字符与零宽字符并按码位计数', () => {
  assert.equal(规范化反馈正文('正常文本'), '正常文本');
  assert.equal(规范化反馈正文('带\u0000控制\u200b字符\ufeff'), '带控制字符');
  assert.equal(规范化反馈正文(123), '');
  assert.equal(反馈字数('中文四个'), 4);
  assert.equal(反馈字数('😀😀'), 2);
  assert.equal(反馈字数(undefined), 0);
});

test('反馈可提交_空正文与超长都不行', () => {
  assert.equal(可提交反馈('缺陷', ''), false);
  assert.equal(可提交反馈('缺陷', '   '), false);
  assert.equal(可提交反馈('缺陷', '一'), true);
  assert.equal(可提交反馈('建议', 'a'.repeat(反馈正文最长)), true);
  assert.equal(可提交反馈('建议', 'a'.repeat(反馈正文最长 + 1)), false);
  assert.equal(可提交反馈('不存在', '正文'), false);
  assert.equal(可提交反馈(null, '正文'), false);
});

test('反馈联系方式_去换行并截到上限', () => {
  assert.equal(规范化联系('  a@b.c \n'), 'a@b.c');
  assert.equal(规范化联系('x'.repeat(反馈联系最长 + 20)).length, 反馈联系最长);
  assert.equal(规范化联系(undefined), '');
});

test('反馈画面_只接受短标识', () => {
  assert.equal(画面合法('550e8400-e29b-41d4-a716-446655440000'), true);
  assert.equal(画面合法(''), false);
  assert.equal(画面合法('含 空格'), false);
  assert.equal(画面合法('x'.repeat(65)), false);
  assert.equal(画面合法(null), false);
});

test('反馈载荷_必填校验与可选字段裁剪', () => {
  const 甲 = 生成反馈载荷('缺陷', '  场景里卡住了  ', '  ', '', 1700000000000);
  assert.deepEqual(甲, { 类别: '缺陷', 正文: '场景里卡住了', 客户端时间: 1700000000000 });
  const 乙 = 生成反馈载荷('建议', '加个天气', 'a@b.c', 'shot-1', 1700000000001);
  assert.deepEqual(乙, { 类别: '建议', 正文: '加个天气', 联系: 'a@b.c', 画面: 'shot-1', 客户端时间: 1700000000001 });
  assert.equal(生成反馈载荷('缺陷', '   ', '', '', 1700000000002), null);
  assert.equal(生成反馈载荷('其它类', '正文', '', '', 1700000000003), null);
});

test('反馈失败文案_参数限流断线未认证各自分开', () => {
  assert.equal(失败文案键('反馈过于频繁', false), '设置.反馈.限流');
  assert.equal(失败文案键('反馈字段不合法', true), '设置.反馈.限流');
  assert.equal(失败文案键('未认证', false), '设置.反馈.未认证');
  assert.equal(失败文案键('断线', false), '设置.反馈.断线');
  assert.equal(失败文案键('AUTH_UPSTREAM_UNAVAILABLE', false), '设置.反馈.参数错误');
  for (const 键 of ['设置.反馈.限流', '设置.反馈.未认证', '设置.反馈.断线', '设置.反馈.参数错误']) {
    assert.notEqual(中文表[键], undefined);
    assert.notEqual(英文表[键], undefined);
  }
  assert.notEqual(中文表['设置.反馈.秒后重试'], undefined);
  assert.ok(中文表['设置.反馈.秒后重试'].includes('{秒}'));
  assert.ok(英文表['设置.反馈.秒后重试'].includes('{秒}'));
});

test('反馈剩余秒_向上取整且非法值归零', () => {
  assert.equal(剩余秒数(1), 1);
  assert.equal(剩余秒数(1200), 2);
  assert.equal(剩余秒数(0), 0);
  assert.equal(剩余秒数(-5), 0);
  assert.equal(剩余秒数(Number.NaN), 0);
  assert.equal(剩余秒数('abc'), 0);
});

test('反馈相册_坏数据归空且按时间倒序只留合法标识', () => {
  assert.deepEqual(解析相册(''), []);
  assert.deepEqual(解析相册('不是 JSON'), []);
  assert.deepEqual(解析相册('{"id":"x"}'), []);
  const 原文 = JSON.stringify([
    { id: 'a', image: 'data:image/jpeg;base64,AA', createdAt: 1 },
    { id: 'b', image: 'data:image/jpeg;base64,BB', createdAt: 3 },
    { id: '含 空格', image: 'data:image/jpeg;base64,CC', createdAt: 2 },
    { image: 'data:image/jpeg;base64,DD', createdAt: 4 },
    null,
    '字符串'
  ]);
  assert.deepEqual(解析相册(原文).map(项 => 项.id), ['b', 'a']);
});

const { 状态文案键, 撤回失败文案键, 反馈时间文本, 类别文案键 } = await import('../../client/ui/意见反馈.js');

test('反馈列表_新增文案两套语言齐全且占位符一致', () => {
  const 键们 = [
    '设置.反馈.列表标题', '设置.反馈.刷新', '设置.反馈.加载中', '设置.反馈.加载失败', '设置.反馈.空列表',
    '设置.反馈.未读', '设置.反馈.新回复', '设置.反馈.管理员回复', '设置.反馈.撤回', '设置.反馈.撤回中',
    '设置.反馈.状态.已收到', '设置.反馈.状态.处理中', '设置.反馈.状态.已回复', '设置.反馈.状态.已撤回', '设置.反馈.状态.已关闭',
    '设置.反馈.撤回被拒.不存在', '设置.反馈.撤回被拒.已处理', '设置.反馈.撤回被拒.频繁',
    '设置.反馈.撤回被拒.未认证', '设置.反馈.撤回被拒.参数不合法', '设置.反馈.服务不可用'
  ];
  for (const 键 of 键们) {
    assert.equal(typeof 中文表[键], 'string', `缺少中文：${键}`);
    assert.equal(typeof 英文表[键], 'string', `缺少英文：${键}`);
    assert.notEqual(中文表[键], 键);
    assert.notEqual(英文表[键], 键);
    assert.ok(中文表[键].trim().length > 0);
    assert.ok(英文表[键].trim().length > 0);
  }
  assert.ok(中文表['设置.反馈.未读'].includes('{数}'));
  assert.ok(英文表['设置.反馈.未读'].includes('{数}'));
});

test('反馈状态文案_四种状态都映射到既有键', () => {
  for (const 状态 of ['已收到', '处理中', '已回复', '已撤回', '已关闭'] as const) {
    const 键 = 状态文案键(状态);
    assert.equal(键, `设置.反馈.状态.${状态}`);
    assert.notEqual(中文表[键], undefined);
    assert.notEqual(英文表[键], undefined);
  }
});

test('反馈类别文案_三种类别都映射到既有键', () => {
  for (const 项 of 反馈类别表) assert.equal(类别文案键(项.值), 项.标题键);
});

test('反馈撤回失败文案_服务端四种原因各有对应文案', () => {
  assert.equal(撤回失败文案键('反馈已处理'), '设置.反馈.撤回被拒.已处理');
  assert.equal(撤回失败文案键('反馈不存在'), '设置.反馈.撤回被拒.不存在');
  assert.equal(撤回失败文案键('反馈过于频繁'), '设置.反馈.撤回被拒.频繁');
  assert.equal(撤回失败文案键('未认证'), '设置.反馈.撤回被拒.未认证');
  assert.equal(撤回失败文案键('随便什么'), '设置.反馈.撤回被拒.参数不合法');
  for (const 键 of ['设置.反馈.撤回被拒.已处理', '设置.反馈.撤回被拒.不存在', '设置.反馈.撤回被拒.频繁', '设置.反馈.撤回被拒.未认证', '设置.反馈.撤回被拒.参数不合法']) {
    assert.notEqual(中文表[键], undefined);
    assert.notEqual(英文表[键], undefined);
  }
});

test('反馈时间文本_坏时间回空字符串且好时间可读', () => {
  assert.equal(反馈时间文本(Number.NaN), '');
  assert.equal(反馈时间文本(-1), '');
  assert.equal(反馈时间文本(Number.POSITIVE_INFINITY), '');
  const 文本 = 反馈时间文本(1767225600000, 'zh-CN');
  assert.ok(文本.length > 0);
  assert.equal(文本.includes('{'), false);
  assert.equal(反馈时间文本(1767225600000, 'bad-locale').length > 0, true);
});

const { 列表待发原因 } = await import('../../client/ui/意见反馈.js');

test('反馈列表_连接没开先报断线_握手未完成就等认证', () => {
  assert.equal(列表待发原因(false, false), '断线');
  assert.equal(列表待发原因(true, false), '断线');
  assert.equal(列表待发原因(false, true), '等待认证');
  assert.equal(列表待发原因(true, true), null);
});

test('反馈列表_源码里先等welcome再发请求_连接关断要重置认证', async () => {
  const { readFileSync } = await import('node:fs');
  const 源 = readFileSync(new URL('../../client/ui/意见反馈.ts', import.meta.url), 'utf8');
  assert.ok(源.includes("if (待发 === '等待认证') {"), '握手未完成时走等待分支');
  assert.ok(源.includes('待发列表 = true;'), '握手未完成时只排队，不立刻发');
  assert.ok(源.includes("if (解析.type === 'welcome' || 解析.type === 'snapshot')"), '要能从 welcome 与快照认出认证完成');
  assert.ok(源.includes('if (待发列表 && 列表阶段 === \'加载中\') 发列表请求()'), '认证完成后要补发排队中的列表请求');
  assert.ok(源.includes('已看到认证 = false;'), '连接关断要清掉认证');
  assert.ok(源.includes('待发列表 = false;'), '整体销毁时要清掉排队');
  assert.ok(源.includes("待发列表 = 列表阶段 === '加载中';"), '连接关断时若正在加载，要留成排队等重连后补发');
});

test('反馈列表_等认证时每1.5秒重挂一次_换到重连后的套接字', async () => {
  const { readFileSync } = await import('node:fs');
  const 源 = readFileSync(new URL('../../client/ui/意见反馈.ts', import.meta.url), 'utf8');
  assert.ok(源.includes('等认证定时器 = setTimeout(() => { 等认证定时器 = null; if (待发列表 && 列表阶段 === \'加载中\') 发列表请求(); }, 1500)'), '等认证期间要定时重试，才能挂上重连后的新套接字');
  assert.ok(源.includes('停等认证();'), '销毁时要停掉等认证定时器');
});

test('反馈列表_世界已发会话令牌就不必靠握手消息', async () => {
  const { 世界已认证 } = await import('../../client/ui/意见反馈.js');
  assert.equal(世界已认证(null), false);
  assert.equal(世界已认证({ 发送: () => {}, socket: null }), false);
  assert.equal(世界已认证({ 发送: () => {}, 会话令牌: '' }), false);
  assert.equal(世界已认证({ 发送: () => {}, 会话令牌: null }), false);
  assert.equal(世界已认证({ 发送: () => {}, 会话令牌: 'abc' }), true);
});
