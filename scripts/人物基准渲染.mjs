import { chromium } from 'playwright';
import { mkdir, writeFile, rm } from 'node:fs/promises';
import { spawn, execSync } from 'node:child_process';
import { resolve } from 'node:path';
import { 拿浏览器锁, 放浏览器锁 } from './浏览器锁.mjs';

const 输出目录 = resolve('临时文件/人物核验');
const 端口 = Number(process.env.GTA6_基准端口 || 5191);
const 地址 = `http://127.0.0.1:${端口}/scripts/人物基准页面.html`;
const 子进程 = [];

function 记(...内容) { console.log('[人物基准]', ...内容); }

function 清端口(端口号) {
  try {
    const 输出 = execSync(`netstat -ano | findstr ":${端口号} .*LISTENING"`, { encoding: 'utf8', shell: 'cmd.exe' });
    for (const 进程号 of [...new Set(输出.split('\n').map(行 => 行.trim().split(/\s+/).pop()).filter(值 => /^\d+$/.test(值) && 值 !== '0'))]) {
      let 命令 = '';
      try { 命令 = execSync(`powershell -NoProfile -Command "(Get-CimInstance Win32_Process -Filter 'ProcessId=${进程号}').CommandLine"`, { encoding: 'utf8' }); } catch {}
      if (/GTA6内测版|jam_|vite\.js/i.test(命令) && !/和我恋爱吧|lianaiba/i.test(命令)) execSync(`taskkill /PID ${进程号} /T /F`, { stdio: 'ignore', shell: 'cmd.exe' });
    }
  } catch {}
}


const 已拿锁 = await 拿浏览器锁('人物一致性核验-基准', 600000, 记);
if (!已拿锁) { 记('浏览器锁等待超时'); process.exit(2); }

try {
  await mkdir(输出目录, { recursive: true });
  清端口(端口);
  await new Promise(完成 => setTimeout(完成, 600));
  子进程.push(spawn(process.execPath, ['node_modules/vite/bin/vite.js', '--port', String(端口), '--host', '127.0.0.1', '--strictPort'], { stdio: 'ignore', env: { ...process.env, GTA6_PREFIX: '' } }));
  for (let 次数 = 0; 次数 < 120; 次数++) {
    await new Promise(完成 => setTimeout(完成, 500));
    try { const 响应 = await fetch(地址, { signal: AbortSignal.timeout(1200) }); if (响应.ok) break; } catch {}
  }
  const 浏览器 = await chromium.launch({
    executablePath: process.env.GTA6_CHROME_PATH || 'C:/Program Files/Google/Chrome/Application/chrome.exe',
    headless: false,
    args: ['--enable-unsafe-webgpu', '--ignore-gpu-blocklist', '--no-first-run', '--mute-audio']
  });
  const 上下文 = await 浏览器.newContext({ viewport: { width: 1000, height: 1400 }, deviceScaleFactor: 1 });
  const 页 = await 上下文.newPage();
  const 错误 = [];
  页.on('pageerror', 错 => 错误.push(`pageerror:${错.message}`));
  页.on('console', 消息 => { if (消息.type() === 'error') 错误.push(`console:${消息.text()}`); });
  await 页.goto(地址, { waitUntil: 'domcontentloaded' });
  await 页.waitForFunction(() => window.__基准?.就绪 === true, null, { timeout: 180000 });
  const 清单 = {};
  for (const 角色 of ['lucia', 'jason']) {
    const 信息 = await 页.evaluate(async (角色) => window.__基准.构建(角色), 角色);
    for (const 方位 of [0, 90, 180, 270]) {
      await 页.evaluate((方位) => window.__基准.设方位(方位), 方位);
      await 页.evaluate(() => window.__基准.平涂(true));
      await 页.waitForTimeout(150);
      await 页.screenshot({ path: `${输出目录}/基准-${角色}-方位${方位}-平涂.png` });
      await 页.evaluate((方位) => window.__基准.设方位(方位), 方位);
      await 页.evaluate(() => window.__基准.平涂(false));
      await 页.waitForTimeout(150);
      await 页.screenshot({ path: `${输出目录}/基准-${角色}-方位${方位}-原材质.png` });
    }
    清单[角色] = 信息;
    记(角色, JSON.stringify(信息));
    const 管线信息 = await 页.evaluate(async (角色) => window.__基准.构建(角色, '游戏管线'), 角色);
    记('管线', 角色, JSON.stringify(管线信息));
    for (const 方位 of [0, 90, 180, 270]) {
      await 页.evaluate((方位) => window.__基准.设方位(方位), 方位);
      await 页.evaluate(() => window.__基准.平涂(true));
      await 页.waitForTimeout(150);
      await 页.screenshot({ path: `${输出目录}/管线-${角色}-方位${方位}-平涂.png` });
      await 页.evaluate((方位) => window.__基准.设方位(方位), 方位);
      await 页.evaluate(() => window.__基准.平涂(false));
      await 页.waitForTimeout(150);
      await 页.screenshot({ path: `${输出目录}/管线-${角色}-方位${方位}-原材质.png` });
    }
    清单[角色].管线 = 管线信息;
  }
  await 页.evaluate(async () => { await window.__基准.构建('lucia'); await window.__基准.设方位(0); await window.__基准.平涂(true); return true; });
  const 待机 = await 页.evaluate(() => window.__基准.播动画('idle'));
  记('待机', JSON.stringify(待机));
  await 页.waitForTimeout(200);
  await 页.screenshot({ path: `${输出目录}/基准-lucia-待机-平涂.png` });
  await 页.evaluate(() => window.__基准.平涂(false));
  await 页.evaluate(() => window.__基准.播动画('idle'));
  await 页.waitForTimeout(200);
  await 页.screenshot({ path: `${输出目录}/基准-lucia-待机-原材质.png` });
  await 页.evaluate(async () => { await window.__基准.构建('lucia', '游戏管线'); window.__基准.设方位(0); window.__基准.平涂(true); return window.__基准.播动画('idle'); });
  await 页.waitForTimeout(200);
  await 页.screenshot({ path: `${输出目录}/管线-lucia-待机-平涂.png` });
  await 页.evaluate(() => window.__基准.平涂(false));
  await 页.evaluate(() => window.__基准.播动画('idle'));
  await 页.waitForTimeout(200);
  await 页.screenshot({ path: `${输出目录}/管线-lucia-待机-原材质.png` });
  const 待机j = await 页.evaluate(async () => { await window.__基准.构建('jason'); window.__基准.设方位(0); window.__基准.平涂(true); return window.__基准.播动画('idle'); });
  记('待机jason', JSON.stringify(待机j));
  await 页.waitForTimeout(200);
  await 页.screenshot({ path: `${输出目录}/基准-jason-待机-平涂.png` });
  await 页.evaluate(() => window.__基准.平涂(false));
  await 页.evaluate(() => window.__基准.播动画('idle'));
  await 页.waitForTimeout(200);
  await 页.screenshot({ path: `${输出目录}/基准-jason-待机-原材质.png` });
  await writeFile(`${输出目录}/基准信息.json`, JSON.stringify({ 清单, 错误, 尺寸: { 宽: 1000, 高: 1400, 视场角: 30, 竖向占比: 0.8 } }, null, 2));
  记('错误', JSON.stringify(错误));
  await 上下文.close();
  await 浏览器.close();
} finally {
  for (const 子 of 子进程) { try { spawn('taskkill', ['/pid', String(子.pid), '/T', '/F'], { stdio: 'ignore' }); } catch {} try { 子.kill(); } catch {} }
  清端口(端口);
  放浏览器锁();
}
