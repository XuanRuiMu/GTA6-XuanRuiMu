import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  迷你高尔夫参数,
  传统高尔夫参数,
  高尔夫加入窗口毫秒,
  高尔夫会话毫秒,
  建球场,
  全部球场,
  判定球位,
  校验球洞,
  最大击球距离,
  击球距离,
  建高尔夫局面,
  加入高尔夫,
  当前可击球,
  放置高尔夫球,
  高尔夫击球,
  跳过当前,
  退出高尔夫,
  推进高尔夫,
  高尔夫快照,
  高尔夫结束,
  高尔夫胜者,
  type 坐标点,
  type 球洞定义,
  type 球场定义,
  type 球位类型,
  type 杆种,
  type 高尔夫玩法,
  type 高尔夫局面,
  type 高尔夫击球结果
} from '../../shared/domain/高尔夫领域.js';

function 找球位点(洞: 球洞定义, 类型: 球位类型): 坐标点 | null {
  const 点集 = 洞.区域.flatMap(区域 => 区域.点);
  if (点集.length === 0) return null;
  const 最小x = Math.min(...点集.map(点 => 点.x));
  const 最大x = Math.max(...点集.map(点 => 点.x));
  const 最小z = Math.min(...点集.map(点 => 点.z));
  const 最大z = Math.max(...点集.map(点 => 点.z));
  for (let x = 最小x; x <= 最大x; x += 1) {
    for (let z = 最小z; z <= 最大z; z += 1) {
      if (判定球位(洞, x, z) === 类型) return { x, z };
    }
  }
  return null;
}


function 找长草点(洞: 球洞定义): 坐标点 | null {
  const 点集 = 洞.区域.flatMap(区域 => 区域.点);
  if (点集.length === 0) return null;
  const 最小x = Math.min(...点集.map(点 => 点.x));
  const 最大x = Math.max(...点集.map(点 => 点.x));
  const 最小z = Math.min(...点集.map(点 => 点.z));
  const 最大z = Math.max(...点集.map(点 => 点.z));
  for (let x = 最小x; x <= 最大x; x += 1) {
    for (let z = 最小z; z <= 最大z; z += 1) {
      if (判定球位(洞, x, z) !== '长草') continue;
      if (判定球位(洞, x, z - 2) !== '长草') continue;
      if (判定球位(洞, x, z + 2) !== '长草') continue;
      return { x, z };
    }
  }
  return null;
}

function 找洞(玩法id: 高尔夫玩法, 条件: (洞: 球洞定义) => boolean): { 球场: 球场定义; 洞: 球洞定义 } {
  for (const 球场 of 全部球场()) {
    if (球场.玩法id !== 玩法id) continue;
    for (const 洞 of 球场.洞) {
      if (条件(洞)) return { 球场, 洞 };
    }
  }
  throw new Error('找不到球洞');
}

function 当前洞(局: 高尔夫局面): 球洞定义 {
  return 建球场(局.球场id).洞[局.洞序];
}

function 放球(局: 高尔夫局面, 玩家id: string, 点: 坐标点): void {
  assert.equal(放置高尔夫球(局, 玩家id, 点.x, 点.z), true);
}

function 轻推(局: 高尔夫局面, 玩家id: string): 高尔夫击球结果 {
  const 洞 = 当前洞(局);
  放球(局, 玩家id, { x: 洞.洞位.x - 0.05, z: 洞.洞位.z });
  const 结果 = 高尔夫击球(局, 玩家id, 0, 0.03, '推杆', () => 0.5);
  assert.ok(结果);
  assert.equal(结果.进洞, true);
  return 结果;
}

test('高尔夫_五座球场洞数与标准杆合计对齐', () => {
  const 期望: Record<string, [number, number]> = {
    国王鳄: [18, 42],
    边疆: [18, 43],
    恐龙: [18, 42],
    叶链: [9, 35],
    海尔山: [18, 70]
  };
  for (const [id, [洞数, 合计]] of Object.entries(期望)) {
    const 球场 = 建球场(id);
    assert.equal(球场.洞.length, 洞数);
    assert.equal(球场.标准杆合计, 合计);
    assert.equal(球场.洞.reduce((和, 洞) => 和 + 洞.标准杆, 0), 合计);
    for (const 洞 of 球场.洞) assert.ok(洞.标准杆 >= 2 && 洞.标准杆 <= 5);
  }
});

test('高尔夫_每洞通过校验且发球洞位不冲突', () => {
  for (const 球场 of 全部球场()) {
    for (const 洞 of 球场.洞) {
      assert.equal(校验球洞(洞, 球场.玩法id), true);
      const 发球位 = 判定球位(洞, 洞.发球点.x, 洞.发球点.z);
      const 洞位 = 判定球位(洞, 洞.洞位.x, 洞.洞位.z);
      assert.notEqual(发球位, '水域');
      assert.notEqual(发球位, '界外');
      assert.equal(洞位, '果岭');
    }
  }
});

test('高尔夫_洞长与标准杆对应', () => {
  for (const 球场 of 全部球场()) {
    for (const 洞 of 球场.洞) {
      if (球场.玩法id === '迷你高尔夫') {
        if (洞.标准杆 === 2) assert.ok(洞.洞长 <= 12);
        else assert.ok(洞.标准杆 === 3 && 洞.洞长 > 12 && 洞.洞长 <= 20);
      } else if (洞.标准杆 === 3) {
        assert.ok(洞.洞长 <= 160);
      } else if (洞.标准杆 === 4) {
        assert.ok(洞.洞长 > 160 && 洞.洞长 <= 320);
      } else {
        assert.ok(洞.标准杆 === 5 && 洞.洞长 > 320);
      }
    }
  }
});

test('高尔夫_按点判定七种球位', () => {
  const 全部 = 全部球场().flatMap(球场 => 球场.洞.map(洞 => ({ 球场, 洞 })));
  const 找 = (类型: 球位类型): { 球场: 球场定义; 洞: 球洞定义; 点: 坐标点 } => {
    for (const 项 of 全部) {
      const 点 = 找球位点(项.洞, 类型);
      if (点) return { ...项, 点 };
    }
    throw new Error(`找不到球位 ${类型}`);
  };
  const 发球 = 全部[0];
  assert.equal(判定球位(发球.洞, 发球.洞.发球点.x, 发球.洞.发球点.z), '发球台');
  assert.equal(判定球位(发球.洞, 发球.洞.洞位.x, 发球.洞.洞位.z), '果岭');
  for (const 类型 of ['球道', '长草', '沙坑', '水域'] as const) {
    const 项 = 找(类型);
    assert.equal(判定球位(项.洞, 项.点.x, 项.点.z), 类型);
  }
  const 外 = { x: 发球.洞.洞位.x + 10000, z: 发球.洞.洞位.z + 10000 };
  assert.equal(判定球位(发球.洞, 外.x, 外.z), '界外');
});

test('高尔夫_力度与距离线性且满力接近上限', () => {
  const 满 = 击球距离('球道', '木杆', 1, 传统高尔夫参数);
  const 半 = 击球距离('球道', '木杆', 0.5, 传统高尔夫参数);
  assert.ok(Math.abs(半 - 满 / 2) < 满 * 0.001);
  assert.ok(Math.abs(最大击球距离(传统高尔夫参数) - 99.4) < 0.1);
  assert.ok(Math.abs(最大击球距离(迷你高尔夫参数) - 14.55) < 0.1);
  const { 球场, 洞 } = 找洞('传统高尔夫', 项 => 项.模板 === '直洞' && 项.洞长 > 130);
  const 局 = 建高尔夫局面(球场.id, '甲', 0, 7);
  放球(局, '甲', 洞.发球点);
  const 结果 = 高尔夫击球(局, '甲', 0, 1, '木杆');
  assert.ok(结果);
  const 距离 = Math.hypot(结果.停球.x - 洞.发球点.x, 结果.停球.z - 洞.发球点.z);
  assert.ok(Math.abs(距离 - 满) < 满 * 0.05);
  assert.equal(结果.球位, '球道');
});

test('高尔夫_长草与沙坑距离系数生效', () => {
  const 球道 = 击球距离('球道', '铁杆', 0.8, 传统高尔夫参数);
  const 长草 = 击球距离('长草', '铁杆', 0.8, 传统高尔夫参数);
  const 沙坑 = 击球距离('沙坑', '铁杆', 0.8, 传统高尔夫参数);
  assert.ok(Math.abs(长草 / 球道 - 0.65) < 1e-9);
  assert.ok(Math.abs(沙坑 / 球道 - 0.5) < 1e-9);
});

test('高尔夫_长草与沙坑方向偏差', () => {
  const 长草洞 = 找洞('传统高尔夫', 项 => 找长草点(项) !== null);
  const 长草点 = 找长草点(长草洞.洞);
  assert.ok(长草点);
  const 沙坑洞 = 找洞('传统高尔夫', 项 => 找球位点(项, '沙坑') !== null);
  const 沙坑点 = 找球位点(沙坑洞.洞, '沙坑');
  assert.ok(沙坑点);
  const 试射 = (球场id: string, 洞序: number, 点: 坐标点, 抽样: () => number): number => {
    const 局 = 建高尔夫局面(球场id, '甲', 0, 7);
    局.洞序 = 洞序;
    放球(局, '甲', 点);
    const 结果 = 高尔夫击球(局, '甲', 0, 0.2, '铁杆', 抽样);
    assert.ok(结果);
    return 结果.停球.z - 点.z;
  };
  assert.ok(试射(长草洞.球场.id, 长草洞.洞.序号, 长草点, () => 1) > 0.2);
  assert.ok(试射(长草洞.球场.id, 长草洞.洞.序号, 长草点, () => 0) < -0.2);
  assert.ok(试射(沙坑洞.球场.id, 沙坑洞.洞.序号, 沙坑点, () => 1) > 0.2);
  assert.ok(试射(沙坑洞.球场.id, 沙坑洞.洞.序号, 沙坑点, () => 0) < -0.2);
  const 球道洞 = 找洞('传统高尔夫', 项 => 项.模板 === '直洞');
  assert.ok(Math.abs(试射(球道洞.球场.id, 球道洞.洞.序号, 球道洞.洞.发球点, () => 1)) < 0.01);
});

test('高尔夫_慢球进洞快球擦洞', () => {
  const { 球场, 洞 } = 找洞('迷你高尔夫', 项 => 项.模板 === '直道');
  const 慢局 = 建高尔夫局面(球场.id, '甲', 0, 3);
  放球(慢局, '甲', { x: 洞.洞位.x - 0.05, z: 洞.洞位.z });
  const 慢结果 = 高尔夫击球(慢局, '甲', 0, 0.03, '推杆', () => 0.5);
  assert.ok(慢结果);
  assert.equal(慢结果.进洞, true);
  assert.equal(慢结果.杆数, 1);
  const 快局 = 建高尔夫局面(球场.id, '甲', 0, 3);
  放球(快局, '甲', { x: 洞.洞位.x - 0.1, z: 洞.洞位.z + 0.07 });
  const 快结果 = 高尔夫击球(快局, '甲', 0, 0.3, '推杆', () => 0.5);
  assert.ok(快结果);
  assert.equal(快结果.进洞, false);
  assert.equal(快结果.擦洞, true);
});

test('高尔夫_进水罚一杆并回抛', () => {
  const { 球场, 洞 } = 找洞('传统高尔夫', 项 => 找球位点(项, '水域') !== null);
  const 水点 = 找球位点(洞, '水域');
  assert.ok(水点);
  let 起点: 坐标点 | null = null;
  for (let 偏移 = 2; 偏移 <= 8 && !起点; 偏移++) {
    for (const 方向 of [-1, 1]) {
      const 候选 = { x: 水点.x + 偏移 * 方向, z: 水点.z };
      const 位 = 判定球位(洞, 候选.x, 候选.z);
      if (位 !== '水域' && 位 !== '界外') 起点 = 候选;
    }
  }
  assert.ok(起点);
  const 局 = 建高尔夫局面(球场.id, '甲', 0, 7);
  局.洞序 = 洞.序号;
  放球(局, '甲', 起点);
  const 角度 = Math.atan2(水点.z - 起点.z, 水点.x - 起点.x);
  const 结果 = 高尔夫击球(局, '甲', 角度, 0.2, '铁杆', () => 0.5);
  assert.ok(结果);
  assert.equal(结果.罚杆, 1);
  assert.equal(结果.杆数, 2);
  assert.equal(结果.总杆数, 2);
  assert.notEqual(结果.球位, '水域');
  assert.notEqual(结果.球位, '界外');
});

test('高尔夫_界外罚一杆并回抛', () => {
  const { 球场, 洞 } = 找洞('传统高尔夫', 项 => 项.模板 === '左狗腿' || 项.模板 === '右狗腿');
  const 局 = 建高尔夫局面(球场.id, '甲', 0, 7);
  局.洞序 = 洞.序号;
  放球(局, '甲', 洞.发球点);
  const 结果 = 高尔夫击球(局, '甲', Math.PI / 2, 1, '木杆', () => 0.5);
  assert.ok(结果);
  assert.equal(结果.罚杆, 1);
  assert.equal(结果.杆数, 2);
  assert.equal(结果.总杆数, 2);
  assert.notEqual(结果.球位, '界外');
  assert.notEqual(结果.球位, '水域');
});

test('高尔夫_迷你第六杆后按三柏忌封顶', () => {
  const { 球场, 洞 } = 找洞('迷你高尔夫', 项 => 项.模板 === '直道');
  const 局 = 建高尔夫局面(球场.id, '甲', 0, 3);
  let 最后: 高尔夫击球结果 | null = null;
  for (let 杆 = 0; 杆 < 6; 杆++) {
    放球(局, '甲', 洞.发球点);
    最后 = 高尔夫击球(局, '甲', 0, 0.01, '推杆', () => 0.5);
    assert.ok(最后);
    if (杆 < 5) {
      assert.equal(最后.本洞结束, false);
      assert.equal(最后.杆数, 杆 + 1);
    }
  }
  assert.ok(最后);
  assert.equal(最后.进洞, false);
  assert.equal(最后.杆数, 洞.标准杆 + 3);
  assert.equal(最后.本洞结束, true);
  assert.equal(局.洞序, 1);
  assert.equal(局.参赛者[0].总杆数, 洞.标准杆 + 3);
  assert.equal(局.参赛者[0].已完成本洞, false);
  assert.equal(高尔夫快照(局, '甲').洞序号, 2);
});

test('高尔夫_传统超过标准杆四杆封顶', () => {
  const { 球场, 洞 } = 找洞('传统高尔夫', 项 => 项.模板 === '直洞');
  const 局 = 建高尔夫局面(球场.id, '甲', 0, 7);
  局.洞序 = 洞.序号;
  const 上限 = 洞.标准杆 + 4;
  let 最后: 高尔夫击球结果 | null = null;
  for (let 杆 = 0; 杆 < 上限; 杆++) {
    放球(局, '甲', 洞.发球点);
    最后 = 高尔夫击球(局, '甲', 0, 0.01, '推杆', () => 0.5);
    assert.ok(最后);
  }
  assert.ok(最后);
  assert.equal(最后.进洞, false);
  assert.equal(最后.杆数, 上限);
  assert.equal(最后.本洞结束, true);
  assert.equal(局.参赛者[0].总杆数, 上限);
});

test('高尔夫_全部进洞后进入下一洞', () => {
  const { 球场 } = 找洞('迷你高尔夫', 项 => 项.模板 === '直道');
  const 局 = 建高尔夫局面(球场.id, '甲', 0, 3);
  const 结果 = 轻推(局, '甲');
  assert.equal(结果.进洞, true);
  assert.equal(结果.杆数, 1);
  assert.equal(结果.总杆数, 1);
  assert.equal(结果.本洞结束, true);
  assert.equal(局.洞序, 1);
  assert.equal(局.参赛者[0].总杆数, 1);
  assert.equal(局.参赛者[0].本洞杆数, 0);
  assert.equal(局.参赛者[0].球.x, 建球场(球场.id).洞[1].发球点.x);
  assert.equal(高尔夫快照(局, '甲').洞序号, 2);
  assert.equal(高尔夫快照(局, '甲').本洞杆数, 0);
});

test('高尔夫_两人按加入顺序轮流且非当前被拒', () => {
  const { 球场 } = 找洞('迷你高尔夫', 项 => 项.模板 === '直道');
  const 局 = 建高尔夫局面(球场.id, '甲', 0, 3);
  assert.equal(加入高尔夫(局, '乙', 30_000), true);
  assert.equal(局.当前, 0);
  assert.equal(当前可击球(局, '甲'), true);
  assert.equal(当前可击球(局, '乙'), false);
  const 甲结果 = 高尔夫击球(局, '甲', 0, 0.01, '推杆', () => 0.5);
  assert.ok(甲结果);
  assert.equal(局.当前, 1);
  assert.equal(当前可击球(局, '乙'), true);
  assert.equal(高尔夫击球(局, '甲', 0, 0.01, '推杆', () => 0.5), null);
  const 乙结果 = 高尔夫击球(局, '乙', 0, 0.01, '推杆', () => 0.5);
  assert.ok(乙结果);
  assert.equal(局.当前, 0);
  assert.equal(当前可击球(局, '甲'), true);
});

test('高尔夫_第二人六十秒内可加入超时拒绝', () => {
  const { 球场 } = 找洞('迷你高尔夫', 项 => 项.模板 === '直道');
  const 局 = 建高尔夫局面(球场.id, '甲', 0, 3);
  assert.equal(加入高尔夫(局, '乙', 30_000), true);
  assert.equal(加入高尔夫(局, '丙', 30_001), false);
  const 局二 = 建高尔夫局面(球场.id, '甲', 0, 3);
  assert.equal(加入高尔夫(局二, '乙', 高尔夫加入窗口毫秒), true);
  const 局三 = 建高尔夫局面(球场.id, '甲', 0, 3);
  assert.equal(加入高尔夫(局三, '乙', 高尔夫加入窗口毫秒 + 1), false);
});

test('高尔夫_一人退出另一人继续', () => {
  const { 球场 } = 找洞('传统高尔夫', 项 => 项.模板 === '直洞');
  const 局 = 建高尔夫局面(球场.id, '甲', 0, 7);
  局.洞序 = 0;
  assert.equal(加入高尔夫(局, '乙', 1000), true);
  assert.equal(退出高尔夫(局, '甲'), true);
  assert.equal(局.当前, 1);
  assert.equal(当前可击球(局, '乙'), true);
  const 快照 = 高尔夫快照(局, '乙');
  assert.equal(快照.对手[0].已退出, true);
  assert.equal(快照.轮到, true);
});

test('高尔夫_全部退出整局结束且无胜者', () => {
  const { 球场 } = 找洞('迷你高尔夫', 项 => 项.模板 === '直道');
  const 局 = 建高尔夫局面(球场.id, '甲', 0, 3);
  加入高尔夫(局, '乙', 1000);
  退出高尔夫(局, '甲');
  退出高尔夫(局, '乙');
  assert.equal(局.状态, '已结束');
  assert.equal(局.结束原因, '全部退出');
  assert.equal(高尔夫胜者(局), null);
  assert.equal(高尔夫结束(局), '平局');
});

test('高尔夫_单人完成全部洞即胜利', () => {
  const 局 = 建高尔夫局面('叶链', '甲', 0, 7);
  for (let 洞 = 0; 洞 < 9; 洞++) 轻推(局, '甲');
  assert.equal(局.状态, '已结束');
  assert.equal(局.结束原因, '完成');
  assert.equal(高尔夫胜者(局), '甲');
  assert.equal(高尔夫结束(局), '我方胜');
  const 快照 = 高尔夫快照(局, '甲');
  assert.equal(快照.总杆数, 9);
  assert.equal(快照.杆差, 9 - 35);
  assert.equal(快照.胜负, '我方胜');
});

test('高尔夫_杆差与胜负计算', () => {
  const 局 = 建高尔夫局面('叶链', '甲', 0, 7);
  加入高尔夫(局, '乙', 1000);
  const 首杆 = 高尔夫击球(局, '甲', 0, 0.01, '推杆', () => 0.5);
  assert.ok(首杆);
  assert.equal(局.当前, 1);
  轻推(局, '乙');
  轻推(局, '甲');
  for (let 洞 = 1; 洞 < 9; 洞++) {
    轻推(局, '甲');
    轻推(局, '乙');
  }
  assert.equal(局.状态, '已结束');
  assert.equal(高尔夫胜者(局), '乙');
  assert.equal(高尔夫结束(局), '我方负');
  const 甲快照 = 高尔夫快照(局, '甲');
  const 乙快照 = 高尔夫快照(局, '乙');
  assert.equal(甲快照.总杆数, 10);
  assert.equal(乙快照.总杆数, 9);
  assert.equal(甲快照.杆差, 10 - 35);
  assert.equal(乙快照.杆差, 9 - 35);
  assert.equal(甲快照.胜负, '我方负');
  assert.equal(乙快照.胜负, '我方胜');
});

test('高尔夫_两人同杆数允许平局', () => {
  const 局 = 建高尔夫局面('叶链', '甲', 0, 7);
  加入高尔夫(局, '乙', 1000);
  for (let 洞 = 0; 洞 < 9; 洞++) {
    轻推(局, '甲');
    轻推(局, '乙');
  }
  assert.equal(局.状态, '已结束');
  assert.equal(高尔夫胜者(局), null);
  assert.equal(高尔夫结束(局), '平局');
  assert.equal(高尔夫快照(局, '甲').总杆数, 9);
  assert.equal(高尔夫快照(局, '乙').总杆数, 9);
});

test('高尔夫_同输入两次模拟一致', () => {
  const 局甲 = 建高尔夫局面('叶链', '甲', 0, 7);
  const 局乙 = 建高尔夫局面('叶链', '甲', 0, 7);
  const 结果甲 = 高尔夫击球(局甲, '甲', 0.3, 0.6, '铁杆');
  const 结果乙 = 高尔夫击球(局乙, '甲', 0.3, 0.6, '铁杆');
  assert.ok(结果甲);
  assert.ok(结果乙);
  assert.deepEqual(结果甲, 结果乙);
  assert.deepEqual(局甲, 局乙);
});

test('高尔夫_会话超时结束且无胜者', () => {
  const 局 = 建高尔夫局面('叶链', '甲', 0, 7);
  assert.equal(推进高尔夫(局, 高尔夫会话毫秒 - 1), null);
  const 事件 = 推进高尔夫(局, 高尔夫会话毫秒);
  assert.ok(事件);
  assert.equal(事件.类型, '会话超时');
  assert.equal(局.状态, '已结束');
  assert.equal(局.结束原因, '会话超时');
  assert.equal(高尔夫胜者(局), null);
  assert.equal(高尔夫结束(局), '平局');
});

test('高尔夫_杆种距离系数递减', () => {
  const 木杆 = 击球距离('球道', '木杆', 1, 传统高尔夫参数);
  const 铁杆 = 击球距离('球道', '铁杆', 1, 传统高尔夫参数);
  const 挖起杆 = 击球距离('球道', '挖起杆', 1, 传统高尔夫参数);
  const 推杆 = 击球距离('球道', '推杆', 1, 传统高尔夫参数);
  assert.ok(木杆 > 铁杆 && 铁杆 > 挖起杆 && 挖起杆 > 推杆);
  assert.ok(Math.abs(铁杆 / 木杆 - 0.85) < 1e-9);
  assert.ok(Math.abs(挖起杆 / 木杆 - 0.65) < 1e-9);
  assert.ok(Math.abs(推杆 / 木杆 - 0.25) < 1e-9);
});

test('高尔夫_果岭推杆距离为四分之一', () => {
  const 推杆 = 击球距离('果岭', '推杆', 1, 迷你高尔夫参数);
  const 木杆 = 击球距离('果岭', '木杆', 1, 迷你高尔夫参数);
  assert.ok(Math.abs(推杆 / 木杆 - 0.25) < 1e-9);
});

test('高尔夫_风向改变停球位置', () => {
  const { 球场, 洞 } = 找洞('传统高尔夫', 项 => 项.模板 === '直洞');
  const 无风局 = 建高尔夫局面(球场.id, '甲', 0, 7);
  无风局.洞序 = 洞.序号;
  放球(无风局, '甲', 洞.发球点);
  const 无风 = 高尔夫击球(无风局, '甲', 0, 0.5, '铁杆', () => 0.5, { x: 0, z: 0 });
  const 有风局 = 建高尔夫局面(球场.id, '甲', 0, 7);
  有风局.洞序 = 洞.序号;
  放球(有风局, '甲', 洞.发球点);
  const 有风 = 高尔夫击球(有风局, '甲', 0, 0.5, '铁杆', () => 0.5, { x: 0, z: 1 });
  assert.ok(无风);
  assert.ok(有风);
  assert.ok(Math.abs(无风.停球.z - 洞.发球点.z) < 0.01);
  assert.ok(有风.停球.z - 洞.发球点.z > 0.5);
});

test('高尔夫_迷你墙反弹球留在场内', () => {
  const { 球场, 洞 } = 找洞('迷你高尔夫', 项 => 项.模板 === '直道');
  const 局 = 建高尔夫局面(球场.id, '甲', 0, 3);
  放球(局, '甲', { x: 洞.洞长 - 2, z: 0 });
  const 结果 = 高尔夫击球(局, '甲', 0, 1, '木杆', () => 0.5);
  assert.ok(结果);
  assert.equal(结果.罚杆, 0);
  assert.notEqual(结果.球位, '界外');
  assert.ok(结果.停球.x >= 0 && 结果.停球.x <= 洞.洞长);
  assert.ok(Math.abs(结果.停球.z) <= 洞.区域[0].点.reduce((最大, 点) => Math.max(最大, Math.abs(点.z)), 0));
});

test('高尔夫_快照给出轮到对手与杆差', () => {
  const { 球场 } = 找洞('迷你高尔夫', 项 => 项.模板 === '直道');
  const 局 = 建高尔夫局面(球场.id, '甲', 0, 3);
  加入高尔夫(局, '乙', 1000);
  高尔夫击球(局, '甲', 0, 0.01, '推杆', () => 0.5);
  const 甲快照 = 高尔夫快照(局, '甲');
  const 乙快照 = 高尔夫快照(局, '乙');
  assert.equal(甲快照.轮到, false);
  assert.equal(乙快照.轮到, true);
  assert.equal(甲快照.对手.length, 1);
  assert.equal(甲快照.对手[0].玩家id, '乙');
  assert.equal(甲快照.洞数, 18);
  assert.equal(甲快照.洞序号, 1);
  assert.equal(甲快照.标准杆, 当前洞(局).标准杆);
  assert.equal(甲快照.杆差, 1 - 球场.标准杆合计);
  assert.equal(甲快照.状态, '进行中');
  assert.equal(甲快照.击球序号, 1);
});

test('高尔夫_跳过当前轮到下一位', () => {
  const { 球场 } = 找洞('迷你高尔夫', 项 => 项.模板 === '直道');
  const 局 = 建高尔夫局面(球场.id, '甲', 0, 3);
  加入高尔夫(局, '乙', 1000);
  assert.equal(跳过当前(局), true);
  assert.equal(局.当前, 1);
  assert.equal(跳过当前(局), true);
  assert.equal(局.当前, 0);
  const 单人局 = 建高尔夫局面(球场.id, '甲', 0, 3);
  assert.equal(跳过当前(单人局), false);
});

test('高尔夫_非法击球参数返回空', () => {
  const { 球场 } = 找洞('迷你高尔夫', 项 => 项.模板 === '直道');
  const 局 = 建高尔夫局面(球场.id, '甲', 0, 3);
  assert.equal(高尔夫击球(局, '甲', Number.NaN, 0.5, '木杆'), null);
  assert.equal(高尔夫击球(局, '甲', 0, 0, '木杆'), null);
  assert.equal(高尔夫击球(局, '甲', 0, 1.1, '木杆'), null);
  assert.equal(高尔夫击球(局, '甲', 0, 0.5, '铁杆x' as unknown as 杆种), null);
  assert.equal(高尔夫击球(局, '甲', 0, 0.5, '木杆', undefined, { x: Number.NaN, z: 0 }), null);
  加入高尔夫(局, '乙', 1000);
  assert.equal(高尔夫击球(局, '乙', 0, 0.5, '木杆'), null);
  assert.ok(高尔夫击球(局, '甲', 0, 0.5, '木杆'));
});

test('高尔夫_击球结果带击球序号与下一手', () => {
  const { 球场 } = 找洞('迷你高尔夫', 项 => 项.模板 === '直道');
  const 局 = 建高尔夫局面(球场.id, '甲', 0, 3);
  const 结果 = 高尔夫击球(局, '甲', 0, 0.01, '木杆', () => 0.5);
  assert.ok(结果);
  assert.equal(结果.玩家id, '甲');
  assert.equal(结果.洞序, 0);
  assert.equal(结果.击球序号, 1);
  assert.equal(结果.下一手, 0);
  assert.equal(结果.杆种, '木杆');
  assert.equal(结果.杆数, 1);
  assert.equal(结果.总杆数, 1);
  assert.equal(结果.整局结束, false);
  assert.equal(结果.胜负, '进行中');
  assert.equal(结果.胜者, null);
});

test('高尔夫_快照剩余杆数提示最后一杆', () => {
  const { 球场, 洞 } = 找洞('迷你高尔夫', 项 => 项.模板 === '直道');
  const 局 = 建高尔夫局面(球场.id, '甲', 0, 3);
  assert.equal(高尔夫快照(局, '甲').剩余杆数, 6);
  for (let 杆 = 0; 杆 < 5; 杆++) {
    放球(局, '甲', 洞.发球点);
    高尔夫击球(局, '甲', 0, 0.01, '推杆', () => 0.5);
  }
  assert.equal(高尔夫快照(局, '甲').本洞杆数, 5);
  assert.equal(高尔夫快照(局, '甲').剩余杆数, 1);
});

test('高尔夫_球场生成可重复', () => {
  const 甲 = 建球场('海尔山');
  const 乙 = 建球场('海尔山');
  assert.deepEqual(甲, 乙);
  assert.equal(全部球场().length, 5);
  assert.equal(new Set(全部球场().map(球场 => 球场.id)).size, 5);
});
