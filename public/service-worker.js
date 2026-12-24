const 版本 = 'v5';
const 缓存前缀 = 'gta6-离线';
const 静态缓存名 = `${缓存前缀}-${版本}-静态`;
const 运行时缓存名 = `${缓存前缀}-${版本}-运行时`;
const 网络等待毫秒 = 4000;
const 单文件缓存上限 = 16 * 1024 * 1024;

const 预缓存清单 = [
  './',
  './index.html',
  './manifest.webmanifest',
  './fonts/barlow-condensed-500.woff2',
  './fonts/barlow-condensed-600.woff2',
  './fonts/barlow-condensed-700.woff2',
  './fonts/barlow-condensed-800.woff2',
  './fonts/barlow-condensed-900.woff2',
  './fonts/overpass-variable.woff2',
  './images/login-cover-1376.webp',
  './images/login-cover-688.webp',
  './images/login-wechat-button.png',
  './images/login-qq-button.png',
  './images/适龄提示.png',
  './图标/图标-192.png',
  './图标/图标-512.png',
  './图标/图标-512-maskable.png',
  './图标/apple-touch-icon.png',
  './图标/favicon-32.png'
];

const 直通前缀 = ['/api/', '/world', '/download/'];
const 首页回退 = './index.html';

const 归属缓存 = (路径) => {
  if (路径.startsWith('/assets/') || 路径.includes('/assets/')) return 静态缓存名;
  return 运行时缓存名;
};

const 可缓存响应 = (响应, 请求) => 响应 && 响应.status === 200 && 响应.type === 'basic' && !请求.headers.has('range');

const 支持网页图 = (请求) => /image\/webp/i.test(请求.headers.get('accept') || '');

const 网页图地址 = (地址) => new URL(地址.href.replace(/\.png$/i, '.webp'));

const 可替代贴图 = (地址) => /\/textures\/.+\.png$/i.test(地址.pathname);

const 字节上限内 = (响应) => {
  const 长度 = Number(响应.headers.get('content-length') || 0);
  return !长度 || 长度 <= 单文件缓存上限;
};

self.addEventListener('install', (事件) => {
  事件.waitUntil(
    caches.open(静态缓存名).then(async (缓存) => {
      await Promise.all(预缓存清单.map((地址) => 缓存.add(地址).catch(() => undefined)));
      if (!self.registration.active) await self.skipWaiting();
    })
  );
});

self.addEventListener('activate', (事件) => {
  事件.waitUntil(
    caches.keys().then(async (键们) => {
      await Promise.all(键们.filter((键) => 键.startsWith(`${缓存前缀}-`) && 键 !== 静态缓存名 && 键 !== 运行时缓存名).map((键) => caches.delete(键)));
      await self.clients.claim();
    })
  );
});

self.addEventListener('message', (事件) => {
  if (事件.data?.类型 === '跳过等待') self.skipWaiting();
  if (事件.data?.类型 === '取版本') 事件.source?.postMessage({ 类型: '版本', 版本 });
});

async function 带超时取网络(请求, 毫秒) {
  const 控制器 = new AbortController();
  const 计时 = setTimeout(() => 控制器.abort(), 毫秒);
  try {
    return await fetch(请求, { signal: 控制器.signal });
  } finally {
    clearTimeout(计时);
  }
}

async function 导航请求(事件) {
  try {
    const 响应 = await 带超时取网络(事件.request, 网络等待毫秒);
    if (可缓存响应(响应, 事件.request)) {
      const 缓存 = await caches.open(静态缓存名);
      await 缓存.put(首页回退, 响应.clone());
    }
    return 响应;
  } catch {
    const 缓存命中 = await caches.match(首页回退, { ignoreSearch: true });
    return 缓存命中 || (await caches.match('./', { ignoreSearch: true })) || Response.error();
  }
}

async function 静态资源(请求, 地址) {
  const 命中 = await caches.match(请求, { ignoreSearch: true });
  if (命中) return 命中;
  try {
    const 响应 = await fetch(请求);
    if (可缓存响应(响应, 请求) && 字节上限内(响应)) {
      const 缓存 = await caches.open(归属缓存(地址.pathname));
      await 缓存.put(请求, 响应.clone());
    }
    return 响应;
  } catch {
    return (await caches.match(请求, { ignoreSearch: true })) || Response.error();
  }
}

async function 贴图请求(请求, 地址) {
  if (!可替代贴图(地址) || !支持网页图(请求)) return 静态资源(请求, 地址);
  const 网页地址 = 网页图地址(地址);
  const 缓存命中 = await caches.match(网页地址);
  if (缓存命中) return 缓存命中;
  try {
    const 响应 = await fetch(网页地址);
    if (可缓存响应(响应, 请求) && 字节上限内(响应)) {
      const 缓存 = await caches.open(归属缓存(地址.pathname));
      await 缓存.put(网页地址, 响应.clone());
    }
    return 响应;
  } catch {
    return 静态资源(请求, 地址);
  }
}

self.addEventListener('fetch', (事件) => {
  const 请求 = 事件.request;
  if (请求.method !== 'GET') return;
  const 地址 = new URL(请求.url);
  if (地址.origin !== self.location.origin) return;
  if (直通前缀.some((前缀) => 地址.pathname.startsWith(前缀))) return;
  if (请求.mode === 'navigate') { 事件.respondWith(导航请求(事件)); return; }
  事件.respondWith(贴图请求(请求, 地址));
});
