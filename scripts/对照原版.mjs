import { chromium } from 'playwright';
const browser = await chromium.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: false, args: ['--enable-unsafe-webgpu', '--ignore-gpu-blocklist', '--enable-features=Vulkan', '--mute-audio'] });
const results = [];
for (const [name, url] of [['upstream', 'https://mrdoob.github.io/slop-newyork/'], ['local', 'http://127.0.0.1:5173/']]) {
 const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
 const page = await context.newPage();
 const errors = [];
 page.on('pageerror', e => errors.push(e.stack?.slice(0, 1600)));
 page.on('console', msg => { if (msg.type() === 'error') errors.push(msg.text().slice(0, 800)); });
 try { await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 60000 }); await page.waitForTimeout(40000); await page.screenshot({ path: `./临时文件/qa-app/${name}-compare.png` }); } catch (e) { errors.push(String(e)); }
 results.push({ name, errors });
 await context.close();
}
console.log(JSON.stringify(results));
await browser.close();
