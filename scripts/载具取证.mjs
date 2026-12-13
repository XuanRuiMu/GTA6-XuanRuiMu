import { chromium } from 'playwright';
import { appendFile, mkdir, writeFile } from 'node:fs/promises';
import { existsSync, openSync, readFileSync, rmSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { spawn, execSync } from 'node:child_process';
import { resolve } from 'node:path';
import { 驾驶取证, 找到车辆 } from './载具驾驶取证.mjs';
import { 获取浏览器锁, 浏览器锁路径 } from './实机环境.mjs';
const { tsImport: 载ts } = await import(import.meta.resolve('tsx/esm/api'));
const { 判靠近探针 } = await 载ts(pathToFileURL(resolve('shared/domain/取证判据.ts')).href, import.meta.url);
const { 船只手感_待校准, 推算滑行距离 } = await 载ts(pathToFileURL(resolve('shared/domain/船只手感.ts')).href, import.meta.url);

const 端口世界 = Number(process.env.GTA6_WORLD_PORT || 8789);
const 端口页面 = Number(process.env.GTA6_DEV_PORT || 5177);
const 地址 = `http://127.0.0.1:${端口页面}/`;
const 输出目录 = resolve('临时文件/载具取证');
const 驾驶证据目录 = resolve(process.env.GTA6_取证目录 || 输出目录);
const 进程表 = {};
const 结果 = [];
const 服务端原文 = new Map();
let 浏览器 = null;
let 浏览器锁 = null;
let 图序 = 0;
const 甲票源 = '11111111-1111-4111-8111-111111111111';
const 乙票源 = '22222222-2222-4222-8222-222222222222';

process.env.GTA6_JWT_SECRET ||= 'local-development-secret-change-me-32-bytes-minimum';
process.env.GTA6_ACCOUNT_MODE = 'local';
process.env.GTA6_SQLITE_PATH = resolve('临时文件/载具取证/取证.sqlite');

function 记(内容, 细节 = {}) {
  console.log(`[载具取证] ${内容} ${JSON.stringify(细节)}`);
}

function 端口占用(端口) {
  try {
    const 输出 = execSync(`netstat -ano | findstr ":${端口} .*LISTENING"`, { encoding: 'utf8', shell: 'cmd.exe' });
    return [...new Set(输出.split('\n').map(行 => 行.trim().split(/\s+/).pop()).filter(值 => /^\d+$/.test(值)))];
  } catch { return []; }
}

function 命令行(进程号) {
  try { return execSync(`powershell -NoProfile -Command "(Get-CimInstance Win32_Process -Filter 'ProcessId=${进程号}').CommandLine"`, { encoding: 'utf8' }); } catch { return ''; }
}

function 清理端口(端口) {
  for (const 进程号 of 端口占用(端口)) {
    if (String(进程号) === String(process.pid)) continue;
    const 属本项目 = /GTA6%E5%86%85%E6%B5%8B%E7%89%88|GTA6内测版|世界服务|vite\.js|载具取证/i.test(命令行(进程号)) && !/和我恋爱吧|lianaiba/i.test(命令行(进程号));
    if (属本项目) { try { execSync(`taskkill /PID ${进程号} /T /F`, { stdio: 'ignore', shell: 'cmd.exe' }); } catch {} }
  }
}

async function 启动服务() {
  清理端口(端口世界);
  清理端口(端口页面);
  await new Promise(完成 => setTimeout(完成, 900));
  let 清档 = false;
  for (let 次 = 0; 次 < 30 && !清档; 次++) {
    for (const 后缀 of ['', '-shm', '-wal']) {
      try { rmSync(`${process.env.GTA6_SQLITE_PATH}${后缀}`, { force: true }); } catch {}
    }
    清档 = !existsSync(process.env.GTA6_SQLITE_PATH);
    if (!清档) await new Promise(完成 => setTimeout(完成, 500));
  }
  if (!清档) process.env.GTA6_SQLITE_PATH = resolve(输出目录, `取证-${Date.now()}.sqlite`);
  记('清理存档', { 成功: 清档, 路径: process.env.GTA6_SQLITE_PATH });
  const 环境 = { ...process.env, GTA6_ACCOUNT_MODE: 'local', GTA6_SQLITE_PATH: process.env.GTA6_SQLITE_PATH, GTA6_JWT_SECRET: process.env.GTA6_JWT_SECRET, GTA6_MOVE_PROBE: process.env.GTA6_MOVE_PROBE || 甲票源, PORT: String(端口世界), GTA6_WORLD_PORT: String(端口世界), GTA6_DEV_PORT: String(端口页面) };
  await mkdir(输出目录, { recursive: true });
  const 世界日志 = openSync(resolve(输出目录, '服务.log'), 'w');
  进程表.世界 = spawn(process.execPath, ['--import', 'tsx', 'server/网络/世界服务.ts'], { stdio: ['ignore', 世界日志, 世界日志], env: 环境 });
  进程表.页面 = spawn(process.execPath, ['node_modules/vite/bin/vite.js', '--config', 'scripts/载具取证.vite.config.mjs', '--port', String(端口页面), '--strictPort'], { stdio: 'ignore', env: 环境 });
  for (let 次数 = 0; 次数 < 150; 次数++) {
    await new Promise(完成 => setTimeout(完成, 500));
    try {
      const 页面 = await fetch(地址, { signal: AbortSignal.timeout(1200) });
      if (页面.ok) { 记('服务就绪'); return; }
    } catch {}
  }
  throw new Error('取证服务启动失败');
}

async function 建立页面(票, 角色, 标签) {
  const 视口 = String(process.env.GTA6_VIEWPORT || '1280x720').split('x').map(Number);
  const 上下文 = await 浏览器.newContext({ viewport: { width: 视口[0] || 1280, height: 视口[1] || 720 }, deviceScaleFactor: Number(process.env.GTA6_SCALE || 1) });
  await 上下文.addInitScript(({ 票值, 角色值 }) => {
    localStorage.setItem('leonida.token', 票值);
    localStorage.setItem('leonida.character', 角色值);
    localStorage.setItem('leonida.tutorial.enabled', '0');
    localStorage.setItem('leonida.autoLogin', '1');
    localStorage.setItem('leonida.profile', JSON.stringify({ character: 角色值 }));
  }, { 票值: 票, 角色值: 角色 });
  const 页 = await 上下文.newPage();
  const 错误 = [];
  页.on('pageerror', 错 => 错误.push(`pageerror:${错.message}`));
  页.on('console', 消息 => { if (消息.type() === 'error') 错误.push(`console:${消息.text()}`); });
  const 帧列 = [];
  服务端原文.set(标签, 帧列);
  页.on('websocket', 套接 => {
    套接.on('framereceived', 帧 => {
      if (typeof 帧.payload !== 'string') return;
      帧列.push(帧.payload);
      if (帧列.length > 4000) 帧列.shift();
    });
  });
  const 就绪判断 = () => document.getElementById('entry-screen')?.classList.contains('hidden') === true && window.__leonidaWorld?.快照?.self;
  let 就绪 = false;
  for (let 尝试 = 0; 尝试 < 2 && !就绪; 尝试++) {
    await 页.goto(地址, { waitUntil: 'domcontentloaded' });
    try { await 页.waitForFunction(就绪判断, null, { timeout: 180000 }); 就绪 = true; } catch {
      await 页.waitForTimeout(1500);
      const 详情 = await 页.evaluate(() => ({ 加载层: document.getElementById('loading-overlay')?.className, 入口层: document.getElementById('entry-screen')?.className, 阶段: document.getElementById('loading-stage')?.textContent || '', 进度: document.getElementById('loading-progress')?.textContent || '' }));
      记('页面未就绪', { 标签, 尝试, 详情 });
      await 页.screenshot({ path: `${输出目录}/未就绪-${标签}-${尝试}.png` });
    }
  }
  if (!就绪) throw new Error(`页面未就绪 ${标签}`);
  await 页.evaluate(() => window.__leonidaWorld?.设置暂停(true));
  return { 上下文, 页, 错误, 标签 };
}

function 取帧(标签, 类型) {
  return (服务端原文.get(标签) || []).map(文 => { try { return JSON.parse(文); } catch { return null; } }).filter(值 => 值 && (!类型 || 值.type === 类型));
}

function 末快照(标签) {
  const 列 = 取帧(标签, 'snapshot');
  return 列.length ? 列[列.length - 1] : null;
}

async function 状态(页) {
  return 页.evaluate(() => {
    const 快 = window.__leonidaWorld?.快照;
    const 自 = 快?.self || {};
    const 管理 = window.__game?.controllerManager;
    const 位 = 管理?.getActiveEntity?.()?.position;
    return {
      自己: { id: 自.id, position: 自.position ? { ...自.position } : null, vehicleId: 自.vehicleId ?? null, vehicleSeat: 自.vehicleSeat ?? null, 本地模式: 自.本地模式 ?? null },
      玩家: (快?.players || []).map(人 => ({ id: 人.id, position: 人.position ? { ...人.position } : null, vehicleId: 人.vehicleId ?? null, vehicleSeat: 人.vehicleSeat ?? null, 本地模式: 人.本地模式 ?? null })),
      实体: (快?.entities || []).filter(体 => 体.kind === 'vehicle').map(体 => ({ id: 体.id, variant: 体.variant, position: 体.position ? { ...体.position } : null, seats: 体.seats })),
      游戏状态: document.body.dataset.gameState || null,
      高度读数: document.getElementById('flight-altitude-value')?.textContent ?? null,
      高度带隐藏: document.getElementById('radar-altitude')?.classList.contains('hidden') ?? null,
      坐标文本: document.getElementById('player-coordinates')?.textContent ?? null,
      提示: document.getElementById('game-toast')?.textContent ?? null,
      控制模式: 管理?.activeMode ?? null,
      控制位置: 位 ? { x: 位.x, y: 位.y, z: 位.z } : null
    };
  });
}

async function 等条件(页, 判断, 毫秒 = 15000) {
  const 起 = Date.now();
  let 末 = await 状态(页);
  while (Date.now() - 起 < 毫秒) {
    if (判断(末)) return 末;
    await 页.waitForTimeout(180);
    末 = await 状态(页);
  }
  return 末;
}

async function 截图(页, 名称) {
  const 文件 = `${输出目录}/${String(++图序).padStart(2, '0')}-${名称}.png`;
  await 页.screenshot({ path: 文件 });
  return 文件.replaceAll('\\', '/');
}

async function 原始发送(页, 报文) {
  return 页.evaluate(值 => {
    const 套接 = window.__leonidaWorld?.socket;
    if (!套接 || 套接.readyState !== WebSocket.OPEN) return false;
    套接.send(JSON.stringify(值));
    return true;
  }, 报文);
}

async function 发输入(页, 序号, 配置) {
  return 原始发送(页, { type: 'input', sequence: 序号, clientTime: Date.now(), moveX: 配置.横 ?? 0, moveY: 配置.纵 ?? 0, lookX: 0, lookY: 0, actions: [], speed: 配置.速度 ?? 0, vehicleMode: 配置.模式, ...(配置.垂直 === undefined ? {} : { vertical: 配置.垂直 }), character: 配置.角色 ?? 'lucia' });
}

async function 发送取证(页, 标签, 报文, 等待 = 1200) {
  const 起 = (服务端原文.get(标签) || []).length;
  const 已发 = await 原始发送(页, 报文);
  await 页.waitForTimeout(等待);
  const 新帧 = (服务端原文.get(标签) || []).slice(起).map(文 => { try { return JSON.parse(文); } catch { return null; } });
  return { 已发, 报文, 非快照: 新帧.filter(帧 => 帧 && 帧.type !== 'snapshot' && 帧.type !== 'event').slice(0, 6), 快照: 新帧.filter(帧 => 帧 && 帧.type === 'snapshot').slice(-1)[0] || null };
}

export const 无进展超时 = Object.freeze({
  默认秒: 8,
  最小秒: 3,
  最大秒: 60,
  位移阈值米: 0.5,
  距离改善阈值米: 0.1,
  状态读取超时毫秒: 8000,
  日志间隔毫秒: 2000
});

export function 归一无进展秒(值) {
  const 数 = Number(值);
  if (!Number.isFinite(数)) return 无进展超时.默认秒;
  return Math.min(无进展超时.最大秒, Math.max(无进展超时.最小秒, 数));
}

async function 限时(承诺, 毫秒, 说明) {
  let 定时 = null;
  const 超时 = new Promise((_, 拒) => { 定时 = setTimeout(() => 拒(new Error(说明)), 毫秒); });
  try { return await Promise.race([承诺, 超时]); } finally { clearTimeout(定时); }
}

export async function 追踪(页, 序号, 目标, 模式, 停止, 最大速度, 毫秒 = null, 选项 = {}) {
  const 无进展秒 = 归一无进展秒(选项.无进展秒数);
  const 段名 = String(选项.段名 ?? '未命名').replace(/[\\/:*?"<>|\s]+/g, '_');
  const 日志文件 = `${输出目录}/追踪-${段名}.log`;
  const 诊断文件 = `${输出目录}/追踪-${段名}-诊断.json`;
  await mkdir(输出目录, { recursive: true });
  await writeFile(日志文件, '', 'utf8');
  const 打日志 = 文本 => appendFile(日志文件, `${new Date().toISOString()} ${文本}\n`, 'utf8');

  const 起 = Date.now();
  let 末 = { 自己: { position: null }, 控制位置: null, 游戏状态: null, 提示: null };
  let 首读错误 = null;
  try { 末 = await 限时(状态(页), 无进展超时.状态读取超时毫秒, '状态读取超时'); } catch (错误) { 首读错误 = 错误 instanceof Error ? 错误.message : String(错误); }
  let 步 = 0;
  let 帧 = 0;
  const 原点 = 末.自己.position;
  const 首距 = 原点 ? Math.hypot(目标.x - 原点.x, 目标.z - 原点.z) : 0;
  const 预算 = 毫秒 ?? Math.min(300000, Math.max(60000, Math.ceil((首距 / 1.2) * 1000)));
  let 最近距离 = 首距;
  let 最近改善 = 起;
  let 上次日志 = 0;
  const 位置样本 = 原点 ? [{ 时: 起, x: 原点.x, z: 原点.z, 控x: 末.控制位置?.x ?? null, 控z: 末.控制位置?.z ?? null }] : [];

  await 打日志(`开始 段=${段名} 模式=${模式} 目标=${JSON.stringify(目标)} 停止半径=${停止} 最大速度=${最大速度} 无进展秒=${无进展秒} 预算毫秒=${预算} 首距=${Number(首距.toFixed(2))}`);
  记(`追踪开始 ${段名}`, { 目标, 无进展秒, 预算, 日志文件 });

  const 写诊断 = async (触发, 细节) => {
    const 圆 = 值 => (值 === null || 值 === undefined || !Number.isFinite(Number(值)) ? null : Number(Number(值).toFixed(3)));
    const 诊断 = {
      段名,
      卡死: true,
      触发,
      无进展秒数: 无进展秒,
      停滞秒: 细节.停滞秒 ?? null,
      窗位移米: 圆(细节.窗位移),
      控制窗位移米: 圆(细节.控制窗位移),
      被夹持: 细节.被夹持 === true,
      位置: 细节.位置 ?? null,
      目标,
      距离米: 圆(细节.距离),
      最近距离米: 圆(最近距离),
      速度: 圆(细节.速度),
      模式,
      本地模式: 末?.自己?.本地模式 ?? null,
      游戏状态: 末?.游戏状态 ?? null,
      提示: 末?.提示 ?? null,
      控制位置: 末?.控制位置 ?? null,
      步,
      帧,
      已用毫秒: Date.now() - 起,
      预算毫秒: 预算,
      错误: 细节.错误 ?? null,
      日志文件,
      诊断文件
    };
    await writeFile(诊断文件, JSON.stringify(诊断, null, 2), 'utf8');
    await 打日志(`判定卡死 触发=${触发} 位置=${JSON.stringify(诊断.位置)} 距离=${String(诊断.距离米)} 窗位移=${String(诊断.窗位移米)} 控制窗位移=${String(诊断.控制窗位移米)} 被夹持=${诊断.被夹持} 停滞秒=${String(诊断.停滞秒)} 步=${步}`);
    记(`追踪卡死 ${段名}`, { 触发, 位置: 诊断.位置, 距离: 诊断.距离米, 被夹持: 诊断.被夹持, 诊断文件 });
    return { 到达: false, 卡死: true, 距离: 诊断.距离米, 步, 帧, 诊断, 诊断文件, 日志: 日志文件, 末 };
  };

  if (首读错误) return 写诊断('状态读取超时', { 停滞秒: 0, 窗位移: null, 控制窗位移: null, 被夹持: false, 距离: null, 位置: null, 速度: null, 错误: 首读错误 });

  while (Date.now() - 起 < 预算) {
    const 自 = 末.自己.position;
    if (!自) break;
    const 差x = 目标.x - 自.x;
    const 差z = 目标.z - 自.z;
    const 距离 = Math.hypot(差x, 差z);
    if (距离 <= 停止) {
      await 打日志(`到达 距离=${Number(距离.toFixed(2))} 步=${步} 已用毫秒=${Date.now() - 起}`);
      return { 到达: true, 卡死: false, 距离: Number(距离.toFixed(2)), 步, 帧, 诊断: null, 诊断文件: null, 日志: 日志文件 };
    }
    const 速度 = Math.min(最大速度, Math.max(3, 距离 * 3));
    const 现在 = Date.now();
    位置样本.push({ 时: 现在, x: 自.x, z: 自.z, 控x: 末.控制位置?.x ?? null, 控z: 末.控制位置?.z ?? null });
    while (位置样本.length > 1 && 现在 - 位置样本[1].时 > (无进展秒 + 2) * 1000) 位置样本.shift();
    const 窗基 = 位置样本.find(样 => 现在 - 样.时 >= 无进展秒 * 1000);
    const 窗位移 = 窗基 ? Math.hypot(自.x - 窗基.x, 自.z - 窗基.z) : null;
    const 控制窗位移 = 窗基 && 窗基.控x !== null && 末.控制位置 ? Math.hypot(末.控制位置.x - 窗基.控x, 末.控制位置.z - 窗基.控z) : null;
    const 停滞秒 = 窗基 ? Number(((现在 - 窗基.时) / 1000).toFixed(2)) : 0;
    if (距离 < 最近距离 - 无进展超时.距离改善阈值米) { 最近距离 = 距离; 最近改善 = 现在; }
    const 改善距今毫秒 = 现在 - 最近改善;
    const 改善距今秒 = Number((改善距今毫秒 / 1000).toFixed(2));
    const 被夹持 = 窗位移 !== null && 窗位移 < 无进展超时.位移阈值米 && 控制窗位移 !== null && 控制窗位移 >= 无进展超时.位移阈值米;

    if (现在 - 上次日志 >= 无进展超时.日志间隔毫秒) {
      上次日志 = 现在;
      await 打日志(`步=${步} 距离=${Number(距离.toFixed(2))} 最近距离=${Number(最近距离.toFixed(2))} 改善距今=${改善距今秒}s 窗位移=${窗位移 === null ? 'null' : 窗位移.toFixed(2)} 控制窗位移=${控制窗位移 === null ? 'null' : 控制窗位移.toFixed(2)} 速度=${Number(速度.toFixed(2))} 位置=(${自.x.toFixed(2)},${Number(自.y ?? 0).toFixed(2)},${自.z.toFixed(2)}) 目标=(${目标.x},${目标.z}) 本地模式=${String(末.自己.本地模式 ?? '')} 夹持=${被夹持} 已用=${((现在 - 起) / 1000).toFixed(1)}s`);
    }

    if (窗位移 !== null && 窗位移 < 无进展超时.位移阈值米) return 写诊断('位移停滞', { 停滞秒, 窗位移, 控制窗位移, 被夹持, 距离, 位置: { ...自 }, 速度 });
    if (改善距今毫秒 >= 无进展秒 * 1000) return 写诊断('距离不再缩小', { 停滞秒, 窗位移, 控制窗位移, 被夹持, 距离, 位置: { ...自 }, 速度 });

    try {
      await 限时(发输入(页, 序号 + 帧, { 横: 差x / 距离, 纵: 差z / 距离, 速度, 模式 }), 无进展超时.状态读取超时毫秒, '发输入超时');
    } catch (错误) {
      return 写诊断('发输入超时', { 停滞秒, 窗位移, 控制窗位移, 被夹持, 距离, 位置: { ...自 }, 速度, 错误: 错误 instanceof Error ? 错误.message : String(错误) });
    }
    帧 += 1;
    步 += 1;
    await 页.waitForTimeout(60);
    try {
      末 = await 限时(状态(页), 无进展超时.状态读取超时毫秒, '状态读取超时');
    } catch (错误) {
      return 写诊断('状态读取超时', { 停滞秒, 窗位移, 控制窗位移, 被夹持, 距离, 位置: { ...自 }, 速度, 错误: 错误 instanceof Error ? 错误.message : String(错误) });
    }
  }
  const 自 = 末.自己.position;
  const 末端距离 = 自 ? Number(Math.hypot(目标.x - 自.x, 目标.z - 自.z).toFixed(2)) : null;
  await 打日志(`预算耗尽 距离=${String(末端距离)} 步=${步} 已用毫秒=${Date.now() - 起}`);
  return { 到达: false, 卡死: false, 距离: 末端距离, 步, 帧, 诊断: null, 诊断文件: null, 预算毫秒: 预算, 首距: Number(首距.toFixed(2)), 日志: 日志文件, 末 };
}

export class 追踪卡死 extends Error {
  constructor(段, 结果) {
    super(`追踪卡死：${段}`);
    this.段 = 段;
    this.诊断 = 结果?.诊断 ?? null;
    this.距离 = 结果?.距离 ?? null;
    this.日志 = 结果?.日志 ?? null;
  }
}

async function 降落重试(页, 目的地, 判据, 毫秒 = 24000) {
  for (let 次 = 0; 次 < 3; 次++) {
    await 降落(页, 目的地);
    const 到 = await 等条件(页, 判据, Math.min(9000, 毫秒));
    if (判据(到)) return 到;
  }
  return 状态(页);
}

async function 降落(页, 目的地) {
  try {
    await 页.waitForFunction(() => window.__leonidaWorld?.socket?.readyState === 1, null, { timeout: 8000 });
  } catch {
    return { 失败: '世界套接字未连上', 目的地 };
  }
  return 页.evaluate(值 => {
    window.dispatchEvent(new CustomEvent('leonida:teleport-request', { detail: 值 }));
    return true;
  }, 目的地).catch(错误 => ({ 失败: 错误 instanceof Error ? 错误.message : String(错误) }));
}

async function 停稳(页, 序号) {
  for (let 帧 = 0; 帧 < 3; 帧++) {
    await 发输入(页, 序号.值++, { 横: 0, 纵: 0, 速度: 0, 模式: 'swim' });
    await 页.waitForTimeout(120);
  }
  await 页.waitForTimeout(900);
  const 状态快照 = await 状态(页);
  return 状态快照;
}

async function 同步高度(页, 开启) {
  await 页.evaluate(值 => {
    if (window.__取证高度定时器) { clearInterval(window.__取证高度定时器); window.__取证高度定时器 = null; }
    if (!值) return;
    window.__取证高度定时器 = setInterval(() => {
      const 位 = window.__leonidaWorld?.快照?.self?.position;
      if (位) window.__game?.controllerManager?.同步服务器高度?.(位.y);
    }, 66);
  }, 开启);
}

async function 主流程() {
  const { tsImport } = await import(import.meta.resolve('tsx/esm/api'));
  const { 本地账号桥 } = await tsImport(pathToFileURL(resolve('server/persistence/账号桥接.ts')).href, import.meta.url);
  const 桥 = 本地账号桥();
  const 甲票 = 桥.sign(甲票源, 'LUCIA_D04');
  const 乙票 = 桥.sign(乙票源, 'JASON_D04');
  try {
    await mkdir(输出目录, { recursive: true });
    await mkdir(驾驶证据目录, { recursive: true });
    浏览器锁 = 获取浏览器锁('载具取证');
    await 启动服务();
    浏览器 = await chromium.launch({ executablePath: process.env.GTA6_CHROME_PATH || 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: false, args: ['--enable-unsafe-webgpu', '--ignore-gpu-blocklist', '--enable-features=Vulkan', '--no-first-run', '--no-default-browser-check', '--mute-audio'] });
    const 甲 = await 建立页面(甲票, 'lucia', '甲');
    let 乙 = null;
    记('甲页就绪');

    const 序甲 = { 值: 600000 };
    const 序乙 = { 值: 700000 };
    let 初 = await 状态(甲.页);
    if (初.自己.vehicleId) {
      await 发送取证(甲.页, '甲', { type: 'vehicle:exit' }, 1500);
      初 = await 等条件(甲.页, 值 => 值.自己.vehicleId === null, 8000);
      记('强制离车', { 车辆: 初.自己.vehicleId ?? null, 位置: 初.自己.position ?? null });
    }
    let 船 = 初.实体.find(体 => 体.variant === 'boat') || null;
    let 机 = 初.实体.find(体 => 体.variant === 'helicopter') || null;
    const 船落 = 船 ? null : await 降落重试(甲.页, 'haibin', 值 => Math.abs((值.自己.position?.x ?? 0) + 1858.3) < 8);
    if (!船) { await 甲.页.waitForTimeout(600); 船 = (await 状态(甲.页)).实体.find(体 => 体.variant === 'boat') || null; }
    const 机落 = 机 ? null : await 降落重试(甲.页, 'helipad', 值 => Math.hypot((值.自己.position?.x ?? 0) + 310.3, (值.自己.position?.z ?? 0) - 477) < 14);
    if (!机) { await 甲.页.waitForTimeout(600); 机 = (await 状态(甲.页)).实体.find(体 => 体.variant === 'helicopter') || null; }
    结果.push({ 名称: '快照实体', 通过: Boolean(船 && 机), 证据: { 快照来源: '服务端 snapshot.entities（载具按同步半径下发：陆地 150 m、船只 600 m，因此先传送再读）', 船, 机, 船落, 机落, 传送后坐标: (await 状态(甲.页)).自己.position ?? null }, 失败原因: 船 && 机 ? '' : `快照缺少 ${船 ? '' : 'boat '}${机 ? '' : 'helicopter'}`.trim() });
    记('实体来自快照', { 船: 船?.id, 机: 机?.id, 船落, 机落 });

    let 车快照 = 初.实体.find(体 => 体.variant === 'taxi') ?? null;
    let 找车 = null;
    if (!车快照) {
      await 降落(甲.页, 'shizhongxin');
      await 等条件(甲.页, 值 => Math.abs((值.自己.position?.z ?? 0) - 480) < 4, 25000);
      找车 = await 找到车辆({ 页: 甲.页, 原始发送, 序号: 序甲, 车辆类型: 'taxi' });
      记('找车', { 车: 找车.车辆?.id ?? null, 步: 找车.步, 距: 找车.距 ?? null, 段: 找车.段 ?? 找车.原因 ?? null });
      车快照 = 找车.车辆;
    }
    const 驾驶项 = await 驾驶取证({ 页: 甲.页, 车: 车快照, 证据目录: 驾驶证据目录, 记, 原始发送, 序号: 序甲, 等条件 });
    结果.push(...驾驶项);
    if (process.env.GTA6_DRIVE_PROBE === '1') {
      await writeFile(`${输出目录}/探测.json`, JSON.stringify(结果, null, 2), 'utf8');
      console.log(JSON.stringify(结果, null, 2));
      throw new Error('PROBE_DONE');
    }

    let 项快艇 = { 名称: '快艇', 通过: false, 证据: {}, 失败原因: '' };
    if (!船) {
      项快艇.失败原因 = '服务端快照内无 boat 实体';
    } else {
       await 降落(甲.页, 'haibin');
      await 等条件(甲.页, 值 => Math.abs((值.自己.position?.x ?? 0) + 1858.3) < 8, 20000);
      const 追踪结果 = await 追踪(甲.页, 序甲.值, { x: 船.position.x, z: 船.position.z }, 'swim', 1.9, 40, null, { 段名: '快艇' });
      序甲.值 += (追踪结果.帧 ?? 追踪结果.步) + 2;
      if (追踪结果.卡死) {
        项快艇 = { 名称: '快艇', 通过: false, 证据: { 追踪诊断: 追踪结果.诊断, 追踪日志: 追踪结果.日志 }, 失败原因: `追踪卡死（${追踪结果.诊断.触发}）：距船 ${String(追踪结果.距离)} 米，位置 ${JSON.stringify(追踪结果.诊断.位置)}` };
      } else {
        const 停稳甲 = await 停稳(甲.页, 序甲);
        const 上船前状态 = 停稳甲;
        const 图1 = await 截图(甲.页, '快艇-1-上船前');
        const 上船记录 = await 发送取证(甲.页, '甲', { type: 'vehicle:enter', vehicleId: 船.id, seat: 'driver' }, 1500);
        const 上船 = await 等条件(甲.页, 值 => 值.自己.vehicleId === 船.id, 12000);
        if (上船.自己.vehicleId !== 船.id) {
          项快艇 = { 名称: '快艇', 通过: false, 证据: { 截图: [图1], 追踪: { 到达: 追踪结果.到达, 距离: 追踪结果.距离, 步: 追踪结果.步, 卡死: 追踪结果.卡死 ?? false, 诊断: 追踪结果.诊断 ?? null }, 上船前: 上船前状态.自己, 报文: 上船记录.报文, 服务端响应: 上船记录.非快照 }, 失败原因: `vehicle:enter 被拒，self.vehicleId=${String(上船.自己.vehicleId)}，距船 ${String(追踪结果.距离)}` };
        } else {
          const 起位 = 上船.自己.position;
          const 起船 = (上船.实体.find(体 => 体.id === 船.id) || {}).position;
          await 发输入(甲.页, 序甲.值++, { 横: -1, 纵: 0, 速度: 18, 模式: 'boat' });
          await 甲.页.waitForTimeout(6000);
          const 航行 = await 状态(甲.页);
          const 图2 = await 截图(甲.页, '快艇-2-航行中');
          const 末船 = (航行.实体.find(体 => 体.id === 船.id) || {}).position;
          const 船位移 = 起船 && 末船 ? Math.hypot(末船.x - 起船.x, 末船.z - 起船.z) : 0;
          const 人位移 = 起位 && 航行.自己.position ? Math.hypot(航行.自己.position.x - 起位.x, 航行.自己.position.z - 起位.z) : 0;
          await 甲.页.evaluate(() => window.__leonidaWorld?.发送('vehicle:exit'));
          const 下船 = await 等条件(甲.页, 值 => 值.自己.vehicleId === null, 12000);
          const 图3 = await 截图(甲.页, '快艇-3-下船后');
          const 滑行下限 = 推算滑行距离() * 0.8;
          const 通过 = 追踪结果.到达 && 船位移 >= 滑行下限 && 船位移 <= 船只手感_待校准.最高速度 * 6 + 1 && 航行.自己.本地模式 === 'boat' && 航行.游戏状态 === 'driving' && 下船.自己.vehicleId === null && 下船.自己.本地模式 !== 'boat';
          项快艇 = {
            名称: '快艇',
            通过,
            证据: {
              实体ID: 船.id,
              截图: [图1, 图2, 图3],
              抵达船位: { 到达: 追踪结果.到达, 距离: 追踪结果.距离, 步: 追踪结果.步, 卡死: 追踪结果.卡死 ?? false },
              上船模式: 上船.自己.本地模式,
              航行模式: 航行.自己.本地模式,
              HUD游戏状态: 航行.游戏状态,
              HUD交互文本: 航行.提示,
              坐标文本: 航行.坐标文本,
              快艇位移: Number(船位移.toFixed(2)),
              位移口径: `单次油门后按船只手感滑行：阻力 ${船只手感_待校准.阻力每秒}/s、上限 ${船只手感_待校准.最高速度} m/s，六秒滑行理论 ${Number(推算滑行距离().toFixed(1))} 米，判据取八成以上且不超过全速上限`,
              玩家位移: Number(人位移.toFixed(2)),
              起点: 起船,
              终点: 末船,
              下船模式: 下船.自己.本地模式,
              下船位置: 下船.自己.position
            },
            失败原因: 通过 ? '' : `船位移=${船位移.toFixed(2)} 模式=${String(航行.自己.本地模式)} HUD=${String(航行.游戏状态)} 下船=${String(下船.自己.本地模式)}`
          };
        }
      }
    }
    结果.push(项快艇);
    记('快艇', { 通过: 项快艇.通过, 原因: 项快艇.失败原因 });

    乙 = await 建立页面(乙票, 'jason', '乙');
    记('双页就绪');
    let 项机 = { 名称: '直升机', 通过: false, 证据: {}, 失败原因: '' };
    if (!机) {
      项机.失败原因 = '服务端快照内无 helicopter 实体';
    } else {
      const 停机 = await 降落重试(乙.页, 'helipad', 值 => Math.abs((值.自己.position?.x ?? 0) + 310.3) < 3 && Math.abs((值.自己.position?.z ?? 0) - 477) < 3);
      const 图前 = await 截图(乙.页, '直升机-1-上机前');
      const 登机记录 = await 发送取证(乙.页, '乙', { type: 'vehicle:enter', vehicleId: 机.id, seat: 'driver' }, 1500);
      const 登机 = await 等条件(乙.页, 值 => 值.自己.vehicleId === 机.id, 12000);
      if (登机.自己.vehicleId !== 机.id) {
        项机 = { 名称: '直升机', 通过: false, 证据: { 截图: [图前], 停机坪: 停机.自己.position, 报文: 登机记录.报文, 服务端响应: 登机记录.非快照 }, 失败原因: `vehicle:enter 被拒，self.vehicleId=${String(登机.自己.vehicleId)}` };
      } else {
        await 同步高度(乙.页, true);
        for (let 步 = 0; 步 < 240; 步++) {
          const 当前 = await 状态(乙.页);
          if ((当前.自己.position?.y ?? 0) >= 130) break;
          await 发输入(乙.页, 序乙.值++, { 模式: 'helicopter', 垂直: 1, 速度: 0, 角色: 'jason' });
          await 乙.页.waitForTimeout(120);
        }
        await 等条件(乙.页, 值 => (值.自己.position?.y ?? 0) >= 130, 30000);
        await 乙.页.waitForTimeout(500);
        const 读数 = await 状态(乙.页);
        const 图飞 = await 截图(乙.页, '直升机-2-飞行');
        await 同步高度(乙.页, false);
        const 通过 = (读数.自己.position?.y ?? 0) > 40 && 读数.自己.本地模式 === 'helicopter' && 读数.游戏状态 === 'flying' && 读数.高度带隐藏 === false && Number(读数.高度读数) > 100;
        项机 = {
          名称: '直升机',
          通过,
          证据: {
            实体ID: 机.id,
            截图: [图前, 图飞],
            服务端高度: 读数.自己.position?.y,
            HUD高度读数: 读数.高度读数,
            HUD高度带可见: 读数.高度带隐藏 === false,
            HUD游戏状态: 读数.游戏状态,
            坐标文本: 读数.坐标文本,
            本地模式: 读数.自己.本地模式,
            控制模式: 读数.控制模式,
            停机坪位置: 停机.自己.position
          },
          失败原因: 通过 ? '' : `高度=${String(读数.自己.position?.y)} HUD=${String(读数.高度读数)} 游戏状态=${String(读数.游戏状态)} 高度带=${String(读数.高度带隐藏 === false)}`
        };
      }
    }
    结果.push(项机);
    记('直升机', { 通过: 项机.通过, 原因: 项机.失败原因 });

    let 项伞 = { 名称: '跳伞', 通过: false, 证据: {}, 失败原因: '' };
    {
      const 起跳前 = await 状态(乙.页);
      if (起跳前.自己.本地模式 !== 'helicopter') {
        项伞.失败原因 = `前置失败：当前模式 ${String(起跳前.自己.本地模式)} 不是 helicopter`;
        项伞.证据 = { 前置: 起跳前.自己 };
      } else {
        await 同步高度(乙.页, true);
        const 报文与响应 = await 发送取证(乙.页, '乙', { type: 'vehicle:parachute' }, 800);
        const 开伞 = await 等条件(乙.页, 值 => 值.自己.本地模式 === 'parachute', 8000);
        const 图开伞 = await 截图(乙.页, '跳伞-1-开伞');
        const 曲线 = [{ 毫秒: 0, y: 起跳前.自己.position?.y ?? null, 模式: 起跳前.自己.本地模式 }];
        const 起 = Date.now();
        let 末 = 开伞;
        let 已拍下落 = false;
        while (Date.now() - 起 < 25000) {
          await 乙.页.waitForTimeout(180);
          末 = await 状态(乙.页);
          const 已过 = Date.now() - 起;
          曲线.push({ 毫秒: 已过, y: 末.自己.position?.y ?? null, 模式: 末.自己.本地模式 });
          if (!已拍下落 && 已过 > 1200) { await 截图(乙.页, '跳伞-2-下落'); 已拍下落 = true; }
          if (末.自己.本地模式 === 'person' && (末.自己.position?.y ?? 1) <= 0.01) break;
        }
        const 图落地 = await 截图(乙.页, '跳伞-3-落地');
        await 同步高度(乙.页, false);
        const 落点 = await 状态(乙.页);
        const 端点 = 曲线[曲线.length - 1];
        const 最低 = 曲线.filter(点 => 点.y !== null).reduce((小, 点) => Math.min(小, 点.y), Infinity);
        const 通过 = 开伞.自己.本地模式 === 'parachute' && 开伞.自己.vehicleId === null && (曲线[0].y ?? 0) > 40 && 落点.自己.本地模式 === 'person' && 最低 <= 1 && 曲线.some(点 => 点.模式 === 'parachute');
        项伞 = {
          名称: '跳伞',
          通过,
          证据: { 报文: 报文与响应.报文, 服务端响应: 报文与响应.非快照, 截图: [图开伞, 图落地, 图落地], 开伞模式: 开伞.自己.本地模式, 开伞载具: 开伞.自己.vehicleId, 曲线, 起点Y: 曲线[0].y, 终点Y: 端点.y, 落地模式: 落点.自己.本地模式, 落地位置: 落点.自己.position, 曲线长度: 曲线.length },
          失败原因: 通过 ? '' : `开伞=${String(开伞.自己.本地模式)} 起点=${String(曲线[0].y)} 终点=${String(端点.y)} 落地=${String(落点.自己.本地模式)}`
        };
      }
    }
    结果.push(项伞);
    记('跳伞', { 通过: 项伞.通过, 原因: 项伞.失败原因 });

    let 项双人 = { 名称: '双人同乘', 通过: false, 证据: {}, 失败原因: '' };
    if (!船) {
      项双人.失败原因 = '服务端快照内无 boat 实体';
    } else {
      try {
        const 现船 = (await 状态(甲.页)).实体.find(体 => 体.id === 船.id) || 船;
        const 追甲 = await 追踪(甲.页, 序甲.值, { x: 现船.position.x, z: 现船.position.z }, 'swim', 1.8, 40, null, { 段名: '双人同乘-甲' });
        序甲.值 += (追甲.帧 ?? 追甲.步) + 2;
        if (追甲.卡死) throw new 追踪卡死('甲', 追甲);
        const 甲进记录 = await 发送取证(甲.页, '甲', { type: 'vehicle:enter', vehicleId: 船.id, seat: 'driver' }, 1500);
        const 甲入船 = await 等条件(甲.页, 值 => 值.自己.vehicleId === 船.id && 值.自己.vehicleSeat === 'driver', 15000);
        if (甲入船.自己.vehicleId !== 船.id) 项双人.失败原因 = `甲未能上船：距船 ${String(追甲.距离)}，响应 ${JSON.stringify(甲进记录.非快照)}`;
        await 降落重试(乙.页, 'haibin', 值 => Math.abs((值.自己.position?.x ?? 0) + 1858.3) < 8);
        const 船现 = (甲入船.实体.find(体 => 体.id === 船.id) || 船).position;
        const 追乙 = await 追踪(乙.页, 序乙.值, { x: 船现.x, z: 船现.z }, 'swim', 1.8, 40, null, { 段名: '双人同乘-乙' });
        序乙.值 += (追乙.帧 ?? 追乙.步) + 2;
        if (追乙.卡死) throw new 追踪卡死('乙', 追乙);
        await 停稳(乙.页, 序乙);
        const 抢座记录 = await 发送取证(乙.页, '乙', { type: 'vehicle:enter', vehicleId: 船.id, seat: 'driver' }, 1500);
        const 抢座后 = await 状态(乙.页);
        const 乙客记录 = await 发送取证(乙.页, '乙', { type: 'vehicle:enter', vehicleId: 船.id, seat: 'passenger' }, 1500);
        const 乙入船 = await 等条件(乙.页, 值 => 值.自己.vehicleId === 船.id && 值.自己.vehicleSeat === 'passenger', 15000);
        const 就位 = 甲入船.自己.vehicleId === 船.id && 乙入船.自己.vehicleId === 船.id;
        let 甲末 = 甲入船;
        let 乙末 = 乙入船;
        let 图双 = null;
        if (就位) {
          await 发输入(甲.页, 序甲.值++, { 横: 1, 纵: 0, 速度: 18, 模式: 'boat' });
          await 甲.页.waitForTimeout(5000);
          甲末 = await 状态(甲.页);
          乙末 = await 状态(乙.页);
          图双 = await 截图(甲.页, '双人同乘-甲');
          await 截图(乙.页, '双人同乘-乙');
        }
        const 甲快 = 末快照('甲');
        const 乙快 = 末快照('乙');
        const 甲自 = 甲快?.self || {};
        const 乙自 = 乙快?.self || {};
        const 甲人 = (乙快?.players || []).find(人 => 人.id === 甲票源) || {};
        const 距离甲乙 = 甲末.自己.position && 乙末.自己.position ? Math.hypot(甲末.自己.position.x - 乙末.自己.position.x, 甲末.自己.position.z - 乙末.自己.position.z) : null;
        const 乙位偏 = 乙末.自己.position && 甲末.实体.length ? (() => { const 體 = 甲末.实体.find(体 => 体.id === 船.id); return 體 && 體.position ? Math.hypot(乙末.自己.position.x - 體.position.x, 乙末.自己.position.z - 體.position.z) : null; })() : null;
        const 通过 = 就位 && 甲自.vehicleId === 船.id && 乙自.vehicleId === 船.id && 乙自.vehicleSeat === 'passenger' && 甲自.vehicleSeat === 'driver' && 距离甲乙 !== null && 距离甲乙 < 3.5;
        项双人 = {
          名称: '双人同乘',
          通过,
          证据: {
            实体ID: 船.id,
            截图: 图双 ? [图双] : [],
            甲快照: { vehicleId: 甲自.vehicleId ?? null, vehicleSeat: 甲自.vehicleSeat ?? null, position: 甲自.position ?? null },
            乙快照: { vehicleId: 乙自.vehicleId ?? null, vehicleSeat: 乙自.vehicleSeat ?? null, position: 乙自.position ?? null },
            乙看到的甲: { vehicleId: 甲人.vehicleId ?? null, vehicleSeat: 甲人.vehicleSeat ?? null, position: 甲人.position ?? null },
            甲乙坐标差: 距离甲乙 === null ? null : Number(距离甲乙.toFixed(3)),
            乙与船体坐标差: 乙位偏 === null ? null : Number(乙位偏.toFixed(3)),
            乙入船模式: 乙入船.自己.本地模式,
            追踪: { 甲: { 到达: 追甲.到达, 距离: 追甲.距离, 卡死: 追甲.卡死 ?? false }, 乙: { 到达: 追乙.到达, 距离: 追乙.距离, 卡死: 追乙.卡死 ?? false } }
          },
          失败原因: 通过 ? '' : `甲车=${String(甲自.vehicleId)} 乙车=${String(乙自.vehicleId)} 乙座=${String(乙自.vehicleSeat)} 坐标差=${String(距离甲乙)}`
        };
        if (!就位) { 项双人.证据.抢座 = 抢座记录; 项双人.证据.乙客 = 乙客记录; 项双人.证据.甲进 = 甲进记录; }
        项双人.证据.抢座报文 = 抢座记录.报文;
        项双人.证据.抢座服务端响应 = 抢座记录.非快照;
        项双人.证据.抢座后乙状态 = 抢座后.自己;
      } catch (错误) {
        if (错误 instanceof 追踪卡死) {
          项双人 = { 名称: '双人同乘', 通过: false, 证据: { 追踪诊断: 错误.诊断, 追踪日志: 错误.日志 }, 失败原因: `追踪卡死：${错误.段}（${String(错误.诊断?.触发)}），距船 ${String(错误.距离)} 米，位置 ${JSON.stringify(错误.诊断?.位置 ?? null)}` };
        } else throw 错误;
      }
    }
    结果.push(项双人);
    记('双人同乘', { 通过: 项双人.通过, 原因: 项双人.失败原因 });

    let 项非法 = { 名称: '非法输入拒绝', 通过: false, 证据: { 明细: [] }, 失败原因: '' };
    {
      const 明细 = 项非法.证据.明细;
      const 当前甲 = await 状态(甲.页);
      const 在船 = 当前甲.自己.vehicleId === 船?.id;
      if (!在船) {
        项非法.失败原因 = `前置失败：甲当前不在快艇驾驶位（vehicleId=${String(当前甲.自己.vehicleId)}）`;
      } else {
        await 乙.页.evaluate(() => window.__leonidaWorld?.发送('vehicle:exit'));
        const 离船 = await 等条件(乙.页, 值 => 值.自己.vehicleId === null, 12000);
        const 船位 = (离船.实体.find(体 => 体.id === 船.id) || {}).position;
        const 离船距船 = 船位 && 离船.自己.position ? Number(Math.hypot(离船.自己.position.x - 船位.x, 离船.自己.position.z - 船位.z).toFixed(2)) : null;
        记('离船落点', { 离船距船, 离船位置: 离船.自己.position });
        let 靠近 = null;
        if (船位 && 离船距船 !== null && 离船距船 > 2.0) {
          try {
            靠近 = await 追踪(乙.页, 序乙.值, { x: 船位.x, z: 船位.z }, 'swim', 1.8, 40, null, { 段名: '抢座靠近' });
            序乙.值 += (靠近.帧 ?? 靠近.步) + 2;
          } catch { 靠近 = null; }
        }
        const 抢 = await 发送取证(乙.页, '乙', { type: 'vehicle:enter', vehicleId: 船.id, seat: 'driver' }, 1500);
        const 抢态 = await 状态(乙.页);
        const 抢码 = 抢.非快照.find(帧 => 帧.type === 'action:rejected')?.code ?? null;
        明细.push({ 名称: '同船第二人抢驾驶位', 发送报文: 抢.报文, 服务端响应: 抢.非快照, 拒绝码: 抢码, 抢前距船: 靠近 ? 靠近.距离 : 离船距船, 乙车辆: 抢态.自己.vehicleId, 判定: String(抢态.自己.vehicleId) === 'null' ? '被拒绝' : '错误接受' });

        const 错模 = await 发送取证(甲.页, '甲', { type: 'input', sequence: 序甲.值++, clientTime: Date.now(), moveX: -1, moveY: 0, lookX: 0, lookY: 0, actions: [], speed: 18, vehicleMode: 'helicopter', character: 'lucia' }, 1500);
        const 错态 = await 状态(甲.页);
        明细.push({ 名称: '行驶中载具模式不匹配', 发送报文: 错模.报文, 服务端响应: 错模.非快照, 甲模式: 错态.自己.本地模式, 判定: 错态.自己.本地模式 === 'boat' ? '被拒绝且模式保持 boat' : '错误接受' });

        await 发输入(甲.页, 序甲.值++, { 横: 0, 纵: 0, 速度: 0, 模式: 'boat' });
        await 甲.页.waitForTimeout(900);
        const 注入前 = await 状态(甲.页);
        const 注入 = await 发送取证(甲.页, '甲', { type: 'input', sequence: 序甲.值++, clientTime: Date.now(), moveX: 0, moveY: 0, lookX: 0, lookY: 0, actions: [], speed: 0, vehicleMode: 'boat', position: { x: 0, y: 0, z: 0 }, 坐标: { x: 0, y: 0, z: 0 }, teleport: { x: 0, z: 0 }, character: 'lucia' }, 1500);
        const 注入后 = await 状态(甲.页);
        const 位移 = 注入前.自己.position && 注入后.自己.position ? Math.hypot(注入后.自己.position.x - 注入前.自己.position.x, 注入后.自己.position.z - 注入前.自己.position.z) : null;
        明细.push({ 名称: 'input 内直接注入坐标', 发送报文: 注入.报文, 服务端响应: 注入.非快照, 注入前坐标: 注入前.自己.position, 注入后坐标: 注入后.自己.position, 位移: 位移 === null ? null : Number(位移.toFixed(3)), 判定: 位移 !== null && 位移 < 1.5 ? '未瞬移' : '发生瞬移' });

        const 通过 = 明细.length === 3 && 明细[0].判定 === '被拒绝' && 明细[1].判定 === '被拒绝且模式保持 boat' && 明细[2].判定 === '未瞬移';
        项非法 = { 名称: '非法输入拒绝', 通过, 证据: { 明细 }, 失败原因: 通过 ? '' : '有非法输入未被拒绝或发生了坐标瞬移' };
      }
    }
    结果.push(项非法);
    记('非法输入', { 通过: 项非法.通过, 原因: 项非法.失败原因 });

    let 探针记录 = [];
    let 探针端点 = null;
    try {
      const 响 = await fetch(`http://127.0.0.1:${端口世界}/debug/move-probe`, { signal: AbortSignal.timeout(8000) });
      探针端点 = { 路径: '/debug/move-probe', 状态: 响.status, 类型: 响.headers.get('content-type') };
      if (响.ok) {
        const 数 = await 响.json();
        探针记录 = Array.isArray(数.记录) ? 数.记录 : [];
        探针端点.条数 = 探针记录.length;
      }
    } catch (错误) {
      探针端点 = { 路径: '/debug/move-probe', 错误: 错误 instanceof Error ? 错误.message : String(错误) };
    }
    const 收到 = 探针记录.filter(条 => 条.阶段 === '收到');
    const 入库 = 探针记录.filter(条 => 条.阶段 === '入库');
    const 积分 = 探针记录.filter(条 => 条.阶段 === '积分');
    const 坐定 = 入库.filter(条 => 条.坐定玩法 === true);
    const 零速 = 入库.filter(条 => Number(条.移动速度) === 0);
    const 位移列 = 积分.map(条 => Number(条.位移) || 0);
    const 有位移 = 位移列.filter(值 => 值 > 0.0001);
    const 探针判 = 判靠近探针(探针记录, 甲票源);
    const 定性 = 探针判.定性 || (坐定.length ? '坐定玩法把移动速度按 0 处理' : 零速.length === 入库.length && 入库.length ? '移动速度全程为 0' : !有位移.length ? '积分执行但位移为 0' : '偶发停滞');
    await writeFile(resolve(驾驶证据目录, 'car-move-probe.json'), JSON.stringify({ 玩家: 甲票源, 收到条数: 收到.length, 入库条数: 入库.length, 积分条数: 积分.length, 记录: 探针记录 }, null, 2), 'utf8');
    结果.push({
      名称: '靠近脚本走不动',
      通过: 探针判.通过,
      证据: {
        口径: '服务端逐帧探针：GTA6_MOVE_PROBE 指定玩家，提交输入时记「收到」「入库」（含坐定玩法与移动速度），步行积分分支记「积分」（含积分前后坐标与位移）；上限 1200 条；读数在全部位移跑完之后取（服务端 /debug/move-probe，ASCII 路由，express 不解码中文路径）',
        收到条数: 收到.length, 入库条数: 入库.length, 积分条数: 积分.length,
        坐定玩法条数: 坐定.length, 零速条数: 零速.length,
        有正位移的积分帧: 有位移.length, 最大单帧位移米: 位移列.length ? Number(Math.max(...位移列).toFixed(4)) : null,
        定性,
        探针端点,
        挂载证明: { 探针玩家: 甲票源, 记录里的玩家: 探针判.挂载玩家 ?? [] },
        收到样例: 收到.slice(0, 3), 入库样例: 入库.slice(0, 3), 积分样例: 积分.slice(0, 3),
        证据文件: ['car-move-probe.json']
      },
      失败原因: 探针判.通过 ? '' : 探针端点?.状态 !== 200 ? `探针端点不可达：${JSON.stringify(探针端点)}` : `服务端位移未证明：定性=${定性}（收到 ${收到.length} / 入库 ${入库.length} / 积分 ${积分.length} / 坐定 ${坐定.length} / 零速 ${零速.length} / 有位移 ${有位移.length}）`
    });
    记('靠近脚本走不动', { 定性, 收到: 收到.length, 入库: 入库.length, 积分: 积分.length, 坐定: 坐定.length, 零速: 零速.length, 有位移: 有位移.length });

    const 其他错误 = [...甲.错误, ...乙.错误].filter(文本 => !/next\.reset is not a function/.test(文本));
    结果.push({ 名称: '浏览器诊断', 通过: 其他错误.length === 0, 证据: { 其它错误: 其他错误.slice(0, 20), 已知渲染报错条数: [...甲.错误, ...乙.错误].length - 其他错误.length, 已知渲染报错样例: [...甲.错误, ...乙.错误].find(文本 => /next\.reset is not a function/.test(文本)) || null }, 失败原因: 其他错误.length ? '存在除已知渲染报错外的浏览器错误' : '' });
    记('浏览器诊断', { 其它错误: 其他错误.length });

    await 甲.上下文.close();
    await 乙.上下文.close();
  } catch (错误) {
    const 消息 = 错误 instanceof Error ? 错误.message : String(错误);
    if (消息 !== 'PROBE_DONE') {
      结果.push({ 名称: '脚本执行', 通过: false, 证据: { 消息 }, 失败原因: 消息 });
      记('脚本异常', { 消息 });
    }
    const 栈 = 错误 instanceof Error ? String(错误.stack || '').split(String.fromCharCode(10)).slice(0, 6).join(' | ') : '';
    记('脚本异常', { 消息: 错误 instanceof Error ? 错误.message : String(错误), 栈 });
  } finally {
    if (浏览器) await 浏览器.close();
    for (const 键 of ['世界', '页面']) {
      const 子 = 进程表[键];
      if (子?.pid) { try { spawn('taskkill', ['/pid', String(子.pid), '/T', '/F'], { stdio: 'ignore' }); } catch {} }
      try { 子?.kill(); } catch {}
    }
    桥.关闭();
    if (浏览器锁) {
      try { if (readFileSync(浏览器锁路径, 'utf8').trim() === 浏览器锁) rmSync(浏览器锁路径, { force: true }); } catch {}
      浏览器锁 = null;
    }
  }

  await mkdir(输出目录, { recursive: true });
  const 有实测项 = 结果.some(项 => 项.名称 !== '脚本执行');
  if (有实测项 || !existsSync(`${输出目录}/结果.json`)) await writeFile(`${输出目录}/结果.json`, JSON.stringify(结果, null, 2));
  else {
    await writeFile(`${输出目录}/结果-未跑成-${Date.now()}.json`, JSON.stringify(结果, null, 2));
    记('保留既有证据', { 原因: '本趟没有产出任何实测项（多为浏览器锁被占或服务起不来），不覆盖上趟 结果.json', 失败: 结果[0]?.失败原因 ?? null });
  }
  console.log(JSON.stringify(结果.map(项 => ({ 名称: 项.名称, 通过: 项.通过, 失败原因: 项.失败原因 })), null, 2));

  await new Promise(完成 => setTimeout(完成, 1500));
  for (const 端口 of [端口世界, 端口页面]) {
    for (const 进程号 of 端口占用(端口)) {
      if (String(进程号) === String(process.pid)) continue;
      if (/GTA6内测版|世界服务|vite\.js/i.test(命令行(进程号))) { try { execSync(`taskkill /PID ${进程号} /T /F`, { stdio: 'ignore', shell: 'cmd.exe' }); } catch {} }
    }
  }
  await new Promise(完成 => setTimeout(完成, 800));
  const 残留 = { 世界: 端口占用(端口世界), 页面: 端口占用(端口页面) };
  记('端口检查', 残留);
}

const 是被直接运行 = Boolean(process.argv[1]) && pathToFileURL(process.argv[1]).href === import.meta.url;
if (是被直接运行) await 主流程();
