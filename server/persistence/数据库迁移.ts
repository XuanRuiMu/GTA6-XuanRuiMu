import { readFileSync } from 'node:fs';

export const 玩家存档建表语句 = `
CREATE TABLE IF NOT EXISTS "用户编号" (
  "ID" uuid NOT NULL,
  CONSTRAINT "用户编号_pkey" PRIMARY KEY ("ID")
);
DO $$
BEGIN
  IF to_regclass('public."用户"') IS NOT NULL THEN
    INSERT INTO "用户编号"("ID") SELECT "ID" FROM "用户" ON CONFLICT ("ID") DO NOTHING;
  END IF;
END $$;

CREATE TABLE IF NOT EXISTS "GTA6玩家存档" (
  "用户id" UUID PRIMARY KEY REFERENCES "用户编号"("ID") ON DELETE CASCADE,
  "数据" JSONB NOT NULL,
  "更新时间" TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE TABLE IF NOT EXISTS "GTA6在线状态" (
  "用户id" UUID PRIMARY KEY REFERENCES "用户编号"("ID") ON DELETE CASCADE,
  "在线" BOOLEAN NOT NULL DEFAULT FALSE,
  "更新时间" TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE TABLE IF NOT EXISTS "GTA6玩家反馈" (
  "编号" TEXT PRIMARY KEY,
  "用户id" UUID NOT NULL REFERENCES "用户编号"("ID") ON DELETE CASCADE,
  "类别" TEXT NOT NULL,
  "正文" TEXT NOT NULL,
  "联系" TEXT,
  "画面" TEXT,
  "客户端时间" DOUBLE PRECISION NOT NULL,
  "服务器时间" BIGINT NOT NULL,
  "状态" TEXT NOT NULL,
  "管理员回复" TEXT,
  "回复时间" TIMESTAMPTZ,
  "回复管理员" UUID,
  "玩家已读时间" BIGINT,
  "玩家撤回时间" BIGINT
);
ALTER TABLE "GTA6玩家反馈" ADD COLUMN IF NOT EXISTS "管理员回复" TEXT;
ALTER TABLE "GTA6玩家反馈" ADD COLUMN IF NOT EXISTS "回复时间" TIMESTAMPTZ;
ALTER TABLE "GTA6玩家反馈" ADD COLUMN IF NOT EXISTS "回复管理员" UUID;
ALTER TABLE "GTA6玩家反馈" ADD COLUMN IF NOT EXISTS "玩家已读时间" BIGINT;
ALTER TABLE "GTA6玩家反馈" ADD COLUMN IF NOT EXISTS "玩家撤回时间" BIGINT;
CREATE INDEX IF NOT EXISTS "GTA6玩家反馈_用户id_服务器时间" ON "GTA6玩家反馈"("用户id", "服务器时间");
`;

export function 读取数据库迁移(): string {
  return readFileSync(new URL('../../docs/数据库迁移.sql', import.meta.url), 'utf8');
}

export { 权威存档建表语句, 权威存档SQLite建表语句, 权威存档架构版本 } from './存档库.js';
