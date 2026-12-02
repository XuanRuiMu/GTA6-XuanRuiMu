import { chromium } from 'playwright';
import { mkdir, writeFile } from 'node:fs/promises';
import { execSync, spawn } from 'node:child_process';
import { resolve } from 'node:path';

const 端口世界 = 8793;
const 端口页面 = 5182;
const 地址 = `http://127.0.0.1:${端口页面}/`;
const 输出目录 = resolve('临时文件/入口取证');
const 尺寸表 = [
  { id: '桌面-1440x900', width: 1440, height: 900 },
  { id: '桌面-1920x1080', width: 1920, height: 1080 },
  { id: '平板-1024x768', width: 1024, height: 768 },
  { id: '手机-844x390', width: 844, height: 390 },
  { id: '手机-390x844', width: 390, height: 844 }
];
const 进程表 = {};
const 结果 = { 尺寸: [], 结论: '', 错误: [] };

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

async function 启动服务() {
  清理端口(端口世界);
  清理端口(端口页面);
  await new Promise(完成 => setTimeout(完成, 900));
  const 环境 = { ...process.env, GTA6_ACCOUNT_MODE: 'local', GTA6_SQLITE_PATH: resolve('临时文件/入口取证/入口.sqlite'), GTA6_JWT_SECRET: 'local-development-secret-change-me-32-bytes-minimum', PORT: String(端口世界) };
  进程表.世界 = spawn(process.execPath, ['--import', 'tsx', 'server/网络/世界服务.ts'], { stdio: 'ignore', env: 环境 });
  进程表.页面 = spawn(process.execPath, ['node_modules/vite/bin/vite.js', '--port', String(端口页面), '--host', '127.0.0.1', '--strictPort'], { stdio: 'ignore', env: 环境 });
  for (let 次数 = 0; 次数 < 120; 次数++) {
    await new Promise(完成 => setTimeout(完成, 500));
    try { const 响应 = await fetch(地址, { signal: AbortSignal.timeout(1200) }); if (响应.ok) return; } catch {}
  }
  throw new Error('入口取证服务启动失败');
}

await mkdir(输出目录, { recursive: true });
await 启动服务();
const 浏览器 = await chromium.launch({ executablePath: process.env.GTA6_CHROME_PATH || 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: false, args: ['--enable-unsafe-webgpu', '--ignore-gpu-blocklist', '--no-first-run', '--mute-audio'] });
try {
  for (const 尺寸 of 尺寸表) {
    const 上下文 = await 浏览器.newContext({ viewport: { width: 尺寸.width, height: 尺寸.height }, isMobile: 尺寸.width < 900, hasTouch: 尺寸.width < 900 });
    const 页面 = await 上下文.newPage();
    const 错误 = [];
    页面.on('pageerror', 错误值 => 错误.push(错误值.message));
    页面.on('console', 消息 => { if (消息.type() === 'error') 错误.push(`console:${消息.text()}`); });
    await 页面.goto(地址, { waitUntil: 'domcontentloaded' });
    await 页面.waitForTimeout(2500);
    await 页面.screenshot({ path: resolve(输出目录, `${尺寸.id}-登录页.png`) });
    const 入口 = await 页面.evaluate(() => {
      const 框 = 元素 => { if (!元素) return null; const 盒 = 元素.getBoundingClientRect(); return { x: Math.round(盒.x), y: Math.round(盒.y), width: Math.round(盒.width), height: Math.round(盒.height), 中心可点: (() => { const 层 = document.elementFromPoint(盒.x + 盒.width / 2, 盒.y + 盒.height / 2); return !!层 && (层 === 元素 || 元素.contains(层)); })() }; };
      const 微信 = document.getElementById('entry-wechat');
      const 企鹅 = document.getElementById('entry-qq');
      return {
        形象图: !!document.querySelector('img[src*="login-cover"]'),
        微信按钮: 框(微信),
        微信图加载: (() => { const 图 = 微信?.querySelector('img'); return !!图 && 图.complete && 图.naturalWidth > 0; })(),
        企鹅按钮: 框(企鹅),
        企鹅图加载: (() => { const 图 = 企鹅?.querySelector('img'); return !!图 && 图.complete && 图.naturalWidth > 0; })(),
        横向溢出: document.documentElement.scrollWidth > innerWidth,
        纵向溢出: document.documentElement.scrollHeight > innerHeight,
        比例: { 视口: [innerWidth, innerHeight], 文档: [document.documentElement.scrollWidth, document.documentElement.scrollHeight] }
      };
    });
    await 页面.locator('#entry-wechat').click().catch(() => {});
    await 页面.waitForTimeout(600);
    const 登录 = await 页面.evaluate(() => {
      const 框 = 元素 => { if (!元素) return null; const 盒 = 元素.getBoundingClientRect(); return { x: Math.round(盒.x), y: Math.round(盒.y), width: Math.round(盒.width), height: Math.round(盒.height) }; };
      const 屏 = document.getElementById('auth-screen');
      const 提交 = document.getElementById('login-submit');
      const 样式 = 提交 ? getComputedStyle(提交) : null;
      const 输入 = document.getElementById('login-phone');
      if (输入) 输入.focus();
      return {
        账号层可见: !!屏 && !屏.classList.contains('hidden'),
        手机号: 框(输入),
        密码: 框(document.getElementById('login-password')),
        提交: 框(提交),
        提交可点: 样式 ? 样式.pointerEvents !== 'none' && 样式.visibility !== 'hidden' && Number(样式.opacity) > 0.02 : false,
        焦点在手机号: document.activeElement === 输入,
        读屏标签: 输入?.getAttribute('aria-label') || 输入?.getAttribute('placeholder') || '',
        横向溢出: document.documentElement.scrollWidth > innerWidth,
        纵向溢出: document.documentElement.scrollHeight > innerHeight
      };
    });
    await 页面.screenshot({ path: resolve(输出目录, `${尺寸.id}-登录表单.png`) });
    const 结果项 = { 尺寸: 尺寸.id, 入口, 登录, 错误 };
    结果.尺寸.push(结果项);
    if (错误.length) 结果.错误.push({ 尺寸: 尺寸.id, 错误 });
    await 上下文.close();
  }
  结果.结论 = 结果.错误.length === 0 && 结果.尺寸.every(项 => 项.登录.提交可点 && 项.登录.账号层可见 && !项.登录.横向溢出 && 项.入口.微信图加载) ? '通过' : '存在问题';
} finally {
  await 浏览器.close();
  for (const 进程 of Object.values(进程表)) { try { 进程.kill(); } catch {} }
}
await writeFile(resolve(输出目录, '入口取证结果.json'), JSON.stringify(结果, null, 2));
console.log(JSON.stringify(结果, null, 2));
