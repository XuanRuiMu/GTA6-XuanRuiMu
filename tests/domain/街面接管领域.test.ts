import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  判定街面接管,
  规范化街面车型,
  街面接管参数,
  街面接管文本键,
  type 街面接管输入
} from '../../shared/domain/街面接管领域.js';

const 基础: 街面接管输入 = {
  存活: true,
  在车: false,
  室内: false,
  本地模式: 'person',
  玩法锁定: false,
  目标: { x: 0.8, z: 0 },
  玩家位置: { x: 0, z: 0 },
  他人在场: [],
  目标在道路: true,
  现在: 10_000,
  上次接管: Number.NEGATIVE_INFINITY
};

test('街面接管_正常目标允许', () => {
  assert.deepEqual(判定街面接管(基础), { 允许: true });
});

test('街面接管_目标不存在给明确码', () => {
  assert.deepEqual(判定街面接管({ ...基础, 目标: null }), { 允许: false, 码: 'TRAFFIC_NOT_FOUND', 距离米: null });
  assert.deepEqual(判定街面接管({ ...基础, 玩家位置: null }), { 允许: false, 码: 'TRAFFIC_NOT_FOUND', 距离米: null });
  assert.deepEqual(判定街面接管({ ...基础, 目标: { x: Number.NaN, z: 0 } }), { 允许: false, 码: 'TRAFFIC_NOT_FOUND', 距离米: null });
});

test('街面接管_太远判失败并给判定距离', () => {
  const 结果 = 判定街面接管({ ...基础, 目标: { x: 街面接管参数.接管半径米 + 2, z: 0 } });
  assert.equal(结果.允许, false);
  if (结果.允许) return;
  assert.equal(结果.码, 'TRAFFIC_TOO_FAR');
  assert.ok(typeof 结果.距离米 === 'number' && 结果.距离米 > 街面接管参数.接管半径米);
});

test('街面接管_目标被其他玩家占用判失败', () => {
  const 结果 = 判定街面接管({ ...基础, 他人在场: [{ x: 1, z: 0.5 }] });
  assert.equal(结果.允许, false);
  if (结果.允许) return;
  assert.equal(结果.码, 'TRAFFIC_OCCUPIED');
});

test('街面接管_模式与冷却与玩法锁', () => {
  for (const 输入 of [{ ...基础, 在车: true }, { ...基础, 存活: false }, { ...基础, 本地模式: 'car' }, { ...基础, 玩法锁定: true }]) {
    const 结果 = 判定街面接管(输入);
    assert.equal(结果.允许, false);
    if (结果.允许) continue;
    assert.equal(结果.码, 'TRAFFIC_LOCKED');
  }
  const 冷却 = 判定街面接管({ ...基础, 现在: 10_500, 上次接管: 10_000 });
  assert.equal(冷却.允许, false);
  if (!冷却.允许) assert.equal(冷却.码, 'TRAFFIC_COOLDOWN');
});

test('街面接管_车型白名单与拒绝文案', () => {
  assert.equal(规范化街面车型('suv'), 'suv');
  assert.equal(规范化街面车型('不存在的车'), 街面接管参数.默认车型);
  assert.equal(规范化街面车型(7), 街面接管参数.默认车型);
  assert.ok(街面接管文本键('TRAFFIC_NOT_FOUND').startsWith('载具.拒绝.'));
  assert.ok(街面接管文本键('TRAFFIC_OCCUPIED').includes('被占用'));
});
