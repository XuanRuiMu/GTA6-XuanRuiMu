import { test } from 'node:test';
import assert from 'node:assert/strict';
import { 在陆地内, 岸线夹持, 点在多边形内 } from '../../shared/domain/陆地.js';
import {
  取岸线边界纵坐标,
  罪恶都市离岛三轮廓,
  罪恶都市离岛一轮廓,
  罪恶都市离岛二轮廓,
  罪恶都市离岛四轮廓,
  罪恶都市离岛五轮廓,
  群岛离岛一轮廓
} from '../../client/world/js/城市配置.js';

const 外围陆地 = [罪恶都市离岛一轮廓, 罪恶都市离岛二轮廓, 罪恶都市离岛三轮廓, 罪恶都市离岛四轮廓, 罪恶都市离岛五轮廓, 群岛离岛一轮廓];

test('在陆地内_罪恶都市带内为陆地', () => {
  assert.equal(在陆地内(2500, 480, 取岸线边界纵坐标(480), 外围陆地), true);
});

test('在陆地内_东侧水面不是陆地', () => {
  const 岸线 = 取岸线边界纵坐标(480);
  assert.equal(在陆地内(岸线.eastX + 40, 480, 岸线, 外围陆地), false);
});

test('在陆地内_西侧水面不是陆地', () => {
  const 岸线 = 取岸线边界纵坐标(480);
  assert.equal(在陆地内(岸线.westX - 40, 480, 岸线, 外围陆地), false);
});

test('在陆地内_草河与卡拉加山跨区带内为陆地', () => {
  assert.equal(在陆地内(-3000, 500, 取岸线边界纵坐标(500), 外围陆地), true);
  assert.equal(在陆地内(-3000, -7000, 取岸线边界纵坐标(-7000), 外围陆地), true);
  assert.equal(在陆地内(-2000, -3600, 取岸线边界纵坐标(-3600), 外围陆地), true);
});

test('在陆地内_外围陆地多边形内属陆地', () => {
  const 窄岸线 = { westX: 3600, eastX: 3700 };
  assert.equal(点在多边形内(罪恶都市离岛三轮廓, 4175, 4950), true);
  assert.ok(4175 > 窄岸线.eastX + 400);
  assert.equal(在陆地内(4175, 4950, 窄岸线, 外围陆地), true);
});

test('岸线夹持_外围陆地读档点原样保留', () => {
  const 结果 = 岸线夹持(4175, 4950, { westX: 3600, eastX: 3700 }, 外围陆地);
  assert.equal(结果.命中岸边, false);
  assert.equal(结果.x, 4175);
});

test('岸线夹持_东岸外仍夹回东岸线', () => {
  const 岸线 = 取岸线边界纵坐标(480);
  const 结果 = 岸线夹持(岸线.eastX + 40, 480, 岸线, 外围陆地);
  assert.equal(结果.命中岸边, true);
  assert.equal(结果.x, 岸线.eastX - 8);
});

test('岸线夹持_西岸外仍夹回西岸线', () => {
  const 岸线 = 取岸线边界纵坐标(480);
  const 结果 = 岸线夹持(岸线.westX - 120, 480, 岸线, 外围陆地);
  assert.equal(结果.命中岸边, true);
  assert.equal(结果.x, 岸线.westX + 8);
});

test('岸线夹持_带内位置不位移', () => {
  const 岸线 = 取岸线边界纵坐标(480);
  const 结果 = 岸线夹持(2500, 480, 岸线, 外围陆地);
  assert.equal(结果.命中岸边, false);
  assert.equal(结果.x, 2500);
});

test('岸线夹持_草河跨区位置不位移', () => {
  const 结果 = 岸线夹持(-3000, 500, 取岸线边界纵坐标(500), 外围陆地);
  assert.equal(结果.命中岸边, false);
  assert.equal(结果.x, -3000);
});

test('在陆地内_罪恶都市离岛一中心属陆地', () => {
  const 心 = 罪恶都市离岛一轮廓.reduce((和, 点) => ({ x: 和.x + 点.x / 罪恶都市离岛一轮廓.length, z: 和.z + 点.z / 罪恶都市离岛一轮廓.length }), { x: 0, z: 0 });
  assert.equal(点在多边形内(罪恶都市离岛一轮廓, 心.x, 心.z), true);
  assert.equal(在陆地内(心.x, 心.z, 取岸线边界纵坐标(心.z), 外围陆地), true);
});

test('岸线余量_收紧后岸边位置也会被夹回', () => {
  const 岸线 = 取岸线边界纵坐标(480);
  const 松 = 岸线夹持(岸线.eastX - 20, 480, 岸线, 外围陆地, 8);
  const 紧 = 岸线夹持(岸线.eastX - 20, 480, 岸线, 外围陆地, 40);
  assert.equal(松.命中岸边, false);
  assert.equal(松.x, 岸线.eastX - 20);
  assert.equal(紧.命中岸边, true);
  assert.equal(紧.x, 岸线.eastX - 40);
});

test('岸线夹持_外围陆地不受岸线余量影响', () => {
  const 结果 = 岸线夹持(4175, 4950, { westX: 3600, eastX: 3700 }, 外围陆地, 40);
  assert.equal(结果.命中岸边, false);
  assert.equal(结果.x, 4175);
});
