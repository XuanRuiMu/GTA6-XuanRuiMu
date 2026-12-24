import { test } from 'node:test';
import assert from 'node:assert/strict';
import { 世界地名, 世界标签 } from '../../shared/domain/世界地名.js';
import { 区域表, 取子区 } from '../../shared/domain/区域表.js';
import { 取区域骨架, 是骨架陆地 } from '../../shared/domain/世界骨架.js';
import { 点在多边形内, 点在多边形集合内, 多边形有向面积 } from '../../shared/domain/世界几何.js';
import { 世界桥梁表 } from '../../shared/domain/世界路网.js';
import { 文本 as 中文文本 } from '../../client/locales/zh-CN.js';
import { 文本 as 英文文本 } from '../../client/locales/en-US.js';
import {
  世界地标表,
  全部大道表,
  全部街道表,
  取地点标签,
  取路名,
  取地标名,
  取岸线边界纵坐标,
  取分区,
  罪恶都市岸线,
  洛克里奇公园范围,
  岛屿边界,
  滨水码头表,
  罪恶都市桥梁,
  外围桥梁,
  罪恶都市剖切纵坐标
} from '../../client/world/js/城市配置.js';

class 假路径 {
  ops: Array<[string, number?, number?]> = [];
  moveTo(x: number, z: number) { this.ops.push(['M', x, z]); }
  lineTo(x: number, z: number) { this.ops.push(['L', x, z]); }
  closePath() { this.ops.push(['Z']); }
}

function 取环(path: 假路径): Array<Array<{ x: number; z: number }>> {
  const 环们: Array<Array<{ x: number; z: number }>> = [];
  let 当前: Array<{ x: number; z: number }> | null = null;
  for (const [op, x, z] of path.ops) {
    if (op === 'M') 当前 = [{ x: x!, z: z! }];
    else if (op === 'L' && 当前) 当前.push({ x: x!, z: z! });
    else if (op === 'Z' && 当前) {
      环们.push(当前);
      当前 = null;
    }
  }
  return 环们;
}

test('世界地名_替换主要纽约地标', () => {
  assert.equal(世界地名('Empire State Building'), 'Vice City Tower');
  assert.equal(世界地名('Central Park'), 'Vice City Greenbelt');
  assert.equal(世界地名('Times Square'), 'Lumina Square');
  assert.equal(世界地名('Hudson River'), 'Vice City Bay');
});

test('世界标签_替换组合地名和街道描述', () => {
  assert.equal(世界标签('Empire State Building · 5th Ave & 34th St'), 'Vice City Tower · 5th Ave & 34th St');
  assert.equal(世界标签('Central Park · near 59th St'), 'Vice City Greenbelt · near 59th St');
  assert.equal(世界标签('New York Harbor'), 'Vice City Harbor');
});

test('世界地名_未知地名保持原值', () => {
  assert.equal(世界地名('Ocean Drive'), 'Ocean Drive');
});

test('世界配置_地标与路网来自新世界骨架且不含纽约原名', () => {
  assert.equal(世界地标表.length, 99);
  assert.ok(世界地标表.some(地标 => 地标.id === 'vice-tower' && 地标.name === '罪恶城最高广播塔'));
  assert.ok(世界地标表.some(地标 => 地标.id === 'ocean-beach' && 地标.name === 'Ocean Beach'));
  for (const 地标 of 世界地标表) assert.doesNotMatch(地标.name, /Empire State|Chrysler|Times Square|New York|Manhattan/);
  assert.equal(全部大道表.length, 12);
  assert.equal(全部街道表.length, 19);
  assert.ok(全部大道表.some(道 => 道.name === '罪恶大道'));
  assert.ok(全部街道表.some(街 => 街.name === '草河街'));
});

test('世界配置_岸线与岛屿边界从六区陆地轮廓派生', () => {
  assert.equal(罪恶都市岸线.length, 16);
  assert.deepEqual(罪恶都市岸线.map(点 => [点.x, 点.z]), [
    [1235, 4400], [1900, 4400], [1900, 1600], [1375, 1600], [1375, 400], [1900, 400],
    [1900, -1500], [3900, -1500], [3900, 4400], [3500, 4400], [3500, 6200], [4000, 6200],
    [4000, 8500], [1900, 8500], [1900, 6200], [1235, 6200]
  ]);
  assert.deepEqual(取岸线边界纵坐标(3800), { westX: -1000, eastX: 3900 });
  assert.deepEqual(取岸线边界纵坐标(4850), { westX: -4000, eastX: 4300 });
  assert.deepEqual(取岸线边界纵坐标(-7000), { westX: -4400, eastX: 4400 });
  assert.deepEqual(取岸线边界纵坐标(500), { westX: -4800, eastX: 3900 });
  assert.deepEqual(取岸线边界纵坐标(7800), { westX: -4800, eastX: 4000 });
  assert.deepEqual(岛屿边界, { minX: -5000, maxX: 5000, minZ: -8500, maxZ: 8500, sidewalkHeight: 0.22, waterLevel: -2.2 });
  assert.equal(罪恶都市剖切纵坐标, -1500);
  assert.deepEqual(洛克里奇公园范围, { minX: 2300, maxX: 2700, minZ: 5600, maxZ: 6000 });
});

test('世界配置_桥梁与码头从世界路网和地标派生', () => {
  assert.equal(罪恶都市桥梁.length, 3);
  assert.equal(外围桥梁.length, 10);
  assert.deepEqual([...罪恶都市桥梁, ...外围桥梁].map(桥 => 桥.id).sort(), 世界桥梁表.map(桥 => 桥.id).map(id => id === 'west-bridge' ? 'gwb' : id).sort());
  assert.ok(外围桥梁.some(桥 => 桥.id === 'gwb' && 桥.name === '西桥' && 桥.type === 'gwb'));
  assert.equal(滨水码头表.length, 7);
  for (const 码头 of 滨水码头表) {
    assert.ok(码头.ring.length === 4);
    assert.equal(是骨架陆地(码头.cx, 码头.cz), false, `${码头.name} 码头应伸入水域`);
  }
});

test('世界配置_取分区六区采样落到区域表子区', () => {
  assert.equal(取分区(3000, 3800), 'Downtown');
  assert.equal(取分区(-3000, -7000), '卡拉加山国家公园');
  assert.equal(取分区(-3000, 500), '大草泽湿地');
  assert.equal(取分区(-2400, -3000), '盖尔霍恩工业园');
  assert.equal(取分区(1000, -2300), '甘蔗田');
  assert.equal(取分区(-2400, 6400), 'Key Lento 老城');
  for (const 区域 of 区域表) {
    for (const 子区 of 区域.子区序列) {
      const cx = (子区.矩形.minX + 子区.矩形.maxX) / 2;
      const cz = (子区.矩形.minZ + 子区.矩形.maxZ) / 2;
      assert.equal(取分区(cx, cz), 取子区(cx, cz)?.id);
    }
  }
});

test('世界配置_取地点标签草河与四区不返回罪恶都市名称', () => {
  assert.equal(取地点标签(-2050, 0), '草河街');
  assert.equal(取地点标签(-3000, 500), '草河');
  assert.equal(取地点标签(-4700, 500), '草河');
  assert.equal(取地点标签(0, 9000), '外海');
  assert.equal(取地点标签(-2050, 0).includes('Vice City Bay Waterfront'), false);
  assert.equal(取地点标签(-3000, 500).includes('Vice City'), false);
  assert.equal(取地点标签(-3000, -7000), '山湖街');
  assert.equal(取地点标签(1000, -2300), '甘蔗田');
  assert.equal(取地点标签(3000, 3800), '海洋大道 & 礁盘街');
  assert.equal(取地点标签(2500, 5800), 'Rockridge 公园');
});

test('世界配置_99地标全部落在底图陆环内', () => {
  const 全部陆地 = 区域表.flatMap(区域 => 取区域骨架(区域.id).陆地轮廓);
  for (const 地标 of 世界地标表) {
    assert.equal(点在多边形集合内(全部陆地, 地标.x, 地标.z), true, `${地标.id} 不在陆地轮廓内`);
  }
  for (const 地标 of 世界地标表) {
    if (['湖', '码头', '港口', '自然'].includes(地标.类型)) continue;
    assert.equal(是骨架陆地(地标.x, 地标.z), true, `${地标.id} 不在骨架陆地`);
  }
});

test('世界地图_路名地标子区词条齐全且标签走本地化', async () => {
  const 中文 = 中文文本 as Record<string, string>;
  const 英文 = 英文文本 as Record<string, string>;
  const 子区们 = 区域表.flatMap(区域 => 区域.子区序列.map(子区 => 子区.id));
  assert.equal(子区们.length, 40);
  const 路名们 = [...new Set([...全部大道表, ...全部街道表].map(路 => 路.name))];
  assert.equal(路名们.length, 31);
  for (const 键 of 子区们.map(id => `子区.${id}`)) {
    assert.ok(中文[键] && 中文[键] !== 键, `中文缺 ${键}`);
    assert.ok(英文[键] && 英文[键] !== 键, `英文缺 ${键}`);
  }
  for (const 键 of 路名们.map(名 => `路名.${名}`)) {
    assert.ok(中文[键] && 中文[键] !== 键, `中文缺 ${键}`);
    assert.ok(英文[键] && 英文[键] !== 键, `英文缺 ${键}`);
  }
  for (const 地标 of 世界地标表) {
    const 键 = `地标.${地标.id}`;
    assert.equal(地标.名称键, 键);
    assert.ok(中文[键] && 中文[键] !== 键, `中文缺 ${键}`);
    assert.ok(英文[键] && 英文[键] !== 键, `英文缺 ${键}`);
    assert.equal(取地标名(地标), 中文[键]);
  }
  for (const 名 of 路名们) assert.equal(取路名(名), 名);
  assert.equal(取地点标签(3300, 4100), '罪恶城最高广播塔');
  assert.equal(取地点标签(3000, 3800), '海洋大道 & 礁盘街');
  const 原路径 = (globalThis as Record<string, unknown>).Path2D;
  (globalThis as Record<string, unknown>).Path2D = 假路径;
  try {
    const { 区域标签表 } = await import('../../client/world/js/世界地图.js');
    const 标签 = 区域标签表() as Array<{ 文本: string; kind: number }>;
    assert.equal(标签.length, 6 + 40);
    for (const 项 of 标签) {
      assert.ok(项.文本 && !项.文本.startsWith('子区.') && !项.文本.startsWith('区域.'), 项.文本);
    }
    assert.ok(标签.some(项 => 项.文本 === '罪恶都市'));
    assert.ok(标签.some(项 => 项.文本 === 'Ocean Beach'));
  } finally {
    if (原路径 === undefined) delete (globalThis as Record<string, unknown>).Path2D;
    else (globalThis as Record<string, unknown>).Path2D = 原路径;
  }
});

test('世界地图_底图六区陆地水域与99地标落点正确', async () => {
  const 原路径 = (globalThis as Record<string, unknown>).Path2D;
  (globalThis as Record<string, unknown>).Path2D = 假路径;
  try {
    const { mapLayers } = await import('../../client/world/js/世界地图.js');
    const L = mapLayers() as Record<string, any>;
    const 环们 = 取环(L.land as 假路径);
    const 外环 = 环们.filter(环 => 多边形有向面积(环) > 0);
    const 孔环 = 环们.filter(环 => 多边形有向面积(环) < 0);
    assert.equal(外环.length, 29);
    assert.equal(孔环.length, 44);
    const 在底图陆地 = (x: number, z: number) => 外环.some(环 => 点在多边形内(环, x, z)) && !孔环.some(环 => 点在多边形内(环, x, z));
    for (const 地标 of 世界地标表) {
      assert.equal(外环.some(环 => 点在多边形内(环, 地标.x, 地标.z)), true, `${地标.id} 不在底图陆环内`);
    }
    const 陆样 = [[3000, 3800], [-2400, 6400], [-3000, 500], [-2000, -3600], [400, -3600], [-3600, -7200]];
    const 水样 = [[1000, 3800], [-2400, 5000], [-3700, -300], [-3600, -3400], [3000, -3500], [-2100, -6000]];
    for (const [x, z] of 陆样) assert.equal(在底图陆地(x, z), true, `陆样 ${x},${z}`);
    for (const [x, z] of 水样) assert.equal(在底图陆地(x, z), false, `水样 ${x},${z}`);
    assert.equal(取环(L.landmarks as 假路径).length, 99);
    assert.equal(取环(L.piers as 假路径).length, 7);
    assert.equal(取环(L.park as 假路径).length, 1);
    assert.equal(L.bridges.length, 13);
    assert.ok(L.mainRoads.tiles.size > 0);
    assert.ok((L.highways as 假路径).ops.length > 0);
  } finally {
    if (原路径 === undefined) delete (globalThis as Record<string, unknown>).Path2D;
    else (globalThis as Record<string, unknown>).Path2D = 原路径;
  }
});
