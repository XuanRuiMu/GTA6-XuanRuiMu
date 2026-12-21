import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  判定部位, 施加损伤, 触发项, 操控修正, 汇总损伤, 空车况, 损伤阈值,
  部件读数, 快照损伤块, 由快照损伤, 由服务端损伤, 车况音效, 车况等级, 车况汇总
} from '../../client/world/js/车辆损伤.js';

test('部位判定_法线主方向决定前脸侧面车尾', () => {
  assert.equal(判定部位(1, 0.2, false), '前');
  assert.equal(判定部位(-1, 0.2, false), '后');
  assert.equal(判定部位(0.2, 1, false), '左');
  assert.equal(判定部位(0.2, -1, false), '右');
  assert.equal(判定部位(1, 0, true), '顶');
  assert.equal(判定部位(1, 0, false, 0.8), '顶');
});

test('部位伤害_按部位独立累加_不串区', () => {
  const 前撞 = 施加损伤({ ...空车况 }, '前', 10);
  assert.ok(前撞.前 > 0);
  assert.equal(前撞.左, 0);
  assert.equal(前撞.后, 0);
  const 侧撞 = 施加损伤(前撞, '左', 10);
  assert.equal(侧撞.前, 前撞.前);
  assert.ok(侧撞.左 > 0);
});

test('部位伤害_零与非法冲击不改变车况', () => {
  assert.deepEqual(施加损伤({ ...空车况 }, '前', 0), { ...空车况 });
  assert.deepEqual(施加损伤({ ...空车况 }, '前', Number.NaN), { ...空车况 });
});

test('部位伤害_单部位封顶一百', () => {
  let 车况 = { ...空车况 };
  for (let 次 = 0; 次 < 40; 次++) 车况 = 施加损伤(车况, '前', 60);
  assert.equal(车况.前, 100);
});

test('触发项_前脸到阈值先玻璃后保险杠再引擎盖', () => {
  const 一 = 施加损伤({ ...空车况 }, '前', 6);
  assert.deepEqual(触发项(一), ['玻璃']);
  const 二 = 施加损伤(一, '前', 6);
  assert.ok(触发项(二).includes('保险杠'));
  const 三 = 施加损伤(施加损伤(二, '前', 6), '前', 6);
  assert.ok(触发项(三).includes('引擎盖'));
});

test('触发项_侧面到阈值触发车门与轮胎', () => {
  let 车况 = { ...空车况 };
  车况 = 施加损伤(车况, '左', 8);
  assert.ok(触发项(车况).includes('玻璃'));
  车况 = 施加损伤(车况, '左', 8);
  assert.ok(触发项(车况).includes('车门'));
  assert.equal(车况.轮胎爆, true);
  assert.ok(触发项(车况).includes('轮胎'));
});

test('触发项_连续前脸撞击最终触发引擎受损', () => {
  let 车况 = { ...空车况 };
  for (let 次 = 0; 次 < 6; 次++) 车况 = 施加损伤(车况, '前', 10);
  assert.equal(车况.引擎受损, true);
  assert.ok(触发项(车况).includes('引擎'));
});

test('操控修正_爆胎产生偏航并限速', () => {
  const 无伤 = 操控修正({ ...空车况 });
  assert.equal(无伤.偏航, 0);
  assert.equal(无伤.速度上限比例, 1);
  const 爆胎 = 操控修正({ ...空车况, 左: 60, 轮胎爆: true });
  assert.ok(爆胎.偏航 < 0);
  assert.ok(爆胎.速度上限比例 < 1);
  const 爆右 = 操控修正({ ...空车况, 右: 60, 轮胎爆: true });
  assert.ok(爆右.偏航 > 0);
});

test('操控修正_引擎受损掉速明显且不低于下限', () => {
  const 引擎 = 操控修正({ ...空车况, 前: 70, 引擎受损: true });
  assert.ok(引擎.速度上限比例 <= 0.6);
  const 全损 = 操控修正({ 前: 100, 后: 100, 左: 100, 右: 100, 顶: 100, 轮胎爆: true, 引擎受损: true });
  assert.ok(全损.速度上限比例 >= 0.35);
  assert.equal(汇总损伤({ 前: 100, 后: 100, 左: 100, 右: 100, 顶: 100, 轮胎爆: true, 引擎受损: true }), 500);
});

test('损伤阈值表_顺序合理_玻璃最易触发引擎最难', () => {
  const 值 = Object.values(损伤阈值);
  assert.equal(损伤阈值.玻璃 < 损伤阈值.保险杠, true);
  assert.equal(损伤阈值.保险杠 < 损伤阈值.车门, true);
  assert.equal(损伤阈值.车门 < 损伤阈值.引擎, true);
  assert.ok(值.every(数 => 数 > 0 && 数 <= 100));
});

test('部件_五区确定性推导出车身轮胎发动机玻璃', () => {
  const 车况 = 施加损伤(施加损伤({ ...空车况 }, '前', 10), '左', 10);
  assert.deepEqual(部件读数(车况), { 车身: 13.6, 轮胎: 34, 发动机: 34, 玻璃: 34 });
  const 干净 = 部件读数(空车况);
  assert.deepEqual(干净, { 车身: 0, 轮胎: 0, 发动机: 0, 玻璃: 0 });
});

test('部件_快照块与快照损伤往返一致', () => {
  let 车况 = { ...空车况 };
  for (let 次 = 0; 次 < 3; 次++) 车况 = 施加损伤(车况, '前', 9);
  const 块 = 快照损伤块(车况) as Record<string, number>;
  assert.deepEqual(Object.keys(块).sort(), ['前', '右', '后', '左', '顶'].sort());
  assert.ok(Object.values(块).every((数: number) => 数 >= 0 && 数 <= 100));
  assert.ok(块.前 > 0);
  const 回 = 由快照损伤(块);
  assert.deepEqual(部件读数(回), 部件读数(车况));
  assert.deepEqual(部件读数(由服务端损伤({ 前: 块.前 / 100 })), 部件读数(回));
});

test('部件_轮胎磨损先降抓地_到阈值才爆胎偏航', () => {
  const 磨损 = 操控修正(施加损伤({ ...空车况 }, '左', 4));
  assert.equal(磨损.偏航, 0);
  assert.ok(磨损.抓地比例 < 1);
  assert.ok(磨损.抓地比例 > 0.9);
  const 爆胎 = 操控修正(施加损伤({ ...空车况 }, '左', 15));
  assert.ok(爆胎.偏航 < 0);
  assert.ok(爆胎.抓地比例 < 0.8);
  assert.ok(爆胎.制动比例 < 1);
});

test('部件_发动机重度掉速_车身重度压极速与加速', () => {
  const 轻度 = 操控修正(施加损伤({ ...空车况 }, '前', 9));
  assert.ok(轻度.速度上限比例 < 1);
  assert.ok(轻度.速度上限比例 > 0.8);
  let 重 = { ...空车况 };
  for (let 次 = 0; 次 < 4; 次++) 重 = 施加损伤(重, '前', 12);
  const 修正 = 操控修正(重);
  assert.ok(修正.速度上限比例 <= 0.55);
  assert.ok(修正.加速度比例 <= 0.6);
  assert.ok(修正.速度上限比例 >= 0.35);
});

test('部件_音效档随部件读数分级', () => {
  const 干净 = 车况音效(空车况);
  assert.deepEqual(干净, { 发动机闷度: 0, 风噪: 0, 胎噪: 0, 玻璃碎: false, 爆胎: false });
  let 撞 = { ...空车况 };
  for (let 次 = 0; 次 < 2; 次++) 撞 = 施加损伤(撞, '左', 8);
  const 损 = 车况音效(撞);
  assert.equal(损.爆胎, true);
  assert.ok(损.胎噪 > 0.4);
  assert.ok(损.玻璃碎);
  assert.equal(车况等级(撞), '重损');
  assert.ok(车况汇总(撞) > 0);
});
