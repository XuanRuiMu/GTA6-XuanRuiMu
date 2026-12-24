import { test } from 'node:test';
import assert from 'node:assert/strict';
import { 世界房间 } from '../../server/world/世界房间.js';
import { 东西道路Z } from '../../shared/domain/罪恶都市世界.js';
import { 载具撞人参数, 街面行人参数, 施加街面撞击, 初始化街面行人身体 } from '../../shared/domain/载具撞人领域.js';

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
  报案: unknown;
  上次撞: number;
  出生: number;
  司机: boolean;
};

type 内部结构 = {
  车辆: Map<string, { position: { x: number; y: number; z: number }; heading: number; seats?: number }>;
  街面行人: Map<string, 行人项>;
  events: Array<{ type: string; actorId?: string; targetId?: string; payload?: Record<string, unknown> }>;
};

function 建房间(名称: string, 抽样 = () => 0.5) {
  const 时钟 = { 现在: 1_700_000_000_000 };
  const room = new 世界房间(名称, () => 时钟.现在, 抽样);
  const 内部 = room as unknown as 内部结构;
  return { 时钟, room, 内部 };
}

const 道路Z = 东西道路Z[0]!;

function 上车(房间: 世界房间, 内部: 内部结构, id: string, x: number, z: number): void {
  const 载具 = 内部.车辆.get('car-1')!;
  载具.position = { x, y: 0, z };
  载具.heading = 0;
  const 玩家 = 房间.玩家.get(id)!;
  玩家.position = { x, y: 0, z };
  assert.equal(房间.动作(id, 'enter', 'car-1'), true);
  assert.equal(玩家.vehicleId, null, '上车编排期间不得提前提交 vehicleId');
  for (let 序 = 0; 序 < 24; 序 += 1) 房间.推进(0.05);
  assert.equal(玩家.vehicleId, 'car-1', '上车编排结束才坐进载具');
}

function 驾驶(房间: 世界房间, 时钟: { 现在: number }, id: string, 速度: number, 次数: number): void {
  for (let 序 = 0; 序 < 次数; 序 += 1) {
    时钟.现在 += 50;
    assert.equal(房间.提交输入(id, { sequence: 序 + 1, clientTime: 序 + 1, moveX: 0, moveY: 1, lookX: 0, lookY: 0, actions: [], speed: 速度, vehicleMode: 'car' }), true);
    房间.推进(0.05);
  }
}

function 留一个行人(内部: 内部结构): 行人项 {
  const 全部 = [...内部.街面行人.values()];
  assert.ok(全部.length > 0, '推进后必须生成街面行人');
  const 保留 = 全部[0]!;
  内部.街面行人.clear();
  内部.街面行人.set(保留.id, 保留);
  保留.身体 = 初始化街面行人身体();
  保留.报案 = null;
  return 保留;
}

function 放到车前(行人: 行人项, x: number, z: number, 朝向 = 0): void {
  行人.x = x;
  行人.z = z;
  行人.上X = x;
  行人.上Z = z;
  行人.朝向 = 朝向;
  行人.方向X = 0;
  行人.方向Z = 1;
  行人.出生X = x;
  行人.出生Z = z;
}

test('街面撞人_六米每秒撞倒街面行人并广播档位', () => {
  const { room, 内部, 时钟 } = 建房间('街面撞人-倒地');
  room.加入('a', '甲', null);
  上车(room, 内部, 'a', 100, 道路Z - 4);
  时钟.现在 += 50;
  room.推进(0.05);
  const 行人 = 留一个行人(内部);
  放到车前(行人, 100, 道路Z - 2);
  驾驶(room, 时钟, 'a', 6, 12);
  assert.equal(行人.身体.阶段, '倒地', `六米每秒必须撞倒，实测 ${行人.身体.阶段}`);
  assert.ok(行人.身体.生命 <= 100);
  const 事件 = 内部.events.filter(项 => 项.type === 'vehicle:ped-hit');
  assert.ok(事件.length >= 1, '必须广播 vehicle:ped-hit');
  assert.equal(事件[0]!.payload!.档位, '倒地');
  assert.ok(Number(事件[0]!.payload!.速度) >= 载具撞人参数.轻撞速度 - 0.01, `广播速度应接近 6，实测 ${String(事件[0]!.payload!.速度)}`);
});

test('街面撞人_十四米每秒重伤_三十米每秒致死_并写入犯罪记录', () => {
  const 重伤房 = 建房间('街面撞人-重伤');
  重伤房.room.加入('a', '甲', null);
  上车(重伤房.room, 重伤房.内部, 'a', 100, 道路Z - 5);
  重伤房.时钟.现在 += 50;
  重伤房.room.推进(0.05);
  const 重伤行人 = 留一个行人(重伤房.内部);
  放到车前(重伤行人, 100, 道路Z - 2);
  驾驶(重伤房.room, 重伤房.时钟, 'a', 14, 12);
  assert.equal(重伤行人.身体.阶段, '重伤', `十四米每秒必须重伤，实测 ${重伤行人.身体.阶段}`);

  const 致死房 = 建房间('街面撞人-致死');
  致死房.room.加入('a', '甲', null);
  致死房.room.加入('b', '乙', null);
  上车(致死房.room, 致死房.内部, 'a', 100, 道路Z - 6);
  致死房.room.玩家.get('b')!.position = { x: 100, y: 0, z: 道路Z - 10 };
  致死房.时钟.现在 += 50;
  致死房.room.推进(0.05);
  const 致死行人 = 留一个行人(致死房.内部);
  放到车前(致死行人, 100, 道路Z - 3);
  驾驶(致死房.room, 致死房.时钟, 'a', 30, 12);
  assert.equal(致死行人.身体.阶段, '死亡', `三十米每秒必须致死，实测 ${致死行人.身体.阶段}`);
  const 玩家 = 致死房.room.玩家.get('a')!;
  assert.equal(玩家.crimeRecord.kill_ped, 1, '有目击者时撞死街面行人必须写犯罪记录');
  assert.ok(玩家.wantedLevel >= 1, '有目击者时必须立案');
});

test('街面撞人_无目击者只记事件不立案', () => {
  const { room, 内部, 时钟 } = 建房间('街面撞人-无目击');
  room.加入('a', '甲', null);
  上车(room, 内部, 'a', 100, 道路Z - 4);
  时钟.现在 += 50;
  room.推进(0.05);
  const 行人 = 留一个行人(内部);
  放到车前(行人, 100, 道路Z - 2);
  驾驶(room, 时钟, 'a', 30, 2);
  assert.equal(行人.身体.阶段, '死亡');
  const 玩家 = room.玩家.get('a')!;
  assert.equal(玩家.crimeRecord.kill_ped, 0, '无目击者不得写犯罪记录');
  assert.equal(玩家.wantedLevel, 0, '无目击者不得立案');
  assert.ok(内部.events.some(项 => 项.type === 'vehicle:ped-hit'), '事件本身必须记录');
});

test('街面行人_死亡到时回收_倒地会自行恢复_总数不泄漏', () => {
  const { room, 内部, 时钟 } = 建房间('街面行人-生命周期');
  room.加入('a', '甲', null);
  时钟.现在 += 50;
  room.推进(0.05);
  const 行人 = 留一个行人(内部);
  行人.身体 = 授予死亡(时钟.现在);
  assert.equal(room.街面行人统计().死亡, 1);
  时钟.现在 += (街面行人参数.尸体秒 + 1) * 1000;
  room.推进(0.1);
  assert.equal(内部.街面行人.has(行人.id), false, '尸体必须按时回收');
  assert.ok(room.街面行人统计().回收 >= 1);
  assert.ok(room.街面行人统计().存活 >= 1, '回收后必须补人生成');

  const 再收 = [...内部.街面行人.values()][0]!;
  再收.身体 = 施加街面撞击(初始化街面行人身体(), { 推力X: 0, 推力Y: 0, 推力Z: 4, 速度: 4, 伤害: 20, 硬直毫秒: 300, 倒地毫秒: 0, 方向X: 0, 方向Z: 1, 致死: false }, '倒地', 时钟.现在);
  时钟.现在 += (街面行人参数.倒地秒 + 0.2) * 1000;
  room.推进(0.1);
  assert.equal(再收.身体.阶段, '行走', '倒地超时必须恢复行走');
});

function 授予死亡(现在: number) {
  return 施加街面撞击(初始化街面行人身体(), { 推力X: 0, 推力Y: 0, 推力Z: 0, 速度: 30, 伤害: 200, 硬直毫秒: 0, 倒地毫秒: 0, 方向X: 0, 方向Z: 1, 致死: true }, '致死', 现在);
}

test('街面行人_十分钟碰撞后数量守恒且不超过上限', () => {
  const { room, 内部, 时钟 } = 建房间('街面行人-守恒', () => 0.25);
  room.加入('a', '甲', null);
  room.玩家.get('a')!.position = { x: 100, y: 0, z: 道路Z };
  let 主动致死 = 0;
  let 中期总数 = -1;
  let 中期存活 = -1;
  for (let 步 = 0; 步 < 6000; 步 += 1) {
    时钟.现在 += 100;
    房间推进(room, 步);
    if (步 === 3000) { const 中期 = room.街面行人统计(); 中期总数 = 中期.总数; 中期存活 = 中期.存活; }
    if (步 % 20 === 0) {
      const 候选 = [...内部.街面行人.values()].filter(项 => 项.身体.阶段 !== '死亡');
      if (候选.length > 0) {
        const 目标 = 候选[步 % 候选.length]!;
        if (步 % 40 === 0) {
          目标.身体 = 授予死亡(时钟.现在);
          主动致死 += 1;
        } else {
          目标.身体 = 施加街面撞击(初始化街面行人身体(), { 推力X: 0, 推力Y: 0, 推力Z: 3, 速度: 6, 伤害: 20, 硬直毫秒: 300, 倒地毫秒: 0, 方向X: 0, 方向Z: 1, 致死: false }, '倒地', 时钟.现在);
        }
      }
    }
  }
  assert.ok(主动致死 > 100, `十分钟内必须制造足够多的碰撞，实测 ${主动致死}`);
  const 统计 = room.街面行人统计();
  assert.ok(统计.总数 <= 统计.上限, `总数不得超上限，实测 ${统计.总数}/${统计.上限}`);
  assert.equal(统计.存活, 统计.每玩家, `碰撞后存活人口必须补满，实测 ${统计.存活}/${统计.每玩家}`);
  assert.equal(统计.存活, 中期存活, `十分钟稳态存活不得漂移，实测 ${中期存活} → ${统计.存活}`);
  assert.ok(统计.总数 <= 统计.上限, `总数不得超上限，实测 ${统计.总数}/${统计.上限}`);
  assert.ok(统计.总数 <= 统计.每玩家 + 6, `尸体不得无限堆积，实测 ${统计.总数}`);
  assert.ok(中期总数 <= 统计.上限, '中期总数也不得超上限');
  assert.equal(统计.创建 - 统计.回收, 统计.总数, '创建减回收必须等于当前总数');
  assert.ok(统计.回收 > 0, '十分钟内必须有回收');
  assert.equal(room.玩家.get('a')!.alive, true, '守恒测试期间玩家不得死亡');
});

function 房间推进(room: 世界房间, 步: number): void {
  room.推进(0.1);
  if (步 < 0) assert.ok(true);
}
