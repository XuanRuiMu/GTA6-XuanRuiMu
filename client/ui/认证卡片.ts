import { 取文本 } from '../locales/index.js';
import { 动效开启, 动效允许 } from './动效偏好.js';
import { 创建自绘下拉, 有展开下拉, type 自绘下拉控制器 } from './自绘下拉.js';
import { 大陆区号, 区号列表, 区号最长字符, 国际手机号, 本地数字, 归一本号码, 应用选项联动, 保存账号选项, 读取账号选项, 读取记住账号, 验证码冷却毫秒, type 账号选项 } from './账号数据.js';
import { 挂载出生日期选择器, 计算周龄, type 出生日期控制器 } from './出生日期选择器.js';
import { 挂载认证滚动条, type 认证滚动条控制器 } from './认证滚动条.js';
import { 克隆定格层, 飞行定格层, 清理定格层 } from './认证飞卡.js';
import { 写本地, 读本地, 记录静默异常 } from '../../shared/domain/静默异常.js';

export { 生日最早, 月内天数, 生日最晚, 生日键, 内合生日, 夹进生日范围, 六周月历, 月推移, 生日串, 解析生日串, 解析粘贴生日, 格式化日期, 计算周龄 } from './出生日期选择器.js';
export type { 生日日, 生日三段, 生日格 } from './出生日期选择器.js';

export type 认证模式 = '登录' | '注册' | '非大陆' | '找回';
export type 切换方向型 = '左' | '右' | '同';
export type 面板位置型 = '中' | '左' | '右' | '同';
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
export type 认证来源 = '入口' | '游戏';
export type 认证卡片选项 = { 关闭(来源: 认证来源): void; 登录成功(): void };
export type 认证卡片控制器 = { 绑定(): void; 打开(模式?: 认证模式, 来源?: 认证来源): void; 关闭(): void; 当前模式(): 认证模式 };

export const 最小注册年龄 = 18;
const 勾选次数 = new WeakMap<HTMLInputElement, number>();
const 勾选上次 = new WeakMap<HTMLInputElement, boolean>();

const 浮层收尾毫秒 = 320;
const 浮层收尾计时 = new WeakMap<HTMLElement, number>();

function 展开浮层(模: HTMLElement): void {
  const 计时 = 浮层收尾计时.get(模);
  if (计时 !== undefined) {
    window.clearTimeout(计时);
    浮层收尾计时.delete(模);
  }
  模.classList.remove('收');
  模.hidden = false;
  模.classList.add('开');
}

function 收起浮层(模: HTMLElement | null): void {
  if (!模) return;
  模.classList.remove('开');
  const 计时 = 浮层收尾计时.get(模);
  if (计时 !== undefined) window.clearTimeout(计时);
  浮层收尾计时.delete(模);
  if (!动效允许()) {
    模.hidden = true;
    模.classList.remove('收');
    return;
  }
  模.classList.add('收');
  浮层收尾计时.set(
    模,
    window.setTimeout(() => {
      浮层收尾计时.delete(模);
      模.hidden = true;
      模.classList.remove('收');
    }, 浮层收尾毫秒)
  );
}

export function 同步勾选外观(输入: HTMLInputElement): void {
  const 现 = 输入.checked;
  if (!勾选次数.has(输入)) {
    勾选次数.set(输入, 现 ? 1 : 0);
  } else if (现 && !勾选上次.get(输入)) {
    勾选次数.set(输入, (勾选次数.get(输入) ?? 0) + 1);
  }
  勾选上次.set(输入, 现);
  const 蓝 = (勾选次数.get(输入) ?? 0) % 2 === 1;
  for (const 框 of 输入.parentElement?.querySelectorAll<HTMLElement>('.rz-选框') ?? []) {
    框.classList.toggle('rz-框-蓝', 蓝);
    框.classList.toggle('rz-框-粉', !蓝);
  }
}

const 区号浮层宽度下限 = 184;
const 区号浮层最高 = 272;
const 区号浮层最多项 = 400;
const 进场毫秒 = 300;
const 退场毫秒 = 220;
const 切卡毫秒 = 420;
const 进场位移 = 10;
const 退场位移 = 80;
const 退场缩放 = 0.95;
const 标准曲线 = 'cubic-bezier(0.4, 0, 0.2, 1)';

function 等动画(动画: Animation | null): Promise<void> {
  if (!动画) return Promise.resolve();
  return 动画.finished.then(() => undefined, () => undefined);
}

export const 人机答案长度 = 4;
export const 密码字符上限 = 72;
export const 找回跳转秒 = 8;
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

export function 大陆号码合法(值: string): boolean {
  return /^1[3-9]\d{9}$/.test(String(值 ?? '').trim());
}

export function 密码字符合法(值: string): boolean {
  return /^[!-~]+$/.test(String(值 ?? '')) && 值.length <= 密码字符上限;
}

export function 找回可提交(验证码: string, 密码: string, 确认: string): boolean {
  return 验证码合法(验证码) && 密码字符合法(密码) && 密码 === 确认;
}

export function 找回重发文本(剩余秒: number, 发送中: boolean): string {
  if (发送中) return 取文本('认证.发送中');
  if (剩余秒 > 0) return 取文本('认证.找回重发倒计时').replace('{秒}', String(剩余秒));
  return 取文本('认证.找回重发');
}

export function 找回跳转文本(剩余秒: number): string {
  return 剩余秒 > 0 ? 取文本('认证.自动去登录').replace('{秒}', String(剩余秒)) : '';
}

export const 面板槽位表: Readonly<Record<认证模式, number>> = { 登录: 0, 注册: 1, 非大陆: 1, 找回: 1 };
export const 面板钥匙们 = ['登录', '注册', '非大陆', '找回'] as const;
export const 位置类名 = ['位-中', '位-左', '位-右', '位-同'] as const;

export function 面板槽位(模式: 认证模式): number {
  return 面板槽位表[模式];
}

export function 面板位置(面板槽: number, 活动槽: number, 是否活动: boolean): 面板位置型 {
  if (是否活动) return '中';
  if (面板槽 > 活动槽) return '右';
  if (面板槽 < 活动槽) return '左';
  return '同';
}

export function 位置类(面板槽: number, 活动槽: number, 是否活动: boolean): string {
  return `位-${面板位置(面板槽, 活动槽, 是否活动)}`;
}

export function 切换方向(从: 认证模式, 到: 认证模式): 切换方向型 {
  const 源 = 面板槽位(从);
  const 目标 = 面板槽位(到);
  if (目标 === 源) return '同';
  return 目标 > 源 ? '右' : '左';
}

export function 内容移动(从: 认证模式, 到: 认证模式): '左' | '右' | '无' {
  const 方向 = 切换方向(从, 到);
  if (方向 === '同') return '无';
  return 方向 === '右' ? '左' : '右';
}

export function 切换成对(从: 认证模式, 到: 认证模式): { 旧去向: 面板位置型; 新来向: 面板位置型 } {
  const 源 = 面板槽位(从);
  const 目标 = 面板槽位(到);
  return { 旧去向: 面板位置(源, 目标, 从 === 到), 新来向: 面板位置(目标, 源, 从 === 到) };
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

export function 抹去认证层(屏: HTMLElement | null): void {
  if (!屏) return;
  屏.classList.add('hidden');
  for (const 动画 of 屏.getAnimations({ subtree: true })) 动画.cancel();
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
    找回步骤: 1 as 1 | 2,
    找回完成: false,
    找回失焦: false,
    找回跳转秒: 0,
    找回提示定时: 0 as number,
    找回跳转定时: 0 as number,
    同意条款: false,
    剩余秒: 0,
    发送中: false,
    提交中: false,
    已开: false,
    来源: '入口' as 认证来源,
    人机: null as 人机挑战 | null,
    人机用途: 'zhuCe' as 验证码用途,
    人机不可用: false,
    人机过期: false,
    人机过期秒: 0,
    错误定时: 0 as number,
    计时器: 0 as number
  };

  let 滚动条: 认证滚动条控制器 | null = null;
  let 退场序号 = 0;
  let 收尾计时 = 0;
  let 收尾面: HTMLElement | null = null;
  let 收尾监听: ((事件: TransitionEvent) => void) | null = null;
  let 定高帧 = 0;
  let 高度动画: Animation | null = null;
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
    同步找回();
  }

  function 同步发码钮(用途: 验证码用途): void {
    if (用途 !== 'zhuCe') { 同步找回(); return; }
    const 钮 = 元素<HTMLButtonElement>('rz-reg-send');
    if (!钮) return;
    钮.disabled = !可发码(状态.注册电话, 状态.剩余秒, 状态.发送中);
    钮.setAttribute('aria-busy', 状态.发送中 ? 'true' : 'false');
    钮.textContent = 倒计时文本(状态.剩余秒, 状态.发送中);
  }

  function 同步记住勾选(): void {
    for (const [编号, 值] of [['rz-remember-account', 状态.账选项.记住账号], ['rz-remember-password', 状态.账选项.记住密码], ['rz-auto-login', 状态.账选项.自动登录]] as const) {
      const 输入 = 元素<HTMLInputElement>(编号);
      if (!输入) continue;
      输入.checked = 值;
      同步勾选外观(输入);
    }
  }

  function 更新滚动条(): void {
    const 卷 = 元素('rz-scroll');
    const 外 = 卷?.closest('.rz-卷外');
    if (!卷 || !外) return;
    外.classList.toggle('可滚', 卷.scrollHeight - 卷.clientHeight > 1);
    滚动条?.刷新();
  }

  function 挂载滚动条(): void {
    滚动条?.销毁();
    滚动条 = 挂载认证滚动条({
      滚动区: 必有元素('rz-scroll'),
      装饰: 必有元素('rz-scroll-deco'),
      轨道: 必有元素('rz-scroll-track'),
      滑块: 必有元素('rz-scroll-thumb'),
      上箭: 必有元素('rz-scroll-up'),
      下箭: 必有元素('rz-scroll-down')
    });
  }

  function 同步找回步(): void {
    const 卡 = 元素('rz-card');
    if (!卡) return;
    const 模式 = 状态.模式;
    卡.dataset.认证模式 = 模式;
    卡.closest('.rz-wai')?.classList.toggle('窄卡', 模式 === '找回');
  }

  function 停跳转(): void {
    window.clearInterval(状态.找回跳转定时);
    状态.找回跳转定时 = 0;
    window.clearTimeout(状态.找回提示定时);
    状态.找回提示定时 = 0;
  }

  function 置提示(编号: 'rz-reset-tel-hint' | 'rz-reset-code-hint' | 'rz-reset-pwd-hint', 文案: string): void {
    const 节点 = 元素(编号);
    if (!节点) return;
    节点.textContent = 文案;
    节点.toggleAttribute('hidden', 文案 === '');
  }

  function 同步找回提示(): void {
    const 号码错 = !大陆号码合法(状态.找回电话) && (状态.找回失焦 || 状态.找回步骤 === 2);
    置提示('rz-reset-tel-hint', 号码错 ? 取文本('认证.手机号格式不正确') : '');
    const 密码错 = 状态.找回密码.length > 0 && !密码字符合法(状态.找回密码);
    const 两次错 = !密码错 && 状态.找回确认.length > 0 && 状态.找回密码 !== 状态.找回确认;
    置提示('rz-reset-pwd-hint', 密码错 ? 取文本('认证.密码字符不合法') : 两次错 ? 取文本('认证.两次不一致') : '');
    if (状态.找回步骤 === 1) 置提示('rz-reset-code-hint', '');
  }

  function 同步找回(): void {
    const 完成 = 状态.找回完成;
    const 二步 = 状态.找回步骤 === 2;
    元素('rz-reset-steps')?.toggleAttribute('hidden', 完成);
    元素('rz-reset-flow')?.toggleAttribute('hidden', 完成);
    元素('rz-reset-done')?.toggleAttribute('hidden', !完成);
    元素('rz-reset-back')?.toggleAttribute('hidden', 完成);
    元素('rz-reset-box-1')?.toggleAttribute('hidden', 完成 || 二步);
    元素('rz-reset-box-2')?.toggleAttribute('hidden', 完成 || !二步);
    const 步一 = 元素('rz-reset-step-1');
    const 步二 = 元素('rz-reset-step-2');
    步一?.classList.toggle('活', !二步);
    步一?.classList.toggle('过', 二步);
    步二?.classList.toggle('活', 二步);
    if (二步) 步二?.setAttribute('aria-current', 'step');
    else 步二?.removeAttribute('aria-current');
    if (二步) 步一?.removeAttribute('aria-current');
    else 步一?.setAttribute('aria-current', 'step');
    const 说明 = 元素('rz-reset-note');
    if (说明) 说明.textContent = 取文本(二步 ? '认证.找回提示' : '认证.找回说明');
    const 电话 = 元素<HTMLInputElement>('rz-reset-tel');
    if (电话) 电话.readOnly = 二步 && !完成;
    const 取码钮 = 元素<HTMLButtonElement>('rz-reset-get');
    if (取码钮) {
      取码钮.disabled = 状态.发送中 || 状态.剩余秒 > 0 || !大陆号码合法(状态.找回电话);
      取码钮.setAttribute('aria-busy', 状态.发送中 ? 'true' : 'false');
      取码钮.textContent = 状态.发送中 ? 取文本('认证.发送中') : 取文本('认证.获取验证码');
    }
    const 重发钮 = 元素<HTMLButtonElement>('rz-reset-send');
    if (重发钮) {
      重发钮.disabled = 状态.发送中 || 状态.剩余秒 > 0;
      重发钮.setAttribute('aria-busy', 状态.发送中 ? 'true' : 'false');
      重发钮.textContent = 找回重发文本(状态.剩余秒, 状态.发送中);
    }
    const 提交钮 = 元素<HTMLButtonElement>('rz-reset-submit');
    if (提交钮) {
      提交钮.disabled = 状态.提交中 || !找回可提交(状态.找回验证码, 状态.找回密码, 状态.找回确认);
      提交钮.setAttribute('aria-busy', 状态.提交中 ? 'true' : 'false');
      提交钮.textContent = 状态.提交中 ? 取文本('认证.重置中') : 取文本('认证.重置');
    }
    const 上一步钮 = 元素<HTMLButtonElement>('rz-reset-prev');
    if (上一步钮) 上一步钮.disabled = 状态.提交中;
    const 计时 = 元素('rz-reset-count');
    if (计时) 计时.textContent = 找回跳转文本(状态.找回跳转秒);
    同步找回提示();
  }

  function 面板们(): [面板钥匙, HTMLElement | null][] {
    return 面板钥匙们.map(钥匙 => [钥匙, 元素(面板表[钥匙])] as [面板钥匙, HTMLElement | null]);
  }

  function 写位置(模式: 认证模式): void {
    const 活动槽 = 面板槽位(模式);
    for (const [钥匙, 面] of 面板们()) {
      if (!面) continue;
      面.classList.remove(...位置类名);
      面.classList.add(位置类(面板槽位(钥匙), 活动槽, 钥匙 === 模式));
    }
  }

  function 同步页签(模式: 认证模式): void {
    const 注册签活 = 模式 === '注册' || 模式 === '非大陆';
    const 登录签 = 元素('rz-tab-login');
    const 注册签 = 元素('rz-tab-register');
    登录签?.classList.toggle('活', !注册签活);
    注册签?.classList.toggle('活', 注册签活);
    登录签?.setAttribute('aria-selected', 注册签活 ? 'false' : 'true');
    注册签?.setAttribute('aria-selected', 注册签活 ? 'true' : 'false');
  }

  function 同步可交互(): void {
    const 活动 = 元素(面板表[状态.模式]);
    for (const [, 面] of 面板们()) {
      if (!面) continue;
      const 离场中 = 面 !== 活动 && !面.hidden;
      面.toggleAttribute('inert', 离场中);
      if (离场中) 面.setAttribute('aria-hidden', 'true');
      else 面.removeAttribute('aria-hidden');
    }
  }

  function 撤销收尾(): void {
    window.clearTimeout(收尾计时);
    收尾计时 = 0;
    if (收尾面 && 收尾监听) 收尾面.removeEventListener('transitionend', 收尾监听);
    收尾面 = null;
    收尾监听 = null;
  }

  function 收尾(): void {
    撤销收尾();
    const 活动 = 元素(面板表[状态.模式]);
    for (const [, 面] of 面板们()) {
      if (!面) continue;
      面.hidden = 面 !== 活动;
    }
    同步可交互();
    归高();
  }

  function 过渡毫秒(面: HTMLElement | null): number {
    if (!面) return 0;
    const 值 = getComputedStyle(面).transitionDuration.split(',')[0]?.trim() ?? '';
    const 数 = Number.parseFloat(值);
    if (!Number.isFinite(数)) return 0;
    return 值.endsWith('ms') ? 数 : 数 * 1000;
  }

  function 排收尾(面: HTMLElement | null): void {
    撤销收尾();
    const 毫秒 = 过渡毫秒(面);
    if (!面 || 毫秒 <= 0) { 收尾(); return; }
    const 监听 = (事件: TransitionEvent): void => {
      if (事件.target !== 面 || 事件.propertyName !== 'opacity') return;
      收尾();
    };
    收尾面 = 面;
    收尾监听 = 监听;
    面.addEventListener('transitionend', 监听);
    收尾计时 = window.setTimeout(收尾, 毫秒 + 120);
  }

  function 量卡高(模式: 认证模式): number {
    const 卡 = 元素('rz-card');
    if (!卡) return 0;
    for (const [钥匙, 面] of 面板们()) if (面) 面.hidden = 钥匙 !== 模式;
    return 卡.getBoundingClientRect().height;
  }

  function 定槽高(): void {
    const 卡 = 元素('rz-card');
    if (!卡 || !状态.已开 || 收尾面) return;
    高度动画?.cancel();
    高度动画 = null;
    const 目标 = 量卡高(状态.模式);
    if (目标 > 0) 卡.style.height = `${目标}px`;
  }

  function 排定槽高(): void {
    if (定高帧) return;
    定高帧 = window.requestAnimationFrame(() => {
      定高帧 = 0;
      定槽高();
      更新滚动条();
    });
  }

  function 归高(): void {
    const 卡 = 元素('rz-card');
    if (!卡 || !状态.已开) return;
    if (高度动画) return;
    const 目标 = 量卡高(状态.模式);
    if (!(目标 > 0)) return;
    const 现高 = 卡.getBoundingClientRect().height;
    if (Math.abs(现高 - 目标) <= 1) { 卡.style.height = ''; return; }
    if (!动效开启()) { 卡.style.height = `${目标}px`; return; }
    卡.style.height = `${现高}px`;
    高度动画 = 卡.animate([{ height: `${现高}px` }, { height: `${目标}px` }], { duration: 切卡毫秒, easing: 标准曲线, fill: 'forwards' });
    const 记 = 高度动画;
    void 等动画(记).then(() => {
      if (高度动画 !== 记) return;
      记.cancel();
      高度动画 = null;
      卡.style.height = '';
    });
  }

  function 切面板(模式: 认证模式, 首开 = false): void {
    const 旧模式 = 状态.模式;
    const 换面板 = 模式 !== 旧模式;
    const 要动画 = 换面板 && !首开 && 动效开启();
    const 卡 = 元素('rz-card');
    const 旧面 = 元素(面板表[旧模式]);
    const 新面 = 元素(面板表[模式]);
    撤销收尾();
    状态.模式 = 模式;
    清错误();
    关闭浮层();
    同步页签(模式);
    if (要动画 && 旧面 && 新面 && 卡) {
      const 起高 = 卡.getBoundingClientRect().height;
      const 终高 = 量卡高(模式);
      旧面.hidden = false;
      新面.hidden = false;
      if (起高 > 1 && 终高 > 1 && Math.abs(终高 - 起高) > 1) {
        高度动画?.cancel();
        卡.style.height = `${起高}px`;
        高度动画 = 卡.animate([{ height: `${起高}px` }, { height: `${终高}px` }], { duration: 切卡毫秒, easing: 标准曲线, fill: 'forwards' });
        const 记 = 高度动画;
        void 等动画(记).then(() => {
          if (高度动画 !== 记) return;
          记.cancel();
          高度动画 = null;
          卡.style.height = '';
        });
      }
      void 新面.offsetWidth;
      写位置(模式);
      同步可交互();
      排收尾(新面);
    } else {
      写位置(模式);
      收尾();
    }
    元素('rz-scroll')?.scrollTo({ top: 0 });
    同步找回步();
    同步浮动();
    同步提交钮();
    window.requestAnimationFrame(更新滚动条);
  }

  function 关闭浮层(): void {
    for (const 控件 of 区号下拉表.values()) 控件.收起();
    注册生日.关闭浮层();
    非大陆生日.关闭浮层();
  }

  function 请求关闭(): void {
    if (!状态.已开) return;
    状态.已开 = false;
    选项.关闭(状态.来源);
  }

  function 同步关闭钮(来源: 认证来源): void {
    const 钮 = 元素<HTMLButtonElement>('rz-close');
    if (!钮) return;
    const 键 = 来源 === '游戏' ? '暂停.返回游戏' : '认证.关闭';
    钮.setAttribute('data-i18n-aria', 键);
    钮.setAttribute('aria-label', 取文本(键));
    钮.title = 取文本(键);
  }

  let 人机过期定时 = 0;
  let 人机关闭前焦点: HTMLElement | null = null;

  function 清人机过期(): void {
    window.clearInterval(人机过期定时);
    人机过期定时 = 0;
  }

  function 同步人机钮(): void {
    const 答案 = (元素<HTMLInputElement>('rz-captcha-answer')?.value ?? '').trim().toUpperCase();
    const 确认 = 元素<HTMLButtonElement>('rz-captcha-submit');
    if (确认) {
      确认.disabled = 状态.发送中 || 状态.人机过期 || 状态.人机 === null || !人机答案合法(答案);
      确认.setAttribute('aria-busy', 状态.发送中 ? 'true' : 'false');
      确认.textContent = 状态.发送中 ? 取文本('认证.发送中') : 取文本('认证.确认');
    }
    const 换钮 = 元素<HTMLButtonElement>('rz-captcha-refresh');
    if (换钮) 换钮.disabled = 状态.发送中 || 状态.人机过期;
    元素('rz-captcha-close')?.toggleAttribute('disabled', 状态.发送中);
    元素('rz-captcha')?.querySelector('.rz-人机')?.setAttribute('aria-busy', 状态.发送中 ? 'true' : 'false');
  }

  function 置人机错(文案: string): void {
    const 错 = 元素('rz-captcha-error');
    if (!错) return;
    错.textContent = 文案;
    错.toggleAttribute('hidden', 文案 === '');
  }

  const 区号下拉表 = new Map<面板钥匙, 自绘下拉控制器>();

  function 建区号下拉(钥匙: 面板钥匙): void {
    const 引用 = 面板(钥匙);
    if (!引用 || !引用.区号) return;
    const 可用 = 钥匙 === '非大陆' ? 区号列表.filter(项 => 项.区号 !== 大陆区号) : 区号列表;
    引用.区号.addEventListener('click', () => {
      注册生日.关闭浮层();
      非大陆生日.关闭浮层();
    });
    const 控件 = 创建自绘下拉({
      编号: `rz-${钥匙}-区号`,
      皮肤: 'rz-区号',
      外部触发器: 引用.区号,
      遮罩: true,
      动效: false,
      宽度下限: 区号浮层宽度下限,
      最大高上限: 区号浮层最高,
      最多显示: 区号浮层最多项,
      无障碍标签: () => 取文本('认证.区号列表'),
      取选项: () => 可用.map(项 => ({ 值: 项.区号, 代号: `+${项.区号}`, 文案: 项.中文名 })),
      取值: () => 取值(钥匙, '区号'),
      变更: (选择) => {
        置区号(钥匙, 选择.值);
        同步区号钮();
        同步提交钮();
        同步发码钮('zhuCe');
        同步发码钮('chongZhiMiMa');
      },
      选中后: () => { 引用.电话.focus(); },
      搜索: {
        占位: 取文本('认证.区号搜索'),
        无匹配: 取文本('认证.区号无匹配'),
        过滤: (项, 词) => {
          const 键 = 词.trim().toLowerCase();
          return 项.文案.toLowerCase().includes(键) || 项.值.includes(键);
        }
      }
    });
    区号下拉表.set(钥匙, 控件);
  }

  function 必有元素<T extends HTMLElement>(编号: string): T {
    const 节点 = 元素<T>(编号);
    if (!节点) throw new Error(`认证卡片缺少元素：${编号}`);
    return 节点;
  }

  function 挂载生日(组号: string, 钮号: string, 写: (值: string) => void): 出生日期控制器 {
    return 挂载出生日期选择器({
      段: {
        年: 必有元素<HTMLInputElement>(`${组号}-nian`),
        月: 必有元素<HTMLInputElement>(`${组号}-yue`),
        日: 必有元素<HTMLInputElement>(`${组号}-ri`)
      },
      组: 必有元素(组号),
      日历钮: 必有元素<HTMLButtonElement>(钮号),
      编号前缀: 组号,
      变更: (值) => { 写(值); 同步提交钮(); }
    });
  }

  const 注册生日 = 挂载生日('rz-reg-birth', 'rz-reg-cal', (值) => { 状态.注册生日 = 值; });
  const 非大陆生日 = 挂载生日('rz-feidalu-birth', 'rz-feidalu-cal', (值) => { 状态.非大陆生日 = 值; });

  function 开人机(用途: 验证码用途): void {
    状态.人机用途 = 用途;
    状态.人机不可用 = false;
    状态.人机 = null;
    状态.人机过期 = false;
    状态.人机过期秒 = 0;
    const 模 = 元素('rz-captcha');
    const 图区 = 元素('rz-captcha-img');
    const 占位 = 元素('rz-captcha-hold');
    const 刷新标 = 元素('rz-captcha-loading');
    const 说明 = 元素('rz-captcha-caption');
    const 答案 = 元素<HTMLInputElement>('rz-captcha-answer');
    const 跳过 = 元素<HTMLButtonElement>('rz-captcha-skip');
    if (!模) return;
    人机关闭前焦点 = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    if (答案) 答案.value = '';
    if (跳过) 跳过.hidden = true;
    if (说明) 说明.textContent = 取文本('认证.人机说明');
    置人机错('');
    清人机过期();
    if (图区) {
      for (const 旧图 of 图区.querySelectorAll('img')) 旧图.remove();
      图区.classList.add('加载');
    }
    if (占位) {
      占位.textContent = 取文本('认证.人机加载中');
      占位.hidden = false;
    }
    if (刷新标) 刷新标.hidden = false;
    同步人机钮();
    展开浮层(模);
    答案?.focus();
    void 服务.人机挑战(用途).then(挑战 => {
      if (模.hidden) return;
      图区?.classList.remove('加载');
      if (刷新标) 刷新标.hidden = true;
      if (!挑战) {
        状态.人机不可用 = true;
        if (占位) {
          占位.textContent = 取文本('认证.人机失败');
          占位.hidden = false;
        }
        if (跳过) 跳过.hidden = false;
        同步人机钮();
        return;
      }
      状态.人机 = 挑战;
      if (占位) 占位.hidden = true;
      if (图区) {
        const 图元素 = document.createElement('img');
        图元素.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(挑战.图形)}`;
        图元素.alt = 取文本('认证.人机');
        图元素.draggable = false;
        图区.append(图元素);
      }
      状态.人机过期秒 = 挑战.有效期秒;
      清人机过期();
      人机过期定时 = window.setInterval(() => {
        状态.人机过期秒 = Math.max(0, 状态.人机过期秒 - 1);
        if (状态.人机过期秒 > 0) return;
        状态.人机过期 = true;
        清人机过期();
        置人机错(取文本('认证.人机过期'));
        同步人机钮();
      }, 1000);
      同步人机钮();
    });
  }

  function 关人机(): void {
    清人机过期();
    收起浮层(元素('rz-captcha'));
    状态.人机 = null;
    状态.人机过期 = false;
    置人机错('');
    const 回焦 = 人机关闭前焦点;
    人机关闭前焦点 = null;
    if (回焦 && 回焦.isConnected) 回焦.focus();
  }

  function 人机失败文案(文案: string, 重挑战: boolean): void {
    置人机错(文案);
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
    if (状态.人机用途 === 'chongZhiMiMa' && 状态.模式 === '找回') {
      if (状态.找回步骤 === 1) {
        状态.找回步骤 = 2;
        状态.找回失焦 = false;
        同步找回();
        元素<HTMLInputElement>('rz-reset-code')?.focus();
      }
      开始倒计时();
      return;
    }
    显示提示(文案 === '' ? 取文本('验证码已发送') : 文案);
    开始倒计时();
  }

  async function 提交人机(): Promise<void> {
    if (状态.发送中) return;
    const 答案 = (元素<HTMLInputElement>('rz-captcha-answer')?.value ?? '').trim().toUpperCase();
    const 手机号 = 国际号(状态.人机用途 === 'zhuCe' ? '注册' : '找回');
    if (!手机号) { 关人机(); 显示错误(取文本('认证.手机号格式不正确')); return; }
    if (状态.人机不可用) { await 跳过人机(); return; }
    if (状态.人机过期) { 人机失败文案(取文本('认证.人机过期'), false); return; }
    if (!状态.人机 || !人机答案合法(答案)) { 人机失败文案(取文本('认证.人机格式'), false); return; }
    状态.发送中 = true;
    同步发码钮(状态.人机用途);
    同步人机钮();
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
    if (用途 === 'chongZhiMiMa') {
      状态.找回失焦 = true;
      同步找回();
      if (!大陆号码合法(状态.找回电话)) {
        元素<HTMLInputElement>('rz-reset-tel')?.focus();
        return;
      }
    }
    const 手机号 = 国际号(用途 === 'zhuCe' ? '注册' : '找回');
    if (!手机号) { 显示错误(取文本('认证.手机号格式不正确')); return; }
    清错误();
    开人机(用途);
  }

  function 进入游戏或报错(): boolean {
    try {
      选项.登录成功();
      return true;
    } catch (错误) {
      console.error('GTA6_AUTH_ENTER_GAME_FAILED', 错误);
      显示错误(取文本('操作失败'));
      return false;
    }
  }

  async function 成功收场(): Promise<void> {
    const 卡 = 元素('rz-card');
    let 层: HTMLElement | null = null;
    if (卡 && 动效开启()) {
      try { 层 = 克隆定格层(卡); } catch (错误) { 记录静默异常('认证', '定格层克隆失败', 错误); }
    }
    if (!进入游戏或报错()) { if (层) 清理定格层(层); return; }
    if (!层) return;
    try {
      await 飞行定格层(层, () => document.querySelector<HTMLElement>('#loading-progress') ?? document.querySelector<HTMLElement>('#loading-overlay .loader') ?? document.querySelector<HTMLElement>('#hud-money'));
    } catch (错误) {
      记录静默异常('认证', '飞卡动画失败', 错误);
    } finally {
      清理定格层(层);
    }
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
      await 成功收场();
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
    if (结果.成功) { await 成功收场(); return; }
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
    if (结果.成功) { await 成功收场(); return; }
    显示错误(结果.文案, true);
  }

  function 回登录(): void {
    停跳转();
    状态.找回跳转秒 = 0;
    状态.找回完成 = false;
    状态.找回步骤 = 1;
    状态.找回失焦 = false;
    if (大陆号码合法(状态.找回电话)) {
      状态.登录区号 = 大陆区号;
      状态.登录电话 = 状态.找回电话;
      const 电话输入 = 元素<HTMLInputElement>('rz-login-tel');
      if (电话输入) 电话输入.value = 状态.登录电话;
    }
    切面板('登录');
    同步区号钮();
    同步浮动();
    同步提交钮();
  }

  function 开始跳转(): void {
    window.clearInterval(状态.找回跳转定时);
    状态.找回跳转秒 = 找回跳转秒;
    同步找回();
    状态.找回跳转定时 = window.setInterval(() => {
      状态.找回跳转秒 = Math.max(0, 状态.找回跳转秒 - 1);
      同步找回();
      if (状态.找回跳转秒 === 0) 回登录();
    }, 1000);
  }

  async function 提交重置(): Promise<void> {
    if (状态.提交中) return;
    const 手机号 = 国际号('找回');
    if (!大陆号码合法(状态.找回电话) || !手机号) {
      状态.找回失焦 = true;
      同步找回();
      元素<HTMLInputElement>('rz-reset-tel')?.focus();
      return;
    }
    if (!验证码合法(状态.找回验证码)) {
      元素<HTMLInputElement>('rz-reset-code')?.focus();
      return;
    }
    if (!找回可提交(状态.找回验证码, 状态.找回密码, 状态.找回确认)) {
      元素<HTMLInputElement>('rz-reset-pwd')?.focus();
      return;
    }
    清错误();
    状态.提交中 = true;
    同步找回();
    const 结果 = await 服务.重置密码({ 手机号, 验证码: 状态.找回验证码, 新密码: 状态.找回密码, 确认密码: 状态.找回确认 });
    状态.提交中 = false;
    if (!结果.成功) {
      同步找回();
      置提示('rz-reset-code-hint', 结果.文案);
      return;
    }
    状态.找回验证码 = '';
    状态.找回密码 = '';
    状态.找回确认 = '';
    for (const 编号 of ['rz-reset-code', 'rz-reset-pwd', 'rz-reset-confirm'] as const) {
      const 输入 = 元素<HTMLInputElement>(编号);
      if (输入) 输入.value = '';
    }
    状态.找回失焦 = false;
    状态.找回完成 = true;
    同步浮动();
    同步找回();
    开始跳转();
  }

  function 提交找回(): void {
    if (状态.找回步骤 === 1) { 发码('chongZhiMiMa'); return; }
    void 提交重置();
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
    展开浮层(模);
    身.scrollTop = 0;
    元素('rz-terms-close')?.focus();
  }

  function 关条款(): void {
    收起浮层(元素('rz-terms'));
  }

  function 回填记住账号(): void {
    状态.账选项 = 读取账号选项();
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
    停跳转();
    状态.找回验证码 = '';
    状态.找回密码 = '';
    状态.找回确认 = '';
    状态.找回步骤 = 1;
    状态.找回完成 = false;
    状态.找回失焦 = false;
    状态.找回跳转秒 = 0;
    for (const 编号 of ['rz-reset-code', 'rz-reset-pwd', 'rz-reset-confirm'] as const) {
      const 输入 = 元素<HTMLInputElement>(编号);
      if (输入) 输入.value = '';
    }
    置提示('rz-reset-tel-hint', '');
    置提示('rz-reset-code-hint', '');
    置提示('rz-reset-pwd-hint', '');
    同步浮动();
  }

  function 回填找回电话(): void {
    状态.找回区号 = 大陆区号;
    const 记住 = 读取记住账号();
    if (记住 && 状态.账选项.记住账号 && 记住.区号 === 大陆区号) {
      状态.找回电话 = 记住.本地号;
    }
    const 输入 = 元素<HTMLInputElement>('rz-reset-tel');
    if (输入) 输入.value = 状态.找回电话;
    同步区号钮();
    同步浮动();
  }

  function 回填角色(): void {
    let 值 = 'lucia';
    值 = 读本地('leonida.character') === 'jason' ? 'jason' : 'lucia';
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
    for (const 输入 of document.querySelectorAll<HTMLInputElement>('#auth-screen .rz-域')) {
      输入.addEventListener('animationstart', () => 同步浮动());
    }
  }

  function 绑定按钮(): void {
    元素('rz-tab-login')?.addEventListener('click', () => 切面板('登录'));
    元素('rz-tab-register')?.addEventListener('click', () => 切面板('注册'));
    元素('rz-forgot')?.addEventListener('click', () => {
      const 登录号 = 状态.登录区号 === 大陆区号 ? 状态.登录电话 : '';
      状态.找回区号 = 大陆区号;
      状态.找回电话 = 登录号;
      状态.找回失焦 = false;
      const 电话 = 元素<HTMLInputElement>('rz-reset-tel');
      if (电话) 电话.value = 状态.找回电话;
      同步区号钮();
      切面板('找回');
    });
    元素('rz-reset-prev')?.addEventListener('click', () => {
      状态.找回步骤 = 1;
      状态.找回失焦 = false;
      同步找回();
      元素<HTMLInputElement>('rz-reset-tel')?.focus();
    });
    元素('rz-reset-back')?.addEventListener('click', 回登录);
    元素('rz-reset-tologin')?.addEventListener('click', 回登录);
    元素<HTMLInputElement>('rz-reset-tel')?.addEventListener('blur', () => {
      状态.找回失焦 = true;
      同步找回();
    });
    元素('rz-reg-quhao')?.addEventListener('click', () => 切面板('非大陆'));
    元素('rz-feidalu-back')?.addEventListener('click', () => 切面板('注册'));
    建区号下拉('登录');
    建区号下拉('非大陆');
    for (const [钮编号, 输入编号] of [['rz-login-eye', 'rz-login-pwd'], ['rz-reg-eye', 'rz-reg-pwd'], ['rz-feidalu-eye', 'rz-feidalu-pwd'], ['rz-reset-eye', 'rz-reset-pwd'], ['rz-reset-eye2', 'rz-reset-confirm']] as const) {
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
    元素('rz-reg-consent')?.addEventListener('change', event => { const 输入 = event.target as HTMLInputElement; 状态.同意条款 = 输入.checked; 同步勾选外观(输入); 同步提交钮(); });
    元素('rz-feidalu-consent')?.addEventListener('change', event => { const 输入 = event.target as HTMLInputElement; 状态.非大陆同意 = 输入.checked; 同步勾选外观(输入); 同步提交钮(); });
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
    元素('rz-reset')?.addEventListener('submit', event => { event.preventDefault(); 提交找回(); });
    元素('rz-error-retry')?.addEventListener('click', () => {
      if (状态.模式 === '登录') void 提交登录();
      else if (状态.模式 === '注册' || 状态.模式 === '非大陆') void 提交注册();
      else void 提交重置();
    });
    元素('rz-error-close')?.addEventListener('click', 清错误);
    元素('rz-captcha-close')?.addEventListener('click', 关人机);
    元素('rz-captcha-refresh')?.addEventListener('click', () => 开人机(状态.人机用途));
    元素('rz-captcha-skip')?.addEventListener('click', () => void 跳过人机());
    const 换一张 = (): void => { if (!状态.发送中) 开人机(状态.人机用途); };
    元素('rz-captcha-img')?.addEventListener('click', 换一张);
    元素('rz-captcha-img')?.addEventListener('keydown', event => {
      if (event.key !== 'Enter' && event.key !== ' ') return;
      event.preventDefault();
      换一张();
    });
    元素('rz-captcha-form')?.addEventListener('submit', event => { event.preventDefault(); void 提交人机(); });
    元素('rz-captcha')?.addEventListener('pointerdown', event => {
      if (event.target !== 元素('rz-captcha')) return;
      event.preventDefault();
      关人机();
    });
    元素('rz-captcha')?.addEventListener('keydown', event => {
      if (event.key !== 'Tab') return;
      const 模 = 元素('rz-captcha');
      if (!模) return;
      const 可焦 = [...模.querySelectorAll<HTMLElement>('button, input, [tabindex]:not([tabindex="-1"])')].filter(节点 => !节点.hasAttribute('disabled') && !节点.hidden);
      if (可焦.length === 0) return;
      const 首 = 可焦[0];
      const 末 = 可焦[可焦.length - 1];
      const 当前 = document.activeElement;
      if (event.shiftKey && 当前 === 首) { event.preventDefault(); 末.focus(); return; }
      if (!event.shiftKey && 当前 === 末) { event.preventDefault(); 首.focus(); }
    });
    元素<HTMLInputElement>('rz-captcha-answer')?.addEventListener('input', event => {
      const 输入 = event.target as HTMLInputElement;
      const 净化 = 输入.value.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 人机答案长度);
      if (输入.value !== 净化) 输入.value = 净化;
      同步人机钮();
    });
     for (const [编号, 值] of [['rz-character-lucia', 'lucia'], ['rz-character-jason', 'jason']] as const) {
      元素(编号)?.addEventListener('click', () => {
        for (const [另一个, 另一个值] of [['rz-character-lucia', 'lucia'], ['rz-character-jason', 'jason']] as const) {
          const 钮 = 元素(另一个);
          钮?.classList.toggle('活', 另一个值 === 值);
          钮?.setAttribute('aria-checked', 另一个值 === 值 ? 'true' : 'false');
        }
        写本地('leonida.character', 值);
      });
    }
    window.addEventListener('resize', () => { 关闭浮层(); 排定槽高(); });
    document.addEventListener('keydown', event => {
      if (!状态.已开 || event.key !== 'Escape') return;
      if (元素('rz-terms')?.classList.contains('开')) { 关条款(); return; }
      if (元素('rz-captcha')?.classList.contains('开')) { 关人机(); return; }
      if (元素('rz-terms')?.classList.contains('收') || 元素('rz-captcha')?.classList.contains('收')) { return; }
      if (有展开下拉() || 元素('rz-calendar-pop')) { 关闭浮层(); return; }
      event.preventDefault();
      event.stopPropagation();
      请求关闭();
    });
    元素('rz-close')?.addEventListener('click', 请求关闭);
  }

  return {
    绑定(): void {
      元素<HTMLInputElement>('rz-feidalu-tel')?.setAttribute('maxlength', String(15 + 区号最长字符()));
      写位置(状态.模式);
      挂载滚动条();
      绑定输入();
      绑定按钮();
    },
    打开(模式: 认证模式 = '登录', 来源: 认证来源 = '入口'): void {
      退场序号 += 1;
      状态.来源 = 来源;
      同步关闭钮(来源);
      const 屏 = 元素('auth-screen');
      const 首开 = 屏?.classList.contains('hidden') ?? true;
      屏?.classList.remove('hidden');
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
      切面板(模式, 首开);
      定槽高();
      回填记住账号();
      if (模式 === '找回') 回填找回电话();
      回填角色();
      注册生日.回显();
      非大陆生日.回显();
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
      收尾();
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
