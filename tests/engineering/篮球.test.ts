import { test } from 'node:test';
import assert from 'node:assert/strict';
import { 世界房间 } from '../../server/world/世界房间.js';
import { 解析客户端消息 } from '../../shared/protocol/消息协议.js';
import { 篮球场地, 篮球投篮上限 } from '../../shared/domain/篮球场地.js';

type 测试玩家 = { position: { x: number; y: number; z: number }; 篮球冷却到: number };
type 测试房间 = { 玩家: Map<string, 测试玩家> };

function 就位(房间: 世界房间, id = 'p1'): void {
  const 玩家 = (房间 as unknown as 测试房间).玩家.get(id);
  assert.ok(玩家);
  玩家.position = { x: 篮球场地.中心X, y: 0, z: 篮球场地.中心Z };
}

function 取目标(房间: 世界房间, id = 'p1'): number {
  const 目标 = 房间.快照(id).self?.篮球目标;
  assert.ok(typeof 目标 === 'number');
  return 目标;
}

test('篮球_协议键名_客户端载荷可被协议解析', () => {
  const 消息 = 解析客户端消息(JSON.stringify({ type: 'basketball:shoot', release: 0.42 }));
  assert.equal(消息?.type, 'basketball:shoot');
  assert.equal(解析客户端消息(JSON.stringify({ type: 'basketball:shoot', 释放值: 0.42 })), null);
  assert.equal(解析客户端消息(JSON.stringify({ type: 'basketball:shoot', release: 1.5 })), null);
  assert.equal(解析客户端消息(JSON.stringify({ type: 'basketball:shoot', release: -0.1 })), null);
});

test('篮球_开始投篮会话_设置目标与计时', () => {
  const 房间 = new 世界房间();
  房间.加入('p1', 'Player 1', null, 'tok1');
  就位(房间);
  assert.equal(房间.动作('p1', 'basketball:start'), true);
  const 快照 = 房间.快照('p1');
  assert.equal(快照.self?.篮球进行中, true);
  assert.equal(快照.self?.篮球得分, 0);
  assert.equal(快照.self?.篮球投篮数, 0);
  assert.ok(快照.self ? (快照.self.篮球剩余毫秒 ?? 0) > 0 : false);
  assert.ok(快照.self ? (快照.self.篮球目标 ?? 0) >= 0.25 && (快照.self.篮球目标 ?? 0) <= 0.75 : false);
});

test('篮球_远离球场_服务端拒绝开局', () => {
  const 房间 = new 世界房间();
  房间.加入('p1', 'Player 1', null, 'tok1');
  const 玩家 = (房间 as unknown as 测试房间).玩家.get('p1');
  assert.ok(玩家);
  玩家.position = { x: 篮球场地.中心X + 5000, y: 0, z: 篮球场地.中心Z - 8000 };
  assert.equal(房间.动作('p1', 'basketball:start'), false);
  就位(房间);
  assert.equal(房间.动作('p1', 'basketball:start'), true);
});

test('篮球_命中与未中判定_每球重掷目标', () => {
  const 房间 = new 世界房间();
  房间.加入('p1', 'Player 1', null, 'tok1');
  就位(房间);
  房间.动作('p1', 'basketball:start');
  assert.equal(房间.动作('p1', 'basketball:shoot', 取目标(房间)), true);
  const 投篮后目标 = 取目标(房间);
  assert.equal(房间.动作('p1', 'basketball:shoot', 投篮后目标 + 0.2), true);
  const 快照 = 房间.快照('p1');
  assert.equal(快照.self?.篮球得分, 1);
  assert.equal(快照.self?.篮球投篮数, 2);
  assert.equal(快照.self?.篮球进行中, true);
  assert.notEqual(取目标(房间), 投篮后目标 + 0.2);
});

test('篮球_上限次投篮后结束_按墙钟冷却且重启后仍生效', () => {
  const 房间 = new 世界房间();
  房间.加入('p1', 'Player 1', null, 'tok1');
  就位(房间);
  房间.动作('p1', 'basketball:start');
  const 目标 = 取目标(房间);
  for (let i = 0; i < 篮球投篮上限; i++) assert.equal(房间.动作('p1', 'basketball:shoot', 目标), true);
  const 快照 = 房间.快照('p1');
  assert.equal(快照.self?.篮球投篮数, 篮球投篮上限);
  assert.equal(快照.self?.篮球进行中, false);
  const 现在 = Date.now();
  const 玩家 = (房间 as unknown as 测试房间).玩家.get('p1');
  assert.ok(玩家 ? 玩家.篮球冷却到 > 现在 : false);
  assert.ok(快照.self ? (快照.self.篮球冷却到 ?? 0) > 现在 : false);
  assert.equal(房间.动作('p1', 'basketball:shoot', 目标), false);
  assert.equal(房间.动作('p1', 'basketball:start'), false);
  const 新房间 = new 世界房间();
  新房间.加入('p1', 'Player 1', 房间.存档('p1'), 'tok2');
  就位(新房间);
  assert.equal(新房间.动作('p1', 'basketball:start'), false);
});

test('篮球_释放值越界_拒绝', () => {
  const 房间 = new 世界房间();
  房间.加入('p1', 'Player 1', null, 'tok1');
  就位(房间);
  房间.动作('p1', 'basketball:start');
  assert.equal(房间.动作('p1', 'basketball:shoot', -0.1), false);
  assert.equal(房间.动作('p1', 'basketball:shoot', 1.1), false);
  assert.equal(房间.动作('p1', 'basketball:shoot', Number.NaN), false);
});

test('篮球_推进耗尽计时_结束并冷却', () => {
  const 房间 = new 世界房间();
  房间.加入('p1', 'Player 1', null, 'tok1');
  就位(房间);
  房间.动作('p1', 'basketball:start');
  for (let i = 0; i < 100; i++) 房间.推进(0.25);
  const 快照 = 房间.快照('p1');
  assert.equal(快照.self?.篮球剩余毫秒, 0);
  assert.equal(快照.self?.篮球进行中, false);
  assert.ok((房间 as unknown as 测试房间).玩家.get('p1')!.篮球冷却到 > Date.now());
});
