import { readFileSync, writeFileSync, unlinkSync, existsSync, openSync, closeSync } from 'node:fs';
import { execSync } from 'node:child_process';

export const 锁路径 = 'C:/Users/xuanr/.capy/work/gta6-浏览器.lock';

function 进程在(pid) {
  try {
    return execSync(`tasklist /FI "PID eq ${pid}" /NH`, { encoding: 'utf8', shell: 'cmd.exe', timeout: 15000 }).includes(String(pid));
  } catch { return false; }
}

export function 锁已陈旧() {
  let 内容 = '';
  try { 内容 = readFileSync(锁路径, 'utf8').trim(); } catch { return false; }
  const 段 = 内容.split('|');
  if (段.length < 3) return false;
  const 创建 = Number(段[0]);
  const pid = Number(段[段.length - 1]);
  if (!Number.isFinite(创建) || Date.now() - 创建 > 20 * 60000) return true;
  if (!Number.isInteger(pid)) return true;
  return !进程在(pid);
}

export function 读锁摘要() {
  try { return readFileSync(锁路径, 'utf8').trim(); } catch { return '无锁'; }
}

export async function 拿浏览器锁(用途, 最长毫秒 = 600000, 日志 = console.log) {
  const 起点 = Date.now();
  let 清理过 = false;
  while (Date.now() - 起点 < 最长毫秒) {
    try {
      closeSync(openSync(锁路径, 'wx'));
      writeFileSync(锁路径, `${Date.now()}|${用途}|${process.pid}`);
      return true;
    } catch {
      if (!清理过 && 锁已陈旧()) {
        日志(`[浏览器锁] 清理陈旧锁：${读锁摘要()}`);
        try { unlinkSync(锁路径); } catch {}
        清理过 = true;
        continue;
      }
      await new Promise(完成 => setTimeout(完成, 5000));
    }
  }
  return false;
}

export function 放浏览器锁() {
  try { if (existsSync(锁路径)) unlinkSync(锁路径); } catch {}
}
