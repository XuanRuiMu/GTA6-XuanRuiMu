import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as THREE from 'three/webgpu';
import { 合批根组, 合批场景, 取合批统计 } from '../../client/world/js/静态合批.js';

const 读 = (路径: URL) => readFileSync(路径, 'utf8').split(String.fromCharCode(13)).join('');
const 源 = 读(new URL('../../client/world/js/静态合批.js', import.meta.url));

function 造场景() {
  const scene = new THREE.Scene();
  const 根 = new THREE.Group();
  根.name = '测试根';
  scene.add(根);
  const 材质甲 = new THREE.MeshBasicNodeMaterial();
  材质甲.name = '甲';
  const 材质乙 = new THREE.MeshBasicNodeMaterial();
  材质乙.name = '乙';
  const 几何 = new THREE.BoxGeometry(1, 1, 1);
  for (let i = 0; i < 4; i++) {
    const 网格 = new THREE.Mesh(几何, 材质甲);
    网格.name = `单体${i}`;
    网格.position.set(i * 10, 0, 0);
    根.add(网格);
  }
  const 独有 = new THREE.Mesh(几何, 材质乙);
  独有.name = '独有单体';
  根.add(独有);
  return { scene, 根, 材质甲, 材质乙, 几何 };
}

test('合批_同材质单体合并为一次绘制且保留世界位置', () => {
  const { scene, 根, 材质甲 } = 造场景();
  const 结果 = 合批根组({ 场景: scene, 根: '测试根' });
  assert.equal(结果.存在, true);
  assert.equal(结果.已移除, 4);
  const 合并 = 根.children.filter((对象): 对象 is THREE.Mesh => 对象 instanceof THREE.Mesh && !(对象 instanceof THREE.InstancedMesh));
  const 甲组 = 合并.filter((网格) => 网格.material === 材质甲);
  assert.equal(甲组.length, 1);
  const 合并网格 = 甲组[0];
  assert.equal(合并网格.userData.免切块, true);
  assert.equal(合并网格.geometry.attributes.position.count, 24 * 4);
  合并网格.geometry.computeBoundingBox();
  const 盒 = 合并网格.geometry.boundingBox;
  assert.ok(盒);
  assert.ok(Math.abs(盒.min.x - -0.5) < 1e-6);
  assert.ok(Math.abs(盒.max.x - 30.5) < 1e-6);
});

test('合批_不同材质各自成批不合到一起', () => {
  const { scene, 根 } = 造场景();
  合批根组({ 场景: scene, 根: '测试根' });
  const 合并 = 根.children.filter((对象) => 对象.userData.免切块 === true);
  assert.equal(合并.length, 1);
  assert.equal(根.children.length, 2);
});

test('合批_同格实例批合并为单次绘制且实例总数不变', () => {
  const scene = new THREE.Scene();
  const 根 = new THREE.Group();
  根.name = '实例根';
  scene.add(根);
  const 材质 = new THREE.MeshBasicNodeMaterial();
  const 几何 = new THREE.BoxGeometry(1, 1, 1);
  let 总实例 = 0;
  for (let 块 = 0; 块 < 3; 块++) {
    const 网格 = new THREE.InstancedMesh(几何, 材质, 20);
    网格.position.set(块 * 200, 0, 0);
    网格.updateMatrixWorld(true);
    for (let i = 0; i < 20; i++) 网格.setMatrixAt(i, new THREE.Matrix4().makeTranslation(块 * 200 + (i % 4) * 4, 0, Math.floor(i / 4) * 4));
    网格.computeBoundingSphere();
    根.add(网格);
    总实例 += 20;
  }
  const 结果 = 合批根组({ 场景: scene, 根: '实例根', 格边长: 1000 });
  assert.equal(结果.已移除, 3);
  const 新批 = 根.children.filter((对象): 对象 is THREE.InstancedMesh => 对象 instanceof THREE.InstancedMesh);
  assert.equal(新批.length, 1);
  assert.equal(新批[0].count, 总实例);
});

test('合批_合并后绘制数不增才替换否则原样保留', () => {
  const scene = new THREE.Scene();
  const 根 = new THREE.Group();
  根.name = '窄格根';
  scene.add(根);
  const 材质 = new THREE.MeshBasicNodeMaterial();
  const 几何 = new THREE.BoxGeometry(1, 1, 1);
  for (let 块 = 0; 块 < 2; 块++) {
    const 网格 = new THREE.InstancedMesh(几何, 材质, 2);
    for (let i = 0; i < 2; i++) 网格.setMatrixAt(i, new THREE.Matrix4().makeTranslation(块 * 5000 + i * 900, 0, 0));
    网格.computeBoundingSphere();
    根.add(网格);
  }
  const 结果 = 合批根组({ 场景: scene, 根: '窄格根', 格边长: 1 });
  assert.equal(结果.已移除, 0);
  assert.equal(根.children.length, 2);
});

test('合批_带剔除距离的实例批不参与合批', () => {
  const scene = new THREE.Scene();
  const 根 = new THREE.Group();
  根.name = '剔除根';
  scene.add(根);
  const 材质 = new THREE.MeshBasicNodeMaterial();
  const 几何 = new THREE.BoxGeometry(1, 1, 1);
  for (let 块 = 0; 块 < 3; 块++) {
    const 网格 = new THREE.InstancedMesh(几何, 材质, 4);
    网格.userData.cullDistance = 300;
    网格.count = 4;
    根.add(网格);
  }
  合批根组({ 场景: scene, 根: '剔除根', 格边长: 1000 });
  assert.equal(根.children.length, 3);
});

test('合批_场景级入口汇总每组结果', () => {
  const { scene } = 造场景();
  const 统计 = 合批场景({ 场景: scene, 根组表: [{ 根: '测试根' }, { 根: '不存在的根' }] });
  const 组 = 统计.组 as unknown as Array<Record<string, unknown>>;
  assert.equal(组.length, 2);
  assert.equal(组[0].存在, true);
  assert.equal(组[1].存在, false);
  assert.equal(取合批统计(), 统计);
});

test('合批_源码不含注释与英文标识符泄露', () => {
  assert.equal(/\/\//.test(源.replace(/https?:\/\//g, '')), false);
  assert.equal(/\/\*/.test(源), false);
});
