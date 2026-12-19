import { test } from 'node:test';
import assert from 'node:assert/strict';
import { 创建账号事件处理器 } from '../../server/网络/账号事件.js';

function 发(请求: Record<string, unknown>, 令牌: string | null = 'test-internal-token') {
  const 状态: { 码: number; 体: Record<string, unknown> } = { 码: 0, 体: {} };
  const 响应 = {
    setHeader() {
      return 响应;
    },
    status(码: number) {
      状态.码 = 码;
      return 响应;
    },
    json(体: Record<string, unknown>) {
      状态.体 = 体;
      return 响应;
    }
  };
  const 处理器 = 创建账号事件处理器({ 内部令牌: 'test-internal-token', 记录: () => undefined });
  处理器(
    {
      headers: 令牌 === null ? {} : { 'x-nei-bu-ling-pai': 令牌 },
      method: 'POST',
      originalUrl: '/nei-bu/zhang-hao/事件',
      body: 请求
    } as never,
    响应 as never,
    (() => undefined) as never
  );
  return 状态;
}

test('账号事件_无令牌或错令牌一律 401', () => {
  assert.equal(发({ 事件: '注销收尾', 用户ID: 'u1' }, null).码, 401);
  assert.equal(发({ 事件: '注销收尾', 用户ID: 'u1' }, 'wrong').码, 401);
});

test('账号事件_未知事件与非法用户 ID 400', () => {
  assert.equal(发({ 事件: '未知事件', 用户ID: 'u1' }).码, 400);
  assert.equal(发({ 事件: '注销收尾', 用户ID: '' }).码, 400);
  assert.equal(发({ 事件: '注销收尾', 用户ID: '../删库' }).码, 400);
});

test('账号事件_注销收尾只保留合法媒体哈希并去重', () => {
  const 合法 = 'a'.repeat(64);
  const 结果 = 发({
    事件: '注销收尾',
    用户ID: '11111111-1111-1111-1111-111111111111',
    待删媒体: [合法, 合法.toUpperCase(), 'zzz', 42, null, 'b'.repeat(63)]
  });
  assert.equal(结果.码, 200);
  assert.equal((结果.体.shu_ju as Record<string, unknown>).待删媒体数, 1);
  assert.equal((结果.体.shu_ju as Record<string, unknown>).已删除媒体, 0);
});

test('账号事件_空媒体列表也返回成功（GTA6 无用户媒体时是可重放的空操作）', () => {
  const 结果 = 发({ 事件: '注销收尾', 用户ID: '22222222-2222-2222-2222-222222222222', 待删媒体: [] });
  assert.equal(结果.码, 200);
  assert.equal((结果.体.shu_ju as Record<string, unknown>).待删媒体数, 0);
});
