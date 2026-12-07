import { deflateSync } from 'node:zlib';
import { createHash } from 'node:crypto';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const 本文件 = fileURLToPath(import.meta.url);
const 项目根 = join(dirname(本文件), '..');
const 默认输出 = join(项目根, 'public', 'textures');
const 规格文件 = join(项目根, 'shared', 'domain', '材质族.ts');

export function 读取规格() {
  const 源 = readFileSync(规格文件, 'utf8');
  const 抽取 = (名) => {
    const 起 = 源.indexOf(`export const ${名}`);
    if (起 < 0) throw new Error(`材质族.ts 缺少 ${名}`);
    const 等 = 源.indexOf('=', 起);
    const 左 = 源.indexOf('{', 等);
    let 深 = 0;
    for (let i = 左; i < 源.length; i++) {
      if (源[i] === '{') 深++;
      else if (源[i] === '}') {
        深--;
        if (深 === 0) return JSON.parse(源.slice(左, i + 1));
      }
    }
    throw new Error(`${名} 字面量未闭合`);
  };
  return { 贴图案据: 抽取('贴图案据'), 贴图集据: 抽取('贴图集据') };
}

const 规格 = 读取规格();

const 钳 = (值, 下 = 0, 上 = 1) => (值 < 下 ? 下 : 值 > 上 ? 上 : 值);
const 混 = (a, b, t) => a + (b - a) * t;
const 柔 = (下, 上, 值) => {
  const t = 钳((值 - 下) / Math.max(1e-9, 上 - 下));
  return t * t * (3 - 2 * t);
};
const 小数 = (值) => 值 - Math.floor(值);

function 哈希(x, y, 种子) {
  let h = (Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263) + Math.imul(种子 | 0, 1442695041)) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

export function 周期噪声(u, v, 频率, 种子) {
  const 频 = Math.max(1, Math.round(频率));
  const x = u * 频, y = v * 频;
  const x0 = Math.floor(x), y0 = Math.floor(y);
  const fx = x - x0, fy = y - y0;
  const sx = fx * fx * (3 - 2 * fx), sy = fy * fy * (3 - 2 * fy);
  const xa = ((x0 % 频) + 频) % 频, xb = (xa + 1) % 频;
  const ya = ((y0 % 频) + 频) % 频, yb = (ya + 1) % 频;
  const a = 哈希(xa, ya, 种子), b = 哈希(xb, ya, 种子);
  const c = 哈希(xa, yb, 种子), d = 哈希(xb, yb, 种子);
  return (a + (b - a) * sx) * (1 - sy) + (c + (d - c) * sx) * sy;
}

function 分形(u, v, 基频, 种子, 层数 = 4, 保留 = 0.55) {
  let 和 = 0, 幅 = 1, 总 = 0, 频 = 基频;
  for (let i = 0; i < 层数; i++) {
    和 += 周期噪声(u, v, 频, 种子 + i * 7919) * 幅;
    总 += 幅;
    幅 *= 保留;
    频 = Math.min(512, 频 * 2);
  }
  return 和 / 总;
}

function 脊分形(u, v, 基频, 种子, 层数 = 3) {
  return 1 - Math.abs(分形(u, v, 基频, 种子, 层数) * 2 - 1);
}

function 段距(px, py, ax, ay, bx, by) {
  const dx = bx - ax, dy = by - ay;
  const t = 钳(((px - ax) * dx + (py - ay) * dy) / Math.max(1e-9, dx * dx + dy * dy));
  return Math.hypot(px - (ax + dx * t), py - (ay + dy * t));
}

function 圆距(px, py, cx, cy, r) {
  return Math.hypot(px - cx, py - cy) - r;
}

function 盒距(px, py, cx, cy, hx, hy, 圆角 = 0) {
  const qx = Math.abs(px - cx) - hx + 圆角;
  const qy = Math.abs(py - cy) - hy + 圆角;
  return Math.hypot(Math.max(qx, 0), Math.max(qy, 0)) + Math.min(Math.max(qx, qy), 0) - 圆角;
}

function 涂色(像素, 起, r, g, b, a) {
  if (a <= 0) return;
  像素[起] = Math.round(钳(混(像素[起] / 255, r, a)) * 255);
  像素[起 + 1] = Math.round(钳(混(像素[起 + 1] / 255, g, a)) * 255);
  像素[起 + 2] = Math.round(钳(混(像素[起 + 2] / 255, b, a)) * 255);
  像素[起 + 3] = Math.round(钳(像素[起 + 3] / 255 + a) * 255);
}

const 配方表 = {
  沥青(u, v) {
    const 粗骨 = 周期噪声(u, v, 96, 11);
    const 砂 = 分形(u, v, 64, 23, 3);
    const 斑 = 分形(u, v, 8, 31, 3);
    const 大斑 = 周期噪声(u, v, 3, 41);
    const 骨料格 = 96;
    const qx = Math.floor(u * 骨料格), qy = Math.floor(v * 骨料格);
    const 亮石 = 哈希(qx, qy, 53);
    const 石距 = Math.hypot(小数(u * 骨料格) - 0.5, 小数(v * 骨料格) - 0.5);
    const 亮 = 亮石 > 0.88 ? 柔(0.88, 0.97, 亮石) * (1 - 柔(0.1, 0.42, 石距)) : 0;
    const 颗粒 = 粗骨 * 0.55 + 砂 * 0.3 + 斑 * 0.15;
    const 亮度 = 0.5 + (颗粒 - 0.5) * 0.62 + (大斑 - 0.5) * 0.16 + 亮 * 0.3;
    const 高 = 0.42 + 粗骨 * 0.3 + 砂 * 0.18 + 亮 * 0.35 + (斑 - 0.5) * 0.12;
    const 糙 = 0.63 + 颗粒 * 0.14 + 大斑 * 0.06;
    return {
      反照率: [亮度 * 0.95, 亮度 * 0.96, 亮度 * 1.0],
      高度: 高,
      粗糙度: 糙,
      金属度: 0.02,
      AO: 0.94 + 粗骨 * 0.06
    };
  },
  人行道板(u, v) {
    const 每边 = 2;
    const fu = 小数(u * 每边), fv = 小数(v * 每边);
    const 格x = Math.floor(u * 每边), 格y = Math.floor(v * 每边);
    const 板纹 = 哈希(格x, 格y, 97);
    const 缝 = 0.0075;
    const 边距 = Math.min(Math.min(fu, 1 - fu), Math.min(fv, 1 - fv));
    const 缝量 = 1 - 柔(缝 * 0.5, 缝 * 1.6, 边距);
    const 倒角 = 1 - 柔(缝 * 1.4, 缝 * 5.0, 边距);
    const 扫痕 = 周期噪声(u, v, 6, 107) * 0.6 + 周期噪声(u * 1, v, 256, 109) * 0.4;
    const 细孔 = 分形(u, v, 128, 113, 2);
    const 污 = 分形(u, v, 5, 127, 3);
    const 口香糖格 = 24;
    const gx = Math.floor(u * 口香糖格), gy = Math.floor(v * 口香糖格);
    const 有糖 = 哈希(gx, gy, 131) > 0.94;
    const 糖心x = 0.2 + 哈希(gx, gy, 137) * 0.6, 糖心y = 0.2 + 哈希(gx, gy, 139) * 0.6;
    const 糖r = 0.04 + 哈希(gx, gy, 149) * 0.05;
    const 糖 = 有糖 ? (1 - 柔(糖r * 0.6, 糖r, Math.hypot(小数(u * 口香糖格) - 糖心x, 小数(v * 口香糖格) - 糖心y))) : 0;
    const 板亮 = 0.78 + 板纹 * 0.14;
    const 亮度 = 板亮 + (扫痕 - 0.5) * 0.06 + (污 - 0.5) * 0.1 - 缝量 * 0.22 - 糖 * 0.42;
    const 高 = 0.55 + 倒角 * 0.12 - 缝量 * 0.4 + (细孔 - 0.5) * 0.06 - 糖 * 0.05;
    const 糙 = 0.72 + 扫痕 * 0.1 + 污 * 0.05 - 糖 * 0.12;
    return {
      反照率: [亮度 * 1.0, 亮度 * 0.975, 亮度 * 0.93],
      高度: 高,
      粗糙度: 糙,
      金属度: 0,
      AO: 1 - 缝量 * 0.3 - 糖 * 0.1
    };
  },
  混凝土(u, v) {
    const 板缝 = Math.min(Math.abs(小数(v * 3) - 0.5), Math.abs(小数(v * 3 + 0.5) - 0.5));
    const 缝距 = 1 - 柔(0.004, 0.012, 板缝);
    const 斑 = 分形(u, v, 6, 211, 4);
    const 细 = 分形(u, v, 96, 223, 3);
    const 气孔格 = 128;
    const qx = Math.floor(u * 气孔格), qy = Math.floor(v * 气孔格);
    const 气孔 = 哈希(qx, qy, 227) > 0.88 ? 1 - 柔(0.12, 0.3, Math.hypot(小数(u * 气孔格) - 哈希(qx, qy, 229), 小数(v * 气孔格) - 哈希(qx, qy, 233))) : 0;
    const 拉杆格 = 2;
    const tx = 0.25 + Math.floor(u * 拉杆格) / 拉杆格;
    const ty = 0.5 + Math.floor(v * 拉杆格 * 1.5) / (拉杆格 * 1.5);
    const 拉杆 = 1 - 柔(0.006, 0.014, Math.hypot(u - tx, v - ty));
    const 亮 = 0.82 + (斑 - 0.5) * 0.22 + (细 - 0.5) * 0.07 - 缝距 * 0.16 - 拉杆 * 0.3 - 气孔 * 0.2;
    return {
      反照率: [亮, 亮 * 0.995, 亮 * 0.96],
      高度: 0.55 + (细 - 0.5) * 0.14 - 缝距 * 0.3 - 拉杆 * 0.45 - 气孔 * 0.2,
      粗糙度: 0.82 + (细 - 0.5) * 0.06 + (斑 - 0.5) * 0.05,
      金属度: 0,
      AO: 1 - 缝距 * 0.25 - 拉杆 * 0.2 - 气孔 * 0.2
    };
  },
  红砖(u, v) {
    const 行数 = 8, 列数 = 3;
    const 行 = Math.floor(v * 行数);
    const 错 = (行 % 2) * 0.5;
    const fu = 小数(u * 列数 + 错), fv = 小数(v * 行数);
    const 列 = ((Math.floor(u * 列数 + 错) % 列数) + 列数) % 列数;
    const 砖纹 = 哈希(列, 行, 307);
    const 边 = Math.min(Math.min(fu, 1 - fu) * (1 / 列数), Math.min(fv, 1 - fv) * (1 / 行数));
    const 灰缝 = 0.0055;
    const 灰量 = 1 - 柔(灰缝 * 0.6, 灰缝 * 2.2, 边);
    const 砂纹 = 分形(u, v, 192, 311, 2);
    const 砖斑 = 分形(u, v, 12, 313, 3);
    const 缺口 = 脊分形(u, v, 48, 317, 2);
    const 砖色 = [0.56 + 砖纹 * 0.16, 0.27 + 砖纹 * 0.09, 0.21 + 砖纹 * 0.06];
    const 深砖 = 砖纹 > 0.86 ? 0.82 : 1;
    const 亮度 = (0.94 + (砂纹 - 0.5) * 0.14 + (砖斑 - 0.5) * 0.2) * 深砖;
    const 灰 = 0.62 + 砂纹 * 0.12;
    const 反照率 = 灰量 > 0.5
      ? [灰, 灰 * 0.98, 灰 * 0.93]
      : [砖色[0] * 亮度, 砖色[1] * 亮度, 砖色[2] * 亮度];
    const 高 = 0.62 + (1 - 柔(0, 0.02, 边)) * 0.1 - 灰量 * 0.42 + (砂纹 - 0.5) * 0.05 - 缺口 * 0.03;
    return {
      反照率,
      高度: 高,
      粗糙度: 灰量 > 0.5 ? 0.9 : 0.76 + (砂纹 - 0.5) * 0.08,
      金属度: 0,
      AO: 1 - 灰量 * 0.3
    };
  },
  白色灰泥(u, v) {
    const 抹刀 = 分形(u, v, 4, 401, 4);
    const 旋转 = 周期噪声(u + 周期噪声(u, v, 4, 431) * 0.18, v + 周期噪声(u, v, 4, 433) * 0.18, 9, 409);
    const 细 = 分形(u, v, 128, 419, 3);
    const 裂格 = 6;
    const cx = 小数(u * 裂格 + 周期噪声(u, v, 6, 421) * 0.6);
    const 裂纹 = (1 - 柔(0.0, 0.012, Math.abs(cx - 0.5) - 0.008)) * 柔(0.68, 0.86, 周期噪声(u, v, 3, 427));
    const 亮 = 0.78 + (抹刀 - 0.5) * 0.09 + (旋转 - 0.5) * 0.05 + (细 - 0.5) * 0.04 - 裂纹 * 0.28;
    return {
      反照率: [亮, 亮 * 0.985, 亮 * 0.945],
      高度: 0.58 + (旋转 - 0.5) * 0.14 + (细 - 0.5) * 0.08 - 裂纹 * 0.18,
      粗糙度: 0.86 + (细 - 0.5) * 0.05,
      金属度: 0,
      AO: 1 - 裂纹 * 0.15
    };
  },
  洞石(u, v) {
    const 层 = 周期噪声(u * 0.25, v * 12, 24, 503);
    const 层纹 = 分形(u * 0.5, v * 3.0, 16, 509, 3);
    const 孔格 = 40;
    const qx = Math.floor(u * 孔格), qy = Math.floor(v * 孔格 * 0.6);
    const 有孔 = 哈希(qx, qy, 521);
    const 孔心x = 哈希(qx, qy, 523), 孔心y = 哈希(qx, qy, 527);
    const 孔r = 0.18 + 哈希(qx, qy, 529) * 0.3;
    const fu孔 = 小数(u * 孔格), fv孔 = 小数(v * 孔格 * 0.6);
    const 椭圆 = Math.hypot((fu孔 - 孔心x) * 0.55, fv孔 - 孔心y) - 孔r;
    const 孔边 = 柔(0.02, 0.16, Math.min(fu孔, 1 - fu孔)) * 柔(0.02, 0.16, Math.min(fv孔, 1 - fv孔));
    const 孔 = 有孔 > 0.62 ? (1 - 柔(0.0, 0.08, 椭圆)) * 孔边 : 0;
    const 细孔 = 分形(u, v, 160, 541, 2);
    const 亮 = 0.82 + (层 - 0.5) * 0.14 + (层纹 - 0.5) * 0.08 - 孔 * 0.34 + (细孔 - 0.5) * 0.04;
    return {
      反照率: [亮 * 1.0, 亮 * 0.95, 亮 * 0.84],
      高度: 0.6 + (层纹 - 0.5) * 0.1 - 孔 * 0.32 + (细孔 - 0.5) * 0.04,
      粗糙度: 0.64 + (层 - 0.5) * 0.08 - 孔 * 0.06,
      金属度: 0,
      AO: 1 - 孔 * 0.35
    };
  },
  花岗岩(u, v) {
    const 底 = 分形(u, v, 8, 601, 4);
    const 晶暗格 = 160;
    const ax = Math.floor(u * 晶暗格), ay = Math.floor(v * 晶暗格);
    const 晶距 = 1 - 柔(0.12, 0.62, Math.hypot(小数(u * 晶暗格) - 哈希(ax, ay, 631), 小数(v * 晶暗格) - 哈希(ax, ay, 641)));
    const 暗晶 = 哈希(ax, ay, 607) > 0.66 ? 晶距 : 0;
    const 亮晶 = 哈希(ax, ay, 613) > 0.86 ? 晶距 : 0;
    const 晶粒 = 分形(u, v, 96, 617, 2);
    const 亮 = 0.72 + (底 - 0.5) * 0.18 + (晶粒 - 0.5) * 0.1 - 暗晶 * 0.2 + 亮晶 * 0.26;
    return {
      反照率: [亮 * 1.0, 亮 * 0.98, 亮 * 0.955],
      高度: 0.56 + (晶粒 - 0.5) * 0.1 + 暗晶 * 0.05 + 亮晶 * 0.08 + (底 - 0.5) * 0.06,
      粗糙度: 0.5 + (晶粒 - 0.5) * 0.1 + 暗晶 * 0.06 - 亮晶 * 0.05,
      金属度: 0.02,
      AO: 1 - 暗晶 * 0.03
    };
  },
  木材(u, v) {
    const 板数 = 4;
    const 板 = Math.floor(u * 板数);
    const fu = 小数(u * 板数);
    const 板纹 = 哈希(板, 0, 701);
    const 缝 = 1 - 柔(0.004, 0.016, Math.min(fu, 1 - fu));
    const 弯 = 周期噪声(u, v, 5, 709) * 4 + 周期噪声(u, v, 11, 719) * 1.5;
    const 年轮 = Math.sin((v * 9 + 弯 + 板纹 * 3) * Math.PI * 2) * 0.5 + 0.5;
    const 纹 = 分形(u, v, 96, 727, 3);
    const 竖纹 = 0.5 + 0.5 * Math.sin((u * 64 + 周期噪声(u, v, 8, 729) * 2) * Math.PI * 2);
    const 节格x = Math.floor(u * 板数), 节格y = Math.floor(v * 3);
    const 节 = 哈希(节格x, 节格y, 733) > 0.93 ? 1 - 柔(0.03, 0.12, Math.hypot(小数(u * 板数) - 0.5, 小数(v * 3) - 0.5)) : 0;
    const 亮 = 0.78 + (年轮 - 0.5) * 0.24 + (纹 - 0.5) * 0.12 + (竖纹 - 0.5) * 0.05 - 节 * 0.3 - 缝 * 0.5 + 板纹 * 0.08;
    return {
      反照率: [亮 * 1.0, 亮 * 0.72, 亮 * 0.5],
      高度: 0.55 + (纹 - 0.5) * 0.12 + (年轮 - 0.5) * 0.06 - 缝 * 0.3 - 节 * 0.12,
      粗糙度: 0.58 + (纹 - 0.5) * 0.1 + 节 * 0.08,
      金属度: 0,
      AO: 1 - 缝 * 0.25 - 节 * 0.1
    };
  },
  深色金属(u, v) {
    const 相 = 周期噪声(u, v, 6, 807) * 4 + 周期噪声(u, v, 24, 813) * 1.2;
    const 拉丝 = (0.5 + 0.5 * Math.sin((v * 240 + 相) * Math.PI * 2)) * 0.6
      + (0.5 + 0.5 * Math.sin((v * 96 - 相 * 0.6) * Math.PI * 2)) * 0.4;
    const 划痕 = 1 - 柔(0.0, 0.02, Math.abs(小数(v * 24 + 周期噪声(u, v, 9, 815) * 1.4) - 0.5) - 0.02);
    const 锈 = 分形(u, v, 6, 823, 4);
    const 锈迹 = 柔(0.62, 0.83, 锈);
    const 亮 = 0.34 + (拉丝 - 0.5) * 0.12 + (划痕 - 0.5) * 0.08 + 锈迹 * 0.22;
    return {
      反照率: [亮 * (1 + 锈迹 * 0.5), 亮 * (0.98 + 锈迹 * 0.3), 亮 * (0.98 - 锈迹 * 0.1)],
      高度: 0.55 + (拉丝 - 0.5) * 0.08 + (划痕 - 0.5) * 0.14 + 锈迹 * 0.1,
      粗糙度: 0.34 + (拉丝 - 0.5) * 0.1 + 锈迹 * 0.24 + (划痕 - 0.5) * 0.06,
      金属度: 0.86 - 锈迹 * 0.5,
      AO: 1 - 锈迹 * 0.12
    };
  },
  镀铬(u, v) {
    const 抹 = 分形(u, v, 3, 901, 3);
    const 细 = 分形(u, v, 64, 907, 2);
    const 水渍格 = 18;
    const qx = Math.floor(u * 水渍格), qy = Math.floor(v * 水渍格);
    const 水渍 = 哈希(qx, qy, 911) > 0.86 ? 1 - 柔(0.05, 0.3, Math.hypot(小数(u * 水渍格) - 哈希(qx, qy, 919), 小数(v * 水渍格) - 哈希(qx, qy, 929))) : 0;
    const 亮 = 0.84 + (抹 - 0.5) * 0.06 + (细 - 0.5) * 0.03 - 水渍 * 0.06;
    return {
      反照率: [亮, 亮, 亮 * 1.005],
      高度: 0.6 + (细 - 0.5) * 0.02 + (抹 - 0.5) * 0.02,
      粗糙度: 0.06 + (抹 - 0.5) * 0.03 + 水渍 * 0.16,
      金属度: 1,
      AO: 1 - 水渍 * 0.05
    };
  },
  玻璃(u, v) {
    const 波纹 = 分形(u, v, 3, 1009, 3);
    const 波纹2 = 分形(u, v, 7, 1013, 2);
    const 抹 = 分形(u, v, 24, 1019, 2);
    const 水渍 = 分形(u, v, 9, 1021, 3);
    return {
      反照率: null,
      高度: 0.55 + (波纹 - 0.5) * 0.5 + (波纹2 - 0.5) * 0.2,
      粗糙度: 0.035 + (抹 - 0.5) * 0.03 + 柔(0.66, 0.9, 水渍) * 0.07,
      金属度: 0,
      AO: 1
    };
  },
  屋顶沥青卷材(u, v) {
    const 粒格 = 128;
    const qx = Math.floor(u * 粒格), qy = Math.floor(v * 粒格);
    const 粒 = 哈希(qx, qy, 1103) * (1 - 柔(0.02, 0.3, Math.hypot(小数(u * 粒格) - 0.5, 小数(v * 粒格) - 0.5)));
    const 砂 = 分形(u, v, 48, 1109, 3);
    const 缝距 = Math.abs(小数(v * 2 + 0.5) - 0.5) * 0.5;
    const 缝 = 1 - 柔(0.003, 0.012, 缝距);
    const 褶 = 分形(u * 0.25, v * 6, 12, 1117, 3);
    const 亮 = 0.44 + (粒 - 0.5) * 0.18 + (砂 - 0.5) * 0.2 + 褶 * 0.08 - 缝 * 0.24;
    return {
      反照率: [亮 * 0.98, 亮 * 0.99, 亮 * 1.02],
      高度: 0.5 + (砂 - 0.5) * 0.2 + (粒 - 0.5) * 0.28 - 缝 * 0.35 + (褶 - 0.5) * 0.1,
      粗糙度: 0.76 + (砂 - 0.5) * 0.1 + 粒 * 0.06,
      金属度: 0,
      AO: 1 - 缝 * 0.28
    };
  }
};

function 计算法线(高度场, 宽, 高, 强度) {
  const 输出 = new Uint8Array(宽 * 高 * 3);
  const dx场 = new Float32Array(宽 * 高);
  const dy场 = new Float32Array(宽 * 高);
  let 方和 = 0, 数 = 0;
  for (let y = 0; y < 高; y++) {
    const yu = ((y - 1 + 高) % 高) * 宽, yd = ((y + 1) % 高) * 宽, y0 = y * 宽;
    for (let x = 0; x < 宽; x++) {
      const xl = (x - 1 + 宽) % 宽, xr = (x + 1) % 宽;
      const dx = (高度场[y0 + xr] - 高度场[y0 + xl]) * 0.5;
      const dy = (高度场[yd + x] - 高度场[yu + x]) * 0.5;
      dx场[y0 + x] = dx;
      dy场[y0 + x] = dy;
      方和 += dx * dx + dy * dy;
      数++;
    }
  }
  const 均方根 = Math.sqrt(方和 / Math.max(1, 数));
  const 目标 = Math.max(0.02, 强度) * 0.55;
  const 尺 = 均方根 > 1e-9 ? 目标 / 均方根 : 0;
  for (let i = 0; i < 宽 * 高; i++) {
    const dx = 钳(dx场[i] * 尺, -3, 3);
    const dy = 钳(dy场[i] * 尺, -3, 3);
    const 长 = Math.hypot(dx, dy, 1);
    const o = i * 3;
    输出[o] = Math.round(钳(-dx / 长 * 0.5 + 0.5) * 255);
    输出[o + 1] = Math.round(钳(-dy / 长 * 0.5 + 0.5) * 255);
    输出[o + 2] = Math.round(钳(1 / 长 * 0.5 + 0.5) * 255);
  }
  return 输出;
}

function 烘焙族(族名) {
  const 据 = 规格.贴图案据[族名];
  const 配方 = 配方表[族名];
  if (!配方) throw new Error(`缺少配方 ${族名}`);
  const 尺寸 = 据.尺寸;
  const 主边长 = Math.max(尺寸.反照率 || 0, 尺寸.法线 || 0);
  const 高度场 = new Float32Array(主边长 * 主边长);
  const 原色 = new Float32Array(主边长 * 主边长 * 3);
  const 糙场 = new Float32Array(主边长 * 主边长);
  const 金场 = new Float32Array(主边长 * 主边长);
  const 在场 = new Float32Array(主边长 * 主边长);
  for (let y = 0; y < 主边长; y++) {
    const v = y / 主边长;
    for (let x = 0; x < 主边长; x++) {
      const r = 配方(x / 主边长, v);
      const i = y * 主边长 + x;
      高度场[i] = r.高度;
      糙场[i] = r.粗糙度;
      金场[i] = r.金属度;
      在场[i] = r.AO;
      if (r.反照率) { 原色[i * 3] = r.反照率[0]; 原色[i * 3 + 1] = r.反照率[1]; 原色[i * 3 + 2] = r.反照率[2]; }
    }
  }
  const 结果 = {};
  if (尺寸.反照率 > 0) 结果.反照率 = 缩放RGB(原色, 主边长, 尺寸.反照率);
  if (尺寸.法线 > 0) 结果.法线 = 计算法线(高度场, 主边长, 主边长, 据.法线强度);
  if (尺寸.粗糙度 > 0) 结果.粗糙度 = 缩放灰度(糙场, 主边长, 尺寸.粗糙度);
  if (尺寸.金属AO > 0) 结果.金属AO = 打包金属AO(金场, 在场, 主边长, 尺寸.金属AO);
  if (尺寸.高度 > 0) 结果.高度 = 缩放灰度(高度场, 主边长, 尺寸.高度);
  return { 尺寸, 贴图: 结果 };
}

function 缩放RGB(源, 原边长, 目标) {
  if (目标 === 原边长) return 转字节RGB(源);
  const 输出 = new Uint8Array(目标 * 目标 * 3);
  for (let y = 0; y < 目标; y++) {
    const sy = Math.min(原边长 - 1, Math.floor(y * 原边长 / 目标));
    for (let x = 0; x < 目标; x++) {
      const sx = Math.min(原边长 - 1, Math.floor(x * 原边长 / 目标));
      const s = (sy * 原边长 + sx) * 3, d = (y * 目标 + x) * 3;
      输出[d] = Math.round(钳(源[s]) * 255);
      输出[d + 1] = Math.round(钳(源[s + 1]) * 255);
      输出[d + 2] = Math.round(钳(源[s + 2]) * 255);
    }
  }
  return 输出;
}

function 转字节RGB(源) {
  const 输出 = new Uint8Array(源.length);
  for (let i = 0; i < 源.length; i++) 输出[i] = Math.round(钳(源[i]) * 255);
  return 输出;
}

function 缩放灰度(源, 原边长, 目标) {
  const 输出 = new Uint8Array(目标 * 目标);
  for (let y = 0; y < 目标; y++) {
    const sy = Math.min(原边长 - 1, Math.floor(y * 原边长 / 目标));
    for (let x = 0; x < 目标; x++) {
      const sx = Math.min(原边长 - 1, Math.floor(x * 原边长 / 目标));
      输出[y * 目标 + x] = Math.round(钳(源[sy * 原边长 + sx]) * 255);
    }
  }
  return 输出;
}

function 打包金属AO(金场, 在场, 原边长, 目标) {
  const 输出 = new Uint8Array(目标 * 目标 * 3);
  for (let y = 0; y < 目标; y++) {
    const sy = Math.min(原边长 - 1, Math.floor(y * 原边长 / 目标));
    for (let x = 0; x < 目标; x++) {
      const sx = Math.min(原边长 - 1, Math.floor(x * 原边长 / 目标));
      const s = sy * 原边长 + sx, d = (y * 目标 + x) * 3;
      输出[d] = Math.round(钳(金场[s]) * 255);
      输出[d + 1] = Math.round(钳(在场[s]) * 255);
      输出[d + 2] = 0;
    }
  }
  return 输出;
}

const CRC表 = (() => {
  const 表 = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    表[n] = c >>> 0;
  }
  return 表;
})();

function CRC32(缓冲) {
  let c = 0xffffffff;
  for (let i = 0; i < 缓冲.length; i++) c = CRC表[(c ^ 缓冲[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

function 块(类型, 数据) {
  const 长 = Buffer.alloc(4);
  长.writeUInt32BE(数据.length, 0);
  const 体 = Buffer.concat([Buffer.from(类型, 'ascii'), 数据]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(CRC32(体), 0);
  return Buffer.concat([长, 体, crc]);
}

function 打包扫描行(通道, 宽, 高, 数据) {
  const 行字节 = 宽 * 通道;
  const 输出 = Buffer.alloc((行字节 + 1) * 高);
  let 前行 = Buffer.alloc(行字节);
  const 候选 = [Buffer.alloc(行字节), Buffer.alloc(行字节), Buffer.alloc(行字节), Buffer.alloc(行字节), Buffer.alloc(行字节)];
  for (let y = 0; y < 高; y++) {
    const 行 = Buffer.from(数据.buffer, 数据.byteOffset + y * 行字节, 行字节);
    let 最佳 = 0, 最小 = Infinity;
    for (let f = 0; f < 5; f++) {
      const 目标 = 候选[f];
      let 和 = 0;
      for (let i = 0; i < 行字节; i++) {
        const a = i >= 通道 ? 行[i - 通道] : 0;
        const b = 前行[i];
        const c = i >= 通道 ? 前行[i - 通道] : 0;
        let 值;
        if (f === 0) 值 = 行[i];
        else if (f === 1) 值 = 行[i] - a;
        else if (f === 2) 值 = 行[i] - b;
        else if (f === 3) 值 = 行[i] - ((a + b) >> 1);
        else {
          const p = a + b - c;
          const pa = Math.abs(p - a), pb = Math.abs(p - b), pc = Math.abs(p - c);
          const 预 = pa <= pb && pa <= pc ? a : pb <= pc ? b : c;
          值 = 行[i] - 预;
        }
        值 &= 0xff;
        目标[i] = 值;
        和 += 值 < 128 ? 值 : 256 - 值;
      }
      if (和 < 最小) { 最小 = 和; 最佳 = f; }
    }
    输出[y * (行字节 + 1)] = 最佳;
    候选[最佳].copy(输出, y * (行字节 + 1) + 1);
    前行 = 行;
  }
  return 输出;
}

export function 编码PNG(宽, 高, 通道, 数据) {
  const 头 = Buffer.alloc(13);
  头.writeUInt32BE(宽, 0);
  头.writeUInt32BE(高, 4);
  头[8] = 8;
  头[9] = 通道 === 1 ? 0 : 通道 === 3 ? 2 : 6;
  头[10] = 0;
  头[11] = 0;
  头[12] = 0;
  const 压缩 = deflateSync(打包扫描行(通道, 宽, 高, 数据), { level: 9, memLevel: 9 });
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    块('IHDR', 头),
    块('IDAT', 压缩),
    块('IEND', Buffer.alloc(0))
  ]);
}

function 新画布(边长) {
  return { 边长, 像素: new Uint8Array(边长 * 边长 * 4) };
}

function 图集格(画布, 列, 行) {
  const 格宽 = Math.floor(画布.边长 / 列);
  const 格高 = Math.floor(画布.边长 / 行);
  return (序号, 绘制) => {
    const 列号 = 序号 % 列, 行号 = Math.floor(序号 / 列);
    const 起x = 列号 * 格宽, 起y = 行号 * 格高;
    for (let y = 0; y < 格高; y++) {
      for (let x = 0; x < 格宽; x++) {
        const u = (x + 0.5) / 格宽, v = (y + 0.5) / 格高;
        const 结果 = 绘制(u, v, x, y);
        if (!结果) continue;
        const 起 = ((起y + y) * 画布.边长 + 起x + x) * 4;
        涂色(画布.像素, 起, 结果[0], 结果[1], 结果[2], 结果[3] ?? 1);
      }
    }
  };
}

const 标线绘制 = [
  (u, v) => {
    const 带 = Math.abs(v - 0.5) < 0.11 && 小数(u * 2) < 0.62 ? 1 : 0;
    const 磨 = 1 - 柔(0.55, 0.95, 分形(u, v, 24, 2001, 3));
    return 带 ? [0.93, 0.92, 0.88, 0.92 * 磨] : null;
  },
  (u, v) => {
    const 带 = Math.abs(v - 0.5) < 0.11 ? 1 : 0;
    const 磨 = 1 - 柔(0.5, 0.95, 分形(u, v, 24, 2003, 3));
    return 带 ? [0.93, 0.92, 0.88, 0.92 * 磨] : null;
  },
  (u, v) => {
    const 带 = u > 0.08 && u < 0.92 && Math.abs(v - 0.5) < 0.16 ? 1 : 0;
    const 磨 = 1 - 柔(0.55, 0.96, 分形(u, v, 24, 2005, 3));
    return 带 ? [0.93, 0.92, 0.88, 0.92 * 磨] : null;
  },
  (u, v) => {
    const 带 = Math.abs(Math.abs(v - 0.5) - 0.055) < 0.03 ? 1 : 0;
    const 磨 = 1 - 柔(0.5, 0.95, 分形(u, v, 24, 2007, 3));
    return 带 ? [0.86, 0.68, 0.18, 0.94 * 磨] : null;
  },
  (u, v) => {
    const 杆 = u > 0.46 && u < 0.54 && v > 0.28 && v < 0.78 ? 1 : 0;
    const 头 = v > 0.2 && v < 0.34 && Math.abs(u - 0.5) < (0.34 - v) * 1.6 ? 1 : 0;
    const 磨 = 1 - 柔(0.55, 0.96, 分形(u, v, 24, 2009, 3));
    return 杆 + 头 > 0 ? [0.93, 0.92, 0.88, 0.92 * 磨] : null;
  },
  (u, v) => {
    const 杆 = u > 0.5 && u < 0.58 && v > 0.24 && v < 0.76 ? 1 : 0;
    const 头 = v > 0.62 && v < 0.76 && u > 0.28 && u < 0.56 && Math.abs((v - 0.69) - (u - 0.28) * 0.42) < 0.07 ? 1 : 0;
    const 磨 = 1 - 柔(0.55, 0.96, 分形(u, v, 24, 2011, 3));
    return 杆 + 头 > 0 ? [0.93, 0.92, 0.88, 0.92 * 磨] : null;
  },
  (u, v) => {
    const 白 = 小数(v * 6) < 0.55 && u > 0.06 && u < 0.94 ? 1 : 0;
    const 磨 = 1 - 柔(0.5, 0.96, 分形(u, v, 24, 2013, 3));
    return 白 ? [0.93, 0.92, 0.88, 0.9 * 磨] : null;
  },
  (u, v) => {
    const d = Math.hypot(u - 0.5, v - 0.5);
    if (d > 0.42) return null;
    const 盖 = d < 0.34 ? 1 : 0;
    const 纹 = 分形(u * 8, v * 8, 32, 2017, 2);
    const 亮 = 0.28 + 纹 * 0.12 + (Math.abs(小数(d * 12) - 0.5) < 0.06 ? 0.06 : 0);
    return 盖 ? [亮, 亮 * 0.99, 亮 * 0.95, 1] : [0.24, 0.23, 0.22, 1];
  },
  (u, v) => {
    const d = 盒距(u, v, 0.5, 0.5, 0.36, 0.36, 0.03);
    if (d > 0.02) return null;
    const 纹 = 分形(u * 6, v * 6, 32, 2019, 2);
    const 亮 = 0.3 + 纹 * 0.1 + (Math.abs(小数(u * 14) - 0.5) < 0.05 || Math.abs(小数(v * 14) - 0.5) < 0.05 ? 0.07 : 0);
    return [亮, 亮 * 0.99, 亮 * 0.95, 1];
  },
  (u, v) => {
    const 圈 = Math.abs(Math.hypot(u - 0.5, v - 0.55) - 0.3);
    const 磨 = 1 - 柔(0.5, 0.95, 分形(u, v, 24, 2021, 3));
    return 圈 < 0.03 ? [0.88, 0.42, 0.2, 0.9 * 磨] : null;
  },
  (u, v) => {
    const d = 盒距(u, v, 0.5, 0.5, 0.3, 0.22, 0.05);
    const 磨 = 分形(u, v, 18, 2023, 3);
    return d < 0 ? [0.3 + 磨 * 0.1, 0.29 + 磨 * 0.09, 0.28 + 磨 * 0.08, 0.95] : null;
  },
  (u, v) => {
    const 斑 = 分形(u * 2, v * 2, 6, 2027, 4);
    const 强 = 柔(0.55, 0.78, 斑);
    return 强 > 0.02 ? [0.14, 0.13, 0.12, 强 * 0.8] : null;
  },
  (u, v) => {
    const 线 = (Math.abs(v - 0.24) < 0.022 || Math.abs(v - 0.7) < 0.022 || Math.abs(u - 0.2) < 0.022 || Math.abs(u - 0.8) < 0.022) && u > 0.16 && u < 0.84 && v > 0.2 && v < 0.74 ? 1 : 0;
    const 磨 = 1 - 柔(0.55, 0.96, 分形(u, v, 24, 2029, 3));
    return 线 ? [0.9, 0.89, 0.85, 0.88 * 磨] : null;
  },
  (u, v) => {
    const 带 = Math.abs(Math.abs(v - 0.5) - 0.04) < 0.026 ? 1 : 0;
    const 磨 = 1 - 柔(0.5, 0.95, 分形(u, v, 24, 2031, 3));
    return 带 ? [0.92, 0.91, 0.87, 0.9 * 磨] : null;
  },
  (u, v) => {
    const 段 = 小数(u * 9) < 0.7 && Math.abs(v - 0.5) < 0.12 ? 1 : 0;
    const 斜 = 分形(u * 6, v * 6, 32, 2033, 2);
    const 色 = 0.72 + 斜 * 0.1;
    return 段 ? [色, 色 * 0.78, 0.16, 0.95] : null;
  },
  (u, v) => {
    const 框 = 盒距(u, v, 0.5, 0.5, 0.2, 0.34, 0.02);
    const 条 = 小数(u * 12) < 0.42 && 框 < 0;
    const 纹 = 分形(u, v, 40, 2037, 2);
    return 条 ? [0.2 + 纹 * 0.08, 0.2 + 纹 * 0.08, 0.19 + 纹 * 0.08, 1] : 框 < 0 ? [0.34, 0.33, 0.31, 1] : null;
  }
];

const 涂鸦绘制 = [
  (u, v) => 笔触(u, v, [[0.16, 0.7, 0.42, 0.3], [0.42, 0.3, 0.66, 0.66], [0.66, 0.66, 0.86, 0.36]], 0.07, [0.9, 0.24, 0.32]),
  (u, v) => {
    const 泡 = 圆距(u, v, 0.3, 0.5, 0.15) < 0 || 圆距(u, v, 0.5, 0.42, 0.16) < 0 || 圆距(u, v, 0.7, 0.52, 0.14) < 0 ? 1 : 0;
    return 泡 ? [0.16, 0.42, 0.86, 1] : null;
  },
  (u, v) => {
    const 条 = 小数((u + v) * 4) < 0.45 ? 1 : 0;
    return 条 ? [0.94, 0.78, 0.12, 0.95] : null;
  },
  (u, v) => {
    const 星 = 脊分形(u, v, 8, 3001, 3);
    return 星 > 0.86 ? [0.86, 0.3, 0.72, 0.9] : null;
  },
  (u, v) => 笔触(u, v, [[0.2, 0.6, 0.4, 0.62], [0.4, 0.62, 0.72, 0.4]], 0.09, [0.2, 0.8, 0.42]),
  (u, v) => {
    const 冠 = 盒距(u, v, 0.5, 0.62, 0.22, 0.08, 0.02) < 0 || (v > 0.3 && v < 0.56 && Math.abs(u - 0.32) < 0.04) || (v > 0.3 && v < 0.56 && Math.abs(u - 0.5) < 0.04) || (v > 0.3 && v < 0.56 && Math.abs(u - 0.68) < 0.04);
    return 冠 ? [0.9, 0.86, 0.2, 0.95] : null;
  },
  (u, v) => {
    const 泼 = 分形(u, v, 7, 3007, 4);
    return 泼 > 0.6 ? [0.28, 0.32, 0.9, 柔(0.6, 0.75, 泼)] : null;
  },
  (u, v) => {
    const 线 = Math.abs(分形(u * 0.6, v * 3, 6, 3011, 3) - 0.5) < 0.02 ? 1 : 0;
    return 线 ? [0.96, 0.96, 0.94, 0.9] : null;
  }
];

function 笔触(u, v, 点列, 宽, 色) {
  let 最 = Infinity;
  for (let i = 0; i < 点列.length - 1; i++) {
    const [ax, ay, bx, by] = 点列[i].concat(点列[i + 1]);
    最 = Math.min(最, 段距(u, v, ax, ay, bx, by));
  }
  const 噪 = (分形(u, v, 40, 3013, 2) - 0.5) * 0.02;
  return 最 + 噪 < 宽 ? [色[0], 色[1], 色[2], 0.95] : null;
}

const 招牌配色 = [
  [0.13, 0.2, 0.19], [0.36, 0.24, 0.15], [0.2, 0.16, 0.14], [0.1, 0.19, 0.32],
  [0.23, 0.12, 0.14], [0.16, 0.3, 0.24], [0.22, 0.19, 0.13], [0.12, 0.12, 0.14],
  [0.3, 0.22, 0.1], [0.18, 0.22, 0.28], [0.26, 0.14, 0.2], [0.14, 0.24, 0.2]
];

function 招牌绘制(序号) {
  const 底色 = 招牌配色[序号 % 招牌配色.length];
  return (u, v) => {
    const 板 = 盒距(u, v, 0.5, 0.5, 0.44, 0.24, 0.02) < 0 ? 1 : 0;
    if (!板) return null;
    const 框 = 盒距(u, v, 0.5, 0.5, 0.41, 0.21, 0.02) > 0 ? 1 : 0;
    const 纹 = (分形(u * 4, v * 4, 48, 3101 + 序号, 2) - 0.5) * 0.06;
    const 亮 = 1 + 纹 - 框 * 0.35;
    const 灯 = Math.abs(v - 0.24) < 0.012 && 小数(u * 7) < 0.5 ? 1 : 0;
    if (灯) return [0.96, 0.9, 0.72, 1];
    return [钳(底色[0] * 亮), 钳(底色[1] * 亮), 钳(底色[2] * 亮), 1];
  };
}

function 烘焙图集(图集名) {
  const 据 = 规格.贴图集据[图集名];
  const 画布 = 新画布(据.边长);
  const 格 = 图集格(画布, 据.列, 据.行);
  const 绘制表 = 图集名 === '标线' ? 标线绘制 : 图集名 === '涂鸦' ? 涂鸦绘制 : 据.条目.map((_, i) => 招牌绘制(i));
  for (let i = 0; i < 据.条目.length; i++) 格(i, 绘制表[i] ?? (() => null));
  return 画布.像素;
}

export function 烘焙(输出目录 = 默认输出, 选项 = {}) {
  const 只写 = 选项.只写 ?? true;
  const 字节表 = {};
  const 摘要表 = {};
  const 写 = (名, 缓冲) => {
    字节表[名] = 缓冲.length;
    摘要表[名] = createHash('sha256').update(缓冲).digest('hex');
    if (只写) writeFileSync(join(输出目录, 名), 缓冲);
  };
  if (只写) mkdirSync(输出目录, { recursive: true });
  const 统计 = [];
  for (const [族名, 据] of Object.entries(规格.贴图案据)) {
    const { 尺寸, 贴图 } = 烘焙族(族名);
    const 亮度 = 平均亮度(贴图.反照率);
    for (const [种类, 数据] of Object.entries(贴图)) {
      const 通道 = 种类 === '反照率' || 种类 === '法线' || 种类 === '金属AO' ? 3 : 1;
      const 边长 = 尺寸[种类];
      const 缓冲 = 编码PNG(边长, 边长, 通道, 数据);
      const 后缀 = { 反照率: 'albedo', 法线: 'normal', 粗糙度: 'roughness', 金属AO: 'metal-ao', 高度: 'height' }[种类];
      写(`${据.基名}-${后缀}.png`, 缓冲);
    }
    统计.push({ 族: 族名, 基名: 据.基名, 平均亮度: 亮度, 对比: 对比度(贴图.反照率), 法线强度: 据.法线强度 });
  }
  for (const [图集名, 据] of Object.entries(规格.贴图集据)) {
    const 像素 = 烘焙图集(图集名);
    写(`${据.基名}.png`, 编码PNG(据.边长, 据.边长, 4, 像素));
    统计.push({ 族: 图集名, 基名: 据.基名, 条目: 据.条目.length });
  }
  const 总字节 = Object.values(字节表).reduce((a, b) => a + b, 0);
  return { 字节表, 摘要表, 统计, 总字节 };
}

function 平均亮度(数据) {
  if (!数据) return 0;
  let 和 = 0;
  for (let i = 0; i < 数据.length; i += 3) 和 += (数据[i] * 0.2126 + 数据[i + 1] * 0.7152 + 数据[i + 2] * 0.0722) / 255;
  return 和 / (数据.length / 3);
}

function 对比度(数据) {
  if (!数据) return 0;
  const 亮度 = [];
  for (let i = 0; i < 数据.length; i += 3) 亮度.push((数据[i] * 0.2126 + 数据[i + 1] * 0.7152 + 数据[i + 2] * 0.0722) / 255);
  亮度.sort((a, b) => a - b);
  const 低 = 亮度[Math.floor(亮度.length * 0.05)], 高 = 亮度[Math.floor(亮度.length * 0.95)];
  return 高 - 低;
}

if (process.argv[1] && process.argv[1].replace(/\\/g, '/').endsWith('scripts/烘焙材质.mjs')) {
  const 输出 = process.argv[2] || 默认输出;
  const 结果 = 烘焙(输出);
  for (const 项 of 结果.统计) {
    if (项.平均亮度 !== undefined) console.log(`${项.族}\t${项.基名}\t亮度 ${项.平均亮度.toFixed(3)}\t对比 ${项.对比.toFixed(3)}\t法线 ${项.法线强度}`);
    else console.log(`${项.族}\t${项.基名}\t条目 ${项.条目}`);
  }
  for (const [名, 字节] of Object.entries(结果.字节表)) console.log(`${名}\t${(字节 / 1024).toFixed(1)} KB\t${结果.摘要表[名].slice(0, 16)}`);
  console.log(`总字节 ${(结果.总字节 / 1024 / 1024).toFixed(2)} MB / 12 MB`);
  if (结果.总字节 > 12 * 1024 * 1024) process.exitCode = 1;
}

export const 烘焙配方名表 = Object.freeze(Object.keys(配方表));
