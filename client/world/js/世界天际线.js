import * as THREE from 'three/webgpu';
import { 区域表 } from '../../../shared/domain/区域表.js';
import { 全部地标 } from '../../../shared/domain/世界骨架.js';
import { 材质族色, 区域天际线材质族 } from '../../../shared/domain/世界材质族.js';
import { 取区块地形高 } from './世界区块构建.js';

export function 创建世界天际线({ 场景 } = {}) {
  const group = new THREE.Group();
  group.name = '世界天际线';
  const 材质表 = new Map();
  const 取材质 = (区域id) => {
    let 材质 = 材质表.get(区域id);
    if (!材质) {
      const 族 = 区域天际线材质族[区域id] ?? '混凝土';
      材质 = new THREE.MeshStandardNodeMaterial({ color: 材质族色[族] ?? 材质族色.混凝土, roughness: 0.9, metalness: 0 });
      材质.name = `天际线-${区域id}-${族}`;
      材质表.set(区域id, 材质);
    }
    return 材质;
  };
  const 几何 = new THREE.BoxGeometry(1, 1, 1);
  const 尖顶几何 = new THREE.ConeGeometry(0.5, 1, 6).translate(0, 0.5, 0);
  const 矩阵 = new THREE.Matrix4();
  const 位置 = new THREE.Vector3();
  const 缩放 = new THREE.Vector3();
  const 四元 = new THREE.Quaternion();
  let 数量 = 0;
  let 尖顶数 = 0;
  for (const 区域 of 区域表) {
    const 最高 = 区域.生态参数.天际线.最高高度米;
    const 地标们 = 全部地标().filter(地标 => 地标.子区 && 区域.子区序列.some(子区 => 子区.id === 地标.子区) && 地标.高度米 >= 20);
    if (!地标们.length) continue;
    const 材质 = 取材质(区域.id);
    const 网格 = new THREE.InstancedMesh(几何, 材质, 地标们.length);
    网格.name = `世界天际线_${区域.id}`;
    const 高个 = 地标们.filter(地标 => Math.min(最高, 地标.高度米) >= 40);
    地标们.forEach((地标, 序) => {
      const 高 = Math.min(最高, 地标.高度米);
      const 基 = 取区块地形高(地标.x, 地标.z);
      位置.set(地标.x, 基 + 高 / 2, 地标.z);
      缩放.set(28, 高, 28);
      矩阵.compose(位置, 四元, 缩放);
      网格.setMatrixAt(序, 矩阵);
    });
    网格.instanceMatrix.needsUpdate = true;
    网格.computeBoundingSphere();
    group.add(网格);
    数量 += 地标们.length;
    if (高个.length) {
      const 尖顶 = new THREE.InstancedMesh(尖顶几何, 材质, 高个.length);
      尖顶.name = `世界天际线尖顶_${区域.id}`;
      高个.forEach((地标, 序) => {
        const 高 = Math.min(最高, 地标.高度米);
        const 尖高 = Math.min(18, 高 * 0.18);
        const 基 = 取区块地形高(地标.x, 地标.z);
        位置.set(地标.x, 基 + 高, 地标.z);
        缩放.set(14, 尖高, 14);
        矩阵.compose(位置, 四元, 缩放);
        尖顶.setMatrixAt(序, 矩阵);
      });
      尖顶.instanceMatrix.needsUpdate = true;
      尖顶.computeBoundingSphere();
      group.add(尖顶);
      尖顶数 += 高个.length;
    }
  }
  场景?.add(group);
  return {
    group,
    统计: { 剪影数: 数量, 尖顶数, 区域数: 区域表.length, 材质数: 材质表.size },
    更新() {},
    释放() {
      场景?.remove(group);
      几何.dispose();
      尖顶几何.dispose();
      for (const 材质 of 材质表.values()) 材质.dispose();
    }
  };
}
