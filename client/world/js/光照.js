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
import { SkyMesh } from 'three/addons/objects/SkyMesh.js';
import { SunLight } from 'three/addons/lights/SunLight.js';
import { SunLightNode } from 'three/addons/lights/SunLightNode.js';
import { SunShadowNode } from 'three/addons/lights/SunShadowNode.js';
import { 城市统一量 } from './TSL材质.js';

let 阴影刷新间隔 = 1;
let 阴影帧序 = 0;
const 原渲染阴影 = SunShadowNode.prototype.renderShadow;
if (SunShadowNode.prototype.__带阴影刷新间隔 !== true) {
  SunShadowNode.prototype.renderShadow = function (帧) {
    if (阴影刷新间隔 > 1 && 阴影帧序++ % 阴影刷新间隔 !== 0) return;
    原渲染阴影.call(this, 帧);
  };
  SunShadowNode.prototype.__带阴影刷新间隔 = true;
}

export function 设置阴影刷新间隔(值) {
  阴影刷新间隔 = Math.max(1, Math.min(4, Math.floor(Number(值) || 1)));
}

export function 取阴影刷新间隔() {
  return 阴影刷新间隔;
}


const GRID_BEARING = 29.02;
function skyDirection(elevation, bearing) {
  const el = elevation * Math.PI / 180;
  const az = (bearing - GRID_BEARING) * Math.PI / 180;
  return new THREE.Vector3(Math.cos(el) * Math.sin(az), Math.sin(el), -Math.cos(el) * Math.cos(az));
}

const RAYLEIGH = 3;
const MIE_DIRECTIONAL_G = 0.7;

const SKY_SUN_MIN_Y = Math.sin(-1.5 * Math.PI / 180);

const SHADOW_MIN_SUN_Y = Math.sin(5 * Math.PI / 180);
const SHADOW_RANGE = 550;

const TIME_PRESETS = {
  golden: {
    id: 'golden',
    sunDir: skyDirection(6, 299), 
    lightColor: 0xffd2a6, 
    lightIntensity: 6.4,
    hemiSky: 0x9abbe6,
    hemiGround: 0xc88a62, 
    hemiIntensity: 1.20,
    skyTop: 0x2c568c,
    skyHorizon: 0xebd1b5,
    fogColor: 0xdcc5ae,
    fogDensity: 0.00017,
    interiorGlow: 0.48,
    windowLight: 0.30,
    roadWetness: 0.28,
    envIntensity: 0.70,
    canyonBounce: 0.52,
    mieCoefficient: 0.03, 
    cloudCoverage: 0.36,
    cloudDensity: 0.38,
    skyExposure: 0.25,
    nightFactor: 0.0,
    glowZenith: 0x46588c, 
    glowHorizon: 0x7c7489
  },
  midday: {
    id: 'midday',
    sunDir: skyDirection(58, 118),
    lightColor: 0xfff5e8,
    lightIntensity: 9.0,
    hemiSky: 0xaad2ff,
    hemiGround: 0xb89678, 
    hemiIntensity: 1.05,
    skyTop: 0x225ea8,
    skyHorizon: 0xc8dff5,
    fogColor: 0xc6dcf2,
    fogDensity: 0.00009,
    interiorGlow: 0.24,
    windowLight: 0.0,
    roadWetness: 0.08,
    envIntensity: 0.72,
    canyonBounce: 0.58,
    mieCoefficient: 0.02, 
    cloudCoverage: 0.32,
    cloudDensity: 0.35,
    skyExposure: 0.07,
    nightFactor: 0.0,
    glowZenith: 0x000000,
    glowHorizon: 0x000000
  },
  twilight: {
    id: 'twilight',
    sunDir: skyDirection(-5, 305), 
    moonDir: skyDirection(8, 125), 
    lightColor: 0x8cb0e8,
    lightIntensity: 0.0, 
    hemiSky: 0x4c6ca8,
    hemiGround: 0x6e5048,
    hemiIntensity: 1.10,
    skyTop: 0x102248,
    skyHorizon: 0xb86b6c,
    fogColor: 0x353c58,
    fogDensity: 0.00032,
    interiorGlow: 1.25,
    windowLight: 0.72,
    roadWetness: 0.55,
    envIntensity: 0.5,
    canyonBounce: 0.32,
    mieCoefficient: 0.02, 
    cloudCoverage: 0.40,
    cloudDensity: 0.42,
    skyExposure: 6.0,
    nightFactor: 0.0,
    glowZenith: 0x22386e, 
    glowHorizon: 0x2e3a5e
  },
  midnight: {
    id: 'midnight',
    sunDir: skyDirection(-20, 335), 
    moonDir: skyDirection(22, 165), 
    lightColor: 0x8cb0e8,
    lightIntensity: 0.5, 
    hemiSky: 0x6e7286, 
    hemiGround: 0x55505c,
    hemiIntensity: 1.45,
    skyTop: 0x10131a,
    skyHorizon: 0x3a3029,
    fogColor: 0x1a1816,
    fogDensity: 0.0002, 
    interiorGlow: 1.62,
    windowLight: 1.0,
    roadWetness: 0.62,
    envIntensity: 0.72,
    canyonBounce: 0.18,
    mieCoefficient: 0.025,
    cloudCoverage: 0.22,
    cloudDensity: 0.25,
    skyExposure: 0.022,
    nightFactor: 1.0, 
    glowZenith: 0x15171d,
    glowHorizon: 0x524840
  }
};

const COLOR_KEYS = ['lightColor', 'hemiSky', 'hemiGround', 'skyTop', 'skyHorizon', 'fogColor', 'glowZenith', 'glowHorizon'];
const AMOUNT_KEYS = ['hemiIntensity', 'fogDensity', 'interiorGlow', 'windowLight', 'roadWetness', 'envIntensity', 'canyonBounce',
  'mieCoefficient', 'cloudCoverage', 'cloudDensity', 'nightFactor'];

function lightingState() {
  const s = { lightDir: new THREE.Vector3(), sunDir: new THREE.Vector3(), moon: false, lightIntensity: 0, skyExposure: 1 };
  for (const k of COLOR_KEYS) s[k] = new THREE.Color();
  for (const k of AMOUNT_KEYS) s[k] = 0;
  return s;
}

function presetState(p, s) {
  s.lightDir.copy(p.moonDir || p.sunDir);
  s.sunDir.copy(p.sunDir);
  s.moon = !!p.moonDir;
  s.lightIntensity = p.lightIntensity;
  s.skyExposure = p.skyExposure;
  for (const k of COLOR_KEYS) s[k].setHex(p[k]);
  for (const k of AMOUNT_KEYS) s[k] = p[k];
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

class 光照系统 {
  constructor(scene, renderer = null) {
    this.scene = scene;
    this.activePresetId = 'golden';
    this.state = lightingState();
    this.from = lightingState();
    this.to = lightingState();
    this.transition = null;

    SunLight.registerNode(SunLightNode);

    this.scene.fog = new THREE.FogExp2(0xdcc5ae, 0.00024);
    this.scene.background = null;

    this.sky = new SkyMesh();
    this.sky.scale.setScalar(200000);
    this.sky.rayleigh.value = RAYLEIGH;
    this.sky.mieCoefficient.value = TIME_PRESETS.golden.mieCoefficient;
    this.sky.mieDirectionalG.value = MIE_DIRECTIONAL_G;
    this.sky.cloudScale.value = 0.00018;
    this.sky.cloudSpeed.value = 0.000015;
    this.sky.cloudCoverage.value = 0.36;
    this.sky.cloudDensity.value = 0.38;
    this.sky.cloudElevation.value = 0.52;

    this.uSkyExposure = uniform(0.148);
    this.uNightFactor = uniform(0.0);
    this.uHazeSunDir = uniform(new THREE.Vector3(0, 1, 0)).setGroup(renderGroup);
    this.uHazeSunColor = uniform(new THREE.Color(0x000000)).setGroup(renderGroup);
    this.uGlowZenith = uniform(new THREE.Color(0x000000));
    this.uGlowHorizon = uniform(new THREE.Color(0x000000));
    const rawSkyNode = this.sky.material.colorNode;
    this.sky.material.colorNode = Fn(() => {
      const raw = rawSkyNode;
      const dayCol = raw.rgb.mul(this.uSkyExposure);
      const down = float(1.0).sub(max(normalize(positionWorld.sub(cameraPosition)).y, 0.0));
      const glow = mix(this.uGlowZenith, this.uGlowHorizon, down.mul(down).mul(down).mul(down));
      const finalSky = dayCol.mul(float(1.0).sub(this.uNightFactor)).add(glow);
      return vec4(finalSky, float(1.0));
    })();

    this.scene.add(this.sky);

    this.pmremGenerator = renderer ? new THREE.PMREMGenerator(renderer) : null;
    this.envScene = new THREE.Scene();
    this.envRenderTarget = null;

    this.sunLight = new SunLight(TIME_PRESETS.golden.lightColor, TIME_PRESETS.golden.lightIntensity);
    this.sunLight.position.copy(TIME_PRESETS.golden.sunDir);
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

    this.applyPreset('golden');

    this.uFogDensity = uniform(TIME_PRESETS.golden.fogDensity).setGroup(renderGroup);
    this.uFogHeight = uniform(900.0).setGroup(renderGroup);
    if (this.envRenderTarget) this.scene.fogNode = this.createAerialFogNode();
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
    this.sky.showSunDisc.value = 0;
    this.envScene.add(this.sky);
    this.envRenderTarget = this.pmremGenerator.fromScene(this.envScene, 0, 0.1, 100, {
      renderTarget: this.envRenderTarget
    });
    this.scene.environment = this.envRenderTarget.texture;
    this.sky.showSunDisc.value = 1;
    this.scene.add(this.sky);
  }

  applyPreset(presetId, force = false) {
    const p = TIME_PRESETS[presetId] || TIME_PRESETS.golden;
    if (!force && this.activePresetId === p.id && !this.transition && this.envRenderTarget !== null) {
      return;
    }
    this.activePresetId = p.id;
    this.transition = null;
    this.applyState(presetState(p, this.state));
  }

  transitionTo(presetId, seconds = 2) {
    const p = TIME_PRESETS[presetId] || TIME_PRESETS.golden;
    if (this.activePresetId === p.id) return;
    if (!(seconds > 0) || !this.envRenderTarget) {
      this.applyPreset(p.id);
      return;
    }
    this.activePresetId = p.id;
    blendStates(this.state, this.state, 0, this.from); 
    presetState(p, this.to);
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

    this.sky.mieCoefficient.value = s.mieCoefficient;
    this.sky.cloudCoverage.value = s.cloudCoverage;
    this.sky.cloudDensity.value = s.cloudDensity;
    const skySun = this.sky.sunPosition.value.copy(s.sunDir);
    if (skySun.y < SKY_SUN_MIN_Y) {
      const k = Math.sqrt(1 - SKY_SUN_MIN_Y * SKY_SUN_MIN_Y) / Math.hypot(skySun.x, skySun.z);
      skySun.set(skySun.x * k, SKY_SUN_MIN_Y, skySun.z * k);
    }
    this.uSkyExposure.value = s.skyExposure;
    this.uNightFactor.value = s.nightFactor;
    this.uGlowZenith.value.copy(s.glowZenith);
    this.uGlowHorizon.value.copy(s.glowHorizon);

    城市统一量.uSunColor.value.copy(s.lightColor).multiplyScalar(Math.min(1, s.lightIntensity));
    城市统一量.uSkyTopColor.value.copy(s.skyTop);
    城市统一量.uSkyHorizonColor.value.copy(s.skyHorizon);
    城市统一量.uSkySunDir.value.copy(s.lightDir);
    城市统一量.uInteriorGlow.value = s.interiorGlow;
    城市统一量.uWindowLight.value = s.windowLight;
    城市统一量.uRoadWetness.value = s.roadWetness;
    城市统一量.uCanyonBounce.value = s.canyonBounce;

    this.scene.environmentIntensity = s.envIntensity;
    if (bake) this.bakeEnvironmentMap();
  }

  update(focusPos) {
    if (this.transition) {
      const now = performance.now();
      const t = Math.min(1, (now - this.transition.start) / (this.transition.seconds * 1000));
      const bake = t >= 1 || now - this.transition.baked >= 1000 / 15;
      this.applyState(blendStates(this.from, this.to, t * t * (3 - 2 * t), this.state), bake);
      if (bake) this.transition.baked = now;
      if (t >= 1) this.transition = null;
    }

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
    }
    阴影.camera.near = 0.5;
    阴影.camera.far = Math.max(范围 * 0.4, 200);
    阴影.camera.updateProjectionMatrix();
  }

  设置阴影刷新档(间隔) {
    设置阴影刷新间隔(间隔);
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
