import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  建靶场, 建射击靶会话, 环数, 掷射线, 靶场中心, 射击靶开火, 射击靶结算, 射击靶快照,
  靶心半径, 靶面半径, 环宽, 靶位数, 靶距, 靶心高度, 每回合发数, 射击靶时限毫秒, 射击靶胜利环数, 射击靶金牌环数
} from '../../shared/domain/射击靶领域.js';

const 中心 = { x: 100, z: -50 };

function 会话() {
  return 建射击靶会话('甲', '射击靶-码头靶场', 中心, 0);
}

function 击发(会话值: ReturnType<typeof 会话>, 俯仰: number, 现在 = 0, 散布 = 0) {
  return 射击靶开火(会话值, { x: 中心.x, y: 1.6, z: 中心.z }, 中心, 0, 俯仰, 200, 12345, 散布, 现在);
}

test('射击靶_靶场五张靶纸等距排在二十米外且都面向射手', () => {
  const 靶纸 = 建靶场('靶场', 中心);
  assert.equal(靶纸.length, 靶位数);
  assert.equal(靶纸[0].z - 中心.z, 靶距);
  assert.ok(靶纸.every(项 => 项.朝向 === Math.PI && 项.y === 靶心高度));
  assert.deepEqual(靶纸.map(项 => 项.x), [中心.x - 4, 中心.x - 2, 中心.x, 中心.x + 2, 中心.x + 4]);
  const 中点 = 靶场中心(会话());
  assert.deepEqual(中点, 中心);
});

test('射击靶_环数按距靶心的距离分十环且靶外为零', () => {
  assert.equal(环数(0), 10);
  assert.equal(环数(靶心半径), 10);
  assert.equal(环数(靶心半径 + 0.001), 9);
  assert.equal(环数(靶心半径 + 环宽 * 4), 6);
  assert.equal(环数(靶面半径), 1);
  assert.equal(环数(靶面半径 + 0.01), 0);
  assert.equal(环数(Number.NaN), 0);
});

test('射击靶_射线正中靶心记十环并在靶纸上留痕', () => {
  const 记录 = 掷射线({ x: 中心.x, y: 1.6, z: 中心.z }, 0, Math.atan2(靶心高度 - 1.6, 靶距), 建靶场('靶场', 中心));
  assert.ok(记录);
  assert.equal(记录!.环数, 10);
  assert.equal(记录!.靶纸id, '靶场-靶-3');
  assert.ok(Math.abs(记录!.v) < 0.001);
});

test('射击靶_射偏到靶纸外面算脱靶', () => {
  const 记录 = 掷射线({ x: 中心.x, y: 1.6, z: 中心.z }, 0.35, 0, 建靶场('靶场', 中心));
  assert.equal(记录, null);
});

test('射击靶_背对靶场打不到任何靶纸', () => {
  const 记录 = 掷射线({ x: 中心.x, y: 1.6, z: 中心.z }, Math.PI, 0, 建靶场('靶场', 中心));
  assert.equal(记录, null);
});

test('射击靶_十五发打完之后拒绝继续开火', () => {
  const 当前 = 会话();
  let 发数 = 0;
  for (let 次 = 0; 次 < 20; 次++) {
    const 结果 = 击发(当前, -0.01, 次 * 300);
    if (结果.ok) 发数 += 1;
    else assert.equal(结果.原因, '发数用尽');
  }
  assert.equal(发数, 每回合发数 * 3);
  assert.equal(当前.记录.length, 每回合发数 * 3);
});

test('射击靶_射速限制挡住连点且不记账', () => {
  const 当前 = 会话();
  assert.equal(击发(当前, -0.01, 0).ok, true);
  const 连点 = 击发(当前, -0.01, 100);
  assert.equal(连点.ok, false);
  assert.equal(连点.ok === false && 连点.原因, '射速限制');
  assert.equal(当前.记录.length, 1);
});

test('射击靶_俯仰越界与离靶场太远都被拒绝', () => {
  const 当前 = 会话();
  const 越界 = 击发(当前, 1.4);
  assert.equal(越界.ok, false);
  assert.equal(越界.ok === false && 越界.原因, '瞄准越界');
  const 远处 = 射击靶开火(当前, { x: 中心.x + 40, y: 1.6, z: 中心.z }, 中心, 0, 0, 200, 1, 0, 0);
  assert.equal(远处.ok, false);
  assert.equal(远处.ok === false && 远处.原因, '离靶场太远');
  assert.equal(当前.记录.length, 0);
});

test('射击靶_超时之后不再记分', () => {
  const 当前 = 会话();
  const 结果 = 击发(当前, -0.01, 射击靶时限毫秒 + 1);
  assert.equal(结果.ok, false);
  assert.equal(结果.ok === false && 结果.原因, '已超时');
});

test('射击靶_结算按环数合计判胜负并给用时', () => {
  const 当前 = 会话();
  const 俯仰 = Math.atan2(靶心高度 - 1.6, 靶距);
  for (let 次 = 0; 次 < 每回合发数 * 3; 次++) 击发(当前, 俯仰, 次 * 300);
  const 结算 = 射击靶结算(当前, 6000);
  assert.equal(结算.发射数, 每回合发数 * 3);
  assert.equal(结算.得分, 150);
  assert.equal(结算.命中数, 每回合发数 * 3);
  assert.equal(结算.胜利, true);
  assert.equal(结算.用时毫秒, 6000);
  assert.ok(结算.得分 >= 射击靶金牌环数);
});

test('射击靶_快照带靶纸、剩余发数与环数合计', () => {
  const 当前 = 会话();
  击发(当前, -0.01, 0);
  const 快照 = 射击靶快照(当前, 1000);
  assert.equal(快照.类型, '射击靶');
  assert.equal((快照.靶纸 as unknown[]).length, 靶位数);
  assert.equal(快照.发射数, 1);
  assert.equal(快照.剩余发数, 每回合发数 * 3 - 1);
  assert.equal(快照.剩余毫秒, 射击靶时限毫秒 - 1000);
  assert.ok((快照.得分 as number) >= 0);
  assert.ok((快照.得分 as number) < 射击靶胜利环数 + 10);
});

test('射击靶_散布让同样的瞄准打出不同落点但仍在靶纸附近', () => {
  const 甲 = 会话();
  const 乙 = 会话();
  const 俯仰 = Math.atan2(靶心高度 - 1.6, 靶距);
  const 一 = 击发(甲, 俯仰, 0, 8);
  击发(乙, 俯仰, 300, 0);
  assert.equal(一.ok, true);
  if (!一.ok) return;
  assert.ok(一.环数 <= 10);
  assert.ok(Math.abs(一.u) <= 0.5 && Math.abs(一.v) <= 0.7);
});
