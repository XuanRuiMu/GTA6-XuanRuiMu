import * as THREE from 'three/webgpu';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { 计算合批 } from '../../../shared/domain/性能预算.js';

function 材质键(material) {
  return String(material?.name || material?.uuid || '匿名材质');
}

function 图集键(material) {
  const 贴图 = material?.map;
  return 贴图 ? String(贴图.name || 贴图.uuid || '贴图') : '';
}

function 几何三角数(geometry) {
  if (!geometry) return 0;
  const 计数 = geometry.index ? geometry.index.count : geometry.attributes?.position?.count ?? 0;
  return Math.max(0, Math.floor(计数 / 3));
}

let 最近合批 = { 原绘制: 0, 合批后绘制: 0, 合并组数: 0, 合批率: 0, 分组: [] };

function 取合批统计() {
  return 最近合批;
}


function 创建部件收集器({ keepUV = false } = {}) {
  const buckets = new Map();
  const unitBox = new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0);
  const m = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const e = new THREE.Euler();
  const p = new THREE.Vector3();
  const s = new THREE.Vector3();
  const add = (material, geometry, matrix = null, castShadow = false, receiveShadow = false) => {
    const g = geometry.index ? geometry.toNonIndexed() : geometry.clone();
    for (const key of Object.keys(g.attributes)) {
      if (key !== 'position' && key !== 'normal' && !(keepUV && key === 'uv')) g.deleteAttribute(key);
    }
    if (!g.attributes.normal) g.computeVertexNormals();
    if (matrix) g.applyMatrix4(matrix);
    let b = buckets.get(material);
    if (!b) buckets.set(material, (b = { geometries: [], castShadow: false, receiveShadow: false }));
    b.geometries.push(g);
    b.castShadow ||= castShadow;
    b.receiveShadow ||= receiveShadow;
  };
  const matrixOf = (x, y, z, sx, sy, sz, rx = 0, ry = 0, rz = 0) =>
    m.compose(p.set(x, y, z), q.setFromEuler(e.set(rx, ry, rz)), s.set(sx, sy, sz)).clone();
  return {
    add,
    matrixOf,
    box(material, x, y, z, w, h, d, ry = 0) {
      add(material, unitBox, matrixOf(x, y, z, w, h, d, 0, ry, 0));
    },
    build(parent, { castShadow = false, receiveShadow = false } = {}) {
      for (const [material, b] of buckets) {
        const merged = b.geometries.length === 1 ? b.geometries[0] : mergeGeometries(b.geometries, false);
        if (!merged) continue;
        const mesh = new THREE.Mesh(merged, material);
        mesh.castShadow = castShadow || b.castShadow;
        mesh.receiveShadow = receiveShadow || b.receiveShadow;
        parent.add(mesh);
      }
    }
  };
}

function 批处理静态组网格(rootGroup, excludeMaterials = null) {
  rootGroup.updateMatrixWorld(true);
  const invRoot = new THREE.Matrix4().copy(rootGroup.matrixWorld).invert();
  const buckets = new Map();
  rootGroup.traverse((obj) => {
    if (!obj.isMesh || obj.isInstancedMesh || !obj.geometry || !obj.material) return;
    if (excludeMaterials && excludeMaterials.has(obj.material)) return;
    const attrs = obj.geometry.attributes;
    if (!attrs.position || !attrs.normal || !attrs.uv) return;
    if (!buckets.has(obj.material)) buckets.set(obj.material, []);
    buckets.get(obj.material).push(obj);
  });
  const parts = 创建部件收集器({ keepUV: true });
  const 组输入 = [];
  for (const [material, meshes] of buckets) {
    组输入.push({
      材质键: 材质键(material),
      图集键: 图集键(material),
      网格数: meshes.length,
      三角形: meshes.reduce((和, mesh) => 和 + 几何三角数(mesh.geometry), 0)
    });
    if (meshes.length < 2) continue;
    for (const mesh of meshes) {
      parts.add(material, mesh.geometry, new THREE.Matrix4().multiplyMatrices(invRoot, mesh.matrixWorld), mesh.castShadow, mesh.receiveShadow);
      if (mesh.parent) mesh.parent.remove(mesh);
    }
  }
  最近合批 = 计算合批(组输入);
  parts.build(rootGroup);
  return 最近合批;
}

function 由数组构建几何体(pos, nor, uv) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  return g;
}

export { 创建部件收集器, 批处理静态组网格, 由数组构建几何体, 取合批统计 };
