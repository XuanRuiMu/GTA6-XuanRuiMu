import { 取街块, 全部大道表, 全部街道表, 街区表 } from './城市配置.js';
import { 布放街道树木 } from './树木布点.js';

const 布放参数 = Object.freeze({
  杆格米: 8,
  信号杆宽米: 0.5,
  路灯杆宽米: 0.45,
  行人灯杆宽米: 0.4,
  路口角余量米: 1.25,
  路口角备用米: 0.85,
  杆净距米: 6.0,
  杆净距宽松米: 6.5,
  行人灯净距米: 5.2,
  行人灯净距宽松米: 5.5,
  树干净距米: 2.2,
  广场树距米: 1.5,
  矩阵长度: 16
});

const 新建矩阵组 = () => ({ 值: [], 数量: 0 });

export function 合成矩阵(x, y, z, 旋x, 旋y, 旋z, 缩x, 缩y, 缩z) {
  const a = Math.cos(旋x), b = Math.sin(旋x);
  const c = Math.cos(旋y), d = Math.sin(旋y);
  const e = Math.cos(旋z), f = Math.sin(旋z);
  const ae = a * e, af = a * f, be = b * e, bf = b * f;
  return [
    c * e * 缩x, (af + be * d) * 缩x, (bf - ae * d) * 缩x, 0,
    -c * f * 缩y, (ae - bf * d) * 缩y, (be + af * d) * 缩y, 0,
    d * 缩z, -b * c * 缩z, a * c * 缩z, 0,
    x, y, z, 1
  ];
}

function 写矩阵(组, x, y, z, 旋x, 旋y, 旋z, 缩x, 缩y, 缩z) {
  const 值 = 组.值;
  for (const 项 of 合成矩阵(x, y, z, 旋x, 旋y, 旋z, 缩x, 缩y, 缩z)) 值.push(项);
  组.数量++;
}

export function 导出矩阵组(组) {
  return Float32Array.from(组.值);
}

function 建杆格() {
  const cells = new Map();
  const 键 = (x, z, 格米) => Math.floor(x / 格米) + ',' + Math.floor(z / 格米);
  return {
    cells,
    键,
    加(x, z) {
      const k = 键(x, z, 布放参数.杆格米);
      let cell = cells.get(k);
      if (!cell) cells.set(k, cell = []);
      cell.push({ x, z });
    },
    净距内(x, z, 净距) {
      const md2 = 净距 * 净距;
      const 格米 = 布放参数.杆格米;
      for (let ix = Math.floor((x - 净距) / 格米); ix <= Math.floor((x + 净距) / 格米); ix++) {
        for (let iz = Math.floor((z - 净距) / 格米); iz <= Math.floor((z + 净距) / 格米); iz++) {
          for (const p of cells.get(ix + ',' + iz) || []) {
            if ((p.x - x) ** 2 + (p.z - z) ** 2 < md2) return false;
          }
        }
      }
      return true;
    }
  };
}

function 建街块判定(广场矩形) {
  const inPlaza = (x, z, m = 1.0) =>
    广场矩形.some((r) => x > r.minX - m && x < r.maxX + m && z > r.minZ - m && z < r.maxZ + m);
  const isOnCurbIsland = (x, z, pad = 0.55) => {
    const b = 取街块(x, z);
    if (!b || b.median) return false;
    if (pad <= 0) return true;
    const b1 = 取街块(x - pad, z);
    const b2 = 取街块(x + pad, z);
    const b3 = 取街块(x, z - pad);
    const b4 = 取街块(x, z + pad);
    return !!(b1 && !b1.median && b2 && !b2.median && b3 && !b3.median && b4 && !b4.median);
  };
  const isOnSidewalk = (x, z, pad = 0.55) => {
    if (!isOnCurbIsland(x, z, pad)) return false;
    const b = 取街块(x, z);
    return !(b.park > 0.6) && !inPlaza(x, z, 1.0);
  };
  return { inPlaza, isOnCurbIsland, isOnSidewalk };
}

/**
 * @param {{ 广场矩形?: Array<{ minX: number, maxX: number, minZ: number, maxZ: number }> }} [选项]
 */
export function 布放灯杆({ 广场矩形 = [] } = {}) {
  const 杆格 = 建杆格();
  const { inPlaza, isOnCurbIsland, isOnSidewalk } = 建街块判定(广场矩形);
  const 占地 = [];
  const 灯杆组 = 新建矩阵组();
  const 悬臂组 = 新建矩阵组();
  const 黄箱组 = 新建矩阵组();
  const 大道透镜组 = 新建矩阵组();
  const 街灯透镜组 = 新建矩阵组();
  const 路名牌组 = 新建矩阵组();
  const 行人灯箱组 = 新建矩阵组();
  const 行人灯杆组 = 新建矩阵组();
  const 灯头组 = 新建矩阵组();
  const 杆位 = [];
  const 音频信号 = [];
  const 信号路口 = [];
  const 路灯点 = [];
  const 行人灯点 = [];

  const 加杆 = (x, z, 宽) => {
    杆格.加(x, z);
    杆位.push({ x, z });
    占地.push({ minX: x - 宽 / 2, maxX: x + 宽 / 2, minZ: z - 宽 / 2, maxZ: z + 宽 / 2, pedestrianOnly: true });
  };

  for (const ave of 全部大道表) {
    if (ave.isHighway) continue;
    for (const st of 全部街道表) {
      const avenueRun = ave.segs?.find((s) => st.z >= s.z0 && st.z <= s.z1);
      const streetRun = st.runs?.find((s) => ave.x >= s[0] && ave.x <= s[1]);
      if (!avenueRun || !streetRun) continue;
      const cornerOffsetX = (ave.hasMedian ? 33 : avenueRun.w) * 0.5 + 布放参数.路口角余量米;
      const cornerOffsetZ = streetRun[3] * 0.5 + 布放参数.路口角余量米;
      let placedSignal = false;
      const corners = [
        { sx: 1, sz: -1, armDir: -1 },
        { sx: -1, sz: 1, armDir: 1 }
      ];
      for (const c of corners) {
        let px = ave.x + c.sx * cornerOffsetX;
        let pz = st.z + c.sz * cornerOffsetZ;
        if (!isOnCurbIsland(px, pz, 0.55) || inPlaza(px, pz, 1.0)) {
          const altX = ave.x + c.sx * (cornerOffsetX + 布放参数.路口角备用米);
          const altZ = st.z + c.sz * (cornerOffsetZ + 布放参数.路口角备用米);
          if (isOnCurbIsland(altX, altZ, 0.55) && !inPlaza(altX, altZ, 1.0)) {
            px = altX;
            pz = altZ;
          } else {
            continue;
          }
        }
        if (取街块(px + c.armDir * 3.1, pz) || !杆格.净距内(px, pz, 布放参数.杆净距米)) continue;
        加杆(px, pz, 布放参数.信号杆宽米);
        if (!placedSignal) {
          信号路口.push({ x: ave.x, z: st.z });
          placedSignal = true;
        }

        写矩阵(灯杆组, px, 3.3, pz, 0, 0, 0, 0.14, 6.4, 0.14);
        写矩阵(路名牌组, px + c.armDir * 0.68, 4.65, pz, 0, 0, 0, 1.38, 0.34, 0.08);
        写矩阵(行人灯箱组, px + c.armDir * 0.24, 3.15, pz, 0, 0, 0, 1, 1, 1);
        音频信号.push({ x: px + c.armDir * 0.24, y: 3.15, z: pz, isAvenue: true });

        const armX = px + c.armDir * 3.25;
        写矩阵(悬臂组, armX, 6.1, pz, 0, 0, 0, 6.5, 0.11, 0.11);

        const cornerLampX = px + c.armDir * 1.85;
        写矩阵(灯头组, cornerLampX, 6.22, pz, 0, 0, 0, 1, 1, 1);
        路灯点.push({ x: cornerLampX, y: 6.18, z: pz, tx: px + c.armDir * 2.8, tz: pz - c.sz * 1.4 });

        for (const armDist of [3.1, 5.5]) {
          const 透镜组 = armDist < 4.0 ? 大道透镜组 : 街灯透镜组;
          写矩阵(黄箱组, px + c.armDir * armDist, 5.42, pz, 0, armDist < 4.0 ? 0 : Math.PI / 2, 0, 1, 1, 1);
          写矩阵(透镜组, px + c.armDir * armDist, 5.42, pz, 0, armDist < 4.0 ? 0 : Math.PI / 2, 0, 1, 1, 1);
        }
      }
    }
  }

  for (const b of 街区表 || []) {
    if (!b || !b.poly || b.poly.length < 3 || b.median || b.park > 0.6) continue;
    const poly = b.poly;
    for (let i = 0; i < poly.length; i++) {
      const p0 = poly[i];
      const p1 = poly[(i + 1) % poly.length];
      const dx = p1.x - p0.x;
      const dz = p1.z - p0.z;
      const len = Math.hypot(dx, dz);
      if (len < 24) continue;
      const ux = dx / len;
      const uz = dz / len;
      const mx = (p0.x + p1.x) * 0.5;
      const mz = (p0.z + p1.z) * 0.5;

      let inx = -uz;
      let inz = ux;
      if (取街块(mx + inx * 1.6, mz + inz * 1.6) !== b) {
        inx = uz;
        inz = -ux;
      }
      if (取街块(mx + inx * 1.6, mz + inz * 1.6) !== b) continue;
      const outX = -inx;
      const outZ = -inz;
      if (取街块(mx + outX * 2.5, mz + outZ * 2.5)) continue;

      const isAvenueEdge = Math.abs(uz) > 0.65;
      if (isAvenueEdge) {
        const armYaw = Math.atan2(-outZ, outX);
        const cobraFracs = inx > 0 ? [0.26, 0.72] : [0.32, 0.78];
        for (const f of cobraFracs) {
          const cx = p0.x + dx * f;
          const cz = p0.z + dz * f;
          const lx = cx + inx * 1.08;
          const lz = cz + inz * 1.08;
          const headX = lx + outX * 2.6;
          const headZ = lz + outZ * 2.6;
          if (
            !isOnSidewalk(lx, lz, 0.55) ||
            取街块(cx + outX * 2.5, cz + outZ * 2.5) ||
            取街块(headX, headZ) ||
            !杆格.净距内(lx, lz, 布放参数.杆净距宽松米)
          ) {
            continue;
          }
          加杆(lx, lz, 布放参数.路灯杆宽米);
          写矩阵(灯杆组, lx, 4.3, lz, 0, 0, 0, 0.12, 8.4, 0.12);
          写矩阵(悬臂组, lx + outX * 1.15, 8.2, lz + outZ * 1.15, 0, armYaw, 0, 2.3, 0.09, 0.09);
          写矩阵(灯头组, headX, 8.08, headZ, 0, armYaw, 0, 1, 1, 1);
          路灯点.push({ x: headX, y: 8.02, z: headZ, tx: lx + outX * 3.4, tz: lz + outZ * 3.4 });
        }

        const pedFracs = len >= 48 ? [0.16, 0.50, 0.84] : [0.24, 0.76];
        for (const f of pedFracs) {
          const cx = p0.x + dx * f;
          const cz = p0.z + dz * f;
          const px = cx + inx * 1.42;
          const pz = cz + inz * 1.42;
          if (
            !isOnSidewalk(px, pz, 0.55) ||
            取街块(cx + outX * 2.2, cz + outZ * 2.2) ||
            !杆格.净距内(px, pz, 布放参数.行人灯净距米)
          ) {
            continue;
          }
          加杆(px, pz, 布放参数.行人灯杆宽米);
          写矩阵(行人灯杆组, px, 0.18, pz, 0, 0, 0, 1, 1, 1);
          行人灯点.push({ x: px, y: 4.02, z: pz, color: 0xffe0aa, intensity: 30, dist: 14.5 });
        }
      } else if (len >= 36) {
        const crossFracs = len >= 115 ? [0.20, 0.40, 0.60, 0.80] : [0.24, 0.50, 0.76];
        for (const f of crossFracs) {
          const cx = p0.x + dx * f;
          const cz = p0.z + dz * f;
          const px = cx + inx * 1.22;
          const pz = cz + inz * 1.22;
          if (
            !isOnSidewalk(px, pz, 0.55) ||
            取街块(cx + outX * 2.2, cz + outZ * 2.2) ||
            !杆格.净距内(px, pz, 布放参数.行人灯净距宽松米)
          ) {
            continue;
          }
          加杆(px, pz, 布放参数.行人灯杆宽米);
          写矩阵(行人灯杆组, px, 0.18, pz, 0, 0, 0, 1, 1, 1);
          行人灯点.push({ x: px, y: 4.02, z: pz, color: 0xffe0aa, intensity: 28, dist: 14.0 });
        }
      }
    }
  }

  return {
    灯杆组,
    悬臂组,
    黄箱组,
    大道透镜组,
    街灯透镜组,
    路名牌组,
    行人灯箱组,
    行人灯杆组,
    灯头组,
    音频信号,
    信号路口,
    占地,
    路灯点,
    行人灯点,
    杆位
  };
}

/**
 * @param {{ 点位: ArrayLike<number>, 广场矩形?: Array<{ minX: number, maxX: number, minZ: number, maxZ: number }>, 杆位?: Array<{ x: number, z: number }>, 既有树位?: object[] }} 输入
 */
export function 布放树位({ 点位, 广场矩形 = [], 杆位 = [], 既有树位 = [] } = /** @type {any} */ ({})) {
  const 杆格 = 建杆格();
  for (const 杆 of 杆位) 杆格.加(杆.x, 杆.z);
  const { inPlaza } = 建街块判定(广场矩形);
  return 布放街道树木(点位, 既有树位, (x, z) =>
    !inPlaza(x, z, 布放参数.广场树距米) && 杆格.净距内(x, z, 布放参数.树干净距米));
}

/**
 * @param {{ 点位: ArrayLike<number>, 广场矩形?: Array<{ minX: number, maxX: number, minZ: number, maxZ: number }>, 既有树位?: object[] }} 输入
 */
export function 布放街面细节({ 点位, 广场矩形 = [], 既有树位 = [] } = /** @type {any} */ ({})) {
  const 杆 = 布放灯杆({ 广场矩形 });
  const 树位 = 布放树位({ 点位, 广场矩形, 杆位: 杆.杆位, 既有树位 });
  return { ...杆, 树位 };
}

export { 布放参数, 建街块判定 };
