import { readFileSync, writeFileSync, mkdirSync, statSync } from 'node:fs';
import { gzipSync, gunzipSync } from 'node:zlib';

const 根 = new URL('../', import.meta.url);
const 源 = readFileSync(new URL('client/world/js/building-geodata.bin.gz', 根));
const 格大小 = 8;
const 高度单位 = 0.5;

function 读楼表(体) {
  const 数据 = 体[0] === 0x1f && 体[1] === 0x8b ? new Uint8Array(gunzipSync(体)) : new Uint8Array(体);
  const 头 = new DataView(数据.buffer, 数据.byteOffset, 数据.byteLength);
  const x起点 = 12 + 头.getUint32(4, true);
  const z起点 = x起点 + 头.getUint32(8, true);
  const 流 = (起) => {
    let 游标 = 起;
    return {
      uint() {
        let 值 = 0;
        let 移 = 0;
        let 字节;
        do {
          字节 = 数据[游标++];
          值 |= (字节 & 127) << 移;
          移 += 7;
        } while (字节 & 128);
        return 值;
      }
    };
  };
  const 元 = 流(12, x起点);
  const xs = 流(x起点, z起点);
  const zs = 流(z起点, 数据.length);
  const 有符号 = (s) => {
    const v = s.uint();
    return (v >>> 1) ^ -(v & 1);
  };
  let x = 0;
  let z = 0;
  const 楼们 = [];
  for (let n = 元.uint(); n > 0; n--) {
    const 高 = 元.uint();
    元.uint();
    const 轮廓们 = [];
    for (let m = 元.uint(); m > 0; m--) {
      const 环们 = [];
      for (let k = 元.uint(); k > 0; k--) {
        const 环 = [];
        for (let c = 元.uint(); c > 0; c--) {
          x += 有符号(xs);
          z += 有符号(zs);
          环.push([x * 0.5, z * 0.5]);
        }
        环们.push(环);
      }
      轮廓们.push({ 外: 环们[0], 洞: 环们.slice(1) });
    }
    楼们.push({ 高, 外: 轮廓们[0].外 });
  }
  return 楼们;
}

function 在内(环, px, pz) {
  let 命中 = false;
  for (let i = 0, j = 环.length - 1; i < 环.length; j = i++) {
    const [xi, zi] = 环[i];
    const [xj, zj] = 环[j];
    if ((zi > pz) !== (zj > pz) && px < ((xj - xi) * (pz - zi)) / (zj - zi) + xi) 命中 = !命中;
  }
  return 命中;
}

function 光栅化(楼们) {
  let 最小x = Infinity, 最大x = -Infinity, 最小z = Infinity, 最大z = -Infinity;
  for (const 楼 of 楼们) {
    for (const [px, pz] of 楼.外) {
      if (px < 最小x) 最小x = px;
      if (px > 最大x) 最大x = px;
      if (pz < 最小z) 最小z = pz;
      if (pz > 最大z) 最大z = pz;
    }
  }
  const 列 = Math.ceil((最大x - 最小x) / 格大小);
  const 行 = Math.ceil((最大z - 最小z) / 格大小);
  const 高度 = new Uint16Array(列 * 行);
  for (const 楼 of 楼们) {
    if (!(楼.高 > 0)) continue;
    let bx0 = Infinity, bx1 = -Infinity, bz0 = Infinity, bz1 = -Infinity;
    for (const [px, pz] of 楼.外) {
      if (px < bx0) bx0 = px;
      if (px > bx1) bx1 = px;
      if (pz < bz0) bz0 = pz;
      if (pz > bz1) bz1 = pz;
    }
    const i0 = Math.max(0, Math.floor((bx0 - 最小x) / 格大小));
    const i1 = Math.min(列 - 1, Math.floor((bx1 - 最小x) / 格大小));
    const j0 = Math.max(0, Math.floor((bz0 - 最小z) / 格大小));
    const j1 = Math.min(行 - 1, Math.floor((bz1 - 最小z) / 格大小));
    const 编码高 = Math.min(65535, Math.round(楼.高 / 高度单位));
    for (let j = j0; j <= j1; j++) {
      const pz = 最小z + (j + 0.5) * 格大小;
      for (let i = i0; i <= i1; i++) {
        const px = 最小x + (i + 0.5) * 格大小;
        if (!在内(楼.外, px, pz)) continue;
        const 位 = j * 列 + i;
        if (编码高 > 高度[位]) 高度[位] = 编码高;
      }
    }
  }
  return { 最小x, 最小z, 列, 行, 高度 };
}

function 打包({ 最小x, 最小z, 列, 行, 高度 }) {
  const 字节们 = [];
  const 写 = (值) => {
    let v = 值;
    while (v >= 128) {
      字节们.push((v & 127) | 128);
      v = Math.floor(v / 128);
    }
    字节们.push(v);
  };
  const 头 = new DataView(new ArrayBuffer(24));
  头.setUint32(0, 0x31485947, true);
  头.setUint32(4, 列, true);
  头.setUint32(8, 行, true);
  头.setFloat32(12, 格大小, true);
  头.setFloat32(16, 最小x, true);
  头.setFloat32(20, 最小z, true);
  for (let j = 0; j < 行; j++) {
    let i = 0;
    while (i < 列) {
      let 空长 = 0;
      while (i + 空长 < 列 && 高度[j * 列 + i + 空长] === 0) 空长++;
      写(空长);
      i += 空长;
      let 实长 = 0;
      while (i + 实长 < 列 && 高度[j * 列 + i + 实长] !== 0) 实长++;
      写(实长);
      for (let k = 0; k < 实长; k++) 写(高度[j * 列 + i + k]);
      i += 实长;
    }
  }
  const 体 = Buffer.concat([Buffer.from(头.buffer), Buffer.from(字节们)]);
  return { 原始: 体, 压缩: gzipSync(体, { level: 9 }) };
}

const 楼们 = 读楼表(源);
const 表 = 光栅化(楼们);
const { 原始, 压缩 } = 打包(表);
const 目标 = new URL('shared/data/城市高度.bin.gz', 根);
mkdirSync(new URL('shared/data/', 根), { recursive: true });
writeFileSync(目标, 压缩);

let 非空 = 0;
let 最高 = 0;
for (const 值 of 表.高度) {
  if (值 > 0) 非空++;
  if (值 > 最高) 最高 = 值;
}
console.log(`楼 ${楼们.length} 栋 → 格 ${格大小} 米：${表.列} 列 × ${表.行} 行，非空 ${非空} 格，最高 ${最高 * 高度单位} 米`);
console.log(`未压缩 ${(原始.length / 1024).toFixed(1)} KB，gzip ${(压缩.length / 1024).toFixed(1)} KB，落盘 ${(statSync(目标).size / 1024).toFixed(1)} KB`);
console.log(`原点 ${表.最小x.toFixed(1)}, ${表.最小z.toFixed(1)}`);
