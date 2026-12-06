import { test } from 'node:test';
import assert from 'node:assert/strict';
import { 空物品栏, 加入物品, 取出物品, 拆分物品, 合并物品, 还原物品栏, 规范化物品栏, 取数量, 已用格, 总件数, 槽位物品, 物品栏参数, 物品栏快照 } from '../../shared/domain/物品栏.js';

function 装(items: Array<[string, number]>) {
  let 栏 = 空物品栏();
  for (const [id, 数] of items) {
    const 结果 = 加入物品(栏, id, 数);
    assert.ok(结果.ok, `${id} ×${数}`);
    if (结果.ok) 栏 = 结果.栏;
  }
  return 栏;
}

test('拆分_拆出数量进入下一格并保序', () => {
  const 栏 = 装([['food', 9]]);
  const 结果 = 拆分物品(栏, 'food', 0, 4);
  assert.ok(结果.ok);
  if (!结果.ok) return;
  assert.deepEqual(结果.栏.槽, [{ 物品id: 'food', 数量: 5 }, { 物品id: 'food', 数量: 4 }]);
  assert.equal(总件数(结果.栏), 9);
  assert.equal(结果.栏.修订, 栏.修订 + 1);
});

test('拆分_拒绝超量非法槽位与满格', () => {
  const 栏 = 装([['food', 4]]);
  assert.equal(拆分物品(栏, 'food', 0, 4).ok, false);
  assert.equal(拆分物品(栏, 'food', 0, 0).ok, false);
  assert.equal(拆分物品(栏, 'food', 3, 1).ok, false);
  const 满 = { 槽: Array.from({ length: 6 }, (_, 序) => ({ 物品id: 序 === 0 ? 'food' : `占位${序}`, 数量: 1 })), 修订: 0 };
  const 结果 = 拆分物品({ ...满, 槽: 满.槽.map(槽 => ({ ...槽, 数量: 槽.物品id === 'food' ? 6 : 1 })) }, 'food', 0, 2);
  assert.equal(结果.ok, false);
  assert.equal(结果.ok ? '' : 结果.原因, '格数已满');
});

test('合并_同ID两格并回一格且容量不足被拒', () => {
  const 栏 = 装([['food', 6]]);
  const 拆 = 拆分物品(栏, 'food', 0, 3);
  assert.ok(拆.ok);
  if (!拆.ok) return;
  const 并 = 合并物品(拆.栏, 'food', 1);
  assert.ok(并.ok);
  if (!并.ok) return;
  assert.deepEqual(并.栏.槽, [{ 物品id: 'food', 数量: 6 }]);
  assert.equal(合并物品(并.栏, 'food', 0).ok, false);
  const 两格满 = { 槽: [{ 物品id: 'food', 数量: 8 }, { 物品id: 'food', 数量: 8 }], 修订: 0 };
  assert.equal(合并物品(两格满, 'food', 0).ok, false);
});

test('加入_同ID多格间补满而不溢出到新格', () => {
  const 两格 = { 槽: [{ 物品id: 'food', 数量: 5 }, { 物品id: 'food', 数量: 4 }], 修订: 0 };
  const 加 = 加入物品(两格, 'food', 6);
  assert.ok(加.ok);
  if (!加.ok) return;
  assert.deepEqual(加.栏.槽, [{ 物品id: 'food', 数量: 11 }, { 物品id: 'food', 数量: 4 }]);
  const 再来 = 加入物品(加.栏, 'food', 2);
  assert.ok(再来.ok);
  if (!再来.ok) return;
  assert.deepEqual(再来.栏.槽, [{ 物品id: 'food', 数量: 12 }, { 物品id: 'food', 数量: 5 }]);
  const 溢出 = 加入物品(再来.栏, 'food', 8);
  assert.equal(溢出.ok, false);
  assert.equal(溢出.ok ? '' : 溢出.原因, '超出单格');
  assert.equal(已用格(再来.栏), 2);
});

test('取出_跨同ID多格从末尾扣减', () => {
  const 两格 = { 槽: [{ 物品id: 'food', 数量: 5 }, { 物品id: 'food', 数量: 4 }], 修订: 0 };
  const 取 = 取出物品(两格, 'food', 6);
  assert.ok(取.ok);
  if (!取.ok) return;
  assert.deepEqual(取.栏.槽, [{ 物品id: 'food', 数量: 3 }]);
  assert.equal(取数量(两格, 'food'), 9);
  assert.equal(槽位物品(两格, 1)?.数量, 4);
  assert.equal(槽位物品(两格, 9), null);
});

test('还原_保留同ID分层而规范化仍合并重复项', () => {
  const 原始 = { 槽: [{ 物品id: 'food', 数量: 5 }, { 物品id: 'food', 数量: 3 }] };
  const 还原 = 还原物品栏(原始);
  assert.equal(还原.槽.length, 2);
  assert.deepEqual(还原.槽, [{ 物品id: 'food', 数量: 5 }, { 物品id: 'food', 数量: 3 }]);
  const 合并 = 规范化物品栏(原始);
  assert.equal(合并.槽.length, 1);
  assert.equal(合并.槽[0].数量, 8);
});

test('还原_夹住单格上限总件数上限与格子上限', () => {
  const 原始 = {
    槽: [
      { 物品id: 'food', 数量: 30 },
      { 物品id: 'armor', 数量: 3 },
      ...Array.from({ length: 6 }, (_, 序) => ({ 物品id: `占位${序}`, 数量: 12 }))
    ]
  };
  const 还原 = 还原物品栏(原始);
  assert.equal(还原.槽[0].数量, 物品栏参数.单格件数上限);
  assert.equal(还原.槽.length, 物品栏参数.格子上限);
  assert.ok(总件数(还原) <= 物品栏参数.件数上限);
});

test('快照_保留同ID两格顺序与数量', () => {
  const 栏 = { 槽: [{ 物品id: 'food', 数量: 5 }, { 物品id: 'food', 数量: 3 }, { 物品id: 'armor', 数量: 1 }], 修订: 7 };
  const 快照 = 物品栏快照(栏);
  assert.deepEqual(快照.槽, [['food', 5], ['food', 3], ['armor', 1]]);
  assert.equal(快照.总件数, 9);
  assert.equal(快照.已用格, 3);
  assert.equal(快照.修订, 7);
});
