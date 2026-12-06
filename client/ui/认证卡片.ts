import { 取文本 } from '../locales/index.js';
import { 动效开启 } from './动效偏好.js';
import { 大陆区号, 区号列表, 区号最长字符, 国际手机号, 归一本号码, 应用选项联动, 保存账号选项, 读取记住账号, 验证码冷却毫秒, type 账号选项 } from './账号数据.js';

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
export type 认证卡片控制器 = { 绑定(): void; 打开(模式?: 认证模式): void; 关闭(): void; 登录收束(): Promise<void>; 当前模式(): 认证模式 };

export const 最小注册年龄 = 18;
const 进场毫秒 = 300;
const 退场毫秒 = 220;
const 切卡毫秒 = 450;
const 收束毫秒 = 900;
const 飞行毫秒 = 800;
const 内容淡出毫秒 = 700;
const 进场位移 = 10;
const 退场位移 = 80;
const 退场缩放 = 0.95;
const 飞行上移 = 24;
const 飞行缩放 = 0.9;
const 收束高度 = 28;
const 收束圆角 = 14;
const 标准曲线 = 'cubic-bezier(0.4, 0, 0.2, 1)';
const 软曲线 = 'cubic-bezier(0.25, 0.46, 0.45, 0.94)';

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

export function 可登录(手机号: string, 密码: string): boolean {
  return 手机号.length > 0 && 密码.length > 0;
}

export function 可发码(手机号: string, 剩余秒: number, 发送中: boolean): boolean {
  return 手机号.length > 0 && 剩余秒 <= 0 && !发送中;
}

export function 可注册(手机号: string, 验证码: string, 用户名: string, 密码: string, 出生日期: string, 今天: Date = new Date()): boolean {
  if (手机号.length === 0 || !验证码合法(验证码) || !用户名合法(用户名) || 密码.length === 0) return false;
  const 周龄 = 计算周龄(出生日期, 今天);
  return 周龄 !== null && 周龄 >= 最小注册年龄;
}

export function 可注册提交(手机号: string, 验证码: string, 用户名: string, 密码: string, 出生日期: string, 同意条款: boolean, 今天: Date = new Date()): boolean {
  return 同意条款 && 可注册(手机号, 验证码, 用户名, 密码, 出生日期, 今天);
}

export function 可境外注册提交(手机号: string, 用户名: string, 密码: string, 出生日期: string, 同意条款: boolean, 今天: Date = new Date()): boolean {
  if (手机号.length === 0 || !用户名合法(用户名) || 密码.length === 0) return false;
  const 周龄 = 计算周龄(出生日期, 今天);
  return 同意条款 && 周龄 !== null && 周龄 >= 最小注册年龄;
}

export function 可重置(手机号: string, 验证码: string, 密码: string, 确认密码: string): boolean {
  return 手机号.length > 0 && 验证码合法(验证码) && 密码.length > 0 && 密码 === 确认密码;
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

export function 掩码日期(值: string): string {
  const 数字 = String(值 ?? '').replace(/\D/g, '').slice(0, 8);
  if (数字.length <= 4) return 数字;
  if (数字.length <= 6) return `${数字.slice(0, 4)}-${数字.slice(4)}`;
  return `${数字.slice(0, 4)}-${数字.slice(4, 6)}-${数字.slice(6)}`;
}

export function 解析日期输入(值: string): string | null {
  const 数字 = String(值 ?? '').replace(/\D/g, '');
  if (数字.length !== 8) return null;
  const 结果 = 格式化日期(Number(数字.slice(0, 4)), Number(数字.slice(4, 6)), Number(数字.slice(6, 8)));
  return 计算周龄(结果, new Date(2999, 11, 31)) === null ? null : 结果;
}

export function 月份天数(年: number, 月: number): number {
  return new Date(年, 月, 0).getDate();
}

export function 首日星期(年: number, 月: number): number {
  return new Date(年, 月 - 1, 1).getDay();
}

export function 月历格子(年: number, 月: number): Array<number | null> {
  const 格: Array<number | null> = Array.from({ length: 首日星期(年, 月) }, () => null);
  for (let 日 = 1; 日 <= 月份天数(年, 月); 日 += 1) 格.push(日);
  while (格.length % 7 !== 0) 格.push(null);
  return 格;
}

export function 翻月(年: number, 月: number, 步: number): { 年: number; 月: number } {
  const 总计 = 年 * 12 + (月 - 1) + 步;
  return { 年: Math.floor(总计 / 12), 月: (总计 % 12) + 1 };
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
    计时器: 0 as number,
    生日年: 0,
    生日月: 0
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
      登录钮.disabled = 状态.提交中 || !可登录(国际号('登录'), 状态.登录密码);
      登录钮.setAttribute('aria-busy', 状态.提交中 && 状态.模式 === '登录' ? 'true' : 'false');
      登录钮.textContent = 状态.提交中 && 状态.模式 === '登录' ? 取文本('认证.登录中') : 取文本('认证.登录');
    }
    const 注册钮 = 元素<HTMLButtonElement>('rz-reg-submit');
    if (注册钮) {
      注册钮.disabled = 状态.提交中 || !可注册提交(国际号('注册'), 状态.注册验证码, 状态.注册用户名, 状态.注册密码, 状态.注册生日, 状态.同意条款);
      注册钮.setAttribute('aria-busy', 状态.提交中 && 状态.模式 === '注册' ? 'true' : 'false');
      注册钮.textContent = 状态.提交中 && 状态.模式 === '注册' ? 取文本('认证.注册中') : 取文本('认证.注册');
    }
    const 非大陆钮 = 元素<HTMLButtonElement>('rz-feidalu-submit');
    if (非大陆钮) {
      非大陆钮.disabled = 状态.提交中 || !可境外注册提交(国际号('非大陆'), 状态.非大陆用户名, 状态.非大陆密码, 状态.非大陆生日, 状态.非大陆同意);
      非大陆钮.setAttribute('aria-busy', 状态.提交中 && 状态.模式 === '非大陆' ? 'true' : 'false');
      非大陆钮.textContent = 状态.提交中 && 状态.模式 === '非大陆' ? 取文本('认证.注册中') : 取文本('认证.注册');
    }
    const 重置钮 = 元素<HTMLButtonElement>('rz-reset-submit');
    if (重置钮) {
      重置钮.disabled = 状态.提交中 || !可重置(国际号('找回'), 状态.找回验证码, 状态.找回密码, 状态.找回确认);
      重置钮.setAttribute('aria-busy', 状态.提交中 && 状态.模式 === '找回' ? 'true' : 'false');
      重置钮.textContent = 状态.提交中 && 状态.模式 === '找回' ? 取文本('认证.重置中') : 取文本('认证.重置');
    }
  }

  function 同步发码钮(用途: 验证码用途): void {
    const 钮 = 元素<HTMLButtonElement>(用途 === 'zhuCe' ? 'rz-reg-send' : 'rz-reset-send');
    if (!钮) return;
    钮.disabled = !可发码(国际号(用途 === 'zhuCe' ? '注册' : '找回'), 状态.剩余秒, 状态.发送中);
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
    遮.addEventListener('pointerdown', 关闭浮层);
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

  function 非大陆生日口(): boolean {
    return 状态.模式 === '非大陆';
  }

  function 读生日(): string {
    return 非大陆生日口() ? 状态.非大陆生日 : 状态.注册生日;
  }

  function 写生日(值: string): void {
    if (非大陆生日口()) 状态.非大陆生日 = 值;
    else 状态.注册生日 = 值;
  }

  function 打开日历(): void {
    const 输入 = 元素<HTMLInputElement>(非大陆生日口() ? 'rz-feidalu-birth' : 'rz-reg-birth');
    const 钮 = 元素<HTMLButtonElement>(非大陆生日口() ? 'rz-feidalu-cal' : 'rz-reg-cal');
    if (!输入 || !钮) return;
    关闭浮层();
    const 解析 = /^(\d{4})-(\d{2})-(\d{2})$/.exec(读生日());
    const 今 = new Date();
    状态.生日年 = 解析 ? Number(解析[1]) : 今.getFullYear() - 最小注册年龄;
    状态.生日月 = 解析 ? Number(解析[2]) : 今.getMonth() + 1;
    const 遮 = document.createElement('div');
    遮.id = 'rz-calendar-veil';
    遮.className = 'rz-遮';
    遮.addEventListener('pointerdown', 关闭浮层);
    const 浮层 = document.createElement('div');
    浮层.id = 'rz-calendar-pop';
    浮层.className = 'rz-浮层 rz-历';
    浮层.setAttribute('role', 'dialog');
    浮层.setAttribute('aria-label', 取文本('认证.选择出生日期'));
    const 今串 = 格式化日期(今.getFullYear(), 今.getMonth() + 1, 今.getDate());
    const 渲染 = (): void => {
      浮层.replaceChildren();
      const 头 = document.createElement('div');
      头.className = 'rz-历头';
      const 翻前 = document.createElement('button');
      翻前.type = 'button';
      翻前.className = 'rz-历翻';
      翻前.textContent = '‹';
      翻前.setAttribute('aria-label', 取文本('认证.上一月'));
      const 年月 = document.createElement('span');
      年月.className = 'rz-历年';
      年月.textContent = `${状态.生日年} ${String(状态.生日月).padStart(2, '0')}`;
      const 翻后 = document.createElement('button');
      翻后.type = 'button';
      翻后.className = 'rz-历翻';
      翻后.textContent = '›';
      翻后.setAttribute('aria-label', 取文本('认证.下一月'));
      翻前.addEventListener('click', () => { const 翻 = 翻月(状态.生日年, 状态.生日月, -1); 状态.生日年 = 翻.年; 状态.生日月 = 翻.月; 渲染(); });
      翻后.addEventListener('click', () => { const 翻 = 翻月(状态.生日年, 状态.生日月, 1); 状态.生日年 = 翻.年; 状态.生日月 = 翻.月; 渲染(); });
      头.append(翻前, 年月, 翻后);
      const 格 = document.createElement('div');
      格.className = 'rz-历格';
      for (const 名 of 取文本('认证.星期').split(',')) {
        const 周 = document.createElement('span');
        周.className = 'rz-历周';
        周.textContent = 名;
        格.append(周);
      }
      for (const 日 of 月历格子(状态.生日年, 状态.生日月)) {
        if (日 === null) {
          格.append(document.createElement('span'));
          continue;
        }
        const 日钮 = document.createElement('button');
        日钮.type = 'button';
        日钮.className = 'rz-历日';
        日钮.textContent = String(日);
        const 串 = 格式化日期(状态.生日年, 状态.生日月, 日);
        if (串 === 读生日()) 日钮.classList.add('选');
        else if (串 === 今串) 日钮.classList.add('今');
        const 周龄 = 计算周龄(串, new Date());
        日钮.disabled = 周龄 === null || 周龄 < 最小注册年龄;
        日钮.addEventListener('click', () => {
          写生日(串);
          输入.value = 串;
          输入.closest('.rz-组')?.classList.add('有值');
          关闭浮层();
          同步提交钮();
          输入.focus();
        });
        格.append(日钮);
      }
      浮层.append(头, 格);
    };
    渲染();
    document.body.append(遮, 浮层);
    钮.setAttribute('aria-expanded', 'true');
    定位浮层(浮层, 输入.closest('.rz-组') ?? 钮);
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
    if (!可登录(手机号, 状态.登录密码)) { 显示错误(取文本('认证.手机号格式不正确')); return; }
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
    for (const [编号, 赋值] of [
      ['rz-login-pwd', () => 状态.登录密码],
      ['rz-reg-pwd', () => 状态.注册密码],
      ['rz-feidalu-pwd', () => 状态.非大陆密码],
      ['rz-reset-pwd', () => 状态.找回密码],
      ['rz-reset-confirm', () => 状态.找回确认]
    ] as const) {
      const 输入 = 元素<HTMLInputElement>(编号);
      输入?.addEventListener('input', () => {
        const 值 = 输入.value;
        if (编号 === 'rz-login-pwd') 状态.登录密码 = 值;
        else if (编号 === 'rz-reg-pwd') 状态.注册密码 = 值;
        else if (编号 === 'rz-feidalu-pwd') 状态.非大陆密码 = 值;
        else if (编号 === 'rz-reset-pwd') 状态.找回密码 = 值;
        else 状态.找回确认 = 值;
        void 赋值;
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
    for (const [编号, 写入] of [['rz-reg-birth', (值: string) => { 状态.注册生日 = 值; }], ['rz-feidalu-birth', (值: string) => { 状态.非大陆生日 = 值; }]] as const) {
      const 生日 = 元素<HTMLInputElement>(编号);
      生日?.addEventListener('input', () => {
        const 在尾 = 生日.selectionStart === 生日.value.length;
        const 掩码 = 掩码日期(生日.value);
        生日.value = 掩码;
        if (在尾) 生日.setSelectionRange(掩码.length, 掩码.length);
        写入(掩码);
        生日.closest('.rz-组')?.classList.add('有值');
        同步提交钮();
      });
      生日?.addEventListener('blur', () => {
        const 当前 = 编号 === 'rz-reg-birth' ? 状态.注册生日 : 状态.非大陆生日;
        const 规范 = 解析日期输入(当前);
        if (规范) { 写入(规范); 生日.value = 规范; }
        同步提交钮();
      });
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
    元素('rz-reg-cal')?.addEventListener('click', event => { event.stopPropagation(); 打开日历(); });
    元素('rz-feidalu-cal')?.addEventListener('click', event => { event.stopPropagation(); 打开日历(); });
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
    document.addEventListener('keydown', event => {
      if (!状态.已开 || event.key !== 'Escape') return;
      if (元素('rz-terms')?.classList.contains('开')) { 关条款(); return; }
      if (元素('rz-captcha')?.classList.contains('开')) { 关人机(); return; }
      if (元素('rz-country-pop') ?? 元素('rz-calendar-pop')) { 关闭浮层(); return; }
      选项.关闭();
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
    登录收束(): Promise<void> {
      状态.已开 = false;
      关闭浮层();
      关人机();
      关条款();
      清错误();
      const 屏 = 元素('auth-screen');
      const 卡 = 元素('rz-card');
      if (!屏 || !卡 || 屏.classList.contains('hidden') || !动效开启()) {
        屏?.classList.add('hidden');
        return Promise.resolve();
      }
      const 起高 = 卡.getBoundingClientRect().height;
      const 样式 = getComputedStyle(卡);
      const 身 = 卡.querySelector<HTMLElement>('.rz-身');
      const 收束 = 卡.animate(
        [
          { height: `${起高}px`, borderRadius: 样式.borderRadius, paddingTop: 样式.paddingTop, paddingBottom: 样式.paddingBottom },
          { height: `${收束高度}px`, borderRadius: `${收束圆角}px`, paddingTop: '0px', paddingBottom: '0px' }
        ],
        { duration: 收束毫秒, easing: 标准曲线, fill: 'forwards' }
      );
      身?.animate([{ opacity: '1' }, { opacity: '0' }], { duration: 内容淡出毫秒, easing: 标准曲线, fill: 'forwards' });
      return 等动画(收束)
        .then(() => {
          const 飞行 = 卡.animate(
            [{ opacity: '1', transform: 'none' }, { opacity: '0', transform: `translateY(-${飞行上移}px) scale(${飞行缩放})` }],
            { duration: 飞行毫秒, easing: 软曲线, fill: 'forwards' }
          );
          return 等动画(飞行).then(() => {
            收束.cancel();
            飞行.cancel();
          });
        })
        .then(() => {
          卡.style.height = '';
          卡.style.overflow = '';
          屏.classList.add('hidden');
        });
    },
    当前模式(): 认证模式 {
      return 状态.模式;
    }
  };
}
