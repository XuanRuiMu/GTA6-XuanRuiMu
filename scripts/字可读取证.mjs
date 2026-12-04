import { chromium } from 'playwright';
import { mkdir, writeFile } from 'node:fs/promises';
import { existsSync, readFileSync } from 'node:fs';
import { spawn, spawnSync } from 'node:child_process';
import { 清理旧临时配置目录 } from './浏览器收尸.mjs';
import { 确保端口可用, 收尾清理, 检查验收前提 } from './浏览器守则.mjs';

清理旧临时配置目录();

const QA端口 = Number(process.env.GTA6_DEV_PORT || 5175);
const 世界端口 = Number(process.env.GTA6_WORLD_PORT || 8787);
const 地址 = process.env.GTA6_QA_URL || `http://127.0.0.1:${QA端口}/GTA6/`;
const 输出 = '临时文件/认证截图/字可读';
const 字号下限 = 14;
const 字重下限 = 600;
const 对比度下限 = 4.5;
const 视口宽 = 1792;
const 视口高 = 959;

const 临时服务 = [];
const 清理记录 = [];
let 浏览器 = null;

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

const OCR脚本 = '临时文件/字可读-ocr.ps1';

async function 写OCR脚本() {
  const 源码 = `param([string]$Path, [string]$Out = '', [string]$Lang = 'zh-Hans-CN')
Add-Type -AssemblyName System.Runtime.WindowsRuntime
$asTaskGeneric = ([System.WindowsRuntimeSystemExtensions].GetMethods() | Where-Object {
  $_.Name -eq 'AsTask' -and $_.GetParameters().Count -eq 1 -and $_.GetParameters()[0].ParameterType.Name -eq 'IAsyncOperation\`1'
})[0]
function Await($op, $type) {
  $asTask = $asTaskGeneric.MakeGenericMethod($type)
  $t = $asTask.Invoke($null, @($op))
  $t.Wait(-1) | Out-Null
  return $t.Result
}
[Windows.Storage.StorageFile, Windows.Storage, ContentType = WindowsRuntime] | Out-Null
[Windows.Graphics.Imaging.BitmapDecoder, Windows.Graphics.Imaging, ContentType = WindowsRuntime] | Out-Null
[Windows.Media.Ocr.OcrEngine, Windows.Foundation, ContentType = WindowsRuntime] | Out-Null
[Windows.Globalization.Language, Windows.Globalization, ContentType = WindowsRuntime] | Out-Null
if (-not (Test-Path -LiteralPath $Path)) { Write-Output 'OCR_MISSING_FILE'; exit 2 }
$full = (Resolve-Path -LiteralPath $Path).Path
$file = Await ([Windows.Storage.StorageFile]::GetFileFromPathAsync($full)) ([Windows.Storage.StorageFile])
$stream = Await ($file.OpenAsync([Windows.Storage.FileAccessMode]::Read)) ([Windows.Storage.Streams.IRandomAccessStream])
$decoder = Await ([Windows.Graphics.Imaging.BitmapDecoder]::CreateAsync($stream)) ([Windows.Graphics.Imaging.BitmapDecoder])
$bitmap = Await ($decoder.GetSoftwareBitmapAsync()) ([Windows.Graphics.Imaging.SoftwareBitmap])
$engine = $null
try { $engine = [Windows.Media.Ocr.OcrEngine]::TryCreateFromLanguage([Windows.Globalization.Language]::new($Lang)) } catch { $engine = $null }
if (-not $engine) { $engine = [Windows.Media.Ocr.OcrEngine]::TryCreateFromUserProfileLanguages() }
if (-not $engine) { Write-Output 'OCR_NO_ENGINE'; exit 3 }
$result = Await ($engine.RecognizeAsync($bitmap)) ([Windows.Media.Ocr.OcrResult])
$lines = @()
foreach ($line in $result.Lines) { $lines += $line.Text }
$stream.Dispose()
if ($Out -ne '') { [System.IO.File]::WriteAllLines($Out, $lines, (New-Object System.Text.UTF8Encoding($false))) }
foreach ($line in $lines) { Write-Output $line }
`;
  await writeFile(OCR脚本, 源码, 'utf8');
}

function OCR图(图片, 文本输出) {
  const 结果 = spawnSync('powershell.exe', ['-NoProfile', '-ExecutionPolicy', 'Bypass', '-File', OCR脚本, '-Path', 图片, '-Out', 文本输出], { encoding: 'utf8', timeout: 90000 });
  const 行 = String(结果.stdout || '').split('\n').map(行 => 行.trim()).filter(Boolean);
  const 文件行 = existsSync(文本输出) ? readFileSync(文本输出, 'utf8').split('\n').map(行 => 行.trim()).filter(Boolean) : [];
  return { 退出码: 结果.status, 行: 文件行.length > 0 ? 文件行 : 行, 原始错误: String(结果.stderr || '').slice(0, 200) };
}

const 归一 = (值) => String(值 || '').replace(/[\s　]/g, '');

const 读样式 = () => {
  const 解析色值 = 色 => {
    const 命中 = String(色).match(/rgba?\(([^)]+)\)/);
    if (!命中) return null;
    const 段 = 命中[1].split(',').map(值 => Number(值.trim()));
    return { r: 段[0], g: 段[1], b: 段[2], a: 段.length > 3 ? 段[3] : 1 };
  };
  const 叠色 = (上层, 下层) => ({ r: 上层.r * 上层.a + 下层.r * (1 - 上层.a), g: 上层.g * 上层.a + 下层.g * (1 - 上层.a), b: 上层.b * 上层.a + 下层.b * (1 - 上层.a), a: 1 });
  const 线化 = 值 => { const 比 = 值 / 255; return 比 <= 0.04045 ? 比 / 12.92 : Math.pow((比 + 0.055) / 1.055, 2.4); };
  const 亮度 = 色 => 0.2126 * 线化(色.r) + 0.7152 * 线化(色.g) + 0.0722 * 线化(色.b);
  const 对比度 = (甲, 乙) => { const 明 = Math.max(亮度(甲), 亮度(乙)); const 暗 = Math.min(亮度(甲), 亮度(乙)); return Math.round(((明 + 0.05) / (暗 + 0.05)) * 100) / 100; };
  const 算对比度 = () => {
    const 面 = document.getElementById('rz-error');
    const 文 = document.getElementById('rz-error-text');
    if (!面 || !文) return null;
    const 层们 = [];
    let 当前 = 面;
    while (当前) {
      const 色 = 解析色值(getComputedStyle(当前).backgroundColor);
      if (色 && 色.a > 0) 层们.push(色);
      当前 = 当前.parentElement;
    }
    if (层们.length === 0) return null;
    let 底 = 层们[层们.length - 1];
    const 合成 = [];
    for (let 序 = 层们.length - 2; 序 >= 0; 序 -= 1) { 底 = 叠色(底, 层们[序]); 合成.push({ r: Math.round(底.r), g: Math.round(底.g), b: Math.round(底.b) }); }
    const 终底 = 合成.length > 0 ? 合成[0] : { r: Math.round(底.r), g: Math.round(底.g), b: Math.round(底.b) };
    const 字色 = 解析色值(getComputedStyle(文).color);
    return {
      文字色: getComputedStyle(文).color,
      带底色: getComputedStyle(面).backgroundColor,
      合成后底色: `rgb(${终底.r}, ${终底.g}, ${终底.b})`,
      对比度: 字色 ? 对比度(字色, 终底) : null,
      全链路背景: 层们.map(色 => `rgba(${Math.round(色.r)}, ${Math.round(色.g)}, ${Math.round(色.b)}, ${色.a})`)
    };
  };

  const 目标 = [
    ['错误带', '#rz-error'],
    ['错误文', '#rz-error-text'],
    ['重试钮', '#rz-error-retry'],
    ['找回验证码钮', '#rz-reset-send'],
    ['人机说明', '#rz-captcha-caption'],
    ['手机号提示', 'label.rz-浮']
  ];
  const 表 = {};
  for (const [名, 选择器] of 目标) {
    const 节 = document.querySelector(选择器);
    if (!节) { 表[名] = null; continue; }
    const 样 = getComputedStyle(节);
    表[名] = { 选择器, 字号: 样.fontSize, 字号数: Math.round(parseFloat(样.fontSize) * 100) / 100, 字重: 样.fontWeight, 行高: 样.lineHeight, 隐藏: Boolean(节.hidden) || 样.display === 'none' };
  }
  const 提示 = document.querySelector('.rz-提示');
  if (提示) { const 样 = getComputedStyle(提示); 表['提示行'] = { 选择器: '.rz-提示', 字号: 样.fontSize, 字号数: Math.round(parseFloat(样.fontSize) * 100) / 100, 字重: 样.fontWeight, 行高: 样.lineHeight, 隐藏: false }; }
  const 条款段 = document.querySelector('.rz-段');
  if (条款段) { const 样 = getComputedStyle(条款段); 表['条款正文'] = { 选择器: '.rz-段', 字号: 样.fontSize, 字号数: Math.round(parseFloat(样.fontSize) * 100) / 100, 字重: 样.fontWeight, 行高: 样.lineHeight, 隐藏: false }; }

  const 文 = document.getElementById('rz-error-text');
  const 首字 = (() => {
    if (!文 || !文.firstChild || 文.firstChild.nodeType !== 3) return null;
    const 范 = document.createRange();
    范.setStart(文.firstChild, 0);
    范.setEnd(文.firstChild, 1);
    const 位 = 范.getBoundingClientRect();
    const 带位 = document.getElementById('rz-error').getBoundingClientRect();
    const 样 = getComputedStyle(document.getElementById('rz-error'));
    const 左 = 带位.left + parseFloat(样.paddingLeft) + parseFloat(样.borderLeftWidth);
    return { 首字左: Math.round(位.left * 10) / 10, 内容框左: Math.round(左 * 10) / 10, 左差: Math.round((左 - 位.left) * 10) / 10, 首字宽: Math.round(位.width * 10) / 10, 首字高: Math.round(位.height * 10) / 10 };
  })();
  const 钮 = document.getElementById('rz-login-quhao');
  const 号 = 钮?.querySelector('.rz-选钮号');
  const 提交 = document.getElementById('rz-login-submit');
  const 卡 = document.getElementById('rz-card');
  const 框 = 节 => { if (!节) return null; const 位 = 节.getBoundingClientRect(); return { x: Math.round(位.x * 10) / 10, y: Math.round(位.y * 10) / 10, 宽: Math.round(位.width * 10) / 10, 高: Math.round(位.height * 10) / 10 }; };
  return {
    视口: [window.innerWidth, window.innerHeight],
    设备像素比: window.devicePixelRatio,
    错误文: 文 ? 文.textContent : null,
    错误文码点: 文 ? [...文.textContent].length : null,
    首字,
    区号显示: 号 ? 号.textContent : null,
    区号dataset: 钮 ? 钮.dataset.区号 ?? null : null,
    错误带框: 框(document.getElementById('rz-error')),
    提交钮框: 框(提交),
    卡片框: 框(卡),
    样式表: 表,
    对比: 算对比度()
  };
};

async function 主流程(页) {
  await 页.goto(地址, { waitUntil: 'domcontentloaded' });
  await 页.waitForTimeout(2500);
  await 页.evaluate(() => { document.getElementById('entry-wechat')?.click(); });
  await 页.waitForTimeout(800);

  const 提交隐藏态 = await 页.evaluate(() => {
    const 位 = document.getElementById('rz-login-submit')?.getBoundingClientRect();
    return 位 ? { y: Math.round(位.y * 10) / 10, 高: Math.round(位.height * 10) / 10 } : null;
  });

  await 页.evaluate(() => {
    const 电话 = document.getElementById('rz-login-tel');
    const 密码 = document.getElementById('rz-login-pwd');
    if (电话) { 电话.value = '13800138000'; 电话.dispatchEvent(new Event('input', { bubbles: true })); }
    if (密码) { 密码.value = 'Qa!12345678'; 密码.dispatchEvent(new Event('input', { bubbles: true })); }
  });
  await 页.waitForTimeout(250);
  await 页.evaluate(() => { document.getElementById('rz-login-submit')?.click(); });
  await 页.waitForFunction(() => document.getElementById('rz-error-text')?.textContent?.length, null, { timeout: 30000 }).catch(() => {});
  await 页.waitForTimeout(700);

  await mkdir(输出, { recursive: true });
  const 卡图 = `${输出}/card-${视口宽}x${视口高}.png`;
  const 带图 = `${输出}/band-${视口宽}x${视口高}.png`;
  await 页.locator('#rz-card').screenshot({ path: 卡图 });
  await 页.locator('#rz-error').screenshot({ path: 带图 });

  const 浮标对比 = await 页.evaluate(() => {
    const 测 = () => {
      const 浮 = [...document.querySelectorAll('#rz-login label.rz-浮')].find(节 => getComputedStyle(节).top === '-5px') ?? document.querySelector('#rz-login label.rz-浮');
      const 钮 = document.getElementById('rz-login-quhao');
      const 域 = document.getElementById('rz-login-tel');
      const 组 = 浮?.closest('.rz-组');
      const 框 = 节 => { if (!节) return null; const 位 = 节.getBoundingClientRect(); return { 上: Math.round(位.top * 10) / 10, 下: Math.round(位.bottom * 10) / 10, 左: Math.round(位.left * 10) / 10, 右: Math.round(位.right * 10) / 10, 宽: Math.round(位.width * 10) / 10, 高: Math.round(位.height * 10) / 10 }; };
      const 浮框 = 框(浮);
      const 域框 = 框(域);
      const 钮框 = 框(钮);
      return {
        浮标字号: 浮 ? getComputedStyle(浮).fontSize : null,
        浮标行高: 浮 ? getComputedStyle(浮).lineHeight : null,
        浮标: 浮框,
        浮标上: 浮框 ? 浮框.上 : null,
        浮标下: 浮框 ? 浮框.下 : null,
        浮标压在输入框上方: 浮框 && 域框 ? Math.round((域框.上 - 浮框.下) * 10) / 10 : null,
        浮动位移: 浮 ? getComputedStyle(浮).top : null,
        组高: 组 ? Math.round(组.getBoundingClientRect().height * 10) / 10 : null,
        组上: 组 ? Math.round(组.getBoundingClientRect().top * 10) / 10 : null,
        上方邻居底: (() => {
          const 邻 = 组?.previousElementSibling;
          if (邻) return Math.round(邻.getBoundingClientRect().bottom * 10) / 10;
          const 卡 = document.getElementById('rz-card');
          if (!卡) return null;
          const 样 = getComputedStyle(卡);
          return Math.round((卡.getBoundingClientRect().top + parseFloat(样.paddingTop) + parseFloat(样.borderTopWidth)) * 10) / 10;
        })(),
        输入文字顶: 域 ? Math.round((域.getBoundingClientRect().top + parseFloat(getComputedStyle(域).paddingTop)) * 10) / 10 : null,
        域宽: 域框 ? 域框.宽 : null,
        钮与域水平间距: 钮框 && 域框 ? Math.round((域框.左 - 钮框.右) * 10) / 10 : null,
        钮与域顶差: 钮框 && 域框 ? Math.round((域框.上 - 钮框.上) * 10) / 10 : null,
        提交钮上: (() => { const 节 = document.getElementById('rz-login-submit'); if (!节) return null; return Math.round(节.getBoundingClientRect().top * 10) / 10; })()
      };
    };
    const 现 = 测();
    const 根 = document.documentElement;
    const 原 = 根.style.getPropertyValue('--认证-假字号');
    根.style.setProperty('--认证-假字号', '11px');
    const 旧 = 测();
    根.style.setProperty('--认证-假字号', 原 || '14px');
    return { 现, 旧 };
  });

  const 读数 = await 页.evaluate(读样式);
  const 卡文字OCR = OCR图(卡图, `${输出}/card-ocr.txt`);
  const 带文字OCR = OCR图(带图, `${输出}/band-ocr.txt`);

  const 卡行 = 卡文字OCR.行;
  const 平 = 卡行.join('\n');
  const 命中 = 归一(平).includes('认证失败');
  const 带命中 = 归一(带文字OCR.行.join('\n')).includes('认证失败');

  const 条款正文 = await (async () => {
    await 页.evaluate(() => { document.getElementById('rz-tab-register')?.click(); });
    await 页.waitForTimeout(400);
    await 页.evaluate(() => { document.getElementById('rz-reg-terms')?.click(); });
    await 页.waitForFunction(() => document.querySelector('.rz-段'), null, { timeout: 10000 }).catch(() => {});
    await 页.waitForTimeout(300);
    const 值 = await 页.evaluate(() => {
      const 节 = document.querySelector('.rz-段');
      if (!节) return null;
      const 样 = getComputedStyle(节);
      const 位 = 节.getBoundingClientRect();
      const 弹 = 节.closest('[id]');
      return { 字号: 样.fontSize, 字号数: Math.round(parseFloat(样.fontSize) * 100) / 100, 字重: 样.fontWeight, 行高: 样.lineHeight, 在视口内: 位.top >= 0 && 位.bottom <= window.innerHeight + 1, 容器: 弹 ? 弹.id : null };
    });
    return 值;
  })();

  const 提交可见态 = 读数.提交钮框;
  const 位移 = 提交隐藏态 && 提交可见态 ? Math.round((提交可见态.y - 提交隐藏态.y) * 10) / 10 : null;

  return {
    条款正文,
    浮标对比,
    卡片截图: 卡图,
    错误带截图: 带图,
    OCR: { 卡片行: 卡行, 错误带行: 带文字OCR.行, 卡片退出码: 卡文字OCR.退出码, 卡片错误: 卡文字OCR.原始错误 || null },
    OCR读回认证失败: 命中,
    OCR读回错误带: 带命中,
    提示隐藏时提交钮: 提交隐藏态,
    提示显示时提交钮: 提交可见态,
    提交钮位移: 位移,
    提交钮在卡内: 读数.卡片框 && 提交可见态 ? (提交可见态.y + 提交可见态.高 <= 读数.卡片框.y + 读数.卡片框.高 + 0.5) : null,
    读数
  };
}

const 断言表 = [];

try {
  await 确保服务();
  await 写OCR脚本();
  浏览器 = await chromium.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: false, args: ['--no-first-run', '--mute-audio', '--enable-unsafe-webgpu', '--ignore-gpu-blocklist', '--enable-features=Vulkan', `--window-size=${视口宽},${视口高 + 60}`] });
  const 上 = await 浏览器.newContext({ viewport: { width: 视口宽, height: 视口高 }, deviceScaleFactor: 1 });
  await 上.addInitScript(() => { localStorage.clear(); sessionStorage.clear(); localStorage.setItem('leonida.tutorial.enabled', '0'); localStorage.setItem('leonida.language', 'zh-CN'); });
  const 页 = await 上.newPage();
  const 页面错 = [];
  页.on('pageerror', 错误 => 页面错.push(String(错误?.message ?? 错误).split('\n')[0].slice(0, 200)));

  const 结果 = await 主流程(页);

  断言表.push({ 项: '错误文文案完整（认证失败 4 码点）', 通过: 结果.读数.错误文 === '认证失败' && 结果.读数.错误文码点 === 4, 实测: `${结果.读数.错误文} / ${结果.读数.错误文码点}` });
  const 错误文样式 = 结果.读数.样式表['错误文'];
  断言表.push({ 项: `错误文字号 ≥ ${字号下限}px`, 通过: Boolean(错误文样式) && 错误文样式.字号数 >= 字号下限, 实测: 错误文样式 ? 错误文样式.字号 : '缺失' });
  断言表.push({ 项: `错误文字重 ≥ ${字重下限}`, 通过: Boolean(错误文样式) && Number(错误文样式.字重) >= 字重下限, 实测: 错误文样式 ? 错误文样式.字重 : '缺失' });
  断言表.push({ 项: `错误文对比度 ≥ ${对比度下限}:1`, 通过: Boolean(结果.读数.对比) && 结果.读数.对比.对比度 >= 对比度下限, 实测: 结果.读数.对比 ? `${结果.读数.对比.对比度}:1（${结果.读数.对比.文字色} on ${结果.读数.对比.合成后底色}）` : '缺失' });
  断言表.push({ 项: '条款弹层正文 字号 ≥ 14px', 通过: Boolean(结果.条款正文) && 结果.条款正文.字号数 >= 字号下限, 实测: 结果.条款正文 ? `${结果.条款正文.字号}（容器 ${结果.条款正文.容器}，在视口内 ${结果.条款正文.在视口内}）` : '未打开条款弹层' });

  for (const 名 of ['重试钮', '找回验证码钮', '人机说明', '提示行']) {
    const 项 = 结果.读数.样式表[名];
    if (!项) { 断言表.push({ 项: `${名} 存在`, 通过: false, 实测: '未渲染' }); continue; }
    断言表.push({ 项: `${名} 字号 ≥ ${字号下限}px`, 通过: 项.字号数 >= 字号下限, 实测: `${项.选择器} ${项.字号}` });
  }
  断言表.push({ 项: 'OCR 从卡片 1x 截图读回「认证失败」', 通过: 结果.OCR读回认证失败, 实测: 结果.OCR.卡片行.filter(行 => 归一(行).includes('认证') || 归一(行).includes('失败')).join(' | ') || '(未命中)' });
  断言表.push({ 项: '提交钮未被提示带推出卡片', 通过: 结果.提交钮在卡内 === true, 实测: JSON.stringify({ 提交: 结果.提示显示时提交钮, 卡片: 结果.读数.卡片框, 位移: 结果.提交钮位移 }) });
  const 浮现 = 结果.浮标对比.现;
  const 浮旧 = 结果.浮标对比.旧;
  断言表.push({ 项: '浮起字段名 ≥ 14px', 通过: Boolean(浮现.浮标字号) && parseFloat(浮现.浮标字号) >= 字号下限, 实测: `${浮现.浮标字号}（原 ${浮旧.浮标字号}）` });
  断言表.push({ 项: '浮标不压输入框文字', 通过: 浮现.浮标下 !== null && 浮现.浮标下 < 浮现.输入文字顶, 实测: `浮标底 ${浮现.浮标下}px / 输入文字顶 ${浮现.输入文字顶}px（原 浮标底 ${浮旧.浮标下} / 文字顶 ${浮旧.输入文字顶}）` });
  断言表.push({ 项: '浮标不压上方邻居', 通过: 浮现.浮标上 >= 浮现.上方邻居底, 实测: `浮标上 ${浮现.浮标上}px / 上方邻居底 ${浮现.上方邻居底}px（组上 ${浮现.组上}px）` });
  断言表.push({ 项: '组高不因字号变大而增高', 通过: Math.abs(浮现.组高 - 浮旧.组高) <= 0.5, 实测: `${浮现.组高}px（原 ${浮旧.组高}px）` });
  断言表.push({ 项: '区号与输入框水平/垂直间距不变', 通过: Math.abs(浮现.钮与域水平间距 - 浮旧.钮与域水平间距) <= 0.5 && Math.abs(浮现.钮与域顶差 - 浮旧.钮与域顶差) <= 0.5, 实测: `水平 ${浮现.钮与域水平间距}/${浮旧.钮与域水平间距}，顶差 ${浮现.钮与域顶差}/${浮旧.钮与域顶差}` });
  断言表.push({ 项: '提交钮未被字号改动推移', 通过: Math.abs(浮现.提交钮上 - 浮旧.提交钮上) <= 0.5, 实测: `${浮现.提交钮上}px（原 ${浮旧.提交钮上}px）` });
  断言表.push({ 项: '页面无运行时错误', 通过: 页面错.length === 0, 实测: 页面错.join(' | ') || '无' });

  const 通过 = 断言表.every(项 => 项.通过);
  const 报告 = { 通过, 地址, 视口: [视口宽, 视口高], 断言: 断言表, 结果 };
  await writeFile('临时文件/字可读取证.json', JSON.stringify(报告, null, 2), 'utf8');
  console.log(JSON.stringify({ 通过, 断言: 断言表 }, null, 1));
  process.exitCode = 通过 ? 0 : 1;
} catch (错误) {
  const 报告 = { 通过: false, 崩: String(错误?.message ?? 错误).split('\n')[0], 断言: 断言表 };
  await writeFile('临时文件/字可读取证.json', JSON.stringify(报告, null, 2), 'utf8');
  console.log(JSON.stringify(报告, null, 1));
  process.exitCode = 1;
} finally {
  await 收尾清理({ 浏览器, 服务们: 临时服务, 记录: 清理记录 });
}