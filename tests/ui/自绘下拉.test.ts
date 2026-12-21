import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const 项目根 = fileURLToPath(new URL('../../', import.meta.url));

type 监听器 = (事件: any) => void;

class 假动画 {
  finished: Promise<unknown>;
  constructor() { this.finished = Promise.resolve(this); }
  cancel(): void {}
}

class 假节点 {
  tagName: string;
  id = '';
  className = '';
  hidden = false;
  type = '';
  value = '';
  parentNode: 假节点 | null = null;
  childNodes: 假节点[] = [];
  ownText = '';
  attributes = new Map<string, string>();
  dataset: Record<string, string> = {};
  offsetWidth = 0;
  offsetHeight = 0;
  矩形 = { top: 0, left: 0, bottom: 0, right: 0, width: 0, height: 0 };
  动画调用: Array<{ 关键帧: unknown; 选项: unknown }> = [];
  监听表 = new Map<string, 监听器[]>();
  style: any;
  classList: any;

  constructor(标签名 = 'html') {
    this.tagName = 标签名.toUpperCase();
    this.style = { setProperty: (键: string, 值: string) => { this.style[键] = 值; } };
    this.classList = {
      add: (...名: string[]) => { for (const 项 of 名) if (!this.classList.contains(项)) this.className = `${this.className} ${项}`.trim(); },
      remove: (...名: string[]) => { this.className = this.className.split(' ').filter(项 => 项 && !名.includes(项)).join(' '); },
      contains: (名: string) => this.className.split(' ').includes(名),
      toggle: (名: string, 开?: boolean) => {
        const 目标 = 开 === undefined ? !this.classList.contains(名) : 开;
        if (目标) this.classList.add(名); else this.classList.remove(名);
        return 目标;
      }
    };
  }

  get textContent(): string { return this.ownText + this.childNodes.map(子 => 子.textContent).join(''); }
  set textContent(值: string) { this.ownText = String(值); this.childNodes = []; }

  append(...子们: 假节点[]): void {
    for (const 子 of 子们) { 子.parentNode?.removeChild(子); 子.parentNode = this; this.childNodes.push(子); }
  }
  appendChild(子: 假节点): 假节点 { this.append(子); return 子; }
  replaceChildren(...子们: 假节点[]): void {
    for (const 子 of this.childNodes) 子.parentNode = null;
    this.childNodes = [];
    this.ownText = '';
    this.append(...子们);
  }
  removeChild(子: 假节点): void {
    const 序 = this.childNodes.indexOf(子);
    if (序 >= 0) this.childNodes.splice(序, 1);
    子.parentNode = null;
  }
  remove(): void { this.parentNode?.removeChild(this); }
  contains(目标: 假节点 | null): boolean {
    let 游: 假节点 | null = 目标;
    while (游) { if (游 === this) return true; 游 = 游.parentNode; }
    return false;
  }
  setAttribute(名: string, 值: string): void { this.attributes.set(名, String(值)); if (名 === 'id') this.id = String(值); }
  getAttribute(名: string): string | null { return this.attributes.has(名) ? this.attributes.get(名)! : null; }
  removeAttribute(名: string): void { this.attributes.delete(名); }
  hasAttribute(名: string): boolean { return this.attributes.has(名); }
  addEventListener(型: string, 监听: 监听器): void {
    const 数组 = this.监听表.get(型) ?? [];
    数组.push(监听);
    this.监听表.set(型, 数组);
  }
  removeEventListener(型: string, 监听: 监听器): void {
    const 数组 = this.监听表.get(型) ?? [];
    const 序 = 数组.indexOf(监听);
    if (序 >= 0) 数组.splice(序, 1);
  }
  dispatchEvent(事件: any): boolean { return 派发(this, 事件); }
  focus(): void { 假文档.activeElement = this; }
  blur(): void { if (假文档.activeElement === this) 假文档.activeElement = null; }
  getBoundingClientRect(): any { return { ...this.矩形, x: this.矩形.left, y: this.矩形.top }; }
  scrollIntoView(): void {}
  animate(关键帧: unknown, 选项: unknown): 假动画 { this.动画调用.push({ 关键帧, 选项 }); return new 假动画(); }
}

class 假文档类 extends 假节点 {
  body!: 假节点;
  documentElement!: 假节点 & { clientWidth: number; clientHeight: number };
  activeElement: 假节点 | null = null;
  createElement(标签名: string): 假节点 { return new 假节点(标签名); }
}

function 派发(目标: 假节点, 事件: any): boolean {
  事件.target = 目标;
  let 游: 假节点 | null = 目标;
  while (游) {
    const 监听 = 游.监听表.get(事件.type);
    if (监听) for (const 项 of [...监听]) 项(事件);
    游 = 游.parentNode;
  }
  return true;
}

const 假文档 = new 假文档类();
假文档.body = new 假节点('body');
假文档.body.parentNode = 假文档;
假文档.documentElement = Object.assign(new 假节点('html'), { clientWidth: 800, clientHeight: 600 });

let 系统减少动效 = false;

const 假窗口 = {
  matchMedia: (查询: string) => ({ matches: 系统减少动效, media: 查询, addEventListener() {}, removeEventListener() {} }),
  addEventListener() {},
  removeEventListener() {}
};

Object.defineProperty(globalThis, 'document', { configurable: true, value: 假文档 });
Object.defineProperty(globalThis, 'window', { configurable: true, value: 假窗口 });

const 自绘下拉 = await import('../../client/ui/自绘下拉.js');
const { 创建自绘下拉, 计算浮层位置, 下一个高亮索引, 边界高亮索引, 下拉接管事件, 收起全部下拉, 有展开下拉 } = 自绘下拉;

const 建选项 = (值列表: string[], 禁用列表: string[] = []): { 值: string; 文案: string; 禁用?: boolean }[] =>
  值列表.map(值 => ({ 值, 文案: `文案${值}`, 禁用: 禁用列表.includes(值) }));

const 造事件 = (型: string, 键: string): any => ({
  type: 型,
  key: 键,
  code: 键,
  target: null as any,
  defaultPrevented: false,
  preventDefault() { this.defaultPrevented = true; },
  stopPropagation() {}
});

const 找浮层 = (): 假节点 | null => 假文档.body.childNodes.find(节 => 节.className.includes('-浮层')) ?? null;
const 找列表 = (): 假节点 | null => 找浮层()?.childNodes.find(节 => 节.className.includes('-列表')) ?? null;
const 找遮罩 = (): 假节点 | null => 假文档.body.childNodes.find(节 => 节.className.includes('-遮罩')) ?? null;
const 冲刷 = async (): Promise<void> => { await new Promise(节 => setTimeout(节, 0)); };
const 找选项们 = (): 假节点[] => {
  const 浮层 = 找浮层();
  if (!浮层) return [];
  const 列表 = 浮层.childNodes.find(节 => 节.className.includes('-列表'));
  return 列表 ? 列表.childNodes.filter(节 => 节.className.includes('-选项')) : [];
};

test('浮层定位_下方空间足够时向下展开并按视口夹取', () => {
  const 位置 = 计算浮层位置(
    { 上: 100, 下: 140, 左: 20, 宽: 180 },
    { 宽: 200, 高: 150 },
    { 宽: 800, 高: 600 }
  );
  assert.equal(位置.方向, '下');
  assert.equal(位置.顶, 144);
  assert.equal(位置.左, 20);
});

test('浮层定位_下方不足时向上翻转', () => {
  const 位置 = 计算浮层位置(
    { 上: 500, 下: 540, 左: 20, 宽: 180 },
    { 宽: 200, 高: 150 },
    { 宽: 800, 高: 600 }
  );
  assert.equal(位置.方向, '上');
  assert.equal(位置.顶, 500 - 150 - 4);
});

test('浮层定位_右侧溢出时夹取到视口内', () => {
  const 位置 = 计算浮层位置(
    { 上: 100, 下: 140, 左: 790, 宽: 180 },
    { 宽: 200, 高: 150 },
    { 宽: 800, 高: 600 }
  );
  assert.equal(位置.左, 800 - 200 - 8);
});

test('高亮索引_跳过禁用项并按方向环绕', () => {
  const 选项们 = 建选项(['甲', '乙', '丙'], ['乙']);
  assert.equal(下一个高亮索引(选项们, 0, 1), 2);
  assert.equal(下一个高亮索引(选项们, 2, 1), 0);
  assert.equal(下一个高亮索引(选项们, 0, -1), 2);
  assert.equal(下一个高亮索引(选项们, -1, 1), 0);
  assert.equal(边界高亮索引(选项们, false), 0);
  assert.equal(边界高亮索引(选项们, true), 2);
  assert.equal(边界高亮索引([{ 值: '甲', 文案: '甲', 禁用: true }], false), -1);
});

test('自绘下拉_展开收起更新aria状态并挂载浮层', async () => {
  const 选项们 = 建选项(['甲', '乙']);
  let 当前值 = '甲';
  const 变更记录: string[] = [];
  const 控 = 创建自绘下拉({
    编号: '测试下拉',
    取选项: () => 选项们,
    取值: () => 当前值,
    变更: (选择) => { 变更记录.push(选择.值); 当前值 = 选择.值; }
  });
  assert.equal(控.触发器.getAttribute('role'), 'combobox');
  assert.equal(控.触发器.getAttribute('aria-haspopup'), 'listbox');
  assert.equal(控.触发器.getAttribute('aria-expanded'), 'false');
  控.展开();
  assert.equal(控.已展开(), true);
  assert.equal(控.触发器.getAttribute('aria-expanded'), 'true');
  const 浮层 = 找浮层();
  assert.ok(浮层, '浮层应挂到 body');
  assert.equal(找列表()?.getAttribute('role'), 'listbox');
  assert.equal(找列表()?.id, '测试下拉-列表');
  assert.equal(控.触发器.getAttribute('aria-controls'), '测试下拉-列表');
  assert.equal(找选项们().length, 2);
  assert.equal(控.触发器.getAttribute('aria-activedescendant'), '测试下拉-选项-0');
  控.收起();
  assert.equal(控.已展开(), false);
  assert.equal(控.触发器.getAttribute('aria-expanded'), 'false');
  await 冲刷();
  assert.equal(找浮层(), null);
  assert.equal(变更记录.length, 0);
});

test('自绘下拉_键盘导航跳过禁用并选中回调', async () => {
  const 选项们 = 建选项(['甲', '乙', '丙'], ['乙']);
  let 当前值 = '甲';
  const 变更记录: string[] = [];
  const 控 = 创建自绘下拉({
    编号: '导航下拉',
    取选项: () => 选项们,
    取值: () => 当前值,
    变更: (选择) => { 变更记录.push(选择.值); 当前值 = 选择.值; }
  });
  控.展开();
  控.触发器.dispatchEvent(造事件('keydown', 'ArrowDown'));
  assert.equal(控.触发器.getAttribute('aria-activedescendant'), '导航下拉-选项-2');
  控.触发器.dispatchEvent(造事件('keydown', 'Home'));
  assert.equal(控.触发器.getAttribute('aria-activedescendant'), '导航下拉-选项-0');
  控.触发器.dispatchEvent(造事件('keydown', 'End'));
  assert.equal(控.触发器.getAttribute('aria-activedescendant'), '导航下拉-选项-2');
  控.触发器.dispatchEvent(造事件('keydown', 'Enter'));
  assert.deepEqual(变更记录, ['丙']);
  assert.equal(控.已展开(), false);
  await 冲刷();
  assert.equal(找浮层(), null);
});

test('自绘下拉_退出键关闭并归还焦点到触发器', () => {
  const 控 = 创建自绘下拉({
    编号: '焦点下拉',
    取选项: () => 建选项(['甲']),
    取值: () => '甲',
    变更: () => {}
  });
  控.展开();
  假文档.activeElement = null;
  控.触发器.dispatchEvent(造事件('keydown', 'Escape'));
  assert.equal(控.已展开(), false);
  assert.equal(假文档.activeElement, 控.触发器);
});

test('自绘下拉_外部指针按下关闭浮层', async () => {
  const 控 = 创建自绘下拉({
    编号: '外部下拉',
    取选项: () => 建选项(['甲']),
    取值: () => '甲',
    变更: () => {}
  });
  控.展开();
  const 别处 = new 假节点('div');
  假文档.body.appendChild(别处);
  派发(别处, 造事件('pointerdown', ''));
  assert.equal(控.已展开(), false);
  await 冲刷();
  assert.equal(找浮层(), null);
});

test('自绘下拉_减少动效时既不加动效类也不播放动画', () => {
  系统减少动效 = true;
  try {
    const 控 = 创建自绘下拉({
      编号: '减动下拉',
      取选项: () => 建选项(['甲']),
      取值: () => '甲',
      变更: () => {}
    });
    控.展开();
    const 浮层 = 找浮层();
    assert.ok(浮层);
    assert.equal(浮层?.classList.contains('自绘下拉-动效'), false);
    assert.equal(浮层?.动画调用.length, 0);
    控.收起();
  } finally {
    系统减少动效 = false;
  }
});

test('自绘下拉_开启动效时浮层带动效类并播放进场动画', () => {
  const 控 = 创建自绘下拉({
    编号: '带动下拉',
    取选项: () => 建选项(['甲']),
    取值: () => '甲',
    变更: () => {}
  });
  控.展开();
  const 浮层 = 找浮层();
  assert.equal(浮层?.classList.contains('自绘下拉-动效'), true);
  assert.equal(浮层?.动画调用.length, 1);
  控.收起();
});

test('自绘下拉_遮罩点关闭先阻止默认聚焦再回焦触发器', async () => {
  const 控 = 创建自绘下拉({
    编号: '遮罩下拉',
    取选项: () => 建选项(['甲']),
    取值: () => '甲',
    变更: () => {},
    遮罩: true
  });
  控.展开();
  const 遮罩 = 找遮罩();
  assert.ok(遮罩, '遮罩应挂到 body');
  const 事件 = 造事件('pointerdown', '');
  假文档.activeElement = null;
  派发(遮罩, 事件);
  assert.equal(事件.defaultPrevented, true, '遮罩 pointerdown 必须先 preventDefault，避免焦点掉到 body');
  assert.equal(控.已展开(), false, '点遮罩要关闭浮层');
  await 冲刷();
  assert.equal(找浮层(), null);
  assert.equal(假文档.activeElement, 控.触发器, '遮罩关闭后焦点回到触发器');
});

test('自绘下拉_应用内减少动效轨道让浮层瞬切', () => {
  假文档.documentElement.setAttribute('data-reduce-motion', 'reduce');
  try {
    const 控 = 创建自绘下拉({
      编号: '内减下拉',
      取选项: () => 建选项(['甲']),
      取值: () => '甲',
      变更: () => {}
    });
    控.展开();
    const 浮层 = 找浮层();
    assert.equal(浮层?.classList.contains('自绘下拉-动效'), false, '应用内减少动效时不得加动效类');
    assert.equal(浮层?.动画调用.length, 0, '应用内减少动效时不得播放动画');
    控.收起();
  } finally {
    假文档.documentElement.removeAttribute('data-reduce-motion');
  }
});

test('自绘下拉_键盘全流程方向键展开移动选中并收净浮层', async () => {
  const 选项们 = 建选项(['甲', '乙', '丙']);
  let 当前值 = '甲';
  const 控 = 创建自绘下拉({
    编号: '键盘流程',
    取选项: () => 选项们,
    取值: () => 当前值,
    变更: (选择) => { 当前值 = 选择.值; }
  });
  assert.equal(找浮层(), null);
  控.触发器.dispatchEvent(造事件('keydown', 'ArrowDown'));
  assert.equal(控.已展开(), true, 'ArrowDown 必须展开下拉');
  assert.ok(找浮层(), '展开后浮层必须挂到 body');
  控.触发器.dispatchEvent(造事件('keydown', 'ArrowDown'));
  assert.equal(控.触发器.getAttribute('aria-activedescendant'), '键盘流程-选项-1', '第二次 ArrowDown 必须移动高亮');
  控.触发器.dispatchEvent(造事件('keydown', 'Enter'));
  assert.equal(当前值, '乙', 'Enter 必须选中高亮项');
  assert.equal(控.已展开(), false);
  await 冲刷();
  assert.equal(找浮层(), null, '选中后浮层必须从 body 移除');
  控.触发器.dispatchEvent(造事件('keydown', 'ArrowDown'));
  assert.equal(控.已展开(), true);
  const 退出 = 造事件('keydown', 'Escape');
  控.触发器.dispatchEvent(退出);
  assert.equal(退出.defaultPrevented, true, '退出键归下拉自己消费');
  assert.equal(控.已展开(), false);
  assert.equal(假文档.activeElement, 控.触发器, '退出后焦点回到触发器');
  await 冲刷();
  assert.equal(假文档.body.childNodes.some(节 => 节.id.endsWith('-浮层')), false, '退出后 body 上不得留孤儿浮层');
});

test('自绘下拉_只接管展开后的触发器与浮层并可批量收起', async () => {
  const 控 = 创建自绘下拉({
    编号: '接管下拉',
    取选项: () => 建选项(['甲', '乙']),
    取值: () => '甲',
    变更: () => {}
  });
  const 别处 = new 假节点('div');
  假文档.body.appendChild(别处);
  assert.equal(下拉接管事件(控.触发器), false, '未展开时不接管事件');
  assert.equal(收起全部下拉(), 0);
  控.展开();
  assert.equal(下拉接管事件(控.触发器), true);
  assert.equal(下拉接管事件(找浮层()), true);
  assert.equal(下拉接管事件(找列表()), true);
  assert.equal(下拉接管事件(别处), false, '浮层外的目标不归下拉接管');
  assert.equal(有展开下拉(), true);
  assert.equal(收起全部下拉(), 1);
  assert.equal(控.已展开(), false);
  assert.equal(有展开下拉(), false);
  assert.equal(控.触发器.getAttribute('aria-expanded'), 'false');
  await 冲刷();
  assert.equal(找浮层(), null, '批量收起后浮层不得留在 body');
});

test('自绘下拉源码_不含原生select创建且键盘语义齐全', () => {
  const 源码 = readFileSync(`${项目根}client/ui/自绘下拉.ts`, 'utf8');
  assert.equal(源码.includes("createElement('select')"), false, '自绘下拉内部也不得保留原生 select');
  assert.ok(源码.includes("'aria-activedescendant'"));
  assert.ok(源码.includes("'aria-expanded'"));
  assert.ok(源码.includes("'aria-selected'"));
  assert.ok(源码.includes('ArrowDown'));
  assert.ok(源码.includes('Home'));
  assert.ok(源码.includes('End'));
  assert.ok(源码.includes('Escape'));
  assert.ok(源码.includes('scrollIntoView'));
});
