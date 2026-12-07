import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  队伍参数,
  建队伍状态,
  建队伍,
  邀请加入,
  接受邀请,
  拒绝邀请,
  离开队伍,
  踢出成员,
  转移队长,
  清理过期邀请,
  队伍视图,
  玩家邀请列表,
  取玩家队伍,
  type 队伍状态
} from '../../shared/domain/队伍领域.js';

function 建多人队(状态: 队伍状态, 现在: number, ...成员: string[]): void {
  const 队长 = 成员[0];
  建队伍(状态, 队长, 现在);
  for (const 成员id of 成员.slice(1)) {
    const 邀请 = 邀请加入(状态, 队长, 成员id, true, 现在);
    assert.equal(邀请.ok, true);
    if (邀请.ok) assert.equal(接受邀请(状态, 成员id, 邀请.邀请.id, 现在).ok, true);
  }
}

test('队伍领域_建队与快照字段完整', () => {
  const 状态 = 建队伍状态();
  const 结果 = 建队伍(状态, '甲', 1000);
  assert.equal(结果.ok, true);
  const 视图 = 队伍视图(状态, '甲');
  assert.ok(视图);
  assert.equal(视图!.队长id, '甲');
  assert.equal(视图!.成员数, 1);
  assert.equal(视图!.上限, 队伍参数.成员上限);
  assert.deepEqual(视图!.成员, [{ id: '甲', 队长: true }]);
  assert.equal(取玩家队伍(状态, '甲')?.创建毫秒, 1000);
});

test('队伍领域_重复建队拒绝', () => {
  const 状态 = 建队伍状态();
  建队伍(状态, '甲', 1000);
  const 结果 = 建队伍(状态, '甲', 1001);
  assert.equal(结果.ok, false);
  if (!结果.ok) assert.equal(结果.码, 'TEAM_ALREADY_IN');
});

test('队伍领域_邀请上限与成员上限', () => {
  const 状态 = 建队伍状态();
  建队伍(状态, '甲', 0);
  for (let 序号 = 0; 序号 < 队伍参数.成员上限 - 1; 序号++) {
    const 邀请 = 邀请加入(状态, '甲', `成员${序号}`, true, 0);
    assert.equal(邀请.ok, true);
    if (邀请.ok) assert.equal(接受邀请(状态, `成员${序号}`, 邀请.邀请.id, 0).ok, true);
  }
  const 满员 = 邀请加入(状态, '甲', '多余', true, 0);
  assert.equal(满员.ok, false);
  if (!满员.ok) assert.equal(满员.码, 'TEAM_FULL');
  assert.equal(队伍视图(状态, '甲')?.成员数, 队伍参数.成员上限);
});

test('队伍领域_邀请有效期过期后不可接受', () => {
  const 状态 = 建队伍状态();
  建队伍(状态, '甲', 0);
  const 邀请 = 邀请加入(状态, '甲', '乙', true, 0);
  assert.equal(邀请.ok, true);
  if (!邀请.ok) return;
  const 结果 = 接受邀请(状态, '乙', 邀请.邀请.id, 队伍参数.邀请有效毫秒 + 1);
  assert.equal(结果.ok, false);
  if (!结果.ok) assert.equal(结果.码, 'TEAM_INVITE_EXPIRED');
  assert.equal(玩家邀请列表(状态, '乙', 队伍参数.邀请有效毫秒 + 1).length, 0);
});

test('队伍领域_拒绝后进入冷却期', () => {
  const 状态 = 建队伍状态();
  建队伍(状态, '甲', 0);
  const 邀请 = 邀请加入(状态, '甲', '乙', true, 0);
  assert.equal(邀请.ok, true);
  if (!邀请.ok) return;
  assert.equal(拒绝邀请(状态, '乙', 邀请.邀请.id, 10), true);
  const 再次 = 邀请加入(状态, '甲', '乙', true, 20);
  assert.equal(再次.ok, false);
  if (!再次.ok) assert.equal(再次.码, 'TEAM_COOLDOWN');
  const 冷却结束 = 邀请加入(状态, '甲', '乙', true, 队伍参数.拒绝冷却毫秒 + 11);
  assert.equal(冷却结束.ok, true);
});

test('队伍领域_跨队冲突拒绝加入', () => {
  const 状态 = 建队伍状态();
  建多人队(状态, 0, '甲', '乙');
  建队伍(状态, '丙', 0);
  const 邀请 = 邀请加入(状态, '丙', '乙', true, 0);
  assert.equal(邀请.ok, false);
  if (!邀请.ok) assert.equal(邀请.码, 'TEAM_TARGET_IN_TEAM');
});

test('队伍领域_非队长踢人与转移被拒', () => {
  const 状态 = 建队伍状态();
  建多人队(状态, 0, '甲', '乙', '丙');
  const 踢 = 踢出成员(状态, '乙', '丙', 0);
  assert.equal(踢.ok, false);
  if (!踢.ok) assert.equal(踢.码, 'TEAM_NOT_LEADER');
  const 转移 = 转移队长(状态, '乙', '丙');
  assert.equal(转移.ok, false);
  if (!转移.ok) assert.equal(转移.码, 'TEAM_NOT_LEADER');
});

test('队伍领域_队长踢人后成员消失', () => {
  const 状态 = 建队伍状态();
  建多人队(状态, 0, '甲', '乙', '丙');
  const 结果 = 踢出成员(状态, '甲', '乙', 0);
  assert.equal(结果.ok, true);
  assert.equal(取玩家队伍(状态, '乙'), null);
  assert.deepEqual(队伍视图(状态, '甲')?.成员.map(项 => 项.id), ['甲', '丙']);
});

test('队伍领域_队长离开自动转移给最早成员', () => {
  const 状态 = 建队伍状态();
  建多人队(状态, 0, '甲', '乙', '丙');
  const 结果 = 离开队伍(状态, '甲', 0);
  assert.equal(结果.ok, true);
  if (!结果.ok) return;
  assert.equal(结果.解散, false);
  assert.equal(结果.新队长, '乙');
  assert.equal(队伍视图(状态, '乙')?.队长id, '乙');
  assert.equal(队伍视图(状态, '甲'), null);
});

test('队伍领域_最后一人离开后解散', () => {
  const 状态 = 建队伍状态();
  建队伍(状态, '甲', 0);
  const 结果 = 离开队伍(状态, '甲', 0);
  assert.equal(结果.ok, true);
  if (!结果.ok) return;
  assert.equal(结果.解散, true);
  assert.equal(队伍视图(状态, '甲'), null);
  assert.equal(Object.keys(状态.队伍表).length, 0);
});

test('队伍领域_转移队长成功并广播新队长', () => {
  const 状态 = 建队伍状态();
  建多人队(状态, 0, '甲', '乙');
  const 结果 = 转移队长(状态, '甲', '乙');
  assert.equal(结果.ok, true);
  assert.equal(队伍视图(状态, '乙')?.队长id, '乙');
  assert.equal(队伍视图(状态, '乙')?.成员.find(项 => 项.id === '乙')?.队长, true);
});

test('队伍领域_清理过期邀请保留有效邀请', () => {
  const 状态 = 建队伍状态();
  建队伍(状态, '甲', 0);
  邀请加入(状态, '甲', '乙', true, 0);
  邀请加入(状态, '甲', '丙', true, 队伍参数.邀请有效毫秒 / 2);
  assert.equal(清理过期邀请(状态, 队伍参数.邀请有效毫秒 + 1), 1);
  assert.equal(玩家邀请列表(状态, '乙', 队伍参数.邀请有效毫秒 + 1).length, 0);
  assert.equal(玩家邀请列表(状态, '丙', 队伍参数.邀请有效毫秒 + 1).length, 1);
});

test('队伍领域_邀请不存在的玩家被拒', () => {
  const 状态 = 建队伍状态();
  建队伍(状态, '甲', 0);
  const 结果 = 邀请加入(状态, '甲', '幽灵', false, 0);
  assert.equal(结果.ok, false);
  if (!结果.ok) assert.equal(结果.码, 'TEAM_TARGET_MISSING');
  const 自己 = 邀请加入(状态, '甲', '甲', true, 0);
  assert.equal(自己.ok, false);
  if (!自己.ok) assert.equal(自己.码, 'TEAM_SELF');
});
