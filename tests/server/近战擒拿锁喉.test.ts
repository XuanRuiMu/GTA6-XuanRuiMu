import { test } from 'node:test';
import assert from 'node:assert/strict';
import { 世界房间 } from '../../server/world/世界房间.js';
import { 擒拿参数 } from '../../shared/domain/近战领域.js';

function 建房间(名称: string) {
  const 现在 = 1_700_000_000_000;
  const 房间 = new 世界房间(名称, () => 现在, () => 0.5);
  const 甲 = 房间.加入('a', '甲', null);
  const 乙 = 房间.加入('b', '乙', null);
  甲.position = { x: 0, y: 0, z: 0 };
  甲.heading = 0;
  return { 房间, 甲, 乙 };
}

function 擒拿事件(房间: 世界房间, id: string) {
  return 房间.取出事件(id).filter(项 => 项.type === 'combat:grab');
}

function 推进编排毫秒(房间: 世界房间, 毫秒: number): void {
  const 次数 = Math.max(1, Math.ceil(毫秒 / 50));
  for (let 序 = 0; 序 < 次数; 序 += 1) 房间.推进(0.05);
}

test('擒拿锁喉_正面抓取是擒拿不是锁喉', () => {
  const { 房间, 乙 } = 建房间('擒拿-正面');
  乙.position = { x: 0, y: 0, z: 1 };
  assert.equal(房间.动作('a', 'combat:grab'), true);
  推进编排毫秒(房间, 200);
  const 事件 = 擒拿事件(房间, 'a');
  assert.equal(事件.length, 1);
  assert.equal(事件[0]!.payload!.锁喉, false, '正面必须走普通擒拿');
  const 目标状态 = (房间 as unknown as { 近战表: Map<string, { 阶段: string; 锁喉中: boolean }> }).近战表.get('b')!;
  assert.equal(目标状态.阶段, '被擒');
  assert.equal(目标状态.锁喉中, false);
});

test('擒拿锁喉_背面抓取是锁喉', () => {
  const { 房间, 乙 } = 建房间('擒拿-背面');
  乙.position = { x: 0, y: 0, z: -1 };
  assert.equal(房间.动作('a', 'combat:grab'), true);
  推进编排毫秒(房间, 200);
  const 事件 = 擒拿事件(房间, 'a');
  assert.equal(事件[0]!.payload!.锁喉, true, '背后必须走锁喉');
  const 目标状态 = (房间 as unknown as { 近战表: Map<string, { 阶段: string; 锁喉中: boolean }> }).近战表.get('b')!;
  assert.equal(目标状态.锁喉中, true);
});

test('擒拿锁喉_正侧方落在两个判定之间必须拒绝', () => {
  const { 房间, 乙 } = 建房间('擒拿-侧面');
  乙.position = { x: 1, y: 0, z: 0 };
  assert.equal(房间.动作('a', 'combat:grab'), false, '90 度侧面既不在正面锥也不在背面锥');
  assert.equal(擒拿事件(房间, 'a').length, 0);
  assert.equal((房间 as unknown as { 近战表: Map<string, { 阶段: string }> }).近战表.get('b')?.阶段 ?? '待机', '待机');
});

test('擒拿锁喉_指定背面目标按 id 也走锁喉', () => {
  const { 房间, 乙 } = 建房间('擒拿-指定');
  乙.position = { x: 0, y: 0, z: -0.9 };
  assert.equal(房间.动作('a', 'combat:grab', 'b'), true);
  推进编排毫秒(房间, 200);
  assert.equal(擒拿事件(房间, 'a')[0]!.payload!.锁喉, true);
});

test('擒拿锁喉_超出擒拿距离的目标不可抓', () => {
  const { 房间, 乙 } = 建房间('擒拿-距离');
  乙.position = { x: 0, y: 0, z: 擒拿参数.距离米 + 0.6 };
  assert.equal(房间.动作('a', 'combat:grab'), false);
  assert.equal(擒拿事件(房间, 'a').length, 0);
});

test('擒拿锁喉_目标被拉开超过脱离距离后擒拿自动终止', () => {
  const { 房间, 乙 } = 建房间('擒拿-脱离');
  乙.position = { x: 0, y: 0, z: 1 };
  assert.equal(房间.动作('a', 'combat:grab'), true);
  推进编排毫秒(房间, 200);
  乙.position = { x: 0, y: 0, z: 擒拿参数.脱离距离米 + 2 };
  房间.推进(0.05);
  const 持有 = (房间 as unknown as { 近战表: Map<string, { 阶段: string }> }).近战表.get('a')!;
  assert.equal(持有.阶段, '待机', '目标脱离后持有者必须回到待机');
  const 目标 = (房间 as unknown as { 近战表: Map<string, { 阶段: string; 被擒住: boolean }> }).近战表.get('b')!;
  assert.equal(目标.阶段, '待机');
  assert.equal(目标.被擒住, false);
  const 终止 = 房间.取出事件('a').filter(项 => 项.type === 'combat:grabEnded');
  assert.equal(终止.length, 1);
  assert.equal(终止[0]!.payload!.原因, '目标脱离');
});
