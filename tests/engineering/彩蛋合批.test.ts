import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three/webgpu';
import { 合批静态网格 } from '../../client/world/js/彩蛋呈现.js';

function 三角数(几何: THREE.BufferGeometry) {
  return (几何.index ? 几何.index.count : 几何.attributes.position.count) / 3;
}

test('同材质静态网格按世界位置合并且三角数守恒', () => {
  const 根 = new THREE.Group();
  const 组 = new THREE.Group();
  组.position.set(10, 0, 0);
  根.add(组);
  const 材质 = new THREE.MeshStandardMaterial({ color: 0x8899aa });
  const 甲 = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), 材质);
  甲.position.set(0, 0.5, 0);
  const 乙 = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), 材质);
  乙.position.set(2, 0.5, 0);
  组.add(甲, 乙);
  const 丙 = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), 材质);
  丙.position.set(0, 0.5, 4);
  根.add(丙);
  const 前三角 = 三角数(甲.geometry) + 三角数(乙.geometry) + 三角数(丙.geometry);
  const 统计 = 合批静态网格(根, new Set(), new Set());
  assert.equal(统计.合并掉, 3);
  assert.equal(统计.新增, 1);
  const 合并 = 根.children.find((对象) => (对象 as THREE.Mesh).isMesh) as THREE.Mesh;
  assert.ok(合并);
  assert.equal(合并.material, 材质);
  const 后三角 = 三角数(合并.geometry);
  assert.ok(Math.abs(后三角 - 前三角) < 1e-6, `三角数 ${后三角} != ${前三角}`);
  合并.geometry.computeBoundingBox();
  const 盒 = 合并.geometry.boundingBox as THREE.Box3;
  assert.ok(Math.abs(盒.min.x + 0.5) < 1e-4, `min.x=${盒.min.x}`);
  assert.ok(Math.abs(盒.max.x - 12.5) < 1e-4, `max.x=${盒.max.x}`);
  assert.ok(Math.abs(盒.min.z + 0.5) < 1e-4, `min.z=${盒.min.z}`);
  assert.ok(Math.abs(盒.max.z - 4.5) < 1e-4, `max.z=${盒.max.z}`);
});

test('禁止子树与禁止网格保持原样不参与合并', () => {
  const 根 = new THREE.Group();
  const 材质 = new THREE.MeshStandardMaterial({ color: 0x334455 });
  const 甲 = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), 材质);
  const 乙 = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), 材质);
  const 戊 = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), 材质);
  根.add(甲, 乙, 戊);
  const 活动组 = new THREE.Group();
  活动组.position.set(6, 0, 0);
  const 丙 = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), 材质);
  const 丁 = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), 材质);
  活动组.add(丙, 丁);
  根.add(活动组);
  const 统计 = 合批静态网格(根, new Set([活动组]), new Set([乙]));
  assert.equal(统计.合并掉, 2);
  assert.equal(统计.新增, 1);
  assert.equal(乙.parent, 根);
  assert.equal(丙.parent, 活动组);
  assert.equal(丁.parent, 活动组);
});

test('禁止网格为组时其子网格同样排除，阴影标记不同不合桶', () => {
  const 根 = new THREE.Group();
  const 材质 = new THREE.MeshStandardMaterial({ color: 0x556677 });
  const 活动组 = new THREE.Group();
  const 甲 = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), 材质);
  const 乙 = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), 材质);
  活动组.add(甲, 乙);
  根.add(活动组);
  const 静态甲 = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), 材质);
  const 静态乙 = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), 材质);
  静态乙.castShadow = true;
  根.add(静态甲, 静态乙);
  const 统计 = 合批静态网格(根, new Set(), new Set([活动组]));
  assert.equal(统计.合并掉, 0);
  assert.equal(甲.parent, 活动组);
  assert.equal(乙.parent, 活动组);
});

test('uv1 等二维属性纳入合桶键：属性集不同不合并，相同则保留', () => {
  const 根 = new THREE.Group();
  const 材质 = new THREE.MeshStandardMaterial({ color: 0x778899 });
  const 带uv1 = (序: number) => {
    const 几何 = new THREE.BoxGeometry(1, 1, 1);
    几何.setAttribute('uv1', new THREE.Float32BufferAttribute(new Float32Array(8 * 2), 2));
    const 网格 = new THREE.Mesh(几何, 材质);
    网格.position.x = 序;
    return 网格;
  };
  const 普通 = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), 材质);
  普通.position.x = 5;
  const 甲 = 带uv1(0);
  const 乙 = 带uv1(2);
  根.add(普通, 甲, 乙);
  const 统计 = 合批静态网格(根, new Set(), new Set());
  assert.equal(统计.合并掉, 2);
  assert.equal(统计.新增, 1);
  const 合并 = 根.children.find((对象) => (对象 as THREE.Mesh).isMesh && 对象.name.startsWith('彩蛋合并')) as THREE.Mesh;
  assert.ok(合并, '应生成合并网格');
  assert.ok(合并.geometry.attributes.uv1, 'uv1 属性应保留在合并几何中');
  assert.equal(合并.geometry.attributes.uv1.itemSize, 2);
  assert.equal(根.children.filter((对象) => (对象 as THREE.Mesh).isMesh).length, 2);
});
