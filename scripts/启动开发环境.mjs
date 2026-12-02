import { spawn } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';

const 子进程 = [];
function 点环境文件() {
  try {
    if (!existsSync('.env')) return {};
    const 变量 = {};
    for (const 行 of readFileSync('.env', 'utf8').split('\n')) {
      const 匹配 = 行.match(/^\s*([A-Za-z_][A-Za-z0-9_]*)\s*=(.*)\s*$/);
      if (匹配 && !(匹配[1] in process.env)) 变量[匹配[1]] = 匹配[2].trim();
    }
    return 变量;
  } catch { return {}; }
}
function 启动(参数, 颜色) {
  const 参数组 = 参数[0] === 'start' ? ['--import', 'tsx', 'server/网络/世界服务.ts'] : ['node_modules/vite/bin/vite.js'];
  const child = spawn(process.execPath, 参数组, { stdio: 'inherit', shell: false, env: { ...点环境文件(), ...process.env, FORCE_COLOR: 颜色, GTA6_JWT_SECRET: process.env.GTA6_JWT_SECRET || 'local-development-secret-change-me-32-bytes-minimum' } });
  子进程.push(child);
  child.on('exit', code => { if (code && code !== 0) process.exitCode = code; });
}
if (!existsSync('data')) process.stderr.write('数据目录将在服务启动时创建。\n');
启动(['start'], '1');
启动(['dev'], '2');
function 关闭() { for (const child of 子进程) if (child.exitCode === null) child.kill(); }
process.on('SIGINT', () => { 关闭(); process.exit(130); });
process.on('SIGTERM', () => { 关闭(); process.exit(143); });
