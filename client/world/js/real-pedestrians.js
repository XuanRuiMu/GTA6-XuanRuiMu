import * as THREE from 'three/webgpu';
import { 读取人群资源, 准备人物模型 } from './character-assets.js';

const 池容量 = 48;
const 远距 = 120;

class 人物槽 {
  constructor(scene) {
    this.root = new THREE.Group();
    this.root.visible = false;
    this.root.name = '近景真实人物';
    this.mixer = null;
    this.actions = new Map();
    this.current = '';
    this.character = '';
    this.busy = false;
    scene.add(this.root);
  }

  async 设置(character) {
    if (this.character === character) return true;
    this.character = character;
    this.root.clear();
    this.root.visible = false;
    this.mixer = null;
    this.actions.clear();
    const { gltf } = await 读取人群资源(character);
    if (this.character !== character) return false;
    const model = 准备人物模型(gltf.scene);
    this.root.add(model);
    this.mixer = new THREE.AnimationMixer(model);
    for (const clip of gltf.animations) this.actions.set(clip.name.toLowerCase(), this.mixer.clipAction(clip));
    this.播放('idle');
    return true;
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
    this.character = '';
  }
}

export class 近景人物池 {
  constructor(scene) {
    this.scene = scene;
    this.地图 = new Map();
    this.候选 = [];
    this.槽 = Array.from({ length: 池容量 }, () => new 人物槽(scene));
    this.相机位置 = new THREE.Vector3();
  }

  async 创建(ped) {
    const slot = this.槽.find(item => !item.busy);
    if (!slot) return null;
    slot.busy = true;
    try {
      const ok = await slot.设置(ped.rig.female ? 'lucia' : 'jason');
      if (!ok) slot.busy = false;
      return ok ? slot : null;
    } catch {
      slot.busy = false;
      return null;
    }
  }

  更新(peds, camera, dt) {
    if (!camera) return;
    camera.getWorldPosition(this.相机位置);
    this.候选.length = 0;
    for (const ped of peds) {
      if (!ped.placed || ped.fall) continue;
      const dx = ped.x - this.相机位置.x, dz = ped.z - this.相机位置.z;
      const distance = Math.hypot(dx, dz);
      if (distance <= 远距) this.候选.push({ ped, distance });
    }
    this.候选.sort((a, b) => a.distance - b.distance);
    const active = new Set(this.候选.slice(0, 池容量).map(item => item.ped));
    for (const [ped, slot] of this.地图) {
      if (active.has(ped)) continue;
      slot.root.visible = false;
      slot.busy = false;
      slot.播放('idle');
      this.地图.delete(ped);
    }
    for (const { ped, distance } of this.候选.slice(0, 池容量)) {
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
      const speed = Math.hypot(ped.rig.vx || 0, ped.rig.vz || 0);
      slot.root.position.set(ped.x, ped.node ? 0.012 : 0.22, ped.z);
      slot.root.rotation.y = ped.rig.yaw || 0;
      slot.root.visible = distance < 远距;
      slot.播放(speed > 1.5 ? 'run' : speed > 0.04 ? 'walk' : 'idle');
      slot.mixer.update(Math.min(dt, 0.08));
    }
  }

  清理() {
    for (const slot of this.槽) slot.停止();
    this.地图.clear();
  }
}
