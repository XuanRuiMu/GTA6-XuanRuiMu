export const 反馈类别表 = Object.freeze(['缺陷', '建议', '其他'] as const);
export type 反馈类别 = (typeof 反馈类别表)[number];

export const 反馈正文最长 = 2000;
export const 反馈联系最长 = 64;
export const 反馈画面最长 = 64;
export const 反馈回复最长 = 2000;
export const 反馈列表上限 = 50;
export const 反馈编号最长 = 40;
export const 反馈间隔毫秒 = 60 * 1000;
export const 反馈每日上限 = 20;
export const 反馈每日窗口毫秒 = 24 * 60 * 60 * 1000;
export const 反馈状态 = '已收到';
export const 反馈编号前缀 = 'fk_';

export const 反馈非法原因 = '反馈字段不合法';
export const 反馈频繁原因 = '反馈过于频繁';
export const 反馈未认证原因 = '未认证';
export const 反馈不存在原因 = '反馈不存在';
export const 反馈已处理原因 = '反馈已处理';
export const 反馈存储失败原因 = '反馈存储失败';

export const 正文非法字符 = /[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f-\u009f\u200b-\u200f\u202a-\u202e\u2060-\u2064\ufeff]/;
const 单行非法字符 = /[\u0000-\u001f\u007f-\u009f\u200b-\u200f\u202a-\u202e\u2060-\u2064\ufeff]/;
const 显示非法字符 = /[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f-\u009f\u200b-\u200f\u202a-\u202e\u2060-\u2064\ufeff]/g;
const 反馈编号模式 = /^fk_[0-9]{1,20}_[0-9]{1,10}$/;

export interface 反馈提交 {
  类别: 反馈类别;
  正文: string;
  联系: string | null;
  画面: string | null;
  客户端时间: number;
}

export interface 反馈记录 extends 反馈提交 {
  编号: string;
  用户id: string;
  服务器时间: number;
  状态: string;
}

export interface 反馈存档记录 extends 反馈记录 {
  管理员回复: string | null;
  回复时间: number | null;
  玩家已读时间: number | null;
  玩家撤回时间: number | null;
}

export interface 反馈回执 {
  编号: string;
  状态: string;
  时间: number;
}

export type 反馈玩家状态 = '已收到' | '处理中' | '已回复' | '已撤回' | '已关闭';

export interface 反馈视图 {
  编号: string;
  类别: 反馈类别;
  正文: string;
  联系: string | null;
  画面: string | null;
  服务器时间: number;
  状态: 反馈玩家状态;
  回复: string | null;
  回复时间: number | null;
  未读: boolean;
}

export type 反馈撤回结论 = '可撤回' | '已撤回' | '已处理' | '不存在';

export type 撤回反馈结果 = { ok: true; 状态: '已撤回' } | { ok: false; 原因: '不存在' | '已处理' };

export type 反馈结果 =
  | { ok: true; 回执: 反馈回执 }
  | { ok: false; 原因: typeof 反馈非法原因 | typeof 反馈频繁原因 | typeof 反馈未认证原因 | typeof 反馈存储失败原因; 剩余毫秒?: number };

function 是类别(value: unknown): value is 反馈类别 {
  return typeof value === 'string' && (反馈类别表 as readonly string[]).includes(value);
}

function 单行字段(value: unknown, 最长: number): { ok: true; 值: string | null } | { ok: false } {
  if (value === undefined) return { ok: true, 值: null };
  if (typeof value !== 'string') return { ok: false };
  const 修剪 = value.trim();
  if (修剪.length === 0) return { ok: true, 值: null };
  if ([...修剪].length > 最长 || 单行非法字符.test(修剪)) return { ok: false };
  return { ok: true, 值: 修剪 };
}

function 显示文本(值: unknown, 最长: number): string | null {
  if (typeof 值 !== 'string') return null;
  const 清 = 值.replace(显示非法字符, '').trim();
  if (!清) return null;
  return [...清].slice(0, 最长).join('');
}

function 时间值(值: unknown): number | null {
  if (值 === null || 值 === undefined || 值 === '') return null;
  const 数 = 值 instanceof Date ? 值.getTime() : typeof 值 === 'number' ? 值 : Number(值);
  if (!Number.isFinite(数) || 数 < 0) return null;
  return Math.trunc(数);
}

export function 是反馈编号(值: unknown): 值 is string {
  return typeof 值 === 'string' && 值.length <= 反馈编号最长 && 反馈编号模式.test(值);
}

export function 校验反馈(原始: unknown): { ok: true; 提交: 反馈提交 } | { ok: false; 原因: typeof 反馈非法原因 } {
  const 非法 = { ok: false, 原因: 反馈非法原因 } as const;
  if (!原始 || typeof 原始 !== 'object' || Array.isArray(原始)) return 非法;
  const 数据 = 原始 as Record<string, unknown>;
  if (!是类别(数据.类别)) return 非法;
  if (typeof 数据.正文 !== 'string' || 正文非法字符.test(数据.正文)) return 非法;
  const 正文 = 数据.正文.trim();
  if ([...正文].length < 1 || [...正文].length > 反馈正文最长) return 非法;
  const 联系 = 单行字段(数据.联系, 反馈联系最长);
  if (!联系.ok) return 非法;
  const 画面 = 单行字段(数据.画面, 反馈画面最长);
  if (!画面.ok) return 非法;
  if (typeof 数据.客户端时间 !== 'number' || !Number.isFinite(数据.客户端时间) || 数据.客户端时间 < 0) return 非法;
  return { ok: true, 提交: { 类别: 数据.类别, 正文, 联系: 联系.值, 画面: 画面.值, 客户端时间: 数据.客户端时间 } };
}

export function 生成反馈编号(服务器时间: number, 序号: number): string {
  return `${反馈编号前缀}${Math.max(0, Math.trunc(服务器时间))}_${Math.max(1, Math.trunc(序号))}`;
}

export const 反馈处理中状态: readonly string[] = Object.freeze(['处理中', '已回复', '已关闭']);

export function 反馈显示状态(记录: { 状态?: unknown; 管理员回复?: unknown; 玩家撤回时间?: unknown }): 反馈玩家状态 {
  if (记录.玩家撤回时间 !== null && 记录.玩家撤回时间 !== undefined) return '已撤回';
  if (显示文本(记录.管理员回复, 反馈回复最长)) return '已回复';
  if (记录.状态 === '处理中') return '处理中';
  if (记录.状态 === '已关闭') return '已关闭';
  return '已收到';
}

export function 判定撤回(记录: { 状态?: unknown; 管理员回复?: unknown; 玩家撤回时间?: unknown } | null | undefined): 反馈撤回结论 {
  if (!记录) return '不存在';
  if (记录.玩家撤回时间 !== null && 记录.玩家撤回时间 !== undefined) return '已撤回';
  if (显示文本(记录.管理员回复, 反馈回复最长)) return '已处理';
  if (typeof 记录.状态 === 'string' && 反馈处理中状态.includes(记录.状态)) return '已处理';
  return '可撤回';
}

export function 生成反馈视图(原始: unknown): 反馈视图 | null {
  if (!原始 || typeof 原始 !== 'object' || Array.isArray(原始)) return null;
  const 记录 = 原始 as Record<string, unknown>;
  if (!是反馈编号(记录.编号)) return null;
  if (!是类别(记录.类别)) return null;
  const 正文 = 显示文本(记录.正文, 反馈正文最长);
  if (!正文) return null;
  const 服务器时间 = 时间值(记录.服务器时间);
  if (服务器时间 === null) return null;
  const 回复 = 显示文本(记录.管理员回复, 反馈回复最长);
  const 状态 = 反馈显示状态({ 状态: 记录.状态, 管理员回复: 回复, 玩家撤回时间: 记录.玩家撤回时间 });
  const 已读时间 = 时间值(记录.玩家已读时间);
  const 联系 = 显示文本(记录.联系, 反馈联系最长);
  const 画面 = 显示文本(记录.画面, 反馈画面最长);
  return {
    编号: 记录.编号,
    类别: 记录.类别,
    正文,
    联系,
    画面,
    服务器时间,
    状态,
    回复,
    回复时间: 状态 === '已回复' ? 时间值(记录.回复时间) : null,
    未读: 状态 === '已回复' && 已读时间 === null
  };
}

export function 生成反馈列表(记录们: unknown, 上限: number = 反馈列表上限): 反馈视图[] {
  if (!Array.isArray(记录们)) return [];
  const 条数 = Number.isSafeInteger(上限) && 上限 > 0 ? Math.min(上限, 反馈列表上限) : 反馈列表上限;
  const 结果: 反馈视图[] = [];
  for (const 项 of 记录们.slice(0, 条数)) {
    const 视图 = 生成反馈视图(项);
    if (视图) 结果.push(视图);
  }
  return 结果;
}

export function 统计未读(列表: readonly 反馈视图[]): number {
  return 列表.filter(项 => 项.未读).length;
}

export function 建反馈限流(时钟: () => number) {
  const 记账 = new Map<string, number[]>();
  const 占用 = (用户id: string): { ok: true } | { ok: false; 剩余毫秒: number } => {
    const 现在 = 时钟();
    const 历史 = (记账.get(用户id) ?? []).filter(时刻 => 现在 - 时刻 < 反馈每日窗口毫秒);
    const 最近 = 历史[历史.length - 1];
    if (最近 !== undefined && 现在 - 最近 < 反馈间隔毫秒) {
      记账.set(用户id, 历史);
      return { ok: false, 剩余毫秒: Math.max(1, 反馈间隔毫秒 - (现在 - 最近)) };
    }
    if (历史.length >= 反馈每日上限) {
      记账.set(用户id, 历史);
      return { ok: false, 剩余毫秒: Math.max(1, 历史[0] + 反馈每日窗口毫秒 - 现在) };
    }
    历史.push(现在);
    记账.set(用户id, 历史);
    return { ok: true };
  };
  const 退还 = (用户id: string): void => {
    const 历史 = 记账.get(用户id);
    if (!历史 || 历史.length === 0) return;
    历史.pop();
    if (历史.length === 0) 记账.delete(用户id); else 记账.set(用户id, 历史);
  };
  return { 占用, 退还 };
}

export function 解析反馈列表结果(原始: unknown): { 记录: 反馈视图[]; 未读: number } | null {
  if (!原始 || typeof 原始 !== 'object' || Array.isArray(原始)) return null;
  const 数据 = 原始 as Record<string, unknown>;
  if (!Array.isArray(数据.记录) || 数据.记录.length > 反馈列表上限) return null;
  const 记录 = 生成反馈列表(数据.记录);
  return { 记录, 未读: 统计未读(记录) };
}

export function 解析反馈撤回结果(原始: unknown): { 编号: string; 状态: '已撤回' } | null {
  if (!原始 || typeof 原始 !== 'object' || Array.isArray(原始)) return null;
  const 数据 = 原始 as Record<string, unknown>;
  if (!是反馈编号(数据.编号) || 数据.状态 !== '已撤回') return null;
  return { 编号: 数据.编号, 状态: '已撤回' };
}

export function 解析反馈已读结果(原始: unknown): { 已读: number } | null {
  if (!原始 || typeof 原始 !== 'object' || Array.isArray(原始)) return null;
  const 数据 = 原始 as Record<string, unknown>;
  if (typeof 数据.已读 !== 'number' || !Number.isSafeInteger(数据.已读) || 数据.已读 < 0 || 数据.已读 > 反馈列表上限) return null;
  return { 已读: 数据.已读 };
}
