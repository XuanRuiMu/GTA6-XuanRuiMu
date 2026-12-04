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
    '设置.反馈.撤回被拒.未认证', '设置.反馈.撤回被拒.参数不合法', '设置.反馈.服务不可用',
    '设置.反馈.列表未认证', '设置.反馈.重试用尽'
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

test('反馈列表_只看连接开没开_认证交给服务端裁决', () => {
  assert.equal(列表待发原因(false), '断线');
  assert.equal(列表待发原因(true), null);
});

import { 安装界面模拟, 假元素 } from './测试用界面模拟.js';
import { 挂载意见反馈, 认证重试上限, 认证重试间隔毫秒, 认证重试总时长毫秒, 刷新防抖毫秒, 反馈等待毫秒 } from '../../client/ui/意见反馈.js';

type 假事件 = { data: string };

const 原型 = 假元素.prototype as unknown as Record<string, unknown>;
if (typeof 原型.removeAttribute !== 'function') {
  原型.removeAttribute = function (this: 假元素, 键: string): void { this.属性.delete(键); };
}
if (!('options' in 原型)) {
  Object.defineProperty(原型, 'options', {
    get(this: 假元素): 假元素[] { return this.children.filter(子 => 子.tagName === 'OPTION'); }
  });
}

function 装定时器() {
  const 原设 = globalThis.setTimeout;
  const 原清 = globalThis.clearTimeout;
  let 现在 = 0;
  let 序号 = 0;
  const 队列 = new Map<number, { 函数: () => void; 时刻: number }>();
  globalThis.setTimeout = ((函数: () => void, 毫秒?: number) => {
    序号 += 1;
    队列.set(序号, { 函数, 时刻: 现在 + Math.max(0, Number(毫秒 ?? 0)) });
    return 序号 as unknown as ReturnType<typeof setTimeout>;
  }) as unknown as typeof globalThis.setTimeout;
  globalThis.clearTimeout = ((编号: number) => { 队列.delete(编号); }) as unknown as typeof globalThis.clearTimeout;
  return {
    前进(毫秒: number): void {
      const 终点 = 现在 + 毫秒;
      for (;;) {
        let 最近: { 号: number; 函数: () => void; 时刻: number } | null = null;
        for (const [号, 项] of 队列) {
          if (项.时刻 > 终点) continue;
          if (最近 === null || 项.时刻 < 最近.时刻) 最近 = { 号, 函数: 项.函数, 时刻: 项.时刻 };
        }
        if (最近 === null) break;
        队列.delete(最近.号);
        现在 = 最近.时刻;
        最近.函数();
      }
      现在 = 终点;
    },
    待执行: (): number => 队列.size,
    恢复(): void {
      globalThis.setTimeout = 原设;
      globalThis.clearTimeout = 原清;
    }
  };
}

class 假世界套接字 {
  readyState = 1;
  readonly 送出: string[] = [];
  private readonly 收信者: Array<(事件: 假事件) => void> = [];
  private readonly 关断者: Array<() => void> = [];
  addEventListener(类型: string, 函数: (事件: 假事件) => void): void {
    if (类型 === 'message') this.收信者.push(函数);
    if (类型 === 'close') this.关断者.push(函数 as unknown as () => void);
  }
  removeEventListener(类型: string, 函数: (事件: 假事件) => void): void {
    if (类型 === 'message') {
      const 序 = this.收信者.indexOf(函数);
      if (序 >= 0) this.收信者.splice(序, 1);
    }
    if (类型 === 'close') {
      const 关断 = 函数 as unknown as () => void;
      const 序 = this.关断者.indexOf(关断);
      if (序 >= 0) this.关断者.splice(序, 1);
    }
  }
  send(文本: string): void { this.送出.push(文本); }
  收到(解析: Record<string, unknown>): void { for (const 项 of [...this.收信者]) 项({ data: JSON.stringify(解析) }); }
  关闭(): void {
    this.readyState = 3;
    for (const 项 of [...this.关断者]) 项();
  }
  列表请求数(): number { return this.送出.filter(文本 => 文本.includes('"反馈:列表"')).length; }
}

function 装试验台(初始开着 = true) {
  const 界面 = 安装界面模拟();
  const 钟 = 装定时器();
  const 套接字 = new 假世界套接字();
  if (!初始开着) 套接字.readyState = 3;
  const 发出: string[] = [];
  const 发送端 = {
    socket: 套接字 as unknown as WebSocket,
    发送(类型: string, 载荷: Record<string, unknown>): void {
      发出.push(类型);
      发送端.socket?.send(JSON.stringify({ type: 类型, ...载荷 }));
    }
  };
  const 坏键 = { 值: '' };
  const 控制器 = 挂载意见反馈({
    取文本: (键: string) => { if (键 === 坏键.值) throw new Error('渲染故意炸'); return 中文表[键] ?? 键; },
    订阅语言: () => () => {},
    发送: () => 发送端,
    相册: () => []
  });
  const 取 = (id: string): 假元素 => 控制器.元素().querySelector(id) as unknown as 假元素;
  return {
    钟, 套接字, 发送端, 发出, 坏键, 控制器,
    提示: (): 假元素 => 取('#rz-feedback-list-note'),
    刷新钮: (): 假元素 => 取('#rz-feedback-refresh'),
    换套接字(新: 假世界套接字): void { 发送端.socket = 新 as unknown as WebSocket; },
    收尾(): void { 控制器.销毁(); 钟.恢复(); 界面.恢复(); }
  };
}

test('反馈列表_未认证回执会重试但有次数上限_连接没开直接断线', () => {
  const 台 = 装试验台();
  try {
    assert.deepEqual(台.发出, ['反馈:列表']);
    for (let 次 = 0; 次 < 认证重试上限 + 3; 次 += 1) {
      台.套接字.收到({ type: 'error', code: 'NOT_AUTHENTICATED' });
      台.钟.前进(认证重试间隔毫秒);
    }
    assert.equal(台.发出.length, 1 + 认证重试上限, '未认证重试必须有上限，不许无限重发');
    assert.equal(台.提示().textContent, 中文表['设置.反馈.重试用尽']);
    assert.equal(台.刷新钮().disabled, false, '失败后刷新钮必须可点');
    assert.equal(台.钟.待执行(), 0, '失败后不许留定时器');
  } finally { 台.收尾(); }
  const 关断台 = 装试验台(false);
  try {
    assert.deepEqual(关断台.发出, []);
    assert.equal(关断台.提示().textContent, 中文表['设置.反馈.断线'], '连接没开要直接报断线');
  } finally { 关断台.收尾(); }
});

test('反馈列表_断线后换到重连的套接字继续补发', () => {
  const 台 = 装试验台();
  try {
    assert.equal(台.套接字.列表请求数(), 1);
    台.套接字.关闭();
    const 新套接字 = new 假世界套接字();
    台.换套接字(新套接字);
    台.钟.前进(认证重试间隔毫秒);
    assert.equal(新套接字.列表请求数(), 1, '重连后要在新套接字上补发');
    新套接字.收到({ type: '反馈:列表结果', 记录: [], 未读: 0 });
    assert.equal(台.提示().textContent, 中文表['设置.反馈.空列表']);
    assert.equal(台.刷新钮().disabled, false);
  } finally { 台.收尾(); }
});

test('反馈列表_重试用尽即落失败态_守夜不再被重置', () => {
  const 台 = 装试验台();
  try {
    for (let 次 = 0; 次 < 认证重试上限 + 1; 次 += 1) {
      台.套接字.收到({ type: 'error', code: 'NOT_AUTHENTICATED' });
      台.钟.前进(认证重试间隔毫秒);
    }
    const 用尽后 = 台.发出.length;
    assert.equal(台.提示().textContent, 中文表['设置.反馈.重试用尽']);
    台.钟.前进(反馈等待毫秒 * 4);
    台.套接字.收到({ type: 'error', code: 'NOT_AUTHENTICATED' });
    assert.equal(台.发出.length, 用尽后, '重试用尽后不许再发列表请求');
    assert.equal(台.提示().textContent, 中文表['设置.反馈.重试用尽'], '失败态不许被拉回加载中');
    assert.equal(台.钟.待执行(), 0);
    assert.ok(认证重试间隔毫秒 * 认证重试上限 <= 认证重试总时长毫秒);
  } finally { 台.收尾(); }
});

test('反馈列表_AUTH_FAILED 是终态_只有 NOT_AUTHENTICATED 才重试', () => {
  const 终态台 = 装试验台();
  try {
    终态台.套接字.收到({ type: 'error', code: 'AUTH_FAILED' });
    assert.equal(终态台.提示().textContent, 中文表['设置.反馈.列表未认证']);
    assert.equal(终态台.发出.length, 1, 'AUTH_FAILED 不许重试');
    终态台.钟.前进(30000);
    assert.equal(终态台.发出.length, 1);
    assert.equal(终态台.钟.待执行(), 0);
  } finally { 终态台.收尾(); }
  const 重试台 = 装试验台();
  try {
    重试台.套接字.收到({ type: 'error', code: 'NOT_AUTHENTICATED' });
    assert.equal(重试台.提示().textContent, 中文表['设置.反馈.加载中'], '重试期间保持加载中');
    重试台.钟.前进(认证重试间隔毫秒);
    assert.equal(重试台.发出.length, 2);
    重试台.套接字.收到({ type: '反馈:列表结果', 记录: [], 未读: 0 });
    assert.equal(重试台.提示().textContent, 中文表['设置.反馈.空列表']);
  } finally { 重试台.收尾(); }
});

test('反馈列表_加载中手动刷新只补发一次且不叠加', () => {
  const 台 = 装试验台();
  try {
    assert.equal(台.刷新钮().disabled, false, '加载中刷新钮不许禁用');
    台.刷新钮().click();
    台.刷新钮().click();
    台.刷新钮().click();
    assert.equal(台.发出.length, 2, '防抖窗口内只许补发一次');
    assert.equal(台.钟.待执行(), 2, '守夜与防抖各一个定时器');
    台.钟.前进(刷新防抖毫秒);
    assert.equal(台.钟.待执行(), 1, '防抖到点只剩守夜');
    台.刷新钮().click();
    assert.equal(台.发出.length, 3);
  } finally { 台.收尾(); }
});

test('反馈列表_渲染抛异常也留得住守夜', () => {
  const 台 = 装试验台();
  try {
    台.坏键.值 = '设置.反馈.加载中';
    assert.throws(() => 台.刷新钮().click(), /渲染故意炸/);
    assert.equal(台.钟.待执行() >= 1, true, '抛异常前必须已经挂上守夜');
    台.钟.前进(反馈等待毫秒);
    assert.equal(台.提示().textContent, 中文表['设置.反馈.断线'], '守夜到点要落失败态');
    assert.equal(台.刷新钮().disabled, false);
  } finally { 台.收尾(); }
});

test('反馈列表_重试与防抖参数都在合理区间且新文案双语齐全', () => {
  assert.ok(认证重试上限 >= 3 && 认证重试上限 <= 4, `重试上限 ${认证重试上限} 不在 3~4`);
  assert.equal(认证重试间隔毫秒 * 认证重试上限 <= 认证重试总时长毫秒, true);
  assert.ok(刷新防抖毫秒 > 0 && 刷新防抖毫秒 < 反馈等待毫秒);
  for (const 键 of ['设置.反馈.列表未认证', '设置.反馈.重试用尽']) {
    assert.equal(typeof 中文表[键], 'string', `缺少中文：${键}`);
    assert.equal(typeof 英文表[键], 'string', `缺少英文：${键}`);
    assert.notEqual(中文表[键], 键);
    assert.notEqual(英文表[键], 键);
  }
});

test('反馈列表_世界已发会话令牌就不必靠握手消息', async () => {
  const { 世界已认证 } = await import('../../client/ui/意见反馈.js');
  assert.equal(世界已认证(null), false);
  assert.equal(世界已认证({ 发送: () => {}, socket: null }), false);
  assert.equal(世界已认证({ 发送: () => {}, 会话令牌: '' }), false);
  assert.equal(世界已认证({ 发送: () => {}, 会话令牌: null }), false);
  assert.equal(世界已认证({ 发送: () => {}, 会话令牌: 'abc' }), true);
});
