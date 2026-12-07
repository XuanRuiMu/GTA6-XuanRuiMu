import { 按类型取锚点, type 地点锚点 } from './地点注册表.js';
import { 东西道路X, 东西道路Z } from './罪恶都市世界.js';
import { 取物品定义 } from './物品定义.js';

export type 车种 = '轿车' | '跑车' | '卡车' | '巴士' | '摩托' | '快艇' | '直升机';

export type 载具规格 = Readonly<{
  车种: 车种;
  名称键: string;
  格数上限: number;
  件数上限: number;
  载重上限: number;
  车价: number;
}>;

export const 载具规格表: Readonly<Record<车种, 载具规格>> = Object.freeze({
  轿车: Object.freeze({ 车种: '轿车' as const, 名称键: '载具.车种.轿车', 格数上限: 6, 件数上限: 72, 载重上限: 120, 车价: 28000 }),
  跑车: Object.freeze({ 车种: '跑车' as const, 名称键: '载具.车种.跑车', 格数上限: 5, 件数上限: 60, 载重上限: 90, 车价: 85000 }),
  卡车: Object.freeze({ 车种: '卡车' as const, 名称键: '载具.车种.卡车', 格数上限: 8, 件数上限: 96, 载重上限: 240, 车价: 42000 }),
  巴士: Object.freeze({ 车种: '巴士' as const, 名称键: '载具.车种.巴士', 格数上限: 8, 件数上限: 96, 载重上限: 200, 车价: 60000 }),
  摩托: Object.freeze({ 车种: '摩托' as const, 名称键: '载具.车种.摩托', 格数上限: 1, 件数上限: 12, 载重上限: 20, 车价: 12000 }),
  快艇: Object.freeze({ 车种: '快艇' as const, 名称键: '载具.车种.快艇', 格数上限: 4, 件数上限: 48, 载重上限: 100, 车价: 55000 }),
  直升机: Object.freeze({ 车种: '直升机' as const, 名称键: '载具.车种.直升机', 格数上限: 5, 件数上限: 60, 载重上限: 120, 车价: 180000 })
});

export const 车型车种映射: Readonly<Record<string, 车种>> = Object.freeze({
  taxi: '轿车',
  sedan: '轿车',
  suv: '轿车',
  police: '轿车',
  coupe: '跑车',
  race: '跑车',
  pickup: '卡车',
  van: '卡车',
  minivan: '卡车',
  bus: '巴士',
  bicycle: '摩托',
  boat: '快艇',
  helicopter: '直升机',
  plane: '直升机'
});

export function 取车种(车型: unknown): 车种 {
  return typeof 车型 === 'string' ? 车型车种映射[车型] ?? '轿车' : '轿车';
}

export function 取载具规格(车型: unknown): 载具规格 {
  return 载具规格表[取车种(车型)];
}

export type 储物槽 = { 物品id: string; 数量: number };
export type 储物栏 = { 槽: 储物槽[] };

export type 储物拒绝码 =
  | 'STORAGE_UNKNOWN_ITEM'
  | 'STORAGE_INVALID_COUNT'
  | 'STORAGE_NOT_OWNED'
  | 'STORAGE_FULL_GRID'
  | 'STORAGE_FULL_COUNT'
  | 'STORAGE_OVER_WEIGHT'
  | 'STORAGE_NOT_ENOUGH'
  | 'STORAGE_BACKPACK_FULL'
  | 'STORAGE_TOO_FAR'
  | 'STORAGE_OCCUPIED'
  | 'STORAGE_NOT_OPEN';

export const 物品重量表: Readonly<Record<string, number>> = Object.freeze({
  武器: 2,
  弹药: 0.2,
  护甲: 1.5,
  食物: 0.5,
  鱼: 0.8,
  赃物: 1
});

export const 默认可搬重量 = 1;

export function 物品单位重量(物品id: string): number {
  const 定义 = 取物品定义(物品id);
  return 定义 ? 物品重量表[定义.类别] ?? 默认可搬重量 : 默认可搬重量;
}

export function 空储物栏(): 储物栏 {
  return { 槽: [] };
}

export function 储物总件数(栏: 储物栏): number {
  return 栏.槽.reduce((和, 槽) => 和 + 槽.数量, 0);
}

export function 储物总重量(栏: 储物栏): number {
  return 栏.槽.reduce((和, 槽) => 和 + 物品单位重量(槽.物品id) * 槽.数量, 0);
}

export function 储物格数(栏: 储物栏): number {
  return 栏.槽.filter(槽 => 槽.数量 > 0).length;
}

export function 储物数量(栏: 储物栏, 物品id: string): number {
  return 栏.槽.reduce((和, 槽) => 槽.物品id === 物品id ? 和 + 槽.数量 : 和, 0);
}

function 复制栏(栏: 储物栏): 储物栏 {
  return { 槽: 栏.槽.map(槽 => ({ ...槽 })) };
}

export type 储物成功 = { ok: true; 栏: 储物栏; 件数: number };
export type 储物失败 = { ok: false; 码: 储物拒绝码 };
export type 储物结果 = 储物成功 | 储物失败;

export function 放入储物(栏: 储物栏, 物品id: string, 件数: unknown, 规格: 载具规格, 玩家拥有: number): 储物结果 {
  if (typeof 物品id !== 'string' || 物品id.length === 0 || 物品id.length > 48) return { ok: false, 码: 'STORAGE_UNKNOWN_ITEM' };
  const 数量 = Math.floor(Number(件数));
  if (!Number.isFinite(数量) || 数量 <= 0) return { ok: false, 码: 'STORAGE_INVALID_COUNT' };
  const 拥有 = Math.floor(Number(玩家拥有));
  if (!Number.isFinite(拥有) || 拥有 < 数量) return { ok: false, 码: 'STORAGE_NOT_OWNED' };
  const 已有 = 储物数量(栏, 物品id);
  if (已有 === 0 && 储物格数(栏) >= 规格.格数上限) return { ok: false, 码: 'STORAGE_FULL_GRID' };
  if (储物总件数(栏) + 数量 > 规格.件数上限) return { ok: false, 码: 'STORAGE_FULL_COUNT' };
  if (储物总重量(栏) + 物品单位重量(物品id) * 数量 > 规格.载重上限) return { ok: false, 码: 'STORAGE_OVER_WEIGHT' };
  const 栏副本 = 复制栏(栏);
  const 命中 = 栏副本.槽.find(槽 => 槽.物品id === 物品id && 槽.数量 > 0);
  if (命中) 命中.数量 += 数量;
  else 栏副本.槽.push({ 物品id, 数量 });
  return { ok: true, 栏: 栏副本, 件数: 储物总件数(栏副本) };
}

export function 取出储物(栏: 储物栏, 物品id: string, 件数: unknown): 储物结果 {
  if (typeof 物品id !== 'string' || 物品id.length === 0 || 物品id.length > 48) return { ok: false, 码: 'STORAGE_UNKNOWN_ITEM' };
  const 数量 = Math.floor(Number(件数));
  if (!Number.isFinite(数量) || 数量 <= 0) return { ok: false, 码: 'STORAGE_INVALID_COUNT' };
  const 已有 = 储物数量(栏, 物品id);
  if (已有 < 数量) return { ok: false, 码: 'STORAGE_NOT_ENOUGH' };
  const 栏副本 = 复制栏(栏);
  let 余额 = 数量;
  for (let 索引 = 栏副本.槽.length - 1; 索引 >= 0 && 余额 > 0; 索引 -= 1) {
    const 槽 = 栏副本.槽[索引];
    if (槽.物品id !== 物品id) continue;
    const 拿 = Math.min(槽.数量, 余额);
    槽.数量 -= 拿;
    余额 -= 拿;
  }
  栏副本.槽 = 栏副本.槽.filter(槽 => 槽.数量 > 0);
  return { ok: true, 栏: 栏副本, 件数: 储物总件数(栏副本) };
}

export function 规范化储物栏(原始: unknown, 规格: 载具规格): 储物栏 {
  const 源 = 原始 && typeof 原始 === 'object' ? (原始 as { 槽?: unknown }).槽 : null;
  if (!Array.isArray(源)) return 空储物栏();
  let 合计 = 0;
  let 重量 = 0;
  const 槽: 储物槽[] = [];
  for (const 项 of 源) {
    if (!项 || typeof 项 !== 'object') continue;
    const 记录 = 项 as { 物品id?: unknown; 数量?: unknown };
    if (typeof 记录.物品id !== 'string' || 记录.物品id.length === 0 || 记录.物品id.length > 48) continue;
    const 数量 = Math.floor(Number(记录.数量));
    if (!Number.isFinite(数量) || 数量 <= 0) continue;
    const 可留 = Math.min(数量, 规格.件数上限 - 合计);
    const 单重 = 物品单位重量(记录.物品id);
    const 按重量 = Math.floor((规格.载重上限 - 重量) / 单重);
    const 实留 = Math.min(可留, 按重量);
    if (实留 <= 0) continue;
    const 已有 = 槽.find(墨 => 墨.物品id === 记录.物品id);
    if (已有) 已有.数量 += 实留;
    else 槽.push({ 物品id: 记录.物品id, 数量: 实留 });
    合计 += 实留;
    重量 += 单重 * 实留;
    if (槽.length >= 规格.格数上限) break;
  }
  return { 槽 };
}

export const 车库参数 = Object.freeze({
  每玩家车位数: 8,
  存取半径: 28,
  召唤费: 250,
  召唤冷却毫秒: 60000,
  找回费: 500,
  卖车折旧比例: 0.6,
  登记费比例: 0.02,
  最低登记费: 100,
  道路吸附半径: 240
});

export type 车库点位 = Readonly<{ id: string; 名称键: string; x: number; z: number; 半径: number }>;

function 转点位(锚点: 地点锚点): 车库点位 {
  return Object.freeze({ id: 锚点.id, 名称键: '车库.点位', x: 锚点.x, z: 锚点.z, 半径: 锚点.半径 });
}

export const 车库点位表: readonly 车库点位[] = Object.freeze(
  [...按类型取锚点('停车楼'), ...按类型取锚点('停车场')].map(转点位)
);

export function 最近车库点位(x: number, z: number, 最大距离: number = Number.POSITIVE_INFINITY): 车库点位 | null {
  if (!Number.isFinite(x) || !Number.isFinite(z)) return null;
  let 最近: 车库点位 | null = null;
  let 最近距离 = 最大距离;
  for (const 点位 of 车库点位表) {
    const 距离 = Math.hypot(点位.x - x, 点位.z - z);
    if (距离 <= 最近距离) {
      最近距离 = 距离;
      最近 = 点位;
    }
  }
  return 最近;
}

export function 在车库范围内(位置: { x: number; z: number } | null | undefined): boolean {
  if (!位置 || !Number.isFinite(位置.x) || !Number.isFinite(位置.z)) return false;
  const 点位 = 最近车库点位(位置.x, 位置.z, 车库参数.存取半径);
  return 点位 !== null;
}

export type 道路点 = Readonly<{ x: number; z: number; heading: number }>;

export function 最近道路点(x: number, z: number, 最大距离: number = 车库参数.道路吸附半径): 道路点 | null {
  if (!Number.isFinite(x) || !Number.isFinite(z)) return null;
  let 最近: 道路点 | null = null;
  let 最近距离 = 最大距离;
  for (const 道X of 东西道路X) {
    for (const 道Z of 东西道路Z) {
      const 距离 = Math.hypot(道X - x, 道Z - z);
      if (距离 <= 最近距离) {
        最近距离 = 距离;
        最近 = { x: 道X, z: 道Z, heading: 0 };
      }
    }
  }
  return 最近;
}

export type 载具状态 = '世界' | '停放' | '被盗' | '已售';

export type 载具记录 = {
  载具id: string;
  车型: string;
  车种: 车种;
  所有者: string;
  状态: 载具状态;
  位置: { x: number; y: number; z: number; heading: number } | null;
  改装: Record<string, number>;
  追踪器: boolean;
};

export type 车库状态 = {
  玩家id: string;
  车位: 载具记录[];
  上次召唤At: number;
};

export type 车库拒绝码 =
  | 'GARAGE_NO_VEHICLE'
  | 'GARAGE_NOT_OWNER'
  | 'GARAGE_FULL'
  | 'GARAGE_ALREADY_STORED'
  | 'GARAGE_NOT_STORED'
  | 'GARAGE_STOLEN'
  | 'GARAGE_TOO_FAR'
  | 'GARAGE_NOT_ENOUGH_CASH'
  | 'GARAGE_COOLDOWN'
  | 'GARAGE_NO_ROAD'
  | 'GARAGE_IN_USE'
  | 'GARAGE_ALREADY_REGISTERED';

export type 车库成功<T> = { ok: true; 车库: 车库状态; 数据: T };
export type 车库失败 = { ok: false; 码: 车库拒绝码 };
export type 车库结果<T> = 车库成功<T> | 车库失败;

export function 建车库(玩家id: string): 车库状态 {
  return { 玩家id, 车位: [], 上次召唤At: -Infinity };
}

export function 复制车库(车库: 车库状态): 车库状态 {
  return {
    玩家id: 车库.玩家id,
    上次召唤At: 车库.上次召唤At,
    车位: 车库.车位.map(车 => ({ ...车, 位置: 车.位置 ? { ...车.位置 } : null, 改装: { ...车.改装 } }))
  };
}

export function 取售价(规格: 载具规格): number {
  return Math.floor(规格.车价 * 车库参数.卖车折旧比例);
}

export function 取登记费(规格: 载具规格): number {
  return Math.max(车库参数.最低登记费, Math.round(规格.车价 * 车库参数.登记费比例));
}

export function 注册载具(车库: 车库状态, 载具id: string, 现金: number): 车库结果<{ 费用: number; 追踪器: boolean; 售价: number }> {
  const 车 = 找车(车库, 载具id);
  if (!车) return { ok: false, 码: 'GARAGE_NO_VEHICLE' };
  if (车.所有者 !== 车库.玩家id) return { ok: false, 码: 'GARAGE_NOT_OWNER' };
  if (车.状态 === '已售') return { ok: false, 码: 'GARAGE_NO_VEHICLE' };
  if (车.追踪器) return { ok: false, 码: 'GARAGE_ALREADY_REGISTERED' };
  const 规格 = 载具规格表[车.车种];
  const 费用 = 取登记费(规格);
  if (!Number.isFinite(现金) || 现金 < 费用) return { ok: false, 码: 'GARAGE_NOT_ENOUGH_CASH' };
  const 副本 = 复制车库(车库);
  找车(副本, 载具id)!.追踪器 = true;
  return { ok: true, 车库: 副本, 数据: { 费用, 追踪器: true, 售价: 取售价(规格) } };
}

export function 找车(车库: 车库状态, 载具id: string): 载具记录 | null {
  return 车库.车位.find(车 => 车.载具id === 载具id) ?? null;
}

export function 登记载具(车库: 车库状态, 载具id: string, 车型: string, 位置: 载具记录['位置'] = null): 车库结果<载具记录> {
  const 已有 = 找车(车库, 载具id);
  if (已有) return { ok: true, 车库, 数据: 已有 };
  if (车库.车位.length >= 车库参数.每玩家车位数) return { ok: false, 码: 'GARAGE_FULL' };
  const 记录: 载具记录 = { 载具id, 车型, 车种: 取车种(车型), 所有者: 车库.玩家id, 状态: '世界', 位置, 改装: {}, 追踪器: false };
  const 副本 = 复制车库(车库);
  副本.车位.push(记录);
  return { ok: true, 车库: 副本, 数据: 记录 };
}

export function 存车(车库: 车库状态, 载具id: string, 玩家位置: { x: number; z: number } | null): 车库结果<载具记录> {
  if (!在车库范围内(玩家位置)) return { ok: false, 码: 'GARAGE_TOO_FAR' };
  const 车 = 找车(车库, 载具id);
  if (!车) return { ok: false, 码: 'GARAGE_NO_VEHICLE' };
  if (车.所有者 !== 车库.玩家id) return { ok: false, 码: 'GARAGE_NOT_OWNER' };
  if (车.状态 === '停放') return { ok: false, 码: 'GARAGE_ALREADY_STORED' };
  if (车.状态 === '被盗') return { ok: false, 码: 'GARAGE_STOLEN' };
  if (车.状态 === '已售') return { ok: false, 码: 'GARAGE_NO_VEHICLE' };
  const 副本 = 复制车库(车库);
  const 目标 = 找车(副本, 载具id)!;
  目标.状态 = '停放';
  目标.位置 = null;
  return { ok: true, 车库: 副本, 数据: 目标 };
}

export function 取车(车库: 车库状态, 载具id: string, 玩家位置: { x: number; z: number } | null): 车库结果<载具记录> {
  if (!在车库范围内(玩家位置)) return { ok: false, 码: 'GARAGE_TOO_FAR' };
  const 车 = 找车(车库, 载具id);
  if (!车) return { ok: false, 码: 'GARAGE_NO_VEHICLE' };
  if (车.所有者 !== 车库.玩家id) return { ok: false, 码: 'GARAGE_NOT_OWNER' };
  if (车.状态 === '被盗') return { ok: false, 码: 'GARAGE_STOLEN' };
  if (车.状态 !== '停放') return { ok: false, 码: 'GARAGE_NOT_STORED' };
  const 落点 = 最近车库点位(玩家位置!.x, 玩家位置!.z, 车库参数.存取半径);
  const 副本 = 复制车库(车库);
  const 目标 = 找车(副本, 载具id)!;
  目标.状态 = '世界';
  目标.位置 = 落点 ? { x: 落点.x, y: 0, z: 落点.z, heading: 0 } : { x: 玩家位置!.x, y: 0, z: 玩家位置!.z, heading: 0 };
  return { ok: true, 车库: 副本, 数据: 目标 };
}

export function 召唤(车库: 车库状态, 载具id: string, 玩家位置: { x: number; z: number } | null, 现金: number, 现在: number): 车库结果<{ 落点: 道路点; 费用: number }> {
  const 车 = 找车(车库, 载具id);
  if (!车) return { ok: false, 码: 'GARAGE_NO_VEHICLE' };
  if (车.所有者 !== 车库.玩家id) return { ok: false, 码: 'GARAGE_NOT_OWNER' };
  if (车.状态 === '被盗') return { ok: false, 码: 'GARAGE_STOLEN' };
  if (车.状态 === '已售') return { ok: false, 码: 'GARAGE_NO_VEHICLE' };
  if (!玩家位置) return { ok: false, 码: 'GARAGE_NO_ROAD' };
  if (现在 - 车库.上次召唤At < 车库参数.召唤冷却毫秒) return { ok: false, 码: 'GARAGE_COOLDOWN' };
  if (现金 < 车库参数.召唤费) return { ok: false, 码: 'GARAGE_NOT_ENOUGH_CASH' };
  const 落点 = 最近道路点(玩家位置.x, 玩家位置.z);
  if (!落点) return { ok: false, 码: 'GARAGE_NO_ROAD' };
  const 副本 = 复制车库(车库);
  const 目标 = 找车(副本, 载具id)!;
  目标.状态 = '世界';
  目标.位置 = { x: 落点.x, y: 0, z: 落点.z, heading: 落点.heading };
  副本.上次召唤At = 现在;
  return { ok: true, 车库: 副本, 数据: { 落点, 费用: 车库参数.召唤费 } };
}

export function 登记被盗(车库: 车库状态, 载具id: string): 车库结果<载具记录> {
  const 车 = 找车(车库, 载具id);
  if (!车) return { ok: false, 码: 'GARAGE_NO_VEHICLE' };
  if (车.状态 === '被盗') return { ok: false, 码: 'GARAGE_STOLEN' };
  const 副本 = 复制车库(车库);
  const 目标 = 找车(副本, 载具id)!;
  目标.状态 = '被盗';
  return { ok: true, 车库: 副本, 数据: 目标 };
}

export function 找回(车库: 车库状态, 载具id: string, 玩家位置: { x: number; z: number } | null, 现金: number): 车库结果<{ 费用: number }> {
  if (!在车库范围内(玩家位置)) return { ok: false, 码: 'GARAGE_TOO_FAR' };
  const 车 = 找车(车库, 载具id);
  if (!车) return { ok: false, 码: 'GARAGE_NO_VEHICLE' };
  if (车.状态 !== '被盗') return { ok: false, 码: 'GARAGE_NO_VEHICLE' };
  if (现金 < 车库参数.找回费) return { ok: false, 码: 'GARAGE_NOT_ENOUGH_CASH' };
  const 副本 = 复制车库(车库);
  const 目标 = 找车(副本, 载具id)!;
  目标.状态 = '停放';
  目标.位置 = null;
  return { ok: true, 车库: 副本, 数据: { 费用: 车库参数.找回费 } };
}

export function 卖车(车库: 车库状态, 载具id: string): 车库结果<{ 金额: number }> {
  const 车 = 找车(车库, 载具id);
  if (!车) return { ok: false, 码: 'GARAGE_NO_VEHICLE' };
  if (车.所有者 !== 车库.玩家id) return { ok: false, 码: 'GARAGE_NOT_OWNER' };
  if (车.状态 === '被盗') return { ok: false, 码: 'GARAGE_STOLEN' };
  if (车.状态 === '已售') return { ok: false, 码: 'GARAGE_NO_VEHICLE' };
  const 规格 = 载具规格表[车.车种];
  const 金额 = 取售价(规格);
  const 副本 = 复制车库(车库);
  const 目标 = 找车(副本, 载具id)!;
  目标.状态 = '已售';
  目标.位置 = null;
  return { ok: true, 车库: 副本, 数据: { 金额 } };
}

export type 取用申请 = { 玩家id: string; 载具id: string; 时间: number };

export function 裁决取用(申请们: readonly 取用申请[]): Array<{ 载具id: string; 玩家id: string }> {
  const 按车 = new Map<string, 取用申请[]>();
  for (const 申请 of 申请们) {
    const 列表 = 按车.get(申请.载具id);
    if (列表) 列表.push(申请);
    else 按车.set(申请.载具id, [申请]);
  }
  const 结果: Array<{ 载具id: string; 玩家id: string }> = [];
  for (const [载具id, 列表] of 按车) {
    const 排序 = [...列表].sort((左, 右) => 左.时间 - 右.时间 || (左.玩家id < 右.玩家id ? -1 : 左.玩家id > 右.玩家id ? 1 : 0));
    结果.push({ 载具id, 玩家id: 排序[0].玩家id });
  }
  结果.sort((左, 右) => (左.载具id < 右.载具id ? -1 : 左.载具id > 右.载具id ? 1 : 0));
  return 结果;
}
