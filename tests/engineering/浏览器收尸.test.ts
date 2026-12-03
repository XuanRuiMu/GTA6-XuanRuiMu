import { test } from 'node:test';
import assert from 'node:assert/strict';
import { 判归属 } from '../../scripts/浏览器收尸.mjs';

const 表 = (行们: { 进程号: number; 父进程号: number; 创建毫秒: number; 命令行: string }[]) => new Map(行们.map(行 => [行.进程号, 行]));

test('只认自己这棵树：父节点是本进程才杀', () => {
  const 进程 = [
    { 进程号: 100, 父进程号: 1, 创建毫秒: 0, 命令行: 'node scripts/门禁.mjs' },
    { 进程号: 200, 父进程号: 1, 创建毫秒: 0, 命令行: 'node scripts/联机.mjs' },
    { 进程号: 101, 父进程号: 100, 创建毫秒: 5000, 命令行: 'chrome.exe --user-data-dir=/tmp/playwright_chromiumdev_profilereative --remote-debugging-pipe' },
    { 进程号: 201, 父进程号: 200, 创建毫秒: 5000, 命令行: 'chrome.exe --user-data-dir=/tmp/playwright_chromiumdev_profileother --remote-debugging-pipe' }
  ];
  const 上下文 = { 本进程号: 100, 起始毫秒: 4000, 进程表: 表(进程) };
  assert.equal(判归属(进程[2], 上下文), true);
  assert.equal(判归属(进程[3], 上下文), false);
});

test('创建时间早于本轮启动的不算', () => {
  const 进程 = [
    { 进程号: 100, 父进程号: 1, 创建毫秒: 0, 命令行: 'node scripts/门禁.mjs' },
    { 进程号: 101, 父进程号: 100, 创建毫秒: 1000, 命令行: 'chrome.exe --remote-debugging-pipe' }
  ];
  const 上下文 = { 本进程号: 100, 起始毫秒: 9000, 进程表: 表(进程), 容差毫秒: 500 };
  assert.equal(判归属(进程[1], 上下文), false);
});

test('隔一层子进程也能追到本进程', () => {
  const 进程 = [
    { 进程号: 100, 父进程号: 1, 创建毫秒: 0, 命令行: 'node scripts/门禁.mjs' },
    { 进程号: 102, 父进程号: 100, 创建毫秒: 3000, 命令行: 'node -e helper' },
    { 进程号: 103, 父进程号: 102, 创建毫秒: 4000, 命令行: 'chrome.exe --remote-debugging-pipe' }
  ];
  const 上下文 = { 本进程号: 100, 起始毫秒: 2500, 进程表: 表(进程) };
  assert.equal(判归属(进程[2], 上下文), true);
});

test('给了归属 profile 时命令行必须带它', () => {
  const 进程 = [
    { 进程号: 100, 父进程号: 1, 创建毫秒: 0, 命令行: 'node scripts/门禁.mjs' },
    { 进程号: 104, 父进程号: 100, 创建毫秒: 5000, 命令行: 'chrome.exe --user-data-dir=C:/tmp/playwright_chromiumdev_profileA' }
  ];
  const 上下文 = { 本进程号: 100, 起始毫秒: 4000, 进程表: 表(进程), 归属profile: 'playwright_chromiumdev_profileA' };
  assert.equal(判归属(进程[1], 上下文), true);
  assert.equal(判归属(进程[1], { ...上下文, 归属profile: 'playwright_chromiumdev_profileB' }), false);
});

test('父链断掉时不误杀', () => {
  const 进程 = [
    { 进程号: 105, 父进程号: 999, 创建毫秒: 5000, 命令行: 'chrome.exe --remote-debugging-pipe' }
  ];
  const 上下文 = { 本进程号: 100, 起始毫秒: 4000, 进程表: 表(进程) };
  assert.equal(判归属(进程[0], 上下文), false);
});
