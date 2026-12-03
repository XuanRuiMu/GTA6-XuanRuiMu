import { chromium } from 'playwright';
import { mkdir, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';
import { spawn } from 'node:child_process';
import { 清理旧临时配置目录, 杀残留取证浏览器 } from './浏览器收尸.mjs';
import { 确保端口可用 } from './浏览器守则.mjs';

清理旧临时配置目录();

const 标签 = process.argv[2] || '现在';
const 端口页面 = 5189;
const 地址 = `http://127.0.0.1:${端口页面}/`;
const 输出目录 = resolve('临时文件/入口时序');
const 服务日志 = {};
let 浏览器 = null;
let 页面进程 = null;

process.env.GTA6_JWT_SECRET = process.env.GTA6_JWT_SECRET || 'local-development-secret-change-me-32-bytes-minimum';
const 引入 = createRequire(import.meta.url);
const { tsImport } = await import(pathToFileURL(引入.resolve('tsx/esm/api')).href);
const { 本地账号桥 } = await tsImport(pathToFileURL(resolve('server/persistence/账号桥接.ts')).href, import.meta.url);
const 票 = 本地账号桥().sign('11111111-1111-4111-8111-111111111111', 'LUCIA_E2E');

const 量页面 = () => {
  const 取 = id => document.getElementById(id);
  const 入口 = 取('entry-screen');
  const 认证 = 取('auth-screen');
  const 加载 = 取('loading-overlay');
  const 卡 = 取('touch-portrait-gate');
  const 认证样 = getComputedStyle(认证);
  const 卡框 = 卡 ? 卡.getBoundingClientRect() : null;
  const 关键 = { 玩家状态: '#player-status', 右键列: '#hud-top-right', 小地图: '#minimap-card', 摇杆: '#touch-stick', 动作键组: '#touch-action-cluster', 任务目标: '#objective-hud', 字幕: '#subtitle-line', 交互提示: '#interact-prompt', 视角提示: '.touch-look-hint', 准星: '#crosshair' };
  const 关键读数 = {};
  for (const [名, 选择器] of Object.entries(关键)) { const 元 = document.querySelector(选择器); 关键读数[名] = 元 ? getComputedStyle(元).display : '(无)'; }
  return {
    body类: document.body.className,
    闸门类: document.body.classList.contains('touch-portrait-gate'),
    卡display: 卡 ? getComputedStyle(卡).display : '(无)',
    卡框: 卡框 ? { x: Math.round(卡框.x), y: Math.round(卡框.y), 宽: Math.round(卡框.width), 高: Math.round(卡框.height) } : null,
    卡层级: 卡 ? getComputedStyle(卡).zIndex : null,
    卡文字: 卡 ? 卡.innerText.replace(/\s+/g, ' ').trim().slice(0, 80) : null,
    关键元素: 关键读数,
    入口display: getComputedStyle(入口).display,
    认证display: 认证样.display,
    认证底色: 认证样.backgroundColor,
    认证层级: 认证样.zIndex,
    入口层级: getComputedStyle(入口).zIndex,
    加载display: getComputedStyle(加载).display,
    视口: `${innerWidth}x${innerHeight}`,
    有触屏: matchMedia('(pointer: coarse)').matches,
    触点: navigator.maxTouchPoints || 0,
    有游戏对象: typeof globalThis.__game,
    画布数: document.querySelectorAll('#canvas-container canvas').length,
    绘制数: globalThis.__game?.renderer?.info?.render?.calls ?? 0,
    音频节点: { ...(globalThis.__音频计数 || {}) }
  };
};

async function 启动页面服务() {
  const 回收 = await 确保端口可用([端口页面]);
  for (const 项 of 回收.回收) console.log(`回收本项目上一轮残留：端口 ${项.端口} PID ${项.进程号}（${项.进程名}）`);
  try {
    const 响应 = await fetch(地址, { signal: AbortSignal.timeout(1500) });
    if (响应.ok && (await 响应.text()).includes('GRAND THEFT AUTO VI')) return;
  } catch {}
  const 环境 = { ...process.env, GTA6_ACCOUNT_MODE: 'local', GTA6_SQLITE_PATH: resolve('临时文件/入口时序/入口.sqlite'), GTA6_WORLD_PORT: '8799', PORT: '8799', FORCE_COLOR: '0' };
  页面进程 = spawn(process.execPath, ['node_modules/vite/bin/vite.js', '--port', String(端口页面), '--host', '127.0.0.1', '--strictPort'], { stdio: ['ignore', 'pipe', 'pipe'], env: 环境 });
  服务日志.页面 = [];
  页面进程.stdout.on('data', 块 => 服务日志.页面.push(String(块)));
  页面进程.stderr.on('data', 块 => 服务日志.页面.push(String(块)));
  for (let 次数 = 0; 次数 < 120; 次数++) {
    await new Promise(完成 => setTimeout(完成, 500));
    try {
      const 响应 = await fetch(地址, { signal: AbortSignal.timeout(1200) });
      if (响应.ok && (await 响应.text()).includes('GRAND THEFT AUTO VI')) return;
    } catch {}
  }
  throw new Error(`页面服务启动失败：${(服务日志.页面 || []).join('').slice(-600)}`);
}

const 注入计数 = ({ 票值 }) => {
  if (票值) localStorage.setItem('leonida.token', 票值); else localStorage.removeItem('leonida.token');
  localStorage.removeItem('leonida.refreshToken');
  localStorage.removeItem('leonida.refreshTokenId');
  localStorage.setItem('leonida.character', 'lucia');
  localStorage.setItem('leonida.tutorial.enabled', '0');
  localStorage.setItem('leonida.language', 'zh-CN');
  localStorage.setItem('leonida.autoLogin', '1');
  localStorage.setItem('nyc-sound', 'on');
  const 计数 = globalThis.__音频计数 = { 振荡器: 0, 增益: 0, 采样器: 0 };
  const 时刻 = globalThis.__时刻 = {};
  const 记 = 名 => { if (时刻[名] === undefined) 时刻[名] = performance.now(); };
  globalThis.addEventListener('leonida:authenticated', () => 记('认证'));
  globalThis.addEventListener('leonida:world-ready', () => 记('世界就绪'));
  globalThis.addEventListener('leonida:player-ready', () => 记('玩家就绪'));
  globalThis.addEventListener('leonida:world-failed', 事件 => { 记('世界失败'); 时刻.世界失败详情 = 事件?.detail ?? null; });
  const 原振荡 = AudioContext.prototype.createOscillator;
  const 原增益 = AudioContext.prototype.createGain;
  const 原采样 = AudioContext.prototype.createBufferSource;
  AudioContext.prototype.createOscillator = function (...参数) { 计数.振荡器 += 1; return 原振荡.apply(this, 参数); };
  AudioContext.prototype.createGain = function (...参数) { 计数.增益 += 1; return 原增益.apply(this, 参数); };
  AudioContext.prototype.createBufferSource = function (...参数) { 计数.采样器 += 1; return 原采样.apply(this, 参数); };
};

const 结果 = { 标签, 时间: new Date().toISOString() };

try {
  await mkdir(输出目录, { recursive: true });
  await 启动页面服务();
  浏览器 = await chromium.launch({
    executablePath: process.env.GTA6_CHROME_PATH || 'C:/Program Files/Google/Chrome/Application/chrome.exe',
    headless: false,
    args: ['--enable-unsafe-webgpu', '--ignore-gpu-blocklist', '--enable-features=Vulkan', '--no-first-run', '--no-default-browser-check', '--mute-audio', '--use-angle=default']
  });

  const 竖屏上下文 = await 浏览器.newContext({
    viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true, locale: 'zh-CN',
    userAgent: 'Mozilla/5.0 (Linux; Android 14; Pixel 7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0 Mobile Safari/537.36'
  });
  await 竖屏上下文.addInitScript(注入计数, { 票值: null });
  const 竖页 = await 竖屏上下文.newPage();
  const 竖错误 = [];
  竖页.on('pageerror', 错 => 竖错误.push(`pageerror:${错.message}`));
  竖页.on('console', 消息 => { if (消息.type() === 'error') 竖错误.push(`console:${消息.text()}`); });
  await 竖页.goto(地址, { waitUntil: 'domcontentloaded', timeout: 40000 });
  await 竖页.waitForFunction(() => document.body.classList.contains('touch-portrait-gate'), null, { timeout: 30000 }).catch(() => {});
  await 竖页.waitForTimeout(1200);
  const 竖屏冷启 = await 竖页.evaluate(量页面);
  const 竖图 = resolve(输出目录, `${标签}-1竖屏冷启.png`);
  await 竖页.screenshot({ path: 竖图 });

  await 竖页.setViewportSize({ width: 844, height: 390 });
  await 竖页.waitForTimeout(1200);
  const 转横 = await 竖页.evaluate(量页面);
  const 横图 = resolve(输出目录, `${标签}-2转横屏.png`);
  await 竖页.screenshot({ path: 横图 });

  await 竖屏上下文.close().catch(() => {});

  const 横上下文 = await 浏览器.newContext({
    viewport: { width: 1280, height: 720 }, deviceScaleFactor: 1, locale: 'zh-CN',
    userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0 Safari/537.36'
  });
  await 横上下文.addInitScript(注入计数, { 票值: null });
  const 横页 = await 横上下文.newPage();
  const 横错误 = [];
  横页.on('pageerror', 错 => 横错误.push(`pageerror:${错.message}`));
  横页.on('console', 消息 => { const 文 = 消息.text(); if (消息.type() === 'error') 横错误.push(`console:${文}`); else if (/WORLD_START/.test(文)) 横错误.push(`info:${文}`); });
  await 横页.goto(地址, { waitUntil: 'domcontentloaded', timeout: 40000 });
  await 横页.waitForFunction(() => getComputedStyle(document.getElementById('entry-screen')).display !== 'none', null, { timeout: 60000 });
  await 横页.waitForTimeout(4000);
  const 未登录 = await 横页.evaluate(量页面);
  const 未登录图 = resolve(输出目录, `${标签}-3登录页无世界.png`);
  await 横页.screenshot({ path: 未登录图 });

  await 横页.locator('#entry-wechat').click();
  await 横页.waitForTimeout(1000);
  const 卡片打开 = await 横页.evaluate(量页面);
  const 卡片采样 = await 横页.evaluate(() => {
    const 点们 = [[20, 20], [innerWidth - 21, 20], [20, innerHeight - 21], [innerWidth - 21, innerHeight - 21], [innerWidth >> 1, 12], [innerWidth >> 1, innerHeight - 13], [12, innerHeight >> 1], [innerWidth - 13, innerHeight >> 1]];
    return 点们.map(([x, y]) => {
      const 元 = document.elementFromPoint(x, y);
      return { 点: `${x},${y}`, 命中: 元 ? (元.id ? `#${元.id}` : (元.className || 元.tagName).toString().slice(0, 28)) : null };
    });
  });
  const 卡片图 = resolve(输出目录, `${标签}-4卡片打开.png`);
  await 横页.screenshot({ path: 卡片图 });

  await 横上下文.close().catch(() => {});

  const 已登录上下文 = await 浏览器.newContext({
    viewport: { width: 1280, height: 720 }, deviceScaleFactor: 1, locale: 'zh-CN',
    userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0 Safari/537.36'
  });
  await 已登录上下文.addInitScript(注入计数, { 票值: 票 });
  const 登录页 = await 已登录上下文.newPage();
  const 登录错误 = [];
  登录页.on('pageerror', 错 => 登录错误.push(`pageerror:${错.message}`));
  登录页.on('console', 消息 => { const 文 = 消息.text(); if (消息.type() === 'error') 登录错误.push(`console:${文}`); else if (/WORLD_START/.test(文)) 登录错误.push(`info:${文}`); });
  await 登录页.goto(地址, { waitUntil: 'domcontentloaded', timeout: 40000 });
  const 加载出现 = await 登录页.waitForFunction(() => { const 层 = document.getElementById('loading-overlay'); return !!层 && !层.classList.contains('hidden'); }, null, { timeout: 30000 }).then(() => 登录页.evaluate(() => performance.now())).catch(() => null);
  let 进游戏异常 = null;
  try {
    await 登录页.waitForFunction(() => !!globalThis.__game?.renderer && !!document.querySelector('#canvas-container canvas') && document.getElementById('loading-overlay')?.classList.contains('hidden'), null, { timeout: 180000 });
  } catch (错误) { 进游戏异常 = String(错误?.message ?? 错误); }
  const 游戏可见 = await 登录页.evaluate(() => performance.now());
  await 登录页.waitForTimeout(1500);
  const 进游戏后 = await 登录页.evaluate(量页面);
  const 游戏图 = resolve(输出目录, `${标签}-5进游戏.png`);
  await 登录页.screenshot({ path: 游戏图 });
  const 三十秒前 = await 登录页.evaluate(量页面);
  await 登录页.waitForTimeout(30000);
  const 三十秒后 = await 登录页.evaluate(量页面);
  const 时刻 = await 登录页.evaluate(() => ({ ...(globalThis.__时刻 || {}) }));
  const 电台 = await 登录页.evaluate(() => {
    const 音频 = globalThis.__game?.audioSystem;
    return { 电台字段: 音频 ? typeof 音频.电台 : '(无音频系统)', 音频分组: 音频?.buses ? Object.keys(音频.buses) : [] };
  });

  结果.竖屏错误 = 竖错误.slice(0, 6);
  结果.横屏错误 = 横错误.slice(0, 6);
  结果.登录错误 = 登录错误.slice(0, 10);
  结果.竖屏冷启 = 竖屏冷启;
  结果.转横 = 转横;
  结果.未登录 = 未登录;
  结果.卡片打开 = 卡片打开;
  结果.卡片采样 = 卡片采样;
  结果.进游戏异常 = 进游戏异常;
  结果.进游戏后 = 进游戏后;
  结果.三十秒前 = 三十秒前;
  结果.三十秒后 = 三十秒后;
  结果.电台 = 电台;
  结果.时序 = { 加载出现, 世界就绪: 时刻.世界就绪 ?? null, 玩家就绪: 时刻.玩家就绪 ?? null, 游戏可见, 时刻 };
  结果.截图 = [竖图, 横图, 未登录图, 卡片图, 游戏图];
  console.log('结果开始');
  console.log(JSON.stringify(结果, null, 2));
} finally {
  if (浏览器) await 浏览器.close().catch(() => {});
  if (页面进程) 页面进程.kill();
  await new Promise(完成 => setTimeout(完成, 800));
  杀残留取证浏览器();
  try { await writeFile(resolve(输出目录, `${标签}.json`), JSON.stringify(结果, null, 2)); } catch {}
}
