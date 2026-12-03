import { chromium } from 'playwright';
import { mkdir, writeFile } from 'node:fs/promises';
import { rmSync } from 'node:fs';
import { resolve } from 'node:path';
import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';
import { spawn } from 'node:child_process';
import { 清理旧临时配置目录, 杀残留取证浏览器 } from './浏览器收尸.mjs';
import { 确保端口可用 } from './浏览器守则.mjs';

清理旧临时配置目录();

const 标签 = process.argv[2] || '现在';
const 端口世界 = 8802;
const 端口页面 = 5191;
const 地址 = `http://127.0.0.1:${端口页面}/`;
const 输出目录 = resolve('临时文件/触屏布局');
const 服务进程 = [];
let 浏览器 = null;

process.env.GTA6_JWT_SECRET = process.env.GTA6_JWT_SECRET || 'local-development-secret-change-me-32-bytes-minimum';
const 引入 = createRequire(import.meta.url);
const { tsImport } = await import(pathToFileURL(引入.resolve('tsx/esm/api')).href);
const { 本地账号桥 } = await tsImport(pathToFileURL(resolve('server/persistence/账号桥接.ts')).href, import.meta.url);
const 票 = 本地账号桥().sign('11111111-1111-4111-8111-111111111111', 'LUCIA_E2E');

const 档位表 = [
  { 名称: '横屏844x390', 视口: { width: 844, height: 390 }, 全套: true },
  { 名称: '横屏1024x768', 视口: { width: 1024, height: 768 }, 全套: true },
  { 名称: '竖屏390x844', 视口: { width: 390, height: 844 }, 竖屏验收: true }
];

const 关键元素 = [
  ['玩家状态', '#player-status'],
  ['右键列', '#hud-top-stack'],
  ['小地图', '#minimap-card'],
  ['摇杆', '#touch-stick'],
  ['动作键组', '.touch-actions'],
  ['任务目标', '#objective-hud'],
  ['字幕', '#subtitle-line'],
  ['交互提示', '#interaction-hints'],
  ['视角提示', '#touch-hint-stack'],
  ['准星', '#aim-reticle']
];

const 元素表 = [
  ['玩家状态', '#player-status'],
  ['右上列', '#hud-top-stack'],
  ['金钱通缉', '#wanted-hud'],
  ['任务目标', '#objective-hud'],
  ['罗盘', '#compass-strip'],
  ['小地图', '#minimap-card'],
  ['雷达距离', '#minimap-distance'],
  ['地点牌', '#hud-location'],
  ['导航横幅', '#nav-banner'],
  ['提示栈', '#touch-hint-stack'],
  ['视角提示', '.touch-look-hint'],
  ['横屏提示', '#touch-rotate-tip'],
  ['摇杆说明', '.touch-caption'],
  ['摇杆', '#touch-stick'],
  ['动作键组', '.touch-actions'],
  ['交互提示', '#interaction-hints'],
  ['世界提示', '#world-hint'],
  ['商店状态', '#store-status'],
  ['经济提示', '#economy-hint'],
  ['搬运提示', '#hud-carry'],
  ['通知', '#hud-notice'],
  ['字幕', '#subtitle-line'],
  ['准星', '#aim-reticle'],
  ['游戏提示条', '#game-toast'],
  ['手机键', '#btn-phone'],
  ['世界动作键', '#world-action-touch'],
  ['玩法充能键', '#play-charge-touch'],
  ['跳跃键', '[data-touch-action="up"]'],
  ['下降键', '[data-touch-action="down"]']
];

async function 启动服务() {
  const 回收 = await 确保端口可用([端口世界, 端口页面]);
  for (const 项 of 回收.回收) console.log(`回收上一轮残留：端口 ${项.端口} PID ${项.进程号}（${项.进程名}）`);
  try {
    const 响应 = await fetch(地址, { signal: AbortSignal.timeout(1500) });
    if (响应.ok && (await 响应.text()).includes('GRAND THEFT AUTO VI')) return;
  } catch {}
  for (const 后缀 of ['', '-wal', '-shm']) { try { rmSync(resolve(`临时文件/触屏布局/布局.sqlite${后缀}`), { force: true }); } catch {} }
  const 环境 = { ...process.env, GTA6_ACCOUNT_MODE: 'local', GTA6_SQLITE_PATH: resolve('临时文件/触屏布局/布局.sqlite'), PORT: String(端口世界), GTA6_WORLD_PORT: String(端口世界), FORCE_COLOR: '0' };
  服务进程.push(spawn(process.execPath, ['--import', 'tsx', 'server/网络/世界服务.ts'], { stdio: 'ignore', env: 环境 }));
  服务进程.push(spawn(process.execPath, ['node_modules/vite/bin/vite.js', '--port', String(端口页面), '--host', '127.0.0.1', '--strictPort'], { stdio: 'ignore', env: 环境 }));
  for (let 次数 = 0; 次数 < 150; 次数++) {
    await new Promise(完成 => setTimeout(完成, 500));
    try {
      const 响应 = await fetch(地址, { signal: AbortSignal.timeout(1200) });
      if (响应.ok && (await 响应.text()).includes('GRAND THEFT AUTO VI')) return;
    } catch {}
  }
  throw new Error('服务启动失败');
}

const 量取脚本 = ({ 元素表 }) => {
  const 视口 = { 宽: innerWidth, 高: innerHeight };
  const 矩形 = (元) => {
    const 框 = 元.getBoundingClientRect();
    return { x: Math.round(框.x * 10) / 10, y: Math.round(框.y * 10) / 10, 宽: Math.round(框.width * 10) / 10, 高: Math.round(框.height * 10) / 10 };
  };
  const 可见 = (元) => {
    if (!元 || 元.closest('[hidden]')) return false;
    const 样式 = getComputedStyle(元);
    if (样式.display === 'none' || 样式.visibility === 'hidden' || Number(样式.opacity) < 0.05) return false;
    const 框 = 元.getBoundingClientRect();
    return 框.width > 0.5 && 框.height > 0.5;
  };
  const 元素 = [];
  for (const [名称, 选择器] of 元素表) {
    for (const 元 of document.querySelectorAll(选择器)) {
      if (!可见(元)) {
        元素.push({ 名称, 选择器, 可见: false, 矩形: null });
        continue;
      }
      元素.push({ 名称, 选择器, 可见: true, 矩形: 矩形(元), _元: 元 });
    }
  }
  const 重叠 = [];
  const 实项 = 元素.filter(项 => 项.可见);
  for (let 甲 = 0; 甲 < 实项.length; 甲++) {
    for (let 乙 = 甲 + 1; 乙 < 实项.length; 乙++) {
      const A = 实项[甲], B = 实项[乙];
      if (A._元.contains(B._元) || B._元.contains(A._元)) continue;
      const 宽 = Math.min(A.矩形.x + A.矩形.宽, B.矩形.x + B.矩形.宽) - Math.max(A.矩形.x, B.矩形.x);
      const 高 = Math.min(A.矩形.y + A.矩形.高, B.矩形.y + B.矩形.高) - Math.max(A.矩形.y, B.矩形.y);
      if (宽 <= 0 || 高 <= 0) continue;
      const 面积 = 宽 * 高;
      if (面积 <= 4) continue;
      重叠.push({ 甲: A.名称, 乙: B.名称, 面积: Math.round(面积 * 10) / 10, 宽: Math.round(宽 * 10) / 10, 高: Math.round(高 * 10) / 10, 甲框: A.矩形, 乙框: B.矩形 });
    }
  }
  const 摇杆 = document.getElementById('touch-stick');
  const 摇杆框 = 摇杆 && 可见(摇杆) ? 摇杆.getBoundingClientRect() : null;
  const 动作键 = [...document.querySelectorAll('.touch-action')].filter(可见);
  const 动作键框 = 动作键.map(键 => ({ 编号: 键.id || 键.getAttribute('data-touch-action') || '无名', 框: 键.getBoundingClientRect(), 元: 键 }));
  const 可点 = [...document.querySelectorAll('button, a[href], input, select, textarea, [tabindex], [role="button"]')].filter(元 => {
    if (!可见(元)) return false;
    const 样式 = getComputedStyle(元);
    return 样式.pointerEvents !== 'none';
  });
  const 相交 = (甲, 乙) => {
    const 宽 = Math.min(甲.right, 乙.right) - Math.max(甲.left, 乙.left);
    const 高 = Math.min(甲.bottom, 乙.bottom) - Math.max(甲.top, 乙.top);
    return 宽 > 0.5 && 高 > 0.5;
  };
  const 拇指区侵入 = [];
  const 检查区 = [['摇杆', 摇杆框, 摇杆], ...动作键框.map(项 => [项.编号, 项.框, 项.元])];
  for (const [区名, 区框, 区元] of 检查区) {
    if (!区框 || !区元) continue;
    for (const 元 of 可点) {
      if (元 === 区元 || 区元.contains(元) || 元.contains(区元)) continue;
      if (相交(区框, 元.getBoundingClientRect())) 拇指区侵入.push({ 区: 区名, 元素: 元.id || 元.className || 元.tagName, 矩形: 矩形(元) });
    }
  }
  const 圆心命中 = [];
  const 测中心 = (名称, 元) => {
    if (!元 || !可见(元)) { 圆心命中.push({ 名称, 结果: '不可见' }); return; }
    const 框 = 元.getBoundingClientRect();
    const cx = 框.left + 框.width / 2, cy = 框.top + 框.height / 2;
    const 界内 = cx >= 0 && cy >= 0 && cx <= innerWidth && cy <= innerHeight;
    const 命中元 = 界内 ? document.elementFromPoint(cx, cy) : null;
    const 命中 = 命中元 === 元 || (命中元 && 元.contains(命中元)) || (命中元 && 命中元.contains(元) && getComputedStyle(命中元).pointerEvents !== 'none');
    圆心命中.push({ 名称, 结果: 界内 && 命中 ? 'ok' : '失败', 中心: { x: Math.round(cx), y: Math.round(cy) }, 界内, 命中: 命中元 ? (命中元.id || 命中元.className || 命中元.tagName) : null });
  };
  测中心('摇杆', 摇杆);
  for (const 项 of 动作键框) 测中心(`动作键:${项.编号}`, 项.元);
  const 小地图 = document.getElementById('minimap-card');
  const 小地图画布 = document.getElementById('minimap-canvas');
  let 雷达像素 = null;
  if (小地图画布 && 小地图 && 可见(小地图)) {
    const 画 = document.createElement('canvas');
    画.width = 小地图画布.width;
    画.height = 小地图画布.height;
    const 笔 = 画.getContext('2d');
    笔.drawImage(小地图画布, 0, 0);
    const 数据 = 笔.getImageData(0, 0, 画.width, 画.height).data;
    let 总数 = 0, 红点 = 0, 白点 = 0;
    const 色集 = new Set();
    for (let 位 = 0; 位 < 数据.length; 位 += 4) {
      const 红 = 数据[位], 绿 = 数据[位 + 1], 蓝 = 数据[位 + 2], 甲 = 数据[位 + 3];
      总数++;
      if (甲 < 8) continue;
      色集.add(`${红 >> 3},${绿 >> 3},${蓝 >> 3}`);
      if (红 > 110 && 红 > 绿 + 35 && 红 > 蓝 + 35) 红点++;
      if (红 > 225 && 绿 > 225 && 蓝 > 225) 白点++;
    }
    雷达像素 = { 画布: { 宽: 画.width, 高: 画.height }, 非透明像素: 总数, 不同色数: 色集.size, 红点像素: 红点, 近白像素: 白点 };
  }
  return {
    雷达像素,
    视口,
    触屏类: document.body.classList.contains('touch-enabled'),
    粗指针: matchMedia('(pointer: coarse)').matches,
    竖屏: matchMedia('(orientation: portrait)').matches,
    右上列布局: document.getElementById('hud-top-stack') ? getComputedStyle(document.getElementById('hud-top-stack')).display : '(无)',
    小地图可见: !!小地图 && 可见(小地图),
    小地图尺寸: 小地图 ? 矩形(小地图) : null,
    元素: 元素.map((项) => {
      const 副本 = {};
      for (const 键 of Object.keys(项)) if (键 !== '_元') 副本[键] = 项[键];
      return 副本;
    }),
    重叠,
    拇指区侵入,
    圆心命中
  };
};

const 常显清单 = ['#objective-hud', '#compass-strip', '#subtitle-line', '#hud-location', '#nav-banner', '#minimap-distance', '#radar-mode', '#wanted-stars', '#hud-ammo', '#hud-police', '#wanted-quick', '#objective-reward'];
const 单显清单 = [
  ['世界提示', '#world-hint', 'flex'],
  ['通知', '#hud-notice', 'block'],
  ['游戏提示条', '#game-toast', 'block'],
  ['搬运提示', '#hud-carry', 'flex'],
  ['商店状态', '#store-status', 'block'],
  ['经济提示', '#economy-hint', 'block'],
  ['交互提示', '#interaction-hints', 'flex'],
  ['跳跃键', '[data-touch-action="up"]', 'flex'],
  ['世界动作键', '#world-action-touch', 'flex'],
  ['玩法充能键', '#play-charge-touch', 'flex']
];

const 常显脚本 = ({ 常显清单 }) => {
  const 样式 = document.createElement('style');
  样式.id = '__常显';
  const 显示值 = (选择器) => (选择器 === '#touch-rotate-tip' ? 'inline-flex' : (选择器 === '#minimap-distance' || 选择器 === '#radar-mode' || 选择器 === '#subtitle-line' ? 'block' : 'flex'));
  样式.textContent = 常显清单.map(选择器 => `${选择器} { display: ${显示值(选择器)} !important; }`).join('\n');
  document.head.appendChild(样式);
  const 星 = document.getElementById('wanted-stars');
  if (星 && !星.childElementCount) {
    for (let 次 = 0; 次 < 5; 次++) {
      const 图 = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
      图.setAttribute('class', 'wanted-star wanted-star-filled');
      图.setAttribute('viewBox', '0 0 24 24');
      星.appendChild(图);
    }
  }
  const 文案 = {
    'hud-money': '$48,250',
    'hud-ammo-mag': '12',
    'hud-ammo-reserve': '96',
    'hud-police-text': '通缉中',
    'minimap-distance': '132 m',
    'radar-mode-text': '步行',
    'objective-name': '任务：抢银行',
    'objective-line': '先到港口拿车，再沿高速去银行后门与卢西亚汇合',
    'objective-progress': '2 / 5',
    'objective-reward': '+$12,000',
    'subtitle-line': '卢西亚：别磨蹭，钱在等你。',
    'hud-location': 'VICE CITY / OCEAN DRIVE',
    'nav-maneuver': '右转进入海洋大道',
    'nav-distance': '300 米',
    'world-action-touch': '上车',
    'play-charge-touch': '蓄力',
    'world-hint-text': '按 E 开始打台球',
    'hud-notice': '通缉等级上升',
    'game-toast': '任务完成',
    'hud-carry-text': '手提箱',
    'store-status': '便利店营业时间 06:00 - 23:00',
    'economy-hint': '银行账户 $48,250',
    'interaction-text': '上车'
  };
  const 填一遍 = () => {
    for (const [编号, 文本] of Object.entries(文案)) {
      const 元 = document.getElementById(编号);
      if (元 && !元.querySelector('svg') && 元.textContent.trim() !== 文本) 元.textContent = 文本;
    }
  };
  填一遍();
  globalThis.__触屏填字 = setInterval(填一遍, 120);
  return true;
};

const 单显脚本 = ({ 选择器, 显示 }) => {
  let 样式 = document.getElementById('__单显');
  if (!样式) { 样式 = document.createElement('style'); 样式.id = '__单显'; document.head.appendChild(样式); }
  样式.textContent = 选择器 ? `${选择器} { display: ${显示} !important; }` : '';
  return true;
};

await mkdir(输出目录, { recursive: true });
const 结果 = { 标签, 时间: new Date().toISOString(), 档位: [] };
let 失败数 = 0;

try {
  await 启动服务();
  浏览器 = await chromium.launch({
    executablePath: process.env.GTA6_CHROME_PATH || 'C:/Program Files/Google/Chrome/Application/chrome.exe',
    headless: false,
    args: ['--enable-unsafe-webgpu', '--ignore-gpu-blocklist', '--no-first-run', '--mute-audio', '--use-angle=default']
  });
  for (const 档 of 档位表) {
    const 上下文 = await 浏览器.newContext({
      viewport: 档.视口,
      deviceScaleFactor: 2,
      hasTouch: true,
      isMobile: true,
      locale: 'zh-CN',
      userAgent: 'Mozilla/5.0 (Linux; Android 14; Pixel 7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0 Mobile Safari/537.36'
    });
    await 上下文.addInitScript(({ 票值 }) => {
      localStorage.setItem('leonida.token', 票值);
      localStorage.setItem('leonida.character', 'lucia');
      localStorage.setItem('leonida.tutorial.enabled', '0');
      localStorage.setItem('leonida.autoLogin', '1');
      localStorage.setItem('leonida.language', 'zh-CN');
    }, { 票值: 票 });
    const 页 = await 上下文.newPage();
    const 页面错误 = [];
    页.on('pageerror', 错 => 页面错误.push(错.message));
    页.on('console', 消息 => { if (消息.type() === 'error') 页面错误.push(`console:${消息.text()}`); });
    const 记录 = { 档位: 档.名称, 视口: 档.视口, 页面错误: [], 自然态: null, 全开态: null, 截图: [] };
    try {
      await 页.goto(地址, { waitUntil: 'domcontentloaded', timeout: 40000 });
      await 页.waitForFunction(() => document.getElementById('loading-overlay')?.classList.contains('hidden') && document.getElementById('entry-screen')?.classList.contains('hidden'), null, { timeout: 120000 });
      await 页.waitForFunction(() => {
        const 钱 = document.getElementById('hud-money')?.textContent ?? '';
        return document.querySelector('#canvas-container canvas') && 钱.trim() !== '' && 钱.trim() !== '$0';
      }, null, { timeout: 60000 }).catch(() => {});
      await 页.waitForTimeout(2500);
      await 页.click('#canvas-container canvas', { position: { x: 20, y: 20 } }).catch(() => {});
      await 页.waitForFunction(() => document.body.classList.contains('touch-enabled') && !document.getElementById('touch-controls')?.hidden, null, { timeout: 30000 });
      await 页.waitForTimeout(1500);
      const 自然图 = resolve(输出目录, `${标签}-${档.名称}-自然.png`);
      await 页.screenshot({ path: 自然图 });
      记录.截图.push(自然图);
      if (档.竖屏验收) {
        const 屏 = await 页.evaluate(({ 关键元素 }) => {
          const 卡 = document.getElementById('touch-portrait-gate');
          const 读数 = {};
          for (const [名称, 选择器] of 关键元素) {
            const 元 = document.querySelector(选择器);
            读数[名称] = 元 ? getComputedStyle(元).display : '(无)';
          }
          const 可见清单 = [];
          for (const 元 of document.querySelectorAll('body *')) {
            if (卡 && 卡.contains(元)) continue;
            const 样 = getComputedStyle(元);
            if (样.display === 'none' || 样.visibility === 'hidden' || Number(样.opacity) < 0.05) continue;
            const 框 = 元.getBoundingClientRect();
            const 宽 = Math.min(框.right, innerWidth) - Math.max(框.left, 0);
            const 高 = Math.min(框.bottom, innerHeight) - Math.max(框.top, 0);
            if (宽 * 高 <= 4) continue;
            可见清单.push({ 名: 元.id || 元.tagName.toLowerCase(), display: 样.display, visibility: 样.visibility, 面积: Math.round(宽 * 高) });
          }
          return {
            可见清单,
            闸门态: document.body.classList.contains('touch-portrait-gate'),
            卡片display: 卡 ? getComputedStyle(卡).display : '(无)',
            卡片矩形: 卡 ? (() => { const 框 = 卡.getBoundingClientRect(); return { 宽: Math.round(框.width), 高: Math.round(框.height) }; })() : null,
            视口: { 宽: innerWidth, 高: innerHeight },
            元素display: 读数
          };
        }, { 关键元素 });
        const 竖图 = resolve(输出目录, '交付-竖屏拦截卡.png');
        await 页.screenshot({ path: 竖图 });
        记录.截图.push(竖图);
        await 页.setViewportSize({ width: 844, height: 390 });
        await 页.waitForTimeout(1200);
        const 转横状态 = await 页.evaluate(() => ({
          闸门态: document.body.classList.contains('touch-portrait-gate'),
          卡片display: getComputedStyle(document.getElementById('touch-portrait-gate')).display
        }));
        const 转横图 = resolve(输出目录, '交付-竖屏转横屏.png');
        await 页.screenshot({ path: 转横图 });
        记录.截图.push(转横图);
        记录.旋转 = { 竖屏: 屏, 转横: 转横状态, 转横态: await 页.evaluate(量取脚本, { 元素表 }) };
        记录.自然态 = null;
        记录.全开态 = null;
        记录.单显态 = [];
      } else {
      记录.自然态 = await 页.evaluate(量取脚本, { 元素表 });
      await 页.evaluate(常显脚本, { 常显清单 });
      await 页.waitForTimeout(900);
      const 全开图 = resolve(输出目录, `${标签}-${档.名称}-常显.png`);
      await 页.screenshot({ path: 全开图 });
      记录.截图.push(全开图);
      记录.全开态 = await 页.evaluate(量取脚本, { 元素表 });
      记录.单显态 = [];
      for (const [名称, 选择器, 显示] of 单显清单) {
        await 页.evaluate(单显脚本, { 选择器, 显示 });
        await 页.waitForTimeout(300);
        记录.单显态.push({ 名称, 量: await 页.evaluate(量取脚本, { 元素表 }) });
      }
      await 页.evaluate(单显脚本, { 选择器: null, 显示: 'block' });
      }
      if (false) {
        await 页.evaluate(() => {
          document.getElementById('__常显')?.remove();
          document.getElementById('__单显')?.remove();
          clearInterval(globalThis.__触屏填字);
        });
        await 页.waitForTimeout(400);
        const 竖屏卡 = await 页.evaluate(() => {
          const 卡 = document.getElementById('touch-rotate-tip');
          return !!卡 && getComputedStyle(卡).display !== 'none';
        });
        const 竖屏图 = resolve(输出目录, '交付-竖屏390x844-提示卡.png');
        await 页.screenshot({ path: 竖屏图 });
        记录.截图.push(竖屏图);
        await 页.setViewportSize({ width: 844, height: 390 });
        await 页.waitForTimeout(900);
        const 转横态 = await 页.evaluate(量取脚本, { 元素表 });
        const 横屏卡 = await 页.evaluate(() => {
          const 卡 = document.getElementById('touch-rotate-tip');
          return !!卡 && getComputedStyle(卡).display !== 'none';
        });
        const 转横图 = resolve(输出目录, '交付-竖屏转横屏.png');
        await 页.screenshot({ path: 转横图 });
        记录.截图.push(转横图);
        await 页.setViewportSize({ width: 390, height: 844 });
        await 页.waitForTimeout(900);
        const 转回卡 = await 页.evaluate(() => {
          const 卡 = document.getElementById('touch-rotate-tip');
          return !!卡 && getComputedStyle(卡).display !== 'none';
        });
        const 转回图 = resolve(输出目录, '交付-转回竖屏.png');
        await 页.screenshot({ path: 转回图 });
        记录.截图.push(转回图);
        记录.旋转 = { 竖屏提示卡: 竖屏卡, 转横后提示卡: 横屏卡, 转回后提示卡: 转回卡, 转横态 };
      }
    } catch (错) {
      记录.失败 = String(错 && 错.message ? 错.message : 错);
      失败数++;
    }
    记录.页面错误 = 页面错误.slice(0, 12);
    结果.档位.push(记录);
    await 上下文.close();
  }
} finally {
  if (浏览器) await 浏览器.close().catch(() => {});
  for (const 子进程 of 服务进程) { try { 子进程.kill('SIGKILL'); } catch {} }
  const 残留 = 杀残留取证浏览器();
  结果.残留浏览器 = 残留;
  await writeFile(resolve(输出目录, `${标签}.json`), JSON.stringify(结果, null, 2), 'utf8');
  console.log(`结果：${resolve(输出目录, `${标签}.json`)}`);
  const 报一 = (标题, 数) => {
    console.log(`\n[${标题}] 视口 ${数.视口.宽}x${数.视口.高} 触屏=${数.触屏类} 竖屏=${数.竖屏} 右上列=${数.右上列布局} 小地图=${数.小地图可见 ? `${数.小地图尺寸.宽}x${数.小地图尺寸.高}@${数.小地图尺寸.x},${数.小地图尺寸.y}` : '不可见'}`);
    console.log(`  重叠 ${数.重叠.length} 对${数.重叠.length ? '：' + 数.重叠.map(项 => `${项.甲}×${项.乙} ${项.面积}px²`).join(' / ') : ''}`);
    console.log(`  拇指区侵入 ${数.拇指区侵入.length} 处${数.拇指区侵入.length ? '：' + 数.拇指区侵入.map(项 => `${项.区}←${项.元素}`).join(' / ') : ''}`);
    console.log(`  圆心命中：${数.圆心命中.map(项 => `${项.名称}=${项.结果}${项.结果 === 'ok' ? '' : JSON.stringify(项)}`).join(' ')}`);
    if (数.雷达像素) console.log(`  雷达像素：画布 ${数.雷达像素.画布.宽}x${数.雷达像素.画布.高} 非透明 ${数.雷达像素.非透明像素} 不同色 ${数.雷达像素.不同色数} 红点 ${数.雷达像素.红点像素} 近白 ${数.雷达像素.近白像素}`);
    console.log(`  可见元素：${数.元素.filter(项 => 项.可见).map(项 => `${项.名称}(${项.矩形.宽}x${项.矩形.高}@${项.矩形.x},${项.矩形.y})`).join(' ')}`);
  };
  const 判一 = (数) => {
    let 坏 = 0;
    if (数.重叠.length) 坏++;
    if (数.拇指区侵入.length) 坏++;
    if (数.圆心命中.some(项 => 项.结果 !== 'ok')) 坏++;
    if (!数.小地图可见) 坏++;
    return 坏;
  };
  for (const 档 of 结果.档位) {
    if (档.失败) { console.log(`\n[${档.档位}] 失败：${档.失败}`); 失败数++; continue; }
    if (档.旋转) {
      报一(`${档.档位} 转横后`, 档.旋转.转横态);
      失败数 += 判一(档.旋转.转横态);
      console.log(`\n[${档.档位} 竖屏拦截] 闸门=${档.旋转.竖屏.闸门态 ? '开' : '关'} 卡片 display=${档.旋转.竖屏.卡片display} 卡片 ${档.旋转.竖屏.卡片矩形?.宽}x${档.旋转.竖屏.卡片矩形?.高}`);
      console.log(`  关键元素 display：${Object.entries(档.旋转.竖屏.元素display).map(([名, 值]) => `${名}=${值}`).join(' ')}`);
      const 余下 = 档.旋转.竖屏.可见清单 ?? [];
      console.log(`  竖屏可见元素（除提示卡子树外，按面积降序）：${余下.length ? 余下.sort((甲, 乙) => 乙.面积 - 甲.面积).map(项 => `${项.名}[${项.display}/${项.visibility}] ${项.面积}px²`).join(' / ') : '无'}`);
      console.log(`  转横后：闸门=${档.旋转.转横.闸门态 ? '开' : '关'} 卡片 display=${档.旋转.转横.卡片display}`);
      const 漏显 = Object.entries(档.旋转.竖屏.元素display).filter(([, 值]) => 值 !== 'none');
      const 卡片满屏 = 档.旋转.竖屏.卡片矩形 && Math.abs(档.旋转.竖屏.卡片矩形.宽 - 档.旋转.竖屏.视口.宽) <= 1 && Math.abs(档.旋转.竖屏.卡片矩形.高 - 档.旋转.竖屏.视口.高) <= 1; if (!档.旋转.竖屏.闸门态 || 档.旋转.竖屏.卡片display !== 'grid' || !卡片满屏 || 漏显.length) { console.log(`  竖屏未拦住：${漏显.map(([名]) => 名).join(',') || '闸门未开'}`); 失败数++; }
      if (档.旋转.转横.闸门态 || 档.旋转.转横.卡片display !== 'none') { console.log('  转横后闸门没有撤销'); 失败数++; }
      continue;
    }
    for (const 态 of ['自然态', '全开态']) {
      const 数 = 档[态];
      if (!数) { console.log(`\n[${档.档位} ${态}] 未取到`); 失败数++; continue; }
      报一(`${档.档位} ${态}`, 数);
      失败数 += 判一(数);
    }
    for (const 项 of 档.单显态 ?? []) {
      报一(`${档.档位} 单显-${项.名称}`, 项.量);
      失败数 += 判一(项.量);
    }
    if (档.旋转) {
      const 旋 = 档.旋转;
      console.log(`\n[${档.档位} 旋转] 竖屏提示卡=${旋.竖屏提示卡} 转横后提示卡=${旋.转横后提示卡} 转回后提示卡=${旋.转回后提示卡} 转横后小地图=${旋.转横态.小地图可见 ? `${旋.转横态.小地图尺寸.宽}x${旋.转横态.小地图尺寸.高}` : '不可见'} 重叠=${旋.转横态.重叠.length}`);
      for (const 项 of 旋.转横态.重叠) console.log(`     ${项.甲}×${项.乙} ${项.面积}px²`);
      if (!旋.竖屏提示卡 || 旋.转横后提示卡 || !旋.转回后提示卡 || !旋.转横态.小地图可见 || 旋.转横态.重叠.length) 失败数++;
    }
    if (档.页面错误.length) { console.log(`  页面错误：${档.页面错误.join(' | ').slice(0, 600)}`); 失败数++; }
  }
  console.log(`\n残留浏览器清理：${结果.残留浏览器}`);
  console.log(`判定：${失败数 === 0 ? '通过' : `失败 ${失败数} 项`}`);
  if (失败数) process.exitCode = 1;
}
