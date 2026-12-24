import * as THREE from 'three/webgpu';
import { attribute } from 'three/tsl';
import { 收藏注册表 } from '../../../shared/domain/收藏领域.js';
import { 取收藏外观 } from '../../../shared/domain/收藏世界表现.js';

const 可见距离米 = 240;
const 收集半径米 = 5;

const 物件材质 = new THREE.MeshStandardNodeMaterial({ vertexColors: true, roughness: 0.42, metalness: 0.18 });
物件材质.name = '收藏物件';
物件材质.emissiveNode = attribute('color', 'vec3').mul(0.55);

const 光环材质 = new THREE.MeshBasicMaterial({
  vertexColors: true,
  transparent: true,
  opacity: 0.42,
  side: THREE.DoubleSide,
  depthWrite: false,
  blending: THREE.AdditiveBlending
});
光环材质.name = '收藏光环';

function 涂色(几何, 颜色) {
  const 色 = new THREE.Color(颜色);
  const 数 = 几何.attributes.position.count;
  const 数据 = new Float32Array(数 * 3);
  for (let i = 0; i < 数; i++) {
    数据[i * 3] = 色.r;
    数据[i * 3 + 1] = 色.g;
    数据[i * 3 + 2] = 色.b;
  }
  几何.setAttribute('color', new THREE.BufferAttribute(数据, 3));
  return 几何;
}

function 建物件(外观, 材质) {
  const 物 = new THREE.Group();
  const [宽, 高, 深] = 外观.尺寸;
  const 涂 = (几何) => 涂色(几何, 外观.颜色);
  if (外观.形状 === '卡片') {
    const 网格 = new THREE.Mesh(涂(new THREE.BoxGeometry(宽, 高, 深)), 材质);
    网格.name = '卡片';
    物.add(网格);
  } else if (外观.形状 === '书本') {
    const 网格 = new THREE.Mesh(涂(new THREE.BoxGeometry(宽, 高, 深)), 材质);
    网格.name = '书本';
    物.add(网格);
    const 书脊 = new THREE.Mesh(涂(new THREE.BoxGeometry(宽 * 0.16, 高 * 1.02, 深 * 1.06)), 材质);
    书脊.name = '书脊';
    书脊.position.x = -宽 * 0.42;
    物.add(书脊);
  } else if (外观.形状 === '石台') {
    const 台面 = new THREE.Mesh(涂(new THREE.CylinderGeometry(宽 * 0.5, 宽 * 0.56, 高, 20)), 材质);
    台面.name = '石台';
    台面.position.y = 高 * 0.5;
    物.add(台面);
    const 环 = new THREE.Mesh(涂(new THREE.TorusGeometry(宽 * 0.36, 0.035, 8, 28)), 材质);
    环.name = '石环';
    环.rotation.x = Math.PI * 0.5;
    环.position.y = 高 * 0.5 + 0.02;
    物.add(环);
  } else if (外观.形状 === '观察牌') {
    const 牌 = new THREE.Mesh(涂(new THREE.BoxGeometry(宽, 高 * 0.52, 深)), 材质);
    牌.name = '观察牌';
    牌.position.y = 高 * 0.74;
    物.add(牌);
    const 柱 = new THREE.Mesh(涂(new THREE.CylinderGeometry(0.045, 0.055, 高 * 0.74, 8)), 材质);
    柱.name = '观察柱';
    柱.position.y = 高 * 0.37 - 高 * 0.5;
    物.add(柱);
  } else {
    const 身 = new THREE.Mesh(涂(new THREE.SphereGeometry(深 * 0.5, 14, 10)), 材质);
    身.name = '火烈鸟身';
    身.scale.set(1.5, 0.9, 1);
    身.position.y = -高 * 0.28;
    物.add(身);
    const 颈 = new THREE.Mesh(涂(new THREE.CylinderGeometry(0.035, 0.045, 高 * 0.52, 8)), 材质);
    颈.name = '火烈鸟颈';
    颈.position.set(深 * 0.36, -高 * 0.06, 0);
    颈.rotation.z = -0.22;
    物.add(颈);
    const 头 = new THREE.Mesh(涂(new THREE.SphereGeometry(0.075, 12, 10)), 材质);
    头.name = '火烈鸟头';
    头.position.set(深 * 0.44, 高 * 0.2, 0);
    物.add(头);
    for (const 侧 of [-1, 1]) {
      const 腿 = new THREE.Mesh(涂(new THREE.CylinderGeometry(0.02, 0.02, 高 * 0.36, 6)), 材质);
      腿.name = `火烈鸟腿${侧 > 0 ? '右' : '左'}`;
      腿.position.set(0, -高 * 0.46, 侧 * 深 * 0.16);
      物.add(腿);
    }
  }
  return 物;
}

export function 实体落点(条目, 地面高度) {
  const 高 = Number.isFinite(地面高度) ? Number(地面高度) : 0;
  const 外观 = 取收藏外观(条目);
  return { x: 条目.x, y: 高 + 外观.悬浮米, z: 条目.z };
}

export function 建收藏实体(条目, 取地面高度) {
  const 外观 = 取收藏外观(条目);
  const 材质 = 物件材质;
  const 组 = new THREE.Group();
  组.name = `收藏物:${条目.id}`;
  组.userData.条目id = 条目.id;
  const 物 = 建物件(外观, 材质);
  组.add(物);
  const 光环 = new THREE.Mesh(涂色(new THREE.RingGeometry(外观.光环半径 * 0.62, 外观.光环半径, 30), 外观.颜色), 光环材质);
  光环.name = '收藏光环';
  光环.rotation.x = -Math.PI * 0.5;
  光环.position.y = -外观.悬浮米 + 0.05;
  组.add(光环);
  const 落点 = 实体落点(条目, 取地面高度(条目.x, 条目.z));
  组.position.set(落点.x, 落点.y, 落点.z);
  组.updateMatrix();
  return { 组, 物, 光环, 外观, 基准Y: 落点.y, 材质 };
}

export class 收藏实体 {
  constructor({ 场景, 取地面高度 }) {
    this.场景 = 场景;
    this.组 = new THREE.Group();
    this.组.name = '收藏实体';
    this.条目 = new Map();
    this.已收集 = new Set();
    this.时间 = 0;
    for (const 条目 of 收藏注册表) {
      const 实体 = 建收藏实体(条目, 取地面高度);
      this.组.add(实体.组);
      this.条目.set(条目.id, { 条目, ...实体 });
    }
    场景.add(this.组);
    this.组.updateMatrixWorld(true);
  }

  取实体(条目id) {
    return this.条目.get(条目id) || null;
  }

  可见条目id() {
    return [...this.条目.values()].filter(项 => 项.组.visible).map(项 => 项.条目.id);
  }

  可视可见数() {
    let 数 = 0;
    for (const 项 of this.条目.values()) if (项.组.visible) 数 += 1;
    return 数;
  }

  刷新(已收集) {
    this.已收集 = new Set(Array.isArray(已收集) ? 已收集 : [...(已收集 || [])]);
    for (const 项 of this.条目.values()) 项.组.visible = !this.已收集.has(项.条目.id);
  }

  每帧(dt, 位置) {
    const 步长 = Number.isFinite(dt) ? Math.min(Math.max(dt, 0), 0.2) : 0;
    this.时间 += 步长;
    const 玩家 = 位置 && Number.isFinite(位置.x) && Number.isFinite(位置.z) ? 位置 : null;
    let 有变化 = false;
    for (const 项 of this.条目.values()) {
      if (!项.组.visible) continue;
      const 距离 = 玩家 ? Math.hypot(项.组.position.x - 玩家.x, 项.组.position.z - 玩家.z) : 0;
      const 近 = 距离 <= 可见距离米;
      if (项.物.visible !== 近) { 项.物.visible = 近; 项.光环.visible = 近; }
      if (!近) continue;
      项.物.rotation.y += 步长 * 项.外观.自转速度;
      项.组.position.y = 项.基准Y + Math.sin(this.时间 * 1.6 + 项.条目.x * 0.05) * 0.1;
      const 缩放 = 1 + Math.sin(this.时间 * 2.4 + 项.条目.z * 0.03) * 0.08;
      项.光环.scale.setScalar(缩放);
      项.光环.rotation.z += 步长 * 0.6;
      项.组.updateMatrixWorld(true);
      有变化 = true;
    }
    return 有变化;
  }

  销毁() {
    this.场景?.remove(this.组);
    for (const 项 of this.条目.values()) {
      项.物.traverse(对象 => { if (对象.isMesh) 对象.geometry?.dispose?.(); });
      项.光环.geometry?.dispose?.();
    }
    物件材质.dispose?.();
    光环材质.dispose?.();
    this.条目.clear();
  }
}

export const 收藏实体数 = 收藏注册表.length;
export const 收藏实体收集半径 = 收集半径米;
