import { test } from 'node:test';
import assert from 'node:assert/strict';
import { 篮筐点位表, 篮筐命中半径, 篮筐最小间距, 按编号取篮筐, 最近篮筐锚点, 计算篮筐进度 } from '../../shared/domain/篮筐点位.js';
import { 篮球场地, 篮筐注册表, 篮筐总数, 篮筐达标数 } from '../../shared/domain/篮球场地.js';
import { 城市边界, 约束世界坐标, 是可行走陆地, 是水域坐标, 水面高度 } from '../../shared/domain/罪恶都市世界.js';

const 主篮筐 = 篮筐注册表[0];

function 全部编号(): string[] {
  return 篮筐点位表.map((锚点) => 锚点.id);
}

test('篮筐点位表_总数为一百', () => {
  assert.equal(篮筐点位表.length, 100);
  assert.equal(篮筐点位表.length, 篮筐总数);
});

test('篮筐点位表_编号唯一', () => {
  const 编号们 = 全部编号();
  assert.equal(new Set(编号们).size, 100);
});

test('篮筐点位表_首个沿用现有真实篮筐', () => {
  const 首个 = 篮筐点位表[0];
  assert.equal(首个.id, '篮筐-01');
  assert.equal(首个.id, 主篮筐.id);
  assert.equal(首个.x, 主篮筐.x);
  assert.equal(首个.z, 主篮筐.z);
  assert.equal(首个.x, 篮球场地.中心X);
  assert.equal(首个.z, 篮球场地.中心Z);
  assert.equal(首个.真实点位, true);
});

test('篮筐点位表_其余九十九个是派生点位', () => {
  const 派生 = 篮筐点位表.filter((锚点) => !锚点.真实点位);
  assert.equal(派生.length, 99);
  for (const 锚点 of 派生) assert.equal(锚点.id === 主篮筐.id, false);
});

test('篮筐点位表_来源统一标注为派生可玩数据', () => {
  for (const 锚点 of 篮筐点位表) assert.equal(锚点.来源, '当前街区派生的可玩数据');
  for (const 锚点 of 篮筐点位表) assert.equal(锚点.派生依据.length > 0, true, `${锚点.id} 缺派生依据`);
});

test('篮筐点位表_命中半径为正数', () => {
  assert.ok(篮筐命中半径 > 0);
  for (const 锚点 of 篮筐点位表) assert.equal(锚点.命中半径, 篮筐命中半径);
});

test('篮筐点位表_坐标在边界内且已被约束收敛', () => {
  for (const 锚点 of 篮筐点位表) {
    assert.ok(锚点.x >= 城市边界.最小X && 锚点.x <= 城市边界.最大X, `${锚点.id} x 越界`);
    assert.ok(锚点.z >= 城市边界.最小Z && 锚点.z <= 城市边界.最大Z, `${锚点.id} z 越界`);
    const 约束 = 约束世界坐标({ x: 锚点.x, z: 锚点.z });
    assert.equal(约束.x, 锚点.x, `${锚点.id} x 未收敛`);
    assert.equal(约束.z, 锚点.z, `${锚点.id} z 未收敛`);
  }
});

test('篮筐点位表_全部落在可行走陆地', () => {
  for (const 锚点 of 篮筐点位表) assert.equal(是可行走陆地({ x: 锚点.x, y: 0, z: 锚点.z }), true, `${锚点.id} 不在陆地`);
});

test('篮筐点位表_全部不是水域坐标', () => {
  for (const 锚点 of 篮筐点位表) assert.equal(是水域坐标({ x: 锚点.x, y: 水面高度, z: 锚点.z }), false, `${锚点.id} 落在水里`);
});

test('篮筐点位表_任意两个间距不小于二十四米', () => {
  assert.equal(篮筐最小间距, 24);
  let 最小 = Number.POSITIVE_INFINITY;
  for (let 甲 = 0; 甲 < 篮筐点位表.length; 甲++) {
    for (let 乙 = 甲 + 1; 乙 < 篮筐点位表.length; 乙++) {
      const 距离 = Math.hypot(篮筐点位表[甲].x - 篮筐点位表[乙].x, 篮筐点位表[甲].z - 篮筐点位表[乙].z);
      assert.ok(距离 >= 篮筐最小间距, `${篮筐点位表[甲].id} 与 ${篮筐点位表[乙].id} 只有 ${距离.toFixed(2)} 米`);
      最小 = Math.min(最小, 距离);
    }
  }
  assert.ok(最小 >= 篮筐最小间距);
});

test('篮筐点位表_分布在现有街区范围内而不是挤在一角', () => {
  const xs = 篮筐点位表.map((锚点) => 锚点.x);
  const zs = 篮筐点位表.map((锚点) => 锚点.z);
  assert.ok(Math.max(...xs) - Math.min(...xs) >= 1000, `x 跨度只有 ${(Math.max(...xs) - Math.min(...xs)).toFixed(0)} 米`);
  assert.ok(Math.max(...zs) - Math.min(...zs) >= 1000, `z 跨度只有 ${(Math.max(...zs) - Math.min(...zs)).toFixed(0)} 米`);
  const 象限 = new Set(篮筐点位表.map((锚点) => `${锚点.x >= 0 ? 1 : 0}${锚点.z >= 0 ? 1 : 0}`));
  assert.equal(象限.size, 4);
});

test('篮筐点位表_编号格式统一', () => {
  assert.equal(篮筐点位表[0].id, '篮筐-01');
  assert.equal(篮筐点位表[1].id, '篮筐-02');
  assert.equal(篮筐点位表[98].id, '篮筐-99');
  assert.equal(篮筐点位表[99].id, '篮筐-100');
  for (const 锚点 of 篮筐点位表) assert.equal(/^篮筐-\d{2,3}$/.test(锚点.id), true, `${锚点.id} 格式不符`);
});

test('进度_空集合为零且不达标', () => {
  const 进度 = 计算篮筐进度([]);
  assert.equal(进度.已进数, 0);
  assert.equal(进度.总数, 100);
  assert.equal(进度.达标数, 90);
  assert.equal(进度.是否达标, false);
  assert.equal(进度.未进篮筐.length, 100);
  assert.equal(进度.重复上报.length, 0);
  assert.equal(进度.未知编号.length, 0);
});

test('进度_八十九个不达标', () => {
  const 进度 = 计算篮筐进度(全部编号().slice(0, 89));
  assert.equal(进度.已进数, 89);
  assert.equal(进度.是否达标, false);
  assert.equal(进度.未进篮筐.length, 11);
});

test('进度_九十个刚好达标', () => {
  const 进度 = 计算篮筐进度(全部编号().slice(0, 90));
  assert.equal(进度.已进数, 90);
  assert.equal(进度.是否达标, true);
  assert.equal(进度.未进篮筐.length, 10);
});

test('进度_全部投进后未进列表为空', () => {
  const 进度 = 计算篮筐进度(全部编号());
  assert.equal(进度.已进数, 100);
  assert.equal(进度.是否达标, true);
  assert.deepEqual(进度.未进篮筐, []);
});

test('进度_重复上报不重复计数', () => {
  const 进度 = 计算篮筐进度([全部编号()[0], 全部编号()[0], 全部编号()[0]]);
  assert.equal(进度.已进数, 1);
  assert.deepEqual([...进度.重复上报], [全部编号()[0]]);
  assert.equal(进度.未进篮筐.length, 99);
  assert.equal(进度.是否达标, false);
});

test('进度_未知编号被忽略并单独列出', () => {
  const 进度 = 计算篮筐进度(['篮筐-999', '不存在的篮筐', 全部编号()[0]]);
  assert.equal(进度.已进数, 1);
  assert.deepEqual([...进度.未知编号].sort(), ['不存在的篮筐', '篮筐-999'].sort());
  assert.equal(进度.未进篮筐.includes('篮筐-999'), false);
});

test('进度_未进列表按点位表顺序且与已进互补', () => {
  const 跳过 = new Set(['篮筐-01', '篮筐-50', '篮筐-100']);
  const 进度 = 计算篮筐进度(全部编号().filter((编号) => !跳过.has(编号)));
  assert.equal(进度.已进数, 97);
  assert.deepEqual([...进度.未进篮筐], ['篮筐-01', '篮筐-50', '篮筐-100']);
  assert.equal(进度.未进篮筐.length + 进度.已进数, 进度.总数);
});

test('进度_数组与集合的输入结果一致', () => {
  const 编号们 = 全部编号().slice(0, 45);
  assert.deepEqual(计算篮筐进度(编号们), 计算篮筐进度(new Set(编号们)));
});

test('进度_纯函数连调两次完全一致', () => {
  const 编号们 = 全部编号().slice(0, 33);
  assert.deepEqual(计算篮筐进度(编号们), 计算篮筐进度(编号们));
});

test('进度_不修改输入数组', () => {
  const 编号们 = [...全部编号().slice(0, 5), 全部编号()[0]];
  const 快照 = [...编号们];
  计算篮筐进度(编号们);
  assert.deepEqual(编号们, 快照);
});

test('按编号取篮筐_已知返回未知为空', () => {
  const 首个 = 按编号取篮筐('篮筐-01');
  assert.notEqual(首个, null);
  assert.equal(首个!.x, 主篮筐.x);
  assert.equal(按编号取篮筐('篮筐-100')!.id, '篮筐-100');
  assert.equal(按编号取篮筐('篮筐-101'), null);
  assert.equal(按编号取篮筐(''), null);
  assert.equal(按编号取篮筐(null), null);
  assert.equal(按编号取篮筐(1), null);
});

test('最近篮筐锚点_范围内取最近且范围外为空', () => {
  const 目标 = 篮筐点位表[10];
  const 近 = 最近篮筐锚点(目标.x + 1, 目标.z + 1, 10);
  assert.equal(近?.id, 目标.id);
  assert.equal(最近篮筐锚点(目标.x, 目标.z, 0.5)?.id, 目标.id);
  assert.equal(最近篮筐锚点(目标.x + 5000, 目标.z + 5000, 10), null);
  assert.equal(最近篮筐锚点(Number.NaN, 0), null);
});

test('篮筐点位表_与篮球场地的总数与达标数一致', () => {
  assert.equal(篮筐总数, 篮筐点位表.length);
  assert.equal(篮筐达标数, 90);
  assert.equal(篮筐达标数 <= 篮筐点位表.length, true);
});
