import { test } from 'node:test';
import assert from 'node:assert/strict';
import { 世界房间 } from '../../server/world/世界房间.js';
import { 是水域坐标, 水面高度, 目的地注册表, 解析目的地 } from '../../shared/domain/罪恶都市世界.js';

type 载具条目 = { id: string; position: { x: number; y: number; z: number }; heading: number; variant: string; seats?: number };
type 房间内部 = { 车辆: Map<string, 载具条目> };

function 新建房间() {
  return new 世界房间('船只可达测试房', () => 3_000_000, () => 0.5);
}

function 船们(房间: 世界房间): 载具条目[] {
  return [...(房间 as unknown as 房间内部).车辆.values()].filter(载具 => 载具.variant === 'boat');
}

function 最近传送点距离(点: { x: number; z: number }) {
  return Math.min(...目的地注册表.map(目的地 => Math.hypot(目的地.x - 点.x, 目的地.z - 点.z)));
}

test('船只可达_全图至少两条船', () => {
  assert.ok(船们(新建房间()).length >= 2);
});

test('船只可达_每条船都停在水面上', () => {
  for (const 船 of 船们(新建房间())) {
    assert.equal(是水域坐标({ x: 船.position.x, y: 水面高度, z: 船.position.z }), true, `${船.id} 落点不在水域`);
    assert.ok(船.position.y <= 水面高度, `${船.id} 高度 ${船.position.y} 高于水面`);
  }
});

test('船只可达_每条船离最近传送点在步行可达范围内', () => {
  for (const 船 of 船们(新建房间())) {
    const 距离 = 最近传送点距离(船.position);
    assert.ok(距离 <= 450, `${船.id} 离最近传送点 ${Math.round(距离)} 米，超过步行可达上限`);
  }
});

test('船只可达_两条船分属不同海滨点位', () => {
  const 距离们 = 船们(新建房间()).map(船 => 最近传送点距离(船.position));
  const 最近目的地 = 船们(新建房间()).map(船 => 目的地注册表.reduce((最近, 目的地) => Math.hypot(目的地.x - 船.position.x, 目的地.z - 船.position.z) < Math.hypot(最近.x - 船.position.x, 最近.z - 船.position.z) ? 目的地 : 最近));
  assert.equal(new Set(最近目的地.map(目的地 => 目的地.id)).size, 最近目的地.length, `两条船都停在同一地点：${最近目的地.map(项 => 项.id).join('、')}`);
  assert.ok(Math.max(...距离们) - Math.min(...距离们) > 100, '两条船几乎在同一处');
});

test('船只可达_船的下发半径覆盖海滨与机场两个点位', () => {
  const 房间 = 新建房间();
  房间.加入('海滨', '观察者', null);
  const 玩家 = 房间.玩家.get('海滨');
  assert.ok(玩家);
  const 海滨 = 解析目的地('haibin')!;
  玩家.position = { x: 海滨.x, y: 0, z: 海滨.z };
  const 快照船 = 房间.快照('海滨').entities.filter(实体 => 实体.kind === 'vehicle' && 实体.variant === 'boat').map(实体 => 实体.id);
  assert.ok(快照船.includes('boat-1'), '站在海滨传送点看不到船');
  const 机场 = 解析目的地('jichang')!;
  玩家.position = { x: 机场.x, y: 0, z: 机场.z };
  const 机场船 = 房间.快照('海滨').entities.filter(实体 => 实体.kind === 'vehicle' && 实体.variant === 'boat').map(实体 => 实体.id);
  assert.ok(机场船.includes('boat-2'), '站在机场传送点看不到船');
});

test('船只可达_船的下发半径大于车辆但仍有上限', () => {
  const 房间 = 新建房间();
  房间.加入('遥远', '观察者', null);
  const 玩家 = 房间.玩家.get('遥远');
  assert.ok(玩家);
  玩家.position = { x: 1224, y: 0, z: 480 };
  const 船 = 房间.快照('遥远').entities.filter(实体 => 实体.kind === 'vehicle' && 实体.variant === 'boat');
  assert.equal(船.length, 0, '两千公里外的船不该下发');
  const 车 = 房间.快照('遥远').entities.filter(实体 => 实体.kind === 'vehicle' && 实体.variant !== 'boat');
  assert.equal(车.length, 0, `远处不该收到近处车辆，实际收到 ${车.map(实体 => 实体.id).join('、')}`);
});
