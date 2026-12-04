import { chromium } from 'playwright';
import { mkdir, writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';
import { spawn, execSync } from 'node:child_process';
import { resolve } from 'node:path';
import { 清理旧临时配置目录 } from './浏览器收尸.mjs';
import { 失败留帧, 收尾清理, 检查验收前提 } from './浏览器守则.mjs';

清理旧临时配置目录();
process.env.GTA6_JWT_SECRET ||= 'local-development-secret-change-me-32-bytes-minimum';
process.env.GTA6_ACCOUNT_MODE = 'local';
process.env.GTA6_SQLITE_PATH = resolve('临时文件/载具撞人取证/取证.sqlite');

const 引入 = createRequire(import.meta.url);
const 转码入口 = 引入.resolve('tsx/esm/api');
const { tsImport } = await import(pathToFileURL(转码入口).href);
const { 本地账号桥 } = await tsImport(pathToFileURL(resolve('server/persistence/账号桥接.ts')).href, import.meta.url);

const 端口世界 = Number(process.env.GTA6_WORLD_PORT || 8794);
const 端口页面 = Number(process.env.GTA6_DEV_PORT || 5183);
const 地址 = process.env.GTA6_QA_URL || `http://127.0.0.1:${端口页面}/GTA6/`;
const 输出目录 = resolve('临时文件/载具撞人取证');
const 进程表 = {};
const 结果 = [];
const 截图记录 = [];
const 浏览器错误 = [];
const 甲票源 = '33333333-3333-4333-8333-333333333333';
const 乙票源 = '44444444-4444-4444-8444-444444444444';
let 浏览器 = null;
let 图序 = 0;

await mkdir(输出目录, { recursive: true });
await mkdir(resolve(输出目录, '..'), { recursive: true });
for (const 后缀 of ['', '-wal', '-shm']) { try { await writeFile(`${process.env.GTA6_SQLITE_PATH}${后缀}`, ''); } catch {} }
const 桥 = 本地账号桥();
await 桥.保存存档(甲票源, { version: 1, 位置: { x: -3, y: 0, z: 3 } });
await 桥.保存存档(乙票源, { version: 1, 位置: { x: -3, y: 0, z: 15 } });
const 甲票 = 桥.sign(甲票源, 'LUCIA_D06');
const 乙票 = 桥.sign(乙票源, 'JASON_D06');

function 记(内容, 细节 = {}) { console.log(`[载具撞人取证] ${内容} ${JSON.stringify(细节)}`); }
function 数(值, 位 = 3) { return Number.isFinite(Number(值)) ? Number(Number(值).toFixed(位)) : null; }
function 端口占用(端口) {
  try { const 输出 = execSync(`netstat -ano | findstr ":${端口} .*LISTENING"`, { encoding: 'utf8', shell: 'cmd.exe' }); return [...new Set(输出.split('\n').map(行 => 行.trim().split(/\s+/).pop()).filter(值 => /^\d+$/.test(值)))]; } catch { return []; }
}
function 命令行(进程号) { try { return execSync(`powershell -NoProfile -Command "(Get-CimInstance Win32_Process -Filter 'ProcessId=${进程号}').CommandLine"`, { encoding: 'utf8' }); } catch { return ''; } }
function 清理端口(端口) {
  for (const 进程号 of 端口占用(端口)) {
    if (String(进程号) === String(process.pid)) continue;
    if (/GTA6%E5%86%85%E6%B5%8B%E7%89%88|GTA6内测版|世界服务|vite\.js|载具撞人取证/i.test(命令行(进程号)) && !/和我恋爱吧|lianaiba/i.test(命令行(进程号))) {
      try { execSync(`taskkill /PID ${进程号} /T /F`, { stdio: 'ignore', shell: 'cmd.exe' }); } catch {}
    }
  }
}
async function 启动服务() {
  清理端口(端口世界); 清理端口(端口页面);
  await new Promise(完成 => setTimeout(完成, 800));
  const 环境 = { ...process.env, GTA6_ACCOUNT_MODE: 'local', GTA6_SQLITE_PATH: process.env.GTA6_SQLITE_PATH, GTA6_JWT_SECRET: process.env.GTA6_JWT_SECRET, PORT: String(端口世界) };
  进程表.世界 = spawn(process.execPath, ['--import', 'tsx', 'server/网络/世界服务.ts'], { stdio: 'ignore', env: 环境 });
  进程表.页面 = spawn(process.execPath, ['node_modules/vite/bin/vite.js', '--port', String(端口页面), '--host', '127.0.0.1', '--strictPort'], { stdio: 'ignore', env: 环境 });
  for (let 次数 = 0; 次数 < 150; 次数++) {
    await new Promise(完成 => setTimeout(完成, 500));
    try { const 响应 = await fetch(地址, { signal: AbortSignal.timeout(1200) }); if (响应.ok) { 记('服务就绪', { 地址, 世界端口, 页面端口: 端口页面 }); return; } } catch {}
  }
  throw new Error('取证服务启动失败');
}
async function 打开页面(票值, 角色) {
  const 上下文 = await 浏览器.newContext({ viewport: { width: 1280, height: 720 } });
  await 上下文.addInitScript(({ 票值, 角色 }) => {
    localStorage.setItem('leonida.token', 票值);
    localStorage.setItem('leonida.character', 角色);
    localStorage.setItem('leonida.tutorial.enabled', '0');
    localStorage.setItem('leonida.autoLogin', '1');
    localStorage.setItem('leonida.language', 'en-US');
    localStorage.setItem('leonida.profile', JSON.stringify({ character: 角色 }));
  }, { 票值, 角色 });
  const 页 = await 上下文.newPage();
  页.on('pageerror', 错 => 浏览器错误.push(`pageerror:${错.message}`));
  页.on('console', 消息 => { if (消息.type() === 'error') 浏览器错误.push(`console:${消息.text().slice(0, 500)}`); });
  页.on('crash', () => 浏览器错误.push('pagecrash'));
  await 页.goto(地址, { waitUntil: 'domcontentloaded' });
  await 页.waitForFunction(() => document.getElementById('entry-screen')?.classList.contains('hidden') === true, null, { timeout: 180000 });
  if (!(await 页.evaluate(() => document.getElementById('loading-overlay')?.classList.contains('hidden')))) {
    await 页.waitForFunction(() => document.getElementById('loading-overlay')?.classList.contains('hidden') === true, null, { timeout: 180000 });
  }
  await 页.evaluate(() => {
    window.__撞人事件 = [];
    window.addEventListener('leonida:world-event', 事件 => {
      const 项 = 事件?.detail;
      if (项 && ['vehicle:hit', 'vehicle:impact', 'player:damaged', 'player:died', 'police:damaged'].includes(项.type)) window.__撞人事件.push({ type: 项.type, actorId: 项.actorId, payload: 项.payload, 时刻: performance.now() });
    });
  });
  return { 上下文, 页 };
}
async function 状态(页) {
  return 页.evaluate(() => {
    const 世界 = window.__leonidaWorld;
    const 自己 = 世界?.快照?.self || {};
    const 管理 = window.__game?.controllerManager;
    const 车 = 管理?.entities?.car;
    const 相机 = window.__game?.cameraSystem;
    const 行人 = window.__game?.trafficSystem?.peds || [];
    const 最近 = 行人.filter(p => p.placed).map(p => ({ x: p.x, z: p.z, 倒地: Boolean(p.fall), 倒地模式: p.fall?.mode ?? null, 距离: 车 ? Math.hypot(p.x - 车.position.x, p.z - 车.position.z) : null })).sort((甲, 乙) => (甲.距离 ?? 1e9) - (乙.距离 ?? 1e9)).slice(0, 6);
    const 玩家 = (世界?.快照?.players || []).map(p => ({ id: p.id, x: p.position?.x, y: p.position?.y, z: p.position?.z, health: p.health, alive: p.alive, vehicleId: p.vehicleId, 本地模式: p.本地模式 }));
    return {
      自己: { id: 自己.id, x: 自己.position?.x, y: 自己.position?.y, z: 自己.position?.z, health: 自己.health, alive: 自己.alive, vehicleId: 自己.vehicleId, 本地模式: 自己.本地模式, 撞击: 自己.撞击 ? { 状态: 自己.撞击.状态, 次数: 自己.撞击.次数, 硬直到: 自己.撞击.硬直到, 倒地直到: 自己.撞击.倒地直到 } : null },
      车: 车 ? { x: 车.position.x, y: 车.position.y, z: 车.position.z, speed: 车.speed, heading: 车.heading } : null,
      震动峰值: 相机?.震动参数 ? Number(相机.震动参数.峰值) : 0,
      最近行人: 最近,
      倒地总数: 行人.filter(p => p.fall).length,
      玩家,
      事件: (window.__撞人事件 || []).slice(-40),
      提示: document.getElementById('game-toast')?.textContent ?? ''
    };
  });
}
async function 等(毫秒) { await new Promise(完成 => setTimeout(完成, 毫秒)); }
async function 截图(页, 名称) {
  const 文件 = `${String(++图序).padStart(2, '0')}-${名称}.png`;
  await 等(60);
  await 页.screenshot({ path: resolve(输出目录, 文件) });
  const 相对 = `临时文件/载具撞人取证/${文件}`;
  截图记录.push(相对);
  return 相对;
}
async function 清空按键(页) { for (const 键 of ['KeyW', 'KeyA', 'KeyD', 'KeyS', 'Space']) await 页.keyboard.up(键).catch(() => {}); }
function 推入(名称, 通过, 数值, 失败原因, 截图 = []) {
  const 项 = { 名称, 通过: Boolean(通过), 失败原因: 通过 ? '' : 失败原因, 数值, 截图 };
  结果.push(项);
  记(名称, { 通过: 项.通过, 失败原因: 项.失败原因, 数值: 项.数值 });
  return 项;
}
function 写CSV(名, 行们) {
  if (!行们.length) return;
  const 列 = Object.keys(行们[0]);
  const 文 = [列.join(','), ...行们.map(行 => 列.map(键 => String(行[键] ?? '')).join(','))].join('\n');
  return writeFile(resolve(输出目录, 名), 文).then(() => 名);
}

const 页们 = [];
try {
  检查验收前提();
  await 启动服务();
  浏览器 = await chromium.launch({ executablePath: process.env.GTA6_CHROME_PATH || 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: false, args: ['--enable-unsafe-webgpu', '--ignore-gpu-blocklist', '--enable-features=Vulkan', '--no-first-run', '--no-default-browser-check', '--mute-audio'] });
  const 甲 = await 打开页面(甲票, 'lucia');
  页们.push(甲);
  const 乙 = await 打开页面(乙票, 'jason');
  页们.push(乙);
  await 乙.页.waitForFunction(() => document.getElementById('hud-players')?.textContent?.includes('2'), null, { timeout: 20000 });
  let 甲态 = await 状态(甲.页);
  const 车快照 = await 甲.页.evaluate(() => (window.__leonidaWorld?.快照?.entities || []).find(体 => 体.id === 'car-1'));
  const 距离车 = 车快照 ? Math.hypot(车快照.position.x - 甲态.自己.x, 车快照.position.z - 甲态.自己.z) : null;
  if (!车快照 || 距离车 === null || 距离车 > 4.2) { await 失败留帧(甲.页, 'PERSON_CAR_UNREACHABLE', `距离=${String(距离车)}`); throw new Error(`车辆 car-1 不可达：${String(距离车)}`); }
  await 甲.页.evaluate(({ id }) => window.__leonidaWorld?.发送('vehicle:enter', { vehicleId: id, seat: 'driver' }), { id: 车快照.id });
  await 甲.页.waitForFunction(() => window.__leonidaWorld?.快照?.self?.vehicleId === 'car-1', null, { timeout: 10000 });
  await 等(1200);
  await 甲.页.evaluate(() => { const 管理 = window.__game?.controllerManager; 管理?.resetInput?.(); if (管理?.entities?.car) { 管理.entities.car.speed = 0; 管理.entities.car.vx = 0; 管理.entities.car.vz = 0; } });
  await 等(300);
  甲态 = await 状态(甲.页);
  let 乙态 = await 状态(乙.页);
  const 乙位 = 乙态.自己;
  const 撞前车距 = 甲态.车 && 乙位.x !== undefined ? Math.hypot(甲态.车.x - 乙位.x, 甲态.车.z - 乙位.z) : null;
  await 截图(甲.页, '玩家撞击前车辆与行人');
  await 甲.页.keyboard.down('KeyW');
  const 玩家帧 = [];
  let 玩家撞到 = false, 玩家撞后截图 = null, 撞前速度 = 甲态.车?.speed ?? 0;
  const 玩家起 = Date.now();
  while (Date.now() - 玩家起 < 12000) {
    await 等(100);
    甲态 = await 状态(甲.页);
    乙态 = await 状态(乙.页);
    const 乙己 = 乙态.自己;
    玩家帧.push({ 毫秒: Date.now() - 玩家起, 车x: 数(甲态.车?.x, 2), 车z: 数(甲态.车?.z, 2), 车速: 数(甲态.车?.speed, 2), 人x: 数(乙己.x, 2), 人y: 数(乙己.y, 2), 人z: 数(乙己.z, 2), 人血: 乙己.health, 人存活: 乙己.alive, 人状态: 乙己.撞击?.状态 ?? null, 人撞击次数: 乙己.撞击?.次数 ?? 0, 甲方震动: 数(甲态.震动峰值, 4), 乙方震动: 数(乙态.震动峰值, 4) });
    if (!玩家撞到 && (Number(乙己.health) < 100 || 乙己.撞击?.状态 === '硬直' || 乙己.撞击?.状态 === '倒地' || 乙己.撞击?.状态 === '死亡')) {
      玩家撞到 = true;
      玩家撞后截图 = await 截图(甲.页, '载具撞玩家瞬间');
      await 等(700);
      break;
    }
    const 目标 = 乙位;
    if (目标 && 甲态.车 && 目标.x !== undefined) {
      const 朝向 = 甲态.车.heading || 0;
      const 目标朝向 = Math.atan2(目标.x - 甲态.车.x, 目标.z - 甲态.车.z);
      let 差 = 目标朝向 - 朝向;
      差 = ((差 + Math.PI) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2) - Math.PI;
      await 甲.页.keyboard.up('KeyA').catch(() => {});
      await 甲.页.keyboard.up('KeyD').catch(() => {});
      if (差 < -0.1) await 甲.页.keyboard.down('KeyA');
      else if (差 > 0.1) await 甲.页.keyboard.down('KeyD');
    }
  }
  await 清空按键(甲.页);
  await 等(900);
  甲态 = await 状态(甲.页); 乙态 = await 状态(乙.页);
  const 撞后车距 = 乙位.x !== undefined && 甲态.车 ? Math.hypot(甲态.车.x - 乙位.x, 甲态.车.z - 乙位.z) : null;
  const 乙事件 = 乙态.事件.filter(项 => 项.type === 'vehicle:hit');
  const 甲事件 = 甲态.事件.filter(项 => 项.type === 'vehicle:impact');
  const 乙位移 = 乙位.x !== undefined && 乙态.自己.x !== undefined ? Math.hypot((乙态.自己.x ?? 0) - (乙位.x ?? 0), (乙态.自己.z ?? 0) - (乙位.z ?? 0)) : 0;
  const 玩家状态通过 = 乙态.自己.health < 100 || 乙态.自己.alive === false;
  const 击退通过 = 乙位移 > 0.2;
  const 状态机通过 = ['硬直', '倒地', '死亡'].includes(乙态.自己.撞击?.状态 ?? '');
  const 广播通过 = 乙事件.length >= 1 && 甲事件.length >= 1;
  const 震动通过 = 玩家帧.some(帧 => Number(帧.乙方震动) > 0);
  const 减速通过 = 玩家帧.some(帧 => Number(帧.车速) < 撞前速度 - 0.5);
  const 玩家通过 = 玩家撞到 && 玩家状态通过 && 击退通过 && 状态机通过 && 广播通过;
  await 写CSV('玩家撞击.csv', 玩家帧);
  推入('载具撞玩家_扣血与状态', 玩家通过, { 撞前距离: 数(撞前车距, 2), 撞后距离: 数(撞后车距, 2), 撞前车速: 数(撞前速度, 2), 撞后车速: 数(甲态.车?.speed, 2), 乙血量: 乙态.自己.health, 乙存活: 乙态.自己.alive, 乙状态: 乙态.自己.撞击?.状态 ?? null, 乙位移: 数(乙位移, 3), 乙撞击次数: 乙态.自己.撞击?.次数 ?? 0 }, 玩家撞到 ? `扣血=${玩家状态通过} 击退=${击退通过} 状态=${状态机通过} 广播=${广播通过}` : '12 秒内没有撞到玩家', [玩家撞后截图].filter(Boolean));
  推入('载具撞玩家_击退方向与减速', 击退通过 && 减速通过, { 乙位移: 数(乙位移, 3), 撞前车速: 数(撞前速度, 2), 撞后车速: 数(甲态.车?.speed, 2) }, 击退通过 ? `减速=${减速通过}` : `乙没有被撞离原位，位移=${数(乙位移, 3)}`);
  推入('载具撞玩家_音效与镜头抖动广播', 广播通过 && 震动通过, { 乙方vehicle_hit: 乙事件.length, 甲方vehicle_impact: 甲事件.length, 乙方最大震动: 数(Math.max(0, ...玩家帧.map(帧 => Number(帧.乙方震动) || 0)), 4) }, 广播通过 ? `震动=${震动通过}` : '双方没有收到撞击广播', [await 截图(乙.页, '玩家被撞后的画面')]);

  await 甲.页.keyboard.down('KeyW');
  const 行人帧 = [];
  let 行人撞到 = false, 行人撞后截图 = null;
  const 行人起 = Date.now();
  while (Date.now() - 行人起 < 28000) {
    await 等(100);
    甲态 = await 状态(甲.页);
    const 最近 = 甲态.最近行人[0];
    行人帧.push({ 毫秒: Date.now() - 行人起, 车x: 数(甲态.车?.x, 2), 车z: 数(甲态.车?.z, 2), 车速: 数(甲态.车?.speed, 2), 最近行人距离: 数(最近?.距离, 2), 最近行人倒地: 最近?.倒地 ?? null, 最近行人模式: 最近?.倒地模式 ?? null, 倒地总数: 甲态.倒地总数, 震动: 数(甲态.震动峰值, 4) });
    if (!行人撞到 && (甲态.倒地总数 > 0 || 甲态.事件.some(项 => 项.type === 'vehicle:impact'))) {
      行人撞到 = true;
      行人撞后截图 = await 截图(甲.页, '载具撞倒行人瞬间');
      await 等(700);
      break;
    }
    if (最近) {
      const 朝向 = 甲态.车?.heading || 0;
      const 目标朝向 = Math.atan2(最近.x - (甲态.车?.x ?? 0), 最近.z - (甲态.车?.z ?? 0));
      let 差 = 目标朝向 - 朝向;
      差 = ((差 + Math.PI) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2) - Math.PI;
      await 甲.页.keyboard.up('KeyA').catch(() => {});
      await 甲.页.keyboard.up('KeyD').catch(() => {});
      if (差 < -0.14) await 甲.页.keyboard.down('KeyA');
      else if (差 > 0.14) await 甲.页.keyboard.down('KeyD');
    }
  }
  await 清空按键(甲.页);
  await 等(900);
  甲态 = await 状态(甲.页);
  const 倒地帧数 = 行人帧.filter(帧 => Number(帧.倒地总数) > 0).length;
  const 行人有位移 = 行人帧.some((帧, 序) => 序 > 0 && Math.abs(Number(帧.最近行人距离) - Number(行人帧[序 - 1].最近行人距离)) > 0.2);
  const 行人震动 = 行人帧.some(帧 => Number(帧.震动) > 0);
  const 行人通过 = 行人撞到 && 倒地帧数 >= 2 && 行人震动;
  await 写CSV('行人撞击.csv', 行人帧);
  推入('载具撞行人_倒地与镜头抖动', 行人通过, { 观察毫秒: 行人帧.length * 100, 倒地帧数, 最终倒地总数: 甲态.倒地总数, 最大震动: 数(Math.max(0, ...行人帧.map(帧 => Number(帧.震动) || 0)), 4), 最近行人轨迹变化: 行人有位移 }, 行人撞到 ? `倒地帧=${倒地帧数} 震动=${行人震动}` : '28 秒内没有撞倒行人', [行人撞后截图, await 截图(甲.页, '行人被撞后的画面')].filter(Boolean));

  const 错误过滤 = 浏览器错误.filter(文本 => !/next\.reset is not a function/.test(文本));
  推入('浏览器诊断', 错误过滤.length === 0, { 其它错误: 错误过滤.slice(0, 20), 已知渲染报错条数: 浏览器错误.length - 错误过滤.length }, 错误过滤.length ? `存在 ${错误过滤.length} 条浏览器错误` : '');
} catch (错误) {
  推入('脚本执行', false, {}, 错误 instanceof Error ? 错误.message : String(错误));
  记('脚本异常', { 消息: 错误 instanceof Error ? 错误.message : String(错误), 堆栈: 错误 instanceof Error ? 错误.stack : '' });
} finally {
  for (const 项 of 页们) { try { await 项.上下文.close(); } catch {} }
  const 清理记录 = await 收尾清理({ 浏览器, 服务们: [进程表.世界, 进程表.页面].filter(Boolean), 桥, 端口们: [端口世界, 端口页面] });
  console.log(`[载具撞人取证] 残留进程：${端口占用(端口世界).length + 端口占用(端口页面).length}`, 清理记录);
}

const 汇总 = {
  目标: '车撞人判定与反应：玩家与行人两类，服务端权威扣血/硬直/倒地，客户端音效与镜头抖动',
  生成时间: new Date().toISOString(),
  结果,
  截图: 截图记录,
  浏览器错误,
  通过: 结果.filter(项 => 项.通过).length,
  失败: 结果.filter(项 => !项.通过).length
};
await writeFile(resolve(输出目录, '结果.json'), JSON.stringify(汇总, null, 2));
console.log(JSON.stringify({ 通过: 汇总.通过, 失败: 汇总.失败, 结果: 结果.map(项 => ({ 名称: 项.名称, 通过: 项.通过, 失败原因: 项.失败原因 })), 截图: 截图记录 }, null, 2));
