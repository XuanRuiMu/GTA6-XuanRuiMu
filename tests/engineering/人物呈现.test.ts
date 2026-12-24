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

function 建带骨骼蒙皮模型(选项: { 高?: number; 髋高?: number; 脚踝高?: number; 杂骨高?: number } = {}) {
  const 高 = 选项.高 ?? 1.75;
  const 几何 = new THREE.BufferGeometry();
  几何.setAttribute('position', new THREE.Float32BufferAttribute([-0.3, 0, 0, 0.3, 0, 0, 0, 高, 0], 3));
  几何.setAttribute('skinIndex', new THREE.Uint16BufferAttribute([0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0], 4));
  几何.setAttribute('skinWeight', new THREE.Float32BufferAttribute([1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0], 4));
  const 髋 = new THREE.Bone();
  髋.name = 'Hips';
  髋.position.set(0, 选项.髋高 ?? 0.93, 0);
  const 脚踝 = new THREE.Bone();
  脚踝.name = 'Foot_L';
  脚踝.position.set(0.1, 选项.脚踝高 ?? 0.1, 0);
  const 杂骨 = new THREE.Bone();
  杂骨.name = 'UnusedBone';
  杂骨.position.set(0, 选项.杂骨高 ?? -1.15, 0);
  const 网格 = new THREE.SkinnedMesh(几何, new THREE.MeshStandardMaterial());
  网格.name = 'Body';
  网格.add(髋, 脚踝, 杂骨);
  网格.bind(new THREE.Skeleton([髋, 脚踝, 杂骨]));
  const 源 = new THREE.Group();
  源.add(网格);
  return 源;
}

test('准备人物模型：量站立包围跳过骨骼，未用骨骼不拉高模型', () => {
  const 无杂骨 = 准备人物模型(建带骨骼蒙皮模型({ 杂骨高: 0 }), 1.75);
  const 有杂骨 = 准备人物模型(建带骨骼蒙皮模型({ 杂骨高: -1.15 }), 1.75);
  assert.ok(Math.abs(有杂骨.userData.比例 - 无杂骨.userData.比例) < 1e-6, `杂骨改变了比例：${有杂骨.userData.比例} vs ${无杂骨.userData.比例}`);
  assert.ok(Math.abs(有杂骨.userData.比例 - 1) < 1e-6, `比例应按网格顶点高度 1.75 归一：${有杂骨.userData.比例}`);
  const 盒 = new THREE.Box3().setFromObject(有杂骨);
  assert.ok(Math.abs(盒.min.y) < 1e-3, `模型应落到地面：${盒.min.y}`);
  assert.ok(Math.abs(盒.getSize(new THREE.Vector3()).y - 1.75) < 1e-3, '模型高度应保持 1.75');
});

test('准备人物模型：记录站立髋高、鞋底高与比例', () => {
  const 容器 = 准备人物模型(建带骨骼蒙皮模型({ 髋高: 0.93, 脚踝高: 0.1 }), 1.75);
  assert.ok(Math.abs(容器.userData.站立髋高 - 0.93) < 1e-3, `站立髋高 ${容器.userData.站立髋高}`);
  assert.ok(Math.abs(容器.userData.鞋底高 - 0.1) < 1e-3, `鞋底高 ${容器.userData.鞋底高}`);
  assert.ok(Math.abs(容器.userData.比例 - 1) < 1e-6);
  const 缩放 = 准备人物模型(建带骨骼蒙皮模型({ 高: 3.5, 髋高: 1.86, 脚踝高: 0.2 }), 1.75);
  assert.ok(Math.abs(缩放.userData.比例 - 0.5) < 1e-6, `比例 ${缩放.userData.比例}`);
  assert.ok(Math.abs(缩放.userData.站立髋高 - 0.93) < 1e-3, `缩放后站立髋高 ${缩放.userData.站立髋高}`);
  assert.ok(Math.abs(缩放.userData.鞋底高 - 0.1) < 1e-3, `缩放后鞋底高 ${缩放.userData.鞋底高}`);
});

test('准备人物模型：回退 GLB 比例与站立髋高锁定', async () => {
  const 假图 = () => {
    const 监听 = new Map<string, (事件?: unknown) => void>();
    const 图: Record<string, unknown> = {
      addEventListener(类型: string, 函数: (事件?: unknown) => void) { 监听.set(类型, 函数); if (类型 === 'load') setTimeout(() => 函数?.({ target: 图 }), 0); },
      removeEventListener() {},
      width: 4, height: 4, naturalWidth: 4, naturalHeight: 4, style: {}, crossOrigin: null, decoding: ''
    };
    Object.defineProperty(图, 'src', { get: () => 图._src, set: (值: string) => { 图._src = 值; } });
    return 图;
  };
  const 全局 = globalThis as unknown as Record<string, unknown>;
  const 原文档 = 全局.document;
  const 原self = 全局.self;
  const 原创建 = URL.createObjectURL;
  const 原撤销 = URL.revokeObjectURL;
  全局.document = { createElementNS: () => 假图(), createElement: () => 假图() };
  全局.self = globalThis;
  URL.createObjectURL = () => 'blob:fake';
  URL.revokeObjectURL = () => {};
  try {
    const fs = await import('node:fs');
    const path = await import('node:path');
    const { GLTFLoader } = await import('three/addons/loaders/GLTFLoader.js');
    const 读 = (文件: string) => new Promise<{ scene: THREE.Group }>((resolve, reject) => {
      const 数据 = fs.readFileSync(path.join(process.cwd(), 文件));
      const 缓冲 = 数据.buffer.slice(数据.byteOffset, 数据.byteOffset + 数据.byteLength);
      new GLTFLoader().parse(缓冲, '', resolve as (gltf: unknown) => void, reject);
    });
    const 杰森 = 准备人物模型((await 读('public/models/Jason-回退.glb')).scene);
    const 露西娅 = 准备人物模型((await 读('public/models/Lucia-回退.glb')).scene);
    assert.ok(Math.abs(杰森.userData.比例 - 0.7629) < 0.001, `Jason 回退比例 ${杰森.userData.比例}`);
    assert.ok(Math.abs(露西娅.userData.比例 - 0.1858) < 0.001, `Lucia 回退比例 ${露西娅.userData.比例}`);
    assert.ok(Math.abs(杰森.userData.站立髋高 - 0.9273) < 0.002, `Jason 站立髋高 ${杰森.userData.站立髋高}`);
    assert.ok(Math.abs(露西娅.userData.站立髋高 - 0.9361) < 0.002, `Lucia 站立髋高 ${露西娅.userData.站立髋高}`);
    assert.ok(杰森.userData.鞋底高 > 0.05 && 杰森.userData.鞋底高 < 0.2, `Jason 鞋底高 ${杰森.userData.鞋底高}`);
    assert.ok(露西娅.userData.鞋底高 > 0.05 && 露西娅.userData.鞋底高 < 0.2, `Lucia 鞋底高 ${露西娅.userData.鞋底高}`);
  } finally {
    全局.document = 原文档;
    全局.self = 原self;
    URL.createObjectURL = 原创建;
    URL.revokeObjectURL = 原撤销;
  }
});
