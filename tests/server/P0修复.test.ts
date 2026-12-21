import '../测试引导.js';
import { test } from 'node:test';
import { 协议版本 } from '../../shared/protocol/消息协议.js';
import assert from 'node:assert/strict';
import { WebSocket } from 'ws';
import { 本地账号桥, type 账号验证结果 } from '../../server/persistence/账号桥接.js';
import { 创建应用 } from '../../server/网络/世界服务.js';
import { 从存档创建玩家, 导出玩家存档, 初始玩家存档, 空犯罪档案, type 玩家存档 } from '../../shared/domain/玩家状态.js';
import { 经济领域 } from '../../shared/domain/经济领域.js';
import { 世界房间 } from '../../server/world/世界房间.js';

test('存档修订_连续两次导出都递增_第二次保存不再被丢弃', async () => {
  process.env.GTA6_SQLITE_PATH = ':memory:';
  const 桥 = 本地账号桥();
  try {
    const 玩家 = 从存档创建玩家('存档修订甲', '测试', 初始玩家存档());
    玩家.cash = 900;
    const 第一版 = 导出玩家存档(玩家);
    await 桥.保存存档(玩家.id, 第一版);
    玩家.cash = 1200;
    玩家.存档修订 += 1;
    const 第二版 = 导出玩家存档(玩家);
    assert.ok(第二版.saveVersion! > 第一版.saveVersion!, '导出的存档修订号没有递增');
    await 桥.保存存档(玩家.id, 第二版);
    const 读回 = await 桥.读取存档(玩家.id) as 玩家存档;
    assert.equal(读回.cash, 1200);
    assert.ok(读回.saveVersion! > 第二版.saveVersion!);
    玩家.cash = 1500;
    玩家.存档修订 += 1;
    await 桥.保存存档(玩家.id, 导出玩家存档(玩家));
    assert.equal((await 桥.读取存档(玩家.id) as 玩家存档).cash, 1500);
  } finally { 桥.关闭(); }
});

test('存档修订_房间每秒导出都产生更新版本', () => {
  const 房间 = new 世界房间();
  房间.加入('房间存档甲', '测试', 初始玩家存档());
  const 甲 = 房间.存档('房间存档甲')!;
  const 乙 = 房间.存档('房间存档甲')!;
  const 丙 = 房间.存档('房间存档甲')!;
  assert.ok(乙.saveVersion! > 甲.saveVersion!);
  assert.ok(丙.saveVersion! > 乙.saveVersion!);
});

test('存档修订_从存档恢复后版本不回退', () => {
  const 玩家 = 从存档创建玩家('恢复甲', '测试', { ...初始玩家存档(), saveVersion: 41, cash: 1000 });
  assert.equal(玩家.存档修订, 41);
  assert.equal(导出玩家存档(玩家).saveVersion, 41);
});

test('商店购买_原型链键不能污染现金', () => {
  for (const 键 of ['__proto__', 'constructor', 'prototype', 'toString', 'valueOf', 'hasOwnProperty', '']) {
    const 结果 = 经济领域.购买(500, 键, []);
    assert.equal(结果.ok, false, `${键} 被当成了商品`);
    assert.equal(结果.reason, 'UNKNOWN_ITEM');
    assert.equal(结果.cash, 500);
  }
});

test('商店购买_正常商品仍然可买', () => {
  const 结果 = 经济领域.购买(5000, 'pistol', []);
  assert.equal(结果.ok, true);
  assert.equal(结果.cash, 4500);
});

test('世界服务_邀请时数据库异常不会让进程崩溃', async () => {
  const 房间 = new 世界房间();
  const 桥 = {
    async 验证(): Promise<账号验证结果> { return { ok: true, 用户: { id: '邀请甲', name: '甲' } }; },
    async 读取存档() { return null; },
    async 保存存档() {},
    async 查资料() { return null; },
    async 查好友() { return []; },
    async 保存签名() {},
    async 是好友() { throw new Error('DB_DOWN'); },
    async 设置在线() { throw new Error('DB_DOWN'); },
    关闭() {}
  };
  const 应用 = 创建应用({ 桥, 房间 });
  await new Promise<void>(resolve => 应用.server.listen(0, '127.0.0.1', () => resolve()));
  const 端口 = (应用.server.address() as { port: number }).port;
  const 连接 = new WebSocket(`ws://127.0.0.1:${端口}/world`);
  const 消息: Array<Record<string, unknown>> = [];
  连接.on('message', 数据 => 消息.push(JSON.parse(数据.toString())));
  await new Promise<void>((resolve, reject) => { 连接.once('open', () => resolve()); 连接.once('error', reject); });
  连接.send(JSON.stringify({ type: 'hello', token: '合法令牌' , 协议版本}));
  await new Promise<void>(resolve => setTimeout(resolve, 250));
  assert.equal(消息[0]?.type, 'welcome');
  连接.send(JSON.stringify({ type: 'room:invite', targetId: '邀请乙' }));
  await new Promise<void>(resolve => setTimeout(resolve, 300));
  assert.equal(连接.readyState, WebSocket.OPEN, '邀请异常把连接断了');
  assert.ok(消息.some(消息项 => 消息项.type === 'action:rejected'), '异常时没有回绝');
  连接.send(JSON.stringify({ type: 'ping', clientTime: 1 }));
  await new Promise<void>(resolve => setTimeout(resolve, 200));
  assert.ok(消息.some(消息项 => 消息项.type === 'pong'), '服务已经不再响应');
  连接.close();
  await 应用.关闭();
});

test('世界服务_在线状态写入失败不影响登录', async () => {
  const 桥 = {
    async 验证(): Promise<账号验证结果> { return { ok: true, 用户: { id: '在线甲', name: '甲' } }; },
    async 读取存档() { return { ...初始玩家存档(), crimeRecord: 空犯罪档案() }; },
    async 保存存档() {},
    async 查资料() { return null; },
    async 查好友() { return []; },
    async 保存签名() {},
    async 是好友() { return false; },
    async 设置在线() { throw new Error('DB_DOWN'); },
    关闭() {}
  };
  const 应用 = 创建应用({ 桥 });
  await new Promise<void>(resolve => 应用.server.listen(0, '127.0.0.1', () => resolve()));
  const 端口 = (应用.server.address() as { port: number }).port;
  const 连接 = new WebSocket(`ws://127.0.0.1:${端口}/world`);
  const 消息: Array<Record<string, unknown>> = [];
  连接.on('message', 数据 => 消息.push(JSON.parse(数据.toString())));
  await new Promise<void>((resolve, reject) => { 连接.once('open', () => resolve()); 连接.once('error', reject); });
  连接.send(JSON.stringify({ type: 'hello', token: '合法令牌' , 协议版本}));
  await new Promise<void>(resolve => setTimeout(resolve, 400));
  assert.equal(消息[0]?.type, 'welcome');
  assert.equal(连接.readyState, WebSocket.OPEN);
  连接.close();
  await 应用.关闭();
});