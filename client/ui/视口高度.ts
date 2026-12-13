export const 视口高变量 = '--认证-视口高';
const 键盘判定差 = 80;

export function 计算视口高(内高: number, 可视高: number, 缩放 = 1): number {
  if (!Number.isFinite(内高) || 内高 <= 0) return 0;
  if (!Number.isFinite(缩放) || 缩放 <= 0 || Math.abs(缩放 - 1) > 0.01) return 内高;
  if (!Number.isFinite(可视高) || 可视高 <= 0) return 内高;
  if (可视高 > 内高) return 内高;
  return 内高 - 可视高 > 键盘判定差 ? 可视高 : 内高;
}

export function 写视口高(根: HTMLElement = document.documentElement): number {
  const 可视 = window.visualViewport;
  const 高 = 计算视口高(window.innerHeight, 可视?.height ?? window.innerHeight, 可视?.scale ?? 1);
  if (高 > 0) 根.style.setProperty(视口高变量, `${高}px`);
  return 高;
}

export function 安装视口高度(): () => void {
  const 根 = document.documentElement;
  const 刷新 = (): void => { 写视口高(根); };
  刷新();
  window.addEventListener('resize', 刷新, { passive: true });
  window.visualViewport?.addEventListener('resize', 刷新, { passive: true });
  window.visualViewport?.addEventListener('scroll', 刷新, { passive: true });
  return (): void => {
    window.removeEventListener('resize', 刷新);
    window.visualViewport?.removeEventListener('resize', 刷新);
    window.visualViewport?.removeEventListener('scroll', 刷新);
  };
}
