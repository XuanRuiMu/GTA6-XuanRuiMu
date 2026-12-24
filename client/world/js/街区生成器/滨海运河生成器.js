import { 建生成结果 } from './街区生成器.js';
import { 取区域骨架 } from '../../../../shared/domain/世界骨架.js';
import { 区域材质族 } from '../../../../shared/domain/世界材质族.js';
import { 桑葚32随机 } from '../随机.js';

const 海滨大道宽米 = 16;
const 支路宽米 = 12;
const 人行道宽米 = 4;
const 运河宽米 = 20;
const 沙滩宽米 = 40;
const 退界米 = 3;

const 装饰艺术主色 = [0xf2e3cf, 0xe9c9b8, 0xbfe0d5, 0xf5d5a8, 0xf7ece0, 0xd9e6ea];
const 装饰艺术强调 = [0x2f5d62, 0x8c3b2e, 0x7a5a3a, 0x35576b, 0x5e7f6a];

function 岸线回路(边界) {
  const { minX, maxX, minZ, maxZ } = 边界;
  const 南 = maxZ - 32;
  const 中 = (minX + maxX) / 2;
  return [
    { x: minX, z: minZ },
    { x: maxX, z: minZ },
    { x: maxX, z: 南 - 108 },
    { x: maxX - 18, z: 南 - 58 },
    { x: maxX - 60, z: 南 - 16 },
    { x: maxX - 118, z: 南 - 4 },
    { x: 中, z: 南 },
    { x: minX + 118, z: 南 - 4 },
    { x: minX + 60, z: 南 - 16 },
    { x: minX + 18, z: 南 - 58 },
    { x: minX, z: 南 - 108 }
  ];
}

function 沙滩多边形(岸线, 宽米) {
  const 南段 = 岸线.filter((点) => 点.z > 岸线[0].z + 160);
  const 内侧 = 南段.map((点) => ({ x: 点.x, z: Math.min(点.z - 宽米, 点.z) }));
  return [...南段, ...内侧.reverse()];
}

function 运河孔(中心线, 宽米) {
  const 半 = 宽米 / 2;
  const 甲 = 中心线[0];
  const 乙 = 中心线[中心线.length - 1];
  return [
    { x: Math.min(甲.x, 乙.x) - 半, z: Math.min(甲.z, 乙.z) },
    { x: Math.max(甲.x, 乙.x) + 半, z: Math.min(甲.z, 乙.z) },
    { x: Math.max(甲.x, 乙.x) + 半, z: Math.max(甲.z, 乙.z) },
    { x: Math.min(甲.x, 乙.x) - 半, z: Math.max(甲.z, 乙.z) }
  ];
}

function 布局(边界) {
  const { minX, maxX, minZ, maxZ } = 边界;
  return {
    西道X: minX + 40,
    东道X: maxX - 40,
    北街Z: minZ + 56,
    中街Z: minZ + 150,
    海滨Z: maxZ - 80,
    运河X: (minX + maxX) / 2,
    运河北端Z: minZ + 70,
    运河南端Z: maxZ - 32
  };
}

function 街块(布) {
  const 西道内 = 布.西道X + 海滨大道宽米 / 2 + 人行道宽米 + 退界米;
  const 东道内 = 布.东道X - 海滨大道宽米 / 2 - 人行道宽米 - 退界米;
  const 北内 = 布.北街Z + 支路宽米 / 2 + 人行道宽米 + 退界米;
  const 南内 = 布.海滨Z - 支路宽米 / 2 - 人行道宽米 - 退界米;
  const 运河西 = 布.运河X - 运河宽米 / 2 - 人行道宽米 - 退界米;
  const 运河东 = 布.运河X + 运河宽米 / 2 + 人行道宽米 + 退界米;
  const 中北 = 布.中街Z - 支路宽米 / 2 - 人行道宽米 - 退界米;
  const 中南 = 布.中街Z + 支路宽米 / 2 + 人行道宽米 + 退界米;
  const 矩形 = (id, x0, x1, z0, z1) => ({
    id, 用途: '商住',
    多边形: [{ x: x0, z: z0 }, { x: x1, z: z0 }, { x: x1, z: z1 }, { x: x0, z: z1 }]
  });
  return [
    矩形('街区西北', 西道内, 运河西, 北内, 中北),
    矩形('街区西南', 西道内, 运河西, 中南, 南内),
    矩形('街区东北', 运河东, 东道内, 北内, 中北),
    矩形('街区东南', 运河东, 东道内, 中南, 南内)
  ];
}

function 装饰建筑(块, 随机, 参数, 计数) {
  const 建筑 = [];
  const x0 = 块.多边形[0].x, z0 = 块.多边形[0].z, x1 = 块.多边形[2].x, z1 = 块.多边形[2].z;
  const 临街 = 参数.天际线;
  const 列数 = Math.max(1, Math.round((x1 - x0) / 30));
  const 行数 = Math.max(1, Math.round((z1 - z0) / 26));
  const 宽 = (x1 - x0) / 列数;
  const 深 = (z1 - z0) / 行数;
  for (let 列 = 0; 列 < 列数; 列++) {
    for (let 行 = 0; 行 < 行数; 行++) {
      const 缩 = 退界米 * 0.5 + 随机() * 1.2;
      const bx0 = x0 + 列 * 宽 + 缩;
      const bz0 = z0 + 行 * 深 + 缩;
      const bx1 = bx0 + 宽 - 缩 * 2;
      const bz1 = bz0 + 深 - 缩 * 2;
      if (bx1 - bx0 < 9 || bz1 - bz0 < 9) continue;
      const 高层 = 随机() < 临街.高层占比 + 0.1;
      const 高度米 = 高层
        ? Math.round(临街.最高高度米 * (0.6 + 随机() * 0.4) * 10) / 10
        : Math.round((临街.最低高度米 + 随机() * (临街.平均高度米 - 临街.最低高度米 + 8)) * 10) / 10;
      建筑.push({
        id: `装饰楼${++计数.值}`,
        多边形: [{ x: bx0, z: bz0 }, { x: bx1, z: bz0 }, { x: bx1, z: bz1 }, { x: bx0, z: bz1 }],
        高度米,
        基面米: 0,
        层数: Math.max(2, Math.round(高度米 / 3.4)),
        临街米: 缩,
        塔楼: 高层 && 随机() < 0.45,
        风格: {
          名: '装饰艺术',
          主色: 装饰艺术主色[Math.floor(随机() * 装饰艺术主色.length)],
          强调色: 装饰艺术强调[Math.floor(随机() * 装饰艺术强调.length)],
          竖向饰带: 1,
          檐口米: 1.2
        }
      });
    }
  }
  return 建筑;
}

function 路网(边界, 布) {
  const { minX, maxX, minZ, maxZ } = 边界;
  const 段 = (id, 名称, 类别, 起, 止, 宽米, 桥 = false) => ({ id, 名称, 类别, 起, 止, 宽米, 人行道宽米, 桥 });
  return [
    段('海滨大道', 'Ocean Drive', '海滨大道', { x: 布.西道X, z: 布.海滨Z }, { x: 布.东道X, z: 布.海滨Z }, 海滨大道宽米),
    段('东滨路', 'Collins Ave', '主干道', { x: 布.东道X, z: 布.海滨Z }, { x: 布.东道X, z: 布.北街Z }, 支路宽米),
    段('北街', 'Lummus St', '支路', { x: 布.东道X, z: 布.北街Z }, { x: 布.西道X, z: 布.北街Z }, 支路宽米),
    段('西滨路', 'Washington Ave', '主干道', { x: 布.西道X, z: 布.北街Z }, { x: 布.西道X, z: 布.海滨Z }, 支路宽米),
    段('跨运河街', 'Ocean Ct', '支路', { x: 布.西道X, z: 布.中街Z }, { x: 布.东道X, z: 布.中街Z }, 支路宽米, true)
  ].map((项) => ({ ...项, 起: { x: Math.max(minX + 4, Math.min(maxX - 4, 项.起.x)), z: Math.max(minZ + 4, Math.min(maxZ - 4, 项.起.z)) }, 止: { x: Math.max(minX + 4, Math.min(maxX - 4, 项.止.x)), z: Math.max(minZ + 4, Math.min(maxZ - 4, 项.止.z)) } }));
}

function 植被与家具(边界, 布, 随机) {
  const 树木 = [];
  const 家具 = [];
  const { minX, maxX, minZ, maxZ } = 边界;
  for (let x = minX + 46; x <= maxX - 46; x += 18) {
    if (Math.abs(x - 布.运河X) < 18) continue;
    树木.push({ x, z: 布.海滨Z + 5, 品种: '椰枣棕榈', 高度米: 11 + 随机() * 4 });
    树木.push({ x: x + 9, z: 布.海滨Z + 5, 品种: '王棕', 高度米: 9 + 随机() * 3 });
  }
  for (let x = minX + 54; x <= maxX - 54; x += 22) {
    if (Math.abs(x - 布.运河X) < 20) continue;
    树木.push({ x: x + 随机() * 4, z: maxZ - 52 - 随机() * 10, 品种: '椰枣棕榈', 高度米: 8 + 随机() * 3 });
  }
  for (let z = 布.运河北端Z + 12; z <= 布.运河南端Z - 12; z += 18) {
    树木.push({ x: 布.运河X - 运河宽米 / 2 - 4, z, 品种: '王棕', 高度米: 10 + 随机() * 3 });
    树木.push({ x: 布.运河X + 运河宽米 / 2 + 4, z: z + 6, 品种: '王棕', 高度米: 10 + 随机() * 3 });
  }
  for (let x = minX + 48; x <= maxX - 48; x += 24) {
    if (Math.abs(x - 布.运河X) < 14) continue;
    家具.push({ x, z: 布.海滨Z - 海滨大道宽米 / 2 - 1.7, 种类: '路灯', 朝向: Math.PI });
    if (随机() < 0.5) 家具.push({ x: x + 12, z: 布.海滨Z + 2.6, 种类: '长椅', 朝向: Math.PI });
    if (随机() < 0.35) 家具.push({ x: x + 6, z: 布.海滨Z + 3.4, 种类: '垃圾桶', 朝向: 0 });
  }
  for (let x = minX + 62; x <= maxX - 62; x += 16) {
    if (Math.abs(x - 布.运河X) < 18) continue;
    家具.push({ x: x + 随机() * 5, z: maxZ - 44 - 随机() * 8, 种类: '遮阳伞', 朝向: Math.PI });
  }
  for (let z = 布.运河北端Z + 10; z <= 布.运河南端Z - 10; z += 7) {
    家具.push({ x: 布.运河X - 运河宽米 / 2 - 0.9, z, 种类: '护栏', 朝向: 0 });
    家具.push({ x: 布.运河X + 运河宽米 / 2 + 0.9, z, 种类: '护栏', 朝向: 0 });
  }
  for (let z = minZ + 60; z <= 布.北街Z - 8; z += 26) {
    家具.push({ x: 布.西道X - 海滨大道宽米 / 2 - 1.7, z, 种类: '路灯', 朝向: Math.PI / 2 });
    家具.push({ x: 布.东道X + 海滨大道宽米 / 2 + 1.7, z, 种类: '路灯', 朝向: -Math.PI / 2 });
  }
  return { 树木, 家具 };
}

export function 生成滨海运河街区({ 区域, bounds, 种子 = 1 }) {
  const 边界 = bounds ?? 区域.bounds;
  const 参数 = 区域.生态参数;
  const 随机 = 桑葚32随机(种子 * 40503 + 11);
  const 布 = 布局(边界);
  const 岸线 = 岸线回路(边界);
  const 运河中心线 = [{ x: 布.运河X, z: 布.运河南端Z }, { x: 布.运河X, z: 布.运河北端Z }];
  const 运河 = [{
    id: '海洋运河',
    名称: 'Vice Beach Canal',
    中心线: 运河中心线,
    宽度米: 运河宽米,
    孔: 运河孔(运河中心线, 运河宽米)
  }];
  const 街块们 = 街块(布);
  const 计数 = { 值: 0 };
  const 建筑 = 街块们.flatMap((块) => 装饰建筑(块, 随机, 参数, 计数));
  const { 树木, 家具 } = 植被与家具(边界, 布, 随机);

  const 骨架 = 取区域骨架(区域.id);
  const 子区序列 = (区域.子区序列 ?? []).filter((子区) => 子区.矩形.minX < 边界.maxX && 子区.矩形.maxX > 边界.minX && 子区.矩形.minZ < 边界.maxZ && 子区.矩形.maxZ > 边界.minZ);
  const 地标落点 = (骨架?.地标序列 ?? []).filter((地标) => 地标.x >= 边界.minX && 地标.x <= 边界.maxX && 地标.z >= 边界.minZ && 地标.z <= 边界.maxZ);
  return 建生成结果({
    区域, 边界, 种子, 生成器: '滨海都市生成器',
    子区序列, 地标落点, 材质族: [...(区域材质族[区域.id] ?? [])],
    岸线, 沙滩: { 多边形: 沙滩多边形(岸线, 沙滩宽米), 宽度米: 沙滩宽米 },
    运河,
    路网: 路网(边界, 布),
    街区: 街块们,
    建筑, 树木, 街道家具: 家具
  });
}

export const 滨海都市生成器 = Object.freeze({ id: '滨海都市', 说明: '海岸线 + 运河 + 沙滩 + 装饰艺术立面', 生成: 生成滨海运河街区 });
