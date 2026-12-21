import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  新建近战状态, 推进近战, 起手近战, 判定命中, 开始格挡, 起手闪避, 起手擒拿, 挣脱擒拿, 可处决, 起手处决,
  环境处决, 在扇形内, 距离与朝向, 闪避单位向量, 轻击段表, 重击定义, 近战基础表, 兵器参数, 闪避参数, 处决参数,
  擒拿参数, 体力输出系数, 体力输出参数, 是近战招式 as 是近战招式领域
} from '../../shared/domain/近战领域.js';
import { 近战招式表, 是近战招式 } from '../../shared/domain/武器定义.js';
import { 世界房间 } from '../../server/world/世界房间.js';

function 快照近战(房间: 世界房间, id: string): Record<string, unknown> {
  return ((房间.快照(id).self as unknown as Record<string, unknown>)?.近战 ?? {}) as Record<string, unknown>;
}

function 推进编排(房间: 世界房间, 毫秒: number): void {
  const 次数 = Math.max(1, Math.ceil(毫秒 / 50));
  for (let 序 = 0; 序 < 次数; 序 += 1) 房间.推进(0.05);
}

function 命中输入(覆盖: Partial<Parameters<typeof 判定命中>[0]> = {}): Parameters<typeof 判定命中>[0] {
  return {
    现在: 1000,
    攻击者位置: { x: 0, z: 0 },
    攻击者朝向: 0,
    目标位置: { x: 0, z: 1.2 },
    距离上限米: 近战基础表.轻击.距离米,
    半角弧度: 近战基础表.轻击.半角弧度,
    伤害: 轻击段表[0].伤害,
    硬直毫秒: 轻击段表[0].硬直毫秒,
    击退米: 轻击段表[0].击退米,
    破防: false,
    击倒: false,
    目标状态: 新建近战状态(),
    目标持械格挡: false,
    目标体力: 100,
    强制命中: false,
    ...覆盖
  };
}

test('近战表_轻击伤害与冷却回落到武器定义且保持旧语义', () => {
  assert.equal(近战招式表.轻击.伤害, 15);
  assert.equal(近战招式表.重击.伤害, 27);
  assert.equal(近战招式表.轻击.冷却毫秒, 600);
  assert.equal(近战招式表.重击.冷却毫秒, 1000);
  assert.equal(近战招式表.轻击.距离米, 1.8);
  assert.equal(近战招式表.重击.距离米, 1.9);
  assert.equal(是近战招式('轻击'), true);
  assert.equal(是近战招式('格挡'), false);
  assert.equal(是近战招式领域('重击'), true);
});

test('近战起手_轻击一段伤害十五且写入冷却窗口', () => {
  const 结果 = 起手近战(新建近战状态(), { 现在: 1000, 体力: 100, 持械: false, 招式: '轻击' });
  assert.equal(结果.通过, true);
  if (!结果.通过) return;
  assert.equal(结果.段, 1);
  assert.equal(结果.伤害, 15);
  assert.equal(结果.冷却毫秒, 600);
  assert.equal(结果.状态.出招冷却到, 1600);
  assert.equal(结果.状态.连段段数, 1);
});

test('近战连段_三段递增且第三段击倒', () => {
  let 状态 = 新建近战状态();
  const 一段 = 起手近战(状态, { 现在: 0, 体力: 100, 持械: false, 招式: '轻击' });
  assert.equal(一段.通过, true);
  if (!一段.通过) return;
  状态 = 一段.状态;
  const 二段 = 起手近战(状态, { 现在: 700, 体力: 100, 持械: false, 招式: '轻击' });
  assert.equal(二段.通过, true);
  if (!二段.通过) return;
  assert.equal(二段.段, 2);
  assert.ok(二段.伤害 > 一段.伤害);
  assert.equal(二段.击倒, false);
  状态 = 二段.状态;
  const 三段 = 起手近战(状态, { 现在: 1400, 体力: 100, 持械: false, 招式: '轻击' });
  assert.equal(三段.通过, true);
  if (!三段.通过) return;
  assert.equal(三段.段, 3);
  assert.ok(三段.伤害 > 二段.伤害);
  assert.equal(三段.击倒, true);
});

test('近战连段_超过连段窗口回到第一段', () => {
  const 一段 = 起手近战(新建近战状态(), { 现在: 0, 体力: 100, 持械: false, 招式: '轻击' });
  assert.equal(一段.通过, true);
  if (!一段.通过) return;
  const 晚了 = 起手近战(一段.状态, { 现在: 1600, 体力: 100, 持械: false, 招式: '轻击' });
  assert.equal(晚了.通过, true);
  if (!晚了.通过) return;
  assert.equal(晚了.段, 1);
});

test('近战起手_冷却内拒绝并给出窗口过期码', () => {
  const 一段 = 起手近战(新建近战状态(), { 现在: 0, 体力: 100, 持械: false, 招式: '轻击' });
  assert.equal(一段.通过, true);
  if (!一段.通过) return;
  const 抢拍 = 起手近战(一段.状态, { 现在: 300, 体力: 100, 持械: false, 招式: '轻击' });
  assert.equal(抢拍.通过, false);
  if (抢拍.通过) return;
  assert.equal(抢拍.码, '窗口过期');
});

test('近战起手_持械与硬直与体力不足都被拒绝', () => {
  const 持械 = 起手近战(新建近战状态(), { 现在: 0, 体力: 100, 持械: true, 招式: '轻击' });
  assert.equal(持械.通过, false);
  if (!持械.通过) assert.equal(持械.码, '无武器');
  const 硬直 = 起手近战({ ...新建近战状态(), 阶段: '硬直', 阶段到: 900 }, { 现在: 0, 体力: 100, 持械: false, 招式: '轻击' });
  assert.equal(硬直.通过, false);
  if (!硬直.通过) assert.equal(硬直.码, '硬直中');
  const 乏力 = 起手近战(新建近战状态(), { 现在: 0, 体力: 5, 持械: false, 招式: '重击' });
  assert.equal(乏力.通过, false);
  if (!乏力.通过) assert.equal(乏力.码, '体力不足');
  const 非法 = 起手近战(新建近战状态(), { 现在: 0, 体力: 100, 持械: false, 招式: '飞踢' });
  assert.equal(非法.通过, false);
  if (!非法.通过) assert.equal(非法.码, '非有限输入');
});

test('体力输出系数_满体力一_线性降到零点六_负值与超上限夹取_单调不增', () => {
  assert.equal(体力输出参数.体力上限, 100);
  assert.equal(体力输出参数.最低系数, 0.6);
  assert.equal(体力输出系数(体力输出参数.体力上限), 1);
  assert.equal(体力输出系数(体力输出参数.体力上限 + 50), 1, '超上限夹取为满系数');
  assert.equal(体力输出系数(0), 体力输出参数.最低系数, '体力耗尽走最低系数');
  assert.equal(体力输出系数(-30), 体力输出参数.最低系数, '负值夹取到耗尽');
  assert.equal(体力输出系数(Number.NaN), 体力输出参数.最低系数);
  assert.ok(Math.abs(体力输出系数(50) - 0.8) < 1e-12, '半体力应为八成输出');
  let 上次 = Number.NEGATIVE_INFINITY;
  for (let 体力 = 0; 体力 <= 体力输出参数.体力上限; 体力 += 5) {
    const 系数 = 体力输出系数(体力);
    assert.ok(系数 >= 上次 - 1e-12, '体力上升时输出系数不得下降');
    assert.ok(系数 >= 体力输出参数.最低系数 - 1e-12 && 系数 <= 1 + 1e-12, '系数越界');
    上次 = 系数;
  }
  let 倒上次 = Number.POSITIVE_INFINITY;
  for (let 体力 = 体力输出参数.体力上限; 体力 >= 0; 体力 -= 5) {
    const 系数 = 体力输出系数(体力);
    assert.ok(系数 <= 倒上次 + 1e-12, '体力下降时输出系数不得上升');
    倒上次 = 系数;
  }
});

test('近战判定_扇形外落空且命中时扣除目标血量', () => {
  const 空 = 判定命中(命中输入({ 目标位置: { x: 0, z: 4 } }));
  assert.equal(空.结果, '落空');
  assert.equal(空.伤害, 0);
  const 命中 = 判定命中(命中输入());
  assert.equal(命中.结果, '命中');
  assert.equal(命中.伤害, 15);
  assert.equal(命中.目标状态.阶段, '硬直');
  assert.equal(命中.硬直毫秒, 轻击段表[0].硬直毫秒);
});

test('近战判定_扇形边界按半角与碰撞半径判定', () => {
  assert.equal(在扇形内(1.2, Math.cos(0.2), 1.8, Math.PI / 3), true);
  assert.equal(在扇形内(1.2, Math.cos(Math.PI / 2), 1.8, Math.PI / 4), false);
  assert.equal(在扇形内(3.2, 1, 1.8, Math.PI / 2), false);
  const 相对 = 距离与朝向({ x: 0, z: 0 }, Math.PI / 2, { x: 2, z: 0 });
  assert.ok(Math.abs(相对.距离米 - 2) < 1e-9);
  assert.ok(Math.abs(相对.朝向余弦 - 1) < 1e-9);
});

test('格挡_持械减伤高于空手且重击破防', () => {
  const 格挡态 = 开始格挡(新建近战状态(), 0);
  assert.equal(typeof 格挡态, 'object');
  if (typeof 格挡态 === 'string') return;
  const 持械 = 判定命中(命中输入({ 现在: 400, 目标状态: 格挡态, 目标持械格挡: true }));
  assert.equal(持械.结果, '格挡');
  const 空手 = 判定命中(命中输入({ 现在: 400, 目标状态: 格挡态, 目标持械格挡: false }));
  assert.equal(空手.结果, '格挡');
  assert.ok(空手.伤害 > 持械.伤害);
  const 破防 = 判定命中(命中输入({ 现在: 400, 目标状态: 格挡态, 目标持械格挡: true, 伤害: 重击定义.伤害, 破防: true }));
  assert.equal(破防.结果, '命中');
  assert.equal(破防.伤害, 重击定义.伤害);
});

test('完美格挡_一百八十毫秒内零伤害并给对方硬直与反击窗口', () => {
  const 格挡态 = 开始格挡(新建近战状态(), 1000);
  if (typeof 格挡态 === 'string') return;
  const 完美 = 判定命中(命中输入({ 现在: 1000 + 兵器参数.完美格挡窗口毫秒 - 20, 目标状态: 格挡态 }));
  assert.equal(完美.结果, '完美格挡');
  assert.equal(完美.伤害, 0);
  assert.equal(完美.攻击者硬直毫秒, 兵器参数.完美格挡硬直毫秒);
  assert.ok(完美.目标状态.反击到 > 1000);
  const 反击 = 起手近战({ ...完美.目标状态 }, { 现在: 1300, 体力: 100, 持械: false, 招式: '轻击' });
  assert.equal(反击.通过, true);
  if (反击.通过) {
    assert.equal(反击.反击, true);
    assert.equal(反击.破防, true);
    assert.ok(反击.伤害 > 轻击段表[0].伤害);
    assert.equal(反击.段, 1);
  }
  const 迟到 = 判定命中(命中输入({ 现在: 1000 + 兵器参数.完美格挡窗口毫秒 + 40, 目标状态: 格挡态 }));
  assert.equal(迟到.结果, '格挡');
  assert.ok(迟到.伤害 > 0);
});

test('闪避_无敌帧内免伤且帧外照常受伤', () => {
  const 闪避 = 起手闪避(新建近战状态(), { 现在: 0, 体力: 100, 方向: '侧' });
  assert.equal(闪避.通过, false);
  if (!闪避.通过) assert.equal(闪避.码, '非有限输入');
  const 合法 = 起手闪避(新建近战状态(), { 现在: 0, 体力: 100, 方向: '后' });
  assert.equal(合法.通过, true);
  if (!合法.通过) return;
  assert.equal(合法.状态.无敌到, 闪避参数.无敌毫秒);
  const 无敌内 = 判定命中(命中输入({ 现在: 闪避参数.无敌毫秒 - 30, 目标状态: 合法.状态 }));
  assert.equal(无敌内.结果, '闪避');
  assert.equal(无敌内.伤害, 0);
  const 无敌后 = 判定命中(命中输入({ 现在: 闪避参数.无敌毫秒 + 30, 目标状态: 合法.状态 }));
  assert.equal(无敌后.结果, '命中');
  assert.ok(无敌后.伤害 > 0);
  const 乏力 = 起手闪避(新建近战状态(), { 现在: 0, 体力: 3, 方向: '前' });
  assert.equal(乏力.通过, false);
  if (!乏力.通过) assert.equal(乏力.码, '体力不足');
  const 位移 = 闪避单位向量(0, '后');
  assert.ok(Math.abs(位移.x) < 1e-9);
  assert.ok(Math.abs(位移.z + 1) < 1e-9);
});

test('擒拿_需要距离与朝向且背后抓住直接锁喉', () => {
  const 正面 = 起手擒拿(新建近战状态(), { 现在: 0, 体力: 100, 距离米: 1.0, 朝向余弦: 0.9 });
  assert.equal(正面.通过, true);
  if (正面.通过) assert.equal(正面.锁喉, false);
  const 背后 = 起手擒拿(新建近战状态(), { 现在: 0, 体力: 100, 距离米: 1.0, 朝向余弦: -0.9 });
  assert.equal(背后.通过, true);
  if (背后.通过) assert.equal(背后.锁喉, true);
  const 太远 = 起手擒拿(新建近战状态(), { 现在: 0, 体力: 100, 距离米: 擒拿参数.距离米 + 0.5, 朝向余弦: 0.9 });
  assert.equal(太远.通过, false);
  if (!太远.通过) assert.equal(太远.码, '距离不符');
  const 侧面 = 起手擒拿(新建近战状态(), { 现在: 0, 体力: 100, 距离米: 1.0, 朝向余弦: 0 });
  assert.equal(侧面.通过, false);
  if (!侧面.通过) assert.equal(侧面.码, '角度不符');
});

test('擒拿_挣脱按体力判定且成功后解除束缚', () => {
  const 被擒 = { ...新建近战状态(), 阶段: '被擒' as const, 被擒住: true };
  const 力量足 = 挣脱擒拿(被擒, { 现在: 100, 体力: 100 });
  assert.equal(力量足.成功, true);
  assert.equal(力量足.状态.阶段, '待机');
  const 力量不足 = 挣脱擒拿(被擒, { 现在: 100, 体力: 擒拿参数.挣脱体力 - 5 });
  assert.equal(力量不足.成功, false);
  assert.equal(力量不足.码, '体力不足');
});

test('处决_只对倒地或被擒目标生效', () => {
  const 站立 = 新建近战状态();
  assert.equal(可处决(站立, 1000, false), false);
  const 倒地 = { ...新建近战状态(), 倒地到: 4000, 阶段: '倒地' as const };
  assert.equal(可处决(倒地, 1000, false), true);
  assert.equal(可处决(新建近战状态(), 1000, true), true);
  const 拒绝 = 起手处决(新建近战状态(), { 现在: 0, 体力: 100, 距离米: 1, 目标可处决: false });
  assert.equal(拒绝.通过, false);
  if (!拒绝.通过) assert.equal(拒绝.码, '不可处决');
  const 通过 = 起手处决(新建近战状态(), { 现在: 0, 体力: 100, 距离米: 处决参数.距离米, 目标可处决: true });
  assert.equal(通过.通过, true);
  if (通过.通过) assert.equal(通过.硬直毫秒, 处决参数.硬直毫秒);
});

test('环境处决_按场景提示类型与距离给出处决方式', () => {
  assert.equal(环境处决({ 类型: '栏杆', 距离米: 1.2 }), '翻越栏杆');
  assert.equal(环境处决({ 类型: '车窗', 距离米: 0.9 }), '拖出车窗');
  assert.equal(环境处决({ 类型: '墙', 距离米: 处决参数.环境距离米 + 0.4 }), null);
  assert.equal(环境处决({ 类型: '树', 距离米: 1 }), null);
  assert.equal(环境处决(null), null);
});

test('状态推进_倒地与出招到期自动回到待机', () => {
  const 倒地 = { ...新建近战状态(), 阶段: '倒地' as const, 阶段到: 900, 倒地到: 900 };
  assert.equal(推进近战(倒地, 1000).阶段, '待机');
  const 挥招 = { ...新建近战状态(), 阶段: '挥招' as const, 阶段到: 900 };
  assert.equal(推进近战(挥招, 1000).阶段, '待机');
  const 被擒 = { ...新建近战状态(), 阶段: '被擒' as const, 阶段到: 900 };
  assert.equal(推进近战(被擒, 899).阶段, '被擒', '被抓期间阶段必须保持');
  assert.equal(推进近战(被擒, 900).阶段, '待机', '被抓到点必须自动解除，不许永久卡在锁喉');
});

test('服务端_非法近战输入被拒绝且返回明确码', () => {
  let 现在 = 1_700_000_000_000;
  const 房间 = new 世界房间('近战领域房一', () => 现在);
  const 甲 = 房间.加入('a', '甲', null);
  const 乙 = 房间.加入('b', '乙', null);
  甲.position = { x: 0, y: 0, z: 0 };
  甲.heading = 0;
  乙.position = { x: 0, y: 0, z: 1.2 };
  assert.equal(房间.动作('a', 'combat:melee', '轻击'), true);
  assert.equal(房间.动作('a', 'combat:melee', '轻击'), false);
  assert.equal(房间.近战拒绝('a'), '窗口过期');
  现在 += 700;
  甲.weapons.pistol = { magazine: 12, reserve: 12 };
  甲.weapon = 'pistol';
  assert.equal(房间.动作('a', 'combat:melee', '轻击'), false);
  assert.equal(房间.近战拒绝('a'), '无武器');
  甲.weapon = 'fists';
  甲.体力 = 0;
  现在 += 700;
  assert.equal(房间.动作('a', 'combat:melee', '重击'), false);
  assert.equal(房间.近战拒绝('a'), '体力不足');
  甲.体力 = 100;
  assert.equal(房间.动作('a', 'combat:dodge', '飞扑'), false);
  assert.equal(房间.近战拒绝('a'), '非有限输入');
  const 状态 = 房间.近战状态('a');
  状态.阶段 = '硬直';
  状态.阶段到 = 现在 + 500;
  assert.equal(房间.动作('a', 'combat:melee', '轻击'), false);
  assert.equal(房间.近战拒绝('a'), '硬直中');
});

test('服务端_三段连击第三段击倒并广播倒地事件', () => {
  let 现在 = 1_700_000_100_000;
  const 房间 = new 世界房间('近战领域房二', () => 现在);
  const 甲 = 房间.加入('a', '甲', null);
  const 乙 = 房间.加入('b', '乙', null);
  甲.position = { x: 0, y: 0, z: 0 };
  甲.heading = 0;
  乙.position = { x: 0, y: 0, z: 1.2 };
  assert.equal(房间.动作('a', 'combat:melee', '轻击'), true);
  assert.equal(乙.health, 100, '起手帧只起编排，伤害在命中帧才结算');
  推进编排(房间, 600);
  现在 += 700;
  assert.equal(房间.动作('a', 'combat:melee', '轻击'), true);
  推进编排(房间, 600);
  现在 += 700;
  assert.equal(房间.动作('a', 'combat:melee', '轻击'), true);
  assert.equal(乙.health, 100 - 15 - 18, '第三段起手帧不得提前结算');
  推进编排(房间, 600);
  assert.equal(乙.health, 100 - 15 - 18 - 24);
  const 事件 = 房间.取出事件('a');
  assert.ok(事件.some(项 => 项.type === 'combat:downed'));
  const 末次 = 事件.filter(项 => 项.type === 'combat:melee').at(-1);
  assert.equal(末次?.payload?.段, 3);
  assert.equal(末次?.payload?.结果, '击倒');
  assert.equal(快照近战(房间, 'b').倒地, true);
});

test('服务端_完美格挡零伤害并让攻击者进入硬直', () => {
  let 现在 = 1_700_000_200_000;
  const 房间 = new 世界房间('近战领域房三', () => 现在);
  const 甲 = 房间.加入('a', '甲', null);
  const 乙 = 房间.加入('b', '乙', null);
  甲.position = { x: 0, y: 0, z: 0 };
  甲.heading = 0;
  乙.position = { x: 0, y: 0, z: 1.2 };
  assert.equal(房间.动作('b', 'combat:guard', true), true);
  现在 += 60;
  assert.equal(房间.动作('a', 'combat:melee', '轻击'), true, '起手帧先被接受，格挡结果在命中帧裁决');
  assert.equal(乙.health, 100);
  assert.equal(房间.近战拒绝('a'), null);
  推进编排(房间, 200);
  assert.equal(乙.health, 100, '完美格挡必须零伤害');
  const 事件 = 房间.取出事件('a');
  assert.ok(事件.some(项 => 项.type === 'combat:perfectBlock'));
  assert.equal(房间.近战状态('a').阶段, '硬直');
  assert.ok(房间.近战状态('b').反击到 > 现在);
});

test('服务端_闪避无敌帧内近战不结算伤害', () => {
  let 现在 = 1_700_000_300_000;
  const 房间 = new 世界房间('近战领域房四', () => 现在);
  const 甲 = 房间.加入('a', '甲', null);
  const 乙 = 房间.加入('b', '乙', null);
  甲.position = { x: 0, y: 0, z: 0 };
  甲.heading = 0;
  乙.position = { x: 0, y: 0, z: 1.2 };
  assert.equal(房间.动作('b', 'combat:dodge', '后'), true);
  现在 += 100;
  assert.equal(房间.动作('a', 'combat:melee', '轻击'), false);
  assert.equal(乙.health, 100);
  assert.ok(房间.取出事件('a').some(项 => 项.type === 'combat:dodge'));
});

test('服务端_擒拿距离不符被拒绝且近身擒拿可被挣脱', () => {
  const 现在 = 1_700_000_400_000;
  const 房间 = new 世界房间('近战领域房五', () => 现在);
  const 甲 = 房间.加入('a', '甲', null);
  const 乙 = 房间.加入('b', '乙', null);
  甲.position = { x: 0, y: 0, z: 0 };
  甲.heading = 0;
  乙.position = { x: 0, y: 0, z: 6 };
  assert.equal(房间.动作('a', 'combat:grab'), false);
  assert.equal(房间.近战拒绝('a'), '目标无效');
  乙.position = { x: 0, y: 0, z: 1.0 };
  assert.equal(房间.动作('a', 'combat:grab'), true);
  assert.equal(快照近战(房间, 'b').被擒, false, '起手帧只起抓取编排，擒拿在命中帧才落地');
  推进编排(房间, 200);
  assert.equal(快照近战(房间, 'b').被擒, true);
  assert.equal(房间.动作('b', 'combat:escape'), true);
  assert.equal(快照近战(房间, 'b').被擒, false);
  assert.ok(房间.取出事件('b').some(项 => 项.type === 'combat:escape'));
});

test('服务端_处决只对倒地目标生效且带环境提示', () => {
  const 现在 = 1_700_000_500_000;
  const 房间 = new 世界房间('近战领域房六', () => 现在);
  const 甲 = 房间.加入('a', '甲', null);
  const 乙 = 房间.加入('b', '乙', null);
  甲.position = { x: 0, y: 0, z: 0 };
  甲.heading = 0;
  乙.position = { x: 0, y: 0, z: 1.0 };
  assert.equal(房间.动作('a', 'combat:execute', 'b'), false);
  assert.equal(房间.近战拒绝('a'), '不可处决');
  const 状态 = 房间.近战状态('b');
  状态.阶段 = '倒地';
  状态.倒地到 = 现在 + 3000;
  assert.equal(房间.动作('a', 'combat:execute', 'b', '栏杆'), true);
  assert.equal(乙.alive, false);
  const 处决 = 房间.取出事件('a').find(项 => 项.type === 'combat:execute');
  assert.equal(处决?.payload?.环境, '翻越栏杆');
});
