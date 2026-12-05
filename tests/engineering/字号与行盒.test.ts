import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { 扫描字号行盒, 扫描样式文本, 违例清单, 定高白名单 } from '../../scripts/字号行盒审计.mjs';

const 项目根 = fileURLToPath(new URL('../../', import.meta.url));
const 读 = (路径: string): string => readFileSync(`${项目根}${路径}`, 'utf8');

type 行高违例 = { 文件: string; 行: number; 选择器: string; 行高: string; 行高毫: number | null; 字号: string | null; 字号毫: number | null; 类: string; 说明: string };
type 定高违例 = { 文件: string; 行: number; 选择器: string; 高: number; 高属性: string; 溢出: string; 类: string };

function 取规则块(样式: string, 选择器: string) {
  const 归一 = 样式.replace(/\r\n/g, '\n');
  const 起 = 归一.indexOf(`${选择器} {`);
  assert.ok(起 >= 0, `找不到规则块 ${选择器}`);
  const 止 = 归一.indexOf('}', 起);
  return 归一.slice(起, 止 + 1);
}

function 取唯一违例<T extends { 类: string }>(结果: { 违例: unknown[] }, 类: string): T {
  const 命中 = (结果.违例 as T[]).filter(项 => 项.类 === 类);
  assert.equal(命中.length, 1, `期望 1 条 ${类} 类违例，实得 ${命中.length} 条：${JSON.stringify(结果.违例)}`);
  return 命中[0];
}

test('字号与行盒_全仓没有绝对值行盒与裁字定高容器', () => {
  const 结果 = 扫描字号行盒({ 根: 项目根 });
  const 清单 = 违例清单(结果);
  assert.equal(清单.length, 0, `命中 ${清单.length} 处：\n${清单.join('\n')}`);
  assert.ok(结果.统计.规则数 >= 1000, `只扫到 ${结果.统计.规则数} 条规则，扫描器可能漏读样式源`);
  assert.ok(结果.统计.含行高 >= 40, `只读到 ${结果.统计.含行高} 条行高声明，扫描器可能漏读行盒`);
});

test('字号与行盒_字号靠继承而行高写死 px 必须报甲类并指名文件行号', () => {
  const 夹具 = ['.甲 {', '  color: #fff;', '  line-height: 13px;', '}', '.乙 {', '  font-size: 14px;', '}'].join('\n');
  const 结果 = 扫描样式文本(夹具, '夹具-继承.css', 1);
  取唯一违例(结果, '甲');
  const 项 = 取唯一违例<行高违例>(结果, '甲');
  assert.equal(项.文件, '夹具-继承.css');
  assert.equal(项.行, 1);
  assert.equal(项.行高, '13px');
  assert.match(违例清单(结果)[0], /^夹具-继承\.css:1\t/);
});

test('字号与行盒_字号走 var() 而行高写死 px 必须报并指名文件行号', () => {
  const 夹具 = [':root { --字号-小: 14px; }', '.甲 {', '  font-size: var(--字号-小);', '  line-height: 13px;', '}'].join('\n');
  const 结果 = 扫描样式文本(夹具, '夹具-令牌.css', 1);
  const 项 = 取唯一违例<行高违例>(结果, '丙');
  assert.equal(项.文件, '夹具-令牌.css');
  assert.equal(项.行, 2);
  assert.equal(项.行高毫, 13);
  assert.equal(项.字号毫, 14);
  assert.match(违例清单(结果)[0], /^夹具-令牌\.css:2\t/);
});

test('字号与行盒_令牌里的 px 行高也要解析出来', () => {
  const 夹具 = [':root { --字号-小: 14px; --行高-行: 18px; }', '.甲 {', '  font-size: var(--字号-小);', '  line-height: var(--行高-行);', '}'].join('\n');
  const 结果 = 扫描样式文本(夹具, '夹具-间接.css', 1);
  const 项 = 取唯一违例<行高违例>(结果, '乙');
  assert.equal(项.行高, '18px');
  assert.equal(项.行, 2);
});

test('字号与行盒_字体简写里的 px 行高同样算绝对值行盒', () => {
  const 夹具 = ".甲 { font: 800 11px/20px 'Barlow Condensed', Impact, sans-serif; }";
  const 结果 = 扫描样式文本(夹具, '夹具-简写.css', 1);
  const 项 = 取唯一违例<行高违例>(结果, '乙');
  assert.equal(项.行高毫, 20);
  assert.match(违例清单(结果)[0], /^夹具-简写\.css:1\t/);
});

test('字号与行盒_定高配隐藏溢出且盒内有字报丁类', () => {
  const 夹具 = ['.甲 {', '  height: 13px;', '  overflow: hidden;', '  font-size: 12px;', '}', '.visually-hidden {', '  height: 1px;', '  overflow: hidden;', '  white-space: nowrap;', '}'].join('\n');
  const 结果 = 扫描样式文本(夹具, '夹具-定高.css', 1);
  const 项 = 取唯一违例<定高违例>(结果, '丁');
  assert.equal(项.选择器, '.甲');
  assert.equal(项.高属性, 'height');
  assert.equal(项.高, 13);
});

test('字号与行盒_定高白名单只认无障碍藏字块', () => {
  assert.deepEqual(定高白名单.map(项 => 项.选择器), ['.visually-hidden']);
  for (const 项 of 定高白名单) assert.ok(项.理由.length > 8, `${项.选择器} 的白名单理由太短`);
});

test('字号与行盒_钉住手机徽标行高不是 px 字面量', () => {
  const 样式 = 读('client/ui/gameplay.css');
  for (const 选择器 of ['.phone-app-badge', '.phone-msg-unread']) {
    const 块 = 取规则块(样式, 选择器);
    assert.doesNotMatch(块, /line-height:\s*[0-9.]+px/, `${选择器} 的行高又写回 px 了`);
    assert.match(块, /font:\s*800 11px\/1\.82 /, `${选择器} 的行盒不再是 20÷11 的无单位比例`);
    assert.match(块, /height:\s*20px;/, `${选择器} 的 20px 徽标高度属于设计，不该被改`);
  }
});

test('字号与行盒_钉住认证浮起字段名与字号同源', () => {
  const 令牌 = 读('client/ui/认证令牌.css');
  const 卡片 = 读('client/ui/认证卡片.css');
  assert.match(令牌, /--认证-假字号:\s*12px;/, '浮起字段名字号令牌被改动');
  const 块 = 取规则块(卡片, '.rz-组.有值 .rz-浮,\n.rz-组:has(.rz-域:focus) .rz-浮,\n.rz-组.上浮 .rz-浮');
  assert.match(块, /font-size:\s*var\(--认证-假字号\);/);
  assert.match(块, /line-height:\s*var\(--认证-浮标行高\);/, '浮起字段名行高没走无单位令牌');
  assert.doesNotMatch(块, /line-height:\s*[0-9.]+px/);
});

test('字号与行盒_钉住导航横幅改成最小高度不再裁换行文字', () => {
  const 样式 = 读('client/ui/实机HUD.css');
  for (const 选择器 of ['.nav-banner', '  .nav-banner', 'body.touch-enabled .nav-banner', '  body.touch-enabled .nav-banner']) {
    const 块 = 取规则块(样式, 选择器);
    assert.doesNotMatch(块, /(^|[;\s])height:\s*[0-9.]+px/, `${选择器} 又写回定高了`);
    assert.match(块, /min-height:\s*[0-9.]+px/);
  }
});
