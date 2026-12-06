import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { 附近警察上限, 规范附近警察, 警察标记形状 } from '../../client/gameplay/附近警察.js';
import {
  警察单位种类表, 警察行为状态表, 警察单位参数_待校准, 特种单位表现, 特种警力种类表, 警察可见参数
} from '../../shared/domain/通缉领域.js';

test('枚举_客户端不再自建单位与状态枚举', () => {
  const 源码 = readFileSync(new URL('../../client/gameplay/附近警察.ts', import.meta.url), 'utf8');
  assert.equal(/export type 警察单位类别/.test(源码), false);
  assert.equal(/export type 警察状态类别/.test(源码), false);
  assert.equal(/export const 警察单位类别表/.test(源码), false);
  assert.equal(/export const 警察状态类别表/.test(源码), false);
  assert.ok(源码.includes("from '../../shared/domain/通缉领域.js'"));
});

test('枚举_上限唯一真源来自 shared 警察可见参数', () => {
  assert.equal(附近警察上限, 警察可见参数.上限);
});

test('枚举_客户端规范化认全部 shared 单位种类', () => {
  for (const 种类 of 警察单位种类表) {
    const 结果 = 规范附近警察([{ x: 1, z: 2, 类型: '步行', 种类 }]);
    assert.equal(结果.length, 1);
    assert.equal(结果[0].种类, 种类);
  }
});

test('枚举_客户端规范化认全部行为状态', () => {
  for (const 状态 of 警察行为状态表) {
    const 结果 = 规范附近警察([{ x: 1, z: 2, 类型: '步行', 状态 }]);
    assert.equal(结果[0].状态, 状态);
  }
});

test('枚举_未知单位种类不静默漂移成别的单位', () => {
  const 结果 = 规范附近警察([{ x: 1, z: 2, 类型: '步行', 种类: '骑警' }]);
  assert.equal(结果[0].种类, '步行');
  assert.ok(警察单位种类表.every(种类 => 警察标记形状(种类).length > 0));
});

test('枚举_单位参数覆盖全部种类且命中尺寸为正', () => {
  for (const 种类 of 警察单位种类表) {
    const 参数 = 警察单位参数_待校准[种类];
    assert.ok(参数.生命 > 0, `${种类} 生命`);
    assert.ok(参数.命中半径米 > 0, `${种类} 命中半径`);
    assert.ok(参数.命中身高米 > 0, `${种类} 命中身高`);
  }
});

test('枚举_特种单位表现覆盖全部种类且编号唯一', () => {
  const 编号 = new Set<string>();
  for (const 种类 of 警察单位种类表) {
    const 表现 = 特种单位表现[种类];
    assert.ok(表现.变体.length > 0, `${种类} 变体`);
    assert.equal(编号.has(表现.编号), false, `${种类} 编号重复`);
    编号.add(表现.编号);
  }
  for (const 种类 of 特种警力种类表) assert.ok(种类 in 特种单位表现);
  assert.equal(特种单位表现.路障.有生, false);
  assert.equal(特种单位表现.钉刺.有生, false);
  assert.equal(特种单位表现.坦克.有生, true);
});

test('枚举_小地图形状映射收敛到附近警察单一实现', () => {
  const 源码 = readFileSync(new URL('../../client/world/js/纽约地图.js', import.meta.url), 'utf8');
  assert.ok(源码.includes('警察标记形状(种类)'));
  assert.equal(源码.includes("种类 === 'SWAT' || 种类 === 'NOOSE'"), false);
});
