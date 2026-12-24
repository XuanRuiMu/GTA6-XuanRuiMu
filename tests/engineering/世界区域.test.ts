import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { 区域表, 区域索引, 取区域, 取区域参数, 区域边界线, 区域中心, 垂直切片, 世界边界 } from '../../shared/domain/区域表.js';
import { 生成垂直切片, 取生成器, 切片开关, 生成器表 } from '../../client/world/js/街区生成器/生成器注册.js';
import { 校验生成结果 } from '../../client/world/js/街区生成器/街区生成器.js';
import { 全局材质族, 材质族色, 区域地面材质族, 区域天际线材质族, 地标类型材质族 } from '../../shared/domain/世界材质族.js';
import { 生成骨架, 区块坐标 } from '../../shared/domain/世界骨架.js';
import { 道路表, 世界桥梁表, 最近道路 } from '../../shared/domain/世界路网.js';
import { 初始载具点位, 载具点位合法 } from '../../shared/domain/世界锚点派生.js';
import { 目的地注册表, 区域目的地注册表, 是水域坐标, 水面高度 } from '../../shared/domain/罪恶都市世界.js';
import { 是骨架陆地 } from '../../shared/domain/世界骨架.js';
import { 取子区 } from '../../shared/domain/区域表.js';

const 生成器目录 = 'client/world/js/街区生成器';

type 点样 = { x: number; z: number };
type 楼样 = { id: string; 多边形: 点样[]; 高度米: number; 风格: { 名: string; 主色: number; 强调色: number } };
type 段样 = { id: string; 名称: string; 类别: string; 起: 点样; 止: 点样; 宽米: number; 人行道宽米: number; 桥: boolean };
type 件样 = { x: number; z: number; 种类: string; 朝向: number };
type 街区样 = { id: string; 用途: string; 多边形: 点样[] };
type 区块样 = { x: number; z: number; 区域id: string; 子区id: string; 类型: string; bounds: { minX: number; maxX: number; minZ: number; maxZ: number } };
type 生成结果样 = {
  版本: number;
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
  区块表: 区块样[];
  子区序列: Array<{ id: string }>;
  桥梁: Array<{ id: string; 起: 点样; 止: 点样; 宽: number; 类型: string }>;
  水域多边形: 点样[][];
  地形高度: { 最低米: number; 最高米: number };
  地标落点: Array<{ id: string; x: number; z: number }>;
  材质族: string[];
  统计: { 路网段: number; 街区: number; 建筑: number; 建筑平均高度米: number; 树木: number; 街道家具: number; 运河段: number; 区块数: number; 子区数: number; 桥梁数: number; 水域多边形数: number; 地标落点数: number; 材质族数: number };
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
    assert.ok(['滨海都市', '岛链', '湿地', '工业港', '甘蔗农业', '丘陵公园'].includes(区域.生成器));
    assert.equal(区域.状态, '正式');
    assert.ok(区域.子区序列.length >= 4);
    assert.ok(区域.海拔范围米[1] >= 区域.海拔范围米[0]);
    assert.ok(区域.密度倍率 > 0);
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
  assert.equal(世界面, 170000000);
});

test('区域表_按坐标取区域_切片落在罪恶都市内', () => {
  assert.equal(取区域(3000, 5000)?.id, '罪恶都市');
  assert.equal(取区域(-2000, 5000)?.id, '雷奥尼达群岛');
  assert.equal(取区域(-2000, -3000)?.id, '盖尔霍恩港');
  assert.equal(取区域(0, 0)?.id, '草河');
  assert.equal(取区域(2000, -3000)?.id, '安布罗西亚');
  assert.equal(取区域(0, -5000)?.id, '卡拉加山');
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

test('滨海都市生成器_切片_岸线运河沙滩棕榈装饰艺术齐备', () => {
  const 结果 = 生成切片样({ 形态: '滨海运河' });
  assert.equal(校验生成结果(结果), true);
  assert.equal(结果.版本, 2);
  assert.equal(结果.生成器, '滨海都市生成器');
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

test('滨海都市生成器_路网闭环_可绕行一圈且跨运河有桥', () => {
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
  assert.equal(结果.桥梁.length, 跨河.length);
});

test('滨海都市生成器_罪恶都市切片不得出现纽约特征', () => {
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
  assert.ok(结果.区块表.length >= 1);
  assert.equal(结果.区块表.every((块) => 块.区域id === '罪恶都市'), true);
  assert.ok(结果.子区序列.length >= 1);
  assert.ok(结果.材质族.length >= 6 && 结果.材质族.every((族) => 全局材质族.includes(族)));
  assert.ok(结果.水域多边形.length >= 1);
  assert.ok(结果.地标落点.length >= 1);
  assert.deepEqual(结果.地形高度, { 最低米: 0, 最高米: 6 });
  const 生成器源码 = readdirSync(生成器目录).filter((名) => 名.endsWith('.js')).map((名) => readFileSync(join(生成器目录, 名), 'utf8')).join('\n');
  assert.doesNotMatch(生成器源码, /罪恶都市地名/);
});

test('网格街区生成器_占位形态_正交网格与建筑', () => {
  const 草河 = 区域索引.get('草河')!;
  const 网格 = 生成器表['网格'];
  const 结果 = 网格.生成({ 区域: 草河, bounds: { minX: 0, maxX: 320, minZ: 0, maxZ: 320 }, 种子: 21 }) as unknown as 生成结果样;
  assert.equal(校验生成结果(结果), true);
  assert.equal(结果.版本, 2);
  assert.equal(结果.生成器, '网格街区生成器');
  assert.equal(结果.岸线, null);
  assert.equal(结果.运河.length, 0);
  assert.ok(结果.统计.建筑 >= 6);
  assert.ok(结果.路网.every((段) => Math.abs(段.起.x - 段.止.x) < 0.5 || Math.abs(段.止.z - 段.起.z) < 0.5));
  assert.equal(结果.建筑.every((楼) => 楼.风格.名 === 草河.生态参数.天际线.立面风格), true);
  assert.ok(结果.区块表.length >= 1 && 结果.区块表.every((块) => 块.区域id === '草河'));
  assert.ok(结果.材质族.length >= 4 && 结果.材质族.every((族) => 全局材质族.includes(族)));
  assert.deepEqual(结果.地形高度, { 最低米: -0.5, 最高米: 2 });
  assert.equal(取生成器('草河').id, '湿地');
  assert.equal(取生成器('罪恶都市').id, '滨海都市');
  assert.equal(取生成器('雷奥尼达群岛').id, '岛链');
  assert.equal(取生成器('盖尔霍恩港').id, '工业港');
  assert.equal(取生成器('安布罗西亚').id, '甘蔗农业');
  assert.equal(取生成器('卡拉加山').id, '丘陵公园');
  const 注册表 = 生成器表 as Record<string, unknown>;
  for (const id of ['滨海都市', '岛链', '湿地', '工业港', '甘蔗农业', '丘陵公园', '滨海运河', '网格']) {
    assert.ok(注册表[id], `生成器表缺少 ${id}`);
  }
  assert.equal(生成器表['滨海运河'], 生成器表['滨海都市']);
  assert.equal(网格.id, '网格');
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

test('生成结果契约_版本二区块表与材质族校验', () => {
  const 结果 = 生成切片样({ 形态: '滨海运河' });
  const 坏块 = structuredClone(结果) as unknown as 生成结果样;
  坏块.区块表[0].bounds.minX += 10;
  assert.throws(() => 校验生成结果(坏块), /区块未 400 对齐/);
  const 空块 = structuredClone(结果) as unknown as 生成结果样;
  空块.区块表 = [];
  assert.throws(() => 校验生成结果(空块), /区块表为空/);
  const 坏族 = structuredClone(结果) as unknown as 生成结果样;
  坏族.材质族.push('不存在的材质');
  assert.throws(() => 校验生成结果(坏族), /材质族不在全局表/);
  const 坏统计 = structuredClone(结果) as unknown as 生成结果样;
  坏统计.统计.区块数 += 1;
  assert.throws(() => 校验生成结果(坏统计), /统计区块数不一致/);
  const 旧版 = structuredClone(结果) as unknown as Record<string, unknown>;
  旧版.版本 = 1;
  delete 旧版.区块表;
  delete 旧版.子区序列;
  delete 旧版.桥梁;
  delete 旧版.水域多边形;
  delete 旧版.地形高度;
  delete 旧版.地标落点;
  delete 旧版.材质族;
  assert.equal(校验生成结果(旧版), true);
});

test('世界骨架_路网骨架与世界路网单一来源', () => {
  const 骨架 = 生成骨架();
  const 道路线 = new Set(道路表.map(道路 => 道路.pts.map(点 => `${点.x},${点.z}`).join('|')));
  const 骨架主 = new Set(骨架.区域序列.flatMap(区 => 区.路网骨架.主干道.map(线 => 线.map(点 => `${点.x},${点.z}`).join('|'))));
  assert.equal(骨架主.size, 道路表.length);
  for (const 线 of 骨架主) assert.ok(道路线.has(线));
  const 桥ids = new Set(骨架.区域序列.flatMap(区 => 区.路网骨架.桥.map(桥 => 桥.id)));
  assert.deepEqual([...桥ids].sort(), 世界桥梁表.map(桥 => 桥.id).sort());
  const 草河 = 骨架.区域序列.find(区 => 区.id === '草河')!;
  assert.ok(草河.路网骨架.主干道.some(线 => 线[0].x === 12 && 线[1].x === 12));
  assert.ok(草河.路网骨架.主干道.some(线 => 线[0].z === 8 && 线[1].z === 8));
  assert.equal(骨架.区域序列.some(区 => 区.路网骨架.主干道.some(线 => 线[0].x === 0 && 线[1].x === 0)), false);
  assert.equal(骨架.区域序列.some(区 => 区.路网骨架.主干道.some(线 => 线[0].z === 0 && 线[1].z === 0)), false);
  const 次干道 = 骨架.区域序列.reduce((和, 区) => 和 + 区.路网骨架.次干道.length, 0);
  const 土路 = 骨架.区域序列.reduce((和, 区) => 和 + 区.路网骨架.土路.length, 0);
  const 隧道 = 骨架.区域序列.reduce((和, 区) => 和 + 区.路网骨架.隧道.length, 0);
  const 赛道 = 骨架.区域序列.reduce((和, 区) => 和 + 区.路网骨架.赛道.length, 0);
  assert.ok(次干道 > 0 && 土路 > 0 && 隧道 > 0);
  assert.equal(赛道, 4);
  assert.equal(骨架.区域序列.find(区 => 区.id === '盖尔霍恩港')!.路网骨架.赛道.length, 1);
  assert.equal(骨架.区域序列.find(区 => 区.id === '罪恶都市')!.路网骨架.赛道.length, 3);
});

test('目的地_七目的地与区域目的地子区归属', () => {
  const 期望: Record<string, string> = {
    haibin: 'Ocean Beach',
    shizhongxin: 'Downtown',
    helipad: 'Downtown',
    gongyuan: 'Rockridge',
    matou: 'Vice Port 港区',
    jiaowai: '机场北郊',
    jichang: '机场北郊'
  };
  assert.equal(目的地注册表.length, 7);
  for (const 目的地 of 目的地注册表) {
    assert.equal(取子区(目的地.x, 目的地.z)?.id, 期望[目的地.id], 目的地.id);
    assert.equal(是骨架陆地(目的地.x, 目的地.z), true, 目的地.id);
    assert.ok((最近道路(目的地.x, 目的地.z, 30)[0]?.dist ?? Infinity) < 8, 目的地.id);
  }
  assert.equal(区域目的地注册表.length, 1);
  const 切片 = 区域目的地注册表[0]!;
  assert.equal(切片.id, 'haibin-slice');
  assert.equal(取子区(切片.x, 切片.z)?.id, 'Ocean Beach');
  const 海滨 = 目的地注册表.find(目的地 => 目的地.id === 'haibin')!;
  assert.ok(Math.hypot(切片.x - 海滨.x, 切片.z - 海滨.z) >= 150);
});

test('世界渲染_材质族色表与地面掩码渲染', async () => {
  assert.equal(全局材质族.length, 40);
  for (const 族 of 全局材质族) assert.equal(Number.isFinite(材质族色[族]), true, 族);
  assert.deepEqual(Object.keys(区域地面材质族).sort(), 区域表.map(区 => 区.id).sort());
  assert.deepEqual(Object.keys(区域天际线材质族).sort(), 区域表.map(区 => 区.id).sort());
  for (const 区 of 区域表) {
    assert.ok(全局材质族.includes(区域地面材质族[区.id]), 区.id);
    assert.ok(全局材质族.includes(区域天际线材质族[区.id]), 区.id);
  }
  const { 全部地标 } = await import('../../shared/domain/世界骨架.js');
  for (const 地标 of 全部地标()) assert.ok(全局材质族.includes(地标类型材质族[地标.类型]), 地标.类型);
  const { 创建世界地面 } = await import('../../client/world/js/世界地面.js');
  const { 创建世界天际线 } = await import('../../client/world/js/世界天际线.js');
  const { 创建世界地标 } = await import('../../client/world/js/世界地标.js');
  const 地面 = 创建世界地面();
  assert.equal(地面.统计.陆地块, 727);
  assert.equal(地面.统计.区域数, 6);
  assert.equal(地面.统计.材质数, 7);
  assert.ok(地面.统计.掩码格 > 0);
  assert.equal(地面.统计.地形块, 348);
  assert.ok(地面.统计.地形最高米 >= 400, `地形最高米 ${地面.统计.地形最高米}`);
  assert.ok(地面.统计.地形最低米 <= -2, `地形最低米 ${地面.统计.地形最低米}`);
  assert.equal(地面.统计.水面模式, '静态');
  assert.ok(地面.水面);
  assert.equal(地面.浅水面, null);
  const 地形网格 = 地面.group.children.filter(对象 => 对象.name.startsWith('世界地面地形_'));
  assert.equal(地形网格.length, 6);
  const 掩码网格 = 地面.group.children.filter(对象 => 对象.name.startsWith('世界地面掩码_'));
  assert.ok(掩码网格.length > 0);
  const 掩码格和 = 掩码网格.reduce((和, 对象) => 和 + ((对象.userData?.格数 as number | undefined) ?? 0), 0);
  assert.equal(掩码格和, 地面.统计.掩码格);
  for (const 网格 of 掩码网格) {
    const 几何 = (网格 as unknown as { geometry: { computeBoundingBox(): void; boundingBox: { min: { y: number } } | null } }).geometry;
    if (!几何.boundingBox) 几何.computeBoundingBox();
    assert.ok(几何.boundingBox && 几何.boundingBox.min.y >= -2.3, `${网格.name} 掩码格 y 过低`);
  }
  地面.释放();
  const 分区地面 = 创建世界地面({ 水面: false });
  assert.equal(分区地面.水面, null);
  assert.ok(分区地面.浅水面);
  assert.equal(分区地面.统计.浅水面格, 14297);
  assert.ok(分区地面.统计.高水面格 > 0);
  assert.ok(分区地面.高水面);
  assert.equal(分区地面.统计.材质数, 7);
  assert.equal(分区地面.统计.水面模式, '分区');
  const 浅水元素 = (分区地面.浅水面 as unknown as { instanceMatrix: { array: Float32Array } }).instanceMatrix.array;
  assert.ok(Math.abs(浅水元素[13] - (-0.48)) < 0.001);
  const 高水网格 = 分区地面.group.children.find(对象 => 对象.name === '世界高水面_卡拉加山');
  assert.ok(高水网格);
  const 高水几何 = (高水网格 as unknown as { geometry: { computeBoundingBox(): void; boundingBox: { min: { y: number }; max: { y: number } } | null } }).geometry;
  if (!高水几何.boundingBox) 高水几何.computeBoundingBox();
  assert.ok(高水几何.boundingBox && 高水几何.boundingBox.min.y >= -2.3 && 高水几何.boundingBox.max.y <= 420);
  分区地面.释放();
  const 天际线 = 创建世界天际线();
  assert.equal(天际线.统计.剪影数, 29);
  assert.equal(天际线.统计.材质数, 6);
  const 地标 = 创建世界地标();
  assert.equal(地标.统计.地标数, 99);
  assert.equal(地标.统计.材质数, 1);
  天际线.释放();
  地标.释放();
});

test('区块数据_路网街区桥梁按骨架派生且流式参数对齐设计', async () => {
  const { 取区块数据, 校验区块数据 } = await import('../../client/world/js/世界区块构建.js');
  const { 创建世界区块流式, 活跃区块上限, 区块预取半径米 } = await import('../../client/world/js/世界区块流式.js');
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
  for (const 线 of [...市中心.路网.主干道, ...市中心.路网.次干道]) {
    for (const 点 of 线) {
      assert.ok(点.x >= 市中心.边界.minX - 0.001 && 点.x <= 市中心.边界.maxX + 0.001);
      assert.ok(点.z >= 市中心.边界.minZ - 0.001 && 点.z <= 市中心.边界.maxZ + 0.001);
    }
  }
  const 山区 = 取块(-3600, -7200);
  assert.ok(山区.路网.土路.length > 0);
  for (const 线 of [...市中心.路网.主干道, ...市中心.路网.次干道, ...山区.路网.土路]) {
    for (const 点 of 线) assert.equal(是骨架陆地(点.x, 点.z), true);
  }
  const 桥块 = 取块(1400, 1200);
  assert.ok(桥块.桥梁.some(桥 => 桥.id === 'west-bridge'));
  const 水域 = 取块(1000, 3800);
  assert.equal(水域.路网.主干道.length + 水域.路网.次干道.length + 水域.路网.土路.length, 0);
  assert.equal(水域.街区.length, 0);
  assert.deepEqual(活跃区块上限, { low: 12, medium: 16, high: 20 });
  assert.deepEqual(区块预取半径米, { low: 520, medium: 720, high: 800 });
  for (const 档位 of ['low', 'medium', 'high'] as const) {
    const 流式 = 创建世界区块流式({ 档位 });
    流式.更新({ x: 3000, z: 3800 });
    const 统计 = 流式.统计();
    assert.ok(统计.活跃 > 0 && 统计.活跃 <= 活跃区块上限[档位], 档位);
    assert.equal(统计.半径, 区块预取半径米[档位]);
    流式.释放();
  }
});

test('初始载具点位_落新世界道路点与目标子区', () => {
  assert.equal(载具点位合法(), true);
  const 陆上 = ['car-1', 'car-2', 'bike-1', 'moto-1', 'cat-1', 'dog-1', 'cat-ghost', 'car-slice-1', 'heli-1'];
  for (const id of 陆上) {
    const 点 = 初始载具点位[id];
    assert.equal(是骨架陆地(点.x, 点.z), true, id);
    const 子区 = 取子区(点.x, 点.z);
    assert.ok(子区 && ['Downtown', 'Ocean Beach', 'Crosstown'].includes(子区.id), `${id} 子区 ${子区?.id}`);
  }
  for (const id of ['car-1', 'car-2', 'bike-1', 'moto-1', 'cat-1', 'dog-1', 'cat-ghost']) {
    const 点 = 初始载具点位[id];
    assert.ok((最近道路(点.x, 点.z, 30)[0]?.dist ?? Infinity) < 8, `${id} 不在道路旁`);
  }
  for (const id of ['boat-1', 'boat-2']) {
    const 点 = 初始载具点位[id];
    assert.equal(是水域坐标({ x: 点.x, y: 水面高度, z: 点.z }), true, id);
    const 最近 = 目的地注册表.reduce((甲, 乙) => Math.hypot(甲.x - 点.x, 甲.z - 点.z) < Math.hypot(乙.x - 点.x, 乙.z - 点.z) ? 甲 : 乙);
    assert.ok(Math.hypot(最近.x - 点.x, 最近.z - 点.z) <= 450, id);
    assert.equal(最近.id, id === 'boat-1' ? 'haibin' : 'jichang');
  }
});

test('世界地标与天际线_几何底贴地且尖顶接塔顶', async () => {
  const { 创建世界地标 } = await import('../../client/world/js/世界地标.js');
  const { 创建世界天际线 } = await import('../../client/world/js/世界天际线.js');
  const { 取区块地形高 } = await import('../../client/world/js/世界区块构建.js');
  const 地标 = 创建世界地标();
  let 地标实例 = 0;
  for (const 网格 of 地标.group.children) {
    const 实例 = 网格 as unknown as { name: string; count: number; geometry: { computeBoundingBox(): void; boundingBox: { min: { y: number } } | null }; instanceMatrix: { array: Float32Array } };
    if (!实例.geometry.boundingBox) 实例.geometry.computeBoundingBox();
    const minY = 实例.geometry.boundingBox!.min.y;
    const 元素 = 实例.instanceMatrix.array;
    for (let i = 0; i < 实例.count; i++) {
      const 基 = i * 16;
      const x = 元素[基 + 12];
      const y = 元素[基 + 13];
      const z = 元素[基 + 14];
      const 缩放y = 元素[基 + 5];
      const 底 = y + minY * 缩放y;
      assert.ok(Math.abs(底 - 取区块地形高(x, z)) <= 0.02, `${实例.name} 序 ${i} 底 ${底} 期望 ${取区块地形高(x, z)}`);
      地标实例 += 1;
    }
  }
  assert.equal(地标实例, 99);
  const 天际线 = 创建世界天际线();
  const 剪影顶 = new Map<string, number>();
  let 剪影数 = 0;
  let 尖顶数 = 0;
  for (const 网格 of 天际线.group.children) {
    const 实例 = 网格 as unknown as { name: string; count: number; geometry: { computeBoundingBox(): void; boundingBox: { min: { y: number }; max: { y: number } } | null }; instanceMatrix: { array: Float32Array } };
    if (!实例.geometry.boundingBox) 实例.geometry.computeBoundingBox();
    const minY = 实例.geometry.boundingBox!.min.y;
    const maxY = 实例.geometry.boundingBox!.max.y;
    const 元素 = 实例.instanceMatrix.array;
    const 是尖顶 = 实例.name.includes('尖顶');
    for (let i = 0; i < 实例.count; i++) {
      const 基 = i * 16;
      const x = 元素[基 + 12];
      const y = 元素[基 + 13];
      const z = 元素[基 + 14];
      const 缩放y = 元素[基 + 5];
      const 底 = y + minY * 缩放y;
      const 顶 = y + maxY * 缩放y;
      if (!是尖顶) {
        assert.ok(Math.abs(底 - 取区块地形高(x, z)) <= 0.02, `${实例.name} 序 ${i} 底 ${底}`);
        剪影顶.set(`${Math.round(x * 100)},${Math.round(z * 100)}`, 顶);
        剪影数 += 1;
      } else {
        const 期望 = 剪影顶.get(`${Math.round(x * 100)},${Math.round(z * 100)}`);
        assert.ok(期望 !== undefined, `${实例.name} 序 ${i} 无对应剪影`);
        assert.ok(Math.abs(底 - 期望!) <= 0.02, `${实例.name} 序 ${i} 尖顶底 ${底} 期望 ${期望}`);
        尖顶数 += 1;
      }
    }
  }
  assert.equal(剪影数, 29);
  assert.equal(尖顶数, 7);
  地标.释放();
  天际线.释放();
});
