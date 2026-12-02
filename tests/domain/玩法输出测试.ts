import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { 任务领域, 自拟任务定义表 } from '../../shared/domain/任务领域.js';
import { 文本 } from '../../client/locales/zh-CN.js';
import { 取文本 } from '../../client/locales/index.js';

test('任务目录_自拟任务标题和描述都有最终翻译文本', () => {
  for (const definition of Object.values(自拟任务定义表)) {
    assert.notEqual(取文本(definition.titleKey), definition.titleKey);
    assert.notEqual(取文本(definition.descriptionKey), definition.descriptionKey);
    assert.ok(取文本(definition.titleKey).length > 0);
    assert.ok(取文本(definition.descriptionKey).length > 0);
  }
});

test('任务_完成当前任务后_列表不再重复显示已完成项', () => {
  const missions = new 任务领域();
  missions.接取('a', 'welcome-vice-city');
  missions.推进('a'); missions.推进('a');
  assert.equal(missions.列表('a').some(item => item.id === 'welcome-vice-city'), false);
  assert.ok(missions.列表('a').some(item => item.id === 'ocean-drive-run'));
});

test('本地化_关键界面不暴露资源键', () => {
  assert.equal(取文本('手机.木兰纪元'), 'MuLanJiYuan');
  assert.equal(取文本('任务.欢迎来到罪恶都市'), '欢迎来到罪恶都市');
  assert.equal(文本['商店.手枪'], '手枪');
  const source = readFileSync(new URL('../../client/gameplay/手机系统.ts', import.meta.url), 'utf8');
  assert.equal(source.includes('Snapmatic'), false);
});
