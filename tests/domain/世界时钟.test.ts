import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  一天真实秒数,
  一天游戏分钟,
  每分钟真实秒数,
  推进游戏分钟,
  归一游戏分钟,
  游戏时钟时分,
  格式化游戏时钟,
  游戏时钟时段,
  时段对应预设,
  取预设起始分钟,
  一天推进秒数
} from '../../shared/domain/世界时钟.js';

test('世界时钟_一天144游戏分钟等于8640真实秒', () => {
  assert.equal(一天真实秒数, 8640);
  assert.equal(一天游戏分钟, 1440);
  assert.equal(每分钟真实秒数, 6);
});

test('世界时钟_从00:00推进8640秒回到00:00', () => {
  let 分钟 = 0;
  const 步长 = 1 / 60;
  let 累计秒 = 0;
  for (let 帧 = 0; 帧 < 8640 * 60; 帧 += 1) {
    分钟 = 推进游戏分钟(分钟, 步长);
    累计秒 += 步长;
  }
  assert.ok(Math.abs(累计秒 - 8640) < 1e-6);
  const 归一 = 归一游戏分钟(分钟);
  assert.ok(归一 < 1e-3 || 归一 > 一天游戏分钟 - 1e-3, '满一天应回到 00:00');
});

test('世界时钟_8640秒正好推进1440游戏分钟', () => {
  assert.equal(推进游戏分钟(0, 3600), 600);
  assert.equal(推进游戏分钟(0, 一天真实秒数), 0);
  assert.equal(归一游戏分钟(1500), 60);
  assert.equal(归一游戏分钟(-60), 1380);
});

test('世界时钟_时分格式化补零', () => {
  assert.deepEqual(游戏时钟时分(0), { 时: 0, 分: 0 });
  assert.deepEqual(游戏时钟时分(5 * 60 + 7), { 时: 5, 分: 7 });
  assert.equal(格式化游戏时钟(17 * 60 + 30), '17:30');
  assert.equal(格式化游戏时钟(0), '00:00');
  assert.equal(格式化游戏时钟(1439), '23:59');
});

test('世界时钟_时段边界与预设映射', () => {
  assert.equal(游戏时钟时段(0), '深夜');
  assert.equal(游戏时钟时段(4 * 60 + 59), '深夜');
  assert.equal(游戏时钟时段(5 * 60), '黎明');
  assert.equal(游戏时钟时段(7 * 60 + 59), '黎明');
  assert.equal(游戏时钟时段(8 * 60), '白天');
  assert.equal(游戏时钟时段(16 * 60 + 59), '白天');
  assert.equal(游戏时钟时段(17 * 60), '黄昏');
  assert.equal(游戏时钟时段(19 * 60 + 59), '黄昏');
  assert.equal(游戏时钟时段(20 * 60), '夜晚');
  assert.equal(游戏时钟时段(23 * 60 + 59), '夜晚');
  assert.equal(时段对应预设['白天'], 'midday');
  assert.equal(时段对应预设['黄昏'], 'golden');
  assert.equal(时段对应预设['黎明'], 'twilight');
  assert.equal(时段对应预设['夜晚'], 'midnight');
  assert.equal(时段对应预设['深夜'], 'midnight');
});

test('世界时钟_每个预设起始分钟映射回自身时段', () => {
  for (const 预设 of ['midnight', 'twilight', 'midday', 'golden'] as const) {
    const 分钟 = 取预设起始分钟(预设);
    assert.equal(时段对应预设[游戏时钟时段(分钟)], 预设, `${预设} 起始分钟应落在对应时段`);
  }
  assert.equal(取预设起始分钟('未知'), 取预设起始分钟('golden'));
});

test('世界时钟_一天推进秒数按剩余游戏分钟折算', () => {
  assert.equal(一天推进秒数(0), 一天真实秒数);
  assert.equal(一天推进秒数(720), 一天真实秒数 / 2);
});

test('世界时钟_主入口按真实秒推进且暂停与手机时钟同源', () => {
  const 主入口 = readFileSync(new URL('../../client/world/js/主入口.js', import.meta.url), 'utf8');
  assert.ok(主入口.includes('推进游戏分钟'), '主入口需按真实秒推进游戏分钟');
  assert.ok(主入口.includes('__leonidaGameMinute'), '游戏分钟写回全局供存档与界面读取');
  assert.ok(主入口.includes('游戏时钟时段') && 主入口.includes('selectTime'), '时段变化需切换光照预设');
  const 暂停 = readFileSync(new URL('../../client/ui/暂停菜单.ts', import.meta.url), 'utf8');
  assert.ok(暂停.includes('shared/domain/世界时钟.js') && 暂停.includes('游戏时钟时分'), '暂停时钟走世界时钟');
  const 手机 = readFileSync(new URL('../../client/gameplay/手机系统.ts', import.meta.url), 'utf8');
  assert.ok(手机.includes('格式化游戏时钟'), '手机状态栏时钟走世界时钟');
});
