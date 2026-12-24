import * as THREE from 'three/webgpu';
import { clone as 骨骼克隆 } from 'three/addons/utils/SkeletonUtils.js';
import { 容错加载, 命中故障, 占位人物 } from './资产容错.js';
import { 按档加载模型, 模型档位表, 模型文件地址, 模型加载器 } from './载具资源.js';
import { 记录静默异常 } from '../../../shared/domain/静默异常.js';
import { 默认站立髋高米 } from '../../../shared/domain/载具锚点.js';

const 缓存 = new Map();

export const 近景档 = 模型档位表[0].键;

export const 人物资源 = Object.freeze({
  jason: Object.freeze({ 键: 'Jason', 名称: 'Jason (GTA VI)', 作者: 'mukaloko73', 许可: 'CC BY-NC 4.0', 来源: 'https://sketchfab.com/3d-models/jason-gta-vi-43ae0a8fe4df424eaf9c920e67b74b00' }),
  lucia: Object.freeze({ 键: 'Lucia', 名称: 'GTA 6 Lucia', 作者: 'Uususykoolaid', 许可: 'CC BY 4.0', 来源: 'https://sketchfab.com/3d-models/gta-6-lucia-0779acd8ff374ed989be27fb2e3aaccc' })
});

export const 人群资源 = Object.freeze({
  jason: Object.freeze({ 键: 'CasualMan', 名称: 'Casual Man', 作者: 'vinish.dev', 许可: 'CC BY 4.0', 来源: 'https://vinish.dev/free-3d-models/people' }),
  lucia: Object.freeze({ 键: 'CasualWoman', 名称: 'Casual Woman', 作者: 'vinish.dev', 许可: 'CC BY 4.0', 来源: 'https://vinish.dev/free-3d-models/people' })
});

export function 人物模型地址(角色, 档 = 近景档) {
  const 资源 = (人物资源[角色] ?? 人群资源[角色]) ?? 人物资源.lucia;
  return 模型文件地址(资源.键, 档);
}

export function 人群模型地址(角色, 档 = 近景档) {
  const 资源 = 人群资源[角色] ?? 人群资源.lucia;
  return 模型文件地址(资源.键, 档);
}

let 动作源 = null;

async function 读动作源() {
  if (动作源) return 动作源;
  const { gltf } = await 按档加载模型({ 键: 人群资源.lucia.键, 档: 近景档, 加载器: 模型加载器() });
  const 网格 = gltf.scene.getObjectByProperty('isSkinnedMesh', true);
  if (!网格?.skeleton) throw new Error('ANIM_SOURCE_INVALID');
  动作源 = { gltf, 高度: 量高度(gltf.scene) };
  return 动作源;
}

function 量高度(场景) {
  return new THREE.Box3().setFromObject(场景).getSize(new THREE.Vector3()).y;
}

function 主网格(场景) {
  return 场景.getObjectByProperty('isSkinnedMesh', true);
}

export function 动画名称(名称列表, 期望) {
  return 名称列表.find(名称 => 名称.toLowerCase() === 期望) ?? 名称列表[0] ?? '';
}

function 量站立包围(模型) {
  const 最小 = new THREE.Vector3(Infinity, Infinity, Infinity);
  const 最大 = new THREE.Vector3(-Infinity, -Infinity, -Infinity);
  const 点 = new THREE.Vector3();
  const 收 = (v) => { 最小.min(v); 最大.max(v); };
  模型.traverse(节点 => {
    if (节点.isSkinnedMesh) {
      const 数 = 节点.geometry?.attributes?.position?.count ?? 0;
      const 步 = Math.max(1, Math.floor(数 / 4000));
      for (let i = 0; i < 数; i += 步) { 节点.getVertexPosition(i, 点).applyMatrix4(节点.matrixWorld); 收(点); }
      return;
    }
    if (!节点.isMesh) return;
    const 几何 = 节点.geometry;
    if (!几何) return;
    if (!几何.boundingBox) 几何.computeBoundingBox();
    if (!几何.boundingBox) return;
    for (const x of [几何.boundingBox.min.x, 几何.boundingBox.max.x]) {
      for (const y of [几何.boundingBox.min.y, 几何.boundingBox.max.y]) {
        for (const z of [几何.boundingBox.min.z, 几何.boundingBox.max.z]) {
          点.set(x, y, z).applyMatrix4(节点.matrixWorld);
          收(点);
        }
      }
    }
  });
  return new THREE.Box3(最小, 最大);
}

function 量几何包围(模型) {
  const 盒 = new THREE.Box3();
  const 部件盒 = new THREE.Box3();
  模型.traverse(节点 => {
    if (节点.isBone) return;
    const 几何 = 节点.geometry;
    if (!几何) return;
    if (!几何.boundingBox) 几何.computeBoundingBox();
    if (!几何.boundingBox) return;
    部件盒.copy(几何.boundingBox).applyMatrix4(节点.matrixWorld);
    盒.union(部件盒);
  });
  return 盒;
}

export function 准备人物模型(源模型, 身高 = 1.75) {
  const 模型 = 骨骼克隆(源模型);
  模型.updateMatrixWorld(true);
  const 站立包围 = 量站立包围(模型);
  const 尺寸 = 站立包围.getSize(new THREE.Vector3());
  if (!Number.isFinite(尺寸.y) || 尺寸.y <= 0) throw new Error('MODEL_EMPTY');
  const 比例 = 身高 / 尺寸.y;
  模型.scale.setScalar(比例);
  模型.position.set(-(站立包围.min.x + 站立包围.max.x) * 0.5 * 比例, -站立包围.min.y * 比例, -(站立包围.min.z + 站立包围.max.z) * 0.5 * 比例);
  模型.updateMatrixWorld(true);
  const 髋 = 模型.getObjectByName('Hips');
  const 站立髋高 = 髋 ? 髋.getWorldPosition(new THREE.Vector3()).y : 默认站立髋高米;
  const 脚踝 = 模型.getObjectByName('Foot_L') ?? 模型.getObjectByName('Foot_R');
  const 鞋底高 = 脚踝 ? Math.max(0, 脚踝.getWorldPosition(new THREE.Vector3()).y - 站立包围.min.y * 比例) : 0;
  const 容器 = new THREE.Group();
  容器.userData.剔除包围盒 = 量几何包围(模型);
  容器.userData.站立髋高 = Number.isFinite(站立髋高) && 站立髋高 > 0 ? 站立髋高 : 默认站立髋高米;
  容器.userData.鞋底高 = Number.isFinite(鞋底高) && 鞋底高 > 0 ? 鞋底高 : 0;
  容器.userData.比例 = 比例;
  容器.add(模型);
  模型.traverse(节点 => {
    if (/weapon/i.test(节点.name || '') && (节点.isMesh || 节点.children?.some(子 => 子.isMesh))) 节点.visible = false;
    if (!节点.isMesh) return;
    节点.castShadow = true;
    节点.receiveShadow = true;
    节点.frustumCulled = !节点.isSkinnedMesh;
  });
  return 容器;
}

function 骨骼深度(骨) {
  let 深度 = 0;
  let 当前 = 骨;
  while (当前) { 深度++; 当前 = 当前.parent; }
  return 深度;
}

function 生成重定向片段(源网格, 源片段, 试衣网格, 名称, 帧率 = 30) {
  const 源骨架 = 源网格.skeleton;
  const 目标骨架 = 试衣网格.skeleton;
  源骨架.pose();
  源网格.updateMatrixWorld(true);
  试衣网格.updateMatrixWorld(true);
  const 目标髋 = 目标骨架.bones.find(骨 => 骨.name === 'Hips') ?? null;
  if (目标髋?.parent) 目标髋.parent.updateWorldMatrix(true, false);
  const 目标髋静止局部 = 目标髋 ? 目标髋.position.clone() : null;
  const 目标髋父逆 = 目标髋?.parent ? new THREE.Matrix4().copy(目标髋.parent.matrixWorld).invert() : null;
  const 目标髋静止世界 = 目标髋 ? 目标髋.getWorldPosition(new THREE.Vector3()) : null;
  目标骨架.pose();
  试衣网格.updateMatrixWorld(true);
  const 源骨表 = new Map(源骨架.bones.map(骨 => [骨.name, 骨]));
  const 映射对 = 目标骨架.bones.filter(骨 => 源骨表.has(骨.name)).sort((a, b) => 骨骼深度(a) - 骨骼深度(b));
  const 源静止世界 = new Map();
  const 目标静止世界 = new Map();
  for (const [名, 骨] of 源骨表) 源静止世界.set(名, 骨.getWorldQuaternion(new THREE.Quaternion()));
  for (const 骨 of 映射对) 目标静止世界.set(骨.name, 骨.getWorldQuaternion(new THREE.Quaternion()));
  const 源髋 = 源骨表.get('Hips') ?? null;
  const 源髋静止世界 = 源髋 ? 源髋.getWorldPosition(new THREE.Vector3()) : null;
  const 髋比例 = 源髋静止世界 && 目标髋静止世界 && Number.isFinite(源髋静止世界.y) && Number.isFinite(目标髋静止世界.y) && Math.abs(源髋静止世界.y) > 1e-6 && 目标髋静止世界.y > 0 ? 目标髋静止世界.y / 源髋静止世界.y : 1;
  const 时长 = Math.max(0.1, 源片段.duration);
  const 帧数 = Math.max(2, Math.round(时长 * 帧率) + 1);
  const 步长 = 时长 / (帧数 - 1);
  const mixer = new THREE.AnimationMixer(源网格);
  mixer.clipAction(源片段).play();
  const 四元帧 = new Map(映射对.map(骨 => [骨.name, { times: new Float32Array(帧数), values: new Float32Array(帧数 * 4) }]));
  const 位置帧 = 源髋 && 目标髋 && 目标髋静止局部 && 目标髋父逆 && 源髋静止世界 ? { times: new Float32Array(帧数), values: new Float32Array(帧数 * 3) } : null;
  const 临时四元A = new THREE.Quaternion();
  const 临时四元B = new THREE.Quaternion();
  const 源髋位置 = new THREE.Vector3();
  const 髋偏移 = new THREE.Vector4();
  for (let 帧 = 0; 帧 < 帧数; 帧++) {
    mixer.setTime(帧 * 步长);
    源网格.updateMatrixWorld(true);
    if (位置帧 && 源髋 && 目标髋 && 目标髋静止局部 && 目标髋父逆 && 源髋静止世界) {
      源髋.getWorldPosition(源髋位置);
      髋偏移.set((源髋位置.x - 源髋静止世界.x) * 髋比例, (源髋位置.y - 源髋静止世界.y) * 髋比例, (源髋位置.z - 源髋静止世界.z) * 髋比例, 0).applyMatrix4(目标髋父逆);
      目标髋.position.set(目标髋静止局部.x + 髋偏移.x, 目标髋静止局部.y + 髋偏移.y, 目标髋静止局部.z + 髋偏移.z);
      位置帧.times[帧] = 帧 * 步长;
      目标髋.position.toArray(位置帧.values, 帧 * 3);
    }
    for (const 骨 of 映射对) {
      const 源骨 = 源骨表.get(骨.name);
      const 增量 = 源骨.getWorldQuaternion(临时四元A).multiply(源静止世界.get(骨.name).clone().invert());
      const 期望世界 = 增量.multiply(目标静止世界.get(骨.name));
      const 父世界 = 骨.parent ? 骨.parent.getWorldQuaternion(临时四元B) : 临时四元B.identity();
      骨.quaternion.copy(父世界.invert().multiply(期望世界).normalize());
      骨.updateWorldMatrix(false, false);
      const 帧0 = 四元帧.get(骨.name);
      帧0.times[帧] = 帧 * 步长;
      骨.quaternion.toArray(帧0.values, 帧 * 4);
    }
  }
  const 轨道 = [];
  for (const [名, 帧0] of 四元帧) 轨道.push(new THREE.QuaternionKeyframeTrack(`${名}.quaternion`, Array.from(帧0.times), Array.from(帧0.values)));
  if (位置帧) 轨道.push(new THREE.VectorKeyframeTrack('Hips.position', Array.from(位置帧.times), Array.from(位置帧.values)));
  if (目标髋 && 目标髋静止局部) 目标髋.position.copy(目标髋静止局部);
  源骨架.pose();
  目标骨架.pose();
  return new THREE.AnimationClip(名称, 时长, 轨道);
}

export async function 读取人物资源(角色, 档 = 近景档) {
  const 资源 = 人物资源[角色 === 'jason' ? 'jason' : 'lucia'];
  const 键 = `${资源.键}:${档}`;
  if (!缓存.has(键)) {
    缓存.set(键, (async () => {
      const 加载 = await 容错加载({
        名称: 键,
        模块: '资产',
        强制失败: 命中故障('模型'),
        加载: () => 按档加载模型({ 键: 资源.键, 档 }).then(结果 => {
          结果.gltf.userData.档 = 结果.档;
          结果.gltf.userData.回退 = 结果.回退;
          return 结果.gltf;
        }),
        造占位: () => ({ scene: 占位人物(角色), animations: [], userData: {} })
      });
      const gltf = 加载.值;
      if (加载.占位) return { gltf, 资源, 档, 占位: true };
      let 片段 = [];
      try {
        const 源 = await 读动作源();
        const 试衣 = 骨骼克隆(gltf.scene);
        const 试衣网格 = 主网格(试衣);
        const 源网格 = 主网格(源.gltf.scene);
        if (!试衣网格?.skeleton || !源网格?.skeleton) throw new Error('SKIN_MISSING');
        for (const clip of 源.gltf.animations) 片段.push(生成重定向片段(源网格, clip, 试衣网格, clip.name));
        试衣网格.skeleton.pose();
      } catch (错误) {
        记录静默异常('人物', '动画重定向失败', 错误);
      }
      if (片段.length) gltf.animations = 片段;
      return { gltf, 资源, 档, 回退: gltf.userData?.回退 === true };
    })());
  }
  return 缓存.get(键);
}

export async function 读取人群资源(角色, 档 = 近景档) {
  const 资源 = 人群资源[角色 === 'jason' ? 'jason' : 'lucia'];
  const 键 = `${资源.键}:${档}`;
  if (!缓存.has(键)) {
    缓存.set(键, 容错加载({
      名称: 键,
      模块: '资产',
      强制失败: 命中故障('模型'),
      加载: () => 按档加载模型({ 键: 资源.键, 档 }).then(结果 => {
        结果.gltf.userData.档 = 结果.档;
        结果.gltf.userData.回退 = 结果.回退;
        return 结果.gltf;
      }),
      造占位: () => ({ scene: 占位人物(角色), animations: [], userData: {} })
    }).then(加载 => ({ gltf: 加载.值, 资源, 档, 占位: 加载.占位, 回退: 加载.值?.userData?.回退 === true })));
  }
  return 缓存.get(键);
}

export function 清空人物缓存() {
  缓存.clear();
  动作源 = null;
}
