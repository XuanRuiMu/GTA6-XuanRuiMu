import { test } from 'node:test';
import assert from 'node:assert/strict';
import { 篮球系统 } from '../../client/gameplay/篮球系统.js';

type 计时任务 = { id: number; 回调: () => void; 毫秒: number };

function 准备环境() {
  const 发送记录: Array<{ type: string; payload: Record<string, unknown> }> = [];
  const 提示记录: string[] = [];
  const 计时任务: 计时任务[] = [];
  const 已清除 = new Set<number>();
  const 监听表 = new Map<string, Array<(event: unknown) => void>>();
  let 下一个编号 = 1;
  Object.defineProperty(globalThis, 'document', {
    configurable: true,
    value: {
      getElementById: () => null,
      body: { dataset: {} as Record<string, string> }
    }
  });
  Object.defineProperty(globalThis, 'window', {
    configurable: true,
    value: {
      addEventListener: (类型: string, 回调: (event: unknown) => void) => {
        const 列表 = 监听表.get(类型) || [];
        列表.push(回调);
        监听表.set(类型, 列表);
      },
      removeEventListener: (类型: string, 回调: (event: unknown) => void) => {
        监听表.set(类型, (监听表.get(类型) || []).filter(项 => 项 !== 回调));
      },
      setTimeout: (回调: () => void, 毫秒: number) => {
        const id = 下一个编号++;
        计时任务.push({ id, 回调, 毫秒 });
        return id;
      },
      clearTimeout: (id: number) => { 已清除.add(id); }
    }
  });
  Object.defineProperty(globalThis, 'requestAnimationFrame', { configurable: true, value: () => 1 });
  Object.defineProperty(globalThis, 'cancelAnimationFrame', { configurable: true, value: () => {} });
  Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: { getItem: () => null, setItem: () => {} } });
  const 系统 = new 篮球系统((type, payload) => 发送记录.push({ type, payload }), 文本 => 提示记录.push(文本));
  return { 系统, 发送记录, 提示记录, 计时任务, 已清除, 监听表 };
}

const 状态 = (冷却到: number, 进行中 = false) => ({
  篮球得分: 0,
  篮球剩余毫秒: 进行中 ? 30000 : 0,
  篮球投篮数: 0,
  篮球目标: 0.5,
  篮球进行中: 进行中,
  篮球冷却到: 冷却到
});

test('篮球客户端_冷却中进入_不立即开局且只安排一次等待', () => {
  const { 系统, 发送记录, 提示记录, 计时任务 } = 准备环境();
  const 冷却到 = Date.now() + 5000;
  系统.更新状态(状态(冷却到));
  系统.激活模式();
  系统.激活模式();
  assert.equal(发送记录.filter(项 => 项.type === 'basketball:start').length, 0);
  assert.equal(计时任务.length, 1);
  assert.ok(计时任务[0]!.毫秒 >= 5000);
  assert.match(提示记录[0] || '', /0:0[45]/);
});

test('篮球客户端_冷却结束_自动请求开局一次', () => {
  const { 系统, 发送记录, 计时任务 } = 准备环境();
  系统.更新状态(状态(Date.now() + 3000));
  系统.激活模式();
  计时任务[0]!.回调();
  计时任务[0]!.回调();
  assert.equal(发送记录.filter(项 => 项.type === 'basketball:start').length, 1);
  assert.equal(document.body.dataset.basketball, 'on');
});

test('篮球客户端_等待期间离开球场_清除计时不请求开局', () => {
  const { 系统, 发送记录, 计时任务, 已清除 } = 准备环境();
  系统.更新状态(状态(Date.now() + 3000));
  系统.激活模式();
  系统.退出模式();
  assert.equal(已清除.has(计时任务[0]!.id), true);
  assert.equal(发送记录.some(项 => 项.type === 'basketball:start'), false);
  assert.equal(document.body.dataset.basketball, undefined);
});

test('篮球客户端_无冷却_正常开局并可完整退出', () => {
  const { 系统, 发送记录, 监听表 } = 准备环境();
  系统.更新状态(状态(0));
  系统.激活模式();
  系统.激活模式();
  assert.equal(发送记录.filter(项 => 项.type === 'basketball:start').length, 1);
  assert.equal(document.body.dataset.basketball, 'on');
  assert.equal((监听表.get('keydown') || []).length, 1);
  系统.退出模式();
  系统.退出模式();
  assert.equal(document.body.dataset.basketball, undefined);
  assert.equal((监听表.get('keydown') || []).length, 0);
  assert.equal((监听表.get('keyup') || []).length, 0);
});
