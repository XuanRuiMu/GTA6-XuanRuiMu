import * as THREE from 'three/webgpu';
import { 取随机事件定义 } from '../../../shared/domain/随机事件.js';
import { 取随机事件场景表现 } from '../../../shared/domain/随机事件表现.js';
import { 日志实例 } from '../../../shared/domain/日志.js';
import { 取文本 } from '../../locales/index.js';
import { 世界飘字 } from './世界飘字.js';
import { 世界交互按键, 当前键显示 } from './按键配置.js';
import * as 意图 from '../../input/意图.js';
import { 读取人群资源, 准备人物模型 } from './人物资源.js';

const 介入文案键 = Object.freeze({ 制止: '随机事件.介入.制止', 参与: '随机事件.介入.参与', 报警: '随机事件.介入.报警' });
const 介按键位动作 = Object.freeze({ 参与: '事件介入', 报警: '事件报警' });
const 场景可见半径米 = 200;

function 建材质(颜色, 参数 = {}) {
  return new THREE.MeshStandardMaterial({ color: 颜色, roughness: 0.52, metalness: 0.22, ...参数 });
}

function 建发光材质(颜色) {
  return new THREE.MeshStandardMaterial({ color: 颜色, emissive: 颜色, emissiveIntensity: 1.6, roughness: 0.6 });
}

async function 取人物模型(角色) {
  try {
    const { gltf } = await 读取人群资源(角色 === 'jason' ? 'jason' : 'lucia');
    return 准备人物模型(gltf.scene);
  } catch (错误) {
    日志实例().警告('随机事件', '事件人物模型加载失败', { 角色, 原因: 错误 instanceof Error ? 错误.message : String(错误) });
    return null;
  }
}

function 建人物位(组, 名称, 角色, 位置, 朝向, 身高) {
  const 位 = new THREE.Group();
  位.name = 名称;
  位.position.set(位置[0], 位置[1] ?? 0, 位置[2]);
  位.rotation.y = 朝向;
  组.add(位);
  void 取人物模型(角色).then(模型 => {
    if (!模型 || !位.parent) return;
    if (Number.isFinite(身高)) 模型.scale.setScalar(模型.scale.x * (身高 / 1.75));
    位.add(模型);
  });
  return 位;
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

function 建警车() {
  const 组 = new THREE.Group();
  const 车身 = 建材质(0x1b2530, { metalness: 0.6, roughness: 0.28 });
  const 白漆 = 建材质(0xeef2f6, { metalness: 0.3, roughness: 0.45 });
  const 玻璃 = 建材质(0x121a24, { metalness: 0.7, roughness: 0.16 });
  const 橡胶 = 建材质(0x14161a, { metalness: 0.1, roughness: 0.9 });
  const 车体 = new THREE.Mesh(new THREE.BoxGeometry(1.86, 0.66, 4.1), 车身);
  车体.name = '警车车身';
  车体.position.y = 1.0;
  组.add(车体);
  const 驾驶舱 = new THREE.Mesh(new THREE.BoxGeometry(1.66, 0.58, 2.0), 玻璃);
  驾驶舱.name = '警车驾驶室';
  驾驶舱.position.set(0, 1.58, -0.15);
  组.add(驾驶舱);
  const 车顶 = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.12, 2.05), 车身);
  车顶.name = '警车车顶';
  车顶.position.set(0, 1.88, -0.15);
  组.add(车顶);
  const 机盖 = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.16, 1.1), 车身);
  机盖.name = '警车机盖';
  机盖.position.set(0, 1.34, 1.55);
  组.add(机盖);
  for (const 侧 of [-1, 1]) {
    const 门 = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.56, 1.5), 白漆);
    门.name = '警车白门';
    门.position.set(侧 * 0.94, 1.02, 0.1);
    组.add(门);
    const 大灯 = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.16, 0.08), 建发光材质(0xfff0c2));
    大灯.name = '警车大灯';
    大灯.position.set(侧 * 0.58, 1.1, 2.06);
    组.add(大灯);
    const 尾灯 = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.14, 0.06), 建发光材质(0xff4a4a));
    尾灯.name = '警车尾灯';
    尾灯.position.set(侧 * 0.6, 1.18, -2.06);
    组.add(尾灯);
  }
  const 灯座 = new THREE.Mesh(new THREE.BoxGeometry(1.14, 0.1, 0.34), 建材质(0x2a2f36, { roughness: 0.7 }));
  灯座.name = '警车灯座';
  灯座.position.set(0, 1.98, -0.15);
  组.add(灯座);
  const 红灯 = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.16, 0.28), 建发光材质(0xff2e46));
  红灯.name = '警车红灯';
  红灯.position.set(-0.3, 2.08, -0.15);
  组.add(红灯);
  const 蓝灯 = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.16, 0.28), 建发光材质(0x3fa8ff));
  蓝灯.name = '警车蓝灯';
  蓝灯.position.set(0.3, 2.08, -0.15);
  组.add(蓝灯);
  组.add(建车轮组(橡胶, 3.6, 2.02, 0.36));
  组.userData.红灯 = 红灯;
  组.userData.蓝灯 = 蓝灯;
  return 组;
}

function 建斗殴() {
  const 组 = new THREE.Group();
  const 甲 = 建人物位(组, '斗殴者甲', 'jason', [-0.62, 0, 0], Math.PI * 0.42);
  const 乙 = 建人物位(组, '斗殴者乙', 'lucia', [0.68, 0, 0.1], -Math.PI * 0.46);
  const 包 = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.3, 0.28), 建材质(0x4a3b2a));
  包.name = '被抢背包';
  包.position.set(1.35, 0.16, -0.55);
  包.rotation.y = 0.6;
  组.add(包);
  组.userData.甲 = 甲;
  组.userData.乙 = 乙;
  return 组;
}

function 建翻车() {
  const 组 = new THREE.Group();
  const 车壳 = new THREE.Group();
  const 漆 = 建材质(0x6b4f3a, { metalness: 0.45, roughness: 0.42 });
  const 玻璃 = 建材质(0x1b2733, { metalness: 0.7, roughness: 0.16 });
  const 橡胶 = 建材质(0x14161a, { metalness: 0.08, roughness: 0.9 });
  const 车体 = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.72, 4.2), 漆);
  车体.name = '翻车车体';
  车体.position.y = 0.86;
  车壳.add(车体);
  const 舱 = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.6, 2.0), 玻璃);
  舱.name = '翻车驾驶室';
  舱.position.set(0, 1.5, -0.2);
  车壳.add(舱);
  const 顶 = new THREE.Mesh(new THREE.BoxGeometry(1.76, 0.12, 2.05), 漆);
  顶.name = '翻车车顶';
  顶.position.set(0, 1.82, -0.2);
  车壳.add(顶);
  车壳.add(建车轮组(橡胶, 3.6, 2.0));
  车壳.name = '翻倒车壳';
  车壳.rotation.z = Math.PI * 0.52;
  车壳.position.y = 0.95;
  组.add(车壳);
  const 货 = 建材质(0x9a7d52, { roughness: 0.85 });
  const 货袋 = [];
  for (const [横, 纵, 转] of [[1.1, 0.4, 0.5], [1.55, -0.7, 0.2], [0.9, 1.25, 0.9]]) {
    const 袋 = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.32, 0.34), 货);
    袋.name = '散落货袋';
    袋.position.set(横, 0.16, 纵);
    袋.rotation.y = 转;
    组.add(袋);
    货袋.push(袋);
  }
  const 烟 = new THREE.Mesh(
    new THREE.ConeGeometry(0.74, 4.6, 10, 1, true),
    new THREE.MeshBasicMaterial({ color: 0x2c2f33, transparent: true, opacity: 0.3, depthWrite: false, side: THREE.DoubleSide })
  );
  烟.name = '翻车黑烟';
  烟.position.set(0.4, 3.2, -0.2);
  组.add(烟);
  组.userData.烟 = 烟;
  组.userData.货袋 = 货袋;
  return 组;
}

function 建运钞车() {
  const 组 = new THREE.Group();
  const 装甲 = 建材质(0x2f3a44, { metalness: 0.62, roughness: 0.35 });
  const 白漆 = 建材质(0xe8edf2, { metalness: 0.24, roughness: 0.5 });
  const 玻璃 = 建材质(0x121a24, { metalness: 0.72, roughness: 0.16 });
  const 橡胶 = 建材质(0x14161a, { metalness: 0.08, roughness: 0.9 });
  const 车厢 = new THREE.Mesh(new THREE.BoxGeometry(2.2, 1.7, 3.2), 装甲);
  车厢.name = '运钞车厢';
  车厢.position.set(0, 1.72, -0.6);
  组.add(车厢);
  const 驾驶室 = new THREE.Mesh(new THREE.BoxGeometry(2.06, 1.24, 1.8), 装甲);
  驾驶室.name = '运钞驾驶室';
  驾驶室.position.set(0, 1.44, 1.8);
  组.add(驾驶室);
  const 前挡 = new THREE.Mesh(new THREE.BoxGeometry(1.86, 0.66, 0.1), 玻璃);
  前挡.name = '运钞前挡';
  前挡.position.set(0, 1.66, 2.62);
  前挡.rotation.x = -0.08;
  组.add(前挡);
  for (const 侧 of [-1, 1]) {
    const 条 = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.22, 3.1), 白漆);
    条.name = '运钞白条';
    条.position.set(侧 * 1.11, 1.5, -0.6);
    组.add(条);
  }
  const 后门 = new THREE.Mesh(new THREE.BoxGeometry(1.7, 1.4, 0.12), 建材质(0x59636d, { metalness: 0.6, roughness: 0.4 }));
  后门.name = '运钞后门';
  后门.position.set(0.86, 1.5, -2.3);
  后门.rotation.y = Math.PI * 0.42;
  组.add(后门);
  组.add(建车轮组(橡胶, 4.2, 2.3, 0.4));
  const 钱袋 = [];
  for (const [横, 纵] of [[1.6, 2.4], [1.9, 1.9], [-1.55, -2.1]]) {
    const 袋 = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.34, 0.32), 建材质(0xd8c07a, { roughness: 0.8 }));
    袋.name = '钱袋';
    袋.position.set(横, 0.17, 纵);
    袋.rotation.y = 横 * 0.4;
    组.add(袋);
    钱袋.push(袋);
  }
  const 劫匪甲 = 建人物位(组, '劫匪甲', 'jason', [1.5, 0, 1.1], -Math.PI * 0.55);
  const 劫匪乙 = 建人物位(组, '劫匪乙', 'lucia', [1.15, 0, -1.7], -Math.PI * 0.35);
  组.userData.劫匪 = [劫匪甲, 劫匪乙];
  组.userData.钱袋 = 钱袋;
  return 组;
}

function 建故障车() {
  const 组 = new THREE.Group();
  const 漆 = 建材质(0xb9c3cc, { metalness: 0.4, roughness: 0.45 });
  const 玻璃 = 建材质(0x1b2733, { metalness: 0.7, roughness: 0.16 });
  const 橡胶 = 建材质(0x14161a, { metalness: 0.08, roughness: 0.9 });
  const 车身 = new THREE.Mesh(new THREE.BoxGeometry(1.96, 1.5, 3.6), 漆);
  车身.name = '故障车车身';
  车身.position.y = 1.24;
  组.add(车身);
  const 前挡 = new THREE.Mesh(new THREE.BoxGeometry(1.76, 0.62, 0.1), 玻璃);
  前挡.name = '故障车前挡';
  前挡.position.set(0, 1.66, 1.72);
  前挡.rotation.x = -0.12;
  组.add(前挡);
  const 引擎盖 = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.12, 1.0), 漆);
  引擎盖.name = '引擎盖';
  引擎盖.position.set(0, 1.42, 2.12);
  引擎盖.rotation.x = -0.9;
  组.add(引擎盖);
  组.add(建车轮组(橡胶, 3.1, 2.04, 0.36));
  const 左灯 = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.16, 0.08), 建发光材质(0xffc247));
  左灯.name = '双闪左';
  左灯.position.set(-0.68, 0.86, 1.82);
  组.add(左灯);
  const 右灯 = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.16, 0.08), 建发光材质(0xffc247));
  右灯.name = '双闪右';
  右灯.position.set(0.68, 0.86, 1.82);
  组.add(右灯);
  const 司机 = 建人物位(组, '故障车司机', 'lucia', [-1.7, 0, 1.4], Math.PI * 0.65);
  组.userData.左灯 = 左灯;
  组.userData.右灯 = 右灯;
  组.userData.司机 = 司机;
  return 组;
}

const 建造表 = {
  警车: 建警车,
  斗殴: 建斗殴,
  翻车: 建翻车,
  运钞车: 建运钞车,
  故障车: 建故障车
};

export class 随机事件呈现 {
  /**
   * @param {{
   *   场景: { add: (项: any) => unknown, remove: (项: any) => unknown },
   *   取地面高度?: (x: number, z: number) => number,
   *   观察回调?: (事件: any) => void,
   *   结束回调?: (事件: any) => void,
   *   发送?: (动作: string, 载荷: Record<string, unknown>) => void
   * }} 配置
   */
  constructor({ 场景, 取地面高度, 观察回调, 结束回调, 发送 }) {
    this.场景 = 场景;
    this.取地面高度 = 取地面高度;
    this.观察回调 = 观察回调;
    this.结束回调 = 结束回调;
    this.发送 = 发送;
    this.组 = null;
    this.当前 = null;
    this.场景表 = new Map();
    this.提示场景 = null;
    this.提示签名 = '';
    this.玩家位置 = null;
    this.时间 = 0;
    this.场景帧 = 0;
    this.世界快照处理 = event => this.同步场景(event?.detail?.room?.随机事件);
    this.世界事件处理 = event => this.处理世界事件(event);
    this.场景按键处理 = event => this.处理场景按键(event);
    if (typeof window !== 'undefined' && typeof window.addEventListener === 'function') {
      window.addEventListener('leonida:world-snapshot', this.世界快照处理);
      window.addEventListener('leonida:world-event', this.世界事件处理);
      window.addEventListener('keydown', this.场景按键处理, true);
    }
  }

  每帧(dt, 位置) {
    const 步长 = Number.isFinite(dt) ? Math.min(Math.max(dt, 0), 0.2) : 0;
    this.场景帧 += 步长;
    if (位置 && Number.isFinite(位置.x) && Number.isFinite(位置.z)) this.玩家位置 = { x: Number(位置.x), z: Number(位置.z) };
    if (!this.场景表.size) return false;
    this.推进场景(步长, 位置);
    return this.场景表.size > 0;
  }

  同步场景(列表) {
    const 项们 = Array.isArray(列表) ? 列表.filter(项 => 项 && typeof 项.id === 'string') : [];
    const 存在 = new Set(项们.map(项 => 项.id));
    for (const 项 of 项们) {
      const 已有 = this.场景表.get(项.id);
      if (已有) { 已有.快照 = 项; continue; }
      if (this.玩家位置 && Math.hypot(Number(项.x) - this.玩家位置.x, Number(项.z) - this.玩家位置.z) > 场景可见半径米) continue;
      this.创建场景(项);
    }
    for (const id of [...this.场景表.keys()]) if (!存在.has(id)) this.移除场景(id);
  }

  创建场景(项) {
    const 定义 = 取随机事件定义(项.类别);
    const 表现 = 取随机事件场景表现(项.类别);
    if (!定义 || !表现) return null;
    const 建造 = 建造表[表现.标志];
    if (!建造) return null;
    const 组 = 建造();
    组.name = `随机场景:${项.类别}`;
    组.userData.场景 = 项.id;
    const 地面 = Number(this.取地面高度?.(项.x, 项.z));
    const 地面高 = Number.isFinite(地面) ? 地面 : 0;
    组.position.set(项.x, 地面高, 项.z);
    组.updateMatrixWorld(true);
    this.场景?.add(组);
    const 记录 = { 组, 事件id: 项.id, 类别: 项.类别, 定义, 表现, 快照: 项, x: 项.x, z: 项.z, 时间: 0, 已观察: false, 已介入: 项.阶段 !== '进行中', 处置方式: null, 可用介入: [] };
    this.场景表.set(项.id, 记录);
    日志实例().信息('随机事件', '场景生成', { 事件: 项.id, 类别: 项.类别, x: Math.round(项.x), z: Math.round(项.z) });
    return 记录;
  }

  移除场景(事件id) {
    const 记录 = this.场景表.get(事件id);
    if (!记录) return;
    this.场景?.remove(记录.组);
    记录.组.traverse(对象 => {
      if (!对象.isMesh) return;
      对象.geometry?.dispose?.();
      if (Array.isArray(对象.material)) 对象.material.forEach(材质 => 材质?.dispose?.());
      else 对象.material?.dispose?.();
    });
    this.场景表.delete(事件id);
    if (this.提示场景 === 记录) this.提示场景 = null;
    this.刷新场景提示(null);
  }

  推进场景(步长, 位置) {
    if (this.场景表.size === 0) {
      if (this.提示场景) this.刷新场景提示(null);
      return;
    }
    for (const 记录 of this.场景表.values()) {
      记录.时间 += 步长;
      const 用户 = 记录.组.userData;
      const 闪 = Math.sin(记录.时间 * 9) > 0;
      if (用户.红灯) 用户.红灯.visible = 闪;
      if (用户.蓝灯) 用户.蓝灯.visible = !闪;
      if (用户.左灯 && 用户.右灯) {
        用户.左灯.visible = 闪;
        用户.右灯.visible = !闪;
      }
      if (用户.烟) {
        用户.烟.material.opacity = 0.16 + Math.abs(Math.sin(记录.时间 * 1.7)) * 0.15;
        用户.烟.rotation.y += 步长 * 0.35;
      }
      if (用户.甲 && 用户.乙) {
        const 摆 = Math.sin(记录.时间 * 8) * 0.28;
        用户.甲.rotation.z = 摆;
        用户.乙.rotation.z = -摆;
      }
      if (记录.快照?.全部倒地 && !记录.倒地呈现) {
        记录.倒地呈现 = true;
        for (const 人 of [...(用户.劫匪 ?? []), ...(用户.甲 ? [用户.甲] : []), ...(用户.乙 ? [用户.乙] : [])]) {
          if (人) { 人.rotation.z = -Math.PI * 0.5; 人.position.y = Math.max(0, 人.position.y); }
        }
      }
      if (用户.司机 && !记录.已介入) 用户.司机.rotation.z = Math.sin(记录.时间 * 4) * 0.16;
      if (记录.已介入) this.应用场景处置(记录, 步长);
      const 玩家 = 位置 && Number.isFinite(位置.x) && Number.isFinite(位置.z) ? 位置 : null;
      if (玩家 && !记录.已观察) {
        const 距离 = Math.hypot(记录.组.position.x - 玩家.x, 记录.组.position.z - 玩家.z);
        if (距离 <= 记录.定义.观察半径米) {
          记录.已观察 = true;
          世界飘字(取文本(记录.表现.观察键), { 位置: '上方', 时长毫秒: 4000, 图标: 记录.表现.图标, 副标题: 取文本(记录.表现.名称键) });
        }
      }
    }
    this.刷新场景提示(位置);
  }

  应用场景处置(记录, 步长) {
    const 用户 = 记录.组.userData;
    if (记录.处置方式 === '报警') {
      for (const 人 of [ ...(用户.劫匪 ?? []), ...(用户.甲 ? [用户.甲] : []), ...(用户.乙 ? [用户.乙] : []) ]) if (人) 人.visible = false;
    } else if (用户.劫匪) {
      for (const 劫匪 of 用户.劫匪) {
        if (!劫匪.visible) continue;
        劫匪.position.x -= 4.5 * 步长;
        if (Math.abs(劫匪.position.x) > 26) 劫匪.visible = false;
      }
    }
    if (用户.货袋 && 记录.处置方式 === '参与') for (const 袋 of 用户.货袋) 袋.visible = false;
    if (用户.钱袋 && 记录.处置方式 === '参与') for (const 袋 of 用户.钱袋) 袋.visible = false;
    if (用户.司机 && 记录.处置方式) 用户.司机.visible = false;
  }

  刷新场景提示(位置) {
    const 玩家 = 位置 && Number.isFinite(位置.x) && Number.isFinite(位置.z) ? 位置 : null;
    let 最近 = null;
    let 最近距离 = Number.POSITIVE_INFINITY;
    if (玩家) {
      for (const 记录 of this.场景表.values()) {
        if (记录.已介入) continue;
        const 距离 = Math.hypot(记录.组.position.x - 玩家.x, 记录.组.position.z - 玩家.z);
        if (距离 <= 记录.定义.介入半径米 && 距离 < 最近距离) {
          最近 = 记录;
          最近距离 = 距离;
        }
      }
    }
    this.提示场景 = 最近;
    if (!最近) {
      this.发布提示(null);
      return;
    }
    最近.可用介入 = this.取可用介入(最近);
    if (!最近.可用介入.length) {
      this.发布提示(null);
      return;
    }
    const 行 = 最近.可用介入.map(方式 => {
      const 键 = 当前键显示(介按键位动作[方式]).join('/');
      return 键 ? `${取文本(介入文案键[方式])} [${键}]` : 取文本(介入文案键[方式]);
    }).join(' · ');
    const 按键 = 最近.可用介入[0] === '参与' ? 世界交互按键.事件介入 : 世界交互按键.事件报警;
    this.发布提示({ 文本: `${取文本(最近.表现.名称键)} · ${行}`, 按键, 优先级: 20 });
  }

  取可用介入(记录) {
    const 可用 = [];
    const 快照 = 记录.快照 ?? {};
    if (记录.定义.介入.includes('参与') && 快照.全部倒地 && 快照.赃物可取) 可用.push('参与');
    if (记录.定义.介入.includes('报警')) {
      const 有单位 = Array.isArray(快照.单位) && 快照.单位.length > 0;
      if (!有单位 || !快照.全部倒地) 可用.push('报警');
    }
    return 可用;
  }

  发布提示(提示) {
    if (typeof window === 'undefined' || typeof window.dispatchEvent !== 'function') return;
    const 签名 = 提示 ? 提示.文本 : '';
    if (签名 === this.提示签名) return;
    this.提示签名 = 签名;
    window.dispatchEvent(new CustomEvent('leonida:world-hint', { detail: { 来源: '随机事件', 提示 } }));
  }

  处理场景按键(event) {
    const 记录 = this.提示场景;
    if (!记录) return;
    const 方式 = 意图.是按下(event, '事件介入') ? '参与' : 意图.是按下(event, '事件报警') ? '报警' : null;
    if (!方式 || !记录.可用介入.includes(方式)) return;
    event.preventDefault();
    event.stopImmediatePropagation();
    this.提交介入(方式);
  }

  提交介入(方式) {
    const 记录 = this.提示场景;
    if (!记录 || 记录.已介入) return false;
    记录.已介入 = true;
    记录.处置方式 = 方式;
    this.提示场景 = null;
    this.发布提示(null);
    const 载荷 = { 事件id: 记录.事件id, 介入: 方式 };
    if (typeof this.发送 === 'function') this.发送('event:intervene', 载荷);
    else if (typeof window !== 'undefined') window.__leonidaWorld?.发送动作?.('event:intervene', 载荷);
    return true;
  }

  处理世界事件(event) {
    const 消息 = event?.detail;
    if (!消息 || 消息.type !== 'random:scene:resolved') return;
    const 载荷 = 消息.payload || {};
    const 记录 = this.场景表.get(载荷.事件id);
    if (记录) {
      记录.已介入 = true;
      记录.处置方式 = 载荷.方式;
    }
    const 表现 = 取随机事件场景表现(载荷.类别);
    if (!表现 || !载荷.方式 || !表现.结果键[载荷.方式]) return;
    const 专注 = Number(载荷.专注) || 0;
    const 物品键 = 记录?.定义?.赃物 && 记录.定义.赃物.物品id === 载荷.物品 ? 记录.定义.赃物.名称键 : '';
    const 物品 = 物品键 ? 取文本(物品键) : '';
    const 文案 = 取文本(表现.结果键[载荷.方式]).replace('{专注}', String(专注)).replace('{物品}', 物品);
    世界飘字(文案, { 位置: '上方', 强调: true, 时长毫秒: 3200, 图标: 表现.图标, 副标题: 取文本(表现.名称键) });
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
    if (typeof window !== 'undefined' && typeof window.removeEventListener === 'function') {
      window.removeEventListener('leonida:world-snapshot', this.世界快照处理);
      window.removeEventListener('leonida:world-event', this.世界事件处理);
      window.removeEventListener('keydown', this.场景按键处理, true);
    }
    for (const 事件id of [...this.场景表.keys()]) this.移除场景(事件id);
    this.提示场景 = null;
  }
}

export const 可建造标志 = Object.freeze(Object.keys(建造表));
