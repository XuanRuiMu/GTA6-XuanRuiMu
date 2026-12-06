import { spawnSync } from 'node:child_process';
import { existsSync, statSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const 根目录 = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const 环境 = { ...process.env, GTA6_PREFIX: '' };
delete 环境.GTA6_DESKTOP_PORT;
环境.ELECTRON_MIRROR = 环境.ELECTRON_MIRROR || 'https://cdn.npmmirror.com/binaries/electron/';
环境.ELECTRON_BUILDER_BINARIES_MIRROR = 环境.ELECTRON_BUILDER_BINARIES_MIRROR || 'https://cdn.npmmirror.com/binaries/electron-builder-binaries/';

const 执行 = (入口, 参数) => {
  const 结果 = spawnSync(process.execPath, [入口, ...参数], { cwd: 根目录, env: 环境, stdio: 'inherit' });
  if (结果.error) throw 结果.error;
  if (结果.status !== 0) process.exit(结果.status ?? 1);
};

const 体积 = (文件) => `${(statSync(文件).size / 1048576).toFixed(1)} MB`;

console.log('桌面壳：构建客户端产物');
执行(path.join(根目录, 'node_modules', 'vite', 'bin', 'vite.js'), ['build']);

const 首页 = path.join(根目录, 'dist', 'client', 'index.html');
if (!existsSync(首页)) {
  console.error('桌面壳：dist/client/index.html 缺失，构建未产出可托管产物');
  process.exit(1);
}
console.log(`桌面壳：客户端产物就绪（index.html ${体积(首页)}）`);

console.log('桌面壳：打包单文件 exe');
执行(path.join(根目录, 'node_modules', 'electron-builder', 'cli.js'), ['--win', 'portable', '--config', 'desktop/打包配置.cjs', '--publish', 'never']);

const 产物 = path.join(根目录, 'dist', 'desktop', 'GTA6.exe');
if (!existsSync(产物)) {
  console.error('桌面壳：未找到 dist/desktop/GTA6.exe');
  process.exit(1);
}
console.log(`桌面壳：完成，产物 ${产物}（${体积(产物)}）`);
