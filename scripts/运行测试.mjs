import { spawnSync } from 'node:child_process';
import { readdirSync } from 'node:fs';
import { join } from 'node:path';
const files = readdirSync('tests', { recursive: true }).filter(file => file.endsWith('.test.ts') || file.endsWith('测试.ts')).map(file => join('tests', file));
const result = spawnSync(process.execPath, ['--import', 'tsx', '--test', '--test-timeout=15000', '--test-force-exit', ...files], { stdio: 'inherit', env: { ...process.env, GTA6_JWT_SECRET: process.env.GTA6_JWT_SECRET || 'test-secret', GTA6_SQLITE_PATH: process.env.GTA6_SQLITE_PATH || ':memory:' } });
process.exit(result.status ?? 1);
