import { chromium } from 'playwright';
import { 清理旧临时配置目录, 杀残留取证浏览器 } from './浏览器收尸.mjs';
清理旧临时配置目录();
import { mkdir, writeFile } from 'node:fs/promises';
import { existsSync, readFileSync } from 'node:fs';
import { execSync, spawn } from 'node:child_process';

const QA端口 = 5175;
const 地址 = process.env.GTA6_QA_URL || `http://127.0.0.1:${QA端口}/`;
let 临时服务 = [];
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
function 清理端口() {
  for (const port of [String(QA端口), '8787']) {
    try {
      const out = execSync(`netstat -ano | findstr ":${port} .*LISTENING"`, { encoding: 'utf8', shell: 'cmd.exe' });
      const pids = [...new Set(out.split('\n').map(line => line.trim().split(/\s+/).pop()).filter(pid => /^\d+$/.test(pid)))];
      for (const pid of pids) {
        if (String(pid) === String(process.pid)) continue;
        let 属于本项目 = false;
        try {
          const cmd = execSync(`powershell -NoProfile -Command "(Get-CimInstance Win32_Process -Filter 'ProcessId=${pid}').CommandLine"`, { encoding: 'utf8' });
          属于本项目 = /GTA6%E5%86%85%E6%B5%8B%E7%89%88|GTA6内测版|世界服务|vite\.js/i.test(cmd) && !/和我恋爱吧|lianaiba/i.test(cmd);
        } catch { 属于本项目 = false; }
        if (属于本项目) { try { execSync(`taskkill /PID ${pid} /T /F`, { stdio: 'ignore', shell: 'cmd.exe' }); } catch {} }
      }
    } catch {}
  }
}
async function 确保服务() {
  清理端口();
  await new Promise(resolve => setTimeout(resolve, 800));
  try { const response = await fetch(地址, { signal: AbortSignal.timeout(1500) }); if (response.ok && (await response.text()).includes('GRAND THEFT AUTO VI')) return; } catch {}
  const command = process.execPath;
  const 基础环境 = { ...点环境文件(), ...process.env, FORCE_COLOR: '0', GTA6_JWT_SECRET: process.env.GTA6_JWT_SECRET || 'local-development-secret-change-me-32-bytes-minimum' };
  临时服务.push(spawn(command, ['--import', 'tsx', 'server/网络/世界服务.ts'], { stdio: 'ignore', shell: false, env: 基础环境 }));
  临时服务.push(spawn(command, ['node_modules/vite/bin/vite.js', '--port', String(QA端口), '--host', '127.0.0.1', '--strictPort'], { stdio: 'ignore', shell: false, env: 基础环境 }));
  for (let index = 0; index < 90; index++) {
    await new Promise(resolve => setTimeout(resolve, 500));
    try { const response = await fetch(地址, { signal: AbortSignal.timeout(1000) }); if (response.ok && (await response.text()).includes('GRAND THEFT AUTO VI')) return; } catch {}
  }
  throw new Error('QA_SERVICE_START_FAILED');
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
  await page.screenshot({ path: `./临时文件/qa-app/${id}.png` });
  const layout = await page.evaluate(() => {
    const number = value => typeof value === 'number' && Number.isFinite(value) ? value : 0;
    const rect = selector => { const element = document.querySelector(selector); if (!element) return null; const box = element.getBoundingClientRect(); return { x: number(box.x), y: number(box.y), width: number(box.width), height: number(box.height) }; };
    return { viewport: { width: innerWidth, height: innerHeight }, auth: rect('#auth-screen'), canvas: rect('#canvas-container canvas'), overflow: document.documentElement.scrollWidth > innerWidth, text: document.body.innerText.slice(0, 1200) };
  });
  const characterButtons = await page.locator('.character-select button').count();
  if (characterButtons !== 2) errors.push('CHARACTER_SELECTION_MISSING');
  errors.push(...页面错误);
  if (!页面状态.加载层隐藏 || !页面状态.画布存在) errors.push(`WORLD_NOT_READY:${JSON.stringify(页面状态)}`);
  return { id, status: errors.length ? 'error' : 'ok', errors, warnings, failed, layout, 页面状态 };
}
await 确保服务();
const browser = await chromium.launch({ executablePath: process.env.GTA6_CHROME_PATH || 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: false, args: ['--enable-unsafe-webgpu', '--ignore-gpu-blocklist', '--enable-features=Vulkan', '--no-first-run', '--no-default-browser-check', '--mute-audio'] });
const results = [];
try {
  for (const item of [{ id: 'desktop', width: 1440, height: 900, touch: false }, { id: 'tablet', width: 1024, height: 768, touch: true }, { id: 'phone', width: 844, height: 390, touch: true }]) {
    const context = await browser.newContext({ viewport: { width: item.width, height: item.height }, isMobile: item.touch, hasTouch: item.touch });
    const page = await context.newPage();
    try { results.push(await 验收页面(page, item.id)); } catch (error) { results.push({ id: item.id, status: 'error', errors: [error.message] }); }
    await context.close();
  }
} finally {
  await browser.close();
  杀残留取证浏览器();
  if (process.platform === 'win32') {
    const pid = 临时服务.length && 临时服务[0].pid ? 临时服务[0].pid : null;
    if (pid) spawn('taskkill', ['/pid', String(pid), '/T', '/F'], { stdio: 'ignore' });
    for (const child of 临时服务) { try { child.kill(); } catch {} }
  }
}
await mkdir('./临时文件/qa-app', { recursive: true });
await writeFile('./临时文件/qa-app/results.json', JSON.stringify(results, null, 2));
console.log(JSON.stringify(results.map(result => ({ id: result.id, status: result.status, errors: result.errors?.length || 0, warnings: result.warnings?.length || 0, failed: result.failed?.length || 0, overflow: result.layout?.overflow })), null, 2));
if (results.some(result => result.status !== 'ok')) process.exitCode = 1;
