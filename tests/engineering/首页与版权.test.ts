import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, statSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { 文本 as 中文表 } from '../../client/locales/zh-CN.js';
import { 文本 as 英文表 } from '../../client/locales/en-US.js';

const 项目根 = fileURLToPath(new URL('../../', import.meta.url));
const 读 = (路径: string): string => readFileSync(`${项目根}${路径}`, 'utf8');

const 蓝框 = { 左: 311, 上: 25, 右: 687, 下: 104 };
const 匹配 = { 系数: 0.9814, 缩放: 0.5625, 横: 450, 纵: 163, 视口宽: 1080, 视口高: 582 };
const 期望 = {
  左: ((匹配.横 + 蓝框.左 * 匹配.缩放) / 匹配.视口宽) * 100,
  上: ((匹配.纵 + 蓝框.上 * 匹配.缩放) / 匹配.视口高) * 100,
  宽: (((蓝框.右 - 蓝框.左) * 匹配.缩放) / 匹配.视口宽) * 100,
  高: (((蓝框.下 - 蓝框.上) * 匹配.缩放) / 匹配.视口高) * 100
};

function 取规则(样式: string, 选择器: string): string {
  const 起 = 样式.indexOf(`${选择器} {`);
  assert.ok(起 >= 0, `缺少样式规则 ${选择器}`);
  return 样式.slice(起, 样式.indexOf('}', 起) + 1);
}

function png尺寸(路径: string): { 宽: number; 高: number; 色型: number } {
  const 字节 = readFileSync(`${项目根}${路径}`);
  assert.equal(字节.toString('ascii', 1, 4), 'PNG', `${路径} 不是 PNG`);
  return { 宽: 字节.readUInt32BE(16), 高: 字节.readUInt32BE(20), 色型: 字节[25] };
}

function ico尺寸(路径: string): number[] {
  const 字节 = readFileSync(`${项目根}${路径}`);
  assert.equal(字节.readUInt16LE(0), 0, `${路径} 保留位应为 0`);
  assert.equal(字节.readUInt16LE(2), 1, `${路径} 应为 ICO 类型`);
  const 数量 = 字节.readUInt16LE(4);
  const 尺寸表: number[] = [];
  for (let 序 = 0; 序 < 数量; 序 += 1) {
    const 偏 = 6 + 序 * 16;
    尺寸表.push(字节[偏] === 0 ? 256 : 字节[偏]);
  }
  return 尺寸表.sort((甲, 乙) => 甲 - 乙);
}

test('首页_五字坐标由模板匹配结果反算且与样式一致', () => {
  const 样式 = 读('client/ui/首页英雄.css');
  const 块 = 取规则(样式, '.首页标题');
  const 取 = (名: string): number => {
    const 匹 = new RegExp(`${名}:\\s*([\\d.]+)cq[wh]`).exec(块);
    assert.ok(匹, `.首页标题 缺少 ${名}`);
    return Number(匹[1]);
  };
  assert.equal(取('left').toFixed(3), 期望.左.toFixed(3));
  assert.equal(取('top').toFixed(3), 期望.上.toFixed(3));
  assert.equal(取('width').toFixed(3), 期望.宽.toFixed(3));
  assert.equal(取('height').toFixed(3), 期望.高.toFixed(3));
  assert.ok(匹配.系数 > 0.9, '模板匹配系数必须高于 0.9 才能采用截图定位');
  const 页面 = 读('index.html');
  assert.equal(页面.includes('id="首页标题"'), true);
  assert.equal(页面.includes('data-i18n-aria="首页.标题"'), true);
});

test('首页_六套字效可切换且默认组合为扫光加逐字', () => {
  const 源码 = 读('client/ui/首页英雄.ts');
  const 样式 = 读('client/ui/首页英雄.css');
  for (const 类名 of ['字效-扫光', '字效-逐字', '字效-霓虹', '字效-打字机', '字效-故障', '字效-视差']) {
    assert.ok(源码.includes(`'${类名}'`), `字效表缺少 ${类名}`);
    assert.ok(样式.includes(类名), `样式缺少 ${类名}`);
  }
  const 默认 = /值: '默认'[^}]*类名: \['字效-扫光', '字效-逐字'\]/.test(源码);
  assert.equal(默认, true, '默认动效必须是扫光 + 逐字组合');
  const 页面 = 读('index.html');
  assert.equal(/class="首页标题 字效-扫光 字效-逐字"/.test(页面), true);
  for (const 名 of ['扫光', '逐字入场', '呼吸光晕']) assert.equal(样式.includes(`@keyframes ${名}`), false, `逐字装饰已由整块液态银取代，不得残留 @keyframes ${名}`);
  assert.ok(样式.includes('@keyframes 液态流银'), '整块液态银动画缺失');
  assert.equal(源码.includes('写本地(存储键, 归一)'), true, '动效选择必须持久化（写入失败要记错误级计数）');
});

test('首页_液态流银只动背景位移且无逐字延迟', () => {
  const 样式 = 读('client/ui/首页英雄.css').replace(/\r\n/g, '\n');
  const 起 = 样式.indexOf('@keyframes 液态流银 {');
  assert.ok(起 >= 0, '缺少 @keyframes 液态流银');
  const 块 = 样式.slice(起, 样式.indexOf('\n}\n', 起) + 2);
  const 属性 = [...块.matchAll(/([a-z-]+)\s*:/g)].map(匹 => 匹[1]);
  assert.deepEqual([...new Set(属性)], ['background-position'], `液态流银 只能声明 background-position，实测 ${[...new Set(属性)].join('/')}`);
  assert.equal(样式.includes('animation-delay'), false, '不得出现逐字延迟');
  assert.equal(样式.includes('--序'), false, '逐字顺序变量不得残留');
  assert.ok(样式.includes("html[data-reduce-motion='reduce'] .首页标题 { animation: none; }"), '应用内减少动效开关必须能关掉标题动画');
});

test('首页_系统动效偏好关闭时全部关键帧都不生效', () => {
  const 样式 = 读('client/ui/首页英雄.css');
  const 媒体起 = 样式.indexOf('@media (prefers-reduced-motion: no-preference) {');
  assert.ok(媒体起 >= 0, '必须用 prefers-reduced-motion 媒体查询包裹动效');
  const 头段 = 样式.slice(0, 媒体起);
  for (const 名 of ['animation:', 'animation-name']) assert.equal(头段.includes(名), false, `${名} 只能出现在动效媒体查询内`);
  const 动效块 = 样式.slice(媒体起);
  for (const 类名 of ['字效-扫光', '字效-逐字', '字效-霓虹', '字效-打字机', '字效-故障']) {
    assert.ok(动效块.includes(类名), `${类名} 的动画必须受动效偏好保护`);
  }
});

test('首页_声明字影走外观令牌且浅色有独立值', () => {
  const 样式 = 读('client/ui/首页英雄.css').replace(/\r\n/g, '\n');
  const 根块 = 取规则(样式, ':root');
  assert.match(根块, /--首页-声明-字:\s*var\(--外观-/, '声明字必须映射外观令牌');
  assert.match(根块, /--首页-声明-影:\s*var\(--外观-/, '声明影必须映射外观令牌');
  const 浅位 = 样式.indexOf(':root[data-theme="light"]');
  assert.ok(浅位 >= 0, '浅色主题必须有独立值');
  const 浅块 = 取规则(样式.slice(浅位), ':root[data-theme="light"]');
  assert.match(浅块, /--首页-声明-字:\s*var\(--外观-/, '浅色声明字必须映射外观令牌');
  const 底衬 = 取规则(样式, '.首页英雄::after');
  assert.ok(底衬.includes('var(--认证-墨)'), '底部声明底衬必须走认证墨令牌（深色暗衬、浅色亮衬）');
  const 声明 = 取规则(样式, '.首页声明');
  assert.match(声明, /color:\s*var\(--首页-声明-字\)/);
  assert.match(声明, /text-shadow:\s*[^;]*var\(--首页-声明-影\)/);
  assert.match(声明, /z-index:\s*1/, '声明必须压在浅色底衬之上');
  assert.match(取规则(样式, '.首页适龄'), /z-index:\s*1/, '适龄徽标必须压在浅色底衬之上');
  assert.equal(样式.includes('@supports not'), false, '旧背景裁切回退已无必要，不得残留裸色');
  const 非品牌 = 样式.replace(/:root\s*\{[^}]*\}/, '').replace(/:root\[data-theme="light"\]\s*\{[^}]*\}/, '');
  const 裸色 = /(?<![\w-])#[0-9a-fA-F]{3,8}(?![0-9a-zA-Z_-])|rgba?\([^)]*\)|(?<![\w-])(?:white|black)(?![\w-])/g;
  const 命中 = [...非品牌.matchAll(裸色)].map(匹 => 匹[0]);
  assert.deepEqual(命中, [], `首页英雄.css 品牌银色变量之外不得有裸色：${命中.slice(0, 5).join(' ')}`);
});

test('首页_视差受应用内减少动效约束且不残留逐字序变量', () => {
  const 源码 = 读('client/ui/首页英雄.ts');
  assert.equal(源码.includes('--序'), false, '逐字顺序变量已无消费方，不得残留');
  assert.ok(源码.includes('动效允许'), '视差必须同时尊重系统与应用内减少动效');
  assert.ok(源码.includes('leonida:accessibility-change'), '应用内减少动效切换后要复位视差');
});

test('首页_适龄提示与底部声明落位且文案进语言包', () => {
  const 页面 = 读('index.html');
  assert.equal(页面.includes('src="./images/适龄提示.png"'), true);
  assert.equal(页面.includes('data-i18n-alt="首页.适龄提示"'), true);
  assert.equal(页面.includes('data-i18n="首页.声明.一"'), true);
  assert.equal(页面.includes('data-i18n="首页.声明.二"'), true);
  assert.ok(页面.includes('<p class="首页声明"><span class="首页声明行" data-i18n="首页.声明.一"></span><span class="首页声明行" data-i18n="首页.声明.二"></span></p>'), '底部声明必须是两个块级行，不能是一个会被自动折行的段落');
  const 样式 = 读('client/ui/首页英雄.css');
  const 声明 = 取规则(样式, '.首页声明');
  assert.ok(/font-size:\s*17\.5px/.test(声明), '底部声明基础字号必须放大到 17.5px');
  assert.ok(/line-height:\s*1\.45/.test(声明));
  for (const 旧 of ['font-size: 9px', 'font-size: 10.5px']) assert.equal(样式.includes(旧), false, `底部声明不得退回 ${旧}：三档断点都要跟着放大`);
  const 适龄 = 取规则(样式, '.首页适龄');
  assert.ok(/height:\s*clamp\(96px, 16\.5cqh, 120px\)/.test(适龄));
  assert.ok(/drop-shadow/.test(适龄));
  const 行一 = '抵制不良游戏，拒绝盗版游戏。注意自我保护，谨防受骗上当。';
  const 行二 = '适度游戏益脑，沉迷游戏伤身。合理安排时间，享受健康生活。';
  assert.equal(中文表['首页.声明.一' as keyof typeof 中文表], 行一);
  assert.equal(中文表['首页.声明.二' as keyof typeof 中文表], 行二);
  assert.ok((英文表['首页.声明.一' as keyof typeof 英文表] as string).endsWith('scams.'), '英文第一行也必须在同一处断句');
  assert.ok((英文表['首页.声明.二' as keyof typeof 英文表] as string).endsWith('healthy life.'));
  assert.equal(Object.hasOwn(中文表, '首页.声明'), false, '旧键必须删干净，断行只由两条行键决定');
  assert.equal(Object.hasOwn(英文表, '首页.声明'), false);
  assert.ok(/.首页声明行 { display: block;/.test(样式), '两行必须各自成块，断行点才不被视口宽度改变');
  assert.equal(中文表['首页.标题' as keyof typeof 中文表], '侠盗猎车手');
  assert.ok(existsSync(`${项目根}public/images/适龄提示.png`));
  const 徽标 = png尺寸('public/images/适龄提示.png');
  assert.ok([3, 4, 6].includes(徽标.色型), '适龄提示必须带透明通道');
  if (徽标.色型 === 3) assert.equal(readFileSync(`${项目根}public/images/适龄提示.png`).includes(Buffer.from('tRNS')), true, '调色板 PNG 必须有 tRNS 透明块');
  assert.ok(Math.abs(徽标.宽 / 徽标.高 - 1211 / 1509) < 0.01);
});

test('版权_作者公司与语言四处副本完全一致', () => {
  const 清单 = JSON.parse(读('package.json'));
  assert.equal(清单.author, '玄锐暮');
  assert.equal(清单.description, 'Grand Theft Auto VI — Vice City, Leonida.');
  const 打包 = 读('desktop/打包配置.cjs');
  assert.ok(/productName: '侠盗猎车手'/.test(打包));
  assert.ok(/copyright: '© 燃烧之陨 玄锐暮'/.test(打包));
  assert.ok(/icon: 'desktop\/图标\.ico'/.test(打包));
  const 清单文件 = JSON.parse(读('public/manifest.webmanifest'));
  assert.equal(清单文件.name, 'Grand Theft Auto VI');
  assert.equal(清单文件.short_name, 'GTA VI');
  assert.equal(清单文件.lang, 'zh-CN');
  const 页面 = 读('index.html');
  assert.equal(页面.includes('<html lang="zh-CN">'), true);
  assert.equal(页面.includes('<meta name="author" content="玄锐暮" />'), true);
  assert.equal(页面.includes('<meta name="copyright" content="燃烧之陨" />'), true);
  assert.equal(页面.includes('<title>Grand Theft Auto VI</title>'), true);
  assert.equal(页面.includes('Grand Theft Auto VI — Vice City, Leonida.'), true);
  for (const 旧 of ['GTA6 内测版', 'GTA6', 'leonida-world']) assert.equal(清单文件.description.includes(旧), false);
  const 设置 = 读('client/ui/设置与引导.ts');
  assert.equal(设置.includes('创建版权行'), false, '关于页不再署个人与公司名');
  for (const 键 of ['版权.作者', '版权.公司', '版权.语言', '设置.关于作者', '设置.关于公司', '设置.关于语言']) {
    assert.equal(Object.hasOwn(中文表, 键), false, 键);
    assert.equal(Object.hasOwn(英文表, 键), false, 键);
  }
  const 主进程 = 读('desktop/主进程.cjs');
  assert.ok(主进程.includes("const 应用名 = '侠盗猎车手'"));
  assert.ok(主进程.includes("const 作者名 = '玄锐暮'"));
  assert.ok(主进程.includes("const 版权方 = '燃烧之陨'"));
  assert.ok(主进程.includes('title: 应用名'));
});

test('图标_全尺寸产物齐备且清单引用一致', () => {
  for (const 路径 of ['public/图标/图标-192.png', 'public/图标/图标-512.png', 'public/图标/图标-512-maskable.png', 'public/图标/apple-touch-icon.png', 'public/图标/favicon-32.png', 'public/图标/favicon-16.png', 'public/图标/图标.ico', 'desktop/图标.ico']) {
    assert.ok(existsSync(`${项目根}${路径}`), `缺少 ${路径}`);
    assert.ok(statSync(`${项目根}${路径}`).size > 200, `${路径} 体积异常`);
  }
  assert.equal(png尺寸('public/图标/图标-192.png').宽, 192);
  assert.equal(png尺寸('public/图标/图标-512.png').宽, 512);
  assert.equal(png尺寸('public/图标/图标-512-maskable.png').宽, 512);
  assert.equal(png尺寸('public/图标/apple-touch-icon.png').宽, 180);
  assert.deepEqual(ico尺寸('public/图标/图标.ico'), [16, 24, 32, 48, 64, 128, 256]);
  assert.deepEqual(ico尺寸('desktop/图标.ico'), [16, 24, 32, 48, 64, 128, 256]);
  assert.equal(readFileSync(`${项目根}public/图标/图标.ico`).equals(readFileSync(`${项目根}desktop/图标.ico`)), true);
  const 清单文件 = JSON.parse(读('public/manifest.webmanifest'));
  const 源 = 清单文件.icons.map((项: { src: string }) => 项.src).sort();
  assert.deepEqual(源, ['./图标/图标-192.png', './图标/图标-512-maskable.png', './图标/图标-512.png']);
  assert.deepEqual(清单文件.icons.map((项: { purpose: string }) => 项.purpose).sort(), ['any', 'any', 'maskable']);
  const 页面 = 读('index.html');
  for (const 引用 of ['./图标/图标.ico', './图标/favicon-32.png', './图标/favicon-16.png', './图标/apple-touch-icon.png']) {
    assert.ok(页面.includes(`href="${引用}"`), `index.html 缺少 ${引用}`);
  }
  assert.equal(页面.includes('href="data:,"'), false);
  const 桌面 = 读('desktop/主进程.cjs');
  assert.ok(桌面.includes("nativeImage.createFromPath(path.join(__dirname, '图标.ico'))"));
  const 离线 = 读('public/service-worker.js');
  assert.ok(离线.includes('./图标/图标-512-maskable.png'));
});

test('首页_语言切换同时写入文档语言，:lang(en) 规则才能在真页命中', async () => {
  const 原文档 = globalThis.document;
  const 原存储 = globalThis.localStorage;
  const 桩文档 = { 语言: 'zh-CN', documentElement: { setAttribute(名: string, 值: string) { if (名 === 'lang') 桩文档.语言 = 值; }, getAttribute(名: string) { return 名 === 'lang' ? 桩文档.语言 : null; } }, querySelectorAll: () => [] };
  const 桩存储 = new Map<string, string>([['leonida.language', 'en-US']]);
  try {
    Object.defineProperty(globalThis, 'document', { value: 桩文档, configurable: true, writable: true });
    Object.defineProperty(globalThis, 'localStorage', { value: { getItem: (键: string) => 桩存储.get(键) ?? null, setItem: (键: string, 值: string) => void 桩存储.set(键, 值) }, configurable: true, writable: true });
    const 模块地址 = '../../client/locales/index.js?文档语言桩';
    const { 当前语言, 设置语言 } = await import(模块地址) as typeof import('../../client/locales/index.js');
    assert.equal(当前语言(), 'en-US');
    assert.equal(桩文档.语言, 'en', '模块载入后文档语言必须与当前语言一致');
    await 设置语言('zh-CN');
    assert.equal(桩文档.语言, 'zh-CN', '设置语言后文档语言必须跟着改');
    assert.equal(桩存储.get('leonida.language'), 'zh-CN');
    await 设置语言('en-US');
    assert.equal(桩文档.语言, 'en', '选英文后文档语言必须是 en，否则 :lang(en) 规则永不命中');
  } finally {
    Object.defineProperty(globalThis, 'document', { value: 原文档, configurable: true, writable: true });
    Object.defineProperty(globalThis, 'localStorage', { value: 原存储, configurable: true, writable: true });
  }
});
