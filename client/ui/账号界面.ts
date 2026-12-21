import { 取文本, 当前语言 } from '../locales/index.js';
import { 接口地址 } from '../network/接口地址.js';
import { 保存登录凭据, 读取登录凭据, 清除登录凭据, 读取账号选项, 保存账号选项, 认证文案键, 提取登录令牌, 冷却剩余毫秒, 登录退避毫秒, 认证超时毫秒, 时区, 令牌已过期 } from './账号数据.js';
import { 订阅会话失效 } from './会话失效.js';
import { 安装视口高度 } from './视口高度.js';
import { 挂载认证卡片, 抹去认证层, 默认选项, type 认证服务, type 认证结果, type 人机挑战 as 卡片人机挑战, type 验证码用途 } from './认证卡片.js';
import { 挂载生日补录, 补录提交结论, 资料生日缺失, type 生日补录控制器 } from './生日补录.js';
import 用户协议中文 from './条款/用户协议.txt?raw';
import 隐私政策中文 from './条款/隐私政策.txt?raw';
import 用户协议英文 from './条款/用户协议.en.txt?raw';
import 隐私政策英文 from './条款/隐私政策.en.txt?raw';
import { 记录静默异常 } from '../../shared/domain/静默异常.js';

const 元素 = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T | null;
const 令牌 = () => 读取登录凭据()?.token || '';
let 世界: { 加载好友(): Promise<void>; 停止(): void; 启动(): void; 重连(): void } | null = null;
let 场景已就绪 = false;
let 玩家已就绪 = false;
let 已认证 = false;
let 连续登录失败 = 0;
let 退避到 = 0;
let 上次发码 = 0;
let 失效处理中 = false;
let 登录提示计时 = 0;
let 补录面板: 生日补录控制器 | null = null;
let 最近登录载荷: Record<string, unknown> | null = null;

function 登录载荷生日缺失(载荷: Record<string, unknown> | null): boolean {
  if (!载荷) return false;
  const 用户 = 载荷.用户;
  if (!用户 || typeof 用户 !== 'object') return false;
  return 资料生日缺失(用户);
}

async function 续期生日缺失(): Promise<boolean> {
  const 探测 = 请求(接口地址('认证/信息')).then(
    (数据) => (数据.ok ? 资料生日缺失(取响应(数据)) : false),
    (错误) => { 记录静默异常('账号', '生日探测失败', 错误, { 频控: 20 }); return null; }
  );
  const 超时 = new Promise<null>(决 => window.setTimeout(() => 决(null), 3000));
  const 结论 = await Promise.race([探测, 超时]);
  if (结论 === null) return false;
  return 结论;
}

async function 处理登录后(): Promise<void> {
  if (登录载荷生日缺失(最近登录载荷)) { 最近登录载荷 = null; 打开生日补录('登录'); return; }
  最近登录载荷 = null;
  if (await 续期生日缺失()) { 打开生日补录('登录'); return; }
  进入游戏();
}

function 打开生日补录(来源: '登录' | '游戏'): void {
  if (!补录面板) return;
  if (来源 === '登录') 冻结入口();
  补录面板.打开(() => {
    if (来源 === '登录') { 进入游戏(); return; }
    世界?.重连();
  });
}

function 启动世界(): void {
  if (世界) return;
  世界 = window.__leonidaWorld || null;
  世界?.启动();
}
function 显示加载(): void {
  元素('loading-overlay')?.classList.remove('hidden');
  document.body.classList.add('loading-game');
}
function 隐藏加载(): void {
  元素('loading-overlay')?.classList.add('hidden');
  document.body.classList.remove('loading-game');
}
function 隐藏认证层(): void {
  抹去认证层(元素<HTMLElement>('auth-screen'));
}
function 冻结入口(): void {
  const 屏 = 元素<HTMLElement>('entry-screen');
  if (!屏) return;
  屏.classList.add('冻结');
  屏.setAttribute('inert', '');
}
function 隐藏入口(): void {
  const 屏 = 元素<HTMLElement>('entry-screen');
  if (!屏) return;
  屏.classList.add('冻结', 'hidden');
  屏.setAttribute('inert', '');
}
function 解冻入口(): void {
  const 屏 = 元素<HTMLElement>('entry-screen');
  if (!屏) return;
  屏.classList.remove('hidden', '冻结');
  屏.removeAttribute('inert');
}
function 显示入口(): void {
  卡片?.关闭();
  解冻入口();
  隐藏认证层();
  隐藏加载();
}
function 预热认证层(): void {
  if (已认证) return;
  if (!元素('loading-overlay')?.classList.contains('hidden')) return;
  const 原 = 元素<HTMLElement>('auth-screen');
  if (!原 || !原.classList.contains('hidden')) return;
  const 克隆 = 原.cloneNode(true) as HTMLElement;
  原.removeAttribute('id');
  克隆.id = 'auth-screen';
  克隆.classList.remove('hidden');
  克隆.style.visibility = 'hidden';
  克隆.style.pointerEvents = 'none';
  克隆.setAttribute('aria-hidden', 'true');
  document.body.append(克隆);
  try {
    void 克隆.offsetHeight;
    void 克隆.offsetWidth;
  } finally {
    克隆.remove();
    原.id = 'auth-screen';
  }
}
function 安排预热认证层(): void {
  const 空闲 = (window as unknown as { requestIdleCallback?: (任务: () => void, 选项?: { timeout: number }) => number }).requestIdleCallback;
  if (typeof 空闲 === 'function') 空闲(预热认证层, { timeout: 2000 });
  else window.setTimeout(预热认证层, 1200);
}
function 打开账号(): void {
  冻结入口();
  卡片?.打开('登录', '入口');
}
function 建登录提示(): HTMLElement {
  const 提示 = document.createElement('div');
  提示.id = '登录提示';
  提示.className = '登录提示';
  提示.setAttribute('role', 'alert');
  提示.setAttribute('aria-live', 'assertive');
  提示.hidden = true;
  document.body.append(提示);
  return 提示;
}
function 显示登录提示(文案: string): void {
  const 提示 = 元素<HTMLElement>('登录提示') ?? 建登录提示();
  提示.textContent = 文案;
  提示.hidden = false;
  window.clearTimeout(登录提示计时);
  登录提示计时 = window.setTimeout(() => { 提示.hidden = true; }, 6000);
}
function 设置认证可见(visible: boolean): void {
  const 屏 = 元素('auth-screen');
  if (!屏) return;
  if (visible) 屏.classList.remove('hidden');
  else 隐藏认证层();
}
function 启动加载(): void {
  显示加载();
  if (场景已就绪) 完成加载();
}
function 完成加载(): void {
  if (!已认证 || !场景已就绪 || !玩家已就绪) return;
  隐藏加载();
  隐藏入口();
  设置认证可见(false);
  卡片?.关闭();
  启动世界();
}
function 进入游戏(): void {
  已认证 = true;
  window.dispatchEvent(new Event('leonida:settings-sync-start'));
  设置认证可见(false);
  卡片?.关闭();
  隐藏入口();
  window.dispatchEvent(new Event('leonida:authenticated'));
  启动加载();
}
async function 退出登录(): Promise<void> {
  if (!(await 清除登录凭据())) { window.dispatchEvent(new CustomEvent('leonida:登录清除失败')); return; }
  window.dispatchEvent(new Event('leonida:settings-sync-stop'));
  世界?.停止();
  世界 = null;
  已认证 = false;
  保存账号选项(默认选项(), '', '');
  连续登录失败 = 0;
  退避到 = 0;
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
  const data = await response.json().catch((错误) => { 记录静默异常('账号', '响应解析失败', 错误, { 频控: 20 }); return {}; }) as Record<string, unknown>;
  return { ...data, ok: response.ok, status: response.status };
}
function 错误文案(data: Record<string, unknown>, fallback: string): string {
  const 键 = 认证文案键(取响应(data));
  return 取文本(键 === '认证失败' ? fallback : 键);
}
function 请求错误文案(error: unknown): string {
  return error instanceof DOMException && error.name === 'TimeoutError' ? 取文本('网络超时') : 取文本('网络错误');
}
function 记录登录失败(): void {
  连续登录失败 += 1;
  const 退避 = 登录退避毫秒(连续登录失败);
  if (退避 > 0) 退避到 = Date.now() + 退避;
}
function 接收登录(data: Record<string, unknown>, 自动登录: boolean, 立即进入 = true): 认证结果 {
  const 凭据 = 提取登录令牌(取响应(data));
  if (!data.ok || !凭据) return { 成功: false, 文案: 错误文案(data, '认证失败') };
  最近登录载荷 = 取响应(data);
  保存登录凭据(凭据, 自动登录);
  连续登录失败 = 0;
  退避到 = 0;
  if (立即进入) 进入游戏();
  return { 成功: true, 文案: '' };
}

const 服务: 认证服务 = {
  async 登录(手机号: string, 密码: string): Promise<认证结果> {
    const 现在 = Date.now();
    if (现在 < 退避到) return { 成功: false, 文案: 取文本('登录过于频繁').replace('{秒}', String(Math.ceil((退避到 - 现在) / 1000))) };
    try {
      const 数据 = await 请求(接口地址('认证/登录'), { shouJiHao: 手机号, miMa: 密码 });
      const 凭据 = 提取登录令牌(取响应(数据));
      if (!数据.ok || !凭据) { 记录登录失败(); return { 成功: false, 文案: 错误文案(数据, '认证失败') }; }
      最近登录载荷 = 取响应(数据);
      保存登录凭据(凭据, 读取账号选项().自动登录);
      连续登录失败 = 0;
      退避到 = 0;
      return { 成功: true, 文案: '' };
    } catch (error) {
      记录登录失败();
      return { 成功: false, 文案: 请求错误文案(error) };
    }
  },
  async 注册(载荷): Promise<认证结果> {
    try {
      const 数据 = await 请求(接口地址('认证/注册'), { shouJiHao: 载荷.手机号, yanZhengMa: 载荷.验证码, yongHuMing: 载荷.用户名, miMa: 载荷.密码, tongYiXieYi: true, chuShengRiQi: 载荷.出生日期, jingWai: 载荷.境外, shiQu: 时区() });
      const 凭据 = 提取登录令牌(取响应(数据));
      if (!数据.ok || !凭据) return { 成功: false, 文案: 错误文案(数据, '认证失败') };
      return 接收登录(数据, 读取账号选项().自动登录, false);
    } catch (error) {
      return { 成功: false, 文案: 请求错误文案(error) };
    }
  },
  async 发送验证码(手机号: string, 用途: 验证码用途, 人机): Promise<认证结果> {
    const 剩余 = 冷却剩余毫秒(上次发码, Date.now());
    if (剩余 > 0) return { 成功: false, 文案: 取文本('验证码重发').replace('{秒}', String(Math.ceil(剩余 / 1000))) };
    try {
      const 数据 = await 请求(接口地址('认证/发送码'), { shouJiHao: 手机号, yongTu: 用途, ...(人机 ? { renJiPiaoJu: 人机.票据, renJiDaAn: 人机.答案 } : {}) });
      if (数据.ok) { 上次发码 = Date.now(); return { 成功: true, 文案: 取文本('验证码已发送') }; }
      if (认证文案键(取响应(数据)) === '操作频繁') 上次发码 = Date.now();
      return { 成功: false, 文案: 错误文案(数据, '验证码发送失败') };
    } catch (error) {
      return { 成功: false, 文案: 请求错误文案(error) };
    }
  },
  async 重置密码(载荷): Promise<认证结果> {
    try {
      const 数据 = await 请求(接口地址('认证/重置密码'), { shouJiHao: 载荷.手机号, yanZhengMa: 载荷.验证码, xinMiMa: 载荷.新密码, queRenXinMiMa: 载荷.确认密码 });
      if (数据.ok) return { 成功: true, 文案: 取文本('密码已重置') };
      return { 成功: false, 文案: 错误文案(数据, '密码重置失败') };
    } catch (error) {
      return { 成功: false, 文案: 请求错误文案(error) };
    }
  },
  async 人机挑战(用途: 验证码用途): Promise<卡片人机挑战 | null> {
    try {
      const 数据 = await 请求(`${接口地址('认证/人机挑战')}?yongTu=${encodeURIComponent(用途)}`);
      if (!数据.ok) return null;
      const 内容 = 取响应(数据);
      const 票据 = 内容.id;
      const 图形 = 内容.svg;
      if (typeof 票据 !== 'string' || typeof 图形 !== 'string' || 票据.length === 0 || 图形.length === 0) return null;
      const 秒 = Number(内容.guoQiMiao);
      return { 票据, 图形, 有效期秒: Number.isFinite(秒) && 秒 > 0 ? Math.floor(秒) : 120 };
    } catch {
      return null;
    }
  }
};

let 卡片: ReturnType<typeof 挂载认证卡片> | null = null;

async function 恢复会话(): Promise<void> {
  const 凭据 = 读取登录凭据();
  if (!凭据) { 显示入口(); return; }
  if (!凭据.refreshToken && !凭据.refreshTokenId) {
    if (令牌已过期(凭据.token)) { 清除登录凭据(); 显示入口(); return; }
    进入游戏();
    return;
  }
  try {
    const data = await 请求(接口地址('认证/刷新'), { refreshToken: 凭据.refreshTokenId || 凭据.refreshToken });
    if (data.ok && 接收登录(data, true, false).成功) { await 处理登录后(); return; }
  } catch (错误) { 记录静默异常('账号', '刷新鉴权失败', 错误, { 频控: 1 }); }
  已认证 = false;
  清除登录凭据();
  显示入口();
}

function 填充条款链接(): void {
  const 条款 = 元素('rz-reg-terms');
  const 隐私 = 元素('rz-reg-privacy');
  if (条款) 条款.textContent = 取文本('认证.用户协议');
  if (隐私) 隐私.textContent = 取文本('认证.隐私政策');
}

export function 初始化界面(): void {
  安装视口高度();
  卡片 = 挂载认证卡片(服务, {
    关闭: (来源) => {
      if (来源 === '游戏' && 已认证) {
        隐藏认证层();
        元素('pause-panel')?.classList.remove('hidden');
        window.dispatchEvent(new CustomEvent('leonida:pause-shown', { detail: true }));
        const 焦点 = document.querySelector<HTMLElement>('#pause-panel [role="tab"][aria-selected="true"]') ?? 元素<HTMLElement>('pause-close');
        焦点?.focus({ preventScroll: true });
        return;
      }
      显示入口();
    },
    登录成功: () => { void 处理登录后(); }
  }, {
    get 用户协议(): string { return 当前语言() === 'en-US' ? 用户协议英文 : 用户协议中文; },
    get 隐私政策(): string { return 当前语言() === 'en-US' ? 隐私政策英文 : 隐私政策中文; }
  });
  卡片.绑定();
  填充条款链接();
  补录面板 = 挂载生日补录({
    async 提交(生日: string) {
      try {
        const 数据 = await 请求(接口地址('认证/生日'), { chuShengRiQi: 生日 });
        const 结论 = 补录提交结论(typeof 数据.status === 'number' ? 数据.status : null, 取响应(数据).code);
        if (结论 === '失败') return { 成功: false, 文案: 错误文案(数据, '认证.生日补录失败') };
        return { 成功: true, 文案: '' };
      } catch (错误) {
        return { 成功: false, 文案: 请求错误文案(错误) };
      }
    }
  });
  window.addEventListener('leonida:生日补录', () => 打开生日补录('游戏'));
  window.addEventListener('leonida:世界拒绝', 事件 => {
    const 键 = String((事件 as CustomEvent).detail ?? '');
    if (键) 显示登录提示(取文本(键));
  });
  安排预热认证层();
  元素('entry-wechat')?.addEventListener('click', 打开账号);
  元素('entry-qq')?.addEventListener('click', 打开账号);
  元素('logout-button')?.addEventListener('click', 退出登录);
  元素('pause-resume')?.addEventListener('click', () => window.dispatchEvent(new CustomEvent('leonida:pause-request', { detail: false })));
  元素('pause-logout')?.addEventListener('click', 退出登录);
  window.addEventListener('leonida:authenticated', 启动世界);
  订阅会话失效(() => {
    if (失效处理中 || (!已认证 && !读取登录凭据())) return;
    失效处理中 = true;
    try { 退出登录(); } finally { 失效处理中 = false; }
  });
  window.addEventListener('leonida:world-ready', () => { 场景已就绪 = true; 完成加载(); });
  window.addEventListener('leonida:player-ready', () => { 玩家已就绪 = true; 完成加载(); });
  window.addEventListener('leonida:world-failed', () => { 场景已就绪 = false; 隐藏加载(); 已认证 = false; 显示入口(); });
  window.addEventListener('leonida:auth-open', 事件 => {
    const 模式 = (事件 as CustomEvent).detail === '找回' ? '找回' : '登录';
    document.getElementById('pause-panel')?.classList.add('hidden');
    冻结入口();
    卡片?.打开(模式, '游戏');
  });
  const 监听清除失败 = (): void => 显示登录提示(取文本('认证.登录清除失败'));
  window.addEventListener('leonida:登录清除失败', 监听清除失败);
  window.addEventListener('leonida:登录清除成功', () => {
    const 提示 = 元素<HTMLElement>('登录提示');
    if (提示) 提示.hidden = true;
  });
  元素('pause-friends')?.addEventListener('click', () => {
    元素('pause-panel')?.classList.add('hidden');
    元素('social-panel')?.classList.remove('hidden');
    window.dispatchEvent(new Event('leonida:map-open'));
    void 世界?.加载好友();
  });
  if (!令牌()) 显示入口();
  else void 恢复会话();
}
