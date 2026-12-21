export type 暂停页签编号 = '地图' | '游戏' | '商店' | '帮助' | '摄影棚' | '设置';

export type 暂停页签定义项 = Readonly<{
  编号: 暂停页签编号;
  按钮id: string;
  页面id: string;
  标题键: string;
  图标id: string;
}>;

export const 暂停页签定义: readonly 暂停页签定义项[] = Object.freeze([
  Object.freeze({ 编号: '地图' as const, 按钮id: 'pause-tab-map', 页面id: 'pause-page-地图', 标题键: '暂停.地图', 图标id: 'i-map' }),
  Object.freeze({ 编号: '游戏' as const, 按钮id: 'pause-tab-game', 页面id: 'pause-page-游戏', 标题键: '暂停.游戏', 图标id: 'i-flag' }),
  Object.freeze({ 编号: '商店' as const, 按钮id: 'pause-tab-store', 页面id: 'pause-page-商店', 标题键: '暂停.商店', 图标id: 'i-bag' }),
  Object.freeze({ 编号: '帮助' as const, 按钮id: 'pause-tab-help', 页面id: 'pause-page-帮助', 标题键: '暂停.帮助', 图标id: 'i-chat' }),
  Object.freeze({ 编号: '摄影棚' as const, 按钮id: 'pause-tab-photo', 页面id: 'pause-page-摄影棚', 标题键: '暂停.摄影棚', 图标id: 'i-camera' }),
  Object.freeze({ 编号: '设置' as const, 按钮id: 'pause-tab-settings', 页面id: 'pause-page-设置', 标题键: '暂停.设置', 图标id: 'i-gear' })
] as const);

export const 暂停页签标题键 = (编号: 暂停页签编号): string => {
  const 定义 = 暂停页签定义.find(项 => 项.编号 === 编号) ?? 暂停页签定义[0];
  return 定义.标题键;
};

export function 下一个暂停页签(编号: unknown, 偏移: unknown): 暂停页签编号 {
  const 总数 = 暂停页签定义.length;
  const 序号 = 暂停页签定义.findIndex(定义 => 定义.编号 === String(编号));
  const 步 = Number.isFinite(Number(偏移)) ? Math.trunc(Number(偏移)) : 0;
  const 起点 = 序号 >= 0 ? 序号 : 0;
  return 暂停页签定义[((起点 + 步) % 总数 + 总数) % 总数].编号;
}

export type 存档项编号 = '保存游戏' | '加载游戏' | '新游戏';

export type 存档项定义项 = Readonly<{
  编号: 存档项编号;
  按钮id: string;
  标题键: string;
  说明键: string;
}>;

export const 游戏存档项定义: readonly 存档项定义项[] = Object.freeze([
  Object.freeze({ 编号: '保存游戏' as const, 按钮id: 'pause-save-game', 标题键: '暂停.保存游戏', 说明键: '暂停.保存游戏说明' }),
  Object.freeze({ 编号: '加载游戏' as const, 按钮id: 'pause-load-game', 标题键: '暂停.加载游戏', 说明键: '暂停.加载游戏说明' }),
  Object.freeze({ 编号: '新游戏' as const, 按钮id: 'pause-new-game', 标题键: '暂停.新游戏', 说明键: '暂停.新游戏说明' })
] as const);

export type 任务操作编号 = '重试检查点' | '重启任务' | '放弃任务';

export type 任务操作定义项 = Readonly<{
  编号: 任务操作编号;
  按钮id: string;
  标题键: string;
}>;

export const 游戏任务项定义: readonly 任务操作定义项[] = Object.freeze([
  Object.freeze({ 编号: '重试检查点' as const, 按钮id: 'pause-retry-checkpoint', 标题键: '暂停.重试检查点' }),
  Object.freeze({ 编号: '重启任务' as const, 按钮id: 'pause-restart-mission', 标题键: '暂停.重启任务' }),
  Object.freeze({ 编号: '放弃任务' as const, 按钮id: 'pause-quit-mission', 标题键: '暂停.放弃任务' })
] as const);

export type 重开可用状态 = { 重试检查点: boolean; 重启任务: boolean; 放弃任务: boolean };

export function 重开可用项(任务列表: ReadonlyArray<{ status?: unknown }> | null | undefined): 重开可用状态 {
  const 列表 = Array.isArray(任务列表) ? 任务列表 : [];
  const 失败 = 列表.some(任务 => 任务?.status === 'failed');
  const 进行中 = 列表.some(任务 => 任务?.status === 'active');
  return { 重试检查点: 失败, 重启任务: 进行中, 放弃任务: 进行中 || 失败 };
}

export type 存档闸门状态 = Readonly<{
  通缉等级: number;
  追捕中: boolean;
  任务进行中: boolean;
  战斗中: boolean;
  移动中: boolean;
  作弊: boolean;
}>;

export type 存档闸门原因 = '通缉' | '任务中' | '战斗中' | '移动中' | '作弊';

export const 存档闸门顺序: readonly 存档闸门原因[] = Object.freeze(['通缉', '任务中', '战斗中', '移动中', '作弊']);

export const 存档闸门原因键: Readonly<Record<存档闸门原因, string>> = Object.freeze({
  通缉: '存档.不可存.通缉',
  任务中: '存档.不可存.任务中',
  战斗中: '存档.不可存.战斗中',
  移动中: '存档.不可存.移动中',
  作弊: '存档.不可存.作弊'
});

const 有限值 = (值: unknown): number => {
  const 数 = Number(值);
  return Number.isFinite(数) ? 数 : 0;
};

export function 规范闸门状态(原始: unknown): 存档闸门状态 {
  const 源 = 原始 && typeof 原始 === 'object' ? 原始 as Record<string, unknown> : {};
  return {
    通缉等级: Math.max(0, 有限值(源.通缉等级)),
    追捕中: 源.追捕中 === true,
    任务进行中: 源.任务进行中 === true,
    战斗中: 源.战斗中 === true,
    移动中: 源.移动中 === true,
    作弊: 源.作弊 === true
  };
}

export function 不可存档原因(状态: 存档闸门状态): 存档闸门原因 | null {
  const 命中: Record<存档闸门原因, boolean> = {
    通缉: 状态.通缉等级 > 0 || 状态.追捕中,
    任务中: 状态.任务进行中,
    战斗中: 状态.战斗中,
    移动中: 状态.移动中,
    作弊: 状态.作弊
  };
  return 存档闸门顺序.find(原因 => 命中[原因]) ?? null;
}

export function 不可存档原因键(原始: unknown): string | null {
  const 原因 = 不可存档原因(规范闸门状态(原始));
  return 原因 ? 存档闸门原因键[原因] : null;
}

export type 槽位任务项 = Readonly<{ id?: unknown; 名称?: unknown; 章节?: unknown; 章内顺序?: unknown }>;

export type 最近完成任务项 = Readonly<{ id: string; 名称: string; 章节: number }>;

const 完成任务判据 = (值: unknown): boolean => Number(值) >= 2;

export function 最近完成任务(任务列表: unknown, 任务进度: unknown): 最近完成任务项 | null {
  const 列表 = Array.isArray(任务列表) ? 任务列表 as 槽位任务项[] : [];
  const 进度 = 任务进度 && typeof 任务进度 === 'object' ? 任务进度 as Record<string, unknown> : {};
  const 候选 = 列表.flatMap(项 => {
    const id = typeof 项?.id === 'string' ? 项.id : '';
    if (!id || !完成任务判据(进度[id])) return [];
    const 名称 = typeof 项.名称 === 'string' ? 项.名称.trim() : '';
    if (!名称) return [];
    return [{ id, 名称, 章节: Math.max(1, Math.trunc(有限值(项.章节) || 1)), 顺序: 有限值(项.章内顺序) }];
  });
  if (!候选.length) return null;
  候选.sort((甲, 乙) => 乙.章节 - 甲.章节 || 乙.顺序 - 甲.顺序 || (甲.id < 乙.id ? -1 : 甲.id > 乙.id ? 1 : 0));
  const { id, 名称, 章节 } = 候选[0];
  return { id, 名称, 章节 };
}

export function 任务完成度百分比(任务列表: unknown, 任务进度: unknown): number | null {
  const 列表 = Array.isArray(任务列表) ? 任务列表 as 槽位任务项[] : [];
  const 进度 = 任务进度 && typeof 任务进度 === 'object' ? 任务进度 as Record<string, unknown> : {};
  const 有效 = 列表.filter(项 => typeof 项?.id === 'string' && 项.id.length > 0).map(项 => String(项.id));
  if (!有效.length) return null;
  const 完成 = 有效.filter(id => 完成任务判据(进度[id])).length;
  return Math.max(0, Math.min(100, Math.round((完成 / 有效.length) * 100)));
}
