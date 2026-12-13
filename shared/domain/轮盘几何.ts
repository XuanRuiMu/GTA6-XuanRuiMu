import {
  是武器编号,
  type 武器编号,
  type 武器携行类别,
  type 携行配置
} from './武器定义.js';

export const 轮盘页签表 = Object.freeze(['武器'] as const);
export type 轮盘页签 = (typeof 轮盘页签表)[number];

export const 轮盘槽位类别表: readonly 武器携行类别[] = Object.freeze([
  '空手',
  '手枪',
  '手枪',
  '长枪',
  '长枪',
  '近战',
  '爆炸物',
  '装备'
]);

export type 轮盘槽位 = {
  索引: number;
  角度度: number;
  类别: 武器携行类别;
  武器: 武器编号 | null;
};

export const 轮盘参数 = Object.freeze({
  槽位数: 8,
  步进度: 45,
  起始度: 0,
  死区比例: 0.18,
  触屏拖拽阈值: 0.22,
  取消拖拽比例: 1.08,
  弹簧毫秒: 180,
  时间减速比例: 0.25
});

export function 规范页签(_值: unknown): 轮盘页签 {
  return '武器';
}

export function 槽位角度(索引: number): number {
  const 数 = Math.floor(Number(索引));
  if (!Number.isFinite(数)) return 轮盘参数.起始度;
  return ((数 % 轮盘参数.槽位数) + 轮盘参数.槽位数) % 轮盘参数.槽位数 * 轮盘参数.步进度;
}

export function 角度弧度(索引: number): number {
  return 槽位角度(索引) * Math.PI / 180 - Math.PI / 2;
}

export function 槽位类别(索引: unknown): 武器携行类别 | null {
  const 数 = Math.floor(Number(索引));
  if (!Number.isFinite(数) || 数 < 0) return null;
  const 归一 = 数 % 轮盘参数.槽位数;
  return 轮盘槽位类别表[归一] ?? null;
}

export function 类别槽位(类别: 武器携行类别): number[] {
  const 结果: number[] = [];
  轮盘槽位类别表.forEach((值, 索引) => { if (值 === 类别) 结果.push(索引); });
  return 结果;
}

export function 固定槽位(携行?: 携行配置): 轮盘槽位[] {
  const 已用 = new Map<武器携行类别, number>();
  return 轮盘槽位类别表.map((类别, 索引) => {
    const 序 = 已用.get(类别) ?? 0;
    已用.set(类别, 序 + 1);
    const 列表 = 携行?.[类别];
    const 武器 = Array.isArray(列表) ? 列表[序] ?? null : null;
    return { 索引, 角度度: 槽位角度(索引), 类别, 武器 };
  });
}

export function 页签槽位(_页签: unknown, 携行?: 携行配置): 轮盘槽位[] {
  return 固定槽位(携行);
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

export function 应取消选择(指针: 指针向量, 半径: number): boolean {
  return 指针比例(指针, 半径) > 轮盘参数.取消拖拽比例;
}

export function 触屏越过阈值(指针: 指针向量, 半径: number): boolean {
  return 指针比例(指针, 半径) >= 轮盘参数.触屏拖拽阈值;
}

export type 弹药显示 = { 主: string; 副: string; 显示: boolean };

export function 武器弹药显示(武器: unknown, 武器表数据: Record<string, { magazine?: unknown; reserve?: unknown } | undefined>): 弹药显示 {
  if (!是武器编号(武器) || 武器 === 'fists') return { 主: '', 副: '', 显示: false };
  const 源 = 武器表数据 && typeof 武器表数据 === 'object' ? 武器表数据 : {};
  const 槽 = Object.hasOwn(源, 武器) ? 源[武器] : undefined;
  const 弹匣 = typeof 槽?.magazine === 'number' && Number.isFinite(槽.magazine) ? 槽.magazine : Number.NaN;
  const 备弹 = typeof 槽?.reserve === 'number' && Number.isFinite(槽.reserve) ? 槽.reserve : Number.NaN;
  const 有弹匣 = Number.isFinite(弹匣);
  const 有备弹 = Number.isFinite(备弹);
  if (!有弹匣 && !有备弹) return { 主: '', 副: '', 显示: false };
  const 弹匣数 = 有弹匣 ? Math.min(999999, Math.max(0, Math.floor(弹匣))) : 0;
  const 备弹数 = 有备弹 ? Math.min(999999, Math.max(0, Math.floor(备弹))) : 0;
  return { 主: String(弹匣数), 副: 有备弹 ? `/ ${备弹数}` : '', 显示: true };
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
