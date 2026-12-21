import { accessSync, constants, readFileSync, statSync } from 'node:fs';
import { 权威表建表语句 } from './存档库.js';

export const 备份路径环境变量 = 'GTA6_备份路径';
export const 备份确认环境变量 = 'GTA6_已备份';

export type 备份门禁结果 =
  | { 通过: true; 备份路径: string }
  | { 通过: false; 原因: string };

export function 校验备份门禁(选项: { 备份路径?: string; 环境?: Record<string, string | undefined> }): 备份门禁结果 {
  const 路径 = (选项.备份路径 ?? '').trim();
  if (!路径) return { 通过: false, 原因: `未提供备份产物路径：执行旧表删除前必须先做全量备份，并用环境变量 ${备份路径环境变量} 指明产物位置` };
  try {
    const 状态 = statSync(路径);
    if (!状态.isFile()) return { 通过: false, 原因: `备份产物不是普通文件，无法据此回滚：${路径}` };
    if (状态.size <= 0) return { 通过: false, 原因: `备份产物是空文件，无法据此回滚：${路径}` };
    accessSync(路径, constants.R_OK);
  } catch (错误) {
    return { 通过: false, 原因: `备份产物不存在或不可读：${路径}（${错误 instanceof Error ? 错误.message : '未知错误'}）` };
  }
  const 环境 = 选项.环境 ?? process.env;
  if ((环境[备份确认环境变量] ?? '').trim() !== '1') {
    return { 通过: false, 原因: `未完成备份二次确认：必须设置环境变量 ${备份确认环境变量}=1 才会执行旧表删除` };
  }
  return { 通过: true, 备份路径: 路径 };
}

export const 迁移建表语句 = `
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

CREATE TABLE IF NOT EXISTS "GTA6在线状态" (
  "用户id" UUID PRIMARY KEY REFERENCES "用户编号"("ID") ON DELETE CASCADE,
  "在线" BOOLEAN NOT NULL DEFAULT FALSE,
  "更新时间" TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS "GTA6在线状态_在线_更新时间" ON "GTA6在线状态"("在线", "更新时间");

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

${权威表建表语句}

-- 旧双表删除段：不可逆。执行前置见 artifacts/A2/probe.md 第 2.2 节，必须先建立并验证 pg_dump 备份通道。
DROP TABLE IF EXISTS "GTA6玩家存档";

DROP TABLE IF EXISTS "GTA6权威存档";
`;

export function 读取数据库迁移(): string {
  return readFileSync(new URL('../../docs/数据库迁移.sql', import.meta.url), 'utf8');
}
