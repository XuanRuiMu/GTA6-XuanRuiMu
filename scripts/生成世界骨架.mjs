import { spawnSync } from 'node:child_process';
import { writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const 根 = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
process.chdir(根);

if (!process.execArgv.includes('tsx')) {
  const 重入 = spawnSync(process.execPath, ['--import', 'tsx', fileURLToPath(import.meta.url), ...process.argv.slice(2)], { stdio: 'inherit', cwd: 根 });
  process.exit(重入.status ?? 1);
}

const { 区域表 } = await import('../shared/domain/区域表.ts');
const { 区域骨架数据表 } = await import('../shared/domain/世界骨架数据.ts');
const { 扫描线海岸线段 } = await import('../shared/domain/世界几何.ts');

const 全部多边形 = 区域表.flatMap(区域 => [...区域骨架数据表[区域.id].陆地轮廓, ...区域骨架数据表[区域.id].水域孔洞]);
const 段 = 扫描线海岸线段(全部多边形, 20);
writeFileSync(new URL('../shared/domain/海岸线段.json', import.meta.url), JSON.stringify(段));
console.log('段数', 段.length, '首段', JSON.stringify(段[0]), '末段', JSON.stringify(段[段.length - 1]));
