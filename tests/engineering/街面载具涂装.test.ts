import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { 车队构成, 涂装码, 通道, 模拟车队分配, 近白阈值 } from '../../shared/domain/载具涂装.js';

const 交通源码 = readFileSync(new URL('../../client/world/js/交通.js', import.meta.url), 'utf8');
const 汽车源码 = readFileSync(new URL('../../client/world/js/汽车.js', import.meta.url), 'utf8');

const 街车 = 模拟车队分配(200);
const 违规则 = (项们: { 变体: string; 漆色: number }[]) => 项们.slice(0, 6).map(项 => `${项.变体}:${项.漆色.toString(16)}`).join(', ');

test('街面载具涂装_街车漆色不走纯白无涂装', () => {
  const 违规 = 街车.filter(项 => 项.涂装 === 涂装码.无 && Math.min(...通道(项.漆色)) >= 近白阈值);
  const 比例 = 违规.length / 街车.length;
  assert.equal(违规.length, 0, `纯白无涂装 ${违规则(违规)}，比例 ${比例.toFixed(4)}`);
  assert.equal(比例, 0);
});

test('街面载具涂装_抽样二十辆至少五种漆色', () => {
  const 抽样 = 街车.slice(0, 20);
  const 主色 = 抽样.map(项 => 项.漆色);
  const 种数 = new Set(主色).size;
  assert.ok(种数 >= 5, `抽样二十辆只有 ${种数} 种漆色：${主色.map(色 => 色.toString(16)).join(', ')}`);
});

test('街面载具涂装_两百辆主色分布覆盖每个车族', () => {
  const 分布 = new Map<string, Set<number>>();
  for (const 项 of 街车) {
    const 集 = 分布.get(项.变体) ?? new Set<number>();
    集.add(项.漆色);
    分布.set(项.变体, 集);
  }
  assert.equal(分布.size, new Set(车队构成).size);
  for (const [族, 色们] of 分布) {
    if (族 === 'taxi') { assert.equal(色们.size, 1); continue; }
    assert.ok(色们.size >= 3, `${族} 只有 ${色们.size} 种漆色`);
  }
});

test('街面载具涂装_交通与高速共用同一份涂装表', () => {
  assert.match(交通源码, /import \{[^}]*街面涂装表[^}]*\} from '\.\.\/\.\.\/\.\.\/shared\/domain\/载具涂装\.js'/);
  assert.match(交通源码, /const fleetStyles = 街面涂装表/);
  assert.match(交通源码, /const PALETTES = Object\.fromEntries\(\[/);
  assert.match(交通源码, /const FLEET_MIX = 车队构成;/);
  assert.doesNotMatch(交通源码, /const 商用涂装色 = \{/);
});

test('街面载具涂装_出租车与警车按涂装码出涂装', () => {
  assert.match(交通源码, /项 = 涂装项\(taxiStyles\[counts\.taxi % taxiStyles\.length\]\)/);
  assert.match(交通源码, /else if \(isPolice\) \{ 项 = 涂装项\(policeStyles\[0\]\); policeCounts\[bodyType\]\+\+; \}/);
  assert.match(交通源码, /else if \(isBoroTaxi\) 项 = 涂装项\(boroStyles\[0\]\)/);
  assert.match(汽车源码, /import \{ 涂装码 \} from '\.\.\/\.\.\/\.\.\/shared\/domain\/载具涂装\.js'/);
  assert.match(汽车源码, /const 涂装码表 = 涂装码;/);
});

test('街面载具涂装_车漆玻璃灯具轮毂各有材质分支', () => {
  assert.match(汽车源码, /const paint = fixed \? color\(fixedColorHex\) : attribute\('paintColor', 'vec3'\)/);
  assert.match(汽车源码, /const isWindow = isPart\(汽车部件表\.WINDOW\)/);
  assert.match(汽车源码, /const glassCol = mix\(glassBase/);
  assert.match(汽车源码, /mat\.emissiveNode = Fn/);
  assert.match(汽车源码, /const isTyre = isPart\(汽车部件表\.TYRE\)/);
  assert.match(汽车源码, /const isAlloy = isPart\(汽车部件表\.ALLOY\)/);
  assert.match(汽车源码, /function 创建汽车轮材质/);
});

test('街面载具涂装_出租车顶灯与前后车牌存在', () => {
  assert.match(汽车源码, /function buildTaxiSign/);
  assert.match(汽车源码, /汽车部件表\.SIGN/);
  assert.match(汽车源码, /function carPlateTexture/);
  assert.match(汽车源码, /const \[plateF, plateR\] = spec\.plates/);
  assert.match(汽车源码, /function 创建警灯条材质/);
});
