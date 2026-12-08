import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { 区域表, 区域索引, 取区域, 取区域参数, 区域边界线, 区域中心, 垂直切片, 世界边界 } from '../../shared/domain/区域表.js';
import { 生成垂直切片, 取生成器, 切片开关 } from '../../client/world/js/街区生成器/生成器注册.js';
import { 校验生成结果 } from '../../client/world/js/街区生成器/街区生成器.js';

const 生成器目录 = 'client/world/js/街区生成器';

type 点样 = { x: number; z: number };
type 楼样 = { id: string; 多边形: 点样[]; 高度米: number; 风格: { 名: string; 主色: number; 强调色: number } };
type 段样 = { id: string; 名称: string; 类别: string; 起: 点样; 止: 点样; 宽米: number; 人行道宽米: number; 桥: boolean };
type 件样 = { x: number; z: number; 种类: string; 朝向: number };
type 街区样 = { id: string; 用途: string; 多边形: 点样[] };
type 生成结果样 = {
  区域id: string;
  生成器: string;
  边界: { minX: number; maxX: number; minZ: number; maxZ: number };
  岸线: 点样[] | null;
  沙滩: { 多边形: 点样[]; 宽度米: number } | null;
  运河: Array<{ 中心线: 点样[]; 宽度米: number; 孔: 点样[] }>;
  路网: 段样[];
  街区: 街区样[];
  建筑: 楼样[];
  树木: Array<{ x: number; z: number; 品种: string; 高度米: number }>;
  街道家具: 件样[];
  统计: { 路网段: number; 街区: number; 建筑: number; 建筑平均高度米: number; 树木: number; 街道家具: number; 运河段: number };
};
const 生成切片样 = (选项: { 形态: '滨海运河' | '网格'; bounds?: { minX: number; maxX: number; minZ: number; maxZ: number } }) => 生成垂直切片(选项) as unknown as 生成结果样;


test('区域表_六区域齐备且四类参数完整', () => {
  assert.equal(区域表.length, 6);
  assert.deepEqual(区域表.map((区域) => 区域.名称), ['Vice City', 'Leonida Keys', 'Grassrivers', 'Port Gellhorn', 'Ambrosia', 'Mount Kalaga']);
  const 地形 = new Set(区域表.map((区域) => 区域.地形));
  for (const 项 of ['滨海城区', '岛链', '湿地', '工业镇', '丘陵']) assert.equal(地形.has(项 as never), true, 项);
  for (const 区域 of 区域表) {
    assert.equal(typeof 区域.中文名, 'string');
    assert.ok(区域.bounds.maxX > 区域.bounds.minX && 区域.bounds.maxZ > 区域.bounds.minZ);
    assert.ok(区域.生态参数.植被.length >= 2);
    assert.ok(区域.生态参数.天际线.最高高度米 > 区域.生态参数.天际线.最低高度米);
    assert.ok(['滨海运河', '网格'].includes(区域.生成器));
    assert.deepEqual(Object.keys(区域.生态参数).sort(), ['天际线', '沙滩宽米', '植被', '路面'].sort());
  }
});

test('区域表_六区域边界互不重叠且铺满世界', () => {
  for (let 甲 = 0; 甲 < 区域表.length; 甲++) {
    for (let 乙 = 甲 + 1; 乙 < 区域表.length; 乙++) {
      const a = 区域表[甲].bounds, b = 区域表[乙].bounds;
      const 重叠 = a.minX < b.maxX && a.maxX > b.minX && a.minZ < b.maxZ && a.maxZ > b.minZ;
      assert.equal(重叠, false, `${区域表[甲].名称} 与 ${区域表[乙].名称} 重叠`);
    }
  }
  const 面积和 = 区域表.reduce((和, 区域) => 和 + (区域.bounds.maxX - 区域.bounds.minX) * (区域.bounds.maxZ - 区域.bounds.minZ), 0);
  const 世界面 = (世界边界.最大X - 世界边界.最小X) * (世界边界.最大Z - 世界边界.最小Z);
  assert.equal(面积和, 世界面);
});

test('区域表_按坐标取区域_切片落在罪恶都市内', () => {
  assert.equal(取区域(0, 4000)?.id, '罪恶都市');
  assert.equal(取区域(-2000, 5000)?.id, '雷奥尼达群岛');
  assert.equal(取区域(-2000, 3000)?.id, '盖尔霍恩港');
  assert.equal(取区域(0, 0)?.id, '草河');
  assert.equal(取区域(1500, 0)?.id, '安布罗西亚');
  assert.equal(取区域(0, -4000)?.id, '卡拉加山');
  assert.equal(取区域(Number.NaN, 0), null);
  const 中心 = 区域中心(垂直切片.bounds);
  assert.equal(取区域(中心.x, 中心.z)?.id, 垂直切片.区域id);
  assert.equal(取区域参数('罪恶都市').天际线.立面风格, '装饰艺术');
  assert.equal(取区域参数('未知区域').植被.length >= 2, true);
});

test('区域表_边界线闭合四边', () => {
  for (const 区域 of 区域表) {
    const 线 = 区域边界线(区域.bounds);
    assert.equal(线.length, 4);
    for (let i = 0; i < 4; i++) assert.deepEqual(线[i][1], 线[(i + 1) % 4][0]);
  }
});

test('滨海运河生成器_切片_岸线运河沙滩棕榈装饰艺术齐备', () => {
  const 结果 = 生成切片样({ 形态: '滨海运河' });
  assert.equal(校验生成结果(结果), true);
  assert.equal(结果.生成器, '滨海运河生成器');
  assert.equal(结果.区域id, '罪恶都市');
  assert.ok(结果.岸线 && 结果.岸线.length >= 10);
  assert.ok(结果.沙滩 && 结果.沙滩.多边形.length >= 6);
  assert.equal(结果.运河.length, 1);
  assert.ok(结果.运河[0].宽度米 >= 12 && 结果.运河[0].孔.length === 4);
  assert.ok(结果.统计.路网段 >= 4);
  assert.ok(结果.统计.建筑 >= 8);
  assert.ok(结果.统计.树木 >= 20);
  assert.ok(结果.统计.街道家具 >= 20);
  assert.equal(结果.建筑.every((楼) => 楼.风格.名 === '装饰艺术'), true);
  assert.equal(结果.树木.every((树) => ['椰枣棕榈', '王棕', '榕树', '花坛'].includes(树.品种)), true);
  const 高度 = 结果.建筑.map((楼) => 楼.高度米);
  assert.ok(Math.max(...高度) <= 取区域参数('罪恶都市').天际线.最高高度米);
  const 黄 = 结果.街道家具.some((件) => 件.种类 === '遮阳伞');
  const 灯 = 结果.街道家具.some((件) => 件.种类 === '路灯');
  assert.equal(黄 && 灯, true);
});

test('滨海运河生成器_路网闭环_可绕行一圈且跨运河有桥', () => {
  const 结果 = 生成切片样({ 形态: '滨海运河' });
  const 关键点 = (甲: { x: number; z: number }, 乙: { x: number; z: number }) => Math.abs(甲.x - 乙.x) < 0.5 && Math.abs(甲.z - 乙.z) < 0.5;
  const 段们 = 结果.路网;
  const 环 = ['海滨大道', '东滨路', '北街', '西滨路'];
  for (const 名 of 环) assert.ok(段们.some((段) => 段.id === 名), 名);
  const 海滨 = 段们.find((段) => 段.id === '海滨大道')!;
  const 东 = 段们.find((段) => 段.id === '东滨路')!;
  const 北 = 段们.find((段) => 段.id === '北街')!;
  const 西 = 段们.find((段) => 段.id === '西滨路')!;
  assert.equal(Math.abs(东.止.x - 海滨.起.x) < 0.5 || Math.abs(东.止.x - 海滨.止.x) < 0.5, true);
  assert.equal(关键点(东.起, 海滨.止) || 关键点(东.起, 海滨.起), true);
  assert.equal(关键点(北.止, 东.止) || 关键点(北.起, 东.止), true);
  assert.equal(关键点(西.止, 北.止) || 关键点(西.起, 北.止), true);
  assert.equal(关键点(海滨.起, 西.止) || 关键点(海滨.止, 西.止) || Math.abs(西.止.z - 海滨.止.z) < 0.5, true);
  const 跨河 = 段们.filter((段) => 段.桥);
  assert.ok(跨河.length >= 1);
  const 运河x = 结果.运河[0].中心线[0].x;
  assert.ok(跨河.every((段) => Math.min(段.起.x, 段.止.x) <= 运河x && Math.max(段.起.x, 段.止.x) >= 运河x));
});

test('滨海运河生成器_罪恶都市切片不得出现纽约特征', () => {
  const 结果 = 生成切片样({ 形态: '滨海运河' });
  assert.equal(结果.街区.every((块) => 块.用途 !== '公园'), true);
  assert.equal(结果.街区.length, 4);
  assert.ok(结果.路网.length <= 8);
  const 南北 = 结果.路网.filter((段) => Math.abs(段.止.x - 段.起.x) < 0.5).length;
  const 东西 = 结果.路网.filter((段) => Math.abs(段.止.z - 段.起.z) < 0.5).length;
  assert.ok(南北 >= 2 && 东西 >= 2);
  const 名称 = 结果.路网.map((段) => 段.名称).join('|');
  assert.doesNotMatch(名称, /\d+(st|nd|rd|th) (St|Ave)\b/i);
  assert.doesNotMatch(名称, /Broadway|Park Ave|Lexington|Madison/i);
  assert.equal(结果.街区.some((块) => /公园|Greenbelt|Central/i.test(块.id)), false);
  assert.ok(结果.沙滩 && 结果.沙滩.宽度米 > 0);
  const 生成器源码 = readdirSync(生成器目录).filter((名) => 名.endsWith('.js')).map((名) => readFileSync(join(生成器目录, 名), 'utf8')).join('\n');
  assert.doesNotMatch(生成器源码, /罪恶都市地名/);
});

test('网格街区生成器_占位形态_正交网格与建筑', () => {
  const 草河 = 区域索引.get('草河')!;
  const 结果 = 取生成器('草河').生成({ 区域: 草河, bounds: { minX: 0, maxX: 320, minZ: 0, maxZ: 320 }, 种子: 21 }) as unknown as 生成结果样;
  assert.equal(校验生成结果(结果), true);
  assert.equal(结果.生成器, '网格街区生成器');
  assert.equal(结果.岸线, null);
  assert.equal(结果.运河.length, 0);
  assert.ok(结果.统计.建筑 >= 6);
  assert.ok(结果.路网.every((段) => Math.abs(段.起.x - 段.止.x) < 0.5 || Math.abs(段.起.z - 段.止.z) < 0.5));
  assert.equal(结果.建筑.every((楼) => 楼.风格.名 === 草河.生态参数.天际线.立面风格), true);
  assert.equal(取生成器('草河').id, '网格');
  assert.equal(取生成器('罪恶都市').id, '滨海运河');
});

test('生成器注册_开关可退回旧形态', () => {
  const 外部 = globalThis as unknown as { __GTA6_世界切片?: string };
  try {
    外部.__GTA6_世界切片 = '关闭';
    assert.deepEqual(切片开关(), { 开: false, 形态: '关闭' });
    外部.__GTA6_世界切片 = '网格';
    assert.deepEqual(切片开关(), { 开: true, 形态: '网格' });
    外部.__GTA6_世界切片 = '1';
    assert.deepEqual(切片开关(), { 开: true, 形态: '滨海运河' });
  } finally {
    delete 外部.__GTA6_世界切片;
  }
});

test('生成结果契约_越界建筑被拒绝', () => {
  const 结果 = 生成切片样({ 形态: '滨海运河' });
  const 坏 = structuredClone(结果) as unknown as 生成结果样;
  坏.建筑[0].多边形[0].x = 结果.边界.maxX + 40;
  assert.throws(() => 校验生成结果(坏), /建筑越界/);
  const 坏路 = structuredClone(结果) as unknown as 生成结果样;
  坏路.路网[0].起 = { x: 结果.边界.minX - 50, z: 0 };
  assert.throws(() => 校验生成结果(坏路), /路网段越界/);
});
