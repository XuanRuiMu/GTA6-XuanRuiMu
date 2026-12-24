import * as THREE from 'three/webgpu';
import {
  Fn,
  If,
  float,
  int,
  vec2,
  vec3,
  vec4,
  color,
  attribute,
  instanceIndex,
  attributeArray,
  varying,
  vertexStage,
  cross,
  normalize,
  atan,
  abs,
  sign,
  dot,
  length,
  floor,
  fract,
  fwidth,
  max,
  clamp,
  mix,
  step,
  smoothstep,
  select,
  normalView,
  cameraViewMatrix,
  positionViewDirection
} from 'three/tsl';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { 布娃娃关节点 } from './布娃娃.js';
import { 伪随机 } from './随机.js';
import { 行人LOD距离阈值米 } from '../../../shared/domain/行人外观表.js';
import { 程序化动作定义 } from './程序化动作.js';
import { 街面叙事参数 } from '../../../shared/domain/街面叙事参数.js';
import { 取街块 } from './城市配置.js';


const BONE = {
  PELVIS: 0,
  CHEST: 1,
  HEAD: 2,
  UPPER_ARM_L: 3,
  FOREARM_L: 4,
  UPPER_ARM_R: 5,
  FOREARM_R: 6,
  THIGH_L: 7,
  SHIN_L: 8,
  FOOT_L: 9,
  TOE_L: 10,
  THIGH_R: 11,
  SHIN_R: 12,
  FOOT_R: 13,
  TOE_R: 14
};
const BONE_COUNT = 15;
const APPEARANCE = BONE_COUNT * 2;
const STRIDE = APPEARANCE + 5;
const 断肢槽 = STRIDE - 2;

export const 行人材质契约 = Object.freeze({
  顶点属性: Object.freeze(['position', 'normal', 'skin', 'extra', 'femaleDelta', 'hairDelta']),
  外观变元: Object.freeze(['vPersonLook0', 'vPersonLook1', 'vPersonLook2']),
  局部变元: Object.freeze(['vPersonLocal', 'vPersonExtra']),
  实例步长: STRIDE,
  外观槽位: APPEARANCE,
  信息槽位: STRIDE - 1,
  断肢槽位: 断肢槽
});

const THIGH = 0.42;
const SHIN = 0.42;
const ANKLE_H = 0.08;
const HIP_X = 0.09;
const UPPER_ARM = 0.3;
const FOREARM = 0.255;
const ARM_BIND_ABDUCTION = 0.14;
const PELVIS_Y = 0.96;
const HIP_Y = ANKLE_H + SHIN + THIGH;
const SIDES = [1, -1]; 
const LIMB = {
  upperArm: [BONE.UPPER_ARM_L, BONE.UPPER_ARM_R],
  forearm: [BONE.FOREARM_L, BONE.FOREARM_R],
  thigh: [BONE.THIGH_L, BONE.THIGH_R],
  shin: [BONE.SHIN_L, BONE.SHIN_R],
  foot: [BONE.FOOT_L, BONE.FOOT_R],
  toe: [BONE.TOE_L, BONE.TOE_R]
};

function shoulderJoint(female) {
  return female ? [0.165, 1.415, -0.015] : [0.185, 1.43, -0.015];
}

function bindJoints(female) {
  const sh = shoulderJoint(female);
  const ax = Math.sin(ARM_BIND_ABDUCTION) * UPPER_ARM;
  const ay = -Math.cos(ARM_BIND_ABDUCTION) * UPPER_ARM;
  const j = [];
  j[BONE.PELVIS] = new THREE.Vector3(0, PELVIS_Y, 0);
  j[BONE.CHEST] = new THREE.Vector3(0, 1.12, -0.01);
  j[BONE.HEAD] = new THREE.Vector3(0, 1.52, -0.012);
  SIDES.forEach((side, k) => {
    j[LIMB.upperArm[k]] = new THREE.Vector3(side * sh[0], sh[1], sh[2]);
    j[LIMB.forearm[k]] = new THREE.Vector3(side * (sh[0] + ax), sh[1] + ay, sh[2]);
    j[LIMB.thigh[k]] = new THREE.Vector3(side * HIP_X, HIP_Y, 0);
    j[LIMB.shin[k]] = new THREE.Vector3(side * HIP_X, ANKLE_H + SHIN, 0);
    j[LIMB.foot[k]] = new THREE.Vector3(side * HIP_X, ANKLE_H, 0);
    j[LIMB.toe[k]] = new THREE.Vector3(side * HIP_X, 0.02, 0.135);
  });
  return j;
}
const BIND = [bindJoints(false), bindJoints(true)];

const RAGDOLL_INDEX = 布娃娃关节点;
function ragdollBindPoints(female) {
  const j = BIND[female];
  const at = (b, v = j[b]) => [b, v.x, v.y, v.z];
  const out = [];
  out[RAGDOLL_INDEX.HIP_L] = at(BONE.THIGH_L);
  out[RAGDOLL_INDEX.HIP_R] = at(BONE.THIGH_R);
  out[RAGDOLL_INDEX.SPINE] = at(BONE.CHEST);
  out[RAGDOLL_INDEX.NECK] = at(BONE.HEAD);
  out[RAGDOLL_INDEX.HEAD] = [BONE.HEAD, 0, 1.63, 0];
  SIDES.forEach((side, k) => {
    const elbow = j[LIMB.forearm[k]];
    const sfx = k ? '_R' : '_L';
    out[RAGDOLL_INDEX['SHOULDER' + sfx]] = at(LIMB.upperArm[k]);
    out[RAGDOLL_INDEX['ELBOW' + sfx]] = at(LIMB.forearm[k]);
    out[RAGDOLL_INDEX['WRIST' + sfx]] = [LIMB.forearm[k], elbow.x + side * Math.sin(ARM_BIND_ABDUCTION) * FOREARM,
      elbow.y - Math.cos(ARM_BIND_ABDUCTION) * FOREARM, elbow.z];
    out[RAGDOLL_INDEX['KNEE' + sfx]] = at(LIMB.shin[k]);
    out[RAGDOLL_INDEX['ANKLE' + sfx]] = at(LIMB.foot[k]);
    out[RAGDOLL_INDEX['TOE' + sfx]] = at(LIMB.toe[k]);
  });
  return out;
}
const RAGDOLL_BIND = [ragdollBindPoints(0), ragdollBindPoints(1)];

const PART = { BODY: 0, LEG: 1, SHOE: 2, ARM: 3, HAND: 4, HEAD: 5, HAIR: 6, LONG_HAIR: 7 };
const 断肢码 = Object.freeze({ 无: 0, 左臂: 1, 右臂: 2, 头: 3, 左腿: 4, 右腿: 5 });

function ringY(y, rx, rzF, rzB, cz, n, ex = 2, bump = null, cx = 0) {
  const e = 2 / ex;
  const out = [];
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2;
    const c = Math.cos(a);
    const s = Math.sin(a);
    let x = Math.sign(c) * Math.abs(c) ** e * rx;
    let z = Math.sign(s) * Math.abs(s) ** e * (s >= 0 ? rzF : rzB);
    const b = bump ? bump(a) : 0;
    if (b) {
      const r = Math.hypot(x, z) || 1;
      x += (x / r) * b;
      z += (z / r) * b;
    }
    out.push(new THREE.Vector3(cx + x, y, cz + z));
  }
  return out;
}

const _down = new THREE.Vector3(0, -1, 0);
const _yAxis = new THREE.Vector3(0, 1, 0);
function limbRing(center, dir, rx, rz, n, ex = 2, twist = 0) {
  const q = new THREE.Quaternion().setFromUnitVectors(_down, dir);
  return ringY(0, rx, rz, rz, 0, n, ex).map((p) => p.applyAxisAngle(_yAxis, twist).applyQuaternion(q).add(center));
}

function lobe(a, a0, width) {
  let d = a - a0;
  d -= Math.round(d / (Math.PI * 2)) * Math.PI * 2;
  return Math.exp(-(d * d) / (width * width));
}

function loftRings(sections, capStart, capEnd) {
  const rows = sections.length;
  const columns = sections[0].length;
  const per = columns + 1;
  const positions = [];
  const uvs = [];
  const indices = [];
  const rowOf = [];
  const rowU = [0];
  for (let i = 1; i < rows; i++) {
    let d = 0;
    for (let j = 0; j < columns; j++) d += sections[i][j].distanceTo(sections[i - 1][j]);
    rowU.push(rowU[i - 1] + d / columns);
  }
  const totalU = rowU[rows - 1] || 1;
  for (let i = 0; i < rows; i++) {
    for (let j = 0; j < per; j++) {
      const p = sections[i][j % columns];
      positions.push(p.x, p.y, p.z);
      uvs.push(rowU[i] / totalU, j / columns);
      rowOf.push(i);
    }
  }
  for (let i = 0; i < rows - 1; i++) {
    for (let j = 0; j < columns; j++) {
      const a = i * per + j;
      const b = a + 1;
      const c = a + per + 1;
      const d = a + per;
      indices.push(a, b, d, b, c, d);
    }
  }
  const cap = (row, flip) => {
    const start = positions.length / 3;
    const centre = new THREE.Vector3();
    for (let j = 0; j < columns; j++) {
      const p = sections[row][j];
      centre.add(p);
      positions.push(p.x, p.y, p.z);
      uvs.push(row === 0 ? 0 : 1, j / columns);
      rowOf.push(row);
    }
    centre.divideScalar(columns);
    positions.push(centre.x, centre.y, centre.z);
    uvs.push(row === 0 ? 0 : 1, 0.5);
    rowOf.push(row);
    const c = start + columns;
    for (let j = 0; j < columns; j++) {
      const a = start + j;
      const b = start + ((j + 1) % columns);
      if (flip) indices.push(c, b, a);
      else indices.push(c, a, b);
    }
  };
  if (capStart) cap(0, true);
  if (capEnd) cap(rows - 1, false);
  return { positions, uvs, indices, rowOf, rows, per };
}

class BodyBuilder {
  constructor() {
    this.geometries = [];
  }

  loft(rows, 部件, { capStart = false, capEnd = false, flattenBelow = -1 } = {}) {
    const lo = loftRings(rows.map((r) => r.pts), capStart, capEnd);
    const variant = (key) => (rows.some((r) => r[key]) ? loftRings(rows.map((r) => r[key] || r.pts), capStart, capEnd).positions : null);
    const fem = variant('ptsF');
    const vol = variant('ptsH');
    const long = variant('ptsL');

    const geo = new THREE.BufferGeometry();
    geo.setIndex(lo.indices);
    geo.setAttribute('position', new THREE.Float32BufferAttribute(long || lo.positions, 3));
    geo.computeVertexNormals();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(lo.positions, 3));
    const normals = geo.attributes.normal;
    for (let i = 0; i < lo.rows; i++) {
      const a = i * lo.per;
      const b = a + lo.per - 1;
      _seam.set(normals.getX(a) + normals.getX(b), normals.getY(a) + normals.getY(b), normals.getZ(a) + normals.getZ(b)).normalize();
      normals.setXYZ(a, _seam.x, _seam.y, _seam.z);
      normals.setXYZ(b, _seam.x, _seam.y, _seam.z);
    }
    for (let v = 0; v < normals.count; v++) {
      if (lo.positions[v * 3 + 1] >= flattenBelow || normals.getY(v) >= 0) continue;
      _seam.set(normals.getX(v), normals.getY(v) * 0.3, normals.getZ(v)).normalize();
      normals.setXYZ(v, _seam.x, _seam.y, _seam.z);
    }

    const pos = lo.positions;
    const count = pos.length / 3;
    const skin = new Float32Array(count * 4);
    const extra = new Float32Array(count * 3);
    const femaleDelta = new Float32Array(count * 3);
    const hairDelta = new Float32Array(count * 3);
    const hair = vol || long;
    for (let v = 0; v < count; v++) {
      const row = rows[lo.rowOf[v]];
      skin[v * 4] = row.skin[0];
      skin[v * 4 + 1] = row.skin[1];
      skin[v * 4 + 2] = row.skin[2];
      skin[v * 4 + 3] = 部件;
      if (row.axis) {
        extra[v * 3] = pos[v * 3] - row.axis.x;
        extra[v * 3 + 1] = pos[v * 3 + 2] - row.axis.z;
      }
      extra[v * 3 + 2] = lo.uvs[v * 2];
      for (let k = 0; k < 3; k++) {
        if (fem) femaleDelta[v * 3 + k] = fem[v * 3 + k] - pos[v * 3 + k];
        if (hair) hairDelta[v * 3 + k] = hair[v * 3 + k] - pos[v * 3 + k];
      }
    }
    geo.setAttribute('skin', new THREE.BufferAttribute(skin, 4));
    geo.setAttribute('extra', new THREE.BufferAttribute(extra, 3));
    geo.setAttribute('femaleDelta', new THREE.BufferAttribute(femaleDelta, 3));
    geo.setAttribute('hairDelta', new THREE.BufferAttribute(hairDelta, 3));
    this.geometries.push(geo);
  }

  build() {
    const geo = mergeGeometries(this.geometries);
    geo.computeBoundingSphere();
    return geo;
  }
}
const _seam = new THREE.Vector3();

const TORSO = {
  m: [
    [1.615, 0.046, 0.044, 0.048, -0.004, 1],
    [1.575, 0.051, 0.049, 0.053, -0.008, 0],
    [1.53, 0.058, 0.053, 0.057, -0.013, 1],
    [1.5, 0.1, 0.064, 0.07, -0.018, 0],
    [1.47, 0.163, 0.08, 0.082, -0.02, 1],
    [1.44, 0.188, 0.095, 0.089, -0.018, 1],
    [1.4, 0.186, 0.108, 0.093, -0.014, 0],
    [1.34, 0.177, 0.118, 0.096, -0.01, 1],
    [1.27, 0.167, 0.117, 0.093, -0.006, 0],
    [1.2, 0.157, 0.11, 0.089, -0.002, 1],
    [1.13, 0.15, 0.104, 0.086, 0, 0],
    [1.06, 0.154, 0.101, 0.089, 0, 1],
    [0.99, 0.163, 0.099, 0.099, 0, 0],
    [0.935, 0.166, 0.095, 0.106, 0, 1],
    [0.885, 0.152, 0.078, 0.1, 0, 0],
    [0.845, 0.1, 0.055, 0.075, 0, 1]
  ],
  f: [
    [1.615, 0.042, 0.04, 0.044, -0.004],
    [1.575, 0.045, 0.043, 0.047, -0.008],
    [1.53, 0.051, 0.047, 0.051, -0.012],
    [1.5, 0.086, 0.056, 0.062, -0.016],
    [1.47, 0.142, 0.072, 0.074, -0.018],
    [1.44, 0.164, 0.085, 0.081, -0.016],
    [1.4, 0.163, 0.1, 0.084, -0.012],
    [1.34, 0.157, 0.122, 0.087, -0.006],
    [1.27, 0.148, 0.118, 0.084, -0.002],
    [1.2, 0.136, 0.097, 0.08, 0],
    [1.13, 0.127, 0.09, 0.078, 0],
    [1.06, 0.144, 0.094, 0.086, 0],
    [0.99, 0.165, 0.098, 0.103, 0],
    [0.935, 0.174, 0.096, 0.112, 0],
    [0.885, 0.16, 0.08, 0.106, 0],
    [0.845, 0.104, 0.056, 0.078, 0]
  ]
};

function torsoSkin(y) {
  if (y > 1.6) return [BONE.CHEST, BONE.HEAD, 1];
  if (y > 1.56) return [BONE.CHEST, BONE.HEAD, 0.65];
  if (y > 1.52) return [BONE.CHEST, BONE.HEAD, 0.2];
  if (y > 1.15) return [BONE.CHEST, BONE.CHEST, 0];
  if (y > 1.1) return [BONE.PELVIS, BONE.CHEST, 0.5];
  if (y > 1.03) return [BONE.PELVIS, BONE.CHEST, 0.15];
  return [BONE.PELVIS, BONE.PELVIS, 0];
}

const LEG = {
  m: [
    [0.975, 0.054, 0.054, 0.054, 0, 1],
    [0.925, 0.062, 0.072, 0.075, 0, 0],
    [0.865, 0.083, 0.088, 0.091, 0.003, 1],
    [0.77, 0.078, 0.083, 0.083, 0.006, 0],
    [0.67, 0.071, 0.075, 0.073, 0.008, 1],
    [0.59, 0.064, 0.067, 0.064, 0.008, 0],
    [0.535, 0.058, 0.062, 0.058, 0.008, 1],
    [0.5, 0.056, 0.061, 0.056, 0.008, 1],
    [0.465, 0.054, 0.058, 0.056, 0.004, 1],
    [0.415, 0.054, 0.056, 0.06, 0, 0],
    [0.335, 0.053, 0.054, 0.061, -0.004, 1],
    [0.245, 0.051, 0.052, 0.054, -0.003, 0],
    [0.17, 0.051, 0.053, 0.053, 0, 1],
    [0.13, 0.052, 0.055, 0.053, 0.004, 0],
    [0.1, 0.044, 0.046, 0.044, 0.004, 1]
  ],
  f: [
    [0.975, 0.056, 0.056, 0.056, 0],
    [0.925, 0.066, 0.074, 0.08, 0],
    [0.865, 0.087, 0.087, 0.094, 0.003],
    [0.77, 0.078, 0.079, 0.08, 0.006],
    [0.67, 0.067, 0.069, 0.067, 0.008],
    [0.59, 0.057, 0.059, 0.057, 0.008],
    [0.535, 0.051, 0.055, 0.051, 0.008],
    [0.5, 0.049, 0.053, 0.049, 0.008],
    [0.465, 0.047, 0.051, 0.049, 0.004],
    [0.415, 0.047, 0.049, 0.054, 0],
    [0.335, 0.046, 0.047, 0.056, -0.004],
    [0.245, 0.04, 0.042, 0.045, -0.003],
    [0.17, 0.035, 0.037, 0.037, 0],
    [0.13, 0.034, 0.036, 0.035, 0.003],
    [0.1, 0.031, 0.033, 0.032, 0.003]
  ]
};

function legSkin(y, k) {
  const thigh = LIMB.thigh[k];
  const shin = LIMB.shin[k];
  const foot = LIMB.foot[k];
  if (y > 0.95) return [BONE.PELVIS, thigh, 0.05];
  if (y > 0.9) return [BONE.PELVIS, thigh, 0.3];
  if (y > 0.84) return [BONE.PELVIS, thigh, 0.72];
  if (y > 0.74) return [BONE.PELVIS, thigh, 0.93];
  if (y > 0.55) return [thigh, thigh, 0];
  if (y > 0.52) return [thigh, shin, 0.12];
  if (y > 0.48) return [thigh, shin, 0.5];
  if (y > 0.44) return [thigh, shin, 0.88];
  if (y > 0.15) return [shin, shin, 0];
  if (y > 0.115) return [shin, foot, 0.25];
  return [shin, foot, 0.5];
}

const ARM = [
  [-0.022, 0.026, 0.032, -0.024, 0, 1],
  [-0.008, 0.042, 0.05, -0.014, 0, 0],
  [0.012, 0.052, 0.057, -0.006, 0, 1],
  [0.05, 0.055, 0.057, 0.001, 0, 0],
  [0.1, 0.052, 0.052, 0.003, 0, 1],
  [0.16, 0.048, 0.049, 0.001, 0.003, 0],
  [0.23, 0.044, 0.046, 0, 0, 1],
  [0.272, 0.042, 0.043, 0, -0.003, 0],
  [0.3, 0.041, 0.042, 0, -0.005, 1],
  [0.328, 0.042, 0.043, 0, -0.003, 0],
  [0.39, 0.043, 0.042, 0, 0, 1],
  [0.465, 0.038, 0.035, 0, 0, 0],
  [0.525, 0.034, 0.031, 0, 0, 1],
  [0.542, 0.036, 0.033, 0, 0, 1],
  [0.55, 0.028, 0.026, 0, 0, 1]
];
const HAND = [
  [0.525, 0.023, 0.026, 0, 1],
  [0.555, 0.021, 0.03, 0.002, 0],
  [0.595, 0.023, 0.04, 0.004, 1],
  [0.64, 0.021, 0.042, 0.004, 0],
  [0.68, 0.017, 0.037, 0.002, 1],
  [0.712, 0.013, 0.028, 0, 0],
  [0.728, 0.008, 0.015, 0, 1]
];
const HAND_TWIST = 0.45; 

function armSkin(d, k) {
  const ua = LIMB.upperArm[k];
  const fa = LIMB.forearm[k];
  if (d < -0.03) return [BONE.CHEST, ua, 0.32];
  if (d < 0) return [BONE.CHEST, ua, 0.6];
  if (d < 0.06) return [BONE.CHEST, ua, 0.88];
  if (d < 0.26) return [ua, ua, 0];
  if (d < 0.29) return [ua, fa, 0.15];
  if (d < 0.315) return [ua, fa, 0.5];
  if (d < 0.36) return [ua, fa, 0.85];
  return [fa, fa, 0];
}

const HEAD = {
  m: [
    [1.752, 0.0162, 0.018, 0.02, -0.012, 1],
    [1.738, 0.0504, 0.058, 0.064, -0.013, 0],
    [1.712, 0.0702, 0.082, 0.092, -0.013, 1],
    [1.682, 0.0783, 0.09, 0.102, -0.011, 0],
    [1.652, 0.0792, 0.093, 0.103, -0.009, 1],
    [1.622, 0.0756, 0.094, 0.098, -0.007, 0],
    [1.592, 0.0702, 0.095, 0.09, -0.005, 1],
    [1.562, 0.0639, 0.091, 0.078, -0.002, 0],
    [1.537, 0.0567, 0.085, 0.066, 0.002, 1],
    [1.514, 0.0468, 0.074, 0.054, 0.008, 0],
    [1.497, 0.027, 0.048, 0.032, 0.016, 1]
  ],
  f: [
    [1.748, 0.0153, 0.017, 0.019, -0.012],
    [1.734, 0.0477, 0.055, 0.061, -0.013],
    [1.709, 0.0666, 0.078, 0.088, -0.013],
    [1.68, 0.0747, 0.086, 0.097, -0.011],
    [1.651, 0.0747, 0.089, 0.098, -0.009],
    [1.622, 0.0711, 0.09, 0.093, -0.007],
    [1.594, 0.0657, 0.09, 0.085, -0.005],
    [1.566, 0.0594, 0.086, 0.073, -0.002],
    [1.543, 0.0522, 0.08, 0.061, 0.002],
    [1.522, 0.0414, 0.068, 0.049, 0.008],
    [1.507, 0.0234, 0.042, 0.028, 0.014]
  ]
};

function headBump(y) {
  const front = Math.PI / 2;
  return (a) => {
    let b = 0;
    if (Math.abs(y - 1.592) < 0.02) b += 0.017 * lobe(a, front, 0.16) + 0.004 * (lobe(a, front - 0.62, 0.25) + lobe(a, front + 0.62, 0.25)); 
    if (Math.abs(y - 1.622) < 0.02) b += 0.007 * lobe(a, front, 0.14) - 0.005 * (lobe(a, front - 0.4, 0.22) + lobe(a, front + 0.4, 0.22)); 
    if (Math.abs(y - 1.652) < 0.02) b += 0.004 * lobe(a, front, 0.6); 
    if (Math.abs(y - 1.562) < 0.02) b += 0.004 * lobe(a, front, 0.2) + 0.004 * (lobe(a, front - 0.75, 0.3) + lobe(a, front + 0.75, 0.3));
    if (Math.abs(y - 1.514) < 0.012) b += 0.006 * lobe(a, front, 0.35); 
    if (y < 1.64 && y > 1.575) b += 0.011 * (lobe(a, -0.12, 0.22) + lobe(a, Math.PI + 0.12, 0.22)); 
    return b;
  };
}

function headAt(table, y) {
  if (y >= table[0][0]) return table[0];
  for (let i = 0; i < table.length - 1; i++) {
    const a = table[i];
    const b = table[i + 1];
    if (y <= a[0] && y >= b[0]) {
      const t = (a[0] - y) / (a[0] - b[0]);
      return a.map((v, k) => v + (b[k] - v) * t);
    }
  }
  return table[table.length - 1];
}

const hairlineY = (a) => 1.62 + 0.055 * Math.sin(a) - 0.005 * Math.cos(2 * a);

function hairShellRing(table, f, t, n) {
  const crown = table[0][0];
  const out = [];
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2;
    const y = crown + (hairlineY(a) - crown) * f;
    const [, rx, rzF, rzB, cz] = headAt(table, y);
    const p = new THREE.Vector3(Math.cos(a) * rx, y, cz + Math.sin(a) * (Math.sin(a) >= 0 ? rzF : rzB));
    const k = t * (1 - 0.75 * f * f);
    const c = new THREE.Vector3(0, 1.635, -0.012);
    out.push(p.sub(c).multiplyScalar(1 + k / Math.max(0.05, p.length())).add(c));
  }
  return out;
}

const LONG_HAIR = [
  [1.635, 0.0874, 0.045, 0.108, -0.01],
  [1.59, 0.0911, 0.034, 0.107, -0.015],
  [1.55, 0.0902, 0.03, 0.101, -0.022],
  [1.5, 0.0865, 0.028, 0.09, -0.036],
  [1.45, 0.0893, 0.028, 0.08, -0.05],
  [1.4, 0.0846, 0.026, 0.07, -0.06],
  [1.36, 0.0614, 0.02, 0.052, -0.068]
];

const SHOE = [
  [-0.088, 0.02, -0.02, -0.066, 1],
  [-0.078, 0.034, 0.016, -0.08, 0],
  [-0.05, 0.042, 0.036, -0.08, 1],
  [-0.01, 0.045, 0.032, -0.08, 0],
  [0.04, 0.048, 0.006, -0.08, 1],
  [0.09, 0.05, -0.022, -0.08, 0],
  [0.13, 0.051, -0.035, -0.08, 1],
  [0.165, 0.048, -0.044, -0.08, 0],
  [0.192, 0.039, -0.05, -0.079, 1],
  [0.208, 0.022, -0.056, -0.075, 1]
];

function shoeRing(cx, z, hw, top, sole, n) {
  const out = [];
  const mid = sole + (top - sole) * 0.38;
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2;
    const c = Math.cos(a);
    const s = Math.sin(a);
    const x = Math.sign(c) * Math.abs(c) ** 0.6 * hw;
    const y = s >= 0 ? mid + (top - mid) * s ** 0.85 : mid - (mid - sole) * Math.abs(s) ** 0.35;
    out.push(new THREE.Vector3(cx + x, ANKLE_H + y, z));
  }
  return out;
}

function shoeSkin(z, k) {
  const foot = LIMB.foot[k];
  const toe = LIMB.toe[k];
  if (z < 0.07) return [foot, foot, 0];
  if (z < 0.11) return [foot, toe, 0.12];
  if (z < 0.15) return [foot, toe, 0.55];
  return [toe, toe, 0];
}

const _geometryCache = new Map();

function 构建行人几何体(detail = 1) {
  if (_geometryCache.has(detail)) return _geometryCache.get(detail);
  const hi = detail > 0;
  const keep = (row, flagIndex) => hi || row[flagIndex] === 1;
  const B = new BodyBuilder();
  const nTorso = hi ? 16 : 8;
  const nLeg = hi ? 12 : 6;
  const nArm = hi ? 10 : 6;
  const nHand = hi ? 8 : 4;
  const nHead = hi ? 20 : 8;
  const nShoe = hi ? 12 : 6;

  const bust = (a) => 0.011 * (lobe(a, Math.PI / 2 - 0.5, 0.38) + lobe(a, Math.PI / 2 + 0.5, 0.38));
  const torsoRows = [];
  TORSO.m.forEach((m, i) => {
    if (!keep(m, 5)) return;
    const f = TORSO.f[i];
    const ex = m[0] > 1.5 ? 2 : m[0] > 1.0 ? 2.35 : 2.15;
    const fBump = m[0] < 1.37 && m[0] > 1.25 ? bust : null;
    torsoRows.push({
      pts: ringY(m[0], m[1], m[2], m[3], m[4], nTorso, ex),
      ptsF: ringY(f[0], f[1], f[2], f[3], f[4], nTorso, ex, fBump),
      skin: torsoSkin(m[0]),
      axis: new THREE.Vector3(0, m[0], m[4])
    });
  });
  B.loft(torsoRows, PART.BODY, { capEnd: true, flattenBelow: 0.95 });

  SIDES.forEach((side, k) => {
    const rows = [];
    LEG.m.forEach((m, i) => {
      if (!keep(m, 5)) return;
      const f = LEG.f[i];
      const cx = side * HIP_X;
      rows.push({
        pts: ringY(m[0], m[1], m[2], m[3], m[4], nLeg, 2, null, cx),
        ptsF: ringY(f[0], f[1], f[2], f[3], f[4], nLeg, 2, null, cx),
        skin: legSkin(m[0], k),
        axis: new THREE.Vector3(cx, m[0], m[4])
      });
    });
    B.loft(rows, PART.LEG, { capStart: true, capEnd: true });
  });

  SIDES.forEach((side, k) => {
    const dir = new THREE.Vector3(side * Math.sin(ARM_BIND_ABDUCTION), -Math.cos(ARM_BIND_ABDUCTION), 0);
    const shM = new THREE.Vector3(...shoulderJoint(false));
    const shF = new THREE.Vector3(...shoulderJoint(true));
    shM.x *= side;
    shF.x *= side;
    const at = (sh, d, ox, oz) => sh.clone().addScaledVector(dir, d).add(new THREE.Vector3(side * ox, 0, oz));
    const sleeve = [];
    for (const r of ARM) {
      if (!keep(r, 5)) continue;
      const [d, rx, rz, ox, oz] = r;
      const c = at(shM, d, ox, oz);
      sleeve.push({
        pts: limbRing(c, dir, rx, rz, nArm),
        ptsF: limbRing(at(shF, d, ox * 0.9, oz), dir, rx * 0.84, rz * 0.84, nArm),
        skin: armSkin(d, k),
        axis: c
      });
    }
    B.loft(sleeve, PART.ARM, { capStart: true, capEnd: true });

    const hand = [];
    const twist = -side * HAND_TWIST;
    for (const r of HAND) {
      if (!keep(r, 4)) continue;
      const [d, rx, rz, oz] = r;
      hand.push({
        pts: limbRing(at(shM, d, 0, oz), dir, rx, rz, nHand, 2, twist),
        ptsF: limbRing(at(shF, d * 0.985, 0, oz), dir, rx * 0.88, rz * 0.88, nHand, 2, twist),
        skin: [LIMB.forearm[k], LIMB.forearm[k], 0],
        axis: null
      });
    }
    B.loft(hand, PART.HAND, { capStart: true, capEnd: true });

    if (hi) {
      const thumb = [
        [0.565, 0.026, 0.011],
        [0.605, 0.038, 0.0105],
        [0.64, 0.044, 0.008]
      ].map(([d, oz, r]) => {
        const off = new THREE.Vector3(side * -0.006, 0, oz).applyAxisAngle(_yAxis, twist);
        return {
          pts: limbRing(shM.clone().addScaledVector(dir, d).add(off), dir, r, r, 6),
          ptsF: limbRing(shF.clone().addScaledVector(dir, d * 0.985).addScaledVector(off, 0.9), dir, r * 0.88, r * 0.88, 6),
          skin: [LIMB.forearm[k], LIMB.forearm[k], 0],
          axis: null
        };
      });
      B.loft(thumb, PART.HAND, { capStart: true, capEnd: true });
    }
  });

  const headRows = [];
  HEAD.m.forEach((m, i) => {
    if (!keep(m, 5)) return;
    const f = HEAD.f[i];
    headRows.push({
      pts: ringY(m[0], m[1], m[2], m[3], m[4], nHead, 2, hi ? headBump(m[0]) : null),
      ptsF: ringY(f[0], f[1], f[2], f[3], f[4], nHead, 2, hi ? headBump(m[0]) : null),
      skin: [BONE.HEAD, BONE.HEAD, 0],
      axis: null
    });
  });
  B.loft(headRows, PART.HEAD, { capStart: true, capEnd: true });

  const shell = (hi ? [0.04, 0.22, 0.45, 0.68, 0.86, 1] : [0.04, 0.45, 1]).map((f) => ({
    pts: hairShellRing(HEAD.m, f, 0.006, nHead),
    ptsF: hairShellRing(HEAD.f, f, 0.006, nHead),
    ptsH: hairShellRing(HEAD.m, f, 0.022, nHead),
    skin: [BONE.HEAD, BONE.HEAD, 0],
    axis: null
  }));
  B.loft(shell, PART.HAIR, { capStart: true });
  const nLong = hi ? 14 : 6;
  const longRows = (hi ? LONG_HAIR : LONG_HAIR.filter((r, i) => i % 2 === 0)).map(([y, rx, rzF, rzB, cz]) => ({
    pts: ringY(1.64, 0.02, 0.02, 0.02, -0.03, nLong),
    ptsL: ringY(y, rx, rzF, rzB, cz, nLong, 2.2),
    skin: y > 1.56 ? [BONE.HEAD, BONE.HEAD, 0] : y > 1.47 ? [BONE.HEAD, BONE.CHEST, 0.4] : [BONE.HEAD, BONE.CHEST, 0.8],
    axis: null
  }));
  B.loft(longRows, PART.LONG_HAIR, { capEnd: true });

  SIDES.forEach((side, k) => {
    const rows = SHOE.filter((r) => keep(r, 4)).map(([z, hw, top, sole]) => ({
      pts: shoeRing(side * HIP_X, z, hw, top, sole, nShoe),
      ptsF: shoeRing(side * HIP_X, z * 0.93, hw * 0.88, top * 0.92, sole, nShoe),
      skin: shoeSkin(z, k),
      axis: null
    }));
    B.loft(rows, PART.SHOE, { capStart: true, capEnd: true });
  });

  const geo = B.build();
  _geometryCache.set(detail, geo);
  return geo;
}

export function 行人鞋底最低(骨架) {
  const 几何 = 构建行人几何体(1);
  const 位置 = 几何.attributes.position;
  const 皮 = 几何.attributes.skin;
  const 女差 = 几何.attributes.femaleDelta;
  const 绑 = BIND[骨架.female];
  const a = 骨架.pose;
  const 女 = 骨架.female;
  const 骨们 = [];
  for (let b = 0; b < BONE_COUNT; b++) {
    const o = b * 8;
    const q = new THREE.Quaternion(a[o], a[o + 1], a[o + 2], a[o + 3]);
    const s = a[o + 7] || 骨架.s;
    const p = new THREE.Vector3().copy(绑[b]).multiplyScalar(s).applyQuaternion(q).add(new THREE.Vector3(a[o + 4], a[o + 5], a[o + 6]));
    骨们.push({ q, p, s });
  }
  let 低 = Infinity;
  const 点 = new THREE.Vector3();
  for (let i = 0; i < 位置.count; i++) {
    if (皮.getW(i) !== PART.SHOE) continue;
    点.set(位置.getX(i) + 女差.getX(i) * 女, 位置.getY(i) + 女差.getY(i) * 女, 位置.getZ(i) + 女差.getZ(i) * 女);
    const 甲 = 皮.getX(i), 乙 = 皮.getY(i), 权 = 皮.getZ(i);
    const ya = 点.clone().sub(绑[甲]).multiplyScalar(骨们[甲].s).applyQuaternion(骨们[甲].q).add(骨们[甲].p).y;
    const yb = 点.clone().sub(绑[乙]).multiplyScalar(骨们[乙].s).applyQuaternion(骨们[乙].q).add(骨们[乙].p).y;
    const y = ya * (1 - 权) + yb * 权;
    if (y < 低) 低 = y;
  }
  return 低;
}

const 肢体部件 = Object.freeze({
  左臂: Object.freeze([PART.ARM, PART.HAND]),
  右臂: Object.freeze([PART.ARM, PART.HAND]),
  头: Object.freeze([PART.HEAD, PART.HAIR, PART.LONG_HAIR]),
  左腿: Object.freeze([PART.LEG, PART.SHOE]),
  右腿: Object.freeze([PART.LEG, PART.SHOE])
});
const 肢体骨 = Object.freeze({ 左臂: BONE.UPPER_ARM_L, 右臂: BONE.UPPER_ARM_R, 头: BONE.HEAD, 左腿: BONE.THIGH_L, 右腿: BONE.THIGH_R });
const 肢体侧 = Object.freeze({ 左臂: 1, 右臂: -1, 头: 0, 左腿: 1, 右腿: -1 });

const _肢体几何 = new Map();

export function 断肢几何(肢体) {
  const 缓存 = _肢体几何.get(肢体);
  if (缓存) return 缓存;
  const 部件 = 肢体部件[肢体];
  if (!部件) return null;
  const 源 = 构建行人几何体(1);
  const 位置 = 源.getAttribute('position');
  const 法线 = 源.getAttribute('normal');
  const 皮肤 = 源.getAttribute('skin');
  const 索引 = 源.index.array;
  const 侧 = 肢体侧[肢体];
  const 原点 = BIND[0][肢体骨[肢体]];
  const 顶点表 = new Map();
  const 顶点 = [];
  const 法向 = [];
  const 序号 = [];
  for (let k = 0; k < 索引.length; k += 3) {
    let 合格 = true;
    for (let j = 0; j < 3 && 合格; j++) {
      const v = 索引[k + j];
      const 部件号 = Math.round(皮肤.getW(v));
      if (!部件.includes(部件号)) 合格 = false;
      else if (侧 !== 0 && (侧 > 0 ? 位置.getX(v) <= 0 : 位置.getX(v) >= 0)) 合格 = false;
    }
    if (!合格) continue;
    for (let j = 0; j < 3; j++) {
      const v = 索引[k + j];
      let 目标 = 顶点表.get(v);
      if (目标 === undefined) {
        目标 = 顶点.length / 3;
        顶点表.set(v, 目标);
        顶点.push(位置.getX(v) - 原点.x, 位置.getY(v) - 原点.y, 位置.getZ(v) - 原点.z);
        法向.push(法线.getX(v), 法线.getY(v), 法线.getZ(v));
      }
      序号.push(目标);
    }
  }
  const 几何 = new THREE.BufferGeometry();
  几何.setAttribute('position', new THREE.Float32BufferAttribute(顶点, 3));
  几何.setAttribute('normal', new THREE.Float32BufferAttribute(法向, 3));
  几何.setIndex(序号);
  几何.computeBoundingBox();
  几何.computeBoundingSphere();
  const 结果 = Object.freeze({ 肢体, 几何, 顶点数: 顶点.length / 3, 三角形数: 序号.length / 3, 包围盒: 几何.boundingBox, 原点: 原点.clone() });
  _肢体几何.set(肢体, 结果);
  return 结果;
}

export function 断肢塌陷骨(部件号, x, 码) {
  if (!(码 >= 断肢码.左臂 && 码 <= 断肢码.右腿)) return -1;
  const 左 = x > 0;
  if (码 === 断肢码.头) return 部件号 === PART.HEAD || 部件号 === PART.HAIR || 部件号 === PART.LONG_HAIR ? BONE.HEAD : -1;
  if (码 === 断肢码.左臂 || 码 === 断肢码.右臂) {
    if (部件号 !== PART.ARM && 部件号 !== PART.HAND) return -1;
    if (左 !== (码 === 断肢码.左臂)) return -1;
    return 码 === 断肢码.左臂 ? BONE.UPPER_ARM_L : BONE.UPPER_ARM_R;
  }
  if (部件号 !== PART.LEG && 部件号 !== PART.SHOE) return -1;
  if (左 !== (码 === 断肢码.左腿)) return -1;
  return 码 === 断肢码.左腿 ? BONE.THIGH_L : BONE.THIGH_R;
}

export function 肢体挂点(肢体, x, z, 朝向, 缩放 = 1, 地面Y = 0) {
  const 骨 = BIND[0][肢体骨[肢体]];
  const 侧向 = 骨.x * 缩放;
  return { x: x + Math.cos(朝向) * 侧向, y: 地面Y + 骨.y * 缩放, z: z - Math.sin(朝向) * 侧向 };
}

const 断肢容量 = 6;
const 断肢重力 = 9.81;
const 断肢弹性 = 0.24;
const 断肢摩擦 = 0.72;
const 断肢存留秒 = 26;
const 断肢步长上限 = 0.05;
const _池轴 = new THREE.Vector3();
const _池增量 = new THREE.Quaternion();
const _池矩阵 = new THREE.Matrix4();
const _池标尺 = new THREE.Vector3();

class 断肢池 {
  constructor() {
    this.组 = new THREE.Group();
    this.组.name = '断肢';
    this.肢体 = new Map();
    const 材质 = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.74, metalness: 0 });
    for (const 名 of ['左臂', '右臂', '头', '左腿', '右腿']) {
      const 记录 = 断肢几何(名);
      if (!记录) continue;
      const 网格 = new THREE.InstancedMesh(记录.几何, 材质, 断肢容量);
      网格.name = `断肢:${名}`;
      网格.castShadow = true;
      网格.receiveShadow = true;
      网格.frustumCulled = false;
      网格.count = 0;
      this.组.add(网格);
      this.肢体.set(名, {
        网格,
        槽: Array.from({ length: 断肢容量 }, () => ({ 激活: false, 位置: new THREE.Vector3(), 速度: new THREE.Vector3(), 四元: new THREE.Quaternion(), 角速: new THREE.Vector3(), 生命: 0 })),
        游标: 0
      });
    }
    this.活动数 = 0;
  }

  get meshes() {
    return [this.组];
  }

  抛出(肢体, { 位置, 推力X = 0, 推力Z = 0, 朝向 = 0, 颜色 = null, 缩放 = 1 }) {
    const 组 = this.肢体.get(肢体);
    if (!组 || !位置) return false;
    const 位 = 组.游标 % 组.槽.length;
    组.游标++;
    const 槽 = 组.槽[位];
    槽.激活 = true;
    槽.生命 = 断肢存留秒;
    槽.位置.set(位置.x, 位置.y, 位置.z);
    const 推 = Math.hypot(推力X, 推力Z);
    const 角度 = Math.random() * Math.PI * 2;
    const 冲 = 1.4 + Math.random() * 1.8;
    槽.速度.set(
      (推 > 1e-4 ? 推力X / 推 : Math.cos(角度)) * 冲 + (Math.random() - 0.5) * 0.5,
      1.6 + Math.random() * 1.5,
      (推 > 1e-4 ? 推力Z / 推 : Math.sin(角度)) * 冲 + (Math.random() - 0.5) * 0.5
    );
    槽.四元.setFromAxisAngle(AY, 朝向);
    槽.角速.set(Math.random() * 8 - 4, Math.random() * 8 - 4, Math.random() * 8 - 4);
    组.网格.setMatrixAt(位, _池矩阵.compose(槽.位置, 槽.四元, _池标尺.setScalar(缩放)));
    if (颜色) 组.网格.setColorAt(位, 颜色);
    组.网格.instanceMatrix.needsUpdate = true;
    if (组.网格.instanceColor) 组.网格.instanceColor.needsUpdate = true;
    组.网格.count = Math.max(组.网格.count, 位 + 1);
    组.网格.visible = true;
    return true;
  }

  更新(dt, 地面) {
    const 步 = Math.min(dt, 断肢步长上限);
    this.活动数 = 0;
    for (const 组 of this.肢体.values()) {
      let 到 = 0;
      for (let i = 0; i < 组.槽.length; i++) {
        const 槽 = 组.槽[i];
        if (!槽.激活) {
          _池矩阵.makeScale(0, 0, 0);
          组.网格.setMatrixAt(i, _池矩阵);
          continue;
        }
        槽.生命 -= dt;
        if (槽.生命 <= 0) {
          槽.激活 = false;
          _池矩阵.makeScale(0, 0, 0);
          组.网格.setMatrixAt(i, _池矩阵);
          continue;
        }
        const 地面Y = 地面 ? 地面(槽.位置.x, 槽.位置.z) : 0;
        槽.速度.y -= 断肢重力 * 步;
        槽.位置.addScaledVector(槽.速度, 步);
        if (槽.位置.y <= 地面Y + 0.06) {
          槽.位置.y = 地面Y + 0.06;
          槽.速度.y = 槽.速度.y < -0.6 ? -槽.速度.y * 断肢弹性 : 0;
          槽.速度.x *= 断肢摩擦;
          槽.速度.z *= 断肢摩擦;
          槽.角速.multiplyScalar(0.55);
        }
        const 转速 = 槽.角速.length();
        if (转速 > 1e-4) {
          _池轴.copy(槽.角速).divideScalar(转速);
          _池增量.setFromAxisAngle(_池轴, 转速 * 步);
          槽.四元.premultiply(_池增量).normalize();
        }
        组.网格.setMatrixAt(i, _池矩阵.compose(槽.位置, 槽.四元, _池标尺.setScalar(1)));
        到 = i + 1;
        this.活动数++;
      }
      组.网格.count = 到;
      组.网格.instanceMatrix.needsUpdate = true;
      组.网格.visible = 到 > 0;
    }
  }
}

const COAT_COLORS = [0x2b3a52, 0x33332f, 0x8a6a44, 0x5a2f2f, 0x4f5238, 0x6a6a66, 0x222024, 0x7d3f22];
const COAT_COLORS_F = [0x7a2630, 0xb89a72, 0x2e3e5c, 0x1f1d22, 0xc9c1b2, 0x5b6b4a, 0x8c5a7a, 0x3c3c40];
const TEE_COLORS = [0xe6e4de, 0x1d1d1f, 0x8b8e94, 0x2b3651, 0x5c6849, 0x9a3434, 0x9db4cf, 0xd3c3a2];
const KNIT_COLORS = [0x5f666f, 0x252a3b, 0x6a2c33, 0xd3cbba, 0x31463a, 0x1e1e21, 0x8f7253, 0x4b5a77];
const SHIRT_COLORS = [0xe8e6e0, 0xb8c4d8, 0xcfc8b8, 0x9aa7b8];
const ACCENT_COLORS = [0xeae8e2, 0x1b1b1d, 0xb03a32, 0x2f4b7c, 0xd6b045, 0x6f8f5a];
const TIE_COLORS = [0x1e2b4c, 0x6b1f2a, 0x2b2b30, 0x3f5c7d, 0x5a4a2a];
const LEG_COLORS = [0x22242c, 0x35485b, 0x51473d, 0x7c7160, 0x252526];
const LEG_COLORS_F = [0x1c1c22, 0x2f4a6e, 0x46413b, 0xcfc8bb, 0x5a2a2e];
const DENIM_COLORS = [0x232b3b, 0x34435c, 0x5f7088, 0x28292c, 0x2b374d];
const SHORTS_COLORS = [0xb3a282, 0x3d4b62, 0x2a2a2d, 0x6b7158, 0x8d8f93];
const SKIN_COLORS = [0xe0b090, 0xc68863, 0xa96f4c, 0x8a5535, 0x6b3d24, 0xd9a077, 0x4c2c1c];
const HAIR_COLORS = [0x1a1512, 0x3a2a1a, 0x584022, 0x6e6862, 0x2a2624, 0x8f6d43, 0x5e3020];

const LEATHER_COLORS = [0x201e1c, 0x2e231a, 0x3b2b1f, 0x4a3524];
const SOCK_COLORS = [0xe4e2dc, 0x26262a]; 
const EYE_COLORS = [0x2c1c12, 0x4a5e6c]; 

const isPartF = (pId, id) => step(abs(pId.sub(id)), 0.25);
const wave = (x) => abs(fract(x).sub(0.5)).mul(2.0);

const qrot = (q, v) => v.add(cross(q.xyz, cross(q.xyz, v).add(v.mul(q.w))).mul(2.0));

const TOP = { TAILORED: 0, ZIP: 1, TEE: 2, KNIT: 3 };
const SLEEVE_END = { TEE: 0.33, LONG: 0.93 }; 

const srgbToLinear = (c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
function packColor(hex) {
  const ch = (shift) => Math.round(Math.sqrt(srgbToLinear(((hex >> shift) & 255) / 255)) * 255);
  return ch(16) + ch(8) * 256 + ch(0) * 65536;
}
const unpackColor = (f) => {
  const b = floor(f.div(65536.0));
  const rg = f.sub(b.mul(65536.0));
  const g = floor(rg.div(256.0));
  const c = vec3(rg.sub(g.mul(256.0)), g, b).div(255.0);
  return c.mul(c);
};

function personAppearance(seed, female) {
  const lane = (salt) => 伪随机(seed + salt);
  const pick = (palette, t) => palette[Math.min(palette.length - 1, Math.floor(t * palette.length))];
  const f = female ? 1 : 0;
  const topRoll = lane(89);
  const top = topRoll < 0.24 ? TOP.TEE : topRoll < 0.46 ? TOP.KNIT : topRoll < 0.7 ? TOP.ZIP : TOP.TAILORED;
  const tee = top === TOP.TEE;
  const knit = top === TOP.KNIT;
  const tailored = top === TOP.TAILORED;
  const shorts = tee && lane(97) < 0.38;
  const jeans = !shorts && lane(53) < (tailored ? 0.18 : 0.5);
  const beard = f ? 0 : lane(13) < 0.15 ? 2 : lane(13) < 0.34 ? 1 : 0;
  const glasses = lane(37) < 0.1 ? 1 : 0;
  const detail = tailored ? (!f && lane(43) < 0.6 ? 1 : 0) : tee ? (lane(59) < 0.2 ? 2 : lane(59) < 0.42 ? 3 : 0) : 0;
  const code = top + 4 * (jeans ? 1 : shorts ? 2 : 0) + 16 * (beard + 3 * glasses) + 96 * detail + 384 * f;
  const sneaker = lane(5) >= 0.4;
  const flags = (sneaker ? 1 : 0) + (!f && lane(41) < 0.08 ? 2 : 0) + (lane(19) >= 0.84 ? 4 : 0) + (lane(7) >= 0.62 ? 8 : 0);
  const topHex = tee ? pick(TEE_COLORS, lane(29)) : knit ? pick(KNIT_COLORS, lane(29)) : pick(f ? COAT_COLORS_F : COAT_COLORS, lane(29));
  const legsHex = shorts
    ? pick(SHORTS_COLORS, lane(47))
    : jeans ? pick(DENIM_COLORS, lane(47)) : pick(f ? LEG_COLORS_F : LEG_COLORS, lane(47));
  const accentHex = tee ? pick(ACCENT_COLORS, lane(31)) : pick(TIE_COLORS, lane(43));
  const upperHex = sneaker ? (lane(31) >= 0.55 ? 0xc8c3b8 : 0x252b32) : pick(LEATHER_COLORS, lane(23));
  const hemY = tee ? (lane(61) >= 0.62 ? 0.99 : 0.905) : knit ? 0.9 + lane(61) * 0.03 : (f ? 0.88 : 0.955) + ((f ? 0.12 : 0.045) * lane(61));
  const bareBelow = shorts ? 0.53 + lane(97) * 0.1 : -1;
  return [
    packColor(pick(SKIN_COLORS, lane(17))), packColor(pick(HAIR_COLORS, lane(3))), packColor(topHex), packColor(pick(SHIRT_COLORS, lane(71))),
    packColor(legsHex), packColor(accentHex), packColor(upperHex), packColor(sneaker ? 0xd5d1c8 : 0x191816),
    hemY, bareBelow, code, flags
  ];
}

export const 行人肤色板 = SKIN_COLORS;

export const 行人外观项数 = 12;

export function 打包行人颜色(十六进制) {
  return packColor(Number(十六进制));
}

export function 组合行人外观({
  肤色, 发色, 上衣, 衬衫, 裤, 领带, 鞋, 鞋底,
  下摆 = 0.955,
  露腿以下 = -1,
  款式 = TOP.KNIT,
  长裤 = true,
  细节 = 0,
  女性 = false,
  休闲鞋 = false,
  无发 = false,
  眼色 = 0,
  袜色 = 0
}) {
  const code = 款式 + 4 * (长裤 ? 1 : 0) + 96 * 细节 + 384 * (女性 ? 1 : 0);
  const flags = (休闲鞋 ? 1 : 0) + (无发 ? 2 : 0) + 4 * (眼色 ? 1 : 0) + 8 * (袜色 ? 1 : 0);
  return [
    打包行人颜色(肤色), 打包行人颜色(发色), 打包行人颜色(上衣), 打包行人颜色(衬衫),
    打包行人颜色(裤), 打包行人颜色(领带), 打包行人颜色(鞋), 打包行人颜色(鞋底),
    下摆, 露腿以下, code, flags
  ];
}

export function 写入行人外观(骨架, 外观) {
  if (!骨架 || !骨架.pose || !外观 || 外观.length !== 行人外观项数) return false;
  const 槽数 = 骨架.pose.length >>> 2;
  if (骨架.pose[(槽数 - 1) * 4] !== 骨架.seed) return false;
  骨架.pose.set(外观, APPEARANCE * 4);
  return true;
}

function personLookOf(a0, a1, a2) {
  const code = a2.z;
  const flags = a2.w;
  const bit = (v, k) => fract(floor(v.div(k).add(0.01)).mul(0.5)).mul(2.0); 
  const top = code.sub(floor(code.div(4.0).add(0.01)).mul(4.0));
  const isTee = step(abs(top.sub(TOP.TEE)), 0.25);
  return {
    skin: a0.x, hair: a0.y, top: a0.z, shirt: a0.w, legs: a1.x, accent: a1.y, upper: a1.z, sole: a1.w,
    hemY: a2.x, bareBelow: a2.y, code,
    isTee,
    isTailored: step(top, 0.5),
    isKnit: step(2.5, top),
    shorts: bit(code, 8.0),
    cuffStart: mix(float(SLEEVE_END.LONG), float(SLEEVE_END.TEE), isTee),
    sneaker: bit(flags, 1.0),
    bald: bit(flags, 2.0),
    eyeCol: mix(color(EYE_COLORS[0]), color(EYE_COLORS[1]), bit(flags, 4.0)),
    sockCol: mix(color(SOCK_COLORS[0]), color(SOCK_COLORS[1]), bit(flags, 8.0))
  };
}

function 创建行人材质(pose, detail = 1) {
  const mat = new THREE.MeshStandardNodeMaterial({ metalness: 0 });
  const base = int(instanceIndex).mul(STRIDE);
  const info = pose.element(base.add(STRIDE - 1)); 
  const 外观甲 = pose.element(base.add(APPEARANCE));
  const 外观乙 = pose.element(base.add(APPEARANCE + 1));
  const 外观丙 = pose.element(base.add(APPEARANCE + 2));
  const look = personLookOf(外观甲, 外观乙, 外观丙);
  const female = info.y;
  const 断码 = pose.element(base.add(断肢槽));
  const 码匹配 = (码) => step(abs(断码.x.sub(码)), 0.25);

  const skinAttr = attribute(行人材质契约.顶点属性[2], 'vec4');
  const posAttr = attribute(行人材质契约.顶点属性[0], 'vec3');
  const extraAttr = attribute(行人材质契约.顶点属性[3], 'vec3');
  const partId = skinAttr.w;
  const isPart = (id) => step(abs(partId.sub(id)), 0.25);
  const isTorso = isPart(PART.BODY);
  const isLeg = isPart(PART.LEG);
  const isShoe = isPart(PART.SHOE);
  const isArm = isPart(PART.ARM);
  const isHand = isPart(PART.HAND);
  const isHead = isPart(PART.HEAD);
  const isHairPart = step(PART.HAIR - 0.5, partId);

  const 顶点绑定 = () => {
    const 左侧 = step(0.0, posAttr.x);
    const 右侧 = step(0.0, posAttr.x.mul(-1.0));
    const 臂件 = max(isArm, isHand);
    const 腿件 = max(isLeg, isShoe);
    const 头件 = max(isHead, isHairPart);
    const 掩码 = max(
      max(码匹配(断肢码.左臂).mul(臂件).mul(左侧), 码匹配(断肢码.右臂).mul(臂件).mul(右侧)),
      max(max(码匹配(断肢码.头).mul(头件), 码匹配(断肢码.左腿).mul(腿件).mul(左侧)), 码匹配(断肢码.右腿).mul(腿件).mul(右侧))
    );
    const 目标骨 = 码匹配(断肢码.左臂).mul(BONE.UPPER_ARM_L)
      .add(码匹配(断肢码.右臂).mul(BONE.UPPER_ARM_R))
      .add(码匹配(断肢码.头).mul(BONE.HEAD))
      .add(码匹配(断肢码.左腿).mul(BONE.THIGH_L))
      .add(码匹配(断肢码.右腿).mul(BONE.THIGH_R));
    const 未断 = float(1.0).sub(掩码);
    const ia = base.add(int(mix(skinAttr.x, 目标骨, 掩码)).mul(2));
    const ib = base.add(int(skinAttr.y).mul(2));
    return { ia, ib, w: skinAttr.z.mul(未断), 未断 };
  };

  mat.positionNode = Fn(() => {
    const skin = skinAttr;
    const extra = extraAttr;
    const hairAmount = mix(clamp(info.w.mul(2.0), 0.0, 1.0), clamp(info.w.mul(2.0).sub(1.0), 0.0, 1.0), step(PART.LONG_HAIR - 0.5, skin.w));
    const bareArm = isArm.mul(look.isTee).mul(smoothstep(look.cuffStart, look.cuffStart.add(0.05), extra.z));
    const bareLeg = isLeg.mul(look.shorts).mul(smoothstep(look.bareBelow.add(0.01), look.bareBelow.sub(0.03), posAttr.y));
    const calf = mix(mix(0.36, 0.1, female), mix(0.1, 0.03, female), smoothstep(0.16, 0.34, posAttr.y));
    const slim = bareArm.mul(0.15).add(bareLeg.mul(calf));
    const { ia, ib, w, 未断 } = 顶点绑定();
    const p = posAttr
      .add(vec3(extra.x, 0.0, extra.y).mul(info.z.sub(1.0).sub(slim)))
      .add(attribute(行人材质契约.顶点属性[4], 'vec3').mul(info.y))
      .add(attribute(行人材质契约.顶点属性[5], 'vec3').mul(hairAmount))
      .mul(未断);
    const qa = pose.element(ia);
    const ta = pose.element(ia.add(1));
    const qb = pose.element(ib);
    const tb = pose.element(ib.add(1));
    return mix(qrot(qa, p).mul(ta.w).add(ta.xyz), qrot(qb, p).mul(tb.w).add(tb.xyz), w);
  })();

  mat.normalNode = Fn(() => {
    const { ia, ib, w } = 顶点绑定();
    const n = attribute(行人材质契约.顶点属性[1], 'vec3');
    return cameraViewMatrix.transformDirection(normalize(mix(qrot(pose.element(ia), n), qrot(pose.element(ib), n), w)));
  })();

  const roughnessVal = mix(
    mix(mix(float(0.86), float(0.55), max(isHand, isHead)), float(0.74), isHairPart),
    float(0.38),
    isShoe.mul(float(1.0).sub(look.sneaker))
  );

  if (!detail) {
    const vFarSurface = varying(
      vertexStage(
        Fn(() => {
          const q = posAttr;
          const skinCol = unpackColor(look.skin);
          const hairCol = unpackColor(look.hair);
          const topCol = unpackColor(look.top);
          const shirtCol = unpackColor(look.shirt);
          const legsCol = unpackColor(look.legs);
          const cuffCol = mix(mix(topCol.mul(0.8), shirtCol, look.isTailored), skinCol, look.isTee);
          const hd = normalize(vec2(q.x, q.z.add(0.01)));
          const hairline = hd.y.mul(0.055).add(1.62).sub(hd.x.mul(hd.x).sub(hd.y.mul(hd.y)).mul(0.005)).add(look.bald.mul(0.3));
          const headCol = mix(skinCol, hairCol, smoothstep(hairline.sub(0.015), hairline.add(0.015), q.y));
          const hairPartCol = mix(hairCol.mul(0.97), skinCol, look.bald.mul(step(q.y, 1.755)));
          const opening = q.y.sub(1.33).mul(0.42);
          const shirtV = smoothstep(1.33, 1.36, q.y)
            .mul(step(abs(q.x), opening.add(0.01)))
            .mul(smoothstep(0.035, 0.075, q.z))
            .mul(look.isTailored);
          const neckLine = mix(1.5, 1.49, max(look.isTailored, max(look.isTee, look.isKnit)));
          const torsoCol = mix(mix(legsCol, mix(topCol, shirtCol, shirtV), step(look.hemY, q.y)), skinCol, step(neckLine, q.y));
          const sleeveCol = mix(topCol, cuffCol, smoothstep(look.cuffStart, look.cuffStart.add(0.03), extraAttr.z));
          const legCol = mix(legsCol, mix(skinCol, look.sockCol, step(q.y, 0.15)), step(q.y, look.bareBelow));
          const shoeCol = mix(unpackColor(look.upper), unpackColor(look.sole), step(q.y, 0.022));
          const farCol = mix(
            mix(
              mix(mix(mix(mix(torsoCol, legCol, isLeg), shoeCol, isShoe), sleeveCol, isArm), skinCol, isHand),
              headCol,
              isHead
            ),
            hairPartCol,
            isHairPart
          );
          const shade = float(1.0)
            .sub(isTorso.mul(smoothstep(0.12, 0.165, abs(q.x)).mul(smoothstep(1.42, 1.32, q.y)).mul(smoothstep(1.12, 1.26, q.y)).mul(0.3)))
            .sub(isTorso.mul(smoothstep(1.565, 1.52, q.y).mul(step(1.49, q.y)).mul(0.25)))
            .sub(isLeg.mul(smoothstep(0.66, 0.9, q.y)).mul(smoothstep(0.01, -0.03, extraAttr.x.mul(sign(q.x)))).mul(0.3));
          return vec4(farCol.mul(shade), roughnessVal);
        })()
      ),
      'vPersonFarSurface'
    );
    mat.colorNode = vFarSurface.xyz;
    mat.roughnessNode = vFarSurface.w;
    return mat;
  }

  const v外观甲 = varying(外观甲, 行人材质契约.外观变元[0]);
  const v外观乙 = varying(外观乙, 行人材质契约.外观变元[1]);
  const v外观丙 = varying(外观丙, 行人材质契约.外观变元[2]);

  const contactShade = (() => {
    const q = posAttr;
    const side = sign(q.x);
    const gx = extraAttr.x.mul(side);
    const torso = float(1.0)
      .sub(smoothstep(0.115, 0.165, abs(q.x)).mul(smoothstep(1.43, 1.33, q.y)).mul(smoothstep(1.1, 1.26, q.y)).mul(0.5))
      .sub(smoothstep(1.565, 1.515, q.y).mul(step(1.49, q.y)).mul(smoothstep(-0.01, 0.03, q.z)).mul(0.45))
      .sub(smoothstep(0.93, 0.85, q.y).mul(0.3))
      .sub(smoothstep(look.hemY.sub(0.045), look.hemY, q.y).mul(step(q.y, look.hemY)).mul(0.3));
    const leg = float(1.0)
      .sub(smoothstep(0.01, -0.035, gx).mul(smoothstep(0.62, 0.9, q.y)).mul(0.5))
      .sub(smoothstep(0.0, -0.035, extraAttr.y).mul(smoothstep(0.06, 0.0, abs(q.y.sub(0.5)))).mul(0.25))
      .sub(smoothstep(0.17, 0.11, q.y).mul(0.25));
    const shoe = smoothstep(0.0, 0.03, q.y).mul(0.4).add(0.6);
    const arm = float(1.0).sub(smoothstep(0.012, -0.03, gx).mul(smoothstep(0.6, 0.05, extraAttr.z)).mul(0.5));
    const front = smoothstep(0.05, 0.075, q.z);
    const head = float(1.0)
      .sub(smoothstep(1.0, 0.35, length(vec2(abs(q.x).sub(0.031).div(0.02), q.y.sub(1.629).div(0.013)))).mul(front).mul(0.4))
      .sub(smoothstep(0.012, 0.0, length(vec2(q.x.mul(0.6), q.y.sub(1.585)))).mul(front).mul(0.3))
      .sub(smoothstep(1.53, 1.5, q.y).mul(0.45))
      .sub(smoothstep(0.072, 0.085, abs(q.x)).mul(smoothstep(0.0, -0.03, q.z)).mul(smoothstep(0.035, 0.0, abs(q.y.sub(1.607)))).mul(0.35));
    return isTorso.mul(torso).add(isLeg.mul(leg)).add(isShoe.mul(shoe)).add(isArm.mul(arm)).add(isHand).add(isHead.mul(head)).add(isHairPart.mul(0.82));
  })();
  const vLocal = varying(vertexStage(vec4(posAttr, contactShade)), 行人材质契约.局部变元[0]);
  const vExtra = varying(vertexStage(vec4(extraAttr, partId)), 行人材质契约.局部变元[1]);
  const fLook = personLookOf(v外观甲, v外观乙, v外观丙);

  const outfit = () => {
    const code = floor(fLook.code.add(0.5));
    const fem = floor(code.div(384.0).add(0.001));
    const c1 = code.sub(fem.mul(384.0));
    const detailCode = floor(c1.div(96.0).add(0.001));
    const c2 = c1.sub(detailCode.mul(96.0));
    const face = floor(c2.div(16.0).add(0.001));
    const glasses = step(2.5, face);
    const low = c2.sub(face.mul(16.0));
    const bottom = floor(low.div(4.0).add(0.001));
    const top = low.sub(bottom.mul(4.0));
    const is = (v, k) => step(abs(v.sub(k)), 0.25);
    return {
      top,
      female: fem,
      isTailored: is(top, TOP.TAILORED),
      isZip: is(top, TOP.ZIP),
      isTee: is(top, TOP.TEE),
      isKnit: is(top, TOP.KNIT),
      isJeans: is(bottom, 1),
      isShorts: is(bottom, 2),
      beard: face.sub(glasses.mul(3.0)),
      glasses,
      hasTie: is(detailCode, 1),
      hasStripes: is(detailCode, 2),
      hasPrint: is(detailCode, 3)
    };
  };

  const q = vLocal.xyz;
  const occlusion = vLocal.w;
  const pId = vExtra.w;
  const along = vExtra.z;
  const gx = vExtra.x;
  const gz = vExtra.y;
  const limbSide = sign(q.x);
  const hemY = fLook.hemY;
  const ndv = clamp(dot(normalView, positionViewDirection), 0.0, 1.0);

  mat.colorNode = Fn(() => {
    const o = outfit();
    const fSkin = max(isPartF(pId, PART.HAND), isPartF(pId, PART.HEAD));
    const fHair = step(PART.HAIR - 0.5, pId);
    const fShoe = isPartF(pId, PART.SHOE);
    const fLeg = isPartF(pId, PART.LEG);
    const fArm = isPartF(pId, PART.ARM);
    const fHead = isPartF(pId, PART.HEAD);
    const colA = unpackColor(select(fHair.greaterThan(0.5), fLook.hair, select(fSkin.greaterThan(0.5), fLook.skin,
      select(fShoe.greaterThan(0.5), fLook.upper, select(fLeg.greaterThan(0.5), fLook.legs, fLook.top))))).toVar();
    const cuffPacked = select(o.isTee.greaterThan(0.5), fLook.skin, select(o.isTailored.greaterThan(0.5), fLook.shirt, fLook.top));
    const plainCuff = fArm.mul(float(1.0).sub(max(o.isTee, o.isTailored)));
    const colB = unpackColor(select(fHair.greaterThan(0.5), fLook.skin, select(fHead.greaterThan(0.5), fLook.hair,
      select(fArm.greaterThan(0.5), cuffPacked, select(fShoe.greaterThan(0.5), fLook.sole,
        select(fLeg.greaterThan(0.5), fLook.skin, fLook.shirt)))))).mul(mix(1.0, 0.8, plainCuff)).toVar();
    const param0 = mix(fLook.sneaker, fLook.bald, max(fHead, fHair));
    const fwY = max(fwidth(q.y), 0.0004).toVar();
    const fine = smoothstep(0.004, 0.0015, fwY).toVar();
    const outCol = vec3(colA).toVar();

    If(pId.lessThan(0.5), () => {
      const chestFront = smoothstep(0.035, 0.075, q.z);
      const topCol = colA.mul(float(1.0).sub(smoothstep(hemY.add(0.035), hemY, q.y).mul(0.12))).toVar();
      const neckLine = float(1.5).toVar();
      const collarTop = float(1.5).toVar();
      const shirtCollar = float(0.0).toVar();
      If(o.isTailored.greaterThan(0.5), () => {
        const opening = q.y.sub(1.33).mul(0.42);
        const vEdge = abs(q.x).sub(opening);
        const shirtV = smoothstep(1.33, 1.35, q.y).mul(smoothstep(0.004, 0.0, vEdge)).mul(chestFront);
        const lapel = smoothstep(0.024, 0.009, abs(vEdge)).mul(smoothstep(1.32, 1.37, q.y)).mul(chestFront).mul(float(1.0).sub(shirtV));
        const collarEdge = smoothstep(0.003, 0.0008, abs(vEdge.add(0.013))).mul(step(1.43, q.y));
        const tieHalf = mix(0.0105, 0.022, smoothstep(1.46, 1.36, q.y));
        const tie = smoothstep(0.0012, -0.0006, abs(q.x).sub(tieHalf)).mul(o.hasTie).mul(step(q.y, 1.478));
        const buttonY = abs(abs(q.y.sub(1.282)).sub(0.04));
        const buttons = smoothstep(0.0065, 0.0045, length(vec2(q.x, buttonY))).mul(step(q.y, 1.33)).mul(chestFront);
        topCol.assign(topCol.mul(float(1.0).sub(lapel.mul(0.25)).sub(buttons.mul(0.55))));
        const shirt = mix(colB.mul(float(1.0).sub(collarEdge.mul(0.3))), unpackColor(fLook.accent).mul(mix(1.0, 0.82, step(1.448, q.y))), tie);
        topCol.assign(mix(topCol, shirt, shirtV));
        neckLine.assign(1.49);
        collarTop.assign(1.512);
        shirtCollar.assign(smoothstep(1.49, 1.494, q.y));
      })
        .ElseIf(o.isZip.greaterThan(0.5), () => {
          const zip = smoothstep(0.006, 0.0025, abs(q.x)).mul(chestFront);
          const collarBand = smoothstep(1.455, 1.48, q.y);
          topCol.assign(topCol.mul(float(1.0).sub(zip.mul(0.4)).sub(collarBand.mul(0.15))));
        })
        .Else(() => {
          neckLine.assign(float(1.492).sub(chestFront.mul(0.02)));
          collarTop.assign(neckLine);
          const crewRib = smoothstep(neckLine.sub(0.016), neckLine.sub(0.012), q.y);
          topCol.assign(topCol.mul(float(1.0).sub(crewRib.mul(0.14))));
          If(o.isKnit.greaterThan(0.5), () => {
            const knitRib = smoothstep(hemY.add(0.05), hemY.add(0.045), q.y);
            const ribLines = mix(float(0.5), wave(atan(q.x, q.z).mul(24.0)), fine);
            topCol.assign(topCol.mul(float(1.0).sub(knitRib.mul(ribLines.mul(0.1).add(0.06)))));
          })
            .ElseIf(o.hasStripes.greaterThan(0.5), () => {
              const stripe = smoothstep(0.45, 0.55, fract(q.y.mul(15.0))).mul(step(q.y, 1.44));
              topCol.assign(mix(topCol, unpackColor(fLook.accent), stripe.mul(0.92)));
            })
            .ElseIf(o.hasPrint.greaterThan(0.5), () => {
              const print = smoothstep(0.003, 0.0, max(abs(q.x).sub(0.06), abs(q.y.sub(1.31)).sub(0.045))).mul(chestFront);
              const ink = mix(float(0.55), smoothstep(0.3, 0.7, wave(q.x.mul(25.0)).mul(wave(q.y.mul(21.0))).mul(1.6)), fine);
              topCol.assign(mix(topCol, unpackColor(fLook.accent).mul(ink.mul(0.35).add(0.75)), print));
            });
        });
      outCol.assign(topCol);

      If(q.y.lessThan(hemY.add(0.005)), () => {
        const trousers = unpackColor(fLook.legs).toVar();
        const fly = smoothstep(0.003, 0.001, abs(q.x.sub(0.012))).mul(smoothstep(0.05, 0.08, q.z)).mul(step(0.87, q.y)).mul(step(q.y, 0.965));
        trousers.assign(trousers.mul(float(1.0).sub(fly.mul(0.25))));
        If(o.isJeans.greaterThan(0.5), () => {
          const pocketEdge = max(abs(abs(q.x).sub(0.08)).sub(0.045), abs(q.y.sub(0.912)).sub(0.042));
          const pocket = smoothstep(0.0028, 0.0008, abs(pocketEdge)).mul(smoothstep(-0.03, -0.06, q.z));
          trousers.assign(trousers.mul(float(1.0).sub(pocket.mul(0.3))));
        });
        If(hemY.greaterThan(0.97), () => {
          const belt = smoothstep(hemY.sub(0.036), hemY.sub(0.032), q.y);
          const buckle = smoothstep(0.02, 0.016, abs(q.x)).mul(smoothstep(0.04, 0.07, q.z)).mul(belt);
          trousers.assign(mix(mix(trousers, color(0x2a1d15), belt), color(0x8f8a80), buckle));
        });
        outCol.assign(mix(trousers, topCol, smoothstep(hemY.sub(0.004), hemY.add(0.004), q.y)));
      });
      If(q.y.greaterThan(neckLine.sub(0.005)), () => {
        const neck = smoothstep(collarTop.sub(0.004), collarTop.add(0.004), q.y);
        outCol.assign(mix(mix(outCol, colB.mul(0.96), shirtCollar), unpackColor(fLook.skin), neck));
      });
    })
      .ElseIf(pId.lessThan(1.5), () => {
        const front = smoothstep(0.0, 0.04, gz);
        const legCol = colA.toVar();
        If(o.isJeans.greaterThan(0.5), () => {
          const fade = front.mul(smoothstep(0.55, 0.7, q.y).mul(smoothstep(0.9, 0.76, q.y)).add(smoothstep(0.06, 0.0, abs(q.y.sub(0.49))).mul(0.6)));
          const seam = smoothstep(0.003, 0.001, abs(gz)).mul(step(0.0, gx.mul(limbSide))).mul(fine);
          legCol.assign(legCol.mul(fade.mul(0.22).add(1.0)));
          legCol.assign(mix(legCol, legCol.mul(color(0xd8a868)).mul(1.6), seam.mul(0.5)));
        }).Else(() => {
          const crease = smoothstep(0.004, 0.0, abs(abs(q.x).sub(HIP_X))).mul(step(0.0, q.z));
          legCol.assign(legCol.mul(float(1.0).sub(crease.mul(0.08))));
        });
        const kneeFolds = smoothstep(0.0, -0.03, gz).mul(smoothstep(0.05, 0.0, abs(q.y.sub(0.5)))).mul(wave(q.y.mul(41.0)));
        legCol.assign(legCol.mul(float(1.0).sub(kneeFolds.mul(0.1))));
        If(o.isShorts.greaterThan(0.5), () => {
          const bareBelow = fLook.bareBelow;
          const bare = smoothstep(bareBelow.add(0.003), bareBelow.sub(0.003), q.y);
          const hemBand = smoothstep(bareBelow, bareBelow.add(0.004), q.y).mul(smoothstep(bareBelow.add(0.022), bareBelow.add(0.018), q.y));
          const sock = smoothstep(0.152, 0.146, q.y);
          const knee = smoothstep(0.035, 0.0, abs(q.y.sub(0.5))).mul(front);
          const bareCol = mix(colB.mul(float(1.0).sub(knee.mul(0.08))), fLook.sockCol, sock);
          outCol.assign(mix(legCol.mul(float(1.0).sub(hemBand.mul(0.18))), bareCol, bare));
        }).Else(() => {
          const breakFolds = smoothstep(0.26, 0.2, q.y).mul(wave(q.y.mul(27.0).add(gx.mul(9.5))));
          outCol.assign(legCol.mul(float(1.0).sub(breakFolds.mul(0.09))));
        });
      })
      .ElseIf(pId.lessThan(2.5), () => {
        const isSneaker = param0;
        const sole = smoothstep(0.024, 0.016, q.y);
        const laces = smoothstep(0.6, 0.75, fract(q.z.mul(80.0)))
          .mul(step(abs(abs(q.x).sub(HIP_X)), 0.016))
          .mul(step(0.0, q.z))
          .mul(step(q.z, 0.09))
          .mul(step(0.075, q.y))
          .mul(isSneaker);
        outCol.assign(mix(mix(colA, colB, sole), color(0xb8b4aa), laces.mul(0.6)));
      })
      .ElseIf(pId.lessThan(3.5), () => {
        const cuffStart = fLook.cuffStart;
        const cuff = smoothstep(cuffStart, cuffStart.add(0.015), along);
        const teeHem = smoothstep(cuffStart.sub(0.03), cuffStart.sub(0.025), along).mul(float(1.0).sub(cuff)).mul(o.isTee);
        const ribCuff = smoothstep(0.86, 0.87, along).mul(o.isKnit);
        const elbow = smoothstep(0.0, 0.03, gz).mul(smoothstep(0.08, 0.0, abs(along.sub(0.56))));
        const folds = elbow.mul(wave(along.mul(24.0))).mul(float(1.0).sub(o.isTee));
        const sleeve = colA.mul(float(1.0).sub(teeHem.mul(0.16)).sub(ribCuff.mul(0.12)).sub(folds.mul(0.12)));
        outCol.assign(mix(sleeve, colB, cuff));
      })
      .ElseIf(pId.greaterThan(5.5), () => {
        const isLong = step(PART.LONG_HAIR - 0.5, pId);
        const az = atan(q.x, q.z.add(mix(0.012, 0.03, isLong)));
        const strands = wave(az.mul(11.0).add(wave(az.mul(1.4)).mul(0.25))).mul(2.0).sub(1.0);
        const clumps = wave(az.mul(2.1).add(q.y.mul(5.6))).mul(2.0).sub(1.0);
        const hairShade = mix(float(0.0), strands, fine).mul(0.06).add(clumps.mul(0.07)).add(0.97);
        outCol.assign(mix(colA.mul(hairShade), colB, param0.mul(step(q.y, 1.755))));
      })
      .ElseIf(pId.greaterThan(4.5), () => {
        const hd = normalize(vec2(q.x, q.z.add(0.01)));
        const hairline = hd.y.mul(0.055).add(1.62).sub(hd.x.mul(hd.x).sub(hd.y.mul(hd.y)).mul(0.005)).add(param0.mul(0.3));
        const hairMask = smoothstep(hairline.sub(0.004), hairline.add(0.004), q.y);
        const skinCol = colA.toVar();
        const beardCol = colB.mul(0.85);
        If(q.z.greaterThan(0.035), () => {
          const front = smoothstep(0.05, 0.075, q.z);
          const ex = abs(q.x).sub(0.031);
          const ey = q.y.sub(1.627);
          const eyeR = length(vec2(ex.div(0.0122), ey.add(ex.mul(ex).mul(4.0)).div(0.0056)));
          const eyeOpen = smoothstep(1.0, 0.82, eyeR).mul(front);
          const iris = smoothstep(0.0056, 0.0044, length(vec2(ex.add(0.001), ey))).mul(eyeOpen);
          const lash = smoothstep(1.4, 1.02, eyeR).mul(float(1.0).sub(eyeOpen)).mul(smoothstep(-0.002, 0.0015, ey)).mul(front);
          const bx = ex.add(0.002).div(0.018);
          const browY = float(1.6455).add(float(0.0032).mul(float(1.0).sub(bx.mul(bx))));
          const brow = smoothstep(mix(0.0034, 0.0022, o.female), mix(0.0012, 0.0008, o.female), abs(q.y.sub(browY)))
            .mul(smoothstep(0.021, 0.015, abs(ex.add(0.002))))
            .mul(front);
          const nostril = smoothstep(0.0042, 0.0022, length(vec2(abs(q.x).sub(0.0085), q.y.sub(1.5865).mul(1.4)))).mul(front);
          const mx = abs(q.x).div(0.0215);
          const curve = max(float(1.0).sub(mx.mul(mx)), 0.2);
          const dy = q.y.sub(1.549);
          const below = float(1.549).sub(q.y);
          const upperLip = smoothstep(0.0, 0.001, dy).mul(smoothstep(0.006, 0.004, dy.div(curve)));
          const lowerLip = smoothstep(0.0, 0.001, below).mul(smoothstep(0.008, 0.0055, below.div(curve)));
          const lips = max(upperLip.mul(0.9), lowerLip).mul(smoothstep(1.0, 0.8, mx)).mul(front);
          const mouthLine = smoothstep(0.0013, 0.0003, abs(dy)).mul(smoothstep(1.0, 0.85, mx)).mul(front);
          const cheek = smoothstep(0.024, 0.0, length(vec2(abs(q.x).sub(0.047), q.y.sub(1.586))));
          skinCol.assign(skinCol.mul(mix(vec3(1.0), vec3(1.08, 0.9, 0.88), cheek.mul(0.6))));
          skinCol.assign(mix(skinCol, skinCol.mul(vec3(0.92, 0.62, 0.6)), lips.mul(mix(0.65, 0.9, o.female))));
          skinCol.assign(skinCol.mul(float(1.0).sub(nostril.mul(0.55)).sub(mouthLine.mul(0.45))));
          If(o.beard.greaterThan(0.5), () => {
            const jaw = smoothstep(1.594, 1.575, q.y).mul(float(1.0).sub(lips));
            const moustache = smoothstep(1.553, 1.556, q.y).mul(smoothstep(1.57, 1.566, q.y)).mul(smoothstep(0.026, 0.02, abs(q.x))).mul(front);
            const grain = mix(float(0.5), wave(atan(q.x, q.z).mul(14.0).add(q.y.mul(22.0))), fine);
            const amount = max(jaw, moustache).mul(float(1.0).sub(eyeOpen)).mul(mix(float(0.3), grain.mul(0.12).add(0.86), step(1.5, o.beard)));
            skinCol.assign(mix(skinCol, beardCol, amount));
          });
          const eyes = mix(mix(skinCol, color(0xcfc6b9), eyeOpen.mul(0.85)), fLook.eyeCol, iris);
          skinCol.assign(mix(mix(eyes, color(0x1c1512), lash.mul(0.7)), colB.mul(0.55), brow.mul(0.85)));
          If(o.glasses.greaterThan(0.5), () => {
            const lens = smoothstep(0.0015, 0.0, max(abs(ex.add(0.001)).sub(0.019), abs(ey.add(0.001)).sub(0.011))).mul(smoothstep(0.045, 0.065, q.z));
            const bridge = smoothstep(0.0022, 0.0012, abs(q.y.sub(1.632))).mul(step(abs(q.x), 0.014)).mul(front);
            skinCol.assign(mix(skinCol, color(0x0c0d0f), max(lens, bridge)));
          });
        }).Else(() => {
          const ear = smoothstep(0.075, 0.085, abs(q.x)).mul(smoothstep(0.04, 0.02, abs(q.y.sub(1.607))));
          skinCol.assign(skinCol.mul(mix(vec3(1.0), vec3(1.08, 0.9, 0.88), ear.mul(0.6))));
          If(o.beard.greaterThan(0.5), () => {
            const jaw = smoothstep(1.594, 1.575, q.y).mul(smoothstep(-0.035, -0.005, q.z));
            const sideburn = smoothstep(0.066, 0.074, abs(q.x)).mul(smoothstep(1.625, 1.615, q.y)).mul(smoothstep(-0.03, -0.012, q.z));
            skinCol.assign(mix(skinCol, beardCol, max(jaw, sideburn).mul(mix(0.3, 0.9, step(1.5, o.beard)))));
          });
          If(o.glasses.greaterThan(0.5), () => {
            const temple = smoothstep(0.0024, 0.0014, abs(q.y.sub(1.633))).mul(smoothstep(0.05, 0.06, abs(q.x))).mul(smoothstep(-0.05, -0.03, q.z));
            skinCol.assign(mix(skinCol, color(0x0c0d0f), temple));
          });
        });
        outCol.assign(mix(skinCol, colB, hairMask));
      });

    const cloth = float(1.0).sub(max(fSkin, fHair));
    const grazing = float(1.0).sub(ndv);
    const sheen = grazing.mul(grazing).mul(grazing).mul(0.28).mul(cloth);
    const warm = mix(vec3(1.0), vec3(1.07, 0.97, 0.9), fSkin);
    return outCol.mul(warm).mul(sheen.add(1.0)).mul(occlusion.mul(0.45).add(0.55));
  })();

  mat.aoNode = occlusion;
  const fragSkin = max(isPartF(pId, PART.HAND), isPartF(pId, PART.HEAD));
  mat.roughnessNode = mix(
    mix(mix(float(0.86), float(0.55), fragSkin), float(0.74), step(PART.HAIR - 0.5, pId)),
    float(0.38),
    isPartF(pId, PART.SHOE).mul(float(1.0).sub(fLook.sneaker))
  );

  return mat;
}


class 行人群 {
  constructor(maxCount, { farDistance = 行人LOD距离阈值米.中景, castShadow = true } = {}) {
    this.farDistance = farDistance;
    this.updates = 0;
    const levels = Number.isFinite(farDistance) ? [1, 0] : [1];
    this.lods = levels.map((detail) => {
      const pose = attributeArray(maxCount * STRIDE, 'vec4').toReadOnly();
      const mesh = new THREE.Mesh(构建行人几何体(detail), 创建行人材质(pose, detail));
      mesh.userData.外观缓冲 = pose.value;
      mesh.userData.实例步长 = STRIDE;
      mesh.name = detail ? 'PeopleNear' : 'PeopleFar';
      mesh.count = 1; 
      mesh.frustumCulled = false;
      mesh.castShadow = Boolean(castShadow && detail > 0);
      mesh.receiveShadow = true;
      mesh.matrixAutoUpdate = false;
      return { pose, mesh, count: 0, max: maxCount, hasZero: true };
    });
    this.meshes = this.lods.map((l) => l.mesh);
  }

  begin() {
    for (const l of this.lods) l.count = 0;
  }

  add(rig, distance = 0) {
    const l = this.lods.length > 1 && distance > this.farDistance ? this.lods[1] : this.lods[0];
    if (l.count >= l.max) return;
    l.pose.value.array.set(rig.pose, l.count * STRIDE * 4);
    l.count++;
  }

  end() {
    const hideEmpty = ++this.updates > 2;
    for (const l of this.lods) {
      if (l.count === 0) {
        if (!hideEmpty) {
          if (!l.hasZero) {
            const attr = l.pose.value;
            attr.array.fill(0, 0, STRIDE * 4);
            attr.clearUpdateRanges();
            attr.addUpdateRange(0, STRIDE * 4);
            attr.needsUpdate = true;
            l.hasZero = true;
          }
          l.mesh.count = 1;
          l.mesh.visible = true;
        } else {
          l.mesh.count = 0;
          l.mesh.visible = false;
        }
        continue;
      }
      l.hasZero = false;
      l.mesh.count = l.count;
      l.mesh.visible = true;
      const attr = l.pose.value;
      attr.clearUpdateRanges();
      attr.addUpdateRange(0, l.count * STRIDE * 4);
      attr.needsUpdate = true;
    }
  }
}

const GAIT = {
  dutyWalk: 0.6, 
  dutyRun: 0.35, 
  minCadence: 1.05, 
  startCadence: 0.74,
  turnRate: 3.4, 
  walkTurnRate: 7, 
  spread: 0.074, 
  toeOut: 0.08,
  heelStrike: -0.28, 
  toeOffWalk: 0.72,
  toeOffRun: 0.98,
  heelRoll: 0.14, 
  heelOffWalk: 0.44,
  heelOffRun: 0.34,
  landLeadWalk: 0.36, 
  landLeadRun: 0.35,
  bob: 0.025, 
  maxDrop: 0.12, 
  armLag: 0.06, 
  turnQuicken: 0.4,
  turnShorten: 0.45,
  footGap: 0.1, 
  maxBank: 0.1
};
const IDLE = { shift: 0.045, roll: 0.055, drop: 0.008, minHold: 3.5, maxHold: 11 };
const HEEL = new THREE.Vector3(0, -ANKLE_H, -0.07); 
const TOE_JOINT = new THREE.Vector3(0, 0.02 - ANKLE_H, 0.135);

const wrap = (a) => a - Math.round(a / (Math.PI * 2)) * Math.PI * 2;
const clamp01 = (x) => (x < 0 ? 0 : x > 1 ? 1 : x);
const clampAbs = (x, m) => (x < -m ? -m : x > m ? m : x);
const smooth = (e0, e1, x) => {
  const t = clamp01((x - e0) / (e1 - e0));
  return t * t * (3 - 2 * t);
};
const lerp = (a, b, t) => a + (b - a) * t;
const ease = (dt, tau) => 1 - Math.exp(-dt / tau); 
let _easeDt = -1;
let _e03 = 0, _e045 = 0, _e07 = 0, _e10 = 0, _e12 = 0, _e15 = 0, _e22 = 0, _e35 = 0;
function syncEase(dt) {
  if (dt === _easeDt) return;
  _easeDt = dt;
  _e03 = ease(dt, 0.03);
  _e045 = ease(dt, 0.045);
  _e07 = ease(dt, GAIT.armLag);
  _e10 = ease(dt, 0.1);
  _e12 = ease(dt, 0.12);
  _e15 = ease(dt, 0.15);
  _e22 = ease(dt, 0.22);
  _e35 = ease(dt, 0.35);
}
const smin = (a, b, k) => {
  const h = Math.max(k - Math.abs(a - b), 0) / k;
  return Math.min(a, b) - h * h * k * 0.25;
};
const reachTop = (ax, ay, az, hx, hz, reach) => {
  const dx = ax - hx;
  const dz = az - hz;
  return ay + Math.sqrt(Math.max(0, reach * reach - (dx * dx + dz * dz)));
};

const _q = new THREE.Quaternion();
const _q2 = new THREE.Quaternion();
const _qa = new THREE.Quaternion();
const _qPelvis = new THREE.Quaternion();
const _qChest = new THREE.Quaternion();
const _qUpper = new THREE.Quaternion();
const _qRoot = new THREE.Quaternion();
const _v = new THREE.Vector3();
const _v2 = new THREE.Vector3();
const _dir = new THREE.Vector3();
const _pelvis = new THREE.Vector3();
const _chest = new THREE.Vector3();
const _shoulder = new THREE.Vector3();
const _hip = new THREE.Vector3();
const _knee = new THREE.Vector3();
const _ankle = new THREE.Vector3();
const _target = new THREE.Vector3();
const _pole = new THREE.Vector3();
const _bend = new THREE.Vector3();
const _front = new THREE.Vector3();
const _fwd = new THREE.Vector3();
const _bx = new THREE.Vector3();
const _by = new THREE.Vector3();
const _bz = new THREE.Vector3();
const _ux = new THREE.Vector3();
const _m = new THREE.Matrix4();
const _rootPos = new THREE.Vector3();
const _ra = new THREE.Vector3();
const _rb = new THREE.Vector3();
const _rc = new THREE.Vector3();
const _rd = new THREE.Vector3();
const AX = new THREE.Vector3(1, 0, 0);
const AY = new THREE.Vector3(0, 1, 0);
const AZ = new THREE.Vector3(0, 0, 1);
const qX = (out, a) => out.setFromAxisAngle(AX, a);
const qY = (out, a) => out.setFromAxisAngle(AY, a);
const qZ = (out, a) => out.setFromAxisAngle(AZ, a);

function makeFoot(side) {
  return {
    side,
    swing: false,
    px: 0, py: 0, pz: 0, yaw: 0,
    ax: 0, ay: 0, az: 0, pitch: 0, toe: 0, swingYaw: 0, contact: 1, stance: 0,
    w: 0, w0: 0, lx: 0, ly: 0, lz: 0, rx: 0, ry: 0, rz: 0, lyaw: 0, lpitch: 0, ltoe: 0, lground: 0,
    tx: 0, ty: 0, tz: 0, tyaw: 0, ex: 0, ey: 0, ez: 0
  };
}

function ankleAt(px, py, pz, yaw, pitch, pivot, s, out) {
  const pyl = pivot.y * s;
  const pzl = pivot.z * s;
  const cp = Math.cos(pitch);
  const sp = Math.sin(pitch);
  const forward = pzl - pyl * sp - pzl * cp;
  return out.set(px + Math.sin(yaw) * forward, py + pyl + ANKLE_H * s - pyl * cp + pzl * sp, pz + Math.cos(yaw) * forward);
}

export const 行人站姿骨盆高 = PELVIS_Y;
export const 姿态槽位 = 13;
const 姿态弧度 = Math.PI / 180;
const 姿态骨槽 = Object.freeze({
  Hips: 0, Spine: 1, Chest: 1, Neck: 2, Head: 2,
  UpperArm_L: 3, LowerArm_L: 4, Hand_L: 4,
  UpperArm_R: 5, LowerArm_R: 6, Hand_R: 6,
  UpperLeg_L: 7, LowerLeg_L: 8, Foot_L: 9,
  UpperLeg_R: 10, LowerLeg_R: 11, Foot_R: 12
});
const 姿态轴序 = Object.freeze({ 前后: 0, 侧向: 1, 扭转: 2 });
const 姿态采样缓冲 = new Float32Array(姿态槽位 * 3);
const _挂点甲 = new THREE.Vector3();
const _挂点乙 = new THREE.Vector3();

function 累加姿态项(目标, 项, 权) {
  if (!Array.isArray(项)) return;
  for (let i = 0; i < 项.length; i++) {
    const 条 = 项[i];
    if (!条) continue;
    const 槽 = 姿态骨槽[条[0]];
    if (槽 === undefined) continue;
    const 轴 = 姿态轴序[条[1]];
    if (轴 === undefined) continue;
    const 度 = Number(条[2]);
    if (!Number.isFinite(度)) continue;
    目标[槽 * 3 + 轴] += 度 * 权;
  }
}

export function 程序化时长秒(片段) {
  const 定义 = 程序化动作定义[片段];
  const 秒 = Number(定义?.时长);
  return Number.isFinite(秒) && 秒 > 0 ? 秒 : 0;
}

export function 采样程序化姿态(片段, 相位, 目标 = 姿态采样缓冲) {
  const 定义 = 程序化动作定义[片段];
  const 关键帧 = 定义?.关键帧;
  if (!Array.isArray(关键帧) || 关键帧.length < 2) return null;
  目标.fill(0);
  const 比 = clamp01(Number.isFinite(相位) ? 相位 : 0);
  let 帧 = 0;
  while (帧 < 关键帧.length - 2 && 比 > 关键帧[帧 + 1].时刻) 帧 += 1;
  const 甲 = 关键帧[帧];
  const 乙 = 关键帧[帧 + 1];
  const 跨 = Math.max(1e-6, 乙.时刻 - 甲.时刻);
  const 权 = clamp01((比 - 甲.时刻) / 跨);
  const 平滑 = 权 * 权 * (3 - 2 * 权);
  累加姿态项(目标, 甲.项, 1 - 平滑);
  累加姿态项(目标, 乙.项, 平滑);
  for (let i = 0; i < 目标.length; i++) 目标[i] *= 姿态弧度;
  return 目标;
}

const 前后 = '前后';
const 侧向 = '侧向';
const 扭转 = '扭转';
const 手势关键 = (时刻, ...项) => ({ 时刻, 项 });
const 手势定义 = Object.freeze({
  嘀咕: { 时长: 1.2, 关键帧: [
    手势关键(0, ['Head', 扭转, 0], ['Chest', 扭转, 0], ['UpperArm_R', 前后, 0], ['LowerArm_R', 前后, 0]),
    手势关键(0.25, ['Head', 扭转, 22], ['Head', 前后, 6], ['Chest', 扭转, 8], ['UpperArm_R', 前后, -38], ['LowerArm_R', 前后, -62]),
    手势关键(0.55, ['Head', 扭转, -16], ['Head', 前后, 4], ['Chest', 扭转, -4], ['UpperArm_R', 前后, -30], ['LowerArm_R', 前后, -70]),
    手势关键(0.8, ['Head', 扭转, 10], ['Chest', 扭转, 3], ['UpperArm_R', 前后, -18], ['LowerArm_R', 前后, -40]),
    手势关键(1, ['Head', 扭转, 0], ['Chest', 扭转, 0], ['UpperArm_R', 前后, 0], ['LowerArm_R', 前后, 0])
  ] },
  回嘴: { 时长: 1.6, 关键帧: [
    手势关键(0, ['Spine', 前后, 0], ['Chest', 扭转, 0], ['UpperArm_R', 前后, -20], ['LowerArm_R', 前后, -30]),
    手势关键(0.22, ['Spine', 前后, 6], ['Chest', 扭转, -12], ['Head', 前后, -8], ['UpperArm_R', 前后, -96], ['UpperArm_R', 侧向, -6], ['LowerArm_R', 前后, -8]),
    手势关键(0.45, ['Spine', 前后, 2], ['Chest', 扭转, -4], ['Head', 前后, -4], ['UpperArm_R', 前后, -74], ['LowerArm_R', 前后, -34]),
    手势关键(0.68, ['Spine', 前后, 7], ['Chest', 扭转, -14], ['Head', 前后, -9], ['UpperArm_R', 前后, -100], ['UpperArm_R', 侧向, -8], ['LowerArm_R', 前后, -6]),
    手势关键(1, ['Spine', 前后, 0], ['Chest', 扭转, 0], ['Head', 前后, 0], ['UpperArm_R', 前后, -20], ['LowerArm_R', 前后, -30])
  ] },
  竖中指: { 时长: 1.8, 关键帧: [
    手势关键(0, ['UpperArm_R', 前后, -16], ['LowerArm_R', 前后, -22]),
    手势关键(0.2, ['Chest', 扭转, -6], ['Head', 前后, -6], ['UpperArm_R', 前后, -72], ['UpperArm_R', 侧向, -28], ['LowerArm_R', 前后, -96]),
    手势关键(0.55, ['Chest', 扭转, -8], ['Head', 前后, -8], ['UpperArm_R', 前后, -78], ['UpperArm_R', 侧向, -34], ['LowerArm_R', 前后, -102]),
    手势关键(0.8, ['Chest', 扭转, -4], ['Head', 前后, -4], ['UpperArm_R', 前后, -60], ['UpperArm_R', 侧向, -20], ['LowerArm_R', 前后, -70]),
    手势关键(1, ['UpperArm_R', 前后, -16], ['LowerArm_R', 前后, -22])
  ] },
  叫同伴: { 时长: 1.4, 关键帧: [
    手势关键(0, ['UpperArm_R', 前后, -20], ['LowerArm_R', 前后, -24]),
    手势关键(0.25, ['Chest', 扭转, 14], ['Head', 扭转, 20], ['UpperArm_R', 前后, -140], ['UpperArm_R', 侧向, 12], ['LowerArm_R', 前后, -24]),
    手势关键(0.55, ['Chest', 扭转, -10], ['Head', 扭转, -18], ['UpperArm_R', 前后, -128], ['UpperArm_R', 侧向, -26], ['LowerArm_R', 前后, -48]),
    手势关键(0.8, ['Chest', 扭转, 6], ['Head', 扭转, 10], ['UpperArm_R', 前后, -136], ['UpperArm_R', 侧向, 6], ['LowerArm_R', 前后, -30]),
    手势关键(1, ['UpperArm_R', 前后, -20], ['LowerArm_R', 前后, -24])
  ] }
});
const 手势采样缓冲 = new Float32Array(姿态槽位 * 3);

export function 是行人手势(名) {
  return typeof 名 === 'string' && Object.hasOwn(手势定义, 名);
}

export function 手势时长秒(名) {
  const 定义 = 手势定义[名];
  const 秒 = Number(定义?.时长);
  return Number.isFinite(秒) && 秒 > 0 ? 秒 : 0;
}

export function 采样手势姿态(名, 相位, 目标 = 手势采样缓冲) {
  const 关键帧 = 手势定义[名]?.关键帧;
  if (!Array.isArray(关键帧) || 关键帧.length < 2) return null;
  目标.fill(0);
  const 比 = clamp01(Number.isFinite(相位) ? 相位 : 0);
  let 帧 = 0;
  while (帧 < 关键帧.length - 2 && 比 > 关键帧[帧 + 1].时刻) 帧 += 1;
  const 甲 = 关键帧[帧];
  const 乙 = 关键帧[帧 + 1];
  const 跨 = Math.max(1e-6, 乙.时刻 - 甲.时刻);
  const 权 = clamp01((比 - 甲.时刻) / 跨);
  const 平滑 = 权 * 权 * (3 - 2 * 权);
  累加姿态项(目标, 甲.项, 1 - 平滑);
  累加姿态项(目标, 乙.项, 平滑);
  for (let i = 0; i < 目标.length; i++) 目标[i] *= 姿态弧度;
  return 目标;
}

const 人行道地面高米 = 0.22;
const 落点地面高 = (x, z) => (取街块(x, z) ? 人行道地面高米 : 0);
const 被拽高度表 = [0, 0.55, 0.22, 0.63, 0.5, 0.56, 0.78, 0.48, 1, 0.5];
export function 被拽骨盆高(相位) {
  const 比 = clamp01(Number.isFinite(相位) ? 相位 : 0);
  for (let i = 0; i < 被拽高度表.length - 2; i += 2) {
    const 甲 = 被拽高度表[i];
    const 乙 = 被拽高度表[i + 2];
    if (比 > 乙) continue;
    const 权 = 乙 > 甲 ? (比 - 甲) / (乙 - 甲) : 1;
    return lerp(被拽高度表[i + 1], 被拽高度表[i + 3], clamp01(权));
  }
  return 被拽高度表[被拽高度表.length - 1];
}

const 司机姿态上限 = 街面叙事参数.司机上限;
const 司机姿态表 = new Map();
export const 司机姿态挂点名 = '__leonida司机姿态';
export const 司机姿态挂点 = {
  数: 0, 目标id: '', 片段: '', 阶段: '', 相位: 0, x: 0, z: 0, 骨盆高: 0, 头前后偏移: 0, 头高: 0
};
if (typeof globalThis !== 'undefined') globalThis[司机姿态挂点名] = 司机姿态挂点;
const 取毫秒 = () => (typeof performance === 'undefined' ? Date.now() : performance.now());
const 取有数 = (值, 兜底) => (Number.isFinite(Number(值)) ? Number(值) : 兜底);
const 是平面点 = 值 => Boolean(值) && Number.isFinite(Number(值.x)) && Number.isFinite(Number(值.z));

export function 司机姿态请求时段(条目) {
  if (!条目) return 0;
  return 取有数(条目.起手毫秒, 0) + 取有数(条目.时长毫秒, 0);
}

export function 登记司机姿态(输入) {
  if (!输入 || typeof 输入 !== 'object') return null;
  const 目标id = typeof 输入.目标id === 'string' ? 输入.目标id : '';
  if (!目标id) return null;
  if (!是平面点(输入.落点)) return null;
  const 落点 = { x: Number(输入.落点.x), z: Number(输入.落点.z) };
  const 起点 = 是平面点(输入.起点) ? { x: Number(输入.起点.x), z: Number(输入.起点.z) } : { ...落点 };
  const 片段 = typeof 输入.片段 === 'string' && 输入.片段 ? 输入.片段 : 'draggedOut';
  const 时长毫秒 = Math.max(1, 取有数(输入.时长毫秒, 程序化时长秒(片段) * 1000));
  const 条目 = {
    目标id, 片段, 时长毫秒,
    起手毫秒: 取有数(输入.起手毫秒, 取毫秒()),
    起点X: 起点.x, 起点Z: 起点.z, 落点X: 落点.x, 落点Z: 落点.z
  };
  if (!司机姿态表.has(目标id) && 司机姿态表.size >= 司机姿态上限) {
    const 最旧 = 司机姿态表.keys().next().value;
    if (最旧 !== undefined) 司机姿态表.delete(最旧);
  }
  司机姿态表.set(目标id, 条目);
  司机姿态挂点.数 = 司机姿态表.size;
  return 条目;
}

export function 取司机姿态(目标id) {
  return typeof 目标id === 'string' && 目标id ? 司机姿态表.get(目标id) ?? null : null;
}

export function 清除司机姿态(目标id) {
  const 有 = 司机姿态表.delete(目标id);
  司机姿态挂点.数 = 司机姿态表.size;
  return 有;
}

export function 司机姿态数() {
  return 司机姿态表.size;
}

export function 清理过期司机姿态(现在 = 取毫秒()) {
  if (司机姿态表.size === 0) return 0;
  let 清 = 0;
  const 寿命毫秒 = 仰卧起身时序.duration * 1000 + 1000;
  for (const [编号, 条目] of 司机姿态表) {
    if (现在 - 条目.起手毫秒 <= 条目.时长毫秒 + 寿命毫秒) continue;
    司机姿态表.delete(编号);
    清 += 1;
  }
  if (清 > 0) 司机姿态挂点.数 = 司机姿态表.size;
  return 清;
}

export function 清空司机姿态() {
  司机姿态表.clear();
  司机姿态挂点.数 = 0;
}

function 发布司机姿态挂点(目标id, 片段, 阶段, 相位, x, z, 骨盆高, 骨架) {
  const 挂点 = 司机姿态挂点;
  挂点.数 = 司机姿态表.size;
  挂点.目标id = 目标id;
  挂点.片段 = 片段;
  挂点.阶段 = 阶段;
  挂点.相位 = 相位;
  挂点.x = x;
  挂点.z = z;
  挂点.骨盆高 = 骨盆高;
  if (骨架) {
    骨架.骨世界位置(BONE.PELVIS, _挂点甲);
    骨架.骨世界位置(BONE.HEAD, _挂点乙);
    挂点.头前后偏移 = _挂点乙.z - _挂点甲.z;
    挂点.头高 = _挂点乙.y - _挂点甲.y;
  }
}

class 行人骨架 {
  constructor({ seed = 0, scale = 1, female = false, girth = 1, hair = 0.2, armSwing = 1, stride = 1 } = {}) {
    this.seed = seed;
    this.s = scale;
    this.female = female ? 1 : 0;
    this.girth = girth;
    this.armSwing = armSwing;
    this.stride = stride;
    this.bind = BIND[this.female];
    this.placed = false;
    this.x = 0;
    this.z = 0;
    this.yaw = 0;
    this.vx = 0;
    this.vz = 0;
    this.tvx = 0; 
    this.tvz = 0;
    this.speed = 0;
    this.gait = 0; 
    this.run = 0;
    this.sprint = 0;
    this.phase = 0; 
    this.pelvisY = 0;
    this.basePelvisY = 0;
    this.standY = 0; 
    this.pelvisYaw = 0;
    this.pelvisRoll = 0;
    this.pelvisTilt = 0.035;
    this.sway = 0; 
    this.spreadF = 0; 
    this.thighSplit = 0; 
    this.arm = 0; 
    this.yawRate = 0; 
    this.back = 0; 
    this.wasAirborne = false;
    this.airBlend = 0; 
    this.prevAir = 0;
    this.airVel = 0; 
    this.airPelvisOff = 0; 
    this.jumpPrep = 0; 
    this.jumpLead = 1; 
    this.landDrop = 0; 
    this.landVel = 0;
    this.landRoll = 0; 
    this.headTurn = 0; 
    this.注视偏航 = 0;
    this.注视激活 = false;
    this.bank = 0; 
    this.lean = 0; 
    this.leanTarget = 0;
    this.leanCount = 0;
    this.time = seed * 7.3;
    this.leanAt = this.time + IDLE.minHold * 伪随机(seed + 0.5);
    this.posed = false; 
    this.feet = [makeFoot(1), makeFoot(-1)];
    this.pose = new Float32Array(STRIDE * 4);
    this.pose.set(personAppearance(seed, this.female), APPEARANCE * 4);
    this.pose.set([seed, this.female, girth, hair], (STRIDE - 1) * 4);
  }

  断肢(码) {
    this.pose[断肢槽 * 4] = Number.isFinite(码) ? 码 : 断肢码.无;
  }

  肢体颜色(肢体) {
    const 包 = this.pose[(APPEARANCE + (肢体 === '头' ? 0 : 2)) * 4];
    const 线 = (值) => Math.pow(值 / 255, 2);
    return new THREE.Color(线(包 % 256), 线(Math.floor(包 / 256) % 256), 线(Math.floor(包 / 65536) % 256));
  }

  get legLength() {
    return (THIGH + SHIN) * this.s;
  }

  standingHeight(y) {
    return y + ANKLE_H * this.s + this.legLength * 0.997 + (PELVIS_Y - HIP_Y) * this.s;
  }

  reset(x, z, yaw, ground, owner = null) {
    this.x = x;
    this.z = z;
    this.yaw = yaw;
    this.vx = this.vz = this.tvx = this.tvz = this.speed = 0;
    this.gait = this.run = this.sprint = this.sway = 0;
    this.wasAirborne = false;
    this.yawRate = this.back = this.airBlend = this.prevAir = this.airVel = this.airPelvisOff = this.jumpPrep = 0;
    this.landDrop = this.landVel = this.landRoll = 0;
    this.jumpLead = 1;
    this.pelvisYaw = this.pelvisRoll = this.spreadF = this.thighSplit = this.arm = this.headTurn = this.bank = this.lean = 0;
    this.pelvisTilt = 0.025;
    this.posed = false;
    this.phase = 0;
    for (const foot of this.feet) {
      this.restPoint(foot, x, z, yaw, _v);
      foot.px = _v.x;
      foot.pz = _v.z;
      foot.py = ground(owner, _v.x, _v.z);
      foot.yaw = foot.swingYaw = yaw + foot.side * GAIT.toeOut;
      foot.swing = false;
      foot.w = foot.w0 = foot.pitch = foot.toe = foot.stance = 0;
      foot.contact = 1;
      this.plant(foot, 0, HEEL);
      foot.rx = foot.ax - x;
      foot.ry = foot.ay - foot.py;
      foot.rz = foot.az - z;
    }
    this.pelvisY = this.basePelvisY = this.standY = this.standingHeight((this.feet[0].py + this.feet[1].py) * 0.5);
    this.placed = true;
    this.solve();
  }

  restPoint(foot, x, z, yaw, out) {
    const d = foot.side * GAIT.spread * this.s;
    return out.set(x + Math.cos(yaw) * d, 0, z - Math.sin(yaw) * d);
  }

  plant(foot, pitch, pivot) {
    ankleAt(foot.px, foot.py, foot.pz, foot.yaw, pitch, pivot, this.s, _v);
    foot.ax = _v.x;
    foot.ay = _v.y;
    foot.az = _v.z;
    foot.pitch = pitch;
  }

  update(dt, x, z, heading, ground, owner = null, air = 0, updatePose = true) {
    const dx = x - this.x;
    const dz = z - this.z;
    if (!this.placed || dx * dx + dz * dz > 9) {
      this.reset(x, z, heading, ground, owner);
      return;
    }
    dt = Math.min(Math.max(dt, 1e-4), 0.1);
    this.time += dt;
    if (this.posed) {
      this.reset(x, z, this.yaw, ground, owner);
      return;
    }

    syncEase(dt);
    const rvx = (x - this.x) / dt;
    const rvz = (z - this.z) / dt;
    this.vx += (rvx - this.vx) * _e10;
    this.vz += (rvz - this.vz) * _e10;
    this.tvx += (rvx - this.tvx) * _e03;
    this.tvz += (rvz - this.tvz) * _e03;
    this.x = x;
    this.z = z;
    const speed = (this.speed = Math.sqrt(this.vx * this.vx + this.vz * this.vz));
    const yawErr = wrap(heading - this.yaw);
    const yawStep = clampAbs(yawErr, lerp(GAIT.turnRate, GAIT.walkTurnRate, this.gait) * dt);
    this.yaw = wrap(this.yaw + yawStep);
    this.yawRate += ((yawStep / dt) - this.yawRate) * _e10;
    const headLead = 0.6 * wrap(heading - this.yaw) + 0.16 * this.yawRate;
    const 注视目标 = this.注视激活 ? clampAbs(wrap(this.注视偏航 - this.yaw), 0.9) : 0;
    const 头目标 = this.注视激活 ? 注视目标 : clampAbs(headLead, 0.75);
    this.headTurn += (头目标 - this.headTurn) * _e15;
    this.bank += (clampAbs(-0.55 * speed * this.yawRate / 9.81, GAIT.maxBank) - this.bank) * _e15;
    const fwdVel = this.vx * Math.sin(this.yaw) + this.vz * Math.cos(this.yaw);
    const backTarget = speed > 0.12 ? smooth(-0.08, -0.45, fwdVel / speed) : 0;
    this.back += (backTarget - this.back) * _e15;
    this.gait += (Math.min(1, speed / 0.9) - this.gait) * _e22;
    this.run += (smooth(2.0, 3.1, speed) - this.run) * _e22;
    this.sprint += (smooth(3.5, 8.2, speed) * this.run - this.sprint) * _e15;
    this.updateLean();

    const prepRaw = air < -1e-4 ? clamp01(-air) : 0;
    air = Math.max(0, air);
    const airborne = air > 0.005;
    if (airborne) {
      this.jumpPrep = 0;
      if (!this.wasAirborne) {
        this.wasAirborne = true;
        this.airVel = Math.max(air / dt, 4.8 * this.s);
        const gndY = ground(owner, x, z);
        const baseY = gndY + air;
        this.airPelvisOff = this.pelvisY - gndY - air * 0.25;
        const sinY = Math.sin(this.yaw);
        const cosY = Math.cos(this.yaw);
        const zl = (this.feet[0].ax - x) * sinY + (this.feet[0].az - z) * cosY + (this.feet[0].swing ? 0.06 * this.s : 0);
        const zr = (this.feet[1].ax - x) * sinY + (this.feet[1].az - z) * cosY + (this.feet[1].swing ? 0.06 * this.s : 0);
        this.jumpLead = zl >= zr ? 1 : -1;
        for (const foot of this.feet) {
          foot.rx = foot.ax - x;
          foot.rz = foot.az - z;
          foot.ry = foot.ay - baseY;
        }
      } else {
        this.airVel += (((air - this.prevAir) / dt) - this.airVel) * _e03;
      }
    } else if (this.wasAirborne) {
      this.wasAirborne = false;
      this.jumpPrep = 0;
      const fallSpeed = Math.max(1.2 * this.s, -this.airVel);
      const impact = clamp01(fallSpeed / (5.2 * this.s));
      const gndY = ground(owner, x, z);
      const standH = this.standingHeight(gndY);
      this.standY = standH;
      const contDrop = Math.max(0, standH - (gndY + this.airPelvisOff));
      this.landDrop = Math.max((0.03 + 0.016 * impact) * this.s, Math.min(0.085 * this.s, contDrop));
      this.basePelvisY = standH - lerp(0.004, 0.018, this.run) * this.s;
      this.pelvisY = this.basePelvisY - this.landDrop;
      this.landVel = lerp(3.15, 1.35, this.run) * impact * this.s;
      this.landRoll = (1 - 0.75 * this.run) * 0.3 * impact;
      this.airVel = 0;

      const sinY = Math.sin(this.yaw);
      const cosY = Math.cos(this.yaw);
      const zl = (this.feet[0].ax - x) * sinY + (this.feet[0].az - z) * cosY;
      const zr = (this.feet[1].ax - x) * sinY + (this.feet[1].az - z) * cosY;
      const leadIdx = zl >= zr ? 0 : 1;
      const leadFoot = this.feet[leadIdx];
      const trailFoot = this.feet[1 - leadIdx];
      leadFoot.swing = false;
      leadFoot.w0 = 0;
      leadFoot.px = leadFoot.ax;
      leadFoot.pz = leadFoot.az;
      leadFoot.py = ground(owner, leadFoot.px, leadFoot.pz);
      this.phase = speed > 0.25 ? (leadIdx * 0.5 + 0.04) % 1 : 0;
      const duty = lerp(GAIT.dutyWalk, lerp(GAIT.dutyRun, 0.225, this.sprint), this.run);
      const trailLp = (this.phase + (1 - leadIdx) * 0.5) % 1;
      if (speed > 0.25 && trailLp >= duty) {
        this.liftOff(trailFoot, x, z, (trailLp - duty) / (1 - duty));
        trailFoot.lground = ground(owner, trailFoot.ax, trailFoot.az);
        trailFoot.ly = trailFoot.lground + ANKLE_H * this.s;
      } else {
        trailFoot.swing = false;
        trailFoot.w0 = 0;
        trailFoot.px = trailFoot.ax;
        trailFoot.pz = trailFoot.az;
        trailFoot.py = ground(owner, trailFoot.px, trailFoot.pz);
      }
    } else {
      this.jumpPrep = prepRaw > 0 ? prepRaw : this.jumpPrep * (1 - _e045);
    }
    this.prevAir = air;
    this.airBlend += ((airborne ? 1 : 0) - this.airBlend) * (airborne ? _e045 : _e10);
    if (!airborne && (this.landDrop > 1e-4 || Math.abs(this.landVel) > 1e-4)) {
      const steps = dt > 0.025 ? 2 : 1;
      const h = dt / steps;
      for (let k = 0; k < steps; k++) {
        const springAcc = -210 * this.landDrop - 27 * this.landVel;
        this.landVel += springAcc * h;
        this.landDrop = Math.max(0, Math.min(0.16 * this.s, this.landDrop + this.landVel * h));
      }
      if (this.landDrop < 1e-4 && this.landVel <= 0) this.landDrop = this.landVel = 0;
    } else if (airborne) {
      this.landDrop *= 1 - _e10;
      this.landVel = 0;
    }
    this.landRoll *= 1 - _e045;

    if (airborne) this.updateAirborne(dt, x, z, ground, owner, air);
    else this.updateGait(dt, x, z, heading, yawErr, ground, owner);
    if (updatePose && !this.应用司机姿态(owner)) this.solve();
  }

  updateAirborne(dt, x, z, ground, owner, air) {
    const s = this.s;
    const sinY = Math.sin(this.yaw);
    const cosY = Math.cos(this.yaw);
    const groundY = ground(owner, x, z);
    const baseY = groundY + air;

    const vyNorm = clampAbs(this.airVel / (5.2 * s), 1.25);
    const prog = clamp01(0.5 - 0.5 * clampAbs(vyNorm, 1));
    const launchPush = (1 - smooth(0, 0.26, prog)) * smooth(0.15, 0.75, vyNorm);
    const reachPhase = smooth(0.5, 0.96, prog);
    const tuckBell = Math.sin(Math.PI * smooth(0.03, 0.97, prog)) * smooth(0.04 * s, 0.32 * s, air);

    const moveJump = smooth(0.3, 3.2, this.speed);
    const sprintJump = this.sprint;
    const fwdSign = 1 - 1.55 * this.back;
    const followXZ = ease(dt, 0.05);
    const followY = ease(dt, 0.04);
    const followPitch = launchPush > 0.25 ? ease(dt, 0.02) : followXZ;

    for (let i = 0; i < 2; i++) {
      const foot = this.feet[i];
      const footSign = i === 0 ? 1 : -1;
      const isLead = footSign * this.jumpLead > 0;
      const lat = foot.side * GAIT.spread * s;

      const standZ = ((-0.115 + 0.028 * footSign) * tuckBell + 0.025 * reachPhase) * s;
      const standY = ANKLE_H * s + (-0.035 * launchPush + 0.215 * tuckBell + 0.012 * reachPhase) * s;
      const standPitch = 0.62 * launchPush + 0.26 * tuckBell + 0.3 * reachPhase;

      let moveZ, moveY, movePitch;
      if (isLead) {
        const driveZ = (0.16 + 0.06 * sprintJump) * (1 - 0.3 * launchPush) * (1 - 0.35 * reachPhase)
          + (0.27 + 0.07 * sprintJump) * reachPhase;
        moveZ = driveZ * fwdSign * s;
        moveY = ANKLE_H * s + (0.03 * launchPush + (0.24 + 0.06 * sprintJump) * tuckBell + 0.015 * reachPhase) * s;
        movePitch = 0.16 * launchPush + 0.1 * tuckBell + lerp(0.14, -0.1, sprintJump) * reachPhase;
      } else {
        const sweepBack = (0.34 + 0.13 * sprintJump) * (0.55 * launchPush + 0.9 * tuckBell);
        const cycleUnder = (0.13 + 0.04 * sprintJump) * reachPhase;
        moveZ = -(sweepBack * (1 - 0.65 * reachPhase) + cycleUnder) * fwdSign * s;
        moveY = ANKLE_H * s + (-0.04 * launchPush + (0.2 + 0.07 * sprintJump) * tuckBell + 0.065 * reachPhase) * s;
        movePitch = 0.68 * launchPush + 0.52 * tuckBell + 0.24 * reachPhase;
      }

      const localZ = lerp(standZ, moveZ, moveJump);
      const targetRx = cosY * lat + sinY * localZ;
      const targetRz = -sinY * lat + cosY * localZ;
      const targetRy = lerp(standY, moveY, moveJump);
      const targetPitch = lerp(standPitch, movePitch, moveJump);

      foot.swing = false;
      foot.rx += (targetRx - foot.rx) * followXZ;
      foot.rz += (targetRz - foot.rz) * followXZ;
      foot.ry += (targetRy - foot.ry) * followY;

      foot.ax = x + foot.rx;
      foot.az = z + foot.rz;
      const footGround = ground(owner, foot.ax, foot.az);
      foot.pitch += (targetPitch - foot.pitch) * followPitch;
      const soleDepth = (ANKLE_H * Math.cos(foot.pitch) + Math.max(0.208 * Math.sin(foot.pitch), -0.088 * Math.sin(foot.pitch))) * s;
      foot.ay = Math.max(footGround + soleDepth, baseY + foot.ry);
      foot.px = foot.ax;
      foot.pz = foot.az;
      foot.py = footGround;
      foot.yaw = foot.swingYaw = this.yaw + foot.side * GAIT.toeOut;
      foot.toe *= 1 - followXZ;
      foot.contact = foot.stance = 0;
    }

    this.standY = this.standingHeight(groundY);
    const standOff = this.standingHeight(0);
    const targetPelvisOff = standOff + (0.01 * launchPush - (0.036 + 0.016 * moveJump) * tuckBell - 0.028 * reachPhase) * s;
    this.airPelvisOff += (targetPelvisOff - this.airPelvisOff) * followY;
    this.basePelvisY = this.standY;
    this.pelvisY = baseY + this.airPelvisOff;

    const targetTilt = 0.025 + (-0.025 * launchPush + (0.035 + 0.095 * moveJump) * tuckBell + 0.045 * reachPhase) * fwdSign;
    this.pelvisTilt += (targetTilt - this.pelvisTilt) * _e12;
    this.pelvisRoll *= 1 - _e15;
    this.pelvisYaw += (clampAbs(-0.11 * moveJump * this.jumpLead * tuckBell, 0.13) - this.pelvisYaw) * _e12;
    this.sway *= 1 - _e12;
  }

  updateLean() {
    if (this.time >= this.leanAt) {
      const n = ++this.leanCount;
      const r = 伪随机(this.seed * 3.71 + n * 1.13);
      const side = this.leanTarget ? -Math.sign(this.leanTarget) : r < 0.5 ? 1 : -1;
      this.leanTarget = r < 0.18 ? 0 : side * (0.55 + 0.45 * 伪随机(this.seed * 5.3 + n * 2.71));
      this.leanAt = this.time + lerp(IDLE.minHold, IDLE.maxHold, 伪随机(this.seed * 1.9 + n * 0.77));
    }
    this.lean += (this.leanTarget * (1 - this.gait) - this.lean) * _e35;
  }

  updateGait(dt, x, z, heading, yawErr, ground, owner) {
    const s = this.s;
    const g = this.gait;
    const run = this.run;
    const sprint = this.sprint;
    const speed = this.speed;
    const sinY = Math.sin(this.yaw);
    const cosY = Math.cos(this.yaw);
    const duty = lerp(GAIT.dutyWalk, lerp(GAIT.dutyRun, 0.225, sprint), run);
    const turnSignal = Math.max(Math.abs(yawErr), Math.abs(this.yawRate) * 0.35);
    const turning = smooth(0.15, 1.2, turnSignal); 
    const settleSq = (0.07 * s) * (0.07 * s);

    let f = 0;
    if (speed > 0.08) {
      const walkF = Math.pow(speed, 0.48) / (1.12 * s * this.stride);
      const runF = (1.42 + 0.12 * Math.max(0, speed - 2.4)) / Math.sqrt(s);
      const turnQ = GAIT.turnQuicken * (1 - 0.65 * run);
      f = Math.max(GAIT.startCadence, lerp(walkF, runF, run)) * (1 + turnQ * turning);
    } else {
      let unsettled = false;
      let anySwing = false;
      const stopSettleSq = (0.12 * s) * (0.12 * s);
      for (const foot of this.feet) {
        this.restPoint(foot, x, z, this.yaw, _v);
        const fdx = foot.px - _v.x;
        const fdz = foot.pz - _v.z;
        const tolSq = this.gait > 0.05 ? stopSettleSq : settleSq;
        if (foot.swing) anySwing = true;
        if (foot.swing
          || fdx * fdx + fdz * fdz > tolSq
          || Math.abs(wrap(foot.yaw - this.yaw - foot.side * GAIT.toeOut)) > 0.25) unsettled = true;
      }
      if (unsettled) f = anySwing ? GAIT.minCadence * 1.25 : GAIT.minCadence;
    }
    if (Math.abs(yawErr) > 0.12 || Math.abs(this.yawRate) > 0.35) {
      f = Math.max(f, GAIT.minCadence * (1 + 0.6 * turning));
    }
    const reach = this.legLength * 0.997;
    if (f > 0 && run < 0.5) {
      for (const foot of this.feet) {
        if (foot.swing) continue;
        const hx = x + cosY * foot.side * HIP_X * s;
        const hz = z - sinY * foot.side * HIP_X * s;
        const drop = this.standY - (reachTop(foot.ax, foot.ay, foot.az, hx, hz, reach) + (PELVIS_Y - HIP_Y) * s);
        f *= 1 + 1.5 * (1 - run * 2) * smooth(0.14 * s, 0.22 * s, drop);
      }
    }

    const prev = this.phase;
    this.phase = (this.phase + f * dt) % 1;
    const tSwing = f > 0 ? (1 - duty) / f : 0.4;
    const tStance = f > 0 ? duty / f : 0.6;
    const turningInPlace = Math.abs(yawErr) > 0.12 || Math.abs(this.yawRate) > 0.35;
    for (let i = 0; i < 2; i++) {
      const foot = this.feet[i];
      const other = this.feet[1 - i];
      const lp0 = (prev + i * 0.5) % 1;
      const lp = (this.phase + i * 0.5) % 1;
      if (f > 0 && foot.swing && lp < lp0) {
        this.touchDown(foot);
      } else if (f > 0 && !foot.swing && lp >= duty && lp >= lp0) {
        let needLift = speed > 0.14 || turningInPlace || other.swing;
        if (!needLift) {
          this.restPoint(foot, x, z, this.yaw, _v);
          const fdx = foot.px - _v.x;
          const fdz = foot.pz - _v.z;
          const stopSettleSq = (0.15 * s) * (0.15 * s);
          needLift = fdx * fdx + fdz * fdz > stopSettleSq
            || Math.abs(wrap(foot.yaw - this.yaw - foot.side * GAIT.toeOut)) > 0.25;
        }
        if (needLift) this.liftOff(foot, x, z, 0);
      }
      if (foot.swing) this.swingFoot(foot, other, clamp01((lp - duty) / (1 - duty)), tSwing, tStance, x, z, heading, turning, ground, owner);
      else this.stanceFoot(foot, clamp01(lp / duty), x, z);
    }

    const left = this.feet[0];
    const right = this.feet[1];
    const idle = 1 - g;
    const zl = (left.ax - x) * sinY + (left.az - z) * cosY;
    const zr = (right.ax - x) * sinY + (right.az - z) * cosY;
    const spreadF = (zl - zr) / s;
    const latL = (left.ax - x) * cosY - (left.az - z) * sinY;
    const latR = (right.ax - x) * cosY - (right.az - z) * sinY;
    const cSum = left.contact + right.contact;
    const weightLat = cSum > 0.01 ? (left.contact * latL + right.contact * latR) / cSum : 0;
    const swayTarget = weightLat * 0.4 * g * (1 - run * 0.65) - this.bank * 0.45 * s
      + (IDLE.shift * this.lean + 0.004 * Math.sin(this.time * 0.7)) * s * idle;
    this.sway += (swayTarget - this.sway) * _e12;
    const activeSplit = this.thighSplit || spreadF;
    const targetPelvisYaw = clampAbs(-0.13 * activeSplit * g, 0.14);
    this.pelvisYaw += (targetPelvisYaw - this.pelvisYaw) * _e07;
    const targetPelvisRoll = 0.042 * g * (left.contact - right.contact) * (1 - run * 0.55) + IDLE.roll * this.lean * idle;
    this.pelvisRoll += (targetPelvisRoll - this.pelvisRoll) * _e10;
    const fwdLean = 1 - 1.15 * this.back;
    const prepSquat = smooth(0, 0.78, this.jumpPrep) * (1 - 0.55 * smooth(0.82, 1, this.jumpPrep));
    const prepPush = smooth(0.76, 1, this.jumpPrep);
    const targetPelvisTilt = 0.025 + (0.02 * g + (0.055 + 0.035 * sprint) * run) * fwdLean
      + 0.14 * prepSquat * (1 - 0.5 * run);
    this.pelvisTilt += (targetPelvisTilt - this.pelvisTilt) * (this.jumpPrep > 0.01 ? _e045 : _e15);
    this.spreadF = spreadF;
    const turnArm = Math.sin(2 * Math.PI * this.phase) * 0.22 * smooth(0.4, 2.2, Math.abs(this.yawRate)) * (1 - g);
    this.arm += (activeSplit + turnArm - this.arm) * _e045;
    this.setPelvisRotation();

    const stepWeights = left.contact + right.contact;
    const footGround = stepWeights > 0.01 ? (left.contact * left.py + right.contact * right.py) / stepWeights : (left.py + right.py) * 0.5;
    const groundAvg = lerp(footGround, ground(owner, x, z), 0.35 * g + 0.35 * run);
    this.standY += (this.standingHeight(groundAvg) - this.standY) * ease(dt, 0.085);
    const stepRatio = f > 0 ? Math.min(1.2, speed / (2 * f * 0.72 * s)) : 0;
    const walkWave = 0.5 + 0.5 * Math.cos(4 * Math.PI * (this.phase - 0.13));
    const walkDrop = s * g * GAIT.bob * stepRatio * walkWave;
    const runWave = 0.5 + 0.5 * Math.cos(4 * Math.PI * (this.phase - duty * 0.45));
    const runAmp = lerp(0.036, 0.02, sprint);
    const runBase = lerp(0.014, 0.022, sprint);
    const runDrop = s * (runBase + runAmp * runWave);
    let y = this.standY - lerp(walkDrop, runDrop, run) - IDLE.drop * s * Math.abs(this.lean) * idle;

    const lowest = this.standY - GAIT.maxDrop * s;
    const k = s * (0.004 + 0.03 * Math.max(g, run)); 
    const swingRelease = 1.4 + 4.0 * run;
    const landPrep = lerp(0.55, 4.0, run);
    const runAir = run * s;
    for (let i = 0; i < 2; i++) {
      const foot = this.feet[i];
      this.hipOffset(i, _v);
      const hx = x + cosY * this.sway + _v.x;
      const hz = z - sinY * this.sway + _v.z;
      if (foot.swing) {
        const w = foot.w;
        const tRem = (1 - w) * tSwing;
        const flightFree = runAir * (0.18 + 0.25 * smooth(0, 0.1, w)) * (1 - 0.85 * smooth(0.9, 1, w));
        const fromLiftOff = reachTop(foot.ax, foot.ay, foot.az, hx, hz, reach) + flightFree + swingRelease * s * w * w;
        const toLanding = reachTop(foot.ex, foot.ey, foot.ez, hx + this.tvx * tRem, hz + this.tvz * tRem, reach) + flightFree + landPrep * s * (1 - w) * (1 - w);
        const swingFloor = this.standingHeight(Math.min(foot.lground, foot.ty)) - GAIT.maxDrop * s;
        y = smin(y, Math.max(Math.min(lowest, swingFloor), Math.min(fromLiftOff, toLanding) - _v.y), k);
      } else {
        const stanceRelease = (0.018 * g + 0.18 * run) * s * smooth(0.45, 1.0, 1 - foot.contact)
          + 0.03 * run * s * (1 - smooth(0, 0.28, foot.stance));
        const stanceFloor = this.standingHeight(foot.py) - GAIT.maxDrop * s;
        y = smin(y, Math.max(Math.min(lowest, stanceFloor), reachTop(foot.ax, foot.ay, foot.az, hx, hz, reach) + stanceRelease - _v.y), k);
      }
    }
    this.basePelvisY += (y - this.basePelvisY) * _e045;
    const prepDrop = s * lerp(0.115, 0.048, run) * prepSquat - s * 0.018 * prepPush;
    this.pelvisY = this.basePelvisY - this.landDrop - prepDrop;
  }

  touchDown(foot) {
    foot.swing = false;
    foot.w0 = 0;
    foot.px = foot.tx;
    foot.py = foot.ty;
    foot.pz = foot.tz;
    foot.yaw = foot.tyaw;
  }

  liftOff(foot, x, z, w0 = 0) {
    foot.swing = true;
    foot.w0 = w0;
    foot.lx = foot.ax;
    foot.ly = foot.ay;
    foot.lz = foot.az;
    foot.rx = foot.ax - x;
    foot.rz = foot.az - z;
    foot.lyaw = foot.yaw;
    foot.lpitch = foot.pitch;
    foot.ltoe = foot.toe;
    foot.lground = foot.py;
  }

  stanceFoot(foot, u, x, z) {
    const g = this.gait;
    const run = this.run;
    const sprint = this.sprint;
    const stepScale = smooth(0.15, 1.35, this.speed);
    const heelOff = lerp(GAIT.heelOffWalk, GAIT.heelOffRun, run);
    const toeOff = lerp(GAIT.toeOffWalk, GAIT.toeOffRun, run);
    const strikePitch = GAIT.heelStrike * g * (1 - run * (0.52 + 0.36 * sprint));
    let fPitch = 0;
    if (u < GAIT.heelRoll) {
      const t = 1 - u / GAIT.heelRoll;
      fPitch = strikePitch * t * t;
    } else if (u > heelOff) {
      const t = (u - heelOff) / (1 - heelOff);
      fPitch = toeOff * g * (0.45 + 0.55 * stepScale) * Math.pow(t, lerp(1.22, 1.35, run));
    }
    let bPitch = 0;
    if (u < 0.26) {
      const t = 1 - u / 0.26;
      bPitch = 0.24 * g * (0.5 + 0.5 * stepScale) * t * t;
    } else if (u > 0.72) {
      const t = (u - 0.72) / 0.28;
      bPitch = -0.08 * g * (1 - run * 0.5) * t * t;
    }
    const landCushion = this.landRoll * (1 - smooth(0.35, 1.8, this.speed))
      + 0.36 * smooth(0.58, 1, this.jumpPrep) * (1 - 0.45 * run);
    const pitch = lerp(fPitch, bPitch, this.back) + landCushion;
    this.plant(foot, pitch, pitch > 0 ? TOE_JOINT : HEEL);
    foot.rx = foot.ax - x;
    foot.rz = foot.az - z;
    foot.toe = pitch > 0 ? -pitch : 0;
    foot.swingYaw = foot.yaw;
    foot.contact = 1 - 0.75 * smooth(lerp(GAIT.heelOffWalk, 0.32, run), lerp(1, 0.65, run), u) * Math.max(g, run);
    foot.stance = Math.sin(Math.PI * u);
  }

  swingFoot(foot, other, rawW, tSwing, tStance, x, z, heading, turning, ground, owner) {
    const s = this.s;
    const g = this.gait;
    const run = this.run;
    const sprint = this.sprint;
    const w = foot.w0 !== 0 ? clamp01((rawW - foot.w0) / Math.max(0.05, 1 - foot.w0)) : rawW;
    foot.w = w;
    foot.stance = 0;
    const tRem = (1 - rawW) * tSwing;
    const yawPred = this.yaw + clampAbs(wrap(heading - this.yaw) + this.yawRate * tRem * 0.35, lerp(GAIT.turnRate, GAIT.walkTurnRate, g) * tRem);
    const sn = Math.sin(yawPred);
    const cs = Math.cos(yawPred);
    const lat = foot.side * GAIT.spread * s;
    const baseLead = lerp(GAIT.landLeadWalk, lerp(GAIT.landLeadRun, 0.37, sprint), run);
    const leadShare = lerp(baseLead, 0.56, this.back) * (1 - GAIT.turnShorten * turning);
    const leadTime = tStance * leadShare;
    foot.tx = x + this.tvx * (tRem + leadTime) + cs * lat;
    foot.tz = z + this.tvz * (tRem + leadTime) - sn * lat;
    const gap = GAIT.footGap * s;
    const across = ((foot.tx - other.ax) * cs - (foot.tz - other.az) * sn) * foot.side;
    if (!other.swing && across < gap) {
      foot.tx += cs * foot.side * (gap - across);
      foot.tz -= sn * foot.side * (gap - across);
    }
    foot.ty = ground(owner, foot.tx, foot.tz);
    foot.tyaw = yawPred + foot.side * GAIT.toeOut;

    const stepScale = smooth(0.15, 1.35, this.speed);
    const fStrike = GAIT.heelStrike * g * (1 - run * (0.52 + 0.36 * sprint));
    const bStrike = 0.22 * g * (0.5 + 0.5 * stepScale);
    const strike = lerp(fStrike, bStrike, this.back);
    ankleAt(foot.tx, foot.ty, foot.tz, foot.tyaw, strike, strike > 0 ? TOE_JOINT : HEEL, s, _v);
    foot.ex = _v.x;
    foot.ey = _v.y;
    foot.ez = _v.z;

    const futX = x + this.tvx * tRem;
    const futZ = z + this.tvz * tRem;
    const r1x = foot.ex - futX;
    const r1z = foot.ez - futZ;
    const drx = r1x - foot.rx;
    const drz = r1z - foot.rz;
    const v0Scale = lerp(0.26, 0.08, run) * (1 - 0.65 * this.back);
    const m0x = clampAbs(-this.vx * tSwing * v0Scale, Math.abs(drx) * 0.45 + 0.04 * s);
    const m0z = clampAbs(-this.vz * tSwing * v0Scale, Math.abs(drz) * 0.45 + 0.04 * s);
    const m1Scale = lerp(0.32, 0.58, run) * (1 - 0.55 * this.back);
    const m1x = clampAbs(-this.vx * tSwing * m1Scale, Math.abs(drx) * 1.05 + 0.04 * s);
    const m1z = clampAbs(-this.vz * tSwing * m1Scale, Math.abs(drz) * 1.05 + 0.04 * s);
    const w2 = w * w;
    const w3 = w2 * w;
    const h00 = 2 * w3 - 3 * w2 + 1;
    const h10 = w3 - 2 * w2 + w;
    const h01 = -2 * w3 + 3 * w2;
    const h11 = w3 - w2;
    foot.ax = x + h00 * foot.rx + h10 * m0x + h01 * r1x + h11 * m1x;
    foot.az = z + h00 * foot.rz + h10 * m0z + h01 * r1z + h11 * m1z;

    const stepDown = foot.ty < foot.lground - 0.02;
    const walkEY = stepDown ? smooth(0.36, 1, w) : smooth(0, 0.96, w);
    const eY = lerp(walkEY, w2 * (3 - 2 * w), run);
    const stepLen = Math.hypot(drx, drz);
    const liveRun = smooth(1.8, 3.2, this.speed) * run;
    const runClear = lerp(0.18, 0.28, sprint) * (1 - 0.45 * this.back) * s;
    const stepChange = Math.max(0, foot.ty - foot.lground) * 1.15 + Math.max(0, foot.lground - foot.ty) * 0.25;
    const walkClear = (0.022 + 0.036 * Math.min(1, stepLen / (0.8 * s))) * s;
    const walkBump = 0.72 * Math.sin(Math.PI * Math.pow(w, 0.72)) + 0.28 * Math.sin(Math.PI * w);
    const runBump = Math.sin(Math.PI * Math.pow(w, 0.68)) * (1 - 0.22 * w2);
    foot.ay = lerp(foot.ly, foot.ey, eY) + lerp(walkClear * walkBump, runClear * runBump, liveRun) + stepChange * Math.sin(Math.PI * w);

    const pass = ((foot.ax - other.ax) * cs - (foot.az - other.az) * sn) * foot.side;
    const along = Math.abs((foot.ax - other.ax) * sn + (foot.az - other.az) * cs);
    if (!other.swing && pass < gap) {
      const out = (gap - pass) * Math.sin(Math.PI * w) * (1 - smooth(0.12 * s, 0.3 * s, along));
      foot.ax += cs * foot.side * out;
      foot.az -= sn * foot.side * out;
    }

    const midLift = lerp(-0.12 * (1 - run), 0.06, this.back) * g * Math.sin(Math.PI * w);
    foot.pitch = foot.lpitch * (1 - smooth(0, 0.5, w)) + strike * smooth(0.55, 1, w) + midLift;
    foot.toe = lerp(foot.ltoe, 0, smooth(0, 0.3, w));
    const eYaw = w2 * (3 - 2 * w);
    foot.swingYaw = foot.lyaw + wrap(foot.tyaw - foot.lyaw) * eYaw;
    const solePitch = Math.sin(foot.pitch);
    const minAnkleY = ground(owner, foot.ax, foot.az) + ANKLE_H * s + Math.max(solePitch * 0.14 * s, -solePitch * 0.08 * s);
    if (foot.ay < minAnkleY) foot.ay = minAnkleY;
    foot.contact = Math.max(0.25 * (1 - smooth(0, 0.2, w)), smooth(0.82, 1, w));
  }

  setPelvisRotation() {
    qY(_qPelvis, this.yaw + this.pelvisYaw);
    _qPelvis.multiply(qZ(_q, this.pelvisRoll + this.bank)).multiply(qX(_q, this.pelvisTilt));
  }

  hipOffset(i, out) {
    const j = this.bind;
    return out.copy(j[LIMB.thigh[i]]).sub(j[BONE.PELVIS]).multiplyScalar(this.s).applyQuaternion(_qPelvis);
  }

  jointFrom(parent, child, q, parentPos, out) {
    const j = this.bind;
    return out.copy(j[child]).sub(j[parent]).multiplyScalar(this.s).applyQuaternion(q).add(parentPos);
  }

  writeBone(b, q, p) {
    const s = this.s;
    _v2.copy(this.bind[b]).applyQuaternion(q).multiplyScalar(s);
    const o = b * 8;
    const a = this.pose;
    a[o] = q.x;
    a[o + 1] = q.y;
    a[o + 2] = q.z;
    a[o + 3] = q.w;
    a[o + 4] = p.x - _v2.x;
    a[o + 5] = p.y - _v2.y;
    a[o + 6] = p.z - _v2.z;
    a[o + 7] = s;
  }

  writeFoot(i, ankle, qFoot, toeBend) {
    this.writeBone(LIMB.foot[i], qFoot, ankle);
    this.jointFrom(LIMB.foot[i], LIMB.toe[i], qFoot, ankle, _v);
    _q2.copy(qFoot).multiply(qX(_q, toeBend));
    this.writeBone(LIMB.toe[i], _q2, _v);
  }

  basis(up, front, out) {
    _by.copy(up).normalize();
    _bz.copy(front).addScaledVector(_by, -front.dot(_by));
    if (_bz.lengthSq() < 1e-8) {
      if (Math.abs(_by.z) < 0.9) _bz.set(0, 0, 1).addScaledVector(_by, -_by.z);
      else _bz.set(0, 1, 0).addScaledVector(_by, -_by.y);
    }
    _bz.normalize();
    _bx.crossVectors(_by, _bz);
    _m.makeBasis(_bx, _by, _bz);
    return out.setFromRotationMatrix(_m);
  }

  limb(upper, lower, root, target, l1, l2, pole, front, tilt = 0, soft = 0) {
    _dir.subVectors(target, root);
    const length = _dir.length();
    _dir.divideScalar(length || 1);
    const maxLen = l1 + l2;
    let dist;
    if (soft > 0) {
      const margin = maxLen * soft;
      const free = maxLen * (1 - soft * 1.15);
      dist = length <= free
        ? length
        : free + margin * (1 - Math.exp(-(length - free) / margin));
    } else {
      dist = Math.min(maxLen * 0.9999, length);
    }
    dist = Math.max(Math.abs(l1 - l2) + 1e-3, Math.min(maxLen * 0.9999, dist));
    _bend.copy(pole).addScaledVector(_dir, -pole.dot(_dir));
    if (_bend.lengthSq() < 1e-8) _bend.set(Math.sin(this.yaw), 0, Math.cos(this.yaw));
    _bend.normalize();
    const cosA = (l1 * l1 + dist * dist - l2 * l2) / (2 * l1 * dist);
    _knee.copy(root).addScaledVector(_dir, l1 * cosA).addScaledVector(_bend, l1 * Math.sqrt(Math.max(0, 1 - cosA * cosA)));
    _ankle.copy(root).addScaledVector(_dir, dist);
    this.basis(_v2.subVectors(root, _knee), front, _qUpper);
    _ux.copy(_bx);
    if (tilt) _qUpper.multiply(qZ(_q, -tilt));
    this.writeBone(upper, _qUpper, root);

    _by.subVectors(_knee, _ankle).normalize();
    _bz.crossVectors(_ux, _by);
    if (_bz.lengthSq() < 1e-8) {
      this.basis(_v2.subVectors(_knee, _ankle), front, _q2);
    } else {
      _bz.normalize();
      _bx.crossVectors(_by, _bz);
      _m.makeBasis(_bx, _by, _bz);
      _q2.setFromRotationMatrix(_m);
    }
    if (tilt) _q2.multiply(qZ(_q, -tilt));
    this.writeBone(lower, _q2, _knee);
    return _ankle;
  }

  solveLeg(i, hip, ankleTarget, footYaw) {
    const s = this.s;
    _pole.set(Math.sin(footYaw) + Math.sin(this.yaw), 0, Math.cos(footYaw) + Math.cos(this.yaw));
    _front.set(Math.sin(footYaw), 0, Math.cos(footYaw)).addScaledVector(_pole, 0.5);
    return this.limb(LIMB.thigh[i], LIMB.shin[i], hip, ankleTarget, THIGH * s, SHIN * s, _pole, _front, 0, 0.012);
  }

  solveRise(time, groundY, keys, kneePole = null) {
    const s = this.s;
    let frame = 0;
    while (frame < keys.length - 2 && time > keys[frame + 1][0]) frame++;
    const a = keys[frame];
    const b = keys[frame + 1];
    const t = smooth(a[0], b[0], time);
    const key = (k) => lerp(a[k], b[k], t);
    const pitch = key(2);
    const footPitch = key(12);
    const forward = a.length > 13 ? key(13) * s : 0;
    const footClearance = ANKLE_H * Math.cos(footPitch) + 0.208 * Math.sin(footPitch);
    const local = (out, lx, ly, lz) => {
      out.set(lx, ly, lz).multiplyScalar(s).applyQuaternion(_qRoot);
      out.x += this.x;
      out.y += groundY;
      out.z += this.z;
      return out;
    };
    qY(_qRoot, this.yaw);
    _qPelvis.copy(_qRoot).multiply(qX(_q, pitch));
    _pelvis.set(this.x + Math.sin(this.yaw) * forward, groundY + key(1) * s, this.z + Math.cos(this.yaw) * forward);
    this.pelvisY = _pelvis.y;
    this.writeBone(BONE.PELVIS, _qPelvis, _pelvis);
    _qChest.copy(_qRoot).multiply(qX(_q, key(3)));
    this.writeBone(BONE.CHEST, _qChest, this.jointFrom(BONE.PELVIS, BONE.CHEST, _qPelvis, _pelvis, _chest));
    _qa.copy(_qRoot).multiply(qX(_q, key(4)));
    this.writeBone(BONE.HEAD, _qa, this.jointFrom(BONE.CHEST, BONE.HEAD, _qChest, _chest, _v));
    _front.set(0, 0, 1).applyQuaternion(_qChest);

    for (let i = 0; i < 2; i++) {
      const side = SIDES[i];
      this.jointFrom(BONE.CHEST, LIMB.upperArm[i], _qChest, _chest, _shoulder);
      local(_target, side * key(7), key(5), key(6));
      _pole.set(side * 0.9, 0.25, -0.5).applyQuaternion(_qRoot);
      this.limb(LIMB.upperArm[i], LIMB.forearm[i], _shoulder, _target, UPPER_ARM * s, (FOREARM + 0.07) * s, _pole, _front, side * ARM_BIND_ABDUCTION);

      this.jointFrom(BONE.PELVIS, LIMB.thigh[i], _qPelvis, _pelvis, _hip);
      local(_target, side * GAIT.spread, Math.max(footClearance, key(8 + i * 2)), key(9 + i * 2));
      if (kneePole) _pole.set(side * kneePole[0], kneePole[1], kneePole[2]).applyQuaternion(_qRoot);
      else _pole.set(side * 0.45 * Math.sin(pitch), -0.2 * Math.sin(pitch), Math.cos(pitch)).applyQuaternion(_qRoot);
      const ankle = this.limb(LIMB.thigh[i], LIMB.shin[i], _hip, _target, THIGH * s, SHIN * s, _pole, _front);
      this.writeFoot(i, ankle, _qa.copy(_qRoot).multiply(qX(_q, footPitch)), 0);
    }
  }

  骨世界位置(b, out = new THREE.Vector3()) {
    const a = this.pose;
    const o = b * 8;
    const s = a[o + 7] || this.s;
    _q.set(a[o], a[o + 1], a[o + 2], a[o + 3]);
    return out.copy(this.bind[b]).multiplyScalar(s).applyQuaternion(_q).add(_v2.set(a[o + 4], a[o + 5], a[o + 6]));
  }

  ragdollPoints(out) {
    const a = this.pose;
    const points = RAGDOLL_BIND[this.female];
    for (let i = 0; i < points.length; i++) {
      const [b, px, py, pz] = points[i];
      const o = b * 8, s = a[o + 7] || this.s;
      _q.set(a[o], a[o + 1], a[o + 2], a[o + 3]);
      _v.set(px * s, py * s, pz * s).applyQuaternion(_q);
      out[i * 3] = _v.x + a[o + 4];
      out[i * 3 + 1] = _v.y + a[o + 5];
      out[i * 3 + 2] = _v.z + a[o + 6];
    }
    return out;
  }

  ragdollBind(out) {
    const points = RAGDOLL_BIND[this.female];
    for (let i = 0; i < points.length; i++) {
      out[i * 3] = points[i][1] * this.s;
      out[i * 3 + 1] = points[i][2] * this.s;
      out[i * 3 + 2] = points[i][3] * this.s;
    }
    return out;
  }

  fromRagdoll(x) {
    const s = this.s;
    const frames = ragdollFrames(this.female);
    const pt = (i, out) => out.set(x[i * 3], x[i * 3 + 1], x[i * 3 + 2]);
    const R = RAGDOLL_INDEX;
    pt(R.HIP_L, _v); pt(R.HIP_R, _v2);
    _hip.addVectors(_v, _v2).multiplyScalar(0.5);
    _bx.subVectors(_v, _v2); 
    pt(R.SPINE, _chest);
    _by.subVectors(_chest, _hip);
    _fwd.crossVectors(_bx, _by); 
    this.basis(_by, _fwd, _qPelvis).multiply(frames.pelvis);
    _pelvis.copy(frames.pelvisJoint).multiplyScalar(s).applyQuaternion(_qPelvis).add(_hip);
    this.writeBone(BONE.PELVIS, _qPelvis, _pelvis);
    pt(R.SHOULDER_L, _v); pt(R.SHOULDER_R, _v2);
    _ux.subVectors(_v, _v2); 
    pt(R.NECK, _knee);
    _by.subVectors(_knee, _chest);
    _front.crossVectors(_ux, _by);
    this.basis(_by, _front, _qChest).multiply(frames.chest);
    this.writeBone(BONE.CHEST, _qChest, _chest);
    pt(R.HEAD, _target);
    _by.subVectors(_target, _knee);
    _dir.crossVectors(_ux, _by);
    this.basis(_by, _dir, _qa).multiply(frames.head);
    this.writeBone(BONE.HEAD, _qa, _knee);
    for (let i = 0; i < 2; i++) {
      for (let leg = 0; leg < 2; leg++) {
        const root = leg ? (i ? R.HIP_R : R.HIP_L) : i ? R.SHOULDER_R : R.SHOULDER_L;
        const mid = leg ? (i ? R.KNEE_R : R.KNEE_L) : i ? R.ELBOW_R : R.ELBOW_L;
        const end = leg ? (i ? R.ANKLE_R : R.ANKLE_L) : i ? R.WRIST_R : R.WRIST_L;
        const upper = leg ? LIMB.thigh[i] : LIMB.upperArm[i];
        const lower = leg ? LIMB.shin[i] : LIMB.forearm[i];
        pt(root, _ra); pt(mid, _rb); pt(end, _rc);
        _rd.subVectors(_ra, _rb);
        const len = _rd.length();
        _bend.subVectors(_rc, _rb);
        _bend.addScaledVector(_rd, -_bend.dot(_rd) / (len * len || 1));
        if (leg) _bend.negate();
        const body = leg ? _fwd : _front;
        _bend.addScaledVector(body, (0.08 * len) / (body.length() || 1));
        this.basis(_rd, _bend, _qUpper);
        _pole.set(1, 0, 0).applyQuaternion(_qUpper); 
        _qUpper.multiply(leg ? frames.thigh[i] : frames.upperArm[i]);
        this.writeBone(upper, _qUpper, _ra);
        _rd.subVectors(_rb, _rc);
        _bend.crossVectors(_pole, _rd);
        this.basis(_rd, _bend, _q2).multiply(leg ? frames.shin[i] : frames.forearm[i]);
        this.writeBone(lower, _q2, _rb);
        if (leg) {
          pt(i ? R.TOE_R : R.TOE_L, _ra);
          _dir.subVectors(_ra, _rc);
          _bend.crossVectors(_dir, _pole);
          this.basis(_bend, _dir, _qa).multiply(frames.foot);
          this.writeBone(LIMB.foot[i], _qa, _rc);
          this.writeBone(LIMB.toe[i], _qa, _ra);
        }
      }
    }
    this.posed = true;
  }

  rise(time, x, z, yaw, groundY, keys) {
    this.x = x;
    this.z = z;
    this.yaw = yaw;
    this.vx = this.vz = this.tvx = this.tvz = this.speed = this.gait = this.run = this.sprint = 0;
    this.placed = true;
    this.posed = true;
    this.solveRise(time, groundY, keys.poses, keys.kneePole);
  }

  摆姿(片段, 相位, 位置 = null, 骨盆高米 = 0) {
    const 采样 = 采样程序化姿态(片段, 相位);
    if (!采样) return false;
    return this.应用姿态采样(采样, 位置, 骨盆高米, 片段, clamp01(Number.isFinite(相位) ? 相位 : 0));
  }

  应用姿态采样(a, 位置, 骨盆高米, 片段 = '', 相位 = 0) {
    const x = 位置 && Number.isFinite(位置.x) ? 位置.x : this.x;
    const z = 位置 && Number.isFinite(位置.z) ? 位置.z : this.z;
    const yaw = 位置 && Number.isFinite(位置.朝向) ? 位置.朝向 : this.yaw;
    const 高 = Number.isFinite(骨盆高米) && 骨盆高米 > 0 ? 骨盆高米 : this.pelvisY;
    this.x = x;
    this.z = z;
    this.yaw = yaw;
    this.vx = this.vz = this.tvx = this.tvz = this.speed = this.gait = this.run = this.sprint = 0;
    this.姿态片段 = 片段;
    this.姿态相位 = 相位;
    qY(_qRoot, yaw);
    _qPelvis.copy(_qRoot).multiply(qX(_q, a[0])).multiply(qZ(_q, a[1])).multiply(qY(_q, a[2]));
    _pelvis.set(x, 高, z);
    this.writeBone(BONE.PELVIS, _qPelvis, _pelvis);
    _qChest.copy(_qPelvis).multiply(qX(_q, a[3])).multiply(qZ(_q, a[4])).multiply(qY(_q, a[5]));
    this.jointFrom(BONE.PELVIS, BONE.CHEST, _qPelvis, _pelvis, _chest);
    this.writeBone(BONE.CHEST, _qChest, _chest);
    _qa.copy(_qChest).multiply(qX(_q, a[6])).multiply(qZ(_q, a[7])).multiply(qY(_q, a[8]));
    this.writeBone(BONE.HEAD, _qa, this.jointFrom(BONE.CHEST, BONE.HEAD, _qChest, _chest, _v));
    for (let i = 0; i < 2; i++) {
      const 臂 = i === 0 ? 9 : 15;
      this.jointFrom(BONE.CHEST, LIMB.upperArm[i], _qChest, _chest, _shoulder);
      _qUpper.copy(_qChest).multiply(qX(_q, a[臂])).multiply(qZ(_q, a[臂 + 1])).multiply(qY(_q, a[臂 + 2]));
      this.writeBone(LIMB.upperArm[i], _qUpper, _shoulder);
      this.jointFrom(LIMB.upperArm[i], LIMB.forearm[i], _qUpper, _shoulder, _v);
      _q2.copy(_qUpper).multiply(qX(_q, a[臂 + 3])).multiply(qZ(_q, a[臂 + 4])).multiply(qY(_q, a[臂 + 5]));
      this.writeBone(LIMB.forearm[i], _q2, _v);
      const 腿 = i === 0 ? 21 : 30;
      this.jointFrom(BONE.PELVIS, LIMB.thigh[i], _qPelvis, _pelvis, _hip);
      _qUpper.copy(_qPelvis).multiply(qX(_q, a[腿])).multiply(qZ(_q, a[腿 + 1])).multiply(qY(_q, a[腿 + 2]));
      this.writeBone(LIMB.thigh[i], _qUpper, _hip);
      this.jointFrom(LIMB.thigh[i], LIMB.shin[i], _qUpper, _hip, _knee);
      _q2.copy(_qUpper).multiply(qX(_q, a[腿 + 3])).multiply(qZ(_q, a[腿 + 4])).multiply(qY(_q, a[腿 + 5]));
      this.writeBone(LIMB.shin[i], _q2, _knee);
      this.jointFrom(LIMB.shin[i], LIMB.foot[i], _q2, _knee, _ankle);
      _qa.copy(_q2).multiply(qX(_q, a[腿 + 6])).multiply(qZ(_q, a[腿 + 7])).multiply(qY(_q, a[腿 + 8]));
      this.writeFoot(i, _ankle, _qa, 0);
    }
    return true;
  }

  应用司机姿态(owner) {
    const 编号 = owner && typeof owner === 'object'
      ? (typeof owner.编号 === 'string' ? owner.编号 : (typeof owner.目标id === 'string' ? owner.目标id : ''))
      : '';
    if (!编号) return false;
    if (司机姿态表.size === 0) return false;
    const 条目 = 司机姿态表.get(编号);
    if (!条目) return false;
    const 已过 = 取毫秒() - 条目.起手毫秒;
    if (已过 < 0) return false;
    const 朝向 = Math.atan2(条目.落点X - 条目.起点X, 条目.落点Z - 条目.起点Z);
    if (已过 <= 条目.时长毫秒) {
      const 相位 = 已过 / 条目.时长毫秒;
      const 缓 = 相位 * 相位 * (3 - 2 * 相位);
      const x = 条目.起点X + (条目.落点X - 条目.起点X) * 缓;
      const z = 条目.起点Z + (条目.落点Z - 条目.起点Z) * 缓;
      const 高 = 被拽骨盆高(相位) * this.s;
      if (!this.摆姿(条目.片段, 相位, { x, z, 朝向 }, 高)) {
        司机姿态表.delete(编号);
        return false;
      }
      发布司机姿态挂点(编号, 条目.片段, '被拽出', 相位, x, z, 高, this);
      return true;
    }
    const 起身毫秒 = 仰卧起身时序.duration * 1000;
    const 起身已过 = 已过 - 条目.时长毫秒;
    if (起身已过 <= 起身毫秒) {
      const 秒 = Math.min(仰卧起身时序.duration, 起身已过 / 1000);
      this.x = 条目.落点X;
      this.z = 条目.落点Z;
      this.yaw = 朝向;
      this.vx = this.vz = this.tvx = this.tvz = this.speed = this.gait = this.run = this.sprint = 0;
      const 地面高 = 落点地面高(条目.落点X, 条目.落点Z);
      if (!条目.末姿态) {
        this.摆姿(条目.片段, 1, { x: 条目.落点X, z: 条目.落点Z, 朝向 }, 被拽骨盆高(1) * this.s);
        条目.末姿态 = new Float32Array(this.pose);
      }
      this.solveRise(秒, 地面高, 仰卧起身时序.poses, 仰卧起身时序.kneePole);
      if (秒 < 起身混合比例) {
        this.blendPose(条目.末姿态, 1 - smooth(0, 起身混合比例, 秒));
        this.pelvisY = this.骨世界位置(BONE.PELVIS, _挂点甲).y;
      }
      发布司机姿态挂点(编号, 'rise', '起身', 起身已过 / 起身毫秒, 条目.落点X, 条目.落点Z, this.pelvisY, this);
      return true;
    }
    司机姿态表.delete(编号);
    司机姿态挂点.数 = 司机姿态表.size;
    this.x = 条目.落点X;
    this.z = 条目.落点Z;
    this.yaw = 朝向;
    this.placed = false;
    return false;
  }

  blendPose(from, w) {
    const a = this.pose;
    const bind = this.bind;
    for (let b = 0; b < BONE_COUNT; b++) {
      const o = b * 8, s = a[o + 7] || this.s;
      _q.set(a[o], a[o + 1], a[o + 2], a[o + 3]);
      _q2.set(from[o], from[o + 1], from[o + 2], from[o + 3]);
      _v.copy(bind[b]).multiplyScalar(s).applyQuaternion(_q).add(_v2.set(a[o + 4], a[o + 5], a[o + 6]));
      _knee.copy(bind[b]).multiplyScalar(s).applyQuaternion(_q2).add(_v2.set(from[o + 4], from[o + 5], from[o + 6]));
      _v.lerp(_knee, w);
      _q.slerp(_q2, w);
      this.writeBone(b, _q, _v);
    }
  }

  solve() {
    const s = this.s;
    const g = this.gait;
    const run = this.run;
    const sprint = this.sprint;
    const airB = this.airBlend;
    const yaw = this.yaw;
    const sinY = Math.sin(yaw);
    const cosY = Math.cos(yaw);
    const idle = (1 - g) * (1 - airB);
    const fwdLean = 1 - 1.15 * this.back;
    this.setPelvisRotation();
    _pelvis.set(this.x + cosY * this.sway, this.pelvisY, this.z - sinY * this.sway);
    this.writeBone(BONE.PELVIS, _qPelvis, _pelvis);

    let kneeSplit = 0;
    let ankleSplit = 0;
    for (let i = 0; i < 2; i++) {
      const foot = this.feet[i];
      const footYaw = foot.swing ? foot.swingYaw : foot.yaw;
      this.jointFrom(BONE.PELVIS, LIMB.thigh[i], _qPelvis, _pelvis, _hip);
      const ankle = this.solveLeg(i, _hip, _target.set(foot.ax, foot.ay, foot.az), footYaw);
      const sign = i === 0 ? 1 : -1;
      kneeSplit += sign * ((_knee.x - this.x) * sinY + (_knee.z - this.z) * cosY);
      ankleSplit += sign * ((ankle.x - this.x) * sinY + (ankle.z - this.z) * cosY);
      let pitch = foot.pitch;
      const toe = foot.toe;
      if (foot.swing || (this.wasAirborne && airB > 0.05)) {
        const shinFwd = (_knee.x - ankle.x) * Math.sin(footYaw) + (_knee.z - ankle.z) * Math.cos(footYaw);
        const shinPitch = Math.atan2(shinFwd, _knee.y - ankle.y);
        if (foot.swing) {
          const w = foot.w;
          const followW = Math.sin(Math.PI * w) * (0.5 + 0.5 * run) * (1 - 0.55 * this.back);
          const naturalPitch = shinPitch * 0.9 + 0.12 * run * (1 - this.back);
          pitch = lerp(pitch, naturalPitch, followW);
          pitch = Math.max(shinPitch - 0.42, Math.min(shinPitch + 0.6, pitch));
        } else {
          const airClear = smooth(0.06 * s, 0.22 * s, ankle.y - (foot.py + ANKLE_H * s));
          const airNatural = Math.max(shinPitch - 0.36, Math.min(shinPitch + 0.68, pitch + shinPitch * 0.45));
          pitch = lerp(pitch, airNatural, airB * airClear);
        }
      }
      this.writeFoot(i, ankle, qY(_qa, footYaw).multiply(qX(_q, pitch)), toe);
    }
    this.thighSplit = clampAbs(0.62 * (kneeSplit / (THIGH * s)) + 0.38 * (ankleSplit / (0.62 * s)), 1.35);

    const vyNorm = clampAbs(this.airVel / (5.2 * s), 1.25);
    const jumpProg = clamp01(0.5 - 0.5 * clampAbs(vyNorm, 1));
    const ascentArc = Math.sin(Math.PI * Math.pow(jumpProg, 0.54)); 
    const descendReach = smooth(0.32, 0.92, jumpProg);
    const prepSquat = smooth(0, 0.78, this.jumpPrep) * (1 - 0.55 * smooth(0.82, 1, this.jumpPrep));
    const prepBackswing = Math.sin(Math.PI * smooth(0, 0.88, this.jumpPrep)) * (1 - 0.55 * run);
    const prepDrive = smooth(0.7, 1, this.jumpPrep) * (1 - 0.55 * run);
    const landNorm = this.landDrop / s;
    const breathe = Math.sin(this.time * 1.7) * 0.008 * idle;
    const chestLean = 0.012 + (0.018 * g + (0.065 + 0.035 * sprint) * run) * fwdLean
      + 0.2 * prepSquat * (1 - 0.5 * run) - 0.07 * airB * clamp01(vyNorm) + 1.15 * landNorm;
    _qChest.copy(_qPelvis)
      .multiply(qY(_q, -1.75 * this.pelvisYaw))
      .multiply(qX(_q, chestLean + breathe))
      .multiply(qZ(_q, -0.8 * this.pelvisRoll));
    this.writeBone(BONE.CHEST, _qChest, this.jointFrom(BONE.PELVIS, BONE.CHEST, _qPelvis, _pelvis, _chest));
    const look = Math.sin(this.time * 0.37 + this.seed) * 0.22 * idle * idle;
    const headPitch = 0.015 * idle - 0.02 * run * (1 - this.back) - 0.16 * prepSquat - 0.04 * airB * clamp01(vyNorm) - 0.38 * landNorm;
    qY(_qa, yaw + this.headTurn + look).multiply(qX(_q, headPitch));
    this.writeBone(BONE.HEAD, _qa, this.jointFrom(BONE.CHEST, BONE.HEAD, _qChest, _chest, _v));

    const armSignal = lerp(this.arm, this.thighSplit, 0.65 * g);
    const armScale = this.armSwing * Math.max(g, 0.35 * smooth(0.4, 2.2, Math.abs(this.yawRate)));
    const fwdRun = run * (1 - 0.6 * this.back);
    const moveJump = smooth(0.75, 3.3, this.speed) * (1 - 0.45 * this.back);
    const backScale = 1 - 0.42 * this.back;
    for (let i = 0; i < 2; i++) {
      const side = SIDES[i];
      const drive = -side * armSignal * armScale;
      const posD = 0.5 * (drive + Math.sqrt(drive * drive + 0.015));
      const negD = posD - drive;
      const walkFlex = drive * 0.46;
      const runFlex = -0.03 + posD * (0.58 + 0.1 * sprint) - negD * (0.64 + 0.12 * sprint);
      const prepArmFlex = (-0.52 * prepBackswing + 0.42 * prepDrive) * backScale;
      const landArmFlex = landNorm * 0.78 * (1 - 0.65 * run) * (1 - 0.5 * this.back);
      const groundFlex = lerp(walkFlex, runFlex, fwdRun) + idle * 0.01 + prepArmFlex + landArmFlex;

      const oppLead = -side * this.jumpLead;
      const launchUp = 1 - smooth(0.06, 0.56, jumpProg);
      const jumpStandFlex = ((0.64 * launchUp + 0.16 * ascentArc) * (1 - descendReach) - 0.18 * descendReach) * backScale;
      const jumpRunFlex = oppLead > 0
        ? lerp(0.88, 0.22, descendReach)
        : lerp(-0.56, -0.14, descendReach);
      const airFlex = lerp(jumpStandFlex, jumpRunFlex, moveJump);
      const flex = lerp(groundFlex, airFlex, airB);

      const jumpAbd = 0.14 + 0.2 * Math.sin(Math.PI * jumpProg) + (oppLead < 0 ? 0.08 * moveJump : 0);
      const abduction = 0.095 + (this.girth - 1) * 0.35 + run * (0.06 + 0.03 * sprint) + this.back * run * 0.05
        + 0.1 * prepSquat + airB * jumpAbd + landNorm * 1.65;
      const crossIn = -side * ((0.05 * g + (0.16 + 0.08 * sprint) * fwdRun) * Math.min(1.1, posD) * (1 - airB)
        + (0.1 * (1 - moveJump) + 0.18 * moveJump) * airB * Math.max(0, airFlex));
      this.jointFrom(BONE.CHEST, LIMB.upperArm[i], _qChest, _chest, _shoulder);
      _qUpper.copy(_qChest)
        .multiply(qZ(_q, side * (abduction - ARM_BIND_ABDUCTION)))
        .multiply(qY(_q, crossIn))
        .multiply(qX(_q, -flex));
      this.writeBone(LIMB.upperArm[i], _qUpper, _shoulder);
      const walkElbow = 0.14 * idle + 0.075 * g + 0.42 * posD;
      const runElbow = (1.14 + 0.08 * sprint) + posD * (0.38 + 0.1 * sprint) - negD * 0.1;
      const prepElbow = 0.42 * prepBackswing + 1.15 * prepDrive;
      const groundElbow = lerp(walkElbow, runElbow, fwdRun) + prepElbow + landNorm * 1.95 * (1 - 0.65 * run);
      const standAirElbow = (1.28 * launchUp + 0.48 * ascentArc) * (1 - 0.8 * descendReach) + 0.2 * descendReach;
      const runAirElbow = oppLead > 0 ? lerp(1.38, 1.1, descendReach) : lerp(0.95, 1.08, descendReach);
      const airElbow = lerp(standAirElbow, runAirElbow, moveJump);
      const elbow = lerp(groundElbow, airElbow, airB);
      this.jointFrom(LIMB.upperArm[i], LIMB.forearm[i], _qUpper, _shoulder, _v);
      this.writeBone(LIMB.forearm[i], _q2.copy(_qUpper).multiply(qX(_q, -elbow)), _v);
    }
  }

  ride(root, crank, { seat, bars, gripHalf = 0.22, bracket, crankLength = 0.17 }) {
    const s = this.s;
    this.gait = 0;
    this.run = 0;
    root.updateWorldMatrix(true, false);
    root.matrixWorld.decompose(_rootPos, _qRoot, _v);
    const toWorld = (local) => local.applyQuaternion(_qRoot).add(_rootPos);

    qX(_qPelvis, 0.42).premultiply(_qRoot);
    toWorld(_pelvis.set(0, seat.y + 0.055 * s, seat.z + 0.03));
    this.writeBone(BONE.PELVIS, _qPelvis, _pelvis);
    _qChest.copy(_qPelvis).multiply(qX(_q, 0.2));
    this.writeBone(BONE.CHEST, _qChest, this.jointFrom(BONE.PELVIS, BONE.CHEST, _qPelvis, _pelvis, _chest));
    _qa.copy(_qRoot).multiply(qX(_q, -0.12));
    this.jointFrom(BONE.CHEST, BONE.HEAD, _qChest, _chest, _v);
    this.writeBone(BONE.HEAD, _qa, _v);
    this.headPosition = (this.headPosition || new THREE.Vector3()).copy(_v);
    this.headQuaternion = (this.headQuaternion || new THREE.Quaternion()).copy(_qa);

    _fwd.set(0, 0, 1).applyQuaternion(_qRoot);
    this.yaw = Math.atan2(_fwd.x, _fwd.z);
    for (let i = 0; i < 2; i++) {
      const side = SIDES[i];
      this.jointFrom(BONE.CHEST, LIMB.upperArm[i], _qChest, _chest, _shoulder);
      toWorld(_target.set(side * gripHalf, bars.y + 0.02, bars.z - 0.07));
      _pole.set(side * 0.6, -1, -0.4).applyQuaternion(_qRoot);
      this.limb(LIMB.upperArm[i], LIMB.forearm[i], _shoulder, _target, UPPER_ARM * s, (FOREARM + 0.07) * s, _pole, _fwd, side * ARM_BIND_ABDUCTION);

      const a = crank + (i === 0 ? 0 : Math.PI);
      const footPitch = 0.16 + 0.16 * Math.cos(a) - 0.1 * Math.sin(a);
      qX(_q2, footPitch);
      _v2.set(0, TOE_JOINT.y * s - 0.012, TOE_JOINT.z * s * 0.85).applyQuaternion(_q2);
      _target.set(side * 0.1, bracket.y - Math.cos(a) * crankLength, bracket.z - Math.sin(a) * crankLength).sub(_v2);
      toWorld(_target);
      this.jointFrom(BONE.PELVIS, LIMB.thigh[i], _qPelvis, _pelvis, _hip);
      const ankle = this.solveLeg(i, _hip, _target, this.yaw);
      this.writeFoot(i, ankle, _qa.copy(_qRoot).multiply(qX(_q, footPitch)), 0);
    }
  }
}


const _ragdollFrames = [];
function ragdollFrames(female) {
  if (_ragdollFrames[female]) return _ragdollFrames[female];
  const basis = 行人骨架.prototype.basis;
  const p = RAGDOLL_BIND[female].map(([, x, y, z]) => new THREE.Vector3(x, y, z));
  const R = RAGDOLL_INDEX;
  const v = (a, b) => new THREE.Vector3().subVectors(p[a], p[b]);
  const frame = (up, front) => basis(up, front, new THREE.Quaternion()).clone();
  const hip = new THREE.Vector3().addVectors(p[R.HIP_L], p[R.HIP_R]).multiplyScalar(0.5);
  const spineUp = new THREE.Vector3().subVectors(p[R.SPINE], hip);
  const pelvis = frame(spineUp, new THREE.Vector3().crossVectors(v(R.HIP_L, R.HIP_R), spineUp));
  const shoulders = v(R.SHOULDER_L, R.SHOULDER_R);
  const chestUp = v(R.NECK, R.SPINE);
  const headUp = v(R.HEAD, R.NECK);
  const out = {
    pelvis: pelvis.clone().invert(),
    pelvisJoint: BIND[female][BONE.PELVIS].clone().sub(hip),
    chest: frame(chestUp, new THREE.Vector3().crossVectors(shoulders, chestUp)).invert(),
    head: frame(headUp, new THREE.Vector3().crossVectors(shoulders, headUp)).invert(),
    upperArm: [], forearm: [], thigh: [], shin: [], foot: null
  };
  const front = new THREE.Vector3(0, 0, 1);
  for (let i = 0; i < 2; i++) {
    const sfx = i ? '_R' : '_L';
    for (const [upper, lower, root, mid, end] of [
      ['upperArm', 'forearm', 'SHOULDER', 'ELBOW', 'WRIST'], ['thigh', 'shin', 'HIP', 'KNEE', 'ANKLE']
    ]) {
      const q = frame(v(R[root + sfx], R[mid + sfx]), front);
      const across = new THREE.Vector3(1, 0, 0).applyQuaternion(q);
      const down = v(R[mid + sfx], R[end + sfx]);
      out[upper][i] = q.clone().invert();
      out[lower][i] = frame(down, new THREE.Vector3().crossVectors(across, down)).invert();
      if (upper === 'thigh' && i === 0) {
        const foot = v(R.TOE_L, R.ANKLE_L);
        out.foot = frame(new THREE.Vector3().crossVectors(foot, across), foot).invert();
      }
    }
  }
  return (_ragdollFrames[female] = out);
}

const 起身混合比例 = 0.4; 
const 俯卧起身时序 = {
  kneePole: null,
  poses: [
    [0,    0.135, 1.49, 1.45, 1.10, 0.08, 0.60, 0.32, 0.16, -0.80, 0.19, -0.76, 1.4],
    [0.43, 0.135, 1.49, 1.45, 1.10, 0.08, 0.60, 0.32, 0.16, -0.80, 0.19, -0.76, 1.4],
    [0.83, 0.40,  1.10, 1.00, 0.25, 0.11, 0.57, 0.30, 0.10, -0.44, 0.12, -0.50, 0.9],
    [1.18, 0.65,  0.55, 0.60, 0.10, 0.62, 0.40, 0.27, 0.08, 0.15,  0.12, -0.35, 0.3],
    [1.48, 0.83,  0.20, 0.30, 0.08, 0.80, 0.20, 0.25, 0.08, 0.03,  0.08, -0.03, 0],
    [1.78, 0.957, 0.035, 0.05, 0.05, 0.82, 0.03, 0.23, 0.08, 0,    0.08, 0,     0]
  ]
};
const 仰卧起身时序 = {
  kneePole: [0.15, 0.5, 1],
  poses: [
    [0,    0.11,  -1.5,  -1.52, -1.4,  0.05, -0.08, 0.3,  0.11, 0.86, 0.11, 0.84, -1.2,  0],
    [0.4,  0.11,  -1.5,  -1.52, -1.4,  0.05, -0.08, 0.3,  0.11, 0.86, 0.11, 0.84, -1.2,  0],
    [0.85, 0.12,  -1.15, -0.95, -0.55, 0.05, -0.26, 0.3,  0.11, 0.56, 0.11, 0.6,  -0.35, 0],
    [1.3,  0.13,  -0.3,  -0.05, 0.1,   0.05, -0.2,  0.3,  0.08, 0.44, 0.08, 0.46, 0,     0],
    [1.75, 0.42,  0.75,  0.95,  0.6,   0.07, 0.42,  0.28, 0.08, 0.44, 0.08, 0.46, 0,     0.28],
    [2.2,  0.74,  0.42,  0.48,  0.25,  0.6,  0.5,   0.27, 0.08, 0.44, 0.08, 0.46, 0,     0.42],
    [2.65, 0.957, 0.035, 0.05,  0.05,  0.82, 0.48,  0.23, 0.08, 0.45, 0.08, 0.45, 0,     0.45]
  ]
};
for (const rise of [俯卧起身时序, 仰卧起身时序]) {
  const last = rise.poses[rise.poses.length - 1];
  rise.duration = last[0];
  rise.forward = last.length > 13 ? last[13] : 0; 
}

export {
  BONE as 行人骨骼表, 构建行人几何体, 创建行人材质, 行人群, 行人骨架, 俯卧起身时序, 仰卧起身时序,
  起身混合比例, 断肢池, 断肢码, PART as 行人部件表
};
