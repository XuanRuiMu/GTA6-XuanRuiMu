import { test } from 'node:test';
import assert from 'node:assert/strict';
import { 世界房间 } from '../../server/world/世界房间.js';
import { 东西道路Z } from '../../shared/domain/罪恶都市世界.js';
import { 街面叙事参数 } from '../../shared/domain/街面叙事参数.js';

type 报案 = { 玩家: string; 事件: string; 完成At: number; 方式: string };

type 行人项 = {
  id: string;
  x: number;
  z: number;
  上X: number;
  上Z: number;
  朝向: number;
  方向X: number;
  方向Z: number;
  出生X: number;
  出生Z: number;
  身体: { 阶段: string; 生命: number; 阶段到: number; 撞击: { 状态: string; 冲击X: number; 冲击Y: number; 冲击Z: number } };
  报案: 报案 | null;
  上次撞: number;
  出生: number;
  司机: boolean;
};

type 内部结构 = {
  车辆: Map<string, { position: { x: number; y: number; z: number }; heading: number }>;
  街面行人: Map<string, 行人项>;
  events: Array<{ type: string; actorId?: string; targetId?: string; payload?: Record<string, unknown> }>;
  登记犯罪事件(类型: string, 位置: { x: number; y: number; z: number }, 玩家: unknown): void;
  打断街面报案(位置: { x: number; y: number; z: number }, 半径: number, 原因: string): void;
};

function 建房间(名称: string) {
  const 时钟 = { 现在: 1_700_000_000_000 };
  const room = new 世界房间(名称, () => 时钟.现在, () => 0.4);
  const 内部 = room as unknown as 内部结构;
  return { 时钟, room, 内部 };
}

const 道路Z = 东西道路Z[0]!;

function 摆车(room: 世界房间, 内部: 内部结构, 玩家id: string, z: number): void {
  const 载具 = 内部.车辆.get('car-1')!;
  载具.position = { x: 100, y: 0, z };
  载具.heading = 0;
  const 玩家 = room.玩家.get(玩家id)!;
  玩家.position = { x: 100, y: 0, z };
  assert.equal(room.动作(玩家id, 'enter', 'car-1'), true);
  assert.equal(玩家.vehicleId, null, '上车编排期间不得提前提交 vehicleId');
  for (let 序 = 0; 序 < 24; 序 += 1) room.推进(0.05);
  assert.equal(玩家.vehicleId, 'car-1', '上车编排结束才坐进载具');
}

function 摆行人(行人: 行人项, x: number, z: number, 朝向 = 0): void {
  行人.x = x;
  行人.z = z;
  行人.上X = x;
  行人.上Z = z;
  行人.朝向 = 朝向;
  行人.方向X = 0;
  行人.方向Z = 1;
  行人.出生X = x;
  行人.出生Z = z;
  行人.报案 = null;
  行人.身体 = { 阶段: '行走', 生命: 100, 阶段到: Number.NEGATIVE_INFINITY, 撞击: { 状态: '站立', 冲击X: 0, 冲击Y: 0, 冲击Z: 0 } };
}

function 开一撞(room: 世界房间, 时钟: { 现在: number }, 速度 = 30, 次数 = 2): void {
  for (let 序 = 0; 序 < 次数; 序 += 1) {
    时钟.现在 += 50;
    assert.equal(room.提交输入('a', { sequence: 序 + 1, clientTime: 序 + 1, moveX: 0, moveY: 1, lookX: 0, lookY: 0, actions: [], speed: 速度, vehicleMode: 'car' }), true);
    room.推进(0.05);
  }
}

function 行人列表(内部: 内部结构): 行人项[] {
  return [...内部.街面行人.values()];
}

test('目击报案_无目击者时犯罪不立案', () => {
  const { room, 内部, 时钟 } = 建房间('目击-无');
  const 玩家 = room.加入('a', '甲', null);
  时钟.现在 += 50;
  room.推进(0.05);
  内部.街面行人.clear();
  内部.登记犯罪事件('kill_ped', { x: 100, y: 0, z: 道路Z }, 玩家);
  时钟.现在 += 10_000;
  room.推进(0.05);
  assert.equal(玩家.wantedLevel, 0, '没有目击者不得立案');
  assert.equal(玩家.crimeRecord.kill_ped, 0, '没有目击者不得写犯罪记录');
  assert.equal(内部.events.filter(项 => 项.type === 'witness:reporting').length, 0);
});

test('目击报案_NPC 看见后二到五秒报案_报案后星级上升', () => {
  const { room, 内部, 时钟 } = 建房间('目击-报案');
  const 玩家 = room.加入('a', '甲', null);
  时钟.现在 += 50;
  room.推进(0.05);
  摆车(room, 内部, 'a', 道路Z - 4);
  const 全部 = 行人列表(内部);
  assert.ok(全部.length >= 2);
  const 受害者 = 全部[0]!;
  const 目击者 = 全部[1]!;
  内部.街面行人.clear();
  内部.街面行人.set(受害者.id, 受害者);
  内部.街面行人.set(目击者.id, 目击者);
  摆行人(受害者, 100, 道路Z - 2);
  摆行人(目击者, 100, 道路Z + 8, Math.PI);
  开一撞(room, 时钟, 30, 2);
  assert.equal(受害者.身体.阶段, '死亡');
  const 报案事件 = 内部.events.filter(项 => 项.type === 'witness:reporting');
  assert.equal(报案事件.length, 1, '必须有一个 NPC 开始报案');
  assert.equal(报案事件[0]!.payload!.行人, 目击者.id);
  assert.equal(报案事件[0]!.payload!.方式, '打电话');
  const 时长 = Number(报案事件[0]!.payload!.完成毫秒);
  assert.ok(时长 >= 街面叙事参数.报案最短毫秒 && 时长 <= 街面叙事参数.报案最长毫秒, `报案时长必须在 2–5 秒，实测 ${时长}`);
  assert.equal(玩家.wantedLevel, 0, '报案完成前不得立案');
  assert.equal(玩家.crimeRecord.kill_ped, 0);
  assert.ok(目击者.报案);

  时钟.现在 = 目击者.报案!.完成At - 1;
  room.推进(0.05);
  assert.equal(玩家.wantedLevel, 0, '未到 2 秒不得立案');

  时钟.现在 = 目击者.报案!.完成At + 1;
  room.推进(0.05);
  assert.equal(玩家.crimeRecord.kill_ped, 1, '报案完成后必须写犯罪记录');
  assert.ok(玩家.wantedLevel >= 1, '报案完成后必须立案');
  assert.ok(内部.events.some(项 => 项.type === 'witness:reported' && 项.actorId === 'a' && 项.payload?.行人 === 目击者.id));
  assert.equal(目击者.报案, null);
});

test('目击报案_打断目击者后星级不上升', () => {
  const { room, 内部, 时钟 } = 建房间('目击-打断');
  const 玩家 = room.加入('a', '甲', null);
  时钟.现在 += 50;
  room.推进(0.05);
  摆车(room, 内部, 'a', 道路Z - 4);
  const 全部 = 行人列表(内部);
  const 受害者 = 全部[0]!;
  const 目击者 = 全部[1]!;
  内部.街面行人.clear();
  内部.街面行人.set(受害者.id, 受害者);
  内部.街面行人.set(目击者.id, 目击者);
  摆行人(受害者, 100, 道路Z - 2);
  摆行人(目击者, 100, 道路Z + 8, Math.PI);
  开一撞(room, 时钟, 30, 2);
  assert.ok(目击者.报案, '先让目击者进入报案');
  内部.打断街面报案({ x: 100, y: 0, z: 道路Z + 8 }, 街面叙事参数.近战打断半径米 + 1, '测试打断');
  assert.equal(目击者.报案, null, '被打断后必须放弃报案');
  assert.ok(内部.events.some(项 => 项.type === 'witness:interrupted' && 项.payload?.行人 === 目击者.id));
  时钟.现在 += 10_000;
  room.推进(0.05);
  assert.equal(玩家.wantedLevel, 0, '打断目击者后星级不得上升');
  assert.equal(玩家.crimeRecord.kill_ped, 0);
});

test('目击报案_同时最多三名目击者', () => {
  const { room, 内部 } = 建房间('目击-名额');
  const 玩家 = room.加入('a', '甲', null);
  内部.街面行人.clear();
  const 全部 = [...Array(8)].map((_, 序) => {
    const 行人: 行人项 = {
      id: `测试行人-${序}`,
      x: 100 + Math.cos(序) * 8,
      z: 道路Z + Math.sin(序) * 8,
      上X: 100 + Math.cos(序) * 8,
      上Z: 道路Z + Math.sin(序) * 8,
      朝向: 0,
      方向X: 0,
      方向Z: 1,
      出生X: 100,
      出生Z: 道路Z,
      身体: { 阶段: '行走', 生命: 100, 阶段到: Number.NEGATIVE_INFINITY, 撞击: { 状态: '站立', 冲击X: 0, 冲击Y: 0, 冲击Z: 0 } },
      报案: null,
      上次撞: Number.NEGATIVE_INFINITY,
      出生: 0,
      司机: false
    };
    行人.朝向 = Math.atan2(100 - 行人.x, 道路Z - 行人.z);
    内部.街面行人.set(行人.id, 行人);
    return 行人;
  });
  内部.登记犯罪事件('kill_ped', { x: 100, y: 0, z: 道路Z }, 玩家);
  const 报案中 = 全部.filter(行人 => 行人.报案 !== null);
  assert.equal(报案中.length, 街面叙事参数.同时报案上限, `同时报案人数必须 ≤3，实测 ${报案中.length}`);
});

test('目击报案_警察在场时走过去的目击者优先于打电话', () => {
  const { room, 内部 } = 建房间('目击-走向警察');
  const 玩家 = room.加入('a', '甲', null);
  内部.街面行人.clear();
  const 警组 = new Map<number, { position: { x: number; y: number; z: number }; heading: number; cooldown: number; 生命: number; 行为: { 状态: string; 计时: number; 警觉: number } }>();
  警组.set(0, { position: { x: 100, y: 0, z: 道路Z + 20 }, heading: 0, cooldown: 0, 生命: 100, 行为: { 状态: '巡逻', 计时: 0, 警觉: 0 } });
  (room as unknown as { 警察: Map<string, typeof 警组> }).警察.set('a', 警组);
  const 目击者: 行人项 = {
    id: '走向警察-1', x: 110, z: 道路Z, 上X: 110, 上Z: 道路Z, 朝向: -Math.PI / 2,
    方向X: 0, 方向Z: 1, 出生X: 110, 出生Z: 道路Z,
    身体: { 阶段: '行走', 生命: 100, 阶段到: Number.NEGATIVE_INFINITY, 撞击: { 状态: '站立', 冲击X: 0, 冲击Y: 0, 冲击Z: 0 } },
    报案: null, 上次撞: Number.NEGATIVE_INFINITY, 出生: 0, 司机: false
  };
  内部.街面行人.set(目击者.id, 目击者);
  内部.登记犯罪事件('kill_ped', { x: 100, y: 0, z: 道路Z }, 玩家);
  assert.ok(目击者.报案);
  assert.equal(目击者.报案!.方式, '走向警察');
});

test('街面观察_客户端上报四级挑衅后服务端立刻报警走目击链路', () => {
  const { room, 内部, 时钟 } = 建房间('目击-客户端观察');
  const 玩家 = room.加入('a', '甲', null);
  时钟.现在 += 50;
  room.推进(0.05);
  const 全部 = 行人列表(内部);
  assert.ok(全部.length >= 1);
  const 目击者 = 全部[0]!;
  内部.街面行人.clear();
  内部.街面行人.set(目击者.id, 目击者);
  摆行人(目击者, 100, 道路Z + 8, Math.PI);
  玩家.position = { x: 100, y: 0, z: 道路Z };
  内部.events.length = 0;
  const 上报 = (room as unknown as { 街面观察上报(id: string, 载荷: unknown): boolean }).街面观察上报.bind(room);
  assert.equal(上报('a', { 观察id: '街面-1', 等级: 4, 持续秒: 12, 位置: { x: 100, y: 0, z: 道路Z }, 对象id: '', 发生于: 时钟.现在 }), true, '客户端上报必须被接受');
  const 街面事件 = 内部.events.filter(项 => 项.type === 'street:right-of-way');
  assert.equal(街面事件.length, 1, '四级上报必须立刻广播街面路权事件');
  assert.equal(街面事件[0]!.payload!.等级, 4);
  assert.equal(街面事件[0]!.payload!.原因, '客户端观察');
  const 报案事件 = 内部.events.filter(项 => 项.type === 'witness:reporting');
  assert.equal(报案事件.length, 1, '报警必须走既有目击链路');
  assert.equal(报案事件[0]!.payload!.犯罪, 'street_obstruction');
  assert.ok(目击者.报案);
  时钟.现在 = 目击者.报案!.完成At + 1;
  room.推进(0.05);
  assert.ok(玩家.wantedLevel >= 1, '报警完成后必须升星');
  assert.ok(内部.events.some(项 => 项.type === 'wanted:changed' && 项.payload?.crime === 'street_obstruction'));
  assert.equal(玩家.crimeRecord.kill_ped, 0, '堵路报警不得伪造击杀记录');
  assert.equal(上报('a', { 观察id: '街面-2', 等级: 9, 持续秒: 1 }), false, '越界等级必须拒绝');
});

test('街面观察_客户端上报三级不触发报警但四级触发后冷却内不重复', () => {
  const { room, 内部, 时钟 } = 建房间('目击-客户端观察冷却');
  const 玩家 = room.加入('a', '甲', null);
  时钟.现在 += 50;
  room.推进(0.05);
  内部.events.length = 0;
  const 上报 = (room as unknown as { 街面观察上报(id: string, 载荷: unknown): boolean }).街面观察上报.bind(room);
  assert.equal(上报('a', { 观察id: '街面-1', 等级: 3, 持续秒: 11 }), true);
  assert.equal(内部.events.filter(项 => 项.type === 'street:right-of-way').length, 0, '三级不得报警');
  assert.equal(上报('a', { 观察id: '街面-2', 等级: 4, 持续秒: 14 }), true);
  assert.equal(内部.events.filter(项 => 项.type === 'street:right-of-way').length, 1);
  时钟.现在 += 5000;
  assert.equal(上报('a', { 观察id: '街面-3', 等级: 4, 持续秒: 15 }), true);
  assert.equal(内部.events.filter(项 => 项.type === 'street:right-of-way').length, 1, '冷却内不得重复报警');
  assert.equal(玩家.wantedLevel, 0, '没有目击者不得立案');
});

test('街面观察_服务端按 D49 逐级广播且回落到通畅', () => {
  const { room, 内部, 时钟 } = 建房间('街面-逐级广播');
  const 玩家 = room.加入('a', '甲', null);
  时钟.现在 += 50;
  room.推进(0.05);
  内部.街面行人.clear();
  玩家.position = { x: 100, y: 0, z: 道路Z };
  const 广播 = () => 内部.events.filter(项 => 项.type === 'street:right-of-way' && 项.payload?.阶段 !== '报警' && 项.payload?.阶段 !== '报警完成');
  const 阶梯 = () => {
    const 序: number[] = [];
    for (const 帧 of 广播()) {
      const 级 = Number(帧.payload!.等级);
      if (序.length === 0 || 序[序.length - 1] !== 级) 序.push(级);
    }
    return 序;
  };
  const 走到 = (秒: number) => {
    for (let 步 = 0; 步 < Math.round(秒 / 0.5); 步 += 1) {
      时钟.现在 += 500;
      room.推进(0.5);
    }
  };
  走到(1);
  assert.deepEqual(阶梯(), [1], '一级减速必须广播');
  assert.equal(广播()[0]!.payload!.阶段, '减速');
  走到(2.5);
  assert.deepEqual(阶梯(), [1, 2], '二级停车排队必须广播');
  assert.ok(广播().some(项 => 项.payload!.阶段 === '停车排队'));
  走到(7);
  assert.deepEqual(阶梯(), [1, 2, 3], '三级司机下车理论必须广播');
  assert.ok(广播().some(项 => 项.payload!.阶段 === '司机下车理论'));
  assert.equal(内部.events.filter(项 => 项.type === 'street:right-of-way' && 项.payload?.阶段 === '报警').length, 0, '三级不得报警');
  走到(3);
  assert.ok(内部.events.some(项 => 项.type === 'street:right-of-way' && 项.payload?.阶段 === '报警' && 项.payload?.等级 === 4), '四级必须进入报警帧');
  玩家.position = { x: 100, y: 0, z: 道路Z + 40 };
  走到(1);
  const 末帧 = 广播().at(-1)!;
  assert.equal(末帧.payload!.等级, 0, '离开路段必须广播解除');
  assert.equal(末帧.payload!.阶段, '通畅');
});

test('街面观察_客户端在车道外自报四级被服务端降为三级', () => {
  const { room, 内部 } = 建房间('街面-上报自证');
  const 玩家 = room.加入('a', '甲', null);
  内部.街面行人.clear();
  玩家.position = { x: 100, y: 0, z: 道路Z + 30 };
  const 上报 = (room as unknown as { 街面观察上报(id: string, 载荷: unknown): boolean }).街面观察上报.bind(room);
  assert.equal(上报('a', { 观察id: '街面-x', 等级: 4, 持续秒: 14 }), true);
  assert.equal(内部.events.filter(项 => 项.type === 'street:right-of-way').length, 0, '车道外自报四级不得立案');
  assert.equal(内部.events.filter(项 => 项.type === 'witness:reporting').length, 0);
  玩家.position = { x: 100, y: 0, z: 道路Z + 6 };
  assert.equal(上报('a', { 观察id: '街面-y', 等级: 4, 持续秒: 15 }), true);
  assert.equal(内部.events.filter(项 => 项.type === 'street:right-of-way').length, 1, '贴近街面（验证半宽内）仍可立案');
});

test('街面观察_街面事件按视野广播给半径内玩家', () => {
  const { room, 内部, 时钟 } = 建房间('街面-视野');
  const 甲 = room.加入('a', '甲', null);
  const 乙 = room.加入('b', '乙', null);
  const 丙 = room.加入('c', '丙', null);
  内部.街面行人.clear();
  时钟.现在 += 50;
  内部.events.length = 0;
  甲.position = { x: 100, y: 0, z: 道路Z };
  乙.position = { x: 100 + 街面叙事参数.路权.广播半径米 - 10, y: 0, z: 道路Z };
  丙.position = { x: 100 + 街面叙事参数.路权.广播半径米 + 40, y: 0, z: 道路Z };
  room.推进(0.05);
  const 帧阵 = 内部.events.filter(项 => 项.type === 'street:right-of-way' && 项.actorId === 'a' && 项.payload?.阶段 === '减速');
  assert.equal(帧阵.length, 1, '站进车道必须广播一级');
  const 收件人 = (room as unknown as { 事件收件人(事件: unknown): string[] }).事件收件人.bind(room);
  const 名单 = 收件人(帧阵[0]);
  assert.ok(名单.includes('a'), '当事玩家必须收到');
  assert.ok(名单.includes('b'), '半径内的其他玩家必须收到（视野广播）');
  assert.ok(!名单.includes('c'), '半径外的玩家不得收到');
});

type 序号器 = { 值: number };

function 走一帧(id: string, room: 世界房间, 时钟: { 现在: number }, 速度: number, 序号: 序号器): void {
  时钟.现在 += 50;
  const 走 = 速度 > 0;
  assert.equal(room.提交输入(id, {
    sequence: 序号.值 += 1,
    clientTime: 时钟.现在,
    moveX: 走 ? 1 : 0,
    moveY: 0,
    lookX: 0,
    lookY: 0,
    actions: [],
    speed: 速度,
    vehicleMode: 'person'
  }), true);
  room.推进(0.05);
}

function 街面状态(room: 世界房间, id: string): { 持续秒: number; 等级: number } | undefined {
  return (room as unknown as { 街面路权: Map<string, { 持续秒: number; 等级: number }> }).街面路权.get(id);
}

function 起步(id: string, room: 世界房间, 时钟: { 现在: number }, 序号: 序号器, 速度 = 0): void {
  room.玩家.get(id)!.position = { x: 100, y: 0, z: 道路Z };
  时钟.现在 += 50;
  room.提交输入(id, { sequence: 序号.值 += 1, clientTime: 时钟.现在, moveX: 速度 > 0 ? 1 : 0, moveY: 0, lookX: 0, lookY: 0, actions: [], speed: 速度, vehicleMode: 'person' });
  room.推进(0.05);
}

test('街面占道_站定十三秒才累积到四级', () => {
  const { room, 内部, 时钟 } = 建房间('街面-静止累积');
  room.加入('a', '甲', null);
  内部.街面行人.clear();
  内部.events.length = 0;
  const 序号 = { 值: 0 };
  起步('a', room, 时钟, 序号);
  for (let 步 = 0; 步 < 40; 步 += 1) 走一帧('a', room, 时钟, 0, 序号);
  const 两秒 = 街面状态(room, 'a')!;
  assert.ok(Math.abs(两秒.持续秒 - 2) < 0.4, `静止 2 秒必须累计到 2 秒，实测 ${两秒.持续秒.toFixed(2)}`);
  assert.equal(两秒.等级, 1);
  for (let 步 = 0; 步 < 230; 步 += 1) 走一帧('a', room, 时钟, 0, 序号);
  const 末 = 街面状态(room, 'a')!;
  assert.ok(末.持续秒 >= 12.8, `静止 13.5 秒必须累计到 13.5 秒，实测 ${末.持续秒.toFixed(2)}`);
  assert.equal(末.等级, 4, '站定到报警阈值必须四级');
  assert.ok(内部.events.some(项 => 项.type === 'street:right-of-way' && 项.payload?.阶段 === '报警'));
});

test('街面占道_沿车道匀速走过十三秒不算占道', () => {
  const { room, 内部, 时钟 } = 建房间('街面-行走不累积');
  room.加入('a', '甲', null);
  内部.街面行人.clear();
  const 序号 = { 值: 0 };
  起步('a', room, 时钟, 序号, 1.4);
  内部.events.length = 0;
  for (let 步 = 0; 步 < 270; 步 += 1) 走一帧('a', room, 时钟, 1.4, 序号);
  const 末 = 街面状态(room, 'a')!;
  assert.ok(末.持续秒 < 0.6, `匀速走过不得累计占道时间，实测 ${末.持续秒.toFixed(2)}`);
  assert.ok(末.等级 <= 1, `匀速走过最多停在减速档，实测等级 ${末.等级}`);
  assert.equal(内部.events.filter(项 => 项.type === 'street:right-of-way' && ['停车排队', '司机下车理论', '报警'].includes(String(项.payload?.阶段))).length, 0, '走过不得进入停车排队及以上');
});

test('街面占道_走走停停按静止时长累计且行走时不清零', () => {
  const { room, 内部, 时钟 } = 建房间('街面-走走停停');
  room.加入('a', '甲', null);
  内部.街面行人.clear();
  内部.events.length = 0;
  const 序号 = { 值: 0 };
  起步('a', room, 时钟, 序号, 1.4);
  for (let 步 = 0; 步 < 40; 步 += 1) 走一帧('a', room, 时钟, 1.4, 序号);
  for (let 步 = 0; 步 < 62; 步 += 1) 走一帧('a', room, 时钟, 0, 序号);
  for (let 步 = 0; 步 < 40; 步 += 1) 走一帧('a', room, 时钟, 1.4, 序号);
  const 中 = 街面状态(room, 'a')!;
  assert.ok(Math.abs(中.持续秒 - 3.1) < 0.5, `走 2 秒 + 停 3.1 秒 + 走 2 秒必须只剩 3.1 秒，实测 ${中.持续秒.toFixed(2)}`);
  assert.equal(中.等级, 2, `三秒静止停在停车排队档，实测持续 ${中.持续秒.toFixed(2)} 等级 ${中.等级}`);
  for (let 步 = 0; 步 < 140; 步 += 1) 走一帧('a', room, 时钟, 0, 序号);
  const 末 = 街面状态(room, 'a')!;
  assert.ok(末.持续秒 >= 10 && 末.持续秒 <= 10.6, `再站 7 秒必须到 10 秒，实测 ${末.持续秒.toFixed(2)}`);
  assert.equal(末.等级, 3, '十秒必须进入司机下车理论');
});

test('街面占道_离开车道按既有衰减归零', () => {
  const { room, 内部, 时钟 } = 建房间('街面-离道衰减');
  const 玩家 = room.加入('a', '甲', null);
  内部.街面行人.clear();
  内部.events.length = 0;
  const 序号 = { 值: 0 };
  起步('a', room, 时钟, 序号);
  for (let 步 = 0; 步 < 120; 步 += 1) 走一帧('a', room, 时钟, 0, 序号);
  assert.ok(街面状态(room, 'a')!.持续秒 > 5);
  玩家.position.z = 道路Z + 30;
  for (let 步 = 0; 步 < 120; 步 += 1) 走一帧('a', room, 时钟, 0, 序号);
  const 末 = 街面状态(room, 'a')!;
  assert.ok(末.持续秒 < 0.2, `离开车道必须衰减归零，实测 ${末.持续秒.toFixed(2)}`);
  assert.equal(末.等级, 0);
});
