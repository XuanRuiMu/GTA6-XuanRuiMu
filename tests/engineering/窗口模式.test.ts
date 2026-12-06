import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { mkdtempSync, readFileSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const 引入 = createRequire(import.meta.url);
const 窗口模式 = 引入('../../desktop/窗口模式.cjs') as {
  模式表: readonly string[];
  默认模式: string;
  归一模式(值: unknown): string | null;
  下一模式(参见: unknown): string;
  读取模式(文件: string): string;
  写入模式(文件: string, 模式: unknown): string;
};

test('窗口模式_三种模式的名字与次序', () => {
  assert.deepEqual([...窗口模式.模式表], ['全屏', '无边框', '窗口化']);
  assert.equal(窗口模式.默认模式, '全屏');
  for (const 名 of 窗口模式.模式表) assert.equal(窗口模式.归一模式(名), 名);
});

test('窗口模式_F11 依次轮转且末尾回到全屏', () => {
  assert.equal(窗口模式.下一模式('全屏'), '无边框');
  assert.equal(窗口模式.下一模式('无边框'), '窗口化');
  assert.equal(窗口模式.下一模式('窗口化'), '全屏');
  assert.equal(窗口模式.下一模式('未知'), '无边框');
});

test('窗口模式_英文别名与脏值归一', () => {
  assert.equal(窗口模式.归一模式('fullscreen'), '全屏');
  assert.equal(窗口模式.归一模式('Frameless'), '无边框');
  assert.equal(窗口模式.归一模式(' windowed '), '窗口化');
  assert.equal(窗口模式.归一模式('borderless'), '无边框');
  assert.equal(窗口模式.归一模式(''), null);
  assert.equal(窗口模式.归一模式(undefined), null);
  assert.equal(窗口模式.归一模式(42), null);
  assert.equal(窗口模式.归一模式('{}'), null);
});

test('窗口模式_落盘到用户目录_损坏文件回落全屏', () => {
  const 目录 = mkdtempSync(path.join(tmpdir(), 'gta6-窗口-'));
  try {
    const 文件 = path.join(目录, '子目录', '窗口模式.json');
    assert.equal(窗口模式.读取模式(文件), '全屏');
    assert.equal(窗口模式.写入模式(文件, '无边框'), '无边框');
    assert.deepEqual(JSON.parse(readFileSync(文件, 'utf8')), { 模式: '无边框' });
    assert.equal(窗口模式.读取模式(文件), '无边框');
    assert.equal(窗口模式.写入模式(文件, '乱写'), '全屏');
    assert.equal(窗口模式.读取模式(文件), '全屏');
    writeFileSync(文件, '{坏 json', 'utf8');
    assert.equal(窗口模式.读取模式(文件), '全屏');
  } finally {
    rmSync(目录, { recursive: true, force: true });
  }
});

test('窗口模式_主进程按模式给窗口参数_预加载只暴露白名单通道', () => {
  const 根 = fileURLToPath(new URL('../../', import.meta.url));
  const 主进程 = readFileSync(path.join(根, 'desktop/主进程.cjs'), 'utf8');
  const 预加载 = readFileSync(path.join(根, 'desktop/预加载.cjs'), 'utf8');
  assert.ok(主进程.includes("if (模式 === '无边框') return { frame: false, fullscreen: false"));
  assert.ok(主进程.includes("if (模式 === '窗口化') return { frame: true, fullscreen: false"));
  assert.ok(主进程.includes("return { frame: false, fullscreen: true"));
  assert.ok(主进程.includes("ipcMain.handle('gta6:窗口:设置模式'"));
  assert.ok(主进程.includes("ipcMain.handle('gta6:窗口:取模式'"));
  assert.ok(主进程.includes('切换窗口模式(下一模式(当前模式))'), 'F11 走三态轮转');
  assert.ok(主进程.includes("写入模式(模式配置路径(), 规范)"));
  assert.ok(主进程.includes("app.getPath('userData')"));
  assert.ok(预加载.includes("ipcRenderer.invoke('gta6:窗口:设置模式', 模式)"));
  assert.ok(预加载.includes("ipcRenderer.invoke('gta6:窗口:取模式')"));
  for (const 通道 of ['最小化', '最大化', '关闭']) assert.ok(预加载.includes(`ipcRenderer.invoke('gta6:窗口:${通道}')`));
  assert.ok(!预加载.includes('ipcRenderer.send('), '只走 invoke，不给页面任意通道');
});
