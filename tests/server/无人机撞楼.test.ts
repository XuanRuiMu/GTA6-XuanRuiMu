import { test } from 'node:test';
import assert from 'node:assert/strict';
import { gunzipSync } from 'node:zlib';
import { readFileSync } from 'node:fs';
import { 世界房间 } from '../../server/world/世界房间.js';
import { 取楼顶高度 } from '../../server/world/城市高度.js';
import { 初始玩家存档, type 玩家输入 } from '../../shared/domain/玩家状态.js';
import { 玩法定义表 } from '../../shared/domain/玩法领域.js';
import {
  建无人机会话, 建无人机赛道, 判定撞楼, 无人机快照, 无人机机体半径, 无人机限高, type 无人机会话
} from '../../shared/domain/无人机领域.js';
import { 解码城市高度, 楼顶高度, 取格高度, 城市高度标记, 城市高度单位 } from '../../shared/domain/城市高度领域.js';

const 停机坪 = 玩法定义表.无人机.场地[0];

function 打包(列: number, 行: number, 格大小: number, 最小x: number, 最小z: number, 格们: number[]): Uint8Array {
  const 头 = new DataView(new ArrayBuffer(24));
  头.setUint32(0, 城市高度标记, true);
  头.setUint32(4, 列, true);
  头.setUint32(8, 行, true);
  头.setFloat32(12, 格大小, true);
  头.setFloat32(16, 最小x, true);
  头.setFloat32(20, 最小z, true);
  const 字节: number[] = [];
  const 写 = (值: number) => {
    let v = 值;
    while (v >= 128) {
      字节.push((v & 127) | 128);
      v = Math.floor(v / 128);
    }
    字节.push(v);
  };
  for (let j = 0; j < 行; j++) {
    let i = 0;
    while (i < 列) {
      let 空长 = 0;
      while (i + 空长 < 列 && 格们[j * 列 + i + 空长] === 0) 空长++;
      写(空长);
      i += 空长;
      let 实长 = 0;
      while (i + 实长 < 列 && 格们[j * 列 + i + 实长] !== 0) 实长++;
      写(实长);
      for (let k = 0; k < 实长; k++) 写(格们[j * 列 + i + k]);
      i += 实长;
    }
  }
  const 输出 = new Uint8Array(24 + 字节.length);
  输出.set(new Uint8Array(头.buffer), 0);
  输出.set(Uint8Array.from(字节), 24);
  return 输出;
}

function 建房(楼顶高度探测?: (x: number, z: number, 半径: number) => number) {
  let 现在 = 5_000_000;
  const 房间 = 楼顶高度探测
    ? new 世界房间('撞楼测试房', () => 现在, () => 0.5, undefined, 楼顶高度探测)
    : new 世界房间('撞楼测试房', () => 现在, () => 0.5);
  房间.加入('p1', '甲', { ...初始玩家存档() });
  房间.玩家.get('p1')!.position = { x: 停机坪.x, y: 0, z: 停机坪.z };
  return {
    房间,
    推(毫秒 = 50) { 现在 += 毫秒; 房间.推进(0.05); },
    取玩法() { return 房间.快照('p1').self?.玩法 as Record<string, unknown> | null; }
  };
}

let 序号 = 0;
function 输入(方向: { moveY?: number; vertical?: number }): 玩家输入 {
  序号 += 1;
  return {
    sequence: 序号, clientTime: 1,
    moveX: 0, moveY: 方向.moveY ?? 0, lookX: 0, lookY: 0, actions: [],
    ...(方向.vertical === undefined ? {} : { vertical: 方向.vertical })
  };
}

test('无人机撞楼_贴着楼飞进去算失控且不给分不给金牌', () => {
  const 楼起点 = 停机坪.z + 12;
  const 房 = 建房((x, z) => (Math.abs(x - 停机坪.x) <= 8 && z >= 楼起点 ? 30 : 0));
  assert.equal(房.房间.动作('p1', 'play:start', `无人机|${停机坪.id}`), true);
  assert.equal(房.房间.提交输入('p1', 输入({ moveY: 1 })), true);
  let 帧数 = 0;
  while (房.取玩法() && 帧数 < 200) {
    房.推();
    帧数++;
  }
  assert.ok(帧数 < 200, '五秒内应该撞上楼');
  const 事件 = 房.房间.取出事件().filter(项 => 项.type === 'play:finished');
  assert.equal(事件.length, 1);
  assert.equal(事件[0].payload?.失控, '撞楼');
  assert.equal(事件[0].payload?.得分, 0);
  assert.equal(事件[0].payload?.胜利, false);
  const 玩家 = 房.房间.玩家.get('p1')!;
  assert.equal(玩家.挑战状态.金牌.includes('无人机'), false);
  assert.equal(玩家.玩法最高分['无人机'] ?? 0, 0);
  assert.equal(房.取玩法(), null, '撞楼后会话关闭');
  assert.equal(房.房间.动作('p1', 'play:start', `无人机|${停机坪.id}`), false, '进冷却');
});

test('无人机撞楼_同位置高于楼顶不撞', () => {
  const 楼起点 = 停机坪.z + 60;
  const 房 = 建房((x, z) => (Math.abs(x - 停机坪.x) <= 40 && z >= 楼起点 ? 20 : 0));
  assert.equal(房.房间.动作('p1', 'play:start', `无人机|${停机坪.id}`), true);
  assert.equal(房.房间.提交输入('p1', 输入({ moveY: 1, vertical: 1 })), true);
  for (let 帧 = 0; 帧 < 240; 帧++) 房.推();
  const 快照 = 房.取玩法();
  assert.ok(快照, '还在会话里');
  assert.equal(快照.失控, null);
  assert.ok((快照.高度 as number) > 20, `飞到了 ${快照.高度} 米`);
  const 飞机 = 快照.无人机 as { z: number };
  assert.ok(飞机.z > 楼起点, '确实飞过了楼的上方');
});

test('无人机撞楼_机体落在空邻格里但贴着楼边也要判撞', () => {
  const 格们 = new Array(9 * 9).fill(0);
  格们[4 * 9 + 4] = Math.round(40 / 城市高度单位);
  const 网格 = 解码城市高度(打包(9, 9, 8, 0, 0, 格们));
  const 楼格中心 = { x: 4 * 8 + 4, z: 4 * 8 + 4 };
  assert.equal(楼顶高度(网格, 楼格中心.x, 楼格中心.z, 0), 40);
  const 会话: 无人机会话 = 建无人机会话('p1', '无人机-停机坪', { x: 楼格中心.x, z: 楼格中心.z }, 0);
  会话.位置 = { x: 楼格中心.x + 4 + 0.3, y: 10, z: 楼格中心.z };
  assert.equal(取格高度(网格, 5, 4), 0, '机体所在格本身是空的');
  assert.equal(判定撞楼(会话, (x, z, 半径) => 楼顶高度(网格, x, z, 半径)), true);
  assert.equal(会话.失控, '撞楼');
  assert.equal(无人机快照(会话, 0).失控, '撞楼');
  const 远处: 无人机会话 = 建无人机会话('p2', '无人机-停机坪', { x: 楼格中心.x, z: 楼格中心.z }, 0);
  远处.位置 = { x: 楼格中心.x + 12, y: 10, z: 楼格中心.z };
  assert.equal(判定撞楼(远处, (x, z, 半径) => 楼顶高度(网格, x, z, 半径)), false);
});

test('无人机撞楼_真实城市数据把楼顶算成不可穿越', () => {
  const 体 = gunzipSync(readFileSync(new URL('../../shared/data/城市高度.bin.gz', import.meta.url)));
  const 网格 = 解码城市高度(new Uint8Array(体));
  let 已测 = 0;
  const 样本高: number[] = [];
  for (let 列号 = 0; 列号 < 网格.列 && 已测 < 3; 列号 += 20) {
    for (let 行号 = 0; 行号 < 网格.行 && 已测 < 3; 行号 += 40) {
      const 高 = 取格高度(网格, 列号, 行号);
      if (高 < 20) continue;
      样本高.push(高);
      const x = 网格.最小x + (列号 + 0.5) * 网格.格大小;
      const z = 网格.最小z + (行号 + 0.5) * 网格.格大小;
      const 撞 = 建无人机会话('p1', '无人机-停机坪', { x, z }, 0);
      撞.位置 = { x, y: 高 - 1, z };
      assert.equal(判定撞楼(撞, 取楼顶高度), true, `楼顶 ${高} 米、飞 ${高 - 1} 米应撞`);
      const 越 = 建无人机会话('p2', '无人机-停机坪', { x, z }, 0);
      越.位置 = { x, y: 高 + 5, z };
      assert.equal(判定撞楼(越, 取楼顶高度), false, `楼顶 ${高} 米、飞 ${高 + 5} 米不该撞`);
      已测++;
    }
  }
  assert.equal(已测, 3);
  assert.deepEqual(样本高, [87, 109.5, 57]);
});

test('无人机撞楼_停机坪周边确实有楼_规则在真实场地上会生效', () => {
  let 最近 = Infinity;
  let 最近高 = 0;
  for (let dz = -140; dz <= 140; dz += 2) {
    for (let dx = -140; dx <= 140; dx += 2) {
      const 高 = 取楼顶高度(停机坪.x + dx, 停机坪.z + dz, 无人机机体半径);
      if (高 <= 0) continue;
      const 距 = Math.hypot(dx, dz);
      if (距 < 最近) {
        最近 = 距;
        最近高 = 高;
      }
    }
  }
  assert.equal(最近, Math.hypot(24, 100));
  assert.equal(最近高, 79.5);
  assert.ok(最近 <= 150, `活动半径内最近的楼在 ${最近.toFixed(0)} 米外`);
  assert.ok(最近高 > 20, `最近的楼高 ${最近高} 米`);
  console.log(`活动半径内最近的楼：${最近.toFixed(1)} 米外、${最近高} 米高`);
});

test('无人机撞楼_真实赛道每一环都压在自己楼的楼顶之上', () => {
  const 环们 = 建无人机赛道(停机坪.id, { x: 停机坪.x, z: 停机坪.z }, 取楼顶高度);
  assert.deepEqual(环们.map(环 => 取楼顶高度(环.x, 环.z, 无人机机体半径)), [0, 0, 0, 0, 0]);
  assert.deepEqual(环们.map(环 => 环.y), [14, 21, 28, 35, 42]);
  for (const 环 of 环们) {
    const 楼顶 = 取楼顶高度(环.x, 环.z, 无人机机体半径);
    assert.ok(环.y >= 楼顶 + 6 || 楼顶 === 0, `第 ${环.序号 + 1} 环 ${环.y} 米，楼顶 ${楼顶} 米`);
    assert.ok(环.y <= 无人机限高 - 4, `第 ${环.序号 + 1} 环超出限高`);
  }
  const 高楼中心 = { x: 2180, z: 3910 };
  const 高楼环们 = 建无人机赛道(停机坪.id, 高楼中心, 取楼顶高度);
  const 楼顶们 = 高楼环们.map(环 => 取楼顶高度(环.x, 环.z, 无人机机体半径));
  assert.deepEqual(楼顶们, [0, 119.5, 0, 0, 0]);
  assert.deepEqual(高楼环们.map(环 => 环.y), [14, 125.5, 132.5, 136, 136]);
  for (let 序 = 0; 序 < 高楼环们.length; 序++) {
    assert.ok(高楼环们[序].y >= 楼顶们[序] + 6 || 楼顶们[序] === 0, `第 ${序 + 1} 环 ${高楼环们[序].y} 米，楼顶 ${楼顶们[序]} 米`);
    assert.ok(高楼环们[序].y <= 无人机限高 - 4, `第 ${序 + 1} 环超出限高`);
  }
  assert.ok(高楼环们[1].y > 60, '第二环被抬到楼顶上方');
  console.log(`赛道高度 ${环们.map(环 => 环.y).join(' → ')} 米，高楼中心 ${高楼环们.map(环 => 环.y).join(' → ')} 米，限高 ${无人机限高} 米`);
});

test('无人机撞楼_单次楼顶查询开销不到 0.1 毫秒', () => {
  const 次数 = 20_000;
  const 起点 = process.hrtime.bigint();
  let 和 = 0;
  for (let i = 0; i < 次数; i++) {
    const x = 停机坪.x + (i % 200) - 100;
    const z = 停机坪.z + ((i * 7) % 200) - 100;
    和 += 取楼顶高度(x, z, 无人机机体半径);
  }
  const 微秒 = Number(process.hrtime.bigint() - 起点) / 1000 / 次数;
  assert.ok(和 >= 0);
  assert.ok(微秒 < 100, `单次 ${微秒.toFixed(3)} 微秒，等于 ${(微秒 / 1000).toFixed(4)} 毫秒`);
  console.log(`单次楼顶查询 ${微秒.toFixed(3)} 微秒`);
});
