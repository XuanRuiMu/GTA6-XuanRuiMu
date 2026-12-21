import { test } from 'node:test';
import assert from 'node:assert/strict';
import { 创建账号应用 } from '../../server/网络/账号接口.js';
import type { 账号接口依赖 } from '../../server/网络/账号接口.js';

function 依赖(覆盖: Partial<账号接口依赖> = {}): 账号接口依赖 {
  return {
    验证令牌: async token => token === 'token-a' ? { id: 'a', name: '甲' } : null,
    查资料: async (id, viewer) => ({ id, name: id === 'a' ? '甲' : '乙', yong_hu_ming: id === 'a' ? '甲' : '乙', signature: id === viewer ? '本人签名' : id === 'a' ? '公开签名' : null, isSelf: id === viewer, isFriend: viewer === 'a' }),
    查好友: async id => id === 'a' ? [{ id: 'b', name: '乙', signature: '好友签名', online: true }] : [],
    保存签名: async () => undefined,
    读存档: async () => null,
    ...覆盖,
  };
}

async function 请求(端口: number, 路径: string, 令牌 = 'token-a', method = 'GET', 内容?: unknown) {
  const response = await fetch(`http://127.0.0.1:${端口}${路径}`, { method, headers: { ...(令牌 ? { authorization: `Bearer ${令牌}` } : {}), ...(内容 === undefined ? {} : { 'content-type': 'application/json' }) }, ...(内容 === undefined ? {} : { body: JSON.stringify(内容) }) });
  return { status: response.status, body: await response.json() as Record<string, unknown> };
}

async function 启动(覆盖: Partial<账号接口依赖> = {}) {
  const instance = 创建账号应用(依赖(覆盖));
  await new Promise<void>(resolve => instance.server.listen(0, '127.0.0.1', resolve));
  return { instance, port: (instance.server.address() as { port: number }).port };
}

test('账号接口_资料和好友_复用恋爱契约', async () => {
  const { instance, port } = await 启动();
  try {
    const profile = await 请求(port, '/api/账号/资料');
    assert.equal(profile.status, 200, JSON.stringify(profile.body));
    assert.equal(profile.body.cheng_gong, true);
    assert.deepEqual((profile.body.shu_ju as { id: string }).id, 'a');
    const card = await 请求(port, '/api/资料/名片/22222222-2222-4222-8222-222222222222');
    assert.equal(card.status, 200);
    assert.equal((card.body.shu_ju as { yong_hu_ming: string }).yong_hu_ming, '乙');
    const friends = await 请求(port, '/api/好友/列表');
    assert.equal(friends.status, 200);
    assert.deepEqual((friends.body.shu_ju as { lie_biao: unknown[] }).lie_biao, [{ id: 'b', name: '乙', signature: '好友签名', online: true }]);
    const legacy = await 请求(port, '/api/好友');
    assert.equal(legacy.status, 200);
    assert.deepEqual(legacy.body, friends.body);
  } finally { await new Promise<void>(resolve => instance.server.close(() => resolve())); }
});

test('账号接口_签名_拒绝无令牌和超长文本', async () => {
  const { instance, port } = await 启动();
  try {
    assert.equal((await 请求(port, '/api/账号/签名', '', 'PUT', {})).status, 401);
    assert.equal((await 请求(port, '/api/账号/签名', 'token-a', 'PUT', { signature: '字'.repeat(501) })).status, 400);
    const ok = await 请求(port, '/api/账号/签名', 'token-a', 'PUT', { signature: '新签名' });
    assert.equal(ok.status, 200);
    assert.equal(ok.body.cheng_gong, true);
  } finally { await new Promise<void>(resolve => instance.server.close(() => resolve())); }
});

test('账号接口_存档_仅按令牌身份读取且原样返回Store规范快照', async () => {
  const 规范快照 = { schemaVersion: 1, 修订号: 3, 更新时间: 1700000000000, 账号: 'a', 现金: 321, 银行: 0 };
  const { instance, port } = await 启动({ 读存档: async id => id === 'a' ? 规范快照 : null });
  try {
    assert.equal((await 请求(port, '/api/账号/资料', 'bad-token')).status, 401);
    const 存档 = await 请求(port, '/api/账号/存档');
    assert.equal(存档.status, 200);
    assert.deepEqual(存档.body.shu_ju, 规范快照);
    assert.equal((await 请求(port, '/api/账号/存档', 'token-a', 'PUT', { cash: 777, injectedId: 'b' })).status, 404);
  } finally { await new Promise<void>(resolve => instance.server.close(() => resolve())); }
});
