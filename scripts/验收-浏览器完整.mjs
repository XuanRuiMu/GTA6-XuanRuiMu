import { chromium } from 'playwright';
import sharp from 'sharp';
import net from 'node:net';
import { createRequire } from 'node:module';
import { pathToFileURL, fileURLToPath } from 'node:url';
import { spawn, execSync } from 'node:child_process';
import { randomBytes, randomUUID } from 'node:crypto';
import { mkdir, writeFile, readFile, stat } from 'node:fs/promises';
import { existsSync, readFileSync, appendFileSync, rmSync, openSync, closeSync, writeFileSync } from 'node:fs';
import { resolve, join } from 'node:path';
import { 浏览器锁路径, 浏览器锁陈旧毫秒, 等待世界就绪, 唤醒帧循环 } from './实机环境.mjs';
import { 收尾清理 } from './浏览器守则.mjs';

const 项目根 = resolve(fileURLToPath(new URL('..', import.meta.url)));
const 输出目录 = join(项目根, '临时文件', '验收');
const 时戳 = (() => {
  const 现在 = new Date();
  const 补 = 值 => String(值).padStart(2, '0');
  return `${现在.getFullYear()}${补(现在.getMonth() + 1)}${补(现在.getDate())}-${补(现在.getHours())}${补(现在.getMinutes())}${补(现在.getSeconds())}`;
})();
const 数据目录 = join(输出目录, '数据', `浏览器-${时戳}`);
const 世界数据库 = join(数据目录, '世界.sqlite');
const 世界默认端口 = 8787;
const 移动毫秒 = Number(process.env.P_V_移动毫秒) > 0 ? Number(process.env.P_V_移动毫秒) : 90_000;
const 截图间隔毫秒 = 10_000;
const 截图排除半径毫秒 = 400;
const 预热毫秒 = 5000;
const 视口表 = [
  { 名称: '1280x720', 宽: 1280, 高: 720 },
  { 名称: '1920x1080', 宽: 1920, 高: 1080 }
];
const 阈值 = {
  平均FPS下限: 50,
  p1FPS下限: 30,
  控制台error上限: 0,
  黑屏均值上限: 8,
  白屏均值下限: 245,
  花屏标准差下限: 3,
  花屏唯一色下限: 32
};
const 色表 = new Uint8Array(1 << 24);
const 清理记录 = [];
const 进度日志 = join(输出目录, `进度-${时戳}.log`);
const 记进度 = 文本 => {
  try { appendFileSync(进度日志, `${new Date().toISOString()} ${文本}\n`); } catch {}
};

const 圆 = (值, 位 = 2) => (Number.isFinite(值) ? Number(值.toFixed(位)) : null);
const 睡眠 = 毫秒 => new Promise(完成 => setTimeout(完成, 毫秒));

async function 分析画面(缓冲) {
  const { data, info } = await sharp(缓冲).toColourspace('srgb').removeAlpha().raw().toBuffer({ resolveWithObject: true });
  const 像素数 = info.width * info.height;
  const 通道 = info.channels;
  色表.fill(0);
  let 和 = 0;
  let 方 = 0;
  let 唯一 = 0;
  let 暗 = 0;
  let 亮 = 0;
  for (let 序 = 0; 序 < 像素数; 序 += 1) {
    const 基 = 序 * 通道;
    const r = data[基];
    const g = data[基 + 1];
    const b = data[基 + 2];
    const 亮值 = 0.2126 * r + 0.7152 * g + 0.0722 * b;
    和 += 亮值;
    方 += 亮值 * 亮值;
    if (亮值 < 8) 暗 += 1;
    if (亮值 > 245) 亮 += 1;
    const 键 = (r << 16) | (g << 8) | b;
    if (色表[键] === 0) {
      色表[键] = 1;
      唯一 += 1;
    }
  }
  const 均值 = 和 / 像素数;
  const 标准差 = Math.sqrt(Math.max(0, 方 / 像素数 - 均值 * 均值));
  const 判定 = 均值 < 阈值.黑屏均值上限 ? '黑屏' : 均值 > 阈值.白屏均值下限 ? '白屏' : 标准差 < 阈值.花屏标准差下限 || 唯一 < 阈值.花屏唯一色下限 ? '花屏/异常' : '正常';
  return { 宽: info.width, 高: info.height, 均值: 圆(均值), 标准差: 圆(标准差), 唯一色: 唯一, 暗像素比例: 圆(暗 / 像素数, 4), 亮像素比例: 圆(亮 / 像素数, 4), 判定 };
}

function 分位(排序, 百分比) {
  if (!排序.length) return null;
  const 序 = Math.min(排序.length - 1, Math.max(0, Math.ceil((百分比 / 100) * 排序.length) - 1));
  return 排序[序];
}

function 统计帧(帧, 排除区间 = []) {
  const 间隔 = [];
  for (let 序 = 1; 序 < 帧.length; 序 += 1) {
    const 前 = 帧[序 - 1];
    const 后 = 帧[序];
    const 撞 = 排除区间.some(([起, 止]) => (前 >= 起 && 前 <= 止) || (后 >= 起 && 后 <= 止) || (前 < 起 && 后 > 止));
    if (!撞) 间隔.push(后 - 前);
  }
  if (间隔.length < 2) return { 帧数: 帧.length, 间隔数: 间隔.length, 平均FPS: null, p1FPS: null, p99FPS: null, 最小FPS: null, p1帧时间: null, p99帧时间: null, 最长帧: null, 掉帧数: null, 掉帧率: null, 采样秒: null };
  const 和 = 间隔.reduce((甲, 乙) => 甲 + 乙, 0);
  const 瞬时 = 间隔.map(毫秒 => 1000 / 毫秒);
  const 排序瞬时 = [...瞬时].sort((甲, 乙) => 甲 - 乙);
  const 排序间隔 = [...间隔].sort((甲, 乙) => 甲 - 乙);
  const 掉帧 = 间隔.filter(毫秒 => 毫秒 > 50);
  return {
    帧数: 帧.length,
    间隔数: 间隔.length,
    采样秒: 圆(和 / 1000),
    平均FPS: 圆(间隔.length / (和 / 1000)),
    p1FPS: 圆(分位(排序瞬时, 1)),
    p99FPS: 圆(分位(排序瞬时, 99)),
    最小FPS: 圆(Math.min(...瞬时)),
    p1帧时间: 圆(分位(排序间隔, 1)),
    p99帧时间: 圆(分位(排序间隔, 99)),
    最长帧: 圆(排序间隔[排序间隔.length - 1]),
    掉帧数: 掉帧.length,
    掉帧率: 圆(掉帧.length / 间隔.length, 4)
  };
}

function 统计长任务(列表, 排除区间 = []) {
  const 总 = 列表.reduce((甲, 乙) => 甲 + (Number(乙?.时长) || 0), 0);
  const 最长 = 列表.reduce((甲, 乙) => Math.max(甲, Number(乙?.时长) || 0), 0);
  const 剔除后 = 列表.filter(项 => !排除区间.some(([起, 止]) => Number(项?.开始) >= 起 && Number(项?.开始) <= 止));
  return {
    数量: 列表.length,
    总毫秒: 圆(总, 1),
    最长毫秒: 圆(最长, 1),
    剔除截图后数量: 剔除后.length,
    前十条: [...列表].sort((甲, 乙) => (Number(乙?.时长) || 0) - (Number(甲?.时长) || 0)).slice(0, 10).map(项 => ({ 开始: 圆(Number(项?.开始), 1), 时长: 圆(Number(项?.时长), 1) }))
  };
}

function 去重计数(列表, 字段) {
  const 表 = new Map();
  for (const 项 of 列表) {
    const 键 = String(项?.[字段] ?? '');
    const 已有 = 表.get(键);
    if (已有) 已有.次数 += 1;
    else 表.set(键, { 次数: 1, ...项 });
  }
  return [...表.values()].sort((甲, 乙) => 乙.次数 - 甲.次数);
}

function 读构建基址() {
  const 首页 = join(项目根, 'dist', 'client', 'index.html');
  if (!existsSync(首页)) throw new Error('dist/client/index.html 不存在，先 npm run build 再跑浏览器验收');
  const 文本 = readFileSync(首页, 'utf8');
  const 匹配 = 文本.match(/(?:src|href)="([^"]*?)\/assets\//);
  let 基址 = 匹配 ? 匹配[1] : '';
  if (基址 === '.') 基址 = '';
  if (基址 !== '' && !基址.startsWith('/')) 基址 = `/${基址}`;
  const 信息 = existsSync(首页) ? readFileSync(首页) : Buffer.alloc(0);
  return { 基址, 首页, 字节: 信息.length };
}

async function 选空闲端口(起始, 次数 = 20) {
  for (let 端口 = 起始; 端口 < 起始 + 次数; 端口 += 1) {
    const 可用 = await new Promise(完成 => {
      const 服务 = net.createServer();
      服务.once('error', () => 完成(false));
      服务.listen(端口, '127.0.0.1', () => 服务.close(() => 完成(true)));
    });
    if (可用) return 端口;
  }
  throw new Error(`端口 ${起始}-${起始 + 次数 - 1} 都不可用`);
}

async function 探活(地址, 毫秒 = 1500) {
  try {
    const 响应 = await fetch(地址, { signal: AbortSignal.timeout(毫秒) });
    const 文本 = await 响应.text().catch(() => '');
    return { ok: 响应.ok, 状态: 响应.status, 文本 };
  } catch (错误) {
    return { ok: false, 状态: 0, 文本: '', 错误: String(错误?.message ?? 错误) };
  }
}

function 读日志尾(路径, 行数 = 50) {
  try {
    return readFileSync(路径, 'utf8').split('\n').slice(-行数).join('\n');
  } catch {
    return '';
  }
}

function 挂日志(子进程, 日志路径) {
  子进程.stdout?.on('data', 块 => { try { appendFileSync(日志路径, 块); } catch {} });
  子进程.stderr?.on('data', 块 => { try { appendFileSync(日志路径, 块); } catch {} });
}

function 启动世界(端口, 密钥) {
  const 日志路径 = join(输出目录, `服务-世界-${时戳}.log`);
  const 环境 = {
    ...process.env,
    GTA6_ACCOUNT_MODE: 'local',
    GTA6_SQLITE_PATH: 世界数据库,
    GTA6_JWT_SECRET: 密钥,
    GTA6_AUTH_ORIGIN: 'http://127.0.0.1:9',
    GTA6_PREFIX: '',
    PORT: String(端口),
    GTA6_WORLD_PORT: String(端口),
    FORCE_COLOR: '0'
  };
  const 子进程 = spawn('npm', ['start'], { cwd: 项目根, env: 环境, shell: true, windowsHide: true, stdio: ['ignore', 'pipe', 'pipe'] });
  挂日志(子进程, 日志路径);
  return { 子进程, 日志路径 };
}

function 启动预览(端口, 世界端口, 基址) {
  const 日志路径 = join(输出目录, `服务-预览-${时戳}.log`);
  const 环境 = {
    ...process.env,
    GTA6_WORLD_PORT: String(世界端口),
    GTA6_PREFIX: 基址 === '' ? '' : 基址,
    GTA6_AUTH_ORIGIN: 'http://127.0.0.1:9',
    FORCE_COLOR: '0'
  };
  const 子进程 = spawn(process.execPath, [join(项目根, 'node_modules', 'vite', 'bin', 'vite.js'), 'preview', '--port', String(端口), '--strictPort', '--host', '127.0.0.1'], { cwd: 项目根, env: 环境, windowsHide: true, stdio: ['ignore', 'pipe', 'pipe'] });
  挂日志(子进程, 日志路径);
  return { 子进程, 日志路径 };
}

async function 等待世界(端口, 子进程, 日志路径, 毫秒 = 180_000) {
  const 截止 = Date.now() + 毫秒;
  while (Date.now() < 截止) {
    const 探 = await 探活(`http://127.0.0.1:${端口}/readyz`, 1200);
    if (探.ok) {
      try {
        return { ...JSON.parse(探.文本), 原始: 探.文本 };
      } catch {
        return { 原始: 探.文本 };
      }
    }
    if (子进程 && (子进程.exitCode !== null || 子进程.signalCode !== null)) throw new Error(`世界服务启动后退出（exit=${子进程.exitCode} signal=${子进程.signalCode}）\n${读日志尾(日志路径)}`);
    await 睡眠(500);
  }
  throw new Error(`世界服务 ${毫秒}ms 内未就绪\n${读日志尾(日志路径)}`);
}

async function 等待预览(地址, 子进程, 日志路径, 毫秒 = 90_000) {
  const 截止 = Date.now() + 毫秒;
  while (Date.now() < 截止) {
    const 探 = await 探活(地址, 1500);
    if (探.ok && 探.文本.includes('entry-screen')) return;
    if (子进程 && (子进程.exitCode !== null || 子进程.signalCode !== null)) throw new Error(`预览服务启动后退出（exit=${子进程.exitCode} signal=${子进程.signalCode}）\n${读日志尾(日志路径)}`);
    await 睡眠(500);
  }
  throw new Error(`预览服务 ${毫秒}ms 内未就绪\n${读日志尾(日志路径)}`);
}

async function 签票(密钥, 账号) {
  const 引入 = createRequire(import.meta.url);
  const jwt = 引入('jsonwebtoken');
  return jwt.sign({ sub: 账号, name: 'LUCIA_E2E', tokenType: 'access', qianFaHaoMiao: Date.now() }, 密钥, { algorithm: 'HS256', expiresIn: '25m', jwtid: randomUUID() });
}

function 进程还在(进程号) {
  if (!/^\d+$/.test(String(进程号))) return false;
  try {
    process.kill(Number(进程号), 0);
    return true;
  } catch (错误) {
    return 错误?.code === 'EPERM';
  }
}

function 锁已陈旧(内容) {
  if (内容 === null) return false;
  const [时刻文本, , 进程号] = 内容.trim().split('|');
  const 时刻 = Number(时刻文本);
  if (Number.isFinite(时刻) && Date.now() - 时刻 > 浏览器锁陈旧毫秒) return true;
  return !进程还在(进程号);
}

function 读锁() {
  try {
    return readFileSync(浏览器锁路径, 'utf8');
  } catch {
    return null;
  }
}

async function 获取一次锁(用途, 等待毫秒 = 180_000) {
  const 截止 = Date.now() + 等待毫秒;
  for (;;) {
    const 内容 = `${Date.now()}|${用途}|${process.pid}`;
    try {
      const 句柄 = openSync(浏览器锁路径, 'wx');
      writeFileSync(句柄, 内容);
      closeSync(句柄);
      return 内容;
    } catch (错误) {
      if (错误?.code !== 'EEXIST') throw 错误;
      const 现有 = 读锁();
      if (锁已陈旧(现有)) {
        try { rmSync(浏览器锁路径, { force: true }); } catch {}
        continue;
      }
      if (Date.now() > 截止) throw new Error(`浏览器锁被占用：${现有 ?? '无内容'}`);
      await 睡眠(2000);
    }
  }
}

async function 拿浏览器锁() {
  const 截止 = Date.now() + 25 * 60_000;
  let 尝试 = 0;
  for (;;) {
    尝试 += 1;
    try {
      const 内容 = await 获取一次锁('P-V 最终验收');
      console.log(`[锁] 第 ${尝试} 次获取成功`);
      return 内容;
    } catch (错误) {
      if (Date.now() > 截止) throw 错误;
      console.log(`[锁] 第 ${尝试} 次未获取：${String(错误?.message ?? 错误).slice(0, 300)}；30 秒后重试`);
      await 睡眠(30_000);
    }
  }
}

function 放浏览器锁(内容) {
  try {
    if (readFileSync(浏览器锁路径, 'utf8').trim() === 内容) rmSync(浏览器锁路径, { force: true });
  } catch {}
}

function 安装监听(页, 容器) {
  页.on('console', 消 => {
    const 类型 = 消.type();
    if (类型 !== 'error' && 类型 !== 'warning') return;
    const 位置 = 消.location();
    const 项 = { 类型, 文本: 消.text().slice(0, 800), 地址: String(位置?.url ?? '').slice(0, 300), 行: 位置?.lineNumber ?? null };
    if (类型 === 'error') 容器.错误.push(项);
    else 容器.警告.push(项);
  });
  页.on('pageerror', 错 => 容器.页面错误.push(String(错?.stack ?? 错?.message ?? 错).slice(0, 1500)));
  页.on('requestfailed', 请 => 容器.网络失败.push({ 类型: 'requestfailed', 地址: String(请.url()).slice(0, 400), 原因: String(请.failure()?.errorText ?? '') }));
  页.on('response', 响 => { if (响.status() >= 400) 容器.网络失败.push({ 类型: `http-${响.status()}`, 地址: String(响.url()).slice(0, 400), 原因: '' }); });
}

async function 取页面状态(页) {
  return 页.evaluate(() => {
    const 元素 = 编号 => document.getElementById(编号);
    const 可见 = 节点 => {
      if (!节点) return null;
      const 样式 = getComputedStyle(节点);
      const 框 = 节点.getBoundingClientRect();
      return { 存在: true, 隐藏类: 节点.classList.contains('hidden'), 显示: 样式.display, 可见性: 样式.visibility, 不透明度: 样式.opacity, 宽: Number(框.width.toFixed(2)), 高: Number(框.height.toFixed(2)), 可见: 样式.display !== 'none' && 样式.visibility !== 'hidden' && Number(样式.opacity) > 0 && 框.width > 0 && 框.height > 0 };
    };
    const 自 = window.__leonidaWorld?.快照?.self;
    const 实体 = window.__game?.controllerManager?.getActiveEntity?.();
    return {
      加载层: 元素('loading-overlay')?.className ?? null,
      入口层: 元素('entry-screen')?.className ?? null,
      认证层: 元素('auth-screen')?.className ?? null,
      阶段: 元素('loading-stage')?.textContent ?? '',
      进度: 元素('loading-progress')?.textContent ?? '',
      画布: 可见(document.querySelector('#canvas-container canvas')),
      玩家状态: 可见(元素('player-status')),
      小地图: 可见(元素('minimap-card')),
      金钱: { 文本: 元素('hud-money')?.textContent ?? '', 可见: 可见(元素('hud-money')) },
      资产行: 可见(元素('hud-assets')),
      资产现金: { 文本: document.querySelector('#hud-assets .hud-asset-cash .hud-asset-value')?.textContent ?? '', 可见: 可见(document.querySelector('#hud-assets .hud-asset-cash')) },
      资产银行: { 文本: document.querySelector('#hud-assets .hud-asset-bank .hud-asset-value')?.textContent ?? '', 可见: 可见(document.querySelector('#hud-assets .hud-asset-bank')) },
      状态文本: 元素('hud-status')?.textContent ?? '',
      玩家列表: 元素('hud-players')?.textContent ?? '',
      控制器: Boolean(window.__game?.controllerManager),
      室内: Boolean(window.__game?.室内),
      交通: Boolean(window.__game?.trafficSystem),
      世界: Boolean(window.__leonidaWorld),
      快照: Boolean(自),
      位置: 自?.position ? { x: 自.position.x, y: 自.position.y, z: 自.position.z } : null,
      实体位置: 实体?.position ? { x: 实体.position.x, y: 实体.position.y, z: 实体.position.z } : null,
      tick: window.__leonidaWorld?.快照?.tick ?? null,
      相机偏航: window.__game?.cameraSystem?.相机偏航 ?? null,
      指针锁定: Boolean(document.pointerLockElement),
      WebGL丢失: window.__验收WebGL丢失 ?? 0,
      WebGL恢复: window.__验收WebGL恢复 ?? 0,
      可见性: document.visibilityState,
      文本: document.body.innerText.slice(0, 400)
    };
  });
}

async function 取位置(页) {
  return 页.evaluate(() => {
    const 自 = window.__leonidaWorld?.快照?.self;
    const 实体 = window.__game?.controllerManager?.getActiveEntity?.();
    return {
      快照: 自?.position ? { x: 自.position.x, y: 自.position.y, z: 自.position.z } : null,
      实体: 实体?.position ? { x: 实体.position.x, y: 实体.position.y, z: 实体.position.z } : null,
      tick: window.__leonidaWorld?.快照?.tick ?? null
    };
  });
}

function 距离(甲, 乙) {
  if (!甲 || !乙) return null;
  return Math.hypot(甲.x - 乙.x, 甲.z - 乙.z);
}

async function 设键(页, 当前, 目标) {
  for (const 键 of 当前) if (!目标.includes(键)) await 页.keyboard.up(键);
  for (const 键 of 目标) if (!当前.includes(键)) await 页.keyboard.down(键);
}

async function 转向(页, 视口, 虚拟X, 虚拟Y, 方向, 方式) {
  const 横移 = 14 * 方向;
  if (方式 === 'pointerlock') {
    let 新X = 虚拟X + 横移;
    if (新X < 40 || 新X > 视口.宽 - 40) 新X = Math.round(视口.宽 / 2);
    await 页.mouse.move(新X, 虚拟Y, { steps: 1 });
    return { 虚拟X: 新X, 虚拟Y, 方式 };
  }
  const 中心X = Math.round(视口.宽 / 2);
  const 中心Y = Math.round(视口.高 / 2);
  await 页.mouse.move(中心X, 中心Y);
  await 页.mouse.down();
  await 页.mouse.move(中心X + 横移, 中心Y, { steps: 2 });
  await 页.mouse.up();
  return { 虚拟X: 中心X, 虚拟Y: 中心Y, 方式 };
}

async function 跑视口({ 名称, 宽, 高, 页面地址, 票, 世界端口, 预览端口, 基址 }) {
  const 容器 = { 错误: [], 警告: [], 页面错误: [], 网络失败: [] };
  const 结果 = { 名称, 视口: { 宽, 高, deviceScaleFactor: 1 }, 页面地址, 进门: null, 登录界面: null, 就绪: null, HUD: null, 移动: null, FPS: null, 画面: null, 错误: null, 判定: null };
  let 浏览器 = null;
  let 页 = null;
  try {
    浏览器 = await chromium.launch({
      executablePath: process.env.GTA6_CHROME_PATH || 'C:/Program Files/Google/Chrome/Application/chrome.exe',
      headless: false,
      args: [
        '--enable-unsafe-webgpu', '--ignore-gpu-blocklist', '--no-first-run', '--no-default-browser-check', '--mute-audio',
        '--window-position=0,0', `--window-size=${宽 + 40},${高 + 120}`, '--force-device-scale-factor=1',
        '--disable-backgrounding-occluded-windows', '--disable-background-timer-throttling', '--disable-renderer-backgrounding',
        '--disable-features=CalculateNativeWinOcclusion'
      ]
    });
    const 上下文 = await 浏览器.newContext({ viewport: { width: 宽, height: 高 }, deviceScaleFactor: 1, locale: 'zh-CN' });
    await 上下文.addInitScript(() => {
      window.__验收WebGL丢失 = 0;
      window.__验收WebGL恢复 = 0;
      window.addEventListener('webglcontextlost', () => { window.__验收WebGL丢失 += 1; }, true);
      window.addEventListener('webglcontextrestored', () => { window.__验收WebGL恢复 += 1; }, true);
      try {
        localStorage.setItem('leonida.character', 'lucia');
        localStorage.setItem('leonida.tutorial.enabled', '0');
        localStorage.setItem('leonida.sound', '0');
      } catch {}
    });
    页 = await 上下文.newPage();
    安装监听(页, 容器);
    结果.浏览器版本 = 浏览器.version();
    const 进门起 = Date.now();
    await 页.goto(页面地址, { waitUntil: 'domcontentloaded', timeout: 90_000 });
    await 页.waitForFunction(() => {
      const 入口 = document.getElementById('entry-screen');
      return Boolean(入口 && !入口.classList.contains('hidden') && getComputedStyle(入口).display !== 'none' && document.getElementById('entry-wechat'));
    }, null, { timeout: 60_000 });
    结果.进门 = { 可见: true, 毫秒: Date.now() - 进门起, 状态: await 取页面状态(页) };
    let 点击方式 = 'locator';
    try {
      await 页.locator('#entry-wechat').click({ timeout: 15_000 });
    } catch {
      点击方式 = 'evaluate';
      await 页.evaluate(() => document.getElementById('entry-wechat')?.click());
    }
    await 页.waitForFunction(() => {
      const 认证 = document.getElementById('auth-screen');
      const 输入 = document.getElementById('rz-login-tel');
      if (!认证 || !输入 || 认证.classList.contains('hidden')) return false;
      const 框 = 输入.getBoundingClientRect();
      return 框.width > 0 && 框.height > 0;
    }, null, { timeout: 30_000 });
    结果.登录界面 = { 可见: true, 点击方式, 状态: await 取页面状态(页) };
    await 页.evaluate(({ 票值 }) => {
      localStorage.setItem('leonida.token', 票值);
      localStorage.setItem('leonida.autoLogin', '1');
      localStorage.setItem('leonida.character', 'lucia');
      localStorage.setItem('leonida.tutorial.enabled', '0');
      localStorage.setItem('leonida.sound', '0');
    }, { 票值: 票 });
    await 页.reload({ waitUntil: 'domcontentloaded', timeout: 90_000 });
    const 就绪起 = Date.now();
    let 严格 = true;
    let 严格错误 = '';
    try {
      await 等待世界就绪(页, 90_000);
    } catch (错误) {
      严格 = false;
      严格错误 = String(错误?.message ?? 错误).slice(0, 600);
      await 页.waitForFunction(() => {
        const 加载 = document.getElementById('loading-overlay');
        const 入口 = document.getElementById('entry-screen');
        const 认证 = document.getElementById('auth-screen');
        const 位置 = window.__leonidaWorld?.快照?.self?.position;
        return Boolean(加载?.classList.contains('hidden') && 入口?.classList.contains('hidden') && 认证?.classList.contains('hidden') && document.querySelector('#canvas-container canvas') && 位置 && Number.isFinite(位置.x) && Number.isFinite(位置.z) && window.__game?.controllerManager);
      }, null, { timeout: 60_000 });
    }
    await 睡眠(2000);
    结果.就绪 = { 成功: true, 严格, 严格错误, 毫秒: Date.now() - 就绪起, 状态: await 取页面状态(页) };
    const 渲染器 = await 页.evaluate(() => {
      const 画布 = document.createElement('canvas');
      const 笔 = 画布.getContext('webgl2') || 画布.getContext('webgl');
      if (!笔) return null;
      const 扩展 = 笔.getExtension('WEBGL_debug_renderer_info');
      return 扩展 ? String(笔.getParameter(扩展.UNMASKED_RENDERER_WEBGL)) : String(笔.getParameter(笔.RENDERER));
    });
    结果.渲染器 = 渲染器;
    const 初始状态 = await 取页面状态(页);
    const HUD = {
      画布: Boolean(初始状态.画布?.可见),
      玩家状态: Boolean(初始状态.玩家状态?.可见),
      小地图: Boolean(初始状态.小地图?.可见),
      资产行: Boolean(初始状态.资产行?.可见),
      现金文本: 初始状态.资产现金?.文本 ?? '',
      银行文本: 初始状态.资产银行?.文本 ?? '',
      状态文本: 初始状态.状态文本,
      玩家列表: 初始状态.玩家列表,
      明细: { 画布: 初始状态.画布, 玩家状态: 初始状态.玩家状态, 小地图: 初始状态.小地图, 资产行: 初始状态.资产行, 资产现金: 初始状态.资产现金, 资产银行: 初始状态.资产银行 }
    };
    HUD.出现 = HUD.画布 && HUD.玩家状态 && HUD.小地图 && HUD.资产行;
    结果.HUD = HUD;
    await 唤醒帧循环(页, { 宽, 高 }, 20_000);
    const 指针锁定 = await 页.evaluate(() => Boolean(document.pointerLockElement));
    const 偏航起 = await 页.evaluate(() => window.__game?.cameraSystem?.相机偏航 ?? null);
    const 起点 = await 取位置(页);
    await 页.evaluate(({ 毫秒 }) => {
      window.__验收采样 = { 帧: [], 长任务: [], 结束: false, 起点: performance.now(), 可见性: document.visibilityState };
      const 步 = 时间 => {
        window.__验收采样.帧.push(时间);
        if (时间 - window.__验收采样.起点 < 毫秒) requestAnimationFrame(步);
        else window.__验收采样.结束 = true;
      };
      requestAnimationFrame(步);
      try {
        const 观察 = new PerformanceObserver(列表 => {
          for (const 项 of 列表.getEntries()) window.__验收采样.长任务.push({ 开始: 项.startTime, 时长: 项.duration });
        });
        观察.observe({ entryTypes: ['longtask'] });
        window.__验收采样.观察 = 观察;
      } catch (错误) {
        window.__验收采样.长任务不可用 = String(错误?.message ?? 错误);
      }
      document.addEventListener('visibilitychange', () => {
        window.__验收采样.可见性变化 = (window.__验收采样.可见性变化 ?? []).concat({ 时刻: performance.now(), 状态: document.visibilityState });
      });
    }, { 毫秒: 移动毫秒 });
    const 键组 = [['KeyW'], ['KeyW', 'KeyA'], ['KeyA'], ['KeyS'], ['KeyS', 'KeyD'], ['KeyD'], ['KeyW', 'KeyD'], ['KeyS', 'KeyA']];
    let 当前键 = [];
    let 键序 = 0;
    let 虚拟X = Math.round(宽 / 2);
    let 虚拟Y = Math.round(高 / 2);
    let 转向方式 = 指针锁定 ? 'pointerlock' : 'drag';
    const 轨迹 = [];
    const 截图们 = [];
    const 截图时刻 = [];
    let 最大位移 = 0;
    let 路径长度 = 0;
    let 上次位置 = 起点.快照;
    const 实际毫秒 = 移动毫秒;
    const 开始 = Date.now();
    let 下次换键 = 0;
    let 下次转向 = 0;
    let 下次位置 = 0;
    let 下次截图 = 0;
    try {
      while (Date.now() - 开始 < 移动毫秒) {
        const 现在 = Date.now();
        if (现在 >= 下次换键) {
          键序 += 1;
          const 目标 = 键组[键序 % 键组.length];
          await 设键(页, 当前键, 目标);
          当前键 = 目标;
          下次换键 = 现在 + 1500;
        }
        if (现在 >= 下次转向) {
          const 转向结果 = await 转向(页, { 宽, 高 }, 虚拟X, 虚拟Y, 键序 % 2 === 0 ? 1 : -1, 转向方式);
          虚拟X = 转向结果.虚拟X;
          虚拟Y = 转向结果.虚拟Y;
          转向方式 = 转向结果.方式;
          下次转向 = 现在 + 600;
        }
        if (现在 >= 下次位置) {
          const 位 = await 取位置(页);
          轨迹.push({ 时刻: 现在 - 开始, 快照: 位.快照, tick: 位.tick });
          if (位.快照 && 起点.快照) 最大位移 = Math.max(最大位移, 距离(位.快照, 起点.快照) ?? 0);
          if (位.快照 && 上次位置) 路径长度 += 距离(位.快照, 上次位置) ?? 0;
          if (位.快照) 上次位置 = 位.快照;
          下次位置 = 现在 + 5000;
        }
        if (现在 >= 下次截图) {
          const 时刻 = await 页.evaluate(() => performance.now());
          const 缓冲 = await 页.screenshot({ type: 'png' });
          const 分析 = await 分析画面(缓冲);
          截图们.push({ 序号: 截图们.length, 时刻: 圆(时刻, 1), ...分析, 缓冲 });
          截图时刻.push(时刻);
          下次截图 = 现在 + 截图间隔毫秒;
        }
        await 睡眠(100);
      }
    } finally {
      await 设键(页, 当前键, []).catch(() => {});
    }
    await 页.waitForFunction(() => window.__验收采样?.结束 === true, null, { timeout: 30_000 }).catch(() => {});
    const 采样 = await 页.evaluate(() => {
      try { window.__验收采样?.观察?.disconnect(); } catch {}
      return {
        帧: window.__验收采样?.帧 ?? [],
        长任务: window.__验收采样?.长任务 ?? [],
        起点: window.__验收采样?.起点 ?? null,
        结束: window.__验收采样?.结束 ?? false,
        可见性: window.__验收采样?.可见性 ?? null,
        可见性变化: window.__验收采样?.可见性变化 ?? [],
        长任务不可用: window.__验收采样?.长任务不可用 ?? null
      };
    });
    const 终点 = await 取位置(页);
    const 偏航止 = await 页.evaluate(() => window.__game?.cameraSystem?.相机偏航 ?? null);
    const 截图区间 = 截图时刻.map(时刻 => [时刻 - 截图排除半径毫秒, 时刻 + 截图排除半径毫秒]);
    const 全量 = 统计帧(采样.帧, []);
    const 稳定帧 = 采样.帧.filter(时刻 => 时刻 - 采样.帧[0] >= 预热毫秒);
    const 稳定段 = 统计帧(稳定帧, 截图区间);
    const 剔除截图 = 统计帧(采样.帧, 截图区间);
    const 采用 = 稳定段.间隔数 >= 30 ? 稳定段 : 剔除截图.间隔数 >= 30 ? 剔除截图 : 全量;
    const 长任务 = 统计长任务(采样.长任务, 截图区间);
    const 位移 = 距离(终点.快照, 起点.快照);
    const tick增量 = Number.isFinite(终点.tick) && Number.isFinite(起点.tick) ? 终点.tick - 起点.tick : null;
    const 转向变化 = Number.isFinite(偏航起) && Number.isFinite(偏航止) ? Math.abs(((偏航止 - 偏航起 + Math.PI * 3) % (Math.PI * 2)) - Math.PI) : null;
    结果.移动 = {
      时长毫秒: 实际毫秒,
      按键组: 键组,
      起点,
      终点,
      位移米: 圆(位移),
      最大位移米: 圆(最大位移),
      路径长度米: 圆(路径长度),
      tick增量,
      指针锁定: 指针锁定,
      鼠标转向方式: 转向方式,
      偏航起: 圆(偏航起, 4),
      偏航止: 圆(偏航止, 4),
      转向变化弧度: 圆(转向变化, 4),
      转向有效: 转向变化 !== null && 转向变化 > 0.05,
      轨迹: 轨迹.slice(0, 40)
    };
    const 保留序号 = new Set([0, Math.floor(截图们.length / 2), 截图们.length - 1]);
    const 画面结果 = [];
    for (const 截图 of 截图们) {
      const 需保留 = 保留序号.has(截图.序号) || 截图.判定 !== '正常';
      let 文件 = null;
      if (需保留) {
        const 角色 = 截图.序号 === 0 ? '首' : 截图.序号 === 截图们.length - 1 ? '末' : 截图.序号 === Math.floor(截图们.length / 2) ? '中' : `异常-${截图.序号}`;
        文件 = `临时文件/验收/浏览器-${名称}-${角色}.png`;
        await writeFile(join(输出目录, `浏览器-${名称}-${角色}.png`), 截图.缓冲);
      }
      const { 缓冲, ...其余 } = 截图;
      画面结果.push({ ...其余, 文件, 保留: 需保留 });
    }
    结果.画面 = 画面结果;
    const 错误 = {
      consoleError: 容器.错误.length,
      consoleWarning: 容器.警告.length,
      pageerror: 容器.页面错误.length,
      webglContextLost: await 页.evaluate(() => window.__验收WebGL丢失 ?? 0),
      webglContextRestored: await 页.evaluate(() => window.__验收WebGL恢复 ?? 0),
      网络失败: 容器.网络失败.length,
      错误去重: 去重计数(容器.错误, '文本').slice(0, 30),
      警告去重: 去重计数(容器.警告, '文本').slice(0, 30),
      页面错误: 容器.页面错误.slice(0, 20),
      网络失败明细: 容器.网络失败.slice(0, 40)
    };
    错误.网络错误数 = 容器.网络失败.filter(项 => 项.类型.startsWith('http-') || !/ERR_ABORTED/.test(项.原因)).length;
    错误.请求中止数 = 错误.网络失败 - 错误.网络错误数;
    错误.总数 = 错误.consoleError + 错误.pageerror + 错误.webglContextLost + 错误.网络错误数;
    结果.错误 = 错误;
    const 流程通过 = Boolean(结果.进门?.可见 && 结果.登录界面?.可见 && 结果.就绪?.成功);
    const HUD通过 = Boolean(HUD.出现);
    const 移动通过 = 最大位移 >= 3 && Number(tick增量) > 0;
    const FPS通过 = 采用.平均FPS !== null && 采用.平均FPS >= 阈值.平均FPS下限 && 采用.p1FPS !== null && 采用.p1FPS >= 阈值.p1FPS下限;
    const 画面通过 = 画面结果.every(项 => 项.判定 === '正常');
    const 错误通过 = 错误.总数 === 阈值.控制台error上限;
    const 失败项 = [];
    if (!流程通过) 失败项.push('进门/登录/进游戏流程未完成');
    if (!HUD通过) 失败项.push('HUD 未出现');
    if (!移动通过) 失败项.push(`坐标未有效变化（最大位移 ${圆(最大位移)} 米，tick 增量 ${tick增量}）`);
    if (!FPS通过) 失败项.push(`FPS 不达标（采用 ${采用.平均FPS}/${采用.p1FPS}，阈值 ${阈值.平均FPS下限}/${阈值.p1FPS下限}）`);
    if (!画面通过) 失败项.push(`存在异常画面（${画面结果.filter(项 => 项.判定 !== '正常').map(项 => `#${项.序号}:${项.判定}`).join('、')}）`);
    if (!错误通过) 失败项.push(`错误未清零（console ${错误.consoleError}、pageerror ${错误.pageerror}、WebGL 丢失 ${错误.webglContextLost}、网络 ${错误.网络错误数}）`);
    结果.FPS = { 全量, 稳定段, 剔除截图, 预热毫秒, 采用: 采用 === 稳定段 ? '预热后稳定段（剔除截图窗口）' : 采用 === 剔除截图 ? '全量剔除截图窗口' : '全量', 截图时刻, 长任务, 可见性: 采样.可见性, 可见性变化: 采样.可见性变化, 长任务不可用: 采样.长任务不可用 };
    结果.判定 = { 流程: 流程通过, HUD: HUD通过, 移动: 移动通过, FPS: FPS通过, 画面: 画面通过, 错误: 错误通过, 通过: 失败项.length === 0, 失败项 };
  } catch (错误) {
    结果.判定 = { 通过: false, 失败项: [`脚本异常：${String(错误?.stack ?? 错误).slice(0, 1200)}`] };
    清理记录.push(`${名称} 异常：${String(错误?.message ?? 错误).slice(0, 400)}`);
    if (页) {
      try {
        const 缓冲 = await 页.screenshot({ type: 'png' });
        const 分析 = await 分析画面(缓冲);
        结果.异常画面 = 分析;
        结果.异常截图 = `临时文件/验收/浏览器-${名称}-异常.png`;
        await writeFile(join(输出目录, `浏览器-${名称}-异常.png`), 缓冲);
        if (!结果.错误) 结果.错误 = { 错误去重: 去重计数(容器.错误, '文本').slice(0, 20), 网络失败明细: 容器.网络失败.slice(0, 20), consoleError: 容器.错误.length, consoleWarning: 容器.警告.length, pageerror: 容器.页面错误.length, 网络失败: 容器.网络失败.length };
      } catch {}
    }
  } finally {
    try { await 浏览器?.close(); } catch {}
  }
  return 结果;
}

const 结果 = {
  生成时间: new Date().toISOString(),
  脚本: 'scripts/验收-浏览器完整.mjs',
  项目根,
  阈值,
  视口: [],
  总体: null,
  清理: 清理记录
};

let 锁内容 = null;
let 世界子进程 = null;
let 预览子进程 = null;
let 世界端口 = null;
let 预览端口 = null;
let 世界日志 = null;
let 预览日志 = null;

try {
  await mkdir(输出目录, { recursive: true });
  await mkdir(数据目录, { recursive: true });
  记进度('启动');
  锁内容 = await 拿浏览器锁();
  记进度('锁已获取');
  const 构建 = 读构建基址();
  const 构建修改 = await stat(构建.首页);
  结果.构建 = { 基址: 构建.基址, 首页: 构建.首页, 字节: 构建.字节, 修改时间: 构建修改.mtime.toISOString() };
  记进度(`构建基址 ${构建.基址 || '/'}，产物 ${构建修改.mtime.toISOString()}`);
  const 已占8787 = await 探活(`http://127.0.0.1:${世界默认端口}/readyz`, 1200);
  const 端口8787空闲 = await (async () => {
    try {
      return (await 选空闲端口(世界默认端口, 1)) === 世界默认端口;
    } catch {
      return false;
    }
  })();
  结果.世界占用 = { 端口: 世界默认端口, 已占用: !端口8787空闲, readyz: 已占8787.ok ? 已占8787.文本.slice(0, 400) : null };
  世界端口 = 端口8787空闲 ? 世界默认端口 : await 选空闲端口(8790);
  const 世界密钥 = randomBytes(32).toString('hex');
  const 测试账号 = randomUUID();
  const 票 = await 签票(世界密钥, 测试账号);
  结果.测试账号 = 测试账号;
  const 世界 = 启动世界(世界端口, 世界密钥);
  世界子进程 = 世界.子进程;
  世界日志 = 世界.日志路径;
  const readyz = await 等待世界(世界端口, 世界子进程, 世界日志);
  结果.世界 = { 端口: 世界端口, 来源: 端口8787空闲 ? '自起（8787 空闲）' : '自起（8787 已占用，未复用）', readyz };
  记进度(`世界就绪 ${世界端口}`);
  预览端口 = await 选空闲端口(8788);
  const 预览 = 启动预览(预览端口, 世界端口, 构建.基址);
  预览子进程 = 预览.子进程;
  预览日志 = 预览.日志路径;
  const 路径前缀 = 构建.基址 === '' || 构建.基址 === '/' ? '' : 构建.基址;
  const 页面地址 = `http://127.0.0.1:${预览端口}${路径前缀}/`;
  结果.预览 = { 端口: 预览端口, 页面地址 };
  await 等待预览(页面地址, 预览子进程, 预览日志);
  记进度(`预览就绪 ${页面地址}`);
  for (const 视口 of 视口表) {
    console.log(`[视口] 开始 ${视口.名称}`);
    记进度(`视口 ${视口.名称} 开始`);
    const 视口结果 = await 跑视口({ ...视口, 页面地址, 票, 世界端口, 预览端口, 基址: 构建.基址 });
    结果.视口.push(视口结果);
    记进度(`视口 ${视口.名称} 结束 ${视口结果.判定?.通过 ? '通过' : '不通过'}`);
    console.log(`[视口] 结束 ${视口.名称} ${视口结果.判定?.通过 ? '通过' : '不通过'} ${JSON.stringify(视口结果.判定?.失败项 ?? [])}`);
  }
  const 失败视口 = 结果.视口.filter(项 => 项.判定?.通过 !== true);
  const 失败项 = 失败视口.flatMap(项 => (项.判定?.失败项 ?? []).map(原因 => `${项.名称}:${原因}`));
  结果.总体 = { 通过: 失败项.length === 0, 失败项, 视口数: 结果.视口.length };
} catch (错误) {
  结果.总体 = { 通过: false, 失败项: [`脚本异常：${String(错误?.stack ?? 错误).slice(0, 2000)}`] };
  清理记录.push(`脚本异常：${String(错误?.message ?? 错误).slice(0, 600)}`);
  if (世界日志) 结果.世界日志尾 = 读日志尾(世界日志, 60);
  if (预览日志) 结果.预览日志尾 = 读日志尾(预览日志, 60);
} finally {
  const 需清理端口 = [预览端口, 世界子进程 ? 世界端口 : null].filter(端口 => Number.isInteger(端口) && 端口 > 0);
  记进度('收尾清理');
  await 收尾清理({ 服务们: [世界子进程, 预览子进程].filter(Boolean), 端口们: 需清理端口, 记录: 清理记录 }).catch(错误 => 清理记录.push(`收尾清理异常：${错误?.message ?? 错误}`));
  if (锁内容) 放浏览器锁(锁内容);
}

const 通过 = 结果.总体?.通过 === true;
结果.摘要 = {
  结论: 通过 ? '通过' : '不通过',
  失败项: 结果.总体?.失败项 ?? [],
  视口: 结果.视口.map(项 => ({
    名称: 项.名称,
    FPS: 项.FPS ? { 口径: 项.FPS.采用, 平均: (项.FPS.采用.startsWith('预热后') ? 项.FPS.稳定段 : 项.FPS.采用 === '全量剔除截图窗口' ? 项.FPS.剔除截图 : 项.FPS.全量).平均FPS, p1: (项.FPS.采用.startsWith('预热后') ? 项.FPS.稳定段 : 项.FPS.采用 === '全量剔除截图窗口' ? 项.FPS.剔除截图 : 项.FPS.全量).p1FPS, p99: (项.FPS.采用.startsWith('预热后') ? 项.FPS.稳定段 : 项.FPS.采用 === '全量剔除截图窗口' ? 项.FPS.剔除截图 : 项.FPS.全量).p99FPS, 最小: (项.FPS.采用.startsWith('预热后') ? 项.FPS.稳定段 : 项.FPS.采用 === '全量剔除截图窗口' ? 项.FPS.剔除截图 : 项.FPS.全量).最小FPS, 最长帧: (项.FPS.采用.startsWith('预热后') ? 项.FPS.稳定段 : 项.FPS.采用 === '全量剔除截图窗口' ? 项.FPS.剔除截图 : 项.FPS.全量).最长帧, 掉帧数: (项.FPS.采用.startsWith('预热后') ? 项.FPS.稳定段 : 项.FPS.采用 === '全量剔除截图窗口' ? 项.FPS.剔除截图 : 项.FPS.全量).掉帧数, 长任务: 项.FPS.长任务?.数量 } : null,
    错误: 项.错误 ? { consoleError: 项.错误.consoleError, consoleWarning: 项.错误.consoleWarning, pageerror: 项.错误.pageerror, webglContextLost: 项.错误.webglContextLost, 网络错误数: 项.错误.网络错误数, 请求中止数: 项.错误.请求中止数, 网络失败: 项.错误.网络失败 } : null,
    画面: 项.画面?.map(帧 => ({ 序号: 帧.序号, 均值: 帧.均值, 标准差: 帧.标准差, 唯一色: 帧.唯一色, 判定: 帧.判定, 文件: 帧.文件 })),
    HUD: 项.HUD?.出现,
    移动: 项.移动 ? { 位移米: 项.移动.位移米, 最大位移米: 项.移动.最大位移米, tick增量: 项.移动.tick增量, 转向有效: 项.移动.转向有效, 指针锁定: 项.移动.指针锁定 } : null,
    通过: 项.判定?.通过,
    失败项: 项.判定?.失败项 ?? []
  })),
  清理: 清理记录
};
const 时间名 = `浏览器-${时戳}`;
await writeFile(join(输出目录, `${时间名}.json`), JSON.stringify(结果, null, 2), 'utf8');
const 行 = [
  `# 浏览器完整验收 ${时戳}`,
  '',
  `结论：**${通过 ? '通过' : '不通过'}**`,
  '',
  `判据：FPS 平均 ≥ ${阈值.平均FPS下限} 且 p1 ≥ ${阈值.p1FPS下限}（口径：丢弃前 ${预热毫秒 / 1000} 秒预热与每张截图前后 ${截图排除半径毫秒} 毫秒），console error/pageerror/WebGL 丢失/网络失败 = ${阈值.控制台error上限}；无黑屏/白屏/花屏帧；进门→登录→进游戏完成；HUD 出现；坐标变化。`,
  '',
  `页面：${结果.预览?.页面地址 ?? '未起'}；世界：${结果.世界?.端口 ?? '未起'}（${结果.世界?.来源 ?? '无'}）；构建基址：${结果.构建?.基址 ?? '无'}；Chrome：${结果.视口[0]?.浏览器版本 ?? '无'}；渲染器：${结果.视口[0]?.渲染器 ?? '无'}`,
  '',
  '| 视口 | 平均FPS | p1 | p99 | 最小 | 最长帧 | >50ms 帧 | 长任务 | error | warning | 画面 | HUD | 位移 | 判定 |',
  '| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |',
  ...结果.视口.map(项 => {
    const 采用 = 项.FPS ? (项.FPS.采用.startsWith('预热后') ? 项.FPS.稳定段 : 项.FPS.采用 === '全量剔除截图窗口' ? 项.FPS.剔除截图 : 项.FPS.全量) : null;
    const 画面异常 = (项.画面 ?? []).filter(帧 => 帧.判定 !== '正常');
    return `| ${项.名称} | ${采用?.平均FPS ?? '无'} | ${采用?.p1FPS ?? '无'} | ${采用?.p99FPS ?? '无'} | ${采用?.最小FPS ?? '无'} | ${采用?.最长帧 ?? '无'} | ${采用?.掉帧数 ?? '无'} | ${项.FPS?.长任务?.数量 ?? '无'} | ${项.错误?.consoleError ?? '无'} | ${项.错误?.consoleWarning ?? '无'} | ${画面异常.length ? 画面异常.map(帧 => `#${帧.序号}${帧.判定}`).join('、') : '正常'} | ${项.HUD?.出现 ? '出现' : '缺失'} | ${项.移动?.最大位移米 ?? '无'} 米 | ${项.判定?.通过 ? '通过' : '不通过'} |`;
  }),
  '',
  `失败项：${结果.总体?.失败项?.length ? 结果.总体.失败项.join('；') : '无'}`,
  '',
  `世界服务：${结果.世界 ? `${结果.世界.端口} / ${结果.世界.来源} / readyz=${JSON.stringify(结果.世界.readyz)}` : '未起'}`,
  '',
  `清理：${清理记录.length ? 清理记录.join('；') : '无'}`,
  '',
  '## 画面逐张',
  '',
  ...结果.视口.flatMap(项 => [
    `### ${项.名称}`,
    '',
    ...(项.画面?.length ? 项.画面.map(帧 => `- #${帧.序号} ${帧.判定}：均值 ${帧.均值}，标准差 ${帧.标准差}，唯一色 ${帧.唯一色}，暗 ${帧.暗像素比例}，亮 ${帧.亮像素比例}${帧.文件 ? `，文件 ${帧.文件}` : ''}`) : ['- 无']),
    ''
  ]),
  '## 错误去重',
  '',
  ...结果.视口.flatMap(项 => (项.错误?.错误去重?.length ? 项.错误.错误去重.map(错 => `- ${项.名称} ×${错.次数} ${错.文本.replace(/\n/g, ' ').slice(0, 300)}`) : [`- ${项.名称} 无`])),
  '',
  '## 警告去重',
  '',
  ...结果.视口.flatMap(项 => (项.错误?.警告去重?.length ? 项.错误.警告去重.map(错 => `- ${项.名称} ×${错.次数} ${错.文本.replace(/\n/g, ' ').slice(0, 300)}`) : [`- ${项.名称} 无`])),
  '',
  '## 网络失败',
  '',
  ...结果.视口.flatMap(项 => (项.错误?.网络失败明细?.length ? 项.错误.网络失败明细.map(错 => `- ${项.名称} ${错.类型} ${错.地址}`) : [`- ${项.名称} 无`]))
];
await writeFile(join(输出目录, `${时间名}.md`), 行.join('\n'), 'utf8');
console.log(JSON.stringify(结果.摘要, null, 2));
if (!通过) process.exitCode = 1;
