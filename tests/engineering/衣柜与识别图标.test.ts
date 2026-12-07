import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { 服装预设表, 归一服装, 换装有效, 服装存储键, 衣柜按键, 换装事件 } from '../../client/ui/衣柜界面.js';
import { 识别标题键, 识别类别表 } from '../../shared/domain/通缉领域.js';
import { 识别图标尺寸, 识别图标定义 } from '../../client/ui/通缉识别图标.js';
import { 文本 as 中文表 } from '../../client/locales/zh-CN.js';
import { 文本 as 英文表 } from '../../client/locales/en-US.js';

const 中文: Record<string, string> = 中文表;
const 英文: Record<string, string> = 英文表;

const 项目根 = fileURLToPath(new URL('../../', import.meta.url));

test('衣柜_预设数量在最小可玩范围内且编号唯一', () => {
  assert.ok(服装预设表.length >= 3 && 服装预设表.length <= 5);
  assert.equal(new Set(服装预设表.map(项 => 项.编号)).size, 服装预设表.length);
  assert.equal(服装预设表[0]!.编号, '街头');
});

test('衣柜_未知预设回落到第一套且换装只在变化时算有效', () => {
  assert.equal(归一服装('不存在'), 服装预设表[0]!.编号);
  assert.equal(归一服装(null), 服装预设表[0]!.编号);
  assert.equal(归一服装('伪装'), '伪装');
  assert.equal(换装有效('街头', '伪装'), true);
  assert.equal(换装有效('伪装', '伪装'), false);
  assert.equal(换装有效('乱码', '街头'), false);
  assert.equal(衣柜按键, 'KeyL');
  assert.equal(服装存储键.startsWith('leonida.'), true);
  assert.equal(换装事件, 'leonida:换装');
});

test('衣柜_预设与识别的所有可见文本都在中英翻译表里', () => {
  for (const 预设 of 服装预设表) {
    assert.ok(中文[预设.名称键], 预设.名称键);
    assert.ok(英文[预设.名称键], 预设.名称键);
    assert.ok(中文[预设.描述键], 预设.描述键);
    assert.ok(英文[预设.描述键], 预设.描述键);
  }
  for (const 键 of ['衣柜.标题', '衣柜.关闭', 'HUD.资产.银行', 'HUD.资产.现金', '银行.口袋上限', '取款机.口袋已满', '取款机.口袋不足']) {
    assert.ok(中文[键], 键);
    assert.ok(英文[键], 键);
  }
  for (const 类别 of 识别类别表) {
    assert.ok(中文[识别标题键[类别]], 识别标题键[类别]);
    assert.ok(英文[识别标题键[类别]], 识别标题键[类别]);
  }
});

test('识别图标_六类齐全且按官方25px渲染', () => {
  assert.equal(识别图标尺寸, 25);
  for (const 类别 of 识别类别表) {
    const 定义 = 识别图标定义[类别];
    assert.ok(定义, 类别);
    assert.ok(定义.描边.length + 定义.填充.length > 0, 类别);
  }
});

test('识别图标_HUD样式含星下图标与双行金钱且旧金钱行隐藏', () => {
  const css = readFileSync(`${项目根}client/ui/实机HUD.css`, 'utf8').replace(/\r\n/g, '\n');
  assert.ok(css.includes('.wanted-heat {'));
  assert.ok(css.includes('.wanted-heat.hidden { display: none; }'));
  assert.ok(css.includes('.wanted-heat-icon { width: 25px; height: 25px;'));
  assert.ok(css.includes('.hud-asset-bank'));
  assert.ok(css.includes('.hud-asset-cash'));
  assert.ok(css.includes('#hud-money { display: none; }'));
  assert.ok(css.includes('.wardrobe-panel'));
});
