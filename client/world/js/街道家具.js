import * as THREE from 'three/webgpu';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { 取文本 } from '../../locales/index.js';
import { 世界交互按键 } from './按键配置.js';
import { 取分区, 取街块 } from './城市配置.js';
import { 室内场所表 } from '../../../shared/domain/室内场所.js';
import { 街面道具表, 街面密度倍率表, 由倍率判档, 统计街面道具 } from '../../../shared/domain/街面道具.js';
import { 画质预设表 } from '../../../shared/domain/画质档.js';
import {
  创建车漆材质,
  创建车玻璃材质,
  创建金属护栏材质,
  创建混凝土材质,
  创建木质家具材质
} from './TSL材质.js';
import { 创建立面近景 } from './立面近景.js';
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

const 车身色 = [0x1b1f26, 0xc8ccd2, 0x9aa3ad, 0x5a1f24, 0x1d3b6c, 0x28382e, 0x8f7f6a];
const 灯色 = 0xfff0b8;
const 摊位上限 = 12;
const 停车上限 = 220;

const 道具抬升 = Object.fromEntries(Object.entries(街面道具表).map(([名, 规格]) => [名, 规格.抬升]));

function 合并(几何们) {
  const 平坦 = 几何们.map((几何) => (几何.index ? 几何.toNonIndexed() : 几何));
  const 结果 = mergeGeometries(平坦);
  for (const 几何 of 平坦) 几何.dispose();
  for (const 几何 of 几何们) if (!平坦.includes(几何)) 几何.dispose();
  return 结果;
}

function 立方(宽, 高, 深, x, y, z, 旋转 = 0) {
  const 几何 = new THREE.BoxGeometry(宽, 高, 深);
  if (旋转) 几何.rotateZ(旋转);
  return 几何.translate(x, y, z);
}

function 柱(半径上, 半径下, 高, x, y, z, 段 = 10) {
  return new THREE.CylinderGeometry(半径上, 半径下, 高, 段).translate(x, y, z);
}

function 垃圾桶几何() {
  return 合并([
    柱(0.21, 0.18, 0.86, 0, 0.43, 0, 12),
    柱(0.235, 0.235, 0.06, 0, 0.9, 0, 12),
    柱(0.205, 0.205, 0.05, 0, 0.96, 0, 12),
    new THREE.TorusGeometry(0.2, 0.014, 6, 14).rotateX(Math.PI / 2).translate(0, 0.72, 0)
  ]);
}

function 消防栓几何() {
  return 合并([
    柱(0.105, 0.125, 0.56, 0, 0.28, 0, 10),
    new THREE.SphereGeometry(0.105, 10, 6).scale(1, 0.6, 1).translate(0, 0.57, 0),
    柱(0.035, 0.035, 0.1, 0, 0.66, 0, 8),
    柱(0.055, 0.055, 0.16, 0.115, 0.4, 0, 8).rotateZ(Math.PI / 2),
    柱(0.055, 0.055, 0.16, -0.115, 0.4, 0, 8).rotateZ(Math.PI / 2),
    柱(0.058, 0.058, 0.14, 0, 0.4, 0.1, 8).rotateX(Math.PI / 2),
    new THREE.CylinderGeometry(0.16, 0.17, 0.04, 10).translate(0, 0.02, 0)
  ]);
}

function 邮筒几何() {
  return 合并([
    柱(0.17, 0.17, 0.86, 0, 0.43, 0, 12),
    new THREE.SphereGeometry(0.17, 12, 6, 0, Math.PI * 2, 0, Math.PI / 2).translate(0, 0.86, 0),
    立方(0.16, 0.018, 0.03, 0, 0.72, 0.171),
    立方(0.24, 0.03, 0.24, 0, 0.02, 0)
  ]);
}

function 报刊箱几何() {
  return 合并([
    立方(0.48, 0.62, 0.38, 0, 0.42, 0),
    立方(0.42, 0.34, 0.03, 0, 0.5, 0.2),
    立方(0.44, 0.05, 0.4, 0, 0.76, 0),
    立方(0.06, 0.16, 0.06, -0.18, 0.08, 0.14),
    立方(0.06, 0.16, 0.06, 0.18, 0.08, 0.14)
  ]);
}

function 长椅几何() {
  const 板 = [];
  for (const 纵 of [-0.16, 0.0, 0.16]) 板.push(立方(1.78, 0.045, 0.14, 0, 0.44, 纵));
  for (const 层 of [0, 1, 2]) 板.push(立方(1.78, 0.1, 0.04, 0, 0.58 + 层 * 0.14, -0.26, 0));
  for (const 横 of [-0.72, 0.72]) {
    板.push(立方(0.06, 0.44, 0.5, 横, 0.22, 0));
    板.push(立方(0.06, 0.46, 0.05, 横, 0.66, -0.26));
  }
  return 合并(板);
}

function 路牌几何() {
  return 合并([
    柱(0.045, 0.05, 2.06, 0, 1.03, 0, 8),
    立方(0.72, 0.16, 0.02, 0.22, 1.98, 0.02),
    立方(0.6, 0.14, 0.02, -0.2, 1.72, 0.02)
  ]);
}

function 交通锥几何() {
  return 合并([
    立方(0.32, 0.03, 0.32, 0, 0.015, 0),
    new THREE.ConeGeometry(0.12, 0.58, 9).translate(0, 0.32, 0),
    柱(0.085, 0.085, 0.06, 0, 0.34, 0, 9)
  ]);
}

function 路障几何() {
  return 合并([
    立方(1.86, 0.24, 0.44, 0, 0.12, 0),
    立方(1.7, 0.34, 0.3, 0, 0.41, 0),
    立方(1.5, 0.22, 0.2, 0, 0.72, 0),
    立方(0.1, 0.06, 0.46, -0.8, 0.82, 0),
    立方(0.1, 0.06, 0.46, 0.8, 0.82, 0)
  ]);
}

function 停车计时器几何() {
  return 合并([
    柱(0.045, 0.05, 1.16, 0, 0.58, 0, 8),
    立方(0.14, 0.26, 0.14, 0, 1.3, 0),
    立方(0.1, 0.08, 0.02, 0, 1.36, 0.072)
  ]);
}

function 立牌几何() {
  return 合并([
    立方(0.72, 0.9, 0.03, 0, 0.56, 0, 0.06),
    立方(0.72, 0.9, 0.03, 0, 0.56, 0.16, -0.06),
    立方(0.72, 0.04, 0.3, 0, 1.03, 0.08)
  ]);
}

function 花箱几何() {
  return 合并([
    立方(1.04, 0.46, 0.5, 0, 0.25, 0),
    立方(1.1, 0.06, 0.56, 0, 0.5, 0),
    立方(0.9, 0.06, 0.4, 0, 0.46, 0)
  ]);
}

function 遮阳篷几何() {
  const 面 = [];
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2, b = ((i + 1) / 6) * Math.PI * 2;
    const 几何 = new THREE.BufferGeometry();
    几何.setAttribute('position', new THREE.Float32BufferAttribute([
      0, 0.12, 0,
      Math.cos(b) * 1.2, -0.14, Math.sin(b) * 0.55,
      Math.cos(a) * 1.2, -0.14, Math.sin(a) * 0.55
    ], 3));
    几何.computeVertexNormals();
    几何.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(6), 2));
    面.push(几何);
  }
  面.push(立方(2.42, 0.16, 0.06, 0, -0.16, 0.55));
  return 合并(面);
}

function 霓虹几何() {
  return 合并([
    立方(2.2, 0.8, 0.09, 0, 0.4, 0),
    立方(2.24, 0.06, 0.14, 0, 0.82, 0),
    立方(2.24, 0.06, 0.14, 0, -0.02, 0)
  ]);
}

function 井盖几何() {
  return 合并([
    new THREE.CylinderGeometry(0.27, 0.27, 0.04, 16).translate(0, 0.02, 0),
    new THREE.TorusGeometry(0.268, 0.016, 5, 18).rotateX(Math.PI / 2).translate(0, 0.04, 0),
    立方(0.26, 0.02, 0.04, 0, 0.05, 0),
    立方(0.04, 0.02, 0.26, 0, 0.05, 0)
  ]);
}

function 地贴几何() {
  return 立方(1.4, 0.02, 1.4, 0, 0.01, 0);
}

function 围挡几何() {
  return 合并([
    立方(1.8, 0.96, 0.06, 0, 0.6, 0),
    立方(0.08, 1.1, 0.08, -0.85, 0.55, 0),
    立方(0.08, 1.1, 0.08, 0.85, 0.55, 0),
    立方(1.86, 0.06, 0.16, 0, 1.08, 0)
  ]);
}

function 交通标志牌几何() {
  const 八角 = new THREE.CylinderGeometry(0.34, 0.34, 0.03, 8).rotateX(Math.PI / 2).translate(0, 2.02, 0.03);
  return 合并([
    柱(0.042, 0.05, 2.16, 0, 1.08, 0, 8),
    八角,
    立方(0.56, 0.16, 0.02, 0, 1.5, 0.03)
  ]);
}

const 几何构建器 = {
  垃圾桶: 垃圾桶几何,
  消防栓: 消防栓几何,
  邮筒: 邮筒几何,
  报刊箱: 报刊箱几何,
  长椅: 长椅几何,
  路牌: 路牌几何,
  交通锥: 交通锥几何,
  路障: 路障几何,
  停车计时器: 停车计时器几何,
  立牌: 立牌几何,
  花箱: 花箱几何,
  遮阳篷: 遮阳篷几何,
  霓虹招牌: 霓虹几何,
  井盖: 井盖几何,
  地贴: 地贴几何,
  围挡: 围挡几何,
  交通标志牌: 交通标志牌几何
};

const 道具底色 = Object.freeze({
  垃圾桶: 0x272c31,
  消防栓: 0xb8322a,
  邮筒: 0x163f7a,
  报刊箱: 0x2c6ba8,
  长椅: 0x8a5a34,
  路牌: 0xa8b0b6,
  交通锥: 0xd8551f,
  路障: 0xb4b0a6,
  停车计时器: 0x4c525a,
  立牌: 0x6f4a2e,
  花箱: 0x3a5c34,
  遮阳篷: 0x8c2f2f,
  霓虹招牌: 0x1d2226,
  井盖: 0x4b4f51,
  地贴: 0x3a3f45,
  围挡: 0xa8865a,
  交通标志牌: 0xd8d8d2
});

function 建道具材质(名) {
  const 族 = 街面道具表[名].族;
  const 底 = 道具底色[名] ?? 0x9aa3a1;
  if (族 === '金属') return 创建金属护栏材质({ 底, 风化: 名 === '消防栓' || 名 === '交通锥' ? 0.86 : 0.48 });
  if (族 === '混凝土') return 创建混凝土材质({ 基色: 底, 污渍: 0.62, 板缝间距: 1.4 });
  return 创建木质家具材质({ 底色: 底 });
}

function 停放车几何() {
  const 车身 = 合并([
    立方(1.82, 0.56, 4.3, 0, 0.62, 0),
    立方(1.6, 0.5, 2.3, 0, 1.12, -0.1),
    立方(1.66, 0.18, 0.5, 0, 1.36, -0.4),
    立方(1.7, 0.1, 4.1, 0, 0.9, 0)
  ]);
  const 玻璃 = 合并([
    立方(1.52, 0.34, 0.06, 0, 1.16, 1.06),
    立方(1.52, 0.3, 0.06, 0, 1.16, -1.26),
    立方(0.04, 0.32, 1.8, 0.79, 1.14, -0.1),
    立方(0.04, 0.32, 1.8, -0.79, 1.14, -0.1)
  ]);
  const 轮胎 = 合并([
    柱(0.31, 0.31, 0.18, 0.9, 0.31, 1.4, 10).rotateZ(Math.PI / 2),
    柱(0.31, 0.31, 0.18, -0.9, 0.31, 1.4, 10).rotateZ(Math.PI / 2),
    柱(0.31, 0.31, 0.18, 0.9, 0.31, -1.4, 10).rotateZ(Math.PI / 2),
    柱(0.31, 0.31, 0.18, -0.9, 0.31, -1.4, 10).rotateZ(Math.PI / 2)
  ]);
  return { 车身, 玻璃, 轮胎 };
}

export function 创建街道家具({ 场景, 人行道表 = [], 摊点锚点 = null, 建筑表 = [] }) {
  const 批 = {};
  const 矩阵 = new THREE.Matrix4();
  const 四元 = new THREE.Quaternion();
  const 位置向量 = new THREE.Vector3();
  const 尺度向量 = new THREE.Vector3();
  const 轴 = new THREE.Vector3(0, 1, 0);

  const 摊位表 = 摊点锚点 ?? Object.values(室内场所表).map((场所) => ({ x: 场所.锚点.x, z: 场所.锚点.z, 名称键: 场所.名称键 }));
  const 摊点表 = 规划摊点(摊位表.filter((锚点) => Number.isFinite(锚点.x) && Number.isFinite(锚点.z)), 20261202);

  const 单位盒 = new THREE.BoxGeometry(1, 1, 1);

  function 建批(名, 几何, 材质, 容量, 投影 = true) {
    const 网格 = new THREE.InstancedMesh(几何, 材质, 容量);
    网格.name = `街道家具_${名}`;
    网格.count = 0;
    网格.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    网格.castShadow = false;
    网格.receiveShadow = 投影;
    网格.userData.投影 = 投影;
    网格.frustumCulled = true;
    场景.add(网格);
    批[名] = 网格;
    return 网格;
  }

  for (const 名 of Object.keys(街面道具表)) {
    const 几何 = 几何构建器[名]();
    建批(名, 几何, 建道具材质(名), 街面道具表[名].容量, 名 !== '地贴' && 名 !== '井盖');
  }

  const 摊位车身材质 = 创建车漆材质(0xc9782c);
  const 摊位棚材质 = 创建金属护栏材质({ 底: 0xe2ded0, 风化: 0.7 });
  const 摊位玻璃材质 = 创建车玻璃材质(0x27323a);
  const 摊位灯材质 = new THREE.MeshBasicNodeMaterial({ color: 灯色 });
  建批('摊位车身', new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0), 摊位车身材质, 摊位上限);
  建批('摊位棚', new THREE.BoxGeometry(1, 1, 1), 摊位棚材质, 摊位上限);
  建批('摊位玻璃', new THREE.BoxGeometry(1, 1, 1), 摊位玻璃材质, 摊位上限, false);
  建批('摊位灯', new THREE.BoxGeometry(0.62, 0.14, 0.16), 摊位灯材质, 摊位上限, false);

  const 车辆几何 = 停放车几何();
  车身色.slice(0, 4).forEach((色号, i) => 建批(`停放车${i}`, 车辆几何.车身, 创建车漆材质(色号), 停车上限));
  建批('停放车玻璃', 车辆几何.玻璃, 创建车玻璃材质(0x1c242c), 停车上限, false);
  建批('停放车轮', 车辆几何.轮胎, 创建金属护栏材质({ 底: 0x1a1c1f, 风化: 0.85 }), 停车上限);

  const 计数 = Object.fromEntries(Object.keys(批).map((名) => [名, 0]));

  const 文案缓存 = {
    热狗车: 取文本('街道.热狗车'),
    报刊摊: 取文本('街道.报刊摊'),
    热狗车回应: 取文本('街道.热狗车回应'),
    报刊摊回应: 取文本('街道.报刊摊回应')
  };

  const 状态 = {
    密度倍率: 1,
    输入倍率: 0,
    档位: 'high',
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

  const 立面近景 = 创建立面近景({ 场景, 建筑表 });

  const 侧轴 = new THREE.Vector3(1, 0, 0);
  const 倾转 = new THREE.Quaternion();

  function 写实例(名, x, z, 朝向, 宽, 高, 深, 抬升, 倾角 = 0, 缩放 = 1) {
    const 网格 = 批[名];
    if (!网格 || 计数[名] >= 网格.instanceMatrix.count) return false;
    四元.setFromAxisAngle(轴, 朝向);
    if (倾角 !== 0) {
      倾转.setFromAxisAngle(侧轴, 倾角);
      四元.multiply(倾转);
    }
    位置向量.set(x, 抬升, z);
    尺度向量.set(宽 * 缩放, 高 * 缩放, 深 * 缩放);
    矩阵.compose(位置向量, 四元, 尺度向量);
    网格.setMatrixAt(计数[名]++, 矩阵);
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
    const 规格 = 街面道具表[项.类型];
    if (!规格) return;
    状态.物件清单.push({ 类型: 项.类型, x: 项.x, z: 项.z, 挂高: 项.挂高 ?? 0 });
    const 抖动 = 0.9 + 确定性哈希(项.种子 ?? 0, 23) * 0.2;
    if (项.类型 === '遮阳篷') {
      写实例('遮阳篷', 项.x, 项.z, 项.朝向, 1, 1, 1, 项.挂高 ?? 3.2, 0, 抖动);
      return;
    }
    if (项.类型 === '霓虹招牌') {
      写实例('霓虹招牌', 项.x, 项.z, 项.朝向, 1, 1, 1, (项.挂高 ?? 3) + 1.1, 0, 抖动);
      return;
    }
    const 抬升 = 道具抬升[项.类型] ?? 规格.抬升;
    写实例(项.类型, 项.x, 项.z, 项.朝向, 1, 1, 1, 抬升, 0, 抖动);
  }

  function 写摊点(摊, 序号) {
    const 热狗 = 摊.类型 === '热狗车';
    const 缩放 = 热狗 ? 1 : 0.78;
    const 车身宽 = 1.9 * 缩放, 车身高 = 0.9 * 缩放, 车身深 = 2.4 * 缩放;
    if (!写实例('摊位车身', 摊.x, 摊.z, 摊.朝向, 车身宽, 车身高, 车身深, 0.22)) return;
    const 顶高 = 2.5 * 缩放;
    写实例('摊位棚', 摊.x, 摊.z, 摊.朝向, 车身宽 * 1.32, 0.1, 车身深 * 0.94, 顶高);
    写实例('摊位玻璃', 摊.x, 摊.z, 摊.朝向, 车身宽 * 0.92, 0.38 * 缩放, 车身深 * 1.02, 0.22 + 车身高 * 0.6);
    const 正弦 = Math.sin(摊.朝向), 余弦 = Math.cos(摊.朝向);
    写实例('摊位灯', 摊.x + 正弦 * 0.72 * 缩放, 摊.z + 余弦 * 0.72 * 缩放, 摊.朝向, 0.62, 0.14, 0.16, 顶高 - 0.12);
    void 序号;
  }

  function 写停车(位, 序号) {
    if (在绿化地(位.x, 位.z)) return;
    const 名 = `停放车${序号 % 4}`;
    if (!写实例(名, 位.x, 位.z, 位.朝向, 1, 1, 1, 0)) return;
    写实例('停放车玻璃', 位.x, 位.z, 位.朝向, 1, 1, 1, 0);
    写实例('停放车轮', 位.x, 位.z, 位.朝向, 1, 1, 1, 0);
    状态.停车清单.push({ x: 位.x, z: 位.z, 朝向: 位.朝向 });
  }

  function 重建(中心) {
    状态.物件清单 = [];
    状态.停车清单 = [];
    for (const 名 of Object.keys(计数)) 计数[名] = 0;
    const 半径平方 = 街道生成半径 * 街道生成半径;
    let 物件数 = 0;
    let 车位 = 0;
    const 档位系数 = 街面密度倍率表[状态.档位] ?? 1;
    for (const 矩形 of 人行道表) {
      const cx = (矩形.minX + 矩形.maxX) * 0.5;
      const cz = (矩形.minZ + 矩形.maxZ) * 0.5;
      const dx = cx - 中心.x;
      const dz = cz - 中心.z;
      if (dx * dx + dz * dz > 半径平方) continue;
      const 档 = 街区密度(取分区(cx, cz));
      const 街边密度 = 档.街边 * 档位系数;
      const 街边上限 = Math.max(1, Math.round(街边单块上限 * 档位系数));
      const 种子 = ((Math.round(矩形.minX * 7) * 73856093) ^ (Math.round(矩形.minZ * 13) * 19349663)) >>> 0;
      const 附近建筑 = 取附近建筑(矩形.minX - 3, 矩形.maxX + 3, 矩形.minZ - 3, 矩形.maxZ + 3);
      for (const 项 of 规划人行道物件(矩形, 街边密度, 种子, 街边上限, 附近建筑)) {
        写物件(项);
        物件数 += 1;
      }
      for (const 位 of 规划路边停车(矩形, 档.停车 * 档位系数, (种子 + 17) >>> 0)) {
        写停车(位, 车位);
        if (状态.停车清单.length >= 停车上限) break;
        车位 += 1;
      }
    }
    for (const [序号, 摊] of 摊点表.entries()) {
      if (Math.hypot(摊.x - 中心.x, 摊.z - 中心.z) > 街道生成半径) continue;
      写摊点(摊, 序号);
    }
    for (const 名 of Object.keys(批)) {
      const 网格 = 批[名];
      网格.count = Math.max(0, 计数[名]);
      网格.instanceMatrix.needsUpdate = true;
      网格.castShadow = Boolean(网格.userData.投影) && 网格.count > 0;
      if (网格.count === 0) { 网格.visible = false; continue; }
      网格.visible = true;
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
    立面近景.每帧(中心);
    if (需要重建(状态.上次中心, 中心)) 重建(中心);
    if (状态.夜间 !== 夜间) {
      状态.夜间 = 夜间;
      批.霓虹招牌.visible = 夜间 && 批.霓虹招牌.count > 0;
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
      档位: 状态.档位,
      密度倍率: 街面密度倍率表[状态.档位] ?? 1,
      重建次数: 状态.重建次数,
      圆心: 状态.上次中心,
      立面近景: 立面近景.统计(),
      drawCalls: Object.values(批).filter((网格) => 网格.visible && 网格.count > 0).length
    };
  }

  function 明细() {
    return 状态.物件清单.map((项) => ({ ...项 }));
  }

  function 停车明细() {
    return 状态.停车清单.map((项) => ({ ...项 }));
  }

  function 街面统计() {
    const 相机 = globalThis.__game?.camera?.position;
    const 中心 = 相机 ? { x: 相机.x, z: 相机.z } : 取玩家位置() ?? { x: 0, z: 0 };
    const 计数结果 = 统计街面道具(状态.物件清单, 中心);
    return {
      中心,
      道具: 计数结果,
      车位: 状态.停车清单.length,
      档位: 状态.档位,
      密度: 街面密度倍率表[状态.档位] ?? 1,
      立面近景: 立面近景.统计(),
      近楼: 近处建筑细节()
    };
  }

  function 距离矩形(楼, x, z) {
    const dx = Math.max(楼.minX - x, 0, x - 楼.maxX);
    const dz = Math.max(楼.minZ - z, 0, z - 楼.maxZ);
    return Math.hypot(dx, dz);
  }

  function 近处建筑细节() {
    const 相机 = globalThis.__game?.camera?.position;
    if (!相机) return null;
    let 最优 = null;
    let 最优距 = Infinity;
    for (const 楼 of 建筑表) {
      if (!楼 || !Number.isFinite(楼.minX) || (Number(楼.maxY) || 0) < 6) continue;
      const 距 = 距离矩形(楼, 相机.x, 相机.z);
      if (距 > 20 || 距 >= 最优距) continue;
      最优距 = 距;
      最优 = 楼;
    }
    if (!最优) return { 距: null, 种类: [], 数: 0 };
    const 种类 = new Set(['窗格']);
    const 细 = 最优.细节;
    if (细) {
      if (细.cornices?.length) 种类.add('檐口');
      if (细.waterTowers?.length) 种类.add('屋顶水塔');
      if (细.hvacUnits?.length) 种类.add('屋顶机组');
      if (细.fireEscapes?.length) 种类.add('防火梯');
      if (细.awnings?.length) 种类.add('店面雨棚');
      if (细.scaffoldSheds?.length) 种类.add('施工棚');
    }
    for (const 名 of 立面近景.种类(最优)) 种类.add(名);
    for (const 项 of 状态.物件清单) {
      const 距 = 距离矩形(最优, 项.x, 项.z);
      if (距 > 4) continue;
      if (项.类型 === '遮阳篷') 种类.add('遮阳篷');
      else if (项.类型 === '霓虹招牌' || 项.类型 === '立牌') 种类.add('招牌');
    }
    return { 距: Number(最优距.toFixed(2)), 种类: [...种类], 数: 种类.size };
  }

  function 销毁() {
    if (状态.已销毁) return;
    状态.已销毁 = true;
    window.removeEventListener('leonida:world-action', 交互处理);
    window.removeEventListener('leonida:quality', 档位处理);
    if (状态.就座) { 状态.就座 = null; 发布座位(null); }
    设置提示(null);
    立面近景.销毁();
    for (const 网格 of Object.values(批)) {
      场景.remove(网格);
      网格.geometry?.dispose?.();
      网格.material?.dispose?.();
      网格.dispose?.();
    }
    单位盒.dispose();
  }

  function 应用档位(档) {
    const 预设 = 画质预设表[档];
    if (!预设) return;
    const 档变了 = 状态.档位 !== 档;
    状态.档位 = 档;
    const 半径变了 = 立面近景.设置半径(预设.立面近景半径米);
    if (!档变了 && !半径变了) return;
    const 中心 = 状态.上次中心 ?? 取玩家位置();
    if (中心) 重建(中心);
  }

  function 档位处理(event) {
    const 档 = event?.detail?.档位;
    if (typeof 档 === 'string') 应用档位(档);
  }

  window.addEventListener('leonida:quality', 档位处理);

  function 设置密度(倍率) {
    const 目标 = Math.max(0.1, Math.min(1.5, Number(倍率) || 1));
    if (Math.abs(目标 - 状态.输入倍率) < 1e-6) return;
    状态.输入倍率 = 目标;
    应用档位(由倍率判档(目标));
  }

  globalThis.__GTA6街面 = { 统计: 街面统计, 近处建筑细节, 立面近景: () => 立面近景.统计() };

  return { 每帧, 统计, 销毁, 摊点表, 重建, 设置密度, 明细, 停车明细, 街面统计, 近处建筑细节 };
}
