import { _electron as electron } from 'playwright';
import sharp from 'sharp';
import { mkdir, writeFile, rm, cp } from 'node:fs/promises';
import { existsSync, readFileSync, writeFileSync, rmSync } from 'node:fs';
import { execSync, spawn } from 'node:child_process';
import { resolve, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const 项目根 = resolve(fileURLToPath(new URL('..', import.meta.url)));
const 输出目录 = join(项目根, '临时文件', '验收');
const 时戳 = (() => {
  const 现在 = new Date();
  const 补 = 值 => String(值).padStart(2, '0');
  return `${现在.getFullYear()}${补(现在.getMonth() + 1)}${补(现在.getDate())}-${补(现在.getHours())}${补(现在.getMinutes())}${补(现在.getSeconds())}`;
})();
const 数据目录 = join(输出目录, '数据', `桌面-${时戳}`);
const 隔离根 = join(数据目录, '用户数据');
const 截图目录 = 输出目录;
const 色表 = new Uint8Array(1 << 24);
const 清理记录 = [];
const 错误明细 = [];
const 警告明细 = [];
const 网络失败 = [];
const 页面错误 = [];
const 主进程输出 = [];

const 圆 = (值, 位 = 2) => (Number.isFinite(值) ? Number(值.toFixed(位)) : null);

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
  const 判定 = 均值 < 8 ? '黑屏' : 均值 > 245 ? '白屏' : 标准差 < 3 || 唯一 < 32 ? '花屏/异常' : '正常';
  return {
    宽: info.width,
    高: info.height,
    均值: 圆(均值),
    标准差: 圆(标准差),
    唯一色: 唯一,
    暗像素比例: 圆(暗 / 像素数, 4),
    亮像素比例: 圆(亮 / 像素数, 4),
    判定
  };
}

function 读产物基址(首页) {
  if (!existsSync(首页)) return { 基址: null, 首页 };
  const 文本 = readFileSync(首页, 'utf8');
  const 匹配 = 文本.match(/(?:src|href)="([^"]*?)\/assets\//);
  if (!匹配) return { 基址: '', 首页 };
  const 原值 = 匹配[1];
  if (原值 === '.' || 原值 === '' || 原值 === '/') return { 基址: '', 首页 };
  return { 基址: 原值.startsWith('/') ? 原值 : `/${原值}`, 首页 };
}

async function 重建桌面产物(暂存根) {
  const 日志 = join(暂存根, '构建.log');
  await mkdir(暂存根, { recursive: true });
  await writeFile(日志, '', 'utf8');
  const 出目录 = join(暂存根, 'dist', 'client');
  const 子进程 = spawn(process.execPath, [join(项目根, 'node_modules', 'vite', 'bin', 'vite.js'), 'build', '--outDir', 出目录], {
    cwd: 项目根,
    env: { ...process.env, GTA6_PREFIX: '', FORCE_COLOR: '0' },
    windowsHide: true,
    stdio: ['ignore', 'pipe', 'pipe']
  });
  let 输出 = '';
  子进程.stdout?.on('data', 块 => { 输出 += String(块); });
  子进程.stderr?.on('data', 块 => { 输出 += String(块); });
  const 截止 = Date.now() + 15 * 60_000;
  while (子进程.exitCode === null && 子进程.signalCode === null && Date.now() < 截止) await new Promise(完成 => setTimeout(完成, 500));
  if (子进程.exitCode === null && 子进程.signalCode === null) {
    try { execSync(`taskkill /PID ${子进程.pid} /T /F`, { stdio: 'ignore', shell: 'cmd.exe', windowsHide: true }); } catch {}
    await writeFile(日志, `${输出}\n构建超时`, 'utf8');
    throw new Error('构建超时（15 分钟）');
  }
  await writeFile(日志, 输出, 'utf8');
  const 行们 = 输出.split(/\r?\n/);
  return { 出目录, 日志, 退出码: 子进程.exitCode, 输出尾: 行们.slice(-15).join('\n') };
}

function 查残留进程(关键字) {
  try {
    const 输出 = execSync('powershell -NoProfile -Command "Get-CimInstance Win32_Process | Select-Object ProcessId,Name,CommandLine | ConvertTo-Json -Compress"', { encoding: 'utf8', shell: 'cmd.exe', timeout: 40000, windowsHide: true, maxBuffer: 64 * 1024 * 1024 });
    const 解析 = JSON.parse(输出.trim() || '[]');
    const 列表 = Array.isArray(解析) ? 解析 : [解析];
    return 列表.filter(项 => String(项?.CommandLine ?? '').includes(关键字)).map(项 => ({ 进程号: Number(项?.ProcessId), 名称: String(项?.Name ?? ''), 命令行: String(项?.CommandLine ?? '').slice(0, 400) }));
  } catch {
    return [];
  }
}

function 杀进程树(进程号) {
  if (!进程号) return false;
  try {
    execSync(`taskkill /PID ${Number(进程号)} /T /F`, { stdio: 'ignore', shell: 'cmd.exe', timeout: 20000, windowsHide: true });
    return true;
  } catch {
    return false;
  }
}

function 端口有监听(端口) {
  try {
    const 输出 = execSync(`powershell -NoProfile -Command "@(Get-NetTCPConnection -LocalPort ${Number(端口)} -State Listen -ErrorAction SilentlyContinue).OwningProcess"`, { encoding: 'utf8', shell: 'cmd.exe', timeout: 20000, windowsHide: true });
    return String(输出).trim().length > 0;
  } catch {
    return false;
  }
}

function 安装页面监听(页) {
  页.on('console', 消 => {
    const 类型 = 消.type();
    if (类型 !== 'error' && 类型 !== 'warning') return;
    const 位置 = 消.location();
    const 项 = { 类型, 文本: 消.text().slice(0, 800), 地址: String(位置?.url ?? '').slice(0, 300), 行: 位置?.lineNumber ?? null };
    if (类型 === 'error') 错误明细.push(项);
    else 警告明细.push(项);
  });
  页.on('pageerror', 错 => 页面错误.push(String(错?.stack ?? 错?.message ?? 错).slice(0, 1500)));
  页.on('requestfailed', 请 => 网络失败.push({ 类型: 'requestfailed', 地址: String(请.url()).slice(0, 400), 原因: String(请.failure()?.errorText ?? '') }));
  页.on('response', 响 => { if (响.status() >= 400) 网络失败.push({ 类型: `http-${响.status()}`, 地址: String(响.url()).slice(0, 400), 原因: '' }); });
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

const 结果 = {
  生成时间: new Date().toISOString(),
  脚本: 'scripts/验收-桌面端.mjs',
  项目根,
  隔离目录: 隔离根,
  窗口: null,
  页面: null,
  登录界面: null,
  画面: null,
  桥: null,
  错误: null,
  进程: null,
  判定: null,
  清理: 清理记录
};

let 应用 = null;
let 页 = null;
let 子进程 = null;
let 登录文件路径 = null;
let 登录文件原字节 = null;
let 登录文件原本存在 = false;
let 已写入假数据 = false;
let 启动前残留 = [];

try {
  await mkdir(截图目录, { recursive: true });
  await mkdir(join(隔离根, 'Roaming'), { recursive: true });
  await mkdir(join(隔离根, 'Local'), { recursive: true });
  启动前残留 = 查残留进程('desktop\\主进程.cjs').concat(查残留进程('desktop/主进程.cjs'));
  if (启动前残留.length > 0) {
    清理记录.push(`启动前已有桌面实例：${JSON.stringify(启动前残留.map(项 => 项.进程号))}`);
  }
  const 环境 = {
    ...process.env,
    APPDATA: join(隔离根, 'Roaming'),
    LOCALAPPDATA: join(隔离根, 'Local'),
    GTA6_DESKTOP_PORT: '47916',
    GTA6_DESKTOP_ORIGIN: 'http://127.0.0.1:9',
    ELECTRON_ENABLE_LOGGING: '0',
    FORCE_COLOR: '0'
  };
  const 现有产物 = 读产物基址(join(项目根, 'dist', 'client', 'index.html'));
  const 强制用现有 = process.env.P_V_桌面产物 === '现有';
  let 外壳根 = 项目根;
  let 产物来源 = '项目现有 dist/client';
  let 构建信息 = null;
  if (现有产物.基址 === null) {
    结果.产物 = { 来源: '缺失', 现有基址: null, 说明: 'dist/client/index.html 不存在，先用 GTA6_PREFIX= 的 vite build 产出桌面产物' };
    throw new Error('dist/client/index.html 不存在，桌面壳无产物可托管');
  }
  if (现有产物.基址 !== '' && !强制用现有) {
    const 暂存根 = join(数据目录, '桌面外壳');
    const 构建 = await 重建桌面产物(暂存根);
    const 新产物 = 读产物基址(join(构建.出目录, 'index.html'));
    if (新产物.基址 !== '') throw new Error(`重建后的桌面产物基址仍是 ${JSON.stringify(新产物.基址)}（应为基础路径空）`);
    await cp(join(项目根, 'desktop'), join(暂存根, 'desktop'), { recursive: true });
    await cp(join(项目根, 'package.json'), join(暂存根, 'package.json'));
    外壳根 = 暂存根;
    产物来源 = `临时重建（GTA6_PREFIX=''，仅验收用，不改仓库 dist）`;
    构建信息 = { 退出码: 构建.退出码, 日志: 构建.日志, 输出尾: 构建.输出尾 };
    结果.现有产物问题 = { 现有基址: 现有产物.基址, 说明: '项目现有 dist/client 是网页产物（资源前缀非空），桌面主进程按 dist/client 根目录托管，直接启动会全量 404' };
  }
  结果.产物 = { 来源: 产物来源, 现有基址: 现有产物.基址, 外壳根, 构建: 构建信息 };
  const 启动毫秒 = Date.now();
  const 附加参数 = String(process.env.GTA6_DESKTOP_EXTRA_ARGS ?? '').split(/\s+/).filter(Boolean);
  const 非交互会话 = process.platform === 'win32' && !String(process.env.SESSIONNAME ?? '').trim();
  const 软件渲染 = 非交互会话 || process.env.GTA6_DESKTOP_SOFTWARE === '1';
  const 软件参数 = 软件渲染 && !附加参数.some(项 => /--disable-gpu|--use-angle/.test(项)) ? ['--no-sandbox', '--disable-gpu'] : [];
  结果.软件渲染 = 软件渲染;
  应用 = await electron.launch({
    args: ['desktop/主进程.cjs', ...软件参数, `--user-data-dir=${join(隔离根, 'Chromium')}`, ...附加参数],
    cwd: 外壳根,
    env: 环境,
    timeout: 90000
  });
  子进程 = 应用.process();
  子进程.stdout?.on('data', 块 => 主进程输出.push(`stdout:${String(块).slice(0, 2000)}`));
  子进程.stderr?.on('data', 块 => 主进程输出.push(`stderr:${String(块).slice(0, 2000)}`));
  应用.on('window', 窗口页 => { if (窗口页 !== 页) 安装页面监听(窗口页); });
  页 = await 应用.firstWindow({ timeout: 90000 });
  安装页面监听(页);
  结果.页面 = { 地址: 页.url(), 启动毫秒: Date.now() - 启动毫秒 };
  await 页.waitForLoadState('domcontentloaded', { timeout: 60000 }).catch(错误 => 清理记录.push(`domcontentloaded 等待失败：${错误?.message ?? 错误}`));
  await 页.waitForSelector('#entry-screen', { state: 'attached', timeout: 60000 });
  await 页.waitForTimeout(3500);
  const 窗口信息 = await 应用.evaluate(({ BrowserWindow }) => BrowserWindow.getAllWindows().map(窗口 => ({ 编号: 窗口.id, 可见: 窗口.isVisible(), 最小化: 窗口.isMinimized(), 标题: 窗口.getTitle(), 边界: 窗口.getBounds(), 地址: 窗口.webContents.getURL() })));
  const 页面信息 = await 页.evaluate(() => ({ 宽: innerWidth, 高: innerHeight, 像素比: devicePixelRatio, 标题: document.title, 文本长度: document.body.innerText.trim().length, 入口文本: document.body.innerText.trim().slice(0, 300), 客户端脚本: typeof window.__leonida键盘输入, 入口: document.getElementById('entry-screen') ? { 隐藏: document.getElementById('entry-screen').classList.contains('hidden'), 显示: getComputedStyle(document.getElementById('entry-screen')).display } : null, 登录按钮: (() => { const 元素 = document.getElementById('entry-wechat'); if (!元素) return null; const 框 = 元素.getBoundingClientRect(); const 样式 = getComputedStyle(元素); return { 宽: Number(框.width.toFixed(2)), 高: Number(框.height.toFixed(2)), 显示: 样式.display, 可见性: 样式.visibility }; })(), 认证层隐藏: document.getElementById('auth-screen')?.classList.contains('hidden') ?? null, 样式表数: document.styleSheets.length, 画布: Boolean(document.querySelector('#canvas-container canvas')), 根亮度属性: document.documentElement.getAttribute('data-亮度'), 根滤镜: getComputedStyle(document.documentElement).filter }));
  结果.窗口 = { 窗口: 窗口信息, 页面: 页面信息, 出现: 窗口信息.length > 0 && 窗口信息[0].可见 === true && 窗口信息[0].边界.width > 0 && 窗口信息[0].边界.height > 0 };
  const 用户数据 = await 应用.evaluate(({ app }) => app.getPath('userData'));
  登录文件路径 = join(用户数据, '登录信息.json');
  结果.隔离 = { 用户数据, 隔离生效: 用户数据.startsWith(隔离根), 登录文件: 登录文件路径 };
  登录文件原本存在 = existsSync(登录文件路径);
  if (登录文件原本存在) 登录文件原字节 = readFileSync(登录文件路径);
  const 截图 = await 页.screenshot({ path: join(截图目录, `桌面-${时戳}-登录.png`), type: 'png' });
  结果.画面 = { ...(await 分析画面(截图)), 截图: `临时文件/验收/桌面-${时戳}-登录.png` };
  const 桥状态 = await 页.evaluate(() => {
    const 桥 = window.__GTA6登录;
    return {
      存在: Boolean(桥) && typeof 桥 === 'object',
      读取: typeof 桥?.读取,
      保存: typeof 桥?.保存,
      清除: typeof 桥?.清除,
      桌面标记: window.__GTA6桌面 === true,
      桌面版本: typeof window.__GTA6桌面版本 === 'string' ? window.__GTA6桌面版本 : null,
      桌面内核: typeof window.__GTA6桌面内核 === 'string' ? window.__GTA6桌面内核 : null
    };
  });
  结果.桥 = { ...桥状态 };
  if (桥状态.存在 && 桥状态.读取 === 'function' && 桥状态.保存 === 'function' && 桥状态.清除 === 'function') {
    const 原记录 = await 页.evaluate(() => window.__GTA6登录.读取());
    const 原有键 = 原记录 && typeof 原记录 === 'object' && !Array.isArray(原记录) ? Object.keys(原记录) : [];
    const 原有令牌 = Boolean(原记录 && typeof 原记录 === 'object' && typeof 原记录.令牌 === 'string' && 原记录.令牌.length > 0);
    结果.桥.原有 = { 键: 原有键, 有令牌: 原有令牌 };
    const 假令牌 = `E2E-FAKE-${时戳}-${Math.random().toString(36).slice(2, 10)}`;
    const 假补丁 = { 令牌: 假令牌, 自动登录: false, 记住账号: false, 记住密码: false };
    已写入假数据 = true;
    const 保存结果 = await 页.evaluate(补丁 => window.__GTA6登录.保存(补丁), 假补丁);
    const 读回 = await 页.evaluate(() => window.__GTA6登录.读取());
    const 读回令牌 = 读回 && typeof 读回 === 'object' ? String(读回.令牌 ?? '') : '';
    const 清除结果 = await 页.evaluate(() => window.__GTA6登录.清除());
    const 清除后 = await 页.evaluate(() => window.__GTA6登录.读取());
    const 清除后令牌 = 清除后 && typeof 清除后 === 'object' ? String(清除后.令牌 ?? '') : '';
    let 恢复结果 = null;
    let 恢复读回 = null;
    try {
      if (原记录 && typeof 原记录 === 'object' && !Array.isArray(原记录) && Object.keys(原记录).length > 0) {
        恢复结果 = await 页.evaluate(补丁 => window.__GTA6登录.保存(补丁), 原记录);
      } else {
        恢复结果 = await 页.evaluate(() => window.__GTA6登录.清除());
      }
      恢复读回 = await 页.evaluate(() => window.__GTA6登录.读取());
    } catch (错误) {
      清理记录.push(`桥恢复失败：${错误?.message ?? 错误}`);
    }
    const 恢复令牌 = 恢复读回 && typeof 恢复读回 === 'object' ? String(恢复读回.令牌 ?? '') : '';
    const 写入成功 = (值) => 值 === true || Boolean(值 && typeof 值 === 'object' && 值.已写入 === true);
    结果.桥.调用 = {
      假令牌写入: 写入成功(保存结果),
      读回一致: 读回令牌 === 假令牌,
      清除返回: 写入成功(清除结果),
      清除后令牌为空: 清除后令牌 === '',
      恢复返回: 写入成功(恢复结果),
      恢复一致: 原有令牌 ? 恢复令牌.length > 0 : 恢复令牌 === ''
    };
  }
  结果.错误 = {
    consoleError: 错误明细.length,
    consoleWarning: 警告明细.length,
    pageerror: 页面错误.length,
    网络失败: 网络失败.length,
    主进程异常行: 主进程输出.filter(行 => /GTA6_DESKTOP_.*FAILED|GTA6_DESKTOP_SERVER_ERROR|GTA6_DESKTOP_LOGIN.*error/i.test(行)).length,
    错误去重: 去重计数(错误明细, '文本').slice(0, 30),
    警告去重: 去重计数(警告明细, '文本').slice(0, 30),
    页面错误: 页面错误.slice(0, 20),
    网络失败: 网络失败.slice(0, 40),
    主进程输出: 主进程输出.slice(-40)
  };
  const 画面正常 = 结果.画面?.判定 === '正常';
  const 资源404 = 网络失败.filter(项 => 项.类型 === 'http-404');
  const 基址前缀 = (() => {
    for (const 项 of 资源404) {
      try {
        const 路径 = new URL(项.地址).pathname;
        const 匹配 = 路径.match(/^\/([^/]+)\/assets\//);
        if (匹配) return `/${匹配[1]}`;
      } catch {}
    }
    return null;
  })();
  结果.静态基址 = { 资源404数: 资源404.length, 首个基址前缀: 基址前缀, 说明: 基址前缀 ? `资源 URL 带 ${基址前缀} 前缀，桌面主进程按 dist/client 根目录托管` : '未发现统一前缀' };
  const 脚本已运行 = 页面信息.客户端脚本 === 'object';
  const 样式已加载 = Number(页面信息.样式表数) > 0;
  const 入口可见 = Boolean(页面信息.入口 && 页面信息.入口.隐藏 === false && 页面信息.入口.显示 !== 'none' && 页面信息.登录按钮 && 页面信息.登录按钮.宽 > 0 && 页面信息.登录按钮.高 > 0 && 页面信息.登录按钮.显示 !== 'none' && 页面信息.登录按钮.可见性 !== 'hidden');
  const 无灰滤镜 = 页面信息.根亮度属性 === null && 页面信息.根滤镜 === 'none';
  const 桥通过 = Boolean(结果.桥?.存在 && 结果.桥.读取 === 'function' && 结果.桥.保存 === 'function' && 结果.桥.清除 === 'function' && 结果.桥.调用?.假令牌写入 && 结果.桥.调用?.读回一致 && 结果.桥.调用?.清除返回 && 结果.桥.调用?.清除后令牌为空 && 结果.桥.调用?.恢复返回 && 结果.桥.调用?.恢复一致);
  const 网络错误明细 = 网络失败.filter(项 => 项.类型.startsWith('http-') || !/ERR_ABORTED/.test(项.原因));
  结果.错误.网络错误数 = 网络错误明细.length;
  结果.错误.请求中止数 = 网络失败.length - 网络错误明细.length;
  const 错误通过 = 结果.错误.consoleError === 0 && 结果.错误.pageerror === 0 && 结果.错误.网络错误数 === 0 && 结果.错误.主进程异常行 === 0;
  const 失败项 = [];
  if (!结果.窗口.出现) 失败项.push('窗口未出现');
  if (!画面正常) 失败项.push(`登录界面画面异常(${结果.画面?.判定 ?? '无截图'})`);
  if (!脚本已运行) 失败项.push('客户端脚本未运行');
  if (!样式已加载) 失败项.push('样式表未加载');
  if (!入口可见) 失败项.push('登录入口不可见');
  if (!无灰滤镜) 失败项.push(`登录页存在灰滤镜(data-亮度=${JSON.stringify(页面信息.根亮度属性)}，filter=${JSON.stringify(页面信息.根滤镜)})`);
  if (!桥通过) 失败项.push('桌面登录桥不可用');
  if (!错误通过) 失败项.push('控制台/网络/主进程存在错误');
  结果.判定 = { 窗口出现: 结果.窗口.出现, 登录界面渲染: 画面正常 && 脚本已运行 && 样式已加载 && 入口可见, 登录页无灰滤镜: 无灰滤镜, 桌面桥: 桥通过, 错误清零: 错误通过, 通过: 失败项.length === 0, 失败项 };
  await 应用.close();
  const 退出截止 = Date.now() + 15000;
  while (Date.now() < 退出截止 && 子进程.exitCode === null && 子进程.signalCode === null) await new Promise(完成 => setTimeout(完成, 250));
  const 端口 = (() => { try { return Number(new URL(结果.页面.地址).port); } catch { return 0; } })();
  let 端口仍监听 = 端口 ? 端口有监听(端口) : false;
  for (let 次 = 0; 次 < 20 && 端口仍监听; 次 += 1) {
    await new Promise(完成 => setTimeout(完成, 500));
    端口仍监听 = 端口有监听(端口);
  }
  const 残留 = 查残留进程(隔离根);
  if (残留.length > 0) {
    清理记录.push(`退出后仍有隔离进程：${JSON.stringify(残留.map(项 => 项.进程号))}`);
    for (const 项 of 残留) 杀进程树(项.进程号);
  }
  结果.进程 = { 退出码: 子进程.exitCode, 信号: 子进程.signalCode, 已退出: 子进程.exitCode !== null || 子进程.signalCode !== null, 端口, 端口仍监听, 残留进程: 残留.length };
  if (!结果.进程.已退出 || 结果.进程.端口仍监听) 结果.判定.通过 = false;
  if (!结果.进程.已退出) 结果.判定.失败项.push('进程未退出');
  if (结果.进程.端口仍监听) 结果.判定.失败项.push('端口仍监听');
} catch (错误) {
  结果.判定 = { 通过: false, 失败项: [`脚本异常：${错误?.stack ?? 错误}`] };
  清理记录.push(`脚本异常：${错误?.message ?? 错误}`);
  if (页) {
    try {
      const 截图 = await 页.screenshot({ type: 'png' });
      结果.异常画面 = await 分析画面(截图);
      await writeFile(join(截图目录, `桌面-${时戳}-异常.png`), 截图);
    } catch {}
  }
} finally {
  try {
    if (应用) await 应用.close();
  } catch {}
  if (子进程 && 子进程.exitCode === null && 子进程.signalCode === null) {
    if (子进程.pid) 杀进程树(子进程.pid);
  }
  if (登录文件路径 && 已写入假数据) {
    try {
      if (登录文件原本存在 && 登录文件原字节) {
        writeFileSync(登录文件路径, 登录文件原字节);
        清理记录.push('登录文件已按原字节恢复');
      } else if (existsSync(登录文件路径)) {
        rmSync(登录文件路径, { force: true });
        清理记录.push('登录文件已删除（原本不存在）');
      }
    } catch (错误) {
      清理记录.push(`登录文件恢复失败：${错误?.message ?? 错误}`);
    }
  }
  const 残留 = 查残留进程(隔离根);
  for (const 项 of 残留) 杀进程树(项.进程号);
  if (残留.length > 0) 清理记录.push(`收尾清理隔离进程 ${残留.length} 个`);
  if (结果.隔离?.隔离生效) {
    try {
      await rm(join(隔离根, 'Chromium'), { recursive: true, force: true, maxRetries: 3, retryDelay: 200 });
    } catch {}
  }
}

const 通过 = 结果.判定?.通过 === true;
const 摘要 = {
  结论: 通过 ? '通过' : '不通过',
  失败项: 结果.判定?.失败项 ?? [],
  窗口出现: 结果.判定?.窗口出现 ?? null,
  登录界面渲染: 结果.判定?.登录界面渲染 ?? null,
  登录页无灰滤镜: 结果.判定?.登录页无灰滤镜 ?? null,
  产物: 结果.产物,
  画面: 结果.画面,
  静态基址: 结果.静态基址,
  桌面桥: 结果.桥,
  错误: 结果.错误 ? { consoleError: 结果.错误.consoleError, consoleWarning: 结果.错误.consoleWarning, pageerror: 结果.错误.pageerror, 网络失败: 结果.错误.网络失败, 网络错误数: 结果.错误.网络错误数, 请求中止数: 结果.错误.请求中止数 } : null,
  进程: 结果.进程
};
结果.摘要 = 摘要;
const 时间名 = `桌面-${时戳}`;
await writeFile(join(输出目录, `${时间名}.json`), JSON.stringify(结果, null, 2), 'utf8');
const 行 = [
  `# 桌面端验收 ${时戳}`,
  '',
  `结论：**${摘要.结论}**`,
  '',
  `判据：窗口出现；登录界面非黑/白/花屏；登录页 data-亮度 为空且根元素 filter 为 none；控制台 error、pageerror、网络失败为 0；桌面桥存在且保存/读回/清除/恢复全部成功；进程退出且端口不再监听。`,
  '',
  '| 项目 | 实际 | 判定 |',
  '| --- | --- | --- |',
  `| 窗口出现 | ${JSON.stringify(结果.窗口?.窗口 ?? null)} | ${结果.判定?.窗口出现 ? '通过' : '不通过'} |`,
  `| 登录界面渲染 | 均值 ${结果.画面?.均值 ?? '无'} / 标准差 ${结果.画面?.标准差 ?? '无'} / 唯一色 ${结果.画面?.唯一色 ?? '无'} / ${结果.画面?.判定 ?? '无'}；客户端脚本 ${结果.窗口?.页面?.客户端脚本 ?? '未知'}；样式表 ${结果.窗口?.页面?.样式表数 ?? '未知'} | ${结果.判定?.登录界面渲染 ? '通过' : '不通过'} |`,
  `| 登录页无灰滤镜 | data-亮度 ${JSON.stringify(结果.窗口?.页面?.根亮度属性 ?? null)}；filter ${结果.窗口?.页面?.根滤镜 ?? '未知'} | ${结果.判定?.登录页无灰滤镜 ? '通过' : '不通过'} |`,
  `| 静态基址 | 404 ${结果.静态基址?.资源404数 ?? '无'} 个；首个前缀 ${结果.静态基址?.首个基址前缀 ?? '无'}；${结果.静态基址?.说明 ?? '无'} | ${结果.静态基址?.资源404数 === 0 ? '通过' : '不通过'} |`,
  `| 桌面桥 | 存在 ${结果.桥?.存在}；保存 ${结果.桥?.调用?.假令牌写入}；读回 ${结果.桥?.调用?.读回一致}；清除 ${结果.桥?.调用?.清除后令牌为空}；恢复 ${结果.桥?.调用?.恢复一致} | ${结果.判定?.桌面桥 ? '通过' : '不通过'} |`,
  `| 错误 | console error ${结果.错误?.consoleError ?? '无'}；warning ${结果.错误?.consoleWarning ?? '无'}；pageerror ${结果.错误?.pageerror ?? '无'}；网络错误 ${结果.错误?.网络错误数 ?? '无'}（请求中止 ${结果.错误?.请求中止数 ?? '无'}） | ${结果.判定?.错误清零 ? '通过' : '不通过'} |`,
  `| 进程退出 | 退出码 ${结果.进程?.退出码 ?? '未知'}；端口 ${结果.进程?.端口 ?? '未知'}；端口仍监听 ${结果.进程?.端口仍监听 ?? '未知'} | ${结果.进程?.已退出 && !结果.进程?.端口仍监听 ? '通过' : '不通过'} |`,
  '',
  `失败项：${摘要.失败项.length ? 摘要.失败项.join('；') : '无'}`,
  '',
  `产物：${结果.产物?.来源 ?? '无'}；现有 dist 基址 ${JSON.stringify(结果.产物?.现有基址 ?? null)}；外壳根 ${结果.产物?.外壳根 ?? '无'}`,
  '',
  `截图：${结果.画面?.截图 ?? '无'}`,
  '',
  `隔离用户数据：${结果.隔离?.用户数据 ?? '无'}（生效 ${结果.隔离?.隔离生效 ?? '未知'}）`,
  '',
  `清理：${清理记录.length ? 清理记录.join('；') : '无'}`,
  '',
  '## 错误去重',
  '',
  ...(结果.错误?.错误去重?.length ? 结果.错误.错误去重.map(项 => `- ×${项.次数} ${项.文本.replace(/\n/g, ' ').slice(0, 300)}`) : ['- 无']),
  '',
  '## 网络失败',
  '',
  ...(结果.错误?.网络失败?.length ? 结果.错误.网络失败.map(项 => `- ${项.类型} ${项.地址}`) : ['- 无'])
];
await writeFile(join(输出目录, `${时间名}.md`), 行.join('\n'), 'utf8');
console.log(JSON.stringify(摘要, null, 2));
if (!通过) process.exitCode = 1;
