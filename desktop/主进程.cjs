const { app, BrowserWindow, Menu, ipcMain, shell, nativeImage, dialog } = require('electron');
const http = require('node:http');
const https = require('node:https');
const net = require('node:net');
const tls = require('node:tls');
const fs = require('node:fs');
const path = require('node:path');
const { 记录静默异常 } = require('./静默异常.cjs');

const { 模式表, 默认模式, 归一模式, 下一模式, 读取模式, 写入模式 } = require('./窗口模式.cjs');
const { 建登录存储 } = require('./登录存储.cjs');
const { 建代理表, 取代理, 记会话, 取会话, 预热, 可重试 } = require('./上游连接.cjs');
const { 默认端口, 合法端口, 候选端口序列, 选可用端口 } = require('./端口选择.cjs');

const 线上源地址 = process.env.GTA6_DESKTOP_ORIGIN || 'https://gta6.xuanruimu.top';
const 应用名 = '侠盗猎车手';
const 作者名 = '玄锐暮';
const 版权方 = '燃烧之陨';
app.setName(应用名);
app.setAboutPanelOptions({ applicationName: 应用名, applicationVersion: app.getVersion(), version: app.getVersion(), copyright: `© ${版权方} ${作者名}`, credits: `作者：${作者名}　公司（版权）：${版权方}` });
const 转发路由 = ['/api', '/world'];
const 客户端目录 =
  [path.join(app.getAppPath(), 'dist', 'client'), path.join(process.cwd(), 'dist', 'client')].find((项) => fs.existsSync(项)) ||
  path.join(app.getAppPath(), 'dist', 'client');
const 上游代理 = 建代理表();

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
let 当前端口 = 0;
let 当前模式 = 默认模式;
let 重建中 = false;

const 模式配置路径 = () => path.join(app.getPath('userData'), '窗口模式.json');
const 登录信息路径 = () => path.join(app.getPath('userData'), '登录信息.json');
const 本地端口路径 = () => path.join(app.getPath('userData'), '本地端口.json');

function 读取本地端口() {
  try {
    const 内容 = JSON.parse(fs.readFileSync(本地端口路径(), 'utf8'));
    const 端口 = Number(内容 && 内容.端口);
    return Number.isInteger(端口) && 端口 > 1024 && 端口 < 65536 ? 端口 : 0;
  } catch {
    return 0;
  }
}

function 写入本地端口(端口) {
  try {
    fs.mkdirSync(path.dirname(本地端口路径()), { recursive: true });
    fs.writeFileSync(本地端口路径(), JSON.stringify({ 端口 }), { encoding: 'utf8' });
  } catch (错误) { 记录静默异常('主进程', '端口文件写入失败', 错误); }
}

let 登录存储 = null;
const 取登录存储 = () => {
  if (!登录存储) 登录存储 = 建登录存储({ 路径: 登录信息路径(), 告警: (码, 细节, 级别) => (级别 === 'error' ? console.error : console.warn)('GTA6_DESKTOP_LOGIN', 码, JSON.stringify(细节)) });
  return 登录存储;
};

const 模式窗口参数 = (模式) => {
  if (模式 === '无边框') return { frame: false, fullscreen: false, resizable: true, maximizable: false, movable: true };
  if (模式 === '窗口化') return { frame: true, fullscreen: false, resizable: true, maximizable: true, movable: true };
  return { frame: false, fullscreen: true, resizable: true, maximizable: false, movable: true };
};

function 读取版本() {
  for (const 根 of [app.getAppPath(), process.cwd()]) {
    try {
      const 清单 = JSON.parse(fs.readFileSync(path.join(根, 'package.json'), 'utf8'));
      if (typeof 清单.version === 'string' && 清单.version.length > 0) return 清单.version;
    } catch (错误) { 记录静默异常('主进程', '版本清单读取失败', 错误, { 频控: 20 }); }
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

function 缓存头(文件路径, 扩展名) {
  if (扩展名 === '.html') return 'no-store';
  if (文件路径.includes(`${path.sep}assets${path.sep}`)) return 'public, max-age=31536000, immutable';
  return 'public, max-age=3600';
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
      'cache-control': 缓存头(文件路径, 扩展名),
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

function 转发路径(路由) {
  return 转发路由.some((前缀) => 路由 === 前缀 || 路由.startsWith(前缀 + '/'));
}

function 解码路径(路径名) {
  try {
    return decodeURIComponent(路径名);
  } catch {
    return 路径名;
  }
}

function 解析上游(请求) {
  return new URL(请求.url, 线上源地址);
}

function 改写头部(请求, 目标, 保留连接 = false) {
  const 头部 = { ...请求.headers, host: 目标.host };
  if (!保留连接) delete 头部.connection;
  if (头部.origin) 头部.origin = 目标.origin;
  if (头部.referer) {
    try {
      const 来源 = new URL(头部.referer);
      头部.referer = 目标.origin + 来源.pathname + 来源.search;
    } catch {
      delete 头部.referer;
    }
  }
  return 头部;
}

function 转发接口(请求, 响应, 已重试 = false) {
  let 目标;
  try {
    目标 = 解析上游(请求);
  } catch {
    响应.writeHead(502, { 'content-type': 'application/json; charset=utf-8' });
    响应.end(JSON.stringify({ code: 'GTA6_DESKTOP_UPSTREAM_URL_INVALID' }));
    return;
  }
  const 头部 = 改写头部(请求, 目标);
  const 上游 = (目标.protocol === 'http:' ? http : https).request(目标, { method: 请求.method, headers: 头部, agent: 取代理(上游代理, 目标.protocol) }, (上游响应) => {
    记会话(上游代理, 目标.host, 上游响应.socket);
    响应.writeHead(上游响应.statusCode || 502, 上游响应.headers);
    上游响应.pipe(响应);
  });
  上游.on('error', (错误) => {
    if (!已重试 && !响应.headersSent && 可重试(请求.method, 错误)) {
      转发接口(请求, 响应, true);
      return;
    }
    if (!响应.headersSent) 响应.writeHead(502, { 'content-type': 'application/json; charset=utf-8' });
    响应.end(JSON.stringify({ code: 'GTA6_DESKTOP_UPSTREAM_UNREACHABLE' }));
  });
  请求.pipe(上游);
}

function 代理升级(请求, 套接字, 头部) {
  let 目标;
  try {
    目标 = 解析上游(请求);
  } catch {
    套接字.destroy();
    return;
  }
  if (!转发路径(解码路径(目标.pathname))) {
    套接字.destroy();
    return;
  }
  const 安全 = 目标.protocol === 'https:';
  const 端口 = Number(目标.port) || (安全 ? 443 : 80);
  const 会话 = 安全 ? 取会话(上游代理, 目标.host) : null;
  const 远端 = 安全
    ? tls.connect({ host: 目标.hostname, port: 端口, servername: 目标.hostname, ...(会话 ? { session: 会话 } : {}) })
    : net.connect({ host: 目标.hostname, port: 端口 });
  const 收摊 = () => {
    远端.destroy();
    套接字.destroy();
  };
  远端.setNoDelay(true);
  远端.once(安全 ? 'secureConnect' : 'connect', () => {
    if (安全) 记会话(上游代理, 目标.host, 远端);
    const 上游头部 = 改写头部(请求, 目标, true);
    const 头部行 = Object.entries(上游头部)
      .filter(([名]) => !['host', 'connection'].includes(名.toLowerCase()))
      .map(([名, 值]) => `${名}: ${值}`)
      .join('\r\n');
    远端.write(`${请求.method} ${目标.pathname}${目标.search} HTTP/1.1\r\nhost: ${目标.host}\r\nconnection: Upgrade\r\n${头部行}\r\n\r\n`);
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
  } catch (错误) { 记录静默异常('主进程', '路由解码失败', 错误, { 频控: 200 }); }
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

function 尝端口(端口) {
  return new Promise((结束, 失败) => {
    服务 = http.createServer(处理请求);
    服务.on('upgrade', 代理升级);
    服务.once('error', (错误) => {
      try { 服务.close(); } catch (错误) { 记录静默异常('主进程', '服务关闭失败', 错误, { 频控: 20 }); }
      if (错误 && 错误.code === 'EADDRINUSE') { 失败(错误); return; }
      失败(错误);
    });
    服务.listen(端口, '127.0.0.1', () => {
      服务.removeAllListeners('error');
      服务.on('error', (错误) => console.error('GTA6_DESKTOP_SERVER_ERROR', 错误));
      服务.keepAliveTimeout = 65000;
      服务.headersTimeout = 70000;
      结束(服务.address().port);
    });
  });
}

async function 启动服务() {
  const 序列 = 候选端口序列({ 持久化: 读取本地端口(), 环境覆盖: process.env.GTA6_DESKTOP_PORT });
  const { 端口, 失败表 } = await 选可用端口(序列, 尝端口);
  const 上次 = 读取本地端口();
  if (端口 !== 上次) 写入本地端口(端口);
  const 基准 = 合法端口(process.env.GTA6_DESKTOP_PORT) || 默认端口;
  if (端口 !== 基准) console.warn('GTA6_DESKTOP_PORT_SHIFT', `基准端口 ${基准} 不可用，改用 ${端口} 并写盘复用`);
  if (失败表.length) console.warn('GTA6_DESKTOP_PORT_RETRY', `前序候选绑定失败：${失败表.map(项 => `${项.端口}(${项.码})`).join(', ')}`);
  return 端口;
}

function 拦截快捷键(窗口) {
  窗口.webContents.setVisualZoomLevelLimits(1, 1).catch((错误) => { 记录静默异常('主进程', '缩放级别限制失败', 错误); });
  窗口.webContents.on('before-input-event', (事件, 输入) => {
    const 键 = String(输入.key).toLowerCase();
    const 控制 = 输入.control || 输入.meta;
    if (键 === 'f11') {
      事件.preventDefault();
      切换窗口模式(下一模式(当前模式));
      return;
    }
    const 开发者 = 键 === 'f12' || (控制 && 输入.shift && ['i', 'j', 'c'].includes(键));
    const 刷新 = 键 === 'f5' || (控制 && ['r'].includes(键));
    const 浏览器 = 控制 && ['p', 'f', 'g', 'u', 'w', '+', '-', '=', '0'].includes(键);
    if (开发者 || 刷新 || 浏览器) 事件.preventDefault();
  });
}

function 创建窗口(端口, 模式) {
  const 首页地址 = `http://127.0.0.1:${端口}/`;
  const 窗口 = new BrowserWindow({
    width: 1600,
    height: 900,
    minWidth: 1024,
    minHeight: 640,
    show: false,
    backgroundColor: '#000000',
    title: 应用名,
    icon: nativeImage.createFromPath(path.join(__dirname, '图标.ico')),
    autoHideMenuBar: true,
    ...模式窗口参数(模式),
    webPreferences: {
      preload: path.join(__dirname, '预加载.cjs'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: false,
      spellcheck: false,
      backgroundThrottling: false,
      additionalArguments: [`--gta6-客户端版本=${读取版本()}`, `--gta6-窗口模式=${模式}`, `--gta6-登录路径=${登录信息路径()}`]
    }
  });
  窗口.setMenuBarVisibility(false);
  窗口.once('ready-to-show', () => {
    if (模式 === '无边框') 窗口.maximize();
    窗口.show();
  });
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
    if (主窗口 === 窗口) 主窗口 = null;
  });
  窗口.loadURL(首页地址);
  主窗口 = 窗口;
  当前端口 = 端口;
  当前模式 = 模式;
}

function 重建窗口(模式) {
  const 旧窗口 = 主窗口;
  const 端口 = 当前端口 || (服务 && 服务.listening ? 服务.address().port : 0);
  if (!端口) return 当前模式;
  主窗口 = null;
  重建中 = true;
  if (旧窗口 && !旧窗口.isDestroyed()) 旧窗口.destroy();
  创建窗口(端口, 模式);
  重建中 = false;
  主窗口?.once('ready-to-show', () => 主窗口?.focus());
  return 当前模式;
}

function 切换窗口模式(模式) {
  const 规范 = 归一模式(模式) ?? 当前模式;
  写入模式(模式配置路径(), 规范);
  if (主窗口 && 规范 !== 当前模式) {
    当前模式 = 规范;
    重建窗口(规范);
  } else {
    当前模式 = 规范;
  }
  return 当前模式;
}

function 注册窗口通道() {
  ipcMain.handle('gta6:窗口:设置模式', (事件, 模式) => 切换窗口模式(模式));
  ipcMain.handle('gta6:窗口:取模式', () => 当前模式);
  ipcMain.handle('gta6:窗口:模式表', () => [...模式表]);
  ipcMain.handle('gta6:窗口:最小化', () => {
    主窗口?.minimize();
    return true;
  });
  ipcMain.handle('gta6:窗口:最大化', () => {
    if (!主窗口) return false;
    if (主窗口.isMaximized()) 主窗口.unmaximize();
    else 主窗口.maximize();
    return 主窗口.isMaximized();
  });
  ipcMain.handle('gta6:窗口:关闭', () => {
    主窗口?.close();
    return true;
  });
  ipcMain.handle('gta6:登录:读取', () => {
    try {
      return 取登录存储().读取();
    } catch (错误) {
      console.error('GTA6_DESKTOP_LOGIN', '登录读取异常', JSON.stringify({ 码: (错误 && 错误.code) || '' }));
      return null;
    }
  });
  ipcMain.handle('gta6:登录:保存', (事件, 补丁) => 取登录存储().写入(补丁));
  ipcMain.handle('gta6:登录:清除', () => 取登录存储().清除());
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
    注册窗口通道();
    void 预热(上游代理, 线上源地址);
    try {
      const 端口 = await 启动服务();
      创建窗口(端口, 读取模式(模式配置路径()));
    } catch (错误) {
      console.error('GTA6_DESKTOP_SERVER_FAILED', 错误);
      try { dialog.showErrorBox(应用名, String(错误 && 错误.message ? 错误.message : 错误)); } catch (框错误) { 记录静默异常('主进程', '失败弹窗展示失败', 框错误); }
      app.quit();
    }
    app.on('activate', () => {
      if (BrowserWindow.getAllWindows().length === 0 && 服务 && 服务.listening) 创建窗口(服务.address().port, 当前模式);
    });
  });
  app.on('window-all-closed', () => {
    if (!重建中) app.quit();
  });
  app.on('before-quit', () => {
    if (服务) 服务.close();
  });
}
