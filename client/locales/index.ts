import { 文本 as zh文本 } from './zh-CN.js';
import { 插值占位符 } from '../input/按键文案.js';
import { 写本地, 记录静默异常 } from '../../shared/domain/静默异常.js';

const 语言键 = 'leonida.language';
const 默认语言 = 'zh-CN';
const 语言表: Record<string, Record<string, string>> = { 'zh-CN': zh文本 };
const 语言载入器: Record<string, () => Promise<Record<string, string>>> = {
  'en-US': () => import('./en-US.js').then(模块 => 模块.文本 as unknown as Record<string, string>)
};
const 语言载入中 = new Map<string, Promise<void>>();
const 语言变更订阅: Array<() => void> = [];

export function 当前语言(): string {
  try { return localStorage.getItem(语言键) || 默认语言; } catch { return 默认语言; }
}

function 同步文档语言(语言: string = 当前语言()): void {
  try {
    if (typeof document === 'undefined') return;
    document.documentElement?.setAttribute('lang', 语言 === 'en-US' ? 'en' : 'zh-CN');
  } catch (错误) { 记录静默异常('界面', '文档语言设置失败', 错误, { 频控: 1 }); }
}

同步文档语言();

function 语言已载入(语言: string = 当前语言()): boolean {
  return 语言表[语言] !== undefined;
}

export function 确保语言载入(语言: string = 当前语言()): Promise<void> {
  if (语言已载入(语言)) return Promise.resolve();
  const 载入 = 语言载入器[语言];
  if (!载入) return Promise.resolve();
  const 进行中 = 语言载入中.get(语言);
  if (进行中) return 进行中;
  const 任务 = 载入()
    .then(表 => { 语言表[语言] = 表; })
    .catch((错误) => { console.error('LOCALE_LOAD_FAILED', 语言, 错误); })
    .finally(() => { 语言载入中.delete(语言); });
  语言载入中.set(语言, 任务);
  return 任务;
}

export async function 设置语言(语言: string): Promise<void> {
  写本地(语言键, 语言);
  同步文档语言(语言);
  await 确保语言载入(语言);
  填充界面();
  通知语言变更();
}

export function 订阅语言变更(回调: () => void): () => void {
  语言变更订阅.push(回调);
  return () => { const 索引 = 语言变更订阅.indexOf(回调); if (索引 >= 0) 语言变更订阅.splice(索引, 1); };
}

function 通知语言变更(): void {
  for (const 回调 of 语言变更订阅) 回调();
}

export function 取文本(key: string, 参数?: Record<string, string | number>): string {
  const 表 = 语言表[当前语言()] || zh文本;
  return 插值占位符(表[key] ?? key, 参数);
}

export function 填充界面(根: ParentNode = document): void {
  根.querySelectorAll('[data-i18n]').forEach(节点 => {
    const 键 = 节点.getAttribute('data-i18n');
    if (键) 节点.textContent = 取文本(键);
  });
  根.querySelectorAll('[data-i18n-ph]').forEach(节点 => {
    const 键 = 节点.getAttribute('data-i18n-ph');
    if (键 && (节点 instanceof HTMLInputElement || 节点 instanceof HTMLTextAreaElement)) 节点.placeholder = 取文本(键);
  });
  根.querySelectorAll('[data-i18n-aria]').forEach(节点 => {
    const 键 = 节点.getAttribute('data-i18n-aria');
    if (键) 节点.setAttribute('aria-label', 取文本(键));
  });
  根.querySelectorAll('[data-i18n-title]').forEach(节点 => {
    const 键 = 节点.getAttribute('data-i18n-title');
    if (键) 节点.setAttribute('title', 取文本(键));
  });
  根.querySelectorAll('[data-i18n-alt]').forEach(节点 => {
    const 键 = 节点.getAttribute('data-i18n-alt');
    if (键) 节点.setAttribute('alt', 取文本(键));
  });
}
