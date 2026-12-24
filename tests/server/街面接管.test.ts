import { test } from 'node:test';
import assert from 'node:assert/strict';
import { 世界房间 } from '../../server/world/世界房间.js';
import { 抢车QTE参数 } from '../../shared/domain/街面接管领域.js';
import { 概念车锚点 } from '../../shared/domain/载具锚点.js';

function 建房间(名称: string) {
  const 时钟 = { 现在: 1_700_000_000_000 };
  const room = new 世界房间(名称, () => 时钟.现在, () => 0.5);
  const 内部 = room as unknown as {
    车辆: Map<string, { variant: string; seats?: number; 型号?: string }>;
    街面行人: Map<string, { id: string; 身体: { 阶段: string }; 司机: boolean }>;
    events: Array<{ type: string; actorId?: string; targetId?: string; payload?: Record<string, unknown> }>;
  };
  return { 时钟, room, 内部 };
}

function 推进编排毫秒(room: 世界房间, 毫秒: number): void {
  const 次数 = Math.max(1, Math.ceil(毫秒 / 50));
  for (let 序 = 0; 序 < 次数; 序 += 1) room.推进(0.05);
}

function 完成QTE(room: 世界房间, 时钟: { 现在: number }, 槽: number, 键 = 'S'): void {
  for (let 序 = 0; 序 < 抢车QTE参数.序列长度; 序 += 1) {
    时钟.现在 += 100;
    assert.equal(room.抢车QTE输入('a', 槽, 键).ok, true, `第 ${序 + 1} 次输入必须被接受`);
  }
}

test('街面接管_行驶车辆先起 QTE_连续正确输入后拽下司机并接管', () => {
  const { room, 内部, 时钟 } = 建房间('街面接管-QTE成功');
  const 甲 = room.加入('a', '甲', null);
  甲.position = { x: 0, y: 0, z: 0 };
  甲.heading = 0;
  const 开始 = 时钟.现在;
  const 结果 = room.街面接管('a', { x: 0.8, z: 0, heading: 0.4, 型号: 'suv', 槽: 7, 拽: true });
  assert.equal(结果.ok, true);
  if (!结果.ok) return;
  assert.equal('qte' in 结果 && 结果.qte, true, '有司机的车必须先进入 QTE，不能瞬移接管');
  assert.ok(甲.vehicleId === null, 'QTE 期间玩家还没上车');
  const 开始事件 = 内部.events.filter(项 => 项.type === 'traffic:qte');
  assert.equal(开始事件.length, 1);
  assert.equal(开始事件[0]!.payload!.阶段, '开始');
  assert.equal(开始事件[0]!.payload!.期望键, 'S');
  assert.ok(Number(开始事件[0]!.payload!.剩余毫秒) <= 3000);

  完成QTE(room, 时钟, 7);
  assert.ok(时钟.现在 - 开始 <= 3000, `全流程必须在 3 秒内，实测 ${时钟.现在 - 开始}`);
  推进编排毫秒(room, 1000);
  assert.equal(甲.vehicleId, null, '拽司机编排期间不得提前提交 vehicleId');
  const 司机 = [...内部.街面行人.values()].filter(项 => 项.司机);
  assert.equal(司机.length, 1, '被拽出的司机必须变成街面 NPC 实体');
  const 拽事件 = 内部.events.filter(项 => 项.type === 'vehicle:carjacked');
  assert.equal(拽事件.length, 1);
  assert.equal(拽事件[0]!.targetId, 司机[0]?.id ?? '', 'vehicle:carjacked 指向被拽司机');
  assert.ok(内部.events.some(项 => 项.type === 'traffic:qte' && 项.payload?.阶段 === '成功'));
  推进编排毫秒(room, 1400);
  assert.ok(String(甲.vehicleId ?? '').startsWith('街面-'), '成功后必须坐进街面载具');
  assert.equal(甲.vehicleSeat, 'driver');
  assert.equal(甲.本地模式, 'car');
  const 载具 = 内部.车辆.get(String(甲.vehicleId))!;
  assert.equal(载具.variant, 'suv');
  assert.equal(载具.seats, 4, '概念车四座');
  assert.equal(甲.wantedLevel, 1, '拽司机下车必须记劫车通缉');
  assert.ok(内部.events.some(项 => 项.type === 'traffic:takeover' && 项.payload?.槽 === 7 && 项.payload?.拽 === true));
});

test('街面接管_QTE 条清空_玩家被拽进车并倒地_之后被扔下车', () => {
  const { room, 内部, 时钟 } = 建房间('街面接管-QTE失败');
  const 甲 = room.加入('a', '甲', null);
  甲.position = { x: 0, y: 0, z: 0 };
  甲.heading = 0;
  const 开始 = 时钟.现在;
  const 结果 = room.街面接管('a', { x: 0.7, z: 0, heading: 0, 型号: 'sedan', 槽: 3, 拽: true });
  assert.equal(结果.ok, true);
  时钟.现在 = 开始 + 抢车QTE参数.总时限毫秒;
  room.推进(0.05);
  assert.equal(甲.alive, true);
  assert.ok(String(甲.vehicleId ?? '').startsWith('街面-'), '失败时玩家必须被拽进车内');
  assert.equal(甲.vehicleSeat, 'driver');
  assert.equal(甲.撞击.状态, '倒地', '被拽进车后必须倒地');
  assert.ok(甲.health < 100, '反抗失败必须受伤');
  const 失败事件 = 内部.events.filter(项 => 项.type === 'traffic:qte' && 项.payload?.阶段 === '失败');
  assert.equal(失败事件.length, 1);
  assert.equal(失败事件[0]!.payload!.失败原因, '条清空');
  assert.ok(内部.events.some(项 => 项.type === 'player:damaged' && 项.actorId === 'a'));

  时钟.现在 += 1700;
  room.推进(0.05);
  assert.equal(甲.vehicleId, null, '硬直结束必须被扔下车');
  assert.equal(甲.撞击.状态, '倒地');
  assert.ok(内部.events.some(项 => 项.type === 'vehicle:exited' && 项.actorId === 'a'));
});

test('街面接管_QTE 耐力耗尽提前失败且冷却三秒', () => {
  const { room, 时钟 } = 建房间('街面接管-QTE耐力');
  const 甲 = room.加入('a', '甲', null);
  甲.position = { x: 0, y: 0, z: 0 };
  (room as unknown as { 抢车耐力: Map<string, number> }).抢车耐力.set('a', 10);
  const 结果 = room.街面接管('a', { x: 0.7, z: 0, heading: 0, 型号: 'sedan', 槽: 4, 拽: true });
  assert.equal(结果.ok, true);
  时钟.现在 += 100;
  assert.equal(room.抢车QTE输入('a', 4, 'W').ok, true);
  assert.equal(甲.撞击.状态, '倒地');
  时钟.现在 += 1700;
  room.推进(0.05);
  assert.equal(甲.vehicleId, null);
  const 冷却 = room.街面接管('a', { x: 0.7, z: 0, heading: 0, 型号: 'sedan', 槽: 5, 拽: true });
  assert.equal(冷却.ok, false);
  if (!冷却.ok) assert.equal(冷却.码, 'TRAFFIC_COOLDOWN');
  时钟.现在 += 1400;
  const 再试 = room.街面接管('a', { x: 0.7, z: 0, heading: 0, 型号: 'sedan', 槽: 6, 拽: true });
  assert.equal(再试.ok, true, '三秒冷却后允许再试');
});

test('街面接管_QTE 期间重复请求与错误槽位都拒绝', () => {
  const { room, 时钟 } = 建房间('街面接管-QTE锁');
  const 甲 = room.加入('a', '甲', null);
  甲.position = { x: 0, y: 0, z: 0 };
  assert.equal(room.街面接管('a', { x: 0.8, z: 0, heading: 0, 型号: 'suv', 槽: 9, 拽: true }).ok, true);
  const 重复 = room.街面接管('a', { x: 0.8, z: 0, heading: 0, 型号: 'suv', 槽: 10, 拽: true });
  assert.equal(重复.ok, false);
  if (!重复.ok) assert.equal(重复.码, 'TRAFFIC_LOCKED');
  const 错槽 = room.抢车QTE输入('a', 8, 'S');
  assert.equal(错槽.ok, false);
  if (!错槽.ok) assert.equal(错槽.码, 'TRAFFIC_NOT_FOUND');
  const 错键 = room.抢车QTE输入('a', 9, 'Q');
  assert.equal(错键.ok, false);
  if (!错键.ok) assert.equal(错键.码, 'TRAFFIC_LOCKED');
  assert.equal(room.抢车QTE输入('missing', 9, 'S').ok, false);
  时钟.现在 += 100;
  assert.equal(room.抢车QTE输入('a', 9, 'S').ok, true);
});

test('街面接管_停车无司机仍瞬移接管_目标不存在太远被占用都有明确失败码', () => {
  const { room } = 建房间('街面接管-无司机');
  const 甲 = room.加入('a', '甲', null);
  甲.position = { x: 0, y: 0, z: 0 };
  const 乙 = room.加入('b', '乙', null);
  乙.position = { x: 0.9, y: 0, z: 0 };
  const 占用 = room.街面接管('a', { x: 1, z: 0, heading: 0, 型号: 'sedan', 槽: 1, 拽: false });
  assert.equal(占用.ok, false);
  if (!占用.ok) {
    assert.equal(占用.码, 'TRAFFIC_OCCUPIED');
    assert.equal(占用.键, '载具.拒绝.载具被占用');
  }
  乙.position = { x: 60, y: 0, z: 60 };
  const 太远 = room.街面接管('a', { x: 9, z: 0, heading: 0, 型号: 'sedan', 槽: 5, 拽: false });
  assert.equal(太远.ok, false);
  if (!太远.ok) assert.equal(太远.码, 'TRAFFIC_TOO_FAR');
  const 无目标 = room.街面接管('a', { x: Number.NaN, z: 0, heading: 0, 型号: 'sedan', 槽: 6, 拽: false });
  assert.equal(无目标.ok, false);
  if (!无目标.ok) assert.equal(无目标.码, 'TRAFFIC_NOT_FOUND');
  const 无司机 = room.街面接管('a', { x: 0.8, z: 0, heading: 0, 型号: 'suv', 槽: 2, 拽: false });
  assert.equal(无司机.ok, true);
  if (无司机.ok) {
    const 载具id = 'vehicleId' in 无司机 ? 无司机.vehicleId : '';
    assert.ok(载具id.startsWith('街面-'), '空车接管必须先落地一辆服务端车');
    assert.ok(甲.vehicleId === null, '空车分支不许直接把玩家塞进驾驶位');
    assert.equal('空车' in 无司机 && 无司机.空车, true);
    assert.equal(room.动作('a', 'enter', 载具id), true, '空车落地后走标准上车');
    assert.equal(甲.vehicleId, null, '上车编排期间必须延迟提交 vehicleId');
    推进编排毫秒(room, 1200);
    assert.equal(甲.vehicleId, 载具id, '上车编排结束才坐进载具');
  }
});

test('街面接管_上车编排期间锁移动且结束时才提交', () => {
  const { room, 时钟 } = 建房间('街面接管-上车延迟提交');
  const 甲 = room.加入('a', '甲', null);
  甲.position = { x: 0, y: 0, z: 0 };
  const 结果 = room.街面接管('a', { x: 0.8, z: 0, heading: 0, 型号: 'sedan', 槽: 2, 拽: false });
  assert.equal(结果.ok, true);
  if (!结果.ok) return;
  const 载具id = 'vehicleId' in 结果 ? 结果.vehicleId : '';
  assert.equal(room.动作('a', 'enter', 载具id), true);
  assert.equal(甲.vehicleId, null, '上车编排期间不得提前提交 vehicleId');
  const 起点 = { ...甲.position };
  for (let 序 = 0; 序 < 10; 序 += 1) {
    时钟.现在 += 50;
    room.提交输入('a', { sequence: 序 + 1, clientTime: 序 + 1, moveX: 0, moveY: 1, lookX: 0, lookY: 0, actions: [], speed: 5, vehicleMode: 'person' });
    room.推进(0.05);
  }
  assert.ok(Math.hypot(甲.position.x - 起点.x, 甲.position.z - 起点.z) < 1e-9, '编排期间锁移动');
  assert.equal(甲.vehicleId, null, '未到编排结束仍不提交');
  推进编排毫秒(room, 800);
  assert.equal(甲.vehicleId, 载具id, '编排结束提交 vehicleId');
  assert.equal(甲.本地模式, 'car');
  assert.equal(甲.vehicleSeat, 'driver');
  const 事件 = (room as unknown as { events: Array<{ type: string; actorId?: string }> }).events;
  assert.ok(事件.some(项 => 项.type === 'vehicle:entered' && 项.actorId === 'a'));
});

test('街面接管_下车落点按锚点门外且编排结束才落地', () => {
  const { room } = 建房间('街面接管-下车落点');
  const 甲 = room.加入('a', '甲', null);
  甲.position = { x: 0, y: 0, z: 0 };
  const 结果 = room.街面接管('a', { x: 0.8, z: 0, heading: 0, 型号: 'sedan', 槽: 2, 拽: false });
  assert.equal(结果.ok, true);
  if (!结果.ok) return;
  const 载具id = 'vehicleId' in 结果 ? 结果.vehicleId : '';
  assert.equal(room.动作('a', 'enter', 载具id), true);
  推进编排毫秒(room, 1200);
  assert.equal(甲.vehicleId, 载具id);
  assert.equal(room.动作('a', 'exit'), true);
  assert.equal(甲.vehicleId, 载具id, '下车编排期间仍留在车上');
  推进编排毫秒(room, 1200);
  assert.equal(甲.vehicleId, null, '下车编排结束才提交 vehicleId=null');
  assert.equal(甲.本地模式, 'person');
  const 载具 = (room as unknown as { 车辆: Map<string, { position: { x: number; z: number } }> }).车辆.get(载具id)!;
  assert.ok(Math.abs(甲.position.x - (载具.position.x + 概念车锚点.门外.侧移米)) < 0.05, `落点应在锚点门外侧移 ${概念车锚点.门外.侧移米}，实测 ${甲.position.x}`);
  assert.ok(Math.abs(甲.position.z - (载具.position.z + 概念车锚点.门外.前后米)) < 0.05, `落点应在锚点门外前后 ${概念车锚点.门外.前后米}，实测 ${甲.position.z}`);
  const 事件 = (room as unknown as { events: Array<{ type: string; actorId?: string }> }).events;
  assert.ok(事件.some(项 => 项.type === 'vehicle:exited' && 项.actorId === 'a'));
});

test('街面接管_目标过远与冷却与在车状态拒绝', () => {
  const { room, 时钟 } = 建房间('街面接管-冷却');
  const 甲 = room.加入('a', '甲', null);
  甲.position = { x: 0, y: 0, z: 0 };
  const 远景 = room.街面接管('a', { x: 8, z: 0, heading: 0, 型号: 'taxi', 槽: 4, 拽: true });
  assert.equal(远景.ok, false);
  if (!远景.ok) assert.equal(远景.码, 'TRAFFIC_TOO_FAR');
  const 首次 = room.街面接管('a', { x: 0.6, z: 0, heading: 0, 型号: 'taxi', 槽: 4, 拽: false });
  assert.equal(首次.ok, true);
  if (首次.ok) {
    const 载具id = 'vehicleId' in 首次 ? 首次.vehicleId : '';
    assert.equal(room.动作('a', 'enter', 载具id), true);
    推进编排毫秒(room, 1200);
    assert.ok(甲.vehicleId === 载具id);
  }
  const 在车 = room.街面接管('a', { x: 0.6, z: 0, heading: 0, 型号: 'taxi', 槽: 5, 拽: false });
  assert.equal(在车.ok, false);
  if (!在车.ok) assert.equal(在车.码, 'TRAFFIC_LOCKED');
  assert.equal(room.动作('a', 'exit'), true);
  推进编排毫秒(room, 1200);
  assert.equal(甲.vehicleId, null);
  const 冷却 = room.街面接管('a', { x: 甲.position.x, z: 甲.position.z, heading: 0, 型号: 'taxi', 槽: 6, 拽: false });
  assert.equal(冷却.ok, false);
  if (!冷却.ok) assert.equal(冷却.码, 'TRAFFIC_COOLDOWN');
  时钟.现在 += 3100;
  const 再试 = room.街面接管('a', { x: 甲.position.x + 0.5, z: 甲.position.z, heading: 0, 型号: 'taxi', 槽: 7, 拽: false });
  assert.equal(再试.ok, true);
});

test('街面接管_QTE 期间冻结移动且时间条连续推送', () => {
  const { room, 内部, 时钟 } = 建房间('街面接管-QTE冻结');
  const 甲 = room.加入('a', '甲', null);
  甲.position = { x: 0, y: 0, z: 0 };
  assert.equal(room.街面接管('a', { x: 0.8, z: 0, heading: 0, 型号: 'suv', 槽: 11, 拽: true }).ok, true);
  const 起点 = { ...甲.position };
  for (let 序 = 0; 序 < 10; 序 += 1) {
    时钟.现在 += 50;
    assert.equal(room.提交输入('a', { sequence: 序 + 1, clientTime: 序 + 1, moveX: 0, moveY: 1, lookX: 0, lookY: 0, actions: [], speed: 5, vehicleMode: 'person' }), true);
    room.推进(0.05);
  }
  assert.ok(Math.hypot(甲.position.x - 起点.x, 甲.position.z - 起点.z) < 1e-9, 'QTE 期间玩家不得被移动输入带离');
  const 进行事件 = 内部.events.filter(项 => 项.type === 'traffic:qte' && 项.payload?.阶段 === '进行');
  const 剩余序列 = 进行事件.map(项 => Number(项.payload?.剩余毫秒));
  assert.ok(剩余序列.length >= 3, `时间条必须连续推送，实测 ${剩余序列.length} 次`);
  assert.ok(new Set(剩余序列).size >= 3, `剩余毫秒必须变化，实测 ${JSON.stringify(剩余序列)}`);
  完成QTE(room, 时钟, 11);
  推进编排毫秒(room, 2400);
  assert.equal(String(甲.vehicleId ?? '').startsWith('街面-'), true);
});
