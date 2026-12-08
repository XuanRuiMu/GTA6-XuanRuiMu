import * as THREE from 'three/webgpu';
import { 日志实例 } from '../../../shared/domain/日志.js';
import { 取文本 } from '../../locales/index.js';
import { 世界交互按键 } from './按键配置.js';
import {
  室内场所表,
  室内场所序列,
  最近入口,
  在门口,
  在出口区域,
  世界位置转局部,
  局部位置转世界,
  房间内净半宽,
  房间内净半深,
  房间门宽,
  房间门高,
  室外离开位置,
  室内出门世界点,
  房间中心,
  房间旋转,
  解算房间移动,
  室内后撤距离,
  场所陈设,
  场所阻挡,
  门口判定距离
} from '../../../shared/domain/室内场所.js';
import {
  门面标记上限,
  门面重建距离,
  规划程序化店铺,
  生成店铺陈设,
  生成店铺阻挡
} from '../../../shared/domain/临街店铺室内.js';
import { 陈设交互点 } from '../../../shared/domain/室内交互.js';
import { 多边形包含点 } from './建筑碰撞.js';
import { 道路表 } from './城市配置.js';
import { 构件收集器, 创建招牌, 创建文字贴图 } from './室内陈设.js';
import { 创建室内, 一体地面高度 } from './室内场景.js';
import {
  可步入场所序列,
  一体加载半径,
  一体卸载半径,
  在一体内,
  解算一体移动,
  室内视线偏移
} from '../../../shared/domain/可步入楼栋.js';

const 阻碍界面 = ['phone-system', 'fullmap-modal', 'pause-panel', 'settings-panel', 'tutorial-panel', 'social-panel'];
const 提示来源 = '室内';
const 提示优先级 = 35;
const 刷新间隔 = 0.16;
const 相机距离 = 3.0;
const 相机高度 = 1.62;
const 候选半径 = 9;
const 门面扫描半径 = 16;
const 交互点判定距离 = 2.2;
const 灯池容量 = 4;
const 室内环境强度 = 2.4;

const 一体编号集 = new Set(可步入场所序列);

const 布局名称键 = {
  便利店: '商店.便利店',
  当铺: '商店.当铺',
  珠宝店: '商店.珠宝店',
  小银行: '商店.小银行',
  大金库: '商店.大金库',
  公寓: '室内.公寓',
  独栋: '室内.独栋',
  汽车旅馆: '室内.汽车旅馆',
  仓库: '室内.仓库',
  办公室: '室内.律所',
  酒店: '室内.酒店'
};

const 夜店类布局 = new Set(['夜店后台', '夜店舞池', '码头酒吧', '赌场大厅', '赌场VIP']);

function 室内环境音类(规格) {
  if (夜店类布局.has(规格.布局)) return '酒吧';
  if (规格.布局 === '拳馆' || 规格.布局 === '健身房' || 规格.布局 === '靶道') return '拳馆';
  if (规格.布局 === '温室') return '温室';
  return '室内';
}

function 界面可交互() {
  if (!document.body || document.body.classList.contains('game-paused')) return false;
  for (const 编号 of ['entry-screen', 'auth-screen']) {
    const 节点 = document.getElementById(编号);
    if (节点 && !节点.classList.contains('hidden')) return false;
  }
  for (const 编号 of 阻碍界面) {
    const 节点 = document.getElementById(编号);
    if (节点 && !节点.classList.contains('hidden')) return false;
  }
  return true;
}

export class 室内入口 {
  constructor({ 场景, 控制器, 相机 }) {
    this.场景 = 场景;
    this.控制器 = 控制器;
    this.相机 = 相机;
    this.当前室内 = null;
    this.最近门 = null;
    this.进门位置 = null;
    this.刷新计时 = 0;
    this.已销毁 = false;
    this.相机就位 = false;
    this.提示动作 = null;
    this.上次提示文本 = '';
    this.最近目标 = null;
    this.门面中心 = null;
    this.规划缓存 = new Map();
    this.门面池 = null;
    this.统计 = { 程序化门数: 0, 候选建筑: 0, 规划成功: 0 };
    this.临时向量 = new THREE.Vector3();
    this.室内相机位 = new THREE.Vector3();
    this.室内目标位 = new THREE.Vector3();
    this.一体建筑 = new Map();
    this.一体空间 = new Map();
    this.交互缓存 = new Map();
    this.坐姿 = null;
    for (const 体 of this.控制器?.colliders ?? []) {
      if (typeof 体?.可步入 === 'string') this.一体建筑.set(体.可步入, 体);
    }
    this.门组 = this.创建门面(场景);
    this.灯池 = this.建立灯池(场景);
    this.建筑表 = this.建立建筑表();
    this.手工建筑集 = this.建立手工建筑集();
    this.道路距离 = this.建立道路距离();
    this.原相机更新 = 相机.update.bind(相机);
    this.相机.update = (dt, elapsed) => {
      if (this.当前室内) {
        this.修正室内相机(dt);
        return;
      }
      this.原相机更新(dt, elapsed);
    };
    this.触屏处理 = (event) => this.处理触屏(event);
    this.卸载处理 = () => this.销毁();
    window.addEventListener('leonida:world-action', this.触屏处理);
    window.addEventListener('pagehide', this.卸载处理, { once: true });
  }

  创建门面(场景) {
    const 组 = new THREE.Group();
    组.name = '室内入口门面';
    const 收集器 = new 构件收集器();
    this.门牌 = [];
    for (const 编号 of 室内场所序列) {
      const 场所 = 室内场所表[编号];
      const 角 = 场所.门.朝向;
      const 余 = Math.cos(角);
      const 正 = Math.sin(角);
      const 局部转世界 = (lx, lz) => ({ x: 场所.门.x + lx * 余 + lz * 正, z: 场所.门.z - lx * 正 + lz * 余 });
      this.加盒(收集器, '金属', 0.16, 房间门高 + 0.2, 0.34, 局部转世界(-房间门宽 / 2 - 0.08, 0.1), 房间门高 / 2 + 0.1, 角);
      this.加盒(收集器, '金属', 0.16, 房间门高 + 0.2, 0.34, 局部转世界(房间门宽 / 2 + 0.08, 0.1), 房间门高 / 2 + 0.1, 角);
      this.加盒(收集器, '金属', 房间门宽 + 0.32, 0.24, 0.34, 局部转世界(0, 0.1), 房间门高 + 0.22, 角);
      if (!一体编号集.has(编号)) {
        this.加盒(收集器, '深木', 房间门宽, 房间门高, 0.12, 局部转世界(0, 0.04), 房间门高 / 2, 角);
        this.加盒(收集器, '玻璃', 房间门宽 - 0.34, 房间门高 - 0.8, 0.06, 局部转世界(0, 0.1), 房间门高 * 0.6, 角);
        this.加盒(收集器, '暖光', 房间门宽 - 0.5, 房间门高 - 1.1, 0.04, 局部转世界(0, 0.02), 房间门高 * 0.58, 角);
        this.加盒(收集器, '金属', 0.09, 0.36, 0.18, 局部转世界(房间门宽 / 2 - 0.22, 0.14), 1.06, 角);
        this.加盒(收集器, '深木', 房间门宽 + 0.8, 0.16, 1.1, 局部转世界(0, 0.55), 0.08, 角);
      }
      this.加盒(收集器, '暖光', 0.24, 0.1, 0.42, 局部转世界(-房间门宽 / 2 - 0.08, 0.1), 房间门高 + 0.4, 角);
      this.加盒(收集器, '暖光', 0.24, 0.1, 0.42, 局部转世界(房间门宽 / 2 + 0.08, 0.1), 房间门高 + 0.4, 角);
      const 招牌 = 创建招牌(取文本(场所.名称键), { 宽: 2.6, 高: 0.68, 底色: '#161a20', 字色: '#ffe6a8' });
      const 招牌位置 = 局部转世界(0, 0.12);
      招牌.position.set(招牌位置.x, 房间门高 + 0.62, 招牌位置.z);
      招牌.rotation.y = 角;
      招牌.updateMatrix();
      组.add(招牌);
      this.门牌.push(招牌);
    }
    const 材质表 = {
      金属: new THREE.MeshStandardMaterial({ color: 0x8f979f, roughness: 0.42, metalness: 0.72 }),
      深木: new THREE.MeshStandardMaterial({ color: 0x3f2d22, roughness: 0.7, metalness: 0.05 }),
      玻璃: new THREE.MeshStandardMaterial({ color: 0x9fd0d8, roughness: 0.12, metalness: 0.2, transparent: true, opacity: 0.36 }),
      暖光: new THREE.MeshStandardMaterial({ color: 0xffe3b0, emissive: 0xffbf6a, emissiveIntensity: 1.5, roughness: 0.6 })
    };
    this.门材质 = 材质表;
    const { 组: 构件组, 网格表 } = 收集器.完成(材质表);
    组.add(构件组);
    组.updateMatrixWorld(true);
    场景.add(组);
    return { 组, 网格表, 材质表 };
  }

  加盒(收集器, 材质, 宽, 高, 深, 位置, y, 旋转) {
    收集器.盒(材质, 宽, 高, 深, 位置.x, y, 位置.z, 旋转);
  }

  世界客户端() {
    return globalThis.__leonidaWorld ?? null;
  }

  在室内() {
    return Boolean(this.当前室内);
  }

  取位置() {
    const 实体 = this.控制器?.getActiveEntity?.();
    const 位置 = 实体?.position;
    if (!位置 || !Number.isFinite(位置.x) || !Number.isFinite(位置.z)) return null;
    return { x: Number(位置.x), y: Number(位置.y) || 0, z: Number(位置.z) };
  }

  处理触屏(event) {
    const 来源 = event.detail?.来源;
    if (来源 !== 提示来源 || !this.提示动作) return;
    this.提示动作();
  }

  建立灯池(场景) {
    const 池 = [];
    for (let i = 0; i < 灯池容量; i++) {
      const 灯 = new THREE.PointLight(0xfff2d6, 0, 14, 2);
      灯.castShadow = false;
      灯.position.set(0, -1000, 0);
      灯.matrixAutoUpdate = false;
      灯.updateMatrix();
      场景.add(灯);
      池.push(灯);
    }
    return 池;
  }

  点亮灯(规格, 室内) {
    const 光源 = 室内.光源 ?? [];
    this.灯基强度 = [];
    this.预算 = 室内.预算 ?? null;
    this.呼吸秒 = 0;
    for (let i = 0; i < this.灯池.length; i++) {
      const 灯 = this.灯池[i];
      const 源 = 光源[i];
      if (!源) {
        this.灯基强度.push(0);
        灯.intensity = 0;
        灯.position.set(0, -1000, 0);
       灯.updateMatrix();
        continue;
      }
      const 世界 = 局部位置转世界(规格, 源.x, 源.z);
      灯.position.set(世界.x, 室内.地面Y + 源.y, 世界.z);
      灯.color.setHex(源.色);
      灯.distance = 源.距离;
      this.灯基强度.push(源.强度);
      灯.intensity = 源.强度;
      灯.updateMatrix();
    }
  }

  呼吸灯(dt) {
    const 预算 = this.预算;
    if (!预算 || !(预算.呼吸幅度 > 0) || !this.灯基强度) return;
    this.呼吸秒 = (this.呼吸秒 ?? 0) + Math.max(0, Math.min(0.2, dt));
    const 周期 = Math.max(1, 预算.呼吸周期秒);
    const 系数 = 1 + 预算.呼吸幅度 * Math.sin((this.呼吸秒 / 周期) * Math.PI * 2);
    for (let i = 0; i < this.灯池.length; i++) {
      const 基 = this.灯基强度[i] ?? 0;
      if (基 <= 0) continue;
      this.灯池[i].intensity = 基 * 系数;
    }
  }

  提升环境光() {
    const 场景 = this.场景;
    if (!场景) return;
    if (this.原环境强度 === undefined) this.原环境强度 = 场景.environmentIntensity ?? 1;
    const 目标 = this.预算?.环境强度 ?? 室内环境强度;
    场景.environmentIntensity = Math.max(this.原环境强度, 目标);
  }

  恢复环境光() {
    if (this.原环境强度 === undefined) return;
    if (this.场景) this.场景.environmentIntensity = this.原环境强度;
    this.原环境强度 = undefined;
  }

  熄灭灯() {
    this.灯基强度 = null;
    this.预算 = null;
    for (const 灯 of this.灯池) {
      灯.intensity = 0;
      灯.position.set(0, -1000, 0);
      灯.updateMatrix();
    }
  }

  建立建筑表() {
    const 碰撞体 = this.控制器?.colliders ?? [];
    const 表 = [];
    for (let 序 = 0; 序 < 碰撞体.length; 序++) {
      const 体 = 碰撞体[序];
      const 轮廓 = 体?.polygon?.outer;
      if (!Array.isArray(轮廓) || 轮廓.length < 3) continue;
      if (!Number.isFinite(体.maxY) || 体.maxY < 4.5) continue;
      if (!Number.isFinite(体.minX) || !Number.isFinite(体.maxX)) continue;
      表.push({
        序,
        高: 体.maxY,
        最小X: 体.minX,
        最大X: 体.maxX,
        最小Z: 体.minZ,
        最大Z: 体.maxZ,
        中心X: (体.minX + 体.maxX) / 2,
        中心Z: (体.minZ + 体.maxZ) / 2,
        轮廓: [轮廓, ...(体.polygon.holes || [])]
      });
    }
    return 表;
  }

  建立手工建筑集() {
    const 集 = new Set();
    for (const 编号 of 室内场所序列) {
      const 场所 = 室内场所表[编号];
      let 最近距 = 1.2;
      let 最近序 = -1;
      for (const 建筑 of this.建筑表) {
        if (场所.门.x < 建筑.最小X - 2 || 场所.门.x > 建筑.最大X + 2) continue;
        if (场所.门.z < 建筑.最小Z - 2 || 场所.门.z > 建筑.最大Z + 2) continue;
        const 距离 = this.到外墙距离(建筑, 场所.门.x, 场所.门.z);
        if (距离 < 最近距) {
          最近距 = 距离;
          最近序 = 建筑.序;
        }
      }
      if (最近序 >= 0) 集.add(最近序);
    }
    return 集;
  }

  到外墙距离(建筑, x, z) {
    let 最短 = Infinity;
    for (const 环 of 建筑.轮廓) {
      for (let i = 0, j = 环.length - 1; i < 环.length; j = i++) {
        const a = 环[j];
        const b = 环[i];
        const dx = b.x - a.x;
        const dz = b.z - a.z;
        const 长2 = dx * dx + dz * dz;
        const t = 长2 > 0 ? Math.max(0, Math.min(1, ((x - a.x) * dx + (z - a.z) * dz) / 长2)) : 0;
        const 距离 = Math.hypot(x - a.x - dx * t, z - a.z - dz * t);
        if (距离 < 最短) 最短 = 距离;
      }
    }
    return 最短;
  }

  建立道路距离() {
    const 格宽 = 48;
    const 格 = new Map();
    const 键 = (ix, iz) => `${ix},${iz}`;
    for (const 路 of 道路表) {
      const 半 = (路.w || 12) * 0.5;
      for (let i = 0; i < 路.pts.length - 1; i++) {
        const a = 路.pts[i];
        const b = 路.pts[i + 1];
        const 段 = { ax: a.x, az: a.z, dx: b.x - a.x, dz: b.z - a.z, 长2: (b.x - a.x) ** 2 + (b.z - a.z) ** 2, 半 };
        for (let ix = Math.floor((Math.min(a.x, b.x) - 半 - 格宽) / 格宽); ix <= Math.floor((Math.max(a.x, b.x) + 半 + 格宽) / 格宽); ix++) {
          for (let iz = Math.floor((Math.min(a.z, b.z) - 半 - 格宽) / 格宽); iz <= Math.floor((Math.max(a.z, b.z) + 半 + 格宽) / 格宽); iz++) {
            const k = 键(ix, iz);
            let 列表 = 格.get(k);
            if (!列表) 格.set(k, (列表 = []));
            列表.push(段);
          }
        }
      }
    }
    return (x, z) => {
      let 最近 = Infinity;
      const cx = Math.floor(x / 格宽);
      const cz = Math.floor(z / 格宽);
      for (let ix = cx - 1; ix <= cx + 1; ix++) {
        for (let iz = cz - 1; iz <= cz + 1; iz++) {
          const 列表 = 格.get(键(ix, iz));
          if (!列表) continue;
          for (let i = 0; i < 列表.length; i++) {
            const 段 = 列表[i];
            const t = 段.长2 > 0 ? Math.max(0, Math.min(1, ((x - 段.ax) * 段.dx + (z - 段.az) * 段.dz) / 段.长2)) : 0;
            const 距离 = Math.hypot(x - 段.ax - 段.dx * t, z - 段.az - 段.dz * t) - 段.半;
            if (距离 < 最近) 最近 = 距离;
          }
        }
      }
      return 最近;
    };
  }

  占用查询(x, z) {
    const 附近 = this.控制器?.nearColliders?.(x, z, 0.3);
    if (!附近) return false;
    for (let i = 0; i < 附近.length; i++) {
      const 体 = 附近[i];
      if (体?.polygon && 多边形包含点(体.polygon, x, z)) return true;
    }
    return false;
  }

  附近建筑(位置, 半径) {
    const 附近 = this.控制器?.nearColliders?.(位置.x, 位置.z, 半径);
    if (!附近) return [];
    const 表 = [];
    for (let i = 0; i < 附近.length; i++) {
      const 体 = 附近[i];
      if (!体?.polygon) continue;
      if (!Number.isFinite(体.maxY) || 体.maxY < 4.5) continue;
      for (const 建筑 of this.建筑表) {
        if (建筑.最小X !== 体.minX || 建筑.最小Z !== 体.minZ) continue;
        表.push(建筑);
        break;
      }
    }
    return 表;
  }

  规划楼(建筑) {
    if (this.规划缓存.has(建筑.序)) return this.规划缓存.get(建筑.序);
    let 规划 = null;
    try {
      规划 = 规划程序化店铺(建筑, this.占用查询.bind(this), this.道路距离);
    } catch {
      规划 = null;
    }
    if (规划) this.统计.规划成功 += 1;
    this.规划缓存.set(建筑.序, 规划);
    return 规划;
  }

  规格来自场所(场所) {
    return {
      id: 场所.id,
      名称键: 场所.名称键,
      门: 场所.门,
      房间: 场所.房间,
      布局: 场所.布局,
      用途: 场所.用途,
      陈设: 场所陈设(场所),
      障碍: 场所阻挡(场所),
      交互点: 场所.交互点,
      台词: 场所.台词,
      混响环境: 场所.混响环境,
      手工: true
    };
  }

  规格来自规划(规划) {
    const 陈设 = 生成店铺陈设(规划.布局, 规划.房间, 规划.种子);
    return {
      id: `店铺:${规划.种子}`,
      名称键: 布局名称键[规划.布局] ?? '室内.店铺招牌',
      门: 规划.门,
      房间: 规划.房间,
      布局: 规划.布局,
      用途: '商业',
      陈设,
      障碍: 生成店铺阻挡(陈设),
      手工: false
    };
  }

  找附近目标(位置) {
    if (!位置) return null;
    let 最近 = null;
    let 最近距 = Infinity;
    const 手工 = 最近入口(位置, 门口判定距离);
    if (手工 && !一体编号集.has(手工.id)) {
      最近距 = Math.hypot(位置.x - 手工.门.x, 位置.z - 手工.门.z);
      最近 = { 规格: this.规格来自场所(手工), 名称键: 手工.名称键, 门: 手工.门, 类型: '手工' };
    }
    const 候选 = this.附近建筑(位置, 候选半径);
    this.统计.候选建筑 = 候选.length;
    for (const 建筑 of 候选) {
      if (this.手工建筑集.has(建筑.序)) continue;
      const 规划 = this.规划楼(建筑);
      if (!规划) continue;
      const 距 = Math.hypot(位置.x - 规划.门.x, 位置.z - 规划.门.z);
      if (距 > 门口判定距离 || 距 >= 最近距) continue;
      if (!在门口({ 门: 规划.门 }, 位置.x, 位置.z, 门口判定距离)) continue;
      最近距 = 距;
      最近 = { 规格: this.规格来自规划(规划), 名称键: 布局名称键[规划.布局] ?? '室内.店铺招牌', 门: 规划.门, 类型: '程序化' };
    }
    return 最近;
  }

  刷新门面(位置) {
    if (this.门面中心 && Math.hypot(位置.x - this.门面中心.x, 位置.z - this.门面中心.z) < 门面重建距离) return;
    this.门面中心 = { x: 位置.x, z: 位置.z };
    this.重建门面(位置);
  }

  重建门面(位置) {
    const 候选 = [];
    for (const 建筑 of this.附近建筑(位置, 门面扫描半径)) {
      if (this.手工建筑集.has(建筑.序)) continue;
      const 规划 = this.规划楼(建筑);
      if (!规划) continue;
      候选.push({ 规划, 距: Math.hypot(位置.x - 规划.门.x, 位置.z - 规划.门.z) });
    }
    候选.sort((a, b) => a.距 - b.距);
    this.释放门面();
    const 组 = new THREE.Group();
    组.name = '程序化店铺门面';
    const 收集器 = new 构件收集器();
    const 选中 = 候选.slice(0, 门面标记上限);
    for (const 项 of 选中) {
      const 规划 = 项.规划;
      const 角 = 规划.门.朝向;
      const 余 = Math.cos(角);
      const 正 = Math.sin(角);
      const 局部转世界 = (lx, lz) => ({ x: 规划.门.x + lx * 余 + lz * 正, z: 规划.门.z - lx * 正 + lz * 余 });
      const 左 = 局部转世界(-房间门宽 / 2 - 0.07, 0.1);
      const 右 = 局部转世界(房间门宽 / 2 + 0.07, 0.1);
      const 上 = 局部转世界(0, 0.1);
      const 门 = 局部转世界(0, 0.03);
      const 亮 = 局部转世界(0, 0.02);
      收集器.盒('金属', 0.14, 房间门高 + 0.18, 0.3, 左.x, 房间门高 / 2 + 0.09, 左.z, 角);
      收集器.盒('金属', 0.14, 房间门高 + 0.18, 0.3, 右.x, 房间门高 / 2 + 0.09, 右.z, 角);
      收集器.盒('金属', 房间门宽 + 0.28, 0.22, 0.3, 上.x, 房间门高 + 0.2, 上.z, 角);
      收集器.盒('深木', 房间门宽, 房间门高, 0.1, 门.x, 房间门高 / 2, 门.z, 角);
      收集器.盒('暖光', 房间门宽 - 0.5, 房间门高 - 1.2, 0.04, 亮.x, 房间门高 * 0.55, 亮.z, 角);
    }
    const 材质表 = {
      金属: new THREE.MeshStandardMaterial({ color: 0x8f979f, roughness: 0.42, metalness: 0.72 }),
      深木: new THREE.MeshStandardMaterial({ color: 0x3f2d22, roughness: 0.7, metalness: 0.05 }),
      暖光: new THREE.MeshStandardMaterial({ color: 0xffe3b0, emissive: 0xffbf6a, emissiveIntensity: 1.4, roughness: 0.6 })
    };
    const { 组: 构件组 } = 收集器.完成(材质表);
    组.add(构件组);
    let 贴图 = null;
    if (选中.length) {
      贴图 = 创建文字贴图(取文本('室内.店铺招牌'), { 底色: '#161a20', 字色: '#ffe6a8' });
      const 招牌材质 = new THREE.MeshStandardMaterial({ map: 贴图, emissive: 0xffffff, emissiveMap: 贴图, emissiveIntensity: 0.8, roughness: 0.6 });
      材质表.招牌 = 招牌材质;
      const 面板 = [];
      for (const 项 of 选中) {
        const 角 = 项.规划.门.朝向;
        const 牌位 = { x: 项.规划.门.x + Math.sin(角) * 0.16, z: 项.规划.门.z + Math.cos(角) * 0.16 };
        const 几何 = new THREE.PlaneGeometry(1.6, 0.42);
        几何.applyMatrix4(new THREE.Matrix4().compose(
          new THREE.Vector3(牌位.x, 房间门高 + 0.5, 牌位.z),
          new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), 角),
          new THREE.Vector3(1, 1, 1)
        ));
        面板.push(几何);
      }
      const 招牌网格 = new THREE.Mesh(面板[0], 招牌材质);
      招牌网格.name = '程序化店铺招牌';
      组.add(招牌网格);
      for (let i = 1; i < 面板.length; i++) 面板[i].dispose();
    }
    组.updateMatrixWorld(true);
    this.场景.add(组);
    this.门面池 = { 组, 材质表, 贴图 };
    this.统计.程序化门数 = 选中.length;
  }

  释放门面() {
    const 池 = this.门面池;
    if (!池) return;
    this.场景.remove(池.组);
    池.组.traverse((对象) => {
      if (对象.isMesh) 对象.geometry?.dispose?.();
    });
    for (const 材质 of Object.values(池.材质表)) 材质?.dispose?.();
    if (池.贴图) 池.贴图.dispose?.();
    this.门面池 = null;
  }

  应用混响(规格) {
    const 音频 = globalThis.__game?.audioSystem;
    if (!音频) return;
    音频.设置室内?.(true);
    const 体积 = 规格.房间.宽 * 规格.房间.深 * 规格.房间.层高;
    音频.设置混响环境?.(规格.混响环境 ?? '室内', 体积);
    音频.设置室内环境?.(室内环境音类(规格));
  }

  恢复混响() {
    const 音频 = globalThis.__game?.audioSystem;
    if (!音频) return;
    音频.设置混响环境?.('街面');
    音频.设置室内环境?.(null);
    音频.设置室内?.(false);
  }

  规格交互点(规格) {
    if (this.交互缓存.has(规格.id)) return this.交互缓存.get(规格.id);
    const 场所 = 室内场所表[规格.id] ?? null;
    const 家具 = 场所 ? 陈设交互点(场所) : [];
    const 旧点 = (规格.交互点 ?? []).map((点) => ({
      种类: 点.种类,
      标签键: 点.标签键,
      提示键: 点.台词键,
      台词键: 点.台词键,
      x: 点.x,
      z: 点.z,
      朝: null,
      坐高: 1.62,
      旧: true
    }));
    const 全部 = [...家具, ...旧点];
    this.交互缓存.set(规格.id, 全部);
    return 全部;
  }

  最近交互点(规格, 位置) {
    if (!位置) return null;
    const 点表 = this.规格交互点(规格);
    if (!点表.length) return null;
    const 局部 = 世界位置转局部(规格, 位置.x, 位置.z);
    let 最近 = null;
    let 最近距 = 交互点判定距离;
    for (const 点 of 点表) {
      const 距离 = Math.hypot(局部.x - 点.x, 局部.z - 点.z);
      if (距离 < 最近距) {
        最近 = 点;
        最近距 = 距离;
      }
    }
    return 最近;
  }

  交谈(点) {
    if (!点) return;
    this.世界客户端()?.提示?.(取文本(点.台词键 ?? 点.提示键));
  }

  执行交互(点, 规格) {
    if (!点) return;
    if (点.种类 === '座位' || 点.种类 === '床') {
      this.坐下(点, 规格);
      return;
    }
    if (点.种类 === '衣柜') {
      window.dispatchEvent(new CustomEvent('leonida:衣柜'));
      this.世界客户端()?.提示?.(取文本('室内.衣物'));
      return;
    }
    if (点.种类 === '电视') {
      const 室内 = this.当前室内?.室内;
      const 开着 = 室内?.切换电视?.() ?? false;
      this.世界客户端()?.提示?.(取文本(开着 ? '交互点.电视.关' : '交互点.电视'));
      return;
    }
    if (点.种类 === '收音机') {
      const 音频 = globalThis.__game?.audioSystem;
      const 信息 = 音频?.电台信息?.();
      if (信息?.开启) {
        音频.关闭电台?.();
        this.世界客户端()?.提示?.(取文本('室内.收音机.关'));
      } else {
        音频?.切换电台?.(1);
        const 台 = 音频?.电台信息?.()?.台标 ?? '';
        this.世界客户端()?.提示?.(取文本('室内.收音机.开').replace('{台}', 台));
      }
      return;
    }
    this.交谈(点);
  }

  坐下(点, 规格) {
    if (this.坐姿) {
      this.坐姿 = null;
      return;
    }
    const 世界 = 局部位置转世界(规格, 点.x, 点.z);
    this.控制器.teleportActiveTo(世界.x, 世界.z, Number.isFinite(点.朝) ? 点.朝 : 规格.门.朝向 + Math.PI);
    this.坐姿 = { 规格id: 规格.id, x: 世界.x, z: 世界.z, 高: 点.坐高 ?? 0.72 };
  }

  检查坐姿(位置) {
    if (!this.坐姿) return;
    if (!位置 || Math.hypot(位置.x - this.坐姿.x, 位置.z - this.坐姿.z) > 0.8) this.坐姿 = null;
  }

  进入(目标) {
    if (this.当前室内 || this.已销毁) return false;
    if (this.控制器?.activeMode !== 'person') return false;
    const 规格 = 目标?.规格;
    if (!规格) return false;
    const 位置 = this.取位置();
    let 室内;
    try {
      室内 = 创建室内(this.场景, 规格);
    } catch (错误) {
      日志实例().错误('室内', '室内创建失败', { 场所: 规格.id, 原因: 错误 instanceof Error ? 错误.message : String(错误) });
      return false;
    }
    this.当前室内 = { 规格, 室内 };
    this.进门位置 = 位置 ? { x: 位置.x, z: 位置.z, 朝向: 规格.门.朝向 + Math.PI } : null;
    this.控制器.设置室内碰撞?.({
      地面Y: 室内.地面Y,
      限制: (x, z, 半径) => 解算房间移动(规格, x, z, 半径, 规格.障碍)
    });
    this.控制器.teleportActiveTo(室内.出生.x, 室内.出生.z, 室内.出生.朝向);
    this.点亮灯(规格, 室内);
    this.提升环境光();
    this.应用混响(规格);
    this.世界客户端()?.设置室内?.(规格);
    this.相机就位 = false;
    this.最近目标 = null;
    this.最近门 = null;
    this.相机.initialized = false;
    this.相机.resetOrbit?.();
    this.设置提示(null);
    this.世界客户端()?.提示?.(取文本('室内.进入提示').replace('{名称}', 取文本(规格.名称键)));
    日志实例().信息('室内', '进入室内', { 场所: 规格.id, 网格: 室内.网格数 });
    return true;
  }

  离开() {
    const 当前 = this.当前室内;
    if (!当前) return false;
    const 规格 = 当前.规格;
    this.坐姿 = null;
    this.当前室内 = null;
    日志实例().信息('室内', '离开室内', { 场所: 规格.id });
    this.熄灭灯();
    this.恢复环境光();
    this.恢复混响();
    this.控制器.清除室内碰撞?.();
    const 位置 = this.取位置();
    const 局部 = 位置 ? 世界位置转局部(规格, 位置.x, 位置.z) : null;
    const 出门 = 局部
      ? 室内出门世界点(房间中心(规格), 房间旋转(规格), 规格.房间.深 / 2, 局部.x)
      : null;
    const 目标 = 出门 ? { x: 出门.x, z: 出门.z, 朝向: 规格.门.朝向 + Math.PI } : this.进门位置 ?? 室外离开位置(规格);
    this.控制器.teleportActiveTo(目标.x, 目标.z, 目标.朝向);
    if (出门) this.控制器.修正落点?.(出门.x, 出门.z);
    this.相机.initialized = false;
    this.世界客户端()?.设置室内?.(null);
    this.进门位置 = null;
    try {
      当前.室内.销毁();
    } catch (错误) {
      console.error('[室内] 释放失败', 规格.id, 错误 instanceof Error ? 错误.message : 错误);
    }
    this.设置提示(null);
    this.世界客户端()?.提示?.(取文本('室内.离开提示').replace('{名称}', 取文本(规格.名称键)));
    console.info('[室内] 离开', 规格.id);
    return true;
  }

  每帧(dt) {
    if (this.已销毁) return;
    const 位置 = this.取位置();
    if (this.当前室内?.一体) {
      this.维持一体(dt, 位置);
      return;
    }
    if (!this.当前室内 && 位置) this.巡检一体(位置, dt);
    if (this.当前室内?.一体) return;
    if (this.当前室内) {
      this.呼吸灯(dt);
      if (!位置) return;
      this.检查坐姿(位置);
      const 规格 = this.当前室内.规格;
      const 局部 = 世界位置转局部(规格, 位置.x, 位置.z);
      if (Math.abs(局部.x) > 房间内净半宽(规格.房间) + 3 || Math.abs(局部.z) > 房间内净半深(规格.房间) + 3) {
        this.离开();
        return;
      }
      this.刷新计时 += dt;
      if (this.刷新计时 < 刷新间隔) return;
      this.刷新计时 = 0;
      if (在出口区域(规格, 位置.x, 位置.z) && 界面可交互()) {
        this.设置提示({ 文本: 取文本('室内.离开'), 按键: 世界交互按键.交互, 优先级: 提示优先级 });
        this.提示动作 = () => this.离开();
      } else if (界面可交互()) {
        const 点 = this.最近交互点(规格, 位置);
        if (this.坐姿) {
          this.设置提示({ 文本: 取文本('室内.站起'), 按键: 世界交互按键.交互, 优先级: 提示优先级 });
          this.提示动作 = () => { this.坐姿 = null; };
          this.最近目标 = null;
        } else if (点) {
          this.设置提示({ 文本: 取文本(点.标签键), 按键: 世界交互按键.交互, 优先级: 提示优先级 });
          this.提示动作 = () => this.执行交互(点, 规格);
          this.最近目标 = 点;
        } else {
          this.设置提示(null);
          this.最近目标 = null;
        }
      } else {
        this.设置提示(null);
      }
      return;
    }
    this.刷新计时 += dt;
    if (this.刷新计时 < 刷新间隔) return;
    this.刷新计时 = 0;
    if (位置) this.刷新门面(位置);
    this.最近目标 = 界面可交互() ? this.找附近目标(位置) : null;
    if (this.最近目标) {
      const 名称 = 取文本(this.最近目标.名称键);
      this.设置提示({ 文本: `${取文本('室内.进入')}${名称}`, 按键: 世界交互按键.交互, 优先级: 提示优先级 });
      this.提示动作 = () => this.进入(this.最近目标);
    } else {
      this.设置提示(null);
    }
  }

  巡检一体(位置, dt) {
    this.一体累计 = (this.一体累计 ?? 0) + dt;
    if (this.一体累计 < 0.1) {
      this.推进门扇(dt, 位置);
      return;
    }
    this.一体累计 = 0;
    let 最近 = null;
    let 最近距 = Infinity;
    for (const 编号 of 可步入场所序列) {
      if (!this.一体建筑.has(编号)) continue;
      const 场所 = 室内场所表[编号];
      if (!场所) continue;
      const 距 = Math.hypot(位置.x - 场所.门.x, 位置.z - 场所.门.z);
      if (距 < 最近距) {
        最近距 = 距;
        最近 = 场所;
      }
      if (距 < 一体加载半径) this.加载一体空间(场所);
      else if (距 > 一体卸载半径) this.卸载一体空间(编号);
    }
    this.推进门扇(dt, 位置);
    if (!最近 || 最近距 > 一体加载半径) return;
    if (this.控制器?.activeMode !== 'person') return;
    if (!在一体内(最近, 位置.x, 位置.z)) return;
    if (!界面可交互()) return;
    this.进入一体(最近);
  }

  推进门扇(dt, 位置) {
    for (const 项 of this.一体空间.values()) 项.室内.更新?.(dt, 位置);
  }

  加载一体空间(场所) {
    if (this.一体空间.has(场所.id) || this.已销毁) return null;
    try {
      const 规格 = this.规格来自场所(场所);
      const 室内 = 创建室内(this.场景, 规格, { 一体: true, 地面Y: 一体地面高度 });
      this.一体空间.set(场所.id, { 规格, 室内, 场所 });
      return 室内;
    } catch (错误) {
      日志实例().错误('室内', '一体空间创建失败', { 场所: 场所.id, 原因: 错误 instanceof Error ? 错误.message : String(错误) });
      return null;
    }
  }

  卸载一体空间(编号) {
    const 项 = this.一体空间.get(编号);
    if (!项) return;
    if (this.当前室内?.一体 && this.当前室内.规格.id === 编号) return;
    项.室内.销毁();
    this.一体空间.delete(编号);
  }

  进入一体(场所) {
    if (this.当前室内 || this.已销毁) return false;
    this.加载一体空间(场所);
    const 项 = this.一体空间.get(场所.id);
    if (!项) return false;
    const 规格 = 项.规格;
    this.当前室内 = { 规格, 室内: 项.室内, 一体: true };
    this.控制器.设置室内碰撞?.({
      地面Y: 一体地面高度,
      限制: (x, z, 半径) => 解算一体移动(规格, x, z, 半径, 规格.障碍)
    });
    this.点亮灯(规格, 项.室内);
    this.提升环境光();
    this.应用混响(规格);
    this.世界客户端()?.设置室内?.(场所);
    this.相机就位 = false;
    this.最近目标 = null;
    this.最近门 = null;
    this.设置提示(null);
    日志实例().信息('室内', '步入一体室内', { 场所: 场所.id });
    return true;
  }

  维持一体(dt, 位置) {
    const 当前 = this.当前室内;
    if (!当前 || !位置) return;
    const 场所 = 室内场所表[当前.规格.id] ?? null;
    this.呼吸灯(dt);
    当前.室内.更新?.(dt, 位置);
    if (!场所 || !在一体内(场所, 位置.x, 位置.z)) {
      this.离开一体();
      return;
    }
    this.刷新计时 += dt;
    if (this.刷新计时 < 刷新间隔) return;
    this.刷新计时 = 0;
    if (!界面可交互()) {
      this.设置提示(null);
      return;
    }
    this.检查坐姿(位置);
    const 点 = this.最近交互点(当前.规格, 位置);
    if (this.坐姿) {
      this.设置提示({ 文本: 取文本('室内.站起'), 按键: 世界交互按键.交互, 优先级: 提示优先级 });
      this.提示动作 = () => { this.坐姿 = null; };
      this.最近目标 = null;
    } else if (点) {
      this.设置提示({ 文本: 取文本(点.标签键), 按键: 世界交互按键.交互, 优先级: 提示优先级 });
      this.提示动作 = () => this.执行交互(点, 当前.规格);
      this.最近目标 = 点;
    } else {
      this.设置提示(null);
      this.最近目标 = null;
    }
  }

  离开一体() {
    const 当前 = this.当前室内;
    if (!当前?.一体) return false;
     this.坐姿 = null;
    this.当前室内 = null;
    this.熄灭灯();
    this.恢复环境光();
    this.恢复混响();
    this.控制器.清除室内碰撞?.();
    this.世界客户端()?.设置室内?.(null);
    this.设置提示(null);
    this.最近目标 = null;
    this.相机.initialized = false;
    日志实例().信息('室内', '走出一体室内', { 场所: 当前.规格.id });
    return true;
  }

  修正室内相机(dt) {
    const 当前 = this.当前室内;
    if (!当前) return;
    const 实体 = this.控制器.getActiveEntity?.();
    if (!实体) return;
    const 规格 = 当前.规格;
    const 位 = 实体.position;
    const 视角 = this.相机.消耗室内视角(dt);
    const 偏航 = 视角.偏航;
    const 俯仰 = 视角.俯仰;
    const 期望距离 = 相机距离 * Math.max(0.7, Math.min(1.6, 视角.距离倍率));
    const 距离 = 室内后撤距离(规格, 位.x, 位.z, 偏航, 期望距离);
    const 横向 = Math.cos(俯仰) * 距离;
    const 局部 = 世界位置转局部(规格, 位.x - Math.sin(偏航) * 横向, 位.z - Math.cos(偏航) * 横向);
    const 半宽 = 房间内净半宽(规格.房间) - 0.28;
    const 半深 = 房间内净半深(规格.房间) - 0.28;
    const 世界 = 局部位置转世界(规格, Math.max(-半宽, Math.min(半宽, 局部.x)), Math.max(-半深, Math.min(半深, 局部.z)));
    const 地面 = 当前.室内.地面Y;
    const 眼高 = this.坐姿 ? 相机高度 - 0.52 : 相机高度;
    const 高度 = Math.max(地面 + 0.45, Math.min(地面 + 规格.房间.层高 - 0.22, 位.y + 眼高 - Math.sin(俯仰) * 距离 * 0.35));
    this.室内目标位.set(世界.x, 高度, 世界.z);
    if (!this.相机就位) {
      this.室内相机位.copy(this.室内目标位);
      this.相机就位 = true;
    } else {
      const 系数 = 1 - Math.exp(-Math.max(0.001, dt) * 14);
      this.室内相机位.lerp(this.室内目标位, 系数);
    }
    const 相机 = this.相机.camera;
    相机.position.copy(this.室内相机位);
    const 视线 = 室内视线偏移(偏航, 俯仰);
    this.临时向量.set(位.x + 视线.x, 位.y + 1.32 + 视线.y, 位.z + 视线.z);
    相机.lookAt(this.临时向量);
    this.相机.currentPos.copy(this.室内相机位);
    this.相机.currentLookAt.copy(this.临时向量);
  }

  设置提示(提示) {
    const 文本 = 提示 ? 提示.文本 : '';
    if (文本 === this.上次提示文本) return;
    this.上次提示文本 = 文本;
    window.dispatchEvent(new CustomEvent('leonida:world-hint', { detail: { 来源: 提示来源, 提示 } }));
  }

  销毁() {
    if (this.已销毁) return;
    this.已销毁 = true;
    window.removeEventListener('leonida:world-action', this.触屏处理);
    window.removeEventListener('pagehide', this.卸载处理);
    if (this.当前室内) {
      this.当前室内.室内.销毁();
      this.当前室内 = null;
    }
    for (const 项 of this.一体空间.values()) 项.室内.销毁();
    this.一体空间.clear();
    this.熄灭灯();
    this.恢复环境光();
    this.相机.update = this.原相机更新;
    this.设置提示(null);
    if (this.门组) {
      this.场景.remove(this.门组.组);
      this.门组.组.traverse((对象) => {
        if (对象.isMesh) {
          对象.geometry?.dispose?.();
          对象.material?.map?.dispose?.();
          对象.material?.dispose?.();
        }
      });
      for (const 材质 of Object.values(this.门组.材质表)) 材质.dispose();
      this.门组 = null;
    }
  }
}
