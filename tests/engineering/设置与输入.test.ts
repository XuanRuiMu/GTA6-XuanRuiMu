import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const 存储 = new Map<string, string>();
const 存储接口 = {
  getItem: (key: string) => 存储.get(key) ?? null,
  setItem: (key: string, value: string) => { 存储.set(key, value); },
  removeItem: (key: string) => { 存储.delete(key); },
  clear: () => 存储.clear()
};
Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: 存储接口 });
Object.defineProperty(globalThis, 'sessionStorage', { configurable: true, value: { getItem: () => null, setItem() {}, removeItem() {}, clear() {} } });
Object.defineProperty(globalThis, 'window', { configurable: true, value: { addEventListener() {}, removeEventListener() {}, dispatchEvent() {} } });
Object.defineProperty(globalThis, 'matchMedia', { configurable: true, value: () => ({ matches: false, addEventListener() {} }) });
Object.defineProperty(globalThis, 'navigator', { configurable: true, value: { hardwareConcurrency: 8, getGamepads: () => [] } });

const {
  设置标签定义, 版本号, 文字缩放档位, 文字缩放索引, 规范化文字缩放,
  创建点击节流, 解析账号名称, 计算应关闭面板, 应放行武器轮盘Tab, 应用文字缩放, 应用对比度
} = await import('../../client/ui/设置与引导.js');
const { 键位提示, 手柄提示, 触屏提示 } = await import('../../client/world/js/按键配置.js');
const { 取当前绑定, 按键显示名 } = await import('../../client/input/绑定.js');
const { 发现点提示文本 } = await import('../../client/ui/游戏HUD.js');
const 中文模块 = await import('../../client/locales/zh-CN.js');
const 英文模块 = await import('../../client/locales/en-US.js');
const 中文 = 中文模块.文本;
const 英文 = 英文模块.文本;
const 中文表: Record<string, string> = 中文;
const 英文表: Record<string, string> = 英文;
const 项目根 = fileURLToPath(new URL('../../', import.meta.url));

test('设置标签_九组齐全且顺序与翻译键正确', () => {
  assert.deepEqual(设置标签定义.map(定义 => 定义.编号), ['显示', '画面', '音量', '控制', '游戏', '无障碍', '账号', '反馈', '关于']);
  for (const 定义 of 设置标签定义) {
    assert.notEqual(中文表[定义.标题键], undefined, `缺少中文：${定义.标题键}`);
    assert.notEqual(英文表[定义.标题键], undefined, `缺少英文：${定义.标题键}`);
    assert.notEqual(中文表[定义.标题键], 定义.标题键);
    assert.notEqual(英文表[定义.标题键], 定义.标题键);
  }
  assert.equal(版本号, '0.1.0');
});

test('文字缩放_十档夹紧非法值并索引正确', () => {
  assert.equal(文字缩放档位.length, 10);
  assert.equal(文字缩放档位[0], 0.8);
  assert.equal(文字缩放档位[文字缩放档位.length - 1], 1.4);
  assert.equal(规范化文字缩放(0.1), 0.8);
  assert.equal(规范化文字缩放(99), 1.4);
  assert.equal(规范化文字缩放('1.2'), 1.2);
  assert.equal(规范化文字缩放(Number.NaN), 1);
  assert.equal(规范化文字缩放('坏值'), 1);
  assert.equal(文字缩放索引(0.8), 0);
  assert.equal(文字缩放索引(1.4), 9);
});

test('文字缩放与对比度_真实写入根变量和body类', () => {
  const 属性 = new Map<string, string>();
  const 类 = new Set<string>();
  Object.defineProperty(globalThis, 'document', {
    configurable: true,
    value: {
      documentElement: { style: { setProperty: (键: string, 值: string) => 属性.set(键, 值), fontSize: '' } },
      body: { classList: { toggle: (名: string, 开启: boolean) => { if (开启) 类.add(名); else 类.delete(名); } } },
      querySelectorAll: () => []
    }
  });
  应用文字缩放(1);
  assert.equal(属性.get('--ui-scale'), '1');
  assert.equal((document.documentElement.style as { fontSize: string }).fontSize, '16px');
  应用文字缩放(9);
  assert.equal(属性.get('--ui-scale'), '1.4');
  应用对比度(true);
  assert.ok(类.has('高对比度'));
  应用对比度(false);
  assert.ok(!类.has('高对比度'));
});

test('点击节流_三百毫秒内重复破坏操作被拒', () => {
  let 当前 = 0;
  const 可执行 = 创建点击节流(300, () => 当前);
  assert.equal(可执行(), true);
  当前 = 299;
  assert.equal(可执行(), false);
  当前 = 300;
  assert.equal(可执行(), true);
  当前 = 450;
  assert.equal(可执行(), false);
  当前 = 600;
  assert.equal(可执行(), true);
});

test('账号名称_从令牌载荷读取名称并在失败时回落', () => {
  const 载荷 = Buffer.from(JSON.stringify({ name: '露西亚', sub: 'user-1' }), 'utf8').toString('base64url');
  assert.equal(解析账号名称(`头部.${载荷}.签名`), '露西亚');
  const 仅编号 = Buffer.from(JSON.stringify({ name: '', sub: 'user-2' }), 'utf8').toString('base64url');
  assert.equal(解析账号名称(`头部.${仅编号}.签名`), 'user-2');
  assert.equal(解析账号名称('坏令牌'), '');
  assert.equal(解析账号名称(''), '');
  assert.equal(解析账号名称(`头部.${Buffer.from('{坏').toString('base64url')}.签名`), '');
});

test('面板关闭顺序_设置优先于手机地图暂停', () => {
  assert.equal(计算应关闭面板({}), null);
  assert.equal(计算应关闭面板({ 'settings-panel': true, 'phone-system': true }), 'settings-panel');
  assert.equal(计算应关闭面板({ 'phone-system': true, 'fullmap-modal': true }), 'phone-system');
  assert.equal(计算应关闭面板({ 'fullmap-modal': true, 'pause-panel': true }), 'fullmap-modal');
  assert.equal(计算应关闭面板({ 'weapon-wheel': true, 'pause-panel': true }), 'weapon-wheel');
  assert.equal(计算应关闭面板({ 'pause-panel': true }), 'pause-panel');
  assert.equal(计算应关闭面板({ 'death-screen': true }), 'death-screen');
  assert.equal(计算应关闭面板({ 'entry-screen': true }), null);
});

test('武器轮盘_只有轮盘在最上层时Tab交给游戏关闭', () => {
  assert.equal(应放行武器轮盘Tab({}), false);
  assert.equal(应放行武器轮盘Tab({ 'weapon-wheel': true }), true);
  assert.equal(应放行武器轮盘Tab({ 'weapon-wheel': true, 'pause-panel': true }), true);
  assert.equal(应放行武器轮盘Tab({ 'weapon-wheel': true, 'phone-system': true }), false);
  assert.equal(应放行武器轮盘Tab({ 'weapon-wheel': true, 'settings-panel': true }), false);
  assert.equal(应放行武器轮盘Tab({ 'weapon-wheel': true, 'tutorial-panel': true }), false);
  assert.equal(应放行武器轮盘Tab({ 'weapon-wheel': true, 'death-screen': true }), true);
});

test('输入提示表_覆盖要求动作且键位来自绑定表', () => {
  assert.deepEqual(键位提示.map(项 => 项.动作键), ['设置.视角', '设置.动作.前进', '设置.动作.后退', '设置.动作.左移', '设置.动作.右移', '设置.动作.跳跃', '设置.动作.潜行', '设置.动作.冲刺', '设置.动作.交互', '设置.动作.攻击', '设置.动作.武器轮盘', '设置.动作.背包', '设置.动作.手机', '设置.动作.地图', '设置.动作.暂停', '设置.动作.视角左转', '设置.动作.视角右转', '设置.动作.事件介入', '设置.动作.事件报警']);
  const 当前绑定 = 取当前绑定() as Record<string, string[]>;
  for (const 项 of 键位提示 as unknown as Array<{ 动作?: string; 键位: readonly string[] }>) {
    if (!项.动作 || 项.动作 === '视角') continue;
    assert.deepEqual([...项.键位], 当前绑定[项.动作].map(按键显示名), `提示表与绑定表不一致：${项.动作}`);
  }
  for (const 键 of ['设置.移动', '设置.视角', '设置.跳跃', '设置.交互', '设置.暂停']) assert.ok(手柄提示.some(项 => 项.动作键 === 键), `手柄缺少：${键}`);
  for (const 键 of ['设置.移动', '设置.视角', '设置.跳跃', '设置.潜行', '设置.快捷栏']) assert.ok(触屏提示.some(项 => 项.动作键 === 键), `触屏缺少：${键}`);
  for (const 表 of [键位提示, 手柄提示, 触屏提示]) {
    for (const 项 of 表) {
      assert.notEqual(中文表[项.动作键], undefined, `缺少中文：${项.动作键}`);
      assert.notEqual(英文表[项.动作键], undefined, `缺少英文：${项.动作键}`);
      assert.ok(项.键位.length > 0);
    }
  }
});

test('潜水发现点提示_两种语言的占位符都被替换', () => {
  存储.set('leonida.language', 'zh-CN');
  const 中文提示 = 发现点提示文本('spot-1', 12.6);
  assert.ok(中文提示.includes('spot-1'));
  assert.ok(中文提示.includes('13'));
  assert.ok(!中文提示.includes('{编号}'));
  assert.ok(!中文提示.includes('{距离}'));
  存储.set('leonida.language', 'en-US');
  const 英文提示 = 发现点提示文本('spot-1', 12.6);
  assert.ok(英文提示.includes('spot-1'));
  assert.ok(英文提示.includes('13'));
  assert.ok(!英文提示.includes('{id}'));
  assert.ok(!英文提示.includes('{distance}'));
  存储.delete('leonida.language');
});

test('设置与输入源码_触屏判定收紧且冻结与失焦清理齐全', () => {
  const 界面样式 = readFileSync(`${项目根}client/ui/app.css`, 'utf8');
  const 主样式 = readFileSync(`${项目根}client/styles/css/style.css`, 'utf8');
  const 设置样式 = readFileSync(`${项目根}client/ui/设置与引导.css`, 'utf8');
  const 设置源码 = readFileSync(`${项目根}client/ui/设置与引导.ts`, 'utf8');
  const 触屏源码 = readFileSync(`${项目根}client/world/js/触屏控制.js`, 'utf8');
  const 手柄源码 = readFileSync(`${项目根}client/world/js/手柄控制.js`, 'utf8');
  const 游戏HUD源码 = readFileSync(`${项目根}client/ui/游戏HUD.ts`, 'utf8');
  const 页面 = readFileSync(`${项目根}index.html`, 'utf8');
  assert.ok(!界面样式.includes('any-pointer'));
  assert.ok(界面样式.includes('pointer: coarse'));
  assert.ok(界面样式.includes('body.touch-enabled #touch-controls'));
  assert.ok(触屏源码.includes('leonida:input-freeze'));
  assert.ok(触屏源码.includes('pagehide'));
  assert.ok(触屏源码.includes('this.冻结'));
  assert.ok(触屏源码.includes('有打开面板'));
  assert.ok(手柄源码.includes('gamepadconnected'));
  assert.ok(手柄源码.includes('gamepaddisconnected'));
  assert.ok(手柄源码.includes('leonida:gamepad-state'));
  assert.ok(手柄源码.includes('leonida:input-freeze'));
  assert.ok(手柄源码.includes('leonida:pause-request'));
  assert.ok(手柄源码.includes('leonida:back-request'));
  assert.ok(手柄源码.includes('leonida:gamepad-interact'));
  assert.ok(手柄源码.includes('有打开面板'));
  assert.ok(手柄源码.includes('edge(2)'));
  assert.ok(手柄源码.includes('edge(9)'));
  assert.ok(游戏HUD源码.includes('leonida:gamepad-interact'));
  assert.ok(设置源码.includes("'tablist'"));
  assert.ok(设置源码.includes("'aria-selected'"));
  assert.ok(设置源码.includes('data-设置标签'));
  assert.ok(设置源码.includes('leonida:input-freeze'));
  assert.ok(设置源码.includes('leonida:back-request'));
  assert.ok(设置源码.includes('entry-screen'));
  assert.ok(设置源码.includes('death-screen'));
  assert.ok(设置源码.includes('MutationObserver'));
  assert.ok(设置源码.includes('#play-abort, #pause-logout, #settings-logout'));
  assert.ok(设置源码.includes('创建点击节流(300)'));
  assert.ok(主样式.includes('--ui-scale'));
  assert.ok(主样式.includes('zoom: var(--ui-scale'));
  assert.ok(主样式.includes('高对比度'));
  assert.ok(设置样式.includes(':focus-visible'));
  assert.ok(设置样式.includes('.settings-page[hidden]'));
  assert.ok(页面.includes('data-装饰播报'));
});

test('设置源码_所有取文本键在两种语言中都存在', () => {
  const 设置源码 = readFileSync(`${项目根}client/ui/设置与引导.ts`, 'utf8');
  const 按键源码 = readFileSync(`${项目根}client/world/js/按键配置.js`, 'utf8');
  const 键集 = new Set<string>();
  for (const 结果 of 设置源码.matchAll(/取文本\('([^']+)'\)/g)) 键集.add(结果[1]);
  for (const 结果 of 按键源码.matchAll(/动作键: '([^']+)'/g)) 键集.add(结果[1]);
  for (const 结果 of 设置源码.matchAll(/标题键: '([^']+)'/g)) 键集.add(结果[1]);
  assert.ok(键集.size >= 25);
  for (const 键 of 键集) {
    assert.notEqual(中文表[键], undefined, `缺少中文：${键}`);
    assert.notEqual(英文表[键], undefined, `缺少英文：${键}`);
    if (['设置.', '画质.', '引导.', '时间.'].some(前缀 => 键.startsWith(前缀))) assert.notEqual(中文表[键], 键, `中文未翻译：${键}`);
    assert.notEqual(英文表[键], 键, `英文未翻译：${键}`);
  }
});

test('设置面板_层级压住所有游戏内浮层与入口认证且低于闸门加载', () => {
  const 设置样式 = readFileSync(`${项目根}client/ui/设置与引导.css`, 'utf8');
  const HUD样式 = readFileSync(`${项目根}client/ui/实机HUD.css`, 'utf8');
  const 玩法样式 = readFileSync(`${项目根}client/ui/gameplay.css`, 'utf8');
  const 入口样式 = readFileSync(`${项目根}client/ui/入口.css`, 'utf8');
  const 认证样式 = readFileSync(`${项目根}client/ui/认证卡片.css`, 'utf8');
  const 飘字源码 = readFileSync(`${项目根}client/world/js/世界飘字.js`, 'utf8');
  const 储物源码 = readFileSync(`${项目根}client/world/js/载具储物.js`, 'utf8');
  const 取块 = (源: string, 选择器: string): string => {
    const 起点 = 源.indexOf(选择器);
    assert.ok(起点 >= 0, `找不到选择器：${选择器}`);
    const 终点 = 源.indexOf('}', 起点);
    return 源.slice(起点, 终点);
  };
  const 取层级 = (源: string, 选择器: string): number => {
    const 块 = 取块(源, 选择器);
    const 命中 = 块.match(/z-?index:\s*'?(\d+)/i);
    assert.notEqual(命中, null, `找不到层级：${选择器}`);
    return Number(命中![1]);
  };
  const 面板层 = 取层级(设置样式, '.settings-panel {');
  const 教程层 = 取层级(设置样式, '.tutorial-panel {');
  const 飘字层 = 取层级(飘字源码, 'zIndex');
  const 储物层 = Number(储物源码.match(/bottom: '27%'[^}]*?zIndex: '(\d+)'/)![1]);
  const 失败层 = 取层级(HUD样式, '.mission-failed {');
  const 死亡层 = 取层级(HUD样式, '.death-screen {');
  const 暂停层 = 取层级(HUD样式, '#pause-panel {');
  const 经济层 = 取层级(玩法样式, '.economy-panel {');
  const 入口层 = 取层级(入口样式, '#entry-screen {');
  const 认证层 = 取层级(认证样式, '#auth-screen {');
  assert.equal(面板层, 88);
  assert.equal(教程层, 66);
  for (const [名, 层] of [['世界飘字', 飘字层], ['载具储物', 储物层], ['任务失败', 失败层], ['死亡屏', 死亡层], ['暂停菜单', 暂停层], ['经济面板', 经济层]] as const) {
    assert.ok(面板层 > 层, `设置面板层级 ${面板层} 未压住${名} ${层}`);
  }
  assert.ok(面板层 > 入口层, `设置面板层级 ${面板层} 要压过入口屏 ${入口层}`);
  assert.ok(面板层 > 认证层, `设置面板层级 ${面板层} 要压过认证卡 ${认证层}`);
});

test('账号页签_改密码入口跳现有找回页且不新开页面', () => {
  const 设置源码 = readFileSync(`${项目根}client/ui/设置与引导.ts`, 'utf8');
  const 账号源码 = readFileSync(`${项目根}client/ui/账号界面.ts`, 'utf8');
  const 认证源码 = readFileSync(`${项目根}client/ui/认证卡片.ts`, 'utf8');
  assert.ok(设置源码.includes("按钮('settings-change-password', 取文本('设置.改密码'))"));
  assert.ok(设置源码.includes("window.dispatchEvent(new CustomEvent('leonida:auth-open', { detail: '找回' }))"));
  assert.ok(设置源码.includes('return [行, 改密码, 退出];'));
  assert.ok(账号源码.includes("addEventListener('leonida:auth-open'"));
  assert.ok(账号源码.includes("=== '找回' ? '找回' : '登录'"));
  assert.ok(认证源码.includes('打开(模式?: 认证模式, 来源?: 认证来源): void'), '打开必须带来源，关闭才能分流回游戏/回入口');
  assert.ok(认证源码.includes("打开(模式: 认证模式 = '登录', 来源: 认证来源 = '入口'): void"));
  assert.ok(认证源码.includes("if (模式 === '找回') 清空找回表单();"));
  assert.notEqual(中文表['设置.改密码'], undefined);
  assert.notEqual(英文表['设置.改密码'], undefined);
  assert.notEqual(中文表['设置.改密码'], '设置.改密码');
  assert.notEqual(英文表['设置.改密码'], '设置.改密码');
});

test('认证卡片_登录注册与找回各用各自源文件的阴影', () => {
  const 令牌 = readFileSync(`${项目根}client/ui/认证令牌.css`, 'utf8');
  const 卡片样式 = readFileSync(`${项目根}client/ui/认证卡片.css`, 'utf8');
  const 认证源码 = readFileSync(`${项目根}client/ui/认证卡片.ts`, 'utf8');
  assert.ok(令牌.includes('--认证-卡影-登录: 0 18px 48px rgba(0, 0, 0, 0.45), inset 0 1px 0 rgba(255, 255, 255, 0.06);'));
  assert.ok(令牌.includes('--认证-卡影-找回: 0 24px 48px rgba(2, 4, 14, 0.42), 0 6px 14px rgba(2, 4, 14, 0.34);'));
  assert.ok(卡片样式.includes('box-shadow: var(--认证-卡影-登录);'));
  assert.ok(卡片样式.includes(".rz-ka[data-认证模式='找回']"));
  assert.ok(卡片样式.includes('box-shadow: var(--认证-卡影-找回);'));
  assert.ok(!卡片样式.includes('var(--认证-卡影)'));
  assert.ok(认证源码.includes('卡.dataset.认证模式 = 模式;'));
  assert.ok(!令牌.includes('inset') || !/--认证-卡影-找回: [^;]*inset/.test(令牌));
});

test('改键捕获_面板按键守卫让路且捕获指针调用有保护', () => {
  const 设置源码 = readFileSync(`${项目根}client/ui/设置与引导.ts`, 'utf8').replace(/\r\n/g, '\n');
  const 输入界面源码 = readFileSync(`${项目根}client/ui/输入设置界面.ts`, 'utf8');
  const 鼠标源码 = readFileSync(`${项目根}client/input/设备/鼠标.js`, 'utf8');
  const 触屏源码 = readFileSync(`${项目根}client/world/js/触屏控制.js`, 'utf8');
  const 实机样式 = readFileSync(`${项目根}client/ui/实机HUD.css`, 'utf8');
  assert.ok(输入界面源码.includes('export function 是否正在捕获改键'));
  assert.ok(输入界面源码.includes("document.querySelector('.输入改键键.is-capturing') !== null"));
  assert.ok(设置源码.includes("import { 创建输入设置, 是否正在捕获改键 } from './输入设置界面.js';"));
  const 守卫位置 = 设置源码.indexOf('if (是否正在捕获改键()) return;');
  const 吞键位置 = 设置源码.indexOf('event.stopImmediatePropagation();\n  };');
  assert.ok(守卫位置 > 0 && 吞键位置 > 守卫位置);
  assert.ok(鼠标源码.includes('try { 画布.setPointerCapture(事件.pointerId); } catch {}'));
  assert.ok(触屏源码.includes('try { this.stick.setPointerCapture(event.pointerId); } catch {}'));
  assert.ok(触屏源码.includes('try { button.setPointerCapture(event.pointerId); } catch {}'));
  const 短屏段 = 实机样式.slice(实机样式.indexOf('@media (max-height: 500px)'));
  assert.ok(短屏段.includes('.touch-hint-stack { left: max(var(--edge), env(safe-area-inset-left)); transform: none; align-items: flex-start; max-width: 34vw; }'), '短屏提示栈移到左上角避开动作键组');
  assert.ok(!/\.touch-hint-stack \{ top: auto; bottom:/.test(短屏段), '短屏提示栈不再压在底部动作键组上');
});
