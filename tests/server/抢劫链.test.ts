import { test } from 'node:test';
import assert from 'node:assert/strict';
import { 世界房间 } from '../../server/world/世界房间.js';
import { 初始玩家存档 } from '../../shared/domain/玩家状态.js';
import { 商店表 } from '../../shared/domain/商店实体.js';
import { 存取参数 } from '../../shared/domain/经济领域.js';
import { 解析客户端消息 } from '../../shared/protocol/消息协议.js';

const 便利店 = 商店表['BianLiDian'];
const 当铺 = 商店表['DangPu'];
const 珠宝店 = 商店表['ZhuBaoDian'];

function 持枪存档(现金: number = 1000) {
  return { ...初始玩家存档(), cash: 现金, weapons: { fists: { magazine: 0, reserve: 0 }, pistol: { magazine: 12, reserve: 12 } }, currentWeapon: 'pistol' as const };
}

function 新建房间() {
  let 现在 = 1000000;
  const 房间 = new 世界房间('测试房间', () => 现在, () => 0.5);
  return {
    房间,
    推进时间(毫秒: number) { 现在 += 毫秒; },
    移时(毫秒: number) { 现在 += 毫秒; },
    当前() { return 现在; }
  };
}

test('抢劫链_便利店全流程服务端判定并自动完成抢劫任务', () => {
  const { 房间, 推进时间 } = 新建房间();
  const 玩家 = 房间.加入('p1', '甲', 持枪存档(1000));
  房间.玩家.get('p1')!.position = { x: -1858.3, y: 0, z: -2986.6 };
  assert.equal(房间.动作('p1', 'mission:accept', 'welcome-vice-city'), true);
  房间.推进(0.05);
  房间.推进(0.05);
  assert.equal(玩家.missionProgress['welcome-vice-city'], 2);
  房间.玩家.get('p1')!.position = { x: 便利店.x, y: 0, z: 便利店.z };
  assert.equal(房间.动作('p1', 'mission:accept', 'heist-shop'), true);
  assert.equal(房间.动作('p1', 'rob:start', 'BianLiDian'), true);
  assert.equal(玩家.wantedLevel, 2);
  assert.equal(房间.动作('p1', 'rob:phase', 'cashier'), false);
  推进时间(便利店.收银.收银毫秒);
  assert.equal(房间.动作('p1', 'rob:phase', 'cashier'), true);
  assert.equal(玩家.missionProgress['heist-shop'], 2);
  const 收银后总额 = 玩家.cash + 玩家.bank;
  assert.ok(收银后总额 >= 1000 + 750 + 便利店.收银.收入下限 + 1500);
  assert.ok(玩家.cash <= 9999);
  assert.equal((房间.快照('p1').self?.抢劫 as Record<string, unknown> | null | undefined)?.阶段, '监控');
  推进时间(便利店.监控毫秒);
  assert.equal(房间.动作('p1', 'rob:phase', 'hack'), true);
  const 便利店快照 = () => 房间.快照('p1').self?.抢劫 as Record<string, unknown> | null | undefined;
  assert.equal(便利店快照()?.阶段, '保险箱');
  房间.玩家.get('p1')!.position = { x: 便利店.保险箱!.x, y: 0, z: 便利店.保险箱!.z };
  for (let 次 = 0; 次 < 20 && 便利店快照()?.阶段 === '保险箱'; 次++) {
    推进时间(1000);
    const 快照 = 便利店快照();
    if (!快照 || 快照.阶段 !== '保险箱') break;
    assert.equal(房间.动作('p1', 'rob:phase', 'box:500'), true);
  }
  房间.玩家.get('p1')!.position = { x: 便利店.x, y: 0, z: 便利店.z };
  assert.equal(便利店快照()?.阶段, '赃物');
  assert.equal(房间.动作('p1', 'rob:phase', 'loot'), true);
  assert.ok(玩家.cash + 玩家.bank >= 收银后总额 + 便利店.赃物下限);
  assert.equal((房间.快照('p1').self?.抢劫 as Record<string, unknown> | null | undefined)?.阶段, '逃亡');
  房间.玩家.get('p1')!.position = { x: 便利店.x + 便利店.radius + 8, y: 0, z: 便利店.z };
  房间.推进(0.05);
  assert.equal(房间.快照('p1').self?.抢劫, null);
  const 事件 = 房间.取出事件();
  assert.ok(事件.some(条目 => 条目.type === 'rob:started'));
  assert.ok(事件.some(条目 => 条目.type === 'rob:escaped'));
  assert.ok(事件.some(条目 => 条目.type === 'mission:completed' && 条目.payload?.missionId === 'heist-shop'));
  assert.equal(房间.动作('p1', 'rob:start', 'BianLiDian'), false);
  const 商店快照 = 房间.快照('p1').room?.商店 as Record<string, { 状态: string }> | undefined;
  assert.equal(商店快照?.['BianLiDian']?.状态, '关门补货');
  推进时间(便利店.补货毫秒 + 1);
  房间.推进(0.05);
  const 恢复后快照 = 房间.快照('p1').room?.商店 as Record<string, { 状态: string }> | undefined;
  assert.equal(恢复后快照?.['BianLiDian']?.状态, '营业');
  房间.玩家.get('p1')!.position = { x: 便利店.x, y: 0, z: 便利店.z };
  assert.equal(房间.动作('p1', 'rob:start', 'BianLiDian'), true);
});

test('抢劫链_无持械或不在门口或无会话动作被拒绝', () => {
  const { 房间 } = 新建房间();
  const 空手 = 房间.加入('p1', '甲', null);
  房间.玩家.get('p1')!.position = { x: 便利店.x, y: 0, z: 便利店.z };
  assert.equal(房间.动作('p1', 'rob:start', 'BianLiDian'), false);
  assert.equal(房间.动作('p1', 'rob:phase', 'cashier'), false);
  房间.加入('p2', '乙', 持枪存档());
  房间.玩家.get('p2')!.position = { x: 便利店.x + 100, y: 0, z: 便利店.z };
  assert.equal(房间.动作('p2', 'rob:start', 'BianLiDian'), false);
  房间.玩家.get('p2')!.position = { x: 便利店.x, y: 0, z: 便利店.z };
  assert.equal(房间.动作('p2', 'rob:start', 'BianLiDian'), true);
  assert.equal(房间.动作('p2', 'rob:phase', 'box'), false);
  assert.equal(房间.动作('p2', 'rob:phase', 'cashier'), false);
  assert.equal(空手.cash, 500);
});

test('抢劫链_前置未完成不能接后续抢劫任务', () => {
  const { 房间 } = 新建房间();
  房间.加入('p1', '甲', 持枪存档());
  assert.equal(房间.动作('p1', 'mission:accept', 'heist-pawn'), false);
  assert.equal(房间.动作('p1', 'mission:accept', 'heist-vault'), false);
});

test('抢劫链_任务进行中禁止传送与上车中断抢劫', () => {
  const { 房间 } = 新建房间();
  const 玩家 = 房间.加入('p1', '甲', 持枪存档());
  房间.玩家.get('p1')!.position = { x: 便利店.x, y: 0, z: 便利店.z };
  assert.equal(房间.动作('p1', 'mission:accept', 'welcome-vice-city'), true);
  assert.equal(房间.动作('p1', 'rob:start', 'BianLiDian'), true);
  房间.玩家.get('p1')!.传送冷却到 = 0;
  assert.equal(房间.动作('p1', 'world:teleport', 'haibin'), false);
  const 车 = (房间 as unknown as { 车辆: Map<string, { id: string; position: { x: number; y: number; z: number } }> }).车辆.get('car-1');
  assert.ok(车);
  房间.玩家.get('p1')!.position = { ...车.position };
  assert.equal(房间.动作('p1', 'enter', 车.id), true);
  assert.equal(玩家.vehicleId, null, '上车编排期间不得提前提交 vehicleId');
  房间.推进(0.05);
  assert.ok(房间.快照('p1').self?.抢劫, '上车编排期间还没坐进载具，抢劫尚未中断');
  for (let 序 = 0; 序 < 24; 序 += 1) 房间.推进(0.05);
  assert.equal(玩家.vehicleId, 车.id, '上车编排结束才坐进载具');
  assert.equal(房间.快照('p1').self?.抢劫, null);
  assert.equal(玩家.alive, true);
});

test('银行_存取只动口袋现金且受口袋上限约束', () => {
  const { 房间 } = 新建房间();
  const 玩家 = 房间.加入('p1', '甲', { ...初始玩家存档(), cash: 9999, bank: 200000 });
  房间.玩家.get('p1')!.position = { x: -1851, y: 0, z: -2980 };
  assert.equal(房间.动作('p1', 'bank:deposit', 100000), false, '存款不能超过随身现金');
  assert.equal(房间.动作('p1', 'bank:deposit', 存取参数.单笔上限 + 1), false);
  assert.equal(房间.动作('p1', 'bank:deposit', 0), false);
  assert.equal(房间.动作('p1', 'bank:deposit', 1.5), false);
  assert.equal(玩家.cash, 9999);
  assert.equal(房间.动作('p1', 'bank:deposit', 9999), true);
  assert.equal(看到存款(房间, 'p1'), 209999);
  assert.equal(玩家.cash, 0);
  assert.equal(房间.动作('p1', 'bank:withdraw', 10000), false, '取款不得超过口袋上限');
  assert.equal(房间.动作('p1', 'bank:withdraw', 9999), true);
  assert.equal(玩家.cash, 9999);
  assert.equal(房间.动作('p1', 'bank:withdraw', 1), false, '口袋已满不能再取');
  function 看到存款(房间: 世界房间, id: string): number {
    return Number(房间.快照(id).self?.bank ?? 0);
  }
});

test('当铺_卖出武器回收且只能在当铺', () => {
  const { 房间 } = 新建房间();
  const 玩家 = 房间.加入('p1', '甲', 持枪存档(500));
  房间.玩家.get('p1')!.position = { x: 便利店.x, y: 0, z: 便利店.z };
  assert.equal(房间.动作('p1', 'shop:sell', 'pistol'), false);
  房间.玩家.get('p1')!.position = { x: 当铺.x, y: 0, z: 当铺.z };
  assert.equal(房间.动作('p1', 'shop:sell', 'pistol'), true);
  assert.equal(玩家.cash, 750);
  assert.equal(玩家.weapons.pistol, undefined);
  assert.equal(玩家.weapon, 'fists');
  assert.equal(房间.动作('p1', 'shop:sell', 'pistol'), false);
});

test('抢劫链_离开房间中断抢劫并触发补货', () => {
  const { 房间 } = 新建房间();
  房间.加入('p1', '甲', 持枪存档());
  房间.玩家.get('p1')!.position = { x: 便利店.x, y: 0, z: 便利店.z };
  assert.equal(房间.动作('p1', 'rob:start', 'BianLiDian'), true);
  房间.加入('p2', '乙', null);
  房间.离开('p1');
  const 商店 = 房间.快照('p2').room?.商店 as Record<string, { 状态: string }> | undefined;
  assert.equal(商店?.['BianLiDian']?.状态, '关门补货');
});

test('抢劫链_控场冻结警卫并延后警察到场', () => {
  const { 房间, 推进时间 } = 新建房间();
  房间.加入('p1', '甲', 持枪存档());
  房间.玩家.get('p1')!.position = { x: 珠宝店.x, y: 0, z: 珠宝店.z };
  assert.equal(房间.动作('p1', 'rob:start', 'ZhuBaoDian'), true);
  assert.equal(房间.动作('p1', 'rob:phase', 'control'), true);
  const 控场事件 = 房间.取出事件().find(条目 => 条目.type === 'shop:calmed');
  assert.equal(控场事件?.payload?.人质, Math.min(6, 珠宝店.店员数 + 珠宝店.路人数));
  const 取警卫 = () => 房间.快照('p1').entities.find(实体 => 实体.id === 'guard-ZhuBaoDian-0')!.position;
  const 起点 = { x: 取警卫().x, z: 取警卫().z };
  房间.推进(0.05);
  assert.equal(房间.快照('p1').entities.some(实体 => 实体.variant === 'police'), false);
  房间.推进(1);
  assert.equal(取警卫().x, 起点.x);
  assert.equal(取警卫().z, 起点.z);
  推进时间(12010);
  房间.推进(0.05);
  const 失效事件 = 房间.取出事件();
  assert.ok(失效事件.some(条目 => 条目.type === 'rob:control_lost' && 条目.payload?.reason === '超时'));
  assert.equal(房间.快照('p1').entities.some(实体 => 实体.variant === 'police'), true);
  推进时间(600);
  房间.推进(0.05);
  assert.ok(房间.取出事件().some(条目 => 条目.type === 'shop:fled'));
  assert.ok(Math.hypot(取警卫().x - 起点.x, 取警卫().z - 起点.z) > 0.05);
  const 商店快照 = 房间.快照('p1').room?.商店 as Record<string, { 警卫?: string }> | undefined;
  assert.equal(商店快照?.['ZhuBaoDian']?.警卫, '追击');
});

test('抢劫链_监控连续错过窗口判负且店铺关门', () => {
  const { 房间, 推进时间 } = 新建房间();
  const 玩家 = 房间.加入('p1', '甲', 持枪存档());
  房间.玩家.get('p1')!.position = { x: 珠宝店.x, y: 0, z: 珠宝店.z };
  assert.equal(房间.动作('p1', 'rob:start', 'ZhuBaoDian'), true);
  推进时间(珠宝店.收银.收银毫秒);
  assert.equal(房间.动作('p1', 'rob:phase', 'cashier'), true);
  推进时间(珠宝店.监控毫秒 + 1200 + 1);
  assert.equal(房间.动作('p1', 'rob:phase', 'hack'), false);
  推进时间(珠宝店.监控毫秒 + 1200 + 1);
  assert.equal(房间.动作('p1', 'rob:phase', 'hack'), false);
  推进时间(珠宝店.监控毫秒 + 1200 + 1);
  assert.equal(房间.动作('p1', 'rob:phase', 'hack'), false);
  const 事件 = 房间.取出事件();
  assert.ok(事件.some(条目 => 条目.type === 'rob:failed' && 条目.payload?.reason === '失误过多'));
  assert.ok(事件.some(条目 => 条目.type === 'rob:cutscene' && 条目.payload?.节点 === '失败'));
  assert.equal(房间.快照('p1').self?.抢劫, null);
  const 商店快照 = 房间.快照('p1').room?.商店 as Record<string, { 状态: string }> | undefined;
  assert.equal(商店快照?.['ZhuBaoDian']?.状态, '关门补货');
  assert.equal(玩家.alive, true);
});

test('抢劫链_保险箱超时判负并短封锁', () => {
  const { 房间, 推进时间 } = 新建房间();
  房间.加入('p1', '甲', 持枪存档());
  房间.玩家.get('p1')!.position = { x: 当铺.x, y: 0, z: 当铺.z };
  assert.equal(房间.动作('p1', 'rob:start', 'DangPu'), true);
  推进时间(当铺.收银.收银毫秒);
  assert.equal(房间.动作('p1', 'rob:phase', 'cashier'), true);
  推进时间(当铺.监控毫秒);
  assert.equal(房间.动作('p1', 'rob:phase', 'hack'), true);
  推进时间(Math.round(当铺.保险箱!.开箱毫秒 * 1.5) + 1);
  房间.推进(0.05);
  assert.ok(房间.取出事件().some(条目 => 条目.type === 'rob:failed' && 条目.payload?.reason === '超时'));
  assert.equal(房间.快照('p1').self?.抢劫, null);
  const 商店快照 = 房间.快照('p1').room?.商店 as Record<string, { 状态: string }> | undefined;
  assert.equal(商店快照?.['DangPu']?.状态, '关门补货');
});

test('抢劫链_伪造破解输入被拒且不推进阶段', () => {
  const { 房间, 推进时间 } = 新建房间();
  房间.加入('p1', '甲', 持枪存档());
  房间.玩家.get('p1')!.position = { x: 当铺.x, y: 0, z: 当铺.z };
  assert.equal(房间.动作('p1', 'rob:start', 'DangPu'), true);
  assert.equal(房间.动作('p1', 'rob:phase', 'box:500'), false);
  assert.equal(房间.动作('p1', 'rob:phase', 'box:2000'), false);
  assert.equal(房间.动作('p1', 'rob:phase', 'hack'), false);
  assert.equal(房间.动作('p1', 'rob:phase', 'nope'), false);
  推进时间(当铺.收银.收银毫秒);
  assert.equal(房间.动作('p1', 'rob:phase', 'cashier'), true);
  assert.equal(房间.动作('p1', 'rob:phase', 'hack'), false);
  推进时间(当铺.监控毫秒);
  assert.equal(房间.动作('p1', 'rob:phase', 'hack'), true);
  const 入箱 = 房间.快照('p1').self?.抢劫 as Record<string, unknown>;
  assert.equal(入箱.阶段, '保险箱');
  房间.玩家.get('p1')!.position = { x: 当铺.保险箱!.x, y: 0, z: 当铺.保险箱!.z };
  assert.equal(房间.动作('p1', 'rob:phase', 'box'), false);
  assert.equal(房间.动作('p1', 'rob:phase', 'box:2000'), false);
  assert.equal(房间.动作('p1', 'rob:phase', 'box:1001'), false);
  assert.equal(房间.动作('p1', 'rob:phase', 'box:1000'), false);
  assert.equal((房间.快照('p1').self?.抢劫 as Record<string, unknown>).阶段, '保险箱');
  assert.equal((房间.快照('p1').self?.抢劫 as Record<string, unknown>).保险箱失误, 1);
  assert.equal(解析客户端消息(JSON.stringify({ type: 'rob:phase', phase: 'box:2000' })), null);
  assert.equal(解析客户端消息(JSON.stringify({ type: 'rob:phase', phase: 'box:042' })), null);
  assert.deepEqual(解析客户端消息(JSON.stringify({ type: 'rob:phase', phase: 'box:420' })), { type: 'rob:phase', phase: 'box:420' });
  assert.deepEqual(解析客户端消息(JSON.stringify({ type: 'rob:phase', phase: 'control' })), { type: 'rob:phase', phase: 'control' });
});

test('抢劫链_过场事件覆盖开始保险箱逃亡完成', () => {
  const { 房间, 推进时间 } = 新建房间();
  房间.加入('p1', '甲', 持枪存档());
  房间.玩家.get('p1')!.position = { x: 当铺.x, y: 0, z: 当铺.z };
  assert.equal(房间.动作('p1', 'rob:start', 'DangPu'), true);
  推进时间(当铺.收银.收银毫秒);
  assert.equal(房间.动作('p1', 'rob:phase', 'cashier'), true);
  推进时间(当铺.监控毫秒);
  assert.equal(房间.动作('p1', 'rob:phase', 'hack'), true);
  房间.玩家.get('p1')!.position = { x: 当铺.保险箱!.x, y: 0, z: 当铺.保险箱!.z };
  推进时间(1000);
  assert.equal(房间.动作('p1', 'rob:phase', 'box:500'), true);
  推进时间(1000);
  assert.equal(房间.动作('p1', 'rob:phase', 'box:500'), true);
  assert.equal(房间.动作('p1', 'rob:phase', 'loot'), true);
  房间.玩家.get('p1')!.position = { x: 当铺.x + 当铺.radius + 8, y: 0, z: 当铺.z };
  房间.推进(0.05);
  const 节点 = 房间.取出事件().filter(条目 => 条目.type === 'rob:cutscene').map(条目 => 条目.payload?.节点);
  assert.ok(节点.includes('开始'));
  assert.ok(节点.includes('保险箱'));
  assert.ok(节点.includes('逃亡'));
  assert.ok(节点.includes('完成'));
});

test('抢劫链_当铺逃亡真实步行越过半径后脱身并推送完成过场', () => {
  const { 房间, 推进时间, 当前 } = 新建房间();
  const 现在 = 当前;
  const 存档 = 持枪存档(5000);
  存档.armor = 100;
  存档.health = 100;
  房间.加入('p1', '甲', 存档);
  房间.玩家.get('p1')!.position = { x: 当铺.x, y: 0, z: 当铺.z };
  assert.equal(房间.动作('p1', 'rob:start', 'DangPu'), true);
  推进时间(当铺.收银.收银毫秒);
  assert.equal(房间.动作('p1', 'rob:phase', 'cashier'), true);
  推进时间(当铺.监控毫秒);
  assert.equal(房间.动作('p1', 'rob:phase', 'hack'), true);
  房间.玩家.get('p1')!.position = { x: 当铺.保险箱!.x, y: 0, z: 当铺.保险箱!.z };
  let 提交 = 0;
   const 抢劫快照 = () => 房间.快照('p1').self?.抢劫 as Record<string, unknown> | null | undefined;
  for (let 次 = 0; 次 < 20 && 抢劫快照()?.阶段 === '保险箱'; 次++) {
    推进时间(450);
    const 快照 = 抢劫快照();
    if (!快照 || 快照.阶段 !== '保险箱') break;
    const 指针 = Number(快照.保险箱指针);
    if (Math.abs(指针 - Number(快照.保险箱目标提示)) > 0.08) continue;
    assert.equal(房间.动作('p1', 'rob:phase', `box:${Math.round(指针 * 1000)}`), true);
    提交 += 1;
  }
  assert.ok(提交 >= 1);
  assert.equal(抢劫快照()?.阶段, '赃物');
  房间.玩家.get('p1')!.position = { x: 当铺.x, y: 0, z: 当铺.z };
  assert.equal(房间.动作('p1', 'rob:phase', 'loot'), true);
  assert.equal(抢劫快照()?.阶段, '逃亡');

  房间.玩家.get('p1')!.position = { x: 当铺.x - 4, y: 0, z: 当铺.z + 4 };
  let 序号 = 0;
  let 最远 = 0;
  for (let 次 = 0; 次 < 500; 次++) {
    const 位置 = 房间.玩家.get('p1')!.position;
    const dx = 位置.x - 当铺.x;
    const dz = 位置.z - 当铺.z;
    const 距离值 = Math.hypot(dx, dz);
    最远 = Math.max(最远, 距离值);
    if (距离值 > 当铺.radius + 6) break;
    序号 += 1;
    房间.提交输入('p1', { sequence: 序号, clientTime: 序号, moveX: dx / 距离值 || -1, moveY: dz / 距离值 || 0, lookX: 0, lookY: 0, actions: [], speed: 1.5, vehicleMode: 'person' });
    推进时间(50);
    房间.推进(0.05);
  }
  assert.ok(最远 > 当铺.radius + 6, `最远只有 ${最远}`);
  assert.equal(抢劫快照(), null);
  const 事件 = 房间.取出事件('p1');
  assert.ok(事件.some(条目 => 条目.type === 'rob:escaped'));
  assert.ok(事件.some(条目 => 条目.type === 'rob:cutscene' && 条目.payload?.节点 === '完成'));
  const 商店 = (房间.快照('p1').room?.商店 as Record<string, { 状态: string; 恢复毫秒: number }>)['DangPu']!;
  assert.equal(商店.状态, '关门补货');
  assert.ok(商店.恢复毫秒 - 现在() >= 当铺.补货毫秒 - 1, `恢复毫秒 ${商店.恢复毫秒}`);
});
