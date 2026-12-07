import * as THREE from 'three/webgpu';
import { 创建建筑占地 } from './建筑占地.js';
import { 创建路缘石材质, 创建幕墙材质, 创建人行道材质, 创建战前建筑材质, 创建路面材质, 创建金属护栏材质 } from './TSL材质.js';
import { 创建树阵 } from './树木.js';

const 地面厚米 = 2.6;

function 轮廓形状(点, 孔们) {
  const 形状 = new THREE.Shape(点.map((p) => new THREE.Vector2(p.x, -p.z)));
  for (const 孔 of 孔们 || []) {
    if (!孔 || 孔.length < 3) continue;
    const 路径 = new THREE.Path(孔.map((p) => new THREE.Vector2(p.x, -p.z)));
    形状.holes.push(路径);
  }
  return 形状;
}

function 水平面(点们, 材质, 高度, 名) {
  const 形状 = new THREE.Shape(点们.map((p) => new THREE.Vector2(p.x, -p.z)));
  const 几何 = new THREE.ShapeGeometry(形状);
  几何.rotateX(-Math.PI / 2);
  const 网格 = new THREE.Mesh(几何, 材质);
  网格.name = 名;
  网格.position.y = 高度;
  网格.receiveShadow = true;
  return 网格;
}

function 条带(甲, 乙, 宽米, 材质, 高度, 名) {
  const dx = 乙.x - 甲.x;
  const dz = 乙.z - 甲.z;
  const 长 = Math.hypot(dx, dz);
  if (长 < 0.5) return null;
  const 网格 = new THREE.Mesh(new THREE.PlaneGeometry(长, 宽米), 材质);
  网格.rotation.x = -Math.PI / 2;
  网格.rotation.z = -Math.atan2(dz, dx);
  网格.position.set((甲.x + 乙.x) / 2, 高度, (甲.z + 乙.z) / 2);
  if (材质.map) 网格.material.map.repeat.set(长 / 4, 宽米 / 4);
  网格.receiveShadow = true;
  网格.name = 名;
  网格.userData.长度 = 长;
  return 网格;
}

function 量化(值, 份数) {
  return Math.abs(Math.floor((值 % 997) / 997 * 份数)) % 份数;
}

function 块组网格(块们, 材质, 名) {
  if (!块们.length) return null;
  const 几何们 = 块们.map((块) => {
    const 几何 = new THREE.BoxGeometry(块.maxX - 块.minX, 块.maxY - 块.minY, 块.maxZ - 块.minZ);
    几何.translate((块.minX + 块.maxX) / 2, (块.minY + 块.maxY) / 2, (块.minZ + 块.maxZ) / 2);
    return 几何;
  });
  const 合并几何 = 合并几何体(几何们);
  const 网格 = new THREE.Mesh(合并几何, 材质);
  网格.name = 名;
  网格.castShadow = true;
  网格.receiveShadow = true;
  return 网格;
}

function 合并几何体(几何们) {
  const 位置 = [];
  const 法线 = [];
  const 索引 = [];
  let 偏移 = 0;
  for (const 几何 of 几何们) {
    const 位 = 几何.getAttribute('position');
    const 法 = 几何.getAttribute('normal');
    for (let i = 0; i < 位.count; i++) {
      位置.push(位.getX(i), 位.getY(i), 位.getZ(i));
      法线.push(法.getX(i), 法.getY(i), 法.getZ(i));
    }
    if (几何.index) for (let i = 0; i < 几何.index.count; i++) 索引.push(几何.index.getX(i) + 偏移);
    else for (let i = 0; i < 位.count; i++) 索引.push(i + 偏移);
    偏移 += 位.count;
    几何.dispose();
  }
  const 合并 = new THREE.BufferGeometry();
  合并.setAttribute('position', new THREE.Float32BufferAttribute(位置, 3));
  合并.setAttribute('normal', new THREE.Float32BufferAttribute(法线, 3));
  合并.setIndex(索引);
  合并.computeBoundingSphere();
  return 合并;
}

function 平面片(甲, 乙, 宽米, 高度) {
  const dx = 乙.x - 甲.x;
  const dz = 乙.z - 甲.z;
  const 长 = Math.hypot(dx, dz);
  if (长 < 0.5) return null;
  const 几何 = new THREE.PlaneGeometry(长, 宽米);
  几何.rotateX(-Math.PI / 2);
  几何.rotateY(-Math.atan2(dz, dx));
  几何.translate((甲.x + 乙.x) / 2, 高度, (甲.z + 乙.z) / 2);
  return 几何;
}

function 无向盒(minX, maxX, minZ, maxZ, minY, maxY, 材质, 名) {
  const 盒 = new THREE.Mesh(new THREE.BoxGeometry(maxX - minX, maxY - minY, maxZ - minZ), 材质);
  盒.position.set((minX + maxX) / 2, (minY + maxY) / 2, (minZ + maxZ) / 2);
  盒.castShadow = true;
  盒.receiveShadow = true;
  盒.name = 名;
  return 盒;
}

function 建地面(结果, 材质) {
  const 孔们 = 结果.运河.map((河) => 河.孔).filter(Boolean);
  const 形状 = 轮廓形状(结果.岸线, 孔们);
  const 几何 = new THREE.ExtrudeGeometry(形状, { depth: 地面厚米, bevelEnabled: false, curveSegments: 1 });
  几何.rotateX(-Math.PI / 2);
  const 网格 = new THREE.Mesh(几何, 材质);
  网格.name = '切片地面';
  网格.position.y = -地面厚米;
  网格.receiveShadow = true;
  return 网格;
}

function 建立面材质(建筑表) {
  const 缓存 = new Map();
  const 材质表 = [];
  for (const 楼 of 建筑表) {
    const 主色 = 楼.风格.主色;
    const 强调色 = 楼.风格.强调色;
    const 调色组 = ['粉墙', '薄荷', '奶油', '浅青'][量化(主色, 4)];
    const 键 = `${调色组}_${楼.塔楼 ? '塔' : '楼'}`;
    if (!缓存.has(键)) {
      const 材质 = 楼.塔楼
        ? 创建幕墙材质({ glassTint: 楼.风格.强调色, frameTint: 楼.风格.主色, windowWidth: 1.9, floorHeight: 3.4, reflectivity: 0.7, litProbability: 0.5, warmth: 0.7, seed: 21.4, footprintLocal: true })
        : 创建战前建筑材质({ 贴图族: '白色灰泥', stoneColor: 楼.风格.主色, trimColor: 楼.风格.强调色, windowWidth: 1.8, floorHeight: 3.4, windowRatioX: 0.34, windowRatioY: 0.62, litProbability: 0.5, warmth: 0.75, seed: 21.9, footprintLocal: true });
      缓存.set(键, { 材质, 记录们: [], 调色: { 主色, 强调色 } });
      材质表.push(缓存.get(键));
    }
    缓存.get(键).记录们.push(楼);
  }
  return 材质表;
}

function 建建筑(group, 建筑表) {
  const 材质表 = 建立面材质(建筑表);
  const 碰撞 = [];
  for (const 组 of 材质表) {
    const 记录 = 组.记录们.map((楼, 序) => ({
      polygons: [{ outer: 楼.多边形.map((点) => ({ x: 点.x, z: 点.z })) }],
      height: 楼.高度米,
      cx: (楼.多边形[0].x + 楼.多边形[2].x) / 2,
      cz: (楼.多边形[0].z + 楼.多边形[2].z) / 2,
      seed: 序 * 31 + 5,
      tone: 0.5,
      storefronts: 楼.临街米 > 0
    }));
    const 网格组 = 创建建筑占地(组.材质, 记录);
    网格组.name = `切片建筑_${材质表.indexOf(组)}`;
    group.add(网格组);
  }
  const 檐口材质 = 创建金属护栏材质({ 底: 0xe7ded0, 风化: 0.65 });
  const 冠材质 = 创建金属护栏材质({ 底: 0x2f5d62, 风化: 0.45 });
  const 檐口块 = [];
  const 冠块 = [];
  for (const 楼 of 建筑表) {
    const xs = 楼.多边形.map((点) => 点.x);
    const zs = 楼.多边形.map((点) => 点.z);
    const minX = Math.min(...xs), maxX = Math.max(...xs), minZ = Math.min(...zs), maxZ = Math.max(...zs);
    const 檐口高 = Math.max(0.4, 楼.风格.檐口米);
    檐口块.push({ minX: minX - 0.35, maxX: maxX + 0.35, minZ: minZ - 0.35, maxZ: maxZ + 0.35, minY: 楼.高度米, maxY: 楼.高度米 + 檐口高 });
    if (楼.塔楼) {
      const 塔缩 = Math.min(maxX - minX, maxZ - minZ) * 0.32;
      const 塔高 = 楼.高度米 * 0.18 + 3;
      冠块.push({ minX: (minX + maxX) / 2 - 塔缩 / 2, maxX: (minX + maxX) / 2 + 塔缩 / 2, minZ: (minZ + maxZ) / 2 - 塔缩 / 2, maxZ: (minZ + maxZ) / 2 + 塔缩 / 2, minY: 楼.高度米 + 檐口高, maxY: 楼.高度米 + 檐口高 + 塔高 });
    }
    碰撞.push({ minX, maxX, minZ, maxZ, minY: 0, maxY: 楼.高度米, polygon: 楼.多边形 });
  }
  const 檐口网格 = 块组网格(檐口块, 檐口材质, '装饰檐口');
  if (檐口网格) group.add(檐口网格);
  const 冠网格 = 块组网格(冠块, 冠材质, '装饰塔冠');
  if (冠网格) group.add(冠网格);
  return 碰撞;
}

function 建路网(group, 结果) {
  const 路面材质 = 创建路面材质();
  const 人行道材质 = 创建人行道材质();
  const 路缘材质 = 创建路缘石材质();
  const 桥栏材质 = 创建金属护栏材质({ 底: 0xf1ece2, 风化: 0.7 });
  const 标线材质 = new THREE.MeshStandardNodeMaterial({ color: 0xdfd9c6, roughness: 0.8 });
  const 标线几何 = [];
  const 人行道几何 = [];
  const 路缘几何 = [];
  const 路面们 = [];
  for (const 段 of 结果.路网) {
    const 路 = 条带(段.起, 段.止, 段.宽米, 路面材质, 0.03, `切片路面_${段.id}`);
    if (!路) continue;
    group.add(路);
    路面们.push(路);
    const dx = 段.止.x - 段.起.x;
    const dz = 段.止.z - 段.起.z;
    const 长 = Math.hypot(dx, dz);
    const nx = -dz / 长;
    const nz = dx / 长;
    for (const 侧 of [-1, 1]) {
      const 偏移 = 段.宽米 / 2 + 段.人行道宽米 / 2;
      const 甲 = { x: 段.起.x + nx * 偏移 * 侧, z: 段.起.z + nz * 偏移 * 侧 };
      const 乙 = { x: 段.止.x + nx * 偏移 * 侧, z: 段.止.z + nz * 偏移 * 侧 };
      const 道几何 = 平面片(甲, 乙, 段.人行道宽米, 0.14);
      if (道几何) 人行道几何.push(道几何);
      const 缘偏移 = 偏移 - 段.人行道宽米 / 2 + 0.12;
      const 缘几何 = 平面片(
        { x: 段.起.x + nx * 缘偏移 * 侧, z: 段.起.z + nz * 缘偏移 * 侧 },
        { x: 段.止.x + nx * 缘偏移 * 侧, z: 段.止.z + nz * 缘偏移 * 侧 },
        0.24, 0.18);
      if (缘几何) 路缘几何.push(缘几何);
    }
    const 数 = Math.floor(长 / 12);
    for (let i = 1; i < 数; i++) {
      const t = i / 数;
      const 块 = new THREE.PlaneGeometry(0.3, 4);
      块.rotateX(-Math.PI / 2);
      块.rotateY(-Math.atan2(dz, dx));
      块.translate(段.起.x + dx * t, 0.045, 段.起.z + dz * t);
      标线几何.push(块);
    }
    if (!结果.运河.some((河) => 运河相交(河, 段))) continue;
    const 横 = Math.abs(dx) > Math.abs(dz);
    const 桥板 = 无向盒(
      Math.min(段.起.x, 段.止.x) - (横 ? 0 : 段.宽米 / 2), Math.max(段.起.x, 段.止.x) + (横 ? 0 : 段.宽米 / 2),
      Math.min(段.起.z, 段.止.z) - (横 ? 段.宽米 / 2 : 0), Math.max(段.起.z, 段.止.z) + (横 ? 段.宽米 / 2 : 0),
      -0.7, 0.05, 路面材质, `切片桥面_${段.id}`);
    group.add(桥板);
    路面们.push(桥板);
    for (const 侧 of [-1, 1]) {
      const 半 = 段.宽米 / 2 - 0.15;
      const 栏 = 横
        ? 无向盒(Math.min(段.起.x, 段.止.x), Math.max(段.起.x, 段.止.x), (段.起.z + 段.止.z) / 2 + 侧 * 半 - 0.12, (段.起.z + 段.止.z) / 2 + 侧 * 半 + 0.12, 0.05, 1.05, 桥栏材质, '切片桥栏')
        : 无向盒((段.起.x + 段.止.x) / 2 + 侧 * 半 - 0.12, (段.起.x + 段.止.x) / 2 + 侧 * 半 + 0.12, Math.min(段.起.z, 段.止.z), Math.max(段.起.z, 段.止.z), 0.05, 1.05, 桥栏材质, '切片桥栏');
      group.add(栏);
    }
  }
  if (标线几何.length) {
    const 标线 = new THREE.Mesh(合并几何体(标线几何), 标线材质);
    标线.name = '切片标线';
    group.add(标线);
  }
  if (人行道几何.length) {
    const 人行道 = new THREE.Mesh(合并几何体(人行道几何), 人行道材质);
    人行道.name = '切片人行道';
    人行道.receiveShadow = true;
    group.add(人行道);
  }
  if (路缘几何.length) {
    const 路缘 = new THREE.Mesh(合并几何体(路缘几何), 路缘材质);
    路缘.name = '切片路缘';
    group.add(路缘);
  }
  return 路面们;
}

function 运河相交(河, 段) {
  const 甲 = 河.中心线[0];
  const 乙 = 河.中心线[河.中心线.length - 1];
  const 半 = 河.宽度米 / 2;
  const 段MinX = Math.min(段.起.x, 段.止.x), 段MaxX = Math.max(段.起.x, 段.止.x);
  const 段MinZ = Math.min(段.起.z, 段.止.z), 段MaxZ = Math.max(段.起.z, 段.止.z);
  return 段MaxX > Math.min(甲.x, 乙.x) - 半 && 段MinX < Math.max(甲.x, 乙.x) + 半
    && 段MaxZ > Math.min(甲.z, 乙.z) - 半 && 段MinZ < Math.max(甲.z, 乙.z) + 半;
}

function 建家具(group, 结果) {
  const 灯材质 = new THREE.MeshStandardNodeMaterial({ color: 0x2b3138, roughness: 0.5, metalness: 0.6 });
  const 灯光材质 = new THREE.MeshBasicNodeMaterial({ color: 0xffe2ad });
  const 护栏材质 = 创建金属护栏材质({ 底: 0xdfe7e2, 风化: 0.8 });
  const 伞材质 = new THREE.MeshStandardNodeMaterial({ color: 0xe9dcc0, roughness: 0.9, side: THREE.DoubleSide });
  const 桶材质 = new THREE.MeshStandardNodeMaterial({ color: 0x2f4a3a, roughness: 0.7, metalness: 0.2 });
  const 表 = {
    路灯: { 几何: new THREE.BoxGeometry(0.22, 5.2, 0.22).translate(0, 2.6, 0), 材质: 灯材质 },
    长椅: { 几何: new THREE.BoxGeometry(1.9, 0.42, 0.62).translate(0, 0.42, 0), 材质: new THREE.MeshStandardNodeMaterial({ color: 0x8a5a36, roughness: 0.8 }) },
    垃圾桶: { 几何: new THREE.CylinderGeometry(0.36, 0.3, 0.95, 10).translate(0, 0.47, 0), 材质: 桶材质 },
    遮阳伞: { 几何: new THREE.ConeGeometry(1.5, 0.7, 10).translate(0, 2.3, 0), 材质: 伞材质 },
    护栏: { 几何: new THREE.BoxGeometry(0.18, 0.95, 0.18).translate(0, 0.48, 0), 材质: 护栏材质 }
  };
  for (const [名, 项] of Object.entries(表)) {
    const 件们 = 结果.街道家具.filter((件) => 件.种类 === 名);
    if (!件们.length) continue;
    const 实例 = new THREE.InstancedMesh(项.几何, 项.材质, 件们.length);
    实例.name = `切片家具_${名}`;
    const 矩阵 = new THREE.Matrix4();
    const 四元 = new THREE.Quaternion();
    const 轴 = new THREE.Vector3(0, 1, 0);
    件们.forEach((件, 序) => {
      四元.setFromAxisAngle(轴, 件.朝向 || 0);
      矩阵.compose(new THREE.Vector3(件.x, 0.14, 件.z), 四元, new THREE.Vector3(1, 1, 1));
      实例.setMatrixAt(序, 矩阵);
    });
    实例.castShadow = true;
    group.add(实例);
  }
  const 灯件 = 结果.街道家具.filter((件) => 件.种类 === '路灯');
  if (灯件.length) {
    const 光 = new THREE.InstancedMesh(new THREE.BoxGeometry(0.42, 0.16, 0.42), 灯光材质, 灯件.length);
    光.name = '切片路灯头';
    const 矩阵 = new THREE.Matrix4();
    灯件.forEach((件, 序) => {
      矩阵.makeTranslation(件.x, 5.1, 件.z);
      光.setMatrixAt(序, 矩阵);
    });
    group.add(光);
  }
}

function 建沙滩(group, 结果) {
  if (!结果.沙滩?.多边形 || 结果.沙滩.多边形.length < 3) return null;
  const 材质 = new THREE.MeshStandardNodeMaterial({ color: 0xe4d3a8, roughness: 0.95, side: THREE.DoubleSide });
  const 沙 = 水平面(结果.沙滩.多边形, 材质, 0.06, '切片沙滩');
  group.add(沙);
  return 沙;
}

export function 构建区域切片(scene, 结果) {
  const group = new THREE.Group();
  group.name = `区域切片_${结果.区域id}`;
  const 地面材质 = new THREE.MeshStandardNodeMaterial({ color: 0x7f8a72, roughness: 0.93 });
  const 地面 = 建地面(结果, 地面材质);
  group.add(地面);
  建沙滩(group, 结果);
  const 路面 = 建路网(group, 结果);
  const 建筑碰撞 = 建建筑(group, 结果.建筑);
  const 栏杆碰撞 = 结果.碰撞.filter((件) => 件.类别 === '运河' || 件.类别 === '堤岸').map((件) => ({ ...件, maxY: 0.95 }));
  const 树系统 = 结果.树木.length
    ? 创建树阵(scene, 结果.树木.map((树) => ({ x: 树.x, z: 树.z, species: 树.品种, scale: Math.max(0.6, (树.高度米 || 10) / 11) })), [], null)
    : null;
  if (树系统) {
    树系统.group.name = `切片树木_${结果.区域id}`;
    scene.add(树系统.group);
  }
  建家具(group, 结果);
  scene.add(group);

  const 碰撞 = [...建筑碰撞, ...栏杆碰撞];
  const 海滨 = 结果.路网.find((段) => 段.类别 === '海滨大道') ?? 结果.路网[0];
  const 出生 = 海滨
    ? { x: (海滨.起.x + 海滨.止.x) / 2, z: (海滨.起.z + 海滨.止.z) / 2, heading: Math.PI }
    : { x: (结果.边界.minX + 结果.边界.maxX) / 2, z: (结果.边界.minZ + 结果.边界.maxZ) / 2, heading: Math.PI };

  return {
    group,
    colliders: 碰撞,
    trees: 树系统,
    出生,
    统计: { ...结果.统计, 碰撞盒: 碰撞.length, 路面网格: 路面.length },
    销毁() {
      scene.remove(group);
      if (树系统) scene.remove(树系统.group);
      group.traverse((件) => {
        if (件.geometry) 件.geometry.dispose();
      });
    }
  };
}
