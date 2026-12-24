import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  确定性哈希,
  街区密度,
  选物件类型,
  规划人行道物件,
  规划路边停车,
  分块键,
  需要重建,
  规划摊点,
  最近摊点,
  街边单块上限,
  停车单块上限,
  摊位交互半径,
  查询立面,
  立面贴附距离,
  立面出挑,
  立面搜索距离,
  人行道退让,
  人行道退让上限,
  首层高下限,
  首层高上限
} from '../../shared/domain/街道家具.js';

const 人行道 = { minX: 0, maxX: 80, minZ: 0, maxZ: 6 };

test('确定性哈希对同一输入稳定且落在 0 到 1', () => {
  for (let i = 0; i < 200; i++) {
    const 值 = 确定性哈希(12345, i);
    assert.ok(值 >= 0 && 值 < 1);
    assert.equal(值, 确定性哈希(12345, i));
  }
  assert.notEqual(确定性哈希(1, 1), 确定性哈希(2, 1));
});

test('同一街区两次规划结果完全一致', () => {
  const 甲 = 规划人行道物件(人行道, 1, 777);
  const 乙 = 规划人行道物件(人行道, 1, 777);
  assert.ok(甲.length > 0);
  assert.deepEqual(甲, 乙);
});

test('不同种子的规划结果不同', () => {
  const 甲 = 规划人行道物件(人行道, 1, 777);
  const 乙 = 规划人行道物件(人行道, 1, 778);
  assert.notDeepEqual(甲.map((项) => 项.x), 乙.map((项) => 项.x));
});

test('密度越高物件越多', () => {
  const 稀疏 = 规划人行道物件(人行道, 0.3, 42);
  const 密集 = 规划人行道物件(人行道, 1, 42);
  assert.ok(密集.length > 稀疏.length);
});

test('物件全部落在矩形范围内', () => {
  const 物件 = 规划人行道物件({ minX: -40, maxX: 40, minZ: 100, maxZ: 108 }, 1, 9);
  assert.ok(物件.length > 0);
  for (const 项 of 物件) {
    assert.ok(项.x >= -40 && 项.x <= 40, `x ${项.x}`);
    assert.ok(项.z >= 100 && 项.z <= 108, `z ${项.z}`);
  }
});

test('物件数量受上限约束', () => {
  const 物件 = 规划人行道物件({ minX: 0, maxX: 400, minZ: 0, maxZ: 8 }, 1, 5, 12);
  assert.equal(物件.length, 12);
  assert.ok(街边单块上限 >= 12);
});

test('过窄或过短的人行道不产生物件', () => {
  assert.deepEqual(规划人行道物件({ minX: 0, maxX: 5, minZ: 0, maxZ: 4 }, 1, 1), []);
  assert.deepEqual(规划人行道物件({ minX: 0, maxX: 200, minZ: 0, maxZ: 1 }, 1, 1), []);
});

test('立面搜索距离大于贴附距离', () => {
  assert.ok(立面搜索距离 > 立面贴附距离);
});

test('街边物件类型分布受商业权重影响', () => {
  let 商业招牌 = 0;
  let 住宅招牌 = 0;
  for (let i = 0; i < 400; i++) {
    const 掷点 = 确定性哈希(i, 7);
    const 商 = 选物件类型(掷点, 1);
    const 宅 = 选物件类型(掷点, 0.12);
    if (商 === '遮阳篷' || 商 === '霓虹招牌' || 商 === '立牌') 商业招牌 += 1;
    if (宅 === '遮阳篷' || 宅 === '霓虹招牌' || 宅 === '立牌') 住宅招牌 += 1;
  }
  assert.ok(商业招牌 > 住宅招牌 * 2, `商业 ${商业招牌} 住宅 ${住宅招牌}`);
});

test('没有建筑表时不生成遮阳篷与霓虹招牌', () => {
  const 物件 = 规划人行道物件({ minX: -200, maxX: 200, minZ: 0, maxZ: 8 }, 1, 606, 200);
  assert.ok(物件.length > 40);
  for (const 项 of 物件) assert.ok(项.类型 !== '遮阳篷' && 项.类型 !== '霓虹招牌', `${项.类型}`);
});

test('查询立面按贴附距离返回墙面朝向与挂高', () => {
  const 楼 = [{ minX: 0, maxX: 20, minZ: 10, maxZ: 30, 高: 18 }];
  const 南面 = 查询立面(10, 8, 楼);
  assert.ok(南面, '南侧应能贴附');
  assert.equal(南面?.朝向, Math.PI);
  assert.equal(南面?.z, 10 - 立面出挑);
  assert.ok((南面?.挂高 ?? 0) >= 首层高下限 && (南面?.挂高 ?? 0) <= 首层高上限);
  assert.equal(查询立面(10, 20, 楼), null, '楼内不应贴附');
  assert.equal(查询立面(10, 0, 楼), null, '超过搜索距离不应贴附');
  assert.equal(查询立面(10, 8, []), null);
  const 吸附 = 查询立面(10, 6.5, 楼);
  assert.equal(吸附?.z, 10 - 立面出挑, '招牌必须吸附到墙面');
  assert.ok((吸附?.距墙 ?? 99) > 立面贴附距离, '原始间距可以大于贴附距离');
});

test('挂高随建筑高度变化并受上下限约束', () => {
  const 矮 = 查询立面(10, 8, [{ minX: 0, maxX: 20, minZ: 10, maxZ: 30, 高: 7 }]);
  const 高 = 查询立面(10, 8, [{ minX: 0, maxX: 20, minZ: 10, maxZ: 30, 高: 60 }]);
  assert.ok(矮 && 高);
  assert.ok((矮?.挂高 ?? 0) < (高?.挂高 ?? 0), `矮 ${矮?.挂高} 高 ${高?.挂高}`);
  assert.equal(矮?.挂高, 首层高下限);
  assert.equal(高?.挂高, 首层高上限);
});

test('有立面时遮阳篷与霓虹只出现在贴墙位置', () => {
  const 楼 = [];
  for (let x = -180; x <= 180; x += 24) 楼.push({ minX: x, maxX: x + 18, minZ: 16, maxZ: 60, 高: 14 + ((x / 24) % 3) * 6 });
  const 物件 = 规划人行道物件({ minX: -200, maxX: 200, minZ: 10, maxZ: 18 }, 1, 707, 220, 楼);
  const 贴墙 = 物件.filter((项) => 项.类型 === '遮阳篷' || 项.类型 === '霓虹招牌');
  assert.ok(贴墙.length > 0, '有立面时必须挂出招牌');
  for (const 项 of 贴墙) {
    assert.ok(typeof 项.挂高 === 'number' && 项.挂高 >= 首层高下限 && 项.挂高 <= 首层高上限, `挂高 ${项.挂高}`);
    const 外墙距 = Math.min(...楼.map((b) => {
      const dx = Math.max(b.minX - 项.x, 项.x - b.maxX, 0);
      const dz = Math.max(b.minZ - 项.z, 项.z - b.maxZ, 0);
      return Math.hypot(dx, dz);
    }));
    assert.ok(外墙距 <= 立面出挑 + 0.02, `招牌必须贴在墙面，实际偏差 ${外墙距}`);
  }
  const 落地 = 物件.filter((项) => 项.类型 !== '遮阳篷' && 项.类型 !== '霓虹招牌');
  assert.ok(落地.length > 20, '落地形态不能被招牌挤掉');
});

test('有建筑表时落地家具一律贴在墙外人行道带内', () => {
  const 楼 = [];
  for (let x = -180; x <= 180; x += 26) 楼.push({ minX: x, maxX: x + 20, minZ: 18, maxZ: 60, 高: 16 });
  const 物件 = 规划人行道物件({ minX: -200, maxX: 200, minZ: 10, maxZ: 26 }, 1, 909, 240, 楼);
  const 落地 = 物件.filter((项) => 项.类型 !== '遮阳篷' && 项.类型 !== '霓虹招牌');
  assert.ok(落地.length > 20, `落地家具太少 ${落地.length}`);
  for (const 项 of 落地) {
    const 外墙距 = Math.min(...楼.map((b) => {
      const dx = Math.max(b.minX - 项.x, 项.x - b.maxX, 0);
      const dz = Math.max(b.minZ - 项.z, 项.z - b.maxZ, 0);
      return Math.hypot(dx, dz);
    }));
    assert.ok(外墙距 >= 人行道退让 - 0.01, `离墙太近 ${外墙距}`);
    assert.ok(外墙距 <= 人行道退让上限 + 0.01, `离墙太远，会落到车道上 ${外墙距}`);
  }
});

test('零商业权重时不出现依赖立面的形态', () => {
  const 类型 = 选物件类型(0.5, 0);
  assert.ok(类型 !== '立牌' && 类型 !== '遮阳篷' && 类型 !== '霓虹招牌', `${类型}`);
});

test('街边家具源码只允许灯箱批次无光照且无自发光', async () => {
  const { readFile } = await import('node:fs/promises');
  const 源码 = await readFile(new URL('../../client/world/js/街道家具.js', import.meta.url), 'utf8');
  const 无光照材质 = 源码.match(/new THREE\.MeshBasic(?:Node)?Material\(/g) ?? [];
  assert.equal(无光照材质.length, 1, '只允许摊位灯使用无光照材质');
  assert.ok(!/植被|树冠|绿化材质/.test(源码), '街道家具不得写植被材质');
  assert.ok(!/emissive/.test(源码), '街道家具不得使用自发光属性');
});

test('摊位交互半径保持二点六米', () => {
  assert.equal(摊位交互半径, 2.6);
});

test('停车位沿路缘生成且不超出单块上限', () => {
  const 车位 = 规划路边停车({ minX: 0, maxX: 400, minZ: 0, maxZ: 8 }, 1, 21, 10);
  assert.equal(车位.length, 10);
  assert.ok(停车单块上限 >= 10);
  for (const 位 of 车位) assert.ok(位.色号 >= 0 && 位.色号 < 8);
});

test('停车规划确定性一致且密度影响数量', () => {
  const 甲 = 规划路边停车({ minX: 0, maxX: 300, minZ: 0, maxZ: 8 }, 0.8, 33);
  const 乙 = 规划路边停车({ minX: 0, maxX: 300, minZ: 0, maxZ: 8 }, 0.8, 33);
  const 稀 = 规划路边停车({ minX: 0, maxX: 300, minZ: 0, maxZ: 8 }, 0.2, 33);
  assert.deepEqual(甲, 乙);
  assert.ok(甲.length > 稀.length);
});

test('街区密度按区域分档', () => {
  assert.deepEqual(街区密度('midtown'), { 街边: 1, 停车: 0.72, 霓虹: 1 });
  assert.ok(街区密度('harlem').街边 < 街区密度('midtown').街边);
  assert.ok(街区密度('central_park').霓虹 < 街区密度('harlem').霓虹);
});

test('分块键与重建阈值按格推进', () => {
  assert.equal(分块键(0, 0), 分块键(119, 119));
  assert.notEqual(分块键(0, 0), 分块键(120, 0));
  assert.equal(需要重建(null, { x: 1, z: 1 }), true);
  assert.equal(需要重建({ x: 0, z: 0 }, { x: 10, z: 10 }), false);
  assert.equal(需要重建({ x: 0, z: 0 }, { x: 60, z: 0 }), true);
  assert.equal(需要重建({ x: 0, z: 0 }, { x: Number.NaN, z: 0 }), false);
});

test('摊点规划确定且落在锚点附近', () => {
  const 锚点 = [
    { x: -1851, z: -2980, 名称键: '商店.便利店' },
    { x: 15.78, z: 487.29, 名称键: '住宅.公寓' }
  ];
  const 甲 = 规划摊点(锚点, 4242);
  const 乙 = 规划摊点(锚点, 4242);
  assert.deepEqual(甲, 乙);
  assert.equal(甲.length, 2);
  for (const 摊 of 甲) {
    const 锚 = 锚点[甲.indexOf(摊)];
    const 距 = Math.hypot(摊.x - 锚.x, 摊.z - 锚.z);
    assert.ok(距 > 6 && 距 < 13, `距 ${距}`);
    assert.ok(摊.类型 === '热狗车' || 摊.类型 === '报刊摊');
  }
});

test('最近摊点按半径判定', () => {
  const 摊点 = [{ 类型: '热狗车' as const, x: 10, z: 0, 朝向: 0, 名称键: '街道.热狗车' }];
  assert.equal(最近摊点({ x: 10, z: 1 }, 摊点), 摊点[0]);
  assert.equal(最近摊点({ x: 10, z: 摊位交互半径 + 1 }, 摊点), null);
  assert.equal(最近摊点(null, 摊点), null);
  assert.equal(最近摊点({ x: Number.NaN, z: 0 }, 摊点), null);
});
