import {
  成就领域, 序列化成就, 反序列化成就, type 成就状态
} from '../../shared/domain/成就领域.js';
import { 完成度领域, type 完成度输入, type 完成度快照 } from '../../shared/domain/完成度领域.js';
import { 规范化内容, type 存档内容, type 存档任务项, type 存档物品项, type 恢复报告 } from '../../shared/domain/存档.js';
import { 记录静默异常 } from '../../shared/domain/静默异常.js';

export const 旧本地存档键前缀: readonly string[] = Object.freeze(['leonida.save.v', 'leonida.achievement.']);
export const 旧本地孤立键: readonly string[] = Object.freeze(['leonida.profile']);

export function 清理旧本地存档(): string[] {
  const 存储 = globalThis.localStorage;
  if (!存储) return [];
  const 删除: string[] = [];
  try {
    const 长度 = Number((存储 as unknown as { length?: unknown }).length);
    const 键们: string[] = [];
    for (let 序 = 0; 序 < (Number.isFinite(长度) ? 长度 : 0); 序 += 1) {
      const 键 = (存储 as unknown as { key?(序: number): string | null }).key?.(序) ?? null;
      if (typeof 键 === 'string') 键们.push(键);
    }
    for (const 键 of 键们) {
      if (!旧本地存档键前缀.some(前缀 => 键.startsWith(前缀))) continue;
      存储.removeItem(键);
      删除.push(键);
    }
    for (const 键 of 旧本地孤立键) {
      if (存储.getItem(键) === null) continue;
      存储.removeItem(键);
      删除.push(键);
    }
  } catch (错误) { 记录静默异常('存档', '清理旧键失败', 错误, { 频控: 10 }); }
  return 删除;
}

export const 成就实例 = new 成就领域();
export const 完成度实例 = new 完成度领域();
export const 室内探索记录 = new Set<string>();
export const 载具收集记录 = new Set<string>();
export const 地名探索记录 = new Set<string>();

const 探索编号上限 = 200;
export type 探索类别 = '室内' | '载具' | '地名';

const 探索表 = (类别: 探索类别): Set<string> => 类别 === '室内' ? 室内探索记录 : 类别 === '载具' ? 载具收集记录 : 地名探索记录;

export function 登记探索(类别: 探索类别, 编号: unknown): boolean {
  if (typeof 编号 !== 'string') return false;
  const 值 = 编号.slice(0, 64);
  if (值.length === 0) return false;
  const 表 = 探索表(类别);
  if (表.has(值)) return false;
  表.add(值);
  while (表.size > 探索编号上限) 表.delete(表.values().next().value as string);
  return true;
}

export function 取探索表(): { 室内探索: string[]; 载具收集: string[]; 地名探索: string[] } {
  return { 室内探索: [...室内探索记录], 载具收集: [...载具收集记录], 地名探索: [...地名探索记录] };
}

export function 覆盖探索列表镜像(目标: Set<string>, 值: unknown): void {
  目标.clear();
  if (!Array.isArray(值)) return;
  for (const 项 of 值) {
    if (typeof 项 !== 'string') continue;
    const 编号 = 项.slice(0, 64);
    if (编号.length === 0 || 目标.has(编号)) continue;
    目标.add(编号);
    if (目标.size >= 探索编号上限) break;
  }
}

export function 应用探索存档(原始: { 室内探索?: unknown; 载具收集?: unknown; 地名探索?: unknown } | null | undefined): void {
  有值才覆盖附加进度(原始);
}

export function 构建完成度输入(来源: {
  任务列表?(): Array<{ 状态?: unknown }>;
  挑战状态?(): { 挑战完成?: string[]; 金牌?: string[] };
  收藏列表?(): string[];
  随机事件完成数?(): number;
} | null = null): 完成度输入 {
  const 任务 = 来源?.任务列表?.() ?? [];
  const 挑战 = 来源?.挑战状态?.() ?? { 挑战完成: [], 金牌: [] };
  return {
    任务完成: 任务.filter(项 => String(项?.状态 ?? '') === '已完成').length,
    挑战完成: Array.isArray(挑战.挑战完成) ? 挑战.挑战完成.length : 0,
    金牌完成: Array.isArray(挑战.金牌) ? 挑战.金牌.length : 0,
    收藏: 来源?.收藏列表?.()?.length ?? 0,
    随机事件: Math.max(0, Math.floor(Number(来源?.随机事件完成数?.()) || 0)),
    成就: 成就实例.快照().已解锁.length,
    室内: 室内探索记录.size,
    载具: 载具收集记录.size,
    地名: 地名探索记录.size
  };
}

export function 取完成度快照(来源?: Parameters<typeof 构建完成度输入>[0]): 完成度快照 {
  return 完成度实例.快照(构建完成度输入(来源 ?? null));
}

export function 取成就状态(): 成就状态 {
  return 成就实例.快照();
}

export type 存档世界 = {
  取角色(): string;
  取位置(): { x: number; y: number; z: number; 朝向: number } | null;
  取现金(): number;
  设现金(值: number): boolean;
  取银行(): number;
  取武器(): Record<string, { magazine: number; reserve: number }>;
  取当前武器(): string;
  取任务进度(): 存档任务项[];
  设任务进度(项: 存档任务项[]): boolean;
  取物品栏(): 存档物品项[];
  设物品栏(项: 存档物品项[]): boolean;
  取背包?(): 存档物品项[];
  取收藏(): string[];
  设收藏(项: string[]): boolean;
  取载具(): string;
  设载具(编号: string): boolean;
  取游玩秒数(): number;
  取游戏时间分钟(): number;
  取进度(): number;
  取地名(): string;
};

export function 采集状态(世界: 存档世界, 现在游戏时间分钟?: number): 存档内容 | null {
  const 位置 = 世界.取位置();
  if (!位置) return null;
  const 成就 = 序列化成就(成就实例.快照());
  const 完成度 = 完成度实例.存档();
  const 探索 = 取探索表();
  const 内容 = 规范化内容({
    角色: 世界.取角色(),
    位置: { x: 位置.x, y: 位置.y, z: 位置.z },
    朝向: 位置.朝向,
    现金: 世界.取现金(),
    银行: 世界.取银行(),
    武器: 世界.取武器(),
    当前武器: 世界.取当前武器(),
    任务进度: 世界.取任务进度(),
    物品栏: 世界.取物品栏(),
    背包: 世界.取背包?.() ?? [],
    收藏: 世界.取收藏(),
    载具: 世界.取载具(),
    游玩秒数: 世界.取游玩秒数(),
    游戏时间分钟: 现在游戏时间分钟 ?? 世界.取游戏时间分钟(),
    进度: 世界.取进度(),
    地名: 世界.取地名(),
    ...(成就.已解锁.length > 0 || 成就.已领取.length > 0 || Object.keys(成就.进度).length > 0 ? { 成就 } : {}),
    ...(完成度.最近获得.length > 0 || 完成度.里程碑已领.length > 0 ? { 完成度 } : {}),
    ...(探索.室内探索.length > 0 ? { 室内探索: 探索.室内探索 } : {}),
    ...(探索.载具收集.length > 0 ? { 载具收集: 探索.载具收集 } : {}),
    ...(探索.地名探索.length > 0 ? { 地名探索: 探索.地名探索 } : {})
  });
  return 内容;
}

export function 恢复状态(存档: 存档内容, 世界: 存档世界): 恢复报告 {
  const 已恢复: string[] = [];
  const 未恢复: Array<{ 字段: string; 原因: string }> = [];
  const 尝试 = (字段: string, 执行: () => boolean) => {
    try {
      if (执行()) 已恢复.push(字段);
      else 未恢复.push({ 字段, 原因: '服务端权威，需服务端恢复' });
    } catch {
      未恢复.push({ 字段, 原因: '恢复出错' });
    }
  };
  尝试('现金', () => 世界.设现金(存档.现金));
  尝试('任务进度', () => 世界.设任务进度(存档.任务进度));
  尝试('物品栏', () => 世界.设物品栏(存档.物品栏));
  尝试('收藏', () => 世界.设收藏(存档.收藏));
  尝试('载具', () => 世界.设载具(存档.载具));
  有值才覆盖附加进度(存档);
  return { 成功: 未恢复.length === 0, 已恢复, 未恢复 };
}

export type 附加进度来源 = {
  成就?: unknown;
  完成度?: unknown;
  室内探索?: unknown;
  载具收集?: unknown;
  地名探索?: unknown;
};

function 覆盖成就镜像(值: unknown): void {
  try { 成就实例.设置(反序列化成就(值).状态); } catch (错误) { 记录静默异常('存档', '成就镜像恢复失败', 错误, { 频控: 10 }); }
}

function 覆盖完成度镜像(值: unknown): void {
  try { 完成度实例.恢复(值 as Parameters<typeof 完成度实例.恢复>[0]); } catch (错误) { 记录静默异常('存档', '完成度镜像恢复失败', 错误, { 频控: 10 }); }
}

export function 有值才覆盖附加进度(原始: 附加进度来源 | null | undefined): void {
  if (!原始 || typeof 原始 !== 'object') return;
  if (原始.成就 !== undefined) 覆盖成就镜像(原始.成就);
  if (原始.完成度 !== undefined) 覆盖完成度镜像(原始.完成度);
  if (原始.室内探索 !== undefined) 覆盖探索列表镜像(室内探索记录, 原始.室内探索);
  if (原始.载具收集 !== undefined) 覆盖探索列表镜像(载具收集记录, 原始.载具收集);
  if (原始.地名探索 !== undefined) 覆盖探索列表镜像(地名探索记录, 原始.地名探索);
}

export type 服务端回执 = { 恢复: string[]; 降级: string[]; 拒绝: string[]; 现金: number | null; 权威?: string; 快照?: Record<string, unknown> };

export type 恢复通知 = { 种类: '成功'; 回执: 服务端回执 } | { 种类: '拒绝'; 代码: string; 说明?: string };

export function 请求服务端恢复(槽位: string): boolean {
  const 世界 = (globalThis as unknown as { __leonidaWorld?: { 发送?: (动作: string, 参数?: Record<string, unknown>) => void } }).__leonidaWorld;
  if (typeof 世界?.发送 !== 'function') return false;
  try {
    世界.发送('save:load', { 槽位 });
    return true;
  } catch {
    return false;
  }
}

export function 请求服务端保存(槽位: string): boolean {
  const 世界 = (globalThis as unknown as { __leonidaWorld?: { 发送?: (动作: string, 参数?: Record<string, unknown>) => void } }).__leonidaWorld;
  if (typeof 世界?.发送 !== 'function') return false;
  try {
    世界.发送('save:save', { 槽位 });
    return true;
  } catch {
    return false;
  }
}

const 文本数组 = (值: unknown): string[] =>
  Array.isArray(值) ? 值.map((项) => String(项)).filter((项) => 项.length > 0 && 项.length < 40).slice(0, 40) : [];

export function 解析恢复事件(事件: unknown): 恢复通知 | null {
  const 详情 = (事件 as { detail?: Record<string, unknown> } | null)?.detail;
  if (!详情 || typeof 详情 !== 'object') return null;
  if (详情.type === 'save:loaded') {
    const 载荷 = (详情.payload ?? {}) as Record<string, unknown>;
    const 现金 = Number(载荷.现金);
    return {
      种类: '成功',
      回执: { 恢复: 文本数组(载荷.恢复), 降级: 文本数组(载荷.降级), 拒绝: 文本数组(载荷.越权), 现金: Number.isFinite(现金) ? 现金 : null, ...(typeof 载荷.权威 === 'string' ? { 权威: 载荷.权威 } : {}), ...(载荷.快照 && typeof 载荷.快照 === 'object' ? { 快照: 载荷.快照 as Record<string, unknown> } : {}) }
    };
  }
  if (详情.type === 'save:saved') {
    const 载荷 = (详情.payload ?? {}) as Record<string, unknown>;
    return {
      种类: '成功',
      回执: { 恢复: 文本数组(载荷.接受), 降级: 文本数组(载荷.降级), 拒绝: 文本数组(载荷.越权), 现金: null }
    };
  }
  if (详情.code === 'SAVE_REJECTED') {
    const 代码 = String(详情.原因 ?? 详情.reason ?? 'SAVE_REJECTED');
    const 说明 = typeof 详情.说明 === 'string' ? 详情.说明.slice(0, 120) : '';
    return { 种类: '拒绝', 代码, 说明 };
  }
  return null;
}

export function 应用权威快照(通知: 恢复通知): void {
  if (通知.种类 !== '成功') return;
  const 快照 = 通知.回执.快照;
  if (!快照) return;
  有值才覆盖附加进度(快照);
}

export function 回收拒原因键(原因: string): string {
  if (原因 === '缺少槽位') return '存档.拒绝.缺少槽位';
  if (原因 === '缺少位置') return '存档.拒绝.缺少位置';
  if (原因 === '位置越界') return '存档.拒绝.位置越界';
  if (原因 === '现金越界') return '存档.拒绝.现金越界';
  if (原因 === '收藏越界') return '存档.拒绝.收藏越界';
  if (原因 === '物品数量越界') return '存档.拒绝.物品数量越界';
  if (原因 === '校验不符') return '存档.拒绝.校验不符';
  if (原因 === '版本过新') return '存档.拒绝.版本过新';
  if (原因 === '任务存档不合法') return '存档.拒绝.任务存档不合法';
  if (原因 === '进行中玩法') return '存档.拒绝.进行中玩法';
  return '存档.拒绝.通用';
}

export type { 存档内容, 存档任务项, 存档物品项, 恢复报告 };
