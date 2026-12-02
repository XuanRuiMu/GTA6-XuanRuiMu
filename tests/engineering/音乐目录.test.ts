import { test } from 'node:test';
import assert from 'node:assert/strict';
import { 音乐目录 } from '../../client/audio/音乐目录.js';
import { 取文本 } from '../../client/locales/index.js';

test('音乐目录_三首目标曲目保留真实名称且缺失不伪造路径', () => {
  assert.equal(音乐目录.length, 3);
  assert.deepEqual(音乐目录.map(曲目 => 曲目.id), ['terran-up-the-night', 'wings-of-liberty', 'a-siege-of-worlds']);
  for (const 曲目 of 音乐目录) {
    assert.equal(曲目.status, 'missing');
    assert.equal(曲目.path, null);
    assert.equal(曲目.sha256, null);
    assert.notEqual(取文本(曲目.titleKey), 曲目.titleKey);
  }
});

test('音乐状态_缺失文案来自翻译文件', () => {
  assert.notEqual(取文本('音乐.missing'), '音乐.missing');
  assert.notEqual(取文本('音乐.ready'), '音乐.ready');
  assert.notEqual(取文本('音乐.error'), '音乐.error');
});
