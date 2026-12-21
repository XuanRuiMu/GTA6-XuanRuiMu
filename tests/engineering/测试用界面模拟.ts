type 监听器 = { 类型: string; 函数: (事件: 未知事件) => void; 捕获: boolean };

export type 未知事件 = {
  type: string;
  code?: string;
  repeat?: boolean;
  ctrlKey?: boolean;
  metaKey?: boolean;
  altKey?: boolean;
  target?: unknown;
  detail?: unknown;
  preventDefault?: () => void;
  stopImmediatePropagation?: () => void;
  停止?: boolean;
};

class 类集合 {
  private 集合 = new Set<string>();
  get value(): string { return [...this.集合].join(' '); }
  set value(值: string) { this.集合 = new Set(String(值).split(/\s+/).filter(Boolean)); }
  add(...名称: string[]): void { for (const 项 of 名称) this.集合.add(项); }
  remove(...名称: string[]): void { for (const 项 of 名称) this.集合.delete(项); }
  contains(名称: string): boolean { return this.集合.has(名称); }
  toggle(名称: string, 强制?: boolean): boolean {
    const 目标 = 强制 === undefined ? !this.集合.has(名称) : 强制;
    if (目标) this.集合.add(名称); else this.集合.delete(名称);
    return 目标;
  }
}

export class 假元素 {
  readonly tagName: string;
  readonly children: 假元素[] = [];
  readonly 属性 = new Map<string, string>();
  readonly dataset: Record<string, string> = {};
  readonly style: Record<string, unknown> = { setProperty: (键: string, 值: string) => { this.style[键] = 值; } };
  readonly classList = new 类集合();
  id = '';
  文本 = '';
  值 = '';
  禁用 = false;
  选中 = false;
  tabIndex = 0;
  type = '';
  src = '';
  alt = '';
  loading = '';
  placeholder = '';
  min = '';
  max = '';
  step = '';
  width = 0;
  height = 0;
  clientWidth = 320;
  clientHeight = 280;
  getContext(类型: string): Record<string, unknown> | null {
    if (类型 !== '2d') return null;
    const 空方法 = () => {};
    return { setTransform: 空方法, clearRect: 空方法, fillRect: 空方法, beginPath: 空方法, moveTo: 空方法, lineTo: 空方法, closePath: 空方法, fill: 空方法, stroke: 空方法, rect: 空方法, arc: 空方法, save: 空方法, restore: 空方法, translate: 空方法, rotate: 空方法, strokeRect: 空方法, fillStyle: '', strokeStyle: '', lineWidth: 1 };
  }
  scrollTop = 0;
  isConnected = true;
  private readonly 监听: 监听器[] = [];
  constructor(标签: string) { this.tagName = 标签.toUpperCase(); }
  get className(): string { return this.classList.value; }
  set className(值: string) { this.classList.value = 值; }
  get textContent(): string { return this.文本 + this.children.map(子 => 子.textContent).join(''); }
  set textContent(值: string) { this.文本 = 值; this.children.length = 0; }
  get value(): string { return this.值; }
  set value(值: string) { this.值 = 值; }
  get disabled(): boolean { return this.禁用; }
  set disabled(值: boolean) { this.禁用 = 值; }
  appendChild(节点: 假元素): 假元素 { this.children.push(节点); return 节点; }
  append(...节点: Array<假元素 | string>): void {
    for (const 项 of 节点) {
      if (typeof 项 === 'string') this.文本 += 项;
      else this.children.push(项);
    }
  }
  replaceChildren(...节点: Array<假元素 | string>): void {
    this.children.length = 0;
    this.文本 = '';
    this.append(...节点);
  }
  remove(): void { this.isConnected = false; }
  setAttribute(键: string, 值: string): void { this.属性.set(键, 值); }
  getAttribute(键: string): string | null { return this.属性.get(键) ?? null; }
  focus(): void {}
  scrollIntoView(): void {}
  addEventListener(类型: string, 函数: (事件: 未知事件) => void, 捕获 = false): void { this.监听.push({ 类型, 函数, 捕获 }); }
  removeEventListener(类型: string, 函数: (事件: 未知事件) => void): void {
    const 序号 = this.监听.findIndex(项 => 项.类型 === 类型 && 项.函数 === 函数);
    if (序号 >= 0) this.监听.splice(序号, 1);
  }
  click(): void { this.派发({ type: 'click' }); }
  派发(事件: 未知事件): void {
    try { if (事件.target === undefined || 事件.target === null) 事件.target = this; } catch {}
    for (const 项 of [...this.监听]) {
      if (项.类型 !== 事件.type) continue;
      项.函数(事件);
      if (事件.停止) return;
    }
  }
  querySelectorAll(选择器: string): 假元素[] { return 查询([this], 选择器); }
  querySelector(选择器: string): 假元素 | null { return 查询([this], 选择器)[0] ?? null; }
  收集(输出: 假元素[]): void {
    for (const 子 of this.children) { 输出.push(子); 子.收集(输出); }
  }
}

function 匹配(元素: 假元素, 选择器: string): boolean {
  let 剩余 = 选择器.trim();
  if (!剩余) return false;
  if (/:not\(:disabled\)/.test(剩余)) {
    剩余 = 剩余.replace(/:not\(:disabled\)/, '');
    if (元素.disabled) return false;
  }
  const 属性 = 剩余.match(/\[([A-Za-z0-9_-]+)(?:="([^"]*)")?\]/);
  if (属性) {
    剩余 = 剩余.replace(属性[0], '');
    const 名称 = 属性[1];
    const 驼峰 = 名称.replace(/-([a-z])/g, (_匹配, 字母: string) => 字母.toUpperCase());
    const 数据名 = 名称.startsWith('data-') ? 名称.slice(5).replace(/-([a-z])/g, (_匹配, 字母: string) => 字母.toUpperCase()) : '';
    const 值 = (元素 as unknown as Record<string, unknown>)[驼峰] ?? (数据名 ? 元素.dataset[数据名] : undefined) ?? 元素.属性.get(名称);
    if (值 === undefined || 值 === null) return false;
    if (属性[2] !== undefined && String(值) !== 属性[2]) return false;
  }
  const 标识 = 剩余.match(/#([A-Za-z0-9_-]+)/);
  if (标识) {
    剩余 = 剩余.replace(标识[0], '');
    if (元素.id !== 标识[1]) return false;
  }
  const 类名 = [...剩余.matchAll(/\.([A-Za-z0-9_-]+)/g)].map(结果 => 结果[1]);
  const 标签 = 剩余.replace(/\.[A-Za-z0-9_-]+/g, '').replace(/:[\w-]+(\([^)]*\))?/g, '').trim().toUpperCase();
  if (标签 && 元素.tagName !== 标签) return false;
  for (const 名称 of 类名) if (!元素.classList.contains(名称)) return false;
  return 标签 !== '' || 类名.length > 0 || Boolean(属性) || Boolean(标识);
}

function 查询(根: 假元素[], 选择器: string): 假元素[] {
  const 链 = 选择器.trim().split(/\s+/);
  let 当前 = 根;
  for (const [索引, 段] of 链.entries()) {
    const 候选: 假元素[] = [];
    for (const 节点 of 当前) 节点.收集(候选);
    const 命中 = 候选.filter(节点 => 匹配(节点, 段));
    if (索引 === 链.length - 1) return 命中;
    当前 = 命中;
  }
  return [];
}

class 假存储 {
  private readonly 数据 = new Map<string, string>();
  getItem(键: string): string | null { return this.数据.get(键) ?? null; }
  setItem(键: string, 值: string): void { this.数据.set(键, String(值)); }
  removeItem(键: string): void { this.数据.delete(键); }
}

export type 界面模拟 = {
  文档: Document;
  元素: (id: string) => 假元素;
  派发: (事件: 未知事件) => void;
  按键: (code: string, 额外?: Partial<未知事件>) => void;
  帧: () => void;
  手柄按键: (按下: readonly number[]) => void;
  跑定时器: () => void;
  设置资产: (资产: { cash: number; bank: number } | undefined) => void;
  世界客户端: (客户端: Record<string, unknown>) => void;
  恢复: () => void;
};

export function 安装界面模拟(): 界面模拟 {
  const 保存 = {
    window: (globalThis as unknown as { window?: unknown }).window,
    document: (globalThis as unknown as { document?: unknown }).document,
    navigator: Object.getOwnPropertyDescriptor(globalThis, 'navigator'),
    localStorage: (globalThis as unknown as { localStorage?: unknown }).localStorage,
    requestAnimationFrame: (globalThis as unknown as { requestAnimationFrame?: unknown }).requestAnimationFrame,
    cancelAnimationFrame: (globalThis as unknown as { cancelAnimationFrame?: unknown }).cancelAnimationFrame,
    AudioContext: (globalThis as unknown as { AudioContext?: unknown }).AudioContext,
    Audio: (globalThis as unknown as { Audio?: unknown }).Audio,
  };
  const 元素表 = new Map<string, 假元素>();
  const 创建 = (id: string, 标签 = 'div'): 假元素 => {
    const 节点 = new 假元素(标签);
    节点.id = id;
    元素表.set(id, 节点);
    return 节点;
  };
  const body = new 假元素('body');
  const 文档查询 = (选择器: string): 假元素[] => {
    const 链 = 选择器.trim().split(/\s+/);
    let 根: 假元素[] = [...元素表.values(), body];
    let 起始 = 0;
    if (链[0].startsWith('#')) {
      const 编号 = 链[0].slice(1).split('.')[0];
      const 目标 = 元素表.get(编号);
      if (目标) { 根 = [目标]; 起始 = 1; }
    }
    const 子选择器 = 链.slice(起始).join(' ');
    if (!子选择器) return 根;
    return 查询(根, 子选择器);
  };
  const 文档 = {
    body,
    readyState: 'complete',
    getElementById: (id: string) => 元素表.get(id) ?? null,
    createElement: (标签: string) => new 假元素(标签),
    querySelector: (选择器: string) => 文档查询(选择器)[0] ?? null,
    querySelectorAll: (选择器: string) => 文档查询(选择器),
    addEventListener: () => {},
    removeEventListener: () => {},
  };
  const 事件表: 监听器[] = [];
  const 帧表 = new Map<number, () => void>();
  let 帧序号 = 0;
  const 定时器表 = new Map<number, () => void>();
  let 定时序号 = 0;
  const 手柄 = { 按下: [] as readonly number[] };
  const 窗口 = {
    addEventListener: (类型: string, 函数: (事件: 未知事件) => void, 捕获 = false) => 事件表.push({ 类型, 函数, 捕获 }),
    removeEventListener: (类型: string, 函数: (事件: 未知事件) => void) => {
      const 序号 = 事件表.findIndex(项 => 项.类型 === 类型 && 项.函数 === 函数);
      if (序号 >= 0) 事件表.splice(序号, 1);
    },
    dispatchEvent: (事件: 未知事件) => {
      try { if (事件.target === undefined || 事件.target === null) 事件.target = body; } catch {}
      for (const 项 of [...事件表]) {
        if (项.类型 !== 事件.type) continue;
        项.函数(事件);
        if (事件.停止) break;
      }
      return true;
    },
    setInterval: (函数: () => void) => { 定时序号 += 1; 定时器表.set(定时序号, 函数); return 定时序号; },
    clearInterval: (序号: number) => { 定时器表.delete(序号); },
    setTimeout: (函数: () => void) => { 定时序号 += 1; 定时器表.set(定时序号, 函数); return 定时序号; },
    clearTimeout: (序号: number) => { 定时器表.delete(序号); },
  };
  const 存储 = { localStorage: new 假存储(), sessionStorage: new 假存储() };
  const 假navigator = {
    getGamepads: () => [{ buttons: Array.from({ length: 17 }, (_项, 序号) => ({ pressed: 手柄.按下.includes(序号) })) }],
  };
  const 全局 = globalThis as unknown as Record<string, unknown>;
  全局.window = 窗口;
  全局.document = 文档;
  全局.localStorage = 存储.localStorage;
  全局.sessionStorage = 存储.sessionStorage;
  全局.requestAnimationFrame = (函数: () => void) => { 帧序号 += 1; 帧表.set(帧序号, 函数); return 帧序号; };
  全局.cancelAnimationFrame = (序号: number) => { 帧表.delete(序号); };
  全局.AudioContext = class { createOscillator() { return { frequency: { value: 0 }, connect: () => ({ connect: () => undefined }), start: () => {}, stop: () => {}, disconnect: () => {}, onended: null }; } createGain() { return { gain: { setValueAtTime: () => {}, exponentialRampToValueAtTime: () => {} }, connect: () => ({ connect: () => undefined }), disconnect: () => {} }; } close() { return Promise.resolve(); } currentTime = 0; destination = {}; };
  全局.Audio = class { preload = ''; volume = 1; paused = true; src = ''; play() { return Promise.resolve(); } pause() {} load() {} removeAttribute() {} };
  Object.defineProperty(globalThis, 'navigator', { value: 假navigator, configurable: true, writable: true });
  创建('phone-system', 'section').classList.add('hidden');
  创建('phone-title', 'h2');
  创建('phone-content', 'div');
  创建('phone-close', 'button');
  创建('phone-time', 'span');
  创建('phone-signal', 'span');
  创建('phone-battery', 'span');
  创建('phone-money', 'span');
  创建('atm-panel', 'section').classList.add('hidden');
  创建('atm-hint', 'button').classList.add('hidden');
  创建('entry-screen', 'section').classList.add('hidden');
  创建('auth-screen', 'section').classList.add('hidden');
  创建('friend-list', 'div');
  const 派发 = (事件: 未知事件) => { 窗口.dispatchEvent(事件); };
  return {
    文档: 文档 as unknown as Document,
    元素: (id: string) => 元素表.get(id) as 假元素,
    派发,
    按键: (code: string, 额外: Partial<未知事件> = {}) => 派发({ type: 'keydown', code, target: body, preventDefault: () => {}, stopImmediatePropagation() { this.停止 = true; }, ...额外 }),
    帧: () => { for (const 项 of [...帧表.values()]) 项(); },
    手柄按键: (按下: readonly number[]) => { 手柄.按下 = [...按下]; },
    跑定时器: () => { const 快照 = [...定时器表.values()]; 定时器表.clear(); for (const 函数 of 快照) 函数(); },
    设置资产: (资产: { cash: number; bank: number } | undefined) => {
      (全局.window as Record<string, unknown>).__leonidaSelfAssets = 资产;
    },
    世界客户端: (客户端: Record<string, unknown>) => {
      (全局.window as Record<string, unknown>).__leonidaWorld = 客户端;
    },
    恢复: () => {
      全局.window = 保存.window;
      全局.document = 保存.document;
      全局.localStorage = 保存.localStorage;
      全局.requestAnimationFrame = 保存.requestAnimationFrame;
      全局.cancelAnimationFrame = 保存.cancelAnimationFrame;
      全局.AudioContext = 保存.AudioContext;
      全局.Audio = 保存.Audio;
      if (保存.navigator) Object.defineProperty(globalThis, 'navigator', 保存.navigator);
      else delete (globalThis as unknown as Record<string, unknown>).navigator;
    },
  };
}
