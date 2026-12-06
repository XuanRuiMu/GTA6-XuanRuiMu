import {
  存档版本, 存档槽位数量, 自动存档槽位, 槽位清单, 是槽位, 序列化存档, 解析存档, 规范化内容,
  type 存档内容, type 存档文件, type 存档错误, type 存档物品项, type 存档任务项, type 恢复报告
} from '../../shared/domain/存档.js';

export type 存储接口 = {
  读取(键: string): string | null;
  写入(键: string, 值: string): void;
  删除(键: string): void;
};

export function 建本地存储(): 存储接口 {
  return {
    读取: (键) => { try { return globalThis.localStorage?.getItem(键) ?? null; } catch { return null; } },
    写入: (键, 值) => { globalThis.localStorage?.setItem(键, 值); },
    删除: (键) => { globalThis.localStorage?.removeItem(键); }
  };
}

export function 建内存存储(初始: Record<string, string> = {}): 存储接口 & { 快照(): Record<string, string> } {
  const 数据 = new Map<string, string>(Object.entries(初始));
  return {
    读取: (键) => 数据.get(键) ?? null,
    写入: (键, 值) => { 数据.set(键, 值); },
    删除: (键) => { 数据.delete(键); },
    快照: () => Object.fromEntries(数据)
  };
}

export function 存档键(槽位: string): string {
  return `leonida.save.v${存档版本}.${槽位}`;
}

export function 临时键(槽位: string): string {
  return `${存档键(槽位)}.tmp`;
}

export type 写档结果 = { 成功: true } | { 成功: false; 原因: string };

export type 写档选项 = { 允许覆盖?: boolean; 现在?: number };

export function 写档(存储: 存储接口, 槽位: string, 内容: 存档内容, 选项: 写档选项 = {}): 写档结果 {
  if (!是槽位(槽位)) return { 成功: false, 原因: '槽位不存在' };
  if (槽位 !== 自动存档槽位 && Number(槽位) > 存档槽位数量) return { 成功: false, 原因: '槽位不存在' };
  const 规范 = 规范化内容(内容);
  if (!规范) return { 成功: false, 原因: '字段缺失' };
  if (!选项.允许覆盖 && 存储.读取(存档键(槽位)) !== null) return { 成功: false, 原因: '需覆盖确认' };

  const 文本 = 序列化存档(规范, 选项.现在 ?? Date.now());
  try {
    存储.写入(临时键(槽位), 文本);
  } catch {
    try { 存储.删除(临时键(槽位)); } catch {}
    return { 成功: false, 原因: '存储不可用' };
  }
  if (存储.读取(临时键(槽位)) !== 文本) {
    try { 存储.删除(临时键(槽位)); } catch {}
    return { 成功: false, 原因: '写入未生效' };
  }
  const 校验 = 解析存档(存储.读取(临时键(槽位)));
  if (!校验.成功) {
    try { 存储.删除(临时键(槽位)); } catch {}
    return { 成功: false, 原因: 校验.原因 };
  }
  try {
    存储.写入(存档键(槽位), 文本);
  } catch {
    try { 存储.删除(临时键(槽位)); } catch {}
    return { 成功: false, 原因: '存储不可用' };
  }
  if (存储.读取(存档键(槽位)) !== 文本) return { 成功: false, 原因: '提交失败' };
  存储.删除(临时键(槽位));
  return { 成功: true };
}

export type 读档结果 = { 成功: true; 存档: 存档文件; 来自临时: boolean } | { 成功: false; 原因: 存档错误 | '空位' };

export function 读档(存储: 存储接口, 槽位: string): 读档结果 {
  if (!是槽位(槽位)) return { 成功: false, 原因: '格式' };
  const 正式 = 存储.读取(存档键(槽位));
  if (正式 !== null) {
    const 结果 = 解析存档(正式);
    if (结果.成功) return { 成功: true, 存档: 结果.存档, 来自临时: false };
    if (结果.原因 === '校验不符' || 结果.原因 === '格式') {
      const 临时 = 存储.读取(临时键(槽位));
      const 备选 = 解析存档(临时);
      if (备选.成功) {
        try { 存储.写入(存档键(槽位), 临时 as string); 存储.删除(临时键(槽位)); } catch {}
        return { 成功: true, 存档: 备选.存档, 来自临时: true };
      }
    }
    return { 成功: false, 原因: 结果.原因 };
  }
  const 临时 = 存储.读取(临时键(槽位));
  if (临时 === null) return { 成功: false, 原因: '空位' };
  const 结果 = 解析存档(临时);
  if (!结果.成功) return { 成功: false, 原因: 结果.原因 };
  try { 存储.写入(存档键(槽位), 临时); 存储.删除(临时键(槽位)); } catch {}
  return { 成功: true, 存档: 结果.存档, 来自临时: true };
}

export function 删档(存储: 存储接口, 槽位: string): boolean {
  if (!是槽位(槽位)) return false;
  let 删了 = false;
  try {
    if (存储.读取(存档键(槽位)) !== null) { 存储.删除(存档键(槽位)); 删了 = true; }
    if (存储.读取(临时键(槽位)) !== null) { 存储.删除(临时键(槽位)); 删了 = true; }
  } catch { return false; }
  return 删了;
}

export type 槽位状态 = {
  槽位: string;
  存档: 存档文件 | null;
  空位: boolean;
  损坏原因: 存档错误 | null;
};

export function 列出槽位(存储: 存储接口): 槽位状态[] {
  return 槽位清单.map((槽位) => {
    const 结果 = 读档(存储, 槽位);
    if (结果.成功) return { 槽位, 存档: 结果.存档, 空位: false, 损坏原因: null };
    return { 槽位, 存档: null, 空位: 结果.原因 === '空位', 损坏原因: 结果.原因 === '空位' ? null : 结果.原因 };
  });
}

let 原生任务存档缓存: Record<string, unknown> | null = null;
let 缓存监听已装 = false;

export function 记录原生任务存档(self: unknown): void {
  const 值 = (self as { 原生任务存档?: unknown } | null)?.原生任务存档;
  if (值 && typeof 值 === 'object') 原生任务存档缓存 = JSON.parse(JSON.stringify(值)) as Record<string, unknown>;
}

export function 取缓存原生任务存档(): Record<string, unknown> | null {
  return 原生任务存档缓存 ? JSON.parse(JSON.stringify(原生任务存档缓存)) as Record<string, unknown> : null;
}

export function 安装存档缓存(目标: { addEventListener?: (类型: string, 函数: (事件: unknown) => void) => void } | undefined = (globalThis as unknown as { window?: { addEventListener?: (类型: string, 函数: (事件: unknown) => void) => void } }).window): void {
  if (缓存监听已装 || !目标?.addEventListener) return;
  缓存监听已装 = true;
  目标.addEventListener('leonida:world-snapshot', (事件) => {
    const self = (事件 as { detail?: { self?: unknown } } | null)?.detail?.self;
    if (self) 记录原生任务存档(self);
  });
}

export type 存档世界 = {
  取角色(): string;
  取位置(): { x: number; y: number; z: number; 朝向: number } | null;
  移动到(位置: { x: number; y: number; z: number }, 朝向: number): boolean;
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
  const 内容 = 规范化内容({
    角色: 世界.取角色(),
    位置: { x: 位置.x, y: 位置.y, z: 位置.z },
    朝向: 位置.朝向,
    现金: 世界.取现金(),
    银行: 世界.取银行(),
    武器: 世界.取武器(),
    当前武器: 世界.取当前武器(),
    任务进度: 世界.取任务进度(),
    原生任务存档: 取缓存原生任务存档(),
    物品栏: 世界.取物品栏(),
    背包: 世界.取背包?.() ?? [],
    收藏: 世界.取收藏(),
    载具: 世界.取载具(),
    游玩秒数: 世界.取游玩秒数(),
    游戏时间分钟: 现在游戏时间分钟 ?? 世界.取游戏时间分钟(),
    进度: 世界.取进度(),
    地名: 世界.取地名()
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
  尝试('位置', () => 世界.移动到(存档.位置, 存档.朝向));
  尝试('现金', () => 世界.设现金(存档.现金));
  尝试('任务进度', () => 世界.设任务进度(存档.任务进度));
  尝试('物品栏', () => 世界.设物品栏(存档.物品栏));
  尝试('收藏', () => 世界.设收藏(存档.收藏));
  尝试('载具', () => 世界.设载具(存档.载具));
  return { 成功: 未恢复.length === 0, 已恢复, 未恢复 };
}

export type 自动存档选项 = {
  存储: 存储接口;
  世界: 存档世界;
  最小间隔毫秒?: number;
  现在?: () => number;
  目标?: { addEventListener?: (类型: string, 函数: (事件: unknown) => void) => void; removeEventListener?: (类型: string, 函数: (事件: unknown) => void) => void };
};

export type 自动存档句柄 = {
  触发(原因: string): 写档结果;
  停止(): void;
  最近原因(): string;
  最近结果(): 写档结果 | null;
};

export function 安装自动存档(选项: 自动存档选项): 自动存档句柄 {
  const 间隔 = Math.max(0, 选项.最小间隔毫秒 ?? 8000);
  const 取现在 = 选项.现在 ?? (() => Date.now());
  const 目标 = 选项.目标 ?? (globalThis as unknown as 自动存档选项['目标'] & object);
  let 上次 = -Infinity;
  let 最近原因 = '';
  let 最近结果: 写档结果 | null = null;
  let 正在写 = false;

  const 触发 = (原因: string): 写档结果 => {
    if (正在写) return { 成功: false, 原因: '写入进行中' };
    const 时间 = 取现在();
    const 强制 = 原因 === '任务完成';
    if (!强制 && 时间 - 上次 < 间隔) return { 成功: false, 原因: '节流中' };
    正在写 = true;
    try {
      const 内容 = 采集状态(选项.世界);
      if (!内容) return (最近结果 = { 成功: false, 原因: '无有效位置' });
      const 结果 = 写档(选项.存储, 自动存档槽位, 内容, { 允许覆盖: true, 现在: 时间 });
      上次 = 时间;
      最近原因 = 原因;
      最近结果 = 结果;
      return 结果;
    } catch {
      return (最近结果 = { 成功: false, 原因: '自动化异常' });
    } finally {
      正在写 = false;
    }
  };

  const 任务变化 = () => { try { 触发('任务'); } catch {} };
  const 世界事件 = (事件: unknown) => {
    const 类型 = (事件 as { detail?: { type?: string } })?.detail?.type;
    if (类型 === 'mission:completed' || 类型 === 'mission:failed') 触发('任务完成');
  };
  const 进入室内 = () => { 触发('进入室内'); };
  const 就绪 = () => { 触发('进入世界'); };

  目标?.addEventListener?.('leonida:missions', 任务变化);
  目标?.addEventListener?.('leonida:world-event', 世界事件);
  目标?.addEventListener?.('leonida:indoor-changed', 进入室内);
  目标?.addEventListener?.('leonida:player-ready', 就绪);

  return {
    触发,
    停止() {
      目标?.removeEventListener?.('leonida:missions', 任务变化);
      目标?.removeEventListener?.('leonida:world-event', 世界事件);
      目标?.removeEventListener?.('leonida:indoor-changed', 进入室内);
      目标?.removeEventListener?.('leonida:player-ready', 就绪);
    },
    最近原因: () => 最近原因,
    最近结果: () => 最近结果
  };
}

type 运行时世界 = {
  快照?: { self?: Record<string, unknown>; room?: Record<string, unknown> };
  任务列表?: () => Array<{ id?: unknown; 状态?: unknown; 步骤?: unknown }>;
  收藏列表?: () => string[];
  完成度?: () => { 总?: number } | null;
  发送?: (动作: string, 参数?: unknown) => void;
};

export function 建世界适配器(): 存档世界 {
  const 取运行时 = (): 运行时世界 | null => (globalThis as unknown as { __leonidaWorld?: 运行时世界 }).__leonidaWorld ?? null;
  const 取管理 = () => (globalThis as unknown as { __game?: { controllerManager?: Record<string, (...参数: never[]) => unknown> } }).__game?.controllerManager ?? null;
  const 自身 = (): Record<string, unknown> => 取运行时()?.快照?.self ?? {};
  const 开始时 = Date.now();

  const 取位置 = () => {
    const 管理 = 取管理();
    const 实体 = 管理?.getActiveEntity as undefined | (() => { position?: { x: number; y: number; z: number }; heading?: number });
    if (typeof 实体 !== 'function') return null;
    const 值 = 实体.call(管理);
    if (!值?.position) return null;
    return { x: 值.position.x, y: 值.position.y, z: 值.position.z, 朝向: Number(值.heading) || 0 };
  };

  return {
    取角色: () => {
      try { return globalThis.localStorage?.getItem('leonida.character') === 'jason' ? 'jason' : 'lucia'; } catch { return 'lucia'; }
    },
    取位置,
    移动到(位置, 朝向) {
      const 管理 = 取管理();
      const 传送 = 管理?.teleportActiveTo as undefined | ((x: number, z: number, 朝向: number) => void);
      if (typeof 传送 !== 'function') return false;
      try { return 传送.call(管理, 位置.x, 位置.z, 朝向) !== null; } catch { return false; }
    },
    取现金: () => Math.max(0, Math.floor(Number((globalThis as unknown as { __leonidaSelfCash?: number }).__leonidaSelfCash) || 0)),
    设现金: () => false,
    取银行: () => Math.max(0, Math.floor(Number(自身().bank) || 0)),
    取武器: () => {
      const 源 = 自身().weapons as Record<string, { magazine?: unknown; reserve?: unknown } | undefined> | undefined;
      const 结果: Record<string, { magazine: number; reserve: number }> = {};
      if (!源 || typeof 源 !== 'object') return 结果;
      for (const [编号, 值] of Object.entries(源).slice(0, 32)) {
        结果[编号] = {
          magazine: Math.max(0, Math.floor(Number(值?.magazine) || 0)),
          reserve: Math.max(0, Math.floor(Number(值?.reserve) || 0))
        };
      }
      return 结果;
    },
    取当前武器: () => String(自身().weapon ?? ''),
    取任务进度() {
      const 列表 = 取运行时()?.任务列表?.() ?? [];
      return 列表.map((项) => ({ id: String(项.id ?? ''), 状态: String(项.状态 ?? '未接取'), 步骤: Number(项.步骤) || 0 }));
    },
    设任务进度: () => false,
    取物品栏() {
      const 武器 = 自身().weapons as Record<string, { reserve?: unknown; magazine?: unknown } | undefined> | undefined;
      if (!武器 || typeof 武器 !== 'object') return [];
      return Object.entries(武器).map(([物品, 值]) => ({
        物品,
        数量: Math.max(0, Math.floor(Number(值?.reserve) || 0) + Math.max(0, Math.floor(Number(值?.magazine) || 0)))
      }));
    },
    设物品栏: () => false,
    取背包() {
      const 栏 = 自身().物品栏 as { 槽?: unknown } | undefined;
      if (!Array.isArray(栏?.槽)) return [];
      return 栏.槽
        .map((项) => Array.isArray(项) ? { 物品: String(项[0] ?? ''), 数量: Math.max(0, Math.floor(Number(项[1]) || 0)) } : null)
        .filter((项): 项 is { 物品: string; 数量: number } => 项 !== null && 项.物品.length > 0 && 项.数量 > 0);
    },
    取收藏: () => 取运行时()?.收藏列表?.() ?? [],
    设收藏: () => false,
    取载具: () => String(自身().vehicleId ?? ''),
    设载具: () => false,
    取游玩秒数: () => Math.max(0, Math.floor((Date.now() - 开始时) / 1000)),
    取游戏时间分钟: () => {
      const 时段 = Number((globalThis as unknown as { __leonidaGameMinute?: number }).__leonidaGameMinute);
      if (Number.isFinite(时段)) return Math.max(0, Math.floor(时段));
      const 现在 = new Date();
      return 现在.getHours() * 60 + 现在.getMinutes();
    },
    取进度: () => Math.max(0, Math.min(100, Math.round(Number(取运行时()?.完成度?.()?.总) || 0))),
    取地名: () => String((globalThis as unknown as { __leonidaLocation?: string }).__leonidaLocation ?? '')
  };
}

export type 服务端回执 = { 恢复: string[]; 降级: string[]; 现金: number | null };

export type 恢复通知 = { 种类: '成功'; 回执: 服务端回执 } | { 种类: '拒绝'; 代码: string; 说明?: string };

export const 现金上限 = 1_000_000_000;
export const 收藏上限 = 500;
export const 备弹上限 = 100_000;

export function 校验可恢复(内容: 存档内容): string | null {
  if (!Number.isFinite(内容.位置.x) || !Number.isFinite(内容.位置.z)) return '缺少位置';
  if (!Number.isFinite(内容.现金) || 内容.现金 < 0 || 内容.现金 > 现金上限) return '现金越界';
  if (内容.收藏.length > 收藏上限) return '收藏越界';
  if (内容.物品栏.some((项) => 项.数量 < 0 || 项.数量 > 备弹上限)) return '物品数量越界';
  if (内容.背包?.some((项) => 项.数量 < 1 || 项.数量 > 12)) return '物品数量越界';
  return null;
}

export function 请求服务端恢复(文件: 存档文件): boolean {
  const 世界 = (globalThis as unknown as { __leonidaWorld?: { 发送?: (动作: string, 参数?: Record<string, unknown>) => void } }).__leonidaWorld;
  if (typeof 世界?.发送 !== 'function') return false;
  try {
    世界.发送('save:load', { 版本: 文件.版本, 校验: 文件.校验, 内容: 文件.内容 });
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
      回执: { 恢复: 文本数组(载荷.恢复), 降级: 文本数组(载荷.降级), 现金: Number.isFinite(现金) ? 现金 : null }
    };
  }
  if (详情.code === 'SAVE_REJECTED') {
    const 代码 = String(详情.原因 ?? 详情.reason ?? 'SAVE_REJECTED');
    const 说明 = typeof 详情.说明 === 'string' ? 详情.说明.slice(0, 120) : '';
    return { 种类: '拒绝', 代码, 说明 };
  }
  return null;
}

export function 回收拒原因键(原因: string): string {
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

export type { 存档内容, 存档文件, 存档任务项, 存档物品项, 恢复报告 };
