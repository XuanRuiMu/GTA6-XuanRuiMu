import { test } from 'node:test';
import assert from 'node:assert/strict';
import { 世界房间 } from '../../server/world/世界房间.js';
import { 篮球场地, 篮筐注册表, 篮筐总数, 篮筐达标数, 专注增益窗口毫秒, 专注增益窗口上限 } from '../../shared/domain/篮球场地.js';

type 测试玩家 = { position: { x: number; y: number; z: number }; 专注增益记录: number[] };
type 测试房间 = { 玩家: Map<string, 测试玩家> };
const 主篮筐 = 篮筐注册表[0];

function 取玩家(房间: 世界房间, id = 'p1'): 测试玩家 {
  const 玩家 = (房间 as unknown as 测试房间).玩家.get(id);
  assert.ok(玩家);
  return 玩家;
}
function 就位(房间: 世界房间, id = 'p1'): void {
  取玩家(房间, id).position = { x: 篮球场地.中心X, y: 0, z: 篮球场地.中心Z };
}
function 取目标(房间: 世界房间, id = 'p1'): number {
  const 目标 = 房间.快照(id).self?.篮球目标;
  assert.ok(typeof 目标 === 'number');
  return 目标;
}
function 挂测试篮筐(): { 篮筐: { id: string; x: number; z: number }[]; 还原: () => void } {
  const 篮筐 = [
    { id: '篮筐-测试甲', x: 篮球场地.中心X, z: 篮球场地.中心Z - 6 },
    { id: '篮筐-测试乙', x: 篮球场地.中心X + 6, z: 篮球场地.中心Z },
    { id: '篮筐-测试丙', x: 篮球场地.中心X - 6, z: 篮球场地.中心Z },
  ];
  篮筐注册表.push(...篮筐);
  return { 篮筐, 还原: () => { for (const 项 of 篮筐) { const 索引 = 篮筐注册表.indexOf(项); if (索引 >= 0) 篮筐注册表.splice(索引, 1); } } };
}

test('篮筐进度_常量与注册表_数据驱动不造假点位', () => {
  assert.equal(篮筐总数, 100);
  assert.equal(篮筐达标数, 90);
  assert.equal(篮筐注册表.length, 1);
  assert.equal(主篮筐?.id, '篮筐-01');
  assert.equal(主篮筐?.x, 篮球场地.中心X);
  assert.equal(主篮筐?.z, 篮球场地.中心Z);
});

test('篮筐进度_快照self含focus数值', () => {
  const 房间 = new 世界房间();
  房间.加入('p1', 'Player 1', null, 'tok1');
  const 快照 = 房间.快照('p1');
  assert.equal(typeof 快照.self?.focus, 'number');
  assert.equal(快照.self?.focus, 0);
});

test('篮筐进度_同筐重复命中只记一次_专注只加一次', () => {
  const 房间 = new 世界房间();
  房间.加入('p1', 'Player 1', null, 'tok1');
  就位(房间);
  assert.equal(房间.动作('p1', 'basketball:start'), true);
  for (let i = 0; i < 5; i++) assert.equal(房间.动作('p1', 'basketball:shoot', 取目标(房间)), true);
  const 存档 = 房间.存档('p1');
  assert.equal(存档?.篮球得分, 5);
  assert.deepEqual(存档?.篮筐完成表, ['篮筐-01']);
  assert.equal(存档?.专注值, 2);
  assert.deepEqual(存档?.专注增益记录.length, 1);
  const 进度事件 = 房间.取出事件('p1').filter(event => event.type === 'basketball:hoop');
  assert.equal(进度事件.length, 1);
  assert.equal(进度事件[0]?.payload?.篮筐编号, '篮筐-01');
  assert.equal(进度事件[0]?.payload?.篮筐进度, 1);
  assert.equal(进度事件[0]?.payload?.篮筐总数, 篮筐总数);
  assert.equal(进度事件[0]?.payload?.达标数, 篮筐达标数);
  assert.equal(进度事件[0]?.payload?.增益生效, true);
  assert.equal(进度事件[0]?.payload?.focus, 2);
});

test('篮筐进度_注册表外命中不记进度', () => {
  const 房间 = new 世界房间();
  房间.加入('p1', 'Player 1', null, 'tok1');
  就位(房间);
  assert.equal(房间.动作('p1', 'basketball:start'), true);
  取玩家(房间).position = { x: 篮球场地.中心X + 300, y: 0, z: 篮球场地.中心Z };
  assert.equal(房间.动作('p1', 'basketball:shoot', 取目标(房间)), true);
  const 存档 = 房间.存档('p1');
  assert.deepEqual(存档?.篮筐完成表, []);
  assert.equal(存档?.专注值, 0);
  assert.deepEqual(存档?.专注增益记录, []);
});

test('篮筐进度_速率限制_滚动三十分钟窗口最多五次增益', () => {
  const { 篮筐, 还原 } = 挂测试篮筐();
  try {
    const 房间 = new 世界房间();
    房间.加入('p1', 'Player 1', null, 'tok1');
    const 玩家 = 取玩家(房间);
    const 现在 = Date.now();
    玩家.专注增益记录 = Array.from({ length: 专注增益窗口上限 }, () => 现在);
    就位(房间);
    assert.equal(房间.动作('p1', 'basketball:start'), true);
    for (const 篮筐点位 of 篮筐) {
      玩家.position = { x: 篮筐点位.x, y: 0, z: 篮筐点位.z };
      assert.equal(房间.动作('p1', 'basketball:shoot', 取目标(房间)), true);
    }
    const 存档 = 房间.存档('p1');
    assert.deepEqual(存档?.篮筐完成表, ['篮筐-测试甲', '篮筐-测试乙', '篮筐-测试丙']);
    assert.equal(存档?.专注值, 0);
    assert.deepEqual(存档?.专注增益记录, [现在, 现在, 现在, 现在, 现在]);
    const 进度事件 = 房间.取出事件('p1').filter(event => event.type === 'basketball:hoop');
    assert.equal(进度事件.length, 3);
    assert.equal(进度事件.every(event => event.payload?.增益生效 === false), true);
  } finally {
    还原();
  }
});

test('篮筐进度_速率限制_窗口过期后恢复增益', () => {
  const { 篮筐, 还原 } = 挂测试篮筐();
  try {
    const 房间 = new 世界房间();
    房间.加入('p1', 'Player 1', null, 'tok1');
    const 玩家 = 取玩家(房间);
    const 现在 = Date.now();
    const 开始时间 = 现在;
    玩家.专注增益记录 = [现在 - 专注增益窗口毫秒 - 1, ...Array.from({ length: 专注增益窗口上限 - 1 }, () => 现在)];
    就位(房间);
    assert.equal(房间.动作('p1', 'basketball:start'), true);
    for (const 篮筐点位 of 篮筐) {
      玩家.position = { x: 篮筐点位.x, y: 0, z: 篮筐点位.z };
      assert.equal(房间.动作('p1', 'basketball:shoot', 取目标(房间)), true);
    }
    const 结束时间 = Date.now();
    const 存档 = 房间.存档('p1');
    assert.equal(存档?.专注值, 2);
    assert.equal(存档?.专注增益记录.length, 专注增益窗口上限);
    assert.ok(存档?.专注增益记录.every(时间 => 时间 >= 现在 && 时间 <= 结束时间));
    assert.ok(存档?.专注增益记录.every(时间 => 时间 >= 开始时间 && 时间 <= 结束时间));
    assert.ok(存档?.专注增益记录.some(时间 => 时间 > 现在 - 专注增益窗口毫秒 + 1000));
    const 进度事件 = 房间.取出事件('p1').filter(event => event.type === 'basketball:hoop');
    assert.equal(进度事件.filter(event => event.payload?.增益生效 === true).length, 1);
    assert.equal(进度事件.filter(event => event.payload?.增益生效 === false).length, 2);
  } finally {
    还原();
  }
});

test('篮筐进度_持久化_存档往返后进度专注与去重保持', () => {
  const 房间 = new 世界房间();
  房间.加入('p1', 'Player 1', null, 'tok1');
  就位(房间);
  assert.equal(房间.动作('p1', 'basketball:start'), true);
  assert.equal(房间.动作('p1', 'basketball:shoot', 取目标(房间)), true);
  const 存档 = JSON.parse(JSON.stringify(房间.存档('p1'))) as Record<string, unknown>;
  assert.equal(存档['专注值'], 2);
  const 新房间 = new 世界房间();
  新房间.加入('p1', 'Player 1', 存档, 'tok2');
  assert.equal(新房间.快照('p1').self?.focus, 2);
  就位(新房间);
  assert.equal(新房间.动作('p1', 'basketball:start'), true);
  assert.equal(新房间.动作('p1', 'basketball:shoot', 取目标(新房间)), true);
  const 再存档 = 新房间.存档('p1');
  assert.equal(再存档?.专注值, 2);
  assert.deepEqual(再存档?.篮筐完成表, ['篮筐-01']);
  assert.equal(再存档?.专注增益记录.length, 1);
  const 进度事件 = 新房间.取出事件('p1').filter(event => event.type === 'basketball:hoop');
  assert.equal(进度事件.length, 0);
});

test('篮筐进度_旧存档缺新字段_按默认值兼容', () => {
  const 旧存档 = { version: 1 as const, cash: 100, casinoChips: 0, bank: 0, health: 100, armor: 0, wantedLevel: 0, wantedHeat: 0, weapons: {}, currentWeapon: 'fists' as const, missionProgress: {}, character: 'lucia' as const };
  const 房间 = new 世界房间();
  房间.加入('p1', 'Player 1', 旧存档, 'tok1');
  const 存档 = 房间.存档('p1');
  assert.deepEqual(存档?.篮筐完成表, []);
  assert.equal(存档?.专注值, 0);
  assert.deepEqual(存档?.专注增益记录, []);
  assert.equal(房间.快照('p1').self?.focus, 0);
});

test('篮筐进度_存档字段注入非法数据_被清洗', () => {
  const 脏存档 = { 篮筐完成表: ['篮筐-01', 123, '', 'x'.repeat(65), '篮筐-01'], 专注值: 500, 专注增益记录: [1.5, -3, 9e15, 'x', 4] };
  const 房间 = new 世界房间();
  房间.加入('p1', 'Player 1', 脏存档, 'tok1');
  const 存档 = 房间.存档('p1');
  assert.deepEqual(存档?.篮筐完成表, ['篮筐-01']);
  assert.equal(存档?.专注值, 100);
  assert.deepEqual(存档?.专注增益记录, [4]);
});
