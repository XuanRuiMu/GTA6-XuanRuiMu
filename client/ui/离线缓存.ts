const 可注册 = (): boolean => {
  if (!('serviceWorker' in navigator)) return false;
  const 协议 = window.location.protocol;
  if (协议 === 'https:') return true;
  return 协议 === 'http:' && ['localhost', '127.0.0.1'].includes(window.location.hostname);
};

export function 注册离线缓存(): void {
  if (!可注册()) return;
  if ((globalThis as { __GTA6桌面?: unknown }).__GTA6桌面) return;
  const 地址 = `${import.meta.env.BASE_URL}service-worker.js`;
  const 注册 = (): void => {
    navigator.serviceWorker.register(地址, { scope: import.meta.env.BASE_URL }).catch(() => {});
  };
  if (document.readyState === 'complete') 注册();
  else window.addEventListener('load', 注册, { once: true });
}
