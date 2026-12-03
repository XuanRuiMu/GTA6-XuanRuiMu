import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { 街机投影, 街机图元, 街机场地宽, 街机场地高, 街机玩家起始y, 街机画布宽, 街机画布高 } from '../../client/ui/电子游戏界面.js';
import { 取文本 } from '../../client/locales/index.js';
import { 文本 as zh文本 } from '../../client/locales/zh-CN.js';
import { 文本 as en文本 } from '../../client/locales/en-US.js';

const 界面源码 = readFileSync(new URL('../../client/ui/电子游戏界面.ts', import.meta.url), 'utf8');
const 交互源码 = readFileSync(new URL('../../client/world/js/玩法交互.js', import.meta.url), 'utf8');
const 客户端源码 = readFileSync(new URL('../../client/gameplay/世界客户端.ts', import.meta.url), 'utf8');
const 协议源码 = readFileSync(new URL('../../shared/protocol/消息协议.ts', import.meta.url), 'utf8');

test('电子游戏界面_投影上下留边且场地按短边缩放', () => {
  const 视图 = 街机投影(街机画布宽, 街机画布高);
  assert.ok(视图.缩放 > 0);
  assert.ok(视图.缩放 * 街机场地宽 <= 街机画布宽 + 0.001);
  assert.ok(视图.缩放 * 街机场地高 <= 街机画布高 + 0.001);
  const 窄 = 街机投影(200, 街机画布高);
  assert.ok(窄.缩放 < 视图.缩放);
});

test('电子游戏界面_图元把场地坐标翻成屏幕坐标且底部是玩家', () => {
  const 视图 = 街机投影(街机画布宽, 街机画布高);
  const 图元 = 街机图元({
    场地id: '电子游戏-街机', 玩家x: 50, 命: 3, 分数: 120, 击落数: 6, 波次: 1, 总波数: 3,
    敌机: [{ x: 10, y: 100, 类型: '精英' }, { x: 90, y: 140, 类型: '杂兵' }],
    子弹: [{ x: 50, y: 20, 敌弹: false }, { x: 30, y: 60, 敌弹: true }],
    阶段: '进行中', 无敌: true, 剩余毫秒: 200_000
  }, 视图.缩放, 视图.偏移Y);
  assert.equal(图元.玩家.屏幕X, 50 * 视图.缩放);
  assert.equal(图元.玩家.屏幕Y, 视图.偏移Y + (街机场地高 - 街机玩家起始y) * 视图.缩放);
  assert.equal(图元.玩家.无敌, true);
  assert.equal(图元.敌机.length, 2);
  assert.equal(图元.敌机[0].精英, true);
  assert.ok(图元.敌机[0].屏幕Y > 图元.敌机[1].屏幕Y, '场地 y 越大屏幕越靠上');
  assert.equal(图元.子弹[1].敌弹, true);
  assert.ok(图元.进度 > 0 && 图元.进度 <= 1);
});

test('电子游戏界面_空快照也不崩且给出默认场位', () => {
  const 图元 = 街机图元(null, 6, 40);
  assert.equal(图元.玩家.屏幕X, (街机场地宽 / 2) * 6);
  assert.deepEqual(图元.敌机, []);
  assert.deepEqual(图元.子弹, []);
  assert.equal(图元.进度, 0);
});

test('电子游戏界面_接线_玩法交互按真实键位收发街机输入', () => {
  assert.ok(交互源码.includes("from '../../ui/电子游戏界面.js'"));
  assert.ok(交互源码.includes('new 电子游戏界面()'));
  assert.ok(交互源码.includes('play:arcade'));
  assert.ok(交互源码.includes("类型 === '电子游戏'"));
  assert.ok(交互源码.includes('this.电子游戏.按键按下'));
  assert.ok(交互源码.includes('this.电子游戏.按键松开'));
  assert.ok(交互源码.includes('this.电子游戏.发送输入()'));
});

test('电子游戏界面_接线_协议与客户端都能收发街机输入', () => {
  assert.ok(协议源码.includes("type: 'play:arcade'"));
  assert.ok(协议源码.includes('fire: data.fire'));
  assert.ok(客户端源码.includes('发送动作(动作: string'));
  assert.ok(界面源码.includes('街机输入间隔毫秒'));
  assert.ok(界面源码.includes('setPointerCapture'), '触屏按住也能操控');
});

test('电子游戏界面_文案_键位说明与状态键中英齐全', () => {
  const 键们 = [
    '玩法.电子游戏', '玩法.电子游戏.描述', '玩法.电子游戏.提示',
    '玩法状态.街机.分数', '玩法状态.街机.击落', '玩法状态.街机.波次', '玩法状态.街机.波次值',
    '玩法状态.街机.命', '玩法状态.街机.限时', '玩法状态.街机.最高分', '玩法状态.街机.操作',
    '玩法状态.街机.操作.移动', '玩法状态.街机.操作.开火', '玩法状态.街机.操作.结算', '玩法状态.街机.操作.放弃',
    '玩法状态.街机.进行中', '玩法状态.街机.通关', '玩法状态.街机.失败', '玩法状态.街机.超时'
  ];
  for (const 键 of 键们) {
    assert.notEqual((zh文本 as Record<string, string>)[键], 键, `缺中文 ${键}`);
    assert.notEqual((en文本 as Record<string, string>)[键], 键, `缺英文 ${键}`);
    assert.notEqual(取文本(键), 键);
  }
  assert.ok(zh文本['玩法状态.街机.波次值'].includes('{n}'));
  assert.ok(en文本['玩法状态.街机.波次值'].includes('{n}'));
});
