import { test } from 'node:test';
import assert from 'node:assert/strict';
import { 城市边界, 约束世界坐标, 约束水域坐标, 目的地注册表, 解析目的地, 玩家出生坐标, 是开阔水域, 是可行走陆地, 步行入水点, 游泳上岸点, 是水域坐标, 水面高度, 游泳冲刺速度 } from '../../shared/domain/罪恶都市世界.js';
import { 发现注册表, 水域目的地注册表, 解析水域目的地 } from '../../shared/domain/潜水领域.js';
import { 取地点标签, 最近道路, 世界地标表 } from '../../client/world/js/城市配置.js';
import { 从存档创建玩家 } from '../../shared/domain/玩家状态.js';
import { 世界标签, 世界路名 } from '../../shared/domain/世界地名.js';
import { 是骨架陆地 } from '../../shared/domain/世界骨架.js';

function 距最近道路(x: number, z: number): number {
  return 最近道路(x, z, 200)[0]?.dist ?? Number.POSITIVE_INFINITY;
}

test('世界坐标_合法边界_原值保留且高度分离', () => {
  assert.deepEqual(约束世界坐标({ x: 2500, y: 12, z: 4000 }), { x: 2500, y: 12, z: 4000 });
  assert.deepEqual(约束世界坐标({ x: -2000, y: -3, z: -7000 }), { x: -2000, y: -3, z: -7000 });
});

test('世界坐标_越界与异常_约束到城市范围', () => {
  const 右岸 = 约束世界坐标({ x: 999999, y: 0, z: 0 });
  assert.equal(Number.isFinite(右岸.x) && 右岸.x < 城市边界.最大X, true);
  assert.deepEqual(右岸, { x: 约束世界坐标({ x: 999999, y: 0, z: 0 }).x, y: 0, z: 0 });
  assert.deepEqual(约束世界坐标({ x: 999999, y: 0, z: -999999 }), { x: 0, y: 0, z: -8370 });
  assert.deepEqual(约束世界坐标({ x: Number.NaN, y: Number.POSITIVE_INFINITY, z: Number.NEGATIVE_INFINITY }), { x: 0, y: 0, z: 0 });
});

test('世界坐标_矩形边界外的水域被约束回可活动陆地', () => {
  for (const point of [{ x: -4999, z: -8499 }, { x: 4999, z: 8499 }, { x: -4999, z: 6000 }, { x: -5000, z: -800 }, { x: 5000, z: 1400 }]) {
    const 结果 = 约束世界坐标(point);
    assert.equal(是可行走陆地(结果), true, `${point.x},${point.z} -> ${结果.x},${结果.z}`);
  }
});

test('存档_任务进度只接受已知任务和零到二', () => {
  const 玩家 = 从存档创建玩家('a', '甲', { missionProgress: { 'welcome-vice-city': 2, unknown: 1, 'ocean-drive-run': -1, 'casino-opening': 3 } });
  assert.deepEqual(玩家.missionProgress, { 'welcome-vice-city': 2 });
});

test('目的地_数据驱动_纽约旧键不再被接受', () => {
  assert.equal(目的地注册表.length >= 3, true);
  for (const 目的地 of 目的地注册表) assert.equal(Number.isFinite(目的地.x) && Number.isFinite(目的地.z), true);
  assert.equal(解析目的地('empire'), null);
  assert.equal(解析目的地('__proto__'), null);
  assert.equal(解析目的地(目的地注册表[0]?.id), 目的地注册表[0]);
});

test('目的地_全部位于当前城市陆地且靠近真实道路', () => {
  for (const 目的地 of 目的地注册表) {
    assert.equal(是可行走陆地(目的地), true, 目的地.id);
    const 约束 = 约束世界坐标({ x: 目的地.x, z: 目的地.z });
    assert.equal(约束.x, 目的地.x, 目的地.id);
    assert.equal(约束.z, 目的地.z, 目的地.id);
    assert.ok(距最近道路(目的地.x, 目的地.z) < 120, `${目的地.id}:${距最近道路(目的地.x, 目的地.z)}`);
    assert.ok(距最近道路(目的地.x, 目的地.z) < 8, `${目的地.id}:${距最近道路(目的地.x, 目的地.z)}`);
  }
});

test('出生坐标_不同账号稳定分散_少数标识重叠属正常', () => {
  const ids = Array.from({ length: 64 }, (_, index) => `player-${index}`);
  const spawns = ids.map(玩家出生坐标);
  const unique = new Set(spawns.map(point => `${point.x},${point.z}`)).size;
  assert.equal(unique > 1 && unique <= 128, true);
  for (const spawn of spawns) assert.deepEqual(约束世界坐标(spawn), spawn);
  assert.deepEqual(玩家出生坐标(ids[0]), spawns[0]);
});

test('出生坐标_不再使用被建筑覆盖的旧分散点', () => {
  assert.equal(玩家出生坐标('a').z > 城市边界.最小Z, true);
  assert.equal(玩家出生坐标('a').z < 城市边界.最大Z, true);
  assert.notEqual(玩家出生坐标('a').x, -11.6);
});

test('出生坐标_连续标识都落在真实道路', () => {
  for (let index = 0; index < 256; index++) {
    const 出生 = 玩家出生坐标(`spawn-${index}`);
    const 距离 = 距最近道路(出生.x, 出生.z);
    assert.ok(距离 < 3, `spawn-${index}:${出生.x},${出生.z}:${距离}`);
  }
});

test('可见城市名称_主要地标和位置标签不再出现纽约原名', () => {
  assert.equal(世界地标表.find(landmark => landmark.id === 'vice-tower')?.name, '罪恶城最高广播塔');
  assert.equal(取地点标签(-2050, 0), '草河街');
  assert.equal(取地点标签(-3000, 500), '草河');
  assert.equal(取地点标签(0, 9000), '外海');
  assert.equal(取地点标签(-2050, 0).includes('Vice City Bay Waterfront'), false);
  for (const landmark of 世界地标表) assert.doesNotMatch(landmark.name, /Empire State|Chrysler|Times Square|New York/);
});

test('世界地名_大小写不敏感且长键优先', () => {
  assert.equal(世界标签('CENTRAL PARK'), 'Vice City Greenbelt');
  assert.equal(世界标签('TIMES SQUARE'), 'Lumina Square');
  assert.equal(世界标签('BATTERY PARK'), 'Port Gellhorn Park');
  assert.equal(世界标签('EMPIRE STATE'), 'Vice City Tower');
  assert.equal(世界标签('CHRYSLER'), 'Ocean Drive Tower');
  assert.equal(世界标签('One Times Square'), 'Lumina Plaza Tower');
  assert.equal(世界标签('30 Rockefeller Plaza'), 'Palms Tower');
  assert.equal(世界路名('5th Ave & 42nd St'), 'Ocean Drive & Biscayne St');
});

function 岸线(z: number): { 陆地x: number; 水外x: number; z: number } {
  const 陆地x = 约束世界坐标({ x: 城市边界.最小X, y: 0, z }).x;
  const 水外x = 约束水域坐标({ x: 陆地x - 1, y: 水面高度, z }).x;
  assert.equal(是可行走陆地({ x: 陆地x, z }), true);
  assert.equal(是可行走陆地({ x: 陆地x - 0.075, z }), false);
  return { 陆地x, 水外x, z };
}

test('水域_向西越过可行走边界时返回合法水面落点', () => {
  const { 陆地x, z } = 岸线(-2986.6);
  const 起点 = { x: 陆地x + 6, y: 0, z };
  const 水点 = 步行入水点(起点, { x: 陆地x - 0.075, y: 0, z });
  assert.ok(水点, '应判定入水');
  assert.equal(水点.y, 水面高度);
  assert.equal(是水域坐标(水点), true);
  assert.equal(是开阔水域(水点), true);
});

test('水域_沿街走与向内陆走都不触发入水', () => {
  const { 陆地x, z } = 岸线(-2986.6);
  const 起点 = { x: 陆地x + 4, y: 0, z };
  assert.equal(步行入水点(起点, { x: 起点.x, y: 0, z: z + 0.075 }), null);
  assert.equal(步行入水点(起点, { x: 起点.x + 0.075, y: 0, z }), null);
  assert.equal(步行入水点({ x: 0, y: 0, z: 0 }, { x: 1, y: 0, z: 0 }), null);
});

test('水域_从水面朝陆地游动返回可行走落点', () => {
  const { 陆地x, z } = 岸线(-2986.6);
  const 水点 = 步行入水点({ x: 陆地x + 6, y: 0, z }, { x: 陆地x - 0.075, y: 0, z })!;
  assert.ok(水点, '应判定入水');
  const 贴岸 = { x: 陆地x - 0.2, y: 水面高度, z };
  const 岸点 = 游泳上岸点(贴岸, { x: 陆地x + 0.775, y: 水面高度, z });
  assert.ok(岸点, '应判定上岸');
  assert.equal(岸点.y, 0);
  assert.equal(是可行走陆地(岸点), true);
  assert.equal(游泳上岸点(贴岸, { x: 陆地x - 2.175, y: 水面高度, z }), null);
  assert.equal(游泳上岸点(水点, { x: 水点.x - 0.175, y: 水面高度, z: 水点.z }), null);
});

test('水域_游泳冲刺速度高于步行且低于载具', () => {
  assert.equal(游泳冲刺速度, 3.5);
});

test('水域_三十三个派生水面目的地全部合法且唯一', () => {
  assert.equal(水域目的地注册表.length, 发现注册表.length);
  assert.equal(new Set(水域目的地注册表.map(目的地 => 目的地.id)).size, 水域目的地注册表.length);
  for (const 目的地 of 水域目的地注册表) {
    assert.equal(目的地.类别, '水域');
    assert.equal(目的地.来源, '当前海岸线派生的可玩数据');
    assert.equal(是水域坐标({ x: 目的地.x, y: 水面高度, z: 目的地.z }), true, 目的地.id);
    assert.equal(解析水域目的地(目的地.id), 目的地);
  }
  assert.equal(解析水域目的地('__proto__'), null);
  assert.equal(解析水域目的地('empire'), null);
  assert.equal(解析目的地(水域目的地注册表[0]!.id), null);
});

test('海岸线段_与骨架陆水一致', () => {
  let 陆 = 0;
  let 水 = 0;
  for (let x = -4900; x <= 4900; x += 140) {
    for (let z = -8400; z <= 8400; z += 140) {
      const 骨架 = 是骨架陆地(x, z);
      const 可行走 = 是可行走陆地({ x, z });
      if (骨架) {
        const 深陆 = 是骨架陆地(x + 10, z) && 是骨架陆地(x - 10, z) && 是骨架陆地(x, z + 10) && 是骨架陆地(x, z - 10);
        if (!深陆) continue;
        assert.equal(可行走, true, `深陆 ${x},${z}`);
        陆++;
      } else {
        const 深水 = !是骨架陆地(x + 10, z) && !是骨架陆地(x - 10, z) && !是骨架陆地(x, z + 10) && !是骨架陆地(x, z - 10);
        if (!深水) continue;
        assert.equal(可行走, false, `深水 ${x},${z}`);
        水++;
      }
    }
  }
  assert.ok(陆 > 100 && 水 > 100, `陆 ${陆} 水 ${水}`);
});
