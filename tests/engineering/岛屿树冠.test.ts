import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { 岛屿树冠色调, 岛屿树冠颜色 } from '../../shared/domain/树冠图谱.js';

const 街区源码 = readFileSync(new URL('../../client/world/js/boroughs.js', import.meta.url), 'utf8');
const 街树材质源码 = readFileSync(new URL('../../client/world/js/tsl-materials.js', import.meta.url), 'utf8');

test('岛屿树冠色调是绿色系', () => {
  const [红, 绿, 蓝] = 岛屿树冠色调;
  assert.ok(绿 > 红, `绿通道 ${绿} 应大于红通道 ${红}`);
  assert.ok(绿 > 蓝, `绿通道 ${绿} 应大于蓝通道 ${蓝}`);
  assert.ok(绿 / 红 >= 1.2, `绿红比 ${(绿 / 红).toFixed(2)} 应不低于 1.2`);
});

test('岛屿树冠色调与街道树叶色缩放同一套数值', () => {
  assert.match(街树材质源码, /mul\(vec3\(0\.33, 0\.45, 0\.24\)\)/);
  assert.deepEqual([...岛屿树冠色调], [0.33, 0.45, 0.24]);
});

test('岛屿树冠颜色由色调缩放而不是纯灰度', () => {
  assert.match(街区源码, /crownMat\.colorNode = vec3\(interior\.mul\(clump\.mul\(0\.4\)\.add\(0\.78\)\)\)\.mul\(vec3\(岛屿树冠色调\[0\], 岛屿树冠色调\[1\], 岛屿树冠色调\[2\]\)\)/);
});

test('岛屿散林开启投影与接影', () => {
  assert.match(街区源码, /for \(const mesh of \[crowns, trunks\]\) \{\r?\n    mesh\.instanceMatrix\.needsUpdate = true;\r?\n    mesh\.computeBoundingSphere\(\);\r?\n    mesh\.castShadow = true;\r?\n    mesh\.receiveShadow = true;/);
});

test('岛屿树冠颜色保持绿色主导', () => {
  const [红, 绿, 蓝] = 岛屿树冠颜色(0.8, [0.3, 0.42, 0.18]);
  assert.ok(绿 > 红 && 绿 > 蓝, `明暗 0.8 时树冠色 ${红},${绿},${蓝} 应绿主导`);
  const [暗红, 暗绿, 暗蓝] = 岛屿树冠颜色(0.1, [0.3, 0.42, 0.18]);
  assert.ok(暗绿 >= 0.2 && 暗绿 <= 0.9, `暗端绿通道 ${暗绿} 应落在 0.2–0.9`);
  assert.ok(暗红 >= 0.2 && 暗蓝 >= 0.2, '暗端不得压到 0');
});
