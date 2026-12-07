const { contextBridge, ipcRenderer } = require('electron');
const fs = require('node:fs');

const 版本前缀 = '--gta6-客户端版本=';
const 模式前缀 = '--gta6-窗口模式=';
const 登录路径前缀 = '--gta6-登录路径=';
const 版本参数 = process.argv.find((项) => 项.startsWith(版本前缀));
const 模式参数 = process.argv.find((项) => 项.startsWith(模式前缀));
const 登录路径参数 = process.argv.find((项) => 项.startsWith(登录路径前缀));
const 客户端版本 = 版本参数 ? 版本参数.slice(版本前缀.length) : '';
const 启动模式 = 模式参数 ? 模式参数.slice(模式前缀.length) : '全屏';
const 登录路径 = 登录路径参数 ? 登录路径参数.slice(登录路径前缀.length) : '';

function 读登录文件() {
  if (!登录路径) return null;
  try {
    const 内容 = JSON.parse(fs.readFileSync(登录路径, 'utf8'));
    return 内容 && typeof 内容 === 'object' && !Array.isArray(内容) ? 内容 : null;
  } catch {
    return null;
  }
}

let 登录缓存 = 读登录文件();

contextBridge.exposeInMainWorld('__GTA6桌面', true);
contextBridge.exposeInMainWorld('__GTA6桌面版本', 客户端版本);
contextBridge.exposeInMainWorld('__GTA6桌面内核', String(process.versions.electron || ''));
contextBridge.exposeInMainWorld('__GTA6登录', {
  读取: () => 登录缓存,
  保存: async (信息) => {
    const 结果 = await ipcRenderer.invoke('gta6:登录:保存', 信息);
    if (结果) 登录缓存 = 信息 && typeof 信息 === 'object' ? 信息 : null;
    return 结果;
  },
  清除: async () => {
    const 结果 = await ipcRenderer.invoke('gta6:登录:清除');
    if (结果) 登录缓存 = null;
    return 结果;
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
