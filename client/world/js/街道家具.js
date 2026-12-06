import * as THREE from 'three/webgpu';
import { 取文本 } from '../../locales/index.js';
import { 世界交互按键 } from './按键配置.js';
import { 取分区, 取街块 } from './城市配置.js';
import { 室内场所表 } from '../../../shared/domain/室内场所.js';
import {
  规划人行道物件,
  规划路边停车,
  街区密度,
  需要重建,
  最近摊点,
  规划摊点,
  街道生成半径,
  街边单块上限,
  确定性哈希
} from '../../../shared/domain/街道家具.js';

const 提示来源 = '街道';
const 提示优先级 = 32;
const 座位提示优先级 = 30;
const 座位半径 = 2.2;
const 刷新间隔 = 0.25;
const 圆柱容量 = 1400;
const 方盒容量 = 1200;
const 彩盒容量 = 260;
const 霓虹容量 = 220;
const 灯容量 = 64;
const 车辆容量 = 420;

const 遮阳篷色 = [0x8c2f2f, 0x2f5d8c, 0x2f7a4f, 0x8c6b2f, 0x5a3f7a];
const 霓虹色 = [0xff4d6d, 0x4dd2ff, 0xffd24d, 0xff8a3d];
const 车身色 = [0x1b1f26, 0xc8ccd2, 0x9aa3ad, 0x5a1f24, 0x1d3b6c, 0x28382e, 0x8f7f6a];
const 玻璃色 = 0x232a33;
const 轮胎色 = 0x14161a;
const 灯色 = 0xfff0b8;

const 形态表 = {
  垃圾桶: { 批: '圆柱', 宽: 0.36, 高: 0.98, 深: 0.36, 抬升: 0.49, 色: 0x1f2328 },
  消防栓: { 批: '圆柱', 宽: 0.2, 高: 0.82, 深: 0.2, 抬升: 0.41, 色: 0xc0392b },
  邮筒: { 批: '圆柱', 宽: 0.26, 高: 1.08, 深: 0.26, 抬升: 0.54, 色: 0x123a72 },
  停车计时器: { 批: '圆柱', 宽: 0.1, 高: 1.28, 深: 0.1, 抬升: 0.64, 色: 0x4a5058 },
  井盖: { 批: '圆柱', 宽: 0.5, 高: 0.06, 深: 0.5, 抬升: 0.03, 色: 0x555a5c },
  报刊箱: { 批: '方盒', 宽: 0.48, 高: 0.94, 深: 0.38, 抬升: 0.47, 色: 0x2f6fb0 },
  长椅: { 批: '方盒', 宽: 1.8, 高: 0.18, 深: 0.5, 抬升: 0.46, 色: 0x8a5a30 },
  路牌: { 批: '方盒', 宽: 0.09, 高: 2.15, 深: 0.09, 抬升: 1.08, 色: 0x9aa3ab },
  交通锥: { 批: '方盒', 宽: 0.34, 高: 0.64, 深: 0.34, 抬升: 0.32, 色: 0xe4632a },
  围挡: { 批: '方盒', 宽: 1.8, 高: 1.1, 深: 0.1, 抬升: 0.55, 色: 0xb08a4a },
  地贴: { 批: '方盒', 宽: 1.5, 高: 0.03, 深: 1.5, 抬升: 0.016, 色: 0x3a3f45 },
  立牌: { 批: '方盒', 宽: 0.74, 高: 1.08, 深: 0.1, 抬升: 0.54, 色: 0x9c6b3f },
  花箱: { 批: '方盒', 宽: 1.05, 高: 0.52, 深: 0.52, 抬升: 0.26, 色: 0x2f6b3a },
  遮阳篷: { 批: '彩盒', 宽: 2.4, 高: 0.12, 深: 1.1, 抬升: 0, 色: 0 },
  霓虹招牌: { 批: '霓虹', 宽: 2.2, 高: 0.8, 深: 0.1, 抬升: 0, 色: 0 }
};

function 建材质(色, 金属度 = 0.15, 粗糙度 = 0.72) {
  return new THREE.MeshStandardNodeMaterial({ color: 色, metalness: 金属度, roughness: 粗糙度, transparent: false, opacity: 1, depthWrite: true });
}

export function 创建街道家具({ 场景, 人行道表 = [], 摊点锚点 = null, 建筑表 = [] }) {
  const 批 = {};
  const 矩阵 = new THREE.Matrix4();
  const 四元 = new THREE.Quaternion();
  const 位置向量 = new THREE.Vector3();
  const 尺度向量 = new THREE.Vector3();
  const 颜色 = new THREE.Color();
  const 轴 = new THREE.Vector3(0, 1, 0);

  const 摊位表 = 摊点锚点 ?? Object.values(室内场所表).map((场所) => ({ x: 场所.锚点.x, z: 场所.锚点.z, 名称键: 场所.名称键 }));
  const 摊点表 = 规划摊点(摊位表.filter((锚点) => Number.isFinite(锚点.x) && Number.isFinite(锚点.z)), 20261202);

  const 单位盒 = new THREE.BoxGeometry(1, 1, 1);
  const 单位柱 = new THREE.CylinderGeometry(0.5, 0.5, 1, 8);

  function 建批(名, 几何, 材质, 容量, 带颜色 = false) {
    const 网格 = new THREE.InstancedMesh(几何, 材质, 容量);
    网格.name = `街道家具_${名}`;
    网格.count = 0;
    网格.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    网格.castShadow = false;
    网格.receiveShadow = false;
    网格.frustumCulled = true;
    if (带颜色) {
      for (let i = 0; i < 容量; i++) 网格.setColorAt(i, 颜色.setHex(0xffffff));
      网格.instanceColor.needsUpdate = true;
    }
    场景.add(网格);
    批[名] = 网格;
    return 网格;
  }

  建批('圆柱', 单位柱, 建材质(0x8d949a, 0.3, 0.6), 圆柱容量, true);
  建批('方盒', 单位盒, 建材质(0x8d949a, 0.2, 0.7), 方盒容量, true);
  建批('彩盒', 单位盒, 建材质(0x9aa1a8, 0.1, 0.8), 彩盒容量, true);
  建批('霓虹', 单位盒, new THREE.MeshBasicNodeMaterial({ color: 0xffffff }), 霓虹容量, true);
  建批('灯', 单位盒, 建材质(0xd8cba4, 0.05, 0.55), 灯容量, true);
  建批('车', 单位盒, 建材质(0x9aa1a8, 0.55, 0.35), 车辆容量, true);

  批.霓虹.visible = false;

  const 计数 = { 圆柱: 0, 方盒: 0, 彩盒: 0, 霓虹: 0, 灯: 0, 车: 0 };
  const 文案缓存 = {
    热狗车: 取文本('街道.热狗车'),
    报刊摊: 取文本('街道.报刊摊'),
    热狗车回应: 取文本('街道.热狗车回应'),
    报刊摊回应: 取文本('街道.报刊摊回应')
  };

  const 状态 = {
    密度倍率: 1,
    上次中心: null,
    夜间: false,
    物件清单: [],
    停车清单: [],
    重建次数: 0,
    物件数: 0,
    车位: 0,
    最近摊点: null,
    最近长椅: null,
    就座: null,
    上次提示文本: '',
    刷新计时: 0,
    已销毁: false
  };

  const 侧轴 = new THREE.Vector3(1, 0, 0);
  const 倾转 = new THREE.Quaternion();

  function 写实例(名, 索引, x, z, 朝向, 宽, 高, 深, 抬升, 色号 = null, 倾角 = 0) {
    const 网格 = 批[名];
    if (!网格 || 索引 >= 网格.instanceMatrix.count) return false;
    四元.setFromAxisAngle(轴, 朝向);
    if (倾角 !== 0) {
      倾转.setFromAxisAngle(侧轴, 倾角);
      四元.multiply(倾转);
    }
    位置向量.set(x, 抬升, z);
    尺度向量.set(宽, 高, 深);
    矩阵.compose(位置向量, 四元, 尺度向量);
    网格.setMatrixAt(索引, 矩阵);
    if (网格.instanceColor && 色号 !== null) {
      颜色.setHex(色号);
      网格.setColorAt(索引, 颜色);
    }
    return true;
  }

  const 建筑格边长 = 32;
  const 建筑网格 = new Map();

  function 建筑键(ix, iz) {
    return ix * 100000 + iz;
  }

  function 装建筑(表) {
    建筑网格.clear();
    for (const 楼 of 表) {
      const 高 = Number(楼.maxY);
      if (!Number.isFinite(高) || 高 < 6) continue;
      if ((楼.maxX - 楼.minX) * (楼.maxZ - 楼.minZ) < 12) continue;
      if (!Number.isFinite(楼.minX) || !Number.isFinite(楼.maxX) || !Number.isFinite(楼.minZ) || !Number.isFinite(楼.maxZ)) continue;
      const 项 = { minX: 楼.minX, maxX: 楼.maxX, minZ: 楼.minZ, maxZ: 楼.maxZ, 高 };
      for (let ix = Math.floor(项.minX / 建筑格边长); ix <= Math.floor(项.maxX / 建筑格边长); ix++) {
        for (let iz = Math.floor(项.minZ / 建筑格边长); iz <= Math.floor(项.maxZ / 建筑格边长); iz++) {
          const 键 = 建筑键(ix, iz);
          if (!建筑网格.has(键)) 建筑网格.set(键, []);
          建筑网格.get(键).push(项);
        }
      }
    }
  }

  function 取附近建筑(minX, maxX, minZ, maxZ) {
    const 结果 = [];
    const 见过 = new Set();
    for (let ix = Math.floor(minX / 建筑格边长); ix <= Math.floor(maxX / 建筑格边长); ix++) {
      for (let iz = Math.floor(minZ / 建筑格边长); iz <= Math.floor(maxZ / 建筑格边长); iz++) {
        const 表 = 建筑网格.get(建筑键(ix, iz));
        if (!表) continue;
        for (const 楼 of 表) {
          if (见过.has(楼)) continue;
          见过.add(楼);
          结果.push(楼);
        }
      }
    }
    return 结果;
  }

  装建筑(建筑表);

  function 在绿化地(x, z) {
    const 街区 = 取街块(x, z);
    return Boolean(街区 && 街区.park > 0.35);
  }

  function 写物件(项) {
    if (在绿化地(项.x, 项.z)) return;
    const 形态 = 形态表[项.类型];
    if (!形态) return;
    状态.物件清单.push({ 类型: 项.类型, x: 项.x, z: 项.z, 挂高: 项.挂高 ?? 0 });
    const 索引 = 取槽(形态.批);
    if (索引 < 0) return;
    if (形态.批 === '彩盒') {
      const 色号 = 遮阳篷色[Math.floor(确定性哈希(项.种子, 9) * 遮阳篷色.length) % 遮阳篷色.length];
      const 挂高 = 项.挂高 ?? 3;
      const 正弦 = Math.sin(项.朝向);
      const 余弦 = Math.cos(项.朝向);
      写实例('彩盒', 索引, 项.x + 正弦 * 0.45, 项.z + 余弦 * 0.45, 项.朝向, 形态.宽, 形态.高, 形态.深, 挂高, 色号);
      const 帘 = 取槽('彩盒');
      if (帘 >= 0) 写实例('彩盒', 帘, 项.x + 正弦 * 1.0, 项.z + 余弦 * 1.0, 项.朝向, 形态.宽, 0.34, 0.08, 挂高 - 0.2, 色号);
      return;
    }
    if (形态.批 === '霓虹') {
      const 色号 = 霓虹色[Math.floor(确定性哈希(项.种子, 11) * 霓虹色.length) % 霓虹色.length];
      const 挂高 = (项.挂高 ?? 3) + 1.3;
      写实例('霓虹', 索引, 项.x - Math.sin(项.朝向) * 0.06, 项.z - Math.cos(项.朝向) * 0.06, 项.朝向, 形态.宽, 形态.高, 形态.深, 挂高, 色号);
      return;
    }
    const 抖动 = 形态.抬升 <= 0.05 ? 1 : 0.84 + 确定性哈希(项.种子, 23) * 0.34;
    写实例(形态.批, 索引, 项.x, 项.z, 项.朝向, 形态.宽 * 抖动, 形态.高 * 抖动, 形态.深 * 抖动, 形态.抬升 * 抖动, 形态.色);
  }

  function 取槽(名) {
    const 网格 = 批[名];
    const 索引 = 计数[名];
    if (!网格 || 索引 >= 网格.instanceMatrix.count) return -1;
    计数[名] += 1;
    return 索引;
  }

  function 局部偏移(朝向, 沿宽, 沿深) {
    const 余弦 = Math.cos(朝向);
    const 正弦 = Math.sin(朝向);
    return { x: 沿宽 * 余弦 - 沿深 * 正弦, z: -沿宽 * 正弦 - 沿深 * 余弦 };
  }

  function 写车轮(x, z, 朝向, 沿宽, 半径, 厚) {
    const 位 = 局部偏移(朝向, 沿宽, 0);
    const 索引 = 取槽('圆柱');
    if (索引 < 0) return;
    写实例('圆柱', 索引, x + 位.x, z + 位.z, 朝向, 半径 * 2, 厚, 半径 * 2, 半径, 轮胎色, Math.PI * 0.5);
  }

  function 写摊点(摊) {
    const 热狗 = 摊.类型 === '热狗车';
    const 车身 = 热狗 ? { 宽: 2.4, 高: 1.0, 深: 1.15 } : { 宽: 1.6, 高: 1.0, 深: 0.95 };
    const 顶 = 热狗 ? { 宽: 2.7, 高: 1.62, 深: 1.5 } : { 宽: 1.9, 高: 1.55, 深: 1.25 };
    const 索引 = 取槽('方盒');
    if (索引 < 0) return;
    写实例('方盒', 索引, 摊.x, 摊.z, 摊.朝向, 车身.宽, 车身.高, 车身.深, 车身.高 * 0.5 + 0.12, 热狗 ? 0xc9782c : 0x3f6a52);
    const 窗 = 取槽('方盒');
    if (窗 >= 0) 写实例('方盒', 窗, 摊.x, 摊.z, 摊.朝向, 车身.宽 * 0.82, 0.38, 车身.深 + 0.04, 车身.高 * 0.5 + 0.28, 玻璃色);
    const 沿口 = 取槽('方盒');
    if (沿口 >= 0) 写实例('方盒', 沿口, 摊.x, 摊.z, 摊.朝向, 车身.宽 * 1.06, 0.08, 车身.深 * 1.08, 车身.高 + 0.16, 0x8d949a);
    const 棚 = 取槽('方盒');
    if (棚 >= 0) 写实例('方盒', 棚, 摊.x, 摊.z, 摊.朝向, 顶.宽, 0.1, 顶.深, 顶.高, 热狗 ? 0xe6ddc6 : 0x2a3b32);
    for (const [沿宽, 沿深] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) {
      const 位 = 局部偏移(摊.朝向, 沿宽 * (顶.宽 * 0.45), 沿深 * (顶.深 * 0.42));
      const 柱 = 取槽('圆柱');
      if (柱 < 0) break;
      写实例('圆柱', 柱, 摊.x + 位.x, 摊.z + 位.z, 摊.朝向, 0.07, 顶.高 - 0.1 - (车身.高 + 0.2), 0.07, (顶.高 + 车身.高 + 0.2) * 0.5, 0x3a3f45);
    }
    写车轮(摊.x, 摊.z, 摊.朝向, 热狗 ? 0.78 : 0.55, 热狗 ? 0.31 : 0.26, 0.2);
    写车轮(摊.x, 摊.z, 摊.朝向, 热狗 ? -0.78 : -0.55, 热狗 ? 0.31 : 0.26, 0.2);
    const 位 = 局部偏移(摊.朝向, 0, 顶.深 * 0.5 - 0.12);
    const 灯 = 取槽('灯');
    if (灯 >= 0) 写实例('灯', 灯, 摊.x + 位.x, 摊.z + 位.z, 摊.朝向, 0.62, 0.16, 0.18, 顶.高 + 0.14, 灯色);
  }

  function 重建(中心) {
    状态.物件清单 = [];
    状态.停车清单 = [];
    计数.圆柱 = 0;
    计数.方盒 = 0;
    计数.彩盒 = 0;
    计数.霓虹 = 0;
    计数.灯 = 0;
    计数.车 = 0;
    const 半径平方 = 街道生成半径 * 街道生成半径;
    let 物件数 = 0;
    let 车位 = 0;
    for (const 矩形 of 人行道表) {
      const cx = (矩形.minX + 矩形.maxX) * 0.5;
      const cz = (矩形.minZ + 矩形.maxZ) * 0.5;
      const dx = cx - 中心.x;
      const dz = cz - 中心.z;
      if (dx * dx + dz * dz > 半径平方) continue;
      const 档 = 街区密度(取分区(cx, cz));
      const 街边密度 = 档.街边 * 状态.密度倍率;
      const 街边上限 = Math.max(1, Math.round(街边单块上限 * 状态.密度倍率));
      const 种子 = ((Math.round(矩形.minX * 7) * 73856093) ^ (Math.round(矩形.minZ * 13) * 19349663)) >>> 0;
      const 附近建筑 = 取附近建筑(矩形.minX - 3, 矩形.maxX + 3, 矩形.minZ - 3, 矩形.maxZ + 3);
      for (const 项 of 规划人行道物件(矩形, 街边密度, 种子, 街边上限, 附近建筑)) {
        写物件(项);
        物件数 += 1;
      }
      for (const 位 of 规划路边停车(矩形, 档.停车, (种子 + 17) >>> 0)) {
        if (在绿化地(位.x, 位.z)) continue;
        const 索引 = 取槽('车');
        if (索引 < 0) break;
        const 色号 = 车身色[位.色号 % 车身色.length];
        写实例('车', 索引, 位.x, 位.z, 位.朝向, 4.2, 0.72, 1.85, 0.5, 色号);
        状态.停车清单.push({ x: 位.x, z: 位.z, 朝向: 位.朝向 });
        const 舱 = 取槽('车');
        if (舱 >= 0) 写实例('车', 舱, 位.x, 位.z, 位.朝向, 2.1, 0.5, 1.72, 0.98, 玻璃色);
        写车轮(位.x, 位.z, 位.朝向, 1.35, 0.31, 0.22);
        写车轮(位.x, 位.z, 位.朝向, -1.35, 0.31, 0.22);
        车位 += 1;
      }
    }
    for (const 摊 of 摊点表) {
      const dx = 摊.x - 中心.x;
      const dz = 摊.z - 中心.z;
      if (dx * dx + dz * dz > 半径平方) continue;
      写摊点(摊);
    }
    for (const 名 of Object.keys(批)) {
      const 网格 = 批[名];
      网格.count = 计数[名] ?? 0;
      网格.instanceMatrix.needsUpdate = true;
      if (网格.instanceColor) 网格.instanceColor.needsUpdate = true;
      网格.computeBoundingSphere();
    }
    状态.上次中心 = { x: 中心.x, z: 中心.z };
    状态.重建次数 += 1;
    状态.物件数 = 物件数;
    状态.车位 = 车位;
  }

  function 设置提示(提示) {
    const 文本 = 提示 ? 提示.文本 : '';
    if (文本 === 状态.上次提示文本) return;
    状态.上次提示文本 = 文本;
    window.dispatchEvent(new CustomEvent('leonida:world-hint', { detail: { 来源: 提示来源, 提示 } }));
  }

  function 取玩家位置() {
    const 实体 = globalThis.__game?.controllerManager?.getActiveEntity?.();
    const 位 = 实体?.position;
    if (!位 || !Number.isFinite(位.x) || !Number.isFinite(位.z)) return null;
    return { x: 位.x, z: 位.z };
  }

  function 交互(摊) {
    if (!摊) return;
    const 文本 = 摊.类型 === '热狗车' ? 文案缓存.热狗车回应 : 文案缓存.报刊摊回应;
    globalThis.__leonidaWorld?.提示?.(文本);
  }

  function 最近长椅(位置) {
    if (!位置) return null;
    let 最优 = null;
    let 最优距 = 座位半径 * 座位半径;
    for (const 项 of 状态.物件清单) {
      if (项.类型 !== '长椅') continue;
      const dx = 项.x - 位置.x;
      const dz = 项.z - 位置.z;
      const 距 = dx * dx + dz * dz;
      if (距 > 最优距) continue;
      最优距 = 距;
      最优 = 项;
    }
    return 最优;
  }

  function 发布座位(就座) {
    window.dispatchEvent(new CustomEvent('leonida:seat', { detail: { 就座, ...(就座 ? { x: 就座.x, z: 就座.z, 朝向: 就座.朝向 } : {}) } }));
  }

  function 坐下(长椅) {
    状态.就座 = { x: 长椅.x, z: 长椅.z, 朝向: 长椅.朝向 };
    发布座位(状态.就座);
    设置提示({ 文本: 取文本('交互.站起'), 按键: 世界交互按键.交互, 优先级: 座位提示优先级 });
  }

  function 起立() {
    if (!状态.就座) return;
    状态.就座 = null;
    发布座位(null);
    设置提示(null);
  }

  function 交互处理(event) {
    const 来源 = event?.detail?.来源;
    if (来源 !== 提示来源) return;
    if (状态.就座) { 起立(); return; }
    if (状态.最近长椅 && !状态.最近摊点) { 坐下(状态.最近长椅); return; }
    if (状态.最近摊点) 交互(状态.最近摊点);
  }

  window.addEventListener('leonida:world-action', 交互处理);

  function 每帧(dt, 相机位置, 夜间 = false) {
    if (状态.已销毁) return;
    const 中心 = 相机位置 && Number.isFinite(相机位置.x) ? { x: 相机位置.x, z: 相机位置.z } : null;
    if (!中心) return;
    if (需要重建(状态.上次中心, 中心)) 重建(中心);
    if (状态.夜间 !== 夜间) {
      状态.夜间 = 夜间;
      批.霓虹.visible = 夜间;
    }
    状态.刷新计时 += dt;
    if (状态.刷新计时 < 刷新间隔) return;
    状态.刷新计时 = 0;
    const 位置 = 取玩家位置();
    const 摊 = 最近摊点(位置, 摊点表);
    状态.最近摊点 = 摊;
    状态.最近长椅 = 摊 ? null : 最近长椅(位置);
    const 距摊 = 摊 && 位置 ? Math.hypot(摊.x - 位置.x, 摊.z - 位置.z) : Infinity;
    const 距椅 = 状态.最近长椅 && 位置 ? Math.hypot(状态.最近长椅.x - 位置.x, 状态.最近长椅.z - 位置.z) : Infinity;
    if (状态.就座) {
      if (!位置 || Math.hypot(位置.x - 状态.就座.x, 位置.z - 状态.就座.z) > 座位半径 + 1) 起立();
      else 设置提示({ 文本: 取文本('交互.站起'), 按键: 世界交互按键.交互, 优先级: 座位提示优先级 });
      return;
    }
    if (摊) {
      设置提示({ 文本: 取文本('街道.摊位提示').replace('{名称}', 文案缓存[摊.类型] ?? ''), 按键: 世界交互按键.交互, 优先级: 提示优先级, 距离: 距摊 });
    } else if (状态.最近长椅) {
      设置提示({ 文本: 取文本('交互.坐下'), 按键: 世界交互按键.交互, 优先级: 座位提示优先级, 距离: 距椅 });
    } else {
      设置提示(null);
    }
  }

  function 统计() {
    return {
      物件: 状态.物件数,
      车位: 状态.车位,
      摊点: 摊点表.length,
      实例: { ...计数 },
      重建次数: 状态.重建次数,
      圆心: 状态.上次中心,
      drawCalls: Object.values(批).filter((网格) => 网格.visible && 网格.count > 0).length
    };
  }

  function 明细() {
    return 状态.物件清单.map((项) => ({ ...项 }));
  }

  function 停车明细() {
    return 状态.停车清单.map((项) => ({ ...项 }));
  }

  function 销毁() {
    if (状态.已销毁) return;
    状态.已销毁 = true;
    window.removeEventListener('leonida:world-action', 交互处理);
    if (状态.就座) { 状态.就座 = null; 发布座位(null); }
    设置提示(null);
    for (const 网格 of Object.values(批)) {
      场景.remove(网格);
      网格.geometry?.dispose?.();
      网格.material?.dispose?.();
      网格.dispose?.();
    }
    单位盒.dispose();
    单位柱.dispose();
  }

  function 设置密度(倍率) {
    const 目标 = Math.max(0.1, Math.min(1.5, Number(倍率) || 1));
    if (Math.abs(目标 - 状态.密度倍率) < 1e-6) return;
    状态.密度倍率 = 目标;
    const 中心 = 状态.上次中心 ?? 取玩家位置();
    if (中心) 重建(中心);
  }

  return { 每帧, 统计, 销毁, 摊点表, 重建, 设置密度, 明细, 停车明细 };
}
