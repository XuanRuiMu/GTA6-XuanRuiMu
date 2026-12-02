import { getCountries, getCountryCallingCode, parsePhoneNumberFromString } from 'libphonenumber-js/min';

export const 大陆区号 = '86';
const 主要国家 = ['1', '7', '39', '44', '47', '61', '212', '262', '290', '358', '590', '599'];

export type 区号选项 = { 区号: string; 国家: string; 名称: string };
export type 记住账号 = { 区号: string; 本地号: string };
export type 账号选项 = { 记住账号: boolean; 记住密码: boolean; 自动登录: boolean };
export type 登录凭据 = { token: string; refreshToken?: string; refreshTokenId?: string };

export const 区号列表: readonly 区号选项[] = (() => {
  const 中文 = new Intl.DisplayNames(['zh-CN'], { type: 'region' });
  const 英文 = new Intl.DisplayNames(['en'], { type: 'region' });
  return getCountries().map(国家 => ({ 区号: getCountryCallingCode(国家), 国家, 名称: `${中文.of(国家) || 英文.of(国家) || 国家} +${getCountryCallingCode(国家)}` })).sort((a, b) => {
    if (a.国家 === 'CN') return -1;
    if (b.国家 === 'CN') return 1;
    const 主要A = 主要国家.includes(a.区号) && a.国家 !== 'US' ? 1 : 0;
    const 主要B = 主要国家.includes(b.区号) && b.国家 !== 'US' ? 1 : 0;
    return 主要A - 主要B || a.名称.localeCompare(b.名称, 'zh-CN');
  });
})();

export function 国际手机号(区号: string, 本地号: string): string {
  const 国家 = 区号列表.find(item => item.区号 === String(区号).replace(/\D/g, ''));
  if (!国家) return '';
  const parsed = parsePhoneNumberFromString(`+${国家.区号}${String(本地号).replace(/\D/g, '')}`);
  return parsed?.isValid() ? parsed.number : '';
}

export function 拆分手机号(value: string): 记住账号 | null {
  for (const item of [...区号列表].sort((a, b) => b.区号.length - a.区号.length)) {
    if (!value.startsWith(`+${item.区号}`)) continue;
    const 本地号 = value.slice(item.区号.length + 1);
    if (国际手机号(item.区号, 本地号)) return { 区号: item.区号, 本地号 };
  }
  return null;
}

export function 时区(): string {
  try { return Intl.DateTimeFormat().resolvedOptions().timeZone; } catch { return ''; }
}

export function 保存登录凭据(凭据: 登录凭据, 自动登录: boolean): void {
  try {
    for (const storage of [localStorage, sessionStorage]) for (const key of ['leonida.token', 'leonida.refreshToken', 'leonida.refreshTokenId']) storage.removeItem(key);
    const storage = 自动登录 ? localStorage : sessionStorage;
    storage.setItem('leonida.token', 凭据.token);
    if (凭据.refreshToken) storage.setItem('leonida.refreshToken', 凭据.refreshToken);
    if (凭据.refreshTokenId) storage.setItem('leonida.refreshTokenId', 凭据.refreshTokenId);
  } catch {}
}

export function 读取登录凭据(): 登录凭据 | null {
  try {
    const token = sessionStorage.getItem('leonida.token') || localStorage.getItem('leonida.token');
    if (!token) return null;
    const storage = sessionStorage.getItem('leonida.token') ? sessionStorage : localStorage;
    return { token, refreshToken: storage.getItem('leonida.refreshToken') || undefined, refreshTokenId: storage.getItem('leonida.refreshTokenId') || undefined };
  } catch { return null; }
}

export function 清除登录凭据(): void {
  try {
    for (const storage of [localStorage, sessionStorage]) {
      for (const key of ['leonida.token', 'leonida.refreshToken', 'leonida.refreshTokenId', 'leonida.autoLogin', 'leonida.rememberPassword']) storage.removeItem(key);
    }
  } catch {}
}

export function 读取账号选项(): 账号选项 {
  try { return { 记住账号: localStorage.getItem('leonida.rememberAccount') === '1', 记住密码: localStorage.getItem('leonida.rememberPassword') === '1', 自动登录: localStorage.getItem('leonida.autoLogin') === '1' }; } catch { return { 记住账号: false, 记住密码: false, 自动登录: false }; }
}

export function 读取记住账号(): 记住账号 | null {
  try { return JSON.parse(localStorage.getItem('leonida.rememberedAccount') || 'null') as 记住账号 | null; } catch { return null; }
}

export function 保存账号选项(选项: 账号选项, 区号: string, 本地号: string): void {
  try {
    localStorage.setItem('leonida.rememberAccount', 选项.记住账号 ? '1' : '0');
    localStorage.setItem('leonida.rememberPassword', 选项.记住密码 ? '1' : '0');
    localStorage.setItem('leonida.autoLogin', 选项.自动登录 ? '1' : '0');
    if (选项.记住账号) localStorage.setItem('leonida.rememberedAccount', JSON.stringify({ 区号, 本地号 }));
    else localStorage.removeItem('leonida.rememberedAccount');
  } catch {}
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
