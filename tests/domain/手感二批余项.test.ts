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
