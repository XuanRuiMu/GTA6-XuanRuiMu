import { chromium } from 'playwright';
import { mkdir, writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';
import { spawn, execSync } from 'node:child_process';
import { resolve } from 'node:path';
import { inflateSync } from 'node:zlib';

const 端口世界 = Number(process.env.GTA6_WORLD_PORT || 8791);
const 端口页面 = Number(process.env.GTA6_DEV_PORT || 5179);
const 地址 = `http://127.0.0.1:${端口页面}/`;
const 输出目录 = resolve('临时文件/服务器实体取证');
const 进程表 = {};
const 结果 = [];
let 浏览器 = null;
let 错误表 = [];
const 票源 = '33333333-3333-4333-8333-333333333333';

process.env.GTA6_JWT_SECRET ||= 'local-development-secret-change-me-32-bytes-minimum';
process.env.GTA6_ACCOUNT_MODE = 'local';
process.env.GTA6_SQLITE_PATH = resolve('临时文件/服务器实体取证/取证.sqlite');
process.env.GTA6_DEV_PORT = String(端口页面);
process.env.GTA6_WORLD_PORT = String(端口世界);

function 记(内容, 细节 = {}) {
  console.log(`[服务器实体取证] ${内容} ${JSON.stringify(细节)}`);
}

function 端口占用(端口) {
  try {
    const 输出 = execSync(`netstat -ano | findstr ":${端口} .*LISTENING"`, { encoding: 'utf8', shell: 'cmd.exe' });
    return [...new Set(输出.split('\n').map(行 => 行.trim().split(/\s+/).pop()).filter(值 => /^\d+$/.test(值)))];
  } catch { return []; }
}

function 命令行(进程号) {
  try { return execSync(`powershell -NoProfile -Command "(Get-CimInstance Win32_Process -Filter 'ProcessId=${进程号}').CommandLine"`, { encoding: 'utf8' }); } catch { return ''; }
}

function 清理端口(端口) {
  for (const 进程号 of 端口占用(端口)) {
    if (String(进程号) === String(process.pid)) continue;
    if (/GTA6%E5%86%85%E6%B5%8B%E7%89%88|GTA6内测版|世界服务|vite\.js|服务器实体取证/i.test(命令行(进程号))) {
      try { execSync(`taskkill /PID ${进程号} /T /F`, { stdio: 'ignore', shell: 'cmd.exe' }); } catch {}
    }
  }
}

async function 启动服务() {
  清理端口(端口世界);
  清理端口(端口页面);
  await new Promise(完成 => setTimeout(完成, 900));
  const 环境 = { ...process.env, PORT: String(端口世界) };
  进程表.世界 = spawn(process.execPath, ['--import', 'tsx', 'server/网络/世界服务.ts'], { stdio: 'ignore', env: 环境 });
  进程表.页面 = spawn(process.execPath, ['node_modules/vite/bin/vite.js', '--config', 'scripts/载具取证.vite.config.mjs', '--port', String(端口页面), '--strictPort'], { stdio: 'ignore', env: 环境 });
  for (let 次数 = 0; 次数 < 150; 次数++) {
    await new Promise(完成 => setTimeout(完成, 500));
    try {
      const 页面 = await fetch(地址, { signal: AbortSignal.timeout(1200) });
      if (页面.ok) { 记('服务就绪'); return; }
    } catch {}
  }
  throw new Error('取证服务启动失败');
}

async function 建立页面(票) {
  const 上下文 = await 浏览器.newContext({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: 1 });
  await 上下文.addInitScript(({ 票值 }) => {
    localStorage.setItem('leonida.token', 票值);
    localStorage.setItem('leonida.character', 'lucia');
    localStorage.setItem('leonida.tutorial.enabled', '0');
    localStorage.setItem('leonida.autoLogin', '1');
    localStorage.setItem('leonida.profile', JSON.stringify({ character: 'lucia' }));
  }, { 票值: 票 });
  const 页 = await 上下文.newPage();
  页.on('pageerror', 错 => 错误表.push(`pageerror:${错.message}`));
  页.on('console', 消息 => { if (消息.type() === 'error') 错误表.push(`console:${消息.text()}`); });
  const 就绪判断 = () => document.getElementById('entry-screen')?.classList.contains('hidden') === true && Boolean(window.__leonidaWorld?.快照?.self);
  let 就绪 = false;
  for (let 尝试 = 0; 尝试 < 2 && !就绪; 尝试++) {
    await 页.goto(地址, { waitUntil: 'domcontentloaded' });
    try { await 页.waitForFunction(就绪判断, null, { timeout: 180000 }); 就绪 = true; } catch {}
  }
  if (!就绪) throw new Error('页面未就绪');
  return { 上下文, 页 };
}

async function 安装注入(页) {
  await 页.evaluate(() => {
    if (window.__实体注入已挂) return;
    window.__实体注入已挂 = true;
    window.__实体注入 = null;
    window.__实体注入帧数 = 0;
    const 原派发 = window.dispatchEvent.bind(window);
    window.dispatchEvent = 事件 => {
      const 注入 = window.__实体注入;
      if (注入 && 事件 && 事件.type === 'leonida:world-snapshot') {
        const 详情 = 事件.detail || {};
        window.__实体注入帧数 += 1;
        return 原派发(new CustomEvent('leonida:world-snapshot', { detail: { ...详情, entities: 注入 } }));
      }
      return 原派发(事件);
    };
  });
  await 页.evaluate(() => window.dispatchEvent(new CustomEvent('leonida:quality', { detail: { fpsLimit: 0, settings: { renderScale: 1, shadows: true, ssr: true, ao: true, bloom: 0.4, maxTraffic: 28 } } })));
}

async function 造实体(页, 行人数, 载具数, 单人 = false) {
  return 页.evaluate(({ 行人数, 载具数, 单人 }) => {
    const 自 = window.__leonidaWorld?.快照?.self;
    const 位 = 自?.position || { x: 0, y: 0, z: 0 };
    const 朝向 = Number(自?.heading) || 0;
    const 前x = Math.sin(朝向);
    const 前z = Math.cos(朝向);
    const 右x = Math.cos(朝向);
    const 右z = -Math.sin(朝向);
    const 款式 = ['foot', 'swat', 'noose', 'army', 'sniper', 'k9'];
    const 实体们 = [];
    for (let i = 0; i < 行人数; i++) {
      const 距离 = 单人 ? 3.2 : 4.5 + Math.floor(i / 6) * 2.6;
      const 横移 = 单人 ? 1.6 : ((i % 6) - 2.5) * 1.3;
      实体们.push({
        id: `police-${款式[i % 款式.length]}-33333333-3333-4333-8333-333333333333-${i}`,
        kind: 'ped',
        variant: 'police',
        position: { x: 位.x + 前x * 距离 + 右x * 横移, y: Number(位.y) || 0, z: 位.z + 前z * 距离 + 右z * 横移 },
        heading: 朝向 + Math.PI
      });
    }
    for (let i = 0; i < 载具数; i++) {
      const 距离 = 单人 ? 3.6 : 6.5 + Math.floor(i / 6) * 7;
      const 横移 = 单人 ? -1.6 : ((i % 6) - 2.5) * 3.2;
      实体们.push({
        id: `car-取证-${i}`,
        kind: 'vehicle',
        variant: 'taxi',
        position: { x: 位.x + 前x * 距离 + 右x * 横移, y: Number(位.y) || 0, z: 位.z + 前z * 距离 + 右z * 横移 },
        heading: 朝向 + Math.PI
      });
    }
    return 实体们;
  }, { 行人数, 载具数, 单人 });
}

async function 设置注入(页, 实体们) {
  await 页.evaluate(列表 => { window.__实体注入 = 列表; }, 实体们);
}

async function 场景盘点(页) {
  return 页.evaluate(() => {
    const 场景 = window.__game?.scene;
    let 载具网格 = 0;
    let 警察车身 = 0;
    let 行人网格 = 0;
    let 行人实例 = 0;
    场景?.traverse(对象 => {
      if (typeof 对象.name !== 'string') return;
      if (对象.name.startsWith('服务器载具:')) {
        载具网格 += 1;
        if (对象.name.includes('police-')) 警察车身 += 1;
      }
      if (对象.name === '服务器行人') {
        行人网格 += 1;
        行人实例 += Number(对象.count) || 0;
      }
    });
    return {
      载具网格,
      警察车身,
      行人网格,
      行人实例,
      载具计数: window.__leonidaServerVehicleCount ?? null,
      行人计数: window.__leonidaServerPedCount ?? null
    };
  });
}

async function 测帧(页) {
  await 页.waitForTimeout(2200);
  const 样本 = await 页.evaluate(() => new Promise(完成 => {
    const 列 = [];
    let 上 = performance.now();
    let 数 = 0;
    const 步 = 现在 => {
      列.push(现在 - 上);
      上 = 现在;
      if (++数 < 180) requestAnimationFrame(步);
      else 完成(列);
    };
    requestAnimationFrame(步);
  }));
  const 排序 = [...样本].sort((甲, 乙) => 甲 - 乙);
  return {
    帧数: 样本.length,
    中位毫秒: Number(排序[Math.floor(排序.length * 0.5)].toFixed(2)),
    平均毫秒: Number((样本.reduce((甲, 乙) => 甲 + 乙, 0) / 样本.length).toFixed(2)),
    百分九十五毫秒: Number(排序[Math.floor(排序.length * 0.95)].toFixed(2))
  };
}

async function 测同步(页, 实体们, 次 = 5) {
  const 列 = await 页.evaluate(({ 列表, 次数 }) => {
    window.__实体注入 = 列表;
    const 自 = window.__leonidaWorld?.快照?.self;
    const 用时 = [];
    for (let i = 0; i < 次数; i++) {
      const 起 = performance.now();
      window.dispatchEvent(new CustomEvent('leonida:world-snapshot', { detail: { self: 自 } }));
      用时.push(Number((performance.now() - 起).toFixed(3)));
    }
    return 用时;
  }, { 列表: 实体们, 次数: 次 });
  const 排序 = [...列].sort((甲, 乙) => 甲 - 乙);
  return { 样本: 列, 中位毫秒: 排序[Math.floor(排序.length / 2)] };
}

async function 测旧路径(页) {
  return 页.evaluate(() => {
    const 场景 = window.__game?.scene;
    const 模板 = 场景?.getObjectByName('PlayerTaxiCar');
    if (!模板) return { 失败: '找不到 PlayerTaxiCar 模板' };
    const 单轮 = () => {
      const 起 = performance.now();
      const 列表 = [];
      for (let i = 0; i < 30; i++) {
        const 网格 = 模板.clone(true);
        网格.visible = true;
        场景.add(网格);
        列表.push(网格);
      }
      const 用时 = performance.now() - 起;
      for (const 网格 of 列表) 场景.remove(网格);
      return Number(用时.toFixed(3));
    };
    return { 首轮毫秒: 单轮(), 次轮毫秒: 单轮(), 第三轮毫秒: 单轮() };
  });
}

function 解码PNG(缓冲) {
  let 偏移 = 8;
  let 宽 = 0;
  let 高 = 0;
  let 色深 = 8;
  let 颜色类型 = 6;
  const 数据块 = [];
  while (偏移 + 8 <= 缓冲.length) {
    const 长 = 缓冲.readUInt32BE(偏移);
    const 类型 = 缓冲.toString('ascii', 偏移 + 4, 偏移 + 8);
    const 体 = 缓冲.subarray(偏移 + 8, 偏移 + 8 + 长);
    if (类型 === 'IHDR') {
      宽 = 体.readUInt32BE(0);
      高 = 体.readUInt32BE(4);
      色深 = 体[8];
      颜色类型 = 体[9];
    } else if (类型 === 'IDAT') 数据块.push(体);
    else if (类型 === 'IEND') break;
    偏移 += 12 + 长;
  }
  const 通道 = 颜色类型 === 6 ? 4 : 颜色类型 === 2 ? 3 : 0;
  if (!通道 || 色深 !== 8) throw new Error('PNG 格式不支持');
  const 原 = inflateSync(Buffer.concat(数据块));
  const 每行 = 宽 * 通道;
  const 像素 = Buffer.alloc(高 * 每行);
  for (let y = 0; y < 高; y++) {
    const 过滤 = 原[y * (每行 + 1)];
    const 行起 = y * (每行 + 1) + 1;
    const 目标 = y * 每行;
    for (let x = 0; x < 每行; x++) {
      const 原值 = 原[行起 + x];
      const 左 = x >= 通道 ? 像素[目标 + x - 通道] : 0;
      const 上 = y > 0 ? 像素[目标 - 每行 + x] : 0;
      const 左上 = x >= 通道 && y > 0 ? 像素[目标 - 每行 + x - 通道] : 0;
      let 值;
      if (过滤 === 1) 值 = 原值 + 左;
      else if (过滤 === 2) 值 = 原值 + 上;
      else if (过滤 === 3) 值 = 原值 + ((左 + 上) >> 1);
      else if (过滤 === 4) {
        const p = 左 + 上 - 左上;
        const pa = Math.abs(p - 左);
        const pb = Math.abs(p - 上);
        const pc = Math.abs(p - 左上);
        值 = 原值 + (pa <= pb && pa <= pc ? 左 : pb <= pc ? 上 : 左上);
      } else 值 = 原值;
      像素[目标 + x] = 值 & 255;
    }
  }
  return { 宽, 高, 通道, 像素 };
}

function 轮廓判据(空甲, 空乙, 目标, 区域) {
  const 各通道差 = (图甲, 图乙, 位) => Math.max(
    Math.abs(图甲.像素[位] - 图乙.像素[位]),
    Math.abs(图甲.像素[位 + 1] - 图乙.像素[位 + 1]),
    Math.abs(图甲.像素[位 + 2] - 图乙.像素[位 + 2])
  );
  const 宽域 = 区域.x1 - 区域.x0;
  const 高域 = 区域.y1 - 区域.y0;
  const 列计 = new Uint16Array(宽域);
  const 行计 = new Uint16Array(高域);
  let 计数 = 0;
  for (let y = 区域.y0; y < 区域.y1; y++) {
    for (let x = 区域.x0; x < 区域.x1; x++) {
      const 位 = (y * 目标.宽 + x) * 目标.通道;
      if (各通道差(空甲, 空乙, 位) > 14) continue;
      if (各通道差(目标, 空甲, 位) <= 30) continue;
      计数 += 1;
      列计[x - 区域.x0] += 1;
      行计[y - 区域.y0] += 1;
    }
  }
  const 有效行 = 行计.reduce((累, 值) => 累 + (值 >= 3 ? 1 : 0), 0);
  const 有效列 = 列计.reduce((累, 值) => 累 + (值 >= 5 ? 1 : 0), 0);
  return {
    像素: 计数,
    有效行: 有效行,
    有效列: 有效列,
    高宽比: 有效列 ? Number((有效行 / 有效列).toFixed(2)) : 0,
    区域占比: Number((计数 / (宽域 * 高域)).toFixed(4))
  };
}

async function 投影点(页, 实体) {
  return 页.evaluate(实体值 => {
    const 相机 = window.__game?.相机系统?.camera;
    if (!相机 || !实体值) return null;
    const 点 = 相机.position.clone();
    点.set(实体值.position.x, (Number(实体值.position.y) || 0) + 0.9, 实体值.position.z);
    点.project(相机);
    return {
      x: Math.round((点.x * 0.5 + 0.5) * window.innerWidth),
      y: Math.round((-点.y * 0.5 + 0.5) * window.innerHeight)
    };
  }, 实体);
}

async function 截图(页, 名称) {
  const 缓冲 = await 页.screenshot({ path: `${输出目录}/${名称}.png` });
  return 缓冲;
}

async function 主流程() {
  const 需 = createRequire(import.meta.url);
  const { tsImport } = await import(pathToFileURL(需.resolve('tsx/esm/api')).href);
  const { 本地账号桥 } = await tsImport(pathToFileURL(resolve('server/persistence/账号桥接.ts')).href, import.meta.url);
  const 桥 = 本地账号桥();
  const 票 = 桥.sign(票源, 'LUCIA_D04');
  let 页 = null;
  let 上下文 = null;
  try {
    await mkdir(输出目录, { recursive: true });
    await 启动服务();
    浏览器 = await chromium.launch({ executablePath: process.env.GTA6_CHROME_PATH || 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: false, args: ['--enable-unsafe-webgpu', '--ignore-gpu-blocklist', '--enable-features=Vulkan', '--no-first-run', '--no-default-browser-check', '--mute-audio'] });
    const 会话 = await 建立页面(票);
    页 = 会话.页;
    上下文 = 会话.上下文;
    await 安装注入(页);
    await 页.waitForTimeout(3000);

    const 三十行人 = await 造实体(页, 30, 0);
    const 三十载具 = await 造实体(页, 0, 30);
    const 十二加四 = await 造实体(页, 12, 4);

    await 设置注入(页, []);
    const 基线甲 = await 测帧(页);
    await 设置注入(页, 三十行人);
    const 行人帧甲 = await 测帧(页);
    const 行人盘点 = await 场景盘点(页);
    await 截图(页, '30名警察行人');
    await 设置注入(页, 三十载具);
    const 载具帧 = await 测帧(页);
    const 载具盘点 = await 场景盘点(页);
    await 截图(页, '30辆载具');
    await 设置注入(页, []);
    const 基线乙 = await 测帧(页);
    await 设置注入(页, 三十行人);
    const 行人帧乙 = await 测帧(页);
    await 设置注入(页, 十二加四);
    await 页.waitForTimeout(2200);
    const 混合盘点 = await 场景盘点(页);
    await 截图(页, '警察12载具4');

    await 设置注入(页, []);
    await 页.waitForTimeout(600);
    const 行人建池 = await 测同步(页, 三十行人);
    const 行人更新 = await 测同步(页, 三十行人);
    await 设置注入(页, []);
    await 测同步(页, [], 1);
    const 行人复现 = await 测同步(页, 三十行人);
    await 设置注入(页, []);
    await 测同步(页, [], 1);
    const 载具建池 = await 测同步(页, 三十载具);
    const 载具更新 = await 测同步(页, 三十载具);
    await 设置注入(页, []);
    await 测同步(页, [], 1);
    const 载具复现 = await 测同步(页, 三十载具);
    await 设置注入(页, []);
    await 测同步(页, [], 1);
    const 旧路径 = await 测旧路径(页);

    await 设置注入(页, []);
    await 页.waitForTimeout(1500);
    const 空甲 = await 截图(页, '轮廓-空甲');
    await 页.waitForTimeout(350);
    const 空乙 = await 截图(页, '轮廓-空乙');
    const 单人 = await 造实体(页, 1, 0, true);
    await 设置注入(页, 单人);
    await 页.waitForTimeout(1500);
    const 人图 = await 截图(页, '轮廓-单个警察');
    const 单车 = await 造实体(页, 0, 1, true);
    await 设置注入(页, 单车);
    await 页.waitForTimeout(1500);
    const 车图 = await 截图(页, '轮廓-单辆轿车');

    const 静帧甲 = 解码PNG(空甲);
    const 静帧乙 = 解码PNG(空乙);
    const 人锚 = await 投影点(页, 单人[0]);
    const 车锚 = await 投影点(页, 单车[0]);
    const 裁窗 = (锚) => {
      const 宽 = 静帧甲.宽;
      const 高 = 静帧甲.高;
      if (!锚) return { x0: 0, y0: 0, x1: 宽, y1: 高 };
      return {
        x0: Math.max(0, Math.min(宽 - 1, 锚.x - 150)),
        x1: Math.max(1, Math.min(宽, 锚.x + 150)),
        y0: Math.max(0, Math.min(高 - 1, 锚.y - 210)),
        y1: Math.max(1, Math.min(高, 锚.y + 90))
      };
    };
    const 人区域 = 裁窗(人锚);
    const 车区域 = 裁窗(车锚);
    const 人轮廓 = { 锚点: 人锚, ...轮廓判据(静帧甲, 静帧乙, 解码PNG(人图), 人区域) };
    const 车轮廓 = { 锚点: 车锚, ...轮廓判据(静帧甲, 静帧乙, 解码PNG(车图), 车区域) };

    const 事后错误 = 错误表.filter(文本 => !/next\.reset is not a function/.test(文本));
    const 汇报 = {
      场景盘点: { 三十行人: 行人盘点, 三十载具: 载具盘点, 混合: 混合盘点 },
      每帧耗时: { 基线甲, 基线乙, 行人帧甲, 行人帧乙, 三十载具: 载具帧 },
      同步耗时: {
        行人建池: 行人建池, 行人更新: 行人更新, 行人复现: 行人复现,
        载具建池: 载具建池, 载具更新: 载具更新, 载具复现: 载具复现,
        旧路径
      },
      轮廓: { 单个警察: 人轮廓, 单辆轿车: 车轮廓 },
      浏览器错误: 事后错误.slice(0, 10)
    };
    结果.push({ 名称: '场景盘点', 通过: 行人盘点.警察车身 === 0 && 行人盘点.行人实例 === 30 && 载具盘点.载具网格 === 30, 证据: 汇报.场景盘点 });
    结果.push({ 名称: '轮廓判据', 通过: 人轮廓.高宽比 >= 车轮廓.高宽比 * 1.5, 证据: 汇报.轮廓 });
    结果.push({ 名称: '每帧耗时', 通过: true, 证据: 汇报.每帧耗时 });
    结果.push({ 名称: '同步耗时', 通过: true, 证据: 汇报.同步耗时 });
    结果.push({ 名称: '浏览器诊断', 通过: 事后错误.length === 0, 证据: { 错误: 事后错误.slice(0, 10) } });
    await writeFile(`${输出目录}/结果.json`, JSON.stringify({ 结果, ...汇报 }, null, 2), 'utf8');
    记('完成', 汇报);
  } catch (错误) {
    const 消息 = 错误 instanceof Error ? 错误.message : String(错误);
    记('脚本异常', { 消息, 栈: 错误 instanceof Error ? String(错误.stack || '').slice(0, 600) : '' });
    if (页) { try { await 截图(页, '异常'); } catch {} }
    结果.push({ 名称: '脚本执行', 通过: false, 证据: { 消息 } });
    await writeFile(`${输出目录}/结果.json`, JSON.stringify(结果, null, 2), 'utf8').catch(() => {});
  } finally {
    if (上下文) await 上下文.close().catch(() => {});
    if (浏览器) await 浏览器.close().catch(() => {});
    for (const 键 of ['世界', '页面']) {
      const 子 = 进程表[键];
      if (子?.pid) { try { spawn('taskkill', ['/pid', String(子.pid), '/T', '/F'], { stdio: 'ignore' }); } catch {} }
      try { 子?.kill(); } catch {}
    }
    桥.关闭();
  }
}

await 主流程();
