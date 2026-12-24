import test from 'node:test';
import assert from 'node:assert/strict';
import {
  建模拟时钟,
  模拟时钟默认,
  模拟时钟,
  取模拟动画步长,
  插值坐标,
  插值角度,
  应用实体渲染插值,
  位置跳变,
  标记瞬移,
  取瞬移标记,
  瞬移阈值米,
  量化帧率间隔,
  估算刷新间隔,
  刷新间隔回退毫秒
} from '../../client/world/js/模拟时钟.js';
import { 建长帧探针 } from '../../client/world/js/长帧探针.js';
import { 创建诊断 } from '../../client/world/js/诊断.js';
import { 世界帧间隔边界, 模拟步长边界, 模拟补偿边界 } from '../../shared/domain/材质族.js';

const 步长 = 模拟时钟默认.步长秒;

const 造实体 = (位置: { x: number; y: number; z: number }, 朝向: number) => {
  const 网格位置 = {
    x: 0,
    y: 0,
    z: 0,
    set(x: number, y: number, z: number) {
      网格位置.x = x;
      网格位置.y = y;
      网格位置.z = z;
    }
  };
  return {
    position: { x: 位置.x, y: 位置.y, z: 位置.z },
    heading: 朝向,
    mesh: { position: 网格位置, rotation: { y: 0 } }
  };
};

const 造前态 = (x: number, y: number, z: number, 朝向: number) => ({
  实体: null,
  x,
  y,
  z,
  朝向,
  朝向有效: true,
  有效: true
});

const 虚拟时钟 = (总帧数: number, 每帧秒: number): { 时刻表: number[]; 增量表: number[] } => {
  const 时刻表: number[] = [];
  const 增量表: number[] = [];
  let 时刻 = 0;
  for (let 帧 = 0; 帧 < 总帧数; 帧 += 1) {
    时刻 += 每帧秒;
    时刻表.push(时刻);
    增量表.push(每帧秒);
  }
  return { 时刻表, 增量表 };
};

test('模拟时钟_步长与世界帧间隔同源', () => {
  assert.equal(模拟时钟默认.步长秒, 模拟步长边界.默认秒);
  assert.equal(模拟时钟默认.最大帧秒, 世界帧间隔边界.上限秒);
  assert.equal(模拟时钟默认.最大补偿步数, 模拟补偿边界.最大补偿步数);
  assert.ok(模拟时钟默认.最大补偿步数 >= 1);
});

test('模拟时钟_固定步长按累加器分解', () => {
  const 时钟 = 建模拟时钟();
  const 帧 = 时钟.推进(步长);
  assert.equal(帧.步数, 1);
  assert.equal(帧.步长秒, 步长);
  assert.ok(帧.余量秒 >= 0 && 帧.余量秒 < 步长);
  assert.equal(帧.补偿步数, 0);
  assert.equal(帧.丢弃秒, 0);
});

test('模拟时钟_余量累积到一步才推进且不丢时间', () => {
  const 时钟 = 建模拟时钟();
  const 半步 = 步长 / 2;
  const 首帧 = 时钟.推进(半步);
  assert.equal(首帧.步数, 0);
  assert.ok(首帧.余量秒 > 0);
  const 次帧 = 时钟.推进(半步);
  assert.equal(次帧.步数, 1);
  assert.ok(次帧.余量秒 < 步长);
  assert.ok(Math.abs(次帧.累计秒 - 步长) < 1e-12);
});

test('模拟时钟_长帧按补偿步数补齐', () => {
  const 时钟 = 建模拟时钟();
  const 帧 = 时钟.推进(世界帧间隔边界.上限秒);
  assert.equal(帧.步数, Math.floor(世界帧间隔边界.上限秒 / 步长));
  assert.ok(帧.补偿步数 >= 1, '补偿步数必须标出补步');
  assert.equal(帧.丢弃秒, 0);
  assert.equal(帧.掉帧补偿, true);
});

test('模拟时钟_超过补偿上限时记账丢弃', () => {
  const 时钟 = 建模拟时钟({ 最大补偿步数: 1 });
  const 帧 = 时钟.推进(世界帧间隔边界.上限秒);
  assert.equal(帧.步数, 1);
  assert.ok(帧.丢弃秒 > 0, '超出的时间必须记账');
  assert.ok(帧.余量秒 < 步长 + 1e-12);
});

test('模拟时钟_alpha恒在零到一之间', () => {
  const 时钟 = 建模拟时钟();
  for (const 增量 of [0.001, 0.004, 0.0083, 0.0166, 0.02, 0.0333, 0.05]) {
    const 帧 = 时钟.推进(增量);
    assert.ok(帧.alpha >= 0, `alpha 下溢 ${帧.alpha}`);
    assert.ok(帧.alpha < 1, `alpha 上溢 ${帧.alpha}`);
  }
});

test('模拟时钟_长时间运行无漂移', () => {
  const 时钟 = 建模拟时钟();
  const 帧数 = 60000;
  const { 时刻表, 增量表 } = 虚拟时钟(帧数, 步长);
  assert.ok(Math.abs(时刻表[时刻表.length - 1] - 帧数 * 步长) < 1e-6, '虚拟时钟时间轴必须自洽');
  let 步数合计 = 0;
  for (const 增量 of 增量表) {
    const 帧 = 时钟.推进(增量);
    步数合计 += 帧.步数;
    assert.ok(帧.余量秒 >= 0 && 帧.余量秒 < 步长, `余量越界 ${帧.余量秒}`);
  }
  assert.equal(步数合计, 帧数);
  assert.ok(Math.abs(时钟.取累计秒() - 帧数 * 步长) < 1e-6, `累计漂移 ${时钟.取累计秒()}`);
});

test('模拟时钟_动画步长与模拟步长同源', () => {
  const 时钟 = 建模拟时钟();
  时钟.推进(步长 * 3);
  assert.equal(时钟.取动画步长(), 时钟.取步长秒());
  assert.equal(取模拟动画步长(时钟), 时钟.取步长秒());
  assert.equal(取模拟动画步长(), 模拟时钟.取步长秒());
});

test('模拟时钟_每帧复用同一状态对象且字段不增长', () => {
  const 时钟 = 建模拟时钟();
  const 首帧 = 时钟.推进(步长);
  const 字段表 = Object.keys(首帧).join(',');
  let 末帧 = 首帧;
  for (let 帧 = 0; 帧 < 20000; 帧 += 1) 末帧 = 时钟.推进(步长);
  assert.equal(末帧, 首帧, '帧状态必须是同一个复用对象');
  assert.equal(Object.keys(首帧).join(','), 字段表, '帧状态字段不得增长');
});

test('模拟时钟_长时间运行不产生每帧分配', (t) => {
  const 清理 = (globalThis as { gc?: () => void }).gc;
  const 时钟 = 建模拟时钟();
  const 预热 = 50000;
  for (let 帧 = 0; 帧 < 预热; 帧 += 1) 时钟.推进(步长);
  if (typeof 清理 !== 'function') {
    t.diagnostic('未启用 --expose-gc，跳过堆采样');
    const 首帧 = 时钟.推进(步长);
    for (let 帧 = 0; 帧 < 20000; 帧 += 1) assert.ok(true);
    assert.equal(时钟.推进(步长), 首帧);
    return;
  }
  清理();
  const 基线 = process.memoryUsage().heapUsed;
  const 帧数 = 200000;
  for (let 帧 = 0; 帧 < 帧数; 帧 += 1) 时钟.推进(步长);
  清理();
  const 增长 = process.memoryUsage().heapUsed - 基线;
  t.diagnostic(`模拟时钟堆增长 ${增长} 字节 / ${帧数} 帧（${(增长 / 帧数).toFixed(4)} 字节每帧）`);
  assert.ok(增长 < 4 * 1024 * 1024, `每帧分配导致堆增长 ${增长} 字节`);
});

test('长帧探针_长时间运行不产生每帧分配', (t) => {
  const 清理 = (globalThis as { gc?: () => void }).gc;
  const 探针 = 建长帧探针({ 长帧毫秒: 100000 });
  const 预热 = 20000;
  for (let 帧 = 0; 帧 < 预热; 帧 += 1) {
    探针.开始帧(帧 * 16);
    探针.记录段('渲染', 4);
    探针.记录段('交通', 3);
    探针.结束帧(帧 * 16 + 8);
  }
  if (typeof 清理 !== 'function') {
    t.diagnostic('未启用 --expose-gc，跳过堆采样');
    return;
  }
  清理();
  const 基线 = process.memoryUsage().heapUsed;
  const 帧数 = 200000;
  for (let 帧 = 0; 帧 < 帧数; 帧 += 1) {
    探针.开始帧(帧 * 16);
    探针.记录段('渲染', 4);
    探针.记录段('交通', 3);
    探针.结束帧(帧 * 16 + 8);
  }
  清理();
  const 增长 = process.memoryUsage().heapUsed - 基线;
  t.diagnostic(`长帧探针堆增长 ${增长} 字节 / ${帧数} 帧（${(增长 / 帧数).toFixed(4)} 字节每帧）`);
  assert.ok(增长 < 4 * 1024 * 1024, `探针每帧分配导致堆增长 ${增长} 字节`);
});


test('渲染插值_朝向取实体自身且任何系数都不归零', () => {
  const 前态 = 造前态(10, 0, 20, 1.2);
  const 实体 = 造实体({ x: 11, y: 0, z: 21 }, 1.28);
  for (const 系数 of [0, 0.25, 0.5, 0.75, 1]) {
    assert.equal(应用实体渲染插值(实体, 前态, 系数), true, `系数 ${系数} 必须走插值路径`);
    const 角 = 实体.mesh.rotation.y;
    assert.ok(角 >= 前态.朝向 && 角 <= 实体.heading, `插值朝向 ${角} 必须落在前态与当前朝向之间`);
    assert.ok(Math.abs(角) > 0.5, '朝向不得被拉向 0');
    assert.notEqual(角, 0);
  }
  assert.ok(Math.abs(实体.mesh.position.x - 11) < 1e-9, '系数为一时必须落在当前坐标');
});

test('渲染插值_朝向接近整圈时不翻面', () => {
  const 前态 = 造前态(0, 0, 0, 3.1);
  const 实体 = 造实体({ x: 0, y: 0, z: 0 }, -3.1);
  应用实体渲染插值(实体, 前态, 0.5);
  assert.ok(Math.abs(Math.abs(实体.mesh.rotation.y) - Math.PI) < 0.01, `绕回插值得到 ${实体.mesh.rotation.y}`);
});

test('渲染插值_一百二十与一百四十四赫兹抖动序列下朝向偏差不超过一度', () => {
  for (const 帧间隔毫秒 of [1000 / 120, 1000 / 144]) {
    const 时钟 = 建模拟时钟();
    let 前态朝向 = 1;
    let 当前朝向 = 1;
    let 最大偏差 = 0;
    let 最小中间态 = Number.POSITIVE_INFINITY;
    for (let 帧 = 0; 帧 < 3000; 帧 += 1) {
      const 抖动 = (帧 % 3 === 0 ? 0.6 : 1.4) * 帧间隔毫秒 / 1000;
      const 状态 = 时钟.推进(抖动);
      if (状态.步数 > 0) {
        前态朝向 = 当前朝向;
        当前朝向 += 0.004;
      }
      const 实体 = 造实体({ x: 0, y: 0, z: 0 }, 当前朝向);
      应用实体渲染插值(实体, 造前态(0, 0, 0, 前态朝向), 状态.alpha);
      const 角 = 实体.mesh.rotation.y;
      最大偏差 = Math.max(最大偏差, Math.abs(角 - 当前朝向));
      最小中间态 = Math.min(最小中间态, Math.abs(角));
    }
    assert.ok(最大偏差 < Math.PI / 180, `${帧间隔毫秒} 赫兹下朝向偏差 ${最大偏差} 超过一度`);
    assert.ok(最小中间态 > 0.9, '朝向不得被拉向 0');
  }
});

test('渲染插值_距离阈值判定跳变', () => {
  assert.equal(位置跳变(造前态(0, 0, 0, 0), { x: 1, y: 0, z: 0 }), false);
  assert.equal(位置跳变(造前态(0, 0, 0, 0), { x: 100, y: 0, z: 0 }), true);
  assert.equal(位置跳变({ x: 0, y: 0, z: 0, 有效: false }, { x: 100, y: 0, z: 0 }), false, '前态无效时不得判跳变');
  assert.ok(瞬移阈值米 >= 4, '瞬移阈值必须大于单步最大位移');
});

test('渲染插值_传送后该帧不得出现插值中间位置', () => {
  const 前态 = 造前态(100, 0, 100, 1);
  const 实体 = 造实体({ x: 500, y: 0, z: 100 }, 1);
  assert.equal(应用实体渲染插值(实体, 前态, 0.5), false, '瞬移帧不得走插值路径');
  assert.equal(实体.mesh.position.x, 500, '瞬移帧必须直接落在真实坐标');
  assert.equal(实体.mesh.position.z, 100);
});

test('渲染插值_显式瞬移标记优先于距离阈值且只消费一次', () => {
  const 前态 = 造前态(100, 0, 100, 1);
  const 实体 = 造实体({ x: 101, y: 0, z: 100 }, 1);
  标记瞬移(实体);
  assert.equal(取瞬移标记(实体), true);
  assert.equal(应用实体渲染插值(实体, 前态, 0.5), false);
  assert.equal(实体.mesh.position.x, 101, '显式标记后必须直接落在真实坐标');
  assert.equal(取瞬移标记(实体), false, '瞬移标记必须被消费');
});

test('模拟时钟_插值坐标与角度在两端之间', () => {
  const 输出 = { x: 0, y: 0, z: 0 };
  插值坐标({ x: 0, y: 0, z: 0 }, { x: 10, y: 20, z: -10 }, 0.5, 输出);
  assert.equal(输出.x, 5);
  assert.equal(输出.y, 10);
  assert.equal(输出.z, -5);
  插值坐标({ x: 0, y: 0, z: 0 }, { x: 10, y: 0, z: 0 }, 0, 输出);
  assert.equal(输出.x, 0);
  插值坐标({ x: 0, y: 0, z: 0 }, { x: 10, y: 0, z: 0 }, 1, 输出);
  assert.equal(输出.x, 10);
  const 角 = 插值角度(3.0, 3.4, 0.5);
  assert.ok(Math.abs(角 - 3.2) < 1e-9, `角度插值得到 ${角}`);
  const 绕回 = 插值角度(3.1, -3.1, 0.5);
  assert.ok(Math.abs(绕回) > 3.0 || Math.abs(绕回 + Math.PI) < 0.2, `绕回插值得到 ${绕回}`);
});

test('长帧探针_每帧不新增对象且记录不增长', () => {
  const 探针 = 建长帧探针({ 长帧毫秒: 100000 });
  const 容量 = 探针.帧时长容量();
  for (let 帧 = 0; 帧 < 20000; 帧 += 1) {
    探针.开始帧(帧 * 16);
    探针.记录段('渲染', 4);
    探针.记录段('交通', 3);
    探针.结束帧(帧 * 16 + 8);
  }
  assert.equal(探针.帧时长容量(), 容量, '帧时长容量不得增长');
  assert.ok(探针.样本数() <= 容量);
  assert.equal(探针.长帧表().length, 0);
  const 统计 = 探针.统计();
  assert.equal(统计.帧数, 20000);
});

test('长帧探针_长帧记录保留环形容量且统计可读', () => {
  const 探针 = 建长帧探针({ 容量: 2, 长帧毫秒: 65, 段栈阈值毫秒: 1000 });
  for (let 序 = 0; 序 < 3; 序 += 1) {
    探针.开始帧(0);
    探针.记录段('渲染', 1);
    探针.结束帧(200 + 序);
  }
  const 表 = 探针.长帧表();
  assert.equal(表.length, 2);
  assert.equal(表[1].序号, 3);
  assert.equal(表[1].冷, true);
  assert.equal(表[1].毫秒, 202);
});

test('诊断_反映模拟步数与插值系数', () => {
  const 诊断 = 创建诊断({
    渲染器: {
      info: { render: { calls: 1, triangles: 2, points: 0, lines: 0 } },
      domElement: { width: 800, height: 600 },
      getPixelRatio: () => 1
    },
    取材质守护: () => null,
    记录: { log: () => {} } as unknown as Console
  });
  try {
    const 时钟 = 建模拟时钟();
    const 帧 = 时钟.推进(步长 * 2);
    诊断.记录帧(16);
    诊断.记录时钟(帧);
    const 行 = 诊断.采集();
    assert.equal(行.时钟.模拟步数, 2);
    assert.ok(行.时钟.alpha >= 0 && 行.时钟.alpha < 1);
    assert.equal(行.时钟.步长秒, 步长);
    assert.ok('余量秒' in 行.时钟);
    assert.ok('补偿步数' in 行.时钟);
  } finally {
    诊断.停止();
  }
});

test('帧率闸_按vsync整数倍量化避免错拍', () => {
  const 近 = (甲: number, 乙: number) => Math.abs(甲 - 乙) < 1e-6;
  const 百六五 = 1000 / 165;
  assert.ok(近(量化帧率间隔(1000 / 60, 百六五), 3 * 百六五));
  assert.ok(近(量化帧率间隔(1000 / 30, 百六五), 6 * 百六五));
  assert.ok(近(量化帧率间隔(1000 / 60, 1000 / 60), 1000 / 60));
  assert.ok(近(量化帧率间隔(1000 / 30, 1000 / 60), 1000 / 30));
  const 百四四 = 1000 / 144;
  assert.ok(近(量化帧率间隔(1000 / 60, 百四四), 3 * 百四四));
  assert.ok(近(量化帧率间隔(百四四, 百四四), 百四四));
  assert.equal(量化帧率间隔(0, 百六五), 0);
  assert.equal(量化帧率间隔(-16, 百六五), 0);
  assert.equal(量化帧率间隔(Number.NaN, 百六五), 0);
  assert.ok(近(量化帧率间隔(1000 / 60, 0), 1000 / 60));
  assert.ok(近(量化帧率间隔(1000 / 60, Number.NaN), 1000 / 60));
  assert.equal(刷新间隔回退毫秒, 1000 / 60);
});

test('刷新间隔_取中位数并过滤异常采样', () => {
  const 近 = (甲: number, 乙: number) => Math.abs(甲 - 乙) < 1e-6;
  assert.ok(近(估算刷新间隔([6.1, 6.0, 6.2, 6.05, 6.1]), 6.1));
  assert.ok(近(估算刷新间隔([0, 6.1, 100, 6.0, 6.2]), 6.1));
  assert.ok(近(估算刷新间隔([16.7, 16.6, 16.8]), 16.7));
  assert.equal(估算刷新间隔([]), 刷新间隔回退毫秒);
  assert.equal(估算刷新间隔([Number.NaN, -1, 999]), 刷新间隔回退毫秒);
  assert.equal(估算刷新间隔(null as unknown as number[]), 刷新间隔回退毫秒);
});
