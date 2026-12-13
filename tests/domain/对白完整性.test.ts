import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { 文本 as 中文文本 } from '../../client/locales/zh-CN.js';
import { 文本 as 英文文本 } from '../../client/locales/en-US.js';
import {
  室内场所表,
  室内场所序列,
  取室内场所
} from '../../shared/domain/室内场所.js';
import { 原生任务表 } from '../../shared/domain/任务数据.js';
import { 随机事件定义表 } from '../../shared/domain/随机事件.js';
import { 玩法定义表 } from '../../shared/domain/玩法领域.js';

const 中文对照 = 中文文本 as Record<string, string>;
const 英文对照 = 英文文本 as Record<string, string>;
const 文案表: Record<string, { zh: string; en: string }> = Object.fromEntries(
  Object.keys(中文对照).map((键) => [键, { zh: 中文对照[键], en: 英文对照[键] }])
);
const 键表 = Object.keys(文案表);
const 语言源码表 = [
  { 源码: readFileSync(new URL('../../client/locales/zh-CN.ts', import.meta.url), 'utf8'), 导出: 中文对照 },
  { 源码: readFileSync(new URL('../../client/locales/en-US.ts', import.meta.url), 'utf8'), 导出: 英文对照 }
];

const 占位符 = (文本: string): string[] => [...文本.matchAll(/\{[^}]+\}/g)].map((匹) => 匹[0]).sort();
const 禁用词 = /(TODO|待补充|占位|占位符|lorem ipsum|xxx)/i;

test('对白_每个键都有中英且非空且无占位', () => {
  assert.ok(键表.length >= 700, `对白只有 ${键表.length} 条`);
  for (const 键 of 键表) {
    const 项 = 文案表[键];
    assert.ok(项 && typeof 项.zh === 'string' && 项.zh.trim().length > 0, `${键} 缺中文`);
    assert.ok(typeof 项.en === 'string' && 项.en.trim().length > 0, `${键} 缺英文`);
    if (键.includes('.')) {
      assert.notEqual(项.zh.trim(), 键, `${键} 中文仍是键名`);
      assert.notEqual(项.en.trim(), 键, `${键} 英文仍是键名`);
    }
    assert.equal(禁用词.test(项.zh) || 禁用词.test(项.en), false, `${键} 含占位词`);
    assert.equal(占位符(项.zh).length, 占位符(项.en).length, `${键} 中英占位符数量不一致`);
  }
});

test('对白_文件里没有重复键', () => {
  for (const { 源码, 导出 } of 语言源码表) {
    const 出现 = new Map<string, number>();
    for (const 匹 of 源码.matchAll(/'(?:\\.|[^'\\])*'(?=\s*:)/g)) { const 键 = 匹[0].slice(1, -1); 出现.set(键, (出现.get(键) ?? 0) + 1); }
    assert.equal(出现.size, Object.keys(导出).length, '源码扫描条数与导出的键数不一致');
    const 重复 = [...出现.entries()].filter(([, 次]) => 次 > 1).map(([键]) => 键);
    assert.deepEqual(重复, [], `重复键 ${重复.slice(0, 5).join(',')}`);
  }
});

test('对白_每个任务至少三条且与任务表对齐', () => {
  assert.equal(原生任务表.length, 103);
  for (const 任务 of 原生任务表) {
    assert.ok(任务.对白, `${任务.id} 没有挂接对白键`);
    const 键组 = [任务.对白.简报, 任务.对白.提示, 任务.对白.成功, 任务.对白.失败];
    assert.ok(键组.length >= 3, `${任务.id} 对白不足三条`);
    assert.equal(new Set(键组).size, 键组.length, `${任务.id} 对白键重复`);
    for (const 键 of 键组) {
      assert.ok(Object.hasOwn(文案表, 键), `${任务.id} 缺 ${键}`);
      assert.ok(键.includes(任务.id), `${任务.id} 对白键未挂钩任务名`);
    }
  }
});

test('对白_每个任务简报与结果互不相同', () => {
  for (const 任务 of 原生任务表) {
    const 简报 = 文案表[任务.对白!.简报].zh;
    const 成功 = 文案表[任务.对白!.成功].zh;
    const 失败 = 文案表[任务.对白!.失败].zh;
    assert.notEqual(简报, 成功, `${任务.id} 简报与成功重复`);
    assert.notEqual(简报, 失败, `${任务.id} 简报与失败重复`);
    assert.notEqual(成功, 失败, `${任务.id} 成功与失败重复`);
  }
});

test('对白_每个室内场所四条台词且名称可解析', () => {
  assert.ok(室内场所序列.length >= 40);
  for (const 编号 of 室内场所序列) {
    const 场所 = 室内场所表[编号];
    const 键组 = [场所.台词.介绍, 场所.台词.店员, 场所.台词.闲逛, 场所.台词.告示];
    assert.equal(new Set(键组).size, 4, `${编号} 台词键重复`);
    for (const 键 of 键组) assert.ok(Object.hasOwn(文案表, 键), `${编号} 缺 ${键}`);
    const 名称可查 = Object.hasOwn(文案表, 场所.名称键) || (Object.hasOwn(中文文本, 场所.名称键) && Object.hasOwn(英文文本, 场所.名称键));
    assert.ok(名称可查, `${编号} 名称键 ${场所.名称键} 无处可查`);
    for (const 点 of 场所.交互点) {
      assert.ok(Object.hasOwn(文案表, 点.标签键), `${编号} 缺交互标签 ${点.标签键}`);
      assert.ok(Object.hasOwn(文案表, 点.台词键), `${编号} 缺交互台词 ${点.台词键}`);
    }
  }
  assert.equal(取室内场所('gong-gong-jing-cha-ju-da-ting')?.名称键, '室内.gong-gong-jing-cha-ju-da-ting');
});

test('对白_随机事件与玩法台词齐备', () => {
  for (const 事件 of 随机事件定义表) {
    assert.ok(Object.hasOwn(文案表, 事件.台词.喊话), `${事件.id} 缺喊话`);
    assert.ok(Object.hasOwn(文案表, 事件.台词.挑衅), `${事件.id} 缺挑衅`);
  }
  for (const 编号 of ['送货', '救火', '物业维修']) {
    const 玩法 = 玩法定义表[编号 as keyof typeof 玩法定义表];
    assert.ok(玩法, `缺少支线玩法 ${编号}`);
    assert.ok(Object.hasOwn(文案表, 玩法.titleKey), `玩法 ${编号} 缺标题`);
    assert.ok(Object.hasOwn(文案表, 玩法.描述key), `玩法 ${编号} 缺描述`);
    for (const 场 of 玩法.场地) assert.ok(Object.hasOwn(文案表, 场.titleKey), `玩法 ${编号} 缺场地 ${场.id}`);
  }
  for (const 玩法 of Object.values(玩法定义表)) {
    if (['送货', '救火', '物业维修'].includes(玩法.id)) continue;
    assert.ok(玩法.titleKey.startsWith('玩法.'), `玩法 ${玩法.id} 标题键不规范`);
  }
});

test('对白_各口播类别达到数量下限', () => {
  const 计数 = (前缀: string): number => 键表.filter((键) => 键.startsWith(前缀)).length;
  assert.ok(计数('路人.即兴.') >= 30, '路人台词不足');
  assert.ok(计数('电话.来电.') >= 20, '电话来电不足');
  assert.ok(计数('店员.台词.') >= 15, '店员台词不足');
  assert.ok(计数('警察.喊话.') >= 15, '警察喊话不足');
  assert.ok(计数('敌人.挑衅.') >= 15, '敌人挑衅不足');
  assert.ok(计数('任务.') >= 309, '任务对白不足');
  assert.ok(计数('室内.') >= 228, '室内台词不足');
});
