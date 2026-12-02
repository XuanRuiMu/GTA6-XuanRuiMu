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
  摊位交互半径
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

test('街边物件类型分布受商业权重影响', () => {
  let 商业立牌 = 0;
  let 住宅立牌 = 0;
  for (let i = 0; i < 400; i++) {
    const 掷点 = 确定性哈希(i, 7);
    if (选物件类型(掷点, 1) === '立牌') 商业立牌 += 1;
    if (选物件类型(掷点, 0.12) === '立牌') 住宅立牌 += 1;
  }
  assert.ok(商业立牌 > 住宅立牌 * 2, `商业 ${商业立牌} 住宅 ${住宅立牌}`);
});

test('街边物件只生成落地形态，不含悬空招牌与遮阳篷', () => {
  const 允许 = new Set(['垃圾桶', '消防栓', '井盖', '地贴', '路牌', '邮筒', '报刊箱', '长椅', '停车计时器', '交通锥', '围挡', '立牌', '花箱']);
  const 命中 = new Set<string>();
  for (let i = 0; i < 600; i++) 命中.add(选物件类型(确定性哈希(i, 13), i % 2));
  assert.ok(命中.has('立牌'), '商业街必须出现立牌');
  assert.ok(命中.has('花箱'), '必须出现花箱');
  for (const 类型 of 命中) {
    assert.ok(允许.has(类型), `出现未登记形态 ${类型}`);
    const 名称 = String(类型);
    assert.ok(名称 !== '遮阳篷' && 名称 !== '霓虹招牌', `悬空形态 ${名称} 不应再生成`);
  }
});

test('规划结果里不出现悬空形态', () => {
  const 物件 = 规划人行道物件({ minX: -200, maxX: 200, minZ: 0, maxZ: 8 }, 1, 606, 200);
  assert.ok(物件.length > 40);
  for (const 项 of 物件) {
    const 名称 = String(项.类型);
    assert.ok(名称 !== '遮阳篷' && 名称 !== '霓虹招牌', `${名称}`);
  }
});

test('商业权重为零时仍返回基础形态', () => {
  const 类型 = 选物件类型(0.5, 0);
  assert.ok(类型 !== '立牌', `零权重不应生成立牌，实际 ${类型}`);
  assert.ok(类型.length > 0);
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
