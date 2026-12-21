export type 日志级别 = '错误' | '警告' | '信息' | '追踪';

export type 日志字段 = Record<string, unknown>;

export interface 日志条目 {
  时间: number;
  模块: string;
  级别: 日志级别;
  事件: string;
  字段: 日志字段;
}

export const 级别权重: Readonly<Record<日志级别, number>> = Object.freeze({ 错误: 0, 警告: 1, 信息: 2, 追踪: 3 });

export const 默认级别: 日志级别 = '信息';

const 模块名上限 = 24;
const 事件名上限 = 64;
const 字符串上限 = 200;
const 敏感键 = /token|secret|password|passwd|凭据|密码|令牌|会话|session|cookie|authorization|apikey|api_key/i;

export interface 日志开关 {
  全局: 日志级别;
  模块: Record<string, 日志级别>;
}

export function 归一化级别(值: unknown, 回退: 日志级别 = 默认级别): 日志级别 {
  return 值 === '错误' || 值 === '警告' || 值 === '信息' || 值 === '追踪' ? 值 : 回退;
}

export function 解析日志开关(原始值: string | null | undefined): 日志开关 {
  const 结果: 日志开关 = { 全局: 默认级别, 模块: {} };
  if (typeof 原始值 !== 'string' || 原始值.trim().length === 0) return 结果;
  for (const 片段 of 原始值.split(',')) {
    const 文本 = 片段.trim();
    if (文本.length === 0) continue;
    const 分号 = 文本.lastIndexOf(':');
    if (分号 > 0) {
      const 模块 = 文本.slice(0, 分号).trim();
      const 级别 = 文本.slice(分号 + 1).trim();
      if (模块.length > 0) 结果.模块[模块] = 归一化级别(级别, '追踪');
      continue;
    }
    if (文本 === '追踪' || 文本 === '信息' || 文本 === '警告' || 文本 === '错误') {
      结果.全局 = 文本;
      continue;
    }
    结果.模块[文本] = '追踪';
  }
  return 结果;
}

export function 模块级别(开关: 日志开关, 模块: string): 日志级别 {
  if (Object.hasOwn(开关.模块, 模块)) return 开关.模块[模块];
  return 开关.全局;
}

export function 允许记录(开关: 日志开关, 模块: string, 级别: 日志级别): boolean {
  return 级别权重[级别] <= 级别权重[模块级别(开关, 模块)];
}

function 摘取值(值: unknown, 深度: number): unknown {
  if (值 === null || 值 === undefined) return 值;
  if (typeof 值 === 'string') return 值.length > 字符串上限 ? `${值.slice(0, 字符串上限)}…` : 值;
  if (typeof 值 === 'number') return Number.isFinite(值) ? 值 : String(值);
  if (typeof 值 === 'boolean') return 值;
  if (深度 >= 2) return '[省略]';
  if (Array.isArray(值)) return 值.slice(0, 8).map(项 => 摘取值(项, 深度 + 1));
  if (typeof 值 === 'object') {
    const 输出: Record<string, unknown> = {};
    for (const [键, 子值] of Object.entries(值 as Record<string, unknown>).slice(0, 16)) 输出[键] = 摘取值(子值, 深度 + 1);
    return 输出;
  }
  return '[不可序列化]';
}

export function 脱敏字段(字段: 日志字段 | null | undefined): 日志字段 {
  if (!字段 || typeof 字段 !== 'object' || Array.isArray(字段)) return {};
  const 输出: 日志字段 = {};
  for (const [键, 值] of Object.entries(字段)) {
    if (敏感键.test(键)) { 输出[键] = '[已脱敏]'; continue; }
    输出[键] = 摘取值(值, 0);
  }
  return 输出;
}

export interface 日志选项 {
  开关?: 日志开关;
  输出?: (文本: string, 条目: 日志条目) => void;
  容量?: number;
  时钟?: () => number;
}

export class 分级日志 {
  private 开关状态: 日志开关;
  private readonly 输出: (文本: string, 条目: 日志条目) => void;
  private readonly 容量: number;
  private readonly 时钟: () => number;
  private readonly 缓冲: 日志条目[] = [];
  private readonly 计数表: Record<日志级别, number> = { 错误: 0, 警告: 0, 信息: 0, 追踪: 0 };
  private readonly 模块计数: Record<string, number> = {};

  constructor(选项: 日志选项 = {}) {
    this.开关状态 = 选项.开关 ?? { 全局: 默认级别, 模块: {} };
    this.输出 = 选项.输出 ?? ((文本: string) => console.log(文本));
    this.容量 = Math.max(1, Math.min(2000, Math.floor(选项.容量 ?? 200)));
    this.时钟 = 选项.时钟 ?? (() => Date.now());
  }

  set 开关(值: 日志开关) { this.开关状态 = 值; }
  get 开关(): 日志开关 { return this.开关状态; }

  应用配置(原始值: string | null | undefined): void { this.开关状态 = 解析日志开关(原始值); }

  允许(模块: string, 级别: 日志级别): boolean { return 允许记录(this.开关状态, 模块, 级别); }

  错误(模块: string, 事件: string, 字段: 日志字段 = {}): void { this.记录('错误', 模块, 事件, 字段); }
  警告(模块: string, 事件: string, 字段: 日志字段 = {}): void { this.记录('警告', 模块, 事件, 字段); }
  信息(模块: string, 事件: string, 字段: 日志字段 = {}): void { this.记录('信息', 模块, 事件, 字段); }
  追踪(模块: string, 事件: string, 字段: 日志字段 = {}): void { this.记录('追踪', 模块, 事件, 字段); }

  记录(级别: 日志级别, 模块: string, 事件: string, 字段: 日志字段 = {}): 日志条目 | null {
    const 模块名 = String(模块 || '未命名').slice(0, 模块名上限);
    if (!this.允许(模块名, 级别)) return null;
    const 条目: 日志条目 = {
      时间: this.时钟(),
      模块: 模块名,
      级别,
      事件: String(事件 || '').slice(0, 事件名上限),
      字段: 脱敏字段(字段)
    };
    this.缓冲.push(条目);
    while (this.缓冲.length > this.容量) this.缓冲.shift();
    this.计数表[级别] += 1;
    this.模块计数[模块名] = (this.模块计数[模块名] ?? 0) + 1;
    this.输出(`[${条目.模块}][${条目.级别}] ${条目.事件} ${JSON.stringify(条目.字段)}`, 条目);
    return 条目;
  }

  条目(过滤: { 模块?: string; 级别?: 日志级别 } = {}): 日志条目[] {
    return this.缓冲.filter(项 => (!过滤.模块 || 项.模块 === 过滤.模块) && (!过滤.级别 || 项.级别 === 过滤.级别));
  }

  计数(): { 总计: number; 分级: Record<日志级别, number>; 按模块: Record<string, number> } {
    const 分级 = { ...this.计数表 };
    return { 总计: 分级.错误 + 分级.警告 + 分级.信息 + 分级.追踪, 分级, 按模块: { ...this.模块计数 } };
  }

  清空(): void {
    this.缓冲.length = 0;
    for (const 级别 of Object.keys(this.计数表) as 日志级别[]) this.计数表[级别] = 0;
    for (const 模块 of Object.keys(this.模块计数)) delete this.模块计数[模块];
  }
}

function 读取环境开关(): 日志开关 {
  const 全局对象 = globalThis as { process?: { env?: Record<string, string | undefined> } };
  const 环境值 = 全局对象.process?.env?.LEONIDA_LOG;
  if (typeof 环境值 === 'string' && 环境值.length > 0) return 解析日志开关(环境值);
  let 本地值: string | null = null;
  try {
    本地值 = globalThis.localStorage?.getItem('leonida.log') ?? null;
  } catch {
    return 解析日志开关(null);
  }
  return 本地值 ? 解析日志开关(本地值) : 解析日志开关(null);
}

const 全局键 = '__leonida日志实例';

export function 日志实例(): 分级日志 {
  const 容器 = globalThis as Record<string, unknown>;
  const 已有 = 容器[全局键] as { 记录?: unknown; 追踪?: unknown } | undefined;
  if (已有 && typeof 已有.记录 === 'function' && typeof 已有.追踪 === 'function') return 已有 as 分级日志;
  const 新建 = new 分级日志({ 开关: 读取环境开关() });
  容器[全局键] = 新建;
  return 新建;
}

export function 设置全局日志(实例: 分级日志 | null): void {
  const 容器 = globalThis as Record<string, unknown>;
  if (实例) 容器[全局键] = 实例;
  else delete 容器[全局键];
}

export const 日志 = 分级日志;
