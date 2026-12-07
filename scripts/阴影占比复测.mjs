import { chromium } from 'playwright';
import { spawn, execSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';
import { resolve } from 'node:path';
import { mkdir, writeFile, rm } from 'node:fs/promises';
import { 读PNG } from './截图取样.mjs';
import { 杀残留取证浏览器, 清理旧临时配置目录 } from './浏览器收尸.mjs';

const 网页端口 = 5178;
const 服务端口 = 8790;
const 输出目录 = resolve(process.env.GTA6_OUT_DIR || '临时文件/性能/2026-12-07');
const 网页地址 = `http://127.0.0.1:${网页端口}/`;
const 数据库 = resolve(输出目录, '阴影.sqlite');

process.env.GTA6_JWT_SECRET ||= 'local-development-secret-change-me-32-bytes-minimum';
const 密钥 = process.env.GTA6_JWT_SECRET;
const 引入 = createRequire(import.meta.url);
const { tsImport } = await import(pathToFileURL(引入.resolve('tsx/esm/api')).href);
const { 本地账号桥 } = await tsImport(pathToFileURL(resolve('server/persistence/账号桥接.ts')).href, import.meta.url);
const 令牌 = 本地账号桥().sign('11111111-1111-4111-8111-111111111111', 'LUCIA_TEST');

const 子进程 = [];
const 记 = (...内容) => console.log('[阴影]', ...内容);

function 查端口进程(端口) {
  try {
    const 输出 = execSync(`netstat -ano | findstr ":${端口} .*LISTENING"`, { encoding: 'utf8', shell: 'cmd.exe' });
    return [...new Set(输出.split('\n').map(行 => 行.trim().split(/\s+/).pop()).filter(值 => /^\d+$/.test(值)))];
  } catch { return []; }
}

function 属于本项目(进程号) {
  try {
    const 命令行 = execSync(`powershell -NoProfile -Command "(Get-CimInstance Win32_Process -Filter 'ProcessId=${进程号}').CommandLine"`, { encoding: 'utf8', shell: 'cmd.exe' });
    return /GTA6内测版|世界服务|vite/i.test(命令行) && !/和我恋爱吧|lianaiba/i.test(命令行);
  } catch { return false; }
}

function 清理端口(端口) {
  for (const 进程号 of 查端口进程(端口)) {
    if (String(进程号) === String(process.pid)) continue;
    if (!属于本项目(进程号)) continue;
    try { execSync(`taskkill /PID ${进程号} /T /F`, { stdio: 'ignore', shell: 'cmd.exe' }); } catch {}
  }
}

function 结束子进程() {
  for (const 项 of 子进程) { try { execSync(`taskkill /PID ${项.pid} /T /F`, { stdio: 'ignore', shell: 'cmd.exe' }); } catch {} }
}

await mkdir(输出目录, { recursive: true });
杀残留取证浏览器();
清理旧临时配置目录(0);
清理端口(网页端口);
清理端口(服务端口);
for (const 后缀 of ['', '-wal', '-shm']) { try { await rm(`${数据库}${后缀}`, { force: true }); } catch {} }

const 环境 = { ...process.env, PORT: String(服务端口), GTA6_ACCOUNT_MODE: 'local', GTA6_SQLITE_PATH: 数据库, GTA6_JWT_SECRET: 密钥, FORCE_COLOR: '0', GTA6_WORLD_PORT: String(服务端口) };
子进程.push(spawn(process.execPath, ['--import', 'tsx', 'server/网络/世界服务.ts'], { stdio: 'ignore', env: 环境 }));
子进程.push(spawn(process.execPath, ['node_modules/vite/bin/vite.js', '--config', 'scripts/性能测量.vite配置.mjs'], { stdio: 'ignore', env: 环境 }));

let 就绪 = false;
for (let 次 = 0; 次 < 200; 次++) {
  await new Promise(延迟 => setTimeout(延迟, 500));
  try { if ((await fetch(网页地址, { signal: AbortSignal.timeout(1500) })).ok) { 就绪 = true; break; } } catch {}
}
if (!就绪) { console.error('服务未就绪'); 结束子进程(); process.exit(1); }
await new Promise(延迟 => setTimeout(延迟, 4000));

const 结果 = { 生成时间: new Date().toISOString(), 项: [] };
let 浏览器 = null;

const 亮度差 = (甲, 乙) => {
  const 通道 = 甲.通道;
  let 变 = 0;
  const 总 = 甲.宽 * 甲.高;
  for (let 序 = 0; 序 < 总; 序++) {
    const 基 = 序 * 通道;
    const 亮甲 = (0.2126 * 甲.像素[基] + 0.7152 * 甲.像素[基 + 1] + 0.0722 * 甲.像素[基 + 2]) / 255;
    const 亮乙 = (0.2126 * 乙.像素[基] + 0.7152 * 乙.像素[基 + 1] + 0.0722 * 乙.像素[基 + 2]) / 255;
    if (亮乙 - 亮甲 > 0.015) 变++;
  }
  return Number((变 / 总).toFixed(4));
};

try {
  浏览器 = await chromium.launch({
    executablePath: process.env.GTA6_CHROME_PATH || 'C:/Program Files/Google/Chrome/Application/chrome.exe',
    headless: false,
    args: ['--enable-unsafe-webgpu', '--ignore-gpu-blocklist', '--enable-features=Vulkan', '--no-first-run', '--no-default-browser-check', '--mute-audio', '--disable-background-timer-throttling', '--disable-backgrounding-occluded-windows', '--disable-renderer-backgrounding', '--window-size=1320,840']
  });
  for (const 档位 of ['low', 'medium']) {
    const 上下文 = await 浏览器.newContext({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: 1 });
    await 上下文.addInitScript(({ 令牌值, 档 }) => {
      localStorage.setItem('leonida.token', 令牌值);
      localStorage.setItem('leonida.character', 'lucia');
      localStorage.setItem('leonida.tutorial.enabled', '0');
      localStorage.setItem('leonida.autoLogin', '1');
      localStorage.setItem('leonida.quality', 档);
      localStorage.setItem('leonida.adaptive', '0');
      localStorage.setItem('leonida.fps', '0');
      localStorage.setItem('leonida.render-scale', '1');
      localStorage.setItem('leonida.sound', '0');
    }, { 令牌值: 令牌, 档: 档位 });
    const page = await 上下文.newPage();
    await page.goto(网页地址, { waitUntil: 'domcontentloaded', timeout: 120000 });
    await page.waitForFunction(() => document.getElementById('loading-overlay')?.classList.contains('hidden') === true, null, { timeout: 180000 });
    await page.waitForTimeout(2500);
    await page.evaluate(() => {
      const 管理 = window.__game?.controllerManager;
      管理?.setMode?.('person');
      管理?.teleportActiveTo?.(4, 480, 0);
    });
    await page.waitForTimeout(2200);
    await page.evaluate(() => {
      const 相机 = window.__game?.cameraSystem;
      if (!相机) return;
      相机.相机偏航 = Math.PI;
      相机._偏航参照 = Math.PI;
      相机.orbitPitchOffset = 0.05;
    });
    await page.waitForTimeout(4000);
    const 开 = resolve(输出目录, `阴影-${档位}-开.png`);
    const 关 = resolve(输出目录, `阴影-${档位}-关.png`);
    await page.screenshot({ path: 开 });
    await page.evaluate(() => {
      window.dispatchEvent(new CustomEvent('leonida:quality', {
        detail: { 档位: window.__game?.quality?.档位, 帧率上限: 0, 开关: { 阴影: false, 反射: true, 环境光遮蔽: true, 泛光: true, 云: true, 粒子: true, 植被: true }, 自适应: false, 缩放比例: 1 }
      }));
    });
    await page.waitForTimeout(4000);
    await page.screenshot({ path: 关 });
    const 占比 = 亮度差(读PNG(开), 读PNG(关));
    结果.项.push({ 档位, 阴影像素占比: 占比, 开: 开.replaceAll('\\', '/'), 关: 关.replaceAll('\\', '/') });
    记(档位, 占比);
    await 上下文.close();
  }
} finally {
  try { await 浏览器?.close(); } catch {}
  结束子进程();
  await new Promise(延迟 => setTimeout(延迟, 1200));
  清理端口(网页端口);
  清理端口(服务端口);
  杀残留取证浏览器();
  清理旧临时配置目录(0);
}

await writeFile(resolve(输出目录, '阴影占比.json'), JSON.stringify(结果, null, 2), 'utf8');
console.log(JSON.stringify(结果.项, null, 2));
process.exit(0);
