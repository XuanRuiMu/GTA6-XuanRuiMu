import { 写本地 } from '../../../shared/domain/静默异常.js';
export const 失焦释放存储键 = 'leonida.releaseOnBlur';

export function 应清理失焦(原始值) {
  if (原始值 === null || 原始值 === undefined) return true;
  return String(原始值) !== '0';
}

export function 读取失焦释放() {
  try {
    return 应清理失焦(localStorage.getItem(失焦释放存储键));
  } catch {
    return true;
  }
}

export function 保存失焦释放(开启) {
  写本地(失焦释放存储键, 开启 ? '1' : '0');
}

export function 绑定输入安全清理(清理, 目标 = typeof window === 'undefined' ? null : window) {
  if (!目标 || typeof 清理 !== 'function') return () => {};
  const 失焦 = () => {
    if (读取失焦释放()) 清理();
  };
  const 页面离开 = () => 清理();
  const 页面隐藏 = () => {
    if (typeof document !== 'undefined' && document.hidden) 清理();
  };
  目标.addEventListener('blur', 失焦);
  目标.addEventListener('pagehide', 页面离开);
  if (typeof document !== 'undefined') document.addEventListener('visibilitychange', 页面隐藏);
  return () => {
    目标.removeEventListener('blur', 失焦);
    目标.removeEventListener('pagehide', 页面离开);
    if (typeof document !== 'undefined') document.removeEventListener('visibilitychange', 页面隐藏);
  };
}
