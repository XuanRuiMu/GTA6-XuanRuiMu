import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  随机事件编排,
  随机事件定义表,
  取随机事件定义,
  判定城区,
  判定落点,
  判定可生成,
  是候选,
  时段命中,
  type 随机事件城区,
  type 主动介入方式
} from '../../shared/domain/随机事件.js';
import { 事件上限, 生成间隔毫秒, 事件间距米, 事件可见半径米, 默认随机事件参数 } from '../../shared/domain/随机事件参数.js';
import { 取随机事件场景表现, 随机事件场景表现数 } from '../../shared/domain/随机事件表现.js';
import { 目的地注册表 } from '../../shared/domain/罪恶都市世界.js';
import { 收购目录, 经济领域 } from '../../shared/domain/经济领域.js';
import { 解析客户端消息 } from '../../shared/protocol/消息协议.js';
import { 世界房间 } from '../../server/world/世界房间.js';

const 市中心 = 目的地注册表.find(项 => 项.id === 'shizhongxin')!;

function 顺序抽样(值们: number[]) {
  let 序 = 0;
  return () => {
    const 值 = 值们[Math.min(序, 值们.length - 1)] ?? 0;
    序 += 1;
    return 值;
  };
}

function 生成一个(编排: 随机事件编排, 现在: number, 小时: number, x: number, z: number) {
  return 编排.推进({ 现在, 小时, 玩家们: [{ id: 'p1', x, z }] });
}

function 击倒全部(编排: 随机事件编排, 现在: number) {
  const 事件 = 编排.快照()[0]!;
  const 结果 = [];
  for (const 单位 of 事件.单位) 结果.push(编排.受击(事件.id, 单位.id, 999, 'p1', 现在));
  return { 事件: 编排.取事件(事件.id), 结果 };
}

test('随机事件_城区按最近目的地判定', () => {
  for (const 目的地 of 目的地注册表) {
    assert.equal(判定城区(目的地.x, 目的地.z), 目的地.类别, `${目的地.id} 应判为 ${目的地.类别}`);
  }
  assert.equal(判定城区(0, -9000), '郊区');
  assert.equal(判定城区(Number.NaN, 0), '郊区');
});

test('随机事件_每个城区都至少有一类事件可生成', () => {
  const 城区们: 随机事件城区[] = ['市区', '海滨', '公园', '码头', '机场', '郊区'];
  for (const 城区 of 城区们) {
    const 覆盖 = 随机事件定义表.filter(定义 => 定义.城区.includes(城区));
    assert.ok(覆盖.length > 0, `${城区} 没有可生成的事件`);
  }
});

test('随机事件_时段命中按半开区间判定', () => {
  const 运钞车 = 取随机事件定义('运钞车被劫')!;
  assert.equal(运钞车.时段[0], 9);
  assert.equal(运钞车.时段[1], 19);
  assert.equal(时段命中(运钞车, 8), false);
  assert.equal(时段命中(运钞车, 9), true);
  assert.equal(时段命中(运钞车, 18), true);
  assert.equal(时段命中(运钞车, 19), false);
  assert.equal(时段命中(运钞车, Number.NaN), false);
  const 通宵 = 取随机事件定义('街头抢劫')!;
  assert.equal(时段命中(通宵, 0), true);
  assert.equal(时段命中(通宵, 23), true);
});

test('随机事件_候选筛选同时看城区时段与冷却', () => {
  const 运钞车 = 取随机事件定义('运钞车被劫')!;
  assert.equal(是候选(运钞车, '市区', 12, 1_000_000, undefined), true);
  assert.equal(是候选(运钞车, '市区', 8, 1_000_000, undefined), false, '上午八点不该有运钞车被劫');
  assert.equal(是候选(运钞车, '公园', 12, 1_000_000, undefined), false, '公园不在运钞车城区里');
  assert.equal(是候选(运钞车, '市区', 12, 1_000_000, 1_000_000 - 运钞车.冷却毫秒 + 1), false, '冷却未到');
  assert.equal(是候选(运钞车, '市区', 12, 1_000_000, 1_000_000 - 运钞车.冷却毫秒), true, '冷却到点即放行');
});

test('随机事件_生成走概率门且落点带敌对单位', () => {
  const 编排 = new 随机事件编排(顺序抽样([0.9, 0, 0, 0]));
  const 空 = 生成一个(编排, 1000, 12, 市中心.x, 市中心.z);
  assert.equal(空.新事件.length, 0, '抽样高过生成概率不产出');
  assert.deepEqual(编排.快照(), []);

  const 编排二 = new 随机事件编排(顺序抽样([0, 0, 0, 0]));
  const 结果 = 生成一个(编排二, 2000, 12, 市中心.x, 市中心.z);
  assert.equal(结果.新事件.length, 1);
  const 事件 = 结果.新事件[0]!;
  assert.equal(事件.类别, '街头抢劫');
  assert.equal(事件.城区, '市区');
  assert.equal(事件.阶段, '进行中');
  const 定义 = 取随机事件定义(事件.类别)!;
  const 距离 = Math.hypot(事件.x - 市中心.x, 事件.z - 市中心.z);
  assert.ok(距离 > 定义.落点距离米 - 12 && 距离 < 定义.落点距离米 + 12, `落点应贴着定义距离，实测 ${距离}`);
  assert.equal(事件.到期时刻 - 事件.生成时刻, 定义.持续毫秒);
  assert.equal(事件.单位.length, 定义.单位.数量);
  assert.ok(事件.单位.every(单位 => 单位.生命 === 定义.单位.生命 && !单位.倒地));
  assert.equal(事件.全部倒地, false);
  assert.equal(事件.赃物可取, false, '敌对未清理前赃物不可取');
  assert.deepEqual(编排二.快照().map(项 => 项.id), [事件.id]);
});

test('随机事件_生成间隔内不再生成且空场不生成', () => {
  const 编排 = new 随机事件编排(() => 0);
  const 首 = 生成一个(编排, 10_000, 12, 市中心.x, 市中心.z);
  assert.equal(首.新事件.length, 1);
  const 间隔内 = 生成一个(编排, 10_000 + 生成间隔毫秒 - 1, 12, 市中心.x, 市中心.z);
  assert.equal(间隔内.新事件.length, 0);
  const 无玩家 = 编排.推进({ 现在: 10_000 + 生成间隔毫秒, 小时: 12, 玩家们: [] });
  assert.equal(无玩家.新事件.length, 0);
});

test('随机事件_同类事件在冷却内不重复生成', () => {
  const 编排 = new 随机事件编排(() => 0);
  const 首 = 生成一个(编排, 100_000, 12, 市中心.x, 市中心.z);
  assert.equal(首.新事件[0]!.类别, '街头抢劫');
  const 定义 = 取随机事件定义('街头抢劫')!;
  const 冷却内 = 生成一个(编排, 100_000 + 定义.冷却毫秒 - 1, 12, 市中心.x, 市中心.z);
  assert.ok(冷却内.新事件.every(事件 => 事件.类别 !== '街头抢劫'), '冷却内不得再出街头抢劫');
  const 冷却到 = 生成一个(编排, 100_000 + 定义.冷却毫秒 + 生成间隔毫秒 * 3, 12, 市中心.x, 市中心.z);
  assert.equal(冷却到.新事件[0]?.类别, '街头抢劫', '冷却结束允许再出');
});

test('随机事件_同时事件数量受上限约束', () => {
  const 编排 = new 随机事件编排(() => 0);
  let 现在 = 1_000_000;
  const 生成批次: number[] = [];
  for (let 次 = 0; 次 < 8; 次 += 1) {
    现在 += 生成间隔毫秒;
    const 结果 = 生成一个(编排, 现在, 12, 市中心.x, 市中心.z);
    生成批次.push(结果.新事件.length);
    assert.ok(编排.快照().length <= 事件上限, `进行中最多 ${事件上限} 起，实测 ${编排.快照().length}`);
  }
  assert.ok(生成批次.some(数 => 数 === 1));
  assert.ok(生成批次.some(数 => 数 === 0), '上限或冷却必须挡住一部分尝试');
});

test('随机事件_同时事件的间距不小于设定值', () => {
  const 编排 = new 随机事件编排(() => 0);
  let 现在 = 2_000_000;
  for (let 次 = 0; 次 < 6; 次 += 1) {
    现在 += 生成间隔毫秒;
    生成一个(编排, 现在, 12, 市中心.x, 市中心.z);
    const 场景 = 编排.快照();
    for (let 甲 = 0; 甲 < 场景.length; 甲 += 1) {
      for (let 乙 = 甲 + 1; 乙 < 场景.length; 乙 += 1) {
        const 距离 = Math.hypot(场景[甲]!.x - 场景[乙]!.x, 场景[甲]!.z - 场景[乙]!.z);
        assert.ok(距离 >= 事件间距米, `同时事件间距应不小于 ${事件间距米}，实测 ${距离}`);
      }
    }
  }
});

test('随机事件_过期后移出快照', () => {
  const 编排 = new 随机事件编排(() => 0);
  const 事件 = 生成一个(编排, 2_000_000, 12, 市中心.x, 市中心.z).新事件[0]!;
  assert.equal(编排.快照().length, 1);
  const 过期 = 编排.推进({ 现在: 事件.到期时刻, 小时: 12, 玩家们: [] });
  assert.equal(过期.过期.length, 1);
  assert.equal(编排.快照().length, 0);
  const 清掉 = 编排.推进({ 现在: 事件.到期时刻 + 60_000, 小时: 12, 玩家们: [] });
  assert.equal(清掉.过期.length, 0);
  assert.equal(编排.取事件(事件.id), null);
});

test('随机事件_受击扣血且有失败态', () => {
  const 编排 = new 随机事件编排(() => 0);
  const 事件 = 生成一个(编排, 3_000_000, 12, 市中心.x, 市中心.z).新事件[0]!;
  const 单位 = 事件.单位[0]!;
  const 未命中 = 编排.受击('不存在', 单位.id, 10, 'p1', 3_000_001);
  assert.equal(未命中.命中, false);
  const 小伤 = 编排.受击(事件.id, 单位.id, 10, 'p1', 3_000_001);
  assert.equal(小伤.命中, true);
  assert.equal(小伤.倒地, false);
  assert.equal(小伤.首次全部倒地, false);
  assert.equal(编排.取事件(事件.id)!.单位[0]!.生命, 单位.生命 - 10);
  const 补刀 = 编排.受击(事件.id, 单位.id, 999, 'p1', 3_000_002);
  assert.equal(补刀.倒地, true);
  assert.equal(补刀.首次全部倒地, true);
  assert.equal(补刀.全部倒地, true);
  assert.equal(编排.取事件(事件.id)!.赃物可取, true, '清场后货袋才可拾取');
  const 重复 = 编排.受击(事件.id, 单位.id, 999, 'p2', 3_000_003);
  assert.equal(重复.命中, false, '倒地的单位不再吃伤害');
  assert.equal(重复.首次全部倒地, false);
});

test('随机事件_介入必须先清敌对且赃物真实可取', () => {
  const 编排 = new 随机事件编排(() => 0);
  const 事件 = 生成一个(编排, 4_000_000, 12, 市中心.x, 市中心.z).新事件[0]!;
  const 位置 = { x: 事件.x, z: 事件.z };
  const 早 = 编排.介入('p1', 事件.id, '参与', 位置, 4_000_001);
  assert.deepEqual(早, { ok: false, 原因: '敌对未清理' }, '没打倒强盗不能拿货');
  const 远 = 编排.介入('p1', 事件.id, '报警', { x: 事件.x + 500, z: 事件.z }, 4_000_001);
  assert.deepEqual(远, { ok: false, 原因: '距离过远' });
  const 非法 = 编排.介入('p1', 事件.id, '制止' as 主动介入方式, 位置, 4_000_001);
  assert.deepEqual(非法, { ok: false, 原因: '不支持该介入' }, '制止不是客户端按钮，必须由击倒完成');
  const 未知 = 编排.介入('p1', 'random-不存在', '参与', 位置, 4_000_001);
  assert.deepEqual(未知, { ok: false, 原因: '事件不存在' });
  击倒全部(编排, 4_000_002);
  const 晚 = 编排.介入('p1', 事件.id, '参与', 位置, 事件.到期时刻 + 1);
  assert.deepEqual(晚, { ok: false, 原因: '已过期' });
});

test('随机事件_参与取货入包并进通缉_报警只结案不给专注', () => {
  const 参与 = 新事件();
  击倒全部(参与.编排, 参与.事件.生成时刻 + 10);
  const 结果 = 参与.编排.介入('p1', 参与.事件.id, '参与', { x: 参与.事件.x, z: 参与.事件.z }, 参与.事件.生成时刻 + 20);
  assert.equal(结果.ok, true);
  if (!结果.ok) return;
  assert.equal(结果.通缉犯罪, 'rob_ped', '取货必须进通缉体系');
  assert.equal(结果.赃物?.物品id, '赃物袋');
  assert.ok(结果.专注 > 0);
  const 卖袋 = 经济领域.卖出(0, '赃物袋', ['赃物袋']);
  assert.equal(卖袋.ok, true, '赃物袋必须能真卖出');
  assert.equal(卖袋.cash, 收购目录['赃物袋']?.回收价);
  const 再取 = 参与.编排.介入('p2', 参与.事件.id, '参与', { x: 参与.事件.x, z: 参与.事件.z }, 参与.事件.生成时刻 + 21);
  assert.deepEqual(再取, { ok: false, 原因: '已处置' });

  const 报警 = 新事件();
  const 报警结果 = 报警.编排.介入('p1', 报警.事件.id, '报警', { x: 报警.事件.x, z: 报警.事件.z }, 报警.事件.生成时刻 + 5);
  assert.equal(报警结果.ok, true);
  if (!报警结果.ok) return;
  assert.equal(报警结果.通缉犯罪, null);
  assert.equal(报警结果.赃物, null);
  assert.equal(报警结果.专注, 0, '报警不再给专注');
});

test('随机事件_空场报警无收益且被拒', () => {
  const 空场 = 新事件();
  const 倒 = 击倒全部(空场.编排, 空场.事件.生成时刻 + 10);
  assert.equal(倒.事件?.全部倒地, true);
  const 报警 = 空场.编排.介入('p1', 空场.事件.id, '报警', { x: 空场.事件.x, z: 空场.事件.z }, 空场.事件.生成时刻 + 12);
  assert.deepEqual(报警, { ok: false, 原因: '无敌对可报警' });
  const 远离 = 新事件();
  const 远离结果 = 远离.编排.介入('p1', 远离.事件.id, '报警', { x: 远离.事件.x + 200, z: 远离.事件.z }, 远离.事件.生成时刻 + 5);
  assert.deepEqual(远离结果, { ok: false, 原因: '距离过远' });
});

test('随机事件_无敌对单位的救助场景可直接参与', () => {
  const 编排 = new 随机事件编排(顺序抽样([0, 0, 0.999, 0]));
  const 事件 = 编排.推进({ 现在: 8_000_000, 小时: 12, 玩家们: [{ id: 'p1', x: 市中心.x, z: 市中心.z }] }).新事件[0]!;
  assert.ok(事件);
  assert.equal(事件.全部倒地, true, `零单位场景应视为已清场，实测 ${事件.类别}`);
  if (事件.赃物) {
    assert.equal(事件.赃物可取, true);
    const 结果 = 编排.介入('p1', 事件.id, '参与', { x: 事件.x, z: 事件.z }, 8_000_001);
    assert.equal(结果.ok, true);
  } else {
    const 结果 = 编排.介入('p1', 事件.id, '报警', { x: 事件.x, z: 事件.z }, 8_000_001);
    assert.equal(结果.ok, true);
  }
});

function 新事件() {
  const 编排 = new 随机事件编排(() => 0);
  const 事件 = 生成一个(编排, 5_000_000, 12, 市中心.x, 市中心.z).新事件[0]!;
  assert.equal(事件.类别, '街头抢劫');
  return { 编排, 事件 };
}

test('随机事件_场景表现覆盖全部类别且键落在本地化命名空间', () => {
  const 类别们 = 随机事件定义表.map(定义 => 定义.类别);
  assert.equal(随机事件场景表现数, 类别们.length);
  for (const 类别 of 类别们) {
    const 表现 = 取随机事件场景表现(类别);
    assert.ok(表现, `${类别} 缺场景表现`);
    assert.ok(表现.名称键.startsWith('随机事件.'));
    assert.ok(表现.观察键.startsWith('随机事件.'));
    for (const 方式 of ['制止', '参与', '报警'] as const) assert.ok(表现.结果键[方式].startsWith('随机事件.'));
  }
  assert.equal(取随机事件场景表现('不存在的类别'), null);
});

test('随机事件_介入消息协议解析', () => {
  const 解析 = 解析客户端消息(JSON.stringify({ type: 'event:intervene', 事件id: 'random-3', 介入: '参与' }));
  assert.deepEqual(解析, { type: 'event:intervene', 事件id: 'random-3', 介入: '参与' });
  assert.equal(解析客户端消息(JSON.stringify({ type: 'event:intervene', 事件id: '', 介入: '参与' })), null);
  assert.equal(解析客户端消息(JSON.stringify({ type: 'event:intervene', 事件id: 'random-3', 介入: '逃跑' })), null);
  assert.equal(解析客户端消息(JSON.stringify({ type: 'event:intervene', 事件id: 'random-3', 介入: '制止' })), null);
  assert.equal(解析客户端消息(JSON.stringify({ type: 'event:trigger' })), null, '旧 event:trigger 必须下线');
});

test('随机事件_十分钟模拟能稳定产出且不重复刷', () => {
  let 现在 = new Date(2026, 11, 6, 12, 0, 0).getTime();
  const 房间 = new 世界房间('随机事件-十分钟', () => 现在, 顺序抽样([0.1]));
  const 玩家 = 房间.加入('p1', '甲', null);
  玩家.position = { x: 市中心.x, y: 0, z: 市中心.z };
  const 生成: Array<{ 类别: string; 时刻: number }> = [];
  for (let 秒 = 0; 秒 < 600; 秒 += 1) {
    现在 += 1000;
    房间.推进(1);
    for (const 事件 of 房间.取出事件()) {
      if (事件.type !== 'random:scene') continue;
      生成.push({ 类别: String(事件.payload?.类别), 时刻: 现在 });
      assert.equal(typeof 事件.payload?.事件id, 'string');
      assert.ok(Number(事件.payload?.x) > -5000 && Number(事件.payload?.x) < 5000);
    }
    const 场景 = 房间.快照('p1').room?.随机事件 as Array<unknown> | undefined;
    assert.ok(Array.isArray(场景), '快照必须带随机事件列表');
    assert.ok(场景.length <= 事件上限);
  }
  assert.ok(生成.length >= 3, `十分钟至少三起事件，实测 ${生成.length}`);
  for (let 序 = 1; 序 < 生成.length; 序 += 1) assert.notEqual(生成[序]!.类别, 生成[序 - 1]!.类别, '相邻事件不得同类');
  const 上次 = new Map<string, number>();
  for (const 项 of 生成) {
    const 定义 = 随机事件定义表.find(定义 => 定义.类别 === 项.类别)!;
    const 前 = 上次.get(项.类别);
    if (前 !== undefined) assert.ok(项.时刻 - 前 >= 定义.冷却毫秒, `${项.类别} 在冷却内重复`);
    上次.set(项.类别, 项.时刻);
  }
});

test('随机事件_服务端射线击倒敌对单位后才能取货换赃物', () => {
  let 现在 = new Date(2026, 11, 6, 12, 0, 0).getTime();
  const 房间 = new 世界房间('随机事件-射击', () => 现在, () => 0);
  const 玩家 = 房间.加入('p1', '甲', null);
  玩家.position = { x: 市中心.x, y: 0, z: 市中心.z };
  现在 += 1000;
  房间.推进(1);
  const 场景 = (房间.快照('p1').room?.随机事件 as Array<{ id: string; 类别: string; x: number; z: number; 单位: Array<{ id: string; x: number; z: number }> }>)[0]!;
  assert.ok(场景 && 场景.单位.length > 0, '街头抢劫应有敌对单位');
  const 目标 = 场景.单位[0]!;
  玩家.position = { x: 目标.x, y: 0, z: 目标.z - 8 };
  玩家.heading = 0;
  玩家.weapon = 'pistol';
  玩家.weapons.pistol = playerAmmo();
  const 早 = 房间.动作('p1', 'event:intervene', 场景.id, '参与');
  assert.equal(早, false, '敌对未清理不得取货');
  let 倒地 = false;
  for (let 次 = 0; 次 < 40 && !倒地; 次 += 1) {
    现在 += 1000;
    房间.推进(1);
    房间.动作('p1', 'combat:shoot', false);
    const 现场 = (房间.快照('p1').room?.随机事件 as Array<{ id: string; 单位: Array<{ 倒地: boolean }> }>)[0];
    倒地 = Boolean(现场 && 现场.单位.every(单位 => 单位.倒地));
  }
  assert.equal(倒地, true, '服务端弹道必须能把敌对单位打倒');
  const 专注前 = 玩家.专注值;
  const 犯罪前 = 玩家.crimeRecord.rob_ped ?? 0;
  assert.equal(房间.动作('p1', 'event:intervene', 场景.id, '参与'), true);
  assert.ok(玩家.专注值 > 专注前);
  assert.ok((玩家.crimeRecord.rob_ped ?? 0) > 犯罪前, '取货必须记进通缉犯罪档案');
  const 回执 = 房间.取出事件().filter(事件 => 事件.type === 'random:scene:resolved');
  assert.ok(回执.some(事件 => 事件.payload?.方式 === '参与'));
  assert.ok(回执.some(事件 => 事件.payload?.方式 === '制止'), '击倒全部敌对单位时应结算制止');
  const 存档 = 房间.存档('p1');
  assert.ok(存档, '取货后必须能存档');
});

function playerAmmo() {
  return { magazine: 12, reserve: 60 } as const;
}

const 探针事件 = (覆盖: Record<string, unknown> = {}) => ({
  id: 'probe-event',
  类别: '街头斗殴',
  城区: ['市区'],
  时段: [0, 24],
  权重: 1,
  持续毫秒: 60_000,
  观察半径米: 8,
  介入半径米: 8,
  落点距离米: 20,
  介入: ['报警'],
  单位: { 数量: 0, 生命: 0 },
  赃物: null,
  奖励: { 参与: { 专注: 0, 通缉犯罪: null }, 报警: { 专注: 0, 通缉犯罪: null } },
  制止专注: 0,
  ...覆盖
});

test('随机事件_站立不动180秒内必有一次生成并带时间戳', () => {
  const 编排 = new 随机事件编排(() => 0.99);
  const 起点 = 1_700_000_000_000;
  const 生成时刻: Array<{ 秒: number; 时刻: string; 类别: string }> = [];
  for (let 秒 = 0; 秒 <= 180; 秒 += 1) {
    const 现在 = 起点 + 秒 * 1000;
    const 结果 = 编排.推进({ 现在, 小时: 12, 天气: '晴', 玩家们: [{ id: 'p1', x: 市中心.x, z: 市中心.z }] });
    for (const 事件 of 结果.新事件) 生成时刻.push({ 秒, 时刻: new Date(现在).toISOString(), 类别: 事件.类别 });
  }
  assert.ok(生成时刻.length >= 1, '站立 180 秒必须至少生成一次事件');
  assert.ok(生成时刻[0]!.秒 <= 105, `首次事件必须落在保底窗口内，实测 ${生成时刻[0]!.秒}s`);
  assert.ok(生成时刻.every(项 => 项.时刻.endsWith('Z')));
});

test('随机事件_三元判定同时看可见性时间与类别冷却', () => {
  const 定义 = 取随机事件定义('街头抢劫')!;
  const 玩家们 = [{ x: 市中心.x, z: 市中心.z }];
  const 落点 = { x: 市中心.x + 定义.落点距离米, z: 市中心.z };
  const 基础 = { 定义, 城区: '市区' as const, 小时: 12, 现在: 1_000_000, 落点, 玩家们 };
  assert.equal(判定可生成({ ...基础, 距上次事件毫秒: Number.POSITIVE_INFINITY, 距上次同类毫秒: Number.POSITIVE_INFINITY }).可, true);
  const 未到时间 = 判定可生成({ ...基础, 距上次事件毫秒: 1000, 距上次同类毫秒: Number.POSITIVE_INFINITY });
  assert.equal(未到时间.可, false);
  assert.equal(未到时间.原因, '未到生成间隔');
  const 冷却中 = 判定可生成({ ...基础, 距上次事件毫秒: Number.POSITIVE_INFINITY, 距上次同类毫秒: 1000 });
  assert.equal(冷却中.可, false);
  const 太远 = 判定可生成({ ...基础, 落点: { x: 市中心.x + 事件可见半径米 + 1, z: 市中心.z }, 距上次事件毫秒: Number.POSITIVE_INFINITY, 距上次同类毫秒: Number.POSITIVE_INFINITY });
  assert.equal(太远.可, false);
  assert.equal(太远.原因, '无可视落点');
});

test('随机事件_落点落在玩家碰撞体积内判失败并给判定距离', () => {
  const 贴合 = 判定落点({ x: 0.1, z: 0 }, [{ x: 0, z: 0 }], 默认随机事件参数);
  assert.equal(贴合.安全, false);
  assert.ok(贴合.判定距离米 < 0, `判定距离应为负，实测 ${贴合.判定距离米}`);
  assert.equal(贴合.最近距离米, 0.1);

  const 编排 = new 随机事件编排(() => 0, { 事件表: [探针事件({ 落点距离米: 0.1 })] });
  const 结果 = 编排.推进({ 现在: 2_000_000, 小时: 12, 天气: '晴', 玩家们: [{ id: 'p1', x: 市中心.x, z: 市中心.z }] });
  assert.equal(结果.新事件.length, 0);
  assert.equal(结果.拒绝?.原因, '落点在玩家碰撞体积内');
  assert.ok((结果.拒绝?.判定距离米 ?? 0) < 0, '拒绝必须带判定距离');
  assert.ok(Math.abs((结果.拒绝?.距离米 ?? 0) - 0.1) < 1e-6, `距离米应为 0.1，实测 ${结果.拒绝?.距离米}`);
});

test('随机事件_可见半径外不建事件', () => {
  const 编排 = new 随机事件编排(() => 0);
  const 结果 = 编排.推进({ 现在: 3_000_000, 小时: 12, 天气: '晴', 玩家们: [{ id: 'p1', x: 9000, z: 9000 }] });
  assert.equal(结果.新事件.length, 0);
  assert.equal(结果.拒绝?.原因, '无可视落点');
});
