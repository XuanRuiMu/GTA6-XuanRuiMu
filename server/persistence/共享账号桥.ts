import { createRequire } from 'node:module';
import type { Pool, PoolClient } from 'pg';
import type { 账号桥, 会话用户 } from './账号桥接.js';
import { 判定撤回, 反馈列表上限, type 反馈存档记录, type 反馈记录, type 撤回反馈结果 } from '../../shared/domain/反馈领域.js';
import type { 账号资料 } from '../网络/账号接口.js';
import { 初始玩家存档 } from '../../shared/domain/玩家状态.js';

const require = createRequire(import.meta.url);
const { verify } = require('jsonwebtoken') as typeof import('jsonwebtoken');

function 文本(value: unknown, 长度 = 50): string {
  return typeof value === 'string' ? value.replace(/[\u0000-\u001f\u007f-\u009f]/g, '').trim().slice(0, 长度) : '';
}

function 可空文本(value: unknown): string | null {
  return value === null || value === undefined ? null : String(value);
}

function 可空时间(value: unknown): number | null {
  if (value === null || value === undefined) return null;
  const 数 = value instanceof Date ? value.getTime() : Number(value);
  return Number.isFinite(数) ? Math.trunc(数) : null;
}

function 转反馈记录(row: Record<string, unknown>): 反馈存档记录 {
  return {
    编号: String(row['编号'] ?? ''),
    用户id: String(row['用户id'] ?? ''),
    类别: String(row['类别'] ?? '') as 反馈存档记录['类别'],
    正文: String(row['正文'] ?? ''),
    联系: 可空文本(row['联系']),
    画面: 可空文本(row['画面']),
    客户端时间: Number(row['客户端时间'] ?? 0),
    服务器时间: Number(row['服务器时间'] ?? 0),
    状态: String(row['状态'] ?? ''),
    管理员回复: 可空文本(row['管理员回复']),
    回复时间: 可空时间(row['回复时间']),
    玩家已读时间: 可空时间(row['玩家已读时间']),
    玩家撤回时间: 可空时间(row['玩家撤回时间'])
  };
}

const 反馈列 = [
  ['管理员回复', 'TEXT'],
  ['回复时间', 'TIMESTAMPTZ'],
  ['回复管理员', 'UUID'],
  ['玩家已读时间', 'BIGINT'],
  ['玩家撤回时间', 'BIGINT']
] as const;

export function 默认账号日志(级别: 'info' | 'warn' | 'error', 事件: string, 细节: Record<string, unknown> = {}): void {
  console[级别](`[账号] ${事件} ${JSON.stringify(细节)}`);
}

export const 最低准入年龄 = 18;

export function 计算周岁(生日: unknown, 现在: Date = new Date()): number | null {
  if (生日 === null || 生日 === undefined || 生日 === '') return null;
  const 出生 = 生日 instanceof Date ? 生日 : new Date(String(生日));
  if (Number.isNaN(出生.getTime())) return null;
  let 周岁 = 现在.getUTCFullYear() - 出生.getUTCFullYear();
  const 月差 = 现在.getUTCMonth() - 出生.getUTCMonth();
  if (月差 < 0 || (月差 === 0 && 现在.getUTCDate() < 出生.getUTCDate())) 周岁 -= 1;
  return 周岁 >= 0 && 周岁 < 150 ? 周岁 : null;
}

export function 年龄未达准入(生日: unknown, 最低年龄: number = 最低准入年龄): boolean {
  const 周岁 = 计算周岁(生日);
  return 周岁 === null || 周岁 < 最低年龄;
}

export function 封禁生效(解封时间: unknown, 现在毫秒 = Date.now()): boolean {
  if (解封时间 === null || 解封时间 === undefined || 解封时间 === '') return true;
  const 时间 = 解封时间 instanceof Date ? 解封时间.getTime() : typeof 解封时间 === 'number' || typeof 解封时间 === 'string' ? new Date(解封时间).getTime() : NaN;
  if (!Number.isFinite(时间)) return true;
  return 时间 > 现在毫秒;
}

export function 共享账号桥(options: { 连接串?: string; 用户表?: string; 好友表?: string; 封禁表?: string; 日志?: (级别: 'info' | 'warn' | 'error', 事件: string, 细节?: Record<string, unknown>) => void } = {}): 账号桥 & { 设置在线(id: string, online: boolean): Promise<void>; 结束(): Promise<void> } {
  const 日志 = options.日志 ?? 默认账号日志;
  const 连接串 = options.连接串 ?? process.env.GTA6_DATABASE_URL ?? process.env.DATABASE_URL ?? '';
  if (!连接串) throw new Error('GTA6_DATABASE_URL_REQUIRED');
  const 用户表 = options.用户表 ?? process.env.GTA6_ACCOUNT_TABLE ?? '用户';
  const 好友表 = options.好友表 ?? process.env.GTA6_FRIEND_TABLE ?? '好友申请';
  const 封禁表 = options.封禁表 ?? process.env.GTA6_BAN_TABLE ?? '账号封禁';
  const 表名合法 = (名称: string): boolean => /^[\p{L}_][\p{L}\p{N}_]*$/u.test(名称);
  if (!表名合法(用户表) || !表名合法(好友表) || !表名合法(封禁表)) throw new Error('GTA6_TABLE_NAME_INVALID');
  const 密钥 = process.env.GTA6_JWT_SECRET ?? process.env.JWT_SECRET ?? '';
  if (!密钥) throw new Error('GTA6_JWT_SECRET_REQUIRED');
  const { Pool: 连接池 } = require('pg') as typeof import('pg');
  const pool: Pool = new 连接池({ connectionString: 连接串, max: 10, idleTimeoutMillis: 30000 });
  let 已结束 = false;
  const 结束 = async () => { if (已结束) return; 已结束 = true; await pool.end(); };
  const query = async <T extends Record<string, unknown>>(sql: string, values: unknown[] = []): Promise<T[]> => {
    const result = await pool.query(sql, values);
    return result.rows as T[];
  };
  const 运行 = async (client: PoolClient, sql: string, values: unknown[] = []): Promise<Record<string, unknown>[]> => {
    const result = await client.query(sql, values);
    return result.rows as Record<string, unknown>[];
  };
  let 反馈列已补齐: Promise<void> | null = null;
  const 确保反馈列 = (): Promise<void> => {
    if (!反馈列已补齐) {
      反馈列已补齐 = (async () => {
        try {
          await query(`ALTER TABLE "GTA6玩家反馈" ${反馈列.map(([列, 类型]) => `ADD COLUMN IF NOT EXISTS "${列}" ${类型}`).join(', ')}`, []);
        } catch (错误) {
          日志('warn', '反馈列补齐失败', { 原因: 错误 instanceof Error ? 错误.message : '未知错误' });
        }
      })();
    }
    return 反馈列已补齐;
  };
  const 确保用户编号 = async (id: string): Promise<void> => {
    try {
      await query('INSERT INTO "用户编号"("ID") VALUES($1) ON CONFLICT DO NOTHING', [id]);
    } catch (error) {
      const 代码 = (error as { code?: string }).code;
      if (代码 !== '42P01') throw error;
      日志('warn', '用户编号镜像表缺失', { 用户: id });
    }
  };
  const 好友存在 = async (a: string, b: string): Promise<boolean> => {
    if (a === b) return true;
    const rows = await query(`SELECT 1 AS ok FROM "${好友表}" WHERE "状态" = 'accepted' AND (("申请者ID" = $1 AND "接收者ID" = $2) OR ("申请者ID" = $2 AND "接收者ID" = $1)) LIMIT 1`, [a, b]);
    return rows.length > 0;
  };
  const 资料 = async (client: PoolClient | null, id: string, viewer: string): Promise<账号资料 | null> => {
    const 执行 = client ? (sql: string, values: unknown[]) => 运行(client, sql, values) : query;
    const rows: Record<string, unknown>[] = await 执行(`SELECT "ID", "用户名", "昵称", "签名", "签名可见性", "签名白名单" FROM "${用户表}" WHERE "ID" = $1 LIMIT 1`, [id]);
    const row = rows[0];
    if (!row) return null;
    const 朋友 = id === viewer || await 好友存在(id, viewer);
    const 可见性 = row['签名可见性'];
    const 白名单 = Array.isArray(row['签名白名单']) ? row['签名白名单'].map(String) : [];
    const 可读 = 可见性 === 'gong_kai' || (可见性 === 'jin_hao_you' && 朋友) || (可见性 === 'jin_bu_fen_ren' && 白名单.includes(viewer)) || id === viewer;
    const 名称 = 文本(row['昵称']) || 文本(row['用户名']) || id;
    return { id: 文本(row['ID']) || id, name: 名称, yong_hu_ming: 文本(row['用户名']) || null, signature: 可读 ? 文本(row['签名'], 500) || null : null, isSelf: 文本(row['ID']) === viewer, isFriend: 朋友 };
  };
  return {
    async 验证(token): Promise<会话用户 | null> {
      if (!token || token.length > 4096) return null;
      try {
        const claims = verify(token, 密钥, { algorithms: ['HS256'] }) as { sub?: unknown; 用户ID?: unknown; tokenType?: unknown; exp?: unknown };
        if (claims.tokenType !== 'access' || typeof claims.exp !== 'number' || claims.exp * 1000 <= Date.now()) return null;
        const id = typeof claims.sub === 'string' ? claims.sub : typeof claims.用户ID === 'string' ? claims.用户ID : '';
        if (!id || id.length > 64) return null;
        const rows = await query<Record<string, unknown>>(`SELECT "用户名", "昵称", "生日" FROM "${用户表}" WHERE "ID" = $1 LIMIT 1`, [id]);
        if (!rows[0]) return null;
        if (年龄未达准入(rows[0]['生日'])) {
          日志('warn', '账号年龄未达准入拒绝', { 用户: id, 周岁: 计算周岁(rows[0]['生日']), 最低: 最低准入年龄 });
          return null;
        }
        const 封禁行 = await query<{ 解封时间: unknown }>(`SELECT "解封时间" FROM "${封禁表}" WHERE "用户ID" = $1 LIMIT 1`, [id]);
        if (封禁行[0] && 封禁生效(封禁行[0].解封时间)) {
          日志('warn', '账号封禁拒绝', { 用户: id, 解封时间: 封禁行[0].解封时间 instanceof Date ? 封禁行[0].解封时间.toISOString() : String(封禁行[0].解封时间) });
          return null;
        }
        return { id, name: 文本(rows[0]['昵称']) || 文本(rows[0]['用户名']) || id };
      } catch { return null; }
    },
    async 读取存档(id): Promise<unknown> {
      const rows = await query<{ 数据: unknown }>('SELECT 数据 FROM "GTA6玩家存档" WHERE 用户ID = $1 LIMIT 1', [id]);
      return rows[0]?.数据 ?? null;
    },
    async 保存存档(id, save): Promise<void> {
      await 确保用户编号(id);
      const client = await pool.connect();
      try {
        await client.query('BEGIN');
        const rows = await 运行(client, 'SELECT 数据, 更新时间 FROM "GTA6玩家存档" WHERE 用户ID = $1 FOR UPDATE', [id]) as Array<{ 数据: unknown; 更新时间: Date }>;
        const 当前修订 = rows[0]?.数据 && typeof rows[0].数据 === 'object' ? Number((rows[0].数据 as { saveVersion?: unknown }).saveVersion ?? 0) : 0;
        const 快照修订 = Number((save as typeof save & { saveVersion?: unknown }).saveVersion ?? 0);
        if (当前修订 > 快照修订) {
          日志('warn', '存档被旧修订覆盖保护', { 用户: id, 当前修订, 快照修订 });
          await client.query('COMMIT');
          return;
        }
        const 数据 = JSON.stringify({ ...初始玩家存档(), ...save, version: 2, saveVersion: Math.max(当前修订, 快照修订) + 1 });
        await client.query(`INSERT INTO "GTA6玩家存档"(用户ID, 数据, 更新时间) VALUES($1, $2::jsonb, NOW())
          ON CONFLICT(用户ID) DO UPDATE SET 数据 = excluded.数据, 更新时间 = excluded.更新时间`, [id, 数据]);
        await client.query('COMMIT');
      } catch (error) { await client.query('ROLLBACK'); throw error; } finally { client.release(); }
    },
    async 查资料(id, viewer) { return 资料(null, id, viewer); },
    async 查好友(id) {
      const rows = await query<{ 好友ID: string }>(`SELECT DISTINCT CASE WHEN "申请者ID"::text = $1 THEN "接收者ID" ELSE "申请者ID" END::text AS "好友ID" FROM "${好友表}" WHERE "状态" = 'accepted' AND ("申请者ID"::text = $1 OR "接收者ID"::text = $1) ORDER BY "好友ID" LIMIT 200`, [id]);
      return (await Promise.all(rows.map(row => 资料(null, row.好友ID, id)))).filter((item): item is 账号资料 => item !== null);
    },
    async 保存签名(id, signature) { await query(`UPDATE "${用户表}" SET "签名" = $1, "更新时间" = NOW() WHERE "ID" = $2`, [signature || null, id]); },
    async 是好友(a, b) { return 好友存在(a, b); },
    async 保存反馈(记录: 反馈记录): Promise<void> {
      await 确保反馈列();
      await 确保用户编号(记录.用户id);
      await query(`INSERT INTO "GTA6玩家反馈"("编号", "用户id", "类别", "正文", "联系", "画面", "客户端时间", "服务器时间", "状态") VALUES($1, $2, $3, $4, $5, $6, $7, $8, $9)`, [记录.编号, 记录.用户id, 记录.类别, 记录.正文, 记录.联系, 记录.画面, 记录.客户端时间, 记录.服务器时间, 记录.状态]);
    },
    async 读取反馈(id: string, 上限: number): Promise<反馈存档记录[]> {
      await 确保反馈列();
      const 条数 = Number.isSafeInteger(上限) && 上限 > 0 ? Math.min(上限, 反馈列表上限) : 反馈列表上限;
      const rows = await query<Record<string, unknown>>(`SELECT "编号", "用户id", "类别", "正文", "联系", "画面", "客户端时间", "服务器时间", "状态", "管理员回复", "回复时间", "玩家已读时间", "玩家撤回时间" FROM "GTA6玩家反馈" WHERE "用户id" = $1 ORDER BY "服务器时间" DESC LIMIT $2`, [id, 条数]);
      return rows.map(转反馈记录);
    },
    async 撤回反馈(id: string, 编号: string, 时刻: number): Promise<撤回反馈结果> {
      await 确保反馈列();
      const 更新 = await query<{ 编号: string }>(`UPDATE "GTA6玩家反馈" SET "玩家撤回时间" = COALESCE("玩家撤回时间", $3), "状态" = '已关闭' WHERE "编号" = $1 AND "用户id" = $2 AND "管理员回复" IS NULL AND "状态" NOT IN ('处理中', '已回复', '已关闭') RETURNING "编号"`, [编号, id, 时刻]);
      if (更新.length > 0) return { ok: true, 状态: '已撤回' };
      const 行 = await query<Record<string, unknown>>('SELECT "状态", "管理员回复", "玩家撤回时间" FROM "GTA6玩家反馈" WHERE "编号" = $1 AND "用户id" = $2 LIMIT 1', [编号, id]);
      const 结论 = 判定撤回(行[0] ? { 状态: 行[0]['状态'], 管理员回复: 行[0]['管理员回复'], 玩家撤回时间: 行[0]['玩家撤回时间'] } : null);
      if (结论 === '已撤回') return { ok: true, 状态: '已撤回' };
      return { ok: false, 原因: 结论 === '已处理' ? '已处理' : '不存在' };
    },
    async 标记反馈已读(id: string, 编号们: readonly string[], 时刻: number): Promise<number> {
      await 确保反馈列();
      const 列表 = [...new Set(编号们)].slice(0, 反馈列表上限);
      if (列表.length === 0) return 0;
      const 结果 = await query<{ 编号: string }>(`UPDATE "GTA6玩家反馈" SET "玩家已读时间" = $3 WHERE "用户id" = $1 AND "编号" = ANY($2::text[]) AND "管理员回复" IS NOT NULL AND "玩家已读时间" IS NULL RETURNING "编号"`, [id, 列表, 时刻]);
      return 结果.length;
    },
    async 设置在线(id, online) { await 确保用户编号(id); await query(`INSERT INTO "GTA6在线状态"(用户ID, 在线, 更新时间) VALUES($1, $2, NOW()) ON CONFLICT(用户ID) DO UPDATE SET 在线 = excluded.在线, 更新时间 = excluded.更新时间`, [id, online]); },
    async 重置在线() {
      try { await query('UPDATE "GTA6在线状态" SET 在线 = FALSE, 更新时间 = NOW() WHERE 在线'); } catch (错误) { 日志('warn', '在线状态清理失败', { 原因: 错误 instanceof Error ? 错误.message : '未知错误' }); }
    },
    存档独立存储: true,
    关闭() { void 结束(); },
    async 结束() { await 结束(); },
  };
}

export function 账号桥依赖(桥: 账号桥) {
  return { 验证令牌: 桥.验证, 查资料: 桥.查资料, 查好友: 桥.查好友, 保存签名: 桥.保存签名, 读存档: 桥.读取存档 };
}
