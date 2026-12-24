import { test } from 'node:test';
import assert from 'node:assert/strict';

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

const 面板编号 = ['settings-panel', 'pause-panel', 'tutorial-panel', 'phone-system', 'fullmap-modal', 'social-panel'];

function 安装环境() {
  const 节点表 = new Map<string, 假节点>();
  const 取 = (id: string, 标签 = 'div', 类名 = ''): 假节点 => { const 节点 = 建节点(id, 类名); 节点.tagName = 标签; 节点表.set(id, 节点); return 节点; };
  const 面板 = new Map<string, 假节点>();
  for (const 编号 of 面板编号) 面板.set(编号, 取(编号, 'section', 'hidden'));
  const 设置面板 = 面板.get('settings-panel')!;
  const 关闭钮 = 取('settings-close', 'button');
  关闭钮.addEventListener('click', () => { 设置面板.classList.add('hidden'); 设置入口.记录撤销('settings-panel'); });
  取('pause-close', 'button');
  const 入口屏 = 取('entry-screen', 'section');
  const 认证屏 = 取('auth-screen', 'section', 'hidden');
  const 齿轮 = 取('设置齿轮', 'button');
  const body = { classList: 建节点('body').classList };
  const 窗口监听: Array<{ 类型: string; 处理: (事件: Record<string, unknown>) => void }> = [];
  const 文档监听: Array<{ 类型: string; 处理: (事件: Record<string, unknown>) => void }> = [];
  const 事件记录: Array<{ type: string; detail?: unknown }> = [];
  const 历史 = { 长度: 1, 推入: [] as unknown[], pushState(状态: unknown) { this.推入.push(状态); this.长度 += 1; } };
  const 文档 = {
    body,
    pointerLockElement: null as unknown,
    visibilityState: 'visible',
    hasFocus: () => true,
    getElementById: (id: string) => 节点表.get(id) ?? null,
    addEventListener: (类型: string, 处理: (事件: Record<string, unknown>) => void) => 文档监听.push({ 类型, 处理 }),
    removeEventListener: (类型: string, 处理: (事件: Record<string, unknown>) => void) => {
      const 序号 = 文档监听.findIndex(项 => 项.类型 === 类型 && 项.处理 === 处理);
      if (序号 >= 0) 文档监听.splice(序号, 1);
    }
  };
  const 窗口 = {
    addEventListener: (类型: string, 处理: (事件: Record<string, unknown>) => void) => 窗口监听.push({ 类型, 处理 }),
    removeEventListener: (类型: string, 处理: (事件: Record<string, unknown>) => void) => {
      const 序号 = 窗口监听.findIndex(项 => 项.类型 === 类型 && 项.处理 === 处理);
      if (序号 >= 0) 窗口监听.splice(序号, 1);
    },
    dispatchEvent: (事件: { type: string; detail?: unknown; target?: unknown; preventDefault?(): void; stopImmediatePropagation?(): void }) => {
      事件记录.push({ type: 事件.type, detail: 事件.detail });
      for (const 项 of [...窗口监听]) if (项.类型 === 事件.type) 项.处理(事件 as unknown as Record<string, unknown>);
      return true;
    }
  };
  const 全局 = globalThis as unknown as Record<string, unknown>;
  const 保存 = { window: 全局.window, document: 全局.document, history: 全局.history, location: 全局.location, MutationObserver: 全局.MutationObserver };
  全局.window = 窗口;
  全局.document = 文档;
  全局.history = 历史;
  全局.location = { href: 'http://127.0.0.1/', reload: () => {} };
  全局.MutationObserver = class { observe(): void {} disconnect(): void {} };
  const 派发文档 = (类型: string) => { for (const 项 of [...文档监听]) if (项.类型 === 类型) 项.处理({ type: 类型 }); };
  const 锁定 = (元素: unknown = { id: 'canvas' }) => { 文档.pointerLockElement = 元素; 派发文档('pointerlockchange'); };
  const 解锁 = () => { 文档.pointerLockElement = null; 派发文档('pointerlockchange'); };
  const 还原 = () => {
    全局.window = 保存.window;
    全局.document = 保存.document;
    全局.history = 保存.history;
    全局.location = 保存.location;
    全局.MutationObserver = 保存.MutationObserver;
  };
  return { 面板, 设置面板, 入口屏, 认证屏, 齿轮, 事件记录, 历史, 窗口, 文档, 锁定, 解锁, 还原 };
}

const 暂停事件 = (环境: ReturnType<typeof 安装环境>) => 环境.事件记录.filter(项 => 项.type === 'leonida:pause-request');

test('指针锁退出_锁定后解锁派发暂停事件', () => {
  const 环境 = 安装环境();
  try {
    设置入口.安装设置入口();
    环境.入口屏.classList.add('hidden');
    环境.锁定();
    assert.equal(暂停事件(环境).length, 0, '锁定本身不得打开暂停');
    环境.解锁();
    assert.deepEqual(暂停事件(环境).at(-1), { type: 'leonida:pause-request', detail: true });
  } finally {
    环境.还原();
  }
});

test('指针锁退出_面板已开时不派发', () => {
  for (const 编号 of 面板编号) {
    const 环境 = 安装环境();
    try {
      设置入口.安装设置入口();
      环境.入口屏.classList.add('hidden');
      环境.面板.get(编号)!.classList.remove('hidden');
      环境.锁定();
      环境.解锁();
      assert.equal(暂停事件(环境).length, 0, `${编号} 已开时解锁不得再派发暂停事件`);
    } finally {
      环境.还原();
    }
  }
});

test('指针锁退出_认证层可见时不派发', () => {
  for (const 层 of ['entry-screen', 'auth-screen'] as const) {
    const 环境 = 安装环境();
    try {
      设置入口.安装设置入口();
      环境.入口屏.classList.add('hidden');
      环境.认证屏.classList.add('hidden');
      if (层 === 'entry-screen') 环境.入口屏.classList.remove('hidden');
      else 环境.认证屏.classList.remove('hidden');
      环境.锁定();
      环境.解锁();
      assert.equal(暂停事件(环境).length, 0, `${层} 可见时解锁不得打开暂停`);
    } finally {
      环境.还原();
    }
  }
});

test('指针锁退出_窗口无焦点时不派发', () => {
  const 环境 = 安装环境();
  try {
    设置入口.安装设置入口();
    环境.入口屏.classList.add('hidden');
    环境.文档.hasFocus = () => false;
    环境.锁定();
    环境.解锁();
    assert.equal(暂停事件(环境).length, 0, '窗口失焦导致的解锁不得打开暂停');
  } finally {
    环境.还原();
  }
});

test('指针锁退出_刚失焦后立即解锁不派发', () => {
  const 环境 = 安装环境();
  try {
    设置入口.安装设置入口();
    环境.入口屏.classList.add('hidden');
    环境.锁定();
    环境.窗口.dispatchEvent({ type: 'blur' });
    环境.解锁();
    assert.equal(暂停事件(环境).length, 0, 'Alt-Tab 引起的失焦窗口期内解锁不得打开暂停');
  } finally {
    环境.还原();
  }
});

test('指针锁退出_页面不可见时不派发', () => {
  const 环境 = 安装环境();
  try {
    设置入口.安装设置入口();
    环境.入口屏.classList.add('hidden');
    环境.文档.visibilityState = 'hidden';
    环境.锁定();
    环境.解锁();
    assert.equal(暂停事件(环境).length, 0, '页面隐藏导致的解锁不得打开暂停');
  } finally {
    环境.还原();
  }
});

test('指针锁退出_未锁定直接解锁不派发', () => {
  const 环境 = 安装环境();
  try {
    设置入口.安装设置入口();
    环境.入口屏.classList.add('hidden');
    环境.解锁();
    assert.equal(暂停事件(环境).length, 0, '没有曾锁定状态时 pointerlockchange 不得打开暂停');
  } finally {
    环境.还原();
  }
});

test('指针锁退出_连续锁定变化只在真正解锁时派发一次', () => {
  const 环境 = 安装环境();
  try {
    设置入口.安装设置入口();
    环境.入口屏.classList.add('hidden');
    环境.锁定({ id: 'canvas-1' });
    环境.锁定({ id: 'canvas-2' });
    assert.equal(暂停事件(环境).length, 0, '锁定目标切换不得打开暂停');
    环境.解锁();
    assert.equal(暂停事件(环境).length, 1, '解锁只派发一次暂停事件');
    assert.deepEqual(暂停事件(环境)[0], { type: 'leonida:pause-request', detail: true });
  } finally {
    环境.还原();
  }
});

test('指针锁退出_暂停已打开后解锁不重复派发且不二次切换', () => {
  const 环境 = 安装环境();
  try {
    设置入口.安装设置入口();
    环境.入口屏.classList.add('hidden');
    const ESC = { type: 'keydown', code: 'Escape', target: { tagName: 'BODY' }, preventDefault: () => {}, stopImmediatePropagation: () => {} };
    环境.窗口.dispatchEvent(ESC);
    assert.equal(暂停事件(环境).length, 1, '无面板时 Esc 仍正常打开暂停面板');
    环境.面板.get('pause-panel')!.classList.remove('hidden');
    环境.锁定();
    环境.解锁();
    assert.equal(暂停事件(环境).length, 1, '面板已开时解锁不得再次派发暂停事件');
    环境.窗口.dispatchEvent(ESC);
    assert.equal(暂停事件(环境).length, 1, '面板已开时 Esc 不得重复派发暂停事件');
  } finally {
    环境.还原();
  }
});

test('设置入口_打开设置面板与强制打开设置面板仍派发设置事件', () => {
  const 环境 = 安装环境();
  try {
    设置入口.打开设置面板();
    assert.deepEqual(环境.事件记录.at(-1), { type: 'leonida:settings', detail: 'settings' });
    设置入口.强制打开设置面板();
    assert.deepEqual(环境.事件记录.at(-1), { type: 'leonida:settings', detail: 'open-settings' });
  } finally {
    环境.还原();
  }
});
