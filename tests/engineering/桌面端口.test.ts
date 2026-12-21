import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const 引入 = createRequire(import.meta.url);
const 端口选择 = 引入('../../desktop/端口选择.cjs') as {
  默认端口: number;
  端口候选数: number;
  端口下限: number;
  端口上限: number;
  合法端口(值: unknown): number;
  候选端口序列(输入?: { 持久化?: unknown; 环境覆盖?: unknown; 默认?: unknown; 候选数?: unknown }): number[];
  选可用端口(候选: number[], 探测: (端口: number) => unknown): Promise<{ 端口: number; 失败表: { 端口: number; 码: string }[] }>;
};

test('桌面端口_合法端口边界与脏值', () => {
  assert.equal(端口选择.默认端口, 47816);
  assert.equal(端口选择.端口候选数, 10);
  assert.equal(端口选择.端口下限, 1024);
  assert.equal(端口选择.端口上限, 65535);
  assert.equal(端口选择.合法端口(1023), 0);
  assert.equal(端口选择.合法端口(1024), 1024);
  assert.equal(端口选择.合法端口(65535), 65535);
  assert.equal(端口选择.合法端口(65536), 0);
  assert.equal(端口选择.合法端口(0), 0);
  assert.equal(端口选择.合法端口(-1), 0);
  assert.equal(端口选择.合法端口(47816.5), 0);
  assert.equal(端口选择.合法端口(Number.NaN), 0);
  assert.equal(端口选择.合法端口('47816'), 47816);
  assert.equal(端口选择.合法端口(''), 0);
  assert.equal(端口选择.合法端口(null), 0);
  assert.equal(端口选择.合法端口(undefined), 0);
});

test('桌面端口_候选序列优先级为持久化_环境覆盖_默认_邻域_零号兜底', () => {
  assert.deepEqual(端口选择.候选端口序列({ 持久化: 47820, 环境覆盖: '48000' }), [47820, 48000, 47816, 47817, 47818, 47819, 47821, 47822, 47823, 47824, 47825, 47826, 0]);
  assert.deepEqual(端口选择.候选端口序列({ 环境覆盖: 48000 }), [48000, 47816, 47817, 47818, 47819, 47820, 47821, 47822, 47823, 47824, 47825, 47826, 0]);
  assert.deepEqual(端口选择.候选端口序列({}), [47816, 47817, 47818, 47819, 47820, 47821, 47822, 47823, 47824, 47825, 47826, 0]);
  assert.deepEqual(端口选择.候选端口序列(), [47816, 47817, 47818, 47819, 47820, 47821, 47822, 47823, 47824, 47825, 47826, 0]);
  assert.deepEqual(端口选择.候选端口序列({ 持久化: 47816 }), [47816, 47817, 47818, 47819, 47820, 47821, 47822, 47823, 47824, 47825, 47826, 0]);
  assert.deepEqual(端口选择.候选端口序列({ 持久化: 47820, 默认: 47820 }), [47820, 47821, 47822, 47823, 47824, 47825, 47826, 47827, 47828, 47829, 47830, 0]);
  assert.deepEqual(端口选择.候选端口序列({ 默认: 50000, 候选数: 2 }), [50000, 50001, 50002, 0]);
  assert.deepEqual(端口选择.候选端口序列({ 候选数: 0 }), [47816, 0]);
  assert.deepEqual(端口选择.候选端口序列({ 候选数: -3 }), [47816, 0]);
  assert.deepEqual(端口选择.候选端口序列({ 默认: 65535, 候选数: 3 }), [65535, 0]);
});

test('桌面端口_候选序列过滤脏值', () => {
  assert.deepEqual(端口选择.候选端口序列({ 持久化: '垃圾', 环境覆盖: 70000, 默认: 1023 }), [47816, 47817, 47818, 47819, 47820, 47821, 47822, 47823, 47824, 47825, 47826, 0]);
  assert.deepEqual(端口选择.候选端口序列({ 持久化: 48000, 默认: 'abc' }), [48000, 47816, 47817, 47818, 47819, 47820, 47821, 47822, 47823, 47824, 47825, 47826, 0]);
  assert.deepEqual(端口选择.候选端口序列({ 环境覆盖: '48000' }), [48000, 47816, 47817, 47818, 47819, 47820, 47821, 47822, 47823, 47824, 47825, 47826, 0]);
  assert.deepEqual(端口选择.候选端口序列({ 持久化: 48000.9 }), [47816, 47817, 47818, 47819, 47820, 47821, 47822, 47823, 47824, 47825, 47826, 0]);
});

test('桌面端口_选口首选成功不再探测后续', async () => {
  const 探过: number[] = [];
  const 结果 = await 端口选择.选可用端口([47820, 47816], async 端口 => {
    探过.push(端口);
    return 端口;
  });
  assert.deepEqual(探过, [47820]);
  assert.deepEqual(结果, { 端口: 47820, 失败表: [] });
});

test('桌面端口_选口前序失败换选并记录错误码', async () => {
  const 探过: number[] = [];
  const 结果 = await 端口选择.选可用端口([47820, 48000, 47816], async 端口 => {
    探过.push(端口);
    if (端口 === 47820) throw Object.assign(new Error('拒绝访问'), { code: 'EACCES' });
    if (端口 === 48000) throw Object.assign(new Error('端口被占'), { code: 'EADDRINUSE' });
    return 端口;
  });
  assert.deepEqual(探过, [47820, 48000, 47816]);
  assert.equal(结果.端口, 47816);
  assert.deepEqual(结果.失败表, [
    { 端口: 47820, 码: 'EACCES' },
    { 端口: 48000, 码: 'EADDRINUSE' }
  ]);
});

test('桌面端口_选口全失败抛错且逐候选可见', async () => {
  await assert.rejects(
    端口选择.选可用端口([47816, 47817], async 端口 => {
      throw Object.assign(new Error('占用'), { code: 端口 === 47816 ? 'EADDRINUSE' : 'EACCES' });
    }),
    (错误: Error & { 失败表?: { 端口: number; 码: string }[] }) => {
      assert.match(错误.message, /GTA6_DESKTOP_PORT_UNAVAILABLE/);
      assert.match(错误.message, /47816\(EADDRINUSE\)/);
      assert.match(错误.message, /47817\(EACCES\)/);
      assert.deepEqual(错误.失败表, [
        { 端口: 47816, 码: 'EADDRINUSE' },
        { 端口: 47817, 码: 'EACCES' }
      ]);
      return true;
    }
  );
});

test('桌面端口_选口零号兜底与脏值候选按失败处理', async () => {
  const 零号 = await 端口选择.选可用端口([0], () => 50000);
  assert.deepEqual(零号, { 端口: 50000, 失败表: [] });
  const 链 = await 端口选择.选可用端口([47816, 0], async 端口 => {
    if (端口 === 47816) return '不是端口';
    return 51234;
  });
  assert.equal(链.端口, 51234);
  assert.deepEqual(链.失败表, [{ 端口: 47816, 码: '探测返回端口非法' }]);
  await assert.rejects(端口选择.选可用端口([0], () => '也是垃圾'), /GTA6_DESKTOP_PORT_UNAVAILABLE/);
  await assert.rejects(端口选择.选可用端口([], async () => 47816), /GTA6_DESKTOP_PORT_UNAVAILABLE/);
  await assert.rejects(端口选择.选可用端口([47816], () => { throw new Error('读配置失败'); }), /读配置失败/);
});

test('桌面端口_主进程接线纯函数_失败弹窗_告警保留', () => {
  const 根 = fileURLToPath(new URL('../../', import.meta.url));
  const 主进程 = readFileSync(path.join(根, 'desktop/主进程.cjs'), 'utf8');
  assert.ok(主进程.includes("require('./端口选择.cjs')"), '端口选择逻辑必须来自独立纯函数模块');
  assert.ok(主进程.includes('候选端口序列({ 持久化: 读取本地端口(), 环境覆盖: process.env.GTA6_DESKTOP_PORT })'), '候选优先级：持久化 → 环境覆盖 → 默认');
  assert.ok(主进程.includes('选可用端口(序列, 尝端口)'), 'bind 探测注入 尝端口');
  assert.ok(主进程.includes('if (端口 !== 上次) 写入本地端口(端口);'), '改选成功后写盘复用');
  assert.ok(主进程.includes("console.warn('GTA6_DESKTOP_PORT_SHIFT'"), '换口告警保留');
  assert.ok(主进程.includes('dialog.showErrorBox('), '全失败时双击启动的用户也能看到错误');
  assert.ok(主进程.includes("console.error('GTA6_DESKTOP_SERVER_FAILED'"), '终端侧错误日志保留');
  assert.ok(!主进程.includes('端口候选数'), '内联候选拼接已删除');
  assert.ok(!主进程.includes('GTA6_DESKTOP_PORT_UNAVAILABLE'), '不可用错误由纯函数统一抛出');
});
