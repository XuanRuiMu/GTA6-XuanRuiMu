import type { 时段 } from './天气.js';

export const 一天真实秒数 = 8640;
export const 一天游戏分钟 = 1440;
export const 一天小时数 = 24;
export const 每分钟真实秒数 = 一天真实秒数 / 一天游戏分钟;

export type 时间预设编号 = 'golden' | 'midday' | 'twilight' | 'midnight';

export const 预设起始分钟: Readonly<Record<时间预设编号, number>> = Object.freeze({
  midnight: 0,
  twilight: 5 * 60,
  midday: 8 * 60,
  golden: 17 * 60
});

export const 时段对应预设: Readonly<Record<时段, 时间预设编号>> = Object.freeze({
  深夜: 'midnight',
  黎明: 'twilight',
  白天: 'midday',
  黄昏: 'golden',
  夜晚: 'midnight'
});

export function 归一游戏分钟(值: number): number {
  if (!Number.isFinite(值)) return 0;
  const 取模 = 值 % 一天游戏分钟;
  return 取模 < 0 ? 取模 + 一天游戏分钟 : 取模;
}

export function 推进游戏分钟(当前分钟: number, 真实秒: number): number {
  const 步 = Number.isFinite(真实秒) && 真实秒 > 0 ? 真实秒 : 0;
  const 起点 = Number.isFinite(当前分钟) ? 当前分钟 : 0;
  return 归一游戏分钟(起点 + 步 / 每分钟真实秒数);
}

export function 游戏时钟时分(分钟: number): { 时: number; 分: number } {
  const 总分 = Math.floor(归一游戏分钟(分钟));
  return { 时: Math.floor(总分 / 60), 分: 总分 % 60 };
}

export function 格式化游戏时钟(分钟: number): string {
  const { 时, 分 } = 游戏时钟时分(分钟);
  return `${String(时).padStart(2, '0')}:${String(分).padStart(2, '0')}`;
}

export function 游戏时钟时段(分钟: number): 时段 {
  const { 时 } = 游戏时钟时分(分钟);
  if (时 < 5) return '深夜';
  if (时 < 8) return '黎明';
  if (时 < 17) return '白天';
  if (时 < 20) return '黄昏';
  return '夜晚';
}

export function 取预设起始分钟(预设: unknown): number {
  const 编号 = typeof 预设 === 'string' ? 预设 : '';
  return 预设起始分钟[编号 as 时间预设编号] ?? 预设起始分钟.golden;
}

export function 一天推进秒数(起始分钟: number): number {
  const 起点 = 归一游戏分钟(起始分钟);
  const 剩余 = 起点 === 0 ? 一天游戏分钟 : 一天游戏分钟 - 起点;
  return 剩余 * 每分钟真实秒数;
}
