import { 取物品定义, 武器物品编号 } from './物品定义.js';
import { 近战基础表, 轻击段表, 重击定义, type 近战招式 } from './近战领域.js';

export type 武器编号 = (typeof 武器物品编号)[number];
export const 武器顺序: readonly 武器编号[] = 武器物品编号;
export interface 武器定义 {
  id: 武器编号;
  nameKey: string;
  damage: number;
  rpm: number;
  magazine: number;
  range: number;
  spreadDeg: number;
  reloadSeconds: number;
  切换Seconds: number;
  pellets: number;
  automatic: boolean;
}
type 武器参数 = Omit<武器定义, 'id' | 'nameKey'>;
const 参数表: Readonly<Record<武器编号, 武器参数>> = {
  fists: { damage: 15, rpm: 0, magazine: 0, range: 1.5, spreadDeg: 0, reloadSeconds: 0, 切换Seconds: 0.15, pellets: 1, automatic: false },
  pistol: { damage: 25, rpm: 300, magazine: 12, range: 60, spreadDeg: 1.5, reloadSeconds: 1.5, 切换Seconds: 0.25, pellets: 1, automatic: false },
  smg: { damage: 18, rpm: 800, magazine: 30, range: 45, spreadDeg: 3, reloadSeconds: 1.8, 切换Seconds: 0.35, pellets: 1, automatic: true },
  shotgun: { damage: 12, rpm: 70, magazine: 8, range: 20, spreadDeg: 8, reloadSeconds: 2.5, 切换Seconds: 0.4, pellets: 8, automatic: false },
  rifle: { damage: 30, rpm: 600, magazine: 30, range: 90, spreadDeg: 2, reloadSeconds: 2.2, 切换Seconds: 0.35, pellets: 1, automatic: true },
  sniper: { damage: 200, rpm: 40, magazine: 5, range: 300, spreadDeg: 0, reloadSeconds: 2.5, 切换Seconds: 0.45, pellets: 1, automatic: false },
  grenade: { damage: 70, rpm: 45, magazine: 1, range: 26, spreadDeg: 3, reloadSeconds: 1, 切换Seconds: 0.5, pellets: 1, automatic: false }
};
export const 武器表: Readonly<Record<武器编号, 武器定义>> = Object.freeze(Object.fromEntries(
  武器顺序.map(id => [id, Object.freeze({ id, nameKey: 取物品定义(id)?.名称键 ?? id, ...参数表[id] })])
)) as Readonly<Record<武器编号, 武器定义>>;
export function 是武器编号(value: unknown): value is 武器编号 {
  return typeof value === 'string' && Object.hasOwn(武器表, value);
}
export function 射击间隔(weapon: 武器定义): number {
  if (weapon.id === 'fists') return 0.6;
  return weapon.rpm > 0 ? 60 / weapon.rpm : 0.6;
}

export function 切换时长(weapon: 武器定义): number {
  return Number.isFinite(weapon.切换Seconds) && weapon.切换Seconds >= 0 ? weapon.切换Seconds : 0.3;
}

export type { 近战招式 } from './近战领域.js';
export { 是近战招式 } from './近战领域.js';
export interface 近战招式定义 {
  伤害: number;
  冷却毫秒: number;
  距离米: number;
  半角弧度: number;
}
export const 近战招式表: Readonly<Record<近战招式, 近战招式定义>> = Object.freeze({
  轻击: Object.freeze({ 伤害: 轻击段表[0].伤害, 冷却毫秒: 近战基础表.轻击.冷却毫秒, 距离米: 近战基础表.轻击.距离米, 半角弧度: 近战基础表.轻击.半角弧度 }),
  重击: Object.freeze({ 伤害: 重击定义.伤害, 冷却毫秒: 近战基础表.重击.冷却毫秒, 距离米: 近战基础表.重击.距离米, 半角弧度: 近战基础表.重击.半角弧度 })
});
