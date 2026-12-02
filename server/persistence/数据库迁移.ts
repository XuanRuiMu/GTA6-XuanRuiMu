import { readFileSync } from 'node:fs';

export const 玩家存档建表语句 = `
CREATE TABLE IF NOT EXISTS "GTA6玩家存档" (
  "用户id" UUID PRIMARY KEY REFERENCES "用户"("ID") ON DELETE CASCADE,
  "数据" JSONB NOT NULL,
  "更新时间" TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE TABLE IF NOT EXISTS "GTA6在线状态" (
  "用户id" UUID PRIMARY KEY REFERENCES "用户"("ID") ON DELETE CASCADE,
  "在线" BOOLEAN NOT NULL DEFAULT FALSE,
  "更新时间" TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
`;

export function 读取数据库迁移(): string {
  return readFileSync(new URL('../../docs/数据库迁移.sql', import.meta.url), 'utf8');
}
