import { 取文本 } from '../locales/index.js';
import { 记录静默异常 } from '../../shared/domain/静默异常.js';

export const 离线缓存配置 = Object.freeze({
  缓存前缀: 'gta6-离线',
  当前版本: 'v5',
  预热路径: 'service-worker.js',
  更新提示元素: 'game-toast'
});

export function 取缓存名(版本: string = 离线缓存配置.当前版本): string {
  return `${离线缓存配置.缓存前缀}-${版本}`;
}

export function 应清理缓存(缓存键: string, 当前版本: string = 离线缓存配置.当前版本): boolean {
  if (typeof 缓存键 !== 'string' || 缓存键.length === 0) return false;
  if (缓存键 === 取缓存名(当前版本)) return false;
  return 缓存键.startsWith(`${离线缓存配置.缓存前缀}-`);
}

const 可注册 = (): boolean => {
  if (!('serviceWorker' in navigator)) return false;
  const 协议 = window.location.protocol;
  if (协议 === 'https:') return true;
  return 协议 === 'http:' && ['localhost', '127.0.0.1'].includes(window.location.hostname);
};

function 提示已就绪(): boolean {
  return document.getElementById(离线缓存配置.更新提示元素) !== null;
}

function 显示更新提示(): void {
  if (!提示已就绪()) return;
  const 提示 = document.getElementById(离线缓存配置.更新提示元素)!;
  提示.textContent = 取文本('提示.版本不符');
  提示.classList.remove('hidden');
  提示.addEventListener('click', () => window.location.reload(), { once: true });
}

function 监听更新(注册: ServiceWorkerRegistration): void {
  注册.addEventListener('updatefound', () => {
    const 新工作线程 = 注册.installing;
    if (!新工作线程) return;
    新工作线程.addEventListener('statechange', () => {
      if (新工作线程.state !== 'installed') return;
      if (!navigator.serviceWorker.controller) return;
      显示更新提示();
    });
  });
  const 原本受控 = Boolean(navigator.serviceWorker.controller);
  if (原本受控) 注册.update().catch((错误) => { 记录静默异常('离线缓存', '更新检查失败', 错误, { 频控: 600 }); });
  let 已提示 = false;
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (!原本受控 || 已提示) return;
    已提示 = true;
    显示更新提示();
  });
}

export function 注册离线缓存(): void {
  if (!可注册()) return;
  if ((globalThis as { __GTA6桌面?: unknown }).__GTA6桌面) return;
  const 地址 = `${import.meta.env.BASE_URL}${离线缓存配置.预热路径}`;
  const 注册 = (): void => {
    navigator.serviceWorker.register(地址, { scope: import.meta.env.BASE_URL, updateViaCache: 'none' })
      .then((注册项) => { 监听更新(注册项); })
      .catch((错误) => { 记录静默异常('离线缓存', '注册失败', 错误, { 频控: 20 }); });
  };
  if (document.readyState === 'complete') 注册();
  else window.addEventListener('load', 注册, { once: true });
}
