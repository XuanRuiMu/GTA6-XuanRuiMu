import * as THREE from 'three/webgpu';
import { 区域表, 世界边界 } from '../../../shared/domain/区域表.js';
import { 全部区块 } from '../../../shared/domain/世界骨架.js';
import { 材质族色, 区域地面材质族 } from '../../../shared/domain/世界材质族.js';
import { 取区块地形 } from './世界区块构建.js';
import { 水面高程 } from './街区生成器/区块生成基类.js';

const 掩码格数 = 16;

function 写格三角形(位置, 游, xa, za, xb, zb, y00, y10, y01, y11) {
  位置[游++] = xa; 位置[游++] = y00; 位置[游++] = za;
  位置[游++] = xa; 位置[游++] = y01; 位置[游++] = zb;
  位置[游++] = xb; 位置[游++] = y10; 位置[游++] = za;
  位置[游++] = xb; 位置[游++] = y10; 位置[游++] = za;
  位置[游++] = xa; 位置[游++] = y01; 位置[游++] = zb;
  位置[游++] = xb; 位置[游++] = y11; 位置[游++] = zb;
  return 游;
}

function 区块浅水格(块, 地形, 浅水高) {
  const 掩码 = 地形?.陆地掩码;
  const 水高 = 地形?.水面高度网格;
  if (!Array.isArray(掩码) || 掩码.length !== 掩码格数 + 1 || !Array.isArray(水高)) return [];
  const 格宽 = (块.bounds.maxX - 块.bounds.minX) / 掩码格数;
  const 格深 = (块.bounds.maxZ - 块.bounds.minZ) / 掩码格数;
  const 格们 = [];
  for (let i = 0; i < 掩码格数; i++) {
    for (let j = 0; j < 掩码格数; j++) {
      const 陆数 = (掩码[i][j] ? 1 : 0) + (掩码[i + 1][j] ? 1 : 0) + (掩码[i][j + 1] ? 1 : 0) + (掩码[i + 1][j + 1] ? 1 : 0);
      if (陆数 !== 0) continue;
      if (水高[i][j] !== 浅水高 || 水高[i + 1][j] !== 浅水高 || 水高[i][j + 1] !== 浅水高 || 水高[i + 1][j + 1] !== 浅水高) continue;
      格们.push({
        x: 块.bounds.minX + (i + 0.5) * 格宽,
        z: 块.bounds.minZ + (j + 0.5) * 格深,
        宽: 格宽,
        深: 格深
      });
    }
  }
  return 格们;
}

export function 创建世界地面({ 场景, 水面 = true } = {}) {
  const group = new THREE.Group();
  group.name = '世界地面';
  const 材质表 = new Map();
  const 取材质 = (区域id) => {
    let 材质 = 材质表.get(区域id);
    if (!材质) {
      const 族 = 区域地面材质族[区域id] ?? '混凝土';
      材质 = new THREE.MeshStandardNodeMaterial({ color: 材质族色[族] ?? 材质族色.混凝土, roughness: 0.95, metalness: 0 });
      材质.name = `地面-${区域id}-${族}`;
      材质表.set(区域id, 材质);
    }
    return 材质;
  };
  const 地形缓存 = new Map();
  const 取地形 = (块) => {
    const 键 = `${块.x},${块.z}`;
    let 地形 = 地形缓存.get(键);
    if (!地形) {
      地形 = 取区块地形(块.x, 块.z);
      地形缓存.set(键, 地形);
    }
    return 地形;
  };
  const 陆地块 = 全部区块().filter(块 => 块.类型 === '陆地' || 块.类型 === '海岸' || 块.类型 === '混合');
  const 整块陆地 = 陆地块.filter(块 => 块.类型 === '陆地');
  const 掩码陆地 = 陆地块.filter(块 => 块.类型 !== '陆地');
  const 按区域 = new Map();
  for (const 块 of 整块陆地) {
    const 表 = 按区域.get(块.区域id);
    if (表) 表.push(块);
    else 按区域.set(块.区域id, [块]);
  }
  const 地形几何们 = [];
  let 地形最高米 = -Infinity;
  let 地形最低米 = Infinity;
  for (const [区域id, 块表] of 按区域) {
    const 位置 = new Float32Array(块表.length * 掩码格数 * 掩码格数 * 18);
    let 游 = 0;
    for (const 块 of 块表) {
      const 地形 = 取地形(块);
      const 高 = 地形?.高程网格;
      if (!Array.isArray(高)) continue;
      const x0 = 块.bounds.minX;
      const z0 = 块.bounds.minZ;
      const 格宽 = (块.bounds.maxX - x0) / 掩码格数;
      const 格深 = (块.bounds.maxZ - z0) / 掩码格数;
      for (let i = 0; i < 掩码格数; i++) {
        for (let j = 0; j < 掩码格数; j++) {
          const xa = x0 + i * 格宽;
          const xb = xa + 格宽;
          const za = z0 + j * 格深;
          const zb = za + 格深;
          const y00 = 高[i][j];
          const y10 = 高[i + 1][j];
          const y01 = 高[i][j + 1];
          const y11 = 高[i + 1][j + 1];
          for (const y of [y00, y10, y01, y11]) {
            if (y > 地形最高米) 地形最高米 = y;
            if (y < 地形最低米) 地形最低米 = y;
          }
          游 = 写格三角形(位置, 游, xa, za, xb, zb, y00, y10, y01, y11);
        }
      }
    }
    const 几何 = new THREE.BufferGeometry();
    几何.setAttribute('position', new THREE.BufferAttribute(位置.slice(0, 游), 3));
    几何.computeVertexNormals();
    const 网格 = new THREE.Mesh(几何, 取材质(区域id));
    网格.name = `世界地面地形_${区域id}`;
    网格.receiveShadow = true;
    网格.matrixAutoUpdate = false;
    group.add(网格);
    地形几何们.push(几何);
  }
  const 按区域掩码块 = new Map();
  for (const 块 of 掩码陆地) {
    const 表 = 按区域掩码块.get(块.区域id);
    if (表) 表.push(块);
    else 按区域掩码块.set(块.区域id, [块]);
  }
  let 掩码格总数 = 0;
  for (const [区域id, 块表] of 按区域掩码块) {
    const 位置 = new Float32Array(块表.length * 掩码格数 * 掩码格数 * 18);
    let 游 = 0;
    let 格数 = 0;
    for (const 块 of 块表) {
      const 地形 = 取地形(块);
      const 掩码 = 地形?.陆地掩码;
      const 高 = 地形?.高程网格;
      if (!Array.isArray(掩码) || 掩码.length !== 掩码格数 + 1 || !Array.isArray(高)) continue;
      const x0 = 块.bounds.minX;
      const z0 = 块.bounds.minZ;
      const 格宽 = (块.bounds.maxX - x0) / 掩码格数;
      const 格深 = (块.bounds.maxZ - z0) / 掩码格数;
      for (let i = 0; i < 掩码格数; i++) {
        for (let j = 0; j < 掩码格数; j++) {
          const 陆数 = (掩码[i][j] ? 1 : 0) + (掩码[i + 1][j] ? 1 : 0) + (掩码[i][j + 1] ? 1 : 0) + (掩码[i + 1][j + 1] ? 1 : 0);
          if (陆数 < 2) continue;
          const xa = x0 + i * 格宽;
          const xb = xa + 格宽;
          const za = z0 + j * 格深;
          const zb = za + 格深;
          游 = 写格三角形(位置, 游, xa, za, xb, zb, 高[i][j], 高[i + 1][j], 高[i][j + 1], 高[i + 1][j + 1]);
          格数 += 1;
        }
      }
    }
    if (!格数) continue;
    掩码格总数 += 格数;
    const 几何 = new THREE.BufferGeometry();
    几何.setAttribute('position', new THREE.BufferAttribute(位置.slice(0, 游), 3));
    几何.computeVertexNormals();
    const 网格 = new THREE.Mesh(几何, 取材质(区域id));
    网格.name = `世界地面掩码_${区域id}`;
    网格.receiveShadow = true;
    网格.matrixAutoUpdate = false;
    网格.userData.格数 = 格数;
    group.add(网格);
    地形几何们.push(几何);
  }
  const 矩阵 = new THREE.Matrix4();
  const 位置 = new THREE.Vector3();
  const 缩放 = new THREE.Vector3();
  const 四元 = new THREE.Quaternion();
  let 浅水面 = null;
  let 浅水几何 = null;
  let 浅水材质 = null;
  let 浅水面格 = 0;
  let 高水面 = null;
  let 高水几何 = null;
  let 高水面格 = 0;
  if (!水面) {
    const 浅水高 = 水面高程('草河');
    const 浅水格们 = [];
    for (const 块 of 全部区块()) {
      const 格们 = 区块浅水格(块, 取地形(块), 浅水高);
      if (格们.length) 浅水格们.push(...格们);
    }
    浅水面格 = 浅水格们.length;
    if (浅水面格 > 0) {
      浅水几何 = new THREE.PlaneGeometry(1, 1);
      浅水几何.rotateX(-Math.PI / 2);
      浅水材质 = new THREE.MeshStandardNodeMaterial({ color: 材质族色.浅水, roughness: 0.22, metalness: 0.12 });
      浅水材质.name = '世界浅水';
      浅水面 = new THREE.InstancedMesh(浅水几何, 浅水材质, 浅水面格);
      浅水面.name = '世界浅水面_草河';
      浅水面.receiveShadow = true;
      浅水格们.forEach((格, 序) => {
        位置.set(格.x, 浅水高 + 0.02, 格.z);
        缩放.set(格.宽, 1, 格.深);
        矩阵.compose(位置, 四元, 缩放);
        浅水面.setMatrixAt(序, 矩阵);
      });
      浅水面.instanceMatrix.needsUpdate = true;
      浅水面.computeBoundingSphere();
      group.add(浅水面);
    }
    const 高水块 = 全部区块().filter(块 => 块.区域id === '卡拉加山');
    const 高水位置 = new Float32Array(高水块.length * 掩码格数 * 掩码格数 * 18);
    let 高水游 = 0;
    for (const 块 of 高水块) {
      const 地形 = 取地形(块);
      const 掩码 = 地形?.陆地掩码;
      const 高 = 地形?.高程网格;
      const 水高 = 地形?.水面高度网格;
      if (!Array.isArray(掩码) || 掩码.length !== 掩码格数 + 1 || !Array.isArray(高) || !Array.isArray(水高)) continue;
      const x0 = 块.bounds.minX;
      const z0 = 块.bounds.minZ;
      const 格宽 = (块.bounds.maxX - x0) / 掩码格数;
      const 格深 = (块.bounds.maxZ - z0) / 掩码格数;
      for (let i = 0; i < 掩码格数; i++) {
        for (let j = 0; j < 掩码格数; j++) {
          const 陆数 = (掩码[i][j] ? 1 : 0) + (掩码[i + 1][j] ? 1 : 0) + (掩码[i][j + 1] ? 1 : 0) + (掩码[i + 1][j + 1] ? 1 : 0);
          if (陆数 !== 0) continue;
          const w00 = 水高[i][j];
          const w10 = 水高[i + 1][j];
          const w01 = 水高[i][j + 1];
          const w11 = 水高[i + 1][j + 1];
          if (w00 === 浅水高 || w10 === 浅水高 || w01 === 浅水高 || w11 === 浅水高) continue;
          if (Math.max(w00, w10, w01, w11) <= -2.19) continue;
          const xa = x0 + i * 格宽;
          const xb = xa + 格宽;
          const za = z0 + j * 格深;
          const zb = za + 格深;
          高水游 = 写格三角形(高水位置, 高水游, xa, za, xb, zb, 高[i][j] + 0.02, 高[i + 1][j] + 0.02, 高[i][j + 1] + 0.02, 高[i + 1][j + 1] + 0.02);
          高水面格 += 1;
        }
      }
    }
    if (高水面格 > 0) {
      if (!浅水材质) {
        浅水材质 = new THREE.MeshStandardNodeMaterial({ color: 材质族色.浅水, roughness: 0.22, metalness: 0.12 });
        浅水材质.name = '世界浅水';
      }
      高水几何 = new THREE.BufferGeometry();
      高水几何.setAttribute('position', new THREE.BufferAttribute(高水位置.slice(0, 高水游), 3));
      高水几何.computeVertexNormals();
      高水面 = new THREE.Mesh(高水几何, 浅水材质);
      高水面.name = '世界高水面_卡拉加山';
      高水面.receiveShadow = true;
      高水面.matrixAutoUpdate = false;
      group.add(高水面);
    }
  }
  let 水面材质 = null;
  let 水面网格 = null;
  if (水面) {
    水面材质 = new THREE.MeshStandardNodeMaterial({ color: 材质族色.水面, roughness: 0.25, metalness: 0.1 });
    水面材质.name = '世界水面';
    水面网格 = new THREE.Mesh(new THREE.PlaneGeometry(世界边界.最大X - 世界边界.最小X, 世界边界.最大Z - 世界边界.最小Z), 水面材质);
    水面网格.rotation.x = -Math.PI / 2;
    水面网格.position.set((世界边界.最小X + 世界边界.最大X) / 2, -2.25, (世界边界.最小Z + 世界边界.最大Z) / 2);
    水面网格.receiveShadow = true;
    group.add(水面网格);
  }
  场景?.add(group);
  return {
    group,
    水面: 水面网格,
    浅水面,
    高水面,
    统计: {
      陆地块: 陆地块.length,
      区域数: 区域表.length,
      材质数: 材质表.size + 1,
      掩码格: 掩码格总数,
      地形块: 整块陆地.length,
      浅水面格,
      高水面格,
      地形最高米: Number.isFinite(地形最高米) ? 地形最高米 : 0,
      地形最低米: Number.isFinite(地形最低米) ? 地形最低米 : 0,
      水面模式: 水面 ? '静态' : '分区'
    },
    更新() {},
    释放() {
      场景?.remove(group);
      for (const 地形几何 of 地形几何们) 地形几何.dispose();
      if (浅水几何) 浅水几何.dispose();
      if (高水几何) 高水几何.dispose();
      if (浅水材质) 浅水材质.dispose();
      if (水面网格) 水面网格.geometry.dispose();
      if (水面材质) 水面材质.dispose();
      for (const 材质 of 材质表.values()) 材质.dispose();
    }
  };
}
