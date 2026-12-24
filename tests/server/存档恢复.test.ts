import { test } from 'node:test';
import assert from 'node:assert/strict';
import { 世界房间 } from '../../server/world/世界房间.js';
import { 世界位置转局部, 室内场所表 } from '../../shared/domain/室内场所.js';
import { 解析客户端消息 } from '../../shared/protocol/消息协议.js';
import { 建规范快照, 还原玩家存档 } from '../../server/persistence/存档库.js';
import { 导出玩家存档, 初始玩家存档, type 玩家存档, type 玩家状态 } from '../../shared/domain/玩家状态.js';
import type { 玩家全量快照 } from '../../shared/domain/快照校验.js';
import { 车库点位表 } from '../../shared/domain/车库领域.js';

const 玩家编号 = '读档';

function 建房(种子: Partial<玩家存档> | null = null) {
  const 现在 = { 值: 4_000_000 };
  const 日志: Array<{ 级别: string; 事件: string; 细节: Record<string, unknown> }> = [];
  const 房间 = new 世界房间('读档测试房', () => 现在.值, () => 0.5, (级别, 事件, 细节) => { 日志.push({ 级别, 事件, 细节: 细节 ?? {} }); });
  const 玩家 = 房间.加入(玩家编号, '测试者', 种子 ? { ...初始玩家存档(), ...种子 } : null);
  return { 现在, 房间, 玩家, 日志 };
}

function 快照(房间: 世界房间, id = 玩家编号): 玩家全量快照 {
  const 存档 = 房间.存档(id);
  assert.ok(存档);
  return 建规范快照(id, 存档, 0, 4_000_000);
}

function 按快照加入(房间: 世界房间, id: string, 快照值: 玩家全量快照): 玩家状态 {
  return 房间.加入(id, '测试者', 还原玩家存档(快照值), undefined, {
    位置: 快照值.位置,
    朝向: 快照值.朝向,
    室内: 快照值.室内,
    本地模式: 快照值.本地模式,
    载具: 快照值.载具,
    存档槽位: 快照值.存档槽位,
    游玩秒数: 快照值.游玩秒数,
    地名: 快照值.地名
  });
}

function 布置来源(玩家: 玩家状态) {
  玩家.position = { x: 120.5, y: 1.2, z: -340.25 };
  玩家.heading = 1.57;
  玩家.cash = 800;
  玩家.bank = 7200;
  玩家.weapons = { fists: { magazine: 0, reserve: 0 }, pistol: { magazine: 7, reserve: 40 } };
  玩家.weapon = 'pistol';
  玩家.物品栏 = { 槽: [{ 物品id: 'food', 数量: 2 }], 修订: 玩家.物品栏.修订 + 1 };
  玩家.收藏条目 = ['收藏卡-01', '杂志-01'];
  玩家.missionProgress = { 'welcome-vice-city': 1 };
  玩家.任务步骤 = { 'welcome-vice-city': 2 };
}

test('读档_按全量快照唯一还原位置朝向经济武器收藏与任务', () => {
  const 来源 = 建房();
  布置来源(来源.玩家);
  const 值 = 快照(来源.房间);

  const 目标 = new 世界房间('读档目标房', () => 4_000_000, () => 0.5);
  const 恢复 = 按快照加入(目标, 玩家编号, 值);
  assert.deepEqual(恢复.position, 值.位置);
  assert.equal(恢复.heading, 值.朝向);
  assert.equal(恢复.cash, 800);
  assert.equal(恢复.bank, 7200);
  assert.deepEqual(恢复.weapons.pistol, { magazine: 7, reserve: 40 });
  assert.equal(恢复.weapon, 'pistol');
  assert.deepEqual(恢复.物品栏.槽, [{ 物品id: 'food', 数量: 2 }]);
  assert.deepEqual([...恢复.收藏条目].sort(), ['收藏卡-01', '杂志-01'].sort());
  assert.equal(恢复.missionProgress['welcome-vice-city'], 1);
  assert.equal(恢复.任务步骤['welcome-vice-city'], 2);
});

test('读档_客户端载荷里的位置现金武器与任务不参与还原', () => {
  const 来源 = 建房();
  布置来源(来源.玩家);
  const 值 = 快照(来源.房间);
  const 目标 = new 世界房间('读档目标房', () => 4_000_000, () => 0.5);
  按快照加入(目标, 玩家编号, 值);
  const 解析 = 解析客户端消息(JSON.stringify({
    type: 'save:load',
    槽位: '1',
    内容: {
      位置: { x: 999, y: 0, z: 999 },
      朝向: 3.1,
      现金: 1e12,
      银行: 1e12,
      武器: { pistol: { magazine: 999, reserve: 100000 } },
      收藏: ['不存在'],
      载具: 'car-1',
      原生任务存档: { 版本: 1, 活动任务: null, 任务: {}, 已错过: [] }
    }
  }));
  assert.ok(解析);
  const 结果 = 目标.查看存档槽位(玩家编号, '1', 还原玩家存档(值));
  assert.equal(结果.ok, true);
  const 玩家 = 目标.玩家.get(玩家编号)!;
  assert.deepEqual(玩家.position, 值.位置);
  assert.equal(玩家.heading, 值.朝向);
  assert.equal(玩家.cash, 800);
  assert.equal(玩家.bank, 7200);
  assert.deepEqual(玩家.weapons.pistol, { magazine: 7, reserve: 40 });
  assert.deepEqual(玩家.收藏条目.sort(), ['收藏卡-01', '杂志-01'].sort());
  assert.deepEqual(结果.ok ? 结果.回执.越权 : null, []);
});

test('读档_手动槽只读回执不移动玩家且权威标记为服务端', () => {
  const { 房间, 玩家 } = 建房();
  玩家.position = { x: 12, y: 0, z: 34 };
  玩家.heading = 0.4;
  const 槽位快照 = 建规范快照(玩家编号, { ...导出玩家存档(玩家), 位置: { x: 500, y: 0, z: 600 }, cash: 4321 }, 0, 4_000_000);
  const 结果 = 房间.查看存档槽位(玩家编号, '1', 还原玩家存档(槽位快照));
  assert.equal(结果.ok, true);
  assert.equal(结果.ok && 结果.回执.权威, '服务端');
  assert.deepEqual(结果.ok && 结果.回执.位置, { x: 500, y: 0, z: 600 });
  assert.deepEqual(玩家.position, { x: 12, y: 0, z: 34 });
  assert.equal(玩家.cash, 500);
});

test('读档_空槽位回执权威为空槽位且不谎报已恢复', () => {
  const { 房间, 玩家 } = 建房();
  玩家.cash = 777;
  const 结果 = 房间.查看存档槽位(玩家编号, '3', null);
  assert.equal(结果.ok, true);
  assert.equal(结果.ok && 结果.回执.权威, '空槽位');
  assert.deepEqual(结果.ok && 结果.回执.恢复, []);
  assert.equal(Object.hasOwn(结果.ok ? 结果.回执 : {}, '快照'), false);
  const 事件 = 房间.取出事件(玩家编号).filter(项 => 项.type === 'save:loaded');
  assert.equal(事件.length, 1);
  assert.equal(事件[0].payload?.权威, '空槽位');
  assert.equal(玩家.cash, 777);
});

test('保存_客户端位置即使只差九米也不被采纳', () => {
  const { 房间, 玩家 } = 建房();
  玩家.position = { x: 120, y: 0, z: -340 };
  玩家.heading = 0.5;
  const 结果 = 房间.保存玩家进度(玩家编号, {
    槽位: '1',
    位置: { x: 129, y: 0, z: -340 },
    朝向: 1.2,
    当前武器: 'pistol',
    任务进度: [{ id: 'welcome-vice-city', 状态: '进行中', 步骤: 1 }]
  });
  assert.equal(结果.ok, true);
  assert.deepEqual(玩家.position, { x: 120, y: 0, z: -340 });
  assert.equal(玩家.heading, 0.5);
  assert.equal(玩家.missionProgress['welcome-vice-city'], undefined);
  assert.equal(房间.取存档槽位(玩家编号), '1');
  assert.ok(结果.ok && 结果.接受.length === 0);
});

test('保存_旧客户端整包载荷不改变服务端权威经济与武器', () => {
  const { 房间, 玩家, 日志 } = 建房();
  玩家.cash = 800;
  玩家.bank = 7200;
  玩家.weapons = { fists: { magazine: 0, reserve: 0 }, pistol: { magazine: 7, reserve: 35 } };
  const 结果 = 房间.保存玩家进度(玩家编号, {
    槽位: '1',
    现金: 1e12,
    银行: 1e12,
    武器: { pistol: { magazine: 999, reserve: 100000 } },
    物品栏: [{ 物品: 'food', 数量: 999 }],
    收藏: ['不存在-99']
  });
  assert.equal(结果.ok, true);
  assert.equal(玩家.cash, 800);
  assert.equal(玩家.bank, 7200);
  assert.deepEqual(玩家.weapons.pistol, { magazine: 7, reserve: 35 });
  assert.deepEqual(玩家.收藏条目, []);
  assert.ok(结果.ok && 结果.越权.includes('现金'));
  assert.ok(日志.some(项 => 项.事件 === '存档保存越权字段已忽略'));
});

test('读档_载具快照重建实体并恢复世界位置与座位', () => {
  const 来源 = 建房();
  const 点 = 车库点位表[0];
  来源.玩家.position = { x: 点.x, y: 0, z: 点.z };
  assert.equal(来源.房间.动作(玩家编号, 'garage:store', 'car-1'), true);
  assert.equal(来源.房间.动作(玩家编号, 'garage:take', 'car-1'), true);
  assert.equal(来源.房间.动作(玩家编号, 'enter', 'car-1'), true);
  assert.equal(来源.玩家.vehicleId, null, '上车编排期间不得提前提交 vehicleId');
  for (let 序 = 0; 序 < 24; 序 += 1) 来源.房间.推进(0.05);
  assert.equal(来源.玩家.vehicleId, 'car-1', '上车编排结束才坐进载具');
  const 车 = (来源.房间 as unknown as { 车辆: Map<string, { position: { x: number; y: number; z: number }; heading: number }> }).车辆.get('car-1')!;
  车.position = { x: 311.5, y: 0, z: -902.25 };
  车.heading = 2.25;
  来源.玩家.position = { ...车.position };
  来源.玩家.heading = 2.25;
  const 值 = 快照(来源.房间);
  assert.ok(值.载具['car-1']);
  assert.deepEqual(值.载具['car-1'].座位占用, [{ 座位: 'driver', 玩家id: 玩家编号 }]);

  const 目标 = new 世界房间('读档目标房', () => 4_000_000, () => 0.5);
  const 恢复 = 按快照加入(目标, 玩家编号, 值);
  const 新车 = (目标 as unknown as { 车辆: Map<string, { position: { x: number; y: number; z: number }; heading: number }> }).车辆.get('car-1');
  assert.ok(新车);
  assert.equal(新车!.position.x, 311.5);
  assert.equal(新车!.position.z, -902.25);
  assert.equal(新车!.heading, 2.25);
  assert.equal(恢复.vehicleId, 'car-1');
  assert.equal(恢复.vehicleSeat, 'driver');
  assert.deepEqual(恢复.position, { x: 311.5, y: 0, z: -902.25 });
});

test('读档_左座与后排中座快照往返且旧二座快照仍归一', () => {
  for (const 座位 of ['left', 'rear'] as const) {
    const 来源 = 建房();
    const 点 = 车库点位表[0];
    来源.玩家.position = { x: 点.x, y: 0, z: 点.z };
    assert.equal(来源.房间.动作(玩家编号, 'garage:store', 'car-1'), true);
    assert.equal(来源.房间.动作(玩家编号, 'garage:take', 'car-1'), true);
    assert.equal(来源.房间.动作(玩家编号, 'enter', 'car-1'), true);
    for (let 序 = 0; 序 < 24; 序 += 1) 来源.房间.推进(0.05);
    assert.equal(来源.玩家.vehicleSeat, 'driver');
    来源.玩家.vehicleSeat = 座位;
    const 值 = 快照(来源.房间);
    assert.deepEqual(值.载具['car-1']?.座位占用, [{ 座位, 玩家id: 玩家编号 }], `${座位} 必须进快照`);
    const 目标 = new 世界房间(`读档四座房-${座位}`, () => 4_000_000, () => 0.5);
    const 恢复 = 按快照加入(目标, 玩家编号, 值);
    assert.equal(恢复.vehicleId, 'car-1');
    assert.equal(恢复.vehicleSeat, 座位, `读档必须恢复 ${座位}`);
    assert.equal(恢复.本地模式, 'person');
  }
  const 旧来源 = 建房();
  const 旧点 = 车库点位表[0];
  旧来源.玩家.position = { x: 旧点.x, y: 0, z: 旧点.z };
  assert.equal(旧来源.房间.动作(玩家编号, 'garage:store', 'car-1'), true);
  assert.equal(旧来源.房间.动作(玩家编号, 'garage:take', 'car-1'), true);
  assert.equal(旧来源.房间.动作(玩家编号, 'enter', 'car-1'), true);
  for (let 序 = 0; 序 < 24; 序 += 1) 旧来源.房间.推进(0.05);
  const 旧快照 = 快照(旧来源.房间);
  const 旧块 = 旧快照.载具['car-1'];
  assert.ok(旧块);
  旧块.座位占用 = [{ 座位: 'passenger' as never, 玩家id: 玩家编号 }];
  旧快照.载具座位 = { 载具id: 'car-1', 座位: 'passenger' as never };
  const 目标 = new 世界房间('读档旧座房', () => 4_000_000, () => 0.5);
  const 恢复 = 按快照加入(目标, 玩家编号, 旧快照);
  assert.equal(恢复.vehicleSeat, 'passenger', '旧二座快照的 passenger 必须原样恢复');
});

test('读档_自有载具损伤储物改装随账号快照往返', () => {
  const 来源 = 建房();
  const 点 = 车库点位表[0];
  来源.玩家.position = { x: 点.x, y: 0, z: 点.z };
  assert.equal(来源.房间.动作(玩家编号, 'garage:store', 'car-1'), true);
  const 来源内部 = 来源.房间 as unknown as {
    车辆: Map<string, { 损伤: Record<string, number> }>;
    载具储物表: Map<string, { 槽: Array<{ 物品id: string; 数量: number }> }>;
    载具改装表: Map<string, Record<string, number>>;
  };
  来源内部.车辆.get('car-1')!.损伤 = { 前: 0.45, 后: 0, 左: 0.2, 右: 0, 顶: 0 };
  来源内部.载具储物表.set('car-1', { 槽: [{ 物品id: 'food', 数量: 4 }] });
  来源内部.载具改装表.set('car-1', { 引擎: 2 });

  const 值 = 快照(来源.房间);
  const 块 = 值.载具['car-1'];
  assert.ok(块, '自有载具必须进账号快照');
  assert.equal(块.损伤.前, 45);
  assert.equal(块.损伤.左, 20);
  assert.deepEqual(块.储物, [{ 物品id: 'food', 数量: 4 }]);
  assert.equal(块.改装.引擎, 2);

  const 目标 = new 世界房间('读档目标房', () => 4_000_000, () => 0.5);
  按快照加入(目标, 玩家编号, 值);
  const 目标内部 = 目标 as unknown as {
    车辆: Map<string, { 损伤: Record<string, number> }>;
    载具储物表: Map<string, { 槽: Array<{ 物品id: string; 数量: number }> }>;
    载具改装表: Map<string, Record<string, number>>;
  };
  const 新车 = 目标内部.车辆.get('car-1');
  assert.ok(新车, '装载具块必须重建实体');
  assert.equal(新车!.损伤.前, 0.45);
  assert.equal(新车!.损伤.左, 0.2);
  assert.deepEqual(目标内部.载具储物表.get('car-1')?.槽, [{ 物品id: 'food', 数量: 4 }]);
  assert.equal(目标内部.载具改装表.get('car-1')?.引擎, 2);
});

test('读档_停放载具不作为世界实体落位但保留车库车位', () => {
  const 来源 = 建房();
  const 点 = 车库点位表[0];
  来源.玩家.position = { x: 点.x, y: 0, z: 点.z };
  assert.equal(来源.房间.动作(玩家编号, 'garage:store', 'car-1'), true);
  const 值 = 快照(来源.房间);
  assert.equal(值.载具['car-1'].停放状态, '停放');
  const 目标 = new 世界房间('读档目标房', () => 4_000_000, () => 0.5);
  按快照加入(目标, 玩家编号, 值);
  assert.equal(目标.车库快照(玩家编号).车位[0].载具id, 'car-1');
  assert.equal(目标.车库快照(玩家编号).车位[0].状态, '停放');
});

test('读档_座位落在已停放载具时按快照位置落地并记录原因', () => {
  const 来源 = 建房();
  布置来源(来源.玩家);
  const 值 = 快照(来源.房间);
  值.载具['幽灵车'] = {
    型号: 'sedan', 归属玩家: 玩家编号, 位置: { x: 0, y: -400, z: 0 }, 朝向: 0,
    损伤: {}, 储物: [], 改装: {}, 停放状态: '停放',
    座位占用: [{ 座位: 'driver', 玩家id: 玩家编号 }], 最后有人At: 4_000_000
  };
  const 日志: Array<{ 级别: string; 事件: string; 细节: Record<string, unknown> }> = [];
  const 房间 = new 世界房间('读档座位房', () => 4_000_000, () => 0.5, (级别, 事件, 细节) => { 日志.push({ 级别, 事件, 细节: 细节 ?? {} }); });
  const 恢复 = 按快照加入(房间, 玩家编号, 值);
  assert.deepEqual(恢复.position, 值.位置);
  assert.equal(恢复.vehicleId, null);
  assert.ok(日志.some(项 => 项.事件 === '快照座位未恢复' && String(项.细节.原因).includes('不在世界')));
});

test('读档_室内快照按场所表现算几何且局部坐标跟权威位置一致', () => {
  const 来源 = 建房();
  布置来源(来源.玩家);
  const 场所 = 室内场所表['shang-dian-bianli'];
  const 房内 = { x: 场所.门.x - Math.sin(场所.门.朝向) * 1.2, y: 0, z: 场所.门.z - Math.cos(场所.门.朝向) * 1.2 };
  来源.玩家.position = { ...房内 };
  来源.玩家.室内 = { ...(来源.玩家.室内 ?? ({} as never)), 场所: 场所.id, x: 1.5, z: -2.5, heading: 0.75, 旋转: -1.5, 半宽: 19.5, 半深: 19.5, 中心: { x: -1851, z: -2980 }, 上次更新: 4_000_000 } as never;
  const 值 = 快照(来源.房间);
  assert.ok(值.室内);
  const 目标 = new 世界房间('读档目标房', () => 4_000_000, () => 0.5);
  const 恢复 = 按快照加入(目标, 玩家编号, 值);
  assert.equal(恢复.室内?.场所, 场所.id);
  assert.deepEqual({ x: 恢复.position.x, z: 恢复.position.z }, { x: 房内.x, z: 房内.z }, '读档位置必须保持快照里的权威世界位置');
  const 局部 = 世界位置转局部(场所, 恢复.position.x, 恢复.position.z);
  assert.ok(Math.abs((恢复.室内?.x ?? 0) - 局部.x) < 1e-9, '局部 x 必须从权威位置重算，不许沿用快照里的旧值');
  assert.ok(Math.abs((恢复.室内?.z ?? 0) - 局部.z) < 1e-9, '局部 z 必须从权威位置重算，不许沿用快照里的旧值');
  assert.equal(恢复.室内?.半宽, 场所.房间.宽 / 2, '半宽必须来自场所表，不许沿用快照里的 19.5');
  assert.equal(恢复.室内?.半深, 场所.房间.深 / 2, '半深必须来自场所表');
  assert.ok(Math.abs((恢复.室内?.旋转 ?? 0) - (场所.门.朝向 + Math.PI)) < 1e-9, '旋转必须来自场所表');
});

test('读档_快照室内块与位置不符时不保留室内标记', () => {
  const 来源 = 建房();
  布置来源(来源.玩家);
  来源.玩家.position = { x: 4, y: 0, z: 480 };
  来源.玩家.室内 = { 场所: 'shang-dian-bianli', x: 0, z: -4, heading: 0, 旋转: 0, 半宽: 6, 半深: 6, 中心: { x: 0, z: 0 }, 上次更新: 4_000_000 };
  const 值 = 快照(来源.房间);
  const 目标 = new 世界房间('读档错位房', () => 4_000_000, () => 0.5);
  const 恢复 = 按快照加入(目标, 玩家编号, 值);
  assert.equal(恢复.室内, null, '世界位置不在该场所里就不许声称在室内');
  assert.deepEqual({ x: 恢复.position.x, z: 恢复.position.z }, { x: 4, z: 480 });
});

test('读档_旧客户端恢复方法与旧权威恢复方法已删除', () => {
  const 房间 = new 世界房间();
  const 旧接口 = 房间 as unknown as Record<string, unknown>;
  assert.equal(旧接口.恢复存档, undefined);
  assert.equal(旧接口.恢复权威存档, undefined);
  assert.equal(旧接口.权威快照, undefined);
});
