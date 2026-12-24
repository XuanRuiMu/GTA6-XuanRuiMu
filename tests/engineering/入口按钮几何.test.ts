import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright-core';
import sharp from 'sharp';

const 项目根 = fileURLToPath(new URL('../../', import.meta.url));
const 读 = (路径: string): string => readFileSync(`${项目根}${路径}`, 'utf8');
const 原生宽 = 330;
const 原生高 = 70;
const 原生比 = 原生宽 / 原生高;
const 字标 = { 左: 0.315, 右: 0.711, 上: 0.029, 下: 0.348 };
const 视口们 = [
  { 名: '390x844', 宽: 390, 高: 844 },
  { 名: '844x390', 宽: 844, 高: 390 },
  { 名: '1024x768', 宽: 1024, 高: 768 },
  { 名: '1366x768', 宽: 1366, 高: 768 },
  { 名: '1440x900', 宽: 1440, 高: 900 },
  { 名: '1920x1080', 宽: 1920, 高: 1080 },
  { 名: '2560x1080', 宽: 2560, 高: 1080 }
] as const;
const 按钮类 = ['.entry-wechat', '.entry-qq'] as const;

function 取规则(样式: string, 选择器: string): string {
  const 归一 = 样式.replace(/\r\n/g, '\n');
  const 起 = 归一.indexOf(`${选择器} {`);
  assert.ok(起 >= 0, `找不到规则块 ${选择器}`);
  return 归一.slice(起, 归一.indexOf('}', 起) + 1);
}

function 取声明(块: string, 属性: string): string | null {
  const 命中 = 块.match(new RegExp(`(?:^|[;{\\s])${属性}:\\s*([^;]+);`));
  return 命中 ? 命中[1].trim() : null;
}

function 取浏览器路径(): string | undefined {
  const 候选 = [
    process.env.GTA6_CHROME_PATH,
    'C:/Program Files/Google/Chrome/Application/chrome.exe',
    'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe',
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    typeof chromium.executablePath === 'function' ? chromium.executablePath() : undefined
  ].filter((路径): 路径 is string => Boolean(路径));
  return 候选.find(路径 => existsSync(路径));
}

test('入口按钮_几何只由宽度推导，高度不再跟 cqh 走', () => {
  const 样式 = 读('client/ui/入口.css');
  const 按钮块 = 取规则(样式, '.entry-actions button');
  assert.match(取声明(按钮块, 'aspect-ratio') ?? '', /^330\s*\/\s*70$/, '按钮必须靠 aspect-ratio 锁死原生比例');
  for (const 选择器 of 按钮类) {
    const 块 = 取规则(样式, 选择器);
    assert.match(取声明(块, 'width') ?? '', /^[\d.]+cqw$/, `${选择器} 宽度必须以 cqw 计`);
    assert.equal(取声明(块, 'height'), null, `${选择器} 不许再写死高度（cqh 会随视口高漂移，把按钮拉胖拉瘦）`);
    assert.match(取声明(块, 'top') ?? '', /^[\d.]+cqh$/, `${选择器} 竖直定位仍按设计稿 cqh`);
    assert.match(取声明(块, 'left') ?? '', /^[\d.]+cqw$/, `${选择器} 水平定位按设计稿 cqw`);
  }
  assert.equal(取声明(取规则(样式, '.entry-wechat'), 'width'), 取声明(取规则(样式, '.entry-qq'), 'width'), '两枚按钮同宽同比例');
  assert.equal(取声明(取规则(样式, '.entry-button-art'), 'object-fit'), null, '图形铺满 330/70 盒子，不许再用 object-fit 拉伸');
});

test('入口按钮_四十四像素透明命中层不改变按钮盒子', () => {
  const 样式 = 读('client/ui/入口.css');
  const 按钮块 = 取规则(样式, '.entry-actions button');
  assert.equal(取声明(按钮块, 'height'), null, '按钮盒子不得写死 height');
  assert.equal(取声明(按钮块, 'min-height'), null, '按钮盒子不得新增 min-height');
  for (const 选择器 of 按钮类) {
    const 块 = 取规则(样式, 选择器);
    assert.equal(取声明(块, 'height'), null, `${选择器} 不得写 height`);
    assert.equal(取声明(块, 'min-height'), null, `${选择器} 不得写 min-height`);
  }
  const 命中块 = 取规则(样式, '.entry-actions button::before');
  assert.equal(取声明(命中块, 'content'), "''", '命中层必须是透明伪元素');
  assert.ok(Number((取声明(命中块, 'height') ?? '').replace('px', '')) >= 44, '命中层高度至少 44px');
  assert.equal(取声明(命中块, 'background'), null, '命中层必须透明');
  assert.ok(/\.entry-actions button:focus-visible\s*\{[^}]*var\(--外观-焦点环\)/.test(样式), '焦点环必须走外观焦点环令牌');
  assert.ok(/\.entry-actions button:hover\b/.test(样式), '缺 hover 态');
  assert.ok(/\.entry-actions button:active\b/.test(样式), '缺 active 态');
  assert.ok(/\.entry-actions button:disabled\b/.test(样式), '缺 disabled 态');
  assert.ok(/html\[data-reduce-motion='reduce'\][^{]*\.entry-button-art[^{]*\{[^}]*transition:\s*none/.test(样式), '减少动效必须关掉入口按钮过渡');
});

test('入口封面_16:9 舞台 + contain 主图 + 模糊底衬', () => {
  const 样式 = 读('client/ui/入口.css');
  const 舞台 = 取规则(样式, '.entry-stage');
  assert.match(取声明(舞台, 'width') ?? '', /min\(\s*100%\s*,\s*177\.7778vh\s*\)/, '舞台宽度必须是「视口宽 / 16:9 高度」的较小值');
  assert.match(取声明(舞台, 'height') ?? '', /min\(\s*100%\s*,\s*56\.25vw\s*\)/, '舞台高度必须换算自宽度基准的 16:9');
  assert.match(取声明(舞台, 'container-type') ?? '', /^size$/, '按钮与标题的 cqw/cqh 必须相对 16:9 舞台');
  assert.equal(取声明(取规则(样式, '.entry-cover'), 'object-fit'), 'contain', '主图必须 contain：不裁不拉');
  const 底衬 = 取规则(样式, '.entry-backdrop');
  assert.match(取声明(底衬, 'object-fit') ?? '', /^cover$/, '底衬用 cover 铺满非 16:9 的空白');
  assert.match(取声明(底衬, 'filter') ?? '', /blur\(/, '底衬必须是模糊版，不能露出清晰画面或黑边');
  const 页面 = 读('index.html');
  assert.match(页面, /<img class="entry-backdrop" src="\.\/images\/login-cover-[\w.]+" alt="" aria-hidden="true"/, 'index.html 必须带底衬图（读屏隐藏）');
});

test('入口按钮_图形资源自带文案且比例与盒子一致', async () => {
  for (const 文件 of ['public/images/login-wechat-button.png', 'public/images/login-qq-button.png']) {
    const { data, info } = await sharp(`${项目根}${文件}`).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
    assert.ok(Math.abs(info.width / info.height - 原生比) < 0.01, `${文件} 尺寸 ${info.width}×${info.height} 不是 330:70`);
    let 不透明 = 0;
    let 过亮 = 0;
    for (let y = 0; y < info.height; y += 1) {
      for (let x = Math.floor(info.width * 0.4); x < info.width * 0.92; x += 1) {
        const 序 = (y * info.width + x) * 4;
        if (data[序 + 3] < 200) continue;
        不透明 += 1;
        const 亮度 = 0.299 * data[序] + 0.587 * data[序 + 1] + 0.114 * data[序 + 2];
        if (亮度 > 235) 过亮 += 1;
      }
    }
    assert.ok(不透明 > 0, `${文件} 按钮体区域全透明，资源画错了`);
    assert.ok(过亮 / 不透明 > 0.02, `${文件} 按钮体区域 ${(100 * 过亮 / 不透明).toFixed(2)}% 像素接近纯白：文案是画在美术图里的，图被洗成空药丸了`);
  }
});

test('入口按钮_外观回到纯美术图，读屏文本仍走 locales 且中英两套俱全', async () => {
  const 中文 = (await import('../../client/locales/zh-CN.js')).文本 as unknown as Record<string, string>;
  const 英文 = (await import('../../client/locales/en-US.js')).文本 as unknown as Record<string, string>;
  const 页面 = 读('index.html');
  for (const [按钮, 读屏键] of [['entry-wechat', '入口.微信'], ['entry-qq', '入口.QQ']] as const) {
    assert.ok(页面.includes(`id="${按钮}"`), `index.html 缺按钮 ${按钮}`);
    const 起 = 页面.indexOf(`id="${按钮}"`);
    const 按钮块 = 页面.slice(起, 页面.indexOf('</button>', 起));
    assert.ok(按钮块.includes(`data-i18n-aria="${读屏键}"`), `${按钮} 的读屏名必须走 locales 键 ${读屏键}`);
    assert.ok(按钮块.includes(`<span class="visually-hidden" data-i18n="${读屏键}">`), `${按钮} 的读屏文本必须留在 visually-hidden 的 span 里`);
    assert.ok(中文[读屏键] && 英文[读屏键], `缺双语 ${读屏键}`);
    assert.notEqual(中文[读屏键], 英文[读屏键], `${读屏键} 中英必须不同，否则切换语言看不出效果`);
    assert.equal(中文[`${读屏键}.标签`], undefined, `${读屏键}.标签 已无人引用，两侧键表都要删干净`);
    assert.equal(英文[`${读屏键}.标签`], undefined, `${读屏键}.标签 已无人引用，两侧键表都要删干净`);
  }
  assert.ok(!/class="entry-button-label"/.test(页面), '可见文字层必须撤掉：按钮外观回到纯美术图');
  assert.ok(!/<img class="entry-button-art"[^>]*data-i18n=/.test(页面), '文案不许再走图片');
});

test('入口_七档视口下按钮比例、文案、字标可见性与无黑边', async () => {
  const 浏览器路径 = 取浏览器路径();
  assert.ok(浏览器路径, '找不到 Chromium，无法验证真实渲染');
  const 样式 = [读('client/ui/主题令牌.css'), 读('client/ui/认证令牌.css'), 读('client/ui/实机HUD.css'), 读('client/ui/入口.css'), 读('client/ui/首页英雄.css')].join('\n');
  const 页面源 = 读('index.html');
  const 起 = 页面源.indexOf('<section id="entry-screen"');
  const 止 = 页面源.indexOf('</section>', 起) + '</section>'.length;
  assert.ok(起 > 0 && 止 > 起, 'index.html 里找不到 #entry-screen');
  const 数据 = (路径: string): string => {
    const 扩展 = 路径.split('.').pop();
    const 类型 = { png: 'image/png', jpg: 'image/jpeg', webp: 'image/webp' }[扩展 ?? ''] ?? 'application/octet-stream';
    return `data:${类型};base64,${readFileSync(`${项目根}${路径}`).toString('base64')}`;
  };
  const 段 = 页面源.slice(起, 止).replace(/\.\/images\/([^\s"'<>]+)/g, (原, 名) => {
    const 别名 = 名.startsWith('login-cover') ? 'public/images/login-cover-1376.webp' : `public/images/${名}`;
    return existsSync(`${项目根}${别名}`) ? 数据(别名) : 原;
  }).replace('1376w, data:image/webp', '1376w, data:image/webp');
  const 中文表 = (await import('../../client/locales/zh-CN.js')).文本 as unknown as Record<string, string>;
  const 封面像素 = await sharp(`${项目根}public/images/login-cover-1376.webp`).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  const 墨迹框 = (() => {
    let 左 = 1e9; let 右 = -1; let 上 = 1e9; let 下 = -1;
    for (let y = 0; y < Math.floor(封面像素.info.height * 0.42); y += 1) {
      for (let x = 0; x < 封面像素.info.width; x += 1) {
        const 序 = (y * 封面像素.info.width + x) * 3;
        if (0.299 * 封面像素.data[序] + 0.587 * 封面像素.data[序 + 1] + 0.114 * 封面像素.data[序 + 2] < 235) continue;
        if (x < 左) 左 = x;
        if (x > 右) 右 = x;
        if (y < 上) 上 = y;
        if (y > 下) 下 = y;
      }
    }
    return { 左: 左 / 封面像素.info.width, 右: 右 / 封面像素.info.width, 上: 上 / 封面像素.info.height, 下: 下 / 封面像素.info.height };
  })();
  assert.ok(墨迹框.左 > 0.3 && 墨迹框.右 < 0.7 && 墨迹框.下 < 0.42, `封面字标墨迹框量错了：${JSON.stringify(墨迹框)}`);

  const 夹具 = `<!doctype html><html lang="zh-CN"><head><meta charset="utf-8"><style>html,body{margin:0;height:100%}\n${样式}</style></head><body>${段}</body></html>`;

  const 测量脚本 = `(() => {
    window.__点中 = 0;
    document.getElementById('entry-wechat').addEventListener('click', () => { window.__点中 += 1; });
    const 声明行 = ${JSON.stringify([中文表['首页.声明.一'], 中文表['首页.声明.二']])};
    document.querySelectorAll('.首页声明行').forEach((行, 序) => { if (!行.textContent.trim()) 行.textContent = 声明行[序]; });
    const 标题 = document.querySelector('.首页标题');
    if (标题 && !标题.textContent.trim()) 标题.textContent = ${JSON.stringify('侠盗猎车手')};
    const 框 = 元素 => {
      const r = 元素.getBoundingClientRect();
      return { 左: r.left, 上: r.top, 宽: r.width, 高: r.height, 右: r.right, 下: r.bottom, 比: r.width / r.height };
    };
    const 测 = 选择器 => 框(document.querySelector(选择器));
    const 读屏标签 = 选择器 => {
      const 标 = document.querySelector(选择器 + ' .visually-hidden');
      const 盒 = 标.getBoundingClientRect();
      const 样式 = getComputedStyle(标);
      return { 宽: 盒.width, 高: 盒.height, 定位: 样式.position, 剪裁: 样式.clip, 裁剪路径: 样式.clipPath, 溢出: 样式.overflow, 文案: 标.textContent.trim() };
    };
    const 封 = document.querySelector('.entry-cover');
    const 封框 = 框(封);
    const 自然比 = 封.naturalWidth / 封.naturalHeight;
    let 画宽 = 封框.宽;
    let 画高 = 画宽 / 自然比;
    if (画高 > 封框.高) { 画高 = 封框.高; 画宽 = 画高 * 自然比; }
    const 画左 = 封框.左 + (封框.宽 - 画宽) / 2;
    const 画上 = 封框.上 + (封框.高 - 画高) / 2;
    return {
      视口: { 宽: innerWidth, 高: innerHeight },
      屏: 测('#entry-screen'),
      舞台: 测('.entry-stage'),
      底衬: 测('.entry-backdrop'),
      底衬滤镜: getComputedStyle(document.querySelector('.entry-backdrop')).filter,
      封面: { ...封框, 自然比, 画面: getComputedStyle(封).objectFit, 画左, 画上, 画宽, 画高 },
      字标: {
        左: 画左 + 画宽 * ${字标.左}, 上: 画上 + 画高 * ${字标.上},
        右: 画左 + 画宽 * ${字标.右}, 下: 画上 + 画高 * ${字标.下}
      },
      微信: 测('#entry-wechat'),
      QQ: 测('#entry-qq'),
      标题: 测('.首页标题'),
      声明: 测('.首页声明'),
      适龄: 测('.首页适龄'),
      声明字号: parseFloat(getComputedStyle(document.querySelector('.首页声明')).fontSize),
      声明行: [...document.querySelectorAll('.首页声明行')].map(行 => { const 范 = document.createRange(); 范.selectNodeContents(行); const r = 范.getBoundingClientRect(); return { 上: r.top, 下: r.bottom, 左: r.left, 右: r.right, 块: getComputedStyle(行).display, 文: 行.textContent.trim() }; }),
      墨迹: {
        左: 画左 + 画宽 * ${墨迹框.左}, 右: 画左 + 画宽 * ${墨迹框.右},
        上: 画上 + 画高 * ${墨迹框.上}, 下: 画上 + 画高 * ${墨迹框.下}
      },
      读屏: [读屏标签('#entry-wechat'), 读屏标签('#entry-qq')],
      命中点: (() => { const 框 = document.querySelector('#entry-wechat').getBoundingClientRect(); return { x: 框.left + 框.width / 2, y: 框.top - 6 }; })(),
      命中: (() => { const 框 = document.querySelector('#entry-wechat').getBoundingClientRect(); const 点 = document.elementFromPoint(框.left + 框.width / 2, 框.top - 6); return { id: 点?.id ?? '', 类: typeof 点?.className === 'string' ? 点.className : '' }; })()
    };
  })()`;

  type 框型 = { 左: number; 上: number; 宽: number; 高: number; 右: number; 下: number; 比: number };
  const 浏览器 = await chromium.launch({ executablePath: 浏览器路径, headless: true, args: ['--force-device-scale-factor=1'] });
  try {
    for (const 视口 of 视口们) {
      const 上下文 = await 浏览器.newContext({ viewport: { width: 视口.宽, height: 视口.高 }, deviceScaleFactor: 1 });
      const 页 = await 上下文.newPage();
      await 页.setContent(夹具, { waitUntil: 'load' });
      页.setDefaultTimeout(10000);
      const 结果 = await 页.evaluate(测量脚本) as {
        视口: { 宽: number; 高: number };
        屏: 框型;
        舞台: 框型;
        底衬: 框型;
        底衬滤镜: string;
        封面: 框型 & { 自然比: number; 画面: string; 画左: number; 画上: number; 画宽: number; 画高: number };
        字标: { 左: number; 上: number; 右: number; 下: number };
        微信: 框型;
        QQ: 框型;
        标题: 框型;
        声明: 框型;
        适龄: 框型;
        声明字号: number;
        声明行: Array<{ 上: number; 下: number; 左: number; 右: number; 块: string; 文: string }>;
        墨迹: { 左: number; 右: number; 上: number; 下: number };
        读屏: Array<{ 宽: number; 高: number; 定位: string; 剪裁: string; 裁剪路径: string; 溢出: string; 文案: string }>;
        命中点: { x: number; y: number };
        命中: { id: string; 类: string };
      };
      assert.ok(Math.abs(结果.屏.宽 - 视口.宽) <= 1 && Math.abs(结果.屏.高 - 视口.高) <= 1, `${视口.名} 入口层没铺满视口`);

      const 舞台比 = 16 / 9;
      assert.ok(Math.abs(结果.舞台.比 - 舞台比) <= 0.005, `${视口.名} 舞台 ${结果.舞台.宽.toFixed(1)}×${结果.舞台.高.toFixed(1)} = ${结果.舞台.比.toFixed(4)}，不是 16:9`);
      assert.ok(结果.舞台.左 >= -0.5 && 结果.舞台.上 >= -0.5 && 结果.舞台.右 <= 视口.宽 + 0.5 && 结果.舞台.下 <= 视口.高 + 0.5, `${视口.名} 舞台超出视口`);

      for (const [名, 框] of [['微信', 结果.微信], ['QQ', 结果.QQ]] as const) {
        assert.ok(Math.abs(框.比 - 原生比) <= 0.01, `${视口.名} ${名}按钮渲染 ${框.宽.toFixed(2)}×${框.高.toFixed(2)} = ${框.比.toFixed(4)}，偏离 ${原生比.toFixed(4)}`);
        assert.ok(Math.abs(框.高 - (框.宽 * 原生高) / 原生宽) <= 0.5, `${视口.名} ${名}按钮高度不是由宽度推导`);
      }
      if (视口.名 === '390x844') {
        assert.ok(Math.abs(结果.微信.高 - 20.5) <= 0.6, `390x844 微信按钮高应约 20.5px，实测 ${结果.微信.高.toFixed(2)}`);
        assert.equal(结果.命中.id, 'entry-wechat', `390x844 按钮上缘外 6px 的透明命中层没点中按钮，命中 ${结果.命中.id || 结果.命中.类}`);
        await 页.mouse.click(结果.命中点.x, 结果.命中点.y);
        const 点中 = await 页.evaluate(() => (window as unknown as { __点中?: number }).__点中 ?? 0);
        assert.equal(点中, 1, '390x844 透明命中层必须真的能触发按钮点击');
      }
      assert.ok(Math.abs(结果.微信.左 - 结果.舞台.左 - 结果.舞台.宽 * 0.251453488) <= 1, `${视口.名} 微信按钮没有按 25.145cqw 压在舞台上`);
      assert.ok(Math.abs(结果.QQ.左 - 结果.舞台.左 - 结果.舞台.宽 * 0.502172791) <= 1, `${视口.名} QQ 按钮没有按 50.217cqw 压在舞台上`);
      assert.ok(Math.abs(结果.微信.上 - 结果.舞台.上 - 结果.舞台.高 * 0.700520833) <= 1, `${视口.名} 按钮没有按 70.052cqh 压在舞台上`);
      for (const [名, 键, 标签] of [['微信', '入口.微信', 结果.读屏[0]], ['QQ', '入口.QQ', 结果.读屏[1]]] as const) {
        assert.ok(标签.宽 <= 1.5 && 标签.高 <= 1.5, `${视口.名} ${名}读屏文本占了 ${标签.宽.toFixed(2)}×${标签.高.toFixed(2)} 的版面，可见文字层又回来了`);
        assert.equal(标签.定位, 'absolute', `${视口.名} ${名}读屏文本没有脱离文档流`);
        assert.ok(/rect\(\s*0/.test(标签.剪裁) || /inset\(/.test(标签.裁剪路径), `${视口.名} ${名}读屏文本没被剪裁掉（clip=${标签.剪裁} clip-path=${标签.裁剪路径}），会在画面上露出`);
        assert.equal(标签.溢出, 'hidden', `${视口.名} ${名}读屏文本溢出没有隐藏`);
        assert.equal(标签.文案, 中文表[键], `${视口.名} ${名}读屏文本丢字，读屏软件读不到按钮名`);
      }

      assert.equal(结果.封面.画面, 'contain', `${视口.名} 主图必须是 contain`);
      assert.ok(Math.abs(结果.封面.画宽 / 结果.封面.画高 - 结果.封面.自然比) <= 0.005, `${视口.名} 主图画幅比例 ${(结果.封面.画宽 / 结果.封面.画高).toFixed(4)} 与原图 ${结果.封面.自然比.toFixed(4)} 不符`);
      const { 字标 } = 结果;
      assert.ok(字标.左 >= 0 && 字标.上 >= 0 && 字标.右 <= 视口.宽 && 字标.下 <= 视口.高, `${视口.名} 封面字标区被裁到视口外：[${字标.左.toFixed(1)}, ${字标.上.toFixed(1)}] - [${字标.右.toFixed(1)}, ${字标.下.toFixed(1)}]`);
      assert.ok(字标.左 >= 结果.封面.左 - 0.5 && 字标.上 >= 结果.封面.上 - 0.5 && 字标.右 <= 结果.封面.右 + 0.5 && 字标.下 <= 结果.封面.下 + 0.5, `${视口.名} 封面字标区超出画面可见区`);

      const 相交 = (a: { 左: number; 上: number; 右: number; 下: number }, b: { 左: number; 上: number; 右: number; 下: number }, 余量 = 0): boolean =>
        a.左 < b.右 - 余量 && a.右 > b.左 + 余量 && a.上 < b.下 - 余量 && a.下 > b.上 + 余量;
      assert.ok(!相交(结果.标题, 结果.声明), `${视口.名} 标题与底部声明重叠`);
      assert.ok(!相交(结果.标题, 结果.微信, 1) && !相交(结果.标题, 结果.QQ, 1), `${视口.名} 标题与登录按钮重叠`);
      assert.ok(!相交(结果.声明, 结果.适龄), `${视口.名} 底部声明与 18+ 适龄徽标重叠`);
      assert.ok(!相交(结果.声明, 结果.微信, 1) && !相交(结果.声明, 结果.QQ, 1), `${视口.名} 底部声明与登录按钮重叠`);
      assert.equal(结果.声明行.length, 2, `${视口.名} 底部声明必须是两个块级行，实际 ${结果.声明行.length} 个`);
      for (const 行 of 结果.声明行) assert.equal(行.块, 'block', `${视口.名} 声明行必须 display:block，否则断行点会随视口宽度飘`);
      assert.equal(结果.声明行[0].文, 中文表['首页.声明.一'], `${视口.名} 第一行没有停在「谨防受骗上当。」之后`);
      assert.equal(结果.声明行[1].文, 中文表['首页.声明.二'], `${视口.名} 第二行不是「适度游戏益脑…享受健康生活。」`);
      for (let i = 1; i < 结果.声明行.length; i += 1) {
        const 推进 = 结果.声明行[i].上 - 结果.声明行[i - 1].上;
        assert.ok(推进 >= 结果.声明字号 * 1.05, `${视口.名} 底部声明第 ${i} → ${i + 1} 行只推进 ${推进.toFixed(1)}px（字号 ${结果.声明字号.toFixed(1)}px），两行压在一起`);
      }
      const 字标间隙 = 结果.舞台.宽 * 0.008;
      const 标题让开字标 = 结果.标题.左 >= 结果.墨迹.右 + 字标间隙 || 结果.标题.上 >= 结果.墨迹.下 + 字标间隙;
      assert.ok(标题让开字标, `${视口.名} 标题压在封面字标上：标题 [${结果.标题.左.toFixed(1)}, ${结果.标题.上.toFixed(1)}] 字标墨迹右下 [${结果.墨迹.右.toFixed(1)}, ${结果.墨迹.下.toFixed(1)}]`);
      assert.ok(结果.底衬.左 <= 0 && 结果.底衬.上 <= 0 && 结果.底衬.右 >= 视口.宽 && 结果.底衬.下 >= 视口.高, `${视口.名} 底衬没盖满视口`);
      assert.match(结果.底衬滤镜, /blur\(/, `${视口.名} 底衬不是模糊版`);

      const 采样: Array<[string, number, number]> = [];
      const 左栏 = 结果.舞台.左;
      const 右栏 = 视口.宽 - 结果.舞台.右;
      const 上栏 = 结果.舞台.上;
      const 下栏 = 视口.高 - 结果.舞台.下;
      if (左栏 > 6) for (const 比 of [0.25, 0.5, 0.75]) 采样.push([`左空 ${比}`, 左栏 / 2, 视口.高 * 比]);
      if (右栏 > 6) for (const 比 of [0.25, 0.5, 0.75]) 采样.push([`右空 ${比}`, 视口.宽 - 右栏 / 2, 视口.高 * 比]);
      if (上栏 > 6) for (const 比 of [0.25, 0.5, 0.75]) 采样.push([`上空 ${比}`, 视口.宽 * 比, 上栏 / 2]);
      if (下栏 > 6) for (const 比 of [0.25, 0.5, 0.75]) 采样.push([`下空 ${比}`, 视口.宽 * 比, 视口.高 - 下栏 / 2]);
      if (采样.length > 0) {
        const 裁剪 = {
          x: Math.max(0, Math.min(...采样.map(([, x]) => x)) - 4),
          y: Math.max(0, Math.min(...采样.map(([, , y]) => y)) - 4),
          width: 0,
          height: 0
        };
        裁剪.width = Math.min(视口.宽, Math.max(...采样.map(([, x]) => x)) + 4) - 裁剪.x;
        裁剪.height = Math.min(视口.高, Math.max(...采样.map(([, , y]) => y)) + 4) - 裁剪.y;
        const 图 = await 页.screenshot({ clip: 裁剪 });
        const { data, info } = await sharp(图).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
        for (const [名, x, y] of 采样) {
          const 逢 = info.width / 裁剪.width;
          const 序 = (Math.round((y - 裁剪.y) * 逢) * info.width + Math.round((x - 裁剪.x) * 逢)) * 4;
          const 亮度 = 0.299 * data[序] + 0.587 * data[序 + 1] + 0.114 * data[序 + 2];
          assert.ok(亮度 > 24, `${视口.名} ${名} 出现黑边：像素亮度 ${亮度.toFixed(1)}`);
          assert.ok(亮度 < 235, `${视口.名} ${名} 底衬过曝（不像同一张图的延伸）：像素亮度 ${亮度.toFixed(1)}`);
        }
      }
      await 上下文.close();
    }
  } finally {
    await 浏览器.close();
  }
});
