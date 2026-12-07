import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three/webgpu';
import { 主角模型是否可用 } from '../../shared/domain/人物呈现.js';
import { 准备人物模型 } from '../../client/world/js/人物资源.js';

function 建蒙皮模型(高 = 1.75) {
  const 几何 = new THREE.BufferGeometry();
  几何.setAttribute('position', new THREE.Float32BufferAttribute([-0.3, 0, 0, 0.3, 0, 0, 0, 高, 0], 3));
  几何.setAttribute('skinIndex', new THREE.Uint16BufferAttribute([0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0], 4));
  几何.setAttribute('skinWeight', new THREE.Float32BufferAttribute([1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0], 4));
  const 骨 = new THREE.Bone();
  骨.name = 'Hips';
  const 网格 = new THREE.SkinnedMesh(几何, new THREE.MeshStandardMaterial());
  网格.name = 'Body';
  网格.add(骨);
  网格.bind(new THREE.Skeleton([骨]));
  const 静态 = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.1, 0.1), new THREE.MeshStandardMaterial());
  静态.name = 'Prop';
  静态.visible = false;
  const 源 = new THREE.Group();
  源.add(网格, 静态);
  return 源;
}

test('主角模型是否可用：网格与贴图都齐全才算可用', () => {
  assert.equal(主角模型是否可用({ 网格数: 46, 贴图数: 35 }), true);
  assert.equal(主角模型是否可用({ 网格数: 1, 贴图数: 1 }), true);
  assert.equal(主角模型是否可用({ 网格数: 46, 贴图数: 0 }), false);
  assert.equal(主角模型是否可用({ 网格数: 0, 贴图数: 35 }), false);
  assert.equal(主角模型是否可用({ 网格数: 0, 贴图数: 0 }), false);
  assert.equal(主角模型是否可用({ 网格数: 46, 贴图数: 35, 失败: true }), false);
  assert.equal(主角模型是否可用(null), false);
  assert.equal(主角模型是否可用(undefined), false);
});

test('准备人物模型：蒙皮网格不吃视锥剔除，静态网格保留剔除', () => {
  const 容器 = 准备人物模型(建蒙皮模型());
  const 蒙皮 = 容器.getObjectByProperty('isSkinnedMesh', true);
  const 静态 = 容器.getObjectByName('Prop');
  assert.equal(蒙皮?.frustumCulled, false);
  assert.equal(静态?.frustumCulled, true);
});

test('准备人物模型：按身高归一化并落到地面', () => {
  const 容器 = 准备人物模型(建蒙皮模型(3.5), 1.75);
  assert.ok(容器.children[0].scale.x < 0.51 && 容器.children[0].scale.x > 0.49);
  const 盒 = new THREE.Box3().setFromObject(容器);
  assert.ok(Math.abs(盒.min.y) < 1e-3);
  assert.ok(Math.abs(盒.getSize(new THREE.Vector3()).y - 1.75) < 1e-3);
});
