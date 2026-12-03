import { chromium } from 'playwright';
import { 清理旧临时配置目录 } from './浏览器收尸.mjs';
import { 确保端口可用, 失败留帧, 收尾清理 } from './浏览器守则.mjs';
import { mkdir, writeFile } from 'node:fs/promises';
import { existsSync, readFileSync } from 'node:fs';
import { spawn } from 'node:child_process';

清理旧临时配置目录();

const QA端口 = 5175;
const 地址 = process.env.GTA6_QA_URL || `http://127.0.0.1:${QA端口}/`;
const 临时服务 = [];
const results = [];
const 清理记录 = [];
let browser = null;

function 点环境文件() {
  try {
    if (!existsSync('.env')) return {};
    const 变量 = {};
    for (const 行 of readFileSync('.env', 'utf8').split('\n')) {
      const 匹配 = 行.match(/^\s*([A-Za-z_][A-Za-z0-9_]*)\s*=(.*)\s*$/);
      if (匹配 && !(匹配[1] in process.env)) 变量[匹配[1]] = 匹配[2].trim();
    }
    return 变量;
  } catch { return {}; }
}

async function 确保服务() {
  const 回收 = await 确保端口可用([QA端口, 8787]);
  for (const 项 of 回收.回收) console.log(`回收本项目上一轮残留：端口 ${项.端口} PID ${项.进程号}（${项.进程名}）`);
  try {
    const response = await fetch(地址, { signal: AbortSignal.timeout(1500) });
    if (response.ok && (await response.text()).includes('GRAND THEFT AUTO VI')) return;
  } catch {}
  const command = process.execPath;
  const 基础环境 = { ...点环境文件(), ...process.env, FORCE_COLOR: '0', GTA6_JWT_SECRET: process.env.GTA6_JWT_SECRET || 'local-development-secret-change-me-32-bytes-minimum' };
  临时服务.push(spawn(command, ['--import', 'tsx', 'server/网络/世界服务.ts'], { stdio: 'ignore', shell: false, env: 基础环境 }));
  临时服务.push(spawn(command, ['node_modules/vite/bin/vite.js', '--port', String(QA端口), '--host', '127.0.0.1', '--strictPort'], { stdio: 'ignore', shell: false, env: 基础环境 }));
  for (let index = 0; index < 90; index++) {
    await new Promise(resolve => setTimeout(resolve, 500));
    try {
      const response = await fetch(地址, { signal: AbortSignal.timeout(1000) });
      if (response.ok && (await response.text()).includes('GRAND THEFT AUTO VI')) return;
    } catch {}
  }
  throw new Error('QA_SERVICE_START_FAILED：本轮起的服务 45 秒内没有响应页面，先看端口 8787 / 5175 与服务端日志');
}

async function 验收页面(page, id) {
  const errors = [], warnings = [], failed = [];
  const 页面错误 = [];
  page.on('pageerror', error => 页面错误.push((error.stack || error.message).slice(0, 1200)));
  await page.goto(地址, { waitUntil: 'domcontentloaded', timeout: 30000 });
  const 就绪截止 = Date.now() + 90000;
  let 页面状态 = null;
  while (Date.now() < 就绪截止) {
    await page.waitForTimeout(3000);
    页面状态 = await page.evaluate(() => ({ 加载层隐藏: document.getElementById('loading-overlay')?.classList.contains('hidden'), 画布存在: !!document.querySelector('#canvas-container canvas'), 认证层隐藏: document.getElementById('auth-screen')?.classList.contains('hidden') }));
    if (页面状态.加载层隐藏 && 页面状态.画布存在) break;
  }
  const layout = await page.evaluate(() => {
    const number = value => typeof value === 'number' && Number.isFinite(value) ? value : 0;
    const rect = selector => { const element = document.querySelector(selector); if (!element) return null; const box = element.getBoundingClientRect(); return { x: number(box.x), y: number(box.y), width: number(box.width), height: number(box.height) }; };
    return { viewport: { width: innerWidth, height: innerHeight }, auth: rect('#auth-screen'), canvas: rect('#canvas-container canvas'), overflow: document.documentElement.scrollWidth > innerWidth, text: document.body.innerText.slice(0, 1200) };
  });
  const characterButtons = await page.locator('.character-select button').count();
  if (characterButtons !== 2) errors.push('CHARACTER_SELECTION_MISSING');
  errors.push(...页面错误);
  if (!页面状态.加载层隐藏 || !页面状态.画布存在) errors.push(`WORLD_NOT_READY:${JSON.stringify(页面状态)}`);
  let 失败帧 = null;
  if (errors.length) {
    失败帧 = await 失败留帧(page, `${id}-断言失败`, errors.join('; '));
    failed.push(...errors);
  }
  await page.screenshot({ path: `./临时文件/qa-app/${id}.png` });
  return { id, status: errors.length ? 'error' : 'ok', errors, warnings, failed, layout, 页面状态, 失败帧: 失败帧?.图 ?? null };
}

try {
  await 确保服务();
  browser = await chromium.launch({ executablePath: process.env.GTA6_CHROME_PATH || 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: false, args: ['--enable-unsafe-webgpu', '--ignore-gpu-blocklist', '--enable-features=Vulkan', '--no-first-run', '--no-default-browser-check', '--mute-audio'] });
  for (const item of [{ id: 'desktop', width: 1440, height: 900, touch: false }, { id: 'tablet', width: 1024, height: 768, touch: true }, { id: 'phone', width: 844, height: 390, touch: true }]) {
    const context = await browser.newContext({ viewport: { width: item.width, height: item.height }, isMobile: item.touch, hasTouch: item.touch });
    const page = await context.newPage();
    try {
      results.push(await 验收页面(page, item.id));
    } catch (error) {
      const 帧 = await 失败留帧(page, `${item.id}-脚本异常`, error?.message ?? String(error));
      results.push({ id: item.id, status: 'error', errors: [error.message], 失败帧: 帧?.图 ?? null });
    }
    await context.close();
  }
} catch (错误) {
  const 说明 = 错误?.message ?? String(错误);
  console.error(`验收中断：${说明}`);
  清理记录.push(`中断：${说明}`);
  results.push({ id: '脚本中断', status: 'error', errors: [说明] });
  process.exitCode = 1;
} finally {
  await 收尾清理({ 浏览器: browser, 服务们: 临时服务, 记录: 清理记录 });
  await mkdir('./临时文件/qa-app', { recursive: true });
  await writeFile('./临时文件/qa-app/results.json', JSON.stringify(results, null, 2));
  await writeFile('./临时文件/qa-app/清理.json', JSON.stringify({ 清理: 清理记录 }, null, 2));
}

console.log(JSON.stringify(results.map(result => ({ id: result.id, status: result.status, errors: result.errors?.length || 0, warnings: result.warnings?.length || 0, failed: result.failed?.length || 0, overflow: result.layout?.overflow, 失败帧: result.失败帧 ?? null })), null, 2));
if (results.some(result => result.status !== 'ok')) process.exitCode = 1;
