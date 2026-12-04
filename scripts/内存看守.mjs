import { spawn, execSync } from 'node:child_process';
import { appendFileSync, existsSync, writeFileSync } from 'node:fs';
import { mkdirSync } from 'node:fs';
import { resolve } from 'node:path';
import os from 'node:os';

const 看守阈值MB = 2500;
const 窗口阈值MB = Number(process.env.GTA6_WINDOW_MB || 10000);
const 证据目录 = resolve(process.env.USERPROFILE || os.homedir(), '.capy/drive/captain-gta6/renders', process.env.GTA6_THREAD_CODE || 'CAPY-53');
const 曲线文件 = resolve(证据目录, '内存曲线.csv');
const 端口世界 = String(process.env.GTA6_WORLD_PORT || 8812);
const 端口页面 = String(process.env.GTA6_DEV_PORT || 5232);
const 基础环境 = { ...process.env, GTA6_WORLD_PORT: 端口世界, GTA6_DEV_PORT: 端口页面, FORCE_COLOR: '0' };

function 可用MB() {
  try {
    const 输出 = execSync('powershell -NoProfile -Command "[math]::Round((Get-CimInstance Win32_OperatingSystem).FreePhysicalMemory/1KB)"', { encoding: 'utf8', timeout: 5000 });
    const 值 = Number(String(输出).trim());
    return Number.isFinite(值) ? Math.round(值) : NaN;
  } catch { return NaN; }
}

function chrome进程数() {
  try {
    const 输出 = execSync('powershell -NoProfile -Command "@(Get-Process chrome -ErrorAction SilentlyContinue).Count"', { encoding: 'utf8', timeout: 5000 });
    const 值 = Number(String(输出).trim());
    return Number.isFinite(值) ? 值 : -1;
  } catch { return -1; }
}

mkdirSync(证据目录, { recursive: true });
if (!existsSync(曲线文件)) writeFileSync(曲线文件, '\ufeff时刻,可用内存MB,chrome进程数,当前在跑哪一条\r\n', 'utf8');

const 选中阶段 = String(process.env.GTA6_STAGES || '').split(',').map(值 => 值.trim()).filter(Boolean);

const 阶段表 = [
  { 键: '取证', 名: '载具取证含传送码与移动探针', 参数: ['scripts/载具取证.mjs'], 日志: '临时文件/载具取证-看守.log' },
  { 键: '四', 名: '门禁四-浏览器验收', 参数: ['scripts/浏览器验收.mjs'], 日志: '临时文件/门禁-浏览器.log' },
  { 键: '五', 名: '门禁五-浏览器联机验收', 参数: ['scripts/浏览器联机验收.mjs'], 日志: '临时文件/门禁-浏览器联机.log' }
].filter(阶段 => !选中阶段.length || 选中阶段.includes(阶段.键));

const 会话起时 = Date.now();
let 当前阶段 = '准备';
let 子 = null;
let 已中止 = false;

function 写曲线(备注) {
  const 时 = new Date().toISOString();
  appendFileSync(曲线文件, `${时},${可用MB()},${chrome进程数()},${当前阶段}${备注 ? '|' + 备注 : ''}\r\n`, 'utf8');
}

const 定时器 = setInterval(() => {
  const 内存 = 可用MB();
  if (Number.isFinite(内存) && 内存 < 看守阈值MB && !已中止) {
    已中止 = true;
    写曲线('ABORT_MEMORY_GUARD');
    console.error(`看守中止：可用内存 ${内存}MB < ${看守阈值MB}MB，当前阶段=${当前阶段}`);
    if (子?.pid) { try { spawn('taskkill', ['/PID', String(子.pid), '/T', '/F'], { shell: false, stdio: 'ignore' }); } catch {} }
    clearInterval(定时器);
    process.exitCode = 91;
  } else 写曲线('');
}, 1000);

function 跑(阶段) {
  return new Promise(完成 => {
    当前阶段 = `${阶段.名}@${Math.round((Date.now() - 会话起时) / 1000)}s`;
    const 壳 = process.platform === 'win32';
    子 = spawn(process.execPath, 阶段.参数, { env: 基础环境, stdio: ['ignore', 'pipe', 'pipe'], shell: false });
    let 输出 = '';
    子.stdout.on('data', 块 => { 输出 += 块.toString('utf8'); });
    子.stderr.on('data', 块 => { 输出 += 块.toString('utf8'); });
    子.on('exit', 码 => {
      try { writeFileSync(resolve(阶段.日志), 输出, 'utf8'); } catch {}
      console.log(`[看守] ${阶段.名} 退出码=${String(码)}${壳 ? '' : ''}`);
      子 = null;
      完成({ 阶段: 阶段.名, 码 });
    });
  });
}

function 端口占用者(端口) {
  try {
    const 出 = execSync(`powershell -NoProfile -Command "@(Get-NetTCPConnection -LocalPort ${端口} -State Listen -ErrorAction SilentlyContinue).OwningProcess"`, { encoding: 'utf8', timeout: 5000 });
    return [...new Set(String(出).split(/\s+/).map(Number).filter(值 => Number.isInteger(值) && 值 > 0))];
  } catch { return []; }
}

function 是本项目残留(进程号) {
  try {
    const 行 = String(execSync(`powershell -NoProfile -Command "(Get-CimInstance Win32_Process -Filter 'ProcessId=${进程号}').CommandLine"`, { encoding: 'utf8', timeout: 5000 })).toLowerCase();
    const 属本项目 = 行.includes('gta6内测版') || 行.includes('世界服务.ts') || 行.includes('vite.js');
    const 我的端口 = 行.includes(端口页面) || 行.includes(端口世界);
    return 属本项目 && 我的端口;
  } catch { return false; }
}

function 清端口(阶段名) {
  const 持有 = [...new Set([...端口占用者(端口世界), ...端口占用者(端口页面)])].filter(号 => 号 !== process.pid);
  if (!持有.length) return { 干净: true, 清掉: [], 阻止: [] };
  const 清掉 = [], 阻止 = [];
  for (const 号 of 持有) {
    if (是本项目残留(号)) { try { execSync(`taskkill /PID ${号} /T /F`, { stdio: 'ignore' }); 清掉.push(号); } catch { 阻止.push(号); } }
    else 阻止.push(号);
  }
  if (清掉.length) Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 1500);
  const 仍占 = [...new Set([...端口占用者(端口世界), ...端口占用者(端口页面)])].filter(号 => 号 !== process.pid);
  if (清掉.length) console.log(`[看守] ${阶段名} 起跑前收掉本项目残留：${JSON.stringify(清掉)}`);
  return { 干净: 仍占.length === 0, 清掉, 阻止, 仍占 };
}

function 检查窗口干净() {
  const 采样 = [];
  for (let 次 = 1; 次 <= 3; 次++) {
    const 内存 = 可用MB();
    const chrome = chrome进程数();
    采样.push({ 第几次: 次, 可用内存MB: 内存, chrome进程数: chrome });
    if (!(Number.isFinite(内存) && 内存 >= 窗口阈值MB && chrome === 0)) return { 干净: false, 采样, 原因: `第 ${次} 次采样未达标（可用 ${String(内存)}MB / chrome ${String(chrome)}）` };
    if (次 < 3) Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 10000);
  }
  return { 干净: true, 采样, 原因: '' };
}

const 窗口 = 检查窗口干净();
if (!窗口.干净) {
  console.error(`窗口不干净，拒绝起浏览器：${窗口.原因}`);
  console.log(JSON.stringify({ 结果: [{ 阶段: '窗口前提', 码: 92, 说明: 窗口.原因, 采样: 窗口.采样 }] }, null, 2));
  process.exit(92);
}
console.log(`窗口干净（判据 ≥${String(窗口阈值MB)} MB）：${JSON.stringify(窗口.采样)}`);

const 结果 = [];
for (const 阶段 of 阶段表) {
  if (已中止) break;
  const 口 = 清端口(阶段.名);
  if (!口.干净) {
    写曲线('BLOCKED_PORT');
    结果.push({ 阶段: 阶段.名, 码: 93, 说明: `端口 ${端口世界}/${端口页面} 被不归属本项目的进程占着（${JSON.stringify(口.仍占)}），按纪律不杀、不猜`, 清掉: 口.清掉, 阻止: 口.阻止 });
    break;
  }
  const 起 = 可用MB();
  if (Number.isFinite(起) && 起 < 看守阈值MB) { 写曲线('SKIP_MEMORY_LOW'); 结果.push({ 阶段: 阶段.名, 码: 91, 说明: `起跑前可用内存 ${起}MB 低于看守阈值` }); break; }
  let 峰值低 = 起;
  const 窗口 = 检查窗口干净();
  if (!窗口.干净) {
    写曲线('BLOCKED_MEMORY');
    结果.push({ 阶段: 阶段.名, 码: 94, 说明: `起跑前窗口不干净，这一件不开：${窗口.原因}`, 采样: 窗口.采样 });
    break;
  }
  写曲线(`窗口干净-起跑`);
  const 项 = await 跑(阶段);
  项.起跑可用MB = 起;
  项.跑完可用MB = 可用MB();
  项.峰值低可用MB = 峰值低;
  结果.push(项);
  const 尾 = 清端口(`${阶段.名}-收尾`);
  const 尾chrome = chrome进程数();
  if (!尾.干净 || 尾chrome !== 0) {
    写曲线('CLEANUP_DIRTY');
    结果.push({ 阶段: `${阶段.名}-收尾`, 码: 95, 说明: `收尾后不干净：端口 LISTEN ${JSON.stringify(尾.仍占 ?? [])} / chrome ${尾chrome}，按纪律停在这里` });
    break;
  }
  写曲线(`${阶段.名}-收尾干净`);
}

clearInterval(定时器);
当前阶段 = '收尾';
写曲线('会话结束');
console.log(JSON.stringify({ 结果, 曲线文件 }, null, 2));
