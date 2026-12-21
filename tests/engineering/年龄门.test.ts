import '../测试引导.js';
// D3 口径：信息不全（无生日）的账号在「进入游戏」这一步被拦（客户端强制补录面板，不可跳过），
// 不是拦账号服务层的登录（那会连恋爱吧一起锁死）。本文件的 WS 用例即「进世界闸门」。
import { test } from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import WebSocket from 'ws';
import { 本地账号桥, type 账号验证结果 } from '../../server/persistence/账号桥接.js';
import { 共享账号桥 } from '../../server/persistence/共享账号桥.js';
import { 创建应用 } from '../../server/网络/世界服务.js';
import { 协议版本 } from '../../shared/protocol/消息协议.js';

const 用户甲 = '11111111-1111-4111-8111-111111111111';

type 池行 = Record<string, unknown>;
type 注水池 = { query(sql: string, values?: unknown[]): Promise<{ rows: PoolRow[] }>; end?(): Promise<void> };
type PoolRow = 池行;

function 注水池(用户行: 池行 | null, 封禁行: 池行 | null = null, 故障?: Error): 注水池 & { 查询记录: { sql: string; values: unknown[] }[] } {
  const 查询记录: { sql: string; values: unknown[] }[] = [];
  return {
    查询记录,
    async query(sql: string, values: unknown[] = []): Promise<{ rows: PoolRow[] }> {
      查询记录.push({ sql, values });
      if (故障) throw 故障;
      if (sql.includes('FROM "用户"')) return { rows: 用户行 ? [用户行] : [] };
      if (sql.includes('FROM "账号封禁"')) return { rows: 封禁行 ? [封禁行] : [] };
      return { rows: [] };
    },
    async end() {}
  };
}

function 签令牌(值: { id?: string; name?: string; refresh?: boolean } = {}): string {
  const 原密钥 = process.env.GTA6_JWT_SECRET;
  const 原库 = process.env.GTA6_SQLITE_PATH;
  process.env.GTA6_JWT_SECRET = 'test-secret';
  process.env.GTA6_SQLITE_PATH = ':memory:';
  const 桥 = 本地账号桥();
  try {
    return 值.refresh ? 桥.signRefresh(值.id ?? 用户甲) : 桥.sign(值.id ?? 用户甲, 值.name ?? '甲');
  } finally {
    桥.关闭();
    if (原密钥 === undefined) delete process.env.GTA6_JWT_SECRET; else process.env.GTA6_JWT_SECRET = 原密钥;
    if (原库 === undefined) delete process.env.GTA6_SQLITE_PATH; else process.env.GTA6_SQLITE_PATH = 原库;
  }
}

async function 共享验证(池: 注水池, token: string): Promise<账号验证结果> {
  const 原密钥 = process.env.GTA6_JWT_SECRET;
  process.env.GTA6_JWT_SECRET = 'test-secret';
  try {
    const 桥 = 共享账号桥({ 连接串: 'postgresql://test:test@127.0.0.1:1/none', 连接池: 池 });
    return await 桥.验证(token);
  } finally {
    if (原密钥 === undefined) delete process.env.GTA6_JWT_SECRET; else process.env.GTA6_JWT_SECRET = 原密钥;
  }
}

const 成年生日 = `${new Date().getUTCFullYear() - 30}-01-01`;
const 未成年生日 = `${new Date().getUTCFullYear() - 5}-01-01`;
const 用户行 = (生日: unknown): 池行 => ({ 用户名: 'user_a', 昵称: '甲', 生日 });

test('年龄门_共享账号桥_有生日成年放行且身份正确', async () => {
  const 结果 = await 共享验证(注水池(用户行(成年生日)), 签令牌());
  assert.deepEqual(结果, { ok: true, 用户: { id: 用户甲, name: '甲' } });
});

test('年龄门_共享账号桥_有生日未成年拒绝且原因可区分', async () => {
  const 结果 = await 共享验证(注水池(用户行(未成年生日)), 签令牌());
  assert.deepEqual(结果, { ok: false, 原因: '未成年' });
});

test('年龄门_共享账号桥_无生日返回需补录而不是笼统拒绝', async () => {
  for (const 生日 of [null, undefined, '']) {
    const 结果 = await 共享验证(注水池(用户行(生日)), 签令牌());
    assert.deepEqual(结果, { ok: false, 原因: '需补录生日' }, `生日=${String(生日)}`);
  }
});

test('年龄门_共享账号桥_已填但不可解析的生日按生日无效拒绝', async () => {
  const 结果 = await 共享验证(注水池(用户行('not-a-date')), 签令牌());
  assert.deepEqual(结果, { ok: false, 原因: '生日无效' });
});

test('年龄门_共享账号桥_封禁拒绝_解封过期放行_封禁逻辑不变', async () => {
  const 未来 = new Date(Date.now() + 60_000);
  const 拒绝 = await 共享验证(注水池(用户行(成年生日), { 解封时间: 未来 }), 签令牌());
  assert.deepEqual(拒绝, { ok: false, 原因: '已封禁' });
  const 过期 = await 共享验证(注水池(用户行(成年生日), { 解封时间: new Date(Date.now() - 60_000) }), 签令牌());
  assert.deepEqual(过期, { ok: true, 用户: { id: 用户甲, name: '甲' } });
});

test('年龄门_共享账号桥_数据库异常一律拒绝_保持fail-closed', async () => {
  const 结果 = await 共享验证(注水池(用户行(成年生日), null, new Error('PG_DOWN')), 签令牌());
  assert.deepEqual(结果, { ok: false, 原因: '服务异常' });
});

test('年龄门_共享账号桥_坏令牌与刷新令牌按令牌无效拒绝', async () => {
  const 坏 = await 共享验证(注水池(用户行(成年生日)), 'bad-token');
  assert.deepEqual(坏, { ok: false, 原因: '令牌无效' });
  const 刷新 = await 共享验证(注水池(用户行(成年生日)), 签令牌({ refresh: true }));
  assert.deepEqual(刷新, { ok: false, 原因: '令牌无效' });
});

test('年龄门_共享账号桥_账号不存在单独成档', async () => {
  const 结果 = await 共享验证(注水池(null), 签令牌());
  assert.deepEqual(结果, { ok: false, 原因: '账号不存在' });
});

test('年龄门_共享账号桥_拒绝原因两两可区分', async () => {
  const token = 签令牌();
  const 原因集 = [
    await 共享验证(注水池(用户行(未成年生日)), token),
    await 共享验证(注水池(用户行(null)), token),
    await 共享验证(注水池(用户行(成年生日), { 解封时间: new Date(Date.now() + 60_000) }), token),
    await 共享验证(注水池(用户行('垃圾')), token),
    await 共享验证(注水池(用户行(成年生日), null, new Error('PG_DOWN')), token),
    await 共享验证(注水池(用户行(成年生日)), 'bad-token')
  ].map(结果 => (结果.ok ? '' : 结果.原因));
  assert.equal(new Set(原因集).size, 原因集.length, `原因有重复：${原因集.join(',')}`);
});

type 测试服务 = { port: number; 关闭: () => Promise<void> };

async function 起服(桥: 账号验证结果 | ((token: string) => 账号验证结果)): Promise<测试服务> {
  const 基座 = 本地账号桥();
  const 覆盖 = typeof 桥 === 'function' ? 桥 : () => 桥;
  const 应用 = 创建应用({ 桥: { ...基座, 验证: async (token: string) => 覆盖(token) } });
  await new Promise<void>(完成 => 应用.server.listen(0, '127.0.0.1', 完成));
  const port = (应用.server.address() as { port: number }).port;
  return { port, 关闭: async () => { await 应用.关闭(); } };
}

async function 帧一(port: number, token: string): Promise<Record<string, unknown>> {
  return new Promise((resolve, reject) => {
    const ws = new WebSocket(`ws://127.0.0.1:${port}/world`);
    const 定时 = setTimeout(() => { ws.terminate(); reject(new Error('帧一超时')); }, 3000);
    ws.on('open', () => ws.send(JSON.stringify({ type: 'hello', token, 协议版本 })));
    ws.on('message', raw => {
      const 消息 = JSON.parse(String(raw)) as Record<string, unknown>;
      if (消息.type === 'error' || 消息.type === 'welcome') {
        clearTimeout(定时);
        ws.close();
        resolve(消息);
      }
    });
    ws.on('error', 错误 => { clearTimeout(定时); reject(错误); });
  });
}

test('年龄门_进世界闸门_信息不全拦在游戏门外_需补录生日映射BIRTHDAY_REQUIRED_未成年映射AGE_RESTRICTED', async () => {
  const 无生日 = await 起服({ ok: false, 原因: '需补录生日' });
  try {
    const 帧 = await 帧一(无生日.port, '任意令牌');
    assert.equal(帧.type, 'error');
    assert.equal(帧.code, 'BIRTHDAY_REQUIRED');
  } finally { await 无生日.关闭(); }
  const 未成年 = await 起服({ ok: false, 原因: '未成年' });
  try {
    const 帧 = await 帧一(未成年.port, '任意令牌');
    assert.equal(帧.type, 'error');
    assert.equal(帧.code, 'AGE_RESTRICTED');
  } finally { await 未成年.关闭(); }
});

test('年龄门_进世界闸门_服务异常与令牌无效仍报AUTH_FAILED_不影响账号服务登录', async () => {
  const 异常 = await 起服({ ok: false, 原因: '服务异常' });
  try {
    assert.equal((await 帧一(异常.port, '任意令牌')).code, 'AUTH_FAILED');
  } finally { await 异常.关闭(); }
  const 无效 = await 起服({ ok: false, 原因: '令牌无效' });
  try {
    assert.equal((await 帧一(无效.port, '任意令牌')).code, 'AUTH_FAILED');
  } finally { await 无效.关闭(); }
});

test('年龄门_进世界闸门_成年放行收welcome', async () => {
  const 成年 = await 起服({ ok: true, 用户: { id: 用户甲, name: '甲' } });
  try {
    const 帧 = await 帧一(成年.port, '任意令牌');
    assert.equal(帧.type, 'welcome');
    assert.equal(帧.playerId, 用户甲);
  } finally { await 成年.关闭(); }
});

test('年龄门_反代透传_生日补录与信息端点原样到达上游且带鉴权_门禁端点仍401', async () => {
  const 上游记录: { method: string; url: string; auth: string | undefined; body: string | undefined }[] = [];
  const 上游 = http.createServer((req, res) => {
    let body = '';
    req.on('data', 分片 => { body += 分片; });
    req.on('end', () => {
      const 路径 = decodeURIComponent(new URL(req.url ?? '/', 'http://localhost').pathname);
      上游记录.push({ method: req.method ?? '', url: 路径, auth: req.headers.authorization, body: body || undefined });
      res.setHeader('content-type', 'application/json; charset=utf-8');
      if (路径 === '/认证/信息') {
        res.end(JSON.stringify({ cheng_gong: true, shu_ju: { id: 'u', sheng_ri: null } }));
        return;
      }
      res.statusCode = 400;
      res.end(JSON.stringify({ cheng_gong: false, code: 'AUTH_BIRTH_DATE_INVALID' }));
    });
  });
  await new Promise<void>(完成 => 上游.listen(0, '127.0.0.1', 完成));
  const 上游地址 = 上游.address() as { port: number };
  const 原上游 = process.env.GTA6_AUTH_ORIGIN;
  process.env.GTA6_AUTH_ORIGIN = `http://127.0.0.1:${上游地址.port}`;
  const 无生日令牌桥 = (token: string): 账号验证结果 => token === 'no-birthday-token' ? { ok: false, 原因: '需补录生日' } : { ok: true, 用户: { id: 用户甲, name: '甲' } };
  const 服务 = await 起服(无生日令牌桥);
  try {
    const 生日响应 = await fetch(`http://127.0.0.1:${服务.port}/api/认证/生日`, { method: 'POST', headers: { authorization: 'Bearer no-birthday-token', 'content-type': 'application/json' }, body: JSON.stringify({ chuShengRiQi: '2000-01-01' }) });
    assert.equal(生日响应.status, 400, '上游响应状态必须原样回传');
    assert.equal(((await 生日响应.json()) as { code?: string }).code, 'AUTH_BIRTH_DATE_INVALID');
    const 信息响应 = await fetch(`http://127.0.0.1:${服务.port}/api/认证/信息`, { headers: { authorization: 'Bearer no-birthday-token' } });
    assert.equal(((await 信息响应.json()) as { shu_ju?: { sheng_ri?: unknown } }).shu_ju?.sheng_ri, null, '信息端点必须透回 sheng_ri 供客户端判「是否已填生日」');
    const 资料 = await fetch(`http://127.0.0.1:${服务.port}/api/账号/资料`, { headers: { authorization: 'Bearer no-birthday-token' } });
    assert.equal(资料.status, 401, '未补录生日的账号在GTA6自身鉴权端点必须保持拒绝');
    assert.deepEqual(上游记录.map(行 => `${行.method} ${行.url}`), ['POST /认证/生日', 'GET /认证/信息']);
    assert.equal(上游记录[0]?.auth, 'Bearer no-birthday-token', '反代必须透传 authorization');
    assert.equal(上游记录[0]?.body, JSON.stringify({ chuShengRiQi: '2000-01-01' }), '反代必须透传请求体');
    assert.equal(上游记录[1]?.auth, 'Bearer no-birthday-token');
  } finally {
    await 服务.关闭();
    上游.close();
    if (原上游 === undefined) delete process.env.GTA6_AUTH_ORIGIN; else process.env.GTA6_AUTH_ORIGIN = 原上游;
  }
});
