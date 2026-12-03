import { chromium } from 'playwright';
import { mkdir, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';
import { spawn } from 'node:child_process';
import { 清理旧临时配置目录, 杀残留取证浏览器 } from './浏览器收尸.mjs';
import { 确保端口可用 } from './浏览器守则.mjs';

清理旧临时配置目录();
const 标签 = process.argv[2] || '现在';
const 世界端口 = 8802;
const 页面端口 = 5212;
const 地址 = `http://127.0.0.1:${页面端口}/`;
const 输出 = resolve('临时文件/设置入口');
const 服务们 = [];
let 浏览器 = null;
process.env.GTA6_JWT_SECRET = process.env.GTA6_JWT_SECRET || 'local-development-secret-change-me-32-bytes-minimum';
const 引入 = createRequire(import.meta.url);
const { tsImport } = await import(pathToFileURL(引入.resolve('tsx/esm/api')).href);
const { 本地账号桥 } = await tsImport(pathToFileURL(resolve('server/persistence/账号桥接.ts')).href, import.meta.url);
const 票 = 本地账号桥().sign('11111111-1111-4111-8111-111111111111', 'LUCIA_E2E');

const 挂测点 = () => {
  const 音频 = globalThis.__game?.audioSystem;
  const 上下文 = 音频?.context;
  if (!上下文) return { 错: '没有音频上下文' };
  if (!globalThis.__测点) {
    const 分析 = 上下文.createAnalyser();
    分析.fftSize = 2048;
    const 流 = 上下文.createMediaStreamDestination();
    音频.master.connect(分析).connect(流);
    globalThis.__测点 = 分析;
  }
  return { 就绪: true, 上下文态: 上下文.state };
};

const 量正弦 = async 页 => 页.evaluate(async () => {
  const 音频 = globalThis.__game?.audioSystem;
  const 上下文 = 音频?.context;
  const 分析 = globalThis.__测点;
  if (!上下文 || !分析) return { 错: '测点缺失' };
  const 读 = async (组名, 毫秒) => {
    const 振荡 = 上下文.createOscillator();
    const 增 = 上下文.createGain();
    振荡.type = 'sine';
    振荡.frequency.value = 440;
    增.gain.value = 0.5;
    振荡.connect(增).connect(音频.分组(组名));
    振荡.start();
    const 缓冲 = new Float32Array(分析.fftSize);
    let 峰 = 0;
    const 起 = performance.now();
    while (performance.now() - 起 < 毫秒) {
      分析.getFloatTimeDomainData(缓冲);
      for (const 值 of 缓冲) 峰 = Math.max(峰, Math.abs(值));
      await new Promise(完 => setTimeout(完, 30));
    }
    振荡.stop();
    return Number(峰.toFixed(3));
  };
  return {
    事件峰值: await 读('事件', 700),
    环境峰值: await 读('环境', 700),
    引擎峰值: await 读('引擎', 700),
    对白峰值: await 读('对白', 700),
    音乐峰值: await 读('音乐', 700),
    事件增益: Number(音频.分组('事件').gain.value.toFixed(3)),
    对白增益: Number(音频.分组('对白').gain.value.toFixed(3)),
    音效开: 音频.音效开,
    存储: localStorage.getItem('leonida.sound'),
    勾选: Boolean(document.getElementById('settings-sound')?.checked)
  };
});

const 层与框 = async 页 => 页.evaluate(() => {
  const 层 = 元 => { const z = 元 ? getComputedStyle(元).zIndex : 'auto'; return z === 'auto' ? null : Number(z); };
  const 框 = 元 => { const r = 元?.getBoundingClientRect(); return r && r.width > 0 ? [Math.round(r.x), Math.round(r.y), Math.round(r.width), Math.round(r.height)] : null; };
  const 设置 = document.getElementById('settings-panel');
  const 飘 = document.getElementById('world-float-layer-top') || document.getElementById('world-float-layer');
  return {
    设置层: 层(设置),
    设置框: 框(设置),
    飘字层: 层(飘),
    飘字框: 框(飘),
    飘字文: 飘 ? (飘.textContent || '').trim().slice(0, 20) : null,
    通知层: 层(document.getElementById('hud-notice'))
  };
});

const 结果 = { 标签, 时间: new Date().toISOString() };

try {
  await mkdir(输出, { recursive: true });
  await 确保端口可用([世界端口, 页面端口]);
  const 环境 = { ...process.env, GTA6_ACCOUNT_MODE: 'local', GTA6_SQLITE_PATH: resolve('临时文件/设置入口/入口.sqlite'), GTA6_WORLD_PORT: String(世界端口), PORT: String(世界端口), FORCE_COLOR: '0' };
  for (const [端口, 参数] of [[世界端口, ['--import', 'tsx', 'server/网络/世界服务.ts']], [页面端口, ['node_modules/vite/bin/vite.js', '--port', String(页面端口), '--host', '127.0.0.1', '--strictPort']]]) 服务们.push({ 端口, 子: spawn(process.execPath, 参数, { stdio: 'ignore', env: 环境 }) });
  for (let 次 = 0; 次 < 120; 次++) { await new Promise(完 => setTimeout(完, 500)); try { if ((await fetch(地址, { signal: AbortSignal.timeout(1200) })).ok) break; } catch {} }
  浏览器 = await chromium.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: false, args: ['--enable-unsafe-webgpu', '--ignore-gpu-blocklist', '--enable-features=Vulkan', '--no-first-run', '--mute-audio', '--autoplay-policy=no-user-gesture-required'] });
  const 上下文 = await 浏览器.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1, locale: 'zh-CN' });
  await 上下文.addInitScript(({ 票值 }) => {
    localStorage.setItem('leonida.token', 票值);
    localStorage.setItem('leonida.character', 'lucia');
    localStorage.setItem('leonida.tutorial.enabled', '0');
    localStorage.setItem('leonida.language', 'zh-CN');
    localStorage.setItem('leonida.autoLogin', '1');
    localStorage.setItem('leonida.sound', '1');
    localStorage.setItem('nyc-sound', 'on');
  }, { 票值: 票 });
  const 页 = await 上下文.newPage();
  const 错误 = [];
  页.on('pageerror', 错 => 错误.push(`pageerror:${错.message}`));
  页.on('console', 消 => { if (消.type() === 'error' && !消.text().includes('WebSocket')) 错误.push(`console:${消.text().slice(0, 140)}`); });
  页.on('requestfailed', 请 => 错误.push(`reqfail:${请.url().slice(0, 120)}:${请.failure()?.errorText}`));
  await 页.goto(地址, { waitUntil: 'domcontentloaded', timeout: 40000 });
  await 页.waitForFunction(() => !!globalThis.__game?.renderer, null, { timeout: 120000 });
  await 页.evaluate(() => {
    const 世界 = globalThis.__leonidaWorld, 管理 = globalThis.__game?.controllerManager, 位置 = 世界?.快照?.self?.position;
    if (!世界 || !管理?.setMode || !管理?.teleportActiveTo || !位置) return;
    管理.setMode('person'); 管理.teleportActiveTo(Number(位置.x), Number(位置.z), 0);
    世界.已同步出生 = true; window.dispatchEvent(new Event('leonida:player-ready'));
  }).catch(() => {});
  await 页.waitForFunction(() => document.getElementById('entry-screen')?.classList.contains('hidden'), null, { timeout: 30000 }).catch(() => {});
  await 页.waitForTimeout(2500);
  await 页.mouse.click(700, 500);
  await 页.waitForFunction(() => globalThis.__game?.audioSystem?.context?.state === 'running', null, { timeout: 20000 }).catch(() => {});

  const 测点 = await 页.evaluate(挂测点);
  结果.测点 = 测点;

  await 页.keyboard.press('Escape');
  await 页.waitForTimeout(900);
  结果.设置打开 = await 页.evaluate(() => ({
    面板: document.getElementById('settings-panel')?.classList.contains('hidden') === false,
    选中: document.querySelector('.pause-tab[aria-selected="true"]')?.id ?? null
  }));

  结果.开态 = await 页.evaluate(挂测点).then(() => 量正弦(页));

  await 页.evaluate(() => document.getElementById('settings-sound')?.click());
  await 页.waitForTimeout(2500);
  结果.关态 = await 量正弦(页);
  结果.关态复测 = await 页.evaluate(async () => {
    const 音频 = globalThis.__game?.audioSystem;
    const 上下文 = 音频?.context;
    const 分析 = globalThis.__测点;
    const 读 = async (组名, 毫秒) => {
      const 振荡 = 上下文.createOscillator();
      const 增 = 上下文.createGain();
      振荡.frequency.value = 440; 增.gain.value = 0.5;
      振荡.connect(增).connect(音频.分组(组名));
      振荡.start();
      const 缓冲 = new Float32Array(分析.fftSize);
      let 峰 = 0;
      const 起 = performance.now();
      while (performance.now() - 起 < 毫秒) {
        分析.getFloatTimeDomainData(缓冲);
        for (const 值 of 缓冲) 峰 = Math.max(峰, Math.abs(值));
        await new Promise(完 => setTimeout(完, 30));
      }
      振荡.stop();
      return Number(峰.toFixed(3));
    };
    return { 事件第一次: await 读('事件', 700), 事件第二次: await 读('事件', 700), 事件第三次: await 读('事件', 700), 事件增益: Number(音频.分组('事件').gain.value.toFixed(3)), 音效开: 音频.音效开 };
  });

  await 页.evaluate(() => document.getElementById('settings-sound')?.click());
  await 页.waitForTimeout(1200);
  结果.再开态 = await 量正弦(页);

  结果.设置层 = await 页.evaluate(() => {
    const 设置 = document.getElementById('settings-panel');
    return { 层: Number(getComputedStyle(设置).zIndex), 框: (() => { const r = 设置.getBoundingClientRect(); return [Math.round(r.x), Math.round(r.y), Math.round(r.width), Math.round(r.height)]; })() };
  });
  const 前图 = await 页.screenshot({ clip: { x: 640, y: 420, width: 200, height: 120 } });
  await 页.evaluate(() => {
    const 抢劫 = globalThis.__game?.worldInteractions?.抢劫;
    抢劫?.显示事件观察?.({ 表现: { 观察键: '随机事件.救护车观察', 名称键: '随机事件.救护车' }, 事件: '救护车' });
  });
  await 页.waitForTimeout(900);
  const 后图 = await 页.screenshot({ clip: { x: 640, y: 420, width: 200, height: 120 } });
  结果.提示层 = await 层与框(页);
  结果.像素差 = await 页.evaluate(async ({ 甲, 乙 }) => {
    const 载 = 源 => new Promise((完, 败) => { const 图 = new Image(); 图.onload = () => 完(图); 图.onerror = 败; 图.src = 'data:image/png;base64,' + 源; });
    const [图甲, 图乙] = await Promise.all([载(甲), 载(乙)]);
    const 画 = document.createElement('canvas');
    画.width = 图甲.width; 画.height = 图甲.height;
    const 笔 = 画.getContext('2d');
    笔.drawImage(图甲, 0, 0);
    const 数甲 = 笔.getImageData(0, 0, 画.width, 画.height).data;
    笔.clearRect(0, 0, 画.width, 画.height);
    笔.drawImage(图乙, 0, 0);
    const 数乙 = 笔.getImageData(0, 0, 画.width, 画.height).data;
    let 差数 = 0;
    for (let i = 0; i < 数甲.length; i += 4) if (数甲[i] !== 数乙[i] || 数甲[i + 1] !== 数乙[i + 1] || 数甲[i + 2] !== 数乙[i + 2]) 差数 += 1;
    return { 像素差: 差数, 总像素: 画.width * 画.height };
  }, { 甲: 前图.toString('base64'), 乙: 后图.toString('base64') });
  await 页.screenshot({ path: resolve(输出, `${标签}-音效与提示.png`) });
  结果.截图 = resolve(输出, `${标签}-音效与提示.png`);
  结果.错误 = 错误.slice(0, 5);
  console.log(JSON.stringify(结果, null, 1));
} finally {
  if (浏览器) await 浏览器.close().catch(() => {});
  for (const { 子 } of 服务们) { try { 子.kill(); } catch {} }
  await new Promise(完 => setTimeout(完, 800));
  杀残留取证浏览器();
  try { await mkdir(输出, { recursive: true }); await writeFile(resolve(输出, `${标签}-音效与提示.json`), JSON.stringify(结果, null, 1)); } catch {}
}
