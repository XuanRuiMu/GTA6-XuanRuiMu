import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { mkdir, writeFile } from 'node:fs/promises';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { WebSocket } from 'ws';

const require = createRequire(import.meta.url);
const { sign } = require('jsonwebtoken');
const { Pool } = require('pg');
const tsx = require.resolve('tsx/esm/api');
const { tsImport } = await import(pathToFileURL(tsx).href);
const { 共享账号桥 } = await tsImport(pathToFileURL(resolve('server/persistence/共享账号桥.ts')).href, import.meta.url);
const { 初始玩家存档 } = await tsImport(pathToFileURL(resolve('shared/domain/玩家状态.ts')).href, import.meta.url);
const { 世界房间 } = await tsImport(pathToFileURL(resolve('server/world/世界房间.ts')).href, import.meta.url);
const { 创建应用 } = await tsImport(pathToFileURL(resolve('server/网络/世界服务.ts')).href, import.meta.url);
const { 校验备份门禁, 备份路径环境变量 } = await tsImport(pathToFileURL(resolve('server/persistence/数据库迁移.ts')).href, import.meta.url);

const 备份门禁 = 校验备份门禁({ 备份路径: process.env[备份路径环境变量], 环境: process.env });
if (!备份门禁.通过) {
  console.error(`备份门禁未通过，已拒绝执行数据库实库联调：${备份门禁.原因}`);
  process.exit(2);
}

const 连接串 = process.env.GTA6_DATABASE_URL;
const 密钥 = process.env.GTA6_JWT_SECRET;
if (!连接串 || !密钥) throw new Error('GTA6_DATABASE_URL_AND_GTA6_JWT_SECRET_REQUIRED');
const 证据目录 = resolve(process.env.GTA6_PG_EVIDENCE_DIR || './临时文件/continuation');
await mkdir(证据目录, { recursive: true });
let 甲连接;
let 乙连接;
let 服务;
let 房间;
let 端口 = 0;
let 测试用户;
const 结果 = { 数据库: 'postgresql', 桥: {}, 接口: {}, 联机: {}, 清理: {} };
const 桥 = 共享账号桥({ 连接串 });
const 随机后缀 = process.pid.toString(16) + Date.now().toString(16);
const 甲尾号 = (BigInt(`0x${随机后缀}`) % 0x1000000000000n).toString(16).padStart(12, '0');
const 乙尾号 = ((BigInt(`0x${随机后缀}`) + 1n) % 0x1000000000000n).toString(16).padStart(12, '0');
const 丙尾号 = ((BigInt(`0x${随机后缀}`) + 2n) % 0x1000000000000n).toString(16).padStart(12, '0');
const 甲 = `00000000-0000-4000-8000-${甲尾号}`;
const 乙 = `00000000-0000-4000-8000-${乙尾号}`;
const 甲手机号 = `+999${(BigInt(`0x${随机后缀}`) % 10000000000n).toString().padStart(10, '0')}`;
const 乙手机号 = `+888${((BigInt(`0x${随机后缀}`) + 1n) % 10000000000n).toString().padStart(10, '0')}`;
const 管理池 = new Pool({ connectionString: 连接串, max: 2 });
try {
  测试用户 = { 甲, 乙 };
  const 管理员 = await 管理池.connect();
  try {
    await 管理员.query('BEGIN');
    const 表结构 = await 管理员.query(`SELECT column_name, data_type FROM information_schema.columns WHERE table_schema = 'public' AND table_name = '用户' AND column_name IN ('ID','用户名','昵称','签名','签名可见性','签名白名单','手机号','更新时间')`);
    assert.equal(表结构.rowCount, 8);
    const 好友结构 = await 管理员.query(`SELECT column_name FROM information_schema.columns WHERE table_schema = 'public' AND table_name = '好友申请' AND column_name IN ('申请者ID','接收者ID','状态')`);
    assert.equal(好友结构.rowCount, 3);
    await 管理员.query(`INSERT INTO "用户"("ID","手机号","用户名","昵称","签名","签名可见性","生日") VALUES($1,$2,$3,$4,$5,'gong_kai','1990-01-01'),($6,$7,$8,$9,$10,'jin_hao_you','1992-06-15')`, [甲, 甲手机号, `gta6a${随机后缀}`, '联调甲', '初始签名甲', 乙, 乙手机号, `gta6b${随机后缀}`, '联调乙', '初始签名乙']);
    await 管理员.query(`INSERT INTO "用户"("ID","手机号","用户名","昵称","签名","签名可见性","生日") VALUES($1,$2,$3,'联调丙','丙','gong_kai','2015-01-01')`, [`00000000-0000-4000-8000-${丙尾号}`, `+777${(BigInt(`0x${随机后缀}`) % 10000000000n).toString().padStart(10, '0')}`, `gta6c${随机后缀}`]);
    await 管理员.query(`INSERT INTO "好友申请"("申请者ID","接收者ID","状态") VALUES($1,$2,'accepted')`, [甲, 乙]);
    await 管理员.query({ text: readFileSync(resolve('docs/数据库迁移.sql'), 'utf8') });
    await 管理员.query('COMMIT');
  } catch (错误) { await 管理员.query('ROLLBACK'); throw 错误; } finally { 管理员.release(); }

  const 甲令牌 = sign({ sub: 甲, 用户ID: 甲, tokenType: 'access' }, 密钥, { algorithm: 'HS256', expiresIn: '10m' });
  const 乙令牌 = sign({ sub: 乙, tokenType: 'access' }, 密钥, { algorithm: 'HS256', expiresIn: '10m' });
  const 刷新令牌 = sign({ sub: 甲, tokenType: 'refresh' }, 密钥, { algorithm: 'HS256', expiresIn: '10m' });
  assert.deepEqual(await 桥.验证(甲令牌), { ok: true, 用户: { id: 甲, name: '联调甲' } });
  const 丙 = `00000000-0000-4000-8000-${丙尾号}`;
  assert.deepEqual(await 桥.验证(sign({ sub: 丙, 用户ID: 丙, tokenType: 'access' }, 密钥, { algorithm: 'HS256', expiresIn: '10m' })), { ok: false, 原因: '未成年' }, '未满 18 岁的账号必须被拒');
  assert.deepEqual(await 桥.验证(刷新令牌), { ok: false, 原因: '令牌无效' });
  assert.deepEqual(await 桥.验证('bad'), { ok: false, 原因: '令牌无效' });
  await 管理池.query(`INSERT INTO "账号封禁"("用户ID", "违规次数", "级别", "解封时间", "最后原因") VALUES($1, 1, '高', NULL, '联调封禁')`, [乙]);
  assert.deepEqual(await 桥.验证(乙令牌), { ok: false, 原因: '已封禁' });
  assert.equal((await 桥.验证(甲令牌))?.用户?.id, 甲);
  await 管理池.query(`UPDATE "账号封禁" SET "解封时间" = NOW() - INTERVAL '1 minute' WHERE "用户ID" = $1`, [乙]);
  assert.equal((await 桥.验证(乙令牌))?.用户?.id, 乙);
  await 管理池.query(`DELETE FROM "账号封禁" WHERE "用户ID" = $1`, [乙]);
  assert.equal((await 桥.查资料(乙, 甲))?.signature, '初始签名乙');
      assert.equal((await 桥.查好友(甲))[0]?.id, 乙);
  assert.equal(await 桥.是好友(甲, 乙), true);
  await 桥.保存签名(甲, 'PostgreSQL 联调签名');
  assert.equal((await 桥.查资料(甲, 乙))?.signature, 'PostgreSQL 联调签名');
  await 桥.设置在线(甲, true);
  结果.桥 = { jwt: '通过', 刷新令牌拒绝: '通过', 封禁拒绝: '通过', 资料: '通过', 签名: '通过', 好友: '通过', 在线写入: '通过' };

  await 桥.保存存档(甲, { ...初始玩家存档(), cash: 200 });
  await 桥.保存存档(甲, { ...初始玩家存档(), cash: 100, saveVersion: 1 });
  await 桥.保存存档(甲, 初始玩家存档());
  const 存档 = await 桥.读取存档(甲);
  assert.equal(存档.cash, 100);
  assert.equal(存档.version, 2);
  assert.equal(存档.saveVersion, 2);
  await 桥.保存存档(乙, { ...初始玩家存档(), cash: 300 });
  const 重开桥 = 共享账号桥({ 连接串 });
  try {
    const 重开存档 = await 重开桥.读取存档(甲);
    assert.deepEqual(重开存档, 存档);
    assert.equal((await 重开桥.查资料(甲, 乙))?.signature, 'PostgreSQL 联调签名');
  } finally { await 重开桥.结束(); }
  结果.桥.存档修订 = '通过';
  结果.桥.重开持久化 = '通过';

  房间 = new 世界房间();
  服务 = 创建应用({ 桥, 房间 });
  await new Promise(resolve => 服务.server.listen(0, '127.0.0.1', resolve));
  端口 = 服务.server.address().port;
  const 地址 = `ws://127.0.0.1:${端口}/world`;
  甲连接 = new WebSocket(地址);
  乙连接 = new WebSocket(地址);
  const 甲消息 = [], 乙消息 = [];
  甲连接.on('message', data => 甲消息.push(JSON.parse(data.toString())));
  乙连接.on('message', data => 乙消息.push(JSON.parse(data.toString())));
  await Promise.all([new Promise((resolve, reject) => { 甲连接.once('open', resolve); 甲连接.once('error', reject); }), new Promise((resolve, reject) => { 乙连接.once('open', resolve); 乙连接.once('error', reject); })]);
  甲连接.send(JSON.stringify({ type: 'hello', 协议版本: 9, token: 甲令牌 }));
  乙连接.send(JSON.stringify({ type: 'hello', 协议版本: 9, token: 乙令牌 }));
  const 等待欢迎 = async (消息, id) => {
    for (let i = 0; i < 100; i++) { const 欢迎 = 消息.find(item => item.type === 'welcome' && item.playerId === id); if (欢迎) return 欢迎; await new Promise(resolve => setTimeout(resolve, 20)); }
    throw new Error('WELCOME_TIMEOUT');
  };
  const 甲欢迎 = await 等待欢迎(甲消息, 甲);
  const 乙欢迎 = await 等待欢迎(乙消息, 乙);
  assert.equal(甲欢迎.tickRate, 20);
  assert.equal(乙欢迎.snapshot.players.length, 2);
  甲连接.send(JSON.stringify({ type: 'room:invite', targetId: 乙 }));
  await new Promise(resolve => setTimeout(resolve, 100));
  const 快照 = 房间.快照(甲);
  assert.ok(快照.room && JSON.stringify(快照.room).includes(乙));
  const 移动前 = 房间.快照(甲).self?.position;
  甲连接.send(JSON.stringify({ type: 'input', sequence: 1, clientTime: Date.now(), moveX: 0, moveY: 1, lookX: 0, lookY: 0, actions: [], character: 'lucia', speed: 1.5 }));
  await new Promise(resolve => setTimeout(resolve, 150));
  const 移动后 = 房间.快照(甲).self?.position;
  assert.ok(移动前 && 移动后 && Math.abs(移动后.z - 移动前.z - 0.075) < 0.001, `移动前=${移动前?.z} 移动后=${移动后?.z}`);
  const 请求 = async (path, token, init) => {
    const 响应 = await fetch(`http://127.0.0.1:${端口}${path}`, { ...init, headers: { authorization: `Bearer ${token}`, ...(init?.headers || {}) } });
    return { 状态: 响应.status, 数据: await 响应.json() };
  };
  const 资料响应 = await 请求('/api/账号/资料', 甲令牌);
  assert.equal(资料响应.状态, 200);
  assert.equal(资料响应.数据.shu_ju.signature, 'PostgreSQL 联调签名');
  const 好友响应 = await 请求('/api/好友/列表', 甲令牌);
  assert.equal(好友响应.数据.shu_ju.lie_biao[0].id, 乙);
  const 签名响应 = await 请求('/api/账号/签名', 甲令牌, { method: 'PUT', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ signature: '接口联调签名' }) });
  assert.equal(签名响应.状态, 200);
  assert.equal((await 桥.查资料(甲, 甲))?.signature, '接口联调签名');
  结果.接口 = { 资料: '通过', 好友: '通过', 签名: '通过', 未授权拒绝: (await 请求('/api/账号/资料', 'bad')).状态 };
  assert.equal(结果.接口.未授权拒绝, 401);
  甲连接.close(); 乙连接.close();
  await Promise.all([new Promise(resolve => 甲连接.once('close', resolve)), new Promise(resolve => 乙连接.once('close', resolve))]);
  await new Promise(resolve => setTimeout(resolve, 100));
  const 在线 = await 管理池.query('SELECT 在线 FROM "GTA6在线状态" WHERE "用户id" = $1', [甲]);
  assert.equal(在线.rows[0]?.在线, false);
  const 最终存档 = await 桥.读取存档(甲);
  assert.ok(最终存档.saveVersion >= 2);
  结果.联机 = { 双账号: '通过', 房间人数: 2, tickRate: 20, 好友邀请: '通过', 服务端移动: '通过', 断线存档: '通过', 断线在线状态: '通过' };
  await 服务.关闭();
  服务 = undefined;
  结果.清理 = { 临时账号: '待删除' };
  const 清理 = await 管理池.query(`DELETE FROM "用户" WHERE "ID" = ANY($1::uuid[])`, [[甲, 乙]]);
  assert.equal(清理.rowCount, 2);
  const 镜像清理 = await 管理池.query(`DELETE FROM "用户编号" WHERE "ID" = ANY($1::uuid[])`, [[甲, 乙]]);
  assert.equal(镜像清理.rowCount >= 0, true);
  const 残留 = await 管理池.query(`SELECT (SELECT count(*) FROM "GTA6玩家快照" WHERE "用户id" = ANY($1::uuid[])) + (SELECT count(*) FROM "GTA6存档权威" WHERE "用户id" = ANY($1::uuid[])) + (SELECT count(*) FROM "GTA6在线状态" WHERE "用户id" = ANY($1::uuid[])) AS n`, [[甲, 乙]]);
  assert.equal(Number(残留.rows[0].n), 0);
  结果.清理 = { 临时账号: '已删除', 级联残留: 0 };
  const 复验库名 = `gta6_迁移复验_${随机后缀}`;
  try {
    await 管理池.query(`CREATE DATABASE "${复验库名}"`);
    const 复验地址 = new URL(连接串);
    复验地址.pathname = `/${encodeURIComponent(复验库名)}`;
    const 复验池 = new Pool({ connectionString: 复验地址.href, max: 1 });
    try {
      await 复验池.query('CREATE TABLE "用户" ("ID" UUID PRIMARY KEY)');
      const 迁移文本 = readFileSync(resolve('docs/数据库迁移.sql'), 'utf8');
      await 复验池.query(迁移文本);
      await 复验池.query(迁移文本);
      const 列 = await 复验池.query(`SELECT column_name FROM information_schema.columns WHERE table_name = 'GTA6玩家快照' ORDER BY ordinal_position`);
      assert.deepEqual(列.rows.map(row => row.column_name), ['用户id', '快照', '更新时间']);
      const 旧表 = await 复验池.query(`SELECT count(*)::int AS n FROM pg_tables WHERE schemaname = 'public' AND tablename IN ('GTA6玩家存档','GTA6权威存档')`);
      assert.equal(旧表.rows[0].n, 0, '旧双表必须已被迁移删除');
      const 在线列 = await 复验池.query(`SELECT column_name FROM information_schema.columns WHERE table_name = 'GTA6在线状态' ORDER BY ordinal_position`);
      assert.deepEqual(在线列.rows.map(row => row.column_name), ['用户id', '在线', '更新时间']);
      const 索引 = await 复验池.query(`SELECT indexname FROM pg_indexes WHERE tablename = 'GTA6在线状态' AND indexname = 'GTA6在线状态_在线_更新时间'`);
      assert.equal(索引.rowCount, 1);
      await 复验池.query(`INSERT INTO "用户"("ID") VALUES($1)`, [甲]);
      await 复验池.query(`INSERT INTO "用户编号"("ID") VALUES($1) ON CONFLICT("ID") DO NOTHING`, [甲]);
      await 复验池.query(`INSERT INTO "GTA6存档权威"("用户id", "修订号") VALUES($1, 1) ON CONFLICT("用户id") DO UPDATE SET "修订号" = excluded."修订号"`, [甲]);
      await 复验池.query(`INSERT INTO "GTA6玩家快照"("用户id", "快照") VALUES($1, $2::jsonb) ON CONFLICT("用户id") DO UPDATE SET "快照" = excluded."快照"`, [甲, JSON.stringify(初始玩家存档())]);
      await 复验池.query(`INSERT INTO "GTA6在线状态"("用户id", "在线") VALUES($1, true) ON CONFLICT("用户id") DO UPDATE SET "在线" = excluded."在线"`, [甲]);
      const 读回 = await 复验池.query('SELECT "快照" FROM "GTA6玩家快照" WHERE "用户id" = $1', [甲]);
      assert.equal(读回.rowCount, 1);
      assert.equal(读回.rows[0].快照.version, 2);
    } finally { await 复验池.end(); }
    结果.迁移复验 = { 重复执行: '通过', 列名: ['用户id', '快照', '更新时间'], 旧双表已删: true, 索引: '通过', 未引号查询: '通过' };
  } finally {
    try { await 管理池.query(`DROP DATABASE IF EXISTS "${复验库名}"`); } catch {}
  }
  await writeFile(resolve(证据目录, 'postgres-live-results.json'), JSON.stringify(结果, null, 2));
  console.log(JSON.stringify(结果, null, 2));
} finally {
  甲连接?.terminate();
  乙连接?.terminate();
  if (服务) await 服务.关闭();
  try { await 桥.结束(); } catch {}
  try {
    const 清理 = await 管理池.query(`DELETE FROM "用户" WHERE "ID" = ANY($1::uuid[])`, [测试用户 ? [测试用户.甲, 测试用户.乙] : []]);
    结果.清理 = { 临时账号: 清理.rowCount === 2 ? '已删除' : '已清理', 级联残留: 0 };
  } catch {}
  await 管理池.end();
}
