import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  默认匹配配置,
  跨线迁移规则,
  建匹配状态,
  匹配加入,
  匹配离开,
  匹配转移,
  线快照,
  线玩家列表,
  好友状态,
  建队,
  队伍成员,
  邀请入队,
  接受入队,
  拒绝入队,
  离队,
  转移队长,
  转移队伍,
  邀请到线,
  接受到线邀请,
  拒绝到线邀请,
  清理过期,
  序列化匹配,
  反序列化匹配,
  type 匹配配置,
  type 匹配状态,
  type 匹配存档
} from '../../shared/domain/房间匹配领域.js';

function 房间(配置: Partial<匹配配置> = {}): 匹配状态 {
  return 建匹配状态({ 单线容量: 3, 队伍上限: 3, 邀请有效毫秒: 1000, 拒绝冷却毫秒: 500, 重连有效毫秒: 1000, ...配置 });
}

function 进(状态: 匹配状态, ids: readonly string[], 现在 = 0): void {
  for (const id of ids) {
    const 结果 = 匹配加入(状态, id, 现在);
    assert.equal(结果.成功, true);
  }
}

function 组队(状态: 匹配状态, 队长id: string, 现在 = 0): string {
  const 结果 = 建队(状态, 队长id, 现在);
  assert.equal(结果.成功, true);
  assert.ok(结果.队伍id);
  return 结果.队伍id;
}

function 拉入(状态: 匹配状态, 邀请人id: string, 被邀请人id: string, 现在 = 0): void {
  const 邀请 = 邀请入队(状态, 邀请人id, 被邀请人id, 现在);
  assert.equal(邀请.成功, true);
  assert.ok(邀请.邀请id);
  const 结果 = 接受入队(状态, 被邀请人id, 邀请.邀请id, 现在);
  assert.equal(结果.成功, true);
}

function 线号(状态: 匹配状态, id: string): number {
  const 玩家 = 状态.在线[id];
  assert.ok(玩家);
  return 玩家.线号;
}

test('房间匹配_默认配置与非法容量收敛', () => {
  const 默认 = 建匹配状态();
  assert.equal(默认.配置.单线容量, 默认匹配配置.单线容量);
  assert.equal(默认.配置.队伍上限, 默认匹配配置.队伍上限);
  assert.equal(默认.线数, 1);
  const 收敛 = 建匹配状态({ 单线容量: 0, 队伍上限: 99 });
  assert.equal(收敛.配置.单线容量, 1);
  assert.equal(收敛.配置.队伍上限, 1);
  const 压缩 = 建匹配状态({ 单线容量: 2, 队伍上限: 5 });
  assert.equal(压缩.配置.单线容量, 2);
  assert.equal(压缩.配置.队伍上限, 2);
});

test('房间匹配_加入按最低线填充并在满线开新线', () => {
  const 状态 = 房间({ 单线容量: 2, 队伍上限: 2 });
  const 一 = 匹配加入(状态, 'p1', 0);
  const 二 = 匹配加入(状态, 'p2', 0);
  const 三 = 匹配加入(状态, 'p3', 0);
  const 四 = 匹配加入(状态, 'p4', 0);
  assert.equal(一.线号, 1);
  assert.equal(二.线号, 1);
  assert.equal(三.线号, 2);
  assert.equal(三.新开线, true);
  assert.equal(四.线号, 2);
  assert.equal(四.新开线, false);
  assert.equal(状态.线数, 2);
  assert.deepEqual(线快照(状态), [
    { 线号: 1, 人数: 2, 容量: 2 },
    { 线号: 2, 人数: 2, 容量: 2 }
  ]);
});

test('房间匹配_重复加入幂等', () => {
  const 状态 = 房间();
  const 第一次 = 匹配加入(状态, 'p1', 0);
  const 第二次 = 匹配加入(状态, 'p1', 50);
  assert.equal(第一次.线号, 第二次.线号);
  assert.equal(第二次.重连, false);
  assert.equal(状态.序号, 1);
  assert.equal(Object.keys(状态.在线).length, 1);
  assert.equal(状态.线数, 1);
});

test('房间匹配_无效玩家拒绝', () => {
  const 状态 = 房间();
  assert.deepEqual(匹配加入(状态, '', 0), { 成功: false, 线号: null, 重连: false, 新开线: false, 原因: '无效玩家' });
  assert.equal(匹配加入(状态, '   ', 0).成功, false);
  assert.equal(Object.keys(状态.在线).length, 0);
});

test('房间匹配_线号只增不减且空线保号', () => {
  const 状态 = 房间({ 单线容量: 1, 队伍上限: 1 });
  进(状态, ['p1', 'p2']);
  assert.equal(线号(状态, 'p2'), 2);
  匹配离开(状态, 'p1', 0);
  const 重连 = 匹配加入(状态, 'p1', 1);
  assert.equal(重连.重连, true);
  assert.equal(重连.线号, 1);
  assert.equal(状态.线数, 2);
  匹配离开(状态, 'p2', 2);
  const 回归 = 匹配加入(状态, 'p2', 3);
  assert.equal(回归.线号, 2);
  assert.equal(状态.线数, 2);
  进(状态, ['p3'], 3);
  assert.equal(状态.线数, 3);
  assert.equal(线号(状态, 'p3'), 3);
});

test('房间匹配_重连优先回原线', () => {
  const 状态 = 房间({ 单线容量: 2, 队伍上限: 2 });
  进(状态, ['p1', 'p2', 'p3']);
  匹配离开(状态, 'p2', 0);
  const 结果 = 匹配加入(状态, 'p2', 1);
  assert.equal(结果.重连, true);
  assert.equal(结果.线号, 1);
  assert.equal(线号(状态, 'p1'), 1);
  assert.equal(线号(状态, 'p3'), 2);
});

test('房间匹配_原线满时重连回落最低空线', () => {
  const 状态 = 房间({ 单线容量: 1, 队伍上限: 1 });
  进(状态, ['p1']);
  匹配离开(状态, 'p1', 0);
  进(状态, ['p2'], 1);
  const 结果 = 匹配加入(状态, 'p1', 2);
  assert.equal(结果.重连, true);
  assert.equal(结果.线号, 2);
  assert.equal(结果.新开线, true);
  assert.equal(线号(状态, 'p2'), 1);
});

test('房间匹配_重连保持加入序号与列表顺序', () => {
  const 状态 = 房间({ 单线容量: 2, 队伍上限: 2 });
  进(状态, ['p1', 'p2', 'p3']);
  匹配离开(状态, 'p2', 0);
  匹配加入(状态, 'p2', 1);
  assert.equal(状态.在线.p2.加入序号, 2);
  assert.deepEqual(线玩家列表(状态, 1).map(组 => 组.成员.map(成员 => 成员.id)), [['p1'], ['p2']]);
});

test('房间匹配_重连过期后按新加入处理', () => {
  const 状态 = 房间({ 重连有效毫秒: 1000 });
  进(状态, ['p1']);
  匹配离开(状态, 'p1', 0);
  const 结果 = 匹配加入(状态, 'p1', 1000);
  assert.equal(结果.重连, false);
  assert.equal(状态.在线.p1.加入序号, 2);
  assert.equal(状态.离线.p1, undefined);
});

test('房间匹配_过期离线重连时清掉旧队伍席位', () => {
  const 状态 = 房间({ 单线容量: 4, 队伍上限: 4, 重连有效毫秒: 1000 });
  进(状态, ['p1', 'p2']);
  组队(状态, 'p1');
  拉入(状态, 'p1', 'p2');
  匹配离开(状态, 'p2', 0);
  const 结果 = 匹配加入(状态, 'p2', 1000);
  assert.equal(结果.重连, false);
  assert.equal(状态.在线.p2.队伍id, null);
  assert.deepEqual(状态.队伍['队伍-1'].成员ids, ['p1']);
});

test('房间匹配_好友状态在线离线与同线', () => {
  const 状态 = 房间({ 单线容量: 2, 队伍上限: 2 });
  进(状态, ['p1', 'p2', 'p3']);
  const 结果 = 好友状态(状态, 'p1', ['p2', 'p3', 'p4', 'p2', 'p1', '']);
  assert.deepEqual(结果, [
    { id: 'p2', 在线: true, 线号: 1, 同线: true },
    { id: 'p3', 在线: true, 线号: 2, 同线: false },
    { id: 'p4', 在线: false, 线号: null, 同线: false }
  ]);
});

test('房间匹配_建队与重复建队', () => {
  const 状态 = 房间();
  进(状态, ['p1']);
  const 结果 = 建队(状态, 'p1', 0);
  assert.equal(结果.成功, true);
  assert.equal(结果.队伍id, '队伍-1');
  assert.equal(状态.在线.p1.队伍id, '队伍-1');
  const 重复 = 建队(状态, 'p1', 1);
  assert.equal(重复.成功, false);
  assert.equal(重复.原因, '已有队伍');
  const 离线 = 建队(状态, 'p9', 1);
  assert.equal(离线.原因, '玩家不在线');
  assert.deepEqual(队伍成员(状态, '队伍-1'), [{ id: 'p1', 在线: true, 队长: true, 加入序号: 1 }]);
});

test('房间匹配_邀请入队并跨线加入队伍', () => {
  const 状态 = 房间({ 单线容量: 5, 队伍上限: 5 });
  进(状态, ['p1', 'p2', 'p3', 'p4', 'p5', 'p6']);
  assert.equal(线号(状态, 'p6'), 2);
  const 队伍id = 组队(状态, 'p1');
  拉入(状态, 'p1', 'p2');
  匹配离开(状态, 'p3', 0);
  const 邀请 = 邀请入队(状态, 'p1', 'p6', 0);
  assert.equal(邀请.成功, true);
  const 结果 = 接受入队(状态, 'p6', 邀请.邀请id!, 1);
  assert.equal(结果.成功, true);
  assert.equal(结果.队伍id, 队伍id);
  assert.equal(结果.原线号, 2);
  assert.equal(结果.新线号, 1);
  assert.equal(线号(状态, 'p6'), 1);
  assert.deepEqual(队伍成员(状态, 队伍id).map(成员 => 成员.id), ['p1', 'p2', 'p6']);
});

test('房间匹配_接受入队时整队搬到有空线', () => {
  const 状态 = 房间({ 单线容量: 3, 队伍上限: 3 });
  进(状态, ['p1', 'p2', 'p3', 'p4']);
  组队(状态, 'p1');
  拉入(状态, 'p1', 'p2');
  const 邀请 = 邀请入队(状态, 'p1', 'p4', 0);
  const 结果 = 接受入队(状态, 'p4', 邀请.邀请id!, 1);
  assert.equal(结果.成功, true);
  assert.equal(结果.原线号, 2);
  assert.equal(结果.新线号, 2);
  assert.equal(线号(状态, 'p1'), 2);
  assert.equal(线号(状态, 'p2'), 2);
  assert.equal(线号(状态, 'p4'), 2);
  assert.equal(线号(状态, 'p3'), 1);
});

test('房间匹配_邀请去重不新增记录', () => {
  const 状态 = 房间();
  进(状态, ['p1', 'p2']);
  组队(状态, 'p1');
  const 第一次 = 邀请入队(状态, 'p1', 'p2', 0);
  const 第二次 = 邀请入队(状态, 'p1', 'p2', 100);
  assert.equal(第一次.成功, true);
  assert.equal(第二次.成功, true);
  assert.equal(第二次.重复, true);
  assert.equal(第二次.邀请id, 第一次.邀请id);
  assert.equal(Object.keys(状态.邀请).length, 1);
});

test('房间匹配_邀请有效期边界', () => {
  const 状态 = 房间();
  进(状态, ['p1', 'p2', 'p3']);
  组队(状态, 'p1');
  const 邀请 = 邀请入队(状态, 'p1', 'p2', 0);
  assert.equal(接受入队(状态, 'p2', 邀请.邀请id!, 999).成功, true);
  const 过期邀请 = 邀请入队(状态, 'p1', 'p3', 0);
  const 过期 = 接受入队(状态, 'p3', 过期邀请.邀请id!, 1000);
  assert.equal(过期.成功, false);
  assert.equal(过期.原因, '邀请已过期');
  assert.equal(状态.邀请[过期邀请.邀请id!], undefined);
});

test('房间匹配_拒绝邀请后短时不再骚扰', () => {
  const 状态 = 房间({ 拒绝冷却毫秒: 500 });
  进(状态, ['p1', 'p2']);
  组队(状态, 'p1');
  const 邀请 = 邀请入队(状态, 'p1', 'p2', 0);
  assert.equal(拒绝入队(状态, 'p2', 邀请.邀请id!, 0), true);
  const 冷却中 = 邀请入队(状态, 'p1', 'p2', 1);
  assert.equal(冷却中.成功, false);
  assert.equal(冷却中.原因, '拒绝冷却中');
  const 冷却结束 = 邀请入队(状态, 'p1', 'p2', 500);
  assert.equal(冷却结束.成功, true);
});

test('房间匹配_队伍人数上限', () => {
  const 状态 = 房间({ 单线容量: 4, 队伍上限: 2 });
  进(状态, ['p1', 'p2', 'p3']);
  组队(状态, 'p1');
  拉入(状态, 'p1', 'p2');
  const 结果 = 邀请入队(状态, 'p1', 'p3', 0);
  assert.equal(结果.成功, false);
  assert.equal(结果.原因, '队伍已满');
});

test('房间匹配_队长转移', () => {
  const 状态 = 房间({ 单线容量: 4, 队伍上限: 4 });
  进(状态, ['p1', 'p2', 'p3']);
  const 队伍id = 组队(状态, 'p1');
  拉入(状态, 'p1', 'p2');
  拉入(状态, 'p1', 'p3');
  assert.equal(转移队长(状态, 'p1', 'p3'), true);
  assert.equal(状态.队伍[队伍id].队长id, 'p3');
  assert.equal(转移队长(状态, 'p2', 'p3'), false);
  assert.equal(转移队长(状态, 'p3', 'p1'), true);
  assert.equal(转移队长(状态, 'p1', 'p9'), false);
});

test('房间匹配_队长离队自动转移', () => {
  const 状态 = 房间({ 单线容量: 4, 队伍上限: 4 });
  进(状态, ['p1', 'p2', 'p3']);
  const 队伍id = 组队(状态, 'p1');
  拉入(状态, 'p1', 'p2');
  拉入(状态, 'p1', 'p3');
  const 结果 = 离队(状态, 'p1');
  assert.equal(结果.成功, true);
  assert.equal(结果.解散, false);
  assert.equal(结果.新队长id, 'p2');
  assert.equal(状态.队伍[队伍id].队长id, 'p2');
  assert.equal(状态.在线.p1.队伍id, null);
});

test('房间匹配_最后一人离队解散', () => {
  const 状态 = 房间();
  进(状态, ['p1']);
  const 队伍id = 组队(状态, 'p1');
  const 结果 = 离队(状态, 'p1');
  assert.equal(结果.成功, true);
  assert.equal(结果.解散, true);
  assert.equal(结果.新队长id, null);
  assert.equal(状态.队伍[队伍id], undefined);
});

test('房间匹配_离线成员保留队伍并重连归队', () => {
  const 状态 = 房间({ 单线容量: 4, 队伍上限: 4 });
  进(状态, ['p1', 'p2']);
  const 队伍id = 组队(状态, 'p1');
  拉入(状态, 'p1', 'p2');
  assert.equal(匹配离开(状态, 'p2', 0), true);
  assert.equal(状态.队伍[队伍id].成员ids.length, 2);
  assert.equal(队伍成员(状态, 队伍id).find(成员 => 成员.id === 'p2')!.在线, false);
  const 结果 = 匹配加入(状态, 'p2', 1);
  assert.equal(结果.重连, true);
  assert.equal(结果.线号, 1);
  assert.equal(状态.在线.p2.队伍id, 队伍id);
  assert.equal(队伍成员(状态, 队伍id).every(成员 => 成员.在线), true);
});

test('房间匹配_清理过期离线成员并转移队长', () => {
  const 状态 = 房间({ 单线容量: 4, 队伍上限: 4 });
  进(状态, ['p1', 'p2']);
  const 队伍id = 组队(状态, 'p1');
  拉入(状态, 'p1', 'p2');
  匹配离开(状态, 'p1', 0);
  const 清理 = 清理过期(状态, 1000);
  assert.equal(清理.离线, 1);
  assert.equal(状态.队伍[队伍id].队长id, 'p2');
  assert.deepEqual(状态.队伍[队伍id].成员ids, ['p2']);
  assert.equal(状态.离线.p1, undefined);
});

test('房间匹配_清理过期邀请与冷却', () => {
  const 状态 = 房间({ 单线容量: 4, 队伍上限: 4, 邀请有效毫秒: 1000, 拒绝冷却毫秒: 500 });
  进(状态, ['p1', 'p2', 'p3', 'p4']);
  组队(状态, 'p1');
  const 邀请 = 邀请入队(状态, 'p1', 'p2', 0);
  const 拒绝邀请 = 邀请入队(状态, 'p1', 'p3', 0);
  拒绝入队(状态, 'p3', 拒绝邀请.邀请id!, 0);
  assert.deepEqual(清理过期(状态, 499), { 邀请: 0, 离线: 0, 冷却: 0 });
  assert.deepEqual(清理过期(状态, 500), { 邀请: 0, 离线: 0, 冷却: 1 });
  assert.equal(状态.邀请[邀请.邀请id!] !== undefined, true);
  assert.deepEqual(清理过期(状态, 1000), { 邀请: 1, 离线: 0, 冷却: 0 });
  assert.equal(状态.邀请[邀请.邀请id!], undefined);
});

test('房间匹配_单人跨线转移', () => {
  const 状态 = 房间({ 单线容量: 2, 队伍上限: 2 });
  进(状态, ['p1', 'p2', 'p3']);
  const 结果 = 匹配转移(状态, 'p1', 2);
  assert.equal(结果.成功, true);
  assert.equal(结果.原线号, 1);
  assert.equal(结果.新线号, 2);
  assert.deepEqual(结果.队员ids, ['p1']);
  assert.deepEqual(线玩家列表(状态, 2).map(组 => 组.成员.map(成员 => 成员.id)), [['p1'], ['p3']]);
});

test('房间匹配_转移目标线满拒绝', () => {
  const 状态 = 房间({ 单线容量: 1, 队伍上限: 1 });
  进(状态, ['p1', 'p2']);
  const 结果 = 匹配转移(状态, 'p1', 2);
  assert.equal(结果.成功, false);
  assert.equal(结果.原因, '线满');
  assert.equal(线号(状态, 'p1'), 1);
});

test('房间匹配_转移线号不存在拒绝', () => {
  const 状态 = 房间();
  进(状态, ['p1']);
  const 结果 = 匹配转移(状态, 'p1', 9);
  assert.equal(结果.成功, false);
  assert.equal(结果.原因, '线号不存在');
  assert.equal(匹配转移(状态, 'p9', 1).原因, '玩家不在线');
});

test('房间匹配_同线转移幂等', () => {
  const 状态 = 房间();
  进(状态, ['p1']);
  const 结果 = 匹配转移(状态, 'p1', 1);
  assert.equal(结果.成功, true);
  assert.equal(结果.原线号, 1);
  assert.equal(结果.新线号, 1);
  assert.equal(状态.线数, 1);
});

test('房间匹配_队伍整体跨线且离线成员跟随', () => {
  const 状态 = 房间({ 单线容量: 3, 队伍上限: 3 });
  进(状态, ['p1', 'p2', 'p3', 'p4']);
  组队(状态, 'p1');
  拉入(状态, 'p1', 'p2');
  匹配离开(状态, 'p2', 0);
  const 结果 = 匹配转移(状态, 'p1', 2);
  assert.equal(结果.成功, true);
  assert.equal(结果.原线号, 1);
  assert.equal(结果.新线号, 2);
  assert.deepEqual(结果.队员ids, ['p1']);
  assert.equal(线号(状态, 'p1'), 2);
  assert.equal(状态.离线.p2.线号, 2);
  const 重连 = 匹配加入(状态, 'p2', 1);
  assert.equal(重连.重连, true);
  assert.equal(重连.线号, 2);
});

test('房间匹配_队伍目标线放不下拒绝', () => {
  const 状态 = 房间({ 单线容量: 2, 队伍上限: 2 });
  进(状态, ['p1', 'p2', 'p3']);
  组队(状态, 'p1');
  拉入(状态, 'p1', 'p2');
  const 结果 = 转移队伍(状态, '队伍-1', 2);
  assert.equal(结果.成功, false);
  assert.equal(结果.原因, '线满');
  assert.equal(线号(状态, 'p1'), 1);
  assert.equal(线号(状态, 'p2'), 1);
  assert.equal(转移队伍(状态, '队伍-9', 1).原因, '队伍不存在');
  assert.equal(转移队伍(状态, '队伍-1', 9).原因, '线号不存在');
});

test('房间匹配_迁移规则携带与重置', () => {
  assert.equal(跨线迁移规则.携带.includes('账号'), true);
  assert.equal(跨线迁移规则.携带.includes('存档'), true);
  assert.equal(跨线迁移规则.携带.includes('队伍归属'), true);
  assert.equal(跨线迁移规则.携带.includes('好友关系'), true);
  assert.equal(跨线迁移规则.重置.includes('房间内坐标'), true);
  assert.equal(跨线迁移规则.重置.includes('载具'), true);
  assert.equal(跨线迁移规则.重置.includes('玩法会话'), true);
  assert.equal(跨线迁移规则.重置.includes('通缉等级'), true);
  assert.equal(Object.isFrozen(跨线迁移规则), true);
  assert.equal(Object.isFrozen(跨线迁移规则.携带), true);
});

test('房间匹配_到线邀请接受并转移', () => {
  const 状态 = 房间({ 单线容量: 3, 队伍上限: 3 });
  进(状态, ['p1', 'p2', 'p3', 'p4']);
  组队(状态, 'p1');
  拉入(状态, 'p1', 'p2');
  匹配离开(状态, 'p3', 0);
  assert.equal(线号(状态, 'p4'), 2);
  const 邀请 = 邀请到线(状态, 'p1', 'p4', 0);
  assert.equal(邀请.成功, true);
  const 结果 = 接受到线邀请(状态, 'p4', 邀请.邀请id!, 1);
  assert.equal(结果.成功, true);
  assert.equal(结果.原线号, 2);
  assert.equal(结果.新线号, 1);
  assert.equal(线号(状态, 'p4'), 1);
});

test('房间匹配_到线邀请同线拒绝与重复冷却', () => {
  const 状态 = 房间({ 单线容量: 4, 队伍上限: 4 });
  进(状态, ['p1', 'p2', 'p3', 'p4']);
  assert.equal(邀请到线(状态, 'p1', 'p2', 0).原因, '已同线');
  进(状态, ['p5'], 0);
  assert.equal(线号(状态, 'p5'), 2);
  const 第一次 = 邀请到线(状态, 'p1', 'p5', 0);
  const 第二次 = 邀请到线(状态, 'p1', 'p5', 100);
  assert.equal(第二次.重复, true);
  assert.equal(第二次.邀请id, 第一次.邀请id);
  assert.equal(拒绝到线邀请(状态, 'p5', 第一次.邀请id!, 0), true);
  assert.equal(邀请到线(状态, 'p1', 'p5', 1).原因, '拒绝冷却中');
  assert.equal(邀请到线(状态, 'p1', 'p5', 500).成功, true);
});

test('房间匹配_到线邀请过期', () => {
  const 状态 = 房间({ 单线容量: 4, 队伍上限: 4 });
  进(状态, ['p1', 'p2', 'p3', 'p4']);
  进(状态, ['p5']);
  const 邀请 = 邀请到线(状态, 'p1', 'p5', 0);
  const 结果 = 接受到线邀请(状态, 'p5', 邀请.邀请id!, 1000);
  assert.equal(结果.成功, false);
  assert.equal(结果.原因, '邀请已过期');
  assert.equal(状态.邀请[邀请.邀请id!], undefined);
});

test('房间匹配_到线邀请对方已有队伍拒绝', () => {
  const 状态 = 房间({ 单线容量: 4, 队伍上限: 4 });
  进(状态, ['p1', 'p2', 'p3', 'p4']);
  进(状态, ['p5']);
  组队(状态, 'p5');
  const 结果 = 邀请到线(状态, 'p1', 'p5', 0);
  assert.equal(结果.成功, false);
  assert.equal(结果.原因, '对方已有队伍');
});

test('房间匹配_玩家列表按队伍分组且稳定', () => {
  const 状态 = 房间({ 单线容量: 5, 队伍上限: 5 });
  进(状态, ['p1', 'p2', 'p3', 'p4']);
  组队(状态, 'p1');
  拉入(状态, 'p1', 'p3');
  const 前 = 线玩家列表(状态, 1);
  assert.deepEqual(前.map(组 => 组.成员.map(成员 => 成员.id)), [['p1', 'p3'], ['p2'], ['p4']]);
  assert.equal(前[0].队伍id, '队伍-1');
  assert.equal(前[0].队长id, 'p1');
  assert.deepEqual(前[0].成员, [
    { id: 'p1', 加入序号: 1, 队长: true },
    { id: 'p3', 加入序号: 3, 队长: false }
  ]);
  匹配离开(状态, 'p3', 0);
  匹配加入(状态, 'p3', 1);
  const 后 = 线玩家列表(状态, 1);
  assert.deepEqual(后.map(组 => 组.成员.map(成员 => 成员.id)), [['p1', 'p3'], ['p2'], ['p4']]);
  assert.deepEqual(线玩家列表(状态, 1), [
    { 队伍id: '队伍-1', 队长id: 'p1', 成员: [{ id: 'p1', 加入序号: 1, 队长: true }, { id: 'p3', 加入序号: 3, 队长: false }] },
    { 队伍id: null, 队长id: null, 成员: [{ id: 'p2', 加入序号: 2, 队长: false }] },
    { 队伍id: null, 队长id: null, 成员: [{ id: 'p4', 加入序号: 4, 队长: false }] }
  ]);
});

test('房间匹配_玩家列表不依赖对象键顺序', () => {
  const 状态 = 房间({ 单线容量: 5, 队伍上限: 5 });
  进(状态, ['p1', 'p2', 'p3', 'p4']);
  组队(状态, 'p1');
  拉入(状态, 'p1', 'p2');
  邀请入队(状态, 'p1', 'p3', 0);
  const 存档 = 序列化匹配(状态);
  const 反序 = {
    ...存档,
    在线: Object.fromEntries(Object.entries(存档.在线).reverse()),
    队伍: Object.fromEntries(Object.entries(存档.队伍).reverse()),
    邀请: Object.fromEntries(Object.entries(存档.邀请).reverse())
  };
  const 还原 = 反序列化匹配(反序);
  for (let 号 = 1; 号 <= 状态.线数; 号 += 1) {
    assert.deepEqual(线玩家列表(还原, 号), 线玩家列表(状态, 号));
  }
  assert.deepEqual(队伍成员(还原, '队伍-1'), 队伍成员(状态, '队伍-1'));
});

test('房间匹配_序列化往返一致', () => {
  const 状态 = 房间({ 单线容量: 5, 队伍上限: 5 });
  进(状态, ['p1', 'p2', 'p3', 'p4', 'p5']);
  组队(状态, 'p1');
  拉入(状态, 'p1', 'p2');
  邀请入队(状态, 'p1', 'p3', 0);
  const 拒绝邀请 = 邀请入队(状态, 'p1', 'p4', 0);
  拒绝入队(状态, 'p4', 拒绝邀请.邀请id!, 0);
  匹配离开(状态, 'p5', 0);
  const 存档 = 序列化匹配(状态);
  assert.equal(存档.版本, 1);
  assert.deepEqual(反序列化匹配(存档), 状态);
});

test('房间匹配_空存档与旧版本反序列化', () => {
  const 空 = 建匹配状态();
  assert.deepEqual(反序列化匹配(undefined), 空);
  assert.deepEqual(反序列化匹配(null), 空);
  const 新版本 = { ...序列化匹配(空), 版本: 2 } as unknown as 匹配存档;
  assert.deepEqual(反序列化匹配(新版本), 空);
});

test('房间匹配_反序列化过滤坏记录', () => {
  const 存档 = {
    版本: 1,
    配置: { 单线容量: 2, 队伍上限: 2, 邀请有效毫秒: 1000, 拒绝冷却毫秒: 500, 重连有效毫秒: 1000 },
    线数: 1,
    在线: {
      p1: { id: 'p1', 线号: 1, 加入序号: 1, 加入毫秒: 0, 队伍id: '队伍-1' },
      坏线: { id: '坏线', 线号: 9, 加入序号: 2, 加入毫秒: 0, 队伍id: null },
      坏序号: { id: '坏序号', 线号: 1, 加入序号: 0, 加入毫秒: 0, 队伍id: null }
    },
    离线: {
      p2: { id: 'p2', 线号: 1, 队伍id: '队伍-1', 加入序号: 2, 离开毫秒: 0, 过期毫秒: 1000 }
    },
    队伍: {
      '队伍-1': { id: '队伍-1', 队长id: 'p1', 成员ids: ['p1', 'p2', '幽灵'], 创建毫秒: 0 }
    },
    邀请: {
      '邀请-1': { id: '邀请-1', 类型: '到线', 队伍id: null, 邀请人id: 'p1', 被邀请人id: 'p2', 线号: 9, 创建毫秒: 0, 过期毫秒: 1000 }
    },
    拒绝冷却: { 键: 100 },
    序号: 2,
    队伍序号: 1,
    邀请序号: 1
  } as unknown as 匹配存档;
  const 状态 = 反序列化匹配(存档);
  assert.deepEqual(Object.keys(状态.在线), ['p1']);
  assert.deepEqual(状态.队伍['队伍-1'].成员ids, ['p1', 'p2']);
  assert.equal(状态.在线.p1.队伍id, '队伍-1');
  assert.equal(状态.离线.p2.队伍id, '队伍-1');
  assert.equal(Object.keys(状态.邀请).length, 0);
  assert.deepEqual(状态.拒绝冷却, { 键: 100 });
});

test('房间匹配_线快照人数与容量', () => {
  const 状态 = 房间({ 单线容量: 2, 队伍上限: 2 });
  进(状态, ['p1', 'p2', 'p3']);
  assert.deepEqual(线快照(状态), [
    { 线号: 1, 人数: 2, 容量: 2 },
    { 线号: 2, 人数: 1, 容量: 2 }
  ]);
});

test('房间匹配_队伍成员排序与在线标记', () => {
  const 状态 = 房间({ 单线容量: 4, 队伍上限: 4 });
  进(状态, ['p1', 'p2', 'p3']);
  组队(状态, 'p1');
  拉入(状态, 'p1', 'p2');
  拉入(状态, 'p1', 'p3');
  匹配离开(状态, 'p2', 0);
  const 成员 = 队伍成员(状态, '队伍-1');
  assert.deepEqual(成员.map(项 => [项.id, 项.在线, 项.队长]), [
    ['p1', true, true],
    ['p2', false, false],
    ['p3', true, false]
  ]);
});

test('房间匹配_清理过期线号不回收', () => {
  const 状态 = 房间({ 单线容量: 1, 队伍上限: 1 });
  进(状态, ['p1', 'p2']);
  匹配离开(状态, 'p1', 0);
  匹配离开(状态, 'p2', 0);
  const 清理 = 清理过期(状态, 1000);
  assert.equal(清理.离线, 2);
  assert.equal(状态.线数, 2);
  进(状态, ['p3'], 1000);
  assert.equal(线号(状态, 'p3'), 1);
  assert.deepEqual(线快照(状态), [
    { 线号: 1, 人数: 1, 容量: 1 },
    { 线号: 2, 人数: 0, 容量: 1 }
  ]);
});
