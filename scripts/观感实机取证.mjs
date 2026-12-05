import { chromium } from 'playwright';
import { mkdir, writeFile } from 'node:fs/promises';
import { rmSync } from 'node:fs';
import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';
import { spawn, execSync } from 'node:child_process';
import { resolve } from 'node:path';
import { 读PNG, 区域统计 } from './截图取样.mjs';

process.env.GTA6_JWT_SECRET ||= 'local-development-secret-change-me-32-bytes-minimum';
const 引入 = createRequire(import.meta.url);
const { tsImport } = await import(pathToFileURL(引入.resolve('tsx/esm/api')).href);
const { 本地账号桥 } = await tsImport(pathToFileURL(resolve('server/persistence/账号桥接.ts')).href, import.meta.url);
const { 校验和 } = await tsImport(pathToFileURL(resolve('shared/domain/存档.ts')).href, import.meta.url);
const { 玩法定义表 } = await tsImport(pathToFileURL(resolve('shared/domain/玩法领域.ts')).href, import.meta.url);
const { 岛屿树冠色调 } = await tsImport(pathToFileURL(resolve('shared/domain/树冠图谱.ts')).href, import.meta.url);
const 桥 = 本地账号桥();

const 端口世界 = Number(process.env.GTA6_WORLD_PORT || 8796);
const 端口页面 = Number(process.env.GTA6_DEV_PORT || 5186);
const 地址 = `http://127.0.0.1:${端口页面}/`;
const 输出目录 = resolve(process.env.GTA6_观感目录 || '临时文件/观感取证');
const 进程表 = {};
const 段集 = (process.env.GTA6_SECTIONS || '岛屿,幕墙,招牌,事件,玩法').split(',').map(值 => 值.trim()).filter(Boolean);
const 结果 = { 段: {}, 错误: [] };
const 时间标记 = () => { const d = new Date(); const 段 = (值, 位 = 2) => String(值).padStart(位, '0'); return `${d.getFullYear()}${段(d.getMonth() + 1)}${段(d.getDate())}-${段(d.getHours())}${段(d.getMinutes())}${段(d.getSeconds())}`; };

function 记(...内容) { console.log('[观感取证]', ...内容); }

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
  const 环境 = { ...process.env, GTA6_ACCOUNT_MODE: 'local', GTA6_SQLITE_PATH: resolve('临时文件/观感取证/取证.sqlite'), GTA6_JWT_SECRET: process.env.GTA6_JWT_SECRET, PORT: String(端口世界), GTA6_WORLD_PORT: String(端口世界), GTA6_DEV_PORT: String(端口页面) };
  进程表.世界 = spawn(process.execPath, ['--import', 'tsx', 'server/网络/世界服务.ts'], { stdio: 'ignore', env: 环境 });
  进程表.页面 = spawn(process.execPath, ['node_modules/vite/bin/vite.js', '--port', String(端口页面), '--host', '127.0.0.1', '--strictPort'], { stdio: 'ignore', env: 环境 });
  for (let 次数 = 0; 次数 < 150; 次数++) {
    await new Promise(完成 => setTimeout(完成, 500));
    try { const 页面 = await fetch(地址, { signal: AbortSignal.timeout(1200) }); if (页面.ok) return; } catch {}
  }
  throw new Error('取证服务启动失败');
}

await mkdir(输出目录, { recursive: true });
for (const 后缀 of ['', '-wal', '-shm']) { try { rmSync(resolve(`临时文件/观感取证/取证.sqlite${后缀}`), { force: true }); } catch {} }
await 启动服务();
const 浏览器 = await chromium.launch({ executablePath: process.env.GTA6_CHROME_PATH || 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: false, args: ['--enable-unsafe-webgpu', '--ignore-gpu-blocklist', '--no-first-run', '--mute-audio'] });
const 等 = 毫秒 => new Promise(完成 => setTimeout(完成, 毫秒));
const 页面们 = [];

async function 开页(票源, 角色 = 'LUCIA_VIEW', 额外初始化 = '') {
  const 票 = 桥.sign(票源, 角色);
  const 上下文 = await 浏览器.newContext({ viewport: { width: 1280, height: 720 } });
  await 上下文.addInitScript(({ 票值, 额外 }) => {
    localStorage.setItem('leonida.token', 票值);
    localStorage.setItem('leonida.character', 'lucia');
    localStorage.setItem('leonida.tutorial.enabled', '0');
    localStorage.setItem('leonida.autoLogin', '1');
    if (额外 === '关反射') localStorage.setItem('leonida.ssr', '0');
    if (额外 === '开反射') localStorage.setItem('leonida.ssr', '1');
  }, { 票值: 票, 额外: 额外初始化 });
  const 页 = await 上下文.newPage();
  const 页错误 = [];
  页.on('pageerror', 错 => 页错误.push(`pageerror:${错.message}`));
  页.on('console', 消息 => { if (消息.type() === 'error') 页错误.push(`console:${消息.text()}`); });
  页.on('websocket', 套接 => { 页.__帧 = 页.__帧 || []; 套接.on('framereceived', 帧 => { if (typeof 帧.payload === 'string') { 页.__帧.push(帧.payload); if (页.__帧.length > 3000) 页.__帧.shift(); } }); });
  页面们.push({ 上下文, 页 });
  let 就绪 = false;
  for (let 尝试 = 0; 尝试 < 2 && !就绪; 尝试++) {
    await 页.goto(地址, { waitUntil: 'domcontentloaded' });
    try { await 页.waitForFunction(() => document.getElementById('entry-screen')?.classList.contains('hidden') === true && window.__leonidaWorld?.快照?.self, null, { timeout: 120000 }); 就绪 = true; } catch { await 等(1500); 记('页面未就绪', 票源, 尝试); }
  }
  if (!就绪) throw new Error(`页面未就绪 ${票源}`);
  await 等(1500);
  return { 页, 上下文, 页错误 };
}

function 建存档消息(位置, 朝向, 额外 = {}) {
  const 现在 = Date.now();
  const 内容 = {
    角色: 'lucia', 位置, 朝向, 现金: 5000, 银行: 100000,
    武器: { fists: { magazine: 0, reserve: 0 }, pistol: { magazine: 8, reserve: 80 } },
    当前武器: 'pistol', 收藏: [], 载具: '', 任务进度: [],
    原生任务存档: { 版本: 1, 活动任务: null, 任务: {}, 已错过: ['ambulanceChaser'] },
    ...额外
  };
  void 现在;
  return { type: 'save:load', 版本: 1, 校验: 校验和(JSON.stringify(内容)), 内容 };
}

async function 载入(页, 位置, 朝向) {
  const 回 = await 页.evaluate(报文 => {
    const 套接 = window.__leonidaWorld?.socket;
    if (!套接 || 套接.readyState !== WebSocket.OPEN) return '未连接';
    套接.send(JSON.stringify(报文));
    return '已发送';
  }, 建存档消息(位置, 朝向));
  if (回 !== '已发送') throw new Error(`存档未发送：${回}`);
  let 到位 = false;
  for (let 次数 = 0; 次数 < 40 && !到位; 次数++) {
    await 等(300);
    const 位 = await 页.evaluate(() => { const p = window.__leonidaWorld?.快照?.self?.position; return p ? { x: p.x, z: p.z } : null; });
    if (位 && Math.hypot(位.x - 位置.x, 位.z - 位置.z) < 1.5) 到位 = true;
  }
  if (!到位) throw new Error(`存档未落位：目标 ${位置.x},${位置.z}`);
  await 页.evaluate(({ x, z }) => {
    const 管理 = window.__game?.controllerManager;
    管理?.setMode?.('person');
    管理?.teleportActiveTo?.(x, z, 0);
  }, 位置);
  for (let 次数 = 0; 次数 < 16; 次数++) {
    await 等(250);
    const 距 = await 页.evaluate(({ x, z }) => {
      const 实体 = window.__game?.controllerManager?.getActiveEntity?.();
      if (!实体?.position) return null;
      return Math.hypot(实体.position.x - x, 实体.position.z - z);
    }, 位置);
    if (距 !== null && 距 < 2.5) break;
  }
  await 页.evaluate(() => window.__game?.cameraSystem?.resetForTeleport?.());
  await 等(2200);
}

async function 瞄(页, 偏航, 俯仰 = 0.09) {
  await 页.evaluate(({ 值, 俯 }) => {
    const 相机 = window.__game?.cameraSystem;
    if (!相机) return;
    相机.相机偏航 = 值;
    相机._偏航参照 = 值;
    相机.orbitPitchOffset = 俯;
  }, { 值: 偏航, 俯: 俯仰 });
  await 等(900);
}

async function 投影(页, 点) {
  return 页.evaluate(({ x, y, z }) => {
    const 相机 = window.__game?.camera;
    if (!相机?.matrixWorldInverse || !相机?.projectionMatrix) return null;
    const 视 = 相机.matrixWorldInverse.elements;
    const 投 = 相机.projectionMatrix.elements;
    const 乘 = (矩阵, v) => [
      矩阵[0] * v[0] + 矩阵[4] * v[1] + 矩阵[8] * v[2] + 矩阵[12] * v[3],
      矩阵[1] * v[0] + 矩阵[5] * v[1] + 矩阵[9] * v[2] + 矩阵[13] * v[3],
      矩阵[2] * v[0] + 矩阵[6] * v[1] + 矩阵[10] * v[2] + 矩阵[14] * v[3],
      矩阵[3] * v[0] + 矩阵[7] * v[1] + 矩阵[11] * v[2] + 矩阵[15] * v[3]
    ];
    const 视坐标 = 乘(视, [x, y, z, 1]);
    const 裁 = 乘(投, 视坐标);
    if (裁[3] <= 0) return { 在景内: false, 原因: '在相机后方' };
    const 横 = 裁[0] / 裁[3];
    const 纵 = 裁[1] / 裁[3];
    return { 在景内: Math.abs(横) <= 1 && Math.abs(纵) <= 1 && 裁[2] / 裁[3] <= 1, ndc: [Number(横.toFixed(3)), Number(纵.toFixed(3))], 屏幕: [Math.round((横 * 0.5 + 0.5) * window.innerWidth), Math.round((-纵 * 0.5 + 0.5) * window.innerHeight)] };
  }, 点);
}

async function 取判据(页) {
  return 页.evaluate(() => {
    const 点们 = [[0.5, 0.5], [0.5, 0.32], [0.5, 0.68], [0.24, 0.5], [0.76, 0.5]];
    const 命中 = 点们.map(([横, 纵]) => {
      const x = Math.round(window.innerWidth * 横);
      const y = Math.round(window.innerHeight * 纵);
      const 节点 = document.elementFromPoint(x, y);
      return { x, y, 标签: 节点?.tagName ?? null, id: 节点?.id ?? '', 类: 节点?.className && typeof 节点.className === 'string' ? 节点.className : '' };
    });
    return { 命中, 画布数: document.querySelectorAll('canvas').length, 游戏态: document.body.dataset.gameState ?? null, 分辨率: [window.innerWidth, window.innerHeight] };
  });
}

async function 取像素(页, 点们) {
  return 页.evaluate(坐标们 => {
    const 画布 = document.querySelector('#canvas-container canvas');
    if (!画布) return { 失败: '没有主画布' };
    const 临 = document.createElement('canvas');
    临.width = 画布.width; 临.height = 画布.height;
    const 笔 = 临.getContext('2d', { willReadFrequently: true });
    try { 笔.drawImage(画布, 0, 0); } catch (错误) { return { 失败: `drawImage:${错误 instanceof Error ? 错误.message : String(错误)}` }; }
    return 坐标们.map(([横, 纵]) => {
      const x = Math.round(画布.width * 横);
      const y = Math.round(画布.height * 纵);
      let 数据;
      try { 数据 = 笔.getImageData(Math.max(0, x - 12), Math.max(0, y - 12), 24, 24).data; } catch (错误) { return { 失败: `getImageData:${错误 instanceof Error ? 错误.message : String(错误)}` }; }
      let 红 = 0, 绿 = 0, 蓝 = 0;
      for (let i = 0; i < 数据.length; i += 4) { 红 += 数据[i]; 绿 += 数据[i + 1]; 蓝 += 数据[i + 2]; }
      const 像素数 = 数据.length / 4;
      return { x, y, r: Math.round(红 / 像素数), g: Math.round(绿 / 像素数), b: Math.round(蓝 / 像素数) };
    });
  }, 点们);
}

async function 出图(页, 项, 机位, 附加 = {}) {
  const 名 = `${项}-${机位}-${时间标记()}`;
  const 文件 = resolve(输出目录, `${名}.png`);
  await 页.screenshot({ path: 文件 });
  const 判据 = await 取判据(页);
  const 像素 = await 取像素(页, [[0.5, 0.5], [0.5, 0.4], [0.45, 0.55]]);
  记(名, JSON.stringify(判据.命中.map(项2 => 项2.id || 项2.标签)), JSON.stringify(像素).slice(0, 220));
  return { 名, 文件: 文件.replaceAll('\\', '/'), 判据, 像素, ...附加 };
}

async function 取岛屿树(页) {
  return 页.evaluate(() => {
    let 树 = null;
    window.__game?.scene?.traverse?.(节点 => { if (节点?.name === 'BoroughIslandTrees') 树 = 节点; });
    if (!树) return null;
    const 矩阵 = 树.instanceMatrix?.array;
    const 颜色 = 树.instanceColor?.array;
    if (!矩阵) return null;
    const 条 = [];
    for (let i = 0; i < Math.min(树.count, 4000); i += 1) {
      const x = 矩阵[i * 16 + 12];
      const y = 矩阵[i * 16 + 13];
      const z = 矩阵[i * 16 + 14];
      if (!Number.isFinite(x) || !Number.isFinite(z)) continue;
      条.push({ 序: i, x, y, z, 色: 颜色 ? [Number(颜色[i * 3].toFixed(3)), Number(颜色[i * 3 + 1].toFixed(3)), Number(颜色[i * 3 + 2].toFixed(3))] : null });
    }
    return { 总数: 树.count, 材质类型: 树.material?.type ?? null, 有色彩节点: Boolean(树.material?.colorNode), 实例: 条 };
  });
}

const 段表 = {
  岛屿: async 页 => {
    const 树们 = await 取岛屿树(页);
    if (!树们) throw new Error('场景里没有 BoroughIslandTrees');
    const 可选 = 树们.实例.filter(实例 => Math.abs(实例.x) <= 2290 && 实例.z >= -7290 && 实例.z <= 6790);
    const 候选 = 可选
      .map(实例 => ({ 实例, 邻数: 可选.filter(其他 => Math.hypot(其他.x - 实例.x, 其他.z - 实例.z) < 30).length }))
      .sort((甲, 乙) => 乙.邻数 - 甲.邻数)
      .map(项 => 项.实例);
    const 去重 = [];
    for (const 实例 of 候选) {
      if (去重.every(选 => Math.hypot(选.x - 实例.x, 选.z - 实例.z) > 60)) 去重.push(实例);
      if (去重.length >= 3) break;
    }
    候选.length = 0;
    候选.push(...去重);
    结果.段.岛屿 = { 树总量: 树们.总数, 材质类型: 树们.材质类型, 有色彩节点: 树们.有色彩节点, 色调常量: 岛屿树冠色调, 机位: [] };
    for (const 实例 of 候选) {
      const 站位 = { x: 实例.x + 2.5, y: 0, z: 实例.z + 2.5 };
      const 偏 = Math.atan2(实例.x - 站位.x, 实例.z - 站位.z);
      await 载入(页, 站位, 偏);
      let 俯 = 0.1;
      let 投影结果 = null;
      let 用偏 = 偏;
      for (const 候选偏 of [偏, 偏 + Math.PI, 偏 + Math.PI / 2, 偏 - Math.PI / 2]) {
        for (const 候选俯 of [0.1, 0.3, -0.1]) {
          await 瞄(页, 候选偏, 候选俯);
          投影结果 = await 投影(页, { x: 实例.x, y: Number((实例.y + 3.2).toFixed(2)), z: 实例.z });
          if (投影结果?.在景内) { 用偏 = 候选偏; 俯 = 候选俯; break; }
        }
        if (投影结果?.在景内) break;
      }
      const 相机态 = await 页.evaluate(() => { const c = window.__game?.camera; const p = window.__leonidaWorld?.快照?.self?.position; return { 相机: c ? [Number(c.position.x.toFixed(1)), Number(c.position.y.toFixed(1)), Number(c.position.z.toFixed(1))] : null, 偏航: window.__game?.cameraSystem?.取视角偏航?.() ?? null, 玩家: p ? [Number(p.x.toFixed(1)), Number(p.z.toFixed(1))] : null }; });
      const 图 = await 出图(页, '岛屿树', `X${Math.round(实例.x)}Z${Math.round(实例.z)}`, { 树坐标: { x: Number(实例.x.toFixed(2)), z: Number(实例.z.toFixed(2)) }, 实例色: 实例.色, 俯仰: 俯, 偏航: 用偏, 树屏幕位置: 投影结果, 相机态 });
      const 图文件 = 读PNG(图.文件);
      if (投影结果?.屏幕) {
        const [横, 纵] = 投影结果.屏幕;
        图.树冠区域 = 区域统计(图文件, 横 - 120, 纵 - 120, 横 + 120, 纵 + 120);
      }
      图.全图 = 区域统计(图文件, 0, 0, 图文件.宽, 图文件.高);
      const 色 = 图.树冠区域 ? 图.树冠区域.均值 : null;
      图.判绿 = 色 && 色.g >= 色.r && 色.g >= 色.b ? '绿' : (色 ? '非绿' : '未入画');
      结果.段.岛屿.机位.push(图);
    }
  },
  幕墙: async 页 => {
    const 机位们 = [
      { 名: '市中心十字路口', x: 4, z: 480, 朝向: Math.PI },
      { 名: '海滨大道', x: -1858.3, z: -2986.6, 朝向: Math.PI },
      { 名: '公园东侧', x: -584.8, z: -1204.3, 朝向: 0 }
    ];
    结果.段.幕墙 = { 机位: [] };
    for (const 机位 of 机位们) {
      await 载入(页, { x: 机位.x, y: 0, z: 机位.z }, 机位.朝向);
      await 瞄(页, 机位.朝向, 0.05);
      const 图 = await 出图(页, '幕墙店面带', 机位.名);
      图.朝向 = 机位.朝向;
      结果.段.幕墙.机位.push(图);
    }
  },
  招牌: async () => {
    const 机位 = { x: 4, z: 480, 朝向: 0.4 };
    const 甲 = await 开页('33333333-3333-4333-8333-333333333333', 'LUCIA_SIGN_A', '开反射');
    await 载入(甲.页, { x: 机位.x, y: 0, z: 机位.z }, 机位.朝向);
    await 瞄(甲.页, 机位.朝向, 0.02);
    const 开 = await 出图(甲.页, '招牌-反射开', '市中心');
    const 开存 = await 甲.页.evaluate(() => localStorage.getItem('leonida.ssr'));
    await 甲.上下文.close();
    const 乙 = await 开页('44444444-4444-4444-8444-444444444444', 'LUCIA_SIGN_B', '关反射');
    await 载入(乙.页, { x: 机位.x, y: 0, z: 机位.z }, 机位.朝向);
    await 瞄(乙.页, 机位.朝向, 0.02);
    const 关 = await 出图(乙.页, '招牌-反射关', '市中心');
    const 关存 = await 乙.页.evaluate(() => localStorage.getItem('leonida.ssr'));
    await 乙.上下文.close();
    结果.段.招牌 = { 开反射: 开, 关反射: 关, 存储值: { 开: 开存, 关: 关存 } };
  },
  事件: async () => {
    const 已得 = new Set();
    结果.段.事件 = { 已得: [], 尝试: [] };
    for (let 次 = 0; 次 < 24 && 已得.size < 5; 次++) {
      const 票源 = `${String(次 + 5).padStart(8, '0')}-0000-4000-8000-000000000000`;
      let 页 = null, 上下文 = null;
      try {
        ({ 页, 上下文 } = await 开页(票源, 'LUCIA_EVT'));
        await 瞄(页, Math.PI, 0.05);
        const 起点 = 页.__帧?.length ?? 0;
        let 类型 = null;
        let 事件数 = 0;
        for (let 试 = 0; 试 < 6 && !类型; 试++) {
          await 页.evaluate(() => window.__leonidaWorld?.发送?.('event:trigger'));
          await 等(1200);
          const 帧 = (页.__帧 || []).slice(起点).map(文 => { try { return JSON.parse(文); } catch { return null; } }).filter(Boolean);
          const 事件帧 = 帧.flatMap(项 => Array.isArray(项.events) ? 项.events : []).filter(项 => 项.type === 'random:event');
          事件数 = 事件帧.length;
          类型 = 事件帧[0]?.payload?.事件 ?? null;
        }
        const 目标 = process.env.GTA6_EVENT_ONLY || '';
        if (目标 && 类型 !== 目标) { 结果.段.事件.尝试.push({ 次, 类型, 跳过: true }); continue; }
        结果.段.事件.尝试.push({ 次, 类型, 帧数: 事件数 });
        if (!类型) { continue; }
        await 等(900);
        const 图 = await 出图(页, '世界事件', 类型.replace(/\s+/g, ''));
        图.类型 = 类型;
        if (!已得.has(类型)) { 已得.add(类型); 结果.段.事件.已得.push(图); }
      } catch (错) {
        结果.错误.push(`事件第${次 + 1}次:${错.message}`);
      } finally {
        try { await 上下文?.close(); } catch {}
      }
    }
  },
  玩法: async 页 => {
    const 读界面 = async () => 页.evaluate(() => {
      const 取 = id => { const 节点 = document.getElementById(id); return { 存在: !!节点, 可见: !!节点 && !节点.classList.contains('hidden'), 文本: 节点?.textContent?.replace(/\s+/g, ' ').slice(0, 160) ?? '' }; };
      return { 状态条: 取('play-status'), 通用面板: 取('play-hud'), 挑战面板: 取('challenge-panel'), 篮球: 取('basketball-hud'), 台球: 取('billiards-hud'), 高尔夫: 取('golf-hud'), 竞速: 取('race-hud') };
    });
    const 玩法们 = [
      { 名: '台球', 玩法: '台球', 场地: 玩法定义表.台球.场地[0] },
      { 名: '迷你高尔夫', 玩法: '迷你高尔夫', 场地: 玩法定义表.迷你高尔夫.场地[0] },
      { 名: '竞速', 玩法: '竞速', 场地: 玩法定义表.竞速.场地[0] }
    ];
    结果.段.玩法 = { 机位: [] };
    for (const 项 of 玩法们) {
      await 载入(页, { x: 项.场地.x, y: 0, z: 项.场地.z }, 0);
      const 开始 = await 页.evaluate(({ 玩法, 场 }) => window.__leonidaWorld?.开始玩法?.(玩法, 场) ?? false, { 玩法: 项.玩法, 场: 项.场地.id });
      await 等(2600);
      const 界面 = await 读界面();
      const 图 = await 出图(页, '玩法界面', 项.名, { 开始结果: 开始, 界面, 场地id: 项.场地.id });
      结果.段.玩法.机位.push(图);
      await 页.evaluate(() => window.__leonidaWorld?.发送?.('play:abort'));
      await 等(1200);
    }
    await 载入(页, { x: 155.2, y: 0, z: 2218.8 }, 0);
    await 页.keyboard.press('KeyJ');
    await 等(1400);
    const 挑战界面 = await 读界面();
    结果.段.玩法.机位.push(await 出图(页, '玩法界面', '挑战', { 界面: 挑战界面 }));
    await 页.keyboard.press('KeyJ');
    await 等(700);
    await 载入(页, { x: 0, y: 0, z: 250 }, 0);
    await 等(2500);
    const 自动篮筐 = await 页.evaluate(() => ({ 游戏态: document.body.dataset.gameState ?? null, 篮球中: window.__leonidaWorld?.快照?.self?.篮球进行中 ?? null }));
    记('篮球自动检测', JSON.stringify(自动篮筐));
    if (自动篮筐.游戏态 !== 'basketball') {
      await 页.evaluate(() => globalThis.dispatchEvent(new CustomEvent('leonida:mode', { detail: 'basketball' })));
      await 等(2200);
    }
    const 手动篮筐 = await 页.evaluate(() => ({ 游戏态: document.body.dataset.gameState ?? null, 篮球中: window.__leonidaWorld?.快照?.self?.篮球进行中 ?? null }));
    记('篮球二次检测', JSON.stringify(手动篮筐));
    await 等(1500);
    const 篮球界面 = await 读界面();
    const 篮筐状态 = await 页.evaluate(() => ({ 游戏态: document.body.dataset.gameState ?? null, 篮球中: window.__leonidaWorld?.快照?.self?.篮球进行中 ?? null, 得分: window.__leonidaWorld?.快照?.self?.篮球得分 ?? null }));
    结果.段.玩法.机位.push(await 出图(页, '玩法界面', '篮筐', { 界面: 篮球界面, 篮筐状态, 自动篮筐, 手动篮筐 }));
  }
};


try {
  const 主 = await 开页('11111111-1111-4111-8111-111111111111', 'LUCIA_VIEW');
  for (const 段 of 段集) {
    const 执行 = 段表[段];
    if (!执行) continue;
    记('开始段', 段);
    try { await 执行(主.页); } catch (错) { 结果.错误.push(`${段}:${错.message}`); 记('段失败', 段, 错.message); }
  }
} catch (错) {
  结果.错误.push(`脚本:${错.message}`);
  记('失败', 错.message);
} finally {
  await writeFile(resolve(输出目录, '观感结果.json'), JSON.stringify(结果, null, 2), 'utf8');
  for (const { 上下文 } of 页面们) { try { await 上下文.close(); } catch {} }
  await 浏览器.close();
  for (const 进程 of Object.values(进程表)) { try { 进程.kill(); } catch {} }
  try {
    const 余 = execSync(`netstat -ano | findstr ":${端口世界} :${端口页面}" | findstr LISTENING`, { encoding: 'utf8', shell: 'cmd.exe' });
    记('收尸后仍在监听', 余.trim() || '无');
  } catch { 记('收尸后仍在监听', '无'); }
}
