import { chromium } from 'playwright';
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
const 桥 = 本地账号桥();
const 票 = 桥.sign('11111111-1111-4111-8111-111111111111', 'LUCIA_E2E');
const 端口世界 = 8794;
const 端口页面 = 5183;
const 地址 = `http://127.0.0.1:${端口页面}/`;
const 输出目录 = resolve('临时文件/交互取证');
const 进程表 = {};
const 结果 = { 步骤: [], 截图: [], 错误: [] };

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

async function 启动服务() {
  清理端口(端口世界);
  清理端口(端口页面);
  await new Promise(完成 => setTimeout(完成, 900));
  const 环境 = { ...process.env, GTA6_ACCOUNT_MODE: 'local', GTA6_SQLITE_PATH: resolve('临时文件/交互取证/交互.sqlite'), GTA6_JWT_SECRET: process.env.GTA6_JWT_SECRET, PORT: String(端口世界), GTA6_WORLD_PORT: String(端口世界) };
  进程表.世界 = spawn(process.execPath, ['--import', 'tsx', 'server/网络/世界服务.ts'], { stdio: 'ignore', env: 环境 });
  进程表.页面 = spawn(process.execPath, ['node_modules/vite/bin/vite.js', '--port', String(端口页面), '--host', '127.0.0.1', '--strictPort'], { stdio: 'ignore', env: 环境 });
  for (let 次数 = 0; 次数 < 150; 次数++) {
    await new Promise(完成 => setTimeout(完成, 500));
    try { const 页面 = await fetch(地址, { signal: AbortSignal.timeout(1200) }); if (页面.ok) return; } catch {}
  }
  throw new Error('交互取证服务启动失败');
}

await mkdir(输出目录, { recursive: true });
for (const 后缀 of ['', '-wal', '-shm']) { try { rmSync(resolve(`临时文件/交互取证/交互.sqlite${后缀}`), { force: true }); } catch {} }
await 启动服务();
const 浏览器 = await chromium.launch({ executablePath: process.env.GTA6_CHROME_PATH || 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: false, args: ['--enable-unsafe-webgpu', '--ignore-gpu-blocklist', '--no-first-run', '--mute-audio'] });
const 上下文 = await 浏览器.newContext({ viewport: { width: 1280, height: 720 } });
await 上下文.addInitScript(({ 票值 }) => {
  localStorage.setItem('leonida.token', 票值);
  localStorage.setItem('leonida.character', 'lucia');
  localStorage.setItem('leonida.tutorial.enabled', '0');
  localStorage.setItem('leonida.autoLogin', '1');
}, { 票值: 票 });
const 页 = await 上下文.newPage();
const 浏览器错误 = [];
页.on('pageerror', 错 => 浏览器错误.push(错.message));
页.on('console', 消息 => { if (消息.type() === 'error') 浏览器错误.push(`console:${消息.text()}`); });
const 等 = 毫秒 => new Promise(完成 => setTimeout(完成, 毫秒));
const 记 = (名称, 通过, 数值 = {}, 失败原因 = '') => {
  结果.步骤.push({ 名称, 通过, 失败原因, 数值 });
  console.log(`[交互取证] ${名称} ${通过 ? '通过' : '失败'} ${JSON.stringify(数值)}${失败原因 ? ' ' + 失败原因 : ''}`);
};
const 截图 = async 名称 => {
  const 文件 = resolve(输出目录, `${String(结果.截图.length + 1).padStart(2, '0')}-${名称}.png`);
  await 页.screenshot({ path: 文件 });
  结果.截图.push(文件);
  return 文件;
};
const 读位置 = () => 页.evaluate(() => {
  const 世界 = window.__leonidaWorld;
  const 位置 = 世界?.快照?.self?.position;
  return 位置 ? { x: 位置.x, y: 位置.y, z: 位置.z } : null;
});
const 传送 = async (目的地, 期望x, 期望z, 容差 = 2) => {
  await 页.evaluate(编号 => window.dispatchEvent(new CustomEvent('leonida:teleport-request', { detail: 编号 })), 目的地);
  for (let 次数 = 0; 次数 < 80; 次数++) {
    const 位置 = await 读位置();
    if (位置 && Math.abs(位置.x - 期望x) < 容差 && Math.abs(位置.z - 期望z) < 容差) return 位置;
    await 等(200);
  }
  return await 读位置();
};
const 读提示 = () => 页.evaluate(() => {
  const 框 = document.getElementById('world-hint');
  return { 可见: !!框 && !框.classList.contains('hidden'), 文本: document.getElementById('world-hint-text')?.textContent ?? '' };
});

try {
  await 页.goto(地址, { waitUntil: 'domcontentloaded' });
  await 页.waitForFunction(() => document.getElementById('loading-overlay')?.classList.contains('hidden') && document.getElementById('entry-screen')?.classList.contains('hidden'), null, { timeout: 90000 });
  await 等(1000);
  记('页面就绪', true, { 位置: await 读位置() });

  const 码头 = await 传送('matou', -0.2257, 3741.99, 3);
  记('传送到码头', !!码头 && Math.abs(码头.z - 3741.99) < 3, { 位置: 码头 });
  await 等(1200);
  const 玩法提示 = await 读提示();
  记('出现玩法提示', 玩法提示.可见 && 玩法提示.文本.length > 0, 玩法提示);
  await 截图('玩法提示');
  await 页.keyboard.press('KeyE');
  await 等(1200);
  const 玩法面板 = await 页.evaluate(() => {
    const 框 = document.getElementById('play-hud');
    return {
      可见: !!框 && !框.classList.contains('hidden'),
      标题: document.getElementById('play-title')?.textContent ?? '',
      回合: document.getElementById('play-round')?.textContent ?? '',
      得分: document.getElementById('play-score')?.textContent ?? ''
    };
  });
  记('玩法面板出现', 玩法面板.可见, 玩法面板);
  await 截图('玩法面板');
  await 页.keyboard.down('Space');
  await 等(700);
  await 页.keyboard.up('Space');
  await 等(900);
  const 玩法得分 = await 页.evaluate(() => ({
    回合: document.getElementById('play-round')?.textContent ?? '',
    得分: document.getElementById('play-score')?.textContent ?? ''
  }));
  记('提交一回合', Number(String(玩法得分.回合).replace(/\D/g, '')) >= 1, 玩法得分);
  await 截图('玩法提交一回合');
  await 页.keyboard.press('KeyF');
  await 等(1200);
  const 玩法结束 = await 页.evaluate(() => ({
    面板隐藏: document.getElementById('play-hud')?.classList.contains('hidden'),
    专注值: window.__leonidaWorld?.快照?.self?.专注值 ?? null
  }));
  记('玩法结算', 玩法结束.面板隐藏, 玩法结束);
  await 截图('玩法结算');

  const 海滨 = await 传送('haibin', -1858.3, -2986.6, 2);
  记('传送到海滨', !!海滨 && Math.abs(海滨.x + 1858.3) < 2, { 位置: 海滨 });
  const 目标 = { x: -1851, z: -2980 };
  let 当前 = await 读位置();
  let 键向 = { w: null, d: null };
  for (let 次数 = 0; 次数 < 40 && 当前; 次数++) {
    const dx = 目标.x - 当前.x, dz = 目标.z - 当前.z;
    if (Math.hypot(dx, dz) < 4) break;
    const 试W = 键向.w ?? true;
    const 试D = 键向.d ?? true;
    const 键Z = 试W ? 'KeyW' : 'KeyS';
    const 键X = 试D ? 'KeyD' : 'KeyA';
    if (Math.abs(dz) > Math.abs(dx)) {
      await 页.keyboard.down(键Z);
      await 等(260);
      await 页.keyboard.up(键Z);
      const 后 = await 读位置();
      if (后 && 当前) {
        const 变化 = 后.z - 当前.z;
        const 需负 = dz < 0;
        if ((变化 < 0) !== 需负) 键向.w = !试W;
      }
    } else {
      await 页.keyboard.down(键X);
      await 等(260);
      await 页.keyboard.up(键X);
      const 后 = await 读位置();
      if (后 && 当前) {
        const 变化 = 后.x - 当前.x;
        const 需负 = dx < 0;
        if ((变化 < 0) !== 需负) 键向.d = !试D;
      }
    }
    当前 = await 读位置();
  }
  const 到店 = await 读位置();
  const 店距 = 到店 ? Math.hypot(到店.x - 目标.x, 到店.z - 目标.z) : null;
  记('走到便利店门口', !!店距 && 店距 < 5, { 位置: 到店, 距离: 店距 && Number(店距.toFixed(2)) });
  await 截图('到达便利店');

  await 页.evaluate(() => window.__leonidaWorld?.发送动作?.('shop:buy', { itemId: 'pistol' }));
  await 等(600);
  const 有枪 = await 页.evaluate(() => Boolean(window.__leonidaWorld?.快照?.self?.weapons?.pistol));
  记('店内购买手枪', 有枪, {});
  await 页.evaluate(() => window.__leonidaWorld?.发送动作?.('weapon:equip', { weaponId: 'pistol' }));
  let 持有 = '';
  for (let 次数 = 0; 次数 < 40; 次数++) {
    持有 = await 页.evaluate(() => String(window.__leonidaWorld?.快照?.self?.weapon ?? ''));
    if (持有 === 'pistol') break;
    await 等(200);
  }
  记('装备手枪', 持有 === 'pistol', { 武器: 持有 });

  await 等(700);
  const 提示 = await 读提示();
  记('出现抢劫提示', 提示.可见 && 提示.文本.includes('抢劫'), 提示);
  await 截图('抢劫提示');
  await 页.keyboard.press('KeyE');
  let 面板 = null;
  for (let 次数 = 0; 次数 < 40; 次数++) {
    面板 = await 页.evaluate(() => {
      const 框 = document.getElementById('robbery-hud');
      return {
        可见: !!框 && !框.classList.contains('hidden'),
        店: document.getElementById('robbery-shop')?.textContent ?? '',
        阶段: document.getElementById('robbery-phase')?.textContent ?? '',
        计时: document.getElementById('robbery-timer')?.textContent ?? '',
        按钮: document.getElementById('robbery-action-text')?.textContent ?? ''
      };
    });
    if (面板.可见 && 面板.阶段.includes('收银')) break;
    await 等(200);
  }
  记('抢劫面板出现（收银阶段）', 面板?.可见 === true && 面板.阶段.includes('收银'), 面板 ?? {});
  await 截图('抢劫收银阶段');
  await 等(5400);
  const 按钮状态 = await 页.evaluate(() => {
    const 按钮 = document.getElementById('robbery-action');
    return { 禁用: !!按钮?.disabled, 文本: document.getElementById('robbery-action-text')?.textContent ?? '' };
  });
  记('倒计时结束后可收银', !按钮状态.禁用, 按钮状态);
  await 截图('收银可执行');
  await 页.evaluate(() => document.getElementById('robbery-action')?.click());
  let 阶段2 = '';
  for (let 次数 = 0; 次数 < 40; 次数++) {
    阶段2 = await 页.evaluate(() => document.getElementById('robbery-phase')?.textContent ?? '');
    if (阶段2.includes('监控') || 阶段2.includes('保险箱')) break;
    await 等(250);
  }
  记('收银完成进入监控阶段', 阶段2.includes('监控') || 阶段2.includes('保险箱'), { 阶段: 阶段2 });
  await 截图('收银完成进入监控');

  await 页.keyboard.press('ArrowUp');
  await 等(900);
  const 手机打开 = await 页.evaluate(() => !document.getElementById('phone-system')?.classList.contains('hidden'));
  const 统计点击 = await 页.evaluate(() => {
    const 内容 = document.getElementById('phone-content');
    const 按钮们 = [...(内容?.querySelectorAll('button') ?? [])];
    const 统计 = 按钮们.find(钮 => /统计|STATS/i.test(钮.textContent || ''));
    if (统计) { 统计.click(); return true; }
    return false;
  });
  await 等(700);
  const 统计内容 = await 页.evaluate(() => document.getElementById('phone-content')?.innerText?.slice(0, 400) ?? '');
  记('手机统计页', 手机打开 && 统计点击 && /%|完成度/.test(统计内容), { 手机打开, 统计点击, 摘要: 统计内容.slice(0, 160) });
  await 截图('手机统计页');

  const 完成度 = await 页.evaluate(() => window.__leonidaWorld?.快照?.room?.完成度 ?? null);
  记('完成度数据', Boolean(完成度), { 完成度 });
  结果.浏览器错误 = 浏览器错误;
  结果.通过 = 结果.步骤.filter(步 => 步.通过).length;
  结果.失败 = 结果.步骤.filter(步 => !步.通过).length;
} finally {
  await writeFile(resolve(输出目录, '交互取证结果.json'), JSON.stringify(结果, null, 2));
  console.log(JSON.stringify({ 通过: 结果.通过, 失败: 结果.失败, 浏览器错误, 步骤: 结果.步骤.map(步 => ({ 名称: 步.名称, 通过: 步.通过, 原因: 步.失败原因 })) }, null, 2));
  await 浏览器.close();
  for (const 进程 of Object.values(进程表)) { try { 进程.kill(); } catch {} }
  桥.关闭();
}
