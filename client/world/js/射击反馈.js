import * as THREE from 'three/webgpu';
import { 开枪默认, 受击抖动 } from '../../../shared/domain/手感参数.js';

const 光斑尺寸 = 128;
const 弹孔上限 = 64;
const 弹孔寿命 = 30;
const 命中标记时长 = 0.18;

function 生成光斑贴图() {
  const 画布 = document.createElement('canvas');
  画布.width = 画布.height = 光斑尺寸;
  const 画笔 = 画布.getContext('2d');
  if (!画笔) return null;
  const 渐变 = 画笔.createRadialGradient(光斑尺寸 / 2, 光斑尺寸 / 2, 0, 光斑尺寸 / 2, 光斑尺寸 / 2, 光斑尺寸 / 2);
  渐变.addColorStop(0, 'rgba(255,255,236,1)');
  渐变.addColorStop(0.28, 'rgba(255,214,120,0.95)');
  渐变.addColorStop(0.62, 'rgba(255,132,32,0.42)');
  渐变.addColorStop(1, 'rgba(255,96,0,0)');
  画笔.fillStyle = 渐变;
  画笔.fillRect(0, 0, 光斑尺寸, 光斑尺寸);
  const 贴图 = new THREE.CanvasTexture(画布);
  贴图.colorSpace = THREE.SRGBColorSpace;
  return 贴图;
}

function 生成弹孔贴图() {
  const 画布 = document.createElement('canvas');
  画布.width = 画布.height = 64;
  const 画笔 = 画布.getContext('2d');
  if (!画笔) return null;
  const 渐变 = 画笔.createRadialGradient(32, 32, 0, 32, 32, 30);
  渐变.addColorStop(0, 'rgba(6,6,6,0.96)');
  渐变.addColorStop(0.42, 'rgba(18,16,14,0.9)');
  渐变.addColorStop(0.66, 'rgba(52,46,40,0.55)');
  渐变.addColorStop(1, 'rgba(70,62,54,0)');
  画笔.fillStyle = 渐变;
  画笔.beginPath();
  画笔.arc(32, 32, 30, 0, Math.PI * 2);
  画笔.fill();
  const 贴图 = new THREE.CanvasTexture(画布);
  贴图.colorSpace = THREE.SRGBColorSpace;
  return 贴图;
}

function 生成命中标记() {
  const 层 = document.createElement('div');
  层.id = '命中标记';
  层.setAttribute('aria-hidden', 'true');
  层.style.cssText = 'position:fixed;left:50%;top:50%;width:34px;height:34px;margin:-17px 0 0 -17px;pointer-events:none;opacity:0;z-index:10;';
  const 线 = [
    'left:0;top:12px;width:9px;height:2px;transform:rotate(45deg);transform-origin:right center;',
    'right:0;top:12px;width:9px;height:2px;transform:rotate(-45deg);transform-origin:left center;',
    'left:0;bottom:12px;width:9px;height:2px;transform:rotate(-45deg);transform-origin:right center;',
    'right:0;bottom:12px;width:9px;height:2px;transform:rotate(45deg);transform-origin:left center;'
  ];
  for (const 样式 of 线) {
    const 段 = document.createElement('span');
    段.style.cssText = 'position:absolute;background:#f5f2ea;box-shadow:0 0 3px rgba(0,0,0,0.8);' + 样式;
    层.appendChild(段);
  }
  document.body.appendChild(层);
  return 层;
}

function 生成红边图层() {
  const 层 = document.createElement('div');
  层.id = '受击红边';
  层.setAttribute('aria-hidden', 'true');
  层.style.cssText = 'position:fixed;inset:0;pointer-events:none;opacity:0;z-index:9;background:radial-gradient(ellipse at center,rgba(150,8,8,0) 42%,rgba(150,8,8,0.16) 66%,rgba(186,16,16,0.82) 100%);transition:none;';
  document.body.appendChild(层);
  return 层;
}

class 射击反馈 {
  constructor({ 场景, 相机系统, 控制器, 音频, 敌人表 }) {
    this.场景 = 场景;
    this.相机系统 = 相机系统;
    this.控制器 = 控制器;
    this.音频 = 音频;
    this.敌人表 = 敌人表;
    this.组 = new THREE.Group();
    this.组.name = '射击反馈';
    场景.add(this.组);
    const 贴图 = 生成光斑贴图();
    this.火光 = [];
    for (let i = 0; i < 4; i++) {
      const 精灵 = new THREE.Sprite(new THREE.SpriteMaterial({ map: 贴图, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: 0, color: 0xffe3a8 }));
      精灵.scale.setScalar(0.001);
      精灵.visible = false;
      this.组.add(精灵);
      this.火光.push({ 精灵, 起始: -1, 时长: 0, 基准: 0.4 });
    }
    this.闪光 = new THREE.PointLight(0xffc06a, 0, 16, 2);
    this.闪光.position.set(0, -100, 0);
    this.组.add(this.闪光);
    this.火光起始 = -1;
    this.火光时长 = 0.06;
    this.火花 = [];
    for (let i = 0; i < 14; i++) {
      const 精灵 = new THREE.Sprite(new THREE.SpriteMaterial({ map: 贴图, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: 0, color: 0xffb066 }));
      精灵.scale.setScalar(0.001);
      精灵.visible = false;
      this.组.add(精灵);
      this.火花.push({ 精灵, 起始: -1, 时长: 0, 速度: new THREE.Vector3(), 原点: new THREE.Vector3() });
    }
    this.弹孔 = [];
    const 弹孔贴图 = 生成弹孔贴图();
    for (let i = 0; i < 弹孔上限; i++) {
      const 精灵 = new THREE.Sprite(new THREE.SpriteMaterial({ map: 弹孔贴图, transparent: true, depthWrite: false, opacity: 0, color: 0xffffff }));
      精灵.scale.setScalar(0.13);
      精灵.visible = false;
      精灵.renderOrder = 2;
      this.组.add(精灵);
      this.弹孔.push({ 精灵, 起始: -1 });
    }
    this.弹孔序号 = 0;
    this.命中标记图 = null;
    this.命中标记起始 = -1;
    const 弹壳材质 = new THREE.MeshStandardMaterial({ color: 0xc9a227, metalness: 0.92, roughness: 0.34, emissive: 0x2a1a00 });
    const 弹壳几何 = new THREE.CylinderGeometry(0.011, 0.013, 0.052, 6);
    this.弹壳 = [];
    for (let i = 0; i < 10; i++) {
      const 网格 = new THREE.Mesh(弹壳几何, 弹壳材质);
      网格.visible = false;
      网格.frustumCulled = true;
      this.组.add(网格);
      this.弹壳.push({ 网格, 速度: new THREE.Vector3(), 角速: new THREE.Vector3(), 起始: -1, 存活: 0, 落地: 0 });
    }
    this.弹壳序号 = 0;
    this.时钟 = 0;
    this.红边 = null;
    this.红边起始 = -1;
    this.临时点 = new THREE.Vector3();
    this.临时方向 = new THREE.Vector3();
    this.命中点 = new THREE.Vector3();
  }

  开火(实体) {
    if (!实体?.position) return;
    const 朝向 = Number.isFinite(实体.heading) ? 实体.heading : 0;
    const 前 = this.临时方向.set(Math.sin(朝向), 0, Math.cos(朝向));
    const 右 = this.临时点.set(Math.cos(朝向), 0, -Math.sin(朝向));
    const 枪口 = new THREE.Vector3(
      实体.position.x + 前.x * 0.72 + 右.x * 0.22,
      实体.position.y + (实体.type === 'car' ? 1.05 : 1.38),
      实体.position.z + 前.z * 0.72 + 右.z * 0.22
    );
    this.点火光(枪口);
    this.抛弹壳(枪口, 前, 右);
    this.音频?.弹壳(枪口);
    this.相机系统?.震动(开枪默认.抖动峰值, 开枪默认.抖动秒);
  }

  落点(点, 命中) {
    if (!点 || ![点.x, 点.y, 点.z].every(Number.isFinite)) return;
    this.命中火花(点);
    if (命中 === '掩体' || 命中 === '地面' || 命中 === '载具' || 命中 === '空') this.留弹孔(点);
  }

  留弹孔(点) {
    const 槽 = this.弹孔[this.弹孔序号++ % this.弹孔.length];
    槽.精灵.position.set(点.x, 点.y, 点.z);
    槽.精灵.material.opacity = 0.92;
    槽.精灵.visible = true;
    槽.精灵.scale.setScalar(0.11 + Math.random() * 0.03);
    槽.起始 = this.时钟;
  }

  命中标记(目标类型) {
    if (!this.命中标记图) this.命中标记图 = 生成命中标记();
    if (!this.命中标记图) return;
    const 致命 = 目标类型 === '玩家' || 目标类型 === '警察' || 目标类型 === '敌人';
    for (const 段 of this.命中标记图.children) 段.style.background = 致命 ? '#f5f2ea' : '#b8b2a4';
    this.命中标记图.style.opacity = '1';
    this.命中标记起始 = this.时钟;
  }

  点火光(位置) {
    const 空闲 = this.火光.find(槽 => 槽.起始 < 0) ?? this.火光[0];
    空闲.精灵.position.copy(位置);
    空闲.精灵.scale.setScalar(0.42 + Math.random() * 0.2);
    空闲.精灵.material.opacity = 1;
    空闲.精灵.material.rotation = Math.random() * Math.PI;
    空闲.精灵.visible = true;
    空闲.起始 = this.时钟;
    空闲.时长 = 开枪默认.火光秒;
    this.闪光.position.copy(位置);
    this.闪光.intensity = 95;
    this.火光起始 = this.时钟;
    this.火光时长 = 开枪默认.火光秒;
  }

  抛弹壳(枪口, 前, 右) {
    const 槽 = this.弹壳[this.弹壳序号++ % this.弹壳.length];
    槽.网格.position.copy(枪口);
    槽.网格.visible = true;
    槽.速度.set(
      右.x * (2.0 + Math.random() * 0.9) + 前.x * 0.5,
      2.1 + Math.random() * 0.7,
      右.z * (2.0 + Math.random() * 0.9) + 前.z * 0.5
    );
    槽.角速.set(Math.random() * 26 - 13, Math.random() * 26 - 13, Math.random() * 26 - 13);
    槽.起始 = this.时钟;
    槽.存活 = 开枪默认.弹壳寿命;
    槽.落地 = 0;
  }

  命中火花(位置) {
    if (!位置) return;
    const 原点 = this.命中点.set(位置.x, 位置.y, 位置.z);
    let 发出 = 0;
    for (const 槽 of this.火花) {
      if (发出 >= 7) break;
      if (槽.起始 >= 0 && this.时钟 - 槽.起始 < 槽.时长) continue;
      槽.原点.copy(原点);
      槽.精灵.position.copy(原点);
      槽.精灵.visible = true;
      槽.精灵.material.opacity = 1;
      槽.精灵.scale.setScalar(0.16 + Math.random() * 0.16);
      槽.速度.set(Math.random() * 4 - 2, 1.2 + Math.random() * 3.4, Math.random() * 4 - 2);
      槽.起始 = this.时钟;
      槽.时长 = 0.22 + Math.random() * 0.16;
      发出++;
    }
  }

  受击() {
    if (!this.红边) this.红边 = 生成红边图层();
    this.红边起始 = this.时钟;
    this.相机系统?.震动(受击抖动.抖动峰值, 受击抖动.抖动秒);
  }

  每帧(dt) {
    this.时钟 += dt;
    for (const 槽 of this.火光) {
      if (槽.起始 < 0) continue;
      const 过 = this.时钟 - 槽.起始;
      if (过 >= 槽.时长) {
        槽.精灵.visible = false;
        槽.起始 = -1;
        continue;
      }
      槽.精灵.material.opacity = 1 - 过 / 槽.时长;
      槽.精灵.scale.setScalar(槽.基准 * (1 - 过 / 槽.时长 * 0.45));
    }
    if (this.火光起始 >= 0) {
      const 过 = this.时钟 - this.火光起始;
      if (过 >= this.火光时长) {
        this.闪光.intensity = 0;
        this.闪光.position.set(0, -100, 0);
        this.火光起始 = -1;
      } else {
        const 比例 = 1 - 过 / this.火光时长;
        this.闪光.intensity = 95 * 比例 * 比例;
      }
    }
    for (const 槽 of this.火花) {
      if (槽.起始 < 0) continue;
      const 过 = this.时钟 - 槽.起始;
      if (过 >= 槽.时长) {
        槽.精灵.visible = false;
        槽.起始 = -1;
        continue;
      }
      槽.速度.y -= 9.8 * dt;
      槽.精灵.position.addScaledVector(槽.速度, dt);
      槽.精灵.material.opacity = 1 - 过 / 槽.时长;
    }
    for (const 槽 of this.弹壳) {
      if (槽.起始 < 0) continue;
      const 过 = this.时钟 - 槽.起始;
      if (过 >= 槽.存活) {
        槽.网格.visible = false;
        槽.起始 = -1;
        continue;
      }
      if (槽.落地 > 0.28) {
        槽.速度.multiplyScalar(1 - Math.min(1, dt * 6));
        槽.角速.multiplyScalar(1 - Math.min(1, dt * 6));
      }
      槽.速度.y -= 9.8 * dt;
      槽.网格.position.addScaledVector(槽.速度, dt);
      槽.网格.rotation.x += 槽.角速.x * dt;
      槽.网格.rotation.y += 槽.角速.y * dt;
      槽.网格.rotation.z += 槽.角速.z * dt;
      const 地面 = 槽.地面;
      if (槽.网格.position.y <= 地面 + 0.03) {
        槽.网格.position.y = 地面 + 0.03;
        if (槽.速度.y < 0) 槽.速度.y = -槽.速度.y * 0.34;
        槽.速度.x *= 0.62;
        槽.速度.z *= 0.62;
        槽.角速.multiplyScalar(0.5);
        槽.落地 += dt;
      }
      槽.网格.visible = 过 < 槽.存活 - 0.02 * 槽.存活;
    }
    for (const 槽 of this.弹孔) {
      if (槽.起始 < 0) continue;
      const 过 = this.时钟 - 槽.起始;
      if (过 >= 弹孔寿命) {
        槽.精灵.visible = false;
        槽.起始 = -1;
        continue;
      }
      if (过 > 弹孔寿命 - 3) 槽.精灵.material.opacity = 0.92 * (弹孔寿命 - 过) / 3;
    }
    if (this.命中标记图 && this.命中标记起始 >= 0) {
      const 过 = this.时钟 - this.命中标记起始;
      if (过 >= 命中标记时长) {
        this.命中标记图.style.opacity = '0';
        this.命中标记起始 = -1;
      } else {
        this.命中标记图.style.opacity = String(1 - 过 / 命中标记时长);
      }
    }
    if (this.红边) {
      if (this.红边起始 < 0) {
        if (this.红边.style.opacity !== '0') this.红边.style.opacity = '0';
      } else {
        const 过 = this.时钟 - this.红边起始;
        const 时长 = 0.34;
        if (过 >= 时长) {
          this.红边.style.opacity = '0';
          this.红边起始 = -1;
        } else {
          this.红边.style.opacity = String(1 - 过 / 时长);
        }
      }
    }
  }

  销毁() {
    this.场景.remove(this.组);
    for (const 槽 of this.火光) 槽.精灵.material.dispose();
    for (const 槽 of this.火花) 槽.精灵.material.dispose();
    for (const 槽 of this.弹孔) 槽.精灵.material.dispose();
    for (const 槽 of this.弹壳) 槽.网格.geometry.dispose();
    this.组.traverse(节点 => {
      if (节点.isSprite) 节点.material.map?.dispose();
      if (节点.isMaterial) 节点.dispose();
      if (节点.isMesh) 节点.material?.dispose?.();
    });
    this.红边?.remove();
    this.红边 = null;
    this.命中标记图?.remove();
    this.命中标记图 = null;
  }
}

export { 射击反馈 };
