import type { 犯罪类型, 玩家状态, 领域事件, 向量, 通缉状态 } from './玩家状态.js';
const 犯罪表: Record<犯罪类型, { stars: number; repeat: number; witness: boolean; cooldown: number }> = {
  shot_fired: { stars: 1, repeat: 0, witness: true, cooldown: 0 },
  kill_ped: { stars: 1, repeat: 2, witness: true, cooldown: 0 },
  kill_cop: { stars: 2, repeat: 2, witness: false, cooldown: 0 },
  carjack: { stars: 1, repeat: 0, witness: true, cooldown: 0 },
  steal_police_vehicle: { stars: 2, repeat: 1, witness: false, cooldown: 5 },
  rob_ped: { stars: 1, repeat: 0, witness: true, cooldown: 0 },
  rob_store: { stars: 2, repeat: 2, witness: false, cooldown: 0 },
  hit_cop_vehicle: { stars: 1, repeat: 0, witness: false, cooldown: 8 },
  hit_cop: { stars: 1, repeat: 0, witness: false, cooldown: 8 },
  explosion: { stars: 2, repeat: 2, witness: true, cooldown: 0 },
  attack_helicopter: { stars: 1, repeat: 1, witness: false, cooldown: 6 },
  kill_swat: { stars: 1, repeat: 1, witness: false, cooldown: 0 },
  jewelry_robbery: { stars: 3, repeat: 2, witness: true, cooldown: 0 },
  bank_robbery: { stars: 3, repeat: 2, witness: true, cooldown: 0 },
  vault_robbery: { stars: 4, repeat: 2, witness: true, cooldown: 0 }
};
import { 日志实例 } from './日志.js';

export class 通缉领域 {
  private time = 0;
  private lastSeenAt = -Infinity;
  private lastCrimeAt = new Map<犯罪类型, number>();
  private searchTime = 0;
  state: 通缉状态 = 'none';
  searchCenter: 向量 | null = null;
  searchRadius = 0;
  constructor(private readonly player: 玩家状态) {}
  犯罪(type: 犯罪类型, position: 向量, witnessed: boolean, events: 领域事件[]): boolean {
    const def = 犯罪表[type];
    if (!def || (!witnessed && def.witness && this.player.wantedLevel === 0)) return false;
    if (this.time - (this.lastCrimeAt.get(type) ?? -Infinity) < def.cooldown) return false;
    this.lastCrimeAt.set(type, this.time);
    const previous = this.player.wantedLevel;
    this.player.crimeRecord[type] = (this.player.crimeRecord[type] ?? 0) + 1;
    this.player.wantedLevel = Math.min(6, previous + (previous ? def.repeat : def.stars));
    this.player.wantedHeat = Math.min(100, this.player.wantedHeat + 15 * (this.player.wantedLevel - previous));
    this.state = 'responding';
    this.searchCenter = { ...position };
    this.searchTime = 0;
    this.searchRadius = 0;
    events.push({ type: 'wanted:changed', actorId: this.player.id, payload: { level: this.player.wantedLevel, previous, crime: type } });
    日志实例().信息('通缉', '通缉星级变化', { 玩家: this.player.id, 犯罪: type, 原星级: previous, 现星级: this.player.wantedLevel, 热度: this.player.wantedHeat, 目击: witnessed });
    return true;
  }
  推进(dt: number, playerPos: 向量, seen: boolean, events: 领域事件[]): void {
    if (!Number.isFinite(dt) || dt < 0) return;
    this.time += dt;
    if (this.player.wantedLevel === 0) return;
    if (seen) {
      this.state = 'active';
      this.lastSeenAt = this.time;
      this.searchTime = 0;
      return;
    }
    if (this.state === 'active' && this.time - this.lastSeenAt > 2) {
      this.state = 'searching';
      events.push({ type: 'wanted:searching', actorId: this.player.id });
    }
    if (this.state !== 'active') {
      this.searchTime += dt;
      this.searchRadius = Math.min(80 + this.player.wantedLevel * 70, 40 + this.searchTime * 8);
      const distance = this.searchCenter ? Math.hypot(playerPos.x - this.searchCenter.x, playerPos.z - this.searchCenter.z) : 0;
      if (distance > this.searchRadius && this.searchTime > 10 + this.player.wantedLevel * 3) this.降星(events);
    }
    this.player.wantedHeat = Math.max(0, this.player.wantedHeat - dt * 0.1);
  }
  降星(events: 领域事件[]): void {
    const 原星级 = this.player.wantedLevel;
    if (原星级 <= 1) { this.清除('evaded', events); return; }
    this.player.wantedLevel = 原星级 - 1;
    this.player.wantedHeat = Math.max(0, this.player.wantedHeat - 15);
    this.state = 'searching';
    this.searchTime = 0;
    this.searchRadius = 0;
    this.searchCenter = null;
    events.push({ type: 'wanted:changed', actorId: this.player.id, payload: { level: this.player.wantedLevel, previous: 原星级, crime: 'evade' } });
    日志实例().信息('通缉', '通缉降一星', { 玩家: this.player.id, 原星级, 现星级: this.player.wantedLevel });
  }
  清除(reason: string, events: 领域事件[]): void {
    日志实例().信息('通缉', '通缉解除', { 玩家: this.player.id, 原因: reason, 原星级: this.player.wantedLevel });
    this.player.wantedLevel = 0;
    this.state = 'none';
    this.searchCenter = null;
    this.searchRadius = 0;
    this.searchTime = 0;
    this.lastSeenAt = -Infinity;
    events.push({ type: 'wanted:cleared', actorId: this.player.id, payload: { reason } });
  }
}
