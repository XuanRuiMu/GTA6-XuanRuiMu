import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { 应用基址, 接口地址, 世界套接字地址 } from '../../client/network/接口地址.js';

const 项目根 = fileURLToPath(new URL('../../', import.meta.url));
const 读 = (路径: string): string => readFileSync(`${项目根}${路径}`, 'utf8');

test('子路径_接口地址按基址拼接且去掉尾部斜杠', () => {
  assert.equal(应用基址('/GTA6/'), '/GTA6');
  assert.equal(应用基址('/GTA6///'), '/GTA6');
  assert.equal(应用基址('/'), '');
  assert.equal(接口地址('认证/登录', '/GTA6/'), '/GTA6/api/认证/登录');
  assert.equal(接口地址('/认证/登录', '/GTA6/'), '/GTA6/api/认证/登录');
  assert.equal(接口地址('好友/列表', '/GTA6'), '/GTA6/api/好友/列表');
  assert.equal(接口地址('语音/合成', '/GTA6/'), '/GTA6/api/语音/合成');
  assert.equal(接口地址('认证/登录', '/'), '/api/认证/登录');
  assert.equal(接口地址('认证/登录', ''), '/api/认证/登录');
});

test('子路径_世界套接字按协议与基址拼接', () => {
  assert.equal(世界套接字地址({ protocol: 'https:', host: 'hewolianaiba.xuanruimu.top' }, '/GTA6/'), 'wss://hewolianaiba.xuanruimu.top/GTA6/world');
  assert.equal(世界套接字地址({ protocol: 'http:', host: '127.0.0.1:5173' }, '/GTA6/'), 'ws://127.0.0.1:5173/GTA6/world');
  assert.equal(世界套接字地址({ protocol: 'http:', host: '127.0.0.1:5173' }, '/'), 'ws://127.0.0.1:5173/world');
  assert.equal(世界套接字地址({ protocol: 'https:', host: 'h' }), 'wss://h/world');
});

test('子路径_前端不再写死绝对 /api 与 location.host', () => {
  const 账号源码 = 读('client/ui/账号界面.ts');
  assert.doesNotMatch(账号源码, /['"`]\/api\//);
  for (const 路径 of ['认证/登录', '认证/注册', '认证/发送码', '认证/重置密码', '认证/人机挑战', '认证/刷新']) assert.ok(账号源码.includes(`接口地址('${路径}')`), `缺少 ${路径}`);
  const 世界源码 = 读('client/gameplay/世界客户端.ts');
  assert.doesNotMatch(世界源码, /['"`]\/api\//);
  assert.doesNotMatch(世界源码, /location\.host/);
  assert.ok(世界源码.includes("接口地址('好友/列表')"));
  assert.ok(世界源码.includes("接口地址('语音/合成')"));
  assert.ok(世界源码.includes('世界套接字地址(location)'));
});

test('子路径_vite 基址与开发代理同前缀', () => {
  const 配置 = 读('vite.config.ts');
  assert.ok(配置.includes("const 前缀 = process.env.GTA6_PREFIX ?? '/GTA6'"), '前缀必须取自 GTA6_PREFIX，默认 /GTA6');
  assert.ok(配置.includes('base: `${前缀}/`'));
  assert.ok(配置.includes('[`${前缀}/api`]'));
  assert.ok(配置.includes('[`${前缀}/world`]'));
  assert.ok(配置.includes('rewrite: 去前缀'));
  assert.ok(配置.includes("name: 'gta6认证代理'"));
  assert.ok(配置.includes('plugins: [认证代理插件]'));
  assert.ok(配置.includes("认证路径.startsWith('/api/认证/')"));
});

test('子路径_vite 前缀取自环境变量、空值退化为根路径', async () => {
  const 原值 = process.env.GTA6_PREFIX;
  try {
    delete process.env.GTA6_PREFIX;
    const 默认 = (await import(`../../vite.config.ts?probe=默认&n=${Date.now()}`)).default;
    assert.equal(默认.base, '/GTA6/', `未设 GTA6_PREFIX 时 base 应为 /GTA6/，实测 ${默认.base}`);
    assert.deepEqual(Object.keys(默认.server.proxy), ['/GTA6/api', '/GTA6/world'], '未设 GTA6_PREFIX 时两个代理键应带 /GTA6 前缀');
    process.env.GTA6_PREFIX = '';
    const 根 = (await import(`../../vite.config.ts?probe=根&n=${Date.now()}`)).default;
    assert.equal(根.base, '/', `GTA6_PREFIX 为空串时 base 应退化为 /，实测 ${根.base}`);
    assert.deepEqual(Object.keys(根.server.proxy), ['/api', '/world'], 'GTA6_PREFIX 为空串时两个代理键不应带前缀');
    assert.equal(根.server.port, 5173, '开发端口被改动');
  } finally {
    if (原值 === undefined) delete process.env.GTA6_PREFIX;
    else process.env.GTA6_PREFIX = 原值;
  }
});

test('子路径_服务端认证反代透传真实地址', () => {
  const 源码 = 读('server/网络/世界服务.ts');
  assert.ok(源码.includes("'x-forwarded-for'"));
  assert.ok(源码.includes("'x-real-ip'"));
  assert.ok(源码.includes("new WebSocketServer({ server, path: '/world'"));
});

test('子路径_令牌吊销缺口已登记进文档', () => {
  const 文档 = 读('docs/ACCOUNT_BRIDGE.md');
  assert.ok(文档.includes('吊销'));
  assert.ok(文档.includes('仍可用到过期'));
});
