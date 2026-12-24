import { 解析目的地 } from '../domain/罪恶都市世界.js';
import { 座位清单, type 座位标识 } from '../domain/载具锚点.js';
import { 解析水域目的地 } from '../domain/潜水领域.js';
import { 反馈列表上限, 是反馈编号, type 反馈视图 } from '../domain/反馈领域.js';
import { 规范室内输入, type 室内输入 } from '../domain/室内场所.js';
import { 解析场所入口 } from '../domain/场所入口.js';
import { 是近战招式 } from '../domain/武器定义.js';
import { 是闪避方向 } from '../domain/近战领域.js';
import type { 介入方式 } from '../domain/随机事件.js';
import { 是槽位 as 是存档槽位, 自动存档槽位, 客户端越权字段, 越权字段上限 } from '../domain/存档.js';
import {
  校验街面观察载荷,
  校验街面挑衅载荷,
  type 动作编排阶段,
  type 动作编排结果,
  type 街面观察载荷,
  type 街面报案载荷,
  type 街面挑衅载荷,
  type 街面事件等级
} from '../domain/快照校验.js';

export type 敌人战术快照字段 = Readonly<{
  战术状态?: string;
  压制值: number;
  投降: boolean;
}>;

export const 近战快照字段集 = Object.freeze([
  '阶段', '连段', '格挡', '无敌', '倒地', '被擒', '可反击', '剩余毫秒', '连段窗口剩余'
] as const);

export type 近战快照字段 = Readonly<{
  阶段: string;
  连段: number;
  格挡: boolean;
  无敌: boolean;
  倒地: boolean;
  被擒: boolean;
  可反击: boolean;
  剩余毫秒: number;
  连段窗口剩余: number;
}>;

export function 读取近战快照(源: unknown): 近战快照字段 {
  const 表 = 源 && typeof 源 === 'object' ? 源 as Record<string, unknown> : {};
  const 数 = (值: unknown): number => {
    const 结果 = Number(值);
    return Number.isFinite(结果) ? Math.max(0, Math.round(结果)) : 0;
  };
  return Object.freeze({
    阶段: typeof 表.阶段 === 'string' ? 表.阶段 : '待机',
    连段: Math.max(0, Math.min(3, 数(表.连段))),
    格挡: 表.格挡 === true,
    无敌: 表.无敌 === true,
    倒地: 表.倒地 === true,
    被擒: 表.被擒 === true,
    可反击: 表.可反击 === true,
    剩余毫秒: 数(表.剩余毫秒),
    连段窗口剩余: 数(表.连段窗口剩余)
  });
}

export function 读取敌人战术快照(源: unknown): 敌人战术快照字段 {
  const 表 = 源 && typeof 源 === 'object' ? 源 as Record<string, unknown> : {};
  const 状态 = typeof 表.战术状态 === 'string' ? 表.战术状态 : undefined;
  const 压 = Number(表.压制值);
  return {
    ...(状态 ? { 战术状态: 状态 } : {}),
    压制值: Number.isFinite(压) ? Math.max(0, Math.min(100, 压)) : 0,
    投降: 表.投降 === true
  };
}

export const 模拟步长 = 1 / 20;
export const 协议版本 = 20;
export const 兼容协议版本: readonly number[] = Object.freeze([9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20]);

const 连接级错误码 = new Set(['AUTH_FAILED', 'SESSION_REPLACED', 'NOT_AUTHENTICATED', 'PROTOCOL_MISMATCH']);

export function 是连接级错误码(码: unknown): boolean {
  return typeof 码 === 'string' && 连接级错误码.has(码);
}
export const 视角偏航满量 = Math.PI;
export const 视角俯仰满量 = Math.PI / 2;
export function 编码视角(偏航: number, 俯仰: number): { lookX: number; lookY: number } {
  const 横 = Number.isFinite(偏航) ? 偏航 : 0;
  const 纵 = Number.isFinite(俯仰) ? 俯仰 : 0;
  return {
    lookX: Math.max(-1, Math.min(1, 横 / 视角偏航满量)),
    lookY: Math.max(-1, Math.min(1, 纵 / 视角俯仰满量))
  };
}
export function 解码视角(lookX: number, lookY: number): { 偏航: number; 俯仰: number } {
  const 横 = Number.isFinite(lookX) ? Math.max(-1, Math.min(1, lookX)) : 0;
  const 纵 = Number.isFinite(lookY) ? Math.max(-1, Math.min(1, lookY)) : 0;
  return { 偏航: 横 * 视角偏航满量, 俯仰: 纵 * 视角俯仰满量 };
}
export function 协议兼容(版本: unknown): boolean {
  return typeof 版本 === 'number' && 兼容协议版本.includes(版本);
}
export type 客户端消息 =
  | { type: 'hello'; token: string; resumeToken?: string; 协议版本: number }
  | { type: 'join'; name: string }
  | { type: 'session:resume' }
  | { type: 'input'; sequence: number; clientTime: number; moveX: number; moveY: number; lookX: number; lookY: number; actions: string[]; character?: 'lucia' | 'jason'; characterInvalid?: true; speed?: number; vehicleMode?: 'person' | 'car' | 'cyclist' | 'helicopter' | 'boat' | 'swim' | 'diving' | 'parachute'; vertical?: number; 室内?: 室内输入 | null }
  | { type: 'weapon:equip'; weaponId: string }
  | { type: 'weapon:reload' }
  | { type: 'weapon:fire'; held: boolean }
  | { type: 'weapon:cycle'; direction: 1 | -1 }
  | { type: 'weapon:swap'; 旧武器?: string; 新武器: string }
  | { type: 'offhand:equip'; weaponId: string }
  | { type: 'offhand:swap' }
  | { type: 'offhand:drop' }
  | { type: 'combat:shoot'; held?: boolean; 瞄准?: boolean }
  | { type: 'combat:melee'; 招式: '轻击' | '重击'; 目标?: string }
  | { type: 'combat:guard'; 按住: boolean }
  | { type: 'combat:dodge'; 方向: '前' | '后' | '左' | '右' }
  | { type: 'combat:grab'; 目标?: string }
  | { type: 'combat:release' }
  | { type: 'combat:execute'; 目标?: string }
  | { type: 'combat:escape' }
  | { type: 'traffic:explosion'; x: number; z: number }
  | { type: 'traffic:struck'; x: number; z: number; speed: number }
  | { type: 'traffic:street-kill'; x: number; z: number }
  | { type: 'traffic:takeover'; x: number; z: number; heading: number; 型号: string; 槽: number; 拽: boolean }
  | { type: 'traffic:qte'; 槽: number; 键: string }
  | { type: 'player:respawn' }
  | { type: 'vehicle:enter'; vehicleId: string; seat?: 座位标识 }
  | { type: 'vehicle:seat'; seat?: 座位标识 }
  | { type: 'vehicle:lights'; 转向?: '左' | '右' | '关'; 双闪?: boolean }
  | { type: 'vehicle:carjack'; vehicleId: string }
  | { type: 'vehicle:exit' }
  | { type: 'vehicle:parachute' }
  | { type: 'dive:enter' }
  | { type: 'dive:exit' }
  | { type: 'dive:discover'; pointId: string }
  | { type: 'world:teleport'; destination: string }
  | { type: 'mission:accept'; missionId?: string }
  | { type: 'mission:complete' }
  | { type: 'mission:abort' }
  | { type: 'mission:restart'; missionId?: string }
  | { type: 'mission:skip'; missionId?: string }
  | { type: 'mission:choose'; missionId: string; option?: string }
  | { type: 'mission:interact' }
  | { type: 'mission:confirm' }
  | { type: 'mission:attack' }
  | { type: 'rob:start'; shopId: string }
  | { type: 'rob:phase'; phase: 'cashier' | 'hack' | 'loot' | 'control' | `box:${number}` }
  | { type: 'play:start'; gameId: string; venueId: string }
  | { type: 'play:act'; value: number }
  | { type: 'play:place'; x: number; z: number }
  | { type: 'play:shot'; angle: number; power: number; club?: string }
  | { type: 'play:fire'; pitch: number }
  | { type: 'play:arcade'; x: number; fire: boolean }
  | { type: 'play:finish' }
  | { type: 'play:abort' }
  | { type: 'collect:take'; item: string }
  | { type: 'event:intervene'; 事件id: string; 介入: 介入方式 }
  | { type: 'shop:buy'; itemId: string }
  | { type: 'shop:sell'; itemId: string }
  | { type: 'store:buy'; itemId: string }
  | { type: 'store:sell'; itemId: string }
  | { type: 'item:use'; 物品id: string; 槽位: number }
  | { type: 'item:drop'; 物品id: string; 槽位: number; 数量: number }
  | { type: 'item:split'; 物品id: string; 槽位: number; 数量: number }
  | { type: 'item:merge'; 物品id: string; 槽位: number }
  | { type: 'item:pickup'; 掉落id: string }
  | { type: 'storage:open'; vehicleId: string }
  | { type: 'storage:close' }
  | { type: 'storage:put'; 物品id: string; 数量: number }
  | { type: 'storage:take'; 物品id: string; 数量: number }
  | { type: 'garage:store'; vehicleId: string }
  | { type: 'garage:take'; vehicleId: string }
  | { type: 'garage:summon'; vehicleId: string }
  | { type: 'garage:sell'; vehicleId: string }
  | { type: 'garage:insure'; vehicleId: string }
  | { type: 'garage:recover'; vehicleId: string }
  | { type: 'garage:register'; vehicleId: string }
  | { type: 'mod:install'; vehicleId: string; 类别: string }
  | { type: 'mod:remove'; vehicleId: string; 类别: string }
  | { type: 'bank:deposit'; amount: number }
  | { type: 'bank:withdraw'; amount: number }
  | { type: 'bank:transfer'; targetId: string; amount: number; requestId: string }
  | { type: 'ride:pay'; 服务: string; 金额: number; 目的地id: string; 跳过: boolean }
  | { type: 'casino:buy'; amount: number }
  | { type: 'casino:cashout'; amount: number }
  | { type: 'casino:play'; gameId: 'blackjack' | 'roulette' | 'slots' | 'wheel'; bet?: number; roundId?: string }
  | { type: 'animal:interact'; animalId: string; interaction: 'pet' | 'feed' | 'praise' }
  | { type: 'room:invite'; targetId: string }
  | { type: 'room:accept'; inviteId: string }
  | { type: 'room:decline'; inviteId: string }
  | { type: 'room:leave' }
  | { type: 'room:kick'; targetId: string }
  | { type: 'room:transfer'; targetId: string }
  | { type: 'player:interact'; targetId: string; action: 'wave' | 'team:invite' | 'team:accept' }
  | { type: 'save:load'; 槽位: string; 越权字段: string[] }
  | { type: 'save:save'; 槽位: string; 越权字段: string[] }
  | { type: 'basketball:start' }
  | { type: 'basketball:shoot'; release: number }
  | { type: '反馈:提交'; 类别: string; 正文: string; 联系?: string; 画面?: string; 客户端时间: number }
  | { type: '反馈:列表' }
  | { type: '反馈:撤回'; 编号: string }
  | { type: '反馈:已读'; 编号们: string[] }
  | ({ type: 'street:observe' } & 街面观察载荷)
  | ({ type: 'street:provoke' } & 街面挑衅载荷)
  | { type: 'ping'; clientTime: number };

export type { 动作编排阶段, 动作编排结果, 街面事件等级, 街面挑衅载荷 };

export const 下线快照端点 = '/api/下线快照';
export const 下线快照最大字节 = 2048;

export type 下线快照请求 = { 请求id: string; 会话令牌: string };

export type 下线快照请求结果 =
  | { 成功: true; 请求: 下线快照请求 }
  | { 成功: false; 原因: '格式' | '缺少请求id' | '缺少会话令牌' | '携带权威字段' | '载荷过大' };

export type 服务端消息 =
  | { type: 'welcome'; playerId: string; sessionToken: string; expiresAt: number; tickRate: number; snapshot: unknown; missionCatalog: unknown[]; 协议版本: number }
  | { type: 'snapshot'; tick: number; serverTime: number; self?: unknown; players: unknown[]; entities: unknown[]; room?: Record<string, unknown>; missions?: unknown[]; casino?: unknown; events?: unknown[] }
  | { type: 'event'; event: string; actorId?: string; payload?: Record<string, unknown> }
  | { type: 'action:rejected'; code: string; messageKey: string; action: string; 原因?: string; 说明?: string; 编号?: string }
  | { type: 'action:started'; 编排id: string; 动作: string; 发起者: string; 目标?: string; 阶段: 动作编排阶段; 开始于: number }
  | { type: 'action:resolved'; 编排id: string; 动作: string; 发起者: string; 目标?: string; 结果: 动作编排结果; 命中帧: number; 收招: number }
  | ({ type: 'street:observe' } & 街面观察载荷)
  | ({ type: 'street:report' } & 街面报案载荷)
  | { type: 'pong'; clientTime: number; serverTime: number }
  | { type: '反馈:已收'; 编号: string; 状态: string; 时间: number }
  | { type: '反馈:列表结果'; 记录: 反馈视图[]; 未读: number; 时间: number }
  | { type: '反馈:撤回结果'; 编号: string; 状态: string; 时间: number }
  | { type: '反馈:已读结果'; 已读: number }
  | { type: 'error'; code: string; messageKey: string };

function 是字符串(value: unknown, 最大长度: number): value is string {
  return typeof value === 'string' && value.length > 0 && value.length <= 最大长度;
}

function 是座位(value: unknown): value is 座位标识 {
  return typeof value === 'string' && (座位清单 as readonly string[]).includes(value);
}

function 是数量(value: unknown): value is number {
  return typeof value === 'number' && Number.isSafeInteger(value) && value >= 0 && value <= 1000000000;
}

function 是槽位(value: unknown): value is number {
  return typeof value === 'number' && Number.isSafeInteger(value) && value >= 0 && value <= 71;
}

function 是件数(value: unknown): value is number {
  return typeof value === 'number' && Number.isSafeInteger(value) && value >= 1 && value <= 72;
}

function 收集客户端越权字段(data: Record<string, unknown>): string[] {
  const 目标: Record<string, unknown>[] = [data];
  if (data.内容 && typeof data.内容 === 'object' && !Array.isArray(data.内容)) 目标.push(data.内容 as Record<string, unknown>);
  const 字段: string[] = [];
  for (const 键 of 客户端越权字段) {
    if (字段.length >= 越权字段上限) break;
    for (const 源 of 目标) {
      if (源[键] === undefined || 源[键] === null) continue;
      if (!字段.includes(键)) 字段.push(键);
      break;
    }
  }
  return 字段;
}

export function 下线快照请求体(会话令牌: string, 请求id: string): 下线快照请求 {
  return { 请求id, 会话令牌 };
}

export function 解析下线快照请求(原始: unknown): 下线快照请求结果 {
  if (!原始 || typeof 原始 !== 'object' || Array.isArray(原始)) return { 成功: false, 原因: '格式' };
  const 源 = 原始 as Record<string, unknown>;
  const 载荷 = JSON.stringify(源);
  if (载荷.length > 下线快照最大字节) return { 成功: false, 原因: '载荷过大' };
  for (const 键 of Object.keys(源)) {
    if (键 !== '请求id' && 键 !== '会话令牌') return { 成功: false, 原因: '携带权威字段' };
  }
  for (const 键 of 客户端越权字段) {
    if (源[键] !== undefined && 源[键] !== null) return { 成功: false, 原因: '携带权威字段' };
  }
  const 请求id = 源.请求id;
  if (typeof 请求id !== 'string' || 请求id.length === 0 || 请求id.length > 128) return { 成功: false, 原因: '缺少请求id' };
  const 会话令牌 = 源.会话令牌;
  if (typeof 会话令牌 !== 'string' || 会话令牌.length === 0 || 会话令牌.length > 4096) return { 成功: false, 原因: '缺少会话令牌' };
  return { 成功: true, 请求: { 请求id, 会话令牌 } };
}

export function 解析客户端消息(raw: unknown): 客户端消息 | null {
  if (typeof raw !== 'string' || raw.length > 65536) return null;
  let value: unknown;
  try { value = JSON.parse(raw); } catch { return null; }
  if (!value || typeof value !== 'object' || Array.isArray(value)) return null;
  const data = value as Record<string, unknown>;
  if (typeof data.type !== 'string') return null;
  if (data.type !== 'save:load' && data.type !== 'save:save' && raw.length > 8192) return null;
  if (data.type === 'hello') {
    if (!是字符串(data.token, 4096)) return null;
    if (data.resumeToken !== undefined && !是字符串(data.resumeToken, 256)) return null;
    if (typeof data.协议版本 !== 'number' || !Number.isFinite(data.协议版本)) return null;
    return { type: 'hello', token: data.token, 协议版本: data.协议版本, ...(data.resumeToken === undefined ? {} : { resumeToken: data.resumeToken }) };
  }
  if (data.type === 'join') return 是字符串(data.name, 50) ? { type: 'join', name: data.name } : null;
  if (data.type === 'session:resume') return { type: 'session:resume' };
  if (data.type === 'input') return 解析输入(data);
  if (data.type === 'weapon:equip') return 是字符串(data.weaponId, 32) ? { type: 'weapon:equip', weaponId: data.weaponId } : null;
  if (data.type === 'weapon:reload') return { type: 'weapon:reload' };
  if (data.type === 'weapon:fire') return typeof data.held === 'boolean' ? { type: 'weapon:fire', held: data.held } : null;
  if (data.type === 'weapon:cycle') return data.direction === 1 || data.direction === -1 ? { type: 'weapon:cycle', direction: data.direction } : null;
  if (data.type === 'weapon:swap') {
    if (!是字符串(data.新武器, 32)) return null;
    if (data.旧武器 !== undefined && !是字符串(data.旧武器, 32)) return null;
    return { type: 'weapon:swap', 新武器: data.新武器, ...(data.旧武器 === undefined ? {} : { 旧武器: data.旧武器 }) };
  }
  if (data.type === 'offhand:equip') return 是字符串(data.weaponId, 32) ? { type: 'offhand:equip', weaponId: data.weaponId } : null;
  if (data.type === 'offhand:swap') return { type: 'offhand:swap' };
  if (data.type === 'offhand:drop') return { type: 'offhand:drop' };
  if (data.type === 'combat:shoot') {
    if ('targetId' in data) return null;
    if (data.held !== undefined && typeof data.held !== 'boolean') return null;
    if (data.瞄准 !== undefined && typeof data.瞄准 !== 'boolean') return null;
    return { type: 'combat:shoot', ...(data.held === undefined ? {} : { held: data.held as boolean }), ...(data.瞄准 === undefined ? {} : { 瞄准: data.瞄准 as boolean }) };
  }
  if (data.type === 'combat:melee') {
    if (!是近战招式(data.招式)) return null;
    if (data.目标 !== undefined && !是字符串(data.目标, 64)) return null;
    return { type: 'combat:melee', 招式: data.招式, ...(data.目标 === undefined ? {} : { 目标: data.目标 }) };
  }
  if (data.type === 'combat:guard') return typeof data.按住 === 'boolean' ? { type: 'combat:guard', 按住: data.按住 } : null;
  if (data.type === 'combat:dodge') return 是闪避方向(data.方向) ? { type: 'combat:dodge', 方向: data.方向 } : null;
  if (data.type === 'combat:grab' || data.type === 'combat:execute') {
    if (data.目标 !== undefined && !是字符串(data.目标, 64)) return null;
    return data.目标 === undefined ? { type: data.type } : { type: data.type, 目标: data.目标 };
  }
  if (data.type === 'combat:release') return Object.keys(data).every(key => key === 'type') ? { type: 'combat:release' } : null;
  if (data.type === 'combat:escape') return Object.keys(data).every(key => key === 'type') ? { type: 'combat:escape' } : null;
  if (data.type === 'traffic:explosion') {
    if (!Number.isFinite(data.x) || !Number.isFinite(data.z)) return null;
    if (Math.abs(Number(data.x)) > 8000 || Math.abs(Number(data.z)) > 8000) return null;
    return { type: 'traffic:explosion', x: Number(data.x), z: Number(data.z) };
  }
  if (data.type === 'traffic:struck') {
    if (!Number.isFinite(data.x) || !Number.isFinite(data.z)) return null;
    if (Math.abs(Number(data.x)) > 8000 || Math.abs(Number(data.z)) > 8000) return null;
    if (typeof data.speed !== 'number' || !Number.isFinite(data.speed) || data.speed < 0 || data.speed > 60) return null;
    return { type: 'traffic:struck', x: Number(data.x), z: Number(data.z), speed: Number(data.speed) };
  }
  if (data.type === 'traffic:street-kill') {
    if (!Number.isFinite(data.x) || !Number.isFinite(data.z)) return null;
    if (Math.abs(Number(data.x)) > 8000 || Math.abs(Number(data.z)) > 8000) return null;
    return { type: 'traffic:street-kill', x: Number(data.x), z: Number(data.z) };
  }
  if (data.type === 'traffic:takeover') {
    if (!Number.isFinite(data.x) || !Number.isFinite(data.z)) return null;
    if (Math.abs(Number(data.x)) > 8000 || Math.abs(Number(data.z)) > 8000) return null;
    if (typeof data.heading !== 'number' || !Number.isFinite(data.heading)) return null;
    if (typeof data.型号 !== 'string' || data.型号.length === 0 || data.型号.length > 32) return null;
    if (!Number.isInteger(data.槽) || Number(data.槽) < 0 || Number(data.槽) > 4096) return null;
    if (typeof data.拽 !== 'boolean') return null;
    return { type: 'traffic:takeover', x: Number(data.x), z: Number(data.z), heading: Number(data.heading), 型号: data.型号, 槽: Number(data.槽), 拽: data.拽 };
  }
  if (data.type === 'traffic:qte') {
    if (!Number.isInteger(data.槽) || Number(data.槽) < 0 || Number(data.槽) > 4096) return null;
    if (typeof data.键 !== 'string' || !['W', 'A', 'S', 'D'].includes(data.键)) return null;
    return { type: 'traffic:qte', 槽: Number(data.槽), 键: data.键 };
  }
  if (data.type === 'street:observe') {
    const 结果 = 校验街面观察载荷(data);
    return 结果.ok ? { type: 'street:observe', ...结果.载荷 } : null;
  }
  if (data.type === 'street:provoke') {
    const 结果 = 校验街面挑衅载荷(data);
    return 结果.ok ? { type: 'street:provoke', ...结果.载荷 } : null;
  }
  if (data.type === 'player:respawn') return { type: 'player:respawn' };
  if (data.type === 'vehicle:enter') return 是字符串(data.vehicleId, 64) && (data.seat === undefined || 是座位(data.seat)) ? { type: 'vehicle:enter', vehicleId: data.vehicleId, ...(data.seat === undefined ? {} : { seat: data.seat }) } : null;
  if (data.type === 'vehicle:seat') return data.seat === undefined || 是座位(data.seat) ? { type: 'vehicle:seat', ...(data.seat === undefined ? {} : { seat: data.seat }) } : null;
  if (data.type === 'vehicle:lights') return (data.转向 === undefined || data.转向 === '左' || data.转向 === '右' || data.转向 === '关') && (data.双闪 === undefined || typeof data.双闪 === 'boolean') ? { type: 'vehicle:lights', ...(data.转向 === undefined ? {} : { 转向: data.转向 }), ...(data.双闪 === undefined ? {} : { 双闪: data.双闪 }) } : null;
  if (data.type === 'vehicle:carjack') return 是字符串(data.vehicleId, 64) ? { type: 'vehicle:carjack', vehicleId: data.vehicleId } : null;
  if (data.type === 'vehicle:exit') return { type: 'vehicle:exit' };
  if (data.type === 'vehicle:parachute') return { type: 'vehicle:parachute' };
  if (data.type === 'dive:enter') return { type: 'dive:enter' };
  if (data.type === 'dive:exit') return { type: 'dive:exit' };
  if (data.type === 'dive:discover') return 是字符串(data.pointId, 64) ? { type: 'dive:discover', pointId: data.pointId } : null;
  if (data.type === 'world:teleport') return 解析目的地(data.destination) || 解析水域目的地(data.destination) || 解析场所入口(data.destination) ? { type: 'world:teleport', destination: data.destination as string } : null;
  if (data.type === 'mission:accept') return data.missionId === undefined || 是字符串(data.missionId, 32) ? { type: 'mission:accept', ...(data.missionId === undefined ? {} : { missionId: data.missionId }) } : null;
  if (data.type === 'mission:complete') return Object.keys(data).every(key => key === 'type') ? { type: 'mission:complete' } : null;
  if (data.type === 'mission:restart') return data.missionId === undefined || 是字符串(data.missionId, 32) ? { type: 'mission:restart', ...(data.missionId === undefined ? {} : { missionId: data.missionId }) } : null;
  if (data.type === 'mission:skip') return data.missionId === undefined || 是字符串(data.missionId, 32) ? { type: 'mission:skip', ...(data.missionId === undefined ? {} : { missionId: data.missionId }) } : null;
  if (data.type === 'mission:abort') return { type: 'mission:abort' };
  if (data.type === 'mission:interact') return { type: 'mission:interact' };
  if (data.type === 'mission:confirm') return { type: 'mission:confirm' };
  if (data.type === 'mission:attack') return { type: 'mission:attack' };
  if (data.type === 'mission:choose') return 是字符串(data.missionId, 32) && (data.option === undefined || 是字符串(data.option, 32)) ? { type: 'mission:choose', missionId: data.missionId, ...(data.option === undefined ? {} : { option: data.option }) } : null;
  if (data.type === 'rob:start') return 是字符串(data.shopId, 32) ? { type: 'rob:start', shopId: data.shopId } : null;
  if (data.type === 'rob:phase') {
    const 阶段 = data.phase;
    if (typeof 阶段 !== 'string' || 阶段.length === 0 || 阶段.length > 16) return null;
    if (阶段 === 'cashier' || 阶段 === 'hack' || 阶段 === 'loot' || 阶段 === 'control') return { type: 'rob:phase', phase: 阶段 };
    const 转盘 = /^box:(0|[1-9]\d{0,2}|1000)$/.exec(阶段);
    return 转盘 ? { type: 'rob:phase', phase: `box:${Number(转盘[1])}` as `box:${number}` } : null;
  }
  if (data.type === 'play:start') return 是字符串(data.gameId, 32) && 是字符串(data.venueId, 64) ? { type: 'play:start', gameId: data.gameId, venueId: data.venueId } : null;
  if (data.type === 'play:act') return typeof data.value === 'number' && Number.isFinite(data.value) && data.value >= 0 && data.value <= 1 ? { type: 'play:act', value: data.value } : null;
  if (data.type === 'play:place') return typeof data.x === 'number' && Number.isFinite(data.x) && Math.abs(data.x) <= 5 && typeof data.z === 'number' && Number.isFinite(data.z) && Math.abs(data.z) <= 5 ? { type: 'play:place', x: data.x, z: data.z } : null;
  if (data.type === 'play:fire') {
    const pitch = data.pitch;
    if (typeof pitch !== 'number' || !Number.isFinite(pitch) || Math.abs(pitch) > 1.2) return null;
    return { type: 'play:fire', pitch };
  }
  if (data.type === 'play:arcade') {
    const x = data.x;
    if (typeof x !== 'number' || !Number.isFinite(x) || x < -1 || x > 1) return null;
    if (typeof data.fire !== 'boolean') return null;
    return { type: 'play:arcade', x, fire: data.fire };
  }
  if (data.type === 'play:shot') {
    if (typeof data.angle !== 'number' || !Number.isFinite(data.angle) || Math.abs(data.angle) > Math.PI * 4) return null;
    if (typeof data.power !== 'number' || !Number.isFinite(data.power) || data.power < 0 || data.power > 1) return null;
    if (data.club !== undefined && !['木杆', '铁杆', '挖起杆', '推杆'].includes(String(data.club))) return null;
    return { type: 'play:shot', angle: data.angle, power: data.power, ...(data.club === undefined ? {} : { club: data.club as string }) };
  }
  if (data.type === 'play:finish') return Object.keys(data).every(key => key === 'type') ? { type: 'play:finish' } : null;
  if (data.type === 'play:abort') return { type: 'play:abort' };
  if (data.type === 'collect:take') return 是字符串(data.item, 64) ? { type: 'collect:take', item: data.item } : null;
  if (data.type === 'event:intervene') {
    if (!是字符串(data.事件id, 64)) return null;
    if (data.介入 !== '参与' && data.介入 !== '报警') return null;
    return { type: 'event:intervene', 事件id: data.事件id, 介入: data.介入 };
  }
  if (data.type === 'shop:sell') return 是字符串(data.itemId, 32) ? { type: 'shop:sell', itemId: data.itemId } : null;
  if (data.type === 'store:buy') return 是字符串(data.itemId, 32) ? { type: 'store:buy', itemId: data.itemId } : null;
  if (data.type === 'store:sell') return 是字符串(data.itemId, 32) ? { type: 'store:sell', itemId: data.itemId } : null;
  if (data.type === 'bank:deposit') return 是数量(data.amount) && data.amount > 0 ? { type: 'bank:deposit', amount: data.amount } : null;
  if (data.type === 'bank:withdraw') return 是数量(data.amount) && data.amount > 0 ? { type: 'bank:withdraw', amount: data.amount } : null;
  if (data.type === 'casino:buy') return 是数量(data.amount) ? { type: 'casino:buy', amount: data.amount } : null;
  if (data.type === 'casino:cashout') return 是数量(data.amount) ? { type: 'casino:cashout', amount: data.amount } : null;
  if (data.type === 'casino:play') {
    if (data.gameId !== 'blackjack' && data.gameId !== 'roulette' && data.gameId !== 'slots' && data.gameId !== 'wheel') return null;
    if (data.bet !== undefined && !是数量(data.bet)) return null;
    if (data.roundId !== undefined && !是字符串(data.roundId, 128)) return null;
    return { type: 'casino:play', gameId: data.gameId, ...(data.bet === undefined ? {} : { bet: data.bet }), ...(data.roundId === undefined ? {} : { roundId: data.roundId }) };
  }
  if (data.type === 'shop:buy') return 是字符串(data.itemId, 32) ? { type: 'shop:buy', itemId: data.itemId } : null;
  if (data.type === 'item:use') return 是字符串(data.物品id, 48) && 是槽位(data.槽位) ? { type: 'item:use', 物品id: data.物品id, 槽位: data.槽位 } : null;
  if (data.type === 'item:drop') return 是字符串(data.物品id, 48) && 是槽位(data.槽位) && 是件数(data.数量) ? { type: 'item:drop', 物品id: data.物品id, 槽位: data.槽位, 数量: data.数量 } : null;
  if (data.type === 'item:split') return 是字符串(data.物品id, 48) && 是槽位(data.槽位) && 是件数(data.数量) ? { type: 'item:split', 物品id: data.物品id, 槽位: data.槽位, 数量: data.数量 } : null;
  if (data.type === 'item:merge') return 是字符串(data.物品id, 48) && 是槽位(data.槽位) ? { type: 'item:merge', 物品id: data.物品id, 槽位: data.槽位 } : null;
  if (data.type === 'item:pickup') return 是字符串(data.掉落id, 48) ? { type: 'item:pickup', 掉落id: data.掉落id } : null;
  if (data.type === 'storage:open') return 是字符串(data.vehicleId, 64) ? { type: 'storage:open', vehicleId: data.vehicleId } : null;
  if (data.type === 'storage:close') return Object.keys(data).every(key => key === 'type') ? { type: 'storage:close' } : null;
  if (data.type === 'storage:put') return 是字符串(data.物品id, 48) && Number.isSafeInteger(data.数量) && (data.数量 as number) > 0 ? { type: 'storage:put', 物品id: data.物品id, 数量: data.数量 as number } : null;
  if (data.type === 'storage:take') return 是字符串(data.物品id, 48) && Number.isSafeInteger(data.数量) && (data.数量 as number) > 0 ? { type: 'storage:take', 物品id: data.物品id, 数量: data.数量 as number } : null;
  if (data.type === 'garage:store') return 是字符串(data.vehicleId, 64) ? { type: 'garage:store', vehicleId: data.vehicleId } : null;
  if (data.type === 'garage:take') return 是字符串(data.vehicleId, 64) ? { type: 'garage:take', vehicleId: data.vehicleId } : null;
  if (data.type === 'garage:summon') return 是字符串(data.vehicleId, 64) ? { type: 'garage:summon', vehicleId: data.vehicleId } : null;
  if (data.type === 'garage:sell') return 是字符串(data.vehicleId, 64) ? { type: 'garage:sell', vehicleId: data.vehicleId } : null;
  if (data.type === 'garage:insure') return 是字符串(data.vehicleId, 64) ? { type: 'garage:insure', vehicleId: data.vehicleId } : null;
  if (data.type === 'garage:recover') return 是字符串(data.vehicleId, 64) ? { type: 'garage:recover', vehicleId: data.vehicleId } : null;
  if (data.type === 'garage:register') return 是字符串(data.vehicleId, 64) ? { type: 'garage:register', vehicleId: data.vehicleId } : null;
  if (data.type === 'mod:install') return 是字符串(data.vehicleId, 64) && 是字符串(data.类别, 16) ? { type: 'mod:install', vehicleId: data.vehicleId, 类别: data.类别 } : null;
  if (data.type === 'mod:remove') return 是字符串(data.vehicleId, 64) && 是字符串(data.类别, 16) ? { type: 'mod:remove', vehicleId: data.vehicleId, 类别: data.类别 } : null;
  if (data.type === 'animal:interact') {
    if (!是字符串(data.animalId, 64) || (data.interaction !== 'pet' && data.interaction !== 'feed' && data.interaction !== 'praise')) return null;
    return { type: 'animal:interact', animalId: data.animalId, interaction: data.interaction };
  }
  if (data.type === 'bank:transfer') {
    if (!是字符串(data.targetId, 128) || !是字符串(data.requestId, 64)) return null;
    if (!是数量(data.amount) || data.amount <= 0) return null;
    return { type: 'bank:transfer', targetId: data.targetId, amount: data.amount, requestId: data.requestId };
  }
  if (data.type === 'ride:pay') {
    if (!是字符串(data.服务, 16) || !是字符串(data.目的地id, 64)) return null;
    if (!是数量(data.金额) || data.金额 <= 0) return null;
    return { type: 'ride:pay', 服务: data.服务, 金额: data.金额, 目的地id: data.目的地id, 跳过: data.跳过 === true };
  }
  if (data.type === 'room:invite' || data.type === 'room:accept') return 是字符串(data.targetId ?? data.inviteId, 128) ? data.type === 'room:invite' ? { type: 'room:invite', targetId: data.targetId as string } : { type: 'room:accept', inviteId: data.inviteId as string } : null;
  if (data.type === 'room:decline') return 是字符串(data.inviteId, 128) ? { type: 'room:decline', inviteId: data.inviteId } : null;
  if (data.type === 'room:leave') return Object.keys(data).every(key => key === 'type') ? { type: 'room:leave' } : null;
  if (data.type === 'room:kick') return 是字符串(data.targetId, 128) ? { type: 'room:kick', targetId: data.targetId } : null;
  if (data.type === 'room:transfer') return 是字符串(data.targetId, 128) ? { type: 'room:transfer', targetId: data.targetId } : null;
  if (data.type === 'player:interact') return 是字符串(data.targetId, 64) && ['wave', 'team:invite', 'team:accept'].includes(String(data.action)) ? { type: 'player:interact', targetId: data.targetId as string, action: data.action as 'wave' | 'team:invite' | 'team:accept' } : null;
  if (data.type === 'save:load' || data.type === 'save:save') {
    const 槽位 = typeof data.槽位 === 'string' && 是存档槽位(data.槽位) ? data.槽位 : data.type === 'save:load' && data.内容 && typeof data.内容 === 'object' && !Array.isArray(data.内容) ? 自动存档槽位 : null;
    if (!槽位) return null;
    const 越权字段 = 收集客户端越权字段(data);
    if (data.type === 'save:save') return { type: 'save:save', 槽位, 越权字段 };
    return { type: 'save:load', 槽位, 越权字段 };
  }
  if (data.type === 'basketball:start') return { type: 'basketball:start' };
  if (data.type === 'basketball:shoot') return typeof data.release === 'number' && Number.isFinite(data.release) && data.release >= 0 && data.release <= 1 ? { type: 'basketball:shoot', release: data.release } : null;
  if (data.type === '反馈:提交') {
    if (typeof data.类别 !== 'string' || data.类别.length > 8) return null;
    if (typeof data.正文 !== 'string') return null;
    if (data.联系 !== undefined && typeof data.联系 !== 'string') return null;
    if (data.画面 !== undefined && typeof data.画面 !== 'string') return null;
    if (typeof data.客户端时间 !== 'number' || !Number.isFinite(data.客户端时间)) return null;
    return { type: '反馈:提交', 类别: data.类别, 正文: data.正文, ...(data.联系 === undefined ? {} : { 联系: data.联系 }), ...(data.画面 === undefined ? {} : { 画面: data.画面 }), 客户端时间: data.客户端时间 };
  }
  if (data.type === '反馈:列表') return Object.keys(data).every(key => key === 'type') ? { type: '反馈:列表' } : null;
  if (data.type === '反馈:撤回') return 是反馈编号(data.编号) ? { type: '反馈:撤回', 编号: data.编号 } : null;
  if (data.type === '反馈:已读') {
    if (!Array.isArray(data.编号们) || data.编号们.length > 反馈列表上限) return null;
    if (!data.编号们.every(编号 => 是反馈编号(编号))) return null;
    return { type: '反馈:已读', 编号们: [...new Set(data.编号们 as string[])] };
  }
  if (data.type === 'ping') return typeof data.clientTime === 'number' && Number.isFinite(data.clientTime) ? { type: 'ping', clientTime: data.clientTime } : null;
  return null;
}

function 解析输入(data: Record<string, unknown>): 客户端消息 | null {
  if (!Number.isSafeInteger(data.sequence) || (data.sequence as number) < 1 || !Number.isFinite(data.clientTime)) return null;
  const number = (value: unknown) => typeof value === 'number' && Number.isFinite(value) && Math.abs(value) <= 1;
  if (!number(data.moveX) || !number(data.moveY) || !number(data.lookX) || !number(data.lookY)) return null;
  if (!Array.isArray(data.actions) || data.actions.length > 8 || !data.actions.every(action => typeof action === 'string' && action.length <= 32)) return null;
  const 主角非法 = data.character !== undefined && data.character !== 'lucia' && data.character !== 'jason';
  if (data.speed !== undefined && (typeof data.speed !== 'number' || !Number.isFinite(data.speed) || data.speed < 0 || data.speed > 52)) return null;
  if (data.vehicleMode !== undefined && !['person', 'car', 'cyclist', 'helicopter', 'boat', 'swim', 'diving', 'parachute'].includes(String(data.vehicleMode))) return null;
  if (data.vertical !== undefined && (typeof data.vertical !== 'number' || !Number.isFinite(data.vertical) || Math.abs(data.vertical) > 1)) return null;
  let 室内: 室内输入 | null | undefined;
  if (data.室内 === null) 室内 = null;
  else if (data.室内 !== undefined) {
    const 规范 = 规范室内输入(data.室内);
    if (!规范) return null;
    室内 = 规范;
  }
  return { type: 'input', sequence: data.sequence as number, clientTime: data.clientTime as number, moveX: data.moveX as number, moveY: data.moveY as number, lookX: data.lookX as number, lookY: data.lookY as number, actions: [...new Set(data.actions as string[])], ...(主角非法 ? { characterInvalid: true as const } : data.character === undefined ? {} : { character: data.character as 'lucia' | 'jason' }), ...(typeof data.speed === 'number' ? { speed: data.speed as number } : {}), ...(typeof data.vehicleMode === 'string' ? { vehicleMode: data.vehicleMode as 'person' | 'car' | 'cyclist' | 'helicopter' | 'boat' | 'swim' | 'diving' | 'parachute' } : {}), ...(typeof data.vertical === 'number' ? { vertical: data.vertical } : {}), ...(室内 === undefined ? {} : { 室内 }) };
}
