import { chromium } from 'playwright';
import { 清理旧临时配置目录, 杀残留取证浏览器 } from './浏览器收尸.mjs';
清理旧临时配置目录();
import { mkdir, writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';
import { spawn, execSync } from 'node:child_process';
import { rmSync } from 'node:fs';
import { resolve } from 'node:path';

process.env.GTA6_JWT_SECRET = 'local-development-secret-change-me-32-bytes-minimum';
const 引入 = createRequire(import.meta.url);
const { tsImport } = await import(pathToFileURL(引入.resolve('tsx/esm/api')).href);
const { 本地账号桥 } = await tsImport(pathToFileURL(resolve('server/persistence/账号桥接.ts')).href, import.meta.url);
const 端口世界 = 8793;
const 端口页面 = 5193;
const 地址 = `http://127.0.0.1:${端口页面}/`;
const 输出目录 = resolve('临时文件/任务检查点');
const 结果 = { 步骤: [], 截图: [], 错误: [] };
const 等 = 毫秒 => new Promise(完成 => setTimeout(完成, 毫秒));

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
  const 环境 = { ...process.env, GTA6_ACCOUNT_MODE: 'local', GTA6_SQLITE_PATH: resolve('临时文件/任务检查点/检查点.sqlite'), GTA6_JWT_SECRET: process.env.GTA6_JWT_SECRET, PORT: String(端口世界), GTA6_WORLD_PORT: String(端口世界) };
  进程表.世界 = spawn(process.execPath, ['--import', 'tsx', 'server/网络/世界服务.ts'], { stdio: 'ignore', env: 环境 });
  进程表.页面 = spawn(process.execPath, ['node_modules/vite/bin/vite.js', '--port', String(端口页面), '--host', '127.0.0.1', '--strictPort'], { stdio: 'ignore', env: 环境 });
  for (let 次数 = 0; 次数 < 150; 次数++) {
    await 等(500);
    try { const 页面 = await fetch(地址, { signal: AbortSignal.timeout(1200) }); if (页面.ok) return; } catch {}
  }
  throw new Error('任务检查点取证服务启动失败');
}

const 记 = (名称, 通过, 数值 = {}, 失败原因 = '') => {
  结果.步骤.push({ 名称, 通过, 失败原因, 数值 });
  console.log(`[任务检查点取证] ${名称} ${通过 ? '通过' : '失败'} ${JSON.stringify(数值).slice(0, 220)}${失败原因 ? ' ' + 失败原因 : ''}`);
};

async function 尝试一次() {
  const 桥 = 本地账号桥();
  const 票 = 桥.sign('11111111-1111-4111-8111-111111111111', 'LUCIA_E2E');
  const 进程表 = {};
  const 浏览器错误 = [];
  for (const 后缀 of ['', '-wal', '-shm']) { try { rmSync(resolve(`临时文件/任务检查点/检查点.sqlite${后缀}`), { force: true }); } catch {} }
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
  页.on('console', 消息 => { if (消息.type() === 'error') 浏览器错误.push(`console:${消息.text()}`); });
  const 发送 = (动作, 参数 = {}) => 页.evaluate(([名, 值]) => window.__leonidaWorld?.发送动作?.(名, 值), [动作, 参数]);
  const 读快照 = () => 页.evaluate(() => {
    const 世界 = window.__leonidaWorld;
    const 自己 = 世界?.快照?.self;
    return {
      存活: 自己?.alive ?? null,
      现金: 自己?.cash ?? null,
      通缉: 自己?.wantedLevel ?? null,
      弹药: 自己?.weapons?.pistol?.magazine ?? null,
      任务进度: 自己?.missionProgress ?? {},
      任务: (世界?.快照?.missions ?? []).map(项 => ({ id: 项[0], 状态: 项[1], 已完成步骤: 项[2] })),
      目标: (世界?.快照?.objectives ?? []).map(项 => ({ 步骤key: 项.步骤key ?? null, 原型: 项.原型 ?? null }))
    };
  });
  const 读失败页 = () => 页.evaluate(() => {
    const 层 = document.getElementById('mission-failed');
    const 按钮们 = [...(document.getElementById('mission-failed-actions')?.querySelectorAll('button') ?? [])].map(钮 => ({ 编号: 钮.dataset.失败选项 ?? '', 隐藏: 钮.hidden, 禁用: 钮.disabled, 文本: 钮.textContent ?? '' }));
    return { 可见: !!层 && !层.classList.contains('hidden'), 任务: document.getElementById('mission-failed-mission')?.textContent ?? '', 原因: document.getElementById('mission-failed-reason')?.textContent ?? '', 按钮们 };
  });
  const 点失败选项 = 编号 => 页.evaluate(值 => {
    const 钮 = [...(document.getElementById('mission-failed-actions')?.querySelectorAll('button') ?? [])].find(项 => 项.dataset.失败选项 === 值);
    钮?.click();
    return !!钮;
  }, 编号);
  const 读事件 = 类型 => 页.evaluate(名 => (window.__任务事件 ?? []).filter(项 => 项.type === 名), 类型);
  const 等待 = async (条件, 毫秒 = 40000) => {
    const 截止 = Date.now() + 毫秒;
    while (Date.now() < 截止) {
      try { if (await 条件()) return true; } catch { return false; }
      await 等(300);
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
  const 死亡一次 = async 轮次 => {
    await 发送('weapon:equip', { weaponId: 'pistol' });
    await 等(400);
    for (let 次 = 0; 次 < 4; 次++) {
      if (((await 读快照()).通缉 ?? 0) > 0) break;
      await 发送('weapon:fire', { held: false });
      await 等(1500);
    }
    记(`第${轮次}次击杀-通缉触发`, ((await 读快照()).通缉 ?? 0) > 0, await 读快照());
    const 死亡 = await 等待(async () => ((await 读快照()).存活 === false), 90000);
    记(`第${轮次}次击杀-死亡判定`, 死亡, { 存活: (await 读快照()).存活 });
    const 死亡页 = await 页.evaluate(() => !document.getElementById('death-screen')?.classList.contains('hidden'));
    记(`第${轮次}次击杀-死亡界面`, 死亡页, {});
    await 截图(`第${轮次}次死亡`);
    await 页.evaluate(() => document.getElementById('respawn-button')?.click());
    const 复活 = await 等待(async () => ((await 读快照()).存活 === true), 20000);
    记(`第${轮次}次击杀-重生成功`, 复活, { 存活: (await 读快照()).存活 });
    await 等(800);
  };

  try {
    await 页.goto(地址, { waitUntil: 'domcontentloaded' });
    await 页.waitForFunction(() => document.getElementById('loading-overlay')?.classList.contains('hidden') && document.getElementById('entry-screen')?.classList.contains('hidden'), null, { timeout: 90000 });
    const 界面就绪 = await 等待(async () => (await 读失败页()).按钮们.length === 3, 20000);
    if (!界面就绪) throw new Error('任务失败界面未就绪');
    await 页.evaluate(() => {
      window.__任务事件 = [];
      window.addEventListener('leonida:world-event', 事件 => window.__任务事件.push(事件.detail));
    });
    await 等(1200);
    记('页面就绪', true, await 读快照());

    await 发送('mission:accept', { missionId: 'prologue' });
    await 等(800);
    await 发送('mission:confirm');
    await 等(1200);
    const 确认后 = await 读快照();
    const 序章 = 确认后.任务.find(项 => 项.id === 'prologue');
    记('序章过场确认后检查点推进到 1', 序章?.已完成步骤 === 1 && 序章.状态 === 2, { 序章, 目标: 确认后.目标 });
    await 截图('序章检查点一');

    await 等待(async () => { const 状态 = await 读快照(); return 状态.存活 === true && 状态.现金 === 500; }, 30000);
    await 页.evaluate(() => window.dispatchEvent(new CustomEvent('leonida:teleport-request', { detail: 'haibin' })));
    await 等(3000);
    let 买枪后 = await 读快照();
    for (let 次 = 0; 次 < 6 && 买枪后.现金 !== 0; 次++) {
      await 发送('shop:buy', { itemId: 'pistol' });
      await 等(1000);
      买枪后 = await 读快照();
    }
    记('便利店买手枪', 买枪后.现金 === 0, { 现金: 买枪后.现金 });

    await 死亡一次(1);
    const 失败一 = await 读失败页();
    const 失败事件一 = await 读事件('mission:failed');
    记('死亡重生后出现任务失败页', 失败一.可见 && 失败一.按钮们.length === 3, 失败一);
    记('首次失败还给跳过次数不足', 失败一.按钮们.find(项 => 项.编号 === '跳过检查点')?.隐藏 === true && 失败事件一.at(-1)?.payload?.可跳过 === false, { 事件: 失败事件一.at(-1)?.payload ?? null });
    记('失败事件带检查点与失败次数', 失败事件一.at(-1)?.payload?.检查点 === 1 && 失败事件一.at(-1)?.payload?.失败次数 === 1, { 事件: 失败事件一.at(-1)?.payload ?? null });
    await 截图('首次失败页');

    await 点失败选项('重试任务');
    await 等(1200);
    const 重开后 = await 读快照();
    const 重开事件 = await 读事件('mission:started');
    记('点重试任务后从检查点继续', 重开事件.at(-1)?.payload?.step === 2 && 重开后.任务.find(项 => 项.id === 'prologue')?.状态 === 2, { 事件: 重开事件.at(-1)?.payload ?? null, 任务: 重开后.任务 });
    await 截图('重开从第二步继续');

    await 死亡一次(2);
    const 失败二 = await 读失败页();
    await 点失败选项('重试任务');
    await 等(1200);
    记('第二次失败仍不允许跳过', 失败二.可见 && 失败二.按钮们.find(项 => 项.编号 === '跳过检查点')?.隐藏 === true, 失败二);

    await 死亡一次(3);
    const 失败三 = await 读失败页();
    const 失败事件三 = await 读事件('mission:failed');
    const 跳过按钮 = 失败三.按钮们.find(项 => 项.编号 === '跳过检查点');
    记('三次失败后可跳过', 失败三.可见 && 跳过按钮?.隐藏 === false && 失败事件三.at(-1)?.payload?.可跳过 === true, { 按钮: 跳过按钮 ?? null, 事件: 失败事件三.at(-1)?.payload ?? null });
    记('三次失败失败次数为 3', 失败事件三.at(-1)?.payload?.失败次数 === 3, { 事件: 失败事件三.at(-1)?.payload ?? null });
    await 截图('三次失败后失败页');

    await 点失败选项('跳过检查点');
    await 等(1500);
    const 跳过事件 = await 读事件('mission:skipped');
    const 跳过后 = await 读快照();
    记('跳过检查点从下一步开始', 跳过事件.length === 1 && 跳过事件[0]?.payload?.step === 3, { 事件: 跳过事件[0]?.payload ?? null });
    记('跳过折扣为九折', Math.round(Number(跳过事件[0]?.payload?.折扣 ?? 0) * 100) === 90, { 折扣: 跳过事件[0]?.payload?.折扣 ?? null });
    记('跳过后任务回到进行中', 跳过后.任务.find(项 => 项.id === 'prologue')?.状态 === 2 && 跳过后.任务.find(项 => 项.id === 'prologue')?.已完成步骤 === 2, { 任务: 跳过后.任务 });
    记('跳过后推进到第三步目标', String(跳过后.目标[0]?.步骤key ?? '').endsWith('.步骤.3'), { 目标: 跳过后.目标 });
    await 截图('跳过检查点后');
  } finally {
    结果.浏览器错误 = 浏览器错误;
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
    if (结果.步骤.every(步 => 步.通过)) break;
  } catch (错) {
    结果.错误.push(`第${尝试}次尝试中断：${String(错).split('\n')[0].slice(0, 160)}`);
    console.log(`[任务检查点取证] 第${尝试}次尝试中断 ${String(错).split('\n')[0]}`);
    await 等(2000);
  }
}
结果.通过 = 结果.步骤.filter(步 => 步.通过).length;
结果.失败 = 结果.步骤.filter(步 => !步.通过).length;
await writeFile(resolve(输出目录, '任务检查点取证结果.json'), JSON.stringify(结果, null, 2));
console.log(JSON.stringify({ 通过: 结果.通过, 失败: 结果.失败, 错误: 结果.错误, 浏览器错误: 结果.浏览器错误, 步骤: 结果.步骤.map(步 => ({ 名称: 步.名称, 通过: 步.通过 })) }, null, 2));
