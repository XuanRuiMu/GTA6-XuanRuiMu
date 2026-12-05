import { readFileSync } from 'node:fs';
import { inflateSync } from 'node:zlib';

export function 读PNG(路径) {
  const 数据 = readFileSync(路径);
  let 偏移 = 8;
  let 宽 = 0, 高 = 0, 位深 = 0, 色彩类型 = 0;
  const 块 = [];
  while (偏移 < 数据.length) {
    const 长度 = 数据.readUInt32BE(偏移);
    const 类型 = 数据.toString('ascii', 偏移 + 4, 偏移 + 8);
    const 内容 = 数据.subarray(偏移 + 8, 偏移 + 8 + 长度);
    if (类型 === 'IHDR') {
      宽 = 内容.readUInt32BE(0);
      高 = 内容.readUInt32BE(4);
      位深 = 内容[8];
      色彩类型 = 内容[9];
    } else if (类型 === 'IDAT') 块.push(内容);
    else if (类型 === 'IEND') break;
    偏移 += 12 + 长度;
  }
  if (位深 !== 8 || (色彩类型 !== 6 && 色彩类型 !== 2)) throw new Error(`不支持的 PNG：位深 ${位深} 色彩 ${色彩类型}`);
  const 通道 = 色彩类型 === 6 ? 4 : 3;
  const 原始 = inflateSync(Buffer.concat(块));
  const 行宽 = 宽 * 通道;
  const 像素 = Buffer.alloc(宽 * 高 * 通道);
  let 上 = 0;
  for (let 行 = 0; 行 < 高; 行++) {
    const 过滤 = 原始[行 * (行宽 + 1)];
    const 本行 = 原始.subarray(行 * (行宽 + 1) + 1, 行 * (行宽 + 1) + 1 + 行宽);
    const 目标 = 行 * 行宽;
    for (let i = 0; i < 行宽; i++) {
      const 左 = i >= 通道 ? 像素[目标 + i - 通道] : 0;
      const 上值 = 行 > 0 ? 像素[上 + i] : 0;
      const 左上 = 行 > 0 && i >= 通道 ? 像素[上 + i - 通道] : 0;
      let 值 = 本行[i];
      if (过滤 === 1) 值 += 左;
      else if (过滤 === 2) 值 += 上值;
      else if (过滤 === 3) 值 += Math.floor((左 + 上值) / 2);
      else if (过滤 === 4) {
        const p = 左 + 上值 - 左上;
        const pa = Math.abs(p - 左), pb = Math.abs(p - 上值), pc = Math.abs(p - 左上);
        const 预测 = pa <= pb && pa <= pc ? 左 : pb <= pc ? 上值 : 左上;
        值 += 预测;
      }
      像素[目标 + i] = 值 & 0xff;
    }
    上 = 目标;
  }
  return { 宽, 高, 通道, 像素 };
}

export function 区域统计(图, x0, y0, x1, y1, 绿色判定 = (r, g, b) => g > r + 8 && g > b + 8) {
  const 左 = Math.max(0, Math.min(图.宽 - 1, Math.round(x0)));
  const 上 = Math.max(0, Math.min(图.高 - 1, Math.round(y0)));
  const 右 = Math.max(左 + 1, Math.min(图.宽, Math.round(x1)));
  const 下 = Math.max(上 + 1, Math.min(图.高, Math.round(y1)));
  let 红 = 0, 绿 = 0, 蓝 = 0, 绿数 = 0, 暗数 = 0;
  const 总数 = (右 - 左) * (下 - 上);
  for (let y = 上; y < 下; y++) {
    for (let x = 左; x < 右; x++) {
      const 基 = (y * 图.宽 + x) * 图.通道;
      const r = 图.像素[基], g = 图.像素[基 + 1], b = 图.像素[基 + 2];
      红 += r; 绿 += g; 蓝 += b;
      if (绿色判定(r, g, b)) 绿数++;
      if (r + g + b < 30) 暗数++;
    }
  }
  return {
    区: [左, 上, 右, 下],
    均值: { r: Math.round(红 / 总数), g: Math.round(绿 / 总数), b: Math.round(蓝 / 总数) },
    绿像素占比: Number((绿数 / 总数).toFixed(4)),
    近黑占比: Number((暗数 / 总数).toFixed(4))
  };
}

if (process.argv[1] && process.argv[1].endsWith('截图取样.mjs')) {
  const 参数 = process.argv.slice(2);
  const 路径 = 参数[0];
  const 矩形们 = 参数.slice(1);
  const 图 = 读PNG(路径);
  const 结果 = { 文件: 路径, 宽: 图.宽, 高: 图.高, 全图: 区域统计(图, 0, 0, 图.宽, 图.高), 区域: [] };
  for (const 矩形 of 矩形们) {
    const [x0, y0, x1, y1] = 矩形.split(',').map(Number);
    结果.区域.push(区域统计(图, x0, y0, x1, y1));
  }
  console.log(JSON.stringify(结果, null, 2));
}
