import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { 文本 as 中文 } from '../../client/locales/zh-CN.js';
import { 文本 as 英文 } from '../../client/locales/en-US.js';

class 假存储 {
  private readonly 数据 = new Map<string, string>();
  getItem(键: string): string | null { return this.数据.get(键) ?? null; }
  setItem(键: string, 值: string): void { this.数据.set(键, String(值)); }
  removeItem(键: string): void { this.数据.delete(键); }
  键集(): string[] { return [...this.数据.keys()]; }
  值集(): string[] { return [...this.数据.values()]; }
}

const 本地存储 = new 假存储();
const 会话存储 = new 假存储();
Object.defineProperty(globalThis, 'localStorage', { value: 本地存储, configurable: true, writable: true });
Object.defineProperty(globalThis, 'sessionStorage', { value: 会话存储, configurable: true, writable: true });

const 账号 = await import('../../client/ui/账号数据.js');
const 项目根 = fileURLToPath(new URL('../../', import.meta.url));
const 中文表: Record<string, string> = 中文;
const 英文表: Record<string, string> = 英文;

test('账号错误提示_只映射白名单不回声服务端文本', () => {
  assert.equal(账号.认证文案键({ code: 'INVALID_CREDENTIALS' }), '账号或密码错误');
  assert.equal(账号.认证文案键({ code: 'RATE_LIMITED' }), '操作频繁');
  assert.equal(账号.认证文案键({ code: 'AUTH_UPSTREAM_UNAVAILABLE' }), '网络错误');
  assert.equal(账号.认证文案键({ code: 'DEPENDENCY_UNAVAILABLE' }), '网络错误');
  assert.equal(账号.认证文案键({ code: 'CAPTCHA_EXPIRED' }), '验证码已失效');
  assert.equal(账号.认证文案键({ code: 'CODE_INVALID' }), '验证码错误');
  assert.equal(账号.认证文案键({ code: 'CONSENT_REQUIRED' }), '需要同意条款');
  assert.equal(账号.认证文案键({ messageKey: 'NETWORK_TIMEOUT' }), '网络超时');
  assert.equal(账号.认证文案键({ code: 'SOMETHING_NEW', messageKey: '认证失败' }), '认证失败');
  assert.equal(账号.认证文案键({ code: 'X', messageKey: '密码 abc12345 手机 13800138000' }), '认证失败');
  assert.equal(账号.认证文案键({ code: 'A'.repeat(200) }), '认证失败');
  assert.equal(账号.认证文案键(null), '认证失败');
  for (const 键 of ['账号或密码错误', '操作频繁', '网络错误', '网络超时', '认证失败', '验证码已失效', '验证码错误', '需要同意条款']) {
    assert.notEqual(中文表[键], undefined, `缺少中文：${键}`);
    assert.notEqual(英文表[键], undefined, `缺少英文：${键}`);
  }
});

test('登录令牌_拒绝空白控制字符与超长载荷', () => {
  const 凭据 = 账号.提取登录令牌({ token: 'abc.def.ghi', 刷新令牌ID: 'refresh-1' });
  assert.deepEqual(凭据, { token: 'abc.def.ghi', refreshToken: undefined, refreshTokenId: 'refresh-1' });
  assert.equal(账号.提取登录令牌({ 令牌: 'legacy-token' })?.token, 'legacy-token');
  assert.equal(账号.提取登录令牌({ token: '' }), null);
  assert.equal(账号.提取登录令牌({ token: 'has space' }), null);
  assert.equal(账号.提取登录令牌({ token: 'line\nbreak' }), null);
  assert.equal(账号.提取登录令牌({ token: 'a'.repeat(4097) }), null);
  assert.equal(账号.提取登录令牌({ token: 12345 }), null);
  assert.equal(账号.提取登录令牌(null), null);
});

test('限流_验证码冷却与登录退避按窗口收敛', () => {
  const 现在 = 5_000_000;
  assert.equal(账号.冷却剩余毫秒(0, 现在), 0);
  assert.equal(账号.冷却剩余毫秒(现在 - 1000, 现在), 59000);
  assert.equal(账号.冷却剩余毫秒(现在 - 59999, 现在), 1000);
  assert.equal(账号.冷却剩余毫秒(现在 - 60000, 现在), 0);
  assert.equal(账号.冷却剩余毫秒(Number.NaN, 现在), 0);
  assert.equal(账号.冷却剩余毫秒(现在, Number.NaN), 0);
  assert.equal(账号.登录退避毫秒(0), 0);
  assert.equal(账号.登录退避毫秒(1), 0);
  assert.equal(账号.登录退避毫秒(2), 1000);
  assert.equal(账号.登录退避毫秒(3), 2000);
  assert.equal(账号.登录退避毫秒(4), 4000);
  assert.equal(账号.登录退避毫秒(99), 30000);
  assert.equal(账号.登录退避毫秒(1.5), 0);
  assert.equal(账号.认证超时毫秒, 12000);
  assert.equal(账号.验证码冷却毫秒, 60000);
  for (const 键 of ['验证码重发', '登录过于频繁']) {
    assert.ok(中文表[键].includes('{秒}'));
    assert.ok(英文表[键].includes('{秒}'));
  }
});

test('弱网与退出_凭据只落令牌且按自动登录分流存储', () => {
  本地存储.removeItem('leonida.token');
  会话存储.removeItem('leonida.token');
  账号.保存登录凭据({ token: 'session-token' }, false);
  assert.equal(会话存储.getItem('leonida.token'), 'session-token');
  assert.equal(本地存储.getItem('leonida.token'), null);
  assert.equal(账号.读取登录凭据()?.token, 'session-token');
  账号.保存登录凭据({ token: 'local-token', refreshTokenId: 'r-1' }, true);
  assert.equal(本地存储.getItem('leonida.token'), 'local-token');
  assert.equal(本地存储.getItem('leonida.refreshTokenId'), 'r-1');
  assert.equal(会话存储.getItem('leonida.token'), null);
  assert.equal(账号.读取登录凭据()?.token, 'local-token');
  账号.清除登录凭据();
  assert.equal(账号.读取登录凭据(), null);
  assert.deepEqual(本地存储.键集(), []);
  assert.deepEqual(会话存储.键集(), []);
  for (const 值 of [...本地存储.值集(), ...会话存储.值集()]) assert.ok(!值.includes('password'));
});

test('账号选项_勾选联动保持弱依赖关系', () => {
  const 初始 = { 记住账号: false, 记住密码: false, 自动登录: false };
  assert.deepEqual(账号.应用选项联动(初始, '记住账号', true), { 记住账号: true, 记住密码: false, 自动登录: false });
  assert.deepEqual(账号.应用选项联动({ 记住账号: true, 记住密码: true, 自动登录: false }, '记住账号', false), { 记住账号: false, 记住密码: false, 自动登录: false });
  assert.deepEqual(账号.应用选项联动(初始, '记住密码', true), { 记住账号: true, 记住密码: true, 自动登录: false });
  assert.deepEqual(账号.应用选项联动(初始, '自动登录', true), { 记住账号: true, 记住密码: true, 自动登录: true });
});

test('账号界面源码_使用白名单文案超时与退避且不硬编码提示', () => {
  const 源码 = readFileSync(`${项目根}client/ui/账号界面.ts`, 'utf8');
  assert.ok(源码.includes('认证文案键'));
  assert.ok(源码.includes('提取登录令牌'));
  assert.ok(源码.includes('冷却剩余毫秒'));
  assert.ok(源码.includes('登录退避毫秒'));
  assert.ok(源码.includes('AbortSignal.timeout(认证超时毫秒)'));
  assert.ok(源码.includes('请求错误文案'));
  assert.ok(源码.includes('验证码重发'));
  assert.ok(源码.includes('登录过于频繁'));
  assert.ok(!源码.includes('文案[key]'));
  assert.ok(!源码.includes('console.log'));
  const 数据源码 = readFileSync(`${项目根}client/ui/账号数据.ts`, 'utf8');
  assert.ok(数据源码.includes('认证错误键'));
  assert.ok(!数据源码.includes('miMa'));
});

test('网页端_记住账号密码与自动登录只存本地_换设备不同步', () => {
  try {
    账号.保存账号选项({ 记住账号: true, 记住密码: true, 自动登录: true }, '86', '13800138000');
    assert.equal(本地存储.getItem('leonida.rememberAccount'), '1');
    assert.equal(本地存储.getItem('leonida.rememberPassword'), '1');
    assert.equal(本地存储.getItem('leonida.autoLogin'), '1');
    assert.deepEqual(JSON.parse(本地存储.getItem('leonida.rememberedAccount') || 'null'), { 区号: '86', 本地号: '13800138000' });
    assert.deepEqual(账号.读取账号选项(), { 记住账号: true, 记住密码: true, 自动登录: true });
    assert.deepEqual(账号.读取记住账号(), { 区号: '86', 本地号: '13800138000' });
    assert.equal(会话存储.getItem('leonida.rememberAccount'), null);
    assert.equal(会话存储.getItem('leonida.rememberedAccount'), null);
    for (const 值 of [...本地存储.值集(), ...会话存储.值集()]) assert.ok(!值.includes('password'));
  } finally {
    for (const 键 of ['leonida.rememberAccount', 'leonida.rememberPassword', 'leonida.autoLogin', 'leonida.rememberedAccount']) 本地存储.removeItem(键);
  }
});
