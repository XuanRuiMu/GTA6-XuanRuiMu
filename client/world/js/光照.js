import * as THREE from 'three/webgpu';
import {
  Fn,
  float,
  vec3,
  vec4,
  uniform,
  mix,
  dot,
  inverseSqrt,
  output,
  pmremTexture,
  positionWorld,
  cameraPosition,
  length,
  normalize,
  max,
  exp,
  abs,
  select,
  renderGroup
} from 'three/tsl';
import { SunLight } from 'three/addons/lights/SunLight.js';
import { SunLightNode } from 'three/addons/lights/SunLightNode.js';
import { SunShadowNode } from 'three/addons/lights/SunShadowNode.js';
import { 城市统一量 } from './TSL材质.js';
import { 天空系统 } from './天空系统.js';
import { 云层系统 } from './云层.js';
import { 天气系统 } from './天气.js';
import {
  取预设时段参数,
  取预设时段,
  太阳方向,
  月亮方向,
  雾密度,
  天气参数表,
  天气雾色调,
  天气雾色混合,
  天气太阳压暗系数,
  天气环境压暗系数,
  闪光太阳增益,
  闪光环境增益
} from '../../../shared/domain/天气.js';
import { 取画质预设 } from '../../../shared/domain/画质档.js';
import { 建阴影调度状态, 推进阴影调度, 记录阴影刷新成本, 阴影分摊表 } from '../../../shared/domain/性能预算.js';

const 阴影调度 = 建阴影调度状态();
let 阴影最小间隔帧数 = 1;
let 阴影分摊 = 阴影分摊表.medium;
let 阴影应刷新 = true;
const 原渲染阴影 = SunShadowNode.prototype.renderShadow;
if (SunShadowNode.prototype.__带阴影分摊 !== true) {
  SunShadowNode.prototype.renderShadow = function (帧) {
    if (!阴影应刷新) return;
    const 起 = performance.now();
    原渲染阴影.call(this, 帧);
    记录阴影刷新成本(阴影调度, performance.now() - 起);
  };
  SunShadowNode.prototype.__带阴影分摊 = true;
}

export function 设置阴影刷新间隔(值) {
  阴影最小间隔帧数 = Math.max(1, Math.min(6, Math.floor(Number(值) || 1)));
}

export function 取阴影刷新间隔() {
  return 阴影最小间隔帧数;
}

export function 设置阴影分摊(配置) {
  if (!配置) return;
  阴影分摊 = {
    每帧预算毫秒: Math.max(0, Number(配置.每帧预算毫秒) || 0),
    最长间隔帧数: Math.max(1, Math.floor(Number(配置.最长间隔帧数) || 1)),
    预估成本毫秒: Math.max(0, Number(配置.预估成本毫秒) || 0)
  };
}

export function 取阴影分摊状态() {
  return 阴影调度;
}

export function 重置阴影调度() {
  阴影调度.刷新次数 = 0;
  阴影调度.距刷新帧数 = 0;
  阴影调度.余量毫秒 = 0;
  阴影调度.顺延帧数 = 0;
  阴影应刷新 = true;
}

export function 刷新阴影调度(帧时间毫秒, 目标帧时间毫秒) {
  阴影应刷新 = 推进阴影调度(阴影调度, {
    帧时间毫秒,
    目标帧时间毫秒,
    最小间隔帧数: 阴影最小间隔帧数,
    配置: 阴影分摊
  });
  return 阴影应刷新;
}

const MIE_DIRECTIONAL_G = 0.7;
const SHADOW_MIN_SUN_Y = Math.sin(5 * Math.PI / 180);
const SHADOW_RANGE = 550;

const COLOR_KEYS = ['lightColor', 'hemiSky', 'hemiGround', 'skyTop', 'skyHorizon', 'fogColor'];
const AMOUNT_KEYS = ['hemiIntensity', 'fogDensity', 'interiorGlow', 'windowLight', 'roadWetness', 'envIntensity', 'canyonBounce',
  'mieCoefficient', 'cloudCoverage', 'cloudDensity', 'nightFactor'];

function 照明状态() {
  const s = { lightDir: new THREE.Vector3(), sunDir: new THREE.Vector3(), moon: false, lightIntensity: 0, skyExposure: 1 };
  for (const k of COLOR_KEYS) s[k] = new THREE.Color();
  for (const k of AMOUNT_KEYS) s[k] = 0;
  return s;
}

function 时段照明状态(参数, s) {
  const 太阳 = 太阳方向(参数);
  const 月亮 = 月亮方向(参数);
  s.sunDir.set(太阳.x, 太阳.y, 太阳.z);
  s.moon = 参数.月光强度 > 0;
  if (s.moon) s.lightDir.set(月亮.x, 月亮.y, 月亮.z);
  else s.lightDir.copy(s.sunDir);
  s.lightIntensity = s.moon ? 参数.月光强度 : 参数.太阳强度;
  s.skyExposure = 参数.天空曝光;
  s.lightColor.setHex(参数.光色);
  s.hemiSky.setHex(参数.天光色);
  s.hemiGround.setHex(参数.地面色);
  s.skyTop.setHex(参数.天顶色);
  s.skyHorizon.setHex(参数.地平色);
  s.fogColor.setHex(参数.雾色);
  s.hemiIntensity = 参数.环境光强度;
  s.fogDensity = 雾密度(天气参数表.晴.能见度米);
  s.interiorGlow = 参数.室内光;
  s.windowLight = 参数.窗光;
  s.roadWetness = 参数.路面湿;
  s.envIntensity = 参数.环境强度;
  s.canyonBounce = 参数.峡谷反弹;
  s.mieCoefficient = 参数.米氏系数;
  s.cloudCoverage = 参数.云量;
  s.cloudDensity = 参数.云密度;
  s.nightFactor = 参数.夜间系数;
  return s;
}

function slerpDirection(a, b, t, out) {
  const angle = Math.acos(Math.min(1, Math.max(-1, a.dot(b))));
  const s = Math.sin(angle);
  if (s < 1e-4) return out.copy(t < 0.5 ? a : b);
  return out.copy(a).multiplyScalar(Math.sin((1 - t) * angle) / s).addScaledVector(b, Math.sin(t * angle) / s);
}

function blendStates(a, b, t, out) {
  for (const k of COLOR_KEYS) out[k].copy(a[k]).lerp(b[k], t);
  for (const k of AMOUNT_KEYS) out[k] = a[k] + (b[k] - a[k]) * t;
  out.skyExposure = a.skyExposure * Math.pow(b.skyExposure / a.skyExposure, t);
  slerpDirection(a.sunDir, b.sunDir, t, out.sunDir);
  if (a.moon === b.moon) {
    slerpDirection(a.lightDir, b.lightDir, t, out.lightDir);
    out.lightIntensity = a.lightIntensity + (b.lightIntensity - a.lightIntensity) * t;
    out.moon = b.moon;
  } else {
    const from = t < 0.5 ? a : b;
    out.lightDir.copy(from.lightDir);
    out.lightIntensity = from.lightIntensity * Math.abs(1 - 2 * t);
    out.moon = from.moon;
  }
  return out;
}

function 按夜间缩放(值, 夜间系数, 基准) {
  if (基准 <= 0) return 0;
  return Math.max(0, Math.min(1, 值 * (夜间系数 / 基准)));
}

class 光照系统 {
  constructor(scene, renderer = null) {
    this.scene = scene;
    this.activePresetId = 'golden';
    this.state = 照明状态();
    this.from = 照明状态();
    this.to = 照明状态();
    this.transition = null;
    this.天气参数 = null;
    this.闪光增益 = 0;
    this.环境重烘请求 = false;
    this.画质预设 = 取画质预设('medium');

    SunLight.registerNode(SunLightNode);

    this.scene.fog = new THREE.FogExp2(0xdcc5ae, 0.00024);
    this.scene.background = null;

    this.sky = new 天空系统();
    this.scene.add(this.sky.网格);

    this.云层 = new 云层系统(this.scene, this.画质预设);

    this.pmremGenerator = renderer ? new THREE.PMREMGenerator(renderer) : null;
    this.envScene = new THREE.Scene();
    this.envRenderTarget = null;

    this.sunLight = new SunLight(0xfff5e8, 9);
    this.sunLight.position.copy(this.sky.u太阳方向.value);
    this.sunLight.castShadow = true;
    const tile = 2048;
    this.阴影范围米 = SHADOW_RANGE;
    this.雾密度倍率 = 1;
    this.sunLight.shadow.mapSize.set(tile, tile);
    this.sunLight.shadow.camera.near = 0.5;
    this.sunLight.shadow.camera.far = 220;
    this.sunLight.shadow.camera.left = -110;
    this.sunLight.shadow.camera.right = 110;
    this.sunLight.shadow.camera.top = 110;
    this.sunLight.shadow.camera.bottom = -110;
    this.sunLight.shadow.camera.updateProjectionMatrix();
    this.sunLight.shadow.normalBias = 0.16;
    const origUpdateMatrices = this.sunLight.shadow.updateMatrices;
    this.sunLight.shadow.updateMatrices = function (light, viewCamera) {
      if (viewCamera === undefined) return;
      origUpdateMatrices.call(this, light, viewCamera);
      const 太阳高度 = Math.max(SHADOW_MIN_SUN_Y, Math.abs(light.position.y));
      const extra = Math.ceil(this.阴影范围米 / 太阳高度);
      for (let i = 0; i < this.getViewportCount(); i++) {
        const cam = this.getCamera(i);
        cam.translateZ(extra);
        cam.far += extra;
        cam.updateProjectionMatrix();
        cam.updateMatrixWorld();
        this._updateMatrix(cam, this._matrices[i], this._frustums[i], this._viewports[i]);
      }
    };
    this.scene.add(this.sunLight);

    this.hemiLight = new THREE.HemisphereLight(0x9abbe6, 0xc88a62, 1.05);
    this.hemiLight.position.set(0, 300, 0);
    this.scene.add(this.hemiLight);

    this.雾色混合 = new THREE.Color(天气雾色调);
    this.uHazeSunDir = uniform(new THREE.Vector3(0, 1, 0)).setGroup(renderGroup);
    this.uHazeSunColor = uniform(new THREE.Color(0x000000)).setGroup(renderGroup);
    this.uFogDensity = uniform(雾密度(天气参数表.晴.能见度米)).setGroup(renderGroup);
    this.uFogHeight = uniform(900.0).setGroup(renderGroup);

    this.applyPreset('golden');

    if (this.envRenderTarget) this.scene.fogNode = this.createAerialFogNode();

    this.天气 = new 天气系统({
      场景: this.scene,
      光照: this,
      云层: this.云层,
      预设: this.画质预设
    });
  }

  createAerialFogNode() {
    const toFrag = positionWorld.sub(cameraPosition);
    const dist = length(toFrag);
    const dir = toFrag.div(max(dist, 0.001));
    const horizonDir = normalize(vec3(dir.x, max(dir.y, 0.015), dir.z));
    const skyColor = pmremTexture(this.envRenderTarget.texture, horizonDir, float(0.0)).rgb;
    const H = this.uFogHeight;
    const ya = max(positionWorld.y, 0.0);
    const yb = max(cameraPosition.y, 0.0);
    const dy = yb.sub(ya);
    const ea = exp(ya.div(H).negate());
    const eb = exp(yb.div(H).negate());
    const meanDensity = select(abs(dy).greaterThan(1.0), ea.sub(eb).mul(H).div(dy), ea);
    const tau = this.uFogDensity.mul(dist).mul(meanDensity);
    const factor = float(1.0).sub(exp(tau.mul(tau).negate()));
    const g = MIE_DIRECTIONAL_G;
    const k = float(1 + g * g).sub(dot(dir, this.uHazeSunDir).mul(2 * g));
    const phase = inverseSqrt(k.mul(k).mul(k)).mul((1 - g * g) / (4 * Math.PI));
    const inscatter = this.uHazeSunColor.mul(phase).mul(float(1.0).sub(exp(tau.negate()))).mul(float(1.0).sub(factor));
    return Fn(() => vec4(mix(output.rgb, skyColor, factor).add(inscatter), output.a))();
  }

  bakeEnvironmentMap() {
    if (!this.pmremGenerator) return;
    this.sky.设置太阳显示(0);
    this.envScene.add(this.sky.网格);
    this.envRenderTarget = this.pmremGenerator.fromScene(this.envScene, 0, 0.1, 100, {
      renderTarget: this.envRenderTarget
    });
    this.scene.environment = this.envRenderTarget.texture;
    this.sky.设置太阳显示(1);
    this.scene.add(this.sky.网格);
  }

  applyPreset(presetId, force = false) {
    if (!(presetId in { golden: 1, midday: 1, twilight: 1, midnight: 1 })) presetId = 'golden';
    if (!force && this.activePresetId === presetId && !this.transition && this.envRenderTarget !== null) {
      return;
    }
    this.activePresetId = presetId;
    this.transition = null;
    this.applyState(时段照明状态(取预设时段参数(presetId), this.state));
  }

  transitionTo(presetId, seconds = 2) {
    if (!(presetId in { golden: 1, midday: 1, twilight: 1, midnight: 1 })) presetId = 'golden';
    if (this.activePresetId === presetId) return;
    if (!(seconds > 0) || !this.envRenderTarget) {
      this.applyPreset(presetId);
      return;
    }
    this.activePresetId = presetId;
    blendStates(this.state, this.state, 0, this.from);
    时段照明状态(取预设时段参数(presetId), this.to);
    this.transition = { start: performance.now(), seconds, baked: -Infinity };
  }

  applyState(s, bake = true) {
    this.sunLight.color.copy(s.lightColor);
    this.sunLight.intensity = s.lightIntensity;
    this.sunLight.position.copy(s.lightDir);
    this.sunLight.updateMatrixWorld();
    this.uHazeSunDir.value.copy(s.lightDir);
    this.uHazeSunColor.value.copy(s.lightColor).multiplyScalar(s.lightIntensity * 0.5);

    this.hemiLight.color.copy(s.hemiSky);
    this.hemiLight.groundColor.copy(s.hemiGround);
    this.hemiLight.intensity = s.hemiIntensity;

    this.scene.fog.color.copy(s.fogColor);
    this.scene.fog.density = s.fogDensity * this.雾密度倍率;
    if (this.uFogDensity) this.uFogDensity.value = s.fogDensity * this.雾密度倍率;

    城市统一量.uSunColor.value.copy(s.lightColor).multiplyScalar(Math.min(1, s.lightIntensity));
    城市统一量.uSkyTopColor.value.copy(s.skyTop);
    城市统一量.uSkyHorizonColor.value.copy(s.skyHorizon);
    城市统一量.uSkySunDir.value.copy(s.lightDir);
    城市统一量.uInteriorGlow.value = s.interiorGlow;
    城市统一量.uWindowLight.value = s.windowLight;
    城市统一量.uRoadWetness.value = s.roadWetness;
    城市统一量.uCanyonBounce.value = s.canyonBounce;

    this.scene.environmentIntensity = s.envIntensity;

    const 参数 = 取预设时段参数(this.activePresetId);
    const 基准夜 = Math.max(0.001, 参数.夜间系数);
    this.sky.应用时段(参数, s.lightColor, {
      太阳: s.sunDir,
      月亮: 月亮方向(参数),
      太阳强度: s.moon ? 0 : s.lightIntensity,
      天空曝光: s.skyExposure,
      夜间系数: s.nightFactor,
      星空亮度: 按夜间缩放(参数.星空亮度, s.nightFactor, 基准夜),
      银河亮度: 按夜间缩放(参数.银河亮度, s.nightFactor, 基准夜),
      光污染: 按夜间缩放(参数.光污染, s.nightFactor, 基准夜)
    });
    this.sky.应用天气(this.天气参数 ?? 天气参数表.晴);
    if (this.云层?.应用时段) this.云层.应用时段(参数, { x: s.sunDir.x, y: s.sunDir.y, z: s.sunDir.z });
    if (this.天气参数) this.应用天气参数(this.天气参数, 取预设时段(this.activePresetId), false);

    if (bake) this.bakeEnvironmentMap();
    this.环境重烘请求 = false;
  }

  应用天气参数(参数, 时段名, 包含天空 = true) {
    this.天气参数 = 参数;
    if (!this.state) return;
    const 压暗 = Math.max(0, Math.min(1, 参数.光照压暗));
    this.sunLight.intensity = this.state.lightIntensity * (1 - 压暗 * 天气太阳压暗系数) + this.闪光增益 * 闪光太阳增益;
    this.hemiLight.intensity = this.state.hemiIntensity * (1 - 压暗 * 天气环境压暗系数) + this.闪光增益 * 闪光环境增益;
    城市统一量.uSunColor.value.copy(this.state.lightColor).multiplyScalar(Math.max(0, Math.min(1, this.sunLight.intensity)));
    城市统一量.uRoadWetness.value = Math.max(this.state.roadWetness, 参数.地面积水);
    城市统一量.uWindowLight.value = Math.min(1, this.state.windowLight + 压暗 * 0.35);
    城市统一量.uInteriorGlow.value = this.state.interiorGlow + 压暗 * 0.4;
    const 雾 = 雾密度(参数.能见度米) * this.雾密度倍率;
    this.scene.fog.density = 雾;
    if (this.uFogDensity) this.uFogDensity.value = 雾;
    this.scene.fog.color.copy(this.state.fogColor).lerp(this.雾色混合, 参数.天空浑浊度 * 天气雾色混合);
    if (包含天空) {
      this.sky.应用天气(参数);
      this.sky.设置闪光(this.闪光增益);
    }
  }

  设置闪光增益(值) {
    this.闪光增益 = Math.max(0, Math.min(4, Number(值) || 0));
  }

  请求环境重烘() {
    this.环境重烘请求 = true;
  }

  设置画质(预设或档位) {
    const 预设 = typeof 预设或档位 === 'string' ? 取画质预设(预设或档位) : 预设或档位;
    if (!预设) return;
    this.画质预设 = 预设;
    if (this.云层?.设置画质) this.云层.设置画质(预设);
    if (this.天气?.设置画质) this.天气.设置画质(预设);
  }

  update(focusPos, 帧时间毫秒 = 0, 目标帧时间毫秒 = 0) {
    刷新阴影调度(帧时间毫秒, 目标帧时间毫秒);
    if (this.transition) {
      const now = performance.now();
      const t = Math.min(1, (now - this.transition.start) / (this.transition.seconds * 1000));
      const bake = t >= 1 || now - this.transition.baked >= 1000 / 15;
      this.applyState(blendStates(this.from, this.to, t * t * (3 - 2 * t), this.state), bake);
      if (bake) this.transition.baked = now;
      if (t >= 1) this.transition = null;
    } else if (this.环境重烘请求) {
      this.bakeEnvironmentMap();
      this.环境重烘请求 = false;
    }

    if (focusPos) this.sky.更新位置(focusPos);
    const altitude = focusPos && Number.isFinite(focusPos.y) ? Math.max(0, focusPos.y) : 0;
    const 基准 = this.阴影范围米;
    this.sunLight.shadow.camera.far = Math.max(基准 * 0.4, Math.min(基准 * 1.1, 200 + altitude * 1.5));
  }

  设置阴影档({ 贴图边长, 范围米 } = {}) {
    const 边长 = Math.max(256, Math.min(4096, Math.floor(Number(贴图边长) || 2048)));
    const 范围 = Math.max(60, Math.min(900, Number(范围米) || SHADOW_RANGE));
    this.阴影范围米 = 范围;
    const 阴影 = this.sunLight.shadow;
    if (阴影.mapSize.x !== 边长 || 阴影.mapSize.y !== 边长) {
      阴影.mapSize.set(边长, 边长);
      阴影.needsUpdate = true;
      重置阴影调度();
    }
    阴影.camera.near = 0.5;
    阴影.camera.far = Math.max(范围 * 0.4, 200);
    阴影.camera.updateProjectionMatrix();
    this.设置画质(边长 >= 2048 ? 'high' : 边长 >= 1536 ? 'medium' : 'low');
  }

  设置阴影刷新档(间隔, 分摊) {
    设置阴影刷新间隔(间隔);
    设置阴影分摊(分摊);
  }

  设置雾密度倍率(倍率) {
    const 目标 = Math.max(0.3, Math.min(2.5, Number(倍率) || 1));
    if (Math.abs(目标 - this.雾密度倍率) < 1e-6) return;
    const 比例 = 目标 / this.雾密度倍率;
    this.雾密度倍率 = 目标;
    if (this.scene.fog) this.scene.fog.density *= 比例;
    if (this.uFogDensity) this.uFogDensity.value *= 比例;
  }
}

export { 光照系统 };
