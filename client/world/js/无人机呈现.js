import * as THREE from 'three/webgpu';

const 环材质 = new THREE.MeshBasicMaterial({ color: 0x75ffd1, transparent: true, opacity: 0.85 });
const 下一环材质 = new THREE.MeshBasicMaterial({ color: 0xffd166, transparent: true, opacity: 0.95 });
const 机身材质 = new THREE.MeshStandardMaterial({ color: 0x2a2f38, roughness: 0.5, metalness: 0.4 });
const 桨叶材质 = new THREE.MeshBasicMaterial({ color: 0x9ad7ff, transparent: true, opacity: 0.55 });

export class 无人机呈现 {
  constructor({ 场景 }) {
    this.场景 = 场景;
    this.组 = new THREE.Group();
    this.组.name = '无人机呈现';
    场景.add(this.组);
    this.环视图 = new Map();
    this.无人机 = null;
    this.当前 = null;
    this.签名 = '';
  }

  同步(玩法) {
    if (!玩法 || 玩法.类型 !== '无人机') {
      if (this.当前) this.清空();
      return;
    }
    this.当前 = 玩法;
    const 环表 = Array.isArray(玩法.环表) ? 玩法.环表 : [];
    const 下一个 = 玩法.下一个环 && typeof 玩法.下一个环 === 'object' ? 玩法.下一个环 : null;
    const 签名 = JSON.stringify([环表.map(项 => 项.id), 下一个?.id ?? null, 玩法.无人机]);
    if (签名 === this.签名) return;
    this.签名 = 签名;
    this.建环(环表, 下一个?.id ?? null);
    this.摆无人机(玩法.无人机);
  }

  建环(环表, 下一环id) {
    for (const [id, 视图] of this.环视图) {
      if (环表.some(项 => 项.id === id)) continue;
      this.组.remove(视图);
      this.环视图.delete(id);
    }
    for (const 环 of 环表) {
      let 视图 = this.环视图.get(环.id);
      if (!视图) {
        视图 = new THREE.Mesh(new THREE.TorusGeometry(Number(环.半径) || 3, 0.16, 8, 40), 环材质);
        视图.name = `无人机环:${环.id}`;
        this.组.add(视图);
        this.环视图.set(环.id, 视图);
      }
      视图.material = 环.id === 下一环id ? 下一环材质 : 环材质;
      视图.position.set(Number(环.x) || 0, Number(环.y) || 0, Number(环.z) || 0);
      视图.rotation.set(Math.PI / 2, Number(环.朝向) || 0, 0);
    }
  }

  摆无人机(位置) {
    if (!位置 || typeof 位置 !== 'object') return;
    if (!this.无人机) {
      const 组 = new THREE.Group();
      const 机身 = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.22, 0.6), 机身材质);
      组.add(机身);
      for (const [dx, dz] of [[0.34, 0.34], [-0.34, 0.34], [0.34, -0.34], [-0.34, -0.34]]) {
        const 桨 = new THREE.Mesh(new THREE.CircleGeometry(0.26, 12), 桨叶材质);
        桨.rotation.x = -Math.PI / 2;
        桨.position.set(dx, 0.14, dz);
        组.add(桨);
      }
      组.name = '无人机';
      this.组.add(组);
      this.无人机 = 组;
    }
    this.无人机.position.set(Number(位置.x) || 0, Number(位置.y) || 0, Number(位置.z) || 0);
  }

  追随目标() {
    if (!this.当前 || !this.当前.无人机) return null;
    const 位置 = this.当前.无人机;
    return { x: Number(位置.x) || 0, y: Number(位置.y) || 0, z: Number(位置.z) || 0, 朝向: Number(this.当前.朝向) || 0 };
  }

  清空() {
    for (const [, 视图] of this.环视图) this.组.remove(视图);
    this.环视图.clear();
    if (this.无人机) {
      this.组.remove(this.无人机);
      this.无人机 = null;
    }
    this.当前 = null;
    this.签名 = '';
  }
}
