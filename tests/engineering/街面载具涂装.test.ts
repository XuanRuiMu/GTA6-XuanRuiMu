import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const 交通源码 = readFileSync(new URL('../../client/world/js/交通.js', import.meta.url), 'utf8');
const 汽车源码 = readFileSync(new URL('../../client/world/js/汽车.js', import.meta.url), 'utf8');

const 取块 = (源码: string, 族: string, 缩进: string) => {
  const 起 = 源码.indexOf(`\n${缩进}${族}: [`);
  assert.ok(起 >= 0, `找不到 ${族} 调色板块`);
  return 源码.slice(起, 源码.indexOf(`${缩进}]`, 起));
};

const 取商用色 = (源码: string): Record<string, number> => {
  const 起 = 源码.indexOf('const 商用涂装色 = {');
  assert.ok(起 >= 0, '缺少 商用涂装色 常量表');
  const 块 = 源码.slice(起, 源码.indexOf('};', 起));
  const 表: Record<string, number> = {};
  for (const 行 of 块.split('\n')) {
    const 项 = 行.match(/([^\s:]+):\s*0x([0-9a-fA-F]{6})/);
    if (项) 表[项[1]] = parseInt(项[2], 16);
  }
  return 表;
};

const 商用色表 = 取商用色(交通源码);

const 解析条目 = (块: string) => {
  const 条目 = [];
  for (const 行 of 块.split('\n')) {
    if (!行.includes('col:') && !行.includes('hex:')) continue;
    const 色 = 行.match(/(?:col: new THREE\.Color|hex:)\(?\s*([^,)]+)/);
    const 涂 = 行.match(/livery:\s*([^,}]+)/);
    if (!色 || !涂) continue;
    const 色文 = 色[1].trim();
    const 十六 = /^0x[0-9a-f]+$/i.test(色文) ? parseInt(色文, 16) : 商用色表[色文.replace('商用涂装色.', '').trim()];
    assert.ok(Number.isFinite(十六), `调色板色值无法解析：${色文}`);
    const 涂文 = 涂[1].trim();
    条目.push({ 十六, 涂装: /^\d+$/.test(涂文) ? Number(涂文) : 涂文 });
  }
  return 条目;
};

const 通道 = (十六: number) => [十六 >> 16 & 255, 十六 >> 8 & 255, 十六 & 255];
const 近白 = (十六: number) => Math.min(...通道(十六)) >= 210;

test('街区箱货调色板不再有整块近白且无涂装的条目', () => {
  const 条目 = 解析条目(取块(交通源码, 'van', '    '));
  assert.ok(条目.length >= 8, `箱货调色板条目过少（${条目.length}）`);
  const 违规 = 条目.filter(项 => 项.涂装 === '0' && 近白(项.十六)).map(项 => '0x' + 项.十六.toString(16).padStart(6, '0'));
  assert.deepEqual(违规, [], `以下箱货色值近白且 livery:0，会读成纯白板箱：${违规.join(', ')}`);
});

test('街区箱货调色板以商用涂装为主', () => {
  const 条目 = 解析条目(取块(交通源码, 'van', '    '));
  const 商用 = 条目.filter(项 => 项.涂装 === '涂装码表.商用');
  assert.ok(商用.length >= 4, `商用涂装箱货只有 ${商用.length} 条，街区会显得整片白`);
});

test('高速车流箱货同样换成商用涂装', () => {
  const 条目 = 解析条目(取块(交通源码, 'van', '    '));
  const 高速块 = 交通源码.slice(交通源码.indexOf('const PALETTES = {'));
  const 高速条目 = 解析条目(取块(高速块, 'van', '    '));
  assert.ok(高速条目.length >= 4, `高速箱货调色板条目过少（${高速条目.length}）`);
  const 违规 = 高速条目.filter(项 => 项.涂装 === '0' && 近白(项.十六));
  assert.deepEqual(违规, [], '高速箱货仍有近白且无涂装的条目');
  assert.ok(高速条目.some(项 => 项.涂装 === '涂装码表.商用'), '高速箱货缺少商用涂装');
  assert.ok(条目.length >= 高速条目.length, '街区调色板条目数不应少于高速');
});

test('商用涂装标识色都不是近白', () => {
  const 名们 = Object.keys(商用色表);
  assert.ok(名们.length >= 4, `商用涂装标识色过少（${名们.length}）`);
  for (const 名 of 名们) {
    const 值 = 商用色表[名];
    assert.ok(!近白(值), `商用涂装标识色 ${名} 近白，压不住白车身`);
    const [红, 绿, 蓝] = 通道(值);
    assert.ok(Math.max(红, 绿, 蓝) - Math.min(红, 绿, 蓝) > 30, `商用涂装标识色 ${名} 饱和度过低`);
  }
});

test('涂装码表登记商用涂装且材质按码分支', () => {
  assert.match(汽车源码, /const 涂装码表 = \{[\s\S]*?商用: 5[\s\S]*?\};/);
  assert.match(汽车源码, /const isCommercial = fixed \? float\(0\.0\) : isLivery\(涂装码表\.商用\);/);
  assert.match(汽车源码, /商用涂装\.色带中心高/);
  assert.match(汽车源码, /商用涂装\.字块中心高/);
  assert.match(汽车源码, /color\(商用涂装\.车身色\)/);
});

test('商用涂装只在有涂装码的车身上生效', () => {
  assert.match(汽车源码, /mix\(basePaint, color\(商用涂装\.车身色\), isCommercial\)/);
  assert.match(汽车源码, /liveryLettering[\s\S]{0,400}\.mul\(isCommercial\)/);
});

test('商用涂装白车身比原白漆暗一档，避免再次过曝成纯白', () => {
  const 项 = 汽车源码.match(/车身色: 0x([0-9a-fA-F]{6})/);
  assert.ok(项, '缺少商用涂装车身色常量');
  const 值 = parseInt(项[1], 16);
  assert.ok(Math.min(...通道(值)) >= 200, '车身色过暗，商用箱货会发灰');
  assert.ok(Math.max(...通道(值)) < 0xf0, '车身色过亮，晴天会再次读成纯白');
});
