import * as THREE from 'three/webgpu';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const 默认格边长 = 1500;
const _矩阵 = new THREE.Matrix4();
const _世界 = new THREE.Matrix4();
const _位置 = new THREE.Vector3();

let 最近统计 = { 组: [] };

function 取合批统计() {
  return 最近统计;
}

function 材质键(材质) {
  return Array.isArray(材质) ? '多材质' : String(材质?.uuid ?? '无材质');
}

function 顶点签名(几何) {
  const 键 = [几何.attributes.position?.count ?? 0, 几何.index ? 几何.index.count : -1];
  for (const 名 of Object.keys(几何.attributes).sort()) {
    const 属性 = 几何.attributes[名];
    键.push(`${名}:${属性.itemSize}:${属性.isInstancedBufferAttribute ? 'i' : 'v'}:${属性.normalized ? 1 : 0}`);
  }
  return 键.join(',');
}

function 顶点属性签名(几何) {
  return Object.keys(几何.attributes)
    .filter((名) => !几何.attributes[名].isInstancedBufferAttribute)
    .sort()
    .map((名) => `${名}:${几何.attributes[名].uuid}`)
    .join(',');
}

function 状态键(对象) {
  return `${对象.castShadow ? 1 : 0}${对象.receiveShadow ? 1 : 0}${对象.renderOrder}${对象.layers.mask}`;
}

function 可合并单体(对象) {
  if (!对象.isMesh || 对象.isInstancedMesh || 对象.isSkinnedMesh) return false;
  const 材质 = 对象.material;
  if (!材质 || Array.isArray(材质) || 材质.transparent) return false;
  const 几何 = 对象.geometry;
  if (!几何 || !几何.attributes.position) return false;
  if (几何.morphAttributes && Object.keys(几何.morphAttributes).length) return false;
  if (对象.userData?.cullDistance) return false;
  if (对象.layers.mask !== 1) return false;
  return true;
}

function 可合并实例(对象, 排除材质) {
  if (!对象.isInstancedMesh) return false;
  if (对象.count <= 0 || 对象.count !== 对象.instanceMatrix.count) return false;
  const 材质 = 对象.material;
  if (!材质 || Array.isArray(材质) || 材质.transparent) return false;
  if (排除材质 && 排除材质.has(材质)) return false;
  if (对象.layers.mask !== 1) return false;
  if (!对象.geometry || !对象.geometry.attributes.position) return false;
  if (对象.userData?.cullDistance) return false;
  return true;
}

function 实例属性名(几何) {
  return Object.keys(几何.attributes).filter((名) => 几何.attributes[名].isInstancedBufferAttribute);
}

function 合并实例桶(桶, 格边长, 已移除, 剔除米 = 0) {
  const 源 = 桶.网格;
  if (源.length < 2) return [];
  const 基底签名 = 顶点属性签名(源[0].geometry);
  const 合法 = 源.filter((网格) => 顶点属性签名(网格.geometry) === 基底签名);
  if (合法.length < 2) return [];
  const 基 = 合法[0].geometry;
  const 实例属性 = 实例属性名(基);
  const 分格 = new Map();
  for (const 网格 of 合法) {
    网格.updateWorldMatrix(true, false);
    const 几何 = 网格.geometry;
    const 源矩阵 = 网格.instanceMatrix.array;
    const 颜色 = 网格.instanceColor ? 网格.instanceColor.array : null;
    for (let i = 0; i < 网格.count; i++) {
      _矩阵.fromArray(源矩阵, i * 16);
      _世界.multiplyMatrices(网格.matrixWorld, _矩阵);
      _位置.setFromMatrixPosition(_世界);
      const 键 = `${Math.floor(_位置.x / 格边长)},${Math.floor(_位置.z / 格边长)}`;
      let 项 = 分格.get(键);
      if (!项) 分格.set(键, (项 = { 矩阵: [], 属性: new Map(实例属性.map((名) => [名, []])), 颜色: [] }));
      for (let k = 0; k < 16; k++) 项.矩阵.push(_世界.elements[k]);
      for (const 名 of 实例属性) {
        const 属性 = 几何.attributes[名];
        const 跨 = 属性.itemSize;
        const 目标 = 项.属性.get(名);
        for (let k = 0; k < 跨; k++) 目标.push(属性.array[i * 跨 + k]);
      }
      if (颜色) 项.颜色.push(颜色[i * 3], 颜色[i * 3 + 1], 颜色[i * 3 + 2]);
    }
  }
  const 输出 = [];
  for (const [键, 项] of 分格) {
    const 数量 = 项.矩阵.length / 16;
    if (数量 === 0) continue;
    const 几何 = new THREE.BufferGeometry();
    for (const 名 of Object.keys(基.attributes)) {
      if (基.attributes[名].isInstancedBufferAttribute) continue;
      几何.setAttribute(名, 基.attributes[名]);
    }
    if (基.index) 几何.setIndex(基.index);
    for (const 名 of 实例属性) {
      const 模板 = 基.attributes[名];
      const 数据 = 模板.array.constructor.from(项.属性.get(名));
      几何.setAttribute(名, new THREE.InstancedBufferAttribute(数据, 模板.itemSize, 模板.normalized, 模板.meshPerAttribute));
    }
    for (const 组 of 基.groups) 几何.addGroup(组.start, 组.count, 组.materialIndex);
    几何.setDrawRange(基.drawRange.start, 基.drawRange.count);
    const 网格 = new THREE.InstancedMesh(几何, 源[0].material, 数量);
    网格.instanceMatrix.array.set(项.矩阵);
    if (项.颜色.length === 数量 * 3) 网格.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(项.颜色), 3);
    网格.castShadow = 源[0].castShadow;
    网格.receiveShadow = 源[0].receiveShadow;
    网格.renderOrder = 源[0].renderOrder;
    网格.layers.mask = 源[0].layers.mask;
    网格.name = `${桶.名称}:${键}`;
    网格.userData = { ...源[0].userData, 合批来源数: 合法.length, 免切块: true };
    if (剔除米 > 0) {
      网格.userData.cullDistance = 剔除米;
      网格.userData.实例裁剪 = true;
    }
    网格.computeBoundingSphere();
    输出.push(网格);
  }
  if (输出.length >= 合法.length) {
    for (const 网格 of 输出) 网格.geometry.dispose();
    return [];
  }
  for (const 网格 of 合法) 已移除.add(网格);
  return 输出;
}

function 合并单体桶(桶, 已移除, 剔除米 = 0) {
  const 源 = 桶.网格;
  if (源.length < 2) return [];
  const 几何们 = [];
  for (const 网格 of 源) {
    网格.updateWorldMatrix(true, false);
    const 几何 = 网格.geometry.clone();
    for (const 名 of Object.keys(几何.attributes)) if (几何.attributes[名].isInstancedBufferAttribute) 几何.deleteAttribute(名);
    几何.morphAttributes = {};
    几何.clearGroups();
    几何.applyMatrix4(网格.matrixWorld);
    几何们.push(几何);
  }
  const 合并 = mergeGeometries(几何们, false);
  for (const 几何 of 几何们) 几何.dispose();
  if (!合并) return [];
  for (const 网格 of 源) 已移除.add(网格);
  合并.computeBoundingSphere();
  合并.computeBoundingBox();
  const 网格 = new THREE.Mesh(合并, 源[0].material);
  网格.castShadow = 源[0].castShadow;
  网格.receiveShadow = 源[0].receiveShadow;
  网格.renderOrder = 源[0].renderOrder;
  网格.layers.mask = 源[0].layers.mask;
  网格.name = `${桶.名称}:合并${源.length}`;
  网格.userData = { ...源[0].userData, 合批来源数: 源.length, 免切块: true };
  if (剔除米 > 0) 网格.userData.cullDistance = 剔除米;
  return [网格];
}

function 合批根组({ 场景, 根, 格边长 = 默认格边长, 合并单体 = true, 合并实例 = true, 排除材质 = null, 排除网格 = null, 剔除米 = 0 }) {
  const 节点 = typeof 根 === 'string' ? 场景.getObjectByName(根) : 根;
  if (!节点) return { 根: String(根), 存在: false };
  场景.updateMatrixWorld(true);
  const 实例桶 = new Map();
  const 单体桶 = new Map();
  let 原网格 = 0;
  节点.traverse((对象) => {
    if (对象 === 节点) return;
    原网格++;
    if (排除网格 && 排除网格(对象)) return;
    if (合并实例 && 可合并实例(对象, 排除材质)) {
      const 键 = `${材质键(对象.material)}|${顶点属性签名(对象.geometry)}`;
      let 桶 = 实例桶.get(键);
      if (!桶) 实例桶.set(键, (桶 = { 名称: 节点.name, 网格: [] }));
      桶.网格.push(对象);
      return;
    }
    if (合并单体 && 可合并单体(对象)) {
      const 键 = `${材质键(对象.material)}|${顶点签名(对象.geometry)}|${状态键(对象)}`;
      let 桶 = 单体桶.get(键);
      if (!桶) 单体桶.set(键, (桶 = { 名称: 节点.name, 网格: [] }));
      桶.网格.push(对象);
    }
  });
  const 已移除 = new Set();
  const 新网格 = [];
  let 实例组 = 0;
  let 单体组 = 0;
  for (const 桶 of 实例桶.values()) {
    const 结果 = 合并实例桶(桶, 格边长, 已移除, 剔除米);
    if (结果.length) { 实例组++; 新网格.push(...结果); }
  }
  for (const 桶 of 单体桶.values()) {
    const 结果 = 合并单体桶(桶, 已移除, 剔除米);
    if (结果.length) { 单体组++; 新网格.push(...结果); }
  }
  for (const 网格 of 已移除) {
    if (网格.parent) 网格.parent.remove(网格);
    if (!网格.userData.shadowStandIn) 网格.geometry?.dispose?.();
  }
  const 逆根 = new THREE.Matrix4().copy(节点.matrixWorld).invert();
  for (const 网格 of 新网格) {
    逆根.decompose(网格.position, 网格.quaternion, 网格.scale);
    网格.updateMatrix();
    网格.matrixWorldNeedsUpdate = true;
    节点.add(网格);
    网格.updateMatrixWorld(true);
  }
  return { 根: 节点.name, 存在: true, 原网格, 实例组, 单体组, 新网格: 新网格.length, 已移除: 已移除.size };
}

function 合批场景({ 场景, 根组表, 排除材质 = null, 排除网格 = null }) {
  const 组 = [];
  for (const 表 of 根组表) 组.push(合批根组({ 场景, 排除材质, 排除网格, ...表 }));
  最近统计 = { 组 };
  return 最近统计;
}

export { 合批根组, 合批场景, 取合批统计 };
