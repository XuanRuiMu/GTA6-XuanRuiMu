import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { createRequire } from 'node:module';
import os from 'node:os';

const 证据目录 = resolve(process.env.GTA6_取证目录 || resolve(process.env.USERPROFILE || os.homedir(), '.capy/drive/captain-gta6/renders/CAPY-53'));
const 需 = createRequire(import.meta.url);
const { tsImport } = await import(pathToFileURL(需.resolve('tsx/esm/api')).href);
const { 台地高度 } = await tsImport(pathToFileURL(resolve('shared/domain/地面过渡.ts')).href, import.meta.url);
const { 跟随速率, 高度跟随, 贴地相机高度 } = await import(pathToFileURL(resolve('client/world/js/镜头手感.js')).href);

const 追高 = 4.5, 追距 = 9, 前视米 = 5.2;
const 步长 = 1 / 60;
const 度 = 值 => Number(((值 * 180) / Math.PI).toFixed(3));

function 找路径(名) {
  const 候选 = [resolve(证据目录, 名), resolve('临时文件/载具取证', 名)];
  for (const 路径 of 候选) if (existsSync(路径)) return 路径;
  throw new Error(`缺证据 ${名}：试过 ${候选.join(' / ')}`);
}

function 读JSON(名) {
  return JSON.parse(readFileSync(找路径(名), 'utf8'));
}

const 斜坡 = 读JSON('car-ramp.json');
const 断面证据 = 斜坡.断面;
const 顶高 = Math.max(...断面证据.map(点 => 点.高));
const 底 = Math.min(...断面证据.map(点 => 点.高));
const 线 = 斜坡.预设坡线.线;
const 半高 = 断面证据.reduce((近, 点) => (Math.abs(点.高 - 顶高 / 2) < Math.abs(近.高 - 顶高 / 2) ? 点 : 近), 断面证据[0]);
const 边距 = 半高.距;
const 总长 = Math.hypot(线.止.x - 线.起.x, 线.止.z - 线.起.z);
const 矩形 = { minX: -1e6, maxX: 1e6, minZ: 线.起.z + 边距, maxZ: 1e6 };

function 沿线(距) {
  const t = 距 / 总长;
  return { x: 线.起.x + (线.止.x - 线.起.x) * t, z: 线.起.z + (线.止.z - 线.起.z) * t };
}
function 地面(距) {
  const 点 = 沿线(距);
  const 高 = 台地高度(点.x, 点.z, 矩形, 顶高);
  return 高 === null ? 底 : 高;
}

const 表 = [];
const 加 = (项, 浏览器, 复算, 容差, 说明) => 表.push({ 项, 浏览器实测: 浏览器, node复算: 复算, 差: typeof 浏览器 === 'number' && typeof 复算 === 'number' ? Number((复算 - 浏览器).toFixed(4)) : null, 容差, 一致: typeof 浏览器 === 'number' && typeof 复算 === 'number' ? Math.abs(复算 - 浏览器) <= 容差 : false, 说明 });

const 细 = [];
for (let 距 = 0; 距 <= 总长 + 1e-9; 距 += 0.25) 细.push({ 距: Number(距.toFixed(2)), 高: 地面(距) });
const 高列 = 细.map(点 => 点.高);
const 底复 = Math.min(...高列), 顶复 = Math.max(...高列);
const 低阈 = 底复 + (顶复 - 底复) * 0.05, 高阈 = 底复 + (顶复 - 底复) * 0.95;
const 宽复 = Number((细.filter(点 => 点.高 >= 高阈)[0].距 - 细.filter(点 => 点.高 <= 低阈).pop().距).toFixed(2));
加('断面采样数', 断面证据.length, 细.length, 0, '同一条线、同 0.25 m 步长');
加('断面底线高', Number(底.toFixed(4)), Number(底复.toFixed(4)), 0.001, '');
加('断面顶线高', Number(顶高.toFixed(4)), Number(顶复.toFixed(4)), 0.001, '');
加('过渡宽度米', Number((断面证据.filter(点 => 点.高 >= 顶高 * 0.95)[0].距 - 断面证据.filter(点 => 点.高 <= 顶高 * 0.05).pop().距).toFixed(2)), 宽复, 0.05, '边界由证据断面半高处反推，宽度用真实 台地高度() 复算');

function 走(起距, 速, 秒, 向 = 1) {
  const 列 = [];
  let 距 = 起距, 基 = 地面(起距), 相机y = 贴地相机高度(基 + 追高, 地面(起距));
  for (let 帧 = 1; 帧 <= Math.round(秒 * 60); 帧++) {
    距 = Math.min(总长, Math.max(0, 距 + 向 * 速 * 步长));
    const 地 = 地面(距);
    基 = 高度跟随(基, 地, 步长);
    相机y = 贴地相机高度(基 + 追高, 地);
    列.push({ 车: 地, 相: 相机y });
  }
  let 跳车 = 0, 跳相 = 0, 最大车 = 0, 最大相 = 0;
  for (let 序 = 1; 序 < 列.length; 序++) {
    const 差车 = Math.abs(列[序].车 - 列[序 - 1].车), 差相 = Math.abs(列[序].相 - 列[序 - 1].相);
    if (差车 > 0.25) 跳车++;
    if (差相 > 0.25) 跳相++;
    最大车 = Math.max(最大车, 差车); 最大相 = Math.max(最大相, 差相);
  }
  return { 跳车, 跳相, 最大车: Number(最大车.toFixed(4)), 最大相: Number(最大相.toFixed(4)) };
}

function 急转(速, 角速, 秒) {
  let 朝向 = 0, 偏x = 0, 偏z = 前视米, 最夹 = 0, 最偏 = 0, 超 = 0;
  for (let 帧 = 1; 帧 <= Math.round(秒 * 60); 帧++) {
    朝向 += 角速 * 步长;
    const 期x = Math.sin(朝向) * 前视米, 期z = Math.cos(朝向) * 前视米;
    const k = 1 - Math.exp(-步长 * 跟随速率(速, 角速));
    偏x += (期x - 偏x) * k; 偏z += (期z - 偏z) * k;
    const 相机偏航 = Math.atan2(偏x, 偏z);
    const 夹 = Math.abs(Math.atan2(Math.sin(相机偏航 - 朝向), Math.cos(相机偏航 - 朝向)));
    const 相机位x = 偏x - Math.sin(相机偏航) * 追距, 相机位z = 偏z - Math.cos(相机偏航) * 追距;
    const 车心x = 0, 车心z = 0;
    const 视x = 车心x - 相机位x, 视z = 车心z - 相机位z;
    const 偏 = Math.abs(Math.atan2(Math.sin(Math.atan2(视x, 视z) - 相机偏航), Math.cos(Math.atan2(视x, 视z) - 相机偏航)));
    最夹 = Math.max(最夹, 夹); 最偏 = Math.max(最偏, 偏); if (度(偏) > 10) 超++;
  }
  return { 夹: 度(最夹), 偏: 度(最偏), 超 };
}

function 读CSV(名) {
  const 原 = readFileSync(找路径(名), 'utf8').replace(String.fromCharCode(0xfeff), '');
  const 行 = 原.split(String.fromCharCode(10)).map(文 => 文.replace(String.fromCharCode(13), '')).filter(Boolean);
  const 头 = 行.shift().split(',');
  return 行.map(文 => { const 格 = 文.split(','); const 项 = {}; 头.forEach((列, 序) => { 项[列] = 格[序] ?? ''; }); return 项; });
}

function 列统计(行们, 列) {
  let 最大 = 0, 跳 = 0, 上 = null;
  for (const 项 of 行们) {
    const 值 = Math.abs(Number(项[列]));
    if (Number.isFinite(值)) 最大 = Math.max(最大, 值);
    if (上 !== null && Math.abs(Number(项[列]) - 上) > 0.25) 跳++;
    if (Number.isFinite(Number(项[列]))) 上 = Number(项[列]);
  }
  return { 最大: Number(最大.toFixed(4)), 跳 };
}

function 超阈(行们, 列, 阈) {
  let 数 = 0;
  for (const 项 of 行们) if (Math.abs(Number(项[列])) > 阈) 数++;
  return 数;
}

const 上 = 走(0, 36, 12), 下 = 走(总长, 36, 12, -1), 顶 = 走(Math.max(0, 边距 - 6), 36, 14);
const 上C = 读CSV('car-uphill.csv'), 下C = 读CSV('car-downhill.csv'), 顶C = 读CSV('car-crest.csv');
const 上车 = 列统计(上C, '车体y'), 下车 = 列统计(下C, '车体y'), 顶车 = 列统计(顶C, '车体y');
const 上相 = 列统计(上C, '相机y'), 下相 = 列统计(下C, '相机y'), 顶相 = 列统计(顶C, '相机y');
加('上坡最大单帧Δ车体y', 上车.跳 ? 上车.最大 : Number(Math.max(...上C.map((项, 序) => 序 ? Math.abs(Number(项.车体y) - Number(上C[序 - 1].车体y)) : 0)).toFixed(4)), 上.最大车, 0.002, '浏览器列由 08:19 的 CSV 逐帧算');
加('下坡最大单帧Δ车体y', Number(Math.max(...下C.map((项, 序) => 序 ? Math.abs(Number(项.车体y) - Number(下C[序 - 1].车体y)) : 0)).toFixed(4)), 下.最大车, 0.002, '');
加('坡顶最大单帧Δ车体y', Number(Math.max(...顶C.map((项, 序) => 序 ? Math.abs(Number(项.车体y) - Number(顶C[序 - 1].车体y)) : 0)).toFixed(4)), 顶.最大车, 0.002, '');
加('上坡最大单帧Δ相机y', Number(Math.max(...上C.map((项, 序) => 序 ? Math.abs(Number(项.相机y) - Number(上C[序 - 1].相机y)) : 0)).toFixed(4)), 上.最大相, 0.002, '');
加('车体跳变帧合计', 上车.跳 + 下车.跳 + 顶车.跳, 上.跳车 + 下.跳车 + 顶.跳车, 0, '');
加('相机跳变帧合计', 上相.跳 + 下相.跳 + 顶相.跳, 上.跳相 + 下.跳相 + 顶.跳相, 0, '');

for (const 档 of [{ 名: '最高速', 速: 36, 角: 15 }, { 名: '中高速', 速: 24, 角: 22 }, { 名: '中速', 速: 12, 角: 45 }, { 名: '低速', 速: 6, 角: 85 }]) {
  const 行们 = 读CSV(`car-turn-${档.速}.csv`);
  const 复 = 急转(档.速, (档.角 * Math.PI) / 180, 6);
  加(`${档.名} 相机偏航落后最大`, 列统计(行们, '相机与车头夹角度').最大, 复.夹, 1, '复算只复现「偏航落后」这一段：真 跟随速率() + cameras.js:528-535 的同一 lerp');
  表.push({ 项: `${档.名} 画面偏移`, 浏览器实测: 列统计(行们, '画面偏移度').最大, node复算: '未复算', 差: null, 容差: null, 一致: null, 说明: `需真 CameraSystem（cameras.js 顶层 import three，node 里跑不了）；我给过一次模型，结构上恒等于 0，是错的，已撤，不硬凑；浏览器列的超阈帧=${String(超阈(行们, '画面偏移度', 10))}` });
}

writeFileSync(resolve(证据目录, '载具取证复算.json'), JSON.stringify({ 口径: 'headless 复算，非浏览器跑', 表 }, null, 2), 'utf8');
const 宽 = [26, 12, 12, 9, 7, 5];
console.log(['项', '08:19 浏览器', '本趟 node 复算', '差', '容差', '一致'].map((值, 序) => String(值).padEnd(宽[序])).join(''));
for (const 行 of 表) console.log([行.项, 行.浏览器实测, 行.node复算, 行.差 ?? '', 行.容差, 行.一致 ? '一致' : '不一致'].map((值, 序) => String(值).padEnd(宽[序])).join(''));
console.log(`一致 ${表.filter(行 => 行.一致).length}/${表.length}（口径：headless 复算，非浏览器跑）`);
