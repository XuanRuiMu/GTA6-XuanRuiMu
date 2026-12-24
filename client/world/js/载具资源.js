import * as THREE from 'three/webgpu';
import { 容错加载, 命中故障, 占位车辆 } from './资产容错.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { DRACOLoader } from 'three/addons/loaders/DRACOLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { 资源地址 } from '../../../shared/domain/资源地址.js';
import { 取载具LOD档 } from '../../../shared/domain/载具零件表.js';
import { 构建汽车几何体, 构建汽车中景几何体, 构建汽车代理几何体 } from './汽车.js';
import 模型清单 from '../../../public/models/模型清单.json';

export const 载具模型键 = 'CarConcept';

export const 模型档位表 = Object.freeze(模型清单.档位表.map(项 => Object.freeze({
  键: 项.键,
  后缀: 项.后缀,
  编码: 项.编码,
  需解码器: 项.编码 !== 模型清单.回退编码
})));

export const 模型记录表 = Object.freeze(Object.fromEntries(模型清单.模型.map(项 => [项.键, Object.freeze(项)])));

export const 预算字节 = 模型清单.预算字节;

function 取档定义(档) {
  return 模型档位表.find(项 => 项.键 === 档) ?? 模型档位表[0];
}

export function 模型文件地址(键, 档 = 模型档位表[0].键) {
  const 记录 = 模型记录表[键];
  if (!记录) throw new Error(`未知模型:${键}`);
  return 资源地址(`${模型清单.模型目录}/${键}${取档定义(档).后缀}.glb`);
}

export function 取载具LOD几何体(spec, 距离米) {
  const 档 = 取载具LOD档(距离米);
  if (档 === '近景') return 构建汽车几何体(spec, true);
  if (档 === '中景') return 构建汽车中景几何体(spec);
  return 构建汽车代理几何体(spec);
}

let 加载器实例;
export function 模型加载器() {
  if (加载器实例) return 加载器实例;
  const draco = new DRACOLoader();
  draco.setDecoderPath(资源地址(模型清单.解码器目录));
  const loader = new GLTFLoader();
  loader.setDRACOLoader(draco);
  loader.setMeshoptDecoder(MeshoptDecoder);
  加载器实例 = loader;
  return loader;
}

export function 取加载候选(档) {
  const 首选 = 取档定义(档);
  const 回退 = 取档定义(模型档位表[模型档位表.length - 1].键);
  if (首选.键 === 回退.键) return [首选];
  return [首选, 回退];
}

export async function 按档加载模型({ 键, 档 = 模型档位表[0].键, 加载器 = 模型加载器(), 记录 = console }) {
  let 最后错误 = null;
  for (const 候选 of 取加载候选(档)) {
    const 地址 = 模型文件地址(键, 候选.键);
    try {
      const gltf = await 加载器.loadAsync(地址);
      if (!gltf?.scene) throw new Error('MODEL_SCENE_MISSING');
      const 回退 = 候选.键 !== 取档定义(档).键;
      if (回退) 记录.warn(`[模型] ${键} ${档}解码失败，已回退到${候选.键}未压缩资源`, 最后错误);
      return { gltf, 键, 档: 候选.键, 地址, 回退, 编码: 候选.编码 };
    } catch (错误) {
      最后错误 = 错误;
    }
  }
  throw new Error(`模型加载失败:${键}:${档}`);
}

function 组装车辆(gltf) {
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
  const 车门 = {};
  for (const [键, 名称] of [['左', 'BodyDoorLColor1'], ['右', 'BodyDoorRColor1']]) {
    const 节点 = 模型.getObjectByName(名称);
    if (!节点) continue;
    const 轴 = new THREE.Vector3(0, 1, 0);
    if (节点.parent) {
      const 父世界 = 节点.parent.getWorldQuaternion(new THREE.Quaternion());
      轴.applyQuaternion(父世界.clone().invert()).normalize();
    }
    const 世界点 = 节点.getWorldPosition(new THREE.Vector3());
    const 侧向 = 世界点.x >= 中心.x ? 1 : -1;
    车门[键] = { 节点, 原始四元: 节点.quaternion.clone(), 轴, 开向: 键 === '左' ? -1 : 1, 侧向 };
  }
  容器.traverse(节点 => {
    if (!节点.isMesh) return;
    节点.castShadow = true;
    节点.receiveShadow = true;
  });
  return { 容器, 轮组, 车门, 档: gltf.userData?.档 ?? null };
}

async function 读取车辆模型档(档) {
  const 加载 = await 容错加载({
    名称: `车辆模型:${档}`,
    模块: '资产',
    强制失败: 命中故障('模型'),
    加载: () => 按档加载模型({ 键: 载具模型键, 档 }).then(结果 => {
      结果.gltf.userData.档 = 结果.档;
      结果.gltf.userData.回退 = 结果.回退;
      return 结果.gltf;
    }),
    造占位: () => null
  });
  if (加载.占位) return 占位车辆();
  return 组装车辆(加载.值);
}

const 车辆缓存 = new Map();

export async function 读取车辆模型(距离米 = 0) {
  const 档 = 取载具LOD档(距离米);
  if (档 === '远景') return null;
  if (!车辆缓存.has(档)) {
    const 任务 = 读取车辆模型档(档).catch(错误 => {
      车辆缓存.delete(档);
      throw 错误;
    });
    车辆缓存.set(档, 任务);
  }
  return 车辆缓存.get(档);
}

export function 清空车辆缓存() {
  车辆缓存.clear();
}
