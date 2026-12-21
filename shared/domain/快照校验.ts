import type { 玩家设置存档 } from './存档.js';
import { 挑衅动作表, type 挑衅动作 } from './挑衅领域.js';

export type 快照拒收原因 =
  | '不是对象'
  | '版本不符'
  | '缺少字段'
  | '未知字段'
  | '类型不符'
  | '数值越界'
  | '文本超长'
  | '嵌套过深'
  | '缺少基础字段'
  | '自身数据非法'
  | '玩家列表非法'
  | '实体列表非法'
  | '任务列表非法';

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

export const 快照结构版本 = 1;
export const 快照最大账号长度 = 64;
export const 快照最大地名长度 = 64;
export const 快照最大槽位数量 = 16;
export const 快照最大载具数量 = 128;
export const 快照最大储物件数 = 500;
export const 快照最大改装条目 = 64;
export const 快照最大座位数 = 8;
export const 快照最大嵌套深度 = 2;
export const 快照最大生命 = 1000;
export const 快照最大体力 = 100;
export const 快照最大卡路里 = 3600;
export const 快照最小卡路里 = 1200;
export const 快照最大通缉等级 = 6;
export const 快照最大通缉热度 = 100;

export type 快照位置 = { x: number; y: number; z: number };
export type 快照计数表 = Record<string, number>;
export type 快照编号表 = Record<string, string[]>;

export type 快照室内 = {
  场所: string;
  x: number;
  z: number;
  旋转: number;
  朝向: number;
};

export type 快照载具座位 = { 座位: 'driver' | 'passenger'; 玩家id: string };

export type 快照载具座位指针 = { 载具id: string; 座位: 'driver' | 'passenger' };

export type 快照主角档案 = { 卡路里: number; 体力: number; 犯罪统计: 快照计数表 };

export type 快照主角存档 = {
  位置: 快照位置;
  生命: number;
  通缉: { 等级: number; 热度: number };
  携行: Record<string, string[]>;
  现金: number;
};

export type 快照挑战 = { 挑战完成: string[]; 金牌: string[]; 奖励已发: string[] };

export type 快照探索 = { 室内: string[]; 载具: string[]; 地名: string[] };

export type 快照战斗冷却 = { 上次开火?: number; 换弹结束?: number; 切换结束?: number };

export const 快照停放状态集 = Object.freeze(['世界', '停放', '被盗', '已售'] as const);
export const 快照座位集 = Object.freeze(['driver', 'passenger'] as const);
export const 动作编排阶段集 = Object.freeze(['前摇', '命中帧', '收招'] as const);
export const 动作编排结果集 = Object.freeze(['命中', '落空', '取消'] as const);
export const 街面事件等级集 = Object.freeze([0, 1, 2, 3, 4] as const);

export type 快照停放状态 = (typeof 快照停放状态集)[number];
export type 快照座位 = (typeof 快照座位集)[number];
export type 动作编排阶段 = (typeof 动作编排阶段集)[number];
export type 动作编排结果 = (typeof 动作编排结果集)[number];
export type 街面事件等级 = (typeof 街面事件等级集)[number];

type 字段校验 = (值: unknown, 路径: string) => 快照校验结果;
type 字段规格 = { 校验: 字段校验; 可选?: true };
type 快照字段规格项 = 字段规格 & { 来源: 快照字段来源 };

export type 快照字段来源 = '版本' | '账号' | '存档' | '状态';

const 通过: 快照校验结果 = { ok: true };

const 失败 = (原因: 快照拒收原因, 明细: string): 快照校验结果 => ({ ok: false, 原因, 明细 });

const 值形态 = (值: unknown): string => {
  if (值 === null) return 'null';
  if (Array.isArray(值)) return `array(${值.length})`;
  if (typeof 值 === 'string') {
    const 摘 = 值.length > 24 ? `${值.slice(0, 24)}…` : 值;
    return `string(${值.length}) ${JSON.stringify(摘)}`;
  }
  if (typeof 值 === 'number') return `number ${String(值)}`;
  if (typeof 值 === 'boolean') return `boolean ${String(值)}`;
  if (typeof 值 === 'object') return `object(${Object.keys(值 as Record<string, unknown>).slice(0, 8).join(',')})`;
  return `${typeof 值} ${String(值)}`;
};

const 类型错 = (路径: string, 期望: string, 值: unknown): 快照校验结果 =>
  失败('类型不符', `${路径}: 期望 ${期望}，实测 ${值形态(值)}`);

const 越界错 = (路径: string, 期望: string, 实测: unknown): 快照校验结果 =>
  失败('数值越界', `${路径}: 期望 ${期望}，实测 ${typeof 实测 === 'number' ? String(实测) : 值形态(实测)}`);

const 超长错 = (路径: string, 上限: number, 长度: number): 快照校验结果 =>
  失败('文本超长', `${路径}: 期望 ≤${上限}，实测 ${长度}`);

const 是对象 = (值: unknown): 值 is Record<string, unknown> =>
  Boolean(值) && typeof 值 === 'object' && !Array.isArray(值);

const 取路径 = (路径: string, 键: string): string => (路径 ? `${路径}.${键}` : 键);

function 逐字段校验(
  规格: Record<string, 字段规格>,
  原始: Record<string, unknown>,
  路径 = '',
  允许: readonly string[] = []
): 快照校验结果 {
  for (const 键 of Object.keys(原始)) {
    if (允许.includes(键)) continue;
    if (!Object.prototype.hasOwnProperty.call(规格, 键)) return 失败('未知字段', 取路径(路径, 键));
  }
  for (const 键 of Object.keys(规格)) {
    const 值 = 原始[键];
    if (值 === undefined) {
      if (规格[键].可选) continue;
      return 失败('缺少字段', 取路径(路径, 键));
    }
    const 结果 = 规格[键].校验(值, 取路径(路径, 键));
    if (!结果.ok) return 结果;
  }
  return 通过;
}

function 判有限数(值: unknown, 路径: string): 快照校验结果 {
  if (typeof 值 !== 'number') return 类型错(路径, 'number', 值);
  if (!Number.isFinite(值)) return 越界错(路径, '有限数', 值);
  return 通过;
}

function 判数值(值: unknown, 路径: string, 最小: number, 最大: number): 快照校验结果 {
  const 基础 = 判有限数(值, 路径);
  if (!基础.ok) return 基础;
  if ((值 as number) < 最小 || (值 as number) > 最大) return 越界错(路径, `${最小}..${最大}`, 值);
  return 通过;
}

function 判整数(值: unknown, 路径: string, 最小: number, 最大: number): 快照校验结果 {
  if (typeof 值 !== 'number' || !Number.isSafeInteger(值)) return 类型错(路径, '安全整数', 值);
  if (值 < 最小 || 值 > 最大) return 越界错(路径, `${最小}..${最大}`, 值);
  return 通过;
}

function 判文本(值: unknown, 路径: string, 上限: number, 允许空: boolean): 快照校验结果 {
  if (typeof 值 !== 'string') return 类型错(路径, 'string', 值);
  if (值.length > 上限) return 超长错(路径, 上限, 值.length);
  if (!允许空 && 值.length === 0) return 类型错(路径, '非空 string', 值);
  return 通过;
}

function 判枚举(值: unknown, 路径: string, 集合: readonly string[]): 快照校验结果 {
  if (typeof 值 !== 'string' || !集合.includes(值)) return 类型错(路径, `枚举 ${集合.join('/')}`, 值);
  return 通过;
}

function 判枚举数(值: unknown, 路径: string, 集合: readonly number[]): 快照校验结果 {
  if (typeof 值 !== 'number' || !集合.includes(值)) return 类型错(路径, `枚举 ${集合.join('/')}`, 值);
  return 通过;
}

function 判对象(值: unknown, 路径: string): 快照校验结果 {
  return 是对象(值) ? 通过 : 类型错(路径, 'object', 值);
}

function 判数组(值: unknown, 路径: string, 上限: number): 快照校验结果 {
  if (!Array.isArray(值)) return 类型错(路径, 'array', 值);
  if (值.length > 上限) return 越界错(路径, `${上限} 项以内`, 值.length);
  return 通过;
}

function 判坐标(值: unknown, 路径: string): 快照校验结果 {
  if (!是对象(值)) return 类型错(路径, '坐标对象', 值);
  for (const 轴 of ['x', 'y', 'z']) {
    const 结果 = 判有限数(值[轴], 取路径(路径, 轴));
    if (!结果.ok) return 结果;
  }
  if (
    Math.abs(值.x as number) > 快照最大坐标绝对值 ||
    Math.abs(值.y as number) > 快照最大坐标绝对值 ||
    Math.abs(值.z as number) > 快照最大坐标绝对值
  ) {
    return 失败('数值越界', `${路径}: 期望 各轴 ≤${快照最大坐标绝对值}，实测 x=${String(值.x)} y=${String(值.y)} z=${String(值.z)}`);
  }
  return 通过;
}

function 判计数表(值: unknown, 路径: string): 快照校验结果 {
  if (!是对象(值)) return 类型错(路径, 'object', 值);
  for (const [名, 数] of Object.entries(值)) {
    const 键路径 = 取路径(路径, 名);
    if (名.length === 0 || 名.length > 快照最大文本长度) return 类型错(键路径, `长度 1..${快照最大文本长度} 的键名`, 名);
    const 结果 = 判有限数(数, 键路径);
    if (!结果.ok) return 结果;
  }
  return 通过;
}

function 判编号表(值: unknown, 路径: string): 快照校验结果 {
  if (!是对象(值)) return 类型错(路径, 'object', 值);
  for (const [名, 表] of Object.entries(值)) {
    const 键路径 = 取路径(路径, 名);
    if (名.length === 0 || 名.length > 快照最大文本长度) return 类型错(键路径, `长度 1..${快照最大文本长度} 的键名`, 名);
    const 集合 = 判编号集合(表, 键路径, 快照最大实体数);
    if (!集合.ok) return 集合;
  }
  return 通过;
}

function 判编号集合(值: unknown, 路径: string, 上限: number): 快照校验结果 {
  const 数组 = 判数组(值, 路径, 上限);
  if (!数组.ok) return 数组;
  for (const 项 of 值 as unknown[]) {
    const 结果 = 判文本(项, 路径, 快照最大文本长度, false);
    if (!结果.ok) return 结果;
  }
  return 通过;
}

function 判数值集合(值: unknown, 路径: string, 上限: number): 快照校验结果 {
  const 数组 = 判数组(值, 路径, 上限);
  if (!数组.ok) return 数组;
  for (const 项 of 值 as unknown[]) {
    const 结果 = 判有限数(项, 路径);
    if (!结果.ok) return 结果;
  }
  return 通过;
}

type 载具块字段值类型 = {
  型号: string;
  归属玩家: string | null;
  位置: 快照位置;
  朝向: number;
  损伤: Record<string, number>;
  储物: Array<{ 物品id: string; 数量: number }>;
  改装: Record<string, number>;
  停放状态: 快照停放状态;
  座位占用: 快照载具座位[];
  最后有人At: number;
};

const 载具块字段规格 = {
  型号: { 校验: (值: unknown, 路径: string) => 判文本(值, 路径, 快照最大文本长度, false) },
  归属玩家: {
    校验: (值: unknown, 路径: string) => (值 === null ? 通过 : 判文本(值, 路径, 快照最大账号长度, false))
  },
  位置: { 校验: 判坐标 },
  朝向: { 校验: 判有限数 },
  损伤: {
    校验: (值: unknown, 路径: string) => {
      if (!是对象(值)) return 类型错(路径, 'object', 值);
      for (const [名, 数] of Object.entries(值)) {
        const 键路径 = 取路径(路径, 名);
        if (名.length === 0 || 名.length > 快照最大文本长度) return 类型错(键路径, `长度 1..${快照最大文本长度} 的键名`, 名);
        const 范围 = 判数值(数, 键路径, 0, 100);
        if (!范围.ok) return 范围;
      }
      return 通过;
    }
  },
  储物: {
    校验: (值: unknown, 路径: string) => {
      const 数组 = 判数组(值, 路径, 快照最大储物件数);
      if (!数组.ok) return 数组;
      for (const 项 of 值 as unknown[]) {
        if (!是对象(项)) return 类型错(路径, 'object', 项);
        const 物品id = 判文本(项.物品id, 取路径(路径, '物品id'), 快照最大文本长度, false);
        if (!物品id.ok) return 物品id;
        const 数量 = 判整数(项.数量, 取路径(路径, '数量'), 0, 1e9);
        if (!数量.ok) return 数量;
      }
      return 通过;
    }
  },
  改装: {
    校验: (值: unknown, 路径: string) => {
      if (!是对象(值)) return 类型错(路径, 'object', 值);
      if (Object.keys(值).length > 快照最大改装条目) return 越界错(路径, `${快照最大改装条目} 项以内`, Object.keys(值).length);
      return 判计数表(值, 路径);
    }
  },
  停放状态: { 校验: (值: unknown, 路径: string) => 判枚举(值, 路径, 快照停放状态集) },
  座位占用: {
    校验: (值: unknown, 路径: string) => {
      const 数组 = 判数组(值, 路径, 快照最大座位数);
      if (!数组.ok) return 数组;
      for (const 项 of 值 as unknown[]) {
        if (!是对象(项)) return 类型错(路径, 'object', 项);
        const 座位 = 判枚举(项.座位, 取路径(路径, '座位'), 快照座位集);
        if (!座位.ok) return 座位;
        const 玩家id = 判文本(项.玩家id, 取路径(路径, '玩家id'), 快照最大账号长度, false);
        if (!玩家id.ok) return 玩家id;
      }
      return 通过;
    }
  },
  最后有人At: { 校验: (值: unknown, 路径: string) => 判数值(值, 路径, 0, 1e15) }
} as const satisfies Record<string, 字段规格>;

export type 快照载具块 = { -readonly [键 in keyof typeof 载具块字段规格]: 载具块字段值类型[键] };

const 载具座位指针字段规格 = {
  载具id: { 校验: (值: unknown, 路径: string) => 判文本(值, 路径, 快照最大文本长度, false) },
  座位: { 校验: (值: unknown, 路径: string) => (值 === 'driver' || 值 === 'passenger' ? 通过 : 类型错(路径, '枚举 driver/passenger', 值)) }
} as const satisfies Record<string, 字段规格>;

function 校验载具块(值: unknown, 路径: string): 快照校验结果 {
  if (!是对象(值)) return 类型错(路径, 'object', 值);
  return 逐字段校验(载具块字段规格, 值, 路径);
}

function 校验载具集合(值: unknown): 快照校验结果 {
  if (!是对象(值)) return 类型错('载具', 'object', 值);
  const 项们 = Object.entries(值);
  if (项们.length > 快照最大载具数量) return 越界错('载具', `${快照最大载具数量} 辆以内`, 项们.length);
  for (const [编号, 块] of 项们) {
    const 路径 = 取路径('载具', 编号);
    if (编号.length === 0 || 编号.length > 快照最大文本长度) return 类型错(路径, `长度 1..${快照最大文本长度} 的载具id`, 编号);
    const 结果 = 校验载具块(块, 路径);
    if (!结果.ok) return 结果;
  }
  return 通过;
}

export type 快照槽位条目 = {
  槽位: string;
  名称: string;
  保存时间: number;
  修订号: number;
  快照: 玩家全量快照;
};

const 槽位条目字段规格 = {
  槽位: { 校验: (值: unknown, 路径: string) => 判文本(值, 路径, 快照最大文本长度, false) },
  名称: { 校验: (值: unknown, 路径: string) => 判文本(值, 路径, 快照最大文本长度, true) },
  保存时间: { 校验: (值: unknown, 路径: string) => 判数值(值, 路径, 0, 1e15) },
  修订号: { 校验: (值: unknown, 路径: string) => 判整数(值, 路径, 0, 1e15) },
  快照: { 校验: 判对象 }
} as const satisfies Record<string, 字段规格>;

function 校验槽位集合(值: unknown, 深度: number): 快照校验结果 {
  if (!是对象(值)) return 类型错('slots', 'object', 值);
  const 项们 = Object.entries(值);
  if (项们.length > 快照最大槽位数量) return 越界错('slots', `${快照最大槽位数量} 个以内`, 项们.length);
  for (const [键, 条目] of 项们) {
    const 路径 = 取路径('slots', 键);
    if (!是对象(条目)) return 类型错(路径, 'object', 条目);
    const 字段 = 逐字段校验(槽位条目字段规格, 条目, 路径);
    if (!字段.ok) return 字段;
    if (条目.槽位 !== 键) return 类型错(取路径(路径, '槽位'), `槽位名 ${键}`, 条目.槽位);
    const 内层 = 校验玩家全量快照(条目.快照, 深度 + 1);
    const 快照路径 = 取路径(路径, '快照');
    if (!内层.ok) return { ok: false, 原因: 内层.原因, 明细: 内层.明细 ? 取路径(快照路径, 内层.明细) : 快照路径 };
  }
  return 通过;
}

const 室内字段规格 = {
  场所: { 校验: (值: unknown, 路径: string) => 判文本(值, 路径, 快照最大文本长度, false) },
  x: { 校验: 判有限数 },
  z: { 校验: 判有限数 },
  旋转: { 校验: 判有限数 },
  朝向: { 校验: 判有限数 }
} as const satisfies Record<string, 字段规格>;

const 副手字段规格 = {
  武器id: { 校验: (值: unknown, 路径: string) => 判文本(值, 路径, 快照最大文本长度, false) },
  magazine: { 校验: (值: unknown, 路径: string) => 判整数(值, 路径, 0, 100000) },
  reserve: { 校验: (值: unknown, 路径: string) => 判整数(值, 路径, 0, 100000) }
} as const satisfies Record<string, 字段规格>;

const 物品栏字段规格 = {
  槽: {
    校验: (值: unknown, 路径: string) => {
      const 数组 = 判数组(值, 路径, 快照最大储物件数);
      if (!数组.ok) return 数组;
      for (const 项 of 值 as unknown[]) {
        if (!是对象(项)) return 类型错(路径, 'object', 项);
        const 物品id = 判文本(项.物品id, 取路径(路径, '物品id'), 快照最大文本长度, false);
        if (!物品id.ok) return 物品id;
        const 数量 = 判整数(项.数量, 取路径(路径, '数量'), 0, 1e9);
        if (!数量.ok) return 数量;
      }
      return 通过;
    }
  }
} as const satisfies Record<string, 字段规格>;

const 挑战字段规格 = {
  挑战完成: { 校验: (值: unknown, 路径: string) => 判编号集合(值, 路径, 快照最大实体数) },
  金牌: { 校验: (值: unknown, 路径: string) => 判编号集合(值, 路径, 快照最大实体数) },
  奖励已发: { 校验: (值: unknown, 路径: string) => 判编号集合(值, 路径, 快照最大实体数) }
} as const satisfies Record<string, 字段规格>;

const 探索字段规格 = {
  室内: { 校验: (值: unknown, 路径: string) => 判编号集合(值, 路径, 快照最大实体数) },
  载具: { 校验: (值: unknown, 路径: string) => 判编号集合(值, 路径, 快照最大实体数) },
  地名: { 校验: (值: unknown, 路径: string) => 判编号集合(值, 路径, 快照最大实体数) }
} as const satisfies Record<string, 字段规格>;

const 篮球状态字段规格 = {
  得分: { 校验: (值: unknown, 路径: string) => 判数值(值, 路径, 0, 1000000) },
  投篮数: { 校验: (值: unknown, 路径: string) => 判整数(值, 路径, 0, 1000000) },
  冷却到: { 校验: (值: unknown, 路径: string) => 判数值(值, 路径, 0, 1e15) },
  篮筐完成表: { 校验: (值: unknown, 路径: string) => 判编号集合(值, 路径, 快照最大实体数) }
} as const satisfies Record<string, 字段规格>;

const 专注字段规格 = {
  值: { 校验: (值: unknown, 路径: string) => 判数值(值, 路径, 0, 100) },
  增益记录: { 校验: (值: unknown, 路径: string) => 判数值集合(值, 路径, 快照最大实体数) }
} as const satisfies Record<string, 字段规格>;

const 通缉字段规格 = {
  等级: { 校验: (值: unknown, 路径: string) => 判数值(值, 路径, 0, 快照最大通缉等级) },
  热度: { 校验: (值: unknown, 路径: string) => 判数值(值, 路径, 0, 快照最大通缉热度) }
} as const satisfies Record<string, 字段规格>;

const 主角档案字段规格 = {
  卡路里: { 校验: (值: unknown, 路径: string) => 判数值(值, 路径, 快照最小卡路里, 快照最大卡路里) },
  体力: { 校验: (值: unknown, 路径: string) => 判数值(值, 路径, 0, 快照最大体力) },
  犯罪统计: { 校验: 判计数表 }
} as const satisfies Record<string, 字段规格>;

const 主角存档字段规格 = {
  位置: { 校验: 判坐标 },
  生命: { 校验: (值: unknown, 路径: string) => 判数值(值, 路径, 0, 快照最大生命) },
  通缉: { 校验: (值: unknown, 路径: string) => (是对象(值) ? 逐字段校验(通缉字段规格, 值, 路径) : 类型错(路径, 'object', 值)) },
  携行: { 校验: 判编号表 },
  现金: { 校验: (值: unknown, 路径: string) => 判数值(值, 路径, 0, 快照最大金额) }
} as const satisfies Record<string, 字段规格>;

const 战斗冷却字段规格 = {
  上次开火: { 可选: true, 校验: 判有限数 },
  换弹结束: { 可选: true, 校验: 判有限数 },
  切换结束: { 可选: true, 校验: 判有限数 }
} as const satisfies Record<string, 字段规格>;

type 快照字段值类型 = {
  schemaVersion: number;
  更新时间: number;
  账号: string;
  角色: string;
  位置: 快照位置;
  朝向: number;
  室内: 快照室内 | null;
  本地模式: string;
  生命: number;
  护甲: number;
  体力: number;
  卡路里: number;
  现金: number;
  银行: number;
  筹码: number;
  武器表: Record<string, { magazine: number; reserve: number }>;
  当前武器: string;
  携行: Record<string, string[]>;
  副手: { 武器id: string; magazine: number; reserve: number } | null;
  物品栏: { 槽: Array<{ 物品id: string; 数量: number }> };
  收藏: string[];
  任务进度: 快照计数表;
  任务步骤: 快照计数表;
  原生任务存档: Record<string, unknown> | null;
  挑战: 快照挑战;
  成就: Record<string, unknown>;
  完成度: Record<string, unknown>;
  服装: Record<string, unknown>;
  探索: 快照探索;
  钓鱼图鉴: string[];
  竞速最佳圈速: 快照计数表;
  篮球状态: { 得分: number; 投篮数: number; 冷却到: number; 篮筐完成表: string[] };
  专注: { 值: number; 增益记录: number[] };
  水下发现: string[];
  氧气: number;
  通缉: { 等级: number; 热度: number };
  犯罪识别: Record<string, unknown>;
  犯罪记录: 快照计数表;
  主角档案: Record<string, 快照主角档案>;
  主角存档表: Record<string, 快照主角存档>;
  战斗冷却: 快照战斗冷却;
  篮球冷却: number;
  设置: 玩家设置存档 | null;
  存档槽位: string;
  游玩秒数: number;
  地名: string;
  位置更新审计时间: number;
  载具: Record<string, 快照载具块>;
  载具座位: 快照载具座位指针 | null;
  修订号: number;
  slots: Record<string, 快照槽位条目>;
};

const 快照字段规格 = {
  schemaVersion: { 来源: '版本', 校验: (值: unknown, 路径: string) => 判整数(值, 路径, 0, 快照结构版本) },
  更新时间: { 来源: '版本', 校验: (值: unknown, 路径: string) => 判数值(值, 路径, 0, 1e15) },
  账号: { 来源: '账号', 校验: (值: unknown, 路径: string) => 判文本(值, 路径, 快照最大账号长度, false) },
  角色: { 来源: '状态', 校验: (值: unknown, 路径: string) => 判文本(值, 路径, 快照最大文本长度, false) },
  位置: { 来源: '状态', 校验: 判坐标 },
  朝向: { 来源: '状态', 校验: 判有限数 },
  室内: {
    来源: '状态',
    校验: (值: unknown, 路径: string) => {
      if (值 === null) return 通过;
      if (!是对象(值)) return 类型错(路径, 'object', 值);
      return 逐字段校验(室内字段规格, 值, 路径);
    }
  },
  本地模式: { 来源: '状态', 校验: (值: unknown, 路径: string) => 判文本(值, 路径, 快照最大文本长度, false) },
  生命: { 来源: '状态', 校验: (值: unknown, 路径: string) => 判数值(值, 路径, 0, 快照最大生命) },
  护甲: { 来源: '状态', 校验: (值: unknown, 路径: string) => 判数值(值, 路径, 0, 快照最大生命) },
  体力: { 来源: '状态', 校验: (值: unknown, 路径: string) => 判数值(值, 路径, 0, 快照最大体力) },
  卡路里: { 来源: '状态', 校验: (值: unknown, 路径: string) => 判数值(值, 路径, 快照最小卡路里, 快照最大卡路里) },
  现金: { 来源: '状态', 校验: (值: unknown, 路径: string) => 判数值(值, 路径, 0, 快照最大金额) },
  银行: { 来源: '状态', 校验: (值: unknown, 路径: string) => 判数值(值, 路径, 0, 快照最大金额) },
  筹码: { 来源: '状态', 校验: (值: unknown, 路径: string) => 判数值(值, 路径, 0, 快照最大金额) },
  武器表: {
    来源: '状态',
    校验: (值: unknown, 路径: string) => {
      if (!是对象(值)) return 类型错(路径, 'object', 值);
      if (Object.keys(值).length > 快照最大实体数) return 越界错(路径, `${快照最大实体数} 项以内`, Object.keys(值).length);
      for (const [编号, 槽] of Object.entries(值)) {
        const 键路径 = 取路径(路径, 编号);
        if (编号.length === 0 || 编号.length > 快照最大文本长度) return 类型错(键路径, `长度 1..${快照最大文本长度} 的键名`, 编号);
        if (!是对象(槽)) return 类型错(键路径, 'object', 槽);
        const 弹匣 = 判整数(槽.magazine, 取路径(键路径, 'magazine'), 0, 100000);
        if (!弹匣.ok) return 弹匣;
        const 备弹 = 判整数(槽.reserve, 取路径(键路径, 'reserve'), 0, 100000);
        if (!备弹.ok) return 备弹;
      }
      return 通过;
    }
  },
  当前武器: { 来源: '状态', 校验: (值: unknown, 路径: string) => 判文本(值, 路径, 快照最大文本长度, true) },
  携行: { 来源: '状态', 校验: 判编号表 },
  副手: {
    来源: '状态',
    校验: (值: unknown, 路径: string) => {
      if (值 === null) return 通过;
      if (!是对象(值)) return 类型错(路径, 'object', 值);
      return 逐字段校验(副手字段规格, 值, 路径);
    }
  },
  物品栏: {
    来源: '状态',
    校验: (值: unknown, 路径: string) => (是对象(值) ? 逐字段校验(物品栏字段规格, 值, 路径) : 类型错(路径, 'object', 值))
  },
  收藏: { 来源: '状态', 校验: (值: unknown, 路径: string) => 判编号集合(值, 路径, 快照最大实体数) },
  任务进度: { 来源: '状态', 校验: 判计数表 },
  任务步骤: { 来源: '状态', 校验: 判计数表 },
  原生任务存档: {
    来源: '状态',
    校验: (值: unknown, 路径: string) => (值 === null ? 通过 : 判对象(值, 路径))
  },
  挑战: {
    来源: '状态',
    校验: (值: unknown, 路径: string) => (是对象(值) ? 逐字段校验(挑战字段规格, 值, 路径) : 类型错(路径, 'object', 值))
  },
  成就: { 来源: '存档', 校验: 判对象 },
  完成度: { 来源: '存档', 校验: 判对象 },
  服装: { 来源: '存档', 校验: 判对象 },
  探索: {
    来源: '存档',
    校验: (值: unknown, 路径: string) => (是对象(值) ? 逐字段校验(探索字段规格, 值, 路径) : 类型错(路径, 'object', 值))
  },
  钓鱼图鉴: { 来源: '状态', 校验: (值: unknown, 路径: string) => 判编号集合(值, 路径, 快照最大实体数) },
  竞速最佳圈速: { 来源: '状态', 校验: 判计数表 },
  篮球状态: {
    来源: '状态',
    校验: (值: unknown, 路径: string) => (是对象(值) ? 逐字段校验(篮球状态字段规格, 值, 路径) : 类型错(路径, 'object', 值))
  },
  专注: {
    来源: '状态',
    校验: (值: unknown, 路径: string) => (是对象(值) ? 逐字段校验(专注字段规格, 值, 路径) : 类型错(路径, 'object', 值))
  },
  水下发现: { 来源: '状态', 校验: (值: unknown, 路径: string) => 判编号集合(值, 路径, 快照最大实体数) },
  氧气: { 来源: '状态', 校验: (值: unknown, 路径: string) => 判数值(值, 路径, 0, 快照最大生命) },
  通缉: {
    来源: '状态',
    校验: (值: unknown, 路径: string) => (是对象(值) ? 逐字段校验(通缉字段规格, 值, 路径) : 类型错(路径, 'object', 值))
  },
  犯罪识别: { 来源: '状态', 校验: 判对象 },
  犯罪记录: { 来源: '状态', 校验: 判计数表 },
  主角档案: {
    来源: '状态',
    校验: (值: unknown, 路径: string) => {
      if (!是对象(值)) return 类型错(路径, 'object', 值);
      for (const [编号, 档案] of Object.entries(值)) {
        const 键路径 = 取路径(路径, 编号);
        if (编号.length === 0 || 编号.length > 快照最大账号长度) return 类型错(键路径, `长度 1..${快照最大账号长度} 的角色键名`, 编号);
        if (!是对象(档案)) return 类型错(键路径, 'object', 档案);
        const 结果 = 逐字段校验(主角档案字段规格, 档案, 键路径);
        if (!结果.ok) return 结果;
      }
      return 通过;
    }
  },
  主角存档表: {
    来源: '状态',
    校验: (值: unknown, 路径: string) => {
      if (!是对象(值)) return 类型错(路径, 'object', 值);
      for (const [编号, 档案] of Object.entries(值)) {
        const 键路径 = 取路径(路径, 编号);
        if (编号.length === 0 || 编号.length > 快照最大账号长度) return 类型错(键路径, `长度 1..${快照最大账号长度} 的角色键名`, 编号);
        if (!是对象(档案)) return 类型错(键路径, 'object', 档案);
        const 结果 = 逐字段校验(主角存档字段规格, 档案, 键路径);
        if (!结果.ok) return 结果;
      }
      return 通过;
    }
  },
  战斗冷却: {
    来源: '状态',
    校验: (值: unknown, 路径: string) => (是对象(值) ? 逐字段校验(战斗冷却字段规格, 值, 路径) : 类型错(路径, 'object', 值))
  },
  篮球冷却: { 来源: '状态', 校验: (值: unknown, 路径: string) => 判数值(值, 路径, 0, 1e15) },
  设置: { 来源: '状态', 校验: (值: unknown, 路径: string) => (值 === null ? 通过 : 判对象(值, 路径)) },
  存档槽位: { 来源: '存档', 校验: (值: unknown, 路径: string) => 判文本(值, 路径, 快照最大文本长度, true) },
  游玩秒数: { 来源: '存档', 校验: (值: unknown, 路径: string) => 判数值(值, 路径, 0, 1e15) },
  地名: { 来源: '存档', 校验: (值: unknown, 路径: string) => 判文本(值, 路径, 快照最大地名长度, true) },
  位置更新审计时间: { 来源: '存档', 校验: (值: unknown, 路径: string) => 判数值(值, 路径, 0, 1e15) },
  载具: { 来源: '存档', 校验: 校验载具集合 },
  载具座位: {
    来源: '存档',
    可选: true,
    校验: (值: unknown, 路径: string) => {
      if (值 === null) return 通过;
      if (!是对象(值)) return 类型错(路径, 'object | null', 值);
      return 逐字段校验(载具座位指针字段规格, 值, 路径);
    }
  },
  修订号: { 来源: '版本', 校验: (值: unknown, 路径: string) => 判整数(值, 路径, 0, 1e15) },
  slots: {
    来源: '存档',
    校验: (值: unknown, 路径: string) => {
      if (!是对象(值)) return 类型错(路径, 'object', 值);
      if (Object.keys(值).length > 快照最大槽位数量) return 越界错(路径, `${快照最大槽位数量} 个以内`, Object.keys(值).length);
      return 通过;
    }
  }
} as const satisfies Record<string, 快照字段规格项>;

export type 玩家全量快照 = { -readonly [键 in keyof typeof 快照字段规格]: 快照字段值类型[键] };

export const 快照字段全集: readonly (keyof typeof 快照字段规格)[] = Object.freeze(
  Object.keys(快照字段规格) as Array<keyof typeof 快照字段规格>
);

export const 快照可选字段: readonly string[] = Object.freeze(
  Object.entries(快照字段规格).filter(([, 规格]) => (规格 as 字段规格).可选 === true).map(([键]) => 键)
);

type 玩家快照字段名 = {
  [键 in keyof typeof 快照字段规格]: (typeof 快照字段规格)[键]['来源'] extends '状态' ? 键 : never;
}[keyof typeof 快照字段规格];

export type 快照玩家字段 = Pick<玩家全量快照, 玩家快照字段名>;

export function 校验玩家全量快照(原始: unknown, 深度 = 0): 快照校验结果 {
  if (深度 > 快照最大嵌套深度) return 失败('嵌套过深', 'slots');
  if (!是对象(原始)) return 失败('不是对象', '快照不是对象');
  if (原始.schemaVersion !== 快照结构版本) return 失败('版本不符', `schemaVersion ${String(原始.schemaVersion)}`);
  const 字段 = 逐字段校验(快照字段规格, 原始);
  if (!字段.ok) return 字段;
  return 校验槽位集合(原始.slots, 深度);
}

const 有限 = (值: unknown): 值 is number => typeof 值 === 'number' && Number.isFinite(值);

function 检查坐标(值: unknown, 允许缺失: boolean): 快照校验结果 {
  if (值 === undefined || 值 === null) return 允许缺失 ? { ok: true } : 失败('缺少基础字段', '位置缺失');
  if (!是对象(值)) return 失败('自身数据非法', '位置不是对象');
  if (!有限(值.x) || !有限(值.z)) return 失败('自身数据非法', '坐标不是有限数');
  if (Math.abs(值.x) > 快照最大坐标绝对值 || Math.abs(值.z) > 快照最大坐标绝对值) return 失败('数值越界', '坐标超出世界范围');
  if (值.y !== undefined && !有限(值.y)) return 失败('自身数据非法', '高度不是有限数');
  return { ok: true };
}

function 检查文本(值: unknown): 快照校验结果 {
  if (值 === undefined) return { ok: true };
  if (typeof 值 !== 'string') return 失败('自身数据非法', '文本字段不是字符串');
  if (值.length > 快照最大文本长度) return 失败('文本超长', `文本长度 ${值.length}`);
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

const 编排标识字段规格 = {
  编排id: { 校验: (值: unknown, 路径: string) => 判文本(值, 路径, 快照最大文本长度, false) },
  动作: { 校验: (值: unknown, 路径: string) => 判文本(值, 路径, 快照最大文本长度, false) },
  发起者: { 校验: (值: unknown, 路径: string) => 判文本(值, 路径, 快照最大账号长度, false) },
  目标: { 可选: true, 校验: (值: unknown, 路径: string) => 判文本(值, 路径, 快照最大账号长度, false) }
} as const satisfies Record<string, 字段规格>;

const 动作开始消息键: readonly string[] = Object.freeze([...Object.keys(编排标识字段规格), 'type', '阶段', '开始于']);
const 动作结算消息键: readonly string[] = Object.freeze([...Object.keys(编排标识字段规格), 'type', '结果', '命中帧', '收招']);

export type 街面观察载荷 = {
  观察id: string;
  等级: 街面事件等级;
  持续秒: number;
  位置?: 快照位置;
  对象id?: string;
  发生于: number;
};

export type 街面挑衅载荷 = {
  动作: 挑衅动作;
  发生于: number;
};

export type 街面挑衅校验结果 =
  | { ok: true; 载荷: 街面挑衅载荷 }
  | { ok: false; 原因: 快照拒收原因; 明细?: string };

export type 街面报案载荷 = {
  报案id: string;
  等级: 街面事件等级;
  位置?: 快照位置;
  目击者?: string[];
  观察id?: string;
  发生于: number;
};

export type 街面观察校验结果 =
  | { ok: true; 载荷: 街面观察载荷 }
  | { ok: false; 原因: 快照拒收原因; 明细?: string };

export type 街面报案校验结果 =
  | { ok: true; 载荷: 街面报案载荷 }
  | { ok: false; 原因: 快照拒收原因; 明细?: string };

const 街面观察字段规格 = {
  观察id: { 校验: (值: unknown, 路径: string) => 判文本(值, 路径, 快照最大文本长度, false) },
  等级: { 校验: (值: unknown, 路径: string) => 判枚举数(值, 路径, 街面事件等级集) },
  持续秒: { 校验: (值: unknown, 路径: string) => 判数值(值, 路径, 0, 1e9) },
  位置: { 可选: true, 校验: 判坐标 },
  对象id: { 可选: true, 校验: (值: unknown, 路径: string) => 判文本(值, 路径, 快照最大账号长度, false) },
  发生于: { 校验: 判有限数 }
} as const satisfies Record<string, 字段规格>;

const 街面报案字段规格 = {
  报案id: { 校验: (值: unknown, 路径: string) => 判文本(值, 路径, 快照最大文本长度, false) },
  等级: { 校验: (值: unknown, 路径: string) => 判枚举数(值, 路径, 街面事件等级集) },
  位置: { 可选: true, 校验: 判坐标 },
  目击者: {
    可选: true,
    校验: (值: unknown, 路径: string) => 判编号集合(值, 路径, 快照最大玩家数)
  },
  观察id: { 可选: true, 校验: (值: unknown, 路径: string) => 判文本(值, 路径, 快照最大文本长度, false) },
  发生于: { 校验: 判有限数 }
} as const satisfies Record<string, 字段规格>;

const 街面挑衅字段规格 = {
  动作: { 校验: (值: unknown, 路径: string) => 判枚举(值, 路径, 挑衅动作表) },
  发生于: { 校验: 判有限数 }
} as const satisfies Record<string, 字段规格>;

const 街面消息键: readonly string[] = Object.freeze(['type']);

export function 校验街面观察载荷(原始: unknown): 街面观察校验结果 {
  if (!是对象(原始)) return { ok: false, 原因: '不是对象' };
  const 结果 = 逐字段校验(街面观察字段规格, 原始, '', 街面消息键);
  if (!结果.ok) return { ok: false, 原因: 结果.原因 ?? '自身数据非法', 明细: 结果.明细 };
  const 载荷: 街面观察载荷 = {
    观察id: 原始.观察id as string,
    等级: 原始.等级 as 街面事件等级,
    持续秒: 原始.持续秒 as number,
    发生于: 原始.发生于 as number
  };
  if (原始.位置 !== undefined) 载荷.位置 = 原始.位置 as 快照位置;
  if (原始.对象id !== undefined) 载荷.对象id = 原始.对象id as string;
  return { ok: true, 载荷 };
}

export function 校验街面挑衅载荷(原始: unknown): 街面挑衅校验结果 {
  if (!是对象(原始)) return { ok: false, 原因: '不是对象' };
  const 结果 = 逐字段校验(街面挑衅字段规格, 原始, '', 街面消息键);
  if (!结果.ok) return { ok: false, 原因: 结果.原因 ?? '自身数据非法', 明细: 结果.明细 };
  return { ok: true, 载荷: { 动作: 原始.动作 as 挑衅动作, 发生于: 原始.发生于 as number } };
}

export function 校验街面报案载荷(原始: unknown): 街面报案校验结果 {
  if (!是对象(原始)) return { ok: false, 原因: '不是对象' };
  const 结果 = 逐字段校验(街面报案字段规格, 原始, '', 街面消息键);
  if (!结果.ok) return { ok: false, 原因: 结果.原因 ?? '自身数据非法', 明细: 结果.明细 };
  const 载荷: 街面报案载荷 = {
    报案id: 原始.报案id as string,
    等级: 原始.等级 as 街面事件等级,
    发生于: 原始.发生于 as number
  };
  if (原始.位置 !== undefined) 载荷.位置 = 原始.位置 as 快照位置;
  if (原始.目击者 !== undefined) 载荷.目击者 = [...(原始.目击者 as string[])];
  if (原始.观察id !== undefined) 载荷.观察id = 原始.观察id as string;
  return { ok: true, 载荷 };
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
    if (消息.payload !== undefined && (typeof 消息.payload !== 'object' || 消息.payload === null)) return { ok: false, 原因: '自身数据非法', 明细: 'payload' };
    return { ok: true };
  }
  if (消息.type === 'action:started') {
    const 标识 = 逐字段校验(编排标识字段规格, 消息, '', 动作开始消息键);
    if (!标识.ok) return 标识;
    if (typeof 消息.阶段 !== 'string' || !(动作编排阶段集 as readonly string[]).includes(消息.阶段)) return 类型错('阶段', `枚举 ${动作编排阶段集.join('/')}`, 消息.阶段);
    return 判有限数(消息.开始于, '开始于');
  }
  if (消息.type === 'action:resolved') {
    const 标识 = 逐字段校验(编排标识字段规格, 消息, '', 动作结算消息键);
    if (!标识.ok) return 标识;
    if (typeof 消息.结果 !== 'string' || !(动作编排结果集 as readonly string[]).includes(消息.结果)) return 类型错('结果', `枚举 ${动作编排结果集.join('/')}`, 消息.结果);
    const 命中帧 = 判有限数(消息.命中帧, '命中帧');
    if (!命中帧.ok) return 命中帧;
    return 判有限数(消息.收招, '收招');
  }
  if (消息.type === 'street:observe') {
    const 结果 = 校验街面观察载荷(消息);
    return 结果.ok ? { ok: true } : 结果;
  }
  if (消息.type === 'street:report') {
    const 结果 = 校验街面报案载荷(消息);
    return 结果.ok ? { ok: true } : 结果;
  }
  return { ok: true };
}
