import { test } from 'node:test';
import assert from 'node:assert/strict';
import { 世界房间 } from '../../server/world/世界房间.js';
import { 船只手感_待校准 } from '../../shared/domain/船只手感.js';

type 车辆表项 = { id: string; kind: 'vehicle'; position: { x: number; y: number; z: number }; heading: number; variant: string; seats: number };
type 房间内部 = { 车辆: Map<string, 车辆表项> };

const 现在起 = 1_700_000_000_000;
const 船位 = { x: -2075, y: -2.2, z: -2986.6 };
const 车位 = { x: 3000, y: 0, z: 3800 };
const 步长毫秒 = 50;

function 放船(room: 世界房间, variant = 'boat') {
  (room as unknown as 房间内部).车辆.set('boat-1', { id: 'boat-1', kind: 'vehicle', position: { ...船位 }, heading: 0, variant, seats: 2 });
}

function 取船位(room: 世界房间) {
  return (room as unknown as 房间内部).车辆.get('boat-1')!.position;
}

function 推进秒(room: 世界房间, 时钟: { 现在: number }, 秒: number) {
  const 步数 = Math.round((秒 * 1000) / 步长毫秒);
  for (let 步 = 0; 步 < 步数; 步++) {
    时钟.现在 += 步长毫秒;
    room.推进(步长毫秒 / 1000);
  }
}

test('载具滑行_船松手后按阻力滑行二十五到三十五米', () => {
  const 时钟 = { 现在: 现在起 };
  const room = new 世界房间('滑行房', () => 时钟.现在);
  放船(room);
  const 甲 = room.加入('a', '甲', null);
  甲.position = { ...船位 };
  assert.equal(room.动作('a', 'enter', 'boat-1', 0), true);
  assert.equal(甲.vehicleId, null, '上车编排期间不得提前提交 vehicleId');
  推进秒(room, 时钟, 1.2);
  assert.equal(甲.vehicleId, 'boat-1', '上车编排结束才坐进载具');
  const 起位 = { ...取船位(room) };
  assert.equal(room.提交输入('a', { sequence: 1, clientTime: 时钟.现在, moveX: -1, moveY: 0, lookX: 0, lookY: 0, actions: [], speed: 船只手感_待校准.最高速度, vehicleMode: 'boat', character: 'lucia' }), true);
  推进秒(room, 时钟, 6);
  const 末位 = 取船位(room);
  const 位移 = Math.hypot(末位.x - 起位.x, 末位.z - 起位.z);
  assert.ok(位移 >= 25 && 位移 <= 35, `船只滑行位移 ${位移.toFixed(2)} 米`);
  推进秒(room, 时钟, 6);
  assert.equal(甲.移动速度, 0, '滑行结束后速度必须归零');
  const 停位 = { ...取船位(room) };
  推进秒(room, 时钟, 5);
  const 后续 = Math.hypot(取船位(room).x - 停位.x, 取船位(room).z - 停位.z);
  assert.ok(后续 < 0.01, `滑行停止后不得继续漂移，实测 ${后续.toFixed(3)} 米`);
});

test('载具滑行_汽车不滑行_断流即停', () => {
  const 时钟 = { 现在: 现在起 };
  const room = new 世界房间('不滑房', () => 时钟.现在);
  放船(room, 'sedan');
  (room as unknown as 房间内部).车辆.get('boat-1')!.position = { ...车位 };
  const 甲 = room.加入('a', '甲', null);
  甲.position = { ...车位 };
  assert.equal(room.动作('a', 'enter', 'boat-1', 0), true);
  推进秒(room, 时钟, 1.2);
  assert.equal(甲.vehicleId, 'boat-1', '上车编排结束才坐进载具');
  const 起位 = { ...取船位(room) };
  assert.equal(room.提交输入('a', { sequence: 1, clientTime: 时钟.现在, moveX: -1, moveY: 0, lookX: 0, lookY: 0, actions: [], speed: 36, vehicleMode: 'car', character: 'lucia' }), true);
  推进秒(room, 时钟, 6);
  const 末位 = 取船位(room);
  const 位移 = Math.hypot(末位.x - 起位.x, 末位.z - 起位.z);
  assert.ok(位移 < 40, `汽车断流后位移 ${位移.toFixed(2)} 米`);
});

test('载具滑行_持续给油时不超过船速上限', () => {
  const 时钟 = { 现在: 现在起 };
  const room = new 世界房间('全速房', () => 时钟.现在);
  放船(room);
  const 甲 = room.加入('a', '甲', null);
  甲.position = { ...船位 };
  assert.equal(room.动作('a', 'enter', 'boat-1', 0), true);
  推进秒(room, 时钟, 1.2);
  assert.equal(甲.vehicleId, 'boat-1', '上车编排结束才坐进载具');
  const 起位 = { ...取船位(room) };
  for (let 序 = 1; 序 <= 120; 序++) {
    room.提交输入('a', { sequence: 序, clientTime: 时钟.现在, moveX: -1, moveY: 0, lookX: 0, lookY: 0, actions: [], speed: 999, vehicleMode: 'boat', character: 'lucia' });
    room.推进(步长毫秒 / 1000);
    时钟.现在 += 步长毫秒;
  }
  const 末位 = 取船位(room);
  const 位移 = Math.hypot(末位.x - 起位.x, 末位.z - 起位.z);
  assert.ok(位移 <= 船只手感_待校准.最高速度 * 6 + 1, `全速六秒位移 ${位移.toFixed(2)} 米`);
  assert.ok(位移 > 90, `全速六秒应接近上限 ${位移.toFixed(2)} 米`);
});
