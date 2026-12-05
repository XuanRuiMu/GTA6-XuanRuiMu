import { test } from 'node:test';
import assert from 'node:assert/strict';
import { 世界房间 } from '../../server/world/世界房间.js';

const 现在起 = 1_700_000_000_000;

type 载具项 = { id: string; kind: string; position: { x: number; y: number; z: number }; heading: number; variant: string; seats: number };

function 装车(room: 世界房间, id: string, x: number, z: number, variant: string) {
  const 表 = (room as unknown as { 车辆: Map<string, 载具项> }).车辆;
  表.set(id, { id, kind: 'vehicle', position: { x, y: 0, z }, heading: 0, variant, seats: 2 });
}

test('载具_快照实体带出按车型映射的抓地型号', () => {
  const room = new 世界房间('载具型号房一', () => 现在起);
  const 甲 = room.加入('a', '甲', null);
  甲.position = { x: 0, y: 0, z: 0 };
  装车(room, 'car-1', 4, 0, 'taxi');
  装车(room, 'car-2', 8, 0, 'race');
  装车(room, 'car-3', 12, 0, 'bus');
  const 实体 = room.快照('a').entities.filter(项 => 项.kind === 'vehicle');
  const 型号 = (id: string) => 实体.find(项 => 项.id === id)?.型号;
  assert.equal(型号('car-1'), '出租车');
  assert.equal(型号('car-2'), '跑车');
  assert.equal(型号('car-3'), '巴士');
});

test('载具_未知或非车车型退回轿车抓地参数', () => {
  const room = new 世界房间('载具型号房二', () => 现在起);
  const 甲 = room.加入('a', '甲', null);
  甲.position = { x: 0, y: 0, z: 0 };
  装车(room, 'boat-1', 4, 0, 'boat');
  装车(room, 'odd-1', 8, 0, 'weird-wagon');
  const 实体 = room.快照('a').entities.filter(项 => 项.kind === 'vehicle');
  assert.equal(实体.find(项 => 项.id === 'boat-1')?.型号, '轿车');
  assert.equal(实体.find(项 => 项.id === 'odd-1')?.型号, '轿车');
});
