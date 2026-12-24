import { test } from 'node:test';
import assert from 'node:assert/strict';
import { 校验登车, 登车拒绝文本键, 登车半径米, 选最近登车候选, 登车重试次数, 登车重试间隔毫秒, 取空座, 下个空座, type 登车校验输入 } from '../../shared/domain/登车载具.js';

function 输入(覆盖: Partial<登车校验输入> = {}): 登车校验输入 {
  return { 载具: { id: 'car-1', seats: 2 }, 玩家id: '甲', 在座载具: null, 平面距离米: 1.5, 占用座位: [], 座位: 'driver', 玩法锁定: false, ...覆盖 };
}

test('登车校验_半径内空车允许驾驶', () => {
  assert.deepEqual(校验登车(输入()), { 允许: true });
});

test('登车校验_半径边界恰好等于上限仍允许_超过一米拒绝', () => {
  assert.deepEqual(校验登车(输入({ 平面距离米: 登车半径米 })), { 允许: true });
  assert.deepEqual(校验登车(输入({ 平面距离米: 登车半径米 + 1 })), { 允许: false, 码: 'TOO_FAR', 距离米: 登车半径米 + 1 });
});

test('登车校验_距离非数值按太远拒绝', () => {
  assert.deepEqual(校验登车(输入({ 平面距离米: Number.NaN })), { 允许: false, 码: 'TOO_FAR', 距离米: null });
});

test('登车校验_载具不存在优先于距离', () => {
  assert.deepEqual(校验登车(输入({ 载具: null })), { 允许: false, 码: 'VEHICLE_NOT_FOUND', 距离米: null });
});

test('登车校验_已在载具里拒绝', () => {
  assert.deepEqual(校验登车(输入({ 在座载具: 'boat-2' })), { 允许: false, 码: 'ALREADY_IN_VEHICLE', 距离米: 1.5 });
});

test('登车校验_驾驶位被占拒绝_乘客位仍可进', () => {
  assert.deepEqual(校验登车(输入({ 占用座位: ['driver'] })), { 允许: false, 码: 'SEAT_TAKEN', 距离米: 1.5 });
  assert.deepEqual(校验登车(输入({ 占用座位: ['driver'], 座位: 'passenger' })), { 允许: true });
});

test('登车校验_座位满员拒绝', () => {
  assert.deepEqual(校验登车(输入({ 占用座位: ['driver', 'passenger'], 座位: 'passenger' })), { 允许: false, 码: 'SEAT_FULL', 距离米: 1.5 });
});

test('登车校验_单座载具不能载客', () => {
  assert.deepEqual(校验登车(输入({ 载具: { id: 'bike-1', seats: 1 }, 占用座位: ['driver'], 座位: 'passenger' })), { 允许: false, 码: 'SEAT_FULL', 距离米: 1.5 });
  assert.deepEqual(校验登车(输入({ 载具: { id: 'bike-1', seats: 1 }, 座位: 'passenger' })), { 允许: false, 码: 'SEAT_UNAVAILABLE', 距离米: 1.5 });
});

test('登车校验_任务专属载具他人不能上', () => {
  assert.deepEqual(校验登车(输入({ 载具: { id: 'mission-1', seats: 2, 任务归属: '乙' } })), { 允许: false, 码: 'MISSION_OWNED', 距离米: 1.5 });
  assert.deepEqual(校验登车(输入({ 载具: { id: 'mission-1', seats: 2, 任务归属: '甲' } })), { 允许: true });
});

test('登车校验_玩法锁定拒绝且优先于距离', () => {
  assert.deepEqual(校验登车(输入({ 玩法锁定: true, 平面距离米: 99 })), { 允许: false, 码: 'SESSION_LOCKED', 距离米: 99 });
});

test('登车校验_每个拒绝码都有玩家可见文本键', () => {
  for (const 码 of ['TOO_FAR', 'VEHICLE_NOT_FOUND', 'ALREADY_IN_VEHICLE', 'MISSION_OWNED', 'SESSION_LOCKED', 'SEAT_TAKEN', 'SEAT_FULL', 'SEAT_UNAVAILABLE'] as const) {
    assert.match(登车拒绝文本键(码), /^载具\./);
  }
  assert.equal(登车拒绝文本键('TOO_FAR'), '载具.太远');
});

test('登车候选_半径内取最近且停用半径外候选', () => {
  const 位置 = { x: 0, z: 0 };
  assert.deepEqual(选最近登车候选(位置, [{ id: '远', x: 3.9, z: 0 }, { id: '近', x: 0, z: 1 }]), { id: '近', x: 0, z: 1 });
  assert.equal(选最近登车候选(位置, [{ id: '边界', x: 登车半径米, z: 0 }]), null);
  assert.equal(选最近登车候选(位置, []), null);
});

test('登车候选_停机坪直升机与玩家同点可选中', () => {
  assert.deepEqual(选最近登车候选({ x: -310.3, z: 477 }, [{ id: 'heli-1', x: -310.3, z: 477 }]), { id: 'heli-1', x: -310.3, z: 477 });
});

test('登车候选_非数值坐标不入选', () => {
  assert.equal(选最近登车候选({ x: 0, z: 0 }, [{ id: '坏', x: Number.NaN, z: 0 }]), null);
});

test('登车重试_次数与间隔有限且总等待不超过一秒', () => {
  assert.ok(Number.isInteger(登车重试次数) && 登车重试次数 > 0);
  assert.ok(Number.isInteger(登车重试间隔毫秒) && 登车重试间隔毫秒 > 0);
  assert.ok(登车重试次数 * 登车重试间隔毫秒 <= 1000);
});

test('四座登车_左座与后排中座可依次入座_第五人拒绝', () => {
  const 四座 = { id: 'car-1', seats: 4 };
  assert.deepEqual(校验登车(输入({ 载具: 四座, 占用座位: ['driver', 'passenger'], 座位: 'left' })), { 允许: true });
  assert.deepEqual(校验登车(输入({ 载具: 四座, 占用座位: ['driver', 'passenger', 'left'], 座位: 'rear' })), { 允许: true });
  assert.deepEqual(校验登车(输入({ 载具: 四座, 占用座位: ['driver', 'passenger', 'left', 'rear'], 座位: 'rear' })), { 允许: false, 码: 'SEAT_FULL', 距离米: 1.5 });
  assert.deepEqual(校验登车(输入({ 载具: 四座, 占用座位: ['driver', 'passenger'], 座位: 'left', 平面距离米: 9 })), { 允许: false, 码: 'TOO_FAR', 距离米: 9 });
});

test('四座登车_占用目标座返回已占且不越座位总数', () => {
  const 四座 = { id: 'car-1', seats: 4 };
  assert.deepEqual(校验登车(输入({ 载具: 四座, 占用座位: ['left'], 座位: 'left' })), { 允许: false, 码: 'SEAT_TAKEN', 距离米: 1.5 });
  assert.deepEqual(校验登车(输入({ 载具: { id: 'boat-1', seats: 2 }, 占用座位: [], 座位: 'left' })), { 允许: false, 码: 'SEAT_UNAVAILABLE', 距离米: 1.5 });
});

test('空座选择_按驾驶副驾左座后排优先_只在座位总数内', () => {
  assert.equal(取空座([], 4), 'driver');
  assert.equal(取空座(['driver'], 4), 'passenger');
  assert.equal(取空座(['driver', 'passenger'], 4), 'left');
  assert.equal(取空座(['driver', 'passenger', 'left'], 4), 'rear');
  assert.equal(取空座(['driver', 'passenger', 'left', 'rear'], 4), null);
  assert.equal(取空座(['driver'], 2), 'passenger');
  assert.equal(取空座(['driver', 'passenger'], 2), null);
  assert.equal(取空座([], 1), 'driver');
});

test('下个空座_从当前座循环找下一个空位', () => {
  assert.equal(下个空座('driver', [], 4), 'passenger');
  assert.equal(下个空座('passenger', [], 4), 'left');
  assert.equal(下个空座('left', [], 4), 'rear');
  assert.equal(下个空座('rear', [], 4), 'driver');
  assert.equal(下个空座('driver', ['passenger'], 4), 'left');
  assert.equal(下个空座('driver', ['passenger', 'left', 'rear'], 4), null);
  assert.equal(下个空座('driver', [], 2), 'passenger');
  assert.equal(下个空座('passenger', [], 2), 'driver');
});
