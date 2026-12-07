import { chromium } from 'playwright';
import { mkdir, writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';
import { spawn, execSync } from 'node:child_process';
import { resolve } from 'node:path';
import { 拿浏览器锁, 放浏览器锁 } from './浏览器锁.mjs';

process.env.GTA6_JWT_SECRET ||= 'local-development-secret-change-me-32-bytes-minimum';
const 引入 = createRequire(import.meta.url);
const { tsImport } = await import(pathToFileURL(引入.resolve('tsx/esm/api')).href);
const { 本地账号桥 } = await tsImport(pathToFileURL(resolve('server/persistence/账号桥接.ts')).href, import.meta.url);
const 票 = 本地账号桥().sign('11111111-1111-4111-8111-111111111111', 'LUCIA_RUN');

const 端口世界 = Number(process.env.GTA6_WORLD_PORT || 8829);
const 端口页面 = Number(process.env.GTA6_DEV_PORT || 5329);
const 角色 = process.env.GTA6_CHARACTER || 'lucia';
const 输出目录 = resolve('临时文件/人物核验');
const 子进程 = [];
const 结果 = { 角色, 身份: {}, 原身份: {}, 机位: {}, 错误: [] };
const 记 = (...内容) => console.log('[人物轮廓]', ...内容);

const 清端口 = (端口) => {
  try {
    const 输出 = execSync(`netstat -ano | findstr ":${端口} .*LISTENING"`, { encoding: 'utf8', shell: 'cmd.exe' });
    for (const 进程号 of [...new Set(输出.split('\n').map(行 => 行.trim().split(/\s+/).pop()).filter(值 => /^\d+$/.test(值) && 值 !== '0'))]) {
      let 命令 = '';
      try { 命令 = execSync(`powershell -NoProfile -Command "(Get-CimInstance Win32_Process -Filter 'ProcessId=${进程号}').CommandLine"`, { encoding: 'utf8' }); } catch {}
      if (/jam_|vite\.js|世界服务/i.test(命令) && !/和我恋爱吧|lianaiba/i.test(命令)) execSync(`taskkill /PID ${进程号} /T /F`, { stdio: 'ignore', shell: 'cmd.exe' });
    }
  } catch {}
};

if (!await 拿浏览器锁('人物一致性核验-隔离轮廓', 600000, 记)) process.exit(2);
let 浏览器 = null;
try {
  await mkdir(输出目录, { recursive: true });
  清端口(端口世界); 清端口(端口页面);
  await new Promise(完成 => setTimeout(完成, 800));
  const 环境 = {
    ...process.env, GTA6_PREFIX: '', GTA6_ACCOUNT_MODE: 'local',
    GTA6_SQLITE_PATH: resolve('临时文件/人物核验/取证.sqlite'),
    GTA6_JWT_SECRET: process.env.GTA6_JWT_SECRET,
    PORT: String(端口世界), GTA6_WORLD_PORT: String(端口世界), GTA6_DEV_PORT: String(端口页面)
  };
  子进程.push(spawn(process.execPath, ['--import', 'tsx', 'server/网络/世界服务.ts'], { stdio: 'ignore', env: 环境 }));
  子进程.push(spawn(process.execPath, ['node_modules/vite/bin/vite.js', '--port', String(端口页面), '--host', '127.0.0.1', '--strictPort'], { stdio: 'ignore', env: 环境 }));
  for (let 次 = 0; 次 < 180; 次++) { await new Promise(完成 => setTimeout(完成, 500)); try { const 响应 = await fetch(`http://127.0.0.1:${端口页面}/`, { signal: AbortSignal.timeout(1500) }); if (响应.ok) break; } catch {} }

  浏览器 = await chromium.launch({
    executablePath: process.env.GTA6_CHROME_PATH || 'C:/Program Files/Google/Chrome/Application/chrome.exe',
    headless: false,
    args: ['--enable-unsafe-webgpu', '--ignore-gpu-blocklist', '--no-first-run', '--mute-audio']
  });
  const 上下文 = await 浏览器.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 });
  await 上下文.addInitScript(({ 票值, 角色 }) => {
    localStorage.setItem('leonida.token', 票值);
    localStorage.setItem('leonida.character', 角色);
    localStorage.setItem('leonida.tutorial.enabled', '0');
    localStorage.setItem('leonida.autoLogin', '1');
  }, { 票值: 票, 角色 });
  const 页 = await 上下文.newPage();
  页.on('pageerror', 错 => 结果.错误.push(`pageerror:${错.message}`));
  页.on('console', 消息 => { if (消息.type() === 'error') 结果.错误.push(`console:${消息.text().slice(0, 200)}`); });
  await 页.goto(`http://127.0.0.1:${端口页面}/?人物取证=1`, { waitUntil: 'domcontentloaded' });
  await 页.waitForFunction(() => Boolean(window.__人物取证), null, { timeout: 300000 });
  await new Promise(完成 => setTimeout(完成, 3000));
  结果.身份 = await 页.evaluate(() => window.__人物取证.身份());
  结果.原身份 = await 页.evaluate(() => window.__人物取证.原身份());
  记('身份', JSON.stringify(结果.身份), '原身份', JSON.stringify(结果.原身份));

  await 页.evaluate(() => {
    const 画布 = window.__game.renderer.domElement;
    const 隐藏 = (节点) => {
      for (const 子 of [...节点.children]) {
        if (子 === 画布 || (子.contains && 子.contains(画布))) 隐藏(子);
        else 子.style.visibility = 'hidden';
      }
    };
    隐藏(document.body);
    return true;
  });

  for (const 方位 of [0, 90, 180, 270]) {
    结果.机位[`方位${方位}`] = await 页.evaluate((度) => window.__人物取证.设方位(度), 方位);
    await new Promise(完成 => setTimeout(完成, 1500));
    await 页.screenshot({ path: `${输出目录}/游戏内-${角色}-方位${方位}-平涂.png`, timeout: 90000, animations: 'disabled' });
    记('拍', `方位${方位}`);
  }
  await writeFile(`${输出目录}/游戏内信息-${角色}.json`, JSON.stringify(结果, null, 2));
  记('错误', JSON.stringify(结果.错误.slice(0, 4)));
} finally {
  try { if (浏览器) await 浏览器.close(); } catch {}
  for (const 子 of 子进程) { try { spawn('taskkill', ['/pid', String(子.pid), '/T', '/F'], { stdio: 'ignore' }); } catch {} try { 子.kill(); } catch {} }
  清端口(端口世界); 清端口(端口页面);
  放浏览器锁();
}
