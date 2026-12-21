import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { 剔除判定, 投影剔除半径 } from '../../shared/domain/距离剔除.js';
import { 阴影分摊表 } from '../../shared/domain/性能预算.js';

const 剔除源码 = readFileSync(new URL('../../client/world/js/场景剔除.js', import.meta.url), 'utf8');
const 光照源码 = readFileSync(new URL('../../client/world/js/光照.js', import.meta.url), 'utf8');
const 主入口源码 = readFileSync(new URL('../../client/world/js/主入口.js', import.meta.url), 'utf8');

test('实例化投影物按实例包围球建表', () => {
  assert.match(剔除源码, /if \(object\.isInstancedMesh\) \{/);
  assert.match(剔除源码, /球 = object\.boundingSphere/);
  assert.match(剔除源码, /const 球 = 取包围球\(o\);/);
});

test('切片判定时刷实例包围球', () => {
  assert.match(剔除源码, /项\.实例球 && 项\.mesh\.boundingSphere/);
  assert.match(剔除源码, /项\.mesh\.matrixWorld\.elements\[12\]/);
});

test('实例球标记在投影列表条目上', () => {
  assert.match(剔除源码, /实例球: Boolean\(o\.isInstancedMesh && o\.boundingSphere\)/);
});

test('几何球落在原点时城市树被误剔除', () => {
  const 投影半径 = 投影剔除半径(220, 1.25);
  assert.equal(投影半径, 275);
  const 几何球判距 = Math.min(投影半径, 140) + 7.4;
  assert.equal(剔除判定(2013.8 * 2013.8, 几何球判距 * 几何球判距, true), false);
});

test('实例球读数下同一片树保留投影', () => {
  const 投影半径 = 投影剔除半径(220, 1.25);
  const 实例球判距 = 投影半径 + 35.1;
  assert.equal(剔除判定(57.7 * 57.7, 实例球判距 * 实例球判距, false), true);
  assert.equal(剔除判定(57.7 * 57.7, 实例球判距 * 实例球判距, true), null);
});

test('远处的树仍然被剔除', () => {
  const 投影半径 = 投影剔除半径(220, 1.25);
  const 实例球判距 = 投影半径 + 79.4;
  assert.equal(剔除判定(1500 * 1500, 实例球判距 * 实例球判距, true), false);
});

test('阴影刷新按帧预算摊销且不再固定取模跳帧', () => {
  assert.match(光照源码, /推进阴影调度\(/);
  assert.match(光照源码, /记录阴影刷新成本\(/);
  assert.match(光照源码, /设置阴影分摊\(/);
  assert.ok(!/阴影帧序/.test(光照源码), '不得保留固定帧序取模跳帧');
  assert.ok(!/%\s*阴影刷新间隔/.test(光照源码), '不得再用取模实现阴影跳帧');
});

test('阴影分摊阈值落在性能预算真源且按档位差异化', () => {
  for (const 档位 of ['low', 'medium', 'high'] as const) {
    const 配置 = 阴影分摊表[档位];
    assert.ok(配置.每帧预算毫秒 > 0, 档位 + ' 必须有每帧阴影预算');
    assert.ok(配置.最长间隔帧数 >= 1, 档位 + ' 必须有最长刷新间隔');
    assert.ok(配置.预估成本毫秒 > 0, 档位 + ' 必须有预估刷新成本');
  }
  assert.ok(阴影分摊表.low.每帧预算毫秒 < 阴影分摊表.medium.每帧预算毫秒);
  assert.ok(阴影分摊表.medium.每帧预算毫秒 < 阴影分摊表.high.每帧预算毫秒);
  assert.ok(阴影分摊表.low.最长间隔帧数 > 阴影分摊表.high.最长间隔帧数);
});

test('主入口每帧把帧时间与档位预算交给阴影调度', () => {
  assert.match(主入口源码, /lightingSystem\.update\(cameraSystem\.currentPos, rawDt \* 1000/);
  assert.match(主入口源码, /lightingSystem\.设置阴影刷新档\(预设\.阴影刷新间隔, settings\.阴影分摊 \?\? 阴影分摊表\[预设\.档位\]\)/);
});
