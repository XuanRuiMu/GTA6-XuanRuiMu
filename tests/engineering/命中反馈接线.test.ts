import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const 存 = new Map<string, string>();
const 存储 = {
  getItem: (键: string) => (存.has(键) ? 存.get(键) ?? null : null),
  setItem: (键: string, 值: string) => void 存.set(键, String(值)),
  removeItem: (键: string) => void 存.delete(键),
  clear: () => 存.clear(),
  key: () => null,
  length: 0
};
(globalThis as unknown as { localStorage: unknown }).localStorage = 存储;

const 射击反馈 = await import('../../client/world/js/射击反馈.js');
const 设置 = await import('../../client/ui/设置与引导.js');
const { 解析客户端消息 } = await import('../../shared/protocol/消息协议.js');
const { 文本: 中文 } = (await import('../../client/locales/zh-CN.js')) as { 文本: Record<string, string> };
const { 文本: 英文 } = (await import('../../client/locales/en-US.js')) as { 文本: Record<string, string> };

test('命中档位色_三档互不相同且与官方语义对位', () => {
  assert.equal(射击反馈.命中档位色.白, '#f5f2ea');
  assert.equal(射击反馈.命中档位色.黄, '#e8c24a');
  assert.equal(射击反馈.命中档位色.红, '#d1323f');
  assert.equal(new Set(Object.values(射击反馈.命中档位色)).size, 3);
});

test('出血设置_血腥度为零即关闭_断肢独立', () => {
  存储.clear();
  assert.deepEqual(射击反馈.读取出血设置(), { 开启: true, 等级: 3, 断肢: true });
  存储.setItem('leonida.goreLevel', '2');
  assert.deepEqual(射击反馈.读取出血设置(), { 开启: true, 等级: 2, 断肢: true });
  存储.setItem('leonida.goreLevel', '0');
  assert.deepEqual(射击反馈.读取出血设置(), { 开启: false, 等级: 0, 断肢: true });
  存储.setItem('leonida.goreLevel', '3');
  存储.setItem('leonida.dismemberment', '0');
  assert.deepEqual(射击反馈.读取出血设置(), { 开启: true, 等级: 3, 断肢: false });
  存储.setItem('leonida.gore', '0');
  assert.equal(射击反馈.读取出血设置().开启, false);
  存储.setItem('leonida.gore', '1');
  assert.equal(射击反馈.读取出血开关(), true);
});

test('设置项读写_血腥度四档落盘且与断肢互不影响', () => {
  存储.clear();
  assert.equal(设置.读取血腥度(), 3);
  assert.equal(设置.保存血腥度(2), 2);
  assert.equal(存储.getItem('leonida.goreLevel'), '2');
  assert.equal(存储.getItem('leonida.gore'), '1');
  assert.deepEqual(设置.读取血腥设置(), { 开启: true, 等级: 2, 断肢: true });
  assert.equal(设置.保存血腥度(0), 0);
  assert.equal(存储.getItem('leonida.gore'), '0');
  assert.equal(设置.读取血腥设置().开启, false);
  assert.equal(设置.读取血腥设置().断肢, true, '关掉血腥度不得顺手关掉断肢');
  assert.equal(设置.保存血腥度(9), 3, '越界档位夹到上限');
  assert.equal(设置.保存血腥度(Number.NaN), 3);
});

test('协议_近战消息只认轻击与重击两招', () => {
  assert.deepEqual(解析客户端消息(JSON.stringify({ type: 'combat:melee', 招式: '轻击' })), { type: 'combat:melee', 招式: '轻击' });
  assert.deepEqual(解析客户端消息(JSON.stringify({ type: 'combat:melee', 招式: '重击' })), { type: 'combat:melee', 招式: '重击' });
  assert.equal(解析客户端消息(JSON.stringify({ type: 'combat:melee', 招式: '擒拿' })), null);
  assert.equal(解析客户端消息(JSON.stringify({ type: 'combat:melee' })), null);
});

test('射击反馈源码_三档标记与断肢开关都在渲染层落地', () => {
  const 源码 = readFileSync(new URL('../../client/world/js/射击反馈.js', import.meta.url), 'utf8');
  assert.ok(源码.includes('const 命中标记淡出秒_待校准 = 0.35;'));
  assert.ok(源码.includes("命中标记(档位 = '白', 部位 = '躯干')"));
  assert.ok(源码.includes("this.命中标记图.style.transform = 部位 === '头' ? `scale(${命中部位放大})` : '';"));
  assert.ok(源码.includes("if (档位 === '黄') 世界飘字(取文本('HUD.命中.倒地')"));
  assert.ok(源码.includes("addEventListener?.('leonida:gore', this.监听出血设置)"));
  assert.ok(源码.includes('if (!this.血液设置.开启 || !this.血液设置.断肢 || !位置) return;'));
  assert.ok(!源码.includes('出血开启'), '不得保留两套出血开关');
});

test('世界客户端源码_命中回执按服务端档位与部位渲染', () => {
  const 源码 = readFileSync(new URL('../../client/gameplay/世界客户端.ts', import.meta.url), 'utf8');
  assert.ok(源码.includes("const 部位 = 文本(event.payload?.部位, '躯干');"));
  assert.ok(源码.includes("const 档位 = 文本(event.payload?.档位, '白');"));
  assert.ok(源码.includes('反馈?.命中标记?.(档位, 部位)'));
  assert.ok(源码.includes('反馈?.落点?.(点, 类型, 部位, event.payload?.可断肢 === true)'));
  assert.ok(!源码.includes("this.发送('combat:shoot', { held: false })"));
});

test('命中文案_倒地飘字两套语言齐全', () => {
  assert.equal(中文['HUD.命中.倒地'], '倒地');
  assert.equal(英文['HUD.命中.倒地'], 'DOWN');
  for (const 键 of ['设置.血腥度', '设置.断肢', '设置.近战轻击', '设置.近战重击']) {
    assert.notEqual(中文[键], undefined, 键);
    assert.notEqual(英文[键], undefined, 键);
  }
});
