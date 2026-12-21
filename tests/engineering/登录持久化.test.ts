import { test, after } from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

class 假存储 {
  private readonly 数据 = new Map<string, string>();
  private readonly 写入过 = new Set<string>();
  getItem(键: string): string | null { return this.数据.get(键) ?? null; }
  setItem(键: string, 值: string): void { this.数据.set(键, String(值)); this.写入过.add(键); }
  removeItem(键: string): void { this.数据.delete(键); }
  键集(): string[] { return [...this.数据.keys()]; }
  写入键集(): string[] { return [...this.写入过]; }
  清写入记录(): void { this.写入过.clear(); }
}

const 本地存储 = new 假存储();
const 会话存储 = new 假存储();
Object.defineProperty(globalThis, 'localStorage', { value: 本地存储, configurable: true, writable: true });
Object.defineProperty(globalThis, 'sessionStorage', { value: 会话存储, configurable: true, writable: true });

type 记录 = Record<string, unknown>;
type 写入结果 = { 已写入: boolean; 信息: 记录 | null; 原因: string };
type 登录存储 = { 读取(): 记录 | null; 写入(补丁: unknown): Promise<写入结果>; 清除(): Promise<写入结果> };

const 引入 = createRequire(import.meta.url);
const { 建登录存储 } = 引入('../../desktop/登录存储.cjs') as {
  建登录存储(配置: { 路径: string; 告警?: (码: string, 细节: Record<string, unknown>, 级别?: string) => void }): 登录存储;
};

const 目录 = mkdtempSync(path.join(tmpdir(), 'gta6-登录客户端-'));
const 文件 = path.join(目录, '登录信息.json');
let 存储: 登录存储 = 建登录存储({ 路径: 文件, 告警: () => {} });
const 调用: string[] = [];

const 待写: Promise<unknown>[] = [];

function 装桥(): void {
  Object.defineProperty(globalThis, '__GTA6登录', {
    value: {
      读取: () => 存储.读取(),
      保存: async (补丁: Record<string, unknown>) => {
        调用.push('保存');
        const 任务 = (async () => { const 结果 = await 存储.写入(补丁); return { 已写入: 结果.已写入, 信息: 结果.信息, 原因: 结果.原因 }; })();
        待写.push(任务);
        return 任务;
      },
      清除: async () => {
        调用.push('清除');
        const 任务 = (async () => { const 结果 = await 存储.清除(); return { 已写入: 结果.已写入, 信息: 结果.信息, 原因: 结果.原因 }; })();
        待写.push(任务);
        return 任务;
      }
    },
    configurable: true,
    writable: true
  });
}

async function 排空(): Promise<void> {
  while (待写.length > 0) {
    const 批 = 待写.splice(0, 待写.length);
    await Promise.all(批);
  }
  await new Promise<void>((结束) => setTimeout(结束, 0));
}

async function 重建(记录: 记录 | null): Promise<void> {
  await 排空();
  for (const 目标 of [文件, `${文件}.bak`]) rmSync(目标, { force: true });
  if (记录) writeFileSync(文件, JSON.stringify(记录), 'utf8');
  存储 = 建登录存储({ 路径: 文件, 告警: () => {} });
  调用.length = 0;
  装桥();
}

装桥();
const 账号 = await import('../../client/ui/账号数据.js');
const 项目根 = fileURLToPath(new URL('../../', import.meta.url));
const 读 = (路径: string): string => readFileSync(`${项目根}${路径}`, 'utf8');
const 等一拍 = () => new Promise<void>((结束) => setTimeout(结束, 0));
const 磁盘 = (): 记录 => JSON.parse(readFileSync(文件, 'utf8')) as 记录;

after(() => rmSync(目录, { recursive: true, force: true }));

test('桌面登录_自动登录落文件且不写网页存储', async () => {
  本地存储.removeItem('leonida.token');
  会话存储.removeItem('leonida.token');
  await 重建(null);
  账号.保存登录凭据({ token: 'TOKEN-1', refreshToken: 'REFRESH-1', refreshTokenId: 'ID-1' }, true);
  await 等一拍();
  assert.equal(调用.at(-1), '保存');
  assert.deepEqual(磁盘(), { 令牌: 'TOKEN-1', 刷新令牌: 'REFRESH-1', 刷新令牌ID: 'ID-1', 自动登录: true });
  assert.deepEqual(本地存储.键集(), []);
  assert.deepEqual(会话存储.键集(), []);
  assert.equal(账号.已保存登录(), true);
  assert.deepEqual(账号.读取登录凭据(), { token: 'TOKEN-1', refreshToken: 'REFRESH-1', refreshTokenId: 'ID-1' });
});

test('桌面登录_未勾自动登录_会话内可读_重启后不可读', async () => {
  await 重建(null);
  账号.保存登录凭据({ token: 'TOKEN-2' }, false);
  await 等一拍();
  assert.equal(磁盘().令牌, '');
  assert.equal(磁盘().自动登录, false);
  assert.deepEqual(账号.读取登录凭据(), { token: 'TOKEN-2', refreshToken: undefined, refreshTokenId: undefined });
  await 重建(磁盘());
  assert.equal(账号.读取登录凭据(), null);
  assert.equal(账号.已保存登录(), false);
});

test('桌面登录_退出登录清令牌保留记住的账号且返回 true', async () => {
  await 重建({ 令牌: 'TOKEN-3', 刷新令牌: 'R-3', 自动登录: true, 记住账号: true, 记住密码: true, 记住的账号: { 区号: '86', 本地号: '13800138000' } });
  本地存储.setItem('leonida.token', 'TOKEN-3');
  本地存储.setItem('leonida.autoLogin', '1');
  const 结果 = await 账号.清除登录凭据();
  assert.equal(结果, true);
  assert.equal(调用.at(-1), '清除');
  assert.deepEqual(磁盘(), { 令牌: '', 刷新令牌: '', 刷新令牌ID: '', 自动登录: false, 记住账号: true, 记住密码: false, 记住的账号: { 区号: '86', 本地号: '13800138000' } });
  assert.deepEqual(本地存储.键集(), []);
  assert.equal(账号.已保存登录(), false);
});

test('桌面登录_退出登录写盘失败改删文件_重启不会复活', async () => {
  await 重建({ 令牌: 'TOKEN-4', 自动登录: true });
  存储 = 建登录存储({ 路径: 文件, 告警: () => {} });
  const 原写 = 引入('node:fs').writeFileSync as typeof writeFileSync;
  (引入('node:fs') as Record<string, unknown>).writeFileSync = (目标: unknown, ...余: unknown[]) => {
    if (typeof 目标 === 'number') throw Object.assign(new Error('只读'), { code: 'EPERM' });
    return (原写 as (...参数: unknown[]) => unknown)(目标, ...余);
  };
  try {
    assert.equal(await 账号.清除登录凭据(), true);
  } finally {
    (引入('node:fs') as Record<string, unknown>).writeFileSync = 原写;
  }
  assert.equal(引入('node:fs').existsSync(文件), false);
  await 重建(null);
  assert.equal(账号.读取登录凭据(), null);
});

test('桌面登录_文件空令牌不回落网页旧令牌', async () => {
  本地存储.setItem('leonida.token', 'OLD-WEB-TOKEN');
  try {
    await 重建({ 令牌: '' });
    assert.equal(账号.读取登录凭据(), null);
    await 重建({ 令牌: '', 自动登录: false, 记住账号: true });
    assert.equal(账号.读取登录凭据(), null);
  } finally {
    本地存储.removeItem('leonida.token');
  }
});

test('桌面登录_没有桌面桥时只走网页存储', () => {
  const 桥 = (globalThis as { __GTA6登录?: unknown }).__GTA6登录;
  delete (globalThis as { __GTA6登录?: unknown }).__GTA6登录;
  try {
    账号.保存登录凭据({ token: 'WEB-ONLY' }, true);
    assert.equal(本地存储.getItem('leonida.token'), 'WEB-ONLY');
    assert.deepEqual(账号.读取登录凭据(), { token: 'WEB-ONLY', refreshToken: undefined, refreshTokenId: undefined });
    assert.equal(账号.已保存登录(), true);
    assert.equal(调用.length, 0);
  } finally {
    (globalThis as { __GTA6登录?: unknown }).__GTA6登录 = 桥;
    本地存储.removeItem('leonida.token');
  }
});

test('桌面登录_文件优先_缺字段回落旧网页数据_迁移后清空旧键', async () => {
  await 重建({ 令牌: 'T', 记住账号: false, 记住密码: false, 自动登录: false });
  本地存储.setItem('leonida.rememberAccount', '1');
  本地存储.setItem('leonida.rememberPassword', '1');
  本地存储.setItem('leonida.autoLogin', '1');
  try {
    assert.deepEqual(账号.读取账号选项(), { 记住账号: false, 记住密码: false, 自动登录: false });
    await 重建({ 令牌: 'T' });
    assert.deepEqual(账号.读取账号选项(), { 记住账号: true, 记住密码: true, 自动登录: true });
    await 排空();
    assert.equal(磁盘().记住账号, true);
    assert.equal(磁盘().记住密码, true);
    assert.equal(磁盘().自动登录, true);
    assert.deepEqual(本地存储.键集(), []);
  } finally {
    本地存储.removeItem('leonida.rememberAccount');
    本地存储.removeItem('leonida.rememberPassword');
    本地存储.removeItem('leonida.autoLogin');
  }
});

test('桌面登录_记住的账号文件优先_坏值降级不外泄', async () => {
  await 重建({ 记住的账号: { 区号: '852', 本地号: '91234567' } });
  本地存储.setItem('leonida.rememberedAccount', JSON.stringify({ 区号: '86', 本地号: '13800138000' }));
  try {
    assert.deepEqual(账号.读取记住账号(), { 区号: '852', 本地号: '91234567' });
    await 重建({ 记住的账号: null });
    assert.equal(账号.读取记住账号(), null);
    await 重建({ 令牌: 'T' });
    assert.deepEqual(账号.读取记住账号(), { 区号: '86', 本地号: '13800138000' });
    本地存储.removeItem('leonida.rememberedAccount');
    await 重建({ 记住的账号: ['86', '13800138000'] });
    assert.equal(账号.读取记住账号(), null);
    本地存储.setItem('leonida.rememberedAccount', '{坏 json');
    assert.equal(账号.读取记住账号(), null);
  } finally {
    本地存储.removeItem('leonida.rememberedAccount');
  }
});

test('桌面登录_保存账号选项写文件并同步记住的账号', async () => {
  await 重建({ 令牌: 'T-9', 自动登录: true });
  账号.保存账号选项({ 记住账号: true, 记住密码: true, 自动登录: true }, '86', '13800138000');
  await 等一拍();
  assert.equal(磁盘().记住账号, true);
  assert.equal(磁盘().记住密码, true);
  assert.equal(磁盘().自动登录, true);
  assert.deepEqual(磁盘()['记住的账号'], { 区号: '86', 本地号: '13800138000' });
  assert.equal(磁盘().令牌, 'T-9');
  账号.保存账号选项({ 记住账号: true, 记住密码: true, 自动登录: true }, '86', '');
  await 等一拍();
  assert.deepEqual(磁盘()['记住的账号'], { 区号: '86', 本地号: '13800138000' });
  账号.保存账号选项({ 记住账号: false, 记住密码: false, 自动登录: false }, '', '');
  await 等一拍();
  assert.equal(磁盘()['记住的账号'], null);
  assert.equal(本地存储.getItem('leonida.rememberedAccount'), null);
});

test('桌面登录_桥返回脏值或抛错不崩_桌面不回退网页', async () => {
  本地存储.setItem('leonida.token', 'WEB-2');
  try {
    await 重建(null);
    for (const 脏值 of ['字符串', 42, ['数组'], null]) {
      Object.defineProperty(globalThis, '__GTA6登录', {
        value: { 读取: () => 脏值, 保存: async () => true, 清除: async () => true },
        configurable: true,
        writable: true
      });
      assert.equal(账号.读取登录凭据(), null);
      assert.equal(账号.读取记住账号(), null);
      assert.deepEqual(账号.读取账号选项(), { 记住账号: false, 记住密码: false, 自动登录: false });
    }
    Object.defineProperty(globalThis, '__GTA6登录', {
      value: { 读取: () => { throw new Error('桥坏了'); }, 保存: async () => true, 清除: async () => true },
      configurable: true,
      writable: true
    });
    assert.equal(账号.读取登录凭据(), null);
  } finally {
    装桥();
    本地存储.removeItem('leonida.token');
  }
});

test('桌面登录_桥缺方法时当作浏览器_不触碰桌面接口', () => {
  本地存储.setItem('leonida.token', 'WEB-3');
  const 桥 = (globalThis as { __GTA6登录?: unknown }).__GTA6登录;
  try {
    调用.length = 0;
    Object.defineProperty(globalThis, '__GTA6登录', { value: { 读取: () => null }, configurable: true, writable: true });
    assert.deepEqual(账号.读取登录凭据(), { token: 'WEB-3', refreshToken: undefined, refreshTokenId: undefined });
    账号.保存登录凭据({ token: 'WEB-4' }, true);
    assert.equal(调用.length, 0);
  } finally {
    (globalThis as { __GTA6登录?: unknown }).__GTA6登录 = 桥;
    本地存储.removeItem('leonida.token');
  }
});

test('桌面登录_清除失败返回false并上报', async () => {
  await 重建({ 令牌: 'TOKEN-5', 自动登录: true });
  Object.defineProperty(globalThis, '__GTA6登录', {
    value: { 读取: () => 存储.读取(), 保存: async () => true, 清除: async () => false },
    configurable: true,
    writable: true
  });
  assert.equal(await 账号.清除登录凭据(), false);
  assert.deepEqual(账号.读取登录凭据(), { token: 'TOKEN-5', refreshToken: undefined, refreshTokenId: undefined });
  装桥();
});

test('桌面壳_端口韧性_登录存储接线_预加载注入', () => {
  const 主进程 = 读('desktop/主进程.cjs');
  assert.ok(主进程.includes("path.join(app.getPath('userData'), '登录信息.json')"));
  assert.ok(主进程.includes("require('./登录存储.cjs')"));
  assert.ok(主进程.includes("ipcMain.handle('gta6:登录:读取'"));
  assert.ok(主进程.includes("ipcMain.handle('gta6:登录:保存'"));
  assert.ok(主进程.includes("ipcMain.handle('gta6:登录:清除'"));
  assert.ok(主进程.includes('--gta6-登录路径='));
  assert.ok(主进程.includes("require('./端口选择.cjs')"), '端口韧性走独立纯函数模块');
  assert.ok(主进程.includes('候选端口序列({ 持久化: 读取本地端口(), 环境覆盖: process.env.GTA6_DESKTOP_PORT })'), '候选优先级：持久化→环境覆盖→默认');
  assert.ok(主进程.includes("错误.code === 'EADDRINUSE'"));
  assert.ok(主进程.includes("path.join(app.getPath('userData'), '本地端口.json')"));
  assert.ok(主进程.includes('写入本地端口(端口)'));
  const 预加载 = 读('desktop/预加载.cjs');
  assert.ok(预加载.includes("exposeInMainWorld('__GTA6登录'"));
  assert.ok(预加载.includes("ipcRenderer.invoke('gta6:登录:读取')"));
  assert.ok(预加载.includes("ipcRenderer.invoke('gta6:登录:保存'"));
  assert.ok(预加载.includes('清除补丁'));
  assert.ok(!预加载.includes('sendSync'));
  assert.ok(!预加载.includes("require('node:fs')"));
  const 账号界面 = 读('client/ui/账号界面.ts');
  const 恢复段 = 账号界面.slice(账号界面.indexOf('async function 恢复会话'), 账号界面.indexOf('function 填充条款链接'));
  assert.ok(恢复段.includes('进入游戏()'), '恢复会话必须复用进入游戏');
  assert.ok(!恢复段.includes('启动加载()'));
  const 认证卡片 = 读('client/ui/认证卡片.ts');
  assert.ok(!认证卡片.includes('读取账号选项本地'));
  assert.ok(!认证卡片.includes('leonida.rememberAccount'));
  assert.ok(认证卡片.includes('读取账号选项()'));
  const 入口 = 读('client/入口.ts');
  assert.ok(入口.includes('已保存登录()'));
  assert.ok(!入口.includes("localStorage.getItem('leonida.token')"));
});

test('桌面登录_保存账号选项只落文件不写网页存储', async () => {
  await 重建(null);
  本地存储.清写入记录();
  会话存储.清写入记录();
  账号.保存账号选项({ 记住账号: true, 记住密码: true, 自动登录: true }, '86', '13800138000');
  await 排空();
  assert.deepEqual(本地存储.写入键集(), []);
  assert.deepEqual(会话存储.写入键集(), []);
  assert.deepEqual(本地存储.键集(), []);
  assert.deepEqual(会话存储.键集(), []);
  assert.equal(磁盘().记住账号, true);
  assert.equal(磁盘().记住密码, true);
  assert.equal(磁盘().自动登录, true);
  assert.deepEqual(磁盘()['记住的账号'], { 区号: '86', 本地号: '13800138000' });
});

test('桌面登录_旧网页登录数据迁移进文件后清掉旧键', async () => {
  await 重建(null);
  本地存储.setItem('leonida.rememberAccount', '1');
  本地存储.setItem('leonida.rememberPassword', '1');
  本地存储.setItem('leonida.autoLogin', '1');
  本地存储.setItem('leonida.rememberedAccount', JSON.stringify({ 区号: '86', 本地号: '13800138000' }));
  本地存储.清写入记录();
  会话存储.清写入记录();
  try {
    assert.deepEqual(账号.读取账号选项(), { 记住账号: true, 记住密码: true, 自动登录: true });
    assert.deepEqual(账号.读取记住账号(), { 区号: '86', 本地号: '13800138000' });
    await 排空();
    assert.equal(磁盘().记住账号, true);
    assert.equal(磁盘().记住密码, true);
    assert.equal(磁盘().自动登录, true);
    assert.deepEqual(磁盘()['记住的账号'], { 区号: '86', 本地号: '13800138000' });
    assert.deepEqual(本地存储.键集(), []);
    assert.deepEqual(会话存储.键集(), []);
    assert.deepEqual(本地存储.写入键集(), []);
  } finally {
    for (const 键 of ['leonida.rememberAccount', 'leonida.rememberPassword', 'leonida.autoLogin', 'leonida.rememberedAccount']) 本地存储.removeItem(键);
  }
});

test('桌面登录_退出登录清掉全部旧网页登录键', async () => {
  await 重建({ 令牌: 'T-退出', 自动登录: true });
  本地存储.setItem('leonida.token', 'T-退出');
  本地存储.setItem('leonida.refreshToken', 'R-退出');
  本地存储.setItem('leonida.refreshTokenId', 'I-退出');
  本地存储.setItem('leonida.autoLogin', '1');
  本地存储.setItem('leonida.rememberAccount', '1');
  本地存储.setItem('leonida.rememberPassword', '1');
  本地存储.setItem('leonida.rememberedAccount', JSON.stringify({ 区号: '86', 本地号: '13800138000' }));
  const 结果 = await 账号.清除登录凭据();
  assert.equal(结果, true);
  assert.deepEqual(本地存储.键集(), []);
  assert.deepEqual(会话存储.键集(), []);
});

test('桌面登录_文件缺字段时逐字段回落旧网页数据', async () => {
  await 重建({ 令牌: 'T-逐字段', 记住账号: true });
  本地存储.setItem('leonida.rememberPassword', '1');
  本地存储.setItem('leonida.autoLogin', '1');
  try {
    assert.deepEqual(账号.读取账号选项(), { 记住账号: true, 记住密码: true, 自动登录: true });
    await 排空();
    assert.equal(磁盘().记住密码, true);
    assert.equal(磁盘().自动登录, true);
  } finally {
    本地存储.removeItem('leonida.rememberPassword');
    本地存储.removeItem('leonida.autoLogin');
  }
});

test('网页端_账号选项只存网页本地存储', () => {
  const 桥 = (globalThis as { __GTA6登录?: unknown }).__GTA6登录;
  const 前 = 调用.length;
  delete (globalThis as { __GTA6登录?: unknown }).__GTA6登录;
  try {
    账号.保存账号选项({ 记住账号: true, 记住密码: true, 自动登录: true }, '86', '13800138000');
    assert.equal(本地存储.getItem('leonida.rememberAccount'), '1');
    assert.equal(本地存储.getItem('leonida.rememberPassword'), '1');
    assert.equal(本地存储.getItem('leonida.autoLogin'), '1');
    assert.deepEqual(JSON.parse(本地存储.getItem('leonida.rememberedAccount') || 'null'), { 区号: '86', 本地号: '13800138000' });
    assert.deepEqual(账号.读取账号选项(), { 记住账号: true, 记住密码: true, 自动登录: true });
    assert.deepEqual(账号.读取记住账号(), { 区号: '86', 本地号: '13800138000' });
    assert.equal(调用.length, 前);
  } finally {
    (globalThis as { __GTA6登录?: unknown }).__GTA6登录 = 桥;
    for (const 键 of ['leonida.rememberAccount', 'leonida.rememberPassword', 'leonida.autoLogin', 'leonida.rememberedAccount']) 本地存储.removeItem(键);
  }
});
