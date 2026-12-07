import { test } from 'node:test';
import assert from 'node:assert/strict';
import { 世界房间 } from '../../server/world/世界房间.js';
import { 建内存存档库 } from '../../server/persistence/存档库.js';
import { 初始玩家存档, 导出玩家存档, type 玩家状态, type 玩家存档 } from '../../shared/domain/玩家状态.js';
import { 原生任务表 } from '../../shared/domain/任务数据.js';
import { 创建应用 } from '../../server/网络/世界服务.js';
import { 本地账号桥 } from '../../server/persistence/账号桥接.js';
import { 协议版本 } from '../../shared/protocol/消息协议.js';
import WebSocket from 'ws';

const 账号 = '权威甲';
const 槽位 = '1';

function 建房(种子?: Partial<玩家存档>): { 房间: 世界房间; 玩家: 玩家状态; 日志: Array<{ 级别: string; 事件: string; 细节: Record<string, unknown> }> } {
  const 日志: Array<{ 级别: string; 事件: string; 细节: Record<string, unknown> }> = [];
  const 房间 = new 世界房间('权威房', () => 4_000_000, () => 0.5, (级别, 事件, 细节) => { 日志.push({ 级别, 事件, 细节: 细节 ?? {} }); });
  const 玩家 = 房间.加入(账号, '测试者', 种子 ? { ...初始玩家存档(), ...种子 } : null);
  return { 房间, 玩家, 日志 };
}

function 布置权威(玩家: 玩家状态): void {
  玩家.position = { x: 120, y: 0, z: -340 };
  玩家.heading = 0.5;
  玩家.cash = 8000;
  玩家.bank = 3000;
  玩家.weapons = { fists: { magazine: 0, reserve: 0 }, pistol: { magazine: 7, reserve: 35 } };
  玩家.weapon = 'pistol';
  玩家.物品栏 = { 槽: [{ 物品id: 'food', 数量: 2 }], 修订: 玩家.物品栏.修订 + 1 };
  玩家.收藏条目 = ['收藏卡-01'];
  玩家.missionProgress = {};
  玩家.任务步骤 = {};
}

function 加载(覆盖: Record<string, unknown> = {}): Record<string, unknown> {
  return { 槽位, 位置: { x: 120, y: 0, z: -340 }, 朝向: 0.5, 当前武器: 'pistol', 任务进度: [], ...覆盖 };
}

function 权威(玩家: 玩家状态): 玩家存档 {
  return 导出玩家存档(玩家);
}

test('权威_客户端上传十二位现金与银行_服务端数值不变并记越权', () => {
  const { 房间, 玩家, 日志 } = 建房();
  布置权威(玩家);
  const 结果 = 房间.恢复权威存档(账号, 加载({ 现金: 1e12, 银行: 1e12 }), 权威(玩家));
  assert.equal(结果.ok, true);
  assert.equal(玩家.cash, 8000);
  assert.equal(玩家.bank, 3000);
  assert.equal(结果.ok && 结果.回执.现金, 8000);
  assert.deepEqual(结果.ok && 结果.回执.越权!.sort(), ['现金', '银行'].sort());
  assert.ok(日志.some(项 => 项.事件 === '存档越权字段已忽略' && 项.级别 === 'warn'));
});

test('权威_客户端上传未拥有武器与满配备弹_服务端武器表不变', () => {
  const { 房间, 玩家 } = 建房();
  布置权威(玩家);
  const 结果 = 房间.恢复权威存档(账号, 加载({
    武器: { pistol: { magazine: 999, reserve: 100000 }, 火箭筒: { magazine: 1, reserve: 100000 } },
    当前武器: '火箭筒'
  }), 权威(玩家));
  assert.equal(结果.ok, true);
  assert.deepEqual(玩家.weapons, { fists: { magazine: 0, reserve: 0 }, pistol: { magazine: 7, reserve: 35 } });
  assert.equal(玩家.weapon, 'pistol');
  assert.equal(结果.ok && 结果.回执.越权!.includes('武器'), true);
});

test('权威_客户端伪造校验和不产生任何提权', () => {
  const { 房间, 玩家 } = 建房();
  布置权威(玩家);
  const 结果 = 房间.恢复权威存档(账号, {
    槽位,
    版本: 1,
    校验: 'deadbeef',
    内容: { 位置: { x: 120, y: 0, z: -340 }, 朝向: 0.5, 现金: 1e12, 银行: 1e12, 武器: { pistol: { magazine: 999, reserve: 100000 } }, 物品栏: [{ 物品: 'food', 数量: 999 }], 收藏: ['不存在'], 载具: 'car-1', 原生任务存档: { 版本: 1, 活动任务: null, 任务: {}, 已错过: [] } }
  }, 权威(玩家));
  assert.equal(结果.ok, true);
  assert.equal(玩家.cash, 8000);
  assert.equal(玩家.bank, 3000);
  assert.deepEqual(玩家.weapons.pistol, { magazine: 7, reserve: 35 });
  assert.equal(玩家.物品栏.槽.length, 1);
  assert.deepEqual(玩家.收藏条目, ['收藏卡-01']);
  const 越权 = 结果.ok ? 结果.回执.越权! : [];
  for (const 字段 of ['现金', '银行', '武器', '物品栏', '收藏', '载具']) assert.ok(越权.includes(字段), 字段);
});

test('权威_客户端物品栏含未定义物品_服务端物品栏不被污染', () => {
  const { 房间, 玩家 } = 建房();
  布置权威(玩家);
  const 结果 = 房间.恢复权威存档(账号, 加载({ 物品栏: [{ 物品: '幽灵物品', 数量: 50 }], 背包: [{ 物品: '幽灵物品', 数量: 50 }] }), 权威(玩家));
  assert.equal(结果.ok, true);
  assert.deepEqual(玩家.物品栏.槽, [{ 物品id: 'food', 数量: 2 }]);
  assert.equal(结果.ok && 结果.回执.越权!.includes('物品栏'), true);
});

test('权威_客户端收藏含未注册编号_服务端收藏不变', () => {
  const { 房间, 玩家 } = 建房();
  布置权威(玩家);
  const 结果 = 房间.恢复权威存档(账号, 加载({ 收藏: ['不存在-99', '收藏卡-02'] }), 权威(玩家));
  assert.equal(结果.ok, true);
  assert.deepEqual(玩家.收藏条目, ['收藏卡-01']);
  assert.equal(结果.ok && 结果.回执.越权!.includes('收藏'), true);
});

test('权威_旧存档升级时未知任务编号与越界步骤都被剔除', () => {
  const { 房间, 玩家 } = 建房();
  const 结果 = 房间.恢复权威存档(账号, 加载({
    任务进度: [
      { id: '幽灵任务', 状态: '已完成', 步骤: 0 },
      { id: 'welcome-vice-city', 状态: '进行中', 步骤: 99 }
    ]
  }), null);
  assert.equal(结果.ok, true);
  assert.deepEqual(玩家.missionProgress, {});
  assert.deepEqual(玩家.任务步骤, {});
  const 降级 = 结果.ok ? 结果.回执.降级 : [];
  assert.ok(降级.some(项 => 项.includes('幽灵任务') && 项.includes('剔除')), JSON.stringify(降级));
  assert.ok(降级.some(项 => 项.includes('welcome-vice-city') && 项.includes('剔除')), JSON.stringify(降级));
});

test('权威_未知任务编号即使格式合法也不写入任务表', () => {
  const { 房间, 玩家 } = 建房();
  const 结果 = 房间.恢复权威存档(账号, 加载({ 任务进度: [{ id: 'made-up-mission', 状态: '已完成', 步骤: 0 }] }), null);
  assert.equal(结果.ok, true);
  assert.equal(玩家.missionProgress['made-up-mission'], undefined);
  assert.equal(玩家.任务步骤['made-up-mission'], undefined);
});

test('权威_位置在城外或海面时按服务端权威位置修正并记降级', () => {
  const { 房间, 玩家 } = 建房();
  布置权威(玩家);
  const 权威存档 = 权威(玩家);
  const 城外 = 房间.恢复权威存档(账号, 加载({ 位置: { x: 99999, y: 0, z: 0 } }), 权威存档);
  assert.equal(城外.ok, true);
  assert.deepEqual(玩家.position, { x: 120, y: 0, z: -340 });
  assert.ok(城外.ok && 城外.回执.降级.some(项 => 项.includes('世界边界')));

  const 海面 = 房间.恢复权威存档(账号, 加载({ 位置: { x: -2075, y: -2.2, z: -2986.6 } }), 权威存档);
  assert.equal(海面.ok, true);
  assert.deepEqual(玩家.position, { x: 120, y: 0, z: -340 });
  assert.ok(海面.ok && 海面.回执.降级.some(项 => 项.includes('水域状态')));
});

test('权威_存档往返后经济武器物品栏收藏逐字段等于服务端且不采信客户端数值', async () => {
  const 甲 = 建房();
  布置权威(甲.玩家);
  甲.玩家.missionProgress = { 'welcome-vice-city': 1 };
  甲.玩家.任务步骤 = { 'welcome-vice-city': 1 };
  const 落库 = 甲.房间.存档(账号);
  assert.ok(落库);
  const 库 = 建内存存档库();
  await 库.写入(账号, 槽位, 落库 as 玩家存档);
  const 读回 = await 库.读取(账号, 槽位);
  assert.ok(读回);

  const 乙 = 建房();
  乙.玩家.position = { x: 900, y: 0, z: 900 };
  乙.玩家.cash = 1;
  乙.玩家.bank = 1;
  乙.玩家.weapons = { fists: { magazine: 0, reserve: 0 } };
  乙.玩家.物品栏 = { 槽: [], 修订: 0 };
  乙.玩家.收藏条目 = [];
  const 结果 = 乙.房间.恢复权威存档(账号, 加载({ 现金: 1e12, 银行: 1e12, 武器: { pistol: { magazine: 999, reserve: 100000 } }, 物品栏: [{ 物品: 'food', 数量: 999 }], 收藏: ['收藏卡-02'] }), 读回);
  assert.equal(结果.ok, true);
  assert.equal(乙.玩家.cash, 甲.玩家.cash);
  assert.equal(乙.玩家.bank, 甲.玩家.bank);
  assert.deepEqual(乙.玩家.weapons, 甲.玩家.weapons);
  assert.deepEqual(乙.玩家.物品栏.槽, 甲.玩家.物品栏.槽);
  assert.deepEqual(乙.玩家.收藏条目, 甲.玩家.收藏条目);
  assert.deepEqual(乙.玩家.missionProgress, 甲.玩家.missionProgress);
  assert.deepEqual(乙.玩家.任务步骤, 甲.玩家.任务步骤);
  assert.deepEqual(乙.玩家.position, 甲.玩家.position);
});

test('权威_保存玩家进度只接受非经济字段_现金武器被忽略并记警告', () => {
  const { 房间, 玩家, 日志 } = 建房();
  布置权威(玩家);
  const 结果 = 房间.保存玩家进度(账号, {
    槽位,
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
  assert.equal(玩家.cash, 8000);
  assert.equal(玩家.bank, 3000);
  assert.deepEqual(玩家.weapons.pistol, { magazine: 7, reserve: 35 });
  assert.deepEqual(玩家.物品栏.槽, [{ 物品id: 'food', 数量: 2 }]);
  assert.deepEqual(玩家.收藏条目, ['收藏卡-01']);
  assert.equal(玩家.missionProgress['welcome-vice-city'], 1);
  assert.equal(玩家.heading, 1.2);
  assert.equal(房间.取存档元数据(账号)?.游玩秒数, 3600);
  assert.deepEqual(房间.取存档元数据(账号)?.地名, '海滨');
  assert.ok(结果.ok && 结果.越权.includes('现金'));
  assert.ok(日志.some(项 => 项.事件 === '存档保存越权字段已忽略'));
});

test('权威_无权威存档时旧档只用非经济字段合成_经济保持服务端当前值', () => {
  const { 房间, 玩家 } = 建房({ cash: 1234, bank: 5678 });
  const 结果 = 房间.恢复权威存档(账号, 加载({ 位置: { x: 200, y: 0, z: 300 }, 朝向: 0.9, 现金: 1e12, 银行: 1e12, 武器: { pistol: { magazine: 9, reserve: 99999 } } }), null);
  assert.equal(结果.ok, true);
  assert.equal(玩家.cash, 1234);
  assert.equal(玩家.bank, 5678);
  assert.deepEqual(玩家.position, { x: 200, y: 0, z: 300 });
  assert.equal(玩家.heading, 0.9);
  assert.deepEqual(玩家.weapons, { fists: { magazine: 0, reserve: 0 } });
  assert.equal(结果.ok && 结果.回执.越权!.includes('现金'), true);
});

test('权威_原生任务存档非法时按服务端任务进度恢复而不是整体失败', () => {
  const { 房间, 玩家 } = 建房();
  布置权威(玩家);
  玩家.missionProgress = {};
  const 结果 = 房间.恢复权威存档(账号, 加载({ 原生任务存档: { 版本: 9, 活动任务: null, 任务: {}, 已错过: [] } }), 权威(玩家));
  assert.equal(结果.ok, true);
  assert.ok(结果.ok && 结果.回执.降级.some(项 => 项.includes('任务存档')));
  void 原生任务表;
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
    套接字.send(JSON.stringify({ type: 'save:load', 槽位, 内容: { 位置: { x: 120, y: 0, z: -340 }, 朝向: 0.5, 现金: 1e12, 银行: 1e12, 武器: { pistol: { magazine: 999, reserve: 100000 } }, 收藏: [], 原生任务存档: { 版本: 1, 活动任务: null, 任务: {}, 已错过: [] } } }));
    let 事件: Record<string, any> | null = null;
    for (let 次数 = 0; 次数 < 200 && !事件; 次数++) {
      const 帧 = 收到.find(项 => 项.type === 'snapshot' && (项.events ?? []).some((子: Record<string, any>) => 子.type === 'save:loaded'));
      if (帧) 事件 = (帧.events as Array<Record<string, any>>).find(子 => 子.type === 'save:loaded')!;
      else await new Promise(完成 => setTimeout(完成, 20));
    }
    assert.ok(事件, '未收到 save:loaded');
    assert.equal(事件!.payload.现金, 8000);
    assert.equal(事件!.payload.快照.现金, 8000);
    assert.equal(事件!.payload.快照.武器.pistol.reserve, 35);
    assert.ok(事件!.payload.越权.includes('现金'));
    assert.equal(应用.room.玩家.get(用户)!.cash, 8000);
  } finally {
    套接字.close();
    await 应用.关闭();
    if (旧密钥 === undefined) delete process.env.GTA6_JWT_SECRET; else process.env.GTA6_JWT_SECRET = 旧密钥;
    if (旧路径 === undefined) delete process.env.GTA6_SQLITE_PATH; else process.env.GTA6_SQLITE_PATH = 旧路径;
  }
});

test('权威存档库_按账号与槽位隔离_读回的是服务端导出快照', async () => {
  const 库 = 建内存存档库();
  const 甲 = 建房();
  布置权威(甲.玩家);
  const 甲档 = 甲.房间.存档(账号) as 玩家存档;
  await 库.写入(账号, '1', 甲档);
  await 库.写入(账号, '2', { ...甲档, cash: 12 });
  const 一号 = await 库.读取(账号, '1');
  const 二号 = await 库.读取(账号, '2');
  assert.equal(一号?.cash, 8000);
  assert.equal(二号?.cash, 12);
  assert.equal(await 库.读取('别人', '1'), null);
  await 库.删除(账号, '1');
  assert.equal(await 库.读取(账号, '1'), null);
  assert.ok(await 库.读取(账号, '2'));
});
