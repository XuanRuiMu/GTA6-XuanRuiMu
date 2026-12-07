import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  轮盘参数, 槽位角度, 角度弧度, 角度转槽位, 指针角度度, 方向转槽位, 跨页签方向, 应取消选择, 触屏越过阈值,
  页签偏移, 页签槽位, 槽位可选, 应置灰, 槽位弹药显示, 槽位方位坐标, 弹簧缩放, 轮盘槽位表, 轮盘页签表
} from '../../shared/domain/轮盘几何.js';

const 近似 = (实际: number, 期望: number, 容差 = 1e-9) => assert.ok(Math.abs(实际 - 期望) <= 容差, `${实际} 应接近 ${期望}`);

test('轮盘_八格角度均分每格四十五度', () => {
  assert.equal(轮盘参数.槽位数, 8);
  for (let 索引 = 0; 索引 < 8; 索引++) assert.equal(槽位角度(索引), 索引 * 45);
  assert.equal(槽位角度(8), 0);
  assert.equal(槽位角度(9), 45);
  近似(角度弧度(0), -Math.PI / 2);
  近似(角度弧度(2), 0);
  近似(角度弧度(4), Math.PI / 2);
});

test('轮盘_八格标准布局每页都是八格', () => {
  assert.deepEqual([...轮盘页签表], ['武器', '投掷物']);
  assert.equal(页签槽位('武器').length, 8);
  assert.equal(页签槽位('投掷物').length, 8);
  assert.equal(轮盘槽位表.武器[0], 'fists');
  assert.equal(轮盘槽位表.武器[1], 'pistol');
  assert.equal(轮盘槽位表.投掷物[0], 'grenade');
  assert.equal(轮盘槽位表.武器[6], null);
  assert.deepEqual(页签槽位('武器').map(项 => 项.角度度), [0, 45, 90, 135, 180, 225, 270, 315]);
});

test('轮盘_角度到槽位在标准角度与零点一度边界都正确', () => {
  for (let 索引 = 0; 索引 < 8; 索引++) assert.equal(角度转槽位(索引 * 45), 索引);
  assert.equal(角度转槽位(0.1), 0);
  assert.equal(角度转槽位(359.9), 0);
  assert.equal(角度转槽位(22.4), 0);
  assert.equal(角度转槽位(22.6), 1);
  assert.equal(角度转槽位(44.9), 1);
  assert.equal(角度转槽位(45.1), 1);
  assert.equal(角度转槽位(67.4), 1);
  assert.equal(角度转槽位(67.6), 2);
  assert.equal(角度转槽位(314.9), 7);
  assert.equal(角度转槽位(-0.1), 0);
  assert.equal(角度转槽位(Number.NaN), -1);
});

test('轮盘_指针方向映射到八个方位', () => {
  assert.equal(方向转槽位({ 横: 0, 纵: -0.6 }, 1), 0);
  assert.equal(方向转槽位({ 横: 0.6, 纵: -0.6 }, 1), 1);
  assert.equal(方向转槽位({ 横: 0.6, 纵: 0 }, 1), 2);
  assert.equal(方向转槽位({ 横: 0.6, 纵: 0.6 }, 1), 3);
  assert.equal(方向转槽位({ 横: 0, 纵: 0.6 }, 1), 4);
  assert.equal(方向转槽位({ 横: -0.6, 纵: 0.6 }, 1), 5);
  assert.equal(方向转槽位({ 横: -0.6, 纵: 0 }, 1), 6);
  assert.equal(方向转槽位({ 横: -0.6, 纵: -0.6 }, 1), 7);
  近似(指针角度度({ 横: 0, 纵: -1 }), 0);
  近似(指针角度度({ 横: 1, 纵: 0 }), 90);
  近似(指针角度度({ 横: 0, 纵: 1 }), 180);
  近似(指针角度度({ 横: -1, 纵: 0 }), 270);
});

test('轮盘_死区内不切换槽位', () => {
  assert.equal(方向转槽位({ 横: 0.1, 纵: 0.05 }, 1), null);
  assert.equal(方向转槽位({ 横: 0.17, 纵: 0 }, 1), null);
  assert.equal(方向转槽位({ 横: 0.19, 纵: 0 }, 1), 2);
  assert.equal(方向转槽位({ 横: 0.5, 纵: 0 }, 0), null);
});

test('轮盘_跨页签方向只看横向占比并双向判定', () => {
  assert.equal(跨页签方向({ 横: 0.9, 纵: 0.05 }, 1), 1);
  assert.equal(跨页签方向({ 横: -0.9, 纵: 0.05 }, 1), -1);
  assert.equal(跨页签方向({ 横: 0.5, 纵: 0.9 }, 1), null);
  assert.equal(跨页签方向({ 横: 0.2, 纵: 0.05 }, 1), null);
  assert.equal(页签偏移('武器', 1), '投掷物');
  assert.equal(页签偏移('投掷物', 1), '武器');
  assert.equal(页签偏移('武器', -1), '投掷物');
});

test('轮盘_未拥有槽位置灰且不可选', () => {
  const 拥有 = { fists: true, pistol: true, grenade: false };
  assert.equal(槽位可选('武器', 0, 拥有), true);
  assert.equal(槽位可选('武器', 1, 拥有), true);
  assert.equal(槽位可选('武器', 2, 拥有), false);
  assert.equal(应置灰('武器', 2, 拥有), true);
  assert.equal(槽位可选('投掷物', 0, 拥有), false);
  assert.equal(槽位可选('武器', 6, 拥有), false);
  assert.equal(槽位可选('武器', 99, 拥有), false);
  assert.equal(槽位可选('武器', -1, 拥有), false);
});

test('轮盘_弹药数字按槽位给弹匣与备弹', () => {
  const 数据 = { pistol: { magazine: 5, reserve: 30 }, fists: {} };
  assert.deepEqual(槽位弹药显示('武器', 1, 数据), { 主: '5', 副: '/ 30', 显示: true });
  assert.equal(槽位弹药显示('武器', 0, 数据).显示, false);
  assert.equal(槽位弹药显示('武器', 6, 数据).显示, false);
  assert.equal(槽位弹药显示('武器', 2, 数据).显示, false);
  assert.deepEqual(槽位弹药显示('武器', 3, { shotgun: { magazine: 6, reserve: 0 } }), { 主: '6', 副: '/ 0', 显示: true });
});

test('轮盘_触屏拖拽阈值与边缘取消阈值', () => {
  assert.equal(触屏越过阈值({ 横: 0.1, 纵: 0 }, 1), false);
  assert.equal(触屏越过阈值({ 横: 0.25, 纵: 0 }, 1), true);
  assert.equal(应取消选择({ 横: 1.0, 纵: 0 }, 1), false);
  assert.equal(应取消选择({ 横: 1.2, 纵: 0 }, 1), true);
  assert.equal(应取消选择({ 横: 1.2, 纵: 0 }, 0), false);
});

test('轮盘_方位坐标与弹簧曲线落在预期区间', () => {
  const 上 = 槽位方位坐标(0, 100);
  近似(上.横, 0, 1e-9);
  近似(上.纵, -100, 1e-9);
  const 右 = 槽位方位坐标(2, 100);
  近似(右.横, 100, 1e-9);
  近似(右.纵, 0, 1e-9);
  近似(弹簧缩放(0), 0.88);
  近似(弹簧缩放(1), 1);
  assert.ok(弹簧缩放(0.5) > 0.88);
  assert.equal(弹簧缩放(Number.NaN), 1);
});
