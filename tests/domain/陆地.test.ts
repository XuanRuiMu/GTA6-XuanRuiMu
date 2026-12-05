import { test } from 'node:test';
import assert from 'node:assert/strict';
import { 在陆地内, 岸线夹持, 点在多边形内 } from '../../shared/domain/陆地.js';
import {
  getIslandBoundsAtZ,
  RANDALLS_ISLAND_POLYGON,
  ROOSEVELT_ISLAND_POLYGON,
  GOVERNORS_ISLAND_POLYGON,
  LIBERTY_ISLAND_POLYGON,
  ELLIS_ISLAND_POLYGON,
  MILL_ROCK_POLYGON
} from '../../client/world/js/城市配置.js';

const 外围陆地 = [ROOSEVELT_ISLAND_POLYGON, GOVERNORS_ISLAND_POLYGON, RANDALLS_ISLAND_POLYGON, LIBERTY_ISLAND_POLYGON, ELLIS_ISLAND_POLYGON, MILL_ROCK_POLYGON];

test('在陆地内_曼哈顿带内为陆地', () => {
  assert.equal(在陆地内(-60, 480, getIslandBoundsAtZ(480), 外围陆地), true);
});

test('在陆地内_曼哈顿东侧水面不是陆地', () => {
  const 岸线 = getIslandBoundsAtZ(480);
  assert.equal(在陆地内(岸线.eastX + 40, 480, 岸线, 外围陆地), false);
});

test('在陆地内_兰德尔岛落在曼哈顿岸线之外但属陆地', () => {
  const 岸线 = getIslandBoundsAtZ(-4860);
  assert.equal(点在多边形内(RANDALLS_ISLAND_POLYGON, 2094.4, -4860), true);
  assert.ok(2094.4 > 岸线.eastX + 500);
  assert.equal(在陆地内(2094.4, -4860, 岸线, 外围陆地), true);
});

test('岸线夹持_兰德尔岛读档点原样保留', () => {
  const 结果 = 岸线夹持(2094.4, -4860, getIslandBoundsAtZ(-4860), 外围陆地);
  assert.equal(结果.命中岸边, false);
  assert.equal(结果.x, 2094.4);
});

test('岸线夹持_曼哈顿东岸外仍夹回东岸线', () => {
  const 岸线 = getIslandBoundsAtZ(480);
  const 结果 = 岸线夹持(岸线.eastX + 40, 480, 岸线, 外围陆地);
  assert.equal(结果.命中岸边, true);
  assert.equal(结果.x, 岸线.eastX - 8);
});

test('岸线夹持_曼哈顿西岸外仍夹回西岸线', () => {
  const 岸线 = getIslandBoundsAtZ(480);
  const 结果 = 岸线夹持(岸线.westX - 120, 480, 岸线, 外围陆地);
  assert.equal(结果.命中岸边, true);
  assert.equal(结果.x, 岸线.westX + 8);
});

test('岸线夹持_带内位置不位移', () => {
  const 岸线 = getIslandBoundsAtZ(480);
  const 结果 = 岸线夹持(-60, 480, 岸线, 外围陆地);
  assert.equal(结果.命中岸边, false);
  assert.equal(结果.x, -60);
});

test('在陆地内_罗斯福岛中心属陆地', () => {
  const 心 = ROOSEVELT_ISLAND_POLYGON.reduce((和, 点) => ({ x: 和.x + 点.x / ROOSEVELT_ISLAND_POLYGON.length, z: 和.z + 点.z / ROOSEVELT_ISLAND_POLYGON.length }), { x: 0, z: 0 });
  assert.equal(点在多边形内(ROOSEVELT_ISLAND_POLYGON, 心.x, 心.z), true);
  assert.equal(在陆地内(心.x, 心.z, getIslandBoundsAtZ(心.z), 外围陆地), true);
});

test('岸线余量_收紧后岸边位置也会被夹回', () => {
  const 岸线 = getIslandBoundsAtZ(480);
  const 松 = 岸线夹持(岸线.eastX - 20, 480, 岸线, 外围陆地, 8);
  const 紧 = 岸线夹持(岸线.eastX - 20, 480, 岸线, 外围陆地, 40);
  assert.equal(松.命中岸边, false);
  assert.equal(松.x, 岸线.eastX - 20);
  assert.equal(紧.命中岸边, true);
  assert.equal(紧.x, 岸线.eastX - 40);
});

test('岸线夹持_外围陆地不受曼哈顿岸线余量影响', () => {
  const 结果 = 岸线夹持(2094.4, -4860, getIslandBoundsAtZ(-4860), 外围陆地, 40);
  assert.equal(结果.命中岸边, false);
  assert.equal(结果.x, 2094.4);
});
