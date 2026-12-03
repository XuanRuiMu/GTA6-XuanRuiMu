import { chromium } from 'playwright';
import { mkdir } from 'node:fs/promises';
import { resolve } from 'node:path';
import { spawn } from 'node:child_process';
import { 清理旧临时配置目录, 杀残留取证浏览器 } from './浏览器收尸.mjs';
import { 确保端口可用 } from './浏览器守则.mjs';

清理旧临时配置目录();

const 端口页面 = 5192;
const 地址 = `http://127.0.0.1:${端口页面}/`;
const 输出目录 = resolve('临时文件/触屏布局');
const 服务进程 = [];
let 浏览器 = null;

const 尺寸表 = [
  { 名称: '1440x900', 视口: { width: 1440, height: 900 } },
  { 名称: '1920x1080', 视口: { width: 1920, height: 1080 } },
  { 名称: '1366x768', 视口: { width: 1366, height: 768 } },
  { 名称: '2560x1080', 视口: { width: 2560, height: 1080 } },
  { 名称: '768x1024', 视口: { width: 768, height: 1024 } },
  { 名称: '390x844', 视口: { width: 390, height: 844 }, 触屏: true }
];

async function 启动页面服务() {
  const 回收 = await 确保端口可用([端口页面]);
  for (const 项 of 回收.回收) console.log(`回收上一轮残留：端口 ${项.端口} PID ${项.进程号}`);
  try {
    const 响应 = await fetch(地址, { signal: AbortSignal.timeout(1500) });
    if (响应.ok) return;
  } catch {}
  服务进程.push(spawn(process.execPath, ['node_modules/vite/bin/vite.js', '--port', String(端口页面), '--host', '127.0.0.1', '--strictPort'], { stdio: 'ignore', env: { ...process.env, FORCE_COLOR: '0' } }));
  for (let 次数 = 0; 次数 < 120; 次数++) {
    await new Promise(完成 => setTimeout(完成, 500));
    try {
      const 响应 = await fetch(地址, { signal: AbortSignal.timeout(1200) });
      if (响应.ok) return;
    } catch {}
  }
  throw new Error('页面服务启动失败');
}

const 采样脚本 = async ({ 图, 点 }) => {
  const 画 = new Image();
  画.src = `data:image/png;base64,${图}`;
  await 画.decode();
  const 布 = document.createElement('canvas');
  布.width = 画.width;
  布.height = 画.height;
  const 笔 = 布.getContext('2d');
  笔.drawImage(画, 0, 0);
  return {
    画布: { 宽: 画.width, 高: 画.height },
    点: 点.map(([名称, x, y]) => {
      const 数 = 笔.getImageData(Math.round(x), Math.round(y), 1, 1).data;
      return { 名称, 坐标: [Math.round(x), Math.round(y)], 像素: [数[0], 数[1], 数[2]] };
    })
  };
};

const 舞台脚本 = () => {
  const 屏 = document.getElementById('entry-screen');
  const 台 = document.querySelector('.entry-stage');
  const 封 = document.querySelector('.entry-cover');
  if (!屏 || !台) return null;
  const 台框 = 台.getBoundingClientRect();
  const 封框 = 封 ? 封.getBoundingClientRect() : null;
  return {
    视口: { 宽: innerWidth, 高: innerHeight },
    屏显示: getComputedStyle(屏).display,
    台框: { x: 台框.x, y: 台框.y, 宽: 台框.width, 高: 台框.height },
    覆盖视口: Math.abs(台框.width - innerWidth) <= 1 && Math.abs(台框.height - innerHeight) <= 1,
    封面框: 封框 ? { x: 封框.x, y: 封框.y, 宽: 封框.width, 高: 封框.height } : null,
    按钮: [...document.querySelectorAll('.entry-actions button')].map(元 => {
      const 框 = 元.getBoundingClientRect();
      return { 名称: 元.id, 左: Math.round(框.left), 上: Math.round(框.top), 右: Math.round(框.right), 下: Math.round(框.bottom), 在视口内: 框.left >= 0 && 框.top >= 0 && 框.right <= innerWidth && 框.bottom <= innerHeight };
    })
  };
};

await mkdir(输出目录, { recursive: true });
const 结果 = [];
let 失败数 = 0;

try {
  await 启动页面服务();
  浏览器 = await chromium.launch({
    executablePath: process.env.GTA6_CHROME_PATH || 'C:/Program Files/Google/Chrome/Application/chrome.exe',
    headless: false,
    args: ['--no-first-run', '--mute-audio']
  });
  for (const 项 of 尺寸表) {
    const 上下文 = await 浏览器.newContext({ viewport: 项.视口, deviceScaleFactor: 1, locale: 'zh-CN', hasTouch: Boolean(项.触屏), isMobile: Boolean(项.触屏) });
    await 上下文.addInitScript(() => {
      localStorage.setItem('leonida.tutorial.enabled', '0');
      localStorage.setItem('leonida.language', 'zh-CN');
    });
    await 上下文.route('**/client/app.ts', 路由 => 路由.abort());
    const 页 = await 上下文.newPage();
    const 记录 = { 名称: 项.名称, 视口: 项.视口 };
    try {
      await 页.goto(地址, { waitUntil: 'domcontentloaded', timeout: 40000 });
      await 页.waitForSelector('#entry-screen:not(.hidden)', { timeout: 60000 });
      await 页.waitForTimeout(2500);
      记录.舞台 = await 页.evaluate(舞台脚本);
      const 图 = (await 页.screenshot()).toString('base64');
      const 宽 = 项.视口.width, 高 = 项.视口.height;
      const 点 = [
        ['左上角', 1, 1],
        ['右上角', 宽 - 2, 1],
        ['左下角', 1, 高 - 2],
        ['右下角', 宽 - 2, 高 - 2],
        ['上边中点', 宽 / 2, 1],
        ['下边中点', 宽 / 2, 高 - 2],
        ['左边中点', 1, 高 / 2],
        ['右边中点', 宽 - 2, 高 / 2]
      ];
      记录.采样 = await 页.evaluate(采样脚本, { 图, 点 });
      const 图名 = resolve(输出目录, `登录页-${项.名称}.png`);
      await 页.screenshot({ path: 图名 });
      记录.截图 = 图名;
    } catch (错) {
      记录.失败 = String(错 && 错.message ? 错.message : 错);
    }
    结果.push(记录);
    await 上下文.close();
  }
} finally {
  if (浏览器) await 浏览器.close().catch(() => {});
  for (const 子进程 of 服务进程) { try { 子进程.kill('SIGKILL'); } catch {} }
  const 残留 = 杀残留取证浏览器();
  for (const 记录 of 结果) {
    if (记录.失败) { console.log(`\n[${记录.名称}] 失败：${记录.失败}`); 失败数++; continue; }
    const 底色点 = 记录.采样.点.filter(项 => 项.像素[0] === 5 && 项.像素[1] === 3 && 项.像素[2] === 13);
    console.log(`\n[${记录.名称}] 舞台 ${Math.round(记录.舞台.台框.宽)}x${Math.round(记录.舞台.台框.高)} 覆盖视口=${记录.舞台.覆盖视口}`);
    console.log(`  八点像素：${记录.采样.点.map(项 => `${项.名称}=(${项.像素.join(',')})`).join(' ')}`);
    console.log(`  底色(5,3,13)点：${底色点.length}${底色点.length ? '：' + 底色点.map(项 => 项.名称).join(',') : ''}`);
    console.log(`  舞台与视口差：宽 ${Math.abs(记录.舞台.台框.宽 - 记录.视口.width).toFixed(2)} 高 ${Math.abs(记录.舞台.台框.高 - 记录.视口.height).toFixed(2)}`);
    console.log(`  按钮：${记录.舞台.按钮.map(项 => `${项.名称}(${项.左},${项.上})-(${项.右},${项.下})${项.在视口内 ? '' : ' 出界'}`).join(' ')}`);
    if (底色点.length || !记录.舞台.覆盖视口) 失败数++;
  }
  console.log(`\n残留浏览器清理：${残留}`);
  console.log(`判定：${失败数 === 0 ? '通过' : `失败 ${失败数} 项`}`);
  if (失败数) process.exitCode = 1;
}
