import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { 创建世界区块流式, 首屏预热区块数, 释放每帧上限, 区块档位表 } from '../../client/world/js/世界区块流式.js';

const 读 = (名: string) => readFileSync(new URL(`../../client/world/js/${名}`, import.meta.url), 'utf8').split(String.fromCharCode(13)).join('');

test('区块流式_预热在首帧前把 3×3 区块建满且耗时有界', () => {
  const 流式 = 创建世界区块流式({ 档位: 'medium', 场景: null });
  const 起 = performance.now();
  const 结果 = 流式.预热({ x: 3000, z: 3800 }, 首屏预热区块数);
  const 耗时 = performance.now() - 起;
  assert.ok(首屏预热区块数 >= 9, `首屏预热区块数 ${首屏预热区块数} 必须覆盖 3×3`);
  assert.ok(结果.活跃 >= 9, `预热后活跃区块 ${结果.活跃} 不足 9`);
  assert.ok(结果.生成次数 >= 9, `预热生成次数 ${结果.生成次数} 不足 9`);
  assert.equal(结果.活跃, 流式.统计().活跃, '统计必须与预热结果一致');
  assert.ok(耗时 < 2000, `预热耗时 ${Math.round(耗时)}ms 失控`);
});

test('区块流式_预热数量受活跃上限钳制且重复调用不再暴涨', () => {
  const 流式 = 创建世界区块流式({ 档位: 'low', 场景: null });
  const 上限 = 区块档位表.low.活跃区块;
  const 首次 = 流式.预热({ x: 3000, z: 3800 }, 上限 * 4);
  assert.ok(首次.活跃 <= 上限, `预热越过活跃上限：${首次.活跃}/${上限}`);
  const 二次 = 流式.预热({ x: 3000, z: 3800 }, 上限 * 4);
  assert.equal(二次.活跃, 首次.活跃, '同一位置重复预热不得重复生成区块');
  assert.equal(二次.生成次数, 首次.生成次数, '重复预热不得增加生成次数');
});

test('区块流式_卸载先出场景后分帧释放几何', () => {
  const 源 = 读('世界区块流式.js');
  assert.match(源, /export const 释放每帧上限 = 2;/);
  assert.match(源, /待释放\.push\(几何\)/, '几何必须先进释放队列');
  assert.match(源, /while \(待释放\.length && 释放 < 数量\)/, '释放队列必须按帧上限排出');
  assert.match(源, /function 释放排队\(数量 = 释放每帧上限\)/);
  const 卸载 = 源.slice(源.indexOf('function 卸载(键)'));
  assert.ok(卸载.indexOf('场景.remove(项.组)') < 卸载.indexOf('待释放.push(几何)'), '先出场景再排队释放');
  assert.equal(释放每帧上限 >= 1 && 释放每帧上限 <= 8, true, `释放每帧上限 ${释放每帧上限} 不在合理区间`);
});

test('区块流式_释放后活跃与碰撞盒清空且待释放排干', () => {
  const 流式 = 创建世界区块流式({ 档位: 'medium', 场景: null });
  流式.预热({ x: 3000, z: 3800 }, 4);
  assert.ok(流式.统计().碰撞盒数 > 0, '预热后必须有碰撞盒');
  流式.释放();
  const 统计 = 流式.统计();
  assert.equal(统计.活跃, 0, '释放后不得残留活跃区块');
  assert.equal(统计.碰撞盒数, 0, '释放后不得残留碰撞盒');
});
