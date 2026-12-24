import { test } from 'node:test';
import assert from 'node:assert/strict';
import { 世界房间 } from '../../server/world/世界房间.js';
import { 解析客户端消息 } from '../../shared/protocol/消息协议.js';
import { 转账参数 } from '../../shared/domain/转账领域.js';
import { 队伍参数 } from '../../shared/domain/队伍领域.js';
import { 按编号取锚点 } from '../../shared/domain/地点注册表.js';
import { 按任务取绑定 } from '../../shared/domain/任务地点绑定.js';

function 建房(玩家们: Array<[string, string]>): 世界房间 {
  const 房间 = new 世界房间();
  for (const [id, 名] of 玩家们) 房间.加入(id, 名, null);
  for (const 玩家 of 房间.玩家.values()) 玩家.position = { x: 0, y: 0, z: 0 };
  return 房间;
}

function 推进秒(房间: 世界房间, 秒: number): void {
  const 拍数 = Math.ceil(秒 / 0.05);
  for (let 序号 = 0; 序号 < 拍数; 序号++) 房间.推进(0.05);
}

function 取邀请编号(房间: 世界房间, 玩家id: string): string {
  const 邀请们 = 房间.快照(玩家id).room?.invites as Array<{ id: string; toId: string }> | undefined;
  const 邀请 = 邀请们?.find(项 => 项.toId === 玩家id);
  assert.ok(邀请, '应存在待处理邀请');
  return 邀请!.id;
}

test('经济社交_正常转账双方余额守恒且手续费正确', () => {
  const 房间 = 建房([['a', '甲'], ['b', '乙']]);
  const 甲 = 房间.玩家.get('a')!;
  const 乙 = 房间.玩家.get('b')!;
  甲.bank = 50000;
  乙.bank = 20000;
  const 提交: string[][] = [];
  房间.资金变动提交 = ids => 提交.push([...ids]);
  assert.equal(房间.动作('a', 'bank:transfer', 'b', 10000, '请求-1'), true);
  assert.equal(甲.bank, 50000 - 10000 - 200);
  assert.equal(乙.bank, 20000 + 10000);
  assert.deepEqual(提交, [['a', 'b']]);
  const 事件 = 房间.取出事件('a');
  assert.equal(事件.some(项 => 项.type === 'economy:transfer' && 项.payload?.方向 === '转出'), true);
  assert.equal(房间.取出事件('b').some(项 => 项.type === 'economy:transfer' && 项.payload?.方向 === '转入'), true);
  assert.equal(房间.转账拒绝('a'), null);
});

test('经济社交_转账余额不足回明确拒绝码', () => {
  const 房间 = 建房([['a', '甲'], ['b', '乙']]);
  房间.玩家.get('a')!.bank = 100;
  assert.equal(房间.动作('a', 'bank:transfer', 'b', 10000, '请求-2'), false);
  assert.equal(房间.转账拒绝('a'), 'TRANSFER_INSUFFICIENT_FUNDS');
});

test('经济社交_转账不能给自己', () => {
  const 房间 = 建房([['a', '甲']]);
  房间.玩家.get('a')!.bank = 10000;
  assert.equal(房间.动作('a', 'bank:transfer', 'a', 100, '请求-3'), false);
  assert.equal(房间.转账拒绝('a'), 'TRANSFER_SELF');
});

test('经济社交_转账对方离线拒绝', () => {
  const 房间 = 建房([['a', '甲']]);
  房间.玩家.get('a')!.bank = 10000;
  assert.equal(房间.动作('a', 'bank:transfer', '幽灵', 100, '请求-4'), false);
  assert.equal(房间.转账拒绝('a'), 'TRANSFER_TARGET_MISSING');
});

test('经济社交_转账金额非法拒绝', () => {
  const 房间 = 建房([['a', '甲'], ['b', '乙']]);
  房间.玩家.get('a')!.bank = 1000000;
  assert.equal(房间.动作('a', 'bank:transfer', 'b', -5, '请求-5'), false);
  assert.equal(房间.转账拒绝('a'), 'TRANSFER_INVALID_AMOUNT');
  assert.equal(房间.动作('a', 'bank:transfer', 'b', 1.5, '请求-6'), false);
  assert.equal(房间.转账拒绝('a'), 'TRANSFER_INVALID_AMOUNT');
  assert.equal(房间.动作('a', 'bank:transfer', 'b', 转账参数.单笔上限 + 1, '请求-7'), false);
  assert.equal(房间.转账拒绝('a'), 'TRANSFER_INVALID_AMOUNT');
});

test('经济社交_同一请求编号幂等只扣一次', () => {
  const 房间 = 建房([['a', '甲'], ['b', '乙']]);
  const 甲 = 房间.玩家.get('a')!;
  const 乙 = 房间.玩家.get('b')!;
  甲.bank = 50000;
  乙.bank = 0;
  assert.equal(房间.动作('a', 'bank:transfer', 'b', 10000, '幂等-1'), true);
  assert.equal(房间.动作('a', 'bank:transfer', 'b', 10000, '幂等-1'), true);
  assert.equal(甲.bank, 39800);
  assert.equal(乙.bank, 10000);
  assert.equal(房间.取转账流水('a').length, 1);
  assert.equal(房间.取转账流水('b').length, 1);
});

test('经济社交_不同请求并发只成功一次', () => {
  const 房间 = 建房([['a', '甲'], ['b', '乙']]);
  const 甲 = 房间.玩家.get('a')!;
  甲.bank = 50000;
  assert.equal(房间.动作('a', 'bank:transfer', 'b', 1000, '并发-1'), true);
  assert.equal(房间.动作('a', 'bank:transfer', 'b', 1000, '并发-2'), false);
  assert.equal(房间.转账拒绝('a'), 'TRANSFER_TOO_FREQUENT');
  assert.equal(甲.bank, 50000 - 1000 - 50);
});

test('经济社交_转账流水条数与方向正确', () => {
  const 房间 = 建房([['a', '甲'], ['b', '乙']]);
  const 甲 = 房间.玩家.get('a')!;
  甲.bank = 50000;
  assert.equal(房间.动作('a', 'bank:transfer', 'b', 2000, '流水-1'), true);
  const 流水 = 房间.取转账流水('a');
  assert.equal(流水.length, 1);
  assert.equal(流水[0].方向, '转出');
  assert.equal(流水[0].金额, 2000);
  assert.equal(流水[0].手续费, 50);
  assert.equal(流水[0].余额, 甲.bank);
  assert.equal(房间.取转账流水('b')[0].方向, '转入');
  assert.equal(房间.取转账流水('b')[0].余额, 2000);
});

test('经济社交_已完成任务可重玩且进度彻底归零', () => {
  const 房间 = new 世界房间();
  const 玩家 = 房间.加入('a', '甲', { cash: 500, missionProgress: { donGone: 1 }, 任务步骤: { donGone: 2 } });
  const 锚点 = 按编号取锚点(按任务取绑定('donGone')!.get(3)!)!;
  玩家.position = { x: 锚点.x, y: 0, z: 锚点.z };
  房间.快照('a');
  推进秒(房间, 0.2);
  assert.equal(玩家.missionProgress.donGone, 2);
  assert.equal(玩家.cash, 700);
  assert.equal(房间.动作('a', 'mission:restart', 'donGone'), true);
  assert.equal(玩家.missionProgress.donGone, 1);
  assert.equal(玩家.任务步骤.donGone, 0);
  const 存档 = 玩家.原生任务存档 as { 任务: Record<string, { 状态: string; 步骤: number; 检查点: number; 已领奖: boolean; 步骤开始: number }> };
  assert.equal(存档.任务.donGone.状态, '进行中');
  assert.equal(存档.任务.donGone.步骤, 0);
  assert.equal(存档.任务.donGone.检查点, 0);
  assert.equal(存档.任务.donGone.已领奖, true);
});

test('经济社交_重玩奖励按系数发放且低于首次', () => {
  const 房间 = new 世界房间();
  const 玩家 = 房间.加入('a', '甲', { cash: 500, missionProgress: { donGone: 1 }, 任务步骤: { donGone: 2 } });
  const 乙 = 房间.加入('b', '乙', null);
  const 绑定 = 按任务取绑定('donGone')!;
  const 交互锚点 = 按编号取锚点(绑定.get(1)!)!;
  const 到达锚点 = 按编号取锚点(绑定.get(3)!)!;
  玩家.position = { x: 到达锚点.x, y: 0, z: 到达锚点.z };
  房间.快照('a');
  推进秒(房间, 0.2);
  assert.equal(玩家.cash, 700);
  assert.equal(房间.动作('a', 'mission:restart', 'donGone'), true);
  玩家.position = { x: 交互锚点.x, y: 0, z: 交互锚点.z };
  乙.position = { x: 交互锚点.x, y: 0, z: 交互锚点.z };
  推进秒(房间, 1);
  assert.equal(房间.动作('a', 'player:interact', 'b', 'wave'), true);
  推进秒(房间, 1);
  assert.equal(房间.动作('a', 'player:interact', 'b', 'wave'), true);
  推进秒(房间, 0.2);
  玩家.position = { x: 到达锚点.x, y: 0, z: 到达锚点.z };
  推进秒(房间, 0.3);
  assert.equal(玩家.missionProgress.donGone, 2);
  assert.equal(玩家.cash, 700 + 50);
});

test('经济社交_进行中任务不能重开', () => {
  const 房间 = new 世界房间();
  房间.加入('a', '甲', { cash: 500, missionProgress: { donGone: 1 }, 任务步骤: { donGone: 2 } });
  房间.快照('a');
  assert.equal(房间.动作('a', 'mission:restart', 'donGone'), false);
  assert.equal(房间.重开拒绝('a'), 'MISSION_RESTART_BUSY');
});

test('经济社交_未完成任务重开拒绝', () => {
  const 房间 = 建房([['a', '甲']]);
  房间.快照('a');
  assert.equal(房间.动作('a', 'mission:restart', 'fengShui'), false);
  assert.equal(房间.重开拒绝('a'), 'MISSION_RESTART_NOT_COMPLETED');
  assert.equal(房间.动作('a', 'mission:restart', '不存在'), false);
  assert.equal(房间.重开拒绝('a'), 'MISSION_RESTART_NOT_FOUND');
});

test('经济社交_同时只允许一个重玩中的任务', () => {
  const 房间 = new 世界房间();
  const 玩家 = 房间.加入('a', '甲', {
    cash: 500,
    missionProgress: { donGone: 2, fengShui: 2 },
    任务步骤: { donGone: 3, fengShui: 3 }
  });
  房间.快照('a');
  assert.equal(房间.动作('a', 'mission:restart', 'donGone'), true);
  assert.equal(玩家.missionProgress.donGone, 1);
  assert.equal(房间.动作('a', 'mission:restart', 'fengShui'), false);
  assert.equal(房间.重开拒绝('a'), 'MISSION_RESTART_BUSY');
});

test('经济社交_队伍邀请接受后快照与广播完整', () => {
  const 房间 = 建房([['a', '甲'], ['b', '乙']]);
  assert.equal(房间.动作('a', 'invite', 'b'), true);
  const 视图 = 房间.取队伍快照('a');
  assert.ok(视图);
  assert.equal(视图!.成员数, 1);
  assert.equal(房间.取队伍邀请('b').length, 1);
  const 编号 = 取邀请编号(房间, 'b');
  assert.equal(房间.动作('b', 'accept', 编号), true);
  const 乙视图 = 房间.取队伍快照('b');
  assert.ok(乙视图);
  assert.equal(乙视图!.成员数, 2);
  assert.equal(乙视图!.队长id, 'a');
  assert.equal(房间.快照('b').room?.队伍 instanceof Object, true);
  const 事件 = 房间.取出事件('b');
  assert.equal(事件.some(项 => 项.type === 'team:joined'), true);
});

test('经济社交_队伍邀请过期拒绝', () => {
  const 房间 = 建房([['a', '甲'], ['b', '乙']]);
  assert.equal(房间.动作('a', 'invite', 'b'), true);
  const 编号 = 取邀请编号(房间, 'b');
  const 邀请 = 房间.邀请.get(编号)!;
  邀请.expiresAt = -1;
  assert.equal(房间.动作('b', 'accept', 编号), false);
  assert.equal(房间.队伍拒绝('b'), 'TEAM_INVITE_EXPIRED');
});

test('经济社交_拒绝邀请进入冷却', () => {
  const 房间 = 建房([['a', '甲'], ['b', '乙']]);
  assert.equal(房间.动作('a', 'invite', 'b'), true);
  const 编号 = 取邀请编号(房间, 'b');
  assert.equal(房间.动作('b', 'room:decline', 编号), true);
  assert.equal(房间.取队伍邀请('b').length, 0);
  推进秒(房间, 5);
  assert.equal(房间.动作('a', 'invite', 'b'), false);
  assert.equal(房间.队伍拒绝('a'), 'TEAM_COOLDOWN');
});

test('经济社交_离队与最后一人解散', () => {
  const 房间 = 建房([['a', '甲'], ['b', '乙']]);
  房间.动作('a', 'invite', 'b');
  房间.动作('b', 'accept', 取邀请编号(房间, 'b'));
  assert.equal(房间.动作('b', 'room:leave'), true);
  assert.equal(房间.取队伍快照('b'), null);
  assert.equal(房间.取队伍快照('a')?.成员数, 1);
  assert.equal(房间.动作('a', 'room:leave'), true);
  assert.equal(房间.取队伍快照('a'), null);
  assert.equal(房间.动作('a', 'room:leave'), false);
  assert.equal(房间.队伍拒绝('a'), 'TEAM_NOT_IN');
});

test('经济社交_队长踢人与转移队长', () => {
  const 房间 = 建房([['a', '甲'], ['b', '乙'], ['c', '丙']]);
  房间.动作('a', 'invite', 'b');
  房间.动作('b', 'accept', 取邀请编号(房间, 'b'));
  推进秒(房间, 5);
  房间.动作('a', 'invite', 'c');
  房间.动作('c', 'accept', 取邀请编号(房间, 'c'));
  assert.equal(房间.动作('b', 'room:kick', 'c'), false);
  assert.equal(房间.队伍拒绝('b'), 'TEAM_NOT_LEADER');
  assert.equal(房间.动作('a', 'room:kick', 'b'), true);
  assert.equal(房间.取队伍快照('b'), null);
  assert.equal(房间.动作('a', 'room:transfer', 'c'), true);
  assert.equal(房间.取队伍快照('c')?.队长id, 'c');
  assert.equal(房间.取队伍快照('a')?.队长id, 'c');
});

test('经济社交_已在队伍不能加入另一队', () => {
  const 房间 = 建房([['a', '甲'], ['b', '乙'], ['c', '丙']]);
  房间.动作('a', 'invite', 'b');
  房间.动作('b', 'accept', 取邀请编号(房间, 'b'));
  推进秒(房间, 5);
  房间.动作('c', 'invite', 'b');
  assert.equal(房间.队伍拒绝('c'), 'TEAM_TARGET_IN_TEAM');
});

test('经济社交_协议解析转账与队伍命令', () => {
  const 转账 = 解析客户端消息(JSON.stringify({ type: 'bank:transfer', targetId: '乙', amount: 100, requestId: 'r1' }));
  assert.equal(转账?.type, 'bank:transfer');
  assert.equal(解析客户端消息(JSON.stringify({ type: 'bank:transfer', targetId: '乙', amount: 0, requestId: 'r1' })), null);
  assert.equal(解析客户端消息(JSON.stringify({ type: 'bank:transfer', targetId: '乙', amount: 1.5, requestId: 'r1' })), null);
  assert.equal(解析客户端消息(JSON.stringify({ type: 'bank:transfer', targetId: '', amount: 1, requestId: 'r1' })), null);
  assert.equal(解析客户端消息(JSON.stringify({ type: 'bank:transfer', targetId: '乙', amount: 1, requestId: '' })), null);
  assert.equal(解析客户端消息(JSON.stringify({ type: 'room:decline', inviteId: '邀请' }))?.type, 'room:decline');
  assert.equal(解析客户端消息(JSON.stringify({ type: 'room:leave' }))?.type, 'room:leave');
  assert.equal(解析客户端消息(JSON.stringify({ type: 'room:kick', targetId: '乙' }))?.type, 'room:kick');
  assert.equal(解析客户端消息(JSON.stringify({ type: 'room:transfer', targetId: '乙' }))?.type, 'room:transfer');
  assert.equal(解析客户端消息(JSON.stringify({ type: 'room:leave', 多余: 1 })), null);
});

test('经济社交_队伍上限常量与服务端一致', () => {
  assert.equal(队伍参数.成员上限, 4);
  assert.equal(队伍参数.邀请有效毫秒, 60000);
  assert.equal(转账参数.幂等窗口毫秒, 10000);
});
