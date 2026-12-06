import { 文本 as zh文本 } from './zh-CN.js';
import { 文本 as en文本 } from './en-US.js';

const 语言键 = 'leonida.language';
const 默认语言 = 'zh-CN';
const 语言表: Record<string, Record<string, string>> = { 'zh-CN': zh文本, 'en-US': en文本 };
const 语言变更订阅: Array<() => void> = [];

export function 当前语言(): string {
  try { return localStorage.getItem(语言键) || 默认语言; } catch { return 默认语言; }
}
export function 设置语言(语言: string): void {
  try { localStorage.setItem(语言键, 语言); } catch {}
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
export function 取文本(key: string): string {
  const 表 = 语言表[当前语言()] || zh文本;
  return 表[key] ?? key;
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
