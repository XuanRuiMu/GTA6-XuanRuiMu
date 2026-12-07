import * as THREE from 'three/webgpu';
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
import { 取车型零件, 车型表 } from '../../../shared/domain/载具零件表.js';
import { 规范化改装 } from '../../../shared/domain/载具改装.js';

const 可几何化零件 = new Set(['天线', '排气管', '牌照', '雨刷', '制动卡钳']);

export function 取载具改装(实体) {
  if (!实体) return {};
  return 规范化改装(实体.改装 ?? 实体.改装等级);
}

export function 同步载具改装(实体, 改装) {
  const 值 = 规范化改装(改装);
  if (!实体) return 值;
  实体.改装 = 值;
  实体.改装等级 = 值;
  return 值;
}

function 解析车型(名称) {
  return 车型表.includes(名称) ? 名称 : 'sedan';
}

export function 构建零件几何体(车型, 档, 部件编号) {
  const 型 = 解析车型(车型);
  const 结果 = [];
  for (const 项 of 取车型零件(型)) {
    if (!可几何化零件.has(项.零件)) continue;
    if (!项.保留档位.includes(档)) continue;
    const [宽, 高, 厚] = 项.尺寸;
    const [x, y, z] = 项.偏移;
    const 侧们 = 项.镜像 ? [x, -x] : [x];
    for (const 侧 of 侧们) {
      const 盒 = new THREE.BoxGeometry(宽, 高, 厚).translate(侧, y, z);
      结果.push(部件(盒, 部件编号));
    }
  }
  return 结果;
}


function 部件(geometry, id) {
  const g = geometry.index ? geometry : mergeVertices(geometry);
  if (!g.attributes.uv) {
    g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2));
  }
  g.setAttribute('partId', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count).fill(id), 1));
  return g;
}

function 镜像截面(right, center, z) {
  const pts = [];
  for (const [x, y] of right) pts.push(new THREE.Vector3(-x, y, z));
  if (center) pts.push(new THREE.Vector3(center[0], center[1], z));
  for (let i = right.length - 1; i >= 0; i--) pts.push(new THREE.Vector3(right[i][0], right[i][1], z));
  return pts;
}

function 圆角矩形形状(hw, hh, r) {
  const s = new THREE.Shape();
  s.moveTo(-hw + r, -hh);
  s.lineTo(hw - r, -hh);
  s.quadraticCurveTo(hw, -hh, hw, -hh + r);
  s.lineTo(hw, hh - r);
  s.quadraticCurveTo(hw, hh, hw - r, hh);
  s.lineTo(-hw + r, hh);
  s.quadraticCurveTo(-hw, hh, -hw, hh - r);
  s.lineTo(-hw, -hh + r);
  s.quadraticCurveTo(-hw, -hh, -hw + r, -hh);
  return s;
}

function 圆角盒(hw, hh, depth, r, bevel = 0.012) {
  const g = new THREE.ExtrudeGeometry(圆角矩形形状(hw - bevel, hh - bevel, Math.max(0.002, r - bevel)), {
    depth: Math.max(0.001, depth - 2 * bevel),
    bevelEnabled: true,
    bevelThickness: bevel,
    bevelSize: bevel,
    bevelSegments: 1,
    curveSegments: 2
  });
  return g.translate(0, 0, -(depth - 2 * bevel) / 2);
}

export { 部件, 镜像截面, 圆角矩形形状, 圆角盒 };
