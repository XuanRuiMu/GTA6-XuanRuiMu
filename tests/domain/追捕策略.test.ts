import test from 'node:test';
import assert from 'node:assert/strict';
import {
  预测追捕点位,
  本地追捕状态,
  附近警察上限
} from '../../client/gameplay/附近警察.js';
import {
  追捕编成,
  追捕单位类型表,
  判定PIT,
  最后目击扩散半径,
  追捕状态判定,
  应放弃,
  路障位置,
  搜索扇形采样,
  包夹点位,
  投降判定,
  选择掩体,
  误伤同伴代价,
  直升机探照灯,
  路障参数
} from '../../shared/domain/追捕策略.js';

test('追捕策略_星级越高各类型单位数量单调不减', () => {
  const 编成表 = Array.from({ length: 7 }, (_项, 星) => 追捕编成(星));
  for (const 类型 of 追捕单位类型表) {
    let 上次 = 0;
    for (const 编成 of 编成表) {
      const 项 = 编成.find((单位) => 单位.类型 === 类型);
      assert.ok(项, `${类型} 必须出现在编成中`);
      assert.ok(项.数量 >= 上次, `${类型} 在更高星级不应减少`);
      上次 = 项.数量;
    }
  }
  assert.equal(编成表[0].every((单位) => 单位.数量 === 0), true);
  const 一星 = 追捕编成(1);
  assert.equal(一星.find((单位) => 单位.类型 === '直升机')?.数量, 0);
  assert.equal(一星.find((单位) => 单位.类型 === 'SUV')?.数量, 0);
  assert.ok((一星.find((单位) => 单位.类型 === '巡警车')?.数量 ?? 0) >= 1);
});

test('追捕策略_三星起出现快速响应与SUV并带直升机路障', () => {
  const 三星 = 追捕编成(3);
  assert.ok((三星.find((单位) => 单位.类型 === '快速响应')?.数量 ?? 0) >= 1);
  assert.ok((三星.find((单位) => 单位.类型 === 'SUV')?.数量 ?? 0) >= 1);
  assert.ok((三星.find((单位) => 单位.类型 === '直升机')?.数量 ?? 0) >= 1);
  assert.ok((三星.find((单位) => 单位.类型 === '路障队')?.数量 ?? 0) >= 1);
});

test('追捕策略_PIT只在速度窗口内触发且概率确定有界', () => {
  const 基准 = { 自身速度: 15, 目标速度: 10, 相对角度: 0, 距离米: 5, 星级: 3 };
  const 判定 = 判定PIT(基准);
  assert.equal(判定.可触发, true);
  assert.equal(判定.原因, '可用');
  assert.ok(判定.成功概率 > 0 && 判定.成功概率 <= 0.95);
  assert.deepEqual(判定PIT(基准), 判定);
  assert.equal(判定PIT({ ...基准, 自身速度: 11 }).原因, '速度窗口');
  assert.equal(判定PIT({ ...基准, 自身速度: 30 }).原因, '速度窗口');
  assert.equal(判定PIT({ ...基准, 目标速度: 2 }).原因, '速度窗口');
  assert.equal(判定PIT({ ...基准, 距离米: 20 }).原因, '距离窗口');
  assert.equal(判定PIT({ ...基准, 相对角度: 1.2 }).原因, '角度窗口');
  assert.equal(判定PIT({ ...基准, 星级: 1 }).原因, '星级不足');
  assert.equal(判定PIT({ ...基准, 星级: 1 }).成功概率, 0);
});

test('追捕策略_最后目击扩散半径随时间单调增并封顶热区', () => {
  const 起 = 最后目击扩散半径(0, 3);
  const 中 = 最后目击扩散半径(10, 3);
  const 远 = 最后目击扩散半径(1000, 3);
  assert.ok(中 > 起);
  assert.ok(远 >= 中);
  assert.ok(远 <= 290);
  assert.ok(最后目击扩散半径(5, 5) > 最后目击扩散半径(5, 2));
});

test('追捕策略_视线遮挡进入搜索态并在超时后放弃', () => {
  assert.equal(追捕状态判定({ 视线: true, 距离米: 10, 视距米: 70, 最后目击经过秒: 0, 搜索秒: 19 }), '追逐');
  assert.equal(追捕状态判定({ 视线: false, 距离米: 10, 视距米: 70, 最后目击经过秒: 5, 搜索秒: 19 }), '搜索');
  assert.equal(追捕状态判定({ 视线: false, 距离米: 10, 视距米: 70, 最后目击经过秒: 100, 搜索秒: 19 }), '放弃');
  assert.equal(追捕状态判定({ 视线: true, 距离米: 200, 视距米: 70, 最后目击经过秒: 5, 搜索秒: 19 }), '搜索');
});

test('追捕策略_放弃条件由距离与时间共同决定', () => {
  const 基准 = { 距离米: 1000, 追逐秒: 20, 星级: 3, 有视线: false, 目标被包围: false };
  assert.equal(应放弃(基准), true);
  assert.equal(应放弃({ ...基准, 有视线: true }), false);
  assert.equal(应放弃({ ...基准, 距离米: 10, 追逐秒: 5 }), false);
  assert.equal(应放弃({ ...基准, 距离米: 10, 追逐秒: 100 }), true);
  assert.equal(应放弃({ ...基准, 目标被包围: true }), true);
});

test('追捕策略_路障落在目标前方且避开水面', () => {
  const 目标 = { x: 0, z: 0 };
  const 位置 = 路障位置(目标, 0, 10, 路障参数.横向偏移表, (x) => x >= 0);
  assert.ok(位置);
  assert.ok(位置.z > 目标.z);
  assert.ok(位置.x >= 0);
  assert.equal(位置.z, 10);
  assert.equal(路障位置(目标, 0, 10, 路障参数.横向偏移表, () => false), null);
  const 全陆 = 路障位置(目标, 0, 10, 路障参数.横向偏移表, () => true);
  assert.ok(全陆);
  assert.equal(全陆.x, 路障参数.横向偏移表[0]);
});

test('追捕策略_搜索扇形采样数量确定且不超出扩散半径', () => {
  const 点 = { x: 5, z: -3 };
  const 采样 = 搜索扇形采样(点, 0.4, 50, 6);
  assert.equal(采样.length, 6);
  for (const 项 of 采样) assert.ok(Math.hypot(项.x - 点.x, 项.z - 点.z) <= 50 + 1e-9);
  assert.deepEqual(搜索扇形采样(点, 0.4, 50, 6), 采样);
  assert.equal(搜索扇形采样(点, 0, 10, 0).length, 1);
});

test('追捕策略_包夹点位围绕目标且可重复', () => {
  const 目标 = { x: 10, z: 10 };
  const 点位 = 包夹点位(目标, 0, 20, 4);
  assert.equal(点位.length, 4);
  for (const 项 of 点位) assert.ok(Math.hypot(项.x - 目标.x, 项.z - 目标.z) > 0);
  assert.deepEqual(包夹点位(目标, 0, 20, 4), 点位);
});

test('追捕策略_投降判定在包围数与血量条件下确定', () => {
  assert.equal(投降判定({ 包围数: 3, 血量比: 0.2, 星级: 3, 是否持械: true }), true);
  assert.equal(投降判定({ 包围数: 3, 血量比: 0.8, 星级: 3, 是否持械: true }), false);
  assert.equal(投降判定({ 包围数: 2, 血量比: 0.9, 星级: 3, 是否持械: false }), true);
  assert.equal(投降判定({ 包围数: 1, 血量比: 0.1, 星级: 3, 是否持械: true }), false);
  assert.equal(投降判定({ 包围数: 3, 血量比: 0.2, 星级: 6, 是否持械: true }), false);
});

test('追捕策略_掩体选择优先低暴露并随血量调整距离权重', () => {
  const 候选 = [
    { 编号: '甲', 距离米: 2, 暴露度: 0.1, 有掩体: true },
    { 编号: '乙', 距离米: 1, 暴露度: 0.5, 有掩体: true },
    { 编号: '丙', 距离米: 1, 暴露度: 0.01, 有掩体: false }
  ];
  assert.equal(选择掩体(候选, 1), '甲');
  assert.equal(选择掩体(候选, 0.2), '甲');
  assert.equal(选择掩体([候选[2]], 1), null);
  assert.equal(选择掩体([], 1), null);
});

test('追捕策略_误伤同伴只产生声望与停火代价', () => {
  assert.deepEqual(误伤同伴代价(0), { 声望损失: 0, 停火秒: 0 });
  assert.deepEqual(误伤同伴代价(3), { 声望损失: 36, 停火秒: 12 });
  assert.equal(误伤同伴代价(100).停火秒, 20);
});

test('追捕策略_直升机探照灯随可见与夜色开启', () => {
  assert.deepEqual(直升机探照灯({ 目标可见: true, 距离米: 100, 夜间系数: 0 }), { 开启: true, 照度: 0.35 });
  assert.deepEqual(直升机探照灯({ 目标可见: false, 距离米: 100, 夜间系数: 0 }), { 开启: false, 照度: 0 });
  const 夜 = 直升机探照灯({ 目标可见: false, 距离米: 100, 夜间系数: 1 });
  assert.equal(夜.开启, true);
  assert.ok(夜.照度 > 0.9);
  assert.equal(直升机探照灯({ 目标可见: true, 距离米: 400, 夜间系数: 1 }).开启, false);
});


test('追捕策略_客户端按星级预测追捕点位并受上限约束', () => {
  const 目标 = { x: 100, z: 200 };
  const 一星 = 预测追捕点位(1, 目标, 0, 40);
  const 五星 = 预测追捕点位(5, 目标, 0, 40);
  assert.ok(一星.length >= 1);
  assert.ok(五星.length >= 一星.length);
  assert.ok(五星.length <= 附近警察上限);
  for (const 点 of 五星) {
    assert.ok(点.类型 === '步行' || 点.类型 === '拦截点');
    assert.ok(Number.isFinite(点.x) && Number.isFinite(点.z));
    assert.equal(点.状态, '追逐');
  }
  assert.deepEqual(预测追捕点位(5, 目标, 0, 40), 五星);
});

test('追捕策略_客户端本地预测与共享策略状态一致', () => {
  assert.equal(本地追捕状态({ 视线: true, 距离米: 10, 视距米: 70, 最后目击经过秒: 0, 星级: 3 }), '追逐');
  assert.equal(本地追捕状态({ 视线: false, 距离米: 10, 视距米: 70, 最后目击经过秒: 5, 星级: 3 }), '搜索');
  assert.equal(本地追捕状态({ 视线: false, 距离米: 10, 视距米: 70, 最后目击经过秒: 999, 星级: 3 }), '放弃');
});
