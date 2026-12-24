import * as THREE from 'three/webgpu';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { 房间内净半宽, 房间内净半深 } from '../../../shared/domain/室内场所.js';
import { 布局外观表, 布局商品架, 色温转色 } from '../../../shared/domain/室内陈设表.js';
import { 铺陈设件 } from './室内家具.js';

export { 色温转色 };

const 材质规格 = {
  瓷砖: { color: 0xc8c2b2, roughness: 0.42, metalness: 0.05, 贴图: '瓷砖' },
  墙: { color: 0xdcd6c8, roughness: 0.94, metalness: 0, 贴图: '灰泥' },
  天花: { color: 0xece8df, roughness: 0.96, metalness: 0, 贴图: '灰泥' },
  木: { color: 0x8a5f3a, roughness: 0.68, metalness: 0.02, 贴图: '木纹' },
  深木: { color: 0x6b4a30, roughness: 0.58, metalness: 0.03, 贴图: '木纹' },
  门板: { color: 0xa9805a, roughness: 0.52, metalness: 0.02, 贴图: '木纹' },
  金属: { color: 0x9aa3ab, roughness: 0.38, metalness: 0.7 },
  不锈钢: { color: 0xb9c1c8, roughness: 0.24, metalness: 0.86 },
  玻璃: { color: 0xcfe6ea, roughness: 0.05, metalness: 0.2, transparent: true, opacity: 0.26, depthWrite: false },
  布: { color: 0x5c6b7b, roughness: 0.94, metalness: 0, 贴图: '织物' },
  织物: { color: 0xb9b3a4, roughness: 0.96, metalness: 0, 贴图: '织物' },
  皮革: { color: 0x4a3a33, roughness: 0.52, metalness: 0.03, 贴图: '皮革' },
  黑: { color: 0x2b2f34, roughness: 0.42, metalness: 0.32 },
  屏幕: { color: 0x101418, roughness: 0.14, metalness: 0.1, emissive: 0x1b2b3a, emissiveIntensity: 0.35 },
  发光: { color: 0xfdf6e2, roughness: 0.6, metalness: 0, emissive: 0xffe8b4, emissiveIntensity: 2.2 },
  暖光: { color: 0xffdcae, roughness: 0.6, metalness: 0, emissive: 0xffb45e, emissiveIntensity: 1.6 },
  商品甲: { color: 0xc2452f, roughness: 0.7, metalness: 0.02 },
  商品乙: { color: 0x2a6f97, roughness: 0.7, metalness: 0.02 },
  商品丙: { color: 0xe0a52a, roughness: 0.7, metalness: 0.02 },
  金: { color: 0xd8ab3f, roughness: 0.28, metalness: 0.8 },
  地毯: { color: 0x7b2f34, roughness: 1, metalness: 0, 贴图: '织物' },
  纸箱: { color: 0xa98352, roughness: 0.94, metalness: 0 },
  植物: { color: 0x3f6b3a, roughness: 0.88, metalness: 0 },
  水: { color: 0x3f7f9a, roughness: 0.1, metalness: 0.4 },
  陶瓷: { color: 0xe9e7e1, roughness: 0.16, metalness: 0.04 },
  漆面: { color: 0xd6d2c8, roughness: 0.44, metalness: 0.06 }
};

const 贴图缓存 = new Map();

function 噪声(x, y, 种子) {
  const 值 = Math.sin(x * 12.9898 + y * 78.233 + 种子 * 37.719) * 43758.5453;
  return 值 - Math.floor(值);
}

function 画贴图(键, 类型 = 键) {
  if (typeof document === 'undefined') return null;
  const 已有 = 贴图缓存.get(键);
  if (已有) return 已有;
  const 宽 = 256;
  const 画布 = document.createElement('canvas');
  画布.width = 宽;
  画布.height = 宽;
  const 上 = 画布.getContext('2d');
  const 像 = 上.createImageData(宽, 宽);
  const 写 = (x, y, r, g, b) => {
    const i = (y * 宽 + x) * 4;
    像.data[i] = r;
    像.data[i + 1] = g;
    像.data[i + 2] = b;
    像.data[i + 3] = 255;
  };
  if (类型 === '木纹') {
    for (let y = 0; y < 宽; y++) {
      for (let x = 0; x < 宽; x++) {
        const 纹 = Math.sin((x * 0.16) + Math.sin(y * 0.028) * 4.2) * 0.5 + 0.5;
        const 斑 = 噪声(Math.floor(x / 3), Math.floor(y / 3), 1) * 0.18;
        const 亮 = 198 + 纹 * 34 + 斑 * 60 - 30;
        写(x, y, Math.min(255, 亮 * 1.02), Math.min(255, 亮 * 0.86), Math.min(255, 亮 * 0.66));
      }
    }
    for (let y = 0; y < 宽; y += 64) for (let x = 0; x < 宽; x++) 写(x, y, 96, 70, 48);
  } else if (类型 === '瓷砖') {
    for (let y = 0; y < 宽; y++) {
      for (let x = 0; x < 宽; x++) {
        const 缝 = (x % 32 < 2) || (y % 32 < 2);
        const 杂 = 噪声(Math.floor(x / 2), Math.floor(y / 2), 3) * 14;
        const 亮 = 缝 ? 168 : 236 + 杂;
        写(x, y, 亮, 亮 * 0.985, 亮 * 0.95);
      }
    }
  } else if (类型 === '灰泥') {
    for (let y = 0; y < 宽; y++) {
      for (let x = 0; x < 宽; x++) {
        const 杂 = 噪声(x, y, 5) * 12 + 噪声(Math.floor(x / 6), Math.floor(y / 6), 7) * 10;
        const 亮 = 232 + 杂 - 11;
        写(x, y, 亮, 亮 * 0.99, 亮 * 0.96);
      }
    }
  } else if (类型 === '织物') {
    for (let y = 0; y < 宽; y++) {
      for (let x = 0; x < 宽; x++) {
        const 编 = ((x + y) % 4 < 2 ? 8 : -8) + ((x % 8 < 4) ? 4 : -4);
        const 杂 = 噪声(x, y, 9) * 10;
        const 亮 = 224 + 编 + 杂 - 7;
        写(x, y, 亮, 亮 * 0.98, 亮 * 0.95);
      }
    }
  } else {
    for (let y = 0; y < 宽; y++) {
      for (let x = 0; x < 宽; x++) {
        const 杂 = 噪声(Math.floor(x / 2), Math.floor(y / 2), 11) * 22;
        const 亮 = 214 + 杂 - 11;
        写(x, y, 亮, 亮 * 0.97, 亮 * 0.93);
      }
    }
  }
  上.putImageData(像, 0, 0);
  const 贴图 = new THREE.CanvasTexture(画布);
  贴图.wrapS = THREE.RepeatWrapping;
  贴图.wrapT = THREE.RepeatWrapping;
  贴图.colorSpace = THREE.SRGBColorSpace;
  贴图.anisotropy = 4;
  贴图缓存.set(键, 贴图);
  return 贴图;
}

function 哈希(值) {
  const 数 = Math.sin(值 * 12.9898) * 43758.5453;
  return 数 - Math.floor(数);
}

export class 构件收集器 {
  constructor() {
    this.分组 = new Map();
  }

  几何(材质, 几何体, 矩阵) {
    const 副本 = 几何体.clone();
    if (矩阵) 副本.applyMatrix4(矩阵);
    let 列表 = this.分组.get(材质);
    if (!列表) this.分组.set(材质, (列表 = []));
    列表.push(副本);
  }

  盒(材质, 宽, 高, 深, x, y, z, 旋转 = 0) {
    if (!(宽 > 0) || !(高 > 0) || !(深 > 0)) return;
    const 几何体 = new THREE.BoxGeometry(宽, 高, 深);
    const 矩阵 = new THREE.Matrix4();
    if (旋转) {
      矩阵.compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), 旋转), new THREE.Vector3(1, 1, 1));
    } else {
      矩阵.makeTranslation(x, y, z);
    }
    this.几何(材质, 几何体, 矩阵);
    几何体.dispose();
  }

  圆柱(材质, 半径, 高, x, y, z, 分段 = 16) {
    const 几何体 = new THREE.CylinderGeometry(半径, 半径, 高, 分段);
    const 矩阵 = new THREE.Matrix4().makeTranslation(x, y, z);
    this.几何(材质, 几何体, 矩阵);
    几何体.dispose();
  }

  球(材质, 半径, x, y, z, 分段 = 10) {
    if (!(半径 > 0)) return;
    const 几何体 = new THREE.SphereGeometry(半径, 分段, Math.max(4, Math.round(分段 * 0.7)));
    const 矩阵 = new THREE.Matrix4().makeTranslation(x, y, z);
    this.几何(材质, 几何体, 矩阵);
    几何体.dispose();
  }

  完成(材质表) {
    const 组 = new THREE.Group();
    const 网格表 = [];
    for (const [材质键, 列表] of this.分组) {
      const 材质 = 材质表[材质键];
      if (!材质 || !列表.length) {
        for (const 几何体 of 列表) 几何体.dispose();
        continue;
      }
      const 合并 = mergeGeometries(列表, false);
      for (const 几何体 of 列表) 几何体.dispose();
      if (!合并) continue;
      合并.computeBoundingSphere();
      const 网格 = new THREE.Mesh(合并, 材质);
      网格.name = `室内构件:${材质键}`;
      网格.castShadow = false;
      网格.receiveShadow = true;
      组.add(网格);
      网格表.push(网格);
    }
    this.分组.clear();
    return { 组, 网格表 };
  }
}

export function 布局地板键(布局) {
  return 布局外观表[布局]?.地板 ?? '瓷砖';
}

const 材质缓存 = new Map();

function 建材质(键, 规格, 贴图前缀) {
  const { 贴图: 贴图名, ...参数 } = 规格;
  const 材质 = new THREE.MeshStandardMaterial(参数);
  if (贴图名) {
    const 贴图 = 画贴图(贴图前缀 ? `${贴图前缀}:${贴图名}` : 贴图名, 贴图名);
    if (贴图) 材质.map = 贴图;
  }
  return 材质;
}

export function 创建材质库(布局) {
  const 已有 = 材质缓存.get(布局);
  if (已有) return 已有;
  const 表 = {};
  const 独立贴图 = new Set(['地板', '墙', '天花']);
  for (const [键, 规格] of Object.entries(材质规格)) {
    const 材质 = 建材质(键, 规格, 独立贴图.has(键) ? 布局 : '');
    const 外观 = 布局外观表[布局];
    if (键 === '墙' && 外观) 材质.color.setHex(外观.墙色);
    表[键] = 材质;
  }
  const 地板键 = 布局地板键(布局);
  表.地板 = 建材质(地板键, 材质规格[地板键], 布局);
  材质缓存.set(布局, 表);
  return 表;
}

export function 创建电视材质(材质库) {
  const 屏幕 = 材质库.屏幕.clone();
  屏幕.name = '室内电视屏幕';
  return 屏幕;
}

export function 设定房间贴图密度(材质库, 房间) {
  const 地板 = 材质库.地板?.map;
  if (地板) 地板.repeat.set(Math.max(2, 房间.宽 / 1.6), Math.max(2, 房间.深 / 1.6));
  for (const 键 of ['墙', '天花']) {
    const 贴图 = 材质库[键]?.map;
    if (贴图) 贴图.repeat.set(Math.max(2, 房间.宽 / 2.4), Math.max(2, 房间.层高 / 2.4));
  }
}

function 画文字格(上下文, 文本, 左, 上, 宽, 高, 底色, 字色, 字号) {
  上下文.fillStyle = 底色;
  上下文.fillRect(左, 上, 宽, 高);
  上下文.strokeStyle = 字色;
  上下文.lineWidth = Math.max(2, Math.round(高 * 0.03));
  上下文.strokeRect(左 + 上下文.lineWidth, 上 + 上下文.lineWidth, 宽 - 上下文.lineWidth * 2, 高 - 上下文.lineWidth * 2);
  上下文.fillStyle = 字色;
  上下文.font = `700 ${字号}px "Microsoft YaHei", "Noto Sans SC", sans-serif`;
  上下文.textAlign = 'center';
  上下文.textBaseline = 'middle';
  上下文.fillText(文本, 左 + 宽 / 2, 上 + 高 / 2);
}

export function 创建文字贴图(文本, { 底色 = '#12161c', 字色 = '#ffe6a8', 宽 = 512, 高 = 128, 字号 = 74 } = {}) {
  const 画布 = document.createElement('canvas');
  画布.width = 宽;
  画布.height = 高;
  const 上下文 = 画布.getContext('2d');
  画文字格(上下文, 文本, 0, 0, 宽, 高, 底色, 字色, 字号);
  const 贴图 = new THREE.CanvasTexture(画布);
  贴图.colorSpace = THREE.SRGBColorSpace;
  贴图.anisotropy = 4;
  return 贴图;
}

const 招牌图集列 = 8;
const 招牌图集行 = 8;
const 招牌格宽 = 256;
const 招牌格高 = 64;

export function 创建招牌图集(条目们, { 底色 = '#161a20', 字色 = '#ffe6a8', 字号 = 40 } = {}) {
  const 画布 = document.createElement('canvas');
  画布.width = 招牌格宽 * 招牌图集列;
  画布.height = 招牌格高 * 招牌图集行;
  const 上下文 = 画布.getContext('2d');
  const 格表 = new Map();
  const 容量 = 招牌图集列 * 招牌图集行;
  for (const 文本 of 条目们) {
    if (格表.has(文本)) continue;
    if (格表.size >= 容量) break;
    const 序 = 格表.size;
    画文字格(上下文, 文本, (序 % 招牌图集列) * 招牌格宽, Math.floor(序 / 招牌图集列) * 招牌格高, 招牌格宽, 招牌格高, 底色, 字色, 字号);
    格表.set(文本, 序);
  }
  const 贴图 = new THREE.CanvasTexture(画布);
  贴图.colorSpace = THREE.SRGBColorSpace;
  贴图.anisotropy = 4;
  const 材质 = new THREE.MeshStandardMaterial({ map: 贴图, emissive: 0xffffff, emissiveMap: 贴图, emissiveIntensity: 0.85, roughness: 0.6, metalness: 0.1 });
  材质.name = '室内招牌图集';
  return {
    贴图,
    材质,
    格数: 格表.size,
    条目数: 条目们.length,
    取几何(文本, 宽, 高) {
      const 几何 = new THREE.PlaneGeometry(宽, 高);
      const 序 = 格表.get(文本);
      if (序 === undefined) return 几何;
      const 列 = 序 % 招牌图集列;
      const 行 = Math.floor(序 / 招牌图集列);
      const u0 = 列 / 招牌图集列;
      const u1 = (列 + 1) / 招牌图集列;
      const v1 = 1 - 行 / 招牌图集行;
      const v0 = 1 - (行 + 1) / 招牌图集行;
      const uv = 几何.attributes.uv;
      for (let i = 0; i < uv.count; i++) uv.setXY(i, u0 + uv.getX(i) * (u1 - u0), v0 + uv.getY(i) * (v1 - v0));
      uv.needsUpdate = true;
      return 几何;
    },
    释放() {
      贴图.dispose();
      材质.dispose();
    }
  };
}

export function 创建招牌(文本, { 宽 = 3.2, 高 = 0.8, 底色, 字色 } = {}) {
  const 贴图 = 创建文字贴图(文本, { 底色, 字色 });
  const 材质 = new THREE.MeshStandardMaterial({ map: 贴图, emissive: 0xffffff, emissiveMap: 贴图, emissiveIntensity: 0.85, roughness: 0.6, metalness: 0.1 });
  const 网格 = new THREE.Mesh(new THREE.PlaneGeometry(宽, 高), 材质);
  网格.name = '室内招牌';
  网格.castShadow = false;
  网格.receiveShadow = false;
  return 网格;
}

export function 布置商品(规格, 收集器) {
  if (!规格.手工) return;
  const 排布 = 布局商品架(规格.布局);
  if (!排布) return;
  let 序号 = 0;
  for (const 架 of 排布) {
    const 列数 = Math.max(1, Math.floor(架.列));
    const 每行 = Math.max(1, Math.floor(架.宽 >= 2 ? 3 : 2));
    for (let 层 = 0; 层 < 架.层高.length; 层++) {
      for (let 列 = 0; 列 < 列数; 列++) {
        const 沿深 = 架.深 >= 架.宽;
        const 长度 = 沿深 ? 架.深 : 架.宽;
        const 位置 = -长度 / 2 + 0.25 + (列 * (长度 - 0.5)) / Math.max(1, 列数 - 0.001);
        for (let 行 = 0; 行 < 每行; 行++) {
          序号 += 1;
          const 横向 = (每行 === 1 ? 0 : (行 - (每行 - 1) / 2) * 0.24);
          const 宽 = 0.1 + 哈希(序号 * 3.1) * 0.08;
          const 深 = 0.16 + 哈希(序号 * 7.7) * 0.08;
          const 高 = 0.2 + 哈希(序号 * 11.3) * 0.16;
          const x = 沿深 ? 架.x + 横向 : 架.x + 位置;
          const z = 沿深 ? 架.z + 位置 : 架.z + 横向;
          const 材质 = 架.珠宝 ? '金' : 哈希(序号 * 5.5) < 0.34 ? '商品甲' : 哈希(序号 * 5.5) < 0.67 ? '商品乙' : '商品丙';
          收集器.盒(材质, 沿深 ? 深 : 宽, 高, 沿深 ? 宽 : 深, x, 架.层高[层] + 高 / 2, z);
        }
      }
    }
  }
}

export function 创建陈设(规格, 收集器) {
  const 半宽 = 房间内净半宽(规格.房间);
  const 半深 = 房间内净半深(规格.房间);
  铺陈设件(收集器, 规格.陈设);
  布置商品(规格, 收集器);
  const 光源 = [];
  const 外观 = 布局外观表[规格.布局];
  const 灯光 = 外观 ? { 色: 色温转色(外观.灯光.色温), 强度: 外观.灯光.强度, 数量: 外观.灯光.数量 } : { 色: 0xfff2d6, 强度: 26, 数量: 3 };
  const 行数 = 灯光.数量 >= 4 ? 2 : 1;
  const 列数 = 灯光.数量 >= 3 ? 2 : 1;
  for (let 行 = 0; 行 < 行数; 行++) {
    for (let 列 = 0; 列 < 列数; 列++) {
      const x = 行数 === 1 ? 0 : (行 === 0 ? -半宽 * 0.45 : 半宽 * 0.45);
      const z = 列数 === 1 ? -半深 * 0.2 : (列 === 0 ? -半深 * 0.4 : 半深 * 0.45);
      光源.push({ x, y: 规格.房间.层高 - 0.35, z, 色: 灯光.色, 强度: 灯光.强度 });
    }
  }
  return { 光源 };
}

export function 创建吊灯(规格, 收集器, 光源) {
  for (const 灯 of 光源) {
    收集器.圆柱('金属', 0.06, 0.28, 灯.x, 灯.y + 0.28, 灯.z, 10);
    收集器.圆柱('发光', 0.34, 0.1, 灯.x, 灯.y, 灯.z, 14);
  }
}
