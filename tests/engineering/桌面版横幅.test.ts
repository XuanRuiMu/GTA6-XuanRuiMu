import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const 项目根 = fileURLToPath(new URL('../../', import.meta.url));
const 归一 = (文本: string): string => 文本.replace(/\r\n/g, '\n');
const 读 = (路径: string): string => 归一(readFileSync(`${项目根}${路径}`, 'utf8'));

const { 应推荐桌面版, 应显示横幅, 解析关闭记忆, 关闭记录, 横幅关闭记忆毫秒 } = await import('../../client/ui/桌面版横幅策略.js');

const 桌面浏览器 = { 桌面壳: false, 本地地址: false, 移动端: false, 精细指针: true, 悬停指针: true, 粗指针: false, 视口宽: 1440 };

test('桌面横幅_只在桌面浏览器出现', () => {
  assert.equal(应推荐桌面版(桌面浏览器), true);
  assert.equal(应推荐桌面版({ ...桌面浏览器, 桌面壳: true }), false);
  assert.equal(应推荐桌面版({ ...桌面浏览器, 本地地址: true }), false);
  assert.equal(应推荐桌面版({ ...桌面浏览器, 移动端: true }), false);
  assert.equal(应推荐桌面版({ ...桌面浏览器, 视口宽: 1023 }), false);
  assert.equal(应推荐桌面版({ ...桌面浏览器, 视口宽: 1024 }), true);
});

test('桌面横幅_触摸与无悬停设备不出现', () => {
  assert.equal(应推荐桌面版({ ...桌面浏览器, 精细指针: false }), false);
  assert.equal(应推荐桌面版({ ...桌面浏览器, 悬停指针: false }), false);
  assert.equal(应推荐桌面版({ ...桌面浏览器, 粗指针: true }), false);
});

test('桌面横幅_关闭后七天内不再出现', () => {
  const 现在 = 1_800_000_000_000;
  const 记忆 = 解析关闭记忆(关闭记录(现在));
  assert.deepEqual(记忆, { 状态: '至', 解禁: 现在 + 横幅关闭记忆毫秒 });
  assert.equal(应显示横幅(桌面浏览器, 记忆, 现在 + 1000), false);
  assert.equal(应显示横幅(桌面浏览器, 记忆, 现在 + 横幅关闭记忆毫秒 - 1), false);
  assert.equal(应显示横幅(桌面浏览器, 记忆, 现在 + 横幅关闭记忆毫秒), true);
  assert.equal(横幅关闭记忆毫秒, 7 * 24 * 60 * 60 * 1000);
});

test('桌面横幅_未关闭时才出现', () => {
  assert.deepEqual(解析关闭记忆(null), { 状态: '无' });
  assert.equal(应显示横幅(桌面浏览器, 解析关闭记忆(null), Date.now()), true);
});

test('桌面横幅_旧版永久提示标记继续生效', () => {
  assert.deepEqual(解析关闭记忆('1'), { 状态: '永久' });
  assert.equal(应显示横幅(桌面浏览器, 解析关闭记忆('1'), Date.now() + 10 * 365 * 24 * 3600 * 1000), false);
});

test('桌面横幅_脏记忆按未关闭处理', () => {
  for (const 原文 of ['', '不是JSON', '{"关闭于":"x"}', '{"关闭于":-5}', '[]', 'null', 'true']) {
    assert.deepEqual(解析关闭记忆(原文), { 状态: '无' }, 原文);
  }
  assert.deepEqual(解析关闭记忆(JSON.stringify({ 关闭于: 0 })), { 状态: '无' });
});

test('桌面横幅_随机抽样：脏记忆不会导致长期隐藏', () => {
  for (let 序 = 0; 序 < 200; 序 += 1) {
    const 原文 = Math.random().toString(36).slice(2, 2 + (序 % 12));
    const 记忆 = 解析关闭记忆(原文);
    if (记忆.状态 === '至') assert.ok(Number.isFinite(记忆.解禁) && 记忆.解禁 > 0);
    else assert.ok(记忆.状态 === '无' || (记忆.状态 === '永久' && 原文 === '1'), 原文);
  }
});

test('桌面横幅_关闭记录写入带时戳的 JSON', () => {
  assert.equal(关闭记录(1_800_000_000_000), '{"关闭于":1800000000000}');
  assert.equal(JSON.parse(关闭记录(0)).关闭于, 0);
});

test('桌面横幅_组件不再一出现就标记，且关闭才写记忆', () => {
  const 源 = 读('client/ui/桌面版推荐.ts');
  assert.ok(源.includes('桌面版横幅策略'), '未使用横幅策略模块');
  assert.ok(源.includes('记录关闭'), '关闭时未记录');
  assert.ok(!源.includes('标记已提示'), '仍在挂载时标记已提示');
  const 挂载 = 源.slice(源.indexOf('export function 安装桌面版推荐'));
  assert.ok(挂载.includes('记录关闭();'), '关闭按钮未写记忆');
  assert.ok(!挂载.includes("addEventListener('click', () => 条幅.remove())"), '关闭按钮仍然直接移除');
  const 策略 = 读('client/ui/桌面版横幅策略.ts');
  assert.ok(策略.includes("'leonida.desktopPromo.dismissed'"), '策略模块缺少关闭记忆键');
});

test('桌面横幅_进游戏后自动收起', () => {
  const 源 = 读('client/ui/桌面版推荐.ts');
  assert.ok(源.includes("'leonida:world-ready'"), '没有监听进游戏事件');
});

test('桌面横幅_令牌化浅色与焦点环四十四像素命中区', () => {
  const 样式 = 读('client/ui/桌面版推荐.css');
  const 裸色 = /(?<![\w-])#[0-9a-fA-F]{3,8}(?![0-9a-zA-Z_-])|rgba?\([^)]*\)|(?<![\w-])(?:white|black)(?![\w-])/g;
  const 命中 = [...样式.matchAll(裸色)].map(匹 => 匹[0]);
  assert.deepEqual(命中, [], `桌面版推荐.css 不得有裸色：${命中.slice(0, 5).join(' ')}`);
  assert.ok(样式.includes('var(--外观-'), '必须走外观令牌');
  assert.ok(/\.桌面版推荐下载:focus-visible[\s\S]*?var\(--外观-焦点环\)/.test(样式), '下载按钮焦点环走外观焦点环令牌');
  assert.ok(/\.桌面版推荐关闭:focus-visible[\s\S]*?var\(--外观-焦点环\)/.test(样式), '关闭按钮焦点环走外观焦点环令牌');
  const 下载 = 样式.slice(样式.indexOf('.桌面版推荐下载 {'), 样式.indexOf('}', 样式.indexOf('.桌面版推荐下载 {')));
  assert.match(下载, /min-height:\s*44px/, '下载按钮命中区至少 44px');
  const 关闭命中 = 样式.slice(样式.indexOf('.桌面版推荐关闭::before {'), 样式.indexOf('}', 样式.indexOf('.桌面版推荐关闭::before {')));
  assert.ok(关闭命中.includes('inset: -6px'), '关闭按钮透明命中层必须外扩 6px 达到 44px');
  assert.ok(/\.桌面版推荐下载:hover/.test(样式) && /\.桌面版推荐关闭:hover/.test(样式), '缺 hover 态');
  assert.ok(/\.桌面版推荐下载:active/.test(样式) && /\.桌面版推荐关闭:active/.test(样式), '缺 active 态');
  assert.ok(样式.includes("html[data-reduce-motion='reduce']"), '应用内减少动效必须关掉入场与过渡');
  const 源 = 读('client/ui/桌面版推荐.ts');
  assert.ok(源.includes('document.body.appendChild(条幅)'), '桌面版推荐必须挂在 #app 外的 body');
  assert.ok(!源.includes("getElementById('app')"), '桌面版推荐不得挂进 #app');
  assert.ok(源.includes("关闭.type = 'button'"), '关闭按钮必须是 button');
});

test('桌面横幅_样式贴在右下角而不压画面中上部', () => {
  const 样式 = 读('client/ui/桌面版推荐.css');
  const 块 = 样式.slice(样式.indexOf('.桌面版推荐 {'), 样式.indexOf('}', 样式.indexOf('.桌面版推荐 {')));
  assert.ok(块.includes('bottom:'), '缺少 bottom 定位');
  assert.ok(块.includes('right:'), '缺少 right 定位');
  assert.ok(!/(^|\n)\s*top:/.test(块), '仍在用 top 定位');
  assert.ok(!块.includes('left: 50%'), '仍在居中');
  assert.ok(!块.includes('translateX(-50%)'), '仍在居中偏移');
});
