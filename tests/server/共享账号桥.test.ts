import { test } from 'node:test';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import assert from 'node:assert/strict';
import { 共享账号桥, 默认账号日志, 封禁生效 } from '../../server/persistence/共享账号桥.js';
import { 读取数据库迁移, 迁移建表语句, 校验备份门禁, 备份确认环境变量, type 备份门禁结果 } from '../../server/persistence/数据库迁移.js';

const 拒绝原因 = (结果: 备份门禁结果): string => {
  if (结果.通过) throw new Error('备份门禁未按预期拒绝执行');
  return 结果.原因;
};

test('数据库迁移_单一Store权威表与快照表齐备且旧双表被显式删除', () => {
  const 语句 = 读取数据库迁移();
  assert.equal((语句.match(/"用户id" UUID PRIMARY KEY/g) || []).length, 3);
  assert.doesNotMatch(语句, /"用户id" TEXT PRIMARY KEY/);
  assert.equal((语句.match(/REFERENCES "用户编号"\("ID"\)/g) || []).length, 3);
  assert.doesNotMatch(语句, /REFERENCES "用户"\(/);
  assert.ok(迁移建表语句.includes('"用户id" UUID PRIMARY KEY REFERENCES "用户编号"("ID")'));
  assert.ok(/"GTA6玩家快照"[\s\S]*"用户id" UUID PRIMARY KEY REFERENCES "GTA6存档权威"/.test(语句), '快照表必须挂在权威表上');
  assert.ok(/"GTA6存档权威"[\s\S]*"修订号" BIGINT NOT NULL DEFAULT 0/.test(语句), '权威表必须带修订号');
  assert.ok(/"GTA6玩家快照"[\s\S]*"快照" JSONB NOT NULL/.test(语句), '快照表必须存规范快照文档');
  assert.ok(/"GTA6玩家反馈"[\s\S]*"用户id" UUID NOT NULL REFERENCES "用户编号"\("ID"\)/.test(语句), '反馈表必须以 UUID 外键指向用户编号镜像');
  assert.ok(/"GTA6玩家反馈"[\s\S]*"编号" TEXT PRIMARY KEY/.test(语句), '反馈表必须以服务端编号做主键');
  assert.ok(/INSERT INTO "用户编号"\("ID"\) SELECT "ID" FROM "用户"/.test(语句), '用户编号镜像必须从账号用户回填');
  assert.ok(/DROP TABLE IF EXISTS "GTA6玩家存档"/.test(语句), '旧玩家存档表必须被显式删除');
  assert.ok(/DROP TABLE IF EXISTS "GTA6权威存档"/.test(语句), '旧权威存档表必须被显式删除');
  const 归一 = (文本: string) => 文本.replace(/\s+/g, ' ').trim();
  const 去索引 = (文本: string) => 文本.split('\n').filter(行 => !行.trim().startsWith('CREATE INDEX')).join('\n');
  assert.equal(归一(去索引(语句)), 归一(去索引(迁移建表语句)));
});

test('数据库迁移_旧表删除段必须先过备份门禁_缺备份产物或缺二次确认一律拒绝', () => {
  const 目录 = mkdtempSync(join(tmpdir(), 'gta6-a2-备份门禁-'));
  try {
    const 备份 = join(目录, 'gta6-备份.dump');
    const 缺路径 = 拒绝原因(校验备份门禁({ 备份路径: '', 环境: { [备份确认环境变量]: '1' } }));
    assert.ok(缺路径.includes('备份'), 缺路径);
    const 缺文件 = 拒绝原因(校验备份门禁({ 备份路径: join(目录, '不存在.dump'), 环境: { [备份确认环境变量]: '1' } }));
    assert.ok(缺文件.includes('备份'), 缺文件);
    writeFileSync(备份, 'PGDMP');
    const 缺确认 = 拒绝原因(校验备份门禁({ 备份路径: 备份, 环境: {} }));
    assert.ok(缺确认.includes(备份确认环境变量), 缺确认);
    const 通过 = 校验备份门禁({ 备份路径: 备份, 环境: { [备份确认环境变量]: '1' } });
    assert.equal(通过.通过, true);
    assert.equal(通过.通过 ? 通过.备份路径 : '', 备份);
  } finally { rmSync(目录, { recursive: true, force: true }); }
});

test('数据库实库联调_执行旧表删除前必须先过备份门禁', () => {
  const 源码 = readFileSync(fileURLToPath(new URL('../../scripts/数据库实库联调.mjs', import.meta.url)), 'utf8');
  const 门禁位置 = 源码.indexOf('校验备份门禁');
  const 迁移位置 = 源码.indexOf('数据库迁移.sql');
  assert.ok(门禁位置 >= 0, '实库联调脚本必须调用备份门禁');
  assert.ok(迁移位置 >= 0, '实库联调脚本必须执行迁移脚本');
  assert.ok(门禁位置 < 迁移位置, '备份门禁必须在迁移脚本执行之前');
  assert.ok(源码.includes('备份门禁未通过'), '备份门禁未通过必须给出明确中文原因');
});

test('共享账号桥_缺少数据库连接_抛出明确错误', () => {
  const 原值 = process.env.GTA6_DATABASE_URL;
  const 备用值 = process.env.DATABASE_URL;
  delete process.env.GTA6_DATABASE_URL;
  delete process.env.DATABASE_URL;
  try { assert.throws(() => 共享账号桥(), /GTA6_DATABASE_URL_REQUIRED/); } finally {
    if (原值 === undefined) delete process.env.GTA6_DATABASE_URL; else process.env.GTA6_DATABASE_URL = 原值;
    if (备用值 === undefined) delete process.env.DATABASE_URL; else process.env.DATABASE_URL = 备用值;
  }
});

test('共享账号桥_表名包含非法字符_拒绝构造', () => {
  const 原密钥 = process.env.GTA6_JWT_SECRET;
  const 原连接 = process.env.GTA6_DATABASE_URL;
  process.env.GTA6_JWT_SECRET = 'test-secret';
  process.env.GTA6_DATABASE_URL = 'postgresql://test:test@127.0.0.1:1/test';
  try { assert.throws(() => 共享账号桥({ 用户表: '用户"恶意' }), /GTA6_TABLE_NAME_INVALID/); } finally {
    if (原密钥 === undefined) delete process.env.GTA6_JWT_SECRET; else process.env.GTA6_JWT_SECRET = 原密钥;
    if (原连接 === undefined) delete process.env.GTA6_DATABASE_URL; else process.env.GTA6_DATABASE_URL = 原连接;
  }
});

test('共享账号桥_默认日志把旧存档覆盖告警写进控制台', () => {
  const 采样: string[] = [];
  const 原警告 = console.warn;
  console.warn = (...参数: unknown[]) => { 采样.push(参数.map(值 => String(值)).join(' ')); };
  try { 默认账号日志('warn', '存档被旧修订覆盖保护', { 用户: '账号-甲', 当前修订: 3, 快照修订: 1 }); } finally { console.warn = 原警告; }
  assert.equal(采样.length, 1);
  assert.ok(采样[0].includes('[账号]'));
  assert.ok(采样[0].includes('存档被旧修订覆盖保护'));
  assert.ok(采样[0].includes('账号-甲'));
  assert.ok(!采样[0].includes('password'));
  assert.ok(!采样[0].includes('token'));
});

test('共享账号桥_封禁判定_空解封时间为永久封禁_过期放行', () => {
  const 现在 = Date.parse('2026-12-03T00:00:00Z');
  assert.equal(封禁生效(null, 现在), true);
  assert.equal(封禁生效(undefined, 现在), true);
  assert.equal(封禁生效('', 现在), true);
  assert.equal(封禁生效(new Date('2026-12-03T08:00:00Z'), 现在), true);
  assert.equal(封禁生效('2026-12-03T08:00:00Z', 现在), true);
  assert.equal(封禁生效(new Date('2026-12-02T00:00:00Z'), 现在), false);
  assert.equal(封禁生效('2026-12-02T00:00:00Z', 现在), false);
  assert.equal(封禁生效('不是时间', 现在), true);
});

test('共享账号桥_验证令牌时按账号封禁拒绝', () => {
  const 源码 = readFileSync(fileURLToPath(new URL('../../server/persistence/共享账号桥.ts', import.meta.url)), 'utf8');
  assert.ok(源码.includes("options.封禁表 ?? process.env.GTA6_BAN_TABLE ?? '账号封禁'"));
  assert.ok(源码.includes('FROM \"${封禁表}\"'));
  assert.ok(源码.includes('if (封禁行[0] && 封禁生效(封禁行[0].解封时间))'));
  const 原密钥 = process.env.GTA6_JWT_SECRET;
  const 原连接 = process.env.GTA6_DATABASE_URL;
  process.env.GTA6_JWT_SECRET = 'test-secret';
  process.env.GTA6_DATABASE_URL = 'postgresql://test:test@127.0.0.1:1/test';
  try { assert.throws(() => 共享账号桥({ 封禁表: '账号"封禁' }), /GTA6_TABLE_NAME_INVALID/); } finally {
    if (原密钥 === undefined) delete process.env.GTA6_JWT_SECRET; else process.env.GTA6_JWT_SECRET = 原密钥;
    if (原连接 === undefined) delete process.env.GTA6_DATABASE_URL; else process.env.GTA6_DATABASE_URL = 原连接;
  }
});
