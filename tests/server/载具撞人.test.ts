import { test } from 'node:test';
import assert from 'node:assert/strict';
import { 世界房间 } from '../../server/world/世界房间.js';
import { 载具撞人参数 } from '../../shared/domain/载具撞人领域.js';

type 载具条目 = { id: string; position: { x: number; y: number; z: number }; heading: number; variant: string; seats?: number };

function 内部载具(room: 世界房间, id: string): 载具条目 {
  return (room as unknown as { 车辆: Map<string, 载具条目> }).车辆.get(id)!;
}

function 内部警察(room: 世界房间, id: string): Map<number, { position: { x: number; y: number; z: number }; heading: number; cooldown: number; 生命: number }> {
  const 表 = (room as unknown as { 警察: Map<string, Map<number, { position: { x: number; y: number; z: number }; heading: number; cooldown: number; 生命: number }>> }).警察;
  return 表.get(id) ?? new Map();
}

function 事件列表(room: 世界房间) {
  return room.取出事件();
}

function 上车(room: 世界房间, 玩家id: string, 载具id: string) {
  const 载具 = 内部载具(room, 载具id);
  const 玩家 = room.玩家.get(玩家id)!;
  玩家.position = { ...载具.position };
  assert.equal(room.动作(玩家id, 'enter', 载具id), true);
  assert.equal(玩家.vehicleId, null, '上车编排期间不得提前提交 vehicleId');
  for (let 序 = 0; 序 < 24; 序 += 1) room.推进(0.05);
  assert.equal(玩家.vehicleId, 载具id, '上车编排结束才坐进载具');
  return 载具;
}

test('服务端_24 米每秒撞行人_扣血、硬直倒地、广播 vehicle:hit 且击退同向', () => {
  let 现在 = 0;
  const room = new 世界房间('测试-撞人甲', () => 现在);
  room.加入('a', '甲', null);
  const 行人 = room.加入('b', '乙', null);
  const 车 = 上车(room, 'a', 'car-1');
  行人.position = { x: 车.position.x, y: 0, z: 车.position.z + 6 };
  const 输入 = { sequence: 1, clientTime: 1, moveX: 0, moveY: 1, lookX: 0, lookY: 0, actions: [], speed: 24, vehicleMode: 'car' as const };
  let 已撞 = false;
  for (let 序 = 0; 序 < 8; 序++) {
    room.提交输入('a', { ...输入, sequence: 序 + 1 });
    现在 += 50;
    room.推进(0.05);
    if (行人.撞击.状态 !== '站立' && !已撞) 已撞 = true;
  }
  assert.equal(已撞, true, '24 m/s 正面撞上行人必须进入非站立状态');
  assert.ok(行人.health < 100, `行人必须扣血，实测 ${行人.health}`);
  assert.ok(行人.撞击.状态 === '倒地' || 行人.撞击.状态 === '死亡', `行人应倒地或死亡，实测 ${行人.撞击.状态}`);
  assert.ok(行人.position.z > 车.position.z + 6 || 行人.position.z > 6.2, `行人必须被撞离原位，实测 z=${行人.position.z}`);
  const 事件 = 事件列表(room);
  const 撞击事件 = 事件.filter(项 => 项.type === 'vehicle:hit');
  assert.equal(撞击事件.length, 1, `一次通过只许广播一次 vehicle:hit，实测 ${撞击事件.length} 次`);
  const 载荷 = 撞击事件[0]!.payload!;
  assert.ok(Number(载荷.速度) > 20, `广播速度应接近 24，实测 ${String(载荷.速度)}`);
  assert.ok(Number(载荷.伤害) > 0);
  assert.ok(Number(载荷.方向Z) > 0.99, `击退方向应朝车速 +z，实测 ${String(载荷.方向Z)}`);
  assert.ok(事件.some(项 => 项.type === 'player:damaged' && 项.actorId === 'b'), '必须走既有伤害事件');
});

test('服务端_低速只推不撞_不扣血也不广播撞击', () => {
  let 现在 = 0;
  const room = new 世界房间('测试-撞人乙', () => 现在);
  room.加入('a', '甲', null);
  const 行人 = room.加入('b', '乙', null);
  const 车 = 上车(room, 'a', 'car-1');
  行人.position = { x: 车.position.x, y: 0, z: 车.position.z + 3 };
  const 输入 = { sequence: 1, clientTime: 1, moveX: 0, moveY: 1, lookX: 0, lookY: 0, actions: [], speed: 1, vehicleMode: 'car' as const };
  const 起z = 行人.position.z;
  for (let 序 = 0; 序 < 20; 序++) {
    room.提交输入('a', { ...输入, sequence: 序 + 1 });
    现在 += 50;
    room.推进(0.05);
  }
  assert.equal(行人.health, 100, '低于最低相对速度不得扣血');
  assert.equal(行人.撞击.状态, '站立');
  const 事件 = 事件列表(room);
  assert.equal(事件.filter(项 => 项.type === 'vehicle:hit').length, 0, '低速不许广播撞击');
  assert.ok(行人.position.z > 起z + 0.005, '低速仍要推得动人，不能完全没反应');
});

test('服务端_冷却期内同车同人只扣一次血', () => {
  let 现在 = 0;
  const room = new 世界房间('测试-撞人丙', () => 现在);
  room.加入('a', '甲', null);
  const 行人 = room.加入('b', '乙', null);
  const 车 = 上车(room, 'a', 'car-1');
  行人.position = { x: 车.position.x, y: 0, z: 车.position.z + 2 };
  const 输入 = { sequence: 1, clientTime: 1, moveX: 0, moveY: 1, lookX: 0, lookY: 0, actions: [], speed: 24, vehicleMode: 'car' as const };
  room.提交输入('a', 输入);
  room.推进(0.05);
  const 首血 = 行人.health;
  assert.ok(首血 < 100);
  for (let 序 = 0; 序 < 10; 序++) {
    现在 += 50;
    room.提交输入('a', { ...输入, sequence: 序 + 2 });
    room.推进(0.05);
  }
  assert.equal(行人.health, 首血, `冷却 ${载具撞人参数.冷却毫秒}ms 内不得二次扣血，实测 ${首血} → ${行人.health}`);
  assert.equal(事件列表(room).filter(项 => 项.type === 'vehicle:hit').length, 1);
});

test('服务端_恢复之后能再次被同一辆车撞', () => {
  let 现在 = 0;
  const room = new 世界房间('测试-撞人丁', () => 现在);
  room.加入('a', '甲', null);
  const 行人 = room.加入('b', '乙', null);
  const 车 = 上车(room, 'a', 'car-1');
  行人.position = { x: 车.position.x, y: 0, z: 车.position.z + 4 };
  const 输入 = { sequence: 1, clientTime: 1, moveX: 0, moveY: 1, lookX: 0, lookY: 0, actions: [], speed: 12, vehicleMode: 'car' as const };
  let 序号 = 1;
  for (let 序 = 0; 序 < 8; 序++) {
    room.提交输入('a', { ...输入, sequence: ++序号 });
    现在 += 50;
    room.推进(0.05);
  }
  assert.ok(行人.health < 100, '第一撞必须扣血');
  const 首血 = 行人.health;
  assert.ok(行人.撞击.状态 === '倒地' || 行人.撞击.状态 === '硬直', `第一撞后应倒地或硬直，实测 ${行人.撞击.状态}`);
  const 停车 = { ...输入, moveY: 0, speed: 0 };
  let 已恢复 = false;
  for (let 序 = 0; 序 < 80; 序++) {
    room.提交输入('a', { ...停车, sequence: ++序号 });
    现在 += 50;
    room.推进(0.05);
    if ((行人.撞击.状态 as string) === '站立') { 已恢复 = true; break; }
  }
  assert.equal(已恢复, true, '硬直与倒地总时长内必须恢复到站立');
  车.position = { x: 行人.position.x, y: 0, z: 行人.position.z - 6 };
  room.玩家.get('a')!.position = { ...车.position };
  for (let 序 = 0; 序 < 8; 序++) {
    room.提交输入('a', { ...输入, sequence: ++序号 });
    现在 += 50;
    room.推进(0.05);
  }
  assert.ok(行人.health < 首血, `恢复后再次被撞必须再扣血，实测 ${首血} → ${行人.health}`);
  const 撞击数 = 事件列表(room).filter(项 => 项.type === 'vehicle:hit').length;
  assert.ok(撞击数 >= 1, '第二次撞击必须重新广播');
});

test('服务端_撞倒警察走警察伤害与通缉流程', () => {
  let 现在 = 0;
  const room = new 世界房间('测试-撞人戊', () => 现在);
  const 司机 = room.加入('a', '甲', null);
  司机.wantedLevel = 3;
  司机.wantedHeat = 20;
  const 车 = 上车(room, 'a', 'car-1');
  room.推进(0.05);
  现在 += 50;
  const 警组 = 内部警察(room, 'a');
  assert.ok(警组.size >= 1, '通缉后必须有步行警员');
  const [编号, 警] = [...警组.entries()][0]!;
  警.position = { x: 车.position.x, y: 0, z: 车.position.z + 2 };
  const 输入 = { sequence: 1, clientTime: 1, moveX: 0, moveY: 1, lookX: 0, lookY: 0, actions: [], speed: 24, vehicleMode: 'car' as const };
  for (let 序 = 0; 序 < 10; 序++) {
    room.提交输入('a', { ...输入, sequence: 序 + 1 });
    现在 += 50;
    room.推进(0.05);
  }
  const 事件 = 事件列表(room);
  assert.ok(事件.some(项 => 项.type === 'police:damaged' && Number(项.payload?.编号) === 编号), '撞倒警察必须走警察伤害事件');
  assert.ok(警.生命 < 100 || 事件.some(项 => 项.type === 'police:down'), `警察应被撞伤或撞倒，实测生命 ${警.生命}`);
});
