import { test } from 'node:test';
import assert from 'node:assert/strict';
import { 世界房间, type 编排占用 } from '../../server/world/世界房间.js';
import {
  建动作编排, 编排当前阶段, 编排目录表, 编排账本参数,
  方向单位向量, 推摔位移, 投掷位移, 推摔参数, 投掷参数,
  type 动作编排执行器, type 编排结果
} from '../../shared/domain/动作编排.js';
import { 体力输出系数, 体力输出参数 } from '../../shared/domain/近战领域.js';

type 时钟状态 = { 现在: number };

function 建房间(名称: string) {
  const 时钟: 时钟状态 = { 现在: 1_700_000_000_000 };
  const 房间 = new 世界房间(名称, () => 时钟.现在, () => 0.5);
  const 甲 = 房间.加入('a', '甲', null);
  const 乙 = 房间.加入('b', '乙', null);
  甲.position = { x: 0, y: 0, z: 0 };
  甲.heading = 0;
  乙.position = { x: 0, y: 0, z: 1.2 };
  乙.health = 100000;
  return { 房间, 甲, 乙, 时钟 };
}

function 推进(房间: 世界房间, 时钟: 时钟状态, 毫秒: number): void {
  const 次数 = Math.max(1, Math.ceil(毫秒 / 50));
  for (let 序 = 0; 序 < 次数; 序 += 1) {
    时钟.现在 += 50;
    房间.推进(0.05);
  }
}

function 占用表(房间: 世界房间): Map<string, 编排占用> {
  return (房间 as unknown as { 编排占用表: Map<string, 编排占用> }).编排占用表;
}

function 执行器(房间: 世界房间, id: string): 动作编排执行器 {
  const 表 = (房间 as unknown as { 编排执行器表: Map<string, 动作编排执行器> }).编排执行器表;
  const 找到 = 表.get(id);
  assert.ok(找到, '必须存在编排执行器');
  return 找到;
}

function 起手事件(房间: 世界房间, id: string) {
  return 房间.取出事件(id).filter(项 => 项.type === 'action:started');
}

function 命中回执(房间: 世界房间, id: string) {
  return 房间.取出事件(id).filter(项 => 项.type === 'combat:hit');
}

test('动作编排_命中帧之前不结算_到闸门才扣血', () => {
  const { 房间, 乙, 时钟 } = 建房间('动作编排-命中帧');
  assert.equal(房间.动作('a', 'combat:melee', '轻击'), true);
  assert.equal(乙.health, 100000, '起手帧不得立即扣血');
  assert.equal(命中回执(房间, 'a').length, 0, '起手帧不得产生命中回执');
  推进(房间, 时钟, 150);
  assert.equal(乙.health, 100000, '命中帧之前不得扣血');
  assert.equal(命中回执(房间, 'a').length, 0, '命中帧之前不得产生命中回执');
  推进(房间, 时钟, 50);
  assert.equal(乙.health, 99985, '命中帧到点必须结算');
  const 结算帧事件 = 房间.取出事件('a');
  assert.equal(结算帧事件.filter(项 => 项.type === 'combat:hit').length, 1, '命中帧只结算一次');
  const 结算事件 = 结算帧事件.filter(项 => 项.type === 'action:resolved');
  assert.equal(结算事件.length, 1);
  assert.equal(结算事件[0]!.payload!.结果, '命中');
  assert.equal(结算事件[0]!.payload!.伤害, 15);
});

test('动作编排_旧的同帧即时命中路径已删除_起手帧不产生命中与结算', () => {
  const { 房间, 乙, 时钟 } = 建房间('动作编排-无双闸门');
  assert.equal(房间.动作('a', 'combat:melee', '轻击'), true);
  const 同帧命中 = 房间.取出事件('a').filter(项 => 项.type === 'combat:hit' || 项.type === 'action:resolved');
  assert.equal(同帧命中.length, 0, '起手帧不得同时产生命中与结算');
  assert.equal(乙.health, 100000, '起手帧不得同时扣血');
  推进(房间, 时钟, 200);
  const 结算帧事件 = 房间.取出事件('a');
  assert.equal(结算帧事件.filter(项 => 项.type === 'combat:hit').length, 1, '同一编排只允许一次命中回执');
  assert.equal(结算帧事件.filter(项 => 项.type === 'action:resolved').length, 1, '同一编排只允许一次结算');
  assert.equal(结算帧事件.filter(项 => 项.type === 'combat:melee').length, 1, '同一编排只允许一次挥拳事件');
});

test('动作编排_编排id幂等_同一编排重复结算只结算一次', () => {
  const { 房间, 乙, 时钟 } = 建房间('动作编排-幂等');
  assert.equal(房间.动作('a', 'combat:melee', '轻击'), true);
  const 起手 = 起手事件(房间, 'a');
  assert.equal(起手.length, 1);
  const 编排id = String(起手[0]!.payload!.编排id);
  推进(房间, 时钟, 200);
  assert.equal(乙.health, 99985);
  const 重复 = 房间.提交编排结算(编排id, '命中');
  assert.equal(重复, false, '同一编排id重复结算必须被幂等拒绝');
  assert.equal(乙.health, 99985, '重复结算不得二次扣血');
  assert.equal(命中回执(房间, 'a').length, 1, '重复结算不得二次产生命中回执');
  const 编排时刻 = (房间 as unknown as { 编排时刻: number }).编排时刻;
  assert.ok(编排时刻 > 0, '账本窗口内的时钟必须已推进');
  const 判定 = 执行器(房间, 'a').结算({ 编排id, 结果: '命中', 现在: 编排时刻 });
  assert.equal(判定.接受, true);
  assert.equal(判定.首次, false, '执行器层同样必须幂等');
  assert.equal(判定.伤害, 0, '重复结算不得出伤害');
});

test('动作编排_阶段时间轴无空洞_前摇结束立即是命中帧', () => {
  const 结果 = 建动作编排({ 编排id: '时间轴-1', 动作: '轻击', 发起者: 'a', 目标: 'b', 段: 1 });
  assert.ok('编排' in 结果);
  const 编排 = 结果.编排;
  assert.deepEqual(编排.阶段.map(项 => 项.名), ['前摇', '命中帧', '收招']);
  assert.equal(编排.阶段[0]!.止毫秒, 编排.阶段[1]!.起毫秒, '前摇结束必须紧接命中帧');
  assert.equal(编排.阶段[1]!.止毫秒, 编排.阶段[2]!.起毫秒, '命中帧结束必须紧接收招');
  assert.equal(编排.前摇毫秒, 编排.命中帧毫秒, '前摇长度以命中帧为准');
  assert.equal(编排.结算触发毫秒, 编排.命中帧毫秒, '结算闸门就是命中帧');
  let 上次序 = -1;
  for (let 毫秒 = 0; 毫秒 <= 编排.总毫秒; 毫秒 += 1) {
    const 阶段名 = 编排当前阶段(编排, 毫秒).阶段;
    const 序 = 编排.阶段.findIndex(项 => 项.名 === 阶段名);
    assert.ok(序 >= 0, '每个时刻都必须落在某个阶段上');
    assert.ok(序 >= 上次序, '阶段不得回退，不得出现前摇到收招再到命中帧的乱序');
    上次序 = 序;
  }
});

test('动作编排_账本有界_连续结算后活跃条目不增长', () => {
  const { 房间, 甲, 乙, 时钟 } = 建房间('动作编排-账本');
  for (let 序 = 0; 序 < 30; 序 += 1) {
    甲.position = { x: 0, y: 0, z: 0 };
    乙.position = { x: 0, y: 0, z: 1.2 };
    assert.equal(房间.动作('a', 'combat:melee', '轻击'), true, `第 ${序 + 1} 次起手必须被接受`);
    推进(房间, 时钟, 800);
  }
  const 规模 = 执行器(房间, 'a').账本规模();
  assert.equal(规模.活跃条目数, 0, '结算完成后活跃条目必须清零');
  assert.ok(规模.完成摘要数 > 0, '完成后必须留摘要');
  assert.ok(规模.完成摘要数 <= 编排账本参数.完成摘要上限, '摘要数必须有界');
  推进(房间, 时钟, 编排账本参数.完成摘要保留毫秒 + 1000);
  const 过期 = 执行器(房间, 'a').账本规模();
  assert.equal(过期.完成摘要数, 0, '完成摘要必须按 TTL 过期');
  assert.equal(过期.活跃条目数, 0);
});

test('动作编排_推摔位移方向与距离取真源', () => {
  const { 房间, 甲, 乙, 时钟 } = 建房间('动作编排-推摔');
  甲.heading = Math.PI / 4;
  乙.position = { x: 0, y: 0, z: 1 };
  assert.equal(房间.发起抓取链('a', 'b', '推摔'), true);
  推进(房间, 时钟, 1350);
  const 前 = { x: 乙.position.x, z: 乙.position.z };
  推进(房间, 时钟, 50);
  const 差 = { x: 乙.position.x - 前.x, z: 乙.position.z - 前.z };
  const 期望 = 推摔位移(甲.heading, 推摔参数.距离米);
  assert.ok(Math.abs(差.x - 期望.x) < 1e-6, `推摔位移X 期望 ${期望.x} 实测 ${差.x}`);
  assert.ok(Math.abs(差.z - 期望.z) < 1e-6, `推摔位移Z 期望 ${期望.z} 实测 ${差.z}`);
  const 单位 = 方向单位向量(甲.heading);
  assert.ok(Math.abs(差.x / 推摔参数.距离米 - 单位.x) < 1e-9, '推摔方向必须是玩家朝向单位向量');
  assert.ok(Math.abs(差.z / 推摔参数.距离米 - 单位.z) < 1e-9, '推摔方向必须是玩家朝向单位向量');
  assert.ok(Math.abs(Math.hypot(差.x, 差.z) - 推摔参数.距离米) < 1e-6, '推摔距离必须取参数表值');
});

test('动作编排_投掷位移方向与距离取真源', () => {
  const { 房间, 甲, 乙, 时钟 } = 建房间('动作编排-投掷');
  甲.heading = -Math.PI / 3;
  乙.position = { x: 0, y: 0, z: 1 };
  assert.equal(房间.发起抓取链('a', 'b', '投掷'), true);
  推进(房间, 时钟, 1350);
  const 前 = { x: 乙.position.x, z: 乙.position.z };
  推进(房间, 时钟, 50);
  const 差 = { x: 乙.position.x - 前.x, z: 乙.position.z - 前.z };
  const 期望 = 投掷位移(甲.heading, 投掷参数.距离米);
  assert.ok(Math.abs(差.x - 期望.x) < 1e-6, `投掷位移X 期望 ${期望.x} 实测 ${差.x}`);
  assert.ok(Math.abs(差.z - 期望.z) < 1e-6, `投掷位移Z 期望 ${期望.z} 实测 ${差.z}`);
  const 单位 = 方向单位向量(甲.heading);
  assert.ok(Math.abs(差.x / 投掷参数.距离米 - 单位.x) < 1e-9, '投掷方向必须是玩家朝向单位向量');
  assert.ok(Math.abs(差.z / 投掷参数.距离米 - 单位.z) < 1e-9, '投掷方向必须是玩家朝向单位向量');
  assert.ok(Math.abs(Math.hypot(差.x, 差.z) - 投掷参数.距离米) < 1e-6, '投掷距离必须取参数表值');
});

test('动作编排_体力缩放_满体力与耗尽体力伤害比值符合体力输出系数', () => {
  const 满 = 建房间('动作编排-体力满');
  满.甲.体力 = 体力输出参数.体力上限;
  assert.equal(满.房间.动作('a', 'combat:melee', '轻击'), true);
  推进(满.房间, 满.时钟, 200);
  const 满伤害 = 100000 - 满.乙.health;
  const 乏 = 建房间('动作编排-体力乏');
  乏.甲.体力 = 0;
  assert.equal(乏.房间.动作('a', 'combat:melee', '轻击'), true);
  推进(乏.房间, 乏.时钟, 200);
  const 乏伤害 = 100000 - 乏.乙.health;
  assert.ok(满伤害 > 乏伤害, `体力不足必须降伤，实测 ${满伤害} 与 ${乏伤害}`);
  const 期望比 = 体力输出系数(体力输出参数.体力上限) / 体力输出系数(0);
  assert.ok(Math.abs(满伤害 / 乏伤害 - 期望比) < 0.02, `伤害比期望 ${期望比} 实测 ${满伤害 / 乏伤害}`);
});

test('动作编排_上下车分阶段_中途有占用层与输入锁_完成后释放', () => {
  const { 房间, 甲, 时钟 } = 建房间('动作编排-上下车');
  const 内部 = 房间 as unknown as { 车辆: Map<string, { position: { x: number; y: number; z: number } }> };
  const 车 = 内部.车辆.get('car-1')!;
  甲.position = { x: 车.position.x, y: 0, z: 车.position.z };
  assert.equal(房间.动作('a', 'enter', 'car-1'), true);
  const 表 = 占用表(房间);
  assert.equal(表.size, 1, '上车必须起一个编排占用');
  const 上车占用 = [...表.values()][0]!;
  assert.equal(上车占用.编排.动作, '上车');
  assert.equal(上车占用.编排.占用层, 编排目录表.上车.占用层);
  assert.equal(上车占用.编排.输入锁毫秒, 编排目录表.上车.输入锁毫秒);
  assert.equal(上车占用.编排.可取消窗口, null, '上车按目录表不可取消前摇');
  assert.equal(甲.vehicleId, null, '上车编排期间不得提前提交 vehicleId');
  assert.equal(房间.动作('a', 'combat:melee', '轻击'), false, '上下车阶段输入必须被锁');
  推进(房间, 时钟, 1300);
  assert.equal(表.size, 0, '编排完成后占用必须清空');
  assert.equal(甲.vehicleId, 'car-1', '上车编排结束才坐进载具并持有座位锁');
  assert.equal(房间.动作('a', 'exit'), true);
  const 下车占用 = [...表.values()][0]!;
  assert.equal(下车占用.编排.动作, '下车');
  assert.equal(下车占用.编排.占用层, 编排目录表.下车.占用层);
  assert.equal(下车占用.编排.输入锁毫秒, 编排目录表.下车.输入锁毫秒);
  assert.equal(甲.vehicleId, 'car-1', '下车编排期间仍留在车上');
  推进(房间, 时钟, 1300);
  assert.equal(表.size, 0, '下车编排完成后占用必须清空');
  assert.equal(甲.vehicleId, null, '下车已完成');
  const 乙 = 房间.加入('b', '乙', null);
  乙.position = { x: 车.position.x, y: 0, z: 车.position.z };
  assert.equal(房间.动作('b', 'enter', 'car-1'), true, '下车完成后座位锁必须已释放');
  推进(房间, 时钟, 1300);
  assert.equal(乙.vehicleId, 'car-1', '乙的上车编排结束才坐进载具');
});

test('动作编排_抢车与拽司机同属一条链_阶段顺序明确可断言', () => {
  const { 房间, 甲, 乙, 时钟 } = 建房间('动作编排-抢车链');
  const 内部 = 房间 as unknown as { 车辆: Map<string, { position: { x: number; y: number; z: number } }> };
  const 车 = 内部.车辆.get('car-1')!;
  甲.position = { x: 车.position.x, y: 0, z: 车.position.z };
  乙.position = { x: 车.position.x, y: 0, z: 车.position.z };
  assert.equal(房间.动作('b', 'enter', 'car-1'), true);
  推进(房间, 时钟, 1300);
  assert.equal(房间.动作('a', 'carjack', 'car-1'), true);
  const 表 = 占用表(房间);
  const 拽占用 = [...表.values()][0]!;
  assert.equal(拽占用.编排.动作, '拽司机');
  assert.ok(String(拽占用.编排id).endsWith('#1'), '链首段编排id必须是链id加一号');
  assert.equal(拽占用.编排.占用层, 编排目录表.拽司机.占用层);
  assert.equal(乙.vehicleId, 'car-1', '拽司机段结算前司机还在车里');
  推进(房间, 时钟, 350);
  assert.equal(乙.vehicleId, null, '拽司机段结算后司机必须被拽下车');
  推进(房间, 时钟, 700);
  const 抢占用 = [...表.values()][0]!;
  assert.equal(抢占用.编排.动作, '抢车');
  assert.ok(String(抢占用.编排id).endsWith('#2'), '链次段编排id必须是链id加二号');
  assert.equal(甲.vehicleId, null, '抢车段 600 毫秒前摇未到不得提前坐入');
  推进(房间, 时钟, 100);
  assert.equal(甲.vehicleSeat, 'driver', '抢车段结算后抢车者必须坐进驾驶位');
  assert.equal(甲.vehicleId, 'car-1', '抢车段结算后抢车者必须坐进载具');
  const 事件 = 房间.取出事件('a');
  const 拽人序 = 事件.findIndex(项 => 项.type === 'vehicle:carjacked' && 项.actorId === 'a');
  const 坐入序 = 事件.findIndex(项 => 项.type === 'vehicle:entered' && 项.actorId === 'a');
  assert.ok(拽人序 >= 0 && 坐入序 >= 0, '拽人与坐入都必须有事件');
  assert.ok(拽人序 < 坐入序, '阶段顺序必须是先拽司机后坐入');
});

test('动作编排_硬直已过期_拽司机结算不得被判打断', () => {
  const { 房间, 甲, 乙, 时钟 } = 建房间('动作编排-硬直过期');
  const 内部 = 房间 as unknown as { 车辆: Map<string, { position: { x: number; y: number; z: number } }> };
  const 车 = 内部.车辆.get('car-1')!;
  const 丙 = 房间.加入('c', '丙', null);
  丙.position = { x: 0, y: 0, z: 0 };
  丙.heading = 0;
  甲.position = { x: 车.position.x, y: 0, z: 车.position.z };
  assert.equal(房间.动作('a', 'enter', 'car-1'), true);
  推进(房间, 时钟, 1300);
  乙.position = { x: 0, y: 0, z: 1.2 };
  assert.equal(房间.动作('c', 'combat:melee', '轻击'), true);
  推进(房间, 时钟, 200);
  assert.equal(房间.近战状态('b').阶段, '硬直', '乙必须真的进入硬直');
  时钟.现在 += 2000;
  推进(房间, 时钟, 2000);
  乙.position = { x: 车.position.x, y: 0, z: 车.position.z };
  assert.equal(房间.动作('b', 'carjack', 'car-1'), true, '硬直过期后必须能起手抢车');
  推进(房间, 时钟, 350);
  const 事件 = 房间.取出事件('b');
  assert.equal(事件.filter(项 => 项.type === 'vehicle:carjacked').length, 1, '硬直早已过期，拽司机段不得被判打断');
  assert.equal(事件.filter(项 => 项.type === 'action:resolved' && 项.payload?.结果 === '取消').length, 0, '不得出现取消结算');
});

test('动作编排_抢车链起手去重_重复请求只出一条链一条事件', () => {
  const { 房间, 甲, 乙, 时钟 } = 建房间('动作编排-抢车去重');
  const 内部 = 房间 as unknown as { 车辆: Map<string, { position: { x: number; y: number; z: number } }> };
  const 车 = 内部.车辆.get('car-1')!;
  乙.position = { x: 车.position.x, y: 0, z: 车.position.z };
  assert.equal(房间.动作('b', 'enter', 'car-1'), true);
  推进(房间, 时钟, 1300);
  甲.position = { x: 车.position.x, y: 0, z: 车.position.z };
  const 结果 = [0, 1, 2, 3, 4].map(() => 房间.动作('a', 'carjack', 'car-1'));
  assert.deepEqual(结果, [true, false, false, false, false], '同一窗口内重复抢车只允许第一次起手');
  assert.equal(占用表(房间).size, 1, '只允许一条抢车链占用');
  assert.equal(房间.取出事件('a').filter(项 => 项.type === 'action:started').length, 1, '只允许一条 action:started');
  推进(房间, 时钟, 350);
  assert.equal(房间.取出事件().filter(项 => 项.type === 'vehicle:carjacked').length, 1, '重复请求不得重复拽司机');
});

test('动作编排_下车起手去重_徒步重复下车只产生一条占用', () => {
  const { 房间, 时钟 } = 建房间('动作编排-下车去重');
  const 结果 = Array.from({ length: 200 }, () => 房间.动作('a', 'exit'));
  assert.equal(结果.filter(Boolean).length, 1, '同一窗口内只允许一次下车起手');
  assert.equal(占用表(房间).size, 1, '200 次重复下车只允许一条占用');
  assert.equal(房间.取出事件('a').filter(项 => 项.type === 'action:started').length, 1, '只允许一条 action:started');
  推进(房间, 时钟, 1300);
  assert.equal(占用表(房间).size, 0, '编排完成后占用必须归还');
});

test('动作编排_同一编排id重复起手合流_只建一个占用一条事件', () => {
  const { 房间 } = 建房间('动作编排-起手合流');
  const 建 = 建动作编排({ 编排id: '合流-1', 动作: '重击', 发起者: 'a' });
  assert.ok('编排' in 建);
  const 起手 = (房间 as unknown as {
    起手编排: (输入: { 编排: unknown; 发起者id: string; 体力消耗: number; 判定结果: () => 编排结果; 应用: () => number }) => 编排占用 | null;
  }).起手编排.bind(房间);
  const 输入 = { 编排: 建.编排, 发起者id: 'a', 体力消耗: 0, 判定结果: () => '命中' as 编排结果, 应用: () => 0 };
  const 首 = 起手(输入);
  const 次 = 起手(输入);
  assert.ok(首 && 次);
  assert.equal(首, 次, '同编排 id 必须合流到同一占用');
  assert.equal(占用表(房间).size, 1, '合流不得建第二个占用');
  assert.equal(房间.取出事件('a').filter(项 => 项.type === 'action:started').length, 1, '合流不得重复广播 action:started');
});

test('动作编排_被命中打断_前摇中的编排按取消收口且不出伤害', () => {
  const { 房间, 甲, 乙, 时钟 } = 建房间('动作编排-打断');
  乙.heading = Math.PI;
  assert.equal(房间.动作('a', 'combat:melee', '重击'), true);
  assert.equal(房间.动作('b', 'combat:melee', '轻击'), true);
  推进(房间, 时钟, 250);
  const 事件 = 房间.取出事件();
  const 甲结算 = 事件.filter(项 => 项.type === 'action:resolved' && 项.actorId === 'a');
  assert.equal(甲结算.length, 1);
  assert.equal(甲结算[0]!.payload!.结果, '取消', '前摇被命中必须按取消收口');
  assert.equal(甲结算[0]!.payload!.原因, '被打断');
  assert.equal(甲结算[0]!.payload!.伤害, 0);
  assert.equal(乙.health, 100000, '被取消的重击不得打中乙');
  const 乙结算 = 事件.filter(项 => 项.type === 'action:resolved' && 项.actorId === 'b');
  assert.equal(乙结算.length, 1);
  assert.equal(乙结算[0]!.payload!.结果, '命中', '乙的轻击必须正常结算');
  assert.equal(甲.health, 85);
});
