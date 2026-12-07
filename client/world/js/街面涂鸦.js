import * as THREE from 'three/webgpu';
import { uv, float, vec2, attribute, mod, floor, mix } from 'three/tsl';
import { 取图集节点 } from './材质库.js';
import { 取透明效果MRT } from './TSL材质.js';
import { 桑葚32随机 } from './随机.js';
import {
  涂鸦笔触表,
  涂鸦笔触名表,
  涂鸦色板,
  涂鸦布点参数,
  贴花深度偏移表,
  贴花深度偏移合法区间,
  涂鸦档位上限,
  图集取样内缩,
  贴图集据
} from '../../../shared/domain/材质族.js';
import { 画质档序 } from '../../../shared/domain/画质档.js';

const 涂鸦图集 = '涂鸦';
const 涂鸦种子基数 = 0x5eed1a7;
const 移动重算米 = 12;
const 面片倾斜上限 = 0.045;
const 贴墙避让余量 = 0.9;

function 多边形有向面积(点集) {
  let 和 = 0;
  for (let i = 0; i < 点集.length; i++) {
    const a = 点集[i], b = 点集[(i + 1) % 点集.length];
    和 += a.x * b.z - b.x * a.z;
  }
  return 和 * 0.5;
}

function 点在多边形内(点集, x, z) {
  let 内 = false;
  for (let i = 0, j = 点集.length - 1; i < 点集.length; j = i++) {
    const a = 点集[i], b = 点集[j];
    if ((a.z > z) !== (b.z > z) && x < (b.x - a.x) * (z - a.z) / (b.z - a.z) + a.x) 内 = !内;
  }
  return 内;
}

function 距离点段(px, pz, ax, az, bx, bz) {
  const dx = bx - ax, dz = bz - az;
  const 长2 = dx * dx + dz * dz;
  if (长2 < 1e-6) return Math.hypot(px - ax, pz - az);
  const t = Math.max(0, Math.min(1, ((px - ax) * dx + (pz - az) * dz) / 长2));
  return Math.hypot(px - (ax + dx * t), pz - (az + dz * t));
}

function 收集墙面段(街区, 建筑表 = [], 取路距 = null) {
  const 段表 = [];
  const 遮挡格 = new Map();
  const 格边长 = 120;
  const 格键 = (x, z) => `${Math.floor(x / 格边长)},${Math.floor(z / 格边长)}`;
  for (const c of 建筑表) {
    if (c.obb || !c.polygon || !c.polygon.outer || (c.maxY ?? 0) <= 2) continue;
    const x0 = Math.floor((c.minX ?? 0) / 格边长), x1 = Math.floor((c.maxX ?? 0) / 格边长);
    const z0 = Math.floor((c.minZ ?? 0) / 格边长), z1 = Math.floor((c.maxZ ?? 0) / 格边长);
    for (let ix = x0; ix <= x1; ix++) for (let iz = z0; iz <= z1; iz++) {
      const 键 = `${ix},${iz}`;
      const 组 = 遮挡格.get(键);
      if (组) 组.push(c);
      else 遮挡格.set(键, [c]);
    }
  }
  const 已遮挡 = (x, z) => (遮挡格.get(格键(x, z)) || []).some((c) => 点在多边形内(c.polygon.outer, x, z));
  const 入口点 = [];
  const 入口格 = new Map();
  const 入口格边长 = 40;
  for (const 块 of 街区) {
    for (const 篷 of 块.awnings || []) {
      入口点.push({ x: 篷.x, z: 篷.z });
      const 键 = `${Math.floor(篷.x / 入口格边长)},${Math.floor(篷.z / 入口格边长)}`;
      const 组 = 入口格.get(键);
      if (组) 组.push(篷);
      else 入口格.set(键, [篷]);
    }
  }
  const 近入口 = (ax, az, bx, bz) => {
    const x0 = Math.floor((Math.min(ax, bx) - 贴墙避让余量) / 入口格边长);
    const x1 = Math.floor((Math.max(ax, bx) + 贴墙避让余量) / 入口格边长);
    const z0 = Math.floor((Math.min(az, bz) - 贴墙避让余量) / 入口格边长);
    const z1 = Math.floor((Math.max(az, bz) + 贴墙避让余量) / 入口格边长);
    for (let ix = x0; ix <= x1; ix++) for (let iz = z0; iz <= z1; iz++) {
      for (const 篷 of 入口格.get(`${ix},${iz}`) || []) {
        if (距离点段(篷.x, 篷.z, ax, az, bx, bz) < 贴墙避让余量) return true;
      }
    }
    return false;
  };
  for (const [块序, 块] of 街区.entries()) {
    for (const 足 of 块.footprints || []) {
      const 点集 = 足.pts || [];
      if (点集.length < 3) continue;
      const 面积 = 多边形有向面积(点集);
      const 高 = 足.h ?? 块.height ?? 0;
      if (!(高 > 2.4)) continue;
      for (let i = 0; i < 点集.length; i++) {
        const a = 点集[i], b = 点集[(i + 1) % 点集.length];
        const dx = b.x - a.x, dz = b.z - a.z;
        const 长 = Math.hypot(dx, dz);
        if (长 < 3.4) continue;
        const 向 = 面积 >= 0 ? 1 : -1;
        const nx = (dz / 长) * 向, nz = (-dx / 长) * 向;
        const mx = (a.x + b.x) * 0.5, mz = (a.z + b.z) * 0.5;
        if (已遮挡(mx + nx * 1.1, mz + nz * 1.1)) continue;
        const 路距 = 取路距 ? 取路距(mx + nx * 4, mz + nz * 4) : 0;
        let 种类 = 路距 <= 12 ? '临街' : '后巷';
        if (近入口(a.x, a.z, b.x, b.z)) 种类 = '店面';
        if (种类 === '后巷' && 高 < 4) continue;
        段表.push({ x0: a.x, z0: a.z, x1: b.x, z1: b.z, nx, nz, 高, 种类, 键: 块序 * 1000 + i });
      }
    }
  }
  return { 段表, 入口点 };
}

function 收集避让点(街区) {
  const 表 = [];
  for (const 块 of 街区) {
    for (const 篷 of 块.awnings || []) 表.push({ x: 篷.x, z: 篷.z, r: 涂鸦布点参数.入口避让米 + 涂鸦布点参数.招牌避让余量米 });
  }
  return 表;
}

function 规划街面涂鸦({ 墙面段, 避让点 = [], 种子 = 涂鸦种子基数, 档位 = 'high' }) {
  const 上限 = 涂鸦档位上限(档位);
  const 随机 = 桑葚32随机((种子 >>> 0) ^ 0x1f3d5b79);
  const 结果 = [];
  const 段序 = [...墙面段].sort((a, b) => a.键 - b.键);
  for (let i = 段序.length - 1; i > 0; i--) {
    const j = Math.floor(随机() * (i + 1));
    const 暂 = 段序[i];
    段序[i] = 段序[j];
    段序[j] = 暂;
  }
  const 避让格 = new Map();
  const 避让格边长 = 40;
  for (const 避 of 避让点) {
    const 键 = `${Math.floor(避.x / 避让格边长)},${Math.floor(避.z / 避让格边长)}`;
    const 组 = 避让格.get(键);
    if (组) 组.push(避);
    else 避让格.set(键, [避]);
  }
  const 距离避让 = (x, z) => {
    const ix = Math.floor(x / 避让格边长), iz = Math.floor(z / 避让格边长);
    for (let dx = -1; dx <= 1; dx++) for (let dz = -1; dz <= 1; dz++) {
      for (const 避 of 避让格.get(`${ix + dx},${iz + dz}`) || []) {
        if (Math.hypot(避.x - x, 避.z - z) < 避.r) return true;
      }
    }
    return false;
  };
  for (const 段 of 段序) {
    if (结果.length >= 上限.总量) break;
    const 长 = Math.hypot(段.x1 - 段.x0, 段.z1 - 段.z0);
    const 留边 = Math.max(涂鸦布点参数.墙面留边米, 涂鸦布点参数.转角留边米);
    if (长 < 留边 * 2 + 1.2) continue;
    if (!Number.isFinite(段.nx) || !Number.isFinite(段.nz)) continue;
    const 密度 = 段.种类 === '后巷' ? 0.7 : 段.种类 === '店面' ? 0.45 : 1;
    let 数 = 0;
    const 步 = 涂鸦布点参数.沿墙步长米;
    for (let s = 留边 + 随机() * 步; s < 长 - 留边 && 数 < 涂鸦布点参数.每面墙最多; s += 步 * (0.65 + 随机() * 0.9)) {
      if (随机() > Math.min(0.85, 涂鸦布点参数.每米概率 * 步 * 密度)) continue;
      const 笔触 = 涂鸦笔触名表[Math.floor(随机() * 涂鸦笔触名表.length) % 涂鸦笔触名表.length];
      const 规 = 涂鸦笔触表[笔触];
      const 宽度抖 = 1 + (随机() - 0.5) * 2 * 涂鸦布点参数.宽度抖动量;
      const 宽 = Math.min((规.宽区间[0] + 随机() * (规.宽区间[1] - 规.宽区间[0])) * 宽度抖, 长 - 留边 * 2);
      const 高 = 宽 / 规.宽高比;
      const 顶 = 段.种类 === '后巷' ? 涂鸦布点参数.后巷离地最高米 : 涂鸦布点参数.离地最高米;
      const 底 = 涂鸦布点参数.离地最低米;
      if (顶 - 底 < 高) continue;
      if (段.高 - 0.35 < 底 + 高) continue;
      const y = 底 + 高 * 0.5 + 随机() * (顶 - 底 - 高);
      const t = s / 长;
      const x = 段.x0 + (段.x1 - 段.x0) * t + 段.nx * 涂鸦布点参数.贴墙偏移米;
      const z = 段.z0 + (段.z1 - 段.z0) * t + 段.nz * 涂鸦布点参数.贴墙偏移米;
      if (距离避让(x, z)) continue;
      const 沿 = t * 长;
      if (沿 < 留边 - 0.4 || 长 - 沿 < 留边 - 0.4) continue;
      const 色号 = 规.色号[Math.floor(随机() * 规.色号.length) % 规.色号.length];
      结果.push({
        x, y, z,
        nx: 段.nx, nz: 段.nz,
        宽, 高,
        倾: (随机() - 0.5) * 2 * 面片倾斜上限,
        笔触, 色号,
        格号: Math.max(0, 涂鸦笔触名表.indexOf(笔触)),
        种: Math.floor(随机() * 9973),
        种类: 段.种类
      });
      数++;
      if (结果.length >= 上限.总量) break;
    }
  }
  return 结果.slice(0, 上限.总量);
}

function 创建涂鸦材质() {
  const mat = new THREE.MeshStandardNodeMaterial({
    metalness: 0.0,
    roughness: 0.84,
    transparent: true,
    depthWrite: false
  });
  mat.name = '街面涂鸦';
  mat.mrtNode = 取透明效果MRT();
  mat.polygonOffset = true;
  mat.polygonOffsetFactor = 贴花深度偏移表.索引偏置;
  mat.polygonOffsetUnits = 贴花深度偏移表.索引偏置 * 2;
  const 据 = 贴图集据[涂鸦图集];
  const 格号 = attribute('图集格', 'float');
  const 贴花框 = attribute('贴花框', 'vec4');
  const 列号 = mod(格号, float(据.列));
  const 行号 = floor(格号.div(float(据.列)));
  const 局部u = mix(贴花框.x, 贴花框.y, uv().x);
  const 局部v = mix(贴花框.z, 贴花框.w, uv().y);
  const 图集UV = vec2(
    列号.div(float(据.列)).add(局部u.mul(1.0 - 2.0 * 图集取样内缩).add(图集取样内缩).div(float(据.列))),
    float(1.0).sub(行号.add(1.0).div(float(据.行))).add(局部v.mul(1.0 - 2.0 * 图集取样内缩).add(图集取样内缩).div(float(据.行)))
  );
  const 样 = 取图集节点(涂鸦图集, 图集UV);
  mat.colorNode = 样.rgb.mul(0.95);
  mat.opacityNode = 样.a;
  mat.roughnessNode = 样.a.mul(0.08).add(float(0.8));
  return mat;
}

export function 创建街面涂鸦({ 场景, 街区 = [], 建筑表 = [], 取路距 = null, 画质档 = 'high', 种子 = 涂鸦种子基数 }) {
  const { 段表 } = 收集墙面段(街区, 建筑表, 取路距);
  const 避让点 = 收集避让点(街区);
  const 布点 = 规划街面涂鸦({ 墙面段: 段表, 避让点, 种子, 档位: 画质档 });
  const 材质 = 创建涂鸦材质();
  const 几何 = new THREE.PlaneGeometry(1, 1);
  const 上限 = Math.max(...画质档序.map((档) => 涂鸦档位上限(档).实例));
  const 图集属性 = new THREE.InstancedBufferAttribute(new Float32Array(上限), 1);
  const 框属性 = new THREE.InstancedBufferAttribute(new Float32Array(上限 * 4), 4);
  几何.setAttribute('图集格', 图集属性);
  几何.setAttribute('贴花框', 框属性);
  const 网格 = new THREE.InstancedMesh(几何, 材质, 上限);
  网格.name = 'StreetGraffiti';
  网格.count = 0;
  网格.frustumCulled = false;
  网格.receiveShadow = true;
  网格.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  const 颜色 = new THREE.Color();
  for (let i = 0; i < 上限; i++) 网格.setColorAt(i, 颜色.setHex(0xffffff));
  if (网格.instanceColor) 网格.instanceColor.setUsage(THREE.DynamicDrawUsage);
  场景.add(网格);

  const 矩阵 = new THREE.Matrix4();
  const 基x = new THREE.Vector3();
  const 基y = new THREE.Vector3(0, 1, 0);
  const 基z = new THREE.Vector3();
  const 位置 = new THREE.Vector3();
  const 标度 = new THREE.Vector3();
  const 调色 = new THREE.Color();
  let 档位 = 画质档;
  let 上次x = Infinity;
  let 上次z = Infinity;
  let 上次档位 = '';
  let 上次布点 = 布点;

  const 取调色 = (色号) => {
    const 十六 = 涂鸦色板[((色号 % 涂鸦色板.length) + 涂鸦色板.length) % 涂鸦色板.length];
    调色.set(十六);
    return new THREE.Color(1, 1, 1).lerp(调色, 0.42);
  };

  function 更新(相机位置) {
    const 上限档 = 涂鸦档位上限(档位);
    const 移距 = 相机位置 && Number.isFinite(相机位置.x)
      ? Math.hypot(相机位置.x - 上次x, 相机位置.z - 上次z)
      : Infinity;
    if (档位 === 上次档位 && 上次布点 === 布点 && 移距 < 移动重算米) return 网格.count;
    上次x = 相机位置?.x ?? 0;
    上次z = 相机位置?.z ?? 0;
    上次档位 = 档位;
    上次布点 = 布点;
    const 半径2 = 上限档.半径米 * 上限档.半径米;
    const 候选 = [];
    for (const 点 of 布点) {
      if (!相机位置 || !Number.isFinite(相机位置.x)) {
        候选.push({ 点, 距2: 0 });
        continue;
      }
      const dx = 点.x - 相机位置.x, dz = 点.z - 相机位置.z;
      const 距2 = dx * dx + dz * dz;
      if (距2 < 半径2) 候选.push({ 点, 距2 });
    }
    候选.sort((a, b) => a.距2 - b.距2);
    const 显示 = 候选.slice(0, 上限档.实例);
    let n = 0;
    for (const { 点 } of 显示) {
      const 余弦 = Math.cos(点.倾), 正弦 = Math.sin(点.倾);
      const nx = 点.nx * 余弦 + 点.nz * 正弦;
      const nz = -点.nx * 正弦 + 点.nz * 余弦;
      基z.set(nx, 0, nz);
      基x.set(nz, 0, -nx);
      矩阵.makeBasis(基x, 基y, 基z);
      位置.set(点.x + 点.nx * 贴花深度偏移表.涂鸦米, 点.y, 点.z + 点.nz * 贴花深度偏移表.涂鸦米);
      标度.set(点.宽, 点.高, 1);
      矩阵.scale(标度);
      矩阵.setPosition(位置);
      网格.setMatrixAt(n, 矩阵);
      网格.setColorAt(n, 取调色(点.色号));
      图集属性.setX(n, 点.格号);
      const 占 = 涂鸦笔触表[点.笔触].占用;
      框属性.setXYZW(n, 占[0], 占[1], 占[2], 占[3]);
      n++;
    }
    网格.count = n;
    网格.instanceMatrix.needsUpdate = true;
    if (网格.instanceColor) 网格.instanceColor.needsUpdate = true;
    图集属性.needsUpdate = true;
    框属性.needsUpdate = true;
    return n;
  }

  function 设置画质(新档位) {
    if (!画质档序.includes(新档位)) return 档位;
    if (新档位 !== 档位) {
      档位 = 新档位;
      上次档位 = '';
    }
    return 档位;
  }

  function 统计() {
    const 档 = 涂鸦档位上限(档位);
    return {
      布点数: 布点.length,
      实例上限: 档.实例,
      当前实例: 网格.count,
      近景半径米: 档.半径米,
      材质数: 1,
      draw调用: 网格.count > 0 ? 1 : 0,
      顶点数: 网格.count * 4,
      深度偏移米: 贴花深度偏移表.涂鸦米,
      偏移合法: 贴花深度偏移表.涂鸦米 >= 贴花深度偏移合法区间[0] && 贴花深度偏移表.涂鸦米 <= 贴花深度偏移合法区间[1]
    };
  }

  function 销毁() {
    场景.remove(网格);
    几何.dispose();
    材质.dispose();
    网格.dispose();
    布点.length = 0;
  }

  return { 网格, 更新, 设置画质, 统计, 销毁, 布点 };
}

export { 规划街面涂鸦, 收集墙面段, 收集避让点 };
