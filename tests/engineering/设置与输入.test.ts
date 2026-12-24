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
Object.defineProperty(globalThis, 'window', { configurable: true, value: { matchMedia: () => ({ matches: false, addEventListener() {} }), addEventListener() {}, removeEventListener() {}, dispatchEvent() {} } });
Object.defineProperty(globalThis, 'matchMedia', { configurable: true, value: () => ({ matches: false, addEventListener() {} }) });
Object.defineProperty(globalThis, 'navigator', { configurable: true, value: { hardwareConcurrency: 8, getGamepads: () => [] } });

const {
  设置标签定义, 版本号, 文字缩放档位, 文字缩放索引, 规范化文字缩放,
  创建点击节流, 解析账号名称, 计算应关闭面板, 应放行武器轮盘Tab, 应用文字缩放, 应用对比度,
  建关闭状态, 关闭设置面板, 播放面板进场, 播放面板退场, 播放页签进场, 归下拉接管,
  创建雷达视角下拉, 雷达视角编号
} = await import('../../client/ui/设置与引导.js');
const { 键位提示, 手柄提示, 触屏提示 } = await import('../../client/world/js/按键配置.js');
const { 取当前绑定, 按键显示名 } = await import('../../client/input/绑定.js');
const { 发现点提示文本, 读取雷达视角, 保存雷达视角 } = await import('../../client/ui/游戏HUD.js');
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
  assert.deepEqual(键位提示.map(项 => 项.动作键), ['设置.视角', '设置.动作.前进', '设置.动作.后退', '设置.动作.左移', '设置.动作.右移', '设置.动作.左转', '设置.动作.右转', '设置.动作.跳跃', '设置.动作.潜行', '设置.动作.冲刺', '设置.动作.交互', '设置.动作.攻击', '设置.动作.武器轮盘', '设置.动作.背包', '设置.动作.手机', '设置.动作.地图', '设置.动作.暂停', '设置.动作.事件介入', '设置.动作.事件报警']);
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
  const 实机样式 = readFileSync(`${项目根}client/ui/实机HUD.css`, 'utf8');
  const 设置样式 = readFileSync(`${项目根}client/ui/设置与引导.css`, 'utf8');
  const 设置源码 = readFileSync(`${项目根}client/ui/设置与引导.ts`, 'utf8');
  const 根源码 = readFileSync(`${项目根}client/ui/界面/界面根.vue`, 'utf8');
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
  assert.ok(根源码.includes('role="tablist"'));
  assert.ok(根源码.includes(':aria-selected='));
  assert.ok(设置源码.includes('data-设置标签'));
  assert.ok(设置源码.includes('leonida:input-freeze'));
  assert.ok(设置源码.includes('leonida:back-request'));
  assert.ok(设置源码.includes('entry-screen'));
  assert.ok(设置源码.includes('death-screen'));
  assert.ok(设置源码.includes('MutationObserver'));
  assert.ok(设置源码.includes('#play-abort, #pause-logout, #settings-logout'));
  assert.ok(设置源码.includes('创建点击节流(300)'));
  assert.ok(设置样式.includes('--ui-scale'));
  assert.ok(实机样式.includes('zoom: var(--ui-scale'));
  assert.ok(实机样式.includes('高对比度'));
  const 缩放起 = 实机样式.indexOf('#app .hud > *');
  assert.ok(缩放起 >= 0, '实机HUD.css 缺 #app 限定的 HUD 缩放规则');
  const 缩放块 = 实机样式.slice(缩放起, 实机样式.indexOf('}', 缩放起) + 1);
  assert.ok(!缩放块.includes('#app > *'), 'zoom 规则不得写 #app > *，会二次缩放面板');
  for (const 面板 of ['.settings-panel', '.pause-panel', '.economy-panel', '.inventory-panel', '.fullmap-modal', '.tutorial-panel', '.wardrobe-panel', '.achievement-panel', '.challenge-panel']) {
    assert.ok(!缩放块.includes(面板), `zoom 规则不得包含面板 ${面板}`);
  }
  const 对比起 = 实机样式.indexOf('body.高对比度 #app .hud');
  assert.ok(对比起 >= 0, '实机HUD.css 缺高对比度 #app 规则');
  const 对比块 = 实机样式.slice(对比起, 实机样式.indexOf('}', 对比起) + 1);
  assert.ok(对比块.includes('var(--外观-字-128)'), '高对比度阴影必须走 --外观-字-128');
  assert.ok(!对比块.includes('#000'), '高对比度阴影不得留 #000');
  assert.ok(设置样式.includes(':focus-visible'));
  assert.ok(设置样式.includes('.settings-page[hidden]'));
  assert.ok(页面.includes('data-装饰播报'));
});

test('设置源码_所有取文本键在两种语言中都存在', () => {
  const 文件们 = [
    'client/ui/设置与引导.ts',
    'client/ui/界面/设置/设置状态.ts',
    'client/ui/界面/界面根.vue',
    'client/ui/界面/设置/界面设置面板.vue',
    'client/ui/界面/设置/设置页-显示.vue',
    'client/ui/界面/设置/设置页-画面.vue',
    'client/ui/界面/设置/设置页-音量.vue',
    'client/ui/界面/设置/设置页-控制.vue',
    'client/ui/界面/设置/设置页-游戏.vue',
    'client/ui/界面/设置/设置页-无障碍.vue',
    'client/ui/界面/设置/设置页-账号.vue',
    'client/ui/界面/设置/设置页-反馈.vue',
    'client/ui/界面/设置/设置页-关于.vue',
    'client/ui/界面/设置/外观下拉.vue',
    'client/ui/界面/设置/雷达视角下拉.vue',
    'client/ui/界面/设置/键位设置面板.vue',
    'client/ui/界面/设置/输入设置面板.vue',
    'client/ui/界面/设置/意见反馈面板.vue',
    'client/ui/键位设置.ts',
    'client/ui/输入设置界面.ts',
    'client/ui/意见反馈.ts',
    'client/ui/主屏安装.ts'
  ];
  const 按键源码 = readFileSync(`${项目根}client/world/js/按键配置.js`, 'utf8');
  const 键集 = new Set<string>();
  for (const 文件 of 文件们) {
    const 源码 = readFileSync(`${项目根}${文件}`, 'utf8');
    for (const 结果 of 源码.matchAll(/取文本\('([^']+)'\)/g)) 键集.add(结果[1]);
    for (const 结果 of 源码.matchAll(/文本\('([^']+)'\)/g)) 键集.add(结果[1]);
    for (const 结果 of 源码.matchAll(/标题键: '([^']+)'/g)) 键集.add(结果[1]);
    for (const 结果 of 源码.matchAll(/(?<!:)data-说明="([^"]+)"/g)) 键集.add(结果[1]);
    for (const 结果 of 源码.matchAll(/(?<!:)data-说明标题="([^"]+)"/g)) 键集.add(结果[1]);
  }
  for (const 结果 of 按键源码.matchAll(/动作键: '([^']+)'/g)) 键集.add(结果[1]);
  assert.ok(键集.size >= 25);
  for (const 键 of 键集) {
    if (键.includes('${')) continue;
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
  const 账号页 = readFileSync(`${项目根}client/ui/界面/设置/设置页-账号.vue`, 'utf8');
  const 账号源码 = readFileSync(`${项目根}client/ui/账号界面.ts`, 'utf8');
  const 认证源码 = readFileSync(`${项目根}client/ui/认证卡片.ts`, 'utf8');
  assert.ok(账号页.includes('id="settings-change-password"') && 账号页.includes("文本('设置.改密码')"));
  assert.ok(账号页.includes("window.dispatchEvent(new CustomEvent('leonida:auth-open', { detail: '找回' }))"));
  assert.ok(账号页.includes('id="settings-logout"') && 账号页.includes("文本('设置.退出登录')"));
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

test('认证卡片_登录与找回共用母本阴影', () => {
  const 令牌 = readFileSync(`${项目根}client/ui/认证令牌.css`, 'utf8');
  const 卡片样式 = readFileSync(`${项目根}client/ui/认证卡片.css`, 'utf8');
  const 认证源码 = readFileSync(`${项目根}client/ui/认证卡片.ts`, 'utf8');
  assert.ok(令牌.includes('--认证-卡影-登录: 0 24px 48px rgba(2, 4, 14, 0.42), 0 6px 14px rgba(2, 4, 14, 0.34);'), '登录卡阴影按母本与找回共用');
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
  assert.ok(设置源码.includes("export { 创建输入设置 } from './输入设置界面.js';"));
  assert.ok(设置源码.includes("import { 是否正在捕获改键 } from './输入设置界面.js';"));
  const 守卫位置 = 设置源码.indexOf('if (是否正在捕获改键()) return;');
  const 吞键位置 = 设置源码.indexOf('event.stopImmediatePropagation();\n  };');
  assert.ok(守卫位置 > 0 && 吞键位置 > 守卫位置);
  assert.ok(鼠标源码.includes("try { 画布.setPointerCapture(事件.pointerId); } catch (错误) { 记录静默异常('输入', '指针捕获失败', 错误, { 频控: 300 }); }"), '指针捕获失败要受保护且记错误级计数');
  assert.ok(触屏源码.includes("try { this.stick.setPointerCapture(event.pointerId); } catch (错误) { 记录静默异常('输入', '指针捕获失败', 错误, { 频控: 300 }); }"), '摇杆指针捕获失败要记错误级计数');
  assert.ok(触屏源码.includes("try { button.setPointerCapture(event.pointerId); } catch (错误) { 记录静默异常('输入', '指针捕获失败', 错误, { 频控: 300 }); }"), '动作键指针捕获失败要记错误级计数');
  const 短屏段 = 实机样式.slice(实机样式.indexOf('@media (max-height: 500px)'));
  assert.ok(短屏段.includes('.touch-hint-stack { left: max(var(--edge), env(safe-area-inset-left)); transform: none; align-items: flex-start; max-width: 34vw; }'), '短屏提示栈移到左上角避开动作键组');
  assert.ok(!/\.touch-hint-stack \{ top: auto; bottom:/.test(短屏段), '短屏提示栈不再压在底部动作键组上');
});

test('自绘下拉_设置页相关文件的原生select多口径清零', () => {
  const 文件们 = ['client/ui/设置与引导.ts', 'client/ui/键位设置.ts', 'client/ui/输入设置界面.ts', 'client/ui/意见反馈.ts', 'client/ui/自绘下拉.ts'];
  for (const 文件 of 文件们) {
    const 源码 = readFileSync(`${项目根}${文件}`, 'utf8');
    assert.equal(/createElement\(\s*['"]select['"]\s*\)/.test(源码), false, `${文件} 仍有字面原生 select`);
    assert.equal(/createElement\(\s*['"]option['"]\s*\)/.test(源码), false, `${文件} 仍有原生 option`);
    assert.equal(/['"`]select['"`]/.test(源码), false, `${文件} 仍在造 select 节点`);
    assert.equal(/<select/i.test(源码), false, `${文件} 仍在拼 select 标签`);
    assert.equal(/new\s+Option\s*\(/.test(源码), false, `${文件} 仍在用 new Option`);
  }
});

const 造动画元素 = (): { 元素: Element; 记录: Array<{ 关键帧: Keyframe[]; 选项: KeyframeAnimationOptions }> } => {
  const 记录: Array<{ 关键帧: Keyframe[]; 选项: KeyframeAnimationOptions }> = [];
  const 元素 = {
    animate: (关键帧: Keyframe[], 选项: KeyframeAnimationOptions) => {
      记录.push({ 关键帧, 选项 });
      return { finished: Promise.resolve(), cancel: () => {} } as unknown as Animation;
    }
  } as unknown as Element;
  return { 元素, 记录 };
};

test('设置页动效_开合与页签由令牌驱动', () => {
  const 面板 = 造动画元素();
  assert.ok(播放面板进场(面板.元素), '面板进场要播动画');
  assert.equal(面板.记录.length, 1);
  assert.equal(面板.记录[0].选项.duration, 240);
  assert.equal(面板.记录[0].选项.easing, 'cubic-bezier(0.16, 1, 0.3, 1)');
  assert.ok(JSON.stringify(面板.记录[0].关键帧).includes('translate(-50%, -50%)'), '关键帧必须保留面板居中位移');
  const 退场 = 造动画元素();
  播放面板退场(退场.元素);
  assert.equal(退场.记录[0].选项.duration, 180);
  assert.equal(退场.记录[0].选项.easing, 'cubic-bezier(0.4, 0, 0.2, 1)');
  const 页签 = 造动画元素();
  播放页签进场(页签.元素);
  assert.equal(页签.记录[0].选项.duration, 200);
  assert.ok(JSON.stringify(页签.记录[0].关键帧).includes('translateY(8px)'));
});

test('应用内减少动效_轨道让开合与页签瞬切', () => {
  const 属性 = new Map<string, string>();
  Object.defineProperty(globalThis, 'document', {
    configurable: true,
    value: {
      documentElement: {
        clientWidth: 800,
        clientHeight: 600,
        getAttribute: (名: string) => 属性.get(名) ?? null,
        setAttribute: (名: string, 值: string) => { 属性.set(名, 值); },
        style: { setProperty: () => {} }
      },
      body: { appendChild: () => {}, classList: { toggle: () => {} } },
      querySelectorAll: () => []
    }
  });
  属性.set('data-reduce-motion', 'reduce');
  const 面板 = 造动画元素();
  assert.equal(播放面板进场(面板.元素), null, '应用内减少动效时面板进场不得播动画');
  assert.equal(播放页签进场(面板.元素), null, '应用内减少动效时页签进场不得播动画');
  assert.equal(面板.记录.length, 0);
  属性.delete('data-reduce-motion');
  assert.ok(播放面板进场(面板.元素), '撤掉应用内减少动效后必须恢复动效');
  assert.equal(面板.记录.length, 1);
});

test('设置关闭_退场动画期间重复关闭只记一次撤销栈', () => {
  const 状态 = 建关闭状态();
  let 记了几次 = 0;
  const 面板 = { classList: { contains: () => false, add: () => {} } } as unknown as HTMLElement;
  const 依赖 = {
    面板,
    记录撤销: () => { 记了几次 += 1; },
    派发地图关闭: () => {},
    播退场: () => {}
  };
  关闭设置面板(状态, 依赖);
  关闭设置面板(状态, 依赖);
  关闭设置面板(状态, 依赖);
  assert.equal(记了几次, 1, '退场动画未结束时反复关闭，撤销栈只能增加一条');
});

test('外观下拉_设置面板外观行走共用原语且写回入口已导出', () => {
  const 设置源码 = readFileSync(`${项目根}client/ui/设置与引导.ts`, 'utf8');
  const 显示页 = readFileSync(`${项目根}client/ui/界面/设置/设置页-显示.vue`, 'utf8');
  assert.ok(显示页.includes('外观下拉') && 显示页.includes('display-theme'), '设置面板必须有外观行');
  assert.ok(设置源码.includes('创建外观下拉('), '外观行必须走共用的自绘下拉原语');
  assert.ok(设置源码.includes('export function 创建外观下拉'), '外观下拉工厂必须导出');
  assert.ok(设置源码.includes('export function 写回外观模式'), '外观写回入口必须导出，行为断言在深浅主题.test.ts');
});

test('动效时长与曲线_只来自令牌不留字面量', () => {
  const 设置源码 = readFileSync(`${项目根}client/ui/设置与引导.ts`, 'utf8');
  const 下拉源码 = readFileSync(`${项目根}client/ui/自绘下拉.ts`, 'utf8');
  const 动效源码 = readFileSync(`${项目根}client/ui/动效偏好.ts`, 'utf8');
  const 设置样式 = readFileSync(`${项目根}client/ui/设置与引导.css`, 'utf8');
  assert.equal(/duration:\s*\d/.test(设置源码), false, '设置页动效时长不得写字面量');
  assert.equal(/duration:\s*\d/.test(下拉源码), false, '下拉动效时长不得写字面量');
  assert.equal(/easing:\s*'/.test(设置源码), false, '设置页动效曲线不得写字面量');
  assert.equal(/easing:\s*'/.test(下拉源码), false, '下拉动效曲线不得写字面量');
  assert.ok(动效源码.includes('动效时长令牌'));
  assert.ok(动效源码.includes('动效曲线令牌'));
  assert.equal(/cubic-bezier\(/.test(设置样式), false, '样式表里的曲线要走令牌变量');
  assert.equal(/transition:[^;]*\.\d+s/.test(设置样式), false, '样式表里的时长要走令牌变量');
  assert.ok(设置样式.includes('var(--动效-控件过渡)'));
});

test('自绘下拉_设置键位输入与认证区号共用同一原语', () => {
  const 设置源码 = readFileSync(`${项目根}client/ui/设置与引导.ts`, 'utf8');
  const 键位源码 = readFileSync(`${项目根}client/ui/键位设置.ts`, 'utf8');
  const 输入源码 = readFileSync(`${项目根}client/ui/输入设置界面.ts`, 'utf8');
  const 认证源码 = readFileSync(`${项目根}client/ui/认证卡片.ts`, 'utf8');
  const 原语源码 = readFileSync(`${项目根}client/ui/自绘下拉.ts`, 'utf8');
  assert.ok(设置源码.includes("from './自绘下拉.js'"));
  assert.ok(键位源码.includes("from './自绘下拉.js'"));
  assert.ok(输入源码.includes("from './自绘下拉.js'"));
  assert.ok(认证源码.includes("from './自绘下拉.js'"));
  assert.ok(认证源码.includes("皮肤: 'rz-区号'"), '认证区号浮层走同一原语的认证皮肤');
  assert.equal(认证源码.includes('定位浮层'), false, '认证卡片不得再自建浮层定位');
  assert.equal(认证源码.includes("'rz-country-pop'"), false, '认证卡片不得再自建区号浮层节点');
  assert.ok(原语源码.includes('export function 创建自绘下拉'));
  assert.ok(原语源码.includes('export function 计算浮层位置'));
});

test('设置页动效_开合与页签都走减动效双轨', () => {
  const 设置源码 = readFileSync(`${项目根}client/ui/设置与引导.ts`, 'utf8');
  const 设置样式 = readFileSync(`${项目根}client/ui/设置与引导.css`, 'utf8');
  const 动效源码 = readFileSync(`${项目根}client/ui/动效偏好.ts`, 'utf8');
  assert.ok(设置源码.includes('播放动效'));
  assert.ok(设置源码.includes('播放页签进场'));
  assert.ok(设置源码.includes('播放退场'));
  assert.ok(动效源码.includes('(prefers-reduced-motion: reduce)'));
  assert.ok(动效源码.includes("data-reduce-motion"));
  assert.ok(设置样式.includes('@media (prefers-reduced-motion: reduce)'));
  assert.ok(设置样式.includes("html[data-reduce-motion='reduce']"));
});

test('设置关闭_撤销栈只有一个记录点', () => {
  const 设置源码 = readFileSync(`${项目根}client/ui/设置与引导.ts`, 'utf8');
  const 次数 = 设置源码.split("记录撤销('settings-panel')").length - 1;
  assert.equal(次数, 1, '关闭设置只能有一个撤销栈记录点');
});

test('自绘下拉浮层_层级走认证令牌不新增裸数字', () => {
  const 设置样式 = readFileSync(`${项目根}client/ui/设置与引导.css`, 'utf8');
  const 令牌样式 = readFileSync(`${项目根}client/ui/认证令牌.css`, 'utf8');
  assert.ok(设置样式.includes('--浮层级: calc(var(--认证-浮层级) + 50)'), '浮层层级必须由认证浮层令牌推导');
  assert.ok(设置样式.includes('--浮遮罩层级: calc(var(--认证-浮层级) + 49)'), '遮罩层级必须由认证浮层令牌推导');
  assert.ok(设置样式.includes('z-index: var(--浮层级)'));
  assert.ok(设置样式.includes('z-index: var(--浮遮罩层级)'));
  assert.equal(/z-index:\s*2\d\d\d/.test(设置样式), false, '浮层层级不得留裸数字');
  const 认证层 = Number(令牌样式.match(/--认证-浮层级:\s*(\d+)/)![1]);
  assert.equal(认证层, 2050);
  assert.ok(认证层 + 50 > 88, '推导出的浮层层级必须压过设置面板 88');
});

test('设置按键守卫_方向键与退出键归自绘下拉先接管', () => {
  assert.equal(归下拉接管('ArrowDown', true, false), true, '焦点在组合框时 ArrowDown 必须放行给下拉展开');
  assert.equal(归下拉接管('ArrowUp', true, true), true);
  assert.equal(归下拉接管('Home', true, true), true);
  assert.equal(归下拉接管('End', true, true), true);
  assert.equal(归下拉接管('Enter', true, true), true);
  assert.equal(归下拉接管('Space', true, true), true);
  assert.equal(归下拉接管('Escape', true, true), true, '下拉展开时退出键先给下拉，不得反关整面板');
  assert.equal(归下拉接管('Escape', true, false), false, '下拉没展开时退出键仍然关面板');
  assert.equal(归下拉接管('Escape', false, true), false, '焦点不在下拉时退出键不归下拉');
  assert.equal(归下拉接管('ArrowDown', false, false), false, '焦点不在下拉时方向键仍由面板接管');
  assert.equal(归下拉接管('KeyA', true, true), false);
  assert.equal(归下拉接管('Tab', true, true), false, 'Tab 仍走面板与浏览器默认聚焦');
});

test('设置按键捕获层_先让自绘下拉再接管其余按键且关面板先收浮层', () => {
  const 设置源码 = readFileSync(`${项目根}client/ui/设置与引导.ts`, 'utf8').replace(/\r\n/g, '\n');
  const 让路 = 设置源码.indexOf('归下拉接管(event.code');
  const 判定 = 设置源码.indexOf('判定设置按键(可见, event.code)');
  assert.ok(让路 > 0, '捕获层必须调用归下拉接管');
  assert.ok(判定 > 让路, '让路判定必须先于吞键判定，否则方向键仍被吞');
  assert.ok(设置源码.includes('目标.closest(\'[role="combobox"]\')'), '组合框内焦点必须被识别');
  assert.ok(设置源码.includes('下拉接管事件(event.target)'), '展开的浮层内事件必须被识别');
  assert.ok(设置源码.includes('有展开下拉()'));
  const 关闭设置段 = 设置源码.slice(设置源码.indexOf('private 关闭设置(): void {'), 设置源码.indexOf('private 切换设置('));
  assert.ok(关闭设置段.includes('收起全部下拉();'), '关闭设置前必须先收起浮层，避免 body 上留孤儿');
  const 关闭最上层段 = 设置源码.slice(设置源码.indexOf('private 关闭最上层面板(): boolean {'));
  assert.ok(关闭最上层段.includes('if (收起全部下拉() > 0) return true;'), '退出键与返回键必须先收浮层再关面板');
});

test('动效令牌_开关过渡有定义且样式表引用的令牌全部有写入', async () => {
  const 动效 = await import('../../client/ui/动效偏好.js');
  assert.equal(动效.动效时长令牌.开关过渡, 180, '开关过渡令牌必须存在且为 180ms');
  const 属性 = new Map<string, string>();
  Object.defineProperty(globalThis, 'document', {
    configurable: true,
    value: { documentElement: { style: { setProperty: (键: string, 值: string) => { 属性.set(键, 值); } } } }
  });
  动效.应用动效令牌();
  assert.equal(属性.get('--动效-开关过渡'), '180ms');
  const 设置样式 = readFileSync(`${项目根}client/ui/设置与引导.css`, 'utf8');
  assert.ok(设置样式.includes('var(--动效-开关过渡)'), '开关过渡必须走令牌变量');
  const 引用 = new Set([...设置样式.matchAll(/var\((--动效-[\u4e00-\u9fa5A-Za-z0-9-]+)\)/g)].map(匹配 => 匹配[1]));
  assert.ok(引用.size >= 4);
  for (const 名 of 引用) assert.ok(属性.has(名), `样式表引用了未定义的动效令牌 ${名}`);
});

const 造轻节点 = (标签: string): any => {
  const 监听表 = new Map<string, Array<() => void>>();
  const 节: any = {
    tagName: 标签.toUpperCase(), id: '', className: '', type: '', value: '', textContent: '', hidden: false,
    children: [] as any[], parentNode: null as any, dataset: {} as Record<string, string>,
    attributes: new Map<string, string>(),
    style: { setProperty() {} },
    classList: { add() {}, remove() {}, toggle() {}, contains: () => false },
    append(...子们: any[]) { for (const 子 of 子们) { 子.parentNode = 节; 节.children.push(子); } },
    appendChild(子: any) { 节.append(子); return 子; },
    replaceChildren(...子们: any[]) { 节.children = []; 节.append(...子们); },
    remove() { const 父 = 节.parentNode; if (父) 父.children = 父.children.filter((项: any) => 项 !== 节); },
    setAttribute(名: string, 值: string) { 节.attributes.set(名, String(值)); if (名 === 'id') 节.id = String(值); },
    getAttribute(名: string) { return 节.attributes.get(名) ?? null; },
    removeAttribute(名: string) { 节.attributes.delete(名); },
    addEventListener(型: string, 手: () => void) { 监听表.set(型, [...(监听表.get(型) ?? []), 手]); },
    removeEventListener() {},
    触发(型: string) { for (const 手 of 监听表.get(型) ?? []) 手(); },
    focus() {},
    scrollIntoView() {},
    getBoundingClientRect: () => ({ top: 0, left: 0, bottom: 0, right: 0, width: 0, height: 0 }),
    animate: () => ({ finished: Promise.resolve(), cancel() {} })
  };
  return 节;
};

test('雷达视角下拉_稳定id挂在触发器上且三档写回并派发显示设置', () => {
  const 假体 = {
    body: 造轻节点('body'),
    createElement: (标签: string) => 造轻节点(标签),
    querySelectorAll: () => [],
    addEventListener() {},
    removeEventListener() {},
    documentElement: Object.assign(造轻节点('html'), { clientWidth: 800, clientHeight: 600 })
  };
  Object.defineProperty(globalThis, 'document', { configurable: true, value: 假体 });
  const 派发记录: string[] = [];
  Object.defineProperty(globalThis, 'window', {
    configurable: true,
    value: {
      matchMedia: () => ({ matches: false, addEventListener() {} }),
      addEventListener() {},
      removeEventListener() {},
      dispatchEvent: (事件: { type: string }) => { 派发记录.push(事件.type); return true; }
    }
  });
  保存雷达视角('3D');
  const 控件 = 创建雷达视角下拉();
  assert.equal(雷达视角编号, 'settings-radar-view');
  assert.equal(控件.触发器.id, 'settings-radar-view', '雷达视角控件的触发器必须带稳定 id，外部定位与跨单元测试靠它');
  assert.equal(控件.触发器.getAttribute('role'), 'combobox');
  assert.equal(控件.触发器.getAttribute('aria-controls'), 'settings-radar-view-列表');
  控件.展开();
  const 浮层 = 假体.body.children.find((节: any) => 节.id === 'settings-radar-view-浮层');
  assert.ok(浮层, '展开后浮层必须挂到 body');
  const 列表 = 浮层.children.find((节: any) => 节.id === 'settings-radar-view-列表');
  const 选项们 = 列表.children;
  assert.deepEqual(选项们.map((节: any) => 节.id), ['settings-radar-view-选项-0', 'settings-radar-view-选项-1', 'settings-radar-view-选项-2']);
  assert.deepEqual(选项们.map((节: any) => 节.getAttribute('aria-selected')), ['true', 'false', 'false'], '默认选中 3D');
  选项们[2].触发('click');
  assert.equal(localStorage.getItem('leonida.radarView'), '罗盘', '选罗盘必须写回持久化');
  assert.equal(读取雷达视角(), '罗盘');
  assert.deepEqual(派发记录, ['leonida:display-settings'], '选完必须派发显示设置');
  assert.equal(控件.已展开(), false);
  控件.销毁();
  保存雷达视角('3D');
});

const 设置数据 = await import('../../client/ui/设置数据.js');
const 画质模块2 = await import('../../client/ui/画质设置.js');
const 画质模块3 = 画质模块2;
const { 辅助项清单 } = await import('../../shared/domain/驾驶辅助.js');

test('设置分区_九页各有图标且说明键中英齐全', () => {
  assert.equal(设置标签定义.length, 9);
  for (const 定义 of 设置标签定义) {
    assert.ok('图标' in 定义 && String(定义.图标).startsWith('#i-'), `${定义.编号} 缺页签图标`);
    const 说明键 = `设置.说明.${定义.编号}`;
    assert.notEqual(中文表[说明键], undefined, `缺少中文页说明：${说明键}`);
    assert.notEqual(英文表[说明键], undefined, `缺少英文页说明：${说明键}`);
    assert.notEqual(中文表[说明键], 说明键);
  }
  assert.notEqual(中文表['设置.说明'], undefined);
  assert.notEqual(中文表['设置.恢复默认'], undefined);
  assert.notEqual(英文表['设置.恢复默认'], undefined);
});

test('设置说明区_每页都有右栏说明与恢复默认且随行切换', () => {
  const 设置源码 = readFileSync(`${项目根}client/ui/设置与引导.ts`, 'utf8');
  const 根源码 = readFileSync(`${项目根}client/ui/界面/界面根.vue`, 'utf8');
  const 设置样式 = readFileSync(`${项目根}client/ui/设置与引导.css`, 'utf8');
  assert.ok(根源码.includes('id="settings-detail"'), '必须有右栏说明区');
  assert.ok(根源码.includes('aria-live="polite"'), '说明区必须可被读屏播报');
  assert.ok(设置源码.includes('this.说明追踪'), '说明区必须随焦点/悬停切换');
  assert.ok(设置源码.includes('data-说明'), '行必须挂说明键');
  assert.ok(根源码.includes('id="settings-restore"'), '每页必须有恢复默认按钮');
  assert.ok(设置源码.includes('恢复页面默认(this.当前标签)'), '恢复默认必须写设置数据默认值');
  assert.ok(设置样式.includes('.settings-body'), '面板必须两列');
  assert.ok(设置样式.includes('grid-template-columns: minmax(0, 1fr) 296px'), '右栏宽度必须固定');
  assert.ok(设置样式.includes('.settings-detail'), '说明栏样式缺失');
  assert.ok(设置样式.includes('@media (max-width: 900px)'), '窄屏必须降为单列');
  const 外观页 = readFileSync(`${项目根}client/ui/界面/设置/外观下拉.vue`, 'utf8');
  assert.ok(外观页.includes('data-说明="设置.外观.说明"'), '外观行必须挂说明键');
  const 说明键集 = new Set<string>();
  const 说明文件们 = [
    'client/ui/界面/界面根.vue',
    'client/ui/界面/设置/设置页-显示.vue',
    'client/ui/界面/设置/设置页-画面.vue',
    'client/ui/界面/设置/设置页-音量.vue',
    'client/ui/界面/设置/设置页-控制.vue',
    'client/ui/界面/设置/设置页-游戏.vue',
    'client/ui/界面/设置/设置页-无障碍.vue',
    'client/ui/界面/设置/设置页-账号.vue',
    'client/ui/界面/设置/设置页-反馈.vue',
    'client/ui/界面/设置/设置页-关于.vue',
    'client/ui/界面/设置/输入设置面板.vue',
    'client/ui/界面/设置/键位设置面板.vue',
    'client/ui/界面/设置/外观下拉.vue',
    'client/ui/界面/设置/雷达视角下拉.vue'
  ];
  for (const 文件 of 说明文件们) {
    const 源码 = readFileSync(`${项目根}${文件}`, 'utf8');
    for (const 结果 of 源码.matchAll(/(?<!:)data-说明="([^"]+)"/g)) 说明键集.add(结果[1]);
  }
  assert.ok(说明键集.size >= 20, `说明键太少：${说明键集.size}`);
  for (const 键 of 说明键集) {
    if (键.includes('${')) continue;
    assert.notEqual(中文表[键], undefined, `缺少中文说明：${键}`);
    assert.notEqual(英文表[键], undefined, `缺少英文说明：${键}`);
  }
});
test('恢复默认_按页写回设置数据默认值', () => {
  存储.clear();
  存储.set('leonida.brightness', '90');
  存储.set('leonida.navigation', '小地图常驻');
  存储.set('leonida.uiScale', '1.4');
  存储.set('leonida.subtitle', JSON.stringify({ 时机: '全部', 大小: '大' }));
  存储.set('leonida.notification', JSON.stringify({ 帮助文本: false, 滚动播报: false, 弹出提示: false }));
  const 写入 = 设置数据.恢复页面默认('显示');
  assert.ok(写入.includes('leonida.brightness'));
  assert.ok(写入.includes('leonida.navigation'));
  assert.ok(写入.includes('leonida.subtitle'));
  assert.ok(写入.includes('leonida.notification'));
  assert.equal(设置数据.读取亮度(), 设置数据.亮度范围.默认);
  assert.equal(设置数据.读取导航体验(), 设置数据.导航体验默认);
  assert.equal(设置数据.读取文字缩放(), 1);
  const 字幕 = 设置数据.读取字幕设置();
  assert.equal(字幕.时机, 设置数据.字幕默认设置.时机);
  assert.equal(字幕.背景, 设置数据.字幕默认设置.背景);
  assert.deepEqual({ ...设置数据.读取通知偏好() }, { ...设置数据.通知项默认 });
  assert.equal(设置数据.恢复页面默认('不存在').length, 0);
});

test('无障碍_六项开关默认值与写回', () => {
  assert.equal(设置数据.无障碍项清单.length, 6);
  assert.deepEqual([...设置数据.无障碍项清单], ['低难度战斗', '减少车损', '简化小游戏', '自动驾驶', '焦点提示', '长按辅助']);
  for (const 项 of 设置数据.无障碍项清单) {
    assert.notEqual(中文表[`设置.无障碍.${项}`], undefined, `缺少中文：${项}`);
    assert.notEqual(英文表[`设置.无障碍.${项}`], undefined, `缺少英文：${项}`);
    assert.notEqual(中文表[`设置.无障碍.${项}.说明`], undefined, `缺少中文说明：${项}`);
    assert.notEqual(英文表[`设置.无障碍.${项}.说明`], undefined, `缺少英文说明：${项}`);
  }
  存储.clear();
  assert.equal(设置数据.读取无障碍项('低难度战斗'), 设置数据.无障碍默认.低难度战斗);
  assert.equal(设置数据.读取无障碍项('焦点提示'), true, '焦点提示默认开启');
  设置数据.保存无障碍项('低难度战斗', true);
  assert.equal(存储.get('leonida.a11y.easyCombat'), '1');
  assert.equal(设置数据.读取无障碍项('低难度战斗'), true);
  设置数据.保存无障碍项('低难度战斗', false);
  assert.equal(设置数据.读取无障碍项('低难度战斗'), false);
  设置数据.恢复页面默认('无障碍');
  assert.equal(设置数据.读取无障碍项('低难度战斗'), 设置数据.无障碍默认.低难度战斗);
  assert.equal(存储.get('leonida.a11y.focusHint'), '1');
  const 无障碍页 = readFileSync(`${项目根}client/ui/界面/设置/设置页-无障碍.vue`, 'utf8');
  assert.ok(无障碍页.includes('无障碍项清单'), '无障碍页必须遍历六项清单');
  assert.ok(无障碍页.includes('settings-a11y-'), '六项开关必须有稳定 id');
});

test('通知_三类开关写回通知偏好并派发', () => {
  assert.equal(设置数据.通知项清单.length, 3);
  assert.deepEqual([...设置数据.通知项清单], ['帮助文本', '滚动播报', '弹出提示']);
  存储.clear();
  assert.deepEqual({ ...设置数据.读取通知偏好() }, { ...设置数据.通知项默认 });
  const 派发: string[] = [];
  Object.defineProperty(globalThis, 'window', {
    configurable: true,
    value: {
      matchMedia: () => ({ matches: false, addEventListener() {} }),
      addEventListener() {},
      removeEventListener() {},
      dispatchEvent: (事件: { type: string }) => { 派发.push(事件.type); return true; }
    }
  });
  设置数据.保存通知偏好({ 滚动播报: false });
  assert.equal(设置数据.读取通知偏好().滚动播报, false);
  assert.equal(设置数据.读取通知偏好().帮助文本, true, '只改一项不得连带改写其它项');
  assert.ok(派发.includes('leonida:notification-settings'));
  const 存储值 = JSON.parse(存储.get('leonida.notification') || '{}');
  assert.equal(存储值.滚动播报, false);
  const 显示页 = readFileSync(`${项目根}client/ui/界面/设置/设置页-显示.vue`, 'utf8');
  assert.ok(显示页.includes('通知项清单'), '通知必须遍历三类通道');
  assert.ok(显示页.includes('settings-notify-'), '通知开关必须有稳定 id');
});

test('导航体验_三选一规范化并写 body 数据属性', () => {
  assert.deepEqual([...设置数据.导航体验列表], ['小地图动态', '小地图罗盘动态', '小地图常驻']);
  assert.equal(设置数据.导航体验默认, '小地图动态');
  assert.equal(设置数据.规范化导航体验('乱写'), 设置数据.导航体验默认);
  存储.clear();
  assert.equal(设置数据.读取导航体验(), 设置数据.导航体验默认);
  const 数据 = new Map<string, string>();
  Object.defineProperty(globalThis, 'document', {
    configurable: true,
    value: { body: { dataset: {} as Record<string, string>, classList: { toggle() {} } }, documentElement: { style: { setProperty: (键: string, 值: string) => 数据.set(键, 值) }, setAttribute() {}, removeAttribute() {} }, querySelectorAll: () => [] }
  });
  const 返回 = 设置数据.保存导航体验('小地图常驻');
  assert.equal(返回, '小地图常驻');
  assert.equal(存储.get('leonida.navigation'), '小地图常驻');
  assert.equal((document.body.dataset as Record<string, string>).导航体验, '小地图常驻');
  const 样式 = readFileSync(`${项目根}client/ui/设置与引导.css`, 'utf8');
  assert.ok(样式.includes("body[data-导航体验='小地图动态'] .compass-strip"), '导航体验必须真的作用到指南针');
  assert.notEqual(中文表['设置.导航.小地图罗盘动态'], undefined);
  assert.notEqual(英文表['设置.导航.小地图常驻'], undefined);
});

test('亮度_夹紧取值并映射为不只是装饰的系数', () => {
  assert.equal(设置数据.规范化亮度(-20), 0);
  assert.equal(设置数据.规范化亮度(300), 100);
  assert.equal(设置数据.规范化亮度('坏值'), 设置数据.亮度范围.默认);
  assert.equal(设置数据.亮度系数(设置数据.亮度中性), 1, '中性亮度必须等于原亮度，不能改动既有画面');
  assert.ok(设置数据.亮度系数(0) < 1);
  assert.ok(设置数据.亮度系数(100) > 1);
  存储.clear();
  const 属性 = new Map<string, string>();
  const 属性表 = new Map<string, string>();
  Object.defineProperty(globalThis, 'document', {
    configurable: true,
    value: {
      body: { dataset: {}, classList: { toggle() {} } },
      documentElement: {
        style: { setProperty: (键: string, 值: string) => 属性.set(键, 值) },
        setAttribute: (键: string, 值: string) => 属性表.set(键, 值),
        removeAttribute: (键: string) => 属性表.delete(键)
      },
      querySelectorAll: () => []
    }
  });
  设置数据.保存亮度(20);
  assert.equal(存储.get('leonida.brightness'), '20');
  assert.equal(属性.get('--亮度-值'), String(设置数据.亮度系数(20)));
  assert.equal(属性表.get('data-亮度'), '20');
  设置数据.保存亮度(设置数据.亮度中性);
  assert.equal(属性表.has('data-亮度'), false, '中性亮度必须撤掉滤镜，保持画面基线');
  const 设置样式源码 = readFileSync(`${项目根}client/ui/设置与引导.css`, 'utf8');
  assert.ok(设置样式源码.includes('html[data-亮度]'), '亮度必须真的落到根元素滤镜');
  assert.ok(设置样式源码.includes('--亮度-值'));
});

test('运动模糊_面板提交八项齐全且不被档位预设回填', () => {
  画质模块2.应用画质输入({
    档位: 'high',
    帧率: 0,
    开关: { 阴影: true, 反射: true, 环境光遮蔽: true, 泛光: true, 云: true, 粒子: true, 植被: true, 运动模糊: false },
    自适应: false,
    缩放比例: 1
  });
  assert.equal(画质模块2.画质输入().偏好开关.运动模糊, false, '面板关掉运动模糊后必须落到偏好');
  assert.equal(存储.get('leonida.motion-blur'), '0');
  const 偏好 = 画质模块2.画质输入();
  assert.equal(偏好.档位, 偏好.偏好档位);
  画质模块2.应用画质输入({
    档位: 偏好.偏好档位,
    帧率: 60,
    开关: {
      阴影: 偏好.偏好开关.阴影,
      反射: 偏好.偏好开关.反射,
      环境光遮蔽: 偏好.偏好开关.环境光遮蔽,
      泛光: 偏好.偏好开关.泛光,
      云: 偏好.偏好开关.云,
      粒子: 偏好.偏好开关.粒子,
      植被: 偏好.偏好开关.植被,
      运动模糊: 偏好.偏好开关.运动模糊
    },
    自适应: 偏好.自适应,
    缩放比例: 偏好.缩放比例
  });
  assert.equal(画质模块2.画质输入().偏好开关.运动模糊, false, '只改帧率不得把用户的运动模糊翻回来');
  assert.equal(存储.get('leonida.motion-blur'), '0');
  const 画面源码 = readFileSync(`${项目根}client/ui/界面/设置/设置页-画面.vue`, 'utf8');
  const 提交段 = 画面源码.slice(画面源码.indexOf('function 提交画质'), 画面源码.indexOf('function 切换档位'));
  assert.ok(提交段.includes("运动模糊: 读开关('运动模糊')"), 'F209：面板提交必须带上运动模糊');
  const 开关段 = 画面源码.slice(画面源码.indexOf('const 画质开关项'), 画面源码.indexOf('function 读开关'));
  for (const 键 of ['阴影', '反射', '环境光遮蔽', '泛光', '云', '粒子', '植被', '运动模糊']) assert.ok(开关段.includes(`'${键}'`), `画面开关缺 ${键}`);
  assert.ok(画面源码.includes("['settings-motion-blur', '画质.运动模糊', '运动模糊']"), '运动模糊行必须存在');
  assert.notEqual(中文表['画质.运动模糊'], undefined);
  assert.notEqual(英文表['画质.运动模糊'], undefined);
});

test('一键档位_取下拉显示的有效档位并回刷控件', () => {
  画质模块3.应用画质档位('high');
  画质模块3.应用画质细项({ 自适应: true });
  assert.equal(画质模块3.画质输入().偏好档位, 'high');
  assert.equal(画质模块3.应用运行期档位('low'), true);
  assert.equal(画质模块3.画质输入().档位, 'low', '有效档位必须跟随运行期降档');
  assert.equal(画质模块3.画质输入().偏好档位, 'high', '偏好档位不受运行期降档影响');
  画质模块3.应用画质档位(画质模块3.画质输入().档位);
  assert.equal(画质模块3.画质输入().偏好档位, 'low', '一键必须套用下拉显示的那一档');
  assert.equal(画质模块3.画质输入().档位, 'low');
  const 设置源码 = readFileSync(`${项目根}client/ui/设置与引导.ts`, 'utf8');
  const 画面源码 = readFileSync(`${项目根}client/ui/界面/设置/设置页-画面.vue`, 'utf8');
  const 一键段 = 画面源码.slice(画面源码.indexOf('function 一键'), 画面源码.indexOf('function 采纳建议'));
  assert.ok(一键段.includes('应用画质档位(画质输入().档位)'), 'F210：一键要取有效档位，不能取偏好档位');
  assert.ok(一键段.includes('同步画质控件()'), 'F210：一键后必须刷新下拉与勾选');
  assert.ok(设置源码.includes('订阅画质变更'), 'F210：面板常开时运行期降档必须刷新显示');
});

test('驾驶辅助_七项设置行齐全', () => {
  assert.equal(辅助项清单.length, 7);
  const 设置源码 = readFileSync(`${项目根}client/ui/设置与引导.ts`, 'utf8');
  const 游戏页 = readFileSync(`${项目根}client/ui/界面/设置/设置页-游戏.vue`, 'utf8');
  assert.ok(设置源码.includes('for (const 项 of 辅助项清单)'), '驾驶辅助必须遍历七项');
  assert.ok(游戏页.includes('settings-assist-'), '驾驶辅助开关必须有稳定 id');
  assert.ok(游戏页.includes('设置.驾驶辅助.标题'), '驾驶辅助必须有分组标题');
});
