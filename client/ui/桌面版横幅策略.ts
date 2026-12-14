export const 横幅关闭记忆毫秒 = 7 * 24 * 60 * 60 * 1000;
export const 横幅关闭键 = 'leonida.desktopPromo.dismissed';
export const 横幅旧键 = 'leonida.desktopPromo.shown';

export type 横幅条件 = {
  桌面壳: boolean;
  本地地址: boolean;
  移动端: boolean;
  精细指针: boolean;
  悬停指针: boolean;
  粗指针: boolean;
  视口宽: number;
};

export type 关闭记忆 = { 状态: '无' } | { 状态: '永久' } | { 状态: '至'; 解禁: number };

const 空记忆: 关闭记忆 = { 状态: '无' };

export function 解析关闭记忆(原文: string | null): 关闭记忆 {
  if (typeof 原文 !== 'string' || 原文.length === 0) return 空记忆;
  if (原文.trim() === '1') return { 状态: '永久' };
  let 解析: unknown;
  try {
    解析 = JSON.parse(原文);
  } catch {
    return 空记忆;
  }
  if (!解析 || typeof 解析 !== 'object' || Array.isArray(解析)) return 空记忆;
  const 关闭于 = Number((解析 as { 关闭于?: unknown }).关闭于);
  if (!Number.isFinite(关闭于) || 关闭于 <= 0) return 空记忆;
  return { 状态: '至', 解禁: 关闭于 + 横幅关闭记忆毫秒 };
}

export function 关闭记录(现在: number): string {
  return JSON.stringify({ 关闭于: Math.round(Number.isFinite(现在) && 现在 > 0 ? 现在 : 0) });
}

export function 应推荐桌面版(条件: 横幅条件): boolean {
  if (条件.桌面壳) return false;
  if (条件.本地地址) return false;
  if (条件.移动端) return false;
  if (!条件.精细指针 || !条件.悬停指针 || 条件.粗指针) return false;
  return Number(条件.视口宽) >= 1024;
}

export function 应显示横幅(条件: 横幅条件, 记忆: 关闭记忆, 现在: number): boolean {
  if (!应推荐桌面版(条件)) return false;
  if (记忆.状态 === '永久') return false;
  if (记忆.状态 === '至') return 现在 >= 记忆.解禁;
  return true;
}
