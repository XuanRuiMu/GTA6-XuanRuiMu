import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as THREE from 'three/webgpu';
import { 布置场景剔除, 更新场景剔除, 设置剔除档 } from '../../client/world/js/场景剔除.js';

const 读 = (路径: URL) => readFileSync(路径, 'utf8').split(String.fromCharCode(13)).join('');
const 源 = 读(new URL('../../client/world/js/场景剔除.js', import.meta.url));

function 造场景() {
  const scene = new THREE.Scene();
  const 根 = new THREE.Group();
  scene.add(根);
  const 材质 = new THREE.MeshBasicNodeMaterial();
  const 几何 = new THREE.BoxGeometry(1, 1, 1);

  const 无几何 = new THREE.Mesh();
  (无几何 as unknown as { geometry: null }).geometry = null;
  无几何.castShadow = true;
  无几何.userData.cullDistance = 120;
  根.add(无几何);

  const 空批 = new THREE.InstancedMesh(几何, 材质, 4);
  空批.count = 0;
  空批.castShadow = true;
  空批.userData.cullDistance = 120;
  根.add(空批);

  const 实例批 = new THREE.InstancedMesh(几何, 材质, 4);
  实例批.count = 4;
  实例批.castShadow = true;
  实例批.userData.cullDistance = 120;
  根.add(实例批);

  const 普通 = new THREE.Mesh(几何, 材质);
  普通.castShadow = true;
  普通.userData.cullDistance = 120;
  根.add(普通);

  return { scene, 根, 无几何, 空批, 实例批, 普通, 材质, 几何 };
}

test('场景可见性_几何缺失与空批不再抛 boundingSphere', () => {
  const { scene, 根, 空批, 实例批, 普通 } = 造场景();
  assert.doesNotThrow(() => 布置场景剔除(scene, [根], null));
  assert.doesNotThrow(() => 更新场景剔除({ x: 0, y: 0, z: 0 }));
  assert.doesNotThrow(() => 设置剔除档({ 视距米: 620, 投影远平面米: 220, 投影放大系数: 1.2 }));
  assert.equal(空批.castShadow, false, '空批不得被阴影剔除重新打开投影');
  assert.equal(实例批.castShadow, true, '半径内实例批应保留投影');
  assert.equal(普通.castShadow, true, '半径内静态网格应保留投影');
  assert.equal(实例批.visible, true);
});

test('场景可见性_包围球取用统一走守卫', () => {
  assert.ok(源.includes('function 取包围球(object)'));
  assert.ok(源.includes('if (!geometry) return null'));
  assert.ok(源.includes('if (!球 || !Number.isFinite(球.radius) || 球.radius < 0) return null'));
  assert.ok(源.includes('if (!parent || !mesh.geometry) return []'));
  assert.ok(源.includes('项.mesh.castShadow = false'));
  assert.ok(!源.includes('o.geometry.boundingSphere.clone()'));
});

test('场景可见性_视距档缩半径后远网格退出投影', () => {
  const { scene, 根, 普通 } = 造场景();
  布置场景剔除(scene, [根], null);
  设置剔除档({ 视距米: 1, 投影远平面米: 220, 投影放大系数: 1 });
  for (let i = 0; i < 120; i++) 更新场景剔除({ x: 5000, y: 0, z: 5000 });
  assert.equal(普通.castShadow, false);
});

function 造实例批(几何: THREE.BufferGeometry, 数量: number, 跨度: number, 材质: THREE.Material = new THREE.MeshBasicNodeMaterial()): THREE.InstancedMesh {
  const 批 = new THREE.InstancedMesh(几何, 材质, 数量);
  const 矩阵 = new THREE.Matrix4();
  const 列 = Math.ceil(Math.sqrt(数量));
  for (let i = 0; i < 数量; i++) {
    矩阵.makeTranslation((i % 列) * (跨度 / 列) - 跨度 / 2, 0, Math.floor(i / 列) * (跨度 / 列) - 跨度 / 2);
    批.setMatrixAt(i, 矩阵);
  }
  批.count = 数量;
  批.instanceMatrix.needsUpdate = true;
  return 批;
}

test('场景可见性_低三角量整批道具不切块', () => {
  const scene = new THREE.Scene();
  const 根 = new THREE.Group();
  scene.add(根);
  const 批 = 造实例批(new THREE.BoxGeometry(1, 1, 1), 2000, 2000);
  批.castShadow = false;
  根.add(批);
  布置场景剔除(scene, [根], null);
  const 实例网格: THREE.InstancedMesh[] = [];
  scene.traverse((o) => { if ((o as THREE.InstancedMesh).isInstancedMesh) 实例网格.push(o as THREE.InstancedMesh); });
  assert.equal(实例网格.length, 1, '低三角量整批道具必须保持单次绘制');
  assert.equal(实例网格[0], 批);
});

test('场景可见性_高三角量整批按跨度切块且块数有上限', () => {
  const scene = new THREE.Scene();
  const 根 = new THREE.Group();
  scene.add(根);
  const 批 = 造实例批(new THREE.BoxGeometry(1, 1, 1, 16, 16, 16), 400, 2000, new THREE.MeshStandardNodeMaterial());
  批.castShadow = false;
  根.add(批);
  布置场景剔除(scene, [根], null);
  const 实例网格: THREE.InstancedMesh[] = [];
  scene.traverse((o) => { if ((o as THREE.InstancedMesh).isInstancedMesh) 实例网格.push(o as THREE.InstancedMesh); });
  assert.ok(实例网格.length > 1, '高三角量整批必须切块');
  assert.ok(实例网格.length <= 49, `切块数 ${实例网格.length} 超过上限`);
  assert.ok(!实例网格.includes(批), '原整批应被替换');
});
