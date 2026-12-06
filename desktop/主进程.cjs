const { app, BrowserWindow, Menu, shell } = require('electron');
const http = require('node:http');
const https = require('node:https');
const net = require('node:net');
const tls = require('node:tls');
const fs = require('node:fs');
const path = require('node:path');

const 线上源地址 = process.env.GTA6_DESKTOP_ORIGIN || 'https://gta6.xuanruimu.top';
const 线上路径前缀 = '/GTA6';
const 客户端目录 =
  [path.join(app.getAppPath(), 'dist', 'client'), path.join(process.cwd(), 'dist', 'client')].find((项) => fs.existsSync(项)) ||
  path.join(app.getAppPath(), 'dist', 'client');
const 端口偏好 = Number(process.env.GTA6_DESKTOP_PORT) || 0;

const 类型表 = new Map([
  ['.html', 'text/html; charset=utf-8'],
  ['.js', 'text/javascript; charset=utf-8'],
  ['.mjs', 'text/javascript; charset=utf-8'],
  ['.css', 'text/css; charset=utf-8'],
  ['.json', 'application/json; charset=utf-8'],
  ['.webmanifest', 'application/manifest+json; charset=utf-8'],
  ['.svg', 'image/svg+xml'],
  ['.png', 'image/png'],
  ['.jpg', 'image/jpeg'],
  ['.jpeg', 'image/jpeg'],
  ['.webp', 'image/webp'],
  ['.gif', 'image/gif'],
  ['.ico', 'image/x-icon'],
  ['.glb', 'model/gltf-binary'],
  ['.gltf', 'model/gltf+json'],
  ['.bin', 'application/octet-stream'],
  ['.gz', 'application/gzip'],
  ['.wasm', 'application/wasm'],
  ['.mp3', 'audio/mpeg'],
  ['.ogg', 'audio/ogg'],
  ['.wav', 'audio/wav'],
  ['.mp4', 'video/mp4'],
  ['.ttf', 'font/ttf'],
  ['.woff', 'font/woff'],
  ['.woff2', 'font/woff2'],
  ['.ktx2', 'image/ktx2'],
  ['.hdr', 'image/vnd.radiance'],
  ['.txt', 'text/plain; charset=utf-8']
]);

let 主窗口 = null;
let 服务 = null;

function 读取版本() {
  for (const 根 of [app.getAppPath(), process.cwd()]) {
    try {
      const 清单 = JSON.parse(fs.readFileSync(path.join(根, 'package.json'), 'utf8'));
      if (typeof 清单.version === 'string' && 清单.version.length > 0) return 清单.version;
    } catch {}
  }
  return app.getVersion();
}

const 取类型 = (扩展名) => 类型表.get(String(扩展名).toLowerCase()) || 'application/octet-stream';

function 绝对路径(路径名) {
  let 解码;
  try {
    解码 = decodeURIComponent(路径名);
  } catch {
    return null;
  }
  const 相对 = path.normalize(解码).replace(/^([/\\])+/, '');
  const 绝对 = path.join(客户端目录, 相对);
  if (绝对 !== 客户端目录 && !绝对.startsWith(客户端目录 + path.sep)) return null;
  return 绝对;
}

function 送出文件(请求, 响应, 文件路径, 状态码 = 200) {
  fs.stat(文件路径, (错误, 信息) => {
    if (错误 || !信息.isFile()) {
      响应.writeHead(404, { 'content-type': 'text/plain; charset=utf-8' });
      响应.end('未找到');
      return;
    }
    const 扩展名 = path.extname(文件路径);
    响应.writeHead(状态码, {
      'content-type': 取类型(扩展名),
      'content-length': 信息.size,
      'cache-control': 扩展名 === '.html' ? 'no-store' : 'public, max-age=3600',
      'x-content-type-options': 'nosniff'
    });
    if (请求.method === 'HEAD') {
      响应.end();
      return;
    }
    const 流 = fs.createReadStream(文件路径);
    流.on('error', () => {
      if (!响应.headersSent) 响应.writeHead(500);
      响应.end();
    });
    流.pipe(响应);
  });
}

function 转发接口(请求, 响应) {
  let 目标;
  try {
    目标 = new URL(线上路径前缀 + 请求.url, 线上源地址);
  } catch {
    响应.writeHead(502, { 'content-type': 'application/json; charset=utf-8' });
    响应.end(JSON.stringify({ code: 'GTA6_DESKTOP_UPSTREAM_URL_INVALID' }));
    return;
  }
  const 头部 = { ...请求.headers, host: 目标.host };
  delete 头部.connection;
  const 上游 = (目标.protocol === 'http:' ? http : https).request(目标, { method: 请求.method, headers: 头部 }, (上游响应) => {
    响应.writeHead(上游响应.statusCode || 502, 上游响应.headers);
    上游响应.pipe(响应);
  });
  上游.on('error', () => {
    if (!响应.headersSent) 响应.writeHead(502, { 'content-type': 'application/json; charset=utf-8' });
    响应.end(JSON.stringify({ code: 'GTA6_DESKTOP_UPSTREAM_UNREACHABLE' }));
  });
  请求.pipe(上游);
}

function 代理升级(请求, 套接字, 头部) {
  let 目标;
  try {
    目标 = new URL(线上路径前缀 + 请求.url, 线上源地址);
  } catch {
    套接字.destroy();
    return;
  }
  const 安全 = 目标.protocol === 'https:';
  const 端口 = Number(目标.port) || (安全 ? 443 : 80);
  const 远端 = 安全
    ? tls.connect({ host: 目标.hostname, port: 端口, servername: 目标.hostname })
    : net.connect({ host: 目标.hostname, port: 端口 });
  const 收摊 = () => {
    远端.destroy();
    套接字.destroy();
  };
  远端.setNoDelay(true);
  远端.once(安全 ? 'secureConnect' : 'connect', () => {
    const 头部行 = Object.entries(请求.headers)
      .filter(([名]) => 名.toLowerCase() !== 'host')
      .map(([名, 值]) => `${名}: ${值}`)
      .join('\r\n');
    远端.write(`${请求.method} ${目标.pathname}${目标.search} HTTP/1.1\r\nhost: ${目标.host}\r\n${头部行}\r\n\r\n`);
    if (头部 && 头部.length > 0) 远端.write(头部);
    套接字.pipe(远端);
    远端.pipe(套接字);
  });
  远端.on('error', 收摊);
  套接字.on('error', 收摊);
  套接字.on('close', () => 远端.destroy());
}

function 处理请求(请求, 响应) {
  let 地址;
  try {
    地址 = new URL(请求.url || '/', 'http://127.0.0.1');
  } catch {
    响应.writeHead(400);
    响应.end();
    return;
  }
  let 路由 = 地址.pathname;
  try {
    路由 = decodeURIComponent(地址.pathname);
  } catch {}
  if (路由 === '/健康检查' || 路由 === '/healthz') {
    响应.writeHead(200, { 'content-type': 'application/json; charset=utf-8' });
    响应.end(JSON.stringify({ 状态: 'ok', 版本: 读取版本() }));
    return;
  }
  if (路由 === '/api' || 路由.startsWith('/api/')) {
    转发接口(请求, 响应);
    return;
  }
  if (请求.method !== 'GET' && 请求.method !== 'HEAD') {
    响应.writeHead(405, { 'content-type': 'text/plain; charset=utf-8' });
    响应.end('仅支持只读请求');
    return;
  }
  const 目标文件 = 地址.pathname === '/' ? path.join(客户端目录, 'index.html') : 绝对路径(地址.pathname);
  if (!目标文件) {
    响应.writeHead(404, { 'content-type': 'text/plain; charset=utf-8' });
    响应.end('未找到');
    return;
  }
  fs.stat(目标文件, (错误, 信息) => {
    if (错误 || !信息.isFile()) {
      if (!path.extname(目标文件)) {
        送出文件(请求, 响应, path.join(客户端目录, 'index.html'));
        return;
      }
      送出文件(请求, 响应, 目标文件);
      return;
    }
    送出文件(请求, 响应, 目标文件);
  });
}

function 启动服务() {
  return new Promise((结束, 失败) => {
    服务 = http.createServer(处理请求);
    服务.on('upgrade', 代理升级);
    服务.on('error', 失败);
    服务.listen(端口偏好, '127.0.0.1', () => 结束(服务.address().port));
  });
}

function 拦截快捷键(窗口) {
  窗口.webContents.setVisualZoomLevelLimits(1, 1).catch(() => {});
  窗口.webContents.on('before-input-event', (事件, 输入) => {
    const 键 = String(输入.key).toLowerCase();
    const 控制 = 输入.control || 输入.meta;
    if (键 === 'f11') {
      事件.preventDefault();
      窗口.setFullScreen(!窗口.isFullScreen());
      return;
    }
    const 开发者 = 键 === 'f12' || (控制 && 输入.shift && ['i', 'j', 'c'].includes(键));
    const 刷新 = 键 === 'f5' || (控制 && ['r'].includes(键));
    const 浏览器 = 控制 && ['p', 'f', 'g', 'u', 'w', '+', '-', '=', '0'].includes(键);
    if (开发者 || 刷新 || 浏览器) 事件.preventDefault();
  });
}

function 创建窗口(端口) {
  const 首页地址 = `http://127.0.0.1:${端口}/`;
  const 窗口 = new BrowserWindow({
    width: 1600,
    height: 900,
    minWidth: 1024,
    minHeight: 640,
    show: false,
    fullscreen: true,
    backgroundColor: '#000000',
    title: 'GTA6',
    autoHideMenuBar: true,
    webPreferences: {
      preload: path.join(__dirname, '预加载.cjs'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: false,
      spellcheck: false,
      backgroundThrottling: false,
      additionalArguments: [`--gta6-客户端版本=${读取版本()}`]
    }
  });
  窗口.setMenuBarVisibility(false);
  窗口.once('ready-to-show', () => 窗口.show());
  窗口.webContents.setWindowOpenHandler(({ url }) => {
    if (/^https?:/i.test(url)) shell.openExternal(url);
    return { action: 'deny' };
  });
  窗口.webContents.on('will-navigate', (事件, 地址) => {
    if (!地址.startsWith(首页地址)) 事件.preventDefault();
  });
  窗口.webContents.session.setPermissionRequestHandler((内容, 权限, 回调) => {
    回调(['fullscreen', 'pointerLock', 'clipboard-sanitized-write'].includes(权限));
  });
  拦截快捷键(窗口);
  窗口.on('closed', () => {
    主窗口 = null;
  });
  窗口.loadURL(首页地址);
  主窗口 = 窗口;
}

if (!app.requestSingleInstanceLock()) {
  app.quit();
} else {
  app.on('second-instance', () => {
    if (!主窗口) return;
    if (主窗口.isMinimized()) 主窗口.restore();
    主窗口.focus();
  });
  app.whenReady().then(async () => {
    Menu.setApplicationMenu(null);
    try {
      const 端口 = await 启动服务();
      创建窗口(端口);
    } catch (错误) {
      console.error('GTA6_DESKTOP_SERVER_FAILED', 错误);
      app.quit();
    }
    app.on('activate', () => {
      if (BrowserWindow.getAllWindows().length === 0 && 服务 && 服务.listening) 创建窗口(服务.address().port);
    });
  });
  app.on('window-all-closed', () => app.quit());
  app.on('before-quit', () => {
    if (服务) 服务.close();
  });
}
