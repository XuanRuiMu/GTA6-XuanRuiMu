import * as THREE from 'three/webgpu';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { 取文本 } from '../../locales/index.js';
import { 世界交互按键 } from './按键配置.js';
import { 取分区, 取街块 } from './城市配置.js';
import { 室内场所表 } from '../../../shared/domain/室内场所.js';
import { 街面道具表, 街面密度倍率表, 由倍率判档, 统计街面道具 } from '../../../shared/domain/街面道具.js';
import { 画质预设表 } from '../../../shared/domain/画质档.js';
import { 材质族表 } from '../../../shared/domain/材质族.js';
import { 创建立面近景 } from './立面近景.js';
import { 位置哈希 } from './随机.js';
import {
  小动物种类序,
  小动物表,
  小动物密度,
  小动物该出现,
  迁移行为,
  归类街区,
  规划人行道物件,
  规划路边停车,
  街区密度,
  需要重建,
  最近摊点,
  规划摊点,
  街道生成半径,
  街边单块上限,
  确定性哈希,
  夜间收摊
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


function 邮箱几何() {
  return 合并([
    柱(0.03, 0.035, 1.12, 0, 0.56, 0, 8),
    立方(0.46, 0.52, 0.36, 0, 0.8, 0),
    立方(0.42, 0.1, 0.05, 0, 0.94, 0.19),
    立方(0.34, 0.04, 0.03, 0, 0.74, 0.19)
  ]);
}

function 报刊亭几何() {
  return 合并([
    立方(2.1, 2.1, 1.5, 0, 1.05, 0),
    立方(2.3, 0.14, 1.7, 0, 2.18, 0),
    立方(1.5, 0.9, 0.06, 0, 1.5, 0.78),
    立方(1.6, 0.08, 0.4, 0, 1.02, 0.86),
    立方(1.4, 0.5, 0.1, 0, 1.42, 0.8)
  ]);
}

function 施工路障几何() {
  return 合并([
    立方(1.7, 0.24, 0.09, 0, 0.86, 0),
    立方(1.7, 0.24, 0.09, 0, 0.46, 0),
    立方(0.08, 1.0, 0.08, -0.74, 0.5, 0.16, 0.16),
    立方(0.08, 1.0, 0.08, 0.74, 0.5, 0.16, 0.16),
    立方(0.08, 1.0, 0.08, -0.74, 0.5, -0.16, -0.16),
    立方(0.08, 1.0, 0.08, 0.74, 0.5, -0.16, -0.16)
  ]);
}

function 水马几何() {
  return 合并([
    立方(1.36, 0.56, 0.4, 0, 0.3, 0),
    柱(0.2, 0.22, 0.6, -0.58, 0.34, 0, 8),
    柱(0.2, 0.22, 0.6, 0.58, 0.34, 0, 8),
    立方(1.4, 0.08, 0.46, 0, 0.6, 0)
  ]);
}

function 临时围栏几何() {
  const 架 = [
    立方(2.36, 0.06, 0.06, 0, 1.44, 0),
    立方(2.36, 0.06, 0.06, 0, 0.12, 0)
  ];
  for (let i = 0; i < 9; i++) 架.push(立方(0.045, 1.36, 0.045, -1.12 + i * 0.28, 0.75, 0));
  return 合并(架);
}

function 花摊几何() {
  return 合并([
    立方(1.6, 0.08, 0.9, 0, 0.78, 0),
    立方(0.08, 0.78, 0.08, -0.72, 0.39, 0.36),
    立方(0.08, 0.78, 0.08, 0.72, 0.39, 0.36),
    立方(0.08, 0.78, 0.08, -0.72, 0.39, -0.36),
    立方(0.08, 0.78, 0.08, 0.72, 0.39, -0.36),
    new THREE.CylinderGeometry(0.22, 0.16, 0.36, 10).translate(-0.42, 0.98, 0),
    new THREE.CylinderGeometry(0.22, 0.16, 0.36, 10).translate(0.06, 0.98, 0.1),
    new THREE.CylinderGeometry(0.22, 0.16, 0.36, 10).translate(0.5, 0.98, -0.08),
    new THREE.SphereGeometry(0.2, 8, 6).scale(1, 0.6, 1).translate(-0.42, 1.22, 0),
    new THREE.SphereGeometry(0.19, 8, 6).scale(1, 0.6, 1).translate(0.06, 1.22, 0.1),
    new THREE.SphereGeometry(0.2, 8, 6).scale(1, 0.6, 1).translate(0.5, 1.22, -0.08)
  ]);
}

function 鱼市摊几何() {
  return 合并([
    立方(2.4, 0.12, 1.0, 0, 0.74, 0),
    立方(0.1, 0.74, 0.1, -1.06, 0.37, 0.36),
    立方(0.1, 0.74, 0.1, 1.06, 0.37, 0.36),
    立方(0.1, 0.74, 0.1, -1.06, 0.37, -0.36),
    立方(0.1, 0.74, 0.1, 1.06, 0.37, -0.36),
    立方(0.62, 0.26, 0.5, -0.7, 0.93, 0),
    立方(0.62, 0.26, 0.5, 0.1, 0.93, 0.06),
    立方(2.4, 0.08, 1.05, 0, 1.32, 0),
    立方(0.08, 1.32, 0.08, -1.12, 0.66, 0.46),
    立方(0.08, 1.32, 0.08, 1.12, 0.66, 0.46)
  ]);
}

function 热狗摊几何() {
  return 合并([
    立方(1.7, 0.72, 1.0, 0, 0.62, 0),
    立方(1.76, 0.08, 1.06, 0, 1.02, 0),
    柱(0.3, 0.3, 0.16, -0.6, 0.3, 0.42, 10).rotateZ(Math.PI / 2),
    柱(0.3, 0.3, 0.16, 0.6, 0.3, 0.42, 10).rotateZ(Math.PI / 2),
    柱(0.3, 0.3, 0.16, -0.6, 0.3, -0.42, 10).rotateZ(Math.PI / 2),
    柱(0.3, 0.3, 0.16, 0.6, 0.3, -0.42, 10).rotateZ(Math.PI / 2),
    柱(0.02, 0.03, 1.4, 0, 1.7, 0, 6),
    new THREE.ConeGeometry(1.0, 0.34, 10).translate(0, 2.3, 0)
  ]);
}

function 冰淇淋车几何() {
  return 合并([
    立方(2.0, 1.5, 4.0, 0, 1.2, 0),
    立方(1.86, 0.7, 1.4, 0, 1.9, -0.6),
    立方(1.9, 0.12, 0.9, 0, 2.0, 1.2),
    立方(0.5, 0.4, 0.06, -0.55, 2.1, 0.72),
    立方(0.5, 0.4, 0.06, 0.55, 2.1, 0.72),
    柱(0.36, 0.36, 0.2, -0.92, 0.36, 1.3, 10).rotateZ(Math.PI / 2),
    柱(0.36, 0.36, 0.2, 0.92, 0.36, 1.3, 10).rotateZ(Math.PI / 2),
    柱(0.36, 0.36, 0.2, -0.92, 0.36, -1.3, 10).rotateZ(Math.PI / 2),
    柱(0.36, 0.36, 0.2, 0.92, 0.36, -1.3, 10).rotateZ(Math.PI / 2)
  ]);
}

function 遮阳伞几何() {
  return 合并([
    柱(0.03, 0.04, 2.2, 0, 1.1, 0, 8),
    new THREE.ConeGeometry(1.1, 0.42, 10).translate(0, 2.16, 0),
    柱(0.02, 0.02, 0.5, 0.06, 2.34, 0, 6)
  ]);
}

function 沙滩椅几何() {
  return 合并([
    立方(0.64, 0.05, 0.5, 0, 0.3, -0.12, 0.1),
    立方(0.64, 0.05, 0.46, 0, 0.52, 0.24, -0.62),
    立方(0.05, 0.4, 0.05, -0.3, 0.18, -0.34),
    立方(0.05, 0.4, 0.05, 0.3, 0.18, -0.34),
    立方(0.05, 0.72, 0.05, -0.3, 0.36, 0.36, 0.2),
    立方(0.05, 0.72, 0.05, 0.3, 0.36, 0.36, 0.2)
  ]);
}

function 冲浪板架几何() {
  const 架 = [
    立方(1.4, 0.08, 0.08, 0, 1.2, 0),
    立方(1.4, 0.08, 0.08, 0, 0.3, 0),
    立方(0.08, 1.4, 0.08, -0.68, 0.72, 0),
    立方(0.08, 1.4, 0.08, 0.68, 0.72, 0)
  ];
  for (let i = 0; i < 4; i++) {
    架.push(new THREE.BoxGeometry(0.12, 1.7, 0.05).rotateZ(0.04 * (i % 2 ? 1 : -1)).translate(-0.5 + i * 0.34, 0.85, 0.1));
  }
  return 合并(架);
}

function 广告牌几何() {
  return 合并([
    立方(4.0, 2.8, 0.24, 0, 1.9, 0),
    立方(0.12, 3.2, 0.12, -1.7, 0.8, 0),
    立方(0.12, 3.2, 0.12, 1.7, 0.8, 0),
    立方(4.06, 0.16, 0.3, 0, 3.34, 0)
  ]);
}

function LED屏几何() {
  return 合并([
    立方(2.6, 1.5, 0.14, 0, 0.85, 0),
    立方(2.74, 1.64, 0.1, 0, 0.85, -0.03),
    立方(0.1, 0.3, 0.1, -1.1, 0.1, 0),
    立方(0.1, 0.3, 0.1, 1.1, 0.1, 0)
  ]);
}

function 路灯几何() {
  return 合并([
    柱(0.09, 0.13, 6.0, 0, 3.0, 0, 8),
    柱(0.055, 0.06, 1.5, 0.68, 5.9, 0, 6).rotateZ(Math.PI / 2),
    立方(0.62, 0.14, 0.3, 1.3, 5.82, 0),
    立方(0.4, 0.05, 0.2, 1.3, 5.73, 0)
  ]);
}

function 自动售货机几何() {
  return 合并([
    立方(0.86, 1.8, 0.66, 0, 0.9, 0),
    立方(0.66, 1.3, 0.05, 0, 1.05, 0.34),
    立方(0.4, 0.18, 0.04, 0, 0.5, 0.34),
    立方(0.9, 0.1, 0.7, 0, 1.86, 0)
  ]);
}

function 公用电话几何() {
  return 合并([
    立方(0.36, 1.5, 0.3, 0, 0.75, 0),
    立方(0.3, 0.5, 0.06, 0, 1.1, 0.16),
    立方(0.12, 0.34, 0.06, 0.08, 0.92, 0.18),
    立方(0.3, 0.1, 0.08, 0, 1.56, 0.14)
  ]);
}

function 自行车架几何() {
  const 架 = [];
  for (let i = 0; i < 4; i++) 架.push(new THREE.TorusGeometry(0.32, 0.025, 6, 12, Math.PI).translate(-0.66 + i * 0.44, 0.05, 0));
  return 合并(架);
}

function 护栏几何() {
  const 架 = [
    立方(2.36, 0.06, 0.06, 0, 0.98, 0),
    立方(2.36, 0.05, 0.05, 0, 0.55, 0)
  ];
  for (let i = 0; i < 7; i++) 架.push(立方(0.045, 0.9, 0.045, -1.05 + i * 0.35, 0.5, 0));
  return 合并(架);
}

function 集装箱堆几何() {
  const 箱 = [];
  for (let 层 = 0; 层 < 2; 层++) {
    箱.push(立方(6.0, 2.5, 2.3, 0, 1.3 + 层 * 2.55, 0));
    for (let i = 0; i < 10; i++) 箱.push(立方(0.06, 2.4, 2.34, -2.7 + i * 0.6, 1.3 + 层 * 2.55, 0));
  }
  return 合并(箱);
}

function 吊机几何() {
  return 合并([
    立方(2.2, 0.5, 2.2, 0, 0.25, 0),
    柱(0.32, 0.42, 11.2, 0, 5.6, 0, 8),
    立方(6.4, 0.34, 0.5, 1.6, 11.1, 0),
    立方(0.1, 1.6, 0.08, 4.8, 9.9, 0),
    立方(0.5, 0.5, 0.5, 4.8, 9.0, 0),
    立方(2.2, 0.9, 0.9, -1.4, 10.4, 0)
  ]);
}

function 救生员塔几何() {
  const 架 = [
    立方(1.7, 0.12, 1.6, 0, 2.1, 0),
    立方(1.5, 0.9, 1.4, 0, 2.64, 0),
    立方(1.9, 0.1, 1.8, 0, 3.2, 0),
    立方(1.9, 1.0, 0.08, 0, 3.72, 0.86, 0.18)
  ];
  for (const 横 of [-0.72, 0.72]) for (const 纵 of [-0.68, 0.68]) 架.push(立方(0.1, 2.1, 0.1, 横, 1.05, 纵));
  for (let i = 0; i < 5; i++) 架.push(立方(0.7, 0.06, 0.9, 0, 0.3 + i * 0.4, -1.7 + i * 0.42));
  return 合并(架);
}

function 屋顶水箱几何() {
  return 合并([
    柱(1.1, 1.1, 2.0, 0, 2.2, 0, 12),
    new THREE.ConeGeometry(1.2, 0.7, 12).translate(0, 3.55, 0),
    立方(0.12, 1.2, 0.12, -0.7, 0.6, -0.7),
    立方(0.12, 1.2, 0.12, 0.7, 0.6, -0.7),
    立方(0.12, 1.2, 0.12, -0.7, 0.6, 0.7),
    立方(0.12, 1.2, 0.12, 0.7, 0.6, 0.7)
  ]);
}

function 天线几何() {
  const 架 = [
    柱(0.05, 0.08, 8.0, 0, 4.0, 0, 6),
    立方(0.5, 0.06, 0.06, 0, 7.2, 0),
    立方(0.5, 0.06, 0.06, 0, 6.2, 0),
    new THREE.TorusGeometry(0.42, 0.02, 5, 12).rotateX(Math.PI / 2).translate(0, 5.4, 0)
  ];
  for (let i = 0; i < 3; i++) 架.push(立方(0.05, 0.9, 0.05, 0, 0.45 + i * 0.9, 0));
  return 合并(架);
}

function 空调机几何() {
  return 合并([
    立方(0.86, 0.56, 0.66, 0, 0.3, 0),
    new THREE.TorusGeometry(0.2, 0.03, 6, 12).translate(0.14, 0.3, 0.34),
    立方(0.86, 0.05, 0.7, 0, 0.02, 0)
  ]);
}

function 晾衣绳几何() {
  const 架 = [
    柱(0.03, 0.04, 1.9, -1.0, 0.95, 0, 6),
    柱(0.03, 0.04, 1.9, 1.0, 0.95, 0, 6)
  ];
  for (const 高 of [1.5, 1.15, 0.8]) 架.push(立方(2.0, 0.012, 0.012, 0, 高, 0));
  for (let i = 0; i < 4; i++) 架.push(立方(0.34, 0.44, 0.02, -0.7 + i * 0.46, 1.24, 0));
  return 合并(架);
}

function 鸽笼几何() {
  const 架 = [
    立方(0.9, 0.9, 0.9, 0, 1.55, 0),
    立方(1.0, 0.08, 1.0, 0, 2.04, 0),
    立方(0.9, 0.1, 0.9, 0, 1.06, 0)
  ];
  for (let i = 0; i < 4; i++) 架.push(立方(0.04, 0.86, 0.04, -0.42 + i * 0.28, 1.55, 0.44));
  return 合并(架);
}

const 几何构建器 = {
  垃圾桶: 垃圾桶几何,
  消防栓: 消防栓几何,
  邮筒: 邮筒几何,
  邮箱: 邮箱几何,
  报刊箱: 报刊箱几何,
  报刊亭: 报刊亭几何,
  长椅: 长椅几何,
  路牌: 路牌几何,
  交通锥: 交通锥几何,
  路障: 路障几何,
  施工路障: 施工路障几何,
  水马: 水马几何,
  临时围栏: 临时围栏几何,
  停车计时器: 停车计时器几何,
  立牌: 立牌几何,
  花箱: 花箱几何,
  花摊: 花摊几何,
  鱼市摊: 鱼市摊几何,
  热狗摊: 热狗摊几何,
  冰淇淋车: 冰淇淋车几何,
  遮阳篷: 遮阳篷几何,
  遮阳伞: 遮阳伞几何,
  沙滩椅: 沙滩椅几何,
  冲浪板架: 冲浪板架几何,
  霓虹招牌: 霓虹几何,
  广告牌: 广告牌几何,
  LED屏: LED屏几何,
  井盖: 井盖几何,
  地贴: 地贴几何,
  围挡: 围挡几何,
  交通标志牌: 交通标志牌几何,
  路灯: 路灯几何,
  自动售货机: 自动售货机几何,
  公用电话: 公用电话几何,
  自行车架: 自行车架几何,
  护栏: 护栏几何,
  集装箱堆: 集装箱堆几何,
  吊机: 吊机几何,
  救生员塔: 救生员塔几何,
  屋顶水箱: 屋顶水箱几何,
  天线: 天线几何,
  空调机: 空调机几何,
  晾衣绳: 晾衣绳几何,
  鸽笼: 鸽笼几何
};

const 道具底色 = Object.freeze({
  垃圾桶: 0x272c31,
  消防栓: 0xb8322a,
  邮筒: 0x163f7a,
  邮箱: 0x1d4f86,
  报刊箱: 0x2c6ba8,
  报刊亭: 0x3f5a3a,
  长椅: 0x8a5a34,
  路牌: 0xa8b0b6,
  交通锥: 0xd8551f,
  路障: 0xb4b0a6,
  施工路障: 0xd9952a,
  水马: 0xd4502c,
  临时围栏: 0x9aa3a8,
  停车计时器: 0x4c525a,
  立牌: 0x6f4a2e,
  花箱: 0x3a5c34,
  花摊: 0x6d4b2e,
  鱼市摊: 0x50626b,
  热狗摊: 0xc9782c,
  冰淇淋车: 0xe8e0ce,
  遮阳篷: 0x8c2f2f,
  遮阳伞: 0xd8b04a,
  沙滩椅: 0x3f7f9a,
  冲浪板架: 0x8a6a44,
  霓虹招牌: 0x1d2226,
  广告牌: 0x2a2f36,
  LED屏: 0x11161c,
  井盖: 0x4b4f51,
  地贴: 0x3a3f45,
  围挡: 0xa8865a,
  交通标志牌: 0xd8d8d2,
  路灯: 0x3a4046,
  自动售货机: 0xb8322a,
  公用电话: 0x2f6a4a,
  自行车架: 0x8b939a,
  护栏: 0x9aa3a8,
  集装箱堆: 0xb4462e,
  吊机: 0xd9a62a,
  救生员塔: 0xdcd2bc,
  屋顶水箱: 0x6f5a42,
  天线: 0x8b939a,
  空调机: 0xb9bdc0,
  晾衣绳: 0x8a6a44,
  鸽笼: 0x7a6a52
});

function 族中值(区间) {
  return (区间[0] + 区间[1]) * 0.5;
}

const 街道材质 = Object.freeze({
  金属: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.45, metalness: 族中值(材质族表.金属.金属度) }),
  混凝土: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 族中值(材质族表.混凝土.粗糙度), metalness: 族中值(材质族表.混凝土.金属度) }),
  塑料: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 族中值(材质族表.塑料.粗糙度), metalness: 族中值(材质族表.塑料.金属度) }),
  木材: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 族中值(材质族表.木材.粗糙度), metalness: 族中值(材质族表.木材.金属度) }),
  车漆: new THREE.MeshPhysicalMaterial({
    vertexColors: true,
    roughness: 族中值(材质族表.车漆.粗糙度),
    metalness: 族中值(材质族表.车漆.金属度),
    clearcoat: 族中值(材质族表.车漆.清漆),
    clearcoatRoughness: 0.06
  }),
  玻璃: new THREE.MeshPhysicalMaterial({
    vertexColors: true,
    roughness: 族中值(材质族表.车玻璃.粗糙度),
    metalness: 族中值(材质族表.车玻璃.金属度),
    clearcoat: 族中值(材质族表.车玻璃.清漆),
    transparent: true,
    opacity: 0.68,
    side: THREE.DoubleSide,
    depthWrite: false
  }),
  发光: new THREE.MeshBasicMaterial({ vertexColors: true }),
  动物: new THREE.MeshStandardMaterial({ roughness: 0.86, metalness: 0.04 })
});

function 建道具材质(名) {
  const 族 = 街面道具表[名]?.族;
  if (族 === '金属') return 街道材质.金属;
  if (族 === '混凝土') return 街道材质.混凝土;
  if (族 === '塑料') return 街道材质.塑料;
  return 街道材质.木材;
}

function 涂色(几何, 颜色) {
  const 色 = new THREE.Color(颜色);
  const 数 = 几何.attributes.position.count;
  const 数据 = new Float32Array(数 * 3);
  for (let i = 0; i < 数; i++) {
    数据[i * 3] = 色.r;
    数据[i * 3 + 1] = 色.g;
    数据[i * 3 + 2] = 色.b;
  }
  几何.setAttribute('color', new THREE.BufferAttribute(数据, 3));
  return 几何;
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


const 小动物上限 = 44;
const 小动物近景米 = 85;
const 小动物刷新米 = 55;
const 小动物节拍秒 = 0.5;
const 小动物步速 = Object.freeze({ 觅食: 0.6, 聚集: 0.9, 受惊: 6.5, 栖息: 0, 游荡: 1.4 });

function 建小动物几何(四足) {
  if (四足) {
    return 合并([
      立方(0.22, 0.2, 0.56, 0, 0.34, 0),
      立方(0.19, 0.18, 0.2, 0, 0.42, 0.34),
      立方(0.05, 0.18, 0.05, 0, 0.56, 0.36),
      立方(0.05, 0.26, 0.05, -0.07, 0.16, 0.2),
      立方(0.05, 0.26, 0.05, 0.07, 0.16, 0.2),
      立方(0.05, 0.26, 0.05, -0.07, 0.16, -0.2),
      立方(0.05, 0.26, 0.05, 0.07, 0.16, -0.2),
      立方(0.05, 0.05, 0.34, 0, 0.44, -0.4, -0.5)
    ]);
  }
  return 合并([
    立方(0.14, 0.14, 0.34, 0, 0.2, 0),
    立方(0.1, 0.1, 0.12, 0, 0.28, 0.2),
    立方(0.24, 0.02, 0.16, -0.19, 0.26, 0),
    立方(0.24, 0.02, 0.16, 0.19, 0.26, 0),
    立方(0.06, 0.02, 0.12, 0, 0.18, -0.2)
  ]);
}

export function 创建小动物群(场景) {
  const 几何鸟 = 建小动物几何(false);
  const 几何兽 = 建小动物几何(true);
  const 色表 = Object.freeze({ 海鸥: 0xf2f2ee, 鸽子: 0x8f959c, 蜥蜴: 0x6a7a3a, 流浪猫: 0x8a5f38, 流浪狗: 0x5a4632 });
  const 网格表 = new Map();
  for (const 种类 of 小动物种类序) {
    const 四足 = 种类 === '蜥蜴' || 种类 === '流浪猫' || 种类 === '流浪狗';
    const 材质 = 街道材质.动物;
    const 网格 = new THREE.InstancedMesh(四足 ? 几何兽 : 几何鸟, 材质, 小动物上限);
    const 色 = new THREE.Color(色表[种类]);
    const 实例色 = new THREE.InstancedBufferAttribute(new Float32Array(小动物上限 * 3), 3);
    for (let i = 0; i < 小动物上限; i++) {
      实例色.array[i * 3] = 色.r;
      实例色.array[i * 3 + 1] = 色.g;
      实例色.array[i * 3 + 2] = 色.b;
    }
    网格.instanceColor = 实例色;
    网格.name = `小动物_${种类}`;
    网格.count = 0;
    网格.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    网格.castShadow = false;
    网格.receiveShadow = false;
    网格.frustumCulled = false;
    网格.visible = false;
    场景.add(网格);
    网格表.set(种类, { 网格, 材质, 四足 });
  }
  const 群点几何 = new THREE.BufferGeometry();
  const 点位置 = new Float32Array(小动物上限 * 3);
  群点几何.setAttribute('position', new THREE.BufferAttribute(点位置, 3));
  const 群点 = new THREE.Points(群点几何, new THREE.PointsMaterial({ color: 0xdfe4e8, size: 1.6, sizeAttenuation: true, transparent: true, opacity: 0.75 }));
  群点.name = '小动物_远景群体点';
  群点.frustumCulled = false;
  群点.visible = false;
  场景.add(群点);

  const 个体 = [];
  const 矩阵 = new THREE.Matrix4();
  const 四元 = new THREE.Quaternion();
  const 位置 = new THREE.Vector3();
  const 尺度 = new THREE.Vector3(1, 1, 1);
  const 轴 = new THREE.Vector3(0, 1, 0);
  let 刷新中心 = null;
  let 累计 = 0;
  let 上次夜间 = null;

  function 近景半径() { return 小动物近景米; }

  function 布点(中心, 小时) {
    个体.length = 0;
    for (const 种类 of 小动物种类序) {
      const 习性 = 小动物表[种类];
      for (let i = 0; i < 习性.群体规模[1] && 个体.length < 小动物上限; i += 1) {
        const 掷 = 位置哈希(i * 13.7 + 中心.x * 0.011, 3.9, i * 7.1 + 中心.z * 0.013);
        const 角 = 位置哈希(中心.z * 0.01, i * 2.3 + 1, 中心.x * 0.017) * Math.PI * 2;
        const 距 = 6 + Math.sqrt(位置哈希(i * 5.5, 中心.x * 0.02, 中心.z * 0.02)) * 小动物刷新米;
        const x = 中心.x + Math.cos(角) * 距;
        const z = 中心.z + Math.sin(角) * 距;
        const 区域 = 归类街区(取分区(x, z));
        if (!小动物该出现(种类, 区域, 小时)) continue;
        if (掷 * 习性.群体规模[1] >= 小动物密度(种类, 区域) * 习性.群体规模[1]) continue;
        if (掷 >= 小动物密度(种类, 区域)) continue;
        个体.push({
          种类,
          区域,
          行为: '觅食',
          x,
          y: 0.05,
          z,
          朝向: 角,
          相位: 位置哈希(x, 4.4, z),
          计时: 0
        });
      }
    }
    for (const 网 of 网格表.values()) 网.网格.count = 0;
    刷新中心 = { x: 中心.x, z: 中心.z };
  }

  function 迁移(只, 触发) {
    const 下个 = 迁移行为(只.种类, 只.行为, 触发);
    if (下个 === 只.行为) return;
    只.行为 = 下个;
    只.计时 = 0;
    if (下个 === '受惊') 只.y = 0.05;
  }

  function 切换昼夜(夜间) {
    const 现在夜间 = 夜间 === true;
    if (上次夜间 === null) {
      上次夜间 = 现在夜间;
      return;
    }
    if (上次夜间 === 现在夜间) return;
    上次夜间 = 现在夜间;
    const 触发 = 现在夜间 ? '天黑' : '天亮';
    for (const 只 of 个体) 迁移(只, 触发);
  }

  function 步进(dt, 中心, 小时, 夜间) {
    if (!中心) return;
    切换昼夜(夜间);
    if (!刷新中心 || Math.hypot(中心.x - 刷新中心.x, 中心.z - 刷新中心.z) > 小动物刷新米) 布点(中心, 小时);
    累计 += dt;
    if (累计 < 小动物节拍秒) return;
    const 节拍 = 累计;
    累计 = 0;
    const 计数 = new Map();
    let 点数 = 0;
    个体.forEach((只, 序) => {
      const 距玩家 = Math.hypot(只.x - 中心.x, 只.z - 中心.z);
      if (距玩家 < 小动物表[只.种类].惊扰半径米 && 只.行为 !== '受惊') 迁移(只, '惊扰');
      else {
        const 掷 = 位置哈希(序 * 3.1 + 只.相位 * 100, 节拍 + 只.计时, 只.行为.length);
        if (只.行为 === '受惊' && 掷 < 0.45) 迁移(只, '平静');
        else if (掷 < 0.12) 迁移(只, '食物');
        else if (掷 < 0.2) 迁移(只, '同伴');
        else 只.计时 += 节拍;
      }
      const 速 = 小动物步速[只.行为] ?? 0;
      if (速 > 0) {
        const 目标角 = 只.行为 === '受惊' ? Math.atan2(只.x - 中心.x, 只.z - 中心.z) : 只.朝向 + (只.相位 - 0.5) * 2.4;
        const 步 = 速 * 节拍;
        只.x += Math.sin(目标角) * 步;
        只.z += Math.cos(目标角) * 步;
        只.朝向 = 目标角;
        if (只.行为 === '受惊') 只.y = Math.min(6, 只.y + 节拍 * 2.2);
        else 只.y = 0.05;
        const 离中心 = Math.hypot(只.x - 中心.x, 只.z - 中心.z);
        if (离中心 > 小动物刷新米 * 1.9 || (只.行为 === '受惊' && 只.y > 5.5)) {
          只.x = 中心.x + (只.相位 - 0.5) * 20;
          只.z = 中心.z + (位置哈希(只.相位 * 77, 节拍, 序) - 0.5) * 20;
          只.y = 0.05;
          只.行为 = '游荡';
        }
      }
      if (距玩家 > 近景半径()) {
        群点几何.attributes.position.array[点数 * 3] = 只.x;
        群点几何.attributes.position.array[点数 * 3 + 1] = 只.y + 1.2;
        群点几何.attributes.position.array[点数 * 3 + 2] = 只.z;
        点数 += 1;
        return;
      }
      const 网 = 网格表.get(只.种类);
      四元.setFromAxisAngle(轴, 只.朝向);
      位置.set(只.x, 只.y, 只.z);
      尺度.setScalar(只.行为 === '受惊' ? 1.1 : 1);
      矩阵.compose(位置, 四元, 尺度);
      网.网格.setMatrixAt(计数.get(只.种类) ?? 0, 矩阵);
      计数.set(只.种类, (计数.get(只.种类) ?? 0) + 1);
    });
    for (const [种类, 网] of 网格表) {
      const 数 = 计数.get(种类) ?? 0;
      网.网格.count = 数;
      网.网格.visible = 数 > 0;
      if (数 > 0) 网.网格.instanceMatrix.needsUpdate = true;
    }
    群点几何.setDrawRange(0, 点数);
    群点几何.attributes.position.needsUpdate = true;
    群点.visible = 点数 > 0;
  }

  function 统计() {
    const 每类 = {};
    const 行为 = {};
    for (const 只 of 个体) {
      每类[只.种类] = (每类[只.种类] ?? 0) + 1;
      行为[只.行为] = (行为[只.行为] ?? 0) + 1;
    }
    return { 总数: 个体.length, 每类, 行为, 远景点: 群点.visible ? 群点几何.drawRange.count : 0 };
  }

  function 销毁() {
    for (const [种类, 网] of 网格表) {
      场景.remove(网.网格);
      网.网格.dispose?.();
      void 种类;
    }
    场景.remove(群点);
    群点几何.dispose();
    群点.material.dispose();
    几何鸟.dispose?.();
    几何兽.dispose?.();
    个体.length = 0;
  }

  return { 每帧: 步进, 统计, 销毁 };
}

export function 创建街道家具({ 场景, 人行道表 = [], 摊点锚点 = null, 建筑表 = [], 地面高 = null }) {
  const 取地面高 = typeof 地面高 === 'function' ? 地面高 : () => 0;
  const 批 = {};
  const 矩阵 = new THREE.Matrix4();
  const 四元 = new THREE.Quaternion();
  const 位置向量 = new THREE.Vector3();
  const 尺度向量 = new THREE.Vector3();
  const 轴 = new THREE.Vector3(0, 1, 0);

  const 摊位表 = 摊点锚点 ?? Object.values(室内场所表).map((场所) => ({ x: 场所.锚点.x, z: 场所.锚点.z, 名称键: 场所.名称键 }));
  const 摊点表 = 规划摊点(摊位表.filter((锚点) => Number.isFinite(锚点.x) && Number.isFinite(锚点.z)), 20261202);

  const 单位盒 = new THREE.BoxGeometry(1, 1, 1);

  function 建批(名, 几何, 材质, 容量, 投影 = true, 实例色 = false) {
    const 网格 = new THREE.InstancedMesh(几何, 材质, 容量);
    if (实例色) 网格.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(容量 * 3).fill(1), 3);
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
    const 几何 = 涂色(几何构建器[名](), 道具底色[名] ?? 0x9aa3a1);
    建批(名, 几何, 建道具材质(名), 街面道具表[名].容量, 名 !== '地贴' && 名 !== '井盖');
  }

  建批('摊位车身', 涂色(new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0), 0xc9782c), 街道材质.车漆, 摊位上限);
  建批('摊位棚', 涂色(new THREE.BoxGeometry(1, 1, 1), 0xe2ded0), 街道材质.金属, 摊位上限);
  建批('摊位玻璃', 涂色(new THREE.BoxGeometry(1, 1, 1), 0x27323a), 街道材质.玻璃, 摊位上限, false);
  建批('摊位灯', 涂色(new THREE.BoxGeometry(0.62, 0.14, 0.16), 灯色), 街道材质.发光, 摊位上限, false);

  const 车辆几何 = 停放车几何();
  建批('停放车', 车辆几何.车身, 街道材质.车漆, 停车上限, true, true);
  建批('停放车玻璃', 涂色(车辆几何.玻璃, 0x1c242c), 街道材质.玻璃, 停车上限, false);
  建批('停放车轮', 涂色(车辆几何.轮胎, 0x1a1c1f), 街道材质.金属, 停车上限);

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
  const 小动物群 = 创建小动物群(场景);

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
    位置向量.set(x, 抬升 + 取地面高(x, z), z);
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
    if (项.类型 === '霓虹招牌' && !状态.夜间) return;
    if (状态.夜间 && 夜间收摊(项.类型)) return;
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
    if (状态.夜间 && 摊.类型 === '报刊摊') return;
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
    const 名 = '停放车';
    const 网格 = 批[名];
    if (!网格 || 计数[名] >= 网格.instanceMatrix.count) return;
    const 序 = 计数[名];
    if (!写实例(名, 位.x, 位.z, 位.朝向, 1, 1, 1, 0)) return;
    网格.setColorAt(序, new THREE.Color(车身色[序号 % 4]));
    写实例('停放车玻璃', 位.x, 位.z, 位.朝向, 1, 1, 1, 0);
    写实例('停放车轮', 位.x, 位.z, 位.朝向, 1, 1, 1, 0);
    状态.停车清单.push({ x: 位.x, z: 位.z, 朝向: 位.朝向 });
  }

  function 在路缘侧(矩形, 位) {
    const 侧 = 矩形.路缘侧;
    if (侧 === 'minX') return 位.x < (矩形.minX + 矩形.maxX) * 0.5;
    if (侧 === 'maxX') return 位.x > (矩形.minX + 矩形.maxX) * 0.5;
    if (侧 === 'minZ') return 位.z < (矩形.minZ + 矩形.maxZ) * 0.5;
    if (侧 === 'maxZ') return 位.z > (矩形.minZ + 矩形.maxZ) * 0.5;
    return true;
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
      const 区域 = 归类街区(取分区(cx, cz));
      for (const 项 of 规划人行道物件(矩形, 街边密度, 种子, 街边上限, 附近建筑, 区域)) {
        写物件(项);
        物件数 += 1;
      }
      for (const 位 of 规划路边停车(矩形, 档.停车 * 档位系数, (种子 + 17) >>> 0)) {
        if (!在路缘侧(矩形, 位)) continue;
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
      if (网格.instanceColor) 网格.instanceColor.needsUpdate = true;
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
    const 昼夜变了 = 状态.夜间 !== 夜间;
    状态.夜间 = 夜间;
    if (昼夜变了 || 需要重建(状态.上次中心, 中心)) 重建(中心);
    if (批.霓虹招牌) 批.霓虹招牌.visible = 夜间 && 批.霓虹招牌.count > 0;
    小动物群.每帧(dt, 中心, 夜间 ? 22 : 12, 夜间);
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
      动物: 小动物群.统计(),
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
    小动物群.销毁();
    for (const 网格 of Object.values(批)) {
      场景.remove(网格);
      网格.geometry?.dispose?.();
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

  globalThis.__GTA6街面 = { 统计: 街面统计, 近处建筑细节, 立面近景: () => 立面近景.统计(), 动物: () => 小动物群.统计() };

  return { 每帧, 统计, 销毁, 摊点表, 重建, 设置密度, 明细, 停车明细, 街面统计, 近处建筑细节 };
}
