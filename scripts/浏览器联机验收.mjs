import { chromium } from 'playwright';
import { 清理旧临时配置目录, 杀残留取证浏览器 } from './浏览器收尸.mjs';
清理旧临时配置目录();
import { mkdir, writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';
import { spawn, execSync } from 'node:child_process';
import { resolve } from 'node:path';

process.env.GTA6_JWT_SECRET ||= 'local-development-secret-change-me-32-bytes-minimum';
const require = createRequire(import.meta.url);
const tsx = require.resolve('tsx/esm/api');
const { tsImport } = await import(pathToFileURL(tsx).href);
const { 本地账号桥 } = await tsImport(pathToFileURL(resolve('server/persistence/账号桥接.ts')).href, import.meta.url);

process.env.GTA6_JWT_SECRET ||= 'local-development-secret-change-me-32-bytes-minimum';
const bridge = 本地账号桥();
const firstToken = bridge.sign('11111111-1111-4111-8111-111111111111', 'LUCIA_TEST');
const secondToken = bridge.sign('22222222-2222-4222-8222-222222222222', 'JASON_TEST');
const QA端口 = 5175;
const 地址 = process.env.GTA6_QA_URL || `http://127.0.0.1:${QA端口}/`;
const 服务 = [];
async function 确保服务() {
  try {
    const response = await fetch(地址, { signal: AbortSignal.timeout(1000) });
    if (response.ok) return;
  } catch {}
  for (const port of [8787, QA端口]) {
    try {
      const output = execSync(`netstat -ano | findstr ":${port} .*LISTENING"`, { encoding: 'utf8', shell: 'cmd.exe' });
      const pids = [...new Set(output.split('\n').map(line => line.trim().split(/\s+/).pop()).filter(pid => /^\d+$/.test(pid)))];
      for (const pid of pids) {
        const command = execSync(`powershell -NoProfile -Command "(Get-CimInstance Win32_Process -Filter 'ProcessId=${pid}').CommandLine"`, { encoding: 'utf8' });
        if (/GTA6%E5%86%85%E6%B5%8B%E7%89%88|GTA6内测版|世界服务|vite\.js/i.test(command) && !/和我恋爱吧|lianaiba/i.test(command)) execSync(`taskkill /PID ${pid} /T /F`, { stdio: 'ignore', shell: 'cmd.exe' });
      }
    } catch {}
  }
  const 环境 = { ...process.env, GTA6_ACCOUNT_MODE: 'local', GTA6_SQLITE_PATH: resolve('临时文件/qa-app/multiplayer.sqlite'), GTA6_JWT_SECRET: process.env.GTA6_JWT_SECRET || 'local-development-secret-change-me-32-bytes-minimum' };
  for (const [port, args] of [[8787, ['--import', 'tsx', 'server/网络/世界服务.ts']], [QA端口, ['node_modules/vite/bin/vite.js', '--port', String(QA端口), '--host', '127.0.0.1', '--strictPort']]]) 服务.push({ process: spawn(process.execPath, [...args], { stdio: 'ignore', env: 环境 }), port });
  await new Promise(resolve => setTimeout(resolve, 800));
  for (let index = 0; index < 90; index++) {
    await new Promise(resolve => setTimeout(resolve, 500));
    try { const response = await fetch(地址, { signal: AbortSignal.timeout(1000) }); if (response.ok) return; } catch {}
  }
  throw new Error('QA_SERVICE_START_FAILED');
}
await 确保服务();
const browser = await chromium.launch({ executablePath: process.env.GTA6_CHROME_PATH || 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: false, args: ['--enable-unsafe-webgpu', '--ignore-gpu-blocklist', '--enable-features=Vulkan', '--no-first-run', '--no-default-browser-check', '--mute-audio'] });
const results = [];
async function 建立页面(token, character) {
  const context = await browser.newContext({ viewport: { width: 1280, height: 720 } });
  await context.addInitScript(({ token, character }) => { localStorage.setItem('leonida.token', token); localStorage.setItem('leonida.character', character); localStorage.setItem('leonida.tutorial.enabled', '0'); localStorage.setItem('leonida.autoLogin', '1'); localStorage.setItem('leonida.language', 'en-US'); }, { token, character });
  const page = await context.newPage();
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
    await page.screenshot({ path: './临时文件/qa-app/multiplayer-timeout.png' });
    console.log('超时状态', await page.evaluate(() => ({
      loading: document.getElementById('loading-overlay')?.className,
      entry: document.getElementById('entry-screen')?.className,
      text: document.body.innerText.slice(0, 800),
      世界键: Object.keys(window.__leonidaWorld || {}),
     世界状态: window.__leonidaWorld ? { 已启动: window.__leonidaWorld.已启动, 已同步出生: window.__leonidaWorld.已同步出生, 有快照: !!window.__leonidaWorld.快照, 位置: window.__leonidaWorld.快照?.self?.position, 控制位置: window.__game?.controllerManager?.getActiveEntity?.()?.position, 同步方法: typeof window.__leonidaWorld.同步出生位置 } : null,
      游戏键: Object.keys(window.__game || {}),
      控制方法: window.__game?.controllerManager ? { setMode: typeof window.__game.controllerManager.setMode, teleport: typeof window.__game.controllerManager.teleportActiveTo } : null
    })));
    throw error;
  }
  if (!(await page.evaluate(() => document.getElementById('entry-screen')?.classList.contains('hidden')))) {
    await page.locator('#entry-wechat').click();
    await page.locator('#login-phone').fill('13800138000');
    await page.locator('#login-password').fill('test-password');
    await page.locator('#login-submit').click();
    await page.waitForFunction(() => document.getElementById('entry-screen')?.classList.contains('hidden') && document.getElementById('auth-screen')?.classList.contains('hidden'), null, { timeout: 60000 });
  }
  await page.waitForFunction(() => document.getElementById('entry-screen')?.classList.contains('hidden'));
  return { context, page, errors, warnings };
}
try {
  const first = await 建立页面(firstToken, 'lucia');
  const second = await 建立页面(secondToken, 'jason');
  await second.page.waitForFunction(() => document.getElementById('hud-players')?.textContent?.includes('2'), null, { timeout: 15000 });
  await first.page.keyboard.down('KeyW');
  await first.page.waitForTimeout(1200);
  await first.page.keyboard.up('KeyW');
  await second.page.waitForTimeout(500);
  const 移动 = await second.page.evaluate(() => window.__leonidaLatestPlayers?.find(player => player.id === '11111111-1111-4111-8111-111111111111')?.position);
  for (const page of [first.page, second.page]) {
    await page.evaluate(() => window.dispatchEvent(new CustomEvent('leonida:teleport-request', { detail: 'haibin' })));
    await page.waitForFunction(() => Math.abs((window.__leonidaWorld?.快照?.self?.position?.x ?? 0) + 1858.3) < 1, null, { timeout: 10000 });
  }
  await second.page.waitForTimeout(500);
  try {
    await second.page.waitForFunction(() => window.__leonidaRemotePlayers?.角色池?.some(role => role.已加载 && role.资源.root.children.length > 0 && role.资源.root.visible), null, { timeout: 30000 });
  } catch {
    console.log('远端角色状态', await second.page.evaluate(() => ({ 自己: window.__leonidaSelfId, 玩家: window.__leonidaLatestPlayers, 池: window.__leonidaRemotePlayers?.角色池?.map(role => ({ 已加载: role.已加载, 可见: role.group.visible, 子节点: role.资源.root.children.length, 当前位置: role.group.position })) })));
    throw new Error('REMOTE_CHARACTER_NOT_VISIBLE');
  }
  const 人物 = await second.page.evaluate(() => window.__leonidaRemotePlayers?.角色池?.filter(role => role.已加载).map(role => ({ character: role.character, meshes: role.资源.root.children.length, animation: role.资源.current })) || []);
  const 快艇场景 = await second.page.evaluate(() => {
    const 场景 = window.__game?.scene;
    let 找到 = false;
    场景?.traverse(object => { if ((object.name === 'PlayerBoat' || object.name.startsWith('服务器载具:')) && object.visible) 找到 = true; });
    return 找到;
  });
  if (!快艇场景) throw new Error('BOAT_SCENE_NOT_VISIBLE');
  await second.page.waitForTimeout(1200);
  await second.page.evaluate(() => window.dispatchEvent(new CustomEvent('leonida:teleport-request', { detail: 'helipad' })));
  await second.page.waitForFunction(() => {
    const pos = window.__leonidaWorld?.快照?.self?.position;
    return pos && Math.abs(pos.x + 310.3) < 2 && Math.abs(pos.z - 477) < 2;
  }, null, { timeout: 10000 });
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
  if (飞行高度 < 40) throw new Error(`HELICOPTER_ALTITUDE_LOW:${飞行高度}`);
  await second.page.evaluate(() => window.dispatchEvent(new Event('leonida:parachute')));
  await second.page.waitForFunction(() => window.__leonidaWorld?.快照?.self?.本地模式 === 'parachute', null, { timeout: 10000 });
  await second.page.screenshot({ path: './临时文件/qa-app/multiplayer-parachute.png' });
  await second.page.waitForTimeout(15000);
  for (const page of [first.page, second.page]) {
    await page.evaluate(() => window.dispatchEvent(new CustomEvent('leonida:teleport-request', { detail: 'shizhongxin' })));
    await page.waitForFunction(() => Math.abs((window.__leonidaWorld?.快照?.self?.position?.x ?? 0) - 4) < 1, null, { timeout: 10000 });
  }
  await first.page.evaluate(() => window.__leonidaWorld?.发送动作('shop:buy', { itemId: 'pistol' }));
  await first.page.waitForTimeout(500);
  await first.page.evaluate(() => window.__leonidaWorld?.发送动作('weapon:equip', { weaponId: 'pistol' }));
  await first.page.waitForFunction(() => window.__leonidaWorld?.快照?.self?.weapon === 'pistol', null, { timeout: 10000 });
  await first.page.keyboard.press('Tab');
  const 轮盘可用 = await first.page.locator('#weapon-wheel-grid button:not(:disabled)').count();
  if (轮盘可用 < 2) throw new Error('WEAPON_WHEEL_OWNED_COUNT_INVALID');
  await first.page.screenshot({ path: './临时文件/qa-app/weapon-wheel.png' });
  await first.page.keyboard.press('Tab');
  await first.page.keyboard.press('ArrowUp');
  await first.page.waitForFunction(() => !document.getElementById('phone-system')?.classList.contains('hidden'));
  await first.page.evaluate(() => localStorage.setItem('leonida.language', 'en-US'));
  await first.page.reload({ waitUntil: 'domcontentloaded' });
  await first.page.waitForFunction(() => document.getElementById('loading-overlay')?.classList.contains('hidden') && document.getElementById('entry-screen')?.classList.contains('hidden'), null, { timeout: 60000 });
  const 引导 = first.page.locator('#tutorial-panel');
  if (await 引导.isVisible()) {
    for (let index = 0; index < 4; index++) await first.page.locator('#tutorial-next').click();
  }
  await first.page.keyboard.press('ArrowUp');
  await first.page.waitForFunction(() => !document.getElementById('phone-system')?.classList.contains('hidden'));
  await first.page.locator('#phone-content button', { hasText: 'MuLanJiYuan' }).click();
  await first.page.locator('#phone-content button', { hasText: 'TAKE PHOTO' }).click();
  const 照片数 = await first.page.locator('.phone-gallery img').count();
  await first.page.locator('#phone-content button', { hasText: 'BACK' }).click();
  await first.page.locator('[data-phone-app="bank"]').click();
  const 银行状态 = await first.page.locator('.phone-bank').getAttribute('class');
  if (!银行状态?.includes('phone-state-ready')) throw new Error('PHONE_BANK_NOT_READY');
  await first.page.locator('#phone-content button', { hasText: 'BACK' }).click();
  await first.page.locator('[data-phone-app="music"]').click();
  const 音乐缺失 = await first.page.locator('[data-track]').evaluateAll(buttons => buttons.every(button => button.disabled && button.textContent?.includes('Track not acquired')));
  if (!音乐缺失) throw new Error('MUSIC_MISSING_STATE_INVALID');
  await first.page.locator('#phone-content button', { hasText: 'BACK' }).click();
  await first.page.locator('[data-phone-app="photos"]').click();
  const 分享按钮数 = await first.page.locator('.phone-photo-share').count();
  if (分享按钮数 !== 1) throw new Error('PHOTO_SHARE_BUTTON_MISSING');
  await first.page.locator('#phone-content button', { hasText: 'BACK' }).click();
  await first.page.locator('[data-phone-app="ringtones"]').click();
  await first.page.locator('#phone-content button', { hasText: 'Preview' }).click();
  await first.page.locator('#phone-content button', { hasText: 'Simulate call' }).click();
  await first.page.locator('#phone-content button', { hasText: 'Hang up' }).click();
  if (!(await first.page.locator('#phone-content').innerText()).includes('Hang up')) throw new Error('RINGTONE_CALL_STATE_MISSING');
  await first.page.reload({ waitUntil: 'domcontentloaded' });
  await first.page.waitForFunction(() => document.getElementById('loading-overlay')?.classList.contains('hidden') && document.getElementById('entry-screen')?.classList.contains('hidden'), null, { timeout: 60000 });
  await first.page.keyboard.press('ArrowUp');
  await first.page.waitForFunction(() => !document.getElementById('phone-system')?.classList.contains('hidden'));
  await first.page.locator('[data-phone-app="shorts"]').click();
  await first.page.locator('#phone-content button', { hasText: 'Like' }).first().click();
  if (!(await first.page.locator('#phone-content button', { hasText: 'Like' }).first().getAttribute('aria-pressed'))?.includes('true')) throw new Error('SHORTS_LIKE_FAILED');
  await first.page.locator('#phone-content input[type="text"]').first().fill('测试评论');
  await first.page.locator('#phone-content button', { hasText: 'Post' }).first().click();
  if (!(await first.page.locator('#phone-content').innerText()).includes('测试评论')) throw new Error('SHORTS_COMMENT_FAILED');
  await first.page.reload({ waitUntil: 'domcontentloaded' });
  await first.page.waitForFunction(() => document.getElementById('loading-overlay')?.classList.contains('hidden') && document.getElementById('entry-screen')?.classList.contains('hidden'), null, { timeout: 60000 });
  await first.page.keyboard.press('ArrowUp');
  await first.page.waitForFunction(() => !document.getElementById('phone-system')?.classList.contains('hidden'));
  await first.page.locator('[data-phone-app="news"]').click();
  await first.page.locator('#phone-content button').first().click();
  if (!(await first.page.locator('.phone-article').isVisible())) throw new Error('NEWS_ARTICLE_MISSING');
  await first.page.locator('#phone-close').click();
  await first.page.screenshot({ path: './临时文件/qa-app/multiplayer-lucia.png' });
  await second.page.screenshot({ path: './临时文件/qa-app/multiplayer-jason.png' });
  for (const [id, data] of [['lucia', first], ['jason', second]]) results.push({ id, errors: data.errors, warnings: data.warnings, 照片数: id === 'lucia' ? 照片数 : null, 人物: id === 'jason' ? 人物 : null, 快艇场景: id === 'jason' ? 快艇场景 : null, 飞行高度: id === 'jason' ? 飞行高度 : null, 银行状态: id === 'lucia' ? 银行状态 : null, 音乐缺失: id === 'lucia' ? 音乐缺失 : null });
  if (!移动 || Math.abs(移动.z) < 0.1) throw new Error('REMOTE_MOVEMENT_NOT_VISIBLE');
  if (照片数 !== 1) throw new Error('MULANJIYUAN_CAPTURE_FAILED');
  if ([...first.errors, ...second.errors, ...first.warnings, ...second.warnings].length) throw new Error('BROWSER_DIAGNOSTICS_FAILED');
  await first.context.close(); await second.context.close();
} finally {
  await browser.close();
  杀残留取证浏览器();
  for (const item of 服务) {
    if (process.platform === 'win32' && item.process.pid) spawn('taskkill', ['/pid', String(item.process.pid), '/T', '/F'], { stdio: 'ignore' });
    item.process.kill();
  }
  bridge.关闭();
}
await mkdir('./临时文件/qa-app', { recursive: true });
await writeFile('./临时文件/qa-app/multiplayer-results.json', JSON.stringify(results, null, 2));
console.log(JSON.stringify({ status: 'ok', results }, null, 2));
