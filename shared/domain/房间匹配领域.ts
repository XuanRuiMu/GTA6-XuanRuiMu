export interface 匹配配置 {
  单线容量: number;
  队伍上限: number;
  邀请有效毫秒: number;
  拒绝冷却毫秒: number;
  重连有效毫秒: number;
}

export const 默认匹配配置: 匹配配置 = Object.freeze({
  单线容量: 32,
  队伍上限: 4,
  邀请有效毫秒: 60 * 1000,
  拒绝冷却毫秒: 2 * 60 * 1000,
  重连有效毫秒: 10 * 60 * 1000
});

export interface 匹配玩家 {
  id: string;
  线号: number;
  加入序号: number;
  加入毫秒: number;
  队伍id: string | null;
}

export interface 离线记录 {
  id: string;
  线号: number;
  队伍id: string | null;
  加入序号: number;
  离开毫秒: number;
  过期毫秒: number;
}

export interface 匹配队伍 {
  id: string;
  队长id: string;
  成员ids: string[];
  创建毫秒: number;
}

export type 邀请类型 = '入队' | '到线';

export interface 匹配邀请 {
  id: string;
  类型: 邀请类型;
  队伍id: string | null;
  邀请人id: string;
  被邀请人id: string;
  线号: number | null;
  创建毫秒: number;
  过期毫秒: number;
}

export interface 匹配状态 {
  配置: 匹配配置;
  线数: number;
  在线: Record<string, 匹配玩家>;
  离线: Record<string, 离线记录>;
  队伍: Record<string, 匹配队伍>;
  邀请: Record<string, 匹配邀请>;
  拒绝冷却: Record<string, number>;
  序号: number;
  队伍序号: number;
  邀请序号: number;
}

export interface 匹配存档 {
  版本: 1;
  配置: 匹配配置;
  线数: number;
  在线: Record<string, 匹配玩家>;
  离线: Record<string, 离线记录>;
  队伍: Record<string, 匹配队伍>;
  邀请: Record<string, 匹配邀请>;
  拒绝冷却: Record<string, number>;
  序号: number;
  队伍序号: number;
  邀请序号: number;
}

export type 匹配失败原因 =
  | '无效玩家'
  | '玩家不在线'
  | '线号不存在'
  | '线满'
  | '队伍不存在'
  | '已有队伍'
  | '不在队伍'
  | '队伍已满'
  | '邀请不存在'
  | '邀请已过期'
  | '邀请已失效'
  | '不能邀请自己'
  | '邀请人不在线'
  | '被邀请人不在线'
  | '拒绝冷却中'
  | '已同线'
  | '对方已有队伍';

export interface 加入结果 {
  成功: boolean;
  线号: number | null;
  重连: boolean;
  新开线: boolean;
  原因: 匹配失败原因 | null;
}

export interface 建队结果 {
  成功: boolean;
  队伍id: string | null;
  原因: 匹配失败原因 | null;
}

export interface 邀请结果 {
  成功: boolean;
  邀请id: string | null;
  重复: boolean;
  原因: 匹配失败原因 | null;
}

export interface 入队结果 {
  成功: boolean;
  队伍id: string | null;
  原线号: number | null;
  新线号: number | null;
  原因: 匹配失败原因 | null;
}

export interface 离队结果 {
  成功: boolean;
  新队长id: string | null;
  解散: boolean;
  原因: 匹配失败原因 | null;
}

export interface 转移结果 {
  成功: boolean;
  原线号: number | null;
  新线号: number | null;
  队员ids: string[];
  原因: 匹配失败原因 | null;
}

export interface 清理结果 {
  邀请: number;
  离线: number;
  冷却: number;
}

export interface 线容量 {
  线号: number;
  人数: number;
  容量: number;
}

export interface 玩家列表项 {
  id: string;
  加入序号: number;
  队长: boolean;
}

export interface 玩家列表组 {
  队伍id: string | null;
  队长id: string | null;
  成员: 玩家列表项[];
}

export interface 好友在线状态 {
  id: string;
  在线: boolean;
  线号: number | null;
  同线: boolean;
}

export interface 队伍成员项 {
  id: string;
  在线: boolean;
  队长: boolean;
  加入序号: number;
}

export interface 跨线迁移规则定义 {
  readonly 携带: readonly string[];
  readonly 重置: readonly string[];
}

export const 跨线迁移规则: 跨线迁移规则定义 = Object.freeze({
  携带: Object.freeze(['账号', '存档', '经济', '队伍归属', '好友关系', '收藏', '任务进度']),
  重置: Object.freeze(['房间内坐标', '载具', '玩法会话', '通缉等级', '警察增援', '潜水状态', '临时互动', '到达观测'])
});

function 整数或默认(值: unknown, 默认值: number, 最小: number): number {
  const 数 = Number(值);
  if (!Number.isFinite(数)) return 默认值;
  return Math.max(最小, Math.floor(数));
}

function 是对象(值: unknown): 值 is Record<string, unknown> {
  return typeof 值 === 'object' && 值 !== null && !Array.isArray(值);
}

function 有限数(值: unknown): number | null {
  const 数 = Number(值);
  return Number.isFinite(数) ? 数 : null;
}

export function 建匹配状态(配置: Partial<匹配配置> = {}): 匹配状态 {
  const 单线容量 = 整数或默认(配置.单线容量, 默认匹配配置.单线容量, 1);
  const 队伍上限 = Math.min(单线容量, 整数或默认(配置.队伍上限, 默认匹配配置.队伍上限, 1));
  return {
    配置: {
      单线容量,
      队伍上限,
      邀请有效毫秒: 整数或默认(配置.邀请有效毫秒, 默认匹配配置.邀请有效毫秒, 0),
      拒绝冷却毫秒: 整数或默认(配置.拒绝冷却毫秒, 默认匹配配置.拒绝冷却毫秒, 0),
      重连有效毫秒: 整数或默认(配置.重连有效毫秒, 默认匹配配置.重连有效毫秒, 0)
    },
    线数: 1,
    在线: {},
    离线: {},
    队伍: {},
    邀请: {},
    拒绝冷却: {},
    序号: 0,
    队伍序号: 0,
    邀请序号: 0
  };
}

function 在线全部(状态: 匹配状态): 匹配玩家[] {
  return Object.values(状态.在线);
}

function 排序玩家(列表: 匹配玩家[]): 匹配玩家[] {
  return [...列表].sort((左, 右) => 左.加入序号 - 右.加入序号 || (左.id < 右.id ? -1 : 左.id > 右.id ? 1 : 0));
}

function 线玩家(状态: 匹配状态, 线号: number): 匹配玩家[] {
  return 排序玩家(在线全部(状态).filter(玩家 => 玩家.线号 === 线号));
}

function 线人数(状态: 匹配状态, 线号: number): number {
  return 线玩家(状态, 线号).length;
}

function 有位置(状态: 匹配状态, 线号: number): boolean {
  return 线人数(状态, 线号) < 状态.配置.单线容量;
}

function 开辟线(状态: 匹配状态): number {
  状态.线数 += 1;
  return 状态.线数;
}

function 最低有空线(状态: 匹配状态): number {
  for (let 线号 = 1; 线号 <= 状态.线数; 线号 += 1) {
    if (有位置(状态, 线号)) return 线号;
  }
  return 开辟线(状态);
}

function 有效线号(状态: 匹配状态, 线号: number): boolean {
  return Number.isInteger(线号) && 线号 >= 1 && 线号 <= 状态.线数;
}

function 队伍在线(状态: 匹配状态, 队伍id: string): 匹配玩家[] {
  return 排序玩家(在线全部(状态).filter(玩家 => 玩家.队伍id === 队伍id));
}

function 成员序号(状态: 匹配状态, id: string): number {
  return 状态.在线[id]?.加入序号 ?? 状态.离线[id]?.加入序号 ?? Number.MAX_SAFE_INTEGER;
}

function 加入玩家(状态: 匹配状态, id: string, 线号: number, 队伍id: string | null, 加入序号: number, 现在: number): void {
  状态.在线[id] = { id, 线号, 加入序号, 加入毫秒: 现在, 队伍id };
  状态.序号 = Math.max(状态.序号, 加入序号);
}

function 移动队伍(状态: 匹配状态, 队伍: 匹配队伍, 目标线: number): void {
  for (const 成员id of 队伍.成员ids) {
    const 在线 = 状态.在线[成员id];
    if (在线) {
      在线.线号 = 目标线;
      continue;
    }
    const 离线 = 状态.离线[成员id];
    if (离线) 离线.线号 = 目标线;
  }
}

function 移出队伍(状态: 匹配状态, 队伍id: string, 玩家id: string): void {
  const 队伍 = 状态.队伍[队伍id];
  if (!队伍) return;
  队伍.成员ids = 队伍.成员ids.filter(id => id !== 玩家id);
  if (队伍.成员ids.length === 0) {
    delete 状态.队伍[队伍id];
    return;
  }
  if (队伍.队长id === 玩家id) {
    队伍.队长id = [...队伍.成员ids].sort((左, 右) => 成员序号(状态, 左) - 成员序号(状态, 右))[0];
  }
}

export function 匹配加入(状态: 匹配状态, id: string, 现在: number): 加入结果 {
  if (!id || id.trim().length === 0) return { 成功: false, 线号: null, 重连: false, 新开线: false, 原因: '无效玩家' };
  const 已在线 = 状态.在线[id];
  if (已在线) return { 成功: true, 线号: 已在线.线号, 重连: false, 新开线: false, 原因: null };
  const 离开 = 状态.离线[id];
  if (离开 && 离开.过期毫秒 > 现在) {
    const 队伍 = 离开.队伍id ? 状态.队伍[离开.队伍id] : null;
    if (队伍 && 队伍.成员ids.includes(id)) {
      const 在线队员 = 队伍在线(状态, 队伍.id);
      const 当前线 = 在线队员[0]?.线号 ?? 离开.线号;
      let 目标线 = 当前线;
      let 新开线 = false;
      if (!有位置(状态, 当前线)) {
        const 需要 = 在线队员.length + 1;
        let 找到: number | null = null;
        for (let 线号 = 1; 线号 <= 状态.线数; 线号 += 1) {
          if (线号 === 当前线) continue;
          if (线人数(状态, 线号) + 需要 <= 状态.配置.单线容量) { 找到 = 线号; break; }
        }
        if (找到 === null) { 找到 = 开辟线(状态); 新开线 = true; }
        目标线 = 找到;
        移动队伍(状态, 队伍, 目标线);
      }
      加入玩家(状态, id, 目标线, 队伍.id, 离开.加入序号, 现在);
      delete 状态.离线[id];
      return { 成功: true, 线号: 目标线, 重连: true, 新开线, 原因: null };
    }
    const 原线数 = 状态.线数;
    const 目标线 = 有位置(状态, 离开.线号) ? 离开.线号 : 最低有空线(状态);
    加入玩家(状态, id, 目标线, null, 离开.加入序号, 现在);
    delete 状态.离线[id];
    return { 成功: true, 线号: 目标线, 重连: true, 新开线: 目标线 > 原线数, 原因: null };
  }
  if (离开) {
    if (离开.队伍id) 移出队伍(状态, 离开.队伍id, id);
    delete 状态.离线[id];
  }
  const 原线数 = 状态.线数;
  const 目标线 = 最低有空线(状态);
  状态.序号 += 1;
  加入玩家(状态, id, 目标线, null, 状态.序号, 现在);
  return { 成功: true, 线号: 目标线, 重连: false, 新开线: 目标线 > 原线数, 原因: null };
}

export function 匹配离开(状态: 匹配状态, id: string, 现在: number): boolean {
  const 玩家 = 状态.在线[id];
  if (!玩家) return false;
  delete 状态.在线[id];
  状态.离线[id] = {
    id,
    线号: 玩家.线号,
    队伍id: 玩家.队伍id,
    加入序号: 玩家.加入序号,
    离开毫秒: 现在,
    过期毫秒: 现在 + 状态.配置.重连有效毫秒
  };
  return true;
}

export function 清理过期(状态: 匹配状态, 现在: number): 清理结果 {
  let 邀请 = 0;
  let 离线 = 0;
  let 冷却 = 0;
  for (const [id, 邀请项] of Object.entries(状态.邀请)) {
    if (邀请项.过期毫秒 <= 现在) {
      delete 状态.邀请[id];
      邀请 += 1;
    }
  }
  for (const [id, 记录] of Object.entries(状态.离线)) {
    if (记录.过期毫秒 <= 现在) {
      delete 状态.离线[id];
      离线 += 1;
      if (记录.队伍id) 移出队伍(状态, 记录.队伍id, id);
    }
  }
  for (const [键, 到期] of Object.entries(状态.拒绝冷却)) {
    if (到期 <= 现在) {
      delete 状态.拒绝冷却[键];
      冷却 += 1;
    }
  }
  return { 邀请, 离线, 冷却 };
}

export function 线快照(状态: 匹配状态): 线容量[] {
  const 结果: 线容量[] = [];
  for (let 线号 = 1; 线号 <= 状态.线数; 线号 += 1) {
    结果.push({ 线号, 人数: 线人数(状态, 线号), 容量: 状态.配置.单线容量 });
  }
  return 结果;
}

export function 线玩家列表(状态: 匹配状态, 线号: number): 玩家列表组[] {
  const 玩家 = 线玩家(状态, 线号);
  const 组 = new Map<string, 玩家列表组>();
  for (const 项 of 玩家) {
    const 键 = 项.队伍id ?? `单人:${项.id}`;
    let 组项 = 组.get(键);
    if (!组项) {
      组项 = { 队伍id: 项.队伍id, 队长id: 项.队伍id ? 状态.队伍[项.队伍id]?.队长id ?? null : null, 成员: [] };
      组.set(键, 组项);
    }
    组项.成员.push({ id: 项.id, 加入序号: 项.加入序号, 队长: 项.队伍id ? 状态.队伍[项.队伍id]?.队长id === 项.id : false });
  }
  return [...组.values()].sort((左, 右) => {
    const 左首 = 左.成员[0];
    const 右首 = 右.成员[0];
    if (左首.加入序号 !== 右首.加入序号) return 左首.加入序号 - 右首.加入序号;
    return 左首.id < 右首.id ? -1 : 左首.id > 右首.id ? 1 : 0;
  });
}

export function 好友状态(状态: 匹配状态, 玩家id: string, 好友ids: readonly string[]): 好友在线状态[] {
  const 自己 = 状态.在线[玩家id];
  const 结果: 好友在线状态[] = [];
  const 已见 = new Set<string>();
  for (const 好友id of 好友ids) {
    if (!好友id || 好友id === 玩家id || 已见.has(好友id)) continue;
    已见.add(好友id);
    const 在线 = 状态.在线[好友id];
    结果.push({ id: 好友id, 在线: Boolean(在线), 线号: 在线?.线号 ?? null, 同线: Boolean(自己 && 在线 && 自己.线号 === 在线.线号) });
  }
  return 结果;
}

export function 建队(状态: 匹配状态, 队长id: string, 现在: number): 建队结果 {
  const 玩家 = 状态.在线[队长id];
  if (!玩家) return { 成功: false, 队伍id: null, 原因: '玩家不在线' };
  if (玩家.队伍id) return { 成功: false, 队伍id: null, 原因: '已有队伍' };
  状态.队伍序号 += 1;
  const 队伍id = `队伍-${状态.队伍序号}`;
  状态.队伍[队伍id] = { id: 队伍id, 队长id, 成员ids: [队长id], 创建毫秒: 现在 };
  玩家.队伍id = 队伍id;
  return { 成功: true, 队伍id, 原因: null };
}

export function 队伍成员(状态: 匹配状态, 队伍id: string): 队伍成员项[] {
  const 队伍 = 状态.队伍[队伍id];
  if (!队伍) return [];
  return [...队伍.成员ids]
    .map(id => ({ id, 在线: Boolean(状态.在线[id]), 队长: 队伍.队长id === id, 加入序号: 成员序号(状态, id) }))
    .sort((左, 右) => 左.加入序号 - 右.加入序号 || (左.id < 右.id ? -1 : 左.id > 右.id ? 1 : 0));
}

export function 邀请入队(状态: 匹配状态, 邀请人id: string, 被邀请人id: string, 现在: number): 邀请结果 {
  const 邀请人 = 状态.在线[邀请人id];
  if (!邀请人) return { 成功: false, 邀请id: null, 重复: false, 原因: '邀请人不在线' };
  if (邀请人id === 被邀请人id) return { 成功: false, 邀请id: null, 重复: false, 原因: '不能邀请自己' };
  const 队伍 = 邀请人.队伍id ? 状态.队伍[邀请人.队伍id] : null;
  if (!队伍) return { 成功: false, 邀请id: null, 重复: false, 原因: '不在队伍' };
  if (!队伍.成员ids.includes(邀请人id)) return { 成功: false, 邀请id: null, 重复: false, 原因: '不在队伍' };
  const 被邀请人 = 状态.在线[被邀请人id];
  if (!被邀请人) return { 成功: false, 邀请id: null, 重复: false, 原因: '被邀请人不在线' };
  if (被邀请人.队伍id) return { 成功: false, 邀请id: null, 重复: false, 原因: '对方已有队伍' };
  if (队伍.成员ids.length >= 状态.配置.队伍上限) return { 成功: false, 邀请id: null, 重复: false, 原因: '队伍已满' };
  const 冷却键 = `入队:${队伍.id}:${被邀请人id}`;
  if ((状态.拒绝冷却[冷却键] ?? 0) > 现在) return { 成功: false, 邀请id: null, 重复: false, 原因: '拒绝冷却中' };
  const 已有 = Object.values(状态.邀请).find(邀请 => 邀请.类型 === '入队' && 邀请.队伍id === 队伍.id && 邀请.被邀请人id === 被邀请人id && 邀请.过期毫秒 > 现在);
  if (已有) return { 成功: true, 邀请id: 已有.id, 重复: true, 原因: null };
  状态.邀请序号 += 1;
  const 邀请id = `邀请-${状态.邀请序号}`;
  状态.邀请[邀请id] = {
    id: 邀请id,
    类型: '入队',
    队伍id: 队伍.id,
    邀请人id,
    被邀请人id,
    线号: null,
    创建毫秒: 现在,
    过期毫秒: 现在 + 状态.配置.邀请有效毫秒
  };
  return { 成功: true, 邀请id, 重复: false, 原因: null };
}

export function 接受入队(状态: 匹配状态, 玩家id: string, 邀请id: string, 现在: number): 入队结果 {
  const 邀请 = 状态.邀请[邀请id];
  if (!邀请 || 邀请.类型 !== '入队' || 邀请.被邀请人id !== 玩家id) {
    return { 成功: false, 队伍id: null, 原线号: null, 新线号: null, 原因: '邀请不存在' };
  }
  if (邀请.过期毫秒 <= 现在) {
    delete 状态.邀请[邀请id];
    return { 成功: false, 队伍id: null, 原线号: null, 新线号: null, 原因: '邀请已过期' };
  }
  const 玩家 = 状态.在线[玩家id];
  if (!玩家) return { 成功: false, 队伍id: null, 原线号: null, 新线号: null, 原因: '玩家不在线' };
  if (玩家.队伍id) return { 成功: false, 队伍id: null, 原线号: null, 新线号: null, 原因: '已有队伍' };
  const 队伍 = 邀请.队伍id ? 状态.队伍[邀请.队伍id] : null;
  if (!队伍) {
    delete 状态.邀请[邀请id];
    return { 成功: false, 队伍id: null, 原线号: null, 新线号: null, 原因: '队伍不存在' };
  }
  if (!队伍.成员ids.includes(邀请.邀请人id)) {
    delete 状态.邀请[邀请id];
    return { 成功: false, 队伍id: null, 原线号: null, 新线号: null, 原因: '邀请已失效' };
  }
  if (队伍.成员ids.length >= 状态.配置.队伍上限) {
    return { 成功: false, 队伍id: null, 原线号: null, 新线号: null, 原因: '队伍已满' };
  }
  const 原线号 = 玩家.线号;
  const 在线队员 = 队伍在线(状态, 队伍.id);
  const 当前线 = 在线队员[0]?.线号 ?? 原线号;
  if (当前线 !== 原线号) {
    let 目标线: number | null = null;
    if (有位置(状态, 当前线)) {
      目标线 = 当前线;
    } else {
      const 需要 = 在线队员.length + 1;
      for (let 线号 = 1; 线号 <= 状态.线数; 线号 += 1) {
        if (线号 === 当前线) continue;
        const 新增 = 线号 === 原线号 ? 在线队员.length : 需要;
        if (线人数(状态, 线号) + 新增 <= 状态.配置.单线容量) {
          目标线 = 线号;
          break;
        }
      }
      if (目标线 === null) 目标线 = 开辟线(状态);
      移动队伍(状态, 队伍, 目标线);
    }
    玩家.线号 = 目标线;
  }
  玩家.队伍id = 队伍.id;
  队伍.成员ids.push(玩家id);
  for (const [键, 邀请项] of Object.entries(状态.邀请)) {
    if (邀请项.类型 === '入队' && 邀请项.被邀请人id === 玩家id) delete 状态.邀请[键];
  }
  return { 成功: true, 队伍id: 队伍.id, 原线号, 新线号: 玩家.线号, 原因: null };
}

export function 拒绝入队(状态: 匹配状态, 玩家id: string, 邀请id: string, 现在: number): boolean {
  const 邀请 = 状态.邀请[邀请id];
  if (!邀请 || 邀请.类型 !== '入队' || 邀请.被邀请人id !== 玩家id) return false;
  delete 状态.邀请[邀请id];
  if (邀请.过期毫秒 <= 现在) return false;
  if (邀请.队伍id) 状态.拒绝冷却[`入队:${邀请.队伍id}:${玩家id}`] = 现在 + 状态.配置.拒绝冷却毫秒;
  return true;
}

export function 离队(状态: 匹配状态, 玩家id: string): 离队结果 {
  const 玩家 = 状态.在线[玩家id];
  if (!玩家) return { 成功: false, 新队长id: null, 解散: false, 原因: '玩家不在线' };
  const 队伍id = 玩家.队伍id;
  if (!队伍id || !状态.队伍[队伍id]) return { 成功: false, 新队长id: null, 解散: false, 原因: '不在队伍' };
  const 是新队长 = 状态.队伍[队伍id].队长id === 玩家id;
  玩家.队伍id = null;
  移出队伍(状态, 队伍id, 玩家id);
  const 队伍 = 状态.队伍[队伍id];
  return {
    成功: true,
    新队长id: 是新队长 ? 队伍?.队长id ?? null : null,
    解散: !队伍,
    原因: null
  };
}

export function 转移队长(状态: 匹配状态, 队长id: string, 新队长id: string): boolean {
  const 队长 = 状态.在线[队长id];
  if (!队长?.队伍id) return false;
  const 队伍 = 状态.队伍[队长.队伍id];
  if (!队伍 || 队伍.队长id !== 队长id || !队伍.成员ids.includes(新队长id)) return false;
  if (!状态.在线[新队长id] || 状态.在线[新队长id].队伍id !== 队伍.id) return false;
  队伍.队长id = 新队长id;
  return true;
}

export function 转移队伍(状态: 匹配状态, 队伍id: string, 目标线: number): 转移结果 {
  const 队伍 = 状态.队伍[队伍id];
  if (!队伍) return { 成功: false, 原线号: null, 新线号: null, 队员ids: [], 原因: '队伍不存在' };
  if (!有效线号(状态, 目标线)) return { 成功: false, 原线号: null, 新线号: null, 队员ids: [], 原因: '线号不存在' };
  const 在线队员 = 队伍在线(状态, 队伍id);
  if (在线队员.length === 0) return { 成功: false, 原线号: null, 新线号: null, 队员ids: [], 原因: '玩家不在线' };
  const 原线号 = 在线队员[0].线号;
  const 队员ids = 在线队员.map(玩家 => 玩家.id);
  if (原线号 === 目标线) return { 成功: true, 原线号, 新线号: 目标线, 队员ids, 原因: null };
  if (线人数(状态, 目标线) + 在线队员.length > 状态.配置.单线容量) {
    return { 成功: false, 原线号, 新线号: null, 队员ids: [], 原因: '线满' };
  }
  移动队伍(状态, 队伍, 目标线);
  return { 成功: true, 原线号, 新线号: 目标线, 队员ids, 原因: null };
}

export function 匹配转移(状态: 匹配状态, 玩家id: string, 目标线: number): 转移结果 {
  const 玩家 = 状态.在线[玩家id];
  if (!玩家) return { 成功: false, 原线号: null, 新线号: null, 队员ids: [], 原因: '玩家不在线' };
  if (!有效线号(状态, 目标线)) return { 成功: false, 原线号: 玩家.线号, 新线号: null, 队员ids: [], 原因: '线号不存在' };
  if (玩家.队伍id) return 转移队伍(状态, 玩家.队伍id, 目标线);
  const 原线号 = 玩家.线号;
  if (原线号 === 目标线) return { 成功: true, 原线号, 新线号: 目标线, 队员ids: [玩家id], 原因: null };
  if (!有位置(状态, 目标线)) return { 成功: false, 原线号, 新线号: null, 队员ids: [], 原因: '线满' };
  玩家.线号 = 目标线;
  return { 成功: true, 原线号, 新线号: 目标线, 队员ids: [玩家id], 原因: null };
}

export function 邀请到线(状态: 匹配状态, 邀请人id: string, 被邀请人id: string, 现在: number): 邀请结果 {
  const 邀请人 = 状态.在线[邀请人id];
  if (!邀请人) return { 成功: false, 邀请id: null, 重复: false, 原因: '邀请人不在线' };
  if (邀请人id === 被邀请人id) return { 成功: false, 邀请id: null, 重复: false, 原因: '不能邀请自己' };
  const 被邀请人 = 状态.在线[被邀请人id];
  if (!被邀请人) return { 成功: false, 邀请id: null, 重复: false, 原因: '被邀请人不在线' };
  if (被邀请人.线号 === 邀请人.线号) return { 成功: false, 邀请id: null, 重复: false, 原因: '已同线' };
  if (被邀请人.队伍id) return { 成功: false, 邀请id: null, 重复: false, 原因: '对方已有队伍' };
  const 冷却键 = `到线:${邀请人id}:${被邀请人id}`;
  if ((状态.拒绝冷却[冷却键] ?? 0) > 现在) return { 成功: false, 邀请id: null, 重复: false, 原因: '拒绝冷却中' };
  const 已有 = Object.values(状态.邀请).find(邀请 => 邀请.类型 === '到线' && 邀请.邀请人id === 邀请人id && 邀请.被邀请人id === 被邀请人id && 邀请.过期毫秒 > 现在);
  if (已有) return { 成功: true, 邀请id: 已有.id, 重复: true, 原因: null };
  状态.邀请序号 += 1;
  const 邀请id = `邀请-${状态.邀请序号}`;
  状态.邀请[邀请id] = {
    id: 邀请id,
    类型: '到线',
    队伍id: null,
    邀请人id,
    被邀请人id,
    线号: 邀请人.线号,
    创建毫秒: 现在,
    过期毫秒: 现在 + 状态.配置.邀请有效毫秒
  };
  return { 成功: true, 邀请id, 重复: false, 原因: null };
}

export function 接受到线邀请(状态: 匹配状态, 玩家id: string, 邀请id: string, 现在: number): 转移结果 {
  const 邀请 = 状态.邀请[邀请id];
  if (!邀请 || 邀请.类型 !== '到线' || 邀请.被邀请人id !== 玩家id) {
    return { 成功: false, 原线号: null, 新线号: null, 队员ids: [], 原因: '邀请不存在' };
  }
  if (邀请.过期毫秒 <= 现在) {
    delete 状态.邀请[邀请id];
    return { 成功: false, 原线号: null, 新线号: null, 队员ids: [], 原因: '邀请已过期' };
  }
  const 玩家 = 状态.在线[玩家id];
  if (!玩家) return { 成功: false, 原线号: null, 新线号: null, 队员ids: [], 原因: '玩家不在线' };
  if (玩家.队伍id) return { 成功: false, 原线号: 玩家.线号, 新线号: null, 队员ids: [], 原因: '已有队伍' };
  const 邀请人 = 状态.在线[邀请.邀请人id];
  if (!邀请人 || 邀请.线号 === null || 邀请人.线号 !== 邀请.线号) {
    delete 状态.邀请[邀请id];
    return { 成功: false, 原线号: 玩家.线号, 新线号: null, 队员ids: [], 原因: '邀请已失效' };
  }
  const 目标线 = 邀请.线号;
  if (!有效线号(状态, 目标线)) {
    delete 状态.邀请[邀请id];
    return { 成功: false, 原线号: 玩家.线号, 新线号: null, 队员ids: [], 原因: '线号不存在' };
  }
  const 原线号 = 玩家.线号;
  if (原线号 === 目标线) {
    delete 状态.邀请[邀请id];
    return { 成功: true, 原线号, 新线号: 目标线, 队员ids: [玩家id], 原因: null };
  }
  if (!有位置(状态, 目标线)) return { 成功: false, 原线号, 新线号: null, 队员ids: [], 原因: '线满' };
  玩家.线号 = 目标线;
  for (const [键, 邀请项] of Object.entries(状态.邀请)) {
    if (邀请项.类型 === '到线' && 邀请项.被邀请人id === 玩家id) delete 状态.邀请[键];
  }
  return { 成功: true, 原线号, 新线号: 目标线, 队员ids: [玩家id], 原因: null };
}

export function 拒绝到线邀请(状态: 匹配状态, 玩家id: string, 邀请id: string, 现在: number): boolean {
  const 邀请 = 状态.邀请[邀请id];
  if (!邀请 || 邀请.类型 !== '到线' || 邀请.被邀请人id !== 玩家id) return false;
  delete 状态.邀请[邀请id];
  if (邀请.过期毫秒 <= 现在) return false;
  状态.拒绝冷却[`到线:${邀请.邀请人id}:${玩家id}`] = 现在 + 状态.配置.拒绝冷却毫秒;
  return true;
}

export function 序列化匹配(状态: 匹配状态): 匹配存档 {
  const 在线: Record<string, 匹配玩家> = {};
  for (const [id, 玩家] of Object.entries(状态.在线)) 在线[id] = { ...玩家 };
  const 离线: Record<string, 离线记录> = {};
  for (const [id, 记录] of Object.entries(状态.离线)) 离线[id] = { ...记录 };
  const 队伍: Record<string, 匹配队伍> = {};
  for (const [id, 队伍项] of Object.entries(状态.队伍)) 队伍[id] = { ...队伍项, 成员ids: [...队伍项.成员ids] };
  const 邀请: Record<string, 匹配邀请> = {};
  for (const [id, 邀请项] of Object.entries(状态.邀请)) 邀请[id] = { ...邀请项 };
  return {
    版本: 1,
    配置: { ...状态.配置 },
    线数: 状态.线数,
    在线,
    离线,
    队伍,
    邀请,
    拒绝冷却: { ...状态.拒绝冷却 },
    序号: 状态.序号,
    队伍序号: 状态.队伍序号,
    邀请序号: 状态.邀请序号
  };
}

export function 反序列化匹配(存档: 匹配存档 | null | undefined): 匹配状态 {
  if (!存档 || 存档.版本 !== 1) return 建匹配状态();
  const 状态 = 建匹配状态(存档.配置);
  状态.线数 = 整数或默认(存档.线数, 1, 1);
  if (是对象(存档.在线)) {
    for (const [id, 值] of Object.entries(存档.在线)) {
      if (!id || !是对象(值)) continue;
      const 线号 = 有限数(值.线号);
      const 加入序号 = 有限数(值.加入序号);
      if (线号 === null || !Number.isInteger(线号) || 线号 < 1 || 线号 > 状态.线数) continue;
      if (加入序号 === null || !Number.isInteger(加入序号) || 加入序号 < 1) continue;
      状态.在线[id] = {
        id,
        线号,
        加入序号,
        加入毫秒: 有限数(值.加入毫秒) ?? 0,
        队伍id: typeof 值.队伍id === 'string' ? 值.队伍id : null
      };
    }
  }
  if (是对象(存档.离线)) {
    for (const [id, 值] of Object.entries(存档.离线)) {
      if (!id || 状态.在线[id] || !是对象(值)) continue;
      const 线号 = 有限数(值.线号);
      const 加入序号 = 有限数(值.加入序号);
      const 过期毫秒 = 有限数(值.过期毫秒);
      if (线号 === null || !Number.isInteger(线号) || 线号 < 1 || 线号 > 状态.线数) continue;
      if (加入序号 === null || !Number.isInteger(加入序号) || 加入序号 < 1) continue;
      if (过期毫秒 === null) continue;
      状态.离线[id] = {
        id,
        线号,
        加入序号,
        队伍id: typeof 值.队伍id === 'string' ? 值.队伍id : null,
        离开毫秒: 有限数(值.离开毫秒) ?? 0,
        过期毫秒
      };
    }
  }
  if (是对象(存档.队伍)) {
    for (const [id, 值] of Object.entries(存档.队伍)) {
      if (!id || !是对象(值) || !Array.isArray(值.成员ids)) continue;
      const 成员ids: string[] = [];
      for (const 成员id of 值.成员ids) {
        if (typeof 成员id !== 'string' || 成员ids.includes(成员id)) continue;
        if (!状态.在线[成员id] && !状态.离线[成员id]) continue;
        成员ids.push(成员id);
      }
      if (成员ids.length === 0) continue;
      const 队长id = typeof 值.队长id === 'string' && 成员ids.includes(值.队长id) ? 值.队长id : 成员ids[0];
      状态.队伍[id] = { id, 队长id, 成员ids, 创建毫秒: 有限数(值.创建毫秒) ?? 0 };
    }
  }
  for (const 玩家 of [...Object.values(状态.在线), ...Object.values(状态.离线)]) {
    if (玩家.队伍id && (!状态.队伍[玩家.队伍id] || !状态.队伍[玩家.队伍id].成员ids.includes(玩家.id))) 玩家.队伍id = null;
  }
  if (是对象(存档.邀请)) {
    for (const [id, 值] of Object.entries(存档.邀请)) {
      if (!id || !是对象(值)) continue;
      const 类型 = 值.类型;
      if (类型 !== '入队' && 类型 !== '到线') continue;
      if (typeof 值.邀请人id !== 'string' || typeof 值.被邀请人id !== 'string') continue;
      const 过期毫秒 = 有限数(值.过期毫秒);
      if (过期毫秒 === null || 值.邀请人id === 值.被邀请人id) continue;
      const 队伍id = typeof 值.队伍id === 'string' ? 值.队伍id : null;
      const 线号 = 有限数(值.线号);
      if (类型 === '入队') {
        if (!队伍id || !状态.队伍[队伍id]) continue;
      } else if (线号 === null || !Number.isInteger(线号) || 线号 < 1 || 线号 > 状态.线数) {
        continue;
      }
      状态.邀请[id] = {
        id,
        类型,
        队伍id,
        邀请人id: 值.邀请人id,
        被邀请人id: 值.被邀请人id,
        线号: 类型 === '到线' ? 线号 : null,
        创建毫秒: 有限数(值.创建毫秒) ?? 0,
        过期毫秒
      };
    }
  }
  if (是对象(存档.拒绝冷却)) {
    for (const [键, 值] of Object.entries(存档.拒绝冷却)) {
      const 到期 = 有限数(值);
      if (键 && 到期 !== null) 状态.拒绝冷却[键] = 到期;
    }
  }
  const 序号s = [...Object.values(状态.在线), ...Object.values(状态.离线)].map(玩家 => 玩家.加入序号);
  状态.序号 = Math.max(0, ...序号s, 有限数(存档.序号) ?? 0);
  状态.队伍序号 = Math.max(0, ...Object.keys(状态.队伍).map(id => Number(id.replace('队伍-', '')) || 0), 有限数(存档.队伍序号) ?? 0);
  状态.邀请序号 = Math.max(0, ...Object.keys(状态.邀请).map(id => Number(id.replace('邀请-', '')) || 0), 有限数(存档.邀请序号) ?? 0);
  return 状态;
}
