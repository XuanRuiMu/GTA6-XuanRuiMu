import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  车型表,
  车型零件表,
  车型必备零件,
  取车型零件,
  档位保留零件,
  缺件表,
  零件表违规,
  辐条型表,
  车型辐条型,
  载具LOD距离阈值米,
  取载具LOD档,
  载具LOD档序,
  估算载具drawCall,
  载具drawCall预算,
  载具drawCall越界,
  每车材质组数,
  车灯阈值,
  计算车灯状态,
  自动开灯
} from '../../shared/domain/载具零件表.js';

test('载具零件_零件表覆盖全部车型且每型非空', () => {
  assert.ok(车型表.length >= 5);
  for (const 型 of 车型表) {
    const 零件 = 车型零件表[型];
    assert.ok(Array.isArray(零件) && 零件.length > 0, `${型} 零件表为空`);
    assert.deepEqual(取车型零件(型), 零件);
  }
});

test('载具零件_每个车型必备零件不缺', () => {
  const 缺 = 缺件表();
  assert.deepEqual(缺, [], `缺件：${缺.map((项) => `${项.车型}:${项.零件}`).join(', ')}`);
  for (const 型 of 车型表) {
    const 有 = new Set(取车型零件(型).map((项) => 项.零件));
    for (const 零件 of 车型必备零件) assert.ok(有.has(零件), `${型} 缺 ${零件}`);
  }
});

test('载具零件_尺寸为正且材质族存在且保留至少一个LOD档', () => {
  const 违规 = 零件表违规();
  assert.deepEqual(违规, [], 违规.join('\n'));
  for (const 型 of 车型表) {
    for (const 项 of 取车型零件(型)) {
      assert.ok(项.尺寸.every((值) => 值 > 0), `${型}:${项.零件} 尺寸非正`);
      assert.ok(项.保留档位.length > 0, `${型}:${项.零件} 未保留LOD档`);
    }
  }
});

test('载具零件_三型轮辐辐条数递增且每车型有轮辐与胎件', () => {
  assert.equal(辐条型表.五辐.辐条数, 5);
  assert.ok(辐条型表.多辐.辐条数 > 辐条型表.五辐.辐条数);
  assert.ok(辐条型表.密辐.辐条数 > 辐条型表.多辐.辐条数);
  for (const 型 of 车型表) {
    const 零件 = 取车型零件(型).map((项) => 项.零件);
    assert.ok(零件.includes('轮辐'), `${型} 缺轮辐`);
    assert.ok(零件.includes('胎壁'), `${型} 缺胎壁`);
    assert.ok(零件.includes('胎纹'), `${型} 缺胎纹`);
    assert.ok(Object.hasOwn(辐条型表, 车型辐条型[型]), `${型} 辐条型非法`);
  }
});

test('载具LOD_距离阈值单调且分档边界正确', () => {
  assert.ok(载具LOD距离阈值米.近景 < 载具LOD距离阈值米.中景, '阈值必须单调递增');
  assert.ok(载具LOD距离阈值米.近景 > 0);
  assert.equal(取载具LOD档(0), '近景');
  assert.equal(取载具LOD档(载具LOD距离阈值米.近景), '近景');
  assert.equal(取载具LOD档(载具LOD距离阈值米.近景 + 0.01), '中景');
  assert.equal(取载具LOD档(载具LOD距离阈值米.中景), '中景');
  assert.equal(取载具LOD档(载具LOD距离阈值米.中景 + 0.01), '远景');
  assert.equal(取载具LOD档(Number.NaN), '远景');
});

test('载具LOD_近景零件集合包含中景且中景包含远景', () => {
  for (const 型 of 车型表) {
    const 近 = new Set(档位保留零件(型, '近景'));
    const 中 = new Set(档位保留零件(型, '中景'));
    const 远 = new Set(档位保留零件(型, '远景'));
    for (const 零件 of 中) assert.ok(近.has(零件), `${型} 中景零件 ${零件} 不在近景`);
    for (const 零件 of 远) assert.ok(中.has(零件), `${型} 远景零件 ${零件} 不在中景`);
    assert.ok(近.size >= 中.size && 中.size >= 远.size);
  }
});

test('载具LOD_实例化合批drawCall不越预算而非实例化越界', () => {
  const 车辆 = 150;
  const 实例 = 估算载具drawCall(车辆, true);
  const 逐个 = 估算载具drawCall(车辆, false);
  assert.equal(实例, 每车材质组数 * 载具LOD档序.length);
  assert.ok(实例 <= 载具drawCall预算, `实例化 ${实例} 越过预算 ${载具drawCall预算}`);
  assert.ok(逐个 > 载具drawCall预算, `逐个 ${逐个} 本应越界`);
  assert.ok(实例 < 逐个, '实例化应显著少于逐个');
  assert.equal(载具drawCall越界(车辆, true), false);
  assert.equal(载具drawCall越界(车辆, false), true);
});

test('车灯_近光与远光互斥且夜间或雨天自动点亮', () => {
  const 远 = 计算车灯状态({ 夜间或雨天: true, 远光请求: true, 时刻秒: 0 });
  assert.equal(远.远光, true);
  assert.equal(远.近光, false, '远光时近光必须熄灭');
  const 近 = 计算车灯状态({ 夜间或雨天: true, 远光请求: false, 时刻秒: 0 });
  assert.equal(近.近光, true);
  assert.equal(近.远光, false);
  const 白天 = 计算车灯状态({ 夜间或雨天: false, 远光请求: true, 时刻秒: 0 });
  assert.equal(白天.近光, false);
  assert.equal(白天.远光, false);
});

test('车灯_刹车灯按减速度阈值点亮', () => {
  const 刹 = 计算车灯状态({ 夜间或雨天: false, 减速度: 车灯阈值.刹车触发减速度, 时刻秒: 0 });
  assert.equal(刹.刹车灯, true);
  const 未刹 = 计算车灯状态({ 夜间或雨天: false, 减速度: 车灯阈值.刹车触发减速度 - 0.01, 时刻秒: 0 });
  assert.equal(未刹.刹车灯, false);
  assert.ok(刹.发光强度 >= 0.8);
});

test('车灯_转向灯按相位闪烁且双闪覆盖左右转向', () => {
  const 周期 = 车灯阈值.闪烁周期秒;
  const 亮 = 计算车灯状态({ 夜间或雨天: false, 转向: -1, 时刻秒: 0 });
  assert.equal(亮.左转灯, true);
  const 灭 = 计算车灯状态({ 夜间或雨天: false, 转向: -1, 时刻秒: 周期 * 0.75 });
  assert.equal(灭.左转灯, false);
  const 右 = 计算车灯状态({ 夜间或雨天: false, 转向: 1, 时刻秒: 0 });
  assert.equal(右.右转灯, true);
  assert.equal(右.左转灯, false);
  const 闪光 = 计算车灯状态({ 夜间或雨天: false, 转向: -1, 双闪: true, 时刻秒: 0 });
  assert.equal(闪光.左转灯, true);
  assert.equal(闪光.右转灯, true);
  assert.equal(闪光.双闪, true);
});

test('车灯_警灯红蓝交替且总开关关闭全部熄灭', () => {
  const 红 = 计算车灯状态({ 夜间或雨天: true, 警灯: true, 时刻秒: 0 });
  assert.equal(红.警灯红, true);
  assert.equal(红.警灯蓝, false);
  const 蓝 = 计算车灯状态({ 夜间或雨天: true, 警灯: true, 时刻秒: 车灯阈值.警灯周期秒 * 0.75 });
  assert.equal(蓝.警灯红, false);
  assert.equal(蓝.警灯蓝, true);
  const 关 = 计算车灯状态({ 夜间或雨天: true, 远光请求: true, 减速度: 9, 时刻秒: 0, 总开关: false });
  assert.equal(关.发光强度, 0);
  assert.equal(关.近光, false);
  assert.equal(关.远光, false);
});

test('车灯_自动开灯按时段与雨量判定', () => {
  assert.equal(自动开灯('夜晚', 0), true);
  assert.equal(自动开灯('深夜', 0), true);
  assert.equal(自动开灯('黄昏', 0), true);
  assert.equal(自动开灯('白天', 车灯阈值.雨天开灯雨量), true);
  assert.equal(自动开灯('白天', 0), false);
});
