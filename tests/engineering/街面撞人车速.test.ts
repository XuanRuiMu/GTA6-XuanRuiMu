import { test } from 'node:test';
import assert from 'node:assert/strict';
import { 街面撞人车速 } from '../../client/world/js/交通.js';
import { 客户端帧文本 } from '../../client/gameplay/世界客户端.js';
import { 解析客户端消息 } from '../../shared/protocol/消息协议.js';
import { 街面撞人档位 } from '../../shared/domain/载具撞人领域.js';
import { 世界房间 } from '../../server/world/世界房间.js';
import { 东西道路Z } from '../../shared/domain/罪恶都市世界.js';

test('街面撞人车速_取载具自身车速并夹在协议上限内', () => {
  assert.equal(街面撞人车速(18), 18);
  assert.equal(街面撞人车速(-12.5), 12.5, '倒车撞击按车速大小上报');
  assert.equal(街面撞人车速(3000), 60, '超高车速必须夹到协议上限');
  assert.equal(街面撞人车速(Number.NaN), 0);
  assert.equal(街面撞人车速(undefined), 0);
  assert.equal(街面撞人车速('14'), 14);
});

test('街面撞人上报_发出去的就是能过服务端车速校验的帧', () => {
  const 车速 = 街面撞人车速(22);
  assert.ok(车速 > 0);
  const 文本帧 = 客户端帧文本('traffic:struck', { x: 512.25, z: 4802.5, speed: Number(车速.toFixed(2)) });
  assert.ok(文本帧, '修正后的帧必须能过客户端协议闸门');
  const 解析 = 解析客户端消息(文本帧!) as { speed: number };
  assert.equal(解析.speed, Number(车速.toFixed(2)));
  assert.equal(解析.speed <= 60, true);
  assert.notEqual(街面撞人档位(解析.speed), '无', '真实车速必须足以被判成一次撞击档位');
  assert.equal(客户端帧文本('traffic:struck', { x: 878.88, z: 4807.41, speed: 1765.59 }), null, '冲量当车速的旧帧仍应被拦下');
});

test('街面撞人_服务端按 m/s 结算并产生撞击状态', () => {
  const 房间 = new 世界房间('街面撞人结算房', () => 5_000_000, () => 0.5);
  const 玩家 = 房间.加入('p1', '甲', null);
  玩家.position = { x: 0, y: 0, z: 东西道路Z[0] };
  const 血量前 = 玩家.health;
  assert.equal(房间.街面撞击('p1', 0.4, 东西道路Z[0] + 0.3, 15), true, '15 m/s 的街面撞击必须被结算');
  assert.ok(玩家.health < 血量前 || (玩家.撞击?.状态 ?? '站立') !== '站立', '必须产生伤害或撞击状态');
  assert.ok(房间.取出事件('p1').some((项: { type: string }) => 项.type === 'vehicle:hit'), '必须有 vehicle:hit 事件');
  assert.equal(房间.街面撞击('p1', 0.4, 东西道路Z[0] + 0.3, 1.5), false, '低于最低车速不上报');
  assert.equal(房间.街面撞击('p1', 500, 500, 15), false, '不在道路区域不结算');
});
