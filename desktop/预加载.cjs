const { contextBridge } = require('electron');

const 版本前缀 = '--gta6-客户端版本=';
const 版本参数 = process.argv.find((项) => 项.startsWith(版本前缀));
const 客户端版本 = 版本参数 ? 版本参数.slice(版本前缀.length) : '';

contextBridge.exposeInMainWorld('__GTA6桌面', true);
contextBridge.exposeInMainWorld('__GTA6桌面版本', 客户端版本);
contextBridge.exposeInMainWorld('__GTA6桌面内核', String(process.versions.electron || ''));
