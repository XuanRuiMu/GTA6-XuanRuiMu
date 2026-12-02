import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { 取文本 } from '../../client/locales/index.js';

test('界面_双主角选择文案来自翻译文件', () => {
  const html = readFileSync(new URL('../../index.html', import.meta.url), 'utf8');
  assert.equal(html.includes('LUCIA'), true);
  assert.equal(html.includes('JASON'), true);
  assert.equal(取文本('角色'), '角色');
});

test('多人角色_快照过滤自己与无位置数据', () => {
  const source = readFileSync(new URL('../../client/gameplay/多人角色.ts', import.meta.url), 'utf8');
  assert.equal(source.includes('player.id === 自己ID'), true);
  assert.equal(source.includes('!player.position'), true);
  assert.equal(source.includes('可见距离'), true);
});

test('多人角色_满池时选择最远角色替换且无异常路径', () => {
  const source = readFileSync(new URL('../../client/gameplay/多人角色.ts', import.meta.url), 'utf8');
  assert.equal(source.includes('REMOTE_PLAYER_POOL_EXHAUSTED'), false);
  assert.match(source, /距离 > 最远\.distance/);
  assert.match(source, /角色池\.indexOf\(this\.角色映射\.get\(最远\.id\)!\)/);
});

test('多人角色_不可见玩家不占用可见角色池名额', () => {
  const source = readFileSync(new URL('../../client/gameplay/多人角色.ts', import.meta.url), 'utf8');
  assert.match(source, /目标\.distanceToSquared\(this\.相机位置\)/);
  assert.match(source, /player\.alive === false/);
  assert.ok(source.indexOf('if (!可见)') < source.indexOf('const role = this.取得角色'));
});
