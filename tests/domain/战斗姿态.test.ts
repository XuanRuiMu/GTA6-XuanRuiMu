import { test } from 'node:test';
import assert from 'node:assert/strict';
import { 取战斗姿态, 战斗姿态字段, 空战斗姿态 } from '../../client/world/js/战斗姿态.js';

function 自身(覆盖 = {}) {
  return {
    weapon: 'pistol',
    weapons: { pistol: { magazine: 12, reserve: 60 } },
    姿态: { 蹲伏: false, 瞄准: false, 掩体: null },
    position: { x: 0, y: 0, z: 0 },
    ...覆盖
  };
}

test('战斗姿态契约_八个字段与队长给定的名字和顺序一致', () => {
  assert.deepEqual([...战斗姿态字段], ['正在瞄准', '正在开枪', '正在换弹', '在掩体', '掩体高度类型', '瞄准俯仰角', '持枪类型', '当前武器后坐力进度']);
  assert.deepEqual(Object.keys(空战斗姿态), [...战斗姿态字段]);
});

test('战斗姿态契约_瞄准与开枪跟着输入走', () => {
  const 瞄准 = 取战斗姿态({ self: 自身({ 姿态: { 瞄准: true } }), 现在: 1000 });
  assert.equal(瞄准.正在瞄准, true);
  assert.equal(瞄准.正在开枪, false);
  assert.equal(取战斗姿态({ self: 自身(), 现在: 1000, 开枪中: true }).正在开枪, true);
});

test('战斗姿态契约_换弹期间置位且结束时间过后自动落下', () => {
  assert.equal(取战斗姿态({ self: 自身({ reloadUntil: 2000 }), 现在: 1500 }).正在换弹, true);
  assert.equal(取战斗姿态({ self: 自身({ reloadUntil: 2000 }), 现在: 2000 }).正在换弹, false);
  assert.equal(取战斗姿态({ self: 自身({ reloadUntil: 0 }), 现在: 1500 }).正在换弹, false);
});

test('战斗姿态契约_快照带掩体时给出高低掩体类型', () => {
  const 高 = 取战斗姿态({ self: 自身({ 姿态: { 掩体: { 高度: '高' } } }), 现在: 1000 });
  assert.equal(高.在掩体, true);
  assert.equal(高.掩体高度类型, '高');
  const 低 = 取战斗姿态({ self: 自身({ 姿态: { 掩体: { 高度: '低' } } }), 现在: 1000 });
  assert.equal(低.掩体高度类型, '低');
  assert.equal(取战斗姿态({ self: 自身(), 现在: 1000 }).在掩体, false);
});

test('战斗姿态契约_持枪类型按武器归类且空手为无', () => {
  assert.equal(取战斗姿态({ self: 自身(), 现在: 1000 }).持枪类型, '手枪');
  assert.equal(取战斗姿态({ self: 自身({ weapon: 'shotgun' }), 现在: 1000 }).持枪类型, '霰弹枪');
  assert.equal(取战斗姿态({ self: 自身({ weapon: 'rifle' }), 现在: 1000 }).持枪类型, '步枪');
  assert.equal(取战斗姿态({ self: 自身({ weapon: 'fists' }), 现在: 1000 }).持枪类型, '无');
  assert.equal(取战斗姿态({ self: 自身({ weapon: '不存在的枪' }), 现在: 1000 }).持枪类型, '无');
});

test('战斗姿态契约_俯仰角与后坐力都夹在约定区间内', () => {
  assert.equal(取战斗姿态({ self: 自身(), 现在: 1000, 仰角: 8 }).瞄准俯仰角, 1);
  assert.equal(取战斗姿态({ self: 自身(), 现在: 1000, 仰角: -8 }).瞄准俯仰角, -1);
  const 刚开火 = 取战斗姿态({ self: 自身(), 现在: 1000, 上次开火: 1000 });
  assert.equal(刚开火.当前武器后坐力进度, 1);
  assert.ok(取战斗姿态({ self: 自身(), 现在: 1000, 上次开火: 990 }).当前武器后坐力进度 < 1);
  assert.equal(取战斗姿态({ self: 自身(), 现在: 1000, 上次开火: 0 }).当前武器后坐力进度, 0);
  const 空弹 = 取战斗姿态({ self: 自身({ weapons: { pistol: { magazine: 0 } } }), 现在: 1000, 上次开火: 990 });
  assert.equal(空弹.当前武器后坐力进度, 0);
});

test('战斗姿态契约_没有任何输入时返回空姿态而不是报错', () => {
  assert.deepEqual({ ...取战斗姿态() }, { ...空战斗姿态 });
  assert.deepEqual({ ...取战斗姿态({ self: null }) }, { ...空战斗姿态 });
});
