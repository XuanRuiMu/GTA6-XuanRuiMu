import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

const 源 = readFileSync(resolve('client/world/js/main.js'), 'utf8');
const 行们 = 源.split('\n');

function 取装配行(): { 行号: number; 文本: string } {
  const 序 = 行们.findIndex(行 => /globalThis\.__game\s*=\s*\{/.test(行));
  assert.ok(序 >= 0, 'main.js 里找不到 globalThis.__game 的装配行');
  return { 行号: 序 + 1, 文本: 行们[序] };
}

function 取占位项(文本: string): string[] {
  const 体 = 文本.slice(文本.indexOf('{') + 1, 文本.lastIndexOf('}'));
  const 键 = [];
  for (const 段 of 体.split(',')) {
    const 匹配 = 段.trim().match(/^([A-Za-z_\u4e00-\u9fa5][\w\u4e00-\u9fa5]*)\s*:\s*(.+)$/);
    if (匹配 && /^null$/.test(匹配[2].trim())) 键.push(匹配[1]);
  }
  return 键;
}

function 有回写(名: string, 起始行: number): boolean {
  const 式 = new RegExp(`globalThis\\.__game\\.${名}\\s*=`);
  return 行们.slice(起始行).some(行 => 式.test(行));
}

test('把手回写_装配行里写成 null 的每一项，后面都必须有一次回写', () => {
  const 装配 = 取装配行();
  const 占位 = 取占位项(装配.文本);
  assert.ok(占位.length > 0, `装配行（main.js:${String(装配.行号)}）里没有任何 null 占位项，断言失去意义`);
  const 缺 = 占位.filter(名 => !有回写(名, 装配.行号));
  assert.deepEqual(缺, [], `这些把手在 main.js:${String(装配.行号)} 先占位为 null、后面却没有回写，__game.xxx 会永远是 null 且不报错：${缺.join('、')}`);
});

test('把手回写_地图系统的回写就在它构造之后', () => {
  const 构造序 = 行们.findIndex(行 => /mapSystem\s*=\s*new\s+NYCMapSystem\(/.test(行));
  assert.ok(构造序 >= 0, 'main.js 里找不到 mapSystem 的构造点');
  const 回写序 = 行们.findIndex(行 => /globalThis\.__game\.mapSystem\s*=/.test(行));
  assert.ok(回写序 > 构造序, `地图系统在 main.js:${String(构造序 + 1)} 构造，但回写在 ${回写序 < 0 ? '不存在' : '第 ' + String(回写序 + 1) + ' 行、在构造之前'}——顺序反了等于没回写`);
});

test('把手回写_回写的是构造出来的那个变量，不是另起一个字面量', () => {
  const 回写行 = 行们.find(行 => /globalThis\.__game\.mapSystem\s*=/.test(行)) ?? '';
  assert.match(回写行, /=\s*mapSystem\s*;/, `回写行必须把构造出来的 mapSystem 交出去，实测：${回写行.trim()}`);
});
