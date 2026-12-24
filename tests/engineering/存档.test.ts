import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import type { 存档内容 } from '../../shared/domain/存档.js';
import type { 存档世界 } from '../../client/gameplay/存档.js';

class 假元素 {}

type 假节点 = {
  标签: string;
  id: string;
  className: string;
  textContent: string;
  disabled: boolean;
  hidden: boolean;
  dataset: Record<string, string>;
  style: Record<string, string>;
  属性: Record<string, string>;
  子节点: 假节点[];
  监听: Map<string, Set<(事件?: unknown) => void>>;
  classList: { add(...名: string[]): void; remove(...名: string[]): void; contains(名: string): boolean; toggle(名: string, 强制?: boolean): boolean };
  setAttribute(名: string, 值: string): void;
  getAttribute(名: string): string | null;
  appendChild(子: 假节点): 假节点;
  append(...子: 假节点[]): void;
  replaceChildren(...子: 假节点[]): void;
  remove(): void;
  addEventListener(类: string, 函数: (事件?: unknown) => void): void;
  removeEventListener(类: string, 函数: (事件?: unknown) => void): void;
  click(): void;
  querySelectorAll(选择器: string): 假节点[];
  querySelector(选择器: string): 假节点 | null;
  文本(): string;
};

function 匹配选择器(节点: 假节点, 选择器: string): boolean {
  for (const 部分 of 选择器.split(',')) {
    const 选择 = 部分.trim();
    if (!选择) continue;
    const 排除禁用 = 选择.includes(':not(:disabled)');
    const 基础 = 选择.replace(':not(:disabled)', '');
    if (排除禁用 && 节点.disabled) continue;
    const 标记 = /^[a-zA-Z][a-zA-Z0-9]*/.exec(基础);
    if (标记 && 节点.标签 !== 标记[0]) continue;
    let 通过 = true;
    for (const 片段 of 基础.match(/[.#][\w-]+|\[[^\]]*\]/g) ?? []) {
      if (片段.startsWith('.')) {
        if (!节点.classList.contains(片段.slice(1))) { 通过 = false; break; }
      } else if (片段.startsWith('#')) {
        if (节点.id !== 片段.slice(1)) { 通过 = false; break; }
      } else {
        const 内容 = 片段.slice(1, -1);
        const 等号 = 内容.indexOf('=');
        if (等号 < 0) {
          if (节点.getAttribute(内容) === null) { 通过 = false; break; }
        } else {
          const 名 = 内容.slice(0, 等号).trim();
          const 值 = 内容.slice(等号 + 1).trim().replace(/^["']|["']$/g, '');
          if (节点.getAttribute(名) !== 值) { 通过 = false; break; }
        }
      }
    }
    if (通过) return true;
  }
  return false;
}

function 建假节点(标签: string): 假节点 {
  const 节点: 假节点 = {
    标签,
    id: '',
    className: '',
    textContent: '',
    disabled: false,
    hidden: false,
    dataset: {},
    style: {},
    属性: {},
    子节点: [],
    监听: new Map(),
    classList: {
      add(...名: string[]): void {
        const 现有 = 节点.className.split(' ').filter(项 => 项.length > 0);
        for (const 项 of 名) if (!现有.includes(项)) 现有.push(项);
        节点.className = 现有.join(' ');
      },
      remove(...名: string[]): void {
        节点.className = 节点.className.split(' ').filter(项 => 项.length > 0 && !名.includes(项)).join(' ');
      },
      contains(名: string): boolean {
        return 节点.className.split(' ').includes(名);
      },
      toggle(名: string, 强制?: boolean): boolean {
        const 有 = 节点.classList.contains(名);
        const 结果 = 强制 === undefined ? !有 : 强制;
        if (结果) 节点.classList.add(名); else 节点.classList.remove(名);
        return 结果;
      }
    },
    setAttribute(名: string, 值: string): void { 节点.属性[名] = String(值); },
    getAttribute(名: string): string | null { return 名 in 节点.属性 ? 节点.属性[名] : null; },
    appendChild(子: 假节点): 假节点 { 节点.子节点.push(子); return 子; },
    append(...子: 假节点[]): void { 节点.子节点.push(...子); },
    replaceChildren(...子: 假节点[]): void { 节点.子节点 = [...子]; },
    remove(): void {},
    addEventListener(类: string, 函数: (事件?: unknown) => void): void {
      if (!节点.监听.has(类)) 节点.监听.set(类, new Set());
      节点.监听.get(类)!.add(函数);
    },
    removeEventListener(类: string, 函数: (事件?: unknown) => void): void { 节点.监听.get(类)?.delete(函数); },
    click(): void {
      for (const 函数 of [...(节点.监听.get('click') ?? [])]) 函数({ type: 'click', target: 节点 });
    },
    querySelectorAll(选择器: string): 假节点[] {
      const 结果: 假节点[] = [];
      const 收集 = (父: 假节点): void => {
        for (const 子 of 父.子节点) {
          if (匹配选择器(子, 选择器)) 结果.push(子);
          收集(子);
        }
      };
      收集(节点);
      return 结果;
    },
    querySelector(选择器: string): 假节点 | null { return 节点.querySelectorAll(选择器)[0] ?? null; },
    文本(): string { return 节点.textContent + 节点.子节点.map(子 => 子.文本()).join(''); }
  };
  Object.setPrototypeOf(节点, 假元素.prototype);
  return 节点;
}

const 本地 = new Map<string, string>();
Object.defineProperty(globalThis, 'localStorage', {
  configurable: true,
  value: {
    getItem: (键: string) => 本地.get(键) ?? null,
    setItem: (键: string, 值: string) => { 本地.set(键, String(值)); },
    removeItem: (键: string) => { 本地.delete(键); },
    key: (序: number) => [...本地.keys()][序] ?? null,
    get length(): number { return 本地.size; }
  }
});
const 监听 = new Map<string, Set<(事件: unknown) => void>>();
Object.defineProperty(globalThis, 'window', {
  configurable: true,
  value: {
    addEventListener(类型: string, 函数: (事件: unknown) => void) {
      if (!监听.has(类型)) 监听.set(类型, new Set());
      监听.get(类型)!.add(函数);
    },
    removeEventListener(类型: string, 函数: (事件: unknown) => void) { 监听.get(类型)?.delete(函数); },
    dispatchEvent(事件: unknown) {
      for (const 函数 of [...(监听.get(String((事件 as { type?: string })?.type)) ?? [])]) 函数(事件);
      return true;
    }
  }
});
const 文档体 = 建假节点('body');
Object.defineProperty(globalThis, 'HTMLElement', { configurable: true, value: 假元素 });
Object.defineProperty(globalThis, 'document', {
  configurable: true,
  value: {
    hidden: false,
    body: 文档体,
    head: 建假节点('head'),
    activeElement: null,
    addEventListener() {},
    removeEventListener() {},
    getElementById: () => null,
    createElement: (标签: string) => 建假节点(标签)
  }
});

const {
  存档版本, 存档槽位数量, 槽位清单, 自动存档槽位, 是槽位,
  校验和, 序列化存档, 解析存档, 规范化内容, 摘要, 比较五项, 格式化时长, 格式化游戏时间, 错误文案键
} = await import('../../shared/domain/存档.js');
const {
  采集状态, 恢复状态, 应用探索存档, 取探索表, 登记探索, 成就实例, 完成度实例,
  解析恢复事件, 回收拒原因键, 请求服务端恢复, 请求服务端保存, 清理旧本地存档
} = await import('../../client/gameplay/存档.js');
const { 游戏存档项定义, 游戏任务项定义 } = await import('../../shared/domain/暂停菜单结构.js');
const { 暂停页签定义, 下一个暂停页签 } = await import('../../shared/domain/暂停菜单结构.js');
const { 槽位显示, 存档界面 } = await import('../../client/ui/存档界面.js');
const { 成就面板, 领取按钮状态 } = await import('../../client/ui/成就面板.js');
const { 空成就状态 } = await import('../../shared/domain/成就领域.js');
const { 取文本 } = await import('../../client/locales/index.js');
const 项目根 = fileURLToPath(new URL('../../', import.meta.url));

const 读源码 = (相对: string) => readFileSync(join(项目根, 相对), 'utf8');

function 客户端源码文件(目录: string = join(项目根, 'client')): string[] {
  const 结果: string[] = [];
  for (const 项 of readdirSync(目录)) {
    const 路径 = join(目录, 项);
    if (statSync(路径).isDirectory()) { 结果.push(...客户端源码文件(路径)); continue; }
    if (!/\.(ts|js)$/.test(项)) continue;
    结果.push(路径);
  }
  return 结果;
}

function 假节点们(容器: HTMLElement, 选择器: string): 假节点[] {
  return (容器 as unknown as { querySelectorAll(选择器: string): 假节点[] }).querySelectorAll(选择器);
}

function 样例内容(覆盖: Partial<存档内容> = {}): 存档内容 {
  return {
    角色: 'lucia',
    位置: { x: 120.5, y: 1.2, z: -340.25 },
    朝向: 1.57,
    现金: 48250,
    银行: 120000,
    武器: { pistol: { magazine: 12, reserve: 30 }, rifle: { magazine: 0, reserve: 90 } },
    当前武器: 'pistol',
    任务进度: [{ id: 'welcome-vice-city', 状态: '进行中', 步骤: 2 }],
    原生任务存档: { 版本: 1, 活动任务: 'welcome-vice-city', 任务: {}, 已错过: [] },
    物品栏: [{ 物品: 'pistol', 数量: 42 }, { 物品: 'rifle', 数量: 90 }],
    收藏: ['海螺-01', '海螺-02', '明信片-07'],
    载具: 'veh-88',
    游玩秒数: 11520,
    游戏时间分钟: 545,
    进度: 37,
    地名: '光明广场',
    ...覆盖
  };
}

type 假世界状态 = {
  现金: number;
  任务: unknown[];
  物品: unknown[];
  收藏: string[];
  载具: string;
  x: number;
  y: number;
  z: number;
  朝向: number;
};

function 造假世界(): 存档世界 & { 状态: 假世界状态 } {
  const 状态 = {
    现金: 0,
    任务: [] as unknown[],
    物品: [] as unknown[],
    收藏: [] as string[],
    载具: '',
    x: 0,
    z: 0,
    y: 0,
    朝向: 0
  };
  const 世界 = {
    状态,
    取角色: () => 'lucia',
    取位置: () => ({ x: 状态.x, y: 状态.y, z: 状态.z, 朝向: 状态.朝向 }),
    取现金: () => 状态.现金,
    设现金: (值: number) => { 状态.现金 = 值; return true; },
    取银行: () => 0,
    取武器: () => ({ pistol: { magazine: 1, reserve: 2 } }),
    取当前武器: () => 'pistol',
    取任务进度: () => 状态.任务 as 存档内容['任务进度'],
    设任务进度: (项: 存档内容['任务进度']) => { 状态.任务 = 项; return true; },
    取物品栏: () => 状态.物品 as 存档内容['物品栏'],
    设物品栏: (项: 存档内容['物品栏']) => { 状态.物品 = 项; return true; },
    取收藏: () => 状态.收藏,
    设收藏: (项: string[]) => { 状态.收藏 = 项; return true; },
    取载具: () => 状态.载具,
    设载具: (编号: string) => { 状态.载具 = 编号; return true; },
    取游玩秒数: () => 100,
    取游戏时间分钟: () => 600,
    取进度: () => 12,
    取地名: () => '塔楼大道'
  };
  return 世界 as unknown as 存档世界 & { 状态: typeof 状态 };
}
test('存档格式_序列化后解析拿到同一份内容', () => {
  const 内容 = 样例内容();
  const 文本 = 序列化存档(内容, 1_800_000_000_000);
  const 结果 = 解析存档(文本);
  assert.equal(结果.成功, true);
  if (!结果.成功) return;
  assert.equal(结果.存档.版本, 存档版本);
  assert.equal(结果.存档.保存时间, 1_800_000_000_000);
  assert.deepEqual(结果.存档.内容, 内容);
});

test('存档格式_校验和不覆盖内容后拒绝', () => {
  const 文本 = 序列化存档(样例内容());
  const 篡改 = 文本.replace('48250', '99999');
  const 结果 = 解析存档(篡改);
  assert.equal(结果.成功, false);
  if (结果.成功) return;
  assert.equal(结果.原因, '校验不符');
  assert.equal(错误文案键(结果.原因), '存档.错误.校验不符');
});

test('存档格式_缺版本与版本过新过旧分别拒绝', () => {
  const 内容 = 样例内容();
  const 无版本 = JSON.parse(序列化存档(内容));
  delete 无版本.版本;
  assert.equal(解析存档(JSON.stringify(无版本)).成功, false);
  const 缺 = 解析存档(JSON.stringify(无版本));
  if (!缺.成功) assert.equal(缺.原因, '缺版本');
  const 未来 = 解析存档(JSON.stringify({ 版本: 存档版本 + 1, 保存时间: 0, 校验: 校验和(JSON.stringify(内容)), 内容 }));
  if (!未来.成功) assert.equal(未来.原因, '版本过新');
  const 古老 = 解析存档(JSON.stringify({ 版本: 0, 保存时间: 0, 校验: 校验和(JSON.stringify(内容)), 内容 }));
  if (!古老.成功) assert.equal(古老.原因, '版本过旧');
  assert.equal(错误文案键('版本过新'), '存档.错误.版本过新');
});

test('存档格式_坏文本与缺字段分别拒绝', () => {
  const 坏 = 解析存档('{不是 json');
  if (!坏.成功) assert.equal(坏.原因, '格式');
  assert.equal(解析存档('').成功, false);
  const 缺位置 = 规范化内容({ 现金: 10 });
  assert.equal(缺位置, null);
  const 内嵌 = { 版本: 1, 保存时间: 0, 内容: { 现金: 1 } };
  const 结果 = 解析存档(JSON.stringify({ ...内嵌, 校验: 校验和(JSON.stringify(内嵌.内容)) }));
  if (!结果.成功) assert.equal(结果.原因, '字段缺失');
});

test('存档规范化_负现金归零_进度夹到一百_非法项过滤', () => {
  const 结果 = 规范化内容({
    位置: { x: 1, y: 0, z: 2 },
    现金: -50,
    进度: 250,
    任务进度: [{ id: '', 状态: '进行中' }, { id: 'm1', 状态: '已完成', 步骤: 3.9 }],
    物品栏: [{ 物品: '', 数量: 3 }, { 物品: 'pistol', 数量: 2.2 }],
    收藏: ['', 'a', 7]
  });
  assert.ok(结果);
  if (!结果) return;
  assert.equal(结果.现金, 0);
  assert.equal(结果.进度, 100);
  assert.deepEqual(结果.任务进度, [{ id: 'm1', 状态: '已完成', 步骤: 3 }]);
  assert.deepEqual(结果.物品栏, [{ 物品: 'pistol', 数量: 2 }]);
  assert.deepEqual(结果.收藏, ['a']);
});

test('存档摘要_时长与游戏时间格式', () => {
  assert.equal(格式化时长(11520), '3:12');
  assert.equal(格式化时长(95), '1:35');
  assert.equal(格式化游戏时间(545), '09:05');
  assert.equal(格式化游戏时间(1500), '01:00');
  const 摘要值 = 摘要(样例内容());
  assert.equal(摘要值.角色, 'LUCIA');
  assert.equal(摘要值.游玩时长, '3:12');
  assert.equal(摘要值.进度, '37%');
  assert.equal(摘要值.地名, '光明广场');
});

test('存档比较_五项一致时无差异', () => {
  const 甲 = 样例内容();
  const 乙 = 样例内容();
  const 结果 = 比较五项(甲, 乙);
  assert.equal(结果.一致, true);
  assert.deepEqual(结果.差异, []);
});

test('存档比较_现金或物品或收藏变化都能被点名', () => {
  const 期望 = 样例内容();
  assert.deepEqual(比较五项(期望, 样例内容({ 现金: 1 })).差异.map(项 => 项.字段), ['现金']);
  assert.deepEqual(比较五项(期望, 样例内容({ 物品栏: [{ 物品: 'pistol', 数量: 1 }] })).差异.map(项 => 项.字段), ['物品栏']);
  assert.deepEqual(比较五项(期望, 样例内容({ 收藏: [] })).差异.map(项 => 项.字段), ['收藏']);
  assert.deepEqual(比较五项(期望, 样例内容({ 任务进度: [] })).差异.map(项 => 项.字段), ['任务进度']);
  assert.deepEqual(比较五项(期望, 样例内容({ 位置: { x: 0, y: 0, z: 0 } })).差异.map(项 => 项.字段), ['位置']);
});

test('存档槽位_三种手动位与自动位都在白名单内', () => {
  assert.equal(存档槽位数量, 3);
  assert.deepEqual([...槽位清单], ['1', '2', '3', 自动存档槽位]);
  assert.equal(是槽位('1'), true);
  assert.equal(是槽位(自动存档槽位), true);
  assert.equal(是槽位('4'), false);
});

test('本地存档_客户端运行时不再往 localStorage 写任何东西', () => {
  本地.clear();
  const 世界 = 造假世界();
  世界.状态.x = 12;
  世界.状态.z = -34;
  采集状态(世界);
  恢复状态(样例内容(), 世界);
  恢复状态(样例内容(), 世界);
  assert.deepEqual([...本地.keys()], [], '客户端存档链路不得写 localStorage');
});

test('本地存档_客户端源码里没有本地完整进度写路径', () => {
  const 源码 = 读源码('client/gameplay/存档.ts');
  assert.equal(源码.includes('.setItem('), false, '存档.ts 不得再写 localStorage');
  assert.equal(源码.includes('安装自动存档'), false, '每 8 秒自动存档必须删除');
  assert.equal(源码.includes('写档'), false);
  assert.equal(源码.includes('临时键'), false);
  const 界面 = 读源码('client/ui/存档界面.ts');
  assert.equal(界面.includes('localStorage'), false, '存档界面不得再碰 localStorage');
  const 暂停 = 读源码('client/ui/暂停菜单.ts');
  assert.equal(暂停.includes('安装自动存档'), false, '暂停菜单不得再装自动存档');
  assert.equal(暂停.includes('建本地存储'), false);
  assert.equal(暂停.includes('.setItem('), false, '暂停菜单不得写 localStorage');
});

test('本地存档_整个客户端树里不得再把进度写进本地键', () => {
  const 禁用前缀 = ['leonida.save.', 'leonida.achievement.'];
  const 命中: string[] = [];
  const 出现文件 = new Set<string>();
  for (const 路径 of 客户端源码文件()) {
    const 源码 = readFileSync(路径, 'utf8');
    const 相对 = 路径.replace(项目根, '').replace(/\\/g, '/');
    for (const 片段 of 源码.match(/(?:localStorage|sessionStorage)\.(?:setItem|removeItem)\([^;]*;/g) ?? []) {
      for (const 前缀 of 禁用前缀) {
        if (片段.includes(前缀)) 命中.push(相对 + ': ' + 前缀);
      }
    }
    for (const 前缀 of 禁用前缀) {
      if (源码.includes(前缀)) 出现文件.add(相对);
    }
  }
  assert.deepEqual(命中, [], '本地存档与成就解锁键不得出现在任何本地写入调用里');
  assert.deepEqual([...出现文件], ['client/gameplay/存档.ts'], '旧键名只允许出现在一次性清理的常量里');
});

test('本地存档_写集内没有任何 localStorage 写入调用', () => {
  const 写集 = [
    'client/gameplay/世界客户端.ts',
    'client/gameplay/存档.ts',
    'client/ui/存档界面.ts',
    'client/ui/暂停菜单.ts',
    'client/world/js/玩法交互.js',
    'client/world/js/世界地图.js'
  ];
  const 命中: string[] = [];
  for (const 相对 of 写集) {
    const 源码 = 读源码(相对);
    for (const 片段 of 源码.match(/(?:localStorage|sessionStorage)\.setItem\([^;]*;/g) ?? []) {
      命中.push(相对 + ': ' + 片段.slice(0, 80));
    }
  }
  assert.deepEqual(命中, [], '写集内不得出现 localStorage 写入调用');
});

test('本地存档_写集内的本地删除只允许出现在旧键清理与会话续接标记', () => {
  const 写集 = [
    'client/gameplay/世界客户端.ts',
    'client/gameplay/存档.ts',
    'client/ui/存档界面.ts',
    'client/ui/暂停菜单.ts',
    'client/world/js/玩法交互.js',
    'client/world/js/世界地图.js'
  ];
  const 删除点: string[] = [];
  for (const 相对 of 写集) {
    const 源码 = 读源码(相对);
    for (const 匹配 of 源码.matchAll(/(?:localStorage|sessionStorage)\.removeItem\(([^)]*)\)/g)) {
      删除点.push(相对 + ': ' + 匹配[1].trim());
    }
  }
  const 允许 = 删除点.filter((项) => 项.includes('存档.ts') || 项.includes('leonida.resume'));
  assert.deepEqual(删除点, 允许, '删除调用只允许出现在旧本地键清理与会话续接标记');
  assert.equal(删除点.some((项) => 项.includes('leonida.服装')), false, '不得删除衣柜的服装缓存');
});

test('旧本地存档_一次性清掉旧键且不动设备级偏好与其他单元的键', () => {
  本地.clear();
  本地.set('leonida.save.v1.1', '{"内容":1}');
  本地.set('leonida.save.v1.1.tmp', '{"内容":1}');
  本地.set('leonida.achievement.titles', '["称号-海滨新星"]');
  本地.set('leonida.profile', '{"character":"jason"}');
  本地.set('leonida.audio', '{"音量":1}');
  本地.set('leonida.input.mouse', '{}');
  本地.set('leonida.language', 'zh-CN');
  本地.set('leonida.quality', 'high');
  本地.set('leonida.character', 'jason');
  本地.set('leonida.服装', '{"当前":"lucia"}');
  const 删除 = 清理旧本地存档().sort();
  assert.deepEqual(删除, ['leonida.achievement.titles', 'leonida.profile', 'leonida.save.v1.1', 'leonida.save.v1.1.tmp']);
  for (const 保留 of ['leonida.audio', 'leonida.input.mouse', 'leonida.language', 'leonida.quality', 'leonida.character', 'leonida.服装']) {
    assert.equal(本地.has(保留), true, '设备级或他单元的键不得被清理：' + 保留);
  }
});

test('旧本地存档_清理在暂停菜单启动时被调用', () => {
  const 源码 = 读源码('client/ui/暂停菜单.ts');
  assert.ok(源码.includes('清理旧本地存档'), '客户端启动必须清理一次旧本地存档键');
  const 存档源码 = 读源码('client/gameplay/存档.ts');
  assert.ok(存档源码.includes('旧本地存档键前缀'));
  assert.ok(存档源码.includes('旧本地孤立键'));
});

test('本地存档_客户端不再把现金武器物品收藏载具位置写进 localStorage', () => {
  const 禁用字段 = ['现金', '武器', '物品栏', '收藏', '载具', '位置'];
  const 写集 = [
    'client/gameplay/存档.ts',
    'client/gameplay/世界客户端.ts',
    'client/ui/存档界面.ts',
    'client/ui/暂停菜单.ts',
    'client/world/js/玩法交互.js',
    'client/world/js/世界地图.js'
  ];
  const 命中: string[] = [];
  for (const 相对 of 写集) {
    const 源码 = 读源码(相对);
    for (const 片段 of 源码.match(/(?:localStorage|sessionStorage)\.(?:setItem|removeItem)\([^;]*;/g) ?? []) {
      for (const 字段 of 禁用字段) {
        if (片段.includes(字段)) 命中.push(相对 + ': ' + 字段);
      }
    }
  }
  assert.deepEqual(命中, [], '写集内不得出现完整进度的本地写入');
});
test('采集_从世界读出位置与五项', () => {
  const 世界 = 造假世界();
  世界.状态.现金 = 777;
  世界.状态.任务 = [{ id: 'm1', 状态: '进行中', 步骤: 1 }];
  世界.状态.物品 = [{ 物品: 'pistol', 数量: 5 }];
  世界.状态.收藏 = ['a', 'b'];
  世界.状态.载具 = 'veh-1';
  世界.状态.x = 10;
  世界.状态.z = -20;
  const 内容 = 采集状态(世界, 480);
  assert.ok(内容);
  if (!内容) return;
  assert.deepEqual(内容.位置, { x: 10, y: 0, z: -20 });
  assert.equal(内容.现金, 777);
  assert.equal(内容.游戏时间分钟, 480);
  assert.equal(内容.载具, 'veh-1');
});

test('恢复_服务端权威字段回不来时明确列出而不是假装成功', () => {
  const 世界 = 造假世界();
  const 只读世界: 存档世界 = {
    ...世界,
    设现金: () => false,
    设任务进度: () => false,
    设物品栏: () => false,
    设收藏: () => false,
    设载具: () => false
  };
  const 报告 = 恢复状态(样例内容(), 只读世界);
  assert.equal(报告.成功, false);
  assert.deepEqual(报告.已恢复, []);
  assert.deepEqual(报告.未恢复.map(项 => 项.字段), ['现金', '任务进度', '物品栏', '收藏', '载具']);
  assert.ok(报告.未恢复.every(项 => 项.原因.includes('服务端')));
});

test('恢复_写入抛错的字段记为恢复出错不影响其他字段', () => {
  const 世界 = 造假世界();
  const 抛错世界: 存档世界 = {
    ...世界,
    设现金: () => { throw new Error('权威拒绝'); },
    设收藏: () => { throw new Error('权威拒绝'); }
  };
  const 报告 = 恢复状态(样例内容(), 抛错世界);
  assert.deepEqual(报告.未恢复.map(项 => 项.字段), ['现金', '收藏']);
  assert.ok(报告.未恢复.every(项 => 项.原因 === '恢复出错'));
});

test('恢复_读档不再把玩家移动到旧槽位置', () => {
  let 动过 = false;
  const 世界 = 造假世界() as unknown as 存档世界 & { 移动到?: () => boolean };
  世界.移动到 = () => { 动过 = true; return true; };
  恢复状态(样例内容({ 位置: { x: 999, y: 0, z: -999 } }), 世界);
  assert.equal(动过, false, '客户端读档不得移动玩家');
  const 存档源码 = 读源码('client/gameplay/存档.ts');
  assert.equal(存档源码.includes('移动到'), false, '存档模块不得再保留移动玩家的能力');
  const 界面源码 = 读源码('client/ui/存档界面.ts');
  assert.equal(界面源码.includes('移动到'), false, '存档界面不得再移动玩家');
});

test('暂停菜单_存档入口挂在游戏页签而非独立存档页签', () => {
  const 编号表: string[] = 暂停页签定义.map(项 => 项.编号);
  assert.deepEqual(编号表, ['地图', '游戏', '商店', '帮助', '摄影棚', '设置']);
  assert.equal(编号表.includes('存档'), false);
  assert.equal(下一个暂停页签('设置', 1), '地图');
  assert.deepEqual(游戏存档项定义.map(项 => 项.编号), ['保存游戏', '加载游戏', '新游戏']);
  assert.deepEqual(游戏任务项定义.map(项 => 项.编号), ['重试检查点', '重启任务', '放弃任务']);
  const 暂停面板 = readFileSync(项目根 + 'client/ui/界面/暂停/暂停面板.vue', 'utf8');
  const 存档槽 = readFileSync(项目根 + 'client/ui/界面/暂停/存档槽.vue', 'utf8');
  const 游戏页 = 暂停面板.slice(暂停面板.indexOf('id="pause-page-游戏"'), 暂停面板.indexOf('id="pause-page-商店"')) + 存档槽;
  assert.ok(游戏页.includes('id="pause-save-slots"'), '存档槽位必须落在游戏页');
});

test('槽位显示_服务端回执与未确认槽位两种呈现', () => {
  const 空 = 槽位显示({ 槽位: '1', 摘要文本: 取文本('存档.服务端槽位'), 空: true });
  assert.equal(空.空, true);
  assert.ok(空.摘要文本.length > 0, '未确认的槽位也要有服务端提示，不能是空白卡片');
  const 有 = 槽位显示({ 槽位: '2', 摘要文本: '服务端已恢复存档位 2的 位置、现金', 空: false });
  assert.equal(有.空, false);
  assert.ok(有.摘要文本.includes('服务端已恢复'));
});

test('暂停菜单_页面里有继续地图离开入口且设置是官方页签', () => {
  const 暂停面板 = readFileSync(项目根 + 'client/ui/界面/暂停/暂停面板.vue', 'utf8');
  assert.ok(暂停面板.includes('id="pause-tab-settings"'), '官方设置页签必须存在');
  for (const id of ['pause-resume', 'pause-open-map', 'pause-logout', 'pause-tab-game']) {
    assert.ok(暂停面板.includes('id="' + id + '"'), '缺少入口 ' + id);
  }
});

test('存档界面_操作按钮都带动作标记便于手柄确认', () => {
  const 源码 = 读源码('client/ui/存档界面.ts');
  for (const 动作 of ['存档', '读档']) {
    assert.ok(源码.includes("'data-存档动作': '" + 动作 + "'"), '缺少动作 ' + 动作);
  }
  assert.equal(源码.includes("'data-存档动作': '删除'"), false, '没有服务端删除协议就不许留删除入口');
  assert.ok(源码.includes('移动焦点'));
});

test('服务端恢复_只发槽位意图并带回执', () => {
  const 发出: Array<{ 动作: string; 参数?: Record<string, unknown> }> = [];
  (globalThis as unknown as { __leonidaWorld?: unknown }).__leonidaWorld = {
    发送(动作: string, 参数?: Record<string, unknown>) { 发出.push({ 动作, 参数 }); }
  };
  assert.equal(请求服务端恢复('1'), true);
  assert.equal(发出.length, 1);
  assert.equal(发出[0].动作, 'save:load');
  assert.deepEqual(发出[0].参数, { 槽位: '1' });
  const 通知 = 解析恢复事件({ detail: { type: 'save:loaded', payload: { 恢复: ['位置', '现金', '武器', '收藏', '任务进度'], 降级: [], 越权: ['现金'], 现金: 48250 } } });
  assert.deepEqual(通知, { 种类: '成功', 回执: { 恢复: ['位置', '现金', '武器', '收藏', '任务进度'], 降级: [], 拒绝: ['现金'], 现金: 48250 } });
  delete (globalThis as unknown as { __leonidaWorld?: unknown }).__leonidaWorld;
});

test('服务端恢复_回执保留服务端的恢复来源标记', () => {
  const 本地升级 = 解析恢复事件({ detail: { type: 'save:loaded', payload: { 恢复: ['位置'], 降级: [], 越权: [], 现金: 1, 权威: '本地升级' } } });
  assert.ok(本地升级 && 本地升级.种类 === '成功');
  if (本地升级?.种类 !== '成功') return;
  assert.equal(本地升级.回执.权威, '本地升级');
  const 服务端 = 解析恢复事件({ detail: { type: 'save:loaded', payload: { 恢复: ['位置'], 降级: [], 越权: [], 现金: 1, 权威: '服务端' } } });
  assert.ok(服务端 && 服务端.种类 === '成功');
  if (服务端?.种类 === '成功') assert.equal(服务端.回执.权威, '服务端');
});

test('服务端保存_只发请求落库不带任何载荷', () => {
  const 发出: Array<{ 动作: string; 参数?: Record<string, unknown> }> = [];
  (globalThis as unknown as { __leonidaWorld?: unknown }).__leonidaWorld = {
    发送(动作: string, 参数?: Record<string, unknown>) { 发出.push({ 动作, 参数 }); }
  };
  assert.equal(请求服务端保存('2'), true);
  assert.equal(发出.length, 1);
  assert.equal(发出[0].动作, 'save:save');
  assert.deepEqual(发出[0].参数, { 槽位: '2' });
  const 参数 = 发出[0].参数 ?? {};
  for (const 字段 of ['位置', '朝向', '当前武器', '任务进度', '游玩秒数', '地名', '成就', '完成度', '服装', '室内探索', '载具收集', '地名探索']) {
    assert.equal(Object.hasOwn(参数, 字段), false, 'save:save 不得再带 ' + 字段);
  }
  delete (globalThis as unknown as { __leonidaWorld?: unknown }).__leonidaWorld;
});

test('存档界面_保存与读取都只发槽位意图', () => {
  const 发出: Array<{ 动作: string; 参数?: Record<string, unknown> }> = [];
  (globalThis as unknown as { __leonidaWorld?: unknown }).__leonidaWorld = {
    发送(动作: string, 参数?: Record<string, unknown>) { 发出.push({ 动作, 参数 }); }
  };
  const 界面 = new 存档界面();
  界面.保存('1');
  界面.读取('1');
  assert.deepEqual(发出.map(项 => 项.动作), ['save:save', 'save:load']);
  assert.deepEqual(发出[0].参数, { 槽位: '1' });
  assert.deepEqual(发出[1].参数, { 槽位: '1' });
  delete (globalThis as unknown as { __leonidaWorld?: unknown }).__leonidaWorld;
});

test('存档回执_非槽位恢复不得渲染已恢复语义', () => {
  const 通知 = 解析恢复事件({ detail: { type: 'save:loaded', payload: { 恢复: ['位置', '朝向', '现金'], 降级: [], 越权: [], 现金: 100, 权威: '本地升级' } } });
  assert.ok(通知 && 通知.种类 === '成功');
  if (通知?.种类 !== '成功') return;
  const 文案 = new 存档界面().回执文案(通知, '1', '读取');
  assert.equal(文案.includes('已恢复'), false, '空槽位不得宣告已恢复');
  assert.equal(文案.includes('位置'), false, '空槽位不得把当前状态说成存档内容');
  assert.equal(文案.includes('现金'), false, '空槽位不得把当前状态说成存档内容');
});

test('存档回执_服务端槽位恢复才宣告已恢复', () => {
  const 通知 = 解析恢复事件({ detail: { type: 'save:loaded', payload: { 恢复: ['位置', '现金'], 降级: [], 越权: [], 现金: 100, 权威: '服务端' } } });
  assert.ok(通知 && 通知.种类 === '成功');
  if (通知?.种类 !== '成功') return;
  const 文案 = new 存档界面().回执文案(通知, '1', '读取');
  assert.ok(文案.includes('已恢复'), '真从槽位恢复时必须宣告已恢复');
  assert.ok(文案.includes('位置'));
});

test('存档回执_成功失败超时三态提示各不相同', async () => {
  const 容器 = 建假节点('div') as unknown as HTMLElement;
  const 界面 = new 存档界面({ 回执等待毫秒: 10 });
  界面.挂载(容器);
  (globalThis as unknown as { __leonidaWorld?: unknown }).__leonidaWorld = { 发送() {} };
  界面.保存('1');
  const 等待文案 = 容器.querySelector('#save-feedback')?.textContent ?? '';
  assert.equal(等待文案, 取文本('存档.等待回执'), '提交后必须立刻有等待提示');
  await new Promise((完) => setTimeout(完, 60));
  const 超时文案 = 容器.querySelector('#save-feedback')?.textContent ?? '';
  assert.equal(超时文案, 取文本('存档.回执超时'), '超时必须给出可见提示');
  const 成功文案 = 界面.回执文案({ 种类: '成功', 回执: { 恢复: ['位置'], 降级: [], 拒绝: [], 现金: 1, 权威: '服务端' } }, '1', '保存');
  const 失败文案 = 界面.回执文案({ 种类: '拒绝', 代码: '现金越界' }, '1', '保存');
  assert.notEqual(超时文案, 成功文案, '超时与成功必须是不同提示');
  assert.notEqual(超时文案, 失败文案, '超时与失败必须是不同提示');
  assert.notEqual(成功文案, 失败文案, '成功与失败必须是不同提示');
  delete (globalThis as unknown as { __leonidaWorld?: unknown }).__leonidaWorld;
});

test('存档界面_未确认的槽位显示服务端槽位提示而不是空白卡片', () => {
  const 容器 = 建假节点('div') as unknown as HTMLElement;
  const 界面 = new 存档界面();
  界面.挂载(容器);
  const 卡片们 = 容器.querySelectorAll('.save-slot');
  assert.equal(卡片们.length, 槽位清单.length, '每个服务端槽位都要有卡片');
  for (const 卡片 of 卡片们) {
    const 摘要 = 卡片.querySelector('.save-summary');
    assert.ok(摘要, '槽位卡片必须有摘要行');
    assert.ok((摘要.textContent ?? '').length > 0, '未确认的槽位不能是空白卡片');
  }
});

test('读档回执_服务端快照下发后本地成就与探索镜像跟着重建', () => {
  const 发出: Array<{ 动作: string; 参数?: Record<string, unknown> }> = [];
  (globalThis as unknown as { __leonidaWorld?: unknown }).__leonidaWorld = {
    发送(动作: string, 参数?: Record<string, unknown>) { 发出.push({ 动作, 参数 }); }
  };
  const 界面 = new 存档界面();
  界面.读取('1');
  assert.deepEqual(发出[0]?.参数, { 槽位: '1' });
  const 窗口 = (globalThis as unknown as { window: EventTarget & { dispatchEvent(事件: unknown): boolean } }).window;
  窗口.dispatchEvent(new CustomEvent('leonida:world-event', {
    detail: {
      type: 'save:loaded',
      payload: {
        恢复: ['位置', '现金'],
        降级: [],
        越权: [],
        现金: 100,
        权威: '服务端',
        快照: {
          成就: { 版本: 1, 进度: {}, 去重: {}, 已解锁: ['战斗-初试身手'], 已领取: [] },
          室内探索: ['室内A'],
          载具收集: [],
          地名探索: ['海滨']
        }
      }
    }
  }));
  assert.ok(成就实例.快照().已解锁.includes('战斗-初试身手'), '服务端快照里的成就要进本地镜像');
  assert.deepEqual(取探索表().地名探索, ['海滨']);
  assert.deepEqual(取探索表().室内探索, ['室内A']);
  delete (globalThis as unknown as { __leonidaWorld?: unknown }).__leonidaWorld;
});
test('服务端恢复_降级要如实带出原因', () => {
  const 通知 = 解析恢复事件({ detail: { type: 'save:loaded', payload: { 恢复: ['位置', '现金'], 降级: ['载具不存在，退回步行'], 现金: 1 } } });
  assert.ok(通知 && 通知.种类 === '成功');
  if (通知?.种类 === '成功') assert.deepEqual(通知.回执.降级, ['载具不存在，退回步行']);
});

test('服务端保存_回执按接受降级越权如实带出', () => {
  const 通知 = 解析恢复事件({ detail: { type: 'save:saved', payload: { 槽位: '1', 接受: ['现金'], 降级: ['位置: 与服务端偏差 120 米，保留服务端位置'], 越权: ['位置'] } } });
  assert.ok(通知 && 通知.种类 === '成功');
  if (通知?.种类 !== '成功') return;
  assert.deepEqual(通知.回执.恢复, ['现金']);
  assert.deepEqual(通知.回执.降级, ['位置: 与服务端偏差 120 米，保留服务端位置']);
  assert.deepEqual(通知.回执.拒绝, ['位置']);
});

test('服务端恢复_被拒时给出具体原因文案', () => {
  const 通知 = 解析恢复事件({ detail: { code: 'SAVE_REJECTED', 原因: '现金越界' } });
  assert.deepEqual(通知, { 种类: '拒绝', 代码: '现金越界', 说明: '' });
  assert.equal(回收拒原因键('现金越界'), '存档.拒绝.现金越界');
  assert.equal(回收拒原因键('位置越界'), '存档.拒绝.位置越界');
  assert.equal(回收拒原因键('这个原因服务端没说'), '存档.拒绝.通用');
  assert.equal(解析恢复事件({ detail: { code: 'OTHER' } }), null);
  assert.equal(解析恢复事件(null), null);
});

test('存档界面_三种回执都能翻成人话', () => {
  const 界面 = new 存档界面();
  const 成功 = 界面.回执文案({ 种类: '成功', 回执: { 恢复: ['位置', '现金'], 降级: [], 拒绝: [], 现金: 10, 权威: '服务端' } }, '1');
  assert.ok(成功.includes('已恢复'));
  assert.ok(成功.includes('位置'));
  const 降级 = 界面.回执文案({ 种类: '成功', 回执: { 恢复: ['位置'], 降级: ['载具不存在，退回步行'], 拒绝: [], 现金: 10, 权威: '服务端' } }, '1');
  assert.ok(降级.includes('降级'));
  assert.ok(降级.includes('载具不存在'));
  const 拒绝 = 界面.回执文案({ 种类: '拒绝', 代码: '现金越界' }, '1');
  assert.ok(拒绝.includes('现金超出允许范围'));
  const 未知 = 界面.回执文案({ 种类: '拒绝', 代码: 'SAVE_REJECTED' }, '1');
  assert.ok(未知.includes('服务端拒绝'));
});

test('客户端镜像_成就完成度探索随服务端快照重建', () => {
  应用探索存档({ 室内探索: [], 载具收集: [], 地名探索: [] });
  登记探索('地名', 'haibin');
  assert.deepEqual(取探索表().地名探索, ['haibin']);
  应用探索存档({ 室内探索: [], 载具收集: [], 地名探索: [] });
  assert.equal(取探索表().地名探索.length, 0);
  成就实例.设置({ 进度: {}, 去重: {}, 已解锁: ['战斗-初试身手'], 已领取: [] });
  assert.ok(成就实例.快照().已解锁.includes('战斗-初试身手'));
  完成度实例.记录获得('收藏', '完成度.收藏', 12);
  assert.ok(完成度实例.存档().最近获得.length >= 1);
});

test('成就领取_服务端拒绝后不显示已领取且按钮仍可点', () => {
  const 容器 = 建假节点('div') as unknown as HTMLElement;
  const 发出: string[] = [];
  const 面板 = new 成就面板({ 领取处理: (id: string) => { 发出.push(id); return true; } });
  面板.挂载(容器);
  const 状态 = 空成就状态();
  状态.已解锁.push('战斗-初试身手');
  面板.设置(状态);
  面板.打开();
  assert.equal(面板.领取('战斗-初试身手'), true);
  assert.deepEqual(发出, ['战斗-初试身手']);
  assert.deepEqual([...状态.已领取], [], '面板不得本地置位已领取');
  const 行 = 假节点们(容器, '.achievement-row').find((项) => 项.dataset.achievementId === '战斗-初试身手');
  assert.ok(行, '必须能找到该成就行');
  const 按钮 = 行.querySelector('.achievement-row__claim');
  assert.ok(按钮, '可领取的成就必须有领取按钮');
  assert.equal(按钮.disabled, false, '等待服务端结算时按钮必须仍可点');
  assert.equal(按钮.textContent.includes('已领取'), false, '等待服务端结算不得显示已领取');
  assert.equal(行.文本().includes('已领取'), false, '成就行不得显示已领取');
  面板.结算结果('战斗-初试身手', false);
  assert.deepEqual([...状态.已领取], [], '被服务端拒绝后状态仍不得本地置位');
  const 重试行 = 假节点们(容器, '.achievement-row').find((项) => 项.dataset.achievementId === '战斗-初试身手');
  assert.ok(重试行);
  const 重试按钮 = 重试行.querySelector('.achievement-row__claim');
  assert.ok(重试按钮);
  assert.equal(重试按钮.disabled, false, '被拒后按钮必须仍可点以便重试');
  assert.equal(重试按钮.textContent.includes('已领取'), false);
  assert.equal(重试行.文本().includes('已领取'), false, '被拒后成就行仍不得显示已领取');
});

test('成就领取_服务端确认后才显示已领取', () => {
  const 容器 = 建假节点('div') as unknown as HTMLElement;
  const 面板 = new 成就面板({ 领取处理: () => true });
  面板.挂载(容器);
  const 状态 = 空成就状态();
  状态.已解锁.push('战斗-初试身手');
  面板.设置(状态);
  面板.打开();
  面板.领取('战斗-初试身手');
  assert.deepEqual([...状态.已领取], [], '提交时不得本地置位');
  状态.已领取.push('战斗-初试身手');
  面板.设置(状态);
  const 行 = 假节点们(容器, '.achievement-row').find((项) => 项.dataset.achievementId === '战斗-初试身手');
  assert.ok(行, '必须能找到该成就行');
  assert.equal(行.文本().includes('已领取'), true, '服务端确认后必须显示已领取');
  const 按钮 = 行.querySelector('.achievement-row__claim');
  assert.ok(按钮);
  assert.equal(按钮.disabled, true, '已领取的成就按钮才禁用');
});
test('成就领取_按钮呈现三态各自不同', () => {
  const 等待 = 领取按钮状态(false, true);
  const 可领 = 领取按钮状态(false, false);
  const 已领 = 领取按钮状态(true, false);
  assert.equal(等待.显示已领取, false);
  assert.equal(等待.禁用, false);
  assert.equal(可领.显示已领取, false);
  assert.equal(可领.禁用, false);
  assert.equal(已领.显示已领取, true);
  assert.notEqual(等待.文案键, 可领.文案键);
  assert.notEqual(等待.文案键, 已领.文案键);
  assert.notEqual(可领.文案键, 已领.文案键);
});

test('成就解锁_客户端不再写本地解锁记录', () => {
  const 源码 = 读源码('client/gameplay/世界客户端.ts');
  assert.equal(源码.includes('leonida.achievement.titles'), false);
  assert.equal(源码.includes('leonida.achievement.paints'), false);
  assert.equal(源码.includes('leonida.achievement.vehicles'), false);
  assert.equal(源码.includes('追加入库'), false);
});

test('成就面板_源码里没有本地置位已领取的路径', () => {
  const 源码 = 读源码('client/ui/成就面板.ts');
  assert.equal(源码.includes('领取奖励('), false, '面板不得再调用会就地置位已领取的领取奖励');
  assert.ok(源码.includes('取成就定义'));
  assert.ok(源码.includes('结算结果'));
  assert.ok(源码.includes('结算失败'));
});

test('角色选择_客户端不再写双份角色存储', () => {
  const 源码 = 读源码('client/gameplay/世界客户端.ts');
  assert.equal(源码.includes("localStorage.setItem('leonida.character'"), false);
  assert.equal(源码.includes("localStorage.setItem('leonida.profile'"), false);
  assert.equal(源码.includes('记住主角'), false, '客户端不再自行记住主角');
  const 地图 = 读源码('client/world/js/世界地图.js');
  assert.equal(地图.includes('leonida.profile'), false, '地图信息行的主角名改读服务端快照');
});

test('成就领取_客户端只发服务端结算请求不再本地发钱', () => {
  const 玩法 = 读源码('client/world/js/玩法交互.js');
  assert.equal(玩法.includes('请求服务端保存'), false, '领取成就不得再把客户端进度推给服务端');
  assert.equal(玩法.includes('建世界适配器'), false);
  assert.ok(玩法.includes('achievement:claim'));
  assert.ok(玩法.includes('achievement:claimed'), '必须等服务端成就已领取事件再回填');
  assert.ok(玩法.includes('leonida:action-rejected'), '服务端拒绝后必须清掉待结算状态');
});

test('拒绝回执_优先显示服务端给的整句说明', () => {
  const 通知 = 解析恢复事件({ detail: { code: 'SAVE_REJECTED', 原因: '现金越界', 说明: '存档现金超出允许范围' } });
  assert.ok(通知 && 通知.种类 === '拒绝');
  if (通知?.种类 === '拒绝') assert.equal(通知.说明, '存档现金超出允许范围');
});



test('读档回执_服务端没带附加进度字段时本地镜像保持不变', () => {
  成就实例.设置({ 进度: {}, 去重: {}, 已解锁: ['战斗-初试身手'], 已领取: ['战斗-初试身手'] });
  应用探索存档({ 室内探索: [], 载具收集: [], 地名探索: [] });
  登记探索('地名', 'haibin');
  const 容器 = 建假节点('div') as unknown as HTMLElement;
  const 面板 = new 成就面板({ 领取处理: () => true });
  面板.挂载(容器);
  面板.设置(成就实例.快照());
  面板.打开();
  const 行前 = 假节点们(容器, '.achievement-row').find((项) => 项.dataset.achievementId === '战斗-初试身手');
  assert.ok(行前, '前置：必须能找到该成就行');
  assert.ok(行前.文本().includes('已领取'), '前置：面板应显示已领取');
  const 按钮前 = 行前.querySelector('.achievement-row__claim');
  assert.ok(按钮前);
  assert.equal(按钮前.disabled, true, '前置：已领取的成就按钮才禁用');

  const 界面 = new 存档界面();
  (globalThis as unknown as { __leonidaWorld?: unknown }).__leonidaWorld = { 发送() {} };
  界面.读取('1');
  const 窗口 = (globalThis as unknown as { window: EventTarget & { dispatchEvent(事件: unknown): boolean } }).window;
  窗口.dispatchEvent(new CustomEvent('leonida:world-event', {
    detail: {
      type: 'save:loaded',
      payload: { 恢复: ['位置'], 降级: [], 越权: [], 现金: 1, 权威: '服务端', 快照: { 位置: { x: 1, y: 0, z: 2 } } }
    }
  }));

  assert.deepEqual(成就实例.快照().已领取, ['战斗-初试身手'], '读档不得清空本地已领取镜像');
  assert.ok(成就实例.快照().已解锁.includes('战斗-初试身手'), '读档不得清空本地已解锁镜像');
  assert.deepEqual(取探索表().地名探索, ['haibin'], '读档不得清空本地探索镜像');
  面板.设置(成就实例.快照());
  const 行后 = 假节点们(容器, '.achievement-row').find((项) => 项.dataset.achievementId === '战斗-初试身手');
  assert.ok(行后);
  assert.ok(行后.文本().includes('已领取'), '面板刷新后仍应显示已领取');
  const 按钮后 = 行后.querySelector('.achievement-row__claim');
  assert.ok(按钮后);
  assert.equal(按钮后.disabled, true, '按钮禁用态不得被读档改变');
  delete (globalThis as unknown as { __leonidaWorld?: unknown }).__leonidaWorld;
});

test('读档回执_服务端显式带了附加进度字段时以服务端值覆盖', () => {
  成就实例.设置({ 进度: {}, 去重: {}, 已解锁: ['战斗-初试身手'], 已领取: ['战斗-初试身手'] });
  应用探索存档({ 室内探索: [], 载具收集: [], 地名探索: [] });
  登记探索('地名', 'haibin');

  const 界面 = new 存档界面();
  (globalThis as unknown as { __leonidaWorld?: unknown }).__leonidaWorld = { 发送() {} };
  界面.读取('1');
  const 窗口 = (globalThis as unknown as { window: EventTarget & { dispatchEvent(事件: unknown): boolean } }).window;
  窗口.dispatchEvent(new CustomEvent('leonida:world-event', {
    detail: {
      type: 'save:loaded',
      payload: {
        恢复: ['位置'],
        降级: [],
        越权: [],
        现金: 1,
        权威: '服务端',
        快照: {
          成就: { 版本: 1, 进度: {}, 去重: {}, 已解锁: [], 已领取: [] },
          室内探索: [],
          载具收集: [],
          地名探索: []
        }
      }
    }
  }));

  assert.deepEqual(成就实例.快照().已领取, [], '服务端显式下发空成就即清空');
  assert.deepEqual(成就实例.快照().已解锁, [], '服务端显式下发空成就即清空');
  assert.deepEqual(取探索表().地名探索, [], '服务端显式下发空数组即清空');
  delete (globalThis as unknown as { __leonidaWorld?: unknown }).__leonidaWorld;
});

test('读档回执_读档后未领取的成就仍是可点状态且不显示已领取', () => {
  成就实例.设置({ 进度: {}, 去重: {}, 已解锁: ['战斗-初试身手'], 已领取: [] });
  const 容器 = 建假节点('div') as unknown as HTMLElement;
  const 面板 = new 成就面板({ 领取处理: () => true });
  面板.挂载(容器);
  面板.设置(成就实例.快照());
  面板.打开();

  const 界面 = new 存档界面();
  (globalThis as unknown as { __leonidaWorld?: unknown }).__leonidaWorld = { 发送() {} };
  界面.读取('1');
  const 窗口 = (globalThis as unknown as { window: EventTarget & { dispatchEvent(事件: unknown): boolean } }).window;
  窗口.dispatchEvent(new CustomEvent('leonida:world-event', {
    detail: {
      type: 'save:loaded',
      payload: { 恢复: ['位置'], 降级: [], 越权: [], 现金: 1, 权威: '服务端', 快照: { 位置: { x: 1, y: 0, z: 2 } } }
    }
  }));

  面板.设置(成就实例.快照());
  const 行 = 假节点们(容器, '.achievement-row').find((项) => 项.dataset.achievementId === '战斗-初试身手');
  assert.ok(行, '必须能找到该成就行');
  assert.equal(行.文本().includes('已领取'), false, '读档后成就行不得凭空显示已领取');
  const 按钮 = 行.querySelector('.achievement-row__claim');
  assert.ok(按钮);
  assert.equal(按钮.disabled, false, '读档后按钮必须仍可点');
  delete (globalThis as unknown as { __leonidaWorld?: unknown }).__leonidaWorld;
});
