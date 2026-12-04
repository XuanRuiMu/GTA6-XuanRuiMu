import * as THREE from 'three/webgpu';
import { cityUniforms } from './tsl-materials.js';
import {
  Fn,
  If,
  float,
  vec2,
  vec3,
  vec4,
  color,
  attribute,
  varying,
  vertexStage,
  atan,
  sin,
  abs,
  fract,
  floor,
  min,
  max,
  clamp,
  mix,
  step,
  smoothstep,
  select,
  sqrt,
  dot,
  pow,
  length,
  fwidth,
  normalView,
  positionViewDirection,
  instanceIndex
} from 'three/tsl';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { LoftGeometry } from 'three/addons/geometries/LoftGeometry.js';
import { part, mirrorSection, roundedBox } from './vehicles.js';
import { CAR_PARTS, buildBodyLoft, carBodyHalfWidthAt, viewRayDerivatives, objectViewRay, throughGlass } from './cars.js';

const BUS_PARTS = {
  BODY: 0,
  TRIM: 1,
  POD: 2,
  FAIRING: 3
};

const BUS_SPEC = {
  name: 'bus',
  headlight: [0.89, 0.78], 
  zFront: 5.9,
  zRear: -6.22,
  wheelRadius: 0.5,
  wheelZ: 3.6,
  wheelX: 1.12,
  archGap: 0.085,
  archFlare: 0.012,
  tuck: 0.035,
  stationStep: 0.92,
  lowerRound: 3.4,
  upperRound: 7.5,
  upperSamples: [0.35, 0.66, 0.89, 1],
  halfWidth: [[5.9, 1.3], [-6.22, 1.3]],
  sill: [[5.9, 0.35], [-6.22, 0.36]],
  shoulder: [[5.9, 0.98], [-6.22, 0.98]],
  edge: [[5.9, 2.94], [-6.22, 2.94]],
  crown: [[5.9, 0.04], [-6.22, 0.04]],
  tumble: [[5.9, 0.055], [-6.22, 0.055]],
  nose: { halfWidth: [0.28, 1.06, 2.2], edge: [0.26, 2.74, 2], crown: [0.26, 0.006, 2], sill: [0.08, 0.42, 2], shoulder: [0.2, 0.92, 2] },
  tail: { halfWidth: [0.22, 1.12, 2.2], edge: [0.2, 2.78, 2], crown: [0.2, 0.006, 2], sill: [0.1, 0.46, 2], shoulder: [0.18, 0.94, 2] },
  rake: 0.22, 
  window: [1.22, 2.42], 
  frontDoor: [4.36, 5.42], 
  rearDoor: [-2.06, -1.02]
};

function busRake(y, z, x = 0) {
  const s = BUS_SPEC;
  const alongF = Math.min(1, Math.max(0, (z - (s.zFront - 1.15)) / 1.15));
  const upF = Math.min(1, Math.max(0, (y - 1.1) / 1.72));
  const noseBow = alongF * alongF * (0.028 * x * x + Math.max(0, 1.12 - y) * 0.035);
  const alongR = Math.min(1, Math.max(0, (s.zRear + 0.75 - z) / 0.75));
  const upR = Math.min(1, Math.max(0, (y - 1.38) / 1.5));
  const tailTaper = -0.055 * alongR * alongR * Math.pow(upR, 1.25);
  return s.rake * alongF * alongF * Math.pow(upF, 1.22) + noseBow + tailTaper;
}

function buildLoftedBusBodyGeometry() {
  const s = BUS_SPEC;
  const body = buildBodyLoft(s, 1);
  const pos = body.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    pos.setZ(i, z - busRake(y, z, x));
  }
  body.computeVertexNormals();
  const parts = [part(body, BUS_PARTS.BODY)];

  const roofY = s.edge[0][1] + s.crown[0][1] - 0.03;
  const fairingStations = [
    [4.68, 0.92, 0.01, 0.005],
    [4.12, 1.08, 0.22, 0.035],
    [3.35, 1.13, 0.26, 0.04],
    [-0.35, 1.13, 0.26, 0.04],
    [-0.85, 1.12, 0.2, 0.035],
    [-5.55, 1.11, 0.19, 0.035],
    [-5.95, 0.98, 0.02, 0.008]
  ];
  const fairingSections = fairingStations.map(([z, hw, h, cr]) =>
    mirrorSection(
      [
        [hw, roofY],
        [hw - 0.035, roofY + h * 0.68],
        [hw - 0.12, roofY + h],
        [hw * 0.45, roofY + h + cr * 0.8]
      ],
      [0, roofY + h + cr],
      z
    )
  );
  parts.push(part(new LoftGeometry(fairingSections, { closed: false }), BUS_PARTS.FAIRING));

  parts.push(part(roundedBox(0.88, 0.065, 2.5, 0.08, 0.025).translate(0, roofY + 0.22, -3.35), BUS_PARTS.POD));
  parts.push(part(roundedBox(0.84, 0.06, 2.7, 0.08, 0.025).translate(0, roofY + 0.27, 1.45), BUS_PARTS.POD));

  const zNose = s.zFront - busRake(0.48, s.zFront, 0);
  parts.push(part(roundedBox(1.27, 0.13, 0.26, 0.075, 0.028).translate(0, 0.47, zNose - 0.02), BUS_PARTS.TRIM));
  parts.push(part(roundedBox(1.26, 0.125, 0.24, 0.065, 0.028).translate(0, 0.46, s.zRear + 0.03), BUS_PARTS.TRIM));
  const rackZ = zNose + 0.14;
  parts.push(part(roundedBox(0.54, 0.022, 0.045, 0.018, 0.007).translate(0, 0.96, rackZ + 0.03), BUS_PARTS.TRIM));
  parts.push(part(roundedBox(0.5, 0.02, 0.045, 0.016, 0.007).translate(0, 0.68, rackZ), BUS_PARTS.TRIM));
  for (const side of [-1, 1]) {
    parts.push(part(new THREE.BoxGeometry(0.032, 0.34, 0.032).rotateX(-0.1).translate(side * 0.49, 0.81, rackZ + 0.015), BUS_PARTS.TRIM));
    parts.push(part(new THREE.BoxGeometry(0.024, 0.28, 0.024).rotateX(-0.1).translate(side * 0.18, 0.81, rackZ + 0.015), BUS_PARTS.TRIM));
  }

  for (const side of [-1, 1]) {
    const mountY = side < 0 ? 2.48 : 2.16;
    const headY = side < 0 ? 2.28 : 1.98;
    const stalk = new THREE.BoxGeometry(0.036, 0.036, 0.44)
      .rotateX(0.32)
      .rotateY(side * 0.42)
      .translate(side * 1.27, mountY - 0.06, s.zFront - 0.06);
    const head = roundedBox(0.072, 0.19, 0.055, 0.026, 0.01).translate(side * 1.37, headY, s.zFront + 0.08);
    parts.push(part(stalk, BUS_PARTS.TRIM), part(head, BUS_PARTS.TRIM));
  }

  const wellR = s.wheelRadius + s.archGap + 0.008;
  const wellDepth = 0.36;
  for (const side of [-1, 1]) {
    for (const z of [-s.wheelZ, s.wheelZ]) {
      const cyl = new THREE.CylinderGeometry(wellR, wellR, wellDepth, 10, 1, true, -0.28, Math.PI + 0.56)
        .scale(-1, 1, 1)
        .rotateZ(-Math.PI * 0.5)
        .translate(side * (s.wheelX - 0.02), s.wheelRadius, z);
      const backOut = new THREE.CircleGeometry(wellR, 10, -0.28, Math.PI + 0.56)
        .rotateY(side * Math.PI * 0.5)
        .translate(side * (s.wheelX - 0.19), s.wheelRadius, z);
      const backIn = new THREE.CircleGeometry(wellR, 10, -0.28, Math.PI + 0.56)
        .rotateY(-side * Math.PI * 0.5)
        .translate(side * (s.wheelX - 0.19), s.wheelRadius, z);
      parts.push(part(cyl, BUS_PARTS.TRIM), part(backOut, BUS_PARTS.TRIM), part(backIn, BUS_PARTS.TRIM));
    }
  }
  return mergeGeometries(parts);
}

function buildBusSignGeometry() {
  const s = BUS_SPEC;
  const panels = [];
  const yF = 2.56;
  const z0 = s.zFront - busRake(yF - 0.13, s.zFront, 0);
  const z1 = s.zFront - busRake(yF + 0.13, s.zFront, 0);
  const front = new THREE.PlaneGeometry(1.94, 0.27);
  front.rotateX(-Math.atan2(z0 - z1, 0.26));
  front.translate(0, yF, (z0 + z1) * 0.5 + 0.014);
  panels.push(front);
  const sideZ = 3.74;
  const sideY = 2.26;
  const side = new THREE.PlaneGeometry(1.08, 0.19).rotateY(-Math.PI / 2);
  side.translate(-(carBodyHalfWidthAt(s, sideZ, sideY) + 0.007), sideY, sideZ);
  panels.push(side);
  const yR = 2.58;
  const zR0 = s.zRear - busRake(yR - 0.1, s.zRear, -0.45);
  const zR1 = s.zRear - busRake(yR + 0.1, s.zRear, -0.45);
  const rear = new THREE.PlaneGeometry(0.52, 0.21);
  const uv = rear.attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setX(i, uv.getX(i) * 0.29);
  rear.rotateY(Math.PI);
  rear.rotateX(Math.atan2(zR1 - zR0, 0.2));
  rear.translate(-0.45, yR, (zR0 + zR1) * 0.5 - 0.012);
  panels.push(rear);
  return mergeGeometries(panels);
}

function buildBusWheelGeo(side) {
  const r = BUS_SPEC.wheelRadius;
  const w = 0.3;
  const rimR = r * 0.59;
  const tyre = new THREE.LatheGeometry(
    [
      new THREE.Vector2(rimR, -w * 0.48),
      new THREE.Vector2(r * 0.95, -w * 0.44),
      new THREE.Vector2(r, -w * 0.28),
      new THREE.Vector2(r, w * 0.28),
      new THREE.Vector2(r * 0.95, w * 0.44),
      new THREE.Vector2(rimR, w * 0.48)
    ],
    22
  );
  const disc = new THREE.LatheGeometry(
    [
      new THREE.Vector2(rimR, w * 0.48),
      new THREE.Vector2(rimR * 0.92, w * 0.42),
      new THREE.Vector2(rimR * 0.72, w * 0.18),
      new THREE.Vector2(0.115, w * 0.22)
    ],
    22
  );
  const backDisc = new THREE.LatheGeometry(
    [
      new THREE.Vector2(0, -w * 0.18),
      new THREE.Vector2(rimR * 0.75, -w * 0.18),
      new THREE.Vector2(rimR, -w * 0.48)
    ],
    14
  );
  const cap = new THREE.CylinderGeometry(0.095, 0.118, 0.13, 14).translate(0, w * 0.26, 0);
  const parts = [
    part(tyre, CAR_PARTS.TYRE),
    part(disc, CAR_PARTS.ALLOY),
    part(backDisc, CAR_PARTS.ALLOY),
    part(cap, CAR_PARTS.ALLOY)
  ];
  for (const g of parts) g.rotateZ(-side * Math.PI * 0.5);
  return mergeGeometries(parts);
}

let _busWheelMat = null;

function createBusWheelMaterial() {
  if (_busWheelMat) return _busWheelMat;
  const p = attribute('position', 'vec3');
  const partId = attribute('partId', 'float');
  const isTyre = step(abs(partId.sub(CAR_PARTS.TYRE)), 0.25);
  const radial = length(vec2(p.z, p.y));
  const theta = atan(p.y, p.z);
  const fwZY = max(vec2(fwidth(p.z), fwidth(p.y)), vec2(0.0015)).toVar();
  const radDir = vec2(p.z, p.y).div(max(radial, 0.0001));
  const fwRing = abs(radDir.x).mul(fwZY.x).add(abs(radDir.y).mul(fwZY.y));
  const fwTan = abs(radDir.y).mul(fwZY.x).add(abs(radDir.x).mul(fwZY.y));
  const fwRound = max(fwRing, fwTan);
  const covAt = (r, d, w) => clamp(float(0.5).sub(d.sub(r).div(w)), 0.0, 1.0);
  const band = (d, h, w) => clamp(min(d.add(h), w.mul(0.5)).sub(max(d.sub(h), w.mul(-0.5))).div(w), 0.0, 1.0);
  const detailFade = (w) => smoothstep(0.036, 0.008, w);

  const a10 = fract(theta.mul(1.5915494).add(0.5)).sub(0.5).mul(0.6283185);
  const lugArc = radial.mul(a10);
  const dLug = length(vec2(radial.sub(0.175), lugArc));
  const lugs = covAt(0.015, dLug, fwRound).mul(detailFade(fwRound));
  const dTag = length(vec2(radial.sub(0.192), lugArc));
  const indicators = covAt(0.011, dTag, fwRound)
    .mul(float(1.0).sub(covAt(0.009, dLug, fwRound)))
    .mul(detailFade(fwRound));

  const a5 = fract(theta.sub(0.31).mul(0.7957747).add(0.5)).sub(0.5).mul(1.256637);
  const dVent = length(vec2(radial.sub(0.238), radial.mul(a5).mul(0.85)));
  const vents = covAt(0.03, dVent, fwRound).mul(smoothstep(0.06, 0.015, fwRound));

  const rimLip = band(radial.sub(0.282), 0.008, fwRing);
  const dishShade = smoothstep(0.16, 0.27, radial).mul(0.22).add(0.78);
  const steelBase = color(0xdce2e8).mul(dishShade).mul(float(1.0).sub(rimLip.mul(0.35)));
  const withVents = mix(steelBase, color(0x101317), vents.mul(0.92));
  const withHub = mix(withVents, color(0x22262b), covAt(0.115, radial, fwRing));
  const hubCapCenter = mix(withHub, color(0x3a4048), covAt(0.068, radial, fwRing));
  const withIndicators = mix(hubCapCenter, color(0xe84818), indicators.mul(0.85));
  const disc = mix(withIndicators, color(0x1e2228), lugs.mul(0.88));

  const scuffRib = band(radial.sub(0.41), 0.008, fwRing).mul(0.06);
  const sidewall = smoothstep(0.295, 0.36, radial).mul(float(1.0).sub(smoothstep(0.44, 0.495, radial).mul(0.22))).mul(0.28).add(0.72).add(scuffRib);
  const tread = smoothstep(0.38, 0.52, fract(theta.mul(7.64))).mul(smoothstep(0.45, 0.48, radial)).mul(detailFade(fwTan)).mul(0.07);
  const mat = new THREE.MeshStandardNodeMaterial();
  mat.colorNode = mix(disc, color(0x16181b).mul(sidewall.add(tread)), isTyre);
  mat.roughnessNode = mix(mix(float(0.32), float(0.78), max(vents, smoothstep(0.12, 0.1, radial))), float(0.86), isTyre);
  mat.metalnessNode = mix(mix(float(0.55), float(0.15), vents), float(0.02), isTyre);
  _busWheelMat = mat;
  return mat;
}

let _busLoftedMat = null;

const SALOON = {
  wall: 1.16, 
  floor: 0.42,
  ceiling: 2.66,
  front: BUS_SPEC.zFront - 0.45, 
  back: BUS_SPEC.zRear + 0.4,
  step: [-2.2, 0.72], 
  sideSeats: [1.15, 2.95], 
  rows: [0.62, -0.16, -2.5, -3.28, -4.06, -4.84], 
  bench: -5.5,
  wheelArch: [3.0, 4.2] 
};
const RIDER_SKIN = [0xe0b090, 0xc68863, 0xa96f4c, 0x8a5535, 0x5a3424];
const RIDER_CLOTHES = [0x1a1c22, 0x4a5060, 0x2a3a5a, 0x8a8478, 0x5a2a2a, 0x2f4a3a, 0xb8b2a6, 0x6b2f3e];
const AD_CARDS = [0xd8432f, 0x2a64b0, 0xf0c419, 0x3b8f55, 0xe6e2da, 0x7a3c8c];

function pickHex(hexArray, t) {
  let acc = color(hexArray[0]);
  for (let i = 1; i < hexArray.length; i++) acc = mix(acc, color(hexArray[i]), step(float(i), t.mul(hexArray.length)));
  return acc;
}

function busInterior(o, d, hash) {
  const S = SALOON;
  const [wy0, wy1] = BUS_SPEC.window;
  const far = float(1e4);
  const sgn = step(0.0, d).mul(2.0).sub(1.0);
  const inv = vec3(1.0).div(d.add(sgn.mul(1e-5)));
  const ahead = (t) => select(t.greaterThan(0.0), t, far);

  const tSide = ahead(sgn.x.mul(S.wall).sub(o.x).mul(inv.x));
  const tUp = ahead(select(d.y.greaterThan(0.0), float(S.ceiling).sub(o.y), float(S.floor).sub(o.y)).mul(inv.y));
  const tEnd = ahead(select(d.z.greaterThan(0.0), float(S.front).sub(o.z), float(S.back).sub(o.z)).mul(inv.z));
  const tBest = min(tSide, min(tUp, tEnd)).toVar();
  const h = o.add(d.mul(tBest));
  const isSide = step(tSide, min(tUp, tEnd));
  const isUp = step(tUp, min(tSide, tEnd)).mul(float(1.0).sub(isSide));
  const isEnd = float(1.0).sub(max(isSide, isUp));
  const ceilingHit = isUp.mul(step(0.0, d.y));
  const frame = max(step(abs(fract(h.z.mul(0.76).add(0.18)).sub(0.5)), 0.03), step(abs(h.y.sub(2.08)), 0.015));
  const doors = step(h.x, 0.0).mul(max(
    step(abs(h.z.sub(4.89)), 0.48),
    step(abs(h.z.add(1.54)), 0.48)
  )).mul(step(S.floor + 0.08, h.y)).mul(step(h.y, 2.3));
  const farWindow = max(step(wy0, h.y).mul(step(h.y, wy1)).mul(float(1.0).sub(frame)), doors).mul(isSide);
  const windshield = step(1.15, h.y).mul(step(h.y, 2.3)).mul(step(0.0, d.z)).mul(isEnd);
  const seeThrough = max(farWindow, windshield);
  const sideSeatZone = step(S.sideSeats[0], h.z).mul(step(h.z, S.sideSeats[1]));
  const seatBackOnWall = sideSeatZone.mul(step(S.floor + 0.46, h.y)).mul(step(h.y, S.floor + 1.02));
  const cardIndex = floor(h.z.div(0.66));
  const cardGap = step(0.46, abs(fract(h.z.div(0.66)).sub(0.5)));
  const card = pickHex(AD_CARDS, fract(sin(cardIndex.mul(12.9898).add(hash.mul(78.233))).mul(43758.5453)));
  const wallCol = select(h.y.greaterThan(wy1 + 0.02),
    mix(card, color(0xd9dcdf), max(cardGap, step(h.y, wy1 + 0.04))),
    mix(color(0x8a939b), color(0x2f4f8a), seatBackOnWall));
  const strip = step(abs(abs(h.x).sub(0.66)), 0.09);
  const ceilingCol = mix(mix(color(0xcfd3d7), color(0xb4b9be), step(abs(h.x), 0.25)), color(0xffffff), strip);
  const shell = select(isSide.greaterThan(0.5), mix(wallCol, color(0x1b1e22), frame.mul(step(wy0, h.y)).mul(step(h.y, wy1))),
    select(ceilingHit.greaterThan(0.5), ceilingCol, select(isUp.greaterThan(0.5), color(0x3e4246), color(0x8a939b))));
  const col = vec3(mix(shell, throughGlass(d), seeThrough)).toVar();
  const inside = float(1.0).sub(seeThrough).toVar();
  const hit = (t, c) => {
    const nearer = step(t, tBest);
    tBest.assign(mix(tBest, t, nearer));
    col.assign(mix(col, c, nearer));
    inside.assign(max(inside, nearer));
  };

  const box = (lo, hi) => {
    const t0 = vec3(...lo).sub(o).mul(inv);
    const t1 = vec3(...hi).sub(o).mul(inv);
    const tNear = max(max(min(t0.x, t1.x), min(t0.y, t1.y)), min(t0.z, t1.z));
    const tFar = min(min(max(t0.x, t1.x), max(t0.y, t1.y)), max(t0.z, t1.z));
    return select(tNear.lessThan(tFar).and(tNear.greaterThan(0.0)), tNear, far);
  };
  const dxz = max(d.x.mul(d.x).add(d.z.mul(d.z)), 1e-6);
  const pole = (x, z, y0, y1, r = 0.02) => {
    const ox = o.x.sub(x);
    const oz = o.z.sub(z);
    const t = ox.mul(d.x).add(oz.mul(d.z)).negate().div(dxz);
    const cx = ox.add(d.x.mul(t));
    const cz = oz.add(d.z.mul(t));
    const y = o.y.add(d.y.mul(t));
    return select(cx.mul(cx).add(cz.mul(cz)).lessThan(r * r).and(y.greaterThan(y0)).and(y.lessThan(y1)), ahead(t), far);
  };
  const dxy = max(d.x.mul(d.x).add(d.y.mul(d.y)), 1e-6);
  const rail = (x, y, r = 0.018) => {
    const ox = o.x.sub(x);
    const oy = o.y.sub(y);
    const t = ox.mul(d.x).add(oy.mul(d.y)).negate().div(dxy);
    const cx = ox.add(d.x.mul(t));
    const cy = oy.add(d.y.mul(t));
    const z = o.z.add(d.z.mul(t));
    return select(cx.mul(cx).add(cy.mul(cy)).lessThan(r * r).and(z.greaterThan(S.back)).and(z.lessThan(S.front - 0.6)), ahead(t), far);
  };
  const ellipsoid = (center, radii) => {
    const oc = o.sub(center).div(radii);
    const dd = d.div(radii);
    const a = dot(dd, dd);
    const b = dot(oc, dd);
    const disc = b.mul(b).sub(a.mul(dot(oc, oc).sub(1.0)));
    return select(disc.greaterThan(0.0), ahead(b.negate().sub(sqrt(max(disc, 0.0))).div(a)), far);
  };
  const zExit = o.z.add(d.z.mul(tBest));
  const zLo = min(o.z, zExit).toVar();
  const zHi = max(o.z, zExit).toVar();
  const crosses = (z0, z1, fn) => If(zHi.greaterThan(z0).and(zLo.lessThan(z1)), fn);
  const SEAT = color(0x2f4f8a);
  const SEAT_GREY = color(0x5d656e);
  const YELLOW = color(0xd8ad1c);
  const person = (x, z, seatY, pick, standing) => {
    const clothes = pickHex(RIDER_CLOTHES, fract(pick.mul(5.3)));
    const skin = pickHex(RIDER_SKIN, fract(pick.mul(3.1)));
    const hips = standing ? seatY + 0.86 : seatY;
    const headY = hips + 0.74;
    const tHead = ellipsoid(vec3(x, headY, z), vec3(0.08, 0.105, 0.095));
    const hairTop = step(headY + 0.03, o.y.add(d.y.mul(tHead)));
    hit(tHead, mix(skin, pickHex([0x1a1512, 0x3a2a1a, 0x6e6862, 0x584022], fract(pick.mul(7.7))), hairTop));
    const xo = (k) => (typeof x === 'number' ? x + k : x.add(k));
    const tTorso = box([xo(-0.2), hips, z - 0.11], [xo(0.2), hips + 0.6, z + 0.11]);
    hit(tTorso, clothes.mul(smoothstep(hips, hips + 0.6, o.y.add(d.y.mul(tTorso))).mul(0.35).add(0.75)));
    if (standing) hit(box([xo(-0.15), seatY, z - 0.09], [xo(0.15), hips, z + 0.09]), pickHex([0x22242c, 0x35485b, 0x51473d], fract(pick.mul(9.1))));
  };

  {
    const [zs, ys] = S.step;
    const t = box([-S.wall, 0.0, S.back - 0.2], [S.wall, ys, zs]);
    const q = o.add(d.mul(t));
    hit(t, mix(color(0x3e4246), YELLOW, step(zs - 0.05, q.z).mul(step(ys - 0.04, q.y))));
    const [a0, a1] = S.wheelArch;
    crosses(a0, a1, () => {
      hit(box([0.8, S.floor, a0], [S.wall, S.floor + 0.55, a1]), color(0x3a3e43));
      hit(box([-S.wall, S.floor, a0], [-0.8, S.floor + 0.55, a1]), color(0x3a3e43));
    });
  }
  {
    const [z0, z1] = S.sideSeats;
    crosses(z0 - 0.3, z1 + 0.3, () => {
      hit(box([0.72, S.floor + 0.36, z0], [S.wall, S.floor + 0.46, z1]), SEAT);
      hit(box([-S.wall, S.floor + 0.36, z0], [-0.72, S.floor + 0.46, z1]), SEAT);
      for (const sx of [1, -1]) for (const zk of [z0, z1]) hit(pole(sx * 0.74, zk, S.floor, 2.14), YELLOW);
      [[0.95, 2.4], [-0.95, 1.6], [0.95, 1.4]].forEach(([x, z], i) => {
        const r = fract(hash.mul(3.7 + i).add(i * 0.29));
        If(r.lessThan(0.5), () => person(x, z, S.floor + 0.46, r, false));
      });
      [[-0.15, 2.1], [0.18, 2.85]].forEach(([x, z], i) => {
        const r = fract(hash.mul(5.9 + i).add(i * 0.53));
        If(r.lessThan(0.45), () => person(x, z, S.floor, r, true));
      });
    });
  }
  S.rows.forEach((zk, i) => {
    const f = zk < S.step[0] ? S.step[1] : S.floor;
    crosses(zk - 0.15, zk + 0.55, () => {
      for (const sx of [1, -1]) {
        const x0 = sx > 0 ? 0.36 : -1.12;
        const x1 = sx > 0 ? 1.12 : -0.36;
        hit(box([x0, f + 0.36, zk], [x1, f + 0.47, zk + 0.44]), SEAT_GREY);
        const tBack = box([x0, f + 0.36, zk - 0.07], [x1, f + 1.12, zk]);
        hit(tBack, mix(SEAT, SEAT_GREY, step(f + 1.02, o.y.add(d.y.mul(tBack)))));
        hit(pole(sx * 0.38, zk - 0.03, f + 0.47, 2.14), YELLOW);
        const r = fract(hash.mul(1.0 + i * 0.37).add(i * 0.618034).add(sx > 0 ? 0.0 : 0.41));
        If(r.lessThan(0.55), () => {
          person(select(r.lessThan(0.3), float(sx * 0.86), float(sx * 0.58)), zk + 0.16, f + 0.47, r, false);
        });
      }
    });
  });
  crosses(S.back - 0.2, S.bench + 0.5, () => {
    hit(box([-S.wall, S.step[1] + 0.36, S.bench], [S.wall, S.step[1] + 0.47, S.bench + 0.44]), SEAT_GREY);
    hit(box([-S.wall, S.step[1] + 0.36, S.back - 0.1], [S.wall, S.step[1] + 1.12, S.bench]), SEAT);
  });
  crosses(3.9, 4.7, () => hit(pole(-0.82, 4.3, S.floor, 2.3), YELLOW));
  crosses(-2.5, -0.6, () => {
    hit(pole(-0.82, -0.98, S.floor, 2.3), YELLOW);
    hit(pole(-0.82, -2.1, S.floor, 2.3), YELLOW);
    const r = fract(hash.mul(7.9).add(0.71));
    If(r.lessThan(0.45), () => person(0.12, -1.6, S.floor, r, true));
  });
  for (const sx of [1, -1]) hit(rail(sx * 0.46, 2.12), YELLOW);
  crosses(4.4, 5.3, () => {
    person(0.62, 4.95, 0.86, fract(hash.mul(17.3)), false);
    hit(box([0.38, 0.8, 4.68], [0.86, 1.62, 4.76]), color(0x1d2024));
  });
  return vec4(col, inside);
}

function createLoftedBusMaterial() {
  if (_busLoftedMat) return _busLoftedMat;
  const s = BUS_SPEC;
  const p = attribute('position', 'vec3');
  const n = attribute('normal', 'vec3');
  const partId = attribute('partId', 'float');
  const state = attribute('busState', 'vec4');
  const isBody = step(abs(partId.sub(BUS_PARTS.BODY)), 0.25);
  const isTrim = step(abs(partId.sub(BUS_PARTS.TRIM)), 0.25);
  const isPod = step(abs(partId.sub(BUS_PARTS.POD)), 0.25);
  const isFairing = step(abs(partId.sub(BUS_PARTS.FAIRING)), 0.25);
  const isSkin = max(isBody, isFairing);
  const ax = abs(p.x);
  const az = abs(p.z);
  const one = float(1.0);

  const fwp = max(fwidth(p), vec3(0.0015)).toVar();
  const fwX = fwp.x;
  const fwY = fwp.y;
  const fwZ = fwp.z;
  const invX = float(1.0).div(fwX).toVar();
  const invY = float(1.0).div(fwY).toVar();
  const invZ = float(1.0).div(fwZ).toVar();
  const invXY = float(1.0).div(max(fwX, fwY)).toVar(); 
  const invZY = float(1.0).div(max(fwZ, fwY)).toVar(); 
  const cov = (d, inv) => clamp(float(0.5).sub(d.mul(inv)), 0.0, 1.0);
  const covAt = (r, d, inv) => clamp(float(0.5).sub(d.sub(r).mul(inv)), 0.0, 1.0);
  const covUp = (r, d, inv) => clamp(float(0.5).add(d.sub(r).mul(inv)), 0.0, 1.0);
  const band = (d, h, inv) => {
    const half = float(0.5).div(inv);
    return clamp(min(d.add(h), half).sub(max(d.sub(h), half.negate())).mul(inv), 0.0, 1.0);
  };
  const detailFade = (w) => smoothstep(0.055, 0.014, w);
  const fineFade = (w) => smoothstep(0.028, 0.007, w);

  const boxEdge = (dx, dy, hx, hy, ix, iy) => {
    const ex = abs(dx).sub(hx);
    const ey = abs(dy).sub(hy);
    return { d: max(ex, ey), inv: mix(iy, ix, step(ey, ex)) };
  };
  const boxMask = (dx, dy, hx, hy, ix, iy) => {
    const e = boxEdge(dx, dy, hx, hy, ix, iy);
    return cov(e.d, e.inv);
  };
  const rBoxEdge = (dx, dy, hx, hy, r, ix, iy) => {
    const ex = abs(dx).sub(hx - r);
    const ey = abs(dy).sub(hy - r);
    return {
      d: length(vec2(max(ex, 0.0), max(ey, 0.0))).add(min(max(ex, ey), 0.0)).sub(r),
      inv: mix(iy, ix, step(ey, ex))
    };
  };

  const rawIdx = mix(float(instanceIndex), max(float(0.0), state.w.sub(1.0)), step(0.5, state.w));
  const slot4 = fract(rawIdx.mul(0.25)).mul(4.0);
  const vVariant = varying(
    vertexStage(
      vec2(
        step(0.5, slot4).mul(step(slot4, 1.5)), 
        step(2.5, slot4) 
      )
    )
  );
  const isSBS = vVariant.x;
  const isLegacy = vVariant.y;

  const front = smoothstep(0.15, 0.42, n.z).mul(smoothstep(s.zFront - 0.98, s.zFront - 0.9, p.z)).mul(isBody);
  const rear = smoothstep(0.15, 0.42, n.z.negate()).mul(smoothstep(s.zRear + 0.98, s.zRear + 0.9, p.z)).mul(isBody);
  const side = smoothstep(0.45, 0.72, abs(n.x)).mul(isSkin);
  const curb = step(p.x, 0.0);

  const frontMaskEdge = rBoxEdge(p.x, p.y.sub(1.97), 1.22, 0.8, 0.15, invX, invY);
  const frontMask = cov(frontMaskEdge.d, frontMaskEdge.inv).mul(front);
  const frontGlassOuter = boxMask(p.x, p.y.sub(1.8), 1.15, 0.56, invX, invY).mul(frontMask);
  const centerDivider = one.sub(band(p.x, 0.015, invX));
  const inWiperY = smoothstep(1.23, 1.25, p.y).mul(smoothstep(1.97, 1.95, p.y));
  const wiperTilt = p.y.sub(1.24).mul(0.36);
  const wipers = max(band(p.x.sub(0.38).add(wiperTilt), 0.015, invX), band(p.x.add(0.14).sub(wiperTilt), 0.015, invX))
    .mul(inWiperY);
  const frontGlass = frontGlassOuter.mul(centerDivider).mul(one.sub(wipers.mul(0.85)));
  const signBand = boxMask(p.x, p.y.sub(2.56), 1.02, 0.16, invX, invY).mul(front);

  const browCenterX = min(ax, abs(ax.sub(0.13)));
  const browMarker = max(
    covAt(0.022, length(vec2(browCenterX.mul(0.7), p.y.sub(2.81).mul(1.4))), invXY),
    covAt(0.025, length(vec2(ax.sub(0.98).mul(0.65), p.y.sub(2.79).mul(1.4))), invXY)
  ).mul(front);

  const rearSignBox = boxMask(p.x.add(0.45), p.y.sub(2.58), 0.31, 0.14, invX, invY).mul(rear);
  const rearLouverArea = boxMask(p.x.sub(0.42), p.y.sub(2.58), 0.44, 0.14, invX, invY)
    .mul(covUp(0.024, abs(p.x.sub(0.42)), invX))
    .mul(rear);
  const rearUpperSlats = mix(
    float(0.58),
    smoothstep(0.32, 0.46, fract(p.y.mul(22.0))).mul(0.55).add(0.25),
    fineFade(fwY)
  );
  const rearIdLamps = max(
    covAt(0.02, length(vec2(min(ax, abs(ax.sub(0.14))).mul(0.7), p.y.sub(2.79).mul(1.4))), invXY),
    covAt(0.023, length(vec2(ax.sub(0.96).mul(0.65), p.y.sub(2.74).mul(1.4))), invXY)
  ).mul(rear);
  const rearAd = boxEdge(p.x, p.y.sub(1.82), 0.63, 0.21, invX, invY);
  const rearAdInner = cov(rearAd.d, rearAd.inv).mul(rear);
  const rearAdFrame = covAt(0.03, rearAd.d, rearAd.inv).mul(rear);
  const rearSeam = max(
    band(p.y.sub(1.42), 0.008, invY).mul(smoothstep(0.95, 0.93, ax)),
    band(ax.sub(0.92), 0.008, invX).mul(smoothstep(0.58, 0.62, p.y)).mul(smoothstep(2.77, 2.73, p.y))
  ).mul(rear);
  const highBrake = boxMask(p.x, p.y.sub(1.48), 0.2, 0.018, invX, invY).mul(rear);

  const sideRearGrille = max(
    boxMask(p.z.sub(s.zRear + 0.52), p.y.sub(0.88), 0.38, 0.3, invZ, invY),
    boxMask(p.z.sub(s.zRear + 0.48), p.y.sub(2.62), 0.26, 0.13, invZ, invY)
  ).mul(side);
  const slats = mix(
    float(0.56),
    smoothstep(0.38, 0.52, fract(p.y.mul(18.0))).mul(0.5).add(0.3),
    fineFade(fwY)
  );

  const [wy0, wy1] = s.window;
  const winMid = (wy0 + wy1) / 2;
  const winHalf = (wy1 - wy0) / 2;
  const sideWin = rBoxEdge(p.z.add(0.78), p.y.sub(winMid), 4.92, winHalf, 0.065, invZ, invY);
  const sideBand = cov(sideWin.d, sideWin.inv).mul(side);
  const sideSeal = covAt(0.044, sideWin.d, sideWin.inv).mul(side);
  const invZRepeat = invZ.div(0.76);
  const mullion = one.sub(band(fract(p.z.mul(0.76).add(0.18)).sub(0.5), 0.038, invZRepeat));
  const transomBar = one.sub(band(p.y.sub(2.08), 0.015, invY).mul(0.88));
  const sideSignCutout = one.sub(boxMask(p.z.sub(3.74), p.y.sub(2.26), 0.56, 0.11, invZ, invY).mul(curb));
  const drvWin = boxEdge(p.z.sub(4.92), p.y.sub(winMid + 0.02), 0.52, winHalf, invZ, invY);
  const driverSeal = covAt(0.044, drvWin.d, drvWin.inv).mul(side).mul(one.sub(curb));
  const driverWin = cov(drvWin.d, drvWin.inv)
    .mul(covUp(0.02, abs(p.z.sub(4.92)), invZ))
    .mul(side)
    .mul(one.sub(curb));

  const dzDoor = min(abs(p.z.sub(4.89)), abs(p.z.add(1.54)));
  const doorSide = side.mul(curb);
  const doorFrame = boxMask(dzDoor, p.y.sub(1.42), 0.525, 1.02, invZ, invY).mul(doorSide);
  const doorGlass = boxMask(abs(dzDoor.sub(0.25)), p.y.sub(1.48), 0.19, 0.86, invZ, invY)
    .mul(one.sub(band(p.y.sub(1.18), 0.015, invY).mul(0.85)))
    .mul(doorSide);
  const sideGlassPanes = sideBand.mul(mullion).mul(transomBar).mul(sideSignCutout).mul(one.sub(doorFrame));
  const glass = clamp(max(frontGlass, max(max(sideGlassPanes, driverWin), doorGlass)), 0.0, 1.0);
  const seal = clamp(max(max(frontMask, rearSignBox), max(max(sideSeal, driverSeal), max(signBand, doorFrame))), 0.0, 1.0);

  const archR = s.wheelRadius + s.archGap;
  const archVec = vec2(az.sub(s.wheelZ), max(float(0.0), p.y.sub(s.wheelRadius)));
  const dArch = length(archVec);
  const archDir = archVec.div(max(dArch, 0.0001));
  const invArch = float(1.0).div(max(abs(archDir.x).mul(fwZ).add(abs(archDir.y).mul(fwY)), 0.0005));
  const archFlareMask = band(dArch.sub(archR + 0.0225), 0.0325, invArch)
    .mul(covUp(0.35, p.y, invY))
    .mul(side);

  const shadeY = smoothstep(0.34, 1.25, p.y).mul(0.16).add(0.84);
  const mtaRoyalBlue = color(0x16358a);
  const mtaSkyBlue = color(0x1a88e0);
  const sbsCyan = color(0x1fb8d0);
  const mtaGold = color(0xf0b21a);
  const mtaWhite = color(0xedf1f6);

  const uArc = p.z.sub(2.65).div(1.95);
  const arcTopY = float(2.86).sub(uArc.mul(uArc).mul(0.38));
  const invArc = float(1.0).div(fwY.add(abs(uArc).mul(0.39).mul(fwZ)));
  const inUpperArcZ = smoothstep(0.65, 0.85, p.z).mul(smoothstep(4.65, 4.45, p.z)).mul(covUp(2.42, p.y, invY)).mul(side);
  const upperGoldArc = band(p.y.sub(arcTopY).add(0.0375), 0.0375, invArc).mul(inUpperArcZ);
  const upperSkyFill = covAt(-0.075, p.y.sub(arcTopY), invArc).mul(inUpperArcZ);

  const diagY = p.y.sub(p.z.add(0.9).mul(0.28));
  const invDiag = float(1.0).div(fwY.add(fwZ.mul(0.28)));
  const inMidDiag = smoothstep(0.38, 0.42, p.y)
    .mul(smoothstep(1.22, 1.18, p.y))
    .mul(smoothstep(-1.06, -1.02, p.z))
    .mul(side)
    .mul(one.sub(doorFrame));
  const midGoldBand = band(diagY.sub(0.8), 0.11, invDiag).mul(inMidDiag);
  const midSkyBand = band(diagY.sub(0.6), 0.09, invDiag).mul(inMidDiag);

  const frontWave = smoothstep(0.36, 0.56, fract(p.y.add(float(5.5).sub(p.z).mul(0.11)).mul(13.0)));
  const frontSpeedLines = mix(float(0.55), frontWave, detailFade(fwY.add(fwZ.mul(0.11))))
    .mul(smoothstep(0.8, 2.4, p.z))
    .mul(smoothstep(5.55, 5.35, p.z))
    .mul(smoothstep(0.4, 0.43, p.y))
    .mul(smoothstep(1.2, 1.16, p.y))
    .mul(side)
    .mul(one.sub(isSBS));
  const rearWave = smoothstep(0.38, 0.58, fract(p.y.sub(p.z.sub(s.zRear).mul(0.26)).mul(10.5)));
  const rearSpeedLines = mix(float(0.52), rearWave, detailFade(fwY.add(fwZ.mul(0.26))))
    .mul(smoothstep(-3.3, -4.3, p.z))
    .mul(smoothstep(0.4, 0.43, p.y))
    .mul(smoothstep(2.4, 2.2, p.y))
    .mul(side);

  const lowerBelt = covAt(1.2, p.y, invY).mul(max(side, front));
  let modernLivery = mix(mtaRoyalBlue, sbsCyan, isSBS.mul(lowerBelt));
  modernLivery = mix(modernLivery, mix(mtaSkyBlue, sbsCyan, isSBS), max(upperSkyFill, max(midSkyBand, frontSpeedLines)));
  modernLivery = mix(modernLivery, mtaGold, max(max(upperGoldArc, midGoldBand), rearSpeedLines));
  modernLivery = mix(modernLivery, color(0xeaa818), rear);

  const blueStripe = band(p.y.sub(1.04), 0.145, invY);
  const cyanRibbon = band(p.y.sub(0.8325), 0.0125, invY);
  const legacyLivery = mix(mix(mtaWhite, color(0x0055b3), blueStripe), color(0x00a4e4), cyanRibbon);

  const skirt = covAt(0.415, p.y, invY);
  const livery = mix(mix(modernLivery, legacyLivery, isLegacy), color(0x181c22), skirt).mul(shadeY);

  const dMta = length(vec2(p.x, p.y.sub(0.95)));
  const mtaOuter = covAt(0.102, dMta, invXY).mul(front);
  const mtaBlueCut = smoothstep(-0.015, -0.035, p.x.add(p.y.sub(0.95).mul(0.22))).add(
    mix(float(0.48), smoothstep(0.42, 0.62, fract(p.x.add(p.y.mul(0.25)).mul(16.0))), fineFade(fwX))
      .mul(band(p.y.sub(0.95), 0.042, invY))
      .mul(smoothstep(-0.03, -0.01, p.x))
  );
  const mtaDisc = mtaOuter.mul(one.sub(clamp(mtaBlueCut, 0.0, 1.0).mul(0.88)));
  const sbsFrontBand = boxMask(p.x, p.y.sub(0.78), 0.48, 0.032, invX, invY)
    .mul(mix(float(0.65), smoothstep(0.28, 0.45, fract(p.x.mul(14.0))), fineFade(fwX)))
    .mul(front)
    .mul(isSBS);
  const wheelchairBadge = boxMask(p.z.sub(5.52), p.y.sub(0.98), 0.065, 0.075, invZ, invY).mul(doorSide);
  const frontPlate = boxMask(p.x.sub(0.88), p.y.sub(1.02), 0.14, 0.065, invX, invY).mul(front);
  const rearPlateEdge = boxEdge(p.x, p.y.sub(0.76), 0.155, 0.07, invX, invY);
  const rearPlate = cov(rearPlateEdge.d, rearPlateEdge.inv).mul(rear);
  const rearPlateRecess = covAt(0.036, rearPlateEdge.d, rearPlateEdge.inv).mul(rear);
  const plate = max(frontPlate, rearPlate);
  const plateText = mix(float(0.55), smoothstep(0.35, 0.55, fract(p.x.mul(22.0))), fineFade(fwX))
    .mul(max(band(p.y.sub(0.76), 0.035, invY), band(p.y.sub(1.02), 0.03, invY)));
  const rearBumperStickers = boxMask(ax.sub(0.61), p.y.sub(0.68), 0.19, 0.055, invX, invY).mul(rear);

  const lampTiltY = p.y.sub(float(0.74).add(ax.sub(0.76).mul(0.14)));
  const pod = boxMask(ax.sub(0.93), lampTiltY, 0.21, 0.064, invX, invY).mul(front);
  const headLamp = covAt(0.041, length(vec2(abs(ax.sub(0.91)).sub(0.07), lampTiltY)), invXY).mul(pod);
  const drlStrip = band(lampTiltY.add(0.038), 0.011, invY).mul(pod);
  const turnFront = boxMask(ax.sub(1.05), p.y.sub(0.62), 0.075, 0.022, invX, invY).mul(front);

  const inRearStack = smoothstep(0.59, 0.61, p.y).mul(smoothstep(1.41, 1.39, p.y)).mul(rear);
  const dRearLamp = length(vec2(ax.sub(1.03), fract(p.y.sub(0.6).mul(5.0)).sub(0.5).mul(0.2)));
  const rearBezel = covAt(0.066, dRearLamp, invXY).mul(inRearStack);
  const rearLens = covAt(0.049, dRearLamp, invXY).mul(inRearStack);
  const turnRear = rearLens.mul(step(1.2, p.y));
  const tailLamp = rearLens.mul(step(0.8, p.y)).mul(step(p.y, 1.2));
  const reverse = rearLens.mul(step(p.y, 0.8));
  const sideMarkers = covAt(0.025, length(vec2(az.sub(s.wheelZ + 0.68), p.y.sub(1.02))), invZY).mul(side);

  const busHash = varying(vertexStage(fract(rawIdx.mul(0.618034).add(0.21))));
  const saloon = Fn(() => {
    const derivatives = viewRayDerivatives(p);
    const c = vec4(0.0).toVar();
    If(glass.greaterThan(0.002), () => {
      c.assign(busInterior(p, objectViewRay(derivatives), busHash));
    });
    return c;
  })();
  const fresnel = pow(float(1.0).sub(clamp(dot(normalView, positionViewDirection), 0.0, 1.0)), 3.2);
  const glassTransmit = vec3(0.38, 0.42, 0.43).mul(float(1.0).sub(fresnel.mul(0.85)));
  const glassTint = saloon.xyz.mul(mix(float(0.85), float(0.5), saloon.w)).mul(glassTransmit);

  let body = mix(livery, color(0x12161b), max(seal, max(archFlareMask, max(rearSeam, rearPlateRecess))));
  body = mix(body, color(0x181c22).mul(slats), sideRearGrille);
  body = mix(body, color(0x282418).mul(rearUpperSlats), rearLouverArea);
  body = mix(body, color(0x1c222b), rearAdFrame);
  body = mix(body, color(0x162e48), rearAdInner);
  body = mix(body, color(0xf2f6fa), max(mtaDisc, sbsFrontBand));
  body = mix(body, color(0x1258b8), wheelchairBadge);
  body = mix(body, color(0x143884), rearBumperStickers);
  body = mix(body, color(0x12151a), max(pod, rearBezel));
  body = mix(body, color(0xf2f8ff), max(headLamp, drlStrip));
  body = mix(body, color(0xff9d14), max(turnFront, max(browMarker, sideMarkers)));
  body = mix(body, color(0x9e0e16), max(tailLamp, max(highBrake, rearIdLamps)));
  body = mix(body, color(0xd86e18), turnRear);
  body = mix(body, color(0xe8eef4), reverse);
  body = mix(body, mix(color(0xf2b518), color(0x182648), plateText.mul(0.65)), plate);
  body = mix(body, glassTint, glass);

  const col = mix(mix(body, color(0x191d22), isTrim), color(0xd0d5dc), isPod);

  const mat = new THREE.MeshStandardNodeMaterial();
  mat.colorNode = col;
  mat.roughnessNode = mix(
    mix(
      mix(float(0.16), float(0.06), max(glass, max(headLamp, rearLens))),
      float(0.68),
      max(isTrim, max(archFlareMask, seal.mul(one.sub(glass))))
    ),
    float(0.36),
    isPod
  );
  mat.metalnessNode = mix(mix(float(0.24), mix(float(0.16), float(0.36), fresnel), glass), float(0.06), max(isTrim, isPod));

  const brake = state.x;
  const blink = max(state.y.mul(step(0.0, p.x)), state.z.mul(step(p.x, 0.0)));
  const night = smoothstep(0.55, 1.15, cityUniforms.uInteriorGlow);
  const cabinGlow = saloon.xyz.mul(saloon.w).mul(glassTransmit).mul(glass).mul(mix(float(0.06), float(1.1), night));
  const headEmit = pod
    .mul(mix(float(0.25), float(0.42), night))
    .add(drlStrip.mul(mix(float(1.75), float(2.3), night)))
    .add(headLamp.mul(mix(float(2.45), float(3.2), night)));
  mat.emissiveNode = color(0xe8f4ff)
    .mul(headEmit)
    .add(color(0xfff6ea).mul(cabinGlow))
    .add(color(0xff9210).mul(max(browMarker, sideMarkers).mul(mix(float(0.65), float(1.15), night))))
    .add(color(0xff9a14).mul(max(turnFront, turnRear).mul(blink).mul(2.2)))
    .add(color(0xff0c14).mul(tailLamp.mul(brake.mul(1.6).add(0.75)).add(highBrake.mul(brake.mul(1.8))).add(rearIdLamps.mul(night))));

  _busLoftedMat = mat;
  return mat;
}

export {
  BUS_SPEC,
  buildLoftedBusBodyGeometry,
  buildBusSignGeometry,
  buildBusWheelGeo,
  createBusWheelMaterial,
  createLoftedBusMaterial
};
