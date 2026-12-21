import * as THREE from 'three/webgpu';
import {
  Fn,
  uniform,
  float,
  int,
  vec2,
  vec3,
  vec4,
  dot,
  mix,
  min,
  max,
  pow,
  smoothstep,
  length,
  screenUV,
  screenSize,
  fract,
  sin,
  uv,
  Loop
} from 'three/tsl';
import { bloom } from 'three/addons/tsl/display/BloomNode.js';
import { 取预设时段参数 } from '../../../shared/domain/天气.js';
import { 裁剪后处理, 后处理降载顺序, 后处理预算表, 后处理通道毫秒, 运动模糊参数表, 运动模糊采样数 } from '../../../shared/domain/性能预算.js';
import { 登记后处理 } from './天气.js';
import { 性能实验 } from './性能实验.js';

function 取外观(预设) {
  const 外观 = 取预设时段参数(预设).后处理;
  return { exposure: 外观.曝光, contrast: 外观.对比度, saturation: 外观.饱和度, balance: [...外观.色偏], bloom: 外观.泛光, threshold: 外观.阈值 };
}

const 运动模糊采样表 = Object.freeze({ low: 2, medium: 4, high: 运动模糊采样数 });

function 径向运动模糊节点(图像, 径向, 旋转, 采样数) {
  const 中心 = vec2(0.5, 0.5);
  const 采样uv = uv();
  return Fn(() => {
    const 累加 = 图像.sample(采样uv).toVar();
    const 跨度 = max(float(采样数).sub(1), float(1));
    Loop({ start: int(0), end: 采样数.sub(1), type: 'int', condition: '<=' }, ({ i }) => {
      const 比例 = float(i).div(跨度).sub(0.5);
      const 偏移 = 采样uv.sub(中心).mul(径向).add(旋转).mul(比例);
      累加.addAssign(图像.sample(采样uv.add(偏移)));
    });
    return 累加.div(float(采样数).add(1));
  })();
}

function 创建后处理(renderer, sceneColor, reflections, occlusion, 相机 = null) {
  renderer.toneMapping = THREE.AgXToneMapping;
  renderer.toneMappingExposure = 1.0;

  const exposure = uniform(1.0);
  const contrast = uniform(1.0);
  const saturation = uniform(1.0);
  const balance = uniform(new THREE.Vector3(1, 1, 1));
  const 天气曝光 = uniform(1.0);
  const 天气饱和 = uniform(1.0);
  const 运动模糊强度 = uniform(0);
  const 运动模糊径向 = uniform(0);
  const 运动模糊旋转 = uniform(new THREE.Vector2(0, 0));
  const 运动模糊采样 = uniform(运动模糊采样表.medium, 'int');
  const 反射权重 = uniform(1.0);
  const 遮蔽权重 = uniform(1.0);

  const 场景颜色 = 径向运动模糊节点(sceneColor, 运动模糊径向, 运动模糊旋转, 运动模糊采样);
  const 遮蔽项 = mix(float(1.0), occlusion, 遮蔽权重);
  const exposed = max(场景颜色.rgb.mul(遮蔽项).add(reflections.rgb.mul(反射权重)), vec3(0)).mul(exposure).mul(balance).mul(天气曝光);

  const 颗粒强度 = uniform(0.0);
  const 颗粒时间 = uniform(0.0);
  const peak = max(max(exposed.r, exposed.g), exposed.b);
  const bloomInput = vec4(exposed.mul(float(8.0).div(max(peak, 8.0))), 1.0);
  const bloomPass = bloom(bloomInput, 0.24, 0.40, 1.20);
  bloomPass.smoothWidth.value = 0.30;
  bloomPass.setResolutionScale(0.35);

  const outputNode = Fn(() => {
    const color = exposed.add(bloomPass.rgb).toVar();
    const luma = dot(color, vec3(0.2126, 0.7152, 0.0722)).toVar();

    const shadows = mix(vec3(0.988, 1.000, 1.012), vec3(1), smoothstep(0.02, 0.78, luma));
    const highlights = mix(vec3(1), vec3(1.035, 1.005, 0.965), smoothstep(0.60, 3.0, luma));
    color.mulAssign(shadows.mul(highlights));

    color.mulAssign(pow(max(luma, 0.0001).div(0.18), contrast.sub(1.0)));
    const gray = dot(color, vec3(0.2126, 0.7152, 0.0722));
    const chroma = max(max(color.r, color.g), color.b).sub(min(min(color.r, color.g), color.b));
    const vibrance = float(0.10).mul(float(1).sub(chroma.div(max(max(max(color.r, color.g), color.b), 0.0001))));
    color.assign(max(mix(vec3(gray), color, saturation.add(vibrance).mul(天气饱和)), vec3(0)));

    const aspect = screenSize.x.div(screenSize.y);
    const radius = length(screenUV.sub(0.5).mul(vec2(aspect, 1))).div(length(vec2(aspect, 1).mul(0.5)));
    const vignette = float(1).sub(smoothstep(0.35, 1.0, radius).mul(0.12));
    const 颗粒采样 = fract(sin(dot(screenUV.mul(1024.0).add(颗粒时间), vec2(12.9898, 78.233))).mul(43758.5453)).sub(0.5);
    color.addAssign(float(颗粒采样).mul(颗粒强度).mul(0.5));
    return vec4(color.mul(vignette), 1.0);
  })();

  const shown = { ...取外观('golden') };
  let from = null, to = null, start = 0, duration = 0;
  let 去色 = 0;

  function show(look) {
    exposure.value = look.exposure;
    contrast.value = look.contrast;
    saturation.value = look.saturation * (1 - 去色);
    balance.value.set(...look.balance);
    bloomPass.strength.value = look.bloom;
    bloomPass.threshold.value = look.threshold;
  }

  function applyPreset(id) {
    Object.assign(shown, 取外观(id));
    shown.balance = [...shown.balance];
    to = null;
    show(shown);
  }

  function transitionTo(id, seconds = 2) {
    from = { ...shown, balance: [...shown.balance] };
    to = 取外观(id);
    start = performance.now();
    duration = seconds * 1000;
  }

  function update(帧秒 = 0) {
    颗粒时间.value = performance.now() * 0.001;
    更新运动模糊(帧秒);
    if (!to) return;
    const t = Math.min(1, (performance.now() - start) / duration);
    const e = t * t * (3 - 2 * t);
    for (const key of ['exposure', 'contrast', 'saturation', 'bloom', 'threshold']) shown[key] = from[key] + (to[key] - from[key]) * e;
    for (let i = 0; i < 3; i++) shown.balance[i] = from.balance[i] + (to.balance[i] - from.balance[i]) * e;
    show(shown);
    if (t >= 1) to = null;
  }

  applyPreset('golden');
  let 颗粒基准 = 0;
  let 当前裁剪 = 裁剪后处理('medium', 0);
  function 设置泛光跳过(跳过) {
    if (!性能实验('泛光跳过')) return;
    const 目标 = 跳过 === true ? THREE.NodeUpdateType.NONE : THREE.NodeUpdateType.FRAME;
    if (bloomPass.updateBeforeType !== 目标) bloomPass.updateBeforeType = 目标;
  }
  function 应用后处理预算(档位, 级别 = 0) {
    当前裁剪 = 裁剪后处理(档位, 级别);
    bloomPass.strength.value = 当前裁剪.标志.泛光 ? shown.bloom : 0;
    颗粒强度.value = 当前裁剪.标志.颗粒 ? 颗粒基准 : 0;
    设置泛光跳过(!当前裁剪.标志.泛光 || bloomPass.strength.value <= 0);
    return 当前裁剪;
  }
  function 设置输入权重({ 反射 = 1, 遮蔽 = 1 } = {}) {
    反射权重.value = 反射 > 0 ? 1 : 0;
    遮蔽权重.value = 遮蔽 > 0 ? 1 : 0;
  }
  function 取输入权重() {
    return { 反射: 反射权重.value, 遮蔽: 遮蔽权重.value };
  }
  function 取后处理预算() {
    return 当前裁剪;
  }
  function setBloomEnabled(enabled) {
    bloomPass.strength.value = enabled ? shown.bloom : 0;
  }
  function setBloomStrength(value) {
    if (Number.isFinite(value) && value >= 0) {
      shown.bloom = Math.min(1, value);
      bloomPass.strength.value = shown.bloom;
    }
  }
  function 设置后处理档(档) {
    if (!档 || typeof 档 !== 'object') return;
    setBloomStrength(Number(档.泛光) || 0);
    if (!当前裁剪.标志.泛光) bloomPass.strength.value = 0;
    设置泛光跳过(!当前裁剪.标志.泛光 || bloomPass.strength.value <= 0);
    颗粒基准 = Math.max(0, Math.min(0.2, Number(档.颗粒) || 0));
    颗粒强度.value = 当前裁剪.标志.颗粒 ? 颗粒基准 : 0;
    泛光分辨率(档.泛光分辨率);
  }
  function 泛光分辨率(值) {
    const 目标 = Math.max(0.1, Math.min(1, Number(值) || 0.35));
    if (typeof bloomPass.setResolutionScale === 'function') bloomPass.setResolutionScale(目标);
  }
  function 取颗粒强度() { return 颗粒强度.value; }
  function 设置天气调整({ 曝光倍率 = 1, 饱和度倍率 = 1 } = {}) {
    天气曝光.value = Math.max(0.15, Math.min(1.6, Number(曝光倍率) || 1));
    天气饱和.value = Math.max(0.35, Math.min(1.4, Number(饱和度倍率) || 1));
  }
  function 设置去色(value) {
    const 值 = Number.isFinite(value) ? Math.max(0, Math.min(0.8, value)) : 0;
    if (Math.abs(值 - 去色) < 0.001) return;
    去色 = 值;
    show(shown);
  }
  const 相机缓存 = {
    位置: new THREE.Vector3(),
    前向: new THREE.Vector3(),
    上次位置: new THREE.Vector3(),
    上次前向: new THREE.Vector3(),
    右: new THREE.Vector3(),
    上: new THREE.Vector3(),
    首次: true
  };
  let 运动模糊档 = 运动模糊参数表.medium;
  let 运动模糊档采样数 = 运动模糊采样表.medium;
  let 运动模糊开启 = false;

  function 更新运动模糊(帧秒) {
    if (!相机) {
      运动模糊强度.value = 0;
      运动模糊采样.value = 0;
      运动模糊径向.value = 0;
      运动模糊旋转.value.set(0, 0);
      return;
    }
    相机.updateMatrixWorld();
    相机.getWorldPosition(相机缓存.位置);
    相机.getWorldDirection(相机缓存.前向);
    if (相机缓存.首次 || !运动模糊开启) {
      相机缓存.上次位置.copy(相机缓存.位置);
      相机缓存.上次前向.copy(相机缓存.前向);
      相机缓存.首次 = false;
      运动模糊强度.value = 0;
      运动模糊采样.value = 0;
      运动模糊径向.value = 0;
      运动模糊旋转.value.set(0, 0);
      return;
    }
    const 元素 = 相机.matrixWorld.elements;
    相机缓存.右.set(元素[0], 元素[1], 元素[2]);
    相机缓存.上.set(元素[4], 元素[5], 元素[6]);
    const 偏航差 = 相机缓存.前向.dot(相机缓存.右) - 相机缓存.上次前向.dot(相机缓存.右);
    const 俯仰差 = 相机缓存.前向.dot(相机缓存.上) - 相机缓存.上次前向.dot(相机缓存.上);
    const 位移 = 相机缓存.位置.distanceTo(相机缓存.上次位置);
    相机缓存.上次位置.copy(相机缓存.位置);
    相机缓存.上次前向.copy(相机缓存.前向);
    const 秒 = Number(帧秒);
    const 有效秒 = Number.isFinite(秒) && 秒 > 0 ? 秒 : 运动模糊档.曝光秒;
    const 曝光 = 运动模糊档.曝光秒;
    const 速度 = 位移 / 有效秒;
    const 偏航速度 = 偏航差 / 有效秒;
    const 俯仰速度 = 俯仰差 / 有效秒;
    const 视角 = Number(相机.fov) || 60;
    const 半焦 = Math.max(0.05, Math.tan((视角 * Math.PI) / 360));
    const 宽高比 = Number(相机.aspect) || 1;
    const 焦点 = 运动模糊档.焦点系数;
    const 横移 = (-偏航速度 * 曝光 / (2 * 半焦 * 宽高比)) * 焦点;
    const 纵移 = (俯仰速度 * 曝光 / (2 * 半焦)) * 焦点;
    const 旋转上限 = 运动模糊档.旋转强度上限;
    运动模糊旋转.value.set(
      Math.max(-旋转上限, Math.min(旋转上限, 横移)),
      Math.max(-旋转上限, Math.min(旋转上限, 纵移))
    );
    const 超阈 = Math.max(0, 速度 - 运动模糊档.径向速度阈值);
    const 径向值 = Math.min(运动模糊档.径向强度上限, 超阈 * 运动模糊档.径向强度每米秒 * 曝光);
    运动模糊径向.value = 径向值;
    const 旋转值 = Math.max(Math.abs(运动模糊旋转.value.x), Math.abs(运动模糊旋转.value.y));
    运动模糊强度.value = 径向值 > 0 || 旋转值 > 1e-6 ? 1 : 0;
    运动模糊采样.value = 运动模糊强度.value > 0 ? 运动模糊档采样数 : 0;
  }

  function 设置运动模糊(开) {
    运动模糊开启 = 开 === true;
    if (!运动模糊开启) {
      运动模糊强度.value = 0;
      运动模糊采样.value = 0;
      运动模糊径向.value = 0;
      运动模糊旋转.value.set(0, 0);
    }
    相机缓存.首次 = true;
  }

  function 设置运动模糊档(档位) {
    运动模糊档 = 运动模糊参数表[档位] ?? 运动模糊参数表.medium;
    运动模糊档采样数 = 运动模糊采样表[档位] ?? 运动模糊采样表.medium;
    if (运动模糊强度.value > 0) 运动模糊采样.value = 运动模糊档采样数;
  }

  function 取运动模糊状态() {
    return {
      开启: 运动模糊开启,
      强度: 运动模糊强度.value,
      径向: 运动模糊径向.value,
      旋转: { x: 运动模糊旋转.value.x, y: 运动模糊旋转.value.y },
      采样数: 运动模糊采样.value,
      档位采样数: 运动模糊档采样数,
      档位参数: 运动模糊档
    };
  }

  return 登记后处理({ outputNode, applyPreset, transitionTo, update, setBloomEnabled, setBloomStrength, 设置后处理档, 应用后处理预算, 设置输入权重, 取输入权重, 取后处理预算, 取颗粒强度, 设置去色, 设置天气调整, 设置运动模糊, 设置运动模糊档, 取运动模糊状态 });
}

export { 创建后处理, 径向运动模糊节点, 后处理降载顺序, 后处理预算表, 后处理通道毫秒 };
