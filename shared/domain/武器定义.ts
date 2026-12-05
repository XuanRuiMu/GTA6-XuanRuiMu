export type 武器编号 = 'fists' | 'pistol' | 'smg' | 'shotgun' | 'rifle' | 'sniper' | 'grenade';
export const 武器顺序: readonly 武器编号[] = ['fists', 'pistol', 'smg', 'shotgun', 'rifle', 'sniper', 'grenade'];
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
export const 武器表: Readonly<Record<武器编号, 武器定义>> = {
  fists: { id: 'fists', nameKey: '武器.拳头', damage: 15, rpm: 0, magazine: 0, range: 1.5, spreadDeg: 0, reloadSeconds: 0, 切换Seconds: 0.15, pellets: 1, automatic: false },
  pistol: { id: 'pistol', nameKey: '武器.手枪', damage: 25, rpm: 300, magazine: 12, range: 60, spreadDeg: 1.5, reloadSeconds: 1.5, 切换Seconds: 0.25, pellets: 1, automatic: false },
  smg: { id: 'smg', nameKey: '武器.冲锋枪', damage: 18, rpm: 800, magazine: 30, range: 45, spreadDeg: 3, reloadSeconds: 1.8, 切换Seconds: 0.35, pellets: 1, automatic: true },
  shotgun: { id: 'shotgun', nameKey: '武器.霰弹枪', damage: 12, rpm: 70, magazine: 8, range: 20, spreadDeg: 8, reloadSeconds: 2.5, 切换Seconds: 0.4, pellets: 8, automatic: false },
  rifle: { id: 'rifle', nameKey: '武器.突击步枪', damage: 30, rpm: 600, magazine: 30, range: 90, spreadDeg: 2, reloadSeconds: 2.2, 切换Seconds: 0.35, pellets: 1, automatic: true },
  sniper: { id: 'sniper', nameKey: '武器.狙击步枪', damage: 200, rpm: 40, magazine: 5, range: 300, spreadDeg: 0, reloadSeconds: 2.5, 切换Seconds: 0.45, pellets: 1, automatic: false },
  grenade: { id: 'grenade', nameKey: '武器.手雷', damage: 70, rpm: 45, magazine: 1, range: 26, spreadDeg: 3, reloadSeconds: 1, 切换Seconds: 0.5, pellets: 1, automatic: false }
};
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

export type 近战招式 = '轻击' | '重击';
export interface 近战招式定义 {
  伤害: number;
  冷却毫秒: number;
  距离米: number;
  半角弧度: number;
}
export const 近战招式表: Readonly<Record<近战招式, 近战招式定义>> = Object.freeze({
  轻击: Object.freeze({ 伤害: 15, 冷却毫秒: 600, 距离米: 1.8, 半角弧度: Math.PI / 3 }),
  重击: Object.freeze({ 伤害: 27, 冷却毫秒: 1000, 距离米: 1.9, 半角弧度: Math.PI / 4 })
});
export function 是近战招式(value: unknown): value is 近战招式 {
  return value === '轻击' || value === '重击';
}
