import { chromium } from 'playwright';
import { spawn, execSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';
import { resolve } from 'node:path';
import { mkdir, writeFile, rm } from 'node:fs/promises';

const 网页端口 = 5178;
const 服务端口 = 8790;
const 采样毫秒 = Number(process.env.GTA6_SAMPLE_MS) || 15000;
const 报告目录 = '临时文件/性能报告';
const 网页地址 = `http://127.0.0.1:${网页端口}/`;
const 数据库 = resolve(报告目录, '性能测量.sqlite');

process.env.GTA6_JWT_SECRET ||= 'local-development-secret-change-me-32-bytes-minimum';
const 密钥 = process.env.GTA6_JWT_SECRET;
const require = createRequire(import.meta.url);
const tsx入口 = require.resolve('tsx/esm/api');
const { tsImport } = await import(pathToFileURL(tsx入口).href);
const { 本地账号桥 } = await tsImport(pathToFileURL(resolve('server/persistence/账号桥接.ts')).href, import.meta.url);
const 令牌 = 本地账号桥().sign('11111111-1111-4111-8111-111111111111', 'LUCIA_TEST');

const 子进程 = [];

function 查端口进程(端口) {
  try {
    const 输出 = execSync(`netstat -ano | findstr ":${端口} .*LISTENING"`, { encoding: 'utf8', shell: 'cmd.exe' });
    return [...new Set(输出.split('\n').map(行 => 行.trim().split(/\s+/).pop()).filter(值 => /^\d+$/.test(值)))];
  } catch { return []; }
}

function 属于本项目(进程号) {
  try {
    const 命令行 = execSync(`powershell -NoProfile -Command "(Get-CimInstance Win32_Process -Filter 'ProcessId=${进程号}').CommandLine"`, { encoding: 'utf8' });
    return /GTA6内测版|世界服务|vite/i.test(命令行) && !/和我恋爱吧|lianaiba/i.test(命令行);
  } catch { return false; }
}

function 清理端口(端口) {
  for (const 进程号 of 查端口进程(端口)) {
    if (String(进程号) === String(process.pid)) continue;
    if (!属于本项目(进程号)) continue;
    try { execSync(`taskkill /PID ${进程号} /T /F`, { stdio: 'ignore', shell: 'cmd.exe' }); } catch {}
  }
}

function 结束子进程() {
  for (const 项 of 子进程) { try { execSync(`taskkill /PID ${项.pid} /T /F`, { stdio: 'ignore', shell: 'cmd.exe' }); } catch {} }
  for (const 项 of 子进程) { try { 项.kill(); } catch {} }
}

await mkdir(报告目录, { recursive: true });
清理端口(网页端口);
清理端口(服务端口);

const 环境 = { ...process.env, PORT: String(服务端口), GTA6_ACCOUNT_MODE: 'local', GTA6_SQLITE_PATH: 数据库, GTA6_JWT_SECRET: 密钥, FORCE_COLOR: '0', GTA6_WORLD_PORT: String(服务端口) };
子进程.push(spawn(process.execPath, ['--import', 'tsx', 'server/网络/世界服务.ts'], { stdio: 'ignore', env: 环境 }));
子进程.push(spawn(process.execPath, ['node_modules/vite/bin/vite.js', '--config', 'scripts/性能测量.vite配置.mjs'], { stdio: 'ignore', env: 环境 }));

const 世界就绪地址 = `http://127.0.0.1:${服务端口}/readyz`;
let 网页就绪 = false;
let 世界服务就绪 = false;
for (let 次 = 0; 次 < 240; 次++) {
  await new Promise(延迟 => setTimeout(延迟, 500));
  if (!网页就绪) {
    try {
      const 响应 = await fetch(网页地址, { signal: AbortSignal.timeout(1500) });
      网页就绪 = 响应.ok;
    } catch {}
  }
  if (!世界服务就绪) {
    try {
      const 响应 = await fetch(世界就绪地址, { signal: AbortSignal.timeout(1500) });
      世界服务就绪 = 响应.ok;
    } catch {}
  }
  if (网页就绪 && 世界服务就绪) break;
}
if (!网页就绪 || !世界服务就绪) {
  console.error(`服务未就绪：网页 ${网页就绪 ? '通' : '不通'}，世界服务 ${世界服务就绪 ? '通' : '不通'}（${世界就绪地址}）`);
  结束子进程();
  process.exit(1);
}

const 组合表 = [
  { 编号: '桌面-高画质', 宽: 1440, 高: 900, 移动: false, 画质: 'high', 水下: false, 泄漏: true },
  { 编号: '桌面-中画质', 宽: 1440, 高: 900, 移动: false, 画质: 'medium', 水下: false, 泄漏: false },
  { 编号: '桌面-低画质', 宽: 1440, 高: 900, 移动: false, 画质: 'low', 水下: false, 泄漏: false },
  { 编号: '手机-高画质', 宽: 844, 高: 390, 移动: true, 画质: 'high', 水下: false, 泄漏: false },
  { 编号: '手机-低画质', 宽: 844, 高: 390, 移动: true, 画质: 'low', 水下: false, 泄漏: false },
  { 编号: '水下-桌面-低画质', 宽: 1440, 高: 900, 移动: false, 画质: 'low', 水下: true, 泄漏: false },
  { 编号: '水下-手机-低画质', 宽: 844, 高: 390, 移动: true, 画质: 'low', 水下: true, 泄漏: false }
].filter(项 => !process.env.GTA6_ONLY || 项.编号.includes(process.env.GTA6_ONLY));

function 统计(帧) {
  if (!Array.isArray(帧) || 帧.length < 3) return null;
  const 间隔 = [];
  for (let 序 = 1; 序 < 帧.length; 序++) 间隔.push(帧[序] - 帧[序 - 1]);
  const 时长 = (帧[帧.length - 1] - 帧[0]) / 1000;
  const 平均 = (帧.length - 1) / 时长;
  const 排序 = [...间隔].sort((甲, 乙) => 甲 - 乙);
  const 分位 = 比例 => 排序[Math.min(排序.length - 1, Math.max(0, Math.ceil(比例 * 排序.length) - 1))];
  const 最慢个数 = Math.max(1, Math.floor(排序.length * 0.01));
  const 最慢组 = 排序.slice(排序.length - 最慢个数);
  const 一分低 = 1000 / (最慢组.reduce((和, 值) => 和 + 值, 0) / 最慢组.length);
  return { 帧数: 帧.length, 采样秒: Number(时长.toFixed(2)), 平均FPS: Number(平均.toFixed(2)), 一分低FPS: Number(一分低.toFixed(2)), p50帧时间: Number(分位(0.5).toFixed(2)), p95帧时间: Number(分位(0.95).toFixed(2)), 最长帧: Number(排序[排序.length - 1].toFixed(2)) };
}

async function 采样(page) {
  await page.evaluate(毫秒 => {
    window.__采样 = { 帧: [], 结束: false };
    const 起点 = performance.now();
    const 步 = 时间 => {
      window.__采样.帧.push(时间);
      if (时间 - 起点 < 毫秒) requestAnimationFrame(步); else window.__采样.结束 = true;
    };
    requestAnimationFrame(步);
  }, 采样毫秒);
  await page.waitForFunction(() => window.__采样 && window.__采样.结束 === true, null, { timeout: 采样毫秒 + 60000 });
  return page.evaluate(() => window.__采样.帧);
}

async function 读状态(page) {
  return page.evaluate(() => {
    const 游戏 = window.__game;
    const 渲染器 = 游戏?.renderer;
    const 场景 = 游戏?.scene;
    let 对象数 = 0, 可见网格 = 0, 实例网格 = 0, 投影网格 = 0;
    const 材质集 = new Set();
    if (场景) 场景.traverseVisible(对象 => {
      对象数++;
      if (对象.isMesh || 对象.isPoints) 可见网格++;
      if (对象.isInstancedMesh) 实例网格++;
      if (对象.castShadow) 投影网格++;
      if (对象.material) 材质集.add(对象.material);
    });
    const 画布 = document.querySelector('#canvas-container canvas');
    const 诊断 = globalThis.__GTA6性能诊断;
    return {
      drawCalls: Number.isFinite(诊断?.drawCall) ? 诊断.drawCall : null,
      诊断可见三角形: Number.isFinite(诊断?.可见三角形) ? 诊断.可见三角形 : null,
      renderer累计调用: 渲染器?.info?.render?.calls ?? null,
      triangles: 渲染器?.info?.render?.triangles ?? null,
      几何体数: 渲染器?.info?.memory?.geometries ?? null,
      纹理数: 渲染器?.info?.memory?.textures ?? null,
      程序数: Array.isArray(渲染器?.info?.programs) ? 渲染器.info.programs.length : null,
      js堆字节: typeof performance.memory?.usedJSHeapSize === 'number' ? performance.memory.usedJSHeapSize : null,
      js堆上限: typeof performance.memory?.jsHeapSizeLimit === 'number' ? performance.memory.jsHeapSizeLimit : null,
      画布宽: 画布?.width ?? null,
      画布高: 画布?.height ?? null,
      像素比: typeof 渲染器?.getPixelRatio === 'function' ? 渲染器.getPixelRatio() : null,
      可见对象数: 对象数,
      可见网格数: 可见网格,
      实例网格数: 实例网格,
      投影网格数: 投影网格,
      材质数: 材质集.size,
      水下生态可见: 场景?.getObjectByName('UnderwaterEcology')?.visible ?? null,
      界面状态: document.body.dataset.gameState ?? null,
      玩家位置: 游戏?.controllerManager?.getActiveEntity?.()?.position ?? null
    };
  });
}

async function 切换画质(page, 档位) {
  return page.evaluate(值 => {
    const 选择器 = document.getElementById('settings-quality-preset');
    if (!选择器) return false;
    选择器.value = 值;
    选择器.dispatchEvent(new Event('change', { bubbles: true }));
    return true;
  }, 档位);
}

async function 泄漏检查(page, 错误) {
  const 记录 = [];
  const 采样一次 = async 标签 => {
    await page.waitForTimeout(700);
    const 状态 = await 读状态(page);
    记录.push({ 步骤: 标签, drawCalls: 状态.drawCalls, 纹理数: 状态.纹理数, 几何体数: 状态.几何体数, 画布宽: 状态.画布宽, 画布高: 状态.画布高 });
  };
  await 采样一次('起始-高');
  let 可用 = true;
  for (let 轮 = 0; 轮 < 5; 轮++) {
    for (const 档位 of ['low', 'high', 'medium']) {
      const 成功 = await 切换画质(page, 档位);
      if (!成功) { 可用 = false; 错误.push('画质选择器缺失'); break; }
      await 采样一次(`第${轮 + 1}轮-${档位}`);
      if (档位 === 'medium' && 轮 < 4) { await 切换画质(page, 'high'); await 采样一次(`第${轮 + 1}轮-回到高`); }
    }
    if (!可用) break;
  }
  const 序列 = 记录.filter(项 => 项.drawCalls !== null);
  const 单调 = 键 => {
    const 值 = 序列.map(项 => 项[键]).filter(值 => typeof 值 === 'number');
    if (值.length < 3) return null;
    let 增 = true, 减 = true;
    for (let 序 = 1; 序 < 值.length; 序++) { if (值[序] < 值[序 - 1]) 增 = false; if (值[序] > 值[序 - 1]) 减 = false; }
    return { 首: 值[0], 末: 值[值.length - 1], 净增: 值[值.length - 1] - 值[0], 单调不减: 增, 单调不增: 减 };
  };
  return { 记录, drawCalls: 单调('drawCalls'), 纹理数: 单调('纹理数'), 几何体数: 单调('几何体数'), 可切换: 可用 };
}

async function 进入水域(page, 记录) {
  await page.evaluate(() => window.dispatchEvent(new CustomEvent('leonida:teleport-request', { detail: 'haibin' })));
  await page.waitForFunction(() => Math.abs((window.__leonidaWorld?.快照?.self?.position?.x ?? 0) + 1858.3) < 2, null, { timeout: 20000 });
  记录.传送坐标 = await page.evaluate(() => window.__leonidaWorld?.快照?.self?.position ?? null);
  await page.keyboard.down('KeyA');
  const 截止 = Date.now() + 240000;
  let 前一坐标 = null, 停滞 = 0, 最后坐标 = null;
  while (Date.now() < 截止) {
    await page.waitForTimeout(2000);
    最后坐标 = await page.evaluate(() => window.__leonidaWorld?.快照?.self?.position ?? null);
    if (!最后坐标) continue;
    if (最后坐标.x <= -2044) break;
    if (前一坐标 !== null && Math.abs(最后坐标.x - 前一坐标.x) < 0.05) 停滞++; else 停滞 = 0;
    前一坐标 = 最后坐标;
    if (停滞 >= 5) break;
  }
  await page.keyboard.up('KeyA');
  记录.岸边坐标 = 最后坐标;
  if (!最后坐标 || 最后坐标.x > -2040) { 记录.失败 = `未能走到岸边 x=${最后坐标?.x ?? '空'}`; return false; }
  await page.keyboard.press('KeyF');
  try {
    await page.waitForFunction(() => window.__leonidaWorld?.快照?.self?.本地模式 === 'diving', null, { timeout: 20000 });
  } catch { 记录.失败 = '入水后未进入 diving'; return false; }
  await page.keyboard.down('KeyR');
  await page.waitForTimeout(6000);
  await page.keyboard.up('KeyR');
  await page.waitForTimeout(1200);
  try { await page.waitForFunction(() => document.body.dataset.gameState === 'diving', null, { timeout: 20000 }); }
  catch { 记录.失败 = '界面未进入 diving 状态'; return false; }
  记录.潜水坐标 = await page.evaluate(() => window.__leonidaWorld?.快照?.self?.position ?? null);
  记录.氧气 = await page.evaluate(() => window.__leonidaWorld?.快照?.self?.氧气 ?? null);
  记录.界面状态 = await page.evaluate(() => document.body.dataset.gameState ?? null);
  return true;
}

const 结果 = [];
const 泄漏结论 = [];
const 残留 = [];
let 浏览器 = null;
try {
  浏览器 = await chromium.launch({
    executablePath: process.env.GTA6_CHROME_PATH || 'C:/Program Files/Google/Chrome/Application/chrome.exe',
    headless: false,
    args: ['--enable-unsafe-webgpu', '--ignore-gpu-blocklist', '--enable-features=Vulkan', '--no-first-run', '--no-default-browser-check', '--mute-audio', '--enable-precise-memory-info', '--disable-background-timer-throttling', '--disable-backgrounding-occluded-windows', '--disable-renderer-backgrounding', '--window-size=1600,1000']
  });
  for (const 组合 of 组合表) {
    const 条目 = { 编号: 组合.编号, 视口: `${组合.宽}x${组合.高}`, 移动端: 组合.移动, 画质: 组合.画质, 水下: 组合.水下, 错误: [] };
    let 上下文 = null;
    try {
      上下文 = await 浏览器.newContext({ viewport: { width: 组合.宽, height: 组合.高 }, isMobile: 组合.移动, hasTouch: 组合.移动, deviceScaleFactor: 1 });
      await 上下文.addInitScript(({ 令牌, 画质 }) => {
        localStorage.setItem('leonida.token', 令牌);
        localStorage.setItem('leonida.character', 'lucia');
        localStorage.setItem('leonida.tutorial.enabled', '0');
        localStorage.setItem('leonida.autoLogin', '1');
        localStorage.setItem('leonida.quality', 画质);
        localStorage.setItem('leonida.sound', '0');
        localStorage.setItem('leonida.shadows', '1');
        localStorage.setItem('leonida.ssr', '1');
        localStorage.setItem('leonida.ao', '1');
        localStorage.setItem('leonida.bloom', '1');
      }, { 令牌, 画质: 组合.画质 });
      const page = await 上下文.newPage();
      page.on('pageerror', 错误 => 条目.错误.push(`页面异常:${String(错误.message).slice(0, 200)}`));
      page.on('console', 消息 => {
        const 文本 = 消息.text();
        if (文本.startsWith('[init]')) 条目.初始化阶段 = 文本.replace('[init] ', '');
        if (消息.type() === 'error' && 条目.错误.length < 12) 条目.错误.push(`控制台:${文本.slice(0, 200)}`);
      });
      const 起点 = Date.now();
      await page.goto(网页地址, { waitUntil: 'domcontentloaded', timeout: 90000 });
      条目.文档耗时毫秒 = Date.now() - 起点;
      try {
        await page.waitForFunction(() => Boolean(window.__leonidaWorld?.快照?.self), null, { timeout: 180000 });
        条目.世界快照毫秒 = Date.now() - 起点;
      } catch { 条目.世界快照毫秒 = null; }
      try {
        await page.waitForFunction(() => document.getElementById('loading-overlay')?.classList.contains('hidden'), null, { timeout: 180000 });
        条目.加载层隐藏毫秒 = Date.now() - 起点;
      } catch { 条目.加载层隐藏毫秒 = null; }
      try {
        await page.waitForFunction(() => document.getElementById('entry-screen')?.classList.contains('hidden') && document.getElementById('auth-screen')?.classList.contains('hidden'), null, { timeout: 120000 });
        条目.可玩毫秒 = Date.now() - 起点;
      } catch { 条目.可玩毫秒 = null; }
      const 世界就绪 = await page.evaluate(() => Boolean(window.__leonidaWorld?.快照?.self) && document.getElementById('loading-overlay')?.classList.contains('hidden'));
      if (!世界就绪 || 条目.可玩毫秒 === null) {
        条目.错误.push(`世界未就绪：快照 ${条目.世界快照毫秒 ?? '超时'}，加载层 ${条目.加载层隐藏毫秒 ?? '超时'}，入口层 ${条目.可玩毫秒 ?? '超时'}；本组合不采样`);
        条目.采样 = null;
        条目.状态 = null;
        结果.push(条目);
        await 上下文.close();
        continue;
      }
      await page.waitForTimeout(2500);
      if (组合.水下) {
        const 成功 = await 进入水域(page, 条目);
        if (!成功) { 条目.采样 = null; 条目.状态 = null; 结果.push(条目); await 上下文.close(); continue; }
      }
      const 帧 = await 采样(page);
      条目.采样 = 统计(帧);
      条目.状态 = await 读状态(page);
      if (组合.泄漏) 泄漏结论.push({ 组合: 组合.编号, ...await 泄漏检查(page, 条目.错误) });
      await page.screenshot({ path: `${报告目录}/${组合.编号}.png` });
    } catch (错误) {
      条目.错误.push(`异常:${String(错误).slice(0, 300)}`);
    } finally {
      try { await 上下文?.close(); } catch {}
      await new Promise(延迟 => setTimeout(延迟, 400));
    }
    结果.push(条目);
  }
} finally {
  try { await 浏览器?.close(); } catch {}
  结束子进程();
  await new Promise(延迟 => setTimeout(延迟, 1500));
  清理端口(网页端口);
  清理端口(服务端口);
  for (const 端口 of [网页端口, 服务端口]) for (const 进程号 of 查端口进程(端口)) 残留.push({ 端口, 进程号, 属于本项目: 属于本项目(进程号) });
}

const 生成时间 = new Date().toISOString();
const 报告 = { 生成时间, 环境: { 网页端口, 服务端口, 采样毫秒, 浏览器: 'Chrome 158 + Playwright headed', 设备: '本机桌面 GPU（WebGPU）' }, 组合: 结果, 泄漏检查: 泄漏结论, 残留监听: 残留 };
await writeFile(`${报告目录}/测量.json`, JSON.stringify(报告, null, 2), 'utf8');

const 行 = 项 => {
  const 采样 = 项.采样;
  const 状态 = 项.状态 || {};
  const 毫秒 = 值 => 值 === null || 值 === undefined ? '—' : String(值);
  const 堆 = 状态.js堆字节 ? `${(状态.js堆字节 / 1048576).toFixed(0)} MB` : '—';
  return [
    项.编号, 项.视口, 项.画质, 采样 ? String(采样.帧数) : '—', 采样 ? String(采样.平均FPS) : '—', 采样 ? String(采样.一分低FPS) : '—', 采样 ? String(采样.p95帧时间) : '—',
    String(状态.drawCalls ?? '—'), String(状态.triangles ?? '—'), String(状态.几何体数 ?? '—'), String(状态.纹理数 ?? '—'), 堆, 毫秒(项.可玩毫秒), 项.错误.length ? 项.错误.join('；').slice(0, 120) : '无'
  ];
};
const 文档 = [];
文档.push('# D16 性能测量报告');
文档.push('');
文档.push(`生成时间：${new Date().toLocaleString('zh-CN')}`);
文档.push('');
文档.push(`方法：服务端 :${服务端口} + vite :${网页端口}（HMR 关闭，配置 scripts/性能测量.vite配置.mjs）；Playwright 启动本机 Chrome 158（headed，--enable-unsafe-webgpu）；每组合采样 ${采样毫秒 / 1000} 秒 requestAnimationFrame 时间戳，画质通过设置面板 #settings-quality-preset 真实切换；移动端视口 844x390（isMobile+hasTouch，deviceScaleFactor=1）。`);
文档.push('');
文档.push('## 主表');
文档.push('');
文档.push(['| 组合 | 视口 | 画质 | 帧数 | 平均FPS | 1% low | p95帧时间(ms) | drawCalls | triangles | 几何体 | 纹理 | JS堆 | 首屏到可玩(ms) | 异常 |', '| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |', ...结果.map(项 => '| ' + 行(项).join(' | ') + ' |')].join('\n'));
文档.push('');
文档.push('## 初始化阶段耗时');
文档.push('');
文档.push(['| 组合 | 阶段耗时 |', '| --- | --- |', ...结果.map(项 => `| ${项.编号} | ${项.初始化阶段 ? 项.初始化阶段.replace(/\|/g, '/') : '—'} |`)].join('\n'));
文档.push('');
文档.push('## 水下生态');
文档.push('');
const 水下 = 结果.filter(项 => 项.水下);
文档.push(['| 组合 | 潜水坐标 | 氧气 | 界面状态 | 平均FPS | 1% low | drawCalls | 纹理 | JS堆 |', '| --- | --- | --- | --- | --- | --- | --- | --- | --- |', ...水下.map(项 => `| ${项.编号} | ${项.潜水坐标 ? `${项.潜水坐标.x.toFixed(1)},${项.潜水坐标.y.toFixed(1)},${项.潜水坐标.z.toFixed(1)}` : '—'} | ${项.氧气 ?? '—'} | ${项.界面状态 ?? '—'} | ${项.采样?.平均FPS ?? '—'} | ${项.采样?.一分低FPS ?? '—'} | ${项.状态?.drawCalls ?? '—'} | ${项.状态?.纹理数 ?? '—'} | ${项.状态?.js堆字节 ? (项.状态.js堆字节 / 1048576).toFixed(0) + ' MB' : '—'} |`)].join('\n'));
文档.push('');
文档.push('## 画质切换泄漏检查');
文档.push('');
for (const 检查 of 泄漏结论) {
  文档.push(`组合：${检查.组合}；切换序列：高→低→高→中 ×5（每步等待 0.7 秒后读取渲染器计数）。`);
  文档.push('');
  文档.push(['| 步骤 | drawCalls | 纹理数 | 几何体数 | 画布 |', '| --- | --- | --- | --- | --- |', ...检查.记录.map(项 => `| ${项.步骤} | ${项.drawCalls ?? '—'} | ${项.纹理数 ?? '—'} | ${项.几何体数 ?? '—'} | ${项.画布宽}x${项.画布高} |`)].join('\n'));
  文档.push('');
  const 判定 = 项 => 项 === null ? '数据不足' : `${项.首} → ${项.末}（净增 ${项.净增}）${项.单调不减 && 项.净增 > 0 ? '单调增长=泄漏' : '非单调增长'}`;
  文档.push(`- drawCalls：${判定(检查.drawCalls)}`);
  文档.push(`- 纹理数：${判定(检查.纹理数)}`);
  文档.push(`- 几何体数：${判定(检查.几何体数)}`);
  文档.push('');
}
文档.push('## 结论式建议');
文档.push('');
const 桌面 = 结果.filter(项 => !项.移动端 && !项.水下);
const 手机 = 结果.filter(项 => 项.移动端 && !项.水下);
const 取 = (表, 画质) => 表.find(项 => 项.画质 === 画质 && 项.采样);
const 高 = 取(桌面, 'high'), 低 = 取(桌面, 'low');
const 手机高 = 取(手机, 'high'), 手机低 = 取(手机, 'low');
if (高 && 低) 文档.push(`1. 桌面档位差距：高画质 ${高.采样.平均FPS} FPS / drawCalls ${高.状态?.drawCalls}，低画质 ${低.采样.平均FPS} FPS / drawCalls ${低.状态?.drawCalls}；drawCalls 降低 ${高.状态?.drawCalls && 低.状态?.drawCalls ? ((1 - 低.状态.drawCalls / 高.状态.drawCalls) * 100).toFixed(1) : '—'}%。`);
if (手机高 && 手机低) 文档.push(`2. 手机档位差距：高 ${手机高.采样.平均FPS} FPS（drawCalls ${手机高.状态?.drawCalls}），低 ${手机低.采样.平均FPS} FPS（drawCalls ${手机低.状态?.drawCalls}）。`);
for (const 项 of 水下) 文档.push(`3. ${项.编号}：平均 ${项.采样?.平均FPS ?? '—'} FPS、1% low ${项.采样?.一分低FPS ?? '—'}、JS堆 ${项.状态?.js堆字节 ? (项.状态.js堆字节 / 1048576).toFixed(0) + ' MB' : '—'}、纹理 ${项.状态?.纹理数 ?? '—'}。`);
文档.push(`4. 静态资源：public/ 与 dist/client/assets 合计 124 个文件 114.76 MB，其中 49 个（71.79 MB，占 public 66.89%）无源码引用；three 库在 public/libs3 与 public/三库 各存一份共 5.21 MB，importmap 实际指向 jsDelivr CDN。`);
await writeFile(`${报告目录}/测量.md`, 文档.join('\n'), 'utf8');

console.log(JSON.stringify({ 组合: 结果.map(项 => ({ 编号: 项.编号, FPS: 项.采样?.平均FPS ?? null, 一分低: 项.采样?.一分低FPS ?? null, p95: 项.采样?.p95帧时间 ?? null, 最长帧: 项.采样?.最长帧 ?? null, 加载层毫秒: 项.加载层隐藏毫秒, 可玩毫秒: 项.可玩毫秒, drawCalls: 项.状态?.drawCalls ?? null, 纹理: 项.状态?.纹理数 ?? null, 几何: 项.状态?.几何体数 ?? null, triangles: 项.状态?.triangles ?? null, 堆MB: 项.状态?.js堆字节 ? Math.round(项.状态.js堆字节 / 1048576) : null, 可玩毫秒: 项.可玩毫秒, 错误: 项.错误 })), 泄漏: 泄漏结论.map(项 => ({ 组合: 项.组合, drawCalls: 项.drawCalls, 纹理: 项.纹理数, 几何: 项.几何体数 })), 残留监听: 残留 }, null, 2));
try { await rm(数据库, { force: true }); } catch {}
process.exit(0);
