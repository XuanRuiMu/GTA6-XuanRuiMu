import * as THREE from 'three/webgpu';
import { 近景人物批, 可合批行人, 实例可绘制, 人物实例化参数 } from './人物实例化.js';
import { 行人LOD距离阈值米 } from '../../../shared/domain/行人外观表.js';

const 池容量 = 人物实例化参数.总实例上限;
const 远距 = 行人LOD距离阈值米.远景;
const 影半径 = 0.42;
const 人行道高 = 0.012;
const 车行道高 = 0.22;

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

export class 近景人物池 {
  constructor(scene) {
    this.scene = scene;
    this.批量 = new 近景人物批(scene);
    void this.批量.准备();
    this.候选 = [];
    this.男表 = [];
    this.女表 = [];
    this.相机位置 = new THREE.Vector3();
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
    this.阴影 = new THREE.InstancedMesh(影几何, 影材质, 池容量);
    this.阴影.name = '近景人物影';
    this.阴影.frustumCulled = false;
    this.阴影.renderOrder = 2;
    this.阴影.count = 0;
    scene.add(this.阴影);
  }

  更新(peds, camera, dt) {
    if (!camera) return;
    camera.getWorldPosition(this.相机位置);
    this.候选.length = 0;
    for (const ped of peds) {
      if (!可合批行人(ped)) continue;
      const dx = ped.x - this.相机位置.x, dz = ped.z - this.相机位置.z;
      const 距离 = Math.hypot(dx, dz);
      if (!实例可绘制(距离) || 距离 > 远距) continue;
      ped._真实距离 = 距离;
      this.候选.push(ped);
    }
    this.候选.sort((甲, 乙) => 甲._真实距离 - 乙._真实距离);
    this.男表.length = 0;
    this.女表.length = 0;
    let 影数 = 0;
    for (const ped of this.候选) {
      if (影数 >= 池容量) break;
      const 地面 = ped.node ? 人行道高 : 车行道高;
      (ped.rig.female ? this.女表 : this.男表).push({ 行人: ped, 地面 });
      this._影位置.set(ped.x, 地面 + 0.02, ped.z);
      this._影矩阵.compose(this._影位置, this._影四元, this._影缩放);
      this.阴影.setMatrixAt(影数++, this._影矩阵);
    }
    this.阴影.count = 影数;
    if (影数) this.阴影.instanceMatrix.needsUpdate = true;
    this.批量.更新(this.男表, this.女表, dt);
  }

  统计() {
    return this.批量.统计();
  }

  清理() {
    this.批量.清理();
    this.阴影.count = 0;
    this.候选.length = 0;
    this.男表.length = 0;
    this.女表.length = 0;
  }
}
