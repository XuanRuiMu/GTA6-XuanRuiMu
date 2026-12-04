import { test } from 'node:test';
import assert from 'node:assert/strict';
import { 安全平面位置 } from '../../shared/domain/位置护栏.js';

function 造取玩家位置(取位: () => unknown) {
  let 已记 = false;
  const 日志: string[] = [];
  const 取 = () => {
    const 位 = 安全平面位置(取位() as { x?: number; z?: number } | null | undefined);
    if (!位) { if (!已记) { 已记 = true; 日志.push('位置未就绪'); } return { x: 0, z: 0 }; }
    return 位;
  };
  return { 取, 日志 };
}

test('位置护栏_未就绪时返回 null，绝不抛', () => {
  assert.equal(安全平面位置(undefined), null);
  assert.equal(安全平面位置(null), null);
  assert.equal(安全平面位置({}), null);
  assert.equal(安全平面位置({ x: Number.NaN, z: 0 }), null);
  assert.equal(安全平面位置({ x: 1, z: Number.POSITIVE_INFINITY }), null);
});

test('位置护栏_就绪时原样返回平面坐标，不夹不改', () => {
  assert.deepEqual(安全平面位置({ x: 155.2, y: 0, z: 2218.8 }), { x: 155.2, z: 2218.8 });
  assert.deepEqual(安全平面位置({ x: -0.5, z: 3 }), { x: -0.5, z: 3 });
});

test('位置护栏_取玩家位置在最近位置未就绪时不抛、兜底 (0,0)、只记一条', () => {
  let 现位: unknown = undefined;
  const 套 = 造取玩家位置(() => 现位);
  let 位 = null;
  assert.doesNotThrow(() => { 位 = 套.取(); }, '未就绪时调 取玩家位置 不许抛');
  assert.deepEqual(位, { x: 0, z: 0 }, '未就绪要兜底 (0,0)');
  现位 = { x: 12.5, z: -7.25 };
  assert.doesNotThrow(() => { 位 = 套.取(); });
  assert.deepEqual(位, { x: 12.5, z: -7.25 }, '就绪后必须给出真实坐标');
  现位 = undefined;
  for (let 次 = 0; 次 < 50; 次++) 套.取();
  assert.equal(套.日志.length, 1, `未就绪日志只许一条，实测 ${套.日志.length} 条`);
});
