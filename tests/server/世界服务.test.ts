import { test } from 'node:test';
import assert from 'node:assert/strict';
import { 创建应用 } from '../../server/网络/世界服务.js';
import { 本地账号桥 } from '../../server/persistence/账号桥接.js';
import WebSocket from 'ws';
import { 协议版本 } from '../../shared/protocol/消息协议.js';
import { 校验服务端消息 } from '../../shared/domain/快照校验.js';
import { 原生任务表 } from '../../shared/domain/任务数据.js';

const 用户甲 = '11111111-1111-4111-8111-111111111111';
const 用户乙 = '22222222-2222-4222-8222-222222222222';
type 消息 = Record<string, any>;

async function 取玩家(instance: { room: { 玩家: Map<string, { position: { x: number; y: number; z: number } }> } }, id: string) {
  for (let 次数 = 0; 次数 < 100; 次数++) {
    const 玩家 = instance.room.玩家.get(id);
    if (玩家) return 玩家;
    await new Promise(完成 => setTimeout(完成, 20));
  }
  throw new Error('玩家未加入房间');
}

function token(): string {
  const previous = process.env.GTA6_JWT_SECRET;
  process.env.GTA6_JWT_SECRET ??= 'test-secret';
  try { return 本地账号桥().sign(用户甲, '测试玩家'); } finally { if (previous === undefined) delete process.env.GTA6_JWT_SECRET; }
}

function 连接(port: number, tokenValue: string): Promise<{ ws: WebSocket; messages: 消息[]; next: () => Promise<消息> }> {
  return new Promise((resolve, reject) => {
    const ws = new WebSocket(`ws://127.0.0.1:${port}/world`);
    const messages: 消息[] = [];
    const next = () => new Promise<消息>((ok, fail) => {
      const timer = setTimeout(() => fail(new Error('timeout')), 2000);
      const poll = () => { const item = messages.shift(); if (item) { clearTimeout(timer); ok(item); } else setTimeout(poll, 20); };
      poll();
    });
    ws.on('message', raw => messages.push(JSON.parse(String(raw))));
    ws.on('open', () => { ws.send(JSON.stringify({ type: 'hello', token: tokenValue , 协议版本})); resolve({ ws, messages, next }); });
    ws.on('error', reject);
  });
}

async function 启动(准备?: (桥: ReturnType<typeof 本地账号桥>) => void) {
  const previous = process.env.GTA6_JWT_SECRET;
  const previousPath = process.env.GTA6_SQLITE_PATH;
  const previousMode = process.env.GTA6_ACCOUNT_MODE;
  process.env.GTA6_JWT_SECRET = 'test-secret';
  process.env.GTA6_SQLITE_PATH = ':memory:';
  process.env.GTA6_ACCOUNT_MODE = 'local';
  const bridge = 本地账号桥();
  准备?.(bridge);
  const instance = 创建应用({ 桥: bridge });
  await new Promise<void>(ok => instance.server.listen(0, '127.0.0.1', ok));
  if (previous === undefined) delete process.env.GTA6_JWT_SECRET; else process.env.GTA6_JWT_SECRET = previous;
  if (previousPath === undefined) delete process.env.GTA6_SQLITE_PATH; else process.env.GTA6_SQLITE_PATH = previousPath;
  if (previousMode === undefined) delete process.env.GTA6_ACCOUNT_MODE; else process.env.GTA6_ACCOUNT_MODE = previousMode;
  return { instance, port: (instance.server.address() as { port: number }).port };
}

async function 关闭服务器(instance: ReturnType<typeof 创建应用>): Promise<void> {
  instance.关闭();
  await new Promise<void>(ok => instance.server.close(() => ok()));
}

test('服务端_父应用账号路由_资料好友与签名按令牌身份工作', async () => {
  const { instance, port } = await 启动(bridge => {
    bridge.验证(bridge.sign(用户甲, '甲'));
    bridge.验证(bridge.sign(用户乙, '乙'));
    bridge.加好友(用户甲, 用户乙);
  });
  const value = token();
  const 请求 = async (path: string, method = 'GET', body?: unknown) => {
    const response = await fetch(`http://127.0.0.1:${port}${path}`, { method, headers: { authorization: `Bearer ${value}`, ...(body === undefined ? {} : { 'content-type': 'application/json' }) }, ...(body === undefined ? {} : { body: JSON.stringify(body) }) });
    return { status: response.status, body: await response.json() as Record<string, any> };
  };
  const profile = await 请求('/api/账号/资料');
  assert.equal(profile.status, 200);
  assert.equal(profile.body.shu_ju.id, 用户甲);
  const friends = await 请求('/api/好友/列表');
  assert.equal(friends.status, 200);
  assert.equal(friends.body.shu_ju.lie_biao[0].id, 用户乙);
  assert.equal(friends.body.shu_ju.lie_biao[0].isFriend, true);
  const card = await 请求(`/api/资料/名片/${用户乙}`);
  assert.equal(card.status, 200);
  assert.equal(card.body.shu_ju.isFriend, true);
  const signature = await 请求('/api/账号/签名', 'PUT', { signature: '新签名' });
  assert.equal(signature.status, 200);
  const anonymous = await fetch(`http://127.0.0.1:${port}/api/账号/存档`);
  assert.equal(anonymous.status, 401);
  await 关闭服务器(instance);
});

test('服务端_存档恢复动作走网络_成功后快照带已恢复回执', async () => {
  const { instance, port } = await 启动();
  const client = await 连接(port, token());
  const welcome = await client.next();
  assert.equal(welcome.type, 'welcome', JSON.stringify(welcome));
  const 内容 = { 位置: { x: 120.5, y: 1.2, z: -340.25 }, 朝向: 0.5, 现金: 7777, 银行: 500, 武器: { fists: { magazine: 0, reserve: 0 }, pistol: { magazine: 3, reserve: 9 } }, 收藏: ['收藏卡-01'], 载具: '', 原生任务存档: { 版本: 1, 活动任务: null, 任务: {}, 已错过: [] } };
  client.ws.send(JSON.stringify({ type: 'save:load', 槽位: '1', 内容 }));
  let 命中: 消息 | null = null;
  for (let 次数 = 0; 次数 < 40 && !命中; 次数++) {
    const 消息体 = await client.next();
    if (消息体.type === 'snapshot' && (消息体.events ?? []).some((项: 消息) => 项.type === 'save:loaded')) 命中 = 消息体;
  }
  assert.ok(命中, '未收到 save:loaded 事件');
  const 事件 = (命中!.events as 消息[]).find(项 => 项.type === 'save:loaded')!;
  assert.equal(事件.payload.现金, 500);
  assert.notEqual(事件.payload.现金, 7777);
  assert.equal(事件.payload.银行, 0);
  for (const 字段 of ['现金', '银行', '武器', '收藏', '载具']) assert.equal(事件.payload.越权.includes(字段), true, 字段);
  assert.deepEqual(事件.payload.恢复, ['位置', '朝向', '现金', '银行存款', '武器', '物品栏', '收藏', '任务进度']);
  assert.equal(命中!.self.cash, 500);
  assert.equal(命中!.self.bank, 0);
  assert.deepEqual(命中!.self.weapons, { fists: { magazine: 0, reserve: 0 } });
  assert.equal(命中!.self.收藏.length, 0);
  assert.deepEqual(命中!.self.position, { x: 120.5, y: 1.2, z: -340.25 });
  assert.equal(命中!.self.heading, 0.5);
  client.ws.close();
  await 关闭服务器(instance);
});

test('服务端_上车被拒回明确码_太远带平面距离且靠近后能上', async () => {
  let 票 = '';
  const { instance, port } = await 启动(bridge => { 票 = bridge.sign(用户甲, '甲'); });
  const client = await 连接(port, 票);
  try {
  const welcome = await client.next();
  assert.equal(welcome.type, 'welcome', JSON.stringify(welcome));
  const 玩家 = await 取玩家(instance, 用户甲) as { position: { x: number; y: number; z: number }; vehicleId: string | null };
  玩家.position = { x: 480, y: 0, z: 480 };
  client.ws.send(JSON.stringify({ type: 'vehicle:enter', vehicleId: 'car-1', seat: 'driver' }));
  let 拒绝: 消息 | null = null;
  for (let 次数 = 0; 次数 < 60 && !拒绝; 次数++) {
    const 消息体 = await client.next();
    if (消息体.type === 'action:rejected' && 消息体.action === 'enter') 拒绝 = 消息体;
  }
  assert.ok(拒绝, '未收到上车拒绝回执');
  assert.equal(拒绝!.code, 'TOO_FAR');
  assert.equal(拒绝!.messageKey, '载具.太远');
  assert.equal(玩家.vehicleId, null);
  const 车 = (instance.room as unknown as { 车辆: Map<string, { position: { x: number; y: number; z: number } }> }).车辆.get('car-1')!;
  玩家.position = { ...车.position };
  client.ws.send(JSON.stringify({ type: 'vehicle:enter', vehicleId: 'car-1', seat: 'driver' }));
  let 入座 = false;
  for (let 次数 = 0; 次数 < 60 && !入座; 次数++) {
    const 消息体 = await client.next();
    if (消息体.type === 'snapshot' && 消息体.self?.vehicleId === 'car-1') 入座 = true;
  }
  assert.equal(入座, true, '靠近后仍未上车');
  } finally {
    client.ws.close();
    await 关闭服务器(instance);
  }
});

test('服务端_存档恢复动作走网络_越权现金不整条拒绝而非法报文明确拒绝', async () => {
  const { instance, port } = await 启动();
  const client = await 连接(port, token());
  const welcome = await client.next();
  assert.equal(welcome.type, 'welcome', JSON.stringify(welcome));
  const 内容 = { 位置: { x: 120.5, y: 1.2, z: -340.25 }, 朝向: 0, 现金: 2_000_000_000, 武器: { fists: { magazine: 0, reserve: 0 } }, 收藏: [], 原生任务存档: { 版本: 1, 活动任务: null, 任务: {}, 已错过: [] } };
  client.ws.send(JSON.stringify({ type: 'save:load', 槽位: '1', 内容 }));
  let 回执: 消息 | null = null;
  for (let 次数 = 0; 次数 < 40 && !回执; 次数++) {
    const 消息体 = await client.next();
    if (消息体.type === 'snapshot' && (消息体.events ?? []).some((项: 消息) => 项.type === 'save:loaded')) 回执 = 消息体;
  }
  assert.ok(回执, '越权现金不应整条拒绝');
  const 事件 = (回执!.events as 消息[]).find(项 => 项.type === 'save:loaded')!;
  assert.equal(事件.payload.现金, 500);
  assert.equal(事件.payload.越权.includes('现金'), true);
  const 玩家 = await 取玩家(instance, 用户甲) as unknown as { cash: number };
  assert.equal(玩家.cash, 500);
  client.ws.send(JSON.stringify({ type: 'save:load' }));
  let 拒绝: 消息 | null = null;
  for (let 次数 = 0; 次数 < 40 && !拒绝; 次数++) {
    const 消息体 = await client.next();
    if (消息体.type === 'error' && 消息体.code === 'BAD_MESSAGE') 拒绝 = 消息体;
  }
  assert.ok(拒绝, '格式非法的存档报文未被明确拒绝');
  assert.equal(拒绝!.code, 'BAD_MESSAGE');
  client.ws.close();
  await 关闭服务器(instance);
});

function 满任务存档() {
  const 任务: Record<string, unknown> = {};
  for (const 定义 of 原生任务表) {
    任务[定义.id] = { 状态: '已完成', 步骤: 定义.步骤.length, 检查点: 定义.步骤.length, 步骤开始: 1, 任务开始: 1, 失败次数: 0, 死亡次数: 0, 失败原因: null, 已领奖: true, 跳过次数: 0 };
  }
  return { 版本: 1, 活动任务: null, 任务, 已错过: [] };
}

test('服务端_带完整任务存档的快照能真的过网络', async () => {
  let 存档就绪: Promise<unknown> | null = null;
  const { instance, port } = await 启动(bridge => {
    bridge.验证(bridge.sign(用户甲, '测试玩家'));
    存档就绪 = bridge.保存存档(用户甲, { cash: 1000, bank: 0, weapons: { fists: { magazine: 0, reserve: 0 } }, currentWeapon: 'fists', health: 100, armor: 0, wantedLevel: 0, wantedHeat: 0, casinoChips: 0, missionProgress: {}, character: 'lucia', 篮球得分: 0, 篮球投篮数: 0, 篮球冷却到: 0, 篮筐完成表: [], 专注值: 0, 专注增益记录: [], 玩法场次: {}, 玩法最高分: {}, 玩法金牌: {}, 钓鱼图鉴: [], 原生任务: 满任务存档() } as never);
  });
  if (存档就绪) await 存档就绪;
  const client = await 连接(port, token());
  const welcome = await client.next();
  assert.equal(welcome.type, 'welcome', JSON.stringify(welcome));
  const 首帧字节 = JSON.stringify(welcome).length;
  assert.ok(首帧字节 > 8192, `欢迎帧只有 ${首帧字节} 字节，没测到放宽后的路径`);
  const 首帧存档 = welcome.snapshot?.self?.原生任务存档;
  assert.ok(首帧存档 && 首帧存档.版本 === 1, '欢迎帧没带任务存档');
  assert.equal(首帧存档.活动任务, null);
  assert.equal(Object.keys(首帧存档.任务).length, 原生任务表.length);
  const 首帧校验 = 校验服务端消息(welcome);
  assert.equal(首帧校验.ok, true, `欢迎帧校验不通过：${首帧校验.ok === false ? 首帧校验.原因 : ''}`);
  let 后续带存档 = false;
  for (let 次数 = 0; 次数 < 8; 次数++) {
    const 消息体 = await client.next();
    if (消息体.type === 'snapshot' && 消息体.self?.原生任务存档 !== undefined) 后续带存档 = true;
  }
  assert.equal(后续带存档, false, '没有变化时不该再发完整任务存档');
  client.ws.close();
  await 关闭服务器(instance);
});

test('服务端_令牌接入与快照广播', async () => {
  const { instance, port } = await 启动();
  const client = await 连接(port, token());
  const welcome = await client.next();
  assert.equal(welcome.type, 'welcome', JSON.stringify(welcome));
  assert.equal(welcome.playerId, 用户甲);
  assert.equal(typeof welcome.sessionToken, 'string');
  assert.equal(welcome.协议版本, 协议版本);
  assert.equal(Object.hasOwn(welcome.snapshot.self, 'lastInputSequence'), false);
  client.ws.send(JSON.stringify({ type: 'input', sequence: 1, clientTime: 0, moveX: 1, moveY: 0, lookX: 0, lookY: 0, actions: [] }));
  await new Promise(ok => setTimeout(ok, 180));
  let snapshot: 消息 = await client.next();
  while (snapshot.type !== 'snapshot') snapshot = await client.next();
  assert.equal(snapshot.type, 'snapshot', JSON.stringify(snapshot));
  assert.equal(snapshot.players.length, 1);
  client.ws.close();
  await 关闭服务器(instance);
});

test('服务端_无效令牌返回认证失败', async () => {
  const { instance, port } = await 启动();
  const client = await 连接(port, 'bad-token');
  const response = await client.next();
  assert.equal(response.type, 'error');
  assert.equal(response.code, 'AUTH_FAILED');
  client.ws.close();
  await 关闭服务器(instance);
});

test('服务端_玩法消息由权威状态消费并持久化', async () => {
  const { instance, port } = await 启动();
  const client = await 连接(port, token());
  await client.next();
  (await 取玩家(instance, 用户甲)).position = { x: -1851, y: 0, z: -2980 };
  client.ws.send(JSON.stringify({ type: 'bank:deposit', amount: 100 }));
  client.ws.send(JSON.stringify({ type: 'mission:accept', missionId: 'welcome-vice-city' }));
  await new Promise(ok => setTimeout(ok, 1300));
  const 快照列表 = client.messages.filter(item => item.type === 'snapshot');
  const snapshot: 消息 = 快照列表[快照列表.length - 1];
  assert.ok(snapshot);
  assert.equal(snapshot.self.cash, 400, JSON.stringify(snapshot));
  assert.equal(snapshot.self.bank, 100);
  assert.equal(snapshot.self.missionProgress['welcome-vice-city'], 1);
  const save = await instance.桥.读取存档(用户甲);
  assert.equal((save as { cash: number }).cash, 400);
  assert.equal((save as { missionProgress: Record<string, number> }).missionProgress['welcome-vice-city'], 1);
  client.ws.close();
  await 关闭服务器(instance);
});

test('服务端_陌生人邀请被好友权限拒绝', async () => {
  const { instance, port } = await 启动();
  const 甲 = await 连接(port, token());
  const 乙令牌 = (() => { const previous = process.env.GTA6_JWT_SECRET; process.env.GTA6_JWT_SECRET = 'test-secret'; try { return 本地账号桥().sign(用户乙, '乙'); } finally { if (previous === undefined) delete process.env.GTA6_JWT_SECRET; } })();
  const 乙 = await 连接(port, 乙令牌);
  await 甲.next();
  await 乙.next();
  甲.ws.send(JSON.stringify({ type: 'room:invite', targetId: 用户乙 }));
  await new Promise(ok => setTimeout(ok, 120));
  assert.equal(instance.room.邀请.size, 0);
  甲.ws.close(); 乙.ws.close();
  甲.ws.terminate(); 乙.ws.terminate();
  await 关闭服务器(instance);
});

test('服务端_同账号双连接替换旧会话_最后连接断线释放房间', async () => {
  const { instance, port } = await 启动();
  const value = token();
  const first = await 连接(port, value);
  const firstWelcome = await first.next();
  first.ws.send(JSON.stringify({ type: 'mission:accept', missionId: 'welcome-vice-city' }));
  await new Promise(ok => setTimeout(ok, 150));
  const second = await 连接(port, value);
  const secondWelcome = await second.next();
  assert.equal(secondWelcome.playerId, 用户甲);
  assert.equal(secondWelcome.snapshot.self.missionProgress['welcome-vice-city'], 1);
  assert.equal(secondWelcome.snapshot.self.vehicleId, null);
  await new Promise(ok => setTimeout(ok, 100));
  assert.equal([...instance.room.玩家.keys()].filter(id => id === 用户甲).length, 1);
  second.ws.close();
  await new Promise(ok => setTimeout(ok, 100));
  assert.equal(instance.room.玩家.has(用户甲), false);
  assert.equal(instance.room.有会话(firstWelcome.sessionToken, 用户甲), true);
  first.ws.close();
  await 关闭服务器(instance);
});

test('服务端_恢复令牌重新加入_重复hello不会重复载档', async () => {
  const { instance, port } = await 启动();
  const first = await 连接(port, token());
  const welcome = await first.next();
  (await 取玩家(instance, 用户甲)).position = { x: -1851, y: 0, z: -2980 };
  first.ws.send(JSON.stringify({ type: 'bank:deposit', amount: 100 }));
  await new Promise(ok => setTimeout(ok, 100));
  first.ws.send(JSON.stringify({ type: 'hello', token: token() , 协议版本}));
  await new Promise(ok => setTimeout(ok, 100));
  assert.equal(instance.room.玩家.get(用户甲)?.cash, 400);
  first.ws.close();
  await new Promise(ok => setTimeout(ok, 100));
  const resumed = await 连接(port, token());
  resumed.ws.send(JSON.stringify({ type: 'hello', token: token(), 协议版本, resumeToken: welcome.sessionToken }));
  const response = await resumed.next();
  assert.equal(response.type, 'welcome');
  assert.equal(response.snapshot.self.bank, 100);
  resumed.ws.close();
  await 关闭服务器(instance);
});

test('服务端_断线保存未完成时恢复令牌仍保留内存状态', async () => {
  let 测试桥: ReturnType<typeof 本地账号桥>;
  const { instance, port } = await 启动(bridge => {
    测试桥 = bridge;
    bridge.保存存档 = async () => { await new Promise(resolve => setTimeout(resolve, 300)); };
  });
  try {
    const 令牌 = 测试桥!.sign(用户甲, '测试玩家');
    const first = await 连接(port, 令牌);
    const welcome = await first.next();
    const player = instance.room.玩家.get(用户甲)!;
    player.cash = 1250;
    player.position = { x: 35, y: 0, z: -55 };
    first.ws.close();
    await new Promise(resolve => setTimeout(resolve, 30));
    assert.equal(instance.room.玩家.has(用户甲), true);
    const resumed = await 连接(port, 令牌);
    resumed.ws.send(JSON.stringify({ type: 'hello', token: 令牌, 协议版本, resumeToken: welcome.sessionToken }));
    const response = await resumed.next();
    assert.equal(response.type, 'welcome');
    assert.equal(response.snapshot.self.cash, 1250);
    assert.deepEqual(response.snapshot.self.position, { x: 35, y: 0, z: -55 });
    resumed.ws.close();
  } finally {
    await 关闭服务器(instance);
  }
});

test('服务端_经济事件只发送给资产所有者', async () => {
  const { instance, port } = await 启动();
  const 甲 = await 连接(port, token());
  const 乙令牌 = (() => { const previous = process.env.GTA6_JWT_SECRET; process.env.GTA6_JWT_SECRET = 'test-secret'; try { return 本地账号桥().sign(用户乙, '乙'); } finally { if (previous === undefined) delete process.env.GTA6_JWT_SECRET; } })();
  const 乙 = await 连接(port, 乙令牌);
  await 甲.next();
  await 乙.next();
  甲.ws.send(JSON.stringify({ type: 'bank:deposit', amount: 100 }));
  let leaked = false;
  for (let index = 0; index < 3; index++) {
    const message = await 乙.next();
    leaked ||= (message.events ?? []).some((event: 消息) => event.type === 'economy:cashChanged' && event.actorId === 用户甲);
  }
  assert.equal(leaked, false);
  甲.ws.close(); 乙.ws.close();
  甲.ws.terminate(); 乙.ws.terminate();
  await 关闭服务器(instance);
});

test('服务端_任务完成按权威步骤发奖_重复完成不重复奖励', async () => {
  const { instance, port } = await 启动();
  const client = await 连接(port, token());
  await client.next();
  client.ws.send(JSON.stringify({ type: 'mission:accept', missionId: 'welcome-vice-city' }));
  client.ws.send(JSON.stringify({ type: 'mission:complete' }));
  client.ws.send(JSON.stringify({ type: 'mission:complete' }));
  client.ws.send(JSON.stringify({ type: 'world:teleport', destination: 'haibin' }));
  client.ws.send(JSON.stringify({ type: 'mission:complete' }));
  instance.room.玩家.get(用户甲)!.position = { x: -1853, y: 0, z: -2991 };
  client.ws.send(JSON.stringify({ type: 'mission:complete' }));
  await new Promise(ok => setTimeout(ok, 1300));
  const save = await instance.桥.读取存档(用户甲) as { cash: number; bank: number; missionProgress: Record<string, number> };
  assert.equal(save.cash + save.bank, 1250);
  assert.ok(save.cash <= 999);
  assert.equal(save.missionProgress['welcome-vice-city'], 2);
  client.ws.close();
  await 关闭服务器(instance);
});
test('服务端_最后连接断开后在线状态置离线', async () => {
  const { instance, port } = await 启动();
  const client = await 连接(port, token());
  await client.next();
  assert.equal((await instance.桥.查资料(用户甲, 用户甲))?.online, true);
  client.ws.close();
  await new Promise(ok => setTimeout(ok, 150));
  assert.equal((await instance.桥.查资料(用户甲, 用户甲))?.online, false);
  await 关闭服务器(instance);
});

test('服务端_同账号多连接_最后连接断开才置离线', async () => {
  const { instance, port } = await 启动();
  const value = token();
  const first = await 连接(port, value);
  await first.next();
  const second = await 连接(port, value);
  await second.next();
  first.ws.close();
  await new Promise(ok => setTimeout(ok, 100));
  assert.equal((await instance.桥.查资料(用户甲, 用户甲))?.online, true);
  second.ws.close();
  await new Promise(ok => setTimeout(ok, 150));
  assert.equal((await instance.桥.查资料(用户甲, 用户甲))?.online, false);
  await 关闭服务器(instance);
});

test('服务端_赌局roundId端到端去重_同结果不重复结算', async () => {
  const { instance, port } = await 启动(bridge => {
    bridge.验证(bridge.sign(用户甲, '甲'));
  });
  const client = await 连接(port, token());
  await client.next();
  const 网络消息: 消息[] = [];
  const 收集 = (message: 消息) => {
    网络消息.push(message);
    client.messages.push(message);
  };
  client.ws.removeAllListeners('message');
  client.ws.on('message', raw => 收集(JSON.parse(String(raw))));
  assert.equal(instance.room.玩家.has(用户甲), true, JSON.stringify(client.messages));
  instance.room.玩家.get(用户甲)!.position = { x: 4, y: 0, z: 480 };
  const 已有筹码 = instance.room.快照(用户甲).casino as { chips: number };
  assert.equal(instance.room.动作(用户甲, 'casino:buy', 500), true, `筹码=${已有筹码.chips} 现金=${instance.room.玩家.get(用户甲)?.cash}`);
  instance.room.取出事件(用户甲);
  client.ws.send(JSON.stringify({ type: 'casino:play', gameId: 'blackjack', bet: 100, roundId: 'network-round' }));
  await new Promise(ok => setTimeout(ok, 100));
  const 首次余额 = instance.room.快照(用户甲).self?.casinoChips;
  assert.ok((首次余额 ?? 0) > 0, JSON.stringify(client.messages));
  client.ws.send(JSON.stringify({ type: 'casino:play', gameId: 'blackjack', bet: 100, roundId: 'network-round' }));
  await new Promise(ok => setTimeout(ok, 100));
  assert.equal(instance.room.快照(用户甲).self?.casinoChips, 首次余额, `首次=${首次余额} 当前=${instance.room.快照(用户甲).self?.casinoChips} 消息=${JSON.stringify(client.messages)}`);
  const 快照消息 = 网络消息.filter(message => message.type === 'snapshot' && (message.events ?? []).some((event: 消息) => event.type === 'casino:result'));
  const 网络结果 = 快照消息.flatMap(message => message.events.filter((event: 消息) => event.type === 'casino:result'));
  assert.equal(网络结果.length, 2, JSON.stringify(网络消息));
  assert.deepEqual(网络结果[0]?.payload, 网络结果[1]?.payload);
  client.ws.close();
  await 关闭服务器(instance);
});

test('服务端_异步关闭等待存档和离线写入再关闭桥', async () => {
  const previousSecret = process.env.GTA6_JWT_SECRET;
  process.env.GTA6_JWT_SECRET = 'test-secret';
  let 已关闭 = false;
  let 保存完成 = false;
  let 离线完成 = false;
  let 异步关闭完成 = false;
  const 桥 = {
    验证: async () => ({ id: 用户甲, name: '甲' }),
    读取存档: async () => null,
    保存存档: async () => {
      await new Promise(ok => setTimeout(ok, 80));
      保存完成 = true;
    },
    查资料: async () => null,
    查好友: async () => [],
    保存签名: async () => undefined,
    是好友: async () => false,
    设置在线: async (_id: string, online: boolean) => {
      if (!online) {
        await new Promise(ok => setTimeout(ok, 50));
        离线完成 = true;
      }
    },
    关闭: async () => { await new Promise(ok => setTimeout(ok, 40)); 已关闭 = true; 异步关闭完成 = true; },
  } as const;
  const instance = 创建应用({ 桥 });
  await new Promise<void>(ok => instance.server.listen(0, '127.0.0.1', ok));
  const port = (instance.server.address() as { port: number }).port;
  if (previousSecret === undefined) delete process.env.GTA6_JWT_SECRET; else process.env.GTA6_JWT_SECRET = previousSecret;
  const client = await 连接(port, token());
  await client.next();
  instance.room.动作(用户甲, 'bank:deposit', 100);
  const 关闭完成 = instance.关闭();
  assert.equal(已关闭, false);
  await 关闭完成;
  client.ws.terminate();
  assert.equal(保存完成, true);
  assert.equal(离线完成, true);
  assert.equal(已关闭, true);
  assert.equal(异步关闭完成, true);
});

test('服务端_好友邀请送达另一在线玩家', async () => {
  const { instance, port } = await 启动(bridge => {
    bridge.验证(bridge.sign(用户甲, '甲'));
    bridge.验证(bridge.sign(用户乙, '乙'));
    bridge.加好友(用户甲, 用户乙);
  });
  const 甲令牌 = token();
  const 乙令牌 = (() => { const previous = process.env.GTA6_JWT_SECRET; process.env.GTA6_JWT_SECRET = 'test-secret'; try { return 本地账号桥().sign(用户乙, '乙'); } finally { if (previous === undefined) delete process.env.GTA6_JWT_SECRET; else process.env.GTA6_JWT_SECRET = previous; } })();
  await instance.桥.验证(甲令牌);
  await instance.桥.验证(乙令牌);
  const 甲 = await 连接(port, 甲令牌);
  const 乙 = await 连接(port, 乙令牌);
  await 甲.next();
  await 乙.next();
  assert.equal(await instance.桥.是好友(用户甲, 用户乙), true);
  甲.ws.send(JSON.stringify({ type: 'room:invite', targetId: 用户乙 }));
  await new Promise(ok => setTimeout(ok, 120));
  assert.equal(instance.room.邀请.size, 1);
  assert.equal(instance.room.快照(用户乙).room?.invites instanceof Array, true);
  assert.deepEqual((instance.room.快照(用户乙).room?.invites as Array<{ toId: string }>).map(item => item.toId), [用户乙]);
  甲.ws.close(); 乙.ws.close();
  甲.ws.terminate(); 乙.ws.terminate();
  assert.deepEqual((instance.room.快照(用户甲).room?.invites as Array<{ toId: string }>).map(item => item.toId), [用户乙]);
  await 关闭服务器(instance);
});

test('服务端_欢迎只下发一次静态任务目录且快照进度轻量', async () => {
  const { instance, port } = await 启动();
  const client = await 连接(port, token());
  const welcome = await client.next();
  assert.equal(welcome.type, 'welcome');
  assert.ok(Array.isArray(welcome.missionCatalog));
  assert.equal(welcome.missionCatalog.length, 103);
  assert.ok(Buffer.byteLength(JSON.stringify(welcome.snapshot.missions ?? []), 'utf8') <= 4096);
  assert.equal(welcome.snapshot.missions.some((项: unknown) => Array.isArray(项) && 项[1] === 2), false);
  client.ws.close();
  await 关闭服务器(instance);
});

test('服务端_导入世界服务不改写进程环境变量', async () => {
  const { spawnSync } = await import('node:child_process');
  const 环境: Record<string, string> = {};
  for (const [键, 值] of Object.entries(process.env)) if (值 !== undefined && 键 !== 'GTA6_JWT_SECRET') 环境[键] = 值;
  const 结果 = spawnSync(process.execPath, ['--import', 'tsx', '--input-type=module', '-e', "await import('./server/网络/世界服务.js'); process.stdout.write(String(process.env.GTA6_JWT_SECRET ?? '<unset>'))"], { cwd: process.cwd(), env: 环境, encoding: 'utf8' });
  assert.equal(结果.status, 0, 结果.stderr);
  assert.equal(结果.stdout.trim(), '<unset>', '模块导入不得把仓库 .env 注入进程环境');
});

test('服务端_好友在线以连接为准_在线写入失败也显示在线', async () => {
  const { instance, port } = await 启动(bridge => {
    bridge.验证(bridge.sign(用户甲, '甲'));
    bridge.验证(bridge.sign(用户乙, '乙'));
    bridge.加好友(用户甲, 用户乙);
    bridge.设置在线 = async () => { throw new Error('ONLINE_DB_DOWN'); };
  });
  const 甲令牌 = token();
  const 乙令牌 = (() => { const previous = process.env.GTA6_JWT_SECRET; process.env.GTA6_JWT_SECRET = 'test-secret'; try { return 本地账号桥().sign(用户乙, '乙'); } finally { if (previous === undefined) delete process.env.GTA6_JWT_SECRET; else process.env.GTA6_JWT_SECRET = previous; } })();
  const 乙 = await 连接(port, 乙令牌);
  await 乙.next();
  const 请求 = async () => {
    const response = await fetch(`http://127.0.0.1:${port}/api/好友/列表`, { headers: { authorization: `Bearer ${甲令牌}` } });
    return (await response.json() as { shu_ju: { lie_biao: Array<{ id: string; online: boolean }> } }).shu_ju.lie_biao;
  };
  assert.deepEqual((await 请求()).map(项 => [项.id, 项.online]), [[用户乙, true]]);
  乙.ws.close();
  await new Promise(ok => setTimeout(ok, 200));
  assert.deepEqual((await 请求()).map(项 => [项.id, 项.online]), [[用户乙, false]]);
  await 关闭服务器(instance);
});

test('服务端_好友关系有行但对方无资料行_仍在好友列表', async () => {
  const 用户丙 = '33333333-3333-4333-8333-333333333333';
  const { instance, port } = await 启动(bridge => {
    bridge.验证(bridge.sign(用户甲, '甲'));
    bridge.加好友(用户甲, 用户丙);
  });
  const response = await fetch(`http://127.0.0.1:${port}/api/好友/列表`, { headers: { authorization: `Bearer ${token()}` } });
  assert.equal(response.status, 200);
  const 体 = await response.json() as { shu_ju: { lie_biao: Array<{ id: string; isFriend: boolean }> } };
  assert.deepEqual(体.shu_ju.lie_biao.map(项 => [项.id, 项.isFriend]), [[用户丙, true]]);
  await 关闭服务器(instance);
});

test('服务端_启动时清理崩溃残留的在线标记', async () => {
  const 前 = process.env.GTA6_JWT_SECRET;
  const 前库 = process.env.GTA6_SQLITE_PATH;
  const 前模式 = process.env.GTA6_ACCOUNT_MODE;
  process.env.GTA6_JWT_SECRET = 'test-secret';
  process.env.GTA6_SQLITE_PATH = ':memory:';
  process.env.GTA6_ACCOUNT_MODE = 'local';
  const bridge = 本地账号桥();
  bridge.验证(bridge.sign(用户甲, '甲'));
  await bridge.设置在线!(用户甲, true);
  创建应用({ 桥: bridge });
  assert.equal((await bridge.查资料(用户甲, 用户甲))?.online, false);
  await bridge.关闭();
  if (前 === undefined) delete process.env.GTA6_JWT_SECRET; else process.env.GTA6_JWT_SECRET = 前;
  if (前库 === undefined) delete process.env.GTA6_SQLITE_PATH; else process.env.GTA6_SQLITE_PATH = 前库;
  if (前模式 === undefined) delete process.env.GTA6_ACCOUNT_MODE; else process.env.GTA6_ACCOUNT_MODE = 前模式;
});

test('服务端_会话被顶替_新连接不会把在线写成离线', async () => {
  const 序列: boolean[] = [];
  const { instance, port } = await 启动(bridge => {
    bridge.验证(bridge.sign(用户甲, '甲'));
    bridge.设置在线 = async (_id, online) => { 序列.push(online); };
  });
  const value = token();
  const 旧 = await 连接(port, value);
  await 旧.next();
  const 新 = await 连接(port, value);
  await 新.next();
  await new Promise(ok => setTimeout(ok, 150));
  assert.deepEqual(序列, [true], '顶替旧连接时只能有一次上线写入');
  assert.equal(instance.room.玩家.has(用户甲), true);
  assert.equal((await instance.桥.查资料(用户甲, 用户甲))?.online, false);
  const 响应 = await fetch(`http://127.0.0.1:${port}/api/账号/资料`, { headers: { authorization: `Bearer ${value}` } });
  assert.equal(((await 响应.json()) as { shu_ju: { online: boolean } }).shu_ju.online, true);
  新.ws.close();
  await new Promise(ok => setTimeout(ok, 200));
  assert.deepEqual(序列, [true, false]);
  await 关闭服务器(instance);
});
