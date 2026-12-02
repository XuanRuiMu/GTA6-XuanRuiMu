export type 快照拒收原因 =
  | '不是对象'
  | '缺少基础字段'
  | '自身数据非法'
  | '玩家列表非法'
  | '实体列表非法'
  | '任务列表非法'
  | '数值越界'
  | '文本超长';

export interface 快照校验结果 {
  ok: boolean;
  原因?: 快照拒收原因;
  明细?: string;
}

export const 快照最大玩家数 = 64;
export const 快照最大实体数 = 4096;
export const 快照最大任务数 = 512;
export const 快照最大文本长度 = 120;
export const 快照最大坐标绝对值 = 20000;
export const 快照最大金额 = 1e12;

const 有限 = (值: unknown): 值 is number => typeof 值 === 'number' && Number.isFinite(值);

function 检查坐标(值: unknown, 允许缺失: boolean): 快照校验结果 {
  if (值 === undefined || 值 === null) return 允许缺失 ? { ok: true } : { ok: false, 原因: '缺少基础字段', 明细: '位置缺失' };
  if (typeof 值 !== 'object' || Array.isArray(值)) return { ok: false, 原因: '自身数据非法', 明细: '位置不是对象' };
  const 坐标 = 值 as Record<string, unknown>;
  if (!有限(坐标.x) || !有限(坐标.z)) return { ok: false, 原因: '自身数据非法', 明细: '坐标不是有限数' };
  if (Math.abs(坐标.x) > 快照最大坐标绝对值 || Math.abs(坐标.z) > 快照最大坐标绝对值) return { ok: false, 原因: '数值越界', 明细: '坐标超出世界范围' };
  if (坐标.y !== undefined && !有限(坐标.y)) return { ok: false, 原因: '自身数据非法', 明细: '高度不是有限数' };
  return { ok: true };
}

function 检查文本(值: unknown): 快照校验结果 {
  if (值 === undefined) return { ok: true };
  if (typeof 值 !== 'string') return { ok: false, 原因: '自身数据非法', 明细: '文本字段不是字符串' };
  if (值.length > 快照最大文本长度) return { ok: false, 原因: '文本超长', 明细: `文本长度 ${值.length}` };
  return { ok: true };
}

export function 校验世界快照(原始: unknown): 快照校验结果 {
  if (!原始 || typeof 原始 !== 'object' || Array.isArray(原始)) return { ok: false, 原因: '不是对象' };
  const 快照 = 原始 as Record<string, unknown>;
  if (!有限(快照.tick)) return { ok: false, 原因: '缺少基础字段', 明细: 'tick' };
  if (!Array.isArray(快照.players)) return { ok: false, 原因: '玩家列表非法' };
  if (快照.players.length > 快照最大玩家数) return { ok: false, 原因: '玩家列表非法', 明细: '玩家人数超限' };
  if (!Array.isArray(快照.entities)) return { ok: false, 原因: '实体列表非法' };
  if (快照.entities.length > 快照最大实体数) return { ok: false, 原因: '实体列表非法', 明细: '实体数量超限' };
  for (const 玩家 of 快照.players) {
    if (!玩家 || typeof 玩家 !== 'object' || Array.isArray(玩家)) return { ok: false, 原因: '玩家列表非法', 明细: '玩家项不是对象' };
    const 项 = 玩家 as Record<string, unknown>;
    if (typeof 项.id !== 'string' || 项.id.length === 0 || 项.id.length > 快照最大文本长度) return { ok: false, 原因: '玩家列表非法', 明细: '玩家 id' };
    const 坐标 = 检查坐标(项.position, true);
    if (!坐标.ok) return 坐标;
  }
  if (快照.self !== undefined) {
    if (!快照.self || typeof 快照.self !== 'object' || Array.isArray(快照.self)) return { ok: false, 原因: '自身数据非法' };
    const 自己 = 快照.self as Record<string, unknown>;
    const 坐标 = 检查坐标(自己.position, true);
    if (!坐标.ok) return 坐标;
    if (自己.cash !== undefined && (!有限(自己.cash) || Math.abs(自己.cash) > 快照最大金额)) return { ok: false, 原因: '数值越界', 明细: '现金' };
    if (自己.health !== undefined && (!有限(自己.health) || 自己.health < 0 || 自己.health > 1000)) return { ok: false, 原因: '数值越界', 明细: '血量' };
    const 名称 = 检查文本(自己.displayName);
    if (!名称.ok) return 名称;
    if (自己.收藏 !== undefined && !Array.isArray(自己.收藏)) return { ok: false, 原因: '自身数据非法', 明细: '收藏列表不是数组' };
  }
  if (快照.missions !== undefined && !Array.isArray(快照.missions)) return { ok: false, 原因: '任务列表非法' };
  if (Array.isArray(快照.missions) && 快照.missions.length > 快照最大任务数) return { ok: false, 原因: '任务列表非法', 明细: '任务数量超限' };
  if (快照.room !== undefined && (typeof 快照.room !== 'object' || 快照.room === null || Array.isArray(快照.room))) return { ok: false, 原因: '缺少基础字段', 明细: 'room 不是对象' };
  return { ok: true };
}

export function 校验服务端消息(原始: unknown): 快照校验结果 {
  if (!原始 || typeof 原始 !== 'object' || Array.isArray(原始)) return { ok: false, 原因: '不是对象' };
  const 消息 = 原始 as Record<string, unknown>;
  if (typeof 消息.type !== 'string') return { ok: false, 原因: '缺少基础字段', 明细: 'type' };
  if (消息.type === 'snapshot') return 校验世界快照(消息);
  if (消息.type === 'welcome') {
    const 快照 = 校验世界快照(消息.snapshot);
    if (!快照.ok) return 快照;
    if (typeof 消息.playerId !== 'string' || 消息.playerId.length === 0) return { ok: false, 原因: '缺少基础字段', 明细: 'playerId' };
    if (typeof 消息.sessionToken !== 'string') return { ok: false, 原因: '缺少基础字段', 明细: 'sessionToken' };
    return { ok: true };
  }
  if (消息.type === 'event') {
    if (typeof 消息.type === 'string' && (消息.payload !== undefined) && (typeof 消息.payload !== 'object' || 消息.payload === null)) return { ok: false, 原因: '自身数据非法', 明细: 'payload' };
    return { ok: true };
  }
  return { ok: true };
}
