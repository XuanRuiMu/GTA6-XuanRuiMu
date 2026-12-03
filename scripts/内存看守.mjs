import { spawn, execSync } from 'node:child_process';
import { appendFileSync, existsSync, writeFileSync } from 'node:fs';
import { mkdirSync } from 'node:fs';
import { resolve } from 'node:path';
import os from 'node:os';

const 看守阈值MB = 2500;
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

const 阶段表 = [
  { 名: '门禁四-浏览器验收', 参数: ['scripts/浏览器验收.mjs'], 日志: '临时文件/门禁-浏览器.log' },
  { 名: '门禁五-浏览器联机验收', 参数: ['scripts/浏览器联机验收.mjs'], 日志: '临时文件/门禁-浏览器联机.log' },
  { 名: '载具取证含传送码与移动探针', 参数: ['scripts/载具取证.mjs'], 日志: '临时文件/载具取证-看守.log' }
];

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

function 检查窗口干净() {
  const 采样 = [];
  for (let 次 = 1; 次 <= 3; 次++) {
    const 内存 = 可用MB();
    const chrome = chrome进程数();
    采样.push({ 第几次: 次, 可用内存MB: 内存, chrome进程数: chrome });
    if (!(Number.isFinite(内存) && 内存 >= 6000 && chrome === 0)) return { 干净: false, 采样, 原因: `第 ${次} 次采样未达标（可用 ${String(内存)}MB / chrome ${String(chrome)}）` };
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
console.log(`窗口干净：${JSON.stringify(窗口.采样)}`);

const 结果 = [];
for (const 阶段 of 阶段表) {
  if (已中止) break;
  const 起 = 可用MB();
  if (Number.isFinite(起) && 起 < 看守阈值MB) { 写曲线('SKIP_MEMORY_LOW'); 结果.push({ 阶段: 阶段.名, 码: 91, 说明: `起跑前可用内存 ${起}MB 低于看守阈值` }); break; }
  const 项 = await 跑(阶段);
  项.起跑可用MB = 起;
  项.跑完可用MB = 可用MB();
  结果.push(项);
}

clearInterval(定时器);
当前阶段 = '收尾';
写曲线('会话结束');
console.log(JSON.stringify({ 结果, 曲线文件 }, null, 2));
