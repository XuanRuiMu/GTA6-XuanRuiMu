import { test } from 'node:test';
import assert from 'node:assert/strict';
import { 世界房间 } from '../../server/world/世界房间.js';
import { 初始玩家存档 } from '../../shared/domain/玩家状态.js';
import { 玩法定义表 } from '../../shared/domain/玩法领域.js';
import { 街机总波数, 街机波次表, 街机时限毫秒, 街机子弹上限, 街机通关奖励每条命 } from '../../shared/domain/电子游戏领域.js';

const 街机柜 = 玩法定义表.电子游戏.场地[1];

function 建房() {
  let 现在 = 5_000_000;
  const 房间 = new 世界房间('电子游戏测试房', () => 现在, () => 0.5);
  房间.加入('p1', '甲', { ...初始玩家存档() });
  房间.玩家.get('p1')!.position = { x: 街机柜.x, y: 0, z: 街机柜.z };
  return {
    房间,
    推进时间(毫秒: number) { 现在 += 毫秒; },
    跳帧(毫秒 = 50) { 现在 += 毫秒; 房间.推进(0.05); },
    取玩法() { return 房间.快照('p1').self?.玩法 as Record<string, unknown> | null; },
    取玩家() { return 房间.玩家.get('p1')!; }
  };
}

function 开打(房: ReturnType<typeof 建房>): void {
  assert.equal(房.房间.动作('p1', 'play:start', `电子游戏|${街机柜.id}`), true);
}

function 输入(房: ReturnType<typeof 建房>, 移动: number, 开火: boolean): boolean {
  return 房.房间.动作('p1', 'play:arcade', 移动, 开火 ? 1 : 0);
}

test('电子游戏服务端_直接报分数拿不到最高分', () => {
  const 房 = 建房();
  开打(房);
  assert.equal(房.房间.动作('p1', 'play:finish'), true);
  const 玩家 = 房.取玩家();
  assert.equal(玩家.玩法最高分['电子游戏'] ?? 0, 0);
  assert.equal(玩家.挑战状态.金牌.includes('电子游戏'), false);
  assert.equal(房.取玩法(), null);
});

test('电子游戏服务端_伪造通关载荷不生效', () => {
  const 房 = 建房();
  开打(房);
  const 伪造 = 房.房间.动作('p1', 'play:arcade', { 分数: 999, 通关: true, 命: 9 } as unknown as number, 1);
  assert.equal(伪造, false);
  assert.equal(房.房间.动作('p1', 'play:finish'), true);
  const 玩家 = 房.取玩家();
  assert.equal(玩家.玩法最高分['电子游戏'] ?? 0, 0);
  assert.equal(玩家.挑战状态.挑战完成.includes('电子游戏-通关'), false);
  assert.equal(玩家.挑战状态.金牌.includes('电子游戏'), false);
  assert.equal(玩家.物品栏.槽.length, 0);
});

test('电子游戏服务端_绕过时间限制立刻结算只有零分', () => {
  const 房 = 建房();
  开打(房);
  assert.equal(输入(房, 0, true), true);
  房.跳帧();
  const 事件 = 房.房间.动作('p1', 'play:finish');
  assert.equal(事件, true);
  const 结算事件 = 房.房间.取出事件().filter(项 => 项.type === 'play:finished');
  assert.equal(结算事件.length, 1);
  assert.equal(结算事件[0].payload?.得分, 0);
  assert.equal(结算事件[0].payload?.通关 ?? 结算事件[0].payload?.胜利, false);
  assert.equal(结算事件[0].payload?.完成, false);
  assert.equal(房.取玩家().玩法最高分['电子游戏'] ?? 0, 0);
});

test('电子游戏服务端_同一次推进里连点开火只按射速出弹', () => {
  const 房 = 建房();
  开打(房);
  for (let 次 = 0; 次 < 50; 次++) 输入(房, 0, true);
  const 快照 = 房.取玩法();
  assert.ok(快照);
  assert.ok(Array.isArray(快照.子弹));
  assert.ok((快照.子弹 as unknown[]).length <= 街机子弹上限 + 1);
  assert.equal(输入(房, Number.NaN, true), false, '非法横移被拒');
  assert.equal(输入(房, 2, true), false, '越界横移被拒');
});

test('电子游戏服务端_真打穿三波才通关_最高分与挑战一起写', () => {
  const 房 = 建房();
  开打(房);
  for (let 帧 = 0; 帧 < 20 * 120; 帧++) {
    const 快照 = 房.取玩法();
    if (!快照) break;
    const 敌机 = Array.isArray(快照.敌机) ? 快照.敌机 as Array<{ x: number; y: number }> : [];
    const 目标 = 敌机.filter(机 => 机.y > 6).sort((甲, 乙) => 甲.y - 乙.y)[0];
    const 玩家x = Number(快照.玩家x) || 50;
    const 移动 = 目标 ? Math.max(-1, Math.min(1, (目标.x - 玩家x) / 6)) : 0;
    输入(房, 移动, true);
    房.跳帧();
  }
  const 结算事件 = 房.房间.取出事件().filter(项 => 项.type === 'play:finished');
  assert.equal(结算事件.length, 1);
  const 载荷 = 结算事件[0].payload as Record<string, unknown>;
  assert.equal(载荷.结果, '通关');
  assert.equal(载荷.通关 ?? 载荷.胜利, true);
  assert.equal(载荷.波次, 街机总波数);
  assert.equal(载荷.击落数, 街机波次表.reduce((和, 波) => 和 + 波.数量, 0));
  assert.ok((载荷.得分 as number) >= 街机波次表.reduce((和, 波) => 和 + 波.数量, 0));
  const 玩家 = 房.取玩家();
  assert.equal(玩家.玩法最高分['电子游戏'], 载荷.得分);
  assert.equal(玩家.挑战状态.挑战完成.includes('电子游戏-通关'), true);
  assert.equal(玩家.挑战状态.金牌.includes('电子游戏'), true);
  assert.equal(玩家.玩法场次['电子游戏'], 1);
  assert.equal(房.房间.动作('p1', 'play:start', `电子游戏|${街机柜.id}`), false, '冷却中不能再开');
});

test('电子游戏服务端_放着不动命用尽判失败且最高分不涨', () => {
  const 房 = 建房();
  开打(房);
  for (let 帧 = 0; 帧 < 20 * 120; 帧++) {
    if (!房.取玩法()) break;
    房.跳帧();
  }
  const 结算事件 = 房.房间.取出事件().filter(项 => 项.type === 'play:finished');
  assert.equal(结算事件.length, 1);
  assert.equal(结算事件[0].payload?.结果, '失败');
  assert.equal(结算事件[0].payload?.得分, 0);
  const 玩家 = 房.取玩家();
  assert.equal(玩家.玩法最高分['电子游戏'] ?? 0, 0);
  assert.equal(玩家.挑战状态.金牌.includes('电子游戏'), false);
});

test('电子游戏服务端_五分钟到点自动结算且锁不上通关', () => {
  const 房 = 建房();
  开打(房);
  输入(房, 0, true);
  房.跳帧(街机时限毫秒 + 1);
  assert.equal(房.取玩法(), null);
  const 事件 = 房.房间.取出事件().filter(项 => 项.type === 'play:finished');
  assert.equal(事件.length, 1);
  assert.equal(事件[0].payload?.结果, '超时');
  assert.equal(事件[0].payload?.通关 ?? 事件[0].payload?.胜利, false);
  assert.equal(房.取玩家().挑战状态.挑战完成.includes('电子游戏-通关'), false);
});

test('电子游戏服务端_放弃进一分钟冷却且不写最高分', () => {
  const 房 = 建房();
  开打(房);
  输入(房, 0, true);
  房.跳帧();
  assert.equal(房.房间.动作('p1', 'play:abort'), true);
  assert.equal(房.取玩家().玩法最高分['电子游戏'] ?? 0, 0);
  assert.equal(房.房间.动作('p1', 'play:start', `电子游戏|${街机柜.id}`), false);
  房.推进时间(61 * 1000);
  assert.equal(房.房间.动作('p1', 'play:start', `电子游戏|${街机柜.id}`), true);
});

test('电子游戏服务端_离场清理会话_进玩法后不能上车也不能传送', () => {
  const 房 = 建房();
  开打(房);
  assert.equal(房.房间.动作('p1', 'enter', 'car-1'), false);
  assert.equal(房.房间.动作('p1', 'teleport', -582, -1200), false);
  房.房间.离开('p1');
  assert.equal(房.房间.快照('p1').self, undefined);
  const 房2 = 建房();
  开打(房2);
  assert.equal(房2.房间.动作('p1', 'play:start', `电子游戏|${街机柜.id}`), false, '不能重复开始');
  assert.equal(房2.取玩法()?.类型, '电子游戏');
});

test('电子游戏服务端_通关奖励与剩余命一致', () => {
  const 房 = 建房();
  开打(房);
  for (let 帧 = 0; 帧 < 20 * 120; 帧++) {
    const 快照 = 房.取玩法();
    if (!快照) break;
    const 敌机 = Array.isArray(快照.敌机) ? 快照.敌机 as Array<{ x: number; y: number }> : [];
    const 目标 = 敌机.filter(机 => 机.y > 6).sort((甲, 乙) => 甲.y - 乙.y)[0];
    const 玩家x = Number(快照.玩家x) || 50;
    输入(房, 目标 ? Math.max(-1, Math.min(1, (目标.x - 玩家x) / 6)) : 0, true);
    房.跳帧();
  }
  const 事件 = 房.房间.取出事件().filter(项 => 项.type === 'play:finished')[0];
  const 载荷 = 事件.payload as Record<string, unknown>;
  const 剩余命 = Number(载荷.剩余命);
  const 精英数 = 街机波次表.length;
  const 杂兵数 = Number(载荷.击落数) - 精英数;
  assert.equal(载荷.得分, 杂兵数 * 10 + 精英数 * 30 + 剩余命 * 街机通关奖励每条命);
});
