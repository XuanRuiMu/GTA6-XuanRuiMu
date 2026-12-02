import { test } from 'node:test';
import assert from 'node:assert/strict';
import { 收藏领域, 收藏注册表, 收藏总数 } from '../../shared/domain/收藏领域.js';

const 条目 = 收藏注册表[0];

test('收藏_注册表条目结构完整', () => {
  assert.ok(收藏总数 >= 10);
  assert.ok(收藏注册表.every(项 => Number.isFinite(项.x) && Number.isFinite(项.z) && 项.titleKey.includes('收藏.') && 项.focus > 0));
  const id集合 = new Set(收藏注册表.map(项 => 项.id));
  assert.equal(id集合.size, 收藏总数);
});

test('收藏_距离过远被拒绝', () => {
  const 领域 = new 收藏领域();
  assert.equal(领域.收集('p1', 条目.id, { x: 条目.x + 50, y: 0, z: 条目.z }, 1000), '距离过远');
  assert.equal(领域.收集('p1', '不存在', { x: 条目.x, y: 0, z: 条目.z }, 1000), '条目不存在');
});

test('收藏_收集与重复收集', () => {
  const 领域 = new 收藏领域();
  assert.equal(领域.收集('p1', 条目.id, { x: 条目.x, y: 0, z: 条目.z }, 1000), '已收集');
  const 结算 = 领域.结算('p1', 条目.id);
  assert.equal(结算.ok, true);
  assert.ok(结算.focus > 0);
  assert.equal(领域.收集表('p1').length, 1);
  assert.equal(领域.收集('p1', 条目.id, { x: 条目.x, y: 0, z: 条目.z }, 1001), '已收集');
  assert.equal(领域.结算('p1', 条目.id).ok, false);
});

test('收藏_重复结算拒绝', () => {
  const 领域 = new 收藏领域();
  assert.equal(领域.结算('p1', 条目.id).ok, false);
  assert.equal(领域.收集('p1', 条目.id, { x: 条目.x, y: 0, z: 条目.z }, 1000), '已收集');
  assert.equal(领域.结算('p1', 条目.id).ok, true);
  assert.equal(领域.结算('p1', 条目.id).ok, false);
  assert.equal(领域.收集表('p1').length, 1);
});

test('收藏_恢复收集只认白名单', () => {
  const 领域 = new 收藏领域();
  领域.恢复收集('p1', [条目.id, '伪造条目', '', 'x'.repeat(100)]);
  assert.deepEqual(领域.收集表('p1'), [条目.id]);
});

test('收藏_随机事件带冷却与概率', () => {
  const 领域 = new 收藏领域(() => 0.5);
  const 第一次 = 领域.随机事件('p1', 1000);
  assert.ok(第一次.ok);
  if (第一次.ok) {
    assert.ok(第一次.focus > 0);
    assert.ok(['救护车', '警车追逐', '街头抢劫', 'UFO 目击', '动物救助'].includes(第一次.事件));
  }
  const 立即重复 = 领域.随机事件('p1', 2000);
  assert.equal(立即重复.ok, false);
  const 到期 = 领域.随机事件('p1', 1000 + 5 * 60 * 1000);
  assert.ok(到期.ok);
});

test('收藏_随机事件高概率被跳过', () => {
  const 领域 = new 收藏领域(() => 0.99);
  const 结果 = 领域.随机事件('p1', 1000);
  assert.equal(结果.ok, false);
});

test('收藏_动物互动专注有无猫粮减半', () => {
  const 领域 = new 收藏领域();
  assert.equal(领域.动物互动专注(10, true), 10);
  assert.equal(领域.动物互动专注(10, false), 5);
  assert.equal(领域.动物互动专注(-1, true), 0);
  assert.equal(领域.动物互动专注(NaN, true), 0);
});
