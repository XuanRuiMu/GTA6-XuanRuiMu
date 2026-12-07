import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  贴图集据,
  图集名表,
  标线条目表,
  取图集格UV,
  取图集条目UV,
  取标线纹理UV,
  取图集取样UV,
  斑马线格内条纹数,
  道路标线参数表,
  判定道路类型,
  路面点状贴花表,
  贴花深度偏移表,
  贴花深度偏移合法区间,
  贴花预算表,
  涂鸦布点参数,
  涂鸦笔触表,
  涂鸦笔触名表,
  涂鸦色板,
  涂鸦档位上限,
  掠射路面细节,
  掠射细节权重
} from '../../shared/domain/材质族.js';
import { 取标线布置 } from '../../client/world/js/路面标线.js';
import { 规划街面涂鸦 } from '../../client/world/js/街面涂鸦.js';
import {
  取材质库贴图,
  材质库统计,
  设置材质库各向异性上限,
  取材质库各向异性上限,
  设置材质库渲染器上限,
  释放材质库
} from '../../client/world/js/材质库.js';

type 段 = { x0: number; z0: number; x1: number; z1: number; nx: number; nz: number; 高: number; 种类: string; 键: number };

function 造墙(数量: number): 段[] {
  const 表: 段[] = [];
  for (let i = 0; i < 数量; i++) {
    表.push({ x0: i * 40, z0: 0, x1: i * 40 + 40, z1: 0, nx: 0, nz: 1, 高: 12, 种类: '临街', 键: i });
  }
  return 表;
}

test('图集格 UV 网格互不重叠且覆盖整张图集', () => {
  for (const 图集 of 图集名表) {
    const 据 = 贴图集据[图集];
    const 格表 = 据.条目.map((_, i) => 取图集格UV(图集, i));
    let 面积 = 0;
    for (const [u, v, w, h] of 格表) {
      assert.ok(u >= 0 && v >= 0 && u + w <= 1 + 1e-9 && v + h <= 1 + 1e-9, `${图集} 格越界`);
      面积 += w * h;
    }
    assert.ok(Math.abs(面积 - 1) < 1e-9, `${图集} 图集空洞 ${面积}`);
    for (let i = 0; i < 格表.length; i++) {
      for (let j = i + 1; j < 格表.length; j++) {
        const [au, av, aw, ah] = 格表[i];
        const [bu, bv, bw, bh] = 格表[j];
        const 交u = Math.max(0, Math.min(au + aw, bu + bw) - Math.max(au, bu));
        const 交v = Math.max(0, Math.min(av + ah, bv + bh) - Math.max(av, bv));
        assert.equal(交u * 交v, 0, `${图集} 第 ${i}/${j} 格重叠`);
      }
    }
    assert.equal(取图集条目UV(图集, 据.条目[0])[0], 0, `${图集} 首格未对齐`);
  }
});

test('每个标线条目的取样 UV 都落在自己的图集格内', () => {
  const 条目表 = Object.keys(标线条目表) as Array<keyof typeof 标线条目表>;
  assert.equal(条目表.length, 贴图集据.标线.条目.length);
  for (const 条目 of 条目表) {
    const [格u, 格v, 格宽, 格高] = 取图集条目UV('标线', 条目);
    const 规 = 标线条目表[条目];
    const [u0, u1, v0, v1] = 规.占用;
    assert.ok(u0 >= 0 && u1 <= 1 && v0 >= 0 && v1 <= 1 && u0 < u1 && v0 < v1, `${条目} 占用非法`);
    assert.ok(规.沿长重复米 > 0, `${条目} 缺沿长周期`);
    for (const 沿线 of [0, 0.37, 3.9, 123.5]) {
      for (const 带 of [0, 0.5, 1]) {
        const [u, v] = 取标线纹理UV(条目, 沿线, 带);
        assert.ok(u > 格u && u < 格u + 格宽, `${条目} 越出格 u`);
        assert.ok(v > 格v && v < 格v + 格高, `${条目} 越出格 v`);
      }
    }
  }
});

test('涂鸦八种笔触覆盖各自格且取样 UV 落在格内', () => {
  assert.equal(涂鸦笔触名表.length, 8);
  for (let 格 = 0; 格 < 贴图集据.涂鸦.条目.length; 格++) {
    const [格u, 格v, 格宽, 格高] = 取图集格UV('涂鸦', 格);
    for (const [局部u, 局部v] of [[0, 0], [0.5, 0.5], [1, 1]]) {
      const [u, v] = 取图集取样UV('涂鸦', 格, 局部u, 局部v);
      assert.ok(u >= 格u && u <= 格u + 格宽, `涂鸦格 ${格} u 越界`);
      assert.ok(v >= 格v && v <= 格v + 格高, `涂鸦格 ${格} v 越界`);
    }
    const 左下 = 取图集取样UV('涂鸦', 格, 0, 0);
    const 右上 = 取图集取样UV('涂鸦', 格, 1, 1);
    assert.ok(左下[0] < 右上[0] && 左下[1] < 右上[1], `涂鸦格 ${格} 轴序反了`);
    const 占 = 涂鸦笔触表[涂鸦笔触名表[格]].占用;
    assert.ok(占[0] >= 0 && 占[1] <= 1 && 占[2] >= 0 && 占[3] <= 1 && 占[1] - 占[0] > 0.2 && 占[3] - 占[2] > 0.2, `涂鸦笔触 ${涂鸦笔触名表[格]} 占用过小`);
    const 框内 = 取图集取样UV('涂鸦', 格, 占[0], 占[2]);
    const 框外 = 取图集取样UV('涂鸦', 格, 占[1], 占[3]);
    assert.ok(框外[0] > 框内[0] && 框外[1] > 框内[1], `涂鸦笔触 ${涂鸦笔触名表[格]} 占用与格不对齐`);
  }
});

test('标线纹理跨格内缩不出血，沿长按周期无缝循环', () => {
  for (const 条目 of ['虚线', '实线', '双黄线', '车位线', '双白线', '减速带']) {
    const 规 = 标线条目表[条目 as keyof typeof 标线条目表];
    const a = 取标线纹理UV(条目, 0, 0.5);
    const b = 取标线纹理UV(条目, 规.沿长重复米, 0.5);
    assert.ok(Math.abs(a[0] - b[0]) < 1e-9 && Math.abs(a[1] - b[1]) < 1e-9, `${条目} 周期不闭合`);
    const 中 = 取标线纹理UV(条目, 规.沿长重复米 * 0.5, 0.5);
    assert.ok(Math.abs(中[0] - a[0]) > 1e-4, `${条目} 半周期没有推进`);
  }
});

test('道路标线参数表覆盖两类道路且内部自洽', () => {
  for (const 类型 of ['大道', '街道'] as const) {
    const 参 = 道路标线参数表[类型];
    assert.ok(参.车道线宽米 > 0.08 && 参.车道线宽米 < 0.2);
    assert.ok(参.虚线占空 > 0.15 && 参.虚线占空 < 0.6);
    assert.ok(参.虚线期长米 > 6 && 参.虚线期长米 < 20);
    assert.ok(参.双黄线宽米 > 参.车道线宽米 * 2);
    assert.ok(参.停止线宽米 > 参.车道线宽米 * 2);
    assert.ok(参.斑马线占空 > 0.3 && 参.斑马线占空 < 0.7);
    assert.ok(参.斑马线深米 > 1.5 && 参.斑马线深米 < 4);
    assert.ok(参.箭头长米 > 3 && 参.箭头宽米 > 0.8 && 参.箭头长米 > 参.箭头宽米 * 2.5);
    assert.ok(参.路口箭头距米 > 参.箭头长米);
    assert.equal(判定道路类型(6, 12), '大道');
    assert.equal(判定道路类型(2, 6), '街道');
  }
  assert.ok(道路标线参数表.大道.车道线宽米 > 道路标线参数表.街道.车道线宽米);
});

test('标线布置按道路类型映射到参数表且斑马线条纹对齐参数', () => {
  for (const 类型 of ['大道', '街道'] as const) {
    const 布 = 取标线布置(类型);
    const 参 = 道路标线参数表[类型];
    assert.equal(布.车道线宽, 参.车道线宽米);
    assert.equal(布.虚线期, 参.虚线期长米);
    assert.equal(布.虚线占空, 参.虚线占空);
    assert.equal(布.双黄线宽, 参.双黄线宽米);
    assert.equal(布.停止线宽, 参.停止线宽米);
    assert.equal(布.斑马线深, 参.斑马线深米);
    assert.equal(布.斑马线期, 参.斑马线期长米);
    assert.equal(布.箭头长, 参.箭头长米);
    assert.ok(Math.abs(布.斑马线重复 / 斑马线格内条纹数 - 参.斑马线期长米) < 1e-9);
    assert.ok(布.虚线期 * 布.虚线占空 > 1.5, '虚线单段太短');
    assert.ok(布.边线内缩 > 0 && 布.边线内缩 < 0.5, '边线内缩超出线位');
  }
});

test('路面点状贴花尺寸、间距与概率都在合理范围且条目存在', () => {
  for (const [名, 规] of Object.entries(路面点状贴花表) as Array<[string, (typeof 路面点状贴花表)[keyof typeof 路面点状贴花表]]>) {
    assert.ok(规.宽米 > 0.2 && 规.长米 > 0.2, `${名} 尺寸过小`);
    assert.ok(规.概率 > 0 && 规.概率 <= 1, `${名} 概率非法`);
    assert.ok(规.路缘偏移米 <= 0, `${名} 路缘偏移应向内`);
    assert.ok(Math.abs(规.路缘偏移米) < 12, `${名} 离路缘太远`);
    assert.ok(贴图集据.标线.条目.includes(规.条目), `${名} 图集条目缺失`);
  }
  for (const 名 of ['井盖', '方形井盖', '排水篦', '修补块', '油渍', '消防栓位'] as const) {
    assert.ok(路面点状贴花表[名].间距米 > 1, `${名} 缺间距`);
  }
});

test('涂鸦布点对种子确定，换种子即换点', () => {
  const 墙 = 造墙(40);
  const a = 规划街面涂鸦({ 墙面段: 墙, 避让点: [], 种子: 2024, 档位: 'high' });
  const b = 规划街面涂鸦({ 墙面段: [...墙].reverse(), 避让点: [], 种子: 2024, 档位: 'high' });
  const c = 规划街面涂鸦({ 墙面段: 墙, 避让点: [], 种子: 2025, 档位: 'high' });
  assert.ok(a.length > 10, '涂鸦布点太少');
  assert.deepEqual(a, b, '同种子不同输入顺序结果不稳定');
  assert.notDeepEqual(a.map((p) => [p.x, p.y]), c.map((p) => [p.x, p.y]), '换种子没有换点');
  for (const 点 of a) {
    assert.ok(涂鸦笔触名表.includes(点.笔触));
    assert.ok(涂鸦色板.length > 0 && 点.色号 >= 0 && 点.色号 < 涂鸦色板.length);
    assert.ok(点.宽 > 0.5 && 点.高 > 0.3);
  }
});

test('涂鸦避让建筑入口与招牌，且贴合墙面法线', () => {
  const 墙 = 造墙(60);
  const 避让点: Array<{ x: number; z: number; r: number }> = [
    { x: 50, z: 1.2, r: 涂鸦布点参数.入口避让米 },
    { x: 250, z: 1.2, r: 涂鸦布点参数.入口避让米 + 涂鸦布点参数.招牌避让余量米 },
    { x: 900, z: 1.2, r: 4.5 }
  ];
  const 点表 = 规划街面涂鸦({ 墙面段: 墙, 避让点: 避让点 as unknown as never[], 种子: 99, 档位: 'high' });
  assert.ok(点表.length > 20);
  for (const 点 of 点表) {
    for (const 避 of 避让点) {
      const 距 = Math.hypot(点.x - 避.x, 点.z - 避.z);
      assert.ok(距 >= 避.r - 1e-9, `涂鸦落进入口/招牌半径 ${距.toFixed(3)} < ${避.r}`);
    }
    assert.ok(Math.abs(Math.hypot(点.nx, 点.nz) - 1) < 1e-6, '法线未归一');
    assert.ok(Math.abs(点.z - 涂鸦布点参数.贴墙偏移米) < 1e-9, '未按贴墙偏移落位');
    assert.ok(点.y - 点.高 * 0.5 >= 涂鸦布点参数.离地最低米 - 1e-9, '涂鸦低于离地下限');
    assert.ok(点.y + 点.高 * 0.5 <= 涂鸦布点参数.离地最高米 + 1e-9, '涂鸦高于离地上限');
    assert.ok(点.x >= 涂鸦布点参数.转角留边米 - 0.5, '压到墙角');
  }
});

test('贴花深度偏移常量落在合法区间并留足防穿透余量', () => {
  const [下, 上] = 贴花深度偏移合法区间;
  for (const [名, 值] of Object.entries(贴花深度偏移表)) {
    if (名 === '索引偏置') continue;
    assert.ok(值 >= 下 && 值 <= 上, `${名} 越界 ${值}`);
  }
  assert.ok(贴花深度偏移表.路面米 > 0.004, '路面抬升太小会 z-fighting');
  assert.ok(贴花深度偏移表.涂鸦米 > 0.004 && 贴花深度偏移表.涂鸦米 < 0.04);
  assert.ok(贴花深度偏移表.索引偏置 < 0, '多边形偏移方向应压向相机');
});

test('画质档裁剪数量单调不越预算', () => {
  const 墙 = 造墙(20000);
  const 低 = 规划街面涂鸦({ 墙面段: 墙, 避让点: [], 种子: 7, 档位: 'low' });
  const 中 = 规划街面涂鸦({ 墙面段: 墙, 避让点: [], 种子: 7, 档位: 'medium' });
  const 高 = 规划街面涂鸦({ 墙面段: 墙, 避让点: [], 种子: 7, 档位: 'high' });
  assert.ok(低.length <= 中.length && 中.length <= 高.length, '档位越高涂鸦越少');
  assert.equal(低.length, 涂鸦档位上限('low').总量);
  assert.equal(高.length, 涂鸦档位上限('high').总量);
  assert.ok(涂鸦档位上限('low').实例 < 涂鸦档位上限('medium').实例);
  assert.ok(涂鸦档位上限('medium').实例 < 涂鸦档位上限('high').实例);
  assert.ok(涂鸦档位上限('low').半径米 < 涂鸦档位上限('high').半径米);
  assert.ok(涂鸦档位上限('low').实例 <= 低.length);
});

test('贴花预算表约束住图集材质数与实例上限', () => {
  assert.equal(贴花预算表.标线图集材质数, 1);
  assert.equal(贴花预算表.涂鸦图集材质数, 1);
  assert.ok(贴花预算表.标线顶点上限 > 0 && 贴花预算表.标线顶点上限 < 400000);
  for (const 档 of ['low', 'medium', 'high'] as const) {
    const 上限 = 涂鸦档位上限(档);
    assert.ok(上限.实例 <= 涂鸦档位上限('high').实例);
    assert.ok(上限.实例 < 上限.总量);
    const 点表 = 规划街面涂鸦({ 墙面段: 造墙(9000), 避让点: [], 种子: 5, 档位: 档 });
    assert.ok(点表.length <= 上限.总量, `${档} 超出总量`);
  }
  assert.ok(涂鸦布点参数.每面墙最多 * 4 <= 12, '单墙涂鸦上限过高');
  assert.ok(Object.keys(涂鸦笔触表).length === 贴图集据.涂鸦.条目.length);
});

test('材质库单例、各向异性接线上限与重复释放无泄漏', () => {
  释放材质库();
  const 渲染器 = { capabilities: { getMaxAnisotropy: () => 16 } };
  const 首次 = 设置材质库渲染器上限(渲染器);
  const 再次 = 设置材质库渲染器上限(渲染器);
  assert.equal(首次, 再次);
  assert.ok(首次 <= 8, '各向异性未被硬上限钳住');
  const 贴图一 = 取材质库贴图('沥青', '反照率');
  const 贴图二 = 取材质库贴图('沥青', '反照率');
  assert.equal(贴图一, 贴图二, '同一贴图槽重复建纹理');
  assert.equal(材质库统计().贴图数, 1);
  设置材质库各向异性上限(4);
  assert.equal(取材质库各向异性上限(), 4);
  设置材质库各向异性上限(16);
  assert.ok(取材质库各向异性上限() <= 8);
  释放材质库();
  释放材质库();
  assert.equal(材质库统计().贴图数, 0);
  assert.equal(材质库统计().图集数, 0);
  assert.doesNotThrow(() => 设置材质库渲染器上限(渲染器));
});

function 路面亮度(x: number, 用细节: boolean, 权重: number): number {
  const 段长 = 掠射路面细节.第二尺度米 / 3;
  const 频 = 2 * Math.PI / 段长;
  const 幅 = 掠射路面细节.第二法线强度 * (用细节 ? 权重 : 0);
  const 坡x = 幅 * 频 * (Math.cos(频 * x + 0.7) + 0.55 * Math.cos(频 * 2.7 * x + 1.9));
  const 坡z = 幅 * 频 * 0.35 * Math.cos(频 * 1.4 + 1.1);
  const 法 = [ -坡x, 1, -坡z ];
  const 长 = Math.hypot(法[0], 法[1], 法[2]);
  法[0] /= 长; 法[1] /= 长; 法[2] /= 长;
  const 视 = [ 0, 0.085, 1 ];
  const 视长 = Math.hypot(视[0], 视[1], 视[2]);
  const 视n = [ 视[0] / 视长, 视[1] / 视长, 视[2] / 视长 ];
  const 光 = [ -0.45, 0.42, 0.79 ];
  const 光长 = Math.hypot(光[0], 光[1], 光[2]);
  const 光n = [ 光[0] / 光长, 光[1] / 光长, 光[2] / 光长 ];
  const 半 = [ 视n[0] + 光n[0], 视n[1] + 光n[1], 视n[2] + 光n[2] ];
  const 半长 = Math.hypot(半[0], 半[1], 半[2]);
  const 半n = [ 半[0] / 半长, 半[1] / 半长, 半[2] / 半长 ];
  const 点 = (a: number[], b: number[]) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const nDotL = Math.max(0.001, 点(法, 光n));
  const nDotV = Math.max(0.001, 点(法, 视n));
  const nDotH = Math.max(0.001, 点(法, 半n));
  const 菲涅 = 0.04 + 0.96 * Math.pow(1 - nDotV, 5);
  const 粗糙 = 0.62 + (用细节 ? 权重 * 掠射路面细节.第二粗糙振幅 : 0) * Math.sin(x * 3.1 + 1.7);
  const 镜面 = 菲涅 * Math.pow(nDotH, 2 / Math.max(0.06, 粗糙 * 粗糙)) * 0.18;
  const 漫 = 0.34 * nDotL;
  const 反照调制 = 1 + (用细节 ? 0.16 * 权重 : 0) * 0.5 * Math.sin(x * 2.2 + 7.3);
  return (漫 + 镜面) * 反照调制;
}

function 局部对比度(用细节: boolean): number {
  const 权重 = 掠射细节权重(14, 0.085);
  const 值: number[] = [];
  for (let i = 0; i < 240; i++) 值.push(路面亮度(0.6 + i * 0.012, 用细节, 权重));
  值.sort((a, b) => a - b);
  const 均值 = 值.reduce((a, b) => a + b, 0) / 值.length;
  return (值[Math.floor(值.length * 0.9)] - 值[Math.floor(值.length * 0.1)]) / 均值;
}

test('掠射机位路面局部对比度在加入细节后越门禁下限', () => {
  const 无细节 = 局部对比度(false);
  const 有细节 = 局部对比度(true);
  assert.ok(无细节 < 0.012, `原路面对比度不应已达标 ${无细节.toFixed(4)}`);
  assert.ok(有细节 >= 掠射路面细节.对比目标, `掠射对比度 ${有细节.toFixed(4)} 未达 ${掠射路面细节.对比目标}`);
  assert.ok(掠射细节权重(3, 0.08) > 掠射细节权重(60, 0.08), '近景权重应更高');
  assert.equal(掠射细节权重(10, 1), 0, '正俯视不应有掠射细节');
  assert.ok(掠射路面细节.各向异性强度 > 0 && 掠射路面细节.各向异性强度 <= 1);
});
