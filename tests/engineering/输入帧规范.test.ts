import { test } from 'node:test';
import assert from 'node:assert/strict';
import { 规范化输入帧, 输入控制器就绪, 客户端帧文本 } from '../../client/gameplay/世界客户端.js';
import { 解析客户端消息 } from '../../shared/protocol/消息协议.js';

type 输入解析结果 = { type: string; sequence: number; moveX: number; moveY: number; lookX: number; lookY: number; actions: string[]; speed?: number; vehicleMode?: string; vertical?: number; character?: string };
const 解析 = (草稿: Parameters<typeof 规范化输入帧>[0]) => 解析客户端消息(JSON.stringify({ type: 'input', ...规范化输入帧(草稿) })) as 输入解析结果 | null;

test('输入帧_控制器未就绪时不发 input', () => {
  assert.equal(输入控制器就绪(undefined), false);
  assert.equal(输入控制器就绪({}), false);
  assert.equal(输入控制器就绪({ controllerManager: {} }), false);
  assert.equal(输入控制器就绪({ controllerManager: { getActiveEntity: () => undefined } }), false);
  assert.equal(输入控制器就绪({ controllerManager: { getActiveEntity: () => { throw new Error('未建好'); } } }), false);
  assert.equal(输入控制器就绪({ controllerManager: { getActiveEntity: () => ({ heading: 0 }) } }), true);
});

test('输入帧_字段缺失或 NaN 仍产出合法帧', () => {
  const 解析结果 = 解析({ sequence: 1, clientTime: 1 });
  assert.ok(解析结果);
  assert.equal(解析结果.type, 'input');
  assert.deepEqual(
    [解析结果.moveX, 解析结果.moveY, 解析结果.lookX, 解析结果.lookY, 解析结果.speed, 解析结果.vehicleMode, 解析结果.character],
    [0, 0, 0, 0, 0, 'person', 'lucia']
  );
  assert.deepEqual(解析结果.actions, []);
});

test('输入帧_NaN 与越界值被夹成有限数', () => {
  const 帧 = 规范化输入帧({
    sequence: Number.NaN,
    clientTime: Number.NaN,
    moveX: Number.NaN,
    moveY: Number.NaN,
    lookX: 9,
    lookY: -9,
    speed: 400,
    actions: ['jump', 'jump', 42, 'x'.repeat(64), 'swim'],
    vehicleMode: '火箭',
    vertical: '乱码',
    character: 'unknown',
    室内: { 场所: '不存在' }
  });
  assert.equal(JSON.stringify(帧).includes('null') && JSON.stringify(帧).replace(/"室内":null|"vertical":null/g, '').includes('null'), false, JSON.stringify(帧));
  assert.deepEqual([帧.moveX, 帧.moveY, 帧.lookX, 帧.lookY], [0, 0, 1, -1]);
  assert.equal(帧.speed, 52);
  assert.deepEqual(帧.actions, ['jump', 'swim']);
  assert.equal(帧.vehicleMode, 'person');
  assert.equal(帧.character, 'lucia');
  assert.ok(解析({ moveX: Number.NaN, moveY: Number.NaN, speed: Number.NaN, vertical: Number.NaN }));
});

test('输入帧_合法输入原样过协议且动作去重截断', () => {
  const 解析结果 = 解析({
    sequence: 7,
    clientTime: 1767225600000,
    moveX: 0.5,
    moveY: -0.25,
    lookX: 0.1,
    lookY: -0.2,
    actions: ['jump', 'jump', 'swim', 'interact', 'reload', 'wave', 'dodge', 'guard', 'extra'],
    speed: 4,
    vehicleMode: 'car',
    vertical: -1,
    character: 'jason'
  });
  assert.ok(解析结果);
  assert.deepEqual(
    [解析结果.sequence, 解析结果.moveX, 解析结果.moveY, 解析结果.lookX, 解析结果.lookY, 解析结果.speed, 解析结果.vehicleMode, 解析结果.vertical, 解析结果.character],
    [7, 0.5, -0.25, 0.1, -0.2, 4, 'car', -1, 'jason']
  );
  assert.equal(解析结果.actions.length, 8);
  assert.equal(new Set(解析结果.actions).size, 8);
});

test('输入帧_NaN 键值来源不再产生非法帧', () => {
  const 键们 = ['forward', 'backward', 'left', 'right', 'sprint', 'crouch', 'up', 'down', 'diveUp', 'diveDown'];
  for (const 键 of 键们) {
    const 草稿 = { sequence: 2, clientTime: 2, moveX: Number.NaN, moveY: Number.NaN, speed: Number.NaN, actions: [] as string[] };
    const 解析结果 = 解析(草稿);
    assert.ok(解析结果, `键 ${键} 场景必须仍合法`);
  }
});

test('发送门_非法帧一律不发出去', () => {
  assert.ok(客户端帧文本('input', { sequence: 1, clientTime: 1, moveX: 0, moveY: 0, lookX: 0, lookY: 0, actions: [], speed: 0, vehicleMode: 'person', character: 'lucia' }));
  assert.ok(客户端帧文本('input', 规范化输入帧({ sequence: 1, clientTime: 1, moveX: Number.NaN, moveY: Number.NaN })));
  assert.equal(客户端帧文本('traffic:struck', { x: 878.88, z: 4807.41, speed: 1765.59 }), null, '越界车速必须被拦下');
  assert.ok(客户端帧文本('traffic:struck', { x: 878.88, z: 4807.41, speed: 17.65 }));
  assert.equal(客户端帧文本('input', { sequence: 1, clientTime: 1, moveX: null, moveY: null, lookX: 0, lookY: 0, actions: [], speed: 4, vehicleMode: 'person' }), null, 'null 位移必须被拦下');
  assert.equal(客户端帧文本('不存在的消息', {}), null);
});
