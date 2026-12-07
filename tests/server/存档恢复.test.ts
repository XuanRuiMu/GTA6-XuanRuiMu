import { test } from 'node:test';
import assert from 'node:assert/strict';
import { 世界房间 } from '../../server/world/世界房间.js';
import { 校验和 } from '../../shared/domain/存档.js';
import { 原生任务表 } from '../../shared/domain/任务数据.js';
import { 商店表 } from '../../shared/domain/商店实体.js';

const 玩家编号 = '读档';

function 建房() {
  const 现在 = { 值: 4_000_000 };
  const 房间 = new 世界房间('读档测试房', () => 现在.值, () => 0.5, () => {});
  const 玩家 = 房间.加入(玩家编号, '测试者', { cash: 1000, bank: 2000 });
  return { 现在, 房间, 玩家 };
}

const 首个任务 = 原生任务表[0];
const 第二个任务 = 原生任务表[1];

function 空任务存档(): Record<string, unknown> {
  return { 版本: 1, 活动任务: null, 任务: {}, 已错过: [] };
}

function 任务存档() {
  return {
    版本: 1,
    活动任务: 首个任务.id,
    任务: {
      [首个任务.id]: { 状态: '进行中', 步骤: 2, 检查点: 2, 步骤开始: 4_000_000, 任务开始: 4_000_000, 失败次数: 0, 死亡次数: 0, 失败原因: null, 已领奖: false, 跳过次数: 0 },
      [第二个任务.id]: { 状态: '已完成', 步骤: 第二个任务.步骤.length, 检查点: 第二个任务.步骤.length, 步骤开始: 4_000_000, 任务开始: 4_000_000, 失败次数: 0, 死亡次数: 0, 失败原因: null, 已领奖: true, 跳过次数: 0 }
    },
    已错过: []
  };
}

function 构造内容(覆盖: Record<string, unknown> = {}) {
  return {
    位置: { x: 120.5, y: 1.2, z: -340.25 },
    朝向: 1.57,
    现金: 48250,
    银行: 12000,
    武器: { fists: { magazine: 0, reserve: 0 }, pistol: { magazine: 7, reserve: 40 } },
    收藏: ['收藏卡-01', '杂志-01'],
    载具: 'car-1',
    原生任务存档: 空任务存档(),
    ...覆盖
  };
}

function 消息(内容: Record<string, unknown>, 覆盖: Record<string, unknown> = {}) {
  return { 版本: 1, 校验: 校验和(JSON.stringify(内容)), 内容, ...覆盖 };
}

function 记住(player: { position: { x: number; y: number; z: number }; cash: number; bank: number; weapons: Record<string, unknown>; 收藏条目: string[] }) {
  return { 位置: { ...player.position }, 现金: player.cash, 银行: player.bank, 武器: structuredClone(player.weapons), 收藏: [...player.收藏条目] };
}

test('读档_完整恢复把位置现金武器收藏载具和任务一起落地', () => {
  const { 房间 } = 建房();
  const 内容 = 构造内容({ 原生任务存档: 任务存档() });
  const 结果 = 房间.恢复存档(玩家编号, 消息(内容));
  assert.equal(结果.ok, true);
  if (!结果.ok) return;
  assert.deepEqual(结果.回执.恢复, ['位置', '朝向', '现金', '银行存款', '武器', '收藏', '任务进度', '载具']);
  assert.deepEqual(结果.回执.降级, []);
  const 自身 = 房间.快照(玩家编号).self!;
  assert.deepEqual(自身.position, { x: 120.5, y: 1.2, z: -340.25 });
  assert.equal(自身.heading, 1.57);
  assert.equal(自身.cash, 999);
  assert.equal(自身.bank, 12000 + 48250 - 999);
  assert.equal(自身.vehicleId, 'car-1');
  assert.deepEqual([...自身.收藏!].sort(), ['收藏卡-01', '杂志-01'].sort());
  assert.equal(结果.回执.任务.进行中, 首个任务.id);
  assert.equal(结果.回执.任务.已完成, 1);
});

test('读档_恢复后位置与现金精确等于存档值', () => {
  const { 房间 } = 建房();
  const 结果 = 房间.恢复存档(玩家编号, 消息(构造内容({ 位置: { x: -1858.3, y: 0, z: -2986.6 }, 现金: 3, 银行: 0, 载具: '', 朝向: 0 })));
  assert.equal(结果.ok, true);
  const 自身 = 房间.快照(玩家编号).self!;
  assert.deepEqual(自身.position, { x: -1858.3, y: 0, z: -2986.6 });
  assert.equal(自身.cash, 3);
  assert.equal(自身.bank, 0);
  assert.equal(结果.ok && 结果.回执.现金, 3);
});

test('读档_恢复后物品栏数量与存档逐把武器一致', () => {
  const { 房间 } = 建房();
  const 结果 = 房间.恢复存档(玩家编号, 消息(构造内容({ 武器: { fists: { magazine: 0, reserve: 0 }, pistol: { magazine: 7, reserve: 40 }, smg: { magazine: 30, reserve: 90 } } })));
  assert.equal(结果.ok, true);
  const 武器 = 房间.快照(玩家编号).self!.weapons as Record<string, { magazine: number; reserve: number }>;
  assert.deepEqual(武器.pistol, { magazine: 7, reserve: 40 });
  assert.deepEqual(武器.smg, { magazine: 30, reserve: 90 });
  assert.equal(结果.ok && 结果.回执.武器, 3);
});

test('读档_物品栏数组形式按备弹恢复', () => {
  const { 房间 } = 建房();
  const 内容 = 构造内容({ 物品栏: [{ 物品: 'pistol', 数量: 42 }, { 物品: 'pistol', 数量: 8 }] });
  delete (内容 as Record<string, unknown>).武器;
  const 结果 = 房间.恢复存档(玩家编号, 消息(内容));
  assert.equal(结果.ok, true);
  const 武器 = 房间.快照(玩家编号).self!.weapons as Record<string, { magazine: number; reserve: number }>;
  assert.deepEqual(武器.pistol, { magazine: 0, reserve: 50 });
});

test('读档_恢复后任务进度与存档一致且能继续推进', () => {
  const { 房间 } = 建房();
  const 结果 = 房间.恢复存档(玩家编号, 消息(构造内容({ 原生任务存档: 任务存档() })));
  assert.equal(结果.ok, true);
  const 任务 = 房间.快照(玩家编号).missions ?? [];
  const 进行中 = 任务.find(项 => 项[0] === 首个任务.id);
  assert.ok(进行中);
  assert.equal(进行中![1], 2);
  assert.equal(进行中![2], 2);
  const 已完成 = 任务.find(项 => 项[0] === 第二个任务.id);
  assert.ok(已完成);
  assert.equal(已完成![1], 3);
  assert.equal(已完成![2], 第二个任务.步骤.length);
});

test('读档_缺字段明确拒绝且不改动任何状态', () => {
  const { 房间, 玩家 } = 建房();
  const 恢复前 = 记住(玩家);
  const 内容 = 构造内容();
  delete (内容 as Record<string, unknown>).位置;
  const 结果 = 房间.恢复存档(玩家编号, 消息(内容));
  assert.equal(结果.ok, false);
  assert.equal(结果.ok === false && 结果.原因, '缺少位置');
  assert.equal(结果.ok === false && 结果.说明, '存档缺少有效的角色位置');
  assert.deepEqual(记住(玩家), 恢复前);
});

test('读档_越界字段逐项明确拒绝', () => {
  const { 房间, 玩家 } = 建房();
  const 恢复前 = 记住(玩家);
  const 用例: Array<[Record<string, unknown>, string]> = [
    [{ 现金: 2_000_000_000 }, '现金越界'],
    [{ 银行: -1 }, '银行越界'],
    [{ 位置: { x: 9000, y: 1, z: 0 } }, '位置越界'],
    [{ 位置: { x: 0, y: 9000, z: 0 } }, '位置越界'],
    [{ 武器: { pistol: { magazine: 99, reserve: 0 } } }, '武器越界'],
    [{ 武器: { 火箭筒: { magazine: 1, reserve: 1 } } }, '武器越界'],
    [{ 收藏: ['不存在的收藏'] }, '收藏越界'],
    [{ 载具: 'x'.repeat(80) }, '载具越界'],
    [{ 原生任务存档: { 版本: 9, 活动任务: null, 任务: {}, 已错过: [] } }, '任务存档越界']
  ];
  for (const [覆盖, 原因] of 用例) {
    const 结果 = 房间.恢复存档(玩家编号, 消息(构造内容(覆盖)));
    assert.equal(结果.ok, false, JSON.stringify(覆盖));
    assert.equal(结果.ok === false && 结果.原因, 原因, JSON.stringify(覆盖));
  }
  assert.deepEqual(记住(玩家), 恢复前);
});

test('读档_版本不符三种情况各自给出原因', () => {
  const { 房间 } = 建房();
  const 内容 = 构造内容();
  const 缺版本 = 房间.恢复存档(玩家编号, { 校验: 校验和(JSON.stringify(内容)), 内容 });
  assert.equal(缺版本.ok === false && 缺版本.原因, '缺少版本');
  const 过新 = 房间.恢复存档(玩家编号, 消息(内容, { 版本: 2 }));
  assert.equal(过新.ok === false && 过新.原因, '版本过新');
  assert.equal(过新.ok === false && 过新.说明, '存档来自更新的版本，无法读取');
  const 过旧 = 房间.恢复存档(玩家编号, 消息(内容, { 版本: 0 }));
  assert.equal(过旧.ok === false && 过旧.原因, '版本过旧');
});

test('读档_校验不符拒绝且不改动任何状态', () => {
  const { 房间, 玩家 } = 建房();
  const 恢复前 = 记住(玩家);
  const 内容 = 构造内容();
  const 消息体 = 消息(内容);
  (内容 as Record<string, unknown>).现金 = 999999;
  const 结果 = 房间.恢复存档(玩家编号, 消息体);
  assert.equal(结果.ok === false && 结果.原因, '校验不符');
  assert.equal(结果.ok === false && 结果.说明, '存档校验不通过');
  assert.deepEqual(记住(玩家), 恢复前);
});

test('读档_任务存档不合法时整体回滚', () => {
  const { 房间, 玩家 } = 建房();
  const 恢复前 = 记住(玩家);
  const 坏任务 = 任务存档();
  (坏任务.任务 as Record<string, Record<string, unknown>>)[首个任务.id].步骤 = 99;
  const 结果 = 房间.恢复存档(玩家编号, 消息(构造内容({ 原生任务存档: 坏任务 })));
  assert.equal(结果.ok === false && 结果.原因, '任务存档不合法');
  assert.deepEqual(记住(玩家), 恢复前);
  assert.equal(房间.快照(玩家编号).self!.vehicleId, null);
});

test('读档_载具不存在时退回步行并在回执写明降级', () => {
  const { 房间 } = 建房();
  const 结果 = 房间.恢复存档(玩家编号, 消息(构造内容({ 载具: 'ghost-9' })));
  assert.equal(结果.ok, true);
  if (!结果.ok) return;
  assert.equal(结果.回执.载具, null);
  assert.equal(结果.回执.降级.length, 1);
  assert.match(结果.回执.降级[0], /载具不存在/);
  assert.equal(房间.快照(玩家编号).self!.vehicleId, null);
  assert.equal(结果.回执.恢复.includes('载具'), false);
});

test('读档_船在陆地上恢复时降级为步行', () => {
  const { 房间 } = 建房();
  const 结果 = 房间.恢复存档(玩家编号, 消息(构造内容({ 载具: 'boat-1' })));
  assert.equal(结果.ok, true);
  assert.equal(结果.ok && 结果.回执.载具, null);
  assert.match(结果.ok ? 结果.回执.降级[0] : '', /不匹配/);
});

test('读档_玩法进行中拒绝恢复', () => {
  const { 房间, 玩家 } = 建房();
  const 商店 = 商店表.BianLiDian;
  const 开店前 = 房间.恢复存档(玩家编号, 消息(构造内容({ 位置: { x: 商店.x, y: 0, z: 商店.z }, 载具: '' })));
  assert.equal(开店前.ok, true);
  assert.equal(房间.动作(玩家编号, 'rob:start', 'BianLiDian'), true);
  const 恢复前 = 记住(玩家);
  const 结果 = 房间.恢复存档(玩家编号, 消息(构造内容()));
  assert.equal(结果.ok === false && 结果.原因, '进行中玩法');
  assert.equal(结果.ok === false && 结果.说明, '正在进行玩法或抢劫，结束后才能读档');
  assert.deepEqual(记住(玩家), 恢复前);
});

test('读档_成功时向该玩家推送带回执的存档事件', () => {
  const { 房间 } = 建房();
  const 结果 = 房间.恢复存档(玩家编号, 消息(构造内容({ 原生任务存档: 任务存档() })));
  assert.equal(结果.ok, true);
  const 事件 = 房间.取出事件(玩家编号).filter(项 => 项.type === 'save:loaded');
  assert.equal(事件.length, 1);
  assert.deepEqual(事件[0].payload?.恢复, ['位置', '朝向', '现金', '银行存款', '武器', '收藏', '任务进度', '载具']);
  assert.equal(事件[0].payload?.现金, 999);
  assert.deepEqual(房间.取出事件('别人'), []);
});

test('读档_拒绝时不推送存档事件', () => {
  const { 房间 } = 建房();
  const 结果 = 房间.恢复存档(玩家编号, 消息(构造内容({ 现金: 2_000_000_000 })));
  assert.equal(结果.ok, false);
  assert.deepEqual(房间.取出事件(玩家编号).filter(项 => 项.type === 'save:loaded'), []);
});

test('读档_快照只在任务存档变化时下发完整存档', () => {
  const { 房间 } = 建房();
  const 首帧 = 房间.快照(玩家编号).self as Record<string, unknown>;
  assert.equal(Object.hasOwn(首帧, '原生任务存档'), true);
  const 次帧 = 房间.快照(玩家编号).self as Record<string, unknown>;
  assert.equal(Object.hasOwn(次帧, '原生任务存档'), false);
  assert.equal(次帧.原生任务修订, 首帧.原生任务修订);
  const 恢复 = 房间.恢复存档(玩家编号, 消息(构造内容({ 原生任务存档: 任务存档() })));
  assert.equal(恢复.ok, true);
  const 变更帧 = 房间.快照(玩家编号).self as Record<string, unknown>;
  assert.equal(Object.hasOwn(变更帧, '原生任务存档'), true);
  assert.ok(Number(变更帧.原生任务修订) > Number(首帧.原生任务修订));
  const 存档 = 变更帧.原生任务存档 as { 任务: Record<string, { 状态: string }> };
  assert.equal(存档.任务[首个任务.id].状态, '进行中');
  房间.快照(玩家编号);
  const 稳定帧 = 房间.快照(玩家编号).self as Record<string, unknown>;
  assert.equal(Object.hasOwn(稳定帧, '原生任务存档'), false);
});

test('读档_快照下发的任务存档能原样通过读档校验', () => {
  const { 房间, 玩家 } = 建房();
  const 首帧 = 房间.快照(玩家编号).self as Record<string, unknown>;
  const 下发 = 首帧.原生任务存档 as Record<string, unknown>;
  const 内容 = 构造内容({ 原生任务存档: 下发 });
  const 结果 = 房间.恢复存档(玩家编号, 消息(内容));
  assert.equal(结果.ok, true);
  assert.deepEqual(玩家.position, { x: 120.5, y: 1.2, z: -340.25 });
});

test('读档_自拟任务接取后读档回到可接', () => {
  const { 房间 } = 建房();
  assert.equal(房间.动作(玩家编号, 'mission:accept', 'welcome-vice-city'), true);
  assert.equal(房间.快照(玩家编号).legacyMissions?.find(项 => 项.id === 'welcome-vice-city')?.status, 'active');
  const 结果 = 房间.恢复存档(玩家编号, 消息(构造内容({
    任务进度: [{ id: 'welcome-vice-city', 状态: '可接', 步骤: 0 }]
  })));
  assert.equal(结果.ok, true);
  assert.deepEqual(结果.ok && 结果.回执.降级, []);
  const 任务 = 房间.快照(玩家编号).legacyMissions?.find(项 => 项.id === 'welcome-vice-city');
  assert.equal(任务?.status, 'available');
  assert.equal(任务?.step, 0);
  assert.equal(房间.动作(玩家编号, 'mission:accept', 'welcome-vice-city'), true);
});

test('读档_存档里没有的进行中任务读档后消失', () => {
  const { 房间 } = 建房();
  assert.equal(房间.动作(玩家编号, 'mission:accept', 'welcome-vice-city'), true);
  const 结果 = 房间.恢复存档(玩家编号, 消息(构造内容({
    任务进度: [{ id: 'ocean-drive-run', 状态: '进行中', 步骤: 1 }]
  })));
  assert.equal(结果.ok, true);
  const 快照 = 房间.快照(玩家编号).legacyMissions ?? [];
  assert.equal(快照.find(项 => 项.id === 'welcome-vice-city')?.status, 'available');
  assert.equal(快照.find(项 => 项.id === 'ocean-drive-run')?.status, 'active');
  assert.equal(快照.find(项 => 项.id === 'ocean-drive-run')?.step, 1);
});

test('读档_自拟任务步骤对不上时归零并记降级', () => {
  const { 房间 } = 建房();
  const 结果 = 房间.恢复存档(玩家编号, 消息(构造内容({
    任务进度: [{ id: 'welcome-vice-city', 状态: '进行中', 步骤: 99 }]
  })));
  assert.equal(结果.ok, true);
  if (!结果.ok) return;
  assert.ok(结果.回执.降级.some(项 => 项.includes('welcome-vice-city') && 项.includes('归零')), JSON.stringify(结果.回执.降级));
  const 任务 = 房间.快照(玩家编号).legacyMissions?.find(项 => 项.id === 'welcome-vice-city');
  assert.equal(任务?.status, 'active');
  assert.equal(任务?.step, 0);
});

test('读档_原生任务与任务进度冲突以任务存档为准并记降级', () => {
  const { 房间 } = 建房();
  const 结果 = 房间.恢复存档(玩家编号, 消息(构造内容({
    原生任务存档: 任务存档(),
    任务进度: [
      { id: 首个任务.id, 状态: '已完成', 步骤: 首个任务.步骤.length },
      { id: 第二个任务.id, 状态: '可接', 步骤: 0 }
    ]
  })));
  assert.equal(结果.ok, true);
  if (!结果.ok) return;
  assert.ok(结果.回执.降级.some(项 => 项.includes(首个任务.id) && 项.includes('按任务存档恢复')), JSON.stringify(结果.回执.降级));
  assert.ok(结果.回执.降级.some(项 => 项.includes(第二个任务.id) && 项.includes('按任务存档恢复')));
  const 任务 = 房间.快照(玩家编号).missions ?? [];
  assert.equal(任务.find(项 => 项[0] === 首个任务.id)![1], 2);
  assert.equal(任务.find(项 => 项[0] === 第二个任务.id)![1], 3);
  assert.equal(结果.回执.任务.进行中, 首个任务.id);
  assert.equal(结果.回执.任务.已完成, 1);
});

test('读档_任务进度列不合法时明确拒绝', () => {
  const { 房间, 玩家 } = 建房();
  const 恢复前 = 记住(玩家);
  const 用例: Array<[unknown, string]> = [
    [[{ id: '', 状态: '进行中', 步骤: 0 }], '任务进度越界'],
    [[{ id: 'welcome-vice-city', 状态: '', 步骤: 0 }], '任务进度越界'],
    [[{ id: 'welcome-vice-city', 状态: '进行中', 步骤: -1 }], '任务进度越界'],
    [[{ id: 'a'.repeat(49), 状态: '进行中', 步骤: 0 }], '任务进度越界'],
    ['不是数组', '任务进度越界']
  ];
  for (const [值, 原因] of 用例) {
    const 结果 = 房间.恢复存档(玩家编号, 消息(构造内容({ 任务进度: 值 })));
    assert.equal(结果.ok, false, JSON.stringify(值));
    assert.equal(结果.ok === false && 结果.原因, 原因);
    assert.deepEqual(记住(玩家), 恢复前);
  }
});
