import { 写本地, 记录静默异常 } from './静默异常.js';
export type 色盲模式 = '无' | '红绿' | '蓝黄' | '低对比度';

export type 字号档 = '小' | '中' | '大';

export type 字幕背景档 = '无' | '半透明' | '实心';

export type 持握方式 = '右手' | '左手';

export type 减少动效模式 = '跟随系统' | '始终减少' | '从不减少';

export type 可访问性偏好 = {
  界面缩放: number;
  色盲模式: 色盲模式;
  减少动效: 减少动效模式;
  字幕字号: 字号档;
  字幕背景: 字幕背景档;
  震动强度: number;
  触屏按钮大小: number;
  触屏按钮透明度: number;
  持握: 持握方式;
};

export type 色彩 = { 红: number; 绿: number; 蓝: number };

export type 布局矩形 = { x: number; y: number; 宽: number; 高: number };

export const 可访问性偏好版本 = 1;
export const 可访问性存储键 = 'leonida.accessibility';

export const 色盲模式列表: readonly 色盲模式[] = Object.freeze(['无', '红绿', '蓝黄', '低对比度']);
export const 字号档列表: readonly 字号档[] = Object.freeze(['小', '中', '大']);
export const 字幕背景列表: readonly 字幕背景档[] = Object.freeze(['无', '半透明', '实心']);
export const 持握方式列表: readonly 持握方式[] = Object.freeze(['右手', '左手']);
export const 减少动效模式列表: readonly 减少动效模式[] = Object.freeze(['跟随系统', '始终减少', '从不减少']);

export const 界面缩放范围 = Object.freeze({ 最小: 0.8, 最大: 1.5, 步长: 0.05 });
export const 震动强度范围 = Object.freeze({ 最小: 0, 最大: 1, 步长: 0.05 });
export const 触屏按钮大小范围 = Object.freeze({ 最小: 44, 最大: 72, 步长: 4 });
export const 触屏透明度范围 = Object.freeze({ 最小: 0.4, 最大: 1, 步长: 0.05 });
export const 字幕字号像素表: Readonly<Record<字号档, number>> = Object.freeze({ 小: 16, 中: 20, 大: 26 });
export const 触控最小边 = 44;
export const 触屏边距 = 24;

export const 默认可访问性偏好: 可访问性偏好 = Object.freeze({
  界面缩放: 1,
  色盲模式: '无',
  减少动效: '跟随系统',
  字幕字号: '中',
  字幕背景: '半透明',
  震动强度: 1,
  触屏按钮大小: 48,
  触屏按钮透明度: 1,
  持握: '右手'
});

function 夹(值: unknown, 最小: number, 最大: number, 回退: number, 取整 = false): number {
  if (值 === null || 值 === undefined || 值 === '') return 回退;
  const 数 = Number(值);
  if (!Number.isFinite(数)) return 回退;
  const 夹后 = Math.max(最小, Math.min(最大, 数));
  return 取整 ? Math.round(夹后) : 夹后;
}

function 选一<T extends string>(值: unknown, 列表: readonly T[], 回退: T): T {
  return 列表.includes(值 as T) ? 值 as T : 回退;
}

export function 归一化可访问性偏好(原: unknown): 可访问性偏好 {
  const 源 = (原 && typeof 原 === 'object' && !Array.isArray(原) ? 原 : {}) as Partial<Record<keyof 可访问性偏好, unknown>>;
  return {
    界面缩放: 夹(源.界面缩放, 界面缩放范围.最小, 界面缩放范围.最大, 默认可访问性偏好.界面缩放),
    色盲模式: 选一(源.色盲模式, 色盲模式列表, 默认可访问性偏好.色盲模式),
    减少动效: 选一(源.减少动效, 减少动效模式列表, 默认可访问性偏好.减少动效),
    字幕字号: 选一(源.字幕字号, 字号档列表, 默认可访问性偏好.字幕字号),
    字幕背景: 选一(源.字幕背景, 字幕背景列表, 默认可访问性偏好.字幕背景),
    震动强度: 夹(源.震动强度, 震动强度范围.最小, 震动强度范围.最大, 默认可访问性偏好.震动强度),
    触屏按钮大小: 夹(源.触屏按钮大小, 触屏按钮大小范围.最小, 触屏按钮大小范围.最大, 默认可访问性偏好.触屏按钮大小, true),
    触屏按钮透明度: 夹(源.触屏按钮透明度, 触屏透明度范围.最小, 触屏透明度范围.最大, 默认可访问性偏好.触屏按钮透明度),
    持握: 选一(源.持握, 持握方式列表, 默认可访问性偏好.持握)
  };
}

function 解析文本(文本: string | null | undefined): unknown {
  if (!文本) return null;
  try {
    return JSON.parse(文本);
  } catch {
    return null;
  }
}

export function 读取可访问性偏好(存储?: { 读取(键: string): string | null } | null): 可访问性偏好 {
  try {
    const 文本 = 存储 ? 存储.读取(可访问性存储键) : globalThis.localStorage?.getItem(可访问性存储键) ?? null;
    return 归一化可访问性偏好(解析文本(文本));
  } catch {
    return { ...默认可访问性偏好 };
  }
}

export function 保存可访问性偏好(偏好: unknown, 存储?: { 保存(键: string, 值: string): void } | null): 可访问性偏好 {
  const 归一 = 归一化可访问性偏好(偏好);
  try {
    const 文本 = JSON.stringify({ 版本: 可访问性偏好版本, ...归一 });
    if (存储) 存储.保存(可访问性存储键, 文本);
    else 写本地(可访问性存储键, 文本);
  } catch (错误) {
    记录静默异常('可访问性', '偏好保存失败', 错误);
  }
  return 归一;
}

export function 解析减少动效(偏好: 可访问性偏好, 系统偏好减少动效: boolean): boolean {
  if (偏好.减少动效 === '始终减少') return true;
  if (偏好.减少动效 === '从不减少') return false;
  return 系统偏好减少动效 === true;
}

export function 字幕字号像素(偏好: 可访问性偏好): number {
  return 字幕字号像素表[偏好.字幕字号] ?? 字幕字号像素表.中;
}

export function 触屏按钮像素(偏好: 可访问性偏好): number {
  return Math.max(触控最小边, Math.round(偏好.触屏按钮大小));
}

export function 色盲调色(模式: 色盲模式, 色: 色彩): 色彩 {
  const 红 = 夹(色?.红, 0, 255, 0);
  const 绿 = 夹(色?.绿, 0, 255, 0);
  const 蓝 = 夹(色?.蓝, 0, 255, 0);
  if (模式 === '无') return { 红, 绿, 蓝 };
  if (模式 === '低对比度') {
    const 亮度 = 0.2126 * 红 + 0.7152 * 绿 + 0.0722 * 蓝;
    const 增益 = 1.35;
    return {
      红: Math.round(夹(亮度 + (红 - 亮度) * 增益, 0, 255, 红)),
      绿: Math.round(夹(亮度 + (绿 - 亮度) * 增益, 0, 255, 绿)),
      蓝: Math.round(夹(亮度 + (蓝 - 亮度) * 增益, 0, 255, 蓝))
    };
  }
  const 矩阵 = 模式 === '红绿'
    ? [0.625, 0.375, 0, 0.7, 0.3, 0, 0, 0.3, 0.7]
    : [0.95, 0.05, 0, 0, 0.433, 0.567, 0, 0.475, 0.525];
  return {
    红: Math.round(夹(矩阵[0] * 红 + 矩阵[1] * 绿 + 矩阵[2] * 蓝, 0, 255, 红)),
    绿: Math.round(夹(矩阵[3] * 红 + 矩阵[4] * 绿 + 矩阵[5] * 蓝, 0, 255, 绿)),
    蓝: Math.round(夹(矩阵[6] * 红 + 矩阵[7] * 绿 + 矩阵[8] * 蓝, 0, 255, 蓝))
  };
}

export function 触屏布局几何(视口宽: number, 视口高: number, 按钮大小: number, 持握: 持握方式): { 移动区: 布局矩形; 动作区: 布局矩形 } {
  const 宽 = Math.max(0, Number(视口宽) || 0);
  const 高 = Math.max(0, Number(视口高) || 0);
  const 尺寸 = Math.max(触控最小边, Number(按钮大小) || 默认可访问性偏好.触屏按钮大小);
  const 边距 = 触屏边距;
  const 高位置 = Math.max(0, 高 - 尺寸 - 边距);
  if (持握 === '左手') {
    return {
      移动区: { x: Math.max(0, 宽 - 尺寸 - 边距), y: 高位置, 宽: 尺寸, 高: 尺寸 },
      动作区: { x: 边距, y: 高位置, 宽: 尺寸, 高: 尺寸 }
    };
  }
  return {
    移动区: { x: 边距, y: 高位置, 宽: 尺寸, 高: 尺寸 },
    动作区: { x: Math.max(0, 宽 - 尺寸 - 边距), y: 高位置, 宽: 尺寸, 高: 尺寸 }
  };
}

export type 存档设置片段 = {
  字幕?: { 大小?: string; 背景?: string };
  触屏?: Record<string, string | number | boolean>;
};

export function 可访问性转存档(偏好: unknown): 存档设置片段 {
  const 归一 = 归一化可访问性偏好(偏好);
  return {
    字幕: { 大小: 归一.字幕字号, 背景: 归一.字幕背景 },
    触屏: {
      界面缩放: 归一.界面缩放,
      色盲模式: 归一.色盲模式,
      减少动效: 归一.减少动效,
      震动强度: 归一.震动强度,
      触屏按钮大小: 归一.触屏按钮大小,
      触屏按钮透明度: 归一.触屏按钮透明度,
      持握: 归一.持握
    }
  };
}

export function 可访问性自存档(存档: unknown, 兜底?: unknown): 可访问性偏好 {
  const 基 = 归一化可访问性偏好(兜底);
  if (!存档 || typeof 存档 !== 'object' || Array.isArray(存档)) return 基;
  const 源 = 存档 as { 字幕?: unknown; 触屏?: unknown };
  const 字幕 = 源.字幕 && typeof 源.字幕 === 'object' && !Array.isArray(源.字幕) ? 源.字幕 as Record<string, unknown> : {};
  const 触屏 = 源.触屏 && typeof 源.触屏 === 'object' && !Array.isArray(源.触屏) ? 源.触屏 as Record<string, unknown> : {};
  return 归一化可访问性偏好({
    界面缩放: 触屏.界面缩放 ?? 基.界面缩放,
    色盲模式: 触屏.色盲模式 ?? 基.色盲模式,
    减少动效: 触屏.减少动效 ?? 基.减少动效,
    字幕字号: 字幕.大小 ?? 基.字幕字号,
    字幕背景: 字幕.背景 ?? 基.字幕背景,
    震动强度: 触屏.震动强度 ?? 基.震动强度,
    触屏按钮大小: 触屏.触屏按钮大小 ?? 基.触屏按钮大小,
    触屏按钮透明度: 触屏.触屏按钮透明度 ?? 基.触屏按钮透明度,
    持握: 触屏.持握 ?? 基.持握
  });
}

export function 系统减少动效偏好(): boolean {
  try {
    return typeof globalThis.window !== 'undefined' && typeof globalThis.window.matchMedia === 'function'
      ? globalThis.window.matchMedia('(prefers-reduced-motion: reduce)').matches
      : false;
  } catch {
    return false;
  }
}

export const 减少动效查询 = '(prefers-reduced-motion: reduce)';

export function 有效减少动效(偏好: 可访问性偏好, 系统偏好: boolean = 系统减少动效偏好()): boolean {
  return 解析减少动效(偏好, 系统偏好);
}
