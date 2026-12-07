import test from 'node:test';
import assert from 'node:assert/strict';
import { 世界房间 } from '../../server/world/世界房间.js';
import { 通缉领域, 通缉梯队, 特种单位表现, 特种警力种类表, 警察单位参数_待校准, type 警察单位种类 } from '../../shared/domain/通缉领域.js';
import { 警力配置 } from '../../shared/domain/战斗领域.js';
import { 按类型取锚点 } from '../../shared/domain/地点注册表.js';
import type { 玩家状态 } from '../../shared/domain/玩家状态.js';

type 特种项 = { 种类: 警察单位种类; position: { x: number; y: number; z: number }; 生命: number };

function 建房间() {
  let 现在 = 1_700_000_000_000;
  const 房间 = new 世界房间('通缉警察房', () => 现在);
  const 甲 = 房间.加入('a', '甲', null) as 玩家状态;
  甲.position = { x: 0, y: 0, z: 0 };
  return { 房间, 甲, 前移: (毫秒: number) => { 现在 += 毫秒; } };
}

function 步行警员(房间: 世界房间): Map<number, unknown> | undefined {
  return (房间 as unknown as { 警察: Map<string, Map<number, unknown>> }).警察.get('a');
}

function 特种警力(房间: 世界房间): Map<string, 特种项> | undefined {
  return (房间 as unknown as { 特种警力: Map<string, Map<string, 特种项>> }).特种警力.get('a');
}

function 特种单位总数(梯队: { 单位: Readonly<Record<警察单位种类, number>> }): number {
  return 特种警力种类表.reduce((合计, 种类) => 合计 + 梯队.单位[种类], 0);
}

function 跑秒(房间: 世界房间, 前移: (毫秒: number) => void, 秒: number): void {
  for (let 累计 = 0; 累计 < 秒 * 20; 累计 += 1) {
    前移(50);
    房间.推进(0.05);
  }
}

test('警察_一星与四星的单位构成差异可量化', () => {
  const 一星房 = 建房间();
  一星房.甲.wantedLevel = 1;
  一星房.房间.推进(0.05);
  const 一星事件 = 一星房.房间.取出事件('a');
  const 一星步行 = 步行警员(一星房.房间)?.size ?? 0;
  const 一星特种 = 特种警力(一星房.房间)?.size ?? 0;

  const 四星房 = 建房间();
  四星房.甲.wantedLevel = 4;
  四星房.房间.推进(0.05);
  const 四星事件 = 四星房.房间.取出事件('a');
  const 四星步行 = 步行警员(四星房.房间)?.size ?? 0;
  const 四星特种 = 特种警力(四星房.房间)?.size ?? 0;
  const 种类 = new Set([...(特种警力(四星房.房间)?.values() ?? [])].map(项 => 项.种类));

  const 一星应有 = 通缉梯队(1);
  const 四星应有 = 通缉梯队(4);
  assert.equal(一星步行, 一星应有.单位.步行);
  assert.equal(一星步行, 警力配置(1).步行警员);
  assert.equal(一星特种, 特种单位总数(一星应有));
  assert.ok(四星步行 > 一星步行);
  assert.equal(四星特种, 特种单位总数(四星应有) - 四星应有.单位.警船);
  assert.ok(种类.has('直升机') && 种类.has('SWAT') && 种类.has('路障') && 种类.has('钉刺'));
  assert.equal(一星事件.some(项 => 项.type === 'police:unit'), false);
  assert.ok(四星事件.some(项 => 项.type === 'police:unit'));
  assert.ok(四星事件.some(项 => 项.type === 'police:spike-placed'));
});

test('警察_三星起部署路障与钉刺并落在玩家附近', () => {
  const { 房间, 甲 } = 建房间();
  甲.wantedLevel = 3;
  房间.推进(0.05);
  const 事件 = 房间.取出事件('a');
  assert.ok(事件.some(项 => 项.type === 'police:roadblock'));
  assert.ok(事件.some(项 => 项.type === 'police:spike-placed'));
  const 路障 = [...(特种警力(房间)?.values() ?? [])].filter(项 => 项.种类 === '路障');
  const 钉刺 = [...(特种警力(房间)?.values() ?? [])].filter(项 => 项.种类 === '钉刺');
  assert.equal(路障.length, 通缉梯队(3).单位.路障);
  assert.equal(钉刺.length, 通缉梯队(3).单位.钉刺);
  for (const 项 of [...路障, ...钉刺]) {
    assert.ok(Math.hypot(项.position.x - 甲.position.x, 项.position.z - 甲.position.z) <= 160);
  }
});

test('警察_一星只尝试逮捕且不向玩家开火', () => {
  const { 房间, 甲, 前移 } = 建房间();
  甲.wantedLevel = 1;
  跑秒(房间, 前移, 40);
  const 事件 = 房间.取出事件('a');
  assert.ok(事件.some(项 => 项.type === 'police:arrest'));
  assert.equal(事件.filter(项 => 项.type === 'player:damaged' && 项.payload?.attackerId === 'police').length, 0);
});

test('警察_逮捕是 Busted 而非死亡：扣口袋现金且星级清零', () => {
  const { 房间, 甲, 前移 } = 建房间();
  甲.cash = 860;
  甲.wantedLevel = 1;
  甲.wantedHeat = 40;
  跑秒(房间, 前移, 40);
  const 事件 = 房间.取出事件('a');
  const 逮捕 = 事件.find(项 => 项.type === 'police:arrest');
  assert.ok(逮捕);
  assert.equal(甲.alive, true);
  assert.equal(事件.some(项 => 项.type === 'player:died'), false);
  assert.equal(甲.cash, 0);
  assert.equal(逮捕?.payload?.现金, 860);
  assert.equal(甲.wantedLevel, 0);
  assert.equal(甲.wantedHeat, 0);
});

test('警察_逮捕后落在监狱锚点而不是停在原地', () => {
  const { 房间, 甲 } = 建房间();
  甲.cash = 100;
  甲.wantedLevel = 2;
  甲.position = { x: 0, y: 0, z: 0 };
  const 逮捕 = (房间 as unknown as { 逮捕玩家(玩家: 玩家状态): boolean }).逮捕玩家(甲);
  assert.equal(逮捕, true);
  const 监狱 = 按类型取锚点('监狱')[0];
  assert.ok(监狱);
  assert.ok(Math.hypot(甲.position.x - 监狱!.x, 甲.position.z - 监狱!.z) <= 1);
  assert.equal(甲.health, 100);
  assert.equal(甲.alive, true);
});

test('警察_六星不能被走近逮捕清场', () => {
  const { 房间, 甲 } = 建房间();
  甲.wantedLevel = 6;
  甲.wantedHeat = 100;
  甲.cash = 500;
  const 逮捕 = (房间 as unknown as { 逮捕玩家(玩家: 玩家状态): boolean }).逮捕玩家(甲);
  assert.equal(逮捕, false);
  assert.equal(甲.wantedLevel, 6);
  assert.equal(甲.cash, 500);
  assert.equal(甲.alive, true);
  const 通缉 = (房间 as unknown as { 通缉: Map<string, 通缉领域> }).通缉.get('a')!;
  assert.equal(通缉.清除('逮捕', 房间.取出事件()), false);
  assert.equal(甲.wantedLevel, 6);
});

test('警察_六星坦克进入弹道柱体并可被击伤致死', () => {
  const { 房间, 甲 } = 建房间();
  甲.wantedLevel = 6;
  for (let 次数 = 0; 次数 < 4; 次数++) 房间.推进(0.05);
  const 坦克 = [...(特种警力(房间)?.entries() ?? [])].find(([, 项]) => 项.种类 === '坦克');
  assert.ok(坦克);
  const 柱体 = (房间 as unknown as { 射击柱体(攻击者: 玩家状态): Array<{ id: string; y: number; 半径: number; 身高: number }> }).射击柱体(甲);
  const 靶 = 柱体.find(项 => 项.id === `police:unit:${坦克![0]}`);
  assert.ok(靶, '坦克应有可命中柱体');
  assert.equal(靶!.半径, 警察单位参数_待校准.坦克.命中半径米);
  const 射击 = (房间 as unknown as { 射击特种警力(攻击者: 玩家状态, 命中: { id: string; 点: { x: number; y: number; z: number }; 距离: number }, 伤害值: number): boolean }).射击特种警力.bind(房间);
  const 点 = { x: 坦克![1].position.x, y: 坦克![1].position.y + 1.2, z: 坦克![1].position.z };
  assert.equal(射击(甲, { id: `police:unit:${坦克![0]}`, 点, 距离: 30 }, 200), true);
  const 受伤 = 房间.取出事件('a').find(项 => 项.type === 'police:damaged' && 项.payload?.种类 === '坦克');
  assert.ok(受伤);
  assert.equal(受伤?.payload?.health, 警察单位参数_待校准.坦克.生命 - 200);
  assert.equal(射击(甲, { id: `police:unit:${坦克![0]}`, 点, 距离: 30 }, 200), true);
  assert.equal(射击(甲, { id: `police:unit:${坦克![0]}`, 点, 距离: 30 }, 200), true);
  const 击倒 = 房间.取出事件('a').filter(项 => 项.type === 'police:down');
  assert.equal(击倒.at(-1)?.payload?.种类, '坦克');
  assert.equal(甲.wantedLevel, 6);
  assert.ok([...(特种警力(房间)?.values() ?? [])].every(项 => 项.种类 !== '坦克'));
});

test('警察_六星坦克可被解算弹道直接打掉血', () => {
  const { 房间, 甲 } = 建房间();
  甲.wantedLevel = 6;
  for (let 次数 = 0; 次数 < 4; 次数++) 房间.推进(0.05);
  const 坦克 = [...(特种警力(房间)?.entries() ?? [])].find(([, 项]) => 项.种类 === '坦克');
  assert.ok(坦克);
  甲.position = { x: 坦克![1].position.x + 20, y: 0, z: 坦克![1].position.z };
  甲.weapons = { pistol: { magazine: 12, reserve: 60 } };
  甲.weapon = 'pistol';
  const 偏航 = Math.atan2(坦克![1].position.x - 甲.position.x, 坦克![1].position.z - 甲.position.z);
  甲.heading = 偏航;
  (房间 as unknown as { 视角: Map<string, { 偏航: number; 俯仰: number }> }).视角.set('a', { 偏航, 俯仰: 0 });
  房间.取出事件('a');
  assert.equal(房间.射击('a'), true);
  const 命中 = 房间.取出事件('a').find(项 => 项.type === 'combat:hit' && 项.payload?.目标类型 === '警察');
  assert.ok(命中, '解算弹道应命中坦克');
  const 受伤 = [...(特种警力(房间)?.values() ?? [])].find(项 => 项.种类 === '坦克');
  assert.ok(受伤);
  assert.ok(受伤!.生命 < 警察单位参数_待校准.坦克.生命);
});

test('警察_特种单位全部进入实体下发供客户端渲染', () => {
  const { 房间, 甲 } = 建房间();
  甲.wantedLevel = 6;
  房间.推进(0.05);
  const 自己 = 房间.快照('a').entities.filter(项 => String(项.id).startsWith('police-'));
  assert.ok(自己.length > 0);
  for (const 种类 of 特种警力种类表) assert.ok(特种单位表现[种类].变体.length > 0);
  for (const [键, 项] of 特种警力(房间) ?? []) {
    const 表现 = 特种单位表现[项.种类];
    assert.ok(自己.some(实体 => 实体.id === `police-${表现.编号}-a-${键}` && 实体.variant === 表现.变体 && 实体.kind === 表现.实体类别), `${项.种类} 应有实体`);
  }
});

test('警察_实体 id 按玩家隔离且不清星不串号', () => {
  const { 房间, 甲 } = 建房间();
  const 乙 = 房间.加入('b', '乙', null) as 玩家状态;
  乙.position = { x: 400, y: 0, z: 400 };
  甲.wantedLevel = 2;
  乙.wantedLevel = 2;
  房间.推进(0.05);
  const 甲前 = 房间.快照('a').entities.map(项 => String(项.id)).filter(id => id.startsWith('police-')).sort();
  assert.ok(甲前.length > 0);
  assert.ok(甲前.every(id => id.includes('-a-')));
  assert.equal(房间.快照('a').entities.filter(项 => String(项.id).includes('-b-')).length, 0);
  乙.wantedLevel = 0;
  const 通缉乙 = (房间 as unknown as { 通缉: Map<string, 通缉领域> }).通缉.get('b')!;
  通缉乙.清除('evaded', 房间.取出事件());
  房间.推进(0.05);
  const 甲后 = 房间.快照('a').entities.map(项 => String(项.id)).filter(id => id.startsWith('police-')).sort();
  assert.deepEqual(甲后, 甲前);
});

test('警察_四星警察接触后即致命射击', () => {
  const { 房间, 甲, 前移 } = 建房间();
  甲.wantedLevel = 4;
  跑秒(房间, 前移, 30);
  const 事件 = 房间.取出事件('a');
  const 枪伤 = 事件.filter(项 => 项.type === 'player:damaged' && 项.payload?.attackerId === 'police');
  assert.ok(枪伤.length >= 1);
  assert.equal(事件.some(项 => 项.type === 'police:arrest'), false);
});

test('警察_踩中钉刺扣血并广播', () => {
  const { 房间, 甲 } = 建房间();
  甲.wantedLevel = 3;
  房间.推进(0.05);
  const 钉刺 = [...(特种警力(房间)?.values() ?? [])].find(项 => 项.种类 === '钉刺');
  assert.ok(钉刺);
  甲.position = { ...钉刺!.position };
  甲.health = 100;
  房间.推进(0.05);
  const 事件 = 房间.取出事件('a');
  const 钉刺伤 = 事件.find(项 => 项.type === 'police:spike');
  assert.ok(钉刺伤);
  assert.equal(钉刺伤?.payload?.damage, 警察单位参数_待校准.钉刺.伤害);
  assert.ok(甲.health < 100);
});

test('警察_警船只在水里才部署', () => {
  const { 房间, 甲 } = 建房间();
  甲.wantedLevel = 3;
  房间.推进(0.05);
  assert.equal([...(特种警力(房间)?.values() ?? [])].filter(项 => 项.种类 === '警船').length, 0);
  甲.本地模式 = 'swim';
  房间.推进(0.05);
  assert.equal([...(特种警力(房间)?.values() ?? [])].filter(项 => 项.种类 === '警船').length, 1);
});

test('警察_退出通缉后留场搜索再冷却清场', () => {
  const { 房间, 甲, 前移 } = 建房间();
  甲.wantedLevel = 3;
  房间.推进(0.05);
  const 通缉 = (房间 as unknown as { 通缉: Map<string, 通缉领域> }).通缉.get('a')!;
  assert.equal(通缉.清除('evaded', 房间.取出事件()), true);
  房间.推进(0.05);
  assert.ok((步行警员(房间)?.size ?? 0) > 0);
  assert.equal(特种警力(房间)?.size ?? 0, 0);
  跑秒(房间, 前移, 35);
  assert.equal(步行警员(房间)?.size ?? 0, 0);
});

test('警察_六星热区不下发给零星级玩家附近警察', () => {
  const { 房间, 甲 } = 建房间();
  甲.wantedLevel = 6;
  房间.推进(0.05);
  甲.wantedLevel = 0;
  房间.推进(0.05);
  const 自己 = 房间.快照('a').self as { 附近警察?: Array<{ 类型: string; 种类?: string }> };
  assert.deepEqual(自己.附近警察 ?? [], []);
});

test('警察_附近警察带单位种类与行为状态', () => {
  const { 房间, 甲 } = 建房间();
  甲.wantedLevel = 4;
  房间.推进(0.05);
  const 自己 = 房间.快照('a').self as { 附近警察?: Array<{ 类型: string; 种类?: string; 状态?: string; x: number; z: number }> };
  const 列表 = 自己.附近警察 ?? [];
  assert.ok(列表.length > 0);
  for (const 项 of 列表) {
    assert.ok(['步行', '拦截点'].includes(项.类型));
    assert.ok(typeof 项.种类 === 'string' && 项.种类!.length > 0);
    assert.ok(typeof 项.状态 === 'string' && 项.状态!.length > 0);
  }
  assert.ok(列表.some(项 => 项.种类 !== '步行'));
});

test('警察_三星起直升机以载具实体下发供客户端渲染', () => {
  const { 房间, 甲 } = 建房间();
  甲.wantedLevel = 3;
  房间.推进(0.05);
  const 直升机 = 房间.快照('a').entities.filter(项 => 项.id.startsWith('police-heli-') && 项.variant === 'helicopter');
  assert.equal(直升机.length, 通缉梯队(3).单位.直升机);
  assert.ok((直升机[0]!.position.y ?? 0) >= 20);
  甲.wantedLevel = 6;
  房间.推进(0.05);
  assert.equal(房间.快照('a').entities.filter(项 => 项.id.startsWith('police-heli-')).length, 通缉梯队(6).单位.直升机);
});

test('警察_热区随快照下发给自己', () => {
  const { 房间, 甲 } = 建房间();
  甲.position = { x: 120, y: 0, z: -80 };
  甲.wantedLevel = 3;
  const 通缉 = (房间 as unknown as { 通缉: Map<string, 通缉领域> }).通缉.get('a')!;
  通缉.searchCenter = { ...甲.position };
  房间.推进(0.05);
  const 热区 = (房间.快照('a').self as { 通缉热区?: { x: number; z: number; 半径: number } | null } | undefined)?.通缉热区;
  assert.ok(热区);
  assert.ok(热区!.半径 > 0);
  assert.ok(Math.abs(热区!.x - 120) <= 0.001 && Math.abs(热区!.z + 80) <= 0.001);
  甲.wantedLevel = 0;
  通缉.清除('evaded', 房间.取出事件());
  通缉.searchCenter = null;
  房间.推进(0.05);
  assert.equal((房间.快照('a').self as { 通缉热区?: unknown }).通缉热区, null);
});

test('警察_六星空旷处满血到死亡不少于三秒', () => {
  const { 房间, 甲, 前移 } = 建房间();
  甲.wantedLevel = 6;
  甲.wantedHeat = 100;
  甲.health = 100;
  let 首次受伤 = -1;
  let 死亡 = -1;
  for (let 步 = 0; 步 < 800; 步++) {
    前移(50);
    房间.推进(0.05);
    if (首次受伤 < 0 && 甲.health < 100) 首次受伤 = 步;
    if (!甲.alive) { 死亡 = 步; break; }
  }
  assert.ok(首次受伤 >= 0, '六星应会向玩家开火');
  assert.ok(死亡 > 首次受伤, '六星火力最终应杀死玩家');
  const 存活秒 = (死亡 - 首次受伤) * 0.05;
  assert.ok(存活秒 >= 3, `六星从受伤到死亡 ${存活秒.toFixed(2)} 秒，必须至少 3 秒`);
  const 伤害 = 房间.取出事件('a').filter(项 => 项.type === 'player:damaged');
  assert.ok(伤害.length >= 2, '应留下多次受伤记录');
  for (const 项 of 伤害) assert.ok(Number(项.payload?.damage) > 0 && Number(项.payload?.damage) <= 24, '单发伤害不得超过每秒伤害上限');
});

test('警察_六星被车撞死按分层掉落口袋现金且复活不再清零', () => {
  const { 房间, 甲 } = 建房间();
  甲.wantedLevel = 6;
  甲.wantedHeat = 100;
  甲.cash = 760;
  甲.bank = 4000;
  甲.health = 4;
  (房间 as unknown as { 死亡(id: string, 原因: 'player' | 'police'): void }).死亡('a', 'player');
  assert.equal(甲.cash, 684, '六星死亡按 10% 掉落随身现金');
  assert.equal(甲.bank, 4000, '死亡不碰 BuckMe');
  assert.equal(甲.wantedLevel, 0, '付出代价后通缉解除');
  const 罚 = 房间.取出事件('a').find(项 => 项.type === 'police:fine');
  assert.equal(罚?.payload?.现金, 76);
  assert.equal(房间.动作('a', 'respawn'), true);
  assert.equal(甲.alive, true);
  assert.equal(甲.wantedLevel, 0);
});

test('警察_六星活着时复活不清星', () => {
  const { 房间, 甲 } = 建房间();
  甲.wantedLevel = 6;
  甲.wantedHeat = 100;
  甲.alive = false;
  assert.equal(房间.动作('a', 'respawn'), true);
  assert.equal(甲.wantedLevel, 6, '复活不是六星的清场出口');
  assert.equal((房间 as unknown as { 通缉: Map<string, 通缉领域> }).通缉.get('a')!.清除('respawn', 房间.取出事件()), false);
});
