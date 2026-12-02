import * as THREE from 'three/webgpu';
import { 取事件表现 } from '../../../shared/domain/收藏世界表现.js';
import { 日志实例 } from '../../../shared/domain/日志.js';

function 建材质(颜色, 参数 = {}) {
  return new THREE.MeshStandardMaterial({ color: 颜色, roughness: 0.52, metalness: 0.22, ...参数 });
}

function 建发光材质(颜色) {
  return new THREE.MeshStandardMaterial({ color: 颜色, emissive: 颜色, emissiveIntensity: 1.6, roughness: 0.6 });
}

function 建人形(材质, 高度 = 1.7) {
  const 人 = new THREE.Group();
  const 躯干 = new THREE.Mesh(new THREE.CapsuleGeometry(高度 * 0.13, 高度 * 0.42, 4, 8), 材质);
  躯干.name = '躯干';
  躯干.position.y = 高度 * 0.62;
  人.add(躯干);
  const 头 = new THREE.Mesh(new THREE.SphereGeometry(高度 * 0.1, 12, 10), 材质);
  头.name = '头';
  头.position.y = 高度 * 0.92;
  人.add(头);
  const 手臂 = [];
  for (const 侧 of [-1, 1]) {
    const 臂 = new THREE.Mesh(new THREE.CapsuleGeometry(高度 * 0.042, 高度 * 0.3, 3, 6), 材质);
    臂.name = `手臂${侧 > 0 ? '右' : '左'}`;
    臂.position.set(侧 * 高度 * 0.17, 高度 * 0.66, 0);
    臂.rotation.z = 侧 * 0.16;
    人.add(臂);
    手臂.push(臂);
  }
  人.userData.手臂 = 手臂;
  return 人;
}

function 建车轮组(材质, 长, 宽, 半径 = 0.36) {
  const 组 = new THREE.Group();
  const 几何 = new THREE.CylinderGeometry(半径, 半径, 0.24, 12);
  for (const 纵 of [-1, 1]) {
    for (const 横 of [-1, 1]) {
      const 轮 = new THREE.Mesh(几何, 材质);
      轮.name = '车轮';
      轮.rotation.z = Math.PI * 0.5;
      轮.position.set(横 * 宽 * 0.5, 半径, 纵 * 长 * 0.32);
      组.add(轮);
    }
  }
  return 组;
}

function 建救护车() {
  const 组 = new THREE.Group();
  const 车身 = 建材质(0xf2f4f6, { metalness: 0.3 });
  const 红条 = 建材质(0xd83a45);
  const 玻璃 = 建材质(0x223244, { metalness: 0.6, roughness: 0.2 });
  const 厢体 = new THREE.Mesh(new THREE.BoxGeometry(2.2, 1.7, 4.6), 车身);
  厢体.name = '救护车车厢';
  厢体.position.y = 1.35;
  组.add(厢体);
  const 驾驶室 = new THREE.Mesh(new THREE.BoxGeometry(2.05, 1.05, 1.5), 车身);
  驾驶室.name = '救护车驾驶室';
  驾驶室.position.set(0, 1.0, 3.0);
  组.add(驾驶室);
  const 前挡 = new THREE.Mesh(new THREE.BoxGeometry(1.85, 0.66, 0.08), 玻璃);
  前挡.name = '救护车前挡';
  前挡.position.set(0, 1.24, 3.76);
  组.add(前挡);
  for (const 侧 of [-1, 1]) {
    const 条 = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.22, 4.4), 红条);
    条.name = '救护车红条';
    条.position.set(侧 * 1.11, 1.15, 0);
    组.add(条);
  }
  const 灯座 = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.14, 0.5), 建材质(0x2a2f36));
  灯座.name = '救护车灯座';
  灯座.position.y = 2.28;
  组.add(灯座);
  const 红灯光 = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.18, 0.4), 建发光材质(0xff2e46));
  红灯光.name = '警灯红';
  红灯光.position.set(-0.42, 2.4, 0);
  组.add(红灯光);
  const 蓝灯光 = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.18, 0.4), 建发光材质(0x3fa8ff));
  蓝灯光.name = '警灯蓝';
  蓝灯光.position.set(0.42, 2.4, 0);
  组.add(蓝灯光);
  组.add(建车轮组(建材质(0x1a1c20, { metalness: 0.1, roughness: 0.9 }), 4.4, 2.2));
  const 担架员 = 建人形(建材质(0xb8c2cc));
  担架员.name = '救护员';
  担架员.position.set(0.5, 0, -3.2);
  担架员.rotation.y = Math.PI;
  组.add(担架员);
  const 伤员 = new THREE.Mesh(new THREE.CapsuleGeometry(0.24, 1.1, 4, 8), 建材质(0x8a7a6a));
  伤员.name = '伤员';
  伤员.rotation.z = Math.PI * 0.5;
  伤员.position.set(-0.55, 0.3, -2.7);
  组.add(伤员);
  组.userData.红灯 = 红灯光;
  组.userData.蓝灯 = 蓝灯光;
  return 组;
}

function 建警车() {
  const 组 = new THREE.Group();
  const 车身 = 建材质(0x1f2b3c, { metalness: 0.55, roughness: 0.3 });
  const 车顶 = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.72, 3.5), 车身);
  车顶.name = '警车车身';
  车顶.position.y = 0.86;
  组.add(车顶);
  const 驾驶室 = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.62, 1.8), 建材质(0x0d141c, { metalness: 0.4 }));
  驾驶室.name = '警车驾驶室';
  驾驶室.position.set(0, 1.5, -0.1);
  组.add(驾驶室);
  const 灯座 = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.1, 0.36), 建材质(0x2a2f36));
  灯座.name = '警车灯座';
  灯座.position.y = 1.86;
  组.add(灯座);
  const 红灯 = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.14, 0.3), 建发光材质(0xff2e46));
  红灯.name = '警车红灯';
  红灯.position.set(-0.32, 1.94, 0);
  组.add(红灯);
  const 蓝灯 = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.14, 0.3), 建发光材质(0x3fa8ff));
  蓝灯.name = '警车蓝灯';
  蓝灯.position.set(0.32, 1.94, 0);
  组.add(蓝灯);
  for (const 侧 of [-1, 1]) {
    const 条 = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.16, 3.2), 建材质(0xf1f5f9));
    条.name = '警车白条';
    条.position.set(侧 * 0.89, 0.9, 0);
    组.add(条);
  }
  组.add(建车轮组(建材质(0x14161a, { metalness: 0.1, roughness: 0.9 }), 3.4, 1.7, 0.32));
  组.userData.红灯 = 红灯;
  组.userData.蓝灯 = 蓝灯;
  return 组;
}

function 建斗殴() {
  const 组 = new THREE.Group();
  const 甲 = 建人形(建材质(0x496b8a));
  甲.name = '斗殴者甲';
  甲.position.set(-0.62, 0, 0);
  甲.rotation.y = Math.PI * 0.42;
  组.add(甲);
  const 乙 = 建人形(建材质(0x8a5a4a));
  乙.name = '斗殴者乙';
  乙.position.set(0.68, 0, 0.1);
  乙.rotation.y = -Math.PI * 0.46;
  组.add(乙);
  const 包 = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.3, 0.28), 建材质(0x4a3b2a));
  包.name = '被抢背包';
  包.position.set(1.35, 0.16, -0.55);
  包.rotation.y = 0.6;
  组.add(包);
  组.userData.甲 = 甲;
  组.userData.乙 = 乙;
  return 组;
}

function 建飞行器() {
  const 组 = new THREE.Group();
  const 碟身 = new THREE.Mesh(new THREE.CylinderGeometry(2.6, 3.4, 0.6, 24), 建材质(0x9aa7b5, { metalness: 0.85, roughness: 0.25 }));
  碟身.name = '碟身';
  组.add(碟身);
  const 舱盖 = new THREE.Mesh(new THREE.SphereGeometry(1.25, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.5), 建材质(0xb9d7e5, { metalness: 0.4, roughness: 0.1, transparent: true, opacity: 0.72 }));
  舱盖.name = '舱盖';
  舱盖.position.y = 0.26;
  组.add(舱盖);
  const 光环 = new THREE.Mesh(new THREE.TorusGeometry(3.0, 0.14, 8, 30), 建发光材质(0x7ef2d0));
  光环.name = '碟环';
  光环.rotation.x = Math.PI * 0.5;
  组.add(光环);
  const 光束 = new THREE.Mesh(
    new THREE.ConeGeometry(2.2, 22, 20, 1, true),
    new THREE.MeshBasicMaterial({ color: 0x9ff8e2, transparent: true, opacity: 0.14, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending })
  );
  光束.name = '光束';
  光束.position.y = -11.2;
  光束.rotation.x = Math.PI;
  组.add(光束);
  组.userData.碟环 = 光环;
  组.userData.光束 = 光束;
  return 组;
}

function 建受困动物() {
  const 组 = new THREE.Group();
  const 毛 = 建材质(0xe8b46a, { roughness: 0.85, metalness: 0.02 });
  const 身 = new THREE.Mesh(new THREE.SphereGeometry(0.24, 14, 10), 毛);
  身.name = '猫身';
  身.scale.set(1.35, 0.9, 1);
  身.position.y = 0.24;
  组.add(身);
  const 头 = new THREE.Mesh(new THREE.SphereGeometry(0.16, 14, 10), 毛);
  头.name = '猫头';
  头.position.set(0.26, 0.42, 0);
  组.add(头);
  for (const 侧 of [-1, 1]) {
    const 耳 = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.14, 6), 毛);
    耳.name = '猫耳';
    耳.position.set(0.28, 0.55, 侧 * 0.08);
    组.add(耳);
  }
  const 尾 = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.02, 0.46, 6), 毛);
  尾.name = '猫尾';
  尾.position.set(-0.34, 0.34, 0);
  尾.rotation.z = -0.9;
  组.add(尾);
  const 箱 = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.52, 0.66), 建材质(0x8a6a44, { roughness: 0.9 }));
  箱.name = '救助木箱';
  箱.position.set(-0.62, 0.26, 0.3);
  箱.rotation.y = 0.4;
  组.add(箱);
  组.userData.尾 = 尾;
  组.userData.头 = 头;
  return 组;
}

const 建造表 = {
  救护车: 建救护车,
  警车: 建警车,
  斗殴: 建斗殴,
  飞行器: 建飞行器,
  受困动物: 建受困动物
};

export function 事件落点(表现, 中心, 朝向) {
  const 基准x = 中心 && Number.isFinite(中心.x) ? Number(中心.x) : 0;
  const 基准z = 中心 && Number.isFinite(中心.z) ? Number(中心.z) : 0;
  const 角 = Number.isFinite(朝向) ? Number(朝向) : 0;
  const 前x = Math.sin(角);
  const 前z = Math.cos(角);
  const 侧x = Math.cos(角);
  const 侧z = -Math.sin(角);
  return {
    x: 基准x + 前x * 表现.落点距离米 + 侧x * 2,
    z: 基准z + 前z * 表现.落点距离米 + 侧z * 2,
    角
  };
}

export class 随机事件呈现 {
  /**
   * @param {{
   *   场景: { add: (项: any) => unknown, remove: (项: any) => unknown },
   *   取地面高度?: (x: number, z: number) => number,
   *   观察回调?: (事件: any) => void,
   *   结束回调?: (事件: any) => void
   * }} 配置
   */
  constructor({ 场景, 取地面高度, 观察回调, 结束回调 }) {
    this.场景 = 场景;
    this.取地面高度 = 取地面高度;
    this.观察回调 = 观察回调;
    this.结束回调 = 结束回调;
    this.组 = null;
    this.当前 = null;
    this.时间 = 0;
  }

  播放(事件名, 中心, 朝向) {
    const 表现 = 取事件表现(事件名);
    if (!表现) return null;
    this.结束();
    const 建造 = 建造表[表现.标志];
    if (!建造) return null;
    const 落点 = 事件落点(表现, 中心, 朝向);
    const 组 = 建造();
    组.name = `随机事件:${表现.标志}`;
    组.userData.事件 = 事件名;
    const 地面 = Number(this.取地面高度?.(落点.x, 落点.z));
    const 地面高 = Number.isFinite(地面) ? 地面 : 0;
    if (表现.标志 === '飞行器') 组.position.set(落点.x, 地面高 + 26, 落点.z);
    else 组.position.set(落点.x, 地面高, 落点.z);
    if (表现.标志 === '警车') 组.rotation.y = 落点.角;
    if (表现.标志 === '斗殴' || 表现.标志 === '受困动物') 组.rotation.y = 落点.角 + Math.PI;
    组.updateMatrixWorld(true);
    this.场景?.add(组);
    this.组 = 组;
    日志实例().信息('随机事件', '世界表现生成', { 事件: 事件名, 标志: 表现.标志, 时长毫秒: 表现.时长毫秒, x: Math.round(落点.x), z: Math.round(落点.z) });
    this.当前 = {
      事件: 事件名,
      标志: 表现.标志,
      表现,
      剩余毫秒: 表现.时长毫秒,
      已观察: false,
      起始时间: this.时间,
      起点x: 组.position.x,
      起点z: 组.position.z,
      落点
    };
    return this.当前;
  }

  每帧(dt, 位置) {    if (!this.组 || !this.当前) return false;
    const 步长 = Number.isFinite(dt) ? Math.min(Math.max(dt, 0), 0.2) : 0;
    this.时间 += 步长;
    this.当前.剩余毫秒 = Math.max(0, this.当前.剩余毫秒 - 步长 * 1000);
    const 闪烁 = Math.sin(this.时间 * 9) > 0;
    const 组 = this.组;
    const 用户 = 组.userData;
    if (用户.红灯) 用户.红灯.visible = 闪烁;
    if (用户.蓝灯) 用户.蓝灯.visible = !闪烁;
    if (this.当前.标志 === '警车') {
      const 速度 = 9 + Math.min(20, (this.时间 - this.当前.起始时间) * 6);
      组.position.x += Math.sin(this.当前.落点.角) * 速度 * 步长;
      组.position.z += Math.cos(this.当前.落点.角) * 速度 * 步长;
    } else if (this.当前.标志 === '斗殴') {
      const 摆 = Math.sin(this.时间 * 8) * 0.32;
      用户.甲.rotation.z = 摆;
      用户.乙.rotation.z = -摆;
      用户.甲.position.z = Math.sin(this.时间 * 8) * 0.16;
      用户.乙.position.z = -Math.sin(this.时间 * 8) * 0.16;
    } else if (this.当前.标志 === '飞行器') {
      const 漂 = this.时间 * 0.5;
      组.position.y += Math.sin(this.时间 * 1.4) * 0.02;
      用户.碟环.rotation.z += 步长 * 1.6;
      用户.光束.material.opacity = 0.1 + Math.abs(Math.sin(this.时间 * 2.2)) * 0.12;
      组.rotation.y = 漂 * 0.4;
    } else if (this.当前.标志 === '受困动物') {
      用户.尾.rotation.z = -0.9 + Math.sin(this.时间 * 3.4) * 0.34;
      用户.头.rotation.y = Math.sin(this.时间 * 1.1) * 0.5;
    }
    const 玩家 = 位置 && Number.isFinite(位置.x) && Number.isFinite(位置.z) ? 位置 : null;
    if (玩家 && !this.当前.已观察) {
      const 距离 = Math.hypot(组.position.x - 玩家.x, 组.position.z - 玩家.z);
      if (距离 <= this.当前.表现.观察半径米) {
        this.当前.已观察 = true;
        日志实例().信息('随机事件', '随机事件观察', { 事件: this.当前.事件, 标志: this.当前.标志, 距离: Math.round(距离 * 10) / 10 });
        this.观察回调?.(this.当前);
      }
    }
    if (this.当前.已观察) this.应用观察反应(步长);
    const 尾巴 = 900;
    if (this.当前.剩余毫秒 <= 尾巴) {
      const 比例 = Math.max(0, this.当前.剩余毫秒 / 尾巴);
      组.scale.setScalar(Math.max(0.02, 比例));
    }
    组.updateMatrixWorld(true);
    if (this.当前.剩余毫秒 <= 0) {
      const 结束事件 = this.当前;
      日志实例().追踪('随机事件', '世界表现结束', { 事件: 结束事件.事件, 标志: 结束事件.标志, 已观察: 结束事件.已观察 });
      this.结束();
      this.结束回调?.(结束事件);
      return true;
    }
    return true;
  }

  应用观察反应(步长) {
    const 组 = this.组;
    if (!组 || !this.当前) return;
    const 用户 = 组.userData;
    if (this.当前.标志 === '斗殴') {
      const 逃 = 用户.乙;
      if (逃 && 逃.visible) {
        逃.position.x += 5 * 步长;
        逃.position.z -= 2 * 步长;
        if (Math.hypot(逃.position.x, 逃.position.z) > 16) 逃.visible = false;
      }
      const 包 = 组.getObjectByName('被抢背包');
      if (包) 包.visible = false;
    } else if (this.当前.标志 === '受困动物') {
      const 猫身 = 组.getObjectByName('猫身');
      const 猫头 = 组.getObjectByName('猫头');
      if (猫身) 猫身.position.y = Math.min(0.82, 猫身.position.y + 1.4 * 步长);
      if (猫头) 猫头.position.y = Math.min(1.02, 猫头.position.y + 1.4 * 步长);
    } else if (this.当前.标志 === '飞行器') {
      组.position.y += 9 * 步长;
      if (用户.光束?.material) 用户.光束.material.opacity *= 0.92;
    } else if (this.当前.标志 === '救护车') {
      const 伤员 = 组.getObjectByName('伤员');
      if (伤员) 伤员.visible = false;
    }
  }

  结束() {
    if (!this.组) { this.当前 = null; return; }
    this.场景?.remove(this.组);
    this.组.traverse(对象 => {
      if (!对象.isMesh) return;
      对象.geometry?.dispose?.();
      if (Array.isArray(对象.material)) 对象.material.forEach(材质 => 材质?.dispose?.());
      else 对象.material?.dispose?.();
    });
    this.组 = null;
    this.当前 = null;
  }

  销毁() {
    this.结束();
  }
}

export const 可建造标志 = Object.freeze(Object.keys(建造表));
