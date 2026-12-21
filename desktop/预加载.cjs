const { contextBridge, ipcRenderer } = require('electron');
const { 读快照, 清除补丁 } = require('./登录存储.cjs');

const 版本前缀 = '--gta6-客户端版本=';
const 模式前缀 = '--gta6-窗口模式=';
const 登录路径前缀 = '--gta6-登录路径=';
const 版本参数 = process.argv.find((项) => 项.startsWith(版本前缀));
const 模式参数 = process.argv.find((项) => 项.startsWith(模式前缀));
const 登录路径参数 = process.argv.find((项) => 项.startsWith(登录路径前缀));
const 客户端版本 = 版本参数 ? 版本参数.slice(版本前缀.length) : '';
const 启动模式 = 模式参数 ? 模式参数.slice(模式前缀.length) : '全屏';
const 登录路径 = 登录路径参数 ? 登录路径参数.slice(登录路径前缀.length) : '';

const 归一快照 = (值) => (值 && typeof 值 === 'object' && !Array.isArray(值) ? 值 : null);
const 登录结果 = (结果, 缓存) => (结果 && typeof 结果 === 'object' ? 结果 : { 已写入: Boolean(结果), 信息: 缓存, 原因: '' });

const 初始快照 = 登录路径 ? 读快照(登录路径) : null;
if (初始快照 && 初始快照.读取失败码 && 初始快照.读取失败码 !== 'ENOENT') console.warn('GTA6_DESKTOP_LOGIN', '登录文件读取失败', JSON.stringify({ 码: 初始快照.读取失败码 }));
let 登录缓存 = 初始快照 ? 初始快照.信息 : null;
let 已被写入 = false;

void ipcRenderer.invoke('gta6:登录:读取').then((信息) => {
  if (!已被写入) 登录缓存 = 归一快照(信息) ?? 登录缓存;
}, (错误) => {
  console.warn('GTA6_DESKTOP_LOGIN', '登录读取失败', JSON.stringify({ 码: (错误 && 错误.code) || '' }));
});

contextBridge.exposeInMainWorld('__GTA6桌面', true);
contextBridge.exposeInMainWorld('__GTA6桌面版本', 客户端版本);
contextBridge.exposeInMainWorld('__GTA6桌面内核', String(process.versions.electron || ''));
contextBridge.exposeInMainWorld('__GTA6登录', {
  读取: () => 登录缓存,
  保存: async (补丁) => {
    已被写入 = true;
    if (补丁 && typeof 补丁 === 'object' && !Array.isArray(补丁)) 登录缓存 = { ...(登录缓存 ?? {}), ...补丁 };
    const 结果 = await ipcRenderer.invoke('gta6:登录:保存', 补丁);
    登录缓存 = 归一快照(结果 && 结果.信息) ?? 登录缓存;
    return 登录结果(结果, 登录缓存);
  },
  清除: async () => {
    已被写入 = true;
    登录缓存 = 归一快照({ ...(登录缓存 ?? {}), ...清除补丁 });
    const 结果 = await ipcRenderer.invoke('gta6:登录:清除');
    登录缓存 = 归一快照(结果 && 结果.信息) ?? 登录缓存;
    return 登录结果(结果, 登录缓存);
  }
});
contextBridge.exposeInMainWorld('__GTA6窗口', {
  启动模式,
  设置模式: (模式) => ipcRenderer.invoke('gta6:窗口:设置模式', 模式),
  取模式: () => ipcRenderer.invoke('gta6:窗口:取模式'),
  模式表: () => ipcRenderer.invoke('gta6:窗口:模式表'),
  最小化: () => ipcRenderer.invoke('gta6:窗口:最小化'),
  最大化: () => ipcRenderer.invoke('gta6:窗口:最大化'),
  关闭: () => ipcRenderer.invoke('gta6:窗口:关闭')
});
