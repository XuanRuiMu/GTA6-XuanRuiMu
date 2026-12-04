import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';

test('门禁自检_脚本未声明标识符必须被 no-undef 报红', () => {
  const 结果 = spawnSync(process.execPath, ['node_modules/eslint/bin/eslint.js', '--stdin', '--stdin-filename', 'scripts/探查.mjs'], {
    input: 'const 甲 = 1;\n乙未声明;\n',
    encoding: 'utf8'
  });
  assert.notEqual(结果.status, 0, `未声明标识符必须让 eslint 非 0 退出，实测 ${String(结果.status)}`);
  assert.match(`${结果.stdout}\n${结果.stderr}`, /no-undef/, '输出必须包含 no-undef，否则 scripts/**/*.mjs 的 no-undef 门禁是空的');
});

test('门禁自检_取证脚本自身必须过 no-undef', () => {
  const 结果 = spawnSync(process.execPath, ['node_modules/eslint/bin/eslint.js', 'scripts/载具撞人取证.mjs'], { encoding: 'utf8' });
  assert.equal(结果.status, 0, `scripts/载具撞人取证.mjs 必须 lint 干净：\n${结果.stdout}\n${结果.stderr}`);
});
