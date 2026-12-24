import { after, test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { 审计硬编码, 问题清单, 允许名单路径, 最少原因字数 } from '../../scripts/硬编码扫描.mjs';

const 根 = fileURLToPath(new URL('../../', import.meta.url));

const 夹具根 = mkdtempSync(join(tmpdir(), '硬编码夹具-'));
const 夹具文档 = [
  '# 硬编码允许名单（夹具）',
  '',
  '## 扫描规则',
  '',
  '| 文件 | 字面量 | 原因 |',
  '| --- | --- | --- |',
  '| 源码/表外.js | 表外文案 | 这张表不在放行条目区里，不许采信 |',
  '',
  '## 放行条目',
  '',
  '| 文件 | 字面量 | 原因 |',
  '| --- | --- | --- |',
  '| `源码/甲.js` | 已登记文案 | 夹具：验证已登记的命中不报红 |',
  '| 源码/乙.js | 已删文案 | 夹具：验证字面量已不在代码里时判过期 |',
  '| 源码/幽灵.js | 幽灵文案 | 夹具：验证文件不存在时判过期 |',
  '| 源码/甲.js | 已挪位文案 | 夹具：验证字面量离开渲染位置时判过期 |',
  '| 源码/甲.js | 无原因文案 | |',
  ''
].join('\n');
const 夹具甲 = [
  "const 甲 = document.createElement('div');",
  "甲.textContent = '已登记文案';",
  "甲.title = '无原因文案';",
  "甲.textContent = '未登记文案';",
  "const 已挪位文案 = '已挪位文案';",
  ''
].join('\n');
const 夹具乙 = ["const 乙 = document.createElement('div');", "乙.textContent = 'ok';", ''].join('\n');

mkdirSync(join(夹具根, 'docs'), { recursive: true });
mkdirSync(join(夹具根, '源码'), { recursive: true });
writeFileSync(join(夹具根, 允许名单路径), 夹具文档, 'utf8');
writeFileSync(join(夹具根, '源码/甲.js'), 夹具甲, 'utf8');
writeFileSync(join(夹具根, '源码/乙.js'), 夹具乙, 'utf8');

const 夹具结果 = 审计硬编码(夹具根, ['源码']);

after(() => rmSync(夹具根, { recursive: true, force: true }));

test('硬编码_渲染位置不含中文字面量', () => {
  const 结果 = 审计硬编码(根);
  assert.ok(结果.允许.length > 0, `${允许名单路径} 必须至少有一条带原因的放行条目`);
  assert.ok(结果.源文件数 > 100, `源文件数量异常（${结果.源文件数}），扫描根目录可能不对`);
  const 清单 = 结果.未登记.map(项 => `${项.文件}:${项.行} [${项.位置}] ${JSON.stringify(项.字面量)}`);
  assert.deepEqual(清单, [], `玩家可见位置出现中文字面量，应走 locale 或登记进 ${允许名单路径}：\n${清单.join('\n')}`);
});

test('硬编码_允许名单无过期条目', () => {
  const 结果 = 审计硬编码(根);
  const 清单 = 结果.过期.map(项 => `[${项.类别}] ${项.文件} ${JSON.stringify(项.字面量)} — ${项.说明}`);
  assert.deepEqual(清单, [], `允许名单存在僵尸条目（文件或字面量已不命中），应删除该条：\n${清单.join('\n')}`);
});

test('硬编码_允许名单条目都写了原因', () => {
  const 结果 = 审计硬编码(根);
  const 清单 = 结果.缺原因.map(项 => `${项.文件} ${JSON.stringify(项.字面量)}`);
  assert.deepEqual(清单, [], `放行条目必须写明为什么允许（至少 ${最少原因字数} 字）：\n${清单.join('\n')}`);
  assert.deepEqual(结果.格式问题, [], `允许名单格式问题：\n${结果.格式问题.join('\n')}`);
});

test('硬编码_语言包不含D28禁用词', () => {
  const 禁用词 = /复刻|内测|待补充|非原版位置|仅供娱乐|本项目|联机版/;
  const 命中: string[] = [];
  for (const 相对 of ['client/locales/zh-CN.ts', 'client/locales/en-US.ts']) {
    const 源 = readFileSync(join(根, 相对), 'utf8');
    const 正则 = /'([^']*)'\s*:\s*'((?:[^'\\]|\\.)*)'/g;
    let 匹;
    while ((匹 = 正则.exec(源))) {
      if (禁用词.test(匹[1]) || 禁用词.test(匹[2])) 命中.push(`${相对} ${匹[1]} => ${匹[2]}`);
    }
  }
  assert.deepEqual(命中, [], `游戏内与玩家可见文本不得出现 D28 禁用的标注性表述：\n${命中.join('\n')}`);
});

test('硬编码_夹具_已登记命中不报红', () => {
  const 问题 = 问题清单(夹具结果);
  assert.ok(
    问题.every(行 => !行.includes('已登记文案')),
    `已登记的命中不该出现在任何问题里：\n${问题.join('\n')}`
  );
  assert.equal(夹具结果.允许.length, 5, `夹具解析出的放行条目应为 5 条，实为 ${夹具结果.允许.length} 条`);
});

test('硬编码_夹具_未登记命中报红并指名文件行', () => {
  const 命中 = 夹具结果.未登记;
  assert.equal(命中.length, 1, `夹具里应恰有 1 条未登记命中，实得 ${命中.length} 条：${JSON.stringify(命中)}`);
  assert.equal(命中[0].文件, '源码/甲.js', `未登记命中必须指到文件，实为 ${命中[0].文件}`);
  assert.equal(命中[0].行, 4, `未登记命中必须指到行号 4，实为 ${命中[0].行}`);
  assert.equal(命中[0].字面量, '未登记文案', `未登记命中的字面量应为 未登记文案，实为 ${命中[0].字面量}`);
});

test('硬编码_夹具_过期条目报红并指名', () => {
  const 类别 = new Map(夹具结果.过期.map(项 => [`${项.文件}|${项.字面量}`, 项.类别]));
  assert.equal(夹具结果.过期.length, 3, `夹具里应恰有 3 条过期条目，实得 ${夹具结果.过期.length} 条：${JSON.stringify(夹具结果.过期)}`);
  assert.equal(类别.get('源码/幽灵.js|幽灵文案'), '文件不存在', '引用了不存在文件的条目必须判为过期并标明文件不存在');
  assert.equal(类别.get('源码/乙.js|已删文案'), '字面量已不在代码里', '字面量已从代码里删掉的条目必须判为过期');
  assert.equal(类别.get('源码/甲.js|已挪位文案'), '字面量已离开渲染位置', '字面量还在源码但已不在渲染位置的条目必须判为过期');
  const 问题 = 问题清单(夹具结果).filter(行 => 行.startsWith('过期条目'));
  for (const 名 of ['源码/幽灵.js', '源码/乙.js', '源码/甲.js']) {
    assert.ok(问题.some(行 => 行.includes(名)), `过期条目报红必须指名文件 ${名}：\n${问题.join('\n')}`);
  }
});

test('硬编码_夹具_缺原因报红', () => {
  const 缺因 = 夹具结果.缺原因;
  assert.equal(缺因.length, 1, `夹具里应恰有 1 条缺原因条目，实得 ${缺因.length} 条：${JSON.stringify(缺因)}`);
  assert.equal(缺因[0].字面量, '无原因文案', `缺原因条目应为 无原因文案，实为 ${缺因[0].字面量}`);
  assert.equal(缺因[0].原因, '', `缺原因条目的原因应为空串，实为 ${JSON.stringify(缺因[0].原因)}`);
  assert.deepEqual(夹具结果.格式问题, [], `夹具允许名单不应有格式问题：\n${夹具结果.格式问题.join('\n')}`);
});

test('硬编码_允许名单_同上这类占位原因判缺原因', () => {
  const 目录 = mkdtempSync(join(tmpdir(), '硬编码同上-'));
  try {
    mkdirSync(join(目录, 'docs'), { recursive: true });
    mkdirSync(join(目录, '源码'), { recursive: true });
    writeFileSync(join(目录, 允许名单路径), [
      '# 允许名单（夹具）',
      '## 放行条目',
      '| 文件 | 字面量 | 原因 |',
      '| --- | --- | --- |',
      '| `源码/甲.js` | 命中文案 | 同上，真因写在上一行 |',
      ''
    ].join('\n'), 'utf8');
    writeFileSync(join(目录, '源码/甲.js'), "const 甲 = document.createElement('div');\n甲.textContent = '命中文案';\n", 'utf8');
    const 结果 = 审计硬编码(目录, ['源码']);
    assert.deepEqual(结果.未登记, [], '已登记的命中不应报未登记');
    assert.equal(结果.缺原因.length, 1, '「同上」这类占位原因必须判为缺原因');
    assert.equal(结果.缺原因[0].字面量, '命中文案');
  } finally {
    rmSync(目录, { recursive: true, force: true });
  }
});

test('硬编码_夹具_vue模板文本与属性字面量', () => {
  const 目录 = mkdtempSync(join(tmpdir(), '硬编码vue-'));
  try {
    mkdirSync(join(目录, 'docs'), { recursive: true });
    mkdirSync(join(目录, '源码'), { recursive: true });
    writeFileSync(join(目录, 允许名单路径), [
      '# 允许名单（夹具）',
      '## 放行条目',
      '| 文件 | 字面量 | 原因 |',
      '| --- | --- | --- |',
      ''
    ].join('\n'), 'utf8');
    writeFileSync(join(目录, '源码/组件.vue'), [
      '<template>',
      '  <div title="Static">模板中文文本</div>',
      '  <button aria-label="中文按钮">ok</button>',
      '  <button data-i18n-aria="界面.设置" :title="文本(\'键\')">ok</button>',
      '  <span>{{ 文本(\'键\') }}</span>',
      '</template>',
      '<script setup lang="ts">',
      "const 甲 = document.createElement('div');",
      "甲.textContent = '脚本中文';",
      '</script>',
      '<style>',
      '.甲 { color: red; }',
      '</style>',
      ''
    ].join('\n'), 'utf8');
    const 结果 = 审计硬编码(目录, ['源码']);
    const 清单 = 结果.未登记.map(项 => `${项.文件}:${项.行} [${项.位置}] ${项.字面量}`);
    assert.equal(结果.未登记.length, 3, `夹具里应恰有 3 条未登记命中，实得 ${结果.未登记.length} 条：\n${清单.join('\n')}`);
    assert.ok(结果.未登记.some(项 => 项.文件 === '源码/组件.vue' && 项.行 === 2 && 项.位置 === '模板文本' && 项.字面量 === '模板中文文本'), `模板文本中文必须报红并指名行 2：\n${清单.join('\n')}`);
    assert.ok(结果.未登记.some(项 => 项.文件 === '源码/组件.vue' && 项.行 === 3 && 项.位置 === '模板属性:aria-label' && 项.字面量 === '中文按钮'), `aria-label 静态中文必须报红并指名行 3：\n${清单.join('\n')}`);
    assert.ok(结果.未登记.some(项 => 项.文件 === '源码/组件.vue' && 项.行 === 9 && 项.位置 === '赋值:textContent' && 项.字面量 === '脚本中文'), `script 块渲染位置中文必须报红并指名行 9：\n${清单.join('\n')}`);
    assert.ok(!清单.some(行 => 行.includes('界面.设置')), `data-i18n-aria 的键值不报：\n${清单.join('\n')}`);
    assert.ok(!清单.some(行 => 行.includes('文本(')), `绑定表达式 :title 与插值不报：\n${清单.join('\n')}`);
    assert.ok(!清单.some(行 => 行.includes('Static')), `非中文静态属性不报：\n${清单.join('\n')}`);
  } finally {
    rmSync(目录, { recursive: true, force: true });
  }
});

test('硬编码_允许名单解析_只采信放行条目表', () => {
  const 字面量们 = 夹具结果.允许.map(项 => 项.字面量);
  assert.ok(!字面量们.includes('表外文案'), `放行条目区之外的同列表格不得被当成放行条目：${JSON.stringify(字面量们)}`);
  assert.ok(字面量们.includes('已登记文案'), `反引号包裹的单元格也应解析出来：${JSON.stringify(字面量们)}`);
  const 真名单 = 审计硬编码(根);
  assert.ok(真名单.允许.every(项 => 项.原因.length >= 最少原因字数), `${允许名单路径} 的每条都必须带原因`);
});
