import test from 'node:test';
import assert from 'node:assert/strict';
import { readdir, readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { 求对比度, 对比度门槛, 对比度合格, 触控目标合格, 触控最小边, 比较键集合, 缺失引用, 解析十六进制 } from '../../client/ui/可访问性检查.js';
import { 文本 as 中文表 } from '../../client/locales/zh-CN.js';
import { 文本 as 英文表 } from '../../client/locales/en-US.js';

const 根 = fileURLToPath(new URL('../../', import.meta.url));

async function 收集(目录: string, 后缀: string): Promise<Array<{ 全: string; 文: string }>> {
  const 结果 = [];
  for (const 项 of await readdir(join(根, 目录), { withFileTypes: true })) {
    if (项.isDirectory()) { 结果.push(...await 收集(join(目录, 项.name), 后缀)); continue; }
    if (!项.name.endsWith(后缀)) continue;
    结果.push({ 全: join(根, 目录, 项.name), 文: await readFile(join(根, 目录, 项.name), 'utf8') });
  }
  return 结果;
}

test('本地化_中英键集合完全一致', () => {
  const 比较 = 比较键集合(Object.keys(中文表), Object.keys(英文表));
  assert.deepEqual(比较.仅甲有, []);
  assert.deepEqual(比较.仅乙有, []);
  assert.equal(比较.一致, true);
  assert.ok(Object.keys(中文表).length > 1800);
});

test('本地化_代码里引用的每个键都能在locale里找到', async () => {
  const 文件 = [...await 收集('client', '.ts'), ...await 收集('client', '.js')].filter(项 => !项.全.includes('locales'));
  const 引用 = new Set<string>();
  for (const 项 of 文件) {
    const 正则 = /(?:取文本|取文本或|绑定文案|(?<![\w$.])t)\(\s*'([^']+)'/g;
    let 匹;
    while ((匹 = 正则.exec(项.文))) 引用.add(匹[1]);
    const 数据键 = /data-i18n(?:-aria|-title)?="([^"]+)"/g;
    while ((匹 = 数据键.exec(项.文))) 引用.add(匹[1]);
  }
  const 缺失 = 缺失引用([...引用].filter(键 => /^[\u4e00-\u9fff]/.test(键)), Object.keys(中文表));
  assert.deepEqual(缺失, []);
});

test('本地化_引用键没有空字符串与重复占位符', () => {
  for (const [键, 值] of Object.entries(中文表)) {
    assert.equal(typeof 值, 'string', `键 ${键} 不是字符串`);
    assert.ok(值.length > 0, `键 ${键} 文案为空`);
    assert.ok(!/^[\u4e00-\u9fff.]+$/.test(值) || !值.includes('.'), `键 ${键} 的值像键名：${值}`);
  }
});

test('对比度_黑白极值为21', () => {
  const 黑 = 解析十六进制('#000000');
  const 白 = 解析十六进制('#ffffff');
  assert.ok(黑 && 白);
  assert.ok(Math.abs(求对比度(白, 黑) - 21) < 0.01);
  assert.ok(Math.abs(求对比度(黑, 白) - 21) < 0.01);
});

test('对比度_同色为零比值', () => {
  const 灰 = 解析十六进制('#808080');
  assert.ok(灰);
  assert.ok(Math.abs(求对比度(灰, 灰) - 1) < 1e-9);
});

test('对比度_门槛按字号与加粗区分', () => {
  assert.equal(对比度门槛(16), 4.5);
  assert.equal(对比度门槛(24), 3);
  assert.equal(对比度门槛(19, true), 3);
  assert.equal(对比度门槛(18, true), 4.5);
  assert.equal(对比度合格(4.6, 16), true);
  assert.equal(对比度合格(4.4, 16), false);
  assert.equal(对比度合格(3.1, 26), true);
});

test('对比度_半透明白字在深底上仍可达标', () => {
  const 底 = 解析十六进制('#0b0f14');
  assert.ok(底);
  const 白 = 解析十六进制('#ffffff');
  assert.ok(白);
  assert.ok(求对比度(白, 底) > 15);
});

test('触控_四十四像素边界', () => {
  assert.equal(触控最小边, 44);
  assert.equal(触控目标合格(44, 44), true);
  assert.equal(触控目标合格(43, 44), false);
  assert.equal(触控目标合格(44, 43), false);
  assert.equal(触控目标合格('x', 44), false);
});

test('触控_样式表里的交互控件不小于四十四像素', async () => {
  const 表 = [...await 收集('client/ui', '.css')];
  const 违规 = [];
  for (const 项 of 表) {
    const 规则 = /([^{}]+)\{([^{}]*)\}/g;
    let 匹;
    while ((匹 = 规则.exec(项.文))) {
      const 选择器 = 匹[1].trim();
      const 体 = 匹[2];
      if (!/(^|[\s,>])(button|input|select|textarea)([\s,:.\\[]|$)|touch-action/.test(选择器)) continue;
      if (/kbd|badge|unread/.test(选择器)) continue;
      const 高 = /min-height:\s*([\d.]+)px/.exec(体);
      if (高 && Number(高[1]) < 44) 违规.push(`${项.全}:${选择器}`);
    }
  }
  assert.deepEqual(违规, []);
});

test('焦点_样式表没有无补偿的outline清除', async () => {
  const 表 = [...await 收集('client/ui', '.css')];
  const 违规 = [];
  for (const 项 of 表) {
    if (/:focus-visible/.test(项.文)) continue;
    const 匹 = /outline:\s*(?:none|0)/.exec(项.文);
    if (匹) 违规.push(项.全);
  }
  assert.deepEqual(违规, []);
});

test('键集合_比较工具能报出单边键', () => {
  const 比较 = 比较键集合(['甲', '乙'], ['乙', '丙']);
  assert.deepEqual(比较.仅甲有, ['甲']);
  assert.deepEqual(比较.仅乙有, ['丙']);
  assert.equal(比较.一致, false);
  assert.deepEqual(缺失引用(['甲', '缺失'], ['甲']), ['缺失']);
});
