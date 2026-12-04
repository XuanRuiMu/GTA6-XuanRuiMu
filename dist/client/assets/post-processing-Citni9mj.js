import * as THREE from 'three/webgpu';
import {
  Fn,
  uniform,
  float,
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
  screenSize
} from 'three/tsl';
import { bloom } from 'three/addons/tsl/display/BloomNode.js';


const LOOKS = {
  golden:   { exposure: 0.80, contrast: 1.14, saturation: 1.10, balance: [1.045, 1.00, 0.955], bloom: 0.20, threshold: 1.55 },
  midday:   { exposure: 0.42, contrast: 1.10, saturation: 1.06, balance: [1.015, 1.00, 0.985], bloom: 0.18, threshold: 1.35 },
  twilight: { exposure: 1.06, contrast: 1.10, saturation: 1.08, balance: [1.025, 0.995, 1.015], bloom: 0.28, threshold: 1.05 },
  midnight: { exposure: 0.80, contrast: 1.10, saturation: 1.08, balance: [0.985, 1.00, 1.035], bloom: 0.26, threshold: 1.30 }
};

function createPostProcessing(renderer, sceneColor, reflections, occlusion) {
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.0;

  const exposure = uniform(1.0);
  const contrast = uniform(1.0);
  const saturation = uniform(1.0);
  const balance = uniform(new THREE.Vector3(1, 1, 1));
  const exposed = max(sceneColor.rgb.mul(occlusion).add(reflections.rgb), vec3(0)).mul(exposure).mul(balance);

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
    color.assign(max(mix(vec3(gray), color, saturation.add(vibrance)), vec3(0)));

    const aspect = screenSize.x.div(screenSize.y);
    const radius = length(screenUV.sub(0.5).mul(vec2(aspect, 1))).div(length(vec2(aspect, 1).mul(0.5)));
    const vignette = float(1).sub(smoothstep(0.35, 1.0, radius).mul(0.12));
    return vec4(color.mul(vignette), 1.0);
  })();

  const shown = { ...LOOKS.golden, balance: [...LOOKS.golden.balance] };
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
    Object.assign(shown, LOOKS[id] || LOOKS.golden);
    shown.balance = [...shown.balance];
    to = null;
    show(shown);
  }

  function transitionTo(id, seconds = 2) {
    from = { ...shown, balance: [...shown.balance] };
    to = LOOKS[id] || LOOKS.golden;
    start = performance.now();
    duration = seconds * 1000;
  }

  function update() {
    if (!to) return;
    const t = Math.min(1, (performance.now() - start) / duration);
    const e = t * t * (3 - 2 * t);
    for (const key of ['exposure', 'contrast', 'saturation', 'bloom', 'threshold']) shown[key] = from[key] + (to[key] - from[key]) * e;
    for (let i = 0; i < 3; i++) shown.balance[i] = from.balance[i] + (to.balance[i] - from.balance[i]) * e;
    show(shown);
    if (t >= 1) to = null;
  }

  applyPreset('golden');
  function setBloomEnabled(enabled) {
    bloomPass.strength.value = enabled ? shown.bloom : 0;
  }
  function setBloomStrength(value) {
    if (Number.isFinite(value) && value >= 0) {
      shown.bloom = Math.min(1, value);
      bloomPass.strength.value = shown.bloom;
    }
  }
  function 设置去色(value) {
    const 值 = Number.isFinite(value) ? Math.max(0, Math.min(0.8, value)) : 0;
    if (Math.abs(值 - 去色) < 0.001) return;
    去色 = 值;
    show(shown);
  }
  return { outputNode, applyPreset, transitionTo, update, setBloomEnabled, setBloomStrength, 设置去色 };
}

export { createPostProcessing };
