import * as THREE from 'three/webgpu';
import { 容错加载, 命中故障, 占位车辆 } from './资产容错.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { DRACOLoader } from 'three/addons/loaders/DRACOLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { 资源地址 } from '../../../shared/domain/资源地址.js';

let 加载器实例;
export function 模型加载器() {
  if (加载器实例) return 加载器实例;
  const draco = new DRACOLoader();
  draco.setDecoderPath(资源地址('models/decoders/'));
  const loader = new GLTFLoader();
  loader.setDRACOLoader(draco);
  loader.setMeshoptDecoder(MeshoptDecoder);
  加载器实例 = loader;
  return loader;
}

export async function 读取车辆模型() {
  const 加载 = await 容错加载({
    名称: '车辆模型',
    模块: '资产',
    强制失败: 命中故障('模型'),
    加载: () => 模型加载器().loadAsync(资源地址('models/CarConcept.glb')),
    造占位: () => null
  });
  if (加载.占位) return 占位车辆();
  const gltf = 加载.值;
  const 模型 = gltf.scene;
  模型.updateMatrixWorld(true);
  const 包围 = new THREE.Box3().setFromObject(模型);
  const 尺寸 = 包围.getSize(new THREE.Vector3());
  if (!Number.isFinite(尺寸.z) || 尺寸.z <= 0) throw new Error('VEHICLE_EMPTY');
  const 比例 = 4.5 / 尺寸.z;
  const 中心 = 包围.getCenter(new THREE.Vector3());
  const 容器 = new THREE.Group();
  容器.name = '真实车辆模型';
  模型.scale.setScalar(比例);
  模型.position.set(-中心.x * 比例, -包围.min.y * 比例, -中心.z * 比例);
  容器.add(模型);
  const 轮组 = [];
  for (const [名称, 前轮] of [['WheelFrontL', true], ['WheelFrontR', true], ['WheelRearL', false], ['WheelRearR', false]]) {
    const 节点 = 模型.getObjectByName(名称);
    if (节点) {
      const 位置 = 节点.getWorldPosition(new THREE.Vector3());
      位置.multiplyScalar(比例);
      位置.y -= 包围.min.y * 比例;
      轮组.push({ 节点, 前轮, 位置 });
    }
  }
  if (轮组.length !== 4) throw new Error('VEHICLE_WHEELS_MISSING');
  容器.traverse(节点 => {
    if (!节点.isMesh) return;
    节点.castShadow = true;
    节点.receiveShadow = true;
  });
  return { 容器, 轮组 };
}
