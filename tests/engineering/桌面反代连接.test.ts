import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { createServer } from 'node:http';
import type { AddressInfo } from 'node:net';

const 引入 = createRequire(import.meta.url);
const 上游 = 引入('../../desktop/上游连接.cjs') as {
  代理参数: { keepAlive: boolean; keepAliveMsecs: number; maxSockets: number; maxFreeSockets: number; scheduling: string };
  预热路径: string;
  建代理表(): { http: { options: Record<string, unknown> }; https: { options: Record<string, unknown> }; 会话: Map<string, Buffer> };
  取代理(表: unknown, 协议: string): unknown;
  记会话(表: unknown, 主机: string, 套接字: unknown): void;
  取会话(表: unknown, 主机: string): Buffer | null;
  预热(表: unknown, 源地址: string): Promise<boolean>;
  可重试(方法: string, 错误: unknown): boolean;
};

test('桌面反代_keep-alive 代理参数复用连接', () => {
  assert.equal(上游.代理参数.keepAlive, true);
  assert.ok(上游.代理参数.keepAliveMsecs >= 1000);
  assert.ok(上游.代理参数.maxSockets >= 4);
  assert.ok(上游.代理参数.maxFreeSockets >= 4);
  const 表 = 上游.建代理表();
  assert.equal((表.https.options as { keepAlive?: boolean }).keepAlive, true);
  assert.equal((表.http.options as { keepAlive?: boolean }).keepAlive, true);
  assert.equal(上游.取代理(表, 'https:'), 表.https);
  assert.equal(上游.取代理(表, 'http:'), 表.http);
});

test('桌面反代_同一代理对同一上游只建一条 TCP 连接', async () => {
  let 连接数 = 0;
  const 服务 = createServer((请求, 响应) => {
    请求.resume();
    响应.writeHead(200, { 'content-type': 'application/json' });
    响应.end('{"ok":true}');
  });
  服务.on('connection', () => {
    连接数 += 1;
  });
  await new Promise<void>((完) => 服务.listen(0, '127.0.0.1', () => 完()));
  const 端口 = (服务.address() as AddressInfo).port;
  try {
    const 表 = 上游.建代理表();
    const 代理 = 上游.取代理(表, 'http:') as { agentKeepAlive?: boolean };
    assert.ok(代理);
    const 一发 = () =>
      new Promise<number>((完, 败) => {
        const 请求 = (引入('node:http') as typeof import('node:http')).request(
          { host: '127.0.0.1', port: 端口, path: '/api/settings', method: 'GET', agent: 代理 as import('node:http').Agent },
          (响应) => {
            响应.resume();
            响应.on('end', () => 完(响应.statusCode ?? 0));
          }
        );
        请求.on('error', 败);
        请求.end();
      });
    for (let 序 = 0; 序 < 4; 序 += 1) assert.equal(await 一发(), 200);
    assert.equal(连接数, 1, `期望复用 1 条连接，实际 ${连接数}`);
  } finally {
    await new Promise<void>((完) => 服务.close(() => 完()));
  }
});

test('桌面反代_预热打到认证接口并成功返回', async () => {
  const 表 = 上游.建代理表();
  const 服务 = createServer((请求, 响应) => {
    请求.resume();
    if (请求.url !== 上游.预热路径) {
      响应.writeHead(404);
      响应.end();
      return;
    }
    响应.writeHead(401, { 'content-type': 'application/json' });
    响应.end('{"code":"AUTHENTICATION_REQUIRED"}');
  });
  await new Promise<void>((完) => 服务.listen(0, '127.0.0.1', () => 完()));
  const 端口 = (服务.address() as AddressInfo).port;
  try {
    assert.equal(await 上游.预热(表, `http://127.0.0.1:${端口}`), true);
  } finally {
    await new Promise<void>((完) => 服务.close(() => 完()));
  }
});

test('桌面反代_预热对不可达上游不抛错只回 false', async () => {
  const 表 = 上游.建代理表();
  assert.equal(await 上游.预热(表, 'http://127.0.0.1:1'), false);
  assert.equal(await 上游.预热(表, '不是地址'), false);
});

test('桌面反代_会话缓存按主机记录并取回', () => {
  const 表 = 上游.建代理表();
  assert.equal(上游.取会话(表, 'gta6.example'), null);
  const 会话 = Buffer.from('tls-session');
  上游.记会话(表, 'gta6.example', { getSession: () => 会话 });
  assert.equal(上游.取会话(表, 'gta6.example'), 会话);
  assert.equal(上游.取会话(表, 'other.example'), null);
  上游.记会话(表, '空.example', { getSession: () => Buffer.alloc(0) });
  assert.equal(上游.取会话(表, '空.example'), null);
  上游.记会话(表, '抛错.example', {
    getSession: () => {
      throw new Error('boom');
    }
  });
  assert.equal(上游.取会话(表, '抛错.example'), null);
});

test('桌面反代_只对幂等请求的连接级错误重试一次', () => {
  assert.equal(上游.可重试('GET', { code: 'ECONNRESET' }), true);
  assert.equal(上游.可重试('HEAD', { code: 'EPIPE' }), true);
  assert.equal(上游.可重试('POST', { code: 'ECONNRESET' }), false);
  assert.equal(上游.可重试('GET', { code: 'ENOTFOUND' }), false);
  assert.equal(上游.可重试('GET', null), false);
});
