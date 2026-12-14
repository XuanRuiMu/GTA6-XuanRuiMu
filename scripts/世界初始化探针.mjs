import { chromium } from 'playwright';
import { spawn, execSync } from 'node:child_process';
import { pathToFileURL } from 'node:url';
import { resolve } from 'node:path';
import { mkdir, writeFile } from 'node:fs/promises';
import { 启动实机环境, 读参数 } from './实机环境.mjs';

const 标签 = process.argv.find((项) => 项.startsWith('--标签='))?.split('=')[1] ?? '基线';
const 轮数 = 读参数('轮', 2);
const 世界端口 = 读参数('世界端口', 8791);
const 页面端口 = 读参数('页面端口', 5180);
const 输出目录 = resolve('临时文件/世界初始化');
const 剖面开 = process.argv.includes('--剖面');
const 两次开 = process.argv.includes('--两次');

const 采集脚本 = () => {
  const 记 = { 起: performance.now(), 事件: {}, 长任务: [], 请求: [], 错误: [], 帧: [] };
  window.__初始化测 = 记;
  const 标 = (名) => { if (!记.事件[名]) 记.事件[名] = performance.now(); };
  for (const 名 of ['leonida:authenticated', 'leonida:world-ready', 'leonida:world-failed', 'leonida:ready', 'leonida:online']) {
    window.addEventListener(名, () => 标(名));
  }
  new PerformanceObserver((列) => {
    for (const 项 of 列.getEntries()) 记.长任务.push({ 起: 项.startTime, 毫秒: Number(项.duration.toFixed(1)) });
  }).observe({ entryTypes: ['longtask'] });
  const 原fetch = window.fetch.bind(window);
  window.fetch = async (...参数) => {
    const 址 = String(参数[0]?.url ?? 参数[0] ?? '');
    if (!/\/api\//.test(址)) return 原fetch(...参数);
    const 始 = performance.now();
    try {
      const 响 = await 原fetch(...参数);
      记.请求.push({ 址: 址.replace(location.origin, '').slice(0, 120), 始, 止: performance.now(), 码: 响.status, 法: String(参数[1]?.method ?? 'GET') });
      return 响;
    } catch (错) {
      记.请求.push({ 址: 址.replace(location.origin, '').slice(0, 120), 始, 止: performance.now(), 码: -1, 法: String(参数[1]?.method ?? 'GET') });
      throw 错;
    }
  };
  const 原info = console.info.bind(console);
  console.info = (...参数) => {
    if (typeof 参数[0] === 'string' && 参数[0].includes('WORLD_START')) {
      if (!记.事件[`阶段:${参数[1]}`]) 记.事件[`阶段:${参数[1]}`] = performance.now();
    }
    原info(...参数);
  };
  window.addEventListener('error', (消) => 记.错误.push(String(消?.message ?? '').slice(0, 200)));
  window.addEventListener('unhandledrejection', (消) => 记.错误.push('rej:' + String(消?.reason?.message ?? 消?.reason ?? '').slice(0, 200)));
  记.管线 = [];
  try {
    const 原建 = GPUDevice.prototype.createRenderPipeline;
    GPUDevice.prototype.createRenderPipeline = function (描述) {
      const 始 = performance.now();
      try { return 原建.call(this, 描述); } finally {
        记.管线.push({ 名: String(描述?.label ?? '').slice(0, 60), 毫秒: Number((performance.now() - 始).toFixed(1)), 时刻: Number(始.toFixed(1)), 异步: false });
      }
    };
    const 原异步 = GPUDevice.prototype.createRenderPipelineAsync;
    GPUDevice.prototype.createRenderPipelineAsync = function (描述) {
      const 始 = performance.now();
      const 诺 = 原异步.call(this, 描述);
      诺.then(() => 记.管线.push({ 名: String(描述?.label ?? '').slice(0, 60), 毫秒: Number((performance.now() - 始).toFixed(1)), 时刻: Number(始.toFixed(1)), 异步: true }), () => {});
      return 诺;
    };
  } catch (错) { 记.错误.push('管线钩子失败'); }
  const 帧采样 = () => {
    let 上 = performance.now();
    const 走 = (现) => { 记.帧.push(Number((现 - 上).toFixed(1))); 上 = 现; if (记.帧.length < 4000) requestAnimationFrame(走); };
    requestAnimationFrame(走);
  };
  帧采样();
};

function 解析初始化行(文本) {
  const 表 = {};
  const 内容 = 文本.replace('[init]', '').trim();
  for (const 段 of 内容.split(',')) {
    const 匹配 = 段.trim().match(/^(\S+)\s+(\d+)ms$/);
    if (匹配) 表[匹配[1]] = Number(匹配[2]);
  }
  return 表;
}

const 结果 = { 标签, 轮: [], 错误: [] };

await mkdir(输出目录, { recursive: true });

for (let 序 = 0; 序 < 轮数; 序++) {
  let 环境 = null;
  const 本轮 = { 序号: 序 + 1, 初始化: null, 长任务: [], 请求: [], 帧: [], 就绪毫秒: null, 剖面: null };
  try {
    环境 = await 启动实机环境({
      世界端口,
      页面端口,
      数据目录: resolve(输出目录, '数据', `轮-${序 + 1}`),
      用途: '世界初始化提速',
      页面配置: ''
    });
    const 页 = 环境.页;
    const 初始化文本 = [];
    页.on('console', (消) => {
      const 文本 = 消.text();
      if (文本.includes('[init]')) 初始化文本.push(文本);
      if (消.type() === 'error') 结果.错误.push(文本.slice(0, 240));
    });
    await 页.addInitScript(采集脚本);
    let 剖面 = null;
    if (剖面开) {
      剖面 = await 页.context().newCDPSession(页);
      await 剖面.send('Profiler.enable');
      await 剖面.send('Profiler.setSamplingInterval', { interval: 200 });
      await 剖面.send('Profiler.start');
    }
    const 起 = Date.now();
    await 页.goto(环境.地址, { waitUntil: 'domcontentloaded', timeout: 90_000 });
    await 页.waitForFunction(() => Boolean(window.__初始化测?.事件['leonida:world-ready']), null, { timeout: 240_000, polling: 50 });
    本轮.就绪墙钟 = Date.now() - 起;
    await 页.waitForTimeout(1800);
    本轮.初始化 = 解析初始化行(初始化文本[0] ?? '');
    本轮.初始化行 = 初始化文本[0] ?? '';
    const 页内 = await 页.evaluate(() => {
      const 记 = window.__初始化测;
      const 基 = 记.事件['leonida:authenticated'] ?? 记.事件['阶段:客户端启动'] ?? 0;
      const 到 = (值) => (typeof 值 === 'number' ? Math.round((值 - 基) * 10) / 10 : null);
      return {
        事件: Object.fromEntries(Object.entries(记.事件).map(([名, 值]) => [名, 到(值)])),
        长任务: 记.长任务.map((项) => ({ 起: 到(项.起), 毫秒: 项.毫秒 })),
        请求: 记.请求.map((项) => ({ 址: 项.址, 起: 到(项.始), 毫秒: Math.round((项.止 - 项.始) * 10) / 10, 码: 项.码, 法: 项.法 })),
        帧: 记.帧,
        管线: 记.管线,
        错误: 记.错误
      };
    });
    本轮.事件 = 页内.事件;
    本轮.长任务 = 页内.长任务;
    本轮.请求 = 页内.请求;
    本轮.帧 = 页内.帧;
    本轮.页内错误 = 页内.错误;
    本轮.管线 = 页内.管线;
    await 页.screenshot({ path: resolve(输出目录, `截图-${标签}-${序 + 1}.png`) }).catch(() => {});
    本轮.诊断 = await 页.evaluate(() => {
      const 长 = globalThis.__GTA6长帧;
      const 预 = globalThis.__GTA6预编译;
      const 渲 = globalThis.__game?.renderer;
      let 网格 = 0; let 材质 = new Set(); let 实例 = 0; let 光 = 0;
      globalThis.__game?.scene?.traverse((对) => {
        if (对.isLight) 光++;
        if (!对.isMesh && !对.isLine && !对.isPoints) return;
        网格++;
        if (对.isInstancedMesh) 实例++;
        for (const 项 of (Array.isArray(对.material) ? 对.material : [对.material])) if (项) 材质.add(项.uuid);
      });
      const 帧表 = 长?.长帧表?.() ?? [];
      return {
        长帧: 帧表.map((项) => ({ 时刻: 项.时刻, 毫秒: 项.毫秒, 段: 项.段, 冷: 项.冷 })),
        长帧统计: 长?.统计?.() ?? null,
        预编译: 预?.统计 ?? null,
        首帧预热: globalThis.__GTA6首帧预热?.统计 ?? null,
        首帧预热待办: globalThis.__GTA6首帧预热?.待预热?.()?.length ?? null,
        绘制调用: 渲?.info?.render?.calls ?? null,
        绘制三角形: 渲?.info?.render?.triangles ?? null,
        预编译剩余: 预?.剩余?.()?.length ?? null,
        场景: { 网格, 实例, 材质数: 材质.size, 光 },
        渲染统计: globalThis.__game?.最近渲染统计 ?? null,
        程序数: 渲?.info?.programs?.length ?? null,
        管线数: 渲?.info?.render?.calls ?? null
      };
    });
    if (两次开) {
      const 二起 = Date.now();
      await 页.evaluate(() => { globalThis.__初始化测.事件['leonida:world-ready2'] = null; });
      await 页.reload({ waitUntil: 'domcontentloaded', timeout: 90_000 });
      await 页.waitForFunction(() => Boolean(window.__初始化测?.事件['leonida:world-ready']), null, { timeout: 240_000, polling: 50 });
      本轮.二次就绪墙钟 = Date.now() - 二起;
      const 二次 = await 页.evaluate(() => window.__初始化测.长任务.map((项) => ({ 起: Math.round(项.起), 毫秒: 项.毫秒 })));
      本轮.二次长任务 = 二次;
    }
    if (剖面) {
      const { profile } = await 剖面.send('Profiler.stop');
      const 剖面文件 = resolve(输出目录, `剖面-${标签}-${序 + 1}.json`);
      await writeFile(剖面文件, JSON.stringify(profile));
      本轮.剖面 = 剖面文件;
    }
  } catch (错) {
    本轮.失败 = String(错?.stack ?? 错?.message ?? 错).slice(0, 1200);
  } finally {
    try { await 环境?.关闭(); } catch {}
  }
  结果.轮.push(本轮);
  console.log(JSON.stringify({
    轮: 本轮.序号,
    初始化: 本轮.初始化,
    长任务数: 本轮.长任务?.length,
    最长任务: 本轮.长任务?.length ? Math.max(...本轮.长任务.map((项) => 项.毫秒)) : null,
    请求数: 本轮.请求?.length,
    设置请求: 本轮.请求?.filter((项) => 项.址.includes('settings')).length,
    失败: 本轮.失败 ?? null
  }, null, 1));
}

const 文件 = resolve(输出目录, `初始化-${标签}.json`);
await writeFile(文件, JSON.stringify(结果, null, 1));
try {
  execSync(`powershell -NoProfile -Command "Get-NetTCPConnection -LocalPort ${页面端口},${世界端口} -ErrorAction SilentlyContinue | Select-Object -ExpandProperty OwningProcess -Unique"`, { encoding: 'utf8' });
} catch {}
console.log(`结果 ${文件}`);
