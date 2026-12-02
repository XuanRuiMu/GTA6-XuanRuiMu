import test from 'node:test';
import * as THREE from 'three/webgpu';
import assert from 'node:assert/strict';
import { 取画面标记, 投影到屏幕, 画面标记上限, 画面标记半径 } from '../../client/world/js/画面标记.js';

test('画面标记_只取半径内且按距离从近到远', () => {
  const 点列 = [
    { x: 100, z: 0, 类别: '商店', id: 'a' },
    { x: 20, z: 0, 类别: '任务', id: 'b' },
    { x: 900, z: 0, 类别: '收藏', id: 'c' }
  ];
  const 结果 = 取画面标记(点列, { x: 0, z: 0 });
  assert.deepEqual(结果.map(项 => 项.id), ['b', 'a']);
  assert.ok(结果[0].距离 < 结果[1].距离);
});

test('画面标记_数量上限封顶', () => {
  const 点列 = Array.from({ length: 20 }, (_项, 号) => ({ x: 号 * 5, z: 0, 类别: '玩法', id: `p${号}` }));
  const 结果 = 取画面标记(点列, { x: 0, z: 0 });
  assert.equal(结果.length, 画面标记上限);
  assert.equal(结果[0].id, 'p0');
});

test('画面标记_半径边界包含等距且越界不出现', () => {
  const 点列 = [
    { x: 画面标记半径, z: 0, 类别: '发现', id: '边' },
    { x: 画面标记半径 + 1, z: 0, 类别: '发现', id: '外' }
  ];
  const 结果 = 取画面标记(点列, { x: 0, z: 0 });
  assert.deepEqual(结果.map(项 => 项.id), ['边']);
});

test('画面标记_坏点与空输入被跳过', () => {
  assert.deepEqual(取画面标记(null, { x: 0, z: 0 }), []);
  assert.deepEqual(取画面标记([], null), []);
  const 结果 = 取画面标记([{ x: Number.NaN, z: 0 }, null, { x: 3, z: 4, 类别: '商店', id: 'g' }], { x: 0, z: 0 });
  assert.deepEqual(结果.map(项 => 项.id), ['g']);
  assert.equal(结果[0].距离, 5);
});

test('投影_无相机或坏坐标返回空', () => {
  assert.equal(投影到屏幕({ x: 0, y: 0, z: 0 }, null, 800, 600), null);
  assert.equal(投影到屏幕({ x: Number.NaN, y: 0, z: 0 }, {}, 800, 600), null);
});

test('投影_相机背后的点不返回坐标', () => {
  const 相机 = new THREE.PerspectiveCamera(60, 16 / 9, 0.1, 1000);
  相机.position.set(0, 0, 10);
  相机.lookAt(0, 0, 0);
  相机.updateMatrixWorld(true);
  const 前方 = 投影到屏幕({ x: 0, y: 0, z: 0 }, 相机, 800, 600);
  assert.ok(前方 && Math.abs(前方.x - 400) < 1 && Math.abs(前方.y - 300) < 1);
  assert.equal(投影到屏幕({ x: 0, y: 0, z: 40 }, 相机, 800, 600), null);
});

test('投影_视野外的点不返回坐标', () => {
  const 相机 = new THREE.PerspectiveCamera(60, 16 / 9, 0.1, 1000);
  相机.position.set(0, 0, 10);
  相机.lookAt(0, 0, 0);
  相机.updateMatrixWorld(true);
  assert.equal(投影到屏幕({ x: 400, y: 0, z: 0 }, 相机, 800, 600), null);
});

test('画面标记_重合点位只留一枚', () => {
  const 点列 = [
    { x: 10.2, z: 20.1, 类别: '任务', id: '甲' },
    { x: 10.4, z: 20.3, 类别: '商店', id: '乙' },
    { x: 40, z: 60, 类别: '任务', id: '丙' }
  ];
  const 结果 = 取画面标记(点列, { x: 0, z: 0 });
  assert.deepEqual(结果.map(项 => 项.id), ['甲', '丙']);
});
