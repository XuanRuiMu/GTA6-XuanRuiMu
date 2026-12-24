import * as THREE from 'three/webgpu';
import { 人行横道宽 } from './路网.js';
import { 创建路面标线材质 } from './TSL材质.js';
import { 路面面层余量米 } from './世界区块流式.js';
import { 桑葚32随机 } from './随机.js';
import {
  道路标线参数表,
  路面点状贴花表,
  标线条目表,
  贴花深度偏移表,
  判定道路类型,
  斑马线格内条纹数,
  取图集条目序号,
  取图集格UV
} from '../../../shared/domain/材质族.js';

const WHITE = new THREE.Color(0xffffff);
const GREEN = new THREE.Color(0x3fb86a);
const HEIGHT = 贴花深度偏移表.路面米;
const PAINT_CELL_SIZE = 1200;
const PAINT_CULL_DISTANCE = 1650;
const PAINT_MAX_SEGMENT = 200;
const WIDEN_SPHERE_PAD = 16;
const 标线图集 = '标线';
const 贴花路缘最小余量 = 0.9;
export { 路面面层余量米 };
export const 路面标线抬升米 = 路面面层余量米 + 贴花深度偏移表.路面米;
export function 标线贴合高度(局部高, 地形高度) {
  return 局部高 + 地形高度 + 路面标线抬升米;
}
const 箭头最短路段 = 40;
const 点状贴花名表 = ['井盖', '方形井盖', '排水篦', '修补块', '油渍', '消防栓位'];

function 建造顶点槽() {
  return {
    position: [], 附加: [], paint: [], colors: [], 图集: [], 贴花: [], 贴花框: [], index: []
  };
}

function 创建路面标线分块器(name, { cellSize = PAINT_CELL_SIZE, cullDistance = PAINT_CULL_DISTANCE } = {}) {
  const cells = new Map();

  function 取格槽(mx, mz) {
    const key = (Math.floor(mx / cellSize) << 16) ^ (Math.floor(mz / cellSize) & 0xffff);
    let cell = cells.get(key);
    if (!cell) cells.set(key, (cell = 建造顶点槽()));
    return cell;
  }

  function 推四边形(cell, 顶点, 条目, col, period, duty, 种, 重复米) {
    const 规 = 标线条目表[条目] ?? 标线条目表.实线;
    const 格 = Math.max(0, 取图集条目序号(标线图集, 条目));
    const [框u, 框v, 框宽, 框高] = 取图集格UV(标线图集, 格);
    const 复用 = 重复米 > 0 ? 重复米 : 规.沿长重复米;
    const i = cell.position.length / 3;
    for (const [x, y, z, 侧x, 侧z, u, 沿] of 顶点) {
      cell.position.push(x, y, z);
      cell.附加.push(侧x, 侧z, 规.轴向交换 ? 1 : 0, 种);
      cell.paint.push(u, period, duty);
      cell.colors.push(col.r, col.g, col.b);
      cell.图集.push(框u, 框v, 框宽, 框高);
      cell.贴花.push(u, 沿, 复用);
      cell.贴花框.push(规.占用[0], 规.占用[1], 规.占用[2], 规.占用[3]);
    }
    cell.index.push(i, i + 1, i + 2, i, i + 2, i + 3);
  }

  function pushQuad(ax, ay, az, bx, by, bz, sx, sz, col, period, duty, u0, u1, 条目 = '实线', 种 = 0, 重复米 = 0) {
    const cell = 取格槽((ax + bx) * 0.5, (az + bz) * 0.5);
    推四边形(cell, [
      [ax - sx, ay, az - sz, -sx, -sz, u0, 0],
      [ax + sx, ay, az + sz, sx, sz, u0, 1],
      [bx + sx, by, bz + sz, sx, sz, u1, 1],
      [bx - sx, by, bz - sz, -sx, -sz, u1, 0]
    ], 条目, col, period, duty, 种, 重复米);
  }

  function strip3D(ax, ay, az, bx, by, bz, w, col, period = 1, duty = 1, phase = 0, flow = 1, 条目 = '实线', 种 = 0, 重复米 = 0) {
    const len = Math.hypot(bx - ax, bz - az);
    if (len < 0.05) return;
    const sx = ((az - bz) / len) * w * 0.5;
    const sz = ((bx - ax) / len) * w * 0.5;
    const parts = Math.max(1, Math.ceil(len / PAINT_MAX_SEGMENT));
    for (let k = 0; k < parts; k++) {
      const t0 = k / parts;
      const t1 = (k + 1) / parts;
      pushQuad(
        ax + (bx - ax) * t0,
        ay + (by - ay) * t0,
        az + (bz - az) * t0,
        ax + (bx - ax) * t1,
        ay + (by - ay) * t1,
        az + (bz - az) * t1,
        sx,
        sz,
        col,
        period,
        duty,
        phase + len * t0 * flow,
        phase + len * t1 * flow,
        条目,
        种,
        重复米
      );
    }
  }

  function decal3D(cx, cy, cz, dx, dz, 长, 宽, col, 条目, 种 = 0) {
    const 半长 = 长 * 0.5;
    const 半宽 = 宽 * 0.5;
    const ax = cx - dx * 半长, az = cz - dz * 半长;
    const bx = cx + dx * 半长, bz = cz + dz * 半长;
    const sx = -dz * 半宽, sz = dx * 半宽;
    const cell = 取格槽(cx, cz);
    推四边形(cell, [
      [ax - sx, cy, az - sz, -sx, -sz, 0, 0],
      [ax + sx, cy, az + sz, sx, sz, 0, 1],
      [bx + sx, cy, bz + sz, sx, sz, 长, 1],
      [bx - sx, cy, bz - sz, -sx, -sz, 长, 0]
    ], 条目, col, 1, 1, 种, 长);
  }

  function build() {
    const group = new THREE.Group();
    group.name = name;
    const material = 创建路面标线材质();
    let first = null;

    for (const cell of cells.values()) {
      if (!cell.index.length) continue;
      const vertCount = cell.position.length / 3;
      const normal = new Float32Array(cell.position.length);
      for (let i = 1; i < normal.length; i += 3) normal[i] = 1;

      const geometry = new THREE.BufferGeometry();
      geometry.setAttribute('position', new THREE.Float32BufferAttribute(cell.position, 3));
      geometry.setAttribute('normal', new THREE.BufferAttribute(normal, 3));
      geometry.setAttribute('color', new THREE.Float32BufferAttribute(cell.colors, 3));
      geometry.setAttribute('附加', new THREE.Float32BufferAttribute(cell.附加, 4));
      geometry.setAttribute('paint', new THREE.Float32BufferAttribute(cell.paint, 3));
      geometry.setAttribute('图集', new THREE.Float32BufferAttribute(cell.图集, 4));
      geometry.setAttribute('贴花', new THREE.Float32BufferAttribute(cell.贴花, 3));
      geometry.setAttribute('贴花框', new THREE.Float32BufferAttribute(cell.贴花框, 4));
      geometry.setIndex(
        vertCount <= 65535
          ? new THREE.Uint16BufferAttribute(cell.index, 1)
          : new THREE.Uint32BufferAttribute(cell.index, 1)
      );
      geometry.computeBoundingSphere();
      if (geometry.boundingSphere) geometry.boundingSphere.radius += WIDEN_SPHERE_PAD;

      const mesh = new THREE.Mesh(geometry, material);
      mesh.name = `${name}Chunk`;
      mesh.receiveShadow = true;
      mesh.renderOrder = -1;
      mesh.userData.cullDistance = cullDistance;
      if (first) mesh.userData.sharesPipelineWith = first;
      else first = mesh;
      group.add(mesh);
    }
    cells.clear();
    return group;
  }

  return { strip3D, decal3D, build };
}

function 取标线布置(类型) {
  const 参数 = 道路标线参数表[类型];
  return {
    车道线宽: 参数.车道线宽米,
    虚线期: 参数.虚线期长米,
    虚线占空: 参数.虚线占空,
    双黄线宽: 参数.双黄线宽米,
    停止线宽: 参数.停止线宽米,
    斑马线深: 参数.斑马线深米,
    斑马线期: 参数.斑马线期长米,
    斑马线占空: 参数.斑马线占空,
    斑马线边距: 参数.斑马线边距米,
    斑马线重复: 参数.斑马线期长米 * 斑马线格内条纹数,
    车位线宽: 参数.车位线宽米,
    边线内缩: 参数.边线内缩米,
    箭头长: 参数.箭头长米,
    箭头宽: 参数.箭头宽米,
    箭头距路口: 参数.路口箭头距米,
    长距: 参数.车道线长距米
  };
}

function 构建路面标线(scene, network, sharedBuilder = null) {
  const builder = sharedBuilder || 创建路面标线分块器('RoadMarkings');
  const lines = [];
  const bends = new Map();

  const at = (e, s, o) => [e.sx + e.dx * s + e.rx * o, e.sz + e.dz * s + e.rz * o];
  const strip = (ax, az, bx, bz, w, col, period = 1, duty = 1, phase = 0, flow = 1, 条目 = '实线', 重复米 = 0) => {
    builder.strip3D(ax, HEIGHT, az, bx, HEIGHT, bz, w, col, period, duty, phase, flow, 条目, 0, 重复米);
  };

  const along = (e, o, w, col, period = 1, duty = 1, 条目 = '实线') => {
    const start = (e.sx - e.x0) * e.dx + (e.sz - e.z0) * e.dz;
    const ends = [at(e, e.from.shape ? -start : 0.9, o), at(e, e.to.shape ? e.span - start : e.len - 0.9, o)];
    lines.push({ e, o, w, col, period, duty, 条目, ends, joins: [] });
  };
  const across = (e, s, o0, o1, w, col, period, duty, 条目 = '实线', 重复米 = 0) => {
    const a = at(e, s, o0);
    const b = at(e, s, o1);
    strip(a[0], a[1], b[0], b[1], w, col, period, duty, 0, 1, 条目, 重复米);
  };
  const clearCentre = (e, o) => {
    if (!network.isRoadClear) return false;
    const steps = Math.max(1, Math.ceil((e.len - 1.8) / 2.5));
    for (let i = 0; i <= steps; i++) {
      const s = 0.9 + (e.len - 1.8) * i / steps;
      for (const offset of [o - 0.12, o + 0.12]) if (!network.isRoadClear(...at(e, s, offset), 0.15)) return false;
    }
    return true;
  };

  const roads = new Map();
  for (const e of network.paintEdges || network.edges) {
    const key = Math.min(e.from.id, e.to.id) * 65536 + Math.max(e.from.id, e.to.id);
    if (roads.has(key)) roads.get(key).push(e);
    else roads.set(key, [e]);
  }

  const 布点 = (e, 类型, 双向) => {
    const 布 = 取标线布置(类型);
    const 种子 = 桑葚32随机((Math.min(e.from.id, e.to.id) * 73856093) ^ (Math.max(e.from.id, e.to.id) * 19349663) ^ 0x9e3779b9);
    const 可布长 = e.len - 16;
    if (可布长 <= 0) return;
    for (const 名 of 点状贴花名表) {
      const 规 = 路面点状贴花表[名];
      const 步 = 规.间距米;
      if (!(步 > 0)) continue;
      for (let s = 8 + 种子() * 步; s < e.len - 8; s += 步 * (0.55 + 种子() * 0.9)) {
        const 摇 = 种子();
        if (摇 > 规.概率) continue;
        const 侧 = 种子() < 0.5 ? -1 : 1;
        const 偏移 = 侧 * Math.max(0.6, e.half + 规.路缘偏移米);
        if (Math.abs(偏移) > e.half - 贴花路缘最小余量) continue;
        const [x, z] = at(e, s, 偏移);
        const 宽 = 规.宽米 * (0.85 + 种子() * 0.3);
        builder.decal3D(x, HEIGHT, z, e.dx, e.dz, 规.长米, 宽, WHITE, 规.条目, Math.floor(种子() * 997));
      }
    }
    if (!e.to.shape && e.len > 箭头最短路段) {
      const 车道们 = [...new Set(e.lanes.map((o) => Math.abs(o)))].sort((a, b) => a - b);
      const 中心距 = e.len - 布.箭头距路口 - 布.箭头长 * 0.5;
      for (const [k, 距中] of 车道们.entries()) {
        for (const 侧 of 双向 ? [1, -1] : [1]) {
          const o = 侧 * 距中;
          if (Math.abs(o) > e.half - 布.箭头宽) continue;
          const [x, z] = at(e, 中心距, o);
          const 条目 = k === 0 && 车道们.length >= 2 && 侧 > 0 ? '左转箭头' : '直行箭头';
          const 朝 = 侧 > 0 ? [e.dx, e.dz] : [-e.dx, -e.dz];
          builder.decal3D(x, HEIGHT, z, 朝[0], 朝[1], 布.箭头长, 布.箭头宽, WHITE, 条目, 31 + k * 7 + (侧 > 0 ? 0 : 3));
        }
      }
    }
  };

  for (const [e, back] of roads.values()) {
    const firstLine = lines.length;
    const lanes = e.lanes.map((o) => ({ o, dir: 1 }));
    if (back) for (const o of back.lanes) lanes.push({ o: -o, dir: -1 });
    lanes.sort((p, q) => p.o - q.o);
    const 类型 = 判定道路类型(lanes.length, e.half);
    const 布 = 取标线布置(类型);
    布点(e, 类型, !!back);

    for (let k = 0; k + 1 < lanes.length; k++) {
      const p = lanes[k];
      const q = lanes[k + 1];
      const mid = (p.o + q.o) / 2;
      if (q.o - p.o > 4.5 && (p.dir === q.dir || !clearCentre(e, mid))) continue;
      if (p.dir === q.dir) {
        along(e, mid, 布.车道线宽, WHITE, 布.虚线期, 布.虚线占空, '实线');
      } else {
        along(e, mid, 布.双黄线宽, WHITE, 1, 1, '双黄线');
      }
    }

    if (!back && e.axis === 'ave' && lanes.length >= 4) {
      for (const [edge, sign] of [[lanes[lanes.length - 1].o + 1.8, 1], [lanes[0].o - 1.8, -1]]) {
        const curb = sign * e.half;
        if ((curb - edge) * sign < 3.5) continue;
        along(e, edge + sign * 布.边线内缩, 布.车道线宽, WHITE, 1, 1, '实线');
        along(e, curb - sign * 2.4, 布.车道线宽, WHITE, 1, 1, '实线');
        along(e, curb - sign * 1.3, 2.0, GREEN, 1, 1, '实线');
      }
    }

    for (const f of back ? [e, back] : [e]) {
      if (f.to.shape) continue;
      const left = back ? Math.max(0, f.lanes[0] - 1.8) : -f.half;
      across(f, f.len - 0.35, left + 0.1, f.half - 0.1, 布.停止线宽, WHITE, 1, 1, '停止线');
    }

    if (!e.from.shape) across(e, -人行横道宽 / 2, -e.half, e.half, 布.斑马线深, WHITE, 1, 1, '斑马线', 布.斑马线重复);
    if (!e.to.shape) across(e, e.len + 人行横道宽 / 2, -e.half, e.half, 布.斑马线深, WHITE, 1, 1, '斑马线', 布.斑马线重复);

    for (const [end, node] of [[0, e.from], [1, e.to]]) {
      if (!node.shape) continue;
      if (!bends.has(node.id)) bends.set(node.id, []);
      bends.get(node.id).push({ e, end, lines: lines.slice(firstLine) });
    }
  }

  for (const roadsAtBend of bends.values()) {
    if (roadsAtBend.length !== 2) continue;
    const [a, b] = roadsAtBend;
    const sign = a.end === b.end ? -1 : 1;
    if ((a.e.dx * b.e.dx + a.e.dz * b.e.dz) * sign < 0.5) continue;
    for (const p of a.lines) {
      let q = null;
      let distance = 0.5;
      for (const line of b.lines) {
        const d = Math.abs(p.o - line.o * sign);
        if (!line.joins[b.end] && line.col === p.col && line.w === p.w && line.period === p.period &&
          line.duty === p.duty && line.条目 === p.条目 && d < distance) {
          q = line;
          distance = d;
        }
      }
      if (!q) continue;
      const A = p.ends[a.end];
      const B = q.ends[b.end];
      const dx = B[0] - A[0];
      const dz = B[1] - A[1];
      const cross = a.e.dx * b.e.dz - a.e.dz * b.e.dx;
      let join;
      if (Math.abs(cross) < 0.001) {
        if (Math.hypot(dx, dz) > 0.5) continue;
        join = [(A[0] + B[0]) * 0.5, (A[1] + B[1]) * 0.5];
      } else {
        const t = (dx * b.e.dz - dz * b.e.dx) / cross;
        const u = (dx * a.e.dz - dz * a.e.dx) / cross;
        const limit = Math.min(6, a.e.span * 0.25, b.e.span * 0.25);
        if (Math.abs(t) > limit || Math.abs(u) > limit) continue;
        join = [A[0] + a.e.dx * t, A[1] + a.e.dz * t];
      }
      p.ends[a.end] = q.ends[b.end] = join;
      p.joins[a.end] = [q, b.end];
      q.joins[b.end] = [p, a.end];
    }
  }

  for (const line of lines) {
    for (const end of [0, 1]) {
      if (!line.joins[end]) line.ends[end] = at(line.e, end ? line.e.len - 0.9 : 0.9, line.o);
    }
    line.len = Math.hypot(line.ends[1][0] - line.ends[0][0], line.ends[1][1] - line.ends[0][1]);
  }
  for (const root of lines) {
    if (root.phase !== undefined) continue;
    root.phase = 0;
    root.flow = 1;
    const stack = [root];
    while (stack.length) {
      const line = stack.pop();
      for (let end = 0; end < 2; end++) {
        if (!line.joins[end]) continue;
        const [next, nextEnd] = line.joins[end];
        if (next.phase !== undefined) continue;
        next.flow = line.flow * (end === nextEnd ? -1 : 1);
        next.phase = line.phase + end * line.len * line.flow - nextEnd * next.len * next.flow;
        next.phase = ((next.phase % next.period) + next.period) % next.period;
        stack.push(next);
      }
      strip(...line.ends[0], ...line.ends[1], line.w, line.col, line.period, line.duty, line.phase, line.flow, line.条目);
    }
  }

  const group = builder.build();
  scene.add(group);
  return group;
}

export { 构建路面标线, 创建路面标线分块器, 取标线布置 };
