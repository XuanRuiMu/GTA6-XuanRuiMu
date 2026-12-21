import '../测试引导.js';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { 创建应用 } from '../../server/网络/世界服务.js';
import { 本地账号桥 } from '../../server/persistence/账号桥接.js';
import WebSocket from 'ws';
import { 协议版本 } from '../../shared/protocol/消息协议.js';
import { 客户端帧文本 } from '../../client/gameplay/世界客户端.js';
import { 挑衅参数 } from '../../shared/domain/挑衅领域.js';

const 用户甲 = '11111111-1111-4111-8111-111111111111';
type 消息 = Record<string, any>;

function token(): string {
  const previous = process.env.GTA6_JWT_SECRET;
  process.env.GTA6_JWT_SECRET ??= 'test-secret';
  try { return 本地账号桥().sign(用户甲, '测试玩家'); } finally { if (previous === undefined) delete process.env.GTA6_JWT_SECRET; }
}

function 连接(port: number, tokenValue: string): Promise<{ ws: WebSocket; next: () => Promise<消息> }> {
  return new Promise((resolve, reject) => {
    const ws = new WebSocket(`ws://127.0.0.1:${port}/world`);
    const messages: 消息[] = [];
    const next = () => new Promise<消息>((ok, fail) => {
      const timer = setTimeout(() => fail(new Error('timeout')), 3000);
      const poll = () => { const item = messages.shift(); if (item) { clearTimeout(timer); ok(item); } else setTimeout(poll, 20); };
      poll();
    });
    ws.on('message', raw => messages.push(JSON.parse(String(raw))));
    ws.on('open', () => { ws.send(JSON.stringify({ type: 'hello', token: tokenValue, 协议版本 })); resolve({ ws, next }); });
    ws.on('error', reject);
  });
}

async function 启动() {
  const instance = 创建应用({ 桥: 本地账号桥() });
  await new Promise<void>(ok => instance.server.listen(0, '127.0.0.1', ok));
  const port = (instance.server.address() as { port: number }).port;
  const client = await 连接(port, token());
  await client.next();
  for (let 次数 = 0; 次数 < 100; 次数++) {
    if (instance.room.玩家.size > 0) break;
    await new Promise(完成 => setTimeout(完成, 20));
  }
  return { instance, port, client };
}

async function 关闭(instance: ReturnType<typeof 创建应用>, ws: WebSocket) {
  ws.close();
  instance.关闭();
  await new Promise<void>(ok => instance.server.close(() => ok()));
}

test('服务端挑衅_客户端上报经服务端受理并广播', async () => {
  const { instance, client } = await 启动();
  const 帧 = 客户端帧文本('street:provoke', { 动作: '嘴炮', 发生于: Date.now() });
  assert.ok(帧, '客户端真实载荷必须能过协议闸门');
  client.ws.send(帧!);
  let 事件: 消息 | null = null;
  for (let 次数 = 0; 次数 < 40 && !事件; 次数++) {
    const 消息体 = await client.next();
    const 命中 = (消息体.events ?? []).find((项: 消息) => 项.type === 'street:provoked');
    if (命中) 事件 = 命中;
  }
  assert.ok(事件, '服务端必须广播 street:provoked');
  assert.equal(事件!.payload.动作, '嘴炮');
  assert.equal(事件!.payload.分档, '中');
  assert.equal(事件!.payload.分数, 2);
  assert.ok(事件!.payload.半径米 > 0);
  assert.equal(typeof 事件!.actorId, 'string');
  await 关闭(instance, client.ws);
});

test('服务端挑衅_冷却内重复上报被拒且不广播', async () => {
  const { instance, client } = await 启动();
  const 玩家id = [...instance.room.玩家.keys()][0];
  assert.equal(instance.room.街面挑衅(玩家id, { 动作: '竖中指', 发生于: Date.now() }), true);
  assert.equal(instance.room.街面挑衅(玩家id, { 动作: '竖中指', 发生于: Date.now() }), false, '冷却内必须被服务端拒绝');
  assert.equal(instance.room.街面挑衅(玩家id, { 动作: '鸣笛短', 发生于: Date.now() }), false, '不在车内不得鸣笛');
  assert.equal(instance.room.街面挑衅(玩家id, { 动作: '敬礼', 发生于: Date.now() }), false, '未知动作必须拒绝');
  await 关闭(instance, client.ws);
});

test('服务端挑衅_陈旧时间戳与非法载荷不得到达房间', async () => {
  const { instance, client } = await 启动();
  const 玩家id = [...instance.room.玩家.keys()][0];
  const 陈旧 = Date.now() - 挑衅参数.行人.服务端时钟容差毫秒 * 10;
  assert.equal(instance.room.街面挑衅(玩家id, { 动作: '嘴炮', 发生于: 陈旧 }), false, '过旧时间戳必须拒绝');
  assert.equal(instance.room.街面挑衅(玩家id, { 动作: '嘴炮', 发生于: 'x' }), false);
  const 到达: 消息[] = [];
  const 原受理 = instance.room.街面挑衅.bind(instance.room);
  instance.room.街面挑衅 = (id: string, 载荷: unknown) => {
    到达.push(载荷 as 消息);
    return 原受理(id, 载荷);
  };
  client.ws.send(JSON.stringify({ type: 'street:provoke', 动作: '敬礼', 发生于: Date.now() }));
  let 错误帧: 消息 | null = null;
  for (let 次数 = 0; 次数 < 30 && !错误帧; 次数++) {
    const 消息体 = await client.next();
    if (消息体.type === 'error' && 消息体.code === 'BAD_MESSAGE') 错误帧 = 消息体;
  }
  assert.ok(错误帧, '协议层必须拒收未知动作');
  assert.equal(到达.length, 0, '被协议层拒收的载荷不得到达房间');
  await 关闭(instance, client.ws);
});

test('服务端挑衅_重挑衅写入街面路权上报等级', async () => {
  const { instance, client } = await 启动();
  const 玩家id = [...instance.room.玩家.keys()][0];
  assert.equal(instance.room.街面挑衅(玩家id, { 动作: '轻击', 发生于: Date.now() }), true);
  const 状态 = (instance.room as unknown as { 街面路权: Map<string, { 上报等级: number }> }).街面路权.get(玩家id);
  assert.ok(状态, '重挑衅必须落到街面路权状态');
  assert.ok(状态!.上报等级 >= 3, `重挑衅必须把上报等级抬到 3，实测 ${状态!.上报等级}`);
  await 关闭(instance, client.ws);
});
