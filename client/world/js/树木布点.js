import { 取街块, 取分区, 洛克里奇公园范围 } from './城市配置.js';
import { 离岸距离米 } from './世界配置.js';
import { 位置哈希 } from './随机.js';
import { 品种区域权重 } from '../../../shared/domain/植被图谱.js';
import { 植被图谱序, 植被图谱表, 取共享品种, 图谱品种区域权重, 区域树种表, 图谱品种数 } from './植被图谱.js';

const 海滨离岸米 = 130;
const 码头离岸米 = 320;

const 商业分区 = new Set(['Downtown', 'Little Haiti', 'Vice Port 港区', 'La Perle 与 Salton', 'Stockyard', 'Tequesta', '运河区与离岸岛链', 'Peacock Bay 与 Bayside']);

const 郊区分区 = new Set(['机场北郊', 'Little Cuba', 'Rockridge', 'Vice Beach 海滨', 'Ocean Beach']);

const 区域品种表 = Object.freeze({
  海滨: Object.freeze(['椰枣棕榈', '王棕', '榕树']),
  公园: Object.freeze(['榕树', '木兰', '木棉', '垂柳', '花坛']),
  商业: Object.freeze(['木兰', '榕树', '木棉', '王棕']),
  住宅: Object.freeze(['木兰', '榕树', '垂柳', '木棉', '松']),
  郊区: Object.freeze(['松', '垂柳', '木棉', '榕树']),
  码头: Object.freeze(['灌木丛', '藤蔓', '椰枣棕榈', '榕树', '垂柳'])
});

function 邻接公园(x, z) {
  for (const [dx, dz] of [[10, 0], [-10, 0], [0, 10], [0, -10], [16, 0], [-16, 0], [0, 16], [0, -16]]) {
    const 块 = 取街块(x + dx, z + dz);
    if (块 && 块.park > 0.6) return true;
  }
  return false;
}

function 判定植被区域(x, z, 街块) {
  const 离岸 = 离岸距离米(x, z);
  if (离岸 < 海滨离岸米) return '海滨';
  const 分区 = 取分区(x, z);
  const 公园边 = 16;
  const 近公园 = x > 洛克里奇公园范围.minX - 公园边 && x < 洛克里奇公园范围.maxX + 公园边 && z > 洛克里奇公园范围.minZ - 公园边 && z < 洛克里奇公园范围.maxZ + 公园边;
  if (近公园 || (街块 && 街块.park > 0.6) || 邻接公园(x, z)) return '公园';
  if (离岸 < 码头离岸米 && !商业分区.has(分区) && !郊区分区.has(分区)) return '码头';
  if (商业分区.has(分区)) return '商业';
  if (郊区分区.has(分区)) return '郊区';
  return '住宅';
}

const 图谱区域id = '罪恶都市';

const 区域图谱品种表 = Object.freeze(Object.fromEntries(Object.keys(区域品种表).map(区域 => [
  区域,
  Object.freeze((区域树种表[图谱区域id] ?? []).filter(名 => 区域品种表[区域].includes(取共享品种(名))))
])));

function 图谱权重(名) {
  let 和 = 0;
  for (const 图谱名 of 植被图谱序) {
    if (取共享品种(图谱名) !== 名) continue;
    和 += 图谱品种区域权重(图谱名, 图谱区域id);
  }
  return 和;
}

function 取区域品种(区域, 掷点) {
  const 名表 = 区域品种表[区域] ?? 区域品种表.住宅;
  let 总 = 0;
  const 权重们 = 名表.map(名 => {
    const 图谱权 = 图谱权重(名);
    const 权 = 图谱权 > 0 ? 图谱权 : Math.max(0, Number(品种区域权重(名, 区域)) || 0);
    总 += 权;
    return 权;
  });
  if (总 <= 0) return 名表[0];
  const 点 = Math.min(0.999999, Math.max(0, Number(掷点) || 0)) * 总;
  let 余 = 点;
  for (let i = 0; i < 名表.length; i += 1) {
    余 -= 权重们[i];
    if (余 <= 0) return 名表[i];
  }
  return 名表[名表.length - 1];
}

function 取区域图谱品种(区域, 掷点) {
  const 名表 = 区域图谱品种表[区域] ?? 区域图谱品种表.住宅;
  if (!名表.length) return 植被图谱序[0];
  let 总 = 0;
  const 权重们 = 名表.map(名 => {
    const 权 = 图谱品种区域权重(名, 图谱区域id);
    总 += 权;
    return 权;
  });
  if (总 <= 0) return 名表[0];
  const 点 = Math.min(0.999999, Math.max(0, Number(掷点) || 0)) * 总;
  let 余 = 点;
  for (let i = 0; i < 名表.length; i += 1) {
    余 -= 权重们[i];
    if (余 <= 0) return 名表[i];
  }
  return 名表[名表.length - 1];
}

function 布放街道树木(points, existingSites, isClear) {
  const cells = new Map();
  const insert = (site) => {
    const key = Math.floor(site.x / 4) + ',' + Math.floor(site.z / 4);
    if (!cells.has(key)) cells.set(key, []);
    cells.get(key).push(site);
  };
  for (const site of existingSites) insert(site);
  const occupied = (x, z) => {
    const cx = Math.floor(x / 4), cz = Math.floor(z / 4);
    for (let ix = cx - 1; ix <= cx + 1; ix++) {
      for (let iz = cz - 1; iz <= cz + 1; iz++) {
        for (const s of cells.get(ix + ',' + iz) || []) {
          if ((s.x - x) ** 2 + (s.z - z) ** 2 < 9) return true;
        }
      }
    }
    return false;
  };

  const sites = [];
  for (let i = 0; i < points.length; i += 2) {
    const sourceX = points[i], sourceZ = points[i + 1];
    const originalBlock = 取街块(sourceX, sourceZ);
    if (originalBlock && (originalBlock.park > 0.6 || originalBlock.median)) continue;
    const blocks = new Set();
    if (originalBlock) blocks.add(originalBlock);
    else {
      for (const dx of [-2, 0, 2]) for (const dz of [-2, 0, 2]) {
        const b = 取街块(sourceX + dx, sourceZ + dz);
        if (b && b.park <= 0.6 && !b.median) blocks.add(b);
      }
    }

    let edge = null;
    for (const block of blocks) {
      for (let j = 0; j < block.poly.length; j++) {
        const a = block.poly[j], b = block.poly[(j + 1) % block.poly.length];
        const dx = b.x - a.x, dz = b.z - a.z, length = Math.hypot(dx, dz);
        if (length < 0.01) continue;
        const t = Math.max(0, Math.min(1, ((sourceX - a.x) * dx + (sourceZ - a.z) * dz) / (length * length)));
        const x = a.x + t * dx, z = a.z + t * dz;
        const distance = Math.hypot(sourceX - x, sourceZ - z);
        if (distance > (originalBlock ? 8 : 2) || (edge && distance >= edge.distance)) continue;
        edge = { block, x, z, dx: dx / length, dz: dz / length, distance };
      }
    }
    if (!edge) continue;
    let nx = -edge.dz, nz = edge.dx;
    if (取街块(edge.x + nx * 0.9, edge.z + nz * 0.9) !== edge.block) { nx = -nx; nz = -nz; }
    const move = !originalBlock || edge.distance < 0.9;
    const x = move ? edge.x + nx * 0.9 : sourceX;
    const z = move ? edge.z + nz * 0.9 : sourceZ;
    if ((x - sourceX) ** 2 + (z - sourceZ) ** 2 > 9 || 取街块(x, z) !== edge.block) continue;
    if (!isClear(x, z) || occupied(x, z)) continue;

    const crossStreet = Math.abs(edge.dx) > Math.abs(edge.dz);
    const narrow = crossStreet && !!取街块(x - nx * 14, z - nz * 14);
    const pitS = narrow ? 0.7 : 1;
    let fits = true;
    for (const across of [-0.85, 0.85]) for (const along of [-1.3, 1.3]) {
      if (取街块(x + across * pitS * nx + along * edge.dx,
        z + across * pitS * nz + along * edge.dz) !== edge.block) fits = false;
    }
    if (!fits) continue;

    const r = 位置哈希(x, 6.1, z);
    const 街区种子 = 位置哈希(edge.block.cx, 7.3, edge.block.cz);
    const 区域 = 判定植被区域(x, z, edge.block);
    const 品名 = 取区域品种(区域, 街区种子);
    const yaw = Math.atan2(edge.dx, edge.dz);
    const site = { x, y: 0.22, z, scale: narrow ? 0.54 + r * 0.1 : 0.6 + r * 0.2,
      species: 品名,
      yaw, sx: 0.82, tier: crossStreet ? 2 : 1, pitRot: yaw, grate: !crossStreet, pitS,
      植被区域: 区域 };
    sites.push(site);
    insert(site);
  }
  return sites;
}

export { 布放街道树木, 判定植被区域, 取区域品种, 区域品种表, 区域图谱品种表, 取区域图谱品种, 植被图谱表, 图谱品种数 };
