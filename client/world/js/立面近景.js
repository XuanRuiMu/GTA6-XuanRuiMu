import * as THREE from 'three/webgpu';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { 立面参数表, 首层窗台高 } from '../../../shared/domain/立面规格.js';
import { 立面风格表 } from '../../../shared/domain/世界材质族.js';
import { 创建金属护栏材质, 创建混凝土材质 } from './TSL材质.js';
import { 多边形包含点 } from './建筑碰撞.js';
import { 取覆盖分块键, 分块覆盖可见, 需要重判批可见 } from '../../../shared/domain/远景剔除.js';
import { 取楼体分块可见表 } from './场景剔除.js';
import { 刷新间隔毫秒, 建节拍闸 } from './分帧调度.js';

export const 立面近景默认半径 = 46;
export const 立面近景步长 = 16;
export const 立面近景预取米 = 12;
export const 立面近景触发比 = 0.5;
export const 立面近景每帧预算毫秒 = 2.5;
export const 立面近景层高上限 = 14;
export const 立面近景跨数上限 = 16;

const 容量 = Object.freeze({
  竖梃: 6000,
  楼层线: 2600,
  窗台: 3600,
  壁挂空调: 900,
  落水管: 700
});

const 竖梃几何 = new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0);
const 横带几何 = new THREE.BoxGeometry(1, 1, 1);
const 落水管几何 = new THREE.CylinderGeometry(0.5, 0.5, 1, 8).translate(0, 0.5, 0);

function 空调几何() {
  const 盒 = new THREE.BoxGeometry(1, 1, 1);
  const 格栅 = new THREE.BoxGeometry(0.78, 0.08, 0.03).translate(0, 0.1, 0.515);
  const 底脚 = new THREE.BoxGeometry(0.9, 0.06, 0.06).translate(0, -0.5, 0.42);
  return mergeGeometries([盒, 格栅, 底脚].map((几何) => 几何.toNonIndexed()));
}

function 段距(px, pz, a, b) {
  const dx = b.x - a.x, dz = b.z - a.z;
  const 长 = Math.hypot(dx, dz);
  if (长 < 1e-3) return { 距: Math.hypot(px - a.x, pz - a.z), t: 0.5, 长 };
  const t = Math.max(0, Math.min(1, ((px - a.x) * dx + (pz - a.z) * dz) / (长 * 长)));
  return { 距: Math.hypot(px - (a.x + dx * t), pz - (a.z + dz * t)), t, 长 };
}

export function 取立面参数按风格(建筑) {
  const 高 = Number(建筑?.maxY) || 0;
  const 风格名 = typeof 建筑?.风格 === 'string' ? 建筑.风格 : 建筑?.风格?.名;
  const 规格 = 风格名 && Object.hasOwn(立面风格表, 风格名) ? 立面风格表[风格名] : null;
  if (规格) {
    const 基 = 规格.贴图族 === '玻璃' ? 立面参数表.幕墙 : 规格.贴图族 === '白色灰泥' ? 立面参数表.住宅砖楼 : 立面参数表.战前砖石;
    return { ...基, 层高: 规格.层高, 窗宽: 规格.窗距, 空调箱: 规格.空调箱 };
  }
  return 高 >= 42 ? 立面参数表.幕墙 : 立面参数表.战前砖石;
}

export function 创建立面近景({ 场景, 建筑表 = [] }) {
  const 组 = new THREE.Group();
  组.name = '立面近景';
  场景.add(组);

  const 竖梃材质 = 创建金属护栏材质({ 底: 0x3f4448, 风化: 0.32 });
  const 石带材质 = 创建混凝土材质({ 基色: 0xb6b0a2, 污渍: 0.58, 板缝间距: 0.9 });
  const 空调材质 = 创建金属护栏材质({ 底: 0xb9b7ad, 风化: 0.62 });
  const 落水管材质 = 创建金属护栏材质({ 底: 0x6d7472, 风化: 0.55 });

  const 空调原型 = 空调几何();

  const 建批 = (名, 几何, 材质, 数量) => {
    const 网格 = new THREE.InstancedMesh(几何, 材质, 数量);
    网格.name = '立面近景_' + 名;
    网格.count = 0;
    网格.castShadow = false;
    网格.receiveShadow = true;
    网格.userData.投影 = true;
    网格.matrixAutoUpdate = false;
    网格.matrixWorldAutoUpdate = false;
    组.add(网格);
    return 网格;
  };

  const 批 = {
    竖梃: 建批('竖梃', 竖梃几何, 竖梃材质, 容量.竖梃),
    楼层线: 建批('楼层线', 横带几何, 石带材质, 容量.楼层线),
    窗台: 建批('窗台', 横带几何, 石带材质, 容量.窗台),
    壁挂空调: 建批('壁挂空调', 空调原型, 空调材质, 容量.壁挂空调),
    落水管: 建批('落水管', 落水管几何, 落水管材质, 容量.落水管)
  };

  const 计数 = { 竖梃: 0, 楼层线: 0, 窗台: 0, 壁挂空调: 0, 落水管: 0 };
  const 建筑种类 = new Map();
  const 上次中心 = { x: NaN, z: NaN };
  let 重建次数 = 0;
  let 立面数 = 0;
  let 近景半径 = 立面近景默认半径;

  const 虚拟 = new THREE.Object3D();

  let 分块表 = null;
  let 分块签名 = 0;
  let 上次分块可见数 = -1;
  let 帧计数 = 0;

  function 刷新分块表() {
    const 快照 = 取楼体分块可见表(场景.getObjectByName('罪恶都市街区'));
    分块表 = 快照.表;
    const 变 = 快照.签名 !== 分块签名;
    分块签名 = 快照.签名;
    const 剧变 = 上次分块可见数 >= 0 && Math.abs(快照.可见数 - 上次分块可见数) >= Math.max(2, Math.ceil(快照.源数 * 0.25));
    上次分块可见数 = 快照.可见数;
    return { 变, 剧变 };
  }

  function 批键表(网格) {
    网格.computeBoundingSphere();
    const 球 = 网格.boundingSphere;
    if (!球) return [];
    return 取覆盖分块键(球.center.x - 球.radius, 球.center.x + 球.radius, 球.center.z - 球.radius, 球.center.z + 球.radius);
  }

  function 重判可见() {
    for (const 名 of Object.keys(批)) {
      const 网格 = 批[名];
      网格.visible = 计数[名] > 0 && 分块覆盖可见(分块表, 批键表(网格));
    }
  }

  function 写(名, x, y, z, ry, 宽, 高, 深, 底面) {
    const 网格 = 批[名];
    if (计数[名] >= 容量[名]) return false;
    虚拟.rotation.set(0, ry, 0);
    虚拟.position.set(x, 底面 ? y : y, z);
    虚拟.scale.set(宽, 高, 深);
    虚拟.updateMatrix();
    网格.setMatrixAt(计数[名]++, 虚拟.matrix);
    return true;
  }

  function 记种类(建筑, 种) {
    let 表 = 建筑种类.get(建筑);
    if (!表) 建筑种类.set(建筑, 表 = new Set());
    表.add(种);
  }

  const 取立面参数 = (建筑) => 取立面参数按风格(建筑);

  function 建一栋(建筑, 相机) {
    if (!建筑 || !建筑.polygon || !Array.isArray(建筑.polygon.outer) || 建筑.polygon.outer.length < 3) return;
    const 高 = Number(建筑.maxY) || 0;
    if (高 < 6) return;
    const 参数 = 取立面参数(建筑);
    const 环 = 建筑.polygon.outer;
    const 候选 = [];
    for (let i = 0; i < 环.length; i++) {
      const a = 环[i], b = 环[(i + 1) % 环.length];
      const 段 = 段距(相机.x, 相机.z, a, b);
      if (段.长 < 6 || 段.距 > 近景半径) continue;
      候选.push({ a, b, 长: 段.长, 距: 段.距 });
    }
    if (!候选.length) return;
    候选.sort((甲, 乙) => (乙.长 - 甲.长) || (甲.距 - 乙.距));
    for (const 边 of 候选.slice(0, 2)) {
      const { a, b, 长 } = 边;
      const dx = (b.x - a.x) / 长, dz = (b.z - a.z) / 长;
      let nx = dz, nz = -dx;
      const 中x = (a.x + b.x) * 0.5, 中z = (a.z + b.z) * 0.5;
      if (多边形包含点(建筑.polygon, 中x + nx * 0.8, 中z + nz * 0.8)) { nx = -nx; nz = -nz; }
      const ry = Math.atan2(nx, nz);
      const 跨数 = Math.max(1, Math.min(立面近景跨数上限, Math.floor(长 / 参数.窗宽 + 0.5)));
      const 跨宽 = 长 / 跨数;
      const 层数 = Math.max(1, Math.min(立面近景层高上限, Math.floor((高 - 0.24) / 参数.层高)));
      const 点 = (u, 出挑) => ({ x: 中x + dx * u + nx * 出挑, z: 中z + dz * u + nz * 出挑 });
      let 放 = 0;

      for (let i = 0; i <= 跨数; i++) {
        const u = -长 * 0.5 + 跨宽 * i;
        const p = 点(u, 0.09);
        if (写('竖梃', p.x, 0.24, p.z, ry, 0.12, 层数 * 参数.层高 - 0.3, 0.16, true)) 放++;
      }
      if (放) 记种类(建筑, '窗框竖梃');

      for (let 层 = 1; 层 <= 层数; 层++) {
        const y = 层 * 参数.层高;
        const p = 点(0, 0.1);
        if (写('楼层线', p.x, y, p.z, ry, 长 - 0.6, 0.1, 0.14)) 记种类(建筑, '楼层线');
      }

      for (let 层 = 0; 层 < 层数 - 1; 层++) {
        for (let i = 0; i < 跨数; i++) {
          const u = -长 * 0.5 + 跨宽 * (i + 0.5);
          const p = 点(u, 0.12);
          const y = 层 * 参数.层高 + 首层窗台高;
          if (写('窗台', p.x, y, p.z, ry, 跨宽 * 参数.窗宽比 + 0.16, 0.075, 0.2)) 记种类(建筑, '窗台');
          const 哈希 = Math.abs(Math.sin(u * 12.9898 + 层 * 78.233 + 中x * 0.37) * 43758.5453) % 1;
          if (参数.空调箱 !== false && 哈希 > 0.87 && 层 >= 1) {
            const q = 点(u, 0.42);
            if (写('壁挂空调', q.x, y + 0.34, q.z, ry, 0.66, 0.46, 0.36)) 记种类(建筑, '壁挂空调');
          }
        }
      }

      for (const 端 of [-1, 1]) {
        const u = 端 * (长 * 0.5 - 0.45);
        const p = 点(u, 0.17);
        if (写('落水管', p.x, 0.24, p.z, ry, 0.11, 高 - 1.0, 0.11, true)) 记种类(建筑, '落水管');
      }
      立面数 += 1;
    }
  }

  let 在建 = null;
  const 分块节拍 = 建节拍闸(刷新间隔毫秒.立面近景);

  function 收集候选(中心) {
    const 候选 = [];
    for (const 建筑 of 建筑表) {
      if (!建筑 || !建筑.polygon) continue;
      const 高 = Number(建筑.maxY) || 0;
      if (高 < 6) continue;
      const dx = Math.max(建筑.minX - 中心.x, 0, 中心.x - 建筑.maxX);
      const dz = Math.max(建筑.minZ - 中心.z, 0, 中心.z - 建筑.maxZ);
      const 距 = Math.hypot(dx, dz);
      if (距 > 近景半径 + 立面近景预取米) continue;
      候选.push({ 建筑, 距 });
    }
    候选.sort((甲, 乙) => 甲.距 - 乙.距);
    return 候选;
  }

  function 提交() {
    for (const 名 of Object.keys(批)) {
      const 网格 = 批[名];
      网格.count = 计数[名];
      网格.instanceMatrix.needsUpdate = true;
      网格.castShadow = Boolean(网格.userData.投影) && 计数[名] > 0;
      if (计数[名] === 0) { 网格.visible = false; continue; }
      网格.visible = 分块覆盖可见(分块表, 批键表(网格));
    }
  }

  function 推进(预算毫秒) {
    if (!在建) return true;
    const 起 = performance.now();
    while (在建.索引 < 在建.队列.length) {
      const 项 = 在建.队列[在建.索引++];
      建一栋(项.建筑, 在建.中心);
      if (performance.now() - 起 >= 预算毫秒) return false;
    }
    提交();
    上次中心.x = 在建.中心.x;
    上次中心.z = 在建.中心.z;
    重建次数 += 1;
    在建 = null;
    return true;
  }

  function 重建(中心) {
    刷新分块表();
    for (const 名 of Object.keys(计数)) 计数[名] = 0;
    建筑种类.clear();
    立面数 = 0;
    在建 = { 中心: { x: 中心.x, z: 中心.z }, 队列: 收集候选(中心), 索引: 0 };
    推进(Infinity);
  }

  function 每帧(相机位置) {
    if (!相机位置 || !Number.isFinite(相机位置.x) || !Number.isFinite(相机位置.z)) return;
    if (在建) { 推进(立面近景每帧预算毫秒); return; }
    if (!分块节拍.就绪()) return;
    const 分块状态 = 刷新分块表();
    帧计数 += 1;
    if (需要重判批可见(分块状态.变, 分块状态.剧变, 帧计数)) 重判可见();
    if (Number.isFinite(上次中心.x) && Math.hypot(相机位置.x - 上次中心.x, 相机位置.z - 上次中心.z) < 立面近景步长 * 立面近景触发比) return;
    重建({ x: 相机位置.x, z: 相机位置.z });
    推进(立面近景每帧预算毫秒);
  }

  function 设置半径(米) {
    const 值 = Number(米);
    if (!Number.isFinite(值)) return false;
    const 目标 = Math.max(12, Math.min(80, 值));
    if (Math.abs(目标 - 近景半径) < 1e-6) return false;
    近景半径 = 目标;
    上次中心.x = NaN;
    上次中心.z = NaN;
    return true;
  }

  function 种类(建筑) {
    const 表 = 建筑种类.get(建筑);
    return 表 ? [...表] : [];
  }

  function 统计() {
    return {
      立面数,
      实例: { ...计数 },
      drawCalls: Object.values(批).filter((网格) => 网格.visible && 网格.count > 0).length,
      重建次数,
      半径: 近景半径
    };
  }

  function 销毁() {
    场景.remove(组);
    for (const 网格 of Object.values(批)) {
      网格.dispose?.();
      网格.geometry?.dispose?.();
    }
    竖梃几何.dispose();
    横带几何.dispose();
    落水管几何.dispose();
    空调原型.dispose();
  }

  return { 每帧, 重建, 种类, 统计, 销毁, 设置半径, 材质: { 竖梃材质, 石带材质, 空调材质, 落水管材质 } };
}
