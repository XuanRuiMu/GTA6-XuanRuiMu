import { test } from 'node:test';
import assert from 'node:assert/strict';
import { 画质预设表, 画质档序 } from '../../shared/domain/画质档.js';
import {
  行人外观表,
  外观签名,
  外观组合重复,
  外观表违规,
  发型表,
  体型表,
  年龄层表,
  风格表,
  区域表,
  区域风格表,
  外观风格可选,
  按区域时段取外观,
  是否打伞,
  打伞概率,
  打伞雨量阈值,
  行为表,
  行为表项,
  按上下文选行为,
  行为可移动,
  行为速度,
  行人LOD距离阈值米,
  取行人LOD档,
  远景裁剪距离,
  行人档位预算,
  远景实例预算,
  远景批数,
  远景合批键
} from '../../shared/domain/行人外观表.js';
import type { 时段 } from '../../shared/domain/天气.js';

const 时段们: readonly 时段[] = ['黎明', '白天', '黄昏', '夜晚', '深夜'];

test('行人外观_至少六十套且标识唯一', () => {
  assert.ok(行人外观表.length >= 60, `只有 ${行人外观表.length} 套`);
  const 标识 = new Set(行人外观表.map((外观) => 外观.id));
  assert.equal(标识.size, 行人外观表.length, '存在重复标识');
});

test('行人外观_至少十种发型且全部出现', () => {
  assert.ok(发型表.length >= 10);
  assert.equal(new Set(发型表).size, 发型表.length);
  const 出现 = new Set(行人外观表.map((外观) => 外观.发型));
  assert.ok(出现.size >= 10, `只出现 ${出现.size} 种发型`);
  for (const 发型 of 发型表) assert.ok(出现.has(发型), `发型 ${发型} 未出现`);
});

test('行人外观_三种体型与四个年龄层全部覆盖', () => {
  for (const 体型 of 体型表) assert.ok(行人外观表.some((外观) => 外观.体型 === 体型), `体型 ${体型} 缺失`);
  for (const 年龄 of 年龄层表) assert.ok(行人外观表.some((外观) => 外观.年龄层 === 年龄), `年龄层 ${年龄} 缺失`);
  for (const 风格 of 风格表) assert.ok(行人外观表.some((外观) => 外观.风格 === 风格), `风格 ${风格} 缺失`);
});

test('行人外观_组合签名无重复', () => {
  const 重 = 外观组合重复();
  assert.deepEqual(重, [], `重复外观：${重.join(', ')}`);
  const 签 = new Set(行人外观表.map(外观签名));
  assert.equal(签.size, 行人外观表.length);
});

test('行人外观_配置合法无线索越界', () => {
  const 违规 = 外观表违规();
  assert.deepEqual(违规, [], 违规.join('\n'));
});

test('行人外观_区域分配表覆盖全部区域且不空', () => {
  for (const 区域 of 区域表) {
    assert.ok(Array.isArray(区域风格表[区域]) && 区域风格表[区域].length > 0, `${区域} 无风格分配`);
    for (const 时段 of 时段们) {
      const 可选 = 外观风格可选(区域, 时段);
      assert.ok(可选.length > 0, `${区域}/${时段} 无可用风格`);
    }
  }
});

test('行人外观_按区域时段取外观落在允许风格内', () => {
  for (const 区域 of 区域表) {
    for (const 时段 of 时段们) {
      for (let 序 = 0; 序 < 4; 序++) {
        const 外观 = 按区域时段取外观(区域, 时段, 序);
        assert.ok(外观, `${区域}/${时段}/${序} 未取到外观`);
        assert.ok(外观风格可选(区域, 时段).includes(外观.风格), `${区域}/${时段} 取到 ${外观.风格} 越界`);
      }
    }
  }
});

test('行人外观_雨天打伞概率为一一律打伞', () => {
  assert.equal(打伞概率, 1);
  let 打 = 0;
  for (let 序 = 0; 序 < 100; 序++) if (是否打伞({ 雨量: 打伞雨量阈值 })) 打++;
  assert.equal(打, 100);
  assert.equal(是否打伞({ 雨量: 1, 室内: true }), false);
  assert.equal(是否打伞({ 雨量: 0 }), false);
});

test('行人行为_行为表与名录一致且静态行为不可移动', () => {
  assert.deepEqual([...Object.keys(行为表)].sort(), [...行为表项].sort());
  for (const 行为 of 行为表项) {
    const 规 = 行为表[行为];
    assert.ok(规.基础速度 >= 0);
    assert.equal(typeof 规.可移动, 'boolean');
    assert.ok(规.可用时段.length > 0);
  }
  assert.equal(行为可移动('排队'), false);
  assert.equal(行为可移动('交谈'), false);
  assert.equal(行为可移动('走路'), true);
  assert.equal(行为表['打伞'].雨天专属, true);
  assert.ok(行为速度('慢跑') > 行为速度('走路'));
});

test('行人行为_雨天自动生成打伞且各区域时段可选出行为', () => {
  assert.equal(按上下文选行为('商业区', '白天', 1, 0), '打伞');
  for (const 区域 of 区域表) {
    for (const 时段 of 时段们) {
      const 行为 = 按上下文选行为(区域, 时段, 0, 3);
      assert.ok(行为表项.includes(行为), `${区域}/${时段} 选出非法行为 ${行为}`);
      assert.ok(行为表[行为].可用时段.includes(时段), `${区域}/${时段} 选出 ${行为} 时段不符`);
    }
  }
});

test('行人LOD_距离阈值单调且分档边界正确', () => {
  assert.ok(行人LOD距离阈值米.中景 < 行人LOD距离阈值米.远景);
  assert.ok(行人LOD距离阈值米.远景 < 行人LOD距离阈值米.裁剪);
  assert.equal(取行人LOD档(0), '近景');
  assert.equal(取行人LOD档(行人LOD距离阈值米.中景), '近景');
  assert.equal(取行人LOD档(行人LOD距离阈值米.中景 + 0.01), '中景');
  assert.equal(取行人LOD档(行人LOD距离阈值米.远景 + 0.01), '远景');
  assert.equal(取行人LOD档(行人LOD距离阈值米.裁剪 + 0.01), '裁剪');
});

test('行人LOD_远景裁剪距离随画质档单调且与预设一致', () => {
  const 距离 = 画质档序.map((档) => 远景裁剪距离(档));
  for (let i = 1; i < 距离.length; i++) assert.ok(距离[i] >= 距离[i - 1], '裁剪距离必须随画质档单调不减');
  assert.equal(距离[0], Math.round(行人LOD距离阈值米.裁剪 * 0.7));
  assert.equal(距离[距离.length - 1], 行人LOD距离阈值米.裁剪);
});

test('行人LOD_各档预算之和等于画质档行人上限且随档单调', () => {
  let 前近 = 0, 前中 = 0, 前远 = 0;
  for (const 档 of 画质档序) {
    const 预算 = 行人档位预算(档);
    const 上限 = 画质预设表[档].行人上限;
    assert.equal(预算.近景 + 预算.中景 + 预算.远景, 上限, `${档} 预算和 ${预算.近景 + 预算.中景 + 预算.远景} != 上限 ${上限}`);
    assert.ok(预算.近景 >= 前近 && 预算.中景 >= 前中 && 预算.远景 >= 前远, `${档} 预算未随画质档单调`);
    前近 = 预算.近景; 前中 = 预算.中景; 前远 = 预算.远景;
    assert.equal(远景实例预算(档), 预算.远景);
  }
});

test('行人LOD_同外观远景合批减少批数', () => {
  const 甲 = 行人外观表[0];
  const 乙 = 行人外观表[1];
  const 列表 = [甲, 甲, 乙, 乙, 乙];
  assert.equal(远景合批键(甲), 远景合批键(甲));
  assert.equal(远景批数(列表), 2);
  assert.ok(远景批数(列表) < 列表.length);
});
