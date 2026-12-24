import { chromium } from 'playwright';
import { 清理旧临时配置目录 } from './浏览器收尸.mjs';
import { 确保端口可用, 失败留帧, 收尾清理, 检查验收前提 } from './浏览器守则.mjs';
import { mkdir, rm, writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';
import { spawn } from 'node:child_process';
import { resolve } from 'node:path';

清理旧临时配置目录();
process.env.GTA6_JWT_SECRET ||= 'local-development-secret-change-me-32-bytes-minimum';
const require = createRequire(import.meta.url);
const tsx = require.resolve('tsx/esm/api');
const { tsImport } = await import(pathToFileURL(tsx).href);
const { 本地账号桥 } = await tsImport(pathToFileURL(resolve('server/persistence/账号桥接.ts')).href, import.meta.url);
const { 每页应用数 } = await tsImport(pathToFileURL(resolve('client/gameplay/手机数据.ts')).href, import.meta.url);
const { 判音乐页状态, 判音乐曲目状态 } = await tsImport(pathToFileURL(resolve('shared/domain/取证判据.ts')).href, import.meta.url);
const { 电台表 } = await tsImport(pathToFileURL(resolve('client/audio/合成参数.ts')).href, import.meta.url);
const { 协议版本 } = await tsImport(pathToFileURL(resolve('shared/protocol/消息协议.ts')).href, import.meta.url);
const { 目的地注册表, 区域目的地注册表 } = await tsImport(pathToFileURL(resolve('shared/domain/罪恶都市世界.ts')).href, import.meta.url);
const { 场所入口注册表 } = await tsImport(pathToFileURL(resolve('shared/domain/场所入口.ts')).href, import.meta.url);

const bridge = 本地账号桥();
const firstToken = bridge.sign('11111111-1111-4111-8111-111111111111', 'LUCIA_TEST');
const secondToken = bridge.sign('22222222-2222-4222-8222-222222222222', 'JASON_TEST');
const QA端口 = Number(process.env.GTA6_DEV_PORT || 5175);
const 世界端口 = Number(process.env.GTA6_WORLD_PORT || 8787);
const 地址 = process.env.GTA6_QA_URL || `http://127.0.0.1:${QA端口}/GTA6/`;
const 服务 = [];
const 页面们 = [];
const results = [];
const 清理记录 = [];
let browser = null;

async function 点手机按钮(page, 选择器, 文本) {
  const 目标 = 文本 ? page.locator(选择器, { hasText: 文本 }).first() : page.locator(选择器).first();
  await 目标.evaluate(el => el.scrollIntoView({ block: 'center' }));
  await 目标.click();
}

async function 稳妥截图(page, 路径) {
  for (let 次 = 0; 次 < 3; 次 += 1) {
    try {
      await page.waitForTimeout(3000);
      await page.screenshot({ path: 路径, timeout: 60000 });
      return true;
    } catch {
      try { await page.waitForTimeout(1500); } catch { return false; }
    }
  }
  return false;
}

const 传送目的地表 = new Map([...目的地注册表, ...区域目的地注册表, ...场所入口注册表].map(项 => [项.id, 项]));

async function 传送到(page, id, 容差 = 1) {
  const 落点 = 传送目的地表.get(id);
  if (!落点) throw new Error(`UNKNOWN_TELEPORT_DESTINATION:${id}`);
  await page.evaluate(目标 => window.dispatchEvent(new CustomEvent('leonida:teleport-request', { detail: 目标 })), id);
  await page.waitForFunction(({ x, z, 容差 }) => {
    const pos = window.__leonidaWorld?.快照?.self?.position;
    return Boolean(pos) && Math.abs(pos.x - x) < 容差 && Math.abs(pos.z - z) < 容差;
  }, { x: 落点.x, z: 落点.z, 容差 }, { timeout: 10000 });
}

async function 手机返回(page) {
  const 按钮 = page.locator('#phone-content [data-phone-action="back"]').first();
  if (await 按钮.count() === 0) return false;
  await 按钮.evaluate(节点 => 节点.click());
  await page.waitForTimeout(120);
  return true;
}

async function 解锁手机(page) {
  const 锁 = page.locator('.phone-lock');
  if (await 锁.count() === 0 || !(await 锁.first().isVisible())) return false;
  await 锁.first().click();
  await page.waitForFunction(() => document.getElementById('phone-system')?.dataset.phoneState !== 'lock');
  return true;
}

async function 打开手机应用(page, 编号) {
  const 上一页 = page.locator('[data-phone-pager="prev"]');
  for (let 回退 = 0; 回退 < 4 && await 上一页.count() > 0 && !(await 上一页.first().isDisabled()); 回退 += 1) await 上一页.first().click();
  for (let 翻页 = 0; 翻页 < 4; 翻页 += 1) {
    const 按钮 = page.locator(`[data-phone-app="${编号}"]`);
    if (await 按钮.count() > 0) { await 按钮.first().click(); return true; }
    const 下一页 = page.locator('[data-phone-pager="next"]');
    if (await 下一页.count() === 0 || await 下一页.first().isDisabled()) return false;
    await 下一页.first().click();
  }
  return false;
}

async function 断言(条件, 错误码, page, 说明 = '') {
  if (条件) return;
  await 失败留帧(page, 错误码, 说明);
  throw new Error(说明 ? `${错误码}：${说明}` : 错误码);
}

async function 等世界服务在听(超时毫秒 = 30000) {
  const ws地址 = `${地址.replace(/^http/, 'ws').replace(/\/$/, '')}/world`;
  const 起点 = Date.now();
  let 最后关闭码 = null;
  let 最后原因 = '';
  尝试: while (Date.now() - 起点 < 超时毫秒) {
    const 结果 = await new Promise(完成 => {
      let 已决 = false;
      const 定 = 值 => { if (已决) return; 已决 = true; 完成(值); };
      let 套接字 = null;
      try { 套接字 = new WebSocket(ws地址); } catch (错误) { 定({ 成: false, 原因: String(错误?.message ?? 错误) }); return; }
      const 计时 = setTimeout(() => { try { 套接字.close(); } catch {} 定({ 成: false, 原因: '握手超时（3 秒内没等到 open）' }); }, 3000);
      套接字.addEventListener('open', () => { clearTimeout(计时); try { 套接字.close(); } catch {} 定({ 成: true }); });
      套接字.addEventListener('close', 事件 => { clearTimeout(计时); 定({ 成: false, 关闭码: 事件.code, 原因: 事件.reason || '' }); });
      套接字.addEventListener('error', () => {});
    });
    if (结果.成) return { 成: true, 地址: ws地址, 耗时毫秒: Date.now() - 起点 };
    if (结果.关闭码 !== undefined) 最后关闭码 = 结果.关闭码;
    if (结果.原因) 最后原因 = 结果.原因;
    await new Promise(完成 => setTimeout(完成, 400));
    continue 尝试;
  }
  throw new Error(`WORLD_SERVER_NOT_LISTENING:${JSON.stringify({ 地址: ws地址, 超时毫秒, 最后关闭码, 最后原因, 时间戳: new Date().toISOString() })}`);
}

async function 确保服务() {
  检查验收前提();
  const 回收 = await 确保端口可用([世界端口, QA端口]);
  for (const 项 of 回收.回收) console.log(`回收本项目上一轮残留：端口 ${项.端口} PID ${项.进程号}（${项.进程名}）`);
  try {
    const response = await fetch(地址, { signal: AbortSignal.timeout(1000) });
    if (response.ok) { const 就绪 = await 等世界服务在听(); console.log('世界服务已在听', 就绪); return; }
  } catch {}
  const 环境 = { ...process.env, GTA6_ACCOUNT_MODE: 'local', GTA6_SQLITE_PATH: resolve('临时文件/qa-app/multiplayer.sqlite'), GTA6_JWT_SECRET: process.env.GTA6_JWT_SECRET || 'local-development-secret-change-me-32-bytes-minimum' };
  for (const 后缀 of ['', '-wal', '-shm']) await rm(`${环境.GTA6_SQLITE_PATH}${后缀}`, { force: true });
  for (const [port, args] of [[世界端口, ['--import', 'tsx', 'server/网络/世界服务.ts']], [QA端口, ['node_modules/vite/bin/vite.js', '--port', String(QA端口), '--host', '127.0.0.1', '--strictPort']]]) 服务.push({ process: spawn(process.execPath, [...args], { stdio: 'ignore', env: 环境 }), port });
  await new Promise(resolve => setTimeout(resolve, 800));
  for (let index = 0; index < 90; index++) {
    await new Promise(resolve => setTimeout(resolve, 500));
    try { const response = await fetch(地址, { signal: AbortSignal.timeout(1000) }); if (response.ok) { const 就绪 = await 等世界服务在听(); console.log('世界服务已在听', 就绪); return; } } catch {}
  }
  throw new Error(`QA_SERVICE_START_FAILED：本轮起的服务 45 秒内没有响应页面，先看端口 ${世界端口} / ${QA端口} 与服务端日志`);
}

async function 建立页面(token, character) {
  const context = await browser.newContext({ viewport: { width: 1280, height: 720 } });
  await context.addInitScript(({ token, character }) => { localStorage.setItem('leonida.token', token); localStorage.setItem('leonida.character', character); localStorage.setItem('leonida.tutorial.enabled', '0'); localStorage.setItem('leonida.autoLogin', '1'); localStorage.setItem('leonida.language', 'en-US'); }, { token, character });
  const page = await context.newPage();
  页面们.push(page);
  const errors = [], warnings = [];
  page.on('pageerror', error => errors.push(error.message));
  page.on('console', message => { if (message.type() === 'error') errors.push(`console:${message.text()}`); });
  page.on('response', response => { if (response.status() >= 400) errors.push(`HTTP ${response.status()} ${response.url()}`); });
  await page.goto(地址, { waitUntil: 'domcontentloaded' });
  await page.waitForTimeout(1500);
  console.log('INIT', await page.evaluate(() => ({ token: !!localStorage.getItem('leonida.token'), auth: document.getElementById('auth-screen')?.className, entry: document.getElementById('entry-screen')?.className, loading: document.getElementById('loading-overlay')?.className, players: document.getElementById('hud-players')?.textContent, status: document.getElementById('hud-status')?.textContent })), errors);
  try {
    await page.waitForFunction(() => document.getElementById('loading-overlay')?.classList.contains('hidden') && document.getElementById('entry-screen')?.classList.contains('hidden'), null, { timeout: 60000 });
  } catch (error) {
    try {
      const 同步结果 = await page.evaluate(() => {
        const 世界 = window.__leonidaWorld;
        const 管理 = window.__game?.controllerManager;
        const 位置 = 世界?.快照?.self?.position;
        if (!世界 || !管理?.setMode || !管理.teleportActiveTo || !位置) return { 原因: '缺少前置' };
        try {
          管理.setMode('person');
          const 结果 = 管理.teleportActiveTo(Number(位置.x), Number(位置.z), 0);
          世界.已同步出生 = true;
          window.dispatchEvent(new Event('leonida:player-ready'));
          return { 结果, 坐标: 管理.getActiveEntity().position };
        } catch (错误) { return { 异常: String(错误), 堆栈: 错误 instanceof Error ? 错误.stack : '' }; }
      });
      console.log('手动同步结果', 同步结果);
    } catch (同步错误) { console.log('手动同步异常', String(同步错误)); }
    await 失败留帧(page, `${character}-进世界超时`, error?.message ?? String(error));
    console.log('超时状态', await page.evaluate(() => ({
      loading: document.getElementById('loading-overlay')?.className,
      entry: document.getElementById('entry-screen')?.className,
      text: document.body.innerText.slice(0, 800),
      世界键: Object.keys(window.__leonidaWorld || {}),
      世界状态: window.__leonidaWorld ? { 已启动: window.__leonidaWorld.已启动, 已同步出生: window.__leonidaWorld.已同步出生, 有快照: !!window.__leonidaWorld.快照, 位置: window.__leonidaWorld?.快照?.self?.position, 控制位置: window.__game?.controllerManager?.getActiveEntity?.()?.position, 同步方法: typeof window.__leonidaWorld.同步出生位置 } : null,
      游戏键: Object.keys(window.__game || {}),
      控制方法: window.__game?.controllerManager ? { setMode: typeof window.__game.controllerManager.setMode, teleport: typeof window.__game.controllerManager.teleportActiveTo } : null
    })));
    throw error;
  }
  if (!(await page.evaluate(() => document.getElementById('entry-screen')?.classList.contains('hidden')))) {
    await page.locator('#entry-wechat').click();
    await page.locator('#rz-login-tel, #login-phone').first().fill('13800138000');
    await page.locator('#rz-login-pwd, #login-password').first().fill('test-password');
    await page.locator('#rz-login-submit, #login-submit').first().click();
    await page.waitForFunction(() => document.getElementById('entry-screen')?.classList.contains('hidden') && document.getElementById('auth-screen')?.classList.contains('hidden'), null, { timeout: 60000 });
  }
  await page.waitForFunction(() => document.getElementById('entry-screen')?.classList.contains('hidden'));
  return { context, page, errors, warnings };
}

async function 捕获真实欢迎帧() {
  const ws地址 = `${地址.replace(/^http/, 'ws').replace(/\/$/, '')}/world`;
  const 捕获令牌 = bridge.sign('99999999-9999-4999-8999-999999999999', 'CAPTURE_TEST');
  return await new Promise((完成, 拒绝) => {
    let 已决 = false;
    let 计时 = null;
    let 套接字 = null;
    const 定 = (成功, 帧, 原因) => {
      if (已决) return;
      已决 = true;
      clearTimeout(计时);
      try { 套接字.close(); } catch {}
      if (成功) 完成(帧); else 拒绝(new Error(原因));
    };
    计时 = setTimeout(() => 定(false, null, `CAPTURE_WELCOME_TIMEOUT：10 秒内没在 ${ws地址} 等到真实 welcome 快照`), 15000);
    套接字 = new WebSocket(ws地址);
    套接字.addEventListener('open', () => 套接字.send(JSON.stringify({ type: 'hello', token: 捕获令牌, 协议版本 })));
    套接字.addEventListener('message', 事件 => {
      try {
        const 帧 = JSON.parse(String(事件.data));
        if (帧?.type === 'welcome' && 帧.snapshot && typeof 帧.snapshot === 'object') 定(true, 帧);
      } catch {}
    });
    套接字.addEventListener('close', 事件 => 定(false, null, `CAPTURE_WS_CLOSED：code=${事件.code} reason=${事件.reason || '空'}`));
    套接字.addEventListener('error', () => 定(false, null, 'CAPTURE_WS_ERROR：捕获用套接字连接失败'));
  });
}

async function 补录前置阶段() {
  const 欢迎帧 = await 捕获真实欢迎帧();
  const 补录Token = bridge.sign('33333333-3333-4333-8333-333333333333', 'BU_LU_TEST');
  const context = await browser.newContext({ viewport: { width: 1280, height: 720 } });
  await context.addInitScript(({ token, character }) => { localStorage.setItem('leonida.token', token); localStorage.setItem('leonida.character', character); localStorage.setItem('leonida.tutorial.enabled', '0'); localStorage.setItem('leonida.autoLogin', '1'); localStorage.setItem('leonida.language', 'en-US'); }, { token: 补录Token, character: 'lucia' });
  const page = await context.newPage();
  页面们.push(page);
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  page.on('console', message => { if (message.type() === 'error') errors.push(`console:${message.text()}`); });
  page.on('response', response => { if (response.status() >= 400) errors.push(`HTTP ${response.status()} ${response.url()}`); });
  let 已放行 = false;
  const 补录载荷 = [];
  await page.routeWebSocket(/\/GTA6\/world$/, ws => {
    let 已应答 = false;
    ws.onMessage(message => {
      if (已应答) return;
      let 帧 = null;
      try { 帧 = JSON.parse(String(message)); } catch { return; }
      if (帧?.type !== 'hello') return;
      已应答 = true;
      if (!已放行) ws.send(JSON.stringify({ type: 'error', code: 'BIRTHDAY_REQUIRED', messageKey: '认证失败' }));
      else ws.send(JSON.stringify({ ...欢迎帧, playerId: '33333333-3333-4333-8333-333333333333', sessionToken: 'stub-session-birthday-supplement' }));
    });
  });
  await page.route(/\/api\/settings$/, async route => {
    if (route.request().method() !== 'PUT') return route.fallback();
    let 请求体 = {};
    try { 请求体 = JSON.parse(route.request().postData() ?? '{}'); } catch {}
    await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ cheng_gong: true, shu_ju: 请求体.设置 ?? null }) });
  });
  await page.route(/\/api\/%E8%AE%A4%E8%AF%81\/%E7%94%9F%E6%97%A5$/, async route => {
    let 请求体 = null;
    try { 请求体 = JSON.parse(route.request().postData() ?? '{}'); } catch {}
    补录载荷.push(请求体);
    if (请求体?.chuShengRiQi !== '2000-01-01') {
      await route.fulfill({ status: 400, contentType: 'application/json', body: JSON.stringify({ cheng_gong: false, code: 'AUTH_BIRTH_DATE_INVALID' }) });
      return;
    }
    已放行 = true;
    await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ cheng_gong: true, shu_ju: { 生日: '2000-01-01', 周岁: 26 } }) });
  });
  try {
    await page.goto(地址, { waitUntil: 'domcontentloaded' });
    await page.waitForFunction(() => { const 根 = document.getElementById('birthday-supplement'); return !!根 && !根.hidden && 根.classList.contains('开'); }, null, { timeout: 30000 });
    const 拒绝期 = await page.evaluate(() => ({ 面板: !document.getElementById('birthday-supplement')?.hidden, 加载层: !document.getElementById('loading-overlay')?.classList.contains('hidden'), 入口: !document.getElementById('entry-screen')?.classList.contains('hidden'), 状态: document.getElementById('hud-status')?.textContent }));
    await 断言(拒绝期.面板 && 拒绝期.加载层 && !拒绝期.入口, 'BIRTHDAY_GATE_NOT_ENFORCED', page, `被拒后应停在补录面板而不是进世界：${JSON.stringify(拒绝期)}`);
    await page.fill('#rz-bu-birth-nian', '2000');
    await page.fill('#rz-bu-birth-yue', '01');
    await page.fill('#rz-bu-birth-ri', '01');
    await page.click('#rz-bu-submit');
    await page.waitForFunction(() => { const 根 = document.getElementById('birthday-supplement'); return !!根 && 根.hidden; }, null, { timeout: 15000 });
    await page.waitForFunction(() => document.getElementById('loading-overlay')?.classList.contains('hidden') && document.getElementById('entry-screen')?.classList.contains('hidden'), null, { timeout: 60000 });
    await page.waitForFunction(() => !!window.__leonidaWorld?.快照?.self?.position, null, { timeout: 15000 });
    await page.screenshot({ path: './临时文件/qa-app/birthday-supplement-entered.png' });
    await 断言(补录载荷.length === 1 && 补录载荷[0]?.chuShengRiQi === '2000-01-01', 'BIRTHDAY_SUBMIT_PAYLOAD_INVALID', page, `补录提交载荷异常：${JSON.stringify(补录载荷)}`);
    await 断言(!errors.length, 'BIRTHDAY_FLOW_DIAGNOSTICS_FAILED', page, JSON.stringify(errors.slice(0, 5)));
    results.push({ id: '补录前置', 拒绝期, 载荷: 补录载荷, 欢迎协议版本: 欢迎帧.协议版本, errors, warnings: [] });
    console.log('补录前置阶段通过', { 拒绝期, 载荷: 补录载荷 });
  } catch (错误) {
    await 失败留帧(page, 'BIRTHDAY_SUPPLEMENT_FLOW_FAILED', 错误?.message ?? String(错误));
    throw 错误;
  } finally {
    await context.close();
  }
}

try {
  await 确保服务();
  browser = await chromium.launch({ executablePath: process.env.GTA6_CHROME_PATH || 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: false, args: ['--enable-unsafe-webgpu', '--ignore-gpu-blocklist', '--enable-features=Vulkan', '--no-first-run', '--no-default-browser-check', '--mute-audio'] });
  await 补录前置阶段();
  const first = await 建立页面(firstToken, 'lucia');
  const second = await 建立页面(secondToken, 'jason');
  await second.page.waitForFunction(() => document.getElementById('hud-players')?.textContent?.includes('2'), null, { timeout: 15000 });
  await first.page.keyboard.down('KeyW');
  await first.page.waitForTimeout(1200);
  await first.page.keyboard.up('KeyW');
  await second.page.waitForTimeout(500);
  const 移动 = await second.page.evaluate(() => window.__leonidaLatestPlayers?.find(player => player.id === '11111111-1111-4111-8111-111111111111')?.position);
  for (const page of [first.page, second.page]) await 传送到(page, 'haibin');
  await second.page.waitForTimeout(500);
  try {
    await second.page.waitForFunction(() => window.__leonidaRemotePlayers?.角色池?.some(role => role.已加载 && role.资源.root.children.length > 0 && role.资源.root.visible), null, { timeout: 30000 });
  } catch {
    console.log('远端角色状态', await second.page.evaluate(() => ({ 自己: window.__leonidaSelfId, 玩家: window.__leonidaLatestPlayers, 池: window.__leonidaRemotePlayers?.角色池?.map(role => ({ 已加载: role.已加载, 可见: role.group.visible, 子节点: role.资源.root.children.length, 当前位置: role.group.position })) })));
    await 断言(false, 'REMOTE_CHARACTER_NOT_VISIBLE', second.page, '远端玩家角色 30 秒内没有加载或不可见');
  }
  const 人物 = await second.page.evaluate(() => window.__leonidaRemotePlayers?.角色池?.filter(role => role.已加载).map(role => ({ character: role.character, meshes: role.资源.root.children.length, animation: role.资源.current })) || []);
  const 快艇场景 = await second.page.evaluate(() => {
    const 场景 = window.__game?.scene;
    let 找到 = false;
    场景?.traverse(object => { if ((object.name === 'PlayerBoat' || object.name.startsWith('服务器载具:')) && object.visible) 找到 = true; });
    return 找到;
  });
  await 断言(快艇场景, 'BOAT_SCENE_NOT_VISIBLE', second.page, '场景里没有可见的载具节点');
  await second.page.waitForTimeout(1200);
  await 传送到(second.page, 'helipad', 2);
  await second.page.evaluate(() => window.dispatchEvent(new Event('leonida:vehicle')));
  await second.page.waitForFunction(() => window.__leonidaWorld?.快照?.self?.vehicleId === 'heli-1', null, { timeout: 10000 });
  await second.page.keyboard.down('Space');
  let 飞行高度 = 0;
  try {
    await second.page.waitForFunction(() => (window.__leonidaWorld?.快照?.self?.position?.y ?? 0) >= 40, null, { timeout: 20000 });
  } finally {
    飞行高度 = await second.page.evaluate(() => window.__leonidaWorld?.快照?.self?.position?.y ?? 0);
    await second.page.keyboard.up('Space');
  }
  await 断言(飞行高度 >= 40, `HELICOPTER_ALTITUDE_LOW:${飞行高度}`, second.page, `直升机按住空格 20 秒只到 ${飞行高度} 米`);
  await second.page.evaluate(() => window.dispatchEvent(new Event('leonida:parachute')));
  await second.page.waitForFunction(() => window.__leonidaWorld?.快照?.self?.本地模式 === 'parachute', null, { timeout: 10000 });
  await second.page.screenshot({ path: './临时文件/qa-app/multiplayer-parachute.png' });
  await second.page.waitForTimeout(15000);
  for (const page of [first.page, second.page]) await 传送到(page, '场所入口:shang-dian-DangPu');
  await first.page.evaluate(() => window.__leonidaWorld?.发送动作('shop:buy', { itemId: 'pistol' }));
  await first.page.waitForTimeout(500);
  await first.page.evaluate(() => window.__leonidaWorld?.发送动作('weapon:equip', { weaponId: 'pistol' }));
  await first.page.waitForFunction(() => window.__leonidaWorld?.快照?.self?.weapon === 'pistol', null, { timeout: 10000 });
  await first.page.keyboard.down('Tab');
  let 轮盘打开 = true;
  try {
    await first.page.waitForFunction(() => {
      const 根 = document.getElementById('weapon-wheel');
      return !!根 && !根.classList.contains('hidden') && 根.querySelectorAll('.leonida-wheel-slot[data-weapon]').length > 0;
    }, null, { timeout: 10000 });
  } catch {
    轮盘打开 = false;
  }
  const 轮盘诊断 = await first.page.evaluate(() => {
    const 根 = document.getElementById('weapon-wheel');
    return { 存在: !!根, 隐藏: 根 ? 根.classList.contains('hidden') : null, 槽数: 根 ? 根.querySelectorAll('.leonida-wheel-slot').length : 0, 带武器属性: 根 ? 根.querySelectorAll('.leonida-wheel-slot[data-weapon]').length : 0 };
  });
  await 断言(轮盘打开, 'WEAPON_WHEEL_DOM_MISSING', first.page, `轮盘未按新契约渲染：${JSON.stringify(轮盘诊断)}`);
  const 轮盘 = await first.page.evaluate(() => {
    const 根 = document.getElementById('weapon-wheel');
    const 槽们 = [...根.querySelectorAll('.leonida-wheel-slot')].map(节点 => ({ 槽: Number(节点.dataset.slot), 武器: 节点.dataset.weapon || '', 拥有: 节点.dataset.owned === '1' }));
    const 拥有表 = window.__leonidaWorld?.快照?.self?.weapons ?? {};
    const 期望 = 槽们.filter(项 => 项.武器 && (项.武器 === 'fists' || Boolean(拥有表[项.武器]))).map(项 => 项.武器).sort();
    const 实得 = 槽们.filter(项 => 项.拥有).map(项 => 项.武器).sort();
    return { 槽数: 槽们.length, 期望, 实得 };
  });
  const 轮盘缺项 = [
    轮盘.槽数 === 8 ? '' : `槽位应为 8、实测 ${轮盘.槽数}`,
    JSON.stringify(轮盘.实得) === JSON.stringify(轮盘.期望) ? '' : `已拥有槽 ${JSON.stringify(轮盘.实得)} 与武器表 ${JSON.stringify(轮盘.期望)} 不一致`,
    轮盘.实得.length >= 2 ? '' : `已拥有槽只有 ${轮盘.实得.length} 个`,
    轮盘.实得.includes('pistol') ? '' : '已拥有槽里没有 pistol'
  ].filter(Boolean);
  await 断言(轮盘缺项.length === 0, 'WEAPON_WHEEL_OWNED_COUNT_INVALID', first.page, `轮盘契约不成立：${轮盘缺项.join('；')}`);
  await first.page.screenshot({ path: './临时文件/qa-app/weapon-wheel.png' });
  await first.page.keyboard.up('Tab');
  await first.page.keyboard.press('KeyP');
  await first.page.waitForFunction(() => !document.getElementById('phone-system')?.classList.contains('hidden'));
  await 解锁手机(first.page);
  await first.page.evaluate(() => localStorage.setItem('leonida.language', 'en-US'));
  await first.page.reload({ waitUntil: 'domcontentloaded' });
  await first.page.waitForFunction(() => document.getElementById('loading-overlay')?.classList.contains('hidden') && document.getElementById('entry-screen')?.classList.contains('hidden'), null, { timeout: 60000 });
  const 引导 = first.page.locator('#tutorial-panel');
  if (await 引导.isVisible()) {
    for (let index = 0; index < 4; index++) await first.page.locator('#tutorial-next').click();
  }
  await first.page.keyboard.press('KeyP');
  await first.page.waitForFunction(() => !document.getElementById('phone-system')?.classList.contains('hidden'));
  await 解锁手机(first.page);
  const 读主屏 = () => first.page.evaluate(() => {
    const 网格 = document.querySelector('.phone-grid');
    return { 页数: Number(网格?.dataset.phonePages ?? 0), 应用数: Number(网格?.dataset.phoneCount ?? 0), 页: Number(网格?.dataset.phonePage ?? 0) };
  });
  const 主屏 = await 读主屏();
  const 分页缺项 = [
    主屏.页数 === Math.ceil(主屏.应用数 / 每页应用数) ? '' : `页数应为 ceil(应用数 ${主屏.应用数} / 每页 ${每页应用数}) = ${Math.ceil(主屏.应用数 / 每页应用数)}、实测 ${主屏.页数}`,
    主屏.页 === 0 ? '' : `首次打开应停在第 1 页、实测第 ${主屏.页 + 1} 页`,
    主屏.应用数 >= 14 ? '' : `应用数 ${主屏.应用数} 少于下界 14（应用被静默删掉了）`
  ].filter(Boolean);
  await 断言(分页缺项.length === 0, 'PHONE_HOME_PAGING_INVALID', first.page, `手机主屏分页异常：${分页缺项.join('；')}（${JSON.stringify(主屏)}）`);
  const 轨迹 = [{ 页: 主屏.页, 页数: 主屏.页数 }];
  const 下一页 = first.page.locator('[data-phone-pager="next"]');
  for (let 步 = 0; 步 < 主屏.页数 + 1; 步 += 1) {
    if (await 下一页.count() === 0 || await 下一页.first().isDisabled()) break;
    await 下一页.first().click();
    const 态 = await 读主屏();
    轨迹.push({ 页: 态.页, 页数: 态.页数 });
  }
  const 翻页缺项 = [];
  for (let 序 = 1; 序 < 轨迹.length; 序 += 1) {
    if (轨迹[序].页数 !== 轨迹[0].页数) 翻页缺项.push(`翻页时总页数从 ${轨迹[0].页数} 变成 ${轨迹[序].页数}`);
    if (轨迹[序].页 !== 轨迹[序 - 1].页 + 1) 翻页缺项.push(`第 ${序} 次点下一页应从第 ${轨迹[序 - 1].页 + 1} 页到第 ${轨迹[序 - 1].页 + 2} 页、实测第 ${轨迹[序].页 + 1} 页`);
  }
  if (轨迹.length !== 主屏.页数) 翻页缺项.push(`点下一页只能走 ${轨迹.length - 1} 步到末页、应有 ${主屏.页数 - 1} 步`);
  const 末轨迹 = 轨迹[轨迹.length - 1];
  if (末轨迹.页 !== 主屏.页数 - 1) 翻页缺项.push(`末页应停在第 ${主屏.页数} 页、实测第 ${末轨迹.页 + 1} 页`);
  if (主屏.页数 > 1 && await 下一页.count() === 0) 翻页缺项.push('多页时主屏没有下一页按钮');
  if (await 下一页.count() > 0 && !(await 下一页.first().isDisabled())) 翻页缺项.push('末页的下一页按钮仍可点');
  if (await 下一页.count() > 0) {
    await 下一页.first().click({ force: true });
    const 末 = await 读主屏();
    if (末.页 !== 末轨迹.页) 翻页缺项.push(`末页再点下一页不得越界、实测从第 ${末轨迹.页 + 1} 页跳到第 ${末.页 + 1} 页`);
  }
  await 断言(翻页缺项.length === 0, 'PHONE_HOME_PAGING_INVALID', first.page, `手机主屏翻页异常：${翻页缺项.join('；')}（轨迹 ${JSON.stringify(轨迹)}）`);
  await 断言(await 打开手机应用(first.page, 'photos'), 'PHONE_APP_MISSING', first.page, '手机主屏翻页后仍找不到相册应用（photos）');
  await first.page.locator('#phone-content button', { hasText: 'TAKE PHOTO' }).click();
  const 照片数 = await first.page.locator('.phone-gallery img').count();
  await 断言(await 手机返回(first.page), 'PHONE_BACK_MISSING', first.page, '手机应用页没有返回按钮');
  await 断言(await 打开手机应用(first.page, 'bank'), 'PHONE_APP_MISSING', first.page, '手机主屏翻页后仍找不到银行应用');
  const 银行状态 = await first.page.locator('.phone-bank').getAttribute('class');
  await 断言(银行状态?.includes('phone-state-ready'), 'PHONE_BANK_NOT_READY', first.page, `手机银行 class 是 ${银行状态}`);
  await 断言(await 手机返回(first.page), 'PHONE_BACK_MISSING', first.page, '手机应用页没有返回按钮');
  await 断言(await 打开手机应用(first.page, 'music'), 'PHONE_APP_MISSING', first.page, '手机主屏翻页后仍找不到音乐应用');
  const 音乐页事实 = await first.page.evaluate(() => {
    const 曲目们 = [...document.querySelectorAll('#phone-content .phone-waink-track-play[data-radio-track]')];
    const 每台曲目数 = {};
    for (const 按钮 of 曲目们) 每台曲目数[按钮.dataset.radioStation ?? ''] = (每台曲目数[按钮.dataset.radioStation ?? ''] ?? 0) + 1;
    return {
      就绪: document.querySelector('#phone-content')?.dataset.phoneMusic === 'ready',
      电台行数: document.querySelectorAll('#phone-content .phone-radio-pick').length,
      曲目数: 曲目们.length,
      曲目缺轨数: 曲目们.filter(按钮 => !按钮.dataset.radioTrack).length,
      曲目禁用数: 曲目们.filter(按钮 => 按钮.disabled).length,
      状态行: document.querySelector('#phone-content .phone-radio-status')?.textContent?.trim() ?? '',
      每台曲目数
    };
  });
  const 音乐期望 = { 电台数: 电台表.length, 每台曲目数: Object.fromEntries(电台表.map((定义, 序) => [String(序), 定义.曲目键.length])) };
  const 音乐页判定 = 判音乐页状态(音乐页事实, 音乐期望);
  await 断言(音乐页判定.通过, 'MUSIC_PAGE_STATE_INVALID', first.page, `音乐页状态异常：${音乐页判定.缺}`);
  await first.page.locator('#phone-content [data-radio-track]').first().click();
  const 音乐曲目事实 = await first.page.evaluate(() => ({
    按下数: document.querySelectorAll('#phone-content [data-radio-track][aria-pressed="true"]').length,
    开启: document.querySelector('#phone-content .phone-music')?.dataset.radioOn ?? null,
    状态行: document.querySelector('#phone-content .phone-radio-status')?.textContent?.trim() ?? ''
  }));
  const 音乐曲目判定 = 判音乐曲目状态(音乐曲目事实);
  await 断言(音乐曲目判定.通过, 'MUSIC_TRACK_STATE_INVALID', first.page, `音乐曲目状态异常：${音乐曲目判定.缺}`);
  await 断言(await 手机返回(first.page), 'PHONE_BACK_MISSING', first.page, '手机应用页没有返回按钮');
  await 断言(await 打开手机应用(first.page, 'photos'), 'PHONE_APP_MISSING', first.page, '手机主屏翻页后仍找不到相册应用');
  const 分享按钮数 = await first.page.locator('.phone-photo-share').count();
  await 断言(分享按钮数 === 1, 'PHOTO_SHARE_BUTTON_MISSING', first.page, `照片分享按钮数量是 ${分享按钮数}`);
  await 断言(await 手机返回(first.page), 'PHONE_BACK_MISSING', first.page, '手机应用页没有返回按钮');
  await 断言(await 打开手机应用(first.page, 'ringtones'), 'PHONE_APP_MISSING', first.page, '手机主屏翻页后仍找不到铃声应用');
  await 点手机按钮(first.page, '[data-ringtone-play="来电"]');
  await 点手机按钮(first.page, '#phone-content button', 'Simulate call');
  await 点手机按钮(first.page, '#phone-content button', 'Hang up');
  await 断言((await first.page.locator('#phone-content').innerText()).includes('Hang up'), 'RINGTONE_CALL_STATE_MISSING', first.page, '铃声页没有 Hang up 状态');
  await first.page.reload({ waitUntil: 'domcontentloaded' });
  await first.page.waitForFunction(() => document.getElementById('loading-overlay')?.classList.contains('hidden') && document.getElementById('entry-screen')?.classList.contains('hidden'), null, { timeout: 60000 });
  await first.page.keyboard.press('KeyP');
  await first.page.waitForFunction(() => !document.getElementById('phone-system')?.classList.contains('hidden'));
  await 解锁手机(first.page);
  await 断言(await 打开手机应用(first.page, 'shorts'), 'PHONE_APP_MISSING', first.page, '手机主屏翻页后仍找不到短视频应用');
  const 短视频条数 = await first.page.locator('#phone-content [data-shorts-action="like"]').count();
  let 短视频分支;
  if (短视频条数 > 0) {
    await first.page.locator('#phone-content [data-shorts-action="like"]').first().click();
    await 断言((await first.page.locator('#phone-content [data-shorts-action="like"]').first().getAttribute('aria-pressed')) === 'true', 'SHORTS_LIKE_FAILED', first.page, '短视频点赞后 aria-pressed 不是 true');
    await first.page.locator('#phone-content input[type="text"]').first().fill('测试评论');
    await first.page.locator('#phone-content [data-shorts-action="send"]').first().click();
    await 断言((await first.page.locator('.phone-shorts-comments').first().innerText()).includes('测试评论'), 'SHORTS_COMMENT_FAILED', first.page, '短视频评论没有出现在评论列表里');
    短视频分支 = `有点赞（${短视频条数} 条）`;
  } else {
    const 短视频文本 = await first.page.locator('#phone-content').innerText();
    await 断言(['No new videos yet', '还没有新的视频'].some(文案 => 短视频文本.includes(文案)), 'SHORTS_EMPTY_STATE_MISSING', first.page, `没有可用短视频时应给空态文案，实测 ${短视频文本.slice(0, 120)}`);
    短视频分支 = '空态';
  }
  await first.page.reload({ waitUntil: 'domcontentloaded' });
  await first.page.waitForFunction(() => document.getElementById('loading-overlay')?.classList.contains('hidden') && document.getElementById('entry-screen')?.classList.contains('hidden'), null, { timeout: 60000 });
  await first.page.keyboard.press('KeyP');
  await first.page.waitForFunction(() => !document.getElementById('phone-system')?.classList.contains('hidden'));
  await 解锁手机(first.page);
  await 断言(await 打开手机应用(first.page, 'news'), 'PHONE_APP_MISSING', first.page, '手机主屏翻页后仍找不到新闻应用');
  await 点手机按钮(first.page, '[data-news-id]');
  await 断言(await first.page.locator('.phone-article').isVisible(), 'NEWS_ARTICLE_MISSING', first.page, '点开新闻后正文不可见');
  await 断言((await first.page.locator('.phone-article').innerText()).trim().length > 8, 'NEWS_ARTICLE_EMPTY', first.page, '新闻正文为空');
  await first.page.locator('#phone-close').click();
  const 截图结果 = { lucia: await 稳妥截图(first.page, './临时文件/qa-app/multiplayer-lucia.png'), jason: await 稳妥截图(second.page, './临时文件/qa-app/multiplayer-jason.png') };
  if (!截图结果.lucia || !截图结果.jason) console.error(`截图缺失：${JSON.stringify(截图结果)}`);
  for (const [id, data] of [['lucia', first], ['jason', second]]) results.push({ id, errors: data.errors, warnings: data.warnings, 照片数: id === 'lucia' ? 照片数 : null, 人物: id === 'jason' ? 人物 : null, 快艇场景: id === 'jason' ? 快艇场景 : null, 飞行高度: id === 'jason' ? 飞行高度 : null, 银行状态: id === 'lucia' ? 银行状态 : null, 音乐: id === 'lucia' ? { 电台行数: 音乐页判定.电台行数, 应电台数: 音乐页判定.应电台数, 曲目数: 音乐页判定.曲目数, 应曲目总数: 音乐页判定.应曲目总数, 按下数: 音乐曲目判定.按下数 } : null, 短视频分支: id === 'lucia' ? 短视频分支 : null, 截图: 截图结果 });
  await 断言(移动 && Math.abs(移动.z) >= 0.1, 'REMOTE_MOVEMENT_NOT_VISIBLE', second.page, `另一个客户端看到的位置是 ${JSON.stringify(移动)}`);
  await 断言(照片数 === 1, 'MULANJIYUAN_CAPTURE_FAILED', first.page, `拍照后相册里有 ${照片数} 张`);
  await 断言(![...first.errors, ...second.errors, ...first.warnings, ...second.warnings].length, 'BROWSER_DIAGNOSTICS_FAILED', second.page, JSON.stringify([...first.errors, ...second.errors].slice(0, 5)));
  await first.context.close();
  await second.context.close();
} catch (错误) {
  const 说明 = 错误?.message ?? String(错误);
  console.error(`联机验收中断：${说明}
${错误?.stack ?? ''}`);
  清理记录.push(`中断：${说明}`);
  for (const page of 页面们) {
    const 帧 = await 失败留帧(page, '联机验收中断', 说明);
    if (帧?.图) console.error(`当帧截图：${帧.图}`);
  }
  results.push({ id: '脚本中断', errors: [说明] });
  process.exitCode = 1;
} finally {
  await 收尾清理({ 浏览器: browser, 服务们: 服务, 桥: bridge, 端口们: [世界端口, QA端口], 记录: 清理记录 });
  if (清理记录.some(项 => String(项).startsWith('GATE_LEAK_VITE'))) { console.error('GATE_LEAK_VITE：收尾后端口仍有 LISTEN，退出码按失败算'); process.exitCode = 1; }
  await mkdir('./临时文件/qa-app', { recursive: true });
  await writeFile('./临时文件/qa-app/multiplayer-results.json', JSON.stringify(results, null, 2));
  await writeFile('./临时文件/qa-app/multiplayer-清理.json', JSON.stringify({ 清理: 清理记录 }, null, 2));
}

if (process.exitCode) console.log(JSON.stringify({ status: 'failed', results }, null, 2));
else console.log(JSON.stringify({ status: 'ok', results }, null, 2));
