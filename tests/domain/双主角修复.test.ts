import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { 恢复默认绑定, 归一化绑定, 设置当前绑定, 解析 } from '../../client/input/绑定.js';
import { 归一化方案 } from '../../shared/domain/输入方案.js';
import { 创建外观同步器 } from '../../shared/domain/外观同步器.js';
import { 创建人物热换器 } from '../../shared/domain/人物热换.js';
import { 世界客户端 } from '../../client/gameplay/世界客户端.js';
import { 取文本 } from '../../client/locales/index.js';
import { 主角名称键 } from '../../shared/domain/主角切换领域.js';

const 冲刷 = async () => { for (let 次 = 0; 次 < 6; 次 += 1) await new Promise((完) => setImmediate(完)); };

function 旧存档方案(删键: string[]): Record<string, string[]> {
  const 方案 = 恢复默认绑定() as Record<string, string[]>;
  for (const 键 of 删键) delete 方案[键];
  return 方案;
}

test('用例1_旧存档方案经归一后Minus命中切换主角', () => {
  const 缺键 = 旧存档方案(['切换主角']);
  assert.equal(Object.hasOwn(缺键, '切换主角'), false);
  const 归一 = 归一化绑定(缺键);
  assert.deepEqual(归一['切换主角'], ['Minus'], '旧存档没有该键时必须补上默认键');
  设置当前绑定(归一);
  assert.equal(解析('Minus', new Set(['世界'])), '切换主角');
  assert.equal(解析('Minus', new Set(['载具'])), '切换主角');
  assert.equal(解析('Minus', new Set(['界面'])), null, '界面里不抢键');
  assert.equal(归一化方案(缺键)['切换主角'].includes('Minus'), true, '共享归一也要补键');

  const 抢占 = { ...恢复默认绑定(), 情境锁定: ['Minus', 'Semicolon'], 切换主角: [] } as Record<string, string[]>;
  const 修好 = 归一化绑定(抢占);
  assert.deepEqual(修好['切换主角'], ['Minus'], '旧档把 Minus 抢给别的动作时核心动作必须收回');
  assert.equal(修好['情境锁定'].includes('Minus'), false);
  assert.equal(修好['情境锁定'].includes('Semicolon'), true, '被收回方保留自己的备用键');
  设置当前绑定(修好);
  assert.equal(解析('Minus', new Set(['世界'])), '切换主角');

  const 空键 = 归一化绑定({ ...恢复默认绑定(), 切换主角: [] });
  assert.deepEqual(空键['切换主角'], ['Minus'], '空键列表必须回到默认键');
  设置当前绑定(空键);
  assert.equal(解析('Minus', new Set(['世界'])), '切换主角');
  设置当前绑定(恢复默认绑定());
});

type 假实体 = { 人物类型: string | null; 真实人物: { 模型: string } | null; 装载次数: number; 模型(): string; 装载(类型: string): Promise<boolean> };

function 假人物实体(): 假实体 {
  const 实体 = {
    人物类型: 'lucia' as string | null,
    真实人物: { 模型: 'lucia' } as { 模型: string } | null,
    装载次数: 0,
    模型: () => 实体.真实人物?.模型 ?? 'none',
    装载: async (类型: string) => {
      实体.装载次数 += 1;
      await new Promise((完) => setImmediate(完));
      if (实体.人物类型 === 类型 && 实体.真实人物) return true;
      实体.人物类型 = 类型;
      实体.真实人物 = { 模型: 类型 };
      return true;
    }
  };
  return 实体;
}

function 建控制器(窗口: EventTarget, 实体: 假实体) {
  const 热换 = 创建人物热换器({
    取已装载: () => 实体.人物类型 as never,
    装载: (类型) => 实体.装载(类型),
    派发已应用: (类型, 成功) => {
      窗口.dispatchEvent(new CustomEvent('leonida:character-applied', { detail: { character: 类型, 成功 } }));
    }
  });
  窗口.addEventListener('leonida:character-switched', (事件) => {
    void 热换.处理切换事件((事件 as CustomEvent).detail);
  });
  return 热换;
}

function 建客户端外观(窗口: EventTarget) {
  let 时钟 = 0;
  const 同步 = 创建外观同步器({
    派发: (类型) => { 窗口.dispatchEvent(new CustomEvent('leonida:character-switched', { detail: { character: 类型 } })); }
  });
  窗口.addEventListener('leonida:character-applied', (事件) => {
    const 详情 = (事件 as CustomEvent<{ character?: unknown; 成功?: unknown }>).detail;
    同步.收到已应用(详情?.character, 详情?.成功 !== false);
  });
  窗口.addEventListener('leonida:local-character-ready', (事件) => {
    const 详情 = (事件 as CustomEvent<{ character?: unknown }>).detail;
    同步.收到已应用(详情?.character);
    同步.重试(时钟);
  });
  return {
    同步,
    走: () => { 时钟 += 16; return 时钟; },
    快进: (毫秒: number) => { 时钟 += 毫秒; return 时钟; },
    现在: () => 时钟
  };
}

test('用例2_控制器先建时热换生效', async () => {
  const 窗口 = new EventTarget();
  const 实体 = 假人物实体();
  建控制器(窗口, 实体);
  let 派发次数 = 0;
  窗口.addEventListener('leonida:character-switched', () => { 派发次数 += 1; });
  const 客户端 = 建客户端外观(窗口);
  assert.equal(客户端.同步.收到权威('jason', 客户端.走()), false, '单帧毛刺不算权威');
  assert.equal(客户端.同步.收到权威('jason', 客户端.走()), true, '连续两帧要求热换');
  await 冲刷();
  assert.equal(派发次数, 1);
  assert.equal(实体.模型(), 'jason', '模型必须真的换掉');
  assert.equal(客户端.同步.已应用(), 'jason');
  await 冲刷();
  assert.equal(实体.装载次数, 1, '回执后不得重复装载');
  assert.equal(客户端.同步.收到权威('jason', 客户端.走()), false);
});

test('用例2_控制器后建时依然热换', async () => {
  const 窗口 = new EventTarget();
  const 实体 = 假人物实体();
  const 客户端 = 建客户端外观(窗口);
  客户端.同步.收到权威('jason', 客户端.走());
  客户端.同步.收到权威('jason', 客户端.走());
  await 冲刷();
  assert.equal(实体.模型(), 'lucia');
  assert.equal(客户端.同步.目标(), 'jason', '没有监听时也要记住期望');
  assert.equal(客户端.同步.已应用(), null, '没有回执就不许记成已应用');

  建控制器(窗口, 实体);
  客户端.快进(2000);
  窗口.dispatchEvent(new CustomEvent('leonida:local-character-ready', { detail: { character: 'lucia' } }));
  await 冲刷();
  assert.equal(实体.模型(), 'jason', '控制器就绪后必须补上之前丢掉的那次热换');
  assert.equal(客户端.同步.已应用(), 'jason');
});

test('用例2_装载失败不得记成已应用且允许再试', async () => {
  const 窗口 = new EventTarget();
  const 实体 = 假人物实体();
  const 原装载 = 实体.装载;
  let 允许 = false;
  实体.装载 = async (类型: string) => (允许 ? 原装载(类型) : false);
  建控制器(窗口, 实体);
  const 客户端 = 建客户端外观(窗口);
  客户端.同步.收到权威('jason', 客户端.走());
  客户端.同步.收到权威('jason', 客户端.走());
  await 冲刷();
  assert.equal(客户端.同步.已应用(), null, '失败回执不能把模型记成已换');
  assert.equal(实体.模型(), 'lucia');
  允许 = true;
  assert.equal(客户端.同步.重试(客户端.快进(5000)), true, '失败后必须允许再试');
  await 冲刷();
  assert.equal(实体.模型(), 'jason');
  assert.equal(客户端.同步.已应用(), 'jason');
});

type 文档节点 = {
  id: string;
  className: string;
  textContent: string;
  style: Record<string, unknown>;
  children: unknown[];
  classList: { add(名: string): void; remove(名: string): void; contains(名: string): boolean; toggle(名: string, 开?: boolean): void };
  setAttribute(名: string, 值: string): void;
  append(...子: unknown[]): void;
  appendChild<T>(子: T): T;
  isConnected: boolean;
};

function 建节点(id = ''): 文档节点 {
  const 类 = new Set<string>();
  return {
    id,
    className: '',
    textContent: '',
    style: {},
    children: [],
    classList: {
      add: (名: string) => { 类.add(名); },
      remove: (名: string) => { 类.delete(名); },
      contains: (名: string) => 类.has(名),
      toggle: (名: string, 开?: boolean) => { if (开 === false) 类.delete(名); else 类.add(名); }
    },
    setAttribute() {},
    append(...子: unknown[]) { this.children.push(...子); },
    appendChild<T>(子: T): T { this.children.push(子); return 子; },
    isConnected: true
  };
}

function 假快照(改: Record<string, unknown> = {}) {
  return {
    tick: 1,
    serverTime: 1,
    players: [],
    entities: [],
    self: {
      id: 'p1',
      displayName: '甲',
      character: 'lucia',
      position: { x: 12.5, y: 0.25, z: -33.75 },
      heading: 0,
      health: 88,
      alive: true,
      wantedLevel: 0,
      wantedHeat: 0,
      cash: 500,
      携行: { 手枪: ['pistol'] },
      ...改
    }
  };
}

function 装假环境() {
  const 提示节点 = 建节点('game-toast');
  const 文档体 = 建节点('body');
  const 文档 = {
    body: 文档体,
    readyState: 'complete',
    visibilityState: 'visible',
    createElement: (标签: string) => 建节点(标签),
    getElementById: (id: string) => (id === 'game-toast' ? 提示节点 : null),
    addEventListener() {},
    removeEventListener() {},
    hidden: false
  };
  const 事件: Array<{ 类型: string; 详情?: unknown }> = [];
  const 窗口 = {
    addEventListener() {},
    removeEventListener() {},
    dispatchEvent(事件对象: unknown) {
      const 项 = 事件对象 as { type: string; detail?: unknown };
      事件.push({ 类型: 项.type, 详情: 项.detail });
      return true;
    },
    setTimeout: () => 0,
    clearTimeout: () => {},
    setInterval: () => 0,
    clearInterval: () => {}
  };
  const 原文档 = globalThis.document;
  const 原窗口 = globalThis.window;
  const 原存储 = globalThis.localStorage;
  const 存储 = new Map<string, string>();
  Object.assign(globalThis, {
    document: 文档,
    window: 窗口,
    localStorage: {
      getItem: (键: string) => 存储.get(键) ?? null,
      setItem: (键: string, 值: string) => { 存储.set(键, String(值)); },
      removeItem: (键: string) => { 存储.delete(键); }
    }
  });
  return {
    事件,
    提示文本: () => 提示节点.textContent,
    还原() {
      globalThis.document = 原文档;
      globalThis.window = 原窗口;
      globalThis.localStorage = 原存储;
    }
  };
}

function 假客户端(快照: ReturnType<typeof 假快照>) {
  const 实例 = Object.create(世界客户端.prototype) as Record<string, unknown>;
  Object.assign(实例, {
    快照,
    当前主角: 'lucia',
    已注销: false,
    已暂停: false,
    主角名节点: null,
    主角档案缓存: {},
    主角切换冷却至: 0,
    任务快照列表: [],
    外观管线: null
  });
  return 实例 as unknown as {
    处理主角切换(事件: unknown): void;
    主角切换冷却至: number;
    当前主角: string;
    主角档案缓存: Record<string, { 位置: { x: number; y: number; z: number }; 生命: number; 通缉: { 等级: number; 热度: number }; 携行: Record<string, readonly string[]>; 现金: number }>;
  };
}

const 按键 = { type: 'keydown', code: 'Minus', repeat: false };

test('用例3_连按五次只换一次且后四次给出冷却提示', () => {
  const 环境 = 装假环境();
  try {
    设置当前绑定(恢复默认绑定());
    const 客户端 = 假客户端(假快照());
    for (let 次 = 0; 次 < 5; 次 += 1) 客户端.处理主角切换(按键);
    const 切换 = 环境.事件.filter((项) => 项.类型 === 'leonida:character-switched');
    assert.equal(切换.length, 1, '冷却期内只许换一次');
    assert.deepEqual(切换[0].详情, { character: 'jason' });
    assert.equal(客户端.当前主角, 'jason');
    assert.equal(环境.提示文本(), 取文本('双主角.拒绝.冷却中'), '第 2–5 次必须是冷却拒绝提示');
    assert.notEqual(取文本('双主角.拒绝.冷却中'), '双主角.拒绝.冷却中', '提示必须是本地化文案而不是原始键');
  } finally {
    环境.还原();
  }
});

test('用例3_冷却结束后可以再切', () => {
  const 环境 = 装假环境();
  try {
    设置当前绑定(恢复默认绑定());
    const 客户端 = 假客户端(假快照());
    客户端.处理主角切换(按键);
    assert.equal(环境.提示文本(), 取文本('双主角.切换成功').replace('{名称}', 取文本(主角名称键('jason'))));
    客户端.主角切换冷却至 = 0;
    客户端.处理主角切换(按键);
    assert.equal(环境.事件.filter((项) => 项.类型 === 'leonida:character-switched').length, 2);
  } finally {
    环境.还原();
  }
});

test('用例4_切回后五字段一致', () => {
  const 环境 = 装假环境();
  try {
    设置当前绑定(恢复默认绑定());
    const 快照 = 假快照();
    const 客户端 = 假客户端(快照);
    const 原快照 = JSON.parse(JSON.stringify(快照.self)) as Record<string, unknown>;
    客户端.处理主角切换(按键);
    assert.equal(客户端.当前主角, 'jason');
    (快照.self as Record<string, unknown>).character = 'jason';
    客户端.主角切换冷却至 = 0;
    客户端.处理主角切换(按键);
    assert.equal(客户端.当前主角, 'lucia');
    assert.deepEqual(客户端.主角档案缓存.lucia, {
      位置: 原快照.position,
      生命: 原快照.health,
      通缉: { 等级: 原快照.wantedLevel, 热度: 原快照.wantedHeat },
      携行: 原快照['携行'],
      现金: 原快照.cash
    });
    assert.deepEqual(客户端.主角档案缓存.jason, 客户端.主角档案缓存.lucia, '另一槽在缺档时按当前现场初始化，不丢档');
  } finally {
    环境.还原();
  }
});

test('接线_热换链路走纯函数与可注入装载', () => {
  const 源 = readFileSync(new URL('../../client/world/js/控制器.js', import.meta.url), 'utf8');
  assert.match(源, /创建人物热换器\(\{/);
  assert.match(源, /装载: \(人物类型\) => this\.切换本地人物\(人物类型\)/);
  assert.match(源, /派发已应用: \(人物类型, 成功\) => this\.派发人物已应用\(人物类型, 成功\)/);
  assert.match(源, /new CustomEvent\('leonida:character-applied'/);
  assert.match(源, /for \(const 子节点 of 旧节点\) 人物容器\.remove\(子节点\)/);
  assert.match(源, /实体\.人物代次 !== 代次/);
  assert.doesNotMatch(源, /location\.reload/);

  const 客户端源 = readFileSync(new URL('../../client/gameplay/世界客户端.ts', import.meta.url), 'utf8');
  assert.match(客户端源, /创建外观同步器\(\{/);
  assert.match(客户端源, /addEventListener\('leonida:local-character-ready', this\.处理角色就绪\)/);
  assert.match(客户端源, /外观同步\(\)\.重试\(现在毫秒\(\)\)/);
  assert.doesNotMatch(客户端源, /已应用主角 = 主角/, '不得在派发前乐观记为已应用');
});
