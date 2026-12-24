import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { 读界面源 } from '../helpers/界面源.js';

const 项目根 = new URL('../../', import.meta.url);
const 读 = (相对: string): string => readFileSync(new URL(相对, 项目根), 'utf8');
const 页面 = 读('index.html');
const 暂停面板 = 读('client/ui/界面/暂停/暂停面板.vue');
const 入口样式 = 读('client/ui/入口.css');
const 设置样式 = 读('client/ui/设置与引导.css');
const 设置源码 = 读('client/ui/设置与引导.ts');
const 显示页 = 读('client/ui/界面/设置/设置页-显示.vue');
const 指向源码 = 读('client/ui/设置入口.ts');
const 中文表: Record<string, string> = (await import('../../client/locales/zh-CN.js')).文本 as unknown as Record<string, string>;
const 英文表: Record<string, string> = (await import('../../client/locales/en-US.js')).文本 as unknown as Record<string, string>;
const { 界面层级 } = await import('../../shared/domain/界面层级.js');

const 设置入口 = await import('../../client/ui/设置入口.js');

type 假节点 = {
  id: string;
  hidden: boolean;
  tagName: string;
  classList: { add(...名: string[]): void; remove(...名: string[]): void; contains(名: string): boolean; toggle(名: string, 值?: boolean): boolean };
  监听: Map<string, Array<(事件: unknown) => void>>;
  addEventListener(类: string, 处理: (事件: unknown) => void): void;
  click(): void;
};

function 建节点(id: string, 类名 = ''): 假节点 {
  const 类 = new Set(类名.split(/\s+/).filter(Boolean));
  const 监听 = new Map<string, Array<(事件: unknown) => void>>();
  const 节点: 假节点 = {
    id,
    hidden: false,
    tagName: 'DIV',
    classList: {
      add: (...名: string[]) => { for (const 项 of 名) 类.add(项); },
      remove: (...名: string[]) => { for (const 项 of 名) 类.delete(项); },
      contains: (名: string) => 类.has(名),
      toggle: (名: string, 值?: boolean) => { const 目标 = 值 === undefined ? !类.has(名) : 值; if (目标) 类.add(名); else 类.delete(名); return 目标; }
    },
    监听,
    addEventListener: (类型: string, 处理: (事件: unknown) => void) => { const 表 = 监听.get(类型) ?? []; 表.push(处理); 监听.set(类型, 表); },
    click: () => { for (const 处理 of 监听.get('click') ?? []) 处理({ type: 'click', target: 节点 }); }
  };
  return 节点;
}

function 安装环境() {
  const 节点表 = new Map<string, 假节点>();
  const 取 = (id: string, 标签 = 'div', 类名 = ''): 假节点 => { const 节点 = 建节点(id, 类名); 节点.tagName = 标签; 节点表.set(id, 节点); return 节点; };
  const 设置面板 = 取('settings-panel', 'section', 'hidden');
  const 关闭钮 = 取('settings-close', 'button');
  关闭钮.addEventListener('click', () => { 设置面板.classList.add('hidden'); 设置入口.记录撤销('settings-panel'); });
  const 暂停 = 取('pause-panel', 'section', 'hidden');
  取('pause-close', 'button');
  const 入口屏 = 取('entry-screen', 'section');
  const 齿轮 = 取('设置齿轮', 'button');
  const body = { classList: 建节点('body').classList };
  const 窗口监听: Array<{ 类型: string; 处理: (事件: Record<string, unknown>) => void; 捕获: boolean }> = [];
  const 事件记录: Array<{ type: string; detail?: unknown }> = [];
  const 历史 = { 长度: 1, 推入: [] as unknown[], pushState(状态: unknown) { this.推入.push(状态); this.长度 += 1; } };
  let 刷新 = 0;
  const 窗口 = {
    addEventListener: (类型: string, 处理: (事件: Record<string, unknown>) => void, 捕获 = false) => 窗口监听.push({ 类型, 处理, 捕获 }),
    dispatchEvent: (事件: { type: string; detail?: unknown; target?: unknown; preventDefault?(): void; stopImmediatePropagation?(): void }) => {
      事件记录.push({ type: 事件.type, detail: 事件.detail });
      for (const 项 of [...窗口监听]) if (项.类型 === 事件.type) 项.处理(事件 as unknown as Record<string, unknown>);
      return true;
    }
  };
  const 全局 = globalThis as unknown as Record<string, unknown>;
  const 保存 = { window: 全局.window, document: 全局.document, history: 全局.history, location: 全局.location, MutationObserver: 全局.MutationObserver };
  全局.window = 窗口;
  全局.document = { body, getElementById: (id: string) => 节点表.get(id) ?? null };
  全局.history = 历史;
  全局.location = { href: 'http://127.0.0.1/', reload: () => { 刷新 += 1; } };
  全局.MutationObserver = class { observe(): void {} disconnect(): void {} };
  const 还原 = () => {
    全局.window = 保存.window;
    全局.document = 保存.document;
    全局.history = 保存.history;
    全局.location = 保存.location;
    全局.MutationObserver = 保存.MutationObserver;
  };
  return { 设置面板, 暂停, 入口屏, 齿轮, 事件记录, 历史, 窗口, 取刷新: () => 刷新, 还原 };
}

test('置顶齿轮_页面节点在 HUD 之外且带对话框语义', () => {
  const 齿轮位 = 页面.indexOf('id="设置齿轮"');
  assert.ok(齿轮位 > 0, '缺少置顶齿轮节点');
  assert.ok(读界面源().includes('id="hud-carry"'), 'hud-carry 必须迁入玩家状态.vue');
  assert.ok(齿轮位 < 页面.indexOf('id="app"'), '齿轮必须在静态壳且位于 #app 之前');
  assert.ok(读界面源().includes('id="fullmap-modal"'), '#fullmap-modal 必须由同步 全图.vue 托管');
  assert.equal(页面.includes('id="fullmap-modal"'), false, 'index.html 不得再保留已迁 #fullmap-modal');
  assert.ok(页面.indexOf('id="hud-layers"') > 0 && 齿轮位 > 页面.indexOf('id="hud-layers"'), '齿轮必须在静态面板节点之后');
  const 片段 = 页面.slice(齿轮位, 齿轮位 + 400);
  assert.ok(片段.includes('置顶设置齿轮'), '缺少置顶类');
  assert.ok(片段.includes('aria-haspopup="dialog"'));
  assert.ok(片段.includes('data-i18n-aria="界面.设置"'));
  assert.ok(暂停面板.includes('id="pause-settings-open"'), '官方暂停菜单需保留设置入口（置顶齿轮可并存）');
  assert.ok(暂停面板.includes('id="pause-tab-settings"'), '暂停设置入口要有自己的页签');
});

test('置顶齿轮_样式固定右上角且高于一切界面并随拍照模式隐藏', () => {
  const 块 = 入口样式.slice(入口样式.indexOf('.置顶设置齿轮 {'));
  const 段 = 块.slice(0, 块.indexOf('}'));
  assert.ok(/position:\s*fixed/.test(段));
  assert.equal(Number(段.match(/z-index:\s*(\d+)/)?.[1]), 界面层级.置顶齿轮);
  assert.ok(段.includes('top:'));
  assert.ok(段.includes('right:'));
  assert.ok(界面层级.置顶齿轮 > 界面层级.加载);
  assert.ok(界面层级.置顶齿轮 > 界面层级.竖屏闸门);
  assert.ok(界面层级.置顶齿轮 > 界面层级.认证);
  assert.ok(入口样式.includes('body.拍照模式 .置顶设置齿轮 { display: none !important; }'));
  assert.ok(入口样式.includes('#app > .hud-top-stack { padding-right:'));
  assert.ok(入口样式.includes('body.touch-enabled #app > .hud-top-stack { padding-right:'));
});

test('置顶齿轮_交互态与减少动效走令牌', () => {
  assert.ok(/\.置顶设置齿轮:hover\s*\{[^}]*var\(--外观-面-149\)/.test(入口样式), 'hover 走外观令牌');
  assert.ok(/\.设置齿轮:active\s*\{[^}]*var\(--外观-面-149\)/.test(入口样式), 'active 走外观令牌');
  assert.ok(/\.设置齿轮:focus-visible\s*\{[^}]*var\(--外观-焦点环\)/.test(入口样式), '焦点环走外观焦点环令牌');
  assert.ok(/\.设置齿轮:disabled\s*\{[^}]*opacity/.test(入口样式), '缺 disabled 态');
  assert.ok(/html\[data-reduce-motion='reduce'\][^{]*\.设置齿轮[^{]*\{[^}]*transition:\s*none/.test(入口样式), '减少动效必须关掉齿轮过渡');
  const 齿轮块 = 入口样式.slice(入口样式.indexOf('.设置齿轮 {'), 入口样式.indexOf('}', 入口样式.indexOf('.设置齿轮 {')));
  assert.match(齿轮块, /width:\s*44px/);
  assert.match(齿轮块, /height:\s*44px/);
});

test('设置面板_三个操作按钮与窗口模式下拉只走桌面壳接口', () => {
  for (const 编号 of ['settings-back', 'settings-home', 'settings-undo']) assert.ok(设置源码.includes(`'${编号}'`), `缺少按钮 ${编号}`);
  assert.ok(设置源码.includes("import { 返回上一层, 回到主页, 撤销上一步, 可撤销, 订阅撤销状态, 记录撤销 } from './设置入口.js';"));
  assert.ok(设置源码.includes('返回上一层()'));
  assert.ok(设置源码.includes('回到主页()'));
  assert.ok(设置源码.includes('撤销上一步()'));
  assert.ok(设置源码.includes('__GTA6窗口'));
  assert.ok(设置源码.includes('设置模式'));
  assert.ok(设置源码.includes('取模式'));
  assert.ok(设置源码.includes('模式表'));
  assert.ok(显示页.includes('settings-window-mode'));
  assert.ok(设置样式.includes('.settings-action'));
  for (const 键 of ['设置.操作.返回', '设置.操作.主页', '设置.操作.撤销', '设置.窗口模式', '设置.窗口模式.全屏', '设置.窗口模式.无边框', '设置.窗口模式.窗口化']) {
    assert.ok(中文表[键], `缺少中文 ${键}`);
    assert.ok(英文表[键], `缺少英文 ${键}`);
    assert.notEqual(中文表[键], 键);
    assert.notEqual(英文表[键], 键);
  }
});

test('设置入口_历史守卫让返回键只开关面板而不退出页面', () => {
  assert.ok(指向源码.includes("window.addEventListener('popstate'"));
  assert.ok(指向源码.includes('history.pushState({ 里奥尼达守卫: 1 }'));
  assert.ok(指向源码.includes("是按下(事件, '暂停')"));
  assert.ok(指向源码.includes("detail: 'open-settings'"));
  assert.ok(指向源码.includes('export function 打开暂停面板(): void'));
  assert.ok(指向源码.includes("window.dispatchEvent(new CustomEvent('leonida:pause-request', { detail: true }))"));
  assert.ok(指向源码.includes("classList.contains('拍照模式')"));
  assert.ok(指向源码.includes("classList.contains('loading-game')"));
  const 环境 = 安装环境();
  try {
    设置入口.安装设置入口();
    assert.equal(环境.历史.推入.length, 1, '安装时应压入历史守卫');
    assert.equal(环境.历史.推入[0] && (环境.历史.推入[0] as { 里奥尼达守卫?: number }).里奥尼达守卫, 1);

    环境.齿轮.click();
    assert.deepEqual(环境.事件记录.at(-1), { type: 'leonida:pause-request', detail: true });

    环境.设置面板.classList.remove('hidden');
    环境.窗口.dispatchEvent({ type: 'popstate' });
    assert.ok(环境.设置面板.classList.contains('hidden'), '返回键应先关掉已打开的设置面板');
    assert.equal(环境.历史.推入.length >= 2, true, '关掉面板后要重新压守卫');
    assert.equal(环境.取刷新(), 0, '返回键不得刷新页面');

    环境.窗口.dispatchEvent({ type: 'popstate' });
    assert.deepEqual(环境.事件记录.at(-1), { type: 'leonida:pause-request', detail: true });
    assert.equal(环境.设置面板.classList.contains('hidden'), true, '设置入口只负责发事件，打开由面板自己处理');
  } finally {
    环境.还原();
  }
});

test('置顶设置_三个按钮各自生效且撤销只在关闭之后可用', () => {
  const 环境 = 安装环境();
  try {
    设置入口.安装设置入口();
    while (设置入口.可撤销()) 设置入口.撤销上一步();
    assert.equal(设置入口.可撤销(), false);

    环境.设置面板.classList.remove('hidden');
    设置入口.返回上一层();
    assert.equal(环境.设置面板.classList.contains('hidden'), true, '返回要关掉当前层');
    assert.equal(设置入口.可撤销(), true, '返回之后撤销应可用');

    设置入口.撤销上一步();
    assert.deepEqual(环境.事件记录.at(-1), { type: 'leonida:settings', detail: 'open-settings' });
    assert.equal(设置入口.可撤销(), false);

    环境.设置面板.classList.remove('hidden');
    环境.暂停.classList.remove('hidden');
    设置入口.回到主页();
    assert.equal(环境.设置面板.classList.contains('hidden'), true);
    assert.equal(环境.暂停.classList.contains('hidden'), true);
    assert.equal(环境.取刷新(), 0);

    设置入口.回到主页();
    assert.equal(环境.取刷新(), 1, '已在主页再次主页要刷新');
  } finally {
    环境.还原();
  }
});

test('置顶设置_Esc 无面板时打开暂停面板，有面板时交给面板自己关', () => {
  const 环境 = 安装环境();
  try {
    设置入口.安装设置入口();
    环境.入口屏.classList.add('hidden');
    const ESC = { type: 'keydown', code: 'Escape', target: { tagName: 'BODY' }, preventDefault: () => {}, stopImmediatePropagation: () => {} };
    环境.窗口.dispatchEvent(ESC);
    assert.deepEqual(环境.事件记录.at(-1), { type: 'leonida:pause-request', detail: true });

    环境.设置面板.classList.remove('hidden');
    const 条数 = 环境.事件记录.filter(项 => 项.type === 'leonida:pause-request').length;
    环境.窗口.dispatchEvent(ESC);
    assert.equal(环境.事件记录.filter(项 => 项.type === 'leonida:pause-request').length, 条数, '面板打开时 Esc 不再向上重复开暂停面板');
    assert.equal(环境.事件记录.filter(项 => 项.type === 'leonida:settings').length, 0, 'Esc 不再直接打开设置面板');
  } finally {
    环境.还原();
  }
});

test('置顶设置_入口层或认证层可见时Esc不开暂停面板盖在上面', () => {
  const 环境 = 安装环境();
  try {
    设置入口.安装设置入口();
    const ESC = { type: 'keydown', code: 'Escape', target: { tagName: 'BODY' }, preventDefault: () => {}, stopImmediatePropagation: () => {} };
    环境.窗口.dispatchEvent(ESC);
    assert.equal(环境.事件记录.filter(项 => 项.type === 'leonida:pause-request').length, 0, '入口层可见时 Esc 不得打开暂停面板');
    环境.入口屏.classList.add('hidden');
    环境.事件记录.length = 0;
    环境.窗口.dispatchEvent(ESC);
    assert.deepEqual(环境.事件记录.at(-1), { type: 'leonida:pause-request', detail: true }, '入口层隐藏后 Esc 才打开暂停面板');
  } finally {
    环境.还原();
  }
});
