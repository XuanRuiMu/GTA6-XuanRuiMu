import { 取文本 } from '../locales/index.js';
import { 动效开启 } from './动效偏好.js';
import { 大陆区号, 区号列表, 区号最长字符, 国际手机号, 本地数字, 归一本号码, 应用选项联动, 保存账号选项, 读取记住账号, 验证码冷却毫秒, type 账号选项 } from './账号数据.js';

export type 认证模式 = '登录' | '注册' | '非大陆' | '找回';
export type 验证码用途 = 'zhuCe' | 'chongZhiMiMa';
export type 认证结果 = { 成功: boolean; 文案: string };
export type 人机挑战 = { 票据: string; 图形: string; 有效期秒: number };
export type 人机答案 = { 票据: string; 答案: string };
export type 注册载荷 = { 手机号: string; 验证码: string; 用户名: string; 密码: string; 出生日期: string; 境外: boolean };
export type 重置载荷 = { 手机号: string; 验证码: string; 新密码: string; 确认密码: string };
export type 认证服务 = {
  登录(手机号: string, 密码: string): Promise<认证结果>;
  注册(载荷: 注册载荷): Promise<认证结果>;
  发送验证码(手机号: string, 用途: 验证码用途, 人机?: 人机答案): Promise<认证结果>;
  重置密码(载荷: 重置载荷): Promise<认证结果>;
  人机挑战(用途: 验证码用途): Promise<人机挑战 | null>;
};
export type 认证卡片选项 = { 关闭(): void; 登录成功(): void };
export type 认证卡片控制器 = { 绑定(): void; 打开(模式?: 认证模式): void; 关闭(): void; 当前模式(): 认证模式 };

export const 最小注册年龄 = 18;
const 进场毫秒 = 300;
const 退场毫秒 = 220;
const 切卡毫秒 = 450;
const 进场位移 = 10;
const 退场位移 = 80;
const 退场缩放 = 0.95;
const 标准曲线 = 'cubic-bezier(0.4, 0, 0.2, 1)';

function 等动画(动画: Animation | null): Promise<void> {
  if (!动画) return Promise.resolve();
  return 动画.finished.then(() => undefined, () => undefined);
}

export const 人机答案长度 = 4;
export const 用户名字符上限 = 30;
export const 验证码位数 = 6;

const 用户名禁用字符 = /[!@#$%^&*()+=[\]{}|\\:;"'<>?/~`]/;
const 人机答案格式 = /^[ABCDEFGHJKLMNPQRSTUVWXYZ23456789]{4}$/;

export function 用户名合法(值: string): boolean {
  const 清理后 = String(值 ?? '').trim();
  return 清理后.length >= 1 && 清理后.length <= 用户名字符上限 && !用户名禁用字符.test(清理后);
}

export function 验证码合法(值: string): boolean {
  return new RegExp(`^\\d{${验证码位数}}$`).test(String(值 ?? ''));
}

export function 人机答案合法(值: string): boolean {
  return 人机答案格式.test(String(值 ?? '').trim().toUpperCase());
}

export function 浮动标签上浮(值: string, 聚焦: boolean): boolean {
  return String(值 ?? '').length > 0 || 聚焦;
}

export function 可发码(本地号: string, 剩余秒: number, 发送中: boolean): boolean {
  return 号码位数合理(本地号) && 剩余秒 <= 0 && !发送中;
}

export function 号码位数合理(本地号: string): boolean {
  const 位数 = 本地数字(本地号).length;
  return 位数 >= 4 && 位数 <= 15;
}

export function 生日已填(生日: string): boolean {
  return /^\d{4}-\d{2}-\d{2}$/.test(String(生日 ?? ''));
}

export function 可提交登录结构(本地号: string, 密码: string): boolean {
  return 号码位数合理(本地号) && 密码.length > 0;
}

export function 可提交大陆结构(本地号: string, 验证码: string, 用户名: string, 密码: string, 生日: string): boolean {
  return 号码位数合理(本地号) && 验证码.length > 0 && 用户名.trim().length > 0 && 密码.length > 0 && 生日已填(生日);
}

export function 可提交境外结构(本地号: string, 用户名: string, 密码: string, 生日: string): boolean {
  return 号码位数合理(本地号) && 用户名.trim().length > 0 && 密码.length > 0 && 生日已填(生日);
}

export function 可重置(本地号: string, 验证码: string, 密码: string): boolean {
  return 号码位数合理(本地号) && 验证码.length > 0 && 密码.length > 0;
}

const 模式次序: readonly 认证模式[] = ['登录', '注册', '非大陆', '找回'];

export function 切换方向(从: 认证模式, 到: 认证模式): '左' | '右' {
  return 模式次序.indexOf(到) >= 模式次序.indexOf(从) ? '左' : '右';
}

export function 密码类型(当前: string): 'text' | 'password' {
  return 当前 === 'password' ? 'text' : 'password';
}

export function 提示类(种类: '错误' | '提示' | '无'): string[] {
  if (种类 === '提示') return ['显', '成'];
  if (种类 === '错误') return ['显'];
  return [];
}

export function 倒计时文本(剩余秒: number, 发送中: boolean): string {
  if (发送中) return 取文本('认证.发送中');
  if (剩余秒 > 0) return 取文本('认证.倒计时').replace('{秒}', String(剩余秒));
  return 取文本('认证.获取验证码');
}

export function 冷却总秒(): number {
  return Math.round(验证码冷却毫秒 / 1000);
}

export function 计算周龄(日期: string, 今天: Date): number | null {
  const 匹配 = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(日期 ?? ''));
  if (!匹配) return null;
  const 年 = Number(匹配[1]);
  const 月 = Number(匹配[2]);
  const 日 = Number(匹配[3]);
  const 生日 = new Date(年, 月 - 1, 日);
  if (生日.getFullYear() !== 年 || 生日.getMonth() !== 月 - 1 || 生日.getDate() !== 日) return null;
  const 今天零点 = new Date(今天.getFullYear(), 今天.getMonth(), 今天.getDate());
  if (生日 > 今天零点) return null;
  let 周龄 = 今天零点.getFullYear() - 年;
  if (今天零点.getMonth() + 1 < 月 || (今天零点.getMonth() + 1 === 月 && 今天零点.getDate() < 日)) 周龄 -= 1;
  return 周龄;
}

export function 格式化日期(年: number, 月: number, 日: number): string {
  return `${String(年).padStart(4, '0')}-${String(月).padStart(2, '0')}-${String(日).padStart(2, '0')}`;
}

export function 抹去认证层(屏: HTMLElement | null): void {
  if (!屏) return;
  屏.classList.add('hidden');
  for (const 动画 of 屏.getAnimations({ subtree: true })) 动画.cancel();
}

export type 生日日 = { 年: number; 月: number; 日: number };
export type 生日三段 = { 年: number | null; 月: number | null; 日: number | null };
export type 生日格 = 生日日 & { 本月: boolean };

export const 生日最早: 生日日 = Object.freeze({ 年: 1900, 月: 1, 日: 1 });

export function 月内天数(年: number, 月: number): number {
  return new Date(年, 月, 0).getDate();
}

export function 生日最晚(今天: Date = new Date()): 生日日 {
  return { 年: 今天.getFullYear(), 月: 今天.getMonth() + 1, 日: 今天.getDate() };
}

export function 生日键(值: 生日日): number {
  return 值.年 * 10000 + 值.月 * 100 + 值.日;
}

export function 内合生日(年: number, 月: number, 日: number, 今天: Date = new Date()): boolean {
  if (!Number.isInteger(年) || !Number.isInteger(月) || !Number.isInteger(日)) return false;
  if (月 < 1 || 月 > 12 || 日 < 1 || 日 > 月内天数(年, 月)) return false;
  const 键 = 生日键({ 年, 月, 日 });
  return 键 >= 生日键(生日最早) && 键 <= 生日键(生日最晚(今天));
}

export function 夹进生日范围(值: 生日日, 今天: Date = new Date()): 生日日 {
  const 修正 = { 年: 值.年, 月: 值.月, 日: Math.min(值.日, 月内天数(值.年, 值.月)) };
  if (生日键(修正) < 生日键(生日最早)) return { ...生日最早 };
  const 最晚 = 生日最晚(今天);
  return 生日键(修正) > 生日键(最晚) ? 最晚 : 修正;
}

export function 六周月历(年: number, 月: number): 生日格[] {
  const 首 = new Date(年, 月 - 1, 1);
  const 偏移 = (首.getDay() + 6) % 7;
  const 起 = new Date(年, 月 - 1, 1 - 偏移);
  const 格: 生日格[] = [];
  for (let 序 = 0; 序 < 42; 序 += 1) {
    const 当 = new Date(起.getFullYear(), 起.getMonth(), 起.getDate() + 序);
    const 本 = 当.getMonth() + 1;
    const 本year = 当.getFullYear();
    格.push({ 年: 本year, 月: 本, 日: 当.getDate(), 本月: 本 === 月 && 本year === 年 });
  }
  return 格;
}

export function 月推移(年: number, 月: number, 步: number): 生日日 {
  const 总计 = 年 * 12 + (月 - 1) + 步;
  return { 年: Math.floor(总计 / 12), 月: (总计 % 12) + 1, 日: 1 };
}

export function 生日串(三段: 生日三段): string {
  const { 年, 月, 日 } = 三段;
  if (年 === null || 月 === null || 日 === null) return '';
  return 格式化日期(年, 月, 日);
}

export function 解析生日串(值: string): 生日三段 {
  const 匹配 = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(值 ?? ''));
  if (!匹配) return { 年: null, 月: null, 日: null };
  return { 年: Number(匹配[1]), 月: Number(匹配[2]), 日: Number(匹配[3]) };
}

export function 解析粘贴生日(值: string): 生日日 | null {
  const 带隔 = /^\s*(\d{4})\D+(\d{1,2})\D+(\d{1,2})\s*$/.exec(值);
  if (带隔) return { 年: Number(带隔[1]), 月: Number(带隔[2]), 日: Number(带隔[3]) };
  const 数字 = String(值 ?? '').replace(/\D/g, '');
  if (数字.length < 8) return null;
  return { 年: Number(数字.slice(0, 4)), 月: Number(数字.slice(4, 6)), 日: Number(数字.slice(6, 8)) };
}

export type 条款块 = { 类型: '更新' | '章' | '节' | '段'; 文本: string };

const 章标题 = /^[一二三四五六七八九十百]+、\S/;
const 节标题 = /^\d+(?:\.\d+)+\s*\S/;

export function 解析条款(原文: string): 条款块[] {
  const 块: 条款块[] = [];
  let 段行: string[] = [];
  let 已跳过标题 = false;
  const 收段 = (): void => {
    if (段行.length === 0) return;
    块.push({ 类型: '段', 文本: 段行.join('\n') });
    段行 = [];
  };
  for (const 行 of String(原文 ?? '').replace(/\r\n/g, '\n').split('\n')) {
    const 文本 = 行.trim();
    if (文本 === '') { 收段(); continue; }
    if (文本.startsWith('最新更新日期') || 文本.startsWith('[Unofficial translation]') || /^Latest update/i.test(文本)) {
      收段();
      块.push({ 类型: '更新', 文本 });
      已跳过标题 = true;
      continue;
    }
    if (!已跳过标题) { 已跳过标题 = true; continue; }
    if (章标题.test(文本) && 文本.length <= 30 && !/[。；：]$/.test(文本)) {
      收段();
      块.push({ 类型: '章', 文本 });
      continue;
    }
    if (节标题.test(文本) && 文本.length <= 40 && !/[。；：]$/.test(文本)) {
      收段();
      块.push({ 类型: '节', 文本 });
      continue;
    }
    段行.push(文本);
  }
  收段();
  return 块;
}

export function 处理勾选(当前: 账号选项, 改动: keyof 账号选项, 勾选: boolean): 账号选项 {
  return 应用选项联动(当前, 改动, 勾选);
}

export function 默认选项(): 账号选项 {
  return { 记住账号: false, 记住密码: false, 自动登录: false };
}

type 面板钥匙 = '登录' | '注册' | '非大陆' | '找回';

type 面板引用 = { 面板: HTMLElement; 区号: HTMLButtonElement | null; 电话: HTMLInputElement; 组: HTMLElement };

const 元素 = <T extends HTMLElement = HTMLElement>(编号: string) => document.getElementById(编号) as T | null;

function 读取账号选项本地(): 账号选项 {
  try {
    return { 记住账号: localStorage.getItem('leonida.rememberAccount') === '1', 记住密码: localStorage.getItem('leonida.rememberPassword') === '1', 自动登录: localStorage.getItem('leonida.autoLogin') === '1' };
  } catch { return 默认选项(); }
}

export function 挂载认证卡片(服务: 认证服务, 选项: 认证卡片选项, 条款原文: { 用户协议: string; 隐私政策: string }): 认证卡片控制器 {
  const 状态 = {
    模式: '登录' as 认证模式,
    账选项: 默认选项(),
    登录区号: '86',
    注册区号: '86',
    找回区号: '86',
    登录电话: '',
    登录密码: '',
    注册电话: '',
    注册验证码: '',
    注册用户名: '',
    注册密码: '',
    注册生日: '',
    非大陆区号: '852',
    非大陆电话: '',
    非大陆用户名: '',
    非大陆密码: '',
    非大陆生日: '',
    非大陆同意: false,
    找回电话: '',
    找回验证码: '',
    找回密码: '',
    找回确认: '',
    同意条款: false,
    剩余秒: 0,
    发送中: false,
    提交中: false,
    已开: false,
    人机: null as 人机挑战 | null,
    人机用途: 'zhuCe' as 验证码用途,
    人机不可用: false,
    错误定时: 0 as number,
    计时器: 0 as number
  };

  let 切卡动画: Animation | null = null;
  let 退场序号 = 0;
  const 面板表: Record<面板钥匙, string> = { 登录: 'rz-login', 注册: 'rz-register', 非大陆: 'rz-feidalu', 找回: 'rz-reset' };
  const 区号表: Record<面板钥匙, string> = { 登录: 'rz-login-quhao', 注册: 'rz-reg-quhao', 非大陆: 'rz-feidalu-quhao', 找回: 'rz-reset-quhao' };
  const 电话表: Record<面板钥匙, string> = { 登录: 'rz-login-tel', 注册: 'rz-reg-tel', 非大陆: 'rz-feidalu-tel', 找回: 'rz-reset-tel' };

  function 面板(钥匙: 面板钥匙): 面板引用 | null {
    const 面板元素 = 元素(面板表[钥匙]);
    const 电话元素 = 元素<HTMLInputElement>(电话表[钥匙]);
    const 组 = 电话元素?.closest('.rz-组');
    if (!面板元素 || !电话元素 || !(组 instanceof HTMLElement)) return null;
    return { 面板: 面板元素, 区号: 元素<HTMLButtonElement>(区号表[钥匙]), 电话: 电话元素, 组 };
  }

  function 取值(钥匙: 面板钥匙, 种类: '区号' | '电话'): string {
    if (种类 === '区号') {
      if (钥匙 === '登录') return 状态.登录区号;
      if (钥匙 === '注册') return 大陆区号;
      if (钥匙 === '非大陆') return 状态.非大陆区号;
      return 状态.找回区号;
    }
    if (钥匙 === '登录') return 状态.登录电话;
    if (钥匙 === '注册') return 状态.注册电话;
    if (钥匙 === '非大陆') return 状态.非大陆电话;
    return 状态.找回电话;
  }

  function 置区号(钥匙: 面板钥匙, 值: string): void {
    if (钥匙 === '登录') 状态.登录区号 = 值;
    else if (钥匙 === '非大陆') 状态.非大陆区号 = 值;
    else if (钥匙 === '找回') 状态.找回区号 = 值;
  }

  function 国际号(钥匙: 面板钥匙): string {
    return 国际手机号(取值(钥匙, '区号'), 取值(钥匙, '电话'));
  }

  function 同步区号钮(): void {
    for (const 钥匙 of ['登录', '注册', '非大陆', '找回'] as const) {
      const 引用 = 面板(钥匙);
      if (!引用) continue;
      const 文本 = 引用.区号?.querySelector('.rz-选钮号') ?? 引用.组.querySelector('.rz-定号');
      if (文本) 文本.textContent = `+${取值(钥匙, '区号')}`;
      if (引用.区号) 引用.区号.dataset.区号 = 取值(钥匙, '区号');
    }
  }

  function 同步浮动(): void {
    for (const 钥匙 of ['登录', '注册', '非大陆', '找回'] as const) 面板(钥匙)?.组.classList.toggle('有值', 取值(钥匙, '电话').length > 0);
    for (const [编号, 值] of [
      ['rz-login-pwd', 状态.登录密码],
      ['rz-reg-code', 状态.注册验证码],
      ['rz-reg-name', 状态.注册用户名],
      ['rz-reg-pwd', 状态.注册密码],
      ['rz-feidalu-name', 状态.非大陆用户名],
      ['rz-feidalu-pwd', 状态.非大陆密码],
      ['rz-reset-code', 状态.找回验证码],
      ['rz-reset-pwd', 状态.找回密码],
      ['rz-reset-confirm', 状态.找回确认]
    ] as const) 元素(编号)?.closest('.rz-组')?.classList.toggle('有值', 值.length > 0);
  }

  function 可重试文案(文案: string): boolean {
    return 文案 === 取文本('网络错误') || 文案 === 取文本('网络超时');
  }

  function 显示错误(文案: string, 可重试 = false): void {
    const 带 = 元素('rz-error');
    const 文本 = 元素('rz-error-text');
    const 重试 = 元素<HTMLButtonElement>('rz-error-retry');
    if (!带 || !文本) return;
    window.clearTimeout(状态.错误定时);
    文本.textContent = 文案;
    带.classList.remove('成');
    带.classList.add(...提示类('错误'));
    if (重试) 重试.hidden = !可重试;
  }

  function 显示提示(文案: string): void {
    const 带 = 元素('rz-error');
    const 文本 = 元素('rz-error-text');
    const 重试 = 元素<HTMLButtonElement>('rz-error-retry');
    if (!带 || !文本) return;
    window.clearTimeout(状态.错误定时);
    文本.textContent = 文案;
    带.classList.add(...提示类('提示'));
    if (重试) 重试.hidden = true;
    状态.错误定时 = window.setTimeout(() => 带.classList.remove('显', '成'), 4000);
  }

  function 清错误(): void {
    window.clearTimeout(状态.错误定时);
    元素('rz-error')?.classList.remove('显', '成');
  }

  function 同步提交钮(): void {
    const 登录钮 = 元素<HTMLButtonElement>('rz-login-submit');
    if (登录钮) {
      登录钮.disabled = 状态.提交中 || !可提交登录结构(状态.登录电话, 状态.登录密码);
      登录钮.setAttribute('aria-busy', 状态.提交中 && 状态.模式 === '登录' ? 'true' : 'false');
      登录钮.textContent = 状态.提交中 && 状态.模式 === '登录' ? 取文本('认证.登录中') : 取文本('认证.登录');
    }
    const 注册钮 = 元素<HTMLButtonElement>('rz-reg-submit');
    if (注册钮) {
      注册钮.disabled = 状态.提交中 || !可提交大陆结构(状态.注册电话, 状态.注册验证码, 状态.注册用户名, 状态.注册密码, 状态.注册生日);
      注册钮.setAttribute('aria-busy', 状态.提交中 && 状态.模式 === '注册' ? 'true' : 'false');
      注册钮.textContent = 状态.提交中 && 状态.模式 === '注册' ? 取文本('认证.注册中') : 取文本('认证.注册');
    }
    const 非大陆钮 = 元素<HTMLButtonElement>('rz-feidalu-submit');
    if (非大陆钮) {
      非大陆钮.disabled = 状态.提交中 || !可提交境外结构(状态.非大陆电话, 状态.非大陆用户名, 状态.非大陆密码, 状态.非大陆生日);
      非大陆钮.setAttribute('aria-busy', 状态.提交中 && 状态.模式 === '非大陆' ? 'true' : 'false');
      非大陆钮.textContent = 状态.提交中 && 状态.模式 === '非大陆' ? 取文本('认证.注册中') : 取文本('认证.注册');
    }
    const 重置钮 = 元素<HTMLButtonElement>('rz-reset-submit');
    if (重置钮) {
      重置钮.disabled = 状态.提交中 || !可重置(状态.找回电话, 状态.找回验证码, 状态.找回密码);
      重置钮.setAttribute('aria-busy', 状态.提交中 && 状态.模式 === '找回' ? 'true' : 'false');
      重置钮.textContent = 状态.提交中 && 状态.模式 === '找回' ? 取文本('认证.重置中') : 取文本('认证.重置');
    }
  }

  function 同步发码钮(用途: 验证码用途): void {
    const 钮 = 元素<HTMLButtonElement>(用途 === 'zhuCe' ? 'rz-reg-send' : 'rz-reset-send');
    if (!钮) return;
    钮.disabled = !可发码(用途 === 'zhuCe' ? 状态.注册电话 : 状态.找回电话, 状态.剩余秒, 状态.发送中);
    钮.setAttribute('aria-busy', 状态.发送中 ? 'true' : 'false');
    钮.textContent = 倒计时文本(状态.剩余秒, 状态.发送中);
  }

  function 同步记住勾选(): void {
    for (const [编号, 值] of [['rz-remember-account', 状态.账选项.记住账号], ['rz-remember-password', 状态.账选项.记住密码], ['rz-auto-login', 状态.账选项.自动登录]] as const) {
      const 输入 = 元素<HTMLInputElement>(编号);
      if (!输入) continue;
      输入.checked = 值;
      输入.nextElementSibling?.classList.toggle('勾', 值);
    }
  }

  function 更新滚动条(): void {
    const 卷 = 元素('rz-scroll');
    const 外 = 卷?.closest('.rz-卷外');
    if (!卷 || !外) return;
    外.classList.toggle('可滚', 卷.scrollHeight - 卷.clientHeight > 1);
  }

  function 同步卷轴杆(模式: 认证模式): void {
    const 卡 = 元素('rz-card');
    if (!卡) return;
    卡.dataset.认证模式 = 模式;
    for (const 位置 of ['上', '下'] as const) {
      const 已有 = 卡.querySelector(`.rz-卷轴-${位置}`);
      if (模式 !== '找回') { 已有?.remove(); continue; }
      if (已有) continue;
      const 杆 = document.createElement('span');
      杆.className = `rz-卷轴 rz-卷轴-${位置}`;
      杆.setAttribute('aria-hidden', 'true');
      卡.appendChild(杆);
    }
  }

  function 切面板(模式: 认证模式, 方向: '左' | '右'): void {
    const 卡 = 元素('rz-card');
    const 旧模式 = 状态.模式;
    const 起高 = 卡?.getBoundingClientRect().height ?? 0;
    状态.模式 = 模式;
    清错误();
    关闭浮层();
    for (const 钥匙 of ['登录', '注册', '非大陆', '找回'] as const) {
      const 面 = 元素(面板表[钥匙]);
      if (!面) continue;
      面.hidden = 钥匙 !== 模式;
      面.classList.remove('进-左', '进-右');
      if (钥匙 === 模式) {
        void 面.offsetWidth;
        面.classList.add(方向 === '左' ? '进-左' : '进-右');
      }
    }
    元素('rz-login-submit')?.toggleAttribute('hidden', 模式 !== '登录');
    元素('rz-reg-submit')?.toggleAttribute('hidden', 模式 !== '注册');
    元素('rz-feidalu-submit')?.toggleAttribute('hidden', 模式 !== '非大陆');
    元素('rz-feidalu-back')?.toggleAttribute('hidden', 模式 !== '非大陆');
    元素('rz-reset-foot')?.toggleAttribute('hidden', 模式 !== '找回');
    const 注册签活 = 模式 === '注册' || 模式 === '非大陆';
    const 登录签 = 元素('rz-tab-login');
    const 注册签 = 元素('rz-tab-register');
    登录签?.classList.toggle('活', !注册签活);
    注册签?.classList.toggle('活', 注册签活);
    登录签?.setAttribute('aria-selected', 注册签活 ? 'false' : 'true');
    注册签?.setAttribute('aria-selected', 注册签活 ? 'true' : 'false');
    元素('rz-tabs')?.classList.toggle('注', 注册签活);
    元素('rz-scroll')?.scrollTo({ top: 0 });
    同步卷轴杆(模式);
    同步浮动();
    同步提交钮();
    if (卡 && 模式 !== 旧模式 && 动效开启()) {
      切卡动画?.cancel();
      切卡动画 = null;
      卡.style.height = '';
      卡.style.overflow = '';
      const 终高 = 卡.getBoundingClientRect().height;
      if (Math.abs(终高 - 起高) > 1) {
        卡.style.height = `${起高}px`;
        卡.style.overflow = 'hidden';
        const 动画 = 卡.animate([{ height: `${起高}px` }, { height: `${终高}px` }], { duration: 切卡毫秒, easing: 标准曲线, fill: 'forwards' });
        切卡动画 = 动画;
        void 等动画(动画).then(() => {
          if (切卡动画 !== 动画) return;
          动画.cancel();
          切卡动画 = null;
          卡.style.height = '';
          卡.style.overflow = '';
        });
      }
    }
    window.requestAnimationFrame(更新滚动条);
  }

  function 关闭浮层(): void {
    for (const 编号 of ['rz-country-pop', 'rz-country-veil', 'rz-calendar-pop', 'rz-calendar-veil']) 元素(编号)?.remove();
    for (const 编号 of ['rz-login-quhao', 'rz-feidalu-quhao', 'rz-reset-quhao', 'rz-reg-cal', 'rz-feidalu-cal']) 元素(编号)?.setAttribute('aria-expanded', 'false');
    日历钥匙 = null;
  }

  function 定位浮层(浮层: HTMLElement, 锚: HTMLElement): void {
    const 位 = 锚.getBoundingClientRect();
    const 宽 = 浮层.offsetWidth;
    const 高 = 浮层.offsetHeight;
    const 视宽 = document.documentElement.clientWidth;
    const 视高 = document.documentElement.clientHeight;
    const 左 = Math.max(8, Math.min(位.left, 视宽 - 宽 - 8));
    const 下 = 位.bottom + 4;
    const 上 = 下 + 高 > 视高 - 8 && 位.top - 高 - 4 >= 8 ? 位.top - 高 - 4 : 下;
    浮层.style.left = `${左}px`;
    浮层.style.top = `${上}px`;
  }

  function 打开区号列表(钥匙: 面板钥匙): void {
    const 引用 = 面板(钥匙);
    if (!引用 || !引用.区号) return;
    const 已开 = 元素('rz-country-pop');
    const 已开钥匙 = 已开?.dataset.钥匙;
    关闭浮层();
    if (已开 && 已开钥匙 === 钥匙) return;
    const 可用 = 钥匙 === '非大陆' ? 区号列表.filter(项 => 项.区号 !== 大陆区号) : 区号列表;
    const 遮 = document.createElement('div');
    遮.id = 'rz-country-veil';
    遮.className = 'rz-遮';
    遮.addEventListener('pointerdown', 事件 => {
      if (事件.target !== 遮) return;
      事件.preventDefault();
      关闭浮层();
      引用.区号?.focus();
    });
    const 浮层 = document.createElement('div');
    浮层.id = 'rz-country-pop';
    浮层.className = 'rz-浮层 rz-列';
    浮层.dataset.钥匙 = 钥匙;
    浮层.setAttribute('role', 'listbox');
    浮层.setAttribute('aria-label', 取文本('认证.区号列表'));
    const 搜 = document.createElement('input');
    搜.id = 'rz-country-search';
    搜.className = 'rz-搜';
    搜.type = 'text';
    搜.autocomplete = 'off';
    搜.placeholder = 取文本('认证.区号搜索');
    搜.setAttribute('aria-label', 取文本('认证.区号搜索'));
    const 列表 = document.createElement('div');
    列表.id = 'rz-country-list';
    列表.className = 'rz-项';
    const 当前 = 取值(钥匙, '区号');
    const 渲染 = (词: string): void => {
      const 过滤 = 词.trim().toLowerCase();
      const 候选 = 可用.filter(项 => 过滤 === '' || 项.名称.toLowerCase().includes(过滤) || 项.区号.includes(过滤));
      列表.replaceChildren();
      for (const 项 of 候选.slice(0, 200)) {
        const 钮 = document.createElement('button');
        钮.type = 'button';
        钮.className = 项.区号 === 当前 ? 'rz-项钮 活' : 'rz-项钮';
        钮.dataset.区号 = 项.区号;
        钮.dataset.国家 = 项.国家;
        钮.setAttribute('role', 'option');
        钮.setAttribute('aria-selected', 项.区号 === 当前 ? 'true' : 'false');
        钮.textContent = 项.名称;
        钮.addEventListener('click', () => {
          置区号(钥匙, 项.区号);
          同步区号钮();
          同步提交钮();
          同步发码钮('zhuCe');
          同步发码钮('chongZhiMiMa');
          关闭浮层();
          引用.电话.focus();
        });
        列表.append(钮);
      }
      if (候选.length === 0) {
        const 空 = document.createElement('p');
        空.className = 'rz-项空';
        空.textContent = 取文本('认证.区号无匹配');
        列表.append(空);
      }
    };
    渲染('');
    搜.addEventListener('input', () => 渲染(搜.value));
    浮层.append(搜, 列表);
    document.body.append(遮, 浮层);
    引用.区号.setAttribute('aria-expanded', 'true');
    定位浮层(浮层, 引用.区号);
    搜.focus();
  }

  type 生日钥匙 = '注册' | '非大陆';
  type 生日段名 = '年' | '月' | '日';
  type 生日机 = {
    确认: 生日三段;
    输入: Record<生日段名, string>;
    已处理: boolean;
    离开过: boolean;
    焦点: 生日日;
    查看: { 年: number; 月: number };
  };
  const 段名表: readonly 生日段名[] = ['年', '月', '日'];
  const 段数位: Record<生日段名, number> = { 年: 4, 月: 2, 日: 2 };
  const 段后缀: Record<生日段名, string> = { 年: 'nian', 月: 'yue', 日: 'ri' };
  const 生日编号: Record<生日钥匙, { 组: string; 钮: string; 前缀: string; 写: (值: string) => void }> = {
    注册: { 组: 'rz-reg-birth', 钮: 'rz-reg-cal', 前缀: 'rz-reg-birth', 写: (值: string) => { 状态.注册生日 = 值; } },
    非大陆: { 组: 'rz-feidalu-birth', 钮: 'rz-feidalu-cal', 前缀: 'rz-feidalu-birth', 写: (值: string) => { 状态.非大陆生日 = 值; } }
  };

  function 新生日机(): 生日机 {
    const 今 = 生日最晚();
    return { 确认: { 年: null, 月: null, 日: null }, 输入: { 年: '', 月: '', 日: '' }, 已处理: false, 离开过: false, 焦点: 今, 查看: { 年: 今.年, 月: 今.月 } };
  }

  const 生日机表: Record<生日钥匙, 生日机> = { 注册: 新生日机(), 非大陆: 新生日机() };
  let 滚轮累计 = 0;
  let 日历钥匙: 生日钥匙 | null = null;
  const 日历拦截键 = new Set(['Escape', 'Tab', 'ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Home', 'End', 'PageUp', 'PageDown', 'a', 'd', 'w', 's']);

  function 段元素(钥匙: 生日钥匙, 名: 生日段名): HTMLInputElement | null {
    return 元素<HTMLInputElement>(`${生日编号[钥匙].前缀}-${段后缀[名]}`);
  }

  function 组元素(钥匙: 生日钥匙): HTMLElement | null {
    return 元素(生日编号[钥匙].组);
  }

  function 钮元素(钥匙: 生日钥匙): HTMLButtonElement | null {
    return 元素<HTMLButtonElement>(生日编号[钥匙].钮);
  }

  function 整段填入(机: 生日机): boolean {
    return 机.确认.年 !== null && 机.确认.月 !== null && 机.确认.日 !== null;
  }

  function 生日可用(机: 生日机): boolean {
    return 整段填入(机) && 内合生日(机.确认.年 as number, 机.确认.月 as number, 机.确认.日 as number);
  }

  function 段出错(机: 生日机, 名: 生日段名): boolean {
    if (!机.已处理) return false;
    const 最晚 = 生日最晚();
    const 值 = 机.确认[名];
    if (值 === null) return 机.离开过 && 机.输入[名] === '';
    if (名 === '年') return 值 < 生日最早.年 || 值 > 最晚.年;
    if (名 === '月') {
      if (值 < 1 || 值 > 12) return true;
      if (机.确认.年 === 最晚.年 && 值 > 最晚.月) return true;
      return 机.确认.年 === 生日最早.年 && 值 < 生日最早.月;
    }
    if (值 < 1) return true;
    const 月合法 = 机.确认.月 !== null && 机.确认.月 >= 1 && 机.确认.月 <= 12;
    const 本月 = 机.确认.年 !== null && 月合法 ? 月内天数(机.确认.年, 机.确认.月 as number) : 31;
    if (值 > 本月) return true;
    if (机.确认.年 === 最晚.年 && 机.确认.月 === 最晚.月 && 值 > 最晚.日) return true;
    return 机.确认.年 === 生日最早.年 && 机.确认.月 === 生日最早.月 && 值 < 生日最早.日;
  }

  function 段范围(机: 生日机, 名: 生日段名): { 下: number; 上: number } {
    const 最晚 = 生日最晚();
    if (名 === '年') return { 下: 生日最早.年, 上: 最晚.年 };
    if (名 === '月') return { 下: 机.确认.年 === 生日最早.年 ? 生日最早.月 : 1, 上: 机.确认.年 === 最晚.年 ? 最晚.月 : 12 };
    const 下 = 机.确认.年 === 生日最早.年 && 机.确认.月 === 生日最早.月 ? 生日最早.日 : 1;
    const 本月 = 机.确认.年 !== null && 机.确认.月 !== null ? 月内天数(机.确认.年, 机.确认.月) : 31;
    const 上 = 机.确认.年 === 最晚.年 && 机.确认.月 === 最晚.月 ? 最晚.日 : 本月;
    return { 下, 上 };
  }

  function 生日回显(钥匙: 生日钥匙): void {
    const 机 = 生日机表[钥匙];
    for (const 名 of 段名表) {
      const 输入 = 段元素(钥匙, 名);
      if (!输入) continue;
      const 确认值 = 机.确认[名];
      const 文本 = 机.输入[名] !== '' ? 机.输入[名] : 确认值 === null ? '' : String(确认值).padStart(段数位[名], '0');
      if (输入.value !== 文本) 输入.value = 文本;
      const 错 = 段出错(机, 名);
      输入.classList.toggle('错', 错);
      输入.setAttribute('aria-invalid', 错 ? 'true' : 'false');
    }
    const 有值 = 段名表.some(名 => 机.输入[名] !== '' || 机.确认[名] !== null);
    组元素(钥匙)?.closest('.rz-组')?.classList.toggle('有值', 有值);
  }

  function 生日发出(钥匙: 生日钥匙): void {
    const 机 = 生日机表[钥匙];
    生日编号[钥匙].写(生日可用(机) ? 生日串(机.确认) : '');
    同步提交钮();
  }

  function 生日提交段(钥匙: 生日钥匙, 名: 生日段名, 值: number | null): void {
    const 机 = 生日机表[钥匙];
    机.确认[名] = 值;
    机.输入[名] = '';
    生日发出(钥匙);
    生日回显(钥匙);
  }

  function 生日聚焦段(钥匙: 生日钥匙, 名: 生日段名): void {
    const 输入 = 段元素(钥匙, 名);
    if (!输入) return;
    输入.focus();
    输入.select();
  }

  function 生日步进(钥匙: 生日钥匙, 名: 生日段名, 步: number, 停留?: 生日段名): void {
    const 机 = 生日机表[钥匙];
    const 当前 = 机.确认[名];
    const 范围 = 段范围(机, 名);
    const 新值 = 当前 === null ? (步 > 0 ? 范围.下 : 范围.上) : Math.min(Math.max(当前 + 步, 范围.下), 范围.上);
    生日提交段(钥匙, 名, 新值);
    生日聚焦段(钥匙, 停留 ?? 名);
  }

  function 生日移动焦点(钥匙: 生日钥匙, 名: 生日段名, 方向: number, 事件: KeyboardEvent): void {
    const 目标 = 段名表[段名表.indexOf(名) + 方向];
    if (!目标) return;
    const 输入 = 段元素(钥匙, 名);
    const 文本 = 输入?.value ?? '';
    const 在位 = 方向 > 0 ? (输入?.selectionStart ?? 0) >= 文本.length : (输入?.selectionEnd ?? 0) <= 0;
    if (!在位) return;
    事件.preventDefault();
    生日聚焦段(钥匙, 目标);
  }

  function 生日按键(钥匙: 生日钥匙, 名: 生日段名, 事件: KeyboardEvent): void {
    const 机 = 生日机表[钥匙];
    const 路径: Record<string, () => void> = {
      ArrowUp: () => 生日步进(钥匙, 名, 1),
      ArrowDown: () => 生日步进(钥匙, 名, -1),
      PageUp: () => 生日步进(钥匙, '年', 1, 名),
      PageDown: () => 生日步进(钥匙, '年', -1, 名),
      ArrowRight: () => 生日移动焦点(钥匙, 名, 1, 事件),
      ArrowLeft: () => 生日移动焦点(钥匙, 名, -1, 事件)
    };
    const 走 = 路径[事件.key];
    if (!走) return;
    机.已处理 = true;
    if (事件.key === 'ArrowRight' || 事件.key === 'ArrowLeft') {
      走();
      return;
    }
    事件.preventDefault();
    走();
  }

  function 生日输入(钥匙: 生日钥匙, 名: 生日段名, 原文: string): void {
    const 机 = 生日机表[钥匙];
    机.已处理 = true;
    const 数字 = String(原文 ?? '').replace(/\D/g, '').slice(-段数位[名]);
    机.输入[名] = 数字;
    const 输入 = 段元素(钥匙, 名);
    if (输入 && 输入.value !== 数字) 输入.value = 数字;
    if (数字 === '') {
      生日提交段(钥匙, 名, null);
      return;
    }
    if (数字.length === 段数位[名]) {
      生日提交段(钥匙, 名, Number(数字));
      const 下一名 = 名 === '年' ? '月' : 名 === '月' ? '日' : null;
      if (下一名) 生日聚焦段(钥匙, 下一名);
      return;
    }
    生日回显(钥匙);
    生日发出(钥匙);
  }

  function 生日失焦(钥匙: 生日钥匙, 名: 生日段名, 去向: EventTarget | null): void {
    const 机 = 生日机表[钥匙];
    if (机.输入[名] !== '') 生日提交段(钥匙, 名, Number(机.输入[名]));
    const 组 = 组元素(钥匙);
    if (!(去向 instanceof Node) || !组?.contains(去向)) {
      机.离开过 = true;
      生日回显(钥匙);
    }
  }

  function 生日粘贴(钥匙: 生日钥匙, 事件: ClipboardEvent): void {
    const 值 = 解析粘贴生日(事件.clipboardData?.getData('text') ?? '');
    if (!值) return;
    事件.preventDefault();
    const 机 = 生日机表[钥匙];
    机.已处理 = true;
    机.确认 = { 年: 值.年, 月: 值.月, 日: 值.日 };
    机.输入 = { 年: '', 月: '', 日: '' };
    生日发出(钥匙);
    生日回显(钥匙);
  }

  function 生日点组(钥匙: 生日钥匙, 事件: MouseEvent): void {
    if ((事件.target as HTMLElement).tagName === 'INPUT') return;
    const 机 = 生日机表[钥匙];
    const 空 = 段名表.find(名 => 机.确认[名] === null && 机.输入[名] === '');
    生日聚焦段(钥匙, 空 ?? '年');
  }

  function 移动焦点日(钥匙: 生日钥匙, 窗: HTMLElement, 天数: number): void {
    const 机 = 生日机表[钥匙];
    const 当 = new Date(机.焦点.年, 机.焦点.月 - 1, 机.焦点.日 + 天数);
    const 新值 = 夹进生日范围({ 年: 当.getFullYear(), 月: 当.getMonth() + 1, 日: 当.getDate() });
    机.焦点 = 新值;
    机.查看 = { 年: 新值.年, 月: 新值.月 };
    生日渲染(钥匙, 窗)?.focus();
  }

  function 焦点翻月(钥匙: 生日钥匙, 窗: HTMLElement, 步: number): void {
    const 机 = 生日机表[钥匙];
    const 最晚 = 生日最晚();
    const 下键 = 生日最早.年 * 12 + 生日最早.月 - 1;
    const 上键 = 最晚.年 * 12 + 最晚.月 - 1;
    const 当前键 = 机.查看.年 * 12 + 机.查看.月 - 1;
    const 新键 = Math.min(Math.max(当前键 + 步, 下键), 上键);
    const 新值 = 月推移(Math.floor(新键 / 12), (新键 % 12) + 1, 0);
    机.查看 = { 年: 新值.年, 月: 新值.月 };
    机.焦点 = 夹进生日范围({ 年: 新值.年, 月: 新值.月, 日: Math.min(机.焦点.日, 月内天数(新值.年, 新值.月)) });
    生日渲染(钥匙, 窗)?.focus();
  }

  function 日历键(钥匙: 生日钥匙, 窗: HTMLElement, 事件: KeyboardEvent): void {
    const 机 = 生日机表[钥匙];
    if (事件.key === 'Escape') {
      事件.preventDefault();
      事件.stopPropagation();
      关闭浮层();
      钮元素(钥匙)?.focus();
      return;
    }
    if (事件.key === 'Tab') {
      const 可 = [...窗.querySelectorAll<HTMLButtonElement>('button:not([disabled])')].filter(钮 => 钮.tabIndex !== -1);
      if (可.length === 0) return;
      const 序 = 可.indexOf(document.activeElement as HTMLButtonElement);
      const 新序 = 事件.shiftKey ? (序 <= 0 ? 可.length - 1 : 序 - 1) : 序 < 0 || 序 >= 可.length - 1 ? 0 : 序 + 1;
      事件.preventDefault();
      可[新序].focus();
      return;
    }
    if (!(事件.target instanceof Node) || !窗.contains(事件.target)) return;
    const 键名 = 事件.key.length === 1 ? 事件.key.toLowerCase() : 事件.key;
    const 移格 = 事件.ctrlKey || 事件.metaKey || 事件.altKey ? undefined : ({ ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7, a: -1, d: 1, w: -7, s: 7 } as Record<string, number>)[键名];
    if (移格 !== undefined) {
      事件.preventDefault();
      移动焦点日(钥匙, 窗, 移格);
      return;
    }
    if (事件.key === 'Home' || 事件.key === 'End') {
      事件.preventDefault();
      移动焦点日(钥匙, 窗, 事件.key === 'Home' ? 1 - 机.焦点.日 : 月内天数(机.焦点.年, 机.焦点.月) - 机.焦点.日);
      return;
    }
    if (事件.key === 'PageUp' || 事件.key === 'PageDown') {
      事件.preventDefault();
      const 步 = 事件.key === 'PageUp' ? -1 : 1;
      焦点翻月(钥匙, 窗, 事件.shiftKey ? 步 * 12 : 步);
    }
  }

  function 日历拦截(事件: KeyboardEvent): void {
    if (!日历钥匙) return;
    if (!日历拦截键.has(事件.key)) return;
    const 窗 = 元素('rz-calendar-pop');
    if (!窗) return;
    if (事件.key !== 'Escape' && !(事件.target instanceof Node && 窗.contains(事件.target))) return;
    日历键(日历钥匙, 窗, 事件);
  }

  function 日历滚轮(钥匙: 生日钥匙, 窗: HTMLElement, 事件: WheelEvent): void {
    if (窗.scrollHeight > 窗.clientHeight) return;
    事件.preventDefault();
    滚轮累计 += 事件.deltaY;
    if (Math.abs(滚轮累计) < 50) return;
    const 步 = 滚轮累计 > 0 ? 1 : -1;
    滚轮累计 = 0;
    焦点翻月(钥匙, 窗, 步);
  }

  function 选生日(钥匙: 生日钥匙, 值: 生日日): void {
    if (!内合生日(值.年, 值.月, 值.日)) return;
    const 机 = 生日机表[钥匙];
    机.确认 = { 年: 值.年, 月: 值.月, 日: 值.日 };
    机.输入 = { 年: '', 月: '', 日: '' };
    机.已处理 = true;
    生日发出(钥匙);
    生日回显(钥匙);
    关闭浮层();
    钮元素(钥匙)?.focus();
  }

  function 造翻页钮(图径: string, 标签: string, 禁用: boolean, 点击: () => void): HTMLButtonElement {
    const 钮 = document.createElement('button');
    钮.type = 'button';
    钮.className = 'rz-历翻';
    钮.setAttribute('aria-label', 标签);
    钮.disabled = 禁用;
    const 图 = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    图.setAttribute('viewBox', '0 0 24 24');
    图.setAttribute('aria-hidden', 'true');
    图.setAttribute('focusable', 'false');
    图.setAttribute('class', 'rz-历箭头');
    const 路 = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    路.setAttribute('d', 图径);
    图.append(路);
    钮.append(图);
    钮.addEventListener('click', 点击);
    return 钮;
  }

  function 生日渲染(钥匙: 生日钥匙, 窗: HTMLElement): HTMLButtonElement | null {
    const 机 = 生日机表[钥匙];
    const 最晚 = 生日最晚();
    const 选 = 整段填入(机) ? { 年: 机.确认.年 as number, 月: 机.确认.月 as number, 日: 机.确认.日 as number } : null;
    窗.replaceChildren();
    const 顶 = document.createElement('div');
    顶.className = 'rz-历顶';
    const 查看键 = 机.查看.年 * 12 + 机.查看.月 - 1;
    const 最下键 = 生日最早.年 * 12 + 生日最早.月 - 1;
    const 最上键 = 最晚.年 * 12 + 最晚.月 - 1;
    const 上年钮 = 造翻页钮('M11 7l-5 5 5 5M18 7l-5 5 5 5', 取文本('认证.上一年'), 查看键 <= 最下键, () => 焦点翻月(钥匙, 窗, -12));
    const 上月钮 = 造翻页钮('M15 5l-7 7 7 7', 取文本('认证.上一月'), 查看键 <= 最下键, () => 焦点翻月(钥匙, 窗, -1));
    const 下月钮 = 造翻页钮('M9 5l7 7-7 7', 取文本('认证.下一月'), 查看键 >= 最上键, () => 焦点翻月(钥匙, 窗, 1));
    const 下年钮 = 造翻页钮('M13 7l5 5-5 5M6 7l5 5-5 5', 取文本('认证.下一年'), 查看键 >= 最上键, () => 焦点翻月(钥匙, 窗, 12));
    const 年月 = document.createElement('span');
    年月.className = 'rz-历年月';
    年月.id = `${生日编号[钥匙].前缀}-日历年月`;
    年月.textContent = 取文本('认证.日历年月').replace('{年}', String(机.查看.年)).replace('{月}', String(机.查看.月));
    顶.append(上年钮, 上月钮, 年月, 下月钮, 下年钮);
    窗.append(顶);

    const 格 = document.createElement('div');
    格.className = 'rz-历格';
    格.setAttribute('role', 'grid');
    格.setAttribute('aria-labelledby', 年月.id);
    for (const 名 of 取文本('认证.星期一起').split(',')) {
      const 周 = document.createElement('span');
      周.className = 'rz-历周头';
      周.setAttribute('role', 'columnheader');
      周.textContent = 名;
      格.append(周);
    }
    let 焦点钮: HTMLButtonElement | null = null;
    for (const 项 of 六周月历(机.查看.年, 机.查看.月)) {
      const 钮 = document.createElement('button');
      钮.type = 'button';
      钮.className = 'rz-历日';
      钮.setAttribute('role', 'gridcell');
      const 键 = 生日键(项);
      const 是今 = 键 === 生日键(最晚);
      const 是选 = 选 !== null && 键 === 生日键(选);
      const 是焦 = 键 === 生日键(机.焦点);
      const 可点 = 内合生日(项.年, 项.月, 项.日);
      钮.dataset.键 = String(键);
      钮.classList.toggle('补', !项.本月);
      钮.classList.toggle('今', 是今);
      钮.classList.toggle('选', 是选);
      钮.classList.toggle('焦', 是焦);
      钮.textContent = String(项.日);
      钮.tabIndex = 是焦 ? 0 : -1;
      钮.setAttribute('aria-selected', 是选 ? 'true' : 'false');
      if (是今) 钮.setAttribute('aria-current', 'date');
      if (!可点) 钮.setAttribute('aria-disabled', 'true');
      const 标签 = 取文本('认证.日期标签').replace('{年}', String(项.年)).replace('{月}', String(项.月)).replace('{日}', String(项.日));
      钮.setAttribute('aria-label', 是今 ? `${取文本('认证.今天')} ${标签}` : 标签);
      钮.addEventListener('click', () => 选生日(钥匙, { 年: 项.年, 月: 项.月, 日: 项.日 }));
      if (是焦) 焦点钮 = 钮;
      格.append(钮);
    }
    窗.append(格);

    const 脚 = document.createElement('div');
    脚.className = 'rz-历脚';
    const 今钮 = document.createElement('button');
    今钮.type = 'button';
    今钮.className = 'rz-历脚钮';
    今钮.textContent = 取文本('认证.今天');
    今钮.setAttribute('aria-label', 取文本('认证.回到今天'));
    今钮.disabled = !内合生日(最晚.年, 最晚.月, 最晚.日);
    今钮.addEventListener('click', () => {
      if (!内合生日(最晚.年, 最晚.月, 最晚.日)) return;
      if (机.查看.年 === 最晚.年 && 机.查看.月 === 最晚.月) { 选生日(钥匙, 最晚); return; }
      焦点翻月(钥匙, 窗, 最晚.年 * 12 + 最晚.月 - 1 - 查看键);
    });
    const 完钮 = document.createElement('button');
    完钮.type = 'button';
    完钮.className = 'rz-历脚钮 rz-历脚主';
    完钮.textContent = 取文本('认证.完成');
    完钮.setAttribute('aria-label', 取文本('认证.完成'));
    完钮.addEventListener('click', () => {
      关闭浮层();
      钮元素(钥匙)?.focus();
    });
    脚.append(今钮, 完钮);
    窗.append(脚);
    return 焦点钮;
  }

  function 生日打开(钥匙: 生日钥匙): void {
    const 机 = 生日机表[钥匙];
    const 钮 = 钮元素(钥匙);
    if (!钮) return;
    关闭浮层();
    const 起 = 夹进生日范围(整段填入(机) ? { 年: 机.确认.年 as number, 月: 机.确认.月 as number, 日: 机.确认.日 as number } : 生日最晚());
    机.焦点 = 起;
    机.查看 = { 年: 起.年, 月: 起.月 };
    滚轮累计 = 0;
    日历钥匙 = 钥匙;
    const 遮 = document.createElement('div');
    遮.id = 'rz-calendar-veil';
    遮.className = 'rz-历遮';
    遮.addEventListener('pointerdown', 事件 => {
      if (事件.target !== 遮) return;
      事件.preventDefault();
      关闭浮层();
      钮.focus();
    });
    const 窗 = document.createElement('div');
    窗.id = 'rz-calendar-pop';
    窗.className = 'rz-历窗';
    窗.setAttribute('role', 'dialog');
    窗.setAttribute('aria-modal', 'true');
    窗.setAttribute('aria-label', 取文本('认证.选择出生日期'));
    窗.addEventListener('wheel', (事件) => 日历滚轮(钥匙, 窗, 事件), { passive: false });
    遮.append(窗);
    document.body.append(遮);
    钮.setAttribute('aria-expanded', 'true');
    生日渲染(钥匙, 窗)?.focus();
  }

  function 开人机(用途: 验证码用途): void {
    状态.人机用途 = 用途;
    状态.人机不可用 = false;
    状态.人机 = null;
    const 模 = 元素('rz-captcha');
    const 图 = 元素('rz-captcha-img');
    const 说明 = 元素('rz-captcha-caption');
    const 答案 = 元素<HTMLInputElement>('rz-captcha-answer');
    const 确认 = 元素<HTMLButtonElement>('rz-captcha-submit');
    const 跳过 = 元素<HTMLButtonElement>('rz-captcha-skip');
    if (!模) return;
    if (答案) 答案.value = '';
    if (确认) 确认.disabled = true;
    if (跳过) 跳过.hidden = true;
    if (说明) 说明.textContent = 取文本('认证.人机加载中');
    图?.replaceChildren();
    模.hidden = false;
    模.classList.add('开');
    答案?.focus();
    void 服务.人机挑战(用途).then(挑战 => {
      if (模.hidden) return;
      if (!挑战) {
        状态.人机不可用 = true;
        if (说明) 说明.textContent = 取文本('认证.人机不可用');
        if (跳过) 跳过.hidden = false;
        return;
      }
      状态.人机 = 挑战;
      if (图) {
        const 图元素 = document.createElement('img');
        图元素.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(挑战.图形)}`;
        图元素.alt = 取文本('认证.人机');
        图元素.draggable = false;
        图.replaceChildren(图元素);
      }
      if (说明) 说明.textContent = 取文本('认证.人机说明').replace('{秒}', String(挑战.有效期秒));
    });
  }

  function 关人机(): void {
    const 模 = 元素('rz-captcha');
    模?.classList.remove('开');
    if (模) 模.hidden = true;
    状态.人机 = null;
  }

  function 人机失败文案(文案: string, 重挑战: boolean): void {
    const 说明 = 元素('rz-captcha-caption');
    if (说明) 说明.textContent = 文案;
    if (重挑战) 开人机(状态.人机用途);
  }

  function 开始倒计时(): void {
    window.clearInterval(状态.计时器);
    状态.剩余秒 = 冷却总秒();
    同步发码钮('zhuCe');
    同步发码钮('chongZhiMiMa');
    状态.计时器 = window.setInterval(() => {
      状态.剩余秒 = Math.max(0, 状态.剩余秒 - 1);
      同步发码钮('zhuCe');
      同步发码钮('chongZhiMiMa');
      if (状态.剩余秒 === 0) window.clearInterval(状态.计时器);
    }, 1000);
  }

  function 发码成功(文案: string): void {
    关人机();
    显示提示(文案 === '' ? 取文本('验证码已发送') : 文案);
    开始倒计时();
  }

  async function 提交人机(): Promise<void> {
    if (状态.发送中) return;
    const 答案 = (元素<HTMLInputElement>('rz-captcha-answer')?.value ?? '').trim().toUpperCase();
    const 手机号 = 国际号(状态.人机用途 === 'zhuCe' ? '注册' : '找回');
    if (!手机号) { 关人机(); 显示错误(取文本('认证.手机号格式不正确')); return; }
    if (状态.人机不可用) { await 跳过人机(); return; }
    if (!状态.人机 || !人机答案合法(答案)) { 人机失败文案(取文本('认证.人机格式'), false); return; }
    状态.发送中 = true;
    同步发码钮(状态.人机用途);
    const 结果 = await 服务.发送验证码(手机号, 状态.人机用途, { 票据: 状态.人机.票据, 答案 });
    状态.发送中 = false;
    同步发码钮('zhuCe');
    同步发码钮('chongZhiMiMa');
    if (结果.成功) { 发码成功(结果.文案); return; }
    人机失败文案(结果.文案, true);
  }

  async function 跳过人机(): Promise<void> {
    const 用途 = 状态.人机用途;
    const 手机号 = 国际号(用途 === 'zhuCe' ? '注册' : '找回');
    if (!手机号) { 关人机(); 显示错误(取文本('认证.手机号格式不正确')); return; }
    状态.发送中 = true;
    同步发码钮(用途);
    const 结果 = await 服务.发送验证码(手机号, 用途);
    状态.发送中 = false;
    同步发码钮('zhuCe');
    同步发码钮('chongZhiMiMa');
    if (结果.成功) { 发码成功(结果.文案); return; }
    人机失败文案(结果.文案, false);
  }

  function 发码(用途: 验证码用途): void {
    if (状态.发送中 || 状态.剩余秒 > 0) return;
    const 手机号 = 国际号(用途 === 'zhuCe' ? '注册' : '找回');
    if (!手机号) { 显示错误(取文本('认证.手机号格式不正确')); return; }
    清错误();
    开人机(用途);
  }

  async function 提交登录(): Promise<void> {
    if (状态.提交中) return;
    const 手机号 = 国际号('登录');
    if (!号码位数合理(状态.登录电话)) { 显示错误(取文本('认证.手机号格式不正确')); return; }
    if (状态.登录密码.length === 0) { 显示错误(取文本('认证.密码为空')); return; }
    if (!手机号) { 显示错误(取文本('认证.手机号格式不正确')); return; }
    清错误();
    状态.提交中 = true;
    同步提交钮();
    const 结果 = await 服务.登录(手机号, 状态.登录密码);
    状态.提交中 = false;
    同步提交钮();
    if (结果.成功) {
      保存账号选项(状态.账选项, 状态.登录区号, 状态.登录电话);
      选项.登录成功();
      return;
    }
    显示错误(结果.文案, 可重试文案(结果.文案));
  }

  async function 提交境外注册(): Promise<void> {
    if (状态.提交中) return;
    const 手机号 = 国际号('非大陆');
    if (!号码位数合理(状态.非大陆电话)) { 显示错误(取文本('认证.手机号格式不正确')); return; }
    if (!手机号) { 显示错误(取文本('认证.手机号格式不正确')); return; }
    if (!用户名合法(状态.非大陆用户名)) { 显示错误(取文本('认证.用户名规则')); return; }
    if (状态.非大陆密码.length === 0) { 显示错误(取文本('认证.密码为空')); return; }
    const 周龄 = 计算周龄(状态.非大陆生日, new Date());
    if (周龄 === null) { 显示错误(取文本('认证.出生日期无效')); return; }
    if (周龄 < 最小注册年龄) { 显示错误(取文本('认证.未成年')); return; }
    if (!状态.非大陆同意) { 显示错误(取文本('认证.需同意条款')); return; }
    清错误();
    状态.提交中 = true;
    同步提交钮();
    const 结果 = await 服务.注册({ 手机号, 验证码: '', 用户名: 状态.非大陆用户名, 密码: 状态.非大陆密码, 出生日期: 状态.非大陆生日, 境外: true });
    状态.提交中 = false;
    同步提交钮();
    if (结果.成功) { 选项.登录成功(); return; }
    显示错误(结果.文案, true);
  }

  async function 提交注册(): Promise<void> {
    if (状态.提交中) return;
    if (状态.模式 === '非大陆') { await 提交境外注册(); return; }
    const 手机号 = 国际号('注册');
    if (!号码位数合理(状态.注册电话)) { 显示错误(取文本('认证.手机号格式不正确')); return; }
    if (!手机号) { 显示错误(取文本('认证.手机号格式不正确')); return; }
    if (!验证码合法(状态.注册验证码)) { 显示错误(取文本('认证.验证码六位')); return; }
    if (!用户名合法(状态.注册用户名)) { 显示错误(取文本('认证.用户名规则')); return; }
    if (状态.注册密码.length === 0) { 显示错误(取文本('认证.密码为空')); return; }
    const 周龄 = 计算周龄(状态.注册生日, new Date());
    if (周龄 === null) { 显示错误(取文本('认证.出生日期无效')); return; }
    if (周龄 < 最小注册年龄) { 显示错误(取文本('认证.未成年')); return; }
    if (!状态.同意条款) { 显示错误(取文本('认证.需同意条款')); return; }
    清错误();
    状态.提交中 = true;
    同步提交钮();
    const 结果 = await 服务.注册({ 手机号, 验证码: 状态.注册验证码, 用户名: 状态.注册用户名, 密码: 状态.注册密码, 出生日期: 状态.注册生日, 境外: false });
    状态.提交中 = false;
    同步提交钮();
    if (结果.成功) { 选项.登录成功(); return; }
    显示错误(结果.文案, true);
  }

  async function 提交重置(): Promise<void> {
    if (状态.提交中) return;
    const 手机号 = 国际号('找回');
    if (!手机号) { 显示错误(取文本('认证.手机号格式不正确')); return; }
    if (!验证码合法(状态.找回验证码)) { 显示错误(取文本('认证.验证码六位')); return; }
    if (状态.找回密码.length === 0) { 显示错误(取文本('认证.密码为空')); return; }
    if (状态.找回密码 !== 状态.找回确认) { 显示错误(取文本('认证.两次不一致')); return; }
    清错误();
    状态.提交中 = true;
    同步提交钮();
    const 结果 = await 服务.重置密码({ 手机号, 验证码: 状态.找回验证码, 新密码: 状态.找回密码, 确认密码: 状态.找回确认 });
    状态.提交中 = false;
    同步提交钮();
    if (!结果.成功) { 显示错误(结果.文案, true); return; }
    状态.登录区号 = 状态.找回区号;
    状态.登录电话 = 状态.找回电话;
    const 电话输入 = 元素<HTMLInputElement>('rz-login-tel');
    if (电话输入) 电话输入.value = 状态.登录电话;
    切面板('登录', 切换方向('找回', '登录'));
    同步区号钮();
    同步浮动();
    显示提示(结果.文案);
  }

  function 打开条款(类型: '用户协议' | '隐私政策'): void {
    const 模 = 元素('rz-terms');
    const 题 = 元素('rz-terms-title');
    const 身 = 元素('rz-terms-body');
    if (!模 || !题 || !身) return;
    题.textContent = 取文本(类型 === '用户协议' ? '认证.用户协议' : '认证.隐私政策');
    身.replaceChildren();
    const 正 = document.createElement('article');
    正.className = 'rz-正';
    for (const 块 of 解析条款(条款原文[类型])) {
      const 节点 = document.createElement(块.类型 === '段' ? 'p' : 块.类型 === '更新' ? 'p' : 'h3');
      节点.className = 块.类型 === '更新' ? 'rz-更' : 块.类型 === '章' ? 'rz-章' : 块.类型 === '节' ? 'rz-节' : 'rz-段';
      节点.textContent = 块.文本;
      正.append(节点);
    }
    身.append(正);
    模.hidden = false;
    模.classList.add('开');
    身.scrollTop = 0;
    元素('rz-terms-close')?.focus();
  }

  function 关条款(): void {
    const 模 = 元素('rz-terms');
    模?.classList.remove('开');
    if (模) 模.hidden = true;
  }

  function 回填记住账号(): void {
    状态.账选项 = 读取账号选项本地();
    同步记住勾选();
    const 记住 = 读取记住账号();
    if (!记住 || !状态.账选项.记住账号) return;
    状态.登录区号 = 记住.区号;
    状态.登录电话 = 记住.本地号;
    const 电话输入 = 元素<HTMLInputElement>('rz-login-tel');
    if (电话输入) 电话输入.value = 记住.本地号;
    同步区号钮();
    同步浮动();
  }

  function 清空找回表单(): void {
    状态.找回验证码 = '';
    状态.找回密码 = '';
    状态.找回确认 = '';
    for (const 编号 of ['rz-reset-code', 'rz-reset-pwd', 'rz-reset-confirm'] as const) {
      const 输入 = 元素<HTMLInputElement>(编号);
      if (输入) 输入.value = '';
    }
    同步浮动();
  }

  function 回填找回电话(): void {
    const 记住 = 读取记住账号();
    if (记住 && 状态.账选项.记住账号) {
      状态.找回区号 = 记住.区号;
      状态.找回电话 = 记住.本地号;
    }
    const 输入 = 元素<HTMLInputElement>('rz-reset-tel');
    if (输入) 输入.value = 状态.找回电话;
    同步区号钮();
    同步浮动();
  }

  function 回填角色(): void {
    let 值 = 'lucia';
    try { 值 = localStorage.getItem('leonida.character') === 'jason' ? 'jason' : 'lucia'; } catch {}
    for (const [编号, 角色值] of [['rz-character-lucia', 'lucia'], ['rz-character-jason', 'jason']] as const) {
      const 钮 = 元素(编号);
      钮?.classList.toggle('活', 角色值 === 值);
      钮?.setAttribute('aria-checked', 角色值 === 值 ? 'true' : 'false');
    }
  }

  function 绑定输入(): void {
    for (const 钥匙 of ['登录', '注册', '非大陆', '找回'] as const) {
      const 输入 = 元素<HTMLInputElement>(电话表[钥匙]);
      const 上限 = 15 + 区号最长字符();
      输入?.addEventListener('input', () => {
        const 净化 = 归一本号码(取值(钥匙, '区号'), 输入.value).slice(0, 上限);
        if (输入.value !== 净化) 输入.value = 净化;
        if (钥匙 === '登录') 状态.登录电话 = 净化;
        else if (钥匙 === '注册') 状态.注册电话 = 净化;
        else if (钥匙 === '非大陆') 状态.非大陆电话 = 净化;
        else 状态.找回电话 = 净化;
        同步浮动();
        同步提交钮();
        同步发码钮('zhuCe');
        同步发码钮('chongZhiMiMa');
      });
    }
    for (const 编号 of ['rz-login-pwd', 'rz-reg-pwd', 'rz-feidalu-pwd', 'rz-reset-pwd', 'rz-reset-confirm'] as const) {
      const 输入 = 元素<HTMLInputElement>(编号);
      输入?.addEventListener('input', () => {
        const 值 = 输入.value;
        if (编号 === 'rz-login-pwd') 状态.登录密码 = 值;
        else if (编号 === 'rz-reg-pwd') 状态.注册密码 = 值;
        else if (编号 === 'rz-feidalu-pwd') 状态.非大陆密码 = 值;
        else if (编号 === 'rz-reset-pwd') 状态.找回密码 = 值;
        else 状态.找回确认 = 值;
        同步浮动();
        同步提交钮();
      });
    }
    for (const 编号 of ['rz-reg-code', 'rz-reset-code']) {
      const 输入 = 元素<HTMLInputElement>(编号);
      输入?.addEventListener('input', () => {
        const 净化 = 输入.value.replace(/\D/g, '').slice(0, 验证码位数);
        if (输入.value !== 净化) 输入.value = 净化;
        if (编号 === 'rz-reg-code') 状态.注册验证码 = 净化;
        else 状态.找回验证码 = 净化;
        同步浮动();
        同步提交钮();
      });
    }
    const 用户名 = 元素<HTMLInputElement>('rz-reg-name');
    用户名?.addEventListener('input', () => { 状态.注册用户名 = 用户名.value; 同步浮动(); 同步提交钮(); });
    const 境外用户名 = 元素<HTMLInputElement>('rz-feidalu-name');
    境外用户名?.addEventListener('input', () => { 状态.非大陆用户名 = 境外用户名.value; 同步浮动(); 同步提交钮(); });
    for (const 钥匙 of ['注册', '非大陆'] as const) {
      组元素(钥匙)?.addEventListener('click', 事件 => 生日点组(钥匙, 事件));
      for (const 名 of 段名表) {
        const 输入 = 段元素(钥匙, 名);
        if (!输入) continue;
        输入.addEventListener('input', () => 生日输入(钥匙, 名, 输入.value));
        输入.addEventListener('focus', () => 输入.select());
        输入.addEventListener('blur', 事件 => 生日失焦(钥匙, 名, 事件.relatedTarget));
        输入.addEventListener('keydown', 事件 => 生日按键(钥匙, 名, 事件));
        输入.addEventListener('paste', 事件 => 生日粘贴(钥匙, 事件));
      }
    }
    for (const 输入 of document.querySelectorAll<HTMLInputElement>('#auth-screen .rz-域')) {
      输入.addEventListener('animationstart', () => 同步浮动());
    }
  }

  function 绑定按钮(): void {
    元素('rz-tab-login')?.addEventListener('click', () => 切面板('登录', 切换方向(状态.模式, '登录')));
    元素('rz-tab-register')?.addEventListener('click', () => 切面板('注册', 切换方向(状态.模式, '注册')));
    元素('rz-forgot')?.addEventListener('click', () => {
      状态.找回区号 = 状态.登录区号;
      状态.找回电话 = 状态.登录电话;
      const 电话 = 元素<HTMLInputElement>('rz-reset-tel');
      if (电话) 电话.value = 状态.找回电话;
      同步区号钮();
      切面板('找回', 切换方向(状态.模式, '找回'));
    });
    元素('rz-reset-back')?.addEventListener('click', () => 切面板('登录', 切换方向(状态.模式, '登录')));
    元素('rz-login-quhao')?.addEventListener('click', event => { event.stopPropagation(); 打开区号列表('登录'); });
    元素('rz-reg-quhao')?.addEventListener('click', () => 切面板('非大陆', 切换方向(状态.模式, '非大陆')));
    元素('rz-feidalu-quhao')?.addEventListener('click', event => { event.stopPropagation(); 打开区号列表('非大陆'); });
    元素('rz-feidalu-back')?.addEventListener('click', () => 切面板('注册', 切换方向(状态.模式, '注册')));
    元素('rz-reset-quhao')?.addEventListener('click', event => { event.stopPropagation(); 打开区号列表('找回'); });
    元素('rz-reg-cal')?.addEventListener('click', event => { event.stopPropagation(); 生日打开('注册'); });
    元素('rz-feidalu-cal')?.addEventListener('click', event => { event.stopPropagation(); 生日打开('非大陆'); });
    for (const [钮编号, 输入编号] of [['rz-login-eye', 'rz-login-pwd'], ['rz-reg-eye', 'rz-reg-pwd'], ['rz-feidalu-eye', 'rz-feidalu-pwd']] as const) {
      const 钮 = 元素<HTMLButtonElement>(钮编号);
      const 输入 = 元素<HTMLInputElement>(输入编号);
      钮?.addEventListener('mousedown', event => event.preventDefault());
      钮?.addEventListener('click', () => {
        if (!钮 || !输入) return;
        const 将显示 = 输入.type === 'password';
        输入.type = 密码类型(输入.type);
        钮.setAttribute('aria-pressed', 将显示 ? 'true' : 'false');
        钮.setAttribute('aria-label', 取文本(将显示 ? '认证.隐藏密码' : '认证.显示密码'));
        钮.querySelector('.rz-眼开')?.classList.toggle('隐藏', 将显示);
        钮.querySelector('.rz-眼闭')?.classList.toggle('隐藏', !将显示);
        输入.focus();
      });
    }
    for (const [编号, 键] of [['rz-remember-account', '记住账号'], ['rz-remember-password', '记住密码'], ['rz-auto-login', '自动登录']] as const) {
      元素<HTMLInputElement>(编号)?.addEventListener('change', event => {
        状态.账选项 = 处理勾选(状态.账选项, 键, (event.target as HTMLInputElement).checked);
        同步记住勾选();
        保存账号选项(状态.账选项, 状态.登录区号, 状态.登录电话);
      });
    }
    元素('rz-reg-consent')?.addEventListener('change', event => { 状态.同意条款 = (event.target as HTMLInputElement).checked; 同步提交钮(); });
    元素('rz-feidalu-consent')?.addEventListener('change', event => { 状态.非大陆同意 = (event.target as HTMLInputElement).checked; 同步提交钮(); });
    元素('rz-reg-terms')?.addEventListener('click', () => 打开条款('用户协议'));
    元素('rz-reg-privacy')?.addEventListener('click', () => 打开条款('隐私政策'));
    元素('rz-feidalu-terms')?.addEventListener('click', () => 打开条款('用户协议'));
    元素('rz-feidalu-privacy')?.addEventListener('click', () => 打开条款('隐私政策'));
    元素('rz-terms-close')?.addEventListener('click', 关条款);
    元素('rz-terms-ok')?.addEventListener('click', 关条款);
    元素('rz-terms')?.addEventListener('pointerdown', event => { if (event.target === 元素('rz-terms')) 关条款(); });
    元素('rz-reg-send')?.addEventListener('click', () => 发码('zhuCe'));
    元素('rz-reset-send')?.addEventListener('click', () => 发码('chongZhiMiMa'));
    元素('rz-login')?.addEventListener('submit', event => { event.preventDefault(); void 提交登录(); });
    元素('rz-register')?.addEventListener('submit', event => { event.preventDefault(); void 提交注册(); });
    元素('rz-feidalu')?.addEventListener('submit', event => { event.preventDefault(); void 提交注册(); });
    元素('rz-reset')?.addEventListener('submit', event => { event.preventDefault(); void 提交重置(); });
    元素('rz-error-retry')?.addEventListener('click', () => {
      if (状态.模式 === '登录') void 提交登录();
      else if (状态.模式 === '注册' || 状态.模式 === '非大陆') void 提交注册();
      else void 提交重置();
    });
    元素('rz-error-close')?.addEventListener('click', 清错误);
    元素('rz-captcha-close')?.addEventListener('click', 关人机);
    元素('rz-captcha-refresh')?.addEventListener('click', () => 开人机(状态.人机用途));
    元素('rz-captcha-submit')?.addEventListener('click', () => void 提交人机());
    元素('rz-captcha-skip')?.addEventListener('click', () => void 跳过人机());
    元素('rz-captcha-img')?.addEventListener('click', () => 开人机(状态.人机用途));
    元素<HTMLInputElement>('rz-captcha-answer')?.addEventListener('input', event => {
      const 输入 = event.target as HTMLInputElement;
      const 净化 = 输入.value.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 人机答案长度);
      if (输入.value !== 净化) 输入.value = 净化;
      const 钮 = 元素<HTMLButtonElement>('rz-captcha-submit');
      if (钮) 钮.disabled = !人机答案合法(净化);
    });
    元素<HTMLInputElement>('rz-captcha-answer')?.addEventListener('keydown', event => {
      if (event.key !== 'Enter') return;
      event.preventDefault();
      void 提交人机();
    });
     for (const [编号, 值] of [['rz-character-lucia', 'lucia'], ['rz-character-jason', 'jason']] as const) {
      元素(编号)?.addEventListener('click', () => {
        for (const [另一个, 另一个值] of [['rz-character-lucia', 'lucia'], ['rz-character-jason', 'jason']] as const) {
          const 钮 = 元素(另一个);
          钮?.classList.toggle('活', 另一个值 === 值);
          钮?.setAttribute('aria-checked', 另一个值 === 值 ? 'true' : 'false');
        }
        try { localStorage.setItem('leonida.character', 值); } catch {}
      });
    }
    元素('rz-scroll')?.addEventListener('scroll', 更新滚动条, { passive: true });
    window.addEventListener('resize', () => { 关闭浮层(); 更新滚动条(); });
    window.addEventListener('keydown', 日历拦截, true);
    document.addEventListener('keydown', event => {
      if (!状态.已开 || event.key !== 'Escape') return;
      if (元素('rz-terms')?.classList.contains('开')) { 关条款(); return; }
      if (元素('rz-captcha')?.classList.contains('开')) { 关人机(); return; }
      if (元素('rz-country-pop') ?? 元素('rz-calendar-pop')) { 关闭浮层(); return; }
    });
  }

  return {
    绑定(): void {
      元素<HTMLInputElement>('rz-feidalu-tel')?.setAttribute('maxlength', String(15 + 区号最长字符()));
      绑定输入();
      绑定按钮();
    },
    打开(模式: 认证模式 = '登录'): void {
      退场序号 += 1;
      元素('auth-screen')?.classList.remove('hidden');
      if (动效开启()) {
        const 卡 = 元素('rz-card');
        const 动画 = 卡?.animate(
          [{ opacity: '0', transform: `translateY(${进场位移}px)` }, { opacity: '1', transform: 'none' }],
          { duration: 进场毫秒, easing: 标准曲线, fill: 'both' }
        );
        void 等动画(动画 ?? null).then(() => 动画?.cancel());
      }
      状态.已开 = true;
      清错误();
      if (模式 === '找回') 清空找回表单();
      切面板(模式, '右');
      回填记住账号();
      if (模式 === '找回') 回填找回电话();
      回填角色();
      生日回显('注册');
      生日回显('非大陆');
      同步记住勾选();
      同步区号钮();
      同步提交钮();
      同步发码钮('zhuCe');
      同步发码钮('chongZhiMiMa');
      window.requestAnimationFrame(更新滚动条);
    },
    关闭(): void {
      状态.已开 = false;
      关闭浮层();
      关人机();
      关条款();
      清错误();
      const 屏 = 元素('auth-screen');
      const 卡 = 元素('rz-card');
      if (屏 && 卡 && !屏.classList.contains('hidden') && 动效开启()) {
        const 编号 = ++退场序号;
        const 动画 = 卡.animate(
          [{ opacity: '1', transform: 'none' }, { opacity: '0', transform: `translateX(${退场位移}px) scale(${退场缩放})` }],
          { duration: 退场毫秒, easing: 标准曲线, fill: 'forwards' }
        );
        void 等动画(动画).then(() => {
          动画.cancel();
          if (编号 === 退场序号) 屏.classList.add('hidden');
        });
        return;
      }
      屏?.classList.add('hidden');
    },
    当前模式(): 认证模式 {
      return 状态.模式;
    }
  };
}
