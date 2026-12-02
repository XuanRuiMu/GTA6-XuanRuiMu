import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { 文本 as zh文本 } from '../../client/locales/zh-CN.js';
import { 文本 as en文本 } from '../../client/locales/en-US.js';

test('文案_中英语言包键位完全一致', () => {
  assert.deepEqual(Object.keys(en文本).sort(), Object.keys(zh文本).sort());
});

test('文案_新增键位中英文均有有效值', () => {
  for (const 键 of ['暂停.已暂停', '手机.手机品牌', '篮球.计分', '篮球.蓄力', '传送.标题', '触控.移动转向', '触控.视角提示', '仪表.高度单位']) {
    assert.ok(zh文本[键 as keyof typeof zh文本].length > 0);
    assert.notEqual(zh文本[键 as keyof typeof zh文本], 键);
    assert.ok(en文本[键 as keyof typeof en文本].length > 0);
    assert.notEqual(en文本[键 as keyof typeof en文本], 键);
  }
});

test('文案_语言包文件不再重复导出取文本', () => {
  const zh源码 = readFileSync(new URL('../../client/locales/zh-CN.ts', import.meta.url), 'utf8');
  const en源码 = readFileSync(new URL('../../client/locales/en-US.ts', import.meta.url), 'utf8');
  assert.equal(zh源码.includes('export function 取文本'), false);
  assert.equal(zh源码.includes('export type 文本键'), false);
  assert.equal(en源码.includes('export type 文本键'), false);
});

test('文案_状态栏与手机品牌走翻译键且篮球aria挂翻译属性', () => {
  const app源码 = readFileSync(new URL('../../client/app.ts', import.meta.url), 'utf8');
  assert.equal(app源码.includes("'PAUSED'"), false);
  assert.equal(app源码.includes("'ONLINE'"), false);
  assert.equal(app源码.includes("'暂停.已暂停'"), true);
  assert.equal(app源码.includes("'在线'"), true);
  const 手机源码 = readFileSync(new URL('../../client/gameplay/手机系统.ts', import.meta.url), 'utf8');
  assert.equal(手机源码.includes("取文本('手机.手机品牌')"), true);
  const html = readFileSync(new URL('../../index.html', import.meta.url), 'utf8');
  assert.equal(html.includes('data-i18n-aria="篮球.计分"'), true);
  assert.equal(html.includes('data-i18n-aria="篮球.蓄力"'), true);
});
