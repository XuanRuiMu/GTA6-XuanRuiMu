import { chromium } from 'playwright';
import { mkdir, writeFile } from 'node:fs/promises';
import { existsSync, openSync, readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { randomUUID } from 'node:crypto';
import { execSync, spawn } from 'node:child_process';
import { createServer } from 'vite';
import { 发现注册表 } from '../shared/domain/潜水领域.ts';
import { 是水域坐标, 目的地注册表, 约束水域坐标 } from '../shared/domain/罪恶都市世界.ts';

const 要求 = createRequire(import.meta.url);
const { sign } = 要求('jsonwebtoken');
const 项目根 = process.cwd();
const 输出目录 = '临时文件/潜水发现';
const 服务端口 = 8788;
const 前端端口 = 5176;
const 页面地址 = `http://127.0.0.1:${前端端口}/`;
const 服务地址 = `http://127.0.0.1:${服务端口}`;
const 点数上限 = Number(process.env.GTA6_D08_点数 || 0) || 发现注册表.length;
const 跳过项 = new Set(String(process.env.GTA6_D08_跳过 || '').split(',').filter(Boolean));
const 浏览器路径 = process.env.GTA6_CHROME_PATH || 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const 等待 = 毫秒 => new Promise(解决 => setTimeout(解决, 毫秒));

function 读环境文件() {
  if (!existsSync('.env')) return {};
  const 变量 = {};
  for (const 行 of readFileSync('.env', 'utf8').split(/\r?\n/)) {
    const 匹配 = 行.match(/^\s*([A-Za-z_][A-Za-z0-9_]*)\s*=(.*)\s*$/);
    if (匹配 && !(匹配[1] in process.env)) 变量[匹配[1]] = 匹配[2].trim();
  }
  return 变量;
}

function 清理端口(端口列表) {
  for (const 端口 of 端口列表) {
    let 输出 = '';
    try { 输出 = execSync(`netstat -ano | findstr ":${端口} .*LISTENING"`, { encoding: 'utf8', shell: 'cmd.exe' }); } catch { continue; }
    const 进程号们 = [...new Set(输出.split('\n').map(行 => 行.trim().split(/\s+/).pop()).filter(进程号 => /^\d+$/.test(进程号)))];
    for (const 进程号 of 进程号们) {
      if (String(进程号) === String(process.pid)) continue;
      let 属于本项目 = false;
      try {
        const 命令行 = execSync(`powershell -NoProfile -Command "(Get-CimInstance Win32_Process -Filter 'ProcessId=${进程号}').CommandLine"`, { encoding: 'utf8' });
        属于本项目 = /GTA6内测版|世界服务|vite|潜水发现取证/i.test(命令行) && !/和我恋爱吧|lianaiba/i.test(命令行);
      } catch { 属于本项目 = false; }
      if (属于本项目) { try { execSync(`taskkill /PID ${进程号} /T /F`, { stdio: 'ignore', shell: 'cmd.exe' }); } catch {} }
    }
  }
}

async function 等待网页(毫秒) {
  const 截止 = Date.now() + 毫秒;
  while (Date.now() < 截止) {
    try {
      const 响应 = await fetch(页面地址, { signal: AbortSignal.timeout(1500) });
      if (响应.ok && (await 响应.text()).includes('GRAND THEFT AUTO VI')) return true;
    } catch {}
    await 等待(400);
  }
  return false;
}

async function 启动世界服务(环境) {
  const 日志句柄 = openSync(`${输出目录}/世界服务日志.txt`, 'w');
  const 子进程 = spawn(process.execPath, ['--import', 'tsx', 'server/网络/世界服务.ts'], { cwd: 项目根, env: 环境, stdio: ['ignore', 日志句柄, 日志句柄], windowsHide: true });
  const 截止 = Date.now() + 90000;
  while (Date.now() < 截止) {
    try { const 响应 = await fetch(`${服务地址}/readyz`, { signal: AbortSignal.timeout(1000) }); if (响应.ok) return 子进程; } catch {}
    await 等待(400);
  }
  throw new Error('世界服务未就绪');
}

function 造令牌(密钥, 编号, 名称) {
  return sign({ sub: 编号, name: 名称, tokenType: 'access', qianFaHaoMiao: Date.now() }, 密钥, { algorithm: 'HS256', expiresIn: '2h', jwtid: randomUUID() });
}

const 页面钩子 = () => {
  if (window.__潜水取证) return;
  window.__潜水取证 = { 速度上限: 52, 强制模式: null, 发送计数: 0, 发现上报: [] };
  const 打补丁 = setInterval(() => {
    const 世界 = window.__leonidaWorld;
    if (!世界 || typeof 世界.发送 !== 'function' || 世界.发送.__潜水补丁) return;
    const 原始 = 世界.发送.bind(世界);
    const 包装 = (类型, 载荷 = {}) => {
      window.__潜水取证.发送计数 += 1;
      let 消息 = 载荷;
      if (类型 === 'input') {
        const 模式 = window.__潜水取证.强制模式;
        if (模式 && 消息.vehicleMode === 'person') 消息 = { ...消息, vehicleMode: 模式 };
        if (消息.vehicleMode === 'swim' && Number(消息.speed || 0) < window.__潜水取证.速度上限) 消息 = { ...消息, speed: window.__潜水取证.速度上限 };
        if (消息.vehicleMode === 'diving' && Number(消息.speed || 0) < window.__潜水取证.速度上限) 消息 = { ...消息, speed: window.__潜水取证.速度上限 };
      }
      if (类型 === 'dive:discover') window.__潜水取证.发现上报.push(String(载荷.pointId));
      return 原始(类型, 消息);
    };
    包装.__潜水补丁 = true;
    世界.发送 = 包装;
    clearInterval(打补丁);
  }, 10);
};

async function 开户(浏览器, 账号, 视口, 移动) {
  const 上下文 = await 浏览器.newContext({ viewport: 视口, isMobile: 移动, hasTouch: 移动, deviceScaleFactor: 1 });
  await 上下文.addInitScript((数据) => {
    localStorage.setItem('leonida.token', 数据.令牌);
    localStorage.setItem('leonida.autoLogin', '1');
    localStorage.setItem('leonida.character', 'lucia');
    localStorage.setItem('leonida.quality', 'low');
    localStorage.setItem('leonida.fps', '0');
    localStorage.setItem('leonida.sound', '0');
    sessionStorage.setItem('leonida.token', 数据.令牌);
  }, { 令牌: 账号.令牌 });
  await 上下文.addInitScript(页面钩子);
  const 页 = await 上下文.newPage();
  const 控制台错误 = [];
  页.on('pageerror', 错误 => 控制台错误.push(String(错误.message).slice(0, 300)));
  页.on('console', 消息 => { if (消息.type() === 'error') 控制台错误.push(消息.text().slice(0, 300)); });
  const 记录 = { 快照: null, 事件: [], 拒绝: [], 上报: [] };
  页.on('websocket', 套接 => {
    套接.on('framereceived', 帧 => {
      let 数据;
      try { 数据 = JSON.parse(String(帧.payload)); } catch { return; }
      if (!数据 || typeof 数据 !== 'object') return;
      if (数据.type === 'snapshot' || 数据.type === 'welcome') { 记录.快照 = 数据; return; }
      if (数据.type === 'event') { if (记录.事件.length < 400) 记录.事件.push(数据); return; }
      if (数据.type === 'action:rejected') { if (记录.拒绝.length < 400) 记录.拒绝.push({ 代码: 数据.code, 动作: 数据.action, 时间: Date.now() }); }
    });
    套接.on('framesent', 帧 => {
      let 数据;
      try { 数据 = JSON.parse(String(帧.payload)); } catch { return; }
      if (数据?.type === 'dive:discover' && 记录.上报.length < 200) 记录.上报.push({ 编号: String(数据.pointId), 时间: Date.now() });
    });
  });
  await 页.goto(页面地址, { waitUntil: 'domcontentloaded', timeout: 60000 });
  const 截止 = Date.now() + 180000;
  let 就绪 = false;
  while (Date.now() < 截止) {
    const 状态 = await 页.evaluate(() => ({
      加载隐藏: document.getElementById('loading-overlay')?.classList.contains('hidden') === true,
      画布: !!document.querySelector('#canvas-container canvas'),
      自己: typeof window.__leonidaSelfId === 'string' && window.__leonidaSelfId.length > 0,
      快照: Array.isArray(window.__leonidaLatestPlayers)
    })).catch(() => null);
    if (状态?.加载隐藏 && 状态?.画布 && 状态?.自己) { 就绪 = true; break; }
    await 等待(1000);
  }
  if (!就绪) throw new Error(`页面未就绪:${JSON.stringify(控制台错误.slice(0, 3))}`);
  return { 上下文, 页, 记录, 控制台错误 };
}

function 自己(会话) {
  const 快照 = 会话.记录.快照;
  return 快照 && 快照.self ? 快照.self : null;
}

function 玩家表(会话) {
  const 快照 = 会话.记录.快照;
  return Array.isArray(快照?.players) ? 快照.players : [];
}

async function 发消息(会话, 类型, 载荷 = {}) {
  return 会话.页.evaluate(([类型, 载荷]) => { window.__leonidaWorld?.发送(类型, 载荷); return true; }, [类型, 载荷]);
}

async function 设键(会话, 键值) {
  await 会话.页.evaluate((键值) => {
    const 管理 = window.__game?.controllerManager;
    if (!管理) return;
    for (const 名字 of ['forward', 'backward', 'left', 'right', 'diveUp', 'diveDown']) 管理.keys[名字] = 键值[名字] === true;
  }, 键值);
}

async function 设速度(会话, 值) {
  await 会话.页.evaluate((值) => { if (window.__潜水取证) window.__潜水取证.速度上限 = 值; }, 值);
}

async function 等待模式(会话, 模式, 毫秒) {
  const 截止 = Date.now() + 毫秒;
  while (Date.now() < 截止) {
    const 状态 = 自己(会话);
    if (状态?.本地模式 === 模式) return 状态;
    await 等待(100);
  }
  return null;
}

async function 入水(会话, 目的地, 记录) {
  await 发消息(会话, 'world:teleport', { destination: 目的地.id });
  await 等待(300);
  await 设键(会话, {});
  await 设速度(会话, 52);
  await 会话.页.evaluate(() => { window.__潜水取证.强制模式 = 'swim'; });
  const 成 = await 等待模式(会话, 'swim', 6000);
  await 会话.页.evaluate(() => { window.__潜水取证.强制模式 = null; });
  const 状态 = 自己(会话);
  记录.push({ 目的地: 目的地.id, 入水: !!成, 坐标: 状态?.position ?? null });
  return !!成;
}

async function 页内游向(会话, 目标, 期限毫秒, 到达距离) {
  return 会话.页.evaluate(async ([目标, 期限毫秒, 到达距离]) => {
    const 管理 = window.__game?.controllerManager;
    if (!管理) return { 最小: Infinity, 到达: false, 原因: '无控制器' };
    const 键 = 管理.keys;
    const 清键 = () => { 键.forward = false; 键.backward = false; 键.left = false; 键.right = false; };
    const 自身 = () => (window.__leonidaLatestPlayers || []).find(项 => 项 && 项.id === window.__leonidaSelfId);
    const 起点 = performance.now();
    let 最小 = Infinity;
    let 停滞 = 0;
    let 上次 = null;
    while (performance.now() - 起点 < 期限毫秒) {
      const 我 = 自身();
      if (!我 || !我.position) { await new Promise(解决 => setTimeout(解决, 50)); continue; }
      const dx = 目标.x - 我.position.x;
      const dz = 目标.z - 我.position.z;
      const 距离 = Math.hypot(dx, dz);
      最小 = Math.min(最小, 距离);
      if (距离 <= 到达距离) break;
      const 阈 = 距离 < 30 ? 2 : 10;
      键.right = dx > 阈;
      键.left = dx < -阈;
      键.forward = dz > 阈;
      键.backward = dz < -阈;
      if (window.__潜水取证) window.__潜水取证.速度上限 = 距离 < 30 ? 8 : 52;
      if (上次 && Math.hypot(我.position.x - 上次.x, 我.position.z - 上次.z) < 0.02) 停滞 += 1; else 停滞 = 0;
      上次 = { x: 我.position.x, z: 我.position.z };
      if (停滞 === 30) { 键.right = !键.right; 键.left = !键.left; 键.forward = !键.forward; 键.backward = !键.backward; }
      await new Promise(解决 => setTimeout(解决, 40));
    }
    清键();
    const 终点 = 自身();
    return { 最小, 到达: 最小 <= 到达距离, 位置: 终点?.position ?? null, 本地模式: 终点?.本地模式 ?? null };
  }, [目标, 期限毫秒, 到达距离]);
}

async function 游向(会话, 目标, 期限毫秒, 到达距离) {
  const 起点 = Date.now();
  let 最小 = Infinity;
  let 当前 = null;
  while (Date.now() - 起点 < 期限毫秒) {
    const 一段 = Math.min(6000, 期限毫秒 - (Date.now() - 起点));
    const 结果 = await 页内游向(会话, 目标, 一段, 到达距离);
    最小 = Math.min(最小, 结果.最小);
    当前 = 结果.位置 || 当前;
    if (结果.到达) break;
    if (结果.原因) return { 到达: false, 最小, 用时秒: (Date.now() - 起点) / 1000, 原因: 结果.原因 };
  }
  return { 到达: 最小 <= 到达距离, 最小, 用时秒: (Date.now() - 起点) / 1000, 位置: 当前 };
}

async function 读界面(会话) {
  return 会话.页.evaluate(() => {
    const 面板 = document.getElementById('diving-hud');
    const 标题 = [...document.querySelectorAll('#dive-dots .dive-dot')].map(节点 => 节点.getAttribute('title') || '');
    return {
      潜水面板: 面板 ? !面板.classList.contains('hidden') : false,
      发现点标题: 标题,
      氧气: document.getElementById('dive-oxygen-value')?.textContent ?? '',
      状态: document.getElementById('hud-status')?.textContent ?? '',
      游戏状态: document.body.dataset.gameState ?? '',
      提示: document.getElementById('game-toast')?.textContent ?? '',
      宽: innerWidth,
      高: innerHeight
    };
  });
}

async function 等到高度(会话, 目标高度, 期限毫秒) {
  return 会话.页.evaluate(async ([目标高度, 期限毫秒]) => {
    const 自身 = () => (window.__leonidaLatestPlayers || []).find(项 => 项 && 项.id === window.__leonidaSelfId);
    const 起点 = performance.now();
    let 最近 = Infinity;
    while (performance.now() - 起点 < 期限毫秒) {
      const 我 = 自身();
      if (我?.position) {
        最近 = Math.min(最近, Math.abs(我.position.y - 目标高度));
        if (Math.abs(我.position.y - 目标高度) <= 2) return { 到达: true, 高度: 我.position.y, 最近 };
      }
      await new Promise(解决 => setTimeout(解决, 60));
    }
    return { 到达: false, 高度: 自身()?.position?.y ?? null, 最近 };
  }, [目标高度, 期限毫秒]);
}

async function 等到发现(会话, 编号, 期限毫秒) {
  const 截止 = Date.now() + 期限毫秒;
  while (Date.now() < 截止) {
    const 状态 = 自己(会话);
    if (Array.isArray(状态?.水下发现) && 状态.水下发现.includes(编号)) return 状态;
    await 等待(120);
  }
  return null;
}

function 岸向(点) {
  for (let 步 = 0; 步 <= 400; 步 += 2) {
    for (const 符号 of [1, -1]) {
      if (!是水域坐标({ x: 点.x + 符号 * 步, y: -3, z: 点.z })) return 符号 > 0 ? '陆在东' : '陆在西';
    }
  }
  return '未知';
}

function 离岸米(点) {
  for (let 步 = 0; 步 <= 600; 步 += 2) {
    for (const 符号 of [1, -1]) if (!是水域坐标({ x: 点.x + 符号 * 步, y: -3, z: 点.z })) return 步;
  }
  return -1;
}

const 目的地入水点 = 目的地注册表.map(目的地 => ({ 目的地, 点: 约束水域坐标({ x: 目的地.x, y: -2.2, z: 目的地.z }) }));

function 选目的地(点, 岸) {
  const 候选 = 目的地入水点.map(({ 目的地, 点: 入水 }) => {
    const 入水岸 = 岸向({ x: 入水.x, z: 入水.z });
    return { 目的地, 入水, 入水岸, 同侧: 入水岸 === 岸, 距离: Math.hypot(入水.x - 点.x, 入水.z - 点.z), 纵向: Math.abs(入水.z - 点.z) };
  });
  const 同侧 = 候选.filter(项 => 项.同侧).sort((甲, 乙) => 甲.纵向 - 乙.纵向 || 甲.距离 - 乙.距离);
  if (同侧.length) return 同侧[0];
  return 候选.sort((甲, 乙) => 甲.距离 - 乙.距离)[0];
}

async function 就位(会话, 点, 记录) {
  const 岸 = 岸向(点);
  const 自身 = 自己(会话);
  const 已在水中 = 自身?.本地模式 === 'swim' || 自身?.本地模式 === 'diving';
  if (自身?.本地模式 === 'diving') { await 设键(会话, { diveUp: true }); await 等到高度(会话, -2.2, 4000); await 设键(会话, {}); }
  if (!已在水中) {
    const 选择 = 选目的地(点, 岸);
    const 成 = await 入水(会话, 选择.目的地, 记录);
    if (!成) { 记录.push({ 事件: '入水失败', 目的地: 选择.目的地.id }); return { 成功: false, 原因: '入水未生效' }; }
  }
  const 远 = await 游向(会话, 点, 120000, 26);
  if (远.到达) return { 成功: true, 水平距离: 远.最小, 用时秒: 远.用时秒, 阶段: '直接游到' };
  const 选择 = 选目的地(点, 岸);
  const 成 = await 入水(会话, 选择.目的地, 记录);
  if (!成) return { 成功: false, 原因: '重试入水未生效' };
  const 再试 = await 游向(会话, 点, 150000, 26);
  return { 成功: 再试.到达, 水平距离: 再试.最小, 用时秒: 再试.用时秒, 阶段: '传送重试', 首次最小: 远.最小 };
}

async function 取证一点(会话, 点, 序号) {
  const 编号 = String(序号).padStart(2, '0');
  const 记录 = { 编号: 点.id, 坐标: { x: 点.x, y: 点.y, z: 点.z }, 离岸米: 离岸米(点), 岸向: 岸向(点), 可到达: false, 可识别: false, 可完成: false, 原因: [], 证据: { 入水过程: [] } };
  const 起始状态 = 自己(会话);
  const 起始发现 = Array.isArray(起始状态?.水下发现) ? [...起始状态.水下发现] : [];
  const 起始现金 = Number(起始状态?.cash ?? 0);
  const 就位结果 = await 就位(会话, 点, 记录.证据.入水过程);
  记录.证据.就位 = 就位结果;
  if (!就位结果.成功) {
    记录.原因.push(`未到达:${就位结果.原因 || '游动超时'}`);
    await writeFile(`${输出目录}/点-${编号}.png`, Buffer.alloc(0)).catch(() => {});
    return 记录;
  }
  记录.可到达 = true;
  记录.证据.到达水平距离 = Math.round((就位结果.水平距离 ?? 999) * 10) / 10;

  await 会话.页.keyboard.press('KeyF');
  const 下潜 = await 等待模式(会话, 'diving', 6000);
  if (!下潜) {
    记录.原因.push('下潜未被接受');
    await 会话.页.screenshot({ path: `${输出目录}/点-${编号}.png` }).catch(() => {});
    return 记录;
  }
  await 设键(会话, { diveDown: true });
  const 高度 = await 等到高度(会话, 点.y, 9000);
  await 设键(会话, {});
  记录.证据.下潜高度 = 高度.高度;
  const 界面 = await 读界面(会话);
  记录.可识别 = 界面.潜水面板 === true && 界面.发现点标题.some(标题 => 标题.includes(点.id));
  记录.证据.识别标题 = 界面.发现点标题;
  记录.证据.氧气 = 界面.氧气;
  记录.证据.下潜次数 = (会话.记录.事件.filter(事件 => 事件.type === 'dive:entered').length);
  await 会话.页.screenshot({ path: `${输出目录}/点-${编号}.png` }).catch(错误 => 记录.原因.push(`截图失败:${String(错误.message).slice(0, 80)}`));
  if (!记录.可识别) 记录.原因.push(`未识别:UI未列出该点(${JSON.stringify(界面.发现点标题)})`);

  const 靠近 = await 页内游向(会话, 点, 9000, 7);
  记录.证据.水下接近 = { 最小: Math.round((靠近.最小 ?? 999) * 10) / 10, 到达: 靠近.到达 };
  const 登记 = await 等到发现(会话, 点.id, 9000);
  if (登记) {
    const 发现 = Array.isArray(登记.水下发现) ? 登记.水下发现 : [];
    记录.可完成 = 发现.includes(点.id);
    记录.证据.发现后的发现数 = 发现.length;
    记录.证据.进度增加 = 发现.length - 起始发现.length;
    记录.证据.现金变化 = Number(登记.cash ?? 0) - 起始现金;
    记录.证据.服务端事件 = 会话.记录.事件.filter(事件 => 事件.type === 'dive:discovered' && 事件.payload?.pointId === 点.id).map(事件 => ({ 数: 事件.payload?.count, 总: 事件.payload?.total, 奖励: 事件.payload?.reward }));
    记录.证据.客户端自动上报 = 会话.记录.上报.some(项 => 项.编号 === 点.id);
  } else {
    记录.原因.push('未完成:服务端未登记该发现');
  }
  const 拒绝前 = 会话.记录.拒绝.length;
  await 发消息(会话, 'dive:discover', { pointId: 点.id });
  const 拒绝 = await (async () => {
    const 截止 = Date.now() + 4000;
    while (Date.now() < 截止) {
      if (会话.记录.拒绝.slice(拒绝前).some(项 => 项.动作 === 'dive:discover')) return true;
      await 等待(120);
    }
    return false;
  })();
  记录.证据.重复上报被拒 = 拒绝;
  if (!拒绝) 记录.原因.push('重复上报未被拒绝');
  const 拒绝后 = 自己(会话);
  记录.证据.重复上报后发现数 = Array.isArray(拒绝后?.水下发现) ? 拒绝后.水下发现.length : null;
  if (记录.可完成 && 记录.证据.重复上报后发现数 !== 记录.证据.发现后的发现数) 记录.原因.push('重复上报改变了发现数');

  await 设键(会话, { diveUp: true });
  await 等到高度(会话, -2.2, 6000);
  await 设键(会话, {});
  await 等待模式(会话, 'swim', 4000);
  return 记录;
}

async function 性能测(浏览器, 账号, 名称, 视口, 移动) {
  const 会话 = await 开户(浏览器, 账号, 视口, 移动);
  const 结果 = { 名称, 视口, 移动, 完成: false, 错误: [] };
  try {
    const 点 = 发现注册表[5];
    const 入水记录 = [];
    const 就位结果 = await 就位(会话, 点, 入水记录);
    结果.就位 = { 成功: 就位结果.成功, 水平距离: 就位结果.水平距离 ?? null };
    await 会话.页.keyboard.press('KeyF');
    await 等待模式(会话, 'diving', 6000);
    await 设键(会话, { diveDown: true });
    await 等到高度(会话, -10, 8000);
    await 设键(会话, {});
    const 采样 = await 会话.页.evaluate(async () => {
      const 间隔 = [];
      const 渲染采样 = [];
      const 取信息 = () => {
        const 信息 = window.__game?.renderer?.info;
        return { 绘制调用: 信息?.render?.drawCalls ?? 信息?.render?.calls ?? null, 三角面: 信息?.render?.triangles ?? null, 几何: 信息?.memory?.geometries ?? null, 贴图: 信息?.memory?.textures ?? null, 编组名: Object.keys(信息 || {}) };
      };
      let 上一帧 = performance.now();
      const 结束 = 上一帧 + 10000;
      let 上次采样 = 上一帧;
      await new Promise(解决 => {
        const 帧回调 = (现在) => {
          间隔.push(现在 - 上一帧);
          上一帧 = 现在;
          if (现在 - 上次采样 > 2500) { 渲染采样.push(取信息()); 上次采样 = 现在; }
          if (现在 >= 结束) 解决(); else requestAnimationFrame(帧回调);
        };
        requestAnimationFrame(帧回调);
      });
      const 排序 = [...间隔].sort((甲, 乙) => 甲 - 乙);
      const 平均 = 间隔.reduce((和, 值) => 和 + 值, 0) / Math.max(1, 间隔.length);
      const 内存 = performance.memory ? { 已用堆字节: performance.memory.usedJSHeapSize, 总堆字节: performance.memory.totalJSHeapSize, 上限字节: performance.memory.jsHeapSizeLimit } : null;
      const 画布 = document.querySelector('#canvas-container canvas');
      return {
        采样帧数: 间隔.length,
        采样时长秒: Math.round(间隔.reduce((和, 值) => 和 + 值, 0)) / 1000,
        平均帧间隔毫秒: Math.round(平均 * 100) / 100,
        帧率: Math.round((1000 / 平均) * 10) / 10,
        最慢帧毫秒: 排序.length ? Math.round(排序[排序.length - 1] * 100) / 100 : null,
        百分之一低帧率: 排序.length ? Math.round((1000 / 排序[Math.floor(排序.length * 0.99)]) * 10) / 10 : null,
        中位帧间隔毫秒: 排序.length ? Math.round(排序[Math.floor(排序.length / 2)] * 100) / 100 : null,
        内存,
        渲染采样,
        画布: 画布 ? { 宽: 画布.width, 高: 画布.height } : null,
        内宽: innerWidth,
        内高: innerHeight,
        像素比: window.devicePixelRatio,
        像素比设置: window.__game?.renderer?.getPixelRatio?.() ?? null,
        潜水界面: document.getElementById('diving-hud')?.classList.contains('hidden') === false,
        游戏状态: document.body.dataset.gameState ?? '',
        氧气: document.getElementById('dive-oxygen-value')?.textContent ?? '',
        发现点标题: [...document.querySelectorAll('#dive-dots .dive-dot')].map(节点 => 节点.getAttribute('title') || ''),
        GPU: typeof navigator.gpu === 'string' ? 'none' : 'webgpu'
      };
    });
    结果.数据 = 采样;
    结果.完成 = 采样.采样帧数 > 0;
    await 会话.页.screenshot({ path: `${输出目录}/性能-${名称}.png` }).catch(() => {});
  } catch (错误) {
    结果.错误.push(String(错误.message).slice(0, 300));
  } finally {
    await 会话.上下文.close().catch(() => {});
  }
  return 结果;
}

async function 双人同潜(浏览器, 账号甲, 账号乙) {
  const 结果 = { 成功: false, 甲: {}, 乙: {}, 错误: [] };
  const 会话甲 = await 开户(浏览器, 账号甲, { width: 1280, height: 720 }, false);
  const 会话乙 = await 开户(浏览器, 账号乙, { width: 1280, height: 720 }, false);
  try {
    const 点 = 发现注册表[5];
    const 甲就位 = await 就位(会话甲, 点, []);
    const 乙就位 = await 就位(会话乙, 点, []);
    结果.甲.就位 = 甲就位.成功;
    结果.乙.就位 = 乙就位.成功;
    for (const 会话 of [会话甲, 会话乙]) {
      await 会话.页.keyboard.press('KeyF');
      await 等待模式(会话, 'diving', 6000);
      await 设键(会话, { diveDown: true });
      await 等到高度(会话, -12, 9000);
      await 设键(会话, {});
    }
    await 会话甲.页.evaluate(() => { const 键 = window.__game?.controllerManager?.keys; if (键) 键.forward = false; });
    await 等待(1200);
    const 甲自己 = 自己(会话甲);
    const 乙自己 = 自己(会话乙);
    const 甲看乙 = 玩家表(会话甲).find(项 => 项.id === 自己(会话甲)?.id ? false : 项.id === 乙自己?.id);
    const 乙看甲 = 玩家表(会话乙).find(项 => 项.id === 甲自己?.id);
    结果.甲.自己模式 = 甲自己?.本地模式 ?? null;
    结果.乙.自己模式 = 乙自己?.本地模式 ?? null;
    结果.甲.看到对方 = 甲看乙 ? { 编号: 甲看乙.id, 模式: 甲看乙.本地模式, 坐标: 甲看乙.position, 角色: 甲看乙.character } : null;
    结果.乙.看到对方 = 乙看甲 ? { 编号: 乙看甲.id, 模式: 乙看甲.本地模式, 坐标: 乙看甲.position, 角色: 乙看甲.character } : null;
    const 同屏可见 = (甲看乙, 乙自己) => {
      if (!甲看乙?.position || !乙自己?.position) return null;
      return Math.hypot(甲看乙.position.x - 乙自己.position.x, 甲看乙.position.z - 乙自己.position.z) < 1 && 甲看乙.本地模式 === 'diving';
    };
    结果.甲.对方位置一致 = 同屏可见(甲看乙, 乙自己);
    结果.乙.对方位置一致 = 同屏可见(乙看甲, 甲自己);
    结果.位置距离 = 甲自己?.position && 乙自己?.position ? Math.round(Math.hypot(甲自己.position.x - 乙自己.position.x, 甲自己.position.z - 乙自己.position.z) * 10) / 10 : null;
    结果.甲.水下发现 = 甲自己?.水下发现 ?? null;
    结果.乙.水下发现 = 乙自己?.水下发现 ?? null;
    await 等待(600);
    await 会话甲.页.screenshot({ path: `${输出目录}/双人同潜-甲.png` });
    await 会话乙.页.screenshot({ path: `${输出目录}/双人同潜-乙.png` });
    结果.成功 = 结果.甲.自己模式 === 'diving' && 结果.乙.自己模式 === 'diving' && 结果.甲.看到对方?.模式 === 'diving' && 结果.乙.看到对方?.模式 === 'diving' && 结果.甲.对方位置一致 === true && 结果.乙.对方位置一致 === true;
  } catch (错误) {
    结果.错误.push(String(错误.message).slice(0, 300));
  } finally {
    await 会话甲.上下文.close().catch(() => {});
    await 会话乙.上下文.close().catch(() => {});
  }
  return 结果;
}

async function 主流程() {
  await mkdir(输出目录, { recursive: true });
  清理端口([String(前端端口), String(服务端口)]);
  await 等待(600);
  const 环境文件 = 读环境文件();
  const 密钥 = 环境文件.GTA6_JWT_SECRET || process.env.GTA6_JWT_SECRET;
  if (!密钥) throw new Error('缺少GTA6_JWT_SECRET');
  const 服务环境 = { ...环境文件, ...process.env, PORT: String(服务端口), GTA6_ACCOUNT_MODE: 'local', GTA6_JWT_SECRET: 密钥, GTA6_SQLITE_PATH: `${项目根}/临时文件/潜水发现/取证账号.sqlite` };
  let 服务进程 = null;
  let 前端 = null;
  let 浏览器 = null;
  const 结果 = {
    生成时间: new Date().toISOString(),
    方法: {
      页面地址,
      服务端口,
      前端端口,
      账号模式: 'local',
      驱动方式: [
        '页面内包装 世界客户端.发送：把 input 的 vehicleMode 提升到 swim、把 speed 顶到协议上限 52 米每秒',
        '入水：先 world:teleport 传送到目的地，再借服务端水域约束把玩家吸附到最近水面',
        '下潜：页面真实 KeyboardEvent KeyF；垂直：controllerManager.keys.diveDown / diveUp',
        '发现：客户端 上报发现 自动发送 dive:discover；重复上报手动补发验证拒绝'
      ],
      说明: '仅为本地取证驱动，未改动 client/server/shared 任何业务代码'
    },
    发现点: [],
    汇总: {},
    性能: {},
    双人同潜: {},
    控制台错误: []
  };
  try {
    服务进程 = await 启动世界服务(服务环境);
    前端 = await createServer({
      configFile: false,
      root: 项目根,
      logLevel: 'warn',
      server: { host: '127.0.0.1', port: 前端端口, strictPort: true, proxy: { '/api': 服务地址, '/world': { target: `ws://127.0.0.1:${服务端口}`, ws: true } } },
      optimizeDeps: { exclude: ['three', 'three/webgpu', 'three/tsl', 'three/addons'] }
    });
    await 前端.listen();
    if (!await 等待网页(90000)) throw new Error('前端未就绪');
    浏览器 = await chromium.launch({ executablePath: 浏览器路径, headless: true, args: ['--enable-unsafe-webgpu', '--ignore-gpu-blocklist', '--enable-features=Vulkan', '--no-first-run', '--no-default-browser-check', '--mute-audio', '--autoplay-policy=no-user-gesture-required'] });
    const 时间戳 = Date.now().toString(36);
    const 甲 = { 编号: `d08-甲-${时间戳}`, 名称: '潜水取证甲', 令牌: 造令牌(密钥, `d08-甲-${时间戳}`, '潜水取证甲') };
    const 乙 = { 编号: `d08-乙-${时间戳}`, 名称: '潜水取证乙', 令牌: 造令牌(密钥, `d08-乙-${时间戳}`, '潜水取证乙') };
    const 丙 = { 编号: `d08-丙-${时间戳}`, 名称: '潜水取证丙', 令牌: 造令牌(密钥, `d08-丙-${时间戳}`, '潜水取证丙') };
    const 丁 = { 编号: `d08-丁-${时间戳}`, 名称: '潜水取证丁', 令牌: 造令牌(密钥, `d08-丁-${时间戳}`, '潜水取证丁') };

    if (!跳过项.has('性能')) {
      结果.性能.低画质桌面 = await 性能测(浏览器, 乙, '低画质桌面', { width: 1440, height: 900 }, false);
      结果.性能.低画质手机 = await 性能测(浏览器, 乙, '低画质手机', { width: 844, height: 390 }, true);
    }
    if (!跳过项.has('双人')) 结果.双人同潜 = await 双人同潜(浏览器, 丙, 丁);

    const 会话 = await 开户(浏览器, 甲, { width: 1280, height: 720 }, false);
    try {
      const 顺序 = [...发现注册表].slice(0, 点数上限);
      const 先西后东 = [...顺序].sort((甲点, 乙点) => {
        const 甲岸 = 岸向(甲点) === '陆在东' ? 0 : 1;
        const 乙岸 = 岸向(乙点) === '陆在东' ? 0 : 1;
        return 甲岸 - 乙岸 || 甲点.z - 乙点.z;
      });
      let 序号 = 0;
      for (const 点 of 先西后东) {
        序号 += 1;
        let 记录;
        try {
          记录 = await 取证一点(会话, 点, 序号);
        } catch (错误) {
          记录 = { 编号: 点.id, 坐标: { x: 点.x, y: 点.y, z: 点.z }, 可到达: false, 可识别: false, 可完成: false, 原因: [`脚本异常:${String(错误.message).slice(0, 160)}`], 证据: {} };
          await 设键(会话, {}).catch(() => {});
        }
        结果.发现点.push(记录);
        const 可到达 = 结果.发现点.filter(项 => 项.可到达).length;
        const 可识别 = 结果.发现点.filter(项 => 项.可识别).length;
        const 可完成 = 结果.发现点.filter(项 => 项.可完成).length;
        结果.汇总 = { 已取证点: 结果.发现点.length, 可到达, 可识别, 可完成 };
        await writeFile(`${输出目录}/结果.json`, JSON.stringify(结果, null, 2));
        console.log(JSON.stringify({ 进度: 序号, 编号: 点.id, 可到达: 记录.可到达, 可识别: 记录.可识别, 可完成: 记录.可完成, 原因: 记录.原因 }));
      }
      结果.控制台错误 = 会话.控制台错误.slice(0, 30);
    } finally {
      await 会话.上下文.close().catch(() => {});
    }
  } finally {
    if (浏览器) await 浏览器.close().catch(() => {});
    if (前端) await 前端.close().catch(() => {});
    if (服务进程 && 服务进程.pid) {
      try { spawn('taskkill', ['/pid', String(服务进程.pid), '/T', '/F'], { stdio: 'ignore' }); } catch {}
      try { 服务进程.kill(); } catch {}
    }
    await 等待(1200);
    清理端口([String(前端端口), String(服务端口)]);
    await writeFile(`${输出目录}/结果.json`, JSON.stringify(结果, null, 2));
  }
  const 失败分类 = {};
  for (const 项 of 结果.发现点) for (const 原因 of 项.原因) { const 键 = 原因.split(':')[0]; 失败分类[键] = (失败分类[键] || 0) + 1; }
  结果.汇总 = { 已取证点: 结果.发现点.length, 可到达: 结果.发现点.filter(项 => 项.可到达).length, 可识别: 结果.发现点.filter(项 => 项.可识别).length, 可完成: 结果.发现点.filter(项 => 项.可完成).length, 失败分类 };
  await writeFile(`${输出目录}/结果.json`, JSON.stringify(结果, null, 2));
  console.log(JSON.stringify(结果.汇总));
}

await 主流程();
