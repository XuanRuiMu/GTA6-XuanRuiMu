import { readdirSync, rmSync, statSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { execSync } from 'node:child_process';

const 临时前缀 = 'playwright_chromiumdev_profile';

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

export function 杀残留取证浏览器() {
  if (process.platform !== 'win32') return 0;
  let 输出 = '';
  try {
    输出 = execSync('powershell -NoProfile -Command "Get-CimInstance Win32_Process -Filter \\"Name=\'chrome.exe\'\\" | Select-Object ProcessId,CommandLine | ConvertTo-Json -Compress"', { encoding: 'utf8', shell: 'cmd.exe', timeout: 30000 });
  } catch { return 0; }
  let 列表 = [];
  try {
    const 解析 = JSON.parse(输出.trim() || '[]');
    列表 = Array.isArray(解析) ? 解析 : [解析];
  } catch { return 0; }
  let 杀掉 = 0;
  for (const 项 of 列表) {
    const 命令行 = String(项?.CommandLine ?? '');
    if (!命令行.includes(临时前缀) && !命令行.includes('--remote-debugging-pipe')) continue;
    try {
      execSync(`taskkill /PID ${Number(项.ProcessId)} /T /F`, { stdio: 'ignore', shell: 'cmd.exe' });
      杀掉++;
    } catch {}
  }
  return 杀掉;
}
