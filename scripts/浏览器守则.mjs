import { execSync } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { 清理旧临时配置目录, 杀残留取证浏览器 } from './浏览器收尸.mjs';

const 探测脚本路径 = join(tmpdir(), 'gta6-ports-probe.ps1');

const 探测脚本 = `
param([string[]]$目标端口)
$结果 = @()
foreach ($端口 in $目标端口) {
  $连接 = Get-NetTCPConnection -LocalPort ([int]$端口) -State Listen -ErrorAction SilentlyContinue
  foreach ($项 in $连接) {
    $进程 = Get-CimInstance Win32_Process -Filter "ProcessId=$($项.OwningProcess)" -ErrorAction SilentlyContinue
    $结果 += [pscustomobject]@{ port = [int]$端口; pid = [int]$项.OwningProcess; name = $进程.Name; command = $进程.CommandLine }
  }
}
if ($结果.Count -eq 0) { '[]' } else { $结果 | ConvertTo-Json -Compress }
`;

function 解析占用的进程列表(端口) {
  if (process.platform !== 'win32') return [];
  try {
    writeFileSync(探测脚本路径, 探测脚本, 'utf8');
    const 输出 = execSync(`powershell -NoProfile -ExecutionPolicy Bypass -File "${探测脚本路径}" ${端口.map(String).join(' ')}`, { encoding: 'utf8', shell: 'cmd.exe', timeout: 30000, windowsHide: true });
    const 解析 = JSON.parse(输出.trim() || '[]');
    const 列表 = Array.isArray(解析) ? 解析 : [解析];
    return 列表.map(项 => {
      const 创建 = 项?.创建;
      const 创建毫秒 = typeof 创建 === 'string' ? Date.parse(创建) : 创建 instanceof Date ? 创建.getTime() : Number(创建);
      return {
        端口: Number(项?.port),
        进程号: Number(项?.pid),
        进程名: String(项?.name ?? '未知进程'),
        命令行: String(项?.command ?? ''),
        创建毫秒: Number.isFinite(创建毫秒) ? 创建毫秒 : 0
      };
    }).filter(项 => Number.isInteger(项.端口) && Number.isInteger(项.进程号));
  } catch {
    return 从网络状态兜底(端口);
  }
}

function 从网络状态兜底(端口) {
  const 结果 = [];
  for (const 端口号 of 端口) {
    try {
      const 输出 = execSync(`netstat -ano | findstr ":${端口号} .*LISTENING"`, { encoding: 'utf8', shell: 'cmd.exe', timeout: 20000, windowsHide: true });
      for (const 行 of 输出.split('\n')) {
        const 末段 = 行.trim().split(/\s+/).pop();
        if (!/^\d+$/.test(末段 ?? '')) continue;
        结果.push({ 端口: 端口号, 进程号: Number(末段), 进程名: '未知进程', 命令行: '', 创建毫秒: 0 });
      }
    } catch {}
  }
  return 结果;
}

export function 探查端口(端口们) {
  return 解析占用的进程列表(端口们.map(Number)).filter(项 => 项.进程号 !== process.pid);
}

export function 是本项目残留(命令行) {
  if (!命令行) return false;
  if (/和我恋爱吧|lianaiba|OneDrive.*恋爱/i.test(命令行)) return false;
  return /GTA6%E5%86%85%E6%B5%8B%E7%89%88|GTA6内测版|世界服务|vite\.js|vite\\|vite\//i.test(命令行);
}

export function 描述端口占用(占用列表) {
  if (!占用列表.length) return '端口没有被占用';
  return 占用列表.map(项 => {
    const 命令 = 项.命令行 ? `，命令行：${项.命令行.slice(0, 240)}` : '';
    return `端口 ${项.端口} 被 PID ${项.进程号}（${项.进程名}）占用${命令}`;
  }).join('；');
}

export const 服务守则起始毫秒 = Date.now();

export const 最小可用内存吉字节 = 4;

export function 取可用内存吉字节() {
  if (process.platform !== 'win32') return null;
  try {
    const 输出 = execSync('powershell -NoProfile -Command "(Get-CimInstance Win32_OperatingSystem).FreePhysicalMemory"', { encoding: 'utf8', shell: 'cmd.exe', timeout: 20000, windowsHide: true });
    const 千字节 = Number(String(输出).trim());
    if (!Number.isFinite(千字节)) return null;
    return Math.round((千字节 / 1024 / 1024) * 10) / 10;
  } catch { return null; }
}

export function 内存够不够(可用吉字节, 下限 = 最小可用内存吉字节) {
  if (可用吉字节 === null || 可用吉字节 === undefined) return true;
  return 可用吉字节 >= 下限;
}

export function 检查验收前提(可用吉字节 = 取可用内存吉字节()) {
  if (内存够不够(可用吉字节)) return { 成: true, 可用吉字节 };
  throw new Error(`MEMORY_TOO_LOW：可用内存只剩 ${可用吉字节} GB（下限 ${最小可用内存吉字节} GB），先按归属收掉孤儿 chromium 与服务再跑。OOM 杀进程不给异常，症状是门禁跑到一半静默消失或 20/60 秒超时。`);
}

function 杀进程树(进程号) {
  if (!进程号) return false;
  try {
    execSync(`taskkill /PID ${Number(进程号)} /T /F`, { stdio: 'ignore', shell: 'cmd.exe', timeout: 20000, windowsHide: true });
    return true;
  } catch {
    return false;
  }
}

function 等(毫秒) {
  return new Promise(完成 => setTimeout(完成, 毫秒));
}

export function 应回收(项, { 允许回收本项目 = true, 起始毫秒 = 服务守则起始毫秒, 容差毫秒 = 2000 } = {}) {
  if (!允许回收本项目) return false;
  if (!是本项目残留(项.命令行)) return false;
  if (!(Number(项.创建毫秒) >= 起始毫秒 - 容差毫秒)) return false;
  return true;
}

export async function 确保端口可用(端口们, { 允许回收本项目 = true, 起始毫秒 = 服务守则起始毫秒, 容差毫秒 = 2000 } = {}) {
  const 首次 = 探查端口(端口们);
  const 回收 = [];
  const 拦下 = [];
  for (const 项 of 首次) {
    if (应回收(项, { 允许回收本项目, 起始毫秒, 容差毫秒 })) 回收.push(项);
    else 拦下.push(项);
  }
  if (回收.length) {
    for (const 项 of 回收) 杀进程树(项.进程号);
    await 等(800);
  }
  const 剩余 = 探查端口(端口们);
  const 仍然拦 = [...拦下, ...剩余.filter(项 => !回收.some(旧 => 旧.进程号 === 项.进程号))];
  if (仍然拦.length) {
    const 去重 = 仍然拦.filter((项, 序) => 仍然拦.findIndex(其他 => 其他.进程号 === 项.进程号 && 其他.端口 === 项.端口) === 序);
    throw new Error(`${描述端口占用(去重)}。这不是本轮脚本起的服务，先关掉它，或者用 GTA6_QA_URL 指到别的地址再跑。`);
  }
  return { 回收: 回收.map(项 => ({ 端口: 项.端口, 进程号: 项.进程号, 进程名: 项.进程名 })) };
}

function 时戳() {
  const 现在 = new Date();
  const 补 = 值 => String(值).padStart(2, '0');
  return `${现在.getFullYear()}${补(现在.getMonth() + 1)}${补(现在.getDate())}-${补(现在.getHours())}${补(现在.getMinutes())}${补(现在.getSeconds())}`;
}

function 安全名(文本) {
  return String(文本).replace(/[^0-9A-Za-z\u4e00-\u9fa5_-]+/g, '_').slice(0, 60) || '未命名';
}

export async function 失败留帧(page, 标签, 说明 = '') {
  if (!page || (typeof page.isClosed === 'function' && page.isClosed())) return null;
  const 目录 = resolve('临时文件/qa-app/失败帧');
  const 名 = `${时戳()}-${安全名(标签)}`;
  try {
    mkdirSync(目录, { recursive: true });
  } catch {
    return null;
  }
  const 图 = join(目录, `${名}.png`);
  let 截图成功 = false;
  try {
    await page.screenshot({ path: 图 });
    截图成功 = true;
  } catch {}
  let 现场 = null;
  try {
    现场 = await page.evaluate(() => ({
      地址: location.href,
      视口: { 宽: innerWidth, 高: innerHeight },
      文本: document.body.innerText.slice(0, 1500),
      加载层: document.getElementById('loading-overlay')?.className ?? null,
      认证层: document.getElementById('auth-screen')?.className ?? null,
      入口层: document.getElementById('entry-screen')?.className ?? null,
      玩家数: document.getElementById('hud-players')?.textContent ?? null,
      玩家位置: window.__leonidaWorld?.快照?.self?.position ?? null,
      载具: window.__leonidaWorld?.快照?.self?.vehicleId ?? null,
      本地模式: window.__leonidaWorld?.快照?.self?.本地模式 ?? null
    }));
  } catch {}
  const 说明文件 = join(目录, `${名}.json`);
  try {
    writeFileSync(说明文件, JSON.stringify({ 标签, 说明, 截图: 截图成功 ? 图 : null, 现场 }, null, 2), 'utf8');
  } catch {}
  return { 图: 截图成功 ? 图 : null, 说明文件, 现场 };
}

export function 有监听(端口) {
  try {
    const 出 = execSync('powershell -NoProfile -Command "@(Get-NetTCPConnection -LocalPort ' + Number(端口) + ' -State Listen -ErrorAction SilentlyContinue).OwningProcess"', { encoding: 'utf8', timeout: 8000 });
    return [...new Set(String(出).split(/\s+/).map(Number).filter(值 => Number.isInteger(值) && 值 > 0))];
  } catch { return []; }
}

export async function 收尾清理({ 浏览器 = null, 服务们 = [], 桥 = null, 端口们 = [], 记录 = [] } = {}) {
  if (浏览器) {
    try {
      await 浏览器.close();
    } catch (错误) {
      记录.push(`关浏览器失败：${错误?.message ?? String(错误)}`);
    }
  }
  for (const 项 of 服务们) {
    const 进程号 = 项?.process?.pid ?? 项?.pid ?? null;
    if (进程号) 杀进程树(进程号);
    try {
      项?.process?.kill?.();
    } catch {}
  }
  try {
    杀残留取证浏览器();
  } catch {}
  try {
    清理旧临时配置目录();
  } catch {}
  if (桥 && typeof 桥.关闭 === 'function') {
    try {
      桥.关闭();
    } catch {}
  }
  for (let 次 = 0; 次 < 20; 次++) {
    const 漏 = 端口们.flatMap(端口 => 有监听(端口).map(进程号 => ({ 端口, 进程号 })));
    if (!漏.length) return 记录;
    if (次 === 0) 记录.push(`GATE_LEAK_VITE:${JSON.stringify(漏)}`);
    if (次 < 19) Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 250);
  }
  return 记录;
}
