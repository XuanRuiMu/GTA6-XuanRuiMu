import { test } from 'node:test';
import { 协议版本 } from '../../shared/protocol/消息协议.js';
import assert from 'node:assert/strict';
import { 解析客户端消息 } from '../../shared/protocol/消息协议.js';
import { 世界房间 } from '../../server/world/世界房间.js';
import { 从存档创建玩家, 初始玩家存档 } from '../../shared/domain/玩家状态.js';
import { 共享账号桥 } from '../../server/persistence/共享账号桥.js';
import { 本地账号桥 } from '../../server/persistence/账号桥接.js';

test('故障隔离_非法包一律返回 null 不抛异常', () => {
  const 样本 = ['', 'null', '[]', '123', '"text"', '{', '{"type":123}', '{"type":"unknown"}', '{"type":"input"}', '{"type":"input","sequence":1,"clientTime":0,"moveX":0,"moveY":0,"lookX":0,"lookY":0,"actions":[1,2]}', JSON.stringify({ type: 'hello', token: 'x'.repeat(5000) , 协议版本}), JSON.stringify({ type: 'rob:phase', phase: 'nope' }), JSON.stringify({ type: 'play:act', value: 2 }), JSON.stringify({ type: 'collect:take' })];
  for (const 样本值 of 样本) assert.equal(解析客户端消息(样本值), null);
  assert.equal(解析客户端消息('x'.repeat(9000)), null);
});

test('故障隔离_坏存档降级到默认值不崩', () => {
  const 坏档 = [
    null, {}, { version: 99, cash: -1, health: 1e9, weapons: 'bad' },
    { weapons: { pistol: { magazine: -5, reserve: 'x' } }, missionProgress: { unknown: 5 } },
    { 位置: { x: 'a', y: null, z: Infinity }, 本地模式: 'diving', 氧气: -100 },
    { 玩法场次: { 台球: -1, 伪造玩法: 5 }, 玩法金牌: { 台球: 1e9 }, 钓鱼图鉴: [1, 'x', 'x'] }
  ];
  for (const 档 of 坏档) {
    const 玩家 = 从存档创建玩家('u1', '测试', 档);
    assert.equal(Number.isFinite(玩家.cash), true);
    assert.ok(玩家.cash >= 0);
    assert.equal(Number.isFinite(玩家.health), true);
    assert.ok(玩家.health >= 1 && 玩家.health <= 100);
    assert.equal(typeof 玩家.玩法场次, 'object');
    assert.deepEqual(玩家.钓鱼图鉴.filter(项 => typeof 项 === 'string'), 玩家.钓鱼图鉴);
  }
  const 房间 = new 世界房间();
  const 玩家 = 房间.加入('u1', '甲', { cash: 'not-a-number', 焦点: 'x' });
  assert.equal(玩家.cash, 500);
});

test('故障隔离_单玩家非法动作不影响其他玩家推进', () => {
  const 房间 = new 世界房间();
  房间.加入('a', '甲', null);
  房间.加入('b', '乙', null);
  房间.玩家.get('a')!.position = { x: 0, y: 0, z: 0 };
  房间.玩家.get('b')!.position = { x: 0, y: 0, z: 0 };
  assert.equal(房间.动作('a', 'rob:phase', 'cashier'), false);
  assert.equal(房间.动作('a', 'play:act', 5), false);
  assert.equal(房间.动作('a', '不存在的动作'), false);
  房间.提交输入('b', { sequence: 1, clientTime: 1, moveX: 0, moveY: 1, lookX: 0, lookY: 0, actions: [] });
  for (let 索引 = 0; 索引 < 10; 索引++) 房间.推进(0.05);
  assert.ok(房间.快照('b').players[0]?.position);
  assert.equal(房间.快照('b').players.length, 2);
});

test('故障隔离_数据库连接不可达时验证降级且不抛', async () => {
  const 原密钥 = process.env.GTA6_JWT_SECRET;
  process.env.GTA6_JWT_SECRET = 'test-secret';
  const 桥 = 共享账号桥({ 连接串: 'postgresql://u:p@127.0.0.1:1/nonexistent' });
  try {
    const 结果 = await 桥.验证('bad-token');
    assert.equal(结果.ok, false);
    assert.equal(结果.ok ? '' : 结果.原因, '令牌无效');
    const 令牌 = 本地账号桥().sign('00000000-0000-4000-8000-000000000000', '甲');
    const 异常结果 = await 桥.验证(令牌);
    assert.equal(异常结果.ok, false);
    assert.equal(异常结果.ok ? '' : 异常结果.原因, '服务异常');
    await assert.rejects(桥.保存存档('00000000-0000-4000-8000-000000000000', 初始玩家存档()));
  } finally {
    await 桥.结束();
    if (原密钥 === undefined) delete process.env.GTA6_JWT_SECRET; else process.env.GTA6_JWT_SECRET = 原密钥;
  }
});
