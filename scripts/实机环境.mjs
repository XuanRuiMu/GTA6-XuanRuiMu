import { chromium } from 'playwright';
import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';
import { spawn, execSync } from 'node:child_process';
import { closeSync, openSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { mkdir } from 'node:fs/promises';
import { resolve } from 'node:path';

export const 浏览器锁路径 = 'C:/Users/xuanr/.capy/work/gta6-浏览器.lock';
export const 浏览器锁陈旧毫秒 = 20 * 60_000;
const 浏览器锁等待毫秒 = 180_000;

function 锁内容(用途) {
  return `${Date.now()}|${用途}|${process.pid}`;
}

function 读锁() {
  try { return readFileSync(浏览器锁路径, 'utf8'); } catch { return null; }
}

function 进程还在(进程号) {
  if (!/^\d+$/.test(String(进程号))) return false;
  try {
    execSync(`powershell -NoProfile -Command "Get-Process -Id ${进程号} -ErrorAction Stop"`, { stdio: 'ignore' });
    return true;
  } catch { return false; }
}

function 锁已陈旧(内容) {
  if (内容 === null) return false;
  const [时刻文本, , 进程号] = 内容.trim().split('|');
  const 时刻 = Number(时刻文本);
  if (Number.isFinite(时刻) && Date.now() - 时刻 > 浏览器锁陈旧毫秒) return true;
  return !进程还在(进程号);
}

export function 获取浏览器锁(用途) {
  const 截止 = Date.now() + 浏览器锁等待毫秒;
  for (;;) {
    try {
      const 内容 = 锁内容(用途);
      const 句柄 = openSync(浏览器锁路径, 'wx');
      writeFileSync(句柄, 内容);
      closeSync(句柄);
      return 内容;
    } catch (错误) {
      if (错误.code !== 'EEXIST') throw 错误;
      const 现有 = 读锁();
      if (锁已陈旧(现有)) {
        try { rmSync(浏览器锁路径, { force: true }); } catch {}
        continue;
      }
      if (Date.now() > 截止) throw new Error(`浏览器锁被占用：${现有 ?? '无内容'}`);
      execSync('powershell -NoProfile -Command "Start-Sleep -Milliseconds 2000"', { stdio: 'ignore' });
    }
  }
}

function 清理端口(端口) {
  try {
    const 输出 = execSync(`netstat -ano | findstr ":${端口} .*LISTENING"`, { encoding: 'utf8', shell: 'cmd.exe' });
    for (const 进程号 of [...new Set(输出.split('\n').map(行 => 行.trim().split(/\s+/).pop()).filter(值 => /^\d+$/.test(值)))]) {
      if (String(进程号) === String(process.pid)) continue;
      try {
        const 命令行 = execSync(`powershell -NoProfile -Command "(Get-CimInstance Win32_Process -Filter 'ProcessId=${进程号}').CommandLine"`, { encoding: 'utf8' });
        if (/世界服务|vite\.js/i.test(命令行) && !/lianaiba/i.test(命令行)) execSync(`taskkill /PID ${进程号} /T /F`, { stdio: 'ignore', shell: 'cmd.exe' });
      } catch {}
    }
  } catch {}
}

export async function 启动实机环境({ 世界端口, 页面端口, 数据目录, 用途 = '实机验收', 页面配置 = '', 节点密码 = 'local-development-secret-change-me-32-bytes-minimum' }) {
  const 本锁内容 = 获取浏览器锁(用途);
  const 引入 = createRequire(import.meta.url);
  const { tsImport } = await import(pathToFileURL(引入.resolve('tsx/esm/api')).href);
  process.env.GTA6_JWT_SECRET = 节点密码;
  const { 本地账号桥 } = await tsImport(pathToFileURL(resolve('server/persistence/账号桥接.ts')).href, import.meta.url);
  const 票 = 本地账号桥().sign('11111111-1111-4111-8111-111111111111', 'LUCIA_E2E');
  await mkdir(数据目录, { recursive: true });
  清理端口(世界端口);
  清理端口(页面端口);
  await new Promise(完成 => setTimeout(完成, 900));
  const 环境 = {
    ...process.env,
    GTA6_ACCOUNT_MODE: 'local',
    GTA6_SQLITE_PATH: resolve(数据目录, '实机.sqlite'),
    GTA6_JWT_SECRET: 节点密码,
    GTA6_PREFIX: '',
    PORT: String(世界端口),
    GTA6_WORLD_PORT: String(世界端口)
  };
  const 进程 = {
    世界: spawn(process.execPath, ['--import', 'tsx', 'server/网络/世界服务.ts'], { stdio: 'ignore', env: 环境 }),
    页面: spawn(process.execPath, ['node_modules/vite/bin/vite.js', ...(页面配置 ? ['--config', 页面配置] : []), '--port', String(页面端口), '--host', '127.0.0.1', '--strictPort'], { stdio: 'ignore', env: 环境 })
  };
  const 地址 = `http://127.0.0.1:${页面端口}/`;
  const 浏览器 = await (async () => {
    for (let 次数 = 0; 次数 < 180; 次数++) {
      await new Promise(完成 => setTimeout(完成, 500));
      try {
        const 探针 = await fetch(地址, { signal: AbortSignal.timeout(1500) });
        if (!探针.ok) continue;
        return await chromium.launch({
          executablePath: process.env.GTA6_CHROME_PATH || 'C:/Program Files/Google/Chrome/Application/chrome.exe',
          headless: false,
          args: [
            '--enable-unsafe-webgpu', '--ignore-gpu-blocklist', '--no-first-run', '--mute-audio', '--window-position=0,0',
            '--disable-renderer-backgrounding', '--disable-background-timer-throttling',
            '--disable-backgrounding-occluded-windows', '--disable-features=CalculateNativeWinOcclusion'
          ]
        });
      } catch {}
    }
    throw new Error('实机环境启动失败');
  })();
  const 上下文 = await 浏览器.newContext({ viewport: { width: 1280, height: 720 } });
  await 上下文.addInitScript(({ 票值 }) => {
    localStorage.setItem('leonida.token', 票值);
    localStorage.setItem('leonida.character', 'lucia');
    localStorage.setItem('leonida.tutorial.enabled', '0');
    localStorage.setItem('leonida.autoLogin', '1');
  }, { 票值: 票 });
  const 页 = await 上下文.newPage();
  const 浏览器错误 = [];
  页.on('pageerror', 错 => 浏览器错误.push(`pageerror:${错.message}`));
  页.on('console', 消息 => { if (消息.type() === 'error') 浏览器错误.push(`console:${消息.text()}`); });
  const 已关 = { 值: false };
  const 出帧会话 = await 上下文.newCDPSession(页);
  let 出帧已启 = false;
  const 启动强制出帧 = async () => {
    if (出帧已启) return;
    出帧已启 = true;
    出帧会话.on('Page.screencastFrame', 帧 => { void 出帧会话.send('Page.screencastFrameAck', { sessionId: 帧.sessionId }).catch(() => {}); });
    await 出帧会话.send('Page.startScreencast', { format: 'jpeg', quality: 10, maxWidth: 320, maxHeight: 180, everyNthFrame: 1 });
  };
  const 关闭 = async () => {
    if (已关.值) return;
    已关.值 = true;
    try { await 出帧会话.send('Page.stopScreencast'); } catch {}
    try { await 浏览器.close(); } catch {}
    for (const 子进程 of Object.values(进程)) { try { 子进程.kill(); } catch {} }
    清理端口(世界端口);
    清理端口(页面端口);
    try { if (读锁()?.trim() === 本锁内容) rmSync(浏览器锁路径, { force: true }); } catch {}
  };
  return { 页, 浏览器, 地址, 票, 进程, 浏览器错误, 关闭, 启动强制出帧 };
}

export async function 等待世界就绪(页, 超时毫秒 = 180_000) {
  await 页.waitForFunction(() => {
    const 遮罩 = document.getElementById('loading-overlay');
    const 入口 = document.getElementById('entry-screen');
    const 位置 = window.__leonidaWorld?.快照?.self?.position;
    return Boolean(遮罩?.classList.contains('hidden') && 入口?.classList.contains('hidden')
      && 位置 && Number.isFinite(位置.x) && Number.isFinite(位置.z)
      && globalThis.__game?.controllerManager && globalThis.__game?.室内 && globalThis.__game?.trafficSystem);
  }, null, { timeout: 超时毫秒 });
  await 页.waitForFunction(() => {
    const 现在 = window.__leonidaWorld?.快照?.tick;
    const 基准 = window.__就绪基准;
    if (typeof 现在 !== 'number') return false;
    if (typeof 基准 !== 'number') { window.__就绪基准 = 现在; window.__就绪时刻 = performance.now(); return false; }
    return 现在 > 基准 + 8 && performance.now() - window.__就绪时刻 > 1500;
  }, null, { timeout: 超时毫秒, polling: 300 });
}

export async function 唤醒帧循环(页, 视口 = { 宽: 1280, 高: 720 }, 超时毫秒 = 20_000) {
  try { await 页.bringToFront(); } catch {}
  await 页.mouse.click(Math.round(视口.宽 / 2), Math.round(视口.高 / 2));
  await 页.mouse.move(Math.round(视口.宽 / 2) + 12, Math.round(视口.高 / 2) + 8);
  await 页.mouse.move(Math.round(视口.宽 / 2), Math.round(视口.高 / 2));
  await 页.evaluate(() => {
    window.__帧计数 = 0;
    const 循环 = () => { window.__帧计数 += 1; requestAnimationFrame(循环); };
    requestAnimationFrame(循环);
  });
  const 起点 = Date.now();
  let 上次 = 0;
  while (Date.now() - 起点 < 超时毫秒) {
    await new Promise(完成 => setTimeout(完成, 400));
    const 帧 = await 页.evaluate(() => window.__帧计数 ?? 0);
    if (帧 >= 8 && 帧 > 上次) return 帧;
    上次 = 帧;
  }
  throw new Error(`帧循环未启动，最后还是 ${上次} 帧`);
}

export function 建记录() {
  const 步骤 = [];
  return {
    步骤,
    记(名称, 通过, 数值 = {}, 失败原因 = '') {
      步骤.push({ 名称, 通过: Boolean(通过), 失败原因, 数值 });
      console.log(`[实机] ${名称} ${通过 ? '通过' : '失败'} ${JSON.stringify(数值)}${失败原因 ? ` ${失败原因}` : ''}`);
      return Boolean(通过);
    },
    汇总() {
      const 失败 = 步骤.filter(项 => !项.通过);
      return { 通过: 失败.length === 0, 失败数: 失败.length, 步骤数: 步骤.length, 失败项: 失败.map(项 => 项.名称) };
    }
  };
}

export function 读参数(名称, 默认值) {
  const 命中 = process.argv.find(参数 => 参数.startsWith(`--${名称}=`));
  if (!命中) return 默认值;
  const 值 = Number(命中.split('=')[1]);
  return Number.isFinite(值) ? 值 : 默认值;
}
