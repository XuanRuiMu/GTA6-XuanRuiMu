import { test } from 'node:test';
import assert from 'node:assert/strict';
import { 文本 as 中文文本 } from '../../client/locales/zh-CN.js';
import { 文本 as 英文文本 } from '../../client/locales/en-US.js';
import {
  随机事件定义表,
  随机事件扩充表,
  随机事件新增表,
  全部随机事件定义表,
  取随机事件定义,
  是扩充事件,
  取事件选项,
  事件结果键,
  事件步骤键,
  天气命中,
  事件可触发,
  时段命中,
  玩家选项序,
  全部天气,
  后果专注上限,
  随机事件编排,
  判定城区,
  type 玩家选项
} from '../../shared/domain/随机事件.js';
import {
   随机事件扩充表现数,
  取随机事件扩充表现,
  取随机事件场景表现,
  随机事件场景表现表
} from '../../shared/domain/随机事件表现.js';
import { 目的地注册表 } from '../../shared/domain/罪恶都市世界.js';

const 市中心 = 目的地注册表.find((项) => 项.id === 'shizhongxin')!;

function 艺人抽样点(现在: number, 小时 = 12, 天气: '晴' | '雷雨' = '晴'): number {
  const 候选 = 全部随机事件定义表.filter((定义) => 事件可触发(定义, '市区', 小时, 天气, 现在, undefined));
  const 总 = 候选.reduce((和, 定义) => 和 + 定义.权重, 0);
  let 前 = 0;
  for (const 定义 of 候选) {
    if (定义.类别 === '街头艺人') return (前 + 1) / 总;
    前 += 定义.权重;
  }
  return 0;
}

function 顺序抽样(值们: number[]) {
  let 序 = 0;
  return () => {
    const 值 = 值们[Math.min(序, 值们.length - 1)] ?? 0;
    序 += 1;
    return 值;
  };
}

test('随机事件扩充_八类新增全部入册且 id 唯一', () => {
  assert.equal(随机事件扩充表.length, 8);
  assert.equal(全部随机事件定义表.length, 随机事件定义表.length + 8 + 随机事件新增表.length);
  const id集 = new Set(全部随机事件定义表.map((定义) => 定义.id));
  assert.equal(id集.size, 全部随机事件定义表.length, '存在重复 id');
  const 类别集 = new Set(全部随机事件定义表.map((定义) => 定义.类别));
  assert.equal(类别集.size, 全部随机事件定义表.length, '存在重复类别');
  assert.deepEqual(
    随机事件扩充表.map((定义) => 定义.类别).sort(),
    ['街头艺人', '卖假货摊贩', '追债', '宠物走失', '游轮靠岸', '施工封路', '消防演练', '车友聚会'].sort()
  );
  for (const 定义 of 随机事件扩充表) {
    assert.equal(是扩充事件(定义), true);
    assert.equal(取随机事件定义(定义.类别)?.id, 定义.id);
  }
});

test('随机事件扩充_区域时段权重冷却全部合法', () => {
  for (const 定义 of 随机事件扩充表) {
    assert.ok(定义.城区.length > 0, `${定义.id} 没挂城区`);
    assert.ok(定义.时段[1] > 定义.时段[0] && 定义.时段[0] >= 0 && 定义.时段[1] <= 24, `${定义.id} 时段非法`);
    assert.ok(定义.权重 > 0, `${定义.id} 权重非法`);
    assert.ok(定义.冷却毫秒 >= 60_000, `${定义.id} 冷却过短`);
    assert.ok(定义.持续毫秒 > 0, `${定义.id} 持续非法`);
    assert.ok(定义.介入半径米 > 0 && 定义.观察半径米 > 0, `${定义.id} 半径非法`);
    assert.ok(定义.观察半径米 >= 定义.介入半径米, `${定义.id} 观察半径应不小于介入半径`);
    assert.ok(定义.落点距离米 > 定义.观察半径米, `${定义.id} 落点应在观察圈外`);
    for (const 城区 of 定义.城区) assert.ok(['市区', '海滨', '公园', '机场', '码头', '郊区'].includes(城区));
  }
});

test('随机事件扩充_八个城区里至少新增一类可生成事件', () => {
  const 新增城区 = new Set(随机事件扩充表.flatMap((定义) => [...定义.城区]));
  for (const 城区 of ['市区', '海滨', '公园', '机场', '码头', '郊区']) {
    assert.ok(新增城区.has(城区 as never), `${城区} 没有扩充事件`);
  }
});

test('随机事件扩充_天气触发按条件命中', () => {
  const 艺人 = 随机事件扩充表.find((定义) => 定义.类别 === '街头艺人')!;
  assert.equal(天气命中(艺人, '晴'), true);
  assert.equal(天气命中(艺人, '雷雨'), false);
  assert.equal(天气命中(艺人, null), true, '天气未知时不应误伤');
  const 追债 = 随机事件扩充表.find((定义) => 定义.类别 === '追债')!;
  for (const 天气 of 全部天气) assert.equal(天气命中(追债, 天气), true, `追债应全天候可触发`);
  const 基础 = 随机事件定义表[0]!;
  assert.equal(天气命中(基础, '雷雨'), true, '基础事件不受天气限制');
});

test('随机事件扩充_事件可触发同时看城区时段天气与冷却', () => {
  const 游轮 = 随机事件扩充表.find((定义) => 定义.类别 === '游轮靠岸')!;
  const 现在 = 5_000_000;
  assert.equal(事件可触发(游轮, '码头', 12, '晴', 现在, undefined), true);
  assert.equal(事件可触发(游轮, '市区', 12, '晴', 现在, undefined), false, '城区不符');
  assert.equal(事件可触发(游轮, '码头', 23, '晴', 现在, undefined), false, '时段不符');
  assert.equal(事件可触发(游轮, '码头', 12, '雷雨', 现在, undefined), false, '天气不符');
  assert.equal(事件可触发(游轮, '码头', 12, '晴', 现在, 现在 - 游轮.冷却毫秒 + 1), false, '冷却未到');
  assert.equal(事件可触发(游轮, '码头', 12, '晴', 现在, 现在 - 游轮.冷却毫秒), true, '冷却到点放行');
  assert.equal(时段命中(游轮, 7), true);
  assert.equal(时段命中(游轮, 6.9), false);
});

test('随机事件扩充_每类四个玩家选项都有后果且键唯一', () => {
  for (const 定义 of 随机事件扩充表) {
    const 键集 = new Set<string>();
    for (const 选项 of 玩家选项序) {
      const 后果 = 取事件选项(定义, 选项);
      assert.ok(后果, `${定义.id} 缺选项 ${选项}`);
      assert.equal(后果!.选项, 选项);
      assert.equal(后果!.结果键, 事件结果键(定义.id, 选项));
      assert.ok(后果!.结果键.startsWith('随机事件.'), `${定义.id}/${选项} 结果键不在命名空间`);
      assert.ok(!键集.has(后果!.结果键), `${定义.id} 选项结果键重复`);
      键集.add(后果!.结果键);
      assert.ok(后果!.专注 >= 0 && 后果!.专注 <= 后果专注上限, `${定义.id}/${选项} 专注越界`);
      assert.ok(后果!.好感 >= -5 && 后果!.好感 <= 5, `${定义.id}/${选项} 好感越界`);
    }
    assert.equal(键集.size, 4);
    assert.equal(取事件选项(定义, '无视')!.结束事件, false, `${定义.id} 无视不应立刻结束`);
    assert.equal(取事件选项(定义, '帮忙')!.结束事件, true, `${定义.id} 帮忙应结束事件`);
  }
});

test('随机事件扩充_基础事件也能算出四个选项后果', () => {
  for (const 定义 of 随机事件定义表) {
    for (const 选项 of 玩家选项序) {
      const 后果 = 取事件选项(定义, 选项);
      assert.ok(后果, `${定义.id} 缺 ${选项}`);
      assert.equal(后果!.结果键, 事件结果键(定义.id, 选项));
    }
    const 帮忙 = 取事件选项(定义, '帮忙')!;
    const 报警 = 取事件选项(定义, '报警')!;
    assert.equal(帮忙.专注, 定义.奖励.参与.专注);
    assert.equal(帮忙.通缉犯罪, 定义.奖励.参与.通缉犯罪);
    assert.equal(报警.专注, 定义.奖励.报警.专注);
  }
});

test('随机事件扩充_犯罪选项只出现在有收益的事件里', () => {
  for (const 定义 of 随机事件扩充表) {
    for (const 选项 of 玩家选项序) {
      const 后果 = 取事件选项(定义, 选项)!;
      if (后果.通缉犯罪) assert.ok(后果.专注 > 0, `${定义.id}/${选项} 记了犯罪却没收益`);
      assert.ok(定义.奖励区间[0] <= 后果.专注 && 后果.专注 <= 定义.奖励区间[1], `${定义.id}/${选项} 专注超出奖励区间`);
    }
    assert.ok(定义.奖励区间[1] <= 后果专注上限);
  }
});

test('随机事件扩充_脚本步骤台词键齐全且时间单调', () => {
  for (const 定义 of 随机事件扩充表) {
    assert.ok(定义.脚本.length >= 3, `${定义.id} 脚本不足三步`);
    let 上一步 = -1;
    const 步集 = new Set<string>();
    for (const 步 of 定义.脚本) {
      assert.ok(步.毫秒 >= 0 && 步.毫秒 >= 上一步, `${定义.id} 步骤 ${步.步} 时间倒挂`);
      上一步 = 步.毫秒;
      assert.equal(步.台词键, 事件步骤键(定义.id, 步.步));
      assert.ok(步.台词键.startsWith('随机事件.'), `${定义.id} 步骤键不在命名空间`);
      assert.ok(!步集.has(步.步), `${定义.id} 步骤名重复`);
      步集.add(步.步);
    }
  }
});

test('随机事件扩充_现场布置有角色且至少一件道具或载具', () => {
  for (const 定义 of 随机事件扩充表) {
    assert.ok(定义.现场.角色.length > 0, `${定义.id} 现场没人`);
    assert.ok(定义.现场.道具.length + 定义.现场.载具.length > 0, `${定义.id} 现场空场`);
    for (const 角色 of 定义.现场.角色) assert.ok(角色.length > 0, `${定义.id} 角色名为空`);
  }
});

test('随机事件扩充_表现表覆盖八类且与定义 id 对齐', () => {
  assert.equal(随机事件扩充表现数, 随机事件扩充表.length);
  assert.equal(Object.keys(随机事件场景表现表).length, 随机事件定义表.length, '基础表现表不得被扩充污染');
  for (const 定义 of 随机事件扩充表) {
    const 表现 = 取随机事件扩充表现(定义.类别);
    assert.ok(表现, `${定义.类别} 缺扩充表现`);
    assert.equal(表现!.名称键, `随机事件.${定义.类别}`);
    assert.ok(表现!.观察键.startsWith('随机事件.'));
    assert.notEqual(表现!.名称键, 表现!.观察键);
    for (const 选项 of 玩家选项序) {
      assert.equal(表现!.结果键[选项], 事件结果键(定义.id, 选项), `${定义.id}/${选项} 表现结果键与定义不一致`);
    }
  }
  assert.equal(取随机事件扩充表现('街头抢劫'), null);
  assert.equal(取随机事件扩充表现(12), null);
});

test('随机事件扩充_编排能产出扩充事件并守住冷却', () => {
  const 掷点 = 艺人抽样点(1_000_000);
  const 编排 = new 随机事件编排(顺序抽样([0, 0, 掷点, 0]));
  const 结果 = 编排.推进({ 现在: 1_000_000, 小时: 12, 天气: '晴', 玩家们: [{ id: 'p1', x: 市中心.x, z: 市中心.z }] });
  assert.equal(结果.新事件.length, 1);
  const 事件 = 结果.新事件[0]!;
  assert.equal(事件.类别, '街头艺人', `抽样应命中扩充段第一个事件，实测 ${事件.类别}`);
  assert.equal(判定城区(事件.x, 事件.z), '市区');
  const 定义 = 随机事件扩充表.find((项) => 项.类别 === 事件.类别)!;
  assert.equal(事件.到期时刻 - 事件.生成时刻, 定义.持续毫秒);
  const 冷却内 = 编排.推进({ 现在: 1_000_000 + 定义.冷却毫秒 - 1, 小时: 12, 天气: '晴', 玩家们: [{ id: 'p1', x: 市中心.x, z: 市中心.z }] });
  assert.ok(冷却内.新事件.every((项) => 项.类别 !== '街头艺人'), '冷却内不得再出街头艺人');
});

test('随机事件扩充_雷雨天气不会生成晴天专属事件', () => {
  const 晴天专属 = 随机事件扩充表.filter((定义) => !定义.触发.天气.includes('雷雨')).map((定义) => 定义.类别);
  assert.ok(晴天专属.length > 0);
  const 编排 = new 随机事件编排(顺序抽样([0, 0, 0.5, 0]));
  for (let 次 = 0; 次 < 12; 次 += 1) {
    const 结果 = 编排.推进({
      现在: 2_000_000 + 次 * 40_000,
      小时: 13,
      天气: '雷雨',
      玩家们: [{ id: 'p1', x: 市中心.x, z: 市中心.z }]
    });
    for (const 事件 of 结果.新事件) assert.ok(!晴天专属.includes(事件.类别 as never), `${事件.类别} 不该在雷雨里出现`);
  }
});

test('随机事件扩充_每个玩家选项都能通过编排结算成快照状态', () => {
  for (const 选项 of 玩家选项序) {
    const 编排 = new 随机事件编排(顺序抽样([0, 0, 艺人抽样点(3_000_000), 0]));
    const 结果 = 编排.推进({ 现在: 3_000_000, 小时: 12, 天气: '晴', 玩家们: [{ id: 'p1', x: 市中心.x, z: 市中心.z }] });
    const 事件 = 结果.新事件[0]!;
    const 定义 = 随机事件扩充表.find((项) => 项.类别 === 事件.类别)!;
    const 后果 = 取事件选项(定义, 选项)!;
    assert.ok(后果.结果键.endsWith(选项));
    assert.equal(编排.快照().length, 1);
    assert.equal(事件.全部倒地, 定义.单位.数量 === 0);
  }
});

test('随机事件扩充_新事件不向基础风险表引入未知赃物', () => {
  for (const 定义 of 随机事件扩充表) assert.equal(定义.赃物, null, `${定义.id} 不应带赃物`);
});

test('随机事件扩充_玩家选项序完整且不含重复', () => {
  assert.deepEqual([...玩家选项序], ['给钱', '帮忙', '无视', '报警']);
  const 全部 = new Set<玩家选项>(玩家选项序);
  assert.equal(全部.size, 4);
});

const 中文对照 = 中文文本 as Record<string, string>;
const 英文对照 = 英文文本 as Record<string, string>;
const 文案项 = (键: string): { zh: string; en: string } | null => {
  const zh = 中文对照[键];
  const en = 英文对照[键];
  return typeof zh === 'string' && typeof en === 'string' ? { zh, en } : null;
};

test('随机事件扩充_文案键在中英表里齐全且非占位', () => {
  const 键 = new Set<string>();
  for (const 定义 of 随机事件扩充表) {
    const 表现 = 取随机事件扩充表现(定义.类别)!;
    键.add(表现.名称键);
    键.add(表现.观察键);
    键.add(定义.台词.喊话);
    键.add(定义.台词.挑衅);
    for (const 步 of 定义.脚本) 键.add(步.台词键);
    for (const 选项 of 玩家选项序) 键.add(事件结果键(定义.id, 选项));
  }
  for (const k of 键) {
    const 项 = 文案项(k);
    assert.ok(项, `文案缺 ${k}`);
    assert.ok(项.zh.trim().length > 0 && 项.en.trim().length > 0, `${k} 有空文案`);
    assert.notEqual(项.zh, k);
    assert.notEqual(项.en, k);
    assert.equal(/TODO|待补充|占位|lorem/i.test(项.zh + 项.en), false, `${k} 含占位词`);
  }
});

test('随机事件扩充_客户端借用标志能渲染且结果键可解析', () => {
  for (const 定义 of 随机事件扩充表) {
    const 表现 = 取随机事件场景表现(定义.类别);
    assert.ok(表现, `${定义.类别} 缺可渲染表现`);
    assert.ok(['警车', '斗殴', '翻车', '运钞车', '故障车'].includes(表现!.标志));
    assert.equal(表现!.名称键, `随机事件.${定义.类别}`);
    assert.equal(表现!.结果键.参与, 事件结果键(定义.id, '帮忙'));
    assert.equal(表现!.结果键.报警, 事件结果键(定义.id, '报警'));
  }
});
