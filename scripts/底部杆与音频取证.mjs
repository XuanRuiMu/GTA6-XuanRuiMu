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
const 输出目录 = resolve('临时文件/底部杆与音频');
const 服务日志 = {};
let 浏览器 = null;
let 页面进程 = null;

process.env.GTA6_JWT_SECRET = process.env.GTA6_JWT_SECRET || 'local-development-secret-change-me-32-bytes-minimum';
const 引入 = createRequire(import.meta.url);
const { tsImport } = await import(pathToFileURL(引入.resolve('tsx/esm/api')).href);
const { 本地账号桥 } = await tsImport(pathToFileURL(resolve('server/persistence/账号桥接.ts')).href, import.meta.url);
const 票 = 本地账号桥().sign('11111111-1111-4111-8111-111111111111', 'LUCIA_E2E');

const 取音频图 = () => {
  const 图 = globalThis.__音频图;
  if (!图) return null;
  const 目的 = 图.目的;
  const 可达 = new Set();
  const 栈 = [目的];
  while (栈.length) {
    const 当前 = 栈.pop();
    if (可达.has(当前)) continue;
    可达.add(当前);
    const 记 = 图.节点.get(当前);
    if (!记) continue;
    for (const 上游 of 记.入) 栈.push(上游);
  }
  const 计 = {};
  let 仍连着 = 0;
  let 可达目的 = 0;
  let 可断且未停 = 0;
  for (const [节点, 记] of 图.节点) {
    计[记.类型] = (计[记.类型] || 0) + 1;
    if (记.出.size > 0) 仍连着 += 1;
    if (可达.has(节点)) 可达目的 += 1;
    if ((记.类型 === 'OscillatorNode' || 记.类型 === 'AudioBufferSourceNode') && 记.started && !记.stopped) 可断且未停 += 1;
  }
  return { 创建: 计, 总数: 图.节点.size, 仍连着, 可达目的, 可断且未停 };
};

const 量杆 = () => {
  const 卡 = document.getElementById('rz-card');
  const 杆们 = [...document.querySelectorAll('.rz-卷轴')].map(元 => {
    const 样 = getComputedStyle(元);
    const 框 = 元.getBoundingClientRect();
    const 中心x = Math.round(框.x + 框.width / 2);
    const 中心y = Math.round(框.y + 框.height / 2);
    const 命中 = document.elementFromPoint(中心x, 中心y);
    const 命中样 = 命中 ? getComputedStyle(命中) : null;
    return {
      类: 元.className,
      有: true,
      矩形: { x: Math.round(框.x), y: Math.round(框.y), 宽: Math.round(框.width), 高: Math.round(框.height) },
      display: 样.display,
      visibility: 样.visibility,
      opacity: 样.opacity,
      z层级: 样.zIndex,
      背景: 样.backgroundImage.slice(0, 60),
      底色: 样.backgroundColor,
      上沿: 样.top,
      下沿: 样.bottom,
      命中元素: 命中 ? (命中.id ? `#${命中.id}` : (命中.className || 命中.tagName).toString().slice(0, 40)) : null,
      命中层级: 命中样?.zIndex ?? null,
      命中底色: 命中样?.backgroundColor ?? null
    };
  });
  const 卡框 = 卡 ? 卡.getBoundingClientRect() : null;
  return {
    卡: 卡框 ? { x: Math.round(卡框.x), y: Math.round(卡框.y), 宽: Math.round(卡框.width), 高: Math.round(卡框.height) } : null,
    杆们,
    杆数: 杆们.length,
    视口: `${innerWidth}x${innerHeight}`
  };
};

async function 启动页面服务() {
  const 回收 = await 确保端口可用([端口页面]);
  for (const 项 of 回收.回收) console.log(`回收本项目上一轮残留：端口 ${项.端口} PID ${项.进程号}`);
  try {
    const 响应 = await fetch(地址, { signal: AbortSignal.timeout(1500) });
    if (响应.ok && (await 响应.text()).includes('GRAND THEFT AUTO VI')) return;
  } catch {}
  const 环境 = { ...process.env, GTA6_ACCOUNT_MODE: 'local', GTA6_SQLITE_PATH: resolve('临时文件/底部杆与音频/取证.sqlite'), GTA6_WORLD_PORT: '8799', PORT: '8799', FORCE_COLOR: '0' };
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
  throw new Error(`页面服务启动失败：${(服务日志.页面 || []).join('').slice(-500)}`);
}

const 装音频图 = () => {
  const 图 = globalThis.__音频图 = { 节点: new Map(), 目的: null };
  const 取 = 对象 => {
    if (!对象) return null;
    if (!图.节点.has(对象)) 图.节点.set(对象, { 类型: 对象.constructor?.name || '(未知)', 出: new Set(), 入: new Set(), started: false, stopped: false });
    return 图.节点.get(对象);
  };
  const 原连 = AudioNode.prototype.connect;
  AudioNode.prototype.connect = function (目标, ...余) {
    const 结果 = 原连.call(this, 目标, ...余);
    const 记 = 取(this);
    const 记目标 = 取(目标);
    if (记 && 记目标) { 记.出.add(目标); 记目标.入.add(this); if (目标 instanceof AudioDestinationNode) 图.目的 = 目标; }
    return 结果;
  };
  const 原断 = AudioNode.prototype.disconnect;
  AudioNode.prototype.disconnect = function (...参数) {
    const 结果 = 原断.apply(this, 参数);
    const 记 = 取(this);
    if (记) 记.出.clear();
    return 结果;
  };
  const 源类 = globalThis.AudioScheduledSourceNode;
  if (源类) {
    const 原启 = 源类.prototype.start;
    源类.prototype.start = function (...参数) { const 记 = 取(this); if (记) 记.started = true; return 原启.apply(this, 参数); };
    const 原停 = 源类.prototype.stop;
    源类.prototype.stop = function (...参数) { const 记 = 取(this); if (记) 记.stopped = true; return 原停.apply(this, 参数); };
  }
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

  const 音频上下文 = await 浏览器.newContext({
    viewport: { width: 1280, height: 720 }, deviceScaleFactor: 1, locale: 'zh-CN',
    userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0 Safari/537.36'
  });
  await 音频上下文.addInitScript(({ 票值 }) => {
    localStorage.setItem('leonida.token', 票值);
    localStorage.setItem('leonida.character', 'lucia');
    localStorage.setItem('leonida.tutorial.enabled', '0');
    localStorage.setItem('leonida.language', 'zh-CN');
    localStorage.setItem('leonida.autoLogin', '1');
    localStorage.setItem('nyc-sound', 'on');
  }, { 票值: 票 });
  await 音频上下文.addInitScript(装音频图);
  const 音页 = await 音频上下文.newPage();
  const 音频错误 = [];
  音页.on('pageerror', 错 => 音频错误.push(`pageerror:${错.message}`));
  音页.on('console', 消息 => { if (消息.type() === 'error') 音频错误.push(`console:${消息.text()}`); });
  await 音页.goto(地址, { waitUntil: 'domcontentloaded', timeout: 40000 });
  await 音页.waitForFunction(() => !!globalThis.__game?.renderer && getComputedStyle(document.getElementById('loading-overlay')).display === 'none', null, { timeout: 180000 });
  await 音页.waitForTimeout(2000);
  const 三十 = await 音页.evaluate(取音频图);
  await 音页.waitForTimeout(30000);
  const 六十 = await 音页.evaluate(取音频图);
  await 音页.waitForTimeout(30000);
  const 九十 = await 音页.evaluate(取音频图);
  await 音页.waitForTimeout(30000);
  const 一百二 = await 音页.evaluate(取音频图);
  const 电台 = await 音页.evaluate(() => ({ 电台字段: typeof globalThis.__game?.audioSystem?.电台, 音频分组: Object.keys(globalThis.__game?.audioSystem?.buses || {}) }));
  const 音频截图 = resolve(输出目录, `${标签}-音频120秒.png`);
  await 音页.screenshot({ path: 音频截图 });
  await 音频上下文.close().catch(() => {});

  结果.音频 = { 三十, 六十, 九十, 一百二, 电台, 页面错误: 音频错误.slice(0, 5) };

  for (const 视口 of [{ 宽: 1440, 高: 900 }, { 宽: 1280, 高: 720 }]) {
    const 上下文 = await 浏览器.newContext({
      viewport: { width: 视口.宽, height: 视口.高 }, deviceScaleFactor: 1, locale: 'zh-CN',
      userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0 Safari/537.36'
    });
    await 上下文.addInitScript(() => {
      localStorage.removeItem('leonida.token');
      localStorage.removeItem('leonida.refreshToken');
      localStorage.removeItem('leonida.refreshTokenId');
      localStorage.setItem('leonida.autoLogin', '0');
      localStorage.setItem('leonida.language', 'zh-CN');
      localStorage.setItem('leonida.tutorial.enabled', '0');
    });
    const 页 = await 上下文.newPage();
    await 页.goto(地址, { waitUntil: 'domcontentloaded', timeout: 40000 });
    await 页.waitForFunction(() => getComputedStyle(document.getElementById('entry-screen')).display !== 'none', null, { timeout: 60000 });
    await 页.locator('#entry-wechat').click();
    await 页.waitForTimeout(900);
    const 名 = `${视口.宽}x${视口.高}`;
    结果[名] = await 页.evaluate(量杆);
    const 图 = resolve(输出目录, `${标签}-卡片-${名}.png`);
    await 页.screenshot({ path: 图 });
    结果[名].截图 = 图;
    await 上下文.close().catch(() => {});
  }

  console.log('结果开始');
  console.log(JSON.stringify(结果, null, 2));
} finally {
  if (浏览器) await 浏览器.close().catch(() => {});
  if (页面进程) 页面进程.kill();
  await new Promise(完成 => setTimeout(完成, 800));
  杀残留取证浏览器();
  try { await writeFile(resolve(输出目录, `${标签}.json`), JSON.stringify(结果, null, 2)); } catch {}
}
