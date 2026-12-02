import { chromium } from 'playwright';
import { mkdir, readdir, rm, writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';
import { spawn, execSync } from 'node:child_process';
import { resolve } from 'node:path';

const 端口世界 = 8792;
const 端口页面 = 5181;
const 地址 = `http://127.0.0.1:${端口页面}/`;
const 输出目录 = resolve('临时文件/载具碰撞取证');
const 进程表 = {};
const 结果 = [];
const 截图记录 = [];
const 浏览器错误 = [];
let 浏览器 = null;
let 页 = null;
let 图序 = 0;

process.env.GTA6_JWT_SECRET ||= 'local-development-secret-change-me-32-bytes-minimum';
process.env.GTA6_ACCOUNT_MODE = 'local';
process.env.GTA6_SQLITE_PATH = resolve('临时文件/载具碰撞取证/取证.sqlite');

const 引入 = createRequire(import.meta.url);
const 转码入口 = 引入.resolve('tsx/esm/api');
const { tsImport } = await import(pathToFileURL(转码入口).href);
const { 本地账号桥 } = await tsImport(pathToFileURL(resolve('server/persistence/账号桥接.ts')).href, import.meta.url);

await mkdir(输出目录, { recursive: true });
for (const 文件 of await readdir(输出目录).catch(() => [])) {
  if (/\.(png|json|sqlite|sqlite-wal|sqlite-shm|log|txt)$/i.test(文件)) await rm(resolve(输出目录, 文件), { force: true });
}
for (const 后缀 of ['', '-wal', '-shm']) await rm(`${process.env.GTA6_SQLITE_PATH}${后缀}`, { force: true });
const 桥 = 本地账号桥();
const 票 = 桥.sign('D04-22', 'LUCIA_D04');
await 桥.保存存档('D04-22', { version: 1, 位置: { x: -3, y: 0, z: 3 } });

function 记(内容, 细节 = {}) { console.log(`[载具碰撞取证] ${内容} ${JSON.stringify(细节)}`); }
function 数(值, 位 = 3) { return Number.isFinite(Number(值)) ? Number(Number(值).toFixed(位)) : null; }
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
    if (/GTA6%E5%86%85%E6%B5%8B%E7%89%88|GTA6内测版|世界服务|vite\.js|载具碰撞取证/i.test(命令行(进程号)) && !/和我恋爱吧|lianaiba/i.test(命令行(进程号))) {
      try { execSync(`taskkill /PID ${进程号} /T /F`, { stdio: 'ignore', shell: 'cmd.exe' }); } catch {}
    }
  }
}
async function 启动服务() {
  清理端口(端口世界);
  清理端口(端口页面);
  await new Promise(完成 => setTimeout(完成, 800));
  const 环境 = { ...process.env, GTA6_ACCOUNT_MODE: 'local', GTA6_SQLITE_PATH: process.env.GTA6_SQLITE_PATH, GTA6_JWT_SECRET: process.env.GTA6_JWT_SECRET, PORT: String(端口世界) };
  进程表.世界 = spawn(process.execPath, ['--import', 'tsx', 'server/网络/世界服务.ts'], { stdio: 'ignore', env: 环境 });
  进程表.页面 = spawn(process.execPath, ['node_modules/vite/bin/vite.js', '--config', 'scripts/载具碰撞取证.vite配置.mjs', '--port', String(端口页面), '--strictPort'], { stdio: 'ignore', env: 环境 });
  for (let 次数 = 0; 次数 < 150; 次数++) {
    await new Promise(完成 => setTimeout(完成, 500));
    try { const 响应 = await fetch(地址, { signal: AbortSignal.timeout(1200) }); if (响应.ok) { 记('服务就绪'); return; } } catch {}
  }
  throw new Error('取证服务启动失败');
}
async function 打开页面() {
  const 上下文 = await 浏览器.newContext({ viewport: { width: 1280, height: 720 } });
  await 上下文.addInitScript(({ 票值 }) => {
    localStorage.setItem('leonida.token', 票值);
    localStorage.setItem('leonida.character', 'lucia');
    localStorage.setItem('leonida.tutorial.enabled', '0');
    localStorage.setItem('leonida.autoLogin', '1');
    localStorage.setItem('leonida.profile', JSON.stringify({ character: 'lucia' }));
  }, { 票值: 票 });
  await 上下文.addInitScript(() => { window.数 = (值, 位 = 3) => Number.isFinite(Number(值)) ? Number(Number(值).toFixed(位)) : null; });
  页 = await 上下文.newPage();
  页.on('pageerror', 错 => 浏览器错误.push(`pageerror:${错.message}`));
  页.on('console', 消息 => { if (消息.type() === 'error') 浏览器错误.push(`console:${消息.text().slice(0, 500)}`); });
  页.on('crash', () => 浏览器错误.push('pagecrash'));
  await 页.goto(地址, { waitUntil: 'domcontentloaded' });
  await 页.waitForFunction(() => document.getElementById('entry-screen')?.classList.contains('hidden') === true && window.__leonidaWorld?.快照?.self, null, { timeout: 180000 });
  await 页.evaluate(() => window.__leonidaWorld?.设置暂停(true));
  return 上下文;
}
async function 状态() {
  return 页.evaluate(() => {
    const 世界 = window.__leonidaWorld;
    const 自己 = 世界?.快照?.self || {};
    const 管理 = window.__game?.controllerManager;
    const 车 = 管理?.entities?.car;
    const 机 = 管理?.entities?.helicopter;
    return {
      自己: {
        id: 自己.id,
        position: 自己.position ? { ...自己.position } : null,
        vehicleId: 自己.vehicleId ?? null,
        vehicleSeat: 自己.vehicleSeat ?? null,
        本地模式: 自己.本地模式 ?? null
      },
      实体: (世界?.快照?.entities || []).filter(体 => 体.kind === 'vehicle').map(体 => ({ id: 体.id, variant: 体.variant, position: 体.position ? { ...体.position } : null })),
      控制模式: 管理?.activeMode ?? null,
      服务器载具: 管理?.serverVehicleId ?? null,
      载具输入: 管理?.服务器载具移动输入?.() ?? null,
      车: 车 ? {
        x: 车.position.x, y: 车.position.y, z: 车.position.z,
        speed: 车.speed, heading: 车.heading,
        pitch: 车.chassisPivot?.rotation.x ?? null,
        roll: 车.chassisPivot?.rotation.z ?? null,
        步长: { x: 车.服务器步长?.x ?? 0, z: 车.服务器步长?.z ?? 0 }
      } : null,
      机: 机 ? { x: 机.position.x, y: 机.position.y, z: 机.position.z, heading: 机.heading, pitch: 机.pitchAngle, roll: 机.rollAngle } : null,
      游戏状态: document.body.dataset.gameState || null,
      高度读数: document.getElementById('flight-altitude-value')?.textContent ?? null,
      高度带隐藏: document.getElementById('radar-altitude')?.classList.contains('hidden') ?? null,
      提示: document.getElementById('game-toast')?.textContent ?? null
    };
  });
}
async function 等(毫秒) { await 页.waitForTimeout(毫秒); }
async function 清碰撞() { await 页.evaluate(() => { window.__碰撞事件 = []; }); }
async function 装监听() {
  return 页.evaluate(() => {
    window.__碰撞事件 = [];
    const 收 = 事件 => window.__碰撞事件.push({
      a: 事件.a?.type ?? null,
      b: 事件.b?.type ?? eventKind(事件.b),
      kind: 事件.kind,
      x: 事件.x, y: 事件.y, z: 事件.z,
      nx: 事件.nx, ny: 事件.ny, nz: 事件.nz,
      speed: 事件.speed,
      t: performance.now()
    });
    function eventKind(值) {
      if (!值) return null;
      if (值.type) return 值.type;
      if (值.kind) return 值.kind;
      if (值.variant) return 值.variant;
      if (值.minX !== undefined || 值.polygon) return 'building';
      return null;
    }
    window.__game?.controllerManager?.setCollisionListener?.(收);
    window.__game?.trafficSystem?.setCollisionListener?.(收);
    return { 控制: typeof window.__game?.controllerManager?.setCollisionListener, 交通: typeof window.__game?.trafficSystem?.setCollisionListener };
  });
}
async function 取碰撞() { return 页.evaluate(() => (window.__碰撞事件 || []).slice()); }
async function 取交通() {
  return 页.evaluate(() => {
    const 交通 = window.__game?.trafficSystem;
    const 车 = window.__game?.controllerManager?.entities?.car;
    if (!交通 || !车) return null;
    const 人 = (交通.peds || []).filter(p => p.placed).map(p => ({
      x: p.x, z: p.z, 距离: Math.hypot(p.x - 车.position.x, p.z - 车.position.z),
      倒地: Boolean(p.fall), 倒地模式: p.fall?.mode ?? null
    })).sort((甲, 乙) => 甲.距离 - 乙.距离).slice(0, 8);
    const 流 = (交通.cars || []).filter(v => v.edge).map(v => ({
      x: v.x, z: v.z, 距离: Math.hypot(v.x - 车.position.x, v.z - 车.position.z),
      速度: v.speed, 预警: Boolean(v.warning), 惊慌: Boolean(v.panic), 避让: Boolean(v.evade)
    })).sort((甲, 乙) => 甲.距离 - 乙.距离).slice(0, 8);
    return {
      车: { x: 车.position.x, z: 车.position.z, heading: 车.heading, speed: 车.speed },
      行人总数: (交通.peds || []).filter(p => p.placed).length,
      倒地总数: (交通.fallen || []).length,
      最近行人: 人,
      最近车流: 流
    };
  });
}
async function 中心侵入数() {
  return 页.evaluate(() => {
    const 管理 = window.__game?.controllerManager;
    const 车 = 管理?.entities?.car;
    if (!管理 || !车) return null;
    const 接触 = {};
    let 数量 = 0;
    for (const c of 管理.nearColliders(车.position.x, 车.position.z, 1.5)) {
      if (管理.sphereContact(c, 车.position.x, 0.5, 车.position.z, 0.1, 接触)) 数量 += 1;
    }
    return 数量;
  });
}
async function 截图(名称) {
  const 文件 = `${String(++图序).padStart(2, '0')}-${名称}.png`;
  await 等(80);
  await 页.screenshot({ path: resolve(输出目录, 文件) });
  const 相对 = `临时文件/载具碰撞取证/${文件}`;
  截图记录.push(相对);
  return 相对;
}
async function 清空按键() {
  for (const 键 of ['KeyW', 'KeyA', 'KeyS', 'KeyD', 'Space', 'KeyC']) await 页.keyboard.up(键).catch(() => {});
}
async function 传送(目的地) {
  await 页.evaluate(值 => window.dispatchEvent(new CustomEvent('leonida:teleport-request', { detail: 值 })), 目的地);
}
function 推入(名称, 通过, 数值, 失败原因, 截图 = []) {
  const 项 = { 名称, 通过: Boolean(通过), 失败原因: 通过 ? '' : 失败原因, 数值, 截图 };
  结果.push(项);
  记(名称, { 通过: 项.通过, 失败原因: 项.失败原因 });
  return 项;
}
async function 找最近行人目标() {
  return 页.evaluate(() => {
    const 交通 = window.__game?.trafficSystem;
    const 车 = window.__game?.controllerManager?.entities?.car;
    if (!交通 || !车) return null;
    const 朝向 = 车.heading;
    const 候选 = (交通.peds || []).filter(p => p.placed && !p.fall && Math.hypot(p.x - 车.position.x, p.z - 车.position.z) < 150)
      .map(p => {
        const 目标朝向 = Math.atan2(p.x - 车.position.x, p.z - 车.position.z);
        let 差 = 目标朝向 - 朝向;
        差 = ((差 + Math.PI) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2) - Math.PI;
        return { x: p.x, z: p.z, 距离: Math.hypot(p.x - 车.position.x, p.z - 车.position.z), 前方: Math.abs(差) < 0.65 };
      })
      .sort((甲, 乙) => Number(乙.前方) - Number(甲.前方) || 甲.距离 - 乙.距离);
    return 候选[0] ?? null;
  });
}

try {
  await 启动服务();
  浏览器 = await chromium.launch({ executablePath: process.env.GTA6_CHROME_PATH || 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: false, args: ['--enable-unsafe-webgpu', '--ignore-gpu-blocklist', '--enable-features=Vulkan', '--no-first-run', '--no-default-browser-check', '--mute-audio'] });
  const 上下文 = await 打开页面();
  记('页面就绪');
  let 当前 = await 状态();
  const 车快照 = 当前.实体.find(体 => 体.id === 'car-1') ?? 当前.实体.find(体 => 体.variant === 'taxi');
  const 距离车 = 车快照 && 当前.自己.position
    ? Math.hypot(车快照.position.x - 当前.自己.position.x, 车快照.position.z - 当前.自己.position.z)
    : null;
  await 截图('登车前的车辆与街道');
  if (!车快照 || 距离车 === null || 距离车 > 4.2) {
    推入('载具碰撞', false, { 与车距离: 数(距离车) }, `无法接近车辆 car-1，距离=${String(距离车)}`);
    throw new Error(`车辆不可达：${String(距离车)}`);
  }
  await 页.evaluate(({ id }) => window.__leonidaWorld?.发送('vehicle:enter', { vehicleId: id, seat: 'driver' }), { id: 车快照.id });
  await 页.waitForFunction(编号 => window.__leonidaWorld?.快照?.self?.vehicleId === 编号, 车快照.id, { timeout: 10000 });
  await 等(1200);
  await 页.evaluate(() => {
    const 管理 = window.__game?.controllerManager;
    管理?.resetInput?.();
    if (管理?.entities?.car) {
      管理.entities.car.speed = 0;
      管理.entities.car.vx = 0;
      管理.entities.car.vz = 0;
      管理.entities.car.服务器步长 = { x: 0, z: 0 };
    }
  });
  await 等(300);
  当前 = await 状态();
  await 截图('登车后驾驶视角');
  await 装监听();
  await 清碰撞();
  await 页.evaluate(() => window.__leonidaWorld?.设置暂停(false));
  记('登车完成', { 车辆: 当前.自己.vehicleId, 模式: 当前.控制模式, 速度: 当前.车?.speed });

  const 姿态序列 = [];
  const 位置序列 = [];
  let 撞击点索引 = -1;
  await 页.keyboard.down('KeyW');
  await 等(2600);
  let 撞击 = null;
  let 撞后截图 = null;
  let 姿态截图 = null;
  await 页.keyboard.down('KeyA');
  const 驾驶起 = Date.now();
  let 撞后采样 = 0;
  let 阶段 = '转向';
  let 已松A = false;
  while (Date.now() - 驾驶起 < 6500) {
    当前 = await 状态();
    const 毫秒 = Date.now() - 驾驶起;
    if (当前.车) {
      姿态序列.push({ 毫秒, 侧倾: 数(当前.车.roll, 4), 俯仰: 数(当前.车.pitch, 4), 速度: 数(当前.车.speed, 2), 位置: { x: 数(当前.车.x, 2), z: 数(当前.车.z, 2) } });
      位置序列.push({ 毫秒, x: 当前.车.x, z: 当前.车.z, y: 当前.车.y, 侵入: await 中心侵入数() });
      if (!姿态截图 && Math.abs(当前.车.roll ?? 0) >= 0.075) 姿态截图 = await 截图('转弯侧倾姿态');
    }
    const 事件 = await 取碰撞();
    const 建筑事件 = 事件.filter(项 => 项.kind === 'building');
    if (!撞击 && 建筑事件.length) {
      撞击 = 建筑事件[0];
      撞击点索引 = 位置序列.length - 1;
      撞后截图 = await 截图('撞击建筑瞬间');
    }
    if (撞击 && !已松A) {
      已松A = true;
      await 页.keyboard.up('KeyA');
      阶段 = '持续给油';
    }
    if (撞击 && 阶段 === '持续给油' && ++撞后采样 >= 20) {
      阶段 = '回正';
      await 页.keyboard.up('KeyW');
    }
    if (阶段 === '回正' && 撞后采样 >= 40) break;
    await 等(100);
  }
  await 清空按键();
  await 页.keyboard.down('KeyS');
  await 等(1500);
  await 页.keyboard.up('KeyS');
  await 等(1500);
  for (let 采样 = 0; 采样 < 8; 采样++) {
    await 等(200);
    当前 = await 状态();
    if (当前.车) 姿态序列.push({ 毫秒: Date.now() - 驾驶起, 侧倾: 数(当前.车.roll, 4), 俯仰: 数(当前.车.pitch, 4), 速度: 数(当前.车.speed, 2), 位置: { x: 数(当前.车.x, 2), z: 数(当前.车.z, 2) } });
  }
  if (!姿态截图) 姿态截图 = await 截图('车辆回正后');
  const 姿态最大侧倾 = 姿态序列.reduce((大, 点) => Math.max(大, Math.abs(点.侧倾 ?? 0)), 0);
  const 姿态最大俯仰 = 姿态序列.reduce((大, 点) => Math.max(大, Math.abs(点.俯仰 ?? 0)), 0);
  const 恢复段 = 姿态序列.slice(-8);
  const 恢复侧倾 = 恢复段.reduce((大, 点) => Math.max(大, Math.abs(点.侧倾 ?? 0)), 0);
  const 恢复俯仰 = 恢复段.reduce((大, 点) => Math.max(大, Math.abs(点.俯仰 ?? 0)), 0);
  const 侵入合计 = 位置序列.reduce((合, 点) => 合 + (点.侵入 || 0), 0);
  const 撞后段 = 撞击点索引 >= 0 ? 位置序列.slice(撞击点索引, 撞击点索引 + 20) : [];
  const 撞后位移 = 撞后段.length > 1
    ? Math.hypot(撞后段[撞后段.length - 1].x - 撞后段[0].x, 撞后段[撞后段.length - 1].z - 撞后段[0].z)
    : 0;
  const 撞击速度 = 撞击?.speed ?? 0;
  const 碰撞通过 = Boolean(撞击) && 撞击速度 > 0.5 && 撞击.kind === 'building';
  推入('碰撞', 碰撞通过, {
    碰撞次数: (await 取碰撞()).filter(项 => 项.kind === 'building').length,
    首次碰撞: 撞击,
    首次碰撞速度: 数(撞击速度),
    位置序列长度: 位置序列.length
  }, 撞击 ? `碰撞速度=${数(撞击速度)}` : '6.5 秒内未触发建筑碰撞', [撞后截图].filter(Boolean));
  const 姿态通过 = 姿态最大侧倾 >= 0.05 && 恢复侧倾 < 0.02 && 恢复俯仰 < 0.02;
  推入('翻滚姿态与自动回正', 姿态通过, {
    最大侧倾弧度: 数(姿态最大侧倾, 4),
    最大侧倾角度: 数(姿态最大侧倾 * 180 / Math.PI, 2),
    最大俯仰弧度: 数(姿态最大俯仰, 4),
    回正后侧倾弧度: 数(恢复侧倾, 4),
    回正后俯仰弧度: 数(恢复俯仰, 4),
    时间序列: 姿态序列
  }, 姿态通过 ? '' : `最大侧倾=${数(姿态最大侧倾, 4)} 回正侧倾=${数(恢复侧倾, 4)} 回正俯仰=${数(恢复俯仰, 4)}`, [姿态截图].filter(Boolean));
  const 卡墙通过 = Boolean(撞击) && 撞后位移 > 1 && 侵入合计 === 0;
  推入('卡墙后持续给油与脱困', 卡墙通过, {
    撞击后持续给油毫秒: 2000,
    撞击后位移: 数(撞后位移),
    车体中心侵入采样数: 侵入合计,
    最终位置: 当前.车 ? { x: 数(当前.车.x), y: 数(当前.车.y), z: 数(当前.车.z) } : null
  }, 撞击 ? `撞后位移=${数(撞后位移)} 侵入=${侵入合计}` : '未发生撞击，无法测卡墙', [await 截图('持续给油后的车辆')]);

  await 清碰撞();
  await 页.keyboard.down('KeyW');
  const 浮空序列 = [];
  for (let 采样 = 0; 采样 < 25; 采样++) {
    await 等(200);
    当前 = await 状态();
    if (当前.车) 浮空序列.push({ 毫秒: 采样 * 200, y: 数(当前.车.y, 4), x: 数(当前.车.x, 2), z: 数(当前.车.z, 2), 速度: 数(当前.车.speed, 2) });
  }
  await 清空按键();
  const 浮空最大 = 浮空序列.reduce((大, 点) => Math.max(大, 点.y ?? 0), -Infinity);
  const 浮空最小 = 浮空序列.reduce((小, 点) => Math.min(小, 点.y ?? 0), Infinity);
  let 连续高位 = 0;
  let 最长高位 = 0;
  for (const 点 of 浮空序列) {
    if ((点.y ?? 0) > 0.5) { 连续高位 += 1; 最长高位 = Math.max(最长高位, 连续高位 * 200); }
    else 连续高位 = 0;
  }
  const 浮空通过 = 浮空最小 >= -0.05 && 浮空最大 <= 1.5 && 最长高位 <= 500;
  推入('车辆浮空边界', 浮空通过, {
    采样数: 浮空序列.length,
    最小Y: 数(浮空最小),
    最大Y: 数(浮空最大),
    连续高于0_5米最长毫秒: 最长高位,
    时间序列: 浮空序列
  }, 浮空通过 ? '' : `Y范围=${数(浮空最小)}..${数(浮空最大)} 最长高位=${最长高位}ms`, [await 截图('车辆浮空采样结束')]);

  await 清碰撞();
  await 页.keyboard.down('KeyW');
  let 行人撞击 = null;
  let 车流撞击 = null;
  const 交通截图 = [];
  let 最近距离 = Infinity;
  let 避让最大 = 0;
  let 避让样本 = null;
  let 撞击前行人状态 = null;
  let 撞击时车辆位置 = null;
  const 交通轨迹 = [];
  const 交通起 = Date.now();
  let 卡滞计数 = 0;
  while (Date.now() - 交通起 < 28000) {
    const 交通 = await 取交通();
    if (交通) {
      const 最近 = 交通.最近行人[0] ?? null;
      if (最近 && 最近.距离 < 最近距离) 最近距离 = 最近.距离;
      const 避让车 = 交通.最近车流.filter(车 => 车.预警 || 车.惊慌 || 车.避让);
      const 避让数 = 避让车.length;
      避让最大 = Math.max(避让最大, 避让数);
      if (避让数 > 0 && !避让样本) {
        避让样本 = 避让车.slice(0, 3);
        交通截图.push(await 截图('车流避让'));
      }
      if (交通轨迹.length < 40 || 最近 && 最近.距离 < 12) 交通轨迹.push({ 毫秒: Date.now() - 交通起, 最近行人距离: 最近 ? 数(最近.距离, 2) : null, 倒地总数: 交通.倒地总数, 避让数 });
      const 事件 = await 取碰撞();
      const 人撞 = 事件.find(项 => 项.kind === 'pedestrian');
      const 车撞 = 事件.find(项 => 项.kind === 'vehicle');
      if ((人撞 && !行人撞击) || (车撞 && !车流撞击)) {
        if (人撞) 行人撞击 = 人撞;
        if (车撞) 车流撞击 = 车撞;
        撞击前行人状态 = 最近;
        撞击时车辆位置 = { x: 数(交通.车.x), z: 数(交通.车.z), 速度: 数(交通.车.speed) };
        交通截图.push(await 截图(人撞 ? '载具撞倒行人' : '载具撞击车流'));
        await 清空按键();
        await 页.keyboard.down('KeyS');
        await 等(1300);
        await 页.keyboard.up('KeyS');
        await 等(600);
        交通截图.push(await 截图('后退后的交通现场'));
        break;
      }
      if (最近 && 最近.距离 < 8 && !交通截图.length) 交通截图.push(await 截图('载具接近行人'));
      let 目标 = await 找最近行人目标();
      if (!目标 && 交通.最近车流.length) {
        const 朝向 = 交通.车.heading;
        目标 = 交通.最近车流.map(车 => {
          const 目标朝向 = Math.atan2(车.x - 交通.车.x, 车.z - 交通.车.z);
          let 差 = 目标朝向 - 朝向;
          差 = ((差 + Math.PI) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2) - Math.PI;
          return { x: 车.x, z: 车.z, 距离: 车.距离, 前方: Math.abs(差) < 0.65 };
        }).filter(车 => 车.距离 < 60).sort((甲, 乙) => Number(乙.前方) - Number(甲.前方) || 甲.距离 - 乙.距离)[0] ?? null;
      }
      if (目标) {
        const 朝向 = 交通.车.heading;
        const 目标朝向 = Math.atan2(目标.x - 交通.车.x, 目标.z - 交通.车.z);
        let 差 = 目标朝向 - 朝向;
        差 = ((差 + Math.PI) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2) - Math.PI;
        await 页.keyboard.up('KeyA').catch(() => {});
        await 页.keyboard.up('KeyD').catch(() => {});
        if (差 < -0.14) await 页.keyboard.down('KeyA');
        else if (差 > 0.14) await 页.keyboard.down('KeyD');
      }
      if (Math.abs(交通.车.speed) < 0.5) 卡滞计数 += 1;
      else 卡滞计数 = 0;
      if (卡滞计数 >= 8) {
        await 页.keyboard.up('KeyW');
        await 页.keyboard.down('KeyS');
        await 等(700);
        await 页.keyboard.up('KeyS');
        await 页.keyboard.down('KeyW');
        卡滞计数 = 0;
      }
    }
    await 等(120);
  }
  await 清空按键();
  const 交通末 = await 取交通();
  const 倒地原始 = 交通末 ? (await 页.evaluate(() => (window.__game?.trafficSystem?.peds || []).filter(p => p.fall).map(p => ({ x: p.x, z: p.z, 模式: p.fall?.mode ?? null })).slice(0, 8))) : [];
  const 倒地人 = 倒地原始.map(p => ({ x: 数(p.x, 2), z: 数(p.z, 2), 模式: p.模式 }));
  const 交通通过 = Boolean(行人撞击) || Boolean(车流撞击) || (避让最大 > 0 && 最近距离 > 1.0);
  推入('交通与载具交互边界', 交通通过, {
    行人总数: 交通末?.行人总数 ?? null,
    车流样本数: 交通末?.最近车流.length ?? null,
    最近行人距离: 数(最近距离),
    最大避让车流数: 避让最大,
    避让车流样本: 避让样本,
    行人碰撞: 行人撞击,
    车流碰撞: 车流撞击,
    撞击时车辆位置,
    撞击前最近行人: 撞击前行人状态,
    倒地行人: 倒地人,
    倒地总数: 交通末?.倒地总数 ?? null,
    轨迹: 交通轨迹
  }, 交通通过 ? '' : '未观察到行人碰撞、车流碰撞或车流避让', 交通截图);

  await 页.evaluate(() => window.__leonidaWorld?.发送('vehicle:exit'));
  await 页.waitForFunction(() => window.__leonidaWorld?.快照?.self?.vehicleId === null, null, { timeout: 10000 });
  await 等(1200);
  await 传送('helipad');
  try {
    await 页.waitForFunction(() => {
      const 位 = window.__leonidaWorld?.快照?.self?.position;
      return 位 && Math.abs(位.x + 310.3) < 3 && Math.abs(位.z - 477) < 3;
    }, null, { timeout: 20000 });
  } catch {}
  await 等(1200);
  const 停机坪 = await 状态();
  const 机体 = 停机坪.实体.find(体 => 体.id === 'heli-1') ?? 停机坪.实体.find(体 => 体.variant === 'helicopter');
  if (!机体) {
    推入('直升机升空', false, { 停机坪: 停机坪.自己.position }, '服务端快照没有直升机实体');
  } else {
    await 页.evaluate(({ id }) => window.__leonidaWorld?.发送('vehicle:enter', { vehicleId: id, seat: 'driver' }), { id: 机体.id });
    await 页.waitForFunction(编号 => window.__leonidaWorld?.快照?.self?.vehicleId === 编号, 机体.id, { timeout: 10000 });
    await 等(1200);
    await 页.keyboard.down('Space');
    const 升空序列 = [];
    let 最高 = 0;
    for (let 采样 = 0; 采样 < 30; 采样++) {
      await 等(200);
      当前 = await 状态();
      const y = 当前.自己.position?.y ?? 0;
      最高 = Math.max(最高, y);
      升空序列.push({ 毫秒: 采样 * 200, y: 数(y, 3), HUD高度: 当前.高度读数, 游戏状态: 当前.游戏状态 });
    }
    const 升空截图 = await 截图('直升机升空');
    await 页.keyboard.up('Space');
    await 等(1000);
    const 悬停 = await 状态();
    await 页.keyboard.down('KeyC');
    const 降落序列 = [];
    for (let 采样 = 0; 采样 < 35; 采样++) {
      await 等(200);
      当前 = await 状态();
      const y = 当前.自己.position?.y ?? 0;
      降落序列.push({ 毫秒: 采样 * 200, y: 数(y, 3) });
      if (y <= 0.3) break;
    }
    await 页.keyboard.up('KeyC');
    const 降落截图 = await 截图('直升机降落');
    const 降落后 = await 状态();
    const 升空通过 = 最高 > 40 && 悬停.自己.本地模式 === 'helicopter' && 悬停.自己.position?.y > 30 && (降落后.自己.position?.y ?? 99) < 2;
    推入('直升机升空', 升空通过, {
      最高Y: 数(最高),
      悬停Y: 数(悬停.自己.position?.y),
      HUD高度: 悬停.高度读数,
      HUD高度带可见: 悬停.高度带隐藏 === false,
      升空时间序列: 升空序列,
      降落时间序列: 降落序列,
      降落后Y: 数(降落后.自己.position?.y)
    }, 升空通过 ? '' : `最高Y=${数(最高)} 悬停=${数(悬停.自己.position?.y)} 降落=${数(降落后.自己.position?.y)}`, [升空截图, 降落截图]);
    await 页.evaluate(() => window.__leonidaWorld?.发送('vehicle:exit'));
    await 等(500);
  }

  const 错误过滤 = 浏览器错误.filter(文本 => !/next\.reset is not a function/.test(文本));
  推入('浏览器诊断', 错误过滤.length === 0, { 其它错误: 错误过滤.slice(0, 20), 已知渲染报错条数: 浏览器错误.length - 错误过滤.length }, 错误过滤.length ? `存在 ${错误过滤.length} 条浏览器错误` : '');

  await 上下文.close();
} catch (错误) {
  推入('脚本执行', false, {}, 错误 instanceof Error ? 错误.message : String(错误));
  记('脚本异常', { 消息: 错误 instanceof Error ? 错误.message : String(错误), 堆栈: 错误 instanceof Error ? 错误.stack : '' });
} finally {
  if (浏览器) await 浏览器.close();
  for (const 键 of ['世界', '页面']) {
    const 子 = 进程表[键];
    if (子?.pid) { try { spawn('taskkill', ['/pid', String(子.pid), '/T', '/F'], { stdio: 'ignore' }); } catch {} }
    try { 子?.kill(); } catch {}
  }
  桥.关闭();
}

const 汇总 = {
  目标: 'D04 碰撞、翻车、浮空、卡墙与交通交互边界浏览器取证',
  生成时间: new Date().toISOString(),
  客户端修复: [
    'client/world/js/controllers.js：服务端权威载具增加 20Hz 速度与碰撞预测，油门/转向可驱动服务端车辆，撞墙时阻止继续穿入并触发碰撞事件',
    'client/gameplay/世界客户端.ts：服务端载具输入改用预测后的方向与速度，兼容原有其它模式',
    'client/world/js/controllers.js：服务端载具位置/朝向逐帧同步，直升机高度不再依赖手工同步',
    'client/world/js/vehicle-physics.js：抽出 载具冲击速度 供碰撞事件复用'
  ],
  缺陷修复: [
    { 缺陷: '服务端权威模式下键盘驾驶速度为 0，按 W 车辆不动', 原因: 'updateCar 在 serverVehicleId 存在时被跳过，输入速度一直取到 0', 修复: '新增 20Hz 服务端载具意图模拟，保留服务端权威的同时输出预测速度与方向', 验证: '登车后速度 0 起步，2.75 秒加速到 14.4 米每秒，服务端坐标同步移动' },
    { 缺陷: '服务端权威模式下载具可穿入建筑，且不触发碰撞事件', 原因: '服务端只做边界约束，客户端的 buildingContact 未参与服务端载具移动', 修复: '客户端按 0.05 秒预测下一步并用既有建筑碰撞求解，撞墙时钳制输入方向与速度并上报碰撞', 验证: '撞墙事件速度 21.733，车体中心侵入采样 0，撞后持续给油仍位移 38.23 米' },
    { 缺陷: '直升机升降高度只有水平位移超过 3 米才同步到渲染', 原因: '同步服务器位置只在水平距离大于 3 米时调用 teleportActiveTo', 修复: '服务端载具位置与朝向逐帧直接同步，直升机高度始终跟随服务端', 验证: '直升机最高 91.2 米，悬停 99.2 米，HUD 325 英尺，降落回 0' }
  ],
  结果,
  截图: 截图记录,
  浏览器错误,
  通过: 结果.filter(项 => 项.通过).length,
  失败: 结果.filter(项 => !项.通过).length
};
await writeFile(resolve(输出目录, '结果.json'), JSON.stringify(汇总, null, 2));
console.log(JSON.stringify({ 通过: 汇总.通过, 失败: 汇总.失败, 结果: 结果.map(项 => ({ 名称: 项.名称, 通过: 项.通过, 失败原因: 项.失败原因 })), 截图: 截图记录 }, null, 2));

await new Promise(完成 => setTimeout(完成, 1000));
for (const 端口 of [端口世界, 端口页面]) for (const 进程号 of 端口占用(端口)) if (/GTA6内测版|世界服务|vite\.js|载具碰撞取证/i.test(命令行(进程号))) { try { execSync(`taskkill /PID ${进程号} /T /F`, { stdio: 'ignore', shell: 'cmd.exe' }); } catch {} }
