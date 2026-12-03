export const 反馈类别表 = Object.freeze(['缺陷', '建议', '其他'] as const);
export type 反馈类别 = (typeof 反馈类别表)[number];

export const 反馈正文最长 = 2000;
export const 反馈联系最长 = 64;
export const 反馈画面最长 = 64;
export const 反馈间隔毫秒 = 60 * 1000;
export const 反馈每日上限 = 20;
export const 反馈每日窗口毫秒 = 24 * 60 * 60 * 1000;
export const 反馈状态 = '已收到';
export const 反馈编号前缀 = 'fk_';

export const 反馈非法原因 = '反馈字段不合法';
export const 反馈频繁原因 = '反馈过于频繁';
export const 反馈未认证原因 = '未认证';

const 正文非法字符 = /[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f-\u009f\u200b-\u200f\u202a-\u202e\u2060-\u2064\ufeff]/;
const 单行非法字符 = /[\u0000-\u001f\u007f-\u009f\u200b-\u200f\u202a-\u202e\u2060-\u2064\ufeff]/;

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

export interface 反馈回执 {
  编号: string;
  状态: string;
  时间: number;
}

export type 反馈结果 =
  | { ok: true; 回执: 反馈回执 }
  | { ok: false; 原因: typeof 反馈非法原因 | typeof 反馈频繁原因 | typeof 反馈未认证原因; 剩余毫秒?: number };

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
  return { 占用 };
}
