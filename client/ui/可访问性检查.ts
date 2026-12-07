export type 颜色 = { 红: number; 绿: number; 蓝: number; 透明度?: number };

export function 解析十六进制(文: unknown): 颜色 | null {
  const 串 = String(文 ?? '').trim();
  const 匹 = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(串);
  if (!匹) return null;
  const 码 = 匹[1].length === 3 ? 匹[1].split('').map(字 => 字 + 字).join('') : 匹[1];
  return { 红: parseInt(码.slice(0, 2), 16), 绿: parseInt(码.slice(2, 4), 16), 蓝: parseInt(码.slice(4, 6), 16) };
}

export function 相对亮度(色: 颜色): number {
  const 通道 = [色.红, 色.绿, 色.蓝].map(值 => {
    const 归一 = Math.max(0, Math.min(255, 值)) / 255;
    return 归一 <= 0.03928 ? 归一 / 12.92 : Math.pow((归一 + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * 通道[0] + 0.7152 * 通道[1] + 0.0722 * 通道[2];
}

export function 求对比度(前景: 颜色, 背景: 颜色): number {
  const 甲 = 相对亮度(前景);
  const 乙 = 相对亮度(背景);
  const 亮 = Math.max(甲, 乙);
  const 暗 = Math.min(甲, 乙);
  return (亮 + 0.05) / (暗 + 0.05);
}

export function 对比度门槛(字号像素: number, 加粗 = false): number {
  return 字号像素 >= 24 || (加粗 && 字号像素 >= 18.66) ? 3 : 4.5;
}

export function 对比度合格(比值: number, 字号像素: number, 加粗 = false): boolean {
  return Number.isFinite(比值) && 比值 >= 对比度门槛(字号像素, 加粗);
}

export const 触控最小边 = 44;

export function 触控目标合格(宽: unknown, 高: unknown): boolean {
  const 宽值 = Number(宽);
  const 高值 = Number(高);
  if (!Number.isFinite(宽值) || !Number.isFinite(高值)) return false;
  return 宽值 >= 触控最小边 && 高值 >= 触控最小边;
}

export function 比较键集合(甲: Iterable<string>, 乙: Iterable<string>): { 仅甲有: string[]; 仅乙有: string[]; 一致: boolean } {
  const 集甲 = new Set(甲);
  const 集乙 = new Set(乙);
  const 仅甲有 = [...集甲].filter(键 => !集乙.has(键)).sort();
  const 仅乙有 = [...集乙].filter(键 => !集甲.has(键)).sort();
  return { 仅甲有, 仅乙有, 一致: 仅甲有.length === 0 && 仅乙有.length === 0 };
}

export function 缺失引用(引用键: Iterable<string>, 已有键: Iterable<string>): string[] {
  const 已有 = new Set(已有键);
  return [...new Set(引用键)].filter(键 => 键.length > 0 && !已有.has(键)).sort();
}

import { 色盲调色, 色盲模式列表 as 色盲模式清单, type 色盲模式 as 色盲模式类型, type 色彩 } from '../../shared/domain/可访问性偏好.js';

export const 色盲模式列表 = 色盲模式清单;

export type 色盲模式 = 色盲模式类型;

export const 色盲基础色板: Readonly<Record<string, string>> = Object.freeze({
  危险: '#e5484d',
  警告: '#f5a623',
  安全: '#30a46c',
  信息: '#3b82f6',
  目标: '#8b5cf6'
});

function 转十六进制(色: 色彩): string {
  const 段 = (值: number): string => Math.max(0, Math.min(255, Math.round(值))).toString(16).padStart(2, '0');
  return `#${段(色.红)}${段(色.绿)}${段(色.蓝)}`;
}

export function 调色十六进制(模式: 色盲模式, 文: unknown): string {
  const 原 = 解析十六进制(文);
  if (!原) return typeof 文 === 'string' ? 文 : '';
  return 转十六进制(色盲调色(模式, 原));
}

export function 生成色盲变量(模式: 色盲模式): Record<string, string> {
  const 结果: Record<string, string> = {};
  for (const [名, 值] of Object.entries(色盲基础色板)) 结果[`--可访问-${名}`] = 调色十六进制(模式, 值);
  return 结果;
}
