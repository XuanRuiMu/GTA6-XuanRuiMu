import { 取物品定义, 武器物品编号 } from './物品定义.js';
import { 近战基础表, 轻击段表, 重击定义, type 近战招式 } from './近战领域.js';

export type 武器编号 = (typeof 武器物品编号)[number];
export const 武器顺序: readonly 武器编号[] = 武器物品编号;

export type 武器携行类别 = '空手' | '手枪' | '长枪' | '近战' | '爆炸物' | '装备';

export const 携行类别顺序: readonly 武器携行类别[] = Object.freeze(['空手', '手枪', '长枪', '近战', '爆炸物', '装备']);

export const 携行容量: Readonly<Record<武器携行类别, number>> = Object.freeze({
  空手: 1,
  手枪: 2,
  长枪: 2,
  近战: 1,
  爆炸物: 1,
  装备: 1
});

export const 武器携行类别表: Readonly<Record<武器编号, 武器携行类别>> = Object.freeze({
  fists: '空手',
  pistol: '手枪',
  smg: '手枪',
  shotgun: '长枪',
  rifle: '长枪',
  sniper: '长枪',
  grenade: '爆炸物'
});

export interface 武器定义 {
  id: 武器编号;
  nameKey: string;
  携行类别: 武器携行类别;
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

export type 携行配置 = Partial<Record<武器携行类别, readonly 武器编号[]>>;

export type 携行异常原因 = '超限' | '未拥有' | '类别不符' | '未知武器' | '重复' | '格式' | '未知类别';

export type 携行异常 = { 类别: 武器携行类别 | '未知'; 武器: string; 原因: 携行异常原因 };

export type 携行校验 = { 合法: boolean; 异常: 携行异常[] };

type 武器参数 = Omit<武器定义, 'id' | 'nameKey' | '携行类别'>;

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
  武器顺序.map(id => [id, Object.freeze({
    id,
    nameKey: 取物品定义(id)?.名称键 ?? id,
    携行类别: 武器携行类别表[id],
    ...参数表[id]
  })])
)) as Readonly<Record<武器编号, 武器定义>>;

export function 是武器编号(value: unknown): value is 武器编号 {
  return typeof value === 'string' && Object.hasOwn(武器表, value);
}

export function 取携行类别(value: unknown): 武器携行类别 | null {
  return 是武器编号(value) ? 武器携行类别表[value] : null;
}

function 安全文本(值: unknown): string {
  if (typeof 值 === 'string') return 值;
  if (typeof 值 === 'number' || typeof 值 === 'boolean' || typeof 值 === 'bigint') return String(值);
  if (值 === null) return 'null';
  if (值 === undefined) return 'undefined';
  try {
    const 文本 = JSON.stringify(值);
    return typeof 文本 === 'string' ? 文本 : Object.prototype.toString.call(值);
  } catch {
    return '[不可序列化]';
  }
}

function 拥有集(拥有表: unknown): Set<武器编号> {
  const 来源 = 拥有表 && typeof 拥有表 === 'object' && !Array.isArray(拥有表) ? 拥有表 as Record<string, unknown> : {};
  const 集 = new Set<武器编号>(['fists']);
  for (const 编号 of 武器顺序) {
    if (!Object.hasOwn(来源, 编号)) continue;
    const 值 = 来源[编号];
    if (值 === true || (值 !== null && typeof 值 === 'object' && !Array.isArray(值))) 集.add(编号);
  }
  return 集;
}

function 类别候选(类别: 武器携行类别, 拥有: Set<武器编号>): 武器编号[] {
  return 武器顺序.filter(编号 => 武器携行类别表[编号] === 类别 && 拥有.has(编号));
}

function 首选当前(候选: 武器编号[], 当前武器: unknown): 武器编号[] {
  if (!是武器编号(当前武器)) return 候选;
  const 位 = 候选.indexOf(当前武器);
  if (位 <= 0) return 候选;
  return [当前武器, ...候选.slice(0, 位), ...候选.slice(位 + 1)];
}

function 取配置表(配置: unknown): Record<string, unknown> | null {
  return 配置 && typeof 配置 === 'object' && !Array.isArray(配置) ? 配置 as Record<string, unknown> : null;
}

function 有配置键(来源: Record<string, unknown> | null): boolean {
  return 来源 !== null && 携行类别顺序.some(类别 => Object.hasOwn(来源, 类别));
}

function 整理列表(
  值: unknown,
  类别: 武器携行类别,
  拥有: Set<武器编号>,
  异常?: 携行异常[]
): 武器编号[] {
  if (值 !== undefined && !Array.isArray(值)) {
    异常?.push({ 类别, 武器: 安全文本(值), 原因: '格式' });
    return [];
  }
  const 列表 = Array.isArray(值) ? 值 : [];
  const 结果: 武器编号[] = [];
  for (const 项 of 列表) {
    if (!是武器编号(项)) {
      异常?.push({ 类别, 武器: 安全文本(项), 原因: '未知武器' });
      continue;
    }
    if (武器携行类别表[项] !== 类别) {
      异常?.push({ 类别, 武器: 项, 原因: '类别不符' });
      continue;
    }
    if (!拥有.has(项)) {
      异常?.push({ 类别, 武器: 项, 原因: '未拥有' });
      continue;
    }
    if (结果.includes(项)) {
      异常?.push({ 类别, 武器: 项, 原因: '重复' });
      continue;
    }
    if (结果.length >= 携行容量[类别]) {
      异常?.push({ 类别, 武器: 项, 原因: '超限' });
      continue;
    }
    结果.push(项);
  }
  return 结果;
}

export function 计算携行(拥有表: unknown, 当前武器?: unknown): 携行配置 {
  const 拥有 = 拥有集(拥有表);
  const 当前 = 是武器编号(当前武器) && 拥有.has(当前武器) ? 当前武器 : null;
  const 结果: Partial<Record<武器携行类别, readonly 武器编号[]>> = {};
  for (const 类别 of 携行类别顺序) {
    const 候选 = 首选当前(类别候选(类别, 拥有), 当前);
    结果[类别] = Object.freeze(候选.slice(0, 携行容量[类别]));
  }
  return Object.freeze(结果);
}

export function 规范携行(拥有表: unknown, 配置?: unknown, 当前武器?: unknown): 携行配置 {
  const 来源 = 取配置表(配置);
  if (!来源 || !有配置键(来源)) return 计算携行(拥有表, 当前武器);
  const 拥有 = 拥有集(拥有表);
  const 默认 = 计算携行(拥有表, 当前武器);
  const 结果: Partial<Record<武器携行类别, readonly 武器编号[]>> = {};
  for (const 类别 of 携行类别顺序) {
    const 原始 = Object.hasOwn(来源, 类别) ? 来源[类别] : undefined;
    结果[类别] = Array.isArray(原始)
      ? Object.freeze(整理列表(原始, 类别, 拥有))
      : 默认[类别] ?? Object.freeze([]);
  }
  if (!(结果.空手 ?? []).includes('fists')) 结果.空手 = Object.freeze(['fists']);
  return Object.freeze(结果);
}

export function 校验携行(拥有表: unknown, 配置: unknown): 携行校验 {
  const 来源 = 取配置表(配置);
  if (!来源) return { 合法: false, 异常: [{ 类别: '空手', 武器: '', 原因: '格式' }] };
  const 拥有 = 拥有集(拥有表);
  const 异常: 携行异常[] = [];
  const 已见 = new Set<武器编号>();
  for (const 键 of Object.keys(来源)) {
    if (!携行类别顺序.includes(键 as 武器携行类别)) {
      异常.push({ 类别: '未知', 武器: 键, 原因: '未知类别' });
    }
  }
  for (const 类别 of 携行类别顺序) {
    const 有 = Object.hasOwn(来源, 类别);
    const 原始 = 有 ? 来源[类别] : undefined;
    if (有 && !Array.isArray(原始)) {
      异常.push({ 类别, 武器: 安全文本(原始), 原因: '格式' });
      continue;
    }
    const 列表 = Array.isArray(原始) ? 原始 : [];
    let 已收 = 0;
    for (const 项 of 列表) {
      if (!是武器编号(项)) {
        异常.push({ 类别, 武器: 安全文本(项), 原因: '未知武器' });
        continue;
      }
      if (武器携行类别表[项] !== 类别) {
        异常.push({ 类别, 武器: 项, 原因: '类别不符' });
        continue;
      }
      if (!拥有.has(项)) {
        异常.push({ 类别, 武器: 项, 原因: '未拥有' });
        continue;
      }
      if (已见.has(项)) {
        异常.push({ 类别, 武器: 项, 原因: '重复' });
        continue;
      }
      if (已收 >= 携行容量[类别]) {
        异常.push({ 类别, 武器: 项, 原因: '超限' });
        continue;
      }
      已见.add(项);
      已收 += 1;
    }
  }
  return { 合法: 异常.length === 0, 异常 };
}

export function 携行武器(配置: unknown, 拥有表?: unknown): 武器编号[] {
  const 来源 = 取配置表(配置);
  if (!来源) return [];
  const 拥有 = 拥有表 === undefined ? new Set<武器编号>(武器顺序) : 拥有集(拥有表);
  const 结果: 武器编号[] = [];
  for (const 类别 of 携行类别顺序) {
    if (!Object.hasOwn(来源, 类别)) continue;
    const 列表 = 整理列表(来源[类别], 类别, 拥有);
    for (const 编号 of 列表) if (!结果.includes(编号)) 结果.push(编号);
  }
  return 结果;
}

export function 是否携行(配置: unknown, 武器: unknown, 拥有表?: unknown): boolean {
  return 是武器编号(武器) && 携行武器(配置, 拥有表).includes(武器);
}

export type 长枪位置 = '背带' | '手持';

export type 长枪可见项 = { 武器: 武器编号; 位置: 长枪位置 };

export function 长枪可见性(配置: unknown, 当前武器?: unknown, 拥有表?: unknown): 长枪可见项[] {
  const 长枪们 = 携行武器(配置, 拥有表).filter(编号 => 武器携行类别表[编号] === '长枪');
  if (长枪们.length === 0) return [];
  const 手持 = 是武器编号(当前武器) && 长枪们.includes(当前武器) ? 当前武器 : null;
  return 长枪们.map(编号 => ({ 武器: 编号, 位置: 编号 === 手持 ? '手持' : '背带' }));
}

export function 长枪可见(配置: unknown, 当前武器?: unknown, 拥有表?: unknown): boolean {
  return 长枪可见性(配置, 当前武器, 拥有表).length > 0;
}

export type 携行变更原因 = '未拥有' | '未携行' | '携行已满' | '已携行' | '空手不可存取' | '未知武器' | '类别不符' | null;

export type 携行变更 = { ok: boolean; 携行: 携行配置; 原因: 携行变更原因 };

export function 卸下携行(拥有表: unknown, 配置: unknown, 武器: unknown): 携行变更 {
  const 当前 = 规范携行(拥有表, 配置);
  if (!是武器编号(武器)) return { ok: false, 携行: 当前, 原因: '未知武器' };
  if (武器 === 'fists') return { ok: false, 携行: 当前, 原因: '空手不可存取' };
  const 类别 = 武器携行类别表[武器];
  const 列表 = 当前[类别] ?? [];
  if (!列表.includes(武器)) return { ok: false, 携行: 当前, 原因: '未携行' };
  const 下一 = { ...当前, [类别]: Object.freeze(列表.filter(编号 => 编号 !== 武器)) };
  return { ok: true, 携行: Object.freeze(下一), 原因: null };
}

export function 装上携行(拥有表: unknown, 配置: unknown, 武器: unknown): 携行变更 {
  const 当前 = 规范携行(拥有表, 配置);
  if (!是武器编号(武器)) return { ok: false, 携行: 当前, 原因: '未知武器' };
  if (武器 === 'fists') return { ok: false, 携行: 当前, 原因: '空手不可存取' };
  const 拥有 = 拥有集(拥有表);
  if (!拥有.has(武器)) return { ok: false, 携行: 当前, 原因: '未拥有' };
  const 类别 = 武器携行类别表[武器];
  const 列表 = 当前[类别] ?? [];
  if (列表.includes(武器)) return { ok: false, 携行: 当前, 原因: '已携行' };
  if (列表.length >= 携行容量[类别]) return { ok: false, 携行: 当前, 原因: '携行已满' };
  const 下一 = { ...当前, [类别]: Object.freeze([...列表, 武器]) };
  return { ok: true, 携行: Object.freeze(下一), 原因: null };
}

export function 替换携行(拥有表: unknown, 配置: unknown, 旧武器: unknown, 新武器: unknown): 携行变更 {
  const 当前 = 规范携行(拥有表, 配置);
  if (!是武器编号(旧武器) || !是武器编号(新武器)) return { ok: false, 携行: 当前, 原因: '未知武器' };
  if (旧武器 === 'fists' || 新武器 === 'fists') return { ok: false, 携行: 当前, 原因: '空手不可存取' };
  if (武器携行类别表[旧武器] !== 武器携行类别表[新武器]) return { ok: false, 携行: 当前, 原因: '类别不符' };
  const 拥有 = 拥有集(拥有表);
  if (!拥有.has(新武器)) return { ok: false, 携行: 当前, 原因: '未拥有' };
  const 类别 = 武器携行类别表[旧武器];
  const 列表 = 当前[类别] ?? [];
  const 位 = 列表.indexOf(旧武器);
  if (位 < 0) return { ok: false, 携行: 当前, 原因: '未携行' };
  if (列表.includes(新武器)) return { ok: false, 携行: 当前, 原因: '已携行' };
  const 下一列表 = [...列表];
  下一列表[位] = 新武器;
  const 下一 = { ...当前, [类别]: Object.freeze(下一列表) };
  return { ok: true, 携行: Object.freeze(下一), 原因: null };
}

export function 储物武器(拥有表: unknown, 配置: unknown): 武器编号[] {
  const 拥有 = 拥有集(拥有表);
  const 携行 = new Set(携行武器(配置, 拥有表));
  return 武器顺序.filter(编号 => 编号 !== 'fists' && 拥有.has(编号) && !携行.has(编号));
}

export function 携行余量(配置: unknown, 类别: 武器携行类别): number {
  const 已用 = 携行武器(配置).filter(编号 => 武器携行类别表[编号] === 类别).length;
  return Math.max(0, 携行容量[类别] - 已用);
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
