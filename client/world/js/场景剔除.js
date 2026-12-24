import * as THREE from 'three/webgpu';
import { 投影剔除半径, 切片区间, 剔除判定, 预算剔除距离, 扫掠切片上限 } from '../../../shared/domain/距离剔除.js';
import { 取帧预算, 屏幕占比下限表, 划分剔除, 剔除分级倍率 } from '../../../shared/domain/性能预算.js';
import { 取画质预设, 画质档序 } from '../../../shared/domain/画质档.js';
import { 跟随分块可见, 取远景剔除阈平方, 分块可见可信, 取覆盖分块键 } from '../../../shared/domain/远景剔除.js';
import { 帧预算 } from './分帧调度.js';

const 阴影代理层 = 3;
const SHADOW_CASTER_SCALE = 1.25;
const SHADOW_DETAIL_RADIUS = 140;
const SHADOW_DETAIL_SIZE = 8;
const CULL_PER_METRE = 1100;
const CULL_MIN = 300; 
const CULL_MAX = 2000; 
const PROXY_CELL = 800;
const 分块三角形下限 = 250000;
const 单网格最大分块数 = 512;
const 最小格边长 = 400;
const 最大格边长 = 900;
const 实例滞回倍率 = 1.1;
const 实例重排位移比 = 0.12;
const 实例重排帧上限 = 512;

const _m = new THREE.Matrix4();
const _wm = new THREE.Matrix4();
const _size = new THREE.Vector3();
const _a = new THREE.Vector3();
const _b = new THREE.Vector3();
const _c = new THREE.Vector3();

const triangleCount = (geo) => (geo.index ? geo.index.count : geo.attributes.position.count) / 3;

const _球 = new THREE.Sphere();

function 取包围球(object) {
  const geometry = object.geometry;
  if (!geometry) return null;
  let 球;
  if (object.isInstancedMesh) {
    if (!object.boundingSphere || object.boundingSphere.radius < 0) object.computeBoundingSphere();
    球 = object.boundingSphere;
  } else {
    if (!geometry.boundingSphere) geometry.computeBoundingSphere();
    球 = geometry.boundingSphere;
  }
  if (!球 || !Number.isFinite(球.radius) || 球.radius < 0) return null;
  return _球.copy(球).applyMatrix4(object.matrixWorld);
}

function instanceSize(mesh) {
  const geo = mesh.geometry;
  if (!geo.boundingBox) geo.computeBoundingBox();
  geo.boundingBox.getSize(_size);
  const e = mesh.instanceMatrix.array;
  const n = mesh.count;
  const step = Math.max(1, Math.floor(n / 1024));
  const sizes = [];
  for (let i = 0; i < n; i += step) {
    const o = i * 16;
    const d = [
      Math.hypot(e[o], e[o + 1], e[o + 2]) * _size.x,
      Math.hypot(e[o + 4], e[o + 5], e[o + 6]) * _size.y,
      Math.hypot(e[o + 8], e[o + 9], e[o + 10]) * _size.z
    ].sort((p, q) => p - q);
    sizes.push(Math.sqrt(d[1] * d[2]));
  }
  sizes.sort((p, q) => p - q);
  return sizes[Math.floor(sizes.length * 0.9)] || 0;
}

function isStaticMesh(o) {
  return o.isMesh && !o.isSkinnedMesh && o.visible && o.frustumCulled !== false && !o.morphTargetInfluences;
}

function copyObjectState(dst, src) {
  dst.name = src.name;
  dst.castShadow = src.castShadow;
  dst.receiveShadow = src.receiveShadow;
  dst.renderOrder = src.renderOrder;
  dst.layers.mask = src.layers.mask;
  dst.visible = src.visible;
  dst.userData = { ...src.userData };
  dst.position.copy(src.position);
  dst.quaternion.copy(src.quaternion);
  dst.scale.copy(src.scale);
  dst.matrixAutoUpdate = src.matrixAutoUpdate;
  dst.matrix.copy(src.matrix);
  if (Object.prototype.hasOwnProperty.call(src, 'onBeforeRender')) dst.onBeforeRender = src.onBeforeRender;
  if (Object.prototype.hasOwnProperty.call(src, 'onAfterRender')) dst.onAfterRender = src.onAfterRender;
}

function 取分块键表(mesh) {
  const 表 = mesh.userData?.分块键表;
  if (Array.isArray(表) && 表.length) return 表;
  const 键 = mesh.userData?.分块键;
  return 键 ? [键] : [];
}

function 取网格分块键表(网格) {
  const 现成 = 取分块键表(网格);
  if (现成.length) return 现成;
  if (!网格.geometry) return [];
  if (!网格.geometry.boundingBox) 网格.geometry.computeBoundingBox();
  const 盒 = 网格.geometry.boundingBox;
  if (!盒) return [];
  const 世界盒 = 盒.clone().applyMatrix4(网格.matrixWorld);
  return 取覆盖分块键(世界盒.min.x, 世界盒.max.x, 世界盒.min.z, 世界盒.max.z);
}

const 楼体快照 = new Map();
const 网格快照 = new WeakMap();
const 空快照 = { 表: new Map(), 计数: new Map(), 网格项: new Map(), 源数: 0, 可见数: 0, 签名: 0, 失效: false };

function 记翻转(mesh) {
  const 快照 = 网格快照.get(mesh);
  if (!快照 || 快照.失效) return;
  const 项 = 快照.网格项.get(mesh);
  if (!项) return;
  const 可见 = mesh.visible === true;
  if (项.可见 === 可见) return;
  项.可见 = 可见;
  快照.可见数 += 可见 ? 1 : -1;
  快照.签名 += 1;
  for (let i = 0; i < 项.键表.length; i += 1) {
    const 键 = 项.键表[i];
    const 数 = (快照.计数.get(键) ?? 0) + (可见 ? 1 : -1);
    快照.计数.set(键, 数);
    快照.表.set(键, 数 > 0);
  }
}

function 取楼体分块可见表(根) {
  if (!根 || !根.userData) return 空快照;
  const 缓存 = 楼体快照.get(根);
  if (缓存) return 缓存;
  const 快照 = { 表: new Map(), 计数: new Map(), 网格项: new Map(), 源数: 0, 可见数: 0, 签名: 0, 失效: false };
  const 材质集 = 根.userData.楼体材质集 instanceof Set ? 根.userData.楼体材质集 : null;
  根.traverse((o) => {
    if (!o.isMesh) return;
    const 是楼体 = o.name === 'SurveyedBuildingChunk' || Boolean(材质集 && 材质集.has(o.material));
    if (!是楼体) return;
    const 键表 = 取网格分块键表(o);
    if (!键表.length) return;
    const 可见 = o.visible === true;
    快照.网格项.set(o, { 键表, 可见 });
    网格快照.set(o, 快照);
    快照.源数 += 1;
    if (可见) 快照.可见数 += 1;
    for (let i = 0; i < 键表.length; i += 1) {
      const 键 = 键表[i];
      const 数 = (快照.计数.get(键) ?? 0) + (可见 ? 1 : 0);
      快照.计数.set(键, 数);
      快照.表.set(键, 数 > 0);
    }
  });
  楼体快照.set(根, 快照);
  return 快照;
}

function 取实例跨度(mesh) {
  const n = mesh.count;
  const src = mesh.instanceMatrix.array;
  let minX = Infinity, maxX = -Infinity, minZ = Infinity, maxZ = -Infinity;
  for (let i = 0; i < n; i++) {
    const x = src[i * 16 + 12], z = src[i * 16 + 14];
    if (x < minX) minX = x;
    if (x > maxX) maxX = x;
    if (z < minZ) minZ = z;
    if (z > maxZ) maxZ = z;
  }
  return Math.max(maxX - minX, maxZ - minZ, 0);
}

function 取格边长(mesh, cell) {
  const 跨度 = 取实例跨度(mesh);
  const 自适应 = 跨度 / Math.max(1, Math.sqrt(单网格最大分块数));
  return Math.min(最大格边长, Math.max(最小格边长, cell, 自适应));
}

function chunkInstancedMesh(mesh, cell) {
  const n = mesh.count;
  const src = mesh.instanceMatrix.array;
  const 格边长 = 取格边长(mesh, cell);
  const cells = new Map();
  for (let i = 0; i < n; i++) {
    const key = Math.floor(src[i * 16 + 12] / 格边长) + ',' + Math.floor(src[i * 16 + 14] / 格边长);
    let ids = cells.get(key);
    if (!ids) cells.set(key, (ids = []));
    ids.push(i);
  }
  const geo0 = mesh.geometry;
  if (!geo0.boundingSphere) geo0.computeBoundingSphere();
  if (!geo0.boundingBox) geo0.computeBoundingBox();
  const attrs = Object.entries(geo0.attributes);
  const chunks = [];
  for (const ids of cells.values()) {
    const geo = new THREE.BufferGeometry();
    geo.setIndex(geo0.index);
    for (const [name, a] of attrs) {
      if (!a.isInstancedBufferAttribute) {
        geo.setAttribute(name, a);
        continue;
      }
      const s = a.itemSize;
      const arr = new a.array.constructor(ids.length * s);
      ids.forEach((id, j) => arr.set(a.array.subarray(id * s, id * s + s), j * s));
      geo.setAttribute(name, new THREE.InstancedBufferAttribute(arr, s, a.normalized, a.meshPerAttribute));
    }
    for (const g of geo0.groups) geo.addGroup(g.start, g.count, g.materialIndex);
    geo.setDrawRange(geo0.drawRange.start, geo0.drawRange.count);
    geo.boundingSphere = geo0.boundingSphere;
    geo.boundingBox = geo0.boundingBox;

    const chunk = new THREE.InstancedMesh(geo, mesh.material, ids.length);
    ids.forEach((id, j) => chunk.instanceMatrix.array.set(src.subarray(id * 16, id * 16 + 16), j * 16));
    if (mesh.instanceColor) {
      const c = mesh.instanceColor.array;
      const arr = new Float32Array(ids.length * 3);
      ids.forEach((id, j) => arr.set(c.subarray(id * 3, id * 3 + 3), j * 3));
      chunk.instanceColor = new THREE.InstancedBufferAttribute(arr, 3);
    }
    copyObjectState(chunk, mesh);
    chunk.computeBoundingSphere();
    chunks.push(chunk);
  }
  return chunks;
}

const 档位实例倍率 = Object.freeze({ low: 0.85, medium: 1, high: 1.25 });

function 取实例剔除米(chunk) {
  const 基础 = Number(chunk?.userData?.cullDistance);
  if (!(基础 > 0)) return 0;
  const 倍 = 档位实例倍率[state.档位] ?? 1;
  const 视距 = Number.isFinite(state.视距米) ? state.视距米 : Infinity;
  return Math.min(基础 * 倍, 视距);
}

function 建实例裁剪(chunk) {
  const 容量 = Math.min(chunk.count, chunk.instanceMatrix.count);
  const 属性表 = [];
  for (const 属性 of Object.values(chunk.geometry.attributes)) {
    if (!属性.isInstancedBufferAttribute) continue;
    属性表.push({ 数据: 属性, 源: 属性.array.slice() });
  }
  return {
    chunk,
    容量,
    单实例三角形: Math.max(0, Math.round(triangleCount(chunk.geometry))),
    源: chunk.instanceMatrix.array.slice(0, 容量 * 16),
    保留: new Uint8Array(容量),
    属性表,
    上次位置: null,
    上次剔除米: 0,
    在范围: true,
    陈旧: true,
    记录项: null
  };
}

function 重整实例(记录, 位置, 剔除米) {
  const chunk = 记录.chunk;
  const 源 = 记录.源;
  const 保留 = 记录.保留;
  const 目标 = chunk.instanceMatrix.array;
  const 内平方 = 剔除米 * 剔除米;
  const 外平方 = 内平方 * 实例滞回倍率 * 实例滞回倍率;
  const 属性表 = 记录.属性表;
  let 计 = 0;
  for (let i = 0; i < 记录.容量; i++) {
    const o = i * 16;
    const dx = 源[o + 12] - 位置.x;
    const dz = 源[o + 14] - 位置.z;
    const 距平方 = dx * dx + dz * dz;
    const 保 = 距平方 < 内平方 ? 1 : 距平方 > 外平方 ? 0 : 保留[i];
    保留[i] = 保;
    if (!保) continue;
    const 去 = 计 * 16;
    for (let k = 0; k < 16; k++) 目标[去 + k] = 源[o + k];
    for (let a = 0; a < 属性表.length; a++) {
      const 条 = 属性表[a];
      const 宽 = 条.数据.itemSize;
      const 源基 = i * 宽;
      const 去基 = 计 * 宽;
      for (let k = 0; k < 宽; k++) 条.数据.array[去基 + k] = 条.源[源基 + k];
      条.数据.needsUpdate = true;
    }
    计 += 1;
  }
  chunk.count = 计;
  记录.上次位置 = { x: 位置.x, z: 位置.z };
  记录.上次剔除米 = 剔除米;
  记录.陈旧 = false;
  const 矩阵 = chunk.instanceMatrix;
  矩阵.clearUpdateRanges?.();
  矩阵.addUpdateRange?.(0, Math.max(1, 计) * 16);
  矩阵.needsUpdate = true;
  const 显示 = 计 > 0;
  if (chunk.visible !== 显示) {
    chunk.visible = 显示;
    记翻转(chunk);
  }
  if (记录.记录项) {
    记录.记录项.三角形 = Math.max(0, 记录.单实例三角形 * 计);
    记录.记录项.实例数 = 计;
  }
  return 计;
}

function 标记实例陈旧(记录) {
  if (记录.在范围 && !记录.陈旧) 记录.陈旧 = true;
}

function proxyableMaterial(mat) {
  return !!mat && !Array.isArray(mat) && !mat.transparent && !(mat.alphaTest > 0) && !mat.alphaMap &&
    !mat.positionNode && !mat.castShadowPositionNode && !mat.castShadowNode && !mat.alphaTestNode &&
    !mat.maskNode && !mat.maskShadowNode && !mat.depthNode && !mat.displacementMap;
}

function replaceWithChunks(mesh, cell) {
  const parent = mesh.parent;
  if (!parent || !mesh.geometry) return [];
  const chunks = chunkInstancedMesh(mesh, cell);
  parent.remove(mesh);
  chunks.forEach((chunk, k) => {
    parent.add(chunk);
    if (k > 0) chunk.userData.sharesPipelineWith = chunks[0];
    chunk.updateMatrixWorld(true);
  });
  return chunks;
}

/**
 * @param {import('three/webgpu').Scene} scene
 * @param {Array<import('three/webgpu').Object3D>} roots
 * @param {{ 贴图边长?: number } | null} [shadow]
 * @param {{ x: number, y: number, z: number } | null} [相机位置]
 */
function 布置场景剔除(scene, roots, shadow = null, 相机位置 = null) {
  scene.updateMatrixWorld(true);
  const culled = [];
  const 实例块 = [];

  const chunkable = [];
  const pushCulled = (mesh, sphere, cullDist) => {
    const 三角 = triangleCount(mesh.geometry) * (mesh.isInstancedMesh ? Math.max(1, mesh.count) : 1);
    const 项 = {
      mesh,
      x: sphere.center.x,
      y: sphere.center.y,
      z: sphere.center.z,
      r: sphere.radius,
      d: cullDist,
      基础距离: cullDist,
      三角形: Math.max(1, Math.round(三角)),
      实例数: mesh.isInstancedMesh ? Math.max(0, Math.round(mesh.count)) : 1,
      屏幕占比: sphere.radius / Math.max(cullDist, 1),
      当前距平方: 0,
      实例记录: null,
      maxDistSq: 取远景剔除阈平方(cullDist, sphere.radius)
    };
    culled.push(项);
    return 项;
  };
  for (const root of roots) {
    root.traverse((o) => {
      if (o.isInstancedMesh && o.count === 0) { o.castShadow = false; return; }
      if (!isStaticMesh(o)) return;
      if (!o.isInstancedMesh) {
        if (o.userData.cullDistance > 0) {
          const sphere = 取包围球(o);
          if (sphere) pushCulled(o, sphere.clone(), o.userData.cullDistance);
        }
        return;
      }
      if (o.userData.免切块) {
        const 整块 = 建整块剔除(o);
        if (整块) return;
      }
      if (o.count < 64 || o.count !== o.instanceMatrix.count) return;
      if (!o.boundingSphere || o.boundingSphere.radius < 0) o.computeBoundingSphere();
      const 三角够 = Boolean(o.geometry) && o.count * triangleCount(o.geometry) >= 分块三角形下限;
      const 半径够 = Boolean(o.boundingSphere) && o.boundingSphere.radius >= 800;
      if (三角够 && 半径够) {
        chunkable.push(o);
        return;
      }
      if (o.userData.实例裁剪 === true && o.count >= 4000) {
        chunkable.push(o);
        return;
      }
      建整块剔除(o);
    });
  }
  function 建整块剔除(o) {
    if (!(o.userData.cullDistance > 0)) return false;
    const sphere = 取包围球(o);
    if (!sphere) return false;
    const 项 = pushCulled(o, sphere.clone(), o.userData.cullDistance);
    if (o.userData.实例裁剪 === true) {
      const 记录 = 建实例裁剪(o);
      记录.记录项 = 项;
      项.实例记录 = 记录;
      实例块.push(记录);
    }
    return true;
  }

  for (const mesh of chunkable) {
    const glow = mesh.material.isMeshBasicNodeMaterial || mesh.material.type === 'MeshBasicNodeMaterial' ? 3 : 1;
    const cullDist = mesh.userData.cullDistance ?? Math.max(CULL_MIN, instanceSize(mesh) * CULL_PER_METRE * glow);
    if (cullDist > CULL_MAX) continue;
    const 裁实例 = mesh.userData.实例裁剪 === true && cullDist > 0;
    const cell = 裁实例 ? 最小格边长 : Math.min(600, Math.max(250, cullDist * 0.5));
    for (const chunk of replaceWithChunks(mesh, cell)) {
      const sphere = chunk.boundingSphere.clone().applyMatrix4(chunk.matrixWorld);
      const 项 = pushCulled(chunk, sphere, cullDist);
      if (!裁实例) continue;
      const 记录 = 建实例裁剪(chunk);
      记录.记录项 = 项;
      项.实例记录 = 记录;
      实例块.push(记录);
    }
  }

  const cams = [];
  if (shadow && typeof shadow.getCamera === 'function') {
    const count = typeof shadow.getViewportCount === 'function' ? shadow.getViewportCount() : 2;
    for (let i = 0; i < count; i++) {
      const cam = shadow.getCamera(i);
      if (cam && cam.layers) cams.push(cam);
    }
  }
  if (cams.length) {
    const instancedBySig = new Map(); 
    const triCells = new Map(); 
    const proxyMaterials = new Map();
    const proxyMaterial = (side) => {
      let m = proxyMaterials.get(side);
      if (!m) {
        m = new THREE.MeshBasicNodeMaterial({ side: side.side, color: 0x000000 });
        m.shadowSide = side.shadowSide;
        m.name = 'ShadowProxy';
        proxyMaterials.set(side, m);
      }
      return m;
    };
    const sideKeys = new Map();
    const sideOf = (mat) => {
      const k = mat.side + ',' + mat.shadowSide;
      let s = sideKeys.get(k);
      if (!s) sideKeys.set(k, (s = { side: mat.side, shadowSide: mat.shadowSide }));
      return s;
    };
    const cellKey = (x, z) => Math.floor(x / PROXY_CELL) + ',' + Math.floor(z / PROXY_CELL);

    const sources = [];
    for (const root of roots) {
      root.traverse((o) => {
        if (!o.castShadow || !isStaticMesh(o) || !o.geometry || !proxyableMaterial(o.material)) return;
        if (o.isInstancedMesh && o.count !== o.instanceMatrix.count) return;
        if (o.userData.shadowStandIn) {
          sources.push(o);
          return;
        }
        const tris = triangleCount(o.geometry) * (o.isInstancedMesh ? o.count : 1);
        if (tris < 8000) return;
        let radius;
        if (o.isInstancedMesh) {
          if (!o.boundingSphere || o.boundingSphere.radius < 0) o.computeBoundingSphere();
          radius = o.boundingSphere?.radius;
          if (!Number.isFinite(radius) || radius < 0) return;
        } else {
          if (!o.geometry.boundingSphere) o.geometry.computeBoundingSphere();
          radius = o.geometry.boundingSphere.radius * o.matrixWorld.getMaxScaleOnAxis();
        }
        if (radius > 350) sources.push(o);
      });
    }

    for (const o of sources) {
      const side = sideOf(o.material);
      const geo = o.userData.shadowStandIn?.isBufferGeometry ? o.userData.shadowStandIn : o.geometry;
      if (o.isInstancedMesh) {
        const pos = geo.attributes.position;
        if (!geo.boundingBox) geo.computeBoundingBox();
        const bb = geo.boundingBox;
        const sig = [pos.count, geo.index ? geo.index.count : -1, bb.min.toArray().map((v) => v.toFixed(3)), bb.max.toArray().map((v) => v.toFixed(3)), side.side, side.shadowSide].join('|');
        let entry = instancedBySig.get(sig);
        if (!entry) {
          const g = new THREE.BufferGeometry();
          g.setIndex(geo.index);
          g.setAttribute('position', pos);
          entry = { geometry: g, material: proxyMaterial(side), cells: new Map() };
          instancedBySig.set(sig, entry);
        }
        const e = o.instanceMatrix.array;
        for (let i = 0; i < o.count; i++) {
          _wm.multiplyMatrices(o.matrixWorld, _m.fromArray(e, i * 16));
          const key = cellKey(_wm.elements[12], _wm.elements[14]);
          let list = entry.cells.get(key);
          if (!list) entry.cells.set(key, (list = []));
          list.push(..._wm.elements);
        }
      } else {
        let bySide = triCells.get(side);
        if (!bySide) triCells.set(side, (bySide = new Map()));
        const pos = geo.attributes.position;
        const idx = geo.index;
        const start = geo.drawRange.start;
        const end = Math.min(idx ? idx.count : pos.count, start + geo.drawRange.count);
        for (let t = start; t + 2 < end; t += 3) {
          const i0 = idx ? idx.getX(t) : t;
          const i1 = idx ? idx.getX(t + 1) : t + 1;
          const i2 = idx ? idx.getX(t + 2) : t + 2;
          _a.fromBufferAttribute(pos, i0).applyMatrix4(o.matrixWorld);
          _b.fromBufferAttribute(pos, i1).applyMatrix4(o.matrixWorld);
          _c.fromBufferAttribute(pos, i2).applyMatrix4(o.matrixWorld);
          const key = cellKey((_a.x + _b.x + _c.x) / 3, (_a.z + _b.z + _c.z) / 3);
          let list = bySide.get(key);
          if (!list) bySide.set(key, (list = []));
          list.push(_a.x, _a.y, _a.z, _b.x, _b.y, _b.z, _c.x, _c.y, _c.z);
        }
      }
      o.castShadow = false;
    }

    const firstProxy = new Map(); 
    const addProxy = (mesh) => {
      mesh.name = 'ShadowProxy';
      mesh.layers.set(阴影代理层);
      mesh.castShadow = true;
      mesh.receiveShadow = false;
      mesh.frustumCulled = true;
      mesh.matrixAutoUpdate = false;
      mesh.matrixWorldAutoUpdate = false;
      mesh.updateMatrixWorld(true);
      mesh.userData.shadowProxy = true;
      const kind = mesh.material.uuid + (mesh.isInstancedMesh ? ':i' : ':m');
      if (firstProxy.has(kind)) mesh.userData.sharesPipelineWith = firstProxy.get(kind);
      else firstProxy.set(kind, mesh);
      scene.add(mesh);
    };
    for (const entry of instancedBySig.values()) {
      for (const list of entry.cells.values()) {
        const n = list.length / 16;
        const mesh = new THREE.InstancedMesh(entry.geometry, entry.material, n);
        mesh.instanceMatrix.array.set(list);
        mesh.computeBoundingSphere();
        addProxy(mesh);
      }
    }
    for (const [side, bySide] of triCells) {
      for (const list of bySide.values()) {
        const g = new THREE.BufferGeometry();
        g.setAttribute('position', new THREE.Float32BufferAttribute(list, 3));
        g.computeBoundingSphere();
        addProxy(new THREE.Mesh(g, proxyMaterial(side)));
      }
    }
    for (const cam of cams) cam.layers.enable(阴影代理层);
  }

  const 投影半径 = 投影剔除半径(shadow && shadow.camera ? shadow.camera.far : 220, SHADOW_CASTER_SCALE);
  const 投影列表 = [];
  scene.traverse((o) => {
    if (!o.isMesh || !o.castShadow) return;
    const 球 = 取包围球(o);
    if (!球) return;
    const 判距 = 球.radius < SHADOW_DETAIL_SIZE ? Math.min(投影半径, SHADOW_DETAIL_RADIUS) + 球.radius : 投影半径 + 球.radius;
    投影列表.push({ mesh: o, 实例球: Boolean(o.isInstancedMesh && o.boundingSphere), x: 球.center.x, z: 球.center.z, 半径: 球.radius, 半径平方: 判距 * 判距, 在范围内: true });
  });

  state.投影列表 = 投影列表;
  state.投影半径 = 投影半径;
  state.投影远平面米 = shadow && shadow.camera ? shadow.camera.far : 220;
  state.切片起点 = 0;
  state.分块可见.clear();
  for (const 快照 of 楼体快照.values()) 快照.失效 = true;
  楼体快照.clear();
  const 分块索引 = [];
  const 跟随索引 = [];
  culled.forEach((c, i) => {
    if (取分块键表(c.mesh).length) 分块索引.push(i);
    if (c.mesh.userData?.跟随分块键) 跟随索引.push(i);
  });
  state.culled = culled;
  state.分块索引 = 分块索引;
  state.跟随索引 = 跟随索引;
  state.实例块 = 实例块;
  if (相机位置) {
    for (const 记录 of 实例块) {
      const 剔除米 = 取实例剔除米(记录.chunk);
      记录.在范围 = true;
      if (剔除米 > 0) 重整实例(记录, 相机位置, 剔除米);
    }
  }
  重算剔除预算();
}

const 默认档位 = 'medium';

const state = {
  culled: [],
  分块索引: [],
  跟随索引: [],
  实例块: [],
  投影列表: [],
  投影半径: 275,
  投影远平面米: 220,
  视距米: Infinity,
  切片起点: 0,
  档位: 默认档位,
  分块可见: new Map(),
  剔除距离: 预算剔除距离(默认档位, 取画质预设(默认档位).视距米),
  屏幕下限平方: 屏幕占比下限表[默认档位] * 屏幕占比下限表[默认档位],
  三角形预算: 取帧预算(默认档位).可见三角形上限,
  预算顺序: [],
  裁剪顺序: [],
  超预算帧数: 0,
  帧序号: 0,
  取实测: null,
  统计: {
    档位: 默认档位,
    候选: 0,
    可见: 0,
    按距离: 0,
    按屏幕占比: 0,
    按预算: 0,
    可见三角形: 0,
    三角形预算: 取帧预算(默认档位).可见三角形上限,
    扫掠帧数: 0,
    扫掠切片: 0,
    实测三角形: 0,
    实例块: 0,
    实例块总数: 0,
    实例保留: 0,
    实例容量: 0,
    实例三角形: 0
  }
};

function 重算剔除预算() {
  const 档位 = state.档位;
  const 视距 = Number.isFinite(state.视距米) ? state.视距米 : 取画质预设(档位).视距米;
  state.剔除距离 = 预算剔除距离(档位, 视距);
  state.屏幕下限平方 = 屏幕占比下限表[档位] * 屏幕占比下限表[档位];
  state.三角形预算 = 取帧预算(档位).可见三角形上限;
  const 候选 = state.culled.map((c) => ({ 距离: c.基础距离, 屏幕占比: c.屏幕占比, 三角形: c.三角形 }));
  state.预算顺序 = 划分剔除(候选, 档位, 视距).保留;
  state.裁剪顺序 = 候选
    .map((项, i) => ({ i, 分: 项.屏幕占比 / Math.max(项.距离, 1) }))
    .sort((甲, 乙) => 乙.分 - 甲.分 || 甲.i - 乙.i)
    .map((项) => 项.i);
  state.统计.档位 = 档位;
  state.统计.三角形预算 = state.三角形预算;
}

function 设置实测三角形源(取) {
  state.取实测 = typeof 取 === 'function' ? 取 : null;
}

function 设置剔除预算(档 = {}) {
  const 目标 = typeof 档 === 'object' && 档 !== null ? 档.档位 : 档;
  state.档位 = 取帧预算(目标).档位;
  const 视距 = Number(typeof 档 === 'object' && 档 !== null ? 档.视距米 : NaN);
  if (Number.isFinite(视距) && 视距 > 0) state.视距米 = 视距;
  重算剔除预算();
  return state.统计;
}

const 统计快照 = {
  档位: 默认档位,
  候选: 0,
  可见: 0,
  按距离: 0,
  按屏幕占比: 0,
  按预算: 0,
  可见三角形: 0,
  三角形预算: 0,
  实测三角形: 0,
  实例块: 0,
  实例块总数: 0,
  实例保留: 0,
  实例容量: 0,
  实例三角形: 0,
  扫掠帧数: 0,
  扫掠切片: 0,
  剔除距离: { 近景米: 0, 中景米: 0, 远景米: 0 },
  分级倍率: { ...剔除分级倍率 }
};

function 剔除统计() {
  const 统 = state.统计;
  统计快照.档位 = 统.档位;
  统计快照.候选 = 统.候选;
  统计快照.可见 = 统.可见;
  统计快照.按距离 = 统.按距离;
  统计快照.按屏幕占比 = 统.按屏幕占比;
  统计快照.按预算 = 统.按预算;
  统计快照.可见三角形 = 统.可见三角形;
  统计快照.三角形预算 = 统.三角形预算;
  统计快照.扫掠帧数 = 统.扫掠帧数;
  统计快照.扫掠切片 = 统.扫掠切片;
  统计快照.实测三角形 = 统.实测三角形;
  统计快照.实例块 = 统.实例块;
  统计快照.实例块总数 = 统.实例块总数;
  统计快照.实例保留 = 统.实例保留;
  统计快照.实例容量 = 统.实例容量;
  统计快照.实例三角形 = 统.实例三角形;
  const 距 = state.剔除距离;
  统计快照.剔除距离.近景米 = 距.近景米;
  统计快照.剔除距离.中景米 = 距.中景米;
  统计快照.剔除距离.远景米 = 距.远景米;
  return 统计快照;
}

function 更新实例裁剪(x, z, 允许重整 = true) {
  const 表 = state.实例块;
  if (!表.length) return 0;
  const 位置 = { x, z };
  const 起 = performance.now();
  const 预算毫秒 = Math.max(0.4, 帧预算.配额('剔除') * 0.6);
  let 待办 = null;
  for (const 记录 of 表) {
    if (!记录.在范围) { 记录.陈旧 = true; continue; }
    const 剔除米 = 取实例剔除米(记录.chunk);
    if (!(剔除米 > 0)) continue;
    const 步 = Math.max(8, 剔除米 * 实例重排位移比);
    if (记录.陈旧 || 剔除米 !== 记录.上次剔除米 || !记录.上次位置
      || Math.abs(记录.上次位置.x - x) > 步 || Math.abs(记录.上次位置.z - z) > 步) {
      (待办 ??= []).push(记录);
    }
  }
  if (待办 && 允许重整) {
    if (待办.length > 1) 待办.sort((甲, 乙) => (甲.记录项?.当前距平方 ?? Infinity) - (乙.记录项?.当前距平方 ?? Infinity));
    let 处理 = 0;
    for (const 记录 of 待办) {
      if (处理 >= 实例重排帧上限) break;
      重整实例(记录, 位置, 取实例剔除米(记录.chunk));
      处理 += 1;
      if (performance.now() - 起 >= 预算毫秒) break;
    }
  }
  let 三角形 = 0;
  let 实例 = 0;
  let 块 = 0;
  for (const 记录 of 表) {
    if (!记录.在范围) continue;
    三角形 += 记录.记录项?.三角形 ?? 0;
    实例 += 记录.chunk.count;
    块 += 1;
  }
  const 统计 = state.统计;
  统计.实例块 = 块;
  统计.实例块总数 = 表.length;
  统计.实例保留 = 实例;
  统计.实例容量 = 表.reduce((和, 记录) => 和 + 记录.容量, 0);
  统计.实例三角形 = Math.round(三角形);
  return 三角形;
}

/**
 * @param {{ x: number, y: number, z: number }} cameraPosition
 * @param {number | { 三角形?: number } | null} [实测]
 */
function 更新场景剔除(cameraPosition, 实测 = null) {
  const 起 = performance.now();
  const { x, y, z } = cameraPosition;
  const 近景平方 = state.剔除距离.近景米 * state.剔除距离.近景米;
  let 可见 = 0;
  let 距离淘汰 = 0;
  let 屏幕淘汰 = 0;
  let 可见三角形 = 0;
  for (const c of state.culled) {
    const dx = c.x - x;
    const dy = c.y - y;
    const dz = c.z - z;
    const 距平方 = dx * dx + dy * dy + dz * dz;
    c.当前距平方 = 距平方;
    const 在范围 = 距平方 < c.maxDistSq && !(距平方 > 近景平方 && c.r * c.r < state.屏幕下限平方 * 距平方);
    if (c.实例记录) {
      const 记录 = c.实例记录;
      if (在范围 !== 记录.在范围) {
        if (在范围) 标记实例陈旧(记录);
        else if (c.mesh.visible) { c.mesh.visible = false; 记翻转(c.mesh); }
      }
      记录.在范围 = 在范围;
      if (!在范围) {
        if (距平方 >= c.maxDistSq) 距离淘汰 += 1;
        else 屏幕淘汰 += 1;
        continue;
      }
      可见 += 1;
      continue;
    }
    if (距平方 >= c.maxDistSq) {
      if (c.mesh.visible) { c.mesh.visible = false; 记翻转(c.mesh); }
      距离淘汰 += 1;
      continue;
    }
    if (距平方 > 近景平方 && c.r * c.r < state.屏幕下限平方 * 距平方) {
      if (c.mesh.visible) { c.mesh.visible = false; 记翻转(c.mesh); }
      屏幕淘汰 += 1;
      continue;
    }
    if (!c.mesh.visible) { c.mesh.visible = true; 记翻转(c.mesh); }
    可见 += 1;
    可见三角形 += c.三角形;
  }
  const 压力 = 帧预算.评估().压力;
  const 错开重整 = 压力 >= 1 && state.帧序号 % 2 === 1;
  state.帧序号 += 1;
  可见三角形 += 更新实例裁剪(x, z, !错开重整);
  const 测得 = 实测 ?? state.取实测?.();
  const 实测三角形 = Number(typeof 测得 === 'number' ? 测得 : 测得?.三角形);
  const 超预算了 = Number.isFinite(实测三角形) && 实测三角形 > state.三角形预算 * 1.15;
  state.超预算帧数 = 超预算了 ? state.超预算帧数 + 1 : 0;
  let 预算裁 = 0;
  let 裁三角 = 0;
  let 累计 = 可见三角形;
  const 起裁 = state.超预算帧数 >= 3 ? 实测三角形 : 累计;
  for (let i = state.裁剪顺序.length - 1; i >= 0 && 起裁 - 裁三角 > state.三角形预算; i--) {
    const c = state.culled[state.裁剪顺序[i]];
    if (!c || !c.mesh.visible) continue;
    c.mesh.visible = false;
    记翻转(c.mesh);
    预算裁 += 1;
    裁三角 += c.三角形;
  }
  可见三角形 = Math.max(0, 累计 - 裁三角);
  const 统计 = state.统计;
  统计.候选 = state.culled.length;
  统计.按距离 = 距离淘汰;
  统计.按屏幕占比 = 屏幕淘汰;
  统计.按预算 = 预算裁;
  统计.实测三角形 = Number.isFinite(实测三角形) ? Math.round(实测三角形) : 0;
  let 跟随裁 = 0;
  if (state.分块索引.length && state.跟随索引.length) {
    const 分块可见 = state.分块可见;
    分块可见.clear();
    for (const i of state.分块索引) {
      const c = state.culled[i];
      for (const 键 of 取分块键表(c.mesh)) 分块可见.set(键, (分块可见.get(键) ?? false) || c.mesh.visible);
    }
    if (分块可见可信(分块可见)) {
      for (const i of state.跟随索引) {
        const c = state.culled[i];
        if (!c.mesh.visible) continue;
        const 新值 = 跟随分块可见(分块可见.get(c.mesh.userData.跟随分块键), c.mesh.visible);
        if (新值 === c.mesh.visible) continue;
        c.mesh.visible = 新值;
        记翻转(c.mesh);
        跟随裁 += 1;
        可见三角形 -= c.三角形;
      }
    }
  }
  统计.可见 = 可见 - 预算裁 - 跟随裁;
  统计.可见三角形 = 可见三角形;

  const 列表 = state.投影列表;
  const 级 = 帧预算.级('剔除');
  const 切片上限 = 扫掠切片上限(列表.length, 级);
  统计.扫掠帧数 = 级;
  统计.扫掠切片 = 切片上限;
  if (列表.length) {
    const 切片 = 切片区间(列表.length, 切片上限, state.切片起点);
    state.切片起点 = 切片.下一帧起点;
    for (let i = 切片.起点; i < 切片.终点; i++) {
      const 项 = 列表[i];
      if (项.mesh.isInstancedMesh && 项.mesh.count === 0) {
        项.mesh.castShadow = false;
        项.在范围内 = false;
        continue;
      }
      if (项.实例球 && 项.mesh.boundingSphere) {
        const 球 = 项.mesh.boundingSphere;
        项.x = 球.center.x + 项.mesh.matrixWorld.elements[12];
        项.z = 球.center.z + 项.mesh.matrixWorld.elements[14];
        项.半径 = 球.radius;
      }
      const 判距 = 项.半径 < SHADOW_DETAIL_SIZE ? Math.min(state.投影半径, SHADOW_DETAIL_RADIUS) + 项.半径 : state.投影半径 + 项.半径;
      项.半径平方 = 判距 * 判距;
      const dx = 项.x - x;
      const dz = 项.z - z;
      const 新值 = 剔除判定(dx * dx + dz * dz, 项.半径平方, 项.在范围内);
      if (新值 === null) continue;
      项.在范围内 = 新值;
      项.mesh.castShadow = 新值;
    }
  }
  帧预算.记账('剔除', performance.now() - 起);
}

function 按视距推断档位(视距) {
  let 最佳 = state.档位;
  let 最近 = Infinity;
  for (const 档位 of 画质档序) {
    const 差 = Math.abs(取画质预设(档位).视距米 - 视距);
    if (差 < 最近) {
      最近 = 差;
      最佳 = 档位;
    }
  }
  return 最佳;
}

function 设置剔除档(档 = {}) {
  const 视距 = Number(档.视距米);
  state.视距米 = Number.isFinite(视距) && 视距 > 0 ? 视距 : Infinity;
  state.档位 = 档.档位 ? 取帧预算(档.档位).档位 : Number.isFinite(视距) && 视距 > 0 ? 按视距推断档位(视距) : state.档位;
  for (const c of state.culled) {
    const 距离 = Math.min(c.基础距离, state.视距米) + c.r;
    c.maxDistSq = 距离 * 距离;
  }
  重算剔除预算();
  if (!state.投影列表.length) return;
  const 远平面 = Number(档.投影远平面米);
  if (Number.isFinite(远平面) && 远平面 > 0) state.投影远平面米 = 远平面;
  const 系数 = Number(档.投影放大系数);
  state.投影半径 = 投影剔除半径(state.投影远平面米, 系数 > 1 ? 系数 : SHADOW_CASTER_SCALE);
  for (const 项 of state.投影列表) {
    const 判距 = 项.半径 < SHADOW_DETAIL_SIZE ? Math.min(state.投影半径, SHADOW_DETAIL_RADIUS) + 项.半径 : state.投影半径 + 项.半径;
    项.半径平方 = 判距 * 判距;
  }
}

export { 布置场景剔除, 更新场景剔除, 设置剔除档, 设置剔除预算, 设置实测三角形源, 剔除统计, 阴影代理层, 取楼体分块可见表 };
