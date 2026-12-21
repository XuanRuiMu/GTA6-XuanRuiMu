import '../测试引导.js';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import WebSocket from 'ws';
import { 创建应用 } from '../../server/网络/世界服务.js';
import type { 账号验证结果 } from '../../server/persistence/账号桥接.js';
import { 世界房间 } from '../../server/world/世界房间.js';
import { 协议版本, 兼容协议版本, 协议兼容, 解析客户端消息 } from '../../shared/protocol/消息协议.js';
import type { 反馈记录 } from '../../shared/domain/反馈领域.js';
import { 反馈类别表, 反馈正文最长, 反馈联系最长, 反馈间隔毫秒, 反馈每日上限, 校验反馈 } from '../../shared/domain/反馈领域.js';

const 用户甲 = '11111111-1111-4111-8111-111111111111';
const 用户乙 = '22222222-2222-4222-8222-222222222222';
type 消息 = Record<string, any>;

function 假桥(用户们: readonly string[] = [用户甲]) {
  const 反馈: 反馈记录[] = [];
  return {
    反馈,
    async 验证(token: string): Promise<账号验证结果> { return 用户们.includes(token) ? { ok: true, 用户: { id: token, name: '测试玩家' } } : { ok: false, 原因: '令牌无效' }; },
    async 读取存档() { return null; },
    async 保存存档() {},
    async 查资料() { return null; },
    async 查好友() { return []; },
    async 保存签名() {},
    async 是好友(a: string, b: string) { return a === b; },
    async 保存反馈(记录: 反馈记录) { 反馈.push(记录); },
    关闭() {},
  };
}

function 建房间(选项: { 现在: () => number; 日志?: Array<Record<string, unknown>> }) {
  const 日志: Array<Record<string, unknown>> = 选项.日志 ?? [];
  const 房间 = new 世界房间('leonida-1', 选项.现在, () => 0.5, (级别, 事件, 细节) => { 日志.push({ 级别, 事件, ...(细节 ?? {}) }); }, () => 0);
  return { 房间, 日志 };
}

async function 启动(选项: { 现在: () => number; 桥?: ReturnType<typeof 假桥>; 日志?: Array<Record<string, unknown>> } ) {
  const 桥 = 选项.桥 ?? 假桥();
  const { 房间, 日志 } = 建房间({ 现在: 选项.现在, ...(选项.日志 ? { 日志: 选项.日志 } : {}) });
  const instance = 创建应用({ 桥, 房间 });
  await new Promise<void>(ok => instance.server.listen(0, '127.0.0.1', ok));
  return { instance, port: (instance.server.address() as { port: number }).port, 桥, 房间, 日志 };
}

function 建连接(port: number, 用户: string = 用户甲, 版本: number = 协议版本): Promise<{ ws: WebSocket; messages: 消息[]; next: (类型?: string) => Promise<消息> }> {
  return new Promise((resolve, reject) => {
    const ws = new WebSocket(`ws://127.0.0.1:${port}/world`);
    const messages: 消息[] = [];
    const next = (类型?: string) => new Promise<消息>((ok, fail) => {
      const timer = setTimeout(() => fail(new Error('timeout')), 2000);
      const poll = () => {
        const 位置 = messages.findIndex(项 => 项.type !== 'snapshot' && (类型 === undefined || 项.type === 类型));
        if (位置 >= 0) { clearTimeout(timer); ok(messages.splice(位置, 1)[0]!); return; }
        setTimeout(poll, 20);
      };
      poll();
    });
    ws.on('message', raw => messages.push(JSON.parse(String(raw))));
    ws.on('open', () => { ws.send(JSON.stringify({ type: 'hello', token: 用户, 协议版本: 版本 })); resolve({ ws, messages, next }); });
    ws.on('error', reject);
  });
}

async function 关闭(实例: { instance: ReturnType<typeof 创建应用>; ws?: WebSocket }): Promise<void> {
  if (实例.ws) 实例.ws.close();
  实例.instance.关闭();
  await new Promise<void>(ok => 实例.instance.server.close(() => ok()));
}

function 提交(ws: WebSocket, 载荷: Record<string, unknown>): void {
  ws.send(JSON.stringify({ type: '反馈:提交', 客户端时间: 1000, ...载荷 }));
}

test('反馈_合法提交_编号按服务端时钟生成并原样落库', async () => {
  const 现在 = 1767225600000;
  const 服务器 = await 启动({ 现在: () => 现在 });
  const { ws, next } = await 建连接(服务器.port);
  try {
    assert.equal((await next()).type, 'welcome');
    提交(ws, { 类别: '建议', 正文: '  希望夜里下霓虹雨  ', 联系: 'qq:123456', 画面: 'shot-01', 客户端时间: 777, 用户id: 用户乙, actorId: 用户乙 });
    const 回执 = await next();
    assert.equal(回执.type, '反馈:已收');
    assert.match(回执.编号, /^fk_\d+_\d+$/);
    assert.equal(回执.状态, '已收到');
    assert.equal(回执.时间, 现在);
    assert.equal(服务器.桥.反馈.length, 1);
    const 记录 = 服务器.桥.反馈[0]!;
    assert.equal(记录.编号, 回执.编号);
    assert.equal(记录.用户id, 用户甲);
    assert.equal(记录.类别, '建议');
    assert.equal(记录.正文, '希望夜里下霓虹雨');
    assert.equal(记录.联系, 'qq:123456');
    assert.equal(记录.画面, 'shot-01');
    assert.equal(记录.客户端时间, 777);
    assert.equal(记录.服务器时间, 现在);
    assert.equal(记录.状态, '已收到');
  } finally { await 关闭({ instance: 服务器.instance, ws }); }
});

test('反馈_类别越界_整体拒绝且不写库', async () => {
  const 服务器 = await 启动({ 现在: () => 1767225600000 });
  const { ws, next } = await 建连接(服务器.port);
  try {
    await next();
    提交(ws, { 类别: '广告', 正文: '买号' });
    const 拒绝 = await next();
    assert.equal(拒绝.type, 'action:rejected');
    assert.equal(拒绝.code, '反馈字段不合法');
    assert.equal(拒绝.action, '反馈:提交');
    assert.equal(服务器.桥.反馈.length, 0);
  } finally { await 关闭({ instance: 服务器.instance, ws }); }
});

test('反馈_正文只有空白_整体拒绝且不写库', async () => {
  const 服务器 = await 启动({ 现在: () => 1767225600000 });
  const { ws, next } = await 建连接(服务器.port);
  try {
    await next();
    提交(ws, { 类别: '缺陷', 正文: '   \n\t  ' });
    const 拒绝 = await next();
    assert.equal(拒绝.code, '反馈字段不合法');
    assert.equal(服务器.桥.反馈.length, 0);
  } finally { await 关闭({ instance: 服务器.instance, ws }); }
});

test('反馈_正文超过两千字_整体拒绝且不写库', async () => {
  const 服务器 = await 启动({ 现在: () => 1767225600000 });
  const { ws, next } = await 建连接(服务器.port);
  try {
    await next();
    assert.equal(校验反馈({ 类别: '缺陷', 正文: 'x'.repeat(反馈正文最长), 客户端时间: 1 }).ok, true);
    提交(ws, { 类别: '缺陷', 正文: 'x'.repeat(反馈正文最长 + 1) });
    const 拒绝 = await next();
    assert.equal(拒绝.code, '反馈字段不合法');
    assert.equal(服务器.桥.反馈.length, 0);
  } finally { await 关闭({ instance: 服务器.instance, ws }); }
});

test('反馈_联系超长_整体拒绝且不写库', async () => {
  const 服务器 = await 启动({ 现在: () => 1767225600000 });
  const { ws, next } = await 建连接(服务器.port);
  try {
    await next();
    提交(ws, { 类别: '其他', 正文: '想提个联系方式', 联系: 'a'.repeat(反馈联系最长 + 1) });
    const 拒绝 = await next();
    assert.equal(拒绝.code, '反馈字段不合法');
    assert.equal(服务器.桥.反馈.length, 0);
  } finally { await 关闭({ instance: 服务器.instance, ws }); }
});

test('反馈_画面含非法字符_整体拒绝且不写库', async () => {
  const 服务器 = await 启动({ 现在: () => 1767225600000 });
  const { ws, next } = await 建连接(服务器.port);
  try {
    await next();
    提交(ws, { 类别: '缺陷', 正文: '截图编号里混进了控制字符', 画面: 'shot\u0001-02' });
    const 拒绝 = await next();
    assert.equal(拒绝.code, '反馈字段不合法');
    assert.equal(服务器.桥.反馈.length, 0);
  } finally { await 关闭({ instance: 服务器.instance, ws }); }
});

test('反馈_六十秒内第二条_回反馈过于频繁并给剩余毫秒', async () => {
  let 现在 = 1767225600000;
  const 服务器 = await 启动({ 现在: () => 现在 });
  const { ws, next } = await 建连接(服务器.port);
  try {
    await next();
    提交(ws, { 类别: '建议', 正文: '第一条' });
    assert.equal((await next()).type, '反馈:已收');
    现在 += 10000;
    提交(ws, { 类别: '建议', 正文: '第二条' });
    const 拒绝 = await next();
    assert.equal(拒绝.code, '反馈过于频繁');
    assert.equal(拒绝.剩余毫秒, 反馈间隔毫秒 - 10000);
    assert.equal(服务器.桥.反馈.length, 1);
    现在 += 反馈间隔毫秒 - 10000;
    提交(ws, { 类别: '建议', 正文: '等够了再来一条' });
    const 回执 = await next();
    assert.equal(回执.type, '反馈:已收');
    assert.equal(服务器.桥.反馈.length, 2);
  } finally { await 关闭({ instance: 服务器.instance, ws }); }
});

test('反馈_二十四小时第二十一条_回反馈过于频繁且不覆盖限额', async () => {
  let 现在 = 1767225600000;
  const 服务器 = await 启动({ 现在: () => 现在 });
  const 首条 = 现在;
  const { ws, next } = await 建连接(服务器.port);
  try {
    await next();
    for (let 次数 = 1; 次数 <= 反馈每日上限; 次数++) {
      提交(ws, { 类别: '建议', 正文: `第 ${次数} 条` });
      assert.equal((await next()).type, '反馈:已收');
      if (次数 < 反馈每日上限) 现在 += 反馈间隔毫秒 + 1000;
    }
    assert.equal(服务器.桥.反馈.length, 反馈每日上限);
    现在 += 反馈间隔毫秒 + 1000;
    提交(ws, { 类别: '建议', 正文: '第二十一条' });
    const 拒绝 = await next();
    assert.equal(拒绝.code, '反馈过于频繁');
    assert.ok(拒绝.剩余毫秒 > 0 && 拒绝.剩余毫秒 <= 24 * 60 * 60 * 1000, `剩余毫秒越界：${拒绝.剩余毫秒}`);
    assert.equal(拒绝.剩余毫秒, 首条 + 24 * 60 * 60 * 1000 - 现在);
    assert.equal(服务器.桥.反馈.length, 反馈每日上限);
  } finally { await 关闭({ instance: 服务器.instance, ws }); }
});

test('反馈_日志不含正文_只记编号类别与长度', async () => {
  const 服务器 = await 启动({ 现在: () => 1767225600000 });
  const { ws, next } = await 建连接(服务器.port);
  try {
    await next();
    const 正文 = Array.from({ length: 反馈正文最长 }, (_, 序号) => 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'[序号 % 26]).join('');
    提交(ws, { 类别: '缺陷', 正文 });
    const 回执 = await next();
    const 日志文本 = JSON.stringify(服务器.日志);
    assert.ok(日志文本.includes(回执.编号), '日志里没有编号');
    for (let 起点 = 0; 起点 + 20 <= 正文.length; 起点 += 97) {
      const 片段 = 正文.slice(起点, 起点 + 20);
      assert.equal(日志文本.includes(片段), false, `日志里出现正文片段：${片段}`);
    }
    const 收条 = 服务器.日志.find(项 => 项.事件 === '反馈已收');
    assert.notEqual(收条, undefined);
    assert.equal(收条!.类别, '缺陷');
    assert.equal(收条!.长度, 反馈正文最长);
    assert.equal(JSON.stringify(收条).includes(正文.slice(0, 20)), false);
  } finally { await 关闭({ instance: 服务器.instance, ws }); }
});

test('反馈_协议v15_版本号与兼容区间', () => {
  assert.equal(协议版本, 兼容协议版本.at(-1), '当前协议版本必须是兼容窗口的最高版本');
  assert.deepEqual([...兼容协议版本], Array.from({ length: 协议版本 - 8 }, (_, 序) => 9 + 序));
  assert.equal(协议兼容(16), true);
  assert.equal(协议兼容(协议版本 - 1), true);
  assert.equal(协议兼容(协议版本), true);
  assert.equal(协议兼容(8), false);
  assert.equal(协议兼容(协议版本 + 1), false);
  assert.deepEqual(解析客户端消息(JSON.stringify({ type: '反馈:提交', 类别: '建议', 正文: '你好', 客户端时间: 5 })), { type: '反馈:提交', 类别: '建议', 正文: '你好', 客户端时间: 5 });
  assert.equal(解析客户端消息(JSON.stringify({ type: '反馈:提交', 正文: '没有类别', 客户端时间: 5 })), null);
  assert.equal(解析客户端消息(JSON.stringify({ type: '反馈:提交', 类别: '建议', 正文: '没有客户端时间' })), null);
  assert.equal(解析客户端消息(JSON.stringify({ type: '反馈:提交', 类别: '建议', 正文: '联系不是字符串', 联系: 1, 客户端时间: 5 })), null);
  assert.deepEqual([...反馈类别表], ['缺陷', '建议', '其他']);
});

test('反馈_协议九与十五_都能建连并拿到服务端版本', async () => {
  const 服务器 = await 启动({ 现在: () => 1767225600000, 桥: 假桥([用户甲, 用户乙]) });
  const 甲 = await 建连接(服务器.port, 用户甲, 9);
  const 乙 = await 建连接(服务器.port, 用户乙, 15);
  try {
    const 甲欢迎 = await 甲.next('welcome');
    const 乙欢迎 = await 乙.next('welcome');
    assert.equal(甲欢迎.协议版本, 协议版本);
    assert.equal(乙欢迎.协议版本, 协议版本);
    assert.match(甲欢迎.sessionToken, /^[0-9a-f]{64}$/);
    assert.match(乙欢迎.sessionToken, /^[0-9a-f]{64}$/);
  } finally {
    await 关闭({ instance: 服务器.instance, ws: 甲.ws });
    乙.ws.close();
  }
});

test('反馈_未认证连接_拒绝且不写库', async () => {
  const 服务器 = await 启动({ 现在: () => 1767225600000 });
  const ws = new WebSocket(`ws://127.0.0.1:${服务器.port}/world`);
  const messages: 消息[] = [];
  ws.on('message', raw => messages.push(JSON.parse(String(raw))));
  try {
    await new Promise<void>(ok => ws.once('open', () => ok()));
    提交(ws, { 类别: '建议', 正文: '还没登录就提交' });
    await new Promise(ok => setTimeout(ok, 120));
    assert.equal(messages[0]?.type, 'error');
    assert.equal(messages[0]?.code, 'NOT_AUTHENTICATED');
    assert.equal(服务器.桥.反馈.length, 0);
  } finally { await 关闭({ instance: 服务器.instance, ws }); }
});

test('反馈_慢存储_回执发出时行已落库', async () => {
  const 桥 = 假桥();
  const 原保存 = 桥.保存反馈;
  桥.保存反馈 = async (记录: 反馈记录) => { await new Promise(ok => setTimeout(ok, 200)); await 原保存(记录); };
  const 服务器 = await 启动({ 现在: () => 1767225600000, 桥 });
  const { ws, next } = await 建连接(服务器.port);
  try {
    await next('welcome');
    const 起 = Date.now();
    提交(ws, { 类别: '缺陷', 正文: '回执必须先落库' });
    const 回执 = await next();
    const 耗时 = Date.now() - 起;
    assert.equal(回执.type, '反馈:已收');
    assert.equal(服务器.桥.反馈.length, 1, '回执到达时库里必须已经有这一行');
    assert.equal(服务器.桥.反馈[0]!.编号, 回执.编号);
    assert.ok(耗时 >= 200, `回执应等落库完成，实际 ${耗时}ms`);
  } finally { await 关闭({ instance: 服务器.instance, ws }); }
});

test('反馈_落库抛错_拒绝回执且不谎报编号', async () => {
  const 桥 = 假桥();
  桥.保存反馈 = async () => { throw new Error('SQLITE_BUSY'); };
  const 服务器 = await 启动({ 现在: () => 1767225600000, 桥 });
  const { ws, next } = await 建连接(服务器.port);
  try {
    await next('welcome');
    提交(ws, { 类别: '缺陷', 正文: '写不进去就不能说已收' });
    const 回复 = await next();
    assert.equal(回复.type, 'action:rejected');
    assert.equal(回复.code, '反馈存储失败');
    assert.equal(回复.编号, undefined);
    assert.equal(服务器.桥.反馈.length, 0);
  } finally { await 关闭({ instance: 服务器.instance, ws }); }
});

test('反馈_落库失败退还配额_可以立刻重试', async () => {
  const 记录们: 反馈记录[] = [];
  let 允许写入 = false;
  const 桥 = 假桥();
  桥.保存反馈 = async (记录: 反馈记录) => {
    if (!允许写入) throw new Error('SQLITE_BUSY');
    记录们.push(记录);
  };
  const 服务器 = await 启动({ 现在: () => 1767225600000, 桥 });
  const { ws, next } = await 建连接(服务器.port);
  try {
    await next('welcome');
    提交(ws, { 类别: '缺陷', 正文: '第一次写失败' });
    assert.equal((await next()).type, 'action:rejected');
    允许写入 = true;
    提交(ws, { 类别: '缺陷', 正文: '立刻重试应当成功' });
    const 回执 = await next();
    assert.equal(回执.type, '反馈:已收', JSON.stringify(回执));
    assert.equal(记录们.length, 1);
  } finally { await 关闭({ instance: 服务器.instance, ws }); }
});
