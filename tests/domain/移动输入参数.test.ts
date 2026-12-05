import { test } from 'node:test';
import assert from 'node:assert/strict';
import { 解析客户端消息 } from '../../shared/protocol/消息协议.js';
import { 夹移动输入过期毫秒, 移动输入过期默认毫秒, 移动输入过期范围, 输入已过期 } from '../../shared/domain/移动输入参数.js';
import { 室内场所表, 房间中心, 房间旋转 } from '../../shared/domain/室内场所.js';

const 场所 = 室内场所表['shang-dian-bianli'];
const 室内 = { 场所: 场所.id, x: 0.5, z: -3, heading: 0.2, 旋转: 房间旋转(场所), 半宽: 场所.房间.宽 / 2, 半深: 场所.房间.深 / 2, 中心: 房间中心(场所) };
const 原始 = { type: 'input', sequence: 1, clientTime: 1, moveX: 0, moveY: 0, lookX: 0, lookY: 0, actions: [] };

test('移动输入过期_默认值与范围夹取', () => {
  assert.equal(夹移动输入过期毫秒(undefined), 移动输入过期默认毫秒);
  assert.equal(夹移动输入过期毫秒(Number.NaN), 移动输入过期默认毫秒);
  assert.equal(夹移动输入过期毫秒(0), 移动输入过期范围.最小);
  assert.equal(夹移动输入过期毫秒(999999), 移动输入过期范围.最大);
  assert.equal(夹移动输入过期毫秒(900), 900);
  assert.ok(移动输入过期默认毫秒 >= 移动输入过期范围.最小 && 移动输入过期默认毫秒 <= 移动输入过期范围.最大);
});

test('移动输入过期_按最近输入时刻判定', () => {
  const 现在 = 1_000_000;
  assert.equal(输入已过期(Number.NEGATIVE_INFINITY, 现在), true);
  assert.equal(输入已过期(Number.NaN, 现在), true);
  assert.equal(输入已过期(0, 0), false);
  assert.equal(输入已过期(现在 - 100, 现在), false);
  assert.equal(输入已过期(现在 - 移动输入过期默认毫秒 - 1, 现在), true);
  assert.equal(输入已过期(现在 - 10, 现在, 移动输入过期范围.最大), false);
});

test('消息解析_保留室内载荷与显式离室', () => {
  const 有室内 = 解析客户端消息(JSON.stringify({ ...原始, 室内 }));
  assert.ok(有室内 && 有室内.type === 'input');
  assert.deepEqual(有室内.室内, 室内);
  const 离室 = 解析客户端消息(JSON.stringify({ ...原始, 室内: null }));
  assert.ok(离室 && 离室.type === 'input');
  assert.equal(离室.室内, null);
  const 无室内 = 解析客户端消息(JSON.stringify(原始));
  assert.ok(无室内 && 无室内.type === 'input');
  assert.equal(无室内.室内, undefined);
});

test('消息解析_拒绝伪造或残缺的室内载荷', () => {
  for (const 坏 of [
    { ...室内, 场所: '' },
    { ...室内, x: 'x' },
    { ...室内, 半宽: 0 },
    { ...室内, 半深: 999 },
    { ...室内, 中心: null },
    {},
    true
  ]) {
    assert.equal(解析客户端消息(JSON.stringify({ ...原始, 室内: 坏 })), null, JSON.stringify(坏));
  }
});
