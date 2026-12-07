import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  帧预算表,
  子系统配额表,
  自适应参数,
  降载阶梯,
  累加降载,
  裁剪后处理,
  后处理降载顺序,
  后处理通道毫秒,
  剔除距离表,
  剔除档位倍率,
  划分剔除,
  计算合批,
  合批键,
  建帧统计,
  帧时间到帧率,
  档位目标帧率,
  档位目标帧时间,
  升档阈值帧时间,
  降档阈值帧时间,
  取帧预算,
  取子系统配额,
  屏幕占比下限表,
  type 预算档位,
  type 剔除候选
} from '../../shared/domain/性能预算.js';
import { 取水面画质, 取水面网格顶点数 } from '../../shared/domain/水面.js';
import { 画质档序 } from '../../shared/domain/画质档.js';

const 档位列表: 预算档位[] = [...画质档序];

test('性能预算_三档容量预算单调且逐档抬升', () => {
  const 字段 = ['GPU毫秒', 'drawCall上限', '可见三角形上限', '材质数上限', '纹理内存MB上限', '粒子上限'] as const;
  for (const 名 of 字段) {
    const 低 = 帧预算表.low[名];
    const 中 = 帧预算表.medium[名];
    const 高 = 帧预算表.high[名];
    assert.ok(低 < 中 && 中 < 高, `${名} 应逐档抬升：${低}/${中}/${高}`);
  }
  for (const 档位 of 档位列表) assert.equal(帧预算表[档位].档位, 档位);
  assert.equal(取帧预算('离谱').档位, 'medium');
  assert.equal(取帧预算(undefined).档位, 'medium');
});

test('性能预算_预算表只读防篡改', () => {
  assert.ok(Object.isFrozen(帧预算表));
  assert.ok(Object.isFrozen(帧预算表.high));
  assert.ok(Object.isFrozen(子系统配额表.medium.云));
  assert.ok(Object.isFrozen(自适应参数));
  assert.ok(Object.isFrozen(降载阶梯));
});

test('性能预算_子系统配额三档单调且不越总预算', () => {
  const 系统 = ['车流', '行人', '植被', '云', '雨', '水面', '贴花', '室内'] as const;
  type 系统名 = (typeof 系统)[number];
  const 计数 = (档位: 预算档位, 名: 系统名): number => {
    const 配 = 子系统配额表[档位][名] as unknown as Record<string, number>;
    for (const 键 of ['车辆数', '人数', '实例数', '层数', '粒子数', '顶点数', '并发数']) {
      if (Number.isFinite(配[键])) return 配[键];
    }
    return 0;
  };
  for (const 名 of 系统) {
    const 低数 = 计数('low', 名);
    const 中数 = 计数('medium', 名);
    const 高数 = 计数('high', 名);
    assert.ok(低数 <= 中数 && 中数 <= 高数, `${名} 配额应单调：${低数}/${中数}/${高数}`);
  }
  for (const 档位 of 档位列表) {
    const 配 = 子系统配额表[档位];
    const 绘制 = 系统.reduce((和, 名) => 和 + 配[名].drawCall, 0);
    const 毫秒 = 系统.reduce((和, 名) => 和 + 配[名].每帧毫秒, 0);
    assert.ok(绘制 <= 帧预算表[档位].drawCall上限, `${档位} 子系统绘制 ${绘制} 超过 ${帧预算表[档位].drawCall上限}`);
    assert.ok(毫秒 <= 帧预算表[档位].GPU毫秒, `${档位} 子系统 ${毫秒} ms 超过 ${帧预算表[档位].GPU毫秒} ms`);
  }
  assert.equal(取子系统配额('high').云.层数, 3);
});

test('性能预算_水面配额与水面画质表同源', () => {
  for (const 档位 of 档位列表) {
    assert.equal(子系统配额表[档位].水面.顶点数, 取水面网格顶点数(档位));
    assert.equal(子系统配额表[档位].水面.drawCall, 取水面画质(档位).预算.绘制调用);
    assert.equal(子系统配额表[档位].水面.每帧毫秒, 取水面画质(档位).预算.每帧毫秒);
  }
  assert.equal(子系统配额表.high.水面.顶点数, 61825);
});

test('性能预算_自适应阈值与参数自洽', () => {
  for (const 档位 of 档位列表) {
    assert.ok(升档阈值帧时间(档位) < 降档阈值帧时间(档位), `${档位} 升档帧时间必须小于降档帧时间，形成滞回带`);
    assert.ok(降档阈值帧时间(档位) - 升档阈值帧时间(档位) >= 2, `${档位} 滞回带过窄`);
    assert.ok(档位目标帧时间(档位) > 升档阈值帧时间(档位) && 档位目标帧时间(档位) < 降档阈值帧时间(档位));
  }
  assert.ok(档位目标帧率.low > 档位目标帧率.medium && 档位目标帧率.medium > 档位目标帧率.high, '目标帧率逐档下降');
  assert.ok(档位目标帧率.low < 自适应参数.目标帧率);
  assert.equal(自适应参数.升档滞回毫秒, 1.5);
  assert.ok(自适应参数.采样窗口帧数 > 0 && 自适应参数.滑动窗口容量 >= 自适应参数.采样窗口帧数);
  assert.ok(自适应参数.降档冷却帧数 >= 自适应参数.采样窗口帧数);
  assert.ok(自适应参数.升档冷却帧数 > 自适应参数.降档冷却帧数, '升档冷却必须比降档更长');
  assert.ok(自适应参数.判定窗口数 >= 2 && 自适应参数.升档额外窗口数 >= 1);
  assert.equal(自适应参数.最多降档档数, 画质档序.length - 1);
  assert.ok(自适应参数.每帧成本毫秒上限 <= 0.05);
  assert.ok(自适应参数.最小渲染缩放 < 自适应参数.最高渲染缩放);
});

test('性能预算_降载阶梯按粒子远景到阴影云层最后分辨率', () => {
  assert.equal(降载阶梯.length, 3);
  assert.deepEqual([...降载阶梯[0].作用], ['粒子', '远景']);
  assert.deepEqual([...降载阶梯[1].作用], ['阴影', '云层']);
  assert.deepEqual([...降载阶梯[2].作用], ['分辨率']);
  const 一级 = 累加降载(1);
  assert.ok(一级.粒子倍率 < 1 && 一级.远景物距倍率 < 1);
  assert.equal(一级.阴影刷新加, 0);
  assert.equal(一级.云层减, 0);
  assert.equal(一级.渲染缩放倍率, 1);
  const 二级 = 累加降载(2);
  assert.equal(二级.阴影刷新加, 1);
  assert.equal(二级.云层减, 1);
  assert.equal(二级.渲染缩放倍率, 1);
  const 三级 = 累加降载(3);
  assert.ok(三级.渲染缩放倍率 < 1);
  assert.ok(三级.粒子倍率 <= 二级.粒子倍率);
  assert.ok(累加降载(99).渲染缩放倍率 >= 0.5);
  assert.ok(累加降载(-1).粒子倍率 === 1);
  assert.ok(累加降载(4).云层减 === 三级.云层减);
});

test('性能预算_后处理按档关闭SSR与SSAO与景深', () => {
  const 低 = 裁剪后处理('low');
  assert.equal(低.标志.SSR, false);
  assert.equal(低.标志.SSAO, false);
  assert.equal(低.标志.景深, false);
  assert.ok(低.关闭.includes('SSR') && 低.关闭.includes('SSAO') && 低.关闭.includes('景深'));
  const 中 = 裁剪后处理('medium');
  assert.equal(中.标志.SSR, true);
  assert.equal(中.标志.SSAO, true);
  assert.equal(中.标志.景深, false);
  const 高 = 裁剪后处理('high');
  assert.deepEqual([...高.关闭], []);
  assert.equal(高.抗锯齿采样, 2);
  assert.equal(低.抗锯齿采样, 0);
});

test('性能预算_后处理降载顺序景深到SSAO到SSR', () => {
  assert.deepEqual([...后处理降载顺序], ['景深', 'SSAO', 'SSR']);
  const 一 = 裁剪后处理('high', 1);
  assert.equal(一.标志.景深, false);
  assert.equal(一.标志.SSAO, true);
  const 二 = 裁剪后处理('high', 2);
  assert.equal(二.标志.SSAO, false);
  assert.equal(二.标志.SSR, true);
  const 三 = 裁剪后处理('high', 3);
  assert.equal(三.标志.SSR, false);
  assert.ok(一.毫秒 < 裁剪后处理('high').毫秒);
  assert.ok(三.毫秒 < 二.毫秒 && 二.毫秒 < 一.毫秒);
  assert.equal(后处理通道毫秒.SSR > 后处理通道毫秒.景深, true);
});

test('性能预算_剔除距离表由预算派生且逐档放宽', () => {
  const 高 = 剔除距离表('high', 1000);
  assert.equal(高.远景米, 1000);
  const 中 = 剔除距离表('medium', 1000);
  const 低 = 剔除距离表('low', 1000);
  assert.ok(低.远景米 < 中.远景米 && 中.远景米 < 高.远景米);
  for (const 表 of [低, 中, 高]) assert.ok(表.近景米 < 表.中景米 && 表.中景米 < 表.远景米);
  assert.equal(剔除档位倍率.high, 1);
  assert.equal(剔除距离表('离谱', 800).远景米, 剔除距离表('medium', 800).远景米);
});

test('性能预算_分级剔除按预算裁剪数量单调', () => {
  const 候选: 剔除候选[] = Array.from({ length: 12 }, (_, 序) => ({
    距离: 100 + 序 * 60,
    屏幕占比: 0.02 - 序 * 0.001,
    三角形: 200000
  }));
  const 低 = 划分剔除(候选, 'low', 1000);
  const 中 = 划分剔除(候选, 'medium', 1000);
  const 高 = 划分剔除(候选, 'high', 1000);
  assert.ok(低.保留.length < 中.保留.length, `低预算保留 ${低.保留.length} 应少于中 ${中.保留.length}`);
  assert.ok(中.保留.length <= 高.保留.length);
  assert.ok(低.预算淘汰 > 0);
  assert.ok(低.保留三角形 <= 帧预算表.low.可见三角形上限);
  assert.ok(高.保留三角形 <= 帧预算表.high.可见三角形上限);
  assert.equal(低.距离淘汰, 0);
  assert.equal(低.屏幕淘汰, 0);
});

test('性能预算_分级剔除先按距离再按屏幕占比', () => {
  const 候选: 剔除候选[] = [
    { 距离: 2000, 屏幕占比: 0.5, 三角形: 100 },
    { 距离: 900, 屏幕占比: 0.0001, 三角形: 100 },
    { 距离: 120, 屏幕占比: 0.0001, 三角形: 100 }
  ];
  const 结果 = 划分剔除(候选, 'medium', 1000);
  assert.equal(结果.距离淘汰, 1, '超出远景距离的项先被距离淘汰');
  assert.equal(结果.屏幕淘汰, 1, '远景里屏幕占比过小的项被屏幕占比淘汰');
  assert.deepEqual([...结果.保留], [2], '近景小物件不受屏幕占比门槛影响');
  assert.equal(结果.屏幕占比下限, 屏幕占比下限表.medium);
});

test('性能预算_合批按材质与图集分组并给出合批率', () => {
  const 统计 = 计算合批([
    { 材质键: '沥青', 网格数: 3, 三角形: 300 },
    { 材质键: '沥青', 网格数: 2, 三角形: 200 },
    { 材质键: '玻璃', 图集键: '图集甲', 网格数: 4, 三角形: 400 },
    { 材质键: '玻璃', 图集键: '图集乙', 网格数: 1, 三角形: 100 }
  ]);
  assert.equal(统计.原绘制, 10);
  assert.equal(统计.合批后绘制, 3);
  assert.equal(统计.合并组数, 2);
  assert.equal(统计.合批率, 0.7);
  assert.equal(统计.分组.length, 3);
  const 沥青 = 统计.分组.find((组) => 组.键 === 合批键('沥青'));
  assert.ok(沥青);
  assert.equal(沥青.网格数, 5);
  assert.equal(沥青.绘制数, 1);
  assert.equal(沥青.已合并, true);
  assert.equal(计算合批([]).合批率, 0);
  assert.equal(合批键('玻璃', '图集甲') === 合批键('玻璃', '图集乙'), false);
});

test('性能预算_帧统计滑动窗口算平均与p95且容量固定', () => {
  const 统计 = 建帧统计(20, 0.5);
  for (let i = 0; i < 10; i++) 统计.记录(10);
  for (let i = 0; i < 10; i++) 统计.记录(20);
  assert.equal(统计.样本数(), 20);
  assert.ok(Math.abs(统计.平均() - 15) < 1e-6);
  assert.ok(统计.p95() >= 19.5 && 统计.p95() <= 20.5, `p95 实测 ${统计.p95()}`);
  assert.equal(统计.容量(), 20);
  统计.记录(Number.NaN);
  统计.记录(0);
  assert.equal(统计.样本数(), 20, '非法帧时间不占样本');
  const 环 = 建帧统计(4, 0.5);
  for (const 值 of [1, 2, 3, 4, 5]) 环.记录(值);
  assert.equal(环.样本数(), 4);
  assert.ok(Math.abs(环.平均() - 3.5) < 1e-6);
  环.重置();
  assert.equal(环.样本数(), 0);
  assert.equal(环.p95(), 0);
});

test('性能预算_帧时间换算帧率', () => {
  assert.equal(帧时间到帧率(16), 62.5);
  assert.equal(帧时间到帧率(0), 0);
  assert.equal(帧时间到帧率(Number.NaN), 0);
  assert.ok(帧时间到帧率(40) < 帧时间到帧率(降档阈值帧时间('medium')));
  assert.ok(帧时间到帧率(10) > 帧时间到帧率(升档阈值帧时间('medium')));
});
