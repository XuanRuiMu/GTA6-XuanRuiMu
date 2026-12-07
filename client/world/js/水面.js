import * as THREE from 'three/webgpu';
import {
  float,
  vec2,
  vec3,
  attribute,
  varying,
  vertexStage,
  positionLocal,
  uv,
  exp2,
  smoothstep,
  clamp,
  abs,
  texture,
  uniform,
  mix,
  screenUV
} from 'three/tsl';
import {
  岛屿边界,
  取岛屿边界纵坐标,
  滨水码头表
} from './城市配置.js';
import { 创建动态水面材质, 创建沙滩材质, 城市统一量 } from './TSL材质.js';
import {
  水面常量,
  水面波表,
  取水面画质,
  取沙滩颜色,
  取沙滩高度,
  取潮位,
  取水线离岸距离,
  取尾迹长度,
  取尾迹强度,
  取涟漪密度,
  取浅水衰减,
  由离岸距离取水深,
  创建水花池
} from '../../../shared/domain/水面.js';
import { 最大潜水深度 } from '../../../shared/domain/潜水领域.js';
import { 获取画质设置 } from '../../ui/画质设置.js';

const 岸线采样间距米 = 900;
const 岸线外扩米 = 3200;
const 沙滩纵段米 = 6;
const 沙滩横偏米 = [0, 1.6, 3.4, 5.6, 8.2, 11.2, 14.8, 19, 24, 30, 38, 48, 62];
const 海面中心 = { x: 0, z: -250 };
const 尾迹抬升米 = 0.06;
const 水花寿命秒 = 1.6;
const 水花最大半径米 = 9;
const 浪线抬升米 = 0.045;

function 读取默认画质档() {
  try {
    return 获取画质设置().档位;
  } catch {
    return 'medium';
  }
}

function 建立岸线采样() {
  const 西 = [];
  const 东 = [];
  const 起 = 岛屿边界.minZ - 岸线外扩米;
  const 止 = 岛屿边界.maxZ + 岸线外扩米;
  for (let z = 起; z <= 止; z += 岸线采样间距米) {
    const 界 = 取岛屿边界纵坐标(Math.max(岛屿边界.minZ, Math.min(岛屿边界.maxZ, z)));
    西.push([z, 界.westX]);
    东.push([z, 界.eastX]);
  }
  return { 西, 东 };
}

function 构建海面几何(网格参数) {
  const { 角段, 径段, 内半径米, 外半径米 } = 网格参数;
  const 环顶点 = 角段;
  const 顶点数 = 1 + 环顶点 * (径段 + 1);
  const 位置 = new Float32Array(顶点数 * 3);
  const 索引 = [];
  位置[0] = 海面中心.x;
  位置[1] = 0;
  位置[2] = 海面中心.z;
  let 写针 = 3;
  for (let 径 = 0; 径 <= 径段; 径++) {
    const t = 径 / 径段;
    const 半径 = 内半径米 + (外半径米 - 内半径米) * Math.pow(t, 2.15);
    for (let 角 = 0; 角 < 角段; 角++) {
      const 弧度 = (角 / 角段) * Math.PI * 2;
      位置[写针++] = 海面中心.x + Math.cos(弧度) * 半径;
      位置[写针++] = 0;
      位置[写针++] = 海面中心.z + Math.sin(弧度) * 半径;
    }
  }
  for (let 角 = 0; 角 < 角段; 角++) {
    const 下 = 1 + 角;
    const 邻 = 1 + ((角 + 1) % 角段);
    索引.push(0, 邻, 下);
  }
  for (let 径 = 0; 径 < 径段; 径++) {
    const 基 = 1 + 径 * 环顶点;
    const 上基 = 1 + (径 + 1) * 环顶点;
    for (let 角 = 0; 角 < 角段; 角++) {
      const 邻 = (角 + 1) % 角段;
      const 甲 = 基 + 角;
      const 乙 = 基 + 邻;
      const 丙 = 上基 + 邻;
      const 丁 = 上基 + 角;
      索引.push(甲, 乙, 丙, 甲, 丙, 丁);
    }
  }
  const 几何 = new THREE.BufferGeometry();
  几何.setAttribute('position', new THREE.BufferAttribute(位置, 3));
  几何.setIndex(索引);
  几何.computeVertexNormals();
  几何.computeBoundingSphere();
  return 几何;
}

function 沙滩是否可铺(z) {
  for (const 码头 of 滨水码头表) {
    if (Math.abs(z - 码头.z) < 码头.width / 2 + 2) return false;
  }
  return true;
}

function 岸线横坐标(采样, z, 兜底) {
  if (!Array.isArray(采样) || 采样.length < 2) return 兜底;
  const 首 = 采样[0];
  const 末 = 采样[采样.length - 1];
  if (z <= 首[0]) return 首[1];
  if (z >= 末[0]) return 末[1];
  let 下 = 0;
  let 上 = 采样.length - 1;
  while (上 - 下 > 1) {
    const 中 = (下 + 上) >> 1;
    if (采样[中][0] <= z) 下 = 中;
    else 上 = 中;
  }
  const [z0, x0] = 采样[下];
  const [z1, x1] = 采样[上];
  const 比 = z1 === z0 ? 0 : (z - z0) / (z1 - z0);
  return x0 + (x1 - x0) * 比;
}

export function 构建沙滩带(岸线) {
  const 位置 = [];
  const 离岸表 = [];
  const 索引 = [];
  const 纵段 = Math.ceil((岛屿边界.maxZ - 岛屿边界.minZ) / 沙滩纵段米);
  for (const 侧 of ['west', 'east']) {
    const 符号 = 侧 === 'west' ? -1 : 1;
    const 段起 = 位置.length / 3;
    let 有效行 = 0;
    for (let 行 = 0; 行 <= 纵段; 行++) {
      const z = 岛屿边界.minZ + 行 * 沙滩纵段米;
      if (z > 岛屿边界.maxZ) break;
      const 岸 = 取岛屿边界纵坐标(z);
      const 采样 = 侧 === 'west' ? 岸线?.西 : 岸线?.东;
      const 基X = 岸线横坐标(采样, z, 侧 === 'west' ? 岸.westX : 岸.eastX);
      if (!沙滩是否可铺(z)) continue;
      for (const 偏移 of 沙滩横偏米) {
        位置.push(基X + 符号 * 偏移, 取沙滩高度(偏移), z);
        离岸表.push(偏移);
      }
      有效行++;
      if (有效行 > 1) {
        const 上 = 段起 + (有效行 - 2) * 沙滩横偏米.length;
        const 下 = 段起 + (有效行 - 1) * 沙滩横偏米.length;
        for (let 列 = 0; 列 + 1 < 沙滩横偏米.length; 列++) {
          索引.push(上 + 列, 下 + 列, 下 + 列 + 1, 上 + 列, 下 + 列 + 1, 上 + 列 + 1);
        }
      }
    }
  }
  const 几何 = new THREE.BufferGeometry();
  几何.setAttribute('position', new THREE.Float32BufferAttribute(位置, 3));
  几何.setAttribute('a离岸', new THREE.Float32BufferAttribute(离岸表, 1));
  几何.setIndex(索引);
  几何.computeVertexNormals();
  return 几何;
}

function 创建尾迹系统(容量) {
  const 基础 = new THREE.PlaneGeometry(1, 1);
  const 几何 = new THREE.InstancedBufferGeometry();
  几何.index = 基础.index;
  几何.setAttribute('position', 基础.attributes.position);
  几何.setAttribute('uv', 基础.attributes.uv);
  const 位置 = new THREE.InstancedBufferAttribute(new Float32Array(容量 * 3), 3);
  const 方向 = new THREE.InstancedBufferAttribute(new Float32Array(容量 * 2), 2);
  const 年龄 = new THREE.InstancedBufferAttribute(new Float32Array(容量), 1);
  const 强度 = new THREE.InstancedBufferAttribute(new Float32Array(容量), 1);
  const 长度 = new THREE.InstancedBufferAttribute(new Float32Array(容量), 1);
  const 宽度 = new THREE.InstancedBufferAttribute(new Float32Array(容量), 1);
  for (let 序 = 0; 序 < 容量; 序++) 年龄.array[序] = 999;
  几何.setAttribute('a位置', 位置);
  几何.setAttribute('a方向', 方向);
  几何.setAttribute('a年龄', 年龄);
  几何.setAttribute('a强度', 强度);
  几何.setAttribute('a长度', 长度);
  几何.setAttribute('a宽度', 宽度);
  几何.instanceCount = 容量;
  const 材质 = new THREE.MeshBasicNodeMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    fog: true
  });
  const a位置 = attribute('a位置', 'vec3');
  const a方向 = attribute('a方向', 'vec2');
  const a年龄 = attribute('a年龄', 'float');
  const a强度 = attribute('a强度', 'float');
  const v年龄 = varying(vertexStage(a年龄));
  const v强度 = varying(vertexStage(a强度));
  const a长度 = attribute('a长度', 'float');
  const a宽度 = attribute('a宽度', 'float');
  const 沿 = uv().x;
  const 横 = uv().y.sub(0.5);
  const 右 = vec2(a方向.y.negate(), a方向.x);
  const 平面 = vec2(a位置.x, a位置.z).add(a方向.mul(沿.mul(a长度))).add(右.mul(横.mul(a宽度)));
  材质.positionNode = vec3(平面.x, a位置.y.add(尾迹抬升米), 平面.y);
  const 新生 = smoothstep(0.0, 0.12, v年龄);
  const 衰减 = exp2(v年龄.mul(-0.9)).mul(新生);
  const 尾缘 = float(1.0).sub(沿).mul(0.55).add(0.45);
  const 横向 = smoothstep(0.0, 0.28, abs(横).oneMinus());
  材质.colorNode = vec3(0.86, 0.95, 0.97);
  材质.opacityNode = clamp(v强度.mul(衰减).mul(尾缘).mul(横向), 0.0, 0.85);
  const 网格 = new THREE.Mesh(几何, 材质);
  网格.name = '海面尾迹';
  网格.frustumCulled = false;
  网格.renderOrder = 4;
  const 状态 = { 网格, 位置, 方向, 年龄, 强度, 长度, 宽度, 容量, 已用: 0, 计时: 0 };
  function 更新(dt, 航迹源, 水面高度, 潮位) {
    状态.计时 += dt;
    const 列表 = typeof 航迹源 === 'function' ? 航迹源() || [] : [];
    let 序号 = 0;
    for (const 项 of 列表) {
      if (序号 >= 容量) break;
      const 速度 = Math.max(0, Number(项?.速度) || 0);
      if (速度 < 0.6) continue;
      const 朝向 = Number(项?.朝向) || 0;
      const 强度值 = 取尾迹强度(速度);
      if (强度值 <= 0.02) continue;
      位置.array[序号 * 3] = Number(项.x) || 0;
      位置.array[序号 * 3 + 1] = 水面高度 + 潮位;
      位置.array[序号 * 3 + 2] = Number(项.z) || 0;
      方向.array[序号 * 2] = -Math.sin(朝向);
      方向.array[序号 * 2 + 1] = -Math.cos(朝向);
      年龄.array[序号] = 0;
      强度.array[序号] = 强度值;
      长度.array[序号] = 取尾迹长度(速度);
      宽度.array[序号] = 水面常量.尾迹基础宽米 * (0.75 + 强度值 * 0.85);
      序号++;
    }
    for (let 余 = 序号; 余 < 容量; 余++) 年龄.array[余] += dt;
    状态.已用 = 序号;
    位置.needsUpdate = true;
    方向.needsUpdate = true;
    年龄.needsUpdate = true;
    强度.needsUpdate = true;
    长度.needsUpdate = true;
    宽度.needsUpdate = true;
  }
  return { ...状态, 更新 };
}

function 创建水花系统(容量) {
  const 基础 = new THREE.CircleGeometry(1, 18).rotateX(-Math.PI / 2);
  const 几何 = new THREE.InstancedBufferGeometry();
  几何.index = 基础.index;
  几何.setAttribute('position', 基础.attributes.position);
  const 位置 = new THREE.InstancedBufferAttribute(new Float32Array(容量 * 3), 3);
  const 年龄 = new THREE.InstancedBufferAttribute(new Float32Array(容量), 1);
  const 强度 = new THREE.InstancedBufferAttribute(new Float32Array(容量), 1);
  for (let 序 = 0; 序 < 容量; 序++) 年龄.array[序] = 999;
  几何.setAttribute('a位置', 位置);
  几何.setAttribute('a年龄', 年龄);
  几何.setAttribute('a强度', 强度);
  几何.instanceCount = 容量;
  const 材质 = new THREE.MeshBasicNodeMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide
  });
  const a位置 = attribute('a位置', 'vec3');
  const a年龄 = attribute('a年龄', 'float');
  const a强度 = attribute('a强度', 'float');
  const v强度 = varying(vertexStage(a强度));
  const 寿命 = float(水花寿命秒);
  const 比例 = clamp(a年龄.div(寿命), 0.0, 1.0);
  const 半径 = float(1.2).add(比例.mul(水花最大半径米));
  const 平面 = vec2(positionLocal.x, positionLocal.z).mul(半径);
  材质.positionNode = a位置.add(vec3(平面.x, 0.08, 平面.y));
  材质.colorNode = vec3(0.9, 0.97, 1.0);
  材质.opacityNode = clamp(v强度.mul(float(1.0).sub(比例)).mul(0.9), 0.0, 0.9);
  const 网格 = new THREE.Mesh(几何, 材质);
  网格.name = '入水水花';
  网格.frustumCulled = false;
  网格.renderOrder = 5;
  const 池 = 创建水花池(容量);
  let 游标 = 0;
  function 记录(x, y, z, 强度值) {
    const 记录值 = 池.压入({ x, y, z, 强度: 强度值 });
    const 槽 = 游标 % 容量;
    游标++;
    位置.array[槽 * 3] = 记录值.x;
    位置.array[槽 * 3 + 1] = 记录值.y;
    位置.array[槽 * 3 + 2] = 记录值.z;
    年龄.array[槽] = 0;
    强度.array[槽] = 记录值.强度;
    位置.needsUpdate = true;
    年龄.needsUpdate = true;
    强度.needsUpdate = true;
  }
  function 更新(dt) {
    for (let 序 = 0; 序 < 容量; 序++) {
      年龄.array[序] = Math.min(999, 年龄.array[序] + dt);
    }
    池.推进(dt);
    年龄.needsUpdate = true;
  }
  return { 网格, 记录, 更新, 池 };
}

export function 创建场景颜色快照(选项 = {}) {
  const 渲染器 = 选项.渲染器;
  if (!渲染器) throw new Error('场景颜色快照需要渲染器');
  const 源纹理 = 选项.源纹理 ?? null;
  const 帧序 = uniform(0);
  const 缓冲 = [0, 1].map(() => {
    const 目标 = new THREE.RenderTarget(1, 1, {
      type: 源纹理?.type ?? THREE.HalfFloatType,
      depthBuffer: false,
      stencilBuffer: false
    });
    目标.texture.name = '场景颜色快照';
    目标.texture.minFilter = THREE.LinearFilter;
    目标.texture.magFilter = THREE.LinearFilter;
    目标.texture.generateMipmaps = false;
    return 目标;
  });
  const 采样器 = 缓冲.map((目标) => texture(目标.texture));
  let 读取序号 = 0;
  let 写入序号 = 1;
  let 提交次数 = 0;
  let 失败次数 = 0;
  let 已警告类型不符 = false;

  function 采样节点() {
    return {
      sample(坐标) {
        return mix(采样器[0].sample(坐标), 采样器[1].sample(坐标), 帧序);
      }
    };
  }

  function 全屏节点() {
    return mix(
      texture(缓冲[0].texture, screenUV),
      texture(缓冲[1].texture, screenUV),
      帧序
    );
  }

  function 提交() {
    if (!源纹理) return false;
    const 宽 = Math.floor(Number(源纹理.image?.width) || 0);
    const 高 = Math.floor(Number(源纹理.image?.height) || 0);
    if (宽 <= 0 || 高 <= 0) return false;
    const 目标 = 缓冲[写入序号];
    if (目标.texture.type !== 源纹理.type) {
      if (!已警告类型不符) {
        已警告类型不符 = true;
        console.warn('[水面折射] 场景颜色缓冲类型与快照不一致，折射沿用上一帧快照');
      }
      失败次数++;
      return false;
    }
    for (const 缓冲项 of 缓冲) {
      if (缓冲项.width !== 宽 || 缓冲项.height !== 高) 缓冲项.setSize(宽, 高);
    }
    try {
      渲染器.copyTextureToTexture(源纹理, 目标.texture);
    } catch {
      失败次数++;
      return false;
    }
    读取序号 = 写入序号;
    写入序号 = 1 - 写入序号;
    帧序.value = 读取序号;
    提交次数++;
    return true;
  }

  function 统计() {
    return {
      提交次数,
      失败次数,
      读取序号,
      写入序号,
      宽度: 缓冲[读取序号].width,
      高度: 缓冲[读取序号].height
    };
  }

  return {
    采样节点,
    全屏节点,
    提交,
    统计,
    缓冲,
    当前读取序号: () => 读取序号,
    当前写入序号: () => 写入序号
  };
}

export function 创建水面系统(选项 = {}) {
  const 场景 = 选项.场景;
  if (!场景) throw new Error('创建水面系统需要场景');
  let 画质档 = 选项.画质档 ?? 读取默认画质档();
  let 预设 = 取水面画质(画质档);
  const 岸线 = 建立岸线采样();
  const 根 = new THREE.Group();
  根.name = '海面系统';

  let 后处理连接 = null;
  let 材质 = 创建动态水面材质({
    画质档,
    岸线西: 岸线.西,
    岸线东: 岸线.东,
    场景颜色节点: 后处理连接?.场景颜色 ?? null,
    反射节点: 后处理连接?.反射 ?? null
  });
  let 几何 = 构建海面几何(预设.网格);
  const 网格 = new THREE.Mesh(几何, 材质);
  网格.name = '海面';
  网格.frustumCulled = false;
  网格.renderOrder = 1;
  网格.position.y = 水面常量.海面基准高度;
  根.add(网格);

  const 沙滩几何 = 构建沙滩带(岸线);
  const 沙滩材质 = 创建沙滩材质({ 画质档 });
  const 沙滩 = new THREE.Mesh(沙滩几何, 沙滩材质);
  沙滩.name = '海岸沙滩';
  沙滩.frustumCulled = false;
  沙滩.receiveShadow = true;
  根.add(沙滩);

  const 尾迹 = 创建尾迹系统(预设.预算.尾迹数量);
  const 水花 = 创建水花系统(预设.预算.水花数量);
  根.add(尾迹.网格);
  根.add(水花.网格);
  场景.add(根);

  const 状态 = {
    时间: 0,
    潮位: 0,
    雨量: 0,
    水下深度: 0,
    航迹源: 选项.取航迹 ?? null,
    天气源: 选项.取天气 ?? null,
    已入水: 0
  };

  function 设置航迹源(源) {
    状态.航迹源 = typeof 源 === 'function' ? 源 : null;
  }

  function 设置天气源(源) {
    状态.天气源 = typeof 源 === 'function' ? 源 : null;
  }

  function 设置天气(参数) {
    const 雨 = Number(参数?.雨量);
    if (Number.isFinite(雨)) 状态.雨量 = Math.max(0, Math.min(1, 雨));
    材质.userData.水面.u雨量.value = 状态.雨量;
    沙滩材质.userData.沙滩.u浪强.value = 0.4 + 状态.雨量 * 1.1;
  }

  function 设置画质档(新档) {
    const 归一 = 取水面画质(新档);
    if (归一.档位 === 预设.档位) return;
    画质档 = 归一.档位;
    预设 = 归一;
    const 新几何 = 构建海面几何(预设.网格);
    const 新材质 = 创建动态水面材质({
      画质档,
      岸线西: 岸线.西,
      岸线东: 岸线.东,
      场景颜色节点: 后处理连接?.场景颜色 ?? null,
      反射节点: 后处理连接?.反射 ?? null
    });
    网格.geometry.dispose();
    网格.geometry = 新几何;
    网格.material.dispose();
    网格.material = 新材质;
    几何 = 新几何;
    材质 = 新材质;
    材质.userData.水面.u时间.value = 状态.时间;
    材质.userData.水面.u潮位.value = 状态.潮位;
    材质.userData.水面.u雨量.value = 状态.雨量;
    材质.userData.水面.u水下深度.value = 状态.水下深度;
  }

  function 设置后处理(连接) {
    后处理连接 = 连接 || null;
    const 新材质 = 创建动态水面材质({
      画质档,
      岸线西: 岸线.西,
      岸线东: 岸线.东,
      场景颜色节点: 后处理连接?.场景颜色 ?? null,
      反射节点: 后处理连接?.反射 ?? null
    });
    网格.material = 新材质;
    材质.dispose();
    材质 = 新材质;
    材质.userData.水面.u时间.value = 状态.时间;
    材质.userData.水面.u潮位.value = 状态.潮位;
    材质.userData.水面.u雨量.value = 状态.雨量;
  }

  function 记录入水(x, y, z, 强度值 = 1) {
    水花.记录(x, y, z, 强度值);
    状态.已入水++;
  }

  function 更新(dt) {
    const 步 = Math.max(0, Math.min(0.1, Number(dt) || 0));
    状态.时间 += 步;
    状态.潮位 = 取潮位(状态.时间);
    材质.userData.水面.u时间.value = 状态.时间;
    材质.userData.水面.u潮位.value = 状态.潮位;
    if (状态.天气源) 设置天气(状态.天气源());
    else {
      const 地面湿 = Number(城市统一量.uRoadWetness?.value) || 0;
      设置天气({ 雨量: Math.max(0, Math.min(1, (地面湿 - 0.15) / 0.7)) });
    }
    const 相机 = 场景.userData?.水面相机;
    if (相机) {
      const 深度 = Math.max(0, 水面常量.海面基准高度 + 状态.潮位 - 相机.position.y);
      const 潜水 = typeof document !== 'undefined' && document.body?.dataset?.gameState === 'diving';
      状态.水下深度 = 潜水 ? Math.min(深度, 最大潜水深度) : Math.min(深度, 最大潜水深度);
      材质.userData.水面.u水下深度.value = 状态.水下深度;
    }
    沙滩材质.userData.沙滩.u潮位.value = 状态.潮位;
    沙滩材质.userData.沙滩.u时间.value = 状态.时间;
    尾迹.更新(步, 状态.航迹源, 水面常量.海面基准高度, 状态.潮位);
    水花.更新(步);
  }

  function 设置相机(相机) {
    场景.userData.水面相机 = 相机;
  }

  function 释放() {
    if (typeof window !== 'undefined') window.removeEventListener('leonida:quality', 画质监听);
    场景.remove(根);
    for (const 物 of [几何, 沙滩几何, 尾迹.网格.geometry, 水花.网格.geometry]) 物?.dispose();
    for (const 材 of [材质, 沙滩材质, 尾迹.网格.material, 水花.网格.material]) 材?.dispose();
  }

  function 统计() {
    return {
      档位: 预设.档位,
      绘制调用: 4,
      顶点数: 几何.attributes.position.count,
      沙滩顶点数: 沙滩几何.attributes.position.count,
      尾迹容量: 尾迹.容量,
      水花容量: 水花.池.容量,
      水花数量: 水花.池.数量,
      水下深度: 状态.水下深度,
      雨量: 状态.雨量,
      潮位: 状态.潮位
    };
  }

  const 画质监听 = (事件) => {
    if (事件?.detail?.档位) 设置画质档(事件.detail.档位);
  };
  if (typeof window !== 'undefined') window.addEventListener('leonida:quality', 画质监听);

  const 系统 = {
    根,
    网格,
    沙滩,
    材质,
    预设,
    更新,
    设置天气,
    设置天气源,
    设置航迹源,
    设置后处理,
    设置画质档,
    设置相机,
    记录入水,
    释放,
    统计,
    取绘制调用数: () => 统计().绘制调用
  };
  return 系统;
}

export function 离岸浅水系数(离岸距离米) {
  return 取浅水衰减(由离岸距离取水深(离岸距离米));
}

export function 沙滩颜色样本(离岸距离米, 潮位米) {
  return 取沙滩颜色(离岸距离米, 潮位米);
}

export function 水面线偏移(潮位米) {
  return 取水线离岸距离(潮位米);
}

export function 雨量到涟漪(雨量) {
  return 取涟漪密度(雨量);
}

export function 波表快照(档位) {
  return 水面波表.slice(0, 取水面画质(档位).波浪层数);
}

export const 水面材质常量 = Object.freeze({
  海面中心,
  沙滩横偏米,
  尾迹抬升米,
  浪线抬升米,
  水花寿命秒,
  水花最大半径米
});

