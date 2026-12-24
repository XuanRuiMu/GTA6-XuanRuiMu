import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { 扫描字号行盒, 扫描样式文本, 违例清单 } from '../../scripts/字号行盒审计.mjs';

const 项目根 = fileURLToPath(new URL('../../', import.meta.url));
const 读 = (路径: string): string => readFileSync(`${项目根}${路径}`, 'utf8');
const 绝对 = (路径: string): string => join(项目根, 路径);

const 写死行高的写法表 = [
  { 名: 'style.lineHeight 赋值', 正则: /\.style\.lineHeight\s*=\s*['"`][^'"`]*\dpx/ },
  { 名: '样式对象里的 lineHeight', 正则: /lineHeight\s*:\s*['"`][^'"`]*\dpx/ },
  { 名: 'style 属性串里的行高', 正则: /style\s*=\s*['"][^'"]*line-height\s*:\s*[\d.]+px/i },
  { 名: 'setProperty 写行高', 正则: /setProperty\(\s*['"]line-height['"]\s*,\s*['"][^'"]*\dpx/ },
  { 名: 'insertRule/addRule 里的行高', 正则: /(?:insertRule|addRule)\([^)]*line-height\s*:\s*[\d.]+px/ },
  { 名: '脚本里的行高字面量', 正则: /line-height\s*:\s*[\d.]+px/ }
];

const 跳过目录 = new Set(['node_modules', 'dist', '.git', 'docs', 'data', 'tests', '临时文件', '临时文件室内勘察', '临时文件室内巡查', 'Leonida']);

function 收集脚本(目录: string, 结果: string[] = []): string[] {
  let 项: string[] = [];
  try { 项 = readdirSync(目录); } catch { return 结果; }
  for (const 名 of 项) {
    if (跳过目录.has(名)) continue;
    const 全 = join(目录, 名);
    let 态;
    try { 态 = statSync(全); } catch { continue; }
    if (态.isDirectory()) 收集脚本(全, 结果);
    else if (/\.(ts|js|mjs|html|vue)$/.test(名)) 结果.push(全);
  }
  return 结果;
}

type 运行时命中 = { 文件: string; 行: number; 写法: string; 代码: string };

function 遮蔽样式块(源: string): string {
  return 源.replace(/<style\b[^>]*>[\s\S]*?<\/style>/g, 片段 => 片段.replace(/[^\n]/g, ' '));
}

function 扫运行时写死行高(源: string, 文件 = '（内存样本）'): 运行时命中[] {
  const 扫描源 = 文件.endsWith('.vue') ? 遮蔽样式块(源) : 源;
  const 命中: 运行时命中[] = [];
  for (const 写法 of 写死行高的写法表) {
    const 正则 = new RegExp(写法.正则.source, `${写法.正则.flags.replace(/g/g, '')}g`);
    let 匹: RegExpExecArray | null;
    while ((匹 = 正则.exec(扫描源))) {
      命中.push({ 文件, 行: 扫描源.slice(0, 匹.index).split('\n').length, 写法: 写法.名, 代码: 匹[0].slice(0, 90) });
      if (匹.index === 正则.lastIndex) 正则.lastIndex += 1;
    }
  }
  return 命中.sort((甲, 乙) => 甲.行 - 乙.行);
}

const 命中清单 = (命中: 运行时命中[]): string => 命中.map(项 => `${项.文件}:${项.行}\t${项.写法}\t${项.代码}`).join('\n');

function 取规则块(样式: string, 选择器: string) {
  const 归一 = 样式.replace(/\r\n/g, '\n');
  const 起 = 归一.indexOf(`${选择器} {`);
  assert.ok(起 >= 0, `找不到规则块 ${选择器}`);
  const 止 = 归一.indexOf('}', 起);
  return 归一.slice(起, 止 + 1);
}

test('运行时行高审计_脚本里没有写死的 px 行高', () => {
  const 文件表 = ['client', 'shared', 'server', 'scripts'].flatMap(目录 => 收集脚本(绝对(目录)));
  文件表.push(绝对('index.html'));
  const 命中 = 文件表.flatMap(文件 => 扫运行时写死行高(readFileSync(文件, 'utf8'), 文件.slice(项目根.length)));
  assert.equal(命中.length, 0, `命中 ${命中.length} 处：\n${命中清单(命中)}`);
  assert.ok(文件表.length >= 100, `只扫到 ${文件表.length} 个脚本，扫描范围可能漏了`);
  assert.ok(文件表.some(文件 => 文件.endsWith('.vue')), '收集脚本必须纳入 .vue 文件');
});

test('运行时行高审计_vue模板与脚本写死行高都能抓到并剥离样式块', () => {
  const 坏组件 = [
    '<template>',
    '  <div style="line-height: 13px">x</div>',
    '</template>',
    '<script setup lang="ts">',
    "const 样式 = { lineHeight: '20px' };",
    '</script>',
    '<style>',
    '.甲 { line-height: 12px; }',
    '</style>',
    ''
  ].join('\n');
  const 命中 = 扫运行时写死行高(坏组件, '坏组件.vue');
  const 行集 = [...new Set(命中.map(项 => 项.行))].sort((甲, 乙) => 甲 - 乙);
  assert.deepEqual(行集, [2, 5], 命中清单(命中));
  const 清单 = 命中清单(命中);
  assert.match(清单, /坏组件\.vue:2\t/);
  assert.match(清单, /坏组件\.vue:5\t/);
  assert.ok(!清单.includes(':8\t'), '样式块里的 px 行高归字号行盒审计，不该由运行时审计重复报');
});

test('运行时行高审计_兜底判据抓得到五种写死写法并指名行号', () => {
  const 坏样本 = [
    "节点.style.lineHeight = '13px';",
    "Object.assign(节点.style, { lineHeight: '20px' });",
    "层.innerHTML = '<b style=\"line-height: 13px\">x</b>';",
    "节点.style.setProperty('line-height', '18px');",
    "表.insertRule('.甲 { line-height: 12px; }', 0);"
  ].join('\n');
  const 命中 = 扫运行时写死行高(坏样本, '坏样本.js');
  const 行集 = [...new Set(命中.map(项 => 项.行))].sort((甲, 乙) => 甲 - 乙);
  assert.deepEqual(行集, [1, 2, 3, 4, 5], 命中清单(命中));
  const 清单 = 命中清单(命中);
  for (const 行号 of [1, 2, 3, 4, 5]) assert.match(清单, new RegExp(`坏样本\\.js:${行号}\\t`));
});

test('运行时行高审计_ui-scale 抬高根字号后消费侧没有写死行盒', () => {
  const 数据源 = 读('client/ui/设置数据.ts');
  assert.match(数据源, /setProperty\('--ui-scale',\s*String\(值\)\)/, '--ui-scale 的写入点不见了');
  assert.match(数据源, /documentElement\.style\.fontSize = `\$\{16 \* 值\}px`/, '根字号抬高点不见了');
  const 设置源 = 读('client/ui/设置与引导.ts');
  assert.ok(设置源.includes('应用文字缩放(this.文字缩放)'), '设置面板进场要应用文字缩放');
  assert.ok(设置源.includes('保存文字缩放(缩放)'), '设置面板改档位要立刻写回并应用文字缩放');

  const 消费文件 = ['client/ui/设置与引导.css', 'client/ui/实机HUD.css']
    .filter(路径 => 读(路径).includes('var(--ui-scale'));
  assert.deepEqual(消费文件, ['client/ui/设置与引导.css', 'client/ui/实机HUD.css'], '消费 --ui-scale 的样式文件变了，审计范围要跟着改');

  for (const 路径 of 消费文件) {
    const 结果 = 扫描样式文本(读(路径), 路径);
    const 清单 = 违例清单(结果);
    assert.equal(清单.length, 0, `${路径} 在根字号可缩放时这些行盒不跟随：\n${清单.join('\n')}`);
    assert.ok(结果.规则数 > 10, `${路径} 只读到 ${结果.规则数} 条规则，扫描器可能没读到这个文件`);
  }

  const 全仓 = 扫描字号行盒({ 根: 项目根 });
  const 全仓清单 = 违例清单(全仓);
  assert.equal(全仓清单.length, 0, `根字号一抬起全站跟着走的前提被破坏：\n${全仓清单.join('\n')}`);

  const 坏样本 = 扫描样式文本('.甲 { font-size: .875rem; line-height: 13px; }', '夹具-缩放.css', 1);
  assert.equal(坏样本.违例.length, 1, '字号跟着根字号缩放、行高写死 px 时判据没红');
  assert.equal(坏样本.违例[0].类, '甲');
  assert.match(违例清单(坏样本)[0], /^夹具-缩放\.css:1\t/);
});

function 字幕行高合格(块: string): boolean {
  return /font:\s*700 var\(--subtitle-size,[^;]*\)\/1\.35/.test(块) && !/\/\s*[\d.]+px/.test(块);
}

test('运行时行高审计_字幕字号变量后面不是 px 行盒且改成 px 就会红', () => {
  const 块 = 取规则块(读('client/ui/gameplay.css'), '.heist-cinematic-subtitle');
  assert.equal(字幕行高合格(块), true, '字幕行高不是 1.35 无单位比值');
  assert.doesNotMatch(块, /\/\s*[\d.]+px/, '字幕行高又被写成 px 了');

  const 坏块 = 块.replace('/1.35', '/20px');
  assert.notEqual(坏块, 块, '夹具没改成，1.35 不在块里');
  assert.equal(字幕行高合格(坏块), false, '把 1.35 改成 20px 后这条判据没红');

  const 结果 = 扫描样式文本('.甲 { font-size: var(--subtitle-size, 28px); line-height: 20px; }', '夹具-字幕.css', 1);
  assert.equal(结果.违例.length, 1, '字号走变量配 px 行高时扫描器没红');
  assert.equal(结果.违例[0].类, '丙');
  assert.match(违例清单(结果)[0], /^夹具-字幕\.css:1\t/);
});

test('运行时行高审计_认证假字号只读钉住', () => {
  const 令牌 = 读('client/ui/认证令牌.css');
  assert.match(令牌, /--认证-假字号:\s*12px;/, '浮起字段名字号令牌被改动');
  assert.match(令牌, /--认证-浮标行高:\s*1\.0833;/, '浮起字段名行高必须是 12px 字号的 13px 行盒（无单位比值）');
  const 卡片 = 读('client/ui/认证卡片.css');
  const 块 = 取规则块(卡片, '.rz-组.有值 .rz-浮,\n.rz-组:has(.rz-域:focus) .rz-浮,\n.rz-组.上浮 .rz-浮');
  assert.match(块, /font-size:\s*var\(--认证-假字号\);/, '消费侧没走令牌');
  assert.match(块, /line-height:\s*var\(--认证-浮标行高\);/, '消费侧行高没走无单位令牌');
  assert.doesNotMatch(块, /line-height:\s*[\d.]+px/, '消费侧行高被写成 px 了');
});
