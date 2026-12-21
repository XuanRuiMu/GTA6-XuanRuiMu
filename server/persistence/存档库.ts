import { createRequire } from 'node:module';
import { mkdirSync } from 'node:fs';
import { dirname } from 'node:path';
import type { Pool } from 'pg';
import type { 玩家存档 } from '../../shared/domain/玩家状态.js';
import { 快照结构版本, 快照最大账号长度, 快照最大储物件数, 快照最大座位数, 快照最大载具数量, 快照最大文本长度, 校验玩家全量快照, type 玩家全量快照, type 快照载具块 } from '../../shared/domain/快照校验.js';

const require = createRequire(import.meta.url);

export const 存档架构版本 = 3;

export const 权威表建表语句 = `
CREATE TABLE IF NOT EXISTS "GTA6存档权威" (
  "用户id" UUID PRIMARY KEY REFERENCES "用户编号"("ID") ON DELETE CASCADE,
  "修订号" BIGINT NOT NULL DEFAULT 0,
  "更新时间" TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS "GTA6存档权威_更新时间" ON "GTA6存档权威"("更新时间");
CREATE TABLE IF NOT EXISTS "GTA6玩家快照" (
  "用户id" UUID PRIMARY KEY REFERENCES "GTA6存档权威"("用户id") ON DELETE CASCADE,
  "快照" JSONB NOT NULL,
  "更新时间" TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS "GTA6玩家快照_更新时间" ON "GTA6玩家快照"("更新时间");
CREATE TABLE IF NOT EXISTS "GTA6世界快照" (
  "房间id" TEXT PRIMARY KEY,
  "修订号" BIGINT NOT NULL DEFAULT 0,
  "快照" JSONB NOT NULL,
  "更新时间" TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS "GTA6世界快照_更新时间" ON "GTA6世界快照"("更新时间");
`;

export const 权威表SQLite建表语句 = `
CREATE TABLE IF NOT EXISTS "GTA6存档权威" (
  "用户id" TEXT NOT NULL PRIMARY KEY,
  "修订号" INTEGER NOT NULL DEFAULT 0,
  "更新时间" INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS "GTA6存档权威_更新时间" ON "GTA6存档权威"("更新时间");
CREATE TABLE IF NOT EXISTS "GTA6玩家快照" (
  "用户id" TEXT NOT NULL PRIMARY KEY,
  "快照" TEXT NOT NULL,
  "更新时间" INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS "GTA6玩家快照_更新时间" ON "GTA6玩家快照"("更新时间");
CREATE TABLE IF NOT EXISTS "GTA6世界快照" (
  "房间id" TEXT NOT NULL PRIMARY KEY,
  "修订号" INTEGER NOT NULL DEFAULT 0,
  "快照" TEXT NOT NULL,
  "更新时间" INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS "GTA6世界快照_更新时间" ON "GTA6世界快照"("更新时间");
`;

export type 世界快照存档 = { 修订号: number; 载具: Record<string, 快照载具块> };

export type 存档库 = {
  准备(): Promise<void>;
  读取(账号: string): Promise<玩家全量快照 | null>;
  写入(账号: string, 快照: 玩家全量快照): Promise<void>;
  删除(账号: string): Promise<void>;
  读取世界(房间id: string): Promise<世界快照存档 | null>;
  写入世界(房间id: string, 载具: Record<string, 快照载具块>): Promise<number>;
  关闭(): Promise<void>;
};

export type 存档库日志 = (级别: 'info' | 'warn' | 'error', 事件: string, 细节?: Record<string, unknown>) => void;

const 账号上限 = 128;

function 合法账号(账号: unknown): string | null {
  if (typeof 账号 !== 'string') return null;
  const 值 = 账号.trim();
  return 值.length > 0 && 值.length <= 账号上限 ? 值 : null;
}

function 是对象(值: unknown): 值 is Record<string, unknown> {
  return Boolean(值) && typeof 值 === 'object' && !Array.isArray(值);
}

function 取对象(值: unknown): Record<string, unknown> {
  return 是对象(值) ? 值 : {};
}

function 取数值(值: unknown, 回退 = 0): number {
  return typeof 值 === 'number' && Number.isFinite(值) ? 值 : 回退;
}

function 取文本(值: unknown, 回退 = ''): string {
  return typeof 值 === 'string' ? 值 : 回退;
}

function 取整数(值: unknown, 回退 = 0): number {
  return typeof 值 === 'number' && Number.isSafeInteger(值) ? 值 : 回退;
}

function 取计数表(值: unknown): Record<string, number> {
  const 结果: Record<string, number> = {};
  for (const [名, 数] of Object.entries(取对象(值))) {
    if (名.length === 0 || 名.length > 120) continue;
    if (typeof 数 !== 'number' || !Number.isFinite(数)) continue;
    结果[名] = 数;
  }
  return 结果;
}

function 取编号表(值: unknown): Record<string, string[]> {
  const 结果: Record<string, string[]> = {};
  for (const [名, 列] of Object.entries(取对象(值))) {
    if (名.length === 0 || 名.length > 120 || !Array.isArray(列)) continue;
    const 项们 = 列.filter((项): 项 is string => typeof 项 === 'string' && 项.length > 0 && 项.length <= 120);
    if (项们.length === 0) continue;
    结果[名] = 项们;
  }
  return 结果;
}

function 取编号集合(值: unknown): string[] {
  if (!Array.isArray(值)) return [];
  return [...new Set(值.filter((项): 项 is string => typeof 项 === 'string' && 项.length > 0 && 项.length <= 120))];
}

function 取数值集合(值: unknown): number[] {
  if (!Array.isArray(值)) return [];
  return 值.filter((项): 项 is number => typeof 项 === 'number' && Number.isFinite(项));
}

const 停放状态集: readonly string[] = ['世界', '停放', '被盗', '已售'];

function 取停放状态(值: unknown): 快照载具块['停放状态'] {
  return typeof 值 === 'string' && 停放状态集.includes(值) ? 值 as 快照载具块['停放状态'] : '停放';
}

function 取武器表(值: unknown): Record<string, { magazine: number; reserve: number }> {
  const 结果: Record<string, { magazine: number; reserve: number }> = {};
  for (const [编号, 槽] of Object.entries(取对象(值))) {
    if (编号.length === 0 || 编号.length > 120) continue;
    const 源 = 取对象(槽);
    结果[编号] = { magazine: 取整数(源.magazine, 0), reserve: 取整数(源.reserve, 0) };
  }
  return 结果;
}

function 取副手(值: unknown): { 武器id: string; magazine: number; reserve: number } | null {
  if (!是对象(值)) return null;
  const 武器id = 取文本(值.武器id);
  if (!武器id) return null;
  return { 武器id, magazine: 取整数(值.magazine, 0), reserve: 取整数(值.reserve, 0) };
}

function 取物品栏(值: unknown): { 槽: Array<{ 物品id: string; 数量: number }> } {
  const 源 = 取对象(值);
  const 槽们 = Array.isArray(源.槽) ? 源.槽 : [];
  return {
    槽: 槽们.map((项) => {
      const 槽源 = 取对象(项);
      const 物品id = 取文本(槽源.物品id);
      const 数量 = 取整数(槽源.数量, 0);
      return { 物品id: 物品id || '未知物品', 数量: 数量 < 0 ? 0 : 数量 };
    })
  };
}

function 取主角档案(值: unknown): 玩家全量快照['主角档案'] {
  const 结果: 玩家全量快照['主角档案'] = {};
  for (const [编号, 项] of Object.entries(取对象(值))) {
    const 源 = 取对象(项);
    结果[编号] = { 卡路里: 取数值(源.卡路里, 2400), 体力: 取数值(源.体力, 100), 犯罪统计: 取计数表(源.犯罪统计) };
  }
  return 结果;
}

function 取主角存档表(值: unknown): 玩家全量快照['主角存档表'] {
  const 结果: 玩家全量快照['主角存档表'] = {};
  for (const [编号, 项] of Object.entries(取对象(值))) {
    const 源 = 取对象(项);
    const 位置源 = 取对象(源.位置);
    const 通缉源 = 取对象(源.通缉);
    结果[编号] = {
      位置: { x: 取数值(位置源.x), y: 取数值(位置源.y), z: 取数值(位置源.z) },
      生命: 取数值(源.生命, 100),
      通缉: { 等级: 取数值(通缉源.等级), 热度: 取数值(通缉源.热度) },
      携行: 取编号表(源.携行),
      现金: 取数值(源.现金)
    };
  }
  return 结果;
}

function 取战斗冷却(值: unknown): 玩家全量快照['战斗冷却'] {
  const 源 = 取对象(值);
  const 结果: 玩家全量快照['战斗冷却'] = {};
  if (typeof 源.上次开火 === 'number' && Number.isFinite(源.上次开火)) 结果.上次开火 = 源.上次开火;
  if (typeof 源.换弹结束 === 'number' && Number.isFinite(源.换弹结束)) 结果.换弹结束 = 源.换弹结束;
  if (typeof 源.切换结束 === 'number' && Number.isFinite(源.切换结束)) 结果.切换结束 = 源.切换结束;
  return 结果;
}

function 取槽位集合(值: unknown): 玩家全量快照['slots'] {
  const 结果: 玩家全量快照['slots'] = {};
  for (const [键, 条目] of Object.entries(取对象(值))) {
    const 源 = 取对象(条目);
    const 内层 = 取对象(源.快照);
    if (!是对象(源.快照)) continue;
    结果[键] = {
      槽位: 取文本(源.槽位, 键),
      名称: 取文本(源.名称),
      保存时间: 取数值(源.保存时间),
      修订号: 取整数(源.修订号),
      快照: { ...(内层 as 玩家全量快照), slots: {} }
    };
  }
  return 结果;
}

function 建载具块(账号: string, 源: Record<string, unknown>, 更新时间: number): Record<string, 快照载具块> {
  const 块表: Record<string, 快照载具块> = {};
  const 车库 = 取对象(源.车库);
  const 车位们 = Array.isArray(车库.车位) ? 车库.车位 : [];
  const 召唤时刻 = 取数值(车库.上次召唤At);
  for (const 项 of 车位们) {
    const 记录 = 取对象(项);
    const 载具id = 取文本(记录.载具id);
    if (!载具id) continue;
    const 改装 = 取计数表(记录.改装);
    改装.追踪器 = 记录.追踪器 === true ? 1 : 0;
    块表[载具id] = {
      型号: 取文本(记录.车型, '未知载具'),
      归属玩家: 账号,
      位置: { x: 0, y: 0, z: 0 },
      朝向: 0,
      损伤: {},
      储物: [],
      改装,
      停放状态: 取停放状态(记录.状态),
      座位占用: [],
      最后有人At: 召唤时刻 > 0 ? 召唤时刻 : 更新时间
    };
  }
  const 载具位置 = 取对象(源.载具位置);
  const 载具id = 取文本(载具位置.载具id);
  if (载具id) {
    const 位置 = 取对象(载具位置.位置);
    const 座位 = 取对象(源.载具座位);
    const 已有 = 块表[载具id];
    块表[载具id] = {
      型号: 已有?.型号 ?? '未知载具',
      归属玩家: 账号,
      位置: { x: 取数值(位置.x), y: 取数值(位置.y), z: 取数值(位置.z) },
      朝向: 取数值(载具位置.朝向),
      损伤: {},
      储物: [],
      改装: 已有?.改装 ?? {},
      停放状态: '世界',
      座位占用: 座位.载具id === 载具id ? [{ 座位: 座位.座位 === 'passenger' ? 'passenger' : 'driver', 玩家id: 账号 }] : [],
      最后有人At: 更新时间
    };
  }
  return 块表;
}

function 取室内(值: unknown): 玩家全量快照['室内'] {
  const 源 = 取对象(值);
  if (!是对象(值)) return null;
  const 场所 = 取文本(源.场所);
  if (!场所 || 场所.length > 120) return null;
  const x = 取数值(源.x);
  const z = 取数值(源.z);
  return { 场所, x, z, 旋转: 取数值(源.旋转), 朝向: 取数值(源.朝向) };
}

function 取载具块表(值: unknown, 更新时间: number): Record<string, 快照载具块> {
  const 块表: Record<string, 快照载具块> = {};
  for (const [载具id, 原始] of Object.entries(取对象(值)).slice(0, 快照最大载具数量)) {
    if (载具id.length === 0 || 载具id.length > 120) continue;
    const 源 = 取对象(原始);
    const 位置 = 取对象(源.位置);
    const 损伤: Record<string, number> = {};
    for (const [区域, 值] of Object.entries(取对象(源.损伤))) {
      if (区域.length === 0 || 区域.length > 120 || typeof 值 !== 'number' || !Number.isFinite(值)) continue;
      损伤[区域] = Math.max(0, Math.min(100, 值));
    }
    const 储物: Array<{ 物品id: string; 数量: number }> = [];
    if (Array.isArray(源.储物)) {
      for (const 项 of 源.储物.slice(0, 快照最大储物件数)) {
        const 槽 = 取对象(项);
        const 物品id = 取文本(槽.物品id);
        if (!物品id || 物品id.length > 120) continue;
        储物.push({ 物品id, 数量: Math.max(0, Math.min(1e9, 取整数(槽.数量, 0))) });
      }
    }
    const 座位占用: 快照载具块['座位占用'] = [];
    if (Array.isArray(源.座位占用)) {
      for (const 项 of 源.座位占用.slice(0, 快照最大座位数)) {
        const 座位 = 取对象(项);
        const 玩家id = 取文本(座位.玩家id);
        if (!玩家id || 玩家id.length > 快照最大账号长度) continue;
        座位占用.push({ 座位: 座位.座位 === 'passenger' ? 'passenger' : 'driver', 玩家id });
      }
    }
    const 归属 = 取文本(源.归属玩家);
    块表[载具id] = {
      型号: 取文本(源.型号, '未知载具').slice(0, 120) || '未知载具',
      归属玩家: 归属.length > 0 && 归属.length <= 快照最大账号长度 ? 归属 : null,
      位置: { x: 取数值(位置.x), y: 取数值(位置.y), z: 取数值(位置.z) },
      朝向: 取数值(源.朝向),
      损伤,
      储物,
      改装: 取计数表(源.改装),
      停放状态: 取停放状态(源.停放状态),
      座位占用,
      最后有人At: Math.max(0, Math.min(1e15, 取数值(源.最后有人At, 更新时间)))
    };
  }
  return 块表;
}

function 取载具座位指针(值: unknown): 玩家全量快照['载具座位'] {
  if (!是对象(值)) return null;
  const 载具id = 取文本(值.载具id);
  if (!载具id || 载具id.length > 快照最大文本长度) return null;
  return { 载具id, 座位: 值.座位 === 'passenger' ? 'passenger' : 'driver' };
}

export function 建世界快照(载具: Record<string, 快照载具块>, 修订号: number, 更新时间: number): 玩家全量快照 {
  return 建规范快照('世界', { 载具块: 载具 }, 修订号, 更新时间);
}

export function 建规范快照(账号: string, 存档: unknown, 修订号: number, 更新时间: number): 玩家全量快照 {
  const 源 = 取对象(存档);
  const 位置源 = 取对象(源.位置);
  const 挑战源 = 取对象(源.挑战状态);
  const 完成度源 = 取对象(源.完成度);
  const 玩法源 = 取对象(完成度源.玩法记录);
  const 完成度 = { ...完成度源 };
  delete 完成度.玩法记录;
  const 原生任务 = 取对象(源.原生任务);
  const 设置 = 取对象(源.设置);
  return {
    schemaVersion: 快照结构版本,
    修订号,
    更新时间,
    账号,
    角色: 源.character === 'jason' ? 'jason' : 'lucia',
    位置: { x: 取数值(位置源.x), y: 取数值(位置源.y), z: 取数值(位置源.z) },
    朝向: 取数值(源.朝向),
    室内: 取室内(源.室内),
    本地模式: 源.本地模式 === 'diving' || 源.本地模式 === 'parachute' ? 源.本地模式 : 'person',
    生命: 取数值(源.health, 100),
    护甲: 取数值(源.armor),
    体力: 100,
    卡路里: 取数值(源.卡路里, 2400),
    现金: 取数值(源.cash),
    银行: 取数值(源.bank),
    筹码: 取数值(源.casinoChips),
    武器表: 取武器表(源.weapons),
    当前武器: 取文本(源.currentWeapon, 'fists'),
    携行: 取编号表(源.携行),
    副手: 取副手(源.副手),
    物品栏: 取物品栏(源.物品栏),
    收藏: 取编号集合(源.收藏条目),
    任务进度: 取计数表(源.missionProgress),
    任务步骤: 取计数表(源.任务步骤),
    原生任务存档: 是对象(源.原生任务) ? 原生任务 : null,
    挑战: {
      挑战完成: 取编号集合(挑战源.挑战完成),
      金牌: 取编号集合(挑战源.金牌),
      奖励已发: 取编号集合(挑战源.奖励已发)
    },
    成就: 取对象(源.成就),
    完成度: { ...完成度, 玩法记录: { 场次: 取计数表(玩法源.场次), 最高分: 取计数表(玩法源.最高分), 金牌: 取计数表(玩法源.金牌) } },
    服装: 取对象(源.服装),
    探索: { 室内: 取编号集合(源.室内探索), 载具: 取编号集合(源.载具收集), 地名: 取编号集合(源.地名探索) },
    钓鱼图鉴: 取编号集合(源.钓鱼图鉴),
    竞速最佳圈速: 取计数表(源.竞速最佳圈速),
    篮球状态: {
      得分: 取数值(源.篮球得分),
      投篮数: 取整数(源.篮球投篮数),
      冷却到: 取数值(源.篮球冷却到),
      篮筐完成表: 取编号集合(源.篮筐完成表)
    },
    专注: { 值: 取数值(源.专注值), 增益记录: 取数值集合(源.专注增益记录) },
    水下发现: 取编号集合(源.水下发现),
    氧气: 取数值(源.氧气, 100),
    通缉: { 等级: 取数值(源.wantedLevel), 热度: 取数值(源.wantedHeat) },
    犯罪识别: 取对象(源.通缉识别),
    犯罪记录: 取计数表(源.crimeRecord),
    主角档案: 取主角档案(源.主角档案),
    主角存档表: 取主角存档表(源.主角存档表),
    战斗冷却: 取战斗冷却(源.战斗冷却),
    篮球冷却: 取数值(源.篮球冷却到),
    设置: 是对象(源.设置) ? 设置 : null,
    存档槽位: 取文本(源.存档槽位, 'auto'),
    游玩秒数: 取数值(源.游玩秒数),
    地名: 取文本(源.地名),
    位置更新审计时间: 更新时间,
    载具: Object.prototype.hasOwnProperty.call(源, '载具块') ? 取载具块表(源.载具块, 更新时间) : 建载具块(账号, 源, 更新时间),
    载具座位: 取载具座位指针(源.载具座位),
    slots: 取槽位集合(源.slots)
  };
}

function 建车库(快照: 玩家全量快照): { 上次召唤At: number; 车位: Array<{ 载具id: string; 车型: string; 状态: string; 改装: Record<string, number>; 追踪器: boolean }> } {
  const 车位: Array<{ 载具id: string; 车型: string; 状态: string; 改装: Record<string, number>; 追踪器: boolean }> = [];
  let 上次召唤At = 0;
  for (const [载具id, 块] of Object.entries(快照.载具)) {
    const 改装 = { ...块.改装 };
    const 追踪器 = 改装.追踪器 === 1;
    delete 改装.追踪器;
    if (块.改装.追踪器 === undefined) continue;
    上次召唤At = Math.max(上次召唤At, 块.最后有人At);
    车位.push({ 载具id, 车型: 块.型号, 状态: 块.停放状态, 改装, 追踪器 });
  }
  return { 上次召唤At, 车位 };
}

export function 还原玩家存档(快照: 玩家全量快照): 玩家存档 {
  const 完成度源 = 取对象(快照.完成度);
  const 玩法源 = 取对象(完成度源.玩法记录);
  const 完成度 = { ...完成度源 };
  delete 完成度.玩法记录;
  const 载具项们 = Object.entries(快照.载具);
  const 当前载具 = 载具项们.find(([, 块]) => 块.座位占用.length > 0);
  const 存档 = {
    version: 2,
    cash: 快照.现金,
    casinoChips: 快照.筹码,
    bank: 快照.银行,
    health: 快照.生命,
    armor: 快照.护甲,
    wantedLevel: 快照.通缉.等级,
    wantedHeat: 快照.通缉.热度,
    weapons: 快照.武器表,
    currentWeapon: 快照.当前武器,
    missionProgress: 快照.任务进度,
    character: 快照.角色,
    位置: { ...快照.位置 },
    朝向: 快照.朝向,
    设置: 快照.设置 ?? undefined,
    物品栏: { 槽: 快照.物品栏.槽.map((槽) => ({ ...槽 })) },
    副手: 快照.副手 ?? undefined,
    携行: 快照.携行,
    战斗冷却: 快照.战斗冷却,
    原生任务: 快照.原生任务存档 ?? undefined,
    任务步骤: 快照.任务步骤,
    玩法场次: 取计数表(玩法源.场次),
    玩法最高分: 取计数表(玩法源.最高分),
    玩法金牌: 取计数表(玩法源.金牌),
    钓鱼图鉴: [...快照.钓鱼图鉴],
    收藏条目: [...快照.收藏],
    挑战状态: { 版本: 1, 挑战完成: [...快照.挑战.挑战完成], 金牌: [...快照.挑战.金牌], 奖励已发: [...快照.挑战.奖励已发] },
    竞速最佳圈速: { ...快照.竞速最佳圈速 },
    篮球得分: 快照.篮球状态.得分,
    篮球投篮数: 快照.篮球状态.投篮数,
    篮球冷却到: 快照.篮球状态.冷却到,
    篮筐完成表: [...快照.篮球状态.篮筐完成表],
    专注值: 快照.专注.值,
    专注增益记录: [...快照.专注.增益记录],
    水下发现: [...快照.水下发现],
    氧气: 快照.氧气,
    crimeRecord: { ...快照.犯罪记录 },
    通缉识别: { ...快照.犯罪识别 },
    卡路里: 快照.卡路里,
    主角档案: 快照.主角档案,
    主角存档表: 快照.主角存档表,
    saveVersion: 快照.修订号,
    本地模式: 快照.本地模式 === 'person' ? undefined : 快照.本地模式,
    成就: { ...快照.成就 },
    完成度,
    服装: { ...快照.服装 },
    室内探索: [...快照.探索.室内],
    载具收集: [...快照.探索.载具],
    地名探索: [...快照.探索.地名],
    游玩秒数: 快照.游玩秒数,
    地名: 快照.地名,
    存档槽位: 快照.存档槽位,
    车库: 建车库(快照),
    载具块: structuredClone(快照.载具),
    载具位置: 当前载具 ? { 载具id: 当前载具[0], 位置: { ...当前载具[1].位置 }, 朝向: 当前载具[1].朝向 } : undefined,
    载具座位: 快照.载具座位 ?? (当前载具 ? { 载具id: 当前载具[0], 座位: 当前载具[1].座位占用[0].座位 } : undefined),
    室内: 快照.室内 ? { ...快照.室内 } : undefined
  };
  return 存档 as unknown as 玩家存档;
}

function 克隆快照(快照: 玩家全量快照): 玩家全量快照 {
  return structuredClone(快照);
}

export function 建内存存档库(): 存档库 & { 拒写计数: { 旧修订: number; 校验失败: number } } {
  const 文档表 = new Map<string, 玩家全量快照>();
  const 世界表 = new Map<string, { 修订号: number; 快照: 玩家全量快照 }>();
  const 拒写计数 = { 旧修订: 0, 校验失败: 0 };
  return {
    拒写计数,
    async 准备() {},
    async 读取(账号) {
      const 账号值 = 合法账号(账号);
      if (!账号值) return null;
      const 文档 = 文档表.get(账号值);
      return 文档 ? 克隆快照(文档) : null;
    },
    async 写入(账号, 快照) {
      const 账号值 = 合法账号(账号);
      if (!账号值) return;
      const 现有 = 文档表.get(账号值);
      const 现有修订 = 现有?.修订号 ?? 0;
      if (快照.修订号 < 现有修订) {
        拒写计数.旧修订 += 1;
        return;
      }
      const 文档 = { ...克隆快照(快照), 修订号: 现有修订 + 1, 更新时间: Date.now() };
      const 校验 = 校验玩家全量快照(文档);
      if (!校验.ok) {
        拒写计数.校验失败 += 1;
        return;
      }
      文档表.set(账号值, 文档);
    },
    async 删除(账号) {
      const 账号值 = 合法账号(账号);
      if (!账号值) return;
      文档表.delete(账号值);
    },
    async 读取世界(房间id) {
      const 键 = 合法账号(房间id);
      if (!键) return null;
      const 记录 = 世界表.get(键);
      return 记录 ? { 修订号: 记录.修订号, 载具: structuredClone(记录.快照.载具) } : null;
    },
    async 写入世界(房间id, 载具) {
      const 键 = 合法账号(房间id);
      if (!键) return 0;
      const 现有 = 世界表.get(键);
      const 修订号 = (现有?.修订号 ?? 0) + 1;
      const 文档 = 建世界快照(载具, 修订号, Date.now());
      if (!校验玩家全量快照(文档).ok) return 现有?.修订号 ?? 0;
      世界表.set(键, { 修订号, 快照: 文档 });
      return 修订号;
    },
    async 关闭() {}
  };
}

export function 建SQLite存档库(路径: string, 日志?: 存档库日志): 存档库 {
  const { DatabaseSync } = require('node:sqlite') as typeof import('node:sqlite');
  mkdirSync(dirname(路径), { recursive: true });
  const 库 = new DatabaseSync(路径);
  库.exec('PRAGMA journal_mode = WAL; PRAGMA busy_timeout = 5000;');
  库.exec(权威表SQLite建表语句);
  const 执行 = (sql: string, 参数: unknown[]) => 库.prepare(sql).run(...参数 as never[]);
  const 取 = (sql: string, 参数: unknown[]) => 库.prepare(sql).get(...参数 as never[]) as { 修订号?: unknown; 快照?: unknown } | undefined;
  const 解析 = (原始: unknown): 玩家全量快照 | null => {
    if (typeof 原始 !== 'string') return null;
    try {
      const 解析值 = JSON.parse(原始) as unknown;
      return 校验玩家全量快照(解析值).ok ? 解析值 as 玩家全量快照 : null;
    } catch {
      return null;
    }
  };
  return {
    async 准备() {},
    async 读取(账号) {
      const 账号值 = 合法账号(账号);
      if (!账号值) return null;
      const 行 = 取('SELECT "快照" FROM "GTA6玩家快照" WHERE "用户id" = ? LIMIT 1', [账号值]);
      if (!行) return null;
      const 文档 = 解析(行.快照);
      if (!文档) {
        日志?.('error', '规范快照解析失败', { 用户: 账号值 });
        return null;
      }
      return 文档;
    },
    async 写入(账号, 快照) {
      const 账号值 = 合法账号(账号);
      if (!账号值) return;
      库.exec('BEGIN IMMEDIATE');
      try {
        const 权威行 = 取('SELECT "修订号" FROM "GTA6存档权威" WHERE "用户id" = ? LIMIT 1', [账号值]);
        const 现有修订 = Number(权威行?.修订号 ?? 0);
        if (快照.修订号 < 现有修订) {
          库.exec('COMMIT');
          日志?.('warn', '规范快照旧修订被拒写', { 用户: 账号值, 现有修订, 入库修订: 快照.修订号 });
          return;
        }
        const 修订号 = 现有修订 + 1;
        const 文档 = { ...克隆快照(快照), 修订号, 更新时间: Date.now() };
        const 校验 = 校验玩家全量快照(文档);
        if (!校验.ok) {
          库.exec('ROLLBACK');
          日志?.('warn', '规范快照校验不通过被拒写', { 用户: 账号值, 原因: 校验.原因, 明细: 校验.明细 });
          return;
        }
        const 时刻 = Date.now();
        执行('INSERT INTO "GTA6存档权威"("用户id", "修订号", "更新时间") VALUES(?, ?, ?) ON CONFLICT("用户id") DO UPDATE SET "修订号" = excluded."修订号", "更新时间" = excluded."更新时间"', [账号值, 修订号, 时刻]);
        执行('INSERT INTO "GTA6玩家快照"("用户id", "快照", "更新时间") VALUES(?, ?, ?) ON CONFLICT("用户id") DO UPDATE SET "快照" = excluded."快照", "更新时间" = excluded."更新时间"', [账号值, JSON.stringify(文档), 时刻]);
        库.exec('COMMIT');
      } catch (错误) {
        库.exec('ROLLBACK');
        throw 错误;
      }
    },
    async 删除(账号) {
      const 账号值 = 合法账号(账号);
      if (!账号值) return;
      库.exec('BEGIN IMMEDIATE');
      try {
        执行('DELETE FROM "GTA6玩家快照" WHERE "用户id" = ?', [账号值]);
        执行('DELETE FROM "GTA6存档权威" WHERE "用户id" = ?', [账号值]);
        库.exec('COMMIT');
      } catch (错误) {
        库.exec('ROLLBACK');
        throw 错误;
      }
    },
    async 读取世界(房间id) {
      const 键 = 合法账号(房间id);
      if (!键) return null;
      const 行 = 取('SELECT "修订号", "快照" FROM "GTA6世界快照" WHERE "房间id" = ? LIMIT 1', [键]);
      if (!行) return null;
      const 文档 = 解析(行.快照);
      if (!文档) {
        日志?.('error', '世界快照解析失败', { 房间: 键 });
        return null;
      }
      return { 修订号: Number(行.修订号 ?? 0), 载具: structuredClone(文档.载具) };
    },
    async 写入世界(房间id, 载具) {
      const 键 = 合法账号(房间id);
      if (!键) return 0;
      库.exec('BEGIN IMMEDIATE');
      try {
        const 行 = 取('SELECT "修订号" FROM "GTA6世界快照" WHERE "房间id" = ? LIMIT 1', [键]);
        const 现有修订 = Number(行?.修订号 ?? 0);
        const 修订号 = 现有修订 + 1;
        const 文档 = 建世界快照(载具, 修订号, Date.now());
        const 校验 = 校验玩家全量快照(文档);
        if (!校验.ok) {
          库.exec('ROLLBACK');
          日志?.('warn', '世界快照校验不通过被拒写', { 房间: 键, 原因: 校验.原因, 明细: 校验.明细 });
          return 现有修订;
        }
        执行('INSERT INTO "GTA6世界快照"("房间id", "修订号", "快照", "更新时间") VALUES(?, ?, ?, ?) ON CONFLICT("房间id") DO UPDATE SET "修订号" = excluded."修订号", "快照" = excluded."快照", "更新时间" = excluded."更新时间"', [键, 修订号, JSON.stringify(文档), Date.now()]);
        库.exec('COMMIT');
        return 修订号;
      } catch (错误) {
        库.exec('ROLLBACK');
        throw 错误;
      }
    },
    async 关闭() {
      try { 库.close(); } catch (错误) {
        日志?.('warn', '存档库关闭失败', { 原因: 错误 instanceof Error ? 错误.message : '未知错误' });
      }
    }
  };
}

export function 建Postgres存档库(连接串: string, 日志?: 存档库日志): 存档库 {
  const { Pool: 连接池 } = require('pg') as typeof import('pg');
  const 池: Pool = new 连接池({ connectionString: 连接串, max: 4, idleTimeoutMillis: 30000 });
  let 建表: Promise<void> | null = null;
  const 确保建表 = (): Promise<void> => {
    if (!建表) {
      建表 = 池.query(权威表建表语句).then(() => undefined, 错误 => {
        建表 = null;
        throw 错误;
      });
    }
    return 建表;
  };
  return {
    async 准备() {
      await 确保建表();
    },
    async 读取(账号) {
      const 账号值 = 合法账号(账号);
      if (!账号值) return null;
      await 确保建表();
      const 结果 = await 池.query('SELECT "快照" FROM "GTA6玩家快照" WHERE "用户id" = $1 LIMIT 1', [账号值]);
      const 行 = 结果.rows[0] as { 快照?: unknown } | undefined;
      if (!行 || !是对象(行.快照)) return null;
      if (!校验玩家全量快照(行.快照).ok) {
        日志?.('error', '规范快照校验不通过', { 用户: 账号值 });
        return null;
      }
      return 行.快照 as 玩家全量快照;
    },
    async 写入(账号, 快照) {
      const 账号值 = 合法账号(账号);
      if (!账号值) return;
      await 确保建表();
      const 客户端 = await 池.connect();
      try {
        await 客户端.query('BEGIN');
        const 现有 = await 客户端.query('SELECT "修订号" FROM "GTA6存档权威" WHERE "用户id" = $1 FOR UPDATE', [账号值]);
        const 现有修订 = Number((现有.rows[0] as { 修订号?: unknown } | undefined)?.修订号 ?? 0);
        if (快照.修订号 < 现有修订) {
          await 客户端.query('COMMIT');
          日志?.('warn', '规范快照旧修订被拒写', { 用户: 账号值, 现有修订, 入库修订: 快照.修订号 });
          return;
        }
        const 修订结果 = await 客户端.query('INSERT INTO "GTA6存档权威"("用户id", "修订号", "更新时间") VALUES($1, 1, NOW()) ON CONFLICT("用户id") DO UPDATE SET "修订号" = "GTA6存档权威"."修订号" + 1, "更新时间" = NOW() RETURNING "修订号"', [账号值]);
        const 修订号 = Number((修订结果.rows[0] as { 修订号?: unknown } | undefined)?.修订号 ?? 现有修订 + 1);
        const 文档 = { ...克隆快照(快照), 修订号, 更新时间: Date.now() };
        const 校验 = 校验玩家全量快照(文档);
        if (!校验.ok) {
          await 客户端.query('ROLLBACK');
          日志?.('warn', '规范快照校验不通过被拒写', { 用户: 账号值, 原因: 校验.原因, 明细: 校验.明细 });
          return;
        }
        await 客户端.query('INSERT INTO "GTA6玩家快照"("用户id", "快照", "更新时间") VALUES($1, $2::jsonb, NOW()) ON CONFLICT("用户id") DO UPDATE SET "快照" = excluded."快照", "更新时间" = NOW()', [账号值, JSON.stringify(文档)]);
        await 客户端.query('COMMIT');
      } catch (错误) {
        await 客户端.query('ROLLBACK');
        throw 错误;
      } finally {
        客户端.release();
      }
    },
    async 删除(账号) {
      const 账号值 = 合法账号(账号);
      if (!账号值) return;
      await 确保建表();
      const 客户端 = await 池.connect();
      try {
        await 客户端.query('BEGIN');
        await 客户端.query('DELETE FROM "GTA6玩家快照" WHERE "用户id" = $1', [账号值]);
        await 客户端.query('DELETE FROM "GTA6存档权威" WHERE "用户id" = $1', [账号值]);
        await 客户端.query('COMMIT');
      } catch (错误) {
        await 客户端.query('ROLLBACK');
        throw 错误;
      } finally {
        客户端.release();
      }
    },
    async 读取世界(房间id) {
      const 键 = 合法账号(房间id);
      if (!键) return null;
      await 确保建表();
      const 结果 = await 池.query('SELECT "修订号", "快照" FROM "GTA6世界快照" WHERE "房间id" = $1 LIMIT 1', [键]);
      const 行 = 结果.rows[0] as { 修订号?: unknown; 快照?: unknown } | undefined;
      if (!行 || !是对象(行.快照)) return null;
      if (!校验玩家全量快照(行.快照).ok) {
        日志?.('error', '世界快照校验不通过', { 房间: 键 });
        return null;
      }
      return { 修订号: Number(行.修订号 ?? 0), 载具: structuredClone((行.快照 as 玩家全量快照).载具) };
    },
    async 写入世界(房间id, 载具) {
      const 键 = 合法账号(房间id);
      if (!键) return 0;
      await 确保建表();
      const 客户端 = await 池.connect();
      try {
        await 客户端.query('BEGIN');
        const 现有 = await 客户端.query('SELECT "修订号" FROM "GTA6世界快照" WHERE "房间id" = $1 FOR UPDATE', [键]);
        const 现有修订 = Number((现有.rows[0] as { 修订号?: unknown } | undefined)?.修订号 ?? 0);
        const 修订号 = 现有修订 + 1;
        const 文档 = 建世界快照(载具, 修订号, Date.now());
        const 校验 = 校验玩家全量快照(文档);
        if (!校验.ok) {
          await 客户端.query('ROLLBACK');
          日志?.('warn', '世界快照校验不通过被拒写', { 房间: 键, 原因: 校验.原因, 明细: 校验.明细 });
          return 现有修订;
        }
        await 客户端.query('INSERT INTO "GTA6世界快照"("房间id", "修订号", "快照", "更新时间") VALUES($1, $2, $3::jsonb, NOW()) ON CONFLICT("房间id") DO UPDATE SET "修订号" = excluded."修订号", "快照" = excluded."快照", "更新时间" = NOW()', [键, 修订号, JSON.stringify(文档)]);
        await 客户端.query('COMMIT');
        return 修订号;
      } catch (错误) {
        await 客户端.query('ROLLBACK');
        throw 错误;
      } finally {
        客户端.release();
      }
    },
    async 关闭() {
      try { await 池.end(); } catch (错误) {
        日志?.('warn', '存档库关闭失败', { 原因: 错误 instanceof Error ? 错误.message : '未知错误' });
      }
    }
  };
}

export function 本地权威库路径(): string {
  const 显式 = process.env.GTA6_SAVE_DB_PATH ?? process.env.GTA6_权威存档路径;
  if (typeof 显式 === 'string' && 显式.trim().length > 0) return 显式.trim();
  const 账号路径 = process.env.GTA6_SQLITE_PATH;
  if (typeof 账号路径 === 'string' && 账号路径.trim().length > 0) return 账号路径.trim();
  const 数据目录 = process.env.GTA6_DATA_DIR ? process.env.GTA6_DATA_DIR.replace(/[\\/]$/, '') : 'data';
  return `${数据目录}/gta6.sqlite`;
}

export function 建存档库(选项: { 连接串?: string; 路径?: string; 日志?: 存档库日志 } = {}): 存档库 {
  const 连接 = typeof 选项.连接串 === 'string' ? 选项.连接串.trim() : '';
  if (连接) return 建Postgres存档库(连接, 选项.日志);
  const 路径 = typeof 选项.路径 === 'string' ? 选项.路径.trim() : '';
  if (!路径) return 建内存存档库();
  return 建SQLite存档库(路径, 选项.日志);
}
