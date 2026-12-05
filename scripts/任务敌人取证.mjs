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
const { 校验和 } = await tsImport(pathToFileURL(resolve('shared/domain/存档.ts')).href, import.meta.url);
const { 原生任务表 } = await tsImport(pathToFileURL(resolve('shared/domain/任务数据.ts')).href, import.meta.url);
const { 按任务取绑定 } = await tsImport(pathToFileURL(resolve('shared/domain/任务地点绑定.ts')).href, import.meta.url);
const { 按编号取锚点 } = await tsImport(pathToFileURL(resolve('shared/domain/地点注册表.ts')).href, import.meta.url);
const { 生成步骤实体 } = await tsImport(pathToFileURL(resolve('shared/domain/任务实体领域.ts')).href, import.meta.url);
const 桥 = 本地账号桥();
const 票 = 桥.sign('11111111-1111-4111-8111-111111111111', 'LUCIA_RUN');

const 端口世界 = Number(process.env.GTA6_WORLD_PORT || 8795);
const 端口页面 = Number(process.env.GTA6_DEV_PORT || 5185);
const 地址 = `http://127.0.0.1:${端口页面}/`;
const 输出目录 = resolve('临时文件/任务敌人取证');
const 进程表 = {};
const 结果 = { 准备: {}, 事件: [], 快照前后: {}, 错误: [] };

function 记(...内容) { console.log('[任务敌人取证]', ...内容); }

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
  const 环境 = { ...process.env, GTA6_ACCOUNT_MODE: 'local', GTA6_SQLITE_PATH: resolve('临时文件/任务敌人取证/取证.sqlite'), GTA6_JWT_SECRET: process.env.GTA6_JWT_SECRET, PORT: String(端口世界), GTA6_WORLD_PORT: String(端口世界), GTA6_DEV_PORT: String(端口页面) };
  进程表.世界 = spawn(process.execPath, ['--import', 'tsx', 'server/网络/世界服务.ts'], { stdio: 'ignore', env: 环境 });
  进程表.页面 = spawn(process.execPath, ['node_modules/vite/bin/vite.js', '--port', String(端口页面), '--host', '127.0.0.1', '--strictPort'], { stdio: 'ignore', env: 环境 });
  for (let 次数 = 0; 次数 < 150; 次数++) {
    await new Promise(完成 => setTimeout(完成, 500));
    try { const 页面 = await fetch(地址, { signal: AbortSignal.timeout(1200) }); if (页面.ok) return; } catch {}
  }
  throw new Error('取证服务启动失败');
}

const 任务 = 原生任务表.find(项 => 项.id === 'breakfastRun');
const slamDunk = 原生任务表.find(项 => 项.id === 'slamDunk');
const 绑定 = 按任务取绑定('breakfastRun');
const 锚点id = 绑定.get(3);
const 锚点 = 按编号取锚点(锚点id);
const 规格 = 生成步骤实体({ 任务id: 'breakfastRun', 原型: 任务.步骤[2].原型, 参数: 任务.步骤[2].参数, 锚点id });
const 敌规格 = 规格.实体.find(项 => 项.类型 === 'diRen');
const 敌位 = { x: 锚点.x + Math.cos(敌规格.位置规则.角度度 * Math.PI / 180) * 敌规格.位置规则.半径米, y: 敌规格.位置规则.高度米, z: 锚点.z + Math.sin(敌规格.位置规则.角度度 * Math.PI / 180) * 敌规格.位置规则.半径米 };
const 站位 = { x: 敌位.x, y: 0, z: 敌位.z - 2 };
记('瞄准准备', JSON.stringify({ 锚点id, 锚点, 敌位, 站位 }));
结果.准备 = { 锚点id, 锚点, 敌位, 站位, 步骤: 3, 原型: 任务.步骤[2].原型 };

const 现在 = Date.now();
const 存档项 = (状态, 步骤) => ({ 状态, 步骤, 步骤开始: 现在, 任务开始: 现在 - 60000, 失败次数: 0, 死亡次数: 0, 失败原因: null, 已领奖: 状态 === '已完成', 检查点: 步骤, 跳过次数: 0 });
const 内容 = {
  角色: 'lucia',
  位置: 站位,
  朝向: 0,
  现金: 5000,
  银行: 100000,
  武器: { fists: { magazine: 0, reserve: 0 }, pistol: { magazine: 8, reserve: 80 } },
  当前武器: 'pistol',
  收藏: [],
  载具: '',
  任务进度: [{ id: 'slamDunk', 状态: '已完成', 步骤: slamDunk.步骤.length }, { id: 'breakfastRun', 状态: '进行中', 步骤: 2 }],
  原生任务存档: {
    版本: 1,
    活动任务: 'breakfastRun',
    任务: {
      slamDunk: 存档项('已完成', slamDunk.步骤.length),
      breakfastRun: { ...存档项('进行中', 2), 已领奖: false }
    },
    已错过: ['ambulanceChaser']
  }
};
const 存档消息 = { type: 'save:load', 版本: 1, 校验: 校验和(JSON.stringify(内容)), 内容 };

await mkdir(输出目录, { recursive: true });
for (const 后缀 of ['', '-wal', '-shm']) { try { rmSync(resolve(`临时文件/任务敌人取证/取证.sqlite${后缀}`), { force: true }); } catch {} }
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
页.on('websocket', 套接 => { 套接.on('framereceived', 帧 => { if (typeof 帧.payload === 'string') { 服务端帧.push(帧.payload); if (服务端帧.length > 6000) 服务端帧.shift(); } }); });
const 等 = 毫秒 => new Promise(完成 => setTimeout(完成, 毫秒));
const 取帧 = () => 服务端帧.map(文 => { try { return JSON.parse(文); } catch { return null; } }).filter(Boolean);
const 取事件 = () => 取帧().flatMap(帧 => Array.isArray(帧.events) ? 帧.events : []);

async function 快照() {
  return 页.evaluate(() => {
    const 快 = window.__leonidaWorld?.快照;
    const 自 = 快?.self || {};
    return {
      位置: 自.position ? { x: Number(自.position.x.toFixed(2)), y: Number(自.position.y.toFixed(2)), z: Number(自.position.z.toFixed(2)) } : null,
      武器: 自.weapon ?? null,
      朝向: 自.heading ?? null,
      血量: 自.health ?? null,
      任务进度: 自.missionProgress ?? null,
      任务实体: (快?.missionEntities || []).map(项 => ({ id: 项.id, kind: 项.kind, 类型: 项.类型, 存活: 项.存活, x: 项.x, y: 项.y, z: 项.z })),
      任务列表: (window.__leonidaWorld?.任务列表?.() || []).filter(项 => 项.id === 'breakfastRun').map(项 => ({ id: 项.id, 状态: 项.状态, 步骤: 项.step ?? null, 原型: 项.原型 ?? null }))
    };
  });
}

async function 发送(报文) {
  return 页.evaluate(值 => { const 套接 = window.__leonidaWorld?.socket; if (!套接 || 套接.readyState !== WebSocket.OPEN) return false; 套接.send(JSON.stringify(值)); return true; }, 报文);
}

async function 设相机(偏航, 俯仰偏移) {
  return 页.evaluate(({ 值, 俯 }) => {
    const 相机 = window.__game?.cameraSystem;
    if (!相机) return false;
    相机.相机偏航 = 值;
    相机._偏航参照 = 值;
    相机.orbitPitchOffset = 俯;
    return true;
  }, { 值: 偏航, 俯: 俯仰偏移 });
}

async function 读俯仰() {
  return 页.evaluate(() => {
    const 元素 = window.__game?.camera?.matrixWorld?.elements;
    if (!元素 || 元素.length < 16) return null;
    return Math.asin(Math.max(-1, Math.min(1, -元素[9])));
  });
}

async function 瞄平(偏航) {
  const 候选 = [0, -0.05, -0.1, -0.15, 0.05, 0.1, -0.2];
  let 最佳 = { 偏移: 0, 俯仰: Infinity };
  for (const 偏移 of 候选) {
    await 设相机(偏航, 偏移);
    await 等(450);
    const 俯仰 = await 读俯仰();
    if (俯仰 !== null && Math.abs(俯仰) < Math.abs(最佳.俯仰)) 最佳 = { 偏移, 俯仰 };
    if (Math.abs(最佳.俯仰) < 0.01) break;
  }
  await 设相机(偏航, 最佳.偏移);
  await 等(400);
  return 最佳;
}

async function 瞄射() {
  return 页.evaluate(() => {
    const 套接 = window.__leonidaWorld?.socket;
    if (!套接 || 套接.readyState !== WebSocket.OPEN) return false;
    套接.send(JSON.stringify({ type: 'combat:shoot', held: false }));
    return true;
  });
}

async function 截图(名称) {
  const 文件 = resolve(输出目录, `${名称}.png`);
  await 页.screenshot({ path: 文件 });
  return 文件.replaceAll('\\', '/');
}

try {
  let 就绪 = false;
  for (let 尝试 = 0; 尝试 < 2 && !就绪; 尝试++) {
    await 页.goto(地址, { waitUntil: 'domcontentloaded' });
    try {
      await 页.waitForFunction(() => document.getElementById('entry-screen')?.classList.contains('hidden') === true && window.__leonidaWorld?.快照?.self, null, { timeout: 120000 });
      就绪 = true;
    } catch {
      await 等(1500);
      const 详情 = await 页.evaluate(() => ({ 加载层: document.getElementById('loading-overlay')?.className, 入口层: document.getElementById('entry-screen')?.className, 阶段: document.getElementById('loading-stage')?.textContent || '', 进度: document.getElementById('loading-progress')?.textContent || '', 状态: document.getElementById('hud-status')?.textContent || '', 有世界: !!window.__leonidaWorld, 有快照: !!window.__leonidaWorld?.快照, 错误: (window.__leonidaWorld && window.__leonidaWorld.错误列表) || null }));
      记('页面未就绪', JSON.stringify(详情));
      await 截图(`未就绪-${尝试}`);
      结果.错误.push(`未就绪:${JSON.stringify(详情)}`);
    }
  }
  if (!就绪) throw new Error('页面 2 次尝试仍未就绪');
  await 等(1200);
  记('页面就绪', JSON.stringify(await 快照()));
  const 载入前 = 服务端帧.length;
  await 发送(存档消息);
  await 等(2500);
  const 载入回执 = 取帧().slice(载入前).filter(帧 => 帧.type === 'action:rejected' || 帧.type === 'event' && 帧.payload?.type === 'save:loaded');
  记('存档回执', JSON.stringify(载入回执).slice(0, 600));
  await 等(1500);
  const 前 = await 快照();
  结果.快照前后.命中前 = 前;
  记('命中前', JSON.stringify(前));
  const 敌人 = 前.任务实体.find(项 => 项.kind === 'enemy' && 项.存活);
  if (!敌人) throw new Error(`快照里没有存活敌人：${JSON.stringify(前.任务实体)}`);
  const 偏航 = Math.atan2(敌位.x - 前.位置.x, 敌位.z - 前.位置.z);
  记('瞄准偏航', String(偏航));
  const 俯仰结果 = await 瞄平(偏航);
  记('俯仰校准', JSON.stringify(俯仰结果));
  await 等(350);
  记('瞄准后朝向', JSON.stringify((await 快照()).朝向));
  const 前事件 = 取事件().length;
  let 击杀 = null;
  for (let 轮 = 0; 轮 < 30; 轮++) {
    await 瞄射();
    await 等(450);
    await 发送({ type: 'weapon:reload' });
    await 等(350);
    const 新事件 = 取事件().slice(前事件);
    const 战斗事件 = 新事件.filter(项 => ['combat:shot', 'combat:blocked', 'weapon:fired', 'combat:hit'].includes(项.type));
    if (轮 === 0) 记('首轮战斗事件', JSON.stringify(战斗事件).slice(0, 900));
    const 命中 = 新事件.filter(项 => 项.type === 'combat:hit' && 项.targetId === 敌人.id);
    if (命中.length) { 击杀 = 命中; break; }
  }
  if (!击杀) throw new Error('30 轮开火没有触发 combat:hit');
  await 截图('01-命中');
  结果.事件 = 击杀.map(项 => 项.payload);
  记('命中事件', JSON.stringify(结果.事件));
  const 中血 = 结果.事件[结果.事件.length - 1].health;
  let 末血 = 中血;
  for (let 轮 = 0; 轮 < 30 && 末血 > 0; 轮++) {
    await 瞄射();
    await 等(450);
    await 发送({ type: 'weapon:reload' });
    await 等(350);
    const 新 = 取事件().filter(项 => 项.type === 'combat:hit' && 项.targetId === 敌人.id);
    if (新.length) { 末血 = 新[新.length - 1].payload.health; 结果.事件 = 新.map(项 => 项.payload); }
  }
  await 等(1500);
  const 后 = await 快照();
  结果.快照前后.命中后 = 后;
  结果.判据 = {
    命中前血: 100,
    首次命中后血: 中血,
    最终血: 末血,
    死亡后快照敌人项: 后.任务实体.filter(项 => 项.kind === 'enemy'),
    死亡后存活敌人数: 后.任务实体.filter(项 => 项.kind === 'enemy' && 项.存活).length,
    任务状态: 后.任务列表
  };
  记('判据', JSON.stringify(结果.判据));
  await 截图('02-死亡后');
} catch (错) {
  结果.错误.push(`脚本:${错.message}`);
  记('失败', 错.message);
} finally {
  try { await 页.screenshot({ path: resolve(输出目录, '末帧.png') }); } catch {}
  await writeFile(resolve(输出目录, '取证结果.json'), JSON.stringify(结果, null, 2), 'utf8');
  await 浏览器.close();
  for (const 进程 of Object.values(进程表)) { try { 进程.kill(); } catch {} }
}
