import { chromium } from 'playwright';
import { mkdir, writeFile } from 'node:fs/promises';
import { rmSync } from 'node:fs';
import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';
import { spawn, execSync } from 'node:child_process';
import { resolve } from 'node:path';

process.env.GTA6_JWT_SECRET ||= 'local-development-secret-change-me-32-bytes-minimum';
const 引入 = createRequire(import.meta.url);
const { tsImport } = await import(pathToFileURL(引入.resolve('tsx/esm/api')).href);
const { 本地账号桥 } = await tsImport(pathToFileURL(resolve('server/persistence/账号桥接.ts')).href, import.meta.url);
const 桥 = 本地账号桥();
const 票 = 桥.sign('11111111-1111-4111-8111-111111111111', 'LUCIA_HUD');

const 端口世界 = Number(process.env.GTA6_WORLD_PORT || 8792);
const 端口页面 = Number(process.env.GTA6_DEV_PORT || 5182);
const 地址 = `http://127.0.0.1:${端口页面}/`;
const 输出目录 = resolve('临时文件/HUD提示取证');
const 进程表 = {};
const 结果 = { 帧: [], 事件: [], 判据: {}, 错误: [] };

function 记(...内容) { console.log('[HUD提示取证]', ...内容); }

function 清理端口(端口) {
  try {
    const 输出 = execSync(`netstat -ano | findstr ":${端口} .*LISTENING"`, { encoding: 'utf8', shell: 'cmd.exe' });
    for (const 进程号 of [...new Set(输出.split('\n').map(行 => 行.trim().split(/\s+/).pop()).filter(值 => /^\d+$/.test(值)))]) {
      if (String(进程号) === String(process.pid)) continue;
      try {
        const 命令行 = execSync(`powershell -NoProfile -Command "(Get-CimInstance Win32_Process -Filter 'ProcessId=${进程号}').CommandLine"`, { encoding: 'utf8' });
        if (/GTA6内测版|世界服务|vite\.js/i.test(命令行) && !/lianaiba/i.test(命令行)) execSync(`taskkill /PID ${进程号} /T /F`, { stdio: 'ignore', shell: 'cmd.exe' });
      } catch {}
    }
  } catch {}
}

async function 启动服务() {
  清理端口(端口世界);
  清理端口(端口页面);
  await new Promise(完成 => setTimeout(完成, 900));
  const 环境 = { ...process.env, GTA6_ACCOUNT_MODE: 'local', GTA6_SQLITE_PATH: resolve('临时文件/HUD提示取证/取证.sqlite'), GTA6_JWT_SECRET: process.env.GTA6_JWT_SECRET, PORT: String(端口世界), GTA6_WORLD_PORT: String(端口世界), GTA6_DEV_PORT: String(端口页面) };
  进程表.世界 = spawn(process.execPath, ['--import', 'tsx', 'server/网络/世界服务.ts'], { stdio: 'ignore', env: 环境 });
  进程表.页面 = spawn(process.execPath, ['node_modules/vite/bin/vite.js', '--port', String(端口页面), '--host', '127.0.0.1', '--strictPort'], { stdio: 'ignore', env: 环境 });
  for (let 次数 = 0; 次数 < 150; 次数++) {
    await new Promise(完成 => setTimeout(完成, 500));
    try { const 页面 = await fetch(地址, { signal: AbortSignal.timeout(1200) }); if (页面.ok) return; } catch {}
  }
  throw new Error('取证服务启动失败');
}

await mkdir(输出目录, { recursive: true });
for (const 后缀 of ['', '-wal', '-shm']) { try { rmSync(resolve(`临时文件/HUD提示取证/取证.sqlite${后缀}`), { force: true }); } catch {} }
await 启动服务();
const 浏览器 = await chromium.launch({ executablePath: process.env.GTA6_CHROME_PATH || 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: false, args: ['--enable-unsafe-webgpu', '--ignore-gpu-blocklist', '--no-first-run', '--mute-audio'] });
const 上下文 = await 浏览器.newContext({ viewport: { width: 1280, height: 720 } });
await 上下文.addInitScript(({ 票值 }) => {
  localStorage.setItem('leonida.token', 票值);
  localStorage.setItem('leonida.character', 'lucia');
  localStorage.setItem('leonida.tutorial.enabled', '0');
  localStorage.setItem('leonida.autoLogin', '1');
}, { 票值: 票 });
const 页 = await 上下文.newPage();
页.on('pageerror', 错 => 结果.错误.push(`pageerror:${错.message}`));
页.on('console', 消息 => { if (消息.type() === 'error') 结果.错误.push(`console:${消息.text()}`); });
const 服务端帧 = [];
页.on('websocket', 套接 => { 套接.on('framereceived', 帧 => { if (typeof 帧.payload === 'string') { 服务端帧.push(帧.payload); if (服务端帧.length > 4000) 服务端帧.shift(); } }); });

const 等 = 毫秒 => new Promise(完成 => setTimeout(完成, 毫秒));

async function 就绪() {
  await 页.goto(地址, { waitUntil: 'domcontentloaded' });
  await 页.waitForFunction(() => document.getElementById('entry-screen')?.classList.contains('hidden') === true && window.__leonidaWorld?.快照?.self, null, { timeout: 180000 });
  await 等(800);
}

async function 装钩子() {
  await 页.evaluate(() => {
    const 世界 = window.__leonidaWorld;
    const 界面 = 世界?.HUD;
    if (!界面 || 界面.__钩子) return;
    界面.__钩子 = true;
    window.__更新记录 = [];
    const 原 = 界面.更新.bind(界面);
    界面.更新 = (状态 = {}, 模式 = 'explore') => {
      window.__更新记录.push({
        t: Math.round(performance.now()),
        入参提示: 状态.interaction ?? null,
        入参载具: 状态.vehicleId ?? null,
        快照载具: window.__leonidaWorld?.快照?.self?.vehicleId ?? null,
        控制模式: window.__game?.controllerManager?.activeMode ?? null,
        文本模式: 模式
      });
      if (window.__更新记录.length > 6000) window.__更新记录.shift();
      return 原(状态, 模式);
    };
  });
}

async function 取更新记录() {
  return 页.evaluate(() => { const 列 = window.__更新记录 || []; window.__更新记录 = []; return 列; });
}

async function 开始采样() {
  await 页.evaluate(() => {
    window.__hud采样 = [];
    window.__hud采样中 = true;
    let 上一提示 = null;
    const 循环 = () => {
      if (!window.__hud采样中) return;
      const 节点 = document.getElementById('interaction-text');
      const 框 = document.getElementById('interaction-hints');
      const 自 = window.__leonidaWorld?.快照?.self || {};
      const 项 = {
        t: Math.round(performance.now()),
        提示可见: !!框 && !框.classList.contains('hidden'),
        提示文本: 节点?.textContent ?? '',
        载具: 自.vehicleId ?? null,
        座位: 自.vehicleSeat ?? null,
        服务端模式: 自.本地模式 ?? null,
        控制模式: window.__game?.controllerManager?.activeMode ?? null,
        游戏态: document.body.dataset.gameState ?? null,
        取款机可见: !document.getElementById('atm-hint')?.classList.contains('hidden'),
        取款机文本: document.getElementById('atm-hint')?.textContent ?? ''
      };
      if (项.提示文本 !== 上一提示) { 项.变化 = true; 上一提示 = 项.提示文本; }
      window.__hud采样.push(项);
      requestAnimationFrame(循环);
    };
    requestAnimationFrame(循环);
  });
}

async function 停采样() {
  return 页.evaluate(() => { window.__hud采样中 = false; const 列 = window.__hud采样 || []; window.__hud采样 = []; return 列; });
}

async function 状态() {
  return 页.evaluate(() => {
    const 快 = window.__leonidaWorld?.快照;
    const 自 = 快?.self || {};
    return {
      位置: 自.position ? { x: 自.position.x, y: 自.position.y, z: 自.position.z } : null,
      载具: 自.vehicleId ?? null,
      座位: 自.vehicleSeat ?? null,
      服务端模式: 自.本地模式 ?? null,
      控制模式: window.__game?.controllerManager?.activeMode ?? null,
      载具们: (快?.entities || []).filter(体 => 体.kind === 'vehicle').map(体 => ({ id: 体.id, variant: 体.variant, position: 体.position ? { x: 体.position.x, z: 体.position.z } : null }))
    };
  });
}

async function 传送(目的地) {
  await 页.evaluate(编号 => window.dispatchEvent(new CustomEvent('leonida:teleport-request', { detail: 编号 })), 目的地);
  await 等(1500);
}

async function 截图(名称) {
  const 文件 = resolve(输出目录, `${名称}.png`);
  await 页.screenshot({ path: 文件 });
  return 文件.replaceAll('\\', '/');
}

try {
  await 就绪();
  记('页面就绪');
  const 初态 = await 状态();
  记('初始位置', JSON.stringify(初态.位置), '载具', String(初态.载具));
  await 传送('helipad');
  await 等(2500);
  const 落位 = await 状态();
  const 车 = 落位.载具们
    .filter(体 => 体.position)
    .sort((甲, 乙) => Math.hypot(甲.position.x - 落位.位置.x, 甲.position.z - 落位.位置.z) - Math.hypot(乙.position.x - 落位.位置.x, 乙.position.z - 落位.位置.z))[0];
  if (!车) throw new Error('停机坪没有同步到载具');
  记('贴车落位', JSON.stringify(落位.位置), '载具', 车.id, 车.variant, '距车', Math.hypot(落位.位置.x - 车.position.x, 落位.位置.z - 车.position.z).toFixed(2));

  await 装钩子();
  await 开始采样();
  const 停机坪读数 = await 页.evaluate(() => ({
    取款机可见: !document.getElementById('atm-hint')?.classList.contains('hidden'),
    取款机文本: document.getElementById('atm-hint')?.textContent ?? '',
    交互文本: document.getElementById('interaction-text')?.textContent ?? '',
    快照载具: window.__leonidaWorld?.快照?.self?.vehicleId ?? null,
    四米内载具: (window.__leonidaWorld?.快照?.entities || []).filter(体 => 体.kind === 'vehicle' && 体.position).map(体 => ({ id: 体.id, 距离: Number(Math.hypot(体.position.x - window.__leonidaWorld.快照.self.position.x, 体.position.z - window.__leonidaWorld.快照.self.position.z).toFixed(2)) }))
  }));
  await 截图('01-停机坪贴身');
  记('停机坪贴身读数', JSON.stringify(停机坪读数));
  结果.判据.停机坪贴身 = 停机坪读数;

  const 站点读数 = async () => 页.evaluate(() => {
    const 自 = window.__leonidaWorld?.快照?.self;
    const 载具们 = (window.__leonidaWorld?.快照?.entities || []).filter(体 => 体.kind === 'vehicle' && 体.position);
    const 最近距离 = 载具们.length ? Math.min(...载具们.map(体 => Math.hypot(体.position.x - 自.position.x, 体.position.z - 自.position.z))) : null;
    return {
      位置: 自.position ? { x: Number(自.position.x.toFixed(2)), z: Number(自.position.z.toFixed(2)) } : null,
      距最近载具: 最近距离 === null ? null : Number(最近距离.toFixed(2)),
      取款机可见: !document.getElementById('atm-hint')?.classList.contains('hidden'),
      取款机文本: document.getElementById('atm-hint')?.textContent ?? '',
      交互文本: document.getElementById('interaction-text')?.textContent ?? ''
    };
  });

  await 传送('haibin');
  await 等(2500);
  const 海滨读数 = await 站点读数();
  await 截图('02-海滨取款机');
  记('海滨取款机读数', JSON.stringify(海滨读数));
  结果.判据.海滨对照 = 海滨读数;

  await 传送('helipad');
  await 等(2600);
  await 页.keyboard.press('KeyE');
  for (let 次数 = 0; 次数 < 60; 次数++) { const 态 = await 状态(); if (态.载具) break; await 等(120); }
  const 上车 = await 状态();
  记('上车', String(上车.载具), 上车.座位, '控制模式', String(上车.控制模式));
  await 等(1200);
  await 页.keyboard.press('KeyE');
  await 等(2600);
  for (let 轮 = 0; 轮 < 8; 轮++) {
    await 页.keyboard.press('KeyE');
    await 等(700);
    await 页.keyboard.press('KeyE');
    await 等(700);
  }
  const 下车 = await 状态();
  记('下车', String(下车.载具), '控制模式', String(下车.控制模式), '位置', JSON.stringify(下车.位置));
  const 帧一 = await 停采样();

  await 等(400);
  await 传送('shizhongxin');
  await 等(1500);
  await 开始采样();
  await 页.keyboard.down('KeyW');
  await 等(2500);
  await 页.keyboard.up('KeyW');
  const 帧二 = await 停采样();

  const 更新列 = await 取更新记录();
  const 全帧 = [...帧一, ...帧二];
  结果.帧 = 全帧;
  const 错位 = 全帧.filter(帧 => 帧.提示文本 === '下车' && 帧.载具 === null);
  const 错位步行 = 全帧.filter(帧 => 帧.提示文本 === '下车' && 帧.控制模式 === 'person');
  const 变化 = 全帧.filter(帧 => 帧.变化);
  结果.判据 = {
    总帧数: 全帧.length,
    提示变化次数: 变化.length,
    提示变化: 变化.map(帧 => ({ t: 帧.t, 文本: 帧.提示文本, 载具: 帧.载具, 控制模式: 帧.控制模式 })),
    下车文案而载具为空帧数: 错位.length,
    下车文案而控制模式为步行帧数: 错位步行.length,
    下车文案而载具为空样例: 错位.slice(0, 8),
    下车文案而步行样例: 错位步行.slice(0, 8),
    更新次数: 更新列.length,
    入参下车而快照载具为空: 更新列.filter(项 => 项.入参提示 === '下车' && 项.快照载具 === null).length,
    入参下车而快照载具为空样例: 更新列.filter(项 => 项.入参提示 === '下车' && 项.快照载具 === null).slice(0, 10),
    入参载具空而文本下车: 更新列.filter(项 => 项.入参提示 === '下车' && 项.入参载具 === null).length,
    快照载具与入参载具不一致: 更新列.filter(项 => (项.入参载具 ?? null) !== (项.快照载具 ?? null)).slice(0, 10)
  };
  await writeFile(resolve(输出目录, '更新记录.json'), JSON.stringify(更新列, null, 2), 'utf8');
  记('判据', JSON.stringify(结果.判据, null, 0));
} catch (错) {
  结果.错误.push(`脚本:${错.message}`);
  记('失败', 错.message);
} finally {
  try { await 页.screenshot({ path: resolve(输出目录, '末帧.png') }); } catch {}
  await writeFile(resolve(输出目录, '取证结果.json'), JSON.stringify(结果, null, 2), 'utf8');
  await 浏览器.close();
  for (const 进程 of Object.values(进程表)) { try { 进程.kill(); } catch {} }
}
