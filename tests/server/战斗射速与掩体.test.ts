import { test } from 'node:test';
import assert from 'node:assert/strict';
import { 世界房间 } from '../../server/world/世界房间.js';
import { 初始玩家存档, 从存档创建玩家, 导出玩家存档, type 领域事件 } from '../../shared/domain/玩家状态.js';
import { 武器领域 } from '../../shared/domain/武器领域.js';
import { 武器表, 射击间隔, 切换时长 } from '../../shared/domain/武器定义.js';
import { 取掩体, 掩体挡枪, 掩体表, 暴露面积比, 警力配置, 掩体高度值, 直立身高, 蹲伏身高, 按高度分档, 掩体高度阈值 } from '../../shared/domain/战斗领域.js';
import { 通缉领域 } from '../../shared/domain/通缉领域.js';
import { 计算战斗姿态, 归类持枪, 后坐力进度 } from '../../shared/domain/战斗姿态.js';

function 新玩家() {
  return 从存档创建玩家('p1', '甲', null);
}

test('射速_手枪一秒内连开只能打出两发', () => {
  const 领域 = new 武器领域();
  const 玩家 = 新玩家();
  领域.给予(玩家, 'pistol', 36);
  玩家.weapon = 'pistol';
  玩家.切换完毕At = 0;
  const 事件: 领域事件[] = [];
  const 间隔 = 射击间隔(武器表.pistol) * 1000;
  assert.equal(领域.开火(玩家, 1000, false, 事件), true);
  assert.equal(领域.开火(玩家, 1000 + 间隔 - 1, false, 事件), false);
  assert.equal(领域.开火(玩家, 1000 + 间隔, false, 事件), true);
  assert.equal(领域.开火(玩家, 1000 + 间隔 * 2, false, 事件), true);
  assert.equal(事件.filter(项 => 项.type === 'weapon:fired').length, 3);
});

test('射速_步枪按射速上限拒绝超频请求', () => {
  const 领域 = new 武器领域();
  const 玩家 = 新玩家();
  领域.给予(玩家, 'rifle', 60);
  玩家.weapon = 'rifle';
  玩家.切换完毕At = 0;
  const 事件: 领域事件[] = [];
  const 间隔 = 射击间隔(武器表.rifle) * 1000;
  assert.equal(领域.开火原因(玩家, 100, true), null);
  领域.开火(玩家, 100, true, 事件);
  assert.equal(领域.开火原因(玩家, 100 + 间隔 / 2, true), '超出射速');
  assert.equal(领域.开火原因(玩家, 100 + 间隔 + 1, true), null);
});

test('切换_切换期间不能开火也不能换弹', () => {
  const 领域 = new 武器领域();
  const 玩家 = 新玩家();
  领域.给予(玩家, 'smg', 60);
  玩家.weapons.pistol = { magazine: 6, reserve: 12 };
  const 事件: 领域事件[] = [];
  assert.equal(领域.切换(玩家, 'smg', 事件, 10_000), true);
  assert.equal(玩家.切换完毕At, 10_000 + 切换时长(武器表.smg) * 1000);
  assert.equal(领域.开火原因(玩家, 10_100, true), '切换中');
  assert.equal(领域.装填(玩家, 10_100, 事件), false);
  assert.equal(领域.开火原因(玩家, 10_000 + 切换时长(武器表.smg) * 1000 + 1, true), null);
});

test('切换_没有的武器拒绝并保持当前武器', () => {
  const 领域 = new 武器领域();
  const 玩家 = 新玩家();
  const 事件: 领域事件[] = [];
  assert.equal(领域.切换(玩家, 'rifle', 事件, 1000), false);
  assert.equal(玩家.weapon, 'fists');
  assert.deepEqual(事件, []);
});

test('重连_存档保留开火与换弹冷却', () => {
  const 领域 = new 武器领域();
  const 玩家 = 新玩家();
  领域.给予(玩家, 'pistol', 36);
  玩家.weapon = 'pistol';
  玩家.切换完毕At = 0;
  const 现在 = 1_700_000_000_000;
  assert.equal(领域.开火(玩家, 现在, false, []), true);
  玩家.reloadUntil = 现在 + 1500;
  const 存档 = 导出玩家存档(玩家);
  assert.equal(存档.战斗冷却?.上次开火, 现在);
  assert.equal(存档.战斗冷却?.换弹结束, 现在 + 1500);
  const 重连 = 从存档创建玩家('p1', '甲', 存档);
  assert.equal(重连.lastFireAt, 现在);
  assert.equal(重连.reloadUntil, 现在 + 1500);
  assert.equal(领域.开火原因(重连, 现在 + 10, false), '换弹中');
});

test('重连_冷却时间戳被清洗不能来自未来', () => {
  const 玩家 = 从存档创建玩家('p1', '甲', { ...初始玩家存档(), 战斗冷却: { 上次开火: Date.now() + 10 * 86400000, 换弹结束: -5, 切换结束: 'x' } });
  assert.ok(玩家.lastFireAt <= Date.now() + 60000);
  assert.equal(玩家.reloadUntil, 0);
  assert.equal(玩家.切换完毕At, 0);
});

test('重连_房间层冷却随存档保留', () => {
  const 房间 = new 世界房间('战斗房', () => 1_700_000_000_000);
  const 甲 = 房间.加入('a', '甲', null);
  甲.weapons.pistol = { magazine: 12, reserve: 24 };
  甲.weapon = 'pistol';
  甲.切换完毕At = 0;
  assert.equal(房间.动作('a', 'fire', false), true);
  const 存档 = 房间.存档('a');
  assert.ok(存档 && typeof 存档.战斗冷却?.上次开火 === 'number');
  房间.离开('a');
  const 重连 = 房间.加入('a', '甲', 存档);
  assert.equal(重连.lastFireAt, 甲.lastFireAt);
});

test('拒绝_没有武器或已死亡时不结算伤害', () => {
  const 房间 = new 世界房间('战斗房二', () => 1_700_000_000_000);
  const 甲 = 房间.加入('a', '甲', null);
  const 乙 = 房间.加入('b', '乙', null);
  乙.position = { x: 甲.position.x + 8, y: 0, z: 甲.position.z };
  甲.heading = Math.atan2(乙.position.x - 甲.position.x, 乙.position.z - 甲.position.z);
  assert.equal(房间.动作('a', 'combat:shoot', 'b'), false);
  assert.equal(乙.health, 100);
  甲.weapons.pistol = { magazine: 12, reserve: 12 };
  甲.weapon = 'pistol';
  甲.切换完毕At = 0;
  甲.alive = false;
  assert.equal(房间.动作('a', 'combat:shoot', 'b'), false);
  assert.equal(乙.health, 100);
});

test('掩体_贴高掩体与低掩体分别给出姿态', () => {
  const 高 = 取掩体({ x: -588, y: 0, z: -1195.5 });
  assert.equal(高?.掩体.高度, '高');
  assert.equal(高?.姿态, '贴');
  const 低 = 取掩体({ x: -577.6, y: 0, z: -1212 });
  assert.equal(低?.掩体.高度, '低');
  assert.equal(低?.姿态, '蹲');
  assert.equal(取掩体({ x: 0, y: 0, z: 0 }), null);
});

test('掩体_高掩体挡下平射_低掩体挡不住站姿', () => {
  const 高掩体 = 掩体表[0];
  const 开火者 = { x: 高掩体.x - 12, y: 0, z: 高掩体.z };
  const 目标 = { x: 高掩体.x + 8, y: 0, z: 高掩体.z };
  const 高挡 = 掩体挡枪({ 开火者, 目标, 开火者蹲伏: false, 目标蹲伏: false, 掩体集: [高掩体] });
  assert.equal(高挡?.id, 高掩体.id);
  const 低掩体 = 掩体表[1];
  const 低开火者 = { x: 低掩体.x, y: 0, z: 低掩体.z - 10 };
  const 低目标 = { x: 低掩体.x, y: 0, z: 低掩体.z + 8 };
  const 低挡站姿 = 掩体挡枪({ 开火者: 低开火者, 目标: 低目标, 开火者蹲伏: false, 目标蹲伏: false, 掩体集: [低掩体] });
  assert.equal(低挡站姿, null);
  const 低挡蹲姿 = 掩体挡枪({ 开火者: 低开火者, 目标: 低目标, 开火者蹲伏: true, 目标蹲伏: true, 掩体集: [低掩体] });
  assert.equal(低挡蹲姿?.id, 低掩体.id);
});

test('掩体_掩体外连线不被遮挡', () => {
  const 掩体 = 掩体表[0];
  const 挡 = 掩体挡枪({ 开火者: { x: 掩体.x + 20, y: 0, z: 掩体.z + 20 }, 目标: { x: 掩体.x + 30, y: 0, z: 掩体.z + 20 }, 开火者蹲伏: false, 目标蹲伏: false, 掩体集: [掩体] });
  assert.equal(挡, null);
});

test('掩体_按高矮分档合上实测阈值_低掩体一点四米_高掩体两米', () => {
  assert.equal(按高度分档(1), '低');
  assert.equal(按高度分档(掩体高度阈值.低掩体上限 - 0.01), '低');
  assert.equal(按高度分档(掩体高度阈值.低掩体上限), '高');
  assert.equal(按高度分档(掩体高度阈值.高掩体下限 + 0.1), '高');
  assert.equal(按高度分档(0.2), null);
  assert.equal(按高度分档(Number.NaN), null);
  assert.equal(掩体高度值.低, 掩体高度阈值.低掩体上限);
  assert.ok(掩体高度值.高 >= 掩体高度阈值.高掩体下限);
});

test('通缉_警力梯度对齐 GTA V 一手资料的四档下限', () => {
  assert.deepEqual(警力配置(1), { 步行警员: 2, 巡逻车: 2, 空中单位: 0, 拦截点: 0 });
  assert.deepEqual(警力配置(2), { 步行警员: 3, 巡逻车: 3, 空中单位: 0, 拦截点: 0 });
  assert.deepEqual(警力配置(3), { 步行警员: 4, 巡逻车: 4, 空中单位: 1, 拦截点: 1 });
  assert.deepEqual(警力配置(4), { 步行警员: 5, 巡逻车: 5, 空中单位: 2, 拦截点: 2 });
  assert.ok(警力配置(5).空中单位 >= 2);
  assert.ok(警力配置(6).步行警员 > 警力配置(5).步行警员);
});

test('掩体_蹲伏暴露面积明显小于站姿', () => {
  assert.equal(暴露面积比(false), 1);
  assert.ok(暴露面积比(true) < 0.6);
  assert.ok(掩体高度值.高 > 直立身高);
  assert.ok(掩体高度值.低 < 直立身高);
  assert.ok(蹲伏身高 < 直立身高);
});

test('掩体_房间层掩体状态与开火被挡', () => {
  const 房间 = new 世界房间('战斗房三', () => 1_700_000_000_000);
  const 甲 = 房间.加入('a', '甲', null);
  const 乙 = 房间.加入('b', '乙', null);
  const 掩体 = 掩体表[0];
  乙.position = { x: 掩体.x + 4, y: 0, z: 掩体.z };
  甲.position = { x: 掩体.x - 10, y: 0, z: 掩体.z };
  甲.heading = Math.atan2(乙.position.x - 甲.position.x, 乙.position.z - 甲.position.z);
  甲.weapons.pistol = { magazine: 12, reserve: 12 };
  甲.weapon = 'pistol';
  甲.切换完毕At = 0;
  assert.equal(房间.动作('a', 'combat:shoot', 'b'), false);
  assert.equal(乙.health, 100);
  const 事件 = 房间.取出事件('a').filter(项 => 项.type === 'combat:blocked');
  assert.equal(事件.length, 1);
  assert.equal(事件[0]?.payload?.coverId, 掩体.id);
});

test('掩体_玩家靠掩体时快照带姿态与掩体', () => {
  const 房间 = new 世界房间('战斗房四', () => 1_700_000_000_000);
  const 甲 = 房间.加入('a', '甲', null);
  甲.position = { x: -588, y: 0, z: -1195.5 };
  const 自己 = 房间.快照('a').self as { 姿态?: { 掩体?: { 高度?: string } | null; 蹲伏?: boolean } };
  assert.equal(自己.姿态?.掩体?.高度, '高');
});

test('通缉_警力配置每档递增且有上下限', () => {
  const 一星 = 警力配置(1);
  const 三星 = 警力配置(3);
  const 六星 = 警力配置(6);
  assert.ok(三星.巡逻车 > 一星.巡逻车);
  assert.ok(六星.空中单位 >= 1);
  assert.ok(六星.拦截点 > 三星.拦截点);
  assert.equal(警力配置(0).步行警员, 0);
  assert.deepEqual(警力配置(9), 警力配置(6));
  assert.deepEqual(警力配置(-3), 警力配置(0));
});

test('通缉_六星热区不衰减且只有清场技巧能解除', () => {
  const 玩家 = 新玩家();
  const 通缉 = new 通缉领域(玩家);
  const 事件: 领域事件[] = [];
  for (let 次 = 0; 次 < 6; 次++) 通缉.犯罪('explosion', { x: 0, y: 0, z: 0 }, true, 事件);
  assert.equal(玩家.wantedLevel, 6);
  for (let 秒 = 0; 秒 < 400; 秒++) {
    for (let 次 = 0; 次 < 20; 次++) 通缉.推进(0.05, { x: 500, y: 0, z: 500 }, false, 事件);
  }
  assert.equal(玩家.wantedLevel, 6);
  assert.equal(通缉.清除('evaded', 事件), false);
  assert.equal(玩家.wantedLevel, 6);
  assert.equal(通缉.清除('respawn', 事件), false, '六星不能靠复活清零');
  assert.equal(玩家.wantedLevel, 6);
  assert.equal(通缉.清除('死亡', 事件), true);
  assert.equal(玩家.wantedLevel, 0);
});

test('通缉_房间层升星广播警力档位与拦截点', () => {
  const 房间 = new 世界房间('战斗房五', () => 1_700_000_000_000);
  const 甲 = 房间.加入('a', '甲', null);
  const 通缉 = (房间 as unknown as { 通缉: Map<string, 通缉领域> }).通缉.get('a')!;
  for (let 次 = 0; 次 < 3; 次++) 通缉.犯罪('explosion', 甲.position, true, 房间.取出事件());
  房间.推进(0.05);
  const 全部事件 = 房间.取出事件();
  const 档位 = 全部事件.filter(项 => 项.type === 'police:tier');
  const 拦截点 = 全部事件.filter(项 => 项.type === 'police:roadblock');
  assert.ok(档位.length >= 1);
  assert.ok(拦截点.length >= 1);
  assert.equal(房间.警力状态('a')?.拦截点, 警力配置(甲.wantedLevel).拦截点);
});

test('姿态_持枪类型归类覆盖全部武器', () => {
  assert.equal(归类持枪('fists'), '无');
  assert.equal(归类持枪('pistol'), '手枪');
  assert.equal(归类持枪('smg'), '手枪');
  assert.equal(归类持枪('shotgun'), '霰弹枪');
  assert.equal(归类持枪('rifle'), '步枪');
  assert.equal(归类持枪('sniper'), '步枪');
  assert.equal(归类持枪('grenade'), '无');
  assert.equal(归类持枪(undefined), '无');
});

test('姿态_后坐力随时间回落且被夹在 0..1', () => {
  assert.equal(后坐力进度(0, 'pistol'), 1);
  assert.equal(后坐力进度(10000, 'pistol'), 0);
  assert.ok(后坐力进度(50, 'pistol') > 0 && 后坐力进度(50, 'pistol') < 1);
  assert.equal(后坐力进度(-5, 'pistol'), 0);
});

test('姿态_契约字段齐全且类型正确', () => {
  const 姿态 = 计算战斗姿态({
    快照: { self: { weapon: 'pistol', 姿态: { 瞄准: true, 蹲伏: false, 掩体: { 高度: '高' } }, weapons: { pistol: { magazine: 12 } } } },
    现在: 1000,
    上次开火: 950,
    换弹到: 1200,
    开枪中: true,
    仰角: 0.4
  });
  assert.deepEqual(Object.keys(姿态).sort(), ['掩体高度类型', '在掩体', '正在开枪', '正在换弹', '正在瞄准', '当前武器后坐力进度', '持枪类型', '瞄准俯仰角'].sort());
  assert.equal(姿态.正在瞄准, true);
  assert.equal(姿态.正在开枪, true);
  assert.equal(姿态.正在换弹, true);
  assert.equal(姿态.在掩体, true);
  assert.equal(姿态.掩体高度类型, '高');
  assert.equal(姿态.持枪类型, '手枪');
  assert.equal(姿态.瞄准俯仰角, 0.4);
  assert.ok(姿态.当前武器后坐力进度 >= 0 && 姿态.当前武器后坐力进度 <= 1);
});

test('姿态_俯仰角越界被夹紧_无掩体时高度为无', () => {
  const 姿态 = 计算战斗姿态({ 快照: { self: { weapon: 'fists' } }, 现在: 0, 上次开火: -Infinity, 换弹到: 0, 开枪中: false, 仰角: 9 });
  assert.equal(姿态.瞄准俯仰角, 1);
  assert.equal(姿态.掩体高度类型, '无');
  assert.equal(姿态.在掩体, false);
  assert.equal(姿态.持枪类型, '无');
});

test('警察_步行警员数量随星级增加', () => {
  const 房间 = new 世界房间('战斗房六', () => 1_700_000_000_000);
  const 甲 = 房间.加入('a', '甲', null);
  const 通缉 = (房间 as unknown as { 通缉: Map<string, 通缉领域> }).通缉.get('a')!;
  通缉.犯罪('explosion', 甲.position, true, 房间.取出事件());
  房间.推进(0.05);
  const 低星 = (房间 as unknown as { 增援等级: Map<string, number> }).增援等级.get('a') ?? 0;
  for (let 次 = 0; 次 < 4; 次++) 通缉.犯罪('explosion', 甲.position, true, 房间.取出事件());
  房间.推进(0.05);
  const 高星 = (房间 as unknown as { 增援等级: Map<string, number> }).增援等级.get('a') ?? 0;
  assert.equal(甲.wantedLevel, 6);
  assert.ok(高星 > 低星);
  assert.equal(高星, 警力配置(6).步行警员);
});

test('警察_档位事件带巡逻车与空中单位', () => {
  const 房间 = new 世界房间('战斗房七', () => 1_700_000_000_000);
  const 甲 = 房间.加入('a', '甲', null);
  const 通缉 = (房间 as unknown as { 通缉: Map<string, 通缉领域> }).通缉.get('a')!;
  for (let 次 = 0; 次 < 5; 次++) 通缉.犯罪('explosion', 甲.position, true, 房间.取出事件());
  房间.推进(0.05);
  const 档位 = 房间.取出事件().filter(项 => 项.type === 'police:tier').at(-1);
  assert.equal(档位?.payload?.巡逻车, 警力配置(6).巡逻车);
  assert.equal(档位?.payload?.空中单位, 警力配置(6).空中单位);
});

test('切换_事件带切换毫秒供客户端做时序', () => {
  const 领域 = new 武器领域();
  const 玩家 = 新玩家();
  领域.给予(玩家, 'rifle', 30);
  const 事件: 领域事件[] = [];
  assert.equal(领域.切换(玩家, 'rifle', 事件, 1000), true);
  const 装备事件 = 事件.find(项 => 项.type === 'weapon:equipped');
  assert.equal(装备事件?.payload?.切换毫秒, Math.round(切换时长(武器表.rifle) * 1000));
});

test('掩体_起点落在掩体内不判定遮挡', () => {
  const 掩体 = 掩体表[0];
  const 挡 = 掩体挡枪({ 开火者: { x: 掩体.x, y: 0, z: 掩体.z }, 目标: { x: 掩体.x + 12, y: 0, z: 掩体.z }, 开火者蹲伏: false, 目标蹲伏: false, 掩体集: [掩体] });
  assert.equal(挡, null);
});

test('掩体_蹲姿开火打高掩体后目标依然被挡', () => {
  const 掩体 = 掩体表[0];
  const 挡 = 掩体挡枪({ 开火者: { x: 掩体.x - 10, y: 0, z: 掩体.z }, 目标: { x: 掩体.x + 10, y: 0, z: 掩体.z }, 开火者蹲伏: true, 目标蹲伏: true, 掩体集: [掩体] });
  assert.equal(挡?.id, 掩体.id);
});

test('通缉_降星清空搜索中心并保留状态', () => {
  const 玩家 = 新玩家();
  const 通缉 = new 通缉领域(玩家);
  const 事件: 领域事件[] = [];
  通缉.犯罪('explosion', { x: 3, y: 0, z: 4 }, true, 事件);
  通缉.犯罪('explosion', { x: 3, y: 0, z: 4 }, true, 事件);
  assert.equal(玩家.wantedLevel, 3);
  for (let 次 = 0; 次 < 600; 次++) 通缉.推进(0.05, { x: 900, y: 0, z: 900 }, false, 事件);
  assert.ok(玩家.wantedLevel < 3 && 玩家.wantedLevel >= 1);
  assert.equal(通缉.state === 'none', false);
});

test('通缉_从零星靠合法犯罪逐档升到六星没有断层', () => {
  const 玩家 = 新玩家();
  const 通缉 = new 通缉领域(玩家);
  const 事件: 领域事件[] = [];
  const 到达: number[] = [];
  for (let 次 = 0; 次 < 12 && 玩家.wantedLevel < 6; 次++) {
    通缉.犯罪('kill_ped', { x: 0, y: 0, z: 0 }, true, 事件);
    到达.push(玩家.wantedLevel);
  }
  assert.deepEqual(到达, [1, 2, 3, 4, 5, 6]);
});

test('通缉_每一种犯罪升星步长都不超过一星', () => {
  const 玩家 = 新玩家();
  const 通缉 = new 通缉领域(玩家);
  const 事件: 领域事件[] = [];
  const 类型表 = ['shot_fired', 'kill_ped', 'kill_cop', 'carjack', 'steal_police_vehicle', 'rob_ped', 'rob_store', 'hit_cop_vehicle', 'hit_cop', 'explosion', 'attack_helicopter', 'kill_swat', 'jewelry_robbery', 'bank_robbery', 'vault_robbery'] as const;
  for (const 类型 of 类型表) {
    玩家.wantedLevel = 2;
    const 前 = 玩家.wantedLevel;
    通缉.犯罪(类型, { x: 0, y: 0, z: 0 }, true, 事件);
    assert.ok(玩家.wantedLevel - 前 <= 1, `${类型} 一次升了 ${玩家.wantedLevel - 前} 星`);
  }
});

test('通缉_抢劫与爆炸这类重罪仍能一次跳两档起步', () => {
  const 玩家 = 新玩家();
  const 通缉 = new 通缉领域(玩家);
  const 事件: 领域事件[] = [];
  通缉.犯罪('vault_robbery', { x: 0, y: 0, z: 0 }, true, 事件);
  assert.equal(玩家.wantedLevel, 4);
  玩家.wantedLevel = 0;
  通缉.犯罪('explosion', { x: 0, y: 0, z: 0 }, true, 事件);
  assert.equal(玩家.wantedLevel, 2);
});

test('警察_可被击伤击倒且击倒后增援补人', () => {
  let 现在 = 1_700_000_000_000;
  const 房间 = new 世界房间('战斗房八', () => 现在);
  const 甲 = 房间.加入('a', '甲', null);
  甲.weapon = 'pistol';
  甲.weapons.pistol = { magazine: 200, reserve: 200 };
  甲.wantedLevel = 2;
  房间.推进(0.05);
  const 警组 = (房间 as unknown as { 警察: Map<string, Map<number, { 生命: number; position: { x: number; y: number; z: number } }>> }).警察.get('a');
  assert.ok(警组 && 警组.size >= 2);
  const 目标 = [...警组.values()][0];
  目标.position = { x: 甲.position.x + 5, y: 0, z: 甲.position.z };
  甲.heading = Math.atan2(目标.position.x - 甲.position.x, 目标.position.z - 甲.position.z);
  const 前星级 = 甲.wantedLevel;
  let 击杀 = 0;
  for (let 次 = 0; 次 < 60 && 击杀 === 0; 次++) {
    现在 += 200;
    const 命中 = 房间.射击('a');
    if (!命中) continue;
    if (!(房间 as unknown as { 警察: Map<string, Map<number, unknown>> }).警察.get('a')?.has(0)) 击杀 += 1;
  }
  assert.equal(击杀, 1);
  assert.ok(甲.wantedLevel > 前星级);
  assert.ok(甲.crimeRecord.kill_cop >= 1);
  const 倒下事件 = 房间.取出事件('a').filter(项 => 项.type === 'police:down');
  assert.equal(倒下事件.length, 1);
  const 补人前 = (房间 as unknown as { 警察: Map<string, Map<number, unknown>> }).警察.get('a')!.size;
  房间.推进(0.05);
  const 补人后 = (房间 as unknown as { 警察: Map<string, Map<number, unknown>> }).警察.get('a')!.size;
  assert.ok(补人后 >= 补人前);
});

test('警察_不在射界内的警员打不到', () => {
  const 房间 = new 世界房间('战斗房九', () => 1_700_000_000_000);
  const 甲 = 房间.加入('a', '甲', null);
  甲.weapon = 'pistol';
  甲.weapons.pistol = { magazine: 50, reserve: 50 };
  甲.wantedLevel = 1;
  房间.推进(0.05);
  const 警组 = (房间 as unknown as { 警察: Map<string, Map<number, { position: { x: number; y: number; z: number } }>> }).警察.get('a');
  assert.ok(警组 && 警组.size >= 1);
  for (const 警 of 警组.values()) 警.position = { x: 甲.position.x - 40, y: 0, z: 甲.position.z - 40 };
  甲.heading = 0;
  assert.equal(房间.射击('a'), false);
});

test('警察_快照下发附近警察坐标且只含半径内且数量受限', () => {
  const 房间 = new 世界房间('战斗房十', () => 1_700_000_000_000);
  const 甲 = 房间.加入('a', '甲', null);
  甲.wantedLevel = 6;
  房间.推进(0.05);
  const 自己 = 房间.快照('a').self as { 附近警察?: Array<{ x: number; z: number; 类型: string }> };
  const 列表 = 自己.附近警察 ?? [];
  assert.ok(列表.length > 0);
  assert.ok(列表.length <= 12);
  for (const 项 of 列表) {
    assert.ok(Number.isFinite(项.x) && Number.isFinite(项.z));
    assert.ok(['步行', '拦截点'].includes(项.类型));
    assert.ok(Math.hypot(项.x - 甲.position.x, 项.z - 甲.position.z) <= 160.5);
  }
  const 六星数量 = 列表.filter(项 => 项.类型 === '步行').length;
  assert.ok(六星数量 >= 4 && 六星数量 <= 12);
});

test('警察_零星级时不下发附近警察', () => {
  const 房间 = new 世界房间('战斗房十一', () => 1_700_000_000_000);
  房间.加入('a', '甲', null);
  const 自己 = 房间.快照('a').self as { 附近警察?: unknown[] };
  assert.deepEqual(自己.附近警察 ?? [], []);
});
