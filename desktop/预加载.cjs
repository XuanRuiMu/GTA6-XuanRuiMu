const { contextBridge, ipcRenderer } = require('electron');

const 版本前缀 = '--gta6-客户端版本=';
const 模式前缀 = '--gta6-窗口模式=';
const 版本参数 = process.argv.find((项) => 项.startsWith(版本前缀));
const 模式参数 = process.argv.find((项) => 项.startsWith(模式前缀));
const 客户端版本 = 版本参数 ? 版本参数.slice(版本前缀.length) : '';
const 启动模式 = 模式参数 ? 模式参数.slice(模式前缀.length) : '全屏';

contextBridge.exposeInMainWorld('__GTA6桌面', true);
contextBridge.exposeInMainWorld('__GTA6桌面版本', 客户端版本);
contextBridge.exposeInMainWorld('__GTA6桌面内核', String(process.versions.electron || ''));
contextBridge.exposeInMainWorld('__GTA6窗口', {
  启动模式,
  设置模式: (模式) => ipcRenderer.invoke('gta6:窗口:设置模式', 模式),
  取模式: () => ipcRenderer.invoke('gta6:窗口:取模式'),
  模式表: () => ipcRenderer.invoke('gta6:窗口:模式表'),
  最小化: () => ipcRenderer.invoke('gta6:窗口:最小化'),
  最大化: () => ipcRenderer.invoke('gta6:窗口:最大化'),
  关闭: () => ipcRenderer.invoke('gta6:窗口:关闭')
});
