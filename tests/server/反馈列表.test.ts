import '../测试引导.js';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import WebSocket from 'ws';
import { 创建应用 } from '../../server/网络/世界服务.js';
import { 本地账号桥 } from '../../server/persistence/账号桥接.js';
import { 解析客户端消息, 协议版本 } from '../../shared/protocol/消息协议.js';
import { 反馈列表上限, type 反馈记录 } from '../../shared/domain/反馈领域.js';

const 用户甲 = '11111111-1111-4111-8111-111111111111';
const 用户乙 = '22222222-2222-4222-8222-222222222222';
type 消息 = Record<string, any>;
type 送端 = { ws: WebSocket; next(类型?: string): Promise<消息>; send(对象: Record<string, unknown>): void };

function 连接(port: number, token: string | null = '', 令牌键 = 'token'): Promise<送端> {
  return new Promise((resolve, reject) => {
    const ws = new WebSocket(`ws://127.0.0.1:${port}/world`);
    const messages: 消息[] = [];
    const next = (类型?: string) => new Promise<消息>((ok, fail) => {
      const 定时器 = setTimeout(() => fail(new Error(`等不到消息 ${类型 ?? '任意'}`)), 3000);
      const 轮询 = () => {
        const 位 = messages.findIndex(项 => 项.type !== 'snapshot' && (类型 === undefined || 项.type === 类型));
        if (位 >= 0) { clearTimeout(定时器); ok(messages.splice(位, 1)[0]!); return; }
        setTimeout(轮询, 10);
      };
      轮询();
    });
    ws.on('message', raw => messages.push(JSON.parse(String(raw))));
    ws.on('open', () => {
      if (token !== null) ws.send(JSON.stringify({ type: 'hello', [令牌键]: token, 协议版本 }));
      resolve({ ws, next, send: 对象 => ws.send(JSON.stringify(对象)) });
    });
    ws.on('error', reject);
  });
}

type 环境 = Awaited<ReturnType<typeof 启动>>;

async function 启动(选项: { 操作间隔?: number } = {}) {
  const 目录 = mkdtempSync(join(tmpdir(), 'gta6-反馈-'));
  const 路径 = join(目录, 'leonida.sqlite');
  const 原环境 = { 密钥: process.env.GTA6_JWT_SECRET, 库: process.env.GTA6_SQLITE_PATH, 模式: process.env.GTA6_ACCOUNT_MODE };
  process.env.GTA6_JWT_SECRET = 'test-secret';
  process.env.GTA6_SQLITE_PATH = 路径;
  process.env.GTA6_ACCOUNT_MODE = 'local';
  const 桥 = 本地账号桥();
  const 甲令牌 = 桥.sign(用户甲, '甲');
  const 乙令牌 = 桥.sign(用户乙, '乙');
  const 实例 = 创建应用({ 桥, 反馈操作间隔毫秒: 选项.操作间隔 ?? 0 });
  await new Promise<void>(ok => 实例.server.listen(0, '127.0.0.1', ok));
  if (原环境.密钥 === undefined) delete process.env.GTA6_JWT_SECRET; else process.env.GTA6_JWT_SECRET = 原环境.密钥;
  if (原环境.库 === undefined) delete process.env.GTA6_SQLITE_PATH; else process.env.GTA6_SQLITE_PATH = 原环境.库;
  if (原环境.模式 === undefined) delete process.env.GTA6_ACCOUNT_MODE; else process.env.GTA6_ACCOUNT_MODE = 原环境.模式;
  const 管理库 = new DatabaseSync(路径);
  管理库.exec('PRAGMA busy_timeout = 5000');
  const port = (实例.server.address() as { port: number }).port;
  return { 实例, 桥, 管理库, port, 目录, 甲令牌, 乙令牌 };
}

async function 收工(环境: 环境, ...送端们: 送端[]): Promise<void> {
  for (const 送端 of 送端们) 送端.ws.close();
  await 环境.实例.关闭();
  环境.管理库.close();
  rmSync(环境.目录, { recursive: true, force: true });
}

function 造反馈(环境: 环境, 部分: Partial<反馈记录> & { 编号: string }): 反馈记录 {
  const 记录: 反馈记录 = {
    编号: 部分.编号,
    用户id: 部分.用户id ?? 用户甲,
    类别: 部分.类别 ?? '建议',
    正文: 部分.正文 ?? '一条测试反馈',
    联系: 部分.联系 ?? null,
    画面: 部分.画面 ?? null,
    客户端时间: 部分.客户端时间 ?? 1000,
    服务器时间: 部分.服务器时间 ?? 1767225600000,
    状态: 部分.状态 ?? '已收到'
  };
  环境.管理库.prepare(`INSERT INTO "GTA6玩家反馈"(编号, 用户ID, 类别, 正文, 联系, 画面, 客户端时间, 服务器时间, 状态)
    VALUES(?, ?, ?, ?, ?, ?, ?, ?, ?)`).run(记录.编号, 记录.用户id, 记录.类别, 记录.正文, 记录.联系, 记录.画面, 记录.客户端时间, 记录.服务器时间, 记录.状态);
  return 记录;
}

function 管理员回复(环境: 环境, 编号: string, 回复: string, 时刻 = 1767225700000): void {
  环境.管理库.prepare('UPDATE "GTA6玩家反馈" SET 管理员回复 = ?, 回复时间 = ?, 状态 = \'已回复\' WHERE 编号 = ?').run(回复, 时刻, 编号);
}

function 改状态(环境: 环境, 编号: string, 状态: string): void {
  环境.管理库.prepare('UPDATE "GTA6玩家反馈" SET 状态 = ? WHERE 编号 = ?').run(状态, 编号);
}

function 查库(环境: 环境, 编号: string): Record<string, unknown> | undefined {
  return 环境.管理库.prepare('SELECT * FROM "GTA6玩家反馈" WHERE 编号 = ?').get(编号) as Record<string, unknown> | undefined;
}

async function 登录(环境: 环境, 令牌: string): Promise<送端> {
  const 送端 = await 连接(环境.port, 令牌);
  const 欢迎 = await 送端.next('welcome');
  assert.equal(欢迎.type, 'welcome');
  return 送端;
}

test('反馈列表_提交后立刻能读到自己的反馈', async () => {
  const 环境 = await 启动();
  const 甲 = await 登录(环境, 环境.甲令牌);
  try {
    甲.send({ type: '反馈:提交', 类别: '缺陷', 正文: '  进店门就卡住  ', 客户端时间: 1 });
    const 回执 = await 甲.next('反馈:已收');
    甲.send({ type: '反馈:列表' });
    const 列表 = await 甲.next('反馈:列表结果');
    assert.equal(列表.记录.length, 1);
    assert.equal(列表.记录[0].编号, 回执.编号);
    assert.equal(列表.记录[0].正文, '进店门就卡住');
    assert.equal(列表.记录[0].状态, '已收到');
    assert.equal(列表.记录[0].未读, false);
    assert.equal(列表.未读, 0);
  } finally { await 收工(环境, 甲); }
});

test('反馈列表_按服务器时间倒序且最多五十条', async () => {
  const 环境 = await 启动();
  for (let 序号 = 1; 序号 <= 反馈列表上限 + 5; 序号++) {
    造反馈(环境, { 编号: `fk_${1700000000000 + 序号}_${序号}`, 服务器时间: 1700000000000 + 序号 });
  }
  const 甲 = await 登录(环境, 环境.甲令牌);
  try {
    甲.send({ type: '反馈:列表' });
    const 列表 = await 甲.next('反馈:列表结果');
    assert.equal(列表.记录.length, 反馈列表上限);
    assert.equal(列表.记录[0].编号, `fk_${1700000000000 + 反馈列表上限 + 5}_${反馈列表上限 + 5}`);
    assert.equal(列表.记录[反馈列表上限 - 1].编号, `fk_${1700000000000 + 6}_6`);
  } finally { await 收工(环境, 甲); }
});

test('反馈撤回_待处理可撤回并落库_再撤一次幂等', async () => {
  const 环境 = await 启动();
  造反馈(环境, { 编号: 'fk_1767225600000_1' });
  const 甲 = await 登录(环境, 环境.甲令牌);
  try {
    甲.send({ type: '反馈:列表' });
    assert.equal((await 甲.next('反馈:列表结果')).记录[0].状态, '已收到');
    甲.send({ type: '反馈:撤回', 编号: 'fk_1767225600000_1' });
    const 回执 = await 甲.next('反馈:撤回结果');
    assert.equal(回执.编号, 'fk_1767225600000_1');
    assert.equal(回执.状态, '已撤回');
    const 落库 = 查库(环境, 'fk_1767225600000_1')!;
    assert.equal(落库['状态'], '已关闭');
    assert.ok(Number(落库['玩家撤回时间']) > 0);
    const 首次撤回时间 = Number(落库['玩家撤回时间']);

    甲.send({ type: '反馈:撤回', 编号: 'fk_1767225600000_1' });
    const 再回执 = await 甲.next('反馈:撤回结果');
    assert.equal(再回执.状态, '已撤回');
    assert.equal(Number(查库(环境, 'fk_1767225600000_1')!['玩家撤回时间']), 首次撤回时间);

    甲.send({ type: '反馈:列表' });
    const 列表 = await 甲.next('反馈:列表结果');
    assert.equal(列表.记录[0].状态, '已撤回');
    assert.equal(列表.记录[0].未读, false);
  } finally { await 收工(环境, 甲); }
});

test('反馈撤回_处理中的反馈拒绝撤回', async () => {
  const 环境 = await 启动();
  造反馈(环境, { 编号: 'fk_1767225600000_4' });
  改状态(环境, 'fk_1767225600000_4', '处理中');
  const 甲 = await 登录(环境, 环境.甲令牌);
  try {
    甲.send({ type: '反馈:撤回', 编号: 'fk_1767225600000_4' });
    const 拒绝 = await 甲.next('action:rejected');
    assert.equal(拒绝.code, '反馈已处理');
    const 落库 = 查库(环境, 'fk_1767225600000_4')!;
    assert.equal(落库['状态'], '处理中');
    assert.equal(落库['玩家撤回时间'], null);
  } finally { await 收工(环境, 甲); }
});

test('反馈撤回_已回复的反馈拒绝撤回且不动数据库', async () => {
  const 环境 = await 启动();
  造反馈(环境, { 编号: 'fk_1767225600000_2' });
  管理员回复(环境, 'fk_1767225600000_2', '下个版本修');
  const 甲 = await 登录(环境, 环境.甲令牌);
  try {
    甲.send({ type: '反馈:撤回', 编号: 'fk_1767225600000_2' });
    const 拒绝 = await 甲.next('action:rejected');
    assert.equal(拒绝.action, '反馈:撤回');
    assert.equal(拒绝.code, '反馈已处理');
    assert.equal(拒绝.编号, 'fk_1767225600000_2');
    const 落库 = 查库(环境, 'fk_1767225600000_2')!;
    assert.equal(落库['状态'], '已回复');
    assert.equal(落库['玩家撤回时间'], null);
    assert.equal(落库['管理员回复'], '下个版本修');
  } finally { await 收工(环境, 甲); }
});

test('反馈撤回_不存在与越权都回反馈不存在且原记录不变', async () => {
  const 环境 = await 启动();
  造反馈(环境, { 编号: 'fk_1767225600000_3', 用户id: 用户甲 });
  const 乙 = await 登录(环境, 环境.乙令牌);
  try {
    乙.send({ type: '反馈:撤回', 编号: 'fk_1767225600000_3' });
    const 越权 = await 乙.next('action:rejected');
    assert.equal(越权.code, '反馈不存在');
    assert.equal(越权.编号, 'fk_1767225600000_3');
    const 甲记录 = 查库(环境, 'fk_1767225600000_3')!;
    assert.equal(甲记录['状态'], '已收到');
    assert.equal(甲记录['玩家撤回时间'], null);

    乙.send({ type: '反馈:撤回', 编号: 'fk_1767225600000_999' });
    const 不存在 = await 乙.next('action:rejected');
    assert.equal(不存在.code, '反馈不存在');

    乙.send({ type: '反馈:列表' });
    assert.deepEqual((await 乙.next('反馈:列表结果')).记录, []);
  } finally { await 收工(环境, 乙); }
});

test('反馈列表_只返回当前登录账号的记录', async () => {
  const 环境 = await 启动();
  造反馈(环境, { 编号: 'fk_100_1', 用户id: 用户甲, 正文: '甲的反馈' });
  造反馈(环境, { 编号: 'fk_100_2', 用户id: 用户乙, 正文: '乙的反馈' });
  const 乙 = await 登录(环境, 环境.乙令牌);
  try {
    乙.send({ type: '反馈:列表' });
    const 列表 = await 乙.next('反馈:列表结果');
    assert.equal(列表.记录.length, 1);
    assert.equal(列表.记录[0].正文, '乙的反馈');
  } finally { await 收工(环境, 乙); }
});

test('反馈已读_只看自己的且只清有回复的未读', async () => {
  const 环境 = await 启动();
  造反馈(环境, { 编号: 'fk_200_1', 用户id: 用户甲 });
  管理员回复(环境, 'fk_200_1', '修好了');
  造反馈(环境, { 编号: 'fk_200_2', 用户id: 用户甲 });
  造反馈(环境, { 编号: 'fk_200_3', 用户id: 用户乙 });
  管理员回复(环境, 'fk_200_3', '乙的回复');
  const 甲 = await 登录(环境, 环境.甲令牌);
  try {
    甲.send({ type: '反馈:列表' });
    const 列表 = await 甲.next('反馈:列表结果');
    assert.equal(列表.未读, 1);
    assert.equal(列表.记录.find((项: 消息) => 项.编号 === 'fk_200_1')!.未读, true);
    assert.equal(列表.记录.find((项: 消息) => 项.编号 === 'fk_200_1')!.回复, '修好了');

    甲.send({ type: '反馈:已读', 编号们: ['fk_200_1', 'fk_200_2', 'fk_200_3'] });
    const 回执 = await 甲.next('反馈:已读结果');
    assert.equal(回执.已读, 1);
    assert.ok(Number(查库(环境, 'fk_200_1')!['玩家已读时间']) > 0);
    assert.equal(查库(环境, 'fk_200_2')!['玩家已读时间'], null);
    assert.equal(查库(环境, 'fk_200_3')!['玩家已读时间'], null);

    甲.send({ type: '反馈:列表' });
    assert.equal((await 甲.next('反馈:列表结果')).未读, 0);
  } finally { await 收工(环境, 甲); }
});

test('反馈列表与撤回_未登录一律拒绝', async () => {
  const 环境 = await 启动();
  const 未登录 = await 连接(环境.port, null);
  try {
    未登录.send({ type: '反馈:列表' });
    const 列表错 = await 未登录.next('error');
    assert.equal(列表错.code, 'NOT_AUTHENTICATED');
    未登录.send({ type: '反馈:撤回', 编号: 'fk_1_1' });
    const 撤回错 = await 未登录.next('error');
    assert.equal(撤回错.code, 'NOT_AUTHENTICATED');
  } finally { await 收工(环境, 未登录); }
});

test('反馈操作_同一账号连发列表被限流_间隔过去后恢复', async () => {
  const 环境 = await 启动({ 操作间隔: 400 });
  const 甲 = await 登录(环境, 环境.甲令牌);
  try {
    甲.send({ type: '反馈:列表' });
    assert.equal((await 甲.next('反馈:列表结果')).type, '反馈:列表结果');
    甲.send({ type: '反馈:列表' });
    const 拒绝 = await 甲.next('action:rejected');
    assert.equal(拒绝.action, '反馈:列表');
    assert.equal(拒绝.code, '反馈过于频繁');
    await new Promise(完成 => setTimeout(完成, 450));
    甲.send({ type: '反馈:列表' });
    assert.equal((await 甲.next('反馈:列表结果')).type, '反馈:列表结果');
  } finally { await 收工(环境, 甲); }
});

test('反馈日志_不写正文联系方式与管理员回复', async () => {
  const 环境 = await 启动();
  const 正文标记 = 'ZHIWEN-MARKER-1234567890';
  const 回复标记 = 'HUIFFU-MARKER-0987654321';
  const 联系标记 = 'lianxi-marker@example.com';
  造反馈(环境, { 编号: 'fk_300_1', 正文: 正文标记, 联系: 联系标记 });
  管理员回复(环境, 'fk_300_1', 回复标记);
  const 甲 = await 登录(环境, 环境.甲令牌);
  const 日志行: string[] = [];
  const 原日志 = console.log;
  const 原信息 = console.info;
  const 原警告 = console.warn;
  const 收录 = (...参数: unknown[]) => { 日志行.push(参数.map(值 => String(值)).join(' ')); };
  console.log = 收录;
  console.info = 收录;
  console.warn = 收录;
  try {
    甲.send({ type: '反馈:列表' });
    await 甲.next('反馈:列表结果');
    甲.send({ type: '反馈:已读', 编号们: ['fk_300_1'] });
    await 甲.next('反馈:已读结果');
  } finally {
    console.log = 原日志;
    console.info = 原信息;
    console.warn = 原警告;
    await 收工(环境, 甲);
  }
  const 反馈日志 = 日志行.filter(行 => 行.includes('反馈列表') || 行.includes('反馈已读'));
  assert.ok(反馈日志.length >= 2, `缺少反馈日志：${日志行.length} 行`);
  const 全部 = 日志行.join('\n');
  assert.equal(全部.includes(正文标记), false, '日志写进了正文');
  assert.equal(全部.includes(回复标记), false, '日志写进了管理员回复');
  assert.equal(全部.includes(联系标记), false, '日志写进了联系方式');
  const 列表日志 = 反馈日志.find(行 => 行.includes('反馈列表'))!;
  assert.ok(列表日志.includes('"条数":1'), `列表日志缺条数：${列表日志}`);
  assert.ok(列表日志.includes('"未读":1'), `列表日志缺未读数：${列表日志}`);
});

test('反馈协议_列表撤回已读的参数校验', () => {
  assert.deepEqual(解析客户端消息(JSON.stringify({ type: '反馈:列表' })), { type: '反馈:列表' });
  assert.equal(解析客户端消息(JSON.stringify({ type: '反馈:列表', 用户id: 用户乙 })), null);
  assert.deepEqual(解析客户端消息(JSON.stringify({ type: '反馈:撤回', 编号: 'fk_1767225600000_1' })), { type: '反馈:撤回', 编号: 'fk_1767225600000_1' });
  assert.equal(解析客户端消息(JSON.stringify({ type: '反馈:撤回', 编号: 'fk_1_1 OR 1=1' })), null);
  assert.equal(解析客户端消息(JSON.stringify({ type: '反馈:撤回' })), null);
  assert.deepEqual(解析客户端消息(JSON.stringify({ type: '反馈:已读', 编号们: ['fk_1_1', 'fk_1_1', 'fk_1_2'] })), { type: '反馈:已读', 编号们: ['fk_1_1', 'fk_1_2'] });
  assert.equal(解析客户端消息(JSON.stringify({ type: '反馈:已读', 编号们: ['fk_1_1', 'bad'] })), null);
  assert.deepEqual(解析客户端消息(JSON.stringify({ type: '反馈:已读', 编号们: ['fk_1_1'], 额外: 1 })), { type: '反馈:已读', 编号们: ['fk_1_1'] });
  assert.equal(解析客户端消息(JSON.stringify({ type: '反馈:已读', 编号们: Array.from({ length: 反馈列表上限 + 1 }, (_, 序号) => `fk_${序号}_1`) })), null);
  assert.equal(解析客户端消息(JSON.stringify({ type: '反馈:已读', 编号们: 'fk_1_1' })), null);
});

test('反馈共享库SQL_撤回与已读都以登录账号为条件', async () => {
  const { readFileSync } = await import('node:fs');
  const 源 = readFileSync(new URL('../../server/persistence/共享账号桥.ts', import.meta.url), 'utf8');
  assert.ok(源.includes(`WHERE "编号" = $1 AND "用户id" = $2 AND "管理员回复" IS NULL AND "状态" NOT IN ('处理中', '已回复', '已关闭') RETURNING "编号"`), '撤回必须同时按编号与用户id过滤，拒绝已回复与处理中的记录');
  assert.ok(源.includes('COALESCE("玩家撤回时间", $3)'), '撤回时间必须保留首次值以支持幂等');
  assert.ok(源.includes('WHERE "用户id" = $1 AND "编号" = ANY($2::text[]) AND "管理员回复" IS NOT NULL AND "玩家已读时间" IS NULL'), '已读必须按用户过滤且只改有回复的未读');
  assert.ok(源.includes('WHERE "用户id" = $1 ORDER BY "服务器时间" DESC LIMIT $2'), '列表必须按用户过滤并倒序限量');
});

test('反馈本地库_旧表缺少回复列时会自动补列并保留旧数据', async () => {
  const 目录 = mkdtempSync(join(tmpdir(), 'gta6-反馈旧库-'));
  const 路径 = join(目录, 'old.sqlite');
  const 旧库 = new DatabaseSync(路径);
  旧库.exec(`CREATE TABLE "GTA6玩家反馈" (
    编号 TEXT PRIMARY KEY, 用户ID TEXT NOT NULL, 类别 TEXT NOT NULL, 正文 TEXT NOT NULL,
    联系 TEXT, 画面 TEXT, 客户端时间 REAL NOT NULL, 服务器时间 INTEGER NOT NULL, 状态 TEXT NOT NULL);`);
  旧库.prepare(`INSERT INTO "GTA6玩家反馈"(编号, 用户ID, 类别, 正文, 联系, 画面, 客户端时间, 服务器时间, 状态)
    VALUES(?, ?, ?, ?, ?, ?, ?, ?, ?)`).run('fk_1767225600000_1', 用户甲, '建议', '旧库里的反馈', null, null, 1, 1767225600000, '已收到');
  旧库.close();
  const 原环境 = { 密钥: process.env.GTA6_JWT_SECRET, 库: process.env.GTA6_SQLITE_PATH };
  process.env.GTA6_JWT_SECRET = 'test-secret';
  process.env.GTA6_SQLITE_PATH = 路径;
  let 桥: ReturnType<typeof 本地账号桥> | null = null;
  try {
    桥 = 本地账号桥();
    const 记录 = await 桥.读取反馈!(用户甲, 反馈列表上限);
    assert.equal(记录.length, 1);
    assert.equal(记录[0]!.正文, '旧库里的反馈');
    assert.equal(记录[0]!.管理员回复, null);
    assert.equal(记录[0]!.玩家撤回时间, null);
    assert.deepEqual(await 桥.撤回反馈!(用户甲, 'fk_1767225600000_1', 2000), { ok: true, 状态: '已撤回' });
    const 更新后 = await 桥.读取反馈!(用户甲, 反馈列表上限);
    assert.equal(更新后[0]!.状态, '已关闭');
    assert.equal(更新后[0]!.玩家撤回时间, 2000);
  } finally {
    await 桥?.关闭();
    if (原环境.密钥 === undefined) delete process.env.GTA6_JWT_SECRET; else process.env.GTA6_JWT_SECRET = 原环境.密钥;
    if (原环境.库 === undefined) delete process.env.GTA6_SQLITE_PATH; else process.env.GTA6_SQLITE_PATH = 原环境.库;
    rmSync(目录, { recursive: true, force: true });
  }
});
