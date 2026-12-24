import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { 生成街面路网 } from '../../shared/domain/世界路网.js';
import { 构建路网 } from '../../client/world/js/路网.js';
import { 解析载具活动模式 } from '../../client/world/js/控制器.js';
import { 标线贴合高度, 路面标线抬升米, 路面面层余量米 } from '../../client/world/js/路面标线.js';
import { 路面面层余量米 as 流式路面面层余量米 } from '../../client/world/js/世界区块流式.js';

const 路网数据 = 生成街面路网({ 主路宽米: 28, 默认人行道宽米: 5 });

function 含点(矩形: { minX: number; maxX: number; minZ: number; maxZ: number }, x: number, z: number): boolean {
  return x >= 矩形.minX && x <= 矩形.maxX && z >= 矩形.minZ && z <= 矩形.maxZ;
}

test('街面路网_生成人行道信号路口高速车道与块障碍', () => {
  assert.ok(路网数据.sidewalks.length > 100, `人行道 ${路网数据.sidewalks.length}`);
  assert.ok(路网数据.signalIntersections.length > 10, `信号路口 ${路网数据.signalIntersections.length}`);
  assert.ok(路网数据.highwayLanes.length >= 4, `高速车道 ${路网数据.highwayLanes.length}`);
  assert.ok(路网数据.footprints.length > 20, `块障碍 ${路网数据.footprints.length}`);
  for (const 矩形 of 路网数据.sidewalks) {
    assert.ok(Number.isFinite(矩形.minX) && Number.isFinite(矩形.maxX) && Number.isFinite(矩形.minZ) && Number.isFinite(矩形.maxZ));
    assert.ok(矩形.maxX > 矩形.minX && 矩形.maxZ > 矩形.minZ);
    assert.ok(['minX', 'maxX', 'minZ', 'maxZ'].includes(矩形.路缘侧), `路缘侧 ${矩形.路缘侧}`);
  }
  for (const 车道 of 路网数据.highwayLanes) {
    assert.ok(车道.pts.length >= 2);
    assert.ok(车道.speed > 0);
    assert.equal(车道.地表, true);
  }
});

test('街面路网_路口中心不放人行道且街边有条带', () => {
  const 路口 = { x: 3000, z: 3800 };
  assert.ok(路网数据.signalIntersections.some((点) => Math.hypot(点.x - 路口.x, 点.z - 路口.z) < 1), '应有 3000,3800 信号路口');
  assert.ok(!路网数据.sidewalks.some((矩形) => 含点(矩形, 路口.x, 路口.z)), '路口中心不应在人行道内');
  assert.ok(路网数据.sidewalks.some((矩形) => 含点(矩形, 3000 - 16, 3700)), '海洋大道西侧应有人行道条带');
  assert.ok(路网数据.sidewalks.some((矩形) => 含点(矩形, 2800, 3800 - 16)), '礁盘街北侧应有人行道条带');
});

test('街面路网_中心区构建路网产出边且近处有边', () => {
  const 网络 = 构建路网(路网数据.sidewalks, 路网数据.footprints, 路网数据.signalIntersections);
  assert.ok(网络.edges.length > 0, `edges ${网络.edges.length}`);
  const 近处 = 网络.edges.filter((边) => {
    const 中x = 边.sx + 边.dx * 边.len * 0.5;
    const 中z = 边.sz + 边.dz * 边.len * 0.5;
    return Math.hypot(中x - 3000, 中z - 3800) < 700;
  });
  assert.ok(近处.length > 0, `3000,3800 附近 700m 内 edges ${近处.length}`);
  assert.ok(网络.nodes.some((节点) => 节点.signal), '应标记信号节点');
  assert.ok(网络.edges.every((边) => Number.isInteger(边.inSide) && Number.isInteger(边.outSide)), '所有边应有进出侧向');
});

test('街面路网_高速车道方向与地表点', () => {
  const 左 = 路网数据.highwayLanes.filter((车道) => 车道.pts[0].x < 0);
  const 右 = 路网数据.highwayLanes.filter((车道) => 车道.pts[0].x > 0);
  assert.ok(左.length >= 2 && 右.length >= 2, `左 ${左.length} 右 ${右.length}`);
  for (const 车道 of 路网数据.highwayLanes) {
    for (const 点 of 车道.pts) assert.equal(点.y, 0);
  }
});


const 读源 = (相对: string) => readFileSync(new URL(相对, import.meta.url), 'utf8');

test('街面路网_主入口接线真实数据与地形贴合', () => {
  const 主入口 = 读源('../../client/world/js/主入口.js');
  assert.ok(主入口.includes('生成街面路网({ 主路宽米: 路网宽度表.主干道'));
  assert.ok(主入口.includes("创建路面标线分块器('RoadMarkings')"));
  assert.ok(主入口.includes('highwayTraffic.setGround(地形高)'));
  assert.ok(主入口.includes('地面高: 地形高'));
  assert.ok(主入口.includes('障碍: cityGrid.footprints'));
  const 交通 = 读源('../../client/world/js/交通.js');
  assert.ok(交通.includes('let 取地面高 = () => 0;'));
  assert.ok(交通.includes('v.move ? v.move.turn'));
  assert.ok(交通.includes('setGround(fn)'));
  const 家具 = 读源('../../client/world/js/街道家具.js');
  assert.ok(家具.includes('在路缘侧(矩形, 位)'));
  assert.ok(家具.includes('取地面高(x, z)'));
  const 行人 = 读源('../../client/world/js/行人系统.js');
  assert.ok(行人.includes('world.ground(x, z)'));
  const 客户端 = 读源('../../client/gameplay/世界客户端.ts');
  assert.ok(客户端.includes("有载具 ? 载具模式(载具类型 ?? this.本地模式) : 'person'"));
  assert.ok(主入口.includes('标线贴合高度'));
});

test('街面路网_载具模式解析_无载具回person有载具按载具模式含乘客骑乘', () => {
  const 实体 = { person: {}, car: {}, boat: {}, helicopter: {}, cyclist: {} };
  assert.equal(解析载具活动模式(null, 'driver', 'car', 实体), 'person');
  assert.equal(解析载具活动模式(undefined, 'driver', 'car', 实体), 'person');
  assert.equal(解析载具活动模式('', 'driver', 'car', 实体), 'person');
  assert.equal(解析载具活动模式('car-2', 'driver', 'car', 实体), 'car');
  assert.equal(解析载具活动模式('car-2', 'passenger', 'car', 实体), 'car');
  assert.equal(解析载具活动模式('car-2', 'left', 'car', 实体), 'car');
  assert.equal(解析载具活动模式('car-2', 'rear', 'car', 实体), 'car');
  assert.equal(解析载具活动模式('boat-1', 'driver', 'boat', 实体), 'boat');
  assert.equal(解析载具活动模式('heli-1', 'driver', 'helicopter', 实体), 'helicopter');
  assert.equal(解析载具活动模式('car-2', 'driver', 'car', {}), 'person');
});

test('街面路网_标线贴合高度覆盖路面面层余量', () => {
  assert.equal(路面面层余量米, 流式路面面层余量米);
  assert.ok(路面标线抬升米 > 路面面层余量米);
  assert.ok(Math.abs(标线贴合高度(0.012, 5.97) - (5.97 + 路面标线抬升米 + 0.012)) < 1e-9);
  assert.ok(标线贴合高度(0.012, 5.97) > 5.97 + 0.32);
});
