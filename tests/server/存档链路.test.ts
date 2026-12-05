import { test } from 'node:test';
import assert from 'node:assert/strict';
import WebSocket from 'ws';
import { 创建应用 } from '../../server/网络/世界服务.js';
import { 本地账号桥, type 账号桥 } from '../../server/persistence/账号桥接.js';
import { 世界房间 } from '../../server/world/世界房间.js';
import { 初始玩家存档, type 玩家存档 } from '../../shared/domain/玩家状态.js';
import { 协议版本 } from '../../shared/protocol/消息协议.js';

const 用户甲 = '11111111-1111-4111-8111-111111111111';
const 用户乙 = '22222222-2222-4222-8222-222222222222';
type 消息 = Record<string, any>;

async function 启动(桥: 账号桥 = 本地账号桥()) {
  const instance = 创建应用({ 桥 });
  await new Promise<void>(完成 => instance.server.listen(0, '127.0.0.1', 完成));
  return { instance, port: (instance.server.address() as { port: number }).port };
}

async function 连接(port: number, token: string) {
  const ws = new WebSocket(`ws://127.0.0.1:${port}/world`);
  const 消息表: 消息[] = [];
  const 下一帧 = () => new Promise<消息>((完成, 失败) => {
    const 计时 = setTimeout(() => 失败(new Error('timeout')), 3000);
    const 轮询 = () => {
      const 项 = 消息表.shift();
      if (项) { clearTimeout(计时); 完成(项); }
      else setTimeout(轮询, 20);
    };
    轮询();
  });
  ws.on('message', raw => 消息表.push(JSON.parse(String(raw))));
  await new Promise<void>((完成, 失败) => { ws.on('open', () => 完成()); ws.on('error', 失败); });
  ws.send(JSON.stringify({ type: 'hello', token, 协议版本 }));
  const welcome = await 下一帧();
  assert.equal(welcome.type, 'welcome', JSON.stringify(welcome));
  return { ws, 下一帧, welcome };
}

async function 关闭服务器(instance: ReturnType<typeof 创建应用>) {
  await instance.关闭();
}

async function 取玩家(instance: ReturnType<typeof 创建应用>, id: string) {
  for (let 次数 = 0; 次数 < 100; 次数++) {
    const 玩家 = instance.room.玩家.get(id);
    if (玩家) return 玩家;
    await new Promise(完成 => setTimeout(完成, 20));
  }
  throw new Error('玩家未加入房间');
}

test('存档链路_写库读库与重连都保留位置朝向和载具座位', async () => {
  const 桥 = 本地账号桥();
  const 票 = 桥.sign(用户甲, '甲');
  const { instance, port } = await 启动(桥);
  try {
    const 首连 = await 连接(port, 票);
    const 玩家 = await 取玩家(instance, 用户甲);
    const 车 = (instance.room as unknown as { 车辆: Map<string, { position: { x: number; y: number; z: number }; heading: number }> }).车辆.get('car-1')!;
    车.heading = 1.234;
    玩家.position = { ...车.position };
    玩家.heading = 1.234;
    玩家.vehicleId = 'car-1';
    玩家.vehicleSeat = 'driver';
    玩家.本地模式 = 'car';
    await new Promise(完成 => setTimeout(完成, 1500));
    const 存档 = await 桥.读取存档(用户甲) as 玩家存档;
    assert.deepEqual(存档.位置, 车.position);
    assert.ok(Math.abs((存档.朝向 ?? 0) - 1.234) < 1e-6, `库里朝向是 ${存档.朝向}`);
    assert.deepEqual(存档.载具座位, { 载具id: 'car-1', 座位: 'driver' });
    assert.deepEqual(存档.设置, undefined);
    首连.ws.close();
    await new Promise(完成 => setTimeout(完成, 500));
    const 重连 = await 连接(port, 票);
    const 自身 = 重连.welcome.snapshot.self as 消息;
    assert.ok(Math.abs(自身.position.x - 车.position.x) < 0.5 && Math.abs(自身.position.z - 车.position.z) < 0.5, JSON.stringify(自身.position));
    assert.ok(Math.abs(自身.heading - 1.234) < 1e-6, `重连朝向是 ${自身.heading}`);
    assert.equal(自身.vehicleId, 'car-1');
    assert.equal(自身.vehicleSeat, 'driver');
    重连.ws.close();
  } finally {
    await 关闭服务器(instance);
  }
});

test('存档链路_载具离开下线点超过阈值时不把玩家挪到出生点', () => {
  const 房间 = new 世界房间();
  const 玩家 = 房间.加入('复位甲', '甲', {
    ...初始玩家存档(),
    位置: { x: 480, y: 0, z: 480 },
    朝向: 0.8,
    载具座位: { 载具id: 'car-1', 座位: 'driver' }
  });
  assert.deepEqual(玩家.position, { x: 480, y: 0, z: 480 });
  assert.equal(玩家.heading, 0.8);
  assert.equal(玩家.vehicleId, null);
});

test('存档链路_写失败按错误码计数并从readyz暴露', async () => {
  const 桥 = {
    async 验证() { return { id: 用户甲, name: '甲' }; },
    async 读取存档() { return null; },
    async 保存存档() { const 错误 = new Error('insert or update violates foreign key') as Error & { code?: string }; 错误.code = '23503'; throw 错误; },
    async 查资料() { return null; },
    async 查好友() { return []; },
    async 保存签名() {},
    async 是好友() { return false; },
    async 设置在线() {},
    关闭() {}
  } as unknown as 账号桥;
  const { instance, port } = await 启动(桥);
  try {
    const client = await 连接(port, '任意令牌');
    await new Promise(完成 => setTimeout(完成, 1600));
    const 响应 = await fetch(`http://127.0.0.1:${port}/readyz`);
    assert.equal(响应.status, 200);
    const 健康 = await 响应.json() as 消息;
    assert.ok(健康.存档.失败次数 >= 1, JSON.stringify(健康));
    assert.ok(健康.存档.按错误码['23503'] >= 1, JSON.stringify(健康.存档));
    assert.equal(健康.存档.最后错误.错误码, '23503');
    client.ws.close();
  } finally {
    await 关闭服务器(instance);
  }
});

test('设置同步_登录后拉取并写档时上传到服务端存档', async () => {
  const 桥 = 本地账号桥();
  const 票 = 桥.sign(用户甲, '甲');
  const 离线票 = 桥.sign(用户乙, '乙');
  const { instance, port } = await 启动(桥);
  const 请求 = async (path: string, method: string, body?: unknown, token = 票) => {
    const response = await fetch(`http://127.0.0.1:${port}${path}`, {
      method,
      headers: { authorization: `Bearer ${token}`, ...(body === undefined ? {} : { 'content-type': 'application/json' }) },
      ...(body === undefined ? {} : { body: JSON.stringify(body) })
    });
    return { status: response.status, body: await response.json() as 消息 };
  };
  try {
    const client = await 连接(port, 票);
    const 设置 = {
      音频: { ambient: 0.5, events: 1, vehicles: 0.2, people: 0.4, music: 0.8 },
      字幕: { 时机: '全部', 大小: '中', 背景: '半透明', 说话人名: true },
      键位: { 交互: ['KeyE'], 前进: ['KeyW'] },
      画质: { 档位: 'high', 帧率: 60, 开关: { shadows: true, reflections: true, ao: true, bloom: false } },
      声音: false
    };
    const 写入 = await 请求('/api/settings', 'PUT', { 设置 });
    assert.equal(写入.status, 200, JSON.stringify(写入.body));
    const 拉取 = await 请求('/api/settings', 'GET');
    assert.equal(拉取.status, 200);
    assert.deepEqual(拉取.body.shu_ju, 写入.body.shu_ju);
    await new Promise(完成 => setTimeout(完成, 1400));
    const 存档 = await 桥.读取存档(用户甲) as 玩家存档;
    assert.deepEqual(存档.设置, 写入.body.shu_ju);
    assert.equal((await 请求('/api/settings', 'GET', undefined, '')).status, 401);
    assert.equal((await 请求('/api/settings', 'PUT', { 设置: {} })).status, 400);
    assert.equal((await 请求('/api/settings', 'PUT', { 设置 }, 离线票)).status, 409);
    client.ws.close();
  } finally {
    await 关闭服务器(instance);
  }
});
