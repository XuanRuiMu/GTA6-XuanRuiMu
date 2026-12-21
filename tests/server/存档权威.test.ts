import '../测试引导.js';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { 世界房间 } from '../../server/world/世界房间.js';
import { 建内存存档库, 建规范快照, 还原玩家存档 } from '../../server/persistence/存档库.js';
import { 初始玩家存档, 导出玩家存档, type 玩家状态 } from '../../shared/domain/玩家状态.js';
import { 校验玩家全量快照, type 玩家全量快照 } from '../../shared/domain/快照校验.js';
import { 创建应用 } from '../../server/网络/世界服务.js';
import { 本地账号桥 } from '../../server/persistence/账号桥接.js';
import { 解析客户端消息, 协议版本 } from '../../shared/protocol/消息协议.js';
import WebSocket from 'ws';

const 账号 = '权威甲';

function 建房(种子: Partial<ReturnType<typeof 初始玩家存档>> | null = null): { 房间: 世界房间; 玩家: 玩家状态; 日志: Array<{ 级别: string; 事件: string; 细节: Record<string, unknown> }> } {
  const 日志: Array<{ 级别: string; 事件: string; 细节: Record<string, unknown> }> = [];
  const 房间 = new 世界房间('权威房', () => 4_000_000, () => 0.5, (级别, 事件, 细节) => { 日志.push({ 级别, 事件, 细节: 细节 ?? {} }); });
  const 玩家 = 房间.加入(账号, '测试者', 种子 ? { ...初始玩家存档(), ...种子 } : null);
  return { 房间, 玩家, 日志 };
}

function 布置权威(玩家: 玩家状态): void {
  玩家.position = { x: 120, y: 0, z: -340 };
  玩家.heading = 0.5;
  玩家.cash = 800;
  玩家.bank = 7200;
  玩家.weapons = { fists: { magazine: 0, reserve: 0 }, pistol: { magazine: 7, reserve: 35 } };
  玩家.weapon = 'pistol';
  玩家.物品栏 = { 槽: [{ 物品id: 'food', 数量: 2 }], 修订: 玩家.物品栏.修订 + 1 };
  玩家.收藏条目 = ['收藏卡-01'];
  玩家.missionProgress = {};
  玩家.任务步骤 = {};
}

function 快照(房间: 世界房间, id = 账号): 玩家全量快照 {
  const 存档 = 房间.存档(id);
  assert.ok(存档);
  return 建规范快照(id, 存档, 0, 4_000_000);
}

function 按快照加入(房间: 世界房间, id: string, 值: 玩家全量快照, 名称 = '测试者'): 玩家状态 {
  return 房间.加入(id, 名称, 还原玩家存档(值), undefined, {
    位置: 值.位置,
    朝向: 值.朝向,
    室内: 值.室内,
    本地模式: 值.本地模式,
    载具: 值.载具,
    存档槽位: 值.存档槽位,
    游玩秒数: 值.游玩秒数,
    地名: 值.地名
  });
}

test('权威_客户端上传十二位现金与银行_快照数值不变并记越权', () => {
  const { 房间, 玩家, 日志 } = 建房();
  布置权威(玩家);
  const 解析 = 解析客户端消息(JSON.stringify({ type: 'save:save', 槽位: '1', 现金: 1e12, 银行: 1e12, 位置: { x: 129, y: 0, z: -340 } }));
  assert.ok(解析);
  const 结果 = 房间.保存玩家进度(账号, 解析);
  assert.equal(结果.ok, true);
  const 值 = 快照(房间);
  assert.equal(值.现金, 800);
  assert.equal(值.银行, 7200);
  assert.deepEqual(值.位置, { x: 120, y: 0, z: -340 });
  assert.deepEqual(结果.ok ? 结果.越权.sort() : [], ['位置', '现金', '银行'].sort());
  assert.ok(日志.some(项 => 项.事件 === '存档保存越权字段已忽略' && 项.级别 === 'warn'));
});

test('权威_客户端上传未拥有武器与满配备弹_快照武器表不变', () => {
  const { 房间, 玩家 } = 建房();
  布置权威(玩家);
  const 结果 = 房间.保存玩家进度(账号, {
    槽位: '1',
    武器: { pistol: { magazine: 999, reserve: 100000 }, 火箭筒: { magazine: 1, reserve: 100000 } },
    当前武器: '火箭筒'
  });
  assert.equal(结果.ok, true);
  const 值 = 快照(房间);
  assert.deepEqual(值.武器表, { fists: { magazine: 0, reserve: 0 }, pistol: { magazine: 7, reserve: 35 } });
  assert.equal(值.当前武器, 'pistol');
  assert.ok(结果.ok && 结果.越权.includes('武器'));
});

test('权威_客户端物品栏与收藏不进快照', () => {
  const { 房间, 玩家 } = 建房();
  布置权威(玩家);
  const 结果 = 房间.保存玩家进度(账号, {
    槽位: '1',
    物品栏: [{ 物品: '幽灵物品', 数量: 50 }],
    背包: [{ 物品: '幽灵物品', 数量: 50 }],
    收藏: ['不存在-99', '收藏卡-02']
  });
  assert.equal(结果.ok, true);
  const 值 = 快照(房间);
  assert.deepEqual(值.物品栏.槽, [{ 物品id: 'food', 数量: 2 }]);
  assert.deepEqual(值.收藏, ['收藏卡-01']);
  assert.ok(结果.ok && 结果.越权.includes('物品栏'));
  assert.ok(结果.ok && 结果.越权.includes('收藏'));
});

test('权威_未知任务编号即使格式合法也不写入快照', () => {
  const { 房间 } = 建房();
  const 结果 = 房间.保存玩家进度(账号, { 槽位: '1', 任务进度: [{ id: 'made-up-mission', 状态: '已完成', 步骤: 0 }] });
  assert.equal(结果.ok, true);
  const 值 = 快照(房间);
  assert.equal(值.任务进度['made-up-mission'], undefined);
  assert.equal(值.任务步骤['made-up-mission'], undefined);
});

test('权威_位置在城外或海面_快照分别被校验器拒绝或按水域还原', () => {
  const { 房间, 玩家 } = 建房();
  布置权威(玩家);
  const 城外 = { ...快照(房间), 位置: { x: 99999, y: 0, z: 0 } };
  const 拒绝 = 校验玩家全量快照(城外);
  assert.equal(拒绝.ok, false);
  assert.equal(拒绝.原因, '数值越界');

  const 海面 = { ...快照(房间), 位置: { x: -2075, y: -2.2, z: -2986.6 } };
  assert.equal(校验玩家全量快照(海面).ok, true);
  const 目标 = new 世界房间('权威目标房', () => 4_000_000, () => 0.5);
  const 恢复 = 按快照加入(目标, 账号, 海面);
  assert.deepEqual(恢复.position, { x: -2075, y: -2.2, z: -2986.6 });
  assert.equal(恢复.本地模式, 'swim');
});

test('权威_存档往返后经济武器物品栏收藏逐字段等于服务端', async () => {
  const 甲 = 建房();
  布置权威(甲.玩家);
  甲.玩家.missionProgress = { 'welcome-vice-city': 1 };
  甲.玩家.任务步骤 = { 'welcome-vice-city': 1 };
  const 库 = 建内存存档库();
  await 库.写入(账号, 快照(甲.房间));
  const 读回 = await 库.读取(账号);
  assert.ok(读回);

  const 乙 = new 世界房间('权威乙房', () => 4_000_000, () => 0.5);
  const 恢复 = 按快照加入(乙, 账号, 读回!);
  assert.equal(恢复.cash, 甲.玩家.cash);
  assert.equal(恢复.bank, 甲.玩家.bank);
  assert.deepEqual(恢复.weapons, 甲.玩家.weapons);
  assert.deepEqual(恢复.物品栏.槽, 甲.玩家.物品栏.槽);
  assert.deepEqual(恢复.收藏条目, 甲.玩家.收藏条目);
  assert.deepEqual(恢复.missionProgress, 甲.玩家.missionProgress);
  assert.deepEqual(恢复.任务步骤, 甲.玩家.任务步骤);
  assert.deepEqual(恢复.position, 甲.玩家.position);
});

test('权威_保存玩家进度只接受槽位与额外进度_经济与位置免疫', () => {
  const { 房间, 玩家 } = 建房();
  布置权威(玩家);
  const 结果 = 房间.保存玩家进度(账号, {
    槽位: '2',
    位置: { x: 121, y: 0, z: -340 },
    朝向: 1.2,
    当前武器: 'pistol',
    任务进度: [{ id: 'welcome-vice-city', 状态: '进行中', 步骤: 1 }],
    游玩秒数: 3600,
    地名: '海滨',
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
  assert.deepEqual(玩家.物品栏.槽, [{ 物品id: 'food', 数量: 2 }]);
  assert.deepEqual(玩家.收藏条目, ['收藏卡-01']);
  assert.equal(玩家.missionProgress['welcome-vice-city'], undefined);
  assert.equal(玩家.heading, 0.5);
  assert.equal(房间.取存档槽位(账号), '2');
  assert.equal(房间.取存档元数据(账号)?.游玩秒数, 3600);
  assert.deepEqual(房间.取存档元数据(账号)?.地名, '海滨');
  assert.ok(结果.ok && 结果.越权.includes('现金'));
});

test('权威_无快照时旧客户端整包不能恢复位置经济_按房间初始状态落地', () => {
  const { 房间, 玩家 } = 建房({ cash: 800, bank: 5678 });
  const 结果 = 房间.保存玩家进度(账号, { 槽位: '1', 位置: { x: 200, y: 0, z: 300 }, 朝向: 0.9, 现金: 1e12, 银行: 1e12 });
  assert.equal(结果.ok, true);
  assert.equal(玩家.cash, 800);
  assert.equal(玩家.bank, 5678);
  assert.notDeepEqual(玩家.position, { x: 200, y: 0, z: 300 });
  assert.notEqual(玩家.heading, 0.9);
});

test('权威_走网络上传巨额现金只拿到服务端数值', async () => {
  const 用户 = '11111111-1111-4111-8111-111111111111';
  const 旧密钥 = process.env.GTA6_JWT_SECRET;
  const 旧路径 = process.env.GTA6_SQLITE_PATH;
  process.env.GTA6_JWT_SECRET = 'test-secret';
  process.env.GTA6_SQLITE_PATH = ':memory:';
  const 桥 = 本地账号桥();
  const 票 = 桥.sign(用户, '联机者');
  const 应用 = 创建应用({ 桥, 存档库: 建内存存档库() });
  await new Promise<void>(完成 => 应用.server.listen(0, '127.0.0.1', 完成));
  const 端口 = (应用.server.address() as { port: number }).port;
  const 套接字 = new WebSocket(`ws://127.0.0.1:${端口}/world`);
  const 收到: Array<Record<string, any>> = [];
  套接字.on('message', 原始 => 收到.push(JSON.parse(String(原始))));
  try {
    await new Promise<void>((完成, 失败) => { 套接字.on('open', () => 完成()); 套接字.on('error', 失败); });
    套接字.send(JSON.stringify({ type: 'hello', token: 票, 协议版本 }));
    let 玩家: 玩家状态 | null = null;
    for (let 次数 = 0; 次数 < 100 && !玩家; 次数++) {
      玩家 = 应用.room.玩家.get(用户) ?? null;
      if (!玩家) await new Promise(完成 => setTimeout(完成, 20));
    }
    assert.ok(玩家);
    布置权威(玩家!);
    for (let 次数 = 0; 次数 < 200; 次数++) {
      if (!收到.find(项 => 项.type === 'welcome')) await new Promise(完成 => setTimeout(完成, 20));
    }
    套接字.send(JSON.stringify({ type: 'save:load', 槽位: '1', 内容: { 位置: { x: 999, y: 0, z: 999 }, 现金: 1e12, 银行: 1e12, 武器: { pistol: { magazine: 999, reserve: 100000 } } } }));
    let 事件: Record<string, any> | null = null;
    for (let 次数 = 0; 次数 < 200 && !事件; 次数++) {
      const 帧 = 收到.find(项 => 项.type === 'snapshot' && (项.events ?? []).some((子: Record<string, any>) => 子.type === 'save:loaded'));
      if (帧) 事件 = (帧.events as Array<Record<string, any>>).find(子 => 子.type === 'save:loaded')!;
      else await new Promise(完成 => setTimeout(完成, 20));
    }
    assert.ok(事件, '未收到 save:loaded');
    assert.equal(事件!.payload.权威, '空槽位');
    assert.equal(事件!.payload.现金, 800);
    assert.equal(应用.room.玩家.get(用户)!.cash, 800);
    assert.equal(应用.room.玩家.get(用户)!.bank, 7200);
    assert.deepEqual(应用.room.玩家.get(用户)!.position, { x: 120, y: 0, z: -340 });
  } finally {
    套接字.close();
    await 应用.关闭();
    if (旧密钥 === undefined) delete process.env.GTA6_JWT_SECRET; else process.env.GTA6_JWT_SECRET = 旧密钥;
    if (旧路径 === undefined) delete process.env.GTA6_SQLITE_PATH; else process.env.GTA6_SQLITE_PATH = 旧路径;
  }
});

test('权威存档库_按账号隔离且每账号只保留一份规范快照文档_槽位收敛进文档内', async () => {
  const 库 = 建内存存档库();
  const 甲 = 建房();
  布置权威(甲.玩家);
  const 一号 = 快照(甲.房间);
  const 二号 = 建规范快照(账号, { ...导出玩家存档(甲.玩家), cash: 12 }, 0, Date.now());
  await 库.写入(账号, {
    ...一号,
    slots: {
      '1': { 槽位: '1', 名称: '一号', 保存时间: 1, 修订号: 1, 快照: { ...一号, slots: {} } },
      '2': { 槽位: '2', 名称: '二号', 保存时间: 2, 修订号: 1, 快照: { ...二号, slots: {} } }
    }
  });
  const 读回 = await 库.读取(账号);
  assert.ok(读回);
  assert.equal(读回.现金, 800);
  assert.equal(读回.slots['1']?.快照.现金, 800);
  assert.equal(读回.slots['2']?.快照.现金, 12);
  assert.equal(await 库.读取('别人'), null);
  await 库.删除(账号);
  assert.equal(await 库.读取(账号), null);
});

test('世界快照库_载具实体损伤储物改装座位往返并重启还原', async () => {
  const 库 = 建内存存档库();
  const 房 = 建房();
  const 车 = '街面-7';
  const 内部 = 房.房间 as unknown as {
    车辆: Map<string, { id: string; kind: 'vehicle'; position: { x: number; y: number; z: number }; heading: number; variant: string; 型号: string; seats: number; 损伤: unknown }>;
    载具储物表: Map<string, { 槽: Array<{ 物品id: string; 数量: number }> }>;
    载具改装表: Map<string, Record<string, number>>;
  };
  内部.车辆.set(车, { id: 车, kind: 'vehicle', position: { x: 12.5, y: 0, z: -88.25 }, heading: 0.75, variant: 'sedan', 型号: 'sedan', seats: 2, 损伤: { 前: 0.4, 后: 0, 左: 0.15, 右: 0, 顶: 0 } });
  内部.载具储物表.set(车, { 槽: [{ 物品id: 'food', 数量: 3 }, { 物品id: '旗鱼', 数量: 1 }] });
  内部.载具改装表.set(车, { 引擎: 2, 涂装: 1 });
  房.玩家.vehicleId = 车;
  房.玩家.vehicleSeat = 'driver';
  房.玩家.本地模式 = 'car';
  房.玩家.position = { x: 12.5, y: 0, z: -88.25 };
  const 块表 = 房.房间.世界载具快照();
  const 块 = 块表[车];
  assert.ok(块, '街面车必须进世界快照');
  assert.deepEqual(块.储物, [{ 物品id: 'food', 数量: 3 }, { 物品id: '旗鱼', 数量: 1 }]);
  assert.equal(块.损伤.前, 40);
  assert.equal(块.损伤.左, 15);
  assert.deepEqual(块.改装, { 引擎: 2, 涂装: 1 });
  assert.deepEqual(块.座位占用, [{ 座位: 'driver', 玩家id: 账号 }]);
  assert.equal(块.归属玩家, null);
  const 修订 = await 库.写入世界(房.房间.id, 块表);
  assert.ok(修订 > 0);
  const 读回 = await 库.读取世界(房.房间.id);
  assert.ok(读回);
  assert.deepEqual(读回.载具[车], 块);
  assert.equal(await 库.读取世界('别的房间'), null);

  const 新房间 = new 世界房间('权威房重启', () => 4_000_000, () => 0.5);
  新房间.应用世界载具(读回.载具);
  const 还原车 = (新房间 as unknown as { 车辆: Map<string, { position: unknown; heading: number; 损伤: Record<string, number>; variant: string }> }).车辆.get(车);
  assert.ok(还原车, '重启后街面车必须还原');
  assert.deepEqual(还原车.position, { x: 12.5, y: 0, z: -88.25 });
  assert.equal(还原车.heading, 0.75);
  assert.equal(还原车.损伤.前, 0.4);
  assert.equal(还原车.variant, 'sedan');
  const 储物 = (新房间 as unknown as { 载具储物表: Map<string, { 槽: Array<{ 物品id: string; 数量: number }> }> }).载具储物表.get(车);
  assert.deepEqual(储物?.槽, [{ 物品id: 'food', 数量: 3 }, { 物品id: '旗鱼', 数量: 1 }]);
  const 改装 = (新房间 as unknown as { 载具改装表: Map<string, Record<string, number>> }).载具改装表.get(车);
  assert.deepEqual(改装, { 引擎: 2, 涂装: 1 });
  const 重连 = 新房间.加入(账号, '测试者', null);
  assert.equal(重连.vehicleId, 车, '重启后按世界快照座位占用回原座位');
  assert.equal(重连.vehicleSeat, 'driver');
});

test('内存存档库_拒写路径计数对齐生产日志', async () => {
  const 库 = 建内存存档库();
  const 有效 = 建规范快照('拒写甲', 初始玩家存档(), 0, 4_000_000);
  await 库.写入('拒写甲', 有效);
  assert.equal((await 库.读取('拒写甲'))?.修订号, 1);
  await 库.写入('拒写甲', { ...有效, 修订号: 0 });
  assert.equal(库.拒写计数.旧修订, 1, '旧修订拒写要计数（对齐生产 warn）');
  assert.equal((await 库.读取('拒写甲'))?.修订号, 1);
  await 库.写入('拒写甲', { ...有效, 修订号: 5, schemaVersion: -1 });
  assert.equal(库.拒写计数.校验失败, 1, '校验失败拒写要计数（对齐生产 warn）');
  assert.equal((await 库.读取('拒写甲'))?.修订号, 1);
});
