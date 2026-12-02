import { test } from 'node:test';
import assert from 'node:assert/strict';
import { 罪恶都市路名, 罪恶都市标签, 罪恶都市地名表, 罪恶都市道路表 } from '../../client/world/js/vice-city-names.js';
import { 广告文本表, 广告键表 } from '../../client/world/js/广告文案.js';
import { 文本 as 中文文案 } from '../../client/locales/zh-CN.js';
import { 文本 as 英文文案 } from '../../client/locales/en-US.js';
import * as 城市数据 from '../../client/world/js/city-config.js';

type 道路条目 = { name: string };
type 街区条目 = { name: string; short: string };
type 地标条目 = { name: string; short: string; district: string };
type 桥梁条目 = { name: string; short: string };

const 道路列表 = 城市数据.ROADS as 道路条目[];
const 街区列表 = 城市数据.ALL_STREETS as 街区条目[];
const 大道列表 = 城市数据.ALL_AVENUES as 街区条目[];
const 主大道列表 = 城市数据.AVENUES as 道路条目[];
const 主横街列表 = 城市数据.STREETS as 道路条目[];
const 地标列表 = 城市数据.NYC_LANDMARKS as 地标条目[];
const 桥梁列表 = [...(城市数据.EAST_RIVER_BRIDGES as 桥梁条目[]), ...(城市数据.OUTER_BRIDGES as 桥梁条目[])];

const 纽约词表: readonly string[] = [
  'new york', 'manhattan', 'nyc', 'broadway', 'times square', '5th ave', 'fifth avenue',
  'empire state', 'chrysler', 'one wtc', 'harlem', 'battery park', 'midtown', 'brooklyn',
  'queens', 'bronx', 'wall street', 'nyse', 'central park', 'soho', 'tribeca', 'nasdaq',
  'tkts', '44th', '57th', '42nd', '10th ave', 'amsterdam ave', 'lexington', 'madison ave',
  'park ave', 'hudson', 'east river'
];

const 纽约中文词表: readonly string[] = [
  '纽约', '曼哈顿', '百老汇', '时代广场', '第五大道', '帝国大厦', '克莱斯勒', '世贸',
  '哈莱姆', '炮台公园', '中城', '布鲁克林', '皇后区', '布朗克斯', '华尔街', '中央公园',
  '苏豪', '翠贝卡', '纳斯达克', '42街', '44街', '57街', '东河', '哈德逊'
];

const 纽约白名单: readonly string[] = [];

const 英文命中 = (文本: string): string[] => {
  const 小写 = String(文本).toLowerCase();
  return 纽约词表.filter((词) => 小写.includes(词) && !纽约白名单.includes(词));
};

const 中文命中 = (文本: string): string[] => 纽约中文词表.filter((词) => String(文本).includes(词));

const 广告表 = 广告文本表 as Record<string, { zh: string; en: string }>;
const 广告键 = 广告键表 as Record<string, string>;
const 中文表 = 中文文案 as Record<string, string>;
const 英文表 = 英文文案 as Record<string, string>;
const 地名表 = 罪恶都市地名表 as Record<string, string>;
const 道路表 = 罪恶都市道路表 as Record<string, string>;

const 序数 = (n: number): string => {
  const 尾 = ['th', 'st', 'nd', 'rd'];
  const 百 = n % 100;
  return n + (尾[(百 - 20) % 10] || 尾[百] || 尾[0]);
};

test('可见输出_大小写混排映射一致', () => {
  const 期望 = 'Lumina Square';
  for (const 输入 of ['times square', 'TIMES SQUARE', 'Times Square', 'TiMeS SqUaRe']) {
    assert.equal(罪恶都市路名(输入), 期望, `${输入} 映射结果不一致`);
    assert.deepEqual(英文命中(罪恶都市路名(输入)), [], `${输入} 映射后仍有纽约词`);
  }
  assert.equal(罪恶都市标签('times square'), 期望);
  assert.equal(罪恶都市标签('NEW YORK'), 'Vice City');
  assert.equal(罪恶都市标签('new york'), 'Vice City');
  assert.equal(罪恶都市标签('New York'), 'Vice City');
});

test('可见输出_重叠名不重复替换且不产生半截词', () => {
  const 长名 = 罪恶都市路名('One Times Square');
  const 短名 = 罪恶都市路名('Times Square');
  assert.equal(长名, 'Lumina Plaza Tower');
  assert.equal(短名, 'Lumina Square');
  assert.notEqual(长名, 罪恶都市路名('One ') + 短名);
  assert.deepEqual(英文命中(长名), []);
  assert.deepEqual(英文命中(短名), []);
  assert.equal(罪恶都市路名('One Times Square & Duffy Sq'), 'Ocean Drive & Lumina Square');
  assert.equal(罪恶都市路名('Battery Park Underpass'), 'Port Gellhorn Underpass');
  assert.equal(罪恶都市路名('Battery Park'), 'Port Gellhorn Park');
  const 尾随 = 罪恶都市路名('Times Square Billboard');
  assert.equal(尾随, 'Lumina Square Billboard');
  assert.ok(!长名.includes('Square'), '长名被拆成半截替换');
  assert.ok(!长名.includes('One '), '长名保留原名片段');
  assert.ok(!尾随.includes('Lumina Plaza'), '短名被错误替换成长名');
  assert.equal(罪恶都市路名('5th Ave & 42nd St'), 罪恶都市路名('5TH AVE & 42ND ST'));
  assert.equal(罪恶都市路名('E 42nd St'), 'E Biscayne St');
  assert.equal(罪恶都市路名('7th Ave / Broadway'), 罪恶都市路名('7TH AVE / BROADWAY'));
});

test('可见输出_组合名不含纽约词', () => {
  const 组合名 = [
    '5th Ave & 42nd St',
    '5th Ave & Broadway',
    '10th Ave / Amsterdam Ave',
    '9th Ave / Columbus Ave',
    '8th Ave / Central Park West',
    '6th Ave / Lenox Ave',
    '7th Ave / Adam Clayton Powell Jr Blvd',
    '11th Ave / West End Ave',
    '5th Ave at 57th St',
    'Madison Ave & 44th St',
    'Lexington Ave / 57th St',
    'Park Ave & 42nd St',
    'Times Square & Broadway',
    'Wall Street & NYSE',
    'Hudson River & East River'
  ];
  for (const 输入 of 组合名) {
    const 输出 = 罪恶都市路名(输入);
    assert.deepEqual(英文命中(输出), [], `${输入} => ${输出} 仍含纽约词`);
    assert.ok(!输出.includes('  '), `${输入} => ${输出} 出现多余空格`);
    assert.ok(!/[A-Za-z]{2}&\s*$/.test(输出), `${输入} => ${输出} 出现半截词`);
  }
  assert.equal(罪恶都市路名('5th Ave & 42nd St'), 'Ocean Drive & Biscayne St');
  assert.equal(罪恶都市路名('10th Ave / Amsterdam Ave'), 'Cruise Ave / Alhambra Ave');
});

test('可见输出_映射表覆盖编号大道横向街桥梁与公园', () => {
  for (let 编号 = 1; 编号 <= 12; 编号++) {
    const 键 = `${序数(编号)} Ave`;
    assert.ok(键 in 道路表, `缺少编号大道 ${键}`);
    assert.notEqual(道路表[键], 键, `${键} 未映射到罪恶都市路名`);
    assert.deepEqual(英文命中(道路表[键]), [], `${键} 的映射值含纽约词`);
  }
  for (const 键 of ['42nd St', '44th St', '57th St', '34th St', '23rd St', '14th St']) {
    assert.ok(键 in 道路表, `缺少横向街 ${键}`);
    assert.deepEqual(英文命中(道路表[键]), [], `${键} 的映射值含纽约词`);
  }
  for (const 键 of ['Brooklyn Bridge', 'Manhattan Bridge', 'Williamsburg Bridge', 'George Washington Bridge']) {
    assert.ok(键 in 道路表, `缺少桥梁 ${键}`);
    assert.deepEqual(英文命中(道路表[键]), [], `${键} 的映射值含纽约词`);
  }
  for (const 键 of ['Central Park', 'Bryant Park', 'Battery Park']) {
    assert.ok(键 in 地名表, `缺少公园 ${键}`);
    assert.deepEqual(英文命中(地名表[键]), [], `${键} 的映射值含纽约词`);
  }
  assert.ok(Object.keys(道路表).length >= 120, `道路映射条目过少：${Object.keys(道路表).length}`);
  for (const [键, 值] of [...Object.entries(地名表), ...Object.entries(道路表)]) {
    assert.deepEqual(英文命中(值), [], `映射值 ${键} => ${值} 含纽约词`);
    assert.ok(值.trim().length > 0, `映射值 ${键} 为空`);
  }
});

test('可见输出_广告表结构完整', () => {
  const 中文广告键 = Object.keys(中文表).filter((键) => 键.startsWith('广告.')).sort();
  const 英文广告键 = Object.keys(英文表).filter((键) => 键.startsWith('广告.')).sort();
  assert.ok(中文广告键.length > 0, '中文广告 key 为空');
  assert.deepEqual(英文广告键, 中文广告键, '中英文广告 key 集合不一致');
  assert.deepEqual(Object.keys(广告表).sort(), 中文广告键, '广告文本表与 locale key 不一致');
  const 槽位键 = Object.values(广告键);
  assert.equal(槽位键.length, Object.keys(广告键).length, '广告键表存在重复 key');
  for (const 键 of 槽位键) assert.ok(中文广告键.includes(键), `槽位 key ${键} 不在 locale 中`);
  for (const [键, 文本] of Object.entries(广告表)) {
    assert.ok(typeof 文本.zh === 'string' && 文本.zh.trim().length > 0, `${键} 缺少中文文案`);
    assert.ok(typeof 文本.en === 'string' && 文本.en.trim().length > 0, `${键} 缺少英文文案`);
    assert.deepEqual(英文命中(文本.zh), [], `${键} 中文文案含纽约词`);
    assert.deepEqual(英文命中(文本.en), [], `${键} 英文文案含纽约词`);
    assert.deepEqual(中文命中(文本.zh), [], `${键} 中文文案含中文纽约词`);
  }
});

test('可见输出_最终上屏文本纽约词命中为零', () => {
  const 上屏文本: string[] = [];
  for (const 路 of 道路列表) 上屏文本.push(路.name);
  for (const 街 of 街区列表) 上屏文本.push(街.name, 街.short);
  for (const 大道 of 大道列表) 上屏文本.push(大道.name, 大道.short);
  for (const 大道 of 主大道列表) 上屏文本.push(大道.name);
  for (const 街 of 主横街列表) 上屏文本.push(街.name);
  for (const 地标 of 地标列表) 上屏文本.push(地标.name, 地标.short, 地标.district);
  for (const 桥 of 桥梁列表) 上屏文本.push(桥.name, 桥.short);
  for (const 文本 of Object.values(广告表)) 上屏文本.push(文本.zh, 文本.en);

  const 命中列表: string[] = [];
  for (const 文本 of 上屏文本) for (const 词 of 英文命中(文本)) 命中列表.push(`${词} <= ${文本}`);
  assert.equal(纽约白名单.length, 0, '纽约词白名单必须为空');
  assert.deepEqual(命中列表, [], `上屏文本仍有纽约词：${命中列表.slice(0, 12).join(' | ')}`);
  assert.ok(上屏文本.length > 3000, `上屏文本样本过少：${上屏文本.length}`);
});
