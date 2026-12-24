import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as THREE from 'three/webgpu';
import { 布置场景剔除, 更新场景剔除, 设置剔除档, 设置剔除预算, 剔除统计, 取楼体分块可见表 } from '../../client/world/js/场景剔除.js';
import { 帧预算 } from '../../client/world/js/分帧调度.js';
import { 取帧预算 } from '../../shared/domain/性能预算.js';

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

test('场景可见性_楼体分块可见表按可见集合缓存并在翻转后重算', () => {
  const scene = new THREE.Scene();
  const 根 = new THREE.Group();
  scene.add(根);
  const 几何 = new THREE.BoxGeometry(1, 1, 1);
  const 材质 = new THREE.MeshBasicNodeMaterial();
  for (let i = 0; i < 4; i += 1) {
    const 网格 = new THREE.Mesh(几何, 材质);
    网格.name = 'SurveyedBuildingChunk';
    网格.userData.cullDistance = 120;
    网格.userData.分块键 = `${i},0`;
    网格.position.set(i * 40, 0, 0);
    根.add(网格);
  }
  布置场景剔除(scene, [根], null);
  const 甲 = 取楼体分块可见表(根);
  const 乙 = 取楼体分块可见表(根);
  assert.equal(甲, 乙, '可见集合未变时必须复用同一快照');
  assert.equal(甲.源数, 4);
  assert.equal(甲.可见数, 4);
  assert.equal(甲.表.get('0,0'), true);
  const 签名 = 甲.签名;
  更新场景剔除({ x: 10000, y: 0, z: 10000 });
  const 丙 = 取楼体分块可见表(根);
  assert.equal(丙, 甲, '快照对象复用，内容随可见翻转增量刷新');
  assert.notEqual(丙.签名, 签名, '可见翻转必须推进快照签名');
  assert.equal(丙.可见数, 0);
  assert.equal(丙.表.get('0,0'), false);
  const 丁 = 取楼体分块可见表(根);
  assert.equal(丁.签名, 丙.签名, '翻转结算后再次调用不得重复整树遍历');
  更新场景剔除({ x: 0, y: 0, z: 0 });
  const 戊 = 取楼体分块可见表(根);
  assert.equal(戊.可见数, 4, '回到可见集合内必须恢复整块可见');
  assert.equal(戊.表.get('0,0'), true);
  assert.equal(戊.表.get('3,0'), true);
});

test('场景可见性_投影扫掠切片按预算降级级放大', () => {
  const scene = new THREE.Scene();
  const 根 = new THREE.Group();
  scene.add(根);
  const 几何 = new THREE.BoxGeometry(1, 1, 1);
  const 材质 = new THREE.MeshBasicNodeMaterial();
  const 总数 = 300;
  for (let i = 0; i < 总数; i += 1) {
    const 网格 = new THREE.Mesh(几何, 材质);
    网格.castShadow = true;
    网格.position.set((i % 20) * 30, 0, Math.floor(i / 20) * 30);
    根.add(网格);
  }
  布置场景剔除(scene, [根], null);
  const 扫掠 = () => {
    更新场景剔除({ x: 0, y: 0, z: 0 });
    const 统 = 剔除统计();
    return { 扫掠帧数: 统.扫掠帧数, 扫掠切片: 统.扫掠切片 };
  };
  try {
    帧预算.定级(0);
    assert.deepEqual(扫掠(), { 扫掠帧数: 0, 扫掠切片: Math.ceil(总数 / 30) }, '全速级扫掠应为 30 帧一轮');
    帧预算.定级(1);
    assert.deepEqual(扫掠(), { 扫掠帧数: 1, 扫掠切片: Math.ceil(总数 / 45) }, '一级降级扫掠应为 45 帧一轮');
    帧预算.定级(2);
    assert.deepEqual(扫掠(), { 扫掠帧数: 2, 扫掠切片: Math.ceil(总数 / 60) }, '二级降级扫掠应为 60 帧一轮');
    帧预算.定级(null);
    const 自适应 = 扫掠();
    assert.ok(
      自适应.扫掠切片 >= Math.ceil(总数 / 60) && 自适应.扫掠切片 <= Math.ceil(总数 / 30),
      `解锁后扫掠切片须落在三级阶梯区间内，实得 ${自适应.扫掠切片}`
    );
  } finally {
    帧预算.定级(null);
  }
});

function 造街道灯阵(数量: number, 跨度: number, 剔除米: number, 材质: THREE.Material = new THREE.MeshStandardNodeMaterial()): THREE.InstancedMesh {
  const 批 = new THREE.InstancedMesh(new THREE.BoxGeometry(0.3, 4, 0.3, 10, 10, 10), 材质, 数量);
  const 矩阵 = new THREE.Matrix4();
  const 列 = Math.ceil(Math.sqrt(数量));
  const 步距 = 跨度 / 列;
  for (let i = 0; i < 数量; i++) {
    矩阵.makeTranslation((i % 列) * 步距 - 跨度 / 2, 2, Math.floor(i / 列) * 步距 - 跨度 / 2);
    批.setMatrixAt(i, 矩阵);
  }
  批.count = 数量;
  批.instanceMatrix.needsUpdate = true;
  批.computeBoundingSphere();
  批.userData.cullDistance = 剔除米;
  批.userData.实例裁剪 = true;
  return 批;
}

function 建街景(数量: number, 跨度: number, 剔除米: number, 相机: { x: number; y: number; z: number }) {
  const scene = new THREE.Scene();
  const 根 = new THREE.Group();
  scene.add(根);
  const 批 = 造街道灯阵(数量, 跨度, 剔除米);
  根.add(批);
  布置场景剔除(scene, [根], null, 相机);
  return { scene, 根, 批 };
}

function 保留位置(块: THREE.InstancedMesh): { x: number; z: number }[] {
  const 出: { x: number; z: number }[] = [];
  const 数组 = 块.instanceMatrix.array;
  for (let i = 0; i < 块.count; i++) 出.push({ x: 数组[i * 16 + 12], z: 数组[i * 16 + 14] });
  return 出;
}

test('场景可见性_街道设施分块半径不再是公里级', () => {
  const { scene } = 建街景(400, 13000, 240, { x: 0, y: 0, z: 0 });
  const 块: THREE.InstancedMesh[] = [];
  scene.traverse((o) => { if ((o as THREE.InstancedMesh).isInstancedMesh) 块.push(o as THREE.InstancedMesh); });
  assert.ok(块.length > 1, '街道设施必须被切成多块');
  for (const chunk of 块) {
    const 半径 = chunk.boundingSphere?.radius ?? Infinity;
    assert.ok(半径 <= 800, `块包围半径 ${半径.toFixed(0)}m 超过 800m，距离剔除又会失效`);
  }
  assert.ok(块.length <= 900, `切块数 ${块.length} 失控`);
});

test('场景可见性_实例级距离裁剪只保留半径内实例', () => {
  const { scene } = 建街景(400, 4000, 240, { x: 0, y: 0, z: 0 });
  const 块: THREE.InstancedMesh[] = [];
  scene.traverse((o) => { if ((o as THREE.InstancedMesh).isInstancedMesh) 块.push(o as THREE.InstancedMesh); });
  const 容量 = 块.reduce((和, c) => 和 + c.instanceMatrix.count, 0);
  assert.equal(容量, 400, '容量保持不变（只截断 count，不重建缓冲）');
  const 保留 = 块.reduce((和, c) => 和 + c.count, 0);
  assert.ok(保留 > 0 && 保留 < 40, `240m 内只该留少量实例，实得 ${保留}/400`);
  for (const chunk of 块) {
    for (const 位 of 保留位置(chunk)) {
      assert.ok(Math.hypot(位.x, 位.z) <= 240 + 1e-6, `实例 (${位.x},${位.z}) 超出 240m 却没被裁掉`);
    }
  }
});

test('场景可见性_相机移动后实例裁剪跟着重排且远块整体不画', () => {
  const { scene } = 建街景(400, 4000, 240, { x: 0, y: 0, z: 0 });
  const 块: THREE.InstancedMesh[] = [];
  scene.traverse((o) => { if ((o as THREE.InstancedMesh).isInstancedMesh) 块.push(o as THREE.InstancedMesh); });
  const 近处 = 块.filter((c) => 保留位置(c).some((位) => Math.hypot(位.x, 位.z) <= 240));
  assert.ok(近处.length > 0);

  更新场景剔除({ x: 1000, y: 0, z: 1000 });
  let 保留 = 0;
  块.forEach((chunk) => {
    if (!chunk.visible) return;
    保留 += chunk.count;
    for (const 位 of 保留位置(chunk)) {
      assert.ok(Math.hypot(位.x - 1000, 位.z - 1000) <= 240 * 1.1 + 1e-6, `重排后可见块里仍留着 (${位.x},${位.z})`);
    }
  });
  assert.ok(保留 > 0 && 保留 < 40, `换机位后仍只该留半径内实例，实得 ${保留}`);
  assert.equal(块.filter((c) => c.visible).length > 0, true, '新机位附近必须有可见块');
  for (const chunk of 块) {
    if (!chunk.visible) continue;
    assert.ok(chunk.count > 0, '可见块不得是空块（空块会白占一次 drawCall）');
  }
});

test('场景可见性_免切块合批块恢复距离剔除', () => {
  const scene = new THREE.Scene();
  const 根 = new THREE.Group();
  scene.add(根);
  const 批 = new THREE.InstancedMesh(new THREE.BoxGeometry(4, 8, 4), new THREE.MeshStandardNodeMaterial(), 64);
  const 矩阵 = new THREE.Matrix4();
  for (let i = 0; i < 64; i++) 批.setMatrixAt(i, 矩阵.makeTranslation((i % 8) * 30, 4, Math.floor(i / 8) * 30));
  批.count = 64;
  批.instanceMatrix.needsUpdate = true;
  批.computeBoundingSphere();
  批.userData.免切块 = true;
  批.userData.cullDistance = 1400;
  根.add(批);
  布置场景剔除(scene, [根], null, { x: 0, y: 0, z: 0 });
  更新场景剔除({ x: 0, y: 0, z: 0 });
  assert.equal(批.visible, true, '近处必须保留');
  更新场景剔除({ x: 20000, y: 0, z: 0 });
  assert.equal(批.visible, false, '免切块但挂了 cullDistance 的合批块必须能被距离淘汰');
});

test('场景可见性_实测三角形超预算时从最差端裁块', () => {
  const scene = new THREE.Scene();
  const 根 = new THREE.Group();
  scene.add(根);
  const 材质 = new THREE.MeshBasicNodeMaterial();
  const 几何 = new THREE.PlaneGeometry(400, 400, 300, 300);
  for (let i = 0; i < 4; i += 1) {
    const 网格 = new THREE.Mesh(几何, 材质);
    网格.position.set((i % 2) * 200, 0, Math.floor(i / 2) * 200);
    网格.userData.cullDistance = 3000;
    根.add(网格);
  }
  try {
    设置剔除预算({ 档位: 'low' });
    布置场景剔除(scene, [根], null, { x: 0, y: 0, z: 0 });
    更新场景剔除({ x: 0, y: 0, z: 0 });
    const 基线 = 剔除统计();
    assert.equal(基线.实测三角形, 0, '没有实测读数时不得记实测值');
    const 单块 = Math.floor((几何.index as THREE.BufferAttribute).count / 3);
    assert.equal(基线.按预算, 0, `4 块合计 ${单块 * 4} 在 low 预算内，不该裁块`);
    const 实测 = 取帧预算('low').可见三角形上限 + 单块 * 3;
    更新场景剔除({ x: 0, y: 0, z: 0 }, 实测);
    assert.equal(剔除统计().按预算, 0, '单帧超预算不得立刻裁');
    更新场景剔除({ x: 0, y: 0, z: 0 }, 实测);
    更新场景剔除({ x: 0, y: 0, z: 0 }, 实测);
    const 统计 = 剔除统计();
    assert.equal(统计.实测三角形, 实测);
    assert.ok(统计.按预算 > 0, `实测 ${实测} 超过 low 预算 ${取帧预算('low').可见三角形上限}，必须有块被裁掉`);
    assert.ok(统计.按预算 < 4, '只裁最差端若干块，保留预算内更优块');
    assert.ok(统计.可见三角形 <= 取帧预算('low').可见三角形上限 + 1, '裁剪后可见三角形必须回落到预算内');
  } finally {
    设置剔除预算({ 档位: 'medium' });
  }
});

test('场景可见性_免切块合批块做块内实例裁剪且不再切块', () => {
  const scene = new THREE.Scene();
  const 根 = new THREE.Group();
  scene.add(根);
  const 边长 = 60;
  const 间距 = 100;
  const 批 = new THREE.InstancedMesh(new THREE.BoxGeometry(20, 30, 20), new THREE.MeshStandardNodeMaterial(), 边长 * 边长);
  const 矩阵 = new THREE.Matrix4();
  const 位置表: { x: number; z: number }[] = [];
  let i = 0;
  for (let 行 = 0; 行 < 边长; 行 += 1) {
    for (let 列 = 0; 列 < 边长; 列 += 1) {
      const x = 列 * 间距 - 3000;
      const z = 行 * 间距 - 3000;
      批.setMatrixAt(i++, 矩阵.makeTranslation(x, 15, z));
      位置表.push({ x, z });
    }
  }
  批.count = 边长 * 边长;
  批.instanceMatrix.needsUpdate = true;
  批.computeBoundingSphere();
  批.userData.免切块 = true;
  批.userData.实例裁剪 = true;
  批.userData.cullDistance = 1400;
  根.add(批);
  设置剔除档({ 档位: 'medium', 视距米: 5000, 投影远平面米: 220, 投影放大系数: 1.2 });
  布置场景剔除(scene, [根], null, { x: 0, y: 0, z: 0 });
  const 实例网格: THREE.InstancedMesh[] = [];
  scene.traverse((o) => { if ((o as THREE.InstancedMesh).isInstancedMesh) 实例网格.push(o as THREE.InstancedMesh); });
  assert.equal(实例网格.length, 1, '合批块必须保持单次绘制，不得再切块');
  assert.equal(实例网格[0], 批);
  const 期望 = 位置表.filter((p) => Math.hypot(p.x, p.z) < 1400).length;
  assert.ok(期望 > 100 && 期望 < 位置表.length, `夹具期望值 ${期望} 不合理`);
  assert.ok(Math.abs(批.count - 期望) <= 1, `1.4km 内应留 ${期望} 栋，实得 ${批.count}`);
  for (const 位 of 保留位置(批)) assert.ok(Math.hypot(位.x, 位.z) < 1400, `块内裁剪切漏了 (${位.x},${位.z})`);
});

test('场景可见性_实例极多的低模街道设施按块切分而非单块重排', () => {
  const scene = new THREE.Scene();
  const 根 = new THREE.Group();
  scene.add(根);
  const 数量 = 5000;
  const 批 = new THREE.InstancedMesh(new THREE.BoxGeometry(1.7, 0.22, 2.6), new THREE.MeshStandardNodeMaterial(), 数量);
  const 矩阵 = new THREE.Matrix4();
  const 列 = 80;
  const 步距 = 13000 / 列;
  for (let i = 0; i < 数量; i += 1) {
    批.setMatrixAt(i, 矩阵.makeTranslation((i % 列) * 步距 - 6500, 0.19, Math.floor(i / 列) * 步距 - 3100));
  }
  批.count = 数量;
  批.instanceMatrix.needsUpdate = true;
  批.computeBoundingSphere();
  批.userData.cullDistance = 130;
  批.userData.实例裁剪 = true;
  根.add(批);
  布置场景剔除(scene, [根], null, { x: 0, y: 0, z: 0 });
  const 块: THREE.InstancedMesh[] = [];
  scene.traverse((o) => { if ((o as THREE.InstancedMesh).isInstancedMesh) 块.push(o as THREE.InstancedMesh); });
  assert.ok(块.length > 1, `5000 个实例的低模不得整块重排（块数 ${块.length}）`);
  const 最大块 = Math.max(...块.map((c) => c.count));
  assert.ok(最大块 < 400, `单块保留实例 ${最大块} 太多，重排会超过剔除基金`);
  const 保留 = 块.reduce((和, c) => 和 + c.count, 0);
  assert.ok(保留 > 0, '130m 内必须有实例留下');
  for (const chunk of 块) for (const 位 of 保留位置(chunk)) assert.ok(Math.hypot(位.x, 位.z) < 130, `130m 外实例 (${位.x},${位.z}) 没被裁掉`);
});
