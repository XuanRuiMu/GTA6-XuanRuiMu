import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  全部随机事件定义表,
  随机事件定义表,
  随机事件扩充表,
  随机事件新增表,
  新增事件类型表,
  装配事件表,
  事件结果键,
  天气命中,
  事件可触发,
  取事件选项,
  玩家选项序,
  后果专注上限,
  随机事件编排,
  判定城区,
  全部天气,
  type 任意随机事件定义,
  type 玩家选项
} from '../../shared/domain/随机事件.js';
import { 天气类型序 } from '../../shared/domain/天气.js';
import { 目的地注册表 } from '../../shared/domain/罪恶都市世界.js';
import { 保底间隔毫秒, 生成概率 } from '../../shared/domain/随机事件参数.js';
import { 文本 as zh文本 } from '../../client/locales/zh-CN.js';
import { 文本 as en文本 } from '../../client/locales/en-US.js';

const 城区集 = ['市区', '海滨', '公园', '机场', '码头', '郊区'] as const;

const 类型归属: Readonly<Record<string, string>> = Object.freeze({
  酒吧门口斗殴: '街头斗殴',
  夜市摊前斗殴: '街头斗殴',
  球场看台斗殴: '街头斗殴',
  巷口抢劫未遂: '抢劫未遂',
  海滩抢劫未遂: '抢劫未遂',
  停车场抢劫未遂: '抢劫未遂',
  走失鹦鹉: '宠物走失',
  走失宠物猪: '宠物走失',
  走失大型犬: '宠物走失',
  管道抢修封路: '施工封路',
  夜间铺路: '施工封路',
  脚手架搭拆: '施工封路',
  熄火货车: '故障车',
  爆胎轿车: '故障车',
  没油摩托: '故障车',
  侧翻货车: '翻车',
  摩托侧滑事故: '翻车',
  高利贷堵门: '追债',
  讨薪对峙: '追债',
  当街催债: '追债',
  醉汉砸窗: '醉酒闹事',
  醉汉拦车: '醉酒闹事',
  醉汉爬雕像: '醉酒闹事',
  街头魔术: '街头表演',
  涂鸦墙作画: '街头表演',
  默剧表演: '街头表演',
  酒驾检查站: '警察设卡',
  路障盘查: '警察设卡',
  心脏骤停急救: '救护车急救',
  电动车事故急救: '救护车急救',
  中暑急救: '救护车急救',
  摊位抢位纠纷: '小贩纠纷',
  水果摊缺斤短两: '小贩纠纷',
  夜市叫卖争执: '小贩纠纷',
  撬车门未遂: '偷车未遂',
  偷摩托未遂: '偷车未遂',
  砸窗抢车未遂: '偷车未遂',
  垃圾桶起火: '失火',
  厨房起火: '失火',
  车辆自燃: '失火',
  消防栓撞爆: '水管爆裂',
  主水管爆裂: '水管爆裂',
  老人摔倒: '路人摔倒',
  滑板少年摔倒: '路人摔倒',
  楼梯崴脚: '路人摔倒',
  街头随机采访: '街头采访',
  旅游节目拍摄: '街头采访',
  外卖被抢: '快递被抢',
  快递包裹被抢: '快递被抢',
  情侣当街吵架: '吵架',
  邻居隔窗对骂: '吵架',
  路怒争执: '吵架',
  圣像巡游: '宗教游行',
  街头布道: '宗教游行',
  烛光守夜: '宗教游行'
});

const 中文文案: Record<string, string> = zh文本;
const 英文文案: Record<string, string> = en文本;

function 语言包定义键(路径: URL): string[] {
  const 源 = readFileSync(路径, 'utf8');
  const 键正则 = /(?:^|,)\s*'((?:[^'\\]|\\.)*)'\s*:/gm;
  const 键们: string[] = [];
  let 匹 = 键正则.exec(源);
  while (匹 !== null) {
    键们.push(匹[1]);
    匹 = 键正则.exec(源);
  }
  return 键们;
}

function 属于新增事件键(键: string): boolean {
  return 随机事件新增表.some(定义 => 键.startsWith(`随机事件.${定义.id}.`) || 键.startsWith(`随机事件.${定义.类别}`));
}

function 事件文案键(定义: 任意随机事件定义): string[] {
  const 键 = [定义.台词.喊话, 定义.台词.挑衅, `随机事件.${定义.类别}`, `随机事件.${定义.类别}观察`];
  if (Object.hasOwn(定义, '脚本')) for (const 步 of (定义 as { 脚本: readonly { 台词键: string }[] }).脚本) 键.push(步.台词键);
  for (const 选项 of 玩家选项序) 键.push(事件结果键(定义.id, 选项));
  return 键;
}

function 顺序抽样(值们: number[]): () => number {
  let 序 = 0;
  return () => {
    const 值 = 值们[Math.min(序, 值们.length - 1)] ?? 0;
    序 += 1;
    return 值;
  };
}

function 城区锚点(城区: (typeof 城区集)[number]): { x: number; z: number } {
  const 目 = 目的地注册表.find((项) => 项.类别 === 城区)!;
  return { x: 目.x, z: 目.z };
}

test('随机事件内容量_总量不少于六十条且基线保留', () => {
  assert.equal(随机事件定义表.length, 7);
  assert.equal(随机事件扩充表.length, 8);
  assert.ok(随机事件新增表.length >= 42, `新增只有 ${随机事件新增表.length} 条`);
  assert.ok(全部随机事件定义表.length >= 60, `总量只有 ${全部随机事件定义表.length} 条`);
  assert.equal(全部随机事件定义表.length, 随机事件定义表.length + 随机事件扩充表.length + 随机事件新增表.length);
});

test('随机事件内容量_每条事件字段完整且取值合法', () => {
  for (const 定义 of 随机事件新增表) {
    assert.ok(定义.id.length > 0 && 定义.类别.length > 0, 'id 或类别为空');
    assert.ok(定义.城区.length > 0, `${定义.id} 没有城区`);
    for (const 城区 of 定义.城区) assert.ok((城区集 as readonly string[]).includes(城区), `${定义.id} 城区非法 ${城区}`);
    assert.ok(定义.时段[0] >= 0 && 定义.时段[0] < 定义.时段[1] && 定义.时段[1] <= 24, `${定义.id} 时段非法`);
    assert.ok(定义.权重 > 0, `${定义.id} 权重必须为正`);
    assert.ok(定义.冷却毫秒 >= 60_000, `${定义.id} 冷却过短`);
    assert.ok(定义.持续毫秒 > 0, `${定义.id} 持续非法`);
    assert.ok(定义.观察半径米 > 0 && 定义.介入半径米 > 0, `${定义.id} 半径非法`);
    assert.ok(定义.观察半径米 >= 定义.介入半径米, `${定义.id} 观察半径应不小于介入半径`);
    assert.ok(定义.落点距离米 > 定义.观察半径米, `${定义.id} 落点应在观察圈外`);
    assert.ok(定义.介入.includes('报警') || 定义.介入.includes('参与'), `${定义.id} 没有介入方式`);
    assert.ok(定义.单位.数量 >= 0, `${定义.id} 单位数量非法`);
    assert.equal(定义.单位.数量 > 0, 定义.单位.生命 > 0, `${定义.id} 单位数量与生命不一致`);
    assert.ok(定义.触发.天气.length > 0, `${定义.id} 天气为空`);
    for (const 天气 of 定义.触发.天气) assert.ok(天气类型序.includes(天气), `${定义.id} 天气非法 ${天气}`);
    assert.ok(定义.触发.最少玩家 >= 1, `${定义.id} 最少玩家非法`);
    assert.ok(定义.现场.角色.length > 0, `${定义.id} 现场没有角色`);
    assert.ok(定义.现场.道具.length + 定义.现场.载具.length > 0, `${定义.id} 现场没有道具或载具`);
    assert.ok(定义.脚本.length >= 3, `${定义.id} 脚本不足三步`);
    let 上一步 = -1;
    for (const 步 of 定义.脚本) {
      assert.ok(步.毫秒 >= 上一步, `${定义.id} 步骤时间倒挂`);
      assert.ok(步.毫秒 < 定义.持续毫秒, `${定义.id} 步骤 ${步.步} 超过持续时长`);
      assert.equal(步.台词键, `随机事件.${定义.id}.步骤.${步.步}`);
      上一步 = 步.毫秒;
    }
    assert.ok(定义.奖励区间[0] >= 0 && 定义.奖励区间[0] <= 定义.奖励区间[1], `${定义.id} 奖励区间非法`);
    assert.ok(定义.奖励区间[1] <= 后果专注上限, `${定义.id} 奖励区间超出上限`);
  }
});

test('随机事件内容量_id与类别在全表唯一', () => {
  const id集 = new Set(全部随机事件定义表.map((定义) => 定义.id));
  assert.equal(id集.size, 全部随机事件定义表.length, '存在重复 id');
  const 类别集 = new Set(全部随机事件定义表.map((定义) => 定义.类别));
  assert.equal(类别集.size, 全部随机事件定义表.length, '存在重复类别');
  for (const 定义 of 全部随机事件定义表) {
    assert.ok(!定义.id.includes(' '), `${定义.id} 含空格`);
    assert.ok(!定义.类别.includes(' '), `${定义.类别} 含空格`);
  }
});

test('随机事件内容量_文案键在全表唯一且中英双语齐全', () => {
  const 键集 = new Set<string>();
  for (const 定义 of 全部随机事件定义表) {
    for (const 键 of 事件文案键(定义)) {
      assert.ok(!键集.has(键), `文案键重复 ${键}`);
      键集.add(键);
    }
  }

  const 新增键集 = new Set<string>();
  for (const 定义 of 随机事件新增表) for (const 键 of 事件文案键(定义)) 新增键集.add(键);

  const 中文定义 = 语言包定义键(new URL('../../client/locales/zh-CN.ts', import.meta.url));
  const 英文定义 = 语言包定义键(new URL('../../client/locales/en-US.ts', import.meta.url));
  assert.equal(中文定义.length, new Set(中文定义).size, 'zh-CN 语言包存在重复键定义');
  assert.equal(英文定义.length, new Set(英文定义).size, 'en-US 语言包存在重复键定义');
  assert.equal(中文定义.length, Object.keys(中文文案).length, 'zh-CN 语言包源码键数与导出表不一致');
  assert.equal(英文定义.length, Object.keys(英文文案).length, 'en-US 语言包源码键数与导出表不一致');
  assert.deepEqual([...Object.keys(英文文案)].sort(), [...Object.keys(中文文案)].sort(), '中英语言包键集不一致');

  for (const 键 of 新增键集) {
    assert.ok(Object.hasOwn(中文文案, 键), `${键} 缺中文文案`);
    assert.ok(Object.hasOwn(英文文案, 键), `${键} 缺英文文案`);
    assert.ok(中文文案[键].trim().length > 0, `${键} 中文文案为空`);
    assert.ok(英文文案[键].trim().length > 0, `${键} 英文文案为空`);
    assert.notEqual(中文文案[键], 键, `${键} 中文文案等于键名`);
    assert.notEqual(英文文案[键], 键, `${键} 英文文案等于键名`);
    assert.equal(/TODO|待补充|占位|lorem/i.test(中文文案[键] + 英文文案[键]), false, `${键} 含占位词`);
    assert.equal(中文定义.filter(项 => 项 === 键).length, 1, `zh-CN 语言包里键 ${键} 定义了多次`);
    assert.equal(英文定义.filter(项 => 项 === 键).length, 1, `en-US 语言包里键 ${键} 定义了多次`);
  }

  const 新增键数 = 随机事件新增表.reduce((和, 定义) => 和 + 事件文案键(定义).length, 0);
  assert.equal(新增键数, 随机事件新增表.length * 12);
  assert.equal(新增键集.size, 新增键数, `新增事件文案键 ${新增键集.size} 与键数 ${新增键数} 不一致`);

  const 中文新增键 = Object.keys(中文文案).filter(属于新增事件键);
  const 英文新增键 = Object.keys(英文文案).filter(属于新增事件键);
  assert.deepEqual([...中文新增键].sort(), [...新增键集].sort(), 'zh-CN 语言包里新增事件的文案键与期望键集不一致');
  assert.deepEqual([...英文新增键].sort(), [...新增键集].sort(), 'en-US 语言包里新增事件的文案键与期望键集不一致');
});

test('随机事件内容量_同叙事同后果不得重复', () => {
  const 叙事集 = new Map<string, string>();
  const 后果集 = new Map<string, string>();
  for (const 定义 of 全部随机事件定义表) {
    const 脚本步名 = Object.hasOwn(定义, '脚本') ? (定义 as { 脚本: readonly { 步: string }[] }).脚本.map((步) => 步.步) : [];
    const 现场 = Object.hasOwn(定义, '现场') ? (定义 as { 现场: unknown }).现场 : null;
    const 叙事 = JSON.stringify([定义.类别, 现场, 脚本步名]);
    assert.ok(!叙事集.has(叙事), `${定义.id} 与 ${叙事集.get(叙事)} 叙事重复`);
    叙事集.set(叙事, 定义.id);
  }
  for (const 定义 of 随机事件新增表) {
    const 后果 = 定义.选项;
    const 指纹 = JSON.stringify(玩家选项序.map((选项) => [后果[选项].专注, 后果[选项].好感, 后果[选项].通缉犯罪, 后果[选项].触发敌对, 后果[选项].结束事件]));
    assert.ok(!后果集.has(指纹), `${定义.id} 与 ${后果集.get(指纹)} 四个选项后果完全一致`);
    后果集.set(指纹, 定义.id);
  }
});

test('随机事件内容量_每条事件四个选项都可区分且与定义对齐', () => {
  for (const 定义 of 随机事件新增表) {
    const 形态集 = new Set<string>();
    for (const 选项 of 玩家选项序) {
      const 后果 = 取事件选项(定义, 选项);
      assert.ok(后果, `${定义.id} 缺选项 ${选项}`);
      assert.equal(后果!.选项, 选项);
      assert.equal(后果!.结果键, 事件结果键(定义.id, 选项));
      assert.ok(后果!.专注 >= 0 && 后果!.专注 <= 后果专注上限, `${定义.id}/${选项} 专注越界`);
      assert.ok(后果!.好感 >= -5 && 后果!.好感 <= 5, `${定义.id}/${选项} 好感越界`);
      assert.ok(定义.奖励区间[0] <= 后果!.专注 && 后果!.专注 <= 定义.奖励区间[1], `${定义.id}/${选项} 专注超出区间`);
      if (后果!.通缉犯罪) assert.ok(后果!.专注 > 0, `${定义.id}/${选项} 记了犯罪却没收益`);
      形态集.add(JSON.stringify([后果!.专注, 后果!.好感, 后果!.通缉犯罪, 后果!.触发敌对, 后果!.物品, 后果!.结束事件]));
    }
    assert.ok(形态集.size >= 3, `${定义.id} 四个选项后果过于雷同`);
    assert.equal(取事件选项(定义, '无视')!.结束事件, false, `${定义.id} 无视不应立刻结束`);
  }
});

test('随机事件内容量_装配事件表对新表零告警并保留回落行为', () => {
  const 正常 = 装配事件表(随机事件新增表);
  assert.deepEqual(正常.告警, []);
  assert.equal(正常.表.length, 随机事件新增表.length);

  for (const 空 of [[], null, undefined, {}, 0, '']) {
    const 结果 = 装配事件表(空);
    assert.equal(结果.表.length, 全部随机事件定义表.length, '空表应回落内置默认表');
    assert.ok(结果.告警[0].includes('回落内置默认表'));
  }

  const 缺字段 = [{ id: 'no-category', 城区: ['市区'] }, { 类别: '街头斗殴' }, { id: 'bad-city', 类别: '街头斗殴', 城区: ['月球'] }];
  const 缺结果 = 装配事件表(缺字段);
  assert.equal(缺结果.表.length, 全部随机事件定义表.length, '无合法条目回落默认表');

  const 类型错 = 装配事件表([
    { id: 'bad-time', 类别: '街头斗殴', 城区: ['市区'], 时段: [9, 3], 单位: { 数量: 'x', 生命: null }, 奖励: 7, 触发: 1, 现场: null, 脚本: {}, 选项: 3, 奖励区间: 'wide' },
    { id: 'ok-one', 类别: '街头斗殴', 城区: ['市区'] }
  ]);
  assert.deepEqual(类型错.表.map((定义) => 定义.id), ['bad-time', 'ok-one']);
  assert.ok(类型错.告警.length >= 6, `类型错必须逐条告警，实测 ${类型错.告警.length}`);

  const 重复 = 装配事件表([{ id: 'dup', 类别: '街头斗殴', 城区: ['市区'] }, { id: 'dup', 类别: '夜市摊前斗殴', 城区: ['市区'] }]);
  assert.equal(重复.表.length, 1);
  assert.ok(重复.告警.some((文本) => 文本.includes('重复')));
});

test('随机事件内容量_权重为正可进保底抽取', () => {
  for (const 定义 of 随机事件新增表) assert.ok(定义.权重 > 0, `${定义.id} 权重 ${定义.权重}`);
});

test('随机事件内容量_六十秒保底能选中每一条新增事件', () => {
  for (const 定义 of 随机事件新增表) {
    const 城区 = 定义.城区[0];
    const 点 = 城区锚点(城区);
    const 小时 = 定义.时段[0];
    const 天气 = 定义.触发.天气[0] ?? null;
    const 现在 = 4_000_000;
    const 保底时刻 = 现在 + Math.max(定义.冷却毫秒, 保底间隔毫秒) + 5_000;
    const 候选 = 全部随机事件定义表.filter((项) => 事件可触发(项, 城区, 小时, 天气, 保底时刻, undefined));
    const 总权重 = 候选.reduce((和, 项) => 和 + 项.权重, 0);
    let 累计 = 0;
    let 目标 = -1;
    for (const 项 of 候选) {
      if (项.id === 定义.id) {
        目标 = (累计 + 项.权重 / 2) / 总权重;
        break;
      }
      累计 += 项.权重;
    }
    assert.ok(目标 >= 0, `${定义.id} 不在 ${城区}/${小时}/${天气} 的候选池`);
    const 编排 = new 随机事件编排(顺序抽样([0, 0, 目标, 0, 0.99, 目标, 0, 0, 0, 0]));
    const 预热 = 编排.推进({ 现在, 小时, 天气, 玩家们: [{ id: 'p1', x: 点.x, z: 点.z }] });
    assert.equal(预热.新事件.length, 1, `${定义.id} 预热没生成`);
    const 保底 = 编排.推进({ 现在: 保底时刻, 小时, 天气, 玩家们: [{ id: 'p1', x: 点.x, z: 点.z }] });
    assert.equal(保底.拒绝, null, `${定义.id} 保底被拒 ${保底.拒绝?.原因}`);
    assert.equal(保底.新事件.length, 1, `${定义.id} 保底没生成`);
    assert.equal(保底.新事件[0]!.类别, 定义.类别, `${定义.id} 保底抽到 ${保底.新事件[0]!.类别}`);
    assert.equal(判定城区(保底.新事件[0]!.x, 保底.新事件[0]!.z), 城区);
    assert.ok(0.99 > 生成概率, '抽样值必须高于生成概率才能证明是保底生效');
  }
});

test('随机事件内容量_新增事件天气约束真实生效', () => {
  for (const 定义 of 随机事件新增表) {
    for (const 天气 of 全部天气) {
      assert.equal(天气命中(定义, 天气), 定义.触发.天气.includes(天气), `${定义.id} 天气判定与触发条件不一致`);
    }
    assert.equal(天气命中(定义, null), true, '天气未知时不应误伤');
  }
});

test('随机事件内容量_各类型条数分布', () => {
  const 分布 = new Map<string, number>();
  for (const 定义 of 随机事件新增表) {
    assert.equal(新增事件类型表[定义.类别], 定义.类型, `${定义.类别} 类型表不一致`);
    assert.equal(类型归属[定义.类别], 定义.类型, `${定义.类别} 与类型归属表不一致`);
    分布.set(定义.类型, (分布.get(定义.类型) ?? 0) + 1);
  }
  assert.equal(Object.keys(新增事件类型表).length, 随机事件新增表.length);
  assert.equal(分布.size, 20, `类型只有 ${分布.size} 个`);
  for (const [类型, 条数] of 分布) {
    assert.ok(条数 >= 2 && 条数 <= 3, `${类型} 有 ${条数} 条`);
  }
  const 总数 = [...分布.values()].reduce((和, 条数) => 和 + 条数, 0);
  assert.equal(总数, 随机事件新增表.length);
  console.log('随机事件扩充_各类型条数分布', JSON.stringify(Object.fromEntries(分布)));
});

test('随机事件内容量_六个城区都有新增事件可生成', () => {
  for (const 城区 of 城区集) {
    const 条数 = 随机事件新增表.filter((定义) => 定义.城区.includes(城区)).length;
    assert.ok(条数 >= 3, `${城区} 只有 ${条数} 条新增事件`);
  }
  const 全天覆盖 = 随机事件新增表.filter((定义) => 定义.时段[0] === 0 && 定义.时段[1] === 24);
  assert.ok(全天覆盖.length >= 5, '全天候事件太少');
});

test('随机事件内容量_新增事件全部为冻结数据', () => {
  for (const 定义 of 随机事件新增表) {
    assert.ok(Object.isFrozen(定义));
    assert.ok(Object.isFrozen(定义.城区));
    assert.ok(Object.isFrozen(定义.选项));
    assert.ok(Object.isFrozen(定义.选项.给钱));
    assert.ok(Object.isFrozen(定义.脚本));
    assert.ok(Object.isFrozen(定义.现场.角色));
  }
  const 选项: 玩家选项 = '给钱';
  assert.throws(() => {
    (随机事件新增表[0] as unknown as { 选项: Record<玩家选项, unknown> }).选项[选项] = null;
  }, TypeError);
});
