import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { 区域表, 区域索引, 取区域 } from '../../shared/domain/区域表.js';
import { 区块坐标, 区块列行, 区块边界, 取区块元按索引, 是骨架陆地 } from '../../shared/domain/世界骨架.js';
import { 世界种子 } from '../../shared/domain/世界骨架数据.js';
import { 全局材质族, 立面风格序, 立面风格表, 区域立面风格表, 取立面风格 } from '../../shared/domain/世界材质族.js';
import { 取生成器, 生成器表, 取区块生成器 } from '../../client/world/js/街区生成器/生成器注册.js';
import { 校验生成结果 } from '../../client/world/js/街区生成器/街区生成器.js';
import { 区块高程, 水面高程, 区块随机, 散列文本, 生成地形网格, 取地形高, 路网宽度表 } from '../../client/world/js/街区生成器/区块生成基类.js';
import { 取区块数据, 取区块地形, 取区块地形高, 取区块建筑, 校验区块数据, 区块数据版本, 全部锚点楼栋 } from '../../client/world/js/世界区块构建.js';
import { 创建世界区块流式, 活跃区块上限, 区块预取半径米, 区块每帧上限 } from '../../client/world/js/世界区块流式.js';
import { 区块档位表, 区块网格桶数 } from '../../client/world/js/世界区块流式.js';
import { 取岸线区间, 是岸线内, 离岸距离米, 取地点标签, 取岸线边界纵坐标 } from '../../client/world/js/世界配置.js';
import { 取文本 } from '../../client/locales/index.js';
import * as THREE from 'three/webgpu';
import { 植被图谱序, 植被图谱表, 图谱品种数, 区域树种表, 取图谱品种, 取共享品种, 取图谱材质族, 图谱品种区域权重, 区域图谱权重和, 取区域树种 } from '../../client/world/js/植被图谱.js';
import { 材质族材质统计, 取材质族材质, 取立面风格材质, 取区块材质, 释放材质库 } from '../../client/world/js/材质库.js';
import { 区域品种表, 区域图谱品种表, 取区域图谱品种, 图谱品种数 as 树木图谱数 } from '../../client/world/js/树木布点.js';
import { 取立面材质序 } from '../../client/world/js/建筑.js';
import { 取立面参数按风格 } from '../../client/world/js/立面近景.js';

type 生成结果样 = {
  版本: number;
  区域id: string;
  生成器: string;
  边界: { minX: number; maxX: number; minZ: number; maxZ: number };
  区块表: Array<{ x: number; z: number; 区域id: string; bounds: { minX: number; maxX: number; minZ: number; maxZ: number } }>;
  建筑: Array<{ id: string; 风格: { 名: string }; 高度米: number; 多边形: Array<{ x: number; z: number }> }>;
  树木: Array<{ x: number; z: number; 品种: string }>;
  街道家具: Array<{ x: number; z: number; 种类: string }>;
  路网: Array<{ id: string; 宽米: number; 起: { x: number; z: number }; 止: { x: number; z: number }; 桥: boolean }>;
  街区: Array<{ id: string; 多边形: Array<{ x: number; z: number }> }>;
  材质族: string[];
  地形高度: { 最低米: number; 最高米: number };
  统计: { 建筑: number; 树木: number; 街道家具: number; 路网段: number; 街区: number; 区块数: number };
};

const 共享品种序 = ['椰枣棕榈', '王棕', '榕树', '木兰', '木棉', '松', '垂柳', '灌木丛', '藤蔓', '花坛'];

const 点到线段 = (x: number, z: number, 甲: { x: number; z: number }, 乙: { x: number; z: number }) => {
  const dx = 乙.x - 甲.x;
  const dz = 乙.z - 甲.z;
  const 长2 = dx * dx + dz * dz;
  const t = 长2 > 0 ? Math.max(0, Math.min(1, ((x - 甲.x) * dx + (z - 甲.z) * dz) / 长2)) : 0;
  return { 距: Math.hypot(x - 甲.x - dx * t, z - 甲.z - dz * t), t };
};

const 在界内 = (边界: { minX: number; maxX: number; minZ: number; maxZ: number }, 点: { x: number; z: number }, 容差 = 0.5) =>
  点.x >= 边界.minX - 容差 && 点.x <= 边界.maxX + 容差 && 点.z >= 边界.minZ - 容差 && 点.z <= 边界.maxZ + 容差;

test('六区生成器_每区全量生成通过版本二校验', () => {
  for (const 区域 of 区域表) {
    const 生成器 = 取生成器(区域.id);
    assert.equal(typeof 生成器.生成, 'function', 区域.id);
    assert.equal(typeof 生成器.生成区块, 'function', 区域.id);
    const 结果 = 生成器.生成({ 区域, bounds: 区域.bounds, 种子: 21 }) as unknown as 生成结果样;
    assert.equal(校验生成结果(结果), true, 区域.id);
    assert.equal(结果.版本, 2, 区域.id);
    assert.equal(结果.区域id, 区域.id);
    assert.equal(结果.生成器, `${生成器.id}生成器`);
    assert.ok(结果.统计.建筑 > 0, `${区域.id} 无建筑`);
    assert.ok(结果.统计.树木 > 0, `${区域.id} 无树木`);
    assert.ok(结果.统计.街道家具 > 0, `${区域.id} 无街道家具`);
    assert.ok(结果.统计.路网段 > 0, `${区域.id} 无路网`);
    assert.ok(结果.统计.街区 > 0, `${区域.id} 无街区`);
    assert.ok(结果.区块表.length > 0, `${区域.id} 区块表为空`);
    assert.equal(结果.统计.区块数, 结果.区块表.length);
    const 块minX = Math.min(...结果.区块表.map(块 => 块.bounds.minX));
    const 块maxX = Math.max(...结果.区块表.map(块 => 块.bounds.maxX));
    const 块minZ = Math.min(...结果.区块表.map(块 => 块.bounds.minZ));
    const 块maxZ = Math.max(...结果.区块表.map(块 => 块.bounds.maxZ));
    assert.ok(块minX <= 区域.bounds.minX && 块maxX >= 区域.bounds.maxX && 块minZ <= 区域.bounds.minZ && 块maxZ >= 区域.bounds.maxZ, `${区域.id} 区块表未覆盖边界`);
    assert.equal(结果.区块表.every(块 => 区域索引.has(块.区域id as never)), true, `${区域.id} 区块区域未知`);
    assert.ok(结果.材质族.length >= 4 && 结果.材质族.every(族 => 全局材质族.includes(族)), `${区域.id} 材质族`);
    assert.equal(结果.建筑.every(楼 => 立面风格序.includes(楼.风格.名 as never)), true, `${区域.id} 立面风格`);
    assert.equal(结果.树木.every(树 => 共享品种序.includes(树.品种)), true, `${区域.id} 树木品种`);
    assert.deepEqual(结果.地形高度, { 最低米: 区域.海拔范围米[0], 最高米: 区域.海拔范围米[1] });
    const 非桥段 = 结果.路网.filter(段 => !段.桥);
    assert.ok(非桥段.length > 0, `${区域.id} 无陆上路段`);
    assert.equal(非桥段.every(段 => 是骨架陆地(段.起.x, 段.起.z) && 是骨架陆地(段.止.x, 段.止.z)), true, `${区域.id} 路网段端点入水`);
  }
});

test('六区生成器_同种子双次生成字节一致', () => {
  for (const 区域 of 区域表) {
    const 生成器 = 取生成器(区域.id);
    const 甲 = JSON.stringify(生成器.生成({ 区域, bounds: 区域.bounds, 种子: 77 }));
    const 乙 = JSON.stringify(生成器.生成({ 区域, bounds: 区域.bounds, 种子: 77 }));
    assert.equal(甲, 乙, `${区域.id} 生成不确定`);
    const 丙 = JSON.stringify(生成器.生成({ 区域, bounds: 区域.bounds, 种子: 78 }));
    assert.notEqual(甲, 丙, `${区域.id} 种子未生效`);
  }
});

test('区块生成基类_全量接缝邻块一致且跨区高程按世界点解析', () => {
  const { 列, 行 } = 区块列行();
  let 接缝坏点 = 0;
  for (let ix = 0; ix < 列; ix++) {
    for (let iz = 0; iz < 行; iz++) {
      const 甲 = 取区块数据(ix, iz);
      assert.ok(甲);
      assert.equal(校验区块数据(甲), true);
      if (ix + 1 < 列) {
        const 右 = 取区块数据(ix + 1, iz);
        assert.ok(右);
        for (let j = 0; j < 17; j++) {
          if (甲.地形.陆地掩码[16][j] !== 右.地形.陆地掩码[0][j]) 接缝坏点 += 1;
          if (甲.地形.高程网格[16][j] !== 右.地形.高程网格[0][j]) 接缝坏点 += 1;
          if (甲.地形.水面高度网格[16][j] !== 右.地形.水面高度网格[0][j]) 接缝坏点 += 1;
        }
      }
      if (iz + 1 < 行) {
        const 下 = 取区块数据(ix, iz + 1);
        assert.ok(下);
        for (let i = 0; i < 17; i++) {
          if (甲.地形.陆地掩码[i][16] !== 下.地形.陆地掩码[i][0]) 接缝坏点 += 1;
          if (甲.地形.高程网格[i][16] !== 下.地形.高程网格[i][0]) 接缝坏点 += 1;
          if (甲.地形.水面高度网格[i][16] !== 下.地形.水面高度网格[i][0]) 接缝坏点 += 1;
        }
      }
    }
  }
  assert.equal(接缝坏点, 0);
  assert.equal(区块高程('罪恶都市', -2500, 300), 区块高程('草河', -2500, 300));
  assert.equal(区块高程('草河', 3000, 3800), 区块高程('罪恶都市', 3000, 3800));
  assert.notEqual(区块高程('罪恶都市', -2500, 300), 区块高程('罪恶都市', 3000, 3800));
  assert.equal(区块高程('罪恶都市', -3700, -300), 水面高程('草河'));
  const 网格 = 生成地形网格('草河', 区域索引.get('草河')!.bounds);
  assert.equal(网格.高程网格.length, 17);
  assert.equal(网格.陆地掩码.length, 17);
  assert.equal(网格.水面高度网格.length, 17);
  assert.equal(网格.水面高度, 水面高程('草河'));
  for (let i = 0; i < 17; i++) {
    for (let j = 0; j < 17; j++) {
      if (!网格.陆地掩码[i][j]) assert.equal(网格.高程网格[i][j], 网格.水面高度网格[i][j]);
    }
  }
  assert.equal(散列文本('区块') === 散列文本('区块'), true);
  assert.notEqual(散列文本('区块甲'), 散列文本('区块乙'));
  const 随机甲 = 区块随机('罪恶都市', 21, 20, 30);
  const 随机乙 = 区块随机('罪恶都市', 21, 20, 30);
  assert.equal(随机甲(), 随机乙());
  assert.notEqual(区块随机('罪恶都市', 21, 20, 30)(), 区块随机('罪恶都市', 21, 20, 31)());
  assert.deepEqual(路网宽度表, { 主干道: 28, 次干道: 16, 土路: 10, 赛道: 14 });
});

test('跨区边界块_水面高度网格按点记录且与高程一致', () => {
  const 边界块 = 取区块数据(0, 17);
  assert.ok(边界块);
  assert.equal(边界块.区域id, '草河');
  assert.equal(边界块.地形.水面高度, 水面高程('草河'));
  const 水高集 = new Set<number>();
  for (let i = 0; i < 17; i++) {
    for (let j = 0; j < 17; j++) {
      水高集.add(边界块.地形.水面高度网格[i][j]);
      if (!边界块.地形.陆地掩码[i][j]) assert.equal(边界块.地形.高程网格[i][j], 边界块.地形.水面高度网格[i][j]);
    }
  }
  assert.ok(水高集.has(水面高程('草河')) && 水高集.has(水面高程('安布罗西亚')));
  assert.equal(校验区块数据(边界块), true);
});

test('区块数据_路网街区桥梁按骨架派生且水域为空', () => {
  const 取块 = (x: number, z: number) => {
    const 坐标 = 区块坐标(x, z)!;
    const 数据 = 取区块数据(坐标.ix, 坐标.iz);
    assert.ok(数据);
    assert.equal(校验区块数据(数据), true);
    return 数据;
  };
  const 市中心 = 取块(3000, 3800);
  assert.ok(市中心.路网.主干道.length > 0);
  assert.ok(市中心.路网.次干道.length > 0);
  assert.ok(市中心.街区.length > 0);
  assert.ok(市中心.建筑.length > 0);
  assert.ok(市中心.植被.length > 0);
  assert.ok(市中心.街道家具.length > 0);
  for (const 线 of [...市中心.路网.主干道, ...市中心.路网.次干道, ...市中心.路网.土路]) {
    for (const 点 of 线) {
      assert.ok(点.x >= 市中心.边界.minX - 0.001 && 点.x <= 市中心.边界.maxX + 0.001);
      assert.ok(点.z >= 市中心.边界.minZ - 0.001 && 点.z <= 市中心.边界.maxZ + 0.001);
    }
  }
  const 山区 = 取块(-3600, -7200);
  assert.ok(山区.路网.土路.length > 0);
  assert.ok(山区.植被.length > 0);
  assert.ok(山区.建筑.length > 0);
  const 桥块 = 取块(1400, 1200);
  assert.ok(桥块.桥梁.some(桥 => 桥.id === 'west-bridge'));
  const 水域 = 取块(1000, 3800);
  assert.equal(水域.路网.主干道.length + 水域.路网.次干道.length + 水域.路网.土路.length, 0);
  assert.equal(水域.街区.length, 0);
  assert.equal(水域.建筑.length, 0);
  assert.equal(水域.植被.length, 0);
  assert.equal(水域.街道家具.length, 0);
  const 地形 = 取区块地形(20, 30);
  assert.ok(地形 && 地形.陆地掩码.length === 17);
  assert.equal(取区块地形(-1, 0), null);
  const 建筑 = 取区块建筑(20, 30);
  assert.ok(建筑.length > 0);
  assert.equal(建筑.every(楼 => 楼.id?.startsWith('区块-') || 楼.id?.startsWith('锚点-')), true);
  assert.equal(建筑.every(楼 => 立面风格序.includes(楼.风格 as never)), true);
  assert.equal(取区块建筑(-1, 0).length, 0);
  const 锚点 = 全部锚点楼栋()[0] as { id: string; minX: number; minZ: number; 风格: string };
  const 锚点坐标 = 区块坐标(锚点.minX + 1, 锚点.minZ + 1)!;
  const 锚点块建筑 = 取区块建筑(锚点坐标.ix, 锚点坐标.iz);
  assert.ok(锚点块建筑.some(楼 => 楼.id === 锚点.id && 立面风格序.includes(楼.风格 as never)));
});

test('区块数据_校验拒绝坏数据', () => {
  const 数据 = 取区块数据(20, 30)!;
  assert.equal(区块数据版本, 2);
  const 坏版本 = structuredClone(数据);
  坏版本.版本 = 1;
  assert.throws(() => 校验区块数据(坏版本), /版本不符/);
  const 坏族 = structuredClone(数据);
  坏族.材质族.push('不存在材质');
  assert.throws(() => 校验区块数据(坏族), /材质族不在全局表/);
  const 坏统计 = structuredClone(数据);
  坏统计.统计.建筑数 += 1;
  assert.throws(() => 校验区块数据(坏统计), /统计建筑数不一致/);
  const 坏风格 = structuredClone(数据);
  坏风格.建筑[0].风格 = '不存在的风格';
  assert.throws(() => 校验区块数据(坏风格), /建筑风格不在 12 风格表/);
  const 坏路 = structuredClone(数据);
  坏路.统计.路网段 += 1;
  assert.throws(() => 校验区块数据(坏路), /统计路网段不一致/);
  let 水格命中 = false;
  let 桥命中 = false;
  for (const [ix, iz] of [[20, 30], [12, 35], [3, 20], [5, 6], [16, 12]]) {
    const 样本 = 取区块数据(ix, iz)!;
    if (!水格命中) {
      for (let i = 0; i < 17 && !水格命中; i++) {
        for (let j = 0; j < 17 && !水格命中; j++) {
          if (样本.地形.陆地掩码[i][j]) continue;
          const 坏水 = structuredClone(样本);
          坏水.地形.水面高度网格[i][j] += 1;
          assert.throws(() => 校验区块数据(坏水), /水面高程与水面高度网格不一致/);
          水格命中 = true;
        }
      }
    }
    if (!桥命中 && 样本.桥梁.length) {
      const 坏桥 = structuredClone(样本);
      坏桥.桥梁[0].宽 = 0;
      assert.throws(() => 校验区块数据(坏桥), /桥梁宽度无效/);
      const 坏桥点 = structuredClone(样本);
      坏桥点.桥梁[0].起 = { x: Number.NaN, z: 0 };
      assert.throws(() => 校验区块数据(坏桥点), /桥梁起止点无效/);
      桥命中 = true;
    }
  }
  assert.ok(水格命中, '样本中必须有水域格才能验坏水负例');
  assert.ok(桥命中, '样本中必须有桥梁才能验坏桥负例');
  const 坏碰撞 = structuredClone(数据);
  坏碰撞.碰撞.建筑盒[0].maxY = 坏碰撞.碰撞.建筑盒[0].minY;
  assert.throws(() => 校验区块数据(坏碰撞), /碰撞盒高度无效/);
  const 坏三角 = structuredClone(数据);
  坏三角.统计.三角形估算 += 1;
  assert.throws(() => 校验区块数据(坏三角), /统计三角形估算不一致/);
  const 坏街区 = structuredClone(数据);
  坏街区.街区[0].多边形 = 坏街区.街区[0].多边形.slice(0, 2);
  assert.throws(() => 校验区块数据(坏街区), /街区轮廓无效/);
  const 坏街区面积 = structuredClone(数据);
  坏街区面积.街区[0].多边形 = 坏街区面积.街区[0].多边形.map(() => ({ x: 0, z: 0 }));
  assert.throws(() => 校验区块数据(坏街区面积), /街区面积为零/);
  const 坏路段 = structuredClone(数据);
  坏路段.路网.主干道.push([{ x: Number.NaN, z: 0 }, { x: 1, z: 1 }]);
  坏路段.统计.路网段 = 坏路段.路网.主干道.length + 坏路段.路网.次干道.length + 坏路段.路网.土路.length;
  坏路段.统计.三角形估算 = 坏路段.建筑.length * 12 + 坏路段.植被.length * 24 + 坏路段.街道家具.length * 4 + 坏路段.桥梁.length * 8 + 坏路段.统计.路网段 * 2;
  assert.throws(() => 校验区块数据(坏路段), /路段折线含非有限坐标/);
});

test('区块数据_全量一千零七十五块生成耗时在预算内', () => {
  const { 列, 行 } = 区块列行();
  assert.equal(列 * 行, 1075);
  const 耗时们: number[] = [];
  let 总数 = 0;
  let 陆块 = 0;
  let 水域块 = 0;
  let 陆无楼 = 0;
  for (let ix = 0; ix < 列; ix += 5) {
    for (let iz = 0; iz < 行; iz += 5) 取区块数据(ix, iz);
  }
  const 轮耗时们: number[] = [];
  const 起 = performance.now();
  for (let ix = 0; ix < 列; ix++) {
    for (let iz = 0; iz < 行; iz++) {
      const 单起 = performance.now();
      const 数据 = 取区块数据(ix, iz);
      assert.ok(数据);
      assert.equal(校验区块数据(数据), true);
      耗时们.push(performance.now() - 单起);
      总数 += 1;
      const 元 = 取区块元按索引(ix, iz);
      assert.ok(元);
      if (元.类型 === '水域') {
        水域块 += 1;
        assert.equal(数据.建筑.length, 0);
      } else {
        陆块 += 1;
        if (!数据.建筑.length) 陆无楼 += 1;
      }
    }
  }
  const 总耗时 = performance.now() - 起;
  assert.equal(总数, 1075);
  assert.equal(陆块, 727);
  assert.equal(水域块, 1075 - 727);
  assert.equal(陆无楼, 0);
  耗时们.sort((甲, 乙) => 甲 - 乙);
  轮耗时们.push(耗时们[Math.floor(耗时们.length / 2)]);
  for (let 轮 = 0; 轮 < 2; 轮++) {
    const 轮耗时: number[] = [];
    for (let ix = 0; ix < 列; ix++) {
      for (let iz = 0; iz < 行; iz++) {
        const 单起 = performance.now();
        取区块数据(ix, iz);
        轮耗时.push(performance.now() - 单起);
      }
    }
    轮耗时.sort((甲, 乙) => 甲 - 乙);
    轮耗时们.push(轮耗时[Math.floor(轮耗时.length / 2)]);
  }
  const 中位 = Math.min(...轮耗时们);
  assert.ok(中位 <= 2, `单区块生成中位 ${中位.toFixed(2)}ms 超过 2ms（三轮 ${轮耗时们.map(值 => 值.toFixed(2)).join("/")}）`);
  assert.ok(总耗时 < 15000, `全量生成 ${总耗时.toFixed(0)}ms 过慢`);
});

test('区块数据_全量道路采样在陆地或桥梁覆盖且建筑植被家具不压水', () => {
  const { 列, 行 } = 区块列行();
  let 路采样 = 0;
  let 路水 = 0;
  let 楼水 = 0;
  let 植水 = 0;
  let 家水 = 0;
  let 总楼 = 0;
  for (let ix = 0; ix < 列; ix++) {
    for (let iz = 0; iz < 行; iz++) {
      const 数据 = 取区块数据(ix, iz);
      assert.ok(数据);
      for (const 楼 of 数据.建筑) {
        总楼 += 1;
        const 中心 = { x: (楼.占地[0].x + 楼.占地[2].x) / 2, z: (楼.占地[0].z + 楼.占地[2].z) / 2 };
        if ([...楼.占地, 中心].some(点 => !是骨架陆地(点.x, 点.z))) 楼水 += 1;
      }
      for (const 植 of 数据.植被) if (!是骨架陆地(植.点.x, 植.点.z)) 植水 += 1;
      for (const 件 of 数据.街道家具) if (!是骨架陆地(件.点.x, 件.点.z)) 家水 += 1;
      for (const 线们 of [数据.路网.主干道, 数据.路网.次干道, 数据.路网.土路]) {
        for (const 线 of 线们) {
          for (let i = 0; i + 1 < 线.length; i++) {
            const 甲 = 线[i];
            const 乙 = 线[i + 1];
            const 长 = Math.hypot(乙.x - 甲.x, 乙.z - 甲.z);
            const 段数 = Math.max(1, Math.ceil(长 / 10));
            for (let k = 0; k <= 段数; k++) {
              const t = k / 段数;
              const x = 甲.x + (乙.x - 甲.x) * t;
              const z = 甲.z + (乙.z - 甲.z) * t;
              路采样 += 1;
              if (是骨架陆地(x, z)) continue;
              const 桥盖 = 数据.桥梁.some(桥 => {
                const 投 = 点到线段(x, z, 桥.起, 桥.止);
                return 投.t > 0 && 投.t < 1 && 投.距 <= 桥.宽 / 2 + 2;
              });
              if (!桥盖) 路水 += 1;
            }
          }
        }
      }
    }
  }
  assert.ok(路采样 > 100000, `路采样 ${路采样}`);
  assert.ok(总楼 > 1000, `总楼 ${总楼}`);
  assert.equal(路水, 0, `道路跨水采样 ${路水}`);
  assert.equal(楼水, 0, `建筑压水 ${楼水}`);
  assert.equal(植水, 0, `植被入水 ${植水}`);
  assert.equal(家水, 0, `家具入水 ${家水}`);
});

test('区块流式_每帧一块_预取回收_LOD0与LOD1', () => {
  assert.deepEqual(活跃区块上限, { low: 12, medium: 16, high: 20 });
  assert.deepEqual(区块预取半径米, { low: 520, medium: 720, high: 800 });
  assert.equal(区块每帧上限, 1);
  for (const 档 of ['low', 'medium', 'high'] as const) assert.ok(区块档位表[档].LOD0半径米 > 0 && 区块档位表[档].LOD0半径米 < 区块预取半径米[档]);

  const 高 = 创建世界区块流式({ 档位: 'high' });
  高.更新({ x: 3000, z: 3800 });
  assert.equal(高.统计().活跃, 1);
  高.更新({ x: 3000, z: 3800 });
  assert.equal(高.统计().活跃, 2);
  for (let i = 0; i < 40; i++) 高.更新({ x: 3000, z: 3800 });
  const 高统 = 高.统计();
  assert.equal(高统.活跃, 活跃区块上限.high);
  assert.equal(高统.生成次数, 活跃区块上限.high);
  assert.equal(高统.待建, 0);
  assert.equal(高统.半径, 区块预取半径米.high);
  assert.ok(高统.LOD0 > 0 && 高统.LOD1 > 0, `LOD 分布 ${高统.LOD0}/${高统.LOD1}`);
  assert.equal(高统.LOD0 + 高统.LOD1, 高统.活跃);
  assert.equal(高统.每帧上限, 1);
  assert.equal(高统.场景, false);
  const 卸载前 = 高统.卸载次数;
  高.更新({ x: -3600, z: -7200 });
  const 移后 = 高.统计();
  assert.ok(移后.卸载次数 > 卸载前);
  assert.equal(移后.活跃, 1);
  assert.ok(移后.待建 > 0);
  for (let i = 0; i < 40; i++) 高.更新({ x: -3600, z: -7200 });
  assert.equal(高.统计().活跃, 活跃区块上限.high);
  高.释放();
  assert.equal(高.活跃区块数(), 0);

  const 中 = 创建世界区块流式({ 档位: 'medium' });
  for (let i = 0; i < 40; i++) 中.更新({ x: 3000, z: 3800 });
  const 中统 = 中.统计();
  assert.equal(中统.活跃, 活跃区块上限.medium);
  assert.ok(中统.LOD0 > 0 && 中统.LOD1 > 0);
  assert.equal(中统.半径, 区块预取半径米.medium);
  中.释放();

  const 低 = 创建世界区块流式({ 档位: 'low' });
  for (let i = 0; i < 40; i++) 低.更新({ x: 3000, z: 3800 });
  const 低统 = 低.统计();
  assert.ok(低统.活跃 > 0 && 低统.活跃 <= 活跃区块上限.low);
  assert.equal(低统.半径, 区块预取半径米.low);
  assert.ok(低统.LOD0 > 0 && 低统.LOD0 + 低统.LOD1 === 低统.活跃);
  低.释放();

  const 场景 = { 添加: 0, 移除: 0, add() { this.添加 += 1; }, remove() { this.移除 += 1; } };
  const 带场景 = 创建世界区块流式({ 档位: 'low', 场景: 场景 as never });
  带场景.更新({ x: 3000, z: 3800 });
  assert.equal(带场景.统计().场景, true);
  assert.equal(带场景.统计().活跃, 1);
  assert.ok(场景.添加 > 0);
  带场景.释放();
  assert.equal(带场景.统计().活跃, 0);
  assert.ok(场景.移除 > 0);
});

test('区块流式_活跃块碰撞盒与地面高', () => {
  const 流式 = 创建世界区块流式({ 档位: 'medium' });
  for (let i = 0; i < 40; i++) 流式.更新({ x: 3000, z: 3800 });
  const 统计 = 流式.统计();
  assert.equal(统计.活跃, 活跃区块上限.medium);
  let 期望盒数 = 0;
  for (const 项 of 流式.状态.活跃.values()) 期望盒数 += 取区块建筑(项.ix, 项.iz).length;
  assert.ok(期望盒数 > 0);
  type 盒样 = { minX: number; maxX: number; minZ: number; maxZ: number; minY: number; maxY: number; 区块: string };
  const 碰撞盒表 = 流式.状态.碰撞盒表 as 盒样[];
  assert.equal(统计.碰撞盒数, 期望盒数);
  assert.equal(碰撞盒表.length, 期望盒数);
  for (const 盒 of 碰撞盒表) {
    assert.ok(盒.minX < 盒.maxX && 盒.minZ < 盒.maxZ);
    assert.ok(Number.isFinite(盒.minY) && Number.isFinite(盒.maxY) && 盒.maxY > 盒.minY);
  }
  for (let i = 0; i < 40; i++) 流式.更新({ x: -3600, z: -7200 });
  let 新期望 = 0;
  for (const 项 of 流式.状态.活跃.values()) 新期望 += 取区块建筑(项.ix, 项.iz).length;
  assert.equal(碰撞盒表.length, 新期望);
  assert.ok(碰撞盒表.every(盒 => 流式.状态.活跃.has(盒.区块)));
  assert.equal(流式.是陆地(3000, 3800), true);
  assert.equal(流式.是陆地(1000, 3800), false);
  assert.equal(流式.地面高(3000, 3800), 取区块地形高(3000, 3800));
  assert.equal(流式.地面高(1000, 3800), 水面高程('罪恶都市'));
  assert.equal(流式.地面高(-3700, -300), 水面高程('草河'));
  assert.ok(流式.地面高(3000, -7800) > 200, `卡拉加山地面高 ${流式.地面高(3000, -7800)}`);
  流式.释放();
  assert.equal((流式.状态.碰撞盒表 as 盒样[]).length, 0);
});

test('区块流式_每块网格不超过八且材质桶合并', () => {
  释放材质库();
  const 场景 = { 组们: new Set<unknown>(), add(组: unknown) { this.组们.add(组); }, remove(组: unknown) { this.组们.delete(组); } };
  const 流式 = 创建世界区块流式({ 档位: 'medium', 场景: 场景 as never });
  const 桶名 = new Set(['建筑', '路面', '植被', '家具', '桥']);
  const 材质们 = new Set<unknown>();
  const 采样点 = [{ x: 3000, z: 3800 }, { x: -3600, z: -7200 }, { x: -2500, z: 300 }, { x: -2000, z: 5000 }, { x: -2000, z: -3000 }, { x: 4000, z: -2500 }];
  for (const 点 of 采样点) {
    for (let i = 0; i < 40; i++) 流式.更新(点);
    for (const 项 of 流式.状态.活跃.values()) {
      assert.ok(项.组);
      assert.ok(项.组.children.length <= 8, `块 ${项.ix},${项.iz} 网格 ${项.组.children.length}`);
      if (项.lod === 1) assert.ok(项.组.children.length <= 2, `LOD1 块 ${项.ix},${项.iz} 网格 ${项.组.children.length}`);
      for (const 子 of 项.组.children) {
        const 桶 = 子.name.split('_').pop();
        assert.ok(桶名.has(桶), `未知桶 ${桶}`);
        if (项.lod === 1) assert.ok(桶 === '建筑' || 桶 === '桥', `LOD1 桶 ${桶}`);
        assert.equal(子.material.vertexColors, true);
        材质们.add(子.material);
      }
    }
    assert.ok(流式.统计().最大单块网格数 <= 8);
  }
  assert.ok(材质们.size <= 5, `区块材质 ${材质们.size}`);
  const 统计 = 材质族材质统计();
  assert.ok(统计.区块材质数 >= 1 && 统计.区块材质数 <= 5);
  assert.equal(统计.材质族数, 0);
  assert.equal(统计.立面风格数, 0);
  assert.equal(取区块材质('建筑'), 取区块材质('建筑'));
  assert.equal(取区块材质('不存在'), 取区块材质('建筑'));
  流式.释放();
  释放材质库();
  assert.equal(材质族材质统计().区块材质数, 0);
});

test('生成器注册_六区id与旧别名齐备', () => {
  const 注册表 = 生成器表 as Record<string, { id: string; 生成: unknown; 生成区块: unknown }>;
  for (const id of ['滨海都市', '岛链', '湿地', '工业港', '甘蔗农业', '丘陵公园', '滨海运河', '网格']) {
    assert.ok(注册表[id], `生成器表缺少 ${id}`);
    assert.equal(typeof 注册表[id].生成, 'function', id);
    assert.equal(typeof 注册表[id].生成区块, 'function', id);
  }
  assert.equal(生成器表['滨海运河'], 生成器表['滨海都市']);
  assert.equal(生成器表['网格'].id, '网格');
  for (const 区域 of 区域表) {
    assert.equal(取生成器(区域.id).id, 区域.生成器, 区域.id);
    assert.equal(取区块生成器(区域.id), 取生成器(区域.id), 区域.id);
  }
});

test('植被图谱_十五树种与区域权重', () => {
  assert.equal(植被图谱序.length, 15);
  assert.equal(图谱品种数, 15);
  assert.equal(树木图谱数, 15);
  for (const 名 of 植被图谱序) {
    const 品种 = (植被图谱表 as Record<string, { 名: string; 材质族: string; 共享品种: string; 高度米: readonly [number, number]; 冠幅米: readonly [number, number]; 面数预算: { 近景: number; 中景: number; 远景: number }; 风摆: { 系数: number; 频率: number }; 区域权重: Record<string, number> }>)[名];
    assert.ok(品种, 名);
    assert.equal(品种.名, 名);
    assert.ok(全局材质族.includes(品种.材质族), `${名} 材质族 ${品种.材质族}`);
    assert.ok(共享品种序.includes(品种.共享品种), `${名} 共享品种 ${品种.共享品种}`);
    assert.ok(品种.高度米[0] > 0 && 品种.高度米[1] > 品种.高度米[0], `${名} 高度`);
    assert.ok(品种.冠幅米[0] > 0 && 品种.冠幅米[1] > 品种.冠幅米[0], `${名} 冠幅`);
    assert.ok(品种.面数预算.近景 > 品种.面数预算.中景 && 品种.面数预算.中景 > 品种.面数预算.远景, `${名} 面数预算`);
    assert.ok(品种.风摆.系数 > 0 && 品种.风摆.频率 > 0, `${名} 风摆`);
    for (const 区域 of 区域表) assert.equal(typeof 品种.区域权重[区域.id], 'number', `${名} ${区域.id}`);
  }
  for (const 区域 of 区域表) {
    assert.ok(区域树种表[区域.id].length > 0, `${区域.id} 无树种`);
    assert.ok(区域图谱权重和(区域.id) > 0, `${区域.id} 权重和`);
    const 甲 = 取区域树种(区域.id, 0.37);
    const 乙 = 取区域树种(区域.id, 0.37);
    assert.equal(甲, 乙);
    assert.ok(区域树种表[区域.id].includes(甲));
  }
  assert.ok(区域树种表.罪恶都市.includes('棕榈') && 区域树种表.罪恶都市.includes('椰树'));
  assert.ok(区域树种表.草河.includes('落羽杉') && 区域树种表.草河.includes('沼泽草') && 区域树种表.草河.includes('芦苇'));
  assert.ok(区域树种表.安布罗西亚.includes('甘蔗') && 区域树种表.安布罗西亚.includes('农田作物'));
  assert.ok(区域树种表.卡拉加山.includes('针叶') && 区域树种表.卡拉加山.includes('古树'));
  assert.equal(取共享品种('棕榈'), '椰枣棕榈');
  assert.equal(取共享品种('古树'), '木棉');
  assert.equal(取图谱材质族('红树林'), '红树林');
  assert.equal(取图谱材质族('不存在'), '植被');
  assert.equal(取图谱品种('不存在'), null);
  assert.equal(图谱品种区域权重('甘蔗', '安布罗西亚'), 1);
  assert.equal(图谱品种区域权重('甘蔗', '罪恶都市'), 0);
  for (const 区域 of Object.keys(区域品种表)) {
    assert.ok(区域图谱品种表[区域].length > 0, `${区域} 无图谱品种`);
    const 甲 = 取区域图谱品种(区域, 0.41);
    const 乙 = 取区域图谱品种(区域, 0.41);
    assert.equal(甲, 乙);
    assert.ok(区域图谱品种表[区域].includes(甲));
  }
});

test('立面风格与材质库_十二风格四十材质族', () => {
  assert.equal(全局材质族.length, 40);
  assert.equal(立面风格序.length, 12);
  for (const 名 of 立面风格序) {
    const 规格 = 立面风格表[名];
    assert.ok(规格, 名);
    assert.equal(规格.名, 名);
    assert.ok(全局材质族.includes(规格.材质族), `${名} 材质族`);
    assert.ok(规格.层高 > 0 && 规格.窗距 > 0 && 规格.檐口米 >= 0, 名);
    assert.equal(typeof 规格.空调箱, 'boolean');
  }
  for (const 区域 of 区域表) {
    const 表 = 区域立面风格表[区域.id];
    assert.ok(表 && 表.length >= 4, `${区域.id} 立面风格`);
    assert.equal(表.every(名 => 立面风格序.includes(名)), true, `${区域.id} 风格越界`);
  }
  assert.equal(取立面风格('不存在').名, '迈阿密装饰艺术');
  assert.equal(取立面风格('现代玻璃').材质族, '玻璃幕墙');
  释放材质库();
  const 沥青 = 取材质族材质('沥青');
  assert.equal(沥青, 取材质族材质('沥青'));
  assert.equal(取材质族材质('不存在'), 取材质族材质('混凝土'));
  const 玻璃 = 取立面风格材质('现代玻璃');
  assert.equal(玻璃, 取立面风格材质('现代玻璃'));
  assert.equal(取立面风格材质('不存在'), 取立面风格材质('迈阿密装饰艺术'));
  const 统计 = 材质族材质统计();
  assert.equal(统计.全局材质族数, 40);
  assert.equal(统计.立面风格表数, 12);
  assert.ok(统计.材质族数 >= 2 && 统计.材质族数 <= 40);
  assert.ok(统计.立面风格数 >= 2 && 统计.立面风格数 <= 12);
  释放材质库();
  assert.equal(材质族材质统计().材质族数, 0);
  assert.equal(材质族材质统计().立面风格数, 0);
});

test('立面风格_建筑与立面近景十二风格可达', () => {
  for (let 序 = 0; 序 < 立面风格序.length; 序++) {
    const 名 = 立面风格序[序];
    const 规格 = 立面风格表[名];
    assert.equal(取立面材质序({ 风格: 名 }, 0.5), 5 + 序, `${名} 材质序`);
    const 参数 = 取立面参数按风格({ 风格: 名, maxY: 100 }) as { 层高: number; 窗宽: number; 空调箱?: boolean };
    assert.equal(参数.层高, 规格.层高, `${名} 层高`);
    assert.equal(参数.窗宽, 规格.窗距, `${名} 窗距`);
    assert.equal(参数.空调箱, 规格.空调箱, `${名} 空调箱`);
  }
  assert.ok(取立面材质序({ year: 1930 }, 0.5) < 5);
  assert.ok(取立面材质序({ year: 1970 }, 0.5) < 5);
  const 锚点们 = 全部锚点楼栋();
  assert.ok(锚点们.length > 0);
  assert.equal(锚点们.every(楼 => 立面风格序.includes(楼.风格 as never)), true);
  assert.ok(new Set(锚点们.map(楼 => 楼.风格)).size >= 4);
  const 建筑 = 取区块建筑(20, 30);
  assert.equal(建筑.every(楼 => 立面风格序.includes(楼.风格 as never)), true);
});

test('区域结果_建筑街区树木家具数与运行时区块一致', () => {
  const { 列, 行 } = 区块列行();
  for (const 区域 of 区域表) {
    const 结果 = 取生成器(区域.id).生成({ 区域, bounds: 区域.bounds, 种子: 世界种子 }) as unknown as 生成结果样;
    let 建筑数 = 0;
    let 街区数 = 0;
    let 树木数 = 0;
    let 家具数 = 0;
    for (let ix = 0; ix < 列; ix++) {
      for (let iz = 0; iz < 行; iz++) {
        const 元 = 取区块元按索引(ix, iz);
        if (!元 || 元.区域id !== 区域.id) continue;
        const 数据 = 取区块数据(ix, iz);
        assert.ok(数据);
        for (const 楼 of 数据.建筑) if (楼.占地.every(点 => 在界内(区域.bounds, 点))) 建筑数 += 1;
        for (const 块 of 数据.街区) if (块.多边形.every(点 => 在界内(区域.bounds, 点))) 街区数 += 1;
        for (const 植 of 数据.植被) if (在界内(区域.bounds, 植.点)) 树木数 += 1;
        for (const 件 of 数据.街道家具) if (在界内(区域.bounds, 件.点)) 家具数 += 1;
      }
    }
    assert.equal(结果.统计.建筑, 建筑数, `${区域.id} 建筑数`);
    assert.equal(结果.统计.街区, 街区数, `${区域.id} 街区数`);
    assert.equal(结果.统计.树木, 树木数, `${区域.id} 树木数`);
    assert.equal(结果.统计.街道家具, 家具数, `${区域.id} 家具数`);
  }
});

test('主入口_新世界流式接线且无旧世界开关', () => {
  const 源 = readFileSync(new URL('../../client/world/js/主入口.js', import.meta.url), 'utf8').split(String.fromCharCode(13)).join('');
  assert.equal(源.includes("get('世界')"), false);
  assert.equal(源.includes('旧世界'), false);
  assert.equal(源.includes('构建城市网格'), false);
  assert.equal(源.includes('构建城市街块'), false);
  assert.equal(源.includes('构建街道细节'), false);
  assert.ok(源.includes("世界模式 = '新'"));
  assert.ok(源.includes('创建世界地面({ 场景: scene, 水面: false })'));
  assert.ok(源.includes('创建世界天际线({ 场景: scene })'));
  assert.ok(源.includes('创建世界地标({ 场景: scene })'));
  assert.ok(源.includes('创建世界区块流式({ 档位: 初始预设.档位, 场景: scene })'));
  assert.ok(源.includes('allColliders = 世界系统.区块流式.状态.碰撞盒表'));
  assert.ok(源.includes('世界系统.区块流式.更新(cameraSystem.camera.position)'));
  assert.ok(源.includes("controllerManager.getGroundHeight = (x, z, mode = 'person') =>"));
  assert.ok(源.includes('controllerManager._colliderCells = null'));
});

test('地形高度场_相邻网格高差受控且海岸与区域边界平滑', () => {
  const { 列, 行 } = 区块列行();
  const 网格表 = new Map<string, number[][]>();
  for (let ix = 0; ix < 列; ix++) {
    for (let iz = 0; iz < 行; iz++) {
      const 数据 = 取区块数据(ix, iz);
      assert.ok(数据);
      网格表.set(`${ix},${iz}`, 数据.地形.高程网格);
    }
  }
  let 最大邻差 = 0;
  let 超20 = 0;
  let 超50 = 0;
  let 超100 = 0;
  let 海岸最大 = 0;
  let 边界最大 = 0;
  let 最高 = -Infinity;
  let 最低 = Infinity;
  for (let ix = 0; ix < 列; ix++) {
    for (let iz = 0; iz < 行; iz++) {
      const 高 = 网格表.get(`${ix},${iz}`)!;
      const 边界 = 区块边界(ix, iz);
      const 格宽 = (边界.maxX - 边界.minX) / 16;
      const 格深 = (边界.maxZ - 边界.minZ) / 16;
      for (let i = 0; i < 17; i++) {
        for (let j = 0; j < 17; j++) {
          const x = 边界.minX + i * 格宽;
          const z = 边界.minZ + j * 格深;
          const v = 高[i][j];
          if (v > 最高) 最高 = v;
          if (v < 最低) 最低 = v;
          const 邻: Array<[number, number, number]> = [];
          if (i < 16) 邻.push([高[i + 1][j], x + 格宽, z]);
          else if (ix + 1 < 列) {
            const 右界 = 区块边界(ix + 1, iz);
            邻.push([网格表.get(`${ix + 1},${iz}`)![1][j], x + (右界.maxX - 右界.minX) / 16, z]);
          }
          if (j < 16) 邻.push([高[i][j + 1], x, z + 格深]);
          else if (iz + 1 < 行) {
            const 下界 = 区块边界(ix, iz + 1);
            邻.push([网格表.get(`${ix},${iz + 1}`)![i][1], x, z + (下界.maxZ - 下界.minZ) / 16]);
          }
          for (const [w, nx, nz] of 邻) {
            const d = Math.abs(v - w);
            if (d > 最大邻差) 最大邻差 = d;
            if (d > 20) 超20 += 1;
            if (d > 50) 超50 += 1;
            if (d > 100) 超100 += 1;
            if (是骨架陆地(x, z) !== 是骨架陆地(nx, nz)) 海岸最大 = Math.max(海岸最大, d);
            if (取区域(x, z)?.id !== 取区域(nx, nz)?.id) 边界最大 = Math.max(边界最大, d);
          }
        }
      }
    }
  }
  assert.ok(最大邻差 <= 15, `最大邻差 ${最大邻差}`);
  assert.equal(超20, 0);
  assert.equal(超50, 0);
  assert.equal(超100, 0);
  assert.ok(海岸最大 <= 15, `海岸最大 ${海岸最大}`);
  assert.ok(边界最大 <= 15, `边界最大 ${边界最大}`);
  assert.ok(最高 >= 400 && 最高 <= 420, `最高 ${最高}`);
  assert.ok(最低 <= -2 && 最低 >= -2.3, `最低 ${最低}`);
  assert.ok(区块高程('卡拉加山', -3600, -7200) > 400);
  assert.ok(区块高程('卡拉加山', -3600, -7150) > 400);
  assert.ok(Math.abs(区块高程('卡拉加山', -2100, -6000)) <= 1);
  assert.equal(区块高程('卡拉加山', -5000, -7000), -2.2);
  assert.equal(区块高程('卡拉加山', -4400, -7200), -2.2);
  assert.equal(区块高程('卡拉加山', -2100, -6000), 水面高程('卡拉加山', -2100, -6000));
  assert.ok(水面高程('卡拉加山', -3600, -7150) > 400);
  assert.equal(水面高程('卡拉加山', -5000, -7000), -2.2);
  assert.equal(水面高程('卡拉加山'), -2.2);
});

test('地形插值_三角插值与地形网格一致且道路贴地无掩埋', () => {
  const { 列, 行 } = 区块列行();
  let 最大埋 = -Infinity;
  let 最大浮 = -Infinity;
  let 最大5米差 = 0;
  let 最大20米差 = 0;
  let 子段数 = 0;
  let 采样数 = 0;
  for (let ix = 0; ix < 列; ix++) {
    for (let iz = 0; iz < 行; iz++) {
      const 数据 = 取区块数据(ix, iz);
      assert.ok(数据);
      const 边界 = 数据.边界;
      const 高 = 数据.地形.高程网格;
      const 格宽 = (边界.maxX - 边界.minX) / 16;
      const 格深 = (边界.maxZ - 边界.minZ) / 16;
      for (let i = 0; i < 16; i++) {
        for (let j = 0; j < 16; j++) {
          const x = 边界.minX + (i + 0.5) * 格宽;
          const z = 边界.minZ + (j + 0.5) * 格深;
          const tx = 0.5;
          const tz = 0.5;
          const 期望 = tx + tz <= 1
            ? 高[i][j] + (高[i][j + 1] - 高[i][j]) * tz + (高[i + 1][j] - 高[i][j]) * tx
            : 高[i + 1][j + 1] + (高[i][j + 1] - 高[i + 1][j + 1]) * (1 - tx) + (高[i + 1][j] - 高[i + 1][j + 1]) * (1 - tz);
          assert.ok(Math.abs(取地形高(数据.地形, 边界, x, z) - 期望) < 1e-9);
          采样数 += 1;
        }
      }
      const 路族: Array<[Array<Array<{ x: number; z: number }>>, number]> = [
        [数据.路网.主干道, 路网宽度表.主干道],
        [数据.路网.次干道, 路网宽度表.次干道],
        [数据.路网.土路, 路网宽度表.土路]
      ];
      for (const [线们, 宽] of 路族) {
        for (const 线 of 线们) {
          for (let i = 0; i + 1 < 线.length; i++) {
            const 甲 = 线[i];
            const 乙 = 线[i + 1];
            const dx = 乙.x - 甲.x;
            const dz = 乙.z - 甲.z;
            const 长 = Math.hypot(dx, dz);
            if (长 < 1) continue;
            const nx = -dz / 长;
            const nz = dx / 长;
            const 段数 = Math.max(1, Math.ceil(长 / 2));
            const 上: number[][] = [];
            for (let k = 0; k <= 段数; k++) {
              const t = k / 段数;
              const x = 甲.x + dx * t;
              const z = 甲.z + dz * t;
              const 行: number[] = [];
              for (let j = 0; j <= 16; j++) {
                const s = -0.5 + j / 16;
                行.push(取地形高(数据.地形, 边界, x + nx * 宽 * s, z + nz * 宽 * s) + 0.3);
              }
              上.push(行);
            }
            for (let k = 0; k < 段数; k++) {
              for (let j = 0; j < 16; j++) {
                const tt = 0.5;
                const ss = 0.5;
                const t = (k + tt) / 段数;
                const s = -0.5 + (j + ss) / 16;
                const x = 甲.x + dx * t + nx * 宽 * s;
                const z = 甲.z + dz * t + nz * 宽 * s;
                const h = 取地形高(数据.地形, 边界, x, z);
                const 面 = (上[k][j] * (1 - ss) + 上[k][j + 1] * ss) * (1 - tt) + (上[k + 1][j] * (1 - ss) + 上[k + 1][j + 1] * ss) * tt;
                const 埋 = h - 面;
                const 浮 = 面 - h;
                if (埋 > 最大埋) 最大埋 = 埋;
                if (浮 > 最大浮) 最大浮 = 浮;
              }
            }
            const 段5 = Math.max(1, Math.ceil(长 / 5));
            for (let k = 0; k < 段5; k++) {
              const t0 = k / 段5;
              const t1 = (k + 1) / 段5;
              const tm = (t0 + t1) / 2;
              const h0 = 取地形高(数据.地形, 边界, 甲.x + dx * t0, 甲.z + dz * t0);
              const h1 = 取地形高(数据.地形, 边界, 甲.x + dx * t1, 甲.z + dz * t1);
              const hm = 取地形高(数据.地形, 边界, 甲.x + dx * tm, 甲.z + dz * tm);
              最大5米差 = Math.max(最大5米差, Math.abs(h0 - hm), Math.abs(h1 - hm));
              子段数 += 1;
            }
            const 段20 = Math.max(1, Math.ceil(长 / 20));
            for (let k = 0; k < 段20; k++) {
              const t0 = k / 段20;
              const t1 = (k + 1) / 段20;
              const tm = (t0 + t1) / 2;
              const h0 = 取地形高(数据.地形, 边界, 甲.x + dx * t0, 甲.z + dz * t0);
              const h1 = 取地形高(数据.地形, 边界, 甲.x + dx * t1, 甲.z + dz * t1);
              const hm = 取地形高(数据.地形, 边界, 甲.x + dx * tm, 甲.z + dz * tm);
              最大20米差 = Math.max(最大20米差, Math.abs(h0 - hm), Math.abs(h1 - hm));
            }
          }
        }
      }
    }
  }
  assert.ok(采样数 > 100000);
  assert.ok(子段数 > 100000);
  assert.ok(最大埋 <= 0.02, `道路被地形掩埋 ${最大埋}`);
  assert.ok(最大浮 <= 0.65, `道路悬空 ${最大浮}`);
  assert.ok(最大5米差 <= 2.5, `5m 子段高差 ${最大5米差}`);
  assert.ok(最大20米差 <= 6, `20m 子段高差 ${最大20米差}`);
});

test('海岸线_多区间按区判定且水域六区内部与外海一致', () => {
  const 区间们 = 取岸线区间(-6000);
  assert.ok(区间们.length >= 3, `z=-6000 区间数 ${区间们.length}`);
  assert.equal(是岸线内(3000, 3800), true);
  assert.equal(是岸线内(-2100, -6000), false);
  assert.ok(离岸距离米(-2100, -6000) > 60, `山湖离岸 ${离岸距离米(-2100, -6000)}`);
  assert.ok(离岸距离米(3000, 3800) > 300, `市中心离岸 ${离岸距离米(3000, 3800)}`);
  for (const [x, z] of [[-4900, -8400], [4900, -8400], [-4900, 8400], [4900, 8400]]) {
    assert.equal(是岸线内(x, z), false, `四角水域 ${x},${z}`);
    assert.equal(取地点标签(x, z), 取文本('位置.外海'), `四角标签 ${x},${z}`);
  }
  assert.equal(取地点标签(0, 9000), 取文本('位置.外海'));
  const 外沿 = 取岸线边界纵坐标(-6000);
  const 块们 = 取岸线区间(-6000);
  assert.ok(块们.length >= 3, `z=-6000 区间数 ${块们.length}`);
  assert.ok(外沿.westX <= 块们[0].westX + 0.01);
  assert.ok(外沿.eastX >= 块们[块们.length - 1].eastX - 0.01);
});

test('区块档位表_与性能预算口径一致', () => {
  assert.deepEqual(区块档位表.low, { 活跃区块: 12, 预取半径米: 520, LOD0半径米: 320 });
  assert.deepEqual(区块档位表.medium, { 活跃区块: 16, 预取半径米: 720, LOD0半径米: 320 });
  assert.deepEqual(区块档位表.high, { 活跃区块: 20, 预取半径米: 800, LOD0半径米: 320 });
  assert.equal(区块网格桶数.LOD0, 5);
  assert.equal(区块网格桶数.LOD1, 2);
  const 场景 = new THREE.Group();
  const 流式 = 创建世界区块流式({ 档位: 'medium', 场景: 场景 as never });
  流式.更新({ x: 3000, z: 3800 });
  const 统计 = 流式.统计();
  assert.equal(统计.档位, 'medium');
  assert.equal(统计.最大单块网格数 <= 区块网格桶数.LOD0, true);
  assert.ok(统计.最大单块三角形 <= 60000, `最大三角形 ${统计.最大单块三角形}`);
  assert.ok(统计.最大单块顶点 <= 65536, `最大顶点 ${统计.最大单块顶点}`);
});
