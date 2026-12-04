import { readdirSync, rmSync, statSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { execSync } from 'node:child_process';

const 临时前缀 = 'playwright_chromiumdev_profile';

export function 判归属(行, 上下文) {
  const 容差 = 上下文.容差毫秒 ?? 2000;
  if (!(行.创建毫秒 >= 上下文.起始毫秒 - 容差)) return false;
  if (上下文.归属profile && !行.命令行.includes(上下文.归属profile)) return false;
  let 当前 = 行.父进程号;
  for (let 跳 = 0; 跳 < 12 && 当前; 跳++) {
    if (当前 === 上下文.本进程号) return true;
    const 上 = 上下文.进程表.get(当前);
    if (!上) return false;
    当前 = 上.父进程号;
  }
  return false;
}

export function 清理旧临时配置目录(最旧毫秒 = 10 * 60 * 1000) {
  const 根 = tmpdir();
  let 删除 = 0;
  let 名单 = [];
  try { 名单 = readdirSync(根); } catch { return 0; }
  const 现在 = Date.now();
  for (const 名 of 名单) {
    if (!名.startsWith(临时前缀)) continue;
    const 路径 = join(根, 名);
    try {
      if (现在 - statSync(路径).mtimeMs < 最旧毫秒) continue;
      rmSync(路径, { recursive: true, force: true, maxRetries: 3, retryDelay: 150 });
      删除++;
    } catch {}
  }
  return 删除;
}

export function 取进程表() {
  const 表 = new Map();
  if (process.platform !== 'win32') return 表;
  let 输出 = '';
  try {
    输出 = execSync('powershell -NoProfile -Command "Get-CimInstance Win32_Process | Select-Object ProcessId,ParentProcessId,CreationDate,CommandLine | ConvertTo-Json -Compress"', { encoding: 'utf8', shell: 'cmd.exe', timeout: 40000, maxBuffer: 64 * 1024 * 1024 });
  } catch { return 表; }
  let 列表 = [];
  try {
    const 解析 = JSON.parse(String(输出).trim() || '[]');
    列表 = Array.isArray(解析) ? 解析 : [解析];
  } catch { return 表; }
  for (const 项 of 列表) {
    const 进程号 = Number(项?.ProcessId);
    if (!Number.isFinite(进程号)) continue;
    const 创建 = 项?.CreationDate;
    const 创建毫秒 = typeof 创建 === 'string' ? Date.parse(创建) : 创建 instanceof Date ? 创建.getTime() : Number(创建);
    表.set(进程号, {
      进程号,
      父进程号: Number(项?.ParentProcessId) || 0,
      创建毫秒: Number.isFinite(创建毫秒) ? 创建毫秒 : 0,
      命令行: String(项?.CommandLine ?? '')
    });
  }
  return 表;
}

export const 本次启动毫秒 = Date.now();

export function 杀残留取证浏览器(归属profile) {
  if (process.platform !== 'win32') return 0;
  const 进程表 = 取进程表();
  const 上下文 = { 本进程号: process.pid, 起始毫秒: 本次启动毫秒, 进程表, 归属profile };
  let 杀掉 = 0;
  for (const 行 of 进程表.values()) {
    if (!行.命令行.toLowerCase().includes('chrome.exe')) continue;
    if (!行.命令行.includes(临时前缀) && !行.命令行.includes('--remote-debugging-pipe')) continue;
    if (!判归属(行, 上下文)) continue;
    try {
      execSync(`taskkill /PID ${行.进程号} /T /F`, { stdio: 'ignore', shell: 'cmd.exe' });
      杀掉++;
    } catch {}
  }
  return 杀掉;
}

