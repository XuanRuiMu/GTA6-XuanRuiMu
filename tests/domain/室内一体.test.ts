import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import {
  切门洞环,
  多边形含点,
  应用可步入门洞,
  在一体内,
  解算一体移动,
  室内视线偏移,
  可步入场所序列,
  门洞内法线,
  一体加载半径,
  一体卸载半径
} from '../../shared/domain/可步入楼栋.js';
import { 室内场所表, 世界位置转局部, 局部位置转世界, 房间内净半宽, 房间内净半深, 房间门宽, type 室内场所定义 } from '../../shared/domain/室内场所.js';
import { 场所入口坐标 } from '../../shared/domain/场所入口.js';
import type { 楼栋记录 } from '../../shared/domain/可步入楼栋.js';

const 方形环 = Object.freeze([
  { x: 0, z: 0 },
  { x: 20, z: 0 },
  { x: 20, z: 30 },
  { x: 0, z: 30 }
]);
const 方形场所 = { 门: { x: 10, z: 0, 朝向: Math.PI }, 房间: { 宽: 11, 深: 12, 层高: 3 } } as unknown as 室内场所定义;

test('门洞槽：方形楼体切出真实门洞', () => {
  const 新环 = 切门洞环(方形环, 方形场所);
  assert.ok(新环);
  assert.equal(新环.length, 方形环.length + 4);
  assert.equal(多边形含点(新环, 10, 0.5), false);
  assert.equal(多边形含点(新环, 10, 11.9), false);
  assert.equal(多边形含点(新环, 10, 12.1), true);
  assert.equal(多边形含点(新环, 3, 5), true);
  assert.equal(多边形含点(新环, 10, -0.5), false);
});

test('门洞槽：门不在外墙 / 房间比外墙宽 时不切', () => {
  const 远门 = { 门: { x: 10, z: 6, 朝向: Math.PI }, 房间: { 宽: 11, 深: 12, 层高: 3 } } as unknown as 室内场所定义;
  assert.equal(切门洞环(方形环, 远门), null);
  const 超宽 = { 门: { x: 10, z: 0, 朝向: Math.PI }, 房间: { 宽: 26, 深: 12, 层高: 3 } } as unknown as 室内场所定义;
  assert.equal(切门洞环(方形环, 超宽), null);
  const 太深 = { 门: { x: 10, z: 0, 朝向: Math.PI }, 房间: { 宽: 11, 深: 40, 层高: 3 } } as unknown as 室内场所定义;
  assert.equal(切门洞环(方形环, 太深), null);
});

test('门洞槽：环方向不影响结果', () => {
  const 反向环 = [...方形环].reverse();
  const 新环 = 切门洞环(反向环, 方形场所);
  assert.ok(新环);
  assert.equal(多边形含点(新环, 10, 0.5), false);
  assert.equal(多边形含点(新环, 3, 5), true);
});

const 原始fetch = globalThis.fetch;
globalThis.fetch = (async () => new Response(readFileSync(resolve('client/world/js/building-geodata.bin.gz')))) as typeof fetch;
const { 实景建筑 } = await import('../../client/world/js/建筑地理数据.js');
globalThis.fetch = 原始fetch;

test('可步入楼栋：真实城市数据里公寓两居切出门洞', () => {
  const 楼栋 = 实景建筑.map((建筑) => ({ ...建筑, polygons: 建筑.polygons.map((多边形) => ({ outer: [...多边形.outer], holes: 多边形.holes })) })) as unknown as 楼栋记录[];
  const 已切 = 应用可步入门洞(楼栋, 室内场所表);
  assert.deepEqual(已切, [...可步入场所序列]);
  for (const 编号 of 可步入场所序列) {
    const 场所 = 室内场所表[编号];
    assert.ok(场所, `${编号} 必须在室内场所表里`);
    const 承载 = 楼栋.find((建筑) => 建筑.可步入 === 编号);
    assert.ok(承载, `${编号} 必须匹配到楼体`);
    const 法线 = 门洞内法线(场所);
    const 门外 = { x: 场所.门.x + 法线.x * 0.5, z: 场所.门.z + 法线.z * 0.5 };
    const 屋内 = { x: 场所.门.x + 法线.x * (房间内净半深(场所.房间) * 1.4), z: 场所.门.z + 法线.z * (房间内净半深(场所.房间) * 1.4) };
    const 侧墙 = { x: 场所.门.x + 法线.x * 2 - 法线.z * (房间内净半宽(场所.房间) + 2.5), z: 场所.门.z + 法线.z * 2 + 法线.x * (房间内净半宽(场所.房间) + 2.5) };
    for (const 多边形 of 承载.polygons) {
      if (多边形含点(多边形.outer, 场所.门.x, 场所.门.z) === false && 多边形含点(多边形.outer, 侧墙.x, 侧墙.z)) {
        assert.equal(多边形含点(多边形.outer, 门外.x, 门外.z), false, '门洞必须从楼体轮廓里挖开');
        assert.equal(多边形含点(多边形.outer, 屋内.x, 屋内.z), false, '房间范围必须不再算楼体实体');
        assert.equal(多边形含点(多边形.outer, 侧墙.x, 侧墙.z), true, '门洞两侧仍必须是楼体');
        return;
      }
    }
    assert.fail(`${编号} 未能验证门洞`);
  }
});

test('可步入楼栋：房间四角都落在楼体内，入口落点落在楼体外', () => {
  const 楼栋 = 实景建筑.map((建筑) => ({ ...建筑, polygons: 建筑.polygons.map((多边形) => ({ outer: [...多边形.outer], holes: 多边形.holes })) })) as unknown as 楼栋记录[];
  应用可步入门洞(楼栋, 室内场所表);
  for (const 编号 of 可步入场所序列) {
    const 场所 = 室内场所表[编号];
    const 承载 = 楼栋.find((建筑) => 建筑.可步入 === 编号);
    assert.ok(承载, `${编号} 必须匹配到楼体`);
    const 环 = 承载.polygons[0].outer;
    const 半宽 = 房间内净半宽(场所.房间) - 0.02;
    const 半深 = 房间内净半深(场所.房间) - 0.02;
    const 角点 = [[-半宽, -半深], [半宽, -半深], [半宽, 半深], [-半宽, 半深]];
    for (const [lx, lz] of 角点) {
      const 点 = 局部位置转世界(场所, lx, lz);
      assert.equal(多边形含点(环, 点.x, 点.z), false, `${编号} 房间角点必须在门洞槽里，不能在楼体实体内`);
      assert.equal(楼栋.some((建筑) => 建筑 !== 承载 && 建筑.polygons.some((多边形) => 多边形含点(多边形.outer, 点.x, 点.z))), false, `${编号} 房间角点不能落进别的楼`);
    }
    const 落点 = 场所入口坐标(场所);
    assert.equal(楼栋.some((建筑) => 建筑.polygons.some((多边形) => 多边形含点(多边形.outer, 落点.x, 落点.z))), false, `${编号} 入口落点不能落在任何楼体里`);
  }
});

test('一体移动：门洞可穿行，侧墙挡住，房间钳在墙内', () => {
  const 场所 = 室内场所表[可步入场所序列[0]];
  const 半深 = 房间内净半深(场所.房间);
  const 半宽 = 房间内净半宽(场所.房间);
  const 中心 = { x: 场所.门.x + 门洞内法线(场所).x * 2, z: 场所.门.z + 门洞内法线(场所).z * 2 };
  const 原地 = 解算一体移动(场所, 中心.x, 中心.z, 0.48);
  assert.ok(Math.hypot(原地.x - 中心.x, 原地.z - 中心.z) < 1e-6);
  const 门外 = { x: 场所.门.x, z: 场所.门.z };
  const 穿门 = 解算一体移动(场所, 门外.x, 门外.z, 0.48);
  const 局部穿门 = 世界位置转局部(场所, 穿门.x, 穿门.z);
  assert.ok(局部穿门.z < -半深, '门口正中的点必须允许走到门外');
  const 侧向 = { x: 门外.x + 门洞内法线(场所).z * (半宽 - 1), z: 门外.z - 门洞内法线(场所).x * (半宽 - 1) };
  const 撞墙 = 解算一体移动(场所, 侧向.x, 侧向.z, 0.48);
  const 局部撞墙 = 世界位置转局部(场所, 撞墙.x, 撞墙.z);
  assert.ok(局部撞墙.z >= -半深 - 1e-6, '门洞外的侧墙必须挡住');
  assert.ok(房间门宽 < 半宽 * 2);
});

test('一体判定：房内为真，街上为假', () => {
  const 场所 = 室内场所表[可步入场所序列[0]];
  const 法线 = 门洞内法线(场所);
  const 屋内 = { x: 场所.门.x + 法线.x * 3, z: 场所.门.z + 法线.z * 3 };
  const 街上 = { x: 场所.门.x - 法线.x * 3, z: 场所.门.z - 法线.z * 3 };
  assert.equal(在一体内(场所, 屋内.x, 屋内.z), true);
  assert.equal(在一体内(场所, 街上.x, 街上.z), false);
  assert.ok(一体卸载半径 > 一体加载半径);
});

test('室内视线：偏航与俯仰全范围都能改变视线', () => {
  const 正视 = 室内视线偏移(0, 0);
  assert.ok(Math.abs(正视.x) < 1e-9);
  assert.ok(Math.abs(正视.y) < 1e-9);
  assert.ok(正视.z > 2);
  for (const 角度 of [-Math.PI, -Math.PI / 2, Math.PI / 2, Math.PI * 0.75]) {
    const 视线 = 室内视线偏移(角度, 0);
    assert.ok(Math.abs(视线.x - Math.sin(角度) * 2.6) < 1e-9);
    assert.ok(Math.abs(视线.z - Math.cos(角度) * 2.6) < 1e-9);
  }
  for (const 俯仰 of [-1.2, -0.6, 0.2, 0.6, 1.2]) {
    const 视线 = 室内视线偏移(0, 俯仰);
    assert.ok(Math.abs(视线.y - -Math.sin(俯仰) * 2.6) < 1e-9);
    assert.ok(视线.y !== 0, '俯仰必须真的改变视线高度');
  }
  const 上限 = 室内视线偏移(0, 1.2);
  const 下限 = 室内视线偏移(0, -1.2);
  assert.ok(上限.y < -2.3 && 下限.y > 2.3, '±1.2 俯仰要能看地面与天花板');
});
