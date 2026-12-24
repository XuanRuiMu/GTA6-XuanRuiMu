import { test } from 'node:test';
import assert from 'node:assert/strict';
import { 世界房间 } from '../../server/world/世界房间.js';
import { 协议版本, 兼容协议版本, 协议兼容 } from '../../shared/protocol/消息协议.js';
import { 应用撞击, 空损伤, 汇总损伤, 损伤等级, 规范化损伤, 传导系数 } from '../../shared/domain/车辆损伤.js';

type 载具条目 = { id: string; position: { x: number; y: number; z: number }; heading: number; variant: string; seats?: number; 损伤?: Record<string, number> };
type 房间内部 = { 车辆: Map<string, 载具条目> };

function 新建房间() {
  let 现在 = 3_000_000;
  const 房间 = new 世界房间('多人与潜水测试房', () => 现在, () => 0.5);
  return { 房间, 推进时间(毫秒: number) { 现在 += 毫秒; } };
}

function 内部载具(房间: 世界房间, id: string): 载具条目 {
  return (房间 as unknown as 房间内部).车辆.get(id)!;
}

function 就位(房间: 世界房间, id: string, 点: { x: number; z: number }) {
  const 玩家 = 房间.玩家.get(id);
  assert.ok(玩家);
  玩家.position = { x: 点.x, y: 0, z: 点.z };
}

function 推进编排(房间: 世界房间, 毫秒: number): void {
  const 次数 = Math.max(1, Math.ceil(毫秒 / 50));
  for (let 序 = 0; 序 < 次数; 序 += 1) 房间.推进(0.05);
}

test('同乘_司机与乘客各自落座且服务端记录座位', () => {
  const { 房间 } = 新建房间();
  房间.加入('a', '甲', null);
  房间.加入('b', '乙', null);
  const 车 = 内部载具(房间, 'car-1');
  就位(房间, 'a', 车.position);
  就位(房间, 'b', 车.position);
  assert.equal(房间.动作('a', 'enter', 'car-1'), true);
  assert.equal(房间.玩家.get('a')?.vehicleId, null, '上车编排期间不得提前提交 vehicleId');
  推进编排(房间, 1200);
  assert.equal(房间.玩家.get('a')?.vehicleId, 'car-1', '上车编排结束才坐进载具');
  assert.equal(房间.玩家.get('a')?.vehicleSeat, 'driver');
  assert.equal(房间.动作('b', 'enter', 'car-1', 1), true);
  assert.equal(房间.玩家.get('b')?.vehicleId, null, '上车编排期间不得提前提交 vehicleId');
  推进编排(房间, 1200);
  assert.equal(房间.玩家.get('b')?.vehicleId, 'car-1', '上车编排结束才坐进载具');
  assert.equal(房间.玩家.get('b')?.vehicleSeat, 'passenger');
  const 玩家表 = 房间.快照('a').players;
  assert.equal(玩家表.find(项 => 项.id === 'a')?.vehicleSeat, 'driver');
  assert.equal(玩家表.find(项 => 项.id === 'b')?.vehicleSeat, 'passenger');
  assert.equal(房间.玩家.get('b')?.本地模式, 'person');
});

test('同乘_司机上车编排进行中副驾请求仍落副驾且第二驾驶请求被拒', () => {
  const { 房间 } = 新建房间();
  房间.加入('a', '甲', null);
  房间.加入('b', '乙', null);
  房间.加入('c', '丙', null);
  const 车 = 内部载具(房间, 'car-1');
  for (const id of ['a', 'b', 'c']) 就位(房间, id, 车.position);
  assert.equal(房间.动作('a', 'enter', 'car-1'), true);
  assert.equal(房间.玩家.get('a')?.vehicleId, null, '司机上车编排进行中尚未提交 vehicleId');
  assert.equal(房间.动作('b', 'enter', 'car-1', 1), true, '司机编排进行中副驾请求必须被接受');
  assert.equal(房间.动作('c', 'enter', 'car-1', 0), false, '驾驶座已被编排中司机占用，第二驾驶请求必须被拒');
  assert.equal(房间.动作('c', 'enter', 'car-1'), true, '不指定座位时第三人自动落左座');
  推进编排(房间, 1200);
  assert.equal(房间.玩家.get('a')?.vehicleId, 'car-1');
  assert.equal(房间.玩家.get('a')?.vehicleSeat, 'driver');
  assert.equal(房间.玩家.get('b')?.vehicleId, 'car-1');
  assert.equal(房间.玩家.get('b')?.vehicleSeat, 'passenger', '副驾请求不得被归一成驾驶座');
  assert.equal(房间.玩家.get('c')?.vehicleSeat, 'left', '四座车第三人自动落左座');
  房间.离开('c');
  assert.equal(房间.玩家.has('c'), false);
});

test('同乘_四座依次坐满后第五人被拒', () => {
  const { 房间 } = 新建房间();
  const 编号们 = ['a', 'b', 'c', 'd', 'e'];
  for (const id of 编号们) 房间.加入(id, id, null);
  const 车 = 内部载具(房间, 'car-1');
  const 期望座位 = ['driver', 'passenger', 'left', 'rear'];
  for (let 序 = 0; 序 < 期望座位.length; 序 += 1) {
    const id = 编号们[序]!;
    就位(房间, id, 车.position);
    assert.equal(房间.动作(id, 'enter', 'car-1'), true, `${id} 上车`);
    推进编排(房间, 1200);
    assert.equal(房间.玩家.get(id)?.vehicleSeat, 期望座位[序], `${id} 应落 ${期望座位[序]}`);
  }
  就位(房间, 'e', 车.position);
  assert.equal(房间.动作('e', 'enter', 'car-1'), false, '四座全满必须拒绝');
  assert.equal(房间.玩家.get('e')?.vehicleId, null);
});

test('同乘_单人四座车仍能交互下车', () => {
  const { 房间 } = 新建房间();
  房间.加入('a', '甲', null);
  const 车 = 内部载具(房间, 'car-1');
  就位(房间, 'a', 车.position);
  assert.equal(车.seats, 4);
  assert.equal(房间.动作('a', 'enter', 'car-1'), true);
  推进编排(房间, 1200);
  assert.equal(房间.玩家.get('a')?.vehicleSeat, 'driver');
  assert.equal(房间.动作('a', 'exit'), true, '副驾/左座/后排都空着时司机也必须能下车');
  推进编排(房间, 1200);
  assert.equal(房间.玩家.get('a')?.vehicleId, null);
  assert.equal(房间.玩家.get('a')?.本地模式, 'person');
});

test('同乘_单座自行车不能载客', () => {
  const { 房间 } = 新建房间();
  房间.加入('a', '甲', null);
  房间.加入('b', '乙', null);
  const 车 = 内部载具(房间, 'bike-1');
  就位(房间, 'a', 车.position);
  就位(房间, 'b', 车.position);
  assert.equal(房间.动作('a', 'enter', 'bike-1'), true);
  推进编排(房间, 1200);
  assert.equal(房间.玩家.get('a')?.vehicleId, 'bike-1', '上车编排结束才坐进载具');
  assert.equal(房间.动作('b', 'enter', 'bike-1', 1), false);
});

test('同乘_乘客重连回到原座位', () => {
  const { 房间 } = 新建房间();
  房间.加入('a', '甲', null);
  房间.加入('b', '乙', null);
  const 车 = 内部载具(房间, 'car-1');
  就位(房间, 'a', 车.position);
  就位(房间, 'b', 车.position);
  房间.动作('a', 'enter', 'car-1');
  推进编排(房间, 1200);
  assert.equal(房间.玩家.get('a')?.vehicleId, 'car-1', '上车编排结束才坐进载具');
  assert.equal(房间.玩家.get('a')?.vehicleSeat, 'driver');
  房间.动作('b', 'enter', 'car-1', 1);
  推进编排(房间, 1200);
  assert.equal(房间.玩家.get('b')?.vehicleId, 'car-1', '上车编排结束才坐进载具');
  assert.equal(房间.玩家.get('b')?.vehicleSeat, 'passenger');
  房间.离开('b');
  assert.equal(房间.玩家.has('b'), false);
  const 回来 = 房间.加入('b', '乙', null);
  assert.equal(回来.vehicleId, 'car-1');
  assert.equal(回来.vehicleSeat, 'passenger');
  const 事件 = 房间.取出事件('b').filter(项 => 项.type === 'vehicle:seat-restored');
  assert.equal(事件.length, 1);
});

test('同乘_左座与后排中座重连回到原座位', () => {
  for (const 座位 of ['left', 'rear'] as const) {
    const { 房间 } = 新建房间();
    房间.加入('a', '甲', null);
    房间.加入('b', '乙', null);
    const 车 = 内部载具(房间, 'car-1');
    就位(房间, 'a', 车.position);
    就位(房间, 'b', 车.position);
    assert.equal(房间.动作('a', 'enter', 'car-1'), true);
    推进编排(房间, 1200);
    assert.equal(房间.玩家.get('a')?.vehicleSeat, 'driver');
    assert.equal(房间.动作('b', 'enter', 'car-1', 座位), true, `乙需能坐 ${座位}`);
    推进编排(房间, 1200);
    assert.equal(房间.玩家.get('b')?.vehicleSeat, 座位);
    assert.equal(房间.玩家.get('b')?.本地模式, 'person', `${座位} 不驱动载具`);
    房间.离开('b');
    const 回来 = 房间.加入('b', '乙', null);
    assert.equal(回来.vehicleId, 'car-1');
    assert.equal(回来.vehicleSeat, 座位, `重连必须回到 ${座位}`);
  }
});

test('同乘_四座候选取空座优先驾驶副驾左座后排', () => {
  const { 房间 } = 新建房间();
  for (const id of ['a', 'b', 'c', 'd']) 房间.加入(id, id, null);
  const 车 = 内部载具(房间, 'car-1');
  assert.equal(车.seats, 4, '概念车四座');
  for (const id of ['a', 'b', 'c', 'd']) 就位(房间, id, 车.position);
  房间.动作('a', 'enter', 'car-1');
  推进编排(房间, 1200);
  房间.动作('b', 'enter', 'car-1');
  推进编排(房间, 1200);
  房间.动作('c', 'enter', 'car-1');
  推进编排(房间, 1200);
  房间.动作('d', 'enter', 'car-1');
  推进编排(房间, 1200);
  assert.deepEqual(['a', 'b', 'c', 'd'].map(id => 房间.玩家.get(id)?.vehicleSeat), ['driver', 'passenger', 'left', 'rear']);
  assert.equal(房间.动作('a', 'seat'), false, '四座全满时司机换座无空位必须失败');
  房间.离开('d');
  assert.equal(房间.动作('a', 'seat'), true, '有空位时司机换座由服务端循环找下一个空座并让位');
  assert.equal(房间.玩家.get('a')?.vehicleSeat, 'rear', '从驾驶座循环到后排中座');
  assert.equal(房间.玩家.get('b')?.vehicleSeat, 'driver', '接任者顶到驾驶座');
  assert.equal(房间.玩家.get('c')?.vehicleSeat, 'left');
});

test('同乘_司机掉线时乘客接任驾驶位', () => {
  const { 房间 } = 新建房间();
  房间.加入('a', '甲', null);
  房间.加入('b', '乙', null);
  const 车 = 内部载具(房间, 'car-1');
  就位(房间, 'a', 车.position);
  就位(房间, 'b', 车.position);
  房间.动作('a', 'enter', 'car-1');
  推进编排(房间, 1200);
  assert.equal(房间.玩家.get('a')?.vehicleId, 'car-1', '上车编排结束才坐进载具');
  assert.equal(房间.玩家.get('a')?.vehicleSeat, 'driver');
  房间.动作('b', 'enter', 'car-1', 1);
  推进编排(房间, 1200);
  assert.equal(房间.玩家.get('b')?.vehicleId, 'car-1', '上车编排结束才坐进载具');
  assert.equal(房间.玩家.get('b')?.vehicleSeat, 'passenger');
  房间.离开('a');
  const 乘客 = 房间.玩家.get('b');
  assert.equal(乘客?.vehicleSeat, 'driver');
  assert.equal(乘客?.本地模式, 'car');
  const 交接 = 房间.取出事件('b').filter(项 => 项.type === 'vehicle:driver-taken-over');
  assert.equal(交接.length, 1);
});

test('同乘_司机主动下车也把驾驶位交给乘客', () => {
  const { 房间 } = 新建房间();
  房间.加入('a', '甲', null);
  房间.加入('b', '乙', null);
  const 车 = 内部载具(房间, 'car-1');
  就位(房间, 'a', 车.position);
  就位(房间, 'b', 车.position);
  房间.动作('a', 'enter', 'car-1');
  推进编排(房间, 1200);
  assert.equal(房间.玩家.get('a')?.vehicleId, 'car-1', '上车编排结束才坐进载具');
  assert.equal(房间.玩家.get('a')?.vehicleSeat, 'driver');
  房间.动作('b', 'enter', 'car-1', 1);
  推进编排(房间, 1200);
  assert.equal(房间.玩家.get('b')?.vehicleId, 'car-1', '上车编排结束才坐进载具');
  assert.equal(房间.玩家.get('b')?.vehicleSeat, 'passenger');
  assert.equal(房间.动作('a', 'exit'), true);
  assert.equal(房间.玩家.get('a')?.vehicleId, 'car-1', '下车编排期间仍留在车上');
  推进编排(房间, 1200);
  assert.equal(房间.玩家.get('a')?.vehicleId, null);
  assert.equal(房间.玩家.get('b')?.vehicleSeat, 'driver');
});

test('同乘_司机掉线且无乘客时载具留在原地不卡人', () => {
  const { 房间 } = 新建房间();
  房间.加入('a', '甲', null);
  const 车 = 内部载具(房间, 'car-1');
  就位(房间, 'a', 车.position);
  房间.动作('a', 'enter', 'car-1');
  推进编排(房间, 1200);
  assert.equal(房间.玩家.get('a')?.vehicleId, 'car-1', '上车编排结束才坐进载具');
  房间.离开('a');
  assert.equal(房间.玩家.has('a'), false);
  const 在线占用 = [...房间.玩家.values()].filter(项 => 项.vehicleId === 'car-1');
  assert.equal(在线占用.length, 0);
  assert.ok(Number.isFinite(内部载具(房间, 'car-1').position.x));
});

test('同乘_乘客输入不驱动载具', () => {
  const { 房间 } = 新建房间();
  房间.加入('a', '甲', null);
  房间.加入('b', '乙', null);
  const 车 = 内部载具(房间, 'car-1');
  就位(房间, 'a', 车.position);
  就位(房间, 'b', 车.position);
  房间.动作('a', 'enter', 'car-1');
  推进编排(房间, 1200);
  assert.equal(房间.玩家.get('a')?.vehicleSeat, 'driver', '司机上车编排结束才落座');
  房间.动作('b', 'enter', 'car-1', 1);
  推进编排(房间, 1200);
  assert.equal(房间.玩家.get('b')?.vehicleSeat, 'passenger', '乘客上车编排结束才落座');
  const 起点 = { ...内部载具(房间, 'car-1').position };
  const 输入 = { sequence: 1, clientTime: 1, moveX: 1, moveY: 0, lookX: 0, lookY: 0, actions: [], speed: 30, vehicleMode: 'car' as const };
  房间.提交输入('b', 输入);
  房间.推进(0.1);
  const 后 = 内部载具(房间, 'car-1').position;
  assert.ok(Math.abs(后.x - 起点.x) < 1e-9 && Math.abs(后.z - 起点.z) < 1e-9);
});

test('同潜_两人氧气各自独立计时', () => {
  const { 房间, 推进时间 } = 新建房间();
  const 甲 = 房间.加入('a', '甲', null);
  const 乙 = 房间.加入('b', '乙', null);
  甲.position = { x: -2110, y: 0, z: -5600 };
  乙.position = { x: -2112, y: 0, z: -5602 };
  甲.本地模式 = 'swim';
  乙.本地模式 = 'swim';
  assert.equal(房间.动作('a', 'dive:enter'), true);
  assert.equal(房间.动作('b', 'dive:enter'), true);
  assert.equal(甲.本地模式, 'diving');
  assert.equal(乙.本地模式, 'diving');
  推进时间(5000);
  房间.推进(5);
  assert.ok(甲.氧气 < 60 && 乙.氧气 < 60);
  assert.equal(甲.氧气, 乙.氧气);
  推进时间(5000);
  房间.推进(5);
  assert.ok(甲.氧气 < 56);
});

test('同潜_一人上浮不影响另一人氧气', () => {
  const { 房间 } = 新建房间();
  const 甲 = 房间.加入('a', '甲', null);
  const 乙 = 房间.加入('b', '乙', null);
  甲.position = { x: -2110, y: 0, z: -5600 };
  乙.position = { x: -2112, y: 0, z: -5602 };
  甲.本地模式 = 'swim';
  乙.本地模式 = 'swim';
  房间.动作('a', 'dive:enter');
  房间.动作('b', 'dive:enter');
  房间.推进(3);
  const 甲上浮前氧气 = 甲.氧气;
  assert.equal(房间.动作('b', 'dive:exit'), true);
  assert.notEqual(乙.本地模式, 'diving');
  assert.equal(乙.氧气, 60, '上浮后自己的氧气补满');
  房间.推进(3);
  assert.ok(甲.氧气 < 甲上浮前氧气, '另一人氧气继续消耗');
  assert.equal(乙.氧气, 60);
});

test('同潜_水下状态由服务端判定而不是客户端宣称', () => {
  const { 房间 } = 新建房间();
  const 甲 = 房间.加入('a', '甲', null);
  甲.position = { x: -310, y: 0, z: 163 };
  甲.本地模式 = 'person';
  assert.equal(房间.动作('a', 'dive:enter'), false);
  assert.notEqual(甲.本地模式, 'diving');
  甲.position = { x: -2110, y: 0, z: -5600 };
  甲.本地模式 = 'swim';
  assert.equal(房间.动作('a', 'dive:enter'), true);
  assert.equal(房间.动作('a', 'dive:discover', '不存在的发现点'), false);
});

test('同潜_一人水下另一人地面时只有水下那人扣氧气', () => {
  const { 房间 } = 新建房间();
  const 甲 = 房间.加入('a', '甲', null);
  const 乙 = 房间.加入('b', '乙', null);
  甲.position = { x: -2110, y: 0, z: -5600 };
  甲.本地模式 = 'swim';
  乙.position = { x: -300, y: 0, z: 160 };
  房间.动作('a', 'dive:enter');
  房间.推进(4);
  assert.ok(甲.氧气 < 60);
  assert.equal(乙.氧气, 60);
});

test('车损_五区损伤分别记账且相邻部位有传导', () => {
  const 一次 = 应用撞击(空损伤(), '前', 0.4);
  assert.equal(一次.前, 0.4);
  assert.equal(一次.左, 0.4 * 传导系数);
  assert.equal(一次.右, 0.4 * 传导系数);
  assert.equal(一次.后, 0);
  const 二次 = 应用撞击(一次, '顶', 0.5);
  assert.equal(二次.顶, 0.5);
  assert.equal(二次.前, 0.4);
  assert.ok(汇总损伤(二次) > 汇总损伤(一次));
});

test('车损_等级按损坏度分档', () => {
  assert.equal(损伤等级(空损伤()), '完好');
  assert.equal(损伤等级({ 前: 0.5, 后: 0, 左: 0, 右: 0, 顶: 0 }), '轻损');
  assert.equal(损伤等级({ 前: 1, 后: 1, 左: 0, 右: 0, 顶: 0 }), '重损');
  assert.equal(损伤等级({ 前: 1, 后: 1, 左: 1, 右: 1, 顶: 1 }), '报废');
  assert.deepEqual(规范化损伤({ 前: 2, 后: -3 }).前, 1);
  assert.deepEqual(规范化损伤({ 前: 2, 后: -3 }).后, 0);
});

test('车损_撞击写进快照且房间里其他人看到同一处损坏', () => {
  const { 房间, 推进时间 } = 新建房间();
  房间.加入('a', '甲', null);
  房间.加入('b', '乙', null);
  const 车 = 内部载具(房间, 'car-1');
  就位(房间, 'a', 车.position);
  就位(房间, 'b', 车.position);
  房间.动作('a', 'enter', 'car-1');
  推进编排(房间, 1200);
  assert.equal(房间.玩家.get('a')?.vehicleId, 'car-1', '上车编排结束才坐进载具');
  assert.equal(房间.动作('a', 'vehicle:damage', '左', 0.3), true);
  推进时间(300);
  const 甲视角 = 房间.快照('a').entities.find(项 => 项.id === 'car-1');
  const 乙视角 = 房间.快照('b').entities.find(项 => 项.id === 'car-1');
  assert.equal(甲视角?.损伤?.左, 0.3);
  assert.deepEqual(甲视角?.损伤, 乙视角?.损伤);
  assert.deepEqual(房间.载具损伤('car-1')?.等级, '轻损');
});

test('车损_不在车上或区域非法都不能上报', () => {
  const { 房间 } = 新建房间();
  房间.加入('a', '甲', null);
  const 车 = 内部载具(房间, 'car-1');
  就位(房间, 'a', 车.position);
  assert.equal(房间.动作('a', 'vehicle:damage', '前', 0.5), false);
  房间.动作('a', 'enter', 'car-1');
  推进编排(房间, 1200);
  assert.equal(房间.玩家.get('a')?.vehicleId, 'car-1', '上车编排结束才坐进载具');
  assert.equal(房间.动作('a', 'vehicle:damage', '不存在', 0.5), false);
  assert.equal(房间.动作('a', 'vehicle:damage', '前', 0), false);
  assert.equal(房间.动作('a', 'vehicle:damage', '前', '大'), false);
});

test('车损_同一玩家短时间重复上报被节流', () => {
  const { 房间, 推进时间 } = 新建房间();
  房间.加入('a', '甲', null);
  const 车 = 内部载具(房间, 'car-1');
  就位(房间, 'a', 车.position);
  房间.动作('a', 'enter', 'car-1');
  推进编排(房间, 1200);
  assert.equal(房间.玩家.get('a')?.vehicleId, 'car-1', '上车编排结束才坐进载具');
  assert.equal(房间.动作('a', 'vehicle:damage', '前', 0.2), true);
  assert.equal(房间.动作('a', 'vehicle:damage', '前', 0.2), false);
  推进时间(300);
  assert.equal(房间.动作('a', 'vehicle:damage', '前', 0.2), true);
});

test('快照_只下发附近与有人乘坐的载具', () => {
  const { 房间 } = 新建房间();
  const 甲 = 房间.加入('a', '甲', null);
  甲.position = { ...内部载具(房间, 'car-1').position };
  const 实体表 = 房间.快照('a').entities.map(项 => 项.id);
  assert.ok(实体表.includes('car-1'));
  assert.equal(实体表.includes('boat-1'), false);
  就位(房间, 'a', 内部载具(房间, 'boat-1').position);
  房间.动作('a', 'enter', 'boat-1');
  推进编排(房间, 1200);
  assert.equal(房间.玩家.get('a')?.vehicleId, 'boat-1', '上车编排结束才坐进载具');
  const 上船后 = 房间.快照('a').entities.map(项 => 项.id);
  assert.ok(上船后.includes('boat-1'));
});

test('快照_远处载具有人乘坐时照样下发', () => {
  const { 房间 } = 新建房间();
  const 甲 = 房间.加入('a', '甲', null);
  就位(房间, 'a', 内部载具(房间, 'boat-1').position);
  房间.动作('a', 'enter', 'boat-1');
  推进编排(房间, 1200);
  assert.equal(房间.玩家.get('a')?.vehicleId, 'boat-1', '上车编排结束才坐进载具');
  甲.position = { ...内部载具(房间, 'boat-1').position };
  const 旁观 = 房间.加入('b', '乙', null);
  旁观.position = { x: -3, y: 0, z: 0 };
  const 实体表 = 房间.快照('b').entities.map(项 => 项.id);
  assert.ok(实体表.includes('boat-1'));
});

test('上车拒绝_每类拒绝回明确码', () => {
  const { 房间 } = 新建房间();
  房间.加入('a', '甲', null);
  房间.加入('b', '乙', null);
  const 车 = 内部载具(房间, 'car-1');
  const 远 = 房间.登车拒绝('a', 'car-1', 'driver');
  assert.equal(远?.码, 'TOO_FAR');
  assert.ok((远?.距离米 ?? 0) > 100, `平面距离应远大于登车半径：${String(远?.距离米)}`);
  assert.equal(房间.登车拒绝('a', 'no-such-vehicle', 'driver')?.码, 'VEHICLE_NOT_FOUND');
  就位(房间, 'a', 车.position);
  就位(房间, 'b', 车.position);
  assert.equal(房间.登车拒绝('a', 'car-1', 'driver'), null);
  房间.动作('a', 'enter', 'car-1');
  推进编排(房间, 1200);
  assert.equal(房间.玩家.get('a')?.vehicleId, 'car-1', '上车编排结束才坐进载具');
  assert.equal(房间.登车拒绝('a', 'car-1', 'driver')?.码, 'ALREADY_IN_VEHICLE');
  assert.equal(房间.登车拒绝('b', 'car-1', 'driver')?.码, 'SEAT_TAKEN');
  assert.equal(房间.动作('b', 'enter', 'car-1', 1), true);
  推进编排(房间, 1200);
  assert.equal(房间.玩家.get('b')?.vehicleId, 'car-1', '上车编排结束才坐进载具');
  assert.equal(房间.登车拒绝('b', 'car-1', 'passenger')?.码, 'ALREADY_IN_VEHICLE');
});

test('传送_驾车中被拒_下车后落到地图点且一帧后不被拉回', () => {
  const { 房间 } = 新建房间();
  房间.加入('a', '甲', null);
  const 车 = 内部载具(房间, 'car-1');
  就位(房间, 'a', 车.position);
  assert.equal(房间.动作('a', 'enter', 'car-1'), true);
  推进编排(房间, 1200);
  assert.equal(房间.玩家.get('a')?.vehicleId, 'car-1', '上车编排结束才坐进载具');
  assert.equal(房间.动作('a', 'world:teleport', 'shizhongxin'), false, '驾车时传送应被拒');
  assert.equal(房间.动作('a', 'exit'), true);
  推进编排(房间, 1200);
  assert.equal(房间.玩家.get('a')?.vehicleId, null, '下车编排结束才提交 vehicleId=null');
  assert.equal(房间.动作('a', 'world:teleport', 'shizhongxin'), true);
  const 甲 = 房间.玩家.get('a')!;
  assert.equal(甲.vehicleId, null);
  assert.equal(甲.本地模式, 'person');
  assert.equal(Math.round(甲.position.x), 3000);
  assert.equal(Math.round(甲.position.z), 3800);
  房间.推进(0.05);
  assert.equal(Math.round(房间.玩家.get('a')!.position.x), 3000, '传送后一帧仍应停在落点');
  就位(房间, 'a', 车.position);
  assert.equal(房间.动作('a', 'enter', 'car-1'), true, '完全可以走回载具再上');
});

test('协议_版本随新消息升档且兼容上一版', () => {
  assert.equal(协议版本, 20);
  assert.deepEqual([...兼容协议版本], [9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20]);
  assert.equal(协议兼容(9), true);
  assert.equal(协议兼容(10), true);
  assert.equal(协议兼容(11), true);
  assert.equal(协议兼容(17), true);
  assert.equal(协议兼容(18), true);
  assert.equal(协议兼容(19), true);
  assert.equal(协议兼容(20), true);
  assert.equal(协议兼容(8), false);
  assert.equal(协议兼容(21), false);
});

test('同乘_换座由服务端裁决_驾驶座被占拒绝_司机让位交接_副驾回空驾驶座', () => {
  const { 房间 } = 新建房间();
  房间.加入('a', '甲', null);
  房间.加入('b', '乙', null);
  const 车 = 内部载具(房间, 'car-1');
  就位(房间, 'a', 车.position);
  就位(房间, 'b', 车.position);
  assert.equal(房间.动作('a', 'enter', 'car-1'), true);
  推进编排(房间, 1200);
  assert.equal(房间.玩家.get('a')?.vehicleId, 'car-1', '上车编排结束才坐进载具');
  assert.equal(房间.玩家.get('a')?.vehicleSeat, 'driver');
  assert.equal(房间.动作('b', 'enter', 'car-1', 1), true);
  推进编排(房间, 1200);
  assert.equal(房间.玩家.get('b')?.vehicleId, 'car-1', '上车编排结束才坐进载具');
  assert.equal(房间.玩家.get('b')?.vehicleSeat, 'passenger');
  assert.equal(房间.动作('b', 'seat', 'driver'), false, '驾驶座被占，副驾不能抢');
  assert.equal(房间.玩家.get('b')?.vehicleSeat, 'passenger');
  assert.equal(房间.动作('a', 'seat', 'passenger'), true, '司机可以把方向盘交给车上的人');
  assert.equal(房间.玩家.get('a')?.vehicleSeat, 'passenger');
  assert.equal(房间.玩家.get('a')?.本地模式, 'person');
  assert.equal(房间.玩家.get('b')?.vehicleSeat, 'driver');
  assert.equal(房间.玩家.get('b')?.本地模式, 'car');
  const 甲 = 房间.玩家.get('a')!;
  const 乙 = 房间.玩家.get('b')!;
  乙.vehicleId = null;
  乙.vehicleSeat = 'driver';
  乙.本地模式 = 'person';
  assert.equal(房间.动作('a', 'seat', 'driver'), true, '驾驶座空了，副驾必须能换回去');
  assert.equal(甲.vehicleSeat, 'driver');
  assert.equal(甲.本地模式, 'car');
  assert.equal(甲.vehicleId, 'car-1');
});

test('灯光_只有车里的人能改灯_外人被拒并计数_驾驶者的灯按视野广播', () => {
  const { 房间 } = 新建房间();
  房间.加入('a', '甲', null);
  房间.加入('b', '乙', null);
  房间.加入('c', '丙', null);
  const 车 = 内部载具(房间, 'car-1');
  就位(房间, 'a', 车.position);
  就位(房间, 'b', 车.position);
  const 丙 = 房间.玩家.get('c')!;
  丙.position = { x: 车.position.x + 300, y: 0, z: 车.position.z };
  assert.equal(房间.动作('a', 'enter', 'car-1'), true);
  推进编排(房间, 1200);
  assert.equal(房间.玩家.get('a')?.vehicleId, 'car-1', '上车编排结束才坐进载具');
  assert.equal(房间.玩家.get('a')?.vehicleSeat, 'driver');
  assert.equal(房间.动作('b', 'enter', 'car-1', 1), true);
  推进编排(房间, 1200);
  assert.equal(房间.玩家.get('b')?.vehicleId, 'car-1', '上车编排结束才坐进载具');
  assert.equal(房间.玩家.get('b')?.vehicleSeat, 'passenger');

  assert.equal(房间.动作('c', 'lights', '左', 0), false, '没上车的人不能改别人的灯');
  assert.deepEqual(房间.灯光拒绝信息('c'), { 次数: 1, 码: 'NOT_IN_VEHICLE' }, '拒绝要计数并给明确码');
  assert.equal(房间.动作('c', 'lights', '左', 0), false);
  assert.equal(房间.灯光拒绝信息('c')?.次数, 2, '重复拒绝继续累计');
  assert.equal(房间.灯光快照('car-1'), null, '被拒的请求不得写进车辆灯光状态');

  assert.equal(房间.动作('a', 'lights', '左', 0), true, '驾驶者可以打灯');
  assert.deepEqual(房间.灯光快照('car-1'), { 转向: '左', 双闪: false });
  const 乙收到 = 房间.取出事件('b').filter(项 => 项.type === 'vehicle:lights');
  assert.equal(乙收到.length, 1, '同车副驾必须收到灯光事件');
  assert.deepEqual({ ...乙收到[0]!.payload }, { vehicleId: 'car-1', 转向: '左', 双闪: false, x: Number(车.position.x.toFixed(2)), z: Number(车.position.z.toFixed(2)) });
  const 丙收到 = 房间.取出事件('c').filter(项 => 项.type === 'vehicle:lights');
  assert.equal(丙收到.length, 0, '视野外的玩家不广播');

  assert.equal(房间.动作('b', 'lights', '关', 1), true, '座位上的人（副驾）也能改双闪');
  assert.deepEqual(房间.灯光快照('car-1'), { 转向: '关', 双闪: true });
  const 甲收到 = 房间.取出事件('a').filter(项 => 项.type === 'vehicle:lights');
  assert.equal(甲收到.length, 2, '驾驶者自己那次 + 同车乘客那次都要收到');
  assert.equal(甲收到.at(-1)?.actorId, 'b');
  assert.equal(甲收到.at(-1)?.payload?.双闪, true);
});
