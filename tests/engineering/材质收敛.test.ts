import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three/webgpu';
import * as TSL from 'three/tsl';
import { 收敛材质, 材质签名 } from '../../client/world/js/材质收敛.js';

test('参数完全相同的静态材质收敛成一个实例', () => {
  const 场景 = new THREE.Scene();
  const 根 = new THREE.Group();
  根.name = 'Boroughs';
  场景.add(根);
  const 几何 = new THREE.BoxGeometry(1, 1, 1);
  const 甲 = new THREE.MeshStandardNodeMaterial({ color: 0x887766, roughness: 0.6, metalness: 0.2 });
  const 乙 = new THREE.MeshStandardNodeMaterial({ color: 0x887766, roughness: 0.6, metalness: 0.2 });
  根.add(new THREE.Mesh(几何, 甲), new THREE.Mesh(几何, 乙));
  const 统计 = 收敛材质(场景);
  assert.equal(统计.合并数, 1);
  assert.equal(统计.合并后, 1);
});

test('参数不同 / 自定义节点 / 动态根不合并', () => {
  const 场景 = new THREE.Scene();
  const 静态根 = new THREE.Group();
  静态根.name = 'Boroughs';
  场景.add(静态根);
  const 几何 = new THREE.BoxGeometry(1, 1, 1);
  const 甲 = new THREE.MeshStandardNodeMaterial({ color: 0x112233, roughness: 0.5 });
  const 乙 = new THREE.MeshStandardNodeMaterial({ color: 0x334455, roughness: 0.5 });
  const 丙 = new THREE.MeshStandardNodeMaterial({ color: 0x112233, roughness: 0.5 });
  丙.emissiveNode = new THREE.Vector3(1, 0, 0) as unknown as never;
  静态根.add(new THREE.Mesh(几何, 甲), new THREE.Mesh(几何, 乙), new THREE.Mesh(几何, 丙));
  const 动态 = new THREE.Mesh(几何, new THREE.MeshStandardNodeMaterial({ color: 0x112233, roughness: 0.5 }));
  场景.add(动态);
  const 统计 = 收敛材质(场景);
  assert.equal(统计.合并数, 0);
  assert.notEqual(动态.material, 甲);
});

test('节点图相同的 TSL 材质按节点图签名归并，uniform 不同则不归并', () => {
  const { color, float, mix, sin, time } = TSL;
  const 场景 = new THREE.Scene();
  const 根 = new THREE.Group();
  根.name = 'Boroughs';
  场景.add(根);
  const 几何 = new THREE.BoxGeometry(1, 1, 1);
  const 造 = () => {
    const 材质 = new THREE.MeshStandardNodeMaterial({ color: 0x8899aa, roughness: 0.6 });
    材质.colorNode = mix(color(0x224466), color(0xaaccff), sin(time.mul(0.5)).mul(0.5).add(0.5));
    材质.roughnessNode = float(0.45);
    return 材质;
  };
  const 甲 = 造();
  const 乙 = 造();
  根.add(new THREE.Mesh(几何, 甲), new THREE.Mesh(几何, 乙));
  const 统计 = 收敛材质(场景);
  assert.equal(统计.合并数, 1);
  assert.equal((根.children[1] as THREE.Mesh).material, 甲);

  const 场景二 = new THREE.Scene();
  const 根二 = new THREE.Group();
  根二.name = 'Boroughs';
  场景二.add(根二);
  const 丙 = 造();
  丙.roughnessNode = float(0.9);
  const 丁 = 造();
  根二.add(new THREE.Mesh(几何, 丙), new THREE.Mesh(几何, 丁));
  const 统计二 = 收敛材质(场景二);
  assert.equal(统计二.合并数, 0);
});

test('签名稳定且能区分贴图与透明', () => {
  const 甲 = new THREE.MeshStandardNodeMaterial({ color: 0xffffff });
  const 乙 = new THREE.MeshStandardNodeMaterial({ color: 0xffffff });
  assert.equal(材质签名(甲), 材质签名(乙));
  乙.transparent = true;
  assert.notEqual(材质签名(甲), 材质签名(乙));
  const 贴图 = new THREE.Texture();
  乙.transparent = false;
  乙.map = 贴图;
  assert.notEqual(材质签名(甲), 材质签名(乙));
});

test('节点签名字含节点类型与算子：mul/add/sub 互不相同、同算子相同', () => {
  const { color } = TSL;
  const 造 = (算子: 'mul' | 'add' | 'sub') => {
    const 材质 = new THREE.MeshStandardNodeMaterial({ color: 0xffffff, roughness: 0.5 });
    材质.colorNode = color(0x336699)[算子](0.5);
    return 材质;
  };
  const 乘 = 材质签名(造('mul'));
  const 加 = 材质签名(造('add'));
  const 减 = 材质签名(造('sub'));
  assert.notEqual(乘, 加);
  assert.notEqual(乘, 减);
  assert.notEqual(加, 减);
  assert.equal(乘, 材质签名(造('mul')));
});
