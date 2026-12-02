import { test } from 'node:test';
import assert from 'node:assert/strict';
import { 潜水领域, 水面高度, 最大潜水深度, 最低潜水高度, 发现注册表, 潜水参数 } from '../../shared/domain/潜水领域.js';

const 合法水域 = { x: -2110, y: -2.2, z: -5600 };

test('发现注册表_固定33项_全部落在可进入水域', () => {
  assert.equal(发现注册表.length, 33);
  assert.equal(new Set(发现注册表.map(point => point.id)).size, 33);
  for (const point of 发现注册表) {
    assert.equal(point.来源, '当前海岸线派生的可玩数据');
    assert.ok(point.x >= -2390 && point.x <= 2290, point.id);
    assert.ok(point.z >= -7090 && point.z <= 6512, point.id);
    assert.ok(point.y < 水面高度 && point.y >= 水面高度 - 最大潜水深度, point.id);
  }
});

test('潜水进入_合法水域与载具状态_进入后获得初始氧气', () => {
  const domain = new 潜水领域();
  const result = domain.进入('甲', { id: '甲', 坐标: 合法水域, 存活: true, 在载具中: false }, 'enter', 1);
  assert.equal(result?.reason, 'ENTERED');
  assert.deepEqual(domain.快照('甲'), { active: true, position: { ...合法水域 }, verticalInput: 0, oxygen: 潜水参数.最大氧气, elapsed: 0, foundIds: [] });
});

test('潜水进入_重复进入或水中载具或死亡_均拒绝', () => {
  const domain = new 潜水领域();
  const player = { id: '甲', 坐标: 合法水域, 存活: true, 在载具中: false };
  assert.ok(domain.进入('甲', player, 'enter'));
  assert.equal(domain.进入('甲', player, 'enter')?.reason, 'ALREADY_ACTIVE');
  assert.equal(domain.进入('乙', { ...player, id: '乙', 存活: false }, 'enter')?.reason, 'NOT_ALIVE');
  assert.equal(domain.进入('丙', { ...player, id: '丙', 在载具中: true }, 'enter')?.reason, 'IN_VEHICLE');
});

test('潜水进入_陆地或异常坐标_由服务端拒绝且不创建状态', () => {
  const domain = new 潜水领域();
  const player = { id: '甲', 坐标: 合法水域, 存活: true, 在载具中: false };
  assert.equal(domain.进入('甲', { ...player, 坐标: { x: 0, y: 0, z: 0 } }, 'enter')?.reason, 'NOT_IN_WATER');
  assert.equal(domain.进入('甲', { ...player, 坐标: { x: Number.NaN, y: -3, z: 100 } }, 'enter')?.reason, 'INVALID_POSITION');
  assert.equal(domain.进入('甲', player, 'enter')?.reason, 'ENTERED');
});

test('潜水输入_vertical与exit合法_未知动作和非数值被拒绝', () => {
  const domain = new 潜水领域();
  const player = { id: '甲', 坐标: 合法水域, 存活: true, 在载具中: false };
  domain.进入('甲', player, 'enter');
  assert.ok(domain.输入('甲', player, 'vertical', -1));
  assert.equal(domain.快照('甲')?.verticalInput, -1);
  assert.ok(domain.输入('甲', player, 'vertical', '0.5'));
  assert.equal(domain.快照('甲')?.verticalInput, 0);
  assert.ok(domain.输入('甲', player, 'exit'));
  assert.equal(domain.快照('甲')?.active, false);
  assert.equal(domain.输入('甲', player, 'vertical', 1)?.reason, 'NOT_ACTIVE');
});

test('潜水推进_垂直输入驱动高度变化且受最大深度约束', () => {
  const domain = new 潜水领域();
  const player = { id: '甲', 坐标: { ...合法水域, y: -20 }, 存活: true, 在载具中: false };
  domain.进入('甲', player, 'enter');
  domain.输入('甲', player, 'vertical', -1);
  domain.推进('甲', 2);
  assert.equal(domain.快照('甲')?.position.y, -20 - 潜水参数.下潜速度 * 2);
  domain.推进('甲', 5);
  domain.推进('甲', 5);
  assert.equal(domain.快照('甲')?.position.y, 最低潜水高度);
  domain.输入('甲', player, 'vertical', 1);
  domain.推进('甲', 1);
  assert.equal(domain.快照('甲')?.position.y, 最低潜水高度 + 潜水参数.上潜速度);
});

test('潜水推进_非法秒数与未进入状态_不产生结果', () => {
  const domain = new 潜水领域();
  assert.equal(domain.推进('甲', 1), null);
  const player = { id: '甲', 坐标: 合法水域, 存活: true, 在载具中: false };
  domain.进入('甲', player, 'enter');
  assert.equal(domain.推进('甲', -1), null);
  assert.equal(domain.推进('甲', Number.NaN), null);
  assert.equal(domain.推进('甲', 0.4)?.elapsed, 0.4);
  assert.equal(domain.推进('甲', 0.05)?.elapsed, 0.45);
  assert.equal(domain.推进('甲', 0.01), null);
  assert.equal(domain.推进('甲', 6), null);
  assert.equal(domain.快照('甲')?.elapsed, 0.45);
});

test('潜水氧气_持续消耗后强制上浮_拒绝继续发现', () => {
  const domain = new 潜水领域();
  const player = { id: '甲', 坐标: { ...合法水域, y: -20 }, 存活: true, 在载具中: false };
  domain.进入('甲', player, 'enter');
  for (let i = 0; i < 60; i++) domain.推进('甲', 1);
  const state = domain.快照('甲');
  assert.equal(state?.oxygen, 0);
  assert.equal(state?.active, false);
  assert.equal(state?.position.y, 水面高度);
  assert.equal(domain.发现('甲', 发现注册表[0].id, null, 60)?.reason, 'NOT_ACTIVE');
});

test('潜水发现_距离内登记_距离外与重复发现被拒绝', () => {
  const domain = new 潜水领域();
  const point = 发现注册表[0];
  const player = { id: '甲', 坐标: { ...point }, 存活: true, 在载具中: false };
  domain.进入('甲', player, 'enter');
  const first = domain.发现('甲', point.id, { ...point }, 0);
  assert.deepEqual(first, { ok: true, reason: 'DISCOVERED', reward: 250 });
  assert.deepEqual(domain.快照('甲')?.foundIds, [point.id]);
  assert.equal(domain.发现('甲', point.id, { ...point }, 0)?.reason, 'ALREADY_FOUND');
  assert.equal(domain.发现('甲', 发现注册表[1].id, { ...point }, 0)?.reason, 'OUT_OF_RANGE');
  assert.equal(domain.发现('甲', 'unknown', { ...point }, 0)?.reason, 'UNKNOWN_POINT');
});

test('潜水发现_伪造observed坐标不改变距离判定', () => {
  const domain = new 潜水领域();
  const point = 发现注册表[3];
  const player = { id: '甲', 坐标: { ...point, y: point.y - 13 }, 存活: true, 在载具中: false };
  domain.进入('甲', player, 'enter');
  assert.equal(domain.发现('甲', point.id, { ...point }, 0)?.reason, 'OUT_OF_RANGE');
  player.坐标 = { ...point };
  domain.退出('甲');
  assert.equal(domain.进入('甲', player, 'enter')?.reason, 'ENTERED');
  assert.equal(domain.发现('甲', point.id, { ...point, x: point.x + 999 }, 0)?.reason, 'DISCOVERED');
  assert.equal(domain.发现('甲', point.id, { ...point, x: point.x + 999 }, 1)?.reason, 'ALREADY_FOUND');
});

test('潜水发现_未按发现键或过期发现请求_由服务端拒绝', () => {
  const domain = new 潜水领域();
  const point = 发现注册表[4];
  const player = { id: '甲', 坐标: { ...point }, 存活: true, 在载具中: false };
  domain.进入('甲', player, 'enter');
  assert.equal(domain.发现('甲', point.id, { ...point }, undefined)?.reason, 'INVALID_TIMESTAMP');
  assert.equal(domain.发现('甲', point.id, { ...point }, Number.NaN)?.reason, 'INVALID_TIMESTAMP');
  domain.推进('甲', 2);
  assert.equal(domain.发现('甲', point.id, { ...point }, 0)?.reason, 'STALE_REQUEST');
});

test('潜水存档_只保存已知发现_恢复时过滤非法编号并去重', () => {
  const domain = new 潜水领域();
  const first = 发现注册表[0];
  const player = { id: '甲', 坐标: { ...first }, 存活: true, 在载具中: false };
  domain.进入('甲', player, 'enter');
  domain.发现('甲', first.id, { ...first }, 0);
  const save = domain.存档('甲');
  assert.deepEqual(save, [first.id]);
  const restored = new 潜水领域();
  const restoredPlayer = { ...player, id: '乙', 坐标: { ...合法水域, y: -8 } };
  assert.equal(restored.恢复('乙', restoredPlayer, [first.id, first.id, 'unknown', 123, null]), true);
  assert.deepEqual(restored.存档('乙'), [first.id]);
  assert.equal(restored.快照('乙')?.active, false);
  assert.equal(restored.恢复('乙', restoredPlayer, [first.id]), false);
});

test('潜水恢复_空存档与未知编号_过滤后保留合法编号', () => {
  const domain = new 潜水领域();
  const player = { id: '甲', 坐标: 合法水域, 存活: true, 在载具中: false };
  assert.equal(domain.恢复('甲', player, null), false);
  assert.equal(domain.恢复('甲', player, ['unknown']), true);
  assert.deepEqual(domain.存档('甲'), []);
  const restored = new 潜水领域();
  assert.equal(restored.恢复('乙', { ...player, id: '乙' }, [发现注册表[1].id]), true);
  assert.equal(restored.恢复('乙', { ...player, id: '乙' }, [发现注册表[2].id]), false);
  assert.deepEqual(restored.存档('乙'), [发现注册表[1].id]);
});

test('潜水退出_清空气泡但保留已发现存档', () => {
  const domain = new 潜水领域();
  const point = 发现注册表[1];
  const player = { id: '甲', 坐标: { ...point }, 存活: true, 在载具中: false };
  domain.进入('甲', player, 'enter');
  domain.发现('甲', point.id, { ...point }, 0);
  domain.输入('甲', player, 'exit');
  assert.equal(domain.快照('甲')?.active, false);
  assert.deepEqual(domain.存档('甲'), [point.id]);
  assert.equal(domain.输入('甲', player, 'enter')?.reason, 'ENTERED');
  assert.equal(domain.快照('甲')?.foundIds.length, 1);
});
