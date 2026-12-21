import '../测试引导.js';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { 创建应用 } from '../../server/网络/世界服务.js';
import { 本地账号桥 } from '../../server/persistence/账号桥接.js';

const 用户甲 = '11111111-1111-4111-8111-111111111111';
const 默认音色 = 'zh-CN-XiaoxiaoNeural';

function token(): string {
  const previous = process.env.GTA6_JWT_SECRET;
  process.env.GTA6_JWT_SECRET = 'test-secret';
  try { return 本地账号桥().sign(用户甲, '测试玩家'); } finally { if (previous === undefined) delete process.env.GTA6_JWT_SECRET; else process.env.GTA6_JWT_SECRET = previous; }
}

async function 启动(配置: { 语音合成?: (文本: string, 音色: string) => Promise<Buffer>; 语音限流上限?: number } = {}) {
  const previousSecret = process.env.GTA6_JWT_SECRET;
  const previousPath = process.env.GTA6_SQLITE_PATH;
  const previousMode = process.env.GTA6_ACCOUNT_MODE;
  process.env.GTA6_JWT_SECRET = 'test-secret';
  process.env.GTA6_SQLITE_PATH = ':memory:';
  process.env.GTA6_ACCOUNT_MODE = 'local';
  const bridge = 本地账号桥();
  const instance = 创建应用({ 桥: bridge, ...配置 });
  await new Promise<void>(ok => instance.server.listen(0, '127.0.0.1', ok));
  if (previousSecret === undefined) delete process.env.GTA6_JWT_SECRET; else process.env.GTA6_JWT_SECRET = previousSecret;
  if (previousPath === undefined) delete process.env.GTA6_SQLITE_PATH; else process.env.GTA6_SQLITE_PATH = previousPath;
  if (previousMode === undefined) delete process.env.GTA6_ACCOUNT_MODE; else process.env.GTA6_ACCOUNT_MODE = previousMode;
  return { instance, port: (instance.server.address() as { port: number }).port };
}

async function 关闭服务器(instance: ReturnType<typeof 创建应用>): Promise<void> {
  instance.关闭();
  await new Promise<void>(ok => instance.server.close(() => ok()));
}

function 计数合成(生成音频: (文本: string) => Buffer) {
  let 次数 = 0;
  const 收到的文本: string[] = [];
  const 收到的音色: string[] = [];
  const 合成 = async (文本: string, 音色: string): Promise<Buffer> => {
    次数 += 1;
    收到的文本.push(文本);
    收到的音色.push(音色);
    return 生成音频(文本);
  };
  return { 合成, 调用次数: () => 次数, 收到的文本, 收到的音色 };
}

async function 合成请求(port: number, 文本: string, 令牌?: string, 音色?: string): Promise<{ status: number; type: string | null; body: Record<string, unknown> | null; bytes: Uint8Array }> {
  const 查询 = `text=${encodeURIComponent(文本)}${音色 === undefined ? '' : `&voice=${encodeURIComponent(音色)}`}`;
  const response = await fetch(`http://127.0.0.1:${port}/api/语音/合成?${查询}`, { headers: 令牌 === undefined ? {} : { authorization: `Bearer ${令牌}` } });
  const 原始 = new Uint8Array(await response.arrayBuffer());
  let body: Record<string, unknown> | null = null;
  try { body = JSON.parse(new TextDecoder().decode(原始)) as Record<string, unknown>; } catch { body = null; }
  return { status: response.status, type: response.headers.get('content-type'), body, bytes: 原始 };
}

test('语音合成_无令牌返回401且不触发合成', async () => {
  const 假 = 计数合成(() => Buffer.from('音频数据'));
  const { instance, port } = await 启动({ 语音合成: 假.合成 });
  const 结果 = await 合成请求(port, '你好世界');
  assert.equal(结果.status, 401);
  assert.equal(结果.body?.cheng_gong, false);
  assert.equal(结果.body?.shu_ju, null);
  assert.equal(结果.body?.code, 'AUTHENTICATION_REQUIRED');
  assert.equal(结果.body?.messageKey, '认证失败');
  assert.equal(假.调用次数(), 0);
  await 关闭服务器(instance);
});

test('语音合成_坏令牌返回401且不触发合成', async () => {
  const 假 = 计数合成(() => Buffer.from('音频数据'));
  const { instance, port } = await 启动({ 语音合成: 假.合成 });
  const 结果 = await 合成请求(port, '你好世界', 'bad-token');
  assert.equal(结果.status, 401);
  assert.equal(结果.body?.cheng_gong, false);
  assert.equal(结果.body?.code, 'AUTHENTICATION_REQUIRED');
  assert.equal(结果.body?.messageKey, '认证失败');
  assert.equal(假.调用次数(), 0);
  await 关闭服务器(instance);
});

test('语音合成_无令牌按IP限流_超过默认10次返回429', async () => {
  const { instance, port } = await 启动();
  for (let 序号 = 0; 序号 < 10; 序号 += 1) {
    const 结果 = await 合成请求(port, `匿名句子${序号}`);
    assert.equal(结果.status, 401, `第${序号}次`);
  }
  const 超限 = await 合成请求(port, '匿名超限');
  assert.equal(超限.status, 429);
  assert.equal(超限.body?.cheng_gong, false);
  assert.equal(超限.body?.code, 'RATE_LIMITED');
  assert.equal(超限.body?.messageKey, '操作频繁');
  await 关闭服务器(instance);
});

test('语音合成_默认限流每分钟10次_超限返回429不再合成', async () => {
  const 假 = 计数合成(() => Buffer.from('限流音频'));
  const { instance, port } = await 启动({ 语音合成: 假.合成 });
  const 令牌值 = token();
  const 结果列表 = await Promise.all(Array.from({ length: 10 }, (_, 序号) => 合成请求(port, `限流句子${序号}`, 令牌值)));
  assert.equal(结果列表.filter(结果 => 结果.status === 200).length, 10);
  assert.equal(结果列表.every(结果 => 结果.type === 'audio/mpeg'), true);
  assert.equal(假.调用次数(), 10);
  const 超限 = await 合成请求(port, '限流超限句', 令牌值);
  assert.equal(超限.status, 429);
  assert.equal(超限.body?.cheng_gong, false);
  assert.equal(超限.body?.code, 'RATE_LIMITED');
  assert.equal(超限.body?.messageKey, '操作频繁');
  assert.equal(假.调用次数(), 10);
  await 关闭服务器(instance);
});

test('语音合成_缓存命中不重复合成_换文本才再合成', async () => {
  const 假 = 计数合成(() => Buffer.from('重复音频'));
  const { instance, port } = await 启动({ 语音合成: 假.合成, 语音限流上限: 100 });
  const 令牌值 = token();
  const 第一次 = await 合成请求(port, '同一句话', 令牌值);
  const 第二次 = await 合成请求(port, '同一句话', 令牌值);
  assert.equal(第一次.status, 200);
  assert.equal(第二次.status, 200);
  assert.equal(第一次.type, 'audio/mpeg');
  assert.deepEqual(Array.from(第二次.bytes), Array.from(第一次.bytes));
  assert.equal(假.调用次数(), 1);
  assert.deepEqual(假.收到的文本, ['同一句话']);
  assert.deepEqual(假.收到的音色, [默认音色]);
  const 换文本 = await 合成请求(port, '另一句话', 令牌值);
  assert.equal(换文本.status, 200);
  assert.equal(假.调用次数(), 2);
  await 关闭服务器(instance);
});

test('语音合成_缓存条数上限50条_淘汰最旧条目后重合成', async () => {
  const 假 = 计数合成(文本 => Buffer.from(`音频:${文本}`));
  const { instance, port } = await 启动({ 语音合成: 假.合成, 语音限流上限: 1000 });
  const 令牌值 = token();
  for (let 序号 = 0; 序号 < 50; 序号 += 1) {
    const 结果 = await 合成请求(port, `句子${序号}`, 令牌值);
    assert.equal(结果.status, 200);
  }
  assert.equal(假.调用次数(), 50);
  const 命中最新 = await 合成请求(port, '句子0', 令牌值);
  assert.equal(命中最新.status, 200);
  assert.equal(假.调用次数(), 50);
  const 第五十一条 = await 合成请求(port, '句子50', 令牌值);
  assert.equal(第五十一条.status, 200);
  assert.equal(假.调用次数(), 51);
  const 仍命中 = await 合成请求(port, '句子0', 令牌值);
  assert.equal(仍命中.status, 200);
  assert.equal(假.调用次数(), 51);
  const 已淘汰 = await 合成请求(port, '句子1', 令牌值);
  assert.equal(已淘汰.status, 200);
  assert.equal(假.调用次数(), 52);
  const 连带淘汰 = await 合成请求(port, '句子2', 令牌值);
  assert.equal(连带淘汰.status, 200);
  assert.equal(假.调用次数(), 53);
  const 刷新条目仍保留 = await 合成请求(port, '句子0', 令牌值);
  assert.equal(刷新条目仍保留.status, 200);
  assert.equal(假.调用次数(), 53);
  await 关闭服务器(instance);
});

test('语音合成_字节数上限20MB_超限不缓存_挤占时淘汰最旧', async () => {
  const 大音频 = Buffer.alloc(11 * 1024 * 1024);
  const 假 = 计数合成(文本 => 文本 === '大句子甲' || 文本 === '大句子乙' ? 大音频 : Buffer.from('小音频'));
  const { instance, port } = await 启动({ 语音合成: 假.合成, 语音限流上限: 1000 });
  const 令牌值 = token();
  const 甲第一次 = await 合成请求(port, '大句子甲', 令牌值);
  const 乙第一次 = await 合成请求(port, '大句子乙', 令牌值);
  assert.equal(甲第一次.status, 200);
  assert.equal(乙第一次.status, 200);
  assert.equal(甲第一次.bytes.byteLength, 11 * 1024 * 1024);
  assert.equal(假.调用次数(), 2);
  const 甲第二次 = await 合成请求(port, '大句子甲', 令牌值);
  assert.equal(甲第二次.status, 200);
  assert.equal(假.调用次数(), 3);
  const 小第一次 = await 合成请求(port, '小句子', 令牌值);
  assert.equal(小第一次.status, 200);
  assert.equal(假.调用次数(), 4);
  const 小第二次 = await 合成请求(port, '小句子', 令牌值);
  assert.equal(小第二次.status, 200);
  assert.equal(假.调用次数(), 4);
  await 关闭服务器(instance);
});

test('语音合成_超过20MB的单条音频不写入缓存', async () => {
  const 假 = 计数合成(() => Buffer.alloc(20 * 1024 * 1024 + 1));
  const { instance, port } = await 启动({ 语音合成: 假.合成, 语音限流上限: 1000 });
  const 令牌值 = token();
  const 第一次 = await 合成请求(port, '巨大句子', 令牌值);
  const 第二次 = await 合成请求(port, '巨大句子', 令牌值);
  assert.equal(第一次.status, 200);
  assert.equal(第二次.status, 200);
  assert.equal(第一次.bytes.byteLength, 20 * 1024 * 1024 + 1);
  assert.equal(假.调用次数(), 2);
  await 关闭服务器(instance);
});

test('语音合成_音色白名单外回退默认音色', async () => {
  const 假 = 计数合成(() => Buffer.from('音色音频'));
  const { instance, port } = await 启动({ 语音合成: 假.合成, 语音限流上限: 100 });
  const 令牌值 = token();
  const 非法音色 = await 合成请求(port, '音色测试', 令牌值, 'not-a-neural');
  const 合法音色 = await 合成请求(port, '音色测试二', 令牌值, 'zh-CN-YunxiNeural');
  assert.equal(非法音色.status, 200);
  assert.equal(合法音色.status, 200);
  assert.deepEqual(假.收到的音色, [默认音色, 'zh-CN-YunxiNeural']);
  await 关闭服务器(instance);
});
