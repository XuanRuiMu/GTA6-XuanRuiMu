import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import WebSocket from 'ws';
import { 创建应用 } from '../../server/网络/世界服务.js';
import { 本地账号桥 } from '../../server/persistence/账号桥接.js';
import { 建SQLite存档库, 取较新存档, 权威存档架构版本 } from '../../server/persistence/存档库.js';
import { 世界房间 } from '../../server/world/世界房间.js';
import { 初始玩家存档, type 玩家存档 } from '../../shared/domain/玩家状态.js';
import { 自动存档槽位 } from '../../shared/domain/存档.js';
import { 协议版本 } from '../../shared/protocol/消息协议.js';

const 用户甲 = '33333333-3333-4333-8333-333333333333';

type 消息 = Record<string, any>;

function 临时库路径(): string {
  return join(mkdtempSync(join(tmpdir(), 'gta6存档库-')), 'gta6.sqlite');
}

async function 启动(选项: { 桥?: ReturnType<typeof 本地账号桥>; 存档库?: ReturnType<typeof 建SQLite存档库> }) {
  const instance = 创建应用(选项);
  await new Promise<void>(完成 => instance.server.listen(0, '127.0.0.1', 完成));
  return { instance, port: (instance.server.address() as { port: number }).port };
}

async function 连接(port: number, token: string) {
  const ws = new WebSocket(`ws://127.0.0.1:${port}/world`);
  const 消息表: 消息[] = [];
  ws.on('message', raw => 消息表.push(JSON.parse(String(raw))));
  await new Promise<void>((完成, 失败) => { ws.on('open', () => 完成()); ws.on('error', 失败); });
  ws.send(JSON.stringify({ type: 'hello', token, 协议版本 }));
  const 欢迎 = await 下一帧(消息表);
  return { ws, 消息表, 欢迎 };
}

async function 下一帧(消息表: 消息[]): Promise<消息> {
  for (let 次数 = 0; 次数 < 150; 次数++) {
    const 项 = 消息表.shift();
    if (项) return 项;
    await new Promise(完成 => setTimeout(完成, 20));
  }
  throw new Error('未收到消息');
}

async function 取玩家(instance: ReturnType<typeof 创建应用>, id: string) {
  for (let 次数 = 0; 次数 < 100; 次数++) {
    const 玩家 = instance.room.玩家.get(id);
    if (玩家) return 玩家;
    await new Promise(完成 => setTimeout(完成, 20));
  }
  throw new Error('玩家未加入房间');
}

test('存档库SQLite_写入读取删除往返且记录架构版本', async () => {
  const 库 = 建SQLite存档库(临时库路径());
  try {
    const 存档 = { ...初始玩家存档(), 位置: { x: 12.5, y: 3, z: -8.25 }, 朝向: 1.25, cash: 777 } as 玩家存档;
    await 库.写入(用户甲, 自动存档槽位, 存档);
    const 读回 = await 库.读取(用户甲, 自动存档槽位);
    assert.deepEqual(读回?.位置, 存档.位置);
    assert.equal(读回?.朝向, 1.25);
    assert.equal(读回?.cash, 777);
    assert.ok((读回?.saveVersion ?? 0) >= (存档.saveVersion ?? 0));
    assert.ok(权威存档架构版本 >= 2);
    const 最新 = await 库.读取最新(用户甲);
    assert.deepEqual(最新?.位置, 存档.位置);
    await 库.删除(用户甲, 自动存档槽位);
    assert.equal(await 库.读取(用户甲, 自动存档槽位), null);
  } finally {
    await 库.关闭();
  }
});

test('存档库SQLite_空账号与非法槽位不写入', async () => {
  const 库 = 建SQLite存档库(临时库路径());
  try {
    assert.equal(await 库.读取('', 自动存档槽位), null);
    assert.equal(await 库.读取(用户甲, '不存在'), null);
    await 库.写入('', 自动存档槽位, 初始玩家存档());
    await 库.写入(用户甲, '不存在', 初始玩家存档());
    assert.equal(await 库.读取最新(用户甲), null);
  } finally {
    await 库.关闭();
  }
});

test('取较新存档_按修订号取新并补齐设置', () => {
  const 旧 = { ...初始玩家存档(), saveVersion: 3, 位置: { x: 1, y: 0, z: 1 } } as 玩家存档;
  const 新 = { ...初始玩家存档(), saveVersion: 9, 位置: { x: 2, y: 0, z: 2 }, 设置: { 键位: { 前进: ['KeyI'] } } } as 玩家存档;
  const 结果 = 取较新存档(旧, 新)!;
  assert.equal(结果.saveVersion, 9);
  assert.deepEqual(结果.位置, { x: 2, y: 0, z: 2 });
  const 补齐 = 取较新存档({ ...旧, 设置: { 音频: { music: 0.3 } } }, { ...新, saveVersion: 10, 设置: undefined })!;
  assert.deepEqual(补齐.设置, { 音频: { music: 0.3 } });
  assert.equal(取较新存档(null, null), null);
});

test('载具位置_存档带上载具世界坐标并能恢复回原位', () => {
  const 甲房间 = new 世界房间();
  甲房间.加入(用户甲, '甲', 初始玩家存档());
  const 玩家 = 甲房间.玩家.get(用户甲)!;
  const 车 = (甲房间 as unknown as { 车辆: Map<string, { position: { x: number; y: number; z: number }; heading: number }> }).车辆.get('car-1')!;
  车.position = { x: 148.5, y: 0, z: -302.25 };
  车.heading = 2.5;
  玩家.position = { ...车.position };
  玩家.heading = 2.5;
  玩家.vehicleId = 'car-1';
  玩家.vehicleSeat = 'driver';
  玩家.本地模式 = 'car';
  const 存档 = 甲房间.存档(用户甲) as 玩家存档;
  assert.deepEqual(存档.载具位置, { 载具id: 'car-1', 位置: { x: 148.5, y: 0, z: -302.25 }, 朝向: 2.5 });

  const 乙房间 = new 世界房间();
  const 恢复 = 乙房间.加入(用户甲, '甲', 存档);
  const 新车 = (乙房间 as unknown as { 车辆: Map<string, { position: { x: number; z: number }; heading: number }> }).车辆.get('car-1')!;
  assert.equal(车.position.x, 148.5);
  assert.equal(新车.position.x, 148.5);
  assert.equal(新车.position.z, -302.25);
  assert.ok(Math.abs(新车.heading - 2.5) < 1e-9);
  assert.equal(恢复.vehicleId, 'car-1');
  assert.equal(恢复.vehicleSeat, 'driver');
  assert.deepEqual(恢复.position, { x: 148.5, y: 0, z: -302.25 });
});

test('载具位置_载具被他人占用时不挪动载具也不夺座', () => {
  const 房间 = new 世界房间();
  房间.加入('占用者', '乙', 初始玩家存档());
  const 占位 = 房间.玩家.get('占用者')!;
  占位.vehicleId = 'car-1';
  占位.vehicleSeat = 'driver';
  占位.本地模式 = 'car';
  const 玩家 = 房间.加入(用户甲, '甲', {
    ...初始玩家存档(),
    位置: { x: 500, y: 0, z: 500 },
    朝向: 0.7,
    载具座位: { 载具id: 'car-1', 座位: 'driver' },
    载具位置: { 载具id: 'car-1', 位置: { x: 900, y: 0, z: 900 }, 朝向: 1 }
  } as 玩家存档);
  const 车 = (房间 as unknown as { 车辆: Map<string, { position: { x: number; z: number } }> }).车辆.get('car-1')!;
  assert.equal(车.position.x === 900, false);
  assert.deepEqual(玩家.position, { x: 500, y: 0, z: 500 });
  assert.equal(玩家.vehicleId, null);
});

test('登录恢复_权威存档比账号库新时用权威库', async () => {
  const 路径 = 临时库路径();
  const 存档库 = 建SQLite存档库(路径);
  const 桥 = 本地账号桥({ 存档库 });
  桥.关闭();
  const 独立桥 = 本地账号桥();
  const 票 = 独立桥.sign(用户甲, '甲');
  await 存档库.写入(用户甲, 自动存档槽位, { ...初始玩家存档(), saveVersion: 12, cash: 4321, 位置: { x: 321, y: 0, z: -654 }, 朝向: 0.9 } as 玩家存档);
  const { instance, port } = await 启动({ 桥: 独立桥, 存档库 });
  try {
    const 客户端 = await 连接(port, 票);
    const 自己 = 客户端.欢迎.snapshot.self as 消息;
    assert.deepEqual([Math.round(自己.position.x), Math.round(自己.position.z)], [321, -654]);
    assert.ok(Math.abs(Number(自己.heading) - 0.9) < 1e-6);
    assert.equal(Number(自己.cash), 4321);
    客户端.ws.close();
  } finally {
    await 实例关闭(instance);
  }
});

test('会话替换_旧连接清理不会把新连接踢出房间', async () => {
  const 存档库 = 建SQLite存档库(临时库路径());
  const 桥 = 本地账号桥({ 存档库 });
  const 票 = 桥.sign(用户甲, '甲');
  const { instance, port } = await 启动({ 桥, 存档库 });
  try {
    const 甲 = await 连接(port, 票);
    const 玩家 = await 取玩家(instance, 用户甲);
    玩家.position = { x: 77, y: 0, z: 88 };
    const 乙 = await 连接(port, 票);
    await new Promise(完成 => setTimeout(完成, 1600));
    assert.ok(instance.room.玩家.has(用户甲), '新连接被旧连接的清理踢出了房间');
    assert.ok(Math.abs(instance.room.玩家.get(用户甲)!.position.x - 77) < 1e-6);
    const 自己 = (乙.欢迎.snapshot.self ?? {}) as 消息;
    assert.equal(自己.id, 用户甲);
    甲.ws.close();
    乙.ws.close();
  } finally {
    await 实例关闭(instance);
  }
});

test('设置持久化_重启后从权威库读回设置', async () => {
  const 路径 = 临时库路径();
  const 首启 = 建SQLite存档库(路径);
  const 桥 = 本地账号桥({ 存档库: 首启 });
  const 票 = 桥.sign(用户甲, '甲');
  const { instance, port } = await 启动({ 桥, 存档库: 首启 });
  const 在线 = await 连接(port, 票);
  const 设置 = { 音频: { music: 0.25 }, 键位: { 前进: ['KeyI'] } };
  const 写入 = await fetch(`http://127.0.0.1:${port}/api/settings`, { method: 'PUT', headers: { 'content-type': 'application/json', authorization: `Bearer ${票}` }, body: JSON.stringify({ 设置 }) });
  assert.equal(写入.status, 200);
  await new Promise(完成 => setTimeout(完成, 1300));
  在线.ws.close();
  await 实例关闭(instance);
  await 首启.关闭();

  const 重启库 = 建SQLite存档库(路径);
  assert.deepEqual((await 重启库.读取最新(用户甲))?.设置, 设置);
  await 重启库.关闭();
});

test('本地账号桥_有权威库时存档不再写账号库', async () => {
  const 存档库 = 建SQLite存档库(临时库路径());
  const 桥 = 本地账号桥({ 存档库 });
  try {
    await 桥.保存存档(用户甲, { ...初始玩家存档(), cash: 1234 } as 玩家存档);
    const 读回 = await 桥.读取存档(用户甲) as 玩家存档;
    assert.equal(读回.cash, 1234);
    assert.deepEqual((await 存档库.读取最新(用户甲))?.cash, 1234);
  } finally {
    await 存档库.关闭();
    桥.关闭();
  }
});

async function 实例关闭(instance: ReturnType<typeof 创建应用>) {
  await instance.关闭();
}
