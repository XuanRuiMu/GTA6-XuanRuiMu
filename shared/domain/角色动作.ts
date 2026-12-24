import type { 座位标识 } from './载具锚点.js';
export const 动作清单 = ['idle', 'walk', 'run', 'sprint', 'jump', 'crouch', 'aim', 'fire', 'reload', 'hit', 'death', 'enterVehicle', 'exitVehicle', 'swim', 'climb', 'wave', 'vehicleDrive', 'vehiclePassenger', 'meleeLeft', 'meleeRight', 'meleeKick'] as const;
export type 角色动作 = typeof 动作清单[number];
export type 角色 = 'lucia' | 'jason';
export const 短动作时长毫秒: Readonly<Partial<Record<角色动作, number>>> = { fire: 200, reload: 900, hit: 320, jump: 800, wave: 1050, enterVehicle: 1200, exitVehicle: 1200, meleeLeft: 600, meleeRight: 600, meleeKick: 1000 };
export const 动作播放映射: Readonly<Record<角色动作, string>> = { idle: 'idle', walk: 'walk', run: 'run', sprint: 'sprint', jump: 'jump', crouch: 'crouch', aim: 'aim', fire: 'fire', reload: 'reload', hit: 'hit', death: 'death', enterVehicle: 'enterVehicle', exitVehicle: 'exitVehicle', swim: 'swim', climb: 'climb', wave: 'wave', vehicleDrive: 'vehicleDrive', vehiclePassenger: 'vehiclePassenger', meleeLeft: 'meleeLeft', meleeRight: 'meleeRight', meleeKick: 'meleeKick' };
export const 动作白名单: ReadonlySet<string> = new Set(动作清单);
export const 白名单动作 = 动作白名单;
export const 一次性动作清单: ReadonlySet<string> = new Set(['enterVehicle', 'exitVehicle', 'jump', 'hit', 'wave', 'reload', 'fire', 'meleeLeft', 'meleeRight', 'meleeKick']);
export const 状态覆盖动作: ReadonlySet<string> = new Set(['death', 'enterVehicle', 'exitVehicle', 'vehicleDrive', 'vehiclePassenger', 'swim', 'climb']);
export const 状态互斥组 = Object.freeze([{ 标签: 'lock', 成员: ['death'] }, { 标签: 'vehicle', 成员: ['vehicleDrive', 'vehiclePassenger', 'enterVehicle', 'exitVehicle'] }, { 标签: 'gait', 成员: ['walk', 'run', 'sprint', 'crouch', 'swim'] }, { 标签: 'melee', 成员: ['meleeLeft', 'meleeRight', 'meleeKick'] }]);
export const 动作时长毫秒 = 短动作时长毫秒;
export const 播放映射 = 动作播放映射;
export const 潜行速度 = 1.5;
export const 步行速度阈值 = Object.freeze({ walking: 2.2, running: 4, sprinting: 6 });
export const 地面速度上限 = 步行速度阈值.sprinting;
export function 取地面速度档(请求速度: unknown): number {
  const 值 = typeof 请求速度 === 'number' && Number.isFinite(请求速度) ? 请求速度 : 步行速度阈值.walking;
  if (值 <= 0) return 0;
  if (值 < 步行速度阈值.walking) return 潜行速度;
  let 最近: number = 步行速度阈值.walking;
  for (const 档 of [步行速度阈值.walking, 步行速度阈值.running, 步行速度阈值.sprinting]) {
    if (Math.abs(档 - 值) < Math.abs(最近 - 值)) 最近 = 档;
  }
  return 最近;
}
export const 上限速度 = 52;
export const 角色清单 = ['lucia', 'jason'] as const;
export const 动作优先级: Readonly<Record<角色动作, number>> = { death: 100, enterVehicle: 90, exitVehicle: 90, vehicleDrive: 85, vehiclePassenger: 85, swim: 80, climb: 78, meleeKick: 74, meleeLeft: 72, meleeRight: 72, fire: 70, reload: 65, wave: 56, jump: 55, crouch: 40, aim: 30, hit: 34, sprint: 10, run: 9, walk: 8, idle: 1 };
export type 动作输入 = { moveX: number; moveY: number; speed: number; vehicleMode: 'person' | 'car' | 'cyclist' | 'helicopter' | 'boat' | 'swim' | 'diving' | 'parachute'; actions: readonly (角色动作 | 'exitSwim')[]; character?: 角色; health?: number; reloadUntil?: number; lastFireAt?: number; vehicleId?: string | null; vehicleSeat?: 座位标识 };
export type 动作状态 = { 动作: 角色动作; 角色: 角色; speed: number; 锁到: number; 短动作开始: number; 已上车: boolean; 已潜泳: boolean };
const 白名单 = new Set(动作清单);
const 移动模式 = new Set(['car', 'cyclist', 'helicopter', 'boat']);
const 在持续 = (input: 动作输入, action: 角色动作 | 'exitSwim') => input.actions.includes(action);
const 规范化动作 = (value: unknown): 角色动作 => typeof value === 'string' && 白名单.has(value as 角色动作) ? value as 角色动作 : 'idle';
const 短动作 = (action: 角色动作) => (短动作时长毫秒[action] ?? 0) > 0;
export function 解析角色动作输入(value: unknown): { character: 角色; speed: number; moveX: number; moveY: number; actions: Array<角色动作 | 'exitSwim'>; vehicleMode: 'person' | 'car' | 'cyclist' | 'helicopter' | 'boat' | 'swim' | 'diving' | 'parachute'; vehicleId: string | null } {
  const data = value && typeof value === 'object' ? value as Record<string, unknown> : {};
  const number = (key: string, 上限 = 1) => typeof data[key] === 'number' && Number.isFinite(data[key]) && Math.abs(data[key] as number) <= 上限 ? data[key] as number : 0;
  const 移动标志 = typeof data.移动 === 'boolean' ? (data.移动 ? 1 : 0) : number('移动');
  const moveX = 移动标志 !== 0 ? 移动标志 : number('moveX');
  const 冲刺 = data.冲刺 === true;
  const speed = typeof data.speed === 'number' && Number.isFinite(data.speed) && (data.speed < 0 || data.speed > 52) ? 0 : number('speed', 52) || (冲刺 ? 10 : 0);
  const actions = Array.isArray(data.actions) ? [...new Set(data.actions.filter((action): action is 角色动作 | 'exitSwim' => typeof action === 'string' && (白名单.has(action as 角色动作) || action === 'exitSwim')))].slice(0, 8) : [];
  return { character: data.character === 'jason' ? 'jason' : 'lucia', speed, moveX, moveY: number('moveY'), actions, vehicleMode: data.vehicleMode === 'swim' || data.vehicleMode === 'parachute' || data.vehicleMode === 'diving' ? data.vehicleMode : typeof data.vehicleMode === 'string' && 移动模式.has(data.vehicleMode) ? data.vehicleMode as 'car' | 'cyclist' | 'helicopter' | 'boat' : 'person', vehicleId: typeof data.vehicleId === 'string' && data.vehicleId.length > 0 && data.vehicleId.length <= 64 ? data.vehicleId : null };
}
export function 求解角色动作(input: 动作输入, 当前: Readonly<动作状态>, now: number): 动作状态 {
  const 时间 = Number.isFinite(now) ? Math.max(0, now) : 0;
  const 角色 = input.character === 'jason' ? 'jason' : 当前.角色 === 'jason' ? 'jason' : 'lucia';
  const 创建 = (动作: 角色动作, 锁到 = 0, 短动作开始 = 0): 动作状态 => ({ 动作, 角色, speed: Math.max(0, Math.min(52, input.speed || 0)), 锁到, 短动作开始, 已上车: 当前.已上车, 已潜泳: 当前.已潜泳 });
  if (input.health !== undefined && input.health <= 0 || 当前.动作 === 'death') return 创建('death', Infinity);
  const 进入 = 在持续(input, 'enterVehicle');
  const 离开 = 在持续(input, 'exitVehicle');
  if (进入 && !当前.已上车) return { ...创建('enterVehicle', 时间 + 1200, 时间), 已上车: true };
  if (离开 && 当前.已上车) return { ...创建('exitVehicle', 时间 + 1200, 时间), 已上车: false };
  if (input.vehicleMode !== 'person') {
    if (input.vehicleMode === 'diving' || input.vehicleMode === 'swim') return 创建('swim');
    return 创建(input.vehicleId && (input.vehicleSeat === undefined || input.vehicleSeat === 'driver') && (input.moveX || input.moveY || input.speed > 0) ? 'vehicleDrive' : 'vehiclePassenger');
  }
  if (input.vehicleId) return 创建((input.vehicleSeat === undefined || input.vehicleSeat === 'driver') && (input.moveX || input.moveY || input.speed > 0) ? 'vehicleDrive' : 'vehiclePassenger');
  const 潜泳 = 在持续(input, 'swim');
  const 离开潜泳 = 在持续(input, 'exitSwim');
  if (潜泳 || 当前.已潜泳 && !离开潜泳) return { ...创建('swim'), 已潜泳: 当前.已潜泳 || 潜泳 };
  if (离开潜泳) return { ...创建('idle'), 已潜泳: false };
  const 强制动作: readonly 角色动作[] = ['meleeLeft', 'meleeRight', 'meleeKick', 'hit', 'reload', 'fire', 'jump', 'wave'];
  const 强制 = 强制动作.find(action => 在持续(input, action));
  if (强制 && (!短动作(当前.动作) || 动作优先级[强制] > 动作优先级[当前.动作] || 时间 >= 当前.锁到)) return 创建(强制, 时间 + (短动作时长毫秒[强制] ?? 0), 时间);
  if (短动作(当前.动作) && 时间 < 当前.锁到) return 创建(当前.动作, 当前.锁到, 当前.短动作开始);
  if (input.reloadUntil !== undefined && input.reloadUntil > 时间) return 创建('reload', input.reloadUntil);
  if (input.lastFireAt !== undefined && input.lastFireAt + 200 > 时间) return 创建('fire', input.lastFireAt + 200);
  if (在持续(input, 'climb')) return 创建('climb');
  if (在持续(input, 'crouch')) return 创建('crouch');
  if (在持续(input, 'aim')) return 创建('aim');
  if (input.moveX || input.moveY || input.speed > 0) return 创建(input.speed >= 步行速度阈值.sprinting ? 'sprint' : input.speed >= 步行速度阈值.running ? 'run' : 'walk');
  return 创建('idle');
}
export function 创建动作状态(角色: 角色 = 'lucia'): 动作状态 { return { 动作: 'idle', 角色, speed: 0, 锁到: 0, 短动作开始: 0, 已上车: false, 已潜泳: false }; }
export function 清洗动作(value: unknown): 角色动作 { return 规范化动作(value); }
export class 角色动作状态机 {
  private 状态 = 创建动作状态();
  private readonly 角色: 角色;
  private readonly 时钟: () => number;
  constructor(character: unknown = 'lucia', 时钟?: () => number) { this.角色 = character === 'jason' ? 'jason' : 'lucia'; this.状态 = { ...this.状态, 角色: this.角色 }; this.时钟 = 时钟 ?? (() => Date.now()); }
  当前状态(): { 动作: string; 角色: 角色; speed: number } { return { 动作: this.状态.动作, 角色: this.状态.角色, speed: this.状态.speed }; }
  推进(value: unknown, 毫秒: number): { 动作: string; 角色: 角色; speed: number } { const input = 解析角色动作输入(value); const now = this.时钟() + (Number.isFinite(毫秒) ? Math.max(0, 毫秒) : 0); this.状态 = 求解角色动作({ ...input, character: this.角色 }, this.状态, now); return this.当前状态(); }
}
export function 当前动作播放(动作: 角色动作): string { return 动作播放映射[动作]; }
