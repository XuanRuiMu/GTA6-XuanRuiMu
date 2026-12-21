import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const 读 = (路径: URL) => readFileSync(路径, 'utf8').split(String.fromCharCode(13)).join('');
const 城市网格源 = 读(new URL('../../client/world/js/城市网格.js', import.meta.url));
const 后处理源 = 读(new URL('../../client/world/js/后处理.js', import.meta.url));

test('城市网格的灯/长椅/灯池实例挂距离剔除且可实例裁剪', () => {
  const 断言 = [
    '标记城市网格剔除(benchInst, 260)',
    '标记城市网格剔除(poleInst, 320)',
    '标记城市网格剔除(globeInst, 320)',
    '标记城市网格剔除(poolInst, 200)',
    '标记城市网格剔除(inst, 剔除米)',
    '标记城市网格剔除(pools, 220)'
  ];
  for (const 行 of 断言) assert.ok(城市网格源.includes(行), `缺少 ${行}`);
  assert.match(城市网格源, /网格\.userData\.cullDistance = 米/);
  assert.match(城市网格源, /网格\.userData\.实例裁剪 = true/);
  assert.match(城市网格源, /性能实验\('城市网格剔除'\)/);
});

test('low 档泛光关闭时跳过 BloomNode 每帧更新', () => {
  assert.match(后处理源, /function 设置泛光跳过/);
  assert.match(后处理源, /THREE\.NodeUpdateType\.NONE/);
  assert.match(后处理源, /THREE\.NodeUpdateType\.FRAME/);
  assert.match(后处理源, /设置泛光跳过\(!当前裁剪\.标志\.泛光 \|\| bloomPass\.strength\.value <= 0\)/);
  assert.match(后处理源, /性能实验\('泛光跳过'\)/);
});
