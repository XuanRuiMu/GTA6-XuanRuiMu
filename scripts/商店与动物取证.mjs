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
const 端口世界 = 8797;
const 端口页面 = 5197;
const 地址 = `http://127.0.0.1:${端口页面}/`;
const 输出目录 = resolve('临时文件/商店与动物');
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
  const 环境 = { ...process.env, GTA6_ACCOUNT_MODE: 'local', GTA6_SQLITE_PATH: resolve('临时文件/商店与动物/商店.sqlite'), GTA6_JWT_SECRET: process.env.GTA6_JWT_SECRET, PORT: String(端口世界), GTA6_WORLD_PORT: String(端口世界) };
  进程表.世界 = spawn(process.execPath, ['--import', 'tsx', 'server/网络/世界服务.ts'], { stdio: 'ignore', env: 环境 });
  进程表.页面 = spawn(process.execPath, ['node_modules/vite/bin/vite.js', '--port', String(端口页面), '--host', '127.0.0.1', '--strictPort'], { stdio: 'ignore', env: 环境 });
  for (let 次数 = 0; 次数 < 150; 次数++) {
    await 等(500);
    try { const 页面 = await fetch(地址, { signal: AbortSignal.timeout(1200) }); if (页面.ok) return; } catch {}
  }
  throw new Error('商店与动物取证服务启动失败');
}

const 记 = (名称, 通过, 数值 = {}, 失败原因 = '') => {
  结果.步骤.push({ 名称, 通过, 失败原因, 数值 });
  console.log(`[商店与动物取证] ${名称} ${通过 ? '通过' : '失败'} ${JSON.stringify(数值).slice(0, 220)}${失败原因 ? ' ' + 失败原因 : ''}`);
};

async function 尝试一次() {
  const 桥 = 本地账号桥();
  const 票 = 桥.sign('11111111-1111-4111-8111-111111111111', 'LUCIA_E2E');
  const 进程表 = {};
  const 浏览器错误 = [];
  for (const 后缀 of ['', '-wal', '-shm']) { try { rmSync(resolve(`临时文件/商店与动物/商店.sqlite${后缀}`), { force: true }); } catch {} }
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
  const 读状态 = () => 页.evaluate(() => {
    const 世界 = window.__leonidaWorld;
    const 自己 = 世界?.快照?.self;
    return {
      存活: 自己?.alive ?? null,
      现金: 自己?.cash ?? null,
      专注: 自己?.focus ?? null,
      位置: 自己?.position ?? null,
      动物: (世界?.快照?.room?.动物 ?? []).map(项 => ({ id: 项.id, 类型: 项.类型, 名称键: 项.名称键, 可抚摸: 项.可抚摸 })),
      商店库存: 世界?.快照?.room?.商店库存 ?? null
    };
  });
  const 读提示 = () => 页.evaluate(() => document.getElementById('economy-hint')?.textContent ?? '');
  const 读面板 = () => 页.evaluate(() => ({
    可见: !document.getElementById('economy-panel')?.classList.contains('hidden'),
    标题: document.querySelector('#economy-card .economy-title strong')?.textContent ?? '',
    行: [...document.querySelectorAll('#economy-card .economy-row')].map(行 => ({
      名称: 行.querySelector('.economy-name')?.textContent ?? '',
      标: 行.querySelector('.economy-tag')?.textContent ?? '',
      价: 行.querySelector('.economy-price')?.textContent ?? '',
      禁用: Boolean(行.querySelector('.economy-action')?.disabled)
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
  const 传送 = async (目的地, 期望x, 期望z, 容差 = 3) => {
    await 页.evaluate(编号 => window.dispatchEvent(new CustomEvent('leonida:teleport-request', { detail: 编号 })), 目的地);
    await 等待(async () => {
      const 状态 = await 读状态();
      const 位置 = 状态.位置;
      return Boolean(位置) && Math.abs(位置.x - 期望x) < 容差 && Math.abs(位置.z - 期望z) < 容差;
    }, 30000);
    return (await 读状态()).位置;
  };

  try {
    await 页.goto(地址, { waitUntil: 'domcontentloaded' });
    await 页.waitForFunction(() => document.getElementById('loading-overlay')?.classList.contains('hidden') && document.getElementById('entry-screen')?.classList.contains('hidden'), null, { timeout: 90000 });
    await 等(1500);
    await 页.mouse.click(640, 360);
    const 初始 = await 读状态();
    记('页面就绪', 初始.存活 === true, { 存活: 初始.存活, 现金: 初始.现金 });

    const 狗 = 初始.动物.find(项 => 项.id === 'dog-1');
    记('快照含狗与猫', 初始.动物.length === 3 && 狗?.类型 === '狗' && 狗?.名称键 === '经济.动物.狗', { 动物: 初始.动物 });
    记('狗初始可抚摸', 狗?.可抚摸 === true, { 可抚摸: 狗?.可抚摸 ?? null });

    const 公园 = await 传送('gongyuan', -584.8, -1204.3, 4);
    记('传送到公园', Boolean(公园) && Math.abs(公园.z + 1204.3) < 4, { 位置: 公园 });
    await 等(1200);
    const 提示 = await 读提示();
    记('靠近狗出现互动提示', 提示.includes('Y') && 提示.includes('抚摸'), { 提示 });
    await 截图('公园里的狗');
    const 专注前 = (await 读状态()).专注 ?? 0;
    await 页.keyboard.press('KeyY');
    await 等(1200);
    const 专注后 = (await 读状态()).专注 ?? 0;
    记('按 E 抚摸狗后专注增加', 专注后 > 专注前, { 专注前, 专注后 });
    await 截图('抚摸狗');

    const 海滨 = await 传送('haibin', -1858.3, -2986.6, 3);
    记('传送到便利店门口', Boolean(海滨) && Math.abs(海滨.x + 1858.3) < 3, { 位置: 海滨 });
    await 等(1200);
    await 页.keyboard.press('KeyY');
    await 等(900);
    const 便利店 = await 读面板();
    const 名称们 = 便利店.行.map(项 => 项.名称);
    记('便利店面板打开', 便利店.可见, { 标题: 便利店.标题 });
    记('便利店只卖食物护甲弹药', 名称们.length === 3 && 名称们.some(名 => 名 === '食物') && 名称们.some(名 => 名 === '防弹衣') && 名称们.some(名 => 名 === '手枪弹药'), { 名称们 });
    await 截图('便利店货架');
    const 库存前 = (await 读状态()).商店库存?.BianLiDian ?? [];
    const 食物前 = 库存前.find(项 => 项.id === 'food');
    const 现金前 = (await 读状态()).现金 ?? 0;
    await 页.evaluate(() => {
      const 行 = [...document.querySelectorAll('#economy-card .economy-row')].find(项 => (项.querySelector('.economy-name')?.textContent ?? '').includes('食物'));
      行?.querySelector('.economy-action')?.click();
    });
    await 等(1200);
    const 食物后 = ((await 读状态()).商店库存?.BianLiDian ?? []).find(项 => 项.id === 'food');
    const 现金后 = (await 读状态()).现金 ?? 0;
    记('买食物扣库存扣现金', Number(食物后?.剩余) === Number(食物前?.剩余) - 1 && 现金后 === 现金前 - 25, { 食物前, 食物后, 现金前, 现金后 });
    for (let 次 = 0; 次 < 2; 次++) {
      await 页.evaluate(() => {
        const 行 = [...document.querySelectorAll('#economy-card .economy-row')].find(项 => (项.querySelector('.economy-name')?.textContent ?? '').includes('食物'));
        行?.querySelector('.economy-action')?.click();
      });
      await 等(900);
    }
    记('食物每人限购 3 件后不再可买', Number(((await 读状态()).商店库存?.BianLiDian ?? []).find(项 => 项.id === 'food')?.已购) === 3, { 食物: ((await 读状态()).商店库存?.BianLiDian ?? []).find(项 => 项.id === 'food') ?? null });
    await 截图('食物限购到顶');
    await 页.keyboard.press('Escape');
    await 等(500);

    await 页.evaluate(() => window.dispatchEvent(new CustomEvent('leonida:teleport-request', { detail: 'shizhongxin' })));
    await 等待(async () => {
      const 位置 = (await 读状态()).位置;
      return Boolean(位置) && Math.abs(位置.x - 4) < 6;
    }, 30000);
    await 等(1200);
    await 页.keyboard.press('KeyY');
    await 等(900);
    const 当铺 = await 读面板();
    const 当铺名单 = 当铺.行.map(项 => 项.名称);
    记('当铺卖枪与手雷', 当铺.可见 && 当铺名单.some(名 => /手枪|霰弹/.test(名)) && !当铺名单.some(名 => /食物/.test(名)), { 标题: 当铺.标题, 名单: 当铺名单 });
    await 截图('当铺货架');
    const 现金买甲前 = (await 读状态()).现金 ?? 0;
    await 页.evaluate(() => {
      const 行 = [...document.querySelectorAll('#economy-card .economy-row')].find(项 => (项.querySelector('.economy-name')?.textContent ?? '') === '防弹衣');
      行?.querySelector('.economy-action')?.click();
    });
    await 等(1000);
    const 现金买甲后 = (await 读状态()).现金 ?? 0;
    await 页.evaluate(() => {
      const 行 = [...document.querySelectorAll('#economy-card .economy-row')].find(项 => (项.querySelector('.economy-name')?.textContent ?? '') === '防弹衣');
      行?.querySelector('.economy-action')?.click();
    });
    await 等(1000);
    const 现金二次 = (await 读状态()).现金 ?? 0;
    const 护甲已购 = ((await 读状态()).商店库存?.DangPu ?? []).find(项 => 项.id === 'armor');
    记('护甲限购 1 件_第二次被拒', 现金买甲后 === 现金买甲前 - 700 && 现金二次 === 现金买甲后 && 护甲已购?.已购 === 1, { 现金买甲前, 现金买甲后, 现金二次, 护甲已购 });
    await 截图('护甲限购');

    const 最终 = await 读状态();
    记('快照库存只含有货商店', Object.keys(最终.商店库存 ?? {}).sort().join(',') === 'BianLiDian,DangPu', { 商店: Object.keys(最终.商店库存 ?? {}) });
  } finally {
    结果.浏览器错误 = 浏览器错误;
    await 浏览器.close();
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
    console.log(`[商店与动物取证] 第${尝试}次尝试中断 ${String(错).split('\n')[0]}`);
    await 等(2000);
  }
}
结果.通过 = 结果.步骤.filter(步 => 步.通过).length;
结果.失败 = 结果.步骤.filter(步 => !步.通过).length;
await writeFile(resolve(输出目录, '商店与动物取证结果.json'), JSON.stringify(结果, null, 2));
console.log(JSON.stringify({ 通过: 结果.通过, 失败: 结果.失败, 错误: 结果.错误, 浏览器错误: 结果.浏览器错误, 步骤: 结果.步骤.map(步 => ({ 名称: 步.名称, 通过: 步.通过 })) }, null, 2));
