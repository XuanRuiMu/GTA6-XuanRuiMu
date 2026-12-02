import * as THREE from 'three/webgpu';

const 靶纸材质 = new THREE.MeshStandardMaterial({ color: 0xe8e2d4, roughness: 0.9, metalness: 0 });
const 环材质表 = [
  new THREE.MeshBasicMaterial({ color: 0xb2322c }),
  new THREE.MeshBasicMaterial({ color: 0xc9c2b2 }),
  new THREE.MeshBasicMaterial({ color: 0x2b3644 })
];
const 弹孔材质 = new THREE.MeshBasicMaterial({ color: 0x14100c });

export class 射击靶呈现 {
  constructor({ 场景 }) {
    this.场景 = 场景;
    this.组 = new THREE.Group();
    this.组.name = '射击靶呈现';
    场景.add(this.组);
    this.靶视图 = new Map();
    this.弹孔表 = [];
    this.签名 = '';
  }

  同步(玩法) {
    if (!玩法 || 玩法.类型 !== '射击靶') {
      if (this.靶视图.size || this.弹孔表.length) this.清空();
      return;
    }
    const 靶纸表 = Array.isArray(玩法.靶纸) ? 玩法.靶纸 : [];
    const 签名 = JSON.stringify([靶纸表.map(项 => 项.id), (玩法.记录 || []).length]);
    if (签名 === this.签名) return;
    this.签名 = 签名;
    this.建靶纸(靶纸表);
    this.画弹孔(靶纸表, Array.isArray(玩法.记录) ? 玩法.记录 : []);
  }

  建靶纸(靶纸表) {
    for (const [id, 视图] of this.靶视图) {
      if (靶纸表.some(项 => 项.id === id)) continue;
      this.组.remove(视图.根);
      this.靶视图.delete(id);
    }
    for (const 靶纸 of 靶纸表) {
      if (this.靶视图.has(靶纸.id)) continue;
      const 根 = new THREE.Group();
      根.position.set(Number(靶纸.x) || 0, Number(靶纸.y) || 1.4, Number(靶纸.z) || 0);
      根.rotation.y = Number(靶纸.朝向) || 0;
      const 板 = new THREE.Mesh(new THREE.BoxGeometry(靶纸.宽 || 1, 靶纸.高 || 1.4, 0.04), 靶纸材质);
      板.castShadow = true;
      板.receiveShadow = true;
      根.add(板);
      const 半径表 = [0.5, 0.34, 0.18];
      半径表.forEach((半径, 序) => {
        const 环 = new THREE.Mesh(new THREE.CircleGeometry(半径, 32), 环材质表[序 % 环材质表.length]);
        环.position.z = 0.025;
        根.add(环);
      });
      const 靶心 = new THREE.Mesh(new THREE.CircleGeometry(0.05, 20), 环材质表[0]);
      靶心.position.z = 0.028;
      根.add(靶心);
      this.组.add(根);
      this.靶视图.set(靶纸.id, { 根 });
    }
  }

  画弹孔(靶纸表, 记录) {
    for (const 弹孔 of this.弹孔表) this.组.remove(弹孔);
    this.弹孔表 = [];
    for (const 项 of 记录) {
      if (!项 || typeof 项.靶纸id !== 'string' || !(Number(项.环数) > 0)) continue;
      const 靶纸 = 靶纸表.find(候选 => 候选.id === 项.靶纸id);
      if (!靶纸) continue;
      const 孔 = new THREE.Mesh(new THREE.CircleGeometry(0.022, 10), 弹孔材质);
      孔.position.set(
        (Number(靶纸.x) || 0) + (Number(项.u) || 0) * Math.cos(Number(靶纸.朝向) || 0),
        (Number(靶纸.y) || 1.4) + (Number(项.v) || 0),
        (Number(靶纸.z) || 0) - (Number(项.u) || 0) * Math.sin(Number(靶纸.朝向) || 0) + 0.03
      );
      this.组.add(孔);
      this.弹孔表.push(孔);
    }
  }

  清空() {
    for (const [, 视图] of this.靶视图) this.组.remove(视图.根);
    this.靶视图.clear();
    for (const 弹孔 of this.弹孔表) this.组.remove(弹孔);
    this.弹孔表 = [];
    this.签名 = '';
  }
}
