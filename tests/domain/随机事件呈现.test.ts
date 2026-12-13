import { test } from 'node:test';
import assert from 'node:assert/strict';
import { 随机事件呈现 } from '../../client/world/js/随机事件呈现.js';
import { 随机事件定义表 } from '../../shared/domain/随机事件.js';

function 假场景() {
  const 项们 = new Set();
  return {
    项们,
    add(项: unknown) { 项们.add(项); },
    remove(项: unknown) { 项们.delete(项); }
  };
}

function 建呈现(发送: (动作: string, 载荷: Record<string, unknown>) => void = () => {}) {
  const 场景 = 假场景();
  const 呈现 = new 随机事件呈现({ 场景, 取地面高度: () => 0, 发送 });
  return { 场景, 呈现 };
}

const 场景项 = (id: string, x = 40, z = 40) => ({ id, 类别: '街头抢劫', 城区: '市区', x, z, 生成时刻: 0, 到期时刻: 60000, 阶段: '进行中', 处置方式: null, 处置玩家: null });

test('随机事件呈现_快照同步建组与移除', () => {
  const { 场景, 呈现 } = 建呈现();
  呈现.同步场景([场景项('random-1')]);
  assert.equal(呈现.场景表.size, 1);
  assert.equal(场景.项们.size, 1);
  const 组 = [...场景.项们][0] as { name: string; position: { x: number; z: number } };
  assert.match(组.name, /街头抢劫/);
  assert.equal(组.position.x, 40);
  呈现.同步场景([场景项('random-2', 60, 60)]);
  assert.deepEqual([...呈现.场景表.keys()], ['random-2'], '快照里消失的场景必须移除');
  呈现.同步场景([]);
  assert.equal(呈现.场景表.size, 0);
  assert.equal(场景.项们.size, 0);
  呈现.销毁();
});

test('随机事件呈现_未知类别与非法快照不建组', () => {
  const { 场景, 呈现 } = 建呈现();
  呈现.同步场景([{ id: 'random-9', 类别: '不存在', x: 0, z: 0, 阶段: '进行中' }, null, { 类别: '街头抢劫' }]);
  assert.equal(呈现.场景表.size, 0);
  assert.equal(场景.项们.size, 0);
  呈现.销毁();
});

test('随机事件呈现_进入介入半径才给提示', () => {
  const { 呈现 } = 建呈现();
  呈现.同步场景([场景项('random-1', 100, 0)]);
  呈现.每帧(0.016, { x: 0, z: 0 });
  assert.equal(呈现.提示场景, null, '40 米外不该出现介入提示');
  呈现.每帧(0.016, { x: 98, z: 0 });
  const 提示 = 呈现.提示场景 as null | { 事件id: string };
  assert.ok(提示, '进入介入半径必须给出提示');
  assert.equal(提示.事件id, 'random-1');
  呈现.销毁();
});

test('随机事件呈现_撮合介入只发一次并锁定场景', () => {
  const 发送: Array<{ 动作: string; 载荷: Record<string, unknown> }> = [];
  const { 呈现 } = 建呈现((动作, 载荷) => 发送.push({ 动作, 载荷 }));
  呈现.同步场景([场景项('random-1', 100, 0)]);
  呈现.每帧(0.016, { x: 100, z: 0 });
  assert.ok(呈现.提示场景);
  assert.equal(呈现.提交介入('参与'), true);
  assert.deepEqual(发送, [{ 动作: 'event:intervene', 载荷: { 事件id: 'random-1', 介入: '参与' } }]);
  assert.equal(呈现.提交介入('参与'), false, '同一场景不可重复提交');
  assert.equal(发送.length, 1);
  呈现.每帧(0.016, { x: 100, z: 0 });
  assert.equal(呈现.提示场景, null, '已处置场景不再提示');
  呈现.销毁();
});

test('随机事件呈现_服务端回执把场景标记为已处置', () => {
  const { 呈现 } = 建呈现();
  呈现.同步场景([场景项('random-1', 100, 0)]);
  呈现.处理世界事件({ detail: { type: 'random:scene:resolved', actorId: 'p1', payload: { 事件id: 'random-1', 类别: '街头抢劫', 方式: '报警', 现金: 0, 专注: 4 } } });
  呈现.每帧(0.016, { x: 100, z: 0 });
  assert.equal(呈现.提示场景, null);
  assert.equal(呈现.场景表.get('random-1').已介入, true);
  呈现.销毁();
});

test('随机事件呈现_快照刷新会更新现场状态并在销毁时清空', () => {
  const { 场景, 呈现 } = 建呈现();
  呈现.同步场景([场景项('random-1', 100, 0)]);
  呈现.同步场景([{ ...场景项('random-1', 100, 0), 全部倒地: true, 赃物可取: true, 单位: [{ id: 'unit-1', x: 100, z: 0, 生命: 0, 倒地: true }] }]);
  assert.equal(呈现.场景表.get('random-1').快照.全部倒地, true);
  assert.equal(呈现.每帧(0.016, { x: 100, z: 0 }), true);
  呈现.销毁();
  assert.equal(场景.项们.size, 0);
});

test('随机事件呈现_七类事件都能建组并跑动画帧', () => {
  for (const 定义 of 随机事件定义表) {
    const { 场景, 呈现 } = 建呈现();
    呈现.同步场景([{ id: `random-${定义.id}`, 类别: 定义.类别, x: 30, z: 30, 阶段: '进行中' }]);
    assert.equal(呈现.场景表.size, 1, `${定义.类别} 没能建组`);
    for (let 帧 = 0; 帧 < 5; 帧 += 1) 呈现.每帧(0.016, { x: 30, z: 30 });
    const 记录 = 呈现.场景表.get(`random-${定义.id}`);
    assert.ok(记录, `${定义.类别} 记录丢失`);
    记录.已介入 = true;
    记录.处置方式 = 定义.介入[0];
    for (let 帧 = 0; 帧 < 5; 帧 += 1) 呈现.每帧(0.016, { x: 30, z: 30 });
    呈现.销毁();
    assert.equal(场景.项们.size, 0, `${定义.类别} 销毁后仍有残留组`);
  }
});

test('随机事件呈现_远处场景不建组近处才建', () => {
  const { 场景, 呈现 } = 建呈现();
  呈现.每帧(0.016, { x: 0, z: 0 });
  呈现.同步场景([场景项('random-远', 900, 900)]);
  assert.equal(呈现.场景表.size, 0);
  呈现.同步场景([场景项('random-近', 20, 20)]);
  assert.deepEqual([...呈现.场景表.keys()], ['random-近']);
  assert.equal(场景.项们.size, 1);
  呈现.销毁();
});

test('随机事件呈现_触发50次后监听器数不增长', () => {
  const 计数 = new Map<string, number>();
  const 假窗口 = {
    addEventListener(类型: string) { 计数.set(类型, (计数.get(类型) ?? 0) + 1); },
    removeEventListener(类型: string) { 计数.set(类型, (计数.get(类型) ?? 0) - 1); },
    dispatchEvent() { return true; }
  };
  const 原窗口 = (globalThis as { window?: unknown }).window;
  Object.defineProperty(globalThis, 'window', { value: 假窗口, configurable: true });
  try {
    const { 场景, 呈现 } = 建呈现();
    assert.equal([...计数.values()].reduce((和, 值) => 和 + 值, 0), 3);
    for (let 次 = 0; 次 < 50; 次 += 1) 呈现.同步场景([场景项(`random-${次}`, 30, 30)]);
    assert.equal([...计数.values()].reduce((和, 值) => 和 + 值, 0), 3, '50 次场景同步不得新增监听器');
    assert.equal(场景.项们.size, 1, '旧场景必须被移除');
    呈现.销毁();
    assert.equal([...计数.values()].reduce((和, 值) => 和 + 值, 0), 0, '销毁后监听器必须清零');
  } finally {
    Object.defineProperty(globalThis, 'window', { value: 原窗口, configurable: true });
  }
});
