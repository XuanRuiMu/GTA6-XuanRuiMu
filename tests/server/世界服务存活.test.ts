import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawn, execSync } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { randomUUID } from 'node:crypto';
import { createRequire } from 'node:module';
import WebSocket from 'ws';
import { createServer } from 'node:net';

const 引入 = createRequire(import.meta.url);
const { sign } = 引入('jsonwebtoken') as { sign: (载荷: object, 密钥: string, 选项: object) => string };

function 空端口(): Promise<number> {
  return new Promise((完成, 失败) => {
    const 侦听 = createServer();
    侦听.once('error', 失败);
    侦听.listen(0, '127.0.0.1', () => {
      const 端口 = (侦听.address() as { port: number }).port;
      侦听.close(() => 完成(端口));
    });
  });
}

function 等端口(端口: number, 超时毫秒: number): Promise<void> {
  const 截止 = Date.now() + 超时毫秒;
  return new Promise((完成, 失败) => {
    const 试 = () => {
      const 套接字 = new WebSocket(`ws://127.0.0.1:${端口}/world`);
      套接字.on('open', () => { 套接字.terminate(); 完成(); });
      套接字.on('error', () => {
        套接字.terminate();
        if (Date.now() > 截止) 失败(new Error('世界服务未监听'));
        else setTimeout(试, 200);
      });
    };
    试();
  });
}

test('世界服务_起服务连客户端跑三十秒_推进街面行人存在且无 TypeError', { timeout: 90_000 }, async () => {
  const 端口 = await 空端口();
  const 目录 = mkdtempSync(join(tmpdir(), 'leonida-pa-'));
  const 密钥 = 'pa-liveness-secret-32-bytes-minimum-xx';
  const 子进程 = spawn(process.execPath, ['--import', 'tsx', 'server/网络/世界服务.ts'], {
    cwd: process.cwd(),
    env: { ...process.env, GTA6_ACCOUNT_MODE: 'local', GTA6_SQLITE_PATH: join(目录, '存活.sqlite'), GTA6_JWT_SECRET: 密钥, PORT: String(端口), GTA6_WORLD_PORT: String(端口) },
    stdio: ['ignore', 'pipe', 'pipe']
  });
  let 输出 = '';
  子进程.stdout?.on('data', 块 => { 输出 += String(块); });
  子进程.stderr?.on('data', 块 => { 输出 += String(块); });
  const 清理 = () => {
    try { execSync(`taskkill /PID ${子进程.pid} /T /F`, { stdio: 'ignore' }); } catch {}
    try { rmSync(目录, { recursive: true, force: true }); } catch {}
  };
  try {
    await 等端口(端口, 60_000).catch(错误 => { throw new Error(`${错误.message}；输出：${输出.slice(-1500)}`); });
    const 票 = sign({ sub: randomUUID(), name: '存活探针', tokenType: 'access', qianFaHaoMiao: Date.now() }, 密钥, { algorithm: 'HS256', expiresIn: '5m' });
    const 套接字 = new WebSocket(`ws://127.0.0.1:${端口}/world`);
    await new Promise<void>((完成, 失败) => {
      套接字.on('open', () => 套接字.send(JSON.stringify({ type: 'hello', token: 票, 协议版本: 17 })));
      套接字.on('error', 失败);
      套接字.on('message', 原始 => {
        const 消息 = JSON.parse(String(原始)) as { type?: string };
        assert.notEqual(消息.type, 'error', `握手失败：${String(原始).slice(0, 200)}`);
        if (消息.type === 'welcome') 完成();
      });
    });
    let 最后tick = 0;
    let 快照数 = 0;
    套接字.on('message', 原始 => {
      const 消息 = JSON.parse(String(原始)) as { type?: string; tick?: number };
      if (消息.type === 'snapshot' && typeof 消息.tick === 'number') { 快照数 += 1; 最后tick = Math.max(最后tick, 消息.tick); }
    });
    await new Promise(完成 => setTimeout(完成, 30_000));
    assert.equal(子进程.exitCode, null, `世界服务在 30 秒内退出：${输出.slice(-2000)}`);
    assert.ok(!/is not a function|TypeError/.test(输出), `服务日志出现 TypeError：${输出.slice(-2000)}`);
    assert.ok(快照数 >= 100, `30 秒内快照必须持续下发，实测 ${快照数}`);
    assert.ok(最后tick > 100, `tick 必须推进，实测 ${最后tick}`);
    套接字.terminate();
  } finally {
    清理();
  }
});

test('世界房间_街面子系统方法都在原型上', async () => {
  const { 世界房间 } = await import('../../server/world/世界房间.js');
  const 原型 = 世界房间.prototype as unknown as Record<string, unknown>;
  for (const 名 of ['推进街面行人', '补充街面行人', '生成街面行人', '推进抢车QTE', '推进抢车反击', '回收街面载具', '登记犯罪事件', '打断街面报案']) {
    assert.equal(typeof 原型[名], 'function', `${名} 必须存在于 世界房间.prototype`);
  }
});
