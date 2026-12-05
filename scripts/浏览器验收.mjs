import { chromium } from 'playwright';
import { 清理旧临时配置目录 } from './浏览器收尸.mjs';
import { 确保端口可用, 失败留帧, 收尾清理, 检查验收前提 } from './浏览器守则.mjs';
import { mkdir, writeFile } from 'node:fs/promises';
import { existsSync, readFileSync } from 'node:fs';
import { spawn } from 'node:child_process';

清理旧临时配置目录();

const QA端口 = Number(process.env.GTA6_DEV_PORT || 5175);
const 世界端口 = Number(process.env.GTA6_WORLD_PORT || 8787);
const 地址 = process.env.GTA6_QA_URL || `http://127.0.0.1:${QA端口}/GTA6/`;
const 临时服务 = [];
const results = [];
const 清理记录 = [];
let browser = null;

function 点环境文件() {
  try {
    if (!existsSync('.env')) return {};
    const 变量 = {};
    for (const 行 of readFileSync('.env', 'utf8').split('\n')) {
      const 匹配 = 行.match(/^\s*([A-Za-z_][A-Za-z0-9_]*)\s*=(.*)\s*$/);
      if (匹配 && !(匹配[1] in process.env)) 变量[匹配[1]] = 匹配[2].trim();
    }
    return 变量;
  } catch { return {}; }
}

async function 确保服务() {
  检查验收前提();
  const 回收 = await 确保端口可用([QA端口, 世界端口]);
  for (const 项 of 回收.回收) console.log(`回收本项目上一轮残留：端口 ${项.端口} PID ${项.进程号}（${项.进程名}）`);
  try {
    const response = await fetch(地址, { signal: AbortSignal.timeout(1500) });
    if (response.ok && (await response.text()).includes('GRAND THEFT AUTO VI')) return;
  } catch {}
  const command = process.execPath;
  const 基础环境 = { ...点环境文件(), ...process.env, FORCE_COLOR: '0', GTA6_JWT_SECRET: process.env.GTA6_JWT_SECRET || 'local-development-secret-change-me-32-bytes-minimum' };
  临时服务.push(spawn(command, ['--import', 'tsx', 'server/网络/世界服务.ts'], { stdio: 'ignore', shell: false, env: 基础环境 }));
  临时服务.push(spawn(command, ['node_modules/vite/bin/vite.js', '--port', String(QA端口), '--host', '127.0.0.1', '--strictPort'], { stdio: 'ignore', shell: false, env: 基础环境 }));
  for (let index = 0; index < 90; index++) {
    await new Promise(resolve => setTimeout(resolve, 500));
    try {
      const response = await fetch(地址, { signal: AbortSignal.timeout(1000) });
      if (response.ok && (await response.text()).includes('GRAND THEFT AUTO VI')) return;
    } catch {}
  }
  throw new Error(`QA_SERVICE_START_FAILED：本轮起的服务 45 秒内没有响应页面，先看端口 ${世界端口} / ${QA端口} 与服务端日志`);
}

const 认证上游 = process.env.GTA6_AUTH_ORIGIN || 'http://127.0.0.1:3200';

const 人机字模 = {
  A: ['01110', '10001', '10001', '11111', '10001', '10001', '10001'], B: ['11110', '10001', '10001', '11110', '10001', '10001', '11110'],
  C: ['01110', '10001', '10000', '10000', '10000', '10001', '01110'], D: ['11110', '10001', '10001', '10001', '10001', '10001', '11110'],
  E: ['11111', '10000', '10000', '11110', '10000', '10000', '11111'], F: ['11111', '10000', '10000', '11110', '10000', '10000', '10000'],
  G: ['01110', '10001', '10000', '10111', '10001', '10001', '01110'], H: ['10001', '10001', '10001', '11111', '10001', '10001', '10001'],
  J: ['00111', '00010', '00010', '00010', '00010', '10010', '01100'], K: ['10001', '10010', '10100', '11000', '10100', '10010', '10001'],
  L: ['10000', '10000', '10000', '10000', '10000', '10000', '11111'], M: ['10001', '11011', '10101', '10101', '10001', '10001', '10001'],
  N: ['10001', '11001', '10101', '10011', '10001', '10001', '10001'], P: ['11110', '10001', '10001', '11110', '10000', '10000', '10000'],
  Q: ['01110', '10001', '10001', '10001', '10101', '10010', '01101'], R: ['11110', '10001', '10001', '11110', '10100', '10010', '10001'],
  S: ['01111', '10000', '10000', '01110', '00001', '00001', '11110'], T: ['11111', '00100', '00100', '00100', '00100', '00100', '00100'],
  U: ['10001', '10001', '10001', '10001', '10001', '10001', '01110'], V: ['10001', '10001', '10001', '10001', '10001', '01010', '00100'],
  W: ['10001', '10001', '10001', '10101', '10101', '11011', '10001'], X: ['10001', '10001', '01010', '00100', '01010', '10001', '10001'],
  Y: ['10001', '10001', '01010', '00100', '00100', '00100', '00100'], Z: ['11111', '00001', '00010', '00100', '01000', '10000', '11111'],
  '2': ['01110', '10001', '00001', '00010', '00100', '01000', '11111'], '3': ['11110', '00001', '00001', '01110', '00001', '00001', '11110'],
  '4': ['00010', '00110', '01010', '10010', '11111', '00010', '00010'], '5': ['11111', '10000', '10000', '11110', '00001', '00001', '11110'],
  '6': ['01110', '10000', '10000', '11110', '10001', '10001', '01110'], '7': ['11111', '00001', '00010', '00100', '01000', '01000', '01000'],
  '8': ['01110', '10001', '10001', '01110', '10001', '10001', '01110'], '9': ['01110', '10001', '10001', '01111', '00001', '00001', '01110']
};

function 点键(点们) { return 点们.sort((甲, 乙) => 甲[1] - 乙[1] || 甲[0] - 乙[0]).map(([x, y]) => `${x},${y}`).join('|'); }

const 人机参考 = new Map();
for (const [字, 行] of Object.entries(人机字模)) {
  const 点 = [];
  for (let y = 0; y < 行.length; y += 1) for (let x = 0; x < 行[y].length; x += 1) if (行[y][x] === '1') 点.push([x, y]);
  人机参考.set(点键(点), 字);
}

function 解码人机答案(svg) {
  const 块 = [...svg.matchAll(/<g transform="translate\(([-\d.]+) ([-\d.]+)\) rotate\(([-\d.]+)\)"[^>]*>([\s\S]*?)<\/g>/g)];
  return 块.map(([, , , , 内]) => {
    const 点 = [...内.matchAll(/<circle cx="([\d.]+)" cy="([\d.]+)"/g)].map(([, x, y]) => [Math.round((Number(x) - 3) / 6), Math.round((Number(y) - 3) / 6)]);
    return 人机参考.get(点键(点)) ?? '?';
  }).join('');
}

async function 上游(路径, 正文, 令牌, 方法) {
  const 响 = await fetch(new URL(路径.replace(/^\/api(?=\/认证\/)/, ''), 认证上游), { method: 方法 ?? (正文 === undefined ? 'GET' : 'POST'), headers: { ...(正文 === undefined ? {} : { 'content-type': 'application/json' }), ...(令牌 ? { authorization: `Bearer ${令牌}` } : {}) }, ...(正文 === undefined ? {} : { body: JSON.stringify(正文) }), signal: AbortSignal.timeout(15000) });
  let 数 = null;
  try { 数 = await 响.json(); } catch {}
  return { 码: 响.status, 数 };
}

function 随机位数(位) { return String(Math.floor(Math.random() * 10 ** 位)).padStart(位, '0'); }

let 一次性账号 = null;
let 注销结果 = null;

async function 准备一次性账号() {
  const 起点 = Date.now();
  const 手机号 = `+8613${随机位数(9)}`;
  const 用户名 = `探针${随机位数(6)}`;
  const 密码 = `Qa${随机位数(6)}Sh`;
  const 挑战 = await 上游('/api/认证/人机挑战?yongTu=zhuCe');
  if (!挑战.数?.cheng_gong) throw new Error(`QA_REGISTER_CHALLENGE_FAILED:${JSON.stringify({ 码: 挑战.码, 值: 挑战.数?.code ?? null })}`);
  const 答案 = 解码人机答案(String(挑战.数.shu_ju?.svg ?? ''));
  if (!/^[ABCDEFGHJKLMNPQRSTUVWXYZ23456789]{4}$/.test(答案)) throw new Error(`QA_REGISTER_CHALLENGE_UNREADABLE:${答案}`);
  const 发送 = await 上游('/api/认证/发送码', { shouJiHao: 手机号, yongTu: 'zhuCe', renJiPiaoJu: 挑战.数.shu_ju.id, renJiDaAn: 答案 });
  if (!发送.数?.cheng_gong) throw new Error(`QA_REGISTER_SEND_CODE_FAILED:${JSON.stringify({ 码: 发送.码, 值: 发送.数?.code ?? null })}`);
  const 注册 = await 上游('/api/认证/注册', { shouJiHao: 手机号, yanZhengMa: process.env.GTA6_QA_SMS_CODE || '123456', yongHuMing: 用户名, miMa: 密码, tongYiXieYi: true, chuShengRiQi: '2000-01-01', jingWai: false, shiQu: 'Asia/Shanghai' });
  if (!注册.数?.cheng_gong) throw new Error(`QA_REGISTER_FAILED:${JSON.stringify({ 码: 注册.码, 值: 注册.数?.code ?? null })}`);
  const 令牌 = String(注册.数.shu_ju?.令牌 ?? '');
  if (!令牌) throw new Error(`QA_REGISTER_NO_TOKEN:${JSON.stringify(Object.keys(注册.数.shu_ju ?? {}))}`);
  一次性账号 = { 手机号, 用户名, 密码, 令牌, 注册毫秒: Date.now() - 起点 };
  return 一次性账号;
}

async function 清理一次性账号() {
  if (!一次性账号?.令牌) return '无账号';
  const 注销 = await 上游('/api/认证/注销', undefined, 一次性账号.令牌, 'DELETE').catch(错误 => ({ 码: 0, 数: { code: String(错误?.message ?? 错误) } }));
  const 复核 = await 上游('/api/认证/登录', { shouJiHao: 一次性账号.手机号, miMa: 一次性账号.密码 }).catch(() => ({ 码: 0, 数: { code: 'QA_CLEANUP_PROBE_FAILED' } }));
  return { 注销码: 注销.码, 注销后登录码: 复核.码, 注销后错误码: 复核.数?.code ?? null };
}

async function 验收页面(page, id, 账号) {
  const errors = [], warnings = [], failed = [];
  const 页面错误 = [];
  let 认证已派发 = false;
  page.on('pageerror', error => 页面错误.push((error.stack || error.message).slice(0, 1200)));
  page.on('console', 信 => { if (信.type() === 'error' && /WORLD_CLIENT_START_FAILED|WORLD_MODULE_LOAD_FAILED/.test(信.text())) 页面错误.push(信.text().slice(0, 400)); });
  await page.addInitScript(() => { window.addEventListener('leonida:authenticated', () => { globalThis.__qa认证派发 = true; }); });
  await page.goto(地址, { waitUntil: 'domcontentloaded', timeout: 30000 });
  let 登录毫秒 = null;
  if (!(await page.evaluate(() => document.getElementById('entry-screen')?.classList.contains('hidden')))) {
    const 起点 = Date.now();
    await page.locator('#entry-wechat').click();
    await page.locator('#rz-login-tel').fill(账号.手机号.replace(/^\+86/, ''));
    await page.locator('#rz-login-pwd').fill(账号.密码);
    await page.locator('#rz-login-submit').click();
    await page.waitForFunction(() => globalThis.__qa认证派发 === true, null, { timeout: 30000 }).catch(() => {});
    登录毫秒 = Date.now() - 起点;
  }
  认证已派发 = await page.evaluate(() => globalThis.__qa认证派发 === true);
  if (!认证已派发) errors.push('AUTHENTICATED_EVENT_MISSING');
  const 就绪截止 = Date.now() + 90000;
  let 页面状态 = null;
  while (Date.now() < 就绪截止) {
    await page.waitForTimeout(3000);
    页面状态 = await page.evaluate(() => ({ 加载层隐藏: document.getElementById('loading-overlay')?.classList.contains('hidden'), 画布存在: !!document.querySelector('#canvas-container canvas'), 认证层隐藏: document.getElementById('auth-screen')?.classList.contains('hidden') }));
    if (页面状态.加载层隐藏 && 页面状态.画布存在) break;
  }
  const layout = await page.evaluate(() => {
    const number = value => typeof value === 'number' && Number.isFinite(value) ? value : 0;
    const rect = selector => { const element = document.querySelector(selector); if (!element) return null; const box = element.getBoundingClientRect(); return { x: number(box.x), y: number(box.y), width: number(box.width), height: number(box.height) }; };
    return { viewport: { width: innerWidth, height: innerHeight }, auth: rect('#auth-screen'), canvas: rect('#canvas-container canvas'), overflow: document.documentElement.scrollWidth > innerWidth, text: document.body.innerText.slice(0, 1200) };
  });
  const characterButtons = await page.locator('.character-select button').count();
  if (characterButtons !== 2) errors.push('CHARACTER_SELECTION_MISSING');
  errors.push(...页面错误);
  if (!页面状态.加载层隐藏 || !页面状态.画布存在) errors.push(`WORLD_NOT_READY:${JSON.stringify(页面状态)}`);
  let 失败帧 = null;
  if (errors.length) {
    失败帧 = await 失败留帧(page, `${id}-断言失败`, errors.join('; '));
    failed.push(...errors);
  }
  await page.screenshot({ path: `./临时文件/qa-app/${id}.png` });
  return { id, status: errors.length ? 'error' : 'ok', errors, warnings, failed, layout, 页面状态, 登录毫秒, 注册毫秒: 一次性账号?.注册毫秒 ?? null, 注销: 注销结果, 失败帧: 失败帧?.图 ?? null };
}

try {
  await 确保服务();
  const 账号 = await 准备一次性账号();
  console.log(`一次性账号就绪：注册 ${账号.注册毫秒}ms`);
  browser = await chromium.launch({ executablePath: process.env.GTA6_CHROME_PATH || 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: false, args: ['--enable-unsafe-webgpu', '--ignore-gpu-blocklist', '--enable-features=Vulkan', '--no-first-run', '--no-default-browser-check', '--mute-audio'] });
  for (const item of [{ id: 'desktop', width: 1440, height: 900, touch: false }, { id: 'tablet', width: 1024, height: 768, touch: true }, { id: 'phone', width: 844, height: 390, touch: true }]) {
    const context = await browser.newContext({ viewport: { width: item.width, height: item.height }, isMobile: item.touch, hasTouch: item.touch });
    const page = await context.newPage();
    try {
      results.push(await 验收页面(page, item.id, 账号));
    } catch (error) {
      const 帧 = await 失败留帧(page, `${item.id}-脚本异常`, error?.message ?? String(error));
      results.push({ id: item.id, status: 'error', errors: [error.message], 失败帧: 帧?.图 ?? null });
    }
    await context.close();
  }
} catch (错误) {
  const 说明 = 错误?.message ?? String(错误);
  console.error(`验收中断：${说明}`);
  清理记录.push(`中断：${说明}`);
  results.push({ id: '脚本中断', status: 'error', errors: [说明] });
  process.exitCode = 1;
} finally {
  注销结果 = await 清理一次性账号().catch(错误 => String(错误?.message ?? 错误));
  清理记录.push(`一次性账号清理：${JSON.stringify(注销结果)}`);
  await 收尾清理({ 浏览器: browser, 服务们: 临时服务, 端口们: [世界端口, QA端口], 记录: 清理记录 });
  if (清理记录.some(项 => String(项).startsWith('GATE_LEAK_VITE'))) { console.error('GATE_LEAK_VITE：收尾后端口仍有 LISTEN，退出码按失败算'); process.exitCode = 1; }
  await mkdir('./临时文件/qa-app', { recursive: true });
  await writeFile('./临时文件/qa-app/results.json', JSON.stringify(results, null, 2));
  await writeFile('./临时文件/qa-app/清理.json', JSON.stringify({ 清理: 清理记录, 注册毫秒: 一次性账号?.注册毫秒 ?? null }, null, 2));
}

console.log(JSON.stringify(results.map(result => ({ id: result.id, status: result.status, errors: result.errors?.length || 0, warnings: result.warnings?.length || 0, failed: result.failed?.length || 0, 错误: result.failed?.[0] ?? null, overflow: result.layout?.overflow, 失败帧: result.失败帧 ?? null })), null, 2));
console.log(JSON.stringify({ 注册毫秒: 一次性账号?.注册毫秒 ?? null, 登录毫秒: results.map(result => result.登录毫秒 ?? null), 注销: 注销结果 }, null, 2));
if (results.some(result => result.status !== 'ok')) process.exitCode = 1;
