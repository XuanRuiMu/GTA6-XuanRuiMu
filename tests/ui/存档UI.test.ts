import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { 槽位清单, 自动存档槽位 } from '../../shared/domain/存档.js';
import { 最近完成任务, 任务完成度百分比, 不可存档原因键 } from '../../shared/domain/暂停菜单结构.js';
import { 槽位命名文本, 槽位摘要文本, 槽位显示, 默认回执等待毫秒 } from '../../client/ui/存档界面.js';
import { 文本 as 中文文本 } from '../../client/locales/zh-CN.js';
import { 文本 as 英文文本 } from '../../client/locales/en-US.js';

const 项目根 = fileURLToPath(new URL('../../', import.meta.url));
const 源码 = readFileSync(`${项目根}client/ui/存档界面.ts`, 'utf8');
const 中文对照 = 中文文本 as Record<string, string>;
const 英文对照 = 英文文本 as Record<string, string>;
const 文案已备 = (键: string): boolean =>
  中文对照[键] !== undefined && 中文对照[键].trim().length > 0 && 中文对照[键].trim() !== 键
  && 英文对照[键] !== undefined && 英文对照[键].trim().length > 0 && 英文对照[键].trim() !== 键;

const 任务表 = [
  { id: 'm1', 名称: '初来乍到', 章节: 1, 章内顺序: 1 },
  { id: 'm2', 名称: '晴空', 章节: 2, 章内顺序: 4 },
  { id: 'm3', 名称: '回家', 章节: 2, 章内顺序: 2 },
  { id: 'm4', 名称: '尚未开始', 章节: 3, 章内顺序: 1 }
];

test('槽位命名_用最近完成任务与完成度而不是序号', () => {
  const 进度 = { m1: 2, m2: 2, m3: 2, m4: 0 };
  const 最近 = 最近完成任务(任务表, 进度);
  assert.equal(最近?.名称, '晴空');
  assert.equal(最近?.章节, 2);
  const 完成度 = 任务完成度百分比(任务表, 进度);
  assert.equal(完成度, 75);
  const 名 = 槽位命名文本(最近?.名称 ?? '', 完成度);
  assert.ok(名.includes('晴空'));
  assert.ok(名.includes('75%'));
  assert.equal(名.includes('存档位'), false, '槽位名里不得出现序号占位');
  assert.equal(/\d{1,2}:\d{2}/.test(名), false, '槽位名不得是时间戳');
  assert.equal(名.includes('2026'), false, '槽位名不得是日期');
});

test('槽位命名_没有完成任务时给出明确文案而不是空白', () => {
  assert.equal(最近完成任务(任务表, {}), null);
  const 名 = 槽位命名文本('', 0);
  assert.ok(名.includes('0%'));
  assert.equal(名, 中文对照['存档.槽位命名无任务'].replace('{完成度}', '0%'));
  const 未知 = 槽位命名文本('晴空', null);
  assert.ok(未知.includes('晴空'));
  assert.ok(未知.includes(中文对照['存档.完成度未知']));
});

test('槽位状态_空槽未读取有档三种呈现各自不同', () => {
  const 未读 = 槽位摘要文本({ 名称: '', 完成度: null, 空: false, 已读取: false });
  const 空 = 槽位摘要文本({ 名称: '', 完成度: null, 空: true, 已读取: true });
  const 有档 = 槽位摘要文本({ 名称: '晴空', 完成度: 42, 空: false, 已读取: true });
  assert.equal(未读, 中文对照['存档.槽位待读取']);
  assert.equal(空, 中文对照['存档.空位']);
  assert.ok(有档.includes('晴空') && 有档.includes('42%'));
  assert.notEqual(未读, 空);
  assert.notEqual(空, 有档);
  const 显示 = 槽位显示({ 槽位: '1', 摘要文本: 空, 空: true });
  assert.deepEqual(显示, { 摘要文本: 空, 空: true });
});

test('不可存档_闸门原因在存档界面禁用保存并给出提示', () => {
  assert.equal(不可存档原因键({ 通缉等级: 0 }), null);
  assert.equal(不可存档原因键({ 通缉等级: 2 }), '存档.不可存.通缉');
  assert.equal(不可存档原因键({ 任务进行中: true }), '存档.不可存.任务中');
  assert.equal(不可存档原因键({ 战斗中: true }), '存档.不可存.战斗中');
  assert.equal(不可存档原因键({ 移动中: true }), '存档.不可存.移动中');
  assert.ok(源码.includes('设置闸门原因'), '暂停菜单要把闸门推给存档界面');
  assert.ok(源码.includes('禁止键'), '闸门生效时保存必须禁用');
  assert.ok(源码.includes('aria-disabled'));
  for (const 键 of ['存档.不可存.通缉', '存档.不可存.任务中', '存档.不可存.战斗中', '存档.不可存.移动中', '存档.不可存.作弊', '存档.可存档']) {
    assert.ok(文案已备(键), `缺少双语：${键}`);
  }
});

test('槽位只读探测_四槽各探一次且只认服务端回执', () => {
  assert.deepEqual(槽位清单, ['1', '2', '3', 自动存档槽位]);
  assert.ok(源码.includes('探测槽位'));
  assert.ok(源码.includes("this.探测中.set(槽位, 现在)"), '探测要带时间戳以便超时重探');
  assert.ok(源码.includes('探测超时毫秒'), '探测超时后必须允许重探');
  assert.ok(源码.includes('readyState !== 1'), '连接没开就探测等于白扔消息');
  assert.ok(源码.includes("详情.type !== 'save:loaded'"), '只处理存档只读回执');
  assert.ok(源码.includes("载荷.权威 === '空槽位'"), '空槽必须由服务端权威判定');
  assert.ok(源码.includes('从快照取名'), '槽位名从回执快照复算');
  assert.ok(源码.includes('销毁'), '监听必须在销毁时摘掉');
  assert.equal(默认回执等待毫秒 > 0, true);
});

test('保存回执_先写槽位档案再生成文案', () => {
  const 写档 = 源码.indexOf('this.槽位档案表.set(槽位, this.当前命名档案())');
  const 出文案 = 源码.indexOf('const 文案 = this.回执文案(通知, 槽位, 动作);');
  assert.ok(写档 > 0 && 出文案 > 0, '保存成功分支必须同时写档案与出文案');
  assert.ok(写档 < 出文案, '提示文案必须用写入后的槽位真值，否则会显示「尚未完成任务 · —」而卡片是 0%');
});

test('存档界面_不写本地键也不保留删除入口', () => {
  assert.equal(源码.includes('localStorage'), false);
  assert.equal(源码.includes('sessionStorage'), false);
  assert.equal(源码.includes("'data-存档动作': '删除'"), false);
  assert.ok(源码.includes("'data-存档动作': '存档'"));
  assert.ok(源码.includes("'data-存档动作': '读档'"));
  assert.ok(源码.includes('移动焦点'), '手柄与方向键要能移动焦点');
  assert.equal(源码.includes('移动到'), false, '读档不得移动玩家');
});
