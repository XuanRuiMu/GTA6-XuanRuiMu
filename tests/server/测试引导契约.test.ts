import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { 引导测试密钥, 引导测试库路径 } from '../测试引导.js';
import { 本地账号桥 } from '../../server/persistence/账号桥接.js';

const 项目根 = fileURLToPath(new URL('../../', import.meta.url));

test('测试引导_未设置密钥时导入即注入固定测试密钥', () => {
  const 输出 = execFileSync(process.execPath, ['--import', 'tsx', '-e', "import('./tests/测试引导.js').then(() => console.log(JSON.stringify({ 密钥: process.env.GTA6_JWT_SECRET ?? null, 库: process.env.GTA6_SQLITE_PATH ?? null })))"], {
    cwd: 项目根,
    env: (() => {
      const 环境 = { ...process.env };
      delete 环境.GTA6_JWT_SECRET;
      delete 环境.GTA6_SQLITE_PATH;
      return 环境;
    })(),
    encoding: 'utf8'
  });
  const 结果 = JSON.parse(输出.trim().split(/\r?\n/).at(-1) ?? '{}') as { 密钥: string | null; 库: string | null };
  assert.equal(结果.密钥, 引导测试密钥);
  assert.equal(结果.库, 引导测试库路径);
});

test('测试引导_不覆盖已经显式设置的密钥', () => {
  const 输出 = execFileSync(process.execPath, ['--import', 'tsx', '-e', "import('./tests/测试引导.js').then(() => console.log(process.env.GTA6_JWT_SECRET ?? 'null'))"], {
    cwd: 项目根,
    env: { ...process.env, GTA6_JWT_SECRET: '外部显式密钥' },
    encoding: 'utf8'
  });
  assert.equal(输出.trim().split(/\r?\n/).at(-1), '外部显式密钥');
});

test('测试引导_生产路径缺密钥仍然抛 GTA6_JWT_SECRET_REQUIRED', () => {
  const 密钥 = process.env.GTA6_JWT_SECRET;
  const 库路径 = process.env.GTA6_SQLITE_PATH;
  delete process.env.GTA6_JWT_SECRET;
  try {
    assert.throws(() => 本地账号桥(), /GTA6_JWT_SECRET_REQUIRED/, '生产代码必须自己要求真实密钥，测试引导不得替它兜底');
  } finally {
    if (密钥 === undefined) delete process.env.GTA6_JWT_SECRET; else process.env.GTA6_JWT_SECRET = 密钥;
  }
  assert.equal(process.env.GTA6_JWT_SECRET, 引导测试密钥);
  assert.equal(process.env.GTA6_SQLITE_PATH, 库路径);
  const 桥 = 本地账号桥();
  assert.equal(typeof 桥.验证, 'function');
  void 桥.关闭?.();
});
