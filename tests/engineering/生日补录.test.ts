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

// ===== 回归：补录成功后的成功回调不许被关闭吞掉（U7 公网复验缺陷） =====

type 假监听 = { 类型: string; 回调: (事件?: unknown) => void };

class 假节点 {
  tagName: string;
  id = '';
  className = '';
  textContent = '';
  hidden = false;
  disabled = false;
  value = '';
  type = '';
  inputMode = '';
  autocomplete = '';
  placeholder = '';
  maxLength = 0;
  title = '';
  style: Record<string, unknown> = {};
  dataset: Record<string, string> = {};
  children: 假节点[] = [];
  parent: 假节点 | null = null;
  监听: 假监听[] = [];
  属性 = new Map<string, string>();
  constructor(标签: string) { this.tagName = 标签; }
  appendChild<T extends 假节点>(子: T): T { 子.parent = this; this.children.push(子); return 子; }
  append(...子们: 假节点[]) { for (const 子 of 子们) this.appendChild(子); }
  replaceChildren(...子们: 假节点[]) { for (const 子 of this.children) 子.parent = null; this.children = []; this.append(...子们); }
  setAttribute(键: string, 值: string) { this.属性.set(键, String(值)); }
  getAttribute(键: string): string | null { return this.属性.get(键) ?? null; }
  removeAttribute(键: string) { this.属性.delete(键); }
  toggleAttribute(键: string, 强制?: boolean) { const 有 = this.属性.has(键); const 目标 = 强制 === undefined ? !有 : 强制; if (目标) this.属性.set(键, ''); else this.属性.delete(键); }
  addEventListener(类型: string, 回调: (事件?: unknown) => void) { this.监听.push({ 类型, 回调 }); }
  removeEventListener(类型: string, 回调: (事件?: unknown) => void) { const 位 = this.监听.findIndex(项 => 项.类型 === 类型 && 项.回调 === 回调); if (位 >= 0) this.监听.splice(位, 1); }
  focus() {}
  select() {}
  scrollIntoView() {}
  close() {}
  closest(_选择器: string): 假节点 | null { return null; }
  类加 = (...名们: string[]) => { for (const 名 of 名们) if (!this.类集.has(名)) this.类集.add(名); this.同步类名(); };
  类删 = (...名们: string[]) => { for (const 名 of 名们) this.类集.delete(名); this.同步类名(); };
  类含 = (名: string) => this.类集.has(名);
  类翻 = (名: string, 强制?: boolean) => { const 目标 = 强制 === undefined ? !this.类集.has(名) : 强制; if (目标) this.类集.add(名); else this.类集.delete(名); this.同步类名(); return 目标; };
  get classList() {
    return {
      add: (...名们: string[]) => this.类加(...名们),
      remove: (...名们: string[]) => this.类删(...名们),
      contains: (名: string) => this.类含(名),
      toggle: (名: string, 强制?: boolean) => this.类翻(名, 强制),
    };
  }
  类集 = new Set<string>();
  同步类名() { this.className = [...this.类集].join(' '); }
  触发(类型: string, 事件?: unknown) { for (const 项 of [...this.监听]) if (项.类型 === 类型) 项.回调(事件); }
}

let 文档体: 假节点;
const 窗监听: 假监听[] = [];

function 装假环境() {
  文档体 = new 假节点('body');
  const 全找 = (节点: 假节点, id: string): 假节点 | null => {
    for (const 子 of 节点.children) { if (子.id === id) return 子; const 深 = 全找(子, id); if (深) return 深; }
    return null;
  };
  const 文档 = {
    body: 文档体,
    head: new 假节点('head'),
    readyState: 'complete',
    createElement: (标签: string) => new 假节点(标签),
    createElementNS: (_命名空间: string, 标签: string) => new 假节点(标签),
    getElementById: (id: string) => 全找(文档体, id),
    addEventListener() {},
    querySelector: () => null,
    querySelectorAll: () => [] as 假节点[],
    activeElement: null,
  };
  Object.defineProperty(globalThis, 'document', { value: 文档, configurable: true, writable: true });
  窗监听.length = 0;
  const 窗口 = {
    addEventListener(类型: string, 回调: (事件?: unknown) => void) { 窗监听.push({ 类型, 回调 }); },
    removeEventListener(类型: string, 回调: (事件?: unknown) => void) { const 位 = 窗监听.findIndex(项 => 项.类型 === 类型 && 项.回调 === 回调); if (位 >= 0) 窗监听.splice(位, 1); },
    dispatchEvent() { return true; },
    setTimeout: () => 0,
    clearTimeout: () => {},
  };
  Object.defineProperty(globalThis, 'window', { value: 窗口, configurable: true, writable: true });
}

function 卸假环境() {
  Reflect.deleteProperty(globalThis, 'document');
  Reflect.deleteProperty(globalThis, 'window');
}

function 找段(编号: string): 假节点 {
  return document.getElementById(编号) as unknown as 假节点;
}

async function 等到(判据: () => boolean, 说明: string, 上限毫秒 = 2000): Promise<void> {
  const 起点 = Date.now();
  while (Date.now() - 起点 < 上限毫秒) {
    await new Promise(完成 => setImmediate(完成));
    if (判据()) return;
  }
  assert.ok(false, `等待超时：${说明}`);
}

async function 填生日并提交(面板: ReturnType<typeof 补录.挂载生日补录>): Promise<void> {
  for (const [编号, 值] of [['rz-bu-birth-nian', '2000'], ['rz-bu-birth-yue', '01'], ['rz-bu-birth-ri', '01']] as const) {
    const 段节点 = 找段(编号);
    段节点.value = 值;
    段节点.触发('input');
  }
  assert.equal(面板取值(面板), '2000-01-01', '三段输入应合成 ISO 生日');
  找段('rz-bu-submit').触发('click');
}

function 面板取值(_面板: unknown): string {
  const 年 = 找段('rz-bu-birth-nian').value;
  const 月 = 找段('rz-bu-birth-yue').value;
  const 日 = 找段('rz-bu-birth-ri').value;
  return `${年.padStart(4, '0')}-${月.padStart(2, '0')}-${日.padStart(2, '0')}`;
}

test('回归_补录提交成功_成功回调恰调一次且面板关闭（登录期进游戏路径）', async () => {
  装假环境();
  try {
    const 调用: string[] = [];
    const 面板 = 补录.挂载生日补录({ async 提交(生日) { 调用.push(生日); return { 成功: true, 文案: '' }; } });
    const 回调们: number[] = [];
    面板.打开(() => { 回调们.push(1); });
    assert.equal(面板.已开(), true, '打开后面板应可见');
    await 填生日并提交(面板);
    await 等到(() => 回调们.length > 0, '成功回调应被调用');
    assert.equal(回调们.length, 1, '回调恰调一次（不许被关闭吞掉，也不许重复）');
    assert.deepEqual(调用, ['2000-01-01'], '提交载荷应为面板取值');
    assert.equal(面板.已开(), false, '成功后面板应关闭');
    await 等到(() => true, '让微任务排空');
    assert.equal(回调们.length, 1, '关闭后不得再补调回调');
  } finally { 卸假环境(); }
});

test('回归_重新打开换新回调_旧回调作废_只调当次', async () => {
  装假环境();
  try {
    const 面板 = 补录.挂载生日补录({ async 提交() { return { 成功: true, 文案: '' }; } });
    const 旧调: number[] = [];
    const 新调: number[] = [];
    面板.打开(() => { 旧调.push(1); });
    面板.打开(() => { 新调.push(1); });
    await 填生日并提交(面板);
    await 等到(() => 新调.length > 0, '当次回调应被调用');
    assert.equal(旧调.length, 0, '重新打开后旧回调必须作废');
    assert.equal(新调.length, 1);
  } finally { 卸假环境(); }
});

test('回归_提交失败_回调不调_面板仍开并显示错误', async () => {
  装假环境();
  try {
    const 面板 = 补录.挂载生日补录({ async 提交() { return { 成功: false, 文案: '生日无效' }; } });
    const 回调们: number[] = [];
    面板.打开(() => { 回调们.push(1); });
    await 填生日并提交(面板);
    await 等到(() => !找段('rz-bu-error').hidden, '失败应显示错误行');
    assert.equal(回调们.length, 0, '失败不得触发成功回调');
    assert.equal(面板.已开(), true, '失败后面板保持打开可改');
  } finally { 卸假环境(); }
});

test('回归_外部关闭不触发回调_再开再成功才触发', async () => {
  装假环境();
  try {
    const 面板 = 补录.挂载生日补录({ async 提交() { return { 成功: true, 文案: '' }; } });
    const 回调们: number[] = [];
    面板.打开(() => { 回调们.push(1); });
    面板.关闭();
    assert.equal(面板.已开(), false);
    await new Promise(完成 => setImmediate(完成));
    assert.equal(回调们.length, 0, '外部关闭不是成功，不得触发回调');
    面板.打开(() => { 回调们.push(1); });
    await 填生日并提交(面板);
    await 等到(() => 回调们.length === 1, '重新提交成功后回调恰调一次');
  } finally { 卸假环境(); }
});

test('回归_提交先取回调再关闭_顺序钉死（防回归回吞）', () => {
  const 源码 = 读('client/ui/生日补录.ts');
  const 提交段 = 源码.slice(源码.indexOf('async function 提交'), 源码.indexOf('return {'));
  assert.ok(/const 回调 = 成功回调;[\s\S]*?关闭\(\);[\s\S]*?回调\?\.\(\);/.test(提交段), '成功分支必须先捕获回调，再关闭，再调用局部回调');
});
