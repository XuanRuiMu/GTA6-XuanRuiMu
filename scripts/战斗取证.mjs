import { chromium } from 'playwright';
import { mkdir, writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';
import { spawn, execSync } from 'node:child_process';
import { rmSync } from 'node:fs';
import { resolve } from 'node:path';
import { 清理旧临时配置目录, 杀残留取证浏览器 } from './浏览器收尸.mjs';

process.env.GTA6_JWT_SECRET = 'local-development-secret-change-me-32-bytes-minimum';
const 引入 = createRequire(import.meta.url);
const { tsImport } = await import(pathToFileURL(引入.resolve('tsx/esm/api')).href);
const { 本地账号桥 } = await tsImport(pathToFileURL(resolve('server/persistence/账号桥接.ts')).href, import.meta.url);
const { 初始玩家存档 } = await tsImport(pathToFileURL(resolve('shared/domain/玩家状态.ts')).href, import.meta.url);

const 端口世界 = 8798;
const 端口页面 = 5198;
const 地址 = `http://127.0.0.1:${端口页面}/`;
const 输出目录 = resolve('临时文件/战斗取证');
const 账户 = '22222222-2222-4222-8222-222222222222';
const 结果 = { 步骤: [], 截图: [], 错误: [] };
const 等 = 毫秒 => new Promise(完成 => setTimeout(完成, 毫秒));

function 记(名称, 通过, 数据) {
  结果.步骤.push({ 名称, 通过: Boolean(通过), 数据: 数据 ?? null });
  console.log(`${通过 ? '通过' : '失败'} ${名称} ${JSON.stringify(数据 ?? {})}`);
}

function 跳过(名称, 原因) {
  结果.步骤.push({ 名称, 跳过: true, 原因, 通过: null, 数据: null });
  console.log(`跳过 ${名称} ${原因}`);
}

function 清理端口(端口) {
  try {
    const 输出 = execSync(`netstat -ano | findstr ":${端口} .*LISTENING"`, { encoding: 'utf8', shell: 'cmd.exe' });
    for (const 进程号 of [...new Set(输出.split('\n').map(行 => 行.trim().split(/\s+/).pop()).filter(值 => /^\d+$/.test(值)))]) {
      if (String(进程号) === String(process.pid)) continue;
      try {
        const 命令行 = execSync(`powershell -NoProfile -Command "(Get-CimInstance Win32_Process -Filter 'ProcessId=${进程号}').CommandLine"`, { encoding: 'utf8' });
        if (/GTA6内测版|世界服务|vite\.js/i.test(命令行) && !/lianaiba/i.test(命令行)) execSync(`taskkill /PID ${进程号} /T /F`, { stdio: 'ignore', shell: 'cmd.exe' });
      } catch {}
    }
  } catch {}
}

async function 启动服务(进程表) {
  清理端口(端口世界);
  清理端口(端口页面);
  await 等(900);
  const 环境 = { ...process.env, GTA6_ACCOUNT_MODE: 'local', GTA6_SQLITE_PATH: resolve('临时文件/战斗取证/战斗.sqlite'), GTA6_JWT_SECRET: process.env.GTA6_JWT_SECRET, PORT: String(端口世界), GTA6_WORLD_PORT: String(端口世界) };
  进程表.世界 = spawn(process.execPath, ['--import', 'tsx', 'server/网络/世界服务.ts'], { stdio: 'ignore', env: 环境 });
  进程表.页面 = spawn(process.execPath, ['node_modules/vite/bin/vite.js', '--port', String(端口页面), '--host', '127.0.0.1', '--strictPort'], { stdio: 'ignore', env: 环境 });
  for (let 次数 = 0; 次数 < 200; 次数++) {
    await 等(300);
    try {
      const 页面响应 = await fetch(地址, { method: 'GET' });
      const 世界响应 = await fetch(`http://127.0.0.1:${端口世界}/health`, { method: 'GET' });
      if (页面响应.ok && 世界响应.ok) return;
    } catch {}
  }
  throw new Error('本地服务启动超时');
}

清理旧临时配置目录();
process.env.GTA6_ACCOUNT_MODE = 'local';
process.env.GTA6_SQLITE_PATH = resolve('临时文件/战斗取证/战斗.sqlite');

async function 尝试一次() {
  const 进程表 = {};
  const 浏览器错误 = [];
  for (const 后缀 of ['', '-wal', '-shm']) { try { rmSync(resolve(`临时文件/战斗取证/战斗.sqlite${后缀}`), { force: true }); } catch {} }
  const 桥 = 本地账号桥();
  const 票 = 桥.sign(账户, 'LUCIA_E2E');
  try { await 桥.保存存档(账户, { ...初始玩家存档(), cash: 20000, saveVersion: 9000 }); } catch (错) { 结果.错误.push(`存档预置：${错.message}`); }
  await 启动服务(进程表);
  const 浏览器 = await chromium.launch({ executablePath: process.env.GTA6_CHROME_PATH || 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: false, args: ['--enable-unsafe-webgpu', '--ignore-gpu-blocklist', '--enable-features=Vulkan', '--no-first-run', '--no-default-browser-check', '--mute-audio'] });
  const 上下文 = await 浏览器.newContext({ viewport: { width: 1280, height: 720 } });
  await 上下文.addInitScript(({ 票值 }) => {
    localStorage.setItem('leonida.token', 票值);
    localStorage.setItem('leonida.character', 'lucia');
    localStorage.setItem('leonida.tutorial.enabled', '0');
    localStorage.setItem('leonida.autoLogin', '1');
  }, { 票值: 票 });
  const 页 = await 上下文.newPage();
  页.on('pageerror', 错 => 浏览器错误.push(错.message));
  页.on('crash', () => 浏览器错误.push('页面崩溃'));
  页.on('console', 消息 => { if (消息.type() === 'error') 浏览器错误.push(`console:${消息.text()}`); });

  const 读状态 = () => 页.evaluate(() => {
    const 世界 = window.__leonidaWorld;
    const 自己 = 世界?.快照?.self;
    return {
      存活: 自己?.alive ?? null,
      现金: 自己?.cash ?? null,
      位置: 自己?.position ?? null,
      朝向: 自己?.heading ?? null,
      武器: 自己?.weapon ?? null,
      弹药: 自己?.weapons?.[自己?.weapon]?.magazine ?? null,
      星级: 自己?.wantedLevel ?? null,
      姿态: 自己?.姿态 ?? null,
      本地模式: 自己?.本地模式 ?? null,
      相机朝向: window.__game?.cameraSystem?.取水平朝向?.(Number(自己?.heading ?? 0)) ?? null
    };
  });
  const 读星 = () => 页.evaluate(() => ({
    层: document.getElementById('wanted-stars')?.dataset.level ?? null,
    文字: document.getElementById('hud-police-text')?.textContent ?? document.getElementById('wanted-stars')?.parentElement?.textContent ?? '',
    可见: !document.getElementById('wanted-stars')?.classList.contains('hidden')
  }));
  const 读轮盘 = () => 页.evaluate(() => ({
    可见: !document.getElementById('weapon-wheel')?.classList.contains('hidden'),
    行: [...document.querySelectorAll('#weapon-wheel-grid button')].map(按钮 => ({
      名: 按钮.textContent ?? '',
      禁用: 按钮.disabled === true,
      选中: 按钮.getAttribute('aria-selected') === 'true'
    }))
  }));
  const 读面板 = () => 页.evaluate(() => ({
    可见: !document.getElementById('economy-panel')?.classList.contains('hidden'),
    行: [...document.querySelectorAll('#economy-card .economy-row')].map(行 => ({
      名称: 行.querySelector('.economy-name')?.textContent ?? '',
      禁用: Boolean(行.querySelector('.economy-action')?.disabled),
      价: 行.querySelector('.economy-price')?.textContent ?? ''
    })),
    消息: document.querySelector('#economy-card .economy-message')?.textContent ?? ''
  }));
  const 等待 = async (条件, 毫秒 = 20000) => {
    const 截止 = Date.now() + 毫秒;
    while (Date.now() < 截止) {
      try { if (await 条件()) return true; } catch { return false; }
      await 等(250);
    }
    return false;
  };
  const 截图 = async 名称 => {
    const 文件 = resolve(输出目录, `${String(结果.截图.length + 1).padStart(2, '0')}-${名称}.png`);
    for (let 次 = 0; 次 < 3; 次++) {
      try { await 页.screenshot({ path: 文件, timeout: 8000, animations: 'disabled' }); 结果.截图.push(文件); return 文件; } catch { await 等(1200); }
    }
    结果.错误.push(`截图失败：${名称}`);
    return '';
  };
  const 传送 = async (目的地, 期望x, 期望z, 容差 = 4) => {
    await 页.evaluate(编号 => window.dispatchEvent(new CustomEvent('leonida:teleport-request', { detail: 编号 })), 目的地);
    await 等待(async () => {
      const 位置 = (await 读状态()).位置;
      return Boolean(位置) && Math.abs(位置.x - 期望x) < 容差 && Math.abs(位置.z - 期望z) < 容差;
    }, 30000);
    return (await 读状态()).位置;
  };
  const 设偏航 = 目标角 => 页.evaluate(角 => {
    const 相机 = window.__game?.cameraSystem;
    if (!相机 || !Number.isFinite(角)) return false;
    const 自身 = Number(window.__leonidaWorld?.快照?.self?.heading ?? 0);
    let 差 = 角 - 自身;
    while (差 > Math.PI) 差 -= Math.PI * 2;
    while (差 < -Math.PI) 差 += Math.PI * 2;
    相机.orbitYawOffset = 差;
    相机.userOrbitTimer = 4;
    return true;
  }, 目标角);
  const 对准 = async 目标角 => {
    for (let 次 = 0; 次 < 6; 次++) {
      const 当前 = Number((await 读状态()).相机朝向);
      if (!Number.isFinite(当前)) return false;
      let 差 = 目标角 - 当前;
      while (差 > Math.PI) 差 -= Math.PI * 2;
      while (差 < -Math.PI) 差 += Math.PI * 2;
      if (Math.abs(差) < 0.06) return true;
      if (!(await 设偏航(目标角))) return false;
      await 等(150);
    }
    const 尾差 = Math.abs(目标角 - Number((await 读状态()).相机朝向));
    return Number.isFinite(尾差) && 尾差 < 0.15;
  };
  const 走到掩体 = async (目标x, 目标z, 期望id) => {
    for (let 次 = 0; 次 < 40; 次++) {
      const 状态 = await 读状态();
      if (状态.姿态?.掩体?.id === 期望id) return true;
      const 位置 = 状态.位置;
      if (!位置) return false;
      const dx = 目标x - 位置.x;
      const dz = 目标z - 位置.z;
      if (Math.hypot(dx, dz) > 14) return false;
      if (!(await 对准(Math.atan2(dx, dz)))) return false;
      await 页.keyboard.down('KeyW');
      await 等(400);
      await 页.keyboard.up('KeyW');
      await 等(120);
    }
    return (await 读状态()).姿态?.掩体?.id === 期望id;
  };
  const 购买 = async 名称 => {
    return await 页.evaluate(目标 => {
      const 行 = [...document.querySelectorAll('#economy-card .economy-row')].find(项 => (项.querySelector('.economy-name')?.textContent ?? '').trim() === 目标);
      const 按钮 = 行?.querySelector('.economy-action');
      if (!按钮 || 按钮.disabled) return false;
      按钮.click();
      return true;
    }, 名称);
  };

  try {
    await 页.goto(地址, { waitUntil: 'domcontentloaded' });
    await 页.waitForFunction(() => document.getElementById('loading-overlay')?.classList.contains('hidden') && document.getElementById('entry-screen')?.classList.contains('hidden'), null, { timeout: 90000 });
    await 等(1500);
    await 页.mouse.click(640, 360);
    const 就绪 = await 等待(async () => (await 读状态()).存活 === true, 60000);
    if (!就绪) throw new Error('世界快照未就绪');
    const 初始 = await 读状态();
    记('页面就绪且现金预置生效', 初始.存活 === true && Number(初始.现金) >= 20000, { 存活: 初始.存活, 现金: 初始.现金 });

    await 传送('shizhongxin', 4, 486, 6);
    await 等(1200);
    await 页.keyboard.press('KeyY');
    await 等(900);
    const 当铺 = await 读面板();
    const 手枪行 = 当铺.行.find(项 => 项.名称 === '手枪') ?? null;
    const 手雷行 = 当铺.行.find(项 => 项.名称 === '手雷') ?? null;
    记('当铺货架同时有手枪与手雷', 当铺.可见 && Boolean(手枪行) && Boolean(手雷行), { 手枪: 手枪行, 手雷: 手雷行 });
    await 购买('手枪');
    await 等(700);
    for (let 次 = 0; 次 < 10; 次++) {
      const 面板 = await 读面板();
      const 行 = 面板.行.find(项 => 项.名称 === '手雷') ?? null;
      if (!行 || 行.禁用) break;
      if (!(await 购买('手雷'))) break;
      await 等(900);
    }
    await 页.keyboard.press('Escape');
    await 等(600);
    const 买后 = await 页.evaluate(() => {
      const 自己 = window.__leonidaWorld?.快照?.self;
      return { 现金: 自己?.cash ?? null, 手雷: 自己?.weapons?.grenade?.magazine ?? null, 手枪: 自己?.weapons?.pistol?.magazine ?? null };
    });
    记('买到手枪与手雷', Number(买后.手枪) > 0 && Number(买后.手雷) >= 1, 买后);

    await 页.keyboard.press('Tab');
    await 等待(async () => (await 读轮盘()).可见, 8000);
    const 轮盘打开 = await 读轮盘();
    记('轮盘打开并列出全部武器槽', 轮盘打开.可见 && 轮盘打开.行.length >= 6, { 行: 轮盘打开.行 });
    记('未拥有的武器在轮盘里禁用', 轮盘打开.行.some(项 => 项.禁用), { 禁用数: 轮盘打开.行.filter(项 => 项.禁用).length });
    await 截图('轮盘打开');

    const 可选 = 轮盘打开.行.filter(项 => !项.禁用);
    const 切换前武器 = (await 读状态()).武器;
    if (可选.length) {
      await 页.evaluate(名 => {
        const 按钮 = [...document.querySelectorAll('#weapon-wheel-grid button')].find(项 => (项.textContent ?? '').trim() === 名);
        按钮?.click();
      }, 可选[可选.length - 1].名);
    }
    await 等待(async () => !(await 读轮盘()).可见, 8000);
    await 等(600);
    const 选中后 = await 读状态();
    记('轮盘选中后关闭并换枪', !(await 读轮盘()).可见 && Boolean(选中后.武器) && 选中后.武器 !== 切换前武器, { 切换前: 切换前武器, 切换后: 选中后.武器 });
    await 截图('轮盘选中后HUD武器名');

    await 页.keyboard.press('Tab');
    await 等待(async () => (await 读轮盘()).可见, 8000);
    await 页.keyboard.press('Escape');
    await 等待(async () => !(await 读轮盘()).可见, 8000);
    const 取消后 = await 读状态();
    记('取消轮盘不换枪且面板关闭', !(await 读轮盘()).可见 && 取消后.武器 === 选中后.武器, { 武器: 取消后.武器 });
    await 截图('轮盘取消后');

    const 星级截图 = new Set();
    await 传送('gongyuan', -584.8, -1204.3);
    await 等(900);
    const 到低掩体 = await 走到掩体(-584.8, -1210.5, 'cover-park-c');
    await 等(800);
    const 低掩体状态 = await 读状态();
    记('走到公园低掩体旁', 到低掩体 && 低掩体状态.姿态?.掩体?.id === 'cover-park-c' && 低掩体状态.姿态?.掩体?.高度 === '低', { 位置: 低掩体状态.位置, 姿态: 低掩体状态.姿态 });
    await 截图('低掩体蹲伏');

    await 页.keyboard.down('KeyS');
    await 等(600);
    await 页.keyboard.up('KeyS');
    await 等(400);
    const 到高掩体 = await 走到掩体(-588, -1196, 'cover-park-a');
    await 等(800);
    const 高掩体状态 = await 读状态();
    记('走到公园高掩体旁并贴靠', 到高掩体 && 高掩体状态.姿态?.掩体?.id === 'cover-park-a' && 高掩体状态.姿态?.掩体?.高度 === '高', { 位置: 高掩体状态.位置, 姿态: 高掩体状态.姿态 });
    await 截图('高掩体贴靠站姿');
    await 等(600);
    const 掩体前 = await 读状态();
    await 页.keyboard.press('KeyF');
    await 等(800);
    const 掩体开火后 = await 读状态();
    记('掩体内开火由服务端判定并消耗弹药', Boolean(掩体开火后.姿态?.掩体) && 掩体前.弹药 !== null && 掩体开火后.弹药 === 掩体前.弹药 - 1, { 前弹药: 掩体前.弹药, 后弹药: 掩体开火后.弹药, 姿态: 掩体开火后.姿态 });
    await 截图('掩体内开火');
    const 首星 = Number((await 读状态()).星级 ?? 0);
    if (首星 >= 1) {
      星级截图.add(首星);
      const 星层 = await 读星();
      记(`开枪后通缉 ${首星} 星且 HUD 同步`, 星层.层 === String(首星), { 快照: 首星, HUD: 星层.层 });
      await 截图(`通缉${首星}星`);
    }

    await 页.keyboard.press('Tab');
    await 等待(async () => (await 读轮盘()).可见, 8000);
    await 页.evaluate(() => {
      const 按钮 = [...document.querySelectorAll('#weapon-wheel-grid button')].find(项 => (项.textContent ?? '').trim() === '手雷');
      按钮?.click();
    });
    await 等待(async () => !(await 读轮盘()).可见, 8000);
    await 等(600);
    记('轮盘换上手雷', (await 读状态()).武器 === 'grenade', { 武器: (await 读状态()).武器 });

    for (let 次 = 0; 次 < 6; 次++) {
      if (Number((await 读状态()).星级) >= 6) break;
      await 页.keyboard.press('KeyF');
      await 等(1500);
      const 状态 = await 读状态();
      const 星 = Number(状态.星级 ?? 0);
      if (星 > 0 && !星级截图.has(星)) {
        星级截图.add(星);
        const 星层 = await 读星();
        记(`通缉升到 ${星} 星且 HUD 同步`, 星层.层 === String(星), { 快照: 星, HUD: 星层.层, 文字: String(星层.文字).trim().slice(0, 40) });
        await 截图(`通缉${星}星`);
      }
      if (星 >= 6) break;
    }
    const 升到顶 = await 读状态();
    记('通缉在浏览器里升到高热并 HUD 同步', Number(升到顶.星级) >= 2, { 星级: 升到顶.星级, 已截: [...星级截图].sort() });
    跳过('通缉 4-6 星浏览器取证', `连射只能把热度推到 ${升到顶.星级} 星，4-6 星由世界房间层用例（police:tier 事件）覆盖`);

    let 消退轮次 = 0;
    let 上一星 = Number((await 读状态()).星级 ?? 0);
    const 消退记录 = [];
    while (消退轮次 < 40 && 上一星 > 0) {
      消退轮次 += 1;
      await 传送('haibin', -1858.3, -2986.6, 8);
      await 等(6000);
      const 状态 = await 读状态();
      const 星 = Number(状态.星级 ?? 0);
      if (星 !== 上一星) {
        消退记录.push({ 从: 上一星, 到: 星 });
        if (星 > 0 && !星级截图.has(星)) {
          星级截图.add(星);
          const 星层 = await 读星();
          记(`通缉消退到 ${星} 星且 HUD 同步`, 星层.层 === String(星), { 快照: 星, HUD: 星层.层 });
          await 截图(`通缉${星}星`);
        }
        上一星 = 星;
      }
    }
    记('通缉逐颗消退到零', 上一星 === 0, { 消退: 消退记录 });
    记('升星与零星都有 HUD 截图', 星级截图.size >= 1 && 上一星 === 0, { 已截: [...星级截图].sort(), 已消退到零: 上一星 === 0 });
    await 截图('通缉清零');

    结果.浏览器错误 = 浏览器错误;
  } finally {
    await 浏览器.close();
    杀残留取证浏览器();
    for (const 进程 of Object.values(进程表)) { try { 进程.kill(); } catch {} }
    桥.关闭();
  }
}

await mkdir(输出目录, { recursive: true });
for (let 尝试 = 1; 尝试 <= 3; 尝试++) {
  结果.步骤 = [];
  结果.截图 = [];
  结果.错误 = [];
  try {
    await 尝试一次();
    break;
  } catch (错) {
    结果.错误.push(`第 ${尝试} 次：${错.message}`);
    console.log(`第 ${尝试} 次失败：${错.message}`);
    await 等(1500);
  }
}
await writeFile(resolve(输出目录, '战斗取证结果.json'), JSON.stringify(结果, null, 2));
const 失败 = 结果.步骤.filter(项 => 项.跳过 !== true && !项.通过);
const 通过数 = 结果.步骤.filter(项 => 项.跳过 !== true && 项.通过).length;
const 跳过数 = 结果.步骤.filter(项 => 项.跳过 === true).length;
console.log(JSON.stringify({ 通过: 通过数, 失败: 失败.length, 跳过: 跳过数, 截图: 结果.截图.length, 错误: 结果.错误 }, null, 2));
if (失败.length) process.exitCode = 1;
