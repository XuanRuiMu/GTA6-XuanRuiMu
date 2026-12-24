import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const 项目根 = fileURLToPath(new URL('../../', import.meta.url));
const 读 = (路径: string): string => readFileSync(`${项目根}${路径}`, 'utf8');
const 裸色正则 = /#[0-9a-fA-F]{3,8}\b|rgba?\([^)]*\)|(?<![\w-])(?:white|black)(?![\w-])/g;
const 开发者标签白名单 = new Set([
  'client/world/js/材质守护.js',
  'client/world/js/资产容错.js',
  'client/world/js/诊断.js'
]);
const 死类清单 = 'brand brand-heading brand-subtitle brand-titles camera-current camera-switch controls-hint fps-bad fps-ok fps-warn fullmap-subtitle fullmap-title gauge gauge-alt gauge-alt-label gauge-label gauge-meter gauge-speed gauge-top gauge-unit hint-label hud-bottom-right hud-top-left hud-top-right icon-hide icon-only icon-show icon-sm legend-counts mode-btn mode-indicator mode-label mode-switch pop-item pop-sub pop-title radar-key repo-link seg-label time-btn time-switch tool-label toolbar toolbar-divider tp-btn'.split(' ');

type 样式片段 = { 种类: string; 行: number; 文本: string };
type 裸色命中 = { 文件: string; 行: number; 种类: string; 色: string };

function 取字面量(源: string, 起: number): { 文本: string; 止: number } | null {
  const 引 = 源[起];
  if (引 !== '`' && 引 !== "'" && 引 !== '"') return null;
  let i = 起 + 1;
  while (i < 源.length) {
    if (源[i] === '\\') { i += 2; continue; }
    if (源[i] === 引) return { 文本: 源.slice(起 + 1, i), 止: i + 1 };
    i += 1;
  }
  return null;
}

function 行号(源: string, 偏移: number): number {
  return 源.slice(0, 偏移).split('\n').length;
}

function 提取内联样式串(源: string): 样式片段[] {
  const 结果: 样式片段[] = [];
  const 加 = (种类: string, 偏移: number, 文本: string): void => {
    if (文本.trim()) 结果.push({ 种类, 行: 行号(源, 偏移), 文本 });
  };
  for (const 匹 of 源.matchAll(/Object\.assign\(\s*[^,()]+\.style\s*,\s*\{/g)) {
    const 起 = 匹.index ?? 0;
    let i = 起 + 匹[0].length;
    let 深 = 1;
    for (; i < 源.length && 深 > 0; i += 1) {
      if (源[i] === '{') 深 += 1;
      else if (源[i] === '}') 深 -= 1;
    }
    加('Object.assign', 起, 源.slice(起, i));
  }
  for (const 匹 of 源.matchAll(/\.style\.cssText\s*=\s*/g)) {
    const 起 = 匹.index ?? 0;
    const 字 = 取字面量(源, 起 + 匹[0].length);
    if (字) 加('cssText', 起, 字.文本);
  }
  for (const 匹 of 源.matchAll(/\.textContent\s*=\s*/g)) {
    const 起 = 匹.index ?? 0;
    const 字 = 取字面量(源, 起 + 匹[0].length);
    if (字 && 字.文本.includes('{') && 字.文本.includes(':')) 加('style块', 起, 字.文本);
  }
  for (const 匹 of 源.matchAll(/const\s+(?:样式表|样式|样式内容)\s*=\s*/g)) {
    const 起 = 匹.index ?? 0;
    const 字 = 取字面量(源, 起 + 匹[0].length);
    if (字) 加('样式常量', 起, 字.文本);
  }
  return 结果;
}

function 提取裸色(文本: string): string[] {
  const 去注释 = 文本.replace(/\/\*[\s\S]*?\*\//g, '');
  return [...去注释.matchAll(裸色正则)].map(匹 => 匹[0]);
}

function 审计源(源: string, 文件: string): 裸色命中[] {
  if (开发者标签白名单.has(文件)) return [];
  const 命中: 裸色命中[] = [];
  for (const 片段 of 提取内联样式串(源)) {
    for (const 色 of 提取裸色(片段.文本)) 命中.push({ 文件, 行: 片段.行, 种类: 片段.种类, 色 });
  }
  return 命中;
}

function 收集脚本(目录: string, 结果: string[] = []): string[] {
  for (const 项 of readdirSync(join(项目根, 目录), { withFileTypes: true })) {
    const 相对 = `${目录}/${项.name}`;
    if (项.isDirectory()) 收集脚本(相对, 结果);
    else if (/\.(ts|js)$/.test(项.name) && !项.name.endsWith('.d.ts')) 结果.push(相对);
  }
  return 结果;
}

function 取块(样式: string, 起始选择器: string): string {
  const 归一 = 样式.replace(/\r\n/g, '\n');
  const 起 = 归一.lastIndexOf(起始选择器);
  assert.ok(起 >= 0, `找不到规则块 ${起始选择器}`);
  const 左 = 归一.indexOf('{', 起);
  assert.ok(左 >= 0, `${起始选择器} 后没有 {`);
  const 止 = 归一.indexOf('}', 左);
  assert.ok(止 > 左, `${起始选择器} 规则块没有闭合`);
  return 归一.slice(起, 止 + 1);
}

test('界面令牌审计_夹具_三类内联样式裸色必报且令牌化放行', () => {
  const 坏源 = [
    "const 样式 = document.createElement('style');",
    '样式.textContent = `.甲 { background: #123456; color: rgba(1, 2, 3, 0.5); }`;',
    "Object.assign(节点.style, { color: '#abcdef', border: '1px solid white' });",
    "层.style.cssText = 'background: black;';"
  ].join('\n');
  const 命中 = 审计源(坏源, '夹具.ts');
  const 色集 = 命中.map(项 => 项.色);
  assert.ok(色集.includes('#123456'), 'style 块里的十六进制裸色没报');
  assert.ok(色集.some(色 => 色.startsWith('rgba(1, 2, 3')), 'style 块里的 rgba 裸色没报');
  assert.ok(色集.includes('#abcdef'), 'Object.assign 里的十六进制裸色没报');
  assert.ok(色集.includes('white'), 'Object.assign 里的 white 没报');
  assert.ok(色集.includes('black'), 'cssText 里的 black 没报');
  const 好源 = [
    "const 样式 = document.createElement('style');",
    '样式.textContent = `.甲 { background: var(--外观-面-55); color: var(--外观-字-01); border: 1px solid transparent; outline-color: currentColor; background: color-mix(in srgb, var(--外观-面-102) 22%, transparent); }`;',
    "Object.assign(节点.style, { color: 'var(--外观-字-103)', background: 'var(--外观-面-29)' });",
    "层.style.cssText = 'background: var(--外观-面-55);';"
  ].join('\n');
  assert.deepEqual(审计源(好源, '夹具.ts'), []);
  assert.deepEqual(审计源(坏源, 'client/world/js/材质守护.js'), [], '开发者标签白名单应放行');
});

test('界面令牌审计_延迟块内联样式无裸色', () => {
  const 文件们 = [...收集脚本('client/ui'), ...收集脚本('client/world/js')];
  const 命中 = 文件们.flatMap(文件 => 审计源(读(文件), 文件));
  assert.deepEqual(
    命中,
    [],
    `内联样式仍有裸色：\n${命中.map(项 => `${项.文件}:${项.行}\t${项.种类}\t${项.色}`).join('\n')}`
  );
});

test('界面令牌审计_经济与背包内联样式已令牌化', () => {
  for (const 文件 of ['client/ui/经济界面.ts', 'client/ui/背包界面.ts']) {
    const 片段 = 提取内联样式串(读(文件));
    assert.ok(片段.length >= 4, `${文件} 内联样式片段数 ${片段.length}`);
    const 文本 = 片段.map(项 => 项.文本).join('\n');
    assert.ok(文本.includes('var(--外观-'), `${文件} 未使用外观令牌`);
    assert.equal(文本.includes('--HUD-'), false, `${文件} 不得再使用 --HUD-* 令牌`);
    assert.deepEqual(提取裸色(文本), [], `${文件} 仍有裸色`);
  }
  const 背包样式 = 读('client/ui/背包界面.css');
  assert.ok(背包样式.includes('var(--外观-'), '背包界面.css 必须走外观令牌');
  assert.equal(/#[0-9a-f]{3,8}\b|rgba?\(/i.test(背包样式), false, '背包界面.css 不得含裸色');
  assert.ok(背包样式.includes('backdrop-filter:'), '背包面板必须保留 backdrop-filter');
  assert.ok(背包样式.includes(':focus-visible'), '背包控件必须有 focus-visible 焦点环');
});

test('界面令牌审计_样式注入点白名单八处且index无内联style', () => {
  const 注入文件 = [...收集脚本('client/ui'), ...收集脚本('client/world/js'), ...收集脚本('client/gameplay')]
    .filter(文件 => 读(文件).includes("createElement('style')"));
  assert.deepEqual(注入文件.sort(), [
    'client/gameplay/世界客户端.ts',
    'client/ui/双持HUD.ts',
    'client/ui/情境交互提示.ts',
    'client/ui/暂停菜单.ts',
    'client/ui/游戏HUD.ts',
    'client/ui/玩法样式.ts',
    'client/ui/玩法状态条.ts',
    'client/ui/电台界面.ts'
  ].sort());
  assert.equal(读('index.html').includes('<style'), false, 'index.html 不应再有内联 style');
});

test('界面令牌审计_app固定定位且zoom规则排除面板', () => {
  const 应用样式 = 读('client/ui/app.css');
  const 应用块 = 取块(应用样式, '#app');
  assert.match(应用块, /position:\s*fixed;/);
  assert.match(应用块, /inset:\s*0;/);
  assert.match(应用块, /pointer-events:\s*none;/);
  assert.match(应用块, /display:\s*contents;/);
  assert.equal(读('client/ui/设置与引导.css').includes('#app'), false, '设置与引导.css 不得再写 #app');
  for (const 禁 of ['z-index', 'transform', 'filter', 'opacity']) {
    assert.ok(!应用块.includes(禁), `#app 不得设置 ${禁}`);
  }
  const HUD样式 = 读('client/ui/实机HUD.css');
  const zoom块 = 取块(HUD样式, '#app .hud > *');
  assert.match(zoom块, /zoom:\s*var\(--ui-scale,\s*1\)/);
  assert.ok(zoom块.includes('#app #store-status'), 'zoom 规则必须包含 #app #store-status');
  const zoom选择器 = zoom块.slice(0, zoom块.indexOf('{')).split(',').map(项 => 项.trim()).filter(Boolean);
  assert.ok(zoom选择器.length >= 11, `zoom 选择器数 ${zoom选择器.length}`);
  for (const 选择器 of zoom选择器) assert.ok(选择器.startsWith('#app '), `zoom 选择器必须限定 #app：${选择器}`);
  assert.ok(!zoom块.includes('#app > *'), '不得写 #app > *');
  for (const 面板 of ['.settings-panel', '.pause-panel', '.economy-panel', '.inventory-panel', '.fullmap-modal', '.tutorial-panel', '.wardrobe-panel', '.achievement-panel', '.challenge-panel']) {
    assert.ok(!zoom块.includes(面板), `zoom 规则不得包含面板 ${面板}`);
  }
  const 高对比块 = 取块(HUD样式, 'body.高对比度 #app .hud');
  assert.ok(高对比块.includes('var(--外观-字-128)'), '高对比度阴影必须走 --外观-字-128');
  assert.ok(!高对比块.includes('#000'), '高对比度阴影不得留 #000');
  assert.ok(!HUD样式.includes('#weapon-wheel-grid'), '旧武器轮盘 grid 规则必须删除');
});

test('界面令牌审计_认证浅色七十一变量并入认证令牌', () => {
  const 主题 = 读('client/ui/主题令牌.css');
  assert.equal(主题.includes('--认证-'), false, '主题令牌.css 不应再含 --认证-*');
  const 认证 = 读('client/ui/认证令牌.css');
  const 浅位 = 认证.lastIndexOf(':root[data-theme="light"]');
  assert.ok(浅位 > 认证.indexOf(':root {'), '浅色块必须在深色 :root 之后');
  const 浅块 = 认证.slice(浅位);
  const 变量 = [...浅块.matchAll(/--认证-[^:]+:/g)].map(匹 => 匹[0]);
  assert.equal(变量.length, 71, `浅色 --认证-* 变量数 ${变量.length}`);
  for (const 名 of ['--认证-面:', '--认证-字-主:', '--认证-红-4:', '--认证-卡影-登录:', '--认证-卡-面:', '--认证-卡-字-主:', '--认证-卡-主色:', '--认证-卡-线:', '--认证-卡-错:', '--认证-卡-聚焦:', '--认证-卡-滚动:']) {
    assert.ok(浅块.includes(名), `浅色块缺 ${名}`);
  }
  assert.ok(认证.slice(0, 浅位).includes('--认证-找外宽: 420px;'), '找回卡宽度令牌只在深色 :root 声明一次');
  for (const 名 of ['--认证-金-杆:', '--认证-滚动色:', '--认证-字-次:', '--认证-金-深:', '--认证-输入线:', '--认证-聚焦:', '--认证-卡-错-面:', '--认证-卡-错-边:', '--认证-卡-错-副:']) {
    assert.ok(!认证.includes(名), `旧金色令牌 ${名} 已无消费方，必须清掉`);
  }
  for (const 名 of ['--认证-勾选边:', '--认证-勾选蓝-底:', '--认证-勾选粉-底:', '--认证-浮面:', '--认证-浮题:', '--认证-浮文:', '--认证-浮悬底:', '--认证-浮钮-文:', '--认证-浮滚轨:', '--认证-浮滚块:', '--认证-浮滚块-悬:']) {
    assert.ok(浅块.includes(名), `浅色块缺母本同源令牌 ${名}`);
    assert.ok(认证.slice(0, 浅位).includes(名), `深色块缺母本同源令牌 ${名}`);
  }
});

test('界面令牌审计_字体回退与迁入样式令牌化', () => {
  const 字体 = 读('client/styles/字体.css');
  assert.ok(字体.includes('--字体-中文回退'));
  assert.ok(字体.includes('PingFang SC'));
  assert.ok(字体.includes('Microsoft YaHei'));
  const 玩法 = 读('client/ui/gameplay.css');
  for (const 选择器 of ['.atm-tiers button', '.phone-shorts-controls button']) {
    const 块 = 取块(玩法, 选择器);
    const 高 = /min-height:\s*([\d.]+)px/.exec(块);
    assert.ok(高 && Number(高[1]) >= 44, `${选择器} min-height 不足 44px`);
  }
  const atm块 = 取块(玩法, '.atm-hint');
  assert.ok(atm块.includes('var(--外观-'), 'ATM 样式未令牌化');
  assert.deepEqual(提取裸色(atm块), [], 'ATM 样式仍有裸色');
  const 短片块 = 取块(玩法, '.phone-shorts-fill');
  assert.ok(短片块.includes('var(--外观-青)'));
  assert.ok(短片块.includes('var(--外观-粉)'));
});

test('界面令牌审计_死副本已删且基础样式死类清零基线一致', () => {
  assert.equal(existsSync(join(项目根, 'client/styles/css/style.css')), false, '死副本 style.css 未删除');
  assert.equal(existsSync(join(项目根, 'client/styles/css')), false, '空目录 client/styles/css 未删除');
  const slop = 读('client/ui/基础样式.css');
  const 选择器们 = [...slop.replace(/\/\*[\s\S]*?\*\//g, '').matchAll(/([^{}]+)\{/g)]
    .map(匹 => 匹[1])
    .filter(选择器 => !选择器.trim().startsWith('@'));
  for (const 类 of 死类清单) {
    const 正则 = new RegExp(`\\.${类}(?![A-Za-z0-9_-])`);
    assert.ok(!选择器们.some(选择器 => 正则.test(选择器)), `基础样式 仍含死类 .${类}`);
  }
  const 基线行 = 读('基线-基础样式.tsv').split(/\r?\n/)[0].split('\t');
  const 字节 = readFileSync(join(项目根, 'client/ui/基础样式.css'));
  const 哈希 = createHash('sha256').update(字节).digest('hex').toUpperCase();
  assert.equal(基线行[0], 'client\\ui\\基础样式.css');
  assert.equal(Number(基线行[1]), 字节.length, '基线字节数不一致');
  assert.equal(基线行[2], 哈希, '基线 SHA-256 不一致');
});

test('界面令牌审计_死hud规则已删且保留在用规则', () => {
  const 应用 = 读('client/ui/app.css');
  for (const 死 of ['#hud', '#hud-brand', '#hud-right', '#hud-time', '#hud-health', '#hud-weapon', '#hud-mode']) {
    const 正则 = new RegExp(`${死}(?![\\w-])`);
    assert.ok(!正则.test(应用), `app.css 仍含死规则 ${死}`);
  }
  assert.ok(应用.includes('#hud-status'));
  assert.ok(应用.includes('#hud-players'));
});

test('界面令牌审计_拍照快门与彩蛋遮罩受击红边对比度令牌', () => {
  const 游戏HUD = 读('client/ui/游戏HUD.ts');
  const 快门块 = 取块(游戏HUD, '.photo-shutter {');
  assert.ok(快门块.includes('background: var(--外观-粉)'));
  assert.ok(快门块.includes('color: var(--外观-字-反)'), '拍照快门文字必须用 --外观-字-反');
  assert.ok(游戏HUD.includes('.photo-shutter:hover { background: var(--外观-粉-深); }'));
  const 彩蛋 = 读('client/world/js/彩蛋呈现.js');
  assert.ok(彩蛋.includes("background: 'var(--HUD-白金)'"), '彩蛋遮罩应为恒定暖白');
  const 射击 = 读('client/world/js/射击反馈.js');
  assert.ok(射击.includes('color-mix(in srgb,var(--外观-面-102) 82%,transparent) 100%'), '受击红边应保留 82% 透明度');
});
