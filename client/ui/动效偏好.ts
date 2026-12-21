export function 动效开启(): boolean {
  return typeof window.matchMedia === 'function' && !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

export function 应用减少动效(): boolean {
  try {
    if (typeof document === 'undefined') return false;
    return document.documentElement?.getAttribute('data-reduce-motion') === 'reduce';
  } catch {
    return false;
  }
}

export function 动效允许(): boolean {
  return 动效开启() && !应用减少动效();
}

export const 标准曲线 = 'cubic-bezier(0.4, 0, 0.2, 1)';
export const 弹出曲线 = 'cubic-bezier(0.16, 1, 0.3, 1)';
export const 入场曲线 = 'ease-out';
export const 退场曲线 = 'ease';

export const 动效时长令牌 = {
  面板进场: 240,
  面板退场: 180,
  页签进场: 200,
  开关过渡: 180,
  下拉进场: 200,
  下拉退场: 160,
  控件过渡: 150,
  箭头过渡: 160
} as const;

export const 动效曲线令牌 = {
  标准: 标准曲线,
  弹出: 弹出曲线,
  入场: 入场曲线,
  退场: 退场曲线
} as const;

export function 应用动效令牌(): void {
  if (typeof document === 'undefined') return;
  const 根 = document.documentElement;
  if (!根?.style?.setProperty) return;
  根.style.setProperty('--动效-面板进场', `${动效时长令牌.面板进场}ms`);
  根.style.setProperty('--动效-面板退场', `${动效时长令牌.面板退场}ms`);
  根.style.setProperty('--动效-页签进场', `${动效时长令牌.页签进场}ms`);
  根.style.setProperty('--动效-开关过渡', `${动效时长令牌.开关过渡}ms`);
  根.style.setProperty('--动效-下拉进场', `${动效时长令牌.下拉进场}ms`);
  根.style.setProperty('--动效-下拉退场', `${动效时长令牌.下拉退场}ms`);
  根.style.setProperty('--动效-控件过渡', `${动效时长令牌.控件过渡}ms`);
  根.style.setProperty('--动效-箭头过渡', `${动效时长令牌.箭头过渡}ms`);
  根.style.setProperty('--动效-曲线-标准', 动效曲线令牌.标准);
  根.style.setProperty('--动效-曲线-弹出', 动效曲线令牌.弹出);
  根.style.setProperty('--动效-曲线-入场', 动效曲线令牌.入场);
  根.style.setProperty('--动效-曲线-退场', 动效曲线令牌.退场);
}

export function 动效时长(毫秒: number): number {
  return 动效允许() ? 毫秒 : 0;
}

export function 播放动效(元素: Element, 关键帧: Keyframe[], 选项: KeyframeAnimationOptions): Animation | null {
  if (!动效允许()) return null;
  return 元素.animate(关键帧, 选项) ?? null;
}
