const 缓存名 = 'gta6-离线-2';
const 预缓存 = ['./', './index.html', './manifest.webmanifest', './图标/图标-192.png', './图标/图标-512.png', './图标/图标-512-maskable.png', './图标/apple-touch-icon.png', './图标/favicon-32.png', './images/适龄提示.png'];

self.addEventListener('install', (事件) => {
  事件.waitUntil(
    caches.open(缓存名).then(async (缓存) => {
      await Promise.all(
        预缓存.map((地址) => 缓存.add(地址).catch(() => undefined))
      );
      await self.skipWaiting();
    })
  );
});

self.addEventListener('activate', (事件) => {
  事件.waitUntil(
    caches.keys().then(async (键们) => {
      await Promise.all(键们.filter((键) => 键 !== 缓存名).map((键) => caches.delete(键)));
      await self.clients.claim();
    })
  );
});

const 可缓存 = (请求, 响应) =>
  响应 && 响应.status === 200 && 响应.type === 'basic' && !请求.headers.has('range');

self.addEventListener('fetch', (事件) => {
  const 请求 = 事件.request;
  if (请求.method !== 'GET') return;
  const 地址 = new URL(请求.url);
  if (地址.origin !== self.location.origin) return;
  if (地址.pathname.includes('/api/') || 地址.pathname.endsWith('/world')) return;

  事件.respondWith(
    (async () => {
      if (请求.mode === 'navigate') {
        try {
          const 响应 = await fetch(请求);
          const 缓存 = await caches.open(缓存名);
          await 缓存.put(请求, 响应.clone());
          return 响应;
        } catch {
          const 缓存命中 = await caches.match(请求, { ignoreSearch: true });
          return 缓存命中 || (await caches.match('./index.html')) || Response.error();
        }
      }
      const 缓存命中 = await caches.match(请求, { ignoreSearch: true });
      if (缓存命中) return 缓存命中;
      try {
        const 响应 = await fetch(请求);
        if (可缓存(请求, 响应)) {
          const 缓存 = await caches.open(缓存名);
          await 缓存.put(请求, 响应.clone());
        }
        return 响应;
      } catch {
        return (await caches.match(请求, { ignoreSearch: true })) || Response.error();
      }
    })()
  );
});
