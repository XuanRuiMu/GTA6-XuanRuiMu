import { onScopeDispose } from 'vue';

export function 派发(名: string, detail?: unknown): void {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(detail === undefined ? new Event(名) : new CustomEvent(名, { detail }));
}

export function 监听(名: string, 回调: (事件: Event) => void): () => void {
  if (typeof window === 'undefined') return () => {};
  window.addEventListener(名, 回调);
  return () => window.removeEventListener(名, 回调);
}

export function useLeonida(名: string, 回调: (事件: Event) => void): void {
  const 取消 = 监听(名, 回调);
  onScopeDispose(取消);
}
