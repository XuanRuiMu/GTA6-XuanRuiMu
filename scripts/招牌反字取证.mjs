import { chromium } from 'playwright';
import { mkdir } from 'node:fs/promises';
import { rmSync, writeFileSync, readFileSync } from 'node:fs';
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
const { blockAt } = await tsImport(pathToFileURL(resolve('client/world/js/城市配置.js')).href, import.meta.url);
const 桥 = 本地账号桥();

const 端口世界 = Number(process.env.GTA6_WORLD_PORT || 8823);
const 端口页面 = Number(process.env.GTA6_DEV_PORT || 5223);
const 地址 = `http://127.0.0.1:${端口页面}/`;
const 输出目录 = resolve(process.env.GTA6_SIGN_DIR || '临时文件/招牌反字');
const 结果 = { 选面: [], 拍: {}, 分析: {}, 错误: [] };
const 时间标记 = () => { const d = new Date(); const 段 = (值, 位 = 2) => String(值).padStart(位, '0'); return `${d.getFullYear()}${段(d.getMonth() + 1)}${段(d.getDate())}-${段(d.getHours())}${段(d.getMinutes())}${段(d.getSeconds())}`; };

function 记(...内容) { console.log('[招牌反字]', ...内容); }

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

function 裁块(图, 左, 上, 右, 下) {
  const 宽 = 右 - 左, 高 = 下 - 上;
  const 像素 = new Uint8Array(宽 * 高 * 3);
  for (let y = 0; y < 高; y++) {
    for (let x = 0; x < 宽; x++) {
      const 源 = ((上 + y) * 图.宽 + 左 + x) * 图.通道;
      const 标 = (y * 宽 + x) * 3;
      像素[标] = 图.像素[源]; 像素[标 + 1] = 图.像素[源 + 1]; 像素[标 + 2] = 图.像素[源 + 2];
    }
  }
  return { 宽, 高, 像素 };
}

function 比较块(甲, 乙) {
  let 和 = 0, 超 = 0;
  const 总 = 甲.宽 * 甲.高;
  const 差像素 = Buffer.alloc(总 * 3);
  for (let i = 0; i < 总; i++) {
    let 本 = 0;
    for (let c = 0; c < 3; c++) 本 = Math.max(本, Math.abs(甲.像素[i * 3 + c] - 乙.像素[i * 3 + c]));
    和 += 本;
    if (本 > 20) 超++;
    const 亮 = Math.min(255, 本 * 8);
    差像素[i * 3] = 亮; 差像素[i * 3 + 1] = 亮; 差像素[i * 3 + 2] = 亮;
  }
  return { 平均差: Number((和 / 总).toFixed(2)), 超20占比: Number((超 / 总).toFixed(4)), 像素: 差像素 };
}

function 红面板(图) {
  const 格 = 16;
  const 列数 = Math.ceil(图.宽 / 格), 行数 = Math.ceil(图.高 / 格);
  const 红格 = new Uint8Array(列数 * 行数);
  const 红像素 = new Uint32Array(列数 * 行数);
  for (let y = 0; y < 图.高; y++) {
    for (let x = 0; x < 图.宽; x++) {
      const 基 = (y * 图.宽 + x) * 图.通道;
      const r = 图.像素[基], g = 图.像素[基 + 1], b = 图.像素[基 + 2];
      if (r > 110 && b > 110 && g + 45 < Math.min(r, b)) 红像素[Math.floor(y / 格) * 列数 + Math.floor(x / 格)]++;
    }
  }
  for (let i = 0; i < 红格.length; i++) if (红像素[i] >= 12) 红格[i] = 1;
  const 访问 = new Uint8Array(列数 * 行数);
  let 最大 = null;
  for (let 起 = 0; 起 < 红格.length; 起++) {
    if (!红格[起] || 访问[起]) continue;
    const 栈 = [起];
    访问[起] = 1;
    const 组 = [];
    while (栈.length) {
      const 当前 = 栈.pop();
      组.push(当前);
      const cx = 当前 % 列数, cy = Math.floor(当前 / 列数);
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, -1], [1, -1], [-1, 1]]) {
        const nx = cx + dx, ny = cy + dy;
        if (nx < 0 || ny < 0 || nx >= 列数 || ny >= 行数) continue;
        const 邻 = ny * 列数 + nx;
        if (红格[邻] && !访问[邻]) { 访问[邻] = 1; 栈.push(邻); }
      }
    }
    if (!最大 || 组.length > 最大.组.length) 最大 = { 组 };
  }
  if (!最大) return null;
  let 左 = 1e9, 右 = -1, 上 = 1e9, 下 = -1, 像素数 = 0;
  for (const 格号 of 最大.组) {
    const cx = 格号 % 列数, cy = Math.floor(格号 / 列数);
    左 = Math.min(左, cx * 格); 右 = Math.max(右, cx * 格 + 格 - 1);
    上 = Math.min(上, cy * 格); 下 = Math.max(下, cy * 格 + 格 - 1);
    像素数 += 红像素[格号];
  }
  return { 像素数, 框: [左, 上, Math.min(图.宽 - 1, 右), Math.min(图.高 - 1, 下)], 格数: 最大.组.length };
}

function 两侧留白(图, 框) {
  const [左, 上, 右, 下] = 框;
  const 宽 = 右 - 左 + 1;
  const 左界 = 左 + Math.round(宽 * 0.25), 右界 = 右 - Math.round(宽 * 0.25);
  let 左量 = 0, 右量 = 0;
  for (let y = 上; y <= 下; y++) {
    for (let x = 左; x <= 右; x++) {
      const 基 = (y * 图.宽 + x) * 图.通道;
      const r = 图.像素[基], g = 图.像素[基 + 1], b = 图.像素[基 + 2];
      if (r > 110 && b > 110 && g + 45 < Math.min(r, b)) continue;
      if ((r + g + b) / 3 < 90) continue;
      if (x < 左界) 左量++; else if (x > 右界) 右量++;
    }
  }
  return { 左量, 右量, 判: 左量 > 右量 * 1.5 ? '左' : 右量 > 左量 * 1.5 ? '右' : '均' };
}

function 分析全部(结果) {
  const 取图 = 标签 => new Map((结果.拍[标签] ?? []).map(项 => [项.序, 项]));
  const 甲 = 取图('翻字开'), 乙 = 取图('翻字关');
  for (const [序, 项A] of 甲) {
    const 项B = 乙.get(序);
    if (!项A || !项B || !项A.红 || !项B.红) continue;
    const 框 = 项A.红.框;
    if (框[2] - 框[0] < 200) continue;
    const 图A = 读PNG(项A.文件), 图B = 读PNG(项B.文件);
    const 开 = 两侧留白(图A, 框), 关 = 两侧留白(图B, 框);
    const 块A = 裁块(图A, 框[0], 框[1], 框[2] + 1, 框[3] + 1);
    const 块B = 裁块(图B, 框[0], 框[1], 框[2] + 1, 框[3] + 1);
    const 直接 = 比较块(块A, 块B);
    结果.分析[序] = {
      机位: 项A.机位, 面板宽: 框[2] - 框[0], 翻字开: 开, 翻字关: 关,
      平均差: 直接.平均差, 差超20: 直接.超20占比,
      翻字生效: 开.判 !== 关.判
    };
    记('分析', 序, JSON.stringify(结果.分析[序]));
  }
  结果.统计 = {
    宽带数: Object.keys(结果.分析).length,
    翻字生效数: Object.values(结果.分析).filter(项 => 项.翻字生效).length,
    开侧在右: Object.values(结果.分析).filter(项 => 项.翻字开.判 === '右').length,
    关侧在左: Object.values(结果.分析).filter(项 => 项.翻字关.判 === '左').length
  };
  记('统计', JSON.stringify(结果.统计));
}

if (process.env.GTA6_SIGN_ANALYZE === '1') {
  const 旧 = JSON.parse(readFileSync(resolve(输出目录, '招牌结果.json'), 'utf8'));
  结果.选面 = 旧.选面;
  结果.拍 = 旧.拍;
  结果.扫描 = 旧.扫描;
  分析全部(结果);
  writeFileSync(resolve(输出目录, '招牌结果-重分析.json'), JSON.stringify(结果, null, 2));
  记('重分析完成');
  process.exit(0);
}

const 材质文件 = resolve('client/world/js/TSL材质.js');
const 材质原文 = readFileSync(材质文件, 'utf8');

function 写调试接缝() {
  const 原文马甲 = `  labels.forEach((label, i) => ctx.fillText(label, 256, i * 64 + 32, 464));`;
  const 带标记 = [
    `  if (globalThis.localStorage?.getItem('leonida.招牌标记') === '1') {`,
    `    labels.forEach((label, i) => { ctx.fillStyle = '#fff'; ctx.fillRect(16, i * 64 + 14, 40, 44); });`,
    `  } else labels.forEach((label, i) => ctx.fillText(label, 256, i * 64 + 32, 464));`
  ].join(String.fromCharCode(10));
  const 原文signU = `  const signU = x.sub(width.mul(0.5)).div(signWidth).add(0.5);`;
  const 带翻字 = [
    `  const 翻字 = globalThis.localStorage?.getItem('leonida.招牌翻字') === '0'`,
    `    ? float(0.0)`,
    `    : float(1.0).sub(facadeAlongZ).mul(step(0.0, facadeWorldNormal.x));`,
    `  const signU = mix(x.sub(width.mul(0.5)).div(signWidth).add(0.5), float(0.5).sub(x.sub(width.mul(0.5)).div(signWidth)), 翻字);`
  ].join(String.fromCharCode(10));
  const 原文frame = `  const frame = mix(mix(paint, color(0x92958d), metal), color(0xe0d7bb), signInk);`;
  const 带调试 = [
    `  const 基frame = mix(mix(paint, color(0x92958d), metal), color(0xe0d7bb), signInk);`,
    `  const frame = globalThis.localStorage?.getItem('leonida.招牌调试') === '2'`,
    `    ? mix(基frame, color(0xff00ff), mask.mul(signMask).mul(float(1.0).sub(signInk)).mul(4.0).clamp(0.0, 1.0))`,
    `    : 基frame;`
  ].join(String.fromCharCode(10));
  let 文本 = 材质原文;
  文本 = 文本.replace(原文马甲, 带标记);
  文本 = 文本.replace(原文signU, 带翻字);
  文本 = 文本.replace(原文frame, 带调试);
  if (文本 === 材质原文) throw new Error('调试接缝没有写进去：TSL材质.js 的结构已变');
  writeFileSync(材质文件, 文本);
}

const 等待 = 毫秒 => new Promise(完成 => setTimeout(完成, 毫秒));

await mkdir(输出目录, { recursive: true });
for (const 后缀 of ['', '-wal', '-shm']) { try { rmSync(resolve(输出目录, `取证.sqlite${后缀}`), { force: true }); } catch {} }
写调试接缝();
process.on('exit', () => { try { writeFileSync(材质文件, 材质原文); } catch {} });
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

  async function 开世界() {
    let 就绪 = false;
    for (let 尝试 = 0; 尝试 < 2 && !就绪; 尝试++) {
      await 页.goto(地址, { waitUntil: 'domcontentloaded' });
      try { await 页.waitForFunction(() => document.getElementById('entry-screen')?.classList.contains('hidden') === true && window.__leonidaWorld?.快照?.self, null, { timeout: 120000 }); 就绪 = true; } catch { await 等待(1500); }
    }
    if (!就绪) throw new Error('页面未就绪');
    await 等待(1800);
    await 页.evaluate(() => {
      const 系统 = window.__game?.cameraSystem;
      if (!系统 || 系统.__固定机位) return;
      const 原 = 系统.update.bind(系统);
      系统.__固定机位 = true;
      系统.update = (dt, elapsed) => {
        const 机位 = window.__机位;
        if (!机位) return 原(dt, elapsed);
        const 相机 = 系统.camera;
        相机.position.set(机位.x, 机位.y, 机位.z);
        相机.lookAt(机位.看x, 机位.看y, 机位.看z);
        系统.currentPos.copy(相机.position);
      };
    });
  }

  const 发报文 = 报文 => 页.evaluate(值 => { const 套接 = window.__leonidaWorld?.socket; if (!套接 || 套接.readyState !== WebSocket.OPEN) return false; 套接.send(JSON.stringify(值)); return true; }, 报文);

  async function 载入() {
    const 内容 = {
      角色: 'lucia', 位置: { x: 4, y: 0, z: 480 }, 朝向: 0.4, 现金: 5000, 银行: 100000,
      武器: { fists: { magazine: 0, reserve: 0 }, pistol: { magazine: 8, reserve: 80 } },
      当前武器: 'pistol', 收藏: [], 载具: '', 任务进度: [],
      原生任务存档: { 版本: 1, 活动任务: null, 任务: {}, 已错过: ['ambulanceChaser'] }
    };
    await 发报文({ type: 'save:load', 版本: 1, 校验: 校验和(JSON.stringify(内容)), 内容 });
    for (let 次数 = 0; 次数 < 40; 次数++) {
      await 等待(300);
      const 位 = await 页.evaluate(() => { const p = window.__leonidaWorld?.快照?.self?.position; return p ? { x: p.x, z: p.z } : null; });
      if (位 && Math.hypot(位.x - 4, 位.z - 480) < 1.5) break;
    }
    await 等待(800);
  }

  let 当前机位 = null;
  async function 设机位(机位) {
    当前机位 = 机位;
    await 页.evaluate(值 => { window.__机位 = 值; }, 机位);
    await 等待(420);
  }

  async function 截图(名) {
    const 文件 = resolve(输出目录, `${名}-${时间标记()}.png`);
    await 页.screenshot({ path: 文件 });
    return 文件;
  }

  async function 稳截图(名) {
    for (let 尝试 = 0; 尝试 < 3; 尝试++) {
      try { return await 截图(名); }
      catch (错) {
        记('截图失败，重载页面', 错.message);
        await 开世界();
        await 载入();
        if (当前机位) await 设机位(当前机位);
      }
    }
    throw new Error(`截图连续失败：${名}`);
  }

  const 拍一轮 = async (标签, 翻字, 位置表) => {
    await 页.addInitScript(({ 翻字值 }) => {
      localStorage.setItem('leonida.招牌翻字', 翻字值);
      localStorage.setItem('leonida.招牌标记', '1');
      localStorage.setItem('leonida.招牌调试', '2');
    }, { 翻字值: 翻字 ? '1' : '0' });
    await 开世界();
    await 载入();
    const 名单 = [];
    for (const [序, 位] of 位置表.entries()) {
      await 设机位(位.机位);
      const 文件 = await 稳截图(`招牌-${标签}-${序}`);
      const 图 = 读PNG(文件);
      名单.push({ 序, 名: 位.名, 机位: 位.机位, 文件, 红: 红面板(图) });
    }
    结果.拍[标签] = 名单;
    记('拍', 标签, 名单.filter(项 => 项.红).length);
  };

  const 中心 = { x: Number(process.env.GTA6_SIGN_X || -150), z: Number(process.env.GTA6_SIGN_Z || 340) };
  await 开世界();
  await 载入();
  const 楼体们 = await 页.evaluate(() => {
    const 列 = window.__game?.controllerManager?.colliders ?? [];
    return 列.filter(c => Number.isFinite(c.minX) && Number.isFinite(c.maxX) && Number.isFinite(c.minZ) && Number.isFinite(c.maxZ) && Number(c.maxY) > 9 && c.maxX - c.minX >= 6 && c.maxZ - c.minZ >= 6).map(c => ({ minX: c.minX, maxX: c.maxX, minZ: c.minZ, maxZ: c.maxZ, maxY: c.maxY }));
  });
  const 位置表 = [];
  for (const 体 of 楼体们) {
    const 半x = (体.minX + 体.maxX) / 2, 半z = (体.minZ + 体.maxZ) / 2;
    if (Math.hypot(半x - 中心.x, 半z - 中心.z) > 90) continue;
    const 四面 = [
      { 名: '东', 机位: 位 => ({ x: 体.maxX + 4.5, y: 3.4, z: 位, 看x: 体.maxX, 看y: 3.2, 看z: 位 }), 起: 体.minZ + 2, 跨度: 体.maxZ - 体.minZ },
      { 名: '西', 机位: 位 => ({ x: 体.minX - 4.5, y: 3.4, z: 位, 看x: 体.minX, 看y: 3.2, 看z: 位 }), 起: 体.minZ + 2, 跨度: 体.maxZ - 体.minZ },
      { 名: '南', 机位: 位 => ({ x: 位, y: 3.4, z: 体.maxZ + 4.5, 看x: 位, 看y: 3.2, 看z: 体.maxZ }), 起: 体.minX + 2, 跨度: 体.maxX - 体.minX },
      { 名: '北', 机位: 位 => ({ x: 位, y: 3.4, z: 体.minZ - 4.5, 看x: 位, 看y: 3.2, 看z: 体.minZ }), 起: 体.minX + 2, 跨度: 体.maxX - 体.minX }
    ];
    for (const 面 of 四面) {
      for (const 比例 of [0.25, 0.5, 0.75]) {
        const 机位 = 面.机位(面.起 + 面.跨度 * 比例);
        if (blockAt(机位.x, 机位.z)) continue;
        位置表.push({ 名: 面.名, 机位 });
      }
    }
  }
  记('位置数', 位置表.length);
  await 拍一轮('翻字开', true, 位置表);
  await 拍一轮('翻字关', false, 位置表);
  分析全部(结果);
} catch (错) {
  结果.错误.push(`主流程:${错.message}`);
  记('失败', 错.message);
} finally {
  try { await 浏览器.close(); } catch {}
  收尸();
  writeFileSync(材质文件, 材质原文);
  writeFileSync(resolve(输出目录, '招牌结果.json'), JSON.stringify(结果, null, 2));
  记('完成，JSON 在', 输出目录);
}
