import { 取文本 } from '../locales/index.js';

export type 生日日 = { 年: number; 月: number; 日: number };
export type 生日三段 = { 年: number | null; 月: number | null; 日: number | null };
export type 生日格 = 生日日 & { 本月: boolean };
export type 出生日期段 = { 年: HTMLInputElement; 月: HTMLInputElement; 日: HTMLInputElement };

export type 出生日期属性 = {
  段: 出生日期段;
  组: HTMLElement;
  日历钮: HTMLButtonElement;
  编号前缀: string;
  最早?: 生日日;
  最晚?: () => 生日日;
  值?: string;
  变更?: (值: string) => void;
};

export type 出生日期控制器 = {
  取值(): string;
  设值(值: string): void;
  回显(): void;
  关闭浮层(): void;
  销毁(): void;
};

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

export function 内合生日(年: number, 月: number, 日: number, 今天: Date = new Date(), 最早: 生日日 = 生日最早, 最晚: 生日日 = 生日最晚(今天)): boolean {
  if (!Number.isInteger(年) || !Number.isInteger(月) || !Number.isInteger(日)) return false;
  if (月 < 1 || 月 > 12 || 日 < 1 || 日 > 月内天数(年, 月)) return false;
  const 键 = 生日键({ 年, 月, 日 });
  return 键 >= 生日键(最早) && 键 <= 生日键(最晚);
}

export function 夹进生日范围(值: 生日日, 今天: Date = new Date(), 最早: 生日日 = 生日最早, 最晚: 生日日 = 生日最晚(今天)): 生日日 {
  const 修正 = { 年: 值.年, 月: 值.月, 日: Math.min(值.日, 月内天数(值.年, 值.月)) };
  if (生日键(修正) < 生日键(最早)) return { ...最早 };
  return 生日键(修正) > 生日键(最晚) ? { ...最晚 } : 修正;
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

export function 格式化日期(年: number, 月: number, 日: number): string {
  return `${String(年).padStart(4, '0')}-${String(月).padStart(2, '0')}-${String(日).padStart(2, '0')}`;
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
const 日历拦截键 = new Set(['Escape', 'Tab', 'ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Home', 'End', 'PageUp', 'PageDown', 'a', 'd', 'w', 's']);
const 滚轮阈值 = 50;

export function 挂载出生日期选择器(属性: 出生日期属性): 出生日期控制器 {
  if (!属性 || typeof 属性 !== 'object') throw new TypeError('出生日期选择器缺少属性');
  if (!属性.段 || typeof 属性.段 !== 'object') throw new TypeError('出生日期选择器缺少段元素');
  const 校验元素 = (值: unknown, 名称: string): void => {
    if (typeof 值 !== 'object' || 值 === null || typeof (值 as { addEventListener?: unknown }).addEventListener !== 'function') {
      throw new TypeError(`出生日期选择器 ${名称} 不是可绑定元素`);
    }
  };
  校验元素(属性.组, '组');
  校验元素(属性.日历钮, '日历钮');
  if (typeof (属性.日历钮 as { setAttribute?: unknown }).setAttribute !== 'function') throw new TypeError('出生日期选择器 日历钮 不是按钮');
  for (const 名 of 段名表) {
    const 元素 = 属性.段[名];
    校验元素(元素, `段.${名}`);
    if (typeof (元素 as { value?: unknown }).value !== 'string' || typeof (元素 as { classList?: unknown }).classList !== 'object' || typeof (元素 as { setAttribute?: unknown }).setAttribute !== 'function' || typeof (元素 as { focus?: unknown }).focus !== 'function') {
      throw new TypeError(`出生日期选择器 段.${名} 不是输入框`);
    }
  }
  if (typeof 属性.编号前缀 !== 'string' || 属性.编号前缀.length === 0) throw new TypeError('出生日期选择器 编号前缀 不是字符串');
  if (typeof (属性.组 as { closest?: unknown }).closest !== 'function') throw new TypeError('出生日期选择器 组 不支持 closest');
  if (typeof (属性.变更 as unknown) !== 'undefined' && typeof 属性.变更 !== 'function') throw new TypeError('出生日期选择器 变更 不是函数');
  const 最早 = 属性.最早 ?? 生日最早;
  const 取最晚 = (): 生日日 => 属性.最晚?.() ?? 生日最晚();
  const 解析初值 = 解析生日串(属性.值 ?? '');
  const 初日 = 解析初值.年 !== null && 解析初值.月 !== null && 解析初值.日 !== null
    ? { 年: 解析初值.年, 月: 解析初值.月, 日: 解析初值.日 }
    : null;
  const 初日有效 = 初日 !== null && 内合当前(初日) ? 初日 : null;
  const 机: 生日机 = {
    确认: 初日有效 ?? { 年: null, 月: null, 日: null },
    输入: { 年: '', 月: '', 日: '' },
    已处理: false,
    离开过: false,
    焦点: 初日有效 ?? 取最晚(),
    查看: { 年: (初日有效 ?? 取最晚()).年, 月: (初日有效 ?? 取最晚()).月 }
  };
  let 日历窗: HTMLElement | null = null;
  let 日历遮: HTMLElement | null = null;
  let 滚轮累计 = 0;

  function 整段填入(): boolean {
    return 机.确认.年 !== null && 机.确认.月 !== null && 机.确认.日 !== null;
  }

  function 内合当前(值: 生日日): boolean {
    return 内合生日(值.年, 值.月, 值.日, new Date(), 最早, 取最晚());
  }

  function 生日可用(): boolean {
    return 整段填入() && 内合当前({ 年: 机.确认.年 as number, 月: 机.确认.月 as number, 日: 机.确认.日 as number });
  }

  function 取值(): string {
    return 生日可用() ? 生日串(机.确认) : '';
  }

  function 段出错(名: 生日段名): boolean {
    if (!机.已处理) return false;
    const 最晚 = 取最晚();
    const 值 = 机.确认[名];
    if (值 === null) return 机.离开过 && 机.输入[名] === '';
    if (名 === '年') return 值 < 最早.年 || 值 > 最晚.年;
    if (名 === '月') {
      if (值 < 1 || 值 > 12) return true;
      if (机.确认.年 === 最晚.年 && 值 > 最晚.月) return true;
      return 机.确认.年 === 最早.年 && 值 < 最早.月;
    }
    if (值 < 1) return true;
    const 月合法 = 机.确认.月 !== null && 机.确认.月 >= 1 && 机.确认.月 <= 12;
    const 本月 = 机.确认.年 !== null && 月合法 ? 月内天数(机.确认.年, 机.确认.月 as number) : 31;
    if (值 > 本月) return true;
    if (机.确认.年 === 最晚.年 && 机.确认.月 === 最晚.月 && 值 > 最晚.日) return true;
    return 机.确认.年 === 最早.年 && 机.确认.月 === 最早.月 && 值 < 最早.日;
  }

  function 段范围(名: 生日段名): { 下: number; 上: number } {
    const 最晚 = 取最晚();
    if (名 === '年') return { 下: 最早.年, 上: 最晚.年 };
    if (名 === '月') return { 下: 机.确认.年 === 最早.年 ? 最早.月 : 1, 上: 机.确认.年 === 最晚.年 ? 最晚.月 : 12 };
    const 下 = 机.确认.年 === 最早.年 && 机.确认.月 === 最早.月 ? 最早.日 : 1;
    const 本月 = 机.确认.年 !== null && 机.确认.月 !== null ? 月内天数(机.确认.年, 机.确认.月) : 31;
    const 上 = 机.确认.年 === 最晚.年 && 机.确认.月 === 最晚.月 ? 最晚.日 : 本月;
    return { 下, 上 };
  }

  function 回显(): void {
    for (const 名 of 段名表) {
      const 输入 = 属性.段[名];
      const 确认值 = 机.确认[名];
      const 文本 = 机.输入[名] !== '' ? 机.输入[名] : 确认值 === null ? '' : String(确认值).padStart(段数位[名], '0');
      if (输入.value !== 文本) 输入.value = 文本;
      const 错 = 段出错(名);
      输入.classList.toggle('错', 错);
      输入.setAttribute('aria-invalid', 错 ? 'true' : 'false');
    }
    const 有值 = 段名表.some(名 => 机.输入[名] !== '' || 机.确认[名] !== null);
    属性.组.closest('.rz-组')?.classList.toggle('有值', 有值);
  }

  let 上次发出: string | null = null;
  function 发出(): void {
    const 值 = 取值();
    if (值 === 上次发出) return;
    上次发出 = 值;
    属性.变更?.(值);
  }

  function 提交段(名: 生日段名, 值: number | null): void {
    机.确认[名] = 值;
    机.输入[名] = '';
    发出();
    回显();
  }

  function 聚焦段(名: 生日段名): void {
    const 输入 = 属性.段[名];
    输入.focus();
    输入.select();
  }

  function 步进(名: 生日段名, 步: number, 停留?: 生日段名): void {
    const 当前 = 机.确认[名];
    const 范围 = 段范围(名);
    const 新值 = 当前 === null ? (步 > 0 ? 范围.下 : 范围.上) : Math.min(Math.max(当前 + 步, 范围.下), 范围.上);
    提交段(名, 新值);
    聚焦段(停留 ?? 名);
  }

  function 移动焦点(名: 生日段名, 方向: number, 事件: KeyboardEvent): void {
    const 目标 = 段名表[段名表.indexOf(名) + 方向];
    if (!目标) return;
    const 输入 = 属性.段[名];
    const 文本 = 输入.value;
    const 在位 = 方向 > 0 ? (输入.selectionStart ?? 0) >= 文本.length : (输入.selectionEnd ?? 0) <= 0;
    if (!在位) return;
    事件.preventDefault();
    聚焦段(目标);
  }

  function 按键(名: 生日段名, 事件: KeyboardEvent): void {
    const 路径: Record<string, () => void> = {
      ArrowUp: () => 步进(名, 1),
      ArrowDown: () => 步进(名, -1),
      PageUp: () => 步进('年', 1, 名),
      PageDown: () => 步进('年', -1, 名),
      ArrowRight: () => 移动焦点(名, 1, 事件),
      ArrowLeft: () => 移动焦点(名, -1, 事件)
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

  function 输入(名: 生日段名, 原文: string): void {
    机.已处理 = true;
    const 数字 = String(原文 ?? '').replace(/\D/g, '').slice(-段数位[名]);
    机.输入[名] = 数字;
    const 元素 = 属性.段[名];
    if (元素.value !== 数字) 元素.value = 数字;
    if (数字 === '') {
      提交段(名, null);
      return;
    }
    if (数字.length === 段数位[名]) {
      提交段(名, Number(数字));
      const 下一名 = 名 === '年' ? '月' : 名 === '月' ? '日' : null;
      if (下一名) 聚焦段(下一名);
      return;
    }
    回显();
    发出();
  }

  function 失焦(名: 生日段名, 去向: EventTarget | null): void {
    if (机.输入[名] !== '') 提交段(名, Number(机.输入[名]));
    if (!(去向 instanceof Node) || !属性.组.contains(去向)) {
      机.离开过 = true;
      回显();
    }
  }

  function 粘贴(事件: ClipboardEvent): void {
    const 值 = 解析粘贴生日(事件.clipboardData?.getData('text') ?? '');
    if (!值) return;
    事件.preventDefault();
    机.已处理 = true;
    机.确认 = { 年: 值.年, 月: 值.月, 日: 值.日 };
    机.输入 = { 年: '', 月: '', 日: '' };
    发出();
    回显();
  }

  function 点组(事件: MouseEvent): void {
    if ((事件.target as HTMLElement).tagName === 'INPUT') return;
    const 空 = 段名表.find(名 => 机.确认[名] === null && 机.输入[名] === '');
    聚焦段(空 ?? '年');
  }

  function 夹进范围(值: 生日日): 生日日 {
    return 夹进生日范围(值, new Date(), 最早, 取最晚());
  }

  function 移动焦点日(窗: HTMLElement, 天数: number): void {
    const 当 = new Date(机.焦点.年, 机.焦点.月 - 1, 机.焦点.日 + 天数);
    const 新值 = 夹进范围({ 年: 当.getFullYear(), 月: 当.getMonth() + 1, 日: 当.getDate() });
    机.焦点 = 新值;
    机.查看 = { 年: 新值.年, 月: 新值.月 };
    渲染(窗)?.focus();
  }

  function 焦点翻月(窗: HTMLElement, 步: number): void {
    const 最晚 = 取最晚();
    const 下键 = 最早.年 * 12 + 最早.月 - 1;
    const 上键 = 最晚.年 * 12 + 最晚.月 - 1;
    const 当前键 = 机.查看.年 * 12 + 机.查看.月 - 1;
    const 新键 = Math.min(Math.max(当前键 + 步, 下键), 上键);
    const 新值 = 月推移(Math.floor(新键 / 12), (新键 % 12) + 1, 0);
    机.查看 = { 年: 新值.年, 月: 新值.月 };
    机.焦点 = 夹进范围({ 年: 新值.年, 月: 新值.月, 日: Math.min(机.焦点.日, 月内天数(新值.年, 新值.月)) });
    渲染(窗)?.focus();
  }

  function 日历键(窗: HTMLElement, 事件: KeyboardEvent): void {
    if (事件.key === 'Escape') {
      事件.preventDefault();
      事件.stopPropagation();
      关闭浮层();
      属性.日历钮.focus();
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
      移动焦点日(窗, 移格);
      return;
    }
    if (事件.key === 'Home' || 事件.key === 'End') {
      事件.preventDefault();
      移动焦点日(窗, 事件.key === 'Home' ? 1 - 机.焦点.日 : 月内天数(机.焦点.年, 机.焦点.月) - 机.焦点.日);
      return;
    }
    if (事件.key === 'PageUp' || 事件.key === 'PageDown') {
      事件.preventDefault();
      const 步 = 事件.key === 'PageUp' ? -1 : 1;
      焦点翻月(窗, 事件.shiftKey ? 步 * 12 : 步);
    }
  }

  function 滚轮(窗: HTMLElement, 事件: WheelEvent): void {
    if (窗.scrollHeight > 窗.clientHeight) return;
    事件.preventDefault();
    滚轮累计 += 事件.deltaY;
    if (Math.abs(滚轮累计) < 滚轮阈值) return;
    const 步 = 滚轮累计 > 0 ? 1 : -1;
    滚轮累计 = 0;
    焦点翻月(窗, 步);
  }

  function 选日(值: 生日日): void {
    if (!内合当前(值)) return;
    机.确认 = { 年: 值.年, 月: 值.月, 日: 值.日 };
    机.输入 = { 年: '', 月: '', 日: '' };
    机.已处理 = true;
    发出();
    回显();
    关闭浮层();
    属性.日历钮.focus();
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

  function 渲染(窗: HTMLElement): HTMLButtonElement | null {
    const 最晚 = 取最晚();
    const 选 = 整段填入() ? { 年: 机.确认.年 as number, 月: 机.确认.月 as number, 日: 机.确认.日 as number } : null;
    窗.replaceChildren();
    const 顶 = document.createElement('div');
    顶.className = 'rz-历顶';
    const 查看键 = 机.查看.年 * 12 + 机.查看.月 - 1;
    const 最下键 = 最早.年 * 12 + 最早.月 - 1;
    const 最上键 = 最晚.年 * 12 + 最晚.月 - 1;
    const 上年钮 = 造翻页钮('M11 7l-5 5 5 5M18 7l-5 5 5 5', 取文本('认证.上一年'), 查看键 <= 最下键, () => 焦点翻月(窗, -12));
    const 上月钮 = 造翻页钮('M15 5l-7 7 7 7', 取文本('认证.上一月'), 查看键 <= 最下键, () => 焦点翻月(窗, -1));
    const 下月钮 = 造翻页钮('M9 5l7 7-7 7', 取文本('认证.下一月'), 查看键 >= 最上键, () => 焦点翻月(窗, 1));
    const 下年钮 = 造翻页钮('M13 7l5 5-5 5M6 7l5 5-5 5', 取文本('认证.下一年'), 查看键 >= 最上键, () => 焦点翻月(窗, 12));
    const 年月 = document.createElement('span');
    年月.className = 'rz-历年月';
    年月.id = `${属性.编号前缀}-日历年月`;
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
      const 可点 = 内合当前(项);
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
      钮.addEventListener('click', () => 选日({ 年: 项.年, 月: 项.月, 日: 项.日 }));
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
    今钮.disabled = !内合当前(最晚);
    今钮.addEventListener('click', () => {
      if (!内合当前(最晚)) return;
      if (机.查看.年 === 最晚.年 && 机.查看.月 === 最晚.月) { 选日(最晚); return; }
      焦点翻月(窗, 最晚.年 * 12 + 最晚.月 - 1 - 查看键);
    });
    const 完钮 = document.createElement('button');
    完钮.type = 'button';
    完钮.className = 'rz-历脚钮 rz-历脚主';
    完钮.textContent = 取文本('认证.完成');
    完钮.setAttribute('aria-label', 取文本('认证.完成'));
    完钮.addEventListener('click', () => {
      关闭浮层();
      属性.日历钮.focus();
    });
    脚.append(今钮, 完钮);
    窗.append(脚);
    return 焦点钮;
  }

  function 关闭浮层(): void {
    日历窗?.parentElement?.remove();
    日历遮?.remove();
    日历窗 = null;
    日历遮 = null;
    属性.日历钮.setAttribute('aria-expanded', 'false');
  }

  function 打开日历(): void {
    const 钮 = 属性.日历钮;
    关闭浮层();
    const 起 = 夹进范围(整段填入() ? { 年: 机.确认.年 as number, 月: 机.确认.月 as number, 日: 机.确认.日 as number } : 取最晚());
    机.焦点 = 起;
    机.查看 = { 年: 起.年, 月: 起.月 };
    滚轮累计 = 0;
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
    窗.addEventListener('wheel', (事件) => 滚轮(窗, 事件), { passive: false });
    遮.append(窗);
    document.body.append(遮);
    日历遮 = 遮;
    日历窗 = 窗;
    钮.setAttribute('aria-expanded', 'true');
    渲染(窗)?.focus();
  }

  function 设值(值: string): void {
    const 解析 = 解析生日串(值);
    const 日 = 解析.年 !== null && 解析.月 !== null && 解析.日 !== null && 内合当前({ 年: 解析.年, 月: 解析.月, 日: 解析.日 })
      ? { 年: 解析.年, 月: 解析.月, 日: 解析.日 }
      : null;
    机.确认 = 日 ?? { 年: null, 月: null, 日: null };
    机.输入 = { 年: '', 月: '', 日: '' };
    机.已处理 = false;
    机.离开过 = false;
    回显();
  }

  const 窗口键 = (事件: KeyboardEvent): void => {
    if (!日历窗) return;
    if (!日历拦截键.has(事件.key)) return;
    if (事件.key !== 'Escape' && !(事件.target instanceof Node && 日历窗.contains(事件.target))) return;
    日历键(日历窗, 事件);
  };

  type 段监听 = { 输入: () => void; 聚焦: () => void; 失焦: (事件: FocusEvent) => void; 按键: (事件: KeyboardEvent) => void };
  const 段监听表: Partial<Record<生日段名, 段监听>> = {};
  for (const 名 of 段名表) {
    const 元素 = 属性.段[名];
    const 监听: 段监听 = {
      输入: () => 输入(名, 元素.value),
      聚焦: () => 元素.select(),
      失焦: (事件) => 失焦(名, 事件.relatedTarget),
      按键: (事件) => 按键(名, 事件)
    };
    段监听表[名] = 监听;
    元素.addEventListener('input', 监听.输入);
    元素.addEventListener('focus', 监听.聚焦);
    元素.addEventListener('blur', 监听.失焦);
    元素.addEventListener('keydown', 监听.按键);
    元素.addEventListener('paste', 粘贴);
  }
  const 日历钮点击 = (事件: Event): void => {
    事件.stopPropagation();
    if (日历窗) 关闭浮层();
    else 打开日历();
  };
  属性.组.addEventListener('click', 点组);
  属性.日历钮.addEventListener('click', 日历钮点击);
  window.addEventListener('keydown', 窗口键, true);
  回显();

  return {
    取值,
    设值,
    回显,
    关闭浮层,
    销毁(): void {
      关闭浮层();
      window.removeEventListener('keydown', 窗口键, true);
      属性.日历钮.removeEventListener('click', 日历钮点击);
      for (const 名 of 段名表) {
        const 元素 = 属性.段[名];
        const 监听 = 段监听表[名];
        if (!监听) continue;
        元素.removeEventListener('input', 监听.输入);
        元素.removeEventListener('focus', 监听.聚焦);
        元素.removeEventListener('blur', 监听.失焦);
        元素.removeEventListener('keydown', 监听.按键);
        元素.removeEventListener('paste', 粘贴);
      }
      属性.组.removeEventListener('click', 点组);
    }
  };
}
