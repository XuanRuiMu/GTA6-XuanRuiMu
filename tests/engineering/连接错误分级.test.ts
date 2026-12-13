import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { 是连接级错误码 } from '../../shared/protocol/消息协议.js';

test('连接错误分级_只有握手与会话错误算连接级', () => {
  for (const 码 of ['AUTH_FAILED', 'SESSION_REPLACED', 'NOT_AUTHENTICATED', 'PROTOCOL_MISMATCH']) assert.equal(是连接级错误码(码), true, 码);
  for (const 码 of ['BAD_MESSAGE', 'FEEDBACK_UNAVAILABLE', 'SERVER_ERROR', 'STORAGE_CARRY_FULL', '', undefined, null, 17, {}]) assert.equal(是连接级错误码(码), false, String(码));
});

test('连接错误分级_客户端错误分支先分级再决定是否写离线', () => {
  const 源码 = readFileSync(new URL('../../client/gameplay/世界客户端.ts', import.meta.url), 'utf8');
  const 起 = 源码.indexOf("if (message.type === 'error')");
  assert.ok(起 >= 0, '必须保留 error 回执分支');
  const 段 = 源码.slice(起, 起 + 900);
  assert.ok(段.includes('是连接级错误码(码)'), 'error 分支必须调用是连接级错误码');
  const 分级位 = 段.indexOf('是连接级错误码(码)');
  const 离线位 = 段.indexOf("this.设置状态(取文本('离线'))");
  assert.ok(离线位 > 分级位, "写「离线」必须发生在分级之后");
  assert.ok(段.includes("message.messageKey, '操作失败'"), '业务错误必须走提示通道');
  assert.ok(!/BAD_MESSAGE[\s\S]{0,120}设置状态/.test(段), 'BAD_MESSAGE 不得直接写离线');
});
