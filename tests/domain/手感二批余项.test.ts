import { test } from 'node:test';
import assert from 'node:assert/strict';
import { 反应种类, 音量衰减, 冷却可用, 规划反应, 反应半径米, 冷却毫秒, 每窗上限 } from '../../client/world/js/NPC音效反应.js';
import { 阶段线索, 构建时轴, 音画偏移校验, 镜头过渡进度 } from '../../client/world/js/任务演出时轴.js';

const 现在 = 1_800_000_000_000;

test('NPC反应_事件到反应种类映射', () => {
  assert.equal(反应种类('开枪'), '惊呼');
  assert.equal(反应种类('碰撞'), '避让');
  assert.equal(反应种类('靠近'), '注意');
  assert.equal(反应种类('未知事件'), '');
});

test('NPC音量_距离越远越小_越界为零_近处封顶', () => {
  assert.equal(音量衰减(0), Math.round(0.85 * 100) / 100);
  assert.ok(音量衰减(9) < 音量衰减(2));
  assert.equal(音量衰减(反应半径米), 0);
  assert.equal(音量衰减(999), 0);
  assert.equal(音量衰减(Number.NaN), 音量衰减(反应半径米));
});

test('NPC冷却_首次可触发_冷却内不可_冷却后恢复', () => {
  assert.equal(冷却可用(undefined, 现在), true);
  assert.equal(冷却可用(现在 - 冷却毫秒 + 1, 现在), false);
  assert.equal(冷却可用(现在 - 冷却毫秒, 现在), true);
  assert.equal(冷却可用(现在, Number.NaN), false);
});

test('NPC规划_只取半径内且按距离排序', () => {
  const 记录 = new Map();
  const 结果 = 规划反应([{ id: '近', x: 1, z: 0 }, { id: '中', x: 6, z: 0 }, { id: '远', x: 40, z: 0 }], '开枪', { x: 0, z: 0 }, 现在, 记录);
  assert.deepEqual(结果.map(项 => 项.id), ['近', '中']);
  assert.ok(结果[0].音量 > 结果[1].音量);
  assert.equal(结果[0].种类, '惊呼');
});

test('NPC规划_同一NPC冷却内不重复发声', () => {
  const 记录 = new Map();
  规划反应([{ id: '甲', x: 1, z: 0 }], '开枪', { x: 0, z: 0 }, 现在, 记录);
  const 立刻 = 规划反应([{ id: '甲', x: 1, z: 0 }], '开枪', { x: 0, z: 0 }, 现在 + 1000, 记录);
  assert.equal(立刻.length, 0);
  const 冷却后 = 规划反应([{ id: '甲', x: 1, z: 0 }], '开枪', { x: 0, z: 0 }, 现在 + 冷却毫秒 + 1, 记录);
  assert.equal(冷却后.length, 1);
});

test('NPC规划_每窗口有上限不一片乱叫', () => {
  const 记录 = new Map();
  const 群众 = Array.from({ length: 10 }, (_项, 号) => ({ id: `npc-${号}`, x: 1 + 号 * 0.1, z: 0 }));
  const 一次 = 规划反应(群众, '开枪', { x: 0, z: 0 }, 现在, 记录);
  assert.equal(一次.length, 每窗上限);
  const 紧接 = 规划反应(群众, '开枪', { x: 0, z: 0 }, 现在 + 500, 记录);
  assert.equal(紧接.length, 0);
  const 下一窗 = 规划反应(群众, '开枪', { x: 0, z: 0 }, 现在 + 2100, 记录);
  assert.ok(下一窗.length <= 每窗上限);
});

test('NPC规划_非法输入返回空', () => {
  assert.deepEqual(规划反应(null, '开枪', { x: 0, z: 0 }, 现在, new Map()), []);
  assert.deepEqual(规划反应([{ id: '甲', x: 1, z: 0 }], '未知', { x: 0, z: 0 }, 现在, new Map()), []);
  assert.deepEqual(规划反应([{ id: '甲', x: 1, z: 0 }], '开枪', null, 现在, new Map()), []);
});

test('演出时轴_接取到完成顺序单调且带镜头与音效', () => {
  const 时轴 = 构建时轴(['接取', '目标达成', '任务完成']);
  assert.equal(时轴.length, 3);
  assert.deepEqual(时轴.map(项 => 项.阶段), ['接取', '目标达成', '任务完成']);
  assert.ok(时轴[1].时刻毫秒 > 时轴[0].时刻毫秒);
  assert.ok(时轴[2].时刻毫秒 > 时轴[1].时刻毫秒);
  assert.ok(时轴.every(项 => typeof 项.镜头 === 'string' && 项.音效键));
  assert.deepEqual(音画偏移校验(时轴), []);
});

test('演出时轴_失败分支镜头下沉且未知阶段被跳过', () => {
  const 时轴 = 构建时轴(['接取', '不存在的阶段', '任务失败']);
  assert.equal(时轴.length, 2);
  assert.equal(时轴[1].镜头, '下沉');
  assert.equal(阶段线索('任务失败').音效键, '演出.失败');
});

test('演出校验_能指出倒退与缺键', () => {
  const 问题 = 音画偏移校验([{ 阶段: '接取', 时刻毫秒: 100, 音效键: 'a' }, { 阶段: '接取', 时刻毫秒: 50, 音效键: '' }]);
  assert.ok(问题.some(文 => 文.includes('倒退')));
  assert.ok(问题.some(文 => 文.includes('缺音效键')));
  assert.deepEqual(音画偏移校验(null), ['时轴缺省']);
});

test('镜头过渡_进出各占半程_中间满格', () => {
  assert.equal(镜头过渡进度(0, 1000), 0);
  assert.ok(镜头过渡进度(100, 1000) < 1);
  assert.equal(镜头过渡进度(500, 1000), 1);
  assert.ok(镜头过渡进度(950, 1000) < 1);
  assert.equal(镜头过渡进度(1000, 1000), 1);
});

type 假事件 = { type: string; detail?: unknown };
type 假安装NPC = { 统计: { 次数: number; 播放: number; 明细: Array<Record<string, unknown>> }; 销毁: () => void };
type 假安装演出 = { 统计: { 切换: Array<{ 阶段: string; 预设: string }>; 音效: Array<{ 阶段: string; 音效键: string; 已播: boolean }>; 阶段: string[] }; 销毁: () => void };

function 假窗口() {
  const 监听 = new Map<string, Array<(项: 假事件) => void>>();
  const 事件: 假事件[] = [];
  return {
    监听,
    事件,
    addEventListener(类型: string, 函数: (项: 假事件) => void) { const 表 = 监听.get(类型) ?? []; 表.push(函数); 监听.set(类型, 表); },
    removeEventListener(类型: string, 函数: (项: 假事件) => void) { const 表 = 监听.get(类型) ?? []; const 位 = 表.indexOf(函数); if (位 >= 0) 表.splice(位, 1); },
    dispatchEvent(项: 假事件) { 事件.push(项); (监听.get(项.type) ?? []).forEach(函数 => 函数(项)); return true; },
    发出(类型: string, detail?: unknown) { return this.dispatchEvent({ type: 类型, detail }); }
  };
}

test('NPC接线_开枪真的走到播放调用且带距离与音量', async () => {
  const { 安装NPC音效反应 } = await import('../../client/world/js/NPC音效反应.js');
  const 窗口 = 假窗口();
  const 播放: Array<{ 种类: string; 源: Record<string, number>; 选项: { intensity: number } }> = [];

  const 音频 = { emit: (种类: string, 源: Record<string, number>, 选项: { intensity: number }) => { 播放.push({ 种类, 源, 选项 }); return true; } };
  const 控制 = { getActiveEntity: () => ({ position: { x: 0, z: 0 }, lastCollisionSpark: null }) };
  const 交通 = { peds: [{ id: 'p1', x: 2, z: 0, seed: 3 }, { id: 'p2', x: 60, z: 0, seed: 4 }] };
  const 安装 = 安装NPC音效反应({ 窗口, 音频, 交通, 控制, 时钟: () => 现在 }) as unknown as 假安装NPC;
  窗口.发出('leonida:fire');
  assert.equal(播放.length, 1);
  assert.equal(播放[0].种类, 'talk');
  assert.equal(播放[0].源.x, 2);
  assert.ok(播放[0].选项.intensity > 0 && 播放[0].选项.intensity <= 1);
  assert.equal(安装.统计.次数, 1);
  assert.equal(安装.统计.播放, 1);
  窗口.发出('leonida:fire');
  assert.equal(播放.length, 1, '同一 NPC 冷却内不应重复播放');
  安装.销毁();
});

test('NPC接线_窗口上限封住一片乱叫且明细可查', async () => {
  const { 安装NPC音效反应 } = await import('../../client/world/js/NPC音效反应.js');
  const 窗口 = 假窗口();
  const 播放: number[] = [];

  const 控制 = { getActiveEntity: () => ({ position: { x: 0, z: 0 } }) };
  const 交通 = { peds: Array.from({ length: 12 }, (_项, 号) => ({ id: `q${号}`, x: 1 + 号 * 0.2, z: 0, seed: 号 })) };
  const 安装 = 安装NPC音效反应({ 窗口, 音频: { emit: () => { 播放.push(1); return true; } }, 交通, 控制, 时钟: () => 现在 }) as unknown as 假安装NPC;
  窗口.发出('leonida:fire');
  assert.equal(播放.length, 每窗上限);
  assert.equal(安装.统计.明细.length, 每窗上限);
  assert.ok(安装.统计.明细.every(项 => 项.事件 === '开枪' && 项.已播放 === true));
  安装.销毁();
});

test('演出接线_任务从可接到进行触发镜头与音效各一次', async () => {
  const { 安装任务演出 } = await import('../../client/world/js/任务演出时轴.js');
  const 窗口 = 假窗口();
  const 音效: string[] = [];
  const 安装 = 安装任务演出({ 窗口, 音频: { emit: (种类: string) => { 音效.push(种类); return true; } }, 位置源: () => ({ x: 1, y: 1, z: 2 }), 时钟: () => 现在 }) as unknown as 假安装演出;
  窗口.发出('leonida:missions', [{ id: 'm1', status: 'available' }]);
  assert.equal(安装.统计.切换.length, 0);
  窗口.发出('leonida:missions', [{ id: 'm1', status: 'active' }]);
  assert.equal(安装.统计.阶段[安装.统计.阶段.length - 1], '接取');
  assert.equal(安装.统计.切换[安装.统计.切换.length - 1].预设, 'action');
  assert.deepEqual(音效, ['signal']);
  const 镜头事件 = 窗口.事件.filter(项 => 项.type === 'leonida:camera-set');
  assert.equal(镜头事件.length, 1);
  assert.equal(镜头事件[0].detail, 'action');
  窗口.发出('leonida:missions', [{ id: 'm1', status: 'completed' }]);
  assert.equal(安装.统计.阶段[安装.统计.阶段.length - 1], '任务完成');
  assert.equal(安装.统计.切换[安装.统计.切换.length - 1].预设, 'observatory');
  assert.equal(安装.统计.音效[安装.统计.音效.length - 1].音效键, '演出.完成');
  安装.销毁();
});

test('演出接线_失败阶段切到下沉镜头且不重复触发同一阶段', async () => {
  const { 安装任务演出 } = await import('../../client/world/js/任务演出时轴.js');
  const 窗口 = 假窗口();
  const 安装 = 安装任务演出({ 窗口, 音频: { emit: () => true }, 位置源: () => ({ x: 0, y: 0, z: 0 }) }) as unknown as 假安装演出;
  窗口.发出('leonida:missions', [{ id: 'm2', status: 'active' }]);
  窗口.发出('leonida:missions', [{ id: 'm2', status: 'failed' }]);
  assert.equal(安装.统计.切换[安装.统计.切换.length - 1].预设, 'pov');
  窗口.发出('leonida:missions', [{ id: 'm2', status: 'failed' }]);
  assert.equal(安装.统计.阶段.filter(项 => 项 === '任务失败').length, 1);
  安装.销毁();
});

function 假动作(名称: string) {
  return {
    名称,
    权重: 1,
    time: 0,
    clampWhenFinished: false,
    setLoop() { return this; },
    reset() { return this; },
    play() { return this; },
    fadeIn() { return this; },
    fadeOut() { return this; },
    setEffectiveTimeScale() { return this; },
    setEffectiveWeight(值: number) { this.权重 = 值; return this; },
    getEffectiveWeight() { return this.权重; }
  };
}

type 假播放器 = {
  播放(名: string): void;
  更新(dt: number, 现在: number, 上下文?: Record<string, unknown>): void;
  取权重(): { 上半身: { 名称: string; 权重: number; 分层权重: number }; 下半身: { 名称: string; 权重: number }; 战斗: { 动作: string; 抢占全身: boolean } };
};

function 假分层播放器() {
  const 上半身 = new Map([['aim', { name: 'aim', duration: 0.8 }], ['fire', { name: 'fire', duration: 0.5 }], ['reload', { name: 'reload', duration: 1.4 }], ['idle', { name: 'idle', duration: 1 }]]);
  const 下半身 = new Map([['run', { name: 'run', duration: 0.6 }], ['walk', { name: 'walk', duration: 0.8 }], ['idle', { name: 'idle', duration: 1 }], ['crouch', { name: 'crouch', duration: 1.2 }]]);
  const 动作表 = new Map<string, ReturnType<typeof 假动作>>();
  const mixer = { clipAction(片段: { name: string; duration: number }) { const 键 = 片段.name; if (!动作表.has(键)) 动作表.set(键, 假动作(键)); return 动作表.get(键) as ReturnType<typeof 假动作>; } };
  return { 上半身, 下半身, mixer };
}

test('分层接线_同一帧上半身 play aim 而下半身 play run 且权重分别给出', async () => {
  const { 分层播放器 } = await import('../../client/world/js/动作分层.js');
  const { 上半身, 下半身, mixer } = 假分层播放器();
  const 播放器 = new 分层播放器(mixer, 上半身, 下半身) as unknown as 假播放器;
  播放器.播放('run');
  for (let 帧 = 0; 帧 < 60; 帧++) {
    播放器.更新(1 / 60, 帧 / 60, { 运动状态: 'run', 战斗姿态: { 持枪类型: '步枪', 正在瞄准: true, 正在开枪: false, 正在换弹: false } });
  }
  const 权重 = 播放器.取权重();
  assert.equal(权重.下半身.名称, 'run');
  assert.equal(权重.上半身.名称, 'aim');
  assert.notEqual(权重.上半身.名称, 权重.下半身.名称);
  assert.ok(权重.上半身.分层权重 > 0.4 && 权重.上半身.分层权重 < 1);
  assert.equal(权重.战斗.动作, 'aim');
});

test('分层接线_换弹压过开枪且空手时上半身回落到移动动作', async () => {
  const { 分层播放器 } = await import('../../client/world/js/动作分层.js');
  const { 上半身, 下半身, mixer } = 假分层播放器();
  const 播放器 = new 分层播放器(mixer, 上半身, 下半身) as unknown as 假播放器;
  播放器.播放('walk');
  播放器.更新(1 / 60, 0, { 运动状态: 'walk', 战斗姿态: { 持枪类型: '手枪', 正在开枪: true, 正在换弹: true } });
  assert.equal(播放器.取权重().上半身.名称, 'reload');
  播放器.更新(1 / 60, 1, { 运动状态: 'walk', 战斗姿态: { 持枪类型: '无' } });
  assert.equal(播放器.取权重().战斗.动作, '');
  assert.equal(播放器.取权重().战斗.抢占全身, false);
});

test('分层接线_受伤抢占全身时不再指定战斗上层动作', async () => {
  const { 分层播放器 } = await import('../../client/world/js/动作分层.js');
  const { 上半身, 下半身, mixer } = 假分层播放器();
  const 播放器 = new 分层播放器(mixer, 上半身, 下半身) as unknown as 假播放器;
  播放器.播放('idle');
  播放器.更新(1 / 60, 0, { 运动状态: '受伤', 战斗姿态: { 持枪类型: '步枪', 正在瞄准: true } });
  const 权重 = 播放器.取权重();
  assert.equal(权重.战斗.抢占全身, true);
  assert.equal(权重.战斗.动作, '');
});
