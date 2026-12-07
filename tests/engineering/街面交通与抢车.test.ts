import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { 路面行人警戒, 街面行人警戒参数, 停止距离米 } from '../../shared/domain/街面行人警戒.js';
import { 抢车半径米, 登车半径米, 是否可抢车, 到候选距离, 选最近登车候选 } from '../../shared/domain/登车载具.js';
import { 世界房间 } from '../../server/world/世界房间.js';

const 读 = (相对: string) => readFileSync(new URL(相对, import.meta.url), 'utf8');
const 交通文件 = 读('../../client/world/js/交通.js');
const 客户端文件 = 读('../../client/gameplay/世界客户端.ts');
const 控制器文件 = 读('../../client/world/js/控制器.js');
const 房间文件 = 读('../../server/world/世界房间.ts');
const 服务文件 = 读('../../server/网络/世界服务.ts');
const 协议文件 = 读('../../shared/protocol/消息协议.ts');
const HUD文件 = 读('../../client/ui/游戏HUD.ts');

test('路面行人警戒_站车道正中刹停', () => {
  const 结论 = 路面行人警戒(12, 0.2, 0.86, 2.25, 0.32);
  assert.equal(结论.级别, '刹停');
  assert.equal(结论.鸣笛, true);
  assert.ok(结论.制动距离米 > 8 && 结论.制动距离米 < 10);
});

test('路面行人警戒_停止距离按最大减速度计算_超过抓不住就刹不住', () => {
  assert.equal(停止距离米(0), 0);
  assert.equal(停止距离米(12), 12);
  assert.equal(停止距离米(24), 48);
  assert.equal(停止距离米(-5), 0);
  assert.equal(停止距离米(Number.NaN), Number.POSITIVE_INFINITY);
  assert.equal(路面行人警戒(26, 0.2, 0.86, 2.25, 0.32, 12).级别, '刹停', '23.43m 够停');
  assert.equal(路面行人警戒(12, 0.2, 0.86, 2.25, 0.32, 12).级别, '刹不住', '9.43m 不够停 12m 的停止距离');
  assert.equal(路面行人警戒(12, 0.2, 0.86, 2.25, 0.32, 4).级别, '刹停', '低速 1.33m 停止距离足够');
  assert.equal(路面行人警戒(12, 0.2, 0.86, 2.25, 0.32, 30).级别, '刹不住');
  assert.equal(路面行人警戒(26, 1.7, 0.86, 2.25, 0.32, 12).级别, '放缓', '横向 1.7m 且离得远：放缓');
  assert.equal(路面行人警戒(9, 1.7, 0.86, 2.25, 0.32, 12).级别, '刹不住', '横向 1.7m 但只剩 6.4m，停不下来就不再减速');
});

test('交通_刹不住时不再对玩家跟车制动也不绕行', () => {
  const 加速段 = 交通文件.slice(交通文件.indexOf('function accelerate(v) {'), 交通文件.indexOf('function react(v, dt) {'));
  assert.ok(加速段.includes("const 刹不住 = 警戒.级别 === '刹不住'"));
  assert.ok(加速段.includes('const pg = 刹不住 || (v.panic && v.evadeSide) ? Infinity : playerGap(v, 0)'));
  const 反应段 = 交通文件.slice(交通文件.indexOf('function react(v, dt) {'), 交通文件.indexOf('function calm(v) {'));
  assert.ok(反应段.includes("警戒.级别 !== '刹不住' && d.time * Math.max(1, v.speed) > 停止距离米(v.speed)) dodge(v, d)"), '刹不住时既不跟车也不绕行');
});

test('路面行人警戒_站路中央黄线上也该被看见并鸣笛', () => {
  const 结论 = 路面行人警戒(15, 1.7, 0.86, 2.25, 0.32);
  assert.equal(结论.级别, '放缓', '两车道之间属于放缓而不是继续全速通过');
  assert.equal(结论.鸣笛, true);
});

test('路面行人警戒_人行道与后方行人不受影响', () => {
  assert.equal(路面行人警戒(10, 6.5, 0.86, 2.25, 0.32).级别, '无', '人行道上的行人不得让车流减速');
  assert.equal(路面行人警戒(-8, 0.2, 0.86, 2.25, 0.32).级别, '无', '车尾方向的玩家不算挡路');
  assert.equal(路面行人警戒(街面行人警戒参数.留意前方米 + 5, 0.2, 0.86, 2.25, 0.32).级别, '无');
  assert.equal(路面行人警戒(Number.NaN, 0.2, 0.86, 2.25, 0.32).级别, '无');
});

test('交通_每帧不做行人乘车辆的检测', () => {
  const 加速段 = 交通文件.slice(交通文件.indexOf('function accelerate(v) {'), 交通文件.indexOf('function react(v, dt) {'));
  assert.ok(加速段.includes('路面警示(v)'), '车流减速必须走单点判定');
  const 警示段 = 交通文件.slice(交通文件.indexOf('function 路面警示(v) {'), 交通文件.indexOf('function react(v, dt) {'));
  assert.ok(!警示段.includes('pedestrianSystem'), '路面警示不得遍历行人');
  assert.ok(!警示段.includes('for ('), '路面警示必须 O(1)');
  assert.ok(交通文件.includes("from '../../../shared/domain/街面行人警戒.js'"));
});

test('交通_鸣笛不再依赖撞车预测', () => {
  const 反应段 = 交通文件.slice(交通文件.indexOf('function react(v, dt) {'), 交通文件.indexOf('function calm(v) {'));
  assert.ok(反应段.includes('警戒.级别 !== \'无\''), '站在车道上就该进入警戒，不必等撞车时间窗');
  assert.ok(反应段.includes('警戒.鸣笛'));
  assert.ok(反应段.includes('dodge(v, d)'), '既有绕行必须保留');
});

test('被撞_客户端按服务端撞击状态锁输入并播倒地动作', () => {
  assert.ok(客户端文件.includes("if (this.受撞中 && !this.快照?.self?.vehicleId) { 移动X = 0; 移动Y = 0; 速度 = 0; }"));
  assert.ok(客户端文件.includes("const 受撞状态 = 文本((self as Record<string, unknown>).撞击"));
  assert.ok(客户端文件.includes('this.受撞中 = 本帧受撞中;'));
  assert.ok(控制器文件.includes("受撞状态 === '硬直' ? '受击重'"));
  assert.ok(控制器文件.includes("受撞状态 === '倒地' ? '倒地'"));
  assert.ok(控制器文件.includes("受撞状态 === '恢复' ? '倒地'"));
  assert.ok(交通文件.includes("if (pe.type === 'person' && pe.受撞中 === true) {"), '倒地期间不再与服务端击退抢位置');
  const 受撞段 = 交通文件.slice(交通文件.indexOf("if (pe.type === 'person' && pe.受撞中 === true) {"), 交通文件.indexOf('const pShare = b.mass'));
  assert.ok(!受撞段.includes('reportCollision'), '倒地期间不得每帧重复上报，服务端已接管');
});

test('上车候选_距离与司机决定上车还是抢车', () => {
  const 位置 = { x: 0, z: 0 };
  const 候选 = [{ id: 'car-1', x: 1.2, z: 0 }, { id: 'car-2', x: 3.4, z: 0 }];
  assert.equal(选最近登车候选(位置, 候选)?.id, 'car-1');
  assert.equal(到候选距离(位置, 候选[0]!), 1.2);
  assert.equal(是否可抢车(1.2, true), true, '紧贴车门且有司机 → 抢车');
  assert.equal(是否可抢车(1.2, false), false, '空车不抢');
  assert.equal(是否可抢车(3.4, true), false, '隔着一辆车只算上车');
  assert.ok(抢车半径米 < 登车半径米);
  assert.ok(客户端文件.includes('private 载具交互候选(): 登车交互结论 | null'));
  assert.ok(客户端文件.includes("this.发送('vehicle:carjack', { vehicleId: 候选.id })"));
  assert.ok(客户端文件.includes("seat: 候选.有司机 ? 'passenger' : 'driver'"));
  assert.ok(客户端文件.includes("const 可抢车 = 可登车 && 载具候选?.有司机 === true;"));
  assert.ok(HUD文件.includes("状态.可抢车 === true ? '交互.抢车'"));
  const 载具优先级 = Number((HUD文件.match(/const 载具提示优先级 = (\d+);/) ?? [])[1]);
  const 摊位优先级 = Number((读('../../client/world/js/街道家具.js').match(/const 提示优先级 = (\d+);/) ?? [])[1]);
  const 座位优先级 = Number((读('../../client/world/js/街道家具.js').match(/const 座位提示优先级 = (\d+);/) ?? [])[1]);
  assert.ok(载具优先级 > 摊位优先级 && 载具优先级 > 座位优先级, '车就在手边时上下车/抢车必须压过摊位与长椅提示，否则 E 被吞');
  assert.ok(客户端文件.includes("this.闪烁提示(取文本('提示.抢车成功'))"), '抢车成功要有玩家可见反馈');
  assert.ok(客户端文件.includes("this.闪烁提示(取文本('提示.被拽下车'))"), '被拽下车要有玩家可见反馈');
  assert.ok(!HUD文件.includes('把司机拽下来'), '玩家可见文案不得写进代码');
});

test('抢车_服务端权威裁定与通缉', () => {
  assert.ok(协议文件.includes("{ type: 'vehicle:carjack'; vehicleId: string }"));
  assert.ok(协议文件.includes("if (data.type === 'vehicle:carjack')"));
  assert.ok(服务文件.includes("if (message.type === 'vehicle:carjack') return void 执行动作('carjack', message.vehicleId);"));
  assert.ok(房间文件.includes("if (action === 'carjack' && typeof arg === 'string') return this.拉司机下车(player, arg);"));
  const 抢车段 = 房间文件.slice(房间文件.indexOf('抢车拒绝(id: string'), 房间文件.indexOf('private 上车('));
  assert.ok(抢车段.includes('player.vehicleId || player.本地模式 !== \'person\''), '已在车上的人不能再抢');
  assert.ok(抢车段.includes('距离(player.position, 载具.position) > 抢车半径米'), '服务端二次校验距离');
  assert.ok(抢车段.includes('抢车冷却毫秒'), '同一辆车抢车要有冷却');
  assert.ok(抢车段.includes("this.通缉.get(player.id)?.犯罪('carjack'"), '抢车记劫车通缉');
  assert.ok(抢车段.includes('司机.撞击 = 撞人后状态('), '被拽下的司机复用被撞倒地状态机');
  assert.ok(抢车段.includes("type: 'vehicle:carjacked'"));
});

test('抢车_真房间按服务端状态拒绝', () => {
  const 时钟 = { 现在: 1_700_000_000_000 };
  const room = new 世界房间('抢车房', () => 时钟.现在);
  const 房间内部 = room as unknown as { 车辆: Map<string, unknown> };
  房间内部.车辆.set('car-1', { id: 'car-1', kind: 'vehicle', position: { x: 0, y: 0, z: 0 }, heading: 0, variant: 'sedan', seats: 2 });
  const 甲 = room.加入('a', '甲', null);
  const 乙 = room.加入('b', '乙', null);
  甲.position = { x: 0.4, y: 0, z: 0.2 };
  乙.position = { x: 0.3, y: 0, z: -0.3 };
  assert.equal(room.抢车拒绝('a', 'car-1'), 'NO_DRIVER', '空车抢不到');
  assert.equal(room.动作('b', 'enter', 'car-1', 0), true);
  assert.equal(乙.vehicleId, 'car-1');
  assert.equal(room.抢车拒绝('b', 'car-1'), 'CARJACK_REJECTED', '已经坐在驾驶位的人不能抢自己');
  assert.equal(room.拉司机下车(乙, 'car-1'), false, '自己不能抢自己');
  assert.equal(room.拉司机下车(甲, 'car-1'), true);
  assert.equal(甲.vehicleId, 'car-1');
  assert.equal(甲.vehicleSeat, 'driver');
  assert.equal(乙.vehicleId, null, '司机被拽下车');
  assert.equal(乙.撞击.状态 === '硬直' || 乙.撞击.状态 === '倒地', true, '被拽下的司机必须进入被撞状态机');
  assert.ok(甲.wantedLevel >= 1, '抢车必须涨通缉');
  const 事件表 = (room as unknown as { events: Array<{ type: string }> }).events;
  assert.ok(事件表.some(事件 => 事件.type === 'vehicle:carjacked'));
  assert.equal(room.抢车拒绝('a', 'car-1'), 'CARJACK_REJECTED', '抢完已经在车上了');
});
