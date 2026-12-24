import { test } from 'node:test';
import assert from 'node:assert/strict';
import { 解析客户端消息 } from '../../shared/protocol/消息协议.js';
import { 世界房间, 乘车服务表, 乘车车费 } from '../../server/world/世界房间.js';

type 载具条目 = { id: string; position: { x: number; y: number; z: number }; heading: number; variant: string; seats?: number };
function 内部载具(room: 世界房间, id: string): 载具条目 {
  return (room as unknown as { 车辆: Map<string, 载具条目> }).车辆.get(id)!;
}
function 内部载具按变体(room: 世界房间, variant: string): 载具条目 | null {
  for (const 载具 of (room as unknown as { 车辆: Map<string, 载具条目> }).车辆.values()) if (载具.variant === variant) return 载具;
  return null;
}
function 推进编排(room: 世界房间, 毫秒: number): void {
  const 次数 = Math.max(1, Math.ceil(毫秒 / 50));
  for (let 序 = 0; 序 < 次数; 序 += 1) room.推进(0.05);
}

import { 玩家出生点, 导出玩家存档 } from '../../shared/domain/玩家状态.js';
import { 城市边界, 约束世界坐标, 解析目的地, 是水域坐标, 水面高度 } from '../../shared/domain/罪恶都市世界.js';
import { 潜水参数, 水域目的地注册表, 解析水域目的地, 发现注册表 } from '../../shared/domain/潜水领域.js';
import { 场所入口注册表, 解析场所入口 } from '../../shared/domain/场所入口.js';
import { 原生任务表 } from '../../shared/domain/任务数据.js';
import { 室内场所表, 房间中心, 房间旋转, 世界位置转局部 } from '../../shared/domain/室内场所.js';
import { 移动输入过期默认毫秒 } from '../../shared/domain/移动输入参数.js';

function 进入潜水(room: 世界房间, id: string) {
  const 玩家 = room.加入(id, '甲', null);
  玩家.position = { x: -2110, y: -2.2, z: -5600 };
  玩家.本地模式 = 'swim';
  assert.equal(room.动作(id, 'dive:enter'), true);
  const 输入 = { sequence: 1, clientTime: 1, moveX: 0, moveY: 0, lookX: 0, lookY: 0, actions: [], speed: 0, vehicleMode: 'diving' as const, vertical: -1 };
  assert.equal(room.提交输入(id, 输入), true);
  return 玩家;
}

test('出生点_按账号分散且位置随存档恢复', () => {
  const 甲 = new 世界房间().加入('a', '甲', null);
  const 乙 = new 世界房间().加入('b', '乙', null);
  assert.deepEqual(甲.position, 玩家出生点('a'));
  assert.deepEqual(乙.position, 玩家出生点('b'));
  assert.notDeepEqual(甲.position, 乙.position);
  甲.position = { x: 35, y: 0, z: -55 };
  const restored = new 世界房间().加入('a', '甲', 导出玩家存档(甲));
  assert.deepEqual(restored.position, { x: 35, y: 0, z: -55 });
});

test('世界边界_传送白名单和服务端坐标清洗一致', () => {
  const room = new 世界房间();
  const player = room.加入('a', '甲', null);
  player.position = { x: 0, y: 0, z: 0 };
  assert.equal(room.动作('a', 'world:teleport', 'haibin'), true);
  const 目的地 = 解析目的地('haibin');
  assert.deepEqual(room.快照('a').self?.position, { x: 目的地?.x, y: 0, z: 目的地?.z });
  assert.equal(room.动作('a', 'world:teleport', 'empire'), false);
  assert.deepEqual(room.快照('a').self?.position, { x: 目的地?.x, y: 0, z: 目的地?.z });
});

test('场所入口_传送落到门外街面且发事件_未知入口与冷却被拒', () => {
  const room = new 世界房间();
  const 玩家 = room.加入('a', '甲', null);
  玩家.position = { x: 4, y: 0, z: 480 };
  const 入口 = 解析场所入口(场所入口注册表[0]!.id)!;
  assert.ok(入口);
  assert.equal(room.动作('a', 'world:teleport', 入口.id), true);
  assert.deepEqual(room.快照('a').self?.position, { x: 入口.x, y: 0, z: 入口.z });
  assert.equal(room.快照('a').self?.heading, 入口.heading);
  assert.ok(room.取出事件('a').some(event => event.type === 'world:teleported' && (event.payload?.position as { x?: number } | undefined)?.x === 入口.x));
  assert.equal(room.动作('a', 'world:teleport', '场所入口:不存在的场所'), false);
  assert.deepEqual(玩家.position, { x: 入口.x, y: 0, z: 入口.z });
  assert.equal(room.动作('a', 'world:teleport', 入口.id), false);
});

test('场所入口_室内状态下传送照常生效且室内标记随位置重新推导', () => {
  const room = new 世界房间();
  const 玩家 = room.加入('a', '甲', null);
  const 场所 = 室内场所表['shang-dian-bianli'];
  玩家.position = { ...入门位置(场所) };
  assert.equal(room.提交输入('a', 基础输入(1, { 室内: 造室内(场所, 0, -4) })), true);
  assert.equal(玩家.室内?.场所, 场所.id, '走进房间后服务端必须自己认出在室内');
  const 入口 = 解析场所入口(场所入口注册表[0]!.id)!;
  assert.equal(room.动作('a', 'world:teleport', 入口.id), true);
  assert.deepEqual({ x: 玩家.position.x, z: 玩家.position.z }, { x: 入口.x, z: 入口.z });
  assert.equal(玩家.室内, null, '传送到街面后室内标记必须由几何推导清空，而不是被局部坐标留下');
});

test('角色动作_服务端计算并广播且客户端不能伪造载具驾驶', () => {
  const room = new 世界房间();
  room.加入('a', '甲', null);
  room.加入('b', '乙', null);
  const input = { sequence: 1, clientTime: 1, moveX: 1, moveY: 0, lookX: 0, lookY: 0, actions: ['vehicleDrive'], speed: 8, vehicleMode: 'car' as const };
  assert.equal(room.提交输入('a', input), true);
  assert.equal(room.快照('b').players.find(player => player.id === 'a')?.action, 'sprint');
  room.玩家.get('a')!.vehicleId = 'car-1';
  assert.equal(room.提交输入('a', { ...input, sequence: 2, actions: [] }), true);
  assert.equal(room.快照('b').players.find(player => player.id === 'a')?.action, 'vehicleDrive');
});

test('移动模式_无载具时按步行权威推进且步态不信任客户端速度', () => {
  const room = new 世界房间();
  const player = room.加入('a', '甲', null);
  player.position = { x: 0, y: 0, z: 0 };
  const input = { sequence: 1, clientTime: 1, moveX: 1, moveY: 0, lookX: 0, lookY: 0, actions: [], speed: 52, vehicleMode: 'helicopter' as const };
  assert.equal(room.提交输入('a', input), true);
  assert.equal(room.快照('a').players[0]?.action, 'sprint');
  room.推进(0.05);
  assert.ok(Math.abs(player.position.x - 0.3) < 1e-9, `客户端声称 52 也只能按冲刺档 6 移动，实际 ${player.position.x}`);
  assert.equal(player.本地模式, 'person');
  assert.equal(room.快照('a').players[0]?.action, 'sprint');
});

test('车辆命令_越界时服务端实体保持共享城市边界', () => {
  const room = new 世界房间();
  const player = room.加入('a', '甲', null);
  player.position = { ...内部载具(room, 'car-1').position };
  assert.equal(room.动作('a', 'enter', 'car-1'), true);
  assert.equal(player.vehicleId, null, '上车编排期间不得提前提交 vehicleId');
  推进编排(room, 1200);
  assert.equal(player.vehicleId, 'car-1', '上车编排结束才坐进载具');
  for (let index = 0; index < 50; index++) assert.equal(room.动作('a', 'move', 'forward'), true);
  const 车辆 = 内部载具(room, 'car-1');
  assert.ok(车辆 && 车辆.position.z <= 城市边界.最大Z);
  assert.deepEqual(room.快照('a').self?.position, 车辆?.position);
});

test('快艇_服务端限速且保持水域并支持双座', () => {
  const room = new 世界房间();
  const 甲 = room.加入('a', '甲', null);
  const 乙 = room.加入('b', '乙', null);
  const 船 = 内部载具(room, 'boat-1');
  assert.ok(船 && 是水域坐标({ x: 船.position.x, y: 水面高度, z: 船.position.z }));
  甲.position = { ...船.position };
  乙.position = { ...船.position };
  assert.equal(room.动作('a', 'enter', 'boat-1'), true);
  推进编排(room, 1200);
  assert.equal(甲.vehicleId, 'boat-1', '上车编排结束才坐进载具');
  assert.equal(room.动作('b', 'enter', 'boat-1'), true, '不指定座位时自动找空座落副驾');
  推进编排(room, 1200);
  assert.equal(room.玩家.get('b')?.vehicleSeat, 'passenger', '快艇只有两个座位，第二人自动落副驾');
  推进编排(room, 1200);
  assert.equal(乙.vehicleId, 'boat-1', '上车编排结束才坐进载具');
  assert.equal(乙.vehicleSeat, 'passenger');
  const input = { sequence: 1, clientTime: 1, moveX: 1, moveY: 0, lookX: 0, lookY: 0, actions: [], speed: 52, vehicleMode: 'boat' as const };
  assert.equal(room.提交输入('a', input), true);
  assert.equal(room.提交输入('b', { ...input, sequence: 1, speed: 0 }), true);
  room.推进(0.05);
  const 后船 = 内部载具(room, 'boat-1');
  assert.ok(后船 && 是水域坐标({ x: 后船.position.x, y: 水面高度, z: 后船.position.z }));
  assert.ok(Math.abs(后船.position.x - 船.position.x) <= 0.900001);
  assert.equal(room.快照('a').players.find(player => player.id === 'b')?.action, 'vehiclePassenger');
});

test('快艇_非法驾驶模式被拒绝且乘客输入不驱动船', () => {
  const room = new 世界房间();
  const 甲 = room.加入('a', '甲', null);
  const 乙 = room.加入('b', '乙', null);
  const 船 = 内部载具(room, 'boat-1')!;
  const 起点x = 船.position.x;
  甲.position = { ...船.position };
  乙.position = { ...船.position };
  assert.equal(room.动作('a', 'enter', 'boat-1'), true);
  推进编排(room, 1200);
  assert.equal(甲.vehicleId, 'boat-1', '上车编排结束才坐进载具');
  assert.equal(room.动作('b', 'enter', 'boat-1', 1), true);
  推进编排(room, 1200);
  assert.equal(乙.vehicleId, 'boat-1', '上车编排结束才坐进载具');
  assert.equal(乙.vehicleSeat, 'passenger');
  const input = { sequence: 1, clientTime: 1, moveX: 1, moveY: 0, lookX: 0, lookY: 0, actions: [], speed: 18, vehicleMode: 'boat' as const };
  assert.equal(room.提交输入('a', { ...input, vehicleMode: 'person' }), false);
  assert.equal(room.提交输入('a', input), true);
  assert.equal(room.提交输入('b', { ...input, vehicleMode: 'person', speed: 0 }), true);
  room.推进(0.05);
  const 后船 = 内部载具(room, 'boat-1')!;
  assert.ok(Math.abs(后船.position.x - 起点x - 0.9) < 1e-6);
});

test('水上离船_进入游泳且保持水面高度', () => {
  const room = new 世界房间();
  const 玩家 = room.加入('a', '甲', { weapons: { pistol: { magazine: 12, reserve: 12 } }, currentWeapon: 'pistol' });
  const 船 = 内部载具(room, 'boat-1')!;
  玩家.position = { ...船.position };
  assert.equal(room.动作('a', 'enter', 'boat-1'), true);
  推进编排(room, 1200);
  assert.equal(玩家.vehicleId, 'boat-1', '上车编排结束才坐进载具');
  assert.equal(room.动作('a', 'exit'), true);
  assert.equal(玩家.vehicleId, 'boat-1', '下车编排期间仍留在船上');
  推进编排(room, 1200);
  assert.equal(玩家.vehicleId, null, '下车编排结束才提交 vehicleId=null');
  assert.equal(room.快照('a').self?.本地模式, 'swim');
  assert.equal(玩家.position.y, -2.2);
  assert.equal(room.提交输入('a', { sequence: 1, clientTime: 1, moveX: 1, moveY: 0, lookX: 0, lookY: 0, actions: ['swim'], speed: 1.5, vehicleMode: 'swim' }), true);
  room.推进(0.05);
  assert.equal(玩家.position.y, -2.2);
});

test('直升机_服务端校验驾驶模式并限制升限和降落', () => {
  const room = new 世界房间();
  const 玩家 = room.加入('a', '甲', { weapons: { pistol: { magazine: 12, reserve: 12 } }, currentWeapon: 'pistol' });
  const 飞机 = 内部载具(room, 'heli-1')!;
  玩家.position = { ...飞机.position };
  assert.equal(room.动作('a', 'enter', 'heli-1'), true);
  推进编排(room, 1200);
  assert.equal(玩家.vehicleId, 'heli-1', '上车编排结束才坐进载具');
  const input = { sequence: 1, clientTime: 1, moveX: 0, moveY: 0, lookX: 0, lookY: 0, actions: [], speed: 52, vehicleMode: 'helicopter' as const, vertical: 1 };
  assert.equal(room.提交输入('a', { ...input, vehicleMode: 'car' }), false);
  assert.equal(room.提交输入('a', input), true);
  room.推进(0.05);
  assert.ok(玩家.position.y > 0 && 玩家.position.y <= 0.8);
  for (let index = 0; index < 100; index++) {
    room.提交输入('a', { ...input, sequence: index + 2 });
    room.推进(0.05);
  }
  assert.ok(玩家.position.y <= 380);
});

test('跳伞_仅直升机高空可开启且落地恢复步行', () => {
  const room = new 世界房间();
  const 玩家 = room.加入('a', '甲', { weapons: { pistol: { magazine: 12, reserve: 12 } }, currentWeapon: 'pistol' });
  const 飞机 = 内部载具(room, 'heli-1')!;
  玩家.position = { ...飞机.position };
  assert.equal(room.动作('a', 'enter', 'heli-1'), true);
  推进编排(room, 1200);
  assert.equal(玩家.vehicleId, 'heli-1', '上车编排结束才坐进载具');
  room.提交输入('a', { sequence: 1, clientTime: 1, moveX: 0, moveY: 0, lookX: 0, lookY: 0, actions: [], speed: 0, vehicleMode: 'helicopter', vertical: 1 });
  assert.equal(room.动作('a', 'vehicle:parachute'), false);
  for (let index = 0; index < 60; index++) {
    room.提交输入('a', { sequence: index + 2, clientTime: 1, moveX: 0, moveY: 0, lookX: 0, lookY: 0, actions: [], speed: 0, vehicleMode: 'helicopter', vertical: 1 });
    room.推进(0.05);
  }
  room.推进(0.05);
  assert.equal(room.动作('a', 'vehicle:parachute'), true);
  assert.equal(room.快照('a').self?.本地模式, 'parachute');
  for (let index = 0; index < 300; index++) room.推进(0.05);
  assert.equal(room.快照('a').self?.本地模式, 'person');
  assert.equal(玩家.position.y, 0);
});

test('飞行修正_松杆归零且四十米边界可开伞', () => {
  const room = new 世界房间();
  const 玩家 = room.加入('a', '甲', null);
  const 飞机 = 内部载具(room, 'heli-1')!;
  玩家.position = { ...飞机.position };
  assert.equal(room.动作('a', 'enter', 'heli-1'), true);
  assert.equal(玩家.vehicleId, null, '上车编排期间不得提前提交 vehicleId');
  推进编排(room, 1200);
  assert.equal(玩家.vehicleId, 'heli-1', '上车编排结束才坐进载具');
  assert.equal(玩家.本地模式, 'helicopter');
  const input = { sequence: 1, clientTime: 1, moveX: 0, moveY: 0, lookX: 0, lookY: 0, actions: [], speed: 0, vehicleMode: 'helicopter' as const, vertical: 1 };
  assert.equal(room.提交输入('a', input), true);
  room.推进(0.05);
  assert.ok(玩家.垂直速度! > 0);
  assert.equal(room.提交输入('a', { ...input, sequence: 2, vertical: undefined }), true);
  assert.equal(玩家.垂直输入, 0);
  room.推进(0.05);
  assert.equal(玩家.垂直速度, 0);
  const 实体表 = (room as unknown as { 车辆: Map<string, { position: { x: number; y: number; z: number } }> }).车辆;
  实体表.get('heli-1')!.position.y = 40.01;
  玩家.position.y = 40.01;
  assert.equal(room.动作('a', 'vehicle:parachute'), true);
});

test('自行车_上车即进入骑行模式且缺模式输入拒绝', () => {
  const room = new 世界房间();
  const 玩家 = room.加入('a', '甲', null);
  const 自行车 = 内部载具(room, 'bike-1')!;
  玩家.position = { ...自行车.position };
  assert.equal(room.动作('a', 'enter', 'bike-1'), true);
  assert.equal(玩家.vehicleId, null, '上车编排期间不得提前提交 vehicleId');
  推进编排(room, 1200);
  assert.equal(玩家.vehicleId, 'bike-1', '上车编排结束才坐进载具');
  assert.equal(玩家.本地模式, 'cyclist');
  assert.equal(room.提交输入('a', { sequence: 1, clientTime: 1, moveX: 0, moveY: 0, lookX: 0, lookY: 0, actions: [], speed: 0 }), false);
});

test('跳伞_断线重连保留空中状态且落地后清除', () => {
  const room = new 世界房间();
  const 玩家 = room.加入('a', '甲', null);
  const 飞机 = 内部载具(room, 'heli-1')!;
  玩家.position = { ...飞机.position };
  room.动作('a', 'enter', 'heli-1');
  assert.equal(玩家.vehicleId, null, '上车编排期间不得提前提交 vehicleId');
  推进编排(room, 1200);
  assert.equal(玩家.vehicleId, 'heli-1', '上车编排结束才坐进载具');
  room.提交输入('a', { sequence: 1, clientTime: 1, moveX: 0, moveY: 0, lookX: 0, lookY: 0, actions: [], speed: 0, vehicleMode: 'helicopter' });
  const 实体表 = (room as unknown as { 车辆: Map<string, { position: { x: number; y: number; z: number } }> }).车辆;
  实体表.get('heli-1')!.position.y = 50;
  玩家.position.y = 50;
  assert.equal(room.动作('a', 'vehicle:parachute'), true);
  const 存档 = room.存档('a');
  room.离开('a');
  const 重连 = room.加入('a', '甲', 存档);
  assert.equal(重连.本地模式, 'parachute');
  for (let index = 0; index < 300; index++) room.推进(0.05);
  assert.equal(重连.本地模式, 'person');
  assert.equal(重连.垂直速度, 0);
});

test('存档_位置超出城市边界_读档后约束到共享边界', () => {
  const room = new 世界房间();
  const player = room.加入('a', '甲', null);
  player.position = { x: 99999, y: -3, z: -99999 };
  const save = room.存档('a');
  assert.ok(save?.位置 && save.位置.x > 90000 && save.位置.z < -90000);
  const restored = new 世界房间().加入('a', '甲', save);
  assert.deepEqual(restored.position, 约束世界坐标(save?.位置));
});;

test('房间_同一车辆不能两人同时占用', () => {
  const room = new 世界房间();
  room.加入('a', '甲', null);
  room.加入('b', '乙', null);
  for (const player of room.玩家.values()) player.position = { ...内部载具(room, 'car-1').position };
  assert.equal(room.动作('a', 'enter', 'car-1'), true);
  推进编排(room, 1200);
  assert.equal(room.玩家.get('a')?.vehicleId, 'car-1', '上车编排结束才坐进载具');
  assert.equal(room.动作('b', 'enter', 'car-1'), true, '不指定座位时自动找空座');
  assert.equal(room.玩家.get('b')?.vehicleId, null, '上车编排期间不得提前提交 vehicleId');
  推进编排(room, 1200);
  assert.equal(room.玩家.get('b')?.vehicleId, 'car-1', '上车编排结束才坐进载具');
  assert.equal(room.快照('b').players.find(player => player.id === 'b')?.vehicleSeat, 'passenger');
  assert.equal(room.动作('b', 'enter', 'car-1', 0), false, '驾驶座已有人，再请求驾驶座必被拒');
});

test('房间_重复输入被拒绝_移动动作不重复执行', () => {
  const room = new 世界房间();
  room.加入('a', '甲', null);
  room.玩家.get('a')!.position = { x: 0, y: 0, z: 0 };
  const input = { sequence: 1, clientTime: 1, moveX: 1, moveY: 0, lookX: 0, lookY: 0, actions: [] };
  assert.equal(room.提交输入('a', input), true);
  assert.equal(room.提交输入('a', input), false);
  assert.equal(room.动作('a', 'move', 'right'), true);
  room.推进(0.05);
  assert.ok(Math.abs((room.快照().players[0]?.position.x ?? 0) - 0.275) < 1e-9);
});

test('协议_非法输入被拒绝', () => {
  assert.equal(解析客户端消息('{'), null);
  assert.equal(解析客户端消息(JSON.stringify({ type: 'input', sequence: 0, clientTime: 0, moveX: 0, moveY: 0, lookX: 0, lookY: 0, actions: [] })), null);
  assert.equal(解析客户端消息(JSON.stringify({ type: 'input', sequence: 1, clientTime: 0, moveX: 99, moveY: 0, lookX: 0, lookY: 0, actions: [] })), null);
});

test('战斗_开火由服务端增加通缉和犯罪档案', () => {
  const room = new 世界房间();
  const player = room.加入('a', '甲', { cash: 500, weapons: { pistol: { magazine: 12, reserve: 12 } }, currentWeapon: 'pistol' });
  assert.equal(room.动作('a', 'fire', false), true);
  assert.equal(player.wantedLevel, 1);
  assert.equal(player.crimeRecord.shot_fired, 1);
  const 重连 = new 世界房间().加入('a', '甲', room.存档('a'));
  assert.equal(重连.crimeRecord.shot_fired, 1);
});

test('战斗_命中由服务端距离和方向判定且死亡拒绝操作', () => {
  let 现在 = 1_700_000_000_000;
  const room = new 世界房间('leonida-1', () => 现在, () => 0);
  const 甲 = room.加入('a', '甲', { weapons: { pistol: { magazine: 12, reserve: 12 } }, currentWeapon: 'pistol' });
  const 乙 = room.加入('b', '乙', null);
  甲.position = { x: 0, y: 0, z: 0 };
  乙.position = { x: 0, y: 0, z: 10 };
  甲.heading = 0;
  assert.equal(room.射击('a'), true);
  assert.equal(乙.health, 75);
  assert.equal(room.射击('a'), false);
  乙.health = 20;
  现在 += 400;
  assert.equal(room.射击('a'), true);
  assert.equal(乙.alive, false);
  assert.equal(room.动作('b', 'mission:accept'), false);
  assert.equal(room.动作('b', 'respawn'), true);
  assert.equal(乙.alive, true);
  assert.equal(乙.health, 100);
});

test('通缉_近距离警察抓捕且客户端不能自行清除', () => {
  const room = new 世界房间();
  const 玩家 = room.加入('a', '甲', { weapons: { pistol: { magazine: 12, reserve: 12 } }, currentWeapon: 'pistol' });
  玩家.wantedLevel = 3;
  玩家.wantedHeat = 50;
  玩家.position = { x: 0, y: 0, z: 0 };
  玩家.health = 10;
  玩家.wantedLevel = 6;
  玩家.wantedHeat = 100;
   (room as unknown as { 通缉: Map<string, { state: string; searchCenter: unknown; searchRadius: number }> }).通缉.get('a')!.searchCenter = { ...玩家.position };
   (room as unknown as { 通缉: Map<string, { state: string; searchRadius: number }> }).通缉.get('a')!.searchRadius = 100;
   (room as unknown as { 通缉: Map<string, { state: string }> }).通缉.get('a')!.state = 'searching';
  room.动作('a', 'fire', false);
  for (let index = 0; index < 600; index++) room.推进(0.05);
  assert.equal(room.快照('a').self?.alive, false);
  assert.equal(room.动作('a', 'respawn'), true);
  assert.equal(玩家.wantedLevel, 0);
});

test('警察_通缉后被逮捕只扣口袋现金不判死亡', () => {
  const room = new 世界房间();
  const 玩家 = room.加入('a', '甲', { cash: 500, weapons: { pistol: { magazine: 12, reserve: 12 } }, currentWeapon: 'pistol' });
  assert.equal(room.动作('a', 'fire', false), true);
  room.推进(0.05);
  assert.ok(room.快照('a').entities.some(entity => entity.kind === 'ped' && entity.variant === 'police'));
  for (let index = 0; index < 1000; index++) room.推进(0.05);
  assert.equal(玩家.alive, true);
  assert.equal(玩家.cash, 0);
  assert.equal(room.存档('a')?.cash, 0);
  assert.equal(玩家.wantedLevel, 0);
});

test('战斗_无目标声明时按服务端朝向选择最近命中', () => {
  const room = new 世界房间('最近命中房', () => 1_700_000_000_000, () => 0);
  const 甲 = room.加入('a', '甲', { weapons: { pistol: { magazine: 12, reserve: 12 } }, currentWeapon: 'pistol' });
  const 乙 = room.加入('b', '乙', null);
  const 丙 = room.加入('c', '丙', null);
  甲.position = { x: 0, y: 0, z: 0 };
  乙.position = { x: 0, y: 0, z: 8 };
  丙.position = { x: 30, y: 0, z: 0 };
  甲.heading = 0;
  assert.equal(room.射击('a'), true);
  assert.equal(乙.health, 75);
  assert.equal(丙.health, 100);
});

test('武器轮盘_只循环已拥有武器且拒绝越界步进', () => {
  const room = new 世界房间();
  const 玩家 = room.加入('a', '甲', { weapons: { pistol: { magazine: 12, reserve: 12 }, rifle: { magazine: 30, reserve: 30 } }, currentWeapon: 'pistol' });
  assert.equal(room.动作('a', 'weapon:cycle', 1), true);
  assert.equal(玩家.weapon, 'rifle');
  assert.equal(room.动作('a', 'weapon:cycle', 1), true);
  assert.equal(玩家.weapon, 'fists');
  assert.equal(room.动作('a', 'weapon:cycle', 99), false);
});

test('潜水_从游泳进入下潜并可上浮回到水面', () => {
  const room = new 世界房间();
  const 玩家 = room.加入('a', '甲', null);
  玩家.position = { x: -2110, y: -2.2, z: -5600 };
  玩家.本地模式 = 'swim';
  assert.equal(room.动作('a', 'dive:enter'), true);
  assert.equal(room.快照('a').self?.本地模式, 'diving');
  assert.equal(玩家.position.y, -4.8);
  assert.equal(room.提交输入('a', { sequence: 1, clientTime: 1, moveX: 0, moveY: 0, lookX: 0, lookY: 0, actions: [], speed: 2, vehicleMode: 'diving', vertical: -1 }), true);
  room.推进(0.05);
  const 第一次高度 = 玩家.position.y;
  assert.ok(第一次高度 < 玩家.position.y + Number.EPSILON ? false : true);
  assert.ok(第一次高度 < -4.8);
  assert.ok(Math.abs(第一次高度 - (-4.8 - 潜水参数.下潜速度 * 0.05)) < 1e-9);
  assert.equal(room.快照('a').self?.氧气, 潜水参数.最大氧气 - 潜水参数.氧气消耗每秒 * 0.05);
  room.推进(0.05);
  const 第二次高度 = 玩家.position.y;
  assert.ok(第二次高度 < 第一次高度);
  assert.ok(Math.abs(第二次高度 - 第一次高度 + 潜水参数.下潜速度 * 0.05) < 1e-9);
  assert.equal(room.动作('a', 'dive:exit'), true);
  assert.equal(room.快照('a').self?.本地模式, 'swim');
  assert.equal(玩家.position.y, -2.2);
});

test('潜水_氧气耗尽自动离队水面并广播事件', () => {
  const room = new 世界房间();
  const 玩家 = 进入潜水(room, 'a');
  room.取出事件('a');
  for (let index = 0; index < 60; index++) room.推进(1);
  assert.equal(玩家.氧气, 0);
  assert.equal(玩家.本地模式, 'swim');
  assert.equal(玩家.position.y, -2.2);
  assert.equal(玩家.垂直输入, 0);
  assert.equal(玩家.alive, true);
  const 事件 = room.取出事件('a');
  assert.ok(事件.some(event => event.type === 'dive:surfaced' && event.actorId === 'a' && event.payload?.reason === 'oxygen'));
  assert.equal(room.存档('a')?.本地模式, undefined);
  assert.equal(room.存档('a')?.氧气, 潜水参数.最大氧气);
});

test('潜水_模式切换和通用下车统一清理潜水状态', () => {
  const room = new 世界房间();
  const 传送玩家 = 进入潜水(room, 'a');
  assert.equal(room.动作('a', 'world:teleport', 'haibin'), true);
  assert.equal(传送玩家.本地模式, 'person');
  assert.equal(传送玩家.氧气, 潜水参数.最大氧气);
  assert.equal(传送玩家.垂直输入, 0);
  const 上车玩家 = 进入潜水(room, 'b');
  const 船 = 内部载具(room, 'boat-1')!;
  上车玩家.position = { ...船.position };
  assert.equal(room.动作('b', 'enter', 'boat-1'), true);
  assert.equal(上车玩家.vehicleId, null, '上车编排期间不得提前提交 vehicleId');
  推进编排(room, 1200);
  assert.equal(上车玩家.vehicleId, 'boat-1', '上车编排结束才坐进载具');
  assert.equal(上车玩家.本地模式, 'boat');
  assert.equal(上车玩家.氧气, 潜水参数.最大氧气);
  const 下车玩家 = 进入潜水(room, 'c');
  assert.equal(room.动作('c', 'exit'), true);
  assert.equal(下车玩家.本地模式, 'swim');
  assert.equal(下车玩家.position.y, -2.2);
  assert.equal(下车玩家.氧气, 潜水参数.最大氧气);
});

test('潜水_死亡清理模式氧气并重连不漂移', () => {
  const room = new 世界房间();
  const 玩家 = 进入潜水(room, 'a');
  const 原位置 = { ...玩家.position };
  const 原现金 = 玩家.cash;
  玩家.health = 1;
  room.射击('a');
  assert.equal(玩家.alive, true);
  (room as unknown as { 死亡(id: string, 原因: 'player'): void }).死亡('a', 'player');
  assert.equal(玩家.alive, false);
  assert.equal(玩家.本地模式, 'swim');
  assert.equal(玩家.position.y, -2.2);
  assert.equal(玩家.氧气, 潜水参数.最大氧气);
  assert.equal(玩家.垂直输入, 0);
  const 落库档 = room.存档('a');
  room.离开('a');
  const 重连 = room.加入('a', '甲', 落库档);
  assert.deepEqual(重连.position, { x: 原位置.x, y: -2.2, z: 原位置.z });
  assert.equal(重连.本地模式, 'person');
  assert.equal(重连.氧气, 潜水参数.最大氧气);
  assert.equal(重连.cash, 原现金);
});

test('潜水_快照包含发现和公开潜水模式_奖励只入账一次', () => {
  const room = new 世界房间();
  const 玩家 = room.加入('a', '甲', null);
  const 点 = { x: 发现注册表[0].x, y: 发现注册表[0].y, z: 发现注册表[0].z };
  玩家.position = { ...点 };
  玩家.本地模式 = 'swim';
  assert.equal(room.动作('a', 'dive:enter'), true);
  玩家.position = { ...点 };
  const 原现金 = 玩家.cash;
  assert.equal(room.动作('a', 'dive:discover', '水下发现-01'), true);
  assert.equal(玩家.cash, 原现金 + 潜水参数.发现奖励);
  assert.equal(room.动作('a', 'dive:discover', '水下发现-01'), false);
  assert.equal(玩家.cash, 原现金 + 潜水参数.发现奖励);
  const 快照 = room.快照('a');
  assert.deepEqual(快照.self?.水下发现, ['水下发现-01']);
  assert.equal(快照.players.find(player => player.id === 'a')?.本地模式, 'diving');
});

test('潜水发现_仅登记服务端附近点位并去重', () => {
  const room = new 世界房间();
  const 玩家 = room.加入('a', '甲', null);
  const 点 = { x: 发现注册表[0].x, y: 发现注册表[0].y, z: 发现注册表[0].z };
  玩家.position = { ...点 };
  玩家.本地模式 = 'swim';
  assert.equal(room.动作('a', 'dive:enter'), true);
  玩家.position = { ...点 };
  assert.equal(room.动作('a', 'dive:discover', '水下发现-01'), true);
  assert.equal(room.动作('a', 'dive:discover', '水下发现-01'), false);
  assert.deepEqual(room.存档('a')?.水下发现, ['水下发现-01']);
  const restored = new 世界房间().加入('a', '甲', room.存档('a'));
  assert.deepEqual(restored.水下发现, ['水下发现-01']);
});

test('潜水_岸边可下水且内陆拒绝', () => {
  const room = new 世界房间();
  const 岸边 = room.加入('a', '甲', null);
  岸边.position = 约束世界坐标({ x: 999999, y: 0, z: -1204.3 });
  岸边.本地模式 = 'person';
  assert.equal(room.动作('a', 'dive:enter'), true);
  assert.equal(岸边.本地模式, 'diving');
  assert.ok(岸边.position.y < -2.2);
  const 内陆 = room.加入('b', '乙', null);
  const 市中心 = 解析目的地('shizhongxin')!;
  内陆.position = { x: 市中心.x, y: 0, z: 市中心.z };
  内陆.本地模式 = 'person';
  assert.equal(room.动作('b', 'dive:enter'), false);
  assert.equal(内陆.本地模式, 'person');
});

test('房间_容量为32_第33位加入被拒绝', () => {
  const room = new 世界房间();
  for (let index = 0; index < 32; index++) room.加入(`p${index}`, `玩家${index}`, null);
  assert.throws(() => room.加入('overflow', '溢出', null), /ROOM_FULL/);
  assert.equal(room.玩家.size, 32);
});

test('房间_最后连接离开释放成员_会话十分钟内可恢复', () => {
  const room = new 世界房间();
  room.加入('a', '甲', null, 'session-a');
  room.玩家.get('a')!.position = { x: 0, y: 0, z: 0 };
  room.动作('a', 'enter', 'car-1');
  room.离开('a');
  assert.equal(room.玩家.has('a'), false);
  assert.equal(room.有会话('session-a', 'a'), true);
  assert.equal(room.有会话('session-a', 'b'), false);
  room.加入('a', '甲', room.存档('a'), 'session-b');
  assert.equal(room.快照('a').players.length, 1);
});

test('房间_离开释放车辆_另一玩家可进入', () => {
  const room = new 世界房间();
  room.加入('a', '甲', null);
  room.加入('b', '乙', null);
  for (const player of room.玩家.values()) player.position = { ...内部载具(room, 'car-1').position };
  room.动作('a', 'enter', 'car-1');
  推进编排(room, 1200);
  assert.equal(room.玩家.get('a')?.vehicleId, 'car-1', '上车编排结束才坐进载具');
  room.离开('a');
  assert.equal(room.动作('b', 'enter', 'car-1'), true);
});

test('房间_赌局重复roundId不重复扣注_不同局正常结算', () => {
  const save = { version: 1 as const, cash: 1000, casinoChips: 1000, bank: 0, health: 100, armor: 0, wantedLevel: 0, wantedHeat: 0, weapons: {}, currentWeapon: 'fists' as const, missionProgress: {}, character: 'lucia' as const };
  const room = new 世界房间();
  room.加入('a', '甲', save);
  room.玩家.get('a')!.position = { x: 4, y: 0, z: 480 };
  assert.equal(room.动作('a', 'casino:play', 'blackjack', 100, 'round-a'), true);
  const balance = room.存档('a')?.casinoChips;
  const events = room.取出事件('a').filter(event => event.type === 'casino:result');
  assert.equal(events.length, 1);
  assert.equal(events[0]?.payload?.roundId, 'round-a');
  assert.equal(room.动作('a', 'casino:play', 'blackjack', 100, 'round-a'), false);
  assert.equal(room.存档('a')?.casinoChips, balance);
  assert.equal(room.动作('a', 'casino:play', 'blackjack', 100, 'round-b'), true);
  assert.notEqual(room.存档('a')?.casinoChips, balance);
});

test('房间_赌局非法roundId拒绝且无轮次标识兼容旧客户端', () => {
  const room = new 世界房间();
  const save = { version: 1 as const, cash: 1000, casinoChips: 1000, bank: 0, health: 100, armor: 0, wantedLevel: 0, wantedHeat: 0, weapons: {}, currentWeapon: 'fists' as const, missionProgress: {}, character: 'lucia' as const };
  room.加入('a', '甲', save);
  room.玩家.get('a')!.position = { x: 4, y: 0, z: 480 };
  assert.equal(room.动作('a', 'casino:play', 'blackjack', 100, ''), false);
  assert.equal(room.动作('a', 'casino:play', 'blackjack', 100, 'x'.repeat(129)), false);
  assert.equal(room.动作('a', 'casino:play', 'blackjack', 100), true);
  assert.equal(room.动作('a', 'casino:play', 'blackjack', 100), true);
});

function 西岸(z: number): number {
  return 约束世界坐标({ x: 城市边界.最小X, y: 0, z }).x;
}

function 走路输入(序号: number, moveX: number, moveY: number) {
  return { sequence: 序号, clientTime: 序号, moveX, moveY, lookX: 0, lookY: 0, actions: [], speed: 1.5, vehicleMode: 'person' as const };
}

test('水域_从陆地走向岸边自动进入游泳且不越过水面', () => {
  const room = new 世界房间();
  const 玩家 = room.加入('a', '甲', null);
  const z = -2986.6;
  const 陆地x = 西岸(z);
  玩家.position = { x: 陆地x + 6, y: 0, z };
  let 序号 = 0;
  for (let 次 = 0; 次 < 200 && 玩家.本地模式 === 'person'; 次++) {
    序号 += 1;
    assert.equal(room.提交输入('a', 走路输入(序号, -1, 0)), true);
    room.推进(0.05);
  }
  assert.equal(玩家.本地模式, 'swim');
  assert.equal(玩家.position.y, 水面高度);
  assert.equal(是水域坐标(玩家.position), true);
  const 事件 = room.取出事件('a').filter(event => event.type === 'swim:entered');
  assert.equal(事件.length, 1);
  assert.deepEqual(事件[0]?.payload?.position, { x: 玩家.position.x, y: 水面高度, z: 玩家.position.z });
  序号 += 1;
  room.提交输入('a', { ...走路输入(序号, 1, 0), vehicleMode: 'swim', speed: 3.5 });
  room.推进(0.05);
  assert.equal(玩家.本地模式, 'swim');
  assert.equal(玩家.移动速度, 3.5);
});

test('水域_载具向西被陆地边界挡住不进入水面', () => {
  const room = new 世界房间();
  const 玩家 = room.加入('a', '甲', null);
  const z = -2986.6;
  const 陆地x = 西岸(z);
  const 车 = (room as unknown as { 车辆: Map<string, { position: { x: number; y: number; z: number } }> }).车辆.get('car-1')!;
  车.position = { x: 陆地x + 6, y: 0, z };
  玩家.position = { ...车.position };
  assert.equal(room.动作('a', 'enter', 'car-1'), true);
  assert.equal(玩家.vehicleId, null, '上车编排期间不得提前提交 vehicleId');
  推进编排(room, 1200);
  assert.equal(玩家.vehicleId, 'car-1', '上车编排结束才坐进载具');
  assert.equal(玩家.本地模式, 'car');
  let 序号 = 0;
  for (let 次 = 0; 次 < 40; 次++) {
    序号 += 1;
    room.提交输入('a', { sequence: 序号, clientTime: 序号, moveX: -1, moveY: 0, lookX: 0, lookY: 0, actions: [], speed: 20, vehicleMode: 'car' });
    room.推进(0.05);
  }
  assert.equal(玩家.本地模式, 'car');
  assert.equal(是水域坐标(车.position), false);
  assert.ok(车.position.x >= 陆地x - 0.001, `车停在 ${车.position.x}，陆地边界 ${陆地x}`);
  assert.equal(room.取出事件('a').filter(event => event.type === 'swim:entered').length, 0);
});

test('水域_传送到派生水面落点直接进入游泳态', () => {
  const room = new 世界房间();
  const 玩家 = room.加入('a', '甲', null);
  const 目的地 = 解析水域目的地('qianshui06')!;
  assert.equal(目的地, 水域目的地注册表[5]);
  玩家.position = { x: 4, y: 0, z: 480 };
  assert.equal(room.动作('a', 'world:teleport', 目的地.id), true);
  assert.equal(玩家.本地模式, 'swim');
  assert.deepEqual(玩家.position, { x: 目的地.x, y: 水面高度, z: 目的地.z });
  assert.equal(是水域坐标(玩家.position), true);
  const 事件 = room.取出事件('a').filter(event => event.type === 'swim:entered' || event.type === 'world:teleported');
  assert.ok(事件.some(event => event.type === 'swim:entered' && event.payload?.reason === 'teleport'));
  assert.ok(事件.some(event => event.type === 'world:teleported'));
  assert.equal(room.动作('a', 'world:teleport', 'qianshui99'), false);
  assert.equal(room.动作('a', 'world:teleport', 'empire'), false);
});

test('角色速度_地面三档夹取_伪造高速不超冲刺档', () => {
  const room = new 世界房间();
  const 玩家 = room.加入('a', '甲', null);
  玩家.position = { x: 4, y: 0, z: 480 };
  const 输入 = (序号: number, 速度: number) => room.提交输入('a', { sequence: 序号, clientTime: 序号, moveX: 1, moveY: 0, lookX: 0, lookY: 0, actions: [], speed: 速度, vehicleMode: 'person' });
  assert.equal(输入(1, 52), true);
  assert.equal(玩家.移动速度, 6);
  assert.equal(输入(2, 4.2), true);
  assert.equal(玩家.移动速度, 4);
  assert.equal(输入(3, 1.5), true);
  assert.equal(玩家.移动速度, 1.5);
  assert.equal(输入(4, 0), true);
  assert.equal(玩家.移动速度, 0);
  assert.equal(输入(5, 6), true);
  const 起点 = 玩家.position.x;
  for (let 次 = 0; 次 < 20; 次++) {
    输入(6 + 次, 6);
    room.推进(0.05);
  }
  assert.ok(玩家.position.x - 起点 > 4.5, `冲刺 1 秒应超过 4.5 米，实际 ${玩家.position.x - 起点}`);
  assert.ok(玩家.position.x - 起点 < 6.5, `冲刺 1 秒不应超过 6.5 米，实际 ${玩家.position.x - 起点}`);
  assert.equal(room.快照('a').players[0]?.action, 'sprint');
});

type 快照任务 = Record<string, unknown>;

const 状态名称 = ['未解锁', '可接', '进行中', '已完成', '失败', '已错过'];
const 状态键 = ['locked', 'available', 'active', 'completed', 'failed', 'missed'];

function 取原生任务项(room: 世界房间, id: string, 任务id: string): 快照任务 {
  const 进度 = (room.快照(id).missions ?? []).find(项 => 项[0] === 任务id);
  assert.ok(进度, `缺少任务 ${任务id}`);
  const 定义 = 原生任务表.find(任务 => 任务.id === 任务id)!;
  return {
    原生: true,
    名称: 定义.中文译名,
    章节: 定义.章节,
    状态: 状态名称[进度[1]],
    status: 状态键[进度[1]],
    已完成步骤: 进度[2],
    总步骤: 定义.步骤.length,
    剩余秒: 进度[3],
    可接: 进度[1] === 1 || 进度[1] === 4,
    奖励现金: 定义.奖励.现金 ?? 0
  };
}

function 取原生目标(room: 世界房间, id: string): Record<string, unknown> | null {
  const objectives = (room.快照(id).objectives ?? []) as Array<Record<string, unknown> | null>;
  return objectives.find(项 => 项 !== null && typeof 项.x === 'number') ?? null;
}

test('原生任务_接取后列表带章节状态与锚点目标', () => {
  const room = new 世界房间();
  const 玩家 = room.加入('a', '甲', null);
  assert.equal(room.动作('a', 'mission:accept', 'prologue'), true);
  assert.equal(玩家.missionProgress['prologue'], 1);
  const 任务 = 取原生任务项(room, 'a', 'prologue');
  assert.equal(任务.原生, true);
  assert.equal(任务.名称, '序章');
  assert.equal(任务.状态, '进行中');
  assert.equal(任务.status, 'active');
  assert.equal(任务.章节, 1);
  assert.equal(任务.总步骤, 4);
  const 目标 = 取原生目标(room, 'a');
  assert.ok(目标);
  assert.equal(目标.任务id, 'prologue');
  assert.equal(目标.原型, '过场');
  assert.equal(typeof 目标.x, 'number');
  assert.equal(typeof 目标.z, 'number');
  assert.equal(room.动作('a', 'mission:accept', 'prologue'), false);
});

test('原生任务_未接取时不返回原生目标且旧任务列表仍在', () => {
  const room = new 世界房间();
  room.加入('a', '甲', null);
  assert.equal(room.任务目录快照().length, 103);
  assert.equal(room.快照('a').legacyMissions?.length, 8);
  assert.equal(取原生目标(room, 'a'), null);
});

test('原生任务_按目标锚点交互可推进序章到完成', () => {
  let 现在 = 1_700_000_000_000;
  const room = new 世界房间('leonida-1', () => 现在);
  const 玩家 = room.加入('a', '甲', null);
  const 同伴 = room.加入('b', '乙', null);
  assert.equal(room.动作('a', 'mission:accept', 'prologue'), true);
  for (let 轮次 = 0; 轮次 < 40; 轮次++) {
    const 目标 = 取原生目标(room, 'a');
    if (!目标) break;
    玩家.position = { x: Number(目标.x), y: 0, z: Number(目标.z) };
    同伴.position = { ...玩家.position };
    if (目标.原型 === '过场') room.动作('a', 'mission:confirm');
    room.动作('a', 'mission:interact');
    现在 += 500;
    room.推进(0.5);
  }
  assert.equal(玩家.missionProgress['prologue'], 2);
  assert.equal(玩家.任务步骤['prologue'], 4);
  const 任务 = 取原生任务项(room, 'a', 'prologue');
  assert.equal(任务.状态, '已完成');
  assert.equal(任务.status, 'completed');
  assert.equal(取原生目标(room, 'a'), null);
});

test('原生任务_完成章节内现金任务后按奖励入账', () => {
  let 现在 = 1_700_000_000_000;
  const room = new 世界房间('leonida-1', () => 现在);
  const 玩家 = room.加入('a', '甲', null);
  const 同伴 = room.加入('b', '乙', null);
  玩家.missionProgress['swamped'] = 2;
  const 起始现金 = 玩家.cash;
  assert.equal(room.动作('a', 'mission:accept', 'donGone'), true);
  for (let 轮次 = 0; 轮次 < 40; 轮次++) {
    const 目标 = 取原生目标(room, 'a');
    if (!目标) break;
    玩家.position = { x: Number(目标.x), y: 0, z: Number(目标.z) };
    同伴.position = { ...玩家.position };
    if (目标.原型 === '过场') room.动作('a', 'mission:confirm');
    room.动作('a', 'mission:interact');
    现在 += 500;
    room.推进(0.5);
  }
  assert.equal(玩家.missionProgress['donGone'], 2);
  assert.equal(玩家.cash, 起始现金 + 200);
  assert.equal(取原生任务项(room, 'a', 'donGone').奖励现金, 200);
});

test('原生任务_放弃清空进度并回到可接状态', () => {
  const room = new 世界房间();
  const 玩家 = room.加入('a', '甲', null);
  assert.equal(room.动作('a', 'mission:accept', 'prologue'), true);
  assert.equal(room.动作('a', 'mission:abort'), true);
  assert.equal(玩家.missionProgress['prologue'], 0);
  assert.equal(玩家.任务步骤['prologue'], 0);
  assert.equal(取原生目标(room, 'a'), null);
  const 任务 = 取原生任务项(room, 'a', 'prologue');
  assert.equal(任务.状态, '失败');
  assert.equal(任务.status, 'failed');
  assert.equal(任务.可接, true);
  assert.equal(room.动作('a', 'mission:abort'), false);
  assert.equal(room.动作('a', 'mission:accept', 'prologue'), true);
});

test('原生任务_重启后按存档恢复进行中步骤', () => {
  let 现在 = 1_700_000_000_000;
  const room = new 世界房间('leonida-1', () => 现在);
  const 玩家 = room.加入('a', '甲', null);
  assert.equal(room.动作('a', 'mission:accept', 'prologue'), true);
  for (let 轮次 = 0; 轮次 < 10; 轮次++) { if (轮次 === 0) room.动作('a', 'mission:confirm'); 现在 += 300; room.推进(0.3); }
  const 步骤 = 玩家.任务步骤['prologue'];
  assert.ok(步骤 >= 1);
  const 存档 = 导出玩家存档(玩家);
  const 新房间 = new 世界房间();
  const 恢复 = 新房间.加入('a', '甲', 存档);
  const 任务 = 取原生任务项(新房间, 'a', 'prologue');
  assert.equal(恢复.missionProgress['prologue'], 1);
  assert.equal(任务.状态, '进行中');
  assert.equal(任务.已完成步骤, 步骤);
  assert.ok(取原生目标(新房间, 'a'));
});

test('原生任务_存档写入原生状态并跨房间恢复步骤', () => {
  let 现在 = 1_700_000_000_000;
  const room = new 世界房间('leonida-1', () => 现在);
  const 玩家 = room.加入('a', '甲', null);
  assert.equal(room.动作('a', 'mission:accept', 'prologue'), true);
  assert.equal(room.动作('a', 'mission:confirm'), true);
  现在 += 500;
  room.推进(0.5);
  const 存档 = 导出玩家存档(玩家);
  assert.ok(存档.原生任务 && typeof 存档.原生任务 === 'object');
  const 新房间 = new 世界房间('leonida-1', () => 现在);
  const 恢复 = 新房间.加入('a', '甲', 存档);
  const 任务 = 取原生任务项(新房间, 'a', 'prologue');
  assert.equal(恢复.任务步骤['prologue'], 1);
  assert.equal(任务.已完成步骤, 1);
});

test('原生任务_未确认过场不会自动推进', () => {
  let 现在 = 1_700_000_000_000;
  const room = new 世界房间('leonida-1', () => 现在);
  const 玩家 = room.加入('a', '甲', null);
  assert.equal(room.动作('a', 'mission:accept', 'prologue'), true);
  现在 += 5000;
  room.推进(5);
  assert.equal(玩家.任务步骤['prologue'], 0);
  assert.equal(room.动作('a', 'mission:confirm'), true);
  assert.equal(玩家.任务步骤['prologue'], 1);
});

test('原生任务_抉择只接受本步骤真实选项', () => {
  const 现在 = 1_700_000_000_000;
  const room = new 世界房间('leonida-1', () => 现在);
  const 玩家 = room.加入('a', '甲', null);
  玩家.missionProgress['touristTrap'] = 2;
  assert.equal(room.动作('a', 'mission:accept', 'homeSweetHome'), true);
  assert.equal(room.动作('a', 'mission:choose', '任意'), false);
});

test('原生任务_每tick任务进度快照不超过四KB', () => {
  const room = new 世界房间();
  room.加入('a', '甲', null);
  assert.equal(room.动作('a', 'mission:accept', 'prologue'), true);
  const 进度 = room.快照('a').missions ?? [];
  const 字节 = Buffer.byteLength(JSON.stringify(进度), 'utf8');
  assert.ok(字节 <= 4096, `任务进度快照 ${字节} 字节`);
  assert.ok(进度.length > 0);
  assert.equal(room.任务目录快照().length, 103);
  for (const 项 of room.任务目录快照()) {
    assert.equal(typeof 项.id, 'string');
    assert.ok(Array.isArray(项.步骤));
    assert.equal(typeof 项.章节, 'number');
    assert.equal(项.名称, undefined);
  }
});

test('任务实体_按当前步骤生成并在完成后清理', () => {
  let 现在 = 1_700_000_000_000;
  const room = new 世界房间('leonida-1', () => 现在);
  const 玩家 = room.加入('a', '甲', null);
  assert.equal(room.动作('a', 'mission:accept', 'prologue'), true);
  const 实体 = room.快照('a').missionEntities ?? [];
  assert.ok(实体.length > 0);
  assert.ok(实体.some(项 => 项.kind === 'ped' || 项.kind === 'terminal'));
  assert.equal(实体.some(项 => 项.存活 === true), true);
  const 目标 = 取原生目标(room, 'a');
  assert.ok(目标);
  玩家.position = { x: Number(目标.x), y: 0, z: Number(目标.z) };
  assert.equal(room.动作('a', 'mission:confirm'), true);
  for (let 轮次 = 0; 轮次 < 20 && 玩家.missionProgress['prologue'] !== 2; 轮次++) {
    if (轮次 > 0) room.动作('a', 'mission:interact');
    现在 += 500;
    room.推进(0.5);
  }
  assert.equal(玩家.missionProgress['prologue'], 2);
  assert.deepEqual(room.快照('a').missionEntities ?? [], []);
});

test('清场_徒手不能点杀_持枪按朝向与射程击倒敌人后交出任务物品', () => {
  let 现在 = 1_700_000_000_000;
  const room = new 世界房间('leonida-1', () => 现在);
  const 玩家 = room.加入('a', '甲', null);
  玩家.missionProgress['gearUp'] = 2;
  assert.equal(room.动作('a', 'mission:accept', 'labFees'), true);
  for (let 轮次 = 0; 轮次 < 10; 轮次++) {
    const 目标 = 取原生目标(room, 'a');
    if (!目标 || 目标.原型 === '清场') break;
    玩家.position = { x: Number(目标.x), y: 0, z: Number(目标.z) };
    room.动作('a', 'mission:interact');
    现在 += 500;
    room.推进(0.5);
  }
  const 清场目标 = 取原生目标(room, 'a');
  assert.ok(清场目标);
  assert.equal(清场目标.原型, '清场');
  assert.equal((room.快照('a').missionEntities ?? []).filter(项 => 项.kind === 'enemy').length, 2);
  玩家.position = { x: Number(清场目标.x), y: 0, z: Number(清场目标.z) };
  assert.equal(room.动作('a', 'mission:attack'), false, '徒手不能点杀清场');
  玩家.weapons.rifle = { magazine: 30, reserve: 30 };
  玩家.weapon = 'rifle';
  玩家.position = { x: Number(清场目标.x) + 200, y: 0, z: Number(清场目标.z) };
  玩家.heading = Math.atan2(Number(清场目标.x) - 玩家.position.x, Number(清场目标.z) - 玩家.position.z);
  assert.equal(room.动作('a', 'mission:attack'), false, '超出射程不能击杀');
  const 攻击最近 = (): boolean => {
    const 存活 = (room.快照('a').missionEntities ?? []).filter(项 => 项.kind === 'enemy' && 项.存活);
    if (!存活.length) return true;
    const 目标敌 = 存活[0];
    玩家.position = { x: 目标敌.x - 3, y: 0, z: 目标敌.z };
    玩家.heading = Math.atan2(目标敌.x - 玩家.position.x, 目标敌.z - 玩家.position.z);
    现在 += 300;
    return room.动作('a', 'mission:attack');
  };
  let 击倒过 = false;
  for (let 轮次 = 0; 轮次 < 40; 轮次++) {
    const 前存活 = (room.快照('a').missionEntities ?? []).filter(项 => 项.kind === 'enemy' && 项.存活).length;
    攻击最近();
    const 后存活 = (room.快照('a').missionEntities ?? []).filter(项 => 项.kind === 'enemy' && 项.存活).length;
    if (后存活 < 前存活) 击倒过 = true;
    现在 += 200;
    room.推进(0.2);
    const 当前 = 取原生目标(room, 'a');
    if (当前?.原型 === '送达') break;
  }
  assert.equal(击倒过, true, '持枪攻击应击倒敌人');
  const 下一步 = 取原生目标(room, 'a');
  assert.ok(下一步);
  assert.equal(下一步.原型, '送达');
  assert.equal(下一步.步骤key, '任务.原生.labFees.步骤.4');
  assert.ok(玩家.cash >= 0);
});

test('清场_射击玩家不会顺带击杀任务敌人', () => {
  let 现在 = 1_700_000_000_000;
  const room = new 世界房间('leonida-1', () => 现在);
  const 甲 = room.加入('a', '甲', null);
  const 乙 = room.加入('b', '乙', null);
  甲.missionProgress['gearUp'] = 2;
  assert.equal(room.动作('a', 'mission:accept', 'labFees'), true);
  for (let 轮次 = 0; 轮次 < 10; 轮次++) {
    const 目标 = 取原生目标(room, 'a');
    if (!目标 || 目标.原型 === '清场') break;
    甲.position = { x: Number(目标.x), y: 0, z: Number(目标.z) };
    room.动作('a', 'mission:interact');
    现在 += 500;
    room.推进(0.5);
  }
  const 清场目标 = 取原生目标(room, 'a');
  assert.ok(清场目标);
  甲.position = { x: Number(清场目标.x), y: 0, z: Number(清场目标.z) };
  乙.position = { x: 甲.position.x + 2, y: 0, z: 甲.position.z };
  甲.weapons.pistol = { magazine: 12, reserve: 12 };
  甲.weapon = 'pistol';
  甲.heading = Math.atan2(乙.position.x - 甲.position.x, 乙.position.z - 甲.position.z);
  assert.equal(room.动作('a', 'combat:shoot', 'b'), true);
  assert.equal((room.快照('a').missionEntities ?? []).filter(项 => 项.kind === 'enemy' && 项.存活).length, 2);
});

test('任务实体_两人同任务按玩家隔离且各自能清场', () => {
  let 现在 = 1_700_000_000_000;
  const room = new 世界房间('leonida-1', () => 现在);
  const 甲 = room.加入('a', '甲', null);
  const 乙 = room.加入('b', '乙', null);
  甲.missionProgress['gearUp'] = 2;
  乙.missionProgress['gearUp'] = 2;
  assert.equal(room.动作('a', 'mission:accept', 'labFees'), true);
  assert.equal(room.动作('b', 'mission:accept', 'labFees'), true);
  for (let 轮次 = 0; 轮次 < 10; 轮次++) {
    if (取原生目标(room, 'a')?.原型 === '清场' && 取原生目标(room, 'b')?.原型 === '清场') break;
    const 目标甲 = 取原生目标(room, 'a');
    const 目标乙 = 取原生目标(room, 'b');
    if (目标甲) { 甲.position = { x: Number(目标甲.x), y: 0, z: Number(目标甲.z) }; room.动作('a', 'mission:interact'); }
    if (目标乙) { 乙.position = { x: Number(目标乙.x), y: 0, z: Number(目标乙.z) }; room.动作('b', 'mission:interact'); }
    现在 += 500;
    room.推进(0.5);
  }
  const 敌方甲 = (room.快照('a').missionEntities ?? []).filter(项 => 项.kind === 'enemy');
  const 敌方乙 = (room.快照('b').missionEntities ?? []).filter(项 => 项.kind === 'enemy');
  assert.equal(敌方甲.length, 2);
  assert.equal(敌方乙.length, 2);
  assert.notEqual(敌方甲[0].id, 敌方乙[0].id);
  甲.weapons.rifle = { magazine: 30, reserve: 30 };
  甲.weapon = 'rifle';
  for (let 轮次 = 0; 轮次 < 40; 轮次++) {
    const 存活 = (room.快照('a').missionEntities ?? []).filter(项 => 项.kind === 'enemy' && 项.存活);
    if (!存活.length) break;
    const 目标敌 = 存活[0];
    甲.position = { x: 目标敌.x - 3, y: 0, z: 目标敌.z };
    甲.heading = Math.atan2(目标敌.x - 甲.position.x, 目标敌.z - 甲.position.z);
    现在 += 300;
    room.动作('a', 'mission:attack');
    现在 += 100;
    room.推进(0.1);
  }
  assert.equal((room.快照('a').missionEntities ?? []).filter(项 => 项.kind === 'enemy' && 项.存活).length, 0);
  assert.equal((room.快照('b').missionEntities ?? []).filter(项 => 项.kind === 'enemy' && 项.存活).length, 2);
  乙.weapons.rifle = { magazine: 30, reserve: 30 };
  乙.weapon = 'rifle';
  const 目标敌 = (room.快照('b').missionEntities ?? []).filter(项 => 项.kind === 'enemy' && 项.存活)[0];
  乙.position = { x: 目标敌.x - 3, y: 0, z: 目标敌.z };
  乙.heading = Math.atan2(目标敌.x - 乙.position.x, 目标敌.z - 乙.position.z);
  现在 += 300;
  assert.equal(room.动作('b', 'mission:attack'), true);
});

test('任务实体_放弃后重接重建清场敌人', () => {
  let 现在 = 1_700_000_000_000;
  const room = new 世界房间('leonida-1', () => 现在);
  const 玩家 = room.加入('a', '甲', null);
  玩家.missionProgress['gearUp'] = 2;
  const 推进到清场 = (): void => {
    for (let 轮次 = 0; 轮次 < 12; 轮次++) {
      const 目标 = 取原生目标(room, 'a');
      if (!目标 || 目标.原型 === '清场') return;
      玩家.position = { x: Number(目标.x), y: 0, z: Number(目标.z) };
      room.动作('a', 'mission:interact');
      现在 += 500;
      room.推进(0.5);
    }
  };
  assert.equal(room.动作('a', 'mission:accept', 'labFees'), true);
  推进到清场();
  assert.equal(取原生目标(room, 'a')?.原型, '清场');
  玩家.weapons.rifle = { magazine: 30, reserve: 60 };
  玩家.weapon = 'rifle';
  for (let 轮次 = 0; 轮次 < 40; 轮次++) {
    const 存活 = (room.快照('a').missionEntities ?? []).filter(项 => 项.kind === 'enemy' && 项.存活);
    if (!存活.length) break;
    const 目标敌 = 存活[0];
    玩家.position = { x: 目标敌.x - 3, y: 0, z: 目标敌.z };
    玩家.heading = Math.atan2(目标敌.x - 玩家.position.x, 目标敌.z - 玩家.position.z);
    现在 += 300;
    room.动作('a', 'mission:attack');
    现在 += 100;
    room.推进(0.1);
  }
  assert.equal((room.快照('a').missionEntities ?? []).filter(项 => 项.kind === 'enemy' && 项.存活).length, 0);
  assert.equal(room.动作('a', 'mission:abort'), true);
  assert.equal(取原生目标(room, 'a'), null);
  assert.equal(room.动作('a', 'mission:accept', 'labFees'), true);
  assert.equal(取原生目标(room, 'a')?.原型, '送达', '放弃按检查点恢复：清场已完成，重接从下一步继续');
  assert.equal((room.快照('a').missionEntities ?? []).filter(项 => 项.kind === 'enemy' && 项.存活).length, 0);
});

test('任务实体_清场未完成就放弃_重接从清场检查点重建敌人', () => {
  let 现在 = 1_700_000_000_000;
  const room = new 世界房间('leonida-1', () => 现在);
  const 玩家 = room.加入('a', '甲', null);
  玩家.missionProgress = {
    prologue: 2, goneFishing: 2, gearUp: 2, justAScratch: 2
  };
  const 推进到清场 = () => {
    for (let 轮次 = 0; 轮次 < 12; 轮次++) {
      const 目标 = 取原生目标(room, 'a');
      if (!目标 || 目标.原型 === '清场') return;
      玩家.position = { x: Number(目标.x ?? 0), y: 0, z: Number(目标.z ?? 0) };
      现在 += 600;
      room.动作('a', 'mission:interact');
      room.动作('a', 'mission:confirm');
      room.动作('a', 'mission:choose', '');
      room.推进(0.1);
    }
  };
  assert.equal(room.动作('a', 'mission:accept', 'labFees'), true);
  推进到清场();
  assert.equal(取原生目标(room, 'a')?.原型, '清场');
  assert.equal(room.动作('a', 'mission:abort'), true);
  assert.equal(room.动作('a', 'mission:accept', 'labFees'), true);
  assert.equal(取原生目标(room, 'a')?.原型, '清场', '清场没完成，检查点就停在清场这一步');
  assert.equal((room.快照('a').missionEntities ?? []).filter(项 => 项.kind === 'enemy' && 项.存活).length, 2);
});

test('原生任务_支付步骤真实扣款且余额不足被拒', () => {
  let 现在 = 1_700_000_000_000;
  const room = new 世界房间('leonida-1', () => 现在);
  const 玩家 = room.加入('a', '甲', null);
  玩家.missionProgress['goneFishing'] = 2;
  assert.equal(room.动作('a', 'mission:accept', 'gearUp'), true);
  for (let 轮次 = 0; 轮次 < 8; 轮次++) {
    const 目标 = 取原生目标(room, 'a');
    if (!目标 || 目标.原型 === '支付') break;
    玩家.position = { x: Number(目标.x), y: 0, z: Number(目标.z) };
    if (目标.原型 === '交互') room.动作('a', 'mission:interact');
    现在 += 500;
    room.推进(0.5);
  }
  const 目标 = 取原生目标(room, 'a');
  assert.ok(目标);
  assert.equal(目标.原型, '支付');
  玩家.position = { x: Number(目标.x), y: 0, z: Number(目标.z) };
  现在 += 1000;
  room.推进(1);
  const 余额 = 玩家.cash;
  assert.equal(room.动作('a', 'mission:interact'), true);
  assert.equal(玩家.cash, 余额 - 450);
  assert.equal(取原生目标(room, 'a')?.原型, '改装');
  const 穷存档 = 导出玩家存档(玩家);
  穷存档.cash = 100;
  穷存档.missionProgress = { goneFishing: 2 };
  穷存档.原生任务 = undefined;
  const 穷房间 = new 世界房间('leonida-1', () => 现在);
  const 穷玩家 = 穷房间.加入('c', '丙', 穷存档);
  assert.equal(穷房间.动作('c', 'mission:accept', 'gearUp'), true);
  for (let 轮次 = 0; 轮次 < 8; 轮次++) {
    const 穷目标 = 取原生目标(穷房间, 'c');
    if (!穷目标 || 穷目标.原型 === '支付') break;
    穷玩家.position = { x: Number(穷目标.x), y: 0, z: Number(穷目标.z) };
    if (穷目标.原型 === '交互') 穷房间.动作('c', 'mission:interact');
    现在 += 500;
    穷房间.推进(0.5);
  }
  const 穷支付目标 = 取原生目标(穷房间, 'c');
  assert.ok(穷支付目标);
  assert.equal(穷支付目标.原型, '支付');
  穷玩家.position = { x: Number(穷支付目标.x), y: 0, z: Number(穷支付目标.z) };
  现在 += 1000;
  穷房间.推进(1);
  assert.equal(穷房间.动作('c', 'mission:interact'), false, '余额不足不能完成支付');
  assert.equal(穷玩家.cash, 100);
});

test('改装_既没载具也没付款时不能完成改装步骤', () => {
  let 现在 = 1_700_000_000_000;
  const room = new 世界房间('leonida-1', () => 现在);
  const 玩家 = room.加入('a', '甲', null);
  玩家.missionProgress['goneFishing'] = 2;
  assert.equal(room.动作('a', 'mission:accept', 'justAScratch'), true);
  for (let 轮次 = 0; 轮次 < 10; 轮次++) {
    const 目标 = 取原生目标(room, 'a');
    if (!目标 || 目标.原型 === '改装') break;
    玩家.position = { x: Number(目标.x), y: 0, z: Number(目标.z) };
    if (目标.原型 === '交互') room.动作('a', 'mission:interact');
    现在 += 1000;
    room.推进(1);
  }
  const 目标 = 取原生目标(room, 'a');
  assert.ok(目标);
  assert.equal(目标.原型, '改装');
  玩家.position = { x: Number(目标.x), y: 0, z: Number(目标.z) };
  现在 += 1000;
  room.推进(1);
  assert.equal(玩家.vehicleId, null);
  assert.equal(room.动作('a', 'mission:interact'), false, '既没载具也没付款不能完成改装');
});

test('原生任务_buckMe存款进银行不销毁现金且真实银行存款推进任务', () => {
  let 现在 = 1_700_000_000_000;
  const room = new 世界房间('leonida-1', () => 现在);
  const 玩家 = room.加入('a', '甲', null);
  玩家.cash = 6000;
  玩家.bank = 0;
  玩家.missionProgress['comingHome'] = 2;
  assert.equal(room.动作('a', 'mission:accept', 'buckMe'), true);
  for (let 轮次 = 0; 轮次 < 12; 轮次++) {
    const 目标 = 取原生目标(room, 'a');
    if (!目标) break;
    玩家.position = { x: Number(目标.x), y: 0, z: Number(目标.z) };
    if (目标.原型 === '支付') room.动作('a', 'mission:interact');
    现在 += 1200;
    room.推进(1);
    if (玩家.missionProgress['buckMe'] === 2) break;
  }
  assert.equal(玩家.missionProgress['buckMe'], 2);
  assert.equal(玩家.bank > 0, true, `存款后银行应大于 0，实际 ${玩家.bank}`);
  assert.equal(玩家.cash + 玩家.bank >= 6000, true, `现金与银行合计不应少于 6000，实际 ${玩家.cash + 玩家.bank}`);
});

test('原生任务_真实银行存入推进存款步骤', () => {
  let 现在 = 1_700_000_000_000;
  const room = new 世界房间('leonida-1', () => 现在);
  const 玩家 = room.加入('a', '甲', null);
  玩家.cash = 500;
  玩家.missionProgress['comingHome'] = 2;
  assert.equal(room.动作('a', 'mission:accept', 'buckMe'), true);
  for (let 轮次 = 0; 轮次 < 6; 轮次++) {
    const 目标 = 取原生目标(room, 'a');
    if (!目标 || 目标.原型 === '支付') break;
    玩家.position = { x: Number(目标.x), y: 0, z: Number(目标.z) };
    现在 += 1200;
    room.推进(1);
  }
  const 目标 = 取原生目标(room, 'a');
  assert.ok(目标);
  assert.equal(目标.原型, '支付');
  玩家.position = { x: Number(目标.x), y: 0, z: Number(目标.z) };
  assert.equal(room.动作('a', 'bank:deposit', 200), true);
  assert.equal(玩家.cash, 300);
  assert.equal(玩家.bank, 200);
  现在 += 500;
  room.推进(0.5);
  assert.equal(玩家.任务步骤['buckMe'] >= 2, true, '真实存款后应推进支付步骤');
});

test('任务实体_完成时清理内部映射', () => {
  let 现在 = 1_700_000_000_000;
  const room = new 世界房间('leonida-1', () => 现在);
  const 玩家 = room.加入('a', '甲', null);
  assert.equal(room.动作('a', 'mission:accept', 'prologue'), true);
  for (let 轮次 = 0; 轮次 < 30 && 玩家.missionProgress['prologue'] !== 2; 轮次++) {
    const 目标 = 取原生目标(room, 'a');
    if (!目标) break;
    玩家.position = { x: Number(目标.x), y: 0, z: Number(目标.z) };
    if (目标.原型 === '过场') room.动作('a', 'mission:confirm');
    else room.动作('a', 'mission:interact');
    现在 += 500;
    room.推进(0.5);
  }
  assert.equal(玩家.missionProgress['prologue'], 2);
  assert.deepEqual(room.任务实体统计().filter(键 => 键.startsWith('a:')), []);
});

test('任务实体_死亡时清理本人实体', () => {
  let 现在 = 1_700_000_000_000;
  const room = new 世界房间('leonida-1', () => 现在);
  const 存档 = { version: 2, cash: 500, character: 'lucia', 位置: { x: 4, y: 0, z: 480 }, missionProgress: { goneFishing: 2, gearUp: 2 } };
  const 甲 = room.加入('a', '甲', 存档);
  const 乙 = room.加入('b', '乙', null);
  assert.equal(room.动作('a', 'mission:accept', 'labFees'), true);
  room.快照('a');
  assert.ok(room.任务实体统计().some(键 => 键.startsWith('a:labFees')));
  乙.weapons.pistol = { magazine: 12, reserve: 12 };
  乙.weapon = 'pistol';
  乙.position = { x: 甲.position.x + 2, y: 0, z: 甲.position.z };
  乙.heading = Math.atan2(甲.position.x - 乙.position.x, 甲.position.z - 乙.position.z);
  for (let 轮次 = 0; 轮次 < 10 && 甲.alive; 轮次++) {
    现在 += 300;
    room.动作('b', 'combat:shoot', 'a');
    room.推进(0.1);
  }
  assert.equal(甲.alive, false);
  assert.deepEqual(room.任务实体统计().filter(键 => 键.startsWith('a:')), []);
});

test('任务实体_离开时清理并释放任务飞机', () => {
  let 现在 = 1_700_000_000_000;
  const room = new 世界房间('leonida-1', () => 现在);
  const 甲 = room.加入('a', '甲', null);
  const 乙 = room.加入('b', '乙', null);
  甲.missionProgress['prologue'] = 2;
  assert.equal(room.动作('a', 'mission:accept', 'goneFishing'), true);
  for (let 轮次 = 0; 轮次 < 30; 轮次++) {
    const 目标 = 取原生目标(room, 'a');
    if (!目标 || 目标.原型 === '进入载具') break;
    甲.position = { x: Number(目标.x), y: 0, z: Number(目标.z) };
    room.动作('a', 'mission:interact');
    现在 += 500;
    room.推进(0.5);
  }
  const 飞机 = 内部载具按变体(room, 'plane');
  assert.ok(飞机);
  乙.position = { ...飞机!.position };
  assert.equal(room.动作('b', 'enter', 飞机!.id), false, '非任务玩家不能驾驶任务飞机');
  甲.position = { ...飞机!.position };
  assert.equal(room.动作('a', 'enter', 飞机!.id), true);
  推进编排(room, 1200);
  assert.equal(甲.vehicleId, 飞机!.id, '上车编排结束才坐进载具');
  room.离开('a');
  assert.deepEqual(room.任务实体统计().filter(键 => 键.startsWith('a:')), []);
  assert.equal(room.快照('b').entities.some(项 => 项.id === 飞机!.id), false, '离开后任务飞机应被回收');
});

test('任务实体_按实体规格层生成并暴露规格与行为参数', () => {
  let 现在 = 1_700_000_000_000;
  const room = new 世界房间('leonida-1', () => 现在);
  const 玩家 = room.加入('a', '甲', null);
  const 存档 = 导出玩家存档(玩家);
  存档.missionProgress = { goneFishing: 2, gearUp: 2 };
  存档.原生任务 = undefined;
  const 甲 = room.加入('c', '丙', 存档);
  assert.equal(room.动作('c', 'mission:accept', 'labFees'), true);
  for (let 轮次 = 0; 轮次 < 12; 轮次++) {
    const 目标 = 取原生目标(room, 'c');
    if (!目标 || 目标.原型 === '清场') break;
    甲.position = { x: Number(目标.x), y: 0, z: Number(目标.z) };
    room.动作('c', 'mission:interact');
    现在 += 1200;
    room.推进(1);
  }
  const 实体 = room.快照('c').missionEntities ?? [];
  const 敌人 = 实体.filter(项 => 项.kind === 'enemy');
  assert.equal(敌人.length, 2);
  assert.equal(敌人[0].规格, 'diRen');
  assert.equal(敌人[0].类型, '敌对角色');
  assert.equal(实体.some(项 => 项.规格 === 'jianChaDian'), true, '清场步骤应同时生成检查点实体');
  assert.equal(实体.every(项 => 项.id.startsWith('任务实体:c:')), true, '实体 id 必须带玩家维度');
});

test('原生任务_全部一百零三条进度快照不超过四KB', () => {
  const room = new 世界房间();
  const 玩家 = room.加入('a', '甲', null);
  原生任务表.forEach((任务, 序号) => { 玩家.missionProgress[任务.id] = 序号 === 0 ? 1 : 2; });
  const 进度 = room.快照('a').missions ?? [];
  assert.equal(进度.length, 103);
  const 字节 = Buffer.byteLength(JSON.stringify(进度), 'utf8');
  assert.ok(字节 <= 4096, `任务进度快照 ${字节} 字节`);
});

test('进入载具_任务飞机实体可登机并计入载具名', () => {
  let 现在 = 1_700_000_000_000;
  const room = new 世界房间('leonida-1', () => 现在);
  const 玩家 = room.加入('a', '甲', null);
  玩家.missionProgress['prologue'] = 2;
  assert.equal(room.动作('a', 'mission:accept', 'goneFishing'), true);
  for (let 轮次 = 0; 轮次 < 30; 轮次++) {
    const 目标 = 取原生目标(room, 'a');
    if (!目标 || 目标.原型 === '进入载具') break;
    玩家.position = { x: Number(目标.x), y: 0, z: Number(目标.z) };
    room.动作('a', 'mission:interact');
    现在 += 500;
    room.推进(0.5);
  }
  const 目标 = 取原生目标(room, 'a');
  assert.ok(目标);
  assert.equal(目标.原型, '进入载具');
  const 飞机 = 内部载具按变体(room, 'plane');
  assert.ok(飞机);
  玩家.position = { ...飞机.position };
  assert.equal(room.动作('a', 'enter', 飞机.id), true);
  assert.equal(room.快照('a').self?.vehicleId, null, '上车编排期间不得提前提交 vehicleId');
  推进编排(room, 1200);
  assert.equal(room.快照('a').self?.vehicleId, 飞机.id, '上车编排结束才坐进载具');
  现在 += 500;
  room.推进(0.5);
  const 下一步 = 取原生目标(room, 'a');
  assert.ok(下一步);
  assert.equal(下一步.原型, '到达');
});

function 入门位置(场所: typeof 室内场所表[string]) {
  return { x: 场所.门.x - Math.sin(场所.门.朝向) * 1.2, y: 0, z: 场所.门.z - Math.cos(场所.门.朝向) * 1.2 };
}
function 造室内(场所: typeof 室内场所表[string], 局部x = 0, 局部z = -4) {
  return { 场所: 场所.id, x: 局部x, z: 局部z, heading: 1, 旋转: 房间旋转(场所), 半宽: 场所.房间.宽 / 2, 半深: 场所.房间.深 / 2, 中心: 房间中心(场所) };
}
function 基础输入(序号: number, 补: Record<string, unknown> = {}) {
  return { sequence: 序号, clientTime: 序号, moveX: 0, moveY: 0, lookX: 0, lookY: 0, actions: [], speed: 4, vehicleMode: 'person' as const, ...补 };
}

test('室内_局部坐标由服务端按世界位置现算且世界位置不再冻结', () => {
  const room = new 世界房间();
  const player = room.加入('a', '甲', null);
  const 场所 = 室内场所表['shang-dian-bianli'];
  player.position = { ...入门位置(场所) };
  assert.equal(room.提交输入('a', 基础输入(1, { moveX: 1, moveY: 1 })), true);
  const 快照 = room.快照('a');
  assert.equal(快照.self?.室内?.场所, 场所.id);
  const 局部 = 世界位置转局部(场所, player.position.x, player.position.z);
  assert.ok(Math.abs((快照.self?.室内?.x ?? 0) - 局部.x) < 1e-9, '快照里的局部 x 必须从权威世界位置换算');
  assert.ok(Math.abs((快照.self?.室内?.z ?? 0) - 局部.z) < 1e-9, '快照里的局部 z 必须从权威世界位置换算');
  assert.equal(快照.self?.室内?.半宽, 场所.房间.宽 / 2, '房间半宽只能来自场所表');
  const 世界前 = { ...player.position };
  room.推进(1.5);
  assert.deepEqual(player.移动方向, { x: 1, y: 0, z: 1 }, '室内移动必须走同一条移动管线，不再清零');
  assert.notDeepEqual(player.position, 世界前, '室内世界位置必须真实推进');
});

test('室内_客户端自报的室内坐标一律不生效', () => {
  const room = new 世界房间('室内限幅', () => 1_700_000_000_000);
  const player = room.加入('a', '甲', null);
  const 场所 = 室内场所表['shang-dian-bianli'];
  player.position = { ...入门位置(场所) };
  assert.equal(room.提交输入('a', 基础输入(1, { 室内: 造室内(场所, 0, -4) })), true);
  const 伪造 = { ...造室内(场所, 5.5, -1), 半宽: 19.5, 半深: 19.5 };
  assert.equal(room.提交输入('a', 基础输入(2, { 室内: 伪造 })), true);
  const 室内 = player.室内!;
  const 局部 = 世界位置转局部(场所, player.position.x, player.position.z);
  assert.ok(Math.abs(室内.x - 5.5) > 0.5, '客户端自报的局部 x 不许直接生效');
  assert.ok(Math.abs(室内.x - 局部.x) < 1e-9, '局部 x 必须等于权威世界位置换算值');
  assert.equal(室内.半宽, 场所.房间.宽 / 2, '客户端自报的半宽不许生效');
  assert.equal(室内.半深, 场所.房间.深 / 2, '客户端自报的半深不许生效');
});

test('室内_走出门不回写位置且单帧位移小于两米', () => {
  const room = new 世界房间();
  const player = room.加入('a', '甲', null);
  const 场所 = 室内场所表['shang-dian-bianli'];
  player.position = { ...入门位置(场所) };
  assert.equal(room.提交输入('a', 基础输入(1, { 室内: 造室内(场所, 0.4, -5) })), true);
  assert.equal(player.室内?.场所, 场所.id);
  const 屋内 = { ...player.position };
  const 法线 = { x: Math.sin(房间旋转(场所)), z: Math.cos(房间旋转(场所)) };
  player.position = { x: 场所.门.x - 法线.x * 0.8, y: 0, z: 场所.门.z - 法线.z * 0.8 };
  const 门外 = { ...player.position };
  assert.equal(room.提交输入('a', 基础输入(2, { 室内: null })), true);
  assert.deepEqual(player.position, 门外, '出门不许回写成换算点（位置只由移动积分决定）');
  assert.equal(player.室内, null, '走出房间后标记按几何清空');
  assert.ok(Math.hypot(player.position.x - 屋内.x, player.position.z - 屋内.z) < 6);
  assert.equal(room.快照('a').self?.室内, null);
});

test('室内_从街上走进房间的世界坐标连续无瞬移', () => {
  const room = new 世界房间();
  const player = room.加入('a', '甲', null);
  const 场所 = 室内场所表['shang-dian-bianli'];
  const 法线 = { x: Math.sin(房间旋转(场所)), z: Math.cos(房间旋转(场所)) };
  const 起步 = { x: 场所.门.x - 法线.x * 4.5, y: 0, z: 场所.门.z - 法线.z * 4.5 };
  player.position = { ...起步 };
  const 轨迹 = [{ ...player.position }];
  let 序号 = 0;
  let 进过室内 = false;
  for (let 步 = 0; 步 < 40; 步++) {
    序号 += 1;
    room.提交输入('a', 基础输入(序号, { moveX: 法线.x, moveY: 法线.z }));
    room.推进(0.1);
    轨迹.push({ ...player.position });
    if (player.室内) 进过室内 = true;
  }
  assert.equal(进过室内, true, '沿门法线走进去必须触发室内');
  let 最大步长 = 0;
  for (let i = 1; i < 轨迹.length; i++) {
    最大步长 = Math.max(最大步长, Math.hypot(轨迹[i].x - 轨迹[i - 1].x, 轨迹[i].z - 轨迹[i - 1].z));
  }
  assert.ok(最大步长 < 0.6, `进门前后单步位移必须连续，实测最大 ${最大步长.toFixed(3)}m`);
  const 前进 = { x: 轨迹[轨迹.length - 1].x - 起步.x, z: 轨迹[轨迹.length - 1].z - 起步.z };
  assert.ok(前进.x * 法线.x + 前进.z * 法线.z > 3, '位移方向必须真的朝房间里');
  const 局部 = 世界位置转局部(场所, player.position.x, player.position.z);
  assert.ok(局部.z > -场所.房间.深 / 2, '最终落点在房内');
});

test('室内_前进三秒沿世界方向积分但被房间墙夹住', () => {
  const room = new 世界房间();
  const player = room.加入('a', '甲', null);
  const 场所 = 室内场所表['shang-dian-bianli'];
  player.position = { ...入门位置(场所) };
  assert.equal(room.提交输入('a', 基础输入(1, { moveY: 1 })), true);
  const 起点 = { ...player.position };
  let 序号 = 1;
  for (let 步 = 0; 步 < 12; 步++) {
    序号 += 1;
    room.提交输入('a', 基础输入(序号, { moveY: 1 }));
    room.推进(0.25);
  }
  const 位移 = Math.hypot(player.position.x - 起点.x, player.position.z - 起点.z);
  assert.ok(位移 > 1, '室内前进必须真的移动，实测 ' + 位移.toFixed(2) + 'm');
  const 局部 = 世界位置转局部(场所, player.position.x, player.position.z);
  assert.ok(Math.abs(局部.x) <= 场所.房间.宽 / 2 + 1e-6, '不许横穿墙');
  assert.ok(局部.z <= 场所.房间.深 / 2 + 1e-6, '不许穿出后墙');
});

test('输入超时_超过上限后移动输入清零', () => {
  const room = new 世界房间();
  const player = room.加入('a', '甲', null);
  player.position = { x: 300, y: 0, z: 300 };
  assert.equal(room.提交输入('a', 基础输入(1, { moveY: 1 })), true);
  assert.deepEqual(player.移动方向, { x: 0, y: 0, z: 1 });
  player.最后输入At = Date.now() - 移动输入过期默认毫秒 - 100;
  const 前 = { ...player.position };
  room.推进(0.5);
  assert.deepEqual(player.position, 前);
  assert.deepEqual(player.移动方向, { x: 0, y: 0, z: 0 });
  assert.equal(player.移动剩余, 0);
});

test('座位链_自己上车必坐驾驶座_请求副驾而驾驶座无人时归一到驾驶座', () => {
  const room = new 世界房间('座位归一房', () => 4_000_000, () => 0.5);
  const 甲 = room.加入('a', '甲', null);
  甲.position = { x: 0, y: 0, z: 0 };
  const 接管 = room.街面接管('a', { x: 0.7, z: 0, heading: 0, 型号: 'sedan', 槽: 1, 拽: false });
  assert.equal(接管.ok, true);
  const 车id = (接管 as { vehicleId: string }).vehicleId;
  assert.equal(room.动作('a', 'enter', 车id, 1), true, '请求副驾必须被接受，但落座归一到驾驶座');
  assert.equal(甲.vehicleId, null, '上车编排期间不得提前提交 vehicleId');
  推进编排(room, 1200);
  assert.equal(甲.vehicleId, 车id, '上车编排结束才坐进载具');
  assert.equal(甲.vehicleSeat, 'driver');
  assert.equal(甲.本地模式, 'car');
});

test('座位链_街面车下线快照记下当前载具与座位_驾驶座与副驾都非空', () => {
  for (const [座位, 下注] of [['driver', 0], ['passenger', 1]] as const) {
    const room = new 世界房间(`快照座位房-${座位}`, () => 4_000_000, () => 0.5);
    const 甲 = room.加入('a', '甲', null);
    甲.position = { x: 0, y: 0, z: 0 };
    const 接管 = room.街面接管('a', { x: 0.7, z: 0, heading: 0, 型号: 'sedan', 槽: 1, 拽: false });
    const 车id = (接管 as { vehicleId: string }).vehicleId;
    if (座位 === 'passenger') {
      const 乙 = room.加入('b', '乙', null);
      乙.position = { x: 0, y: 0, z: 0 };
      assert.equal(room.动作('b', 'enter', 车id, 0), true, '司机先上车');
      推进编排(room, 1200);
      assert.equal(乙.vehicleId, 车id, '司机上车编排结束才坐进载具');
      assert.equal(room.动作('a', 'enter', 车id, 下注), true, '副驾属于多人同乘');
      assert.equal(甲.vehicleId, null, '上车编排期间不得提前提交 vehicleId');
      推进编排(room, 1200);
      assert.equal(甲.vehicleId, 车id, '上车编排结束才坐进载具');
    } else {
      assert.equal(room.动作('a', 'enter', 车id, 下注), true);
      assert.equal(甲.vehicleId, null, '上车编排期间不得提前提交 vehicleId');
      推进编排(room, 1200);
      assert.equal(甲.vehicleId, 车id, '上车编排结束才坐进载具');
    }
    const 档 = room.存档('a') as unknown as Record<string, any>;
    assert.deepEqual(档.载具座位, { 载具id: 车id, 座位 }, '玩家快照必须记下人在哪辆车、哪个座位');
    const 块 = 档.载具块[车id];
    assert.ok(块, '街面车必须并进载具块，否则重连找不到车');
    assert.deepEqual(块.座位占用, [{ 座位, 玩家id: 'a' }]);
    assert.equal(块.归属玩家, null, '街面车不是玩家资产');
    assert.equal(块.停放状态, '世界');
    assert.equal(块.改装.追踪器, undefined, '不带追踪器，车库建档不会把它当资产车');
    assert.ok(Math.abs(块.位置.x - 0.7) < 1e-6 && Math.abs(块.位置.z) < 1e-6, `块位置必须是车的世界坐标，实测 ${JSON.stringify(块.位置)}`);
  }
});

test('座位链_换座只在目标座位空着时成立_单人车不能把自己挪到副驾', () => {
  const room = new 世界房间('换座房', () => 4_000_000, () => 0.5);
  const 甲 = room.加入('a', '甲', null);
  甲.position = { x: 0, y: 0, z: 0 };
  const 接管 = room.街面接管('a', { x: 0.7, z: 0, heading: 0, 型号: 'sedan', 槽: 1, 拽: false });
  const 车id = (接管 as { vehicleId: string }).vehicleId;
  assert.equal(room.动作('a', 'enter', 车id, 0), true);
  推进编排(room, 1200);
  assert.equal(甲.vehicleId, 车id, '上车编排结束才坐进载具');
  assert.equal(room.动作('a', 'seat'), false, '车只自己一个人时让出驾驶座会把车留成空壳');
  assert.equal(甲.vehicleSeat, 'driver');
  assert.equal(room.动作('a', 'seat', 'driver'), false, '已经在驾驶座，换到驾驶座不是有效换座');
  assert.equal(甲.vehicleSeat, 'driver');
});

test('乘车付费_服务端计价与三类拒绝', () => {
  const room = new 世界房间();
  const 玩家 = room.加入('ride-a', '甲', null);
  玩家.cash = 0;
  玩家.bank = 100000;
  const 目的地 = 解析目的地('shizhongxin')!;
  const 服务 = 乘车服务表;
  const 出租费 = 乘车车费(服务.taxi, 玩家.position, 目的地);

  玩家.vehicleId = 'car-1';
  assert.equal(room.动作('ride-a', 'ride:pay', 'taxi', 出租费, 'shizhongxin', 0), false);
  assert.equal(room.乘车拒绝('ride-a'), 'RIDE_IN_VEHICLE');
  玩家.vehicleId = null;

  玩家.wantedLevel = 2;
  assert.equal(room.动作('ride-a', 'ride:pay', 'taxi', 出租费, 'shizhongxin', 0), false);
  assert.equal(room.乘车拒绝('ride-a'), 'RIDE_WANTED');
  玩家.wantedLevel = 0;

  for (const 金额 of [-1, 0, Number.NaN]) {
    assert.equal(room.动作('ride-a', 'ride:pay', 'taxi', 金额, 'shizhongxin', 0), false);
    assert.equal(room.乘车拒绝('ride-a'), 'RIDE_INVALID_AMOUNT');
  }

  assert.equal(room.动作('ride-a', 'ride:pay', 'taxi', 出租费 - 5, 'shizhongxin', 0), false);
  assert.equal(room.乘车拒绝('ride-a'), 'RIDE_UNDERPAID');
  assert.equal(room.动作('ride-a', 'ride:pay', '飞机', 100000, 'shizhongxin', 0), false);
  assert.equal(room.乘车拒绝('ride-a'), 'RIDE_UNKNOWN_SERVICE');
  assert.equal(room.动作('ride-a', 'ride:pay', 'taxi', 出租费, '不存在', 0), false);
  assert.equal(room.乘车拒绝('ride-a'), 'RIDE_UNKNOWN_SERVICE');
  assert.equal(玩家.bank, 100000, '拒绝时余额不得变化');

  assert.equal(room.动作('ride-a', 'ride:pay', 'taxi', 出租费 + 500, 'shizhongxin', 0), true);
  assert.equal(玩家.bank, 100000 - 出租费);

  玩家.cash = 5000;
  玩家.bank = 50000;
  const 网约费 = 乘车车费(服务.rydeme, 玩家.position, 目的地);
  assert.equal(room.动作('ride-a', 'ride:pay', 'rydeme', 网约费, 'shizhongxin', 0), true);
  assert.equal(玩家.cash, 5000);
  assert.equal(玩家.bank, 50000 - 网约费);

  玩家.cash = 0;
  玩家.bank = 10;
  assert.equal(room.动作('ride-a', 'ride:pay', 'taxi', 出租费, 'shizhongxin', 0), false);
  assert.equal(room.乘车拒绝('ride-a'), 'RIDE_NOT_ENOUGH');
  assert.equal(玩家.bank, 10);
});
