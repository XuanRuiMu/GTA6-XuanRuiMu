import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

class 假存储 {
  private readonly 数据 = new Map<string, string>();
  getItem(键: string): string | null { return this.数据.get(键) ?? null; }
  setItem(键: string, 值: string): void { this.数据.set(键, String(值)); }
  removeItem(键: string): void { this.数据.delete(键); }
}

Object.defineProperty(globalThis, 'localStorage', { value: new 假存储(), configurable: true, writable: true });
Object.defineProperty(globalThis, 'sessionStorage', { value: new 假存储(), configurable: true, writable: true });

const 补录 = await import('../../client/ui/生日补录.js');
const 项目根 = fileURLToPath(new URL('../../', import.meta.url));
const 读 = (路径: string): string => readFileSync(`${项目根}${路径}`, 'utf8');

test('资料生日缺失_sheng_ri为null或缺失视为需补录_有值不拦', () => {
  assert.equal(补录.资料生日缺失({ sheng_ri: null }), true);
  assert.equal(补录.资料生日缺失({}), true);
  assert.equal(补录.资料生日缺失({ sheng_ri: '' }), true);
  assert.equal(补录.资料生日缺失({ sheng_ri: '2000-01-01' }), false);
  assert.equal(补录.资料生日缺失(null), true);
});

test('补录提交结论_成功与已设置放行_其余失败', () => {
  assert.equal(补录.补录提交结论(200, null), '成功');
  assert.equal(补录.补录提交结论(409, 'AUTH_BIRTH_DATE_ALREADY_SET'), '已设置');
  assert.equal(补录.补录提交结论(400, 'AUTH_BIRTH_DATE_INVALID'), '失败');
  assert.equal(补录.补录提交结论(401, 'AUTHENTICATION_REQUIRED'), '失败');
  assert.equal(补录.补录提交结论(null, undefined), '失败');
});

test('补录校验文案_未成年与非法格式给文案_成年通过', () => {
  const 中 = 补录.补录校验文案('2015-01-01');
  const 坏 = 补录.补录校验文案('不是日期');
  const 好 = 补录.补录校验文案('2000-01-01');
  assert.equal(中, '需年满 18 周岁才能注册');
  assert.equal(坏, '请选择有效的出生日期');
  assert.equal(好, null);
});

test('补录面板_复用认证卡片模态规格_不可跳过', () => {
  const 源码 = 读('client/ui/生日补录.ts');
  assert.ok(源码.includes("'rz-模'"), '面板复用认证卡片模态层');
  assert.ok(源码.includes("窗.className = 'rz-窗 窄'"), '窗体沿用窄窗规格');
  assert.ok(源码.includes('rz-bu-birth'), '生日三段复用出生日期选择器前缀');
  assert.ok(!源码.includes('rz-bu-close'), '补录面板不许有关闭钮');
  assert.ok(/keydown[\s\S]*?Escape[\s\S]*?关闭浮层\(\)/.test(源码), 'ESC 只收日历浮层，不关面板');
  assert.ok(!/pointerdown[\s\S]*?关闭\(\)/.test(源码), '点遮罩不关面板');
  const 提交段 = 源码.slice(源码.indexOf('async function 提交'), 源码.indexOf('return {'));
  assert.ok(提交段.includes('补录校验文案(值)'), '提交前先走本地校验');
});

test('账号界面_登录成功先探生日_需补录则开面板不进游戏', () => {
  const 源码 = 读('client/ui/账号界面.ts');
  assert.ok(源码.includes('登录成功: () => { void 处理登录后(); }'), '登录成功改走生日探针分流');
  assert.ok(源码.includes('if (登录载荷生日缺失(最近登录载荷)) { 最近登录载荷 = null; 打开生日补录(\'登录\'); return; }'), '登录载荷即时判缺，需补录先开面板不放行');
  assert.ok(源码.includes('if (await 续期生日缺失()) { 打开生日补录(\'登录\'); return; }'), '续期探测需补录同样开面板');
  assert.ok(源码.includes('认证/生日'), '补录提交走 GTA6 反代 /api/认证/生日');
  assert.ok(源码.includes('认证/信息'), '生日探测走 /api/认证/信息');
  assert.ok(源码.includes("打开生日补录('游戏')"), '世界拒绝路径挂了补录监听');
  assert.ok(源码.includes('世界?.重连();'), '游戏内补录成功立即重试连接');
});

test('世界客户端_BIRTHDAY_REQUIRED不登出_可立即重连', () => {
  const 源码 = 读('client/gameplay/世界客户端.ts');
  const 段 = 源码.slice(源码.indexOf("if (message.type === 'error')"), 源码.indexOf("if (message.type === 'action:rejected')"));
  const 需补录位 = 段.indexOf("码 === 'BIRTHDAY_REQUIRED'");
  const 致命位 = 段.indexOf("码 === 'AUTH_FAILED'");
  assert.ok(需补录位 >= 0 && 致命位 > 需补录位, '需补录分支必须先于致命分支拦截');
  assert.ok(段.includes('this.生日补录提醒()'), '需补录走提醒而非登出');
  assert.ok(/生日补录提醒\(\)[\s\S]{0,400}已报生日补录 = true/.test(源码), '提醒去重，拒绝重连风暴不重复弹层');
  assert.ok(/welcome[\s\S]{0,600}已报生日补录 = false;/.test(源码), '会话建立后复位去重标志');
  assert.ok(源码.includes('重连(): void {'), '世界客户端暴露立即重连能力');
  assert.ok(/重连\(\): void \{[\s\S]{0,400}this\.连接\(\);/.test(源码), '重连最终落到连接');
});
