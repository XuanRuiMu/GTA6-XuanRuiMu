import { ref } from 'vue';

export const 减少动效 = ref(false);

let 已安装 = false;

export function 同步减少动效(): void {
  try {
    const 根 = typeof document === 'undefined' ? null : document.documentElement;
    减少动效.value = 根?.getAttribute('data-reduce-motion') === 'reduce';
  } catch {
    减少动效.value = false;
  }
}

export function 安装动效桥(): void {
  同步减少动效();
  if (已安装 || typeof window === 'undefined') return;
  已安装 = true;
  try {
    if (typeof MutationObserver === 'function' && typeof document !== 'undefined' && document.documentElement) {
      new MutationObserver(同步减少动效).observe(document.documentElement, { attributes: true, attributeFilter: ['data-reduce-motion'] });
    }
    window.addEventListener('leonida:accessibility-change', 同步减少动效);
    const 查询 = typeof window.matchMedia === 'function' ? window.matchMedia('(prefers-reduced-motion: reduce)') : null;
    if (查询) {
      if (typeof 查询.addEventListener === 'function') 查询.addEventListener('change', 同步减少动效);
      else if (typeof (查询 as { addListener?: (回调: () => void) => void }).addListener === 'function') (查询 as { addListener: (回调: () => void) => void }).addListener(同步减少动效);
    }
  } catch {
    void 0;
  }
}

export function use减少动效() {
  安装动效桥();
  return 减少动效;
}
