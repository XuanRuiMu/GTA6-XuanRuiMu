import { chromium } from 'playwright';
import { spawn, execSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';
import { resolve } from 'node:path';
import { mkdir, writeFile, rm } from 'node:fs/promises';
import { 杀残留取证浏览器, 清理旧临时配置目录 } from './浏览器收尸.mjs';

const 网页端口 = 5178;
const 服务端口 = 8790;
const 输出目录 = resolve(process.env.GTA6_OUT_DIR || '临时文件/性能/2026-12-07');
const 网页地址 = `http://127.0.0.1:${网页端口}/`;
const 数据库 = resolve(输出目录, '归因.sqlite');
const 档位 = process.env.GTA6_TIER || 'medium';
const 采样毫秒 = 10000;
const 机位 = { 名: '街道', x: 4, z: 480, 偏航: Math.PI, 俯仰: 0.05 };

process.env.GTA6_JWT_SECRET ||= 'local-development-secret-change-me-32-bytes-minimum';
const 密钥 = process.env.GTA6_JWT_SECRET;
const 引入 = createRequire(import.meta.url);
const { tsImport } = await import(pathToFileURL(引入.resolve('tsx/esm/api')).href);
const { 本地账号桥 } = await tsImport(pathToFileURL(resolve('server/persistence/账号桥接.ts')).href, import.meta.url);
const 令牌 = 本地账号桥().sign('11111111-1111-4111-8111-111111111111', 'LUCIA_TEST');

const 子进程 = [];
const 记 = (...内容) => console.log('[归因]', ...内容);

function 查端口进程(端口) {
  try {
    const 输出 = execSync(`netstat -ano | findstr ":${端口} .*LISTENING"`, { encoding: 'utf8', shell: 'cmd.exe' });
    return [...new Set(输出.split('\n').map(行 => 行.trim().split(/\s+/).pop()).filter(值 => /^\d+$/.test(值)))];
  } catch { return []; }
}

function 属于本项目(进程号) {
  try {
    const 命令行 = execSync(`powershell -NoProfile -Command "(Get-CimInstance Win32_Process -Filter 'ProcessId=${进程号}').CommandLine"`, { encoding: 'utf8', shell: 'cmd.exe' });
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
}

function 统计帧(帧) {
  if (!Array.isArray(帧) || 帧.length < 3) return null;
  const 间隔 = [];
  for (let 序 = 1; 序 < 帧.length; 序++) 间隔.push(帧[序] - 帧[序 - 1]);
  const 时长 = (帧[帧.length - 1] - 帧[0]) / 1000;
  const 排序 = [...间隔].sort((甲, 乙) => 甲 - 乙);
  const 分位 = 比例 => 排序[Math.min(排序.length - 1, Math.max(0, Math.ceil(比例 * 排序.length) - 1))];
  return { 帧数: 帧.length, 平均FPS: Number(((帧.length - 1) / 时长).toFixed(2)), p95帧时间: Number(分位(0.95).toFixed(2)) };
}

async function 采样(page, 毫秒) {
  await page.evaluate(时长 => {
    window.__采样 = { 帧: [], 结束: false };
    const 起点 = performance.now();
    const 步 = 时间 => {
      window.__采样.帧.push(时间);
      if (时间 - 起点 < 时长) requestAnimationFrame(步); else window.__采样.结束 = true;
    };
    requestAnimationFrame(步);
  }, 毫秒);
  await page.waitForFunction(() => window.__采样 && window.__采样.结束 === true, null, { timeout: 毫秒 + 60000 });
  return page.evaluate(() => window.__采样.帧);
}

const 开关表 = [
  { 名: '全开', 应用: () => {} },
  {
    名: '关云',
    应用: () => window.dispatchEvent(new CustomEvent('leonida:quality', { detail: { 档位: window.__game?.quality?.档位, 帧率上限: 0, 开关: { 阴影: true, 反射: true, 环境光遮蔽: true, 泛光: true, 云: false, 粒子: true, 植被: true }, 自适应: false, 缩放比例: 1 } }))
  },
  {
    名: '关植被',
    应用: () => window.dispatchEvent(new CustomEvent('leonida:quality', { detail: { 档位: window.__game?.quality?.档位, 帧率上限: 0, 开关: { 阴影: true, 反射: true, 环境光遮蔽: true, 泛光: true, 云: true, 粒子: true, 植被: false }, 自适应: false, 缩放比例: 1 } }))
  },
  {
    名: '关雨粒子',
    应用: () => window.dispatchEvent(new CustomEvent('leonida:quality', { detail: { 档位: window.__game?.quality?.档位, 帧率上限: 0, 开关: { 阴影: true, 反射: true, 环境光遮蔽: true, 泛光: true, 云: true, 粒子: false, 植被: true }, 自适应: false, 缩放比例: 1 } }))
  },
  { 名: '关涂鸦', 应用: () => { const 涂鸦 = window.__game?.街面涂鸦; if (涂鸦?.网格) 涂鸦.网格.visible = false; return Boolean(涂鸦?.网格); } },
  { 名: '关水面', 应用: () => { const 水 = window.__game?.水面; if (水?.网格) 水.网格.visible = false; return Boolean(水?.网格); } },
  {
    名: '关反射',
    应用: () => window.dispatchEvent(new CustomEvent('leonida:quality', { detail: { 档位: window.__game?.quality?.档位, 帧率上限: 0, 开关: { 阴影: true, 反射: false, 环境光遮蔽: true, 泛光: true, 云: true, 粒子: true, 植被: true }, 自适应: false, 缩放比例: 1 } }))
  },
  {
    名: '关环境光遮蔽',
    应用: () => window.dispatchEvent(new CustomEvent('leonida:quality', { detail: { 档位: window.__game?.quality?.档位, 帧率上限: 0, 开关: { 阴影: true, 反射: true, 环境光遮蔽: false, 泛光: true, 云: true, 粒子: true, 植被: true }, 自适应: false, 缩放比例: 1 } }))
  },
  {
    名: '全开-复测',
    应用: () => window.dispatchEvent(new CustomEvent('leonida:quality', { detail: { 档位: window.__game?.quality?.档位, 帧率上限: 0, 开关: { 阴影: true, 反射: true, 环境光遮蔽: true, 泛光: true, 云: true, 粒子: true, 植被: true }, 自适应: false, 缩放比例: 1 } }))
  }
];

await mkdir(输出目录, { recursive: true });
杀残留取证浏览器();
清理旧临时配置目录(0);
清理端口(网页端口);
清理端口(服务端口);
for (const 后缀 of ['', '-wal', '-shm']) { try { await rm(`${数据库}${后缀}`, { force: true }); } catch {} }

const 环境 = { ...process.env, PORT: String(服务端口), GTA6_ACCOUNT_MODE: 'local', GTA6_SQLITE_PATH: 数据库, GTA6_JWT_SECRET: 密钥, FORCE_COLOR: '0', GTA6_WORLD_PORT: String(服务端口) };
子进程.push(spawn(process.execPath, ['--import', 'tsx', 'server/网络/世界服务.ts'], { stdio: 'ignore', env: 环境 }));
子进程.push(spawn(process.execPath, ['node_modules/vite/bin/vite.js', '--config', 'scripts/性能测量.vite配置.mjs'], { stdio: 'ignore', env: 环境 }));

let 服务就绪 = false;
for (let 次 = 0; 次 < 160; 次++) {
  await new Promise(延迟 => setTimeout(延迟, 500));
  try { if ((await fetch(网页地址, { signal: AbortSignal.timeout(1500) })).ok) { 服务就绪 = true; break; } } catch {}
}
if (!服务就绪) { console.error('服务未就绪'); 结束子进程(); process.exit(1); }

const 结果 = { 生成时间: new Date().toISOString(), 档位, 机位: 机位.名, 项: [], 分组: null, 错误: [] };
let 浏览器 = null;

try {
  浏览器 = await chromium.launch({
    executablePath: process.env.GTA6_CHROME_PATH || 'C:/Program Files/Google/Chrome/Application/chrome.exe',
    headless: false,
    args: ['--enable-unsafe-webgpu', '--ignore-gpu-blocklist', '--enable-features=Vulkan', '--no-first-run', '--no-default-browser-check', '--mute-audio', '--enable-precise-memory-info', '--disable-background-timer-throttling', '--disable-backgrounding-occluded-windows', '--disable-renderer-backgrounding', '--window-size=1320,840']
  });
  const 上下文 = await 浏览器.newContext({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: 1 });
  await 上下文.addInitScript(({ 令牌值, 档 }) => {
    localStorage.setItem('leonida.token', 令牌值);
    localStorage.setItem('leonida.character', 'lucia');
    localStorage.setItem('leonida.tutorial.enabled', '0');
    localStorage.setItem('leonida.autoLogin', '1');
    localStorage.setItem('leonida.quality', 档);
    localStorage.setItem('leonida.adaptive', '0');
    localStorage.setItem('leonida.fps', '0');
    localStorage.setItem('leonida.render-scale', '1');
    localStorage.setItem('leonida.sound', '0');
  }, { 令牌值: 令牌, 档: 档位 });
  const page = await 上下文.newPage();
  page.on('pageerror', 错 => { if (结果.错误.length < 8) 结果.错误.push(`页面异常:${String(错.message).slice(0, 200)}`); });
  page.on('console', 消息 => { if (消息.type() === 'error' && 结果.错误.length < 8) 结果.错误.push(`控制台:${消息.text().slice(0, 240)}`); });
  await page.goto(网页地址, { waitUntil: 'domcontentloaded', timeout: 120000 });
  await page.waitForFunction(() => Boolean(window.__leonidaWorld?.快照?.self), null, { timeout: 180000 });
  await page.waitForTimeout(2500);
  await page.evaluate(() => {
    const 管理 = window.__game?.controllerManager;
    管理?.setMode?.('person');
    管理?.teleportActiveTo?.(4, 480, 0);
  });
  await page.waitForTimeout(2500);
  await page.evaluate(() => {
    const 相机 = window.__game?.cameraSystem;
    if (!相机) return;
    相机.相机偏航 = Math.PI;
    相机._偏航参照 = Math.PI;
    相机.orbitPitchOffset = 0.05;
  });
  await page.waitForTimeout(2500);

  结果.环境 = await page.evaluate(() => window.__game?.环境状态 ?? null);
  结果.阴影像素 = await page.evaluate(async () => {
    const 游戏 = window.__game;
    const 渲染器 = 游戏?.renderer;
    let 光 = null;
    游戏?.scene?.traverse(对象 => { if (!光 && 对象.isDirectionalLight && 对象.castShadow) 光 = 对象; });
    if (!渲染器 || !光) return { 失败: '无阴影光源' };
    const 取 = () => {
      const 画布 = document.querySelector('#canvas-container canvas');
      const 临 = document.createElement('canvas');
      临.width = 画布.width; 临.height = 画布.height;
      const 笔 = 临.getContext('2d', { willReadFrequently: true });
      笔.drawImage(画布, 0, 0);
      return 笔.getImageData(0, 0, 画布.width, 画布.height);
    };
    const 等帧 = (次 = 4) => new Promise(完成 => { let 余 = 次; const 步 = () => { if (--余 <= 0) 完成(); else requestAnimationFrame(步); }; requestAnimationFrame(步); });
    await 等帧();
    const 甲 = 取();
    const 原阴影 = 渲染器.shadowMap.enabled, 原投射 = 光.castShadow, 原强度 = 光.shadow.intensity;
    渲染器.shadowMap.enabled = false; 光.castShadow = false; 光.shadow.intensity = 0;
    await 等帧();
    const 乙 = 取();
    渲染器.shadowMap.enabled = 原阴影; 光.castShadow = 原投射; 光.shadow.intensity = 原强度;
    await 等帧();
    let 变 = 0;
    const 总 = 甲.width * 甲.height;
    for (let 序 = 0; 序 < 总; 序++) {
      const 亮 = (数, 基) => (0.2126 * 数[基] + 0.7152 * 数[基 + 1] + 0.0722 * 数[基 + 2]) / 255;
      if (亮(乙.data, 序 * 4) - 亮(甲.data, 序 * 4) > 0.015) 变++;
    }
    return { 阴影像素占比: Number((变 / 总).toFixed(4)) };
  });

  结果.分组 = await page.evaluate(() => {
    const 场景 = window.__game?.scene;
    if (!场景) return null;
    const 计 = new Map();
    let 网格总数 = 0, 实例总数 = 0;
    const 顶层名 = 对象 => {
      let 当前 = 对象;
      while (当前.parent && 当前.parent !== 场景) 当前 = 当前.parent;
      return 当前.name || 当前.type || '匿名';
    };
    场景.traverseVisible(对象 => {
      if (!(对象.isMesh || 对象.isPoints)) return;
      网格总数++;
      if (对象.isInstancedMesh) 实例总数++;
      const 名 = 顶层名(对象);
      计.set(名, (计.get(名) ?? 0) + 1);
    });
    const 排 = [...计.entries()].sort((甲, 乙) => 乙[1] - 甲[1]).slice(0, 15);
    return { 网格总数, 实例网格数: 实例总数, 顶层: 排 };
  });
  记('分组', JSON.stringify(结果.分组));

  for (const 项 of 开关表) {
    const 标记 = await page.evaluate(函数体 => {
      const 函数 = new Function(`return (${函数体})();`);
      return 函数();
    }, 项.应用.toString());
    await page.waitForTimeout(2500);
    const 帧 = await 采样(page, 采样毫秒);
    const 状态 = await page.evaluate(() => ({
      drawCalls: window.__game?.renderer?.info?.render?.calls ?? null,
      triangles: window.__game?.renderer?.info?.render?.triangles ?? null,
      纹理数: window.__game?.renderer?.info?.memory?.textures ?? null
    }));
    结果.项.push({ 名: 项.名, 标记: 标记 ?? null, ...统计帧(帧), ...状态 });
    记('项', 项.名, JSON.stringify(结果.项.at(-1)));
  }
} finally {
  try { await 浏览器?.close(); } catch {}
  结束子进程();
  await new Promise(延迟 => setTimeout(延迟, 1200));
  清理端口(网页端口);
  清理端口(服务端口);
  杀残留取证浏览器();
  清理旧临时配置目录(0);
}

await writeFile(resolve(输出目录, `归因-${档位}.json`), JSON.stringify(结果, null, 2), 'utf8');
console.log(JSON.stringify(结果.项, null, 2));
process.exit(0);
