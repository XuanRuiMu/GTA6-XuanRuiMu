import sharp from 'sharp';
import { mkdir, writeFile, readFile, access } from 'node:fs/promises';
import { resolve } from 'node:path';

const 目录 = resolve('临时文件/人物核验');
const 阈值 = 96;
const 归一高度 = 800;
const 判定IoU = 0.85;
const 判定带宽差 = 0.08;
const 判定高宽比范围 = [2.4, 4.2];
const 对端 = process.env.GTA6_PEER || '管线';
const 带宽表 = [
  { 名: '头', 起: 0.04, 止: 0.12 },
  { 名: '肩', 起: 0.16, 止: 0.26 },
  { 名: '腰', 起: 0.34, 止: 0.44 },
  { 名: '髋', 起: 0.52, 止: 0.62 },
  { 名: '腿', 起: 0.74, 止: 0.88 }
];

async function 读差分掩膜(路径, 空路径) {
  const a = await sharp(路径).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  const b = await sharp(空路径).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  const 宽 = a.info.width, 高 = a.info.height, 通道 = a.info.channels;
  const 掩 = new Uint8Array(宽 * 高);
  let 最小x = 宽, 最小y = 高, 最大x = -1, 最大y = -1;
  for (let y = 0; y < 高; y++) for (let x = 0; x < 宽; x++) {
    const i = (y * 宽 + x) * 通道;
    const d = Math.abs(a.data[i] - b.data[i]) + Math.abs(a.data[i+1] - b.data[i+1]) + Math.abs(a.data[i+2] - b.data[i+2]);
    if (d > 30) { 掩[y * 宽 + x] = 1; if (x < 最小x) 最小x = x; if (x > 最大x) 最大x = x; if (y < 最小y) 最小y = y; if (y > 最大y) 最大y = y; }
  }
  if (最大x < 0) throw new Error('差分空掩膜:' + 路径);
  const 裁宽 = 最大x - 最小x + 1, 裁高 = 最大y - 最小y + 1;
  const 归一宽 = Math.max(1, Math.round(裁宽 * 归一高度 / 裁高));
  const 归一 = new Uint8Array(归一宽 * 归一高度);
  for (let y = 0; y < 归一高度; y++) { const 源y = 最小y + Math.min(裁高 - 1, Math.floor(y * 裁高 / 归一高度)); for (let x = 0; x < 归一宽; x++) { const 源x = 最小x + Math.min(裁宽 - 1, Math.floor(x * 裁宽 / 归一宽)); 归一[y * 归一宽 + x] = 掩[源y * 宽 + 源x]; } }
  let 面积 = 0; for (const 值 of 归一) 面积 += 值;
  return { 掩: 归一, 宽: 归一宽, 高: 归一高度, 原宽: 裁宽, 原高: 裁高, 面积, 背景: [0,0,0] };
}

async function 读掩膜(路径) {
  const { data, info } = await sharp(路径).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  const 宽0 = info.width; const 高0 = info.height;
  const 通道 = info.channels;
  const 取 = (x, y) => [data[(y * 宽0 + x) * 通道], data[(y * 宽0 + x) * 通道 + 1], data[(y * 宽0 + x) * 通道 + 2]];
  const 角 = [取(2, 2), 取(宽0 - 3, 2), 取(2, 高0 - 3), 取(宽0 - 3, 高0 - 3)];
  const 背景 = [0, 1, 2].map(通道号 => 角.map(c => c[通道号]).sort((a, b) => a - b)[2]);
  const 宽 = info.width; const 高 = info.height;
  const 掩 = new Uint8Array(宽 * 高);
  const 距离 = (x, y) => { const c = 取(x, y); return Math.hypot(c[0] - 背景[0], c[1] - 背景[1], c[2] - 背景[2]); };
  let 最小x = 宽, 最小y = 高, 最大x = -1, 最大y = -1;
  for (let y = 0; y < 高; y++) {
    for (let x = 0; x < 宽; x++) {
      if (距离(x, y) > 60) {
        掩[y * 宽 + x] = 1;
        if (x < 最小x) 最小x = x;
        if (x > 最大x) 最大x = x;
        if (y < 最小y) 最小y = y;
        if (y > 最大y) 最大y = y;
      }
    }
  }
  if (最大x < 0) throw new Error(`空掩膜:${路径}`);
  const 裁宽 = 最大x - 最小x + 1; const 裁高 = 最大y - 最小y + 1;
  const 归一宽 = Math.max(1, Math.round(裁宽 * 归一高度 / 裁高));
  const 归一 = new Uint8Array(归一宽 * 归一高度);
  for (let y = 0; y < 归一高度; y++) {
    const 源y = 最小y + Math.min(裁高 - 1, Math.floor(y * 裁高 / 归一高度));
    for (let x = 0; x < 归一宽; x++) {
      const 源x = 最小x + Math.min(裁宽 - 1, Math.floor(x * 裁宽 / 归一宽));
      归一[y * 归一宽 + x] = 掩[源y * 宽 + 源x];
    }
  }
  let 面积 = 0;
  for (const 值 of 归一) 面积 += 值;
  return { 掩: 归一, 宽: 归一宽, 高: 归一高度, 原宽: 裁宽, 原高: 裁高, 面积, 背景 };
}

function 对齐后并集(a, b) {
  const 宽 = Math.max(a.宽, b.宽) + 8;
  const 高 = 归一高度;
  const 左a = Math.floor((宽 - a.宽) / 2);
  const 左b = Math.floor((宽 - b.宽) / 2);
  const A = new Uint8Array(宽 * 高);
  const B = new Uint8Array(宽 * 高);
  for (let y = 0; y < 高; y++) {
    for (let x = 0; x < a.宽; x++) A[y * 宽 + 左a + x] = a.掩[y * a.宽 + x];
    for (let x = 0; x < b.宽; x++) B[y * 宽 + 左b + x] = b.掩[y * b.宽 + x];
  }
  return { A, B, 宽, 高 };
}

function 算IoU(A, B) {
  let 交 = 0; let 并 = 0;
  for (let i = 0; i < A.length; i++) {
    const a = A[i]; const b = B[i];
    if (a && b) 交++;
    if (a || b) 并++;
  }
  return { 交并比: 交 / Math.max(1, 并), 交, 并, a面积: A.reduce((和, v) => 和 + v, 0), b面积: B.reduce((和, v) => 和 + v, 0) };
}

function 行宽剖面(掩, 宽, 高) {
  const 行宽 = new Float64Array(高);
  for (let y = 0; y < 高; y++) {
    let 左 = -1; let 右 = -1;
    for (let x = 0; x < 宽; x++) if (掩[y * 宽 + x]) { if (左 < 0) 左 = x; 右 = x; }
    行宽[y] = 左 < 0 ? 0 : 右 - 左 + 1;
  }
  return 行宽;
}

function 带宽比(行宽, 高) {
  const 表 = {};
  for (const 带 of 带宽表) {
    const 起 = Math.floor(带.起 * 高); const 止 = Math.max(起 + 1, Math.floor(带.止 * 高));
    let 最大 = 0;
    for (let y = 起; y < 止; y++) {
      let 和 = 0; let 数 = 0;
      for (let k = -2; k <= 2; k++) { const 行 = y + k; if (行 >= 0 && 行 < 高) { 和 += 行宽[行]; 数++; } }
      最大 = Math.max(最大, 和 / 数);
    }
    表[带.名] = 最大 / 高;
  }
  return 表;
}

function 高宽比(行宽, 高, 掩, 宽) {
  let 最大行宽 = 0;
  for (let y = 0; y < 高; y++) 最大行宽 = Math.max(最大行宽, 行宽[y]);
  return 高 / Math.max(1, 最大行宽);
}

async function 存差异图(文件名, a, b) {
  const { A, B, 宽, 高 } = 对齐后并集(a, b);
  const 像素 = Buffer.alloc(宽 * 高 * 3);
  for (let i = 0; i < 宽 * 高; i++) {
    const a在 = A[i] === 1; const b在 = B[i] === 1;
    let r = 0; let g = 0; let bl = 0;
    if (a在 && b在) { r = 255; g = 255; bl = 255; }
    else if (a在) { r = 255; g = 60; bl = 60; }
    else if (b在) { r = 60; g = 255; bl = 90; }
    像素[i * 3] = r; 像素[i * 3 + 1] = g; 像素[i * 3 + 2] = bl;
  }
  await sharp(像素, { raw: { width: 宽, height: 高, channels: 3 } }).png().toFile(resolve(目录, 文件名));
}

async function 比对(角色, 基准名, 游戏名, 方位标签) {
  for (const 名 of [基准名, 游戏名]) { try { await access(resolve(目录, 名)); } catch { return { 角色, 方位: 方位标签, 缺图: 名, 通过: false }; } }
  const 基准 = await 读掩膜(resolve(目录, 基准名));
  const 空路径 = resolve(目录, 游戏名.replace(/.png$/, '-空.png'));
  let 游戏;
  try { await access(空路径); 游戏 = await 读差分掩膜(resolve(目录, 游戏名), 空路径); }
  catch { 游戏 = await 读掩膜(resolve(目录, 游戏名)); }
  const { A, B, 宽, 高 } = 对齐后并集(基准, 游戏);
  const { 交并比, 交, 并, a面积, b面积 } = 算IoU(A, B);
  const 基准行宽 = 行宽剖面(A, 宽, 高);
  const 游戏行宽 = 行宽剖面(B, 宽, 高);
  const 基准带 = 带宽比(基准行宽, 高);
  const 游戏带 = 带宽比(游戏行宽, 高);
  const 带宽差 = {};
  for (const 键 of Object.keys(基准带)) 带宽差[键] = 基准带[键] > 0 ? Math.abs(游戏带[键] - 基准带[键]) / 基准带[键] : (游戏带[键] > 0 ? Infinity : 0);
  const 结果 = {
    角色, 方位: 方位标签,
    IoU: Number(交并比.toFixed(4)),
    交: 交, 并: 并, 基准面积: a面积, 游戏面积: b面积,
    面积比: Number((b面积 / Math.max(1, a面积)).toFixed(4)),
    基准带宽比: Object.fromEntries(Object.entries(基准带).map(([k, v]) => [k, Number(v.toFixed(4))])),
    游戏带宽比: Object.fromEntries(Object.entries(游戏带).map(([k, v]) => [k, Number(v.toFixed(4))])),
    带宽相对差: Object.fromEntries(Object.entries(带宽差).map(([k, v]) => [k, Number(v.toFixed(4))])),
    带宽差最大: Number(Math.max(...Object.values(带宽差)).toFixed(4)),
    基准高宽比: Number(高宽比(基准行宽, 高, A, 宽).toFixed(4)),
    游戏高宽比: Number(高宽比(游戏行宽, 高, B, 宽).toFixed(4)),
    基准原尺寸: { 宽: 基准.原宽, 高: 基准.原高 },
    游戏原尺寸: { 宽: 游戏.原宽, 高: 游戏.原高 }
  };
  结果.通过 = 结果.IoU >= 判定IoU && 结果.带宽差最大 <= 判定带宽差;
  await 存差异图(`差异-${角色}-${方位标签}.png`, 基准, 游戏);
  return 结果;
}

const 报告 = { 生成于: new Date().toISOString(), 阈值: { 前景灰度: 阈值, 归一高度, 判定IoU, 判定带宽差, 判定高宽比范围 }, 角色: {} };
let 全部通过 = true;

for (const 角色 of ['lucia', 'jason']) {
  const 角色结果 = { 绑定姿势: {}, 待机: null, 判定: null };
  for (const 方位 of [0, 90, 180, 270]) {
    const 结果 = await 比对(角色, `基准-${角色}-方位${方位}-平涂.png`, `${对端}-${角色}-方位${方位}-平涂.png`, `方位${方位}`);
    角色结果.绑定姿势[`方位${方位}`] = 结果;
  }
  try {
    角色结果.待机 = await 比对(角色, `基准-${角色}-待机-平涂.png`, `${对端}-${角色}-待机-平涂.png`, '待机');
  } catch (错误) {
    角色结果.待机 = { 错误: String(错误.message ?? 错误) };
  }
  const 有图 = Object.values(角色结果.绑定姿势).filter(项 => !项.缺图);
  const 绑定IoU = 有图.map(项 => 项.IoU);
  const 最小IoU = 绑定IoU.length ? Math.min(...绑定IoU) : 0;
  const 最大带宽差 = 有图.length ? Math.max(...有图.map(项 => 项.带宽差最大)) : 1;
  if (!有图.length) { 角色结果.判定 = { 缺图: true, 通过: false }; 全部通过 = false; 报告.角色[角色] = 角色结果; continue; }
  const 待机高宽比 = 角色结果.待机?.游戏高宽比 ?? null;
  const 高宽比合格 = 待机高宽比 !== null && 待机高宽比 >= 判定高宽比范围[0] && 待机高宽比 <= 判定高宽比范围[1];
  角色结果.判定 = {
    最小IoU: Number(最小IoU.toFixed(4)),
    最大带宽相对差: Number(最大带宽差.toFixed(4)),
    待机高宽比,
    高宽比合格,
    待机IoU: 角色结果.待机?.IoU ?? null,
    通过: 最小IoU >= 判定IoU && 最大带宽差 <= 判定带宽差 && 高宽比合格 && (角色结果.待机?.IoU ?? 0) >= 判定IoU
  };
  if (!角色结果.判定.通过) 全部通过 = false;
  报告.角色[角色] = 角色结果;
}

报告.结论 = 全部通过 ? 'PASS' : 'FAIL';

let 身份 = null;
try { 身份 = JSON.parse(await readFile(resolve(目录, '游戏内信息-lucia.json'), 'utf8')).身份; } catch {}
报告.运行时身份 = 身份;

await mkdir(目录, { recursive: true });
await writeFile(resolve(目录, '人物判据.json'), JSON.stringify(报告, null, 2));

for (const [角色, 项] of Object.entries(报告.角色)) {
  console.log(`== ${角色} ==`);
  for (const [方位, 结果] of Object.entries(项.绑定姿势)) console.log(`  ${方位} ${结果.缺图 ? '缺图:' + 结果.缺图 : `IoU=${结果.IoU} 带宽差最大=${结果.带宽差最大} 高宽比 ${结果.基准高宽比}/${结果.游戏高宽比} 面积比=${结果.面积比}`}`);
  console.log(`  待机 IoU=${项.待机?.IoU} 高宽比 基准=${项.待机?.基准高宽比} 游戏=${项.待机?.游戏高宽比} 带宽差最大=${项.待机?.带宽差最大}`);
  console.log(`  判定 ${JSON.stringify(项.判定)}`);
}
console.log('结论', 报告.结论);
