import { chromium } from 'playwright';
import { mkdir } from 'node:fs/promises';
import { rmSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';
import { spawn, execSync } from 'node:child_process';
import { resolve } from 'node:path';
import { 读PNG } from './截图取样.mjs';

process.env.GTA6_JWT_SECRET ||= 'local-development-secret-change-me-32-bytes-minimum';
const 引入 = createRequire(import.meta.url);
const { tsImport } = await import(pathToFileURL(引入.resolve('tsx/esm/api')).href);
const { 本地账号桥 } = await tsImport(pathToFileURL(resolve('server/persistence/账号桥接.ts')).href, import.meta.url);
const { 校验和 } = await tsImport(pathToFileURL(resolve('shared/domain/存档.ts')).href, import.meta.url);
const { 岛屿树冠色调 } = await tsImport(pathToFileURL(resolve('shared/domain/树冠图谱.ts')).href, import.meta.url);
const 桥 = 本地账号桥();

const 端口世界 = Number(process.env.GTA6_WORLD_PORT || 8873);
const 端口页面 = Number(process.env.GTA6_DEV_PORT || 5273);
const 地址 = `http://127.0.0.1:${端口页面}/`;
const 标签 = process.env.GTA6_CROWN_TAG || '改后';
const 输出目录 = resolve(process.env.GTA6_CROWN_DIR || '临时文件/树冠取证');
const 结果 = { 标签, 色调常量: [...岛屿树冠色调], 机位: [], 错误: [] };
const 时间标记 = () => { const d = new Date(); const 段 = (值, 位 = 2) => String(值).padStart(位, '0'); return `${d.getFullYear()}${段(d.getMonth() + 1)}${段(d.getDate())}-${段(d.getHours())}${段(d.getMinutes())}${段(d.getSeconds())}`; };
const 线 = 值 => { const s = 值 / 255; return s <= 0.04045 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4); };
const 叶绿 = (r, g, b) => g >= r + 12 && g >= b + 18 && g >= 30;

const 等待 = 毫秒 => new Promise(完成 => setTimeout(完成, 毫秒));

function 记(...内容) { console.log('[树冠取证]', ...内容); }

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
  await 等待(900);
  const 环境 = { ...process.env, GTA6_ACCOUNT_MODE: 'local', GTA6_SQLITE_PATH: resolve(输出目录, '取证.sqlite'), GTA6_JWT_SECRET: process.env.GTA6_JWT_SECRET, PORT: String(端口世界), GTA6_WORLD_PORT: String(端口世界), GTA6_DEV_PORT: String(端口页面) };
  进程表.世界 = spawn(process.execPath, ['--import', 'tsx', 'server/网络/世界服务.ts'], { stdio: 'ignore', env: 环境 });
  进程表.页面 = spawn(process.execPath, ['node_modules/vite/bin/vite.js', '--port', String(端口页面), '--host', '127.0.0.1', '--strictPort', '--bypass-lock'], { stdio: 'ignore', env: 环境 });
  for (let 次数 = 0; 次数 < 150; 次数++) {
    await 等待(500);
    try { const 页面 = await fetch(地址, { signal: AbortSignal.timeout(1200) }); if (页面.ok) return; } catch {}
  }
  throw new Error('取证服务启动失败');
}

function 收尸() {
  for (const 子 of Object.values(进程表)) { try { 子.kill('SIGKILL'); } catch {} }
  清理端口(端口世界);
  清理端口(端口页面);
}

function 中心块统计(图) {
  const 左 = Math.round(图.宽 * 0.4), 右 = Math.round(图.宽 * 0.6);
  const 上 = Math.round(图.高 * 0.38), 下 = Math.round(图.高 * 0.6);
  let 红 = 0, 绿 = 0, 蓝 = 0, 绿数 = 0, 数 = 0;
  for (let y = 上; y < 下; y++) {
    for (let x = 左; x < 右; x++) {
      const 基 = (y * 图.宽 + x) * 图.通道;
      const r = 图.像素[基], g = 图.像素[基 + 1], b = 图.像素[基 + 2];
      红 += r; 绿 += g; 蓝 += b; 数++;
      if (叶绿(r, g, b)) 绿数++;
    }
  }
  const 均 = { r: Math.round(红 / 数), g: Math.round(绿 / 数), b: Math.round(蓝 / 数) };
  return { 区: [左, 上, 右, 下], 均值: 均, 绿像素占比: Number((绿数 / 数).toFixed(4)), 绿减红线性: Number((线(均.g) - 线(均.r)).toFixed(4)) };
}

function 遮罩统计(图, 底图) {
  let 遮 = 0, 红 = 0, 绿 = 0, 蓝 = 0, 绿数 = 0;
  const 总 = 图.宽 * 图.高;
  for (let i = 0; i < 总; i++) {
    const 差r = Math.abs(图.像素[i * 图.通道] - 底图.像素[i * 底图.通道]);
    const 差g = Math.abs(图.像素[i * 图.通道 + 1] - 底图.像素[i * 底图.通道 + 1]);
    const 差b = Math.abs(图.像素[i * 图.通道 + 2] - 底图.像素[i * 底图.通道 + 2]);
    if (Math.max(差r, 差g, 差b) <= 10) continue;
    遮++;
    const r = 图.像素[i * 图.通道], g = 图.像素[i * 图.通道 + 1], b = 图.像素[i * 图.通道 + 2];
    红 += r; 绿 += g; 蓝 += b;
    if (叶绿(r, g, b)) 绿数++;
  }
  if (!遮) return { 遮罩像素: 0, 占屏: 0 };
  const 均 = { r: Math.round(红 / 遮), g: Math.round(绿 / 遮), b: Math.round(蓝 / 遮) };
  return {
    遮罩像素: 遮,
    占屏: Number((遮 / 总).toFixed(4)),
    均值: 均,
    绿像素占比: Number((绿数 / 遮).toFixed(4)),
    绿减红线性: Number((线(均.g) - 线(均.r)).toFixed(4))
  };
}

await mkdir(输出目录, { recursive: true });
for (const 后缀 of ['', '-wal', '-shm']) { try { rmSync(resolve(输出目录, `取证.sqlite${后缀}`), { force: true }); } catch {} }
await 启动服务();

const 浏览器 = await chromium.launch({ executablePath: process.env.GTA6_CHROME_PATH || 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: false, args: ['--enable-unsafe-webgpu', '--ignore-gpu-blocklist', '--no-first-run', '--mute-audio'] });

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
  页.on('pageerror', 错 => 结果.错误.push(`pageerror:${错.message}`));
  页.on('console', 消息 => { if (消息.type() === 'error') 结果.错误.push(`console:${消息.text()}`); });
  let 就绪 = false;
  for (let 尝试 = 0; 尝试 < 2 && !就绪; 尝试++) {
    await 页.goto(地址, { waitUntil: 'domcontentloaded' });
    try { await 页.waitForFunction(() => document.getElementById('entry-screen')?.classList.contains('hidden') === true && window.__leonidaWorld?.快照?.self, null, { timeout: 120000 }); 就绪 = true; } catch { await 等待(1500); }
  }
  if (!就绪) throw new Error('页面未就绪');
  await 等待(1800);

  const 发报文 = 报文 => 页.evaluate(值 => { const 套接 = window.__leonidaWorld?.socket; if (!套接 || 套接.readyState !== WebSocket.OPEN) return false; 套接.send(JSON.stringify(值)); return true; }, 报文);
  const 内容 = {
    角色: 'lucia', 位置: { x: 725, y: 0, z: 7282 }, 朝向: 0, 现金: 5000, 银行: 100000,
    武器: { fists: { magazine: 0, reserve: 0 }, pistol: { magazine: 8, reserve: 80 } },
    当前武器: 'pistol', 收藏: [], 载具: '', 任务进度: [],
    原生任务存档: { 版本: 1, 活动任务: null, 任务: {}, 已错过: ['ambulanceChaser'] }
  };
  await 发报文({ type: 'save:load', 版本: 1, 校验: 校验和(JSON.stringify(内容)), 内容 });
  for (let 次数 = 0; 次数 < 40; 次数++) {
    await 等待(300);
    const 位 = await 页.evaluate(() => { const p = window.__leonidaWorld?.快照?.self?.position; return p ? { x: p.x, z: p.z } : null; });
    if (位 && Math.hypot(位.x - 725, 位.z - 7282) < 2) break;
  }
  await 等待(800);

  await 页.evaluate(() => {
    const 系统 = window.__game.cameraSystem;
    if (系统.__固定机位) return;
    const 原 = 系统.update.bind(系统);
    系统.__固定机位 = true;
    系统.update = (dt, elapsed) => {
      const 值 = window.__机位;
      if (!值) return 原(dt, elapsed);
      const 相机 = 系统.camera;
      相机.position.set(值.x, 值.y, 值.z);
      相机.lookAt(值.看x, 值.看y, 值.看z);
      系统.currentPos.copy(相机.position);
    };
  });

  const 树们 = await 页.evaluate(() => {
    const 树 = window.__game?.scene?.getObjectByName('BoroughIslandTrees');
    if (!树) return null;
    const 位 = [];
    const m = new 树.matrixWorld.constructor();
    for (let i = 0; i < 树.count; i++) {
      树.getMatrixAt(i, m);
      位.push([m.elements[12], m.elements[13], m.elements[14]]);
    }
    return 位;
  });
  if (!树们) throw new Error('场景里没有 BoroughIslandTrees');
  结果.树实例数 = 树们.length;
  const 最近 = 树们.slice().sort((a, b) => Math.hypot(a[0] - 725, a[2] - 7282) - Math.hypot(b[0] - 725, b[2] - 7282));
  const 选点 = [];
  for (const 点 of 最近) {
    if (选点.every(其他 => Math.hypot(其他[0] - 点[0], 其他[2] - 点[2]) > 60)) 选点.push(点);
    if (选点.length >= 3) break;
  }

  const 拍 = async (名, 机位) => {
    await 页.evaluate(值 => { window.__机位 = 值; }, 机位);
    await 等待(900);
    const 文件 = resolve(输出目录, `${名}-${标签}-${时间标记()}.png`);
    await 页.screenshot({ path: 文件 });
    return 文件;
  };

  const 藏 = 值 => 页.evaluate((隐藏) => {
    window.__game?.scene?.traverse?.(节点 => {
      if (节点?.name === 'BoroughIslandTrees' || 节点?.name === 'BoroughIslandTrunks') 节点.visible = !隐藏;
    });
  }, 值);

  for (const [序, 点] of 选点.entries()) {
    const 机位 = { x: 点[0] + 4.0, y: 1.7, z: 点[2] + 1.5, 看x: 点[0], 看y: 点[1], 看z: 点[2] };
    const 文件 = await 拍(`岛屿树-近景${序 + 1}`, 机位);
    await 藏(true);
    await 等待(700);
    const 空文件 = await 拍(`岛屿树-去冠${序 + 1}`, 机位);
    await 藏(false);
    const 图 = 读PNG(文件);
    const 统计 = { ...遮罩统计(图, 读PNG(空文件)), 中心块: 中心块统计(图) };
    结果.机位.push({ 名: `近景${序 + 1}`, 树心: 点.map(值 => Number(值.toFixed(2))), 机位, 文件, 去冠图: 空文件, 统计 });
    记('近景', 序 + 1, JSON.stringify(统计));
  }

  const 全景机位 = { x: Number(process.env.GTA6_CROWN_X || 720), y: Number(process.env.GTA6_CROWN_Y || 2.2), z: Number(process.env.GTA6_CROWN_Z || 7288), 看x: Number(process.env.GTA6_CROWN_LX || 748), 看y: Number(process.env.GTA6_CROWN_LY || 5), 看z: Number(process.env.GTA6_CROWN_LZ || 7330) };
  const 全景 = await 拍('岛屿树-全景', 全景机位);
  await 藏(true);
  await 等待(700);
  const 全景空 = await 拍('岛屿树-全景去冠', 全景机位);
  await 藏(false);
  const 全景统计 = { ...遮罩统计(读PNG(全景), 读PNG(全景空)), 中心块: 中心块统计(读PNG(全景)) };
  结果.机位.push({ 名: '全景', 机位: 全景机位, 文件: 全景, 去冠图: 全景空, 统计: 全景统计 });
  记('全景', JSON.stringify(全景统计));
} catch (错) {
  结果.错误.push(`主流程:${错.message}`);
  记('失败', 错.message);
} finally {
  try { await 浏览器.close(); } catch {}
  收尸();
  writeFileSync(resolve(输出目录, `树冠结果-${标签}.json`), JSON.stringify(结果, null, 2));
  记('完成，JSON 在', 输出目录);
}
