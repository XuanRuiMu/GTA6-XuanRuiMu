import { 武器顺序, 武器表, 是武器编号, 射击间隔, 切换时长, type 武器编号 } from './武器定义.js';
import type { 玩家状态, 领域事件 } from './玩家状态.js';

import { 日志实例 } from './日志.js';

export type 射击拒绝原因 = '无武器' | '已死亡' | '换弹中' | '切换中' | '超出射速' | '弹匣为空' | '连发武器要求按下';

export function 护甲吸收(伤害: number, 护甲: number): { 甲损: number; 血损: number } {
  if (!Number.isFinite(伤害) || 伤害 <= 0 || !Number.isFinite(护甲) || 护甲 <= 0) return { 甲损: 0, 血损: Math.max(0, Number.isFinite(伤害) ? 伤害 : 0) };
  const 吸收率 = Math.min(0.8, 0.2 + 0.6 * (Math.min(100, 护甲) / 100));
  const 甲损 = Math.min(护甲, 伤害 * 吸收率);
  return { 甲损, 血损: 伤害 - 甲损 };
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
  开火原因(player: 玩家状态, time: number, automaticHeld: boolean): 射击拒绝原因 | null {
    const def = 武器表[player.weapon];
    const slot = player.weapons[player.weapon];
    if (!slot) return '无武器';
    if (!player.alive) return '已死亡';
    if (time < player.切换完毕At) return '切换中';
    if (time < player.reloadUntil) return '换弹中';
    if (time - player.lastFireAt < 射击间隔(def) * 1000) return '超出射速';
    if (def.id !== 'fists' && slot.magazine <= 0) return '弹匣为空';
    if (!def.automatic && automaticHeld) return '连发武器要求按下';
    return null;
  }
  开火(player: 玩家状态, time: number, automaticHeld: boolean, events: 领域事件[]): boolean {
    const 原因 = this.开火原因(player, time, automaticHeld);
    if (原因 !== null) {
      日志实例().追踪('战斗', '射击被拒', { 玩家: player.id, 武器: player.weapon, 原因 });
      return false;
    }
    const def = 武器表[player.weapon];
    const slot = player.weapons[player.weapon]!;
    player.lastFireAt = time;
    if (def.id !== 'fists') slot.magazine--;
    events.push({ type: 'weapon:fired', actorId: player.id, payload: { weaponId: def.id, pellets: def.pellets } });
    日志实例().追踪('战斗', '开火', { 玩家: player.id, 武器: def.id, 时间: time });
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
