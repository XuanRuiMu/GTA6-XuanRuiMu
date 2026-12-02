import { test } from 'node:test';
import { 协议版本 } from '../../shared/protocol/消息协议.js';
import assert from 'node:assert/strict';
import { 解析客户端消息 } from '../../shared/protocol/消息协议.js';

test('协议_玩法消息保留可选下注和动物互动类型', () => {
  assert.deepEqual(解析客户端消息(JSON.stringify({ type: 'casino:play', gameId: 'blackjack', bet: 100 })), { type: 'casino:play', gameId: 'blackjack', bet: 100 });
  assert.deepEqual(解析客户端消息(JSON.stringify({ type: 'animal:interact', animalId: 'cat-1', interaction: 'praise' })), { type: 'animal:interact', animalId: 'cat-1', interaction: 'praise' });
});

test('协议_赌局roundId_保留合法值并拒绝空值或超长', () => {
  assert.deepEqual(解析客户端消息(JSON.stringify({ type: 'casino:play', gameId: 'blackjack', roundId: 'round-a' })), { type: 'casino:play', gameId: 'blackjack', roundId: 'round-a' });
  assert.equal(解析客户端消息(JSON.stringify({ type: 'casino:play', gameId: 'blackjack', roundId: '' })), null);
  assert.equal(解析客户端消息(JSON.stringify({ type: 'casino:play', gameId: 'blackjack', roundId: 'x'.repeat(129) })), null);
});

test('协议_恢复令牌与角色输入_合法值通过', () => {
  const hello = 解析客户端消息(JSON.stringify({ type: 'hello', token: 'token', 协议版本, resumeToken: 'resume' }));
  assert.equal(hello?.type, 'hello');
  const input = 解析客户端消息(JSON.stringify({ type: 'input', sequence: 1, clientTime: 1, moveX: 0, moveY: 1, lookX: 0, lookY: 0, actions: [], character: 'jason' }));
  assert.equal(input?.type, 'input');
});

test('协议_任务完成消息_仅接受无客户端结果的白名单请求', () => {
  assert.deepEqual(解析客户端消息(JSON.stringify({ type: 'mission:complete' })), { type: 'mission:complete' });
  assert.equal(解析客户端消息(JSON.stringify({ type: 'mission:complete', reward: 999 })), null);
});

test('协议_非法下注与动物互动_拒绝', () => {
  assert.equal(解析客户端消息(JSON.stringify({ type: 'casino:play', gameId: 'blackjack', bet: -1 })), null);
  assert.equal(解析客户端消息(JSON.stringify({ type: 'animal:interact', animalId: 'cat-1', interaction: 'invalid' })), null);
  assert.equal(解析客户端消息(JSON.stringify({ type: 'room:invite', targetId: '' })), null);
});
