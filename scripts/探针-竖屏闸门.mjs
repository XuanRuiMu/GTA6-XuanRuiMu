import { chromium } from 'playwright';
import { resolve } from 'node:path';
import { mkdir } from 'node:fs/promises';

const 输出目录 = resolve('临时文件/触屏布局');
await mkdir(输出目录, { recursive: true });

const 浏览器 = await chromium.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: true, args: ['--no-first-run'] });
const 上下文 = await 浏览器.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, deviceScaleFactor: 1, locale: 'zh-CN' });
await 上下文.route('**/client/app.ts', 路由 => 路由.abort());
const 页 = await 上下文.newPage();
await 页.goto('http://127.0.0.1:5192/', { waitUntil: 'domcontentloaded', timeout: 30000 });
await 页.evaluate(() => document.body.classList.add('touch-portrait-gate'));
await 页.waitForTimeout(300);

const 结果 = await 页.evaluate(() => {
  const 视口 = { 宽: innerWidth, 高: innerHeight };
  const 可见 = (元) => {
    const 样 = getComputedStyle(元);
    if (样.display === 'none' || 样.visibility === 'hidden' || Number(样.opacity) < 0.05) return null;
    const 框 = 元.getBoundingClientRect();
    if (框.width < 2 || 框.height < 2) return null;
    const 宽 = Math.min(框.right, innerWidth) - Math.max(框.left, 0);
    const 高 = Math.min(框.bottom, innerHeight) - Math.max(框.top, 0);
    if (宽 <= 0 || 高 <= 0) return null;
    return { 面积: Math.round(宽 * 高), 框: { x: Math.round(框.x), y: Math.round(框.y), 宽: Math.round(框.width), 高: Math.round(框.height) }, display: 样.display, visibility: 样.visibility };
  };
  const 卡 = document.getElementById('touch-portrait-gate');
  const 卡框 = 卡.getBoundingClientRect();
  const 视口面积 = innerWidth * innerHeight;
  const 列出 = [];
  for (const 元 of document.querySelectorAll('body *')) {
    if (卡 && 卡.contains(元)) continue;
    const 信 = 可见(元);
    if (!信) continue;
    列出.push({ 编号: 元.id || '', 标签: 元.tagName.toLowerCase(), 类: String(元.className || '').slice(0, 40), display: 信.display, visibility: 信.visibility, 面积: 信.面积, 框: 信.框 });
  }
  return {
    视口,
    卡片: { display: getComputedStyle(卡).display, visibility: getComputedStyle(卡).visibility, 框: { x: Math.round(卡框.x), y: Math.round(卡框.y), 宽: Math.round(卡框.width), 高: Math.round(卡框.height) }, 覆盖比: Math.round(卡框.width * 卡框.height / 视口面积 * 100) / 100, 标题: 卡.querySelector('.touch-portrait-gate-title')?.textContent ?? '', 说明: 卡.querySelector('.touch-portrait-gate-note')?.textContent ?? '', 字号: getComputedStyle(卡.querySelector('.touch-portrait-gate-title')).fontSize },
    可见元素: 列出
  };
});

await 页.screenshot({ path: resolve(输出目录, '交付-竖屏闸门-复验.png') });
console.log(JSON.stringify(结果, null, 2));
await 浏览器.close();
