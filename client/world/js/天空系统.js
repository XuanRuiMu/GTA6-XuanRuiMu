import * as THREE from 'three/webgpu';
import {
  Fn,
  float,
  vec3,
  vec4,
  dot,
  mix,
  max,
  pow,
  exp,
  clamp,
  smoothstep,
  acos,
  cos,
  sin,
  floor,
  fract,
  normalize,
  positionWorld,
  cameraPosition,
  modelViewProjection,
  uniform,
  time
} from 'three/tsl';
import { 太阳方向, 月亮方向 } from '../../../shared/domain/天气.js';

const 天球尺寸 = 200000;
const 圆周 = Math.PI;
const 瑞利散射系数 = [5.804542996261093e-6, 1.3562911419845635e-5, 3.0265902468824876e-5];
const 米氏散射常数 = [1.8399918514433978e14, 2.7798023919660528e14, 4.0790479543861094e14];
const 米氏浑浊基数 = 0.2 * 10e-18 * 0.434;
const 瑞利天顶光深 = 8400;
const 米氏天顶光深 = 1250;
const 天空散射增益 = 10;
const 太阳辐照基准 = 112;
const 太阳角余弦 = 0.99995;
const 月亮角余弦 = 0.99972;
const 天顶角软化 = 0.78;
const 地平压缩指数 = 0.82;
const 光污染衰减 = 8.5;
const 星空密度 = 620;
const 星空阈值 = 0.9972;
const 银河法线 = [0.42, 0.36, -0.83];
const 银河带宽 = 22;
const 夜空基色 = [0.0009, 0.0012, 0.0028];

export const 天空常量 = Object.freeze({
  天球尺寸,
  天空散射增益,
  太阳辐照基准,
  光污染衰减,
  星空密度,
  星空阈值,
  银河带宽,
  天顶角软化,
  地平压缩指数
});

class 天空系统 {
  constructor() {
    this.u太阳方向 = uniform(new THREE.Vector3(0, 1, 0));
    this.u太阳颜色 = uniform(new THREE.Color(0xfff5e8));
    this.u太阳强度 = uniform(1);
    this.u天空辐照 = uniform(1);
    this.u月亮方向 = uniform(new THREE.Vector3(0, -1, 0));
    this.u月亮偏移 = uniform(new THREE.Vector3(0, 0, 0));
    this.u月相 = uniform(0.38);
    this.u瑞利 = uniform(3);
    this.u米氏 = uniform(0.02);
    this.u太阳浑浊度 = uniform(2);
    this.u天空曝光 = uniform(0.1);
    this.u夜间系数 = uniform(0);
    this.u星空亮度 = uniform(0);
    this.u银河亮度 = uniform(0);
    this.u光污染 = uniform(0);
    this.光污染基准 = 0;
    this.u光污染色 = uniform(new THREE.Color(0xffb37a));
    this.u天顶色 = uniform(new THREE.Color(0x225ea8));
    this.u地平色 = uniform(new THREE.Color(0xc8dff5));
    this.u显示太阳 = uniform(1);
    this.u闪光强度 = uniform(0);
    this.u云遮蔽 = uniform(0);
    this.时间 = time;

    const 材质 = new THREE.MeshBasicNodeMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      fog: false,
      transparent: false
    });
    材质.vertexNode = Fn(() => {
      const 位置 = modelViewProjection;
      位置.z.assign(位置.w);
      return 位置;
    })();
    材质.colorNode = this.创建天空着色();

    this.网格 = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), 材质);
    this.网格.scale.setScalar(天球尺寸);
    this.网格.frustumCulled = false;
    this.网格.name = '天空大气';
    this.网格.renderOrder = -1000;
  }

  创建天空着色() {
    return Fn(() => {
      const 视线 = normalize(positionWorld.sub(cameraPosition)).toVar();
      const 天顶角 = acos(clamp(pow(max(视线.y, 0.0), float(天顶角软化)), 0.0, 1.0)).toVar();
      const 光深倒数 = float(1.0).div(
        cos(天顶角).add(float(0.15).mul(pow(float(93.885).sub(天顶角.mul(180.0).div(圆周)), float(-1.253))))
      ).toVar();
      const 瑞利系数 = vec3(瑞利散射系数[0], 瑞利散射系数[1], 瑞利散射系数[2]).mul(this.u瑞利).toVar();
      const 米氏系数 = vec3(米氏散射常数[0], 米氏散射常数[1], 米氏散射常数[2])
        .mul(this.u太阳浑浊度.mul(米氏浑浊基数))
        .mul(this.u米氏)
        .toVar();
      const 光深R = float(瑞利天顶光深).mul(光深倒数).toVar();
      const 光深M = float(米氏天顶光深).mul(光深倒数).toVar();
      const 透过率 = exp(瑞利系数.mul(光深R).add(米氏系数.mul(光深M)).negate()).toVar();

      const 夹角余弦 = dot(视线, this.u太阳方向).toVar();
      const 相位R = float(3.0 / (16.0 * Math.PI)).mul(float(1).add(夹角余弦.mul(夹角余弦)));
      const 相位M = float(1.0 / (4.0 * Math.PI)).mul(float(0.4224)).div(
        pow(float(1.5776).sub(夹角余弦.mul(1.52)), 1.5)
      );
      const 太阳升起 = smoothstep(float(-0.12), float(0.2), this.u太阳方向.y).toVar();
      const 太阳透射 = exp(
        瑞利系数.mul(float(瑞利天顶光深).mul(float(1.0).div(max(this.u太阳方向.y, float(-0.02)).add(0.11))))
          .add(米氏系数.mul(float(米氏天顶光深).mul(float(1.0).div(max(this.u太阳方向.y, float(-0.02)).add(0.11)))))
          .negate()
      ).toVar();
      const 单次散射 = 瑞利系数.mul(相位R).add(米氏系数.mul(相位M)).div(瑞利系数.add(米氏系数))
        .mul(float(1).sub(透过率)).toVar();
      const 太阳光 = this.u太阳颜色.mul(太阳透射).mul(this.u太阳强度);
      const 天空辐射 = 太阳光.mul(单次散射).mul(this.u天空辐照).mul(天空散射增益).mul(太阳升起).toVar();

      const 太阳盘余弦 = smoothstep(float(太阳角余弦), float(0.99997), 夹角余弦);
      const 太阳盘 = this.u太阳颜色.mul(太阳透射).mul(太阳盘余弦).mul(this.u显示太阳).mul(900).mul(太阳升起);
      const 日间 = 天空辐射.add(太阳盘).toVar();

      const 星向 = 视线.mul(星空密度).toVar();
      const 星格 = vec3(floor(星向.x), floor(星向.y), floor(星向.z));
      const 星哈希 = fract(sin(dot(星格, vec3(12.9898, 78.233, 37.719))).mul(43758.5453));
      const 星闪 = sin(星哈希.mul(97.0).add(time.mul(1.3))).mul(0.35).add(0.65);
      const 星点 = smoothstep(float(星空阈值), 1.0, 星哈希).mul(星闪).mul(smoothstep(0.02, 0.16, 视线.y));
      const 星空 = vec3(0.82, 0.88, 1.0).mul(星点).mul(this.u星空亮度).mul(1.6);

      const 带距 = dot(视线, normalize(vec3(银河法线[0], 银河法线[1], 银河法线[2])));
      const 带 = exp(带距.mul(带距).mul(-银河带宽));
      const 银河纹理 = sin(dot(视线, vec3(31.7, 17.3, 23.1)))
        .add(sin(dot(视线, vec3(71.1, 53.7, 89.3))))
        .add(sin(dot(视线, vec3(113.3, 97.9, 61.1))))
        .mul(0.2).add(0.5);
      const 银河 = vec3(0.55, 0.62, 0.86).mul(带).mul(银河纹理).mul(this.u银河亮度).mul(0.28);

      const 月角 = dot(视线, this.u月亮方向);
      const 月盘 = smoothstep(float(月亮角余弦), float(0.99978), 月角);
      const 月明暗 = smoothstep(float(-0.02), float(0.05), dot(视线, normalize(this.u月亮方向.add(this.u月亮偏移))));
      const 月亮 = vec3(0.86, 0.9, 1.0).mul(月盘).mul(月明暗).mul(this.u夜间系数).mul(1.4);

      const 地平高度 = max(视线.y, 0.0);
      const 光污染 = this.u光污染色.mul(exp(地平高度.mul(-光污染衰减))).mul(this.u光污染).mul(0.42);
      const 天顶辉 = mix(this.u天顶色, this.u地平色, pow(clamp(float(1.0).sub(地平高度), 0.0, 1.0), 4.0))
        .mul(this.u夜间系数).mul(0.35);
      const 夜空 = vec3(夜空基色[0], 夜空基色[1], 夜空基色[2]).mul(this.u夜间系数)
        .add(星空).add(银河).add(月亮).add(光污染).add(天顶辉);

      const 闪光 = this.u太阳颜色.mul(pow(max(夹角余弦, 0.0), 3.0)).mul(this.u闪光强度);
      const 云暗 = float(1.0).sub(this.u云遮蔽.mul(0.55));
      const 色 = 日间.mul(this.u天空曝光).mul(云暗)
        .add(夜空.mul(float(1.0).sub(this.u闪光强度.mul(0.2))))
        .add(闪光);
      return vec4(max(色, vec3(0.0)), float(1.0));
    })();
  }

  应用时段(参数, 光色, 选项 = {}) {
    const 太阳 = 选项.太阳 ?? 太阳方向(参数);
    const 月亮 = 选项.月亮 ?? 月亮方向(参数);
    this.u太阳方向.value.set(太阳.x, 太阳.y, 太阳.z);
    this.u月亮方向.value.set(月亮.x, 月亮.y, 月亮.z);
    const 侧向 = new THREE.Vector3(-月亮.z, 0, 月亮.x).normalize();
    const 偏移量 = (参数.月相 * 2 - 1) * 0.028;
    this.u月亮偏移.value.copy(侧向.multiplyScalar(偏移量));
    this.u月相.value = 参数.月相;
    if (光色) this.u太阳颜色.value.copy(光色);
    this.u太阳强度.value = Math.max(0.001, Number(选项.太阳强度 ?? 参数.太阳强度));
    this.u天空曝光.value = Math.max(0.0001, Number(选项.天空曝光 ?? 参数.天空曝光));
    this.u夜间系数.value = Math.max(0, Math.min(1, Number(选项.夜间系数 ?? 参数.夜间系数)));
    this.u星空亮度.value = Math.max(0, Math.min(1, Number(选项.星空亮度 ?? 参数.星空亮度)));
    this.u银河亮度.value = Math.max(0, Math.min(1, Number(选项.银河亮度 ?? 参数.银河亮度)));
    this.光污染基准 = Math.max(0, Math.min(1, 参数.光污染));
    this.u光污染.value = this.光污染基准;
    this.u天顶色.value.setHex(参数.天顶色);
    this.u地平色.value.setHex(参数.地平色);
    this.u米氏.value = Math.max(0.001, 参数.米氏系数);
    this.u瑞利.value = 3;
    this.u太阳浑浊度.value = 2;
  }

  应用天气(参数) {
    this.u云遮蔽.value = Math.max(0, Math.min(1, 参数.云量));
    this.u天空辐照.value = Math.max(0.05, 1 - 参数.光照压暗 * 0.85);
    this.u太阳浑浊度.value = 1.6 + 参数.天空浑浊度 * 5.2;
    this.u光污染.value = Math.min(1, this.光污染基准 * (0.75 + 参数.湿度 * 0.4) + 参数.雨量 * 0.08);
  }

  设置闪光(值) {
    this.u闪光强度.value = Math.max(0, Math.min(2.4, Number(值) || 0));
  }

  设置太阳显示(值) {
    this.u显示太阳.value = 值 ? 1 : 0;
  }

  更新位置(相机位置) {
    if (!相机位置) return;
    this.网格.position.set(相机位置.x, 0, 相机位置.z);
  }

  释放() {
    this.网格.geometry.dispose();
    this.网格.material.dispose();
  }
}

export { 天空系统 };
