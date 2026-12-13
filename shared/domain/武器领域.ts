import { 武器顺序, 武器表, 是武器编号, 武器携行类别表, 射击间隔, 切换时长, type 武器编号, type 武器定义 } from './武器定义.js';
import { 命中概率, 判定命中, 散布角, 散布偏移, 瞄准系数表, type 瞄准方式, type 开火姿态 } from './枪战模型.js';
import { 是射击档位, 射击档位参数, 归类武器类别, 推断射击档位, 解算射击档位, 后坐冲量, 射击命中伤害, type 射击档位 } from './战斗领域.js';
import { 街面命中参数 } from './街面命中领域.js';
import type { 玩家状态, 领域事件, 向量 } from './玩家状态.js';

import { 日志实例 } from './日志.js';
import { 夹视角俯仰 } from './视角参数.js';

export const 双持武器表: readonly string[] = Object.freeze(武器顺序.filter(编号 => 武器携行类别表[编号] === '手枪'));

export type 射击拒绝原因 = '无武器' | '已死亡' | '换弹中' | '切换中' | '超出射速' | '弹匣为空' | '连发武器要求按下';

export const 枪口高度米: Readonly<Record<'站' | '蹲', number>> = Object.freeze({ 站: 1.55, 蹲: 1.05 });
export const 命中柱半径米 = 0.45;
export const 命中身高米: Readonly<Record<'站' | '蹲', number>> = Object.freeze({ 站: 1.8, 蹲: 1.0 });
export const 受击硬直毫秒 = 320;
export const 节奏容差毫秒 = 1e-6;
export const 旁听广播半径米 = 80;
export const 受击击退表 = Object.freeze({ 基础米: 0.32, 每点伤害米: 0.0036, 上限米: 1.2 });

export function 受击击退距离(伤害: number): number {
  const 值 = Number.isFinite(伤害) && 伤害 > 0 ? 伤害 : 0;
  return Math.max(受击击退表.基础米, Math.min(受击击退表.上限米, 受击击退表.基础米 + 值 * 受击击退表.每点伤害米));
}

export type 弹道类别 = '玩家' | '警察' | '敌人';
export type 弹道盒类别 = '掩体' | '载具';
export type 弹道柱体 = { id: string; 类别: 弹道类别; x: number; y: number; z: number; 半径: number; 身高: number };
export type 弹道盒体 = { id: string; 类别: 弹道盒类别; x: number; y: number; z: number; 朝向: number; 半长: number; 半宽: number; 高: number };
export type 弹道命中 = { id: string; 类别: 弹道类别 | 弹道盒类别; 距离: number; 点: 向量 };
export type 弹道输入 = { 起点: 向量; 朝向: number; 俯仰: number; 射程: number; 柱体?: readonly 弹道柱体[]; 盒体?: readonly 弹道盒体[] };
export type 弹道结果 = { 命中: 弹道命中 | null; 落点: 向量; 距离: number };

export function 弹道方向(朝向: number, 俯仰: number): 向量 {
  const 偏 = Number.isFinite(朝向) ? 朝向 : 0;
  const 俯 = 夹视角俯仰(俯仰);
  const 水平 = Math.cos(俯);
  return { x: Math.sin(偏) * 水平, y: Math.sin(俯), z: Math.cos(偏) * 水平 };
}

function 线上点(起点: 向量, 方向: 向量, 距离: number): 向量 {
  return { x: 起点.x + 方向.x * 距离, y: 起点.y + 方向.y * 距离, z: 起点.z + 方向.z * 距离 };
}

function 柱体交点(起点: 向量, 方向: 向量, 射程: number, 柱: 弹道柱体): number | null {
  if (![柱.x, 柱.z].every(Number.isFinite)) return null;
  const 半径 = Math.max(0.05, Number.isFinite(柱.半径) ? 柱.半径 : 命中柱半径米);
  const 身高 = Math.max(0.2, Number.isFinite(柱.身高) ? 柱.身高 : 命中身高米.站);
  const a = 方向.x * 方向.x + 方向.z * 方向.z;
  if (a < 1e-9) return null;
  const b = 2 * ((起点.x - 柱.x) * 方向.x + (起点.z - 柱.z) * 方向.z);
  const c = (起点.x - 柱.x) ** 2 + (起点.z - 柱.z) ** 2 - 半径 * 半径;
  const 判别 = b * b - 4 * a * c;
  if (判别 < 0) return null;
  const 根 = Math.sqrt(判别);
  for (const t of [(-b - 根) / (2 * a), (-b + 根) / (2 * a)]) {
    if (!(t > 0) || t > 射程) continue;
    const y = 起点.y + 方向.y * t;
    if (y < 柱.y - 0.05 || y > 柱.y + 身高) continue;
    return t;
  }
  return null;
}

function 盒体交点(起点: 向量, 方向: 向量, 射程: number, 盒: 弹道盒体): number | null {
  if (![盒.x, 盒.z, 盒.朝向].every(Number.isFinite)) return null;
  const 长轴 = { x: Math.sin(盒.朝向), z: Math.cos(盒.朝向) };
  const 宽轴 = { x: Math.cos(盒.朝向), z: -Math.sin(盒.朝向) };
  const dx = 起点.x - 盒.x;
  const dz = 起点.z - 盒.z;
  const 起 = { 长: dx * 长轴.x + dz * 长轴.z, 宽: dx * 宽轴.x + dz * 宽轴.z, 高: 起点.y - 盒.y };
  const 段 = { 长: 方向.x * 长轴.x + 方向.z * 长轴.z, 宽: 方向.x * 宽轴.x + 方向.z * 宽轴.z, 高: 方向.y };
  const 半长 = Math.max(0.05, 盒.半长);
  const 半宽 = Math.max(0.02, 盒.半宽);
  const 高 = Math.max(0.05, 盒.高);
  let 近端 = 0;
  let 远端 = 射程;
  for (const [起点值, 方向值, 下限, 上限] of [[起.长, 段.长, -半长, 半长], [起.宽, 段.宽, -半宽, 半宽], [起.高, 段.高, 0, 高]] as const) {
    if (Math.abs(方向值) < 1e-9) {
      if (起点值 < 下限 || 起点值 > 上限) return null;
      continue;
    }
    const t1 = (下限 - 起点值) / 方向值;
    const t2 = (上限 - 起点值) / 方向值;
    近端 = Math.max(近端, Math.min(t1, t2));
    远端 = Math.min(远端, Math.max(t1, t2));
    if (近端 > 远端) return null;
  }
  return 近端 > 0 ? 近端 : null;
}

export function 解算弹道(输入: 弹道输入): 弹道结果 {
  const 射程 = Number.isFinite(输入?.射程) && 输入.射程 > 0 ? 输入.射程 : 0;
  const 方向 = 弹道方向(输入?.朝向 ?? 0, 输入?.俯仰 ?? 0);
  const 起点 = { x: Number(输入?.起点?.x) || 0, y: Number(输入?.起点?.y) || 0, z: Number(输入?.起点?.z) || 0 };
  let 最佳: 弹道命中 | null = null;
  const 比较 = (id: string, 类别: 弹道命中['类别'], t: number | null) => {
    if (t === null || !Number.isFinite(t)) return;
    if (最佳 && t >= 最佳.距离) return;
    最佳 = { id, 类别, 距离: t, 点: 线上点(起点, 方向, t) };
  };
  for (const 柱 of 输入?.柱体 ?? []) 比较(柱.id, 柱.类别, 柱体交点(起点, 方向, 射程, 柱));
  for (const 盒 of 输入?.盒体 ?? []) 比较(盒.id, 盒.类别, 盒体交点(起点, 方向, 射程, 盒));
  if (!最佳) {
    const 地面 = 方向.y < -1e-6 ? -起点.y / 方向.y : Infinity;
    const 距离 = Math.max(0, Math.min(射程, 地面));
    return { 命中: null, 落点: 线上点(起点, 方向, 距离), 距离 };
  }
  const 命中 = 最佳 as 弹道命中;
  return { 命中, 落点: 命中.点, 距离: 命中.距离 };
}

export { 护甲吸收 } from './枪战模型.js';

export type 武器散布上下文 = {
  移动速度米秒?: number;
  姿态?: 开火姿态;
  连发序号?: number;
  被压制值?: number;
  瞄准?: 瞄准方式;
  档位?: 射击档位;
};

export type 射击档位输入 = { 正在瞄准?: unknown; 正在按住?: unknown };

export type 射击施加 = Readonly<{
  档位: 射击档位;
  每秒发数: number;
  射击间隔秒: number;
  扩散度: number;
  后坐峰值: number;
  后坐秒: number;
  基础伤害: number;
  单发伤害: number;
  伤害倍率: number;
  街面冲击: number;
}>;

export function 武器射击档位(武器: 武器定义, 输入: 射击档位输入 = {}): 射击档位 | null {
  if (!归类武器类别(武器?.id)) return null;
  if (输入?.正在瞄准 === true) return 推断射击档位({ 瞄准: true });
  return 推断射击档位({ 按住: 输入?.正在按住 === true && 武器.automatic === true });
}

export function 武器射击间隔秒(武器: 武器定义, 档位?: 射击档位): number {
  const 参 = 是射击档位(档位) ? 射击档位参数(武器?.id, 档位) : null;
  return 参 && 参.射速倍率 > 0 ? 射击间隔(武器) / 参.射速倍率 : 射击间隔(武器);
}

function 基础散布(武器: 武器定义, 上下文: 武器散布上下文): number {
  const 基础 = 武器.spreadDeg * (瞄准系数表[上下文.瞄准 ?? '腰射'] ?? 1);
  if (!上下文.档位) return 基础;
  const 解 = 解算射击档位({ 武器: 武器.id, 档位: 上下文.档位, 基础扩散度: 基础 });
  return 解 ? 解.扩散度 : 基础;
}

export function 武器射击施加(武器: 武器定义, 输入: 武器散布上下文 & 射击档位输入 = {}): 射击施加 | null {
  const 档位 = 输入?.档位 && 归类武器类别(武器?.id) ? 输入.档位 : 武器射击档位(武器, 输入);
  if (!档位) return null;
  const 间隔秒 = 射击间隔(武器);
  const 基础伤害 = Math.max(0, 武器.damage * (武器.pellets > 0 ? 武器.pellets : 1));
  const 解 = 解算射击档位({
    武器: 武器.id,
    档位,
    基础射速发每秒: 间隔秒 > 0 ? 1 / 间隔秒 : 0,
    基础扩散度: 基础散布(武器, { ...输入, 档位: undefined }),
    基础伤害,
    连发序号: 输入?.连发序号
  });
  if (!解) return null;
  const 单发伤害 = 射击命中伤害({ 基础伤害, 部位: '躯干', 武器: 武器.id, 档位, 连发序号: 输入?.连发序号 });
  const 后坐 = 后坐冲量(武器.id, 档位, Number.isFinite(输入?.连发序号) ? 输入.连发序号 : 0);
  return {
    档位,
    每秒发数: 解.每秒发数,
    射击间隔秒: 解.射击间隔秒,
    扩散度: 解.扩散度,
    后坐峰值: 后坐.峰值,
    后坐秒: 后坐.秒,
    基础伤害,
    单发伤害,
    伤害倍率: 解.伤害倍率,
    街面冲击: 街面命中参数.枪击冲击 * (基础伤害 > 0 ? 单发伤害 / 基础伤害 : 1)
  };
}

export function 武器散布方向(武器: 武器定义, 方向: 向量, 输入: 武器散布上下文 = {}, 随机值 = Math.random()): 向量 {
  const 横 = Math.hypot(Number(方向?.x) || 0, Number(方向?.z) || 0);
  if (!(横 > 1e-6)) return 方向;
  const 角 = 散布角({
    距离米: 武器.range,
    基础散布度: 基础散布(武器, 输入),
    姿态: 输入.姿态,
    移动速度米秒: 输入.移动速度米秒,
    连发序号: 输入.连发序号,
    被压制值: 输入.被压制值
  });
  const 偏移 = 散布偏移(角, 随机值);
  const 朝向 = Math.atan2(Number(方向.x) || 0, Number(方向.z) || 0) + 偏移.偏航;
  const 俯仰 = 夹视角俯仰(Math.atan2(Number(方向.y) || 0, 横) + 偏移.俯仰);
  const 水平 = Math.cos(俯仰);
  return { x: Math.sin(朝向) * 水平, y: Math.sin(俯仰), z: Math.cos(朝向) * 水平 };
}

export function 武器命中概率(武器: 武器定义, 距离米: number, 上下文: 武器散布上下文 = {}): number {
  return 命中概率({
    距离米,
    基础散布度: 基础散布(武器, 上下文),
    姿态: 上下文.姿态,
    移动速度米秒: 上下文.移动速度米秒,
    连发序号: 上下文.连发序号,
    被压制值: 上下文.被压制值
  });
}

export function 武器判定命中(武器: 武器定义, 距离米: number, 上下文: 武器散布上下文, 随机值: number): boolean {
  return 判定命中({
    距离米,
    基础散布度: 基础散布(武器, 上下文),
    姿态: 上下文.姿态,
    移动速度米秒: 上下文.移动速度米秒,
    连发序号: 上下文.连发序号,
    被压制值: 上下文.被压制值,
    随机值
  });
}

export function 散布弹道(武器: 武器定义, 输入: 弹道输入, 上下文: 武器散布上下文, 随机值: number): 弹道结果 {
  const 角 = 散布角({
    距离米: 输入.射程,
    基础散布度: 基础散布(武器, 上下文),
    姿态: 上下文.姿态,
    移动速度米秒: 上下文.移动速度米秒,
    连发序号: 上下文.连发序号,
    被压制值: 上下文.被压制值
  });
  const 偏移 = 散布偏移(角, 随机值);
  const 朝向 = (Number.isFinite(输入.朝向) ? 输入.朝向 : 0) + 偏移.偏航;
  const 俯仰 = (Number.isFinite(输入.俯仰) ? 输入.俯仰 : 0) + 偏移.俯仰;
  return 解算弹道({ ...输入, 朝向, 俯仰 });
}

export class 武器领域 {
  切换(player: 玩家状态, id: 武器编号, events: 领域事件[], 时间 = Date.now()): boolean {
    if (!是武器编号(id) || !player.weapons[id] || !player.alive) {
      日志实例().追踪('战斗', '切换被拒', { 玩家: player.id, 武器: id });
      return false;
    }
    const def = 武器表[id];
    player.weapon = id;
    player.reloadUntil = 0;
    player.切换完毕At = 时间 + 切换时长(def) * 1000;
    events.push({ type: 'weapon:equipped', actorId: player.id, payload: { weaponId: id, 切换毫秒: Math.round(切换时长(def) * 1000) } });
    return true;
  }
  给予(player: 玩家状态, id: 武器编号, ammo: number): boolean {
    if (!是武器编号(id) || !Number.isFinite(ammo) || ammo < 0) return false;
    const amount = Math.floor(ammo);
    if (!player.weapons[id]) {
      player.weapons[id] = { magazine: Math.min(武器表[id].magazine, amount), reserve: Math.max(0, amount - 武器表[id].magazine) };
    } else player.weapons[id]!.reserve += amount;
    return true;
  }
  开火原因(player: 玩家状态, time: number, automaticHeld: boolean, 档位?: 射击档位): 射击拒绝原因 | null {
    const def = 武器表[player.weapon];
    const slot = player.weapons[player.weapon];
    if (!slot) return '无武器';
    if (!player.alive) return '已死亡';
    if (time < player.切换完毕At) return '切换中';
    if (time < player.reloadUntil) return '换弹中';
    if (!def.automatic && automaticHeld) return '连发武器要求按下';
    const 间隔秒 = 武器射击间隔秒(def, 档位);
    if (time - player.lastFireAt + 节奏容差毫秒 < 间隔秒 * 1000) return '超出射速';
    if (def.id !== 'fists' && slot.magazine <= 0) return '弹匣为空';
    return null;
  }
  开火(player: 玩家状态, time: number, automaticHeld: boolean, events: 领域事件[], 档位?: 射击档位): boolean {
    const 原因 = this.开火原因(player, time, automaticHeld, 档位);
    if (原因 !== null) {
      日志实例().追踪('战斗', '射击被拒', { 玩家: player.id, 武器: player.weapon, 原因 });
      return false;
    }
    const def = 武器表[player.weapon];
    const slot = player.weapons[player.weapon]!;
    const 副手 = player.副手 && player.副手.武器id === player.weapon && player.副手.magazine > 0 ? player.副手 : null;
    const 用手: '主' | '副' = 副手 && player.本次用手 === '副' ? '副' : '主';
    player.lastFireAt = time;
    let 副手剩余 = 副手?.magazine ?? 0;
    if (def.id !== 'fists') {
      if (用手 === '副' && 副手) {
        副手.magazine = Math.max(0, 副手.magazine - 1);
        副手.上次开火 = time;
        副手剩余 = 副手.magazine;
      } else slot.magazine--;
    }
    if (player.副手 && player.副手.武器id === player.weapon) player.本次用手 = 用手 === '副' ? '主' : '副';
    events.push({ type: 'weapon:fired', actorId: player.id, payload: { weaponId: def.id, pellets: def.pellets, 用手 } });
    if (副手 && 副手剩余 === 0) {
      events.push({ type: 'weapon:offhandEmptied', actorId: player.id, payload: { weaponId: def.id, 备用弹药: player.副手?.reserve ?? 0 } });
      日志实例().信息('战斗', '副手弹药耗尽', { 玩家: player.id, 武器: def.id });
      player.本次用手 = '主';
    }
    日志实例().追踪('战斗', '开火', { 玩家: player.id, 武器: def.id, 时间: time, 用手 });
    return true;
  }
  装备副手(player: 玩家状态, 武器id: unknown, events: 领域事件[]): boolean {
    if (typeof 武器id !== 'string' || !双持武器表.includes(武器id) || !是武器编号(武器id)) return false;
    if (player.weapon !== 武器id) return false;
    const slot = player.weapons[武器id];
    if (!slot) return false;
    const 分弹药 = Math.min(slot.magazine, 武器表[武器id as 武器编号].magazine);
    player.副手 = { 武器id, magazine: 分弹药, reserve: 0, 本枪毫秒: 0, 上次开火: -Infinity };
    player.本次用手 = '副';
    events.push({ type: 'weapon:offhandEquipped', actorId: player.id, payload: { weaponId: 武器id, magazine: 分弹药 } });
    日志实例().信息('战斗', '副手装备', { 玩家: player.id, 武器: 武器id, 弹匣: 分弹药 });
    return true;
  }
  换手(player: 玩家状态, events: 领域事件[]): boolean {
    if (!player.副手) return false;
    player.本次用手 = player.本次用手 === '副' ? '主' : '副';
    events.push({ type: 'weapon:offhandSwapped', actorId: player.id, payload: { 用手: player.本次用手 } });
    日志实例().信息('战斗', '换手', { 玩家: player.id, 用手: player.本次用手 });
    return true;
  }
  丢弃副手(player: 玩家状态, events: 领域事件[]): boolean {
    if (!player.副手) return false;
    const 丢弃 = player.副手;
    player.副手 = null;
    player.本次用手 = '主';
    events.push({ type: 'weapon:offhandDropped', actorId: player.id, payload: { weaponId: 丢弃.武器id, magazine: 丢弃.magazine, reserve: 丢弃.reserve } });
    日志实例().信息('战斗', '丢弃副手', { 玩家: player.id, 武器: 丢弃.武器id, 弹匣: 丢弃.magazine });
    return true;
  }
  副手装填(player: 玩家状态, time: number, events: 领域事件[]): boolean {
    const 副手 = player.副手;
    if (!副手 || 副手.reserve <= 0) return false;
    const def = 武器表[player.weapon];
    if (time < player.reloadUntil || time < player.切换完毕At) return false;
    const 装 = Math.min(def.magazine - 副手.magazine, 副手.reserve);
    if (装 <= 0) return false;
    副手.magazine += 装;
    副手.reserve -= 装;
    player.reloadUntil = time + def.reloadSeconds * 1000;
    events.push({ type: 'weapon:offhandReloaded', actorId: player.id, payload: { weaponId: 副手.武器id, magazine: 副手.magazine } });
    return true;
  }
  装填(player: 玩家状态, time: number, events: 领域事件[]): boolean {
    const slot = player.weapons[player.weapon];
    const def = 武器表[player.weapon];
    if (!slot || def.id === 'fists' || slot.magazine >= def.magazine || slot.reserve <= 0 || time < player.reloadUntil || time < player.切换完毕At) return false;
    player.reloadUntil = time + def.reloadSeconds * 1000;
    events.push({ type: 'weapon:reloadStarted', actorId: player.id, payload: { weaponId: def.id, 换弹毫秒: Math.round(def.reloadSeconds * 1000) } });
    return true;
  }
  完成装填(player: 玩家状态, time: number, events: 领域事件[]): boolean {
    if (player.reloadUntil === 0 || time < player.reloadUntil) return false;
    const slot = player.weapons[player.weapon];
    const def = 武器表[player.weapon];
    if (!slot || def.id === 'fists') { player.reloadUntil = 0; return false; }
    const loaded = Math.min(def.magazine - slot.magazine, slot.reserve);
    slot.magazine += loaded;
    slot.reserve -= loaded;
    player.reloadUntil = 0;
    events.push({ type: 'weapon:reloaded', actorId: player.id, payload: { weaponId: def.id, loaded } });
    return true;
  }
  下一个(player: 玩家状态, step: 1 | -1): 武器编号 {
    const start = 武器顺序.indexOf(player.weapon);
    for (let i = 1; i <= 武器顺序.length; i++) {
      const id = 武器顺序[(start + i * step + 武器顺序.length) % 武器顺序.length];
      if (player.weapons[id]) return id;
    }
    return player.weapon;
  }
}
