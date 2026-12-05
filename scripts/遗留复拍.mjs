import { chromium } from 'playwright';
import { mkdir, writeFile } from 'node:fs/promises';
import { rmSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';
import { spawn, execSync } from 'node:child_process';
import { resolve } from 'node:path';
import { deflateSync } from 'node:zlib';
import { 读PNG, 区域统计 } from './截图取样.mjs';

process.env.GTA6_JWT_SECRET ||= 'local-development-secret-change-me-32-bytes-minimum';
const 引入 = createRequire(import.meta.url);
const { tsImport } = await import(pathToFileURL(引入.resolve('tsx/esm/api')).href);
const { 本地账号桥 } = await tsImport(pathToFileURL(resolve('server/persistence/账号桥接.ts')).href, import.meta.url);
const { 校验和 } = await tsImport(pathToFileURL(resolve('shared/domain/存档.ts')).href, import.meta.url);
const { 原生任务表 } = await tsImport(pathToFileURL(resolve('shared/domain/任务数据.ts')).href, import.meta.url);
const { 按任务取绑定 } = await tsImport(pathToFileURL(resolve('shared/domain/任务地点绑定.ts')).href, import.meta.url);
const { 按编号取锚点 } = await tsImport(pathToFileURL(resolve('shared/domain/地点注册表.ts')).href, import.meta.url);
const { 生成步骤实体 } = await tsImport(pathToFileURL(resolve('shared/domain/任务实体领域.ts')).href, import.meta.url);
const { 岛屿树冠色调 } = await tsImport(pathToFileURL(resolve('shared/domain/树冠图谱.ts')).href, import.meta.url);
const 桥 = 本地账号桥();

const 端口世界 = Number(process.env.GTA6_WORLD_PORT || 8803);
const 端口页面 = Number(process.env.GTA6_DEV_PORT || 5203);
const 地址 = `http://127.0.0.1:${端口页面}/`;
const 输出目录 = resolve(process.env.GTA6_遗留目录 || '临时文件/遗留复拍');
const 进程表 = {};
const 段集 = (process.env.GTA6_SECTIONS || '岛屿,招牌,事件,敌人').split(',').map(值 => 值.trim()).filter(Boolean);
const 结果 = { 段: {}, 错误: [] };
const 时间标记 = () => { const d = new Date(); const 段 = (值, 位 = 2) => String(值).padStart(位, '0'); return `${d.getFullYear()}${段(d.getMonth() + 1)}${段(d.getDate())}-${段(d.getHours())}${段(d.getMinutes())}${段(d.getSeconds())}`; };

function 记(...内容) { console.log('[遗留复拍]', ...内容); }

function 清理端口(端口) {
  try {
    const 输出 = execSync(`netstat -ano | findstr ":${端口} .*LISTENING"`, { encoding: 'utf8', shell: 'cmd.exe' });
    for (const 进程号 of [...new Set(输出.split('\n').map(行 => 行.trim().split(/\s+/).pop()).filter(值 => /^\d+$/.test(值)))]) {
      if (String(进程号) === String(process.pid)) continue;
      try {
        const 命令行 = execSync(`powershell -NoProfile -Command "(Get-CimInstance Win32_Process -Filter 'ProcessId=${进程号}').CommandLine"`, { encoding: 'utf8' });
        if (/GTA6内测版|世界服务|vite\.js/i.test(命令行) && !/lianaiba/i.test(命令行)) execSync(`taskkill /PID ${进程号} /T /F`, { stdio: 'ignore', shell: 'cmd.exe' });
      } catch {}
    }
  } catch {}
}

async function 启动服务() {
  清理端口(端口世界);
  清理端口(端口页面);
  await new Promise(完成 => setTimeout(完成, 900));
  const 环境 = { ...process.env, GTA6_ACCOUNT_MODE: 'local', GTA6_SQLITE_PATH: resolve('临时文件/遗留复拍/取证.sqlite'), GTA6_JWT_SECRET: process.env.GTA6_JWT_SECRET, PORT: String(端口世界), GTA6_WORLD_PORT: String(端口世界), GTA6_DEV_PORT: String(端口页面) };
  进程表.世界 = spawn(process.execPath, ['--import', 'tsx', 'server/网络/世界服务.ts'], { stdio: 'ignore', env: 环境 });
  进程表.页面 = spawn(process.execPath, ['node_modules/vite/bin/vite.js', '--port', String(端口页面), '--host', '127.0.0.1', '--strictPort', '--bypass-lock'], { stdio: 'ignore', env: 环境 });
  for (let 次数 = 0; 次数 < 150; 次数++) {
    await new Promise(完成 => setTimeout(完成, 500));
    try { const 页面 = await fetch(地址, { signal: AbortSignal.timeout(1200) }); if (页面.ok) return; } catch {}
  }
  throw new Error('取证服务启动失败');
}

await mkdir(输出目录, { recursive: true });
for (const 后缀 of ['', '-wal', '-shm']) { try { rmSync(resolve(`临时文件/遗留复拍/取证.sqlite${后缀}`), { force: true }); } catch {} }
await 启动服务();
const 浏览器 = await chromium.launch({ executablePath: process.env.GTA6_CHROME_PATH || 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: false, args: ['--enable-unsafe-webgpu', '--ignore-gpu-blocklist', '--no-first-run', '--mute-audio'] });
const 等 = 毫秒 => new Promise(完成 => setTimeout(完成, 毫秒));

async function 开页(票源, 角色) {
  const 票 = 桥.sign(票源, 角色);
  const 上下文 = await 浏览器.newContext({ viewport: { width: 1280, height: 720 } });
  await 上下文.addInitScript(({ 票值 }) => {
    localStorage.setItem('leonida.token', 票值);
    localStorage.setItem('leonida.character', 'lucia');
    localStorage.setItem('leonida.tutorial.enabled', '0');
    localStorage.setItem('leonida.autoLogin', '1');
  }, { 票值: 票 });
  const 页 = await 上下文.newPage();
  页.__帧 = [];
  页.on('pageerror', 错 => 结果.错误.push(`pageerror:${错.message}`));
  页.on('console', 消息 => { if (消息.type() === 'error') 结果.错误.push(`console:${消息.text()}`); });
  页.on('websocket', 套接 => { 套接.on('framereceived', 帧 => { if (typeof 帧.payload === 'string') { 页.__帧.push(帧.payload); if (页.__帧.length > 5000) 页.__帧.shift(); } }); });
  let 就绪 = false;
  for (let 尝试 = 0; 尝试 < 2 && !就绪; 尝试++) {
    await 页.goto(地址, { waitUntil: 'domcontentloaded' });
    try { await 页.waitForFunction(() => document.getElementById('entry-screen')?.classList.contains('hidden') === true && window.__leonidaWorld?.快照?.self, null, { timeout: 120000 }); 就绪 = true; } catch { await 等(1500); }
  }
  if (!就绪) throw new Error(`页面未就绪 ${票源}`);
  await 等(1500);
  return { 页, 上下文 };
}

const 会话 = await 开页('11111111-1111-4111-8111-111111111111', 'LUCIA_LEFT');
const 页 = 会话.页;

function 取帧() { return 页.__帧.map(文 => { try { return JSON.parse(文); } catch { return null; } }).filter(Boolean); }
function 取事件(起 = 0) { return 取帧().slice(起).flatMap(帧 => Array.isArray(帧.events) ? 帧.events : []); }
function 帧标记() { return 页.__帧.length; }

async function 发报文(报文) {
  return 页.evaluate(值 => { const 套接 = window.__leonidaWorld?.socket; if (!套接 || 套接.readyState !== WebSocket.OPEN) return false; 套接.send(JSON.stringify(值)); return true; }, 报文);
}

function 存档消息(内容) { return { type: 'save:load', 版本: 1, 校验: 校验和(JSON.stringify(内容)), 内容 }; }
function 基础内容(位置, 朝向) {
  return {
    角色: 'lucia', 位置, 朝向, 现金: 5000, 银行: 100000,
    武器: { fists: { magazine: 0, reserve: 0 }, pistol: { magazine: 8, reserve: 80 } },
    当前武器: 'pistol', 收藏: [], 载具: '', 任务进度: [],
    原生任务存档: { 版本: 1, 活动任务: null, 任务: {}, 已错过: ['ambulanceChaser'] }
  };
}

async function 读相机() {
  return 页.evaluate(() => {
    const 相机 = window.__game?.camera?.position;
    const 玩家 = window.__leonidaWorld?.快照?.self?.position;
    const 实体 = window.__game?.controllerManager?.getActiveEntity?.();
    return {
      相机: 相机 ? [相机.x, 相机.y, 相机.z] : null,
      玩家: 玩家 ? [玩家.x, 玩家.z] : null,
      实体: 实体?.position ? [实体.position.x, 实体.position.z] : null,
      模式: window.__game?.controllerManager?.activeMode ?? null
    };
  });
}

async function 等相机收敛(上限毫秒 = 15000) {
  const 起 = Date.now();
  const 样本 = [];
  while (Date.now() - 起 < 上限毫秒) {
    const 态 = await 读相机();
    const 距 = 态.相机 && 态.玩家 ? Math.hypot(态.相机[0] - 态.玩家[0], 态.相机[2] - 态.玩家[1]) : null;
    样本.push({ 毫秒: Date.now() - 起, 距: 距 === null ? null : Number(距.toFixed(2)) });
    if (样本.length >= 3 && 距 !== null && 距 < 8) {
      const 现在毫秒 = 样本[样本.length - 1].毫秒;
      const 旧 = 样本.find(项 => 项.毫秒 >= 现在毫秒 - 320) ?? 样本[0];
      if (现在毫秒 - 旧.毫秒 >= 280 && 距 >= 旧.距 * 0.995) {
        return { 收敛: true, 用时毫秒: 现在毫秒, 末距: Number(距.toFixed(2)), 样本 };
      }
    }
    await 等(90);
  }
  const 末 = 样本[样本.length - 1];
  return { 收敛: false, 用时毫秒: 起 ? Date.now() - 起 : null, 末距: 末?.距 ?? null, 样本 };
}

async function 载入(位置, 朝向) {
  const 回 = await 发报文(存档消息(基础内容(位置, 朝向)));
  if (!回) throw new Error('存档未发送');
  let 到位 = false;
  for (let 次数 = 0; 次数 < 40 && !到位; 次数++) {
    await 等(300);
    const 位 = await 页.evaluate(() => { const p = window.__leonidaWorld?.快照?.self?.position; return p ? { x: p.x, z: p.z } : null; });
    if (位 && Math.hypot(位.x - 位置.x, 位.z - 位置.z) < 1.5) 到位 = true;
  }
  if (!到位) throw new Error(`存档未落位：目标 ${位置.x},${位置.z}`);
  await 页.evaluate(({ x, z }) => {
    const 管理 = window.__game?.controllerManager;
    管理?.setMode?.('person');
    管理?.teleportActiveTo?.(x, z, 0);
  }, 位置);
  for (let 次数 = 0; 次数 < 16; 次数++) {
    await 等(250);
    const 距 = await 页.evaluate(({ x, z }) => {
      const 实体 = window.__game?.controllerManager?.getActiveEntity?.();
      if (!实体?.position) return null;
      return Math.hypot(实体.position.x - x, 实体.position.z - z);
    }, 位置);
    if (距 !== null && 距 < 2.5) break;
  }
  await 页.evaluate(() => window.__game?.cameraSystem?.resetForTeleport?.());
  return 等相机收敛();
}

async function 钉相机(目标, 朝向) {
  await 页.evaluate(({ 点, 朝 }) => {
    const 系统 = window.__game?.cameraSystem;
    if (!系统) return;
    if (!系统.__钉住包裹) {
      const 原 = 系统.设置外部追随.bind(系统);
      系统.__钉住包裹 = true;
      系统.设置外部追随 = 目标值 => 原(目标值 ?? 系统.外部追随);
    }
    系统.设置外部追随({ x: 点.x, y: 点.y, z: 点.z, 朝向: 朝 });
  }, { 点: 目标, 朝: 朝向 });
  await 等(600);
}

async function 解钉相机() {
  await 页.evaluate(() => {
    const 系统 = window.__game?.cameraSystem;
    if (!系统) return;
    系统.设置外部追随?.(null);
  });
  await 等(300);
}

async function 瞄(偏航, 俯仰) {
  await 页.evaluate(({ 值, 俯 }) => {
    const 相机 = window.__game?.cameraSystem;
    if (!相机) return;
    相机.相机偏航 = 值;
    相机._偏航参照 = 值;
    相机.orbitPitchOffset = 俯;
  }, { 值: 偏航, 俯: 俯仰 });
  await 等(700);
}

async function 取判据() {
  return 页.evaluate(() => {
    const 点们 = [[0.5, 0.5], [0.5, 0.32], [0.5, 0.68], [0.24, 0.5], [0.76, 0.5]];
    const 命中 = 点们.map(([横, 纵]) => {
      const x = Math.round(window.innerWidth * 横);
      const y = Math.round(window.innerHeight * 纵);
      const 节点 = document.elementFromPoint(x, y);
      return { x, y, 标签: 节点?.tagName ?? null, id: 节点?.id ?? '', 类: 节点?.className && typeof 节点.className === 'string' ? 节点.className : '' };
    });
    return { 命中, 游戏态: document.body.dataset.gameState ?? null, 分辨率: [window.innerWidth, window.innerHeight] };
  });
}

const 叶绿判定 = (r, g, b) => g >= r + 12 && g >= b + 18 && g >= 30;

async function 截图(名) {
  const 文件 = resolve(输出目录, `${名}.png`);
  await 页.screenshot({ path: 文件 });
  return 文件.replaceAll('\\', '/');
}

async function 出图(项, 机位, 附加 = {}) {
  const 名 = `${项}-${机位}-${时间标记()}`;
  const 文件 = await 截图(名);
  const 判据 = await 取判据();
  const 图 = 读PNG(文件);
  const 全图 = 区域统计(图, 0, 0, 图.宽, 图.高, 叶绿判定);
  记(名, JSON.stringify(判据.命中.map(项2 => 项2.id || 项2.标签)), JSON.stringify(全图));
  return { 名, 文件, 判据, 全图, ...附加 };
}

function CRC表() {
  const 表 = new Uint32Array(256);
  for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; 表[n] = c >>> 0; }
  return 表;
}
const _CRC表 = CRC表();
function crc32(缓冲) { let c = 0xffffffff; for (const 字节 of 缓冲) c = _CRC表[(c ^ 字节) & 0xff] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; }
function 块(类型, 内容) {
  const 长 = Buffer.alloc(4); 长.writeUInt32BE(内容.length);
  const 体 = Buffer.concat([Buffer.from(类型, 'ascii'), 内容]);
  const 校 = Buffer.alloc(4); 校.writeUInt32BE(crc32(体));
  return Buffer.concat([长, 体, 校]);
}
function 写PNG(路径, 宽, 高, 像素) {
  const 头 = Buffer.alloc(13);
  头.writeUInt32BE(宽, 0); 头.writeUInt32BE(高, 4); 头[8] = 8; 头[9] = 2;
  const 行们 = [];
  for (let y = 0; y < 高; y++) { 行们.push(Buffer.from([0])); 行们.push(Buffer.from(像素.buffer, 像素.byteOffset + y * 宽 * 3, 宽 * 3)); }
  writeFileSync(路径, Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), 块('IHDR', 头), 块('IDAT', deflateSync(Buffer.concat(行们), { level: 6 })), 块('IEND', Buffer.alloc(0))]));
}

function 对比两图(路径甲, 路径乙, 差值图路径) {
  const 甲 = 读PNG(路径甲);
  const 乙 = 读PNG(路径乙);
  if (甲.宽 !== 乙.宽 || 甲.高 !== 乙.高) return { 失败: `尺寸不同 ${甲.宽}x${甲.高} vs ${乙.宽}x${乙.高}` };
  const 总 = 甲.宽 * 甲.高;
  const 差 = new Uint8Array(总);
  const 差值像素 = Buffer.alloc(总 * 3);
  let 和 = 0, 超20 = 0, 超50 = 0, 最大 = 0;
  for (let i = 0; i < 总; i++) {
    let 本 = 0;
    for (let c = 0; c < 3; c++) {
      const 甲值 = 甲.像素[i * 甲.通道 + c], 乙值 = 乙.像素[i * 乙.通道 + c];
      const 单 = Math.abs(甲值 - 乙值);
      if (单 > 本) 本 = 单;
    }
    差[i] = 本;
    和 += 本;
    if (本 > 20) 超20++;
    if (本 > 50) 超50++;
    if (本 > 最大) 最大 = 本;
    const 亮 = Math.min(255, 本 * 6);
    差值像素[i * 3] = 亮; 差值像素[i * 3 + 1] = 亮; 差值像素[i * 3 + 2] = 亮;
  }
  const 排序 = Uint8Array.from(差).sort();
  const 分位 = 比例 => 排序[Math.min(总 - 1, Math.floor(总 * 比例))];
  if (差值图路径) 写PNG(差值图路径, 甲.宽, 甲.高, 差值像素);
  let 行热区 = [];
  for (let y = 0; y < 甲.高; y += 40) {
    let 计 = 0;
    for (let yy = y; yy < Math.min(甲.高, y + 40); yy++) for (let x = 0; x < 甲.宽; x++) if (差[yy * 甲.宽 + x] > 20) 计++;
    const 率 = 计 / (40 * 甲.宽);
    if (率 > 0.05) 行热区.push({ 行: [y, Math.min(甲.高, y + 40)], 占比: Number(率.toFixed(3)) });
  }
  return { 平均差: Number((和 / 总).toFixed(2)), 中位差: 分位(0.5), 九成分位: 分位(0.9), 最大差: 最大, 差超20占比: Number((超20 / 总).toFixed(4)), 差超50占比: Number((超50 / 总).toFixed(4)), 行热区 };
}

function 遮罩对比(路径甲, 路径乙) {
  const 甲 = 读PNG(路径甲);
  const 乙 = 读PNG(路径乙);
  const 总 = 甲.宽 * 甲.高;
  let 遮 = 0, 红 = 0, 绿 = 0, 蓝 = 0, 绿数 = 0, 极差和 = 0;
  let minx = 1e9, maxx = -1, miny = 1e9, maxy = -1;
  for (let y = 0; y < 甲.高; y++) {
    for (let x = 0; x < 甲.宽; x++) {
      const i = y * 甲.宽 + x;
      let 差 = 0;
      for (let c = 0; c < 3; c++) 差 = Math.max(差, Math.abs(甲.像素[i * 甲.通道 + c] - 乙.像素[i * 乙.通道 + c]));
      if (差 <= 12) continue;
      遮++;
      const r = 甲.像素[i * 甲.通道], g = 甲.像素[i * 甲.通道 + 1], b = 甲.像素[i * 甲.通道 + 2];
      红 += r; 绿 += g; 蓝 += b;
      极差和 += Math.max(r, g, b) - Math.min(r, g, b);
      if (叶绿判定(r, g, b)) 绿数++;
      if (x < minx) minx = x; if (x > maxx) maxx = x;
      if (y < miny) miny = y; if (y > maxy) maxy = y;
    }
  }
  if (!遮) return { 遮罩像素: 0, 占比: 0 };
  return {
    遮罩像素: 遮,
    占比: Number((遮 / 总).toFixed(4)),
    均值: { r: Math.round(红 / 遮), g: Math.round(绿 / 遮), b: Math.round(蓝 / 遮) },
    通道极差: Number((极差和 / 遮).toFixed(1)),
    绿占比: Number((绿数 / 遮).toFixed(4)),
    框: [minx, miny, maxx, maxy]
  };
}

function 树冠几何占比(相机矩阵, 树们, 宽 = 1280, 高 = 720) {
  if (!相机矩阵) return null;
  const { 视, 投, 视野 } = 相机矩阵;
  const 乘 = (矩阵, v) => [
    矩阵[0] * v[0] + 矩阵[4] * v[1] + 矩阵[8] * v[2] + 矩阵[12] * v[3],
    矩阵[1] * v[0] + 矩阵[5] * v[1] + 矩阵[9] * v[2] + 矩阵[13] * v[3],
    矩阵[2] * v[0] + 矩阵[6] * v[1] + 矩阵[10] * v[2] + 矩阵[14] * v[3],
    矩阵[3] * v[0] + 矩阵[7] * v[1] + 矩阵[11] * v[2] + 矩阵[15] * v[3]
  ];
  const 半高 = 高 / 2;
  const 焦距 = 半高 / Math.tan((视野 * Math.PI) / 360);
  const 近 = 树们.map(树 => {
    const 视坐标 = 乘(视, [树.x, 树.y, 树.z, 1]);
    const 深度 = -视坐标[2];
    if (深度 <= 0.5) return null;
    const 裁 = 乘(投, 视坐标);
    if (裁[3] <= 0) return null;
    return { 横: (裁[0] / 裁[3] * 0.5 + 0.5) * 宽, 纵: (-裁[1] / 裁[3] * 0.5 + 0.5) * 高, 半径: (树.半宽 / 深度) * 焦距 };
  }).filter(Boolean);
  if (!近.length) return { 占比: 0, 树数: 0 };
  let 命中 = 0, 总 = 0;
  for (let y = 0; y < 高; y += 6) {
    for (let x = 0; x < 宽; x += 6) {
      总++;
      if (近.some(树 => Math.hypot(x - 树.横, y - 树.纵) <= 树.半径)) 命中++;
    }
  }
  return { 占比: Number((命中 / 总).toFixed(4)), 树数: 近.length };
}

async function 取岛屿树() {
  return 页.evaluate(() => {
    let 树 = null;
    window.__game?.scene?.traverse?.(节点 => { if (节点?.name === 'BoroughIslandTrees') 树 = 节点; });
    if (!树) return null;
    const 矩阵 = 树.instanceMatrix?.array;
    const 颜色 = 树.instanceColor?.array;
    if (!矩阵) return null;
    树.updateWorldMatrix(true, false);
    const 世界 = 树.matrixWorld.elements;
    const 换 = (x, y, z) => [
      世界[0] * x + 世界[4] * y + 世界[8] * z + 世界[12],
      世界[1] * x + 世界[5] * y + 世界[9] * z + 世界[13],
      世界[2] * x + 世界[6] * y + 世界[10] * z + 世界[14]
    ];
    const 组 = 树.parent?.position;
    const 条 = [];
    for (let i = 0; i < 树.count; i++) {
      const 局 = [矩阵[i * 16 + 12], 矩阵[i * 16 + 13], 矩阵[i * 16 + 14]];
      const [x, y, z] = 换(局[0], 局[1], 局[2]);
      const 半宽 = Math.hypot(矩阵[i * 16], 矩阵[i * 16 + 1], 矩阵[i * 16 + 2]);
      if (!Number.isFinite(x) || !Number.isFinite(z) || !Number.isFinite(y)) continue;
      条.push({ 序: i, x, y, z, 半宽, 色: 颜色 ? [Number(颜色[i * 3].toFixed(3)), Number(颜色[i * 3 + 1].toFixed(3)), Number(颜色[i * 3 + 2].toFixed(3))] : null });
    }
    return { 总数: 树.count, 材质类型: 树.material?.type ?? null, 有色彩节点: Boolean(树.material?.colorNode), 父位置: 组 ? [Number(组.x.toFixed(2)), Number(组.y.toFixed(2)), Number(组.z.toFixed(2))] : null, 实例: 条 };
  });
}

async function 设反射(开关) {
  await 页.evaluate(() => window.dispatchEvent(new CustomEvent('leonida:settings', { detail: 'settings' })));
  await 等(400);
  const 打开 = await 页.evaluate(() => !!document.querySelector('#settings-panel:not(.hidden)'));
  const 前 = await 页.evaluate(() => document.querySelector('#settings-reflections')?.checked ?? null);
  if (前 === null) return { 失败: '找不到反射开关', 打开 };
  if (前 !== 开关) {
    await 页.evaluate(() => document.querySelector('#settings-reflections')?.click());
    await 等(300);
  }
  const 后 = await 页.evaluate(() => document.querySelector('#settings-reflections')?.checked ?? null);
  await 页.evaluate(() => { const 事件 = new globalThis.KeyboardEvent('keydown', { code: 'Escape', key: 'Escape', bubbles: true }); globalThis.document.dispatchEvent(事件); });
  await 等(500);
  const 面板已关 = await 页.evaluate(() => !!document.querySelector('#settings-panel')?.classList.contains('hidden'));
  const 存储 = await 页.evaluate(() => localStorage.getItem('leonida.ssr'));
  return { 面板打开: 打开, 改前: 前, 改后: 后, 面板已关, 存储 };
}

const 段表 = {
  岛屿: async () => {
    const 树们 = await 取岛屿树();
    if (!树们) throw new Error('场景里没有 BoroughIslandTrees');
    const 可选 = 树们.实例.filter(实例 => Math.abs(实例.x) <= 2190 && Math.abs(实例.z) <= 6690);
    const 候选 = 可选
      .map(实例 => ({ 实例, 邻数: 可选.filter(其他 => Math.hypot(其他.x - 实例.x, 其他.z - 实例.z) < 26).length }))
      .sort((甲, 乙) => 乙.邻数 - 甲.邻数)
      .map(项 => 项.实例);
    const 去重 = [];
    for (const 实例 of 候选) {
      if (去重.every(选 => Math.hypot(选.x - 实例.x, 选.z - 实例.z) > 150)) 去重.push(实例);
      if (去重.length >= 3) break;
    }
    结果.段.岛屿 = { 树总量: 树们.总数, 材质类型: 树们.材质类型, 有色彩节点: 树们.有色彩节点, 色调常量: [...岛屿树冠色调], 机位: [] };
    for (const 实例 of 去重) {
      const 邻树 = 可选.filter(其他 => Math.hypot(其他.x - 实例.x, 其他.z - 实例.z) < 26);
      const 中心 = {
        x: 邻树.reduce((和, 项) => 和 + 项.x, 0) / 邻树.length,
        y: 邻树.reduce((和, 项) => 和 + 项.y, 0) / 邻树.length,
        z: 邻树.reduce((和, 项) => 和 + 项.z, 0) / 邻树.length
      };
      const 偏 = Math.atan2(实例.x, 实例.z);
      const 站位 = { x: 中心.x + Math.sin(偏) * 16, y: 0, z: 中心.z + Math.cos(偏) * 16 };
      const 朝心 = Math.atan2(中心.x - 站位.x, 中心.z - 站位.z);
      const 收敛 = await 载入(站位, 朝心);
      await 钉相机({ x: 中心.x, y: Number(中心.y.toFixed(2)), z: 中心.z }, 朝心);
      const 相机态 = await 读相机();
      const 相机距离树 = await 页.evaluate(({ 点 }) => { const c = window.__game?.camera?.position; return c ? Number(Math.hypot(c.x - 点.x, c.y - 点.y, c.z - 点.z).toFixed(2)) : null; }, { 点: 中心 });
      const 相机矩阵 = await 页.evaluate(() => { const c = window.__game?.camera; return c ? { 视: [...c.matrixWorldInverse.elements], 投: [...c.projectionMatrix.elements], 视野: c.fov } : null; });
      const 近树 = 邻树.map(项 => ({ x: 项.x, y: 项.y, z: 项.z, 半宽: 项.半宽 }));
      const 机位 = `X${Math.round(实例.x)}Z${Math.round(实例.z)}`;
      const 图 = await 出图('岛屿树', 机位, { 树丛中心: 中心, 邻树数: 邻树.length, 最近树: { x: Number(实例.x.toFixed(2)), y: Number(实例.y.toFixed(2)), z: Number(实例.z.toFixed(2)), 半径: Number(实例.半宽.toFixed(2)) }, 实例色: 实例.色, 偏航: 朝心, 相机态, 相机距离树, 跟随收敛诊断: 收敛 });
      const 隐藏前 = await 页.evaluate(() => {
        const 结果2 = { 皇冠: null, 树干: null };
        window.__game?.scene?.traverse?.(节点 => {
          if (节点?.name === 'BoroughIslandTrees') { 结果2.皇冠 = 节点.visible; 节点.visible = false; }
          if (节点?.name === 'BoroughIslandTrunks') 节点.visible = false;
        });
        return 结果2;
      });
      await 等(700);
      const 空文件 = await 截图(`岛屿树-去冠-${机位}-${时间标记()}`);
      await 页.evaluate(() => {
        window.__game?.scene?.traverse?.(节点 => {
          if (节点?.name === 'BoroughIslandTrees') 节点.visible = true;
          if (节点?.name === 'BoroughIslandTrunks') 节点.visible = true;
        });
      });
      图.去冠图 = 空文件;
      图.去冠前可见 = 隐藏前.皇冠;
      图.树冠遮罩 = 遮罩对比(图.文件, 空文件);
      图.树冠几何 = 树冠几何占比(相机矩阵, 近树);
      结果.段.岛屿.机位.push(图);
      await 解钉相机();
    }
  },
  招牌: async () => {
    结果.段.招牌 = {};
    const 机位 = { x: 4, z: 480, 朝向: 0.4 };
    const 收敛 = await 载入({ x: 机位.x, y: 0, z: 机位.z }, 机位.朝向);
    结果.段.招牌.跟随收敛诊断 = 收敛;
    const 拍组 = async (标签, 目标点, 朝) => {
      await 钉相机(目标点, 朝);
      const 相机位置 = await 页.evaluate(() => { const c = window.__game.camera.position; return [Number(c.x.toFixed(2)), Number(c.y.toFixed(2)), Number(c.z.toFixed(2))]; });
      const 开态 = await 设反射(true);
      await 等(900);
      const 开 = await 出图('招牌-反射开', 标签, { 反射: 开态, 相机位置 });
      const 关态 = await 设反射(false);
      await 等(900);
      const 关 = await 出图('招牌-反射关', 标签, { 反射: 关态, 相机位置 });
      const 复开态 = await 设反射(true);
      await 等(900);
      const 复开 = await 出图('招牌-反射复开', 标签, { 反射: 复开态, 相机位置 });
      const 差值图 = resolve(输出目录, `招牌-差异-${标签}-${时间标记()}.png`);
      return { 相机位置, 开, 关, 复开, 开关差: 对比两图(开.文件, 关.文件, 差值图), 复开差: 对比两图(开.文件, 复开.文件, null), 差值图 };
    };
    结果.段.招牌.沿街 = await 拍组('沿街', { x: 机位.x, y: 3.2, z: 机位.z + 9 }, 0);
    结果.段.招牌.横街 = await 拍组('横街', { x: 机位.x + 9, y: 3.2, z: 机位.z }, Math.PI / 2);
    await 解钉相机();
  },
  事件: async () => {
    结果.段.事件 = { 抽样: [], 类别: {}, 命中: null, 抽取次数: 0 };
    const 位 = { x: 4, y: 0, z: 480 };
    const 内容 = 基础内容(位, 0);
    await 载入(位, 0);
    await 钉相机({ x: 位.x, y: 1.4, z: 位.z + 6 }, 0);
    const 空文件 = await 截图(`世界事件-对照-${时间标记()}`);
    const 目标 = process.env.GTA6_EVENT_ONLY || '救护车';
    const 上限 = Number(process.env.GTA6_EVENT_TRIES || 60);
    for (let 次 = 0; 次 < 上限; 次++) {
      const 起点 = 帧标记();
      await 发报文(存档消息(内容));
      await 等(600);
      await 发报文({ type: 'event:trigger' });
      await 等(900);
      const 事件帧 = 取事件(起点).filter(项 => 项.type === 'random:event');
      const 类型 = 事件帧[0]?.payload?.事件 ?? null;
      结果.段.事件.抽取次数++;
      const 键 = 类型 ?? '未生成';
      结果.段.事件.类别[键] = (结果.段.事件.类别[键] ?? 0) + 1;
      结果.段.事件.抽样.push({ 次: 次 + 1, 类型 });
      if (类型 === 目标) {
        await 等(700);
        const 图 = await 出图('世界事件', 目标.replace(/\s+/g, ''), { 类型, 第几次: 次 + 1, 对照图: 空文件 });
        图.落点差异 = 对比两图(空文件, 图.文件, null);
        结果.段.事件.命中 = 图;
        break;
      }
    }
    await 解钉相机();
  },
  敌人: async () => {
    const 任务 = 原生任务表.find(项 => 项.id === 'breakfastRun');
    const slamDunk = 原生任务表.find(项 => 项.id === 'slamDunk');
    const 绑定 = 按任务取绑定('breakfastRun');
    const 锚点id = 绑定.get(3);
    const 锚点 = 按编号取锚点(锚点id);
    const 规格 = 生成步骤实体({ 任务id: 'breakfastRun', 原型: 任务.步骤[2].原型, 参数: 任务.步骤[2].参数, 锚点id });
    const 敌规格 = 规格.实体.find(项 => 项.类型 === 'diRen');
    const 敌位 = { x: 锚点.x + Math.cos(敌规格.位置规则.角度度 * Math.PI / 180) * 敌规格.位置规则.半径米, y: 敌规格.位置规则.高度米, z: 锚点.z + Math.sin(敌规格.位置规则.角度度 * Math.PI / 180) * 敌规格.位置规则.半径米 };
    const 站位 = { x: 敌位.x, y: 0, z: 敌位.z - 2 };
    const 现在 = Date.now();
    const 存档项 = (状态, 步骤) => ({ 状态, 步骤, 步骤开始: 现在, 任务开始: 现在 - 60000, 失败次数: 0, 死亡次数: 0, 失败原因: null, 已领奖: 状态 === '已完成', 检查点: 步骤, 跳过次数: 0 });
    const 内容 = {
      ...基础内容(站位, 0),
      任务进度: [{ id: 'slamDunk', 状态: '已完成', 步骤: slamDunk.步骤.length }, { id: 'breakfastRun', 状态: '进行中', 步骤: 2 }],
      原生任务存档: {
        版本: 1, 活动任务: 'breakfastRun',
        任务: { slamDunk: 存档项('已完成', slamDunk.步骤.length), breakfastRun: { ...存档项('进行中', 2), 已领奖: false } },
        已错过: ['ambulanceChaser']
      }
    };
    结果.段.敌人 = { 准备: { 锚点id, 锚点, 敌位, 站位 } };
    const 起点 = 帧标记();
    await 发报文(存档消息(内容));
    await 等(3000);
    await 等相机收敛();
    const 快照 = () => 页.evaluate(() => {
      const 快 = window.__leonidaWorld?.快照;
      return {
        位置: 快?.self?.position ? { x: Number(快.self.position.x.toFixed(2)), z: Number(快.self.position.z.toFixed(2)) } : null,
        朝向: 快?.self?.heading ?? null,
        任务实体: (快?.missionEntities || []).map(项 => ({ id: 项.id, kind: 项.kind, 存活: 项.存活, x: 项.x, y: 项.y, z: 项.z })),
        任务列表: (window.__leonidaWorld?.任务列表?.() || []).filter(项 => 项.id === 'breakfastRun').map(项 => ({ id: 项.id, 状态: 项.状态, 步骤: 项.step ?? null, 原型: 项.原型 ?? null }))
      };
    });
    const 前 = await 快照();
    const 敌人 = 前.任务实体.find(项 => 项.kind === 'enemy' && 项.存活);
    if (!敌人) throw new Error(`快照里没有存活敌人：${JSON.stringify(前.任务实体)}`);
    结果.段.敌人.命中前 = { ...前, 存活敌人数: 前.任务实体.filter(项 => 项.kind === 'enemy' && 项.存活).length };
    const 偏航 = Math.atan2(敌人.x - 前.位置.x, 敌人.z - 前.位置.z);
    await 瞄(偏航, 0);
    const 射 = async () => 页.evaluate(() => { const 套接 = window.__leonidaWorld?.socket; if (!套接 || 套接.readyState !== WebSocket.OPEN) return false; 套接.send(JSON.stringify({ type: 'combat:shoot', held: false })); return true; });
    let 末血 = 100, 轮数 = 0;
    for (let 轮 = 0; 轮 < 40 && 末血 > 0; 轮++) {
      await 射();
      await 等(400);
      await 发报文({ type: 'weapon:reload' });
      await 等(280);
      const 命中 = 取事件(起点).filter(项 => 项.type === 'combat:hit' && 项.targetId === 敌人.id);
      if (命中.length) 末血 = 命中[命中.length - 1].payload.health;
      轮数++;
    }
    结果.段.敌人.开火 = { 轮数, 末血 };
    await 等(1500);
    const 后 = await 快照();
    结果.段.敌人.死亡后 = { ...后, 存活敌人数: 后.任务实体.filter(项 => 项.kind === 'enemy' && 项.存活).length };
    结果.段.敌人.死亡图 = await 出图('任务敌人', '死亡后');
    const 客户端可见 = await 页.evaluate(编号 => { const 模型 = window.__game?.scene?.getObjectByName?.(`任务实体:${编号}`); return 模型 ? { 存在: true, 可见: 模型.visible === true, 位置: [模型.position.x, 模型.position.y, 模型.position.z] } : { 存在: false }; }, 敌人.id);
    结果.段.敌人.客户端模型 = 客户端可见;
    const 标记 = 帧标记();
    for (let 轮 = 0; 轮 < 20; 轮++) { await 射(); await 等(350); }
    const 死后命中 = 取事件(标记).filter(项 => 项.type === 'combat:hit');
    结果.段.敌人.死后补射 = {
      次数: 20,
      该敌人命中数: 死后命中.filter(项 => 项.targetId === 敌人.id).length,
      其他命中数: 死后命中.filter(项 => 项.targetId !== 敌人.id).length,
      开火事件数: 取事件(标记).filter(项 => ['combat:shot', 'weapon:fired'].includes(项.type)).length
    };
    await 等(600);
    const 终 = await 快照();
    结果.段.敌人.补射后存活敌人数 = 终.任务实体.filter(项 => 项.kind === 'enemy' && 项.存活).length;
  }
};

try {
  for (const 段 of 段集) {
    const 执行 = 段表[段];
    if (!执行) continue;
    记('开始段', 段);
    try { await 执行(); } catch (错) { 结果.错误.push(`${段}:${错.message}`); 记('段失败', 段, 错.message); }
  }
} catch (错) {
  结果.错误.push(`脚本:${错.message}`);
  记('失败', 错.message);
} finally {
  await writeFile(resolve(输出目录, '遗留结果.json'), JSON.stringify(结果, null, 2), 'utf8');
  await 浏览器.close();
  for (const 进程 of Object.values(进程表)) { try { 进程.kill(); } catch {} }
  try {
    const 余 = execSync(`netstat -ano | findstr ":${端口世界} :${端口页面}" | findstr LISTENING`, { encoding: 'utf8', shell: 'cmd.exe' });
    记('收尸后仍在监听', 余.trim() || '无');
  } catch { 记('收尸后仍在监听', '无'); }
}
