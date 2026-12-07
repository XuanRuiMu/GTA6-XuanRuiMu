import { createRequire } from 'node:module';
import { mkdirSync } from 'node:fs';
import { dirname } from 'node:path';
import type { Pool } from 'pg';
import type { 玩家存档 } from '../../shared/domain/玩家状态.js';
import { 是槽位, 自动存档槽位 } from '../../shared/domain/存档.js';

const require = createRequire(import.meta.url);

export const 权威存档架构版本 = 2;

export const 权威存档建表语句 = `
CREATE TABLE IF NOT EXISTS "GTA6权威存档" (
  "用户id" TEXT NOT NULL,
  "槽位" TEXT NOT NULL,
  "数据" JSONB NOT NULL,
  "更新时间" TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY ("用户id", "槽位")
);
CREATE INDEX IF NOT EXISTS "GTA6权威存档_更新时间" ON "GTA6权威存档"("更新时间");
CREATE TABLE IF NOT EXISTS "GTA6架构版本" (
  "版本" INTEGER PRIMARY KEY,
  "应用时间" TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
`;

export const 权威存档SQLite建表语句 = `
CREATE TABLE IF NOT EXISTS "GTA6权威存档" (
  "用户id" TEXT NOT NULL,
  "槽位" TEXT NOT NULL,
  "数据" TEXT NOT NULL,
  "更新时间" INTEGER NOT NULL,
  PRIMARY KEY ("用户id", "槽位")
);
CREATE INDEX IF NOT EXISTS "GTA6权威存档_更新时间" ON "GTA6权威存档"("更新时间");
CREATE TABLE IF NOT EXISTS "GTA6架构版本" (
  "版本" INTEGER PRIMARY KEY,
  "应用时间" INTEGER NOT NULL
);
`;

export type 存档库 = {
  准备(): Promise<void>;
  读取(账号: string, 槽位: string): Promise<玩家存档 | null>;
  读取最新(账号: string): Promise<玩家存档 | null>;
  写入(账号: string, 槽位: string, 存档: 玩家存档): Promise<void>;
  删除(账号: string, 槽位: string): Promise<void>;
  关闭(): Promise<void>;
};

export type 存档库日志 = (级别: 'info' | 'warn' | 'error', 事件: string, 细节?: Record<string, unknown>) => void;

const 账号上限 = 128;

function 合法账号(账号: unknown): string | null {
  if (typeof 账号 !== 'string') return null;
  const 值 = 账号.trim();
  return 值.length > 0 && 值.length <= 账号上限 ? 值 : null;
}

function 合法槽位(槽位: unknown): string | null {
  return typeof 槽位 === 'string' && 是槽位(槽位) ? 槽位 : null;
}

function 克隆存档(存档: 玩家存档): 玩家存档 {
  return structuredClone(存档);
}

function 是存档对象(值: unknown): 值 is 玩家存档 {
  return Boolean(值) && typeof 值 === 'object' && !Array.isArray(值);
}

function 是旧修订(现有: 玩家存档 | null, 入库: 玩家存档): boolean {
  if (!现有) return false;
  const 现有修订 = Number((现有 as { saveVersion?: unknown }).saveVersion ?? 0);
  const 入库修订 = Number((入库 as { saveVersion?: unknown }).saveVersion ?? 0);
  return 现有修订 > 入库修订;
}

function 键(账号: string, 槽位: string): string {
  return `${账号}\u0000${槽位}`;
}

export function 取较新存档(甲: 玩家存档 | null, 乙: 玩家存档 | null): 玩家存档 | null {
  if (!甲) return 乙;
  if (!乙) return 甲;
  const 甲修订 = Number((甲 as { saveVersion?: unknown }).saveVersion ?? 0);
  const 乙修订 = Number((乙 as { saveVersion?: unknown }).saveVersion ?? 0);
  const 主 = 乙修订 > 甲修订 ? 乙 : 甲;
  const 副 = 主 === 甲 ? 乙 : 甲;
  const 设置 = (主 as { 设置?: unknown }).设置 ?? (副 as { 设置?: unknown }).设置;
  return 设置 === undefined ? 主 : { ...主, 设置 } as 玩家存档;
}

export function 建内存存档库(): 存档库 {
  const 数据 = new Map<string, 玩家存档>();
  return {
    async 准备() {},
    async 读取(账号, 槽位) {
      const 账号值 = 合法账号(账号);
      const 槽位值 = 合法槽位(槽位);
      if (!账号值 || !槽位值) return null;
      const 已有 = 数据.get(键(账号值, 槽位值));
      return 已有 ? 克隆存档(已有) : null;
    },
    async 读取最新(账号) {
      const 账号值 = 合法账号(账号);
      if (!账号值) return null;
      const 已有 = 数据.get(键(账号值, 自动存档槽位));
      return 已有 ? 克隆存档(已有) : null;
    },
    async 写入(账号, 槽位, 存档) {
      const 账号值 = 合法账号(账号);
      const 槽位值 = 合法槽位(槽位);
      if (!账号值 || !槽位值 || !是存档对象(存档)) return;
      if (是旧修订(数据.get(键(账号值, 槽位值)) ?? null, 存档)) return;
      数据.set(键(账号值, 槽位值), 克隆存档(存档));
    },
    async 删除(账号, 槽位) {
      const 账号值 = 合法账号(账号);
      const 槽位值 = 合法槽位(槽位);
      if (!账号值 || !槽位值) return;
      数据.delete(键(账号值, 槽位值));
    },
    async 关闭() {}
  };
}

export function 建SQLite存档库(路径: string, 日志?: 存档库日志): 存档库 {
  const { DatabaseSync } = require('node:sqlite') as typeof import('node:sqlite');
  mkdirSync(dirname(路径), { recursive: true });
  const 库 = new DatabaseSync(路径);
  库.exec('PRAGMA journal_mode = WAL; PRAGMA busy_timeout = 5000;');
  库.exec(权威存档SQLite建表语句);
  库.prepare('INSERT OR IGNORE INTO "GTA6架构版本"("版本", "应用时间") VALUES(?, ?)').run(权威存档架构版本, Date.now());
  const 执行 = (sql: string, 参数: unknown[]) => 库.prepare(sql).run(...参数 as never[]);
  const 取 = (sql: string, 参数: unknown[]) => 库.prepare(sql).get(...参数 as never[]) as { 数据?: unknown } | undefined;
  return {
    async 准备() {},
    async 读取(账号, 槽位) {
      const 账号值 = 合法账号(账号);
      const 槽位值 = 合法槽位(槽位);
      if (!账号值 || !槽位值) return null;
      const 行 = 取('SELECT "数据" FROM "GTA6权威存档" WHERE "用户id" = ? AND "槽位" = ? LIMIT 1', [账号值, 槽位值]);
      if (!行 || typeof 行.数据 !== 'string') return null;
      try {
        const 解析 = JSON.parse(行.数据) as unknown;
        return 是存档对象(解析) ? 解析 : null;
      } catch (错误) {
        日志?.('error', '权威存档解析失败', { 用户: 账号值, 槽位: 槽位值, 原因: 错误 instanceof Error ? 错误.message : '未知错误' });
        return null;
      }
    },
    async 读取最新(账号) {
      const 账号值 = 合法账号(账号);
      if (!账号值) return null;
      const 行 = 取('SELECT "数据" FROM "GTA6权威存档" WHERE "用户id" = ? ORDER BY "更新时间" DESC LIMIT 1', [账号值]);
      if (!行 || typeof 行.数据 !== 'string') return null;
      try {
        const 解析 = JSON.parse(行.数据) as unknown;
        return 是存档对象(解析) ? 解析 : null;
      } catch (错误) {
        日志?.('error', '权威存档解析失败', { 用户: 账号值, 槽位: '最新', 原因: 错误 instanceof Error ? 错误.message : '未知错误' });
        return null;
      }
    },
    async 写入(账号, 槽位, 存档) {
      const 账号值 = 合法账号(账号);
      const 槽位值 = 合法槽位(槽位);
      if (!账号值 || !槽位值 || !是存档对象(存档)) return;
      const 现有 = 取('SELECT "数据" FROM "GTA6权威存档" WHERE "用户id" = ? AND "槽位" = ? LIMIT 1', [账号值, 槽位值]);
      const 现有存档 = 现有 && typeof 现有.数据 === 'string' ? JSON.parse(现有.数据) as 玩家存档 : null;
      if (现有存档 && 是旧修订(现有存档, 存档)) {
        日志?.('warn', '权威存档旧修订被拒写', { 用户: 账号值, 槽位: 槽位值, 现有修订: Number((现有存档 as { saveVersion?: unknown }).saveVersion ?? 0), 新修订: Number((存档 as { saveVersion?: unknown }).saveVersion ?? 0) });
        return;
      }
      执行('INSERT INTO "GTA6权威存档"("用户id", "槽位", "数据", "更新时间") VALUES(?, ?, ?, ?) ON CONFLICT("用户id", "槽位") DO UPDATE SET "数据" = excluded."数据", "更新时间" = excluded."更新时间"', [账号值, 槽位值, JSON.stringify(存档), Date.now()]);
    },
    async 删除(账号, 槽位) {
      const 账号值 = 合法账号(账号);
      const 槽位值 = 合法槽位(槽位);
      if (!账号值 || !槽位值) return;
      执行('DELETE FROM "GTA6权威存档" WHERE "用户id" = ? AND "槽位" = ?', [账号值, 槽位值]);
    },
    async 关闭() {
      try { 库.close(); } catch (错误) {
        日志?.('warn', '存档库关闭失败', { 原因: 错误 instanceof Error ? 错误.message : '未知错误' });
      }
    }
  };
}

export function 建Postgres存档库(连接串: string, 日志?: 存档库日志): 存档库 {
  const { Pool: 连接池 } = require('pg') as typeof import('pg');
  const 池: Pool = new 连接池({ connectionString: 连接串, max: 4, idleTimeoutMillis: 30000 });
  let 建表: Promise<void> | null = null;
  const 确保建表 = (): Promise<void> => {
    if (!建表) {
      建表 = 池.query(权威存档建表语句).then(() => undefined, 错误 => {
        建表 = null;
        throw 错误;
      });
    }
    return 建表;
  };
  return {
    async 准备() {
      await 确保建表();
      await 池.query('INSERT INTO "GTA6架构版本"("版本") VALUES($1) ON CONFLICT ("版本") DO NOTHING', [权威存档架构版本]);
    },
    async 读取(账号, 槽位) {
      const 账号值 = 合法账号(账号);
      const 槽位值 = 合法槽位(槽位);
      if (!账号值 || !槽位值) return null;
      await 确保建表();
      const 结果 = await 池.query('SELECT "数据" FROM "GTA6权威存档" WHERE "用户id" = $1 AND "槽位" = $2 LIMIT 1', [账号值, 槽位值]);
      const 行 = 结果.rows[0] as { 数据?: unknown } | undefined;
      return 行 && 是存档对象(行.数据) ? 行.数据 : null;
    },
    async 读取最新(账号) {
      const 账号值 = 合法账号(账号);
      if (!账号值) return null;
      await 确保建表();
      const 结果 = await 池.query('SELECT "数据" FROM "GTA6权威存档" WHERE "用户id" = $1 ORDER BY "更新时间" DESC LIMIT 1', [账号值]);
      const 行 = 结果.rows[0] as { 数据?: unknown } | undefined;
      return 行 && 是存档对象(行.数据) ? 行.数据 : null;
    },
    async 写入(账号, 槽位, 存档) {
      const 账号值 = 合法账号(账号);
      const 槽位值 = 合法槽位(槽位);
      if (!账号值 || !槽位值 || !是存档对象(存档)) return;
      await 确保建表();
      const 现有 = await 池.query('SELECT "数据" FROM "GTA6权威存档" WHERE "用户id" = $1 AND "槽位" = $2 LIMIT 1', [账号值, 槽位值]);
      const 现有行 = 现有.rows[0] as { 数据?: unknown } | undefined;
      if (现有行 && 是存档对象(现有行.数据) && 是旧修订(现有行.数据, 存档)) {
        日志?.('warn', '权威存档旧修订被拒写', { 用户: 账号值, 槽位: 槽位值, 现有修订: Number((现有行.数据 as { saveVersion?: unknown }).saveVersion ?? 0), 新修订: Number((存档 as { saveVersion?: unknown }).saveVersion ?? 0) });
        return;
      }
      await 池.query('INSERT INTO "GTA6权威存档"("用户id", "槽位", "数据", "更新时间") VALUES($1, $2, $3::jsonb, NOW()) ON CONFLICT ("用户id", "槽位") DO UPDATE SET "数据" = excluded."数据", "更新时间" = NOW()', [账号值, 槽位值, JSON.stringify(存档)]);
    },
    async 删除(账号, 槽位) {
      const 账号值 = 合法账号(账号);
      const 槽位值 = 合法槽位(槽位);
      if (!账号值 || !槽位值) return;
      await 确保建表();
      await 池.query('DELETE FROM "GTA6权威存档" WHERE "用户id" = $1 AND "槽位" = $2', [账号值, 槽位值]);
    },
    async 关闭() {
      try { await 池.end(); } catch (错误) {
        日志?.('warn', '存档库关闭失败', { 原因: 错误 instanceof Error ? 错误.message : '未知错误' });
      }
    }
  };
}

export function 本地权威库路径(): string {
  const 显式 = process.env.GTA6_SAVE_DB_PATH ?? process.env.GTA6_权威存档路径;
  if (typeof 显式 === 'string' && 显式.trim().length > 0) return 显式.trim();
  const 账号路径 = process.env.GTA6_SQLITE_PATH;
  if (账号路径 === ':memory:') return ':memory:';
  const 数据目录 = process.env.GTA6_DATA_DIR ? process.env.GTA6_DATA_DIR.replace(/[\\/]$/, '') : 'data';
  return `${数据目录}/gta6.sqlite`;
}

export function 建存档库(选项: { 连接串?: string; 路径?: string; 日志?: 存档库日志 } = {}): 存档库 {
  const 连接 = typeof 选项.连接串 === 'string' ? 选项.连接串.trim() : '';
  if (连接) return 建Postgres存档库(连接, 选项.日志);
  const 路径 = typeof 选项.路径 === 'string' ? 选项.路径.trim() : '';
  if (!路径) return 建内存存档库();
  return 建SQLite存档库(路径, 选项.日志);
}
