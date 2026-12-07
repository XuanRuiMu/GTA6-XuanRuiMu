import { chromium } from 'playwright';
import { mkdir, writeFile } from 'node:fs/promises';
import { openSync, closeSync, readFileSync, writeFileSync, existsSync, unlinkSync } from 'node:fs';
import { createConnection } from 'node:net';
import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';
import { spawn, execSync } from 'node:child_process';
import { resolve } from 'node:path';
import { 收尾清理, 检查验收前提 } from './浏览器守则.mjs';
import { 清理旧临时配置目录 } from './浏览器收尸.mjs';

清理旧临时配置目录();
process.env.GTA6_JWT_SECRET ||= 'local-development-secret-change-me-32-bytes-minimum';
process.env.GTA6_ACCOUNT_MODE = 'local';
process.env.GTA6_SQLITE_PATH = resolve('临时文件/街面交通/取证.sqlite');
for (const 后缀 of ['', '-wal', '-shm']) { try { unlinkSync(`${process.env.GTA6_SQLITE_PATH}${后缀}`); } catch {} }

const 引入 = createRequire(import.meta.url);
const 转码入口 = 引入.resolve('tsx/esm/api');
const { tsImport } = await import(pathToFileURL(转码入口).href);
const { 本地账号桥 } = await tsImport(pathToFileURL(resolve('server/persistence/账号桥接.ts')).href, import.meta.url);

const 端口世界 = Number(process.env.GTA6_WORLD_PORT || 8804);
const 端口页面 = Number(process.env.GTA6_DEV_PORT || 5304);
const 地址 = process.env.GTA6_QA_URL || `http://127.0.0.1:${端口页面}/GTA6/`;
const 输出目录 = resolve('临时文件/街面交通/证据');
const 锁路径 = process.env.GTA6_BROWSER_LOCK || 'C:/Users/xuanr/.capy/work/gta6-浏览器.lock';
const 进程表 = { 日志: [] };
const 结果 = [];
const 浏览器错误 = [];
const 网络错误 = [];
const 场景记录 = [];
let 浏览器 = null;
let 锁句柄 = null;

function 记(内容, 细节 = {}) { console.log(`[街面交通取证] ${内容} ${JSON.stringify(细节)}`); }
const 数 = (值, 位 = 3) => (Number.isFinite(Number(值)) ? Number(Number(值).toFixed(位)) : null);
const 等 = 毫秒 => new Promise(完成 => setTimeout(完成, 毫秒));

function 拿锁() {
  execSync('powershell -NoProfile -Command "New-Item -ItemType Directory -Force -Path C:/Users/xuanr/.capy/work | Out-Null"', { stdio: 'ignore', windowsHide: true });
  const 起点 = Date.now();
  while (Date.now() - 起点 < 30 * 60 * 1000) {
    try {
      if (existsSync(锁路径)) {
        const 内 = readFileSync(锁路径, 'utf8');
        const 时刻 = Number(内.split('|')[0]);
        if (Number.isFinite(时刻) && Date.now() - 时刻 > 45 * 60 * 1000) { try { unlinkSync(锁路径); } catch {} }
      }
      锁句柄 = openSync(锁路径, 'wx');
      closeSync(锁句柄);
      writeFileSync(锁路径, `${Date.now()}|街面交通|${process.pid}`);
      return true;
    } catch {
      execSync('powershell -NoProfile -Command "Start-Sleep -Seconds 180"', { stdio: 'ignore', windowsHide: true });
    }
  }
  return false;
}
function 放锁() { try { if (existsSync(锁路径)) unlinkSync(锁路径); } catch {} }

function 端口占用(端口) {
  try {
    const 输出 = execSync('netstat -ano', { encoding: 'utf8', shell: 'cmd.exe', timeout: 20000, windowsHide: true });
    const 列表 = [];
    for (const 行 of 输出.split(String.fromCharCode(10))) {
      const 格 = 行.trim().split(/\s+/);
      if (格.length < 5 || 格[3] !== 'LISTENING') continue;
      if (!格[1].endsWith(`:${端口}`)) continue;
      if (/^\d+$/.test(格[4])) 列表.push(格[4]);
    }
    return [...new Set(列表)];
  } catch { return []; }
}
function 命令行(进程号) {
  try { return execSync(`powershell -NoProfile -Command "(Get-CimInstance Win32_Process -Filter 'ProcessId=${进程号}').CommandLine"`, { encoding: 'utf8' }); } catch { return ''; }
}
function 清理端口(端口) {
  for (const 进程号 of 端口占用(端口)) {
    if (String(进程号) === String(process.pid)) continue;
    if (/世界服务|vite\.js/i.test(命令行(进程号)) && !/和我恋爱吧|lianaiba/i.test(命令行(进程号))) {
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
function 等TCP(端口, 超时毫秒 = 30000) {
  const 起点 = Date.now();
  return new Promise(完成 => {
    const 尝试 = () => {
      if (Date.now() - 起点 >= 超时毫秒) return 完成({ 成: false, 原因: 'TCP 超时' });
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
async function 等页面(超时毫秒 = 60000) {
  const 起点 = Date.now();
  while (Date.now() - 起点 < 超时毫秒) {
    try {
      const 响应 = await fetch(地址, { signal: AbortSignal.timeout(1500) });
      if (响应.ok) return { 成: true, 状态: 响应.status };
    } catch {}
    await 等(400);
  }
  return { 成: false, 原因: '页面未就绪' };
}

async function 启动服务() {
  清理端口(端口世界); 清理端口(端口页面);
  await 等(800);
  const 世界日志 = 开日志('世界服务.log');
  const 页面日志 = 开日志('页面服务.log');
  const 环境 = { ...process.env, GTA6_ACCOUNT_MODE: 'local', GTA6_SQLITE_PATH: process.env.GTA6_SQLITE_PATH, GTA6_JWT_SECRET: process.env.GTA6_JWT_SECRET, PORT: String(端口世界), GTA6_WORLD_PORT: String(端口世界) };
  进程表.世界 = spawn(process.execPath, ['--import', 'tsx', 'server/网络/世界服务.ts'], { stdio: ['ignore', 世界日志, 世界日志], env: 环境 });
  进程表.页面 = spawn(process.execPath, ['node_modules/vite/bin/vite.js', '--host', '127.0.0.1', '--port', String(端口页面), '--strictPort'], { stdio: ['ignore', 页面日志, 页面日志], env: 环境 });
  const [世界, 页面] = await Promise.all([等TCP(端口世界), 等页面()]);
  记('就绪检查', { 世界, 页面, 世界pid: 进程表.世界.pid, 页面pid: 进程表.页面.pid });
  if (!世界.成 || !页面.成) {
    throw new Error(`未就绪：世界=${JSON.stringify(世界)} 页面=${JSON.stringify(页面)} 尾行=${尾行(resolve(输出目录, 世界.成 ? '页面服务.log' : '世界服务.log')).join(' / ')}`);
  }
}

async function 打开页面(票值, 角色) {
  const 上下文 = await 浏览器.newContext({ viewport: { width: 480, height: 320 }, deviceScaleFactor: 1 });
  await 上下文.addInitScript(({ 票值, 角色 }) => {
    localStorage.setItem('leonida.token', 票值);
    localStorage.setItem('leonida.character', 角色);
    localStorage.setItem('leonida.tutorial.enabled', '0');
    localStorage.setItem('leonida.autoLogin', '1');
    localStorage.setItem('leonida.language', 'zh-CN');
    localStorage.setItem('leonida.profile', JSON.stringify({ character: 角色 }));
  }, { 票值, 角色 });
  const 页 = await 上下文.newPage();
  页.on('pageerror', 错 => 浏览器错误.push(`pageerror:${错.message}`));
  页.on('console', 消息 => { if (消息.type() === 'error') 浏览器错误.push(`console:${消息.text().slice(0, 400)}`); });
  页.on('crash', () => 浏览器错误.push('pagecrash'));
  页.on('response', 响应 => { if (响应.status() >= 400) 网络错误.push({ url: 响应.url(), status: 响应.status() }); });
  await 页.goto(地址, { waitUntil: 'domcontentloaded' });
  await 页.waitForFunction(() => document.getElementById('entry-screen')?.classList.contains('hidden') === true, null, { timeout: 180000 });
  await 页.waitForFunction(() => document.getElementById('loading-overlay')?.classList.contains('hidden') === true, null, { timeout: 180000 });
  await 页.evaluate(() => {
    window.__街面事件 = [];
    window.addEventListener('leonida:world-event', 事件 => {
      const 项 = 事件?.detail;
      if (项 && ['vehicle:hit', 'vehicle:impact', 'player:damaged', 'player:died'].includes(项.type)) window.__街面事件.push({ type: 项.type, actorId: 项.actorId, payload: 项.payload, 时刻: performance.now() });
    });
    window.__鸣笛 = [];
    const 音频 = window.__game?.audioSystem;
    if (音频 && typeof 音频.honk === 'function' && !音频.__鸣笛包裹) {
      const 原 = 音频.honk.bind(音频);
      音频.honk = (...参数) => { window.__鸣笛.push({ 时刻: performance.now(), 参数: 参数?.[0] ?? null }); return 原(...参数); };
      音频.__鸣笛包裹 = true;
    }
    window.__街面碰撞 = [];
    const 交通 = window.__game?.trafficSystem;
    if (交通 && typeof 交通.setCollisionListener === 'function') {
      交通.setCollisionListener(事件 => {
        if (事件?.kind !== 'pedestrian') return;
        const 自己 = window.__game?.controllerManager?.getActiveEntity?.();
        const 是玩家 = 事件.a === 自己 || (事件.a?.id && 事件.a.id === '自己');
        window.__街面碰撞.push({ 时间: performance.now(), 速度: Number(事件.speed) || 0, 是玩家: Boolean(是玩家), a类型: 事件.a?.type ?? null, b类型: 事件.b?.type ?? null, x: 事件.x, z: 事件.z });
      });
    }
    window.__帧标记 = { 计数: 0, 起: performance.now() };
    const 循环 = () => { window.__帧标记.计数 += 1; window.__帧标记.止 = performance.now(); requestAnimationFrame(循环); };
    requestAnimationFrame(循环);
  });
  return 页;
}

async function 采样(页) {
  return 页.evaluate(() => {
    const 管理 = window.__game?.controllerManager;
    const 交通 = window.__game?.trafficSystem;
    const 自己 = 管理?.getActiveEntity?.();
    const 世界 = window.__leonidaWorld;
    const 快照自己 = 世界?.快照?.self ?? {};
    const 位置 = 自己?.position ?? 快照自己.position ?? {};
    const 车们 = [];
    for (const v of 交通?.cars ?? []) {
      if (!v.edge) continue;
      const d = Math.hypot(v.x - 位置.x, v.z - 位置.z);
      if (d > 70) continue;
      const fx = Math.sin(v.yaw), fz = Math.cos(v.yaw);
      车们.push({
        序号: v.slot,
        距离: Number(d.toFixed(2)),
        沿: Number(((位置.x - v.x) * fx + (位置.z - v.z) * fz).toFixed(2)),
        横: Number(((位置.z - v.z) * fx - (位置.x - v.x) * fz).toFixed(2)),
        速度: Number((v.speed || 0).toFixed(2)),
        恐慌: Boolean(v.panic),
        警示: Boolean(v.warning),
        绕行: Number((v.evade || 0).toFixed(2)),
        前距: Number.isFinite(v.pAhead) ? Number(v.pAhead.toFixed(2)) : null
      });
    }
    车们.sort((甲, 乙) => 甲.距离 - 乙.距离);
    const 帧 = window.__帧标记 || { 计数: 0, 起: performance.now(), 止: performance.now() };
    return {
      时刻: performance.now(),
      位置: { x: Number(位置.x?.toFixed?.(2) ?? 0), z: Number(位置.z?.toFixed?.(2) ?? 0) },
      血量: 快照自己.health ?? null,
      通缉: 快照自己.wantedLevel ?? null,
      撞击状态: 快照自己.撞击?.状态 ?? null,
      倒地: Boolean(快照自己.撞击?.状态 && 快照自己.撞击.状态 !== '站立'),
      模式: 管理?.activeMode ?? null,
      帧计数: 帧.计数,
      帧秒: Number(((帧.止 - 帧.起) / 1000).toFixed(3)),
      最近车: 车们.slice(0, 6),
      鸣笛数: window.__鸣笛?.length ?? 0,
      碰撞数: window.__街面碰撞?.length ?? 0,
      事件: (window.__街面事件 ?? []).filter(项 => 项.type === 'vehicle:hit').length
    };
  });
}

async function 观察(页, 名称, 毫秒, 备注 = {}) {
  const 帧0 = await 页.evaluate(() => ({ ...(window.__帧标记 || {}) }));
  const 帧首 = 帧0.计数; const 起 = Date.now();
  const 行们 = [];
  while (Date.now() - 起 < 毫秒) {
    const 项 = await 采样(页);
    行们.push(项);
    await 等(150);
  }
  const 帧1 = await 页.evaluate(() => ({ ...(window.__帧标记 || {}) }));
  const 帧数 = 帧1.计数 - 帧首;
  const 秒 = Math.max(0.001, (Date.now() - 起) / 1000);
  const 最小距 = Math.min(...行们.map(项 => (项.最近车[0]?.距离 ?? Infinity)));
  const 最小速 = Math.min(...行们.flatMap(项 => 项.最近车.filter(车 => 车.沿 > -30).map(车 => 车.速度)));
  const 恐慌帧 = 行们.filter(项 => 项.最近车.some(车 => 车.恐慌 && 车.距离 < 40)).length;
  const 刹停帧 = 行们.filter(项 => 项.最近车.some(车 => 车.距离 < 25 && 车.速度 < 0.6)).length;
  const 鸣笛 = (行们.at(-1)?.鸣笛数 ?? 0) - (行们[0]?.鸣笛数 ?? 0);
  const 碰撞 = (行们.at(-1)?.碰撞数 ?? 0) - (行们[0]?.碰撞数 ?? 0);
  const 事件 = (行们.at(-1)?.事件 ?? 0) - (行们[0]?.事件 ?? 0);
  const 血量起点 = 行们[0]?.血量 ?? null;
  const 血量终点 = 行们.at(-1)?.血量 ?? null;
  const 通缉起点 = 行们[0]?.通缉 ?? 0;
  const 通缉终点 = 行们.at(-1)?.通缉 ?? 0;
  const 倒地帧 = 行们.filter(项 => 项.倒地).length;
  const 汇总 = {
    名称,
    备注,
    观察毫秒: 毫秒,
    帧率: Number((帧数 / 秒).toFixed(1)),
    最小车距: Number.isFinite(最小距) ? Number(最小距.toFixed(2)) : null,
    最小车速: Number.isFinite(最小速) ? Number(最小速.toFixed(2)) : null,
    恐慌帧,
    刹停帧,
    鸣笛次数: 鸣笛,
    玩家碰撞次数: 碰撞,
    撞击事件数: 事件,
    血量: { 起点: 血量起点, 终点: 血量终点 },
    通缉: { 起点: 通缉起点, 终点: 通缉终点 },
    倒地帧,
    帧样本: 行们
  };
  场景记录.push(汇总);
  记(名称, { 帧率: 汇总.帧率, 最小车距: 汇总.最小车距, 最小车速: 汇总.最小车速, 恐慌帧, 刹停帧, 鸣笛次数: 鸣笛, 碰撞, 事件, 血量: 汇总.血量, 通缉: 汇总.通缉, 倒地帧 });
  return 汇总;
}

async function 交互探针(页) {
  return 页.evaluate(() => {
    const 交通 = window.__game?.trafficSystem;
    const 管理 = window.__game?.controllerManager;
    const 位置 = 管理?.getActiveEntity?.()?.position ?? {};
    let 最近 = null;
    for (const v of 交通?.cars ?? []) {
      if (!v.edge) continue;
      const d = Math.hypot(v.x - 位置.x, v.z - 位置.z);
      if (!最近 || d < 最近.距离) 最近 = { 序号: v.slot, 距离: Number(d.toFixed(2)), 速度: Number((v.speed || 0).toFixed(2)), x: v.x, z: v.z };
    }
    const 车实体 = (window.__leonidaWorld?.快照?.entities || []).filter(体 => 体.kind === 'vehicle');
    return {
      最近街车: 最近,
      服务器载具数: 车实体.length,
      服务器载具: 车实体.slice(0, 4).map(体 => ({ id: 体.id, x: 体.position?.x, z: 体.position?.z })),
      HUD提示: window.__leonidaWorld?.HUD?.当前世界提示 ?? null
    };
  });
}

async function 连接陪玩(票) {
  const 地址ws = `${地址.replace(/^http/, 'ws').replace(/\/$/, '')}/world`;
  const 连接 = { 快照: null, 事件: [], 错误: [] };
  const 套接字 = new WebSocket(地址ws);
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
  套接字.send(JSON.stringify({ type: 'join', name: '陪玩乙' }));
  let 序号 = 0;
  套接字.addEventListener('message', 事件 => {
    const 消息 = JSON.parse(事件.data);
    if (消息.type === 'snapshot') {
      连接.快照 = 消息;
      for (const 项 of 消息.events || []) 连接.事件.push({ type: 项.type, actorId: 项.actorId, targetId: 项.targetId, payload: 项.payload });
    }
    if (消息.type === 'error') 连接.错误.push(消息.code);
  });
  const 心跳 = setInterval(() => {
    if (套接字.readyState !== WebSocket.OPEN) return;
    套接字.send(JSON.stringify({ type: 'input', sequence: ++序号, clientTime: Date.now(), moveX: 0, moveY: 0, lookX: 0, lookY: 0, actions: [], speed: 0, vehicleMode: 'person', character: 'jason' }));
  }, 50);
  连接.发送 = 文本 => { if (套接字.readyState === WebSocket.OPEN) 套接字.send(文本); };
  连接.关闭 = () => { clearInterval(心跳); try { 套接字.close(); } catch {} };
  return 连接;
}

async function 主流程() {
  await mkdir(输出目录, { recursive: true });
  for (let 试 = 0; ; 试++) {
    try { 检查验收前提(); break; } catch (错) {
      if (试 >= 8) throw 错;
      记('内存不足，等待三分钟后重试', { 试 });
      await 等(180000);
    }
  }
  if (!拿锁()) throw new Error('浏览器锁等待超过 30 分钟');
  await 启动服务();
  const 桥 = 本地账号桥();
  const 甲票源 = '55555555-5555-4555-8555-555555555555';
  const 乙票源 = '66666666-6666-4666-8666-666666666666';
  await 桥.保存存档(甲票源, { version: 1, 位置: { x: -3, y: 0, z: 1.2 } });
  await 桥.保存存档(乙票源, { version: 1, 位置: { x: -3, y: 0, z: 2.0 } });
  const 甲票 = 桥.sign(甲票源, 'LUCIA_D06');
  const 乙票 = 桥.sign(乙票源, 'JASON_D06');

  浏览器 = await chromium.launch({
    executablePath: process.env.GTA6_CHROME_PATH || 'C:/Program Files/Google/Chrome/Application/chrome.exe',
    headless: false,
    args: ['--enable-unsafe-webgpu', '--ignore-gpu-blocklist', '--enable-features=Vulkan', '--no-first-run', '--no-default-browser-check', '--mute-audio']
  });
  const 页 = await 打开页面(甲票, 'lucia');
  await 等(4000);

  await 站到车道(页, 0.4, 500);
  await 观察(页, '路中央黄线站桩十秒', 10000, { 位置: '南北路中轴 (0.4,500)' });
  await 页.screenshot({ path: resolve(输出目录, '路中央十秒.png') }).catch(() => {});

  await 站到车道(页, 4.6, 500);
  await 观察(页, '车道正中站桩十秒', 10000, { 位置: '北向车道中心 (4.6,500)' });
  await 页.screenshot({ path: resolve(输出目录, '车道正中十秒.png') }).catch(() => {});

  await 页.evaluate(() => {
    const 管理 = window.__game?.controllerManager;
    管理?.teleportActiveTo?.(-3, 1.2, 0);
    const 人 = 管理?.getActiveEntity?.();
    if (人) { 人.position.x = -3; 人.position.z = 1.2; 人.position.y = 0; if (人.mesh) 人.mesh.position.copy(人.position); }
    管理?.同步服务器位置?.({ x: -3, y: 0, z: 1.2 }, 0);
  });
  await 等(1200);
  const 乙 = await 连接陪玩(乙票);
  await 等(1500);
  乙.发送(JSON.stringify({ type: 'vehicle:enter', vehicleId: 'car-1', seat: 'driver' }));
  await 等(1500);
  const 乙在座 = 乙.快照?.self?.vehicleId === 'car-1';
  const 抢车前 = await 页.evaluate(() => {
    const 世界 = window.__leonidaWorld;
    const 表 = [];
    try { 世界?.HUD?.世界提示表?.forEach?.(值 => 表.push(值)); } catch {}
    let 候选 = null;
    try { 候选 = 世界?.载具交互候选?.() ?? null; } catch (错) { 候选 = 'ERROR:' + String(错?.message ?? 错); }
    return {
      自己载具: 世界?.快照?.self?.vehicleId ?? null,
      通缉: 世界?.快照?.self?.wantedLevel ?? 0,
      自己位置: 世界?.快照?.self?.position ?? null,
      提示: 世界?.HUD?.当前世界提示 ?? null,
      提示表: 表,
      候选,
      玩家: (世界?.快照?.players || []).map(p => ({ id: p.id, vehicleId: p.vehicleId, seat: p.vehicleSeat }))
    };
  });
  await 页.keyboard.press('KeyE');
  await 等(1800);
  const 抢车后 = await 页.evaluate(() => ({
    自己载具: window.__leonidaWorld?.快照?.self?.vehicleId ?? null,
    座位: window.__leonidaWorld?.快照?.self?.vehicleSeat ?? null,
    通缉: window.__leonidaWorld?.快照?.self?.wantedLevel ?? 0,
    提示: window.__leonidaWorld?.HUD?.当前世界提示 ?? null
  }));
  await 页.screenshot({ path: resolve(输出目录, '抢车后.png') }).catch(() => {});
  const 抢车结论 = {
    名称: '抢车拽司机',
    乙在座,
    抢车前,
    抢车后,
    乙载具: 乙.快照?.self?.vehicleId ?? null,
    乙撞击: 乙.快照?.self?.撞击?.状态 ?? null,
    抢车事件: 乙.事件.filter(项 => 项.type === 'vehicle:carjacked'),
    通过: Boolean(乙在座) && 抢车后.自己载具 === 'car-1' && 抢车后.座位 === 'driver' && 乙.快照?.self?.vehicleId !== 'car-1' && 抢车后.通缉 > 抢车前.通缉
  };
  场景记录.push(抢车结论);
  记('抢车拽司机', 抢车结论);
  乙.关闭();
  await 页.keyboard.press('KeyE');
  await 等(1200);
  const 下车 = await 页.evaluate(() => ({ 自己载具: window.__leonidaWorld?.快照?.self?.vehicleId ?? null, 模式: window.__game?.controllerManager?.activeMode ?? null }));
  场景记录.push({ 名称: '下车', ...下车, 通过: !下车.自己载具 });
  记('下车', 下车);
  return { 抢车结论 };
}

async function 站到车道(页, x, z) {
  await 页.evaluate(({ x, z }) => {
    const 管理 = window.__game?.controllerManager;
    管理?.teleportActiveTo?.(x, z, 0);
    const 人 = 管理?.getActiveEntity?.();
    if (人) { 人.position.x = x; 人.position.z = z; 人.position.y = 0; if (人.mesh) 人.mesh.position.copy(人.position); }
    管理?.同步服务器位置?.({ x, y: 0, z }, 0);
  }, { x, z });
  await 等(1500);
}

let 出错 = null;
try {
  await 主流程();
} catch (错) {
  出错 = 错;
  记('脚本异常', { 消息: 错?.message ?? String(错), 堆栈: 错?.stack ?? '' });
}

try {
  const 清理记录 = await 收尾清理({ 浏览器, 服务们: [进程表.世界, 进程表.页面].filter(Boolean), 桥: null, 端口们: [端口世界, 端口页面] });
  记('清理', 清理记录 ?? {});
} catch (错) { 记('清理失败', { 消息: String(错?.message ?? 错) }); }
for (const 项 of 进程表.日志) { try { closeSync(项.句柄); } catch {} }
放锁();

const 汇总 = {
  时间: new Date().toISOString(),
  分支: execSync('git rev-parse --abbrev-ref HEAD', { encoding: 'utf8' }).trim(),
  提交: execSync('git rev-parse --short HEAD', { encoding: 'utf8' }).trim(),
  场景: 场景记录,
  浏览器错误: 浏览器错误.slice(0, 40),
  网络错误: 网络错误.slice(0, 20),
  异常: 出错 ? String(出错.message ?? 出错) : null
};
await writeFile(resolve(输出目录, '取证结果.json'), JSON.stringify(汇总, null, 2), 'utf8');
记('完成', { 异常: 汇总.异常, 浏览器错误: 浏览器错误.length, 网络错误: 网络错误.length });
process.exit(出错 ? 1 : 0);
