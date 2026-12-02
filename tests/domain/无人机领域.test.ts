import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  建无人机赛道, 建无人机会话, 推进无人机, 无人机结算, 无人机快照, 下一个环,
  无人机环数, 无人机限高, 无人机最低高, 无人机活动半径, 无人机最大速度, 无人机时限毫秒
} from '../../shared/domain/无人机领域.js';

const 中心 = { x: 500, z: -300 };
const 静默 = { 前: 0, 右: 0, 上: 0 };

function 会话() {
  return 建无人机会话('甲', '无人机-停机坪', 中心, 0);
}

function 飞(会话值: ReturnType<typeof 会话>, 输入: { 前: number; 右: number; 上: number }, 秒数: number) {
  const 步长 = 1 / 20;
  for (let 剩余 = 秒数; 剩余 > 0; 剩余 -= 步长) 推进无人机(会话值, 输入, Math.min(步长, 剩余), 0);
}

test('无人机_赛道五个环绕停机坪一圈且高度递增', () => {
  const 环 = 建无人机赛道('无人机-停机坪', 中心);
  assert.equal(环.length, 无人机环数);
  assert.deepEqual(环.map(项 => 项.序号), [0, 1, 2, 3, 4]);
  assert.ok(环.every(项 => 项.半径 === 3));
  for (let 序号 = 1; 序号 < 环.length; 序号++) assert.ok(环[序号].y > 环[序号 - 1].y);
  const 距离 = 环.map(项 => Math.hypot(项.x - 中心.x, 项.z - 中心.z));
  assert.ok(距离.every(项 => Math.abs(项 - 60) < 0.001));
});

test('无人机_起飞后按输入抬高并且限速', () => {
  const 当前 = 会话();
  const 起始高度 = 当前.位置.y;
  飞(当前, { 前: 0, 右: 0, 上: 1 }, 2);
  assert.ok(当前.位置.y > 起始高度);
  飞(当前, { 前: 1, 右: 1, 上: 0 }, 4);
  assert.ok(Math.hypot(当前.速度.x, 当前.速度.y, 当前.速度.z) <= 无人机最大速度 + 0.001);
});

test('无人机_高度上下限被夹住', () => {
  const 当前 = 会话();
  飞(当前, { 前: 0, 右: 0, 上: 1 }, 20);
  assert.equal(当前.位置.y, 无人机限高);
  飞(当前, { 前: 0, 右: 0, 上: -1 }, 30);
  assert.ok(当前.位置.y >= 无人机最低高);
});

test('无人机_飞出场地算失控并停下', () => {
  const 当前 = 会话();
  飞(当前, { 前: 1, 右: 0, 上: 0 }, 20);
  assert.equal(当前.失控, '飞出场地');
  assert.ok(Math.hypot(当前.位置.x - 中心.x, 当前.位置.z - 中心.z) <= 无人机活动半径 + 0.001);
  const 结算 = 无人机结算(当前, 20_000);
  assert.equal(结算.失控, '飞出场地');
  assert.equal(结算.环数, 0);
});

test('无人机_穿环必须按顺序且不穿模', () => {
  const 当前 = 会话();
  const 第一个 = 当前.环表[0];
  当前.位置 = { x: 第一个.x, y: 第一个.y, z: 第一个.z - 8 };
  飞(当前, { 前: 1, 右: 0, 上: 0 }, 3);
  assert.deepEqual(当前.已穿, [0]);
  const 第二 = 当前.环表[1];
  当前.位置 = { x: 第二.x, y: 第二.y, z: 第二.z - 8 };
  飞(当前, { 前: 1, 右: 0, 上: 0 }, 3);
  assert.deepEqual(当前.已穿, [0, 1]);
});

test('无人机_从环外飞过环平面不算穿环', () => {
  const 当前 = 会话();
  const 第一个 = 当前.环表[0];
  当前.位置 = { x: 第一个.x + 12, y: 第一个.y, z: 第一个.z - 8 };
  飞(当前, { 前: 1, 右: 0, 上: 0 }, 3);
  assert.deepEqual(当前.已穿, []);
});

test('无人机_跳着穿第二个环不算数', () => {
  const 当前 = 会话();
  const 第二 = 当前.环表[1];
  当前.位置 = { x: 第二.x, y: 第二.y, z: 第二.z - 8 };
  飞(当前, { 前: 1, 右: 0, 上: 0 }, 3);
  assert.deepEqual(当前.已穿, []);
  assert.equal(下一个环(当前)?.序号, 0);
});

test('无人机_超时后不再推进并给出结算', () => {
  const 当前 = 会话();
  推进无人机(当前, { 前: 1, 右: 0, 上: 0 }, 1 / 20, 无人机时限毫秒 + 1);
  assert.equal(当前.位置.x, 中心.x);
  assert.equal(当前.位置.z, 中心.z);
  const 快照 = 无人机快照(当前, 无人机时限毫秒 + 1);
  assert.equal(快照.剩余毫秒, 0);
  assert.equal(快照.类型, '无人机');
  assert.equal((快照.环表 as unknown[]).length, 无人机环数);
});

test('无人机_静默悬停会因阻尼慢慢停住', () => {
  const 当前 = 会话();
  飞(当前, { 前: 1, 右: 0, 上: 0 }, 0.5);
  const 速度一 = Math.hypot(当前.速度.x, 当前.速度.z);
  飞(当前, 静默, 2);
  const 速度二 = Math.hypot(当前.速度.x, 当前.速度.z);
  assert.ok(速度一 > 0);
  assert.ok(速度二 < 速度一);
});

test('无人机_录满五个环后结算为完成给最高专注', () => {
  const 当前 = 会话();
  for (let 序号 = 0; 序号 < 无人机环数; 序号++) {
    const 环 = 当前.环表[序号];
    当前.位置 = { x: 环.x, y: 环.y, z: 环.z - 8 };
    飞(当前, { 前: 1, 右: 0, 上: 0 }, 3);
  }
  const 结算 = 无人机结算(当前, 30_000);
  assert.equal(结算.环数, 无人机环数);
  assert.equal(结算.完成, true);
  assert.equal(结算.胜利, true);
  assert.equal(结算.用时毫秒, 30_000);
});
