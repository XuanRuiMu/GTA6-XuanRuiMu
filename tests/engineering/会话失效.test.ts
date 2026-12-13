import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const 窗口 = new EventTarget();
Object.defineProperty(globalThis, 'window', { configurable: true, value: 窗口 });
Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: { getItem: () => null, setItem() {}, removeItem() {}, clear() {} } });
Object.defineProperty(globalThis, 'sessionStorage', { configurable: true, value: { getItem: () => null, setItem() {}, removeItem() {}, clear() {} } });

const { 令牌已过期, 令牌过期时刻 } = await import('../../client/ui/账号数据.js');
const { 报告会话失效, 订阅会话失效, 响应认证失效, 会话失效事件 } = await import('../../client/ui/会话失效.js');
const 项目根 = fileURLToPath(new URL('../../', import.meta.url));
const 读 = (路径: string): string => readFileSync(`${项目根}${路径}`, 'utf8');

function 造令牌(声明: Record<string, unknown>): string {
  const 编码 = (值: unknown): string => Buffer.from(JSON.stringify(值)).toString('base64url');
  return `${编码({ alg: 'HS256', typ: 'JWT' })}.${编码(声明)}.签名`;
}

test('会话失效_过期令牌判定按 exp 计算', () => {
  const 现在 = 1_800_000_000_000;
  assert.equal(令牌已过期(造令牌({ exp: 现在 / 1000 - 1 }), 现在), true);
  assert.equal(令牌已过期(造令牌({ exp: 现在 / 1000 + 60 }), 现在), false);
  assert.equal(令牌已过期('不是令牌', 现在), false);
  assert.equal(令牌已过期('', 现在), false);
  assert.equal(令牌过期时刻(造令牌({ exp: 1234 })), 1_234_000);
});

test('会话失效_401 判定只认认证失败状态码', () => {
  assert.equal(响应认证失效(401), true);
  assert.equal(响应认证失效(403), false);
  assert.equal(响应认证失效(200), false);
  assert.equal(响应认证失效(undefined), false);
});

test('会话失效_事件可订阅可退订', () => {
  let 次数 = 0;
  const 退订 = 订阅会话失效(() => { 次数 += 1; });
  报告会话失效();
  报告会话失效();
  assert.equal(次数, 2);
  退订();
  报告会话失效();
  assert.equal(次数, 2);
  assert.equal(会话失效事件, 'leonida:session-invalid');
});

test('会话失效_受保护请求无令牌不发且401回收会话', () => {
  const 源码 = 读('client/gameplay/世界客户端.ts');
  const 请求段 = 源码.slice(源码.indexOf('async function 请求('), 源码.indexOf('function 列表数据('));
  assert.ok(请求段.includes("if (!token) throw new Error('NOT_AUTHENTICATED');"), '无令牌必须不发受保护请求');
  assert.ok(请求段.indexOf('NOT_AUTHENTICATED') < 请求段.indexOf('await fetch('), '令牌判定必须在 fetch 之前');
  assert.ok(请求段.includes('if (响应认证失效(response.status)) { 报告会话失效();'));
  const 语音段 = 源码.slice(源码.indexOf('合成语音('), 源码.indexOf('启动(): void {'));
  assert.ok(语音段.includes('if (!令牌) return;'), '语音合成无令牌不发请求');
  assert.ok(语音段.includes('if (响应认证失效(response.status)) 报告会话失效();'));
  assert.ok(源码.includes("if (this.已注销 || !读取令牌()) return;"), '无令牌或已注销不得重连');
  assert.match(源码, /const 码 = 文本\(message\.code\);/, '错误码必须先归一成文本再比较');
  assert.match(源码, /if \(码 === 'AUTH_FAILED'\) \{ this\.停止\(\); 报告会话失效\(\); return; \}/, 'AUTH_FAILED 必须停连接并上报会话失效');
  assert.ok(源码.includes('if (this.启动定时器) { window.clearInterval(this.启动定时器); this.启动定时器 = 0; }'), '注销后停掉输入轮询');
});

test('会话失效_注销后设置轮询与输入轮询一并停止', () => {
  const 设置数据源码 = 读('client/ui/设置数据.ts');
  assert.ok(设置数据源码.includes('export function 停止设置同步(): void {'));
  assert.ok(设置数据源码.includes('同步计时 = window.setInterval('));
  assert.ok(设置数据源码.includes('if (同步计时 !== null) window.clearInterval(同步计时);'));
  assert.ok(设置数据源码.includes("if (!世界在线) return;"), '未连上世界不得上传设置（否则 409 刷屏）');
  assert.ok(设置数据源码.includes("window.addEventListener('leonida:online', () => { 世界在线 = true; });"));
  assert.ok(设置数据源码.includes("window.addEventListener('leonida:offline', () => { 世界在线 = false; });"));
  assert.ok(设置数据源码.includes("window.addEventListener('leonida:settings-sync-stop', 停止设置同步);"));
  assert.ok(读('client/gameplay/世界客户端.ts').includes("window.dispatchEvent(new Event('leonida:online'));"), '会话建立要广播在线');
  const 账号源码 = 读('client/ui/账号界面.ts');
  assert.ok(账号源码.includes("window.dispatchEvent(new Event('leonida:settings-sync-stop'));"), '退出登录必须停掉设置轮询');
  assert.ok(账号源码.includes("window.dispatchEvent(new Event('leonida:settings-sync-start'));"), '重新进入游戏必须恢复设置轮询');
  assert.ok(账号源码.indexOf("leonida:settings-sync-stop") < 账号源码.indexOf('世界?.停止();'));
  assert.ok(!账号源码.includes("from './设置数据.js'"), '账号界面不得静态引入设置数据（会把 20 KB gzip 拉进首屏）');
});

test('会话失效_其余受保护入口在401时回收会话', () => {
  assert.ok(读('client/ui/设置数据.ts').includes('if (响应认证失效(响应.status)) 报告会话失效();'));
  assert.ok(读('client/gameplay/手机系统.ts').includes('if (响应认证失效(响应.status)) 报告会话失效();'));
  const 账号源码 = 读('client/ui/账号界面.ts');
  assert.ok(账号源码.includes('订阅会话失效(() => {'));
  assert.ok(账号源码.includes("if (!凭据.refreshToken && !凭据.refreshTokenId) {"), '无刷新令牌时先判令牌是否过期');
  assert.ok(账号源码.includes('if (令牌已过期(凭据.token)) { 清除登录凭据(); 显示入口(); return; }'));
});
