import { test } from 'node:test';
import assert from 'node:assert/strict';
import { 原生任务领域, 跳过所需失败次数, 跳过折扣 } from '../../shared/domain/原生任务领域.js';
import type { 原生任务定义 } from '../../shared/domain/任务数据.js';
import { 世界房间 } from '../../server/world/世界房间.js';
import { 解析客户端消息 } from '../../shared/protocol/消息协议.js';
import { 初始玩家存档 } from '../../shared/domain/玩家状态.js';
import { 失败选项表 } from '../../client/ui/任务失败界面.js';

const 测试任务表: readonly 原生任务定义[] = [{
  id: '检查点测试',
  英文原名: 'Checkpoint Test',
  中文译名: '检查点测试',
  章节: 1,
  章内顺序: 1,
  发布者: '测试',
  接取地点: { 设施: '监狱', 区域: '测试区' },
  前置: [],
  步骤: [
    { 原型: '交互', 参数: { 对象: '甲' }, 描述: '与甲交互' },
    { 原型: '交互', 参数: { 对象: '乙' }, 描述: '与乙交互' },
    { 原型: '交互', 参数: { 对象: '丙' }, 描述: '与丙交互' },
    { 原型: '交互', 参数: { 对象: '丁' }, 描述: '与丁交互' },
  ],
  失败条件: { 条目: [], 注明: '测试' },
  奖励: { 有奖励: true, 现金: 1000, 其他: [], 待补充: false },
  来源: '测试',
  数据可信度: '待补充',
}];

function 新领域() {
  return new 原生任务领域({ 任务表: 测试任务表, 时钟: () => 1_700_000_000_000, 坐标表: () => null });
}

function 推进(领域: 原生任务领域, 对象: string) {
  return 领域.推进({ 位置: { x: 0, z: 0 }, 交互事件: [{ 对象, 成功: true }] });
}

function 死亡(领域: 原生任务领域) {
  return 领域.推进({ 位置: { x: 0, z: 0 }, 玩家存活: false });
}

function 视图(领域: 原生任务领域) {
  return 领域.列表().find(项 => 项.id === '检查点测试')!;
}

test('检查点_每完成一个步骤推进一格', () => {
  const 领域 = 新领域();
  领域.接取('检查点测试');
  assert.equal(视图(领域).检查点, 0);
  推进(领域, '甲');
  assert.equal(视图(领域).检查点, 1);
  推进(领域, '乙');
  assert.equal(视图(领域).检查点, 2);
  assert.equal(视图(领域).已完成步骤, 2);
  assert.equal(视图(领域).状态, '进行中');
});

test('检查点_死亡不清检查点只记失败次数', () => {
  const 领域 = 新领域();
  领域.接取('检查点测试');
  推进(领域, '甲');
  推进(领域, '乙');
  const 结果 = 死亡(领域);
  assert.equal(结果.结果, '失败');
  assert.equal(结果.失败原因, '死亡');
  const 死亡后 = 视图(领域);
  assert.equal(死亡后.状态, '失败');
  assert.equal(死亡后.检查点, 2, '死亡不清零检查点');
  assert.equal(死亡后.失败次数, 1);
});

test('检查点_重开从检查点起而不是从零开始', () => {
  const 领域 = 新领域();
  领域.接取('检查点测试');
  推进(领域, '甲');
  推进(领域, '乙');
  死亡(领域);
  assert.equal(领域.重开('检查点测试'), true);
  assert.equal(领域.快照()?.当前步骤, 3, '从第 3 步继续（前两步已过检查点）');
  assert.equal(视图(领域).状态, '进行中');
});

test('检查点_接取失败任务同样从检查点继续', () => {
  const 领域 = 新领域();
  领域.接取('检查点测试');
  推进(领域, '甲');
  死亡(领域);
  assert.equal(领域.接取('检查点测试'), true);
  assert.equal(领域.快照()?.当前步骤, 2);
});

test('检查点_失败次数累加且写入视图', () => {
  const 领域 = 新领域();
  for (let 次 = 0; 次 < 跳过所需失败次数; 次++) {
    领域.接取('检查点测试');
    推进(领域, '甲');
    死亡(领域);
  }
  assert.equal(视图(领域).失败次数, 跳过所需失败次数);
  assert.equal(视图(领域).状态, '失败');
});

test('跳过_失败不足三次时拒绝', () => {
  const 领域 = 新领域();
  领域.接取('检查点测试');
  推进(领域, '甲');
  死亡(领域);
  assert.equal(领域.可跳过('检查点测试'), false);
  const 结果 = 领域.跳过检查点('检查点测试');
  assert.equal(结果.ok, false);
  assert.equal(结果.原因, '失败次数不足');
  assert.equal(视图(领域).状态, '失败', '被拒后仍是失败状态');
});

test('跳过_失败三次后允许并直接跳到下一步', () => {
  const 领域 = 新领域();
  for (let 次 = 0; 次 < 跳过所需失败次数; 次++) {
    领域.接取('检查点测试');
    死亡(领域);
  }
  assert.equal(视图(领域).检查点, 0);
  assert.equal(领域.可跳过('检查点测试'), true);
  const 结果 = 领域.跳过检查点('检查点测试');
  assert.equal(结果.ok, true);
  assert.equal(结果.步骤, 2, '跳过当前检查点，从第 2 步开始');
  assert.equal(领域.快照()?.当前步骤, 2);
  assert.equal(视图(领域).跳过次数, 1);
});

test('跳过_进行中的任务不能跳过', () => {
  const 领域 = 新领域();
  for (let 次 = 0; 次 < 跳过所需失败次数; 次++) {
    领域.接取('检查点测试');
    死亡(领域);
  }
  领域.重开('检查点测试');
  const 结果 = 领域.跳过检查点('检查点测试');
  assert.equal(结果.ok, false);
  assert.equal(结果.原因, '未失败');
});

test('跳过_折扣按次数递减并保底五成', () => {
  assert.equal(跳过折扣(0), 1);
  assert.equal(Math.round(跳过折扣(1) * 100), 90);
  assert.equal(Math.round(跳过折扣(2) * 100), 80);
  assert.equal(Math.round(跳过折扣(5) * 100), 50);
  assert.equal(跳过折扣(9), 0.5);
});

test('跳过_完成时奖励按折扣发放', () => {
  const 领域 = 新领域();
  for (let 次 = 0; 次 < 跳过所需失败次数; 次++) {
    领域.接取('检查点测试');
    死亡(领域);
  }
  const 跳过 = 领域.跳过检查点('检查点测试');
  assert.equal(跳过.ok, true);
  assert.equal(跳过.步骤, 2);
  let 结果 = 推进(领域, '乙');
  assert.equal(结果.结果, '进行中');
  结果 = 推进(领域, '丙');
  assert.equal(结果.结果, '进行中');
  结果 = 推进(领域, '丁');
  assert.equal(结果.结果, '完成');
  assert.equal(结果.折扣, 0.9);
  assert.equal(结果.奖励?.现金, 900, '跳过一次奖励打九折');
});

test('跳过_两次跳过奖励打八折', () => {
  const 领域 = 新领域();
  for (let 次 = 0; 次 < 跳过所需失败次数; 次++) {
    领域.接取('检查点测试');
    死亡(领域);
  }
  assert.equal(领域.跳过检查点('检查点测试').ok, true);
  死亡(领域);
  assert.equal(视图(领域).跳过次数, 1);
  assert.equal(领域.跳过检查点('检查点测试').ok, true);
  const 后 = 视图(领域);
  assert.equal(后.跳过次数, 2);
  assert.equal(Math.round(后.奖励折扣 * 100), 80);
});

test('跳过_存档往返保留检查点失败次数与跳过次数', () => {
  const 领域 = 新领域();
  领域.接取('检查点测试');
  推进(领域, '甲');
  推进(领域, '乙');
  死亡(领域);
  for (let 次 = 1; 次 < 跳过所需失败次数; 次++) {
    领域.接取('检查点测试');
    死亡(领域);
  }
  const 跳过 = 领域.跳过检查点('检查点测试');
  assert.equal(跳过.步骤, 4, '跳过当前卡住的第 3 步，从第 4 步开始');
  死亡(领域);
  const 存档 = JSON.parse(JSON.stringify(领域.序列化()));
  const 恢复领域 = new 原生任务领域({ 任务表: 测试任务表, 时钟: () => 1_700_000_000_000, 坐标表: () => null });
  assert.equal(恢复领域.反序列化(存档), true);
  const 恢复视图 = 恢复领域.列表().find(项 => 项.id === '检查点测试')!;
  assert.equal(恢复视图.检查点, 3);
  assert.equal(恢复视图.失败次数, 跳过所需失败次数 + 1);
  assert.equal(恢复视图.跳过次数, 1);
});

test('跳过_清理非法存档字段', () => {
  const 领域 = 新领域();
  const 存档 = {
    版本: 1 as const,
    活动任务: null,
    任务: { 检查点测试: { 状态: '失败' as const, 步骤: 1, 步骤开始: 1, 任务开始: 1, 失败次数: 3, 死亡次数: 0, 失败原因: null, 已领奖: false, 检查点: -5, 跳过次数: 1e9 } },
    已错过: []
  };
  assert.equal(领域.反序列化(存档), true);
  const 视图项 = 视图(领域);
  assert.equal(视图项.检查点, 1);
  assert.equal(视图项.跳过次数, 0);
});

function 新房间(名: string) {
  const 房间 = new 世界房间(名, () => 1_700_000_000_000);
  const 玩家 = 房间.加入('a', '甲', { ...初始玩家存档(), cash: 500 });
  const 死亡 = () => {
    (房间 as unknown as { 死亡(id: string, 原因: 'player'): void }).死亡('a', 'player');
    玩家.alive = true;
    玩家.health = 100;
  };
  return { 房间, 玩家, 死亡 };
}

test('房间_死亡失败后重开走检查点', () => {
  const { 房间, 死亡 } = 新房间('检查点房');
  assert.equal(房间.动作('a', 'mission:accept', 'prologue'), true);
  assert.equal(房间.动作('a', 'mission:confirm'), true, '过场确认推进到第 2 步');
  assert.equal((房间.快照('a').missions?.find(项 => 项[0] === 'prologue') ?? [])[2], 1);
  死亡();
  const 失败事件 = 房间.取出事件('a').filter(项 => 项.type === 'mission:failed');
  assert.equal(失败事件.length, 1);
  assert.equal(失败事件[0]?.payload?.检查点, 1);
  assert.equal(失败事件[0]?.payload?.失败次数, 1);
  assert.equal(失败事件[0]?.payload?.可跳过, false);
  assert.equal(房间.动作('a', 'mission:restart', 'prologue'), true);
  const 重开事件 = 房间.取出事件('a').filter(项 => 项.type === 'mission:started').at(-1);
  assert.equal(重开事件?.payload?.step, 2, '重开后从第二个检查点继续');
  assert.equal(重开事件?.payload?.重开, true);
});

test('房间_失败三次后可跳过并广播折扣', () => {
  const { 房间, 死亡 } = 新房间('检查点房二');
  for (let 次 = 0; 次 < 跳过所需失败次数; 次++) {
    assert.equal(房间.动作('a', 'mission:accept', 'prologue'), true);
    死亡();
  }
  const 失败事件 = 房间.取出事件('a').filter(项 => 项.type === 'mission:failed');
  assert.equal(失败事件.length, 跳过所需失败次数);
  assert.equal(失败事件.at(-1)?.payload?.失败次数, 跳过所需失败次数);
  assert.equal(失败事件.at(-1)?.payload?.可跳过, true);
  assert.equal(房间.动作('a', 'mission:skip', 'prologue'), true);
  const 跳过事件 = 房间.取出事件('a').filter(项 => 项.type === 'mission:skipped');
  assert.equal(跳过事件.length, 1);
  assert.equal(跳过事件[0]?.payload?.step, 2);
  assert.equal(Math.round(Number(跳过事件[0]?.payload?.折扣) * 100), 90);
  assert.equal(房间.动作('a', 'mission:skip', 'prologue'), false, '进行中的任务不能再跳过');
});

test('房间_未失败时跳过被拒', () => {
  const { 房间 } = 新房间('检查点房三');
  assert.equal(房间.动作('a', 'mission:skip', 'prologue'), false);
  房间.动作('a', 'mission:accept', 'prologue');
  assert.equal(房间.动作('a', 'mission:skip', 'prologue'), false);
});

test('协议_重开与跳过消息校验', () => {
  assert.deepEqual(解析客户端消息(JSON.stringify({ type: 'mission:restart', missionId: 'prologue' })), { type: 'mission:restart', missionId: 'prologue' });
  assert.deepEqual(解析客户端消息(JSON.stringify({ type: 'mission:skip' })), { type: 'mission:skip' });
  assert.equal(解析客户端消息(JSON.stringify({ type: 'mission:restart', missionId: 'a'.repeat(40) })), null);
});

test('失败界面_跳过检查点排第二且需要可跳过', () => {
  assert.deepEqual(失败选项表.map(项 => 项.编号), ['重试任务', '跳过检查点', '退出任务']);
  const 跳过项 = 失败选项表.find(项 => 项.编号 === '跳过检查点') as { 需要可跳过?: boolean };
  assert.equal(跳过项.需要可跳过, true);
});
