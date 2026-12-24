import { test } from 'node:test';
import assert from 'node:assert/strict';
import { 世界房间 } from '../../server/world/世界房间.js';
import { 是可行走陆地, 是水域坐标 } from '../../shared/domain/罪恶都市世界.js';
import { 最近道路 } from '../../shared/domain/世界路网.js';
import type { 快照载具块 } from '../../shared/domain/快照校验.js';

type 房间内部 = {
  车辆: Map<string, { id: string; position: { x: number; y: number; z: number }; heading: number }>;
};

function 建房间(名: string): { 房间: 世界房间; 内部: 房间内部 } {
  const 房间 = new 世界房间(名, () => 4_000_000, () => 0.5);
  return { 房间, 内部: 房间 as unknown as 房间内部 };
}

test('旧存档载具迁移_旧纽约坐标载入后落到新世界合法道路或水域', () => {
  const 来源 = 建房间('旧存档来源房');
  const 世界档: Record<string, 快照载具块> = 来源.房间.世界载具快照();
  assert.ok(世界档['heli-1']);
  assert.ok(世界档['moto-1']);
  assert.ok(世界档['boat-1']);
  世界档['heli-1'] = { ...世界档['heli-1'], 位置: { x: -310.3, y: 56, z: 477 }, 朝向: 0.7 };
  世界档['moto-1'] = { ...世界档['moto-1'], 位置: { x: 1908, y: 0, z: -1359.9 }, 朝向: 1.2 };
  世界档['boat-1'] = { ...世界档['boat-1'], 位置: { x: -2075, y: -2.2, z: -2986.6 }, 朝向: 0.4 };
  世界档['car-1'] = { ...世界档['car-1'], 位置: { x: -2075, y: 0, z: -2986.6 }, 朝向: 0 };
  世界档['boat-2'] = { ...世界档['boat-2'], 位置: { x: 1908, y: 0, z: -1359.9 }, 朝向: 0 };
  世界档['街面-99'] = { ...世界档['car-2'], 位置: { x: 1640, y: 0, z: 60 }, 朝向: 0 };

  const 目标 = 建房间('旧存档迁移房');
  目标.房间.应用世界载具(世界档);

  for (const id of ['heli-1', 'moto-1', 'car-2', 'car-1', '街面-99']) {
    const 载具 = 目标.内部.车辆.get(id);
    assert.ok(载具, `${id} 应被恢复`);
    assert.equal(是水域坐标({ ...载具.position, y: -2.2 }), false, `${id} 不应落在水域`);
    assert.equal(是可行走陆地(载具.position), true, `${id} 应落在可行走陆地`);
    assert.equal(载具.position.y, 0, `${id} 应贴地`);
  }
  for (const id of ['car-1', '街面-99']) {
    const 载具 = 目标.内部.车辆.get(id)!;
    assert.ok(最近道路(载具.position.x, 载具.position.z, 8).length > 0, `${id} 应从非法坐标迁到道路 8m 内`);
  }
  for (const id of ['boat-1', 'boat-2']) {
    const 快艇 = 目标.内部.车辆.get(id);
    assert.ok(快艇, `${id} 应被恢复`);
    assert.equal(是水域坐标(快艇.position), true, `${id} 应落在水域`);
    assert.equal(快艇.position.y, -2.2);
  }
  const 旧陆车位 = 目标.内部.车辆.get('car-1');
  assert.ok(旧陆车位);
  assert.ok(最近道路(旧陆车位.position.x, 旧陆车位.position.z, 8).length > 0, '原在水域坐标的陆上车应迁到最近道路');
  const 合法车 = 目标.内部.车辆.get('car-2');
  assert.ok(合法车);
  assert.equal(合法车.position.x, 3000);
  assert.equal(合法车.position.z, 3800);
  const 旧直升机 = 目标.内部.车辆.get('heli-1');
  assert.ok(旧直升机);
  assert.equal(旧直升机.position.y, 0, '旧存档陆上载具高度归零贴地');
});
