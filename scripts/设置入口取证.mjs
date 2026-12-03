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
const 世界端口 = 8801;
const 页面端口 = 5211;
const 地址 = `http://127.0.0.1:${页面端口}/`;
const 输出目录 = resolve('临时文件/设置入口');
const 服务们 = [];
let 浏览器 = null;

process.env.GTA6_JWT_SECRET = process.env.GTA6_JWT_SECRET || 'local-development-secret-change-me-32-bytes-minimum';
const 引入 = createRequire(import.meta.url);
const { tsImport } = await import(pathToFileURL(引入.resolve('tsx/esm/api')).href);
const { 本地账号桥 } = await tsImport(pathToFileURL(resolve('server/persistence/账号桥接.ts')).href, import.meta.url);
const 票 = 本地账号桥().sign('11111111-1111-4111-8111-111111111111', 'LUCIA_E2E');

const 量设置 = () => {
  const 框 = 元 => { const r = 元.getBoundingClientRect(); return { x: Math.round(r.x), y: Math.round(r.y), 宽: Math.round(r.width), 高: Math.round(r.height) }; };
  const 可见 = 元 => Boolean(元) && getComputedStyle(元).display !== 'none' && getComputedStyle(元).visibility !== 'hidden' && 元.getBoundingClientRect().width > 0 && 元.getBoundingClientRect().height > 0;
  const 交叠 = (甲, 乙) => {
    const 宽 = Math.min(甲.x + 甲.宽, 乙.x + 乙.宽) - Math.max(甲.x, 乙.x);
    const 高 = Math.min(甲.y + 甲.高, 乙.y + 乙.高) - Math.max(甲.y, 乙.y);
    return 宽 > 0 && 高 > 0 ? 宽 * 高 : 0;
  };
  const 齿轮 = document.getElementById('设置齿轮');
  const 列 = document.getElementById('hud-top-stack');
  const 面板 = document.getElementById('pause-panel');
  const 齿轮框 = 可见(齿轮) ? 框(齿轮) : null;
  const 动作键们 = [...document.querySelectorAll('.touch-action')].filter(可见);
  const 动作框 = 动作键们.length === 0 ? null : (() => {
    const 框们 = 动作键们.map(框);
    const 左 = Math.min(...框们.map(项 => 项.x));
    const 上 = Math.min(...框们.map(项 => 项.y));
    const 右 = Math.max(...框们.map(项 => 项.x + 项.宽));
    const 下 = Math.max(...框们.map(项 => 项.y + 项.高));
    return { x: 左, y: 上, 宽: 右 - 左, 高: 下 - 上 };
  })();
  const 对象们 = [
    ['金钱通缉', document.getElementById('wanted-hud')],
    ['小地图', document.getElementById('minimap-card')],
    ['任务目标', document.getElementById('objective-hud')],
    ['玩家状态', document.getElementById('player-status')],
    ['摇杆', document.getElementById('touch-stick')]
  ];
  const 交叠表 = {};
  for (const [名, 元] of 对象们) 交叠表[名] = 齿轮框 && 可见(元) ? 交叠(齿轮框, 框(元)) : null;
  交叠表['动作键组'] = 齿轮框 && 动作框 ? 交叠(齿轮框, 动作框) : null;
  return {
    视口: `${innerWidth}x${innerHeight}`,
    游戏中: document.body.className,
    齿轮: 齿轮框,
    齿轮样式: 齿轮 ? { 层级: getComputedStyle(齿轮).zIndex, 圆角: getComputedStyle(齿轮).borderRadius, 边框: `${getComputedStyle(齿轮).borderTopWidth} ${getComputedStyle(齿轮).borderTopColor}`, 指针: getComputedStyle(齿轮).pointerEvents, 背景: getComputedStyle(齿轮).backgroundColor } : null,
    齿轮是列尾: Boolean(列 && 齿轮 && 列.lastElementChild === 齿轮),
    列子元素: 列 ? [...列.children].map(元 => 元.id || 元.className) : [],
    对象框: Object.fromEntries(对象们.map(([名, 元]) => { const r = 可见(元) ? 框(元) : null; return [名, r]; }).concat([['动作键组', 动作框]])),
    交叠: 交叠表,
    暂停面板: 面板 ? { display: getComputedStyle(面板).display, 隐藏类: 面板.classList.contains('hidden') } : null,
    选中页签: [...document.querySelectorAll('.pause-tab[aria-selected="true"]')].map(元 => 元.id),
    设置页可见: 可见(document.getElementById('settings-panel')),
    地址: location.href,
    历史长度: history.length
  };
};

async function 起服务() {
  const 回收 = await 确保端口可用([世界端口, 页面端口]);
  for (const 项 of 回收.回收) console.log(`回收本项目上一轮残留：端口 ${项.端口} PID ${项.进程号}（${项.进程名}）`);
  const 环境 = { ...process.env, GTA6_ACCOUNT_MODE: 'local', GTA6_SQLITE_PATH: resolve('临时文件/设置入口/入口.sqlite'), GTA6_WORLD_PORT: String(世界端口), PORT: String(世界端口), FORCE_COLOR: '0' };
  for (const [端口, 参数] of [[世界端口, ['--import', 'tsx', 'server/网络/世界服务.ts']], [页面端口, ['node_modules/vite/bin/vite.js', '--port', String(页面端口), '--host', '127.0.0.1', '--strictPort']]]) 服务们.push({ 端口, 子: spawn(process.execPath, 参数, { stdio: 'ignore', env: 环境 }) });
  for (let 次 = 0; 次 < 120; 次++) {
    await new Promise(完成 => setTimeout(完成, 500));
    try { const 响应 = await fetch(地址, { signal: AbortSignal.timeout(1200) }); if (响应.ok && (await 响应.text()).includes('GRAND THEFT AUTO VI')) return; } catch {}
  }
  throw new Error('页面服务 60 秒内没起来');
}

async function 进游戏(页) {
  await 页.waitForFunction(() => !!globalThis.__game?.renderer, null, { timeout: 120000 });
  const 进入 = await 页.waitForFunction(() => document.getElementById('entry-screen')?.classList.contains('hidden') && document.getElementById('loading-overlay')?.classList.contains('hidden') && !document.body.classList.contains('loading-game'), null, { timeout: 45000 }).then(() => true).catch(() => false);
  if (!进入) {
    await 页.evaluate(() => {
      const 世界 = globalThis.__leonidaWorld;
      const 管理 = globalThis.__game?.controllerManager;
      const 位置 = 世界?.快照?.self?.position;
      if (!世界 || !管理?.setMode || !管理?.teleportActiveTo || !位置) return;
      管理.setMode('person');
      管理.teleportActiveTo(Number(位置.x), Number(位置.z), 0);
      世界.已同步出生 = true;
      window.dispatchEvent(new Event('leonida:player-ready'));
    });
    await 页.waitForFunction(() => document.getElementById('entry-screen')?.classList.contains('hidden'), null, { timeout: 20000 });
  }
  await 页.waitForTimeout(1800);
  return 进入;
}

async function 建页(宽, 高, 触屏) {
  const 上下文 = await 浏览器.newContext({
    viewport: { width: 宽, height: 高 }, deviceScaleFactor: 触屏 ? 2 : 1, hasTouch: 触屏, isMobile: 触屏, locale: 'zh-CN',
    userAgent: 触屏 ? 'Mozilla/5.0 (Linux; Android 14; Pixel 7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0 Mobile Safari/537.36' : 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0 Safari/537.36'
  });
  await 上下文.addInitScript(({ 票值 }) => {
    localStorage.setItem('leonida.token', 票值);
    localStorage.setItem('leonida.character', 'lucia');
    localStorage.setItem('leonida.tutorial.enabled', '0');
    localStorage.setItem('leonida.language', 'zh-CN');
    localStorage.setItem('leonida.autoLogin', '1');
    localStorage.setItem('nyc-sound', '0');
  }, { 票值: 票 });
  const 页 = await 上下文.newPage();
  const 错误 = [];
  页.on('pageerror', 错 => 错误.push(`pageerror:${错.message}`));
  页.on('console', 消 => { if (消.type() === 'error' && !消.text().includes('WebSocket connection')) 错误.push(`console:${消.text().slice(0, 160)}`); });
  await 页.goto(地址, { waitUntil: 'domcontentloaded', timeout: 40000 });
  const 自动 = await 进游戏(页);
  if (触屏) await 页.waitForFunction(() => document.body.classList.contains('touch-enabled'), null, { timeout: 30000 }).catch(() => {});
  return { 上下文, 页, 错误, 自动进游戏: 自动 };
}

const 结果 = { 标签, 时间: new Date().toISOString(), 档位: [], 桌面: null, 竖屏: null };

try {
  await mkdir(输出目录, { recursive: true });
  await 起服务();
  浏览器 = await chromium.launch({
    executablePath: process.env.GTA6_CHROME_PATH || 'C:/Program Files/Google/Chrome/Application/chrome.exe',
    headless: false,
    args: ['--enable-unsafe-webgpu', '--ignore-gpu-blocklist', '--enable-features=Vulkan', '--no-first-run', '--no-default-browser-check', '--mute-audio', '--use-angle=default']
  });

  for (const 档 of [{ 名: '1440x900', 宽: 1440, 高: 900, 触屏: false }, { 名: '844x390', 宽: 844, 高: 390, 触屏: true }, { 名: '1024x768', 宽: 1024, 高: 768, 触屏: true }]) {
    const { 上下文, 页, 错误, 自动进游戏 } = await 建页(档.宽, 档.高, 档.触屏);
    const 量 = await 页.evaluate(量设置);
    const 图 = resolve(输出目录, `${标签}-${档.名}.png`);
    await 页.screenshot({ path: 图 });
    结果.档位.push({ 名: 档.名, 自动进游戏, 量, 截图: 图, 错误: 错误.slice(0, 5) });
    await 上下文.close().catch(() => {});
  }

  const 桌面 = await 建页(1280, 720, false);
  const 前 = await 桌面.页.evaluate(量设置);
  await 桌面.页.keyboard.press('Escape');
  await 桌面.页.waitForTimeout(900);
  const 一次 = await 桌面.页.evaluate(量设置);
  const 图一次 = resolve(输出目录, `${标签}-ESC一次.png`);
  await 桌面.页.screenshot({ path: 图一次 });
  await 桌面.页.keyboard.press('Escape');
  await 桌面.页.waitForTimeout(900);
  const 两次 = await 桌面.页.evaluate(量设置);
  const 图两次 = resolve(输出目录, `${标签}-ESC两次.png`);
  await 桌面.页.screenshot({ path: 图两次 });
  结果.桌面 = { 前, ESC一次: 一次, ESC两次: 两次, 截图: [图一次, 图两次], 错误: 桌面.错误.slice(0, 6) };
  await 桌面.上下文.close().catch(() => {});

  const 竖屏 = await 建页(844, 390, true);
  const 起点地址 = 竖屏.页.url();
  const 状态表 = [];
  const 抓 = async 名 => {
    const 量 = await 竖屏.页.evaluate(量设置).catch(错 => ({ 求值错: String(错).slice(0, 100) }));
    状态表.push({ 步: 名, 地址未变: 竖屏.页.url() === 起点地址, visibility: await 竖屏.页.evaluate(() => document.visibilityState).catch(() => '?'), 暂停面板: 量.暂停面板, 选中页签: 量.选中页签, 设置页可见: 量.设置页可见, 游戏中: 量.游戏中, 历史长度: 量.历史长度 });
  };
  await 抓('起点');
  await 竖屏.页.keyboard.press('Escape');
  await 竖屏.页.waitForTimeout(900);
  await 抓('ESC进设置');
  for (let 次 = 1; 次 <= 3; 次++) {
    await 竖屏.页.evaluate(() => history.back());
    await 竖屏.页.waitForTimeout(900);
    await 抓(`返回${次}`);
  }
  const 图竖 = resolve(输出目录, `${标签}-竖屏返回.png`);
  await 竖屏.页.screenshot({ path: 图竖 });
  结果.竖屏 = { 状态表, 截图: 图竖, 错误: 竖屏.错误.slice(0, 6) };
  await 竖屏.上下文.close().catch(() => {});

  console.log('结果已写入', resolve(输出目录, `${标签}.json`));
} finally {
  if (浏览器) await 浏览器.close().catch(() => {});
  for (const { 子 } of 服务们) { try { 子.kill(); } catch {} }
  await new Promise(完成 => setTimeout(完成, 800));
  杀残留取证浏览器();
  try { await mkdir(输出目录, { recursive: true }); await writeFile(resolve(输出目录, `${标签}.json`), JSON.stringify(结果, null, 2)); } catch {}
}
