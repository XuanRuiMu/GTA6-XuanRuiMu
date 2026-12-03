const 触屏设备 = (): boolean => window.matchMedia('(pointer: coarse)').matches || (navigator.maxTouchPoints || 0) > 0;

const 竖屏 = (): boolean => window.innerHeight > window.innerWidth;

export function 现在锁竖屏(): boolean {
  return 触屏设备() && 竖屏();
}

export function 安装竖屏闸门(): void {
  const 应用 = (): void => { document.body.classList.toggle('touch-portrait-gate', 现在锁竖屏()); };
  应用();
  const 媒体 = window.matchMedia('(orientation: portrait)');
  媒体.addEventListener('change', 应用);
  window.addEventListener('resize', 应用);
  window.addEventListener('orientationchange', 应用);
}
