import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const 项目根 = fileURLToPath(new URL('../../', import.meta.url));
const 读 = (相对: string): string => readFileSync(`${项目根}${相对}`, 'utf8').replace(/\r\n/g, '\n');
const 有 = (相对: string): boolean => existsSync(`${项目根}${相对}`);

const 控件文件 = [
  '动效配方.ts',
  '控件.css',
  '控件开关.vue',
  '控件滑杆.vue',
  '控件下拉.vue',
  '控件切换组.vue',
  'use文本.ts',
  'useLeonida.ts',
  'use减少动效.ts'
];

const 重控件 = ['控件开关.vue', '控件滑杆.vue', '控件下拉.vue', '控件切换组.vue'];

type 规则 = { 选择器们: string[]; 体: string };

function 规则表(样式: string): 规则[] {
  const 净 = 样式.replace(/\/\*[\s\S]*?\*\//g, '');
  const 结果: 规则[] = [];
  for (const 匹 of 净.matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
    const 选择器们 = 匹[1].split(',').map(项 => 项.trim()).filter(Boolean);
    if (选择器们.length === 0 || 选择器们.some(项 => 项.startsWith('@'))) continue;
    结果.push({ 选择器们, 体: 匹[2] });
  }
  return 结果;
}

function 取规则(样式: string, 选择器: string): 规则 {
  const 命中 = 规则表(样式).find(项 => 项.选择器们.includes(选择器));
  assert.ok(命中, `控件.css 缺少规则 ${选择器}`);
  return 命中!;
}

function 解析最小高度(体: string, 令牌: Map<string, string>): number | null {
  const 匹 = /min-height:\s*([^;]+);/.exec(体);
  if (!匹) return null;
  let 值 = 匹[1].trim();
  const 变量 = /^var\((--[^,)]+)\)$/.exec(值);
  if (变量) 值 = 令牌.get(变量[1]) ?? '';
  const 像素 = /^([\d.]+)px$/.exec(值);
  return 像素 ? Number(像素[1]) : null;
}

function 读令牌(样式: string): Map<string, string> {
  const 表 = new Map<string, string>();
  for (const 匹 of 样式.matchAll(/(--[^:\s]+):\s*([^;]+);/g)) 表.set(匹[1], 匹[2].trim());
  return 表;
}

test('控件层_文件布局齐全且与设计§5.1一致', () => {
  for (const 文件 of 控件文件) assert.equal(有(`client/ui/控件/${文件}`), true, `缺少 client/ui/控件/${文件}`);
  assert.equal(控件文件.filter(项 => 项.endsWith('.vue')).length, 4);
});

test('控件层_动效配方常量与AnimateUI实测值一致', async () => {
  const 配方 = await import('../../client/ui/控件/动效配方.js');
  assert.deepEqual(配方.缓动.标准, [0.25, 0.1, 0.25, 1]);
  assert.deepEqual(配方.缓动.柔和, [0.215, 0.61, 0.355, 1]);
  assert.deepEqual(配方.缓动.出场, [0.23, 1, 0.32, 1]);
  assert.deepEqual(配方.缓动.离场, [0, 0, 0.58, 1]);
  assert.deepEqual(配方.缓动.入场, [0.25, 0.1, 0.35, 1]);
  assert.deepEqual(配方.缓动.填充, [0.4, 0, 0.2, 1]);
  assert.deepEqual({ stiffness: 配方.弹簧.选中.stiffness, damping: 配方.弹簧.选中.damping }, { stiffness: 300, damping: 30 });
  assert.deepEqual({ stiffness: 配方.弹簧.滑动.stiffness, damping: 配方.弹簧.滑动.damping, restDelta: 配方.弹簧.滑动.restDelta }, { stiffness: 300, damping: 35, restDelta: 0.01 });
  assert.deepEqual({ stiffness: 配方.弹簧.高度.stiffness, damping: 配方.弹簧.高度.damping, bounce: 配方.弹簧.高度.bounce, restDelta: 配方.弹簧.高度.restDelta }, { stiffness: 300, damping: 30, bounce: 0, restDelta: 0.01 });
  assert.deepEqual({ stiffness: 配方.弹簧.滑块.stiffness, damping: 配方.弹簧.滑块.damping }, { stiffness: 300, damping: 25 });
  assert.deepEqual({ stiffness: 配方.弹簧.滑杆.stiffness, damping: 配方.弹簧.滑杆.damping }, { stiffness: 400, damping: 32 });
  assert.deepEqual({ stiffness: 配方.弹簧.按压.stiffness, damping: 配方.弹簧.按压.damping, restSpeed: 配方.弹簧.按压.restSpeed }, { stiffness: 550, damping: 30, restSpeed: 10 });
  assert.deepEqual({ stiffness: 配方.弹簧.弹窗.stiffness, damping: 配方.弹簧.弹窗.damping }, { stiffness: 150, damping: 25 });
  assert.deepEqual({ stiffness: 配方.弹簧.提示.stiffness, damping: 配方.弹簧.提示.damping }, { stiffness: 280, damping: 24 });
  assert.equal(配方.过渡.颜色.duration, 200);
  assert.deepEqual(配方.过渡.颜色.ease, 配方.缓动.标准);
  assert.equal(配方.过渡.面板进.duration, 300);
  assert.deepEqual(配方.过渡.面板进.ease, 配方.缓动.入场);
  assert.equal(配方.过渡.面板退.duration, 150);
  assert.deepEqual(配方.过渡.面板退.ease, 配方.缓动.离场);
  assert.equal(配方.过渡.淡入.duration, 200);
  assert.deepEqual(配方.过渡.淡入.ease, 配方.缓动.出场);
  assert.equal(配方.过渡.菜单.duration, 220);
  assert.deepEqual(配方.过渡.菜单.ease, 配方.缓动.柔和);
  assert.equal(配方.过渡.遮罩.duration, 400);
  assert.deepEqual(配方.过渡.遮罩.ease, 配方.缓动.柔和);
  assert.equal(配方.过渡.勾选.duration, 500);
  assert.deepEqual(配方.过渡.勾选.ease, 配方.缓动.离场);
  assert.equal(配方.过渡.取消勾选.duration, 500);
  assert.deepEqual(配方.过渡.取消勾选.ease, 配方.缓动.离场);
});

test('控件层_控件CSS令牌与动效配方同源', () => {
  const 样式 = 读('client/ui/控件/控件.css');
  for (const 片段 of [
    '--控件-缓动-标准: cubic-bezier(0.25, 0.1, 0.25, 1);',
    '--控件-缓动-柔和: cubic-bezier(0.215, 0.61, 0.355, 1);',
    '--控件-缓动-出场: cubic-bezier(0.23, 1, 0.32, 1);',
    '--控件-缓动-离场: cubic-bezier(0, 0, 0.58, 1);',
    '--控件-缓动-入场: cubic-bezier(0.25, 0.1, 0.35, 1);',
    '--控件-缓动-填充: cubic-bezier(0.4, 0, 0.2, 1);',
    '--控件-时长-颜色: 200ms;',
    '--控件-时长-面板进: 300ms;',
    '--控件-时长-面板退: 150ms;',
    '--控件-时长-菜单: 220ms;',
    '--控件-时长-遮罩: 400ms;',
    '--控件-时长-勾选: 500ms;',
    '--控件-高度-中: 44px;',
    '--控件-高度-大: 48px;'
  ]) assert.ok(样式.includes(片段), `控件.css 缺少令牌 ${片段}`);
});

test('控件层_控件CSS交互控件最小高度不小于44像素', () => {
  const 样式 = 读('client/ui/控件/控件.css');
  const 令牌 = 读令牌(样式);
  const 交互选择器 = [
    '.控件-按钮', '.控件-按钮--大', '.控件-输入', '.控件-开关', '.控件-滑杆',
    '.控件-页签', '.控件-下拉触发器', '.控件-下拉选项', '.控件-下拉搜索', '.控件-提示条', '.控件-提示条动作',
    '.控件-提示条关闭', '.控件-弹窗关闭', '.控件-复选框', '.控件-复选框框', '.控件-切换组项', '.控件-卡片--可点'
  ];
  for (const 选择器 of 交互选择器) {
    const 规则 = 取规则(样式, 选择器);
    const 高 = 解析最小高度(规则.体, 令牌);
    assert.ok(高 !== null && 高 >= 44, `${选择器} 的 min-height 必须 >= 44px，实得 ${高}`);
  }
  assert.equal(解析最小高度(取规则(样式, '.控件-按钮--大').体, 令牌), 48);
});

test('控件层_控件CSS焦点环与无裸色无px行高', () => {
  const 样式 = 读('client/ui/控件/控件.css');
  assert.ok(样式.includes(':focus-visible'), '控件.css 必须含 :focus-visible');
  assert.ok(样式.includes('outline: var(--控件-焦点环)') || 样式.includes('outline: 2px solid var(--外观-焦点环)'), '焦点环必须走令牌');
  const 裸色 = /(?<![\w-])#[0-9a-fA-F]{3,8}(?![0-9a-zA-Z_-])|rgba?\([^)]*\)|(?<![\w-])(?:white|black)(?![\w-])/g;
  const 命中 = [...样式.matchAll(裸色)].map(匹配 => 匹配[0]);
  assert.deepEqual(命中, [], `控件.css 里还有裸色值：${命中.slice(0, 8).join(' ')}`);
  assert.equal(/line-height:\s*[\d.]+px/.test(样式), false, '控件.css 不得写 px 行高');
  assert.equal(/font:[^;]*\/\s*[\d.]+px/.test(样式), false, '控件.css 字体简写不得写 px 行高');
});

test('控件层_控件CSS减少动效兜底', () => {
  const 样式 = 读('client/ui/控件/控件.css');
  assert.ok(样式.includes('html[data-reduce-motion="reduce"]'), '控件.css 必须有 data-reduce-motion 兜底');
  for (const 名 of ['--控件-时长-颜色', '--控件-时长-面板进', '--控件-时长-面板退', '--控件-时长-菜单', '--控件-时长-遮罩']) {
    assert.ok(new RegExp(`html\\[data-reduce-motion="reduce"\\][^{]*\\{[^}]*${名}:\\s*0ms`).test(样式), `减少动效未把 ${名} 置 0ms`);
  }
  assert.ok(样式.includes('transition-duration: 0ms !important'), '减少动效必须压 transition-duration');
  assert.ok(样式.includes('animation-duration: 0ms !important'), '减少动效必须压 animation-duration');
  assert.ok(!/html\[data-reduce-motion="reduce"\]\s*\*/.test(样式), '减少动效兜底不得用全局 * 压所有元素');
  assert.ok(样式.includes('html[data-reduce-motion="reduce"] [class*="控件-"]'), '减少动效兜底必须收窄到 .控件-* 范围');
});

test('控件层_控件CSS旧类名别名表齐全', () => {
  const 样式 = 读('client/ui/控件/控件.css');
  const 全部选择器 = new Set(规则表(样式).flatMap(项 => 项.选择器们));
  const 别名 = [
    '.pause-primary', '.death-option-primary', '.robbery-action', '.heist-control-button', '.mission-log-start',
    '.photo-shutter', '.atm-submit', '.achievement-row__claim', '.桌面版推荐下载', '.主屏安装按钮',
    '.settings-action', '.settings-restore', '.save-btn', '.mission-log-action', '.mission-action',
    '.play-actions button', '.photo-exit', '.economy-action', '.inventory-storage-action',
    '.wardrobe-slot-save', '.wardrobe-slot-apply', '.atm-card button', '.mission-failed-option',
    '.dive-discoveries-title', '.settings-close', '.pause-close', '.tutorial-close', '.wardrobe-close',
    '.atm-close', '.radio-buttons button', '.icon-btn', '.tool-btn', '.filter-action',
    '.桌面版推荐关闭', '.主屏安装关闭', '.主屏安装说明关闭', '.settings-quit', '.pause-system-quit',
    '.pause-tab', '.settings-tab', '.economy-tab', '.achievement-tab', '.wardrobe-tab',
    '.settings-slider', '.自绘下拉-触发器', '.自绘下拉-浮层', '.自绘下拉-选项', '.自绘下拉-搜索',
    '.inventory-slot', '.wardrobe-item', '.fullmap-filter', '.save-slot', '.mission-entry', '.friend-row',
    '.touch-action', '.touch-corner-button', '.touch-hotbar-slot', '.touch-melee', '.touch-entry', '.shoot-btn',
    '.tutorial-panel', '#tutorial-next', '#tutorial-skip', '#tutorial-close'
  ];
  const 缺失 = 别名.filter(名 => !全部选择器.has(名));
  assert.deepEqual(缺失, [], `控件.css 缺少旧类名别名：${缺失.join('、')}`);
});

test('控件层_重控件走AnimateUI原语且同步壳不引入Reka或Animate', () => {
  for (const 文件 of 重控件) {
    const 源 = 读(`client/ui/控件/${文件}`);
    assert.ok(源.includes('@animate-ui/vue/primitives/reka-ui/'), `${文件} 必须使用 @animate-ui/vue/primitives/reka-ui 原语`);
  }
  for (const 文件 of [
    'client/ui/界面/界面根.vue', 'client/ui/界面/引导/引导面板.vue',
    'client/ui/界面/暂停/暂停面板.vue', 'client/ui/界面/暂停/角色档案.vue', 'client/ui/界面/暂停/存档槽.vue',
    'client/ui/界面/暂停/任务日志.vue', 'client/ui/界面/暂停/任务简报.vue'
  ]) {
    const 源 = 读(文件);
    assert.equal(源.includes('reka-ui'), false, `${文件} 不得引入 reka-ui`);
    assert.equal(源.includes('@animate-ui/vue'), false, `${文件} 不得引入 @animate-ui/vue`);
  }
});

test('控件层_组件模板标签使用ASCII别名且玩家可见文字走locale', () => {
  for (const 文件 of 控件文件.filter(项 => 项.endsWith('.vue'))) {
    const 源 = 读(`client/ui/控件/${文件}`);
    const 模板 = /<template[^>]*>([\s\S]*)<\/template>/.exec(源)?.[1] ?? '';
    assert.ok(模板.length > 0, `${文件} 缺少模板`);
    assert.equal(/[\u4e00-\u9fff]/.test(模板.replace(/\{\{[\s\S]*?\}\}/g, '').replace(/<!--[\s\S]*?-->/g, '')), false, `${文件} 模板出现中文字面量`);
    assert.equal(/aria-label="[^"]*[\u4e00-\u9fff]/.test(模板), false, `${文件} 静态 aria-label 出现中文`);
  }
});
