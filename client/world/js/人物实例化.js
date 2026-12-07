import * as THREE from 'three/webgpu';
import {
  Fn,
  vec3,
  vec4,
  int,
  mat3,
  mat4,
  attribute,
  instanceIndex,
  attributeArray,
  uniform,
  texture,
  normalize,
  cross,
  float,
  cameraViewMatrix
} from 'three/tsl';
import { clone as 骨骼克隆 } from 'three/addons/utils/SkeletonUtils.js';
import { 读取人群资源, 准备人物模型 } from './人物资源.js';
import { 伪随机 } from './随机.js';
import { 行人LOD距离阈值米 } from '../../../shared/domain/行人外观表.js';

export const 人物实例化参数 = Object.freeze({
  每角色容量: 48,
  总实例上限: 48,
  外部每角色容量: 16,
  骨骼上限: 32,
  站定速度: 0.04,
  奔跑速度: 1.5,
  过渡秒: 0.16,
  身高米: 1.75,
  每帧新建上限: 4,
  步态名: Object.freeze({ 站: 'idle', 走: 'walk', 跑: 'run' }),
  静态行为: Object.freeze(['排队', '交谈'])
});

export const 角色键表 = Object.freeze({ 男: 'jason', 女: 'lucia' });

const 位姿槽数 = 2;

const 共享批表 = new WeakMap();

export function 取共享近景人物批(场景) {
  if (!场景 || typeof 场景 !== 'object') return null;
  return 共享批表.get(场景) ?? null;
}

export function 规范外部实例(项) {
  if (!项 || typeof 项 !== 'object') return null;
  if (!Number.isFinite(项.x) || !Number.isFinite(项.z)) return null;
  const 身高 = Number.isFinite(项.身高) && 项.身高 > 0 ? 项.身高 : 人物实例化参数.身高米;
  return {
    女性: 项.女性 === true,
    x: 项.x,
    y: Number.isFinite(项.y) ? 项.y : 0,
    z: 项.z,
    偏航: Number.isFinite(项.偏航) ? 项.偏航 : 0,
    滚动: Number.isFinite(项.滚动) ? 项.滚动 : 0,
    缩放: 身高 / 人物实例化参数.身高米
  };
}

export function 实例槽位(序号, 容量) {
  if (!Number.isInteger(序号) || !Number.isInteger(容量) || 容量 <= 0) return -1;
  return 序号 >= 0 && 序号 < 容量 ? 序号 : -1;
}

export function 取实例步态(速度) {
  const 速 = Number.isFinite(速度) ? Math.abs(速度) : 0;
  if (速 <= 人物实例化参数.站定速度) return 人物实例化参数.步态名.站;
  return 速 > 人物实例化参数.奔跑速度 ? 人物实例化参数.步态名.跑 : 人物实例化参数.步态名.走;
}

export function 实例动画时刻(时刻, 相位, 时长) {
  if (!Number.isFinite(时长) || 时长 <= 0) return 0;
  const 时刻值 = Number.isFinite(时刻) ? 时刻 : 0;
  const 相位值 = Number.isFinite(相位) ? 相位 : 0;
  const 余 = (时刻值 + 相位值) % 时长;
  return 余 < 0 ? 余 + 时长 : 余;
}

export function 实例可绘制(距离米) {
  const 距 = Number.isFinite(距离米) ? 距离米 : 行人LOD距离阈值米.裁剪 + 1;
  return 距 <= 行人LOD距离阈值米.远景;
}

export function 可合批行人(行人) {
  if (!行人 || typeof 行人 !== 'object') return false;
  if (行人.是玩家 === true) return false;
  if (行人.type !== 'pedestrian') return false;
  if (行人.placed !== true || 行人.fall) return false;
  if (!Number.isInteger(行人.index)) return false;
  if (!行人.rig || !Number.isFinite(行人.rig.yaw)) return false;
  return true;
}

export function 通用实例矩阵(x, y, z, 缩放, 偏航) {
  const 正 = Number.isFinite(偏航) ? Math.sin(偏航) : 0;
  const 余 = Number.isFinite(偏航) ? Math.cos(偏航) : 1;
  const 标尺 = Number.isFinite(缩放) ? 缩放 : 1;
  return new Float32Array([
    余 * 标尺, 0, -正 * 标尺, 0,
    0, 标尺, 0, 0,
    正 * 标尺, 0, 余 * 标尺, 0,
    Number.isFinite(x) ? x : 0, Number.isFinite(y) ? y : 0, Number.isFinite(z) ? z : 0, 1
  ]);
}

export function 变换点(矩阵, 点) {
  const x = 点[0], y = 点[1], z = 点[2];
  return [
    矩阵[0] * x + 矩阵[4] * y + 矩阵[8] * z + 矩阵[12],
    矩阵[1] * x + 矩阵[5] * y + 矩阵[9] * z + 矩阵[13],
    矩阵[2] * x + 矩阵[6] * y + 矩阵[10] * z + 矩阵[14]
  ];
}

export function 混合骨骼矩阵(骨矩阵表, 骨骼数, 索引, 权重) {
  const 结果 = new Float32Array(16);
  if (!骨矩阵表 || !Number.isInteger(骨骼数) || 骨骼数 <= 0) return 结果;
  for (let 槽 = 0; 槽 < 4; 槽++) {
    const 权 = Number(权重?.[槽]);
    if (!(权 > 0)) continue;
    const 序 = Number(索引?.[槽]);
    if (!Number.isInteger(序) || 序 < 0 || 序 >= 骨骼数) continue;
    const 基 = 序 * 16;
    for (let i = 0; i < 16; i++) 结果[i] += 骨矩阵表[基 + i] * 权;
  }
  return 结果;
}

export function 写实例骨骼(缓冲, 序号, 容量, 步长, 骨骼数, 骨矩阵) {
  const 槽位 = 实例槽位(序号, 容量);
  if (槽位 < 0 || !缓冲 || !骨矩阵) return false;
  const 起 = 槽位 * 步长 * 4;
  const 数量 = Math.min(骨骼数 * 16, Math.max(0, 缓冲.length - 起 - 位姿槽数 * 4));
  if (数量 <= 0) return false;
  缓冲.set(骨矩阵.subarray ? 骨矩阵.subarray(0, 数量) : 骨矩阵.slice(0, 数量), 起);
  return true;
}

export function 写实例姿态(缓冲, 序号, 容量, 步长, x, y, z, 缩放, 偏航) {
  const 槽位 = 实例槽位(序号, 容量);
  if (槽位 < 0 || !缓冲) return false;
  const 起 = 槽位 * 步长 * 4 + (步长 - 位姿槽数) * 4;
  if (起 < 0 || 起 + 位姿槽数 * 4 > 缓冲.length) return false;
  const 正 = Number.isFinite(偏航) ? Math.sin(偏航) : 0;
  const 余 = Number.isFinite(偏航) ? Math.cos(偏航) : 1;
  缓冲[起] = Number.isFinite(x) ? x : 0;
  缓冲[起 + 1] = Number.isFinite(y) ? y : 0;
  缓冲[起 + 2] = Number.isFinite(z) ? z : 0;
  缓冲[起 + 3] = Number.isFinite(缩放) ? 缩放 : 1;
  缓冲[起 + 4] = 正;
  缓冲[起 + 5] = 余;
  缓冲[起 + 6] = 0;
  缓冲[起 + 7] = 0;
  return true;
}

export function 写实例滚动(缓冲, 序号, 容量, 步长, 滚动) {
  const 槽位 = 实例槽位(序号, 容量);
  if (槽位 < 0 || !缓冲) return false;
  const 起 = 槽位 * 步长 * 4 + (步长 - 位姿槽数) * 4;
  if (起 < 0 || 起 + 位姿槽数 * 4 > 缓冲.length) return false;
  const 角 = Number.isFinite(滚动) ? 滚动 : 0;
  缓冲[起 + 6] = Math.sin(角);
  缓冲[起 + 7] = 1 - Math.cos(角);
  return true;
}

export function 实例世界位置(地面Y, 偏移, 偏航, x, z) {
  const 正 = Number.isFinite(偏航) ? Math.sin(偏航) : 0;
  const 余 = Number.isFinite(偏航) ? Math.cos(偏航) : 1;
  const 偏X = Number.isFinite(偏移?.x) ? 偏移.x : 0;
  const 偏Y = Number.isFinite(偏移?.y) ? 偏移.y : 0;
  const 偏Z = Number.isFinite(偏移?.z) ? 偏移.z : 0;
  const 基X = Number.isFinite(x) ? x : 0;
  const 基Z = Number.isFinite(z) ? z : 0;
  return { x: 基X + 余 * 偏X + 正 * 偏Z, y: (Number.isFinite(地面Y) ? 地面Y : 0) + 偏Y, z: 基Z - 正 * 偏X + 余 * 偏Z };
}

function 找主蒙皮(根) {
  let 命中 = null;
  根.traverse((节点) => {
    if (!命中 && 节点.isSkinnedMesh && 节点.skeleton) 命中 = 节点;
  });
  return 命中;
}

function 复制材质参数(源) {
  return {
    map: 源.map ?? null,
    color: 源.color ? 源.color.clone() : new THREE.Color(0xffffff),
    roughness: Number.isFinite(源.roughness) ? 源.roughness : 1,
    metalness: Number.isFinite(源.metalness) ? 源.metalness : 0,
    side: 源.side ?? THREE.FrontSide,
    transparent: 源.transparent === true,
    opacity: Number.isFinite(源.opacity) ? 源.opacity : 1,
    alphaTest: Number.isFinite(源.alphaTest) ? 源.alphaTest : 0,
    emissive: 源.emissive ? 源.emissive.clone() : new THREE.Color(0x000000),
    emissiveIntensity: Number.isFinite(源.emissiveIntensity) ? 源.emissiveIntensity : 1
  };
}

function 创建部件材质(源材质, 批, 反绑定, 几何) {
  const 材质 = new THREE.MeshStandardNodeMaterial(复制材质参数(源材质));
  材质.name = 源材质.name;
  const 缓冲 = 批.缓冲;
  const 块基 = int(instanceIndex).mul(批.步长);
  const 骨矩阵 = (序) => {
    const 基 = 块基.add(int(序).mul(4));
    return mat4(缓冲.element(基), 缓冲.element(基.add(1)), 缓冲.element(基.add(2)), 缓冲.element(基.add(3)));
  };
  const 索引 = attribute('skinIndex', 'vec4');
  const 权重 = attribute('skinWeight', 'vec4');
  const 蒙皮 = 骨矩阵(索引.x).mul(权重.x)
    .add(骨矩阵(索引.y).mul(权重.y))
    .add(骨矩阵(索引.z).mul(权重.z))
    .add(骨矩阵(索引.w).mul(权重.w));
  const 反绑定节点 = uniform(反绑定, 'mat4');
  const 骨架 = mat3(反绑定节点.mul(蒙皮));
  const 位姿节点 = 缓冲.element(块基.add(批.骨骼数 * 4));
  const 转向节点 = 缓冲.element(块基.add(批.骨骼数 * 4 + 1));
  const 缩 = 位姿节点.w;
  const 正弦 = 转向节点.x;
  const 余弦 = 转向节点.y;
  const 滚正弦 = 转向节点.z;
  const 滚余弦 = float(1.0).sub(转向节点.w);
  const 滚动旋转 = (向量) => vec3(
    滚余弦.mul(向量.x).sub(滚正弦.mul(向量.y)),
    滚正弦.mul(向量.x).add(滚余弦.mul(向量.y)),
    向量.z
  );
  const 偏航旋转 = (向量) => vec3(余弦.mul(向量.x).add(正弦.mul(向量.z)), 向量.y, 余弦.mul(向量.z).sub(正弦.mul(向量.x)));
  材质.positionNode = Fn(() => {
    const 蒙皮点 = 反绑定节点.mul(蒙皮).mul(vec4(attribute('position', 'vec3'), 1.0)).xyz;
    return 偏航旋转(滚动旋转(蒙皮点)).mul(缩).add(位姿节点.xyz);
  })();
  const 基础法线 = normalize(骨架.mul(attribute('normal', 'vec3')));
  const 有切线 = Boolean(几何.getAttribute('tangent') && 几何.getAttribute('uv'));
  if (源材质.normalMap && 有切线) {
    const 切线属性 = attribute('tangent', 'vec4');
    const 切线 = normalize(骨架.mul(切线属性.xyz));
    const 副切线 = cross(基础法线, 切线).mul(切线属性.w);
    const 采样 = texture(源材质.normalMap, attribute('uv', 'vec2')).xyz.mul(2.0).sub(1.0);
    const 强度 = 源材质.normalScale ?? new THREE.Vector2(1, 1);
    const 扰动 = vec3(采样.x.mul(强度.x), 采样.y.mul(强度.y), 采样.z);
    const 世界法线 = normalize(切线.mul(扰动.x).add(副切线.mul(扰动.y)).add(基础法线.mul(扰动.z)));
    材质.normalNode = cameraViewMatrix.transformDirection(偏航旋转(滚动旋转(世界法线)));
  } else {
    材质.normalNode = cameraViewMatrix.transformDirection(偏航旋转(滚动旋转(基础法线)));
  }
  return 材质;
}

class 角色批 {
  constructor(场景, 角色, 容量, 外部容量 = 0) {
    this.场景 = 场景;
    this.角色 = 角色;
    this.容量 = 容量;
    this.外部容量 = Math.max(0, Number.isInteger(外部容量) ? 外部容量 : 0);
    this.总容量 = 容量 + this.外部容量;
    this.就绪 = false;
    this.骨骼数 = 0;
    this.步长 = 0;
    this.比例 = 1;
    this.偏移 = new THREE.Vector3();
    this.部件 = [];
    this.实例表 = new Map();
    this.外部表 = new Map();
    this.外部状态 = new Map();
    this.空闲 = [];
    this.数量 = 0;
    this.时钟 = 0;
    this.新建计数 = 0;
    this.载入中 = null;
    this.错误 = '';
  }

  准备() {
    if (!this.载入中) this.载入中 = this.装载().catch((错误) => {
      this.错误 = String(错误?.message ?? 错误);
      console.warn('[人物实例化] 角色装载失败', this.角色, this.错误);
      return false;
    });
    return this.载入中;
  }

  async 装载() {
    const { gltf } = await 读取人群资源(this.角色);
    const 容器 = 准备人物模型(gltf.scene, 人物实例化参数.身高米);
    const 模型 = 容器.children[0];
    if (!模型) throw new Error('人物模型为空');
    const 主蒙皮 = 找主蒙皮(模型);
    if (!主蒙皮) throw new Error('人物骨架缺失');
    if (主蒙皮.skeleton.bones.length > 人物实例化参数.骨骼上限) throw new Error('人物骨骼超出实例化上限');
    this.骨骼数 = 主蒙皮.skeleton.bones.length;
    this.步长 = this.骨骼数 * 4 + 位姿槽数;
    this.比例 = Number.isFinite(模型.scale.x) && 模型.scale.x > 0 ? 模型.scale.x : 1;
    this.偏移.copy(模型.position);
    this.缓冲 = attributeArray(this.总容量 * this.步长, 'vec4').toReadOnly();
    this.骨架缓冲 = this.缓冲.value.array;
    this.动画表 = new Map();
    for (const 片段 of gltf.animations ?? []) this.动画表.set(String(片段.name).toLowerCase(), 片段);
    this.模板 = gltf.scene;
    const 网格们 = [];
    模型.traverse((节点) => {
      if (!节点.isMesh || /weapon/i.test(节点.name || '')) return;
      if (!节点.geometry || !节点.material) return;
      网格们.push(节点);
    });
    for (const 节点 of 网格们) this.挂部件(节点);
    this.就绪 = this.部件.length > 0;
    return this.就绪;
  }

  挂部件(节点) {
    const 几何 = 节点.geometry.clone();
    if (节点.bindMatrix) 几何.applyMatrix4(节点.bindMatrix);
    const 索引 = 几何.getAttribute('skinIndex');
    if (索引) {
      const 浮点 = new Float32Array(索引.count * 4);
      for (let i = 0; i < 索引.count; i++) {
        浮点[i * 4] = 索引.getX(i);
        浮点[i * 4 + 1] = 索引.getY(i);
        浮点[i * 4 + 2] = 索引.getZ(i);
        浮点[i * 4 + 3] = 索引.getW(i);
      }
      几何.setAttribute('skinIndex', new THREE.Float32BufferAttribute(浮点, 4));
    }
    const 源材质 = Array.isArray(节点.material) ? 节点.material[0] : 节点.material;
    const 反绑定 = 节点.bindMatrixInverse ?? new THREE.Matrix4();
    const 材质 = 创建部件材质(源材质, this, 反绑定, 几何);
    const 网格 = new THREE.Mesh(几何, 材质);
    网格.name = `近景人物实例:${源材质.name || 节点.name || '部件'}`;
    网格.matrixAutoUpdate = false;
    网格.frustumCulled = false;
    网格.castShadow = false;
    网格.receiveShadow = true;
    网格.count = 0;
    网格.visible = false;
    this.场景.add(网格);
    this.部件.push(网格);
  }

  新建实例(行人) {
    const 复用 = this.空闲.pop();
    if (复用) {
      复用.重置(行人);
      return 复用;
    }
    const 克隆 = 骨骼克隆(this.模板);
    const 主蒙皮 = 找主蒙皮(克隆);
    if (!主蒙皮) return null;
    const mixer = new THREE.AnimationMixer(克隆);
    const 动作表 = new Map();
    for (const [名, 片段] of this.动画表) 动作表.set(名, mixer.clipAction(片段));
    const 过渡 = 人物实例化参数.过渡秒;
    const 条目 = {
      克隆,
      骨架: 主蒙皮.skeleton,
      mixer,
      动作表,
      当前: '',
      相位: 0,
      时钟: 0,
      播放(名称) {
        if (this.当前 === 名称) return;
        const 下一个 = this.动作表.get(名称) ?? this.动作表.get(人物实例化参数.步态名.站) ?? this.动作表.values().next().value;
        if (!下一个) return;
        const 上一个 = this.动作表.get(this.当前);
        if (上一个 && 上一个 !== 下一个) 上一个.fadeOut(过渡);
        const 片段 = typeof 下一个.getClip === 'function' ? 下一个.getClip() : null;
        下一个.reset().setEffectiveWeight(1).fadeIn(过渡).play();
        下一个.time = 实例动画时刻(this.时钟, this.相位 * (片段?.duration ?? 0), 片段?.duration ?? 0);
        this.当前 = 名称;
      },
      重置(行人) {
        this.相位 = 伪随机(Number.isInteger(行人?.index) ? 行人.index : 0, 7);
        this.时钟 = 0;
        this.当前 = '';
        for (const 动作 of this.动作表.values()) 动作.stop();
      },
      回收() {
        this.mixer.stopAllAction();
        this.当前 = '';
      }
    };
    条目.重置(行人);
    return 条目;
  }

  新建静态实例() {
    const 复用 = this.空闲.pop();
    const 条目 = 复用 ?? this.新建实例({ index: 0 });
    if (!条目) return null;
    if (复用) 条目.重置({ index: 0 });
    条目.相位 = 0;
    条目.时钟 = 0;
    条目.当前 = '';
    条目.播放(人物实例化参数.步态名.站);
    条目.mixer.update(0);
    return 条目;
  }

  登记外部(键, 项) {
    if (typeof 键 !== 'string' || !键 || !项 || typeof 项 !== 'object') return false;
    this.外部表.set(键, 项);
    return true;
  }

  注销外部(键) {
    return this.外部表.delete(键);
  }

  注销外部前缀(前缀) {
    if (typeof 前缀 !== 'string' || !前缀) return 0;
    let 数 = 0;
    for (const 键 of [...this.外部表.keys()]) {
      if (!键.startsWith(前缀)) continue;
      this.外部表.delete(键);
      数++;
    }
    return 数;
  }

  更新(行人表, dt, 外部表 = null) {
    if (!this.就绪) return;
    this.时钟 += dt;
    this.新建计数 = 0;
    const 存活 = new Set();
    let 序 = 0;
    for (const 项 of 行人表) {
      if (序 >= this.容量) break;
      const 行人 = 项.行人;
      let 状态 = this.实例表.get(行人);
      if (!状态) {
        if (this.新建计数 >= 人物实例化参数.每帧新建上限) continue;
        this.新建计数++;
        状态 = this.新建实例(行人);
        if (!状态) continue;
        this.实例表.set(行人, 状态);
      }
      存活.add(行人);
      状态.时钟 = this.时钟;
      const 速 = Math.hypot(行人.rig.vx || 0, 行人.rig.vz || 0);
      const 静态 = 人物实例化参数.静态行为.includes(行人.行为);
      状态.播放(静态 ? 人物实例化参数.步态名.站 : 取实例步态(速));
      状态.mixer.update(Math.min(Math.max(dt, 0), 0.08));
      状态.克隆.updateMatrixWorld(true);
      状态.骨架.update();
      if (!写实例骨骼(this.骨架缓冲, 序, this.总容量, this.步长, this.骨骼数, 状态.骨架.boneMatrices)) break;
      const 偏航 = 行人.rig.yaw;
      const 位 = 实例世界位置(项.地面, this.偏移, 偏航, 行人.x, 行人.z);
      if (!写实例姿态(this.骨架缓冲, 序, this.总容量, this.步长, 位.x, 位.y, 位.z, this.比例, 偏航)) break;
      序++;
    }
    const 外部存活 = new Set();
    if (外部表) {
      for (const [键, 项] of 外部表) {
        if (序 >= this.总容量) break;
        let 状态 = this.外部状态.get(键);
        if (!状态) {
          状态 = this.新建静态实例();
          if (!状态) continue;
          this.外部状态.set(键, 状态);
        }
        外部存活.add(键);
        状态.克隆.updateMatrixWorld(true);
        状态.骨架.update();
        if (!写实例骨骼(this.骨架缓冲, 序, this.总容量, this.步长, this.骨骼数, 状态.骨架.boneMatrices)) break;
        const 位 = 实例世界位置(项.y, this.偏移, 项.偏航, 项.x, 项.z);
        if (!写实例姿态(this.骨架缓冲, 序, this.总容量, this.步长, 位.x, 位.y, 位.z, this.比例 * 项.缩放, 项.偏航)) break;
        if (!写实例滚动(this.骨架缓冲, 序, this.总容量, this.步长, 项.滚动)) break;
        序++;
      }
    }
    for (const [键, 状态] of this.外部状态) {
      if (外部存活.has(键)) continue;
      状态.回收();
      this.外部状态.delete(键);
      if (this.空闲.length < this.容量) this.空闲.push(状态);
    }
    for (const [行人, 状态] of this.实例表) {
      if (存活.has(行人)) continue;
      状态.回收();
      this.实例表.delete(行人);
      if (this.空闲.length < this.容量) this.空闲.push(状态);
    }
    this.数量 = 序;
    for (const 网格 of this.部件) {
      网格.count = 序;
      网格.visible = 序 > 0;
    }
    if (序 > 0) {
      const 属性 = this.缓冲.value;
      属性.clearUpdateRanges();
      属性.addUpdateRange(0, 序 * this.步长 * 4);
      属性.needsUpdate = true;
    }
  }

  实例位置() {
    const 结果 = [];
    for (let 序 = 0; 序 < this.数量; 序++) {
      const 起 = 序 * this.步长 * 4 + (this.步长 - 位姿槽数) * 4;
      const 正 = this.骨架缓冲[起 + 4];
      const 余 = this.骨架缓冲[起 + 5];
      结果.push({
        x: this.骨架缓冲[起],
        y: this.骨架缓冲[起 + 1],
        z: this.骨架缓冲[起 + 2],
        缩放: this.骨架缓冲[起 + 3],
        偏航: Math.atan2(正, 余)
      });
    }
    return 结果;
  }

  清理() {
    for (const 状态 of this.实例表.values()) 状态.mixer.stopAllAction();
    for (const 状态 of this.外部状态.values()) 状态.mixer.stopAllAction();
    this.实例表.clear();
    this.外部状态.clear();
    this.外部表.clear();
    this.空闲.length = 0;
    this.数量 = 0;
    for (const 网格 of this.部件) {
      网格.count = 0;
      网格.visible = false;
    }
  }
}

export class 近景人物批 {
  constructor(场景) {
    const 已有 = 取共享近景人物批(场景);
    if (已有) return 已有;
    this.场景 = 场景;
    this.男外 = new Map();
    this.女外 = new Map();
    this.男批 = new 角色批(场景, 角色键表.男, 人物实例化参数.每角色容量, 人物实例化参数.外部每角色容量);
    this.女批 = new 角色批(场景, 角色键表.女, 人物实例化参数.每角色容量, 人物实例化参数.外部每角色容量);
    共享批表.set(场景, this);
  }

  准备() {
    return Promise.all([this.男批.准备(), this.女批.准备()]);
  }

  登记外部静态(键, 项) {
    const 规范 = 规范外部实例(项);
    if (!规范 || typeof 键 !== 'string' || !键) return false;
    (规范.女性 ? this.女外 : this.男外).set(键, 规范);
    return true;
  }

  注销外部静态(键) {
    const 男 = this.男外.delete(键);
    const 女 = this.女外.delete(键);
    return 男 || 女;
  }

  注销外部前缀(前缀) {
    if (typeof 前缀 !== 'string' || !前缀) return 0;
    let 数 = 0;
    for (const 表 of [this.男外, this.女外]) {
      for (const 键 of [...表.keys()]) {
        if (!键.startsWith(前缀)) continue;
        表.delete(键);
        数++;
      }
    }
    return 数;
  }

  外部实例数() {
    return this.男外.size + this.女外.size;
  }

  更新(男表, 女表, dt) {
    this.男批.更新(男表, dt, this.男外);
    this.女批.更新(女表, dt, this.女外);
  }

  清理() {
    this.男外.clear();
    this.女外.clear();
    this.男批.清理();
    this.女批.清理();
  }

  统计() {
    return {
      男: { 就绪: this.男批.就绪, 实例: this.男批.数量, 部件: this.男批.部件.length, 骨骼: this.男批.骨骼数, 错误: this.男批.错误 },
      女: { 就绪: this.女批.就绪, 实例: this.女批.数量, 部件: this.女批.部件.length, 骨骼: this.女批.骨骼数, 错误: this.女批.错误 }
    };
  }

  实例位置() {
    return [...this.女批.实例位置(), ...this.男批.实例位置()];
  }
}
