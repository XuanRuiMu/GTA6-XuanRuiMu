import { 日志实例, type 日志字段 } from './日志.js';

export interface 存储接口 {
  getItem(键: string): string | null;
  setItem(键: string, 值: string): void;
  removeItem(键: string): void;
}

export interface 静默异常条目 {
  次数: number;
  最后时间: number;
  最后消息: string;
}

export interface 静默异常选项 {
  字段?: 日志字段;
  频控?: number;
}

const 记录表 = new Map<string, 静默异常条目>();
const 分隔符 = '｜';
const 探针键 = '__leonida静默异常';

export function 取错误消息(错误: unknown): string {
  if (错误 instanceof Error) return 错误.message || 错误.name || '错误';
  if (typeof 错误 === 'string') return 错误.length > 0 ? 错误 : '错误';
  if (错误 === null || 错误 === undefined) return '未提供错误对象';
  return String(错误);
}

export function 取错误栈(错误: unknown): string {
  return 错误 instanceof Error && typeof 错误.stack === 'string' ? 错误.stack : '';
}

export function 记录静默异常(模块: string, 事件: string, 错误: unknown, 选项: 静默异常选项 = {}): number {
  const 键 = `${模块}${分隔符}${事件}`;
  const 次数 = (记录表.get(键)?.次数 ?? 0) + 1;
  记录表.set(键, { 次数, 最后时间: Date.now(), 最后消息: 取错误消息(错误) });
  const 频控 = Math.max(1, Math.floor(选项.频控 ?? 1));
  if (次数 === 1 || 次数 % 频控 === 0) {
    const 栈 = 取错误栈(错误).split('\n').slice(0, 3).join(' ← ').trim();
    日志实例().错误(模块, 事件, { ...(选项.字段 ?? {}), 次数, 错误: 取错误消息(错误), 栈 });
  }
  return 次数;
}

export function 静默异常统计(): Record<string, 静默异常条目> {
  const 结果: Record<string, 静默异常条目> = {};
  for (const [键, 条目] of 记录表) 结果[键] = { ...条目 };
  return 结果;
}

export function 静默异常次数(模块?: string, 事件?: string): number {
  if (模块 === undefined) {
    let 和 = 0;
    for (const 条目 of 记录表.values()) 和 += 条目.次数;
    return 和;
  }
  if (事件 === undefined) {
    const 前缀 = `${模块}${分隔符}`;
    let 和 = 0;
    for (const [键, 条目] of 记录表) if (键.startsWith(前缀)) 和 += 条目.次数;
    return 和;
  }
  return 记录表.get(`${模块}${分隔符}${事件}`)?.次数 ?? 0;
}

export function 重置静默异常(): void {
  记录表.clear();
}

function 取存储(存储?: 存储接口 | null): 存储接口 | null {
  if (存储) return 存储;
  const 容器 = globalThis as { localStorage?: 存储接口 };
  return 容器.localStorage ?? null;
}

export function 读本地(键: string, 存储?: 存储接口 | null): string | null {
  const 目标 = 取存储(存储);
  if (!目标) return null;
  try {
    return 目标.getItem(键);
  } catch (错误) {
    记录静默异常('存储', `读取失败:${键}`, 错误, { 频控: 20 });
    return null;
  }
}

export function 写本地(键: string, 值: string, 存储?: 存储接口 | null): boolean {
  const 目标 = 取存储(存储);
  if (!目标) return false;
  try {
    目标.setItem(键, 值);
    return true;
  } catch (错误) {
    记录静默异常('存储', `写入失败:${键}`, 错误, { 频控: 20 });
    return false;
  }
}

export function 删本地(键: string, 存储?: 存储接口 | null): boolean {
  const 目标 = 取存储(存储);
  if (!目标) return false;
  try {
    目标.removeItem(键);
    return true;
  } catch (错误) {
    记录静默异常('存储', `删除失败:${键}`, 错误, { 频控: 20 });
    return false;
  }
}

const 探针 = { 统计: 静默异常统计, 次数: 静默异常次数, 重置: 重置静默异常 };
const 容器 = globalThis as Record<string, unknown>;
if (!容器[探针键]) 容器[探针键] = 探针;
