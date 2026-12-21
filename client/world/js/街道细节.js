import * as THREE from 'three/webgpu';
import { Fn, float, color, positionWorld, uniform, mod, fract, step, smoothstep, mix } from 'three/tsl';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import {
  主大道表,
  主横街表,
  取街道纵坐标,
  信号灯时序,
  取街块,
  旧帧坐标换算,
  中央公园范围 as CPB,
  地标位置表
} from './城市配置.js';
import { 城市统一量, 创建蒸汽材质, 创建树池箅材质, 创建神光材质 } from './TSL材质.js';
import { 创建树阵 } from './树木.js';
import { 布放灯杆, 布放树位, 建街块判定 } from './街面细节布放.js';
import { 实景树木 } from './树木地理数据.js';
import { 创建地铁入口部件, 创建餐车部件 } from './街道道具.js';
import { 创建地铁入口 } from './地铁入口.js';
import { 罪恶都市路名 } from './罪恶都市地名.js';
import { 铺装广场矩形, 中央公园空地, 公园树位, 公园灯位 } from './城市网格.js';
import { 点是否在多边形内, 多边形包围盒, 点线距离 } from './多边形.js';
import { 位置哈希 } from './随机.js';
import { 布莱恩特公园草坪 } from './地标.js';


function createStreetSignBladeTexture(label) {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 64;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#0d6b3f';
  ctx.fillRect(0, 0, 256, 64);
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 5;
  ctx.strokeRect(4, 4, 248, 56);
  ctx.fillStyle = '#ffffff';
  ctx.font = '800 30px Inter, Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, 128, 34);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createTrafficSignalLensMaterial(isAvenueHead, clock) {
  const { cycle, avenueAmber, avenueRed, streetAmber } = 信号灯时序;
  const mat = new THREE.MeshBasicNodeMaterial();
  mat.colorNode = Fn(() => {
    const t = mod(clock, cycle);
    const wy = positionWorld.y;
    const isTopRed = step(5.60, wy);
    const isBottomGreen = float(1.0).sub(step(5.24, wy));
    const isMidAmber = float(1.0).sub(isTopRed).mul(float(1.0).sub(isBottomGreen));

    const greenActive = isAvenueHead
      ? float(1.0).sub(step(avenueAmber, t))
      : step(avenueRed, t).mul(float(1.0).sub(step(streetAmber, t)));
    const amberActive = isAvenueHead
      ? step(avenueAmber, t).mul(float(1.0).sub(step(avenueRed, t)))
      : step(streetAmber, t);
    const redActive = isAvenueHead
      ? step(avenueRed, t)
      : float(1.0).sub(step(avenueRed, t));

    const activeMask = isTopRed.mul(redActive)
      .add(isMidAmber.mul(amberActive))
      .add(isBottomGreen.mul(greenActive));

    const lensHue = mix(
      mix(color(0x18ff68), color(0xffaa10), isMidAmber),
      color(0xff2424),
      isTopRed
    );
    return mix(color(0x14181e), lensHue.mul(1.35), activeMask);
  })();
  return mat;
}

function createWalkSignalMaterial(clock) {
  const { cycle, avenueAmber, walk } = 信号灯时序;
  const mat = new THREE.MeshBasicNodeMaterial();
  mat.colorNode = Fn(() => {
    const t = mod(clock, cycle);
    const isWalk = float(1.0).sub(step(walk, t));
    const isFlashing = step(walk, t).mul(float(1.0).sub(step(avenueAmber, t)));
    const handLit = float(1.0).sub(isFlashing.mul(step(0.5, fract(t))));
    const hand = mix(color(0x14181e), color(0xff5518), handLit);
    return mix(hand, color(0xf4f9ff), isWalk);
  })();
  return mat;
}

async function 构建街道细节(scene, colliders = [], 预计算 = null) {
  const group = new THREE.Group();
  group.name = 'ManhattanStreetDetails';

  const dummy = new THREE.Object3D();
  const unitBox = new THREE.BoxGeometry(1, 1, 1);
  const unitCyl = new THREE.CylinderGeometry(1, 1, 1, 10);

  const footprints = [];
  const addFootprint = (x, z, w, d, pedestrianOnly = false) => footprints.push({ minX: x - w / 2, maxX: x + w / 2, minZ: z - d / 2, maxZ: z + d / 2, pedestrianOnly });

  const signalClock = uniform(0);

  const poleMetalMat = new THREE.MeshStandardNodeMaterial({
    color: 0x3b4046,
    roughness: 0.45,
    metalness: 0.78
  });
  const signalHousingMat = new THREE.MeshStandardNodeMaterial({
    color: 0xe6a817, 
    roughness: 0.38,
    metalness: 0.35,
    side: THREE.DoubleSide 
  });
  const aveSignalLensMat = createTrafficSignalLensMaterial(true, signalClock);
  const streetSignalLensMat = createTrafficSignalLensMaterial(false, signalClock);
  const walkSignalGlow = createWalkSignalMaterial(signalClock);
  const lampBulbGlow = new THREE.MeshBasicNodeMaterial();
  lampBulbGlow.colorNode = mix(color(0x8f918c), color(0xfff1d6).mul(2.1), smoothstep(0.4, 1.1, 城市统一量.uInteriorGlow));
  const pedGlobeGlow = new THREE.MeshBasicNodeMaterial();
  pedGlobeGlow.colorNode = mix(color(0xd4d2c8), color(0xffe4b0).mul(1.95), smoothstep(0.4, 1.1, 城市统一量.uInteriorGlow));
const streetBladeMat = new THREE.MeshStandardNodeMaterial({
    map: createStreetSignBladeTexture(罪恶都市路名('5th Ave & 42nd St')),
    roughness: 0.32
  });

  const HEAD_W = 0.4;
  const HEAD_H = 1.12;
  const HEAD_D = 0.28;
  const LENS_R = 0.145;
  const LENS_Y = [0.36, 0, -0.36];
  const bothFaces = (geo) => [geo, geo.clone().rotateY(Math.PI)];
  const signalHousingGeo = mergeGeometries([
    new THREE.BoxGeometry(HEAD_W, HEAD_H, HEAD_D),
    new THREE.BoxGeometry(0.07, 0.2, 0.07).translate(0, HEAD_H / 2 + 0.1, 0),
    ...LENS_Y.flatMap((ly) => bothFaces(
      new THREE.CylinderGeometry(LENS_R + 0.03, LENS_R + 0.03, 0.24, 14, 1, true, Math.PI / 2, Math.PI)
        .rotateX(Math.PI / 2).translate(0, ly, HEAD_D / 2 + 0.12)
    ))
  ]);
  const signalLensGeo = mergeGeometries(LENS_Y.flatMap((ly) => bothFaces(new THREE.CircleGeometry(LENS_R, 18).translate(0, ly, HEAD_D / 2 + 0.004))));
  const walkHousingGeo = new THREE.BoxGeometry(0.34, 0.4, 0.24);
  const walkPanelGeo = mergeGeometries(bothFaces(new THREE.PlaneGeometry(0.27, 0.31).translate(0, 0, 0.125)));
  const lampHousingGeo = new THREE.SphereGeometry(1, 14, 4, 0, Math.PI * 2, 0, Math.PI / 2).scale(0.7, 0.2, 0.3);
  const lampLensGeo = new THREE.CircleGeometry(1, 16).rotateX(Math.PI / 2).scale(0.6, 1, 0.24).translate(0, -0.005, 0);
  const pedLampPostGeo = mergeGeometries([
    new THREE.CylinderGeometry(0.11, 0.16, 0.85, 10).translate(0, 0.425, 0),
    new THREE.CylinderGeometry(0.065, 0.085, 2.75, 10).translate(0, 2.22, 0),
    new THREE.CylinderGeometry(0.14, 0.07, 0.16, 10).translate(0, 3.62, 0)
  ]);
  const pedGlobeGeo = new THREE.SphereGeometry(0.23, 8, 6).translate(0, 3.84, 0);

  const 布放 = 预计算?.灯杆 ?? 布放灯杆({ 广场矩形: 铺装广场矩形 || [] });
  const { isOnSidewalk } = 建街块判定(铺装广场矩形 || []);
  const 取组 = (名) => {
    const 值 = 布放[名];
    if (值 && 值.数量 !== undefined) return 值;
    return { 值: 值 ?? [], 数量: 布放[`${名}数`] ?? (值 ? 值.length / 16 : 0) };
  };
  const poleMatrices = 取组('灯杆组');
  const armMatrices = 取组('悬臂组');
  const yellowBoxMatrices = 取组('黄箱组');
  const aveLensMatrices = 取组('大道透镜组');
  const streetLensMatrices = 取组('街灯透镜组');
  const streetBladeMatrices = 取组('路名牌组');
  const walkBoxMatrices = 取组('行人灯箱组');
  const pedPostMatrices = 取组('行人灯杆组');
  const lampHeadMatrices = 取组('灯头组');
  const cobraLampSites = 布放.路灯点;
  const streetPointSites = 布放.行人灯点;
  const audioSignals = 布放.音频信号;
  const signalIntersections = 布放.信号路口;
  footprints.push(...布放.占地);

  const 剔除米表 = { 行人灯: 240, 路灯: 280, 信号灯: 320 };

  function addMatrixArrayInstanced(geo, mat, 矩阵组, castShadow = true, 族 = '') {
    const 数量 = Array.isArray(矩阵组) ? 矩阵组.length : 矩阵组?.数量 ?? 0;
    if (!数量) return;
    const inst = new THREE.InstancedMesh(geo, mat, 数量);
    if (castShadow && !mat.isMeshBasicNodeMaterial && mat.type !== 'MeshBasicNodeMaterial' && !mat.transparent) {
      inst.castShadow = true;
      inst.receiveShadow = true;
    }
    if (Array.isArray(矩阵组)) {
      for (let i = 0; i < 数量; i++) inst.setMatrixAt(i, 矩阵组[i]);
    } else {
      inst.instanceMatrix.array.set(矩阵组.值);
    }
    inst.instanceMatrix.needsUpdate = true;
    if (族) 标记实例剔除(inst, 剔除米表[族]);
    group.add(inst);
    return inst;
  }

  function 标记实例剔除(inst, 剔除米) {
    if (!inst || !(剔除米 > 0)) return inst;
    inst.userData.cullDistance = 剔除米;
    inst.userData.实例裁剪 = true;
    return inst;
  }

  addMatrixArrayInstanced(unitCyl, poleMetalMat, poleMatrices, true, '路灯');
  addMatrixArrayInstanced(unitBox, poleMetalMat, armMatrices, true, '路灯');
  addMatrixArrayInstanced(signalHousingGeo, signalHousingMat, yellowBoxMatrices, true, '信号灯');
  addMatrixArrayInstanced(signalLensGeo, aveSignalLensMat, aveLensMatrices, false, '信号灯');
  addMatrixArrayInstanced(signalLensGeo, streetSignalLensMat, streetLensMatrices, false, '信号灯');
  addMatrixArrayInstanced(unitBox, streetBladeMat, streetBladeMatrices, true, '信号灯');
  addMatrixArrayInstanced(walkHousingGeo, signalHousingMat, walkBoxMatrices, true, '信号灯');
  addMatrixArrayInstanced(walkPanelGeo, walkSignalGlow, walkBoxMatrices, false, '信号灯');
  addMatrixArrayInstanced(lampHousingGeo, poleMetalMat, lampHeadMatrices, true, '路灯');
  addMatrixArrayInstanced(lampLensGeo, lampBulbGlow, lampHeadMatrices, false, '路灯');
  const pedPosts = addMatrixArrayInstanced(pedLampPostGeo, poleMetalMat, pedPostMatrices, true, '行人灯');
  if (pedPosts) {
    pedPosts.userData.shadowStandIn = mergeGeometries([
      new THREE.CylinderGeometry(0.12, 0.18, 0.85, 4, 1, true).translate(0, 0.425, 0),
      new THREE.CylinderGeometry(0.072, 0.094, 2.85, 4, 1, true).translate(0, 2.275, 0)
    ]);
  }
  addMatrixArrayInstanced(pedGlobeGeo, pedGlobeGlow, pedPostMatrices, false, '行人灯');

  const godRayMat = 创建神光材质();
  const godRayGeo = new THREE.PlaneGeometry(54, 92);
  const canyonShafts = [
    { x: 0,    y: 42, z: 180,  rotY: 0.32,  rotZ: -0.46 }, 
    { x: 0,    y: 44, z: 0,    rotY: 0.28,  rotZ: -0.44 }, 
    { x: 165,  y: 46, z: 0,    rotY: 0.25,  rotZ: -0.45 }, 
    { x: -110, y: 42, z: -90,  rotY: 0.30,  rotZ: -0.44 }, 
    { x: -215, y: 40, z: -45,  rotY: 0.35,  rotZ: -0.42 }, 
    { x: -55,  y: 48, z: -360, rotY: 0.28,  rotZ: -0.46 }  
  ];
  for (const cs of canyonShafts) {
    const shaft = new THREE.Mesh(godRayGeo, godRayMat);
    const at = 旧帧坐标换算(cs.x, cs.z); 
    shaft.position.set(at.x, cs.y, at.z);
    shaft.rotation.set(0.12, cs.rotY, cs.rotZ);
    group.add(shaft);
  }

  const steamLocations = [
    { x: 6.4,   z: 96,   windX: -1.0, windZ: -0.18 }, 
    { x: -7.5,  z: 148,  windX: 0.95, windZ: -0.22 }, 
    { x: 6.4,   z: 48,   windX: -1.0, windZ: 0.15  }, 
    { x: -8.0,  z: -18,  windX: 0.92, windZ: -0.20 }, 
    { x: -206,  z: -32,  windX: 0.95, windZ: 0.22  }, 
    { x: -228,  z: -98,  windX: 1.0,  windZ: -0.15 }, 
    { x: -102,  z: 22,   windX: -0.9, windZ: 0.20  }, 
    { x: 118,   z: -12,  windX: -1.0, windZ: -0.15 }, 
    { x: 212,   z: -26,  windX: 0.92, windZ: 0.18  }, 
    { x: 228,   z: -195, windX: -0.9, windZ: 0.16  }, 
    { x: -118,  z: -148, windX: 0.95, windZ: -0.18 }, 
    { x: 6.4,   z: 285,  windX: -0.9, windZ: -0.22 }, 
    { x: 6.4,   z: 615,  windX: -0.9, windZ: 0.18  }, 
    { x: -212,  z: 1255, windX: 0.95, windZ: -0.20 }  
  ];
  for (const st of steamLocations) {
    const wtc = 地标位置表['One World Trade Center'];
    const at = st.z > 1000 && wtc ? { x: wtc.x + 48, z: wtc.z - 40 } : 旧帧坐标换算(st.x, st.z);
    st.x = at.x;
    st.z = at.z;
  }

  const steamOrangeMat = new THREE.MeshStandardNodeMaterial({
    color: 0xff5518, 
    roughness: 0.42
  });
  const steamWhiteMat = new THREE.MeshStandardNodeMaterial({
    color: 0xf4f6f8,
    roughness: 0.45
  });
  const steamMat = 创建蒸汽材质();
  const puffsPerStack = 36;
  const totalSteamSprites = steamLocations.length * puffsPerStack;
  const smokeOriginArr = new Float32Array(totalSteamSprites * 3);
  const smokeWindArr = new Float32Array(totalSteamSprites * 3);
  const smokeParamsArr = new Float32Array(totalSteamSprites * 4);
  let spriteCursor = 0;

  const orangeMatrices = [];
  const whiteMatrices = [];
  const barricadeOrangeMatrices = [];
  const barricadeWhiteMatrices = [];

  for (let sIdx = 0; sIdx < steamLocations.length; sIdx++) {
    const { x: sx, z: sz, windX, windZ } = steamLocations[sIdx];
    addFootprint(sx, sz, 2, 2); 

    for (let b = 0; b < 5; b++) {
      const bandH = 0.56;
      const by = 0.28 + b * bandH;
      const rScale = 0.36 - b * 0.025;
      dummy.position.set(sx, by, sz);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.set(rScale, bandH, rScale);
      dummy.updateMatrix();
      if (b % 2 === 0) {
        orangeMatrices.push(dummy.matrix.clone());
      } else {
        whiteMatrices.push(dummy.matrix.clone());
      }
    }

    const bHalf = 0.92;
    const sides = [
      { ox: 0, oz: bHalf, rotY: 0 },
      { ox: 0, oz: -bHalf, rotY: 0 },
      { ox: bHalf, oz: 0, rotY: Math.PI * 0.5 },
      { ox: -bHalf, oz: 0, rotY: Math.PI * 0.5 }
    ];
    for (const side of sides) {
      for (const legOff of [-0.72, 0.72]) {
        const lx = sx + side.ox + (side.rotY === 0 ? legOff : 0);
        const lz = sz + side.oz + (side.rotY !== 0 ? legOff : 0);
        dummy.position.set(lx, 0.48, lz);
        dummy.rotation.set(0, side.rotY, 0);
        dummy.scale.set(0.08, 0.96, 0.08);
        dummy.updateMatrix();
        barricadeWhiteMatrices.push(dummy.matrix.clone());
      }
      for (const railY of [0.82, 0.46]) {
        for (let seg = -2; seg <= 2; seg++) {
          const segOff = seg * 0.34;
          const rx = sx + side.ox + (side.rotY === 0 ? segOff : 0);
          const rz = sz + side.oz + (side.rotY !== 0 ? segOff : 0);
          dummy.position.set(rx, railY, rz);
          dummy.rotation.set(0, side.rotY, 0);
          dummy.scale.set(0.34, 0.16, 0.06);
          dummy.updateMatrix();
          if (Math.abs(seg) % 2 === 0) {
            barricadeOrangeMatrices.push(dummy.matrix.clone());
          } else {
            barricadeWhiteMatrices.push(dummy.matrix.clone());
          }
        }
      }
    }

    for (let p = 0; p < puffsPerStack; p++) {
      const idx3 = spriteCursor * 3;
      const idx4 = spriteCursor * 4;
      const phaseOffset = (p + ((sIdx * 0.37) % 1.0)) / puffsPerStack;
      const spinDir = p % 2 === 0 ? 1.0 : -1.0;
      const spinSpeed = spinDir * (0.28 + ((p * 0.19 + sIdx * 0.13) % 0.45));
      const curlSeed = (p * 1.73 + sIdx * 2.41) % (Math.PI * 2);
      const scaleMul = 0.86 + ((p * 0.31 + sIdx * 0.17) % 0.36);

      smokeOriginArr[idx3] = sx;
      smokeOriginArr[idx3 + 1] = 2.75;
      smokeOriginArr[idx3 + 2] = sz;

      smokeWindArr[idx3] = windX;
      smokeWindArr[idx3 + 1] = 7.4;
      smokeWindArr[idx3 + 2] = windZ;

      smokeParamsArr[idx4] = phaseOffset;
      smokeParamsArr[idx4 + 1] = spinSpeed;
      smokeParamsArr[idx4 + 2] = curlSeed;
      smokeParamsArr[idx4 + 3] = scaleMul;
      spriteCursor++;
    }
  }

  addMatrixArrayInstanced(unitCyl, steamOrangeMat, orangeMatrices);
  addMatrixArrayInstanced(unitCyl, steamWhiteMat, whiteMatrices);
  addMatrixArrayInstanced(unitBox, steamOrangeMat, barricadeOrangeMatrices);
  addMatrixArrayInstanced(unitBox, steamWhiteMat, barricadeWhiteMatrices);

  const steamSpriteGeo = new THREE.PlaneGeometry(1, 1);
  steamSpriteGeo.setAttribute('aSmokeOrigin', new THREE.InstancedBufferAttribute(smokeOriginArr, 3));
  steamSpriteGeo.setAttribute('aSmokeWind', new THREE.InstancedBufferAttribute(smokeWindArr, 3));
  steamSpriteGeo.setAttribute('aSmokeParams', new THREE.InstancedBufferAttribute(smokeParamsArr, 4));
  const steamInstancedSprites = new THREE.Mesh(steamSpriteGeo, steamMat);
  steamInstancedSprites.count = totalSteamSprites;
  steamInstancedSprites.frustumCulled = false;
  steamInstancedSprites.renderOrder = 2;
  group.add(steamInstancedSprites);

  const subwaySites = 创建地铁入口(colliders, footprints);
  const subwayMatrices = [];
  const subwayColliders = [];
  for (const { x, y, z, yaw } of subwaySites) {
    const cs = Math.cos(yaw), sn = Math.sin(yaw);
    subwayMatrices.push(new THREE.Matrix4().makeRotationY(yaw).setPosition(x, y, z));
    const hw = 1.21, hd = 3.16;
    const ex = Math.abs(cs) * hw + Math.abs(sn) * hd;
    const ez = Math.abs(sn) * hw + Math.abs(cs) * hd;
    addFootprint(x, z, ex * 2, ez * 2, true);
    subwayColliders.push({
      minX: x - ex, maxX: x + ex, minZ: z - ez, maxZ: z + ez, minY: 0.22, maxY: y + 2.8,
      obb: { cx: x, cz: z, hx: hw, hz: hd, cs, sn }
    });
    streetPointSites.push({ x: x + sn * 2.98, y: y + 2.65, z: z + cs * 2.98, color: 0xb9e8c8, intensity: 12, dist: 8.5 });
  }
  for (const 部件 of 创建地铁入口部件()) {
    addMatrixArrayInstanced(部件.geometry, 部件.material, subwayMatrices, 部件.castShadow);
  }

  const findPropSite = (x, z, width, depth) => {
    const hw = width * 0.5 + 0.15;
    const hd = depth * 0.5 + 0.15;
    const fits = (px, pz) => {
      const block = 取街块(px, pz);
      if (!block || block.median) return false;
      for (const dx of [-hw, 0, hw]) {
        for (const dz of [-hd, 0, hd]) {
          if (取街块(px + dx, pz + dz) !== block) return false;
        }
      }
      return !block.rects.some(([x0, x1, z0, z1]) =>
        px + hw > x0 && px - hw < x1 && pz + hd > z0 && pz - hd < z1)
        && !subwayColliders.some((b) => px + hw > b.minX && px - hw < b.maxX && pz + hd > b.minZ && pz - hd < b.maxZ);
    };
    if (fits(x, z)) return { x, z };
    for (let r = 2; r <= 40; r += 2) {
      for (let k = 0; k < 16; k++) {
        const angle = k / 16 * Math.PI * 2;
        const px = x + Math.cos(angle) * r;
        const pz = z + Math.sin(angle) * r;
        if (fits(px, pz)) return { x: px, z: pz };
      }
    }
    return null;
  };

  const cartLocations = [
    [-17, 152],   
    [-17, 25],    
    [-127, 25],   
    [-202, -28],  
    [-202, -108], 
    [127, -25],   
    [237, -25],   
    [-17, -148],  
    [127, -205],  
    [-17, 325]    
  ];

  const cartMatrices = [];
  for (const [ox, oz] of cartLocations) {
    const raw = 旧帧坐标换算(ox, oz);
    const site = findPropSite(raw.x, raw.z, 3.5, 3.5);
    if (!site) continue;
    const { x, z } = site;
    cartMatrices.push(new THREE.Matrix4().makeTranslation(x, 0, z));
    addFootprint(x, z, 1.5, 2.2);
    streetPointSites.push({ x, y: 2.15, z, color: 0xffdf9e, intensity: 28, dist: 9.5 });
  }
  for (const 部件 of 创建餐车部件()) {
    addMatrixArrayInstanced(部件.geometry, 部件.material, cartMatrices, 部件.castShadow);
  }

  const hydrantPositions = [];
  const mailboxPositions = [];
  for (const ave of 主大道表) {
    for (let row = 0; row < 主横街表.length - 1; row++) {
      const zMid = (主横街表[row].z + 主横街表[row + 1].z) * 0.5;
      const h1 = [ave.x - ave.width * 0.5 - 0.8, zMid - 16];
      const h2 = [ave.x + ave.width * 0.5 + 0.8, zMid + 16];
      const mb = [ave.x + ave.width * 0.5 + 1.2, zMid - 22];
      if (isOnSidewalk(h1[0], h1[1], 0.45)) hydrantPositions.push(h1);
      if (isOnSidewalk(h2[0], h2[1], 0.45)) hydrantPositions.push(h2);
      if (isOnSidewalk(mb[0], mb[1], 0.45)) mailboxPositions.push(mb);
    }
  }

  const hydrantMat = new THREE.MeshStandardNodeMaterial({ color: 0xb8241e, roughness: 0.5, metalness: 0.4 });
  const hydrantInst = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.22, 0.26, 0.85, 8), hydrantMat, hydrantPositions.length);
  hydrantPositions.forEach(([hx, hz], i) => {
    dummy.position.set(hx, 0.64, hz);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    hydrantInst.setMatrixAt(i, dummy.matrix);
  });
  hydrantInst.instanceMatrix.needsUpdate = true;
  group.add(hydrantInst);

  const uspsMat = new THREE.MeshStandardNodeMaterial({ color: 0x183c7a, roughness: 0.45, metalness: 0.35 });
  const mailboxInst = new THREE.InstancedMesh(new THREE.BoxGeometry(0.65, 1.25, 0.65), uspsMat, mailboxPositions.length);
  mailboxPositions.forEach(([mx, mz], i) => {
    dummy.position.set(mx, 0.84, mz);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    mailboxInst.setMatrixAt(i, dummy.matrix);
  });
  mailboxInst.instanceMatrix.needsUpdate = true;
  group.add(mailboxInst);

  const treePositions = []; 
  const CP_LAWN_Y = 1.19;
  const mixSpecies = (r, plane, locust) => (r < plane ? 0 : (r < plane + locust ? 1 : 2));


  const bpl = 布莱恩特公园草坪;
  if (bpl) {
    const ty = bpl.top - 0.2;
    for (let tx = bpl.minX - 6; tx <= bpl.maxX + 6; tx += 6.5) {
      for (const tz of [bpl.minZ - 5, bpl.minZ - 11.5, bpl.maxZ + 5, bpl.maxZ + 11.5]) {
        treePositions.push({ x: tx, y: ty, z: tz, scale: 0.8, species: 0 });
      }
    }
    for (let tz = bpl.minZ; tz <= bpl.maxZ; tz += 6.5) {
      treePositions.push({ x: bpl.minX - 6, y: ty, z: tz, scale: 0.82, species: 0 });
      treePositions.push({ x: bpl.minX - 12.5, y: ty, z: tz, scale: 0.76, species: 0 });
    }
  }

  const cp = CPB;
  for (let tx = cp.minX + 8; tx <= cp.maxX - 8; tx += 9.5) {
    treePositions.push({ x: tx, y: CP_LAWN_Y, z: cp.maxZ - 5, scale: 0.95, species: 0 });
    treePositions.push({ x: tx + 3.5, y: CP_LAWN_Y, z: cp.maxZ - 16, scale: 1.0, species: mixSpecies(位置哈希(tx, 1, 2), 0.5, 0.1) });
    if (位置哈希(tx, 7, 3) > 0.35) {
      treePositions.push({ x: tx - 2.5, y: CP_LAWN_Y, z: cp.maxZ - 31, scale: 1.05, species: mixSpecies(位置哈希(tx, 3, 4), 0.4, 0.15) });
    }
  }

  for (let tz = cp.maxZ - 10; tz >= cp.minZ + 10; tz -= 14) {
    treePositions.push({ x: cp.maxX - 5, y: CP_LAWN_Y, z: tz, scale: 0.92, species: mixSpecies(位置哈希(tz, 1, 1), 0.55, 0.1) });
    treePositions.push({ x: cp.maxX - 15, y: CP_LAWN_Y, z: tz - 6, scale: 0.98, species: mixSpecies(位置哈希(tz, 2, 1), 0.3, 0.1) });
    treePositions.push({ x: cp.minX + 5, y: CP_LAWN_Y, z: tz, scale: 0.92, species: mixSpecies(位置哈希(tz, 3, 1), 0.55, 0.1) });
    treePositions.push({ x: cp.minX + 15, y: CP_LAWN_Y, z: tz - 6, scale: 0.98, species: mixSpecies(位置哈希(tz, 4, 1), 0.3, 0.1) });
  }

  const cpClear = 中央公园空地;
  const mall = cpClear && cpClear.mall;
  if (mall) {
    for (let tz = mall.z0 + 4; tz <= mall.z1 - 4; tz += 9.5) {
      for (const [dx, sc] of [[-16, 1.08], [-9, 1.0], [9, 1.0], [16, 1.08]]) treePositions.push({ x: mall.x + dx, y: CP_LAWN_Y, z: tz, scale: sc, species: 2 });
    }
  }

  if (cpClear) {
    const withBox = (pts) => {
      const b = 多边形包围盒(pts);
      return { pts, x0: b.minX - 4, x1: b.maxX + 4, z0: b.minZ - 4, z1: b.maxZ + 4 };
    };
    const polys = cpClear.polygons.map(withBox);
    const drives = cpClear.drives.map((wp) => {
      const b = withBox(wp.map(([x, z]) => ({ x, z })));
      return { wp, x0: b.x0 - 4, x1: b.x1 + 4, z0: b.z0 - 4, z1: b.z1 + 4 };
    });
    const blocked = (x, z) => {
      for (const P of polys) {
        if (x < P.x0 || x > P.x1 || z < P.z0 || z > P.z1) continue;
        for (const [ox, oz] of [[0, 0], [3.5, 0], [-3.5, 0], [0, 3.5], [0, -3.5]]) if (点是否在多边形内(P.pts, x + ox, z + oz)) return true;
      }
      for (const D of drives) {
        if (x < D.x0 || x > D.x1 || z < D.z0 || z > D.z1) continue;
        for (let i = 0; i < D.wp.length - 1; i++) {
          const [ax, az] = D.wp[i], [bx, bz] = D.wp[i + 1];
          if (点线距离(x, z, ax, az, bx, bz) < 7.5) return true;
        }
      }
      for (const r of cpClear.rects) if (x > r.minX - 2.5 && x < r.maxX + 2.5 && z > r.minZ - 2.5 && z < r.maxZ + 2.5) return true;
      for (const c of cpClear.circles) if (Math.hypot(x - c.x, z - c.z) < c.r) return true;
      return false;
    };
    const SP = 13;
    const z79 = 取街道纵坐标(79);
    const z102 = 取街道纵坐标(102);
    for (let gz = cp.maxZ - 24; gz >= cp.minZ + 12; gz -= SP) {
      for (let gx = cp.minX + 22; gx <= cp.maxX - 22; gx += SP) {
        const tx = gx + (位置哈希(gx, 2.1, gz) - 0.5) * SP * 0.95;
        const tz = gz + (位置哈希(gz, 5.7, gx) - 0.5) * SP * 0.95;
        const woods = (tz > z79 && tz < z79 + 300 && tx > cp.minX + 120 && tx < cp.minX + 480) || (tz < z102 && tx < cp.minX + 520);
        const glade = Math.sin(tx * 0.019 + 1.3) * Math.sin(tz * 0.016 + 0.4) > 0.6;
        const grove = Math.sin(tx * 0.009 + tz * 0.004) + Math.sin(tz * 0.011 - tx * 0.006 + 2.0); 
        const skip = grove > 0.6 ? 0.05 : (grove < -0.8 ? 0.55 : 0.2);
        if (!woods && (glade || 位置哈希(tx, 9.1, tz) < skip)) continue;
        if (blocked(tx, tz)) continue;
        const r = 位置哈希(tz, 6.6, tx);
        const scale = r < 0.18 ? 0.55 + r * 0.8 : 0.72 + Math.pow(r, 0.8) * 0.72; 
        treePositions.push({ x: tx, y: CP_LAWN_Y, z: tz, scale, species: mixSpecies(位置哈希(tx, 4.4, tz), 0.4, 0.15) });
      }
    }
  }

  for (const s of 公园树位 || []) treePositions.push(s);

  let sidewalkTreePositions = 预计算?.树位 ?? null;
  if (!sidewalkTreePositions && 预计算?.街面任务) {
    sidewalkTreePositions = await 预计算.街面任务
      .布放树木({ 点位: 实景树木, 广场矩形: 铺装广场矩形 || [], 杆位: 布放.杆位, 既有树位: treePositions })
      .then((结果) => 结果.树位)
      .catch((错) => {
        记录静默异常('街景', '树木布放 worker 降级', 错, { 频控: 20 });
        return null;
      });
  }
  if (!sidewalkTreePositions) sidewalkTreePositions = 布放树位({ 点位: 实景树木, 广场矩形: 铺装广场矩形 || [], 杆位: 布放.杆位, 既有树位: treePositions });
  for (const tree of sidewalkTreePositions) treePositions.push(tree);
  const treeField = 创建树阵(scene, treePositions, [...colliders, ...subwayColliders], 预计算?.图集 ?? null);
  group.add(treeField.group);
  sidewalkTreePositions = sidewalkTreePositions.filter((t) => treeField.sites.has(t));
  console.info(`[streetDetails] ${treeField.stats.trees} trees (${sidewalkTreePositions.length} street trees)`);

  const grateMat = 创建树池箅材质();
  const pitCurbMat = new THREE.MeshStandardNodeMaterial({ color: 0x484642, roughness: 0.88 });
  const pitSoilMat = new THREE.MeshStandardNodeMaterial({ color: 0x241c14, roughness: 0.96 });

  const pitCurbGeo = new THREE.BoxGeometry(1.7, 0.22, 2.6);
  const pitSoilGeo = new THREE.BoxGeometry(1.35, 0.23, 2.25);
  const pitGrateGeo = new THREE.RingGeometry(0.24, 0.82, 12, 1).rotateX(-Math.PI / 2);
  const gratedTrees = sidewalkTreePositions.filter((t) => t.grate !== false);

  const pitCurbInst = new THREE.InstancedMesh(pitCurbGeo, pitCurbMat, sidewalkTreePositions.length);
  const pitSoilInst = new THREE.InstancedMesh(pitSoilGeo, pitSoilMat, sidewalkTreePositions.length);
  const pitGrateInst = new THREE.InstancedMesh(pitGrateGeo, grateMat, Math.max(1, gratedTrees.length));
  pitCurbInst.receiveShadow = true;
  pitSoilInst.receiveShadow = true;
  pitGrateInst.receiveShadow = true;
  pitGrateInst.count = gratedTrees.length;

  sidewalkTreePositions.forEach((t, i) => {
    dummy.rotation.set(0, t.pitRot || 0, 0);
    dummy.scale.set(t.pitS || 1, 1, 1);
    dummy.position.set(t.x, 0.19, t.z);
    dummy.updateMatrix();
    pitCurbInst.setMatrixAt(i, dummy.matrix);

    dummy.position.set(t.x, 0.20, t.z);
    dummy.updateMatrix();
    pitSoilInst.setMatrixAt(i, dummy.matrix);
  });
  gratedTrees.forEach((t, i) => {
    dummy.rotation.set(0, 0, 0);
    dummy.position.set(t.x, 0.225, t.z);
    dummy.updateMatrix();
    pitGrateInst.setMatrixAt(i, dummy.matrix);
  });
  pitCurbInst.instanceMatrix.needsUpdate = true;
  pitSoilInst.instanceMatrix.needsUpdate = true;
  pitGrateInst.instanceMatrix.needsUpdate = true;
  for (const pit of [pitCurbInst, pitSoilInst, pitGrateInst]) {
    pit.computeBoundingSphere();
    标记实例剔除(pit, 130);
  }
  group.add(pitCurbInst, pitSoilInst, pitGrateInst);

  for (const s of 公园灯位 || []) {
    streetPointSites.push({ x: s.x, y: s.y, z: s.z, color: 0xffe4b4, intensity: 32, dist: 14.0 });
  }

  const STREETLIGHT_SPOT_POOL = 36;
  const STREET_POINT_POOL = 48;
  const STREETLIGHT_DIST = 115;
  const STREET_POINT_DIST = 110;

  const streetLightsGroup = new THREE.Group();
  streetLightsGroup.name = 'StreetClusteredLights';
  scene.add(streetLightsGroup);

  const streetlightSpotPool = [];
  for (let i = 0; i < STREETLIGHT_SPOT_POOL; i++) {
    const spot = new THREE.SpotLight(0xffe8c2, 0, 25, 0.96, 0.82, 1.25);
    spot.position.set(0, -1000, 0);
    spot.target.position.set(0, -1001, 0);
    streetLightsGroup.add(spot, spot.target);
    streetlightSpotPool.push(spot);
  }

  const streetPointPool = [];
  for (let i = 0; i < STREET_POINT_POOL; i++) {
    const pt = new THREE.PointLight(0xffe4b4, 0, 12, 1.35);
    pt.position.set(0, -1000, 0);
    streetLightsGroup.add(pt);
    streetPointPool.push(pt);
  }

  const LIGHT_CELL = 128;
  function indexLights(sites) {
    const cells = new Map();
    for (const s of sites) {
      const key = Math.floor(s.x / LIGHT_CELL) + ',' + Math.floor(s.z / LIGHT_CELL);
      let cell = cells.get(key);
      if (!cell) cells.set(key, cell = []);
      cell.push(s);
    }
    return cells;
  }
  const cobraCells = indexLights(cobraLampSites);
  const pointCells = indexLights(streetPointSites);

  function nearbyLights(cells, camera, range, active) {
    const { x: cx, y: cy, z: cz } = camera.position;
    const me = camera.matrixWorld.elements;
    const fwdX = -me[8], fwdZ = -me[10];
    let count = 0;
    for (let ix = Math.floor((cx - range) / LIGHT_CELL); ix <= Math.floor((cx + range) / LIGHT_CELL); ix++) {
      for (let iz = Math.floor((cz - range) / LIGHT_CELL); iz <= Math.floor((cz + range) / LIGHT_CELL); iz++) {
        for (const s of cells.get(ix + ',' + iz) || []) {
          const dx = s.x - cx, dz = s.z - cz;
          const d2 = dx * dx + dz * dz + cy * cy;
          if (d2 > range * range) continue;
          const effDist = Math.sqrt(d2) + Math.max(0, 6.0 - dx * fwdX - dz * fwdZ) * 2.8;
          if (effDist >= range) continue;
          s._effDist = effDist;
          active[count++] = s;
        }
      }
    }
    active.length = count;
    if (count > 1) active.sort((a, b) => a._effDist - b._effDist);
    return count;
  }

  const activeCobras = [];
  const activePoints = [];

  function smoothFade(d, start, end) {
    const t = Math.min(1, Math.max(0, (end - d) / (end - start)));
    return t * t * (3 - 2 * t);
  }

  function update(camera) {
    if (!camera) return;
    treeField.update(camera.position);
    const glow = 城市统一量.uInteriorGlow.value;
    const lampScale = Math.min(1.25, Math.max(0.0, (glow - 0.36) * 1.15));
    if (lampScale <= 0.001) {
      for (let i = 0; i < STREETLIGHT_SPOT_POOL; i++) {
        streetlightSpotPool[i].intensity = 0;
        streetlightSpotPool[i].position.set(0, -1000, 0);
      }
      for (let i = 0; i < STREET_POINT_POOL; i++) {
        streetPointPool[i].intensity = 0;
        streetPointPool[i].position.set(0, -1000, 0);
      }
      return;
    }

    const cobraCount = nearbyLights(cobraCells, camera, STREETLIGHT_DIST, activeCobras);

    const cobraCutoff = cobraCount > STREETLIGHT_SPOT_POOL
      ? Math.min(STREETLIGHT_DIST, activeCobras[STREETLIGHT_SPOT_POOL]._effDist)
      : STREETLIGHT_DIST;
    const spotUsed = Math.min(cobraCount, STREETLIGHT_SPOT_POOL);
    for (let i = 0; i < spotUsed; i++) {
      const s = activeCobras[i];
      const fade = smoothFade(s._effDist, cobraCutoff * 0.62, cobraCutoff);
      const spot = streetlightSpotPool[i];
      spot.position.set(s.x, s.y, s.z);
      spot.target.position.set(s.tx, 0.0, s.tz);
      spot.target.updateMatrixWorld();
      spot.intensity = 88.0 * lampScale * fade;
    }
    for (let i = spotUsed; i < STREETLIGHT_SPOT_POOL; i++) {
      streetlightSpotPool[i].intensity = 0;
      streetlightSpotPool[i].position.set(0, -1000, 0);
    }

    const ptCount = nearbyLights(pointCells, camera, STREET_POINT_DIST, activePoints);

    const ptCutoff = ptCount > STREET_POINT_POOL
      ? Math.min(STREET_POINT_DIST, activePoints[STREET_POINT_POOL]._effDist)
      : STREET_POINT_DIST;
    const ptUsed = Math.min(ptCount, STREET_POINT_POOL);
    for (let i = 0; i < ptUsed; i++) {
      const s = activePoints[i];
      const fade = smoothFade(s._effDist, ptCutoff * 0.62, ptCutoff);
      const pt = streetPointPool[i];
      pt.color.setHex(s.color);
      pt.position.set(s.x, s.y, s.z);
      pt.distance = s.dist;
      pt.intensity = s.intensity * lampScale * fade;
    }
    for (let i = ptUsed; i < STREET_POINT_POOL; i++) {
      streetPointPool[i].intensity = 0;
      streetPointPool[i].position.set(0, -1000, 0);
    }
  }

  function 统计() {
    return {
      路灯灯罩: lampHeadMatrices.length,
      行人灯球: pedPostMatrices.length,
      路名牌: streetBladeMatrices.length,
      信号灯: signalIntersections.length,
      音频信号: audioSignals.length
    };
  }

  scene.add(group);
  return {
    group, footprints, signalClock, signalIntersections, audioSignals, treeField, update, 统计,
    实例剔除米: { 行人灯: 剔除米表.行人灯, 路灯: 剔除米表.路灯, 信号灯: 剔除米表.信号灯, 树坑: 130 }
  };
}

export { 构建街道细节 };
