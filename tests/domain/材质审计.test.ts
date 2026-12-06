import { test } from 'node:test';
import assert from 'node:assert/strict';
import { 审计受光材质, 材质缺外观, 是基础材质, 是受光材质 } from '../../shared/domain/材质校验.js';

test('材质审计_受光类型与基础类型互斥', () => {
  assert.equal(是受光材质('MeshStandardNodeMaterial'), true);
  assert.equal(是受光材质('MeshPhysicalMaterial'), true);
  assert.equal(是受光材质('MeshBasicNodeMaterial'), false);
  assert.equal(是基础材质('MeshBasicNodeMaterial'), true);
  assert.equal(是基础材质('MeshStandardNodeMaterial'), false);
});

test('材质审计_纯白无贴图受光材质判为缺外观', () => {
  assert.equal(材质缺外观({ 类型: 'MeshStandardNodeMaterial', 颜色: '#ffffff' }), true);
  assert.equal(材质缺外观({ 类型: 'MeshStandardNodeMaterial', 颜色: '#e2dbc8' }), false);
  assert.equal(材质缺外观({ 类型: 'MeshStandardNodeMaterial', 颜色: '#ffffff', 有贴图: true }), false);
  assert.equal(材质缺外观({ 类型: 'MeshStandardNodeMaterial', 颜色: '#ffffff', 有色节点: true }), false);
  assert.equal(材质缺外观({ 类型: 'MeshStandardNodeMaterial', 颜色: '#ffffff', 顶点色: true }), false);
  assert.equal(材质缺外观({ 类型: 'MeshStandardNodeMaterial', 颜色: '#ffffff', 实例色: true }), false);
  assert.equal(材质缺外观({ 类型: 'MeshStandardNodeMaterial', 颜色: '#ffffff', 有法线贴图: true }), false);
  assert.equal(材质缺外观({ 类型: 'MeshStandardNodeMaterial', 颜色: '#ffffff', 金属度: 1 }), false);
  assert.equal(材质缺外观({ 类型: 'MeshPhysicalMaterial', 颜色: '#ffffff', 透明: true }), false);
  assert.equal(材质缺外观({ 类型: 'MeshStandardNodeMaterial', 颜色: '#ffffff', 自发光: '#ff8800' }), false);
});

test('材质审计_基础材质不参与受光审计', () => {
  assert.equal(材质缺外观({ 类型: 'MeshBasicNodeMaterial', 颜色: '#ffffff' }), false);
});

test('材质审计_列出全部缺外观材质并带上对象名', () => {
  const 列表 = [
    { 类型: 'MeshStandardNodeMaterial', 颜色: '#ffffff' },
    { 类型: 'MeshStandardNodeMaterial', 颜色: '#a45a45' },
    { 类型: 'MeshPhysicalNodeMaterial', 颜色: '#ffffff' }
  ];
  const 问题 = 审计受光材质(列表, (索引) => ['屋顶水箱', '立面', '玻璃'][索引]);
  assert.deepEqual(问题, ['屋顶水箱｜MeshStandardNodeMaterial｜#ffffff', '玻璃｜MeshPhysicalNodeMaterial｜#ffffff']);
});
