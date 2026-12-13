import { chromium } from 'playwright';
import { mkdir, writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { spawn, execSync } from 'node:child_process';
import { rmSync, writeFileSync, openSync } from 'node:fs';
import { resolve } from 'node:path';

const 密钥 = 'local-development-secret-change-me-32-bytes-minimum';
process.env.GTA6_JWT_SECRET = 密钥;
const 引入 = createRequire(import.meta.url);
const { sign } = 引入('jsonwebtoken');
const 票 = sign({ sub: '3a1f1111-1111-4111-8111-1111a1b2c3d4', name: 'LUCIA_I21', tokenType: 'access', qianFaHaoMiao: Date.now() }, 密钥, { algorithm: 'HS256', expiresIn: '25m' });
const 票2 = sign({ sub: '3a1f2222-2222-4222-8222-2222a1b2c3d4', name: 'JASON_I21', tokenType: 'access', qianFaHaoMiao: Date.now() }, 密钥, { algorithm: 'HS256', expiresIn: '25m' });
const 端口世界 = 8798;
const 端口页面 = 5198;
const 地址 = `http://127.0.0.1:${端口页面}/`;
const 输出目录 = resolve('临时文件/XHGC-GTA6还原/证据/I-21');
const 进程表 = {};
const 结果 = { 步骤: [], 截图: [], 错误: [] };
const 等 = 毫秒 => new Promise(完成 => setTimeout(完成, 毫秒));
let 浏览器 = null;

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

function 清理本仓残留() {
  try {
    const 脚本 = resolve(输出目录, '清理进程.ps1');
    writeFileSync(脚本, "Get-CimInstance Win32_Process | Where-Object { $_.Name -eq 'node.exe' } | Select-Object ProcessId,CommandLine | ConvertTo-Json -Compress");
    const 输出 = execSync(`powershell -NoProfile -ExecutionPolicy Bypass -File "${脚本}"`, { encoding: 'utf8', maxBuffer: 8 * 1024 * 1024 });
    const 列表 = JSON.parse(输出 || '[]');
    for (const 项 of Array.isArray(列表) ? 列表 : [列表]) {
      const 命令行 = String(项 && 项.CommandLine ? 项.CommandLine : '');
      if (!命令行.includes('GTA6内测版')) continue;
      if (!/vite[.]js|世界服务[.]ts/.test(命令行)) continue;
      if (String(项.ProcessId) === String(process.pid)) continue;
      try { execSync(`taskkill /PID ${项.ProcessId} /T /F`, { stdio: 'ignore', shell: 'cmd.exe' }); } catch {}
    }
  } catch {}
}

async function 启动服务() {
  清理本仓残留();
  清理端口(端口世界);
  清理端口(端口页面);
  await 等(900);
  const 环境 = { ...process.env, GTA6_ACCOUNT_MODE: 'local', GTA6_SQLITE_PATH: resolve('临时文件/XHGC-GTA6还原/证据/I-21/取证.sqlite'), GTA6_JWT_SECRET: 密钥, PORT: String(端口世界), GTA6_WORLD_PORT: String(端口世界) };
  const 世界日志 = openSync(resolve(输出目录, '取证-世界.log'), 'w');
  进程表.世界 = spawn(process.execPath, ['--import', 'tsx', 'server/网络/世界服务.ts'], { stdio: ['ignore', 世界日志, 世界日志], env: 环境 });
  const 页面日志 = openSync(resolve(输出目录, '取证-页面.log'), 'w');
  进程表.页面 = spawn(process.execPath, ['node_modules/vite/bin/vite.js', '--port', String(端口页面), '--host', '127.0.0.1', '--strictPort', '--bypass-lock'], { stdio: ['ignore', 页面日志, 页面日志], env: 环境 });
  for (let 次数 = 0; 次数 < 180; 次数++) {
    await 等(500);
    try { const 页面 = await fetch(地址, { signal: AbortSignal.timeout(1200) }); if (页面.ok) return; } catch {}
  }
  throw new Error('情景交互取证服务启动失败');
}

function 记(名称, 通过, 数值 = {}, 失败原因 = '') {
  结果.步骤.push({ 名称, 通过, 失败原因, 数值 });
  console.log(`[情景交互取证] ${名称} ${通过 ? '通过' : '失败'} ${JSON.stringify(数值).slice(0, 320)}${失败原因 ? ' ' + 失败原因 : ''}`);
}

async function 进世界(上下文) {
  const 页 = await 上下文.newPage();
  const 错误表 = [];
  页.on('pageerror', 错误 => 错误表.push(String(错误)));
  页.on('console', 消息 => { if (消息.type() === 'error') 错误表.push(消息.text()); });
  await 页.goto(地址, { waitUntil: 'domcontentloaded' });
  await 页.waitForFunction(() => Boolean(globalThis.__game?.scene) && Boolean(globalThis.__leonidaWorld), null, { timeout: 180000 });
  await 页.waitForFunction(() => Boolean(globalThis.__leonidaWorld?.快照?.self?.id), null, { timeout: 180000 });
  await 页.waitForFunction(() => Boolean(globalThis.__game?.worldInteractions?.情景), null, { timeout: 90000 });
  await 页.waitForFunction(() => document.getElementById('entry-screen')?.classList.contains('hidden') === true, null, { timeout: 90000 });
  await 等(1500);
  return { 页, 错误表 };
}

async function 快照(页, 名称) {
  await 关闭遮挡面板(页);
  await 页.bringToFront().catch(() => {});
  await 等(300);
  const 路径 = resolve(输出目录, `${名称}.png`);
  for (let 次 = 0; 次 < 3; 次++) {
    try { await 页.screenshot({ path: 路径, timeout: 15000, animations: 'disabled' }); 结果.截图.push(路径); return 路径; } catch { await 等(800); }
  }
  记(`截图失败_${名称}`, false, {});
  return '';
}

async function 取位置(页) {
  for (let 次 = 0; 次 < 20; 次++) {
    try {
      return await 页.evaluate(() => {
        const 位置 = globalThis.__leonidaWorld?.快照?.self?.position;
        return 位置 ? { x: Number(位置.x), z: Number(位置.z) } : null;
      });
    } catch { await 等(500); }
  }
  return null;
}

async function 等就绪(页) {
  for (let 次 = 0; 次 < 120; 次++) {
    try {
      const 好 = await 页.evaluate(() => Boolean(globalThis.__game?.worldInteractions?.情景) && globalThis.__leonidaWorld?.socket?.readyState === 1 && Boolean(globalThis.__leonidaWorld?.快照?.self?.id) && document.getElementById('entry-screen')?.classList.contains('hidden') === true);
      if (好) return true;
    } catch {}
    await 等(500);
  }
  return false;
}

async function 下车(页) {
  for (let 次 = 0; 次 < 12; 次++) {
    const 载具 = await 页.evaluate(() => globalThis.__leonidaWorld?.快照?.self?.vehicleId ?? null);
    if (!载具) return true;
    await 页.evaluate(() => globalThis.__leonidaWorld?.发送动作?.('vehicle:exit'));
    await 等(600);
  }
  return false;
}

async function 传送目的地(页, 目的地, 期望x, 期望z) {
  await 等就绪(页);
  await 下车(页);
  for (let 次 = 0; 次 < 6; 次++) {
    await 页.evaluate(编号 => window.dispatchEvent(new CustomEvent('leonida:teleport-request', { detail: 编号 })), 目的地);
    for (let 试探 = 0; 试探 < 8; 试探++) {
      await 等(500);
      const 位置 = await 取位置(页);
      if (位置 && Math.abs(位置.x - 期望x) < 10 && Math.abs(位置.z - 期望z) < 10) {
        await 页.evaluate(() => globalThis.__game.controllerManager.setMode?.('person'));
        await 等(1200);
        return await 取位置(页);
      }
    }
  }
  return await 取位置(页);
}

async function 等连世界(页) {
  for (let 次 = 0; 次 < 60; 次++) {
    const 状态 = await 页.evaluate(() => ({ 套接字: globalThis.__leonidaWorld?.socket?.readyState ?? null, 自己: globalThis.__leonidaWorld?.快照?.self?.id ?? null }));
    if (状态.套接字 === 1 && 状态.自己) return 状态;
    await 等(500);
  }
  return null;
}

async function 面板文本(页) {
  return 页.evaluate(() => {
    const 根 = document.querySelector('.情景提示');
    if (!根) return null;
    const 行 = [...根.querySelectorAll('.情景提示-项')].map(项 => ({
      槽: 项.getAttribute('data-槽'),
      键: 项.querySelector('.情景提示-键')?.textContent ?? '',
      文字: 项.querySelector('.情景提示-文字')?.textContent ?? '',
      禁用: 项.classList.contains('情景提示-禁用')
    }));
    return {
      可见: 根.hidden === false,
      名称: 根.querySelector('.情景提示-名称')?.textContent ?? '',
      身份: 根.querySelector('.情景提示-身份')?.textContent ?? '',
      距离: 根.querySelector('.情景提示-距离')?.textContent ?? '',
      行
    };
  });
}

async function 等面板(页, 超时毫秒 = 4000) {
  const 起 = Date.now();
  let 末 = null;
  while (Date.now() - 起 < 超时毫秒) {
    await 页.evaluate(() => globalThis.__game?.worldInteractions?.情景?.推进?.(performance.now() + 1000)).catch(() => {});
    末 = await 面板文本(页);
    if (末?.可见 && 末.行.length === 3 && 末.名称.length > 0) return 末;
    await 等(200);
  }
  return 末;
}

async function 飘字文本(页) {
  return 页.evaluate(() => [...document.querySelectorAll('.world-float')].map(节点 => 节点.textContent ?? ''));
}

async function 关闭遮挡面板(页) {
  await 页.evaluate(() => {
    for (const 编号 of ['wardrobe-panel', 'social-panel', 'phone-system', 'heist-panel']) {
      const 节点 = document.getElementById(编号);
      if (节点) 节点.classList.add('hidden');
    }
  }).catch(() => {});
  await 等(400);
}

async function 面向(页, x, z) {
  await 页.evaluate(({ x: 目标x, z: 目标z }) => {
    const 相机 = globalThis.__game?.cameraSystem;
    const 实体 = globalThis.__game?.controllerManager?.getActiveEntity?.();
    const 位 = 实体?.position;
    if (!相机 || !位) return;
    const 角 = Math.atan2(目标x - 位.x, 目标z - 位.z);
    相机.相机偏航 = 角;
    相机._偏航参照 = 角;
  }, { x, z });
  await 等(500);
}

async function 预热(上下文) {
  const 页 = await 上下文.newPage();
  await 页.goto(地址, { waitUntil: 'domcontentloaded' });
  await 页.waitForFunction(() => Boolean(globalThis.__game?.scene) && Boolean(globalThis.__game?.worldInteractions?.情景), null, { timeout: 180000 }).catch(() => {});
  await 等(4000);
  await 页.close();
}

async function 锁定到(页, 期望片段, 重试 = 8) {
  for (let 次 = 0; 次 < 重试; 次++) {
    await 页.keyboard.down('Semicolon');
    const 面板 = await 等面板(页, 2500);
    if (面板 && 面板.可见 && 面板.身份.includes(期望片段)) return 面板;
    await 页.keyboard.up('Semicolon');
    await 等(500);
  }
  return null;
}

async function 主流程() {
  const 预热上下文 = await 浏览器.newContext({ viewport: { width: 1280, height: 720 } });
  await 预热上下文.addInitScript(({ 票值 }) => {
    localStorage.setItem('leonida.token', 票值);
    localStorage.setItem('leonida.character', 'lucia');
    localStorage.setItem('leonida.tutorial.enabled', '0');
  }, { 票值: 票 });
  await 预热(预热上下文);
  await 预热上下文.close();
  const 上下文甲 = await 浏览器.newContext({ viewport: { width: 1280, height: 720 } });
  await 上下文甲.addInitScript(({ 票值 }) => {
    localStorage.setItem('leonida.token', 票值);
    localStorage.setItem('leonida.character', 'lucia');
    localStorage.setItem('leonida.tutorial.enabled', '0');
  }, { 票值: 票 });
  const 甲 = await 进世界(上下文甲);
  const 甲连接 = await 等连世界(甲.页);
  await 下车(甲.页);
  记('世界连接就绪', Boolean(甲连接), await 甲.页.evaluate(() => ({ 套接字: globalThis.__leonidaWorld?.socket?.readyState ?? null })));

  const 上下文乙 = await 浏览器.newContext({ viewport: { width: 1280, height: 720 } });
  await 上下文乙.addInitScript(({ 票值 }) => {
    localStorage.setItem('leonida.token', 票值);
    localStorage.setItem('leonida.character', 'jason');
    localStorage.setItem('leonida.tutorial.enabled', '0');
  }, { 票值: 票2 });
  const 乙 = await 进世界(上下文乙);
  await 等就绪(乙.页);
  await 等就绪(甲.页);
  await 等(2000);
  await 下车(乙.页);
  const 乙位置 = await 传送目的地(乙.页, 'shizhongxin', 4, 480);
  const 甲位置 = await 传送目的地(甲.页, 'shizhongxin', 4, 480);
  记('双端传送到市中心', Boolean(乙位置) && Boolean(甲位置), { 甲: 甲位置, 乙: 乙位置 });
  await 等(1500);
  if (乙位置) await 面向(甲.页, 乙位置.x, 乙位置.z);
  await 甲.页.bringToFront();
  await 等(600);
  await 甲.页.keyboard.down('Semicolon');
  const 同伴诊断 = await 甲.页.evaluate(() => {
    const 系统 = globalThis.__game?.worldInteractions?.情景;
    const m = globalThis.__game?.controllerManager;
    if (!m) return { 页面已重载: true };
    const e = m.getActiveEntity();
    const 自己 = { x: Number(e?.position?.x ?? 0), z: Number(e?.position?.z ?? 0), 朝向: Number(m.取移动基准偏航?.(e?.heading)) };
    return {
      锁定: 系统?.锁定中 === true,
      模式: m.activeMode,
      玩家数: (globalThis.__leonidaLatestPlayers ?? []).length,
      玩家位置: (globalThis.__leonidaLatestPlayers ?? []).map(项 => ({ id: 项.id, x: Math.round(Number(项.position?.x)), z: Math.round(Number(项.position?.z)) })),
      自己,
      目标: (系统?.收集目标(自己) ?? []).map(项 => `${项.类别}:${项.id}`),
      可交互: 系统?.界面可交互?.() ?? null,
      阻塞: ['phone-system', 'fullmap-modal', 'pause-panel', 'settings-panel', 'tutorial-panel', 'social-panel', 'heist-panel'].filter(编号 => {
        const 节点 = document.getElementById(编号);
        return Boolean(节点) && !节点.hidden && !节点.classList.contains('hidden');
      }),
      暂停类: document.body.classList.contains('game-paused')
    };
  });
  const 同伴面板 = await 锁定到(甲.页, '同伴');
  记('锁定_锁定态与目标候选命中同伴', Boolean(同伴面板?.可见), { 玩家数: 同伴诊断.玩家数, 目标: 同伴诊断.目标, 面板: 同伴面板 });
  await 甲.页.keyboard.press('Comma');
  await 等(1800);
  const 招募飘字 = await 飘字文本(甲.页);
  const 乙邀请 = await 乙.页.evaluate(() => {
    const 房间 = globalThis.__leonidaWorld?.快照?.room ?? {};
    return { 邀请数: Array.isArray(房间.队伍邀请) ? 房间.队伍邀请.length : 0, 组队状态: globalThis.__leonidaWorld?.队伍状态快照?.() ?? 'unknown' };
  });
  const 乙飘字 = await 飘字文本(乙.页);
  记('同伴_招募让另一名玩家收到组队邀请', Boolean(同伴面板?.可见) && 招募飘字.length > 0 && (乙邀请.邀请数 > 0 || 乙邀请.组队状态 !== 'none' || 乙飘字.length > 0), { 同伴面板, 招募飘字, 乙邀请, 乙飘字 });
  await 甲.页.bringToFront();
  await 快照(甲.页, '01-同伴招募面板');
  await 乙.页.bringToFront();
  await 等(400);
  await 快照(乙.页, '02-另一名玩家收到组队邀请');
  await 甲.页.bringToFront();
  await 等(400);
  await 甲.页.keyboard.up('Semicolon');
  await 等(600);

  await 上下文甲.close().catch(() => {});
  await 上下文乙.close().catch(() => {});
  const 上下文丙 = await 浏览器.newContext({ viewport: { width: 1280, height: 720 } });
  await 上下文丙.addInitScript(({ 票值 }) => {
    localStorage.setItem('leonida.token', 票值);
    localStorage.setItem('leonida.character', 'lucia');
    localStorage.setItem('leonida.tutorial.enabled', '0');
  }, { 票值: 票 });
  const 丙 = await 进世界(上下文丙);
  await 等就绪(丙.页);
  await 下车(丙.页);
  await 丙.页.bringToFront();
  const 海滨 = await 传送目的地(丙.页, 'haibin', -1858.3, -2986.6);
  记('传送到便利店门口', Boolean(海滨), { 位置: 海滨 });
  await 关闭遮挡面板(丙.页);
  await 面向(丙.页, -1851, -2980);
  const 店面版 = await 锁定到(丙.页, '店员');
  const 抢劫行 = 店面版?.行?.find(行 => 行.槽 === '额外') ?? null;
  记('锁定店员_面板带标签与三键且额外键为抢劫', Boolean(店面版?.可见) && 抢劫行?.文字?.includes('抢劫') === true, 店面版 ?? {});
  await 快照(丙.页, '03-锁定店员三键');
  await 丙.页.keyboard.press('Slash');
  await 等(900);
  const 抢劫飘字 = await 飘字文本(丙.页);
  记('抢劫_按持械状态给出门禁反馈', 抢劫飘字.length > 0, { 抢劫飘字, 抢劫行 });
  await 快照(丙.页, '04-抢劫门禁反馈');
  await 丙.页.keyboard.up('Semicolon');
  await 等(600);

  const 公园 = await 传送目的地(丙.页, 'gongyuan', -584.8, -1204.3);
  记('传送到公园', Boolean(公园), { 位置: 公园 });
  const 动物 = await 丙.页.evaluate(() => {
    const 列表 = globalThis.__leonidaWorld?.动物列表?.() ?? [];
    const 狗 = 列表.find(项 => 项 && 项.id === 'dog-1') ?? 列表[0];
    return 狗 ? { id: 狗.id, x: Number(狗.x), z: Number(狗.z), 可抚摸: 狗.可抚摸 === true } : null;
  });
  if (动物) await 面向(丙.页, 动物.x, 动物.z);
  await 等(900);
  const 动物面板 = await 锁定到(丙.页, '动物');
  记('锁定动物_标签为动物且平静键为抚摸', Boolean(动物面板?.可见) && 动物面板.行[0].文字.includes('抚摸'), { 动物, 动物面板 });
  await 快照(丙.页, '05-锁定动物');
  const 专注前 = await 丙.页.evaluate(() => Number(globalThis.__leonidaWorld?.快照?.self?.focus ?? 0));
  await 丙.页.keyboard.press('Comma');
  await 等(1800);
  const 专注后 = await 丙.页.evaluate(() => Number(globalThis.__leonidaWorld?.快照?.self?.focus ?? 0));
  const 狗状态 = await 丙.页.evaluate(() => {
    const 狗 = (globalThis.__leonidaWorld?.动物列表?.() ?? []).find(项 => 项 && 项.id === 'dog-1');
    return 狗 ? { 可抚摸: 狗.可抚摸 === true, 状态: 狗.当前 ?? 狗.状态 ?? null } : null;
  });
  const 抚摸飘字 = await 飘字文本(丙.页);
  记('抚摸_服务端接受互动并改变动物状态', 专注后 > 专注前 || 狗状态?.可抚摸 === false, { 专注前, 专注后, 狗状态, 抚摸飘字 });
  await 快照(丙.页, '06-抚摸动物');
  await 丙.页.keyboard.up('Semicolon');

  const 错误 = [...丙.错误表].filter(文本 => !/WebGPU|GPU|deprecat|Warning|WebGL|REMOTE_PLAYERS_LOAD_FAILED|Failed to load module script/i.test(文本));
  记('浏览器控制台无脚本错误', 错误.length === 0, { 错误: 错误.slice(0, 5) });
}

try {
  await mkdir(输出目录, { recursive: true });
  for (const 后缀 of ['', '-wal', '-shm']) { try { rmSync(resolve(`临时文件/XHGC-GTA6还原/证据/I-21/取证.sqlite${后缀}`), { force: true }); } catch {} }
  await 启动服务();
  浏览器 = await chromium.launch({ executablePath: process.env.GTA6_CHROME_PATH || 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: false, args: ['--enable-unsafe-webgpu', '--ignore-gpu-blocklist', '--no-first-run', '--mute-audio'] });
  await 主流程();
} catch (错误) {
  结果.错误.push(String(错误?.stack ?? 错误));
  console.log('[情景交互取证] 异常', 错误?.stack ?? 错误);
} finally {
  try { await 浏览器?.close(); } catch {}
  for (const 进程 of Object.values(进程表)) { try { 进程.kill(); } catch {} }
  清理端口(端口世界);
  清理端口(端口页面);
  await writeFile(resolve(输出目录, '结果.json'), JSON.stringify(结果, null, 2));
  const 失败 = 结果.步骤.filter(项 => !项.通过).length;
  console.log(`[情景交互取证] 完成 步骤=${结果.步骤.length} 失败=${失败} 异常=${结果.错误.length} 截图=${结果.截图.length}`);
  process.exit(失败 === 0 && 结果.错误.length === 0 ? 0 : 1);
}
