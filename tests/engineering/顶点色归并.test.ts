import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three/webgpu';
import { 归并顶点色材质 } from '../../client/world/js/TSL材质.js';

function 造场景() {
  const scene = new THREE.Scene();
  const 根 = new THREE.Group();
  根.name = 'Boroughs';
  scene.add(根);
  const 几何 = new THREE.BoxGeometry(1, 1, 1);
  const 甲 = new THREE.MeshStandardNodeMaterial({ color: 0x887766, roughness: 0.6, metalness: 0.2 });
  const 乙 = new THREE.MeshStandardNodeMaterial({ color: 0x334455, roughness: 0.6, metalness: 0.2 });
  const 丙 = new THREE.MeshStandardNodeMaterial({ color: 0xaa9988, roughness: 0.9, metalness: 0.0 });
  const 甲网格 = new THREE.Mesh(几何, 甲);
  const 乙网格 = new THREE.Mesh(几何, 乙);
  const 丙网格 = new THREE.Mesh(几何, 丙);
  根.add(甲网格, 乙网格, 丙网格);
  return { scene, 根, 甲, 乙, 丙, 甲网格, 乙网格, 丙网格, 几何 };
}

test('顶点色归并_只差颜色的静态材质合成一套并烘进顶点色', () => {
  const { scene, 甲网格, 乙网格, 丙网格, 甲, 乙 } = 造场景();
  const 统计 = 归并顶点色材质(scene);
  assert.equal(统计.组, 1);
  assert.equal(统计.合并材质, 2);
  const 代表 = 甲网格.material;
  assert.equal(乙网格.material, 代表);
  assert.notEqual(代表, 甲);
  assert.notEqual(代表, 乙);
  assert.equal(代表.vertexColors, true);
  assert.equal(代表.color.getHexString(), 'ffffff');
  const 色 = 甲网格.geometry.attributes.color;
  assert.ok(色, '几何应带顶点色');
  assert.equal(色.itemSize, 3);
  assert.ok(Math.abs(色.array[0] - 甲.color.r) < 1e-6, '顶点色应等于原材质线性色');
  assert.ok(Math.abs(色.array[1] - 甲.color.g) < 1e-6);
  assert.ok(Math.abs(色.array[2] - 甲.color.b) < 1e-6);
  const 乙色 = 乙网格.geometry.attributes.color;
  assert.ok(Math.abs(乙色.array[0] - 乙.color.r) < 1e-6);
  assert.notEqual(丙网格.material, 代表);
  assert.equal(丙网格.geometry.attributes.color, undefined);
});

test('顶点色归并_参数不同或带节点/贴图的材质不合并', () => {
  const scene = new THREE.Scene();
  const 根 = new THREE.Group();
  根.name = 'Boroughs';
  scene.add(根);
  const 几何 = new THREE.BoxGeometry(1, 1, 1);
  const 带节点 = new THREE.MeshStandardNodeMaterial({ color: 0x112233 });
  带节点.colorNode = new THREE.Vector3(1, 1, 1) as unknown as never;
  const 带贴图 = new THREE.MeshStandardNodeMaterial({ color: 0x112233 });
  带贴图.map = new THREE.Texture();
  const 透明 = new THREE.MeshStandardNodeMaterial({ color: 0x112233 });
  透明.transparent = true;
  根.add(new THREE.Mesh(几何, 带节点), new THREE.Mesh(几何, 带贴图), new THREE.Mesh(几何, 透明));
  const 统计 = 归并顶点色材质(scene);
  assert.equal(统计.组, 0);
  assert.equal(统计.影响网格, 0);
});

test('顶点色归并_不碰静态根外与实例化网格', () => {
  const scene = new THREE.Scene();
  const 根 = new THREE.Group();
  根.name = 'Boroughs';
  scene.add(根);
  const 几何 = new THREE.BoxGeometry(1, 1, 1);
  const 甲 = new THREE.MeshStandardNodeMaterial({ color: 0x112233 });
  const 乙 = new THREE.MeshStandardNodeMaterial({ color: 0x445566 });
  const 根内 = new THREE.Mesh(几何, 甲);
  根.add(根内);
  const 根外 = new THREE.Mesh(几何, 乙);
  scene.add(根外);
  const 统计 = 归并顶点色材质(scene);
  assert.equal(统计.组, 0, '材质被静态根外对象共用时不得合并');
  assert.equal(根外.material, 乙);
  assert.equal(根内.material, 甲);

  const 实例 = new THREE.InstancedMesh(几何, 甲, 2);
  根.add(实例);
  const 第二轮 = 归并顶点色材质(scene);
  assert.equal(第二轮.组, 0, '实例化网格共用材质时不得合并');
});

test('顶点色归并_保留原有顶点属性且几何共享时各自克隆', () => {
  const scene = new THREE.Scene();
  const 根 = new THREE.Group();
  根.name = 'Boroughs';
  scene.add(根);
  const 几何 = new THREE.BoxGeometry(1, 1, 1);
  const 甲 = new THREE.MeshStandardNodeMaterial({ color: 0x223344, roughness: 0.4 });
  const 乙 = new THREE.MeshStandardNodeMaterial({ color: 0x8899aa, roughness: 0.4 });
  const 甲网格 = new THREE.Mesh(几何, 甲);
  const 乙网格 = new THREE.Mesh(几何, 乙);
  根.add(甲网格, 乙网格);
  归并顶点色材质(scene);
  assert.ok(甲网格.geometry.attributes.normal, '法线属性保留');
  assert.ok(甲网格.geometry.attributes.uv, 'UV 属性保留');
  assert.notEqual(甲网格.geometry, 乙网格.geometry, '共享几何必须各自克隆，避免颜色互相覆盖');
  const 甲色 = 甲网格.geometry.attributes.color.array[0];
  const 乙色 = 乙网格.geometry.attributes.color.array[0];
  assert.ok(Math.abs(甲色 - 乙色) > 1e-3, '两个网格的顶点色必须各自独立');
});

test('顶点色归并_同参数同颜色的组不再重复处理', () => {
  const scene = new THREE.Scene();
  const 根 = new THREE.Group();
  根.name = 'Boroughs';
  scene.add(根);
  const 几何 = new THREE.BoxGeometry(1, 1, 1);
  const 甲 = new THREE.MeshStandardNodeMaterial({ color: 0x556677, roughness: 0.5 });
  const 乙 = new THREE.MeshStandardNodeMaterial({ color: 0x556677, roughness: 0.5 });
  const 甲网格 = new THREE.Mesh(几何, 甲);
  const 乙网格 = new THREE.Mesh(几何, 乙);
  根.add(甲网格, 乙网格);
  const 统计 = 归并顶点色材质(scene);
  assert.equal(统计.组, 0, '颜色完全一致的组交给材质收敛，不做顶点色归并');
  assert.equal(甲网格.material, 甲);
});
