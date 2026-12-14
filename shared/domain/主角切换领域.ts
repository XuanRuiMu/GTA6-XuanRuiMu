export type 主角代号 = 'jason' | 'lucia';

export const 主角代号列表: readonly 主角代号[] = Object.freeze(['lucia', 'jason'] as const);

export const 主角切换冷却毫秒 = 8000;

export type 位置快照 = Readonly<{ x: number; y: number; z: number }>;

export type 通缉快照 = Readonly<{ 等级: number; 热度: number }>;

export type 携行快照 = Readonly<Record<string, readonly string[]>>;

export type 主角档案 = Readonly<{
  位置: 位置快照;
  生命: number;
  通缉: 通缉快照;
  携行: 携行快照;
  现金: number;
}>;

export type 主角档案表 = Readonly<Partial<Record<主角代号, 主角档案>>>;

export type 切换拒绝码 = '通缉中' | '任务中' | '车内' | '冷却中' | '目标不存在' | '已是当前' | '死亡中';

export type 切换条件 = Readonly<{
  当前: string;
  目标: string;
  现在: number;
  冷却截止: number;
  通缉等级: number;
  任务中: boolean;
  车内: boolean;
  存活?: boolean;
  档案表: 主角档案表;
  当前状态?: 主角档案;
}>;

export type 切换判定 = Readonly<{ 可切换: true; 拒绝码: null }> | Readonly<{ 可切换: false; 拒绝码: 切换拒绝码 }>;

export type 切换结果 = Readonly<{
  成功: boolean;
  拒绝码: 切换拒绝码 | null;
  当前主角: string;
  档案表: 主角档案表;
  生效档案: 主角档案 | null;
  冷却截止: number;
}>;

export function 是主角代号(值: unknown): 值 is 主角代号 {
  return 值 === 'jason' || 值 === 'lucia';
}

export function 另一主角(当前: 主角代号): 主角代号 {
  return 当前 === 'jason' ? 'lucia' : 'jason';
}

export function 主角名称键(编号: 主角代号): string {
  return `双主角.名称.${编号}`;
}

export function 切换拒绝提示键(码: 切换拒绝码): string {
  return `双主角.拒绝.${码}`;
}

function 有限量(值: unknown, 兜底: number): number {
  return typeof 值 === 'number' && Number.isFinite(值) ? 值 : 兜底;
}

function 夹量(值: number, 下限: number, 上限: number): number {
  return Math.max(下限, Math.min(上限, 值));
}

function 规范位置(原始: unknown): 位置快照 | null {
  if (!原始 || typeof 原始 !== 'object' || Array.isArray(原始)) return null;
  const 源 = 原始 as Record<string, unknown>;
  if (源.x === undefined && 源.y === undefined && 源.z === undefined) return null;
  return { x: 有限量(源.x, 0), y: 有限量(源.y, 0), z: 有限量(源.z, 0) };
}

function 规范携行(原始: unknown): 携行快照 {
  if (!原始 || typeof 原始 !== 'object' || Array.isArray(原始)) return {};
  const 结果: Record<string, readonly string[]> = {};
  for (const [类别, 值] of Object.entries(原始 as Record<string, unknown>)) {
    if (类别.length === 0 || 类别.length > 16) continue;
    if (!Array.isArray(值)) continue;
    const 武器 = [...new Set(值.filter((项): 项 is string => typeof 项 === 'string' && 项.length > 0 && 项.length <= 32))];
    结果[类别] = Object.freeze(武器);
  }
  return Object.freeze(结果);
}

export function 规范主角档案(原始: unknown): 主角档案 | null {
  if (!原始 || typeof 原始 !== 'object' || Array.isArray(原始)) return null;
  const 源 = 原始 as Record<string, unknown>;
  const 位置 = 规范位置(源.位置);
  if (!位置) return null;
  const 通缉源 = 源.通缉 && typeof 源.通缉 === 'object' && !Array.isArray(源.通缉) ? 源.通缉 as Record<string, unknown> : {};
  return {
    位置: Object.freeze(位置),
    生命: 夹量(Math.round(有限量(源.生命, 100)), 0, 100),
    通缉: Object.freeze({ 等级: 夹量(Math.round(有限量(通缉源.等级, 0)), 0, 6), 热度: 夹量(Math.round(有限量(通缉源.热度, 0)), 0, 100) }),
    携行: 规范携行(源.携行),
    现金: Math.max(0, Math.round(有限量(源.现金, 0)))
  };
}

export function 判定主角切换(条件: 切换条件): 切换判定 {
  if (!是主角代号(条件.目标)) return { 可切换: false, 拒绝码: '目标不存在' };
  if (条件.目标 === 条件.当前) return { 可切换: false, 拒绝码: '已是当前' };
  if (!条件.档案表[条件.目标]) return { 可切换: false, 拒绝码: '目标不存在' };
  if (条件.通缉等级 > 0) return { 可切换: false, 拒绝码: '通缉中' };
  if (条件.任务中) return { 可切换: false, 拒绝码: '任务中' };
  if (条件.车内) return { 可切换: false, 拒绝码: '车内' };
  if (条件.存活 === false) return { 可切换: false, 拒绝码: '死亡中' };
  if (条件.现在 < 条件.冷却截止) return { 可切换: false, 拒绝码: '冷却中' };
  return { 可切换: true, 拒绝码: null };
}

export function 执行主角切换(条件: 切换条件): 切换结果 {
  const 判定 = 判定主角切换(条件);
  if (!判定.可切换) {
    return { 成功: false, 拒绝码: 判定.拒绝码, 当前主角: 条件.当前, 档案表: 条件.档案表, 生效档案: null, 冷却截止: 条件.冷却截止 };
  }
  const 当前 = 条件.当前 as 主角代号;
  const 目标 = 条件.目标 as 主角代号;
  const 留下 = 条件.当前状态 ?? 条件.档案表[当前] ?? null;
  const 档案表: 主角档案表 = 留下 ? { ...条件.档案表, [当前]: 留下 } : 条件.档案表;
  return { 成功: true, 拒绝码: null, 当前主角: 目标, 档案表, 生效档案: 档案表[目标] ?? null, 冷却截止: 条件.现在 + 主角切换冷却毫秒 };
}

export type 输入主角对齐 = Readonly<{ 目标: 主角代号 | null; 切换: boolean; 告警: boolean }>;

export function 对齐输入主角(当前: unknown, 输入: unknown): 输入主角对齐 {
  const 源 = 输入 && typeof 输入 === 'object' ? 输入 as Record<string, unknown> : {};
  const 值 = 源.character;
  if (值 === undefined || 值 === null) return { 目标: null, 切换: false, 告警: 源.characterInvalid === true };
  if (!是主角代号(值)) return { 目标: null, 切换: false, 告警: true };
  if (值 === 当前) return { 目标: 值, 切换: false, 告警: false };
  return { 目标: 值, 切换: true, 告警: false };
}

export function 解析外观切换(详情: unknown, 当前: unknown): Readonly<{ 类型: 主角代号; 变化: boolean }> | null {
  const 源 = 详情 && typeof 详情 === 'object' ? 详情 as Record<string, unknown> : {};
  if (!是主角代号(源.character)) return null;
  return { 类型: 源.character, 变化: 源.character !== 当前 };
}
