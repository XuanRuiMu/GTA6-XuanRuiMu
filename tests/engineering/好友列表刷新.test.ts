import { test, after } from 'node:test';
import assert from 'node:assert/strict';
import { 安装界面模拟, type 假元素 } from './测试用界面模拟.js';

const 界面 = 安装界面模拟();
const 全局 = globalThis as unknown as { localStorage: { setItem(键: string, 值: string): void }; fetch: typeof fetch };
const 保存的fetch = 全局.fetch;
let 响应体: unknown = { cheng_gong: true, shu_ju: { lie_biao: [] } };
let 请求次数 = 0;
let 收到授权头: string | null = null;
全局.fetch = (async (_url: unknown, 选项?: { headers?: Record<string, string> }) => {
  请求次数 += 1;
  收到授权头 = 选项?.headers?.authorization ?? null;
  return { ok: true, status: 200, json: async () => 响应体 };
}) as unknown as typeof fetch;
全局.localStorage.setItem('leonida.token', 'token-甲');
after(() => { 全局.fetch = 保存的fetch; });

const { 手机系统 } = await import('../../client/gameplay/手机系统.js');
const 手机 = new 手机系统({ 好友刷新间隔毫秒: 60, 好友空列表重试毫秒: 40 });
assert.ok(手机 instanceof 手机系统);

function 内容(): 假元素 { return 界面.元素('phone-content'); }

function 回到首页(): void {
  for (let 次数 = 0; 次数 < 40; 次数++) 界面.按键('Escape', { target: 内容() });
  if (界面.元素('phone-system').classList.contains('hidden')) 界面.派发({ type: 'leonida:phone' });
  assert.equal(界面.元素('phone-system').classList.contains('hidden'), false);
}

function 应用按钮(编号: string): 假元素 {
  for (let 页 = 0; 页 < 6; 页++) {
    const 命中 = 内容().querySelectorAll('button').find(按钮 => 按钮.dataset.phoneApp === 编号);
    if (命中) return 命中;
    const 下一页 = 内容().querySelectorAll('button').find(按钮 => 按钮.dataset.phonePager === 'next' && !按钮.disabled);
    if (!下一页) break;
    下一页.click();
  }
  throw new Error(`首页缺少应用 ${编号}`);
}

function 打开好友(): void { 回到首页(); 应用按钮('friends').click(); }

const 睡 = (毫秒: number) => new Promise(完成 => setTimeout(完成, 毫秒));

test('好友列表_空列表与失败后都会重新拉取_已有好友不被清空', async () => {
  打开好友();
  await 睡(120);
  assert.equal(请求次数, 1);
  assert.equal(内容().querySelectorAll('.phone-friend').length, 0);
  assert.equal(收到授权头, 'Bearer token-甲');

  响应体 = { cheng_gong: true, shu_ju: { lie_biao: [{ id: '好友-乙', name: 'JASON_TEST', yong_hu_ming: 'JASON_TEST', isFriend: true, online: true }] } };
  await 睡(60);
  打开好友();
  await 睡(120);
  assert.equal(请求次数, 2, '空列表必须允许重新拉取，而不是一次为空就永久锁死');
  const 行 = 内容().querySelectorAll('.phone-friend');
  assert.equal(行.length, 1);
  assert.equal(行[0]!.dataset.playerId, '好友-乙');
  assert.ok(行[0]!.textContent.includes('JASON_TEST'));
  assert.ok(行[0]!.classList.contains('online'));

  全局.fetch = (async () => { 请求次数 += 1; throw new Error('NETWORK_DOWN'); }) as unknown as typeof fetch;
  await 睡(60);
  打开好友();
  await 睡(120);
  assert.equal(请求次数, 3, '失败必须走重试，而不是一次失败永久锁死');
  assert.equal(内容().querySelectorAll('.phone-friend').length, 1, '失败时保留上一次拿到的好友');

  全局.fetch = (async () => { 请求次数 += 1; return { ok: true, status: 200, json: async () => 响应体 }; }) as unknown as typeof fetch;
  await 睡(60);
  打开好友();
  await 睡(120);
  assert.equal(请求次数, 4, '失败后按短间隔重试');
  assert.equal(内容().querySelectorAll('.phone-friend').length, 1);
});

test('好友列表_服务端返回空时界面回到空态而不是保留旧行', async () => {
  响应体 = { cheng_gong: true, shu_ju: { lie_biao: [] } };
  await 睡(60);
  打开好友();
  await 睡(120);
  assert.equal(内容().querySelectorAll('.phone-friend').length, 0);
});
