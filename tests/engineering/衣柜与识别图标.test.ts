import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { 读取服装存档, 写入服装存档, 读取当前服装, 服装存储键, 衣柜按键列表, 换装事件 } from '../../client/ui/衣柜界面.js';
import { 服装部位表, 服装物品表, 按部位列服装, 服装默认编号 } from '../../shared/domain/服装表.js';
import {
  默认服装存档,
  规范化服装存档,
  换装,
  保存套装,
  应用套装,
  服装签名,
  自定义套装槽数
} from '../../shared/domain/服装领域.js';
import { 识别标题键, 识别类别表 } from '../../shared/domain/通缉领域.js';
import { 识别图标尺寸, 识别图标定义 } from '../../client/ui/通缉识别图标.js';
import { 文本 as 中文表 } from '../../client/locales/zh-CN.js';
import { 文本 as 英文表 } from '../../client/locales/en-US.js';

const 中文: Record<string, string> = 中文表;
const 英文: Record<string, string> = 英文表;

const 项目根 = fileURLToPath(new URL('../../', import.meta.url));

test('服装_五部位齐全且每部位至少四件且编号唯一', () => {
  assert.deepEqual([...服装部位表], ['上衣', '裤子', '鞋', '外套', '配饰']);
  assert.equal(new Set(服装物品表.map(项 => 项.编号)).size, 服装物品表.length);
  for (const 部位 of 服装部位表) {
    assert.ok(按部位列服装(部位).length >= 4, `${部位} 至少四件`);
    assert.ok(按部位列服装(部位).some(项 => 项.编号 === 服装默认编号[部位]), `${部位} 默认件必须在表内`);
  }
});

test('服装_换装写入当前且未知或无归属编号不生效', () => {
  const 起始 = 默认服装存档();
  const 目标 = 按部位列服装('上衣').find(项 => 项.编号 !== 起始.当前.上衣)!;
  const 换后 = 换装(起始, '上衣', 目标.编号);
  assert.equal(换后.当前.上衣, 目标.编号);
  assert.notEqual(服装签名(换后), 服装签名(起始));
  assert.equal(换装(起始, '上衣', '不存在').当前.上衣, 起始.当前.上衣);
  assert.equal(换装(起始, '上衣', '裤子.牛仔裤').当前.上衣, 起始.当前.上衣);
});

test('服装_自定义四槽保存与应用可还原整套', () => {
  assert.equal(自定义套装槽数, 4);
  const 起始 = 默认服装存档();
  const 改后 = 换装(起始, '鞋', 按部位列服装('鞋').find(项 => 项.编号 !== 起始.当前.鞋)!.编号);
  const 存入 = 保存套装(改后, 1);
  assert.ok(存入.套装[1]);
  assert.equal(存入.套装[1]!.鞋, 改后.当前.鞋);
  const 还原 = 应用套装(存入, 1);
  assert.equal(服装签名(还原), 服装签名(改后));
  assert.equal(服装签名(应用套装(存入, 0)), 服装签名(存入), '空槽应用不改变当前');
});

test('服装_规范化回落默认且界面读取同源且存档键与事件稳定', () => {
  assert.deepEqual(规范化服装存档(null), 默认服装存档());
  assert.deepEqual(读取服装存档(), 默认服装存档());
  assert.equal(读取当前服装(), 服装签名(默认服装存档()));
  assert.equal(写入服装存档({ 当前: { 上衣: '上衣.衬衫' } }).当前.上衣, '上衣.衬衫');
  assert.ok(服装存储键.startsWith('leonida.'));
  assert.deepEqual([...衣柜按键列表()], ['Digit0']);
  assert.equal(换装事件, 'leonida:换装');
});

test('服装与识别_所有可见文本都在中英翻译表里', () => {
  for (const 物品 of 服装物品表) {
    assert.ok(中文[物品.名称键], 物品.名称键);
    assert.ok(英文[物品.名称键], 物品.名称键);
  }
  for (const 部位 of 服装部位表) {
    assert.ok(中文[`服装.部位.${部位}`], 部位);
    assert.ok(英文[`服装.部位.${部位}`], 部位);
  }
  for (const 键 of ['衣柜.标题', '衣柜.关闭', '衣柜.当前', '衣柜.自定义套装', '衣柜.槽位', '衣柜.空槽', '衣柜.保存', '衣柜.应用', 'HUD.资产.银行', 'HUD.资产.现金', '银行.口袋上限', '取款机.口袋已满', '取款机.口袋不足']) {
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

test('识别图标_HUD样式含星下图标与双行金钱且衣柜分区样式在', () => {
  const css = readFileSync(`${项目根}client/ui/实机HUD.css`, 'utf8').replace(/\r\n/g, '\n');
  assert.ok(css.includes('.wanted-heat {'));
  assert.ok(css.includes('.wanted-heat.hidden { display: none; }'));
  assert.ok(css.includes('.wanted-heat-icon { width: 25px; height: 25px;'));
  assert.ok(css.includes('.hud-asset-bank'));
  assert.ok(css.includes('.hud-asset-cash'));
  assert.ok(css.includes('#hud-money { display: none; }'));
  assert.ok(css.includes('.wardrobe-panel'));
  assert.ok(css.includes('.wardrobe-tabs'));
  assert.ok(css.includes('.wardrobe-slots'));
});
