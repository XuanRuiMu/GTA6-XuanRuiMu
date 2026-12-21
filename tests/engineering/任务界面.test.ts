import { test } from 'node:test';
import assert from 'node:assert/strict';
import { 规范化任务快照, 规范化任务目录, 构造原生任务快照项, 合并任务列表, 任务进度签名, type 原生任务目录项 } from '../../client/gameplay/世界客户端.js';
import {
  按章节分组, 可放弃任务, 可接取任务, 任务导航点, 任务奖励文本, 任务目标文本, 任务剩余时间文本, 任务进度文本, 状态名称, 状态样式, 章节名称, type 任务界面项,
} from '../../client/ui/任务界面.js';
import { 协议版本, 兼容协议版本, 协议兼容, 解析客户端消息 } from '../../shared/protocol/消息协议.js';
import { 原生任务表 } from '../../shared/domain/任务数据.js';
import { 文本 as 中文表 } from '../../client/locales/zh-CN.js';
import { 文本 as 英文表 } from '../../client/locales/en-US.js';

function 目录(覆盖: Partial<原生任务目录项> = {}): 原生任务目录项 {
  return { id: 'prologue', 章节: 1, 章内顺序: 1, 前置: [], 步骤: ['过场', '跟随', '对话', '拾取'], 奖励现金: 500, ...覆盖 };
}

function 原生项(进度: [string, number, number, number | null] | null = ['prologue', 2, 1, null], 状态表 = new Map<string, number>(), 覆盖: Partial<原生任务目录项> = {}): 任务界面项 {
  return 构造原生任务快照项(目录(覆盖), 进度, 状态表);
}

function 旧项(): 任务界面项 {
  return 规范化任务快照({
    id: 'heist-pawn', titleKey: '任务.当铺夜话', descriptionKey: '任务.当铺夜话.描述', reward: 4000, status: 'available',
    steps: ['当铺抢收银台', '撬开当铺保险箱'], step: 0, 类型: '抢劫', 章节: 2, 前置: ['heist-shop'], 前置满足: false
  })!;
}

test('原生任务目录_规范化过滤坏项并保留章节步骤', () => {
  const 项 = 规范化任务目录([
    目录(),
    { id: '', 步骤: ['过场'] },
    null,
    { id: 'x', 章节: -1, 章内顺序: 2.7, 步骤: [1, '到达'], 前置: ['a', ''], 奖励现金: -5 }
  ]);
  assert.equal(项.length, 2);
  assert.equal(项[0].id, 'prologue');
  assert.deepEqual(项[0].步骤, ['过场', '跟随', '对话', '拾取']);
  assert.equal(项[1].章节, 0);
  assert.equal(项[1].章内顺序, 2);
  assert.deepEqual(项[1].前置, ['a']);
  assert.deepEqual(项[1].步骤, ['1', '到达']);
  assert.equal(项[1].奖励现金, 0);
  assert.deepEqual(规范化任务目录('bad'), []);
});

test('原生任务快照_从目录与进度合成名称状态与当前目标', () => {
  const 项 = 原生项();
  assert.equal(项.id, 'prologue');
  assert.equal(项.名称, 中文表['任务.原生.prologue']);
  assert.equal(项.章节, 1);
  assert.equal(项.状态, '进行中');
  assert.equal(项.status, 'active');
  assert.equal(项.已完成步骤, 1);
  assert.equal(项.总步骤, 4);
  assert.equal(项.当前步骤, 2);
  assert.equal(项.原型, '跟随');
  assert.equal(项.奖励现金, 500);
  assert.equal(项.原生, true);
  assert.equal(项.可接, false);
  const 已翻译 = 任务目标文本(项);
  assert.ok(已翻译.length > 0);
  assert.notEqual(已翻译, '任务.原生.prologue.步骤.2');
});

test('原生任务快照_未解锁与可接状态映射', () => {
  const 未解锁 = 原生项(['prologue', 0, 0, null]);
  assert.equal(未解锁.状态, '未解锁');
  assert.equal(未解锁.status, 'locked');
  assert.equal(未解锁.可接, false);
  assert.equal(未解锁.原型, '');
  const 可接 = 原生项(['prologue', 1, 0, null]);
  assert.equal(可接.状态, '可接');
  assert.equal(可接.可接, true);
  assert.equal(可接.当前步骤, 0);
  const 完成 = 原生项(['prologue', 3, 4, null]);
  assert.equal(完成.状态, '已完成');
  assert.equal(完成.已完成步骤, 4);
  const 失败 = 原生项(['prologue', 4, 0, null]);
  assert.equal(失败.状态, '失败');
  assert.equal(失败.可接, true);
  const 错过 = 原生项(['prologue', 5, 2, null]);
  assert.equal(错过.状态, '已错过');
  assert.equal(错过.可接, false);
  assert.equal(可接取任务(错过), false);
});

test('原生任务快照_前置满足按已完成状态推导', () => {
  const 目录项 = 目录({ 前置: ['a', 'b'] });
  const 状态表 = new Map([['a', 3], ['b', 3]]);
  assert.equal(构造原生任务快照项(目录项, ['prologue', 1, 0, null], 状态表).前置满足, true);
  assert.equal(构造原生任务快照项(目录项, ['prologue', 1, 0, null], new Map([['a', 3], ['b', 2]])).前置满足, false);
  assert.equal(构造原生任务快照项(目录项, null, new Map()).前置满足, false);
});

test('原生任务快照_剩余秒保留有限值供倒计时', () => {
  assert.equal(原生项(['prologue', 2, 1, 43.2]).剩余秒, 43.2);
  assert.equal(原生项(['prologue', 2, 1, null]).剩余秒, null);
});

test('原生任务快照_进度超出步骤数时夹紧', () => {
  const 项 = 原生项(['prologue', 2, 99, null]);
  assert.equal(项.已完成步骤, 4);
  assert.equal(项.当前步骤, 4);
});

test('旧任务快照_仍从定义表补齐标题并保留章节回退', () => {
  const 项 = 旧项();
  assert.equal(项.原生, false);
  assert.equal(项.章节, 2);
  assert.equal(项.名称, 中文表['任务.当铺夜话']);
  assert.equal(项.已完成步骤, 0);
  assert.equal(项.总步骤, 2);
  assert.equal(项.可接, false);
});

test('任务界面_按章节分组且章内按顺序稳定排序', () => {
  const 甲 = 原生项(['a', 2, 0, null], new Map(), { id: 'a', 章节: 2, 章内顺序: 2 });
  const 乙 = 原生项(['b', 2, 0, null], new Map(), { id: 'b', 章节: 1, 章内顺序: 1 });
  const 丙 = 原生项(['c', 2, 0, null], new Map(), { id: 'c', 章节: 2, 章内顺序: 1 });
  const 分组 = 按章节分组([甲, 乙, 丙]);
  assert.deepEqual(分组.map(组 => 组.章节), [1, 2]);
  assert.deepEqual(分组[1].任务.map(任务 => 任务.id), ['c', 'a']);
});

test('任务界面_章节名称从语言表替换占位符', () => {
  assert.equal(章节名称(3), 中文表['任务.章节'].replace('{章节}', '3'));
  assert.equal(章节名称(-1), 中文表['任务.章节'].replace('{章节}', '0'));
});

test('任务界面_五种任务状态各有玩家可见文案', () => {
  for (const 码 of [0, 1, 2, 3, 4, 5]) {
    const 文案 = 状态名称(原生项(['prologue', 码, 0, null]));
    assert.equal(typeof 文案, 'string');
    assert.ok(文案.length > 0);
    assert.notEqual(文案, '任务.可接');
  }
  assert.equal(状态名称(原生项()), 中文表['任务.进行中']);
  assert.equal(状态名称(原生项(['prologue', 4, 0, null])), 中文表['任务.失败']);
});

test('任务界面_状态样式区分进行中完成失败与可接', () => {
  assert.equal(状态样式(原生项()), 'active');
  assert.equal(状态样式(原生项(['prologue', 3, 4, null])), 'completed');
  assert.equal(状态样式(原生项(['prologue', 4, 0, null])), 'failed');
  assert.equal(状态样式(原生项(['prologue', 5, 0, null])), 'failed');
  assert.equal(状态样式(原生项(['prologue', 1, 0, null])), 'available');
});

test('任务界面_进度文本按已完成与总数替换', () => {
  const 项 = 原生项();
  assert.equal(任务进度文本(项), 中文表['任务.目标进度'].replace('{当前}', '1').replace('{总数}', '4'));
});

test('任务界面_奖励文本优先现金并压缩千位分隔', () => {
  const 项 = 原生项(['prologue', 1, 0, null], new Map(), { 奖励现金: 12500 });
  assert.ok(任务奖励文本(项).includes('$12,500'));
  const 无 = 原生项(['prologue', 1, 0, null], new Map(), { 奖励现金: 0 });
  assert.ok(任务奖励文本(无).includes(中文表['任务.无奖励']));
});

test('任务界面_原生任务目标使用语言表而旧任务使用语言键', () => {
  const 原生 = 原生项();
  assert.equal(任务目标文本(原生), 中文表['任务.原生.prologue.步骤.2']);
  const 旧 = 旧项();
  旧.状态 = '进行中';
  旧.当前步骤 = 1;
  旧.step = 0;
  assert.equal(任务目标文本(旧), 中文表['任务.步骤.当铺抢收银台']);
});

test('任务界面_非进行中任务不显示当前目标', () => {
  assert.equal(任务目标文本(原生项(['prologue', 1, 0, null])), '');
  assert.equal(任务目标文本(原生项(['prologue', 3, 4, null])), '');
});

test('任务界面_可接取与可放弃互斥', () => {
  const 可接 = 原生项(['prologue', 1, 0, null]);
  const 进行 = 原生项();
  const 完成 = 原生项(['prologue', 3, 4, null]);
  assert.equal(可接取任务(可接), true);
  assert.equal(可放弃任务(可接), false);
  assert.equal(可接取任务(进行), false);
  assert.equal(可放弃任务(进行), true);
  assert.equal(可接取任务(完成), false);
  assert.equal(可放弃任务(完成), false);
});

test('任务界面_导航点只接受有限坐标并带名称', () => {
  assert.deepEqual(任务导航点({ x: 12, z: -30 }, '目标'), { x: 12, z: -30, 名称: '目标' });
  assert.equal(任务导航点({ x: Number.NaN, z: 0 }, '目标'), null);
  assert.equal(任务导航点(null, '目标'), null);
  assert.equal(任务导航点(undefined, '目标'), null);
});

test('任务界面_剩余时间文本只在有限秒数时展示', () => {
  const 限时 = 原生项(['prologue', 2, 1, 61.2]);
  assert.equal(任务剩余时间文本(限时), 中文表['任务.剩余时间'].replace('{秒}', '62'));
  assert.equal(任务剩余时间文本(原生项()), '');
});

test('任务界面_全部原生任务翻译键中英齐全', () => {
  const 中文: Record<string, string> = 中文表;
  const 英文: Record<string, string> = 英文表;
  for (const 任务 of 原生任务表) {
    const 前缀 = '任务.原生.' + 任务.id;
    for (const 键 of [前缀, 前缀 + '.描述']) {
      assert.notEqual(中文[键], undefined, '缺少中文：' + 键);
      assert.notEqual(英文[键], undefined, '缺少英文：' + 键);
    }
    assert.equal(中文[前缀], 任务.中文译名);
    assert.equal(英文[前缀], 任务.英文原名);
    任务.步骤.forEach((步骤, 序号) => {
      const 键 = 前缀 + '.步骤.' + (序号 + 1);
      assert.equal(中文[键], 步骤.描述, '缺少中文步骤：' + 键);
      assert.notEqual(英文[键], undefined, '缺少英文步骤：' + 键);
      assert.equal(/[\u4e00-\u9fff]/.test(英文[键] ?? ''), false, '英文步骤含中文：' + 键);
    });
  }
  assert.notEqual(中文['任务.互动'], undefined);
  assert.notEqual(英文['任务.继续'], undefined);
});

const 解析 = (值: unknown) => 解析客户端消息(JSON.stringify(值));

test('协议v9_版本号与任务消息类型', () => {
  assert.equal(协议版本, 兼容协议版本.at(-1), '当前协议版本必须是兼容窗口的最高版本');
  assert.deepEqual([...兼容协议版本], Array.from({ length: 协议版本 - 8 }, (_, 序) => 9 + 序));
  assert.equal(协议兼容(9), true);
  assert.equal(协议兼容(10), true);
  assert.equal(协议兼容(协议版本 - 1), true);
  assert.equal(协议兼容(协议版本), true);
  assert.equal(协议兼容(8), false);
  assert.equal(协议兼容(协议版本 + 1), false);
  assert.equal(协议兼容('9'), false);
  for (const 旧版本 of 兼容协议版本) {
    assert.deepEqual(解析({ type: 'hello', token: 'x', 协议版本: 旧版本 }), { type: 'hello', token: 'x', 协议版本: 旧版本 }, `旧协议版本 ${旧版本} 必须仍被兼容解析`);
  }
  assert.equal(解析({ type: 'hello', token: 'x' }), null);
  assert.deepEqual(解析({ type: 'hello', token: 'x', 协议版本: 9 }), { type: 'hello', token: 'x', 协议版本: 9 });
  assert.deepEqual(解析({ type: 'mission:accept', missionId: 'prologue' }), { type: 'mission:accept', missionId: 'prologue' });
  assert.deepEqual(解析({ type: 'mission:accept' }), { type: 'mission:accept' });
  assert.deepEqual(解析({ type: 'mission:abort' }), { type: 'mission:abort' });
});

test('协议v7_任务编号长度上限为三十二', () => {
  assert.ok(解析({ type: 'mission:accept', missionId: 'a'.repeat(32) }));
  assert.equal(解析({ type: 'mission:accept', missionId: 'a'.repeat(33) }), null);
  assert.equal(解析({ type: 'mission:accept', missionId: '' }), null);
  assert.equal(解析({ type: 'mission:accept', missionId: 7 }), null);
});

test('协议v6_抉择消息校验编号与选项', () => {
  assert.deepEqual(解析({ type: 'mission:choose', missionId: 'prologue', option: '选项一' }), { type: 'mission:choose', missionId: 'prologue', option: '选项一' });
  assert.deepEqual(解析({ type: 'mission:choose', missionId: 'prologue' }), { type: 'mission:choose', missionId: 'prologue' });
  assert.equal(解析({ type: 'mission:choose', missionId: 'p'.repeat(65), option: '甲' }), null);
  assert.equal(解析({ type: 'mission:choose', missionId: 'p', option: '选'.repeat(33) }), null);
  assert.equal(解析({ type: 'mission:choose', missionId: '', option: '甲' }), null);
  assert.equal(解析({ type: 'mission:choose', missionId: 'p', option: '' }), null);
  assert.equal(解析({ type: 'mission:choose' }), null);
});

test('协议v6_未知类型仍然拒绝', () => {
  assert.equal(解析({ type: 'mission:unknown' }), null);
  assert.equal(解析({ type: 'mission:accept', missionId: ['a'] }), null);
  assert.equal(解析客户端消息('not-json'), null);
  assert.equal(解析客户端消息(42), null);
});

test('协议v6_单人任务交互与过场确认消息', () => {
  assert.deepEqual(解析({ type: 'mission:interact' }), { type: 'mission:interact' });
  assert.deepEqual(解析({ type: 'mission:confirm' }), { type: 'mission:confirm' });
});

test('原生任务_描述键有文本且不再留空描述', () => {
  const 项 = 原生项();
  assert.equal(项.descriptionKey, '任务.原生.prologue.描述');
  assert.equal(typeof 项.英文原名, 'string');
  assert.equal(项.英文原名, '', '目录没带英文原名时字段应为空，不得塞描述文本');
  const 带名 = 构造原生任务快照项(目录({ 英文原名: 'Prologue' }), ['prologue', 1, 0, null], new Map());
  assert.equal(带名.英文原名, 'Prologue');
  assert.equal(带名.descriptionKey, '任务.原生.prologue.描述');
  assert.notEqual(中文表[带名.descriptionKey], undefined, '描述键必须有中文文本');
});

test('任务列表_原生任务与自拟任务合并后都在列表里', () => {
  const 列表 = 合并任务列表([原生项()], [旧项(), { id: '' }, null]);
  assert.equal(列表.length, 2);
  assert.equal(列表[0].id, 'prologue');
  assert.equal(列表[1].id, 'heist-pawn');
  assert.equal(合并任务列表([原生项()], null).length, 1);
});

test('任务进度签名_限时秒按整秒归一避免每帧重渲染', () => {
  const 甲 = { ...原生项(), 剩余秒: 12.1 };
  const 乙 = { ...原生项(), 剩余秒: 12.9 };
  const 丙 = { ...原生项(), 剩余秒: 13.1 };
  assert.equal(任务进度签名([甲]), 任务进度签名([乙]));
  assert.notEqual(任务进度签名([甲]), 任务进度签名([丙]));
  assert.equal(任务进度签名([{ ...原生项(), 剩余秒: null }]).includes('null'), true);
});
