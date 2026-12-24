import { getCountries, getCountryCallingCode, parsePhoneNumberFromString, type CountryCode } from 'libphonenumber-js/min';
import { 记录静默异常 } from '../../shared/domain/静默异常.js';

export const 大陆区号 = '86';
export const 大陆手机号长度 = 11;
const 大陆手机号式 = /^1[3-9]\d{9}$/;
const 主区号国: Record<string, CountryCode> = { '1': 'US', '7': 'RU', '39': 'IT', '44': 'GB', '47': 'NO', '61': 'AU', '212': 'MA', '262': 'RE', '290': 'SH', '358': 'FI', '590': 'GP', '599': 'CW' };

export type 区号选项 = { 区号: string; 国家: string; 名称: string; 中文名: string };
export type 记住账号 = { 区号: string; 本地号: string };
export type 账号选项 = { 记住账号: boolean; 记住密码: boolean; 自动登录: boolean };
export type 登录凭据 = { token: string; refreshToken?: string; refreshTokenId?: string };
export type 手机号判定 = { 合法: boolean; 国际号: string; 国家: CountryCode | null };

function 建区名表(语言: string): Intl.DisplayNames | null {
  try { return new Intl.DisplayNames([语言], { type: 'region' }); } catch { return null; }
}

function 建拼音序(): Intl.Collator | null {
  try { return new Intl.Collator('zh-Hans-CN', { collation: 'pinyin' }); } catch { return null; }
}

const 中文区名 = 建区名表('zh-CN');
const 英文区名 = 建区名表('en');
const 拼音序 = 建拼音序();

function 区名(表: Intl.DisplayNames | null, 国家: CountryCode): string {
  if (!表) return String(国家);
  try {
    const 名 = 表.of(国家);
    return 名 && 名 !== '' ? 名 : String(国家);
  } catch {
    return String(国家);
  }
}

function 比名(甲: string, 乙: string): number {
  if (拼音序) return 拼音序.compare(甲, 乙);
  return 甲.localeCompare(乙, 'zh-Hans-CN');
}

export const 区号列表: readonly 区号选项[] = (() => {
  const 原始 = getCountries().map(国家 => ({ 区号: String(getCountryCallingCode(国家)), 国家, 中文名: 区名(中文区名, 国家), 英文名: 区名(英文区名, 国家) }));
  const 排序后 = [...原始].sort((甲, 乙) => {
    if (甲.国家 === 'CN') return -1;
    if (乙.国家 === 'CN') return 1;
    return 比名(甲.中文名, 乙.中文名) || 比名(甲.英文名, 乙.英文名) || 甲.国家.localeCompare(乙.国家);
  });
  const 分组 = new Map<string, typeof 排序后>();
  for (const 项 of 排序后) {
    const 组 = 分组.get(项.区号);
    if (组) 组.push(项);
    else 分组.set(项.区号, [项]);
  }
  const 结果: 区号选项[] = [];
  const 已收 = new Set<string>();
  for (const 项 of 排序后) {
    if (已收.has(项.区号)) continue;
    已收.add(项.区号);
    const 组 = 分组.get(项.区号) ?? [项];
    if (组.length > 1) {
      const 主国 = 主区号国[项.区号];
      组.sort((甲, 乙) => (甲.国家 === 主国 ? 0 : 1) - (乙.国家 === 主国 ? 0 : 1) || 比名(甲.中文名, 乙.中文名));
    }
    for (const 成员 of 组) 结果.push({ 区号: 成员.区号, 国家: 成员.国家, 名称: `${成员.中文名} +${成员.区号}`, 中文名: 成员.中文名 });
  }
  return 结果;
})();

const 已收录区号 = new Set(区号列表.map(项 => 项.区号));

export function 归一区号(值: unknown): string {
  const 数字 = String(值 ?? '').replace(/\D/g, '');
  return 数字 === '' ? 大陆区号 : 数字;
}

export function 本地数字(值: unknown): string {
  return String(值 ?? '').replace(/\D/g, '');
}

export function 组国际号(区号: string, 本地号: string): string {
  const 本地 = 本地数字(本地号);
  if (本地 === '') return '';
  return `+${归一区号(区号)}${本地}`;
}

export function 判定国际号(国际号: string): 手机号判定 {
  const 原文 = String(国际号 ?? '').trim();
  if (!/^\+\d{4,15}$/.test(原文)) return { 合法: false, 国际号: 原文, 国家: null };
  if (原文.startsWith(`+${大陆区号}`) && !大陆手机号式.test(原文.slice(大陆区号.length + 1))) {
    return { 合法: false, 国际号: 原文, 国家: 'CN' };
  }
  try {
    const 解析 = parsePhoneNumberFromString(原文);
    if (!解析) return { 合法: false, 国际号: 原文, 国家: null };
    return { 合法: 解析.isValid(), 国际号: 解析.number, 国家: 解析.country ?? null };
  } catch {
    return { 合法: false, 国际号: 原文, 国家: null };
  }
}

export function 判定本地号(区号: string, 本地号: string): 手机号判定 {
  const 本地 = 本地数字(本地号);
  if (本地 === '') return { 合法: false, 国际号: '', 国家: null };
  return 判定国际号(组国际号(区号, 本地));
}

export function 国际手机号(区号: string, 本地号: string): string {
  const 判定 = 判定本地号(区号, 本地号);
  return 判定.合法 ? 判定.国际号 : '';
}

export function 取出本地号(国际号: string, 区号: string): string {
  const 原文 = String(国际号 ?? '').trim();
  const 前缀 = `+${归一区号(区号)}`;
  return 原文.startsWith(前缀) ? 本地数字(原文.slice(前缀.length)) : '';
}

export function 归一本号码(区号: string, 原始: string): string {
  const 数字 = 本地数字(原始);
  const 码 = 归一区号(区号);
  if (数字.length <= 码.length || !数字.startsWith(码)) return 数字;
  const 余 = 数字.slice(码.length);
  if (判定国际号(`+${数字}`).合法 && 判定本地号(码, 余).合法) return 余;
  return 数字;
}

export function 区号可用(区号: string): boolean {
  return 已收录区号.has(归一区号(区号));
}

export function 区号最长字符(): number {
  return Math.max(...区号列表.map(项 => 项.区号.length), 2);
}

export function 是否大陆号(国际号: string): boolean {
  const 原文 = String(国际号 ?? '').trim();
  return 原文.startsWith(`+${大陆区号}`) && 大陆手机号式.test(原文.slice(大陆区号.length + 1));
}

export function 拆分手机号(value: string): 记住账号 | null {
  const 数字 = 本地数字(value);
  if (数字.length < 5) return null;
  for (const 码 of [...已收录区号].sort((a, b) => b.length - a.length || a.localeCompare(b))) {
    if (!数字.startsWith(码)) continue;
    const 本地号 = 数字.slice(码.length);
    if (本地号 !== '' && 判定本地号(码, 本地号).合法) return { 区号: 码, 本地号 };
  }
  return null;
}

export function 时区(): string {
  try { return Intl.DateTimeFormat().resolvedOptions().timeZone; } catch { return ''; }
}

type 桌面登录桥 = {
  读取(): unknown;
  保存(补丁: Record<string, unknown>): Promise<unknown>;
  清除(): Promise<unknown>;
};

function 登录桥(): 桌面登录桥 | null {
  const 桥 = (globalThis as { __GTA6登录?: 桌面登录桥 }).__GTA6登录;
  if (!桥 || typeof 桥 !== 'object') return null;
  if (typeof 桥.读取 !== 'function' || typeof 桥.保存 !== 'function' || typeof 桥.清除 !== 'function') return null;
  return 桥;
}

function 桥记录(): Record<string, unknown> | null {
  const 桥 = 登录桥();
  if (!桥) return null;
  let 数据: unknown;
  try { 数据 = 桥.读取(); } catch { return null; }
  return 数据 && typeof 数据 === 'object' && !Array.isArray(数据) ? 数据 as Record<string, unknown> : null;
}

function 桥凭据(): 登录凭据 | null {
  const 记录 = 桥记录();
  if (!记录) return null;
  const 令牌 = typeof 记录.令牌 === 'string' ? 记录.令牌 : '';
  if (令牌.length === 0) return null;
  const 取 = (值: unknown): string | undefined => (typeof 值 === 'string' && 值.length > 0 ? 值 : undefined);
  return { token: 令牌, refreshToken: 取(记录.刷新令牌), refreshTokenId: 取(记录.刷新令牌ID) };
}

const 文件键名 = ['令牌', '刷新令牌', '刷新令牌ID', '自动登录', '记住账号', '记住密码', '记住的账号'] as const;

const 网页键: Record<(typeof 文件键名)[number], string> = {
  令牌: 'leonida.token',
  刷新令牌: 'leonida.refreshToken',
  刷新令牌ID: 'leonida.refreshTokenId',
  自动登录: 'leonida.autoLogin',
  记住账号: 'leonida.rememberAccount',
  记住密码: 'leonida.rememberPassword',
  记住的账号: 'leonida.rememberedAccount'
};

const 网页令牌键 = [网页键.令牌, 网页键.刷新令牌, 网页键.刷新令牌ID] as const;
const 网页选项键 = [网页键.记住账号, 网页键.记住密码, 网页键.自动登录] as const;
const 网页退出键 = [网页键.自动登录, 网页键.记住密码] as const;

function 清网页键(键们: readonly string[]): void {
  try {
    for (const storage of [localStorage, sessionStorage]) for (const key of 键们) storage.removeItem(key);
  } catch (错误) { 记录静默异常('账号', '清理本地键失败', 错误, { 频控: 1 }); }
}

function 写入成功(结果: unknown): boolean {
  if (结果 === true) return true;
  if (结果 === false) return false;
  if (结果 && typeof 结果 === 'object') {
    const 记录 = 结果 as { 已写入?: unknown; 原因?: unknown };
    if (记录.已写入 === true) return true;
    return 记录.原因 === '无变化';
  }
  return false;
}

function 写桌面(补丁: Record<string, unknown>): Promise<boolean> {
  const 桥 = 登录桥();
  if (!桥) return Promise.resolve(false);
  try {
    return Promise.resolve(桥.保存(补丁)).then((结果) => 写入成功(结果), () => false);
  } catch {
    return Promise.resolve(false);
  }
}

function 写桌面并清旧键(补丁: Record<string, unknown>): void {
  const 键们 = 文件键名.filter((键) => Object.hasOwn(补丁, 键)).map((键) => 网页键[键]);
  void 写桌面(补丁).then((成功) => { if (成功) 清网页键(键们); });
}

function 清网页令牌(): void {
  清网页键(网页令牌键);
}

function 清网页全部(): void {
  清网页键([...网页令牌键, ...网页退出键]);
}

function 清除成功(结果: unknown): boolean {
  if (结果 === true) return true;
  return Boolean(结果 && typeof 结果 === 'object' && (结果 as { 已写入?: unknown }).已写入 === true);
}

function 报清除失败(): void {
  if (typeof window === 'undefined' || typeof CustomEvent !== 'function') return;
  try { window.dispatchEvent(new CustomEvent('leonida:登录清除失败')); } catch (错误) { 记录静默异常('账号', '清除失败事件派发失败', 错误, { 频控: 1 }); }
}

function 归一记住账号(值: unknown): 记住账号 | null {
  if (!值 || typeof 值 !== 'object' || Array.isArray(值)) return null;
  const 记录 = 值 as Record<string, unknown>;
  const 区号 = 记录.区号;
  const 本地号 = 记录.本地号;
  if (typeof 区号 !== 'string' || !/^\d{1,4}$/.test(区号)) return null;
  if (typeof 本地号 !== 'string' || !/^\d{1,20}$/.test(本地号)) return null;
  return { 区号, 本地号 };
}

export function 已保存登录(): boolean {
  return 读取登录凭据() !== null;
}

export function 保存登录凭据(凭据: 登录凭据, 自动登录: boolean): void {
  if (登录桥()) {
    清网页令牌();
    写桌面并清旧键({ 令牌: 凭据.token, 刷新令牌: 凭据.refreshToken ?? '', 刷新令牌ID: 凭据.refreshTokenId ?? '', 自动登录 });
    return;
  }
  try {
    for (const storage of [localStorage, sessionStorage]) for (const key of 网页令牌键) storage.removeItem(key);
    const storage = 自动登录 ? localStorage : sessionStorage;
    storage.setItem(网页键.令牌, 凭据.token);
    if (凭据.refreshToken) storage.setItem(网页键.刷新令牌, 凭据.refreshToken);
    if (凭据.refreshTokenId) storage.setItem(网页键.刷新令牌ID, 凭据.refreshTokenId);
  } catch (错误) { 记录静默异常('账号', '凭据写入失败', 错误, { 频控: 1 }); }
}

export function 读取登录凭据(): 登录凭据 | null {
  if (登录桥()) return 桥凭据();
  try {
    const token = sessionStorage.getItem(网页键.令牌) || localStorage.getItem(网页键.令牌);
    if (!token) return null;
    const storage = sessionStorage.getItem(网页键.令牌) ? sessionStorage : localStorage;
    return { token, refreshToken: storage.getItem(网页键.刷新令牌) || undefined, refreshTokenId: storage.getItem(网页键.刷新令牌ID) || undefined };
  } catch { return null; }
}

export function 清除登录凭据(): Promise<boolean> {
  const 桥 = 登录桥();
  if (桥) 清网页键([...网页令牌键, ...网页选项键, 网页键.记住的账号]);
  else 清网页全部();
  if (!桥) return Promise.resolve(true);
  try {
    return 桥.清除().then(
      (结果) => {
        if (清除成功(结果)) return true;
        报清除失败();
        return false;
      },
      () => {
        报清除失败();
        return false;
      }
    );
  } catch {
    报清除失败();
    return Promise.resolve(false);
  }
}

const 选项键 = ['记住账号', '记住密码', '自动登录'] as const;

function 网页选项(): 账号选项 | null {
  try {
    const 记住账号 = localStorage.getItem(网页键.记住账号);
    const 记住密码 = localStorage.getItem(网页键.记住密码);
    const 自动登录 = localStorage.getItem(网页键.自动登录);
    if (记住账号 === null && 记住密码 === null && 自动登录 === null) return null;
    return { 记住账号: 记住账号 === '1', 记住密码: 记住密码 === '1', 自动登录: 自动登录 === '1' };
  } catch { return null; }
}

function 网页记住账号(): 记住账号 | null {
  try { return 归一记住账号(JSON.parse(localStorage.getItem(网页键.记住的账号) || 'null')); } catch { return null; }
}

export function 读取账号选项(): 账号选项 {
  const 默认: 账号选项 = { 记住账号: false, 记住密码: false, 自动登录: false };
  if (!登录桥()) return 网页选项() ?? 默认;
  const 记录 = 桥记录();
  const 网页 = 网页选项();
  const 结果: 账号选项 = { ...默认 };
  const 补丁: Record<string, unknown> = {};
  for (const 键 of 选项键) {
    const 文件值 = 记录 && typeof 记录[键] === 'boolean' ? (记录[键] as boolean) : undefined;
    if (文件值 !== undefined) { 结果[键] = 文件值; continue; }
    const 网页值 = 网页 ? 网页[键] : undefined;
    if (网页值 === undefined) continue;
    结果[键] = 网页值;
    补丁[键] = 网页值;
  }
  if (Object.keys(补丁).length > 0) 写桌面并清旧键(补丁);
  return 结果;
}

export function 读取记住账号(): 记住账号 | null {
  if (!登录桥()) return 网页记住账号();
  const 记录 = 桥记录();
  if (记录 && Object.hasOwn(记录, '记住的账号')) return 归一记住账号(记录.记住的账号);
  const 旧 = 网页记住账号();
  if (旧) 写桌面并清旧键({ '记住的账号': 旧 });
  return 旧;
}

export function 保存账号选项(选项: 账号选项, 区号: string, 本地号: string): void {
  const 记住 = 归一记住账号({ 区号, 本地号 });
  const 补丁: Record<string, unknown> = { 记住账号: 选项.记住账号, 记住密码: 选项.记住密码, 自动登录: 选项.自动登录 };
  if (!选项.记住账号) 补丁['记住的账号'] = null;
  else if (记住) 补丁['记住的账号'] = 记住;
  if (登录桥()) {
    写桌面并清旧键(补丁);
    return;
  }
  try {
    localStorage.setItem(网页键.记住账号, 选项.记住账号 ? '1' : '0');
    localStorage.setItem(网页键.记住密码, 选项.记住密码 ? '1' : '0');
    localStorage.setItem(网页键.自动登录, 选项.自动登录 ? '1' : '0');
    if (选项.记住账号) localStorage.setItem(网页键.记住的账号, JSON.stringify({ 区号, 本地号 }));
    else localStorage.removeItem(网页键.记住的账号);
  } catch (错误) { 记录静默异常('账号', '记住选项写入失败', 错误, { 频控: 1 }); }
}

export function 应用选项联动(当前: 账号选项, 改动: keyof 账号选项, 勾选: boolean): 账号选项 {
  const next = { ...当前, [改动]: 勾选 };
  if (改动 === '记住账号' && !勾选) { next.记住密码 = false; next.自动登录 = false; }
  if (改动 === '记住密码' && 勾选) next.记住账号 = true;
  if (改动 === '自动登录' && 勾选) { next.记住账号 = true; next.记住密码 = true; }
  return next;
}

const 认证错误键: Record<string, string> = {
  INVALID_CREDENTIALS: '账号或密码错误',
  RATE_LIMITED: '操作频繁',
  NETWORK_ERROR: '网络错误',
  NETWORK_TIMEOUT: '网络超时',
  AUTH_UPSTREAM_UNAVAILABLE: '网络错误',
  DEPENDENCY_UNAVAILABLE: '网络错误',
  AUTHENTICATION_REQUIRED: '认证失败',
  AUTH_FAILED: '认证失败',
  REQUEST_PARAMETER_INVALID: '认证失败',
  RESOURCE_NOT_FOUND: '认证失败',
  CAPTCHA_EXPIRED: '验证码已失效',
  CODE_EXPIRED: '验证码已失效',
  VERIFICATION_CODE_EXPIRED: '验证码已失效',
  CAPTCHA_INVALID: '验证码错误',
  CODE_INVALID: '验证码错误',
  VERIFICATION_CODE_INVALID: '验证码错误',
  CONSENT_REQUIRED: '需要同意条款'
};

export const 认证超时毫秒 = 12000;
export const 验证码冷却毫秒 = 60000;

export function 认证文案键(载荷: unknown): string {
  const 数据 = 载荷 && typeof 载荷 === 'object' ? 载荷 as Record<string, unknown> : {};
  for (const 字段 of ['code', 'messageKey'] as const) {
    const 值 = 数据[字段];
    if (typeof 值 === 'string' && 值.length <= 64 && Object.hasOwn(认证错误键, 值)) return 认证错误键[值];
  }
  return '认证失败';
}

export function 提取登录令牌(载荷: unknown): 登录凭据 | null {
  const 数据 = 载荷 && typeof 载荷 === 'object' ? 载荷 as Record<string, unknown> : {};
  const 清洗 = (值: unknown): string | undefined => typeof 值 === 'string' && 值.length > 0 && 值.length <= 4096 && !/[\u0000-\u0020\u007f]/.test(值) ? 值 : undefined;
  const token = 清洗(数据.token) ?? 清洗(数据['令牌']);
  if (!token) return null;
  return { token, refreshToken: 清洗(数据['刷新令牌']), refreshTokenId: 清洗(数据['刷新令牌ID']) };
}

export function 令牌过期时刻(token: string): number {
  try {
    const 片段 = String(token).split('.')[1];
    if (!片段) return 0;
    const 补全 = 片段.replace(/-/g, '+').replace(/_/g, '/').padEnd(Math.ceil(片段.length / 4) * 4, '=');
    const 数据 = JSON.parse(atob(补全)) as { exp?: unknown };
    return typeof 数据.exp === 'number' && Number.isFinite(数据.exp) ? 数据.exp * 1000 : 0;
  } catch {
    return 0;
  }
}

export function 令牌已过期(token: string, 现在: number = Date.now()): boolean {
  const 过期 = 令牌过期时刻(token);
  return 过期 > 0 && 过期 <= 现在;
}

export function 冷却剩余毫秒(上次毫秒: number, 现在: number, 窗口毫秒 = 验证码冷却毫秒): number {
  if (!Number.isFinite(上次毫秒) || !Number.isFinite(现在) || 上次毫秒 <= 0) return 0;
  const 经过 = 现在 - 上次毫秒;
  if (经过 >= 窗口毫秒) return 0;
  return Math.max(0, Math.ceil((窗口毫秒 - 经过) / 1000) * 1000);
}

export function 登录退避毫秒(连续失败: number): number {
  if (!Number.isSafeInteger(连续失败) || 连续失败 < 2) return 0;
  return Math.min(30000, 1000 * 2 ** Math.min(5, 连续失败 - 2));
}
