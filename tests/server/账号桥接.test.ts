import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { 本地账号桥 } from '../../server/persistence/账号桥接.js';
import { 初始玩家存档 } from '../../shared/domain/玩家状态.js';

test('账号桥_共享JWT身份_兼容用户ID并拒绝刷新令牌', async () => {
  const previous = process.env.GTA6_JWT_SECRET;
  process.env.GTA6_JWT_SECRET = 'bridge-test-secret';
  try {
    const bridge = 本地账号桥();
    const shared = bridge.sign('用户甲', '共享昵称');
    assert.deepEqual(await bridge.验证(shared), { ok: true, 用户: { id: '用户甲', name: '共享昵称' } });
    const refresh = bridge.signRefresh('用户甲');
    assert.deepEqual(await bridge.验证(refresh), { ok: false, 原因: '令牌无效' });
    assert.deepEqual(await bridge.验证('bad'), { ok: false, 原因: '令牌无效' });
  } finally {
    if (previous === undefined) delete process.env.GTA6_JWT_SECRET;
    else process.env.GTA6_JWT_SECRET = previous;
  }
});

test('账号桥_文件数据库_重建后存档仍存在', async () => {
  const directory = mkdtempSync(join(tmpdir(), 'leonida-bridge-'));
  const path = join(directory, 'world.sqlite');
  const previousSecret = process.env.GTA6_JWT_SECRET;
  const previousPath = process.env.GTA6_SQLITE_PATH;
  process.env.GTA6_JWT_SECRET = 'bridge-test-secret';
  process.env.GTA6_SQLITE_PATH = path;
  try {
    const first = 本地账号桥();
    await first.保存签名('a', '持久签名');
    await first.保存存档('a', { version: 1, cash: 888, casinoChips: 123, bank: 2, health: 70, armor: 3, wantedLevel: 1, wantedHeat: 4, weapons: { fists: { magazine: 0, reserve: 0 } }, currentWeapon: 'fists', missionProgress: { m1: 1 }, character: 'jason', 篮球得分: 0, 篮球投篮数: 0, 篮球冷却到: 0, 篮筐完成表: [], 专注值: 0, 专注增益记录: [] });
    first.关闭();
    const second = 本地账号桥();
    assert.equal((await second.读取存档('a') as { cash: number }).cash, 888);
    assert.equal((await second.读取存档('a') as { casinoChips: number }).casinoChips, 123);
    assert.equal((await second.查资料('a', 'a') as { signature: string }).signature, '持久签名');
    second.关闭();
  } finally {
    if (previousSecret === undefined) delete process.env.GTA6_JWT_SECRET; else process.env.GTA6_JWT_SECRET = previousSecret;
    if (previousPath === undefined) delete process.env.GTA6_SQLITE_PATH; else process.env.GTA6_SQLITE_PATH = previousPath;
    void directory;
  }
});

test('账号桥_旧快照不能覆盖新修订_格式版本写入二', async () => {
  const previousSecret = process.env.GTA6_JWT_SECRET;
  const previousPath = process.env.GTA6_SQLITE_PATH;
  process.env.GTA6_JWT_SECRET = 'bridge-test-secret';
  process.env.GTA6_SQLITE_PATH = ':memory:';
  const bridge = 本地账号桥();
  try {
    await bridge.保存存档('a', { ...初始玩家存档(), cash: 200 });
    const 新存档 = { ...初始玩家存档(), cash: 100, saveVersion: 1 };
    await bridge.保存存档('a', 新存档 as never);
    await bridge.保存存档('a', 初始玩家存档());
    const 结果 = await bridge.读取存档('a') as { cash: number; version: number; saveVersion: number };
    assert.equal(结果.cash, 100);
    assert.equal(结果.version, 2);
    assert.equal(结果.saveVersion, 2);
  } finally {
    bridge.关闭();
    if (previousSecret === undefined) delete process.env.GTA6_JWT_SECRET; else process.env.GTA6_JWT_SECRET = previousSecret;
    if (previousPath === undefined) delete process.env.GTA6_SQLITE_PATH; else process.env.GTA6_SQLITE_PATH = previousPath;
  }
});

test('账号桥_设置在线_资料与好友读取一致', async () => {
  const previousSecret = process.env.GTA6_JWT_SECRET;
  const previousPath = process.env.GTA6_SQLITE_PATH;
  process.env.GTA6_JWT_SECRET = 'bridge-test-secret';
  process.env.GTA6_SQLITE_PATH = ':memory:';
  const bridge = 本地账号桥();
  try {
    bridge.验证(bridge.sign('a', '甲'));
    bridge.验证(bridge.sign('b', '乙'));
    bridge.加好友('a', 'b');
    const 设置在线 = bridge.设置在线;
    assert.equal(typeof 设置在线, 'function');
    if (!设置在线) return;
    await 设置在线.call(bridge, 'a', true);
    assert.equal((await bridge.查资料('a', 'a'))?.online, true);
    assert.equal((await bridge.查好友('b'))[0]?.online, true);
    await 设置在线.call(bridge, 'a', false);
    assert.equal((await bridge.查资料('a', 'b'))?.online, false);
    assert.equal((await bridge.查好友('b'))[0]?.online, false);
  } finally {
    bridge.关闭();
    if (previousSecret === undefined) delete process.env.GTA6_JWT_SECRET; else process.env.GTA6_JWT_SECRET = previousSecret;
    if (previousPath === undefined) delete process.env.GTA6_SQLITE_PATH; else process.env.GTA6_SQLITE_PATH = previousPath;
  }
});
