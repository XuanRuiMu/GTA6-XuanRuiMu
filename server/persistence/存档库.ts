import { createRequire } from 'node:module';
import type { Pool } from 'pg';
import type { 玩家存档 } from '../../shared/domain/玩家状态.js';
import { 是槽位 } from '../../shared/domain/存档.js';

const require = createRequire(import.meta.url);

export const 权威存档建表语句 = `
CREATE TABLE IF NOT EXISTS "GTA6权威存档" (
  "用户id" TEXT NOT NULL,
  "槽位" TEXT NOT NULL,
  "数据" JSONB NOT NULL,
  "更新时间" TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY ("用户id", "槽位")
);
CREATE INDEX IF NOT EXISTS "GTA6权威存档_更新时间" ON "GTA6权威存档"("更新时间");
`;

export type 存档库 = {
  准备(): Promise<void>;
  读取(账号: string, 槽位: string): Promise<玩家存档 | null>;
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

function 键(账号: string, 槽位: string): string {
  return `${账号}\u0000${槽位}`;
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
    async 写入(账号, 槽位, 存档) {
      const 账号值 = 合法账号(账号);
      const 槽位值 = 合法槽位(槽位);
      if (!账号值 || !槽位值 || !是存档对象(存档)) return;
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
    async 准备() { await 确保建表(); },
    async 读取(账号, 槽位) {
      const 账号值 = 合法账号(账号);
      const 槽位值 = 合法槽位(槽位);
      if (!账号值 || !槽位值) return null;
      await 确保建表();
      const 结果 = await 池.query('SELECT "数据" FROM "GTA6权威存档" WHERE "用户id" = $1 AND "槽位" = $2 LIMIT 1', [账号值, 槽位值]);
      const 行 = 结果.rows[0] as { 数据?: unknown } | undefined;
      return 行 && 是存档对象(行.数据) ? 行.数据 : null;
    },
    async 写入(账号, 槽位, 存档) {
      const 账号值 = 合法账号(账号);
      const 槽位值 = 合法槽位(槽位);
      if (!账号值 || !槽位值 || !是存档对象(存档)) return;
      await 确保建表();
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

export function 建存档库(选项: { 连接串?: string; 日志?: 存档库日志 } = {}): 存档库 {
  const 连接 = typeof 选项.连接串 === 'string' ? 选项.连接串.trim() : '';
  if (!连接) return 建内存存档库();
  try {
    return 建Postgres存档库(连接, 选项.日志);
  } catch (错误) {
    选项.日志?.('warn', '存档库降级为内存', { 原因: 错误 instanceof Error ? 错误.message : '未知错误' });
    return 建内存存档库();
  }
}
