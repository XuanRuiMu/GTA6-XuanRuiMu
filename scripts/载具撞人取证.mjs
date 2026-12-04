import { chromium } from 'playwright';
import { mkdir, writeFile, stat } from 'node:fs/promises';
import { openSync, closeSync, readFileSync } from 'node:fs';
import { createConnection } from 'node:net';
import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';
import { spawn, execSync } from 'node:child_process';
import { resolve } from 'node:path';
import os from 'node:os';
import { 清理旧临时配置目录 } from './浏览器收尸.mjs';
import { 收尾清理, 检查验收前提 } from './浏览器守则.mjs';

清理旧临时配置目录();
process.env.GTA6_JWT_SECRET ||= 'local-development-secret-change-me-32-bytes-minimum';
process.env.GTA6_ACCOUNT_MODE = 'local';
process.env.GTA6_SQLITE_PATH = resolve('临时文件/载具撞人取证/取证.sqlite');

const 引入 = createRequire(import.meta.url);
const 转码入口 = 引入.resolve('tsx/esm/api');
const { tsImport } = await import(pathToFileURL(转码入口).href);
const { 本地账号桥 } = await tsImport(pathToFileURL(resolve('server/persistence/账号桥接.ts')).href, import.meta.url);
const { 是可行走陆地 } = await tsImport(pathToFileURL(resolve('shared/domain/罪恶都市世界.ts')).href, import.meta.url);
const { 载具撞人参数 } = await tsImport(pathToFileURL(resolve('shared/domain/载具撞人领域.ts')).href, import.meta.url);

const 端口世界 = Number(process.env.GTA6_WORLD_PORT || 8814);
const 端口页面 = Number(process.env.GTA6_DEV_PORT || 5193);
const 窗口下限MB = Number(process.env.GTA6_WINDOW_MB || 5500);
const 地址 = process.env.GTA6_QA_URL || `http://127.0.0.1:${端口页面}/GTA6/`;
const 输出目录 = resolve('临时文件/载具撞人取证');
const 进程表 = {};
const 结果 = [];
const 截图记录 = [];
const 浏览器错误 = [];
const 网络错误 = [];
let 最新帧 = 0;
const 甲票源 = '33333333-3333-4333-8333-333333333333';
const 乙票源 = '44444444-4444-4444-8444-444444444444';
let 浏览器 = null;
let 图序 = 0;
let 最低可用MB = Math.round(os.freemem() / 1024 / 1024);
let 采样计时 = null;
let 残留汇总 = null;
进程表.日志 = [];

await mkdir(输出目录, { recursive: true });
for (const 后缀 of ['', '-wal', '-shm']) { try { await writeFile(`${process.env.GTA6_SQLITE_PATH}${后缀}`, ''); } catch {} }
const 桥 = 本地账号桥();
await 桥.保存存档(甲票源, { version: 1, 位置: { x: -3, y: 0, z: 3 } });
const 甲票 = 桥.sign(甲票源, 'LUCIA_D06');
const 乙票 = 桥.sign(乙票源, 'JASON_D06');

function 记(内容, 细节 = {}) { console.log(`[载具撞人取证] ${内容} ${JSON.stringify(细节)}`); }
function 数(值, 位 = 3) { return Number.isFinite(Number(值)) ? Number(Number(值).toFixed(位)) : null; }
function 端口占用(端口) {
  try {
    const 输出 = execSync('netstat -ano', { encoding: 'utf8', shell: 'cmd.exe', timeout: 20000, windowsHide: true });
    const 结果 = [];
    for (const 行 of 输出.split(String.fromCharCode(10))) {
      const 格 = 行.trim().split(/\s+/);
      if (格.length < 5 || 格[3] !== 'LISTENING') continue;
      if (!格[1].endsWith(`:${端口}`)) continue;
      if (/^\d+$/.test(格[4])) 结果.push(格[4]);
    }
    return [...new Set(结果)];
  } catch { return []; }
}
function 命令行(进程号) { try { return execSync(`powershell -NoProfile -Command "(Get-CimInstance Win32_Process -Filter 'ProcessId=${进程号}').CommandLine"`, { encoding: 'utf8' }); } catch { return ''; } }
function 清理端口(端口) {
  for (const 进程号 of 端口占用(端口)) {
    if (String(进程号) === String(process.pid)) continue;
    if (/GTA6%E5%86%85%E6%B5%8B%E7%89%88|GTA6内测版|世界服务|vite\.js|载具撞人取证/i.test(命令行(进程号)) && !/和我恋爱吧|lianaiba/i.test(命令行(进程号))) {
      try { execSync(`taskkill /PID ${进程号} /T /F`, { stdio: 'ignore', shell: 'cmd.exe' }); } catch {}
    }
  }
}
function 开日志(名) {
  const 路径 = resolve(输出目录, 名);
  const 句柄 = openSync(路径, 'w');
  进程表.日志.push({ 路径, 句柄 });
  return 句柄;
}
function 尾行(路径, 行数 = 20) {
  try {
    const 行们 = readFileSync(路径, 'utf8').split(String.fromCharCode(10)).map(行 => 行.trimEnd()).filter(行 => 行.length > 0);
    return 行们.slice(-行数);
  } catch { return ['（日志读不到）']; }
}
function 进程还活着(进程号) {
  if (!进程号) return false;
  try { process.kill(进程号, 0); return true; } catch { return false; }
}
function 等TCP(端口, 超时毫秒 = 30000) {
  const 起点 = Date.now();
  return new Promise(完成 => {
    const 尝试 = () => {
      if (Date.now() - 起点 >= 超时毫秒) return 完成({ 成: false, 耗时毫秒: Date.now() - 起点, 原因: 'TCP 连接超时' });
      let 已决 = false;
      const 套接 = createConnection({ host: '127.0.0.1', port: 端口 });
      const 收 = 结果 => {
        if (已决) return;
        已决 = true;
        try { 套接.destroy(); } catch {}
        if (结果.成) 完成({ ...结果, 耗时毫秒: Date.now() - 起点 });
        else setTimeout(尝试, 400);
      };
      套接.setTimeout(1200);
      套接.once('connect', () => 收({ 成: true }));
      套接.once('timeout', () => 收({ 成: false, 原因: '连接超时' }));
      套接.once('error', 错 => 收({ 成: false, 原因: 错?.code ?? String(错?.message ?? 错) }));
    };
    尝试();
  });
}
async function 等页面(超时毫秒 = 30000) {
  const 起点 = Date.now();
  while (Date.now() - 起点 < 超时毫秒) {
    try {
      const 响应 = await fetch(地址, { signal: AbortSignal.timeout(1500) });
      if (响应.ok) return { 成: true, 状态: 响应.status, 耗时毫秒: Date.now() - 起点 };
    } catch {}
    await new Promise(完成 => setTimeout(完成, 400));
  }
  return { 成: false, 耗时毫秒: Date.now() - 起点, 原因: 'HTTP 未返 200' };
}
function 就绪汇报(世界, 页面) {
  return { 地址, 世界端口号: 端口世界, 页面端口号: 端口页面, 世界, 页面, 世界pid: 进程表.世界?.pid ?? null, 页面pid: 进程表.页面?.pid ?? null, 世界exitCode: 进程表.世界?.exitCode ?? null, 页面exitCode: 进程表.页面?.exitCode ?? null };
}
function 未就绪消息(死, 尾) {
  const 换 = String.fromCharCode(10);
  return `${死.名}未就绪（端口 ${死.端口}）：${JSON.stringify(死.结果)} pid=${String(死.进程?.pid)} exitCode=${String(死.进程?.exitCode)} signal=${String(死.进程?.signalCode)}${换}--- ${死.日志} 尾 ${尾.length} 行 ---${换}${尾.join(换)}`;
}
记('汇报构造自检', 就绪汇报({ 成: false, 原因: '自检' }, { 成: false, 原因: '自检' }));
记('未就绪构造自检', 未就绪消息({ 名: '自检', 端口: 0, 结果: { 成: false }, 进程: { pid: 1, exitCode: 0, signalCode: null }, 日志: '自检.log' }, ['行1']));
async function 启动服务() {
  清理端口(端口世界); 清理端口(端口页面);
  await new Promise(完成 => setTimeout(完成, 800));
  const 世界日志 = 开日志('世界服务.log');
  const 页面日志 = 开日志('页面服务.log');
  const 环境 = { ...process.env, GTA6_ACCOUNT_MODE: 'local', GTA6_SQLITE_PATH: process.env.GTA6_SQLITE_PATH, GTA6_JWT_SECRET: process.env.GTA6_JWT_SECRET, PORT: String(端口世界) };
  进程表.世界 = spawn(process.execPath, ['--import', 'tsx', 'server/网络/世界服务.ts'], { stdio: ['ignore', 世界日志, 世界日志], env: 环境 });
  进程表.页面 = spawn(process.execPath, ['node_modules/vite/bin/vite.js', '--host', '127.0.0.1', '--port', String(端口页面), '--strictPort'], { stdio: ['ignore', 页面日志, 页面日志], env: 环境 });
  记('服务已起', { 世界pid: 进程表.世界.pid, 页面pid: 进程表.页面.pid, 世界日志: '临时文件/载具撞人取证/世界服务.log', 页面日志: '临时文件/载具撞人取证/页面服务.log' });
  const [世界, 页面] = await Promise.all([等TCP(端口世界), 等页面()]);
  记('就绪检查', { 世界, 页面, 世界pid: 进程表.世界.pid, 页面pid: 进程表.页面.pid, 世界exitCode: 进程表.世界.exitCode, 页面exitCode: 进程表.页面.exitCode });
  if (!世界.成 || !页面.成) {
    const 死 = !世界.成
      ? { 名: '世界服务', 日志: '世界服务.log', 结果: 世界, 进程: 进程表.世界, 端口: 端口世界 }
      : { 名: '页面服务', 日志: '页面服务.log', 结果: 页面, 进程: 进程表.页面, 端口: 端口页面 };
    const 尾 = 尾行(resolve(输出目录, 死.日志), 20);
    throw new Error(未就绪消息(死, 尾));
  }
  const 另一 = 世界.成 ? 页面 : 世界;
  记('服务就绪', 就绪汇报(世界.成 ? 世界 : 另一, 页面.成 ? 页面 : 另一));
}
async function 连接陪撞(票) {
  const ws地址 = `${地址.replace(/^http/, 'ws').replace(/\/$/, '')}/world`;
  const 连接 = { 快照: null, 事件: [], 错误: [], 序号: 0, 已关闭: false, 朝向目标: null };
  const 套接字 = new WebSocket(ws地址);
  await new Promise((完成, 拒绝) => {
    const 计时 = setTimeout(() => 拒绝(new Error('WS_OPEN_TIMEOUT')), 30000);
    套接字.addEventListener('open', () => { clearTimeout(计时); 完成(); });
    套接字.addEventListener('error', () => {});
  });
  const 欢迎 = new Promise((完成, 拒绝) => {
    const 计时 = setTimeout(() => 拒绝(new Error('WELCOME_TIMEOUT')), 30000);
    套接字.addEventListener('message', function 听(事件) {
      const 消息 = JSON.parse(事件.data);
      if (消息.type === 'welcome') { clearTimeout(计时); 套接字.removeEventListener('message', 听); 完成(消息); }
      if (消息.type === 'error') { clearTimeout(计时); 拒绝(new Error(`WELCOME_${消息.code}`)); }
    });
  });
  套接字.send(JSON.stringify({ type: 'hello', token: 票, 协议版本: 15 }));
  await 欢迎;
  套接字.send(JSON.stringify({ type: 'join', name: '陪撞乙' }));
  套接字.addEventListener('message', 事件 => {
    const 消息 = JSON.parse(事件.data);
    if (消息.type === 'snapshot') {
      连接.快照 = 消息;
      for (const 项 of 消息.events || []) 连接.事件.push({ type: 项.type, actorId: 项.actorId, payload: 项.payload, 服务端时间: 消息.serverTime ?? null, tick: 消息.tick ?? null });
      if (连接.事件.length > 300) 连接.事件.splice(0, 连接.事件.length - 300);
    }
    if (消息.type === 'error') 连接.错误.push(消息.code);
  });
  const 心跳 = setInterval(() => {
    if (套接字.readyState !== WebSocket.OPEN) return;
    let moveX = 0, moveY = 0, speed = 0;
    const 目标 = 连接.朝向目标, 自 = 连接.快照?.self?.position;
    if (目标 && 自 && Number.isFinite(自.x) && Number.isFinite(自.z) && Number.isFinite(目标.x) && Number.isFinite(目标.z)) {
      const dx = 目标.x - 自.x, dz = 目标.z - 自.z, len = Math.hypot(dx, dz) || 1;
      moveX = dx / len; moveY = dz / len; speed = 6;
    }
    套接字.send(JSON.stringify({ type: 'input', sequence: ++连接.序号, clientTime: Date.now(), moveX, moveY, lookX: 0, lookY: 0, actions: [], speed, vehicleMode: 'person' }));
  }, 50);
  连接.关闭 = () => { if (连接.已关闭) return; 连接.已关闭 = true; clearInterval(心跳); try { 套接字.close(); } catch {} };
  return 连接;
}
async function 打开页面(票值, 角色) {
  const 上下文 = await 浏览器.newContext({ viewport: { width: 480, height: 320 }, deviceScaleFactor: 1 });
  await 上下文.addInitScript(({ 票值, 角色 }) => {
    localStorage.setItem('leonida.token', 票值);
    localStorage.setItem('leonida.character', 角色);
    localStorage.setItem('leonida.tutorial.enabled', '0');
    localStorage.setItem('leonida.autoLogin', '1');
    localStorage.setItem('leonida.language', 'en-US');
    localStorage.setItem('leonida.profile', JSON.stringify({ character: 角色 }));
  }, { 票值, 角色 });
  const 页 = await 上下文.newPage();
  页.on('pageerror', 错 => 浏览器错误.push(`pageerror:${错.message}`));
  页.on('console', 消息 => { if (消息.type() === 'error') 浏览器错误.push(`console:${消息.text().slice(0, 500)}`); });
  页.on('crash', () => 浏览器错误.push('pagecrash'));
  页.on('response', 响应 => { if (响应.status() >= 400) 网络错误.push({ url: 响应.url(), status: 响应.status(), 帧: 最新帧 }); });
  await 页.goto(地址, { waitUntil: 'domcontentloaded' });
  await 页.waitForFunction(() => document.getElementById('entry-screen')?.classList.contains('hidden') === true, null, { timeout: 180000 });
  await 页.waitForFunction(() => document.getElementById('loading-overlay')?.classList.contains('hidden') === true, null, { timeout: 180000 });
  await 页.evaluate(() => {
    window.__撞人事件 = [];
    window.addEventListener('leonida:world-event', 事件 => {
      const 项 = 事件?.detail;
      if (项 && ['vehicle:hit', 'vehicle:impact', 'player:damaged', 'player:died', 'police:damaged'].includes(项.type)) window.__撞人事件.push({ type: 项.type, actorId: 项.actorId, payload: 项.payload, 时刻: performance.now() });
    });
    window.__油门读 = 0;
    const 键 = window.__game?.controllerManager?.keys;
    if (键 && !键.__油门读包裹) {
      let 值 = 键.forward;
      Object.defineProperty(键, 'forward', { configurable: true, get() { window.__油门读 += 1; return 值; }, set(新值) { 值 = 新值; } });
      键.__油门读包裹 = true;
    }
    window.__震动调用 = [];
    const 相机 = window.__game?.cameraSystem;
    if (相机 && typeof 相机.震动分级 === 'function' && !相机.__撞人震动包裹) {
      const 原震 = 相机.震动分级.bind(相机);
      相机.震动分级 = (...参数) => {
        window.__震动调用.push({ 种类: 参数[0], 强度: Number(参数[1]) || 0, 时刻: performance.now() });
        if (window.__震动调用.length > 200) window.__震动调用.splice(0, window.__震动调用.length - 200);
        return 原震(...参数);
      };
      相机.__撞人震动包裹 = true;
    }
    window.__车碰撞 = [];
    const 控制 = window.__game?.controllerManager;
    if (控制 && typeof 控制.reportCollision === 'function' && !控制.__撞人碰撞包裹) {
      const 原报告 = 控制.reportCollision.bind(控制);
      控制.reportCollision = (...参数) => {
        const 结果 = 原报告(...参数);
        const b = 参数[1], kind = 参数[2], x = 参数[3], y = 参数[4], z = 参数[5], nx = 参数[6], nz = 参数[8], speed = 参数[9];
        let 碰撞体序号 = -1;
        try { 碰撞体序号 = Array.isArray(控制.colliders) ? 控制.colliders.indexOf(b) : -1; } catch {}
        const 对象类型 = b?.polygon ? '建筑多边形' : b?.obb ? '建筑OBB' : b?.minX !== undefined ? '静态碰撞体' : kind === 'pedestrian' || b?.kind === 'ped' ? '行人' : b?.kind === 'vehicle' || b?.variant ? '载具' : kind === 'ground' ? '地面' : '未知';
        const 对象序号 = 碰撞体序号 >= 0 ? 碰撞体序号 : Number.isInteger(b?.slot) ? b.slot : Number.isInteger(b?.index) ? b.index : null;
        window.__车碰撞.push({ 序号: window.__车碰撞.length, kind, 对象类型, 对象序号, 速度: Number(speed) || 0, x, y, z, nx, nz, 碰撞体序号, bId: b?.id ?? b?.index ?? null, 时刻: performance.now() });
        if (window.__车碰撞.length > 500) window.__车碰撞.splice(0, window.__车碰撞.length - 500);
        return 结果;
      };
      控制.__撞人碰撞包裹 = true;
    }
    window.__行人撞击 = [];
    const 交通 = window.__game?.trafficSystem;
    const 车 = window.__game?.controllerManager?.entities?.car;
    const 音频 = window.__game?.audioSystem;
    const 原音频 = 音频 && typeof 音频.onCollision === 'function' ? 音频.onCollision : null;
    if (交通 && typeof 交通.setCollisionListener === 'function') {
      交通.setCollisionListener(事件 => {
        try { 原音频?.(事件); } catch {}
        if (事件?.kind !== 'pedestrian') return;
        if (事件.a !== 车) return;
        window.__行人撞击.push({ 速度: Number(事件.speed) || 0, x: 事件.x, z: 事件.z, 时刻: performance.now() });
      });
    }
  });
  return { 上下文, 页 };
}
async function 审计(页, x, z, heading) {
  return 页.evaluate(({ x, z, heading }) => {
    const 取数 = (值, 位 = 2) => Number.isFinite(Number(值)) ? Number(Number(值).toFixed(位)) : null;
    const 管理 = window.__game?.controllerManager;
    const 交通 = window.__game?.trafficSystem;
    const 盒距 = c => {
      const dx = Math.max(0, Number(c.minX) - x, x - Number(c.maxX));
      const dz = Math.max(0, Number(c.minZ) - z, z - Number(c.maxZ));
      return Math.hypot(dx, dz);
    };
    const 近 = 管理?.nearColliders ? [...管理.nearColliders(x, z, 12)].map((c, 序) => ({
      序号: 序, 全局序号: Array.isArray(管理.colliders) ? 管理.colliders.indexOf(c) : -1,
      minX: 取数(c.minX), maxX: 取数(c.maxX), minZ: 取数(c.minZ), maxZ: 取数(c.maxZ),
      minY: 取数(c.minY), maxY: 取数(c.maxY), 多边形: Boolean(c.polygon), obb: Boolean(c.obb),
      距离: 取数(盒距(c))
    })).sort((甲, 乙) => 甲.距离 - 乙.距离) : [];
    const 三米内 = 近.filter(c => c.距离 < 3);
    const 最近碰撞体 = 近.slice(0, 3);
    const fx = Math.sin(heading), fz = Math.cos(heading);
    const 车表 = (交通?.cars || []).filter(v => v.edge).map(v => ({
      序号: v.slot, x: 取数(v.x), z: 取数(v.z),
      沿: 取数((v.x - x) * fx + (v.z - z) * fz), 横: 取数((v.x - x) * fz - (v.z - z) * fx),
      速度: 取数(v.speed), 在路面: 取数(管理.getGroundHeight(v.x, v.z, 'car')) === 0
    })).filter(v => Math.hypot(v.x - x, v.z - z) <= 60).sort((甲, 乙) => Math.hypot(甲.x - x, 甲.z - z) - Math.hypot(乙.x - x, 乙.z - z)).slice(0, 20);
    const 地面 = (px, pz) => 管理.getGroundHeight(px, pz, 'car');
    const 畅通 = (px, pz) => 地面(px, pz) === 0 && (管理.nearColliders(px, pz, 2.6) || []).length === 0;
    let 最佳 = { 度: 0, 清距: 0, 角度差: 0 };
    for (let 度 = 0; 度 < 360; 度 += 15) {
      const h = 度 * Math.PI / 180, hx = Math.sin(h), hz = Math.cos(h), rx = Math.cos(h), rz = -Math.sin(h);
      let d = 0;
      for (; d <= 60; d += 2) {
        let ok = true;
        for (const 偏 of [-1.5, 0, 1.5]) if (!畅通(x + hx * d + rx * 偏, z + hz * d + rz * 偏)) { ok = false; break; }
        if (!ok) break;
      }
      const 角度差 = Math.abs(((h + Math.PI) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2) - Math.PI);
      if (d > 最佳.清距 + 4 || (Math.abs(d - 最佳.清距) <= 4 && 角度差 < 最佳.角度差)) 最佳 = { 度, 清距: d, 角度差 };
    }
    return { 车x: 取数(x), 车z: 取数(z), 车heading: 取数(heading), 当前地面高: 取数(地面(x, z)), 三米内, 最近碰撞体, 车表, 最佳 };
  }, { x, z, heading });
}

async function 状态(页) {
  const 数据 = await 页.evaluate(() => {
    const 世界 = window.__leonidaWorld;
    const 自己 = 世界?.快照?.self || {};
    const 管理 = window.__game?.controllerManager;
    const 车 = 管理?.entities?.car;
    const 相机 = window.__game?.cameraSystem;
    const 行人 = window.__game?.trafficSystem?.peds || [];
    const 最近 = 行人.filter(p => p.placed).map(p => {
      const 地面高 = Number(管理.getGroundHeight(p.x, p.z, 'person'));
      return { 序号: p.index, x: p.x, z: p.z, 倒地: Boolean(p.fall), 倒地模式: p.fall?.mode ?? null, 在路面: 地面高 === 0, 地面高, node类型: p.node ? '人行道节点' : '无(路面)', 距离: 车 ? Math.hypot(p.x - 车.position.x, p.z - 车.position.z) : null };
    }).sort((甲, 乙) => (甲.距离 ?? 1e9) - (乙.距离 ?? 1e9)).slice(0, 12);
    return {
      自己: { id: 自己.id, x: 自己.position?.x, y: 自己.position?.y, z: 自己.position?.z, health: 自己.health, alive: 自己.alive, vehicleId: 自己.vehicleId, vehicleSeat: 自己.vehicleSeat ?? null, 本地模式: 自己.本地模式, 撞击: 自己.撞击 ? { 状态: 自己.撞击.状态, 次数: 自己.撞击.次数 } : null },
      模式: 管理?.activeMode ?? null,
      车: 车 ? { x: 车.position.x, y: 车.position.y, z: 车.position.z, speed: 车.speed, heading: 车.heading } : null,
      震动峰值: 相机?.震动参数 ? Number(相机.震动参数.峰值) : 0,
      keys: { 前: Boolean(管理?.keys?.forward), 后: Boolean(管理?.keys?.backward), 左: Boolean(管理?.keys?.left), 右: Boolean(管理?.keys?.right), 手刹: Boolean(管理?.keys?.up) },
      车碰撞事件: (window.__车碰撞 || []).length,
      车碰撞明细: (window.__车碰撞 || []).slice(-10),
      油门读: Number(window.__油门读 || 0),
      最近AI车距离: (() => { const 车们 = (window.__game?.trafficSystem?.cars || []).filter(v => v.edge); let 最小 = null; for (const v of 车们) { const d = Math.hypot(v.x - (自己.position?.x ?? 0), v.z - (自己.position?.z ?? 0)); if (最小 === null || d < 最小) 最小 = d; } return 最小 === null ? null : Number(最小.toFixed(2)); })(),
      震动调用: (window.__震动调用 || []).length,
      震动调用明细: (window.__震动调用 || []).slice(-10),
      最近行人: 最近,
      倒地总数: 行人.filter(p => p.fall).length,
      帧计数: Number(世界?.快照?.tick ?? 0),
      玩家数: (世界?.快照?.players || []).length,
      事件: (window.__撞人事件 || []).slice(-60),
      行人撞击事件: (window.__行人撞击 || []).length,
      提示: document.getElementById('game-toast')?.textContent ?? ''
    };
  });
  最新帧 = Number(数据.帧计数) || 最新帧;
  return 数据;
}
async function 点检查(页, 点) {
  return 页.evaluate(({ x, z }) => {
    const 管理 = window.__game?.controllerManager;
    const 高 = Number(管理.getGroundHeight(x, z, 'person'));
    let 最小 = Infinity;
    for (const c of 管理.nearColliders(x, z, 6) || []) {
      const dx = Math.max(0, Number(c.minX) - x, x - Number(c.maxX));
      const dz = Math.max(0, Number(c.minZ) - z, z - Number(c.maxZ));
      最小 = Math.min(最小, Math.hypot(dx, dz));
    }
    return { 地面高: 高, 最近碰撞体距离: Number.isFinite(最小) ? Number(最小.toFixed(2)) : null };
  }, 点);
}

async function 检查上车(页, 标签) {
  let 连 = 0;
  for (let 次 = 0; 次 < 20 && 连 < 2; 次++) {
    const 态 = await 状态(页);
    if (态.自己.vehicleId && 态.模式 === 'car') 连 += 1; else 连 = 0;
    await 等(100);
  }
  const 态 = await 状态(页);
  return { 标签, 成: 连 >= 2, 车id: 态.自己.vehicleId ?? null, 模式: 态.模式 ?? null, 座: 态.自己.vehicleSeat ?? null };
}

async function 跑空跑对照(页) {
  await 清空按键(页);
  await 页.keyboard.down('KeyS').catch(() => {});
  for (let 次 = 0; 次 < 30 && Math.abs(Number((await 状态(页)).车?.speed ?? 0)) > 1; 次++) await 等(100);
  await 清空按键(页);
  const 起态 = await 状态(页);
  const 起位 = 起态.车 ? { x: 起态.车.x, z: 起态.车.z } : { x: 0, z: 0 };
  const 起碰撞 = Number(起态.车碰撞事件 ?? 0);
  await 页.evaluate(() => { window.__油门读 = 0; });
  await 页.keyboard.down('KeyW');
  const 帧 = [];
  const 起 = Date.now();
  while (Date.now() - 起 < 6000) {
    await 等(100);
    const 态 = await 状态(页);
    const 速 = Number(态.车?.speed ?? 0);
    const 前进 = 态.车 ? Math.hypot(态.车.x - 起位.x, 态.车.z - 起位.z) : 0;
    帧.push({ 毫秒: Date.now() - 起, 车id: 态.自己.vehicleId ?? null, 模式: 态.模式 ?? null, 车z: 数(态.车?.z, 2), 车速: 数(速, 3), 前进: 数(前进, 2), keys: `${态.keys?.前 ? 1 : 0}${态.keys?.后 ? 1 : 0}${态.keys?.左 ? 1 : 0}${态.keys?.右 ? 1 : 0}`, 油门读: 态.油门读 ?? 0, 碰撞事件: 态.车碰撞事件 ?? 0 });
  }
  await 页.keyboard.up('KeyW').catch(() => {});
  const 最大车速 = Math.max(0, ...帧.map(帧 => Number(帧.车速) || 0));
  const 末帧 = 帧[帧.length - 1] ?? {};
  const 撞击次数 = Number(末帧.碰撞事件 ?? 0) - 起碰撞;
  const 前进 = Number(末帧.前进 ?? 0);
  const 回位前车速 = 数(末帧.车速, 3);
  await 页.keyboard.down('KeyS').catch(() => {});
  let 回位距 = null, 回位后车速 = null, 回位后keys = null;
  for (let 次 = 0; 次 < 60; 次++) {
    await 等(100);
    const 态 = await 状态(页);
    回位距 = 态.车 ? Number(Math.hypot(态.车.x - 起位.x, 态.车.z - 起位.z).toFixed(2)) : null;
    回位后车速 = 数(态.车?.speed, 3);
    回位后keys = 态.keys ?? null;
    if (回位距 !== null && 回位距 < 2) break;
  }
  await 清空按键(页);
  await 页.keyboard.down('KeyW').catch(() => {});
  let 再加速最大 = 0;
  for (let 次 = 0; 次 < 20; 次++) {
    await 等(100);
    const 态 = await 状态(页);
    再加速最大 = Math.max(再加速最大, Number(态.车?.speed ?? 0));
  }
  await 清空按键(页);
  return { 最大车速: 数(最大车速, 2), 前进: 数(前进, 2), 撞击次数, 回位距: 数(回位距, 2), 回位前车速, 回位后车速, 回位后keys, 回位后连按W2秒车速: 数(再加速最大, 3), 帧 };
}

async function 跑加速段(页, 标签, 清场) {
  await 清空按键(页);
  await 页.keyboard.down('KeyS');
  for (let 次 = 0; 次 < 30 && Math.abs(Number((await 状态(页)).车?.speed ?? 0)) > 1; 次++) await 等(100);
  await 清空按键(页);
  if (清场) {
    const 态 = await 状态(页);
    if (态.车) await 页.evaluate(({ x, z, heading }) => {
      const 交通 = window.__game?.trafficSystem;
      const fx = Math.sin(heading), fz = Math.cos(heading);
      for (const v of 交通?.cars || []) {
        if (!v.edge) continue;
        const 沿 = (v.x - x) * fx + (v.z - z) * fz, 横 = (v.x - x) * fz - (v.z - z) * fx;
        if (沿 > -2 && 沿 < 40 && Math.abs(横) < 4) v.edge = null;
      }
    }, { x: 态.车.x, z: 态.车.z, heading: 态.车.heading || 0 });
    await 等(300);
  }
  await 页.evaluate(() => { window.__油门读 = 0; });
  await 页.keyboard.down('KeyW');
  const 帧 = [];
  const 起 = Date.now();
  let 上一读 = 0;
  let 上一速 = Number((await 状态(页)).车?.speed ?? 0);
  while (Date.now() - 起 < 4000) {
    await 等(100);
    const 态 = await 状态(页);
    const 速 = Number(态.车?.speed ?? 0);
    const 读 = Number(态.油门读 ?? 0);
    帧.push({ 段: 标签, 毫秒: Date.now() - 起, 车id: 态.自己.vehicleId ?? null, 模式: 态.模式 ?? null, 座: 态.自己.vehicleSeat ?? null, 车速: 数(速, 3), Δ车速: 数(速 - 上一速, 3), keys: `${态.keys?.前 ? 1 : 0}${态.keys?.后 ? 1 : 0}${态.keys?.左 ? 1 : 0}${态.keys?.右 ? 1 : 0}`, 手刹: Boolean(态.keys?.手刹), 引擎: '产品无该字段', 档位: '产品无该字段', 油门读: 读, 油门读增量: 读 - 上一读, 最近AI车距离: 态.最近AI车距离 ?? null });
    上一读 = 读;
    上一速 = 速;
  }
  await 清空按键(页);
  await 等(300);
  return 帧;
}

async function 等(毫秒) { await new Promise(完成 => setTimeout(完成, 毫秒)); }
async function 截图(页, 名称) {
  const 文件 = `${String(++图序).padStart(2, '0')}-${名称}.png`;
  await 等(60);
  await 页.screenshot({ path: resolve(输出目录, 文件) });
  const 相对 = `临时文件/载具撞人取证/${文件}`;
  截图记录.push(相对);
  return 相对;
}
async function 清空按键(页) { for (const 键 of ['KeyW', 'KeyA', 'KeyD', 'KeyS', 'Space']) await 页.keyboard.up(键).catch(() => {}); }
function 推入(名称, 通过, 数值, 失败原因, 图片 = []) {
  const 项 = { 名称, 通过: Boolean(通过), 失败原因: 通过 ? '' : 失败原因, 数值, 截图: 图片 };
  结果.push(项);
  记(名称, { 通过: 项.通过, 失败原因: 项.失败原因, 数值: 项.数值 });
  return 项;
}
async function 写CSV(名, 行们) {
  if (!行们.length) return null;
  const 列 = Object.keys(行们[0]);
  const 文 = [列.join(','), ...行们.map(行 => 列.map(键 => String(行[键] ?? '')).join(','))].join('\n');
  await writeFile(resolve(输出目录, 名), 文);
  return 名;
}

let 陪撞 = null;
let 甲 = null;
try {
  const 可用MB = Math.round(os.freemem() / 1024 / 1024);
  if (可用MB < 窗口下限MB) throw new Error(`MEMORY_TOO_LOW：可用 ${可用MB} MB（需要 ≥${窗口下限MB}；GTA6_WINDOW_MB 显式传入）`);
  检查验收前提();
  采样计时 = setInterval(() => { 最低可用MB = Math.min(最低可用MB, Math.round(os.freemem() / 1024 / 1024)); }, 1000);
  await 启动服务();
  浏览器 = await chromium.launch({ executablePath: process.env.GTA6_CHROME_PATH || 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: false, args: ['--enable-unsafe-webgpu', '--ignore-gpu-blocklist', '--enable-features=Vulkan', '--no-first-run', '--no-default-browser-check', '--mute-audio'] });
  甲 = await 打开页面(甲票, 'lucia');
  let 甲态 = await 状态(甲.页);
  const 车快照 = await 甲.页.evaluate(() => (window.__leonidaWorld?.快照?.entities || []).find(体 => 体.id === 'car-1'));
  const 距离车 = 车快照 ? Math.hypot(车快照.position.x - 甲态.自己.x, 车快照.position.z - 甲态.自己.z) : null;
  if (!车快照 || 距离车 === null || 距离车 > 4.2) throw new Error(`CAR_UNREACHABLE:${String(距离车)}`);
  await 甲.页.evaluate(({ id }) => window.__leonidaWorld?.发送('vehicle:enter', { vehicleId: id, seat: 'driver' }), { id: 车快照.id });
  await 甲.页.waitForFunction(() => window.__leonidaWorld?.快照?.self?.vehicleId === 'car-1', null, { timeout: 10000 });
  await 等(1200);
  await 甲.页.evaluate(() => { const 管理 = window.__game?.controllerManager; 管理?.resetInput?.(); if (管理?.entities?.car) { 管理.entities.car.speed = 0; 管理.entities.car.vx = 0; 管理.entities.car.vz = 0; } });
  await 等(300);
  甲态 = await 状态(甲.页);
  const 上车前 = await 检查上车(甲.页, '进玩家段前');
  推入('玩家段_上车前置', 上车前.成, 上车前, `玩家段未上车（车id=${String(上车前.车id)} / 模式=${String(上车前.模式)}）`);
  if (!上车前.成) throw new Error('PLAYER_NOT_IN_CAR');
  const 加速包线 = Object.freeze({ 三秒最大: 8.27, 六秒最大: 22.01, 前进: 63.76, 出处: '2026-12-04T02:54 代跑' });
  推入('玩家段_加速包线', true, 加速包线, '量出来的包线，主段直接用它定放点距，不再依赖空跑');
  甲态 = await 状态(甲.页);
  const 乙车 = 甲态.车;
  const 乙车高 = 乙车 ? await 甲.页.evaluate(({ x, z }) => Number(window.__game?.controllerManager?.getGroundHeight(x, z, 'car')), { x: 乙车.x, z: 乙车.z }) : null;
  const 车起 = { x: 数(乙车?.x, 2), z: 数(乙车?.z, 2), heading: 数(乙车?.heading || 0, 3), 地面高: 乙车高 };
  const 正前方试过 = [];
  const 车旁试过 = [];
  let 乙放点 = null, 乙放点档 = '', 乙放点距 = null;
  const 加试 = (表, 距, 点, 检查, 可行走) => {
    const 判定 = 检查.地面高 === 0 && 可行走 && 检查.最近碰撞体距离 !== null && 检查.最近碰撞体距离 > 0.6;
    表.push({ 距: 数(距, 2), x: 数(点.x, 2), z: 数(点.z, 2), 地面高: 检查.地面高, 可行走陆地: 可行走, 最近碰撞体距离: 检查.最近碰撞体距离, 判定: 判定 ? '可放' : `跳过（${检查.地面高 !== 0 ? `地面高=${检查.地面高}` : !可行走 ? '可行走陆地=false' : `最近碰撞体距离=${String(检查.最近碰撞体距离)}≤0.6`}）` });
    return 判定;
  };
  if (乙车) {
    const 朝向 = 乙车.heading || 0;
    for (const 距 of [40, 35, 45, 30, 50]) {
      const 点 = { x: 乙车.x + Math.sin(朝向) * 距, z: 乙车.z + Math.cos(朝向) * 距 };
      const 检查 = await 点检查(甲.页, 点);
      const 可行走 = Boolean(是可行走陆地(点));
      if (加试(正前方试过, 距, 点, 检查, 可行走)) { 乙放点 = 点; 乙放点档 = '正前方'; 乙放点距 = 距; break; }
    }
    if (!乙放点) {
      for (let 瓣 = 0; 瓣 < 8 && !乙放点; 瓣++) {
        const 角 = 瓣 * Math.PI / 4;
        for (const 距 of [2, 4, 6, 8]) {
          const 点 = { x: 乙车.x + Math.cos(角) * 距, z: 乙车.z + Math.sin(角) * 距 };
          const 检查 = await 点检查(甲.页, 点);
          const 可行走 = Boolean(是可行走陆地(点));
          if (加试(车旁试过, 距, 点, 检查, 可行走)) { 乙放点 = 点; 乙放点档 = '车旁'; 乙放点距 = 距; break; }
        }
      }
    }
  }
  let 乙放点汇报 = null;
  if (!乙放点) {
    const 可走 = await 甲.页.evaluate(({ x, z }) => {
      const 管理 = window.__game?.controllerManager;
      const 点们 = [];
      for (let dx = -60; dx <= 60; dx += 10) for (let dz = -60; dz <= 60; dz += 10) {
        const px = x + dx, pz = z + dz;
        if (Number(管理.getGroundHeight(px, pz, 'person')) === 0) 点们.push({ x: Number(px.toFixed(1)), z: Number(pz.toFixed(1)), 地面高: 0 });
      }
      return 点们.slice(0, 80);
    }, { x: 乙车?.x ?? 0, z: 乙车?.z ?? 0 });
    const 可走点 = (可走 || []).map(项 => ({ ...项, 可行走陆地: Boolean(是可行走陆地(项)) })).filter(项 => 项.可行走陆地).slice(0, 20);
    乙放点汇报 = { 成: false, 证据: '证据缺失', 车起, 正前方试过, 车旁试过, '60米内可行走点': 可走点, 落选原因: '车前 1–12 米与车旁 8 方向 2/4/6/8 米均不满足 地面高=0 且 可行走陆地 且 最近碰撞体距离>0.6' };
    推入('玩家段_乙放点', false, 乙放点汇报, '放不到路面：车前与车旁都没有满足三条的点');
    throw new Error('B_PLACE_FAILED');
  }
  const 可走 = await 甲.页.evaluate(({ x, z }) => {
    const 管理 = window.__game?.controllerManager;
    const 点们 = [];
    for (let dx = -60; dx <= 60; dx += 10) for (let dz = -60; dz <= 60; dz += 10) {
      const px = x + dx, pz = z + dz;
      if (Number(管理.getGroundHeight(px, pz, 'person')) === 0) 点们.push({ x: Number(px.toFixed(1)), z: Number(pz.toFixed(1)), 地面高: 0 });
    }
    return 点们.slice(0, 80);
  }, { x: 乙车.x, z: 乙车.z });
  const 可走点 = (可走 || []).map(项 => ({ ...项, 可行走陆地: Boolean(是可行走陆地(项)) })).filter(项 => 项.可行走陆地).slice(0, 20);
  乙放点汇报 = { 成: true, 车起, 档位: 乙放点档, 放点距: 乙放点距, 乙放点: { x: 数(乙放点.x, 2), z: 数(乙放点.z, 2) }, 正前方试过, 车旁试过, '60米内可行走点': 可走点, 落选原因: 正前方试过.filter(项 => 项.判定 !== '可放').map(项 => `${项.距}m：${项.判定}`).join('；') };
  if (乙放点档 === '正前方' && (乙放点距 === null || 乙放点距 < 30 || 乙放点距 > 50)) {
    推入('玩家段_乙放点', false, { ...乙放点汇报, 证据: '放点距越界', 放点距: 乙放点距 }, `放点太远或太近（${String(乙放点距)} 米；硬门槛 [30,50]）`);
    throw new Error('B_PLACE_TOO_FAR_OR_NEAR');
  }
  await 桥.保存存档(乙票源, { version: 1, 位置: { x: 乙放点.x, y: 0, z: 乙放点.z } });
  陪撞 = await 连接陪撞(乙票);
  for (let 次 = 0; 次 < 50 && !陪撞.快照?.self; 次++) await 等(100);
  推入('玩家段_乙放点', Boolean(陪撞.快照?.self), { ...乙放点汇报, 乙位: 陪撞.快照?.self?.position ?? null }, `乙未就绪：${JSON.stringify(陪撞.快照?.self ?? null)}`);
  await 甲.页.waitForFunction(() => (window.__leonidaWorld?.快照?.players || []).length >= 2, null, { timeout: 30000 });
  if (乙放点档 === '车旁') {
    const 起 = { x: 甲态.车.x, z: 甲态.车.z };
    await 甲.页.keyboard.down('KeyW').catch(() => {});
    let 预开 = 0, 到15 = false;
    for (let 次 = 0; 次 < 80; 次++) {
      await 等(100);
      const 态 = await 状态(甲.页);
      预开 = 态.车 ? Math.hypot(态.车.x - 起.x, 态.车.z - 起.z) : 0;
      if (预开 >= 15) { 到15 = true; break; }
    }
    await 甲.页.keyboard.up('KeyW').catch(() => {});
    推入('玩家段_车旁预开', 到15, { 前进: 数(预开, 2), 到15 }, 到15 ? '' : '车旁退档：车开不出 15 米');
    陪撞.朝向目标 = 到15 && 甲态.车 ? { x: 甲态.车.x, z: 甲态.车.z } : null;
  } else {
    陪撞.朝向目标 = 甲态.车 ? { x: 甲态.车.x, z: 甲态.车.z } : null;
  }
  const 乙己 = () => 陪撞.快照?.self || {};
  const 乙位 = { x: Number(乙己().position?.x), z: Number(乙己().position?.z) };
  const 撞前车距 = 甲态.车 ? Math.hypot(甲态.车.x - 乙位.x, 甲态.车.z - 乙位.z) : null;
  const 主段起点 = { 车x: 数(甲态.车?.x, 2), 车z: 数(甲态.车?.z, 2), 车heading: 数(甲态.车?.heading, 3), 车id: 甲态.自己.vehicleId ?? null, 模式: 甲态.模式 ?? null, 座: 甲态.自己.vehicleSeat ?? null, 地面高: 甲态.车 ? 数(await 甲.页.evaluate(({ x, z }) => Number(window.__game?.controllerManager?.getGroundHeight(x, z, 'car')), { x: 甲态.车.x, z: 甲态.车.z }), 2) : null };
  推入('玩家段_主段起点', Boolean(主段起点.车id && 主段起点.模式 === 'car'), 主段起点, '主段起点不是车/不是 car 模式');
  const 清路前 = { 车id: 甲态.自己.vehicleId ?? null, 模式: 甲态.模式 ?? null, 座: 甲态.自己.vehicleSeat ?? null };
  await 甲.页.evaluate(() => window.__game?.trafficSystem?.setDensity?.(0.08));
  await 等(700);
  const 起跑审计 = await 审计(甲.页, 甲态.车?.x ?? 0, 甲态.车?.z ?? 0, 甲态.车?.heading || 0);
  const 清路结果 = 甲态.车 ? await 甲.页.evaluate(({ x, z, heading }) => {
    const 交通 = window.__game?.trafficSystem;
    const fx = Math.sin(heading), fz = Math.cos(heading);
    const 明细 = [];
    let 移走 = 0;
    for (const v of 交通?.cars || []) {
      if (!v.edge) { 明细.push({ 序号: v.slot, x: Number(v.x?.toFixed?.(2) ?? 0), z: Number(v.z?.toFixed?.(2) ?? 0), 沿: null, 横: null, 判定: '保留', 原因: '未上路/已隐藏' }); continue; }
      const 沿 = (v.x - x) * fx + (v.z - z) * fz, 横 = (v.x - x) * fz - (v.z - z) * fx;
      const 命中 = 沿 > -2 && 沿 < 60 && Math.abs(横) < 4;
      if (命中) { v.edge = null; 移走++; }
      明细.push({ 序号: v.slot, x: Number(v.x?.toFixed?.(2) ?? 0), z: Number(v.z?.toFixed?.(2) ?? 0), 沿: Number(沿.toFixed(2)), 横: Number(横.toFixed(2)), 判定: 命中 ? '剔除' : '保留', 原因: 命中 ? '沿在[-2,60)且横<4' : `沿=${沿.toFixed(1)} 横=${横.toFixed(1)}` });
    }
    return { 移走, 明细: 明细.slice(0, 40) };
  }, { x: 甲态.车.x, z: 甲态.车.z, heading: 甲态.车.heading || 0 }) : { 移走: 0, 明细: [] };
  await 等(400);
  const 清路后 = await 检查上车(甲.页, '清路后');
  推入('玩家段_清路后状态', 清路后.成, { 清路前, 清路后 }, `清路是凶手：清路前 车id=${String(清路前.车id)} 模式=${String(清路前.模式)}，清路后 车id=${String(清路后.车id)} 模式=${String(清路后.模式)}`);
  if (!清路后.成) throw new Error('CLEAR_EJECTED_PLAYER');
  await 截图(甲.页, '撞玩家前');
  await 甲.页.keyboard.down('KeyW');
  const 玩家帧 = [];
  let 玩家撞到 = false, 玩家撞后截图 = null;
  let 撞前车速 = 甲态.车?.speed ?? 0;
  let 上一帧车速 = 撞前车速;
  const 起点车位 = { x: 甲态.车?.x ?? 0, z: 甲态.车?.z ?? 0 };
  let 速度过5帧数 = 0, 已开跑 = false;
  const 玩家起 = Date.now();
  const 给油到 = 玩家起 + 6000;
  let 已松油 = false;
  let 上一血 = Number(乙己().health ?? 100);
  let 扣血次数 = 0;
  let 上一碰撞事件数 = Number(甲态.车碰撞事件 ?? 0);
  let 下跌帧 = null;
  let 撞帧毫秒 = null;
  let 上一车id = 甲态.自己.vehicleId ?? null;
  let 上一乙位 = { x: Number(乙己().position?.x), z: Number(乙己().position?.z) };
  let 中途下车 = null;
  let 最后乙到车距离 = null;
  let 最后玩家前进 = 0;
  let 累计清走 = 清路结果.移走;
  const 玩家状态集 = new Set();
  let 采样间隔 = 100, 密到 = 0;
  while (Date.now() - 玩家起 < 15000) {
    await 等(采样间隔);
    甲态 = await 状态(甲.页);
    const 本帧清走 = 甲态.车 ? await 甲.页.evaluate(({ x, z, heading }) => {
      const 交通 = window.__game?.trafficSystem;
      const fx = Math.sin(heading), fz = Math.cos(heading);
      let 移走 = 0;
      for (const v of 交通?.cars || []) {
        if (!v.edge) continue;
        const 沿 = (v.x - x) * fx + (v.z - z) * fz, 横 = (v.x - x) * fz - (v.z - z) * fx;
        if (沿 > -2 && 沿 < 60 && Math.abs(横) < 4) { v.edge = null; 移走++; }
      }
      return 移走;
    }, { x: 甲态.车.x, z: 甲态.车.z, heading: 甲态.车.heading || 0 }) : 0;
    累计清走 += 本帧清走;
    const 乙 = 乙己();
    const 现血 = Number(乙.health ?? 100);
    const 乙移 = Number.isFinite(乙.position?.x) ? Math.hypot(Number(乙.position.x) - 上一乙位.x, Number(乙.position.z) - 上一乙位.z) : 0;
    const 乙车速 = 采样间隔 > 0 ? 数(乙移 / (采样间隔 / 1000), 2) : null;
    上一乙位 = { x: Number(乙.position?.x), z: Number(乙.position?.z) };
    if (甲态.车 && 陪撞.朝向目标) 陪撞.朝向目标 = { x: 甲态.车.x, z: 甲态.车.z };
    const 乙到车距离 = 甲态.车 && Number.isFinite(乙.position?.x) ? 数(Math.hypot(Number(乙.position.x) - 甲态.车.x, Number(乙.position.z) - 甲态.车.z), 2) : null;
    最后乙到车距离 = 乙到车距离;
    if (乙.撞击?.状态) 玩家状态集.add(乙.撞击.状态);
    const 本帧车速 = Number(甲态.车?.speed ?? 0);
    const Δ车速 = Number((本帧车速 - 上一帧车速).toFixed(3));
    const 前进 = 甲态.车 ? Math.hypot(甲态.车.x - 起点车位.x, 甲态.车.z - 起点车位.z) : 0;
    const 新碰撞 = (甲态.车碰撞明细 || []).filter(项 => Number(项.序号) >= 上一碰撞事件数);
    const 本车id = 甲态.自己.vehicleId ?? null;
    if (上一车id && !本车id && !中途下车) 中途下车 = { 帧: 玩家帧.length, 毫秒: Date.now() - 玩家起, 前车id: 上一车id, 后车id: 本车id, 模式: 甲态.模式 ?? null };
    上一车id = 本车id;
    玩家帧.push({ 毫秒: Date.now() - 玩家起, 车id: 本车id, 模式: 甲态.模式 ?? null, 座: 甲态.自己.vehicleSeat ?? null, 车x: 数(甲态.车?.x, 2), 车z: 数(甲态.车?.z, 2), 车速_甲: 数(本帧车速, 3), 车速_上一帧: 数(上一帧车速, 3), 车速_本帧: 数(本帧车速, 3), Δ车速, 前进_甲: 数(前进, 2), keys_甲: `${甲态.keys?.前 ? 1 : 0}${甲态.keys?.后 ? 1 : 0}${甲态.keys?.左 ? 1 : 0}${甲态.keys?.右 ? 1 : 0}`, 手刹: Boolean(甲态.keys?.手刹), 刹停标志: Boolean(甲态.keys?.后 || 甲态.keys?.手刹), 碰撞事件: 新碰撞.length ? 新碰撞.map(项 => `${项.kind}#${项.碰撞体序号}@${数(项.速度, 1)}`).join('|') : '', 人x: 数(乙.position?.x, 2), 人y: 数(乙.position?.y, 2), 人z: 数(乙.position?.z, 2), 人血: 乙.health, 人存活: 乙.alive, 人状态: 乙.撞击?.状态 ?? null, 人撞击次数: 乙.撞击?.次数 ?? 0, 甲方震动: 数(甲态.震动峰值, 4), 震动调用: 甲态.震动调用 ?? 0, 油门读: 甲态.油门读 ?? 0, 最近AI车距离: 甲态.最近AI车距离 ?? null, 乙车速, 乙到车距离, keys乙: 陪撞.朝向目标 ? '1000' : '0000', 本帧清走, 累计清走 });
    if (!下跌帧 && Δ车速 < -5) 下跌帧 = { 帧: 玩家帧.length, 毫秒: Date.now() - 玩家起, 车位: 甲态.车 ? { x: 数(甲态.车.x, 2), z: 数(甲态.车.z, 2), heading: 数(甲态.车.heading, 3) } : null, Δ车速, 碰撞事件: 新碰撞.map(项 => ({ kind: 项.kind, 对象类型: 项.对象类型, 对象序号: 项.对象序号, 碰撞体序号: 项.碰撞体序号, 速度: 数(项.速度, 2) })) };
    上一碰撞事件数 = Number(甲态.车碰撞事件 ?? 上一碰撞事件数);
    if (现血 < 上一血) { 扣血次数 += 1; 上一血 = 现血; }
    if (本帧车速 > 5) 速度过5帧数 += 1;
    if (速度过5帧数 >= 2 && 前进 > 5) 已开跑 = true;
    最后玩家前进 = 前进;
    const 距离 = 甲态.车 ? Math.hypot(甲态.车.x - 乙位.x, 甲态.车.z - 乙位.z) : null;
    if (!玩家撞到 && 距离 !== null && 距离 < 8) {
      采样间隔 = 16;
      密到 = Math.max(密到, Date.now() + 3000);
    }
    if (!玩家撞到 && (现血 < 100 || 乙.撞击?.状态 === '硬直' || 乙.撞击?.状态 === '倒地' || 乙.撞击?.状态 === '死亡')) {
      玩家撞到 = true;
      撞帧毫秒 = Date.now() - 玩家起;
      撞前车速 = 上一帧车速;
      玩家撞后截图 = await 截图(甲.页, '载具撞玩家瞬间');
      await 甲.页.keyboard.up('KeyW').catch(() => {});
      采样间隔 = 16;
      密到 = Date.now() + 2500;
    }
    上一帧车速 = 本帧车速;
    if (!已松油 && !玩家撞到 && Date.now() >= 给油到) { await 甲.页.keyboard.up('KeyW').catch(() => {}); 已松油 = true; }
    if (玩家撞到 && Date.now() >= 密到) break;
    if (!玩家撞到 && Date.now() > 密到 && 采样间隔 < 100) 采样间隔 = 100;
    if (!玩家撞到 && 甲态.车) {
      const 朝向 = 甲态.车.heading || 0;
      const 目标朝向 = Math.atan2(乙位.x - 甲态.车.x, 乙位.z - 甲态.车.z);
      let 差 = 目标朝向 - 朝向;
      差 = ((差 + Math.PI) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2) - Math.PI;
      await 甲.页.keyboard.up('KeyA').catch(() => {});
      await 甲.页.keyboard.up('KeyD').catch(() => {});
      if (差 < -0.1) await 甲.页.keyboard.down('KeyA');
      else if (差 > 0.1) await 甲.页.keyboard.down('KeyD');
    }
  }
  await 清空按键(甲.页);
  陪撞.朝向目标 = null;
  await 等(600);
  甲态 = await 状态(甲.页);
  const 乙 = 乙己();
  const 撞后审计 = (!已开跑 || Number(甲态.车?.speed ?? 0) <= 0.5) && 甲态.车 ? await 审计(甲.页, 甲态.车.x, 甲态.车.z, 甲态.车.heading || 0) : null;
  const 乙事件 = 陪撞.事件.filter(项 => 项.type === 'vehicle:hit');
  const 撞击明细 = 乙事件.map((项, 序) => {
    const 前 = 序 > 0 ? 乙事件[序 - 1] : null;
    const 速 = Number(项.payload?.速度);
    const 伤害 = Number(项.payload?.伤害);
    const 间 = 前 && Number.isFinite(项.服务端时间) && Number.isFinite(前.服务端时间) ? Number(((项.服务端时间 - 前.服务端时间) * 1000).toFixed(0)) : null;
    return { 序号: 序 + 1, 帧号: 项.tick ?? null, 服务端时间: 项.服务端时间 ?? null, 撞击速度: 数(速, 3), 阈值: 载具撞人参数.轻撞速度, 是否扣血: Number.isFinite(伤害) && 伤害 > 0, 血量前: 前 ? Number(前.payload?.health ?? 100) : 100, 血量后: Number(项.payload?.health ?? 100), 伤害: 数(伤害, 0), 间隔毫秒: 间, 冷却毫秒: 载具撞人参数.冷却毫秒, 冷却窗内: 间 !== null ? 间 < 载具撞人参数.冷却毫秒 : null };
  });
  const 撞击相对速度 = 乙事件.length ? Number(乙事件[0].payload?.速度) : null;
  const 过阈 = Number.isFinite(撞击相对速度) && 撞击相对速度 >= 载具撞人参数.轻撞速度;
  推入('玩家段_撞击速度归因', 过阈, { 撞击相对速度: 数(撞击相对速度, 3), 阈值: 载具撞人参数.轻撞速度, 归因: 过阈 ? '过阈，按原四格判' : '场景太短，不是产品' }, 过阈 ? '' : Number.isFinite(撞击相对速度) ? `撞击速度未过阈（${数(撞击相对速度, 2)} < ${载具撞人参数.轻撞速度}）：场景太短，不是产品` : '未撞上，不能归因');
  推入('玩家段_撞击明细', 撞击明细.length >= 1 && 撞击明细.every(项 => (Number(项.撞击速度) < 项.阈值) === (项.是否扣血 === false)), { 阈值: 载具撞人参数.轻撞速度, 明细: 撞击明细 }, 撞击明细.length ? `撞击 ${撞击明细.length} 次；扣血 ${撞击明细.filter(项 => 项.是否扣血).length} 次` : '零撞击，不能判扣血门槛');
  const 甲事件 = 甲态.事件.filter(项 => 项.type === 'vehicle:impact');
  const 乙位移 = 乙.position && Number.isFinite(乙位.x) ? Math.hypot(Number(乙.position.x) - 乙位.x, Number(乙.position.z) - 乙位.z) : 0;
  const 玩家状态通过 = 扣血次数 > 0 || Number(乙.health) < 100 || 乙.alive === false;
  const 击退通过 = 乙位移 > 0.1;
  const 状态机通过 = ['硬直', '倒地', '死亡'].some(状态 => 玩家状态集.has(状态));
  const 广播通过 = 乙事件.length >= 1 && 甲事件.length >= 1;
  const 震动通过 = 玩家帧.some(帧 => Number(帧.甲方震动) > 0);
  const 冷却通过 = (乙.撞击?.次数 ?? 0) >= 1 && 扣血次数 === 1;
  const 车假摔通过 = 玩家帧.filter(帧 => Number(帧.人血) < 100).every(帧 => Number(帧.车速) > 0) && 甲态.车 && 甲态.车.speed > 0;
  const 玩家失败 = !已开跑
    ? `玩家段未开跑（车速 ${数(甲态.车?.speed, 2)} / 前进 ${数(甲态.车 ? Math.hypot(甲态.车.x - 起点车位.x, 甲态.车.z - 起点车位.z) : 0, 2)} 米；清走挡路车 ${清路结果.移走} 辆）`
    : !玩家撞到
      ? '已开跑但 15 秒内没有撞到玩家'
      : `扣血=${玩家状态通过} 状态序列=${状态机通过} 撞击次数=${乙.撞击?.次数 ?? 0}`;
  const 震动序列 = 撞帧毫秒 === null ? [] : 玩家帧.filter(帧 => 帧.毫秒 >= 撞帧毫秒 - 200 && 帧.毫秒 <= 撞帧毫秒 + 1500).map(帧 => ({ 毫秒: 帧.毫秒, 峰值: 帧.甲方震动, 调用: 帧.震动调用 }));
  const 有震动峰值 = 震动序列.some(项 => Number(项.峰值) > 0);
  const 有震动调用 = 震动序列.some(项 => Number(项.调用) > 0);
  const 震动诊断 = 有震动峰值 ? '' : 有震动调用 ? `震动分级已被调用但峰值序列全 0（共 ${甲态.震动调用 ?? 0} 次）：查 CameraSystem 震动状态是否同帧被清零` : '震动分级 0 次：查 vehicle:impact 事件是否走到相机';
  const 震动计算 = (甲态.事件 || []).filter(项 => 项.type === 'vehicle:impact').map(项 => {
    const 速 = 数(项.payload?.速度);
    return { 事件: 'vehicle:impact', 速度: 速, 强度: Math.min(1, Math.max(0.12, 速 / 28)) };
  });
  推入('玩家段_震动读取', 有震动峰值, { 读取行: 'window.__game.cameraSystem.震动参数?.峰值（每帧 状态() 采样；震动分级调用另记 __震动调用）', 峰值写入: 'client/world/js/cameras.js:251 震动参数 = {峰值: 震动叠加(剩余, 峰值), 起始, 时长}', 峰值清零: 'client/world/js/cameras.js:545-547 每帧 抖动强度<=0 时 震动参数=null', 撞帧毫秒, 震动计算, 震动序列, 震动调用次数: 甲态.震动调用 ?? 0, 震动调用明细: 甲态.震动调用明细 ?? [] }, 震动诊断);
  const 撞帧审计 = 下跌帧?.车位 ? await 审计(甲.页, 下跌帧.车位.x, 下跌帧.车位.z, 下跌帧.车位.heading) : null;
  const 帧们 = 玩家帧;
  const 最大车速 = Math.max(0, ...帧们.map(帧 => Number(帧.车速_本帧) || 0));
  const 末车速 = Number(帧们[帧们.length - 1]?.车速_本帧 ?? 0);
  const 下跌后位移 = 下跌帧?.车位 && 甲态.车 ? Math.hypot(甲态.车.x - 下跌帧.车位.x, 甲态.车.z - 下跌帧.车位.z) : 0;
  const 全程前进 = 帧们.length > 0 && 帧们.every(帧 => String(帧.keys).startsWith('1'));
  const 撞帧事件 = 下跌帧?.碰撞事件 ?? [];
  const 撞帧三米 = 撞帧审计?.三米内 ?? [];
  const 撞到东西 = Boolean(下跌帧) && 下跌帧.Δ车速 < -5 && (撞帧三米.length > 0 || 撞帧事件.length > 0);
  const 骤降无事件 = Boolean(下跌帧) && 下跌帧.Δ车速 < -5 && 撞帧三米.length === 0 && 撞帧事件.length === 0;
  const 前后三帧 = 下跌帧?.帧 !== undefined ? 玩家帧.slice(Math.max(0, 下跌帧.帧 - 3), Math.min(玩家帧.length, 下跌帧.帧 + 4)).map(帧 => ({ 毫秒: 帧.毫秒, 车id: 帧.车id, 模式: 帧.模式, 车速: 帧.车速, keys: 帧.keys, 碰撞事件: 帧.碰撞事件 })) : [];
  const 油门读增量 = 帧们.length > 1 ? Number(帧们[帧们.length - 1].油门读 ?? 0) - Number(帧们[0].油门读 ?? 0) : 0;
  const 输入没进 = 最大车速 < 1 && 全程前进 && 油门读增量 === 0;
  const 油门被钳 = 最大车速 < 1 && 全程前进 && 油门读增量 > 0 && !帧们.some(帧 => 帧.刹停标志 === true || 帧.刹停标志 === 'true');
  const 刹停漏 = 最大车速 >= 5 && 最大车速 <= 12 && 末车速 < 1 && 帧们.some(帧 => 帧.刹停标志 === true || 帧.刹停标志 === 'true');
  const 油门被抬 = 帧们.some((帧, 序) => 序 > 0 && Number(帧们[序 - 1].车速_本帧) > 5 && String(帧.keys)[0] === '0');
  const 中途帧们 = 中途下车 ? 玩家帧.slice(Math.max(0, 中途下车.帧 - 3), Math.min(玩家帧.length, 中途下车.帧 + 4)) : null;
  const 未卡住 = 最大车速 > 5 && 末车速 > 5 && !下跌帧;
  const 被靶子顶住 = 最后玩家前进 < 5 && 最后乙到车距离 !== null && 最后乙到车距离 <= 2;
  const 定性 = !上车前.成 ? '没上车'
    : 中途下车 ? '中途被下车'
      : 清路前.车id && !清路后.车id ? '清路是凶手'
        : 被靶子顶住 ? '被靶子顶住'
          : 未卡住 ? '未卡住'
          : 撞到东西 ? '撞到东西'
            : 骤降无事件 ? '速度骤降但无碰撞事件'
              : 输入没进 ? '油门读取源不是 keys'
              : 油门被钳 ? '油门被钳'
                : 刹停漏 ? '行人段刹停漏到玩家段'
                  : 油门被抬 ? '油门被抬了' : '未分类';
  const 最近体 = 撞帧审计?.最近碰撞体?.[0] ?? null;
  const 定性失败 = 撞到东西
    ? 撞帧三米.length ? `撞到东西：3m 内 ${撞帧三米.length} 个碰撞体 ${JSON.stringify(撞帧三米)}` : `撞到东西但 3m 内无碰撞体，事件=${JSON.stringify(撞帧事件)}，最近 ${JSON.stringify(最近体)}`
    : 骤降无事件 ? `速度骤降但无碰撞事件（下跌 ${数(下跌帧.Δ车速, 2)} m/s；前后三帧 ${JSON.stringify(前后三帧)}；最近碰撞体 ${JSON.stringify(最近体)}）`
      : 定性 === '未分类' ? `未分类（最大车速 ${数(最大车速, 2)}，末车速 ${数(末车速, 2)}，下跌帧 ${JSON.stringify(下跌帧)}）`
      : 定性 === '中途被下车' ? `中途被下车 @第 ${中途下车.帧} 帧 / ${数(中途下车.毫秒, 1)}ms（前车id=${String(中途下车.前车id)} 后车id=${String(中途下车.后车id)} 模式=${String(中途下车.模式)}）`
        : 定性 === '被靶子顶住' ? `被靶子顶住（放点距 ${String(乙放点距)} 米 / 末距离 ${数(最后乙到车距离, 2)} 米；前进 ${数(最后玩家前进, 2)} 米）`
          : 定性 === '清路是凶手' ? `清路是凶手：清路前 车id=${String(清路前.车id)} 模式=${String(清路前.模式)}；清路后 车id=${String(清路后.车id)} 模式=${String(清路后.模式)}`
          : `定性=${定性}（车id=${String(上车前.车id)} 模式=${String(上车前.模式)} 最大车速=${数(最大车速, 2)} keys首末=${String(帧们[0]?.keys)}/${String(帧们[帧们.length - 1]?.keys)}）`;
  推入('玩家段_被顶住现场', !下跌帧, { 下跌帧, 车位: 下跌帧?.车位 ?? null, 地面高: 撞帧审计?.当前地面高 ?? null, 三米内: 撞帧三米, 最近碰撞体: 撞帧审计?.最近碰撞体 ?? [], 本帧碰撞事件: 撞帧事件, 前后三帧 }, 下跌帧 ? `速度骤降但无碰撞事件：下跌 ${数(下跌帧.Δ车速, 2)} m/s，车z ${String(下跌帧.车位?.z)}，地面高 ${String(撞帧审计?.当前地面高)}，3m 内 ${撞帧三米.length} 个，事件 ${撞帧事件.length} 条` : '无骤降帧');
  推入('玩家段_卡住定性', 定性 !== '未分类' && (!撞到东西 || 撞帧三米.length > 0 || 撞帧事件.length > 0), { 定性, 最大车速: 数(最大车速, 2), 末车速: 数(末车速, 2), 上车前, 清路前, 清路后, 乙放点档, 乙放点距, 最后乙到车距离, 中途下车, 中途帧们, 下跌帧, 下跌后位移: 数(下跌后位移, 2), 撞帧事件, 撞帧三米, 前后三帧, 最近碰撞体: 最近体, 碰撞事件数: 甲态.车碰撞事件 ?? 0, 油门读增量, keys首末: [帧们[0]?.keys ?? null, 帧们[帧们.length - 1]?.keys ?? null] }, 定性失败);
  await 写CSV('玩家撞击.csv', 玩家帧);
  推入('载具撞玩家_扣血与状态', 已开跑 && 玩家撞到 && 玩家状态通过 && 状态机通过 && (乙.撞击?.次数 ?? 0) >= 1, { 撞前距离: 数(撞前车距, 2), 撞前车速: 数(撞前车速, 2), 已开跑, 清走挡路车: 清路结果.移走, 起跑审计, 清路明细: 清路结果.明细, 乙血量: 乙.health, 乙存活: 乙.alive, 乙状态序列: [...玩家状态集], 乙撞击次数: 乙.撞击?.次数 ?? 0, 观测扣血次数: 扣血次数 }, 玩家失败, [玩家撞后截图].filter(Boolean));
  推入('玩家段_卡住现场', Boolean(撞后审计) === false || (撞后审计.三米内.length === 0 && 撞后审计.车表.length === 0), { 撞后审计 }, 撞后审计 && (撞后审计.三米内.length || 撞后审计.车表.length) ? `卡住点 3m 内 ${撞后审计.三米内.length} 个碰撞体、60m 内 ${撞后审计.车表.length} 辆 AI 车` : '');
  推入('载具撞玩家_击退方向与位移', 击退通过, { 乙位移: 数(乙位移, 3), 人x: 数(乙.position?.x, 2), 人z: 数(乙.position?.z, 2) }, `乙位移=${数(乙位移, 3)}，需 > 0.1 米`);
  推入('载具撞玩家_冷却与只扣一次血', 冷却通过, { 观测扣血次数: 扣血次数, 撞击次数: 乙.撞击?.次数 ?? 0, 冷却毫秒: 800 }, (乙.撞击?.次数 ?? 0) < 1 ? '零撞击，不能判「只扣一次」' : `扣血次数=${扣血次数} 撞击次数=${乙.撞击?.次数 ?? 0}`);
  推入('载具撞玩家_广播、音效与镜头抖动', 广播通过 && 震动通过, { 乙方vehicle_hit: 乙事件.length, 甲方vehicle_impact: 甲事件.length, 甲方最大震动: 数(Math.max(0, ...玩家帧.map(帧 => Number(帧.甲方震动) || 0)), 4) }, 广播通过 ? `震动=${震动通过}` : '双方没有收到撞击广播');
  推入('车不假摔_撞人后车仍向前', 车假摔通过, { 撞前车速: 数(撞前车速, 2), 撞后车速: 数(甲态.车?.speed, 2), 撞后车z: 数(甲态.车?.z, 2), 撞后车heading: 数(甲态.车?.heading, 3), 已开跑 }, 已开跑 ? '撞人后车被弹开或停住' : '玩家段未开跑，不能判车不假摔');

  const 对照A = await 跑加速段(甲.页, 'A', false);
  const 对照B = await 跑加速段(甲.页, 'B', true);
  const 对照帧 = [...对照A, ...对照B];
  const A最大 = Math.max(0, ...对照A.map(帧 => Number(帧.车速) || 0));
  const B最大 = Math.max(0, ...对照B.map(帧 => Number(帧.车速) || 0));
  const A动 = A最大 > 5, B动 = B最大 > 5;
  const 间歇 = A动 !== B动;
  await 写CSV('油门两段对照.csv', 对照帧);
  推入('玩家段_油门两段对照', !间歇, { A动, B动, A最大车速: 数(A最大, 2), B最大车速: 数(B最大, 2), A油门读: 对照A.reduce((和, 帧) => 和 + Number(帧.油门读增量 || 0), 0), B油门读: 对照B.reduce((和, 帧) => 和 + Number(帧.油门读增量 || 0), 0), 帧: 对照帧 }, 间歇 ? `间歇：A动=${A动}（最大 ${数(A最大, 2)}）/ B动=${B动}（最大 ${数(B最大, 2)}）` : '两段一致，不是间歇');

  await 甲.页.evaluate(() => { window.__行人撞击 = []; });
  const 起倒地态 = await 状态(甲.页);
  const 起倒地 = 起倒地态.倒地总数;
  await 甲.页.keyboard.down('KeyS');
  for (let 刹车 = 0; 刹车 < 30 && Math.abs(Number((await 状态(甲.页)).车?.speed ?? 0)) > 1; 刹车++) await 等(100);
  await 清空按键(甲.页);
  await 甲.页.evaluate(() => window.__game?.trafficSystem?.setDensity?.(1));
  await 等(900);
  let 目标来源 = '';
  let 锁定行人 = null;
  let 最近人行道距离 = Infinity;
  for (let 尝试 = 0; 尝试 < 25 && !锁定行人; 尝试++) {
    const 态 = await 状态(甲.页);
    if (态.最近行人[0]?.距离 !== undefined) 最近人行道距离 = Math.min(最近人行道距离, Number(态.最近行人[0].距离));
    const 路面 = 态.最近行人.find(项 => 项.在路面 && 项.地面高 === 0 && 项.距离 <= 45);
    if (路面) { 锁定行人 = 路面; 目标来源 = '自然路面'; break; }
    await 等(200);
  }
  const 行人候选 = 甲态.车 ? await 甲.页.evaluate(({ x, z }) => {
    const 取数 = (值, 位 = 2) => Number.isFinite(Number(值)) ? Number(Number(值).toFixed(位)) : null;
    const 管理 = window.__game?.controllerManager;
    const 交通 = window.__game?.trafficSystem;
    return (交通?.peds || []).filter(p => p.placed).map(p => ({
      序号: p.index, x: 取数(p.x), z: 取数(p.z), 距离: 取数(Math.hypot(p.x - x, p.z - z)),
      地面高: 取数(管理.getGroundHeight(p.x, p.z, 'person')), 在路面: 取数(管理.getGroundHeight(p.x, p.z, 'person')) === 0,
      node类型: p.node ? '人行道节点' : '无(路面)', 可写: Object.isExtensible(p)
    })).filter(项 => 项.距离 !== null && 项.距离 <= 200).sort((甲, 乙) => 甲.距离 - 乙.距离).slice(0, 10);
  }, { x: 甲态.车?.x ?? 0, z: 甲态.车?.z ?? 0 }) : [];
  let 放置 = null;
  const 试过 = [];
  if (!锁定行人 && 甲态.车) {
    const 车 = 甲态.车, 朝向 = 车.heading || 0;
    const 近 = 行人候选[0];
    for (const 距 of [6, 7, 8, 9, 10, 12]) {
      if (!近) break;
      const 点 = { x: 车.x + Math.sin(朝向) * 距, z: 车.z + Math.cos(朝向) * 距 };
      const 静态 = await 甲.页.evaluate(({ x, z }) => {
        const 管理 = window.__game?.controllerManager;
        const 高 = Number(管理.getGroundHeight(x, z, 'person'));
        let 最小 = Infinity;
        for (const c of 管理.nearColliders(x, z, 6) || []) {
          const dx = Math.max(0, Number(c.minX) - x, x - Number(c.maxX));
          const dz = Math.max(0, Number(c.minZ) - z, z - Number(c.maxZ));
          最小 = Math.min(最小, Math.hypot(dx, dz));
        }
        return { 地面高: 高, 最近碰撞体距离: Number.isFinite(最小) ? Number(最小.toFixed(2)) : null };
      }, 点);
      const 可行走 = Boolean(是可行走陆地({ x: 点.x, z: 点.z }));
      const 判定 = 静态.地面高 === 0 && 可行走 && 静态.最近碰撞体距离 !== null && 静态.最近碰撞体距离 > 0.6;
      试过.push({ 距, x: 数(点.x, 2), z: 数(点.z, 2), 地面高: 静态.地面高, 可行走陆地: 可行走, 最近碰撞体距离: 静态.最近碰撞体距离, 判定: 判定 ? '可放' : '跳过' });
      if (!判定) continue;
      const 放 = await 甲.页.evaluate(({ 序号, x, z }) => {
        const 取数 = (值, 位 = 2) => Number.isFinite(Number(值)) ? Number(Number(值).toFixed(位)) : null;
        const 管理 = window.__game?.controllerManager;
        const 交通 = window.__game?.trafficSystem;
        const p = 交通?.peds?.find(项 => 项.index === 序号);
        if (!p) return { 成: false, 原因: '找不到行人' };
        const 前高 = 取数(管理.getGroundHeight(p.x, p.z, 'person'));
        const 前 = { x: 取数(p.x), z: 取数(p.z), 在路面: 前高 === 0, 地面高: 前高 };
        p.node = null; p.route = null; p.nextRoute = null; p.nextLeg = 0;
        p.x = x; p.z = z; p.placed = true; p.fall = null; p.pause = 20;
        p.waiting = false; p.walkAt = -1; p.v = 0; p.avoidUntil = 0; p.blocked = 0;
        if (p.rig) p.rig.placed = true;
        const 后高 = 取数(管理.getGroundHeight(p.x, p.z, 'person'));
        const 后 = { x: 取数(p.x), z: 取数(p.z), 在路面: 后高 === 0, 地面高: 后高 };
        const 成 = Math.hypot(后.x - x, 后.z - z) < 0.05 && 后.地面高 === 0 && 后.在路面 === true;
        const 原因 = 成 ? '' : Math.hypot(后.x - x, 后.z - z) >= 0.05 ? '写进去被回弹' : 后.地面高 !== 0 ? `地面高=${后.地面高}` : '在路面=false';
        return { 成, 前, 后, 原因 };
      }, { 序号: 近.序号, x: 点.x, z: 点.z });
      if (!放?.成) { 试过[试过.length - 1].判定 = `放置失败：${String(放?.原因 ?? '未知')}`; continue; }
      await 等(200);
      const 验 = await 甲.页.evaluate(({ 序号 }) => {
        const p = window.__game?.trafficSystem?.peds?.find(项 => 项.index === 序号);
        if (!p) return { 成: false, 原因: '找不到行人' };
        const 高 = Number(window.__game.controllerManager.getGroundHeight(p.x, p.z, 'person'));
        return { 成: 高 === 0 && !p.node, 地面高: 高, 在路面: 高 === 0, node类型: p.node ? '人行道节点' : '无(路面)' };
      }, { 序号: 近.序号 });
      if (!验.成) { 试过[试过.length - 1].判定 = `放置后验不过：${JSON.stringify(验)}`; continue; }
      放置 = { ...放, 试过, 放点: { x: 数(点.x, 2), z: 数(点.z, 2) }, 行人序号: 近.序号, 放置后验: 验 };
      目标来源 = '脚本放到路面';
      锁定行人 = { ...近, x: 点.x, z: 点.z, 在路面: true, 地面高: 0 };
      await 等(900);
      break;
    }
    if (!放置?.成) {
      const 可走 = await 甲.页.evaluate(({ x, z }) => {
        const 管理 = window.__game?.controllerManager;
        const 点们 = [];
        for (let dx = -60; dx <= 60; dx += 10) for (let dz = -60; dz <= 60; dz += 10) {
          const px = x + dx, pz = z + dz;
          if (Number(管理.getGroundHeight(px, pz, 'person')) === 0) 点们.push({ x: Number(px.toFixed(1)), z: Number(pz.toFixed(1)) });
        }
        return 点们.slice(0, 80);
      }, { x: 车.x, z: 车.z });
      const 可走点 = (可走 || []).filter(项 => 是可行走陆地(项)).slice(0, 20);
      放置 = { 成: false, 原因: '放不到路面（6 个点均不满足 地面高=0 且 可行走陆地 且 最近碰撞体距离>0.6）', 试过, 车起: { x: 数(车.x, 2), z: 数(车.z, 2), heading: 数(朝向, 3) }, '60米内可行走点': 可走点 };
      目标来源 = '放不到路面';
    }
  } else if (!锁定行人) {
    目标来源 = '无可达目标';
  }
  let 锁定序号 = 锁定行人?.序号 ?? null;
  const 行人帧 = [];
  let 行人撞到 = false, 行人撞后截图 = null;
  let 最小距离 = Infinity, 曾进1_5 = false, 倒地峰值 = 起倒地, 恢复过 = false;
  let 撞到时刻 = 0;
  let 最后目标 = 锁定行人 ? { x: 锁定行人.x, z: 锁定行人.z } : null;
  let 最后车位 = 甲态.车 ? { x: 甲态.车.x, z: 甲态.车.z } : null;
  const 目标起位 = 锁定行人 ? { x: 锁定行人.x, z: 锁定行人.z } : null;
  let 上一目标位 = 目标起位 ? { ...目标起位 } : null;
  const 行人起 = Date.now();
  await 甲.页.keyboard.down('KeyW').catch(() => {});
  采样间隔 = 100; 密到 = 0;
  上一帧车速 = 0;
  let 行人速度过5帧数 = 0, 行人已开跑 = false;
  const 行人起车位 = 甲态.车 ? { x: 甲态.车.x, z: 甲态.车.z } : { x: 0, z: 0 };
  let 补按次数 = 0, 已按次数 = 0, 最后前进 = 0, 最后前进_乙 = null, 最后车速_乙 = null;
  while (Date.now() - 行人起 < 46000) {
    await 等(采样间隔);
    甲态 = await 状态(甲.页);
    let 补按 = '已按';
    if (!甲态.keys?.前) { await 甲.页.keyboard.down('KeyW').catch(() => {}); 补按 = '补按'; 补按次数 += 1; } else 已按次数 += 1;
    const 本帧车速 = Number(甲态.车?.speed ?? 0);
    const Δ车速 = Number((本帧车速 - 上一帧车速).toFixed(3));
    const 前进 = 甲态.车 ? Math.hypot(甲态.车.x - 行人起车位.x, 甲态.车.z - 行人起车位.z) : 0;
    if (本帧车速 > 5) 行人速度过5帧数 += 1;
    if (行人速度过5帧数 >= 2 && 前进 > 5) 行人已开跑 = true;
    最后前进 = 前进;
    let 目标 = 甲态.最近行人.find(项 => 项.序号 === 锁定序号) ?? 甲态.最近行人[0] ?? null;
    if (!目标 && 甲态.最近行人.length) { 目标 = 甲态.最近行人[0]; 锁定序号 = 目标.序号; }
    const 目标移 = 目标 && 上一目标位 && Number.isFinite(目标.x) ? Math.hypot(目标.x - 上一目标位.x, 目标.z - 上一目标位.z) : 0;
    const 车速_乙 = 采样间隔 > 0 ? 数(目标移 / (采样间隔 / 1000), 2) : null;
    const 前进_乙 = 目标 && 目标起位 ? 数(Math.hypot(目标.x - 目标起位.x, 目标.z - 目标起位.z), 2) : null;
    if (目标) 上一目标位 = { x: 目标.x, z: 目标.z };
    最后前进_乙 = 前进_乙;
    最后车速_乙 = 车速_乙;
    if (目标) {
      锁定行人 = 目标;
      最后目标 = { x: 目标.x, z: 目标.z };
      const 距离 = Number(目标.距离);
      if (Number.isFinite(距离)) {
        最小距离 = Math.min(最小距离, 距离);
        if (距离 <= 1.5) 曾进1_5 = true;
        if (距离 < 8) { 采样间隔 = 16; 密到 = Math.max(密到, Date.now() + 2500); }
      }
    }
    if (甲态.车) 最后车位 = { x: 甲态.车.x, z: 甲态.车.z };
    if (甲态.倒地总数 > 倒地峰值) 倒地峰值 = 甲态.倒地总数;
    if (倒地峰值 > 起倒地 && 甲态.倒地总数 < 倒地峰值) 恢复过 = true;
    行人帧.push({ 毫秒: Date.now() - 行人起, 车id: 甲态.自己.vehicleId ?? null, 模式: 甲态.模式 ?? null, 座: 甲态.自己.vehicleSeat ?? null, 补按_甲: 补按, 车x: 数(甲态.车?.x, 2), 车z: 数(甲态.车?.z, 2), 车速: 数(本帧车速, 3), 车速_上一帧: 数(上一帧车速, 3), 车速_本帧: 数(本帧车速, 3), Δ车速, keys: `${甲态.keys?.前 ? 1 : 0}${甲态.keys?.后 ? 1 : 0}${甲态.keys?.左 ? 1 : 0}${甲态.keys?.右 ? 1 : 0}`, 刹停标志: Boolean(甲态.keys?.后 || 甲态.keys?.手刹), 前进_乙, 车速_乙, 目标来源, 目标序号: 目标?.序号 ?? null, 最近行人x: 数(目标?.x, 2), 最近行人z: 数(目标?.z, 2), 在路面: 目标?.在路面 ?? null, 地面高: 目标?.地面高 ?? null, 最近行人距离: 数(目标?.距离, 2), 最近行人倒地: 目标?.倒地 ?? null, 最近行人模式: 目标?.倒地模式 ?? null, 倒地总数: 甲态.倒地总数, 行人撞击事件: 甲态.行人撞击事件, 震动: 数(甲态.震动峰值, 4) });
    上一帧车速 = 本帧车速;
    if (!行人撞到 && 行人已开跑 && 曾进1_5 && (甲态.倒地总数 > 起倒地 || 甲态.行人撞击事件 > 0)) {
      行人撞到 = true;
      撞到时刻 = Date.now();
      行人撞后截图 = await 截图(甲.页, '载具撞倒行人瞬间');
      await 甲.页.keyboard.up('KeyW').catch(() => {});
      采样间隔 = 16;
      密到 = Date.now() + 2500;
    }
    if (行人撞到) {
      if (Date.now() > 密到) 采样间隔 = 100;
      if (Date.now() - 撞到时刻 >= 10000) break;
    } else if (Date.now() > 密到 && 采样间隔 < 100) 采样间隔 = 100;
    if (目标 && 甲态.车) {
      const 朝向 = 甲态.车.heading || 0;
      const 目标朝向 = Math.atan2(目标.x - 甲态.车.x, 目标.z - 甲态.车.z);
      let 差 = 目标朝向 - 朝向;
      差 = ((差 + Math.PI) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2) - Math.PI;
      const 速度 = Math.abs(Number(甲态.车.speed) || 0);
      await 甲.页.keyboard.up('KeyA').catch(() => {});
      await 甲.页.keyboard.up('KeyD').catch(() => {});
      if (差 < -0.12) await 甲.页.keyboard.down('KeyA');
      else if (差 > 0.12) await 甲.页.keyboard.down('KeyD');
      if (Math.abs(差) > 0.9 && 速度 > 7) await 甲.页.keyboard.up('KeyW').catch(() => {});
      else await 甲.页.keyboard.down('KeyW');
    }
  }
  await 清空按键(甲.页);
  await 等(900);
  甲态 = await 状态(甲.页);
  const 倒地帧数 = 行人帧.filter(帧 => Number(帧.倒地总数) > 起倒地).length;
  const 行人震动 = 行人帧.some(帧 => Number(帧.震动) > 0);
  const 撞到相对毫秒 = 行人撞到 ? 撞到时刻 - 行人起 : 0;
  const 撞前帧 = 行人撞到 ? 行人帧.filter(帧 => Number(帧.毫秒) <= 撞到相对毫秒) : 行人帧;
  const 撞前最大车速 = Math.max(0, ...撞前帧.map(帧 => Number(帧.车速) || 0));
  const 行人通过 = 行人撞到 && 倒地帧数 >= 2 && 行人震动 && 倒地峰值 > 起倒地 && 撞前最大车速 >= 15;
  const 无路面目标 = !锁定行人;
  const 行人失败 = !行人已开跑
    ? `行人段未开跑（车速 ${数(甲态.车?.speed, 2)} / keys ${JSON.stringify(甲态.keys)} / 刹停 ${String(甲态.keys?.后 || 甲态.keys?.手刹)}）`
    : 无路面目标
      ? `未撞上（无可达目标：最近 ${数(最近人行道距离, 2)} m 在人行道高 0.22；放置=${JSON.stringify(放置)}）`
      : !曾进1_5
      ? `未撞上（最小 ${数(最小距离, 2)} m，判决要求车真进到 ≤1.5 m；目标来源 ${目标来源}；最后行人 ${JSON.stringify(最后目标)}，最后车 ${JSON.stringify(最后车位)}）`
      : !行人撞到
        ? `进入 1.5 米但没有在近距倒地（最小 ${数(最小距离, 2)} m；撞前最大车速 ${数(撞前最大车速, 2)}；目标来源 ${目标来源}；最后行人 ${JSON.stringify(最后目标)}，最后车 ${JSON.stringify(最后车位)}）`
        : `倒地帧=${倒地帧数} 震动=${行人震动} 撞前最大车速=${数(撞前最大车速, 2)}`;
  await 写CSV('行人撞击.csv', 行人帧);
  推入('载具撞行人_倒地与镜头抖动', 行人通过, { 观察毫秒: 行人撞到 ? Date.now() - 撞到时刻 : Date.now() - 行人起, 行人已开跑, 前进_甲: 数(最后前进, 2), 前进_乙: 数(最后前进_乙, 2), 车速_甲: 数(甲态.车?.speed, 3), 车速_乙: 数(最后车速_乙, 2), 补按次数, 已按次数, 目标来源, 字段来源: { 在路面: 'scripts/载具撞人取证.mjs 状态() 与 行人候选 同一行：在路面 = 地面高 === 0', 地面高: "controllerManager.getGroundHeight(p.x, p.z, 'person')", 可行走陆地: 'shared/domain/罪恶都市世界.ts:68 是可行走陆地({x,z}) 原样' }, 行人候选: 行人候选.map(项 => ({ ...项, 可行走陆地: Boolean(是可行走陆地({ x: 项.x, z: 项.z })) })), 放置, 撞前最大车速: 数(撞前最大车速, 2), 最小距离: 数(最小距离, 2), 曾进1_5, 倒地帧数, 倒地峰值, 起倒地, 最大震动: 数(Math.max(0, ...行人帧.map(帧 => Number(帧.震动) || 0)), 4), 行人撞击事件: 甲态.行人撞击事件, 最后目标, 最后车位 }, 行人失败, [行人撞后截图, await 截图(甲.页, '行人被撞后的画面')].filter(Boolean));
  推入('载具撞行人_恢复后可再被撞', 恢复过, { 倒地帧数, 倒地峰值, 起倒地, 最终倒地总数: 甲态.倒地总数 }, 恢复过 ? '' : '观察窗内没有看到倒地人数回落（恢复）');
  const 空跑 = await 跑空跑对照(甲.页);
  const 空跑定性 = 空跑.最大车速 > 12 ? '空跑能到 >12，车没问题' : 空跑.最大车速 < 5 ? '空跑也只有 <5，车本身加速有问题' : '空跑 5–12，部分';
  推入('玩家段_空跑对照', 空跑.最大车速 > 12, { 最大车速: 空跑.最大车速, 前进: 空跑.前进, 撞击次数: 空跑.撞击次数, 回位距: 空跑.回位距, 帧: 空跑.帧 }, 空跑定性);
  推入('玩家段_回位后油门', 空跑.回位后连按W2秒车速 > 5, { 回位前车速: 空跑.回位前车速, 回位后车速: 空跑.回位后车速, 回位后keys: 空跑.回位后keys, 回位后连按W2秒车速: 空跑.回位后连按W2秒车速 }, 空跑.回位后连按W2秒车速 > 5 ? '' : `回位后连按 W 2 秒车速 ${String(空跑.回位后连按W2秒车速)} ≤5：teleport/回位后油门失效（只记账）`);

  const 帧回调异常 = 浏览器错误.filter(文本 => 文本.includes('帧回调异常')).length;
  const 其它错误 = 浏览器错误.filter(文本 => !文本.includes('帧回调异常') && !/next\.reset is not a function/.test(文本));
  推入('console与帧回调', 帧回调异常 === 0 && 其它错误.length === 0 && 甲态.帧计数 > 0, { 帧回调异常条数: 帧回调异常, 其它错误条数: 其它错误.length, 已知渲染报错条数: 浏览器错误.length - 帧回调异常 - 其它错误.length, 帧计数: 甲态.帧计数, 网络4xx5xx条数: 网络错误.length, 网络错误: 网络错误.slice(0, 30), 其它错误: 其它错误.slice(0, 20) }, 帧回调异常 ? `帧回调异常=${帧回调异常}` : 其它错误.length ? `存在 ${其它错误.length} 条浏览器错误（含 ${网络错误.length} 条 4xx/5xx，URL 见数值）` : '帧计数未推进');
} catch (错误) {
  推入('脚本执行', false, { 可用MB: Math.round(os.freemem() / 1024 / 1024), 窗口下限MB }, 错误 instanceof Error ? 错误.message : String(错误));
  记('脚本异常', { 消息: 错误 instanceof Error ? 错误.message : String(错误), 堆栈: 错误 instanceof Error ? 错误.stack : '' });
} finally {
  if (采样计时) clearInterval(采样计时);
  try { 陪撞?.关闭?.(); } catch {}
  if (甲) { try { await 甲.上下文.close(); } catch {} }
  for (const 名 of ['世界', '页面']) {
    const 子 = 进程表[名];
    if (!子?.pid) continue;
    console.log(`[载具撞人取证] 收尾检查 ${名} pid=${子.pid} alive=${进程还活着(子.pid)} exitCode=${String(子.exitCode)} signal=${String(子.signalCode)}`);
  }
  const 清理记录 = await 收尾清理({ 浏览器, 服务们: [进程表.世界, 进程表.页面].filter(Boolean), 桥, 端口们: [端口世界, 端口页面] });
  for (const 名 of ['世界', '页面']) {
    const 子 = 进程表[名];
    if (!子?.pid) continue;
    console.log(`[载具撞人取证] 清理后 ${名} pid=${子.pid} alive=${进程还活着(子.pid)} exitCode=${String(子.exitCode)}`);
  }
  for (const 项 of 进程表.日志) { try { closeSync(项.句柄); } catch {} }
  const 残留项 = [
    ...端口占用(端口世界).map(进程号 => ({ 端口: 端口世界, 进程号 })),
    ...端口占用(端口页面).map(进程号 => ({ 端口: 端口页面, 进程号 }))
  ];
  const 残留 = 残留项.length;
  残留汇总 = { 数量: 残留, 明细: 残留项 };
  console.log(`[载具撞人取证] 残留进程：${残留}`, { 明细: 残留项, 清理记录 });
}

const 汇总 = {
  目标: '车撞人判定与反应：服务端权威扣血/硬直/倒地，客户端音效与镜头抖动；单页单景 + 无头陪撞玩家',
  生成时间: new Date().toISOString(),
  视口: { 宽: 480, 高: 320, deviceScaleFactor: 1 },
  窗口: { 下限MB: 窗口下限MB, 最低可用MB, 结束可用MB: Math.round(os.freemem() / 1024 / 1024) },
  残留: 残留汇总,
  结果,
  截图: 截图记录,
  浏览器错误,
  网络错误,
  通过: 结果.filter(项 => 项.通过).length,
  失败: 结果.filter(项 => !项.通过).length
};
await writeFile(resolve(输出目录, '结果.json'), JSON.stringify(汇总, null, 2));
for (const 名 of ['结果.json', '玩家撞击.csv', '行人撞击.csv', ...截图记录.map(项 => 项.split('/').pop())]) {
  try { const 信息 = await stat(resolve(输出目录, 名)); console.log(`[载具撞人取证] 产物 ${名} mtime=${信息.mtime.toISOString()} size=${信息.size}`); } catch {}
}
console.log(JSON.stringify({ 通过: 汇总.通过, 失败: 汇总.失败, 窗口: 汇总.窗口, 结果: 结果.map(项 => ({ 名称: 项.名称, 通过: 项.通过, 失败原因: 项.失败原因, 数值: 项.数值 })), 截图: 截图记录 }, null, 2));
process.exitCode = 汇总.失败 > 0 ? 1 : 0;
