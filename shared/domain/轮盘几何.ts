import type { 武器编号 } from './武器定义.js';

export const 轮盘页签表 = Object.freeze(['武器', '投掷物'] as const);
export type 轮盘页签 = (typeof 轮盘页签表)[number];
export type 轮盘槽位 = { 索引: number; 角度度: number; 武器: 武器编号 | null };

export const 轮盘参数 = Object.freeze({
  槽位数: 8,
  步进度: 45,
  起始度: 0,
  死区比例: 0.18,
  触屏拖拽阈值: 0.22,
  取消拖拽比例: 1.08,
  跨页签横向占比: 0.62,
  跨页签最小比例: 0.55,
  弹簧毫秒: 180,
  时间减速比例: 0.25
});

export const 轮盘槽位表: Readonly<Record<轮盘页签, readonly (武器编号 | null)[]>> = Object.freeze({
  武器: Object.freeze(['fists', 'pistol', 'smg', 'shotgun', 'rifle', 'sniper', null, null] as const),
  投掷物: Object.freeze(['grenade', null, null, null, null, null, null, null] as const)
});

export function 规范页签(值: unknown): 轮盘页签 {
  return 值 === '投掷物' ? '投掷物' : '武器';
}

export function 页签偏移(页签: 轮盘页签, 步: 1 | -1): 轮盘页签 {
  const 序 = 轮盘页签表.indexOf(页签);
  return 轮盘页签表[(序 + 步 + 轮盘页签表.length) % 轮盘页签表.length];
}

export function 槽位角度(索引: number): number {
  const 数 = Math.floor(Number(索引));
  if (!Number.isFinite(数)) return 轮盘参数.起始度;
  return ((数 % 轮盘参数.槽位数) + 轮盘参数.槽位数) % 轮盘参数.槽位数 * 轮盘参数.步进度;
}

export function 角度弧度(索引: number): number {
  return 槽位角度(索引) * Math.PI / 180 - Math.PI / 2;
}

export function 页签槽位(页签: unknown): 轮盘槽位[] {
  const 列表 = 轮盘槽位表[规范页签(页签)];
  return 列表.map((武器, 索引) => ({ 索引, 角度度: 槽位角度(索引), 武器 }));
}

export function 角度转槽位(角度度: unknown): number {
  const 角度 = Number(角度度);
  if (!Number.isFinite(角度)) return -1;
  const 归一 = ((角度 % 360) + 360) % 360;
  return Math.round(归一 / 轮盘参数.步进度) % 轮盘参数.槽位数;
}

export type 指针向量 = { 横: number; 纵: number };

export function 指针角度度(指针: 指针向量): number {
  const 横 = Number(指针.横);
  const 纵 = Number(指针.纵);
  if (!Number.isFinite(横) || !Number.isFinite(纵)) return 0;
  const 角度 = Math.atan2(横, -纵) * 180 / Math.PI;
  return (角度 + 360) % 360;
}

export function 指针比例(指针: 指针向量, 半径: number): number {
  const 横 = Number(指针.横);
  const 纵 = Number(指针.纵);
  const 半径值 = Number(半径);
  if (!Number.isFinite(横) || !Number.isFinite(纵) || !Number.isFinite(半径值) || 半径值 <= 0) return 0;
  return Math.hypot(横, 纵) / 半径值;
}

export function 方向转槽位(指针: 指针向量, 半径: number, 死区比例: number = 轮盘参数.死区比例): number | null {
  const 比例 = 指针比例(指针, 半径);
  if (比例 < 死区比例) return null;
  return 角度转槽位(指针角度度(指针));
}

export function 跨页签方向(指针: 指针向量, 半径: number): 1 | -1 | null {
  const 比例 = 指针比例(指针, 半径);
  if (比例 < 轮盘参数.跨页签最小比例) return null;
  const 横 = Number(指针.横);
  const 纵 = Number(指针.纵);
  if (!Number.isFinite(横) || !Number.isFinite(纵)) return null;
  if (Math.abs(横) < Math.abs(纵) * 轮盘参数.跨页签横向占比) return null;
  return 横 > 0 ? 1 : -1;
}

export function 应取消选择(指针: 指针向量, 半径: number): boolean {
  return 指针比例(指针, 半径) > 轮盘参数.取消拖拽比例;
}

export function 触屏越过阈值(指针: 指针向量, 半径: number): boolean {
  return 指针比例(指针, 半径) >= 轮盘参数.触屏拖拽阈值;
}

export function 槽位可选(页签: unknown, 索引: unknown, 拥有表: Record<string, unknown>): boolean {
  const 列表 = 轮盘槽位表[规范页签(页签)];
  const 序 = Math.floor(Number(索引));
  if (!Number.isFinite(序) || 序 < 0 || 序 >= 列表.length) return false;
  const 武器 = 列表[序];
  if (!武器) return false;
  return 拥有表[武器] === true;
}

export function 应置灰(页签: unknown, 索引: unknown, 拥有表: Record<string, unknown>): boolean {
  return !槽位可选(页签, 索引, 拥有表);
}

export type 弹药显示 = { 主: string; 副: string; 显示: boolean };

export function 槽位弹药显示(页签: unknown, 索引: unknown, 武器表数据: Record<string, { magazine?: unknown; reserve?: unknown } | undefined>): 弹药显示 {
  const 列表 = 轮盘槽位表[规范页签(页签)];
  const 序 = Math.floor(Number(索引));
  const 武器 = 序 >= 0 && 序 < 列表.length ? 列表[序] : null;
  if (!武器 || 武器 === 'fists') return { 主: '', 副: '', 显示: false };
  const 槽 = 武器表数据[武器];
  const 弹匣 = Math.max(0, Math.floor(Number(槽?.magazine)));
  const 备弹 = Math.max(0, Math.floor(Number(槽?.reserve)));
  if (!Number.isFinite(弹匣) && !Number.isFinite(备弹)) return { 主: '', 副: '', 显示: false };
  return { 主: String(Number.isFinite(弹匣) ? 弹匣 : 0), 副: `/ ${Number.isFinite(备弹) ? 备弹 : 0}`, 显示: true };
}

export function 页签索引(页签: unknown): number {
  return 轮盘页签表.indexOf(规范页签(页签));
}

export function 槽位方位坐标(索引: number, 半径: number): { 横: number; 纵: number } {
  const 弧度 = 角度弧度(索引);
  const 半径值 = Number.isFinite(Number(半径)) ? Number(半径) : 0;
  return { 横: Math.cos(弧度) * 半径值, 纵: Math.sin(弧度) * 半径值 };
}

export function 弹簧缩放(进度: unknown): number {
  const 进度值 = Number(进度);
  if (!Number.isFinite(进度值)) return 1;
  const 夹 = Math.max(0, Math.min(1, 进度值));
  const 超调 = Math.sin(夹 * Math.PI) * 0.08;
  return 0.88 + 0.12 * (1 - Math.cos(夹 * Math.PI / 2)) + 超调;
}
