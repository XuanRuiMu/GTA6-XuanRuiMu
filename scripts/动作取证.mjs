import { chromium } from 'playwright';
import { mkdir, writeFile } from 'node:fs/promises';
import { spawn, execSync } from 'node:child_process';

const 端口 = 5180;
const 地址 = `http://127.0.0.1:${端口}/scripts/动作取证页面.html`;
const 服务 = [];
function 清端口() {
  try {
    const 输出 = execSync(`netstat -ano | findstr ":${端口} .*LISTENING"`, { encoding: 'utf8', shell: 'cmd.exe' });
    for (const 进程 of [...new Set(输出.split('\n').map(行 => 行.trim().split(/\s+/).pop()).filter(pid => /^\d+$/.test(pid)))]) {
      let 命令 = '';
      try { 命令 = execSync(`powershell -NoProfile -Command "(Get-CimInstance Win32_Process -Filter 'ProcessId=${进程}').CommandLine"`, { encoding: 'utf8' }); } catch {}
      if (/GTA6内测版|vite\.js/i.test(命令) && !/和我恋爱吧|lianaiba/i.test(命令)) execSync(`taskkill /PID ${进程} /T /F`, { stdio: 'ignore', shell: 'cmd.exe' });
    }
  } catch {}
}
async function 起服务() {
  清端口();
  await new Promise(r => setTimeout(r, 500));
  服务.push(spawn(process.execPath, ['node_modules/vite/bin/vite.js', '--port', String(端口), '--host', '127.0.0.1', '--strictPort'], { stdio: 'ignore', env: { ...process.env } }));
  for (let i = 0; i < 90; i++) { await new Promise(r => setTimeout(r, 500)); try { const r = await fetch(地址, { signal: AbortSignal.timeout(1000) }); if (r.ok) return; } catch {} }
  throw new Error('START_FAILED');
}
await 起服务();
await mkdir('./临时文件/动作预览', { recursive: true });
const browser = await chromium.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: false, args: ['--enable-unsafe-webgpu', '--ignore-gpu-blocklist', '--enable-features=Vulkan', '--mute-audio', '--no-first-run'] });
const 结果 = {};
for (const 角色 of ['lucia', 'jason']) {
  const context = await browser.newContext({ viewport: { width: 520, height: 760 } });
  const page = await context.newPage();
  const 错误 = [];
  page.on('pageerror', e => 错误.push(e.message));
  page.on('console', m => { if (m.type() === 'error') 错误.push('console:' + m.text()); });
  await page.goto(地址, { waitUntil: 'domcontentloaded' });
  await page.waitForFunction(() => window.__动作状态?.就绪 === true, null, { timeout: 120000 });
  if (角色 === 'jason') {
    await page.evaluate(async () => { const 新 = await window.__动作状态.构建('jason'); window.__动作状态.动作表 = 新.动作表; });
  }
  const 清单 = await page.evaluate(() => ({ 动作数: window.__动作状态.动作表.size, 名: [...window.__动作状态.动作表.keys()] }));
  const 明细 = {};
  for (const 名 of ['idle', 'walk', 'run', 'sprint', 'jump', 'crouch', 'aim', 'fire', 'reload', 'hit', 'death', 'enterVehicle', 'exitVehicle', 'swim', 'climb']) {
    const 信息 = await page.evaluate((名) => window.__动作状态.播放(名, 0.4), 名);
    明细[名] = 信息;
    await page.waitForTimeout(120);
    await page.screenshot({ path: `./临时文件/动作预览/${角色}-${名}.png` });
  }
  结果[角色] = { 清单, 明细, 错误 };
  await context.close();
}
await writeFile('./临时文件/动作预览/结果.json', JSON.stringify(结果, null, 2));
console.log(JSON.stringify({ lucia: 结果.lucia.明细, 错误: { lucia: 结果.lucia.错误, jason: 结果.jason.错误 }, 动作数: { lucia: 结果.lucia.清单.动作数, jason: 结果.jason.清单.动作数 } }, null, 2).slice(0, 4000));
await browser.close();
for (const 子 of 服务) { try { spawn('taskkill', ['/pid', String(子.pid), '/T', '/F'], { stdio: 'ignore' }); } catch {} try { 子.kill(); } catch {} }
清端口();