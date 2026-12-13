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
  room.玩家.get(玩家id)!.position = { x: 100, y: 0, z };
  assert.equal(room.动作(玩家id, 'enter', 'car-1'), true);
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
