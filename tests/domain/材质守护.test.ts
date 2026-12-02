import { test } from 'node:test';
import assert from 'node:assert/strict';
import { 是节点值, 坏节点字段, 材质节点字段 } from '../../shared/domain/材质校验.js';

const 假节点 = () => ({ isNode: true, mul: () => {} });

test('真正的 TSL 节点被认作节点', () => {
  assert.equal(是节点值(假节点()), true);
  assert.equal(是节点值(new (class { isNode = true })()), true);
});

test('普通值不是节点：颜色字面量、数字、字符串、数组都算坏值', () => {
  for (const 值 of [0xff0000, 0.5, 'red', [1, 0, 0], true]) {
    assert.equal(是节点值(值), false, String(值) + ' 不应被认作节点');
  }
});

test('outputNode 被赋成普通值会被抓出来', () => {
  const 坏材质 = { name: '坏材质', outputNode: 0xff0000 };
  assert.deepEqual(坏节点字段(坏材质), ['outputNode']);
});

test('多个字段同时被赋成普通值会全部列出', () => {
  const 坏材质 = { colorNode: 0.2, roughnessNode: 'x', metalnessNode: 假节点() };
  assert.deepEqual(坏节点字段(坏材质), ['colorNode', 'roughnessNode']);
});

test('全节点材质与未设置字段的材质都判为健康', () => {
  assert.deepEqual(坏节点字段({ colorNode: 假节点(), outputNode: 假节点() }), []);
  assert.deepEqual(坏节点字段({ name: '只有名字' }), []);
  assert.deepEqual(坏节点字段(null), []);
});

test('巡检覆盖的字段清单包含输出与主要着色阶段', () => {
  const 必需 = ['outputNode', 'colorNode', 'emissiveNode', 'alphaNode', 'translucencyNode'];
  for (const 键 of 必需) {
    assert.ok((材质节点字段 as readonly string[]).includes(键), 键 + ' 必须在巡检清单里');
  }
});
