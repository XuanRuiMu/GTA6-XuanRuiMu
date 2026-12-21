import * as THREE from 'three/webgpu';
import { 计算车灯状态, 取光晕强度, 自动开灯 } from '../../../shared/domain/载具零件表.js';
import { 安装载具细节 } from './载具细节.js';

const 前照灯配置 = {
  color: 0xfff8ec,
  intensity: 700,
  busIntensity: 900,
  distance: 36,
  angle: 0.14,
  penumbra: 0.85,
  decay: 2,
  pitch: 0.145,
  toeOut: 0.005,
  noseOffset: 0.08
};

function 创建车辆前照灯() {
  return new THREE.SpotLight(前照灯配置.color, 0, 前照灯配置.distance, 前照灯配置.angle, 前照灯配置.penumbra, 前照灯配置.decay);
}

function 创建车灯光池(group, size) {
  const pool = [];
  for (let i = 0; i < size; i++) {
    const spot = 创建车辆前照灯();
    spot.position.set(0, -1000, 0);
    spot.target.position.set(0, -1001, 0);
    group.add(spot, spot.target);
    pool.push(spot);
  }
  return pool;
}

function 停放前照灯(pool, from) {
  for (let i = from; i < pool.length; i++) {
    pool[i].intensity = 0;
    pool[i].position.set(0, -1000, 0);
  }
}

function 前照灯光束缩放(glow) {
  return Math.max(0.0, Math.min(1.28, (glow - 0.60) * 1.45));
}

function 前照灯距离(distance, ahead) {
  return distance + Math.max(0, 5.0 - ahead) * 3.2;
}

function 布置车辆前照灯(spot, spec, side, matrix = null) {
  const x = side * spec.headlight[0];
  const y = spec.headlight[1];
  const z = spec.zFront + 前照灯配置.noseOffset;
  const aim = 10;
  spot.position.set(x, y, z);
  spot.target.position.set(x + side * aim * 前照灯配置.toeOut, y - aim * Math.tan(前照灯配置.pitch), z + aim);
  if (matrix) {
    spot.position.applyMatrix4(matrix);
    spot.target.position.applyMatrix4(matrix);
  }
}

export {
  前照灯配置,
  创建车辆前照灯,
  布置车辆前照灯,
  创建车灯光池,
  停放前照灯,
  前照灯光束缩放,
  前照灯距离,
  计算车辆灯光,
  取车辆光晕,
  按天气自动开灯
};

function 计算车辆灯光(输入) {
  return 计算车灯状态(输入);
}

function 取车辆光晕(档位) {
  return 取光晕强度(档位);
}

function 按天气自动开灯(时段, 雨量) {
  return 自动开灯(时段, 雨量);
}

if (typeof window !== 'undefined' && typeof window.addEventListener === 'function') {
  安装载具细节();
}
