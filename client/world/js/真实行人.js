import * as THREE from 'three/webgpu';
import { 读取人群资源, 准备人物模型 } from './人物资源.js';
import { 行人LOD距离阈值米 } from '../../../shared/domain/行人外观表.js';

const 每角色槽数 = 24;
const 远距 = 行人LOD距离阈值米.远景;
const 影半径 = 0.42;

let _影贴图 = null;
function 取影贴图() {
  if (_影贴图 || typeof document === 'undefined') return _影贴图;
  const 画布 = document.createElement('canvas');
  画布.width = 画布.height = 64;
  const 笔 = 画布.getContext('2d');
  if (!笔) return null;
  const 渐变 = 笔.createRadialGradient(32, 32, 2, 32, 32, 32);
  渐变.addColorStop(0, 'rgba(0,0,0,0.55)');
  渐变.addColorStop(0.55, 'rgba(0,0,0,0.28)');
  渐变.addColorStop(1, 'rgba(0,0,0,0)');
  笔.fillStyle = 渐变;
  笔.fillRect(0, 0, 64, 64);
  _影贴图 = new THREE.CanvasTexture(画布);
  _影贴图.colorSpace = THREE.SRGBColorSpace;
  return _影贴图;
}

class 人物槽 {
  constructor(scene, character) {
    this.root = new THREE.Group();
    this.root.visible = false;
    this.root.name = '近景真实人物';
    this.mixer = null;
    this.actions = new Map();
    this.current = '';
    this.character = character;
    this.busy = false;
    this.就绪 = false;
    this.加载中 = null;
    scene.add(this.root);
  }

  准备() {
    if (this.就绪) return Promise.resolve(true);
    if (this.加载中) return this.加载中;
    this.加载中 = 读取人群资源(this.character).then(({ gltf }) => {
      const model = 准备人物模型(gltf.scene);
      model.traverse((节点) => { if (节点.isMesh) 节点.castShadow = false; });
      this.root.add(model);
      this.mixer = new THREE.AnimationMixer(model);
      for (const clip of gltf.animations) this.actions.set(clip.name.toLowerCase(), this.mixer.clipAction(clip));
      this.播放('idle');
      this.就绪 = true;
      return true;
    }).catch(() => {
      this.加载中 = null;
      return false;
    });
    return this.加载中;
  }

  播放(name) {
    if (!this.mixer || this.current === name) return;
    const next = this.actions.get(name) || this.actions.get('idle') || this.actions.values().next().value;
    if (!next) return;
    const previous = this.actions.get(this.current);
    if (previous && previous !== next) previous.fadeOut(0.16);
    next.reset().fadeIn(0.16).play();
    this.current = name;
  }

  停止() {
    this.mixer?.stopAllAction();
    this.root.clear();
    this.root.visible = false;
    this.mixer = null;
    this.actions.clear();
    this.current = '';
    this.就绪 = false;
    this.加载中 = null;
  }
}

const 按真实距离 = (甲, 乙) => 甲._真实距离 - 乙._真实距离;

export class 近景人物池 {
  constructor(scene) {
    this.scene = scene;
    this.地图 = new Map();
    this.候选 = [];
    this.槽表 = {
      lucia: Array.from({ length: 每角色槽数 }, () => new 人物槽(scene, 'lucia')),
      jason: Array.from({ length: 每角色槽数 }, () => new 人物槽(scene, 'jason'))
    };
    this.槽 = [...this.槽表.lucia, ...this.槽表.jason];
    this.相机位置 = new THREE.Vector3();
    this.帧号 = 1;
    this.视锥 = new THREE.Frustum();
    this.视矩阵 = new THREE.Matrix4();
    this.视球 = new THREE.Sphere(new THREE.Vector3(), 1.6);
    this.可见槽 = 0;
    this._影矩阵 = new THREE.Matrix4();
    this._影位置 = new THREE.Vector3();
    this._影四元 = new THREE.Quaternion();
    this._影缩放 = new THREE.Vector3(影半径, 影半径, 影半径);
    const 贴图 = 取影贴图();
    const 影材质 = new THREE.MeshBasicMaterial({
      map: 贴图,
      color: 0xffffff,
      transparent: true,
      opacity: 0.85,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -2
    });
    const 影几何 = new THREE.PlaneGeometry(2, 2);
    影几何.rotateX(-Math.PI / 2);
    this.阴影 = new THREE.InstancedMesh(影几何, 影材质, this.槽.length);
    this.阴影.name = '近景人物影';
    this.阴影.frustumCulled = false;
    this.阴影.renderOrder = 2;
    this.阴影.count = 0;
    scene.add(this.阴影);
  }

  async 创建(ped) {
    const 角色 = ped.rig.female ? 'lucia' : 'jason';
    const slot = this.槽表[角色].find(item => !item.busy);
    if (!slot) return null;
    slot.busy = true;
    const ok = await slot.准备();
    if (!ok) slot.busy = false;
    return ok ? slot : null;
  }

  更新(peds, camera, dt, 外观远槽 = true) {
    if (!camera) return;
    camera.getWorldPosition(this.相机位置);
    this.视矩阵.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
    this.视锥.setFromProjectionMatrix(this.视矩阵);
    this.候选.length = 0;
    this.帧号 = this.帧号 >= 2147483000 ? 1 : this.帧号 + 1;
    for (const ped of peds) {
      if (!ped.placed || ped.fall) continue;
      const dx = ped.x - this.相机位置.x, dz = ped.z - this.相机位置.z;
      const distance = Math.hypot(dx, dz);
      if (distance > 远距) continue;
      ped._真实距离 = distance;
      ped._真实活跃 = this.帧号;
      this.候选.push(ped);
    }
    this.候选.sort(按真实距离);
    for (const [ped, slot] of this.地图) {
      if (ped._真实活跃 === this.帧号) continue;
      slot.root.visible = false;
      slot.busy = false;
      slot.播放('idle');
      this.地图.delete(ped);
    }
    let 影数 = 0;
    this.可见槽 = 0;
    for (let i = 0; i < this.候选.length && i < this.槽.length; i += 1) {
      const ped = this.候选[i];
      let slot = this.地图.get(ped);
      if (!slot) {
        if (ped._真实人物请求) continue;
        ped._真实人物请求 = true;
        void this.创建(ped).then(result => {
          if (result) {
            result.busy = true;
            this.地图.set(ped, result);
          }
          ped._真实人物请求 = false;
        });
        continue;
      }
      if (!slot.mixer) continue;
      this.视球.center.set(ped.x, 1.05, ped.z);
      const 近距 = ped._真实距离 <= 12;
      const 推进 = 近距 || (this.视锥.intersectsSphere(this.视球) && (外观远槽 || ped._真实距离 <= 45));
      const speed = Math.hypot(ped.rig.vx || 0, ped.rig.vz || 0);
      slot.root.position.set(ped.x, ped.node ? 0.012 : 0.22, ped.z);
      slot.root.rotation.y = ped.rig.yaw || 0;
      slot.root.visible = true;
      if (!推进) continue;
      this.可见槽 += 1;
      const 静态行为 = ped.行为 === '排队' || ped.行为 === '交谈';
      slot.播放(静态行为 ? 'idle' : speed > 1.5 ? 'run' : speed > 0.04 ? 'walk' : 'idle');
      slot.mixer.update(Math.min(dt, 0.08));
      this._影位置.set(ped.x, (ped.node ? 0.012 : 0.22) + 0.02, ped.z);
      this._影矩阵.compose(this._影位置, this._影四元, this._影缩放);
      this.阴影.setMatrixAt(影数++, this._影矩阵);
    }
    this.阴影.count = 影数;
    if (影数) this.阴影.instanceMatrix.needsUpdate = true;
  }

  清理() {
    for (const slot of this.槽) slot.停止();
    this.地图.clear();
    this.阴影.count = 0;
  }
}
