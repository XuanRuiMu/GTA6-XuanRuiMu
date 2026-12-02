import * as THREE from 'three/webgpu';
import { 发现注册表 } from '../../../shared/domain/潜水领域.js';

const 鱼群数量 = 36;
const 颗粒数量 = 180;
const 光柱数量 = 12;
const 珊瑚每点 = 3;
const 珊瑚高度 = 1.6;
const 光柱高度 = 42;

function 创建水下生态(scene, controllerManager) {
  const 根 = new THREE.Group();
  根.name = 'UnderwaterEcology';
  根.visible = false;
  scene.add(根);

  const 鱼几何 = new THREE.ConeGeometry(0.16, 0.72, 5);
  鱼几何.rotateX(Math.PI / 2);
  const 鱼材质 = new THREE.MeshStandardNodeMaterial({ color: 0x3a8d88, roughness: 0.42, metalness: 0.15 });
  const 鱼群 = new THREE.InstancedMesh(鱼几何, 鱼材质, 鱼群数量);
  鱼群.name = '鱼群';
  鱼群.frustumCulled = false;
  根.add(鱼群);

  const 鱼数据 = Array.from({ length: 鱼群数量 }, (_, index) => ({
    x: (Math.sin(index * 2.31) * 0.5 + 0.5) * 44 - 22,
    y: -6 - (index % 7) * 2.4,
    z: (Math.cos(index * 1.77) * 0.5 + 0.5) * 44 - 22,
    speed: 0.8 + (index % 5) * 0.35,
    phase: index * 0.83
  }));

  const 颗粒几何 = new THREE.BufferGeometry();
  const 颗粒位置 = new Float32Array(颗粒数量 * 3);
  for (let index = 0; index < 颗粒数量; index++) {
    颗粒位置[index * 3] = (Math.random() - 0.5) * 60;
    颗粒位置[index * 3 + 1] = -2 - Math.random() * 40;
    颗粒位置[index * 3 + 2] = (Math.random() - 0.5) * 60;
  }
  颗粒几何.setAttribute('position', new THREE.BufferAttribute(颗粒位置, 3));
  const 颗粒材质 = new THREE.PointsNodeMaterial({ color: 0x8fd6cf, size: 0.06, transparent: true, opacity: 0.45, depthWrite: false });
  const 颗粒 = new THREE.Points(颗粒几何, 颗粒材质);
  颗粒.name = '颗粒';
  根.add(颗粒);

  const 光柱组 = new THREE.Group();
  光柱组.name = '光柱组';
  根.add(光柱组);
  const 光柱几何 = new THREE.CylinderGeometry(0.8, 4.2, 光柱高度, 12, 1, true);
  const 光柱材质 = new THREE.MeshBasicNodeMaterial({ color: 0x4fbfb4, transparent: true, opacity: 0.06, depthWrite: false, side: THREE.DoubleSide });
  for (let index = 0; index < 光柱数量; index++) {
    const 柱 = new THREE.Mesh(光柱几何, 光柱材质);
    柱.position.set(Math.sin(index * 1.91) * 18, -2 - 光柱高度 / 2, Math.cos(index * 1.37) * 18);
    柱.rotation.z = Math.sin(index * 0.9) * 0.22;
    柱.rotation.x = Math.cos(index * 1.2) * 0.16;
    光柱组.add(柱);
  }

  const 珊瑚几何 = new THREE.ConeGeometry(0.55, 珊瑚高度, 6);
  const 珊瑚材质 = new THREE.MeshStandardNodeMaterial({ color: 0x356b63, roughness: 0.78, metalness: 0.08 });
  const 珊瑚 = new THREE.InstancedMesh(珊瑚几何, 珊瑚材质, 发现注册表.length * 珊瑚每点);
  珊瑚.name = '珊瑚';
  珊瑚.frustumCulled = false;
  根.add(珊瑚);
  const 矩阵 = new THREE.Matrix4();
  const 偏移 = new THREE.Vector3();
  const 缩放 = new THREE.Vector3();
  const 四元 = new THREE.Quaternion();
  for (const [索引, 点] of 发现注册表.entries()) {
    for (let index = 0; index < 珊瑚每点; index++) {
      const 高度 = 珊瑚高度 * (0.6 + ((index + 索引) % 3) * 0.35);
      偏移.set(点.x + Math.sin(index * 2.1 + 索引) * 4, 点.y - 高度 * 0.5, 点.z + Math.cos(index * 1.7 + 索引) * 4);
      缩放.set(1, 高度 / 珊瑚高度, 1);
      四元.setFromAxisAngle(new THREE.Vector3(0, 1, 0), index * 1.7);
      矩阵.compose(偏移, 四元, 缩放);
      珊瑚.setMatrixAt(索引 * 珊瑚每点 + index, 矩阵);
    }
  }
  珊瑚.instanceMatrix.needsUpdate = true;

  const 水膜 = new THREE.Mesh(new THREE.PlaneGeometry(400, 400), new THREE.MeshBasicNodeMaterial({ color: 0x0a3d48, transparent: true, opacity: 0.22, depthWrite: false, side: THREE.DoubleSide }));
  水膜.rotation.x = -Math.PI / 2;
  水膜.position.y = -0.05;
  根.add(水膜);

  let 计时 = 0;
  const 临时 = new THREE.Matrix4();
  const 位置 = new THREE.Vector3();
  const 姿态 = new THREE.Quaternion();
  const 比例 = new THREE.Vector3(1, 1, 1);
  function 更新(dt) {
    const 潜水 = document.body.dataset.gameState === 'diving';
    根.visible = 潜水;
    if (!潜水) return;
    计时 += Math.min(dt, 0.1);
    const 中心 = controllerManager?.getActiveEntity?.()?.position;
    if (中心) {
      光柱组.position.set(中心.x, 0, 中心.z);
      颗粒.position.set(中心.x, 0, 中心.z);
      水膜.position.set(中心.x, -0.05, 中心.z);
    }
    for (const [index, 鱼] of 鱼数据.entries()) {
      const 中心X = 中心?.x ?? 0;
      const 中心Z = 中心?.z ?? 0;
      const x = 中心X + 鱼.x + Math.sin(计时 * 0.15 + 鱼.phase) * 6;
      const y = 鱼.y + Math.sin(计时 * 0.4 + 鱼.phase) * 0.6;
      const z = 中心Z + 鱼.z + Math.cos(计时 * 0.12 + 鱼.phase) * 6;
      位置.set(x, y, z);
      姿态.setFromAxisAngle(new THREE.Vector3(0, 1, 0), Math.sin(计时 * 0.2 + 鱼.phase) * 0.6 + 鱼.phase);
      临时.compose(位置, 姿态, 比例);
      鱼群.setMatrixAt(index, 临时);
    }
    鱼群.instanceMatrix.needsUpdate = true;
    颗粒.rotation.y = 计时 * 0.02;
    光柱组.rotation.y = 计时 * 0.015;
  }
  function 释放() {
    scene.remove(根);
    for (const 几何 of [鱼几何, 珊瑚几何, 光柱几何, 颗粒几何, 水膜.geometry]) 几何.dispose();
    for (const 材质 of [鱼材质, 珊瑚材质, 光柱材质, 颗粒材质, 水膜.material]) 材质.dispose();
  }
  return { 更新, 释放 };
}

export { 创建水下生态 };
