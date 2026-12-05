import { chromium } from 'playwright';
import { mkdir } from 'node:fs/promises';
import { rmSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';
import { spawn, execSync } from 'node:child_process';
import { resolve } from 'node:path';

process.env.GTA6_JWT_SECRET ||= 'local-development-secret-change-me-32-bytes-minimum';
const 引入 = createRequire(import.meta.url);
const { tsImport } = await import(pathToFileURL(引入.resolve('tsx/esm/api')).href);
const { 本地账号桥 } = await tsImport(pathToFileURL(resolve('server/persistence/账号桥接.ts')).href, import.meta.url);
const { 校验和 } = await tsImport(pathToFileURL(resolve('shared/domain/存档.ts')).href, import.meta.url);
const 桥 = 本地账号桥();

const 端口世界 = Number(process.env.GTA6_WORLD_PORT || 8813);
const 端口页面 = Number(process.env.GTA6_DEV_PORT || 5213);
const 地址 = `http://127.0.0.1:${端口页面}/`;
const 输出目录 = resolve(process.env.GTA6_DRIFT_DIR || '临时文件/玩家X漂移');
const 目标位 = { x: Number(process.env.GTA6_漂移X || 2094.4), y: 0, z: Number(process.env.GTA6_漂移Z || -4860) };
const 采样帧数 = Number(process.env.GTA6_漂移帧数 || 90);
const 结果 = { 目标位, 帧: [], 写入: [], 方法调用: [], 错误: [] };

function 记(...内容) { console.log('[漂移定位]', ...内容); }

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

const 进程表 = {};
async function 启动服务() {
  清理端口(端口世界);
  清理端口(端口页面);
  await new Promise(完成 => setTimeout(完成, 900));
  const 环境 = { ...process.env, GTA6_ACCOUNT_MODE: 'local', GTA6_SQLITE_PATH: resolve(输出目录, '取证.sqlite'), GTA6_JWT_SECRET: process.env.GTA6_JWT_SECRET, PORT: String(端口世界), GTA6_WORLD_PORT: String(端口世界), GTA6_DEV_PORT: String(端口页面) };
  进程表.世界 = spawn(process.execPath, ['--import', 'tsx', 'server/网络/世界服务.ts'], { stdio: 'ignore', env: 环境 });
  进程表.页面 = spawn(process.execPath, ['node_modules/vite/bin/vite.js', '--port', String(端口页面), '--host', '127.0.0.1', '--strictPort', '--bypass-lock'], { stdio: 'ignore', env: 环境 });
  for (let 次数 = 0; 次数 < 150; 次数++) {
    await new Promise(完成 => setTimeout(完成, 500));
    try { const 页面 = await fetch(地址, { signal: AbortSignal.timeout(1200) }); if (页面.ok) return; } catch {}
  }
  throw new Error('取证服务启动失败');
}

function 收尸() {
  for (const 子 of Object.values(进程表)) { try { 子.kill('SIGKILL'); } catch {} }
  清理端口(端口世界);
  清理端口(端口页面);
}

await mkdir(输出目录, { recursive: true });
for (const 后缀 of ['', '-wal', '-shm']) { try { rmSync(resolve(输出目录, `取证.sqlite${后缀}`), { force: true }); } catch {} }
await 启动服务();

const 浏览器 = await chromium.launch({ executablePath: process.env.GTA6_CHROME_PATH || 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: false, args: ['--enable-unsafe-webgpu', '--ignore-gpu-blocklist', '--no-first-run', '--mute-audio'] });
const 等 = 毫秒 => new Promise(完成 => setTimeout(完成, 毫秒));

try {
  const 票 = 桥.sign('11111111-1111-4111-8111-111111111111', 'LUCIA_LEFT');
  const 上下文 = await 浏览器.newContext({ viewport: { width: 1280, height: 720 } });
  await 上下文.addInitScript(({ 票值 }) => {
    localStorage.setItem('leonida.token', 票值);
    localStorage.setItem('leonida.character', 'lucia');
    localStorage.setItem('leonida.tutorial.enabled', '0');
    localStorage.setItem('leonida.autoLogin', '1');
  }, { 票值: 票 });
  const 页 = await 上下文.newPage();
  页.__帧 = [];
  页.on('pageerror', 错 => 结果.错误.push(`pageerror:${错.message}`));
  页.on('console', 消息 => { if (消息.type() === 'error') 结果.错误.push(`console:${消息.text()}`); });
  页.on('websocket', 套接 => { 套接.on('framereceived', 帧 => { if (typeof 帧.payload === 'string') { 页.__帧.push(帧.payload); if (页.__帧.length > 3000) 页.__帧.shift(); } }); });
  let 就绪 = false;
  for (let 尝试 = 0; 尝试 < 2 && !就绪; 尝试++) {
    await 页.goto(地址, { waitUntil: 'domcontentloaded' });
    try { await 页.waitForFunction(() => document.getElementById('entry-screen')?.classList.contains('hidden') === true && window.__leonidaWorld?.快照?.self, null, { timeout: 120000 }); 就绪 = true; } catch { await 等(1500); }
  }
  if (!就绪) throw new Error('页面未就绪');
  await 等(1500);

  const 发报文 = 报文 => 页.evaluate(值 => { const 套接 = window.__leonidaWorld?.socket; if (!套接 || 套接.readyState !== WebSocket.OPEN) return false; 套接.send(JSON.stringify(值)); return true; }, 报文);
  const 内容 = {
    角色: 'lucia', 位置: 目标位, 朝向: 0, 现金: 5000, 银行: 100000,
    武器: { fists: { magazine: 0, reserve: 0 }, pistol: { magazine: 8, reserve: 80 } },
    当前武器: 'pistol', 收藏: [], 载具: '', 任务进度: [],
    原生任务存档: { 版本: 1, 活动任务: null, 任务: {}, 已错过: ['ambulanceChaser'] }
  };
  await 发报文({ type: 'save:load', 版本: 1, 校验: 校验和(JSON.stringify(内容)), 内容 });
  for (let 次数 = 0; 次数 < 40; 次数++) {
    await 等(300);
    const 位 = await 页.evaluate(() => { const p = window.__leonidaWorld?.快照?.self?.position; return p ? { x: p.x, z: p.z } : null; });
    if (位 && Math.hypot(位.x - 目标位.x, 位.z - 目标位.z) < 1.5) break;
  }
  记('存档落位', JSON.stringify(await 页.evaluate(() => window.__leonidaWorld?.快照?.self?.position ?? null)));

  const 打点 = await 页.evaluate(() => {
    const 管理 = window.__game?.controllerManager;
    const 实体 = 管理?.getActiveEntity?.();
    if (!实体?.position) return { 失败: '没有活动实体' };
    const 记 = { 写: [], 方法: [], 帧: [], 面板: {} };
    window.__漂移记录 = 记;
    const 原始栈 = () => { const 行 = (new Error().stack || '').split('\n'); return 行.slice(2, 12).map(项 => 项.trim()); };
    const 包读 = (对象, 键, 名) => {
      if (!对象) return;
      let 值 = 对象[键];
      const 描述 = Object.getOwnPropertyDescriptor(对象, 键);
      记.面板[名] = 描述 ? { 有: true, 可写: !!描述.writable, 访问器: !!描述.get } : { 有: false };
      Object.defineProperty(对象, 键, {
        configurable: true,
        enumerable: true,
        get() { return 值; },
        set(新) {
          if (记.写.length < 4000) 记.写.push({ 帧: 记.帧.length, 旧: 值, 新, 栈: 原始栈() });
          值 = 新;
        }
      });
    };
    包读(实体.position, 'x', '实体.position.x');
    包读(实体.position, 'z', '实体.position.z');
    if (实体.mesh?.position) 包读(实体.mesh.position, 'x', '实体.mesh.position.x');
    记.同体 = 实体.mesh?.position === 实体.position;
    记.实体类型 = 实体.type;
    for (const 名 of ['同步服务器位置', '同步服务器高度', 'teleportActiveTo', 'setMode', '同步服务器状态']) {
      const 原 = 管理[名];
      if (typeof 原 !== 'function') continue;
      管理[名] = function (...参数) {
        if (记.方法.length < 800) 记.方法.push({ 名, 参数: 参数.map(项 => (项 && typeof 项 === 'object' ? JSON.parse(JSON.stringify(项)) : 项)), 帧: 记.帧.length });
        return 原.apply(this, 参数);
      };
    }
    const 帧回调 = () => {
      if (!记.写中 && 记.帧.length < 400) {
        记.写中 = true;
        const 管 = window.__game?.controllerManager;
        const 活 = 管?.getActiveEntity?.();
        const 快 = window.__leonidaWorld?.快照?.self?.position;
        const 相 = window.__game?.camera?.position;
        记.帧.push({
          时刻: performance.now(),
          实体X: 活?.position?.x ?? null,
          实体Z: 活?.position?.z ?? null,
          网格X: 活?.mesh?.position?.x ?? null,
          相机X: 相?.x ?? null,
          相机Z: 相?.z ?? null,
          快照X: 快?.x ?? null,
          快照Z: 快?.z ?? null,
          模式: 管?.activeMode ?? null,
          速度: 活?.speed ?? null,
          朝向: 活?.heading ?? null,
          写计数: 记.写.length
        });
        记.写中 = false;
      }
      requestAnimationFrame(帧回调);
    };
    requestAnimationFrame(帧回调);
    return { 就绪: true, 同体: 记.同体, 面板: 记.面板, 实体类型: 记.实体类型, 初始: { x: 实体.position.x, z: 实体.position.z } };
  });
  记('打点', JSON.stringify(打点));

  for (let i = 0; i < 采样帧数; i++) await 等(100);

  const 记录 = await 页.evaluate(() => {
    const 记 = window.__漂移记录;
    const 归并 = new Map();
    for (const 项 of 记.写) {
      const 键 = 项.栈.slice(0, 6).join(' | ');
      const 旧 = 归并.get(键) || { 次数: 0, 样例: [], 栈: 项.栈 };
      旧.次数++;
      if (旧.样例.length < 6) 旧.样例.push({ 帧: 项.帧, 旧: 项.旧, 新: 项.新 });
      归并.set(键, 旧);
    }
    return {
      写总数: 记.写.length,
      写入分组: [...归并.values()].sort((甲, 乙) => 乙.次数 - 甲.次数).slice(0, 12),
      方法: 记.方法.slice(0, 60),
      帧: 记.帧,
      同体: 记.同体,
      面板: 记.面板
    };
  });
  结果.写入 = 记录.写入分组;
  结果.方法调用 = 记录.方法;
  结果.帧 = 记录.帧;
  结果.写总数 = 记录.写总数;
  结果.实体类型 = 记录.同体;
  const X们 = 结果.帧.map(项 => 项.实体X).filter(值 => 值 !== null);
  结果.实体X范围 = X们.length ? [Math.min(...X们), Math.max(...X们)] : null;
  结果.快照X样本 = [...new Set(结果.帧.map(项 => 项.快照X))];
  结果.实体Z范围 = 结果.帧.length ? [Math.min(...结果.帧.map(项 => 项.实体Z)), Math.max(...结果.帧.map(项 => 项.实体Z))] : null;
  for (const 分组 of 结果.写入) 记('写入', 分组.次数, JSON.stringify(分组.样例[0]), '\n   ', 分组.栈.join('\n    '));
  记('实体X范围', JSON.stringify(结果.实体X范围), '快照X', JSON.stringify(结果.快照X样本));

  if (process.env.GTA6_漂移验收 !== '0') {
    结果.验收 = [];
    for (let 轮 = 1; 轮 <= Number(process.env.GTA6_漂移轮数 || 5); 轮++) {
      await 发报文({ type: 'save:load', 版本: 1, 校验: 校验和(JSON.stringify(内容)), 内容 });
      const 起点 = Date.now();
      const 采样 = [];
      while (Date.now() - 起点 < 15000) {
        const 态 = await 页.evaluate(() => {
          const 活 = window.__game?.controllerManager?.getActiveEntity?.();
          const 快 = window.__leonidaWorld?.快照?.self?.position;
          const 相 = window.__game?.camera?.position;
          if (!活?.position || !快 || !相) return null;
          return { 实体X: 活.position.x, 实体Z: 活.position.z, 快照X: 快.x, 快照Z: 快.z, 相机X: 相.x, 相机Z: 相.z };
        });
        if (态) 采样.push({ 毫秒: Date.now() - 起点, ...态 });
        await 等(90);
      }
      const 末 = 采样[采样.length - 1];
      const 末距 = Math.hypot(末.实体X - 末.快照X, 末.实体Z - 末.快照Z);
      const 后五秒 = 采样.filter(项 => 项.毫秒 >= 10000);
      const 后五秒最大X差 = Math.max(...后五秒.map(项 => Math.abs(项.实体X - 项.快照X)));
      const 相机距们 = 采样.map(项 => ({ 毫秒: 项.毫秒, 距: Math.hypot(项.相机X - 项.快照X, 项.相机Z - 项.快照Z) }));
      const 末相机 = 相机距们[相机距们.length - 1].距;
      const 旧窗 = 相机距们.filter(项 => 项.毫秒 >= 相机距们[相机距们.length - 1].毫秒 - 320);
      const 窗首 = 旧窗[0];
      const 稳定 = 旧窗.length > 1 && 末相机 < 8 && 窗首.距 - 末相机 <= 窗首.距 * 0.005;
      const 项 = {
        轮,
        末距: Number(末距.toFixed(3)),
        后五秒最大X差: Number(后五秒最大X差.toFixed(3)),
        实体X范围: [Number(Math.min(...采样.map(值 => 值.实体X)).toFixed(3)), Number(Math.max(...采样.map(值 => 值.实体X)).toFixed(3))],
        快照X: 末.快照X,
        相机末距: Number(末相机.toFixed(2)),
        相机稳定: 稳定,
        通过: 末距 < 0.5 && 稳定
      };
      结果.验收.push(项);
      记('验收轮', 轮, JSON.stringify(项));
    }
    结果.验收通过 = 结果.验收.every(项 => 项.通过);
    记('验收总计', 结果.验收通过 ? '通过' : '未通过');
  }
} catch (错) {
  结果.错误.push(`主流程:${错.message}`);
  记('失败', 错.message);
} finally {
  try { await 浏览器.close(); } catch {}
  收尸();
  writeFileSync(resolve(输出目录, '漂移定位.json'), JSON.stringify(结果, null, 2));
  记('完成，JSON 在', 输出目录);
}
