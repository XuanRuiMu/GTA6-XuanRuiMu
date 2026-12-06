import { test } from 'node:test';
import assert from 'node:assert/strict';
import { 物品定义表, 取物品定义, 武器物品编号 } from '../../shared/domain/物品定义.js';
import { 武器表 } from '../../shared/domain/武器定义.js';
import { 商店目录, 收购目录 } from '../../shared/domain/经济领域.js';
import { 商店表 } from '../../shared/domain/商店实体.js';
import { 鱼种表 } from '../../shared/domain/钓鱼领域.js';

test('物品定义_登记一处即贯通武器商店收购与鱼种', () => {
  for (const 定义 of Object.values(物品定义表)) {
    if (定义.可买入) {
      const 商品 = 商店目录[定义.id];
      assert.ok(商品, `可买入物品 ${定义.id} 必须进商店目录`);
      assert.equal(商品.price, 定义.买价);
      assert.equal(商品.titleKey, 定义.名称键);
    } else {
      assert.equal(Object.hasOwn(商店目录, 定义.id), false, `不可买入物品 ${定义.id} 不应进商店目录`);
    }
    if (定义.可卖出) {
      const 收购 = 收购目录[定义.id];
      assert.ok(收购, `可卖出物品 ${定义.id} 必须进收购目录`);
      assert.equal(收购.回收价, 定义.卖价);
      assert.equal(收购.titleKey, 定义.名称键);
    } else {
      assert.equal(Object.hasOwn(收购目录, 定义.id), false, `不可卖出物品 ${定义.id} 不应进收购目录`);
    }
    if (定义.类别 === '武器') {
      const 武器 = 武器表[定义.id as (typeof 武器物品编号)[number]];
      assert.ok(武器, `武器 ${定义.id} 必须进武器表`);
      assert.equal(武器.nameKey, 定义.名称键);
    }
  }
  for (const 编号 of 武器物品编号) assert.ok(取物品定义(编号), `武器表编号 ${编号} 必须登记在物品定义`);
  for (const 鱼 of 鱼种表) {
    const 定义 = 取物品定义(鱼.id);
    assert.ok(定义, `鱼种 ${鱼.id} 必须登记在物品定义`);
    assert.equal(定义?.类别, '鱼');
    assert.equal(定义?.名称键, 鱼.名称key);
  }
  for (const 编号 of Object.keys(收购目录)) assert.ok(取物品定义(编号), `收购目录多出未登记物品 ${编号}`);
});

test('物品定义_货架商品全部来自登记表且回填一致', () => {
  for (const [商店id, 商店] of Object.entries(商店表)) {
    for (const 物品id of 商店.货架.商品) {
      const 定义 = 取物品定义(物品id);
      assert.ok(定义, `货架 ${商店id} 的商品 ${物品id} 未登记`);
      assert.ok(定义!.货架.includes(商店id), `商品 ${物品id} 的货架表缺少 ${商店id}`);
      assert.equal(定义!.可买入, true);
      assert.ok(商店.货架.库存[物品id] !== undefined, `货架 ${商店id} 的商品 ${物品id} 缺少库存`);
    }
  }
});

test('物品定义_武器与弹药不可入包其余物资可入包', () => {
  assert.equal(取物品定义('pistol')?.类别, '武器');
  assert.equal(取物品定义('pistolAmmo')?.类别, '弹药');
  assert.equal(取物品定义('armor')?.类别, '护甲');
  assert.equal(取物品定义('food')?.类别, '食物');
  assert.equal(取物品定义('旗鱼')?.类别, '鱼');
  assert.equal(取物品定义('赃物袋')?.类别, '赃物');
  assert.equal(取物品定义('不存在'), null);
});

test('物品定义_smg与sniper已进入可买可卖清单', () => {
  assert.equal(商店目录['smg']?.price, 2200);
  assert.equal(商店目录['sniper']?.price, 6500);
  assert.equal(收购目录['smg']?.回收价, 1100);
  assert.equal(收购目录['sniper']?.回收价, 2800);
});

test('物品定义_护甲食物与鱼都能被当铺回收', () => {
  for (const id of ['armor', 'food', '旗鱼', '赃物袋']) assert.ok(收购目录[id], `${id} 必须可卖`);
});
