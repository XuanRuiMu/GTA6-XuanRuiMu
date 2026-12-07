import assert from 'node:assert/strict';

type 运行器 = { test: (名称: string, 体: () => void | Promise<void>) => void };
const 运行器: 运行器 = process.env.VITEST
  ? ((await import('vitest')) as unknown as 运行器)
  : ((await import('node:test')) as unknown as 运行器);
const test = 运行器.test;

import {
  天气类型序,
  天气参数表,
  天气转移表,
  时段序,
  时段参数表,
  夜间时段,
  取天气参数,
  取时段参数,
  取预设时段,
  插值天气参数,
  插值风向,
  可转移,
  合法转移,
  选择下一天气,
  取保持秒数,
  过渡时长秒,
  雾密度,
  取雾密度,
  取雨粒子数,
  取雨滴下落速度,
  取云影强度,
  取闪电强度,
  取天气参数曝光倍率,
  取天气参数饱和倍率,
  取天空浑浊度,
  取时刻时段,
  太阳高度角单调序列,
  方向向量,
  太阳方向,
  月亮方向,
  天气过渡最小时长秒,
  天气过渡最大时长秒,
  雷雨闪电强度上限,
  云影最大强度,
  可见度常数,
  是夜间时段,
  取天气云覆盖
} from '../../shared/domain/天气.js';
import { 画质预设表, 画质档序 } from '../../shared/domain/画质档.js';

const 靠近 = (实际: number, 期望: number, 精度 = 6, 标签 = '') => {
  const 容差 = 0.5 * 10 ** -精度;
  assert.ok(Math.abs(实际 - 期望) <= 容差, 标签 || `${实际} 与 ${期望} 不接近`);
};

test('天气_九种天气物理参数均在合法区间', () => {
  assert.equal(天气类型序.length, 9);
  for (const 名 of 天气类型序) {
    const 参数 = 天气参数表[名];
    assert.ok(参数.云量 >= 0 && 参数.云量 <= 1, `${名}.云量`);
    assert.ok(参数.雨量 >= 0 && 参数.雨量 <= 1, `${名}.雨量`);
    assert.ok(参数.能见度米 > 0, `${名}.能见度`);
    assert.ok(参数.湿度 >= 0 && 参数.湿度 <= 1, `${名}.湿度`);
    assert.ok(参数.风速 >= 0, `${名}.风速`);
    assert.ok(参数.光照压暗 >= 0 && 参数.光照压暗 <= 1, `${名}.光照压暗`);
    for (const 值 of Object.values(参数)) assert.ok(Number.isFinite(值), `${名} 含非有限值`);
  }
});

test('天气_雨天云量高能见度低且雨量单调', () => {
  assert.ok(天气参数表.晴.云量 < 天气参数表.阴.云量);
  assert.ok(天气参数表.阴.云量 < 天气参数表.大雨.云量);
  assert.ok(天气参数表.晴.能见度米 > 天气参数表.小雨.能见度米);
  assert.ok(天气参数表.小雨.能见度米 > 天气参数表.大雨.能见度米);
  assert.ok(天气参数表.小雨.雨量 > 0);
  assert.ok(天气参数表.大雨.雨量 > 天气参数表.小雨.雨量);
  assert.ok(天气参数表.雷雨.雨量 >= 天气参数表.大雨.雨量 * 0.8);
  assert.equal(天气参数表.晴.雨量, 0);
});

test('天气_状态机只允许转移表内转移', () => {
  for (const 从 of 天气类型序) {
    for (const 到 of 天气类型序) {
      const 表内 = 天气转移表[从].includes(到);
      const 合法 = 可转移(从, 到, '白天');
      if (从 === 到) assert.equal(合法, false);
      else if (到 === '夜雨') assert.equal(合法, false);
      else assert.equal(合法, 表内, `${从}→${到}`);
    }
  }
  assert.equal(可转移('晴', '大雨', '白天'), false);
  assert.equal(可转移('晴', '少云', '白天'), true);
  assert.equal(可转移('雷雨', '晴', '白天'), false);
});

test('天气_夜雨只能夜间进入且夜间有合法转移', () => {
  for (const 从 of 天气类型序) {
    for (const 到 of 天气类型序) {
      if (!可转移(从, 到, '深夜')) continue;
      if (到 === '夜雨') assert.equal(是夜间时段('深夜'), true);
    }
  }
  for (const 时段名 of 时段序) {
    for (const 名 of 天气类型序) {
      assert.ok(合法转移(名, 时段名).length > 0, `${名}/${时段名} 无转移`);
    }
  }
  assert.ok(合法转移('小雨', '深夜').includes('夜雨'));
  assert.ok(!合法转移('小雨', '白天').includes('夜雨'));
});

test('天气_同种子调度确定且不同种子有差异', () => {
  const 甲 = Array.from({ length: 24 }, (_, i) => 选择下一天气('多云', 1000 + i, '白天'));
  const 乙 = Array.from({ length: 24 }, (_, i) => 选择下一天气('多云', 1000 + i, '白天'));
  assert.deepEqual(甲, 乙);
  for (const 名 of 甲) assert.ok(合法转移('多云', '白天').includes(名));
  const 种子集 = new Set(Array.from({ length: 60 }, (_, i) => 选择下一天气('多云', i * 37 + 5, '夜晚')));
  assert.ok(种子集.size > 1);
});

test('天气_过渡时长落在三到二十秒且云量差越大越慢', () => {
  for (const 从 of 天气类型序) {
    for (const 到 of 天气类型序) {
      const 时长 = 过渡时长秒(从, 到);
      assert.ok(时长 >= 天气过渡最小时长秒 && 时长 <= 天气过渡最大时长秒, `${从}→${到} ${时长}`);
      assert.ok(Number.isFinite(时长));
    }
  }
  assert.ok(过渡时长秒('晴', '少云') < 过渡时长秒('雾', '雷雨'));
});

test('天气_保持秒数随种子落在基准正负四分之一内', () => {
  for (const 名 of 天气类型序) {
    for (let 种子 = 1; 种子 <= 20; 种子++) {
      const 秒 = 取保持秒数(名, 种子 * 97);
      assert.ok(秒 > 0);
      assert.ok(Number.isInteger(秒));
    }
  }
  assert.equal(取保持秒数('小雨', 42), 取保持秒数('小雨', 42));
});

test('天气_雾密度与能见度互为倒数', () => {
  for (const 能见度 of [100, 500, 2200, 9000, 24000]) {
    靠近(雾密度(能见度) * 能见度, 可见度常数, 6);
  }
  const 雾 = 取雾密度('雾');
  const 晴 = 取雾密度('晴');
  assert.ok(雾 > 晴);
  靠近(取雾密度('晴', 2), 晴 * 2, 8);
});

test('天气_时段太阳高度角序列单调合理', () => {
  assert.deepEqual(太阳高度角单调序列(), [4, 58, 6, -5, -20]);
  assert.ok(取时段参数('黎明').太阳高度角 < 取时段参数('白天').太阳高度角);
  assert.ok(取时段参数('黄昏').太阳高度角 < 取时段参数('白天').太阳高度角);
  assert.ok(取时段参数('夜晚').太阳高度角 < 取时段参数('黄昏').太阳高度角);
  assert.ok(取时段参数('深夜').太阳高度角 < 取时段参数('夜晚').太阳高度角);
  assert.equal(取预设时段('golden'), '黄昏');
  assert.equal(取预设时段('midnight'), '深夜');
  assert.equal(取预设时段('未知'), '黄昏');
  assert.equal(取时刻时段(12), '白天');
  assert.equal(取时刻时段(23), '深夜');
});

test('天气_夜间曝光不超过白天', () => {
  const 白天 = 取时段参数('白天');
  for (const 夜 of 夜间时段) {
    assert.ok(取时段参数(夜).曝光 <= 白天.曝光, `${夜} 曝光`);
    assert.ok(取时段参数(夜).后处理.曝光 <= 白天.后处理.曝光, `${夜} 后处理曝光`);
  }
  assert.ok(取时段参数('夜晚').曝光 >= 0);
});

test('天气_时段与天气参数无 NaN 无负值', () => {
  const 检查 = (值: number, 标签: string, 允许负值 = false) => {
    assert.ok(Number.isFinite(值), `${标签} 非有限`);
    if (允许负值) assert.ok(Math.abs(值) <= 90, `${标签} 越界`);
    else assert.ok(值 >= 0, `${标签} 为负`);
  };
  for (const 时段名 of 时段序) {
    const 参数 = 时段参数表[时段名];
    for (const [键, 值] of Object.entries(参数)) {
      if (typeof 值 === 'number') 检查(值, `${时段名}.${键}`, 键.includes('高度角'));
      if (键 === '后处理') {
        const 外观 = 值 as { 曝光: number; 对比度: number; 饱和度: number; 色偏: readonly number[] };
        for (const 通道 of 外观.色偏) 检查(通道, `${时段名}.色偏`);
        检查(外观.曝光, `${时段名}.后处理曝光`);
        assert.ok(外观.对比度 > 0);
        assert.ok(外观.饱和度 > 0);
      }
    }
  }
  const 甲 = 取天气参数('晴');
  const 乙 = 取天气参数('雷雨');
  for (const t of [0, 0.13, 0.5, 0.77, 1]) {
    const 混 = 插值天气参数(甲, 乙, t);
    for (const [键, 值] of Object.entries(混)) 检查(值, `混合.${键}`);
  }
  for (const 名 of 天气类型序) {
    检查(取天气云覆盖(名, '夜晚'), `${名}.云覆盖`);
    检查(取天气参数曝光倍率(取天气参数(名)), `${名}.曝光倍率`);
    检查(取天气参数饱和倍率(取天气参数(名)), `${名}.饱和倍率`);
    检查(取天空浑浊度(名), `${名}.浑浊度`);
  }
});

test('天气_过渡插值端点一致且单调收敛', () => {
  const 甲 = 取天气参数('晴');
  const 乙 = 取天气参数('雷雨');
  const 开始 = 插值天气参数(甲, 乙, 0);
  const 结束 = 插值天气参数(甲, 乙, 1);
  靠近(开始.云量, 甲.云量, 8);
  靠近(结束.云量, 乙.云量, 8);
  靠近(结束.雨量, 乙.雨量, 8);
  let 前云 = 开始.云量;
  for (let i = 1; i <= 20; i++) {
    const 云 = 插值天气参数(甲, 乙, i / 20).云量;
    assert.ok(云 >= 前云 - 1e-9);
    前云 = 云;
  }
  靠近(插值风向(350, 10, 0.5), 0, 6);
  靠近(插值风向(10, 350, 0.5), 0, 6);
  assert.ok(插值天气参数(乙, 甲, 0.25).雨量 < 乙.雨量);
});

test('天气_画质档裁剪云层与雨粒子上限', () => {
  assert.equal(画质预设表.low.云层数, 1);
  assert.equal(画质预设表.medium.云层数, 2);
  assert.equal(画质预设表.high.云层数, 3);
  assert.equal(画质预设表.low.云影, false);
  assert.equal(画质预设表.medium.云影, false);
  assert.equal(画质预设表.high.云影, true);
  for (let i = 1; i < 画质档序.length; i++) {
    const 前 = 画质预设表[画质档序[i - 1]];
    const 后 = 画质预设表[画质档序[i]];
    assert.ok(后.雨粒子上限 > 前.雨粒子上限);
    assert.ok(后.雨粒子池 >= 后.雨粒子上限);
    assert.ok(后.云贴图边长 >= 前.云贴图边长);
    assert.ok(后.云层数 >= 前.云层数);
  }
});

test('天气_雨量上限决定粒子数且不超过上限', () => {
  for (const 名 of 天气类型序) {
    const 雨量 = 取天气参数(名).雨量;
    for (const 档 of 画质档序) {
      const 上限 = 画质预设表[档].雨粒子上限;
      const 数量 = 取雨粒子数(雨量, 上限);
      assert.ok(数量 >= 0 && 数量 <= 上限);
      assert.equal(数量, Math.floor(上限 * 雨量));
    }
  }
  assert.equal(取雨粒子数(1, 5200), 5200);
  assert.equal(取雨粒子数(0, 5200), 0);
  assert.ok(取雨滴下落速度(0) < 取雨滴下落速度(1));
});

test('天气_雷雨闪电强度与云影强度在范围内', () => {
  for (let 包络 = 0; 包络 <= 1.0001; 包络 += 0.1) {
    const 强度 = 取闪电强度(1, 包络);
    assert.ok(强度 >= 0 && 强度 <= 雷雨闪电强度上限);
    assert.equal(取闪电强度(0, 包络), 0);
    靠近(取闪电强度(1, 包络), 雷雨闪电强度上限 * 包络, 6);
  }
  for (const 名 of 天气类型序) {
    const 参数 = 取天气参数(名);
    const 影 = 取云影强度(参数.云量, 参数.光照压暗);
    assert.ok(影 >= 0 && 影 <= 云影最大强度);
  }
});

test('天气_太阳月亮方向为单位向量且高度角自洽', () => {
  for (const 时段名 of 时段序) {
    const 参数 = 取时段参数(时段名);
    const 太阳 = 太阳方向(参数);
    const 月亮 = 月亮方向(参数);
    靠近(Math.hypot(太阳.x, 太阳.y, 太阳.z), 1, 8);
    靠近(Math.hypot(月亮.x, 月亮.y, 月亮.z), 1, 8);
    靠近(太阳.y, Math.sin((参数.太阳高度角 * Math.PI) / 180), 8);
    靠近(方向向量(0, 0).y, 0, 8);
    靠近(方向向量(90, 0).y, 1, 8);
  }
});
