import { 是武器编号, 规范携行, 武器顺序, type 武器编号, type 携行配置 } from './武器定义.js';
import { 篮球投篮上限, 专注值上限 } from './篮球场地.js';
import { 玩家出生坐标, 约束世界坐标, 约束潜水坐标, 是水域坐标 } from './罪恶都市世界.js';
import { 任务定义表 } from './任务领域.js';
import { 原生任务表 } from './任务数据.js';
import { 潜水参数 } from './潜水领域.js';
import { 初始化撞击状态, type 人体撞击状态 } from './载具撞人领域.js';
import { 反序列化挑战, 迁移旧存档, type 挑战存档, type 挑战状态, type 迁移提示 } from './挑战领域.js';
import { 规范化玩家设置, type 玩家设置存档 } from './存档.js';
import type { 快照玩家字段 } from './快照校验.js';
import type { 座位标识 } from './载具锚点.js';
import type { 室内状态, 室内输入 } from './室内场所.js';
export type 向量 = { x: number; y: number; z: number };
const 原生任务编号 = new Set(原生任务表.map((任务) => 任务.id));
export const 最大现金 = 1000000000;
export const 最大筹码 = 1000000000;
export const 体力上限 = 100;
export const 冲刺判定速度 = 5;
export const 体力参数 = Object.freeze({ 上限: 体力上限, 冲刺每秒消耗_待校准: 12, 恢复每秒_待校准: 9, 冲刺判定速度 });
import { 清洗物品栏, 还原物品栏, type 物品栏 as 物品栏容器 } from './物品栏.js';
import { 规范主角档案, type 主角档案 } from './主角切换领域.js';
import { 日志实例 } from './日志.js';
import { 规范化识别, type 警察单位种类, type 警察行为状态, type 识别描述 } from './通缉领域.js';

export type 通缉状态 = 'none' | 'responding' | 'searching' | 'active';
export type 通缉热区 = { x: number; z: number; 半径: number };
export type 犯罪类型 = 'shot_fired' | 'kill_ped' | 'kill_cop' | 'carjack' | 'steal_police_vehicle' | 'rob_ped' | 'rob_store' | 'hit_cop_vehicle' | 'hit_cop' | 'explosion' | 'attack_helicopter' | 'kill_swat' | 'jewelry_robbery' | 'bank_robbery' | 'vault_robbery';
export type 主角编号 = 'lucia' | 'jason';
export const 主角编号顺序: readonly 主角编号[] = Object.freeze(['lucia', 'jason'] as const);
export const 卡路里参数 = Object.freeze({
  初始: 2400,
  下限: 1200,
  上限: 3600,
  步行每秒消耗: 0.4,
  冲刺每秒消耗: 1.8,
  游泳每秒消耗: 3.2,
  食物补给: 620,
  移动判定速度: 0.1
});
export const 体型档位表 = Object.freeze([
  Object.freeze({ 编号: '偏瘦', 标题键: '暂停.体型.偏瘦', 卡路里上限: 1999 }),
  Object.freeze({ 编号: '匀称', 标题键: '暂停.体型.匀称', 卡路里上限: 2899 }),
  Object.freeze({ 编号: '偏胖', 标题键: '暂停.体型.偏胖', 卡路里上限: 卡路里参数.上限 })
] as const);
export type 体型编号 = (typeof 体型档位表)[number]['编号'];
export interface 主角状态档案 {
  卡路里: number;
  体力: number;
  犯罪统计: Record<犯罪类型, number>;
}
export type 主角页条目 = { 卡路里: number; 体力: number; 体型: 体型编号; 犯罪统计: Record<犯罪类型, number> };
export type 主角页快照 = { 当前: 主角编号; 档案: Record<主角编号, 主角页条目> };
export interface 武器槽 { magazine: number; reserve: number }
export interface 副手武器 { 武器id: string; magazine: number; reserve: number; 本枪毫秒: number; 上次开火: number }
export type 战斗冷却存档 = { 上次开火?: number; 换弹结束?: number; 切换结束?: number };
export interface 玩家存档 {
  version: 1 | 2;
  战斗冷却?: 战斗冷却存档;
  载具座位?: { 载具id: string; 座位: 座位标识 };
  载具位置?: { 载具id: string; 位置: 向量; 朝向: number };
  朝向?: number;
  设置?: 玩家设置存档;
  物品栏?: { 槽?: Array<{ 物品id?: unknown; 数量?: unknown }> };
  副手?: { 武器id?: unknown; magazine?: unknown; reserve?: unknown };
  saveVersion?: number;
  原生任务?: unknown;
  cash: number;
  casinoChips: number;
  bank: number;
  health: number;
  armor: number;
  wantedLevel: number;
  wantedHeat: number;
  crimeRecord?: Record<犯罪类型, number>;
  通缉识别?: unknown;
  卡路里?: number;
  主角档案?: unknown;
  主角存档表?: unknown;
  weapons: Partial<Record<武器编号, 武器槽>>;
  携行?: unknown;
  currentWeapon: 武器编号;
  missionProgress: Record<string, number>;
  character: 'lucia' | 'jason';
  位置?: 向量;
  本地模式?: 'parachute' | 'diving';
  垂直速度?: number;
  篮球得分: number;
  篮球投篮数: number;
  篮球冷却到: number;
  篮筐完成表: string[];
  专注值: number;
  专注增益记录: number[];
  水下发现?: string[];
  氧气?: number;
  任务步骤?: Record<string, number>;
  玩法场次?: Record<string, number>;
  玩法最高分?: Record<string, number>;
  玩法金牌?: Record<string, number>;
  钓鱼图鉴?: string[];
  收藏条目?: string[];
  挑战状态?: 挑战存档;
  竞速最佳圈速?: Record<string, number>;
}
export interface 玩家状态 {
  id: string;
  displayName: string;
  position: 向量;
  heading: number;
  设置: 玩家设置存档 | null;
  health: number;
  armor: number;
  体力: number;
  卡路里: number;
  alive: boolean;
  vehicleId: string | null;
  vehicleSeat: 座位标识;
  cash: number;
  casinoChips: number;
  bank: number;
  weapon: 武器编号;
  weapons: Partial<Record<武器编号, 武器槽>>;
  携行: 携行配置;
  wantedLevel: number;
  wantedHeat: number;
  crimeRecord: Record<犯罪类型, number>;
  通缉识别: 识别描述;
  missionProgress: Record<string, number>;
  character: 'lucia' | 'jason';
  主角档案: Record<主角编号, 主角状态档案>;
  主角存档表: Record<主角编号, 主角档案>;
  lastInputSequence: number;
  lastFireAt: number;
  reloadUntil: number;
  切换完毕At: number;
  物品栏: 物品栏容器;
  副手: 副手武器 | null;
  本次用手: '主' | '副';
  移动方向: 向量;
  移动速度: number;
  垂直速度: number;
  垂直输入: number;
  本地模式: 'person' | 'car' | 'cyclist' | 'helicopter' | 'boat' | 'swim' | 'diving' | 'parachute';
  移动剩余: number;
  篮球得分: number;
  篮球投篮数: number;
  篮球目标: number;
  篮球进行中: boolean;
  篮球冷却到: number;
  篮球剩余毫秒: number;
  篮筐完成表: string[];
  专注值: number;
  专注增益记录: number[];
  水下发现: string[];
  氧气: number;
  存档修订: number;
  任务步骤: Record<string, number>;
  原生任务存档: Record<string, unknown> | null;
  玩法场次: Record<string, number>;
  玩法最高分: Record<string, number>;
  玩法金牌: Record<string, number>;
  钓鱼图鉴: string[];
  收藏条目: string[];
  挑战状态: 挑战状态;
  挑战迁移提示: 迁移提示 | null;
  竞速最佳圈速: Record<string, number>;
  传送冷却到: number;
  动物冷却到: number;
  撞击: 人体撞击状态;
  室内: 室内状态 | null;
  最后输入At: number;
}
export interface 玩家输入 {
  sequence: number;
  clientTime: number;
  moveX: number;
  moveY: number;
  lookX: number;
  lookY: number;
  actions: string[];
  character?: 'lucia' | 'jason';
  speed?: number;
  vehicleMode?: 'person' | 'car' | 'cyclist' | 'helicopter' | 'boat' | 'swim' | 'diving' | 'parachute';
  vertical?: number;
  室内?: 室内输入 | null;
}
export interface 网络实体 {
  id: string;
  kind: 'player' | 'vehicle' | 'ped' | 'pickup';
  position: 向量;
  heading: number;
  variant: string;
  seats?: number;
  型号?: string;
  任务归属?: string;
  损伤?: Record<string, number>;
  占用?: string[];
  储物?: { 总件数: number; 已用格: number; 格子上限: number; 单格上限: number; 修订: number; 变化: unknown[] };
}
export interface 房间快照 {
  tick: number;
  serverTime: number;
  players: Array<Pick<玩家状态, 'id' | 'displayName' | 'position' | 'heading' | 'health' | 'alive' | 'vehicleId' | 'vehicleSeat' | 'character' | 'weapon' | '本地模式'> & { action: string; actionSpeed: number; actionServerTime: number }>;
  entities: 网络实体[];
  self?: Omit<Partial<玩家状态>, '物品栏' | '副手' | '本次用手'> & { focus: number; 通缉状态?: 通缉状态; 通缉热区?: 通缉热区 | null; 通缉识别?: 识别描述; 主角?: 主角页快照; action: string; 抢劫?: unknown; 玩法?: unknown; 姿态?: unknown; 附近警察?: Array<{ x: number; z: number; 类型: '步行' | '拦截点'; 种类?: 警察单位种类; 状态?: 警察行为状态 }>; 物品栏?: { 总件数: number; 已用格: number; 格子上限: number; 单格上限: number; 修订: number; 变化: unknown[]; 槽?: Array<readonly [string, number]>; 物品?: string[] }; 副手?: { 武器id: string; magazine: number; reserve: number } | null; 收藏?: string[]; 挑战完成?: string[]; 金牌?: string[]; 篮筐进度?: unknown; 原生任务修订?: number };
  room?: Record<string, unknown>;
  missions?: Array<[string, number, number, number | null]>;
  legacyMissions?: Array<{ id: string; titleKey: string; descriptionKey?: string; reward?: number; minimumLevel?: number; status?: string; steps?: string[]; step?: number; 类型?: string; 章节?: number; 前置?: string[]; 前置满足?: boolean }>;
  objectives?: Array<{ x?: number; z?: number; radius?: number; 任务id?: string; 原型?: string; 步骤key?: string; 选项?: string[] } | null>;
  missionEntities?: Array<{ id: string; kind: string; 类型: string; 规格?: string; x: number; y: number; z: number; 存活: boolean }>;
  casino?: unknown;
}
export interface 领域事件 {
  type: string;
  actorId?: string;
  targetId?: string;
  payload?: Record<string, unknown>;
}
export function 玩家出生点(id: string): 向量 {
  return 玩家出生坐标(id);
}

export function 初始玩家存档(): 玩家存档 {
  return { version: 2, cash: 500, casinoChips: 0, bank: 0, health: 100, armor: 0, wantedLevel: 0, wantedHeat: 0, crimeRecord: 空犯罪档案(), weapons: { fists: { magazine: 0, reserve: 0 } }, currentWeapon: 'fists', missionProgress: {}, character: 'lucia', 篮球得分: 0, 篮球投篮数: 0, 篮球冷却到: 0, 篮筐完成表: [], 专注值: 0, 专注增益记录: [], 玩法场次: {}, 玩法最高分: {}, 玩法金牌: {}, 钓鱼图鉴: [] };
}
export function 空犯罪档案(): Record<犯罪类型, number> {
  return { shot_fired: 0, kill_ped: 0, kill_cop: 0, carjack: 0, steal_police_vehicle: 0, rob_ped: 0, rob_store: 0, hit_cop_vehicle: 0, hit_cop: 0, explosion: 0, attack_helicopter: 0, kill_swat: 0, jewelry_robbery: 0, bank_robbery: 0, vault_robbery: 0 };
}
export function 体型档位(卡路里: unknown): 体型编号 {
  const 值 = typeof 卡路里 === 'number' && Number.isFinite(卡路里) ? 卡路里 : 卡路里参数.初始;
  for (const 档 of 体型档位表) if (值 <= 档.卡路里上限) return 档.编号;
  return 体型档位表[体型档位表.length - 1].编号;
}
export function 体型标题键(编号: unknown): string {
  const 档 = 体型档位表.find(项 => 项.编号 === 编号);
  return 档 ? 档.标题键 : '';
}
export function 初始主角档案(): 主角状态档案 {
  return { 卡路里: 卡路里参数.初始, 体力: 体力上限, 犯罪统计: 空犯罪档案() };
}
function 武器拥有表(weapons: Partial<Record<武器编号, 武器槽>>): Record<string, boolean> {
  const 拥有: Record<string, boolean> = {};
  for (const 编号 of 武器顺序) if (weapons[编号]) 拥有[编号] = true;
  return 拥有;
}
function 携行转快照(携行: 携行配置): Record<string, readonly string[]> {
  const 结果: Record<string, readonly string[]> = {};
  for (const [类别, 列表] of Object.entries(携行)) {
    if (!Array.isArray(列表)) continue;
    结果[类别] = Object.freeze(列表.filter((项): 项 is string => typeof 项 === 'string'));
  }
  return Object.freeze(结果);
}
export function 采集主角档案(player: 玩家状态): 主角档案 {
  return {
    位置: Object.freeze({ x: player.position.x, y: player.position.y, z: player.position.z }),
    生命: Math.max(0, Math.min(100, Math.round(player.health))),
    通缉: Object.freeze({ 等级: Math.max(0, Math.min(6, Math.round(player.wantedLevel))), 热度: Math.max(0, Math.min(100, Math.round(player.wantedHeat))) }),
    携行: 携行转快照(player.携行),
    现金: Math.max(0, Math.min(最大现金, Math.round(player.cash)))
  };
}
export function 初始主角存档表(player: 玩家状态): Record<主角编号, 主角档案> {
  const 当前 = 采集主角档案(player);
  return { lucia: 当前, jason: 当前 };
}
export function 切换主角(player: 玩家状态, 新角色: 主角编号): boolean {
  if (player.character === 新角色) return false;
  const 离开前 = 采集主角档案(player);
  const 存档表 = player.主角存档表 ?? (player.主角存档表 = { lucia: 离开前, jason: 离开前 });
  存档表[player.character] = 离开前;
  player.主角档案[player.character] = { 卡路里: player.卡路里, 体力: player.体力, 犯罪统计: { ...player.crimeRecord } };
  const 状态档案 = player.主角档案[新角色] ?? 初始主角档案();
  const 五字段 = 存档表[新角色] ?? 离开前;
  player.character = 新角色;
  player.卡路里 = 状态档案.卡路里;
  player.体力 = 状态档案.体力;
  player.crimeRecord = { ...空犯罪档案(), ...状态档案.犯罪统计 };
  player.position = { x: 五字段.位置.x, y: 五字段.位置.y, z: 五字段.位置.z };
  player.health = 有限整数(五字段.生命, 0, 100, player.health);
  player.wantedLevel = 有限整数(五字段.通缉.等级, 0, 6, player.wantedLevel);
  player.wantedHeat = 有限整数(五字段.通缉.热度, 0, 100, player.wantedHeat);
  player.cash = 有限整数(五字段.现金, 0, 最大现金, player.cash);
  player.携行 = 规范携行(武器拥有表(player.weapons), 五字段.携行, player.weapon);
  存档表[新角色] = 采集主角档案(player);
  return true;
}
export function 主角页快照(player: 玩家状态): 主角页快照 {
  const 档案 = {} as Record<主角编号, 主角页条目>;
  for (const 编号 of 主角编号顺序) {
    const 当前 = 编号 === player.character;
    const 源 = 当前 ? { 卡路里: player.卡路里, 体力: player.体力, 犯罪统计: player.crimeRecord } : player.主角档案[编号] ?? 初始主角档案();
    const 卡路里 = Math.max(卡路里参数.下限, Math.min(卡路里参数.上限, Math.round(源.卡路里)));
    档案[编号] = { 卡路里, 体力: Math.max(0, Math.min(体力上限, Math.round(源.体力))), 体型: 体型档位(卡路里), 犯罪统计: { ...空犯罪档案(), ...源.犯罪统计 } };
  }
  return { 当前: player.character, 档案 };
}
export function 从存档创建玩家(id: string, displayName: string, save: unknown): 玩家状态 {
  const base = 初始玩家存档();
  const source = typeof save === 'object' && save !== null ? save as Partial<玩家存档> : {};
  const 角色: 主角编号 = source.character === 'jason' ? 'jason' : 'lucia';
  const 主角档案表 = 解析主角档案表(source.主角档案, 角色, source.crimeRecord, source.卡路里);
  const 当前犯罪记录 = 主角档案表[角色].犯罪统计;
  const missionProgress: Record<string, number> = {};
  if (source.missionProgress && typeof source.missionProgress === 'object') {
    for (const [任务, 进度] of Object.entries(source.missionProgress)) {
      if ((Object.hasOwn(任务定义表, 任务) || 原生任务编号.has(任务)) && (进度 === 0 || 进度 === 1 || 进度 === 2)) missionProgress[任务] = 进度;
    }
  }
  const 任务步骤: Record<string, number> = {};
  if (source.任务步骤 && typeof source.任务步骤 === 'object') {
    for (const [任务, 步骤] of Object.entries(source.任务步骤)) {
      if (原生任务编号.has(任务)) { if (Number.isSafeInteger(步骤) && (步骤 as number) >= 0 && (步骤 as number) <= 100) 任务步骤[任务] = 步骤 as number; continue; }
      const 定义 = Object.hasOwn(任务定义表, 任务) ? 任务定义表[任务] : null;
      if (定义 && Number.isSafeInteger(步骤) && (步骤 as number) >= 0 && (步骤 as number) <= 定义.steps.length) 任务步骤[任务] = 步骤 as number;
    }
  }
  const 挑战迁移 = source.挑战状态 ? null : 迁移旧存档({ 玩法场次: source.玩法场次, 玩法金牌: source.玩法金牌 });
  const 挑战 = source.挑战状态 ? 反序列化挑战(source.挑战状态) : { 挑战完成: 挑战迁移?.挑战完成 ?? [], 金牌: 挑战迁移?.金牌 ?? [], 奖励已发: [] as string[] };
  const 挑战迁移提示 = 挑战迁移 && (挑战迁移.旧金牌次数 > 0 || 挑战迁移.旧挑战完成数 > 0) ? 挑战迁移.提示 : null;
  const 竞速最佳圈速: Record<string, number> = {};
  if (source.竞速最佳圈速 && typeof source.竞速最佳圈速 === 'object') {
    for (const [赛道, 毫秒] of Object.entries(source.竞速最佳圈速)) {
      if (typeof 赛道 !== 'string' || 赛道.length === 0 || 赛道.length > 32) continue;
      if (!Number.isFinite(毫秒) || (毫秒 as number) <= 0 || (毫秒 as number) > 1e9) continue;
      竞速最佳圈速[赛道] = Math.round(毫秒 as number);
    }
  }
  const weapons: Partial<Record<武器编号, 武器槽>> = { fists: { magazine: 0, reserve: 0 } };
  if (source.weapons && typeof source.weapons === 'object') {
    for (const [key, value] of Object.entries(source.weapons)) {
      if (是武器编号(key)) {
        const raw = value as Partial<武器槽>;
        weapons[key] = { magazine: 有限整数(raw.magazine, 0, 1000, 0), reserve: 有限整数(raw.reserve, 0, 100000, 0) };
      }
    }
  }
  const currentWeapon = typeof source.currentWeapon === 'string' && Object.hasOwn(weapons, source.currentWeapon) ? source.currentWeapon as 武器编号 : 'fists';
  const 携行 = 规范携行(武器拥有表(weapons), source.携行, currentWeapon);
  const 存档在水中 = 是水域坐标(source.位置);
  const 潜水中 = 存档在水中 && source.本地模式 === 'diving' && 有限整数(source.氧气, 0, 潜水参数.最大氧气, 0) > 0;
  const 出生点 = source.位置 ? 存档在水中 ? 约束潜水坐标(source.位置) : 约束世界坐标(source.位置) : 玩家出生点(id);
  const 本地模式 = source.本地模式 === 'parachute' && 出生点.y > 0 ? 'parachute' : 潜水中 ? 'diving' : 'person';
  const 氧气 = 本地模式 === 'diving' ? 有限整数(source.氧气, 0, 潜水参数.最大氧气, 潜水参数.最大氧气) : 潜水参数.最大氧气;
  const 篮筐完成表 = Array.isArray(source.篮筐完成表) ? [...new Set(source.篮筐完成表.filter((编号): 编号 is string => typeof 编号 === 'string' && 编号.length > 0 && 编号.length <= 64))] : [];
  const 专注增益记录 = Array.isArray(source.专注增益记录) ? source.专注增益记录.filter((时间): 时间 is number => typeof 时间 === 'number' && Number.isSafeInteger(时间) && 时间 > 0 && 时间 <= 1e15).sort((甲, 乙) => 甲 - 乙) : [];
  const 清洗后物品栏 = 清洗物品栏(还原物品栏(source.物品栏));
  if (清洗后物品栏.清除.length > 0) 日志实例().信息('背包', '存档幽灵格清洗', { 玩家: id, 清除: 清洗后物品栏.清除.map(槽 => ({ 物品id: 槽.物品id, 数量: 槽.数量 })) });
  const 生命 = 有限整数(source.health, 1, 100, base.health);
  const 现金 = 有限整数(source.cash, 0, 最大现金, base.cash);
  const 通缉等级 = 有限整数(source.wantedLevel, 0, 6, 0);
  const 通缉热度 = 有限整数(source.wantedHeat, 0, 100, 0);
  const 主角存档表 = 解析主角存档表(source.主角存档表, { 位置: 出生点, 生命, 通缉: { 等级: 通缉等级, 热度: 通缉热度 }, 携行, 现金 });
   return { id, displayName: displayName.slice(0, 50), position: 出生点, heading: 规范朝向(source.朝向), 设置: 规范化玩家设置(source.设置) ?? null, health: 生命, armor: 有限整数(source.armor, 0, 100, base.armor), 体力: 体力上限, 卡路里: 主角档案表[角色].卡路里, alive: true, vehicleId: null, vehicleSeat: 'driver', cash: 现金, casinoChips: 有限整数(source.casinoChips, 0, 最大筹码, base.casinoChips), bank: 有限整数(source.bank, 0, 最大现金, base.bank), weapon: currentWeapon, weapons, 携行, wantedLevel: 通缉等级, wantedHeat: 通缉热度, crimeRecord: 当前犯罪记录, 通缉识别: 规范化识别(source.通缉识别), missionProgress, character: 角色, 主角档案: 主角档案表, 主角存档表, lastInputSequence: -1, lastFireAt: 冷却时间(source.战斗冷却?.上次开火, -Infinity), reloadUntil: 冷却时间(source.战斗冷却?.换弹结束, 0), 切换完毕At: 冷却时间(source.战斗冷却?.切换结束, 0), 物品栏: 清洗后物品栏.栏, 副手: 解析副手(source.副手), 本次用手: '主', 移动方向: { x: 0, y: 0, z: 0 }, 移动速度: 0, 垂直速度: 有限整数(source.垂直速度, -16, 16, 0), 垂直输入: 0, 本地模式, 移动剩余: 0, 篮球得分: 有限整数(source.篮球得分, 0, 篮球投篮上限, 0), 篮球投篮数: 有限整数(source.篮球投篮数, 0, 篮球投篮上限, 0), 篮球目标: 0, 篮球进行中: false, 篮球冷却到: 有限整数(source.篮球冷却到, 0, 1e15, 0), 篮球剩余毫秒: 0, 篮筐完成表, 专注值: 有限整数(source.专注值, 0, 专注值上限, 0), 专注增益记录, 水下发现: Array.isArray(source.水下发现) ? [...new Set(source.水下发现.filter(id => typeof id === 'string' && id.length > 0 && id.length <= 64))] : [], 氧气, 存档修订: 有限整数(source.saveVersion, 0, 1e15, 0), 任务步骤, 原生任务存档: source.原生任务 && typeof source.原生任务 === 'object' ? structuredClone(source.原生任务) as Record<string, unknown> : null, 玩法场次: 解析计数表(source.玩法场次), 玩法最高分: 解析计数表(source.玩法最高分), 玩法金牌: 解析计数表(source.玩法金牌), 钓鱼图鉴: Array.isArray(source.钓鱼图鉴) ? [...new Set(source.钓鱼图鉴.filter((项): 项 is string => typeof 项 === 'string' && 项.length > 0 && 项.length <= 64))] : [], 收藏条目: Array.isArray(source.收藏条目) ? [...new Set(source.收藏条目.filter((项): 项 is string => typeof 项 === 'string' && 项.length > 0 && 项.length <= 64))] : [], 挑战状态: 挑战, 挑战迁移提示, 竞速最佳圈速, 传送冷却到: 0, 动物冷却到: 0, 撞击: 初始化撞击状态(), 室内: null, 最后输入At: Number.NEGATIVE_INFINITY };
}
function 解析副手(原始: unknown): 副手武器 | null {
  if (!原始 || typeof 原始 !== 'object') return null;
  const 源 = 原始 as { 武器id?: unknown; magazine?: unknown; reserve?: unknown };
  if (typeof 源.武器id !== 'string' || 源.武器id.length === 0 || 源.武器id.length > 32) return null;
  return {
    武器id: 源.武器id,
    magazine: Math.max(0, Math.min(999, Math.floor(Number(源.magazine) || 0))),
    reserve: Math.max(0, Math.min(9999, Math.floor(Number(源.reserve) || 0))),
    本枪毫秒: 0,
    上次开火: -Infinity
  };
}

function 解析计数表(value: unknown, 上限 = 1000000): Record<string, number> {
  const 结果: Record<string, number> = {};
  if (!value || typeof value !== 'object') return 结果;
  for (const [键, 值] of Object.entries(value)) {
    if (键.length === 0 || 键.length > 32) continue;
    if (typeof 值 !== 'number' || !Number.isSafeInteger(值) || 值 < 0 || 值 > 上限) continue;
    结果[键] = 值;
  }
  return 结果;
}
function 写入犯罪计数(原始: unknown, 目标: Record<犯罪类型, number>): void {
  if (!原始 || typeof 原始 !== 'object' || Array.isArray(原始)) return;
  for (const [类型, 次数] of Object.entries(原始 as Record<string, unknown>)) {
    if (!Object.hasOwn(目标, 类型)) continue;
    if (typeof 次数 !== 'number' || !Number.isSafeInteger(次数) || 次数 < 0 || 次数 > 1000000) continue;
    目标[类型 as 犯罪类型] = 次数;
  }
}
function 解析主角档案表(原始: unknown, 角色: 主角编号, 旧犯罪: unknown, 旧卡路里: unknown): Record<主角编号, 主角状态档案> {
  const 表: Record<主角编号, 主角状态档案> = { lucia: 初始主角档案(), jason: 初始主角档案() };
  const 源 = 原始 && typeof 原始 === 'object' && !Array.isArray(原始) ? 原始 as Record<string, unknown> : null;
  for (const 编号 of 主角编号顺序) {
    const 项 = 源?.[编号];
    if (!项 || typeof 项 !== 'object' || Array.isArray(项)) continue;
    const 记录 = 项 as Record<string, unknown>;
    表[编号].卡路里 = 有限整数(记录.卡路里, 卡路里参数.下限, 卡路里参数.上限, 卡路里参数.初始);
    表[编号].体力 = 有限整数(记录.体力, 0, 体力上限, 体力上限);
    写入犯罪计数(记录.犯罪统计, 表[编号].犯罪统计);
  }
  if (!源?.[角色]) {
    写入犯罪计数(旧犯罪, 表[角色].犯罪统计);
    表[角色].卡路里 = 有限整数(旧卡路里, 卡路里参数.下限, 卡路里参数.上限, 卡路里参数.初始);
  }
  return 表;
}
function 解析主角存档表(原始: unknown, 当前: 主角档案): Record<主角编号, 主角档案> {
  const 表: Record<主角编号, 主角档案> = { lucia: 当前, jason: 当前 };
  const 源 = 原始 && typeof 原始 === 'object' && !Array.isArray(原始) ? 原始 as Record<string, unknown> : null;
  if (!源) return 表;
  for (const 编号 of 主角编号顺序) {
    const 槽 = 规范主角档案(源[编号]);
    if (!槽) continue;
    const 位置 = 是水域坐标(槽.位置) ? 约束潜水坐标(槽.位置) : 约束世界坐标(槽.位置);
    表[编号] = { ...槽, 位置: Object.freeze({ x: 位置.x, y: 位置.y, z: 位置.z }) };
  }
  return 表;
}
function 有限整数(value: unknown, min: number, max: number, fallback: number): number {  return typeof value === 'number' && Number.isFinite(value) ? Math.max(min, Math.min(max, Math.round(value))) : fallback;
}
function 冷却时间(值: unknown, 保底: number): number {
  if (typeof 值 !== 'number' || !Number.isFinite(值)) return 保底;
  if (值 <= 0) return 保底;
  return Math.min(值, Date.now() + 60000);
}
function 规范朝向(值: unknown): number {
  return typeof 值 === 'number' && Number.isFinite(值) ? Math.atan2(Math.sin(值), Math.cos(值)) : 0;
}
export function 导出主角档案(player: 玩家状态): Record<主角编号, 主角状态档案> {
  const 表 = {} as Record<主角编号, 主角状态档案>;
  for (const 编号 of 主角编号顺序) {
    const 源 = 编号 === player.character ? { 卡路里: player.卡路里, 体力: player.体力, 犯罪统计: player.crimeRecord } : player.主角档案[编号] ?? 初始主角档案();
    表[编号] = { 卡路里: Math.round(源.卡路里), 体力: Math.round(源.体力), 犯罪统计: { ...源.犯罪统计 } };
  }
  return 表;
}
export function 导出主角存档表(player: 玩家状态): Record<主角编号, 主角档案> {
  return { ...(player.主角存档表 ?? {}), [player.character]: 采集主角档案(player) } as Record<主角编号, 主角档案>;
}
export function 导出玩家快照字段(player: 玩家状态): 快照玩家字段 {
  const 武器表: Record<string, { magazine: number; reserve: number }> = {};
  for (const [编号, 槽] of Object.entries(player.weapons)) {
    if (!槽) continue;
    武器表[编号] = { magazine: 槽.magazine, reserve: 槽.reserve };
  }
  const 携行: Record<string, string[]> = {};
  for (const [类别, 列表] of Object.entries(player.携行)) 携行[类别] = [...列表];
  const 犯罪记录: Record<string, number> = {};
  for (const [类型, 次数] of Object.entries(player.crimeRecord)) 犯罪记录[类型] = 次数;
  const 主角档案: Record<string, { 卡路里: number; 体力: number; 犯罪统计: Record<string, number> }> = {};
  for (const [编号, 档案] of Object.entries(player.主角档案)) {
    const 统计: Record<string, number> = {};
    for (const [类型, 次数] of Object.entries(档案.犯罪统计)) 统计[类型] = 次数;
    主角档案[编号] = { 卡路里: 档案.卡路里, 体力: 档案.体力, 犯罪统计: 统计 };
  }
  const 主角存档表: Record<string, { 位置: 向量; 生命: number; 通缉: { 等级: number; 热度: number }; 携行: Record<string, string[]>; 现金: number }> = {};
  for (const [编号, 档案] of Object.entries(player.主角存档表)) {
    const 携行表: Record<string, string[]> = {};
    for (const [类别, 列表] of Object.entries(档案.携行)) 携行表[类别] = [...列表];
    主角存档表[编号] = {
      位置: { x: 档案.位置.x, y: 档案.位置.y, z: 档案.位置.z },
      生命: 档案.生命,
      通缉: { 等级: 档案.通缉.等级, 热度: 档案.通缉.热度 },
      携行: 携行表,
      现金: 档案.现金
    };
  }
  const 战斗冷却: { 上次开火?: number; 换弹结束?: number; 切换结束?: number } = {};
  if (Number.isFinite(player.lastFireAt)) 战斗冷却.上次开火 = player.lastFireAt;
  if (player.reloadUntil) 战斗冷却.换弹结束 = player.reloadUntil;
  if (player.切换完毕At) 战斗冷却.切换结束 = player.切换完毕At;
  return {
    角色: player.character,
    位置: { x: player.position.x, y: player.position.y, z: player.position.z },
    朝向: player.heading,
    室内: player.室内 ? { 场所: player.室内.场所, x: player.室内.x, z: player.室内.z, 旋转: player.室内.旋转, 朝向: player.室内.heading } : null,
    本地模式: player.本地模式,
    生命: player.health,
    护甲: player.armor,
    体力: player.体力,
    卡路里: player.卡路里,
    现金: player.cash,
    银行: player.bank,
    筹码: player.casinoChips,
    武器表,
    当前武器: player.weapon,
    携行,
    副手: player.副手 ? { 武器id: player.副手.武器id, magazine: player.副手.magazine, reserve: player.副手.reserve } : null,
    物品栏: { 槽: player.物品栏.槽.map(槽 => ({ 物品id: 槽.物品id, 数量: 槽.数量 })) },
    收藏: [...player.收藏条目],
    任务进度: { ...player.missionProgress },
    任务步骤: { ...player.任务步骤 },
    原生任务存档: player.原生任务存档 ? structuredClone(player.原生任务存档) as Record<string, unknown> : null,
    挑战: { 挑战完成: [...player.挑战状态.挑战完成], 金牌: [...player.挑战状态.金牌], 奖励已发: [...player.挑战状态.奖励已发] },
    钓鱼图鉴: [...player.钓鱼图鉴],
    竞速最佳圈速: { ...player.竞速最佳圈速 },
    篮球状态: { 得分: player.篮球得分, 投篮数: player.篮球投篮数, 冷却到: player.篮球冷却到, 篮筐完成表: [...player.篮筐完成表] },
    专注: { 值: player.专注值, 增益记录: [...player.专注增益记录] },
    水下发现: [...player.水下发现],
    氧气: player.氧气,
    通缉: { 等级: player.wantedLevel, 热度: player.wantedHeat },
    犯罪识别: { ...player.通缉识别 },
    犯罪记录,
    主角档案,
    主角存档表,
    战斗冷却,
    篮球冷却: player.篮球冷却到,
    设置: player.设置 ? structuredClone(player.设置) : null
  };
}

export function 导出玩家存档(player: 玩家状态): 玩家存档 {
  return { version: 2, 载具座位: player.vehicleId ? { 载具id: player.vehicleId, 座位: player.vehicleSeat } : undefined, 朝向: 规范朝向(player.heading), 设置: player.设置 ? structuredClone(player.设置) : undefined, 物品栏: { 槽: player.物品栏.槽.map(槽 => ({ ...槽 })) }, 副手: player.副手 ? { 武器id: player.副手.武器id, magazine: player.副手.magazine, reserve: player.副手.reserve } : undefined, 战斗冷却: { 上次开火: Number.isFinite(player.lastFireAt) ? player.lastFireAt : undefined, 换弹结束: player.reloadUntil || undefined, 切换结束: player.切换完毕At || undefined }, saveVersion: player.存档修订, 原生任务: player.原生任务存档 ?? undefined, 任务步骤: { ...player.任务步骤 }, 玩法场次: { ...player.玩法场次 }, 玩法最高分: { ...player.玩法最高分 }, 玩法金牌: { ...player.玩法金牌 }, 钓鱼图鉴: [...player.钓鱼图鉴], 收藏条目: [...player.收藏条目], ...{ 卡路里: player.卡路里, 主角档案: 导出主角档案(player), 主角存档表: 导出主角存档表(player) }, cash: player.cash, casinoChips: player.casinoChips, bank: player.bank, health: player.health, armor: player.armor, wantedLevel: player.wantedLevel, wantedHeat: player.wantedHeat, crimeRecord: structuredClone(player.crimeRecord), weapons: structuredClone(player.weapons), 携行: structuredClone(player.携行), currentWeapon: player.weapon, missionProgress: structuredClone(player.missionProgress), character: player.character, 位置: { ...player.position }, ...(player.本地模式 === 'parachute' || player.本地模式 === 'diving' ? { 本地模式: player.本地模式, 垂直速度: player.垂直速度 } : {}), 水下发现: [...player.水下发现], 氧气: player.本地模式 === 'diving' ? player.氧气 : 潜水参数.最大氧气, 篮球得分: player.篮球得分, 篮球投篮数: player.篮球投篮数, 篮球冷却到: player.篮球冷却到, 篮筐完成表: [...player.篮筐完成表], 专注值: player.专注值, 专注增益记录: [...player.专注增益记录], 挑战状态: { 版本: 1, 挑战完成: [...player.挑战状态.挑战完成], 金牌: [...player.挑战状态.金牌], 奖励已发: [...player.挑战状态.奖励已发] }, 竞速最佳圈速: { ...player.竞速最佳圈速 } };
}
