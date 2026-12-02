import * as THREE from 'three/webgpu';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { 房间内净半宽, 房间内净半深 } from '../../../shared/domain/室内场所.js';

const 材质规格 = {
  瓷砖: { color: 0xc4bda9, roughness: 0.45, metalness: 0.04 },
  墙: { color: 0xd9d2c5, roughness: 0.95, metalness: 0 },
  天花: { color: 0xeae6dd, roughness: 1, metalness: 0 },
  木: { color: 0x7c5535, roughness: 0.74, metalness: 0.03 },
  深木: { color: 0x4f3626, roughness: 0.68, metalness: 0.04 },
  金属: { color: 0x9aa3ab, roughness: 0.34, metalness: 0.82 },
  玻璃: { color: 0xc6e2e8, roughness: 0.06, metalness: 0.12, transparent: true, opacity: 0.3, depthWrite: false },
  布: { color: 0x5c6b7b, roughness: 0.96, metalness: 0 },
  黑: { color: 0x22262b, roughness: 0.38, metalness: 0.46 },
  发光: { color: 0xfdf6e2, roughness: 0.6, metalness: 0, emissive: 0xffe8b4, emissiveIntensity: 2.4 },
  暖光: { color: 0xffdcae, roughness: 0.6, metalness: 0, emissive: 0xffb45e, emissiveIntensity: 1.7 },
  商品甲: { color: 0xc2452f, roughness: 0.72, metalness: 0.02 },
  商品乙: { color: 0x2a6f97, roughness: 0.72, metalness: 0.02 },
  商品丙: { color: 0xe0a52a, roughness: 0.72, metalness: 0.02 },
  金: { color: 0xd8ab3f, roughness: 0.24, metalness: 0.94 },
  地毯: { color: 0x7b2f34, roughness: 1, metalness: 0 },
  纸箱: { color: 0xa98352, roughness: 0.95, metalness: 0 },
  植物: { color: 0x3f6b3a, roughness: 0.9, metalness: 0 },
  水: { color: 0x3f7f9a, roughness: 0.16, metalness: 0.42 }
};

const 布局地板 = {
  便利店: '瓷砖',
  当铺: '木',
  珠宝店: '瓷砖',
  小银行: '瓷砖',
  大金库: '瓷砖',
  公寓: '木',
  独栋: '木',
  汽车旅馆: '地毯',
  仓库: '瓷砖',
  办公室: '木',
  酒店: '地毯'
};

const 布局墙色 = {
  便利店: 0xdad3c4,
  当铺: 0x9f8a72,
  珠宝店: 0x2f2a32,
  小银行: 0xd7d9d2,
  大金库: 0x6d7076,
  公寓: 0xe4ded2,
  独栋: 0xe0d8c8,
  汽车旅馆: 0xc9bda9,
  仓库: 0x9a938a,
  办公室: 0xd8d3c8,
  酒店: 0xc3b9a4
};

const 布局灯光 = {
  便利店: { 色: 0xfff2d6, 强度: 26, 数量: 3 },
  当铺: { 色: 0xffdca8, 强度: 20, 数量: 3 },
  珠宝店: { 色: 0xfff3e0, 强度: 30, 数量: 4 },
  小银行: { 色: 0xf2f6ff, 强度: 34, 数量: 4 },
  大金库: { 色: 0xffe8c4, 强度: 36, 数量: 4 },
  公寓: { 色: 0xffe2b8, 强度: 19, 数量: 3 },
  独栋: { 色: 0xffe0b0, 强度: 21, 数量: 3 },
  汽车旅馆: { 色: 0xffd9a2, 强度: 17, 数量: 2 },
  仓库: { 色: 0xffeecf, 强度: 34, 数量: 4 },
  办公室: { 色: 0xf4f2ff, 强度: 28, 数量: 4 },
  酒店: { 色: 0xffdfb4, 强度: 18, 数量: 3 }
};

const 货架商品表 = {
  便利店: [
    { x: -4.375, z: 0.8, 宽: 0.85, 深: 5.6, 层高: [0.55, 1.05, 1.55], 列: 14 },
    { x: -1.625, z: 0.8, 宽: 0.85, 深: 5.6, 层高: [0.55, 1.05, 1.55], 列: 14 },
    { x: 1.125, z: 0.8, 宽: 0.85, 深: 5.6, 层高: [0.55, 1.05, 1.55], 列: 14 },
    { x: -2.6, z: 5.3, 宽: 5.2, 深: 0.9, 层高: [0.6, 1.15, 1.7], 列: 14, 冷藏: true }
  ],
  珠宝店: [
    { x: -2.9, z: 1.2, 宽: 1.2, 深: 2.4, 层高: [1.0], 列: 5, 珠宝: true },
    { x: 0, z: 1.2, 宽: 1.2, 深: 2.4, 层高: [1.0], 列: 5, 珠宝: true },
    { x: 2.9, z: 1.2, 宽: 1.2, 深: 2.4, 层高: [1.0], 列: 5, 珠宝: true }
  ],
  当铺: [
    { x: 0, z: 3.0, 宽: 5.2, 深: 0.7, 层高: [1.12], 列: 12, 珠宝: true }
  ],
  汽车旅馆: [
    { x: 4.4, z: 2.4, 宽: 0.6, 深: 2.2, 层高: [0.9, 1.5], 列: 6, 文具: true }
  ]
};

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
  return 布局地板[布局] ?? '瓷砖';
}

const 材质缓存 = new Map();

export function 创建材质库(布局) {
  const 已有 = 材质缓存.get(布局);
  if (已有) return 已有;
  const 表 = {};
  for (const [键, 规格] of Object.entries(材质规格)) {
    const 材质 = new THREE.MeshStandardMaterial({ ...规格 });
    if (键 === '墙' && 布局墙色[布局]) 材质.color.setHex(布局墙色[布局]);
    表[键] = 材质;
  }
  表.地板 = new THREE.MeshStandardMaterial({ ...材质规格[布局地板键(布局)] });
  材质缓存.set(布局, 表);
  return 表;
}

export function 释放材质库() {
}

export function 创建文字贴图(文本, { 底色 = '#12161c', 字色 = '#ffe6a8', 宽 = 512, 高 = 128, 字号 = 74 } = {}) {
  const 画布 = document.createElement('canvas');
  画布.width = 宽;
  画布.height = 高;
  const 上下文 = 画布.getContext('2d');
  上下文.fillStyle = 底色;
  上下文.fillRect(0, 0, 宽, 高);
  上下文.strokeStyle = 字色;
  上下文.lineWidth = Math.max(2, Math.round(高 * 0.03));
  上下文.strokeRect(上下文.lineWidth, 上下文.lineWidth, 宽 - 上下文.lineWidth * 2, 高 - 上下文.lineWidth * 2);
  上下文.fillStyle = 字色;
  上下文.font = `700 ${字号}px "Microsoft YaHei", "Noto Sans SC", sans-serif`;
  上下文.textAlign = 'center';
  上下文.textBaseline = 'middle';
  上下文.fillText(文本, 宽 / 2, 高 / 2);
  const 贴图 = new THREE.CanvasTexture(画布);
  贴图.colorSpace = THREE.SRGBColorSpace;
  贴图.anisotropy = 4;
  return 贴图;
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
  const 排布 = 货架商品表[规格.布局];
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
  for (const 项 of 规格.陈设) {
    收集器.盒(项.材质, 项.宽, 项.高, 项.深, 项.x, 项.底 + 项.高 / 2, 项.z, 项.旋转);
  }
  布置商品(规格, 收集器);
  const 光源 = [];
  const 灯光 = 布局灯光[规格.布局] ?? 布局灯光.便利店;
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
