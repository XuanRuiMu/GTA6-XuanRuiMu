import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

class 假存储 {
  private readonly 数据 = new Map<string, string>();
  getItem(键: string): string | null { return this.数据.get(键) ?? null; }
  setItem(键: string, 值: string): void { this.数据.set(键, String(值)); }
  removeItem(键: string): void { this.数据.delete(键); }
  键集(): string[] { return [...this.数据.keys()]; }
}

const 本地存储 = new 假存储();
const 会话存储 = new 假存储();
Object.defineProperty(globalThis, 'localStorage', { value: 本地存储, configurable: true, writable: true });
Object.defineProperty(globalThis, 'sessionStorage', { value: 会话存储, configurable: true, writable: true });

let 文件: Record<string, unknown> | null = null;
const 调用: string[] = [];
Object.defineProperty(globalThis, '__GTA6登录', {
  value: {
    读取: () => 文件,
    保存: async (信息: Record<string, unknown>) => { 调用.push('保存'); 文件 = 信息; return true; },
    清除: async () => { 调用.push('清除'); 文件 = null; return true; }
  },
  configurable: true,
  writable: true
});

const 账号 = await import('../../client/ui/账号数据.js');
const 项目根 = fileURLToPath(new URL('../../', import.meta.url));
const 读 = (路径: string): string => readFileSync(`${项目根}${路径}`, 'utf8');
const 等一拍 = () => new Promise<void>((结束) => setTimeout(结束, 0));

test('桌面登录_自动登录时令牌落本地文件并优先读回', async () => {
  本地存储.removeItem('leonida.token');
  会话存储.removeItem('leonida.token');
  账号.保存登录凭据({ token: 'TOKEN-1', refreshToken: 'REFRESH-1', refreshTokenId: 'ID-1' }, true);
  await 等一拍();
  assert.equal(调用.at(-1), '保存');
  assert.deepEqual(文件, {
    令牌: 'TOKEN-1',
    刷新令牌: 'REFRESH-1',
    刷新令牌ID: 'ID-1',
    自动登录: true,
    记住账号: false,
    记住密码: false,
    记住的账号: null
  });
  assert.equal(账号.已保存登录(), true);
  本地存储.removeItem('leonida.token');
  会话存储.removeItem('leonida.token');
  assert.deepEqual(账号.读取登录凭据(), { token: 'TOKEN-1', refreshToken: 'REFRESH-1', refreshTokenId: 'ID-1' });
});

test('桌面登录_未勾自动登录也落本地文件_重开直接进会话', async () => {
  会话存储.removeItem('leonida.token');
  账号.保存登录凭据({ token: 'TOKEN-2' }, false);
  await 等一拍();
  assert.equal(调用.at(-1), '保存');
  assert.equal((文件 as Record<string, unknown>).令牌, 'TOKEN-2');
  assert.equal((文件 as Record<string, unknown>).自动登录, false);
  assert.equal(会话存储.getItem('leonida.token'), 'TOKEN-2');
  assert.equal(本地存储.getItem('leonida.token'), null);
  会话存储.removeItem('leonida.token');
  assert.deepEqual(账号.读取登录凭据(), { token: 'TOKEN-2', refreshToken: undefined, refreshTokenId: undefined });
});

test('桌面登录_退出登录同时清文件与网页存储', async () => {
  文件 = { 令牌: 'TOKEN-3' };
  本地存储.setItem('leonida.token', 'TOKEN-3');
  账号.清除登录凭据();
  await 等一拍();
  assert.equal(调用.at(-1), '清除');
  assert.equal(文件, null);
  assert.equal(本地存储.getItem('leonida.token'), null);
  assert.equal(账号.已保存登录(), false);
});

test('桌面登录_没有桌面桥时回落到网页存储', async () => {
  const 桥 = (globalThis as { __GTA6登录?: unknown }).__GTA6登录;
  delete (globalThis as { __GTA6登录?: unknown }).__GTA6登录;
  try {
    本地存储.setItem('leonida.token', 'WEB-ONLY');
    assert.deepEqual(账号.读取登录凭据(), { token: 'WEB-ONLY', refreshToken: undefined, refreshTokenId: undefined });
    assert.equal(账号.已保存登录(), true);
  } finally {
    (globalThis as { __GTA6登录?: unknown }).__GTA6登录 = 桥;
    本地存储.removeItem('leonida.token');
  }
});

test('桌面壳_固定端口_登录文件读写_预加载注入', () => {
  const 主进程 = 读('desktop/主进程.cjs');
  assert.ok(主进程.includes("path.join(app.getPath('userData'), '登录信息.json')"));
  assert.ok(主进程.includes("ipcMain.handle('gta6:登录:读取'"));
  assert.ok(主进程.includes("ipcMain.handle('gta6:登录:保存'"));
  assert.ok(主进程.includes("ipcMain.handle('gta6:登录:清除'"));
  assert.ok(/const 固定端口 = Number\(process\.env\.GTA6_DESKTOP_PORT\) \|\| 47816;/.test(主进程));
  assert.ok(主进程.includes("错误.code === 'EADDRINUSE'"));
  assert.ok(主进程.includes("path.join(app.getPath('userData'), '本地端口.json')"));
  assert.ok(主进程.includes('写入本地端口(实得)'));
  assert.ok(主进程.includes('--gta6-登录路径='));
  const 预加载 = 读('desktop/预加载.cjs');
  assert.ok(预加载.includes("exposeInMainWorld('__GTA6登录'"));
  assert.ok(预加载.includes("ipcRenderer.invoke('gta6:登录:保存'"));
  const 账号界面 = 读('client/ui/账号界面.ts');
  const 恢复段 = 账号界面.slice(账号界面.indexOf('async function 恢复会话'), 账号界面.indexOf('function 填充条款链接'));
  assert.ok(恢复段.includes('进入游戏()'), '恢复会话必须复用进入游戏');
  assert.ok(!恢复段.includes('启动加载()'));
  const 入口 = 读('client/入口.ts');
  assert.ok(入口.includes('已保存登录()'));
  assert.ok(!入口.includes("localStorage.getItem('leonida.token')"));
});
