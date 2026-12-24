import { test } from 'node:test';
import assert from 'node:assert/strict';
import { 世界房间, type 快照恢复 } from '../../server/world/世界房间.js';
import { 建内存存档库, 建规范快照, 还原玩家存档 } from '../../server/persistence/存档库.js';
import { 初始玩家存档, type 玩家存档, type 玩家状态 } from '../../shared/domain/玩家状态.js';
import { 校验玩家全量快照, type 玩家全量快照 } from '../../shared/domain/快照校验.js';
import { 车库点位表 } from '../../shared/domain/车库领域.js';
import { 室内场所表, 局部位置转世界 } from '../../shared/domain/室内场所.js';

const 账号 = '断线甲';

type 房间内部 = {
  车辆: Map<string, { id: string; position: { x: number; y: number; z: number }; heading: number; variant: string; 损伤: Record<string, number> }>;
  载具储物表: Map<string, { 槽: Array<{ 物品id: string; 数量: number }> }>;
  载具改装表: Map<string, Record<string, number>>;
};

function 建({ 现在 = { 值: 4_000_000 }, 名称 = '全量快照房' }: { 现在?: { 值: number }; 名称?: string } = {}) {
  const 房间 = new 世界房间(名称, () => 现在.值, () => 0.5);
  return { 现在, 房间, 内部: 房间 as unknown as 房间内部 };
}

function 取块(存档: unknown): Record<string, unknown> {
  assert.ok(存档);
  return (存档 as { 载具块?: Record<string, unknown> }).载具块 ?? {};
}

function 秒数(档: unknown): number {
  return Number((档 as { 游玩秒数?: number }).游玩秒数 ?? 0);
}

function 按库快照(快照值: 玩家全量快照): 玩家存档 {
  return 还原玩家存档(快照值);
}

function 恢复自(快照值: 玩家全量快照): 快照恢复 {
  return {
    位置: 快照值.位置,
    朝向: 快照值.朝向,
    室内: 快照值.室内,
    本地模式: 快照值.本地模式,
    载具: 快照值.载具,
    存档槽位: 快照值.存档槽位,
    游玩秒数: 快照值.游玩秒数,
    地名: 快照值.地名
  };
}

function 布置(房间: 世界房间, 玩家: 玩家状态, 内部: 房间内部): void {
  玩家.position = { x: -1858.3, y: 0, z: -2986.6 };
  玩家.heading = 1.234;
  玩家.室内 = { 场所: 'shang-dian-bianli', x: 1.5, z: -2.5, heading: 0.75, 旋转: -1.5, 半宽: 6, 半深: 6, 中心: { x: -1851, z: -2980 }, 上次更新: 4_000_000 };
  玩家.cash = 640;
  玩家.bank = 1280;
  const 点 = 车库点位表[0];
  玩家.position = { x: 点.x, y: 0, z: 点.z };
  assert.equal(房间.动作(账号, 'garage:store', 'car-1'), true);
  内部.车辆.get('car-1')!.损伤 = { 前: 0.5, 后: 0.1, 左: 0, 右: 0.25, 顶: 0 };
  内部.载具储物表.set('car-1', { 槽: [{ 物品id: 'food', 数量: 3 }] });
  内部.载具改装表.set('car-1', { 引擎: 3, 涂装: 1 });
  const 落点 = 局部位置转世界(室内场所表['shang-dian-bianli']!, 1.5, -2.5);
  玩家.position = { x: 落点.x, y: 0, z: 落点.z };
}

test('断线路径_写库读库后唯一还原位置室内载具五要素与游玩秒数', async () => {
  const 库 = 建内存存档库();
  const 来源 = 建();
  const 玩家 = 来源.房间.加入(账号, '甲', 初始玩家存档());
  布置(来源.房间, 玩家, 来源.内部);
  来源.现在.值 += 42_000;
  const 存档 = 来源.房间.存档(账号);
  assert.ok(存档);
  const 快照值 = 建规范快照(账号, 存档, 0, 来源.现在.值);
  assert.equal(校验玩家全量快照(快照值).ok, true);
  await 库.写入(账号, 快照值);
  const 读回 = await 库.读取(账号);
  assert.ok(读回);
  来源.房间.离开(账号);

  const 目标 = 建({ 名称: '全量快照目标房' });
  const 恢复 = 目标.房间.加入(账号, '甲', 按库快照(读回), undefined, 恢复自(读回));
  const 块 = 读回.载具['car-1'];
  assert.ok(块, '自有载具必须进账号快照');
  assert.deepEqual(块.损伤, { 前: 50, 后: 10, 左: 0, 右: 25, 顶: 0 });
  assert.deepEqual(块.储物, [{ 物品id: 'food', 数量: 3 }]);
  assert.deepEqual(块.改装, { 引擎: 3, 涂装: 1, 追踪器: 0 });
  assert.equal(块.停放状态, '停放');
  assert.deepEqual(恢复.position, 读回.位置);
  assert.equal(恢复.heading, 读回.朝向);
  assert.equal(恢复.室内?.场所, 'shang-dian-bianli');
  assert.ok(Math.abs((恢复.室内?.x ?? Number.NaN) - 1.5) < 1e-6, `室内局部 x 必须回位，实测 ${恢复.室内?.x}`);
  assert.equal(恢复.cash, 640);
  assert.equal(恢复.bank, 1280);
  assert.equal(读回.游玩秒数, 42);
  assert.equal(读回.地名.length > 0, true);
  const 新车 = 目标.内部.车辆.get('car-1');
  assert.ok(新车);
  assert.equal(新车!.损伤.前, 0.5);
  assert.equal(新车!.损伤.右, 0.25);
  assert.deepEqual(目标.内部.载具储物表.get('car-1')?.槽, [{ 物品id: 'food', 数量: 3 }]);
  assert.deepEqual(目标.内部.载具改装表.get('car-1'), { 引擎: 3, 涂装: 1 });
});

test('断线路径_驾驶街面车下线时车留世界文档且座位于重启后回到原车', () => {
  const 来源 = 建({ 名称: '街面车房' });
  const 玩家 = 来源.房间.加入(账号, '甲', 初始玩家存档());
  const 车 = 来源.内部.车辆.get('car-1')!;
  车.position = { x: 148.5, y: 0, z: -302.25 };
  车.heading = 2.5;
  车.损伤 = { 前: 0.3, 后: 0, 左: 0, 右: 0, 顶: 0 };
  来源.内部.载具储物表.set('car-1', { 槽: [{ 物品id: '旗鱼', 数量: 2 }] });
  玩家.position = { ...车.position };
  玩家.heading = 2.5;
  玩家.vehicleId = 'car-1';
  玩家.vehicleSeat = 'driver';
  玩家.本地模式 = 'car';
  const 世界档 = 来源.房间.世界载具快照();
  来源.房间.离开(账号);
  assert.ok(世界档['car-1'], '下线时驾驶的街面车必须留世界文档');
  assert.deepEqual(世界档['car-1'].损伤, { 前: 30, 后: 0, 左: 0, 右: 0, 顶: 0 });
  assert.deepEqual(世界档['car-1'].储物, [{ 物品id: '旗鱼', 数量: 2 }]);
  assert.deepEqual(世界档['car-1'].座位占用, [{ 座位: 'driver', 玩家id: 账号 }]);

  const 重启 = 建({ 名称: '街面车重启房' });
  重启.房间.应用世界载具(世界档);
  const 重连 = 重启.房间.加入(账号, '甲', 初始玩家存档());
  assert.equal(重连.vehicleId, 'car-1');
  assert.equal(重连.vehicleSeat, 'driver');
  assert.deepEqual(重连.position, { x: 148.5, y: 0, z: -302.25 });
  assert.equal(重启.内部.车辆.get('car-1')?.heading, 2.5);
});

test('断线路径_十轮断线重连落库幂等_现金与载具块不翻倍且快照有界', async () => {
  const 库 = 建内存存档库();
  const 首轮 = 建({ 名称: '幂等房' });
  const 玩家 = 首轮.房间.加入(账号, '甲', 初始玩家存档());
  布置(首轮.房间, 玩家, 首轮.内部);
  const 基线 = 首轮.房间.存档(账号);
  assert.ok(基线);
  let 快照值 = 建规范快照(账号, 基线, 0, 4_000_000);
  await 库.写入(账号, 快照值);
  const 基线段数 = Object.keys(快照值.载具).length;
  const 基线现金 = 快照值.现金 + 快照值.银行;
  let 稳态体积 = 0;

  for (let 轮 = 0; 轮 < 10; 轮 += 1) {
    const 读回 = await 库.读取(账号);
    assert.ok(读回);
    const 房间 = 建({ 名称: `幂等房-${轮}` });
    房间.房间.加入(账号, '甲', 按库快照(读回), undefined, 恢复自(读回));
    const 档 = 房间.房间.存档(账号);
    assert.ok(档);
    快照值 = 建规范快照(账号, 档, 读回.修订号, 4_000_000 + 轮);
    await 库.写入(账号, 快照值);
    if (轮 === 1) 稳态体积 = JSON.stringify(快照值).length;
    else if (轮 > 1) assert.ok(JSON.stringify(快照值).length <= 稳态体积 + 64, `第 ${轮} 轮快照体积不得增长，稳态 ${稳态体积} 当前 ${JSON.stringify(快照值).length}`);
    房间.房间.离开(账号);
  }
  const 末次 = await 库.读取(账号);
  assert.ok(末次);
  assert.equal(末次.现金 + 末次.银行, 基线现金, '反复断线重连不得让现金翻倍');
  assert.equal(Object.keys(末次.载具).length, 基线段数, '载具块数量不得随重连增长');
  assert.deepEqual(Object.keys(末次.载具).sort(), ['car-1']);
  assert.deepEqual(末次.载具['car-1'].储物, [{ 物品id: 'food', 数量: 3 }], '储物不得累积');
  assert.ok(JSON.stringify(末次).length <= 稳态体积 + 64, `快照体积必须有界，稳态 ${稳态体积} 末次 ${JSON.stringify(末次).length}`);
  assert.equal(校验玩家全量快照(末次).ok, true);
  assert.ok(末次.修订号 >= 10, `修订号必须单调递增，实测 ${末次.修订号}`);
});

test('断线路径_游玩秒数随在线时长单调递增且重连不重置', () => {
  const 现在 = { 值: 4_000_000 };
  const 房间 = 建({ 现在, 名称: '秒数房' }).房间;
  房间.加入(账号, '甲', 初始玩家存档());
  现在.值 += 65_000;
  const 档一 = 房间.存档(账号);
  assert.ok(档一);
  assert.equal(秒数(档一), 65);
  const 快照值 = 建规范快照(账号, 档一, 0, 现在.值);
  房间.离开(账号);

  const 新房间 = 建({ 现在, 名称: '秒数房-重连' }).房间;
  新房间.加入(账号, '甲', 还原玩家存档(快照值), undefined, 恢复自(快照值));
  现在.值 += 12_000;
  const 档二 = 新房间.存档(账号);
  assert.ok(档二);
  assert.equal(秒数(档二), 77, '重连后必须从库里的秒数续算');
  assert.equal(校验玩家全量快照(建规范快照(账号, 档二, 0, 现在.值)).ok, true);
});

test('断线路径_旧档没有载具块与室内字段时按新形状落地不抛错', () => {
  const 房间 = 建({ 名称: '旧档房' }).房间;
  const 旧档 = { ...初始玩家存档(), cash: 700, 位置: { x: 12, y: 0, z: -340 } } as 玩家存档;
  const 玩家 = 房间.加入(账号, '甲', 旧档);
  assert.equal(玩家.cash, 700);
  assert.deepEqual(玩家.position, { x: 12, y: 0, z: -340 });
  assert.equal(玩家.室内, null);
  const 档 = 房间.存档(账号);
  assert.ok(档);
  assert.deepEqual(Object.keys(取块(档)), [], '旧档没有载具块时不得凭空造车');
  assert.equal(校验玩家全量快照(建规范快照(账号, 档, 0, 4_000_000)).ok, true);
});

test('断线路径_副驾下线_世界文档丢了这辆车也按玩家快照重建并回副驾', async () => {
  const 库 = 建内存存档库();
  const 来源 = 建({ 名称: '副驾街面车房' });
  const 甲 = 来源.房间.加入(账号, '甲', 初始玩家存档());
  甲.position = { x: 0, y: 0, z: 0 };
  const 接管 = 来源.房间.街面接管(账号, { x: 0.7, z: 0, heading: 0, 型号: 'sedan', 槽: 1, 拽: false });
  assert.equal(接管.ok, true);
  const 车id = (接管 as { vehicleId: string }).vehicleId;
  const 乙 = 来源.房间.加入('副驾司机', '乙', 初始玩家存档());
  乙.position = { x: 0, y: 0, z: 0 };
  assert.equal(来源.房间.动作('副驾司机', 'enter', 车id, 0), true);
  for (let 序 = 0; 序 < 24; 序 += 1) 来源.房间.推进(0.05);
  assert.equal(乙.vehicleId, 车id, '司机上车编排结束才坐进载具');
  assert.equal(来源.房间.动作(账号, 'enter', 车id, 1), true, '副驾只属于多人同乘');
  assert.equal(甲.vehicleId, null, '上车编排期间不得提前提交 vehicleId');
  for (let 序 = 0; 序 < 24; 序 += 1) 来源.房间.推进(0.05);
  assert.equal(甲.vehicleId, 车id, '上车编排结束才坐进载具');
  assert.equal(甲.vehicleSeat, 'passenger');
  const 车位置 = { ...来源.内部.车辆.get(车id)!.position };

  const 存档 = 来源.房间.存档(账号);
  assert.ok(存档);
  const 快照值 = 建规范快照(账号, 存档, 0, 来源.现在.值);
  assert.equal(校验玩家全量快照(快照值).ok, true);
  assert.deepEqual(快照值.载具座位, { 载具id: 车id, 座位: 'passenger' });
  assert.deepEqual(快照值.载具[车id]?.座位占用, [{ 座位: 'passenger', 玩家id: 账号 }]);
  await 库.写入(账号, 快照值);
  const 读回 = await 库.读取(账号);
  assert.ok(读回);
  来源.房间.离开(账号);

  const 目标 = 建({ 名称: '副驾街面车重启房' });
  const 恢复 = 目标.房间.加入(账号, '甲', 按库快照(读回), undefined, 恢复自(读回));
  assert.equal(恢复.vehicleId, 车id, '玩家快照必须能把人放回车里');
  assert.equal(恢复.vehicleSeat, 'passenger');
  const 重建车 = 目标.内部.车辆.get(车id);
  assert.ok(重建车, '世界文档缺车时必须按玩家快照的块重建这辆车');
  assert.ok(Math.abs(重建车!.position.x - 车位置.x) < 1e-6 && Math.abs(重建车!.position.z - 车位置.z) < 1e-6, `车必须还在原处，实测 ${JSON.stringify(重建车!.position)}`);
});

test('断线路径_快照只有载具座位指针没有载具块时_世界文档有车也能回位', () => {
  const 来源 = 建({ 名称: '指针房' });
  const 甲 = 来源.房间.加入(账号, '甲', 初始玩家存档());
  甲.position = { x: 0, y: 0, z: 0 };
  const 接管 = 来源.房间.街面接管(账号, { x: 0.7, z: 0, heading: 0, 型号: 'sedan', 槽: 1, 拽: false });
  const 车id = (接管 as { vehicleId: string }).vehicleId;
  assert.equal(来源.房间.动作(账号, 'enter', 车id, 0), true);
  assert.equal(甲.vehicleId, null, '上车编排期间不得提前提交 vehicleId');
  for (let 序 = 0; 序 < 24; 序 += 1) 来源.房间.推进(0.05);
  assert.equal(甲.vehicleId, 车id, '上车编排结束才坐进载具');
  const 世界档 = 来源.房间.世界载具快照();
  const 存档 = 来源.房间.存档(账号);
  assert.ok(存档);
  来源.房间.离开(账号);
  const 快照值 = 建规范快照(账号, 存档, 0, 来源.现在.值);
  const 只有指针 = { ...快照值, 载具: {} };
  assert.equal(校验玩家全量快照(只有指针).ok, true, '载具空表 + 指针仍是合法快照');

  const 目标 = 建({ 名称: '指针重启房' });
  目标.房间.应用世界载具(世界档);
  const 恢复 = 目标.房间.加入(账号, '甲', 还原玩家存档(只有指针), undefined, 恢复自(只有指针));
  assert.equal(恢复.vehicleId, 车id);
  assert.equal(恢复.vehicleSeat, 'driver');
});
