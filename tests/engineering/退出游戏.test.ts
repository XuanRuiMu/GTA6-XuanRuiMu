import assert from 'node:assert/strict';
import test from 'node:test';
import { readFileSync } from 'node:fs';

const 项目根 = new URL('../../', import.meta.url);
const 读 = (相对: string): string => readFileSync(new URL(相对, 项目根), 'utf8').replace(/\r\n/g, '\n');
const 中文表: Record<string, string> = (await import('../../client/locales/zh-CN.js')).文本;
const 英文表: Record<string, string> = (await import('../../client/locales/en-US.js')).文本;
const { 退出游戏, 挂载退出确认 } = await import('../../client/ui/退出游戏.js');

class 假按钮 {
  id = '';
  className = '';
  dataset: Record<string, string> = {};
  文本 = '';
  属性: Record<string, string> = {};
  监听 = new Map<string, Array<() => void>>();
  readonly 内部 = { textContent: '' };
  get classList() {
    const 类 = new Set(this.className.split(/\s+/).filter(Boolean));
    return {
      toggle: (名: string, 值?: boolean): boolean => {
        const 目标 = 值 === undefined ? !类.has(名) : 值;
        if (目标) 类.add(名); else 类.delete(名);
        this.className = [...类].join(' ');
        return 目标;
      },
      contains: (名: string): boolean => 类.has(名)
    };
  }
  addEventListener(类型: string, 处理: () => void): void {
    const 表 = this.监听.get(类型) ?? [];
    表.push(处理);
    this.监听.set(类型, 表);
  }
  removeEventListener(类型: string, 处理: () => void): void {
    const 表 = this.监听.get(类型) ?? [];
    const 位 = 表.indexOf(处理);
    if (位 >= 0) 表.splice(位, 1);
  }
  setAttribute(名: string, 值: string): void { this.属性[名] = 值; }
  querySelector(选择器: string): { textContent: string } | null {
    return 选择器 === '[data-退出文案]' ? this.内部 : null;
  }
  click(): void { for (const 处理 of [...(this.监听.get('click') ?? [])]) 处理(); }
}

function 装环境() {
  const 节点表 = new Map<string, 假按钮>();
  const 全局 = globalThis as unknown as Record<string, unknown>;
  const 保存 = { document: 全局.document, window: 全局.window };
  全局.document = { getElementById: (编号: string) => 节点表.get(编号) ?? null };
  全局.window = { addEventListener() {}, removeEventListener() {}, dispatchEvent() { return true; } };
  return {
    节点表,
    放: (编号: string, 节点 = new 假按钮()) => { 节点.id = 编号; 节点表.set(编号, 节点); return 节点; },
    还原: () => { 全局.document = 保存.document; 全局.window = 保存.window; delete (全局 as Record<string, unknown>).__GTA6窗口; }
  };
}

test('退出游戏_网页端清掉登录凭据回入口页', () => {
  const 环境 = 装环境();
  try {
    let 登出次数 = 0;
    const 登出 = 环境.放('pause-logout');
    登出.addEventListener('click', () => { 登出次数 += 1; });
    退出游戏();
    assert.equal(登出次数, 1, '网页端必须走既有登出通道清令牌');
  } finally { 环境.还原(); }
});

test('退出游戏_桌面壳调用窗口关闭', async () => {
  const 环境 = 装环境();
  try {
    let 关闭次数 = 0;
    (globalThis as unknown as Record<string, unknown>).__GTA6窗口 = { 关闭: () => { 关闭次数 += 1; return Promise.resolve(); } };
    环境.放('pause-logout');
    退出游戏();
    await new Promise(完成 => setTimeout(完成, 200));
    assert.equal(关闭次数, 1, '桌面壳必须真的关闭窗口');
  } finally { 环境.还原(); }
});

test('退出游戏_点了两次才退出且第一次改文案为确认态', () => {
  const 环境 = 装环境();
  try {
    let 登出次数 = 0;
    环境.放('pause-logout').addEventListener('click', () => { 登出次数 += 1; });
    const 按钮 = new 假按钮();
    按钮.id = 'settings-quit';
    const 撤销 = 挂载退出确认(按钮 as unknown as HTMLButtonElement);
    assert.equal(按钮.内部.textContent, '退出游戏');
    assert.equal(按钮.dataset.退出文案键, '退出.退出游戏');
    按钮.click();
    assert.equal(登出次数, 0, '第一次点击不得直接退出');
    assert.equal(按钮.内部.textContent, '再点一次退出游戏');
    assert.equal(按钮.classList.contains('is-待确认'), true);
    assert.equal(按钮.dataset.退出文案键, '退出.确认');
    assert.equal(按钮.属性['aria-label'], '再点一次退出游戏');
    按钮.click();
    assert.equal(登出次数, 1, '第二次点击才退出');
    assert.equal(按钮.classList.contains('is-待确认'), false);
    撤销();
  } finally { 环境.还原(); }
});

test('退出游戏_确认态四秒后自动复位不再误触', async () => {
  const 环境 = 装环境();
  try {
    let 登出次数 = 0;
    环境.放('pause-logout').addEventListener('click', () => { 登出次数 += 1; });
    const 按钮 = new 假按钮();
    const 撤销 = 挂载退出确认(按钮 as unknown as HTMLButtonElement);
    按钮.click();
    assert.equal(按钮.classList.contains('is-待确认'), true);
    await new Promise(完成 => setTimeout(完成, 4300));
    assert.equal(按钮.classList.contains('is-待确认'), false);
    assert.equal(按钮.内部.textContent, '退出游戏');
    按钮.click();
    assert.equal(登出次数, 0, '复位后第一次点击只是重新进入确认态');
    assert.equal(按钮.classList.contains('is-待确认'), true);
    撤销();
  } finally { 环境.还原(); }
});

test('退出游戏_三种宿主入口文案中英齐全', () => {
  for (const 键 of ['退出.退出游戏', '退出.确认']) {
    assert.ok(中文表[键], `缺中文 ${键}`);
    assert.ok(英文表[键], `缺英文 ${键}`);
    assert.notEqual(中文表[键], 键);
    assert.notEqual(英文表[键], 键);
  }
  assert.equal(中文表['暂停.离开'], undefined, '旧的离开文案已删干净');
  const 页面 = 读('index.html');
  const 暂停面板 = 读('client/ui/界面/暂停/暂停面板.vue');
  assert.ok(暂停面板.includes('id="pause-exit"'), '暂停菜单缺少显眼退出入口');
  const 暂停源码 = 读('client/ui/暂停菜单.ts');
  assert.ok(暂停源码.includes("getElementById('pause-exit')"), '暂停菜单退出入口要能取到');
  assert.ok(暂停源码.includes('挂载退出确认(按钮)'), '暂停菜单退出入口要能执行');
  assert.ok(页面.includes('id="i-exit"'), '退出入口需要图标');
  const 设置源码 = 读('client/ui/设置与引导.ts');
  assert.ok(设置源码.includes("quit.id = 'settings-quit'"), '设置页首屏缺少退出入口');
  assert.ok(设置源码.includes('挂载退出确认(quit)'));
  const 样式 = 读('client/ui/设置与引导.css');
  assert.ok(样式.includes('.settings-footer'), '退出入口要有固定首屏位置');
});

test('设置面板_选中高光改用同源选中令牌而不是反色面', () => {
  const 样式 = 读('client/ui/设置与引导.css');
  assert.equal(样式.includes('--外观-面-179'), false, '选中态不得再用反色面令牌');
  assert.equal(样式.includes('--外观-字-125'), false);
  const 焦点起 = 样式.indexOf('.settings-panel label:hover,');
  const 焦点块 = 样式.slice(焦点起, 样式.indexOf('}', 焦点起));
  assert.ok(焦点块.includes('background: var(--外观-选中面)'), '选中行要有浅色填充');
  assert.ok(焦点块.includes('box-shadow: inset 0 0 0 1px var(--外观-选中线)'), '选中行要有白色细描边');
  const 页签块 = 样式.slice(样式.indexOf('.settings-tab[aria-selected="true"] {'), 样式.indexOf('.settings-pages {'));
  assert.ok(页签块.includes('color: var(--外观-选中字)'));
  assert.ok(页签块.includes('border-bottom-color: var(--外观-选中线)'));
  const 令牌 = 读('client/ui/主题令牌.css');
  const 深 = 令牌.indexOf('\n:root {');
  for (const 名 of ['--外观-选中线', '--外观-选中面', '--外观-选中字', '--外观-退出线', '--外观-退出面', '--外观-退出字']) {
    assert.ok(令牌.slice(0, 深).includes(`${名}:`), `浅色主题缺 ${名}`);
    assert.ok(令牌.slice(深).includes(`${名}:`), `深色主题缺 ${名}`);
  }
});

test('设置面板_页签条与头部不再挤压', () => {
  const 样式 = 读('client/ui/设置与引导.css');
  const 页签条 = 样式.slice(样式.indexOf('.settings-tabs {'), 样式.indexOf('.settings-tab {'));
  const 页签 = 样式.slice(样式.indexOf('.settings-tab {'), 样式.indexOf('.settings-tab:hover'));
  const 条高 = Number(页签条.match(/min-height:\s*(\d+)px/)?.[1]);
  const 钮高 = Number(页签.match(/min-height:\s*(\d+)px/)?.[1]);
  assert.ok(条高 >= 钮高, `页签条 ${条高} 不得矮于页签 ${钮高}，否则页签会压到页面内容上`);
  const 关闭 = 样式.slice(样式.indexOf('#settings-close {'), 样式.indexOf('#settings-close:hover'));
  assert.equal(关闭.includes('position: absolute'), false, '关闭钮不得绝对定位压住标题');
  const 头部 = 样式.slice(样式.indexOf('.settings-header {'), 样式.indexOf('.settings-actions {'));
  assert.ok(头部.includes('gap: 16px'), '头部按 8px 栅格留间距');
  const 源码 = 读('client/ui/界面/界面根.vue');
  const 标题位 = 源码.indexOf('id="settings-title"');
  const 操作位 = 源码.indexOf('class="settings-actions"');
  const 关闭位 = 源码.indexOf('id="settings-close"');
  assert.ok(标题位 >= 0 && 操作位 > 标题位 && 关闭位 > 操作位, '标题在前、操作在右、关闭最右');
  const 页签位 = 源码.indexOf('class="settings-tabs"');
  const 正文位 = 源码.indexOf('class="settings-body"');
  const 退出位 = 源码.indexOf('class="settings-footer"');
  assert.ok(页签位 > 关闭位 && 正文位 > 页签位 && 退出位 > 正文位, '页签条在正文之上、退出固定在最下');
  const 页位 = 源码.indexOf('class="settings-pages"');
  const 说明位 = 源码.indexOf('id="settings-detail"');
  assert.ok(页位 >= 0 && 说明位 > 页位, '正文是页签内容在左、说明栏在右');
});
