import { test } from 'node:test';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { 审计统一账号, 审计源码, 问题清单, 允许更新列, 列出源文件 } from '../../scripts/统一账号扫描.mjs';

const 根 = fileURLToPath(new URL('../../', import.meta.url));

type 位置项 = { 文件: string; 行: number };
type 路由项 = 位置项 & { 路径: string };
type 写入项 = 位置项 & { 类别: string; 表: string; 列们: string[] };
type 审计结果 = { 扫描文件数: number; 请求路由: 路由项[]; 账号写入: 写入项[]; 放行写入: 写入项[]; 反代们: 位置项[] };

function 审计(根目录: string): 审计结果 {
  return 审计统一账号(根目录) as 审计结果;
}

const 反代样本 = [
  "const 共享认证地址 = process.env.GTA6_AUTH_ORIGIN || 'http://127.0.0.1:3200';",
  "app.use('/api', async (req, res, next) => {",
  "  const 认证路径 = new URL(req.url, 'http://localhost').pathname.replace(/^\\/api/, '');",
  "  if (!认证路径.startsWith('/认证/')) return next();",
  "  const upstream = await fetch(new URL(req.originalUrl, 共享认证地址));",
  "  res.status(upstream.status).send(Buffer.from(await upstream.arrayBuffer()));",
  '});'
];

function 样本(文件: string, 行们: string[]) {
  return { 文件, 源码: [...行们, ''].join('\n') };
}

function 只跑(条目: { 文件: string; 源码: string }) {
  return 问题清单(审计源码([条目]));
}

test('统一账号_自检_假注册路由必须判红并指名文件行', () => {
  const 文件 = 'server/网络/伪造注册.ts';
  const 清单 = 只跑(样本(文件, [...反代样本, "app.post('/api/认证/注册', 处理注册);"]));
  assert.equal(清单.length, 1, `只该报一条认证路由，实测：\n${清单.join('\n')}`);
  assert.match(清单[0], new RegExp(`认证路由 ${文件}:8 `), `必须指名文件与行号：${清单[0]}`);
  assert.match(清单[0], /\/api\/认证\/注册/, `必须带出命中的路由路径：${清单[0]}`);
});

test('统一账号_自检_假登录路由与假验证码路由同样判红', () => {
  for (const [方法, 路径, 行] of [['post', '/api/认证/登录', 8], ['get', '/api/认证/发送码', 8], ['put', '/api/认证/重置密码', 8], ['delete', '/api/认证/校验验证码', 8]] as const) {
    const 文件 = 'server/网络/伪造入口.ts';
    const 清单 = 只跑(样本(文件, [...反代样本, `app.${方法}('${路径}', 处理器);`]));
    assert.equal(清单.length, 1, `${路径} 必须报红，实测：\n${清单.join('\n')}`);
    assert.match(清单[0], new RegExp(`认证路由 ${文件}:${行} `), `${路径} 必须指名行号：${清单[0]}`);
  }
});

test('统一账号_自检_假写账号库必须判红并指名文件行', () => {
  const 文件 = 'server/persistence/伪造账号写入.ts';
  const 清单 = 只跑(样本(文件, [...反代样本, 'await query(`INSERT INTO "用户"("ID", "密码") VALUES($1, $2)`, [id, 哈希]);']));
  assert.equal(清单.length, 1, `只该报一条账号写入，实测：\n${清单.join('\n')}`);
  assert.match(清单[0], new RegExp(`账号写入 ${文件}:8 `), `必须指名文件与行号：${清单[0]}`);
  assert.match(清单[0], /INSERT/, `必须带出写语句类别：${清单[0]}`);
});

test('统一账号_自检_改凭据列一律判红而改签名放行', () => {
  const 文件 = 'server/persistence/伪造签名.ts';
  const 凭据清单 = 只跑(样本(文件, [...反代样本, 'await query(`UPDATE "用户" SET "密码" = $1 WHERE "ID" = $2`, [哈希, id]);']));
  assert.equal(凭据清单.length, 1, `改密码列必须报红，实测：\n${凭据清单.join('\n')}`);
  assert.match(凭据清单[0], new RegExp(`账号写入 ${文件}:8 `), `必须指名文件与行号：${凭据清单[0]}`);
  assert.match(凭据清单[0], /密码/, `必须带出非法列名：${凭据清单[0]}`);
  const 签名样本 = 样本(文件, [...反代样本, 'await query(`UPDATE "用户" SET "签名" = $1, "更新时间" = NOW() WHERE "ID" = $2`, [签名, id]);']);
  assert.deepEqual(只跑(签名样本), [], `展示列更新必须放行，实测：\n${只跑(签名样本).join('\n')}`);
  const 签名结果 = 审计源码([签名样本]) as 审计结果;
  assert.equal(签名结果.放行写入.length, 1);
  assert.deepEqual(签名结果.放行写入[0].列们, [...允许更新列]);
});

test('统一账号_自检_模板表名一样要追到账号库', () => {
  const 文件 = 'server/persistence/伪造模板表.ts';
  const 清单 = 只跑(样本(文件, [
    ...反代样本,
    "const 用户表 = 选项.用户表 ?? process.env.GTA6_ACCOUNT_TABLE ?? '用户';",
    'await query(`UPDATE "${用户表}" SET "密码" = $1 WHERE "ID" = $2`, [哈希, id]);'
  ]));
  assert.equal(清单.length, 1, `模板表名的凭据写入必须判红，实测：\n${清单.join('\n')}`);
  assert.match(清单[0], new RegExp(`账号写入 ${文件}:9 `), `必须指名文件与行号：${清单[0]}`);
});

test('统一账号_自检_镜像表与只读查询不误报', () => {
  const 清单 = 只跑(样本('server/persistence/镜像表.ts', [
    ...反代样本,
    'await query(\'INSERT INTO "用户编号"("ID") VALUES($1) ON CONFLICT DO NOTHING\', [id]);',
    'await query(`SELECT "ID", "密码" FROM "用户" WHERE "ID" = $1 LIMIT 1`, [id]);',
    "await query('INSERT INTO \"用户编号\"(\"ID\") SELECT \"ID\" FROM \"用户\" ON CONFLICT (\"ID\") DO NOTHING', []);"
  ]));
  assert.deepEqual(清单, [], `镜像表写入与账号库只读都不该报红，实测：\n${清单.join('\n')}`);
});

test('统一账号_自检_认证反代被摘掉必须判红', () => {
  const 清单 = 只跑(样本('server/网络/无认证.ts', ['await query(`SELECT "ID" FROM "用户" WHERE "ID" = $1 LIMIT 1`, [id]);']));
  assert.equal(清单.length, 1, `反代缺失必须报红，实测：\n${清单.join('\n')}`);
  assert.match(清单[0], /认证反代缺失/, `必须指名反代缺失：${清单[0]}`);
});

test('统一账号_真实仓库没有任何自有认证实现', () => {
  const 结果 = 审计(根);
  assert.ok(结果.扫描文件数 >= 5, `server 源文件数量异常（${结果.扫描文件数}），扫描根目录可能不对`);
  assert.deepEqual(问题清单(结果), [], `GTA6 不许出现自有认证实现，问题：\n${问题清单(结果).join('\n')}`);
  assert.equal(结果.请求路由.length, 0);
  assert.equal(结果.账号写入.length, 0);
});

test('统一账号_真实仓库只剩一个认证反代入口', () => {
  const 结果 = 审计(根);
  assert.equal(结果.反代们.length, 1, `认证反代必须唯一且存在，实测 ${结果.反代们.length} 处：${JSON.stringify(结果.反代们)}`);
  assert.equal(结果.反代们[0].文件, 'server/网络/世界服务.ts');
  assert.ok(结果.反代们[0].行 > 0, `反代行号必须是正数，实测 ${结果.反代们[0].行}`);
});

test('统一账号_认证反代默认上游必须是账号服务 3200', () => {
  const 源码 = readFileSync(join(根, 'server/网络/世界服务.ts'), 'utf8');
  assert.match(源码, /process\.env\.GTA6_AUTH_ORIGIN \|\| 'http:\/\/127\.0\.0\.1:3200'/, '默认上游必须是账号服务 3200');
  assert.doesNotMatch(源码, /GTA6_AUTH_ORIGIN \|\| 'http:\/\/127\.0\.0\.1:3000'/, '不允许回落到恋爱吧后端 3000');
});

test('统一账号_真实仓库对账号库只有展示列更新', () => {
  const 结果 = 审计(根);
  assert.equal(结果.放行写入.length, 1, `账号库展示列更新应只有一处，实测：${JSON.stringify(结果.放行写入)}`);
  assert.equal(结果.放行写入[0].文件, 'server/persistence/共享账号桥.ts');
  assert.equal(结果.放行写入[0].类别, 'UPDATE', '放行写入必须是展示列更新语句');
  assert.equal(结果.放行写入[0].表, '用户', '放行写入必须落在账号库用户表上');
  assert.deepEqual(结果.放行写入[0].列们, ['签名', '更新时间'], '放行写入只许更新签名与更新时间两列');
  const 桥源码 = readFileSync(join(根, 结果.放行写入[0].文件), 'utf8');
  const 用户表更新们 = [...桥源码.matchAll(/UPDATE\s+"\$\{用户表\}"\s+SET\s+([\s\S]*?)\s+WHERE\s+"ID"\s*=\s*\$2/gu)];
  assert.equal(用户表更新们.length, 1, `账号库放行写入必须只有一处，实测 ${用户表更新们.length} 处：${JSON.stringify(用户表更新们.map(项 => 项[0]))}`);
  const 更新列们 = [...(用户表更新们[0]?.[1] ?? '').matchAll(/"([^"]+)"\s*=/gu)].map(项 => 项[1]);
  assert.deepEqual(更新列们, ['签名', '更新时间'], `放行写入只许更新签名与更新时间两列，实测：${用户表更新们[0]?.[0] ?? ''}`);
});

test('统一账号_账号服务地址只在认证反代一处出现', () => {
  const 出现 = 列出源文件(根, 'server').filter(文件 => readFileSync(join(根, 文件), 'utf8').includes('GTA6_AUTH_ORIGIN'));
  assert.deepEqual(出现, ['server/网络/世界服务.ts'], `GTA6_AUTH_ORIGIN 只许出现在认证反代，实测：${JSON.stringify(出现)}`);
});
