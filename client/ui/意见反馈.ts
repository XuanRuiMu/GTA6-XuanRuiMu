import type { App } from 'vue';
import { 记录静默异常 } from '../../shared/domain/静默异常.js';
import type { 反馈视图, 反馈玩家状态 } from '../../shared/domain/反馈领域.js';
import {
  反馈列表上限,
  解析反馈列表结果,
  解析反馈撤回结果
} from '../../shared/domain/反馈领域.js';

export type 反馈类别 = '缺陷' | '建议' | '其他';

export const 反馈类别表: ReadonlyArray<{ 值: 反馈类别; 标题键: string }> = [
  { 值: '缺陷', 标题键: '设置.反馈.缺陷' },
  { 值: '建议', 标题键: '设置.反馈.建议' },
  { 值: '其他', 标题键: '设置.反馈.其他' }
];

export const 反馈正文最长 = 2000;
export const 反馈联系最长 = 64;
export const 反馈画面最长 = 64;
export const 相册存储键 = 'leonida.mulanjiyuan';

const 正文非法字符 = /[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f-\u009f\u200b-\u200f\u202a-\u202e\u2060-\u2064\ufeff]/g;

export type 反馈载荷 = { 类别: 反馈类别; 正文: string; 联系?: string; 画面?: string; 客户端时间: number };

export type 反馈状态 =
  | { 种类: '待提交' }
  | { 种类: '提交中' }
  | { 种类: '已收到'; 编号: string }
  | { 种类: '失败'; 文案键: string; 原因: string; 剩余毫秒: number | null };

export interface 相册条目 { id: string; image: string; createdAt: number }

export function 规范化反馈正文(值: unknown): string {
  if (typeof 值 !== 'string') return '';
  return 值.replace(正文非法字符, '');
}

export function 反馈字数(正文: unknown): number {
  return [...规范化反馈正文(正文)].length;
}

export function 可提交反馈(类别: unknown, 正文: unknown): boolean {
  if (!反馈类别表.some(项 => 项.值 === 类别)) return false;
  const 字数 = [...规范化反馈正文(正文).trim()].length;
  return 字数 >= 1 && 字数 <= 反馈正文最长;
}

export function 规范化联系(值: unknown): string {
  if (typeof 值 !== 'string') return '';
  return 值.replace(/[\u0000-\u001f\u007f-\u009f]/g, '').trim().slice(0, 反馈联系最长);
}

export function 画面合法(值: unknown): 值 is string {
  return typeof 值 === 'string' && 值.length > 0 && 值.length <= 反馈画面最长 && !/[\u0000-\u001f\s]/.test(值);
}

export function 生成反馈载荷(类别: unknown, 正文: unknown, 联系: unknown, 画面: unknown, 时刻 = Date.now()): 反馈载荷 | null {
  if (!可提交反馈(类别, 正文)) return null;
  const 载荷: 反馈载荷 = { 类别: 类别 as 反馈类别, 正文: 规范化反馈正文(正文).trim(), 客户端时间: 时刻 };
  const 联系值 = 规范化联系(联系);
  if (联系值) 载荷.联系 = 联系值;
  if (画面合法(画面)) 载荷.画面 = 画面;
  return 载荷;
}

export function 失败文案键(原因: unknown, 有剩余毫秒: boolean): string {
  if (有剩余毫秒 || 原因 === '反馈过于频繁') return '设置.反馈.限流';
  if (原因 === '未认证') return '设置.反馈.未认证';
  if (原因 === '断线') return '设置.反馈.断线';
  return '设置.反馈.参数错误';
}

export function 剩余秒数(毫秒: unknown): number {
  const 数 = Number(毫秒);
  if (!Number.isFinite(数) || 数 <= 0) return 0;
  return Math.max(1, Math.ceil(数 / 1000));
}

export function 解析相册(原文: unknown): 相册条目[] {
  if (typeof 原文 !== 'string' || !原文) return [];
  try {
    const 列表 = JSON.parse(原文) as unknown;
    if (!Array.isArray(列表)) return [];
    return 列表
      .filter((项): 项 is Record<string, unknown> => Boolean(项) && typeof 项 === 'object' && !Array.isArray(项))
      .filter(项 => typeof 项.id === 'string' && typeof 项.image === 'string' && Number.isFinite(Number(项.createdAt)))
      .map(项 => ({ id: String(项.id), image: String(项.image), createdAt: Number(项.createdAt) }))
      .filter(项 => 画面合法(项.id))
      .sort((甲, 乙) => 乙.createdAt - 甲.createdAt);
  } catch { return []; }
}

export function 类别文案键(类别: 反馈类别): string {
  return 反馈类别表.find(项 => 项.值 === 类别)?.标题键 ?? '设置.反馈.其他';
}

export function 状态文案键(状态: 反馈玩家状态): string {
  return `设置.反馈.状态.${状态}`;
}

export function 撤回失败文案键(原因: unknown): string {
  if (原因 === '反馈已处理') return '设置.反馈.撤回被拒.已处理';
  if (原因 === '反馈不存在') return '设置.反馈.撤回被拒.不存在';
  if (原因 === '反馈过于频繁') return '设置.反馈.撤回被拒.频繁';
  if (原因 === '未认证') return '设置.反馈.撤回被拒.未认证';
  return '设置.反馈.撤回被拒.参数不合法';
}

export function 反馈时间文本(毫秒: number, 语言?: string): string {
  const 时刻 = Number(毫秒);
  if (!Number.isFinite(时刻) || 时刻 < 0) return '';
  const 日期 = new Date(时刻);
  if (Number.isNaN(日期.getTime())) return '';
  try {
    return 日期.toLocaleString(语言, { month: 'numeric', day: 'numeric', hour: '2-digit', minute: '2-digit' });
  } catch {
    return 日期.toISOString().slice(0, 16).replace('T', ' ');
  }
}

export type 反馈发送端 = { 发送(type: string, payload: Record<string, unknown>): void; socket?: WebSocket | null; 会话令牌?: string | null };

export const 反馈等待毫秒 = 8000;
export const 认证重试上限 = 3;
export const 认证重试间隔毫秒 = 1500;
export const 认证重试总时长毫秒 = 6000;
export const 刷新防抖毫秒 = 800;

export type 列表待发原因 = '断线' | '等待认证' | null;

export function 列表待发原因(连接开着: boolean): 列表待发原因 {
  return 连接开着 ? null : '断线';
}

export function 世界已认证(发送端: 反馈发送端 | null): boolean {
  return Boolean(发送端 && typeof 发送端.会话令牌 === 'string' && 发送端.会话令牌.length > 0);
}

export function 连接可用(发送端: 反馈发送端 | null): boolean {
  const 套接字 = 发送端?.socket ?? null;
  return Boolean(套接字) && 套接字!.readyState === 1;
}

export type 意见反馈选项 = {
  取文本(键: string): string;
  订阅语言(回调: () => void): () => void;
  发送(): 反馈发送端 | null;
  相册(): 相册条目[];
  更新未读?(未读: number): void;
};

function 建<K extends keyof HTMLElementTagNameMap>(标签名: K, 类名 = ''): HTMLElementTagNameMap[K] {
  const 元 = document.createElement(标签名);
  if (类名) 元.className = 类名;
  return 元;
}

function 文案(选项: 意见反馈选项, 键: string): string { return 选项.取文本(键); }

export type 意见反馈控制器 = { 元素(): HTMLElement; 刷新文案(): void; 刷新列表(): void; 销毁(): void };

type 列表阶段 = '空闲' | '加载中' | '就绪' | '失败';

type 反馈下拉选项 = { 值: string; 文案: string };
type 反馈下拉控制器 = { 触发器: HTMLElement; 刷新(): void; 设禁用(禁用: boolean): void; 销毁(): void };

function 创建反馈下拉(
  编号: string,
  无障碍标签: () => string,
  取选项: () => 反馈下拉选项[],
  取值: () => string,
  变更: (选择: 反馈下拉选项) => void
): 反馈下拉控制器 {
  const 容器 = document.createElement('span');
  容器.className = '反馈下拉挂载';
  let 当前禁用 = false;
  const 建最小触发器 = (): 反馈下拉控制器 => {
    const 触发器 = document.createElement('button');
    触发器.type = 'button';
    触发器.id = 编号;
    触发器.className = '控件-下拉触发器 自绘下拉-触发器';
    容器.appendChild(触发器);
    let 禁用 = 当前禁用;
    const 刷新 = () => {
      const 命中 = 取选项().find(项 => 项.值 === 取值());
      触发器.textContent = 命中?.文案 ?? '';
      触发器.setAttribute('aria-label', 无障碍标签());
      触发器.disabled = 禁用;
    };
    刷新();
    return {
      get 触发器() { return 触发器; },
      刷新,
      设禁用: (值: boolean) => { 禁用 = 值; 刷新(); },
      销毁: () => { 容器.remove(); }
    };
  };
  const 真实环境 = typeof window !== 'undefined' && typeof (window as { matchMedia?: unknown }).matchMedia === 'function';
  if (!真实环境) return 建最小触发器();
  let 当前选项: 反馈下拉选项[] = [];
  let 当前模型值 = '';
  let 当前标签 = '';
  let 应用: App | null = null;
  let 回退: 反馈下拉控制器 | null = null;
  let 已销毁 = false;
  let 同步引用: (() => void) | null = null;
  const 同步 = () => {
    当前选项 = 取选项().map(项 => ({ 值: 项.值, 文案: 项.文案 }));
    当前模型值 = 取值();
    当前标签 = 无障碍标签();
    同步引用?.();
  };
  同步();
  void Promise.all([import('vue'), import('./控件/控件下拉.vue')]).then(([vue, 模块]) => {
    if (已销毁) return;
    const { createApp, h, ref } = vue;
    const 选项列表 = ref(当前选项);
    const 模型值 = ref(当前模型值);
    const 禁用值 = ref(当前禁用);
    const 标签 = ref(当前标签);
    同步引用 = () => {
      选项列表.value = 当前选项;
      模型值.value = 当前模型值;
      禁用值.value = 当前禁用;
      标签.value = 当前标签;
    };
    应用 = createApp({
      setup() {
        return () => h(模块.default, {
          id: 编号,
          模型值: 模型值.value,
          选项: 选项列表.value,
          无障碍标签: 标签.value,
          禁用: 禁用值.value,
          'onUpdate:模型值': (值: string) => {
            当前模型值 = 值;
            模型值.value = 值;
            const 命中 = 取选项().find(项 => 项.值 === 值);
            if (命中) 变更(命中);
          }
        });
      }
    });
    应用.mount(容器);
  }).catch((错误) => {
    记录静默异常('反馈', '控件下拉加载失败', 错误, { 频控: 60 });
    if (!已销毁) 回退 = 建最小触发器();
  });
  return {
    get 触发器() { return 容器.querySelector<HTMLElement>('.控件-下拉触发器') ?? 容器; },
    刷新: () => { if (回退) 回退.刷新(); else 同步(); },
    设禁用: (值: boolean) => { 当前禁用 = 值; if (回退) 回退.设禁用(值); else 同步引用?.(); },
    销毁: () => {
      已销毁 = true;
      回退?.销毁();
      回退 = null;
      应用?.unmount();
      应用 = null;
      容器.remove();
    }
  };
}

export function 挂载意见反馈(选项: 意见反馈选项): 意见反馈控制器 {
  const 类别标题 = 建('h3');
  let 当前类别 = 反馈类别表[0]?.值 ?? '';
  const 类别控件 = 创建反馈下拉(
    'rz-feedback-category',
    () => 文案(选项, '设置.反馈.类别'),
    () => 反馈类别表.map(项 => ({ 值: 项.值, 文案: 文案(选项, 项.标题键) })),
    () => 当前类别,
    (选择) => {
      当前类别 = 选择.值 as 反馈类别;
      if (状态.种类 !== '提交中') { 状态 = { 种类: '待提交' }; 渲染状态(); }
    }
  );

  const 正文标题 = 建('h3');
  const 正文输入 = 建('textarea', 'rz-域 意见反馈-正文');
  正文输入.id = 'rz-feedback-body';
  正文输入.rows = 5;
  正文输入.maxLength = 反馈正文最长;

  const 字数 = 建('span', '意见反馈-字数');
  字数.id = 'rz-feedback-count';
  字数.setAttribute('aria-live', 'polite');

  const 联系标题 = 建('h3');
  const 联系输入 = 建('input', 'rz-域');
  联系输入.id = 'rz-feedback-contact';
  联系输入.type = 'text';
  联系输入.autocomplete = 'off';

  const 画面标题 = 建('h3');
  let 当前画面 = '';
  let 相册条目们: 相册条目[] = [];
  const 画面控件 = 创建反馈下拉(
    'rz-feedback-shot',
    () => 文案(选项, '设置.反馈.画面'),
    () => [
      { 值: '', 文案: 文案(选项, 相册条目们.length ? '设置.反馈.不附画面' : '设置.反馈.相册为空') },
      ...相册条目们.map((项, 索引) => ({ 值: 项.id, 文案: `${文案(选项, '设置.反馈.画面序号')} ${索引 + 1}` }))
    ],
    () => 当前画面,
    (选择) => {
      当前画面 = 选择.值;
      同步预览();
      if (状态.种类 !== '提交中') { 状态 = { 种类: '待提交' }; 渲染状态(); }
    }
  );
  const 画面预览 = 建('img', '意见反馈-预览');
  画面预览.id = 'rz-feedback-preview';
  画面预览.alt = '';
  画面预览.hidden = true;
  const 画面说明 = 建('p', 'settings-note');
  画面说明.id = 'rz-feedback-shot-note';

  const 提交钮 = 建('button', 'rz-主钮 意见反馈-提交');
  提交钮.id = 'rz-feedback-submit';
  提交钮.type = 'button';

  const 错误行 = 建('p', 'rz-错 意见反馈-错');
  错误行.id = 'rz-feedback-error';
  错误行.setAttribute('role', 'alert');
  错误行.hidden = true;

  const 徽章 = 建('div', '意见反馈-徽章');
  徽章.id = 'rz-feedback-badge';
  徽章.setAttribute('role', 'status');
  徽章.hidden = true;

  const 说明 = 建('p', 'settings-note');
  说明.id = 'rz-feedback-note';

  const 列表标题 = 建('h3');
  列表标题.id = 'rz-feedback-list-title';
  const 未读徽章 = 建('span', '意见反馈-未读');
  未读徽章.id = 'rz-feedback-unread';
  未读徽章.setAttribute('aria-live', 'polite');
  未读徽章.hidden = true;
  const 刷新钮 = 建('button', '意见反馈-刷新');
  刷新钮.id = 'rz-feedback-refresh';
  刷新钮.type = 'button';
  const 列表头 = 建('div', '意见反馈-列表头');
  列表头.append(列表标题, 未读徽章, 刷新钮);

  const 列表提示 = 建('p', 'settings-note 意见反馈-列表提示');
  列表提示.id = 'rz-feedback-list-note';
  列表提示.setAttribute('aria-live', 'polite');

  const 列表容器 = 建('ul', '意见反馈-列表');
  列表容器.id = 'rz-feedback-list';
  列表容器.hidden = true;

  const 列表区 = 建('section', '意见反馈-列表区');
  列表区.append(列表头, 列表提示, 列表容器);

  const 静态文案: Array<{ 元: HTMLElement; 键: string }> = [
    { 元: 类别标题, 键: '设置.反馈.类别' },
    { 元: 正文标题, 键: '设置.反馈.正文' },
    { 元: 联系标题, 键: '设置.反馈.联系方式' },
    { 元: 画面标题, 键: '设置.反馈.画面' },
    { 元: 说明, 键: '设置.反馈.说明' },
    { 元: 列表标题, 键: '设置.反馈.列表标题' },
    { 元: 刷新钮, 键: '设置.反馈.刷新' }
  ];

  const 根 = 建('div', '意见反馈');
  根.id = 'rz-feedback';
  根.append(类别标题, 类别控件.触发器, 正文标题, 正文输入, 字数, 联系标题, 联系输入, 画面标题, 画面控件.触发器, 画面预览, 画面说明, 说明, 提交钮, 错误行, 徽章, 列表区);

  let 状态: 反馈状态 = { 种类: '待提交' };
  let 收信者: ((事件: MessageEvent) => void) | null = null;
  let 挂着的套接字: WebSocket | null = null;
  let 解订阅: (() => void) | null = null;
  let 等待定时器: ReturnType<typeof setTimeout> | null = null;

  let 列表: 反馈视图[] = [];
  let 列表未读 = 0;
  let 列表阶段: 列表阶段 = '空闲';
  let 待发列表 = false;
  let 等认证定时器: ReturnType<typeof setTimeout> | null = null;
  let 认证重试次数 = 0;
  let 认证重试累计毫秒 = 0;
  let 刷新防抖定时器: ReturnType<typeof setTimeout> | null = null;
  let 强制刷新已排 = false;
  let 解挂关断: (() => void) | null = null;
  let 列表文案键 = '';
  let 列表定时器: ReturnType<typeof setTimeout> | null = null;
  const 撤回中 = new Set<string>();
  const 撤回定时器 = new Map<string, ReturnType<typeof setTimeout>>();
  const 行错误 = new Map<string, string>();
  const 已发已读 = new Set<string>();
  let 刷新定时器: ReturnType<typeof setTimeout> | null = null;

  function 同步画面列表(): void {
    相册条目们 = 选项.相册();
    const 旧值 = 当前画面;
    当前画面 = 相册条目们.some(项 => 项.id === 旧值) ? 旧值 : '';
    画面控件.刷新();
    画面控件.设禁用(相册条目们.length === 0 || 状态.种类 === '提交中');
    画面说明.textContent = 文案(选项, 相册条目们.length ? '设置.反馈.画面说明' : '设置.反馈.画面空说明');
    同步预览();
  }

  function 同步预览(): void {
    const 选中 = 相册条目们.find(项 => 项.id === 当前画面);
    画面预览.hidden = !选中;
    if (选中) 画面预览.src = 选中.image;
    else 画面预览.removeAttribute('src');
  }

  function 渲染字数(): void {
    字数.textContent = `${反馈字数(正文输入.value)} / ${反馈正文最长}`;
  }

  function 渲染状态(): void {
    const 提交中 = 状态.种类 === '提交中';
    const 可交 = 可提交反馈(当前类别, 正文输入.value) && !提交中;
    提交钮.disabled = !可交;
    提交钮.classList.toggle('控件-按钮--加载中', 提交中);
    提交钮.setAttribute('aria-busy', 提交中 ? 'true' : 'false');
    提交钮.textContent = 文案(选项, 提交中 ? '设置.反馈.提交中' : '设置.反馈.提交');
    类别控件.设禁用(状态.种类 === '提交中');
    正文输入.disabled = 状态.种类 === '提交中';
    联系输入.disabled = 状态.种类 === '提交中';
    画面控件.设禁用(相册条目们.length === 0 || 状态.种类 === '提交中');
    错误行.hidden = 状态.种类 !== '失败';
    徽章.hidden = 状态.种类 !== '已收到';
    if (状态.种类 === '失败') {
      const 秒 = 剩余秒数(状态.剩余毫秒);
      const 后缀 = 秒 > 0 ? ` ${文案(选项, '设置.反馈.秒后重试').replace('{秒}', String(秒))}` : '';
      错误行.textContent = `${文案(选项, 状态.文案键)}${后缀}`;
    }
    if (状态.种类 === '已收到') 徽章.textContent = `${文案(选项, '设置.反馈.已收到')} · ${文案(选项, '设置.反馈.编号')} ${状态.编号}`;
  }

  function 渲染列表提示(): void {
    列表提示.hidden = false;
    if (列表阶段 === '加载中') { 列表提示.textContent = 文案(选项, '设置.反馈.加载中'); return; }
    if (列表阶段 === '失败') { 列表提示.textContent = 文案(选项, 列表文案键 || '设置.反馈.加载失败'); return; }
    if (列表.length === 0) { 列表提示.textContent = 文案(选项, '设置.反馈.空列表'); return; }
    列表提示.hidden = true;
  }

  function 渲染条(记录: 反馈视图): HTMLElement {
    const 条 = 建('li', '意见反馈-条');
    条.dataset.编号 = 记录.编号;
    条.dataset.状态 = 记录.状态;

    const 头 = 建('div', '意见反馈-条头');
    const 类别 = 建('span', '意见反馈-类别');
    类别.textContent = 文案(选项, 类别文案键(记录.类别));
    const 时间 = 建('time', '意见反馈-时间');
    时间.textContent = 反馈时间文本(记录.服务器时间);
    const 状态标 = 建('span', '意见反馈-状态');
    状态标.dataset.状态 = 记录.状态;
    状态标.textContent = 文案(选项, 状态文案键(记录.状态));
    头.append(类别, 时间, 状态标);
    if (记录.未读) {
      const 新 = 建('span', '意见反馈-新');
      新.textContent = 文案(选项, '设置.反馈.新回复');
      头.append(新);
    }
    条.appendChild(头);

    const 正文 = 建('p', '意见反馈-条正文');
    正文.textContent = 记录.正文;
    条.appendChild(正文);

    if (记录.回复) {
      const 回复 = 建('div', '意见反馈-回复');
      const 回复头 = 建('span', '意见反馈-回复头');
      回复头.textContent = 文案(选项, '设置.反馈.管理员回复');
      const 回复文 = 建('p', '意见反馈-回复文');
      回复文.textContent = 记录.回复;
      回复.append(回复头, 回复文);
      条.appendChild(回复);
    }

    if (记录.状态 === '已收到') {
      const 撤回钮 = 建('button', '意见反馈-撤回');
      撤回钮.type = 'button';
      const 撤回中态 = 撤回中.has(记录.编号);
      撤回钮.disabled = 撤回中态;
      撤回钮.textContent = 文案(选项, 撤回中态 ? '设置.反馈.撤回中' : '设置.反馈.撤回');
      撤回钮.addEventListener('click', () => 撤回反馈(记录.编号));
      条.appendChild(撤回钮);
    }

    const 错误 = 行错误.get(记录.编号);
    if (错误) {
      const 错误元 = 建('p', 'rz-错 意见反馈-条错');
      错误元.setAttribute('role', 'alert');
      错误元.textContent = 文案(选项, 错误);
      条.appendChild(错误元);
    }
    return 条;
  }

  function 渲染列表(): void {
    列表容器.textContent = '';
    列表容器.hidden = 列表.length === 0;
    for (const 记录 of 列表) 列表容器.appendChild(渲染条(记录));
    渲染列表提示();
    刷新钮.disabled = false;
    未读徽章.hidden = 列表未读 === 0;
    未读徽章.textContent = 列表未读 === 0 ? '' : 文案(选项, '设置.反馈.未读').replace('{数}', String(列表未读));
    选项.更新未读?.(列表未读);
  }

  function 刷新文案(): void {
    for (const 项 of 静态文案) 项.元.textContent = 文案(选项, 项.键);
    刷新钮.setAttribute('aria-label', 文案(选项, '设置.反馈.刷新'));
    类别控件.刷新();
    类别控件.触发器.setAttribute('aria-label', 文案(选项, '设置.反馈.类别'));
    正文输入.setAttribute('aria-label', 文案(选项, '设置.反馈.正文'));
    正文输入.placeholder = 文案(选项, '设置.反馈.正文占位');
    联系输入.setAttribute('aria-label', 文案(选项, '设置.反馈.联系方式'));
    联系输入.placeholder = 文案(选项, '设置.反馈.联系方式占位');
    画面控件.刷新();
    画面控件.触发器.setAttribute('aria-label', 文案(选项, '设置.反馈.画面'));
    同步画面列表();
    渲染字数();
    渲染状态();
    渲染列表();
  }

  function 停等待(): void {
    if (等待定时器 !== null) clearTimeout(等待定时器);
    等待定时器 = null;
  }

  function 停等认证(): void {
    if (等认证定时器 !== null) clearTimeout(等认证定时器);
    等认证定时器 = null;
  }

  function 停列表等待(): void {
    if (列表定时器 !== null) clearTimeout(列表定时器);
    列表定时器 = null;
  }

  function 停撤回等待(编号: string): void {
    const 定时器 = 撤回定时器.get(编号);
    if (定时器 !== undefined) clearTimeout(定时器);
    撤回定时器.delete(编号);
  }

  function 重置认证重试(): void {
    认证重试次数 = 0;
    认证重试累计毫秒 = 0;
    待发列表 = false;
  }

  function 断开列表(文案键: string): void {
    停列表等待();
    停等认证();
    待发列表 = false;
    强制刷新已排 = false;
    if (列表阶段 === '加载中') { 列表阶段 = '失败'; 列表文案键 = 文案键; 渲染列表(); }
  }

  function 安排列表重试(): void {
    if (认证重试次数 >= 认证重试上限 || 认证重试累计毫秒 >= 认证重试总时长毫秒) {
      断开列表('设置.反馈.重试用尽');
      return;
    }
    认证重试次数 += 1;
    认证重试累计毫秒 += 认证重试间隔毫秒;
    待发列表 = true;
    if (等认证定时器 !== null) return;
    等认证定时器 = setTimeout(() => {
      等认证定时器 = null;
      if (!待发列表 || 列表阶段 !== '加载中') return;
      const 发送端 = 选项.发送();
      if (!连接可用(发送端)) { 安排列表重试(); return; }
      发列表请求(true);
    }, 认证重试间隔毫秒);
  }

  function 处理列表结果(解析: Record<string, unknown>): void {
    const 结果 = 解析反馈列表结果(解析);
    if (!结果) return;
    停列表等待();
    停等认证();
    重置认证重试();
    列表 = 结果.记录;
    列表未读 = 结果.未读;
    列表阶段 = '就绪';
    列表文案键 = '';
    渲染列表();
    标记已读();
  }

  function 标记已读(): void {
    const 待读 = 列表.filter(项 => 项.未读 && !已发已读.has(项.编号)).map(项 => 项.编号).slice(0, 反馈列表上限);
    if (待读.length === 0) return;
    const 发送端 = 选项.发送();
    if (!连接可用(发送端)) return;
    挂收信(发送端);
    for (const 编号 of 待读) 已发已读.add(编号);
    try { 发送端!.发送('反馈:已读', { 编号们: 待读 }); } catch { for (const 编号 of 待读) 已发已读.delete(编号); }
  }

  function 处理撤回结果(解析: Record<string, unknown>): void {
    const 结果 = 解析反馈撤回结果(解析);
    if (!结果) return;
    停撤回等待(结果.编号);
    撤回中.delete(结果.编号);
    行错误.delete(结果.编号);
    列表 = 列表.map(项 => 项.编号 === 结果.编号 ? { ...项, 状态: '已撤回' as const, 未读: false } : 项);
    渲染列表();
  }

  function 处理撤回拒绝(解析: Record<string, unknown>): void {
    const 编号 = typeof 解析.编号 === 'string' ? 解析.编号 : '';
    const 原因 = typeof 解析.原因 === 'string' ? 解析.原因 : String(解析.code ?? '');
    停撤回等待(编号);
    if (编号) {
      撤回中.delete(编号);
      行错误.set(编号, 撤回失败文案键(原因 === '' ? 解析.code : 原因));
    }
    渲染列表();
  }

  function 撤回反馈(编号: string): void {
    if (撤回中.has(编号)) return;
    const 发送端 = 选项.发送();
    if (!连接可用(发送端)) {
      行错误.set(编号, '设置.反馈.断线');
      渲染列表();
      return;
    }
    撤回中.add(编号);
    行错误.delete(编号);
    渲染列表();
    挂收信(发送端);
    停撤回等待(编号);
    撤回定时器.set(编号, setTimeout(() => {
      撤回定时器.delete(编号);
      if (!撤回中.has(编号)) return;
      撤回中.delete(编号);
      行错误.set(编号, '设置.反馈.断线');
      渲染列表();
    }, 反馈等待毫秒));
    try {
      发送端!.发送('反馈:撤回', { 编号 });
    } catch {
      停撤回等待(编号);
      撤回中.delete(编号);
      行错误.set(编号, '设置.反馈.断线');
      渲染列表();
    }
  }

  function 发列表请求(续接重试 = false): void {
    const 发送端 = 选项.发送();
    const 待发 = 列表待发原因(连接可用(发送端));
    if (待发 === '断线') { 待发列表 = false; 列表阶段 = '失败'; 列表文案键 = '设置.反馈.断线'; 渲染列表(); return; }
    if (!续接重试) 重置认证重试();
    挂收信(发送端);
    停列表等待();
    停等认证();
    待发列表 = false;
    列表阶段 = '加载中';
    列表文案键 = '';
    列表定时器 = setTimeout(() => { 列表定时器 = null; if (列表阶段 === '加载中') { 列表阶段 = '失败'; 列表文案键 = '设置.反馈.断线'; 渲染列表(); } }, 反馈等待毫秒);
    渲染列表();
    try {
      发送端!.发送('反馈:列表', {});
    } catch {
      断开列表('设置.反馈.断线');
    }
  }

  function 刷新列表(): void {
    if (列表阶段 === '加载中') {
      if (强制刷新已排) return;
      强制刷新已排 = true;
      if (刷新防抖定时器 !== null) clearTimeout(刷新防抖定时器);
      刷新防抖定时器 = setTimeout(() => { 刷新防抖定时器 = null; 强制刷新已排 = false; }, 刷新防抖毫秒);
    }
    发列表请求();
  }

  function 收信(事件: MessageEvent): void {
    let 解析: Record<string, unknown> | null = null;
    try { 解析 = JSON.parse(String(事件.data)) as Record<string, unknown>; } catch { return; }
    if (!解析 || typeof 解析.type !== 'string') return;
    if (解析.type === 'welcome' || 解析.type === 'snapshot') {
      if (待发列表 && 列表阶段 === '加载中') 发列表请求();
      return;
    }
    if (解析.type === '反馈:已收') {
      const 编号 = typeof 解析.编号 === 'string' ? 解析.编号 : '';
      if (!编号) return;
      停等待();
      状态 = { 种类: '已收到', 编号 };
      正文输入.value = '';
      联系输入.value = '';
      渲染字数();
      渲染状态();
      if (刷新定时器 !== null) clearTimeout(刷新定时器);
      刷新定时器 = setTimeout(() => { 刷新定时器 = null; if (列表阶段 !== '加载中') 发列表请求(); }, 900);
      return;
    }
    if (解析.type === '反馈:列表结果') { 处理列表结果(解析); return; }
    if (解析.type === '反馈:撤回结果') { 处理撤回结果(解析); return; }
    if (解析.type === '反馈:已读结果') return;
    if (解析.type === 'error' && (解析.code === 'NOT_AUTHENTICATED' || 解析.code === 'AUTH_FAILED')) {
      if (列表阶段 !== '加载中') return;
      if (解析.code === 'AUTH_FAILED') { 断开列表('设置.反馈.列表未认证'); return; }
      安排列表重试();
      return;
    }
    if (解析.type === 'error' && 解析.code === 'FEEDBACK_UNAVAILABLE') {
      断开列表('设置.反馈.服务不可用');
      for (const 编号 of [...撤回中]) { 停撤回等待(编号); 撤回中.delete(编号); 行错误.set(编号, '设置.反馈.服务不可用'); }
      渲染列表();
      return;
    }
    if (解析.type === 'action:rejected' && 解析.action === '反馈:提交') {
      停等待();
      const 原因 = typeof 解析.原因 === 'string' ? 解析.原因 : '';
      const 剩余毫秒 = typeof 解析.剩余毫秒 === 'number' && Number.isFinite(解析.剩余毫秒) && 解析.剩余毫秒 > 0 ? 解析.剩余毫秒 : null;
      状态 = { 种类: '失败', 文案键: 失败文案键(原因, 剩余毫秒 !== null), 原因, 剩余毫秒 };
      渲染状态();
      return;
    }
    if (解析.type === 'action:rejected' && 解析.action === '反馈:撤回') { 处理撤回拒绝(解析); return; }
    if (解析.type === 'action:rejected' && 解析.action === '反馈:列表') {
      if (列表阶段 !== '加载中') return;
      断开列表(解析.code === '反馈过于频繁' ? '设置.反馈.限流' : '设置.反馈.加载失败');
    }
  }

  function 挂收信(发送端: 反馈发送端 | null): void {
    const 套接字 = 发送端?.socket ?? null;
    if (!套接字 || 套接字 === 挂着的套接字) return;
    摘收信();
    挂着的套接字 = 套接字;
    收信者 = 收信;
    套接字.addEventListener('message', 收信者);
    const 关断 = () => {
      if (列表阶段 !== '加载中') return;
      待发列表 = true;
      安排列表重试();
    };
    套接字.addEventListener('close', 关断);
    解挂关断 = () => 套接字.removeEventListener('close', 关断);
  }

  function 摘收信(): void {
    if (挂着的套接字 && 收信者) 挂着的套接字.removeEventListener('message', 收信者);
    解挂关断?.();
    解挂关断 = null;
    挂着的套接字 = null;
    收信者 = null;
    待发列表 = false;
  }

  正文输入.addEventListener('input', () => { if (状态.种类 !== '提交中') 状态 = { 种类: '待提交' }; 渲染字数(); 渲染状态(); });
  联系输入.addEventListener('input', () => { if (状态.种类 !== '提交中') 状态 = { 种类: '待提交' }; 渲染状态(); });
  刷新钮.addEventListener('click', () => 刷新列表());
  提交钮.addEventListener('click', () => {
    if (状态.种类 === '提交中' || !可提交反馈(当前类别, 正文输入.value)) return;
    const 发送端 = 选项.发送();
    const 载荷 = 生成反馈载荷(当前类别, 正文输入.value, 联系输入.value, 当前画面);
    if (!发送端 || !载荷 || !连接可用(发送端)) {
      状态 = { 种类: '失败', 文案键: '设置.反馈.断线', 原因: '断线', 剩余毫秒: null };
      渲染状态();
      return;
    }
    状态 = { 种类: '提交中' };
    渲染状态();
    挂收信(发送端);
    停等待();
    等待定时器 = setTimeout(() => {
      if (状态.种类 !== '提交中') return;
      状态 = { 种类: '失败', 文案键: '设置.反馈.断线', 原因: '断线', 剩余毫秒: null };
      渲染状态();
    }, 反馈等待毫秒);
    try {
      发送端.发送('反馈:提交', { ...载荷 });
    } catch {
      停等待();
      状态 = { 种类: '失败', 文案键: '设置.反馈.断线', 原因: '断线', 剩余毫秒: null };
      渲染状态();
    }
  });

  刷新文案();
  解订阅 = 选项.订阅语言(刷新文案);
  挂收信(选项.发送());
  刷新列表();

  return {
    元素: () => 根,
    刷新文案,
    刷新列表,
    销毁: () => {
      停等待();
      停列表等待();
      停等认证();
      if (刷新防抖定时器 !== null) clearTimeout(刷新防抖定时器);
      刷新防抖定时器 = null;
      强制刷新已排 = false;
      if (刷新定时器 !== null) clearTimeout(刷新定时器);
      刷新定时器 = null;
      for (const 定时器 of 撤回定时器.values()) clearTimeout(定时器);
      撤回定时器.clear();
      摘收信();
      解订阅?.();
      解订阅 = null;
      类别控件.销毁();
      画面控件.销毁();
      根.remove();
    }
  };
}
