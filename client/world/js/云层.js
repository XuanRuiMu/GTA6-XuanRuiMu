import * as THREE from 'three/webgpu';
import {
  Fn,
  float,
  vec3,
  dot,
  mix,
  max,
  pow,
  exp,
  smoothstep,
  length,
  normalize,
  positionWorld,
  cameraPosition,
  uniform,
  vec4,
  texture
} from 'three/tsl';
import { 资源地址 } from '../../../shared/domain/资源地址.js';
import { 取云影强度 } from '../../../shared/domain/天气.js';

export const 云层规格表 = Object.freeze([
  Object.freeze({
    名称: '积雨云', 贴图: '积雨云', 高度米: 1500, 世界尺度米: 26000, 漂移系数: 1,
    不透明度: 0.96, 覆盖起点: 0.24, 覆盖软化: 0.2, 阴影强度: 1, 边缘辉光: 0.55
  }),
  Object.freeze({
    名称: '层积云', 贴图: '层积云', 高度米: 3400, 世界尺度米: 36000, 漂移系数: 0.7,
    不透明度: 0.82, 覆盖起点: 0.08, 覆盖软化: 0.24, 阴影强度: 0.6, 边缘辉光: 0.4
  }),
  Object.freeze({
    名称: '卷云', 贴图: '卷云', 高度米: 9200, 世界尺度米: 60000, 漂移系数: 0.42,
    不透明度: 0.62, 覆盖起点: 0.16, 覆盖软化: 0.3, 阴影强度: 0.2, 边缘辉光: 0.75
  })
]);

export const 云层平面尺寸 = 220000;
export const 云影平面尺寸 = 4200;
export const 云影高度米 = 0.45;
export const 云影贴图 = '层积云';

export function 取启用云层(预设, 上限 = 3) {
  if (!预设) return 云层规格表.slice(0, Math.max(1, Math.min(3, 上限)));
  const 层数 = Math.max(1, Math.min(3, Math.floor(Number(预设.云层数) || 1)));
  return 云层规格表.slice(0, 层数);
}

export function 计算图层覆盖(云量, 层) {
  const 比例 = Math.max(0, Math.min(1, 云量));
  const 起点 = 层.覆盖起点;
  return Math.max(0, Math.min(1, (比例 - 起点) / Math.max(0.05, 1 - 起点)));
}

export function 计算图层偏移(层, 经过秒, 风向度, 风速) {
  const 弧度 = (风向度 * Math.PI) / 180;
  const 速度 = Math.max(0, 风速) * 层.漂移系数;
  return {
    x: (Math.cos(弧度) * 速度 * 经过秒) / 层.世界尺度米,
    z: (Math.sin(弧度) * 速度 * 经过秒) / 层.世界尺度米
  };
}

export function 计算云影偏移(太阳方向, 高度米) {
  const 高度 = Number.isFinite(高度米) ? 高度米 : 云层规格表[0].高度米;
  const 高度比 = 高度 / Math.max(0.12, Math.abs(太阳方向.y));
  const 符号 = 太阳方向.y >= 0 ? -1 : 1;
  return { x: 太阳方向.x * 高度比 * 符号, z: 太阳方向.z * 高度比 * 符号 };
}

export function 取云影覆盖(天气参数) {
  return Math.max(0, Math.min(1, 天气参数.云量 * 0.85 + 天气参数.雨量 * 0.15));
}

function 创建云纹理(名称) {
  const 纹理 = new THREE.TextureLoader().load(资源地址(`textures/云/${名称}.png`));
  纹理.wrapS = 纹理.wrapT = THREE.RepeatWrapping;
  纹理.colorSpace = THREE.NoColorSpace;
  纹理.magFilter = THREE.LinearFilter;
  纹理.minFilter = THREE.LinearMipmapLinearFilter;
  纹理.generateMipmaps = true;
  return 纹理;
}

class 云层系统 {
  constructor(场景, 预设 = null) {
    this.场景 = 场景;
    this.经过秒 = 0;
    this.当前预设 = 预设;
    this.层表 = [];
    this.阴影层 = null;
    this.u太阳方向 = uniform(new THREE.Vector3(0, 1, 0));
    this.u太阳颜色 = uniform(new THREE.Color(0xfff5e8));
    this.u太阳强度 = uniform(1);
    this.u环境色 = uniform(new THREE.Color(0x9abbe6));
    this.u环境强度 = uniform(1);
    this.u夜间系数 = uniform(0);
    this.u云量 = uniform(0.2);
    this.u风向量 = uniform(new THREE.Vector2(1, 0));
    this.u时间 = uniform(0);
    this.u阴影强度 = uniform(0);

    for (const 规格 of 云层规格表) {
      this.层表.push(this.创建图层(规格));
    }
    this.阴影层 = this.创建云影();
    场景.add(this.阴影层.mesh);
    this.设置画质(预设);
  }

  创建图层(规格) {
    const 偏移 = uniform(new THREE.Vector2(0, 0));
    const 覆盖 = uniform(0);
    const 贴图 = 创建云纹理(规格.贴图);
    const 材质 = new THREE.MeshBasicNodeMaterial({
      transparent: true,
      depthWrite: false,
      fog: false,
      side: THREE.DoubleSide
    });
    材质.colorNode = Fn(() => {
      const 世界 = positionWorld.xz.div(规格.世界尺度米).add(偏移);
      const 采样 = texture(贴图, 世界).toVar();
      const 密度 = 采样.r;
      const 高度 = 采样.g;
      const 边缘 = 采样.b;
      const 细节 = 采样.a;
      const 遮罩 = smoothstep(float(1).sub(覆盖), float(1).sub(覆盖).add(规格.覆盖软化), 密度).toVar();
      const 视线 = normalize(positionWorld.sub(cameraPosition)).toVar();
      const 迎光 = max(dot(视线, this.u太阳方向), 0.0).toVar();
      const 银边 = pow(迎光, float(5.0)).mul(边缘).mul(规格.边缘辉光);
      const 透射 = exp(遮罩.mul(-3.2)).mul(细节).mul(迎光).mul(0.35);
      const 日照 = this.u太阳颜色.mul(this.u太阳强度).mul(float(1).sub(this.u夜间系数.mul(0.82)));
      const 环境 = this.u环境色.mul(this.u环境强度);
      const 受光 = mix(float(0.55), float(1.0), 高度).mul(float(0.75).add(细节.mul(0.25)));
      const 云色 = mix(环境.mul(0.32), 日照.mul(受光), smoothstep(float(-0.2), float(0.35), this.u太阳方向.y))
        .add(日照.mul(银边).mul(0.85))
        .add(日照.mul(透射));
      const 距离 = length(positionWorld.xz.sub(cameraPosition.xz));
      const 远淡 = float(1).sub(smoothstep(云层平面尺寸 * 0.36, 云层平面尺寸 * 0.5, 距离));
      return vec4(云色, 遮罩.mul(规格.不透明度).mul(远淡));
    })();
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(云层平面尺寸, 云层平面尺寸), 材质);
    mesh.rotation.x = -Math.PI / 2;
    mesh.position.y = 规格.高度米;
    mesh.frustumCulled = false;
    mesh.renderOrder = 10 - 云层规格表.indexOf(规格);
    mesh.name = `云层:${规格.名称}`;
    this.场景.add(mesh);
    return { 规格, 偏移, 覆盖, 贴图, 材质, mesh };
  }

  创建云影() {
    const 贴图 = 创建云纹理(云影贴图);
    const 偏移 = uniform(new THREE.Vector2(0, 0));
    const 材质 = new THREE.MeshBasicNodeMaterial({
      transparent: true,
      depthWrite: false,
      fog: false,
      side: THREE.DoubleSide
    });
    材质.colorNode = Fn(() => {
      const 世界 = positionWorld.xz.div(云层规格表[1].世界尺度米).add(偏移);
      const 采样 = texture(贴图, 世界);
      const 遮罩 = smoothstep(float(0.35), float(0.68), 采样.r);
      const 距离 = length(positionWorld.xz.sub(cameraPosition.xz));
      const 远淡 = float(1).sub(smoothstep(云影平面尺寸 * 0.32, 云影平面尺寸 * 0.5, 距离));
      return vec4(vec3(0.015, 0.022, 0.038), 遮罩.mul(this.u阴影强度).mul(远淡));
    })();
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(云影平面尺寸, 云影平面尺寸), 材质);
    mesh.rotation.x = -Math.PI / 2;
    mesh.position.y = 云影高度米;
    mesh.frustumCulled = false;
    mesh.renderOrder = 6;
    mesh.name = '云影投影';
    return { 贴图, 偏移, 材质, mesh };
  }

  设置画质(预设) {
    this.当前预设 = 预设;
    const 启用 = 取启用云层(预设, 3);
    for (const 层 of this.层表) {
      层.mesh.visible = 启用.includes(层.规格);
    }
    if (this.阴影层) this.阴影层.mesh.visible = Boolean(预设 && 预设.云影);
  }

  应用天气(参数) {
    this.u云量.value = Math.max(0, Math.min(1, 参数.云量));
    this.u风向量.value.set(
      Math.cos((参数.风向度 * Math.PI) / 180) * 参数.风速,
      Math.sin((参数.风向度 * Math.PI) / 180) * 参数.风速
    );
    this.u阴影强度.value = 取云影强度(参数.云量, 参数.光照压暗);
  }

  应用时段(时段参数, 太阳向量) {
    this.u太阳方向.value.set(太阳向量.x, 太阳向量.y, 太阳向量.z);
    this.u太阳颜色.value.setHex(时段参数.光色);
    this.u太阳强度.value = Math.max(0.05, 时段参数.太阳强度 * 0.11);
    this.u环境色.value.setHex(时段参数.天光色);
    this.u环境强度.value = Math.max(0.08, 时段参数.环境光强度 * 0.5);
    this.u夜间系数.value = Math.max(0, Math.min(1, 时段参数.夜间系数));
  }

  每帧(dt, 相机位置, 天气参数) {
    const 步长 = Math.max(0, Math.min(0.25, dt));
    this.经过秒 += 步长;
    this.u时间.value = this.经过秒;
    const 位置 = 相机位置 || { x: 0, y: 0, z: 0 };
    for (const 层 of this.层表) {
      层.mesh.position.x = 位置.x;
      层.mesh.position.z = 位置.z;
      const 偏移 = 计算图层偏移(层.规格, this.经过秒, 天气参数.风向度, 天气参数.风速);
      层.偏移.value.set(偏移.x, 偏移.z);
      层.覆盖.value = 计算图层覆盖(天气参数.云量, 层.规格);
    }
    if (this.阴影层) {
      this.阴影层.mesh.position.x = 位置.x;
      this.阴影层.mesh.position.z = 位置.z;
      const 方向 = this.u太阳方向.value;
      const 投影 = 计算云影偏移({ x: 方向.x, y: 方向.y, z: 方向.z }, 云层规格表[1].高度米);
      this.阴影层.偏移.value.set(
        投影.x / 云层规格表[1].世界尺度米,
        投影.z / 云层规格表[1].世界尺度米
      );
    }
  }

  释放() {
    for (const 层 of this.层表) {
      this.场景.remove(层.mesh);
      层.mesh.geometry.dispose();
      层.材质.dispose();
      层.贴图.dispose();
    }
    if (this.阴影层) {
      this.场景.remove(this.阴影层.mesh);
      this.阴影层.mesh.geometry.dispose();
      this.阴影层.材质.dispose();
      this.阴影层.贴图.dispose();
    }
  }
}

export { 云层系统 };
