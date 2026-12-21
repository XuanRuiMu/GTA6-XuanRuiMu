import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const 存 = new Map<string, string>();
const 存储 = {
  getItem: (键: string) => (存.has(键) ? 存.get(键) ?? null : null),
  setItem: (键: string, 值: string) => void 存.set(键, String(值)),
  removeItem: (键: string) => void 存.delete(键),
  clear: () => 存.clear(),
  key: () => null,
  length: 0
};
(globalThis as unknown as { localStorage: unknown }).localStorage = 存储;

const 射击反馈 = await import('../../client/world/js/射击反馈.js');
const 世界客户端模块 = (await import('../../client/gameplay/世界客户端.js')) as unknown as { 世界客户端: new () => Record<string, unknown> };
const 世界客户端 = 世界客户端模块.世界客户端;
const 事件积压上限 = (世界客户端 as unknown as { 事件积压上限: number }).事件积压上限;
const 设置 = await import('../../client/ui/设置与引导.js');
const { 解析客户端消息 } = await import('../../shared/protocol/消息协议.js');
const { 文本: 中文 } = (await import('../../client/locales/zh-CN.js')) as { 文本: Record<string, string> };
const { 文本: 英文 } = (await import('../../client/locales/en-US.js')) as { 文本: Record<string, string> };

test('命中档位色_三档互不相同且与官方语义对位', () => {
  assert.equal(射击反馈.命中档位色.白, '#f5f2ea');
  assert.equal(射击反馈.命中档位色.黄, '#e8c24a');
  assert.equal(射击反馈.命中档位色.红, '#d1323f');
  assert.equal(new Set(Object.values(射击反馈.命中档位色)).size, 3);
});

test('出血设置_血腥度为零即关闭_断肢独立', () => {
  存储.clear();
  assert.deepEqual(射击反馈.读取出血设置(), { 开启: true, 等级: 3, 断肢: true });
  存储.setItem('leonida.goreLevel', '2');
  assert.deepEqual(射击反馈.读取出血设置(), { 开启: true, 等级: 2, 断肢: true });
  存储.setItem('leonida.goreLevel', '0');
  assert.deepEqual(射击反馈.读取出血设置(), { 开启: false, 等级: 0, 断肢: true });
  存储.setItem('leonida.goreLevel', '3');
  存储.setItem('leonida.dismemberment', '0');
  assert.deepEqual(射击反馈.读取出血设置(), { 开启: true, 等级: 3, 断肢: false });
  存储.setItem('leonida.gore', '0');
  assert.equal(射击反馈.读取出血设置().开启, false);
  存储.setItem('leonida.gore', '1');
  assert.equal(射击反馈.读取出血开关(), true);
});

test('设置项读写_血腥度四档落盘且与断肢互不影响', () => {
  存储.clear();
  assert.equal(设置.读取血腥度(), 3);
  assert.equal(设置.保存血腥度(2), 2);
  assert.equal(存储.getItem('leonida.goreLevel'), '2');
  assert.equal(存储.getItem('leonida.gore'), '1');
  assert.deepEqual(设置.读取血腥设置(), { 开启: true, 等级: 2, 断肢: true });
  assert.equal(设置.保存血腥度(0), 0);
  assert.equal(存储.getItem('leonida.gore'), '0');
  assert.equal(设置.读取血腥设置().开启, false);
  assert.equal(设置.读取血腥设置().断肢, true, '关掉血腥度不得顺手关掉断肢');
  assert.equal(设置.保存血腥度(9), 3, '越界档位夹到上限');
  assert.equal(设置.保存血腥度(Number.NaN), 3);
});

test('协议_近战消息只认轻击与重击两招', () => {
  assert.deepEqual(解析客户端消息(JSON.stringify({ type: 'combat:melee', 招式: '轻击' })), { type: 'combat:melee', 招式: '轻击' });
  assert.deepEqual(解析客户端消息(JSON.stringify({ type: 'combat:melee', 招式: '重击' })), { type: 'combat:melee', 招式: '重击' });
  assert.equal(解析客户端消息(JSON.stringify({ type: 'combat:melee', 招式: '擒拿' })), null);
  assert.equal(解析客户端消息(JSON.stringify({ type: 'combat:melee' })), null);
});

test('射击反馈源码_三档标记与断肢开关都在渲染层落地', () => {
  const 源码 = readFileSync(new URL('../../client/world/js/射击反馈.js', import.meta.url), 'utf8');
  assert.ok(源码.includes('const 命中标记淡出秒_待校准 = 0.35;'));
  assert.ok(源码.includes("命中标记(档位 = '白', 部位 = '躯干')"));
  assert.ok(源码.includes("this.命中标记图.style.transform = 部位 === '头' ? `scale(${命中部位放大})` : '';"));
  assert.ok(源码.includes("if (档位 === '黄') 世界飘字(取文本('HUD.命中.倒地')"));
  assert.ok(源码.includes("addEventListener?.('leonida:gore', this.监听出血设置)"));
  assert.ok(源码.includes('if (!this.血液设置.开启 || !this.血液设置.断肢 || !位置) return;'));
  assert.ok(!源码.includes('出血开启'), '不得保留两套出血开关');
});

test('世界客户端源码_命中回执按服务端档位与部位渲染', () => {
  const 源码 = readFileSync(new URL('../../client/gameplay/世界客户端.ts', import.meta.url), 'utf8');
  assert.ok(源码.includes("const 部位 = 文本(event.payload?.部位, '躯干');"));
  assert.ok(源码.includes("const 档位 = 文本(event.payload?.档位, '白');"));
  assert.ok(源码.includes('反馈?.命中标记?.(档位, 部位)'));
  assert.ok(源码.includes('反馈?.落点?.(点, 类型, 部位, event.payload?.可断肢 === true)'));
  assert.ok(!源码.includes("this.发送('combat:shoot', { held: false })"));
});

test('命中文案_倒地飘字两套语言齐全', () => {
  assert.equal(中文['HUD.命中.倒地'], '倒地');
  assert.equal(英文['HUD.命中.倒地'], 'DOWN');
  for (const 键 of ['设置.血腥度', '设置.断肢', '设置.近战轻击', '设置.近战重击']) {
    assert.notEqual(中文[键], undefined, 键);
    assert.notEqual(英文[键], undefined, 键);
  }
});


type 文档桩 = {
  id: string;
  textContent: string;
  style: Record<string, unknown>;
  dataset: Record<string, unknown>;
  hidden: boolean;
  className: string;
  append(...子: unknown[]): void;
  appendChild<T>(子: T): T;
  remove(): void;
  classList: { add(名: string): void; remove(名: string): void; contains(名: string): boolean; toggle(名: string, 开?: boolean): void };
  setAttribute(): void;
  isConnected: boolean;
};

function 造文档桩(): 文档桩 {
  const 类 = new Set<string>();
  return {
    id: '',
    textContent: '',
    style: {},
    dataset: {},
    hidden: false,
    className: '',
    append() {},
    appendChild<T>(子: T) { return 子; },
    remove() {},
    classList: {
      add: (名: string) => { 类.add(名); },
      remove: (名: string) => { 类.delete(名); },
      contains: (名: string) => 类.has(名),
      toggle: (名: string, 开?: boolean) => { if (开 === false) 类.delete(名); else 类.add(名); }
    },
    setAttribute() {},
    isConnected: true
  };
}

function 桩系统() {
  const 空 = () => undefined;
  return {
    更新: 空, 刷新: 空, 可见: () => false, 设置任务目标: 空, 显示任务完成: 空, 刷新状态: 空,
    设置双持: 空, 处理: 空, 同步状态: 空, 更新状态: 空, 关闭: 空, 进行中: () => false, 槽: () => -1, 状态: () => null,
    取近战蓄力: () => null
  };
}

function 建事件投递夹具() {
  const 派发: string[] = [];
  const 控制器调用: string[] = [];
  const 原窗口 = (globalThis as unknown as { window?: unknown }).window;
  const 原文档 = (globalThis as unknown as { document?: unknown }).document;
  const 窗口 = new EventTarget() as EventTarget & { __game?: unknown };
  (窗口 as unknown as { __game: unknown }).__game = {
    controllerManager: {
      setMode: () => { 控制器调用.push('setMode'); },
      teleportActiveTo: () => { 控制器调用.push('teleportActiveTo'); },
      同步服务器位置: () => { 控制器调用.push('同步服务器位置'); },
      同步服务器高度: () => { 控制器调用.push('同步服务器高度'); },
      设置服务器载具: () => { 控制器调用.push('设置服务器载具'); },
      设置服务器游泳: () => undefined,
      设置服务器跳伞: () => undefined,
      设置服务器潜水: () => undefined,
      设置受撞中: () => undefined,
      getActiveEntity: () => ({ position: { x: 1, y: 0, z: 2 }, speed: 0 })
    }
  };
  (globalThis as unknown as { window: unknown }).window = 窗口;
  (globalThis as unknown as { document: unknown }).document = {
    getElementById: () => null,
    createElement: () => 造文档桩(),
    body: { appendChild: () => undefined, classList: 造文档桩().classList },
    head: { appendChild: () => undefined },
    addEventListener: () => undefined,
    removeEventListener: () => undefined
  };
  const 实例 = Object.create(世界客户端.prototype) as Record<string, unknown>;
  Object.assign(实例, {
    快照: null, 已同步出生: false, 待派发事件: [], 丢弃事件数: 0,
    任务目录: [], 任务快照列表: [], 任务签名: '', 任务界面签名: '', 上次航点签名: '',
    好友: [], 最近位置: { x: 0, y: 0, z: 0 }, 坐标文本缓存: '', 金额文本缓存: '',
    上次资产: { cash: NaN, bank: NaN }, 上次玩家数: -1,
    近战HUD: 桩系统(), HUD: 桩系统(), 轮盘: 桩系统(), 篮球: 桩系统(), 双持: 桩系统(), 抢车QTE: 桩系统(),
    车斗: null, 远端回放: { 压入: () => undefined, 取回放: (列表: unknown) => 列表 },
    组队状态: '', 邀请者: '', 最近玩家: '', 朝向度: 0, 本地模式: 'person', 受撞中: false,
    已进室内: false, 已就座: false, 已注销: false, 已暂停: false, 已警告帧: new Set(),
    空弹提示时刻: 0, 登车重试余量: 0, 外观管线: null, 当前主角: 'lucia', 主角档案缓存: {}
  });
  窗口.addEventListener('leonida:world-event', 事件 => 派发.push(String((事件 as CustomEvent<{ type?: string }>).detail?.type ?? '')));
  return {
    实例,
    派发: 派发 as string[],
    控制器调用: 控制器调用 as string[],
    造快照(事件表: Array<Record<string, unknown>>, 改: Record<string, unknown> = {}) {
      return {
        tick: 118, serverTime: 1, players: [], entities: [], objectives: [], missions: [], missionEntities: [],
        self: { id: 'p1', position: { x: 10, y: 0, z: 20 }, heading: 1.5, cash: 5, bank: 6, vehicleId: null, 本地模式: 'person' },
        events: 事件表,
        ...改
      };
    },
    还原() {
      (globalThis as unknown as { window?: unknown }).window = 原窗口;
      (globalThis as unknown as { document?: unknown }).document = 原文档;
    }
  };
}

test('事件投递_出生未同步时快照事件入队且同步后补发', () => {
  const 夹具 = 建事件投递夹具();
  try {
    const 应用快照 = (快照: Record<string, unknown>) => (夹具.实例.应用快照 as (快照: Record<string, unknown>) => void).call(夹具.实例, 快照);
    应用快照(夹具.造快照([{ type: 'save:loaded', actorId: 'p1', payload: {} }]));
    assert.deepEqual(夹具.派发, [], '未同步期间不得派发（未定位时的事件没有上下文）');
    assert.equal((夹具.实例.待派发事件数 as () => number)(), 1, '未同步期间到达的事件必须入队不丢');
    夹具.实例.已同步出生 = true;
    应用快照(夹具.造快照([{ type: 'vehicle:entered', actorId: 'p1', payload: {} }]));
    assert.deepEqual(夹具.派发, ['save:loaded', 'vehicle:entered'], '同步后必须补发积压事件，再派发本拍事件');
    assert.equal((夹具.实例.待派发事件数 as () => number)(), 0, '补发完必须清空积压');
  } finally {
    夹具.还原();
  }
});

test('事件投递_出生未同步时不应用位置与朝向', () => {
  const 夹具 = 建事件投递夹具();
  try {
    const 应用快照 = (快照: Record<string, unknown>) => (夹具.实例.应用快照 as (快照: Record<string, unknown>) => void).call(夹具.实例, 快照);
    应用快照(夹具.造快照([{ type: 'save:loaded', actorId: 'p1', payload: {} }]));
    assert.equal(夹具.控制器调用.length, 0, '未同步时不得写位置/载具/模式');
    assert.equal(夹具.实例.最近位置 && (夹具.实例.最近位置 as { x: number }).x, 0, '未同步时最近位置不得被快照改写');
    夹具.实例.已同步出生 = true;
    应用快照(夹具.造快照([], { self: { id: 'p1', position: { x: 10, y: 0, z: 20 }, heading: 1.5, cash: 5, bank: 6, vehicleId: null, 本地模式: 'person' } }));
    assert.ok(夹具.控制器调用.includes('teleportActiveTo') || 夹具.控制器调用.includes('同步服务器位置'), '同步后必须应用位置');
  } finally {
    夹具.还原();
  }
});

test('事件投递_积压有上限且丢最旧', () => {
  const 夹具 = 建事件投递夹具();
  try {
    const 事件表 = Array.from({ length: 100 }, (_项, 号) => ({ type: `批量:${号}`, actorId: 'p1', payload: {} }));
    (夹具.实例.积压事件 as (列: unknown[]) => void)(事件表);
    assert.equal((夹具.实例.待派发事件数 as () => number)(), 事件积压上限);
    assert.equal(夹具.实例.丢弃事件数, 100 - 事件积压上限, '超限必须丢最旧并计数');
    (夹具.实例.排出积压事件 as () => number)();
    assert.equal(夹具.派发[0], `批量:${100 - 事件积压上限}`, '留下的是最新的那批');
    assert.equal(夹具.派发.length, 事件积压上限);
  } finally {
    夹具.还原();
  }
});
