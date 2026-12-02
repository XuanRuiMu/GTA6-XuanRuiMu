import { 取文本 } from '../locales/index.js';
import { 区号列表, 国际手机号, 时区, 保存登录凭据, 读取登录凭据, 清除登录凭据, 读取账号选项, 读取记住账号, 保存账号选项, 应用选项联动, 认证文案键, 提取登录令牌, 冷却剩余毫秒, 登录退避毫秒, 认证超时毫秒 } from './账号数据.js';

const 元素 = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T | null;
const 令牌 = () => 读取登录凭据()?.token || '';
let 世界: { 加载好友(): Promise<void>; 停止(): void; 启动(): void } | null = null;
let 场景已就绪 = false;
let 玩家已就绪 = false;
let 已认证 = false;
let 正在登录 = false;
let 账号选项 = 读取账号选项();
let 连续登录失败 = 0;
let 退避到 = 0;
const 发送时间 = new Map<string, number>();

function 启动世界(): void {
  if (世界) return;
  世界 = window.__leonidaWorld || null;
  世界?.启动();
}
function 保存记住设置(): void {
  保存账号选项(账号选项, 元素<HTMLSelectElement>('login-country')?.value || '86', 元素<HTMLInputElement>('login-phone')?.value.replace(/\D/g, '') || '');
}
function 显示加载(): void {
  元素('loading-overlay')?.classList.remove('hidden');
  document.body.classList.add('loading-game');
}
function 隐藏加载(): void {
  元素('loading-overlay')?.classList.add('hidden');
  document.body.classList.remove('loading-game');
}
function 显示入口(): void {
  元素('entry-screen')?.classList.remove('hidden');
  元素('auth-screen')?.classList.add('hidden');
  隐藏加载();
}
function 打开账号(): void {
  元素('entry-screen')?.classList.add('hidden');
  元素('auth-screen')?.classList.remove('hidden');
  切换('login');
}
function 消息(value: string): void { const target = 元素('auth-message'); if (target) target.textContent = value; }
function 设置认证可见(visible: boolean): void { 元素('auth-screen')?.classList.toggle('hidden', !visible); }
function 启动加载(): void {
  显示加载();
  if (场景已就绪) 完成加载();
}
function 完成加载(): void {
  if (!已认证 || !场景已就绪 || !玩家已就绪) return;
  隐藏加载();
  元素('entry-screen')?.classList.add('hidden');
  设置认证可见(false);
  启动世界();
}
function 进入游戏(): void {
  已认证 = true;
  window.dispatchEvent(new Event('leonida:authenticated'));
  启动加载();
}
function 退出登录(): void {
  世界?.停止();
  世界 = null;
  已认证 = false;
  清除登录凭据();
  账号选项 = { 记住账号: false, 记住密码: false, 自动登录: false };
  连续登录失败 = 0;
  退避到 = 0;
  保存记住设置();
  元素('pause-panel')?.classList.add('hidden');
  元素('social-panel')?.classList.add('hidden');
  window.dispatchEvent(new Event('leonida:map-close'));
  window.dispatchEvent(new CustomEvent('leonida:pause-request', { detail: false }));
  显示入口();
}

function 取响应(data: Record<string, unknown>): Record<string, unknown> {
  return data.shu_ju && typeof data.shu_ju === 'object' ? data.shu_ju as Record<string, unknown> : data;
}
async function 请求(url: string, body?: unknown): Promise<Record<string, unknown>> {
  const response = await fetch(url, { method: body === undefined ? 'GET' : 'POST', headers: { ...(body === undefined ? {} : { 'content-type': 'application/json' }), ...(令牌() ? { authorization: `Bearer ${令牌()}` } : {}) }, ...(body === undefined ? {} : { body: JSON.stringify(body) }), signal: AbortSignal.timeout(认证超时毫秒) });
  const data = await response.json().catch(() => ({})) as Record<string, unknown>;
  return { ...data, ok: response.ok, status: response.status };
}
function 消息提示(data: Record<string, unknown>, fallback: string): void {
  const 键 = 认证文案键(取响应(data));
  消息(取文本(键 === '认证失败' ? fallback : 键));
}
function 请求错误文案(error: unknown): string {
  return error instanceof DOMException && error.name === 'TimeoutError' ? 取文本('网络超时') : 取文本('网络错误');
}
function 接收登录(data: Record<string, unknown>): boolean {
  const 数据 = 取响应(data);
  const 凭据 = 提取登录令牌(数据);
  if (!data.ok || !凭据) { 消息提示(data, '认证失败'); return false; }
  保存记住设置();
  保存登录凭据(凭据, 账号选项.自动登录);
  连续登录失败 = 0;
  退避到 = 0;
  进入游戏();
  return true;
}
async function 登录(phone: string, password: string): Promise<boolean> {
  try { return 接收登录(await 请求('/api/认证/登录', { shouJiHao: phone, miMa: password })); } catch (error) { 消息(请求错误文案(error)); return false; }
}
async function 注册(input: Record<string, unknown>): Promise<boolean> {
  try { return 接收登录(await 请求('/api/认证/注册', input)); } catch { 消息(取文本('网络错误')); return false; }
}
function 手机号(prefix: string): string {
  return 国际手机号(元素<HTMLSelectElement>(`${prefix}-country`)?.value || '86', 元素<HTMLInputElement>(`${prefix}-phone`)?.value || '');
}
async function 发送验证码(prefix: string, yongTu: string): Promise<void> {
  const 剩余 = 冷却剩余毫秒(发送时间.get(yongTu) ?? 0, Date.now());
  if (剩余 > 0) { 消息(取文本('验证码重发').replace('{秒}', String(Math.ceil(剩余 / 1000)))); return; }
  const phone = 手机号(prefix);
  if (!phone) { 消息(取文本('手机号格式错误')); return; }
  try {
    const data = await 请求('/api/认证/发送码', { shouJiHao: phone, yongTu });
    if (data.ok) { 发送时间.set(yongTu, Date.now()); 消息(取文本('验证码已发送')); }
    else {
      if (认证文案键(取响应(data)) === '操作频繁') 发送时间.set(yongTu, Date.now());
      消息提示(data, '验证码发送失败');
    }
  } catch (error) { 消息(请求错误文案(error)); }
}
async function 恢复会话(): Promise<void> {
  const 凭据 = 读取登录凭据();
  if (!凭据) { 显示入口(); return; }
  if (账号选项.自动登录) {
    已认证 = true;
    window.dispatchEvent(new Event('leonida:authenticated'));
    启动加载();
    if (!凭据.refreshToken && !凭据.refreshTokenId) return;
    try {
      const data = await 请求('/api/认证/刷新', { refreshToken: 凭据.refreshTokenId || 凭据.refreshToken });
      if (data.ok) { 接收登录(data); return; }
    } catch {}
    已认证 = false;
    清除登录凭据();
    显示入口();
    return;
  }
  已认证 = true;
  window.dispatchEvent(new Event('leonida:authenticated'));
  启动加载();
}

function 切换(tab: 'login' | 'register' | 'reset'): void {
  for (const id of ['login', 'register'] as const) 元素(`${id}-tab`)?.classList.toggle('active', id === tab);
  for (const id of ['login', 'register', 'reset'] as const) 元素(`${id}-form`)?.classList.toggle('hidden', id !== tab);
  消息('');
}
function 更新选项(改动: keyof typeof 账号选项, checked: boolean): void {
  账号选项 = 应用选项联动(账号选项, 改动, checked);
  元素<HTMLInputElement>('remember-account')!.checked = 账号选项.记住账号;
  元素<HTMLInputElement>('remember-password')!.checked = 账号选项.记住密码;
  元素<HTMLInputElement>('auto-login')!.checked = 账号选项.自动登录;
  保存记住设置();
}
function 填充区号(): void {
  for (const prefix of ['login', 'register', 'reset']) {
    const select = 元素<HTMLSelectElement>(`${prefix}-country`);
    if (!select) continue;
    select.replaceChildren(...区号列表.map(item => { const option = document.createElement('option'); option.value = item.区号; option.textContent = item.名称; return option; }));
    select.value = '86';
  }
  const 记住 = 读取记住账号();
  if (记住 && 账号选项.记住账号) {
    元素<HTMLSelectElement>('login-country')!.value = 记住.区号;
    元素<HTMLInputElement>('login-phone')!.value = 记住.本地号;
  }
  元素<HTMLInputElement>('remember-account')!.checked = 账号选项.记住账号;
  元素<HTMLInputElement>('remember-password')!.checked = 账号选项.记住密码;
  元素<HTMLInputElement>('auto-login')!.checked = 账号选项.自动登录;
}

export function 初始化界面(): void {
  填充区号();
  for (const [id, key] of [['login-tab', '登录'], ['register-tab', '注册'], ['logout-button', '退出']] as const) { const target = 元素(id); if (target) target.textContent = 取文本(key); }
  元素('entry-wechat')?.addEventListener('click', 打开账号);
  元素('entry-qq')?.addEventListener('click', 打开账号);
  元素('auth-back')?.addEventListener('click', 显示入口);
  元素('login-tab')?.addEventListener('click', () => 切换('login'));
  元素('register-tab')?.addEventListener('click', () => 切换('register'));
  元素('forgot-password')?.addEventListener('click', () => 切换('reset'));
  元素<HTMLFormElement>('login-form')?.addEventListener('submit', async event => {
    event.preventDefault();
    if (正在登录) return;
    const 现在 = Date.now();
    if (现在 < 退避到) { 消息(取文本('登录过于频繁').replace('{秒}', String(Math.ceil((退避到 - 现在) / 1000)))); return; }
    const phone = 手机号('login');
    if (!phone) { 消息(取文本('手机号格式错误')); return; }
    const selected = document.querySelector<HTMLButtonElement>('.character-select button.active');
    localStorage.setItem('leonida.character', selected?.id === 'character-jason' ? 'jason' : 'lucia');
    正在登录 = true;
    const submit = 元素<HTMLButtonElement>('login-submit');
    if (submit) { submit.disabled = true; submit.textContent = 取文本('登录中'); }
    const 成功 = await 登录(phone, 元素<HTMLInputElement>('login-password')?.value || '');
    正在登录 = false;
    if (成功) { 连续登录失败 = 0; 退避到 = 0; }
    连续登录失败 = 成功 ? 0 : 连续登录失败 + 1;
    const 退避 = 成功 ? 0 : 登录退避毫秒(连续登录失败);
    if (submit) {
      submit.disabled = 退避 > 0;
      submit.textContent = 退避 > 0 ? 取文本('登录过于频繁').replace('{秒}', String(Math.ceil(退避 / 1000))) : 取文本('进入');
    }
    if (退避 > 0) {
      退避到 = Date.now() + 退避;
      window.setTimeout(() => {
        if (submit && !正在登录) { submit.disabled = false; submit.textContent = 取文本('进入'); }
        退避到 = 0;
      }, 退避);
    }
  });
  document.querySelectorAll<HTMLButtonElement>('.character-select button').forEach(button => button.addEventListener('click', () => {
    document.querySelectorAll('.character-select button').forEach(item => item.classList.toggle('active', item === button));
    localStorage.setItem('leonida.character', button.id === 'character-jason' ? 'jason' : 'lucia');
  }));
  for (const [id, key] of [['remember-account', '记住账号'], ['remember-password', '记住密码'], ['auto-login', '自动登录']] as const) 元素<HTMLInputElement>(id)?.addEventListener('change', event => 更新选项(key, (event.target as HTMLInputElement).checked));
  元素('send-code')?.addEventListener('click', () => void 发送验证码('register', 'zhuCe'));
  元素('reset-send-code')?.addEventListener('click', () => void 发送验证码('reset', 'chongZhiMiMa'));
  元素<HTMLFormElement>('register-form')?.addEventListener('submit', async event => {
    event.preventDefault();
    const phone = 手机号('register');
    if (!phone) { 消息(取文本('手机号格式错误')); return; }
    const jingWai = 元素<HTMLInputElement>('register-overseas')?.checked === true;
    await 注册({ shouJiHao: phone, yanZhengMa: 元素<HTMLInputElement>('register-code')?.value || '', yongHuMing: 元素<HTMLInputElement>('register-name')?.value.trim() || '', miMa: 元素<HTMLInputElement>('register-password')?.value || '', tongYiXieYi: 元素<HTMLInputElement>('register-consent')?.checked === true, chuShengRiQi: 元素<HTMLInputElement>('register-birth')?.value || '', jingWai, shiQu: 时区() });
  });
  元素<HTMLFormElement>('reset-form')?.addEventListener('submit', async event => {
    event.preventDefault();
    const phone = 手机号('reset');
    if (!phone) { 消息(取文本('手机号格式错误')); return; }
    try {
      const data = await 请求('/api/认证/重置密码', { shouJiHao: phone, yanZhengMa: 元素<HTMLInputElement>('reset-code')?.value || '', xinMiMa: 元素<HTMLInputElement>('reset-password')?.value || '', queRenXinMiMa: 元素<HTMLInputElement>('reset-confirm')?.value || '' });
      if (data.ok) { 消息(取文本('密码已重置')); 切换('login'); } else 消息提示(data, '密码重置失败');
    } catch (error) { 消息(请求错误文案(error)); }
  });
  元素('logout-button')?.addEventListener('click', 退出登录);
  元素('pause-resume')?.addEventListener('click', () => window.dispatchEvent(new CustomEvent('leonida:pause-request', { detail: false })));
  元素('pause-logout')?.addEventListener('click', 退出登录);
  window.addEventListener('leonida:authenticated', 启动世界);
  window.addEventListener('leonida:world-ready', () => { 场景已就绪 = true; 完成加载(); });
  window.addEventListener('leonida:player-ready', () => { 玩家已就绪 = true; 完成加载(); });
  window.addEventListener('leonida:world-failed', () => { 场景已就绪 = false; 隐藏加载(); 已认证 = false; 显示入口(); });
  元素('pause-friends')?.addEventListener('click', () => {
    元素('pause-panel')?.classList.add('hidden');
    元素('social-panel')?.classList.remove('hidden');
    window.dispatchEvent(new Event('leonida:map-open'));
    void 世界?.加载好友();
  });
  if (!令牌()) 显示入口();
  else void 恢复会话();
}
