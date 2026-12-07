import { deflateSync } from 'node:zlib';
import { createHash } from 'node:crypto';
import { writeFileSync, mkdirSync } from 'node:fs';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { join } from 'node:path';

export const 纹理边长 = 512;
export const 纹理目录 = fileURLToPath(new URL('../public/textures/云/', import.meta.url));

export const 云层烘焙表 = Object.freeze({
  卷云: Object.freeze({ 种子: 1701, 基周期: 3, 八度: 6, 拉伸: 3.2, 密度阈值: 0.5, 密度软化: 0.22, 絮状: 0.35, 细节频率: 34 }),
  层积云: Object.freeze({ 种子: 2711, 基周期: 5, 八度: 7, 拉伸: 1.4, 密度阈值: 0.46, 密度软化: 0.16, 絮状: 0.55, 细节频率: 46 }),
  积雨云: Object.freeze({ 种子: 3727, 基周期: 4, 八度: 7, 拉伸: 0.9, 密度阈值: 0.4, 密度软化: 0.1, 絮状: 0.8, 细节频率: 58 })
});

function 哈希格(x, y, 种子) {
  let 值 = Math.imul(x | 0, 0x27d4eb2d) ^ Math.imul(y | 0, 0x165667b1) ^ Math.imul(种子 | 0, 0x9e3779b9);
  值 = Math.imul(值 ^ (值 >>> 15), 0x85ebca6b);
  值 = Math.imul(值 ^ (值 >>> 13), 0xc2b2ae35);
  值 ^= 值 >>> 16;
  return (值 >>> 0) / 4294967296;
}

function 平滑(t) {
  return t * t * (3 - 2 * t);
}

function 取模(值, 模) {
  const 余 = 值 % 模;
  return 余 < 0 ? 余 + 模 : 余;
}

export function 平铺值噪声(x, y, 周期, 种子) {
  const xi = Math.floor(x);
  const yi = Math.floor(y);
  const fx = 平滑(x - xi);
  const fy = 平滑(y - yi);
  const x0 = 取模(xi, 周期);
  const y0 = 取模(yi, 周期);
  const x1 = 取模(xi + 1, 周期);
  const y1 = 取模(yi + 1, 周期);
  const a = 哈希格(x0, y0, 种子);
  const b = 哈希格(x1, y0, 种子);
  const c = 哈希格(x0, y1, 种子);
  const d = 哈希格(x1, y1, 种子);
  return (a + (b - a) * fx) + ((c + (d - c) * fx) - (a + (b - a) * fx)) * fy;
}

export function 平铺分形噪声(u, v, 基周期, 八度, 种子, 拉伸 = 1) {
  let 周期 = 基周期;
  let 幅值 = 0.5;
  let 总和 = 0;
  let 归一 = 0;
  for (let 层 = 0; 层 < 八度; 层++) {
    const 值 = 平铺值噪声(u * 周期, v * 周期 * 拉伸, 周期, 种子 + 层 * 131);
    总和 += 值 * 幅值;
    归一 += 幅值;
    幅值 *= 0.5;
    周期 *= 2;
  }
  return 归一 > 0 ? 总和 / 归一 : 0;
}

export function 平铺涡噪声(u, v, 周期, 种子) {
  const x = u * 周期;
  const y = v * 周期;
  const xi = Math.floor(x);
  const yi = Math.floor(y);
  let 最近 = 8;
  for (let dy = -1; dy <= 1; dy++) {
    for (let dx = -1; dx <= 1; dx++) {
      const cx = 取模(xi + dx, 周期);
      const cy = 取模(yi + dy, 周期);
      const 点x = xi + dx + 哈希格(cx, cy, 种子);
      const 点y = yi + dy + 哈希格(cx, cy, 种子 + 911);
      const 距 = Math.hypot(x - 点x, y - 点y);
      if (距 < 最近) 最近 = 距;
    }
  }
  return Math.min(1, 最近);
}

function 混合(甲, 乙, t) {
  return 甲 + (乙 - 甲) * t;
}

function 截断(值) {
  return Math.max(0, Math.min(1, 值));
}

function 平滑阈值(值, 下界, 上界) {
  if (上界 <= 下界) return 值 >= 上界 ? 1 : 0;
  const t = 截断((值 - 下界) / (上界 - 下界));
  return t * t * (3 - 2 * t);
}

export function 烘焙云纹理(名称, 边长 = 纹理边长) {
  const 参数 = 云层烘焙表[名称];
  if (!参数) throw new Error(`未知云层: ${名称}`);
  const 像素 = new Uint8Array(边长 * 边长 * 4);
  for (let y = 0; y < 边长; y++) {
    for (let x = 0; x < 边长; x++) {
      const u = (x + 0.5) / 边长;
      const v = (y + 0.5) / 边长;
      const 主 = 平铺分形噪声(u, v, 参数.基周期, 参数.八度, 参数.种子, 参数.拉伸);
      const 涡 = 平铺涡噪声(u, v, 参数.基周期 + 2, 参数.种子 + 53);
      const 场 = 混合(主, 1 - 涡, 参数.絮状);
      const 密度 = 平滑阈值(场, 参数.密度阈值 - 参数.密度软化, 参数.密度阈值 + 参数.密度软化);
      const 高度 = 截断((场 - 参数.密度阈值) / Math.max(0.05, 1 - 参数.密度阈值));
      const 边缘 = 截断(1 - Math.abs(场 - 参数.密度阈值) * 7);
      const 细节 = 平铺分形噪声(u, v, 参数.细节频率, 3, 参数.种子 + 421, 1);
      const 序 = (y * 边长 + x) * 4;
      像素[序] = Math.round(密度 * 255);
      像素[序 + 1] = Math.round(高度 * 255);
      像素[序 + 2] = Math.round(边缘 * 255);
      像素[序 + 3] = Math.round(细节 * 255);
    }
  }
  return 像素;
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

function 计算CRC(缓冲) {
  let c = 0xffffffff;
  for (let i = 0; i < 缓冲.length; i++) c = CRC表[(c ^ 缓冲[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

function 组块(类型, 数据) {
  const 长 = Buffer.alloc(4);
  长.writeUInt32BE(数据.length, 0);
  const 体 = Buffer.concat([Buffer.from(类型, 'ascii'), 数据]);
  const 尾 = Buffer.alloc(4);
  尾.writeUInt32BE(计算CRC(体), 0);
  return Buffer.concat([长, 体, 尾]);
}

export function 编码PNG(像素, 宽, 高) {
  const 头 = Buffer.alloc(13);
  头.writeUInt32BE(宽, 0);
  头.writeUInt32BE(高, 4);
  头[8] = 8;
  头[9] = 6;
  头[10] = 0;
  头[11] = 0;
  头[12] = 0;
  const 行宽 = 宽 * 4;
  const 原始 = Buffer.alloc((行宽 + 1) * 高);
  for (let y = 0; y < 高; y++) {
    原始[y * (行宽 + 1)] = 0;
    for (let x = 0; x < 行宽; x++) 原始[y * (行宽 + 1) + 1 + x] = 像素[y * 行宽 + x];
  }
  const 签名 = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  return Buffer.concat([
    签名,
    组块('IHDR', 头),
    组块('IDAT', deflateSync(原始, { level: 9 })),
    组块('IEND', Buffer.alloc(0))
  ]);
}

export function 烘焙全部云贴图(边长 = 纹理边长) {
  const 结果 = [];
  for (const 名称 of Object.keys(云层烘焙表)) {
    const 像素 = 烘焙云纹理(名称, 边长);
    const png = 编码PNG(像素, 边长, 边长);
    结果.push({ 名称, 像素, png, 摘要: createHash('sha256').update(png).digest('hex') });
  }
  return 结果;
}

export function 写出云贴图(边长 = 纹理边长) {
  mkdirSync(纹理目录, { recursive: true });
  const 结果 = 烘焙全部云贴图(边长);
  const 清单 = { 边长, 贴图: {} };
  for (const 项 of 结果) {
    writeFileSync(join(纹理目录, `${项.名称}.png`), 项.png);
    清单.贴图[项.名称] = { 摘要: 项.摘要, 字节: 项.png.length };
  }
  writeFileSync(join(纹理目录, '清单.json'), `${JSON.stringify(清单, null, 2)}\n`);
  return 清单;
}

const 是主模块 = Boolean(process.argv[1]) && import.meta.url === pathToFileURL(process.argv[1]).href;

if (是主模块) {
  const 清单 = 写出云贴图();
  console.log(`云贴图已烘焙: ${Object.keys(清单.贴图).map((名) => `${名}(${清单.贴图[名].摘要.slice(0, 8)})`).join(' ')}`);
}
