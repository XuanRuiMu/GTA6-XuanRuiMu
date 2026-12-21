import { 读取可访问性偏好, 震动强度范围 } from '../../shared/domain/可访问性偏好.js';
import { 写本地, 记录静默异常 } from '../../shared/domain/静默异常.js';

export type 震动事件 = '手枪开火' | '步枪开火' | '霰弹枪开火' | '被击中' | '撞击轻' | '撞击重' | '越野' | '换弹完成';

export const 震动强度表: Readonly<Record<震动事件, number>> = Object.freeze({
  手枪开火: 0.34,
  步枪开火: 0.42,
  霰弹枪开火: 0.62,
  被击中: 0.72,
  撞击轻: 0.3,
  撞击重: 0.85,
  越野: 0.16,
  换弹完成: 0.26
});

export const 震动时长表: Readonly<Record<震动事件, number>> = Object.freeze({
  手枪开火: 70,
  步枪开火: 55,
  霰弹枪开火: 130,
  被击中: 180,
  撞击轻: 90,
  撞击重: 260,
  越野: 60,
  换弹完成: 85
});

export const 震动设置存储键 = 'leonida.gamepad.rumble';

export type 震动设置 = { 启用: boolean; 强度倍率: number };

export const 默认震动设置: 震动设置 = Object.freeze({ 启用: true, 强度倍率: 1 });

export function 归一化震动设置(原: unknown): 震动设置 {
  const 源 = (原 && typeof 原 === 'object' ? 原 : {}) as Partial<Record<keyof 震动设置, unknown>>;
  const 倍率 = Number(源.强度倍率);
  return {
    启用: 源.启用 === undefined ? 默认震动设置.启用 : 源.启用 !== false,
    强度倍率: Number.isFinite(倍率) ? Math.max(0, Math.min(2, 倍率)) : 默认震动设置.强度倍率
  };
}

export function 读取震动设置(): 震动设置 {
  try {
    const 文本 = globalThis.localStorage?.getItem(震动设置存储键);
    return 文本 ? 归一化震动设置(JSON.parse(文本)) : { ...默认震动设置 };
  } catch {
    return { ...默认震动设置 };
  }
}

export function 保存震动设置(设置: unknown): void {
  写本地(震动设置存储键, JSON.stringify(归一化震动设置(设置)));
}

export function 计算震动(事件: 震动事件, 设置: 震动设置, 强度系数 = 1, 可访问性强度 = 1): { 强度: number; 时长: number } | null {
  if (!设置.启用) return null;
  const 基础 = 震动强度表[事件];
  if (!Number.isFinite(基础)) return null;
  const 系数 = Number.isFinite(强度系数) ? Math.max(0, Math.min(2, 强度系数)) : 1;
  const 无障 = Number.isFinite(可访问性强度) ? Math.max(震动强度范围.最小, Math.min(震动强度范围.最大, 可访问性强度)) : 1;
  const 强度 = Math.max(0, Math.min(1, 基础 * 设置.强度倍率 * 系数 * 无障));
  if (强度 <= 0) return null;
  return { 强度, 时长: Math.max(20, Math.round(震动时长表[事件])) };
}

export function 开火震动(武器: unknown): 震动事件 {
  const 名 = String(武器 ?? '');
  if (名 === 'shotgun') return '霰弹枪开火';
  if (名 === 'rifle' || 名 === 'smg' || 名 === 'sniper') return '步枪开火';
  return '手枪开火';
}

export function 撞击震动(强度: unknown): 震动事件 {
  const 值 = Number(强度);
  return Number.isFinite(值) && 值 >= 0.55 ? '撞击重' : '撞击轻';
}

type 震动执行器 = { playEffect(类型: string, 参数: { startDelay: number; duration: number; weakMagnitude: number; strongMagnitude: number }): Promise<unknown> | unknown };

export function 播放震动(执行器: 震动执行器 | null | undefined, 事件: 震动事件, 设置: 震动设置, 强度系数 = 1, 可访问性强度 = 1): boolean {
  const 计算 = 计算震动(事件, 设置, 强度系数, 可访问性强度);
  if (!计算 || !执行器 || typeof 执行器.playEffect !== 'function') return false;
  try {
    const 结果 = 执行器.playEffect('dual-rumble', {
      startDelay: 0,
      duration: 计算.时长,
      weakMagnitude: 计算.强度 * 0.7,
      strongMagnitude: 计算.强度
    });
    if (结果 && typeof (结果 as Promise<unknown>).catch === 'function') (结果 as Promise<unknown>).catch((错误) => { 记录静默异常('手柄', '震动播放失败', 错误, { 频控: 300 }); });
    return true;
  } catch {
    return false;
  }
}

export function 安装手柄震动(取执行器: () => 震动执行器 | null | undefined, 读设置: () => 震动设置 = 读取震动设置, 目标源?: { addEventListener?: (类型: string, 函数: (数据?: unknown) => void) => void; removeEventListener?: (类型: string, 函数: (数据?: unknown) => void) => void }, 读可访问性强度: () => number = () => 读取可访问性偏好().震动强度): () => void {
  const 触发 = (事件: 震动事件, 系数 = 1) => 播放震动(取执行器(), 事件, 读设置(), 系数, 读可访问性强度());
  const 开火 = (数据?: { detail?: { weapon?: unknown } }) => 触发(开火震动(数据?.detail?.weapon));
  const 被击中 = () => 触发('被击中');
  const 撞击 = (数据?: { detail?: { 强度?: unknown } }) => 触发(撞击震动(数据?.detail?.强度));
  const 越野 = () => 触发('越野');
  const 换弹 = () => 触发('换弹完成');
  const 目标 = 目标源 ?? (globalThis as unknown as { addEventListener?: (类型: string, 函数: (数据?: unknown) => void) => void; removeEventListener?: (类型: string, 函数: (数据?: unknown) => void) => void });
  目标.addEventListener?.('leonida:fire', 开火 as (数据?: unknown) => void);
  目标.addEventListener?.('leonida:player-damaged', 被击中);
  目标.addEventListener?.('leonida:vehicle-impact', 撞击 as (数据?: unknown) => void);
  目标.addEventListener?.('leonida:offroad', 越野);
  目标.addEventListener?.('leonida:reload-complete', 换弹);
  return () => {
    目标.removeEventListener?.('leonida:fire', 开火 as (数据?: unknown) => void);
    目标.removeEventListener?.('leonida:player-damaged', 被击中);
    目标.removeEventListener?.('leonida:vehicle-impact', 撞击 as (数据?: unknown) => void);
    目标.removeEventListener?.('leonida:offroad', 越野);
    目标.removeEventListener?.('leonida:reload-complete', 换弹);
  };
}
