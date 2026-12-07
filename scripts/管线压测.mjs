import { chromium } from 'playwright';
import { mkdir, writeFile } from 'node:fs/promises';
import { openSync, closeSync, readFileSync, writeFileSync, existsSync, unlinkSync } from 'node:fs';
import { createConnection } from 'node:net';
import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';
import { spawn, execSync } from 'node:child_process';
import { resolve } from 'node:path';
import { 收尾清理, 检查验收前提 } from './浏览器守则.mjs';
import { 清理旧临时配置目录 } from './浏览器收尸.mjs';

清理旧临时配置目录(6 * 60 * 60 * 1000);
process.env.GTA6_JWT_SECRET ||= 'local-development-secret-change-me-32-bytes-minimum';
process.env.GTA6_ACCOUNT_MODE = 'local';
process.env.GTA6_SQLITE_PATH = resolve('临时文件/管线压测/压测.sqlite');
for (const 后缀 of ['', '-wal', '-shm']) { try { unlinkSync(`${process.env.GTA6_SQLITE_PATH}${后缀}`); } catch {} }

const 引入 = createRequire(import.meta.url);
const 转码入口 = 引入.resolve('tsx/esm/api');
const { tsImport } = await import(pathToFileURL(转码入口).href);
const { 本地账号桥 } = await tsImport(pathToFileURL(resolve('server/persistence/账号桥接.ts')).href, import.meta.url);

const 参数表 = new Map();
for (const 项 of process.argv.slice(2)) {
  const 匹配 = 项.match(/^--([^=]+)=?(.*)$/);
  if (匹配) 参数表.set(匹配[1], 匹配[2]);
}
const 端口世界 = Number(process.env.GTA6_WORLD_PORT || 参数表.get('世界端口') || 8806);
const 端口页面 = Number(process.env.GTA6_DEV_PORT || 参数表.get('页面端口') || 5306);
const 地址 = process.env.GTA6_QA_URL || `http://127.0.0.1:${端口页面}/GTA6/`;
const 模式 = 参数表.get('模式') || '自然';
const 轮数 = Number(参数表.get('轮数') || 20);
const 输出目录 = resolve('临时文件/管线压测/证据');
const 锁路径 = process.env.GTA6_BROWSER_LOCK || 'C:/Users/xuanr/.capy/work/gta6-浏览器.lock';
const 进程表 = { 日志: [] };
let 浏览器 = null;
let 锁句柄 = null;
const 轮记录 = [];

function 记(内容, 细节 = {}) { console.log(`[管线压测] ${内容} ${JSON.stringify(细节)}`); }
const 等 = 毫秒 => new Promise(完成 => setTimeout(完成, 毫秒));

function 进程还活着(进程号) {
  if (!Number.isInteger(进程号) || 进程号 <= 0) return false;
  try {
    const 输出 = execSync(`powershell -NoProfile -Command "(Get-Process -Id ${进程号} -ErrorAction SilentlyContinue).Id"`, { encoding: 'utf8', shell: 'cmd.exe', timeout: 20000, windowsHide: true });
    return /\d+/.test(String(输出));
  } catch { return false; }
}

function 高优先级在跑() {
  try {
    const 输出 = execSync('powershell -NoProfile -Command "Get-CimInstance Win32_Process | Select-Object -ExpandProperty CommandLine"', { encoding: 'utf8', shell: 'cmd.exe', timeout: 30000, windowsHide: true, maxBuffer: 32 * 1024 * 1024 });
    return /人物游戏内取证|人物一致性|人物还原|现金分层实机|认证细节|管线压测/.test(String(输出).replace(/管线压测/g, ''));
  } catch { return false; }
}

function 拿锁() {
  execSync('powershell -NoProfile -Command "New-Item -ItemType Directory -Force -Path C:/Users/xuanr/.capy/work | Out-Null"', { stdio: 'ignore', windowsHide: true });
  const 起点 = Date.now();
  while (Date.now() - 起点 < 30 * 60 * 1000) {
    try {
      if (existsSync(锁路径)) {
        const 内 = readFileSync(锁路径, 'utf8');
        const 段 = 内.split('|');
        const 时刻 = Number(段[0]);
        const 占用者 = Number(段[2]);
        const 陈旧 = (Number.isFinite(时刻) && Date.now() - 时刻 > 20 * 60 * 1000) || (Number.isInteger(占用者) && !进程还活着(占用者));
        if (陈旧) {
          记('清理陈旧锁', { 内容: 内 });
          try { unlinkSync(锁路径); } catch {}
        }
      }
      if (高优先级在跑()) {
        记('让位高优先级浏览器脚本', {});
        execSync('powershell -NoProfile -Command "Start-Sleep -Seconds 120"', { stdio: 'ignore', windowsHide: true });
        continue;
      }
      锁句柄 = openSync(锁路径, 'wx');
      closeSync(锁句柄);
      writeFileSync(锁路径, `${Date.now()}|管线压测|${process.pid}`);
      return true;
    } catch {
      execSync('powershell -NoProfile -Command "Start-Sleep -Seconds 180"', { stdio: 'ignore', windowsHide: true });
    }
  }
  return false;
}
function 放锁() { try { if (existsSync(锁路径)) unlinkSync(锁路径); } catch {} }

function 端口占用(端口) {
  try {
    const 输出 = execSync('netstat -ano', { encoding: 'utf8', shell: 'cmd.exe', timeout: 20000, windowsHide: true });
    const 列表 = [];
    for (const 行 of 输出.split(String.fromCharCode(10))) {
      const 格 = 行.trim().split(/\s+/);
      if (格.length < 5 || 格[3] !== 'LISTENING') continue;
      if (!格[1].endsWith(`:${端口}`)) continue;
      if (/^\d+$/.test(格[4])) 列表.push(格[4]);
    }
    return [...new Set(列表)];
  } catch { return []; }
}
function 命令行(进程号) {
  try { return execSync(`powershell -NoProfile -Command "(Get-CimInstance Win32_Process -Filter 'ProcessId=${进程号}').CommandLine"`, { encoding: 'utf8' }); } catch { return ''; }
}
function 清理端口(端口) {
  for (const 进程号 of 端口占用(端口)) {
    if (String(进程号) === String(process.pid)) continue;
    if (/世界服务|vite\.js/i.test(命令行(进程号)) && !/和我恋爱吧|lianaiba/i.test(命令行(进程号))) {
      try { execSync(`taskkill /PID ${进程号} /T /F`, { stdio: 'ignore', shell: 'cmd.exe' }); } catch {}
    }
  }
}
function 开日志(名) {
  const 路径 = resolve(输出目录, 名);
  const 句柄 = openSync(路径, 'w');
  进程表.日志.push({ 路径, 句柄 });
  return 句柄;
}
function 尾行(路径, 行数 = 20) {
  try {
    const 行们 = readFileSync(路径, 'utf8').split(String.fromCharCode(10)).map(行 => 行.trimEnd()).filter(行 => 行.length > 0);
    return 行们.slice(-行数);
  } catch { return ['（日志读不到）']; }
}
function 等TCP(端口, 超时毫秒 = 30000) {
  const 起点 = Date.now();
  return new Promise(完成 => {
    const 尝试 = () => {
      if (Date.now() - 起点 >= 超时毫秒) return 完成({ 成: false, 原因: 'TCP 超时' });
      let 已决 = false;
      const 套接 = createConnection({ host: '127.0.0.1', port: 端口 });
      const 收 = 结果 => {
        if (已决) return;
        已决 = true;
        try { 套接.destroy(); } catch {}
        if (结果.成) 完成({ ...结果, 耗时毫秒: Date.now() - 起点 });
        else setTimeout(尝试, 400);
      };
      套接.setTimeout(1200);
      套接.once('connect', () => 收({ 成: true }));
      套接.once('timeout', () => 收({ 成: false, 原因: '连接超时' }));
      套接.once('error', 错 => 收({ 成: false, 原因: 错?.code ?? String(错?.message ?? 错) }));
    };
    尝试();
  });
}
async function 等页面(超时毫秒 = 60000) {
  const 起点 = Date.now();
  while (Date.now() - 起点 < 超时毫秒) {
    try {
      const 响应 = await fetch(地址, { signal: AbortSignal.timeout(1500) });
      if (响应.ok) return { 成: true, 状态: 响应.status };
    } catch {}
    await 等(400);
  }
  return { 成: false, 原因: '页面未就绪' };
}
async function 启动服务() {
  清理端口(端口世界); 清理端口(端口页面);
  await 等(800);
  const 世界日志 = 开日志(`世界服务-${模式}.log`);
  const 页面日志 = 开日志(`页面服务-${模式}.log`);
  const 环境 = { ...process.env, GTA6_ACCOUNT_MODE: 'local', GTA6_SQLITE_PATH: process.env.GTA6_SQLITE_PATH, GTA6_JWT_SECRET: process.env.GTA6_JWT_SECRET, PORT: String(端口世界), GTA6_WORLD_PORT: String(端口世界) };
  进程表.世界 = spawn(process.execPath, ['--import', 'tsx', 'server/网络/世界服务.ts'], { stdio: ['ignore', 世界日志, 世界日志], env: 环境 });
  进程表.页面 = spawn(process.execPath, ['node_modules/vite/bin/vite.js', '--config', 'scripts/管线压测.vite配置.mjs', '--port', String(端口页面)], { stdio: ['ignore', 页面日志, 页面日志], env: { ...环境, GTA6_QA_CACHE_DIR: resolve('临时文件/管线压测/vite缓存-' + 端口页面) } });
  const [世界, 页面] = await Promise.all([等TCP(端口世界), 等页面()]);
  记('就绪检查', { 世界, 页面 });
  if (!世界.成 || !页面.成) {
    throw new Error(`未就绪：世界=${JSON.stringify(世界)} 页面=${JSON.stringify(页面)} 尾行=${尾行(resolve(输出目录, 世界.成 ? `页面服务-${模式}.log` : `世界服务-${模式}.log`)).join(' / ')}`);
  }
}

const 探针脚本 = ({ 故障注入 }) => {
  const 探针 = { 记录: [], 全部: [], 注入: { 故障注入, 异步调用数: 0 }, 预热中: false, 计数: { 预热管线: 0, 预热多目标管线: 0, 首绘管线: 0, 首绘多目标管线: 0, 预热单目标管线: [] } };
  globalThis.navigator?.gpu?.requestAdapter?.().then(适配器 => { 探针.适配器 = 适配器?.info ? { 厂商: 适配器.info.vendor ?? null, 架构: 适配器.info.architecture ?? null, 设备: 适配器.info.device ?? null, 描述: 适配器.info.description ?? null } : null; }).catch(() => {});
  globalThis.__管线探针 = 探针;
  const 代码表 = new WeakMap();
  if (!globalThis.GPUDevice) return;
  const 片段输出数 = (代码, 入口名) => {
    if (!代码) return null;
    const 函数匹配 = 代码.match(new RegExp(`fn\\s+${入口名}\\s*\\([\\s\\S]*?\\)\\s*->\\s*([A-Za-z0-9_]+)`));
    if (!函数匹配) return null;
    const 结构匹配 = 代码.match(new RegExp(`struct\\s+${函数匹配[1]}\\s*\\{([\\s\\S]*?)\\}`));
    if (!结构匹配) return null;
    return (结构匹配[1].match(/@location\s*\(/g) ?? []).length;
  };
  const 渲染器状态 = () => {
    try {
      const 渲染器 = globalThis.__game?.renderer;
      if (!渲染器) return null;
      const 目标 = 渲染器.getRenderTarget?.() ?? null;
      const 多目标 = 渲染器.getMRT?.() ?? null;
      return {
        绑定目标纹理: 目标?.textures?.length ?? null,
        绑定目标名字: (目标?.textures ?? []).map(纹理 => 纹理?.name ?? '').join(','),
        多目标id: 多目标?.id ?? null,
        多目标键: 多目标 ? Object.keys(多目标.outputNodes ?? {}).join(',') : null,
        预编译中: Boolean(globalThis.__GTA6预编译?.正在编译?.()),
        档位: globalThis.__game?.quality?.档位 ?? null,
        模式: globalThis.__game?.controllerManager?.activeMode ?? null
      };
    } catch { return null; }
  };
  const 检查 = (描述, 异步) => {
    try {
      const 目标们 = 描述?.fragment?.targets ?? [];
      const 入口名 = 描述?.fragment?.entryPoint ?? 'fragment';
      const 代码 = 代码表.get(描述?.fragment?.module) ?? '';
      const 输出数 = 片段输出数(代码, 入口名);
      const 项 = {
        标签: 描述?.label ?? '',
        目标数: 目标们.length,
        输出数,
        格式: 目标们.map(项值 => 项值.format),
        写掩码: 目标们.map(项值 => 项值.writeMask ?? null),
        异步,
        预热中: 探针.预热中,
        状态: 渲染器状态(),
        阶段: globalThis.__game?.加载阶段 ?? null
      };
      if (探针.预热中) {
        探针.计数.预热管线++;
        if (目标们.length > 1) 探针.计数.预热多目标管线++;
        else if (探针.计数.预热单目标管线.length < 20) 探针.计数.预热单目标管线.push(项.标签);
      } else {
        探针.计数.首绘管线++;
        if (目标们.length > 1) 探针.计数.首绘多目标管线++;
      }
      if (探针.全部.length < 400) 探针.全部.push(项);
      if (输出数 !== null && 输出数 !== 目标们.length) {
        探针.记录.push(项);
        console.error(`[探针] 管线输出与颜色目标不一致 ${项.标签} targets=${项.目标数} outputs=${项.输出数} mrt=${项.状态?.多目标id ?? 'null'} rt=${项.状态?.绑定目标纹理 ?? 'null'}`);
      }
    } catch (错) {
      console.error(`[探针] 检查异常 ${错 && 错.message}`);
    }
  };
  const 设备原型 = globalThis.GPUDevice?.prototype;
  if (!设备原型) return;
  const 原模块 = 设备原型.createShaderModule;
  设备原型.createShaderModule = function (描述) {
    const 模块 = 原模块.call(this, 描述);
    try { 代码表.set(模块, 描述?.code ?? ''); } catch {}
    return 模块;
  };
  const 原同步 = 设备原型.createRenderPipeline;
  设备原型.createRenderPipeline = function (描述) {
    检查(描述, false);
    return 原同步.call(this, 描述);
  };
  const 原异步 = 设备原型.createRenderPipelineAsync;
  if (typeof 原异步 === 'function') {
    设备原型.createRenderPipelineAsync = async function (描述) {
      探针.注入.异步调用数++;
      if (故障注入) await new Promise(完成 => requestAnimationFrame(() => requestAnimationFrame(完成)));
      检查(描述, true);
      return 原异步.call(this, 描述);
    };
  }
};

const 初始化脚本 = ({ 票值, 档 }) => {
  localStorage.setItem('leonida.token', 票值);
  localStorage.setItem('leonida.character', 'lucia');
  localStorage.setItem('leonida.tutorial.enabled', '0');
  localStorage.setItem('leonida.autoLogin', '1');
  localStorage.setItem('leonida.language', 'zh-CN');
  localStorage.setItem('leonida.profile', JSON.stringify({ character: 'lucia' }));
  localStorage.setItem('leonida.quality', 档);
  localStorage.setItem('leonida.adaptive', '0');
  localStorage.setItem('leonida.fps', '0');
  localStorage.setItem('leonida.render-scale', '1');
  localStorage.setItem('leonida.sound', '0');
  const 帧标记 = { 计数: 0, 起: performance.now(), 止: performance.now() };
  globalThis.__帧标记 = 帧标记;
  const 推进 = () => { 帧标记.计数++; 帧标记.止 = performance.now(); requestAnimationFrame(推进); };
  requestAnimationFrame(推进);
};

async function 包预热标记(页) {
  await 页.evaluate(() => {
    const 预编译 = globalThis.__GTA6预编译;
    if (!预编译 || 预编译.__已包) return;
    预编译.__已包 = true;
    const 原 = 预编译.每帧;
    预编译.每帧 = (...参数) => {
      globalThis.__管线探针.预热中 = true;
      try { return 原(...参数); } finally { globalThis.__管线探针.预热中 = false; }
    };
  });
}

async function 打开一轮(票值, 档) {
  const 上下文 = await 浏览器.newContext({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: 1 });
  await 上下文.addInitScript(初始化脚本, { 票值, 档 });
  await 上下文.addInitScript(探针脚本, { 故障注入: 模式 === '强制' });
  const 页 = await 上下文.newPage();
  const 错误 = [];
  页.on('pageerror', 错 => { if (错误.length < 40) 错误.push({ 类: '页面异常', 文本: String(错.message).slice(0, 300) }); });
  页.on('console', 消息 => {
    if (消息.type() !== 'error') return;
    const 文本 = 消息.text().slice(0, 400);
    if (文本.includes('Render pipeline creation failed') || 文本.includes('Async render pipeline creation failed') || 文本.includes('[探针]')) {
      错误.push({ 类: '控制台', 文本 });
    }
  });
  await 页.goto(地址, { waitUntil: 'domcontentloaded', timeout: 120000 });
  await 页.waitForFunction(() => Boolean(globalThis.__game?.quality) && Boolean(globalThis.__leonidaWorld?.快照?.self), null, { timeout: 180000 });
  await 包预热标记(页);
  return { 上下文, 页, 错误 };
}

async function 切档(页, 档位) {
  await 页.evaluate(({ 目标 }) => {
    window.dispatchEvent(new CustomEvent('leonida:quality', {
      detail: { 档位: 目标, 帧率上限: 0, 开关: { 阴影: true, 反射: true, 环境光遮蔽: true, 泛光: true, 云: true, 粒子: true, 植被: true }, 自适应: false, 缩放比例: 1 }
    }));
  }, { 目标: 档位 });
  await 等(1400);
}

async function 传送(页, x, z) {
  await 页.evaluate(({ x, z }) => {
    const 管理 = window.__game?.controllerManager;
    管理?.teleportActiveTo?.(x, z, 0);
    const 人 = 管理?.getActiveEntity?.();
    if (人) { 人.position.x = x; 人.position.z = z; 人.position.y = 0; if (人.mesh) 人.mesh.position.copy(人.position); }
    管理?.同步服务器位置?.({ x, y: 0, z }, 0);
  }, { x, z });
  await 等(900);
}

async function 切档场景(页) {
  for (const 档 of ['low', 'medium', 'high', 'high']) { await 切档(页, 档); }
  await 切档(页, 'low');
  await 切档(页, 'high');
}

async function 开车场景(页) {
  await 传送(页, -3, 1.2);
  const 目标 = await 页.evaluate(() => {
    const 管理 = window.__game?.controllerManager;
    const 交通 = window.__game?.trafficSystem;
    const 自己 = 管理?.getActiveEntity?.();
    const 车们 = (交通?.cars ?? []).filter(车 => 车?.edge);
    if (!自己 || !车们.length) return null;
    let 最近 = 车们[0]; let 最短 = Infinity;
    for (const 车 of 车们) { const 距 = Math.hypot(车.x - 自己.position.x, 车.z - 自己.position.z); if (距 < 最短) { 最短 = 距; 最近 = 车; } }
    管理.teleportActiveTo(最近.x + 1.2, 最近.z, 0);
    管理?.同步服务器位置?.({ x: 最近.x + 1.2, y: 0, z: 最近.z }, 0);
    return 最近.slot ?? null;
  });
  await 等(900);
  await 页.keyboard.press('KeyE');
  await 等(1200);
  const 在车上 = await 页.evaluate(() => Boolean(window.__leonidaWorld?.快照?.self?.vehicleId));
  if (在车上) { await 页.keyboard.down('KeyW'); await 等(2600); await 页.keyboard.up('KeyW'); }
  await 页.keyboard.press('KeyE');
  await 等(700);
  return { 车: 目标, 在车上 };
}

async function 开枪场景(页) {
  await 传送(页, -3, 1.2);
  for (let 次 = 0; 次 < 3; 次++) {
    await 页.mouse.click(640, 360);
    await 等(300);
  }
  await 页.mouse.down();
  await 等(900);
  await 页.mouse.up();
  await 页.keyboard.press('KeyR');
  await 等(600);
}

async function 室内场景(页) {
  await 传送(页, -15.79, 486.2);
  for (let 次 = 0; 次 < 2; 次++) {
    const 进入 = await 页.evaluate(() => {
      try {
        const 系统 = window.__game?.室内;
        if (!系统) return false;
        if (系统.当前室内) return true;
        const 位置 = 系统.取位置?.();
        const 目标 = 系统.找附近目标?.(位置);
        return 目标 ? Boolean(系统.进入(目标)) : false;
      } catch { return false; }
    });
    await 等(1500);
    if (进入) { await 页.evaluate(() => { try { window.__game?.室内?.离开?.(); } catch {} }); await 等(1000); }
  }
}

async function 抢车场景(页, 乙) {
  await 传送(页, -3, 1.2);
  await 等(600);
  乙.发送(JSON.stringify({ type: 'vehicle:enter', vehicleId: 'car-1', seat: 'driver' }));
  await 等(1400);
  await 页.evaluate(() => {
    const 管理 = window.__game?.controllerManager;
    const 车 = (window.__game?.trafficSystem?.cars ?? []).find(项 => 项?.slot === 1) ?? null;
    if (!车) return;
    管理?.teleportActiveTo?.(车.x + 1.1, 车.z, 0);
    管理?.同步服务器位置?.({ x: 车.x + 1.1, y: 0, z: 车.z }, 0);
  });
  await 等(900);
  await 页.keyboard.press('KeyE');
  await 等(1600);
  await 页.keyboard.press('KeyE');
  await 等(700);
}

const 场景函数表 = { 切档: 切档场景, 开车: 开车场景, 开枪: 开枪场景, 室内: 室内场景 };

async function 连接陪玩(票) {
  const 地址ws = `${地址.replace(/^http/, 'ws').replace(/\/$/, '')}/world`;
  const 连接 = { 快照: null, 事件: [], 错误: [] };
  const 套接字 = new WebSocket(地址ws);
  await new Promise((完成, 拒绝) => {
    const 计时 = setTimeout(() => 拒绝(new Error('WS_OPEN_TIMEOUT')), 30000);
    套接字.addEventListener('open', () => { clearTimeout(计时); 完成(); });
    套接字.addEventListener('error', () => {});
  });
  const 欢迎 = new Promise((完成, 拒绝) => {
    const 计时 = setTimeout(() => 拒绝(new Error('WELCOME_TIMEOUT')), 30000);
    套接字.addEventListener('message', function 听(事件) {
      const 消息 = JSON.parse(事件.data);
      if (消息.type === 'welcome') { clearTimeout(计时); 套接字.removeEventListener('message', 听); 完成(消息); }
      if (消息.type === 'error') { clearTimeout(计时); 拒绝(new Error(`WELCOME_${消息.code}`)); }
    });
  });
  套接字.send(JSON.stringify({ type: 'hello', token: 票, 协议版本: 15 }));
  await 欢迎;
  套接字.send(JSON.stringify({ type: 'join', name: '陪玩乙' }));
  let 序号 = 0;
  套接字.addEventListener('message', 事件 => {
    const 消息 = JSON.parse(事件.data);
    if (消息.type === 'snapshot') {
      连接.快照 = 消息;
      for (const 项 of 消息.events || []) 连接.事件.push({ type: 项.type, actorId: 项.actorId, targetId: 项.targetId, payload: 项.payload });
    }
    if (消息.type === 'error') 连接.错误.push(消息.code);
  });
  const 心跳 = setInterval(() => {
    if (套接字.readyState !== WebSocket.OPEN) return;
    套接字.send(JSON.stringify({ type: 'input', sequence: ++序号, clientTime: Date.now(), moveX: 0, moveY: 0, lookX: 0, lookY: 0, actions: [], speed: 0, vehicleMode: 'person', character: 'jason' }));
  }, 50);
  连接.发送 = 文本 => { if (套接字.readyState === WebSocket.OPEN) 套接字.send(文本); };
  连接.关闭 = () => { clearInterval(心跳); try { 套接字.close(); } catch {} };
  return 连接;
}

async function 闪帧检查(页) {
  await 传送(页, -3, 1.2);
  await 等(2500);
  const 甲 = await 页.screenshot();
  const 绘制目标 = await 页.evaluate(() => {
    const 预编译 = globalThis.__GTA6预编译;
    const 渲染器 = globalThis.__game?.renderer;
    const 记录 = [];
    if (!预编译 || !渲染器) return { 触发: false, 记录 };
    const 原渲染 = 渲染器.render;
    let 画布绘制 = 0;
    let 目标绘制 = 0;
    let 目标纹理数 = 0;
    渲染器.render = function (...参数) {
      const 目标 = 渲染器.getRenderTarget?.() ?? null;
      if (目标 === null) 画布绘制++;
      else { 目标绘制++; 目标纹理数 = 目标?.textures?.length ?? 0; }
      return 原渲染.apply(this, 参数);
    };
    let 触发 = false;
    try {
      const 原时刻 = performance.now;
      let 虚拟 = 原时刻.call(performance) + 10 * 60 * 1000;
      performance.now = () => 虚拟;
      try {
        for (let 次 = 0; 次 < 6 && 目标绘制 === 0; 次++) {
          预编译.每帧(5, 20);
          虚拟 += 60000;
        }
        触发 = 目标绘制 > 0;
      } finally {
        performance.now = 原时刻;
      }
    } finally {
      渲染器.render = 原渲染;
    }
    记录.push({ 目标绘制, 画布绘制, 目标纹理数 });
    return { 触发, 记录 };
  });
  const 乙 = await 页.screenshot();
  await 等(120);
  const 丙 = await 页.screenshot();
  const 差异 = await 页.evaluate(async ({ 甲, 乙, 丙 }) => {
    const 解码 = async (文本) => {
      const 节 = Uint8Array.from(globalThis.atob(文本), 字符 => 字符.charCodeAt(0));
      const 图 = await globalThis.createImageBitmap(new globalThis.Blob([节], { type: 'image/png' }));
      const 画 = new globalThis.OffscreenCanvas(图.width, 图.height);
      const 上 = 画.getContext('2d');
      上.drawImage(图, 0, 0);
      return 上.getImageData(0, 0, 图.width, 图.height).data;
    };
    const 甲像 = await 解码(甲);
    const 乙像 = await 解码(乙);
    const 丙像 = await 解码(丙);
    const 比 = (左, 右) => {
      let 变 = 0; let 最 = 0; let 和 = 0;
      for (let 序 = 0; 序 < 左.length; 序 += 4) {
        const 差 = Math.abs(左[序] - 右[序]) + Math.abs(左[序 + 1] - 右[序 + 1]) + Math.abs(左[序 + 2] - 右[序 + 2]);
        if (差 > 6) 变++;
        和 += 差;
        if (差 > 最) 最 = 差;
      }
      return { 变色像素比: Number((变 / (左.length / 4)).toFixed(5)), 最大差: 最, 平均差: Number((和 / (左.length / 4)).toFixed(3)) };
    };
    return { 甲乙: 比(甲像, 乙像), 甲丙: 比(甲像, 丙像) };
  }, { 甲: 甲.toString('base64'), 乙: 乙.toString('base64'), 丙: 丙.toString('base64') });
  return { 绘制目标, 差异 };
}

async function 场景一遍(页) {
  const 步骤 = [];
  const 起点帧 = await 页.evaluate(() => ({ ...globalThis.__帧标记 }));
  await 切档(页, 'low');
  步骤.push('切低档');
  await 切档(页, 'high');
  步骤.push('切高档');
  await 传送(页, -3, 1.2);
  await 页.keyboard.down('KeyW');
  await 等(2600);
  await 页.keyboard.up('KeyW');
  步骤.push('前进');
  const 上车 = await 页.evaluate(() => {
    const 管理 = window.__game?.controllerManager;
    const 交通 = window.__game?.trafficSystem;
    const 自己 = 管理?.getActiveEntity?.();
    const 车们 = (交通?.cars ?? []).filter(车 => 车?.edge);
    if (!自己 || !车们.length) return { 成: false };
    let 最近 = 车们[0]; let 最短 = Infinity;
    for (const 车 of 车们) { const 距 = Math.hypot(车.x - 自己.position.x, 车.z - 自己.position.z); if (距 < 最短) { 最短 = 距; 最近 = 车; } }
    管理.teleportActiveTo(最近.x + 1.2, 最近.z, 0);
    管理?.同步服务器位置?.({ x: 最近.x + 1.2, y: 0, z: 最近.z }, 0);
    return { 成: true, 车: 最近.slot ?? null, 距: Number(最短.toFixed(2)) };
  });
  await 等(1000);
  await 页.keyboard.press('KeyE');
  await 等(1400);
  const 驾驶中 = await 页.evaluate(() => Boolean(window.__leonidaWorld?.快照?.self?.vehicleId));
  if (驾驶中) {
    await 页.keyboard.down('KeyW');
    await 等(2200);
    await 页.keyboard.up('KeyW');
  }
  步骤.push(驾驶中 ? '开车' : '上车未成');
  await 页.mouse.click(640, 360);
  await 等(500);
  await 页.mouse.down();
  await 等(700);
  await 页.mouse.up();
  步骤.push('开枪');
  if (驾驶中) { await 页.keyboard.press('KeyE'); await 等(900); }
  await 传送(页, -15.79, 486.2);
  const 进室内 = await 页.evaluate(() => {
    try {
      const 系统 = window.__game?.室内;
      if (!系统) return { 成: false, 原因: '无室内系统' };
      if (系统.当前室内) return { 成: true, 已在内: true };
      const 位置 = 系统.取位置?.();
      const 目标 = 系统.找附近目标?.(位置);
      if (!目标) return { 成: false, 原因: '附近无门' };
      return { 成: Boolean(系统.进入(目标)), 场所: 目标?.规格?.id ?? null };
    } catch (错) { return { 成: false, 原因: String(错?.message ?? 错) }; }
  });
  await 等(1600);
  步骤.push(进室内.成 ? '进室内' : `进室内未成:${进室内.原因 ?? ''}`);
  const 回街面 = await 页.evaluate(() => {
    try { return Boolean(window.__game?.室内?.离开?.()); } catch { return false; }
  });
  await 等(1200);
  步骤.push(回街面 ? '回街面' : '回街面未成');
  const 结束帧 = await 页.evaluate(() => ({ ...globalThis.__帧标记 }));
  const 帧数 = 结束帧.计数 - 起点帧.计数;
  const 秒 = Math.max(0.001, (结束帧.止 - 起点帧.起) / 1000);
  return { 步骤, 帧率: Number((帧数 / 秒).toFixed(1)), 上车, 进室内 };
}

async function 主流程() {
  await mkdir(输出目录, { recursive: true });
  for (let 试 = 0; ; 试++) {
    try { 检查验收前提(); break; } catch (错) {
      if (试 >= 8) throw 错;
      记('内存不足，等待三分钟后重试', { 试 });
      await 等(180000);
    }
  }
  if (!拿锁()) throw new Error('浏览器锁等待超过 30 分钟');
  await 启动服务();
  const 桥 = 本地账号桥();
  const 票源 = '77777777-7777-4777-8777-777777777777';
  const 乙票源 = '88888888-8888-4888-8888-888888888888';
  await 桥.保存存档(票源, { version: 1, 位置: { x: -3, y: 0, z: 1.2 } });
  await 桥.保存存档(乙票源, { version: 1, 位置: { x: -3, y: 0, z: 2.0 } });
  const 票值 = 桥.sign(票源, 'LUCIA_D06');
  const 乙票 = 桥.sign(乙票源, 'JASON_D06');
  浏览器 = await chromium.launch({
    executablePath: process.env.GTA6_CHROME_PATH || 'C:/Program Files/Google/Chrome/Application/chrome.exe',
    headless: false,
    args: ['--enable-unsafe-webgpu', '--ignore-gpu-blocklist', '--enable-features=Vulkan', '--no-first-run', '--no-default-browser-check', '--mute-audio', '--disable-background-timer-throttling', '--disable-backgrounding-occluded-windows', '--disable-renderer-backgrounding']
  });
  const 场景项 = 参数表.get('场景') || '';
  const 每场景轮数 = Number(参数表.get('每场景轮数') || 5);
  const 计划 = 场景项
    ? 场景项.split(',').flatMap(名 => Array.from({ length: 每场景轮数 }, () => 名.trim())).filter(名 => 名 === '抢车' || 名 === '闪帧' || 场景函数表[名])
    : Array.from({ length: 轮数 }, () => '混合');
  记('开始压测', { 模式, 计划: 计划.length, 场景项: 场景项 || '混合' });
  for (let 序 = 1; 序 <= 计划.length; 序++) {
    const 本场景 = 计划[序 - 1];
    let 轮 = { 序号: 序, 模式, 场景名: 本场景, 开始: new Date().toISOString() };
    let 乙 = null;
    try {
      const { 上下文, 页, 错误 } = await 打开一轮(票值, 'high');
      const 起点帧 = await 页.evaluate(() => ({ ...globalThis.__帧标记 }));
      if (本场景 === '闪帧') {
        轮.闪帧 = await 闪帧检查(页);
      } else if (本场景 === '抢车') {
        乙 = await 连接陪玩(乙票);
        await 抢车场景(页, 乙);
      } else if (本场景 === '混合') {
        await 场景一遍(页);
      } else {
        await 场景函数表[本场景](页);
      }
      const 结束帧 = await 页.evaluate(() => ({ ...globalThis.__帧标记 }));
      const 场景帧率 = Number(((结束帧.计数 - 起点帧.计数) / Math.max(0.001, (结束帧.止 - 起点帧.起) / 1000)).toFixed(1));
      const 场景 = { 场景名: 本场景, 帧率: 场景帧率, 帧率过低: 场景帧率 < 5 };
      const 探针 = await 页.evaluate(() => ({
        记录: globalThis.__管线探针?.记录 ?? [],
        全部: (globalThis.__管线探针?.全部 ?? []).slice(0, 400),
        注入: globalThis.__管线探针?.注入 ?? null,
        计数: globalThis.__管线探针?.计数 ?? null
      }));
      const 主错 = 错误.filter(项 => 项.文本.includes('Render pipeline creation failed'));
      轮 = { ...轮, 场景, 控制台错误: 错误.slice(0, 40), 主错数: 主错.length, 主错原文: 主错.slice(0, 3).map(项 => 项.文本), 不一致管线: 探针.记录, 注入: 探针.注入, 管线计数: 探针.计数, 管线样本: 探针.全部.filter(项 => 项.状态?.多目标id !== null).slice(0, 20) };
      await 页.screenshot({ path: resolve(输出目录, `第${序}轮-${本场景}.png`) }).catch(() => {});
      await 上下文.close();
    } catch (错) {
      轮 = { ...轮, 异常: String(错?.message ?? 错) };
    }
    try { 乙?.关闭?.(); } catch {}
    轮记录.push(轮);
    记(`第 ${序} 轮`, { 场景: 本场景, 主错数: 轮.主错数 ?? null, 异常: 轮.异常 ?? null, 帧率: 轮.场景?.帧率 ?? null, 步骤: 轮.场景?.步骤 ?? null });
  }
}

let 出错 = null;
try {
  await 主流程();
} catch (错) {
  出错 = 错;
  记('脚本异常', { 消息: 错?.message ?? String(错), 堆栈: 错?.stack ?? '' });
}
try {
  const 清理记录 = await 收尾清理({ 浏览器, 服务们: [进程表.世界, 进程表.页面].filter(Boolean), 桥: null, 端口们: [端口世界, 端口页面] });
  记('清理', 清理记录 ?? {});
} catch (错) { 记('清理失败', { 消息: String(错?.message ?? 错) }); }
for (const 项 of 进程表.日志) { try { closeSync(项.句柄); } catch {} }
放锁();

const 出错轮 = 轮记录.filter(项 => (项.主错数 ?? 0) > 0).length;
const 按场景 = {};
for (const 项 of 轮记录) {
  const 名 = 项.场景名 ?? '混合';
  按场景[名] = 按场景[名] ?? { 轮数: 0, 出错轮: 0, 帧率均值: 0 };
  按场景[名].轮数++;
  if ((项.主错数 ?? 0) > 0) 按场景[名].出错轮++;
  按场景[名].帧率均值 += 项.场景?.帧率 ?? 0;
}
for (const 名 of Object.keys(按场景)) 按场景[名].帧率均值 = Number((按场景[名].帧率均值 / 按场景[名].轮数).toFixed(1));
const 汇总 = {
  按场景,
  时间: new Date().toISOString(),
  模式,
  轮数,
  出错轮,
  复现率: Number((出错轮 / Math.max(1, 轮记录.length)).toFixed(3)),
  帧率均值: Number((轮记录.reduce((和, 项) => 和 + (项.场景?.帧率 ?? 0), 0) / Math.max(1, 轮记录.filter(项 => 项.场景).length)).toFixed(1)),
  轮: 轮记录,
  异常: 出错 ? String(出错.message ?? 出错) : null
};
await writeFile(resolve(输出目录, `压测结果-${模式}.json`), JSON.stringify(汇总, null, 2), 'utf8');
记('完成', { 模式, 轮数, 出错轮, 复现率: 汇总.复现率 });
process.exit(出错 ? 1 : 0);
