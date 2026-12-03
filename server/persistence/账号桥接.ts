import { randomUUID } from 'node:crypto';
import { createRequire } from 'node:module';
import { mkdirSync } from 'node:fs';
import { dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { DatabaseSync } from 'node:sqlite';
import type { 账号资料 } from '../网络/账号接口.js';
import { 初始玩家存档, type 玩家存档 } from '../../shared/domain/玩家状态.js';
import type { 反馈记录 } from '../../shared/domain/反馈领域.js';

const require = createRequire(import.meta.url);
const { verify, sign } = require('jsonwebtoken') as typeof import('jsonwebtoken');

export interface 会话用户 { id: string; name: string }
export interface 账号桥 {
  验证(token: string): Promise<会话用户 | null>;
  读取存档(id: string): Promise<unknown>;
  保存存档(id: string, save: 玩家存档): Promise<void>;
  查资料(id: string, viewer: string): Promise<账号资料 | null>;
  查好友(id: string): Promise<账号资料[]>;
  保存签名(id: string, signature: string): Promise<void>;
  是好友(a: string, b: string): Promise<boolean>;
  设置在线?(id: string, online: boolean): Promise<void>;
  保存反馈?(记录: 反馈记录): Promise<void>;
  关闭(): void | Promise<void>;
}

function 密钥(): string {
  const value = process.env.GTA6_JWT_SECRET ?? process.env.JWT_SECRET ?? '';
  if (!value) throw new Error('GTA6_JWT_SECRET_REQUIRED');
  return value;
}

function 数据库路径(): string {
  return process.env.GTA6_SQLITE_PATH ?? (process.env.GTA6_DATA_DIR ? `${process.env.GTA6_DATA_DIR.replace(/[\\/]$/, '')}/leonida.sqlite` : fileURLToPath(new URL('../../data/leonida.sqlite', import.meta.url)));
}

function 打开数据库(): DatabaseSync {
  const path = 数据库路径();
  mkdirSync(dirname(path), { recursive: true });
  const database = new DatabaseSync(path);
  database.exec(`
    PRAGMA journal_mode = WAL;
    PRAGMA busy_timeout = 5000;
    CREATE TABLE IF NOT EXISTS 玩家存档 (
      用户ID TEXT PRIMARY KEY,
      数据 TEXT NOT NULL,
      更新时间 INTEGER NOT NULL
    );
    CREATE TABLE IF NOT EXISTS 玩家资料 (
      用户ID TEXT PRIMARY KEY,
      用户名 TEXT NOT NULL,
      签名 TEXT,
      在线 INTEGER NOT NULL DEFAULT 0
    );
    CREATE TABLE IF NOT EXISTS "GTA6玩家反馈" (
      编号 TEXT PRIMARY KEY,
      用户ID TEXT NOT NULL,
      类别 TEXT NOT NULL,
      正文 TEXT NOT NULL,
      联系 TEXT,
      画面 TEXT,
      客户端时间 REAL NOT NULL,
      服务器时间 INTEGER NOT NULL,
      状态 TEXT NOT NULL
    );
    CREATE INDEX IF NOT EXISTS 反馈按用户时间 ON "GTA6玩家反馈"(用户ID, 服务器时间);
    CREATE TABLE IF NOT EXISTS 好友关系 (
      用户甲 TEXT NOT NULL,
      用户乙 TEXT NOT NULL,
      PRIMARY KEY (用户甲, 用户乙),
      CHECK (用户甲 < 用户乙)
    );
  `);
  return database;
}

function 本地资料(database: DatabaseSync, id: string, viewer: string): 账号资料 | null {
  const row = database.prepare('SELECT 用户名, 签名, 在线 FROM 玩家资料 WHERE 用户ID = ?').get(id) as { 用户名: string; 签名: string | null; 在线: number } | undefined;
  if (!row) return null;
  const 朋友 = id === viewer || 是好友(database, id, viewer);
  return {
    id,
    name: row.用户名,
    yong_hu_ming: row.用户名,
    signature: 朋友 || row.签名 === null ? row.签名 : null,
    isSelf: id === viewer,
    isFriend: 朋友,
    online: row.在线 === 1,
  };
}

function 是好友(database: DatabaseSync, a: string, b: string): boolean {
  if (a === b) return true;
  const [甲, 乙] = a < b ? [a, b] : [b, a];
  return database.prepare('SELECT 1 FROM 好友关系 WHERE 用户甲 = ? AND 用户乙 = ? LIMIT 1').get(甲, 乙) !== undefined;
}

export function 本地账号桥(): 账号桥 & { sign: (id: string, name: string) => string; signRefresh: (id: string) => string; 加好友: (a: string, b: string) => void } {
  const database = openDatabaseForBridge();
  const 固定密钥 = 密钥();
  const 验证令牌 = (token: string): 会话用户 | null => {
    if (!token || token.length > 4096) return null;
    try {
      const claims = verify(token, 固定密钥, { algorithms: ['HS256'] }) as { sub?: unknown; 用户ID?: unknown; name?: unknown; yong_hu_ming?: unknown; ni_cheng?: unknown; tokenType?: unknown; exp?: unknown };
      if (claims.tokenType !== undefined && claims.tokenType !== 'access') return null;
      if (typeof claims.exp !== 'number' || claims.exp * 1000 <= Date.now()) return null;
      const id = typeof claims.sub === 'string' ? claims.sub : typeof claims.用户ID === 'string' ? claims.用户ID : '';
      if (!id || id.length > 64) return null;
      const name = typeof claims.name === 'string' ? claims.name : typeof claims.yong_hu_ming === 'string' ? claims.yong_hu_ming : typeof claims.ni_cheng === 'string' ? claims.ni_cheng : '';
      const 名称 = name.trim().replace(/[\u0000-\u001f\u007f-\u009f]/g, '').slice(0, 50) || id;
      database.prepare(`INSERT INTO 玩家资料(用户ID, 用户名) VALUES(?, ?)
        ON CONFLICT(用户ID) DO UPDATE SET 用户名 = excluded.用户名`).run(id, 名称);
      return { id, name: 名称 };
    } catch { return null; }
  };
  const 构造桥: 账号桥 & { sign: (id: string, name: string) => string; signRefresh: (id: string) => string; 加好友: (a: string, b: string) => void } = {
    sign: (id, name) => sign({ sub: id, name, tokenType: 'access', qianFaHaoMiao: Date.now() }, 固定密钥, { algorithm: 'HS256', expiresIn: '25m', jwtid: randomUUID() }),
    signRefresh: id => sign({ sub: id, tokenType: 'refresh' }, 固定密钥, { algorithm: 'HS256', expiresIn: '25m', jwtid: randomUUID() }),
    async 验证(token) { return 验证令牌(token); },
    async 读取存档(id) {
      const row = database.prepare('SELECT 数据 FROM 玩家存档 WHERE 用户ID = ?').get(id) as { 数据: string } | undefined;
      if (!row) return null;
      try { return JSON.parse(row.数据) as unknown; } catch { return null; }
    },
    async 保存存档(id, save) {
      database.exec('BEGIN IMMEDIATE');
      try {
        const row = database.prepare('SELECT 数据 FROM 玩家存档 WHERE 用户ID = ?').get(id) as { 数据: string } | undefined;
        const 当前数据 = row ? JSON.parse(row.数据) as { version?: unknown; saveVersion?: unknown } : null;
        const 当前修订 = Number(当前数据?.saveVersion ?? 0);
        const 快照修订 = Number((save as typeof save & { saveVersion?: unknown }).saveVersion ?? 0);
        if (当前修订 > 快照修订 || (当前数据?.version !== undefined && Number(当前数据.version) > Number(save.version))) {
          console.warn('[存档] 存档被旧修订覆盖保护', JSON.stringify({ 用户: id, 当前修订, 快照修订 }));
          database.exec('COMMIT');
          return;
        }
        const 数据 = JSON.stringify({ ...初始玩家存档(), ...save, version: 2, saveVersion: Math.max(当前修订, 快照修订) + 1 });
        database.prepare(`INSERT INTO 玩家存档(用户ID, 数据, 更新时间) VALUES(?, ?, ?)
          ON CONFLICT(用户ID) DO UPDATE SET 数据 = excluded.数据, 更新时间 = excluded.更新时间`).run(id, 数据, Date.now());
        database.exec('COMMIT');
      } catch (error) {
        database.exec('ROLLBACK');
        throw error;
      }
    },
    async 查资料(id, viewer) { return 本地资料(database, id, viewer); },
    async 查好友(id) {
      const rows = database.prepare(`SELECT CASE WHEN 用户甲 = ? THEN 用户乙 ELSE 用户甲 END AS 好友ID
        FROM 好友关系 WHERE 用户甲 = ? OR 用户乙 = ? ORDER BY 好友ID LIMIT 200`).all(id, id, id) as Array<{ 好友ID: string }>;
      return rows.map(row => 本地资料(database, row.好友ID, id)).filter((item): item is 账号资料 => item !== null);
    },
    async 保存签名(id, signature) {
      database.prepare(`INSERT INTO 玩家资料(用户ID, 用户名, 签名) VALUES(?, ?, ?)
        ON CONFLICT(用户ID) DO UPDATE SET 签名 = excluded.签名`).run(id, id, signature || null);
    },
    async 是好友(a, b) { return 是好友(database, a, b); },
    async 设置在线(id, online) {
      database.prepare(`INSERT INTO 玩家资料(用户ID, 用户名, 在线) VALUES(?, ?, ?)
        ON CONFLICT(用户ID) DO UPDATE SET 在线 = excluded.在线`).run(id, id, online ? 1 : 0);
    },
    加好友(a, b) {
      if (a === b) return;
      const [甲, 乙] = a < b ? [a, b] : [b, a];
      database.prepare('INSERT OR IGNORE INTO 好友关系(用户甲, 用户乙) VALUES(?, ?)').run(甲, 乙);
    },
    async 保存反馈(记录) {
      database.prepare(`INSERT INTO "GTA6玩家反馈"(编号, 用户ID, 类别, 正文, 联系, 画面, 客户端时间, 服务器时间, 状态)
        VALUES(?, ?, ?, ?, ?, ?, ?, ?, ?)`).run(记录.编号, 记录.用户id, 记录.类别, 记录.正文, 记录.联系, 记录.画面, 记录.客户端时间, 记录.服务器时间, 记录.状态);
    },
    关闭() { database.close(); },
  };
  return 构造桥;
}

function openDatabaseForBridge(): DatabaseSync {
  return 打开数据库();
}

export function 令牌过期时间(token: string): number {
  try { const claims = decodeToken(token); return typeof claims.exp === 'number' ? claims.exp * 1000 : 0; } catch { return 0; }
}

function decodeToken(token: string): { exp?: unknown } {
  const { decode } = require('jsonwebtoken') as typeof import('jsonwebtoken');
  return decode(token) as { exp?: unknown } | null ?? {};
}
