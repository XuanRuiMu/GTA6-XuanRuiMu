import * as THREE from 'three/webgpu';
import { 取文本 } from '../../locales/index.js';
import { 世界交互按键 } from './按键配置.js';
import { districtAt, blockAt } from './city-config.js';
import { 室内场所表 } from '../../../shared/domain/室内场所.js';
import {
  规划人行道物件,
  规划路边停车,
  街区密度,
  需要重建,
  最近摊点,
  规划摊点,
  街道生成半径,
  确定性哈希
} from '../../../shared/domain/街道家具.js';

const 提示来源 = '街道';
const 提示优先级 = 32;
const 刷新间隔 = 0.25;
const 圆柱容量 = 1400;
const 方盒容量 = 1200;
const 彩盒容量 = 260;
const 霓虹容量 = 220;
const 车辆容量 = 420;

const 遮阳篷色 = [0x8c2f2f, 0x2f5d8c, 0x2f7a4f, 0x8c6b2f, 0x5a3f7a];
const 霓虹色 = [0xff4d6d, 0x4dd2ff, 0xffd24d, 0x9dff4d];
const 车漆色 = [0x1b1f26, 0xe8ebef, 0x9aa3ad, 0x5a1f24, 0x1d3b6c, 0x28382e, 0x8f7f6a, 0xb8bcc2];

const 形态表 = {
  垃圾桶: { 批: '圆柱', 宽: 0.34, 高: 0.95, 深: 0.34, 抬升: 0.475, 色: 0x2f3d3a },
  消防栓: { 批: '圆柱', 宽: 0.19, 高: 0.8, 深: 0.19, 抬升: 0.4, 色: 0xb8352f },
  邮筒: { 批: '圆柱', 宽: 0.24, 高: 1.05, 深: 0.24, 抬升: 0.525, 色: 0x1e3f6b },
  停车计时器: { 批: '圆柱', 宽: 0.09, 高: 1.25, 深: 0.09, 抬升: 0.625, 色: 0x3a3f45 },
  井盖: { 批: '圆柱', 宽: 0.46, 高: 0.06, 深: 0.46, 抬升: 0.03, 色: 0x4a4a48 },
  报刊箱: { 批: '方盒', 宽: 0.46, 高: 0.92, 深: 0.36, 抬升: 0.46, 色: 0x244a6b },
  长椅: { 批: '方盒', 宽: 1.7, 高: 0.16, 深: 0.46, 抬升: 0.45, 色: 0x5a4230 },
  路牌: { 批: '方盒', 宽: 0.08, 高: 2.1, 深: 0.08, 抬升: 1.05, 色: 0x606a70 },
  交通锥: { 批: '方盒', 宽: 0.32, 高: 0.62, 深: 0.32, 抬升: 0.31, 色: 0xd4622a },
  围挡: { 批: '方盒', 宽: 1.7, 高: 1.05, 深: 0.09, 抬升: 0.52, 色: 0x6b6f52 },
  地贴: { 批: '方盒', 宽: 1.5, 高: 0.03, 深: 1.5, 抬升: 0.016, 色: 0x3c3f42 },
  遮阳篷: { 批: '彩盒', 宽: 2.4, 高: 0.15, 深: 1.2, 抬升: 3.05, 色: 0 },
  霓虹招牌: { 批: '霓虹', 宽: 2.2, 高: 0.8, 深: 0.1, 抬升: 3.6, 色: 0 }
};

function 建材质(色, 金属度 = 0.15, 粗糙度 = 0.72) {
  return new THREE.MeshStandardNodeMaterial({ color: 色, metalness: 金属度, roughness: 粗糙度 });
}

export function 创建街道家具({ 场景, 人行道表 = [], 摊点锚点 = null }) {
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
  建批('车', 单位盒, 建材质(0x9aa1a8, 0.55, 0.35), 车辆容量, true);
  批.霓虹.visible = false;

  const 计数 = { 圆柱: 0, 方盒: 0, 彩盒: 0, 霓虹: 0, 车: 0 };
  const 文案缓存 = {
    热狗车: 取文本('街道.热狗车'),
    报刊摊: 取文本('街道.报刊摊'),
    热狗车回应: 取文本('街道.热狗车回应'),
    报刊摊回应: 取文本('街道.报刊摊回应')
  };

  const 状态 = {
    上次中心: null,
    夜间: false,
    重建次数: 0,
    物件数: 0,
    车位: 0,
    最近摊点: null,
    上次提示文本: '',
    刷新计时: 0,
    已销毁: false
  };

  function 写实例(名, 索引, x, z, 朝向, 宽, 高, 深, 抬升, 色号 = null) {
    const 网格 = 批[名];
    if (!网格 || 索引 >= 网格.instanceMatrix.count) return false;
    四元.setFromAxisAngle(轴, 朝向);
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

  function 在绿化地(x, z) {
    const 街区 = blockAt(x, z);
    return Boolean(街区 && 街区.park > 0.35);
  }

  function 写物件(项) {
    if (在绿化地(项.x, 项.z)) return;
    const 形态 = 形态表[项.类型];
    if (!形态) return;
    const 索引 = 计数[形态.批];
    if (索引 >= 批[形态.批].instanceMatrix.count) return;
    计数[形态.批] += 1;
    let 色号 = 形态.色;
    if (形态.批 === '彩盒') 色号 = 遮阳篷色[Math.floor(确定性哈希(项.种子, 9) * 遮阳篷色.length) % 遮阳篷色.length];
    if (形态.批 === '霓虹') 色号 = 霓虹色[Math.floor(确定性哈希(项.种子, 11) * 霓虹色.length) % 霓虹色.length];
    写实例(形态.批, 索引, 项.x, 项.z, 项.朝向, 形态.宽, 形态.高, 形态.深, 形态.抬升, 色号);
  }

  function 写摊点(摊) {
    const 索引 = 计数.方盒;
    if (索引 >= 批.方盒.instanceMatrix.count) return;
    计数.方盒 += 1;
    const 车身 = 摊.类型 === '热狗车' ? { 宽: 2.4, 高: 1.05, 深: 1.15, 抬升: 0.62 } : { 宽: 1.6, 高: 1.15, 深: 0.95, 抬升: 0.58 };
    写实例('方盒', 索引, 摊.x, 摊.z, 摊.朝向, 车身.宽, 车身.高, 车身.深, 车身.抬升, 摊.类型 === '热狗车' ? 0xd9a441 : 0x3f6a52);
    const 顶 = 计数.方盒;
    if (顶 < 批.方盒.instanceMatrix.count) {
      计数.方盒 += 1;
      写实例('方盒', 顶, 摊.x, 摊.z, 摊.朝向, 车身.宽 * 1.1, 0.12, 车身.深 * 1.3, 车身.抬升 + 车身.高 * 0.6, 摊.类型 === '热狗车' ? 0xf0f0ea : 0x2a3b32);
    }
  }

  function 重建(中心) {
    计数.圆柱 = 0;
    计数.方盒 = 0;
    计数.彩盒 = 0;
    计数.霓虹 = 0;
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
      const 档 = 街区密度(districtAt(cx, cz));
      const 种子 = ((Math.round(矩形.minX * 7) * 73856093) ^ (Math.round(矩形.minZ * 13) * 19349663)) >>> 0;
      for (const 项 of 规划人行道物件(矩形, 档.街边, 种子)) {
        写物件(项);
        物件数 += 1;
      }
      for (const 位 of 规划路边停车(矩形, 档.停车, (种子 + 17) >>> 0)) {
        if (在绿化地(位.x, 位.z)) continue;
        const 索引 = 计数.车;
        if (索引 >= 批.车.instanceMatrix.count) break;
        计数.车 += 1;
        写实例('车', 索引, 位.x, 位.z, 位.朝向, 4.2, 0.92, 1.85, 0.55, 车漆色[位.色号 % 车漆色.length]);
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

  function 按键处理(event) {
    if (event.code !== 世界交互按键.交互 || event.repeat) return;
    if (!状态.最近摊点) return;
    const 焦点 = document.activeElement;
    if (焦点 && (焦点.tagName === 'INPUT' || 焦点.tagName === 'TEXTAREA')) return;
    event.preventDefault();
    event.stopImmediatePropagation();
    交互(状态.最近摊点);
  }

  window.addEventListener('keydown', 按键处理, true);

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
    if (摊) {
      状态.最近摊点 = 摊;
      设置提示({ 文本: 取文本('街道.摊位提示').replace('{名称}', 文案缓存[摊.类型] ?? ''), 按键: 世界交互按键.交互, 优先级: 提示优先级 });
    } else {
      状态.最近摊点 = null;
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

  function 销毁() {
    if (状态.已销毁) return;
    状态.已销毁 = true;
    window.removeEventListener('keydown', 按键处理, true);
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

  return { 每帧, 统计, 销毁, 摊点表, 重建 };
}
