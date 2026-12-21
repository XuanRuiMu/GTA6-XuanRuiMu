import { test } from 'node:test';
import assert from 'node:assert/strict';
import { 在赌场门口 } from '../../client/ui/经济界面.js';
import { 赌场距离 } from '../../client/gameplay/经济交互.js';
import { 赌场锚点 } from '../../shared/domain/赌场领域.js';
import { 场所入口注册表, 场所入口坐标 } from '../../shared/domain/场所入口.js';
import { 室内场所表 } from '../../shared/domain/室内场所.js';

const 赌场大厅 = 'yu-le-du-chang-da-ting';

test('接线_赌场面板门控不得吞其他场所的门口（含公寓门）', () => {
  const 冤枉 = 场所入口注册表
    .filter(入口 => 入口.场所id !== 赌场大厅)
    .filter(入口 => 在赌场门口({ x: 入口.x, z: 入口.z }));
  assert.deepEqual(
    冤枉.map(入口 => 入口.id),
    [],
    `这些门口落在赌场面板门控半径内， Mouse2 交互会被错挂成赌场面板：${冤枉.map(入口 => 入口.id).join(', ')}`,
  );
});

test('接线_公寓门口必须仍归属公寓场所', () => {
  const 公寓 = 室内场所表['zhu-zhai-gongyu'];
  assert.ok(公寓, '公寓场所必须存在');
  const 门口 = 场所入口坐标(公寓);
  const 入口 = 场所入口注册表.find(项 => 项.场所id === 'zhu-zhai-gongyu');
  assert.ok(入口, '公寓必须有场所入口注册');
  assert.ok(Math.hypot(门口.x - 入口.x, 门口.z - 入口.z) < 0.5, '注册表坐标应与场所门口一致');
  assert.equal(在赌场门口({ x: 门口.x, z: 门口.z }), false, '公寓门口不得触发赌场面板');
});

test('接线_赌场面板在真赌场门口可达', () => {
  const 赌场 = 室内场所表[赌场大厅];
  assert.ok(赌场, '赌场大厅场所必须存在');
  const 门口 = 场所入口坐标(赌场);
  assert.ok(赌场距离({ x: 门口.x, z: 门口.z }) <= 赌场锚点.半径, '赌场面板门控必须覆盖真赌场大厅门口，否则面板无家可归');
  assert.equal(在赌场门口({ x: 赌场锚点.x, z: 赌场锚点.z }), true, '锚点本身必须命中');
});

test('接线_可步入场所门口不得互相重叠（防交互互相吞）', () => {
  const 们 = 场所入口注册表.map(入口 => ({ id: 入口.场所id, x: 入口.x, z: 入口.z }));
  assert.ok(们.length >= 2, '场所入口注册表应有内容');
  for (let 甲 = 0; 甲 < 们.length; 甲 += 1) {
    for (let 乙 = 甲 + 1; 乙 < 们.length; 乙 += 1) {
      const 距离 = Math.hypot(们[甲].x - 们[乙].x, 们[甲].z - 们[乙].z);
      assert.ok(距离 > 2, `场所门口过近：${们[甲].id} 与 ${们[乙].id} 门口仅相距 ${距离.toFixed(1)}m，Mouse2 交互必然互相吞`);
    }
  }
});
