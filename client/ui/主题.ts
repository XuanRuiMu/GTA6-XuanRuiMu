import { 写本地, 记录静默异常 } from '../../shared/domain/静默异常.js';
export type 外观模式 = '深色' | '浅色' | '跟随系统';
export type 实际主题 = 'dark' | 'light';

export const 外观键 = 'leonida.theme';
export const 外观模式列表: readonly 外观模式[] = ['深色', '浅色', '跟随系统'];
const 深色查询 = '(prefers-color-scheme: dark)';

export function 规范外观模式(值: unknown): 外观模式 {
  return 值 === '浅色' || 值 === '跟随系统' ? 值 : '深色';
}

export function 读取外观模式(): 外观模式 {
  try { return 规范外观模式(localStorage.getItem(外观键)); } catch { return '深色'; }
}

function 系统偏好深色(): boolean {
  try { return typeof window !== 'undefined' && typeof window.matchMedia === 'function' && window.matchMedia(深色查询).matches; } catch { return true; }
}

export function 解析主题(模式: 外观模式): 实际主题 {
  if (模式 === '浅色') return 'light';
  if (模式 === '深色') return 'dark';
  return 系统偏好深色() ? 'dark' : 'light';
}

export function 应用外观(模式: unknown): 实际主题 {
  const 主题 = 解析主题(规范外观模式(模式));
  try {
    document.documentElement.setAttribute('data-theme', 主题);
    document.documentElement.style.colorScheme = 主题;
  } catch (错误) { 记录静默异常('外观', '主题属性应用失败', 错误, { 频控: 60 }); }
  return 主题;
}

export function 保存外观模式(模式: unknown): 外观模式 {
  const 规范 = 规范外观模式(模式);
  写本地(外观键, 规范);
  const 主题 = 应用外观(规范);
  通知外观变更(规范);
  try { window.dispatchEvent(new CustomEvent('leonida:theme', { detail: { 模式: 规范, 主题 } })); } catch (错误) { 记录静默异常('外观', '主题事件派发失败', 错误, { 频控: 60 }); }
  return 规范;
}

const 订阅者 = new Set<(模式: 外观模式) => void>();

export function 订阅外观变更(回调: (模式: 外观模式) => void): () => void {
  订阅者.add(回调);
  return () => { 订阅者.delete(回调); };
}

function 通知外观变更(模式: 外观模式): void {
  for (const 回调 of [...订阅者]) 回调(模式);
}

let 已安装 = false;

export function 初始化外观(): 外观模式 {
  const 模式 = 读取外观模式();
  应用外观(模式);
  if (!已安装) {
    已安装 = true;
    try {
      const 查询 = window.matchMedia(深色查询);
      const 响应系统 = () => { if (读取外观模式() === '跟随系统') { 应用外观('跟随系统'); 通知外观变更('跟随系统'); } };
      if (typeof 查询.addEventListener === 'function') 查询.addEventListener('change', 响应系统);
      else if (typeof 查询.addListener === 'function') 查询.addListener(响应系统);
      window.addEventListener('storage', 事件 => {
        if (事件.key !== 外观键) return;
        const 新 = 规范外观模式(事件.newValue);
        应用外观(新);
        通知外观变更(新);
      });
    } catch (错误) { 记录静默异常('外观', '深色订阅失败', 错误, { 频控: 1 }); }
  }
  通知外观变更(模式);
  return 模式;
}

import {
  读取可访问性偏好,
  归一化可访问性偏好,
  有效减少动效,
  触屏按钮像素,
  字幕字号像素,
  可访问性存储键,
  type 可访问性偏好
} from '../../shared/domain/可访问性偏好.js';

export const 可访问性属性表 = Object.freeze({
  缩放: 'data-a11y-scale',
  色盲: 'data-colorblind',
  减少动效: 'data-reduce-motion',
  字幕字号: 'data-subtitle-size',
  字幕背景: 'data-subtitle-background',
  持握: 'data-handedness'
});

export function 应用可访问性偏好(偏好: unknown, 系统偏好减少动效?: boolean): 可访问性偏好 {
  const 归一 = 归一化可访问性偏好(偏好);
  const 减少 = 有效减少动效(归一, 系统偏好减少动效);
  try {
    const 根 = globalThis.document?.documentElement;
    if (根) {
      根.setAttribute(可访问性属性表.缩放, String(归一.界面缩放));
      根.setAttribute(可访问性属性表.色盲, 归一.色盲模式);
      根.setAttribute(可访问性属性表.减少动效, 减少 ? 'reduce' : 'full');
      根.setAttribute(可访问性属性表.字幕字号, 归一.字幕字号);
      根.setAttribute(可访问性属性表.字幕背景, 归一.字幕背景);
      根.setAttribute(可访问性属性表.持握, 归一.持握);
      根.style?.setProperty?.('--ui-scale', String(归一.界面缩放));
      根.style?.setProperty?.('--touch-button-size', `${触屏按钮像素(归一)}px`);
      根.style?.setProperty?.('--touch-button-opacity', String(归一.触屏按钮透明度));
      根.style?.setProperty?.('--subtitle-font-size', `${字幕字号像素(归一)}px`);
      globalThis.window?.dispatchEvent?.(new CustomEvent(可访问性变更事件, { detail: 归一 }));
    }
  } catch (错误) { 记录静默异常('外观', '可访问性属性应用失败', 错误, { 频控: 60 }); }
  return 归一;
}

let 可访问性已安装 = false;
const 可访问性变更事件 = 'leonida:accessibility-change';

export function 初始化可访问性(): 可访问性偏好 {
  const 偏好 = 读取可访问性偏好();
  应用可访问性偏好(偏好);
  if (!可访问性已安装) {
    可访问性已安装 = true;
    try {
      const 查询 = globalThis.window?.matchMedia?.('(prefers-reduced-motion: reduce)');
      const 响应系统 = (): void => {
        const 当前 = 读取可访问性偏好();
        应用可访问性偏好(当前, 查询?.matches === true);
      };
      if (typeof 查询?.addEventListener === 'function') 查询.addEventListener('change', 响应系统);
      else if (typeof (查询 as { addListener?: (回调: () => void) => void } | undefined)?.addListener === 'function') (查询 as { addListener: (回调: () => void) => void }).addListener(响应系统);
      globalThis.window?.addEventListener?.('storage', (事件: StorageEvent) => {
        if (事件.key !== 可访问性存储键) return;
        响应系统();
      });
    } catch (错误) { 记录静默异常('外观', '减少动效订阅失败', 错误, { 频控: 1 }); }
  }
  return 偏好;
}
